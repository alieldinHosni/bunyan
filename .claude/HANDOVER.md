# Bunyan: complete handover

Written 24 December 2026, at version 3.93. For an AI assistant or a developer who has never seen the project.
Everything here was read from the repository on that day. If this file and the code disagree, trust the code.

---

## 1. Start here

**Bunyan** (بنيان, "structure") is a training and nutrition app for the phone. One owner, who uses it himself on an iPhone.
It plans workouts, logs them, tracks food, and coaches from the person's own log.

- **What it is:** a web app (PWA), added to the Home Screen from Safari. Not React Native, not in an app store.
- **Where:** repository `alieldinhosni/bunyan` (public), main branch `main`. GitHub Pages serves `main`, so **merging to `main` publishes to the phone**.
- **State:** version 3.93 is live. Nothing in the app is half-finished.
- **How it is built:** plain JavaScript modules. No framework, no build step, no `package.json`.
- **Private by design:** all data stays on the phone (localStorage and IndexedDB). There is no server in use.

**Read in this order:** this file, then `CLAUDE.md` (the binding rules), then `README.md` (how each page works), then
`docs/DESIGN-SYSTEM.md` before any visual change. `.claude/PROGRESS.md` is a 7,000-line history: search it, don't read it through.
Its opening pages are from September and out of date (they say there are no tests; there are many). The newest entries are at the end.

---

## 2. How the owner works

- Writes short messages, often with a screenshot. The screenshot is the specification: look at every mark on it.
- Wants plain English, short answers, no jargon. Say what changed, what was not checked, and what is still weak.
- Has said that app versions are merged once every check is green, without asking first. New pictures and other big visual
  changes are the exception: **show examples and get approval before anything goes into the app.**
- Dislikes anything that jumps, flashes or bounces. "What is tapped stays under the finger."
- Wants Arabic as people in an Arab gym speak it, not literal translation.
- Wants honesty over comfort. Report scores, failures and doubts as they are.

---

## 3. Rules that must not be broken

From `CLAUDE.md`, which has the full text:

1. **Never commit anything from `source/`.** It holds copyrighted textbooks and is gitignored. Facts may be used, wording and images never.
   Uploading through the GitHub website ignores `.gitignore`, so never drag that folder in.
2. **Never rebuild a whole screen for a small change.** A tap updates only the element it touches.
3. **Offline first.** Every new module must be added to `FILES` in `sw.js`.
4. **Every visible text goes through `t()`** and has an Arabic entry in `js/i18n/ar.js`. Check right-to-left too.
5. **Design tokens only.** No raw colours, spacing or radius values.
6. **No invented values.** No guessed calories, no estimate without a label, no exercise without an image.
7. **Per-profile storage.** Nothing leaks between profiles. Missing data means "no history", never zero.
8. **Add an entry to `.claude/PROGRESS.md`** after each piece of work.

### Formulas (do not change on preference)

| What | Formula |
|---|---|
| Volume | sum of weight × reps, per set |
| Estimated 1RM | Epley: weight × (1 + reps / 30), capped at 12 reps |
| Maintenance calories | Mifflin-St Jeor × activity multiplier |
| Calories from macros | protein × 4 + carbs × 4 + fat × 9 |
| Activity calories | (MET × 3.5 × kg / 200) × minutes; every MET has a source |

Cardio calories do **not** raise the food target: the activity multiplier already counts training.

---

## 4. Where things are

```
index.html            shell and all styles (tokens in :root and the theme blocks)
sw.js                 offline cache: CACHE name and the FILES list
exercises.json        876 exercises: id, muscle, equipment, level, movement
instructions.json     how-to steps
foods.json            631 foods per 100 g; 222 more wait for a photo in tools/foods-waiting.json (tools/food-photos.py)
js/app.js             start-up only; it answers no taps
js/state.js           S, the profile's data; js/schema.js: its shape, defaults, migrations
js/version.js         VERSION (393 means 3.93)
js/ui/views/          the pages: train, session, food, coach, chat, progress, profile, assess ...
js/ui/handlers/       what each tap does, one file per area
js/engine/            the app's logic: plans, meals, schedule, recovery, stats
js/coach/             pure coaching maths: no screen, storage or network
js/data/              exercises, splits, goals, activities, body map
js/knowledge/         facts taken from the textbooks, restructured
js/i18n/ar.js         Arabic, about 4,000 lines
server/               optional sign-in and commitment board; NOT deployed (js/data/cloud.js url is empty)
tests/                all automated tests
```

Four tabs: **Training**, **Food**, **Coach**, **Progress**. Profile opens from the initial at the top right.
Someone can use training only, food only, or both (`js/engine/feat.js`).
Three themes (Blue is the default, Red, Sage), each light and dark. English and Arabic.

The Coach chat is a guided chat. It matches a question to a fixed set of answers worked out on the phone. Nothing
is sent anywhere. There is also an optional small language model that runs on the phone itself (`js/engine/llm.js`), only if the
person turns it on and downloads it.

`tests/architecture.mjs` enforces which folder may import which. Read its header before adding a module.

---

## 5. How to make a change

1. Branch from the latest `main`.
2. Change the code. Add the Arabic for any new text.
3. **Bump both together:** `VERSION` in `js/version.js` and `CACHE` in `sw.js` (393 → 394, `bunyan-v393` → `bunyan-v394`).
   If you forget, phones keep the old version.
