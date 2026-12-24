# Bunyan: handover

What the product is, how it works and why. For any developer or AI agent who has never seen it.
Written 24 December 2026, at version 4.01. Release and iPhone updates are in [RELEASE.md](RELEASE.md), today's state in [STATUS.md](STATUS.md),
what comes next in [ROADMAP.md](ROADMAP.md), and settled decisions in [DECISIONS.md](DECISIONS.md).

Everything here was read in the code, unless it carries a label:
**[Inferred]** likely but not checked, **[Recommended]** advice, **[Unknown]** nobody has checked.
If this file and the code disagree, trust the code and correct this file.

Contents: 1 Product · 2 Architecture · 3 Data · 4 Coaching engine · 5 Exercises and pictures · 6 Design · 7 Testing · 8 History · 9 Not verified

---

## 1. Project overview

### Vision and purpose
Bunyan (بُنيان, "structure"; tagline "Built Through Discipline") is a private training and nutrition coach on the phone. It builds a plan, runs the workout, logs food, and adjusts from what the person actually did. The coach is ordinary code working from the log: the same input always gives the same answer. An on-device language model is an optional extra for wording and general questions.

### Philosophy
- **One brain.** One decision engine (`js/engine/head.js`) decides what the app says. Two pages must never disagree.
- **Private.** "Everything stays on this phone." No account, no tracking.
- **Offline first.** A gym basement must not break it.
- **Honest.** An estimate is called an estimate. Missing data means "no history", never zero.
- **The person decides.** The coach proposes; one tap applies it, with Undo. Nothing changes a plan silently.

### The owner's preferences and approved decisions
| Topic | Decision |
|---|---|
| Communication | Short, plain English. Say what changed, what was not checked and what is weak. Screenshots are the specification |
| Motion | "What is tapped stays under the finger." No jump, flash, bounce or late animation |
| Words on screen | As few as possible; no explanatory sentences where a figure or label does |
| Arabic | As an Arab gym speaks it (3.76), not one country's dialect and not stiff literary Arabic. This replaced the Modern Standard rewrite of 3.25 |
| Colours | The owner's HEX codes are the source of truth (3.39). Three palettes: Blue (default), Red, black-and-white |
| Back swipe in Arabic | From the right edge. Content swipes keep one direction in both languages (3.28) |
| Favourites | A heart: dim outline, red when kept (3.90, 3.93) |
| Use | Training only, food only, or both (3.92) |
| Fat loss | 500 kcal under maintenance; muscle gain 350 over; 2.4 g protein per kg in a deficit |
| Exercise pictures | **Still pictures, not videos.** One consistent athlete. Examples approved before use |
| Merging | See [DECISIONS.md](DECISIONS.md) |

**The approved picture athlete.** One realistic, handsome, athletic man with natural skin; a full rounded black beard; short wavy black hair with **no fade**; glasses; a real V-shape; symmetrical body; strong forearms; natural hands. Black mid-thigh shorts with Bunyan's own horse-and-sword mark and no other brand; a smooth seat; plain white socks and shoes. Primary muscles red, secondary orange, following the muscle fibres.

**Rejected:** mannequin, robot or "freak" faces; brown painted lines between muscles; cut-out-looking highlights; red on or under the shorts; visible seat crease; an invented "B BUNYAN" logo; marks on the socks; other brands.

