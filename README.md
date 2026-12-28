# Antplot survey

An interactive explorer for **antplots**: pictures made by feeding the binary digits of a number to a variant of Langton's ant. Reciprocals such as 1/18439 repeat forever, so their trails close into crosses, rings, pinwheels and pierced wheels that look like carved stone, or like charts you could stitch.

**Live site:** https://hyphae-splice.github.io/antplot-survey/

[![Tests](https://github.com/hyphae-splice/antplot-survey/actions/workflows/test.yml/badge.svg)](https://github.com/hyphae-splice/antplot-survey/actions/workflows/test.yml)

The app is plain HTML, CSS and JavaScript modules, with no build step and no dependencies apart from two Google Fonts. The engine (`js/engine.js`) is shared by the page, the research scripts and the tests.

## The rule

Read the binary digits of a number from left to right. For each bit, the ant:

| Bit | Paints its square | Then turns |
|-----|-------------------|------------|
| 1   | black             | 90° right  |
| 0   | white             | 90° left   |

It then steps forward one square. Unvisited squares are shown in a background colour so the full extent of the trail is visible.

The idea comes from Mark Agate, *Antplot: Visualising Long Binary Strings Using a Variation of Langton's Ant* (2022), with source code at [DoctorMark/Antplot](https://github.com/DoctorMark/Antplot/). This project is an independent browser implementation and survey built on that idea.

## What you can do

- **Plate:** watch the ant draw it, then plot 1/n, any fraction p/q, Langton's ant itself, factorials n!, π and e (up to 300,000 bits), random bits, or your own binary or hex digits. Pan, zoom, pinch.
- **Views:** granite pixels, a numbered pattern chart, or a woven repeat (straight, half-drop, brick, mirror, turned). Five palettes, including Blackwork and Assisi red.
- **Downloads and links:** PNG and SVG of the whole plate in the current view, and links that reopen a plate with its view, palette, start direction and weave settings. Links carry bred children too.
- **Flipbook:** step through n automatically, optionally showing only 4-fold loops or one shape family.
- **Explore:** scan a run of 1/n, p/n or k/n and sort the plates on any two of shape, symmetry, size, complexity, uniqueness and learned cluster. Shapes are named by eye, by DINOv3 (run offline) or by a small model in the page. Label plates yourself to compare, and download the labels as CSV.
- **Lines and loops:** classify every odd denominator up to 250,000 in a background thread, chart how the mix of friezes, 2-fold and 4-fold loops changes, compare primes with Hasse's 7/24, and download the results as CSV.
- **Breed:** cross two plates' repeating bits (splice, shuffle, blocks, XOR, plus mutation), keep favourites, and evolve them over generations. Children can be forced to keep 4-fold symmetry, and aimed at a target width (screened by the width model) or a target shape: any atlas symbol, or the current plate. *Evolve 10 generations* runs shape selection automatically.
- **Pattern intelligence:** look-alike search, a k-means cluster map, and two models that predict width and shape from the bits alone, scored by five-fold cross-validation, all in the browser.
- **Symbols and weaving:** twelve ancient crosses, knots and wheels, each paired with the antplot family that echoes it, and **Stitch and weave**: seven grid-based textile traditions, from blackwork to Jacquard punched cards, each linked to a matching view.
- **Gallery:** the curator's picks, and every integer labelled in the paper's figures.

The page follows your system's light or dark setting, works on phones, and keeps explanations in ⓘ tips that open on hover or tap.

## Documentation

| Guide | Covers |
|-------|--------|
| [User guide](docs/user-guide.md) | Every control on the page, section by section |
| [How it works](docs/how-it-works.md) | The bit sources, the walk, why reciprocals close into loops, symmetry |
| [Classification and models](docs/classification-and-ml.md) | Shape families, the five axes, look-alikes, clustering, the bits-only classifiers and their results |
| [Symbols and textiles](docs/symbols-and-textiles.md) | Research notes behind the atlas and the stitch-and-weave section, with sources |
| [Development](docs/development.md) | Code layout, running locally, tests and CI, research scripts, the dataset, deploying |
| [Review and roadmap](docs/roadmap.md) | Current review findings and the plan for what to build next |

## Findings so far

- Reciprocal antplots fall into three exact kinds, decided by the ant's net turn over one repeat: 90° gives a closed loop with 4-fold symmetry, 180° a loop with 2-fold symmetry, and 0° a frieze that drifts away forever.
- Among odd n up to 120,000, about 14,000 symmetric loops between 44 and 200 squares wide were found; the curated picks were chosen from these.
- **For primes, the share of 4-fold loops is known exactly.** 1/p gives a 4-fold loop exactly when the order of 2 mod p is odd. Hasse proved that holds for 7/24 of primes; among the 664,578 odd primes below 10 million the share is 29.18%, against 29.17%.
- **Primes never give 2-fold loops.** When the order of 2 is even, Midy's theorem makes the second half of the repeat the complement of the first, so the net turn is 0°. A prime denominator gives a 4-fold loop or a frieze, or, rarely, a loop that closes after one repeat (59 primes below a million).
- **Across all odd n the mix is different:** below 200,000, 57.8% friezes, 33.7% 2-fold loops, 8.3% 4-fold loops and 0.1% closed after one repeat. The full list is in [`data/`](data).
- **The bits predict a plate's width but not its shape.** Tested by cross-validation on 9,716 loops (1/n, n up to 50,000):
  - A ridge regression on bit-pattern features explains 89% of the variance in log width (typical miss about ±18%), steady from 250 plates up.
  - Neither a softmax nor a nearest-neighbour classifier beats always guessing the commonest shape family, at any scan size.

  This fits the paper's observation that no obvious link between an integer and its antplot's shape has been found.
- **The width model can steer evolution.** Letting it shortlist 300 bred candidates and drawing only the best 10 lands within ±25% of a target width 93–100% of the time for widths of 50–200 squares, against 8–27% for unsteered breeding.
- **Shape steering works, but slowly.** Selecting children by silhouette match lifts the match with an atlas symbol by 0.03–0.13 (on the page's 0–1 score) in six generations. That ends up about level with the best of 545 existing 1/n plates, so the lab can also start from the closest plate in the scan.

Details and tables: [classification-and-ml.md](docs/classification-and-ml.md). The scripts that produced them are in [`research/`](research).

## Running locally

Browsers only load JavaScript modules over HTTP, so serve the folder rather than opening the file directly:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

Run the tests:

```sh
node --test tests/engine.test.js           # engine unit tests (Node 18+)
pip install playwright && python -m playwright install chromium
python tests/smoke.py                      # browser smoke test, including real downloads
```

## Licence

- **Code:** the MIT License, in [LICENSE](LICENSE). This covers `index.html` and `js/` as software, the tests, and the scripts in `research/`.
- **Documentation and written content:** Creative Commons Attribution 4.0 International (CC BY 4.0), in [LICENSE-docs](LICENSE-docs). This covers the README, `docs/`, the written text in the page, the symbol drawings in `js/content.js`, and the datasets in `data/`.

You may reuse either with credit. The antplot idea and the integers labelled in the paper's figures belong to Mark Agate's paper and are cited, not relicensed.

## Credits

- Antplot concept and the integers in the paper's figures: Mark Agate (2022).
- Langton's ant: C. G. Langton, *Studying artificial life with cellular automata*, Physica D 22 (1986).
- Symbol glyphs in the atlas are simplified drawings made for this project.