4. Run the tests:

```sh
node tests/architecture.mjs
node tests/engine.mjs
node tests/coach.mjs
node tests/design.mjs
node --no-warnings tests/server.mjs

python3 -m http.server 8765 &        # the app needs a server; file:// does not work
npm i -g playwright@1.56.1           # once, outside the repository
node tests/regression.mjs            # ONLY="words" runs just the matching tests
```

5. Open a pull request. GitHub runs everything, including an iPhone-engine check.
6. Merge when all checks are green. Add the entry to `.claude/PROGRESS.md`.

**Test traps:** the language is `S.prefs.lang`, not `S.lang`. Close open sheets before measuring layout. The tests cannot see
Safari's own bars, sound, the lock screen or the real keyboard: those need the owner's phone.

---

## 6. The open project: exercise pictures

This is what was being worked on when the project changed hands. **None of it is in the app.**

### What the app shows today

Two photographs per exercise (start and end) from the public-domain library free-exercise-db. Large ones load from a CDN
(`IMG_BASE` in `js/data/exercises.js`); small thumbnails are in `img/ex/<id>.webp`. Machine Chest Press and Seated Machine Row
use drawn stills from `img/fig/`. Pictures are chosen in two functions, `exImg()` (large) and `exThumb()` (small).

### What the owner wants

One man, the same in every exercise, in an illustrated anatomical style. He supplied a sheet made with GPT as the target:

- realistic illustration with natural warm skin, every muscle visible with fine fibres
- working muscle **red**, helping muscles **orange**, the rest natural skin
- full rounded black beard, short wavy black hair with **no fade**, strong brows, glasses
- athletic V shape that still looks real, both sides equal, strong forearms, human-looking hands
- black shorts to mid-thigh with the **Bunyan horse and sword**, plain white court shoes, white socks
- plain white background; start and end positions
- still pictures first, video perhaps later

**He rejected:** a mannequin or robot look, faces that look strange, brown painted lines between the muscles, muscles highlighted
like cut-out stickers, a visible seat shape or cleft (keep the shorts smooth and high at the back), red on or under the shorts,
other brands' logos.

### Faults to fix in the GPT sheet

- small marks on the shorts' hem and on the socks that look like brand logos: remove them, use the Bunyan mark
- the front shoulder is orange although the legend calls orange "secondary": a primary muscle should be one red
- the "secondary" muscles named in the panel (traps, upper arms) are not coloured
- the two side views show the same side, coloured differently

### Suggested way to do it

1. Fix the master sheet first and get the owner's yes. Attach that same picture to every later request.
2. Try **six exercises** first: Incline Dumbbell Press, Pullups, Pushups, Bodyweight Squat, 3/4 Sit-Up, Single-Leg Calf Raise.
   Show the owner. Continue only after his yes.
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
> Black shorts with only the attached Bunyan horse-and-sword mark. No other logo anywhere, including socks and shoes.
> Plain white background, soft floor shadow, no text, no arrows. Exactly two arms, two legs, five fingers on each hand.

**To put approved pictures in the app:** add a list of approved exercise ids (as `js/data/figures.js` does), let `exImg()` and
`exThumb()` use the new files for those ids and fall back to the photographs for all others, add the source and terms of
use to `CREDITS.md`, test both themes on white pictures (the dimmed heart needs a darker outline there), then release as in section 5.

### The earlier 3D attempt

A 3D man was built in Blender with scripts. The scripts are in draft pull request **284** (branch `session/figure-studio`,
folder `tools/studio/`). It was scored by three other AI models, 85 meaning ready to ship; the best round reached 77, 72 and 66.
It should **not** be merged. The large working files (about 935 MB) were never committed and exist only in the old session, so the
scripts do not run without them. Some muscle outlines came from a share-alike licensed source and must not ship. If the illustrated style is chosen, close 284.

### Privacy

The owner sent personal photographs as a style reference. They are **not** in this public repository and must never be added,
published or put in the app without his clear request.

---

## 7. Known gaps

- **Sign-in and commitment board:** written and tested, never deployed. It needs the owner's own Cloudflare account (`server/README.md`).
- **YouTube button:** not checked on a real iPhone, whether it opens the YouTube app or Safari.
- **New profile targets:** a new profile starts with default targets (1,950 kcal, 175 g protein, 170 g carbs, 62 g fat) in
  `js/schema.js`, before the assessment sets real ones. They look calculated and are not. The owner has not decided.
- **Sore shoulder rule:** a cautious default from general coaching practice, not a medical rule. A trainer or physiotherapist should review it.
- **Phone-only checks:** the manual list is in `docs/AUDIT.md`, section H.
- **Backups:** clearing Safari's data deletes everything. Profile → Backup and reset is the only copy.

---

## 8. First message to paste into the new assistant

> You are taking over Bunyan, my training and nutrition web app. The repository is alieldinhosni/bunyan.
> Read `.claude/HANDOVER.md` first, then `CLAUDE.md`. Follow their rules in all your work.
> Before changing anything, tell me in ten short lines: what the app is, how a release is made, the rules you must not break,
> and what is open. Then wait for me.
> Explain things in plain words. Show me pictures before anything visual goes into the app. Tell me honestly what you did not check.
> My next task is the exercise pictures, section 6: start by fixing the master sheet I attach.
