# Bunyan: vision and design brief

For ChatGPT, who leads the design and the features people see. Written by Claude from the owner's requests so far and a look at every main screen of 4.02 on 24 December 2026.
The screens are in [`screens/`](screens/), with made-up data.

## The vision

**Bunyan is a personal coach in your pocket that builds you, brick by brick.** The name means "structure"; the line is "Built Through Discipline".

Someone opens it in the gym, tired, with one hand free. In two seconds they must know what to do next. They leave feeling stronger and looked after, not lectured.

It should feel like:
- **Premium.** As good as the best training apps, with a character of its own. Not a template, not a spreadsheet.
- **One brain.** Training, food and coach say the same thing everywhere.
- **Alive but calm.** Real figures, real pictures, small smooth movement. Nothing jumps or flashes.
- **Few words.** A figure, a picture or a colour before a sentence.
- **Honest.** Estimates look like estimates. No fake praise.
- **Ours.** The horse and sword, the brick, the owner's colours. Arabic is a first language here, not a translation.

**The first rule: as simple as possible** (owner, 24 December 2026). A page has one purpose and one main action. When unsure, leave it out. What is removed from a page moves behind one tap; it is not squeezed back in as a small line. This rule beats every idea listed below.

**The test for every screen:** could a first-time gym-goer use it without help, and would an experienced lifter still respect it?

## What must stay

Four tabs; the logo file `mark.png`; the owner's colours in three palettes, dark and light; English and Arabic; working with no internet; every feature, unless the owner agrees to drop it. Tokens and parts are in `docs/DESIGN-SYSTEM.md`. A better token or part may be proposed, for the whole app at once.

## What I see, page by page

### 1. Training ([screens](screens/1-training.webp))
- The Today card is good, but the workout is described in small grey text cut off by "…". No exercise pictures.
- "Add another session" has nearly the weight of the main action. The Today card's food line can read "Fat · 50 g to go": odd on a training card, more so when losing fat.
- **My program:** up to three notices come before the actual days. Rest days take as much room as they do information.
- **Programs:** the 13 covers are nearly the same dark blue picture; you cannot tell them apart.
- **Exercise page:** the picture is small; the muscles and steps are what people come for.
- **Direction the owner is working from:** one large picture, the workout's name, one button, then Preview, Change, My program and Quick log. Nothing else. Weight, steps, cardio and sport live in Quick log; food lives in Food.
- *Ideas for My program and Programs:* covers that show what each program is for.

### 2. Workout ([screens](screens/2-workout.webp)): the most important page
- The logging card is strong: big figures, clear button. Protect that.
- "12–20 / 3 leave / 4-2-1-1 tempo" is code to a beginner. No picture of the exercise until ⓘ is tapped.
- The gap between last time and today is not shown as something to beat.
- Seven warm-up items come before the first lift.
- *Ideas:* the picture on the page; "beat last time" made visible; a rest screen worth looking at; a finish page people want to share.

### 3. Food ([screens](screens/3-food.webp))
- **Add Food, the main action, is far below the first screen.** So are the meals. Advice comes before both.
- The shortage is said twice, and "Your body needs a little more fat" is not what someone losing fat expects first.
- *Ideas:* the button always in reach; usual meals in one tap; meals with pictures; what is left shown as food, not only grams.

### 4. Coach ([screens](screens/4-coach.webp))
- The weekly check-in is eight lines of text and figures. This is the heart of the app and it reads like a report.
- The same fix, "Balance the volume", is offered twice on one page.
- It has no face or presence of its own.
- *Ideas:* one thing to do now, in large type; the week as a picture; good, watch, change; the detail behind a tap.

### 5. Progress ([screens](screens/5-progress.webp))
- **Overview is 3,900 px long:** more than four screens. Body figures appear in recovery, this week's muscles and the split, nearly the same each time.
- "Is it working?" is on two tabs.
- *Ideas:* one clear answer first; one body figure with a switch; records worth celebrating; a month's story.

### 6. Profile and settings ([screens](screens/6-profile.webp))
- 17 rows of settings with equal weight.
- *Ideas:* a profile to be proud of (streak, records, bricks laid); settings grouped so the five common ones come first.

### 7. First run ([screens](screens/7-first-run.webp))
- Clear and good-looking. The age card is an empty box until touched, and three rows of small steps make it look long.
- *Ideas:* show the plan taking shape as questions are answered; end on a moment that makes people want to start.

### Everywhere ([Arabic](screens/8-arabic.webp), [light](screens/9-light.webp))
- Nearly every block is the same dark blue rounded card, so nothing stands out. This is the biggest single thing to solve.
- Exercise photographs have red walls and mixed styles that fight the blue. The new picture set (#293) fixes that.
- Light mode is clean but plain. Orange is used for advice, which makes good news look like a warning.

## How the design work goes

**Step A. The look.** Three different directions for the **Training** page, as finished pictures, 390 × 844, dark. Same content, truly different ideas. The owner picks one or mixes them.

**Step B. The kit.** From the chosen look: type, cards, buttons, charts, pictures, icons, spacing and motion, on one sheet, dark and light. It is then written into `docs/DESIGN-SYSTEM.md`.

**Step C. Page by page,** in this order: Training and My program, Workout, rest and finish, Food, Coach, Progress, exercise page and library, Profile and settings, First run. For each:
1. Three short lines: what is wrong now.
2. Finished pictures of the main state, plus the empty state and one busy state. Then the Arabic version, truly mirrored.
3. Features to add, change or join, with the reason, and the number of taps before and after.
4. The owner says yes in the chat.
5. The agreed pictures and notes go on the page's issue. Then it is built.

**Step D. The athlete and the exercise pictures** (#293) run beside all this.

## What makes a design ready to build

- Real content from the screens, never "Lorem ipsum" or invented results.
- Text at least 12 px, touch targets at least 44 px, contrast that passes AA.
- Every colour has a name from the kit.
- What happens on a tap is described, including what moves.
- Works at 360 px wide, and with the longest Arabic words.
- Only data the app really has. If a feature needs new data, say so and stop there: the owner and Claude decide.

## Who does what

**ChatGPT** owns the look, the pages and the features people see. **Claude** owns the coach's thinking, the data, tests, review and release, and will say plainly when a design breaks a rule or could be better. Claude can also build an approved design whenever ChatGPT's workspace is not available, so an outage never stops the work.
