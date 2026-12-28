# Classification and models

Everything here runs in the browser on the plates from the current grid scan. Nothing is sent anywhere.

## Reading a silhouette

For each plate, `shape()` treats every visited square as "ink" and measures:

| Measure | How |
|---------|-----|
| `fill` | ink squares ÷ bounding-box area |
| `hole` | size of the enclosed empty region at the exact centre (0 if the centre is inked or open to the outside), ÷ box area |
| `holes` | all enclosed empty squares (found by flood-filling empty space from the border), ÷ box area |
| `depth` | radial profile: in 72 directions from the centre, the 80th-percentile distance of ink, smoothed; `min ÷ max`. Low means deep gaps between arms. |
| `massDepth` | the same, using the *amount* of ink per direction |
| `mirror` | on a 24 × 24 coarse grid, the best overlap of the plate with its own reflection across the vertical, horizontal or either diagonal axis. Shown nowhere now; kept in the signature |
| `twist` | 1 − the best overlap of the plate with its own reflection about **any** axis through the centre, read on a polar grid (6 rings × 144 directions, each ring normalised so thin outer arms count as much as the core). 0 is mirror-true; pinwheels run higher |
| `intricacy` | edge squares ÷ the circumference of a circle with the same area (1 = perfectly round) |
| `desc` | a 30-number signature that rotating or mirroring the plate hardly changes: 8 radial ring masses, 8 angular harmonics of the ink profile, fill, holes, centre hole, depth, massDepth, mirror |

The 80th percentile (rather than the maximum) stops single stray squares from hiding a cross's arms.

## Shape families

A plate that drifts is a **frieze**, one under 14 squares wide is a **seed**, and a 2-fold loop is a **knot**. A 4-fold loop gets one of seven names: cross, ringed cross, pinwheel, ring, pierced wheel, rosette or disc. `familyPair()` in `js/engine.js` picks it from the first of these that applies:

1. **By eye.** 368 plates carry a hand label (`data/labels-claude-*.csv`), and keep it. Turned or mirrored copies count as the same plate.
2. **DINOv3.** Every other 1/n with n up to 30,001 (1,141 plates) was named offline by a classifier on top of [DINOv3](https://github.com/facebookresearch/dinov3), Meta's pretrained image model. The names are in `js/shape-names.js` (7 KB); the model itself isn't shipped.
3. **The small model.** Bred plates, other fractions and larger n are named in the page, from the measurements above, by a model taught by the labels and by DINOv3's confident names (`js/shape-model.js`, 56 KB).
4. **The rules** below, for a plate unlike any labelled one.

When the best two names score close together, the page says "Close call" and gives the runner-up.

| On random plates not used in training | Agrees with the labels | Right name in its top two | Right when sure |
|---|---:|---:|---:|
| Rules | 56.7% | | |
| Small model, hand labels only | 60.1% | 80.4% | |
| Small model, taught by DINOv3 | 65.6% | 82.9% | 83% (sure on 54%) |
| DINOv3 | 73.5% | 88.8% | 85% (sure on 63%) |

All 368 labels are one labeller's judgement (Claude's), so these figures say how well the names match that eye, not how right they are. Rings are easiest. Rosettes are hardest: in a cross-validated check, DINOv3 found 93% of rings but only 39% of rosettes.

### The rules

**Deep arms** means `depth < 0.5`, or `depth < 0.66` and `massDepth < 0.34`. Deep-armed plates are:

- **Pinwheel** if `twist > 0.22`
- else **Ringed cross** if `hole > 0.03`
- else **Cross**

Otherwise:

- **Ring** if `hole > 0.08`
- **Pinwheel** if `twist > 0.23`
- **Pierced wheel** if `holes > 0.09` or `hole > 0.025`
- **Rosette** if `massDepth < 0.45`
- else **Disc**

## The five grid axes

