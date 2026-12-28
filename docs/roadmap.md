# Review and roadmap

*Updated 28 December 2026.*

## Where things stand

The site is split into modules (`js/engine.js`, `js/content.js`, `js/app.js` and a survey worker), with no build step. The engine is shared by the page, the research scripts and the tests.

- **Unit tests:** 18 engine tests pass (`node --test tests/engine.test.js`).
- **Browser smoke test:** 39 checks pass in headless Chromium (`python tests/smoke.py`). They include real PNG and SVG downloads in all three views, the survey CSV, share links, the opening animation, the phone layout, and the contrast of all visible text in both themes. `--url` points it at a deployed copy instead.
- **CI:** GitHub Actions runs both on every pull request and every push to `main`; the first run, on pull request #2, passed.

## Done on 28 December: learned shape names

| Item | Result |
|------|--------|
| Labels | 158 more by Claude, 368 in all, including 120 random plates that serve as a fair test |
| DINOv3 names | On held-out random plates DINOv3 matches the labels 73% of the time, against 57% for the rules. It named 1,141 plates offline; the page ships the names, not the model |
| Small model | Bred plates and other fractions are named in the page by a model taught by DINOv3: 66% |
| Honesty about doubt | Close calls name a runner-up; otherwise names match the labels about 84% of the time |
| Atlas examples | Six symbols had examples whose shape didn't match; replaced |

## Done on 24 December: design review

| Area | Change |
|------|--------|
| Fixes | The plate panel stretched to match the controls and was 1,469 px tall, so a laptop showed only the top of the first plate; it now fits the window and stays in view. In the light theme the zoom labels were invisible and gallery fractions had a contrast of 1.9; both fixed. The smoke test now checks panel fit, and the contrast of all visible text |
| Plate controls | 43 controls beside the first plate became 9; the rest are under *Save or share* and *More options* |
| Plate details | Shape, symmetry, size, repeat length and bits first; other measurements folded. The per-plate shape guess, stitch counts and Aida size are gone |
| Explore | 4-fold loops only by default, over 3,000 numbers (291 plates) instead of all loops over 600 (210 plates, 151 of them knots). The table became thumbnails with details on tap, and cluster names no longer appear next to shape names |
| Order | Plate, Gallery, Explore, Breed, Symbols, Research. *Research* groups Pattern intelligence, Lines and loops, and labelling |
| First visit | A one-line explanation under the title, and the ant draws the first plate |
| Gallery | Seven larger picks, one of them double size, with captions on the page background; seven more in a fold |
| Length | First-visit height: about 6,600 → 4,700 px on a desktop, and 13,700 → 7,900 px on a phone |

The width model now learns from 4-fold plates only. In a quick check (32 bred children per target), steering hit within ±25% 32, 32 and 24 times for widths of 50, 100 and 200, against 32, 32 and 20 with the old default scan.

## Done on 23 December

