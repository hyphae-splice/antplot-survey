# Research scripts

Node scripts behind the findings in [docs/classification-and-ml.md](../docs/classification-and-ml.md). There are no dependencies; Node 18 or later works.

| Script | Does |
|--------|------|
| `engine.js` | Copy of the page's bit sources, walk, silhouette reader and shape families |
| `feat.js` | Copy of the page's bit-only features |
| `data.js` | Scans 1/n for odd n = 1,001–50,001, keeps 4-fold and 2-fold loops (no seeds), and writes `data.json` |
| `cv.js` | Scan-size study: repeated five-fold cross-validation of the width regression, the large/small call and the shape classifier |
| `knn.js` | Nearest-neighbour shape classifier (k = 1, 15, 51) against the baseline |
| `steer.js` | Width-steered breeding: unsteered, model only, draw all 40, and shortlist 300 → draw 10 |
| `hasse.js` | Share of primes below 3 million whose 1/p is a 4-fold loop, against Hasse's 7/24; checks the drawn kind for primes up to 20,000 and counts kinds for odd n below 200,000 |

```sh
node data.js && node cv.js && node knn.js && node steer.js && node hasse.js
```

Random subsets and folds use fixed seeds, so the cross-validation figures repeat exactly. `steer.js` also uses a fixed seed.
