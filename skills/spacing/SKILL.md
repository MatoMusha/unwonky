---
name: spacing
description: Sets and checks the margins and distances between different kinds of elements (title and body, label and field, icon and word, buttons, cards, sections, page edge) by what each distance means, reads them from the running page or a picture, lists those that don't fit, and draws them as coloured bars. Use when building or changing any screen, page, form, card, list, dialog or chat, when choosing or cleaning up a spacing scale, or when someone says it is cramped, too tight, too empty, cluttered, monotonous, hard to scan, "needs more air", "everything is the same distance" or "I can't tell what belongs together".
---

# Spacing

Distance is the first thing that says what belongs together, before a line, a fill or a colour does. So a distance isn't
decoration: it has a meaning, and it is wrong when it says something else than is meant. Find what each distance means,
compare it with its neighbours, and change the number where it is.

**The project's own rules come first.** If it has a scale or tokens, use its steps. Take a number from here only where the
project has none, and say so. Keep the design: same pieces, same order, same colours. Only distances change.

Curves, insets in corners, alignment and contrast are the job of the skill `optical-geometry`.

**On 4, unless the project says otherwise.** Take every distance and every row's height as a multiple of 4: fewer numbers to
know, one step always looks different from the next, and rows land on one rhythm. If the project has a grid of 4 or 8, a 6, 10
or 14 in it is a find. Say and write numbers as they are in the code, box to box; keep what is measured for judging.

## The rules

1. **Nearer means together.** The space round a group is at least 1.5 times the space inside it; under 1.2 the groups
   merge. *Measure:* the gap between two groups against the largest gap inside them. *Right:* label to field 8, field to
   the next label 24. *Wrong:* 12 and 4. *Doesn't hold:* where a fill or a line already does the grouping; rows of a
   nested list.
2. **A title stands nearer to what it names.** Above it at least 1.5 times what is below it, and its own line nearer than
   any part under it is to the next. *Why:* in the middle it could belong to either. *Right:* 32 above, 12 below.
   *Wrong:* 16 and 16; a card where the title is 16 from its line and the buttons 12 from the words. *Doesn't hold:* the
   first title on a page; a small line above a title, which belongs to it; a title with a line right under it.
3. **Outside is never smaller than inside.** The padding of a container is at least the gap between the things in it; the
   page's margin at least the gap between its cards. *Why:* otherwise the content leans on the edge and falls apart in
   the middle. *Right:* padding 16, gaps 12. *Wrong:* padding 12, gaps 24. *Doesn't hold:* pictures and full-width rows that
   touch the edge on purpose; sections far apart in a large dialog.
4. **One relation, one distance.** Every label is as far from its field as every other. *Why:* a difference asks "why is this
   one different?". Two distances in one list are fine if one is clearly larger (1.5 times), and then a new group begins.
   *Measure:* list all distances by relation; more than one number needs a reason.
5. **Different relations, different distances.** If all are 16, nothing belongs to anything, and the screen reads as
   cramped even with much air. *Measure:* a surface with a title, content and an action has at least three steps. *Right:* 4,
   12, 16. *Wrong:* 16, 16, 16. Adding air everywhere doesn't help; take it away inside and give it between.
6. **Measure what is seen.** Words from the top of their capitals and the line they stand on, icons from their ink, not from
   their boxes. A line box of 20 round words of 14 has about 5 of air above and 5 below: a gap of 8 between two lines looks like 18,
   between words and a fill like 13, between two fills like 8. So a fill needs about 4 more than words to look equally
   far. *Doesn't hold* for the number you write: in the code it stays a whole step.
7. **Words need more air at the sides.** In a button or a badge the sides are 1.3 to 2 times top and bottom, as seen. Round ends
   need a little more beside a letter. *Wrong:* 5 at the sides, 13 above.
8. **Space before lines.** Try distance first, then a fill, then a line. A line needs the same air on both sides, and it
   replaces about half of the space: a line *and* a large gap say the same thing twice.
9. **It holds when content changes.** At 150 % text the distances between words grow with the text (they are part of
   it); padding and gaps between shapes stay. Long languages: first the piece grows, then it wraps, then buttons go
   under each other. The distances never shrink to make room.

## The distances

Numbers are the gap as written in the code, for text of 13 to 16; T is the text size. *Agreed*: nearly all systems we compared
say this. *Common*: several do, others differ. *Ours*: our pick. Sources and where they differ:
[references.md](references.md).

