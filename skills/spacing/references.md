# Where the numbers come from

Read in December 2026. Numbers are CSS pixels, dp or points as the source has them. "Agreed" in the table of
[SKILL.md](SKILL.md) means that at least three of these say it and none says something clearly different; "common" that two or
more do; "differs" that they give clearly different numbers, and ours lies between; "ours" that we found no number and took what our
examples and the rules lead to. A number here is what a system chose, not a law of seeing. What holds everywhere is the
order: pair, then kin, then block, then section.

## What each one says

| | Says |
|---|---|
| **Apple, Human Interface Guidelines** | Few distances in numbers. Controls: 44 by 44 on iPhone (28 at least), 28 by 28 on a Mac (20 at least). About 12 round a control with a visible edge, about 24 round one without. [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons), [Layout](https://developer.apple.com/design/human-interface-guidelines/layout) |
| **Material 3** | Window margin 16 when narrow, 24 when wide, 24 between panes. Card: 16 at the sides, at most 8 between cards. Dialog: 24 all round, title to body 16, body to actions 24, button to button 8. List: 16 at the side and after the picture. Icon to word in a button 8, its sides 24. Toolbar: 8 between items, 16 outside. Targets 48. [Compact](https://m3.material.io/foundations/layout/applying-layout/compact), [Expanded](https://m3.material.io/foundations/layout/applying-layout/expanded), [Dialogs](https://m3.material.io/components/dialogs/specs), [Cards](https://m3.material.io/components/cards/specs), [Lists](https://m3.material.io/components/lists/specs), [Toolbars](https://m3.material.io/components/toolbars/specs) |
| **Carbon** | Scale 2, 4, 8, 12, 16, 24, 32, 40, 48, 64 and up. Label to field 8, field to help 4, sides of a field 16. Fields 32 apart on a page, 24 or 16 in a panel; between sections one step more; 48 before the buttons. Space instead of lines. [Spacing](https://carbondesignsystem.com/elements/spacing/overview/), [Text input](https://carbondesignsystem.com/components/text-input/style/), [Forms](https://carbondesignsystem.com/patterns/forms-pattern/) |
| **Polaris** | Card padding 16, a container inside a card 12, title to content 8, card to card 8 or 16 by width, button to button 8, label to field 4, field to help 4, field to field 16, table cell 6. Read from its [archived source](https://github.com/Shopify/polaris-react-archive), the old site is gone. |
| **Fluent, Windows** | Button to button 8, button to its flyout 8, control to its header 8, control to a label beside it 12, area to area 12, surface to words 16. Title, subtitle and body 12 apart; none in tight places. Space instead of lines. Fluent measures from the box. [Windows spacing](https://learn.microsoft.com/en-us/windows/apps/design/basics/content-basics), [Fluent 2 layout](https://fluent2.microsoft.design/layout) |
| **Atlassian** | 0 to 8: icon and word, buttons in a group, a card's title and its description and actions, menu to its button. 12 to 24: a large icon or round picture and its words, padding of buttons, parts of a card. 32 to 80: sections. [Spacing](https://atlassian.design/foundations/spacing) |
| **Primer** | Page padding 16, from 1280 wide 24. Stacks 8, 16, 24 (tight, normal, wide), the same three for padding. Icon to word 4 in small controls, 8 in larger ones, sides of a normal button 12. Label to field to help 4. [Layout](https://primer.style/product/getting-started/foundations/layout/), [size tokens](https://github.com/primer/primitives/blob/main/src/tokens/functional/size/size.json5), [form control](https://github.com/primer/react/blob/main/packages/react/src/FormControl/FormControl.module.css) |
| **WCAG 2.2** | At most 80 letters a line, space between paragraphs 1.5 times the line spacing (AAA). Targets 24 by 24, or that much room round them (AA). [Visual presentation](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html), [Target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) |
| **Nielsen Norman Group** | Nearness can be stronger than colour or shape in saying what belongs together. A label stands nearer to its own field than to any other. No numbers. [Proximity](https://www.nngroup.com/articles/gestalt-proximity/), [White space in forms](https://www.nngroup.com/articles/form-design-white-space/) |
| **Matthew Butterick, Practical Typography** | Less space below a heading than above it, so that it stands by the text it introduces. No numbers. [Space above and below](https://practicaltypography.com/space-above-and-below.html) |

## Where they differ, and what we took

| Relation | They say | We say, and why |
|---|---|---|
| card and card | at most 8, 12, or 16 | 12 to 16. 8 is right when the cards are one list. |
| page margin | 16, then 24 | the same; only two give numbers, so "common". |
| card margin | 16 | 16; 20 where filled buttons stand 8 from the edge, so that their words and the card's begin on one line. |
| input's sides | 16 | 12 for a field 28 to 36 high, 16 from 40. |
| cell's sides | 6 | 12, 8 in dense tables. |
| words and their buttons | 8 or less, 24, 48 | 16. Under the card's other gaps, the button sticks to the last line; 48 is for a long form. |
| sides of a button | 12, 12 to 24, 24 | 12 to 16 for a button 28 to 36 high. 24 goes with 40 high and round ends. |
| title and body | 8, 12, 16 | 8 in a card, 16 in a dialog. It only has to be less than the gaps below. |
| label and field | 4 or 8 | either; once, for the whole product. |
| field and field | 16, 24, 32 | 24, or three times label to field. |
| paragraph and paragraph | 1.5 times the line spacing for AAA | less in an interface, where texts are two or three lines; the full amount in articles. |
| from box or from ink | Fluent says box | we write the box's number and judge the ink's. |

The factor 1.5 between inside and outside is ours. All sources give the direction, none a number. Most of their own pairs lie at
1.5 to 3 (4 and 16, 8 and 24, 16 and 24).

## How good the script is: hints, not verdicts

On its own examples it finds every planted fault and says nothing about the right ones. On fifteen well-made public pages
(documentation, developer pages, a product page, an encyclopedia, articles) it read 5,135 distances and margins and gave 28 finds:

| | Finds | Right by the rules, and visible | False | Not checked by eye |
|---|---|---|---|---|
| ten pages it was improved on | 18 | 7 | 9 | 2 |
| five pages it had never seen | 10 | 7 | 1 | 2 |

False ones came from a line of words with a raised note number, a divider drawn as a gap, a marked row that keeps its neighbours' left
edge, a list inside a list, and most of all pictures of an app built from real words. Fifteen pages are few: read each find
as a question, look at the place, and drop what is on purpose.

It doesn't see: what lies on a canvas, what is grouped by colour alone, whether a wide gap in a row is meant, or if a surface should
exist at all. It reads one page at a time: the same card on two pages you compare yourself, from the margins it prints.
