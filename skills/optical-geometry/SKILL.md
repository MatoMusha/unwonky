---
name: optical-geometry
description: Reads the exact numbers of a visual component from its code or SVG, checks them in a picture at 8 times the size, and makes its curves, insets, gaps, alignment, grouping and contrast exact, in place; also finds what jumps between two states. Use when building or changing any visual component or screen (button, badge, pill, card, toolbar, menu, dialog, settings page), before calling it finished, or when someone says it looks off, ugly, uneven, messy, unbalanced or cheap, "the spacing is wrong", "it's not aligned" or "it jumps".
---

# Optical geometry

When someone says "it looks off", they are usually right, and the reason is usually a number: a badge half a point too
low, a curve that shares no centre with the curve around it, a gap that is 8 here and 6 there. Find the number, fix it
where it is, and only then talk about a new design.

**The order matters.** Do not answer "this looks off" with new concepts. People ask for the same thing, done right.

## The rules for one piece

1. **Curves share a centre.** A rounded shape inside another: inner radius = outer radius − inset. A 16 high badge in a
   24 high capsule sits 4 in, and 12 − 4 = 8 is its radius. If the inset is larger than the outer radius, the inner
   shape is not in the corner's reach: take the design's own small radius.
   An inner shape can't be rounder than half its height. When it is as round as it can get, the outer curve comes to it:
   outer = inner + inset. A 40 high button 8 in is 20 round, so its card is 28, not 30.
2. **Equal insets where a shape nests in an end or a corner.** Left, top and bottom are one number.
3. **Pieces hug their content.** Forced to one width, short content floats in the middle and rule 1 breaks. Equal
   widths are right only when nothing nests in the ends and the row is meant to fill its container.
4. **Whole points.** At the standard size, heights, insets and gaps are whole points. Halves land between pixels, and
   the half goes to one side.
5. **One distance, one meaning.** Write down what each step means (inside a piece, between pieces, piece to container,
   text to edge) and use the same number wherever the meaning is the same. Which number suits which
   margin and which pair of elements: the skill `spacing`.
6. **Something lines up.** Every edge or centre shares a line with something of its parent or its neighbour. Near
   misses of 1 to 6 points are worse than a clear difference.
7. **Centre what is seen, not the box.** Capitals and digits by their cap height, lower-case-only labels by their
   x-height, icons by their ink. A triangle (play, chevron) by its centre of mass: move it about a twelfth of its
   width towards its point.
8. **Round needs more care than straight.** Two round ends facing each other look further apart than they measure: use
   the smaller step between them. A letter near a round end needs more air than a filled shape there does.
9. **It holds everywhere.** Largest text size, longest language, light and dark, one key and a long key name.

## The rules for the pieces together

Why, how to measure, right and wrong for each: [arrangement.md](arrangement.md). Read it before you check a whole screen.

10. **Few lines, shared.** One left edge for each surface, one column for icons, one for the words after them. Words in
    a row stand on one baseline; an icon beside a title sits on the title's middle; numbers end on one right edge.
11. **Closer means together.** The space round a group is at least 1.5 times the space inside it.
12. **One thing first.** One main action for each surface, and it is the strongest thing on it. At most three text tones.
13. **It can be read.** 4.5 to 1 for text, 3 to 1 for symbols and edges that carry meaning, in every look, over the
    lightest and the darkest ground.
14. **What stays doesn't move.** Between two states, a piece that is in both is at the same point.
15. **One component, one look.** The same size, curve, insets and colour wherever it appears.
16. **Any content.** Shortest, normal, longest. Nothing cut without "…", no single word alone on a title's last line.
17. **Easy to hit.** Click areas at least the platform's size (28 on a Mac, 44 for touch), never overlapping.
18. **One set of icons.** One stroke, one style, the same optical size side by side.

The project's own design rules come first. If one of these contradicts them, say so and follow the project.

## Steps

### 1. Read the numbers where they are exact

Start with the code, not with a picture. The code and the SVG hold the numbers themselves; a picture only shows them rounded
to pixels.

- **A page or an SVG:** run it in its real state and let the script read every box, corner, word and colour, and say what
  is off. Words are placed by the line they stand on and their capitals, not by their box.

  ```
  node scripts/page.mjs http://localhost:3000/cart --in ".card"
  node scripts/page.mjs icon-button.svg
  ```

  It needs Node 22 and Chrome. With your own browser tool, run the function `READ` from the same file inside the page.
