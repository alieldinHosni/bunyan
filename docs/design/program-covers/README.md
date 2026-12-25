# Program covers on Training · design proposal

[Training in English and Arabic](training.webp) · [Six looks](six.webp) · [Create and choose](picker.webp) · [Arabic flow](picker-ar.webp)

**Scope.** Mockups only. The first planned day, name, exercise count and duration estimate come from the current template data and dayMins. The crop preview uses an example gym photo. Owner approval and a storage decision with Claude are pending.

## Rules

- Use the cover as a visual link between Programs, My program and Training. The day title, exercise count and estimated time always come from the actual session. The photo is a program identifier, never an exercise instruction. Start, preview, swap and all daily shortcuts stay where they are. Tapping the cover opens the preview. Reserve image space before decoding and keep the floating dock. Use the training-only navigation for the profile pictured here.
- When a person or the coach selects a template, resolve the source ID stored by copyProgram. Renaming or reordering keeps it. Switching active programs changes it and Undo restores the previous program. Preview alone never changes the active cover. Keep the same artwork between days of a program. A temporary session from another plan shows that plan's cover just for that session.
- A generated plan may have only the built marker. For an automatic cover with no template source, use the actual exercise list to choose a library family only when unambiguous, such as a dumbbell-only strength plan. A mixed plan with no confident match gets its own weekly muscle figure using existing program data. Never guess from a name. With no exercises, use the empty calendar. Rest, no program, completed, missed, live outdoor and resume keep their own actions and status. Never suggest a planned lift was completed.
- Cover selection takes priority over the source on that saved program alone. Offer the same picker at Create and Edit program. Leave Automatic selected by default for both Fill it for me and Start empty. No extra mandatory tap. Change cover then a thumbnail adds two taps. Return immediately to the draft, preserving other answers. Each of the 13 options follows the selected palette and mode. Give each thumbnail a localized accessible name. Back cancels. Reset with Automatic.
- Choose my own photo opens the device picker. Show the actual crop in a fixed preview. Drag or zoom with equivalent accessible controls. Use photo accepts it. Retain the old crop on cancel or error. Never flip or recolor personal photos. Only the frame and controls adapt. Mirror the interface in Arabic.
- New data needed for manual choices. Proposed program-scoped library key or a private local photo reference and crop, separate from the source ID and progress photos. Keep files offline per profile, strip metadata, avoid including photos in shared plans, define backup and removal behavior before building. Handle unsupported files, quota and missing photos without losing the draft. No schema or storage code in this proposal.

## Review sheets

One English and one Arabic card per template, in preset order. These are static crops at 390 px. Check the real build separately at 360 px, with long names, large type, offline relaunch, profile switches, theme changes and reduced motion.

| Palette | Dark | Light |
|---|---|---|
| Blue | [13 pairs](set0.webp) | [13 pairs](set1.webp) |
| Red | [13 pairs](set2.webp) | [13 pairs](set3.webp) |
| Black | [13 pairs](set4.webp) | [13 pairs](set5.webp) |
