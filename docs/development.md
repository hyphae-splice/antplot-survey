# Development

## Layout

The site has no build step and no libraries. Its only external requests are two Google Fonts (Cormorant Garamond and Inter), and it falls back to system fonts without them.

| File | Holds |
|------|-------|
| `index.html` | Markup and styles, light and dark themes, and the phone layout |
| `js/engine.js` | Pure functions, no DOM; see the table below |
| `js/content.js` | Atlas glyphs and entries, curator's picks, the paper's figure integers |
| `js/app.js` | The interface (imports the two modules above) |
| `js/shape-names.js`, `js/shape-model.js` | Shape names from DINOv3 and the small naming model. Written by `research/shape-model.py`: don't edit by hand |
| `js/survey-worker.js` | A module Web Worker that runs the *Lines and loops* scans off the main thread |
| `js/grid-worker.js` | A module Web Worker for the grid's all-pairs work: uniqueness, k-means and the map axes. The page falls back to running them itself if it can't start |
| `tests/engine.test.js` | Unit tests for the engine (`node --test`) |
| `tests/smoke.py` | Browser smoke test in headless Chromium (Playwright) |
| `research/` | Node scripts behind the findings; they import `js/engine.js` |
| `data/` | The survey dataset (CSV) |
| `.github/workflows/test.yml` | CI: unit tests, then the smoke test, on every push to `main` and every pull request |

`js/engine.js` contains:

- bit sources (`fracSource`, `langtonBits`, `parseBits`)
- the walk (`analyse`, `advance`, `plan`, `paint`)
- silhouette reading and families (`shape`, `family`, `symCat`, `complexity`)
- bit features and models (`bitFeat`, `stdz`, `ridgeFit`, `softmaxTrain`)
- breeding (`mate`)
- the survey (`quickKind`, `orderOfTwoIsOdd`, `primesUpTo`)
- share links (`encodeState`, `decodeState`)
- shape matching (`silhouetteGrid`, `maskSim`, `blur3`, `shapeScore`)

A **source** is `{pre: Uint8Array, per: Uint8Array | null}`: leading bits, then an optional repeating part. A **plan** adds the analysis, step count, bounding box and offsets. Painted **cells** use `0` = unvisited, `1` = white (bit 0), `2` = black (bit 1).

`js/app.js` is arranged in sections marked by `/* ===== … ===== */` comments: stage, sources and controls, thumbnails, classification grid, pattern intelligence, atlas and textiles, downloads, flipbook, breeding lab, tips, labelling, survey, collapsible sections, start.

## Running locally

Browsers load JavaScript modules only over HTTP, so serve the repo root:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Share links

The address bar's `#` holds the plate and its settings as tokens joined by `-`:

| Token | Meaning |
|-------|---------|
| `n18439` | 1/18439 |
| `f22x7` | 22/7 |
| `b1155x…` | a repeating bit string: its length, then the bits as hex |
| `vchart`, `vweave` | view (Granite is the default and is left out) |
| `pgilded` | palette |
| `d1` | start direction (0 up, 1 right, 2 down, 3 left) |
| `wmirror`, `g9`, `t0` | weave repeat, gap, thread texture off |

Links from earlier versions (`#n-18439`, `#f-22-7`) still open. *Copy link* uses the page's own address on GitHub Pages or localhost, and the public site's address elsewhere (inside Claude's artifact viewer, for example).

## Downloads

- **Inside Claude's artifact viewer:** the page asks for the `downloads` capability, and the viewer asks the person to confirm each file.
- **Elsewhere:** the page saves through an ordinary `<a download>` link.

The smoke test exercises the second path in Chromium, saving a PNG and an SVG in each view and the survey CSV, and checks each file's contents.

## Testing

```sh
node --test tests/engine.test.js
pip install playwright==1.63.0 && python -m playwright install chromium
python tests/smoke.py --shots /tmp/shots     # --shots saves screenshots
```

The unit tests check that:

- the period equals the order of 2 mod q, and even denominators match their odd part
- the net turn equals (2k − P) mod 4, and a plate is 4-fold exactly when P is odd
- `quickKind` agrees with the full analysis
- primes are 4-fold exactly when the order of 2 is odd, and are never 2-fold
- the prime share is near 7/24
- four plates match fixed sizes and cell hashes, and the paper's figure integers keep their families
- the twist score reads an upright or tilted cross as mirror-true and a pinwheel as twisted
- fast uniqueness matches a brute-force version, and k-means is deterministic
- the Langton check, digit parsing, share-link round trips, symmetry-keeping breeding, and rotation- and mirror-free shape matching all hold

The smoke test covers:

- page errors and the first plate
- the grid and the models
- six real downloads and the survey CSV
- share links, including old links and a bred child's link
- shape-steered breeding and the survey worker
- the opening animation, and that reduced motion skips it
- the plate panel fitting the first screen, on desktop and phone
- text contrast of at least 4.5 for everything visible, in both themes
- tips, section links, and the phone layout (no sideways scrolling, the grid stacked)

If you change the shape names on purpose, update the expected families in `tests/engine.test.js` and say so in the pull request.

## Research scripts

Run them from the repo root:

```sh
node research/survey.js       # writes data/: kinds of odd n to 199,999 and the prime shares to 10 million
node research/data.js         # scans 1/n to 50,001 and writes research/data.json (~20 s)
node research/cv.js           # scan-size study (repeated five-fold cross-validation)
node research/knn.js          # nearest-neighbour shape classifier
node research/steer.js        # width-steered breeding
node research/embeddings-data.js /tmp/plates.json /tmp/pool.json
python research/shape-model.py /tmp/plates.json /tmp/pool.json MODELS_DIR --write   # rebuilds the shape names
node research/hasse.js        # primes against Hasse's 7/24
python research/glyph-alpha.py && node research/shape-steer.js   # shape-steered breeding
```

`research/data.json` and `research/glyph-alpha.json` are generated, and git ignores them.

## Deploying

GitHub Pages serves the `main` branch root; `.nojekyll` makes it serve the files as they are. Merge to `main` and Pages rebuilds within a minute or two. The Claude artifact is published from the same files: `index.html` and `js/`.

## Performance notes

- Plates are capped at 36 million squares on the stage and periods at 12 million bits.
- Grid scans work in 30 ms slices. Survey scans and π, e and n! run in workers.
- Classifying odd n up to 100,000 takes about 3 s in the worker; up to 250,000, about 19 s.
- Uniqueness and the cluster map compare every plate with every other, which is fine up to a few thousand plates.
