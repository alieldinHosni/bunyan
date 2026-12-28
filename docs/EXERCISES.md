# Exercises: notes for js/data/exercises.js

Kept here so the app's first download stays small.

## The names people use
js/data/exalso.js. The search, the chat and a pasted program read it. A famous name for an exercise already in the library goes there, never in as a second exercise.

## New exercises
Written in tools/exercises-waiting.json; each goes in with its photo (tools/exercise-photos.py). Beside the usual fields a record can say `no` / `ok` (limits that keep it away, or that a word in its
name would wrongly set: js/engine/plan.js AVOID), `l` ("timed" or "strength"), `u` (one side at a time), `one` (one dumbbell in both hands), `bar` (needs a bar, a rack or a plate a home may not have).

## Drawn frames
An exercise the library has no photographs of, drawn instead as the instructional
figure (js/data/figures.js): how many frames it has, 2 (a start and an end) or 1 (a
hold); 0 when it is photographed or not drawn. The frames are stills of the 3D
figure, so they pass the same gate as the figure itself (mannequin/records.js
isChecked): a still of a figure nobody has reviewed is not shown either, in the
exercise sheet or as a list thumbnail.

## The two stills kept
The two exercises the library has no photographs of keep their two still pictures
(start and end) while their figure is unreviewed: the project's rule is that no
exercise is shown without an image. The stills were looked at for this on 11 Nov
2026 (a seated press and a seated row, positions correct; the audit's one fault for
each is the hips sitting a few centimetres into the seat cushion). Pictures only:
the moving figure stays behind the gate. Nothing else may be added here; an exercise
with photographs shows its photographs.

## The library's steps
The shipped instructions are reference documentation, not gym cues. These are the
phrases that carry no information at all — step 5 on most exercises is "Repeat for
the recommended amount of repetitions", the same sentence on hundreds of entries.
This makes the text shorter, not better. Rewriting 868 sets by hand is content
work, and doing it with a model would need a keyed API this app deliberately does
not have. Trimming and collapsing is what can honestly be done here.

## The muscle of an exercise
The muscle of a planned or logged exercise, resolved from the library first.
The copy stored on the exercise is a cache written when it was added to a plan, and
it can be wrong: the library loads asynchronously, so a plan built during that first
moment stored "Other" for every movement. Real plans have this — the one in this
profile has it for all seven exercises of every day. The library is the authority, so
read from it and fall back to the cache only for something the library does not know,
such as a custom exercise.
This is not cosmetic. Weekly sets by muscle and "days since" both group on it, so
with the cache alone an entire programme is attributed to "Other".

## Names
---- names -------------------------------------------------------------
free-exercise-db packs two different things into the name field, and they are
not the same thing:
dash     usually a real variant  — "Triceps Pushdown - Rope Attachment"
brackets usually an alternate name — "Hyperextensions (Back Extensions)"
One belongs in a pill beside the muscle; the other is just another word for the
same movement and belongs in the alias list.
The full name stays the key. Nothing stored is rewritten, so saved splits, logged
sessions, favourites and records all keep resolving with no migration and no risk
of an existing day failing to find its exercises. This is display only.
