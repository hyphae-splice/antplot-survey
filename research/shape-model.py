"""Build the page's shape names: js/shape-names.js and js/shape-model.js.

    node research/embeddings-data.js /tmp/plates.json /tmp/pool.json
    python research/shape-model.py /tmp/plates.json /tmp/pool.json MODELS_DIR [--write]

1. Teacher: logistic regression on DINOv3 embeddings, trained on the hand labels. It names every 4-fold
   1/n with n up to 30,001; those names go in js/shape-names.js.
2. Student: a small RBF model on the 18 measurements the page already computes, trained on the hand labels
   and on the teacher's confident names. It names everything else (bred plates, other fractions, larger n).

Every score is on random plates that neither teacher nor student was trained on. MODELS_DIR is as in
embeddings.py; embeddings are cached beside the JSON files. About 12 minutes the first time.
"""
import json, os, sys, warnings
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from vision import dinov3
warnings.filterwarnings('ignore')
SHAPES = ['cross', 'ringcross', 'pinwheel', 'ring', 'wheel', 'star', 'disc']   # same order as js/engine.js
lab, pool, models = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), sys.argv[3]
E, EP = [np.hstack(dinov3(p, models, f + '.dinov3.npz')) for p, f in ((lab, sys.argv[1]), (pool, sys.argv[2]))]
y = np.array([SHAPES.index(r['label']) for r in lab]); rnd = np.array([r['src'] == 'random' for r in lab])
X, XP = np.array([r['x'] for r in lab]), np.array([r['x'] for r in pool])
rule = np.array([SHAPES.index(r['rule']) for r in lab])
G, LAM, VOTE, SURE = 1.0, 1.0, 0.1, 0.5

def teacher(tr):
    m = make_pipeline(StandardScaler(), LogisticRegression(C=.01, max_iter=3000)).fit(E[tr], y[tr])
    return lambda Z: m.predict_proba(Z)

def kernel(A, C): return np.exp(-G * ((A[:, None] - C[None]) ** 2).sum(2) / A.shape[1])

def student(tr, use_pool=True):
    """Ridge regression to one-hot names, on RBF distances to the hand-labelled plates only (keeps the file small)."""
    s = StandardScaler().fit(X[tr]); C = s.transform(X[tr]); A, T = C, np.eye(7)[y[tr]]
    if use_pool:
        p = teacher(tr)(EP); k = p.max(1) >= SURE
        A, T = np.vstack([C, s.transform(XP[k])]), np.vstack([T, np.eye(7)[p[k].argmax(1)]])
    b = T.mean(0); K = kernel(A, C)
    W = np.linalg.solve(K.T @ K + LAM * kernel(C, C) + 1e-6 * np.eye(len(C)), K.T @ (T - b))
    return s, C, W, b
def score(m, Z, r):
    s, C, W, b = m; return kernel(s.transform(Z), C) @ W + b + VOTE * np.eye(7)[r]

def report(name, runs):
    o = np.vstack([p for p, _ in runs]); t = np.concatenate([t for _, t in runs]); order = o.argsort(1)[:, ::-1]
    lead = np.take_along_axis(o, order[:, :1], 1)[:, 0] - np.take_along_axis(o, order[:, 1:2], 1)[:, 0]
    ok, two = order[:, 0] == t, (order[:, :2] == t[:, None]).any(1)
    print(f'{name:34s}{100 * ok.mean():.1f}%   in its top two {100 * two.mean():.1f}%')
    for cut in (.2, .3, .4):
        k = lead >= cut; print(f'    lead over {cut}: {100 * k.mean():.0f}% of plates, right {100 * ok[k].mean():.0f}%;  below: right {100 * ok[~k].mean():.0f}%, top two {100 * two[~k].mean():.0f}%')
    return ok
folds = [(tr, te[rnd[te]]) for r in range(6) for tr, te in StratifiedKFold(5, shuffle=True, random_state=r).split(X, y)]
print(f'{len(y)} labelled plates, {len(pool)} unlabelled; scored on {rnd.sum()} random labelled ones')
print(f"{'rules':34s}{100 * (rule == y)[rnd].mean():.1f}%")
report('small model, hand labels only', [(score(student(a, False), X[b], rule[b]), y[b]) for a, b in folds])
report('small model, taught by DINOv3', [(score(student(a), X[b], rule[b]), y[b]) for a, b in folds])
report('DINOv3', [(teacher(a)(E[b]), y[b]) for a, b in folds])

if '--write' in sys.argv:
    js = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js'); every = np.arange(len(y))
    P = teacher(every)(EP); o = P.argsort(1)[:, ::-1]; lead = P[np.arange(len(P)), o[:, 0]] - P[np.arange(len(P)), o[:, 1]]
    # n in base 36, then the name's digit, then the runner-up's digit when the call is close
    b36 = lambda n: (b36(n // 36) if n >= 36 else '') + '0123456789abcdefghijklmnopqrstuvwxyz'[n % 36]
    names = ' '.join(f"{b36(r['n'])}:{a[0]}{a[1] if l < .3 else ''}" for r, a, l in zip(pool, o, lead))
    open(js + '/shape-names.js', 'w').write("// Written by research/shape-model.py. Don't edit by hand.\n// Names DINOv3 gave to 4-fold plates 1/n: n in base 36, the name's place in SHAPES, then the runner-up's when the call was close.\n"
        f"export const NAMED_TO={max(r['n'] for r in pool)};\nexport default '{names}';\n")
    s, C, W, b = student(every); near = []
    for a, t in folds[:5]: c = StandardScaler().fit(X[a]); near += list(kernel(c.transform(X[t]), c.transform(X[a])).max(1))
    num = lambda a, d: [round(float(v), d) for v in a]
    m = dict(labels=len(y), g=G, vote=VOTE, near=round(float(np.quantile(near, .01)), 3), mu=[float(f'{v:.6g}') for v in s.mean_], sd=[float(f'{v:.5g}') for v in s.scale_],
             bias=num(b, 4), L=''.join(map(str, y)), Z=[num(z, 2) for z in C], W=[num(w, 3) for w in W.T])
    open(js + '/shape-model.js', 'w').write("// Written by research/shape-model.py. Don't edit by hand.\nexport default " + json.dumps(m, separators=(',', ':')) + ';\n')
    print('names', len(pool), 'close', int((lead < .3).sum()), {SHAPES[i]: int((o[:, 0] == i).sum()) for i in range(7)}, 'weights up to', round(float(abs(W).max()), 2))
