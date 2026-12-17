# User guide

The page is one long scroll. The row of links under the title jumps to each section (opening it if collapsed). Click a section's title to collapse or expand it; *Expand all* and *Collapse all* sit at the end of that row. The *Plate details* and *View and export* boxes beside the stage fold the same way. The page remembers which sections you left open.

## Stage

The large slate panel shows the current plate. Its label (for example `1/18439`) sits top left.

- **Pan:** drag. **Zoom:** mouse wheel, pinch, or the `+` / `−` buttons. **Fit:** the Fit button or a double-click.
- The address bar keeps the plate, e.g. `#n-18439` or `#f-22-7`, so a link reopens it. Section links such as `#grid-sec` open that section without changing the plate.

### Number sources (tabs)

| Tab | What it plots |
|-----|---------------|
| **1/n** | The repeating binary digits of 1/n, starting at the first 1. Even n give the same plot as their odd part, because doubling only shifts the digits. ◀ ▶ (or ← →) step through odd n. |
| **p/q** | Any fraction: the integer part's bits first, then the repeating fraction. |
| **Langton's ant** | The classic ant's own trail read as bits (black = 1), re-plotted by the antplot rule. Chaos until step 9,977, then the 104-step "highway". |
| **n!** | Factorials up to 20,000!, trailing zeros removed. Computed in a background worker. |
| **π and e** | Up to 300,000 binary digits, computed exactly in a background worker. |
| **Random** | Random bits, as a control: most long strings look like this. |
| **Your bits** | Paste binary or hex; choose Auto, Hex or Binary; tick *Repeat forever* to treat it as a repeating pattern. |

In 1/n mode:

- **Find next** jumps to the next n whose plate matches the chosen kind (any 4-fold loop, 2-fold loop, frieze, or one shape family). **Shift + →** does the same.
- **Surprise me** picks a random 4-fold loop.
- **Flipbook** steps through n by itself at Fast, Steady or Slow speed, showing every odd n, only 4-fold loops, or only matches for *Find next*. Any other action stops it.

### Readout

Under the sources, the panel names the plate's **shape family** and lists:

- symmetry, period (bits in the repeat), turn per repeat, mirror match, complexity
- uniqueness (if the plate is in the current grid scan)
- **Guess from bits alone:** the width predicted before drawing, next to the real width, and the shape-family guess (✓ / ✗, marked unreliable because that model does no better than chance)
- extent, stitch counts (dark and light), and finished size on 14-count Aida cloth
- the first 200 bits of the repeat

### View, palette and export

- **Views:** *Granite* (pixels), *Pattern chart* (a printed chart ruled in tens and numbered), *Weave* (the plate repeated as cloth).
- **Weave options:** repeat type (straight, half-drop, brick, mirror, turned), space between repeats, and an over-and-under thread texture.
- **Palettes:** Granite, Blackwork (dark squares only, like the paper's section dividers), Chalk (light squares only), Gilded, Assisi red.
- **Ant starts facing:** rotates the whole plot. The paper notes the start direction is arbitrary.
- **Carved relief:** adds a drop shadow in the Granite view.
- **Trace the ant:** animates the walk at three speeds.
- **Copy image** copies the visible stage. **Download PNG / SVG** save the whole plate in the current view (for Weave, a 3 × 3 block of repeats).
- **More like this** lists the closest look-alikes from the grid scan (see Pattern intelligence).

## Classification grid

1. Choose **Fractions:**
   - *1/n*: reciprocals over a run of odd n.
   - *p/n*: a fixed numerator p over odd n coprime to it.
   - *k/n*: every odd k with k/n in lowest terms, for one denominator n.
2. Set the start, how many numbers to scan, and whether to keep **loops only**. Seeds (plates under 14 squares) are dropped in loops-only mode. A plate identical to one already found is skipped.
3. **Build grid** starts a fresh scan; **Scan the next run** adds more.
4. Pick **Rows** and **Columns** from Shape, Symmetry, Complexity, Size, Uniqueness, or Cluster (learned, once clustering has run).
5. Click a cell, row heading or column heading to list its plates below, sortable by uniqueness, complexity, size, symmetry or denominator.
6. **Tapping a plate:** *Opens it* on the stage, or *Weaves it* (opens it in the Weave view). In weave mode, tapping a thumbnail inside a grid cell weaves that plate directly.

How each axis is measured is in [classification-and-ml.md](classification-and-ml.md).

## Breeding lab

- **Parents A and B:** type a fraction (e.g. `1/4943`) or press *Use stage plate*.
- **How to mix:**
  - *Splice*: the head of A joined to the tail of B, at random cut points.
  - *Shuffle*: each bit taken from A or B at random.
  - *Blocks*: alternating runs of A and B.
  - *XOR*: 1 where A and B differ.
- **Mutation:** the share of bits flipped at random (0–8%).
- **Keep 4-fold symmetry:** trims each child to an odd number of bits, which guarantees a 90° net turn and so a closed 4-fold loop.
- **Breed 8 children** from A and B. On each child: click the picture to open it on the stage, **Keep** it, or send it to **→ A** / **→ B**.
- **Breed from kept** makes the next generation from random pairs of kept children, which stay in the list.
- **Aim for a width:** set a target width (15–250 squares) and a strategy. The default lets the width model shortlist 300 candidates per child and draws only the best 10. Each child's label shows its real width and the target. The status line reports how many landed within ±25%.

## Pattern intelligence

All three panels learn from the current grid scan, so build or extend the grid first.

- **More like this:** the 12 plates closest to the stage plate.
- **Pattern map:** every plate placed by similarity and framed in its cluster's colour. Hover to preview, click to open. Choose 5–12 clusters and *Recluster*. Click a legend chip to list that cluster in the grid.
- **Reading the bits without drawing:** five-fold cross-validated scores for the width model (R², typical miss, large-or-small accuracy) and the shape-family classifier, each against a baseline, with the spread between folds. *Retrain* re-runs it.

## Symbol atlas, Stitch and weave, galleries

- **Atlas cards:** example plates and a *Find …* button that opens the grid filtered to the matching family.
- **Stitch-and-weave cards:** each button sets up the stage to match that tradition.
- **Curator's picks** and **From the paper:** click any plate to open it.
