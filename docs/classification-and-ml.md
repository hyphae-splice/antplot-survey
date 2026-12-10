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
| `mirror` | on a 24 × 24 coarse grid, the best overlap of the plate with its own reflection across the vertical, horizontal or either diagonal axis |
| `intricacy` | edge squares ÷ the circumference of a circle with the same area (1 = perfectly round) |
| `desc` | a 30-number signature that rotating or mirroring the plate hardly changes: 8 radial ring masses, 8 angular harmonics of the ink profile, fill, holes, centre hole, depth, massDepth, mirror |

The 80th percentile (rather than the maximum) stops single stray squares from hiding a cross's arms.

## Shape families

Rules, applied in order:

1. Frieze if the plate drifts (0° net turn). Seed if under 14 squares wide. Knot if 2-fold.
2. For 4-fold loops, **deep arms** means `depth < 0.5`, or `depth < 0.66` and `massDepth < 0.34`. Deep-armed plates are:
   - **Pinwheel** if `mirror < 0.55`
   - else **Ringed cross** if `hole > 0.03`
   - else **Cross**
3. Otherwise:
   - **Ring** if `hole > 0.08`
   - **Pinwheel** if `mirror < 0.5`
   - **Pierced wheel** if `holes > 0.09` or `hole > 0.025`
   - **Rosette** if `massDepth < 0.45`
   - else **Disc**

The thresholds were tuned by eye against the integers in the paper's Figures 16–21. They are judgement calls, not ground truth. Several of the paper's "crosses" have curling arms and come out as pinwheels, and 1/18439 (which the paper likens to a Celtic cross) is a disc pierced by four holes, so it reads as a pierced wheel.

## The five grid axes

| Axis | Definition |
|------|------------|
| Shape | the family above |
| Symmetry | exact from the bits: 4-fold mirrored (`mirror ≥ 0.72`), 4-fold, 4-fold twisted (`mirror < 0.55`), 2-fold, translation (frieze) |
| Size | plate width in squares; for friezes, the width of two repeats |
| Complexity | `log₂(period) × intricacy` |
| Uniqueness | z-score each signature across the scan; uniqueness is the root-mean distance to the 3 nearest other plates, shown as a percentile of the scan |

Size, complexity and uniqueness are split into quintiles for the grid: Tiny → Huge, Plain → Ornate, and Common → Singular.

Plates with the same signature (to three decimals) are treated as repeats and skipped. This matters most in k/n scans, where different numerators often give the same loop.

## Look-alikes (More like this)

The stage plate's signature is z-scored with the scan's statistics. The page then lists the 12 scan plates with the smallest Euclidean distance. Because the signature ignores rotation and mirroring, a plate and its turned copy count as near-identical.

## Clusters and the pattern map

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

They are z-scored. Two softmax (multinomial logistic) regressions are then trained by full-batch gradient descent (300 epochs, step 0.3, L2 penalty 0.001). A fixed random quarter of the plates is held out for scoring.

1. **Large or small:** is the plate wider than the scan's median?
2. **Shape family of 4-fold loops:** families with at least 6 examples.

Each is reported against the baseline of always guessing the commonest answer.

### Results

| Test | Accuracy | Baseline |
|------|----------|----------|
| Large vs small, default scan (1/n, n = 1,001–2,199, 210 plates, 50 held out) | 92% | 62% |
| Large vs small, offline (864 four-way loops, n = 1,001–20,001) | 86% | 58% |
| Shape family, offline (same 864) | 30% | 28% |
| Open centre vs solid, offline | 53% | 55% |
| Armed vs compact, offline | 58% | 60% |

**Size is written in the bits; shape mostly is not.** Longer, more lopsided strings wander further before closing, which the balance-range and period features capture. Shape seems to depend on how the walk folds back on itself, which these features don't see. That agrees with the paper, which found no obvious way to tell from an integer whether its reciprocal's antplot will be a line or a loop, or how symmetric it will be. (The line-or-loop question is in fact decided exactly by the net turn; see [how-it-works.md](how-it-works.md).)

Results vary with the scan and the random split; larger scans give steadier numbers.

## Breeding

Children are built from the parents' repeating bits:

| Method | Child |
|--------|-------|
| Splice | `A[0:i] + B[j:]` at random cut points |
| Shuffle | each bit from A or B at random, length the mean of the parents' lengths |
| Blocks | alternating runs of length 4–31 from A and B |
| XOR | `A[k] ⊕ B[k]` (cyclically), length the longer parent's |

Then each bit flips with the mutation probability. The child is capped at 30,001 bits and, with *Keep 4-fold symmetry*, trimmed to an odd length. *Breed from kept* draws random pairs from the kept set, so selection is by your eye: an interactive genetic algorithm.

## Ideas not yet built

- Breed towards a target size using the size classifier as a fitness function.
- Ask Claude to name and describe a plate from its image (the page could use Claude's image capability when shown inside Claude).
- A shared wall of favourites, so ratings from many people could train a taste model.