- **Figma:** the frame's own numbers (place, size, corner radius, padding, gap) through the Figma tools you have. For a drawing,
  export it as SVG and give it to the script.
- **An app:** the layout numbers in its code, and the frames in its accessibility tree.

Apply the rules to these numbers. Then find the line of code that sets each wrong one: that is where the fix goes.

The script works by rules and doesn't know what is meant. Drop what is on purpose, and say that you did.

### 2. Check it in a picture

Some things only show once they are drawn: whether an icon beside words looks right, a gradient behind words, a half
point lost to rounding, a shadow. The script lists them under "Only a picture can tell". When you can't reach the code,
the picture is all there is: then measure everything in it, and say so.

Take it from the running product, at 2 pixels a point or more: a simulator, a browser at device scale 2, a component gallery, a
test build. Not a mock-up and not a phone photo. Take the state the person complained about, in light and dark.
For rule 14 take each state in turn; for 16 the shortest and the longest content. If no picture can be made, read the numbers in the code, and say that they were read and not measured.

Take it yourself; don't ask the person for a screenshot when you can reach the interface:

- **Localhost or any page:** a browser at device scale 8. With Playwright, `deviceScaleFactor: 8`. With Chrome alone:
  `chrome --headless=new --hide-scrollbars --window-size=500,300 --force-device-scale-factor=8 --screenshot=today.png http://localhost:3000`
- **Figma:** export the frame as PNG through the Figma tools you have, at the largest scale they allow, and set `scale` to
  that number. A screenshot tool may give 1 pixel a point whatever you ask for: check the size of the file. A shadow makes
  the picture larger than the frame. Compare with the sizes Figma itself gives.
- **An app:** its simulator, or a screenshot of the running window.

### 3. Enlarge and look

```
python3 scripts/geometry.py ruler PICTURE.png --scale 2 --box 20,10,240,90 -o ruler.png
```

`--scale` is pixels a point; `--box` is x, y, width, height in points. Open the result and look at it before measuring.
Read off, in points: one spot on the bare fill of every shape (not on a letter), and a box round every word or icon.

For a whole card or screen, let the script find the pieces first:

```
python3 scripts/geometry.py lines PICTURE.png --scale 2 -o lines.png
python3 scripts/geometry.py states STATE-A.png STATE-B.png --scale 2 -o states.png
```

`lines` numbers every piece, counts the left edges, icon columns and right edges, and lists near misses. `states` says
which pieces stay, move (how far) or change. Both are for finding: look at the picture, drop what is meant that way, and
measure the rest in step 4. Leave drawings and photos out with `--box`; their strokes count as pieces.

### 4. Measure what only the picture shows

Write a spec next to the picture ([examples/before.json](examples/before.json)):

```json
{ "picture": "PICTURE.png", "scale": 2, "box": [20, 10, 240, 90],
  "shapes": [
    {"name": "button", "at": [105, 26], "rim": 0.5},
    {"name": "badge",  "at": [43, 27], "in": "button", "ends": "left"},
    {"name": "word",   "ink": [55, 18, 45, 17], "in": "button"} ],
  "gaps":  [{"from": "button", "to": "other", "way": "across", "want": 6}],
  "lines": [{"on": "left", "names": ["title", "word"]}],
  "groups":   [{"way": "down", "of": [["title", "word"], ["row 1", "row 2"]]}],
  "contrast": [{"name": "word", "want": 4.5}, {"name": "badge", "on": "button", "want": 3}],
  "same":     [{"names": ["badge", "badge 2"], "of": ["h", "r"]}] }
```

