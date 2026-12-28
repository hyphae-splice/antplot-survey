# User guide

The page is one long scroll: **Plate**, **Gallery**, **Explore**, **Breed**, **Symbols and weaving**, **Research**. The links under the title jump to each one (opening it if collapsed). Click a section's title to collapse or expand it; smaller folds, marked + and −, work the same way. On a first visit *Symbols and weaving* and *Research* start collapsed; after that the page remembers what you left open. Links can point to a section or a sub-section (for example `#paper-sec` or `#survey-sec`), which opens it.

Explanations sit behind small ⓘ buttons beside headings and labels: hover or focus one to read it, or tap it on a phone. Each atlas and textile card shows its description when you hover over it or tab to it. The page follows your system's light or dark setting.

## Plate

The large slate panel shows the current plate. Its label (for example `1/18439`) sits top left. On a wide screen the panel fits the window and stays in view while the controls beside it scroll.

- On a plain visit the ant draws the first plate in about 3.5 seconds; *Skip to the end* finishes it at once. Links to a plate or section skip the drawing, and so does a system set to reduce motion.
- **Pan:** drag. **Zoom:** mouse wheel, pinch, or the `+` / `−` buttons. **Fit:** the Fit button or a double-click.
- The address bar keeps the plate and its settings, e.g. `#n4943-vweave-pgilded`, so a link reopens it exactly. Section links such as `#grid-sec` open that section without changing the plate.

The main controls:

- **Number n**, with ◀ ▶ (or the ← → keys) to step through odd n.
- **Surprise me** picks a random 4-fold loop.
- **Trace the ant** animates the walk. Slow takes about 12 seconds, medium 5 and fast 2, whatever the plate's length; set the speed under *More options*.
- **Save or share** holds the downloads, *Copy image* and *Copy link*.
- **More options** holds everything else: number sources, *Find next*, the flipbook, views, palettes, start direction, trace speed and *More like this*.

### Number sources (More options → Draw from)

| Tab | What it plots |
|-----|---------------|
| **1/n** | The repeating binary digits of 1/n, starting at the first 1. Even n give the same plot as their odd part, because doubling only shifts the digits. |
| **p/q** | Any fraction: the integer part's bits first, then the repeating fraction. |
| **Langton's ant** | The classic ant's own trail read as bits (black = 1), re-plotted by the antplot rule. Chaos until step 9,977, then the 104-step "highway". |
| **n!** | Factorials up to 20,000!, trailing zeros removed. Computed in a background worker. |
| **π and e** | Up to 300,000 binary digits, computed exactly in a background worker. |
| **Random** | Random bits, as a control: most long strings look like this. |
| **Your bits** | Paste binary or hex; choose Auto, Hex or Binary; tick *Repeat forever* to treat it as a repeating pattern. |

In 1/n mode:

- **Find next** jumps to the next n whose plate matches the chosen kind (any 4-fold loop, 2-fold loop, frieze, or one shape family). **Shift + →** does the same.
- **Flipbook** steps through n by itself at Fast, Steady or Slow speed, showing every odd n, only 4-fold loops, or only matches for *Find next*. Any other action stops it.

### Plate details

The panel names the plate's **shape family** and says how it was named: by eye, by DINOv3 (an image model run offline), or as a close call with its runner-up. It then lists its symmetry, size, the length of its repeat and the first 200 bits.

*More measurements* adds the turn per repeat, twist (0 is mirror-true; above 0.22 counts as twisted), complexity, uniqueness (if the plate is in the current scan), and the width guessed from the bits alone next to the real width.

### View, palette and export

