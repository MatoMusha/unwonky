---
name: spacing
description: Sets and checks margins (content to the edge of its card, dialog, button or page, on all four sides) and the distances between different kinds of elements (title and body, label and field, icon and word, buttons, cards, sections) by what each one means, on a grid of 4; reads them from the running page or a picture, lists those that don't fit, and draws them as coloured bars. Use when building or changing any screen, page, form, card, list, dialog or chat, when choosing or cleaning up a spacing scale, or when someone says it is cramped, too tight, too empty, cluttered, monotonous, hard to scan, "needs more air", "the margins are off", "everything is the same distance" or "I can't tell what belongs together".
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
3. **Outside is never smaller than inside.** A margin is at least the gap between the things in it; the page's margin at least
   the gap between its cards. More on margins below.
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

## Margins

The margin is the space between content and the edge of what holds it: a card, a button, the page. It has four sides, and all
four are decided, not left over. It says "this belongs in here"; the distances between the pieces say what belongs to what.

1. **Left and right are one number.** *Why:* the eye compares the two edges at once; 20 and 12 looks like a slip. *Measure:* the
   room the code gives, not where a short line happens to end. *Right:* 20 and 20. *Wrong:* 28 and 12. *Doesn't hold:* a sign at
   one end (a close button, an arrow) brings air of its own and stands nearer; text that is set ragged ends earlier.
2. **Top and bottom look equal.** From the edge to the top of the capitals, and from the line the last words stand on to the edge.
   *Why:* a line box has air in it, so equal numbers around words are nearly equal air, but words above and a filled button
   below are not. *Right:* 16 over the title and 8 under a button that is itself 8 from the sides. *Wrong:* 28 over the
   first words, 6 under the last. *Doesn't hold:* a surface stretched to its neighbour's height; one that scrolls.
3. **At least the largest gap inside.** Margin 16, gaps 12. *Why:* otherwise the content falls apart in the middle and sticks to the
   edge. *Wrong:* margin 12, gaps 24. *Doesn't hold:* sections far apart in a long page or dialog.
4. **A filled piece stands nearer than words, and its words line up with the words above.** Button 8 from the card's edge, words
   12 inside it, words on the card 20: 8 + 12 = 20. *Why:* a fill has its own edge that the eye reads first; with 20 it would look
   lost, and with words at 16 over words at 20 there are two edges for one. *Doesn't hold:* centred words in the button; a
   small button that is only as wide as its word stands on the words' margin.
5. **One kind of container, one margin, everywhere.** Every card has the same, every dialog, every field. *Why:* a card with 16 beside one
   with 24 asks what the difference means. *Right:* one token for each kind. *Doesn't hold:* a dense and an airy version, if they never stand
   on one surface.
6. **One page, one margin.** Header, headings, text and lists begin on the same line. *Wrong:* one section 12 further in than the others.
   *Doesn't hold:* what is indented because it lies under something; a picture that runs to the edge on purpose.
7. **A container in a container takes the next smaller margin** (24, 16, 12), and its corner is the outer corner minus the inset.
   *Why:* the same margin twice makes the inner words an island. Two is enough; a card in a card in a card is a layout problem.
8. **It holds when things change.** At 150 % text the margin stays: the words need the room. In a narrow window take one step less
   (24 to 16) at one fixed width, on both sides, never a bit at a time. A long language wraps or makes the piece grow; it never
   eats the margin.
