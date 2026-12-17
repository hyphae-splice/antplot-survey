# Antplot survey

An interactive explorer for **antplots**: pictures made by feeding the binary digits of a number to a variant of Langton's ant. Reciprocals such as 1/18439 repeat forever, so their trails close into crosses, rings, pinwheels and pierced wheels that look like carved stone, or like charts you could stitch.

**Live site:** https://hyphae-splice.github.io/antplot-survey/

The whole app is one self-contained file, [`index.html`](index.html), with no build step and no dependencies apart from two Google Fonts.

## The rule

Read the binary digits of a number from left to right. For each bit, the ant:

| Bit | Paints its square | Then turns |
|-----|-------------------|------------|
| 1   | black             | 90° right  |
| 0   | white             | 90° left   |

It then steps forward one square. Unvisited squares are shown in a background colour so the full extent of the trail is visible.

The idea comes from Mark Agate, *Antplot: Visualising Long Binary Strings Using a Variation of Langton's Ant* (2022), with source code at [DoctorMark/Antplot](https://github.com/DoctorMark/Antplot/). This project is an independent browser implementation and survey built on that idea.

## What you can do

- **Stage:** plot 1/n, any fraction p/q, Langton's ant itself, factorials n!, π and e (up to 300,000 bits), random bits, or your own binary or hex digits. Pan, zoom, pinch, or trace the ant step by step.
- **Views:** granite pixels, a numbered pattern chart, or a woven repeat (straight, half-drop, brick, mirror, turned). Five palettes, including Blackwork and Assisi red.
- **Downloads:** PNG and SVG of the whole plate in the current view.
- **Flipbook:** step through n automatically, optionally showing only 4-fold loops or one shape family.
- **Classification grid:** scan a run of 1/n, p/n or k/n and sort the plates on any two of shape, symmetry, size, complexity, uniqueness and learned cluster.
- **Breeding lab:** cross two plates' repeating bits (splice, shuffle, blocks, XOR, plus mutation), keep favourites, and evolve them over generations. Children can be forced to keep 4-fold symmetry, and steered towards a target width by the width model.
- **Pattern intelligence:** look-alike search, a k-means cluster map, and two models that predict width and shape from the bits alone, scored by five-fold cross-validation, all in the browser.
- **Symbol atlas:** twelve ancient crosses, knots and wheels, each paired with the antplot family that echoes it.
- **Stitch and weave:** seven grid-based textile traditions, from blackwork to Jacquard punched cards, each linked to a matching view.
- **Curator's picks** and every integer labelled in the paper's figures.

## Documentation

| Guide | Covers |
|-------|--------|
| [User guide](docs/user-guide.md) | Every control on the page, section by section |
| [How it works](docs/how-it-works.md) | The bit sources, the walk, why reciprocals close into loops, symmetry |
| [Classification and models](docs/classification-and-ml.md) | Shape families, the five axes, look-alikes, clustering, the bits-only classifiers and their results |
| [Symbols and textiles](docs/symbols-and-textiles.md) | Research notes behind the atlas and the stitch-and-weave section, with sources |
| [Development](docs/development.md) | Code layout, running locally, testing, research scripts, deploying |
| [Review and roadmap](docs/roadmap.md) | Current review findings and the plan for what to build next |

## Findings so far

- Reciprocal antplots fall into three exact kinds, decided by the ant's net turn over one repeat: 90° gives a closed loop with 4-fold symmetry, 180° a loop with 2-fold symmetry, and 0° a frieze that drifts away forever.
- Among odd n up to 120,000, about 14,000 symmetric loops between 44 and 200 squares wide were found; the curated picks were chosen from these.
- **For primes, the share of 4-fold loops is known exactly.** 1/p gives a 4-fold loop exactly when the order of 2 mod p is odd. Hasse proved that holds for 7/24 of primes; a check over the 216,815 odd primes below 3 million gives 29.19%, against 29.17%.
- **The bits predict a plate's width but not its shape.** Tested by cross-validation on 9,716 loops (1/n, n up to 50,000):
  - A ridge regression on bit-pattern features explains 89% of the variance in log width (typical miss about ±18%), steady from 250 plates up.
  - Neither a softmax nor a nearest-neighbour classifier beats always guessing the commonest shape family, at any scan size.

  This fits the paper's observation that no obvious link between an integer and its antplot's shape has been found.
- **The width model can steer evolution.** Letting it shortlist 300 bred candidates and drawing only the best 10 lands within ±25% of a target width 93–100% of the time for widths of 50–200 squares, against 8–27% for unsteered breeding.

Details and tables: [classification-and-ml.md](docs/classification-and-ml.md). The scripts that produced them are in [`research/`](research).

## Running locally

Open `index.html` in any modern browser, or serve the folder:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Licence

- **Code:** the MIT License, in [LICENSE](LICENSE). This covers `index.html` as software and the scripts in `research/`.
- **Documentation and written content:** Creative Commons Attribution 4.0 International (CC BY 4.0), in [LICENSE-docs](LICENSE-docs). This covers the README, `docs/`, and the written text and symbol drawings inside `index.html`.

You may reuse either with credit. The antplot idea and the integers labelled in the paper's figures belong to Mark Agate's paper and are cited, not relicensed.

## Credits

- Antplot concept and the integers in the paper's figures: Mark Agate (2022).
- Langton's ant: C. G. Langton, *Studying artificial life with cellular automata*, Physica D 22 (1986).
- Symbol glyphs in the atlas are simplified drawings made for this project.