| Between | Dense | Normal | Airy | As a rule | |
|---|---|---|---|---|---|
| **Inside one thing** | | | | | |
| icon and its word | 4 | 8 | 8 | half of T | agreed |
| badge, dot or shortcut and its word | 4 | 8 | 8 | half of T | ours |
| word and word, word and time in a row | 8 | 8 | 12 | T/2 or more, more than a space | ours |
| round picture and its words | 8 | 12 | 16 | a third of the picture | common |
| checkbox and its word | 4 | 8 | 12 | as icon and word | ours |
| **Pairs** | | | | | |
| title and its own line | 0 | 4 (0 in a row) | 4 to 8 | the smallest step | common |
| title and body text | 4 | 8 | 16 | less than any gap below it | differs |
| label and field | 4 | 4 to 8 | 8 | a third to half of T | agreed |
| field and its help or error | 4 | 4 | 8 | not more than label to field | agreed |
| picture and caption | 4 | 8 | 12 | half of T | ours |
| **Things of one kind** | | | | | |
| paragraph and paragraph | T/2 | 3/4 T | T | less than a blank line, more than the line gap | ours |
| list rows of one line (step) | 24 to 28 | 32 to 40 | 48 | at least the press area | ours |
| list rows of two lines | 8 | 12 to 16 | 20 | 1.5 times the gap in the row | ours |
| field and field | 16 | 24 | 32 | 3 times label to field | differs |
| button and button | 4 | 8 | 12 | one number everywhere | agreed |
| card and card | 8 | 12 to 16 | 24 | not more than the page's margin | differs |
| table cell, sides / top and bottom | 8 / 4 | 12 / 8 | 16 / 12 | sides more than top | ours |
| toolbar item and item / group and group | 4 / 12 | 8 / 16 | 8 / 24 | 2 to 3 times | ours |
| **Blocks and sections** | | | | | |
| block and block in a card | 8 | 12 to 16 | 24 | 1.5 times the pair in it | common |
| words and the buttons for them | 12 | 16 | 24 | as block to block or more | differs |
| before a heading / after it | 16 / 4 | 24 / 8 | 40 / 16 | 2 to 3 to 1 | ours |
| group and group in a form or list | 24 | 32 | 40 | one step more than field to field | ours |
| section and section | 24 | 32 to 48 | 64 | twice the largest gap in it | common |
| **To an edge** | | | | | |
| page margin, under 600 wide | 12 | 16 | 20 | plus the safe area, never instead of it | common |
| page margin, 600 and more | 16 | 24 | 32 | then hold the column, not the margin | common |
| reading column | | 45 to 75 letters | | 80 at most | common |
| card, up to about 480 wide | 12 | 16 | 20 | at least the gap inside | agreed |
| dialog, large card | 16 | 24 | 32 | | common |
| button: words to its side | 8 to 10 | 12 to 16 | 24 | 1.3 to 2 times the top, as seen | differs |
| filled button nested in a card's corner | 4 | 8 | 12 | card's curve minus the button's | ours |
| floating thing to the window's edge | 8 | 16 | 24 | as the page margin | ours |
| notice to notice | 4 | 8 | 12 | as card to card or less | ours |
| menu or popover to what opens it | 4 | 4 to 8 | 8 | near enough to belong | common |
| sidebar: row to its edge / word in the row | 4 / 8 | 8 / 8 | 12 / 12 | | ours |

**Which column.** Dense for tools used all day with a pointer, airy for something seen once. One column for each surface; don't mix.
**Touch:** press areas 44 (iPhone) or 48 (Android), and 8 between two of them; on a Mac 28, on the web at least 24. If the
drawing is smaller, the area grows, not the drawing.
**Several actions:** the main one and its other choice stay 8 apart. What destroys something stands a group away (24) or on
the other side. Buttons side by side only if the longest language fits.
**Nested containers:** the inner one has the next smaller padding (16, then 12), and its curve is the outer curve minus the inset.
**Safe areas** (notch, home bar, window buttons) come on top of the margin.

## Steps

### 1. Read the distances

```
node scripts/spacing.mjs http://localhost:3000/settings --draw rhythm.png
node scripts/spacing.mjs page.html --in ".card" --dark
```

It opens the page hidden, finds words, icons, pictures, fields, buttons and surfaces, tells what each distance means, and prints
the distances by relation and then those that don't fit, what matters most first. `--draw` lays each distance over the page as
a bar in the colour of its meaning. It needs Node 22 and Chrome; with another browser tool run its function `READ` in the page
and give the result to `judge`. An `.svg` works too.

Only a picture (an app, a design)? With the skill `optical-geometry` beside this one:

```
python3 ../optical-geometry/scripts/geometry.py lines picture.png --json pieces.json
node scripts/spacing.mjs pieces.json
```

A picture doesn't say what is a heading or what lies in one group, so less is found: titles and labels nearer to the wrong side,
uneven rows, padding. Judge rule 1 yourself. For an app, take the numbers from its layout code.

### 2. Look at the drawing

One colour should be about one width. Ask: could I read the groups with the words blurred? Drop what is on purpose, and say that
you did. The script judges by rules; on well-made pages about half of what it lists is on purpose or misread.

### 3. Find the project's scale, or make one

From the first part of the output, or its tokens: which numbers exist, and for what. Then:

- Prefer steps on 4. A 2, 6, 10 or 14 needs a reason that can be seen, written on its line (two round ends facing each other
  take 6 where straight ones take 8).
- A name and its line need no gap: give their lines heights of 16, 20 or 24 and they hold themselves apart.
- Rows touch: the row's height is the rhythm (32 for one line), and only a new group gets space.
- Keep the steps used most. Join steps closer than 1.25 times to each other (10 into 8 or 12).
- Six or seven steps are enough: 4, 8, 12, 16, 24, 32, and 48 for wide pages.
- Write **one line for each step: what it means**. A step without a meaning goes; a meaning with two steps gets one.
- Name them by meaning where the project lets you (`pair`, `block`, `edge`), not only by size.

### 4. Change it in place

Fix groups first, then edges, then unequal ones. Change the fewest numbers: often it is enough to take from inside a pair
what you give between the groups, and the height stays. Put the number where the relation is set (one `gap`, one token), not
on single pieces. Don't stack a margin on a gap.

### 5. Prove it

Run the script again: it must be silent or name only what you explained. Show today and new side by side, once plain and once with
the bars, and the table: relation, today, new, why. Check dark, 150 % text, the longest language, one item and many.
Keep it: run the script with `--json` in a test and fail when `faults` has an entry of level 3.

## Example

`examples/` has five screens (settings, card, form, list, chat), each with faults and right. `node examples/check.mjs` tries the
script on them in light and dark, and on small pieces with a known answer. `examples/make.mjs` draws them again.
