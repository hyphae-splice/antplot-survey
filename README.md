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
- **Views:** granite pixels, cross-stitch, a numbered pattern chart, or a woven repeat (straight, half-drop, brick, mirror, turned). Five palettes, including Blackwork and Assisi red.
- **Downloads:** PNG and SVG of the whole plate in the current view.
- **Flipbook:** step through n automatically, optionally showing only 4-fold loops or one shape family.
- **Classification grid:** scan a run of 1/n, p/n or k/n and sort the plates on any two of shape, symmetry, size, complexity, uniqueness and learned cluster.
- **Breeding lab:** cross two plates' repeating bits (splice, shuffle, blocks, XOR, plus mutation), keep favourites, and evolve them over generations. Children can be forced to keep 4-fold symmetry.
- **Pattern intelligence:** look-alike search, a k-means cluster map, and two classifiers that guess size and shape from the bits alone, all trained in the browser.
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
| [Development](docs/development.md) | Code layout, running locally, testing, deploying |

## Findings so far

- Reciprocal antplots fall into three exact kinds, decided by the ant's net turn over one repeat: 90° gives a closed loop with 4-fold symmetry, 180° a loop with 2-fold symmetry, and 0° a frieze that drifts away forever.
- Among odd n up to 120,000, about 14,000 symmetric loops between 44 and 200 squares wide were found; the curated picks were chosen from these.
- From the bit string alone, a simple classifier predicts whether a plate will be large or small far better than chance, but it can barely predict its shape family. In an offline test on 864 four-way loops (1/n, n from 1,001 to 20,001), shape-family accuracy was 30% against a 28% baseline. This fits the paper's observation that no obvious link between an integer and its antplot's shape has been found.

## Running locally

Open `index.html` in any modern browser, or serve the folder:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Credits

- Antplot concept and the integers in the paper's figures: Mark Agate (2022).
- Langton's ant: C. G. Langton, *Studying artificial life with cellular automata*, Physica D 22 (1986).
- Symbol glyphs in the atlas are simplified drawings made for this project.