| Axis | Definition |
|------|------------|
| Shape | the family above |
| Symmetry | exact from the bits: 4-fold mirrored (`twist < 0.15`), 4-fold, 4-fold twisted (`twist > 0.22`), 2-fold, translation (frieze) |
| Size | plate width in squares; for friezes, the width of two repeats |
| Complexity | `log₂(period) × intricacy` |
| Uniqueness | z-score each signature across the scan; uniqueness is the root-mean distance to the 3 nearest other plates, shown as a percentile of the scan |

Size, complexity and uniqueness are split into quintiles for the grid: Tiny → Huge, Plain → Ornate, and Common → Singular.

Plates with the same signature (to three decimals) are treated as repeats and skipped. This matters most in k/n scans, where different numerators often give the same loop.

## Look-alikes (More like this)

The current plate's signature is z-scored with the scan's statistics. The page then lists the 12 scan plates with the smallest Euclidean distance. Because the signature ignores rotation and mirroring, a plate and its turned copy count as near-identical.

## Clusters and the pattern map

Uniqueness, k-means and the map axes compare every plate with every other, so they run in a background thread (`js/grid-worker.js`); see *Speed* below.

- **k-means** (k = 5–12, k-means++ seeding, a fixed seed, up to 40 iterations) on the z-scored signatures.
- **Names:** each cluster takes its most common shape family, plus the trait in which it differs most from the whole scan, measured in standard deviations: small/large, plain/ornate, twisted/mirrored, solid/open. Clashing names get II, III.
- **Map:** the two leading principal components of the signatures, found by power iteration with deflation on the covariance matrix. Thumbnails are plotted on those axes, clipped to the 2nd–98th percentile, and framed in their cluster colour.

## Reading the bits without drawing

These features are computed from the repeating bit string only, without walking the ant:

- `log₂ P` and the share of ones
- all 3-bit and 4-bit pattern frequencies (cyclic)
- runs per bit, and the longest run of ones and of zeros
- autocorrelation at lags 1, 2, 3, 4 and 8
- the range of the running ones-minus-zeros balance ÷ √P
- whether the net turn is 90° right

The features are z-scored on the training data. Two models use them:

1. **Width:** ridge regression (λ = 1, closed form) of `log₂ width`. Its prediction also gives a large-or-small call against the training median.
2. **Shape family of 4-fold loops:** softmax regression on families with at least 6 examples, trained by full-batch gradient descent (150 epochs, step 0.3, L2 penalty 0.001).

The page scores both by **five-fold cross-validation**: every plate is predicted once by a model trained without it. The **±** figure is the standard deviation across the five folds. Final models are then refitted on the whole scan for the stage readout and the breeding lab.

### How reliable are the scores? (scan size study)

Data: 9,716 loops with 4-fold or 2-fold symmetry from 1/n, n = 1,001–50,001. Random subsets of each size were scored by repeated five-fold cross-validation. Values are mean ± spread across repeats. Script: [`research/cv.js`](../research/cv.js).

| Plates in scan | Width R² | Typical width miss | Large/small accuracy (baseline) | Shape family accuracy (baseline) |
|---------------:|---------:|-------------------:|--------------------------------:|---------------------------------:|
| 100 | 0.86 ± 0.04 | ×1.22 | 90% ± 3 (60%) | too few 4-fold loops |
| 250 | 0.88 ± 0.01 | ×1.19 | 90% ± 1 (56%) | 22% ± 11 (21%) |
| 500 | 0.89 ± 0.01 | ×1.18 | 91% ± 2 (55%) | 20% ± 3 (25%) |
| 1,000 | 0.89 ± 0.01 | ×1.19 | 91% ± 1 (53%) | 22% ± 3 (27%) |
| 2,000 | 0.89 ± 0.00 | ×1.18 | 91% ± 0 (52%) | 25% ± 2 (29%) |
| 4,000 | 0.89 ± 0.00 | ×1.18 | 91% ± 0 (51%) | 27% ± 1 (28%) |

