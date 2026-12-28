# Research scripts

Node scripts behind the findings in [docs/classification-and-ml.md](../docs/classification-and-ml.md) and [docs/how-it-works.md](../docs/how-it-works.md). They import the page's own engine (`../js/engine.js`), so their results always match what the page computes. They need Node 18 or later and nothing else, except `glyph-alpha.py`, which needs Playwright. Run them from the repo root.

| Script | Does |
|--------|------|
| `survey.js` | Writes `data/kinds-odd-n-3-to-199999.csv` (every odd n: period, ones, net turn, kind) and `data/primes-four-fold-share.csv` (share of primes giving 4-fold loops, to 10 million) |
| `labels.js` | Measures the shape rules against hand labels (default `data/labels-claude-v1.csv`, or a CSV given as an argument with `n,label` columns), re-tunes the thresholds on half and scores the other half, and cross-validates a softmax classifier |
| `embeddings-data.js` | Writes the labelled plates (and, with a second path, every other 4-fold 1/n up to 30,001) for the two scripts below |
| `embeddings.py`, `vision.py` | Compares DINOv3 and SigLIP 2 with the page's own measurements. Needs the two model files; see the script's header |
| `shape-model.py` | Trains and scores the page's shape names, and with `--write` rebuilds `js/shape-names.js` and `js/shape-model.js` |
| `data.js` | Scans 1/n for odd n = 1,001–50,001, keeps 4-fold and 2-fold loops (no seeds), and writes `data.json` |
| `cv.js` | Scan-size study: repeated five-fold cross-validation of the width regression, the large/small call and the shape classifier |
| `knn.js` | Nearest-neighbour shape classifier (k = 1, 15, 51) against the baseline |
| `steer.js` | Width-steered breeding: unsteered, model only, draw all 40, and shortlist 300 → draw 10 |
| `hasse.js` | Primes below 3 million against Hasse's 7/24; checks the drawn kind for primes to 20,000; counts kinds for odd n below 200,000 |
| `glyph-alpha.py` | Rasterises the atlas glyphs to alpha masks (`glyph-alpha.json`) in headless Chromium |
| `shape-steer.js` | Shape-steered breeding against five glyphs with four scoring variants, plus the best existing plate |

```sh
node research/survey.js && node research/data.js && node research/cv.js && node research/knn.js && node research/steer.js && node research/hasse.js
python research/glyph-alpha.py && node research/shape-steer.js
```

Random subsets and folds use fixed seeds, so the cross-validation figures repeat exactly. `steer.js` also uses a fixed seed.
