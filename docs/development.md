# Development

## Layout

The app is a single file, `index.html`: HTML, CSS and one script, with no build step and no libraries. Its only external requests are two Google Fonts (Cormorant Garamond and Inter), and it falls back to system fonts without them.

The script is wrapped in one block and arranged in sections, marked by `/* ===== … ===== */` comments:

| Section | Main functions |
|---------|----------------|
| engine | `fracSource`, `analyse`, `advance`, `plan`, `paint` |
| silhouette reading | `shape`, `family`, `symCat`, `complexity` |
| palettes & colour | `PALS`, `colorize`, `thumbCanvas` |
| big-number worker | an inline Web Worker for π, e and n! (`big`) |
| stage | `show`, `paintScene`, `buildWeave`, `drawWeave`, pan/zoom/pinch, trace |
| sources & controls | `recip`, `run`, `seek`, `surprise`, `open`, `openFrac` |
| classification grid | `record`, `build`, `scoreUniq`, `drawGrid`, `drawTable` |
| pattern intelligence | `lookalikes`, `cluster`, `drawMap`, `bitFeat`, `softmaxFit`, `trainModel` |
| downloads | `exportPNG`, `exportSVG`, `saveFile` |
| flipbook, breeding lab | `flip`, `mate`, `breed`, `showKids` |
| atlas, textiles, galleries | data arrays (`ATLAS`, `TEX`, `PICKS`, `GROUPS`) |

A **source** is `{pre: Uint8Array, per: Uint8Array | null}`: leading bits, then an optional repeating part. A **plan** adds the analysis, step count, bounding box and offsets. Painted **cells** use `0` = unvisited, `1` = white (bit 0), `2` = black (bit 1).

## Running locally

```sh
python3 -m http.server 8000   # from the repo root
```

Then open http://localhost:8000. Opening the file directly also works.

## Downloads

- **Inside Claude's artifact viewer:** the page asks for the `downloads` capability (`claude.use("downloads")`), and the viewer asks the person to confirm each file.
- **Elsewhere** (GitHub Pages, local): the page saves through an ordinary `<a download>` link.

## Testing

There is no test suite yet. Changes were checked by:

- `node --check` on the extracted script
- rendering the integers from the paper's Figures 12–21 and comparing them by eye with the published figures
- running the page headless and screenshotting each section, with no console errors

The classification thresholds were tuned with a small Node harness that renders plates to PNG contact sheets.

Ideas for a test suite:

- unit tests for `fracSource` (period = order of 2 mod q)
- `analyse` (net turn = (2k − P) mod 4)
- a snapshot of a few plates' cell hashes

## Deploying

The site is served by GitHub Pages from the `main` branch root; `.nojekyll` makes Pages serve the files as they are. Push to `main` and Pages rebuilds within a minute or two.

## Performance notes

- Plates are capped at 36 million squares on the stage and periods at 12 million bits.
- Grid scans work in 30 ms slices so the page stays responsive.
- Uniqueness and the cluster map compare every plate with every other, which is fine up to a few thousand plates.