- **Width is written in the bits.** The model explains about 89% of the variance in log width. Half its guesses land within about 18% of the true width, and the scores are already steady at 250 plates. A bigger scan mostly narrows the spread.
- **Shape family is not.** At no scan size does the classifier beat always guessing the commonest family; more data only makes that clearer.
- **It is not just the linear model.** A k-nearest-neighbour classifier on the same features ([`research/knn.js`](../research/knn.js)), trained on the first 75% of the 2,164 four-way loops and tested on the rest, scored 18–23% for k = 1, 15 and 51, against a 31% baseline.

The default scan on the page (1/n, n = 1,001–2,199, 210 plates) covers a narrower range of sizes, so its R² is lower (about 0.73). Its typical miss is the same ×1.18.

This agrees with the paper, which found no obvious way to tell from an integer how its reciprocal's antplot will look. (Whether it is a line or a loop, and its symmetry order, are decided exactly by the net turn; see [how-it-works.md](how-it-works.md). What the loop looks like is not.)

## Breeding

Children are built from the parents' repeating bits:

| Method | Child |
|--------|-------|
| Splice | `A[0:i] + B[j:]` at random cut points |
| Shuffle | each bit from A or B at random, length the mean of the parents' lengths |
| Blocks | alternating runs of length 4–31 from A and B |
| XOR | `A[k] ⊕ B[k]` (cyclically), length the longer parent's |

Then each bit flips with the mutation probability. The child is capped at 30,001 bits and, with *Keep 4-fold symmetry*, trimmed to an odd length. *Breed from kept* draws random pairs from the kept set, so selection is by your eye: an interactive genetic algorithm.

### Aiming for a width

With **Aim for a width** on, each child is chosen from many candidates:

| Strategy | What it does |
|----------|--------------|
| Model shortlists 300, draw the best 10 (default) | Breed 300 candidates, rank them by the width model's prediction (no drawing), draw only the top 10, keep the one whose real width is closest. |
| Model only | Breed 40, keep the one with the closest *predicted* width. Nothing is drawn. |
| Draw all 40 | Breed 40, draw every one, keep the closest. No model. |

After each generation the lab reports how many children landed within ±25% of the target, and the median miss.

**Offline test** ([`research/steer.js`](../research/steer.js)): 60 random parent pairs of 4-fold loops for each target, splice with 1% mutation, odd length. Each cell gives the median miss, then the share of children within ±25% of the target.

| Target width | Unsteered | Model only (best of 40) | Draw all 40 | Shortlist 300 → draw 10 |
|-------------:|----------:|------------------------:|------------:|------------------------:|
| 25 | ×4.88, 2% | ×1.56, 25% | ×1.44, 40% | ×1.12, **63%** |
| 50 | ×3.32, 8% | ×1.40, 42% | ×1.09, 72% | ×1.04, **93%** |
| 100 | ×1.62, 22% | ×1.25, 52% | ×1.02, 100% | ×1.02, **100%** |
| 200 | ×1.59, 27% | ×1.27, 48% | ×1.02, 90% | ×1.03, **93%** |

The model alone roughly doubles the hit rate over unsteered breeding. Using it as a cheap filter before a small number of exact drawings works best: it draws a quarter as many candidates as *Draw all 40* and hits as often or more. Small targets are the hardest to hit with every strategy.

### Aiming for a shape

With **Aim: a shape**, the target is an atlas glyph or the current plate. Both are turned into 32 × 32 silhouettes:

- **Glyphs:** rasterised in the browser, cropped to their own box, and thresholded low enough to keep thin strokes.
- **Plates:** the share of visited squares in each cell of a square box around the centre.

The score (`shapeScore`) blurs both silhouettes with a 3 × 3 box, then takes Σmin ÷ Σmax of the two grids. It uses the best of the 8 rotations and reflections, so orientation and size don't matter. Each child is the best-scoring of 40 bred candidates. *Evolve 10 generations* keeps the four best each time.

**Offline test** ([`research/shape-steer.js`](../research/shape-steer.js)): parents 1/18439 and 1/4943, 6 generations of 8 children, 24 candidates each, 3 seeds. Each cell gives the best match in the first generation, then after six generations.

