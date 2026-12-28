<p align="center"><img src="media/optical-geometry.gif" width="880" alt="A card's buttons and corner are measured, then moved until they share one centre"></p>

# unwonky

Skills for coding agents that fix what looks off in an interface. The first one is **optical-geometry**. More will follow.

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

It works from a picture, and your agent takes that picture itself: from localhost, a Figma frame or a running app.

### See what changed

It builds an HTML page where you can review before and after. Drag between the two, turn the guides on or off, and read what was off
and by how much. It's one file you can open or send.

<p align="center"><img src="media/report.gif" width="880" alt="The comparison page: a slider moves between today and new, with the measured guides on top"></p>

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

The measuring scripts need Python 3.9 or later and Pillow: `pip install pillow`

## Use

Use it with your agent. Say where the interface is and what you see:

> The save button on localhost:3000 looks off. Measure it, fix it, and show me before and after.

To try the comparison page without an agent:

```
cd skills/optical-geometry
python3 scripts/report.py examples/before.json examples/after.json -o report.html
```

## Licence

[MIT](LICENSE)
