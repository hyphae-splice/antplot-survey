# How it works

## 1. The walk

The ant keeps a position `(x, y)` and a heading `d ∈ {up, right, down, left}`. For each input bit `b`:

```
paint (x, y) black if b = 1, white if b = 0
d ← d + 1 (turn right) if b = 1, d − 1 (turn left) if b = 0   (mod 4)
step one square in direction d
```

A square visited more than once keeps the colour of its last visit. This differs from Langton's ant, where the *square's* colour decides the turn; here the *input bit* decides both. If the bits come from Langton's ant itself (black = 1), the antplot reproduces its trail exactly. That is the check in section 3 of Agate's paper, and the *Langton's ant* tab.

The plot is drawn in two passes: one to find the bounding box, one to paint into a grid of exactly that size.

## 2. Bit sources

### Fractions

For `p/q`, the page first removes factors of 2 from p and q, and the common factor. Multiplying by a power of two only shifts the binary point, so the digit pattern and the plot are unchanged.

With q now odd, the digits are produced by long division in base 2:

```
r ← p mod q
repeat: r ← 2r; bit ← (r ≥ q); if bit then r ← r − q
```

Because q is odd, doubling mod q permutes the non-zero remainders, so the remainder must come back to where it started. That makes the expansion **purely periodic**, and the period is the multiplicative order of 2 mod q. For 1/n the page skips the leading zeros and starts the period at the first 1. Any integer part of p/q is emitted first as a prefix. Periods longer than 12 million bits are cut off and flagged.

### Big numbers

π uses Machin's formula `π = 16·atan(1/5) − 4·atan(1/239)` in fixed-point BigInt arithmetic, with 40 guard bits. e sums `1/k!`. n! is a running BigInt product with trailing zero bits removed. All three run in a Web Worker so the page stays responsive.

## 3. Why reciprocals close into loops

Over one repeat of `P` bits with `k` ones, the ant turns right `k` times and left `P − k` times. Its net turn is

```
h = (k − (P − k)) mod 4 = (2k − P) mod 4
```

together with some displacement `(dx, dy)`. Every later repeat replays the same moves, rotated by `h`:

| Net turn h | What happens | Repeats drawn |
|-----------|--------------|---------------|
| 90° (h = 1 or 3) | Four rotated copies of the displacement cancel: the trail closes with **4-fold rotational symmetry**. | 4 |
| 180° (h = 2) | Two copies cancel: a closed loop with **2-fold symmetry**. | 2 |
| 0°, displacement ≠ 0 | The motif steps forward each repeat: a **frieze** that runs to infinity. | enough to fill the view |
| 0°, displacement = 0 | Closed after one repeat. | 1 |

After the closing repeat, every further repeat retraces the same squares with the same bits, so the picture is final and exact.

Since `2k` is even, **h is odd exactly when P is odd**. The breeding lab uses this: trimming a child to an odd number of bits guarantees a 4-fold loop.

### Which denominators give loops?

So the kind of plate is decided by the period's parity and the net turn, without drawing anything:

- **P odd:** 4-fold loop.
- **P even, h = 2:** 2-fold loop.
- **P even, h = 0:** a frieze, unless the displacement is zero.

For a prime p, the period is the order of 2 mod p. Hasse proved in 1966 that this order is odd for a density of **7/24** of primes, so about 29% of prime denominators give 4-fold loops. A numerical check found 29.18% for the 664,578 odd primes below 10 million. Across all odd n below 200,000 the shares are 57.8% friezes, 33.7% 2-fold loops, 8.3% 4-fold loops and 0.1% closed after one repeat. See [roadmap.md](roadmap.md) and [`research/hasse.js`](../research/hasse.js).

**Primes never give 2-fold loops.** If the order P of 2 mod p is even, then 2^(P/2) ≡ −1 (mod p). By Midy's theorem the second half of the repeat is then the bitwise complement of the first, so it holds exactly P/2 ones. That gives h = (2·P/2 − P) mod 4 = 0: a frieze, or, if the displacement also cancels, a loop that closes after one repeat (59 primes below a million). So a prime denominator never gives a 2-fold loop. The unit tests check this for every prime below 6,000.

**Classifying without drawing.** `quickKind(q)` runs the long division of 1/q once, walking the ant as it goes but storing nothing. It returns the period, the number of ones, the net turn and the kind. This is what the *Lines and loops* scans and `data/kinds-odd-n-3-to-199999.csv` use. For primes, the test 2^(odd part of p − 1) ≡ 1 (mod p) decides whether the order is odd without computing the period at all.

This is the "stonemason's template" in the paper: the repeat is a template, and the 90° net turn places it once in each quadrant.

## 4. Views

- **Granite:** one pixel per square, scaled up crisply (or averaged when zoomed far out).
- **Pattern chart:** dark squares filled, light squares marked with a dot, grid lines every square and bold every ten, with numbered rulers.
- **Weave:** the plate is padded by the chosen gap and arranged into a repeat block:
  - *straight*
  - *half-drop*: alternate columns shifted down half a tile
  - *brick*: alternate rows shifted half a tile
  - *mirror*: a 2 × 2 block of reflections
  - *turned*: a 2 × 2 block of 0°, 90°, 180° and 270° rotations

  The block repeats endlessly. With texture on, alternate squares are shaded as vertical (warp) and horizontal (weft) threads, like plain weave.

## 5. Exports

- **PNG** redraws the whole plate off-screen at a scale chosen to stay within about 4,000–6,000 pixels.
- **SVG** writes runs of same-coloured squares as one path per colour (crisp edges), or filled squares plus ruled grid lines and numbers for the chart.