| Target | Plain score | Blurred score (used on the page) | Best existing 1/n plate (blurred), n ≤ 12,000 |
|--------|------------:|---------------------------------:|-----------------------------------------------:|
| Ringed cross | 0.44 → 0.52 | 0.55 → 0.60 | 0.58 (1/1031) |
| Chakana | 0.58 → 0.77 | 0.68 → 0.81 | 0.84 (1/5047) |
| Cross pattée | 0.54 → 0.71 | 0.64 → 0.71 | 0.68 (1/4079) |
| Brigid's cross | 0.48 → 0.55 | 0.61 → 0.64 | 0.66 (1/4271) |
| Sun cross | 0.36 → 0.44 | 0.59 → 0.62 | 0.58 (1/4007) |

- **Selection works, but slowly.** Six generations lift the match by 0.03–0.13 on the blurred score.
- **The result is about level with the best of 545 existing plates.** So the lab also offers *Closest plate in the scan → A*, to start from that plate.
- **The blurred score is kinder to thin-line glyphs** (the ring of the Celtic cross, the circle of the sun cross), which plates, being solid, can't reproduce exactly.
- **Randomising the crossover type and mutation rate** made no reliable difference, so the page keeps the controls you set.

## Ground truth: labelling by eye

The shape families come from hand-tuned rules, so the page lets you label plates yourself and measures the rules against you.

- Plates come from the current scan in a fixed random order; friezes and seeds are skipped.
- The rules' answer is hidden until you choose. A skip is recorded but left out of the agreement figure.
- Labels are kept in the browser's local storage under `antplot-labels`, and download as CSV with these columns: `fraction`, `your_label`, `rule_label`, `width`, `mirror`, `depth`, `centre_hole`, `holes` and `twist`.

The measurements are the ones the rules decide on (see *Shape families* above), so a set of labels is enough to re-tune the thresholds, or to fit a classifier on them.

### A first set of labels (December 2026)

[`data/labels-claude-v1.csv`](../data/labels-claude-v1.csv) holds 210 labels made by Claude, by eye, from contact sheets of 1/n plates (odd n from 1,001 to 60,000, 4-fold loops only, 30 drawn at random from each family the rules assign). The plates were shuffled and the rules' answers hidden while labelling. They are one labeller's judgement, not ground truth: labels from people are the better test, and the CSV format is open to more files.

[`research/labels.js`](../research/labels.js) measures the rules against them:

| Method | Agreement |
|--------|----------:|
| Always guess the commonest label (ring) | 23.3% |
| Current rules | 45.2% |
| Rules with re-tuned thresholds, tuned on half the labels and scored on the other half | 48.1% |
| Softmax on the 30-number signature plus the rule measurements, 5-fold cross-validated | 56.7% |

- **Rings and discs** are read best (28 of 49 and 22 of 43).
- **Pinwheels are the main miss.** The rules called 17 of 41 a cross or a ringed cross: the mirror score is too generous to arms that twist only slightly.
- **Discs and rosettes blur together.** The rules split 19 discs between wheels and rosettes, and called 9 rosettes crosses.
- **Re-tuning barely helps on unseen labels.** Tuned on all 210, the thresholds reach 61%, but only by folding most crosses and rosettes into pinwheels and discs. On held-out halves the gain is three points, so the page keeps the current thresholds.
- **A learned classifier does better** (57%), but with one labeller and 210 plates it is not yet worth replacing rules that can be explained. More labels, from more people, would settle it.

The figures in this table and the next section come from that first set. It was drawn evenly from the rules' own families, which over-represents the rules' mistakes, so it understates the rules and flatters other methods. The next section corrects this.

### More labels, and a fairer test (28 December 2026)

Two more files: [`labels-claude-v2-random.csv`](../data/labels-claude-v2-random.csv) (120 random 4-fold plates, n from 1,001 to 60,000, labelled without seeing any names) and [`labels-claude-v2-showpieces.csv`](../data/labels-claude-v2-showpieces.csv) (38 plates from the paper, atlas and gallery; some rule names had been seen, so these only train, and are never used for scoring).

