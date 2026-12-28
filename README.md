<p align="center"><img src="media/optical-geometry.gif" width="880" alt="A card's buttons and corner are measured, then moved until they share one centre"></p>

# unwonky

Skills for coding agents that fix what looks off in an interface. **optical-geometry** makes one piece
exact, **spacing** gives the pieces distances that say what belongs together.

## optical-geometry

When something looks off, there is usually a number behind it. This skill finds the number and fixes it where it is,
instead of offering you a new design.

| It measures | So that |
|---|---|
| **Curves** | a shape inside a shape shares its centre: inner radius = outer radius − inset |
| **Spacing** | insets are equal, points are whole, and one distance has one meaning |
| **Alignment** | edges are few and shared, and near misses are found |
| **States** | what stays on screen doesn't jump when something else changes |
| **Contrast** | words and symbols can be read on what is really behind them |

### It reads the code first

Your agent gets the exact numbers from the running page or the SVG: every box, corner, word and colour. Then it checks a
picture at 8 times the size, for what only shows once it's drawn, like words over a gradient.

```
$ node scripts/page.mjs http://localhost:3000 --in ".card"

Off by more than 0.5:
       8  button “Book trip” in div.card: corner 12, should be 20 (half its height), and div.card should be 28 instead of 30: 20 plus 8, or the centres don't meet
       6  rows “Flight”, “Hotel”, “Dinner”: 31 then 25 apart, should be one distance
       5  left edge of “Flight” 52, “Dinner” 52, “Hotel” 57: 5 apart, should be one line
       5  right edge of “€210” 295, “€128” 300, “€64” 300: 5 apart, should be one line
    1.03  “14 to 16 March”: contrast 3.47 to 1, should be 4.5
```

For Figma it uses the frame's own numbers, and for an app the layout in its code. If there is no code to read, the picture
alone works too.

### See what changed

It builds an HTML page where you can review before and after. Drag between the two, turn the guides on or off, and read what was off
and by how much. It's one file you can open or send.

<p align="center"><img src="media/report.gif" width="880" alt="The comparison page: a slider moves between today and new, with the measured guides on top"></p>

## spacing

When a screen feels cramped or monotonous, more air rarely helps. Usually the distances don't say what belongs together. This skill
has a distance for each pair of elements (label and field, icon and word, title and body, card and page edge), and a script that
finds those that say something else than is meant.

<p align="center"><img src="media/spacing.png" width="880" alt="A form whose labels stand nearer to the field above, and the same form with right distances; every distance is a bar in the colour of its meaning"></p>

```
$ node scripts/spacing.mjs form.html --draw rhythm.png

Doesn't fit its meaning, what matters most first:
   1  reads wrong     “Team” and “City”: 4 (13 as seen) between the two groups, 35 inside them; they merge.
   2  reads wrong     “Name” and “Email”: 4 (9 as seen) between the two groups, 17 inside them; they merge.
   …
   4  cramped or lost label “City”: 35 from its field, should be 8 to 14
```

The numbers come from comparing Apple, Material, Carbon, Polaris, Fluent, Atlassian and Primer. Each is marked: agreed, common, or our own pick.
It prefers a grid of 4, and your project's own scale comes first.

## Install

In Claude Code:

```
/plugin marketplace add MatoMusha/unwonky
/plugin install unwonky@unwonky
```

In other agents that read `SKILL.md` files:

```
npx skills add MatoMusha/unwonky
```

Reading the code needs Node 22 and Chrome. The picture check needs Python 3.9 or later and Pillow: `pip install pillow`

## Use

Use it with your agent. Say where the interface is and what you see:

> The save button on localhost:3000 looks off. Measure it, fix it, and show me before and after.

To try the comparison page without an agent:

```
cd skills/optical-geometry
python3 scripts/report.py examples/before.json examples/after.json -o report.html
```

> The settings page feels cramped and I can't tell what belongs together. Check the distances and fix them.

## Licence

[MIT](LICENSE)
