# Credits

Every dataset, library, font and borrowed idea in Bunyan: what it is, where it came
from, its licence, and what Bunyan uses it for. Kept up to date with each change that
adds one (see `COACHING-INTELLIGENCE.md`, Phase 0).

## Data

| What | Source | Licence | Used for |
| --- | --- | --- | --- |
| **Exercise library** — 876 exercises with muscles, equipment, level and steps, and two photographs each for all but the three newest (Kettlebell Halo, Halo with Overhead Extension, Overhead Triceps Extension), which upstream has not photographed yet | [free-exercise-db](https://github.com/yuhonas/free-exercise-db) by yuhonas | Unlicense (public domain) | `exercises.json`, `instructions.json`; the full photos are loaded from the repository through jsDelivr, and each exercise's first photo is also kept with the app as a small list thumbnail (`img/ex/`, made by `tools/images.py`). The repository is released under the Unlicense; it does not say where its photographs were first taken, which is worth settling before building more on them. Bunyan adds Arabic names and its own extra exercises (`js/data/extra.js`); five of its warm-up drills show the library's photographs of the same movement, and the rest of its drills are drawn as figures by Bunyan (`js/data/poses.js`). |
| **MET values** for cardio, sports and classes | Compendium of Physical Activities (Herrmann, Willis, Ainsworth et al., 2024 adult edition) | Free to use with citation | `js/data/activities.js`: calories burned by activities. |
| **Food composition** — 568 foods per 100 g | Widely published composition figures, compiled for Bunyan and checked against Atwater energy (see README, "The food database") | Bunyan's own compilation | `foods.json`. Not a copy of any one database. USDA FoodData Central (CC0) is the intended reference for checking it. |
| **Powerlifting results**: raw squat, bench press and deadlift percentiles by sex and IPF weight class | [OpenPowerlifting](https://www.openpowerlifting.org) meet results ([opl-data](https://gitlab.com/openpowerlifting/opl-data), `meet-data/`) | Public domain (the project's `LICENSE-DATA`). Their code is AGPL-3; none of it is used | `js/coach/powerlifting.js`, built by `tools/opl-percentiles.py` from the published CSV files: the "Among powerlifters" card in Progress. This page uses data from the OpenPowerlifting project, https://www.openpowerlifting.org. You may download a copy of the data at https://gitlab.com/openpowerlifting/opl-data. |
| **Products by barcode**: about 43,000, with their name, brand and label figures per 100 g | [Open Food Facts](https://world.openfoodfacts.org), its own full download of 28 December 2026 | [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) | `products.json` (sold in Arab countries) and `products-world.json`, a selection made by `tools/products.py`. **These two files are a database derived from Open Food Facts and are themselves under the ODbL**: use them, change them and share them under the same licence, naming Open Food Facts. The app says "Source: Open Food Facts" with each product's facts. |
| **Barcode lookups**, when online | Open Food Facts | ODbL (database), content per product | Only for a barcode not among those; results are remembered on the phone. |
| **The 3D figure's body**: the hm08 base mesh, its body-shape (macro and muscle) targets, the default skeleton and its skin weights | [MakeHuman](https://github.com/makehumancommunity/makehuman) by the MakeHuman Team (`makehuman/data/`) | CC0 1.0 (the project's `LICENSE.ASSETS.md`). Their code is AGPL-3; none of it is used, the files are only read | `img/fig/body.bin` and `js/data/mannequin/body.js`, baked by `tools/body/bake.py`: an athletic male body shaped with MakeHuman's own sliders, the face's, toes' and breasts' bones folded away (74 bones left), the outfit and muscle regions added by Bunyan. |

## Made for Bunyan

| What | Made with | Used for |
| --- | --- | --- |
| **The 3D figure**: the posing, the outfit, the trainers, a kit of gym-machine parts, the renderer and the records of two exercises (Machine Chest Press, Seated Machine Row) | Bunyan's own code (`js/data/mannequin/`, `js/ui/mannequin.js`, WebGL2): no libraries, textures or motion data. The body is MakeHuman's (see Data) | Drawn live in the app; the same renderer, run offline (`tools/figures/stills.mjs`, `tools/images.py`), makes their still pictures in `img/fig/` and list thumbnails in `img/ex/`. See `docs/MANNEQUIN3D.md`. |

## Formulas and published methods

| What | Source | Used for |
| --- | --- | --- |
| Resting energy | Mifflin–St Jeor equation (1990) | `bmr()` in `js/engine/formulas.js` |
| Estimated one-rep max | Epley formula, counting reps in reserve from logged RPE (the RIR-based RPE scale: Zourdos et al. 2016, Helms et al. 2016), capped at 12 reps of effort | `e1rm()` in `js/coach/util.js`, used by `e1RM()` in `js/engine/formulas.js` |
| Protein 1.6–2.2 g/kg | Morton et al. 2018 meta-analysis and the ISSN position stands | `js/data/goals.js` |
| Weekly sets per muscle as ranges | Practitioner heuristics in the style of Renaissance Periodization's published volume landmarks, cross-checked against Schoenfeld et al. 2017 on weekly volume | `js/engine/volume.js` — shown in the app as a starting point, not a rule |
| Reps in reserve | Zourdos et al. 2016, the RIR-based RPE scale | effort targets in generated plans |
| Movement patterns for swaps | The fundamental human movements as strength coaches teach them (push, pull, hinge, squat, lunge, carry; Dan John, *Intervention*, and the NSCA's *Essentials of Strength Training and Conditioning*), with horizontal and vertical planes and the isolation patterns added | `js/data/movement.js` |
| Training blocks: effort building over a mesocycle, then a lighter week; sets moved by how the last sessions felt | The mesocycle structure in Israetel, Hoffmann and Smith, *Scientific Principles of Hypertrophy Training* (Renaissance Periodization), and Helms, Morgan and Valdez, *The Muscle and Strength Pyramid: Training*; simplified to four weeks and one-set steps | `js/coach/block.js` |
| Energy in food | Atwater factors with the fibre correction | the build-time check on `foods.json` |
| 7,700 kcal per kg of body-weight change | Wishnofsky (1958), 3,500 kcal per pound, the usual practical figure; a simplification over weeks, not days | `js/coach/energy.js`, maintenance measured from the log |
| Combining the log's measurement with the formula | The normal–normal (inverse-variance) update: each estimate weighted by one over its variance. The formula taken as ±15%, the spread published comparisons of resting-energy equations report | `js/coach/energy.js` |
| Weight-change rates by goal | The usual evidence-based ranges: losing fat at 0.5–1% of body weight a week (Helms et al. 2014), gaining at 0.25–0.5%, steady within ±0.25% | `weightTrend()` in `js/engine/stats.js`, each goal judged by its own rate |
| 150 minutes of moderate activity a week | WHO guidelines on physical activity and sedentary behaviour (2020) | the weekly cardio figure on Progress and in the coach chat |
| Water about 35 ml per kg | A common rule of thumb for adults, not a clinical requirement; the app says to drink more on training days and in the heat | the daily water target, and the coach chat's answer |

## Ideas learned from other apps (no code taken)

| Idea | Learned from | Its licence | In Bunyan |
| --- | --- | --- | --- |
| Progression as a named rule per exercise, not one rule for all | Liftosaur | AGPL-3 | Planned (see `EVALUATION.md`); will be written from the idea only. |
| Volume read per muscle, week by week, against landmarks | MyFit (after Renaissance Periodization) | AGPL-3 | The coaching engine's weekly volume (`js/coach/volume.js`), written from the idea only. |
| Per-week change rules, diet flags and per-item sources for foods | wger | AGPL-3 code, CC data | Planned; no wger code or data is used. |
| Three-step builder: equipment, muscles, exercises; body-map muscle picker | workout-cool | MIT | Read for its flow; nothing used yet. The body map Bunyan draws is from react-native-body-highlighter (below). |

## Libraries

| What | Licence | Used for |
| --- | --- | --- |
| [pdf.js](https://github.com/mozilla/pdf.js) (Mozilla) | Apache-2.0 — `js/vendor/pdfjs/LICENSE.txt` | Reading plan PDFs on the phone |
| [ZXing for JS](https://github.com/zxing-js/library) 0.21.3 | Apache-2.0 — `js/vendor/zxing-LICENSE.txt` | Barcode scanning where the browser has no detector |
| [Tabler Icons](https://github.com/tabler/tabler-icons) by Paweł Kuna (31 outline icons for activities, 42 for foods) | MIT — the notice is in `js/data/acticons.js` and `js/data/foodicons.js` | An icon for each cardio activity and sport (the ten Tabler lacks, the cardio machines, boxing, hockey, badminton, padel and squash, were drawn for Bunyan in the same style), and a picture for every food until it has a photograph |
| Body shapes from [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter) by ELABBASSI Hicham (`assets/bodyFront.ts`, `bodyBack.ts`; since 4.38 also `bodyFemaleFront.ts`, `bodyFemaleBack.ts` of 3.2.0, in js/data/bodyfemale.js) | MIT — the notice is in `js/data/bodymap.js` | The body map: what an exercise works, and this week's sets per muscle |

## Fonts

| Font | Licence | Used for |
| --- | --- | --- |
| Manrope | SIL Open Font Licence — `fonts/OFL-Manrope.txt` | Body text |
| Outfit | SIL Open Font Licence — `fonts/OFL-Outfit.txt` | Headings and numbers |

## Day artwork
The six equipment illustrations in `img/visuals/` were generated with OpenAI image generation for Bunyan. They identify equipment in My program.