### Planned or discussed, never built
| Feature | State |
|---|---|
| Friends, passkey sign-in and shared board | Code exists (`server/`, `js/data/cloud.js`), **not deployed**: the server address is empty |
| The full exercise picture set | Only 2 drawn stills shipped; the 3D attempt is an unmerged draft (#284) |
| Weak-point detection | `js/coach/weakpoints.js` returns nothing until it has sourced reference values |
| Real maps in run mode | The run screen draws a route, not real streets |
| Default goals decision | New-profile defaults (1950/175/170/62) are placeholders; the owner has not ruled on them |
| "Understanding only" use of the language model | Discussed, not built |
| Stripe pattern as a second cue for secondary muscles | Discussed, not built |

`docs/NEXT-PHASE.md`, Part 5, lists what **not** to build: accounts or cloud sync in that phase, calorie cycling, adding cardio calories to the target, automatic plan changes without a tap, decorative 3D, avatars, a framework, a build step.

---

## 2. Technical architecture

### Stack
- Plain JavaScript ES modules, one `index.html` (7,673 lines, holding all the CSS), a service worker, a web manifest.
- 265 modules and about 1,700 imports counted by the architecture test on `main`.
- Browser libraries are copied into `js/vendor/` (about 21 MB): pdf.js, ZXing 0.21.3 (barcodes), tesseract.js 7 (photo text), WebLLM (optional language model). There is no npm install for the app.
- Node.js 22 and Python 3 are used only by tests and tools.
- Outside services at run time: jsDelivr (exercise photos), Open Food Facts (barcode lookup), and a plain YouTube search link. Turning on the smart coach also downloads a language model (about 0.3 GB or 0.9 GB).

### Structure
```
index.html              shell, all styles, the boot guard, the module preload list
sw.js                   offline cache: CACHE name and FILES (299 files, about 9 MB)
manifest.webmanifest    name, icons, standalone display
exercises.json          876 library exercises
instructions.json       how-to steps for 871
foods.json              568 foods, per 100 g
mark.png                the official logo, used as a mask
js/app.js               start-up only
js/version.js           VERSION and versionName()
js/state.js             S (the open profile's data), loading, saving, profiles, backup
js/schema.js            data types, defaults, normalize, migrations, checkBackup
js/db.js                IndexedDB for sessions and food days
js/photostore.js        separate IndexedDB for progress photos
js/coach/               pure coaching rules: no screen, storage or network
js/engine/              the app's logic; joins coach rules to stored data
js/knowledge/           facts restructured from references; imports nothing
js/data/                exercises, activities, splits, goals, figures, icons
js/i18n/                t(), Arabic text (ar.js), exercise names, number direction
js/ui/                  rendering, motion, navigation, sheets
js/ui/views/            one file per page
js/ui/handlers/         every tap, registered by data attribute
js/vendor/              third-party libraries
img/ex/  img/fig/       875 thumbnails; drawn stills and the 3D body mesh
server/                 optional sync worker, not deployed
tests/  tools/          test suites; image, preload and check scripts
docs/  .claude/         design docs; project history and session rules
```

### Files to understand first
| File | Why |
|---|---|
| `CLAUDE.md` | The binding rules |
| `js/state.js`, `js/schema.js`, `js/db.js` | Everything about the owner's data |
| `sw.js`, `js/version.js`, the boot guard in `index.html` | Everything about updates |
| `js/ui/render.js`, `js/ui/patch.js`, `js/ui/steady.js` | How the screen changes without jumping |
| `js/ui/view.js` | `V`, the temporary screen state (never saved) |
| `js/ui/nav.js`, `js/ui/edgeback.js` | Back button and back swipe |
| `js/engine/head.js` | What the coach says, and in what order |
| `js/engine/build.js`, `js/engine/plan.js`, `js/engine/blocks.js` | Making and running a program |
| `js/data/exercises.js` | The library, IDs and pictures |

### How a tap works
A button carries a data attribute, for example `data-exm="Chest"`. `js/ui/handlers/train.js` registers `key("exm", fn)`. The function changes `V` (screen state) or `S` (saved data), calls `saveDB()` if `S` changed, then `render()`. `render()` builds the page's HTML and `patch.js` changes only what differs. List rows need a `data-k` key.

### Rules enforced by `tests/architecture.mjs`
- `js/coach/` is pure. `js/engine/` never imports the UI. `js/data/` imports only data and utilities. `js/knowledge/` imports nothing.
- Nothing imports `js/app.js`. Taps live in handlers.
- Every module is in `sw.js` `FILES`. `VERSION` matches `CACHE`. The preload list is current (`node tools/preload.mjs` rebuilds it).
- No import cycles outside the UI.

### Never do this without the owner's explicit decision
- Add a framework, build step, npm dependency or `package.json`.
- Rebuild a whole screen with `innerHTML` for a small change.
- Hard-code a colour, spacing or corner radius.
- Change a formula on preference, a storage key, an exercise ID or a past migration.
- Commit anything from `source/` (copyrighted textbooks; ignored by git, **but uploading through GitHub's website bypasses that**).

### Technical debt
| Debt | Effect |
|---|---|
| Some words in 4.01's Arabic are Egyptian only ("الاتنين", "تاني") | The rule is gym Arabic that belongs to no single country |
| The header comment in `sw.js` says "Network-first" | Wrong: app files are cache-first |
| Exercise photos are kept in the release cache | Every update throws away photos already viewed. The comment says "permanently" |
| Exercise photos come from an unpinned address (`free-exercise-db@main`) | A change upstream could break pictures |
| No fallback when an exercise photo fails | **Broken-image icons on the exercise page when offline.** Reproduced in both 3.93 and 4.01 |
| Library heading joins two translated words | Arabic reads "الصدر التمارين" instead of "تمارين الصدر" (in 3.93 too) |
| UI modules may still import each other in cycles; the chat's route files in `js/ui/answers/` are large | Harder to change safely |
| About 256 old remote branches | Clutter; delete only with the owner's agreement |
| `.claude/PROGRESS.md` opens with September text saying things no longer true | Search it, never read it through |
| `tests/README.md` says 31 scenarios | Out of date |

---

## 3. Data preservation

### Where data is
**localStorage**

| Key | Holds |
|---|---|
| `bunyan:profiles` | The list of profiles; the first ID is `me` |
| `bunyan:current` | The open profile |
| `bunyan:db:<profileId>` | That profile's data. When IndexedDB works, it leaves out sessions and food days and carries the markers `histIDB` and `daysIDB` |
| `bunyan:db:<id>:corrupt:<time>` | A copy kept if the data could not be read |
| `bunyan:friends`, `bunyan:look`, `bunyan:notour` | Friends list, appearance, guides off |
| `forge:db` | A very old key, still read |

**IndexedDB**

| Database | Store | Key |
|---|---|---|
| `bunyan` (version 2) | `sessions` | `profileId\|sessionId` |
| `bunyan` (version 2) | `days` | `profileId\|YYYY-MM-DD` |
| `bunyan-photos` (version 1) | `photos` | Indexed by profile |

Weights are always stored in kg. Every stored type is documented at the top of `js/schema.js`, with the defaults in `DEF`.

### Profile isolation
Each profile has its own blob and its own prefix in IndexedDB. Switching profiles must reset screen state; `onProfileSwitch` in `js/app.js` does this. Any new setting belongs in `S.prefs`, never in a shared key.

### Backup and restore
- **Make one:** Profile → Backup and reset. The file is `bunyan-backup-YYYY-MM-DD.json`.
- **Contains:** the open profile's settings, goals, programs, workouts, food, body entries, custom exercises and profile picture.
- **Does not contain:** progress photos, other profiles, the friends list. **Each profile needs its own backup.**
- **Restore:** from a file or pasted text. It is checked, brought up to date, then **replaces** the open profile. It does not merge.
- **Reminder:** after 5 workouts and 30 days without a backup.
- **Possible gap [Inferred]:** a backup made while the app is warning that history could not be opened may lack that history. Do not rely on a backup taken during such a warning.

### Migrations
`js/schema.js`, schema version **3**. `normalize` fills in what is missing; `STEPS` holds numbered steps that run in order. Add a step at the end; never edit an old one. One-time repairs are marked separately: `formulaV` (`js/engine/retarget.js`) and `logFixV` (`js/engine/logfix.js`). A migration must run safely twice and treat missing data as "no history".

### What could lose data
| Action | Risk |
|---|---|
| Deleting the Home Screen app | Data is likely deleted with it |
| Clearing Safari's website data | Deletes it |
| Moving to another domain | The new address starts empty. Export and restore first |
| Renaming or removing a key or store | Data looks gone |
| Raising the schema, then rolling back | Old code may misread new data |
| Changing or reusing an exercise ID | History attaches to the wrong exercise |
| Restoring the wrong file | Replaces the profile |
| **Staging at another path of the same github.io address** | **It shares the same storage as the real app** and can damage it |

---

## 4. Coaching engine

### Shape
```
the log (S) ──> js/engine/*  ──> js/coach/* (pure rules) ──> js/engine/head.js ──> pages and chat
                                   js/knowledge/* (facts)        one ordered list of what to say
```
| Part | Files |
|---|---|
| Decision engine | `js/engine/head.js` (`headNow`, `headWhy`) |
| Program building | `js/engine/build.js`, `plan.js`, `coverage.js`, `solve.js`, `plancheck.js` |
| Phases | `js/engine/blocks.js`, `js/coach/block.js`, `js/engine/phase.js` |
| Next weight | `js/coach/autoreg.js`, `js/engine/lifts.js` |
| Volume, recovery, fatigue | `js/coach/landmarks.js`, `volume.js`, `recovery.js`, `fatigue.js` |
| Strength | `js/coach/strength.js`, `percentile.js`, `powerlifting.js` |
| Nutrition | `js/engine/formulas.js`, `nutrition.js`, `js/data/goals.js`, `js/coach/energy.js`, `targets.js`, `forecast.js` |
| Reviews | `js/coach/checkin.js`, `monthly.js`, `missed.js`, `reconcile.js` |
| Chat | `js/coach/safety.js` first, then `intent.js`, `understand.js`, `js/engine/kbsearch.js`, answers in `js/data/faq*.js`, and `guard.js` last |

### Formulas
| What | Method |
|---|---|
| Volume | Σ(weight × reps) for each set. **Not** weight × reps × sets |
| Estimated 1RM | Epley: weight × (1 + reps/30), counting reps in reserve, **capped at 12 reps** |
| Maintenance | Mifflin-St Jeor × activity (default 1.4) |
| Calories from macros | protein × 4 + carbs × 4 + fat × 9 |
| Activity calories | (MET × 3.5 × kg / 200) × minutes. Every MET has a source |
| Energy in body weight | 7,700 kcal per kg, labelled an estimate |

Cardio calories never raise the food target: the activity multiplier already counts training.

### How a program is made
1. The assessment gives goal, level, days, minutes, equipment, sore areas, focus and health answers.
2. A split is scored by days, level and goal (`SPLIT_FIT`, `SPLIT_LEVEL`, `goals.js`). There are 13 presets.
3. `buildWeek` sets weekly sets per muscle, trains each muscle at least twice where possible with days between, chooses exercises for the equipment and limits, and orders them. No more than about 10 sets for a muscle in one session.
4. `blocks.js` fits the day to the time given.
5. `coverage.js` counts what is short; `solve.js` **tries** each possible fix and offers only those that help.

**Weekly sets by experience:** new 8–12, some 10–16, experienced 12–20, advanced 14–22.

**Muscle landmarks** (`js/coach/landmarks.js`; described there as practitioner heuristics from Renaissance Periodization, not measured constants):

| Muscle | Minimum | Best range | Maximum |
|---|---|---|---|
| Chest | 6 | 12–20 | 22 |
| Back | 10 | 14–22 | 25 |
| Shoulders | 8 | 16–22 | 26 |
| Quads | 8 | 12–18 | 20 |
| Hamstrings | 4 | 10–16 | 20 |
| Glutes | 0 | 4–12 | 16 |
| Biceps | 8 | 14–20 | 26 |
| Triceps | 6 | 10–14 | 18 |
| Calves | 8 | 12–16 | 20 |
| Core | 0 | 16–20 | 25 |

A set counts 1 for the main muscle and ½ for a secondary one.

### Progression
- Top of the rep range reached → a weight step. Barbell 2.5 kg (5 for heavy lower-body), dumbbell 2, kettlebell 4, other 2.5. Never more than 10% of the load. The person's own step wins.
- Easy (RPE 7 or less) → a larger step. Hard (RPE 9 or more) → caution. Short twice → hold. Short three times → 10% less.
- After 42 days or more away → no number is suggested.
- Readiness 1 → 5% less; 2 → hold; 5 → may step further.

### Phases, fatigue and lighter weeks
- Four-week blocks: 3, 2, then 1 reps in reserve, then a light week at 4.
- Sets shift by −2 to +3, at most 6 per exercise. Marked soreness or "too much" takes one off; "easy" with little soreness adds one.
- A lighter week is suggested only after at least 12 workouts and 35 days, **and** with two plateaus or very high effort. It uses 10% less weight and 60% of the sets.
- Plateau: four sessions with no gain in estimated 1RM.

### Recovery and readiness
`js/coach/recovery.js` (3.70). Tiredness depth is 1 − 2^(−sets/2). Recovery takes 2 days up to 5 hard sets, rising to 3 days at 8. The research supports the direction; **the exact curve is the app's own modelling choice**, and is shown as an estimate in tens. Whether a day is "too soon" uses the textbook's rest rule separately. Sleep, and how hard a sport was on the legs, are not modelled.

### Nutrition
| Goal | Energy | Protein, g per kg | Fat |
|---|---|---|---|
| Lose fat | −500 kcal | 2.4 | 28% |
| Lose fat, build muscle | −10%, at most 400 | 2.4 | 28% |
| Build muscle | +350 kcal | 1.8 | 28% |
| Get stronger | +5%, at most 200 | 1.8 | 28% |
| Power and athleticism | maintenance | 1.8 | 25% |
| Endurance | maintenance | 1.6 | 25% |
| Mobility | maintenance | 1.6 | 28% |
| Stay fit | maintenance | 1.8 | 28% |

Never below resting energy, nor below 1,200 kcal (women) or 1,500 (men). Protein is scaled down above a BMI of 30. Carbohydrate takes the rest, at least 50 g. Water 35 ml per kg, at least 2 litres. Once enough food and weight is logged, maintenance can be learned from the log, with one tap to accept.

### Safety
- `safety.js` reads a message **before** anything else. Chest pain, fainting and similar get a fixed "stop and seek help" answer. `guard.js` checks the final answer.
- Sore areas remove exercises by what they ask of the joint (`AVOID` in `js/engine/plan.js`): knee, back, wrist, ankle, shoulder. The shoulder rule was rebuilt in 3.91.
- Health questions follow PAR-Q+. The coach never diagnoses, treats or promises.

### Known weaknesses
| Weakness | Detail |
|---|---|
| Secondary muscles | 284 of 876 library records list none. Some are truly single-muscle, others are gaps (for example Elevated Cable Rows lists no biceps). Volume and recovery are then under-counted |
| Broad muscles | Side, front and rear shoulder share one volume figure. Traps have no group |
| Weak points | Not reported: no sourced reference |
| Recovery | Ignores sleep; its curve is a modelling choice |
| Understanding | Free text is matched by rules. Mixed, indirect or multi-part messages are where it fails first |
| Difficulty labels | Inherited from the source data; Barbell Squat reads "Beginner" |
| Evaluation | 434 cases, written by the people who built the coach. Real misses are more valuable |

### Do not change casually
The 12-rep cap; ½ for secondary sets; no cardio in the food target; one tap with Undo; safety read first; one decision engine; the textbook as the default method. If a formula changes for a proven reason, recompute all history with it and record why in `.claude/PROGRESS.md`.

---

## 5. Exercise library and anatomy

### Source and licences
| Item | Source | Licence |
|---|---|---|
| 876 exercises, steps and most photos | `yuhonas/free-exercise-db`, with Bunyan's additions | Unlicense |
| Extra exercises and Arabic steps | `js/data/extra.js` | Bunyan's own |
| Activities and MET values | 2024 Adult Compendium of Physical Activities | Free with citation |
| 3D body | MakeHuman | CC0 |
| Muscle drawing | body-highlighter | MIT |

`CREDITS.md` is the full list. Add to it with every new asset. The library page shows 979 entries because it includes extras and activities.

### Record and IDs
`exercises.json` maps the display name to `{i, m, e, d, p, c, x}`: ID, primary muscle, equipment, difficulty, movement pattern, compound (1 or 0), secondary muscles.

The **ID** (`i`) is the lasting identity. `exIdOf`, `nameOfExId` and `reconcileExercises` keep logs correct when a display name changes. Never change or reuse an ID. Activities use IDs beginning `act:`.

### Taxonomy
| Primary muscle | Records | | Primary muscle | Records |
|---|---|---|---|---|
| Quads | 148 | | Biceps | 53 |
| Shoulders | 129 | | Glutes | 30 |
| Back | 114 | | Calves | 28 |
| Core | 93 | | Forearms | 25 |
| Chest | 84 | | Adductors | 13 |
| Hamstrings | 79 | | Neck | 8 |
| Triceps | 72 | | | |

Equipment: bodyweight 188, barbell 179, other 162, dumbbell 123, cable 81, machine 67, kettlebell 56, band 20. Parts of a muscle, such as side delts, are recognised by name patterns in `js/data/parts.js`.

### Pictures
| Picture | Where | Used |
|---|---|---|
| Two photos per exercise | jsDelivr, `…/free-exercise-db@main/exercises/<id>/0.jpg` and `1.jpg` | Exercise page |
| Thumbnail | `img/ex/<id>.webp`, 875 files, in the repository | Lists |
| Drawn stills | `img/fig/<id>-0.webp`, `-1.webp`, listed in `js/data/figures.js` | Machine Chest Press, Seated Machine Row |
| Live 3D figure | `js/data/mannequin/`, gated by `approved.js` | Pullups, Incline Dumbbell Press |
| Own photo | In the custom exercise | That exercise |

`exImg()` returns the big picture, `exThumb()` the small one, `exFigs()` the number of drawn frames. Drawn art appears only when reviewed. There are no exercise videos; YouTube is a search link.

**Offline:** thumbnails work once cached. Large photos work only if already seen in this release. Otherwise the exercise page shows a broken-image icon (see Technical debt).

### Custom exercises
Stored in `S.myEx` as `{n, id, m, x, e, k, ph}`. `customOf` and `exRec` make the whole engine treat them like library ones: volume, recovery, weight steps, swaps. If the library later gains the same exercise, `adoptLibrary` moves the history, with Undo.

### The picture project

The owner's description of the athlete, and what was rejected, is in section 1. The current order is [#293](https://github.com/alieldinhosni/bunyan/issues/293).

1. Fix the master sheet first and get the owner's yes. Attach that same picture to every later request.
   Faults in the sheet: an invented "B" logo, marks on the socks, helping muscles named but not coloured, a visible seat crease.
2. Try **six exercises** first: Incline Dumbbell Press, Pullups, Pushups, Bodyweight Squat, 3/4 Sit-Up, Single-Leg Calf Raise.
   Show the owner. Continue only after the owner says yes.
3. Then do the exercises used by the built-in programs (`js/data/splits.js`), then the rest. All 876 exercises at two
   pictures each is about **1,750 pictures**, so do not start with all of them.
4. Take the muscles from `exercises.json`: `m` is the main one (red), `x` the helpers (orange; about 280 exercises
   list none). A few exercises, Single-Leg Calf Raise among them,
   are in `js/data/extra.js` instead. Never guess the muscles.
5. **A qualified trainer checks every picture** for grip, joint angles, back position and equipment. Generated pictures often get these wrong,
   and a wrong picture can hurt someone. Until one is approved, that exercise keeps its photographs.
6. Keep the original large files outside the repository. Put compressed WebP in it.

**Prompt to reuse** (attach the approved master every time):

> Use the attached man exactly: same face, glasses, beard, hair, body, shorts and shoes. Do not redesign him.
> Exercise: **[name]**. Left: start position. Right: end position. Same camera and same size in both.
> Camera: **[front / side / three-quarter]**, whole body and all equipment in frame.
> Technique: **[grip, stance, joint angles, back position]**.
> Primary muscle in red: **[m]**. Secondary muscles in orange: **[x]**. All other muscles natural skin.
> Plain black shorts (the real Bunyan mark is placed afterwards from `mark.png`). No logo anywhere, including socks and shoes.
> Plain white background, soft floor shadow, no text, no arrows. Exactly two arms, two legs, five fingers on each hand.

**To put approved pictures in the app:** add a list of approved exercise ids (as `js/data/figures.js` does), let `exImg()` and
`exThumb()` use the new files for those ids and fall back to the photographs for all others, add the source and terms of
use to `CREDITS.md`, test both themes on white pictures (the dimmed heart needs a darker outline there), then release as in [RELEASE.md](RELEASE.md).

#### The earlier 3D attempt

A 3D man was built in Blender with scripts. The scripts are in draft pull request **284** (branch `session/figure-studio`,
folder `tools/studio/`). It was scored by three other AI models, 85 meaning ready to ship; the best round reached 77, 72 and 66.
It should **not** be merged. The large working files (about 935 MB) were never committed and exist only in the old session, so the
scripts do not run without them. Some muscle outlines came from a share-alike licensed source and must not ship. If the illustrated style is chosen, close 284.

#### Privacy

The owner sent personal photographs as a style reference. They are **not** in this public repository and must never be added,
published or put in the app without the owner's clear request.

### Accuracy still to improve
- Review the 284 records with no secondary muscles, movement by movement, with a source.
- Many difficulty labels are doubtful.
- **Effect to remember:** adding a secondary muscle changes past weekly volume and recovery, because both are computed from the log.

---

## 6. UI, UX and design system

Full reference: `docs/DESIGN-SYSTEM.md`. Tokens are at the top of `index.html`.

| Token group | Values |
|---|---|
| Spacing | `--s1` to `--s6`, 4 to 32 px |
| Corner radius | 18, 14, 12 px and pill |
| Type | 28, 22, 17, 15, 13.5, 12.5, 11 px |
| Motion | 110, 200, 380, 520 ms, with named curves |
| Colour roles | `--bg` (about 60%), `--raised` (30%), `--accent` (10%), plus tertiary, input, selected, disabled |
| Status | Success `#16A34A`, warning `#D97706`, error `#DC2626`, information `#2563EB` |

Three palettes (keys `blue`, `red`, `mono`), each dark and light. No gradients or glows on grounds. Fonts: Manrope and Outfit; Arabic uses Alexandria and Readex Pro files, with the phone's own Arabic face preferred.

### Official logo
`mark.png` (440 × 440, transparent; horse and sword) is **the** mark. Icons `icon-180.png`, `icon-512.png`, `icon-maskable-512.png`, `icon-red-180.png` and `icon-mono-180.png` are made from it by `python3 tools/images.py icons`. **Never redraw or regenerate the logo with AI.** Place the real file.

### Navigation
Four tabs: Training, Food, Coach, Progress. Profile opens from the round button at the top. The training plan has My program, Programs and Exercises. A round button opens the coach's chat anywhere. Sheets slide up and drag down.

### English, Arabic and direction
- `t("English text")` looks up `js/i18n/ar.js`, which is loaded only when Arabic is used.
- **Never join translated words** to make a phrase. Use one string with a placeholder: `t("{m} exercises")`.
- Numbers go in `.num`, `.metric` or `.stat`. Arabic counting forms are in `js/i18n/bidi.js`.
- Exercise names come from `exnames.js` and `exwhole.js`.

### Screens
Design at 390 × 844; check 360, 375 and 430 px wide. Portrait only when installed. Use safe-area insets. Fields must be at least 16 px so iOS does not zoom.

### Rejected or superseded
Pull-out figures and long sentences in the workout; per-theme background photographs; the Sage palette; dark dock in light mode; a separate "routines" idea beside programs; tilted preview cards; swinging page transitions; a whole-page repaint for a small change.

### Issues seen in 4.01 (24 December)
1. Arabic library heading: "الصدر التمارين" (also in 3.93).
2. With a muscle chosen, the first exercise starts 574 px down an 844 px screen, after four rows of filters, a role control and a Reset row. With "Secondary" it is 611 px.
3. The role control touches the row below it, and Reset sits alone on its own row.
4. Searching "strength" returns 701 results, because every record now carries its category as a search word.
5. Broken-image icons on the exercise page when photos cannot load (also in 3.93).
6. In Arabic, "Again" in the rotation strip is cut to "مرة …".
7. The training-plan page can show two attention cards at once ("Train on fixed weekdays?" and "Your coach needs a decision").

---

## 7. Testing and quality assurance

### Setup and commands
Node.js 22 and Python 3. From the repository root:

```sh
# fast, no browser
node tests/architecture.mjs
node tests/engine.mjs
node tests/coach.mjs
node tests/design.mjs
node tests/server.mjs
node tests/library-ui.mjs          # not in GitHub Actions yet (#291)

# browser
npm i -g playwright@1.56.1
npx playwright@1.56.1 install chromium webkit
python3 -m http.server 8765 &
export PW_PATH=$(npm root -g)/
node tests/regression.mjs
ONLY="library|backup" node tests/regression.mjs     # only tests whose names match
SHARD=1/6 node tests/regression.mjs                 # one part of six
node tests/sweep.mjs                                # jumps, flashes, late motion
node tests/coach-eval.mjs                           # 434 coach cases
```
Options: `BUNYAN_URL`, `CHROMIUM`, `PW_PATH`, `ONLY`, `SHARD`; for the sweep, `ENGINE=webkit`. See `.github/workflows/tests.yml` for the exact WebKit commands.

**If your workspace has no browser**, push to a pull request and let GitHub Actions run it. Say "not run here"; never say it passed.

### On a real iPhone, for every release that touches layout, storage or updates
1. Update by closing and reopening; check the version.
2. Workout count, today's food, program, favourites and custom exercises are unchanged.
3. Start a workout, log two sets, lock the phone during a rest, return, finish.
4. Type in a weight field: no zoom, no jump, buttons still reachable.
5. Airplane mode: open the app, log a set, search food.
6. Arabic: back swipe from the right, headings, numbers.
7. Both dark and light.

`docs/AUDIT.md`, section H, has a longer list.

### Important past bugs
| Bug | Root cause |
|---|---|
| Pages flashed or lost typing | Whole screens rebuilt with `innerHTML` (five separate times) |
| Repeated crashes on iPhone (17 November) | Safari ended the page because it cost too much: live blur on every card, and pictures built ahead for a swipe. The app was rolled back as v272, the costs removed in v273, and the held-back feature returned in v274 |
| Romanian deadlift figure missing on iPhone only | A safety hash included `Math.sin` results, which differ between Safari and Chrome |
| Body-weight sets counted the body as added load | Logged wrongly; repaired once by `logfix.js` |
| Everyone given one person's body data | Real measurements used as defaults; removed |
| Restore refused a good backup | The checker did not accept an older key |
| Layout broken in Arabic only | A wide style rule on `.num` overrode element layouts |
| Bench press stayed in a sore-shoulder plan | A list of names instead of a rule about the movement |
| Starred card jumped to the top | Drawing the page behind a swipe reset the list order (fixed in 3.93) |
| Whole page restyled at each tap | Attributes on `<html>` rewritten with the same value |

### Acceptance criteria
- All nine checks green on the final commit. No test skipped, weakened or deleted to get there.
- A new behaviour has a test that fails without it.
- English and Arabic, dark and light, at 360 and 390 px, looked at in screenshots.
- Works offline. No new console error.
- Nothing jumps, and nothing off-screen or unreadable.
- Existing data opens unchanged.
- Version raised in both files; `.claude/PROGRESS.md` updated.
- Coach changes: a source, a test, and no lost evaluation case.

---

## 8. Development history

| When (2026) | What |
|---|---|
| September | First versions; twelve-issue round; patching renderer; new design |
| October | Knowledge base from references; formula reconciliation; goals unified |
| October–November | Redesigns v199–v256; workout page; food; coach |
| November | Work packages: one decision engine, today card, finish page, food and training as one plan, tests in Safari's engine |
| 25 November | Version names such as 3.20 |
| 29–30 November | Arabic rewrite; light mode; Arabic swipes (3.25–3.28) |
| 17–20 December | Undeployed friends server (3.29); black-and-white palette (3.33); the owner's colour system (3.39) |
| 20–22 December | Assessment one question at a time; library, own exercises, quick workout (3.66–3.68) |
| 22–23 December | Load-based recovery, gym Arabic, nothing jumps, tested fixes, road to the goal, lighter and faster (3.69–3.89) |
| 24 December | Shoulder rule (3.91), training-only or food-only (3.92), heart (3.93); 4.01 by ChatGPT: library categories and muscle roles (#290) |

Useful commits: 4.01 `41415ba` (#290), 3.93 `89d4bb3` (#288), 3.92 `8fc1ec4` (#287), handover documents `206d9a6` (#289).

### Must never return
Mixed-version launches; blank launches; default body measurements; double-counted cardio; two places giving different advice; invented figures; a page jump under the finger; a crash fixed by guessing.

### Lessons
- Reproduce first. Several confident explanations were wrong until measured.
- A passing Chromium test does not prove Safari.
- If the owner reports something already fixed, check the installed version first.
- Show examples before building pictures. A long 3D effort was rejected; an image generator got closer much faster.
- Small releases are easy to trust and easy to undo.

### Unfinished
The picture set; PR #284 (3D trial, keep as an unmerged draft); the friends server; default goals; weak points; confirming on an iPhone where the YouTube link opens.

---

## 9. Not verified

- Behaviour on the owner's own iPhone, and which version is installed on it.
- Whether the owner's current data is backed up.
- How iOS will treat stored data in future versions.
- The anatomy of every library record.
- The sore-shoulder rule: a cautious default from general coaching practice. A trainer or physiotherapist should review it.