| Item | Result |
|------|--------|
| Twist score | Mirror match about any axis on a polar grid replaces the four-axis grid test in the shape and symmetry rules. Agreement with the labels went from 45% to 51% (49% on held-out halves); pinwheels found went from 13 to 34 of 41, at the cost of over-calling pinwheels |
| Grid worker | Uniqueness, clustering and the map axes run in `js/grid-worker.js`. Longest pause on a 3,990-plate scan: 3.7 s → 85 ms |
| First labels | 210 plates labelled by Claude, by eye, blind to the rules (`data/labels-claude-v1.csv`). The rules agree on 45%; re-tuned thresholds reach 48% on held-out labels; a softmax classifier reaches 57% under 5-fold cross-validation (details in classification-and-ml). Thresholds left unchanged |
| Shorter page | 9 sections became 7: *Gallery* holds the picks with *From the paper* folded beneath; *Symbols and weaving* holds the atlas with *Stitch and weave* folded beneath. On a first visit, *Pattern intelligence*, *Lines and loops* and *Symbols and weaving* start collapsed. The plate list under the grid shows 20 rows, with *Show 40 more*. First-visit height went from about 15,600 px to 6,600 px on a desktop, and from 45,300 px to 14,200 px on a phone |
| Live site check | Headless Chromium against the GitHub Pages site (the version from pull request #1): it loads without errors, and PNG and SVG downloads in all three views give valid files |

## Done on 17 December

| Item | Result |
|------|--------|
| Split into modules; one engine | `research/engine.js` and `feat.js` removed; research reproduces the published numbers exactly from the shared engine |
| Automated tests and CI | Engine unit tests, the browser smoke test, and a GitHub Actions workflow |
| Survey panel and dataset | *Lines and loops*: odd n up to 250,000 and primes up to 10 million, in a worker, with charts and CSV; `data/` holds odd n to 199,999 and the prime shares |
| Shareable links | View, palette, direction and weave settings in the link; bred children and repeating custom bits as hex; old links still open; *Copy link* |
| Shape steering | Aim at an atlas symbol or the stage plate; *Evolve 10 generations*; *Closest plate in the scan → A*; tested offline (see classification-and-ml) |
| Ground truth | *Label plates by eye*, with agreement, disagreements and a CSV export |
| Phones | The grid stacks into rows with two columns of cells; no sideways scrolling |
| Light theme | Follows the system setting or the viewer's `data-theme` |
| Less text on screen | Section introductions, hints and card descriptions moved into ⓘ tips and hover cards; the Sources section moved to the docs |
| Downloads | Tested in headless Chromium: six files in three views, plus the survey CSV, each checked for valid contents |

## Still open

| Area | Finding | Weight |
|------|---------|--------|
| Shared labelling set | Paused. The next check is to have other AI models label the 120 random plates and compare | Medium |
| Labels | One labeller so far (Claude). Rosettes, pinwheels and pierced wheels are the names in most doubt | Medium |
| Downloads | Checked in headless Chromium on the live site and locally, but not yet by hand in a desktop browser, or inside Claude's artifact viewer (where saving goes through the viewer's confirmation) | Low |
| Shape steering | Gains are modest (0.03–0.13 in six generations), and it ends about level with the best existing plate | Low |

## A new result: which primes give 4-fold loops

*How it works* shows that 1/n gives a 4-fold loop exactly when its period, the order of 2 mod n, is **odd**. For primes this is a solved problem: Hasse proved in 1966 that the order of 2 mod p is odd for a density of **7/24** of primes. Checked here ([`research/hasse.js`](../research/hasse.js)):

| Primes below | Share giving 4-fold loops |
|-------------:|--------------------------:|
| 10,000 | 28.56% |
| 100,000 | 29.16% |
| 1,000,000 | 29.23% |
| 3,000,000 | 29.19% (216,815 primes) |
| 10,000,000 | 29.18% (664,578 primes) |
| *Hasse's density* | *7/24 = 29.17%* |

For every prime from 3 to 20,000 (2,261 of them), the drawn plate's kind matches the odd-order test.

Across all odd n below 200,000 the mix is different, because composite n tend to have even orders:

| Kind | Share |
|------|------:|
| Frieze (line) | 57.8% |
| 2-fold loop | 33.7% |
| 4-fold loop | 8.3% |
| Closed after one repeat | 0.1% |

Primes also never give 2-fold loops (Midy's theorem; see *How it works*). The *Lines and loops* section on the page now runs these counts live.

This answers part of the paper's open question of whether you can tell from the integer if its reciprocal gives a line or a loop. The kind is decided exactly by the period's parity and the net turn, and for primes the long-run share of 4-fold loops is known in closed form.

## Plan

### Next

1. **A second opinion on the labels:** have other models or people label `data/labels-claude-v2-random.csv`'s plates without seeing the names, and report agreement.
2. **Check downloads by hand** in a desktop browser on the live site, and inside Claude's artifact viewer.
3. **Worker for uniqueness and clustering,** so big grid scans never pause the page.

### Then

4. **Better shape steering:** search the whole survey for the best-matching starting plates, then evolve from several of them at once rather than from two parents.
5. **Width law:** fit how width grows with period, using `data/` and the walk's balance, and write the law down.
6. **Printable chart PDF:** a stitch or weave chart with a legend, a thread count per colour, page tiling and a centre mark.
7. **Motion export:** GIF or MP4 of *Trace the ant* and of the flipbook.
8. **Relief export:** STL height-maps for 3D printing or carving a plate as a tile.

### Later

9. **Inside Claude:** let the page ask Claude to name and describe a plate from its image, and keep a shared wall of favourites with the artifact's database capability.
10. **On GitHub:** a gallery of finds, fed by share links in pull requests or Discussions.