9. **Safe areas come on top** (a notch, a home bar, a window's buttons): margin 16 plus the safe area, never the larger of the two.

Sides as written in the code; top and bottom are the same unless the last column says otherwise.

| Container | Dense | Normal | Airy | Top and bottom | |
|---|---|---|---|---|---|
| page or window, under 600 wide | 12 | 16 | 20 | 16 to 24 | common |
| page or window, 600 and more | 16 | 24 | 32 | 24 to 48; then hold the column, not the margin | common |
| card | 12 | 16 | 20 | the same | agreed |
| card with filled pieces | 12, fills 4 | 20, fills 8 | 24, fills 12 | 16 over words, 8 under a fill | ours |
| dialog | 16 | 24 | 32 | the same | common |
| sheet, side panel | 16 | 24 | 32 | the same, plus the safe area below | ours |
| popover with words | 8 | 12 | 16 | the same | ours |
| menu: its rows / words in a row | 4 / 8 | 4 / 12 | 8 / 12 | 4 to 8 | ours |
| notice, toast | 12 | 16 | 20 | 12 to 16 | ours |
| sidebar: its rows / words in a row | 4 / 8 | 8 / 8 | 12 / 12 | 8 to 12 | ours |
| toolbar | 8 | 12 to 16 | 24 | from its height (40, 48, 56) | ours |
| list row with a fill | 8 | 12 | 16 | from its height (28, 32, 48) | ours |
| button | 8 | 12 to 16 | 24 | from its height (28, 36, 40); sides 1.3 to 2 times as seen | differs |
| input | 8 | 12 | 16 | from its height; the same height as the button beside it | differs |
| table cell | 8 | 12 | 16 | 4, 8, 12 | ours |

## The distances between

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
| toolbar item and item / group and group | 4 / 12 | 8 / 16 | 8 / 24 | 2 to 3 times | ours |
| **Blocks and sections** | | | | | |
| block and block in a card | 8 | 12 to 16 | 24 | 1.5 times the pair in it | common |
| words and the buttons for them | 12 | 16 | 24 | as block to block or more | differs |
| before a heading / after it | 16 / 4 | 24 / 8 | 40 / 16 | 2 to 3 to 1 | ours |
| group and group in a form or list | 24 | 32 | 40 | one step more than field to field | ours |
| section and section | 24 | 32 to 48 | 64 | twice the largest gap in it | common |
| **On a page** (margins: the table above) | | | | | |
| reading column | | 45 to 75 letters | | 80 at most | common |
| floating thing to the window's edge | 8 | 16 | 24 | as the page margin | ours |
| notice to notice | 4 | 8 | 12 | as card to card or less | ours |
| menu or popover to what opens it | 4 | 4 to 8 | 8 | near enough to belong | common |

**Which column.** Dense for tools used all day with a pointer, airy for something seen once. One column for each surface; don't mix.
**Touch:** press areas 44 (iPhone) or 48 (Android), and 8 between two of them; on a Mac 28, on the web at least 24. If the
drawing is smaller, the area grows, not the drawing.
**Several actions:** the main one and its other choice stay 8 apart. What destroys something stands a group away (24) or on
the other side. Buttons side by side only if the longest language fits.

## Steps

### 1. Read the distances

```
node scripts/spacing.mjs http://localhost:3000/settings --draw rhythm.png
node scripts/spacing.mjs page.html --in ".card" --dark
```

It opens the page hidden, finds words, icons, pictures, fields, buttons and surfaces, tells what each distance means, and prints
the distances by relation, the margins of every container on all four sides, and then what doesn't fit, what matters most first. `--draw` lays each distance over the page as
a bar in the colour of its meaning. It needs Node 22 and Chrome; with another browser tool run its function `READ` in the page
and give the result to `judge`. An `.svg` works too.

Only a picture (an app, a design)? With the skill `optical-geometry` beside this one:

```
python3 ../optical-geometry/scripts/geometry.py lines picture.png --json pieces.json
node scripts/spacing.mjs pieces.json
```

A picture doesn't say what is a heading or what lies in one group, so less is found: titles and labels nearer to the wrong side,
uneven rows, margins. Judge rule 1 yourself. For an app, take the numbers from its layout code.

### 2. Look at the drawing

One colour should be about one width; the pink bars are the margins. Ask: could I read the groups with the words blurred? Drop what is on purpose, and say that
you did. **What the script lists are hints, not verdicts.**
It judges by rules and doesn't know what is meant; on well-made pages about a third of it is on purpose or misread.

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

Fix groups first, then margins, then unequal ones. Change the fewest numbers: often it is enough to take from inside a pair
what you give between the groups, and the height stays. Put the number where the relation is set (one `gap`, one token), not
on single pieces. Don't stack a margin on a gap.

### 5. Prove it

Run the script again: it must be silent or name only what you explained. Show today and new side by side, once plain and once with
the bars, and the table: relation, today, new, why. Check dark, 150 % text, the longest language, one item and many.
Keep it: run the script with `--json` in a test and fail when `faults` has an entry of level 3.

## Example

`examples/` has seven screens (settings, card, form, list, chat, and for margins order and account), each with faults and right. `node examples/check.mjs` tries the
script on them in light and dark, and on small pieces with a known answer. `examples/make.mjs` draws them again.
