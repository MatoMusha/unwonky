# The rules for the pieces together

Rules 10 to 18 of [SKILL.md](SKILL.md). Each: why, how to measure, right, wrong. Numbers are points at the standard text
size. The project's own rules come first; where they name another number, take that one and say so.

## 10. Few lines, shared

*Why:* the eye draws a line down every edge it meets; each extra line is work, and two lines almost on each other read as
a mistake.

- **Left edges.** `lines` counts them. A card or dialog of one column needs two at most (its words, and the words after
  an icon), plus the edge its buttons share. More than four in one surface: ask what each is for.
- **Near misses.** Two edges, middles or baselines 1 to 6 apart: join them, or make the difference clear (8 or more).
- **Icons and words.** Icons share a column by their *middle*, because their ink differs in width; the words after them
  share a left edge, whatever the icon's width. Give every icon the same slot.
- **Baselines.** Words side by side in different sizes stand on one baseline, not on one middle. `"on": "base"`.
- **Beside a title.** An icon, badge or button beside one line sits on the middle of its capitals (`"on": "seen"`).
  Beside two lines: on the middle of both together, or on the first line's. One choice for the whole product.
- **Numbers.** In a column they end on one right edge, with digits of one width (`tabular-nums`, `monospacedDigit()`),
  so nothing dances when they count. `"on": "right"`.

*Right:* title, line and icons at 30, words at 58 in every row, numbers all end at 270.
*Wrong:* the title at 33, the line under it at 30, one number ending at 265 and the next at 270.
*Not a fault:* centred words in a button; a value in the middle of a line; tabs of different length.

## 11. Closer means together

*Why:* distance is the first thing that says what belongs to what; it works before a line or a box does.
*Measure:* `groups`. The space between two groups against the largest space inside either. Below 1.2 the groups merge,
1.5 is clear, 2 is calm. Space is counted from what is seen: baseline to the next capitals, or edge to edge.
*Right:* 8 from title to its line, 20 to the rows, 10 between the rows. *Wrong:* 8, 12, 10.
*Not a fault:* things joined by a shared fill; the fill does the grouping.
*More:* the skill `spacing` finds the groups of a whole page by itself and has a number for each margin and each pair of elements.

## 12. One thing first

*Why:* two strong buttons are a question the person has to answer before the real one.
*Measure:* count the pieces with the main fill: one. Compare contrast with the ground (`contrast`, `"on"`): the main action
has the highest of all controls, the title the highest of all words. List every text through `contrast`: the report counts
the tones. Three tones and four sizes in one surface are enough.
*Right:* one filled button, the other quiet; title dark, line grey. *Wrong:* two filled buttons; a grey title over dark rows.
*Not a rule:* where the main action has to be, or which colour it has. That is the project's taste.

## 13. It can be read

*Why:* about one person in twelve sees contrast less well, and everyone does in sunlight.
*Measure:* `contrast`, `want` 4.5 for text; 3 for text of 24 pixels and more (about 18 points), for symbols and for an edge
or a fill that is the only sign of a control or of its state. In light and dark. On glass or over a picture, measure over the lightest
and the darkest ground it can meet (`"on"` with two shapes, or two pictures).
*Right:* grey words of 5.5 to 1. *Wrong:* 2.2 to 1. *Not a fault:* a control that is switched off; decoration; a pale button whose word can be read.

## 14. What stays doesn't move

*Why:* the eye catches movement before anything else. A word that shifts by 2 when only the icon changed looks like a fault,
and the finger misses a button that moved.
*Measure:* `states` with each state and the next one; `--box` on what should stay. When the container grows from its middle,
give the difference as `--shift`. Everything in both must be in "stay". Then the same for hover, pressed, focused, loading.
*Right:* "Save" becomes "Saving…": the button keeps its width. *Wrong:* the word starts 2.5 further left in one state.
*Not a fault:* what is moved on purpose with a motion that shows where it went; content that scrolls.

## 15. One component, one look

*Why:* the same thing looking different makes people look for a difference in meaning.
*Measure:* `same`, with a `"picture"` on the shapes from other screens: height, radius, insets. Colours in the code: one
token. *Right:* a close button of 24 in every window. *Wrong:* 24, 22 and 26.
*In the code* it is one component. Two components that draw the same thing are the cause, the numbers only the symptom.

## 16. Any content

*Why:* designs are drawn with polite words; people have long names and empty lists.
*Measure:* pictures with the shortest content (one letter, 0), the normal, and the longest (a 40-letter name, German or
Finnish, a number with thousands). Look: nothing overlaps, nothing is cut without "…", insets don't shrink, a title
doesn't leave one word alone on its last line. Say what gives way first: the piece grows, then the words are cut.
*Right:* "Quarterly report for the no…". *Wrong:* "Quarterly report for the", with the rest gone.

## 17. Easy to hit

*Why:* a small target is missed; two that overlap do the wrong thing.
*Measure:* the area, not the drawing: from the accessibility tree, the browser's box (`getBoundingClientRect`) or the code,
into `click`. At least 28 by 28 with a mouse on a Mac, 24 by 24 for the web (WCAG 2.2), 44 by 44 for touch.
*Right:* a 12 wide ✕ in a 28 area. *Wrong:* the area is the ✕.

## 18. One set of icons

*Why:* a thicker or larger icon looks more important than it is.
*Measure:* `same` with `"of": ["size"]` for icons side by side: within a tenth. Round ones may be a little larger than square ones, to look
equal. The stroke in the code: one number at one size; if icons are drawn at other sizes, the stroke stays, not the ratio.
*Right:* 14, 14, 13.5. *Wrong:* 14 beside 11.5; a filled icon in a row of outlines, unless filled means "on".

## Left out on purpose

Not measurable, or taste: "enough white space", the golden ratio, how many colours, whether a card has a shadow, an 8-point grid
for everything (one distance, one meaning is stronger), centred against left. If the project has decided one of these, follow it.
