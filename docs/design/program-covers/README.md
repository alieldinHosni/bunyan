# Program covers on Training · design proposal

[Training in English and Arabic](training.webp) · [Six looks](six.webp) · [Create and choose](picker.webp) · [Arabic flow](picker-ar.webp)

**Scope.** Mockups only. The first planned day, name, exercise count and duration estimate come from the current template data and dayMins. The crop preview uses an example gym photo. Design approval is pending. See the data contract in [#306](https://github.com/alieldinhosni/bunyan/pull/306).

## Rules

- Use the cover as a visual link between Programs, My program and Training. The day title, exercise count and estimated time always come from the actual session. The photo is a program identifier, never an exercise instruction. Start, preview, swap and all daily shortcuts stay where they are. Tapping the cover opens the preview. Reserve image space before decoding and keep the floating dock. Use the training-only navigation for the profile pictured here.
- When a person or the coach selects a template, resolve the source ID stored by copyProgram. Renaming or reordering keeps it. Switching active programs changes it and Undo restores the previous program. Preview alone never changes the active cover. Keep the same artwork between days of a program. A temporary session from another plan shows that plan's cover just for that session.
- Resolve the owning program through coverOf in #306. Generated and hand-built plans follow their exercise mix. The pictured Built for you example uses a full-body week. Empty Automatic plans show a calendar. Rest, no program, completed, missed, live outdoor and resume retain their own actions and status.
- Cover selection takes priority over the source on that saved program alone. Offer the same picker at Create and Edit program. Leave Automatic selected by default for both Fill it for me and Start empty. No extra mandatory tap. Change cover then a thumbnail adds two taps. Return immediately to the draft, preserving other answers. Each of the 13 options follows the selected palette and mode. Give each thumbnail a localized accessible name. Back cancels. Reset with Automatic.
- Choose my own photo opens the device picker. Show the actual crop in a fixed preview. Drag or zoom with equivalent accessible controls. Use photo accepts it. Retain the old crop on cancel or error. Never flip or recolor personal photos. Only the frame and controls adapt. Mirror the interface in Arabic.
- Use profile-scoped cover photos from #306. Explain before choosing that personal photos stay on this device and are excluded from backup and sharing. Keep the draft on quota or decode failure. Missing images fall back to Automatic. Never delete a shared photo reference on program removal.

## Review sheets

One English and one Arabic card per template, in preset order. These are static crops at 390 px. Check the real build separately at 360 px, with long names, large type, offline relaunch, profile switches, theme changes and reduced motion.

| Palette | Dark | Light |
|---|---|---|
| Blue | [13 pairs](set0.webp) | [13 pairs](set1.webp) |
| Red | [13 pairs](set2.webp) | [13 pairs](set3.webp) |
| Black | [13 pairs](set4.webp) | [13 pairs](set5.webp) |

## Programs review

[Programs](choice0.webp) · [Preview](choice1.webp) · [Interactive design](Bunyan-Covers.html)

Show the existing recommendation once at the head of the matching filter with its existing reason in Preview. Never substitute another suggestion for an excluded or already adopted suggestion. Use the normal template order when no recommendation is available. Saved copies remain separate from originals. Edit keeps reordering and inactive deletion. Show it only for multiple saved plans. Keep Create available with none.

Opening a template takes one tap. Use this program stays a separate explicit action. Back restores the filter and scroll position. Preserve full coverage, day list, rest days and drill-downs below the preview header. The mock illustrates only the first day summary. An inactive saved plan opens management, never adoption. The active row opens My program. In the standalone artwork demo it returns to the sample Training cover. Actions that write data are illustrative only. The pictured dock represents a training-only profile.

Design checks in a simulated DOM covered the six looks, two languages, 13 template previews with unchanged active selection, cover choices, day filters and crop bounds. Device interaction and production tests remain separate.
