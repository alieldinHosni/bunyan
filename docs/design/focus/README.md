# Workout and warm-up · second direction

Design review only. Supersedes the earlier workout concept for consideration. No change to the app.

[Warm-up](warm.webp) · [Movement](move.webp) · [Set](lift.webp) · [Rest](rest.webp) · [Six looks EN](themes0.webp) · [Six looks AR](themes1.webp)

## One place to look

The dial shows remaining time when timed, current step for untimed drills and current set for lifting. Highlight the current segment. A highlighted segment does not mean a set was saved. The weight and reps are editable, the ring is not a rotary input. No progress animations across the whole screen. On state change crossfade just the dial contents over 160 ms, instant with reduced motion. No reflow when labels change.

## Warm-up

- Preserve readiness before the session. Respect disabled warm-up, resume, reopen, no drills, limited equipment, corrective work, both sides, timed holds and plans with their own mobility.
- Show the current step. Start timer or tap the play symbol. Stop retains the existing timer behavior. Mark done and advance in one tap. All steps opens the checklist with the original checkboxes, totals, focus muscles, Why and jump to any item. An already completed drill can be unticked. Clicking the name or info opens existing instructions.
- Lighter sets goes directly to the first lift and queues ramp sets, the current wugo path. Skip to working sets uses wuskip and queues none. Both remain one tap. When no ramp applies, use one Start workout if both outcomes are equivalent. Preserve the different recorded warm-up states. The last drill gives way to a ramp summary with the first lift and prescribed loads. Never mark skipped steps complete.

## Active workout and rest

- Down minimises. Upper A opens today's exercises, including add, reorder and jump. Keep the clock and paused or past-date indicator in the header when applicable. Finish remains distinct from Discard in More. Put an accessible list chevron on the title in the build. The drawings omit the elapsed clock. Preserve the existing floating navigation on minimise.
- The name and info open the existing technique page, including video. Replace stays one tap. More groups session tools, notes, pain, skip, rest settings and list mode. Surface pain alerts and lighter-day guidance directly when relevant. The tradeoff is one extra tap to change the rest interval before logging. Tap countdown during rest to edit it directly.
- Tap the number to type or use the steppers. Preserve units, working weight including bar, added or assisted load, dumbbell conventions, single sides, timed and loaded holds, grouped sets and activity-specific logging. Plates opens the existing calculator. Omit when irrelevant. Add the suggested label only for engine suggestions. Keep the draft position after manual input. Use actual effort and tempo cues in the target area when prescribed. Keep details expandable. No automatic progression rule.
- Compare only the prior matching working set. Omit the comparison on first use. Preserve All sets with warm-ups, previous numbers, inline correction, confirmation before delete, Add set, and Undo. This sheet adds one tap to inspect the entire table in exchange for keeping the working set visible. Leave full list mode available. Preserve empty workout and Next or Finish when done.
- One tap logs the draft. If required, ask effort about the just-logged set with Skip. Rest uses the existing clock independently. Keep Undo, pause, resume, ±30, end, overtime and extend. End rest only returns to entry. Never log from the timer. Tapping the next-set line opens its draft without stopping rest. Restore the timer from the header. Guard against repeat taps crossing between Log and End rest by ignoring the second activation of a rapid double tap. Require a fresh pointer-down in the new state. Keep the same lower action position and 44 px targets.

## Evidence and limits

The Upper A example replays pastDb from tests/regression.mjs. The manual draft is 60 kg × 10, previous first working set 55 kg × 10. The 90-second rest comes from that fixture. warmupFor on those two lifts with gym access, 60 kg work weight and 20 kg bar yields 4 minutes, then Arm Circles, Scapular Push-Up, Scapular Pull-Up and Dynamic Chest Stretch. Ramp sets are 20 × 10, 30 × 5 and 45 × 3. Existing exercise IDs and calculations stay intact.

Static designs at 390 × 844. Before shipping test 360 px, real iPhone, tapping during transitions, timer persistence, long Arabic names, right-to-left focus order, keyboard, large type, contrast, offline and Simple mode. No new exercise media.
