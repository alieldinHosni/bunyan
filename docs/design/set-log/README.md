# One workout screen · review only

[Warm-up expanded](warmup.webp) · [Logging](workout.webp) · [Rest](rest.webp) · [Blank draft](first.webp)

[Light warm-up](warmup-light.webp) · [Light logging](workout-light.webp) · [Light rest](rest-light.webp) · [Light blank draft](first-light.webp)

Replaces the dial proposal. All images show states of one route, English and Arabic. Blue palette only at this review. Use existing theme tokens and corresponding art in each palette. No new exercise assets.

## Interaction contract

- One section above the first exercise. Show only if warmShown allows. Tick any movement in place. Remove the automatic scroll in js/ui/handlers/session.js on wutick. Names and info open the existing instructions. Timer stays inline with start, stop and mark done. Keep both sides, restrictions, corrective work, explanations and plan-provided mobility when applicable. Long lists scroll normally above pinned actions. No forced step sequence.
- Keep the distinction between wugo (queue lighter sets) and wuskip (none). Each starts in one tap. Collapse places the lift in view without ticking anything. Reopen preserves checks and live timer. No second queue on reopen. Completed and skipped sections can be reopened. If no ramp is available, use the existing start and skip rules. The lighter sets use W rows, excluded from records and volume. Expand for details. Do not reuse this screen for a second readiness check.
- Header minimises, opens today's exercises from title/list, finishes or opens More. Preserve elapsed or paused time and past date when applicable, omitted in these static frames. List holds jump, reorder and add. Keep swipe, list mode, notes, pain, skip, discard and session options. Surface pain warnings, adjustments, superset and lighter-week context when applicable. Keep the floating dock on minimise.
- The pictured equipment identifies the station only. Name, picture and info open technique. Swap stays one tap. No artwork when a reliable match is missing. Prescribed effort and tempo use the target area only when relevant. Preserve coach logic and labels for suggestions. The shown draft is manual. No invented target in an empty draft.
- Directly editable fields. Tap to type with increment and decrement on the keypad. Repeated adjustments start with an extra tap compared with exposed steppers. Preserve keyboard and assistive controls. Use weight with bar, per-hand or added load and units as configured. Plates is one tap only when applicable. Timed, loaded, unilateral and activity entries retain their own controls.
- One highlighted working row. Match prior working sets by index excluding warm-ups. Edit completed values in place. Keep row delete and confirmation in row actions. Retain add, undo, optional effort prompt with skip, next, finish and empty-session add. A tap on Log saves only a valid draft. No scroll on ordinary edits. Move to reveal an offscreen row only after release. Guard against repeated activation.
- Rest replaces the rest-setting line. Same fixed Log position. Keep pause, resume, ±30, skip, expire, overtime, extend and close. Tap the time to change settings. Undo replaces the next hint temporarily. The exercise list stays available. Timer expiry never logs or changes the focused input.

## Scope

Upper A replays the pastDb fixture from tests/regression.mjs. 55 kg × 10 is the matched previous set. 60 × 10 and 60 × 9 are manual draft examples. The 7 minute estimate and four drills come from warmupFor with gym access, a 20 kg bar and 60 kg working weight. The lighter-set sequence is a separate example from the working-set view reached via skip.

Static 390 × 844 states. No app changes. Validate touch targets, assistive input, 360 px, longer names, large text, offline resume and timer behavior on device before release.
