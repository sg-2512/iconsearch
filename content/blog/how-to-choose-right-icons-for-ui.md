---
title: "How to choose the right icons for your UI"
description: "Choose understandable UI icons for navigation, actions, and status. Compare styles, label ambiguous controls, and test icons in real layouts."
category: "UI design"
date: "2026-03-25"
updated: "2026-12-05"
imageAlt: "Three ivory keys with search, heart, and bell symbols on a dark grid"
---

Choose UI icons by starting with what people need to do. Write the action in plain language, pick a recognizable symbol, then try it alongside the label and nearby controls. A down arrow can mean download, collapse, or sort descending. The context and a specific label help people tell those actions apart.

## Match the symbol to the job

- **Navigation** benefits from consistent labels. Use a house for Home or a gear for Settings when those conventions fit the rest of the product.
- **Actions** benefit from clear verbs. In a menu, pair the trash icon with “Delete” and the export icon with “Export CSV” when the format matters.
- **Status** should stay clear when colors are hard to distinguish. Pair a warning triangle with text such as “Payment failed.”

### Keep similar controls distinguishable

Search and filter belong near each other but solve different problems. A magnifying glass suggests finding an item by name. A funnel can mean narrowing a set of results. A slider symbol can be appropriate for adjustment controls where users change values. When a list has both search and filters, explicit labels like “Search orders” and “Filter orders” make the distinction clear.

Review every place that uses a symbol. If an arrow that points right sometimes opens a details view and sometimes moves a selected item, ask whether the controls need different symbols, labels, or placement. Use a visible label for unfamiliar concepts and actions people could confuse in ways that are costly to undo.

## Choose outline and filled variants consistently

Compare variants at the intended size. An outline bookmark and a filled bookmark can represent unselected and selected states of the same control. Give that control an accessible state as well. If the change is hard to see at 16 px, add visible text or another cue.

Start with one library for related icons and check how its stroke weight, corners, and optical size look side by side. [Browse the icon libraries](/free-svg-icons) to compare options, and keep the [source license](/licenses) with each asset.

### Compare icons in their actual size and theme

Put all candidates on the same 16, 20, or 24 px layout grid and copy them next to real text. Look for symbols that feel unusually tall, light, or dense. A shared viewBox gives icons the same coordinate space, while the visible drawing can occupy a different amount of it. Slim shapes may need more surrounding balance, and detailed shapes may need a simpler alternative at small sizes.

Use a rule your team can apply consistently. For example, use outline icons for default navigation and a filled variant with a visible selection treatment for the active destination. On a different component, hover, focus, selected, and disabled states may need their own cues. Check both light and dark themes.

## Work through a toolbar example

Imagine an orders page with five controls. Start with the jobs users describe:

1. **Find an order.** Use a magnifying glass next to a field labeled “Search orders.”
2. **Show only open orders.** Give the filter control a visible “Filters” label and expose any active count, such as “Filters (1).”
3. **Download a spreadsheet.** Choose a download-to-tray icon and label the action “Export CSV.”
4. **Refresh the list.** Use a circular arrow labeled “Refresh orders.” Keep its symbol distinct from download and show feedback when it completes.
5. **Delete an order.** Keep the action in its row. Use an explicit label in the menu and identify the affected order where users need that context.

Test the controls together on a narrow screen. Keep labels for actions that become ambiguous when they move into an overflow menu. If you use icon-only controls, add accessible names that match the action. The [icon accessibility guide](/blog/icon-accessibility-react-2026) shows how to implement those names and states.

## Decide when an icon needs a visible label

Consider how often people see the control and how easily they can recover from choosing the wrong one. In a photo gallery, an icon-only close button can make sense in the corner of an enlarged image because its placement gives it context. The same cross symbol beside an item row could mean remove the item, dismiss a warning, or clear an input. Pair it with a visible label when users need to distinguish those meanings.

Use a label for features that are new to users, actions with product-specific meaning, and controls with consequences that deserve a moment of attention. For example, a curved arrow might suggest “Undo” in an editor but “Reply” next to a message. For “Archive” or “Remove from project,” show the verb so users can tell what will happen before activating the control.

On narrow screens, check your layout before dropping a label. Move secondary actions into a labeled menu, allow a longer label to wrap where appropriate, or keep the primary action visible and move lower-priority controls below it. In a dense workspace, keep abbreviations and symbols consistent across screens. An icon can save space and provide a landmark in a repeated pattern, while the text gives users confidence when learning that pattern.

## Check direction, language, and icon conventions

A navigation arrow communicates position in a sequence. In a right-to-left layout, “Back” and “Next” may need to point in the opposite direction from their left-to-right counterparts. An arrow in a download-to-tray symbol points into the tray regardless of the reading direction. Make mirroring decisions separately for direction-sensitive controls, physical directions, logos, and artwork. See [Material Design’s bidirectionality examples](https://m1.material.io/usability/bidirectionality.html).

Test translated labels with the icon in place. A longer translation can change line breaks, hit areas, and the visual connection between a label and its symbol. Numbers and status badges may also change position. Use the product’s actual navigation order and language direction so designers can confirm that the result makes sense. Check each icon against the product’s convention as well as its native platform. A horizontal ellipsis and a vertical ellipsis can both mean “More,” but a single interface should give users a consistent place to find secondary actions.

## Compare two icon sets with a task test

Choose a single screen, such as the orders toolbar, and make two versions with the same labels and layout. Change the icon set or the one symbol you are evaluating. Ask testers to perform tasks that describe the outcome without naming the symbol:

1. “Show orders that are still open.”
2. “Get a spreadsheet of these orders.”
3. “Bring the list up to date without leaving the page.”

Record the first control each person chooses, any pauses or retries, and whether they can explain what the control will do before activating it. If someone chooses “Refresh” while trying to export, look at the two symbols together. Try a clearer export label or a less similar glyph, then retest with a fresh participant if possible. If the filter control works with visible text but is missed in the icon-only version, preserve the label when the toolbar collapses.

Include people who use the interface on touch screens and people who navigate with assistive technology when you can. Revisit the same tasks after changing the layout for mobile. This catches problems such as a control moving into a menu whose label does not suggest that the action is inside. See [W3C’s guidance on involving users in evaluation](https://www.w3.org/WAI/test-evaluate/involving-users/).

## Test the control as people will use it

Put the icon in a button or link before judging it. A 16 px glyph can sit inside a much larger hit area. The [WCAG 2.2 target-size criterion](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) calls for a 24 × 24 CSS pixel target, with exceptions including adequate spacing. Larger targets are helpful on touch screens.

Ask someone to work through a rough version of the screen. Watch where they pause or confuse adjacent actions. Add a visible label if the symbol remains ambiguous. For icon-only buttons, verify that keyboard focus is visible and a screen reader announces the action. See the [WAI button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) for accessible names and states.

Repeat the tasks with hover unavailable, zoom increased, and the theme switched. A tooltip can provide extra context with hover or focus. A touch user needs to understand an important action before tapping it. Once the choices work in context, [document them in your icon system](/blog/how-to-build-consistent-icon-system) so other screens can reuse them.
