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
has a number for each margin (card, dialog, button, field, page, on all four sides) and for each pair of elements (label and field, icon and word,
title and body), on a grid of 4, and a script that finds those that say something else than is meant.

<p align="center"><img src="media/spacing.png" width="880" alt="A card with uneven margins and the same card right; every distance is a bar in the colour of its meaning, margins are pink"></p>

```
$ node scripts/spacing.mjs examples/order-off.html --draw rhythm.png

Margins, from content to edge (left / right, top / bottom; – where the content is centred or doesn't reach):
  card     20 / 8       16 / 8       div “Pay for the bicycle? The re…”, its filled pieces 8 / 8
  card     28 / 12      16 / 16      div “Open until six Ring the bel…”
  button   16 / 16      8 / 8        ×2  button “Pay €64”

Doesn't fit its meaning, what matters most first:
   1  cramped or lost div “Pay for the bicycle? The re…”: margin 20 on the left and 8 on the right; should be one number
   2  cramped or lost div “Open until six Ring the bel…”: margin 28 on the left and 12 on the right; should be one number
```

**Its finds are hints, not verdicts.** On fifteen well-made public pages it gave 28 finds: 14 were right, 10 were false, 4 we didn't check
by eye. On the five of them it had never seen it was 7, 1 and 2. Your agent looks at each place before it changes anything.

The numbers come from comparing Apple, Material, Carbon, Polaris, Fluent, Atlassian and Primer. Each is marked: agreed, common, or our own pick.
Your project's own scale comes first.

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

> The settings page feels cramped and the margins are off. Check them and fix them.

To try the comparison page without an agent:

```
cd skills/optical-geometry
python3 scripts/report.py examples/before.json examples/after.json -o report.html
```

To check the repo itself: `node check.mjs`

## Licence

[MIT](LICENSE)
