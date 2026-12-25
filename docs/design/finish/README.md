# Finish · design review

[Strength](lift.webp) · [During a block](block.webp) · [Run](run.webp) · [Six themes](themes0.webp) · [Arabic](themes1.webp)

Based on vFinish in js/ui/views/finish.js, session handlers and warmup.js. The summary opens after persistence. Back to training performs findone. Reload retains the session. No Finish page on an empty discarded session. A missing summary returns to Training.

- Strength shows duration, existing volume and working sets. Label warm-ups separately in the exercise breakdown. The current display counts all rows, while volume already excludes warm-ups. This is a display change only. Expand a row to see logged values. When session details are unavailable retain the total labelled Sets. Do not infer a working-set count.
- Tap minutes to edit duration, one tap in place of the separate duration row. Past logs retain exercise count instead of minutes and Add another to this day. Edit remains available for a saved ID. More then Discard then confirm costs one extra tap intentionally. Cancel returns to the same position.
- Share remains one tap to the existing share flow. No automatic sharing. Use the original mark silhouette with palette tint. No new artwork. Future exercise thumbnails must resolve the exact exercise ID to approved 3D art. No invented matches, new exercise generation or library edits.
- Preserve actual records and next-time changes with their reasons above exercise details only when provided. No stock praise. Sessions without records simply continue. For runs show distance and estimated calories when available, preserve all activity fields in Edit. Keep logged activity effort distinct from optional session feedback. Mixed sessions keep the engine's existing priority.
- Retain all five effort choices and separate workload feedback for lifts during a training block only. The latter maps to easy, right, much. No default answers. Preserve saved selections. Keep taps stationary. Cool down opens inline with the same checks, timers and per-side cues, one additional tap to expose the list. Keep today's food line and direct food logging only when applicable. Training-only examples shown. Allow scroll above the pinned return action.
- Illustrations replay the pastDb test entries as current sessions using the sample date from the brief. Engine verification at 84 kg gives 1,812 kg, three working sets plus one warm-up, 47 minutes, five-minute cool-down. The run has 5.2 km, 31 minutes, ~300 kcal and six-minute cool-down. Recheck after edits.

Static design, no app changes. Verify 360 px, long text, keyboard, accessibility, contrast, offline persistence and iPhone interaction after approval.
