# Review and roadmap

*Updated 17 December 2026.*

## Where things stand

The site is split into modules (`js/engine.js`, `js/content.js`, `js/app.js` and a survey worker), with no build step. The engine is shared by the page, the research scripts and the tests.

- **Unit tests:** 13 engine tests pass (`node --test tests/engine.test.js`).
- **Browser smoke test:** 23 checks pass in headless Chromium (`python tests/smoke.py`). They include real PNG and SVG downloads in all three views, the survey CSV, share links, both themes and the phone layout.
- **CI:** GitHub Actions runs both on every pull request and every push to `main`.

## Done since the last review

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
| Labels | The labelling tool exists, but no labels have been collected yet, so the rules are still unmeasured | Medium |
| Downloads | Not yet checked by hand on the live site in a desktop browser, or inside Claude's artifact viewer (where saving goes through the viewer's confirmation) | Low |
| CI | The workflow's first run on GitHub is still to be confirmed | Low |
| Scale | Uniqueness and clustering compare every plate with every other; a scan of 4,000 numbers with *Loops only* off can pause the page for about a second | Low |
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

1. **Collect labels:** label 200–300 plates, download the CSV, and commit it to `data/`. Then report how often the rules agree, re-tune the thresholds (or fit a small classifier on the rule measurements), and check it on held-out labels.
2. **Confirm the first CI run** on GitHub, and check downloads by hand in a desktop browser on the live site.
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
