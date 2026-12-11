# Review and roadmap

*Review of the build as of 11 December 2026, and a plan for what to do next.*

## Where things stand

The explorer works end to end, in the artifact viewer and on GitHub Pages. In a headless check at 1200 × 800 and 390 × 844:

- **Speed:** the first plate draws in about 1.3 s. The default grid scan and model training finish by 1.4 s, and the worst main-thread pause during a rebuild is about 0.1 s.
- **Errors and layout:** no console errors, and no sideways scrolling on a phone.
- **Accessibility basics:** every input has a label, every button has a name, and no control is under 32 px tall. The stage canvas now has a text description that updates with each plate.

**GitHub Pages is serving the first commit.** Pull request #1 (licences, cross-validation, width steering, the cross-stitch removal, collapsible sections) needs merging before the live site catches up.

## Review findings

### Fixed in this round

| Issue | Fix |
|-------|-----|
| Clicking a section link reset the stage to 1/18439, because the router treated any unknown `#` as "default plate" | The router now only reacts to `#n-…` and `#f-…`, and opens and scrolls to sections |
| Long page, hard to get around on a phone | Every section below the stage collapses, as do the *Plate details* and *View and export* boxes. *Expand all* and *Collapse all* are in the nav, and the state is remembered |
| The stage had no heading or text description for screen readers | Added a hidden "Stage" heading, and an `aria-label` that names the plate, its family and its size |

### Still open

| Area | Finding | Weight |
|------|---------|--------|
| Code structure | One ~1,300-line HTML file. The engine is duplicated in `research/engine.js`, and the two copies have already drifted once (the family rules) | High |
| Tests | No automated tests; checks are manual and headless screenshots | High |
| Sharing | Links only encode `1/n` and `p/q`. A bred child, a view, a palette or a weave setting can't be shared | Medium |
| Ground truth | Shape families come from hand-tuned thresholds checked by eye against about 40 plates. There are no human labels to measure them against | Medium |
| Scale | Uniqueness and clustering compare every plate with every other. A 4,000-number scan with *Loops only* off could pause the page for about a second | Low |
| Phones | The classification grid needs sideways scrolling below about 760 px; a stacked layout would read better | Low |
| Theme | The page is dark only. It reads well, but ignores a light-mode preference | Low |
| Downloads on Pages | They use a plain browser download there, but this hasn't been tested in a real browser | Low |

## A new result: which primes give 4-fold loops

*How it works* shows that 1/n gives a 4-fold loop exactly when its period, the order of 2 mod n, is **odd**. For primes this is a solved problem: Hasse proved in 1966 that the order of 2 mod p is odd for a density of **7/24** of primes. Checked here ([`research/hasse.js`](../research/hasse.js)):

| Primes below | Share giving 4-fold loops |
|-------------:|--------------------------:|
| 10,000 | 28.56% |
| 100,000 | 29.16% |
| 1,000,000 | 29.23% |
| 3,000,000 | 29.19% (216,815 primes) |
| *Hasse's density* | *7/24 = 29.17%* |

For every prime from 3 to 20,000 (2,261 of them), the drawn plate's kind matches the odd-order test.

Across all odd n below 200,000 the mix is different, because composite n tend to have even orders:

| Kind | Share |
|------|------:|
| Frieze (line) | 57.8% |
| 2-fold loop | 33.7% |
| 4-fold loop | 8.3% |
| Closed after one repeat | 0.1% |

This answers part of the paper's open question of whether you can tell from the integer if its reciprocal gives a line or a loop. The kind is decided exactly by the period's parity and the net turn, and for primes the long-run share of 4-fold loops is known in closed form.

## Plan

### Phase 0 — now

1. **Merge pull request #1** so the live site catches up.
2. Confirm in a real browser on Pages that PNG and SVG downloads save.

### Phase 1 — foundations (make change safe)

3. **Split the file into ES modules,** with no build step:
   - `engine.js`: bit sources, walk, silhouette, families, features
   - `views.js`, `grid.js`, `models.js`, `breed.js`, `ui.js`

   The page and `research/` would import the same `engine.js`, ending the drift. Both GitHub Pages and the artifact viewer can serve several files.
4. **Unit tests with `node --test`.** Check that:
   - the period equals the order of 2 mod q
   - the net turn equals (2k − P) mod 4
   - the Hasse check and the drawn kind agree
   - a few plates have fixed cell hashes
   - family rules give the right answer on the paper's figures
5. **GitHub Actions:** run the tests and a headless smoke test on every pull request.
6. **Shareable state in the link:** view, palette, start direction, weave settings, and bred children as hex-encoded bits (e.g. `#b-…`).

### Phase 2 — the survey (the science)

7. **Line, 2-fold or 4-fold panel:** show the shares in the current scan next to Hasse's 7/24 for prime denominators, and plot how the shares change with n.
8. **Big scans in a Web Worker:** survey 1/n up to 10⁶ off the main thread. Publish the dataset (fraction, kind, period, width, family, signature) as CSV in the repo, with summary charts.
9. **Ground truth for shapes:** add a "label this plate" mode, with keyboard shortcuts and a CSV export. Collect a few hundred human labels, then re-tune or learn the family rules and report agreement.
10. **Width law:** fit how width grows with period. The ridge model suggests width is close to a power of P adjusted by the walk's balance. Write the law down and test it on the big scan.

### Phase 3 — making things

11. **Shape steering:** evolve towards a chosen atlas symbol by rasterising its glyph and scoring children on silhouette similarity, with the width model as a cheap pre-filter.
12. **Printable chart PDF:** a stitch or weave chart with a legend, a thread count per colour, page tiling and a centre mark.
13. **Motion export:** GIF or MP4 of *Trace the ant* and of the flipbook.
14. **Relief export:** STL height-maps for 3D printing or CNC-carving a plate as a stone tile.
15. **Light theme** that follows the viewer's preference.

### Phase 4 — sharing and community

16. **Inside Claude:** let the page ask Claude to name and describe a plate from its image, and keep a shared wall of favourites with the artifact's database capability.
17. **On GitHub:** a "finds" gallery fed by pull requests or Discussions, with each find's link and a thumbnail.

### Suggested order

Phase 0, then items 3–5 (a day of work that makes everything after it safer), then 7 and 8 (the most interesting science for the least effort), then 6 and 11 (the most fun for users). The rest can follow interest.
