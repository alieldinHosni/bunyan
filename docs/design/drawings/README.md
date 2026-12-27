# The app's drawings, made with ChatGPT

The owner, 27 December 2026: every drawing in the app better, made with ChatGPT, after the exercise photos. Claude reviews each one and builds it in.

## What a drawing has to be

- **An SVG file, not a picture.** The app has six looks, light and dark, and Arabic; a drawing takes its colour from the page. A PNG or a traced photograph cannot.
- One colour, `currentColor`. Two parts only: lines (`fill="none"`, round ends and corners) and solid shapes (`fill="currentColor"`, no line). No other colour, shadow, gradient, text or background.
- The frame of a machine is line; what the body or the hand touches, and the weight, is solid.
- Side view, standing on one floor line. Correct: a coach must know which machine it is without its name.
- Read at 36 px on a phone. No two may be mistaken for each other.
- One file each, named as the list says. No second versions.

## The order

| Part | What | Grid | How many |
|---|---|---|---|
| 1 | Equipment (My equipment, the assessment, the library) | 48 | 81 |
| 2 | Small icons (menus, buttons, Coach, Profile) | 24 | 54 |
| 3 | The assessment's and check-in's choices (mood, stress, experience, goals) | 32 | about 35 |
| 4 | Cardio and sports | 24 | to count |
| 5 | The large line scenes (bread, clay pot, landscapes) | as now | to count |

Eight of part 1 first, looked at by the owner, before the rest: dumbbells, squat rack, cable machine, lat pulldown, leg press, leg curl, pec deck, exercise bike.

## The test (27 December 2026)

The owner wants to see whether ChatGPT draws them better. Two sheets to beat: `equipment-now.png`, what is in the app, and `equipment-trial.png`, a trial set by Claude that is not in the app.
Only the eight above are drawn for it, on the branch `design/drawings`, in `docs/design/drawings/equipment/`. Claude shows the three sets side by side, large and at 36 px, light and dark, and the
owner chooses. File names: [list.md](list.md).
