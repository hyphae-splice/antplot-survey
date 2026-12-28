"""Turn plates into embeddings with a pretrained image model (ONNX). Shared by embeddings.py and shape-model.py."""
import os
import numpy as np, onnxruntime as ort
from PIL import Image
SLATE = (44, 82, 99)

def views(r):
    """The plate as the page draws it, upright and turned 45 degrees, plus the mirror image of each."""
    W, H = r['W'], r['H']
    im = Image.frombytes('RGB', (W, H), bytes(x for v in r['c'] for x in (SLATE, (243, 241, 234), (22, 22, 22))[v]))
    k = max(1, round(900 / max(W, H))); im = im.resize((W * k, H * k), 0); out = []
    for ang in (0, 45):
        q = im.rotate(ang, Image.BICUBIC, expand=True, fillcolor=SLATE)
        ys, xs = np.where(np.any(np.abs(np.asarray(q).astype(int) - SLATE) > 40, axis=2))
        q = q.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); S = int(max(q.size) * 1.1)
        c = Image.new('RGB', (S, S), SLATE); c.paste(q, ((S - q.width) // 2, (S - q.height) // 2))
        a = np.asarray(c.resize((224, 224), Image.LANCZOS)); out += [a, a[:, ::-1]]
    return np.stack(out)

unit = lambda z: z / np.linalg.norm(z, axis=-1, keepdims=True)
def embed(plates, path, mean, std, skip, cache=None):
    if cache and os.path.exists(cache):
        z = np.load(cache)
        if list(z['n']) == [r['n'] for r in plates]: return z['cls'], z['pat']
    s = ort.InferenceSession(path); cls, pat = [], []
    for r in plates:
        x = ((views(r) / 255 - mean) / std).astype(np.float32).transpose(0, 3, 1, 2)
        h, p = s.run(None, {'pixel_values': x}); cls.append(unit(p).mean(0)); pat.append(unit(h[:, skip:].mean(1)).mean(0))
    cls, pat = np.array(cls), np.array(pat)
    if cache: np.savez(cache, n=[r['n'] for r in plates], cls=cls, pat=pat)
    return cls, pat

def dinov3(plates, models, cache=None):
    return embed(plates, models + '/dino/model.onnx', np.array([.485, .456, .406]), np.array([.229, .224, .225]), 5, cache)

def siglip2(plates, models, cache=None):
    return embed(plates, models + '/sig/vision_model.onnx', .5, .5, 0, cache)