| Key | Meaning |
|---|---|
| `at` | a point on a shape's bare fill |
| `ink` | a box round one word or icon, inside its shape and clear of its edges |
| `in` | the shape around it |
| `ends` | `left` or `right`: it nests in that end of a capsule, so rules 1 and 2 apply; `corner`: a wide piece along the edges of a card; `both`: it should sit in the middle, both ways. Leave it out for a title or a line in a card |
| `rim` | a thin outline that belongs to the shape, in points |
| `tolerance` | how far a colour may differ and still count as the fill (6); lower it for a pale badge on a pale button |
| `way` | `across` or `down` |
| `on` | `left`, `right`, `top`, `bottom`, `middle` (across), `centre` (down), `end` (the centre of a capsule's left curve), `base` (the line letters stand on), `seen` (the middle the eye takes: capitals without tails, an icon by its box; give a one-sign icon `"icon": true`) |
| `groups` | each inner list is one group, in order; `times` is how much larger the space between must be (1.5) |
| `contrast` | words against their own ground, or a shape `on` one or more others; the worst counts |
| `same` | `of`: `w`, `h`, `r`, `size` (the longer side), `left`, `top`, `right`, `bottom` (its insets). A shape may carry its own `"picture"`, to compare places |
| `click` | `{"least": 28, "areas": {"close": [x, y, w, h]}}`, from the accessibility tree or the code: a picture can't show them |

```
python3 scripts/geometry.py measure spec.json -o closeup.png --json numbers.json
```

It prints every size, inset and radius, then what is off by more than 0.25 points, worst first. In the picture blue is an
outer curve, green a curve on the right centre, red one that is not, yellow a distance.

Check the tool before you believe it: the drawn circles must lie on the real edges. If a shape comes out too large, its
colour ran into its neighbour (lower `tolerance`); if too small, the point was on a letter, or the fill is a gradient
(raise it). Corners drawn as a continuous curve (Apple's default) measure about a tenth larger than their number in the
code: compare them with each other, not with the code. Words with a descender (g, p, y) sit low by their nature: measure a word without one, or only its capital. A letter also brings air at its left (H about 1 point more than T at 13): give a `left` line
of words `"limit": 1.25`, or compare the same letter. A contrast near its limit: take the colour from the code, thin
strokes read a little low and a sharpened picture too high.

### 5. Table: today against the rule

One line per fault: what, today, the rule's number, the difference, the likely cause in the code. Under 0.25 points is
right. Separate a cause (all pieces get the widest one's width) from its symptoms (three wrong insets).

### 6. Fix the geometry in place

Same position, same colours, same words, same idea. Change only the numbers, and as few as possible. Prefer computed
values to written ones: `radius = outer - inset`, never a second literal. Then the product's largest text size, its
longest language and the dark look.

### 7. Show today beside new

Read the numbers again with the same command. Measure the new picture with the same spec, then:

```
python3 scripts/geometry.py pair today.png new.png -o pair.png
```

For a person who wants to see it, make the comparison page: one HTML file with a slider between today and new, guides on
or off, and what was off before and after. Several pairs of specs go on one page. Take these pictures at 8 pixels a point
where you can (a browser at device scale 8, with `"scale": 8` in the spec): the page shows them as they are, so 2 looks soft.

```
python3 scripts/report.py before.json after.json --title "Save button" -o report.html
```

Show the pair at 8 times, then both at true size. At true size it must look like the same thing, done right. Only now, and
only if asked or if the geometry can't save it, offer another design, clearly apart from the fix.

### 8. Turn the rule into a check

The same fault comes back unless something fails when it does. Take the cheapest that catches it:

- **The page itself:** run `page.mjs` with `--json` on the component and fail when `faults` isn't empty.
- **Unit test:** arithmetic on layout numbers (radius = outer − inset; gap A = gap B; whole points), for every size.
- **Lint:** a pattern in the code (a literal radius inside a nested shape; pieces stretched to the widest).
- **Picture test:** what only shows when drawn (a half point lost to rounding, a letter's optical middle). Run `measure`
  on a fresh picture and fail when it lists a fault.

## Report

The comparison page (`report.html`), the pair, the table, what you could not measure and why, and the check that now guards it. Give the numbers as
measured; do not round a fault away.

## Example

`python3 examples/make-example.py` draws a button whose badge floats, and the same one put right. Measure
`examples/before.json` and `examples/after.json`; [examples/pair.png](examples/pair.png) is the result.
`python3 examples/make-panel.py` does the same for a panel with rows (rules 10 to 15): `examples/panel-bad.json`,
`examples/panel-good.json`, [examples/panel-pair.png](examples/panel-pair.png).
`examples/card-off.html` and `examples/card-off.svg` are one card with five faults, for `page.mjs`; `card-right` has none.
`node examples/check.mjs` tries `page.mjs` on these and on small cards with a known answer.