- **A warning about the first set.** A small model trained on the first 210 labels scored about 63% on them by cross-validation, against 51% for the rules. On the 120 random plates it scored 53%, against 57% for the rules. It was not used.
- **DINOv3 and SigLIP 2.** Tested on the first set, neither beat the page's own measurements. Trained on all 368 labels and scored on held-out random plates ([`research/embeddings.py`](../research/embeddings.py)), both do:

| Input to the classifier | Agreement | Against the measurements (95% interval) |
|---|---:|---:|
| The page's measurements | 59.2% | |
| SigLIP 2, base | 67.9% | +8.8 points (+2.9 to +15.0) |
| DINOv3, small | 71.5% | +12.3 points (+5.6 to +19.2) |
| Measurements + SigLIP 2 | 66.2% | +7.1 points (+2.5 to +11.7) |
| Measurements + DINOv3 | 67.5% | +8.3 points (+3.5 to +13.8) |

[`research/shape-model.py`](../research/shape-model.py) builds the shipped names, with DINOv3 settings that were compared on the same random plates (so its 73.5% is slightly flattering).

The DINO Materials are used under Meta's [DINOv3 License](https://ai.meta.com/resources/models-and-libraries/dinov3-license/); none are included in this repo.

### Twist (23 December 2026)

The old mirror score tested only four fixed axes on a coarse grid. That failed both ways: a cross tilted off those axes looked twisted, and a pinwheel whose arms bend only near the tips could still match one axis. The new `twist` score tries every axis through the centre, on a polar grid where the outer rings count as much as the core. On a test drawing, an upright cross scores 0.00 and the same cross tilted by 11°, 20° or 34° scores 0.12–0.14, while the old grid score for the tilted cross fell to 0.24–0.40 and looked twisted. A pinwheel scores 0.33.

Measured against the 210 labels:

| | Old rules (`mirror`) | New rules (`twist`) |
|---|---:|---:|
| Agreement, all labels | 45.2% | 51.0% |
| Agreement, cut-offs chosen on one half and scored on the other | 44.8–45.7% | 48.6% |
| Pinwheels found (of 41) | 13 | 34 |
| Plates called pinwheels | 30 | 84 |
| How well the score alone separates pinwheels from crosses, ringed crosses and rosettes (AUC; 0.5 is chance) | 0.62 | 0.69 |

Both halves chose the same cut-off for deep-armed plates (0.22), which suggests it isn't luck. The cost: the rules now call too many plates pinwheels, taking 13 crosses and 17 rings with them. Requiring both the old and new scores to agree did no better. A tighter twist score, or more labels, would be the next step.

On the paper's figure integers, 7 of 45 changed family. 1/166951 and 1/88799 (swirling, now pinwheels) and 1/5807 (a straight saltire, now a cross) read better. 1/6911 and 1/42113 are borderline. 1/180943 and 1/18583, crosses with slightly curved arms, are now called pinwheels, which is worse.

### Speed

Uniqueness compares every plate with every other (about 8 million pairs for a 4,000-plate scan), and k-means and the map's principal axes go over the whole scan many times. These used to run on the page's main thread. They now run in `js/grid-worker.js`, with the same pure functions (`uniqRaw`, `kmeans`, `pca2` in `js/engine.js`) used by the tests, and uniqueness keeps only each plate's three nearest distances rather than sorting all of them. If a worker can't start, the page runs the same functions itself.

Measured in headless Chromium, scanning 4,000 numbers with *Loops only* off (3,990 plates): the longest pause went from 3.7 seconds to 85 ms, and the whole build from 9.1 to 8.0 seconds.

## Ideas not yet built

- Collect labels from several people, measure how often they agree with each other, then decide between re-tuned rules and a learned classifier.
- Ask Claude to name and describe a plate from its image (the page could use Claude's image capability when shown inside Claude).
- A shared wall of favourites, so ratings from many people could train a taste model.
