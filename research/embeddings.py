"""Do pretrained vision models name plates better than our own measurements?

Compares DINOv3 ViT-S/16 and the SigLIP 2 base image encoder with the measurements in js/engine.js,
training on every labelled plate and scoring only on held-out random plates.

    node research/embeddings-data.js /tmp/plates.json
    python research/embeddings.py /tmp/plates.json MODELS_DIR

MODELS_DIR needs dino/model.onnx (+ model.onnx_data) and sig/vision_model.onnx, from Hugging Face:
onnx-community/dinov3-vits16-pretrain-lvd1689m-ONNX (86 MB, Meta's DINOv3 licence: read it first) and
onnx-community/siglip2-base-patch16-224-ONNX (372 MB, Apache 2.0). They are not part of this repo.
Needs numpy, pillow, scikit-learn and onnxruntime. About 12 minutes on two CPU cores.
"""
import json, sys, warnings
import numpy as np
from vision import dinov3, siglip2
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
warnings.filterwarnings('ignore')
plates, models = json.load(open(sys.argv[1])), sys.argv[2]
E = {'DINOv3': dinov3(plates, models), 'SigLIP 2': siglip2(plates, models)}
y = np.array([r['label'] for r in plates]); rule = np.array([r['rule'] for r in plates]); rnd = np.array([r['src'] == 'random' for r in plates])
B = np.array([r['x'] for r in plates])

def predict(blocks, kind, a, b):
    A, T = [], []   # each block standardised and given equal weight whatever its length
    for X in blocks:
        s = StandardScaler().fit(X[a]); A.append(s.transform(X[a]) / X.shape[1] ** .5); T.append(s.transform(X[b]) / X.shape[1] ** .5)
    m = SVC(C=3, gamma=1 / len(blocks)) if kind == 'svm' else LogisticRegression(C=3, max_iter=3000)
    return m.fit(np.hstack(A), y[a]).predict(np.hstack(T))

groups = {'measurements': [([B], k) for k in ('svm', 'log')]}
for n, pair in E.items():
    groups[n] = [([X], k) for X in pair for k in ('svm', 'log')]
    groups['measurements + ' + n] = [([B, X], k) for X in pair for k in ('svm', 'log')]
print(f'{len(y)} plates, scored on {rnd.sum()} random ones. Rules {100 * (rule == y)[rnd].mean():.1f}%')
REP, res = 4, {}
for g, C in groups.items():
    hit = np.zeros((REP, len(y)))
    for r in range(REP):
        for a, b in StratifiedKFold(5, shuffle=True, random_state=r).split(B, y):
            inner = list(StratifiedKFold(4, shuffle=True, random_state=r).split(a, y[a]))   # settings chosen on training plates only
            best = max(C, key=lambda c: sum((predict(*c, a[p], a[q]) == y[a[q]]).sum() for p, q in inner))
            hit[r, b] = predict(*best, a, b) == y[b]
    res[g] = hit.mean(0)[rnd]
    print(f'{g:26s}{100 * res[g].mean():.1f}%', flush=True)
rng = np.random.default_rng(0)
for g, h in res.items():
    d = h - res['measurements']
    if g != 'measurements':
        q = [100 * d[rng.integers(0, len(d), len(d))].mean() for _ in range(4000)]
        print(f'{g}: {100 * d.mean():+.1f} points against measurements, 95% interval {np.percentile(q, 2.5):+.1f} to {np.percentile(q, 97.5):+.1f}')