- **Views:** *Granite* (pixels), *Pattern chart* (a printed chart ruled in tens and numbered), *Weave* (the plate repeated as cloth).
- **Weave options:** repeat type (straight, half-drop, brick, mirror, turned), space between repeats, and an over-and-under thread texture.
- **Palettes:** Granite, Blackwork (dark squares only, like the paper's section dividers), Chalk (light squares only), Gilded, Assisi red.
- **Ant starts facing:** rotates the whole plot. The paper notes the start direction is arbitrary.
- **Carved relief:** adds a drop shadow in the Granite view.
- **Copy image** copies the panel as you see it. **Download PNG / SVG** save the whole plate in the current view (for Weave, a 3 × 3 block of repeats).
- **Copy link** copies a link to this plate with its view, palette, start direction and weave settings. A bred child or your own repeating bits travel in the link as hex. Langton's ant, factorials, π, e and random bits have no repeat, so they can't be linked. If the browser won't copy, the link appears in a box to copy by hand.
- **More like this** lists the closest look-alikes from the grid scan (see Pattern intelligence).

## Explore

The page scans a run of numbers and sorts the plates into a grid.

1. Pick **Rows** and **Columns** from Shape, Symmetry, Complexity, Size, Uniqueness, or Cluster (learned, once clustering has run).
2. **Scan more numbers** carries on from where the scan stopped.
3. Click a cell, row heading or column heading to list its plates below, sortable by uniqueness, complexity, size, symmetry or denominator. The list shows 24 thumbnails at first; *Show 48 more* extends it.
4. Click a thumbnail for its details, with buttons to open the plate or weave it.

**Scan options:**

- **Plates to keep:** *4-fold loops* (the default), *All loops* (adds the 2-fold knots, which are about four times as common), or *Everything, with friezes*. Plates under 14 squares are dropped unless you keep everything. A plate identical to one already found is skipped.
- **Fractions:** *1/n* (reciprocals over a run of odd n), *p/n* (a fixed numerator p over odd n coprime to it), or *k/n* (every odd k with k/n in lowest terms, for one denominator n).
- **Start at n** and **Odd numbers to scan.** The default is 3,000 numbers from 1,001, which gives 291 plates.
- **Tapping a plate:** *Shows its details*, or *Weaves it* (opens it in the Weave view). In weave mode, tapping a thumbnail inside a grid cell weaves that plate directly.
- **Build grid** starts a fresh scan with these settings.

On a phone the grid stacks: each row becomes a heading with its cells in two columns, each showing up to two plates, and empty cells are hidden.

How each axis is measured is in [classification-and-ml.md](classification-and-ml.md).

## Breed

- **Parents A and B:** type a fraction (e.g. `1/4943`) or press *Use current plate*.
- **How to mix:**
  - *Splice*: the head of A joined to the tail of B, at random cut points.
  - *Shuffle*: each bit taken from A or B at random.
  - *Blocks*: alternating runs of A and B.
  - *XOR*: 1 where A and B differ.
- **Mutation:** the share of bits flipped at random (0–8%).
- **Keep 4-fold symmetry:** trims each child to an odd number of bits, which guarantees a 90° net turn and so a closed 4-fold loop.
- **Breed 8 children** from A and B. On each child: click the picture to open it, **Keep** it, or send it to **→ A** / **→ B**.
- **Breed from kept** makes the next generation from random pairs of kept children, which stay in the list.
- **Aim:**
  - *A width*: set a target width (15–250 squares) and a strategy. The default lets the width model shortlist 300 candidates per child and draws only the best 10. Each child's label shows its real width and the target, and the status line reports how many landed within ±25%.
  - *A shape*: choose an atlas symbol, or *The current plate*, as the target; a small preview shows its silhouette. Each child is the best of 40 candidates by silhouette match, ignoring rotation, reflection and size, and its label shows the match out of 100.
    - *Closest plate in the scan → A* searches the grid scan for the best existing match and makes it Parent A.
    - *Evolve 10 generations* keeps the four best children each generation and reports the best match per generation. Press it again to stop.
- **Link** on a child copies a link that reopens it.
- Each atlas card's **Breed towards this** button sets the target and jumps here.

## Research

### Pattern intelligence

All three panels learn from the current grid scan, so build or extend the grid first.

- **More like this:** the 12 plates closest to the current plate.
- **Pattern map:** every plate placed by similarity and framed in its cluster's colour. Hover to preview, click to open. Choose 5–12 clusters and *Recluster*. Click a legend chip to list that cluster in the grid.
- **Reading the bits without drawing:** five-fold cross-validated scores for the width model (R², typical miss, large-or-small accuracy) and the shape-family classifier, each against a baseline, with the spread between folds. *Retrain* re-runs it.

### Lines and loops

The scans run in a background thread and start the first time you open this fold.

- **All odd denominators:** classifies every odd n up to 50,000, 100,000 or 250,000 as a 4-fold loop, a 2-fold loop, a frieze, or a loop closed after one repeat. The figures give the overall shares; the bars show the mix across 20 ranges of n. *Download CSV* saves every n with its period, number of ones, net turn and kind.
- **Prime denominators:** counts the primes below 1 million or 10 million whose 1/p is a 4-fold loop. The line shows the running share against Hasse's 7/24 (dashed).

### Label plates by eye

Open **Label plates by eye**.

- A plate from the Explore scan appears; choose its family with the buttons or the number keys 1–8. *Not sure* skips it, and *Undo* steps back.
- The page's name appears only after you choose, so it can't sway you.
- The panel reports how often the page agrees with you and your most common disagreements.
- Labels stay in your browser. *Download labels CSV* saves them, with the plate's measurements. *Clear my labels* (press twice) starts again.

## Gallery, and Symbols and weaving

*Symbols and weaving* holds the atlas, with *Stitch and weave* in a fold beneath it.

- **Atlas cards:** example plates, a *Find …* button that opens the grid filtered to the matching family, and *Breed towards this*. Hover over a card, or tab to it, for its description.
- **Stitch-and-weave cards:** each button sets up the plate view to match that tradition. Hover for the description.

The research sources for the atlas and textiles are listed in [symbols-and-textiles.md](symbols-and-textiles.md) rather than on the page.

- **Gallery:** seven of the curator's picks, with the other seven under *More picks* and the integers from the paper's figures under *From the paper*. Click any plate to open it.
