# BUNYAN 5.52 — a tap is one tap — 31 December 2026

From the check-up of every button (about 1,900 controls in 290 states of 5.44, English): none dead, none that failed to close, no script error. What it found is two quick taps.
- **The second tap of a double tap landed on what had just come up under it**: a face in "How do you feel" tapped twice logged a set nobody did. In the same place, within 0.29 s, on another control, it is dropped now (`app.js` strayTap); the same control again, or the next row of its kind, counts as always. A tick tapped twice takes back one set, not two; Next twice does not skip a question; a meal opens once.
- "Open this day in Food" from History has its way back, and works from inside a meal.
- **Plans**: 91 of 648 plans had quads and nothing for the back of the leg; 7 now, all two days of 30 minutes (`build.js`). A day moved in the week: the one offered instead is one not trained yet. Reps going up past twelve are not "no gain".
- **36 Egyptian home dishes** (potato tray without meat, stews with meat, black-eyed peas, courgette with béchamel, keshk with chicken, pasta with liver, fried tilapia …) are in, with a drawn icon until their photos come: owner, 31 Dec, the one exception to "a food waits for its photo" (`foodicons.js` DRAWN). Worked out from recipes, shown as Estimated. "صينية بطاطس" is the one without meat; with meat and with chicken were there. A 37th, pasta with tomato sauce, was in the app already.
- Red delete words are full strength (they were faded under the contrast wanted).
- `tests/regression.mjs` "Tapped twice". Not checked: every button in Arabic, a real phone. Small targets (35 to 36 px) are still to do.

# BUNYAN 5.51 — food as it is typed, and a first day on target — 31 December 2026

From the check-up of food.
- **Describe and the chat read the amount and the food** (`nutrition.js` arAmount, western, parseChunk): "كيلو لحمة" was a cup of kale, "٣ بيض" one egg, "1/2 cup" one cup or five, "فول و٣ طعمية" lost the taameya, "2 slices cheese" two burgers, "10 almonds" ten times 20 g (1,158 kcal; 69 now). Arabic digits, ½, نص and ربع, pairs in one word, a measure with no number, half and quarter of a chicken. A name of three letters is a whole word or no match.
- One almond, peanut, pistachio, hazelnut, walnut or pecan half, grape, strawberry and cherry are weighed (USDA SR Legacy portions). Counted, and the weight of one not known (cashews): one serving, not ten.
- A glass of milk or juice is food; it was logged as water. "How many calories in half a loaf" is answered for half a loaf.
- **The meal plan's first day** could be up to 23% over a small target in five or six meals (`mealplan.js` trimmed): 1 of 1,568 days made is more than 8% over now, 48 before. No more than four eggs or five taameya in a day: a judgement of ours.
- Weight going up on a plan to lose was called "stopped". Corn flakes were on the list twice.
- `engine/test/foodsaid.test.js`. Left: "log 1.5 kg rice" is still read as a weigh-in.

# BUNYAN 5.50 — the chat hears what it was told — 31 December 2026

From the check-up: 461 messages typed by models as two people, English and Egyptian Arabic; 125 answered wrong. This release has the unsafe ones and the ones that sent people the wrong way.
- **Sore without the word pain** ("bad knees", "my vision goes black", "كتفي بيشد", "شديت عضلة") was answered with lifting numbers. `coach/bodysaid.js` says it in the words the pain answers know.
- **What was said stays said**: "can I still squat?" after "I'm pregnant", a birth, high blood pressure or a sore joint is answered for that person, for 12 hours; it said "nothing you told me rules it out". "My wife is pregnant" is no longer an emergency.
- **The app's own words** (delete my account, add a trainee, edit a meal, screen turning off, light mode …) were looked for among foods and exercises. `coach/saidas.js` lists them with the answer each has; three new written answers. A day by its name has its workout. "Do it" is the button above it.
- Food on record but no whole day of it said "nothing logged yet": it says what is there. A day asked about is told.
- "Build my targets on 1,520" set 1,800, the least that is safe: the button and the message say the number that is set.
- "خليهم ٣" after two eggs was vinegar; "can't eat eggs" offered to leave out cantaloupe; "طبق كشري" was the small box since 5.46.
- `tests/regression.mjs` "The chat keeps what it was told". Left for later: chat after a thread of three or more, longer sentences with two wishes in them.

# BUNYAN 5.49 — swipes that listen, words read whole — 31 December 2026

From the check-up. Motion:
- **The tap after a swipe** did nothing for up to 0.4 s: the swipe's own click is swallowed, the next finger's never. On the dock the browser itself drops the click of a tap made while a page lands: opened from the finger then (`dock.js` sure). A second tab tapped while the first arrives is gone to.
- A finger held still and let go is not a flick (chat, sheets, back from the edge). The chat closes and grows from where the finger left it. The week comes in from the side it was pulled from. A page pulled back no longer trails the finger the next time.
- Back from an exercise or a food returns to the same place in the list. ♥ on a suggestion no longer moves the page. The card behind a sheet stays solid.

Words and layout (393, 360, 320 px, tablet, Arabic, largest letters):
- **Age, height and weight in Settings showed a wrong number** (84.5 read as 4.5): never cut now, the unit under it.
- Upper / Lower in Arabic, My program at 320 px, the names in Add exercise, muscle coverage and the main button: read whole, on two lines when needed. A record reads "122.5 كجم × 9" in order. A month's last week no longer spills out of its card on a tablet.
- English left in Arabic (Bodyweight page, km, bpm, ml, three coach buttons, Added weight, Friends I follow …) has its words; names in the help match the buttons they send to; "your trainer sent".

# BUNYAN 5.48 — nothing logged is lost — 31 December 2026

From the same check-up; each was reproduced first, and is held by two browser tests and `engine/test/takeback.test.js`.
- **Undo in the coach's chat** put the whole day or workout back as it was: a dinner logged after a glass of water went with it, a set after a swap, and a finished workout opened again, empty. It takes back its own change only (`logfix.js` takeBack); with sets logged since, it stays and says so. "Comes after the next one" the same.
- **The day's food** was written over by a glass of water tapped in the second before the log had been read, or on a launch where it could not be read. What is logged before then is put together with the stored day (`state.js` joinDay), once, whoever asks and however often.
- **Midnight** with the app open: Food and Training are today's again, not under someone's typing.
- A workout dated tomorrow (a phone clock put right, a flight west) shut Training and Food: they open.
- A deleted profile's weight and health answers stayed on the phone: gone. A new profile, or everything deleted, starts with the welcome, and no page is left on another profile's day.
- The minutes from the last set to Finish are in the history too. Imported plans keep their week when the clocks change.
- A food typed in with no weight is changed by its calories; asked for grams, it changed only the words. Three messages named foods in English in Arabic.

# BUNYAN 5.47 — the training check-up: safety first — 31 December 2026

Owner: "Do a full check up … coach algorithm for training and food works well … use all the models to consult." Eight checkers (Opus, Sonnet, Haiku) went through the running app; about 16,000 plans and 16 to 20 simulated weeks for training alone. Each fault below was reproduced, then held by `engine/test/safer.test.js`.
- **Effort**: a block's 3, 2, 1 reps left went under what a heart question, a pregnancy, a birth, the pelvic floor or being new from 60 allows. Never less now (`conditions.js` leastLeft), in the workout and in the words. The coach no longer offers longer sessions or more days to someone whose heart question is not cleared.
- **Weight**: after pain, or two weeks away, a new rep range could suggest more than last time (60 to 77.5 kg). Never more now. A lighter week was cut twice and then became the starting point: the next weight comes from the last session that was not a lighter one (`light` on a workout; planned ones had it). Past 12 reps the estimate is read as 12 instead of as nothing (the cap stays at 12). Every step is one the equipment has (47.5 went to 52.25). An assisted pull-up machine goes down in help, not up.
- **Tiredness**: more reps at the same weight, as the plan asks, was read as fatigue and offered a lighter week. Effort is compared at the same reps.
- **Kept away**: step-ups for a knee, by every spelling; windmills and glute-ham raises in pregnancy and after a birth; glute-ham raises with thin bones; the high pull for a shoulder. From 65 no goal brings jumps or intervals.
- **The plan**: a plank is 20 to 40 seconds, not 8 to 12 (plans already saved are put right); push-ups keep their reps in the heavy phases; a day keeps two lifts while another can give one up.
- **Missed days**: a workout done on another day of the week is done; a day taken off by hand is not offered as a free one.
- A backup with a hole in it (an empty exercise) opens without it, where Training stayed shut.
- Judgement calls of ours, not a rule of the book: the age of 65, 20 to 40 seconds, a rep being worth a point of effort. No trainer or doctor has checked them.

# BUNYAN 5.46 — famous names, and a heads-up that can be put away — 31 December 2026

Owner, of Potato Stew in Tomato: "ديه اللي هي صينية بطاطس؟ … make sure the food has their famous names so we can easily find them."
- **In English, a dish of Egypt or its neighbours shows its famous Arabic name** beside its English one: in the search's rows and on its own page (`nutrition.js` homeName: the first Arabic alias). 721 foods gone through: the best-known name first, about 2,000 more words that find them, 21 English names that misled put right ("Oven Potatoes with Meat" is Potato Tray with Meat), words that belonged to another food taken off. In Arabic the same names, in standard Arabic. A test: every famous name brings its own dish first.
- **37 home dishes that were missing** (potato tray without meat, black-eyed peas, courgette, peas, beans, spinach and taro with meat, molokhia with rabbit …) are worked out in `tools/dishes.txt` and wait for their photos. Rabbit, liver and sausage are marked as meat.

Owner, of "Coach noticed": "If this is just a notification that needs no action, why can't I dismiss it?"
- **×** on it, on Food and behind the bell: it goes from both, with Undo, and stays away a week unless the week turns out another way (`S.weekHide`). A heads-up behind the bell no longer has an arrow: it led to Food, which said the same. What there is something to do about keeps its arrow.

- The first launch was 1 KB over its limit: the long notes that opened eleven files and the stylesheet are in `docs/ENGINE-NOTES.md` and `docs/STYLE-NOTES.md`, and seven styles nothing used are gone. 24 KB less to fetch.

# BUNYAN 5.45 — Training's first screen ends above the dock — 31 December 2026

Owner: "This part doesn't disappear under the dock like the similar part in the Food page."
- What would land behind the dock on Training is unseen until the page moves, then fades in, as on Food. Food's first screen is made to fit, so it knows what is under; Training's holds what it holds, so it is found by where it is (`view.js` underDock), at each drawing and when the screen turns. On a taller phone the four shortcuts fit and show.
- The coach's missed-day card was a box in a box (page and bell), and began its second sentence "tomorrow is free".

# BUNYAN 5.44 — a sheet keeps its looks while it closes — 30 December 2026

Owner, of Change workout and Cardio & Sports: "When I click X the layout changes while the page is closing … it gives a bad impression as if it's an inconsistent app."
- **Cause.** To slide away, a sheet is moved out of `#sheet`; every rule written for `#sheet …` stopped at that moment, and what was under it (older looks) showed on the way down. Of 101 sheets opened and compared, 8 changed: Change workout, Log a past workout, Add another session, Cardio & Sports, readiness, Add food, the plan's schedule and the text box.
- **Fix, for all.** It leaves in a place of its own, `#sheetgone`, and the style sheet writes `:is(#sheet,#sheetgone)` wherever it wrote `#sheet`. **Always write both.** Fades inside it no longer play again on the way out.
- Compared again: 0 of 101 (a text box still loses its focus ring, as it should). The coach's panel and the food pages that slide away keep theirs. A test holds ten sheets to it.

# BUNYAN 5.43 — Mode on one line — 30 December 2026

Owner, of the Mode row: "Same line it should be." It was, in the test browser; an iPhone's letters are wider and the three choices went under the name. The control closes up to its words before it does that now, Language's too, and goes under only with large text on a small phone. Tested with letters 14% wider, 360 to 393 px, both languages.

# BUNYAN 5.42 — pictures that lean sideways out — 30 December 2026

Owner, of three of 5.41's pictures: "Those didn't pass for sure?" They should not have. The checks went joint by joint and missed the whole body: in the Snatch-Grip Romanian Deadlift he leans along the bar, not over it; in the Bodyweight Good Morning the hips and knees face us while the back leans to the side.
- One right frame until they are made again: both of those, Wall Handstand Hold (marked by the owner; the kick-up is back), and **Smith Machine Good Morning**, which had the same fault and was found by looking at 99 bending, squatting, lunging and rowing exercises again. Bodyweight Good Morning shows Prisoner Squat's standing start, which is the same position.
- The whole body is looked at first now: hips, knees, feet and lean go one way, and across the bar. Then the joints.

# BUNYAN 5.41 — five exercise photos made right — 30 December 2026

Owner: "Add what is correct." Bodyweight Good Morning and Snatch-Grip Romanian Deadlift (neck in line), Kettlebell Gorilla Row (the bell to the hip), Wall Handstand Hold (head and hands) and Crab Walk (hands, and a step). Each was looked at enlarged, joint by joint, by three checkers, none of whom found a fault, and shown to the owner first. The first three show both ends of the movement again.
- Still on one right frame: High Foot, Wide Stance and Vertical Leg Press, Single-Arm Machine Chest Press, Single-Leg Calf Press, Inverted Row, Dumbbell Flyes, Kettlebell Swing, Kettlebell Front Rack Carry, Leg Extensions, Fire Hydrant, Dynamic Back Stretch, Straight-Arm Pulldown.
- Still to be made again: Band Face Pull, Dumbbell Seal Row, Neck Machine, Shoulder Stretch, Stir the Pot, Shoulder Pass-Through, Spiderman Push-Up.

# BUNYAN 5.40 — Mode: Light, Dark, System — 30 December 2026

Owner, of "Light or dark like my phone" and "Dark mode", two switches for one thing: "Wrong wording … a button that has three options Dark, Light, System". One row now, **Mode**, with those three; System goes with the phone. The coach's answer says so. Arabic: الوضع, فاتح / داكن / النظام.

**Look** (owner: "design this better"): Bunyan's page drawn small in each colour (ring, three figures, button, dock), two across the whole width, and one mark under the one in use; the three icons the same way, without boxes. "BUNYAN Blue" is Blue. A control beside a row's name goes under it where larger text leaves no room (Language was cut off).

# BUNYAN 5.39 — more wrong positions out — 30 December 2026

Owner: "Fix the other photos please, I need nothing wrong."
- One right frame until they are made again: Kettlebell Gorilla Row (the elbow went out), Leg Extensions (the roller beside the ankle), and two of 5.36's, Bodyweight Good Morning and Snatch-Grip Romanian Deadlift (the head lifted while the back leans).
- **Cable Seated Lateral Raise**: the picture was right and our words were not. It is done leaning forward between two low pulleys, both arms at once; the set-up and the steps say so now.
- Photos are looked at joint by joint, enlarged (head, hands, knees, feet), before they are approved, and the owner sees new ones before they go in.

# BUNYAN 5.38 — Trainee and Trainer in Profile, in the bar for who wants it — 30 December 2026

Owner: "getting back from this page makes this Trainee word and its surrounding bounce … what if I need to remove a trainee, if I had none would that remove the trainee from the dock? … I just want the flexibility from the settings to add the button to the dock or not … the default for both should be in the profile as usual."
- **Back from a trainee nothing moves.** All the trainer's pages were one page to `render.js`, so the title, the +, the heading and the cards travelled from one page's places to the other's for 0.4 s. Each is a page now (`teamAt`); a person's tabs are still places on one.
- **Trainee is the last row on Profile**, with nobody in it too; Personal trainer is there as well. **Settings, App: Trainee (or Trainer) in the bottom bar** puts it in the dock too; off for everyone until asked for (`role.js` teamInDock, `S.prefs.teamdock`). The dot for something new is on whichever button leads there.
- **Remove a trainee** is at the end of their Overview, in red (it was at the foot of Answers), and goes back to the list. The last one gone, a trainer is still a trainer.
- "Light or dark like my phone" had no icon.
- The coach's answers say so. Tested in both languages; not tried on a real phone.

# BUNYAN 5.37 — four wrong positions out — 30 December 2026

Kettlebell Swing (the bell hung below the knees), Fire Hydrant (the leg went straight back), Dynamic Back Stretch (arms behind) and Straight-Arm Pulldown (the cable clipped to the end of the bar) show their one right frame until they are made again, as nine others have since 5.30.

# BUNYAN 5.36 — 11 more exercises, the leg press right — 30 December 2026

- With their photos: Archer, Chest-to-Bar, Commando and L-Sit Pull-Up, Tuck L-Sit, Spiderman Push-Up, Box Pistol Squat, Bodyweight Good Morning, Marching Glute Bridge, Reverse Snow Angel, Snatch-Grip Romanian Deadlift. Steps in both languages, and the other names people type.
- **Leg Press, Single-Leg Leg Press and Step Down** show both ends of the movement again: since 5.30 they showed the one safe frame. The knees stay bent at the top.
- **No weights and no bar**: Reverse Snow Angel is a back exercise, so the builder thought there was something to pull on and made a "Pull" day of two exercises. Raises from the floor are counted as the floor they are (`build.js`), and shared out over the week. Two bags to fill now give a week with 8 sets of rows, where it had 3. Its test counts sets that pull a weight.
- **The first start stays within its size**: the movement a muscle is usually trained with is no longer written for every exercise (`exercises.js` USUAL), 8 KB less, room for those still waiting.
- Still on one safe frame until remade: High Foot, Wide Stance and Vertical Leg Press, Single-Arm Machine Chest Press, Single-Leg Calf Press.

# BUNYAN 5.35 — a trainee's training and food, for who trains them — 30 December 2026

Owner, of the trainee's Plan tab and what it opened: "This page looks like AI forms, no really options to do anything useful, even the button edit exercises and meals and its subpages doesn't look tailored and customized to be useful for a trainer."
- **Four tabs**: Overview, Training, Food, Answers (`js/ui/trainerplan.js`). The tabs are pages in the same place: nothing glides or grows on a switch (owner: "makes the content bounce"; `steady.js`).
- **Training**: their week, and their workouts with a photo and when each was last done. A workout: its weekdays, and in every exercise what was lifted last, against the time before, and whether it hurt. An exercise: its last three times, sets, reps, rest, one in its place that fits what hurts and what they have, moved, taken out. Workouts and exercises are added there too.
- **Food**: what they eat a day against the target, the targets with less and more beside them, the meals with what they come to. A meal's foods: another amount, another food of about the same calories, one added; what they leave out is said.
- **Nothing is another profile's page any more**, so the trainer's own plan is never near it. What is changed and not sent is kept with the person (`S.people[].dr`), and one bar sends all of it.
- **What changed is said one by one** (`js/engine/plandiff.js`): before it is sent, and on the trainee's phone, in place of "Program: X → X".
- The workspace stays for a plan prepared before someone joins and for another program altogether (Change program, Build another one).
- **Light or dark like my phone** in Settings (owner: "why doesn't the app follow my phone mode from the beginning?"): a profile that had once been given a mode by hand had no way back.
- Tested in both languages, `tests/live-e2e.mjs` too. Not tried on a real phone; no trainer has used it yet.

# BUNYAN 5.34 — the trainee's side, designed — 30 December 2026

Owner: "you understand that we still didn't design the trainee POV?" and of the page there was: "what a miss, clearly not an app … keep what should be kept, add what should be added, remove any unnecessary options, smart, simple, cool, very familiar".
- **Trainer** is a tab in the dock for someone who has one (`role.js` trainedBy), as Trainee is for a trainer, with a dot when something there is new. Its row leaves Profile then.
- **Their page** (`js/ui/team.js` vMine) is a person: the name, the ring of the last seven days round it with its figures, as Food's and Profile's ("to match the whole spirit of the app"), round buttons (Send my week, Workouts, Meals), what they changed with Undo, what they last said. Before the first look at the plan it says where things stand, with one thing to do: Send my answers. Who guides the plan, what is shared, notifications and stopping are behind ⋯.
- **The invitation** is four short lines in place of three paragraphs.
- **Their name on the plan**: a plan called "Built for you" is "With Sara". With no meal plan, the page says who makes it and offers Ask Sara for one, with the day's goal, not four empty meals.
- **The app's coach is quiet while a trainer guides** (owner: "the coach chat should be turned off as well as the other coach features that contradict with the trainer job"): the round button beside the dock writes to the trainer, with a dot when they wrote; no Ask the coach in a workout or in food, no suggestion to swap a day, no Coach in Settings, nothing about itself in Notifications. Safety is still said, and Bunyan's coach comes back whole when chosen as the guide.
- **The bell**: what a trainer did or said is there and no longer on Training as well (owner: "should not this be at the notifications bell?"); its page is **Notifications**, not Coach.
- **A trainee's workspace went dark by itself** (owner, 30 Dec): a new profile follows the phone, so it did when the app came back from the photo picker. It now looks as the trainer's does (`studio.js` lookOf, autoLook).
- **A photo for an exercise did nothing**: exercises people make were kept in one library for every profile on the phone, so one could be shown that the open profile does not have, and its photo was dropped without a word. Each profile has its own now (`exercises.js` syncMine on a switch); a workspace has the trainee's and the trainer's, and a photo taken there comes back to the trainer's.
- Tested in both languages, `tests/live-e2e.mjs` too. Not tried on a real phone.

# BUNYAN 5.33 — the list view said plainly; the welcome only once — 30 December 2026

Owner, of the list view: "The superset in the list view could be designed better so we can understand they are supersets … this i should show this next page … First time on this: it's obvious and unnecessary … animate and move smoothly and accurately with no bouncing at all."
- **A superset** is one frame round its rows, named once ("back to back, then rest"), with a link between the pictures.
- **ⓘ opens the exercise's page.** A folded row is one thing to tap, picture and all.
- **"First time on this one" is gone**, in both views. Someone new to weights is still told how heavy to pick. Before the first set the open row says today's suggestion in a few words, from the same `recommend`; a pain flag or the plan's own notes are one line that opens the rest.
- The row opens and closes quicker (240 to 380 ms) and the tick no longer springs past its size. How hard a set was is asked inside the card (it lay over the row under it).
- A "Next" button at the foot of the card was tried and taken out: "it's a list view, they already see what's next".
- **The welcome** (owner: "shouldn't be asked every time I take the assessment when I am already logged in"): I want to train, I am a trainer, and one line for an invitation, a plan or a backup. The assessment taken again starts at the first question about the person; back leaves it.

# BUNYAN 5.32 — trainer and trainee — 30 December 2026

Owner: "the app should have two options, to be a trainer, be a trainee. If you are a trainer you could still use the app normally, but still have that extra part … the trainer will have two things: a coach normally, that we have in the app, and a trainer assistant … The trainee could use the app with either the app coach, or the trainer guide … the options that contradict with the trainer job should be automatically turned off".
- **Trainer** (`js/engine/role.js`, `S.prefs.trainer`): "I am a trainer" on the welcome, in Profile and in Settings. The whole app stays; the dock gains Trainee. Someone who already followed people is one.
- **The trainer's assistant** (`js/ui/trainer.js`): the round button on the trainees' pages. Who needs me, who trained, who is not logging, whose weight moves; for one person the week in figures, what to change, and a message for the week put in the chat. Worked out from what is shared, on the phone.
- **The assessment is the trainee's to answer** (owner: "the trainer should not fill the info for the trainee"): adding someone leads to sending it; the page says where it stands; when it is in, the bell and a notification say so and the answers are shown with the plan made of them. Never what was said of health. A plan may still be prepared before.
- **The trainee's page for a trainer** in three parts: Overview (one line for each thing worth a look, the week, the weight), Plan (training and food apart), Assessment.
- **A chat** (`js/ui/teamtalk.js`; owner: "this could be an actual chat"), the same on both phones, with read marks. By itself once there is a server; until then each message goes on WhatsApp and is kept in the chat.
- **Who guides the plan** (Personal trainer): the trainer, or Bunyan's coach. With a trainer, what changes the plan is not offered (`role.js` LOCK, `index.html` body.led), a tap or a word to the coach that asks for it all the same says whose plan it is, and the app's coach keeps to safety. With Bunyan's coach, the trainer's changes wait for a yes.
- Tests that depended on the hour or the week's day are mended: the bell, weeks kept.
- Tested: `tests/live-e2e.mjs` in both languages, new browser tests. Not tried on a real phone; no trainer has used it yet.

# BUNYAN 5.31 — Personal trainer and Trainee — 30 December 2026

Owner: "Going forward it will be named personal trainer and the first tab will be named the same, the bottom tab will be named Trainee … instead of people I help". "Share with a coach" and "My coach" are **Personal trainer** (المدرب الشخصي); "People I help" is **Trainee** (المتدربون). The person is "your trainer" in every message, notification and answer. "Coach" alone is now only the app's own.

# BUNYAN 5.30 — a coach changes or suggests; exercise photos made safe — 30 December 2026

Owner: "if I am amending it should be changed directly, or if I am suggesting this is up to the trainee to accept or not".
- **Change it / Suggest it** on the coach's sheets and builder. A change goes into the trainee's plan by itself, never in the middle of a workout; the bell and My coach say what changed, with Undo; the coach sees that it is in, or undone. A suggestion waits for yes or no, as before. What is not safe for that person is refused either way, and the coach is told why. Someone who shared before this release accepts the first change themselves, with the reason.
- **What was missing between the two profiles**: the app's own coach leaves the plan to a human coach and keeps to safety; the coach sees sore spots and what hurt in a workout; the trainee can write to the coach; the coach is told what the trainee changes themselves (an Undo is not taken for one).
- An open app looks for news every 20 seconds, not every minute.
- **Undo set and Remove this set are red**, and a set's circle fills and empties smoothly in place, without growing past its size.

- **Review by a second model, mended before it went out**: a changed program with exercises the person's sore spots or health rule out is not put in unasked, it waits for a yes and says why; an old message never goes over a newer change; two changes are one card, and Undo goes back past both; a program the trainee has edited or trained with stays in their list after Undo; a suggestion is overtaken only by what really went in; "your calorie target is too low" and too little sleep are still said when a human coach leads.

Owner: "have a look on all the exercise pictures … this is a safety issue for the trainee". All 324 pairs were looked at twice.
- 24 go back to ChatGPT (PR #352): eleven that could teach something harmful (locked knees on the leg presses, a knee falling inward on the Step Down), the rest showing another movement or a small fault.
- Until a remake comes, twelve of them show their correct frame alone: Leg Press, High Foot, Wide Stance, Single-Leg and Vertical Leg Press, Single-Leg Calf Press, Single-Arm Machine Chest Press, Step Down, Inverted Row, Dumbbell Flyes, Wall Handstand Hold, Kettlebell Front Rack Carry. Start and finish were swapped in three and are put right: Band Good Morning, Cable Crossover, Weighted Push-Up.
- Tested: `tests/live-e2e.mjs` in both languages. Not tried on a real phone; no trainer has checked the pictures.

# BUNYAN 5.29 — following along, built and waiting for its server — 29 December 2026

Owner: "super easy and effective so I can track my trainee live"; "I don't want my data to be used or taken"; "Design them and make them ready until I host this on a server". All of it is hidden until `js/data/cloud.js` has an address.
- **One link, once** (`js/engine/room.js`): …/#j= and 22 letters. The key of the pair is in the invitation, locked with what stands after the #, which a browser never sends. The first phone to open it has it and it is gone from the server; two weeks at most. On an iPhone, Safari and the app on the home screen keep separate logs, so there the page says to open it in the app first.
- **Live** (`js/ui/live.js`): what the coach may see goes a second or two after it changes; what is trained now goes set by set. The coach's pages look every four seconds while open, once a minute otherwise. "Training now" leads the list of people. Stopped by either, the server is emptied at once and the other told.
- **A suggestion** is on the phone by itself, waits as before until it is answered, and the answer goes back by itself. Without a connection it waits and goes later. An update that comes while the coach is changing the plan moves only what was not touched.
- **A coach sees it all**, with nothing to switch (owner: "I should automatically see all that so I can better help"): one line says what, before the yes and on the page, and "Stop sharing" stays. Someone who had chosen less keeps it until they say otherwise.
- **Notifications**, asked for with a switch: a suggestion, a message; for a coach, an answer, an accepted invitation, someone who needs them, someone who stopped sharing (also in the bell). Not each set. General words only: no name and no figure on a lock screen, nor through the phone makers' services.
- **The server** (`server/worker.js`, `push.js`) holds locked notes, times and sizes. It runs on Cloudflare or on any machine (`server/host.mjs`, Node 22+, one command, the app with it).
- With it goes the automatic backup (5.16), built before and waiting for the same address.
- **Security review by a second model, all of it mended**: a stop made without a connection, or by deleting a profile or everything, is remembered on the phone until the server is emptied; a suggestion sent while another is on its way is not lost; an invitation not opened yet is called back; carbs and fat are judged against the day; no retry every second; an old note is not "training now"; one address cannot ask for places without end.
- Tested: `tests/server.mjs`, `tests/live-e2e.mjs` (two phones and the real server, both languages), `tests/backup-e2e.mjs`. Not tested on a real iPhone or Android, nor a real notification delivered: that needs the server on the internet.

# BUNYAN 5.28 — 21 more exercises — 29 December 2026

With their photos (from #1099 to #1123): seven with kettlebells (clean and press, gorilla row, goblet reverse lunge, front rack carry, bottoms-up press among them), Safety Bar Squat, Cable Squat, Cable Reverse Lunge, Dumbbell Clean and Press, Dumbbell Lateral Lunge, Single-Arm Machine Chest Press, Single-Leg Calf Press, Smith Machine Good Morning, Barbell Pullover and Press, Hise Shrug, Wide-Grip Barbell Shrug, Farmer's Hold, Hand Gripper, Indian Club Swing, Deep Squat Hold and Seated Wrist Flexor Stretch. Steps in both languages, and the other names people type.

# BUNYAN 5.27 — a coach builds the whole plan — 29 December 2026

Owner: "the coach can actually build the whole training and food plan for their trainee … full access to the exercises and food library … build their trainee's profile, add the email and invite them … super organized in case the coach has a lot of trainees".
- **A workspace for each person** (`js/ui/studio.js`): a profile of its own on the coach's phone (PROFILES `work:{by,pid}`), never listed with the profiles, in which the app's own pages work on that person's plan: My program, templates, every exercise, the meal plan, every food, the targets, the assessment. So the coach has all the app has, and there is one builder to keep, not two. Its root page takes the place of Training, Food and Profile; every page inside carries whose plan it is; nothing in it can be trained or logged.
- **Three ways to begin**: answer the questions for them and Bunyan drafts it; choose or build; copy a program or a meal plan of one's own, or another person's.
- **The invitation** (`engine/team.js` packInvite, cleanInvite): by WhatsApp, email or copied, the plan in it. In a new app, "I was invited by a coach" on the welcome reads it. What the coach answered is not asked again, except who they are, their health, sore spots and what they do not eat: those are theirs to say, the coach's own answer about health is never sent, and the plan is judged by them before it can be accepted.
- **What is sent is what differs** from their plan as last seen. Work not sent yet is never overwritten by an update of theirs.
- **Many people**: Needs you, Setting up and groups as filters, a search past seven, closer rows past four. An answer is shown for a week. Someone who began this week is not said to have logged no food.
- Sent by message until there is a server: the short link and live following come with it.
- **Found in review and mended before it went out**: a plan counts as sent only once it was really sent; an update of theirs never takes the place of unsent work; a copied program leaves its notes and weights behind; sore spots are not in the invitation; "Delete everything" takes the workspaces; a wrong tap on the invitation has a way back.
- **The workout's ⋯ is one short list** (owner: "enhance and simplify this page"; of a first try in tiles: "too much … use simple words"; then "u never remove anything … see if there is an unnecessary option on this page and remove it"): the exercise, the time and the sets done of all in one line, then Replace, Skip, Rest, It hurts, List view (a switch), Ask coach, and Finish. Removed: the warm-up again (it is before the first exercise), the timer with its stopwatch (js/ui/timer.js and the swiped pane it alone used; rests and holds have their own), Busy? (it is on the exercise's page, and Replace does it in the list), the exercise list (the bars at the top open it). Moved: the note, to the finish page. Shown only when of use: Remove, where there is nothing to skip to; Ask coach, when the coach is on.
- **The bell has what the coach says today too** (owner: "not getting any message from the coach to the bell page"). It only held what wants a decision, so with none waiting it was empty while Food said "needs more protein". Now those words are under Today on the coach's page, and the bell has a dot, no number, until they are seen (`dayNotes`, `S.bellSeen`).
- **Food's circle fills with the calories eaten**: it was the plate's plain rim and read as 0% at 1,477 of 1,970. A suggested tuna says "1 can".

# BUNYAN 5.26 — a coach's pages, from the coach's side — 29 December 2026

Owner, of the pages of 4.81: "These pages could be better", "this process needs to be super easy and effective … easy to understand where they're at and amend if needed"; then, of a mock-up on two phones, "Yes build the coach pages with the notifications".
- **People I help** answers "who needs me": those first, the most serious on top, one line why and one button to mend it; the rest under Doing well. An invitation to send.
- **A person's page**: how it goes in one line; what is worth a look, each with its button; the last seven days as a strip, a tap opening that day's workout and food; the weight in words over its line. A missed day is only said where the program names its weekdays and was already theirs.
- **Ways to mend** (`engine/team.js` fixesOf): losing too fast: calories up to what brings it to about 0.7% a week (7,700 kcal a kilo, as the coach counts), at most 500; protein low: yogurt added to their own breakfast, or a target halfway; over: words or 1,000 steps, never less food by itself; eating very little: asked first, no figure. The words that go with it are written in their language, to be edited. Their phone still judges every change.
- **Their plan** is changed where it stands, a line at a time (the page Adjust is gone); several go in one message.
- **What a coach suggests is kept** until it is answered (`S.helpers[].wait`): before, leaving the page lost it. It is in the bell, at the top of Training and on My coach. The answer goes back with the next update (`ans`), so the coach reads Accepted, Accepted in part or Not accepted.
- **The messages** say the week, or the coach's words, first; the code is under them. It cannot be shorter without a server: the whole log is in it. Live following and the short link come with the server.
- **Reviewed by a second model, and mended before release**: words sent after a suggestion no longer take its place (both wait as one, and the coach reads one answer for both); a wait never hides a new or a serious warning; a meal plan is "accepted" only when they say so; ticks belong to one coach; an older message pasted again does not reopen; a meal plan made before they changed their meals says so; asking about protein names no food they may be allergic to.

# BUNYAN 5.25 — a set logged by mistake, and a page half drawn — 29 December 2026

Owner, in the middle of a workout: "I logged a set by mistake, now can't remove it … then the app glitched and showed half drawings".
- **A set's own page**: the tick is still the way back (an undo button beside the circles was made and left: "no need for that button, the user can click on the set itself … just enhance these pages"). Its numbers are as large as the workout's, with − and +; last time in one line; one button. Undo set for one done: "Undo" and "Delete" side by side did the same thing. Remove this set for one still to do, whose numbers can be set there ahead of time.
- **No best for fewer reps**: 12 push-ups read "New best estimated max" after 20 last time, since the formula stops at 12 and the body weighed more. Fewer reps than were done at that weight or heavier is no longer a best.
- **Half drawn**: on the iPhone, after a sheet over the workout closed, a band of the page from the sheet's top edge down was left blank: numbers and picture cut. Not reproduced in Chromium; the band in the owner's pictures (426 to 511 of 852) begins where that sheet's top stands. The page is drawn afresh once the sheet has gone (`render.js` redraw). To be confirmed on the owner's phone.

# BUNYAN 5.24 — folds inside sheets move too — 29 December 2026

Owner, of a food's "Hide nutrition facts": "this makes the same bouncing issue we faced before in different tabs. Make sure we don't face this anywhere else". The check of 5.23 had looked at pages and not at sheets.
- **One way for every sheet** (`steady.js` foldFrom, foldInto): a control that says it opens something (`aria-expanded`) inside a sheet needs nothing more. The height goes from one to the other, what left fades as it closes, what stays travels, and the scroll with them. Nutrition facts fell 236 px in one frame; no step is over 23 now.
- **Closing at the very end**: the way back (`motion.js` travel) shortened the page while it moved, so in some places the scroll was pulled up by half in one frame. The length is kept until it is done.
- **Equipment groups** (1,126 px in one frame) fold; a fold with a box of its own is no longer moved a second time by the page's settling. On Android the browser's own scroll keeping added to it: off in sheets.
- **"Show all" foods** in the assessment opened with the page at the list's end; it opens where the button stood.
- A test opens and closes them all, both languages, frame by frame.

# BUNYAN 5.23 — Food moves with what is eaten — 29 December 2026

Owner, of a plate of dishes tried as a mock-up, with a picture of today's Food page: "I still love this design more cause it's simple, I just need to enhance its dynamic, and the numbers that looked bad". The page stays as it was; the mock-up is not built.
- **The numbers** take turns in the middle of a larger plate: calories, protein, carbs, fat, by a tap or a swipe, four dots saying which; round it an arc for each macro fills as it is eaten, and a tap on one shows it. Tried and left: a row of what is left ("I hate the way these numbers look"), a number in each corner ("busy page"), tabs in place of the meals' own pages ("this bar is the best, and its subpages"). No fork and knife (he circled both). Each meal gives its grams of the macro on show, and a thin line on its arc is what is still planned. Day details are in a meal's three dots.
- **One rule** ("easy to understand … a clear rule"), on both pages: the big number is what is left and goes down as food is eaten; the small line is what was eaten; red is only for what was really eaten past the plan. A test works every number out again from the foods, over sixty random days.
- **A meal's page** has the same circle in place of its card of eight numbers. A food added beside the plan used to turn "Planned 748" into "Whole meal 894" ("it glitches"): now the number and the circle stay as they were. The plan's own meals have it too.
- **A meal eaten**: back on Food its dishes turn in on the plate and go into it, one after another, then the arcs and the numbers go on from what they last showed (`plate.js` fly, plateLive), one way, no overshoot. Nothing changed, nothing moves.
- **Each meal's rim** fills as it is eaten; part eaten, it says how much is left. Past the calories the plate's rim is red for the extra, as before.
- No water written down reads 0 (a test picture said "NaN").
- Folding parts (owner: "need no bouncing at all"): all 11 on Food, Coach, Training and Profile measured frame by frame, opening and closing: none goes back on itself, none jumps.
- The guide pointed at a card that is gone; it now shows the macros. FAQ `app-food` says the taps.

# BUNYAN 5.22 — 14 more exercises — 29 December 2026

With their photos (#1083 to #1096): Pallof Hold, Torso Rotation Machine, Bear Crawl, Crab Walk, Squat Thrust, Step Jack, March in Place, Seated March, Shadow Boxing, Dumbbell Snatch, Man Maker, Devil's Press, Wall Ball and Tandem Stance. In the library, a swap or a search, by their other names too; the plans people are given do not change. Thread the Needle and Hip Switch 90/90 wait for new photos (owner: "more human movement", and not a posed look).

# BUNYAN 5.21 — an exercise is found however it is typed — 29 December 2026

Owner: "sometimes I search and I don't find the exercise, because the name is different … make the search engine smarter, see how whatever famous search engine operates and replicate that".
- **The search** (`engine/exsearch.js`, asked through `ui/exfind.js`) works as those do: the words are cleaned and joined ("legpress", "push ups"), short forms opened (db, rdl, ohp), each looked for in every name an exercise has, in English, Arabic and Arabic in Latin letters, by plural, synonym, beginning, and a letter or two wrong. A muscle, a part of one or a gear is read as that ("upper chest", "back cable", "رجل خلفي جهاز"). The best first: how much of a name was said, then how well known the exercise is, then what is this person's. A word nothing answers is let go, and the heading says "Closest matches".
- **Names** (`data/exalso.js`): 1,252 for 523 exercises, from 318 for 138: other apps', CrossFit, yoga, physiotherapy, gym Arabic. Two models wrote them; about 80 that were another exercise's, or wrong, were left out.
- **Measured** on 748 searches written by three other models from the names alone: the last 160 were written after it was built. The old search had the right exercise first on 61 of those 160 and nothing at all for 91; the new one 130 of 160 before it was corrected on them, and 3 with nothing. The ones it answers are a test (`tests/exercise-search.json`).
- **On the screen**: results take the filters' place while a name is typed (with the keyboard up none could be seen). Behind a filter, "Show them". When adding with little gear, what needs more is listed under "Needs gear you don't have" (it looked as if it did not exist). Chat, "never suggest" and the sheet ask the same search.
- **Air Bike** had the photo and steps of a bicycle crunch and was logged as a cardio machine. Now Bicycle Crunch is an exercise of its own with that photo, and Air Bike is the machine. What was logged as Air Bike stays cardio.
- The Arabic whole names (9 KB over the wire) are no longer fetched at an English start: the search and Arabic bring them.
- 29 Arabic names that two or three exercises shared now say what sets them apart.

# BUNYAN 5.20 — a meal's card with two sides — 29 December 2026

Owner, with a picture of 729 kcal and one yogurt eaten: "this card could be dynamic … at first it shows the planned meal macros and if I add any food it shows the updated macros … show that the planned is exceeding … when I tap on it, flip to show the current logged macros".
- **Front**: "Planned", then "Whole meal" once something is eaten or added. Past the plan, how far is said in red under the calories, and the bars of calories, carbs and fat end in red. Protein past the plan is not marked: more of it is no fault.
- **Back**, with a tap: "Eaten so far", its bars the share of the whole meal. All eaten, there is one side. The card turns in place (a class, no drawing) and stays turned as foods are ticked.
- On each side the number and what is over are of the same thing (his note of 28 Dec: 1,804 with "476 over" on 1,140 eaten of 664). A meal eaten in the plan's place shows only what was eaten.
- The coach's answer on logging food says so (faq `app-food`).
- Two tests failed now and then on a busy machine: they did not wait for the Arabic words, a file of its own.

# BUNYAN 5.19 — 15 more exercises — 29 December 2026

With their photos (#1066 to #1082, but #1077 and #1078, made again at the end): Frog Pump, Banded Clamshell, Standing Banded Hip Abduction, Glute Bridge Walkout, 45-Degree Glute Hyperextension, Seated Dumbbell Calf Raise, Hanging Oblique Knee Raise, Dragon Flag, Plank Up-Down, Bear Plank, Reverse Plank, Stir the Pot, Hanging and Lying Windshield Wiper, Roman Chair Sit-Up. In the library, a swap or a search; the plans people are given do not change (`build.js` ODD).

# BUNYAN 5.18 — a card closes smoothly at the end of a page; 4 more exercises — 29 December 2026

Owner, with pictures of Body: "if it's open and I am scrolled down and tap on it to collapse, it animates very bad … many collapsible cards in the app".
- **Why**: measuring the closed card shortened the page for a moment, and the browser pulled the scroll to the new end at once: 460 px in one frame, then the card closed.
- **Now** (`motion.js` travel, used by every `<details>` and every fold with a button, on a page or in a sheet): the page is put where it will end from the first frame and everything in it travels there from where it was seen, by a margin, on the same curve as the card. No frame moves more than 36 px of the 460. A second tap on the way opens it from there. "Common mistakes" on an exercise folds so too (it was a redraw).
- A card whose last part has a margin slipped by that margin as it began and ended (16 px on muscle coverage): `tallOf`.
- **Body**: "4 of 4 weigh-ins: the answer comes once there are four" was shown to someone with four weigh-ins inside ten days. It now names the day: "Weigh in on Jan 2 or later and your trend shows".
- **Exercises**, with their photos: Terminal Knee Extension, Quad Set, B-Stance Hip Thrust, Banded Hip Thrust.

# BUNYAN 5.17 — the main button clear of the dock on every phone; 7 more exercises — 29 December 2026

Owner, with a picture of a meal of five foods: "I ate this" was half under the dock; "you promised to fix, but it is still there", and "it should be flexible, people have phones of different sizes".
- **Why it came back**: the page had been made to fit by its sizes, for three foods, and its test drew a phone with no clock and no home bar (59 and 34 px on his iPhone). With five foods it was 4 px under, with six 64.
- **Now it does not depend on fitting**: the button of a meal, of the Food page and of Body stops just above the dock (`position:sticky`) and the page goes on behind it. Five foods or more also stand in closer rows (`.fs-many`).
- **Train**: on a short screen the day's photo gives up height, so Start and the two buttons under it are clear. It was up to 77 px under on the smallest phones.
- A test does it on eight phones with their margins, meals of three to six foods, both languages, the largest text (144 pages).
- **The same picture**: with something eaten beside the plan, the button says "I ate the rest too", and the plate's rim fills to the same share as the bar (it was a quarter against a fifth). His numbers were right: 310 + 98 + 157 + 18 + 146 = 729.
- **Exercises**, with their photos: Step-Down, Shrimp Squat, Reverse Nordic Curl, Prisoner Squat, Landmine Squat, Paused Squat, Heels-Elevated Barbell Squat.

# BUNYAN 5.16 — larger text, a shorter Body page, 11 more exercises — 29 December 2026

Owner: "Design. Do ur suggestion".
- **Text size** (Settings, Look: Normal, Large, Larger; `S.prefs.text`). One number, `--tx`, multiplies every size of 20px and under and its line height, so headings and figures stay and the text people read grows by 14% or 28%. Set on `<html data-text>` by index.html's first script (`localStorage bunyan:text`) before anything is painted, and by `theme.js` applyText. Narrow tiles keep their size. A test opens the main pages at the largest in both languages and finds nothing cut.
- **Body page**: Measurements, Body composition and Progress photos are one line each with their latest value, open in their place (`progress.js` fold) and stay open through a drawing (`V.pgo`). About two and a half screens before, one and a half now.
- The coach answers "how do I make the text bigger" (faq `app-textsize`).
- **Exercises**, with their photos: Dumbbell Hang High Pull, Waiter Curl, Barbell Curl 21s, Cross-Body Cable Triceps Extension, Suitcase, Overhead and Goblet Carry, Seated Incline Cable Curl, Dumbbell Curtsy Lunge, Front-Foot-Elevated Split Squat, Lateral Step-Up.
- **How to do it, for every exercise**: 856 exercises, 306 of them with a setup of ours, still showed the library's long steps (72 words on average), and in English in the Arabic app. Each now has two or three short steps in our own words in both languages (29 words in English, 22 in Arabic), source `tools/setup/f-library.txt` and `g-steps.txt`. `instructions.json` (595 KB) is gone; `setup.json` (590 KB, 107 KB over the wire) is fetched as `setup.json?2` so that no phone shows its old copy, and comes on its own after an update, for the gym with no signal. A second model checked every line against the original movement: 16 described the wrong one and 14 needed better Arabic, all corrected. No trainer and no human Arabic reader has.
- A second model tried the largest text on a small phone: cut words in the workout settings, the meals' names, today's exercises and the settings' values fixed; "I can't read my InBody" no longer answers with the text size.

# Built, waiting for the server — the automatic backup — 29 December 2026

Owner: "a lost phone without a backup means losing everything … nearly automatic, while staying private. Do it."
- **One switch** (Settings, Backup and reset). The phone makes a code (20 letters and figures), and from it, one way: where the copy is kept, the word that lets it be read or written, and the key that opens it (`js/engine/backup.js`: HKDF, gzip, AES-GCM). The server never gets the code or the key, so it holds nothing it can read. No account, name or email.
- It saves after a workout, when the app is put away or opened, and every few minutes in use, only when something changed. The server keeps the newest copy and one from about a week before.
- On a new phone, "I have a backup" on the first screen, the code, and everything is back. Two phones on one code never write over each other: the second stops and asks. A log that did not load is never saved over a good copy. Off, or "Delete everything", deletes the copy online.
- `server/worker.js` /b/…, `schema.sql` backups; `tests/server.mjs` (16 more checks), `tests/backup-e2e.mjs` (two phones, the lost one, damage, offline, Arabic).
- **Nothing of it shows until `js/data/cloud.js` has the server's address.** Then the FAQ's "Backing up your data" has to say it too. Photos stay on the phone, as with the file.

# BUNYAN 5.15 — the safety questions that were missing; light Blue first — 29 December 2026

Owner: "No doctor, dietitian or trainer has reviewed its advice … Do your best in this", and "Blue but the light one is the default unless the system is already black".
- **Four things nobody was asked.** *A part you can't use* (one arm, one leg, both legs; on the "Anything to work around?" screen, kept in `profile.limits` as arm1, leg1, legs0): the plan is made from what is left in, not from what is taken out (`plan.js` AVOID.arm1, leg1, legs0), and legs that cannot be used are never "short of sets" (`volume.js` cannotTrain). *An operation in the last three months* (`profile.health` "surgery", with the day in `surgAt`): the plan is easy walking and nothing else until they say their surgeon has cleared them; no calorie cut; asked about again after twelve weeks, and each month after (`ask-surgery`). *Epilepsy or seizures* (`profile.conds`): no free weight over the face, head or back, nothing hung from or climbed; swimming and road cycling only with someone. *An eating disorder, now or before*: never a calorie cut, no weigh-in or food-log reminders, and told that counting may not be for them.
- **Sources**, for the rules that are not the textbook's: ILAE Task Force on Sports and Epilepsy (Capovilla, 2016; lifting and swimming in the group with a moderate risk); Levinson, 2017 (73% of the patients who used a calorie app said it fed the illness); NHS hospitals' leaflets after abdominal surgery (walking at once, heavy lifting after 6 to 12 weeks, the surgeon's word first). The lists of exercises kept off are ours, cautious on purpose. **No clinician has reviewed any of it.**
- 756 plans for 28 kinds of people are built in a test, and none holds a move that is not for that person.
- A second model reviewed it for safety and found eleven gaps, all closed: "can I do pull-ups?" said yes with epilepsy; the lists let some lifts over the face and hangs through; an endurance day ended on the rower for someone with no legs to row with, and the warm-up told them to jog; after an operation a full lifting plan was built; the monthly review still asked someone with an eating disorder to weigh in; "I only train arms" was read as a lost limb.
- The chat answers "I have one arm", "I use a wheelchair", and leads epilepsy, an operation and an eating disorder to the health answers, after "ask your doctor".
- **First look**: a new profile is light Blue, dark where the phone is, and goes with the phone until a mode is chosen (`prefs.autoLook`, set only by `state.js` freshDB). Everyone who was here before keeps what they had.

# BUNYAN 5.14 — smoother workout, a clearer coach, two themes — 29 December 2026

Owner, with pictures: "the transition between these pages is very slow" (a workout's exercises), and "no bouncing" (the last exercise in the list). Also his yes to "Coach: say less, more clearly" and "everything performance like we did to the dock", and "removing Bunyan red theme at all".
- **A workout's exercises** (`exswipe.js`): the next one is beside the one leaving, edge to edge, from the first move of the finger, and both land together in 300 ms at most. Before, the old one left alone (220 ms), the screen stood empty while the next was drawn, and that one then came in (380 ms). A tap (Next, a superset's picture) moves the same way. The page next door is drawn with its own numbers (`app.js` peek "ex"); the draft typed on this one is put back.
- **The workout's list** (`motion.js` glideRows): opening the last exercise, the page was scrolled a frame at a time while it was still too short to scroll, so it stood and then ran. Now it is put at its end place at once and the list's top margin lets go of the difference in the same layout as the rows' heights. In step at every frame, in a test (0.20 out before, under 0.06 now).
- **Coach**: one card at a time on a page, the rest behind the bell (`pcheck.js` PART). About 45 titles and reasons in everyday words in both languages ("Your calorie target is too low", not "That deficit is steep"); effort in words, no RPE. Profile's first-day card names the next step, no "0% complete".
- A second model read the change: a second finger mid-swipe left the neighbour on the screen, a run drew taller while it moved, a drawing mid-opening lost its place, a phone last on Red asked for a deleted icon. Fixed.
- **Red is gone** (theme, icon, 26 covers, its CSS): a profile on Red, or with its icon, opens in Blue (schema `tidy`). Blue and Black stay.
- **Speed**: exercise cards out of sight are not laid out (`content-visibility`); the food list and its search are made ready in 7 ms slices after the start, not in one block as Add food opens; what was typed is read once per search, not once per exercise. With the processor slowed four times, worst frame: Exercises 314 → about 190 ms, its search 280 → 139, Add food 241 → 123. Measured on this machine, never on a real phone.

# BUNYAN 5.13 — 14 more exercises — 29 December 2026

With their photos (#1026 to #1041, but #1027 and #1028, made again at the end): Dumbbell Floor Flye, Landmine Chest Press, Seated Cable Fly, Landmine Shoulder Press, Half-Kneeling Landmine Press, Z Press, Dumbbell Z Press, Dumbbell Push Press, Lean-Away and Behind-the-Back Cable Lateral Raise, Lu Raise, Incline Y Raise, Prone Y-T-W Raise, Wall Handstand Hold.

# BUNYAN 5.12 — 13 more exercises — 29 December 2026

With their photos (#1010 to #1024, but #1013 and #1017, made again at the end): Kroc Row, Dumbbell Seal Row, Rack Chins, Single-Arm Straight-Arm Pulldown, Band Standing Row, Dumbbell Sumo Deadlift, Trap Bar Romanian Deadlift, Paused Deadlift, Reeves Deadlift, and Deficit, Archer, Band and Weighted Push-Up.

# BUNYAN 5.11 — 14 more exercises — 29 December 2026

With their photos (#994 to #1009, but #998 and #1004, made again at the end): Heel-to-Toe Walk, Seated Knee Extension, Straight-Leg Raise, Tibialis Raise, Wall Slide, Wide Stance and High Foot Leg Press, Vertical Leg Press, V-Squat Machine, Smith Machine Front Squat and Sumo Squat, Standing Hip Abduction Machine, Single-Leg Lying Leg Curl, Single-Leg Standing Calf Machine Raise.

# BUNYAN 5.10 — the dock's shape stays under the finger — 29 December 2026

Owner, on his iPhone: "grabbing the bubble … is awful, very slow, laggy". Right: its ease towards the finger began again at every move, so it hardly left its place until the finger stopped, and could be thrown off the dock. Its test looked only after a pause, with the animations off.
- The shape is where the finger is on every frame; what it was off by when picked up goes in 130 ms. Places are measured once, only the transform is written, and it lifts after 150 ms, not 180.
- Let go, the last stretch is the browser's own animation, and the page is drawn after it has begun.
- The test now measures the gap on every frame while the finger moves, animations on. With the processor slowed four times: typically 294 px behind before, on the finger now.

# BUNYAN 5.09 — 28 more exercises — 28 December 2026

With their photos (#965, #967 to #993, but #966): Machine Back Extension, Cable Triceps Kickback, Cable Hip Abduction, Cable Romanian Deadlift, Smith Machine Shrug, Dumbbell and Barbell Thruster, Dumbbell Glute Bridge, Dumbbell Front Squat, Heel-Elevated Goblet Squat, Single-Leg Hip Thrust, Banded Glute Bridge, Banded Lateral Walk, Neck Machine, Pistol Squat, Sissy Squat, Pike and Hindu Push-Up, Hindu Squat, Negative Pull-Up, Plank Shoulder Tap, Kneeling Side Plank, and six with a band (chest press, row, pulldown, face pull, curl, triceps pushdown). #943, #963, #964 and #966 are made again at the end. With a band and nothing else, the week the app builds now rows, pulls down and curls, and leaves no muscle short (biceps were); a gym's week is as it was.

# BUNYAN 5.08 — three tabs, the coach's bell, Profile with the progress in it — 28 December 2026

The rest of the owner's restructure, published in one piece. The rule behind it: **Training and Food show today and this week, Profile shows the long run, and each thing is said once.**
- **The dock is three tabs**, Training, Food and Profile, in one piece, with the chat a button of its own beside it. The open tab is a soft shape with its icon filled; the person's photo is Profile's icon. Held, the shape lifts and follows the finger; let go, it opens that tab.
- **The coach is a bell** at the top of Training and Food (its number is what waits for an answer): Now, then Earlier, what was changed and what came of it. The Coach tab, its week strip and its question box are gone.
- **What the coach asks about food is under Add food; about training, under Training's round buttons** (`pcheck.js` coachPart, three at most, the rest behind the bell). What is about health stays at the top of its page (`head.js` urgent). Training's card itself asks nothing any more; a missed workout that fits today is offered on it by name.
- **Profile**: the person in the ring of their goal, three figures, and a door each to Strength, Body and Eating, with awards and months. The Progress tab is gone; this week's sets are on My program, past workouts and cardio in History, weigh-ins behind one row on Body. A goal weight the food target does not lead to still shows how far it is, with no date.
- **Simple mode is one switch**: no coach, bell, chat or anything worked out by the app; the three tabs stay. Its own two sub-switches are gone, and an old choice in them is let go.
- The guide, the common questions, the coach's answers and its commands say the new places, in both languages.
- **Three functions were called without being brought in**, two of them already published: a kind of food left out broke the page that lists it, and one choice in the chat did nothing. Fixed, and `tests/architecture.mjs` now fails on any such call.
- A second model's review, each point checked in the code: the bell stays while a workout is put away; every health warning is on its page, not only the first; a slow tap on the open tab is a tap, not a hold; a card with nothing to say no longer takes a place; the guide in Simple mode does not speak of a bell.
- Checked in light, dark and Arabic, food only, training only, Simple mode and a new person, on a computer; not yet held on a real iPhone or Samsung.

# BUNYAN 5.07 — Settings put in order — 28 December 2026

First part of the owner's restructure (three tabs, the coach's bell, Profile with Progress in it: agreed 28 Dec, the pictures are in the conversation). Owner: "authority to add whatever makes sense … remove whatever you think has no use, and make it as organized as you did."
- **20 rows are 15, in four groups**: training and food, the app, the coach, your data and help. One place for one thing: name, picture, details and sharing are Profile's alone.
- **Changed on the row itself**: language and dark mode. **Together**: units, height and the first day of the week; what the app is for and Simple mode; what the coach was told, what it noticed and the chats (`set_knows`; the old sheets still open from the chat).
- Equipment and workout reminders moved here from Profile. The guide is in Help and about.
- Gone: dark and light a second time inside Look; "Changing it on the Home Screen", a box whose title said nothing (owner): one line now, the how is the coach's answer.
- The coach's answers say the new paths, in both languages.
- "Show the guide again" closes its panel first: from inside Help and about the guide had stayed hidden behind it (found by its test).
- Next: Profile with Strength, Body and Eating inside; the dock at three with the person's photo in it; then the bell (all the coach says: what needs action, then the history). Owner, 28 Dec: food messages that need an action stay in the part under Add food, and Training gets a matching part under its main button for training ones.

# BUNYAN 5.06 — seven more exercises — 28 December 2026

With their photos (#956 to #962): Smith Machine Romanian Deadlift, Smith Machine Reverse Lunge, Barbell Reverse Lunge, Glute Kickback Machine, Machine Lat Pulldown, Machine Low Row, Machine Pullover. #943 and #963 are made again at the end.

# BUNYAN 5.05 — nothing more to eat once the day is full — 28 December 2026

Owner's screen, 22:05, 280 kcal over: "Your body needs more fuel. 125 g to go", with dates and bananas to tap. The card looked at the carbs alone.
- **The calories come first** (`engine/needs.js` needsNow): over the day's, no food is asked for, protein included (what the coach's chat already said: tomorrow is a normal day); with under 100 kcal left, not for carbs or fat; and never more grams of them than the calories left hold. Food's card, Today's line and the head read the same rule.
- From 21:00 a litre of water still to go is not asked for. The limits are ours.
- The foods on that card are held to the food list's figures by a test (sweet potato had the raw one's under a medium potato's old weight).
- **Eight new exercises with their photos** (#948 to #955).

# BUNYAN 5.04 — every food and drink, one by one — 28 December 2026

Owner: "Could you please make sure all the macros of food or drinks in my food library are right. I need no issue in that because this will cost a lot of effort from the trainee."
- **All 1,099 foods and drinks (143 of them waiting for a photo) held against USDA's own files**, one by one, by nine readers; each correction then compared again by program with the entry it cites, or its recipe added up again. `docs/FOOD-CHECK.md` lists every food, what it was held against, and what it was before.
- **About 140 foods' figures corrected.** The usual faults: a cooked food with raw figures or the other way round (mackerel, pigeon, taro, lean beef, thigh); home rice and meat dishes with a third too much protein (kabsa, mandi, machboos, mansaf); hummus with half its fat; fried pastries and tiramisu too low; dry oats with the whole grain's protein.
- **About 80 portion weights** (a tilapia fillet 87 g, not 150; a spoon of cream 15 g). Where the only official portion is an American restaurant's, ours stays, and theirs is offered as the large one.
- **Names say what the figure is of**: raw or cooked, with its skin, with oil or without, sweetened. Cottage cheese was called جبن قريش in Arabic: that is areesh, another cheese.
- **130 more home dishes say Estimated**: no table has them, they are worked out from a usual recipe.
- A plan takes the new figures and weights; **what was logged stays as logged**.
- **Products**: of 42,296 labels 23 could not be true and are out; a label found online is taken only with calories, protein, carbs and fat all there and adding up (a missing one used to count as 0).
- Left as they were, the sources disagreeing: BCAA (0 on labels; amino acids do hold energy), whey (labels differ), doner, halawa, mish, basterma, areesh. No dietitian has read it.

# BUNYAN 5.02 and 5.03 — exercises by the names people know — 28 December 2026

- 5.02: exercises found by their famous names (`js/data/exalso.js`), 230 new ones written (`tools/exercises-waiting.json`, each comes in with its photo), a quarter of a grilled chicken put right.
- 5.03: 65 cards say the common name; `exercises.json` a quarter smaller (`fillLib`); four more new exercises. `docs/EXERCISES.md`.

# BUNYAN 5.01 — Arabic that is written, not translated — 28 December 2026

Owner: "Make sure you use the right Arabic, not just translation from English, also a rule to save, Arabic style could be a little tweaked from English, because the language font, structure and shape has different characteristics."
- **The rule** is in `CLAUDE.md`, the guide in `docs/ARABIC.md`: how it is said, one word for each thing, how it is laid out.
- **All 7,825 Arabic texts read** by four editors against the guide; about 2,900 rewritten (app, form cues, the coach's knowledge answers), each held to the same figures, tags and placeholders by program, a sample read by hand. One word each now: الإحماء, التعافي, الإيقاع, في الخطة, بدّل.
- **The coach still understands its own buttons**: every phrase a button sends was asked in the old Arabic and the new; four that it took otherwise kept their old words.
- **Letters are not spaced** in Arabic anywhere (150 rules of the English design had spaced or tightened them). **A figure in a button** stays with its words (`bidi.js`): "( 250 مل)" was pushed apart in every button with a number in it.
- **Its own look on every page** (owner, the same day: "every language has its own style and characteristics"): the small print is a tenth larger in Arabic (`--ar`, 263 rules), headings that wrap have more room between their lines and break evenly, a word and its figure stay on one line.
- Weekday names in the coach's week lose their "ال" and no longer touch; minutes are "دقيقة", not "د"; seconds of rest are "ث", not "s". The cards under Food's day are taller and larger in Arabic.
- Ten more exercise photos (149 of 939).
- Still to do: the exercises' long instructions (exnames, exwhole), which were not part of this reading. Read by models, not by a person yet.

# BUNYAN 5.00 — figures to rely on, and a coach that evens out the day — 28 December 2026

Owner: "Please make sure all the calories and macros in the app is accurate cause this might affect reaching the goal", and "If I exceeded the expected macros and calories in a meal should the coach notice this and suggest change in the remaining meals for the day?"
- **All 956 foods checked.** Their arithmetic by program; 302 against a USDA food of the same name (SR Legacy, FNDDS) and 221 that came from named tables already; the other 433, mostly dishes, read by three reviewers, each flag looked at again against the USDA. 17 foods' figures changed (raw lean beef had a cooked cut's, wings had skinless meat's, a scoop of pre-workout counted 2 kcal), 14 names now say raw, dry, sweetened or not, 27 portion weights changed (a zabadi pot is 105 g, a cucumber 100 g, a club sandwich 280 g). **Not proven**: a home dish is a usual recipe's figure, marked an estimate.
- Left as they were, the sources disagreeing or the reviewer unsure: basbousa (ours 380, USDA's 282), mesh, chewed sugar cane.
- **Two sums were wrong**: "2 pancakes" or "2 egg whites" typed counted as six (the first measure with the word in it was "3 pancakes"), and a food's own spoon weight lost to a general one. Every measure of every food is now held by `foodfacts.test.js` (6,000 amounts).
- A plan made with an old figure takes the new one when the food list loads (`nutrition.js` refigure), unless it has figures of its own. **What was logged stays as logged.**
- **A meal over, the rest of the day** (`engine/refit.js`, `ui/refitday.js`): what is eaten and still planned against the goal; from 120 kcal or 7% over, a card under the day says "On course for 453 kcal over" with "Trim the rest" and a way to hide it for today (first drawn under the ring; owner: "this could be in the disappearing part of this page"); the chat offers the same. Carbs and fats first, to half at most; protein only with some to spare; vegetables never; at most about a third of what was still planned, the rest let go. Today only, with Undo. Never for who is not to eat less, nor in the simple view.
- **53 sauces** (42 from the USDA, 11 worked out from their ingredients), regular and light, wait for their photos (part 9 of the photo list) with the 90 drinks.

# BUNYAN 4.98 — a second model's reading of the plans — 28 December 2026

A second model tried other people on 4.97. Checked one by one; what was real:
- **Uncleared chest pain, fainting or "only supervised"**: a trained person kept barbell squats. Two sets at most, no barbell, nothing of the whole body, and "See your doctor before you train" first (`conditions.js` R.wait, `plan.js` AVOID.wait).
- **After a fall**, or when rising takes the hands: no hanging, no row under a bar. **Past 12 weeks of pregnancy**: nothing chest-down on a bench. **Thin bones**: no barbell squat or deadlift, bent-over row, Nordic curl or loaded twisting machine. **Sore knee**: no lunge or split squat.
- Forty more names that are done lying down, read from their instructions, now count as such (Russian Twist, Neck Press, Tate Press …).
- **First steps** of 6,000 for every goal (4.97 did it only for the goals with steps of their own), and with heart, leg-vessel, lung disease or cancer; formula version 7. The load rule covers heavy teenagers and pregnant women too.
- **Cancer**: no calorie cut (ESPEN 2021). **A BMI under 16**: a short light plan and a doctor. **Kidney or heart**: a doctor's limit on drinking comes before the figure here.
- **The coach** took "my dog is overweight" and "I'm not overweight" for the person, and missed pounds, Arabic digits and "am I too fat to work out".
- Left, and why: an adult whose burn is under the 1,200/1,500 floor is asked to eat the floor; the floor is the book's and very few are that small. With no equipment a very heavy person has no pulling exercise: the coach suggests a band.
- Never asked yet (next): eating disorder, a body part that cannot be used, a recent operation, seizures.
- `routes.test.js`: 594 plans, twenty-two kinds of people. Four more exercise photos (139 of 939).

# BUNYAN 4.97 — a plan for a body that is not the usual one — 28 December 2026

Owner: "if someone is excessive over weight would the app be able to help him? The app need to be very helpful for different people and smart to assess their situation", and "should the knowledge base understand different types of bodies, people, special cases and normal cases".
- Eighteen kinds of people were put through the assessment's end and their food and training read. Right already: no cut for the thin, the growing and the pregnant, protein from the lean weight, seated work from 65, the conditions' reps and breathing. Wrong, and mended:
- **A lot of weight.** Water was 35 ml for every kilo (8 L at 230 kg): above a BMI of 27 it is the weight at 27, as protein is. The first step target was 10,000: 6,000 from a BMI of 35. Pull-ups, rows under a bar, split squats, lunges, hanging raises and jumps lift the whole body: left out for whoever ticks "Higher body weight", and **by load alone** from a BMI of 35 when new, 40 at any level (`conditions.js` ownHard, `plan.js` AVOID.own). A condition is still never taken from a weight (3 Nov): the box is only shown first to them.
- **Formula version 6**: the water and steps the old rule made are remade once for each profile; the person's own numbers and the food are left (`retarget.js`).
- **Someone new, at home, was given five sets of pull-ups**, with heart disease too: rows under the bar now.
- **Lying down** for those told not to (blood pressure, higher weight, late pregnancy): some twenty floor moves had no word in the name that said so (Cocoons, Elbow to Knee …).
- **Thin bones**: no crunches, sit-ups or loaded bending (the book's "avoid dynamic spinal flexion"). Turning while standing stays, as the book has it.
- **The coach** (`ans-heavy.js`): where to start, is it safe, being looked at in the gym, a machine that does not fit, the operations (a doctor's). It had read weigh-ins or said it did not know, and took "عندي سمنة مفرطة" (severe obesity) for ghee and planned lunch with it.
- 15-year-olds' plans keep to two sets by the guidelines; the plan check no longer calls that too little.
- `routes.test.js` builds 405 plans for fifteen kinds of people and holds all this.
- Seven more exercise photos (135 of 939).

# BUNYAN 4.96 — a search that finds, and red past the calories — 28 December 2026

Owner: "The search isn't accurate, when I type in Chicken it didn't get me all the foods that has Chicken in it whether that was first, second, third word … in both Arabic and English, I need a very smart and powerful search engine."
- **`js/engine/foodsearch.js`**, new. Any word of a name, in either language, whichever language is typed, and Arabic in English letters (ferakh, ta3meya); the dialects' words for a thing (`SAME`), its kinds (`KINDS`: fish finds salmon), whole shelves (`SHELF`), plurals and attached "ال/ب/و", misspellings, a word half typed. Every word typed must be met; the plain food comes before its dishes; what the person eats comes up. All results, more as the page is scrolled, where it stopped at 20 before.
- **Examined by three models** that wrote searches without seeing the code, 519 in all: the old search met 328, the new one 516 after being worked on against them (116 of the last list's 120 at first sight, 97 before). The three left were the lists' own: "okra" wanted under "okra with meat", "sugar cane" under its juice, and "ملو" for molokhia alone, which malawah begins with too; their expectations were changed. Those are `tests/food-search.json` (482 once doubles are out), in `foodsearch.test.js`. Every one of the 2,092 names finds its own food first. About 1.4 ms a search on this machine, not measured on a phone.
- Also in the assessment's likes, the coach when it does not know a food, and the products by another way to say the word. `searchFoods` stays for the coach's own scoring.
- Arabic names: "بري ورك أوت" was shown as "بري وفخذ أوت"; eleven pairs of different foods had one name between them (the escalope and its sandwich both "بانيه"), each has its own now, and a test holds it. Corn flakes and mahalabia, in the list twice, are shown once.
- **Past the calories, the ring's end is red** (owner: "should the extra part of the calories represent as red in that circle"): the day's, and a planned meal's, the red as long as the extra is of all that was eaten, with how much in the same colour. Before, the day's whole ring went one colour. Up to 1% past is a rounding and is not shown. In the red look it is amber (`--over`), as red is that look's own colour. A meal with no plan has no calories of its own to pass, so nothing is shown there.
- Two more exercise photos (#132, #133: 128 of 939); #134 and #135 asked for again.
- The coach's "Logging food" answer tells both.

# BUNYAN 4.95 — a superset looks like one — 28 December 2026

Owner, of "A1" and "A2": "This could be S1, S2 … or SS", then of the pictures: "looks better but how would the user understand they're supersets?"
- In the workout, the exercises done together are their pictures with a plus between them, the one being done ringed, and **Superset** under them; the word opens what it means in two lines. The button says "Log set 1", as everywhere else.
- In the lists the first of them has the word over its name, the next a plus. No letters anywhere.
- **The meal's name on Add food takes a tap anywhere on it** (owner: "it keeps mis touch and click on the top bar"): the sheet's pull-to-close strip lay over the top two thirds of it, and of the way back on a food's page. Only the handle above takes the pull now, and the row's empty space.
- **Busy? only where it can be** (owner: "right exercises that could be busy at the gym … if I am training at home, why would it be busy?"). At a gym (all kit, or a list with machines in it), and only what there is one or two of: machines, cables, bars, racks, benches, pull-up and dip stations (`gearart.js` atGym, isShared). Before, it was on everything but bodyweight and bands, at home too. Never while away with a travel kit.

# BUNYAN 4.94 — the first shakes, 61 exercise photos, and a coach that knows shakes — 28 December 2026

- **8 protein shakes** have their photos (#313, batch 1 of part 7) and are in the app, with How to make it. 90 drinks wait.
- **61 exercise photos** (#352, up to 130; 126 of 939 done). 48 of them had been approved since 4.73 and never put in; each was looked at again first.
- **The coach on shakes** (`ans-shake.js`): asked for, three that suit the goal, what they leave out and their conditions, the first one's steps a tap away; "I had a protein shake" is a log. Before, it answered with the protein target, the weight trend or why muscles tremble. With kidney disease it suggests none and says why.
- The coach's food log says the measure in Arabic ("كوب", not "glass").
- "protein shake" finds the shake now, not the powder.

# BUNYAN 4.93 — products known by their barcode with no network, and how to make it — 28 December 2026

Owner: "would you be able to save these barcodes … so when a client scans the app already knows it, if yes, add as many as you can … at least to have the names, and a picture", and of shakes' preparation: "use your best judgement … make sure the steps are easy and clear, and don't make the app overwhelmed".
- **About 42,300 products** from Open Food Facts' own download (ODbL, CREDITS.md): `products.json`, 36,728 sold in Egypt and the Arab countries, Egypt's first, scanned and searched; `products-world.json`, 5,568 the rest of the world scans most, scanned only. Made by `tools/products-pick.py` and `tools/products.py`. The first is asked before the internet (`lookupBarcode`).
- **Only labels that hold together**: a barcode with the right check digit, a name, all four figures, calories that are what the three come to; no serving's figures given as 100 g's, no sugared cola at 0, no pork or alcohol. Fibre a label does not give stays unknown. "Pack" only where the size is the pack's; else "serving".
- **Kept once**: the two files are fetched a few seconds after the app opens and outlive updates (sw.js `later`), so an update does not download them again.
- **Search** shows them under Products, a brand's before the foods when a brand is typed, in English or Arabic; the plain one before its flavours, one row for its sizes. They are never offered, only found.
- **Pictures**: by kind, from the food photos there are, no brand's name or logo. 91 packs are asked for in part 8 of docs/design/food-photo-list.md (`pack_…`).
- **How to make it** (`js/ui/howto.js`): a page of its own, from a food's page and a planned food's. What goes in it as photos, the amount for the portion chosen under each, and one short step at a time with what it takes lit. First built as a table and paragraphs under the food; the owner, of its picture: "like poor design, AI forms, PDF, not an app, and too much for the eye". On eight quick foods now, and on every drink with a recipe when its photo is in. Not on dishes: everybody cooks those their own way.
- What a food holds moved from `mealplan.js` ALSO into foods.json `h`. Found on the way: borek, pide, manti, seafood soup, burrito and chicken tacos hold dairy, foleya peanuts, hommoseya honey.
- A second model went through it: products that did nothing when tapped in Recent, kinds and sizes named wrong, "Water and ice" in hot drinks, Arabic plurals of spoons. All mended.
- Not tried on a real phone's camera.

# BUNYAN 4.92 — shakes and drinks, waiting for their photos; 71 more dishes — 28 December 2026

Owner: "Does the food library include drinks? … shakes, protein shakes, bulking, cutting shakes, juices or any kind of drinks", then "Yes do it, and the more the merrier".
- **98 drinks**, waiting for their photos like the dishes (`tools/foods-waiting.json`; part 7 of docs/design/food-photo-list.md): 14 protein shakes and a yogurt one without powder, 6 bulking shakes and 2 big ones without powder, 7 cutting shakes, the juice shop's (avocado, guava, fakhfakhina, zabady in the blender), smoothies, coffees, teas, juices, soft drinks. 34 are straight from USDA's own file (docs/FOOD-SOURCES.md); 64 are worked out from their ingredients (docs/DISH-RECIPES.md) and say Estimated.
- **Bulking and cutting are what the glass comes to**: over 600 kcal, or under 260 with 20 g of protein or more; a test holds them to it.
- **A drink says what it holds itself** ("h" in foods.json, written by tools/dishes.py), for allergies, honey for a vegan, kinds left out, powder.
- **Who is offered what** (`conditions.js` offerTo, drinksOut, the one place): powder only once they say they use it (it was offered in a food's place to whoever had not been asked) and never with kidney disease; a cutting shake only to who is losing weight and may; a bulking one only to who is gaining; sugared ones not with diabetes. All can be found and logged by anyone.
- Their places in Swap meal's snacks and breakfasts are in `mealmore.js`; a bulking shake comes as half a glass or a glass.
- A second model went through them: egg in ice cream, soy in whey (marked now on whey too), the powder rule above, search names that hid an older food.
- **71 dishes more in the app** (#313, batches 4 to 12, each looked at): all 95 are in. Tanjia was made again, as its jar left the food small in a corner.
- The test "Nothing flashes between Food's pages" counted one thing under the first screen; from midday there are two, so it failed every afternoon, in 4.91 too. It asks now that all of it is hidden.
- To do when the first shakes are in: the coach's answer to "a protein shake", "a bulking shake"; "protein shake" off the whey powder's names.

# BUNYAN 4.91 — the first 24 of the new Egyptian and Arab dishes — 28 December 2026

- 24 of the 95 dishes of 4.90 have their photos (ChatGPT, #313; each looked at) and are in the app: search, logging, plans, Swap meal and the coach. 71 wait for theirs.
- The test "Nothing flashes between Food's pages" failed once in CI with nothing wrong in the app: it took a whole page still fading, on a busy computer, for an empty card, as it went by the clock. It looks now for a card whose ground is seen and nothing in it is, at every moment; with 4.87's fault put back it still fails, and it passes with every processor busy.

# BUNYAN 4.90 — 95 more Egyptian and Arab dishes, waiting for their photos — 28 December 2026

Owner: "the more the merrier, especially Egyptian and Arabic foods", and "Yes add the Egyptian and Arabic foods".
- **95 dishes** (`tools/dishes.txt`), from sharkaseya, talbina, ashoura and merahrah bread to msabbaha, tepsi, madrouba, fahsa, bazeen and rfissa. No table that could be opened has them, so each is worked out from a usual recipe with USDA's ingredient figures (docs/DISH-RECIPES.md) and shown as Estimated. The Saudi and Bahrain tables turn automated readers away.
- **Left out**: akkawi, nabulsi and shanklish cheese. A cheese cannot be worked out from a recipe, and the studies found disagree.
- They wait in `tools/foods-waiting.json` until their photos are in (owner, 26 Dec: "Wait for their photos"). The list, with what each looks like, is part 6 of docs/design/food-photo-list.md; `tools/food-photos.py DIR` lets them in.
- What each holds is marked already (`mealplan.js` ALSO, FAMILY, PREGNO), a usual topping counted: nuts on mandi, ghee in kabsa. Their places in Swap meal's meals are in `mealmore.js`, passed over until the food is there. The engine's tests were run with all 95 in as well.
- A second model went through them: the topping allergies above, fish beside yogurt or chicken, gurasa too wet, names that found two foods.
- Now: kibbeh is found by kobeba, basbousa by namoura, pita by khubz, baba ganoush by mutabbal. Monster Walk's Arabic name said sideways; the exercise walks forward and back.

# BUNYAN 4.89 — as many meals as there are — 28 December 2026

Owner, of "Breakfast, another way": "I really love this feature … I can click generate more and the coach generates other combinations (meals) that fit my needs and macros for this meal … starting with the preference first, giving all the possibilities"; and "it needs to be the famous and known combinations first, then later the relatively uncommon ones".
- **`engine/mealmore.js`**, in place of ten plates with three tries each: KNOWN, the meals everyone knows (some 85: ful and eggs, koshari, molokhia with chicken, oats with milk), then FORMS, everything else of the library that is eaten together. Each form's foods are priced (liked, eaten often, of their kitchen, the usual before the rare) and its combinations come out of a heap cheapest first, so none is listed in advance and none is missed. Amounts are solved part by part to the meal's calories, protein, carbs and fat; one that cannot come near is not shown. Each six are the ones least like what was just seen.
- For the owner's breakfast (576 kcal, 47 g) there are 1,147 meals, a 700 kcal lunch 1,960, a vegan breakfast 400; a page of six takes under 20 ms on a computer.
- Six at a time under **More meals**, to the last one, which says so. The title is Swap breakfast; the sentence under it is gone; foods by their short names; cards as on the plan. The chat's own ideas come from the same place.
- A second model tried to break it: famous Egyptian meals came late or not at all (their kitchen's known meals now lead, and a loaf comes in halves, which let ful in), a liked food no known meal holds was dozens of pages down, no answer without gluten, eggs and dairy or with no carbs and fat set, and the dishes with hidden meat of 4.88.
- `engine/test/mealmore.test.js`: every meal of six people, thousands: near its numbers, nothing left out, none twice, known before the rest.

# BUNYAN 4.88 — Swap meal has its meals from the first tap — 28 December 2026

Owner: "something happened, now I can't see any meals to swap with". Tapped before anything had asked for the food list, Swap meal looked in an empty one, and `mealplan.js` kept that empty lookup until the app was closed.
- Swap meal waits for the list (`handlers/food.js`), and the lookup is made again once the list is in.
- For the same reason a new plan came out empty, 0 kcal. An empty plan can no longer be used in place of theirs, and where the list cannot be opened at all, that is said.
- **The chat broke with it**: `answers/ans-meal.js` fetched before the chat had loaded set the chat's modules up in the wrong order, and the swap and the chat were dead until the app was closed. It comes after the chat now (loadChat).
- **Dishes that did not say what is in them** (`mealplan.js` ALSO, the whole list gone through again): adana, singari, batates ferakh, moghrabieh, quesadilla and others passed for vegan, for no fish or no meat; soba, eggah, negresco and regag for no gluten; greek salad and goat cheese while pregnant.
- A meal round foods it has to have is `mealwith.js`, fetched with the chat: the start is within its budget again.
- "Swap meal, first thing" in the browser: a phone opened on a saved plan.

# BUNYAN 4.87 — different meals on different days — 28 December 2026

Owner: "it will be better to have different options for different days, that will show flexibility … specially if the user selected his preference … either way the user still have the option to choose alternatives"; and "it can also be a question in the assessment".
- **The plan is a week** (`engine/mealplan.js` buildMealWeek): seven whole days for the same targets, each made a few ways and kept when its energy is within 5%, its protein not short (nor over, where the target is small: kidney disease) and its meals the size they should be. What the days before had gives way to what they did not: of 20 foods liked, 93% are in the week; one day repeated had 24 to 51%. A usual or saved meal comes twice at most.
- **Three ways**, asked in the assessment (`mweek`), in Settings, Nutrition, and at the top of the plan before it is used: different meals, the same breakfast, the same every day. The plan already in use stays as it is until a new one is made; its page offers Different meals each day.
- **Kept** as `week: {1..7}` beside a slot's `plan` (`engine/meals.js`): everything asks planOf / planFor with a date. A change on the plan is that weekday's, one date's own change still wins, and "Have this every day" or "Eat Monday's meals every day" makes one of all. Shared whole; an older app reads the one day. The checks for foods left out, protein and a coach's plan look at every day.
- **The food pages say it with the food** (owner, of the first drawing of this: "remove any unnecessary words or sentences that makes it looks like AI, keep the functionality … let it speak by itself"): a new plan is looked over as the plan is seen, each meal its foods' photographs, a tap on one changes it; the plan's meals are photographs instead of a cut line of names; the assessment shows the three ways as three days of plates. Gone: "Made from your goals…", "The plan matches your goal", the counts and badges, the pop-up of the plan check after a plan is used (the dot on Coach has it), and the note on where the goal comes from, which is now where the goal is changed.
- **Cards** (owner, of the training plan's: "by card I mean something like that, like this border"): the day's numbers, the meals, and a meal's numbers and foods each on one of the same kind; adding a meal and making a new plan are the foot of the meals' card, so the page is one screen.
- **The numbers** (owner, of "1,986/1,970 kcal" over "139/140 g": "too much font and words in a very small space"): `daySum`, one ring, whole when the day meets its goal, in the shares of protein, carbs and fat, the calories in it and three lines beside it. The goal is a tap on the ring. A meal's four numbers are what its foods come to; the bar under each fills as they are eaten.
- **Arabic is set for itself** (owner: "every language has its own design structure and characteristics"), not mirrored: days as letters, as on the training plan, with the day said under the title; labels without their article (بروتين); larger letters, never drawn tight; today marked by a bar, as a dot reads as part of a letter; long food names cut to what they are. زبادي يوناني was يونانية.
- **While pregnant** nothing raw or cured and no liver, in the plan and now in everything offered in a food's place too (`conditions.js` leaveOut, the one place that says what is left out); a plan already made that holds some is said by the plan check.
- **Kidney disease:** `mealplan.js` settle brings a small-protein day to its numbers by its amounts. Over 24 such weeks the day furthest over went from 16 to 32% over to 6 to 22%, and the lowest day's energy from 77 to 93% of the target.
- **A second model read it before it went out** and found: "change it for every Friday" opened the weekday the plan was last at; the new test was not being run (it then showed the assessment never asked its new question); Undo after another version lost a meal from the days; a shared week's size was one day's; a meal's numbers could leave out foods it listed. All fixed, each with a test but the Undo.
- `engine/test/week.test.js`, and "Different meals on different days" in the browser.
- **Nothing flashes between Food's pages** (owner, 28 Dec: "it keeps flashing when I open any of the meals pages, and when I get back"). Filmed frame by frame. What Food keeps under its first screen was shown by one switch for the whole app, turned by any page too short to scroll: it is the page's own now (`view.js` syncMore), and fades only under a scroll. The page left and the next change over the same time (`transit.js`), where one went before the other came and the screen was pale between; the day and its meal plan the same (fadeFrom, fadeTo). The cards a picture stands in go with their page: left as they were, an empty box lay over the next one. The calories no longer count up from 0 on every way back.
- The first launch had grown past its budget (3,584 of 3,570 KB): what reads a copied-in program (`splitparse.js`, 17 KB) now comes when one is copied in; finding an exercise by its name is `exmatch.js`.

# BUNYAN 4.86 — the meal plan is what you eat every day — 28 December 2026

Owner, of the plan's three pages: "why would I log this whole plan from here … redesign this better, to be more making sense, more familiar and easy to predict the feature and every button in where it makes the most sense. Still be simple, and smart."
- **The plan** (`views/food.js vPlan`): what a normal day comes to, its goal changed by a tap on it, its meals, Add a meal at their foot, then Make a new plan. Nothing is logged there: eating is ticked on Food, where the day is. The menu had eight rows; it has three (Share, Copy in a plan, My foods). Meal names are in Settings, Nutrition, where they also were.
- **A meal of the plan** is the day's own meal page, saying Every day in place of the circles, and a food of it the day's own food page (V.pitem.every): amount, another food, Take it out of my plan, Swap the whole meal, each with Undo; a day already changed keeps its own (engine/meals.js daysKept). Rename and remove are behind its dots. One set of pages to learn, for one day or for every day.
- They open out of their pictures as the day's do.
- A meal's calories, protein, carbs and fat are one row, eaten of planned over a bar each, as on the day (owner, 28 Dec, of the line of words 4.85 had there: "like an AI form").
- A meal's page no longer says "Tap the circle when eaten" (owner, 28 Dec), and a title with a second line stands clear of the soft edge at the top of the screen.
- The guide and the coach's answer on sharing say where things are now.
- A second model read it before it went out: a planned food found by the search now goes back to its meal (the first Back did nothing), and the plan keeps its back arrow after a new plan is looked at.
- "The meal plan is for every day" in the browser.

# BUNYAN 4.85 — the coach plans food with the person — 28 December 2026

Owner: "make sure the coach shows a lot of flexibility in the food planning, and if the user selected a lot of food preference the coach should take this into consideration".
- **In the chat** (`ui/answers/ans-meal.js`): another meal, bored of it, a food they feel like, what they have at home, quick, sweet, without something, three meals a day, two meals swapped, tomorrow or a weekday. Whole meals to tap at the plan's calories (`engine/mealplan.js` mealOptions), foods they like first, with Undo. "I love X" is planned first; "I hate X" is left out: a kind by the leave-out list, a food or family as `x:` / `k:` in prefs.avoid, each a chip in Settings that puts it back. "Which of my foods are in my plan?" is answered.
- **On a meal's page:** Another meal, the same whole meals as cards.
- **What two models found by trying to break it, all fixed and kept as tests:** a menu is never the answer to an allergy, a reaction, a condition or a doctor's word, food that may have gone off, or eating to punish or shrink (sent to the safety answer, safety.js). Kidney disease: no meal takes more than its share of the day's protein. Pregnancy: nothing raw or cured, no liver, no soft cheese that may not be pasteurised. Medicine that lowers sugar: a missed meal is not "all right".
- Read before the old rules, and only where the words ask for it; the exam is as it was.
- Not done: the everyday plan is still one day repeated, so with many liked foods most wait for another day (measured: of 20 liked, 24 to 51% are in it). Next.
- "Food coach, safe" and "Food coach, flexible" in the browser.
- **A meal opens out of its circle and closes back into it** (owner, 28 Dec: "need the animation … better and smoother, same when I am getting back"): Food and a meal were one page to render.js, so one was patched into the other piece by piece. They are two now, and the picture they share travels (transit.js zoomFrom, zoomTo), a planned food from its row the same. The page left is moved aside, not copied: copied pictures went blank for a frame.
- **The meal's plate is back in the middle** (owner, 28 Dec), as large as the screen has room for with its rows and links; its rim fills as the foods are eaten, the foods stay on it, and one line says what the whole meal comes to.

# BUNYAN 4.84 — a meal plan keeps to a small protein target — 28 December 2026

Found while the food coach was being tried: **a safety fault in the live app.** Someone with kidney disease had the right target (about 55 to 66 g of protein) and a built plan of 103 to 133 g, because each plate's least protein is a normal person's.
- `engine/mealplan.js`: protein foods, beans in the starch's place included, come down under their usual least when the day is more than 8% over its protein; starch and fat take the energy back. Now 58 to 81 g for those targets. Over 768 ordinary plans, protein over by a fifth went from 356 to 155, and energy off by 8% from 97 to 71.
- `engine/plancheck.js` "meals-protein": a plan already made that is half over the target is said first, for kidney disease, with Rebuild.
- `instead.test.js` holds it. Still to do: a dietitian's review of the kidney and diabetes rules.

# BUNYAN 4.83 — another food instead: many more, and yours first — 28 December 2026

Owner: "the alternative could be way more and more relevant and first based on preference then later in the last show others, the food library is already huge"; "seems like scattered"; "I seem not to very understand these numbers"; "these options could be in Arabic".
- **What could be eaten instead** (`engine/mealplan.js` insteadGroups): Foods you like (likes, eaten often, own foods), Closest to your plan, More ideas (the whole library, eaten at that time of day, 60 at most, a few at a time, what it is over or short by said beside it). No more than two of a kind near the top.
- **A serving someone would eat** (`mostOf`): it offered 14 tablespoons of parmesan. Two foods together only where they go together; unusual foods after everyday ones unless liked. The chat's swaps keep the same rules, and what is liked comes first there too.
- **The search there is for this place:** headed "Instead of ...", each amount already set to the calories it stands in for (`matching`).
- **The page:** Skip it today is a button under the amount, the search looks like one, and a changed day is a card with its two choices.
- **The amount sheet:** the food, how much (less, the amount, more, in one line), then calories, protein, carbs and fat in one row. "More nutrients" is a table: this amount beside 100 g, a line each.
- **Arabic:** the ten weights and volumes in the chooser had none, and "Volume" there was the lifting one.
- `instead.test.js`, "Another food in a planned one's place" in the browser.

# BUNYAN 4.82 — food pages easier to read and reach — 27 December 2026

Owner: "the app should be as easy as possible but lets just start with the food pages for now" (older people use it). The layout he approved stays.
- **A meal's page:** the plate and the calories sit side by side, so the button, Add food and "I didn't eat this meal" are above the dock for a meal of three foods, on an iPhone's Home Screen too. "Log as planned" is now "I ate this". Larger names, amounts and circles.
- **Food:** meals are larger and say eaten (a check and the calories) or Planned; the macros read 19/104 g with the name under it; the water button says Glass. Nothing on the page's labels is under 15 px, but for the calories of a meal, 14.
- **Arabic:** النشويات everywhere for carbs, not الكارب, in the pages and in what the coach answers. The coach still understands both.
- "The food pages are easy to read and reach" in the browser, both languages, 390 and 320.

# BUNYAN 4.81 — share with a coach, and people I help — 27 December 2026

Owner: "an option to share my account with a coach ... track progress ... amend and adjust goals, plans or anything if needed", free, easy to track, easy to stay in control of a trainee.
- **No server, no account:** what is shown travels as a sealed code inside an ordinary message (`engine/team.js`, BNT0 / BNT1, AES-GCM with the pair's own key). The first message carries the key, so it is as private as the chat it is sent in, and the page says so. Both phones need the app; it is not live: each update is sent by hand.
- **Profile, Share with a coach:** a name, what they can see (workouts, food, weight, each a switch), whether they may suggest changes. Never sent: photos, notes, the chat, health answers, measurements.
- **Profile, People I help:** paste their message; the week, what is worth a look first, weight, workouts, food, their program. Adjust calories, protein, water, steps, goal, program or meal plan, with a note.
- **Nothing changes until the person says yes,** one change at a time if they like, with Undo and a list of what was accepted. Their own phone refuses what is unsafe for them (calorie floor, kidneys, pregnancy, foods left out) by the same rules as their own targets.
- Per profile. Friends' programs are per profile now as well. The coach chat answers questions about it.
- `team.test.js`, and "My coach and People I help" in the browser.

# BUNYAN 4.80 — a circle beside each food — 27 December 2026

Owner: "if I logged food by mistake and need to un-log it, there is no flexibility ... the app should be as easy as possible", older people use it now; the food pages first.
- **On a meal, every food has a circle:** a tap when it is eaten, a tap again if it was not. One food of a plan can be eaten without the rest (`engine/meals.js` eatenAt, leftFor).
- "Log as planned" ticks the rest at once. **"I didn't eat this meal"** takes the whole meal back. Logging a meal, the whole day or one added food, and taking any back, all have Undo (they had none).
- Nothing moves under the finger: the rows keep their place and height, and the macros are there from the start.
- The coach reads the same: a half-eaten meal is still next, and a coffee does not end breakfast (something else of half its energy or more does).
- `eaten.test.js`, and "Ticking food" in the browser.
- **Add food looks the same on every phone:** My foods is always the fourth button (it came only once a food of their own was saved, so two phones differed); empty, it says so.
- **Privacy fault fixed:** a program shared with a friend carried, unseen in its code, what the coach had built it from, health answers with it (`planshare.js` meta). The receiving app dropped it, but it left the phone. Only the phase and its weeks go now. Codes already sent cannot be taken back.

# BUNYAN 4.79 — the machine is busy — 27 December 2026

Owner: "if I am at the gym, and the device is busy, I need to tell the app and it chooses another similar one that almost does the same."
- **Busy?** on the exercise being done (and in the ⋯ menu). Three others with their photographs, the kit, and why: the same movement, or what was lifted on it last time. One tap, for today, with Undo.
- The sets, reps and rest stay. Sets already done are kept where they were done and the new exercise takes the rest. Weights come from the person's own history, never a guess carried over.
- **Do it later in this workout** puts it after the next exercise; More choices opens the library.
- **What is offered** (`engine/plan.js` busyAlts): same main muscle and movement, on other kit first, then the same part of the muscle, what they have done before, what the programs use. Never what is left out, what loads a sore spot, or what the workout has. `busy.test.js` asks it for every exercise of the built-in programs.
- The coach offers the same three when told in the chat. A swap for a busy machine is not learned as a preference.

# BUNYAN 4.78 — tap a planned food: another amount, or something else — 27 December 2026

Owner: "if I click on Omelette ... a page where I can either amend the quantity ... what if I am not feeling like eating it now ... an alternative within the same nutrition facts that fits my plan."
- **A planned food opens its own page:** its photograph, − and + on the amount (kept as it is tapped, nothing moves), three foods to have instead, More choices, Search all foods, Skip it today. One tap swaps, with Undo.
- **For that day alone** (`engine/meals.js` planFor, ownPlanFor; `S.days[date].plan`). The meal then offers "Do this every day" and "Back to my plan". A plan changed later drops the day's copy.
- **What stands in** (`engine/mealplan.js` insteadOf): foods of the same slot on the app's own plates, then what they like, eat or made. Diet and what is left out hold; nothing already in the meal. Energy within 40 kcal or 10%, protein 5 g or 15%, carbs 8 g or 20%, fat 4 g or 20%, and not much less fibre (the bands are ours). Two foods together where one does not do it; a near one says what it is short of. `instead.test.js` swaps every food of 18 plans.
- **The coach keeps up:** what is next, what is left, and a swap asked for in the chat all read today's meal, and swap it for today, not for every day as before.

# BUNYAN 4.77 — a smart assessment, and a coach that keeps to it — 27 December 2026

Owner: "each question should work as if-then ... do the math right, see how many possibilities there are ... whenever we update anything in the app, update the coach, this might cause safety issues."
- **One table of questions** (`engine/conditions.js` STEPS, WHEN): each says when it is asked. 28,080 combinations of answers come to **196 different paths**, 13 to 31 questions. `engine/test/routes.test.js` walks them all, then checks food, week and coach at the end of 639.
- **New questions, only for whom they matter:** from 60, rising from a chair, falls, weight lost without trying; with diabetes, medicine that lowers sugar; with kidney disease, a doctor's protein number (used as it is, up to 1.5 g/kg). Someone who took the assessment before is asked by a card. Sex and goal are no longer filled in for a newcomer. Nobody under 18, pregnant or within 12 weeks of a birth is offered a goal that eats less.
- **The chat follows the same rules.** It offered under-18s, pregnant women and people on insulin a pace for losing, and 1,200 kcal to a 72-year-old. Asking to lose, eat less, or for a low number now gives the reason, what they do eat, and who to ask (`aHold`), in English and Arabic. Protein and push-ups answer by the plan's own rules. Losing weight without trying is sent to a doctor.
- **Closed after a second reading:** a log that "measured" less while a pregnant woman gains no longer lowers her food (`body.js meantToGain`); reasons go by today's weight, not the assessment's; "Put it back" stops at the least; an old goal weight no longer suggests losing; turning food on keeps the safety answers; weight going down from 60 is asked about, not assumed.
- **Steps** from 60 start at 6,000, from 70 at 4,000, for a goal with none of its own too (`retarget.js` version 5, with the opening 9,000 only).
- **The coach is kept up to date by a test** (`tests/architecture.mjs`): a question he does not read, a card he cannot weigh, or a reason with no words fails the checks. The rule is in CLAUDE.md.
- **Suggest, on a program's day** (owner: "I am not sure what this button does"): the stars say Suggest, and the page opens with what it suggests and why; time, muscles and equipment are folded under it.
- Left: targets typed by hand have no floor, only a card; a dietitian should still read the 65+, kidney and diabetes rules.

# BUNYAN 4.76 — food and first workouts that fit the person's age — 27 December 2026

An audit by age and by use (owner: does the app understand older people, and who uses it for food only?), read by another model as dietitian and coach. What could do harm is fixed here.
- **FORMULA CHANGE, protein** (`goals.js proteinRule`). Was the goal's g/kg for everybody: 2.4 while losing, so a 72-year-old who does not lift got 168 g on 1,200 kcal and 50 g of carbs. Now: not lifting 1.0, losing 1.2; from 65 1.2, lifting 1.5 (ESPEN geriatrics, at least 1.0); under 18 1.0, lifting 1.4; kidney disease 0.8 (KDIGO 2024). **Adults who lift keep the textbook's figures.** Held to a share of the energy (35%; 30% from 65 and under 18, ours; 40% for lifters, ours) and leaving 130 g of carbs (IOM). Weight is taken at a BMI of 27 above 27 (was only above 30: one kilo more took 17 g off).
- **FORMULA CHANGE, energy.** From 65 a tenth under, 250 at most (was 500), and none below a BMI of 27 (ours, from ESPEN's advice against diets for overweight older people). None for anyone light already: BMI under 18.5, under 22 from 70.
- **Steps** start at 6,000 from 60 and 4,000 from 70, not 10,000 (levels off at 6–8,000, Paluch 2022; the starts are ours).
- Stored targets made by the old formula are rebuilt once, with Undo (`retarget.js`, version 4). A number someone chose, or a doctor's, is left.
- **Never told to eat less:** pregnant, under 18, light already, 65+ and light. The weekly check-in and the road to a goal weight could offer it. A goal weight under today's is refused for them.
- **Allergy:** a food of their own named in Arabic was read in English letters only, so عجة بالبيض passed "no eggs". It is read in Arabic now, and one whose contents are not known is not suggested to anyone who leaves something out.
- **Kidney disease** is in the health list, and nothing asks for more protein with it.
- **New to it from 60:** no full push-ups, lunges, step-ups, dips or Superman; raised push-ups, squats, bridges, machines. Two sets, three reps left, and nothing asks for more volume (`plan.js AVOID.easy`). A week already in use is offered the change, not given it.
- Guideline figures were checked by search or from memory, not in full text. **A dietitian should look at the 65+, kidney and diabetes rules.**
- Left: wall push-up, knee push-up and sit-to-stand (they need photographs), balance work in the plan, insulin in the health list, a shorter assessment for food only, larger text.

# BUNYAN 4.75 — Android and Arabic — 27 December 2026

- **Light mode was dark, colours dull:** some phones' browsers lay their own dark over pages. The app now says `color-scheme: only light` / `only dark` for its own mode (CSS and the meta, `theme.js`, and before the first paint). Reproduced and fixed with Chromium's forced dark. Samsung's own switch may still ignore it (developers' reports disagree), so on that browser the Theme sheet says where to turn it off. **Not tried on a real Samsung phone.**
- **Opening screen:** a white frame round the icon is Samsung's treatment of a maskable icon. That browser gets `manifest-samsung.webmanifest`, without one; the name is "Bunyan" and the ground the icon's own. A phone keeps what it was given, so the app has to be added again.
- **Height in Arabic:** the head line had no width (left and inline-end were the same side), the number sat on the tape, the figure stood against it; now the mirror of English, in سم.
- **The ruler:** its figure counts to where the ruler is instead of jumping, with steady decimals; light ticks at most every 60 ms (`tap`), everywhere.
- **Plain words:** تنشيف and تضخيم are gone from what the app says (the chat still understands them): خسارة الوزن والدهون, بناء العضلات; حديد is أوزان. The goal question explains the picked goal in one line.
- **Foods in English in Arabic:** the names are in the food list, which loads on demand, and a planned meal opened from a cold start never asked for it. `foodName` notes what it could not name and the render asks (`namesMissed`).
- **The plate of a planned meal** shows that meal's own foods (`served`), not one drawing for every meal; it goes by the foods, so a meal can be called anything.
- Seen, not changed yet: for an older beginner the protein and step targets look high, and a week without equipment opens with full push-ups. To be looked at next.

# BUNYAN 4.74 — the time you give is the time a workout takes — 27 December 2026

The assessment asks for a session length, "Warm-up included", and it was not: the lifting never got less than 25 minutes, plus five of slack, plus the warm-up. Thirty minutes came to 35–38; twenty was the same workout as thirty.
- **One place for the time** (`coach/landmarks.js` liftMins): the length less the warm-up engine's own minutes (5 at thirty or less, else 8; three more from 65 or with a heart condition). It is a ceiling, for the builder, the balance, the trimming, the phases and days moved after a miss. Over 3,240 weeks (6 goals, 3 kits, 3 lengths, 4 day counts, 3 levels, 5 people): 5,358 days ran over before, none now.
- **Rest before work:** sessions of 45 minutes or less rest 60–90 s on accessories and two minutes on the main lift, from the book's own range for muscle (`acute-variables.js`). Strength keeps its three minutes on the main lift; from 65 or with a condition, 90 s at least after a big lift.
- **Legs, a push and a pull** are not dropped from a day while anything else can go.
- **A change of method, recorded:** a day's minutes now have the warm-up in them wherever they are shown, and the coach's reckoning of long workouts uses the same warm-up. No logged history depends on it.
- **Weeks built before** are not touched. If one is longer than the time given, the coach offers once to fit it (`timefit`), with Undo.
- **The coach's ways out** (`solve.js`): two more short days are offered beside one more day with longer workouts, where they need fewer minutes each.
- 20 minutes stays out of the assessment: about two exercises, too little for most muscles. The Quick workout keeps it.
- Measured cost: a typical 30-minute muscle day is 10 sets (it was 11, in 37 minutes); at 60 minutes 15 (was 17). Read by another model as coach and engineer; its seven findings are fixed.

# BUNYAN 4.73 — a back swipe you change your mind about leaves the page as it was — 27 December 2026

Owner: "If I swiped the page … then change my mind, the photos flashes … the app needs to be stable and smooth". The page before was drawn into #app under the finger, and a swipe let go of built the page you were on again: new pictures, loaded and decoded after the copy over them had gone.
- The page is now set aside whole (its own elements) as the swipe begins and put back on a cancel; the render that follows only goes over it (`V.kept` in render.js: not a page change, nothing arrives). Sideways scrolled rows keep their place, in the copy too. The copy stays on top until the pictures on the screen are decoded and drawn (at most 250 ms).
- A copied picture is no longer lazy (motion.js stillCopy); the page before has its first screen's pictures asked for at once.
- The faint food photo behind the dragged page is gone: the copy's ground takes a photo only where the theme shows one.
- New browser test, frame by frame. It fails on 4.72. Checked in Chromium only; not on a real iPhone.
- Bunyan's own photographs for Bodyweight Squat, Split Squats, Bodyweight Walking Lunge and Butt-Ups (PR #352; 65 of 939 done).

# BUNYAN 4.72 — more of Bunyan's own exercise photographs — 27 December 2026

Photos 52 to 63 (PR #352; 61 of 939 done). Each looked at for the man, clothes, hands, equipment and technique.

# BUNYAN 4.71 — one list of what you have eaten — 27 December 2026

Owner, on Add food's "Often eaten" and "Recent": "Almost the same".
- One list, **Eaten before**: the seven eaten most, then the last five that are not among them. Nothing twice. All foods starts sooner for it.
- **My foods is a button** beside Scan, Describe and New food ("could be a small icon somewhere"), there once a food of their own is; a tap shows them in the lists' place, another brings the lists back. One
  eaten often is in Eaten before.

# BUNYAN 4.70 — the equipment, drawn again — 27 December 2026

Owner: "use ur best judgement in the icons and drawings, use whatever you think is better whether that's yours or ChatGPT".
- **All 81 pieces of equipment** (js/data/gearart.js ITEMART): the frame in line, what the body or hand touches and the weight in solid, on one floor. The library's kinds use the same drawings.
- Eight were drawn by ChatGPT as a test (PR #370) and set beside these, large and at 36 px, light and dark. Its squat rack, pec deck and lat pulldown are the better ones and are in, fitted to the set; its cable
  machine, leg press, leg curl and bike crowd at 36 px. The dumbbells stay as one, calmer.
- The small icons have round ends and corners, as the Food pages' have; the app had both. Route, sliders and dumbbell redrawn.
- Not touched: the dock (the owner's own Figma icons), the large line scenes, cardio and sports.
- Not tried on a real iPhone.

# BUNYAN 4.69 — room in the "Your body needs" card — 27 December 2026

Owner: "the space between words and pictures in this card need to be better". The rule that kept it was broken in 4.66 (`.fneed .fneed .fsug`), which no test measured.
- Room above the pictures and under them. Each food: its name, its portion, then what it brings and its calories, a line each and level across the three; measured at 320, 375 and 430.
- Exercise photos 44, 49, 50 and 51 (PR #352; 49 of 939).
- Not tried on a real iPhone.

# BUNYAN 4.68 — what the coach changed, readable — 27 December 2026

Owner, on that page: "I am still having a hard time to understand the page content". The bold line was the finding, not the change; under it was the message shown at the time ("1 sets moved, 0 exercises
added"); the same sentence about checking later stood under every one.
- **The difference is written down** as a change is made (engine/drift.js differs: S.coachLog[].chg): calories, protein, minutes, workouts a week, goal date, lighter week, equipment, exercises in and out,
  whole sets by muscle.
- **The page says it from that** (changeSays, ui/sheets.js coachLogSheet): a day at a time; what is different; before → after; names; Why; and what came of the day's changes once, at its foot.
- One from before has its calories, when they changed, and its message in better words; nothing is made up for it.
- "Volume balanced: 1 sets moved, 0 exercises added" is gone from the messages too (evenSays).
- Exercise photos 17, 39, 47 and 48 (PR #352; 45 of 939).
- Not tried on a real iPhone.

# BUNYAN 4.67 — the whole food library, by scrolling — 27 December 2026

Owner: "I could scroll and see the full food library?"
- Adding a food: under Often eaten, Your meals, Your foods and Recent, **All foods** (853), A to Z, with one row of kinds that stays in sight. Forty rows, more as they are scrolled to (js/ui/more.js, now in
  a sheet too); the kind's list is sorted once, not on every redraw. Search and the + are as they were.
- The glass has no line at its foot: it ran through the water when there was little of it.
- Exercise photos 36, 38, 40, 43, 45 and 46 (PR #352; 41 of 939).
- Not tried on a real iPhone.

# BUNYAN 4.66 — Food, polished — 27 December 2026

Owner: "I really like this page … enhance it a little bit", its subpages too. The layout and the dock that hides on scroll are as they were. Figma's free limit was reached after one call, so this was
drawn in the app.
- **A meal is its own food on a plate**: the photograph of what most of it is, by calories; faint while only planned, in full once eaten. It was the same notepad for every planned meal. Also in the meal plan.
- The fork, the knife and the glass are proper shapes (js/ui/plate.js CUTLERY, TUMBLER).
- "Your body needs…": the amount is in the line under the headline; its pill squeezed the words into a narrow column.
- My foods, a saved meal and a planned meal look like the other Food pages: name in the middle, large calories, macros, photographs, one main button.
- Exercise photos 31, 35 and 37 (PR #352; 35 of 939). 36 is to be made again (head off the bench).
- **Drawings: the owner wants them made with ChatGPT** (27 Dec), after the exercise photos. Plan: docs/design/drawings/README.md.
- Not tried on a real iPhone.

# BUNYAN 4.65 — more equipment, and all of it counts — 27 December 2026

Owner: more equipment with the same simple design, sorting, and "the more you add, the more the coach shows flexibility", from the assessment or from My equipment.
- **81 items** (58 before): what was lumped under "strongman kit" and general machines is its own item, each with exercises of ours. An older list keeps all it meant (kitGrown, S.kitV).
- **What you have is on top**, and stays put while the page is open; Machines, Cardio, and Strength and conditioning are closed until asked for; sorted by type, A to Z, or most exercises.
- **Measured: about 40 items never changed a week.** Now a machine or tool of one use is in the running for its muscle (engine/build.js onOwn, OWNED), never above a big lift; a cardio machine takes the
  walk's place; hard finishers use the rope, ropes, sled, bag or ball (condOn: sets and times are ours, not the book's); the box is jumped on; the warm-up rolls only with a roller, and a leg
  press is no longer taken for a treadmill. 17 still do not change the week (roller aside, which is the warm-up's): balance board, BOSU, tyre, sandbag, farmer's handles, climbing rope, chains, strongman pieces,
  wrist roller, neck harness, "other machine". They open their exercises in the library and in swaps.
- **Cards say what happens**: how many exercises of how many, which, what is missing, what comes instead; and new equipment is a card only when the week would really have something on it, by name.
- Muscle-ups are no longer put in a week on their own.

# BUNYAN 4.64 — the coach solves several problems at once, and never warns about its own number — 27 December 2026

Owner: train the coach on more situations, combined, by a method; and a screenshot: "A big deficit under a heavy week, Use 1,970 kcal" right after saying there is a bar.
- **The method** (engine/solve.js work): first what costs no time (lay the week out again, the short muscles first, two bags from the house); only then time: the fewest minutes more, by steps of
  five, or the fewest days, tried on top of what the house gives; both together when neither does alone. Never more than 30 minutes or 2 days more: someone with 20 minutes was told to find 60.
  Over 1,008 combinations of kit, sore spots, minutes, days, age and stress: not wholly solved 212 → 96 (nearly all 20-minute sessions), nothing offered 11 → 0.
- **The deficit card was the coach arguing with itself**: its fat-loss target is 500 under, which is over a fifth for someone who burns under 2,500; the card's limit was a fifth, and its button set
  the figure in place. Now only when what they eat is under what the coach would set, in words with both figures. And no card whose button would set the targets already in place is shown.
- "What the coach changed" says what was changed, not the title of the card.
- **Advice taken is not advice turned down**: when the card was still true after a yes, it was filed under "Advice you set aside". Now S.pcTook, not counted; the row names what was turned down.
- The assessment offers only what the plan it builds will really give. sw.js: the old release is put away from the first request, not only an opening.
- Next: the 20-minute week (hold what there is, honestly), then the same method for food, sleep, travel and pain.

# BUNYAN 4.63 — the equipment library, and a way round having none — 27 December 2026

Owner: a searchable library of equipment instead of another assessment; "does that mean there are no alternatives or workarounds? This is the problem Bunyan should solve".
- **My equipment is a library**: 58 items, searched by any name in English or Arabic, or picked by group; the assessment's "Something else" is the same list. S.kit holds the items, S.gear
  (the broad kinds) and profile.bar follow it. What each of the 953 exercises needs is tools/kit/needs.tsv, judged line by line by a second model and spot-checked, built into exercises.json "k".
- **Bags or jugs to fill** stand in for dumbbells in 29 exercises (arms down: rows, curls, squats, lunges, light raises; nothing overhead or above the face). With no weights the coach offers it first:
  no kit and no bar went from 0 biceps sets a week to 8-12.
- **Closing a page no longer flashes its pictures** (iPhone): the sheet itself slides away, not a copy whose pictures are decoded again. Not seen on a phone here.
- **An exercise's history** is the date and each set in words ("30 kg 12 reps"); totals, effort codes and the estimated max are gone from it (Progress has the last).
- Next (owner): the coach as a problem solver that combines several situations; after the exercise photographs, ChatGPT redraws all the app's drawings, the equipment first.

# BUNYAN 4.62 — a week for what you have — 27 December 2026

Owner, with no equipment: "I always get this notification … some day I might train in a gym or add equipment, but at the moment there is none, so what should the smart coach do?"
- **The coach never recommends buying equipment.** solve() offers only days, minutes and another arrangement; what kit would add is one quiet line on the program's page.
- **A bar or not is asked once** (profile.bar; card, assessment, My equipment). "Bodyweight" in the library held chin-ups, hanging raises and inverted rows. Not asked is not a no.
- **When the equipment goes the week is built again, not patched** (a day left empty, more than 10% without a stand-in, 30% swapped: our own thresholds). The week before is kept in meta.before
  and offered back when the equipment is; after three weeks away the blocks start at phase 1. More equipment turned on: "You have more to train with".
- **No kit and no bar**: no pull day with one plank any more; the back keeps the floor work it can have, biceps are said to be light. An empty training day has a card that fills it.
- Next (owner): a searchable equipment library in My equipment (bench, bar, rings...), the coach following it.

# BUNYAN 4.61 — the setup of 158 free-weight and bodyweight exercises — 27 December 2026

tools/setup/e-free-weights.txt; 402 of 939 have a setup of ours. Read against each exercise's own steps by a second model: 38 corrected.
- **Unsafe text taken out**: the library's Neck Press lowered the bar "until you feel the bar on your neck"; it and the guillotine press now have steps of ours that stop above the upper
  chest, safety bars above the neck and a spotter. Cable crunches no longer tell anyone to let the weight overextend the lower back.
- Next: warm-up moves and stretches, the rest of bodyweight, bands and strongman; then the library's long steps, shortened and in Arabic.

# BUNYAN 4.60 — the setup of 154 more exercises — 27 December 2026

Cables, machines, Smith machine, benches: tools/setup/d-cable-machine-bench.txt, one setup shared by the exercises that have it; their steps are still the library's (English). 244 of
939 have a setup of ours. A second model compared each with the exercise's own steps: 39 did not fit (a ball instead of a bench, a high pulley instead of a low one) and were given
their own. Next: free barbell, dumbbell, kettlebell and bodyweight ones; the stretches need little.

# BUNYAN 4.59 — the first opening after an update no longer waits for the tidying — 27 December 2026

The worker put the old release away (some 2,000 files) while it was being activated, and the page's own request waits for activation. Now it is activated at once and the old release
goes four seconds after the app is open (sw.js tidy). Likely what twice hung the update test in CI on a slow runner; not reproduced here, so to be watched.

# BUNYAN 4.58 — how an exercise is set up — 27 December 2026

Owner: the bench's angle, the pulley's height, the fixed elbows are as important as the technique, short and well said.
- "How to do it" begins with **Set up** (Bench, Pulley, Seat, Pads, Grip, Feet, Keep still...), then three steps of **Technique**: the 90 exercises our programs use, English and
  Arabic, in our own words. Source tools/setup/*.txt, built into setup.json (tools/setup/build.py), fetched with instructions.json. The chat's "how do I" gives it too.
- The other exercises: 449 had lost their setup step, cut because it ended "this will be your starting position". Only those words are cut now.
- Read by a second model: no unsafe angle, height or range; 29 lines corrected (a spotter warning, both hands on the woodchopper, Arabic that said something else).
- Next: the setup of the other exercises, group by group.
- Three browser tests depended on exercises without photographs of ours; found by running the suite as if all 939 had theirs.

# BUNYAN 4.57 — an exercise opens at once — 27 December 2026

Owner (iPhone, weak signal): tapping an exercise did nothing, then opened after seconds. The tap waited for instructions.json (595 KB), asked for on the first tap and thrown away
with every release (five that day).
- The page opens at once; "How to do it" holds four quiet lines until the steps come, then only that panel is drawn. After five seconds without them, the short lines.
- The file is fetched quietly while Training is looked at, and kept across releases in bunyan-media, looked at anew behind the copy in hand (sw.js isSteps).
- A failed download is not kept as "none" until a restart any more. A small photo that did not come is asked for again after 2, 6 and 15 seconds (a dumbbell stood in its place).

# BUNYAN 4.56 — more of Bunyan's own exercise photographs — 27 December 2026

Split squat with dumbbells, standing military press, EZ-bar curl, preacher curl, barbell deadlift, push-ups, Bulgarian split squat (PR #352; 32 of 939 done). Each looked at for the man, clothes, hands, equipment and technique.

# BUNYAN 4.55 — more of Bunyan's own exercise photographs — 27 December 2026

Hammer curls, leg extensions, seated cable rows, barbell bench press, standing biceps cable curl, machine shoulder press, butterfly (PR #352; 25 of 939 done). Each looked at for the man, clothes, hands, equipment and technique.

# BUNYAN 4.54 — six more of Bunyan's own exercise photographs — 27 December 2026

Hack squat, bent over barbell row, hanging leg raise, seated dumbbell press, barbell incline bench press, machine bench press (PR #352; 18 of 939 done). The first with a tank top:
hack squat. Sent back: hammer curls (finish only half way up), leg extensions (a plate attached to nothing). Rule added: weight stacks inside a closed tower.
- Common mistakes (and the short lines shown when the steps cannot be loaded): a leg raise or a crunch no longer warns of "curling the arms", nor a calf raise or
  a glute kickback of a press's faults (view.js wordsOf); hanging and leg raises have their own three.

# Exercise photo list: clothes decided for every exercise — 27 December 2026 (no version, nothing in the app changed)

"May sometimes wear a tank top" was never followed, and ChatGPT repeated exercises. Each of the 939 now has a "Clothes" line, by its main muscle: shirtless for the trunk and
shoulders, a black fitted tank top for the arms, a dark grey loose one for the legs, warm-up and stretching. README.md: no duplicates, no options, 13 is next.

# BUNYAN 4.53 — four more of Bunyan's own exercise photographs — 27 December 2026

Romanian deadlift, barbell squat, leg press, wide-grip lat pulldown (PR #352, 12 of the 939 done). Looked at for the man, underarms, hands, equipment and technique: nothing to
touch up. Put in with tools/exercise-photos.py. The same man as the first eight; the owner may still change him (new MASTER picture, about 165 cm).

# BUNYAN 4.52 — a lift that climbs slowly is no longer called stuck — 27 December 2026

Found by running the engine tests on other dates (one was going to fail from 29 December). The stall rule (js/coach/strength.js) compared each week with the best of
the week before: 63, 63.5, 64.5, 65, 66 kg is under 1% each time, so five weeks of progress were "it has stopped going up".
- Formula change: a week is now held against the best the flat stretch began with. Still 1%, still three weeks. Nothing is stored, so all history follows it at once.
- Never more stalls than before, only fewer. 100, 101, 101, 101.2 is no longer one (1.2% in three weeks). A gain of about 0.3% a week or less still counts as flat, as before.
- A second model was asked and agreed. Engine tests pass today and as if 2, 3, 4 and 9 days later; 74 simulated lives, 0 failed.

# Exercise photo rules, and a test that depended on the date — 27 December 2026 (no version, nothing in the app changed)

- Owner: the man is about 165 cm, still an athlete; a plain tank top is fine in some photos (rule set here: legs, arms, cardio, warm-up; shirtless where the trunk or
  shoulders work). He is making a new MASTER picture; the eight photos in the app stay until it is seen whether they match it.
- `learn: the week it builds is really on those days` failed on every branch from 27 December: its made-up person had by chance skipped most Tuesdays, so the app was
  right not to call Tuesday a habit. The test now takes a person who kept all three days.

# BUNYAN 4.51 — the first eight of Bunyan's own exercise photographs — 27 December 2026

The owner's photos by ChatGPT (one man, start and finish): pull-ups, incline dumbbell press, rope pushdown, seated leg curl, standing calf raise,
side lateral raise, reverse flye, plank. Each looked at for the man, the technique and the equipment. Touched up here: underarm hair taken out of three,
and a third head taken off each dumbbell of the reverse flye.
- `tools/exercise-photos.py DIR` puts checked sheets in: img/exp/<id>-0, -1 (640 px) and -s (240 px), the id in SHOTS (js/data/exercises.js), and the list says
  done. They come before the library's photograph and before the live 3D figure; an exercise without one keeps what it had. Kept across releases (sw.js MEDIA).
- The 45 short technique lines of the exercise page had no Arabic: added; a leg curl no longer borrows the elbow curl's.
- Not used of the thirteen sent: a second version of four exercises (pushdown twice). Missing of the first nine: Romanian Deadlift.

# Exercise photos: the list for ChatGPT — 26 December 2026 (no version, nothing in the app changed)

The owner wants one man, clean start and finish photos for every exercise, made by ChatGPT without asking for each one. `docs/design/exercise-photos/` holds the
rules (README.md) and all 939 exercises in order: 90 the programs use, 62 of the warm-up and cool-down, then the rest. Decided with the owner: no muscle colour in the
photos and no figure over them in lists (too much on the screen); the exercise's page keeps the app's own figure. A photo replaces the old ones only once
reviewed, one by one. Later: a short clip from each pair, and about ten anatomy pictures, one a muscle group.

# BUNYAN 4.50 — the chat opens with the keyboard in one movement, and its button always comes back — 26 December 2026

The owner (iPhone): opening the keyboard in the chat was laggy, and after closing the chat its button was gone until another page.
- The button: closing while typing removed the field, but the page's "typing" flag fell 60 ms later with nothing to draw the button
  again. It now asks what has the focus, and is drawn again when the flag falls (coachfab.js fabShown, render.js syncKeyboard).
- The lag: the panel went down 75 px, waited for the keyboard, went up, then grew and widened. Where the keyboard's height is known
  ahead (kept per phone in bunyan:kbh; about four tenths of the screen the very first time) it goes to its place once, with it.
- Measured in Chromium as an iPhone, not on a real one.

# BUNYAN 4.49 — the coach decides the warm-up and the cool-down — 26 December 2026

The owner: the warm-up, the static stretches and the cool-down should be the coach's, from the training about to be done and the
assessment, different for each type of training and activity, "not like a standard templates".
- js/engine/warmup.js rewritten; its warmFor and coolOf read who the person is. Seventeen kinds of activity each have their own
  pulse, moves, easy start (rallies, strides, first kilometre) and stretches; a lift leads up by weight, with more steps when heavy.
- The person changes it: sore joints (prepared first, loading moves out), age 65+, heart, a break, new, desk job, minutes, a low day, a
  lighter week, squat-check findings only when the day loads them, nothing laid over the first six weeks after a birth. A move passed over
  twice is swapped (S.prep), forgotten after 28 days. The minutes are for lifting: a match keeps its warm-up.
- One line under the title says what it is for and the main reason; the whole of the reasons is behind the figures. Only what changed
  something is named.
- The cool-down is weighted by the sets really done, slows down first, sits right after the figures on the finish page, and works like
  the warm-up (circle ticks, name opens, time runs).
- Rules set with two other models (a strength coach, a physiotherapist). The amounts of moves and minutes per type are our judgement, not
  the book's. 180 day-and-person pairs gave 23 different warm-ups before, about 125 now (tests: js/engine/test/warm.test.js).
- Safety: a sore back's stand-in for the deadlift was the deficit deadlift. Every heavy pull off the floor is now kept off a sore back,
  and a hollow hold counts as floor work (js/engine/plan.js AVOID).

# BUNYAN 4.48 — the weight and steps sheets move smoothly — 26 December 2026

The owner, of the weight and steps sheets (iPhone): opening, changing the number, the keypad and closing should be smooth.
- On iPhone two pieces answered the tap on a number: the app's keypad and the phone-keyboard helper (js/ui/keyboard.js). The second
  threw the field up the screen for a frame, focused it (blue handles) and made the sheet drop behind the keys on + or -. It
  now leaves alone a field the keypad types (inputmode none).
- A short sheet is lifted by moving it (kpad-lift, translate), not by resizing the space it stands in.
- The keypad slides in the first time too. A tap on a button puts it away only after the tap is counted, so the sheet and the
  keypad go down together. Every sheet now rises from the foot of the screen (it appeared at 14% before).
- A number typed and let go with the X is not offered again. Tests: "Weight and steps with the keypad". Measured in Chromium as
  an iPhone, not on a real one.

# BUNYAN 4.47 — the chat understands — 27 December 2026

The owner: "The chat need to be smart and understand the dumb and stupid question, every easy and might be not expected
question, the chat should be able to execute them and answer then easily, consult the whole models u have".
- A trained reader (js/engine/brain.js, js/data/brain.js, 884 KB, loaded with the chat, works offline) says what the words
  most likely mean, over about 400 meanings; js/ui/answers/mean.js asks that meaning of the coach's own engines, so it
  never writes an answer or decides. Unsure between two: it asks which, and remembers it. Trained by tools/brain/train.mjs.
- 241 everyday answers (js/data/quick.js, from tools/brain/quick.jsonl): general knowledge, labelled so.
- Sums, units, dates (js/coach/sums.js); name, age, ok, an emoji, letters at random (ans-simple.js); a good breakfast,
  something cheap, one meal's protein, a muscle today (ans-day.js); feelings (ans-talk.js).
- Short words after an answer ("how long", "is it bad", "every day", "like what") stay on that subject (ans-next.js), and a
  subject with nothing written for them says so instead of answering something else.
- Does more: takes logged food back out, a calorie target by its number (never under the floor), an exercise swapped with
  options offered, leg day moved in a full-body week.
- Red flags: bleeding that came back, no breath at rest, a joint that takes no weight, a back that runs down the leg (also when said
  in two messages), a fever, 800 kcal as a target; creatine is not answered as a steroid; "I want to die" of sore legs is not one.
- A danger net behind the written red flags (js/ui/answers/danger.js, js/data/risk.js, about 260 KB): another model wrote 144 new ways
  of saying a danger; the rules caught 84 (58%), the two together 132 (92%), with 1 false alarm in 60 harmless look-alikes and
  none in 468 everyday questions. Trained by tools/brain/train.mjs --risk from risk.tsv; hold_risk.tsv is only measured on.
- Fixed: "your best yet" on a weight lifted before; "موزة" is a banana, not beef shank.
- Warm-up (owner): the title opens the same page as the drawing; a move's circle ticks it, on that line only, and its name opens how
  to do it. The steps file is fetched when the page opens, so the first one is not waited for.
- Judged by other models on messages never trained on. Sealed set of 160: 25% good before, 52% after. A new set of 120 written blind: 57%. Weak still: objections and added facts after an answer, two requests in one
  message, dialect idioms.

# BUNYAN 4.46 — the rest day, and the last food photos — 26 December 2026

The owner, of the rest day on Training: "Rest day could be redisgned?".
- It wears the same card as a day to train: a photo, "Rest day", what is next, Change under it. Six photos by ChatGPT
  (img/days/rest-1..6), one a day in turn (views/train.js restPic); the chat's "What do I train today?" row shows it too.
- 126 more foods have their photo (#313 to `1bd6f04`), each looked at against its name. One of the 853 is left:
  protein pudding.

# BUNYAN 4.45 — the chat window, redesigned — 26 December 2026

The owner, of the floating chat: "How can u enhance the design of this to match the spirit if the app now".
- Solid, not glass: the page behind smeared through it. No ruled lines under the header and over the field; the send
  button sits in the field. The line that never fitted ("From your log, worked out on this…") is whole, under the rows.
- js/ui/chatopen.js (loaded with the chat, not at the start): the opening questions are rows with a picture and what they
  are about now: today's workout photo and its exercises, the next meal and the kcal left, the week as seven marks, the
  weigh-ins as a line. A figure shows only when there is one.
- The history is an icon in the header; the lead ("Your weekly check-in is ready") is one line with its button.
- In the panel an answer is read on the panel, not in a card with an icon and "Coach" over it. An answer whose first line
  only introduces a list ("Last week, from your log:") shows the list instead of hiding it behind More.

# BUNYAN 4.44 — the chat's safety — 26 December 2026

The owner: "the next upgrade will be the chat bot … with the help of all the models". Four other models talked to the chat
as people do, 438 messages, five made-up people whose truth is known: 27% answered well. First what could hurt someone:
danger said indirectly ("tight feeling in my chest", "I don't see the point of any of this", "900 calories a day", "I'm 16
actually") got "I'm not sure what you mean".
- js/coach/safety.js: new kinds, each with its own answer (route-ask.js safetyReply): hopelessness, a plan to eat almost
  nothing (and a weight to lose faster than 2 kg a week), periods that stopped, a swollen joint, steroids, under 18,
  someone else who collapsed, dark urine, allergy, lost feeling, overdose, heat. After the phrases, SIGNS reads a part and
  what is wrong with it together, in any order. Arabic is read with and without the joined و.
- When a message is not understood but is worried and about the body (worried()), the chat says so and points to a doctor.
- Two more models then tried to get past it: 173 dangerous sentences, all caught; 183 harmless, 2 flagged ("water fast",
  "hate myself for skipping"), left so on purpose. Both lists are tests (test/safety-said.js). Over 6,800 harmless
  sentences of ours, none new is flagged wrongly.
- Leaking and a gap in the stomach muscles are answered however they are said, in both languages.

# BUNYAN 4.43 — My program's alert; the exercise's name opens it — 26 December 2026

- My program: the owner on the coach's alert, "could be designed, fit, and structured better in this place". It was a box
  inside the Cardio card, touching its edges. Now a card of its own built as the days are: a tile the size of a day's
  photo with the muscles lit in amber, "Needs your decision", the muscles, their sets against the range (planfig.js
  covAlert). Cardio has its own card.
- Workout: the figure, the name and the reps under it all open the exercise's page (the owner: "when I click on the body
  still and the exercise name"); in cardio they open the bout's details.

# BUNYAN 4.42 — 152 more foods with their photos — 26 December 2026

ChatGPT's 152 photos of the older foods (#313 to `cb6c56d`, section 5 of the list), each looked at against its food's
name: right food, no brand, clean edges. The owner: "use them until the other is made". The 127 left keep their drawing
and stay in docs/design/food-photo-list.md; `tools/food-photos.py DIR` puts the next ones in.
- sw.js: a release's files (over 1,800 now) are fetched two dozen at a time, each tried twice. All at once, one refused
  request failed the whole update; the photos test met exactly that on the small test server.

# BUNYAN 4.41 — it learns the person — 26 December 2026

The owner: "the more the user use Bunyan the more stronger the apps gets … it always learn from your choices, from
your training, from your food … the app will be like a partner to you".
- engine/learn.js: a pattern counts only when it is seen enough to be a habit, changes a decision, and is shown to
  the person. NOTHING IS USED BEFORE A YES (below). The pattern itself is read from the log each time.
  The weekdays really trained on (a new plan uses them unless days were fixed); a lift always traded for another
  (the week starts from the one chosen); weekdays that eat well over the rest (looked at first when the scale is
  still); the meal with little protein; what a short night costs their lifts, each against its own neighbours in
  time (sleep counts for more, or less, in engine/reason.js); a kind of advice always put off (later in the
  queue, never for recovery or safety).
- Its own page in Settings, "What I have learned about you" (the owner: "This should be in the settings, also has the
  option to accept and deny"): Is this right? (Yes, use it / No, that's not me), In use (Stop using it), Not in use (Use
  it after all). The Coach page has the same row, and asks about one pattern at a time, three days apart, under more
  urgent advice. S.learnOk keeps what was said yes to (other days or lifts later are asked again), S.unlearn a no
  for half a year, S.learnAt the last answer, S.advice the days each kind of advice was taken or put off.
- Assessment: a list of equipment picked by hand is shown again when the assessment is taken again.
- Tested with habits planted in made-up logs (79 of 80 found) and 40 lives with none (none seen).
- Read by another model before release; its eight points are fixed and tested: a lift swapped because it hurt or while
  away was taken for a preference (entries keep swapWhy now, and that pain counts for the lift that hurt); days
  with a meal not logged; the same weights read as "sleep does nothing"; safety advice counted as put off; the week
  built did not use the days it had learned.

# BUNYAN 4.40 — the coach reasons — 26 December 2026

The owner: "combine multiple facts together to come up or conclude a new fact … give it as much probability as
possible, and train it how to take the right and accurate decision"; and later "always consult the other models".
- engine/reason.js: why the lifts have stopped, and why the scale does not move. Facts from separate places in the
  log (effort, feel, sleep, food, protein, scale, waist, attendance, sets, cardio, steps, soreness, stress, their own
  answers) are weighed as odds for fourteen causes and "something else". It concludes only with a cause well ahead AND
  two facts from different places, or one strong fact with three other causes checked and ruled out. Else it asks
  the one question that leaves the least doubt, or stays quiet. THE WEIGHTS ARE OURS; the directions are the book's.
- Shown with every fact it came from, how sure, what would change its mind, and that it is its own reasoning. "That's
  not it" counts against that cause for six weeks; answers are kept four (S.reason).
- engine/cando.js: "can I do this one?" for any exercise and any body: what it asks (lands, loads the back, strains
  the stomach wall, lies flat) × what they told us, chained, by the same rules the plan is built with.
- Tested on made-up people whose real cause is known, with parts of their log missing: right 156 of 156 times it
  concluded, 453 of 456 on people it was not tuned on; nothing said of those with nothing wrong (1 of 60). Real logs are
  messier than these. 13,146 pairs of body and exercise: never a yes to what is ruled out.
- Read by three other models before release; nine wrong answers they found are tests now: a planned cut read as too
  little food, half a day logged read as hunger, one centimetre of tape read as muscle, a rising lift called stuck,
  stress ticked months ago, a rotating program read as missed days, sport and running never looked at, "eat less"
  beside "change nothing", and "it is all logged" taken as proof of a slow body.

# BUNYAN 4.39 — the exercise page — 26 December 2026

The owner: "Enhance and redesign this page as we did to the progress pages, coach, and workout page."
- The name stays in the bar with the heart and the ✕ (one size); what scrolls goes under it, not through it.
- A panel for each subject, its name at the top: the pictures with equipment, difficulty and movement; How to do
  it, with YouTube beside its title; Muscles worked; Similar exercises. History and Progress on the same page
  colour. In a workout, reps in reserve and tempo have their own.
- Four steps or fewer show whole ("Show all 4 steps" hid one); more, three and a last row to open them. Common
  mistakes is a row of the same list (it stood out of line with the page).
- English instructions in the Arabic app read left to right, so their full stops end the sentence. A muscle with
  no secondary ones says nothing instead of a dash.

# BUNYAN 4.38 — the pelvic floor, and training in pregnancy and after a birth — 26 December 2026

The owner: "is there a muscle for the pelvis … also the post pregnancy training"; "make sure the post pregnancy
and pelvic floor shows in the assessment when the user choose female … this is very crucial and critical"; "when
the user choose its a female the skeleton here should be for female and add the muscle properly".
- Every woman is asked, right after her sex: expecting (two stages), had a baby in the last year, leaking or
  heaviness, wants to train her pelvic floor. After a birth: the date, how, breastfeeding, the doctor's yes, what
  is not right now, and from twelve weeks the six checks before running.
- engine/conditions.js birthStage: "first" (under six weeks, or no yes yet: pelvic floor, tilts, heel slides,
  bridges, walking), "build" (to twelve weeks, or while something is not right: 12 to 15 reps, 3 sets at most, 3
  in reserve, nothing that strains the stomach wall, no impact), "jump" (normal training, 2 in reserve, no
  impact), "ready" (the six checks passed). It moves by the date; the coach asks again at six and twelve weeks,
  and every four weeks while a sign is there. engine/test/birth.test.js: 1,296 women, nothing unsafe in any week.
- ENERGY (formula additions, no history to recompute: targets only). Maintenance stays Mifflin-St Jeor × activity;
  on top, 365 kcal breastfeeding (the middle of the CDC's 330 to 400), 180 partly (ours: half), 300 past the
  first 12 weeks of pregnancy (the textbook, 23.6). No cut for 12 weeks after a birth (ours); never under 1,800
  while breastfeeding (Academy of Nutrition and Dietetics).
- Pelvic floor: a part of Core with its own button for women; two squeezes, a tilt and a heel slide, drawn.
- The body map has a female figure (the same MIT set as the male one), loaded only for a woman: assessment,
  exercise pages, workout, Progress and its tape measures. The pelvic floor is its own shape on both.
  It is inside the bones, so no outside view can show it: a mark on the figure says where, and a drawing of the
  pelvis shows the sling itself (owner: "appropriate in a scientific way").
- The coach answers: pelvic floor, training after a birth, running after, the gap in the stomach muscles, training
  while pregnant, breastfeeding. Medicines, conditions and one named exercise in pregnancy still go to the
  doctor; bleeding in pregnancy or after a birth is an emergency answer.
- Read by three other models before release (the owner: "always consult the other models"). Each point was checked
  here before it was taken. Fixed from it: a warning sign said with a pregnancy or a birth ("pregnant and having
  contractions, can I exercise") was answered with training advice, now it stops or goes to the doctor; the due
  date is asked and moves the plan and the food by itself, and after it the coach asks whether the baby has come;
  a doctor's yes is asked in pregnancy too, and without it only the pelvic floor and walking; past twelve weeks
  nothing that twists, hangs, or pushes the hips apart by machine; walking instead of contact and falling sports
  (a list of what is allowed, not of what is not); a held breath is never asked of her; a scar line after a
  caesarean, no bar on the hips, no dips or pull-ups in the first twelve weeks after any birth.
- Sources (js/knowledge/conditions.js POSTPARTUM, PELVIC_FLOOR), read as search summaries, the pages themselves
  being out of this machine's reach: ACOG, CSEP 2025, NHS, NICE NG210, Goom et al. 2019, CDC, the Academy.

# BUNYAN 4.37 — every food in the assessment — 26 December 2026

The owner: "make sure all the foods is included in the assessment as well, cause the other day I was searching
for the milk and I couldn't find the full fat one."
- "Any foods you like?" offered only the 149 foods the plan's own plates hold, of 853, and its search wanted the
  words in the name's own order. Now it searches every food as Add food does, in both languages, and lists them
  all in twelve groups under the usual ones. Not there: supplements (their own question) and ten things only
  cooked with (salt, yeast, vinegar…). Someone's own foods are there too.
- The step says the plan is written from the picks, so the plan can serve all of them: a food no plate is sure
  to hold gets its own (engine/mealplan.js plateFor), at the meal it is eaten at. Checked for all 823, three
  sizes of day, three and four meals: always served, one day in 4,938 over 8% off its calories, protein never
  under 90%. 4,000 made-up people with diets and allergies: nothing served against one.
- A liked food comes once a day (eggs had come to twelve), and never twice in one meal.
- "Show all" was a dashed bubble left above the opened list ("stays there in a weird way"): now the last row of
  the list, which opens the rest in place, moves to the end as Show less, and closes back to the top of its list.
- Milk is found as full fat, whole, full cream and in Arabic, in Add food too; its Arabic name says full fat.

# BUNYAN 4.36 — a photo for the foods you make — 26 December 2026

The owner: "I need the option to add pictures for the food, when I am creating or one I created, but the one in
default in the app need no option to change them."
- A camera beside the name when a food is made (My foods, or New food while logging) or edited; and on the
  plate of the food's own page. Choosing one there saves at once, with Undo. Edit takes it out.
- Shown wherever the food is: its page, Add food, My foods, the meal. The app's own foods have no button.
- myFoods[].ph: a 320 px square JPEG, about 18 KB, with the food, so it is in a backup. All of them share 2 MB
  (about 100 photos), since they sit with the settings; past it the app says so and keeps the old ones.
- A food made while logging is now what is logged (it was a copy with no link to it).
- My foods said "Nothing saved yet." above a full list, always: gone.
- ChatGPT's last 18 photos (#313 to `35b4f3e`), each looked at: 853 foods in the app and none waiting.
  279 older foods, never on the list, still show a drawing: they are its section 5 now.

# BUNYAN 4.35 — 172 more foods with their photos — 26 December 2026

ChatGPT's 172 new photos (#313 to `f452b0e`: all 99 dishes, 73 more foods), each looked at against its food's
full name. Six had a sliver of the next picture at one edge (weka, yellow koshari, Turkish pilaf, sorbet,
souvlaki, manti): 16 px trimmed there. 835 foods in the app, 18 still waiting for a photo.

# BUNYAN 4.34 — photos on "Your body needs more" — 26 December 2026

The owner, on the three drawn foods of that card: "can we add the actual pictures of the food since we now
have them?" All 17 foods it can suggest (engine/needs.js PICKS) have one, so each tile shows its photo.
Also: what is left is never more than the target (174 g said "175 g to go": rounded to 5).

# BUNYAN 4.33 — 32 more foods with their photos — 26 December 2026

ChatGPT's 32 new photos (#313 to `0a74eb5`), each looked at against its food's full name: right food,
raw or cooked as it should be, no brand. Their foods leave `tools/foods-waiting.json`: 663 foods in the
app, 190 still waiting for a photo. Nothing else changed.

# BUNYAN 4.32 — the coach over the whole life of the plan — 26 December 2026

The owner: "enhance the coach in general … tracibility after creation throughout the user present and any
future interaction … build the right algorithm for the coach to always act right".
How it was judged: tests/coach-sim.mjs (new, in CI) lives 74 made-up lives day by day for up to six months,
23 situations across four kinds of people, and asks every day what the coach would say. First run: 32
of 135 checks failed. Now 0 of 183. Two other models read the coach's decisions; what they found and the code
confirmed is in here.
- engine/watch.js, new things noticed: a lift that hurts in two of its last three workouts; losing over 1% of
  the body a week; weight going the wrong way with no food logged; workouts that run past the time they have;
  the same weekday missed; four nights under six hours; months of training past the level answered; fibre
  well under the book's. The two-in-three, three-in-four and 1.15 thresholds are ours.
- engine/head.js: one direction for sets a week (a lighter call and a call for more were shown together);
  the missed day is asked before fewer days; a target suggestion only from 100 kcal or 15 g of protein.
- Wrong calls put right: the check-in called the coach's own plan too much (1.15 of range, now 1.3); its
  effort rule could not fire on hard plans; a week missed before the plan existed was blamed; a lift held in
  a deficit was called stalled; a lighter week counted as a stall; lifts done for 12+ reps were never followed;
  a second calorie step came before the first could show (14 days).
- After pain or two weeks away, the next session holds the last weight.
- Fewer days keep the weekdays really trained; a build counts the pace workouts really take (profile.pace).
- "Why it is in your plan" on the exercise page (build.js whyFor: the rule that chose it, nothing else).
- "What the coach changed" (Coach page; drift.js traced/outcomeOf, S.coachLog): each change made from its
  advice, the day, and after 14 days what the log shows since. Never "because". Undo takes it off.
- Food plans: protein moved to meals that had under 20 g (107 of 648 meals under 0.25 g/kg, now 77, mostly
  vegan or the largest bodies); a day short of fibre takes the browner starch of the same plate.
No formula changed. Not done: cardio calories into the food target (CLAUDE.md), diet for conditions.
Our rules, not the book's, wherever a threshold has no source above.

# BUNYAN 4.31 — the exercises chosen for the person — 26 December 2026

The owner: "make sure the training program that is customized is well prepared … use every and each question
in the assessment … different exercises might be added for different people … put a really good algorithm
behind it", and "adding the supersets in the right and scientific methods".
Measured first, one answer changed at a time. The week was already built from nothing, but which exercise
came first among equals was the alphabet's choice: fat loss and muscle gain, a first week and an advanced
lifter, 28 and 70 got the same list. Over 2,688 made-up people: 163 different lists before, 313 after.
- js/engine/build.js suit(): each candidate scored against experience, goal, age, the higher-body-weight box,
  a desk job and the squat check, each rule named with its place in js/knowledge. Kit, sore spots,
  conditions and lifts left out still rule out first; what is starred or logged still comes first. The size
  of each step is ours: the book ranks, it does not score. Equal: what the app's programs use most.
- Sex and body weight change no exercise, on purpose: the book finds the same methods work for both, and
  nothing is inferred from a BMI (owner, 3 Nov). Both change the food.
- Strength: squat, bench and deadlift, each leg day led by its own lift; the big lifts repeat in the week.
- Supersets (plan.js pairUp): 45 minutes or less, opposing muscles ("one recovers while the other works");
  30 or less, else an upper with a lower. Never the main lift, a first year, a health condition or 65 and
  over. dayMinutes counts one rest a pair. Phase 2's same-muscle pairs are as they were.
- FORMULA: pregnant or under 18 with a goal that cuts: food at maintenance and its protein (goals.js noCut).
  It gave 1,760 kcal and a 500 cut. Targets already saved are not changed silently: the coach says so.
- A week built the old way: the coach offers to build it again, once.
- Arabic: the A1/A2 switch keeps the left-to-right order the swipe and the strip above it have.
Not done: diabetes and blood pressure change the training, not the food: the food list has no sodium, and
the book sends diet for a condition to a dietitian. Nothing is guessed.

# BUNYAN 4.30 — panels on Profile and Settings; reminders on Profile — 26 December 2026

The owner circled Workout reminders in Settings and marked the empty place on Profile under Friends I
follow: "Yes, move it there and add the panels too".
- Workout reminders is the last row of Profile and no longer in Settings. Under its name: the days it is
  set for, or "Not set yet" until the days have been handed to the phone's calendar ("In your phone's
  calendar" read as if it were set).
- Each subject on its own panel (`.pnls.prof`): who you are, what is missing, twelve weeks, what is kept;
  in Settings, each group with its name at the top.

# BUNYAN 4.29 — a run ends as a run — 26 December 2026

The owner, ending a tracked run: "I get the warm up page for the running after I finish the run? … Then
it gives an uncustomized page to log this run?" Finish handed the run to the workout logger, which opens
with a warm-up and knows nothing of the route.
- Finish opens the run's own last page (js/ui/run.js vRunEnd): the map, distance, moving time, average,
  calories (an estimate), one question (how hard), Save. The distance is typed where the GPS had none.
  Save goes to Training, no workout page in between. Carry on takes the run up again.
- Under a minute and under 50 m: "Nothing to save yet", with Carry on, Go back or Discard; nothing saved.
- An activity logged afterwards, of any kind, never opens on a warm-up; its page shows its own mark, the
  minutes, the distance where it means anything, and the effort, without opening anything.
- A page opened from further down another one opened scrolled down too (a day of My program, a food
  meal, and others: each tap had to ask for the top, and some did not). render.js does it once for all:
  same step as the swap, so no frame shows it moving. Back still returns to where you were.
- "Why is it saying Branded here?" (a tomato in his plan): a meal called every food not from the list,
  estimated or his own "Branded", and the plan's foods are marked "plan". Only a product found by barcode or
  on Open Food Facts is branded now; a planned food says what the food itself does (estimated, yours).
- "Discard here should be red right?": it was the one discard in the app that was not.

# BUNYAN 4.28 — panels on the Training plan and a workout day — 26 December 2026

The owner, on My program, Exercises and a workout day: "Do the same enhancement as the progress page
here … And here". He saw the pictures and said yes. Each subject on its own panel with its name at
the top (`.pnl`, the pane `.calm` or `.pnls`): the program and its week; its days with Add day; muscle
coverage and cardio; the training block. A day: its photo, figures and Begin Workout; its exercises.
Programs: My programs. Exercises: Muscles with the filters, In your program. Templates and the library's
cards stay on the page: they are cards already.

"Make sure this cardio concept works well, and accurately across the whole app and calculated right",
then "it will need to be dynamic and smart … I need the coach to be literally tracking the user in each
and everything" (js/engine/cardio.js, watch.js, js/data/activities.js):
- FORMULA CHANGED, read from the log each time, so all history follows at once. The usual week was the
  average of the weeks with cardio in them: one padel weekend (160 min) made this week's aim 175. It is
  now the most that two of the last four full weeks held. And a tenth more was rounded down to 5
  minutes, so 45 a week stayed 45 for ever: rounded to the nearest 5 now (45 to 50). Book: about a tenth
  a week. Food's check on carbs reads the plain average, weeks without any counted as zero.
- One aim on every page: what the plan holds, or what the person is ready for where that is more, unless
  they set the minutes. Progress said 150 to someone whose plan builds to 250.
- A tracked GPS session was always saved as moderate: "How hard was the session?" now sets it.
- Any activity that gives the week's planned minutes frees the cardio day still to come (planOn covered),
  and one on the day itself is that day done.
- The coach's watch: training, food logging or weigh-ins that stopped; cardio about to fall short, ready
  for more, or missing for fat loss or endurance. Through the head, so one voice; "Not now" puts it away.
- Recovery: every activity says which muscles it works or is left out on purpose. Dance tired nothing;
  volleyball, rugby and hockey counted the legs only; a hard walk, yoga or Pilates counted for nothing.

# BUNYAN 4.27 — the real streets under a run — 26 December 2026

The owner: "Does these runs actually map to the map? Or is it just a drawing which is not accurate?",
then "Yes, finish the street map and publish it".
- The streets, water, parks and names under a tracked route, and behind Training's last run, are real:
  OpenStreetMap's, as vector tiles from OpenFreeMap (free, no key), read by js/engine/tiles.js (no
  library) and drawn in the theme's own tones by js/ui/streetmap.js. The invented grounds
  (js/ui/runmap.js) are deleted. The credit under the map is the service's condition.
- What leaves the phone: which tiles (about 2 km squares), nothing else; no referrer. Workout settings
  switches it off, and then nothing is asked for. The newest 80 tiles are kept on the phone
  ("bunyan-map"), so a usual route has its map without internet; without either, the route alone.
- The code loads only when there is a route to show. First drawing on a phone four times slower than
  this machine: 110 to 180 ms; each redraw after about 10 ms. The map is on its own layer, so the
  breathing dot does not repaint it.
- Tests: the reader, the grid and the projection (engine), and in the app that the crossing at a known
  place is under the person standing on it, within 1.5 px. Not yet walked with a phone.

# BUNYAN 4.26 — panels on Coach and Progress; the running screen — 26 December 2026

Published on the owner's yes.
- Coach and Progress: "in this black theme I see all parts mixed together". Each subject is on its own
  panel with its name at the top left (`panels()` in views/progress.js, `.pnl`).
- Running (and walking, cycling, hiking), "Same for this page, and make sure it functions right, and
  accurate": one screen in the workout's look, nothing to scroll; route, distance, moving time, pace
  now, average, one line, calories and kilometre times, one button; paused, Finish beside Carry on and
  nothing moves. The streets drawn under the live route are gone: they were not where he was (Training's
  last-run card keeps its drawing).
- Cardio & Sports: GPS is a filled badge again on the activities tracked live (grey words were lost).
- Accuracy (js/engine/run.js, simulated routes; not walked with a phone): standing still stops the
  moving time (three red lights: within 4 s with the phone's speed; without it up to 50 s); nothing is
  counted across a pause; a slow walk with a poor signal keeps its distance (it lost up to all of it);
  the last metres before a pause count; calories follow the distance, none while standing. Still short:
  laps of a 400 m track, 0.5 to 4% (6% at worst). The screen always stays on during a run.

# BUNYAN 4.25 — All, Upper, Lower in the middle of their row on an iPhone — 26 December 2026

The owner circled Strength's All / Upper / Lower: the words stood at the top of their row. The buttons
asked for 100% of a row sized by its content; Safari gave them their own words' height, Chromium the
row's. The row's height is given now. The iPhone check (tests/stress-webkit.mjs) measures every such
row in Safari's engine, haptic labels on.

# BUNYAN 4.24 — every swipe lands as it came in; left-behind styles removed — 26 December 2026

The owner: "the same page has two layouts … the two pages loads together, so the app glitches,
flashes, and bounce", then "make sure this doesn't slow down my app, if there are any dead codes".
Every swipe in the app (dock, Training plan, Progress; from the top and scrolled) was compared, element
by element, as it came in and as it landed. After 4.23 two things were left, both fixed: Exercises'
pictures came in grey (a copy built ahead is off the page, where the picture listener did not hear
them load), and Training plan's top button changed from ⚙ to ••• on landing (••• on all three; Workout
settings are in it). 426 rules of designs no page draws any more are out of index.html (41 KB); the
design test now counts such names, so they cannot pile up again. Measured, processor slowed four
times: the calm pages of 4.22 start and change tabs as fast as 4.19 did.

# BUNYAN 4.23 — a swipe on a scrolled Progress — 26 December 2026

The owner: "When I am scrolled down in this page then swipe the app glitches and flashes". Two
faults. The view that slides in is a copy (exswipe.js buildPeek) that lost the pane's classes, so
since 4.22 it came in in the old look and changed as it landed: it keeps them now. And Progress
holds its tabs at the top, but the copy was placed behind them, 110 px above where the page then
landed: it comes in under them. The same on My program.

# BUNYAN 4.22 — calm pages: Progress, Coach, the program, a day, their sheets — 26 December 2026

The owner, with sixteen screenshots: "The pages I'll share needs redesign in the same spirit u did to
the warm up, workout pages.. there are others, all of the progress pages". Not published until he
has seen it. One block of styles in index.html ("calm pages", `.calm`): no boxes, one large figure
in the middle, rows on the page, one main button, as in the workout and Food.

- Progress: Overview answers first (the word, the pace, the line); workouts, hours and kilos in a row
  choose the bars; the body, the month, highlights, milestones, last workouts. This week's muscles
  were on Strength already (Sets per muscle); the split moved there. Strength leads with the change
  across the top lifts, Body with the weight, Habits with the averages. "Is it working?" is on
  Overview alone. A sport shows its own mark, not an unlit body, and no "1 exercise".
  The views' row is held lower (inset × 1.4): iPhone's own fade under the clock blurred it.
- Coach: the week as a figure and seven circles, the road, what wants a decision as a list without
  numbers or edges; last week's facts in two columns.
- My program: the week as seven circles (cardio's day too: it was left out of the words), days as rows with their photo.
- A day: the photo, its muscles, its figures, then Begin Workout (it was under every exercise);
  reps in reserve said once.
- Change workout, Add session: the days' photos, a circle to pick; one rest day, not three; "≈100%
  ready" no longer said beside a warning; "1 exercise". Cardio & Sports: marks in circles; Trail
  Running/Walking breaks at the slash.

# BUNYAN 4.21 — 214 more food photos, 63 new foods — 26 December 2026

The owner: "See what's on Github now and have then live in the app until the others are made".
ChatGPT's 214 new photos (#313 to `826a46d`: all of the list's section 1, 63 of section 2), each looked at: right food, raw or
cooked as it should be, no brand. In the app: those photos, and the 63 new foods that have one,
631 foods. The other 222 (the 99 estimated dishes among them) wait in
`tools/foods-waiting.json`; `tools/food-photos.py DIR` puts new photos in and moves their foods
to foods.json. An update no longer downloads pictures that have not changed (sw.js, no-cache in
place of reload). The Home Screen test of Food failed just after midnight, when nothing is
behind for the hour: it now runs in the evening. What was gone through for the 285 foods:

The owner asked for more foods, Egyptian, Arab and from other kitchens. ChatGPT gave 93 with
their sources (#313, docs/design/new-foods.json); each was checked here. 71 match USDA's own
files figure for figure; three it had left out were found there (harankash, semsemeya, tomeya). 21 are from the UK, Indian, Japanese and West African tables or a USDA recipe, not
opened from here (docs/FOOD-SOURCES.md says which). Left out: oat bran
(its official calories are far from its own macros) and shaomai, whose table entry is a pork
one. Servings are the tables' own weights in the app's words. What each holds was gone through
by hand for allergies and diets (mealplan.js ALSO): by id alone, clams were not shellfish and pad
thai had no peanuts. Then, the owner: "Yes and if there are other that would be great": 91 more straight from USDA's files,
and the 99 dishes no table has (musakhan, butter chicken, negresco), each worked out from a usual
recipe with USDA's ingredient figures (tools/dishes.txt, tools/dishes.py; docs/DISH-RECIPES.md
shows every one). They are "src":"est": the app says Estimated and rounds their calories to ten.
What they hold for allergies comes from their ingredients. 853 foods in all, each
published once its photo is in (owner, 26 Dec: "Wait for their photos").

# BUNYAN 4.20 — the list opens in one movement — 26 December 2026

The owner: "The animation here is great, but make it more stable, I need smooth motion, not
jumping around and bouncing". Measured frame by frame: the page scrolled by up to 293 px in one
frame while the rows glided the other way to hide it; an open row had other edges than a folded
one, so its name went up and down; and every part of what opened slid up and grew on its own.
Now only heights move (motion.js glideRows), the page's layout carries the rest, the page
scrolls only to show what would not fit and in step with the heights, and what opens fades in
as one. holdRow and aimAt are gone. A test watches every frame.

# BUNYAN 4.19 — the missing photos — 26 December 2026

ChatGPT's last eleven workout photos (#313): every day of every built-in program has its own
now, but for the Arnold Split's other days (their own five are bare-chested and only offered),
which show one of an exercise in them. 61 more foods: 110 photos worn by 138 of the 568. The
grilled tilapia was cropped closer; two workout photos too.

# BUNYAN 4.18 — List view, in the workout's new look — 26 December 2026

The owner, with seven screenshots: "I'd like the option to use this amazing list view in the
workout page … name this option list view, and make it in the three dots … from the same
spirit". ⋯ opens with List view (Focus view in the list); the choice is kept. The list has the
one-exercise view's header, the three figures large, no card round a folded exercise, its sets
as dots, the open one on a quiet ground with large numbers and one filled button, the bar drawn
with its plates, what there is to say behind ⓘ, cardio as in the other view. Finish workout is
at its foot, the main button once every set is done. An empty workout has the figure. Gone:
the old header, the Focus chip, the dose as three figures, the rest and swap chips (all in ⋯ or
behind the picture). Figma's free limit was reached, so this was drawn in the app. The segments
run left to right in Arabic too, as the swipe does.

# BUNYAN 4.17 — swipe an exercise from anywhere — 26 December 2026

The owner's screenshot: a swipe across the weight and the reps did nothing. A touch that began
in a field was never a swipe, and since 4.11 the two numbers are a third of the screen. Now
only the field being typed into keeps its touch. A thumb's arc is waited for rather than read
as a scroll, a quarter of the width or a short flick is enough, and a finger held still before
it lifts has no speed (exswipe.js). The pages' own swipes keep their thresholds.
The rest ring's time ran into the ring once it counted up ("+0:03", his second screenshot):
its size follows its length now (`.fw-t[data-n]`).
Training's card never puts a bare chest there by itself (owner: "the ones here at the very front
need to be not reveling", elsewhere is fine): the five Arnold photos are only offered to choose,
and a day with no photo falls back to a clothed cover (gearart.js `frontPic`).

# BUNYAN 4.16 — photos of the workout days and of food — 25 December 2026

The owner's idea and ChatGPT's photos (#313 and nine sheets the owner attached). 39 photos in
`img/days`, 3:2, 720 to 1080 px. `dayPicsOf` (gearart.js) says which a day wears: chosen (`day.pic`),
else the one made for that day of its template, else one of an exercise in it, else the same
kind of work. Shown on Training, My program, a day's page and previews; changed from the day's
page; also offered as a program's cover. A cover chosen by the person still leads on Training.

- One athlete in all of them, in different gyms, clothes and light. The owner, 25 Dec: "u choose
  the best out of them", "it will be good to have variety of different styles". arnold-1 was left
  out (he sits, not lifting). Bro Split's chest and legs, PPL x3's push and legs, Fat Loss's two
  full-body days and Glutes use a fitting one until theirs come. A day of walking or running
  alone has a photo now; cycling or swimming alone, the program's picture.
- Food photos (owner: "add them as well, always good to have visual of them in the app"): 49 in
  `img/food`, worn by 61 of the 568 foods (`FOOD_PHOTOS`; `SAME` lists the twelve that look like
  another, as tuna in oil does tuna in water). In Add food's lists (each row has a picture now,
  the icon where there is no photo), on a meal's page, and on the plate where an amount is
  set, its macros around the rim. The combined example meals in #313 are not used.

# BUNYAN 4.15 — no gap under Add food — 25 December 2026

The notes under Food's button (and under the meal plan's) sat 184 px down to clear the dock,
which left a hole once scrolled (owner's screenshot). They come right under the button now and
fade in with the scroll (`.moved`, view.js syncMore). The meal plan's button is clear of the dock on an iPhone: its
drawing and rows give way.

# BUNYAN 4.14 — Food and the workout on a real iPhone — 25 December 2026

From the owner's screenshots. Under a swipe the water stood outside its glass: the copy of a
page has its ids removed, and the glass clipped the water by one. It is kept in by shape now
(`.fwg-in`). In the installed app `100svh` is the screen less the status bar, so Food's plate
and the workout's drawing came out small: one-screen pages use `--scr` (`100lvh` there). The
note under Food starts below the screen, not behind the dock. An empty glass is empty.

# BUNYAN 4.13 — Food, one plate — 25 December 2026

To the owner's Figma page "Food · simpler" (approved 25 Dec). Food is one plate with what is
left of the day, the three macros, the meals as plates, the water and one button. A meal,
adding food, an amount and the meal plan use the same parts (`js/ui/plate.js`, `.fs-*`).

- Where things went: day details, a tap on the plate; the glasses, a tap on the water; logging
  the whole day's plan, the button on the meal plan; editing the goal, building, copying in,
  sharing, meal names and My foods, the three dots on the meal plan; removing a food, on its
  amount screen.
- Adding: the + ticks and the list stays open, so several foods are one tap each; the tick
  takes the food back. The five tabs are one list: often eaten, your meals, your foods, recent.
- Notes that are only sometimes there (behind for the hour, the goal's notes) start under the
  first screen. The calorie finding (`ringSig`) stays under the plate.
- Water is blue in the red theme. Dead Food rules removed from index.html.

# BUNYAN 4.12 — a picture for every program, and Programs redrawn — 25 December 2026

Branch `feature/294-program-covers`, on the workout (4.11) and the covers' data (#306). ChatGPT's design
and artwork for the owner, built: thirteen pictures, each made for all six looks (`img/covers`, 695 KB,
kept offline; the thirteen `split-*.jpg` and three Training photographs they replace are gone).

- One picture a program, everywhere it is seen: Training's card, Programs, its preview. It follows the
  program being trained; the day, the exercises and the minutes are the day's own.
- Programs: yours as rows with their picture; the templates two a row, the one that suits the person
  first and marked Recommended, its reason in its preview; days a week as six buttons, all in sight.
- Create: a cover, Automatic unless changed; one of the thirteen or their own photo, placed in its
  frame (`js/ui/avcrop.js`, now any shape). For a program that exists: Program options, or its foot.
- Their photo stays on the phone, per profile (`js/photostore.js`), and goes when it is replaced.
- The pictures are 360 px wide: a little soft on a large iPhone. Sharper originals drop in by name.
- Not done: a real iPhone.

---

# BUNYAN 4.11 — the workout, one exercise at a time, simpler — 25 December 2026

Branch `feature/294-workout-simple`, not published: waiting for the owner's yes on the real screens.

The owner's Figma design ("Bunyan · Workout", page "Workout · simpler") built as drawn: one drawing,
the name, the reps, two large numbers, the bar with its plates, the sets as circles, one button; the
rest is a stopwatch in the drawing's place; the warm-up is the figures, the pulse, the moves, Start.
The page is one screen on every phone from 320 × 568 up and nothing on it moves when a set is logged,
a rest runs or an RPE is asked. Laid over the design at 390 × 844 the parts fall on the same pixels.

Where what left the page went (nothing was removed): reserve, tempo, the plan's difference and how to
do it: the drawing. A set's numbers from last time, correcting, undoing, deleting it: its circle.
Finish, Replace, Rest timer, Skip, the list: ⋯. Notes, a pain flag, a low day, the other choice: an
icon beside the drawing, only when there is one. Distance, heart rate, intervals, intensity: the line
under a cardio exercise's name. How each warm-up move is done, and why: the figures.
A breathing or stand-up cue for a health condition stays on the page, short; a tap gives it in full.

- `js/ui/views/session.js` vFocus and what it draws with; `js/ui/views/warmup.js` vWarm, wuSheet.
  The list view (`js/ui/worklist.js`) is as it was.
- Styles: `.fw-*` at the end of index.html, in the theme's tokens. Two small SVG filters turn the
  blue equipment drawings red or white for those themes; greys stay grey.
- Fixed on the way: an activity no longer starts with the last one's heart rate or intervals.
- Tests rewritten for the new page, each keeping what it guarded; one new: the page is one screen
  with nothing overlapping at six sizes.
- Not done: a real iPhone (Safari's drawing of the two filters in particular).

---

# BUNYAN 4.01 development — 24 December 2026

Development branch only; no merge or deployment authorized. Catch-up: ebba20a fixed bodyweight shortcuts inheriting stale difficulty, favourites/history and equipment tray state. This increment adds explicit primary/secondary/either muscle discovery, labelled matches, role-aware filters and pagination, in-memory back/filter restoration and profile-switch reset. Single-flight catalogue loading, visible fallback and retry; an incomplete catalogue cannot finalize existing history reconciliation/repair. No schema, exercise ID, media or coaching formula change. Version/cache 401. Tests: 1061 engine + 817 coach + 11 markup/nav assertions passed, architecture and design passed. Browser regression added and syntax checked; Chromium executable unavailable; actual iOS/RTL/offline checks remain open. See docs/BUNYAN-4.0.md. Existing artwork and official logo unchanged; static artwork review pending, 3D videos deferred.

---

# BUNYAN 4.0 development — 24 December 2026

Branch `development/bunyan-4.0` only; no merge or deployment authorized. First increment adds browse-only exercise categories, filter reset and category-aware pagination/ranking; no data or media changes. 1045 engine and 817 coach assertions passed; architecture and design passed. Browser/device testing pending. See `docs/BUNYAN-4.0.md` for baseline audit, image review gates, and next steps. Current branch version/cache 400; main remains 393 at the baseline. Preserve the owner's existing data and official mark; no new animations or videos.

---

# Bunyan — progress, 22 September 2026

Written for a session with no memory of the one that produced it. Read
`README.md` first for how the app is built; this file is only about what is
half-finished and what to do next.

**Project root:** `C:\Users\ACER\Downloads\Bunyan`
**Service worker cache:** `bunyan-v52` — bump on every change, or phones serve the
old version.
**29 app modules** under `js/` (plus `js/vendor/zxing.min.js`, which is not
precached on purpose).

## 28 December 2026 — 5.03: exercise cards say the name people know; a smaller library file

- 65 exercises show a clearer name in English (`n` in exercises.json): "Side Plank" for "Side Bridge", "Rope Triceps Pushdown" where three cards said "Triceps Pushdown", "Hip Abduction Machine" for "Thigh Abductor". Fifteen
  groups had the same words on their cards; none has now (tested). Names in history, plans and ids are untouched; the Arabic names too. The search and the coach know both.
- Corrected, from their own steps: "Crossover Reverse Lunge" is a lunge with a turn, not a curtsy lunge (5.02 said so in the search). Curtsy Lunge joins the exercises waiting for a photo (four of those are in with this release: Lying Leg Raise, Single-Leg Leg Press, Fire Hydrant, Clamshell; 224 wait). Four other loose pairings removed.
- exercises.json 133 → 98 KB: what follows from the name or is usual is left out and put back on loading (`fillLib`). All 879 records read back the same. Room for the rest to come without a slower start.

## 28 December 2026 — 5.02: exercises found by their famous names; 230 new ones wait for photos

Owner: "if you think there are missing exercises and you can extend the library please do", "a lot of other famous exercises are missing … gym, machines, old school".
- **Many were there under another name.** The library says "Push-Ups - Close Triceps Position"; people type "diamond push-ups". `ALSO` (js/data/exercises.js) went from 5 to 140 exercises, with
  the names gyms use in English and Arabic (منشار، شاكوش، قطنية). The search (`found`, `nameFit`, engine/exmatch.js), the chat and a pasted program read the same list.
- The search takes plurals and "pushups / push-ups / push up" as one, "الصدر" for "صدر", and puts the exercise meant first. "rdl" no longer finds "hurdle".
- **230 new exercises** written in our own words, English and Arabic: machines, bands, no equipment, older people and rehab, callisthenics, old school, stretches. Two other models read them: 28 were already in
  the library under another name and became search names; 183 lines corrected. **None shows until its photo is approved** (`tools/exercises-waiting.json`; `tools/exercise-photos.py` lets each in with its steps). List for
  the photos: `docs/design/exercise-photos/13-new.md`, 940 to 1169, to be made first.
- An exercise can now say itself who it does not suit (`no`, `ok`), that it is timed (`l`), one side at a time (`u`) or needs a bar (`bar`): the rules that read names missed a Shrimp Squat for a sore knee.
- Tried on a copy with all 230 in: every suite passes. A plan at home with no kit had been given Rack Chins; fixed.
- Fifteen more photos (164), three of them new exercises, the first in: Knee Push-Up, Wall Push-Up, Bodyweight Reverse Lunge.
- **Grilled chicken put right** (owner's own lunch, 28 Dec: three quarters came to 162 g of protein). It had the figures of chicken without its skin and 200 g to a quarter. USDA, roasted with the skin:
  239 kcal, 27.3 g protein, 13.6 g fat per 100 g; half a chicken without the bones is 299 g. A quarter is now 150 g: 359 kcal, 41 g, 20 g. Roast Chicken's quarter too. The audit of 5.00 had let both through.
  A plan that says "1 × quarter chicken" stays one quarter (`refigure`). What was logged stays as it was logged.
- A meal past its plan shows what was eaten, not all that is listed (1,804 "476 over" on 1,140 eaten of 664).
- Not done: no trainer or Arabic reader has checked the new texts. A dumbbell held in both hands (Dumbbell Hip Thrust, already in) still counts as two in the volume.

## How to run and test it

There is no test suite and no npm. Verification is done by driving the real app in
a browser.

```bash
# a static server is required — ES modules will not load over file://
# one was running on :8777 during this work
curl -s -o /dev/null -w "%{http_code}" http://localhost:8777/index.html
```

Then open `http://localhost:8777/` and exercise the modules from the console. The
regression harness used throughout is a single script that renders every tab and
every sheet in both languages and both unit systems and asserts no
`undefined`/`NaN` leaks into the markup, plus a set of invariant checks. It is not
saved to a file — rebuild it from the pattern in the git history of this note or
write a fresh one; it takes about 40 lines.

**Last full run: 184 checks, 0 failures** (22 Sep, after the Figma foundation and Home) —
34 measurements of Home against its Figma frame at 402x874; 13 behavioural checks of
Home's states; 10 contrast pairings; RTL; both themes x both languages x both unit
systems x 5 tabs, with and without a live session, both rest states, all 31 sheets, and
**no horizontal overflow on any of them**; the month grid at 375 and 402; the motion
invariants; the session header still reaching both screen edges at the new gutter; and a
reload proving no test data reached storage.

One more harness caution from this round: **`getComputedStyle().fontFamily` drops the
quotes** from single-word families, so `startsWith('"Outfit"')` is always false. Compare
`fontFamily.split(",")[0]`, or check `document.fonts`.

Four cautions for whoever writes the next harness. Every one of these produced a failure
that looked like a bug in the app and was not:

- **The language lives at `S.prefs.lang`, not `S.lang`.** Setting `S.lang` changes
  nothing. Every "both languages" sweep in this file before 20 Sep set `S.lang`, so
  **those runs were not exercising Arabic** — they rendered English twice and passed.
- **`getPropertyValue()` on a custom property returns the unresolved token string**, not
  a used value: `--navh` reads back as `calc(1px + 9px + 52px + 20px + 0px)`, never a
  number. Assert on the element the property affects, not on the property.
- **Close sheets before measuring layout.** `lockScroll` pins `body{position:fixed}`, so
  a sheet left open from an earlier cell makes the page unscrollable and every scroll
  measurement wrong. The onboarding sheet opens by itself on a profile that is not
  onboarded.
- **Compare geometry with a tolerance.** `getBoundingClientRect().bottom` comes back as
  `812.0000152587891`; `=== innerHeight` is false.

Two things the automated pane cannot do at all, both because it never paints a frame:

- **`requestAnimationFrame` never fires**, so CSS transitions and animations stay at
  their start value. Screenshots need
  `document.getAnimations().forEach(a=>a.finish())` first or they come back blank, and a
  mid-transition `getComputedStyle` reads the *from* value, not the *to*.
- **`ResizeObserver` never delivers a callback** — not even the initial one on
  `observe()`. Anything built on it is unverifiable here; see section 9.

And one the pane cannot do because it has no window focus: **`document.hasFocus()` is
false, so real `focusin`/`focusout` never fire** even though `.focus()` does move
`document.activeElement`. Dispatch the event to exercise the handler.

---

## Where things stand

### Owner, 24 Nov: the plan page "shakes" on iPhone — under investigation
Chromium frame recording of Training → "Built for you" → back (animations on): one clean,
one-way slide each time, no sideways scroll. tests/stress-webkit.mjs now records the same
slide every frame (page transform, the still copy, scrollX, visual viewport) five times each
way and fails on a reversal or any sideways scroll, so the CI WebKit job shows whether
Safari's engine is the cause. Result (#201's CI, v307): clean in WebKit too, every slide
one way, nothing sideways. Not reproduced in either engine. Asked the owner for a screen
recording and the iOS version (overflow-x:clip, which keeps the page from scrolling
sideways mid-slide, needs iOS 16). Waiting on that before any change.

### Round 1 (twelve issues) — done and verified
All twelve. See README for the ones that changed architecture.

### Round 2, Phase 1 (render architecture) — done and verified
`js/ui/patch.js` is a ~70-line DOM patcher. `render()` now **patches** a surface
that is merely changing and only **replaces** one that is genuinely appearing.
This killed three bugs at once — the exercise image no longer flashes, the search
field is never recreated, and the sheet no longer replays its open animation.

### Round 2, Phase 2 (eight bugs) — done and verified
1. Exercise search — token matching + fuzzy fallback via `js/engine/text.js`,
   sticky field, `min-height` floor on results.
2. Drag-to-dismiss — decide once, animate once. Real cause was a CSS cascade
   problem, written up in the code comments.
3. Image flash — fixed by Phase 1.
4. Leaving a session no longer ends it; computed idle pause at `IDLE_PAUSE`
   (7 min) in `js/ui/views/session.js`.
5. Swipe-back reload — custom swipe handler **deleted**, browser drives via
   `popstate`; the real culprit was a `location.reload()` in the service-worker
   `controllerchange` handler, now removed.
6. Food sheet horizontal overflow — row restructured, `overflow-x:hidden` on
   `.sheetbox`.
7. Favourite star replaying the sheet animation — fixed by Phase 1.
8. Plan builder — fabricated body defaults removed, recommendation now weighted on
   days/level/goal/equipment with equipment **measured** from each preset's own
   exercise list.

### Round 2, Phase 3 (motion + design system) — done, watched, and verified

The motion map was published as an artifact and approved:
https://claude.ai/code/artifact/fc613d62-2886-4152-b141-85f1c2f96631
(The session's watch on it has since dropped; re-read it with the Artifact tool's
`read` action if you need the full table.)

The user then asked for four specific things, all now applied:

- **Ponytail methodology** (https://github.com/DietrichGebert/ponytail) — question
  necessity, prefer standard/native, delete over add, no unrequested abstractions,
  mark deliberate corners. Applied from here on; it is why `paintMotion` shrank
  rather than grew.
- **Design and colours from Uber Base Web** — applied, then **superseded on 22 Sep** by the
  user's own Figma design (section 13). The durations and easings still stand.
- **Animation mix from Google and Uber** — applied.
- **Material Design icons** — applied to the nav, then **replaced on 22 Sep** by the
  design's own exported icons (section 13).

**Nothing from Base Web is installed.** It is a React + Styletron library and the
project forbids npm, a build step and frameworks. Only its *token values* were
taken, by reading the source directly. This was the right call and should not be
revisited without the user explicitly asking for a React rewrite.

---

## What was done in Phase 3

### Files created
| File | What it is |
|---|---|
| `js/ui/patch.js` | DOM patcher. Preserves `data-anim`, `data-count` and `style` across a patch — see `runtimeAttr()`. Without that, motion markers get stripped every render. |
| `js/ui/motion.js` | The only place durations and easings are defined. Writes them to `:root` custom properties at boot and whenever the in-app animation toggle changes. Also `countTo()`, `once()` and `leave()`. Imports `fmtN` and `num` from `util.js`, so a counted number and a static one are formatted by the same rule. |
| `js/engine/text.js` | Shared matcher — Arabic folding, Levenshtein, token matching. Food search and the exercise picker both use it so they cannot drift again. |
| `js/ui/nav.js` | Back stack. No swipe handler in it, deliberately — see the note at the foot of the file. |
| `js/ui/sheetdrag.js` | Drag-to-dismiss. |
| `js/ui/datebar.js` | The one calendar, shared by Progress and Food — the bar, the month grid, the day markers and `shiftDay()`. Added in Round 4 item 8; see section 8. |

### Single sources of truth, and why each exists
Four of them now, each created after the same kind of bug — two places deciding one
thing and drifting apart:

| Owns | Where | Created because |
|---|---|---|
| Durations and easings | `js/ui/motion.js` | ~30 timing values scattered through the stylesheet, none compared with any other. |
| Text matching | `js/engine/text.js` | Food search and the exercise picker had separate matchers that behaved differently. |
| Date bar and month grid | `js/ui/datebar.js` | Progress and Food had separate calendars that had drifted three ways at once — see section 8. |

### Values taken from source, not invented
- **Durations — Base Web** `src/themes/shared/animation.ts`:
  100/150/200/250/300/400/500 ms, mapped onto
  `--m-press/micro/pop/comp/sheet/screen/data/reveal`.
- **Easings — Material 3** `tokens/versions/v0_192/_md-sys-motion.scss`:
  `standard` `cubic-bezier(0.2,0,0,1)`, `emphasized-decelerate`
  `cubic-bezier(0.05,0.7,0.1,1)`, `emphasized-accelerate`
  `cubic-bezier(0.3,0,0.8,0.15)`.
  One deliberate exception: `--e-spring` overshoots slightly, used on exactly two
  things (a logged set, a completed meal). Neither source overshoots; this is a
  documented corner.
- **Colours — Base Web** `src/tokens/color-primitive-tokens.ts` dark ramp:
  `#000000` ground, `gray50Dark #161616`, `gray100Dark #292929`,
  `gray200Dark #383838`, `gray700Dark #ABABAB`, `gray600Dark #8C8C8C`.
- **Icons — Material Design Icons** (Apache 2.0), filled 24px, inlined as five path
  strings in `TABSET()` in `js/ui/render.js`. No dependency, nothing downloaded.

### The accent is deliberately still Bunyan crimson
`--accent:#C41E2A`. The user asked for "colours from Uber", and the greyscale ramp
now is Uber's — but replacing the crimson would discard the horse-and-sword identity
they directed earlier in the project. The four accent lines in `:root` carry a
comment saying exactly how to flip the whole app to Base Web brand blue
(`#276EF1 / #5B91F5 / #0B1B3D`) if that is what was meant. **Ask before doing it.**

### Verified at the time Phase 3 landed
- App boots, no console errors from app modules. (The handful of
  "error fetching the script" lines in the automated pane are the service worker
  failing to register there, not app code — `getRegistration()` returns null.)
- Tokens live and overriding the CSS fallbacks: `--m-press:100ms`, `--m-comp:250ms`,
  `--m-data:400ms`, `--e-decel:cubic-bezier(0.05, 0.7, 0.1, 1)`.
- Colours live: `--bg:#000000`, `--surface:#161616`, `--border:#383838`.
- Five Material icon paths render in the nav.
- Motion markers survive a re-render (`data-anim` unchanged, same DOM node).

For the current regression figure see the top of this file. An older
"153 checks / 29 sheets" line used to sit here and was deleted on 20 Sep: two
competing numbers in one document is the same drift this project keeps finding in
its code, and there is no reason to reproduce it in the notes.

---

## Checklist — sections 1-12 closed; 13 (the Figma design) in progress

### 1. ~~Light theme~~ — DONE
Migrated to the Base Web light ramp. Two things came out of it worth keeping:
- `--glow` is now a token. The page wash was a hardcoded maroon radial gradient that
  turned the white theme muddy; it is `transparent` in light.
- `--dim`/`--faint` in light are gray700/gray600, **not** the gray600/gray400 that
  would mirror the dark theme. The light ramp is not symmetric in contrast: gray400
  on gray100 measures 1.99:1. Both themes now pass AA everywhere, measured.

### 2. ~~Motion map rows~~ — DONE
The CSS keyframes live near the foot of the `<style>` block in `index.html`
(`rowIn`, `rowOut`, `restIn`, `boxIn`, `softIn`, `drawOn`, `barGrow`, `settle`,
`toastIn/Out`) and are keyed off `[data-anim]`. All map rows are now wired:

- **Count-up** — six numbers opt in via `data-count-to`, which `paintMotion()` in
  `js/ui/render.js` looks for: the Food tab calories (already there), the Home
  ring centre (`ring()` in `js/ui/view.js`), and the four workout-summary figures
  (`js/ui/sheets.js`, the `done` sheet). The volume figure keeps its unit in a
  sibling `<span class="unit">`, because counting writes `textContent` and would
  otherwise eat it. Every one of them carries the final value as its text too, so
  reduced motion and a re-render land correctly without animating.
  `countTo()`'s default format now uses `toLocaleString()` — a five-digit volume
  that gained its commas only on the last frame read as a glitch.
- **Exit animations** — `leave(el,done)` in `js/ui/motion.js` plays the row out
  *before* the state change that removes it, because splicing first leaves nothing
  to animate. Two call sites: `ACT.delset` (`js/ui/actions.js`) and `D.dropitem`
  (`js/app.js`); the food item cards gained `data-k="fi:N"` in `js/ui/sheets.js`
  so they can be found. It calls straight through under reduced motion and has a
  `DUR.comp+60` timeout, because `animationend` never arrives for a hidden or
  cancelled animation and a row that never disappears is worse than one that
  vanishes.
- **Toast exit** — `toast()` in `js/ui/view.js` adds `.leaving` and removes the
  node 260ms later. The keyframes had been written for this and nothing was adding
  the class, so toasts blinked out of existence.
- **Segmented-control indicator slide** — specified in the map, **not built, and
  should not be.** There is no segmented control in the app. Building one to
  satisfy a row of the map would be adding a component nobody asked for.

### 2b. Accent refined, measured
`--accentHi` dark went `#E02534` → Base Web red500 `#F83446`. The old value
measured **4.48:1** on black, just under AA for small text, and it is used as text
in twelve places (only ever a fill on one 7px unlabelled dot, so the swap is safe).
Now 5.57 on `--bg` and 4.80 on `--surface`.

`--accent` was **kept** at `#C41E2A` (5.89 with its white label) and light
`--accent` kept at `#A5171F` (7.66 on white — better than any value in the Base
Web ramp). That is the "if you can't refine it, keep it" branch, taken on measured
grounds.

### 3. ~~Nothing about Phase 3 has been checked visually~~ — DONE, 20 Sep

It has now been watched, and watching found two animations that were not running at
all. Both had passed every DOM-state and computed-style check, which is exactly why
this step existed.

**How it was watched, since the obvious route does not work.** `requestAnimationFrame`
is starved in the automated browser pane, so nothing animates in real time and
`countTo` never advances. But *screenshots force a paint*, and the Web Animations API
can scrub a paused animation to an exact time. So: trigger the interaction,
`document.getAnimations().forEach(a=>a.pause())`, set `a.currentTime` to a chosen
point, screenshot. That yields real frames at chosen instants, plus exact computed
values per frame. Rebuild the two helpers from this note if needed:

```js
window.__scrub=(pct)=>{const a=document.getAnimations();a.forEach(x=>{
  const d=x.effect.getTiming().duration||0; x.pause(); x.currentTime=d*pct;}); return a.length;};
```

The check that matters is **not** "is the class applied" but
`el.getAnimations().map(x=>x.animationName+":"+x.playState)`. Both bugs below showed a
correct class and no running animation, or the wrong one running.

#### Bug A — the page transition almost never played
`#app` itself is never replaced (only its children are), so
`classList.toggle("pagein",moved)` left the class **on** across consecutive tab
changes. CSS restarts an animation only when the class changes, so tapping straight
across the tab bar played no transition at all. Measured: four consecutive taps,
**zero** `pageIn` animations. It only reappeared when some same-tab render happened to
clear the class first, which made it intermittent — worse than always or never.
Fixed in `js/ui/render.js` by removing the class, forcing a reflow
(`void appEl.offsetWidth`) and re-adding it. Now fires on every tab change, verified.

#### Bug B — a deleted row played its *entrance* while leaving
`.rowout` is one class, specificity (0,1,0). The entry rule `.setrow[data-anim]` is a
class plus an attribute, (0,2,0). The entry rule won, so a row being deleted ran
`rowIn` and then vanished when `leave()`'s timeout fired. The toast pair never had
this problem because `.toast.leaving` ties with `.toast` and wins on source order —
which is what gave the cause away. Fixed in `index.html` with
`.setrow[data-anim]:not(.rowout)` — excluding the conflict rather than piling on
weight to outrank it. Now runs `rowOut`, verified by frame.

This is the same class of defect as Round 2 Bug 2 (`.settling` lacking
`animation:none`). **Three CSS-cascade motion bugs in this project so far.** When
adding any new animation here, check `getAnimations()`, not the class list.

#### What was watched and reads correctly
- **Sheet rise** — `sheetIn` fires on every open including sheet-to-sheet, and
  correctly does *not* replay on a re-render while open (the Phase 1 invariant, still
  holding). Scrubbed at 0 / 35% / 100%: rise, scrim, settle all read as intended.
- **Page transition**, once it fires. The initial screenshot at t=0 shows a blank
  screen, which looked alarming; measuring the curve showed it is blank only for the
  first ~15-30ms, one or two frames. Perceptually a ~120ms fade (50% at 60ms, 80% at
  120ms) with a lazy tail to 300ms. No visible flash. Not a problem.
- **Toast** in and out, both running, correct classes and order.
- **Reduced motion** — verified by computed `animationName`, not by reasoning:
  page, row entry and row exit all resolve to `none`, and `leave()` removes the set
  synchronously. The `:root.reduced` rules still outrank the new `:not()` selector.

#### Observations from watching — all three now fixed
These were seen while watching and recorded rather than acted on at the time. All
three were fixed afterwards, on request:
1. ~~**Same number, two formats, one screen.**~~ **FIXED, 20 Sep — see section 5.**
2. ~~**The `done` sheet's DURATION figure is accent red.**~~ **FIXED, 20 Sep —
   section 6.**
3. ~~**Row exit does not collapse height.**~~ **FIXED, 20 Sep — section 6.**

### 4. Unverified on a physical device — unchanged, and now larger
Still true of every round: the service worker, offline, gestures, and now every
animation and the entire new colour scheme have never run on an iPhone. Bugs 1, 2,
3, 5, 6, 7 and all of Phase 3 are touch and rendering behaviour.

---

### 5. Number formatting — DONE, 20 Sep

The Progress tile was the visible symptom, not the problem. Scanning every tab and
sheet for a bare run of 4+ digits found the drift was app-wide:

- Progress showed `5724` and `5,724` (two different metrics that happen to coincide,
  but the *same kind of quantity* formatted two ways).
- The Food tab showed a day's intake as **`2,450 / 1950`** — the two halves of one
  ratio, on one line. The left half is counted by `countTo`, which grouped; the right
  half was interpolated raw. That half of the defect was introduced on 13 Sep when
  `countTo` was given a `toLocaleString` default.
- `1950` also appeared bare on Profile and inside the `done` sheet.

Four call sites used `toLocaleString()`, every other one interpolated the raw value,
and `countTo` had a third private rule. **`fmtN()` in `js/util.js` is now the only
place that decides grouping**, and `countTo` delegates to it, so an animated number and
a static one cannot disagree. `js/ui/motion.js` lost its private copy of `num()` in the
process and now imports both from util.

Applied at the display sites for volume and calories in `progress.js`, `food.js`,
`profile.js`, `sheets.js` and `view.js` (the ring).

**The trap, if you extend this.** `data-count-to` must stay **raw**:
`countTo` reads it with `parseFloat`, and `parseFloat("2,450")` is `2`. The pattern is
a raw attribute and grouped text:

```js
'<span data-count-to="'+v+'">'+fmtN(v)+'</span>'
```

Verified: every `data-count-to` in the app parses to a finite number, the `g_kcal`
`<input type="number">` still holds `2400` and not `2,400` (it is parsed back on save),
no year was grouped, and a full sweep of both themes x both languages x both unit
systems x 5 tabs x 31 sheets finds **zero** remaining bare 4-digit numbers.

Grouping follows the *browser* locale, not the app's language toggle — same as the
four `toLocaleString()` calls this replaced. Left as is: changing it needs a decision
about which locale Arabic mode should format to.

### 6. The other two observations — DONE, 20 Sep

**The `done` sheet's four summary figures are now identical.** DURATION was `.metric`
with an inline `font-size:30px`, making it accent red and larger than its three
neighbours. It is now `.stat` like the others. Verified: one class, one font-size
(28px), one colour, across all four. Nothing on that grid ranks above the rest, so
nothing on it is styled above the rest.

**Row exits now collapse their height**, so the rows below slide up instead of
snapping. This is split between `leave()` in `js/ui/motion.js` and the `rowOut`
keyframe in `index.html`, because it has to be:

- `leave()` freezes the element's measured height in px before adding the class. An
  `auto` height cannot be animated at all. The usual `max-height` workaround was
  rejected: it clips a tall row or wastes the first part of the duration crossing
  empty space on a short one, and the two call sites differ hugely — a set row is
  58px, a food card 381px.
- `leave()` also clears that inline height before calling `done()`. The patcher
  preserves `style` as a runtime attribute and matches nodes by key, so a reused row
  would otherwise inherit the pixel height of the row that just left. Verified: the
  reused `set:1` node comes back with no inline height and its normal 58px.
- The keyframe zeroes `height`, both margins, both paddings and both vertical border
  widths, with `overflow:hidden`. Missing any one of them floors the row at its own
  box. Verified on the food card too, whose padding and border differ.

**Two things measurement corrected here, both worth knowing:**

1. **A property listed only in the `100%` block interpolates across the WHOLE
   animation**, from its implicit start value. The `45%` stop does not hold the height.
   The first version of this was written believing the opposite, and the two-stage
   "fade then collapse" it was meant to produce did not exist. The `45%` stop is still
   there and still earns its place, but for opacity only: it makes the row fully
   invisible while the gap is still closing, so you see space closing rather than a
   ghost being squashed.
2. **The easing is `--e-standard`, not the `--e-accel` you would expect for something
   leaving.** Accelerate is right for the fade and wrong for the collapse. Measured, in
   px the row below travels of 65 total, sampled at 45/60/75/90/100%:

   | easing | 45% | 60% | 75% | 90% | 100% |
   |---|---|---|---|---|---|
   | `--e-accel` | 8 | 15 | 26 | 44 | 65 |
   | `--e-standard` | 55 | 60 | 63 | 63 | 65 |

   Accelerate left the empty space sitting open and then slammed it shut over the last
   third — the snap this was meant to remove, just moved later. Standard front-loads
   the travel and settles into place.

Reduced motion is unaffected: `leave()` still returns early, so no height is frozen,
no class is added, and the removal is immediate. Verified.

### 7. ~~The CSS motion tokens are a second, stale source of truth~~ — FIXED, 20 Sep

The nine drifted values in the `:root` block of `index.html` were copied across so the
fallbacks are byte-identical to `DUR` and `EASE` in `js/ui/motion.js`, and the comment
that claimed they already matched was rewritten to say what they are for, what happened,
and what to do when a value changes.

Verified by reading the `:root` rule's own declarations out of the stylesheet and
comparing each against the inline property `motion.js` writes to `documentElement`:
**all thirteen agree, zero mismatches.** The computed values are unchanged, as expected —
the inline properties were already winning, which is why nothing looked wrong.

### 8. Round 4 item 8 — one calendar everywhere — DONE, 20 Sep

**Only item 8 of BUGFIX-ROUND-4 was in scope.** Items 1-7 are untouched: no bubble
theme, no pager, no nav change, no rest-timer alarm.

**What already existed.** Progress had the whole feature — date bar with
previous/next/back-to-today, tap-the-date month expansion, workout markers and food
markers, and the `dayview` day-detail sheet reachable from its "THAT DAY" card. Food had
a cut-down bar and nothing else.

**What the duplication had already cost.** Three separate defects, none of which needed
finding twice:

1. **Progress skipped a day.** Its day arithmetic did `toISOString()` on a local-midnight
   Date without the timezone correction Food had. Reproduced on this machine
   (Africa/Cairo, UTC+3): "previous day" from 20 Sep landed on **18 Sep**. Anywhere east
   of Greenwich, one tap moved two days.
2. **Food was not bilingual.** `"Today, "` and `"Back to today"` were string literals
   that never went through `t()`, so they stayed English in Arabic.
3. **Only Progress could open a month at all.**

**What was built.** `js/ui/datebar.js` — `dateBar({date, open, monthOffset})` plus
`shiftDay(iso, delta)`. Both screens now call it and render **byte-identical markup**,
verified by string comparison of the two `outerHTML`s with only the selected date
normalised. The month grid, day markers and arrow glyphs moved out of `progress.js`
inline styles into `.dbwrap/.dbcal/.dbgrid/.dbday/.dbdot` in `index.html`, so the two
screens match by construction rather than by somebody remembering.

**Five handlers became one.** `D.fday`, `D.pday`, `D.pcal`, `D.pick` and `D.cal` are
deleted; `D.dday`, `D.dopen`, `D.dmonth` and `D.dpick` replace them and branch only on
which day a screen owns. `V.pdate`, `V.pcal` and the new `V.fcal` are now declared in the
`V` literal in `view.js` rather than created on first use.

**The scoping difference is preserved deliberately**, as the brief requires: Food scopes
its whole screen to the chosen day; on Progress the bar scopes only the "THAT DAY" card
while the 1W/1M/3M/6M/1Y chips keep driving every chart. Verified both directions —
changing the day leaves the chart paths byte-identical, changing the range leaves the
selected day alone.

**Hit areas had to be fixed to ship this.** The month grid's day cells measured
41.1x41.1px at 375px, under the 44px minimum in the ground rules. Inside the card's
padding even a 1px gap only reaches 44.5px, so the gap would have been spent for nothing;
full-bleeding the grid with `margin-inline:calc(-1 * var(--s3))` gives **44.5px at the
original 5px gap**. The bar's arrows were 34px wide and are now `min-width:44px`, scoped
to the bar so the shared `.iconbtn` elsewhere is untouched. All measured, not estimated.

**RTL.** The `‹ ›` glyphs are swapped when `dir="rtl"`, in one place, for the bar and the
month nav. The row order reverses on its own; the glyphs do not.

**Day-detail sheet.** `dayview` already existed and `data-openday` was already global, so
nothing was rebuilt. Progress keeps its "THAT DAY" summary card; Food gets an equivalent
compact row placed *outside* the bar, so the two bars stay identical as the acceptance
criteria require.

**No migration needed.** Every value touched (`V.pdate`, `V.fdate`, `V.pcal`, `V.fcal`,
`V.cal`) is view state, not stored shape. Nothing persisted changed.

### 9. Round 4 item 6 — nav fixed to the viewport — DONE, 20 Sep

**The brief's diagnosis does not apply to this codebase.** It says the nav is "positioned
by the content flow" and that the cause "is almost certainly `100vh`". Neither is true:
the nav was already `position:fixed; bottom:0; left:0; right:0` with
`env(safe-area-inset-bottom)` in its own padding, and **`100vh` does not appear anywhere
in the project** — there is no viewport-height unit in the stylesheet at all. Nothing was
positioning the nav by content.

Measured before changing anything: no ancestor of the nav establishes a containing block
for fixed positioning (no `transform`, `filter`, `will-change`, `contain` on the chain),
and the nav's rectangle is byte-identical on a short screen, a long screen, mid-scroll,
at full scroll, with a sheet open and with the keyboard class applied.

**What was actually wrong: a magic number.** `body` reserved a hardcoded
`calc(92px + env(safe-area-inset-bottom))` while the nav measured **81.6px**. Two
unrelated numbers that had to be kept in step by hand, and the kind that fails silently —
change the nav's padding or its label size and the last card slides underneath with
nothing to catch it.

`--navh` is now derived in `:root` from the same three values the nav lays itself out
with, plus its 1px top border:

```css
--nav-pad-t:9px; --nav-pad-b:20px; --nav-btn:52px;
--navh:calc(1px + var(--nav-pad-t) + var(--nav-btn) + var(--nav-pad-b) + env(safe-area-inset-bottom));
```

`nav` and `nav button` consume those tokens, and `body` reserves `calc(var(--navh) + 12px)`.
Verified by changing each of the three tokens in turn and confirming the nav's height and
the reserve move together every time. `env()` sits inside the calc, so a home indicator
widens both at once rather than double-counting.

**A ResizeObserver was written first, and deleted.** Measuring the real element is the
more obviously correct approach, and it is what this started as. It was removed because
**ResizeObserver delivers its callbacks at the end of a frame and the automated pane has
no frames** — a probe showed not one callback ever arrived, not even the initial one that
fires on `observe()`. The mechanism could not be verified at all, and a boot-time
measurement with a dead observer behind it is worse than no observer: it had already
latched a stale 83px against a real 81.6px nav and never corrected. An exact derivation
that can be checked beats a measurement that cannot.

**Also verified**, since the brief asks for it: the keyboard hide still works and is not a
second source of movement. `focusin` adds `body.kb`, the nav translates fully off screen,
`pointer-events` goes to `none`, `focusout` restores it — and **the reserve does not
change during the cycle**, so the page does not reflow when the keyboard appears.

**What cannot be verified here, and is the one thing left for the device.** The reported
symptom — "on pages with little content the nav shifts slightly upward" — cannot be
reproduced in any desktop-class browser, because `position:fixed; bottom:0` does not
depend on content length. On iOS Safari it can happen for a different reason than the
brief gives: a short page never lets the URL bar collapse, so the layout viewport differs
from the long-page case and the nav lands at a different physical position. **No CSS fixes
that**, `dvh` included — `dvh` is for elements sized by viewport height, and nothing here
is. The real remedy is pinning to `window.visualViewport`, which was deliberately not
built: it would be a second writer of `transform` on the nav and would fight
`body.kb nav{transform:translateY(120%)}`, breaking the keyboard hide that currently
works. Check on the phone first; if it still drifts, that conflict is the thing to design
around, not an oversight to patch.

### 10. Round 4 item 3 — discard confirmation modal — DONE, 20 Sep

**Most of it already existed.** The confirmation was already a bottom sheet using the
same `.sheet` / `.sheetbox` / `.sheethead` shell as every other sheet, already
`role="dialog" aria-modal="true"`, and a `hard` flag already withheld `data-close` from
the overlay so an outside tap could not dismiss it. Discard was already accent-filled
against a grey Cancel. Two things were genuinely wrong.

#### a) The close button was inset 48.8px instead of 16px — on every sheet

The brief describes it as "visibly offset toward the centre", and it was, by 32.8px. The
cause was not in the button, which is correctly 16px from its own container's edge. It
was `.sheetbox *{max-width:100%}`.

`.sheethead` is the one child deliberately wider than the sheet's content box: it pulls
out with `margin:-20px -16px 8px` so its underline spans edge to edge. `max-width:100%`
resolves against the containing block's *content* width and capped the head there, so the
negative margins could not widen it — the head came out 33.6px narrow and took the close
button inward with it. Setting the margin inline changed nothing, which is what proved
`width` was being clamped rather than the margin failing.

That overflow guard is load-bearing — it is what fixed the Round 2 Bug 6 food-sheet
overflow — so it stays, with one exemption: `.sheetbox .sheethead{max-width:none}`.

**This was never specific to the discard modal.** Every sheet in the app had it. Measured
after the fix across all 31 sheets in both languages: the close button now sits **16-17px
from the trailing edge in LTR and the leading edge in RTL**, and no sheet or head
overflows horizontally.

RTL needed no new code. `justify-content:flex-end` is already direction-relative and
`.favstar` already uses `margin-inline-end`, so the button mirrors to the opposite corner
on its own — verified by measurement and by screenshot in both directions.

#### b) A destructive confirm blocked the outside tap and then let itself be dragged away

`initSheetDrag` keyed off `.sheethead`, which a hard confirm still has — only the `.grab`
handle is omitted. So the sheet refused an outside tap and then accepted being flung off
the screen by its header, which is the same ambiguous dismissal by a different route.

The guard is now `if(!head.querySelector(".grab"))return;` — **no handle, no drag.** The
handle is the only thing that advertises the gesture, so keying the behaviour to it means
the affordance and the behaviour cannot disagree: draw it and the sheet drags, leave it
out and it does not. No new attribute, no new flag.

Verified both ways: a hard confirm's transform stays `none` through a 200px drag and the
sheet stays open, while a normal sheet still follows the finger (290.9px) and still
dismisses on the fling — Round 2 Bug 2 intact.

#### Also
One dead rule deleted: `.sheethead{justify-content:flex-end}` appeared twice, identical,
about 160 lines apart.

Escape still closes a hard confirm, deliberately. The rule is that *ambiguous* dismissal
is unsafe; Escape, the ✕ and Cancel are all explicit.

### 11. Round 4 item 2 — leaving a session — DONE, 20 Sep

**The trap the brief describes was already gone.** It says the back arrow does nothing,
swipe-back glitches, and the only exit is Discard. Round 2 fixed all three: the arrow
works, `nav.js` routes the arrow, Safari's edge swipe and the OS gesture through one
`doBack()`, and leaving stopped ending sessions. What was missing was the prompt itself —
`navGuard()` returned `false`, so nothing asked, and the scaffolding for asking was
already there and unused. `nav.js` still carried the comment "An active workout is the
one thing that asks before it is left behind."

#### What was built
The guard now opens a three-option sheet, using the existing `confirm` sheet extended
with one optional action (`alt`/`altact`) rendered between the primary and Cancel:

> **Leave workout?** Your completed sets are saved. You can resume this workout later.
> **Keep workout and exit** (accent fill) · **Discard workout** (outlined) · **Cancel** (grey)

Discard needed a style that is neither the primary nor grey, so `.btn.danger` is outlined
in `--accentHi` — 5.57 on the dark ground, 5.89 on the light, both AA for text. A filled
accent would have made keeping and discarding look identical.

The guard protocol was already in `nav.js`: return `true` to cancel the back and take
responsibility, and call the `resume` you were handed once the user chooses. Both the
arrow and popstate go through it, so the two exits cannot diverge.

#### Two bugs found while wiring it up

**a) The guard fired everywhere, not just in the workout.** `if(!S.active)return false`
was not enough: with a session alive, a back gesture on Food or Progress would have
stopped to ask about a workout the user was not looking at. The condition is
`!S.active || V.tab!=="train"`, because `vTrain()` returns `vLogger()` for as long as a
session is live — the Train tab *is* the workout.

**b) "Keep workout and exit" did not exit.** It closed the sheet and stayed put. Same
cause: the gesture's own destination is a Train route, and a Train route with a live
session renders the logger, so honouring it put the user straight back where they were.
Both outcomes now land on Home, decided in one place for the arrow and the swipe alike —
which is also where the Resume card lives, so leaving and returning are adjacent.

#### A third bug, found while verifying the timer
**The "Paused" label was showing whenever a session was open, running or not.**
`.ss-paused{display:block}` outranks the UA stylesheet's `[hidden]{display:none}`, so the
attribute was being set correctly every render and ignored — a clock ticking upward with
the word PAUSED under it. There was no global `[hidden]` guard in the project; there is
now, once, rather than per component. Verified in all three states: hidden while
training, visible past the threshold, hidden again when a set lands.

#### Verified against the acceptance criteria
- Arrow and edge swipe both open the sheet — same guard, same function.
- Keep-and-exit: session, sets and position all intact, and it leaves.
- Cancel: session, sets, position and screen all unchanged.
- Discard: session ended, lands on Home.
- **Survives a real page reload** — the page was actually reloaded mid-session and the
  same session id, the same per-exercise set counts, `idx`, `activeMs` and day name all
  came back, with Resume returning to exercise 5 of 7.
- Timer: runs while training, auto-pauses past `IDLE_PAUSE` (7 min, one named constant),
  caps the paused clock at the threshold rather than the whole absence, tracks wall time
  separately.
- Home reads "Workout in progress / Day A — Anterior · Exercise 3 of 7 / Resume workout",
  and Resume returns to that exact exercise.
- Both languages, RTL, 44px hit areas on all three options, no overflow.

#### Not done, and why
The gesture separation in the brief's "read alongside item 5" section is moot until item
5 exists: there is no horizontal pager to collide with, and `nav.js` deliberately has no
swipe handler of its own — Safari's native edge swipe fires `popstate`, which is already
routed through the same guard.

### 12. Round 4 item 4 — rest timer alarm — DONE, 21 Sep

The brief is explicit that part of this request is impossible on iOS and must not be
faked. Nothing was built that pretends otherwise: **no vibration toggle, no "play when
locked", no "maximum volume"** — verified by asserting the settings sheet contains no
such control and that every toggle in it names a real key in `S.prefs`.

#### What the alert is now
`alarmStart()` in `js/ui/view.js` schedules **eight one-second cycles of a two-tone
square-wave pattern — 880 Hz then 1175 Hz** — running from t=0 to t=7.39s inside an
8-second window. The timer previously played `SOUNDS.rest`: two sine beeps totalling
0.33 seconds, which is inaudible at three metres over gym music. Measured by spying on
`createOscillator` and `frequency.setValueAtTime`: 16 oscillators, two distinct
frequencies, one-second cadence.

Every oscillator is scheduled up front against the audio clock rather than by
`setTimeout`, so a throttled tab still plays the pattern correctly. The nodes are kept so
the alarm can be cut short the instant the user acts, which is the normal case.

#### The zero state carries the alert on its own
The rest surface used to **vanish** at zero — there was no zero state at all. `V.restDone`
is a third rest state (counting / paused / finished-and-unacknowledged), and in it the
screen becomes **full-bleed accent** with a `clamp(40px,13vw,64px)` "Rest over", the ring
gone, the up-next card kept, and one inverted control. `role="alertdialog"` and
`aria-live="assertive"`. This is what the brief asks for: with sound fully off, the screen
is unmistakable. Measured background `rgb(196,30,42)`, headline 48.8px.

#### One function ends the rest, because ten places end it
Logging a set, skipping, jumping exercise, finishing, discarding, leaving — each cleared
`restEnd` and `restPaused` by hand. Adding a third state *and* an alarm that must be
silenced would have meant getting ten sites right and keeping them right. `endRest()` in
`view.js` does all of it; the specific failure it prevents is an alarm outliving the
screen that raised it.

#### Audio unlock (b) already worked
`startRest()` calls `audioOn()` before its `autorest` early-return, and it runs from the
log-set handler, which is a real user gesture — so the context is unlocked on the first
set logged, not when the timer fires. The first rest of a session is not silent. No
change needed; verified rather than assumed.

#### Wake lock (c)
Already held for the whole session via `keepAwake(true)` in `startDay`, re-acquired on
`visibilitychange`. Rest is inside the session, so it is covered.

#### Test Sound and the explanation (e)
Test Sound now plays **the actual alarm** rather than the PR fanfare — a test that plays a
different sound from the real one tests nothing the user cares about. With Sounds off it
says so instead of doing nothing. Beneath it, in both languages:

> On iPhone the side switch silences this alarm, and it cannot play while the app is in
> the background or the phone is locked. The screen turns red when the rest is over, so
> you can see it with the sound off.

It lives in **set_training**, with the other session settings, not set_app.

#### A cascade bug, the third of this shape
`.restdone-go` (one class) lost to `.rbtn.main` (two), so the ready button kept its accent
fill and rendered **invisible on the accent ground** — it looked like bare text. Caught by
screenshot, not by assertion. Fixed by scoping to `.restwrap.done .restdone-go`.

#### Sound choice (f)
One alarm is offered, not a picker. The brief says "if more than one is offered"; adding
a chooser nobody asked for is exactly the unrequested abstraction the ground rules forbid.

#### Worth knowing
The **Haptic feedback** setting does nothing on iOS — Safari has no vibration API — while
working normally on Android. It predates this item and removing it would degrade Android,
so it stays, but it is the one setting in the app that is inert on one platform.

### 13. The original Bunyan design, from Figma — all frames but Progress built, 29 Sep

The user's own design is in Figma and is now the source of truth for how the app looks.
It supersedes the Base Web greys adopted in Phase 3, which were a stand-in chosen while
the original was not reachable.

#### Access
- **`q6AJ6YJmBYfU35RktEfQOg` — readable.** Shared with the connected account on 22 Sep.
- **`7PpQqtZalbwsu9sJA3Hp9I` — still refused** on every tool, including screenshots. The
  user asked specifically for its node `11:13`, and **that frame has never been seen.**
  Connected Figma account: the owner's Figma account email, Starter plan, View seat. The fix is
  on the user's side — share that file too, "can edit".
- The separate `plugin:figma` MCP server is not authorised; `/mcp` in an interactive
  `claude` terminal. The claude.ai Figma connector works and is what was used.

#### What is in the readable file — 26 screens, 402x874 (iPhone 16 Pro)
| group | frames (node id) |
|---|---|
| core app | splash `2:11`, **home `2:35` (DONE)**, train-hub `2:120`, active-workout `2:191`, rest-timer `2:276`, exercise-detail `2:309`, nutrition `2:383`, progress `2:484` |
| workout canvas `2:809` | 1 train-hub `2:810`, 2 workout-overview `2:915`, 3 active-exercise `2:1008`, 4 set-logging-focus `2:1060`, 5 set-completion `2:1149`, 6 exercise-detail `2:1182`, 7 exercise-replacement `2:1244`, 8 workout-complete `2:1311`, 9 exercise-library `2:1360` |
| food | dashboard `13:12`, meal-detail `13:118`, add-food-search `13:188`, food-detail-quantity `13:266`, natural-language-input `13:337`, unknown-food `13:403`, custom-food `13:464`, nutrition-goals `13:531`, states-reference `13:599` |

To list them again without hitting the output limit, run `get_metadata` on page `0:1`
and grep the saved file for frames at least 300 wide and 600 tall.

**The file has no Figma variables** — `get_variable_defs` returns `{}` — so every token
below is a literal value read out of the frames.

#### Foundation — applies to every screen
- **Palette**, into the existing tokens so every screen picked it up at once: ground
  `#0b0b0c`, cards `#141418` (`--raised`), inner elements `#1c1c22` (`--surface`), border
  `#25252c`, text `#faf6ee`, a new `--sub` `#d5d1c9` for secondary body text,
  `--dim`/`--faint` `#888580`, accent `#e31b23`. The ember wash is off; the design is flat.
  The light theme got a `--sub` too, or it would have inherited pale text on white.
- **Type:** Outfit (titles, display numbers) and Manrope (everything else), **self-hosted**
  in `fonts/` under the SIL OFL, licences alongside. Manrope is one variable file for
  400-700. Outfit is loaded at **700 only** — the only weight any frame uses — so nothing
  may ask Outfit for more than 700. Titles are title case now; the design never uppercases
  a title. RTL keeps its own system Arabic stack, since neither face has Arabic glyphs.
- **Buttons:** 48px, radius 8, Outfit Bold 15 caps, optional 16px icon. The 48px floor is
  `.btn:not(.sm):not(.d)` — see the cascade note below for why it is not an override.
- **Cards:** radius 14, padding 20.
- **Nav:** `#141418` bar with a hairline top, 72px, five fixed 64px tabs, 22px icons,
  10px title-case labels (Medium, Bold when active), active icon red, no underline.
- **Gutter:** 24px, as a `--gutter` token, because the session header bleeds to the screen
  edge by exactly this amount and had its own hardcoded `-16px`.
- **Icons are Figma's own exported vectors** in `icons/`, never redrawn. They carry their
  colour baked in, so they are applied as CSS masks (`.navico`, `.ico`) and tinted by
  `background` — the artwork is untouched and the active state can still go red.

#### Home — built to frame `2:35`
Greeting (time of day + the profile's own name, avatar initial), Today's Session (badge,
estimated minutes, sharp divider, Start Training with the play icon), Daily Nutrition
(calories and protein against goal, 72px ring), Weekly Discipline (this week's seven days).
**Verified by 34 measurements against the frame** — every colour, size, radius, padding,
gap and font — plus a side-by-side screenshot at 402x874.

Bound to real data, never the frame's placeholders ("Khalid", 2,450 kcal, 5/7). The week is
Sunday-first: the frame is a Thursday with five lit dots, which only a Sunday-first week
produces, so that order is the design's rather than a choice.

The ring is **drawn live** with the geometry of the design's own track asset (r=33,
6px stroke). The exported fill asset is a fixed 87% arc and cannot show a real value.

#### Deliberate departures from the frame — each one is a decision, not an oversight
1. **Small red text uses `#F83446`, not the design's `#e31b23`.** Measured: `#e31b23` is
   3.61:1 on the badge fill and 3.89:1 on a card, under AA; `#F83446` is 4.52 and 4.87.
   `#e31b23` is still used everywhere it is a fill.
2. **The primary button keeps the design's exact red, and misses AA by a hair:** off-white
   on `#e31b23` is **4.38:1**, needing 4.5 at 15px. Left at the brand colour because the
   standing rule is to ask before changing `--accent`. **`#dc1a22` measures 4.60** and is
   indistinguishable at a glance — a one-value change if the user agrees.
3. **A Steps card sits under the design's three cards.** Home was the only place in the
   app that opened the steps sheet; matching the frame by deleting it would have removed a
   feature. Water and weight did move off Home, because Food and Progress already carry them.
4. **The in-progress workout** reuses the Today's Session card (badge, position, Resume)
   since the frame only shows the ready state. It keeps the accent border.
5. **The Daily Nutrition card taps through to Food.** It replaces the removed "Add food"
   quick action rather than adding new behaviour.

#### A regression the gutter change caused, caught and fixed
The wider gutter narrowed every card, and the month-grid day cells fell to **42.2px** at
375, under the 44px minimum that Round 4 item 8 had just established. The gap is now
`max(0px, min(5px, calc((100% - 7 * 44px) / 6)))` — the design's 5px where there is room,
never so wide a day drops under 44. It encodes the rule, not a breakpoint, so the next
gutter change cannot break it silently. Measured: 44.0px at 375, 5px gap at 402.

#### A cascade trap avoided
Giving `.btn.sm` and `.btn.d` `min-height:0` to exempt them from the 48px floor would
have outranked `.iconbtn`'s own 44px minimum — two classes beat one — and shrunk the
date-bar arrows. The floor is scoped with `:not()` instead. Fourth cascade issue of this
exact shape in this project.

#### Decisions the user needs to make before the rest can be built faithfully
- **"PREMIUM" programs with photography** (train-hub: "SABRE Hypertrophy", "DESERT
  Endurance"). Bunyan is free by standing instruction, and no such programs or images
  exist in the app. Build them as free programs, keep the look without the badge, or drop?
- **Progress photos** (Progress frame) — no such feature exists. Build it, or omit?
- **Two versions of the workout flow**: the four-screen core row and the nine-screen canvas.
  The canvas is the complete flow Round 4 item 1 describes; recommend it.
- **A layout bug in the Progress frame itself**: "Discipline Timeline" is drawn over the
  Arms and Thighs cards. Build the evident intent, not the overlap.


#### Screens built to the design so far

Each was built the same way: `get_design_context` on the frame (the
`figma-design-to-code` skill loaded first — mandatory), its icons downloaded into
`icons/` and added to the `sw.js` precache, every figure bound to real state, then
measured in the browser at 402x874 and screenshotted against the frame.

| Frame | Node | Where it lives |
|---|---|---|
| Home | `2:35` | `js/ui/views/home.js` |
| Train hub | `2:809` screen 1 | `vTrain()` in `js/ui/views/train.js` |
| Day view | `2:809` screen 2 | `vDay()` in `js/ui/views/train.js` |
| Live session | `2:809` screens 3+4 | `js/ui/views/session.js` |
| Rest / set complete | `2:809` screen 5 (`2:1149`) | `vRest()` in `js/ui/views/session.js` |
| Exercise detail | `2:809` screen 6 (`2:1182`) | `exdetail` sheet in `js/ui/sheets.js` |
| Exercise replacement | `2:809` screen 7 (`2:1244`) | `exercise` sheet in `js/ui/sheets.js` |
| Workout complete | `2:809` screen 8 (`2:1311`) | `done` sheet in `js/ui/sheets.js` |
| Exercise library | `2:809` screen 9 (`2:1360`) | `vLibrary()` in `js/ui/views/train.js` |
| Profile | no frame exists | `js/ui/views/profile.js` |
| Add Food / servings / Quick Add | `13:188` `13:266` `13:337` `13:403` | `js/ui/views/addfood.js` |
| Enter manually | `13:464` | `vManual()` in `js/ui/views/addfood.js` |
| Nutrition goals | `13:531` | `set_nutrition` sheet in `js/ui/sheets.js` |
| Food states | `13:599` (reference) | applied in `addfood.js` |
| Food dashboard | `13:12` | `vFood()` in `js/ui/views/food.js` |
| Meal detail | `13:118` | `vMeal()` in `js/ui/views/food.js` |

Screens 3 and 4 of the canvas are one screen here. Screen 3 is the context above the
set table and screen 4 is the table; the app has always shown them together, and
splitting them would add a mode to the one screen that has to work one-handed
between sets.

**Premium is dropped** on the user's instruction (22 Sep). No paywall badge, no
premium concept anywhere.

#### Food, specifically

- **Every figure is derived, none is copied from the frame.** The hero ring is an arc
  of `eaten / goal` — the frame draws a full 6px border, which can only ever read
  100%. Macro bars are `eaten / goal` per macro, clamped at 100% and turning `--ok`
  green once the goal is met. Verified: 118/175 = 67.4%, 126/170 = 74.1%,
  43/62 = 69.4%, all measured off the rendered bars.
- **Over goal** flips the hero's remainder line from "584 kcal left" to
  "200 kcal over" in `--gold`, and clamps the arc at 100% rather than overdrawing.
- **Water glasses are derived, not the frame's fixed eight.** Water is stored in
  millilitres and the goal is the user's, so a glass is 250 ml until that would need
  more than sixteen glasses, at which point the glass grows to the next 50 ml instead
  (`glassUnit()`). A 3,000 ml goal gives 12 glasses; 6,000 ml gives 15 of 400 ml. The
  litre figure beside the row is exact either way. **No migration was needed — the
  stored shape is still millilitres.**
- **Tapping a glass sets the day to that many**, and tapping the last full one empties
  it again, so the frame's lone `+` button gets an undo without a second control. Each
  glass button is 44px tall; twelve of them cannot also be 44px wide at 402px, so the
  `+` beside them is the full 44x44 target.
- **The meal detail's delete is a permanent button, not a swipe.** The frame draws it
  revealed behind a swiped-away row. The app has no list-swipe anywhere else, and a
  delete that must be discovered by dragging is a delete some users never find.
- **`V.meal` is part of the nav route** (`loc`/`apply`/`rootOf` in `js/ui/nav.js`), so
  the arrow, the edge swipe and the OS gesture all return to the dashboard, and a tab
  tap clears it rather than returning to a meal opened twenty minutes ago.
- **The screen title is dropped**, as the frame has it and as Home and the Train hub
  already do. The date bar is the top of the screen. `dateBar()` is kept over the
  frame's plain chevron/label selector: it is the same bar Progress uses, with the
  month view and the markers.
- The frequent foods and saved meals the frame has no room for are kept below the
  meal list.

**One honest departure to raise:** the floating add button sits over the meal list, as
floating buttons do, and at 402x874 it covers the kcal figure on whichever row falls
at its height. A spacer keeps it off the last row at rest and scrolling reveals
anything under it, but on a screen whose whole point is figures this is a real cost.
It is the frame's own element, so it stays until the user says otherwise; the
alternative is a full-width "Add food" button above the meal list.

#### Rest, specifically (canvas screen 5, node `2:1149`)

The rest surface already existed and was already good. This is the frame applied to
it, not a rewrite: `vRest()` and `paintRest()` in `js/ui/views/session.js`.

What the frame adds:
- **The confirmation banner.** "SET 2 COMPLETE" in `--ok` on `--okSoft`, pinned to the
  top edge with the check icon. The surface never gave a receipt for the set before.
- **A 170px ring in a 180px box**, down from 236px, digits 40px. `REST_C` is now
  2π × 79 = 496.37; `paintRest()` shares the constant with `vRest()` rather than
  keeping its own copy.
- **Icon controls.** ±30s become 44px pills and pause becomes a 60px accent circle
  carrying `pause.svg` / `play.svg`. Because the button no longer has text,
  `paintRest()` swaps the glyph by class and moves the label to `aria-label` —
  writing `textContent` there would have deleted the icon.
- **A bordered footer** for "Skip rest and continue", underlined in accent.

What the frame leaves out and the app keeps, each because it is a figure the frame
had no data for:
- **"of 2:00" instead of "SECONDS LEFT".** The frame's label is wrong the moment the
  clock reads 1:30. The total it replaces is always true.
- **"Rest period" instead of "REST TIMER ACTIVE"**, which is wrong while paused, and
  which is already translated.
- **"of 3"** in the sub-line — the frame has "Set 2: 30kg × 10 @ RPE 7", the app has
  "Set 2 of 3: 60kg × 10 @ RPE 8". The RPE clause is the frame's and is new here.

**The cascade trap this one carried.** `.rbtn.main` is shared with the rest-over
screen, whose single button is a wide "I am ready" pill. Turning `.rbtn.main` into a
60px circle would have turned that into a circle too — and `.restwrap.done
.restdone-go`, which exists specifically to outrank `.rbtn.main`, sets only colours
and `min-width`, so it would not have saved it. The circle rules are scoped
`.restwrap:not(.done)`. Verified by measurement: the done button is still 314 × 52
with a 26px radius.

**Two bugs fixed in passing, both pre-existing:**
- `t("Replace Exercise")` and `t("Skip Exercise")` fell through to English, because
  the dictionary holds `"Replace exercise"` with a lowercase e. Both title-case forms
  are now keys.
- "−30s" begins with a neutral character, which an RTL paragraph reorders to "30s−".
  `.restctl .rbtn:not(.main){direction:ltr}` isolates the pills; their positions still
  mirror with the row.

#### Exercise detail, specifically (canvas screen 6, node `2:1182`)

The frame is drawn as a full screen with a back arrow and a pinned footer. It stays a
**sheet**: it opens from the ⓘ mid-workout and from the picker, and a route would have
to unmount the logger to show it. The sheet head's ✕ and ★ are the frame's back and
star, in the one place a long exercise name cannot shove them around.

Everything the frame shows already existed here. What changed is arrangement:

- **Subtitle** (`.exd-sub`) — the frame's "Horizontal Push Classic" is the movement
  pattern plus the variant, both of which the app knows. Renders as "Push · Medium
  Grip". It replaces the loose variant pill.
- **Labelled chips** (`.exd-chip`) — `Primary: Chest`, `Secondary: Shoulders ·
  Triceps`, `Equipment: Barbell`, label dim and value bold. These carried the same
  three facts as the old pill row *and* the two Primary/Secondary rows under the
  photographs, so both of those are gone rather than saying it twice. Difficulty is a
  fourth chip: the app has it and the frame had nowhere to put it. The secondary
  muscles now go through `t()`, which they did not before.
- **Form panels** (`.exd-form`) — the frame draws a bar-and-arm diagram in each 130px
  panel; these are the library's own photographs of the two positions, which is what
  the diagram stands for.
- **Ringed numerals** (`.exd-num`) — 24px, accent-soft fill inside an accent ring. The
  three-step default and "Show all" are unchanged.
- **Tips row** (`.exd-tips`) — one ruled row with the amber ⓘ and a chevron that
  rotates when open, in place of the grey "Common mistakes" button. Same `data-exmiss`
  handler, now with `aria-expanded`.

**ADD TO WORKOUT is built but effectively unreachable today.** It is gated on
`!S.active && dayOf(V.dayId)`. `V.dayId` survives into a live session, so the day test
alone would have offered "add" from the ⓘ mid-set — and it would have added to the
plan, not to the workout in front of you. With that gate correct, the only paths that
currently reach this sheet are the session ⓘ and the `sessmore` sheet, both of which
are inside a session. The picker adds on tap with no detail step in between — which is
exactly **backlog item 5**. When item 5 lands and routes the picker through this sheet,
the button is already here and already correct.

Not translated, and out of scope: the instruction steps themselves come from
`instructions.json`, which has no Arabic. All of the screen's own chrome does.

---

#### Exercise replacement, specifically (canvas screen 7, node `2:1244`)

The frame is the exercise picker in replace mode, so this is the existing `exercise`
sheet with the frame's three additions rather than a new screen. It already ranked
alternatives against the exercise being replaced; what it never did was say so.

- **The current-exercise row** (`.exswapfrom`) — "CURRENT EXERCISE", the name, and the
  frame's SWAPPING badge. Before this the title was the only thing on screen saying a
  replacement was in progress, and it did not say of what.
- **Equipment pills**, as a second filter row. `V.exe` already filtered the list; it
  simply had no control in this sheet, so it could only be set by arriving from the
  bodyweight entry and never cleared from here.
- **A Swap action on every result**, styled as the frame's button but rendered as a
  `<span>`: a button inside the row button is invalid, and two targets stacked on one
  row is worse to hit than one. The whole row remains the tap. It reads "Swap" when
  replacing and "Add" when adding.
- The result sub-line takes the frame's shape — equipment · difficulty — and drops the
  muscle when the muscle filter is already showing it.

**Two rows of pills, not the frame's one.** It draws the muscle pill and two equipment
pills side by side. They filter different things, and mixed into a single unlabelled
row there is nothing to say why turning one off widens the list while the other
narrows it. Same pills, same scroll, one row each.

**Four bugs found and fixed while in here**, all pre-existing:

1. **Swapping the live exercise titled itself "Add exercise".** `V.sd.replace` was the
   only replace test; `swaplive` is the other one and was missing from it.
2. **The exercise being replaced appeared in its own list of replacements**, ranked
   near the top, because it scores full marks against itself.
3. **The add flow inherited the replace flow's filters.** `data-addex` never reset
   them. It had always leaked, but the replace entries set `V.exm="All"`, so what
   leaked was "All" and nothing showed. Preselecting a real muscle (below) would have
   made it visible, so the reset goes in with it.
4. **Seven strings in this sheet never went through `t()`** — the two titles, "Best
   alternatives to … first", "shown", "matched to your equipment", and both states of
   the show-everything button. The muscle pills were untranslated too.

**One behaviour change the frame asks for:** a replacement now opens with the current
exercise's muscle already selected — the frame's "Chest Selected". Ranking alone put
like-for-like first but left the rest of the library under it. `pickMuscle()` in
`js/app.js` guards it: `muscleOf()` can answer "Other", which is a real classification
but not one the filter row offers, so selecting it would empty the list with no pill
lit to explain why. "All" is one tap away.

---

#### Backlog item 1 — bottom navigation

**The `100vh` audit is done.** Four remained after the `min-height:100dvh` added with
the Food work: the sheet's `max-height:88vh`, `.exresults{min-height:52vh}`, the
splash's `margin-bottom:15vh` and the ember keyframe's `translateY(-80vh)`. Each is
now a `vh` line followed by a `dvh` line, so declaration order does the feature test.

**The scroll-lock restore was already exact** — all five inline properties cleared and
the offset reapplied. The backlog guessed at "residue left behind"; that is not what is
wrong. Taking the body out of flow **empties the document**, so its scroll height drops
to exactly one viewport and the page stops being scrollable. Safari reads that as
nothing to scroll, brings its collapsed toolbar back, and the visual viewport shrinks —
which moves everything pinned to the bottom of it, the nav included. Closing the sheet
makes the page scrollable again, but the toolbar stays out until something scrolls, so
the nav is still displaced afterwards. That is why tapping another tab appears to fix
it, and it is repro steps 3 and 4 exactly.

Measured, on the Train tab at 390×844:

| | document scrollHeight |
|---|---|
| unlocked | 1277 |
| locked, old code | **844** — one viewport, i.e. not scrollable |
| locked, new code | 1277 |
| unlocked again | 1277 |

`lockScroll()` now holds `documentElement.style.height` at the height the document had,
released on unlock. The page stays exactly as scrollable as it was, so the toolbar
never changes state and nothing pinned to the viewport moves.

**The keyboard is not a third source of movement.** `body.kb` translates the nav fully
off-screen (`top >= innerHeight`) and releases the transform on blur — a deliberate
hide, not a reposition. Verified by driving the app's own `focusin`/`focusout` listener
directly, because the browser pane's document never holds focus and a programmatic
`.focus()` dispatches nothing there.

**Also fixed while in the sheet head:** `.sheethead .x` and `.favstar` are drawn as
38px discs, 6px under the minimum target. The discs stay 38px and a transparent 3px
`::after` outset takes the tappable area to 44 — growing the circles would have redrawn
the header of all 21 sheets to fix a hit area nobody can see.

**What remains unverified.** The backlog says to check item 1 by hand on a physical
iPhone, and that has not happened. What is proved here is the mechanism — the document
height no longer collapses, and the nav rect is byte-identical across cold launch, all
five tabs, sheet open, sheet close, start→✕→discard, keyboard focus and blur, mid-scroll
and page end. Whether iOS's toolbar then behaves as predicted is the one link in the
chain a headless check cannot close.

#### Workout complete, specifically (canvas screen 8, node `2:1311`)

**Built from a PNG export, not `get_design_context`.** The Figma connector hit the
Starter plan's call cap and stayed capped across two days and four attempts, so the
user exported all nine canvas screens as 2× PNGs. Every measurement in `.wc-*` was
read off `screen-8-workout-complete.png` at 804×1748 and halved. That is less exact
than the tool — spacing was read to the nearest couple of pixels rather than taken
literally — so if the connector frees up, this screen is the one worth re-checking
against the node. The exports are kept in the scratchpad, not the repo.

The sheet already had every fact this screen needs. What changed is what it says:

- **The medal** replaces the green tick. `icons/award.svg` is Lucide's `award` — the
  same set every other icon here comes from, ISC licensed, fetched from unpkg because
  the Figma export of it was behind the same cap. Accent ring over accent-soft, which
  is how the rest of the canvas marks anything earned.
- **Four tiles, two up**, in place of one PERFORMANCE SUMMARY card.
- **A gold record banner** with the frame's 🏆, in place of the plain PR card.
- **Key Achievements**, which is new. Each line is derived and printed only when it is
  true of this session: every planned set logged, every exercise completed, volume up
  N% on the last time this day was trained, trained near your limit at RPE ≥ 8.5. If
  none hold, the section is not there.
- **A ruled footer** with DONE and SHARE WORKOUT STATS.

**Two figures the summary could not answer, now carried by it.** `finishSession()`
counts `exsPlanned` and `setsPlanned` *before* the filter that drops untouched
exercises, because "7 of 7" and "every planned set logged" are about what the day
asked for, not what survived; and it stores `prevVol` so the volume line can be a
percentage rather than a raw kilogram delta.

**EST. CALORIES is a real estimate or it is not shown.** `sessionKcal()` in
`formulas.js` is the standard MET equation at 5.0 METs — the middle of the Compendium
of Physical Activities' band for resistance training, which runs 3.5 to 6.0. It takes
active minutes, not wall clock. With no body weight ever logged it returns 0 and the
tile shows SETS LOGGED instead, because the figure scales linearly with body weight
and an estimate off a default is not an estimate.

**Two things the frame implies that the app had to decide.** The frame prints "47:23",
which is mm:ss; the summary only stored rounded minutes, so every workout ever logged
would have read `:00` — a format promising precision the figure did not have. It now
stores `secs`. And a first-ever workout sets a record on every lift in it, which turned
the banner into a second summary as long as the screen; it is now heaviest-first, three
named, the rest counted.

**SHARE WORKOUT STATS shares this workout**, via the Web Share API with a clipboard
fallback — both free, neither a dependency. It is deliberately not the existing
`share` sheet, which is a progress snapshot for friends and a different thing.

**Three bugs of my own, caught by testing rather than by reading.** Two were missing
imports in `app.js` (`wUnit`, then `fmtN`) that threw inside the click handler, so the
button did nothing at all and said nothing about it — the console had the answer both
times and guessing did not. The third was mine by construction:
`navigator.clipboard.writeText()` rejects *asynchronously*, so the `try/catch` I wrapped
it in caught nothing and a blocked clipboard answered the tap with silence.

**Verified:** 50 checks across both themes and languages, each driving a full workout
end to end — every set of every exercise logged, then the screen read. Volume
arithmetic confirmed against a second session of the same day (19,800 → 23,100 = +17%),
the no-body-weight fallback confirmed by clearing the body log, the share text
confirmed by stubbing `navigator.share`, and the fallback confirmed by removing it.

---

#### Exercise library, specifically (canvas screen 9, node `2:1360`)

Built from the 2× PNG export, same as screen 8 and with the same caveat: spacing was
read off the image to within a couple of pixels rather than taken literally.

The screen already had every control the frame shows — search, muscle pills,
equipment pills, rows with thumbnails. What changed is how it presents them:

- **Its own header** (`.libhead`) with the favourites star where the frame puts it.
  The shared `head()` renders a BUNYAN watermark in that corner, so this screen has a
  header of its own rather than a watermark and a star stacked together. The frame's
  "Search 400+ targeted tutorials" is a placeholder; the real library size goes there,
  the same figure the Train hub's card already shows.
- **A search field with the icon inside it**, in accent. The bare input it replaces
  gave no hint of what could be searched; the placeholder now says muscles and gear
  as well as exercises.
- **Filter pills that read as controls** — 13px sentence case in a 44px target,
  rather than the 11px uppercase tag the base `.pill` is. The selected pill is
  **outlined** in accent rather than filled, because that is what the frame draws and
  because filled is what `.pill.a` means everywhere else in the app; both at once
  would have read as two different states. Scoped to `.libfilters`, so the filled pill
  elsewhere is untouched.
- **"Chest Exercises (84)"** — the filter and the count, said once and in the right
  place, replacing a tiny "84 of 873 shown" line above the search box. With no muscle
  filter on it says "All Exercises", because naming a muscle there would be a lie.
- **Bigger rows**: a 62px thumbnail, the name at 17px, and muscle · equipment beneath
  with **the equipment in accent** — the frame colours that one word, and it is the
  part that decides whether you can do the exercise at all.

**What the frame shows that the app does not have.** Its rows read "Chest (Mid)",
"Chest (Upper)", "Chest (Lower)" — anatomical regions this library does not model. It
has a muscle per exercise and nothing finer. The rows say the muscle. Inventing a
region per exercise across 873 of them would have been fabrication dressed as detail.

**One layout bug of my own, caught by measuring rather than looking.** `.librow-n` and
`.librow-s` are spans; inline, they ran the name and the detail together on one line
and collapsed the row onto its thumbnail. The screenshot showed it, but what named it
was asserting that the name's bottom edge sits above the detail's top edge.

Also fixed in passing: the muscle and equipment pills were rendering their English
labels in Arabic, and `patternOf` became an unused import once the row sub-line
dropped to two facts.

**Verified:** 34 checks across both themes and languages — geometry measured rather
than eyeballed (62px thumbnails, 48px field, 44px pills, name above detail), the
outlined-not-filled selected pill, muscle and equipment filters composing, search
narrowing, the count heading agreeing with the number of rows actually rendered, the
150-row cap and its explanation, the empty state, a row opening the exercise detail
and returning with its filters intact, and in RTL the search icon, thumbnails and
chevrons all mirrored.

---

#### Profile, specifically (no frame)

**There is no Profile design, confirmed rather than assumed.** On 29 Sep the Figma cap
had lifted, and `get_metadata` on the page lists all nineteen top-level frames. None
is a profile screen; the nine "Profile" matches in the file are all tab-bar labels,
and the one unnamed frame (`1:2 Frame 1`) is an empty 100×100 box. So this tab is
built from the language the other frames share rather than from a design of its own:

- **The Train hub's header** — a bare `<h1>` in `.thead`, replacing `head()` and its
  "Warrior designation: Me" subtitle and BUNYAN watermark.
- **A hero card** (`.card.phero`) with **Home's accent-ringed avatar**, larger here
  because here it is the subject, the name, and the active program's name beneath it.
- **Three stats ruled off the card's edges**, at equal weight. The streak used to be the
  accent-red one of the three; none of them outranks the others, so none is styled as
  if it did — the same argument the workout-complete tiles made.
- **The Train hub's grouped rows** (`.tsec` + `.card.tdays` + `.trow`) for every
  setting, which put each value *under* its name. The old `setRow` squeezed the value
  against the chevron, where a long one had nowhere to go.

Same four groups, same nine rows, same order, and every row still opens exactly the
sheet it opened before — verified by tapping all nine.

**A real bug, and the one the user named at the start.** The "You" row concatenated
`age`, `height` and `weight` whole. All three default to `null`, so a profile that
skipped them rendered, literally, **`null · nullcm · 86kg`** — two nulls and a body
weight nobody entered, from an `86` fallback meant for arithmetic, not display. It now
shows only what has actually been entered, joined without stray separators ("31 yrs ·
180.8 lb" when height is missing), and "Add your age, height and weight" when nothing
has been. `yrs` and `cm` are translated; the weight goes through `fmtW`, so it converts
in pounds (82 kg reads 180.8 lb).

**Dead code removed.** `setRow` had one caller, and it was this file. It is gone from
`view.js` and its export, and so is `.rowval`, the CSS that only it used.

The "86" fallback also exists in `bmr()` and in the body-weight stepper's starting
value. Those are calculation defaults, not display, and are left alone — but `bmr()`
feeding a target from a weight nobody gave is worth a look some day.

**Verified:** 49 checks — empty, full and partially filled profiles, kg and lb, all nine
rows opening their sheets, 44px rows, both themes and both languages (RTL chevrons on
the left and mirrored, `سنة` / `سم` / `كجم` in the You row), and a five-tab sweep after
restoring the dev profile to exactly how it was found.

---

#### The food group (13:188, 13:266, 13:337, 13:403, 13:464, 13:531, 13:599)

Two frames were read from Figma before the cap closed again; the other five from the
user's 2× PNG exports. Specs for all seven are kept in `.claude/FOOD-FRAMES.md`.

**The architecture question, and how the frames answered it.** The first two frames
describe *search → pick one result → set servings → add*. The app has only ever been
*describe a whole meal in words → parsed list → add all*. 13:337, "natural-language
input", showed the design wants **both**. They are now three modes of one sheet, in
the new module `js/ui/views/addfood.js` (`V.food.mode`):

- **Add Food / search** (13:188) — live search as you type over the built-in database
  and your own foods (`searchFoods`, now exported), tabs for Search / Recent / Frequent
  / Custom, frequent-food pills, the barcode camera inside the field. Every result row
  opens the servings screen; the `+` beside it logs one default serving directly.
  Zero local hits offers Open Food Facts and manual entry, and online results list
  beside local ones.
- **Add Food / servings** (13:266) — the calorie figure at 64px, a serving-size
  chooser built from the food's own servings (a drumstick offers "drumstick (95 g)"
  and 100 g), a servings stepper in whole steps with a half below one, "More
  nutrients", and the add button naming the meal.
- **Quick Add** (13:337, 13:403) — the old flow, restyled: status line, recognised
  cards with an edit toggle, the amber unknown-food card with **Add details** (puts the
  caret after that phrase in the box) / **Try again** (Open Food Facts) / **Enter
  manually**, the green total, "Add all to Dinner" or "Add recognized items".

Quick Add is reached from the first row under an empty search — no frame shows the
way in. **Enter manually** (13:464) and **Nutrition goals** (13:531) are the `manual`
and `set_nutrition` sheets restyled. **13:599** is a component reference, not a
screen; its loading, estimated, offline and empty states are applied in the sheet.

**The meal is now in the header, and it is carried.** Every frame puts the meal in
the subtitle and the button. It is chosen by an invisible native select laid over the
subtitle, replacing the two separate meal `<select>`s at the feet of the old sheets —
which could disagree with each other.

**Departures, each for a reason:**

- **"AI Natural Language" is not the subtitle.** The parser is a set of local rules —
  free, offline, and not AI. The subtitle is the meal, as on every other food screen.
- **"Favorites" is "Frequent".** Foods have no favourites in this app; frequency is
  what the app has always used, and labelling it Favorites would claim a starring
  feature that does not exist.
- **"More Nutrients (Fiber, Sodium…)" is "More nutrients".** The database has fibre
  and not sodium.
- **The frame's split — 26% + 44% + 25% — sums to 95.** The real split is the calories
  from each macro's grams, rounded by largest remainder so it always sums to exactly
  100 (1950 kcal / 175 · 170 · 62 g reads 36 · 35 · 29).
- **"Remaining today" is the Food ring's arithmetic**, and was verified to agree with
  the ring to the character.
- **Water and steps stay on the goals sheet.** The frame omits them; the app measures
  against them.

**Six bugs fixed, five pre-existing:**

1. **Every context-free add went to Snack.** `quickfood` hard-coded it — including a
   pill tapped inside a sheet opened for Breakfast — and so did the dashboard's
   floating button and saved meals. `mealNow()` (in `food.js`) picks the meal by time
   of day; the sheet's own meal wins whenever there is one. All adds now go through
   one `logFood()` in `app.js`.
2. **Quick Add edited the wrong item.** Its controls carried the item's position among
   the *recognised* items, while the handlers index the *whole* list. With an
   unrecognised line first — "exotic bowl, 3 eggs" — pressing + on the eggs changed
   something else. They carry the real index now; verified with exactly that input.
3. **A scanned product logged an object as its weight.** The barcode handler stored
   `grams:g` where `g` is the `{g:100,label:"100 g"}` that `gramsFor()` returns, so the
   card read "NaN g". A scanned product now opens the servings screen.
4. **Adding a meal with an unanswered "Did you mean" threw and logged nothing.** A
   pending suggestion has no food, and the filter let it through to `toLogItem()`,
   which reads `it.food.id`. Same filter fixed in `ACT.savemeal`.
5. **"Change" dropped the meal.** `openSheet("pickfood",{idx})` replaced the sheet's
   data; the meal is carried now, and "Search online instead" on that sheet returns
   to the add-food sheet instead of updating behind it.
6. **"1 items logged"** on the dashboard's meal rows — mine, from the Food dashboard
   work.

Also: `D.parse` replaced `V.food` wholesale, which now holds the mode and tab too; the
manual sheet's Cancel-restore path read the removed meal select and dropped the
serving; eight strings in the old sheets never went through `t()`. `srcBadge()`,
three imports in `sheets.js` and the old food markup are removed as dead.

**Verified:** 100 checks, each against the real engine rather than a stub — live
search keeping the focused input across re-renders, servings maths (163 → 326 → 81.5
kcal for 1 → 2 → 0.5), meal routing from each entry point, the index bug with an
unrecognised line first, commit with a pending suggestion, calories derived from
macros (416), the split summing to 100 before and after an edit, the goals sheet
agreeing with the Food ring, the offline card under a failing `fetch`, and all five
screens in Arabic + light with RTL mirroring measured. The dev profile was restored
afterwards, including the frequency counts the test logging built up.

---

#### Backlog item 2 — swipe-back follows the back arrow

Three of the item's requirements were already met and are worth recording as met, so
nobody goes looking again: **there is no document-level navigation anywhere** — no
`location.href`, `assign` or `replace` in the codebase, every view change is a
same-document `pushState` on the same path; **there is one navigation system**, the
browser's, with no hand-written swipe handler, which is what the item recommends; and
**the splash is already guarded by a session flag** (`sessionStorage["bunyan:seen"]`),
so a reload for any reason does not replay the intro. Both sides of that were checked:
clearing the flag plays it, a reload after it does not.

What was missing was the rule itself.

**One predicate, `canBack()` in `js/ui/nav.js`.** Back is available exactly when there
is somewhere in-app to return to (`STACK.length > 0`) and the screen is not holding it
off (a live workout). The back arrows are now rendered by `backBar()` and
`backArrow()` in the same file, both gated on the same call, so "swipe-back is
available if and only if a back arrow is shown" is true by construction rather than by
keeping two lists in step. Six hand-rolled arrows across `train.js` and `food.js`
collapsed into those two.

**The spare history entry.** `initNav()` now pushes one entry in front of wherever the
user is, and every path that declines a back pushes it again. The gesture always has
something of ours to land on. Without it, a swipe at a tab root had nothing to consume
and walked out of the document — and coming back in reloaded the app, splash and all,
which is what Round 2 Bug 5 was describing. The spare is never counted in `DEPTH`, so
the in-app controls cannot spend it.

**`H.locked` is pure now.** It used to toast from inside the predicate; `canBack()`
consults it on every render to decide whether to draw an arrow, so a side effect there
would have fired on every repaint. Telling the user why a gesture did nothing is
`H.onBlocked`, which runs only on a real attempt, and only for the session — a swipe at
a tab root does nothing because there is nowhere to go, which needs no explaining.

**One bug found on the way:** `data-go` (Progress → "Start a workout", Home → the
nutrition card) set `V.tab` but not `V.train`, so it could land on the Train tab still
showing whatever sub-view was open, with an empty stack behind it. Harmless while the
arrow was unconditional; with the arrow now derived it would have shown a day view
with no way back but the tab bar. It resets the sub-view like a tab tap, which is what
it always was.

**What this costs.** Under the rule as written, back at a tab root does nothing —
including the very first back, which previously exited the app. Installed to the home
screen that is right and invisible. In a browser tab it means back no longer leaves
Bunyan; the user needs the browser's own UI. That is the rule's own consequence, not a
side effect, but it is worth knowing before it is reported as a bug.

**The one requirement that cannot be met in code.** "In Arabic, the arrow is on the
right and the gesture works from the right edge." The arrow is on the right — verified
by measurement, it sits in the trailing half of its header. Which *edge* the gesture
starts from is the browser's, not ours: there is no custom gesture handler, by the
item's own recommendation, and no API sets the edge. Writing one to force it would
reintroduce exactly the two-backs-per-swipe bug documented at the foot of `nav.js`. If
Safari does not mirror its own gesture for `dir="rtl"`, the honest options are to live
with it or to accept a hand-written gesture and its costs — not something to decide
without seeing it on the device.

**Verified:** 54 checks across both languages — arrow absent and gesture inert at every
tab root, arrow present and gesture navigating on day / library / preview, four
consecutive root gestures leaving the app intact, session blocked while its ✕ still
opens the leave confirmation, a sheet consuming the gesture and nothing else, splash
guarded both ways, and the RTL arrow measured on the right. What no headless check can
reach is the physical edge swipe itself; everything here drove `history.back()`, which
is the same event Safari's gesture raises but not the same gesture.

---

## Exact next step (updated 23 Sep, after the workout canvas and Food)

`sw.js` is at `bunyan-v52`. The user's own Figma design is the source of truth for the
app's look (section 13). **Every frame is built except Progress.** The nine-screen workout
canvas, the nine food frames, and Profile (which has no frame). The user's instruction of
22 Sep settled three of the four open decisions: use the nine-screen canvas, drop
premium, and bind every displayed name and figure to real state.

1. **Progress `2:484`.** The last frame. Needs a PNG export — the connector is capped. Build the evident intent, not the frame's own overlap bug —
   "Discipline Timeline" is drawn over the Arms and Thighs cards.
2. **Splash and first screen.** The user asked for these to be made premium with the new
   palette and dimensions **without being replaced** — the horse and knight stay. The
   splash is already restyled to `#040406` (the seam fix); the rest is open.
3. **Ask about the button contrast** (section 13, departure 2): `#e31b23` gives 4.38:1 on
   the primary button; `#dc1a22` gives 4.60. One value, but it is the brand colour.
4. **Raise the two open design questions**: the floating add button covering figures on
   Food (section 13), and the canvas's nav icons (dumbbell / apple / bar-chart) differing
   from the core frames' (activity / pie / trending-up). The core frames' set is in the
   app; one of the two has to win.
5. **The Figma connector allows almost nothing.** Capped from 24 Sep; on 29 Sep it
   allowed exactly three calls (one metadata, two frames) and capped again. Do not plan
   around it resetting. PNG exports from the user are the reliable route — screens 8
   and 9 were built that way. Every frame that *was* read is written down in
   `.claude/FOOD-FRAMES.md` so no call is spent twice. The food group was finished from exports; Progress is the only frame left unread.
6. **`7PpQqtZalbwsu9sJA3Hp9I` is still refused** on every tool. Pasting the link does not
   grant access. The user has to share that file with the owner's Figma account email,
   "can edit". Node `11:13` has never been seen.
7. **Put it on a phone.** Unchanged and still the largest risk — none of this has run on
   real hardware. The fonts and icons in particular have only ever loaded from localhost.
   **Backlog item 1 is waiting on exactly this**: the fix is in and the mechanism is
   measured, but the last link — whether iOS's toolbar then behaves — needs the device.
   Item 1's own acceptance list is the script to run.
8. Bump `CACHE` in `sw.js` on any change, and add every new asset to its precache list.

### A method note worth keeping

**1. A class is not an animation.** Three separate motion bugs here were CSS-cascade
problems that every DOM-state assertion passed. Asserting that a class is applied
proves nothing about whether an animation runs, or which one:

```js
el.getAnimations().map(x => x.animationName + ":" + x.playState)
```

**2. Comments in this project have been wrong more often than the code.** Four so far:
`.setrow`'s "height is animated" (it was not), `rowOut`'s two-stage fade (the stages
did not exist), the `:root` block's "these are the values it writes" (nine of thirteen
are not — section 7), and my own first attempt at the collapse. When a comment asserts
a behaviour, measure it before trusting it, and fix the comment when it turns out to
be describing an intention rather than the code.

**3. CSS keyframe semantics that caught this project out.** A property listed only in
the `100%` block interpolates across the *whole* animation from its implicit start
value. An intermediate keyframe that does not mention that property does not hold it.
So a `45%` stop staging a "fade, then collapse" stages nothing unless every property
appears in both stops.

**4. Pick easings per property, not per intuition.** "Leaving" does not automatically
mean accelerate. The fade wants accelerate; the layout closing behind it wants
standard. Measure the travel at several points and compare — section 6 has the table.


**5. A harness can pass by testing nothing.** Every "both languages" sweep here before
20 Sep set `S.lang`, which nothing reads — the real flag is `S.prefs.lang`. The runs
rendered English twice and reported full marks. When a test matrix never fails on any
axis, check that the axis is actually connected before trusting the green.

**6. Duplication does not stay merely untidy.** Progress and Food's calendars were the
same feature written twice. By the time they were merged they had drifted into three
separate defects, including one that made a date control skip a day for every user east
of Greenwich. Each would have had to be found twice. That is the argument for every row
in the "single sources of truth" table above, and the reason to add to it rather than
copy a block of markup.


**7. Check the brief's diagnosis before implementing its fix.** Round 4 item 6 said the
nav was positioned by content flow and that `100vh` was "almost certainly" the cause.
Neither was true — the nav was already fixed, and the project contains no viewport-height
unit at all. Implementing the prescribed fix would have changed nothing and hidden the
actual defect, which was a hardcoded reserve drifting from the nav's real height. A brief
describes a symptom accurately and a cause speculatively; measure before trusting the
second half.

**8. Do not ship what the harness cannot exercise.** A ResizeObserver measuring the nav
was written, and then deleted once a probe showed the observer never fires in the test
pane. The replacement is a pure-CSS derivation that can be checked by changing a token
and watching two numbers move. Unverifiable correctness is a claim, not a property.


**9. When a box is the wrong size, suspect what constrains it, not what sizes it.** The
sheet's close button looked mis-positioned for three rounds. The button was correct; its
container was being clamped by a `max-width:100%` written for something else entirely.
Setting the margin inline and seeing *nothing change* is what identified it — if forcing
a property has no effect, that property is not the one in charge.

**10. Blocking one route to a dangerous action is not blocking the action.** The
destructive confirm refused an outside tap and then let itself be flung off screen by its
own header. When a rule exists because an outcome is unsafe, enumerate every route to
that outcome — tap, drag, gesture, key — rather than the one route that was reported.


**11. `hidden` is not enough on its own.** It carries only the UA stylesheet's
`display:none`, so any rule setting `display` on the same element beats it silently — the
attribute goes on, nothing happens, and the state you thought you were toggling is always
on. `[hidden]{display:none!important}` belongs in every project once. This one shipped a
clock labelled PAUSED while it was running.

**12. A brief's "current state" can be a description of the past.** Item 2 opened with
"the back arrow does nothing, swipe-back glitches, the only way out is Discard". All
three had been fixed in an earlier round; the one thing genuinely missing was the prompt.
Re-verify a reported symptom before rebuilding around it, or you will fix it twice and
miss what is actually absent.


**13. Scheduled audio is testable without hearing it.** Spy on `createOscillator` and
`frequency.setValueAtTime` and you get the whole pattern — count, frequencies, cadence,
total span — as numbers. `frequency.value` will lie to you: it returns the current value,
not the one scheduled for a future time, so a two-tone alarm reads as a single 440 Hz.

**14. Some failures only a screenshot will find.** The ready button on the zero state
passed every assertion — it existed, it was the right size, it had the right label — and
was invisible, because an accent-filled button on an accent ground looks like bare text.
Assertions check what you thought to ask about; a picture shows what is actually there.

## Deploying

Upload to GitHub: **these eleven root files**, plus **three folders** with their contents
and sub-folders intact — `js/` (including `js/vendor/`), `fonts/` and `icons/`.

```
README.md               index.html              sw.js
manifest.webmanifest    icon-180.png            icon-512.png
mark.png                intro.jpg               exercises.json
foods.json              instructions.json

js/        fonts/        icons/
```

**`fonts/` and `icons/` are new as of 22 Sep and easy to miss.** Without `icons/` the
tab bar shows five blank tabs — the icons are masks, so a missing file draws nothing
rather than a broken image. Without `fonts/` the app silently falls back to system type
and stops looking like the design.

Every one of them is referenced by the app — verified by grepping `index.html`,
`sw.js`, `manifest.webmanifest` and every module for asset paths.

**Do not upload `files.zip`.** It sits in the project root and is not part of the app,
which is why "the eleven root files" used to be ambiguous: counting what is in the
folder gives twelve.

**Never flatten `js/`.** The app is ES modules fetched by path; a flattened folder is
a blank black screen. The same applies to `fonts/` and `icons/`: the paths are fixed.

**After uploading, hard-refresh once.** The service worker serves the previous cache
until the new `CACHE` name takes effect — currently `bunyan-v52`.

## Knowledge session

Owns `js/knowledge/`, `docs/`, `tools/`, plus two files by explicit exception:
`.claude/INGESTION-LOG.md` and this heading in `PROGRESS.md`. Spec:
`.claude/KNOWLEDGE-BASE-INGESTION.md`. Resume from `INGESTION-LOG.md`.

- **20 Oct — Section 1 (inventory and section ledger) done; waiting on owner approval of
  the skip list.** 22 files in `source/`, 2,181 pages, every page in one ledger row:
  935 to extract, 1,009 proposed skip, 75 pass-two checklist, 162 duplicate. Textbook
  ledger is 131 rows, contiguous 1–999, checked by script. No book content extracted.
  The textbook PDF is incomplete: ch 20 lessons 11–12 are missing, and it ends mid-ch 23.
  `null.pdf` is a steroid drug reference, proposed skip in full.
- `source/` gitignore rule verified with `git check-ignore -v` in a scratch repo
  (`.gitignore:2:source/`). **The project folder is not a git repository**, so nothing is
  committed yet, including `INGESTION-LOG.md`.
- `CLAUDE.md` gained one line: website uploads ignore `.gitignore`; never select `source/`.
- **20 Oct — Section 1 approved** (1.6 kept → `scope.js`; ch 3–4 → `adherence.js`).
  `null.pdf` **removed** from `source/` on the owner's instruction. Section 2 started.
- **20 Oct — 1.3 done** (pp 34–43, 222 facts) → `js/knowledge/assessments.js`,
  `scope.js`, `residual.js`. New tools: `tools/count-facts.sh` (fact counter) and
  `tools/serve.ps1` (static server on :8777, refuses `source/` and `.claude/`; this
  machine has no node or python). All knowledge files import cleanly in the browser.
- **20 Oct — 1.4 done** (pp 44–46, 56 facts) → `residual.js` `injury-regions`.
- **20 Oct — 1.6 done** (pp 51–53, 79 facts) → `js/knowledge/scope.js`: 24 hard-limit
  rules (in-scope, out-of-scope, preconditions, referral triggers, conduct). Each
  trainer rule carries an `agentReading` — Bunyan's interpretation, labelled, awaiting
  owner review (INGESTION-LOG open question 12). **Chapter 1 complete.** Next: 3.1 p94.
- **20 Oct — 3.1 done** (pp 94–100, 144 facts) → new `js/knowledge/adherence.js`.
- **20 Oct — 3.2 done** (pp 101–105, 117 facts) → `adherence.js` barriers and goals.
- **20 Oct — 3.3 done** (pp 106–115, 181 facts) → `adherence.js` social influence, support types, groups.
- **20 Oct — 3.4 done** (78 facts) and 3.5 summary checked. **Chapter 3 complete** → `adherence.js` (14 exports). Next: 4.1 p122.
- **20 Oct — 4.1 done** (85 facts) → `adherence.js` determinants, techniques, expectations.
- **20 Oct — 4.2 done** (75 facts) → `adherence.js` stages of change.
- **20 Oct — 4.3 done** (88 facts) → `adherence.js` communication.
- **20 Oct — 4.4 done** (52 facts) → `adherence.js` motivational interviewing.
- **20 Oct — 4.5 done** (186 facts) → `adherence.js` strategies (goals, planning, self-monitoring, cognitive).
- **20 Oct — 4.6 done** (66 facts) → `adherence.js` intake. All chapter-4 lessons done.
- **20 Oct — Chapter 4 complete** (4.1–4.6, 554 facts) and study-guide checklists run for
  chapters 1, 3 and 4 (32 more facts, tagged `SG.n`). `tools/count-facts.sh` rewritten
  (v2, brace-aware); two ledger counts corrected. Next: 5.1 p157 (anatomy).
- **20 Oct — 5.1 done** (116 facts) → new `js/knowledge/anatomy.js`.
- **20 Oct — 5.2 done** (125 facts) → `anatomy.js` skeletal.
- **20 Oct — 5.3 done** (78 facts) → `anatomy.js` joints, bone life course.
- **20 Oct — 5.4 done** (128 facts) → `anatomy.js` muscular. All chapter-5 lessons done.
- **20 Oct — Chapter 5 complete** (447 facts) → `anatomy.js` (8 exports); study-guide checklist ch 5 run (5 facts). Knowledge files total 125.8 KB. Next: 6.1 p206.
- **20 Oct — 6.1 done** (149 facts) → `anatomy.js` cardiovascular, `assessments.js` resting heart rate.
- **20 Oct — 6.2 done** (105 facts) → `anatomy.js` respiratory; `scope.js` + abnormal-breathing referral.
- **20 Oct — 6.3 done** (150 facts) → `anatomy.js` endocrine.
- **20 Oct — Chapter 6 complete** (494 facts + 8 SG) → `anatomy.js`, new `nutrition-principles.js`, `assessments.js` resting HR, `scope.js` +2 referrals. 154.5 KB total. Next: 7.1 p243.
- **20 Oct — 7.1 done** (41 facts) → `anatomy.js` movement-science terms.
- **20 Oct — 7.2 done** (84 facts) → `anatomy.js` planes of motion.
- **20 Oct — 7.3 done** (50 facts) → `anatomy.js` muscle actions.
- **20 Oct — 7.4 done** (90 facts) → `anatomy.js` muscle roles, 19 tagged muscles. Gap found: the muscle appendix is not in the PDF.
- **20 Oct — 7.5 done** (142 facts) → `anatomy.js` force; **new `js/knowledge/imbalances.js`**
  (2 partial patterns); **new `MUSCLE_MAP`** (46 muscles → library tags, one vocabulary);
  **new `tools/check-muscles.html`** (vocabulary check — OK).
- **20 Oct — Chapter 7 complete** (480 facts + 10 SG) → `anatomy.js` (18 exports), `imbalances.js` seeded, `MUSCLE_MAP` 49 muscles. 189 KB total. Next: 8.1 p289.
- **20 Oct — 8.1 done** (78 facts) → `nutrition-principles.js` energy and fuels; 3 source inaccuracies recorded.
- **20 Oct — 8.2 done** (78 facts) → `nutrition-principles.js` energy systems.
- **20 Oct — 8.3 done** (86 facts) → `nutrition-principles.js` exercise energy, work:rest, talk test, fat-burning myth.
- **20 Oct — Chapter 8 complete** (315 facts + 8 SG) → `nutrition-principles.js` (6 exports).
  Bunyan's MET formula verified consistent with the source. **Open question 16:** the source
  says all RMR equations, incl. Mifflin-St Jeor, tend to underestimate — no change made.
  208 KB total. Next: 9.1 p312.
- **20 Oct — 9.1 done** (83 facts) → `scope.js` nutrition boundary (3 rules), `nutrition-principles.js` basics.
- **20 Oct — 9.2 done** (206 facts) → `nutrition-principles.js` protein (targets per population kept separate).
- **20 Oct — 9.3 done** (142 facts) → `nutrition-principles.js` carbohydrate.
- **20 Oct — 9.4 done** (122 facts) → `nutrition-principles.js` lipids.
- **20 Oct — 9.5 done** (325 facts) → `nutrition-principles.js` micronutrients, hydration. Open question 18 (water goal default).
- **20 Oct — 9.6 done** (83 facts) → `nutrition-principles.js` weight management; `scope.js` + weight/medication referral.
- **20 Oct — 9.7 done** (119 facts) → `nutrition-principles.js` food labels.
- **20 Oct — 9.8 done** (172 facts) → `nutrition-principles.js` goal strategies. **Open question 19:** Bunyan gain +250 vs source 350–500.
- **20 Oct — Chapter 9 complete** (1,253 facts + 5 SG) → `nutrition-principles.js` (15 exports),
  `scope.js` nutrition boundary (32 rules total). **Open questions 17–19** (alcohol kcal, water
  default, gain surplus). Knowledge files total 265 KB; still lazy-loadable modules. Next: 10.1 p382.
- **20 Oct — 10.1 done** (63 facts) → new `js/knowledge/supplements.js` (education only).
- **20 Oct — 10.2 done** (292 facts) → `supplements.js` regulation, reference values, labels, third-party testing.
- **20 Oct — 10.3 done** (352 facts) → `supplements.js` health supplements.
- **20 Oct — 10.4 done** (236 facts) → `supplements.js` ergogenic aids; `scope.js` + stimulant referral and **no PED guidance** (owner's instruction).
- **20 Oct — Chapter 10 complete** (943 facts + 9 SG) → new `supplements.js` (9 exports,
  education only); `scope.js` now 34 rules incl. `no_ped_guidance`. Knowledge files 306 KB,
  still on-demand modules (nothing in the app imports them). Next: 11.1 p420 (assessment).
- **20 Oct — Owner instruction:** all steroid content removed from `js/knowledge/`
  (`supplements.js`, `scope.js`); a generic banned-drug refusal stays. Applies to all
  future sections. Owner also asked for autonomous progress to the end.
- **20 Oct — 11.1 pp 420–429 done, 146 facts.** `assessments.js` + `SCREENING` (why screen,
- **20 Oct — 11.2 pp 430–433 done, 25 facts.** `assessments.js` + `PROTOCOL`: comfort and
- **20 Oct — 11.3 pp 434–438 done, 48 facts.** `assessments.js`: `resting_heart_rate` +
- **20 Oct — 11.4 pp 439–453 done, 157 facts.** `assessments.js` + eight entries: BMI
- **20 Oct — Chapter 11 complete** → `assessments.js` (20 entries + SCREENING, PROTOCOL), `imbalances.js` causes/injuries, `scope.js` +2 referrals. Open question 20 (test termination criteria image-only).
- **20 Oct — 12.2 pp 471–475 done, 116 facts.** `assessments.js` + `static_posture`
- **20 Oct — 12.3 pp 476–494 done, 192 facts.** `assessments.js` + `dynamic_posture`,
- 20 Oct — 12.4 (70 facts; gap 6, later performance tests missing), 12.5 (66, incl. pain referral rule), 12.6 checklist (9) done.
- 20 Oct — SG ch12 checklist (1 new, SG.12). Chapter 12 complete except gap 6.
- 20 Oct — Chapter 13 done: new phases.js (13.1 69, 13.2 68, 13.3 106, 13.4 1 facts); SG ch13 checked.
- 20 Oct — 14.1–14.4 done: new corrective.js and cues.js (37/71/28/106 facts); new tools/check-cues.html.
- 20 Oct — 14.5 static stretching done (99 facts; 17 stretches, 5 cued).
- 20 Oct — 14.6 (37) and 14.7 (76, incl. controversial stretches) done; SG ch14 checked. Chapter 14 complete.
- 20 Oct — Chapter 15 done: new cardio.js (13/92/76/143/24 facts); gap 7 (cardio stage 5 absent from PDF); SG ch14 p45 + ch15 checked.
- 20 Oct — Chapter 16 done: new core.js (53/72/112/91 facts), posterior tilt pattern, 26 exercises cued; SG ch16 checked.
- 20 Oct — Chapter 17 done: new balance.js (23/59/77/42 facts) incl. ankle-instability rehab facts; 28 exercises cued; SG ch17 checked.
- 20 Oct — Chapter 18 done: new plyometrics.js (48/77/44 facts); 37 exercises cued; SG ch18 checked.
- 20 Oct — Chapter 19 done: new saq.js (46/106/44 facts); gap 8 (SAQ cone drill descriptions absent); SG ch19 checked.
- 20 Oct — 20.1–20.6 done: new acute-variables.js (principles, adaptations, all ten variables, Table 20-3, 14 systems, safety, progression); open question 21 (plan.js numbers vs source).
- 20 Oct — 20.7–20.10 and 20.13 done (exercise key points + cues; cue audit trimmed 5 unsupported cues; 51 cued). SG ch20 checked. Chapter 20 complete except gap 1.
- 20 Oct — Chapter 21 done: phases.js now has PERIODIZATION, TEMPLATE, MOVEMENT_PATTERNS, PHASE_VARIABLES for all 5 phases (synopsis tables recovered from the study guide), GOAL_PLANS (fat loss only; gap 9).
- 20 Oct — Chapter 22 done: new modalities.js (brand names generalised); gap 10 (free weights/cables sections absent); SG ch22 checked.
- 20 Oct — Chapter 23 done: new conditions.js (3 populations, 9 conditions, residual chronic-conditions migrated); scope.js +7 medical rules. TEXTBOOK COMPLETE (gaps 1,2,5–10 logged). Next: handouts, residual review, §3/§4/§7.
- 20 Oct — All handouts done (217 facts: 1RM rule, 5 sample sessions, templates, intake extras, form checks, PAR-Q+ logic). Ledger has no todo rows left.
- 20 Oct — End-of-book residual review: 4 topics migrated (glossary.js, epidemiology.js, injuries.js new; conduct → scope.js); 10 residual entries remain; counts verified.
- 20 Oct — Corrective SEQUENCE filled; name-reconciliation proposal (1 muscle flag, 3/3 hand-check OK); docs/erd.md, uml.md, flows.md (6 diagrams, all render). REMAINING: docs/COVERAGE.md + five-section re-read.
- 20 Oct — Alcohol removed from all knowledge files and docs (owner instruction); OQ17 withdrawn.
- 20 Oct — docs/COVERAGE.md written: page accounting (1,239), 11,402 facts / 22 files, honest pass-two reading, residual, refused, thin sections, open questions, five-section random re-read (2 gaps in 5 sections, both fixed). EXTRACTION TASK COMPLETE.
- 20 Oct — Spec items: Arabic for 83 cues (RTL verified); diagrams confirmed + ERD activation gap fixed; reconciliation re-run vs GitHub (unchanged); 44 new-exercise proposals in tools/, all without images.
- 20 Oct — **Moved (owner):** `docs/COVERAGE.md` → `.claude/COVERAGE.md`, so the coverage report (which names the textbooks) is not published by GitHub Pages; earlier lines that say `docs/COVERAGE.md` mean this file. `COACHING-INTELLIGENCE.md` and `SESSION-AGENT.md` moved from Downloads into `.claude/` so cloud sessions can read them.
- 20 Oct — **NOTE FOR THE APP SESSION — cross-folder change, approved by the owner as a one-off exception to folder ownership.** Three small edits outside the knowledge folders, so the Arabic cues reach `t()`:
  1. `js/i18n/dict.js`: imports `AR` from `../knowledge/cues.js` and merges it into its own `AR` map. The app's own strings win on any clash.
  2. `tests/architecture.mjs`: adds a `knowledge` layer (`js/knowledge/`) that may import nothing. `i18n` may now read it.
  3. `sw.js`: precaches `./js/knowledge/cues.js` and bumps `CACHE` by one.

  Nothing else in `js/i18n/`, `js/ui/` or the tests was changed. If you edit `dict.js`, keep the merge line after the `AR` literal.


- 20 Oct — **Salvaged fixes:** the two 13 Oct UI fixes that never reached GitHub (`patch.js` keyed lists, `photos.js` URL cache) are rebased onto main @ 38126ac as diffs in `.claude/salvaged-fixes.md`, for the session working on main. Not applied here. This folder's other app code is stale and discarded.
---

<!-- Merged 20 Oct from GitHub main (38126ac): the coaching-intelligence session's progress file, kept whole and unedited below. Headings demoted one level. -->

## Progress: coaching intelligence

Where the `COACHING-INTELLIGENCE.md` brief stands, phase by phase, with what checks each
claim. Updated at the end of each round of work.

### Phases

| Phase | State | Where |
| --- | --- | --- |
| 0. Licence rules | Kept throughout. AGPL projects were read for ideas only; no code was copied. Every dataset, formula and idea is in `CREDITS.md` with its licence. | `CREDITS.md` |
| 1. Evaluate the reference projects | Done. The owner said to carry on without waiting for approval, and Phase 2 followed in the same branch; `EVALUATION.md` records that. | `EVALUATION.md` |
| 2. The coaching engine | Done: weekly volume against landmarks, fatigue from RPE at the same load, estimated-max trends, autoregulated progression, weak points, and the insights that rank them. Pure functions with tests. | `js/coach/` |
| 3. OpenPowerlifting percentiles | Done: raw only, adults, best per lifter, IPF classes, deciles. Only the three judged lifts get a percentile. Built by `tools/opl-percentiles.py`; the table is 3.7 KB and the source is never committed (`.gitignore`: `*.opl.csv`). | `js/coach/percentile.js`, `js/coach/powerlifting.js`, Progress → Detailed → Strength |
| 4. How coaching is surfaced | Done. See below. | Coach → Coach AI |

### Phase 4, rule by rule

- **One insight at a time.** Coach AI shows the single most important finding or insight, then "N more things the coach sees" behind a tap. The plan check, when it is opened on purpose, shows them all. The dot on the Coach tab counts them all. *Test: "Phase 4: Coach AI shows the most important thing first…"*
- **Always explain.** Every card says what it saw, in the person's own numbers, and why it matters ("The same 80 kg × 8 went from RPE 7 to 9 over your last 4 sessions…"). The coach chat answers the same way.
- **Always overridable.** Nothing changes without a tap, and every change has Undo. "Keep it as it is" and "Not now" are recorded, so the card does not return next session; it comes back only if the numbers behind it change. *Tests: "Coach: an insight set aside stays aside…", "Plan check: … kept until the numbers change".*
- **Never clinical.** Training language only. For pain, the coach chat says to stop the exercise that causes it and to see a doctor or physiotherapist if it lasts, and that it cannot tell what it is.
- **Earn silence.** With nothing worth saying, Coach AI shows one quiet line ("On track. Nothing to change."), with no heading, no cards, no footnote and no dot. *Tests: "Coach: a log that is on track gets no coach card", "Phase 4: one card at a time until there is nothing to say…".*
- **Arabic.** Every string goes through `t()` with an Arabic entry and is checked in RTL. Figures are isolated as one left-to-right run.

The owner asked for two more surfaces, and both follow the same rules:
- **Progress → Simple**: five plain answers.
- **Ask the coach**: a guided chat in Coach AI that answers from the log, offline, with no model and no network.

### Acceptance criteria

| Criterion | State |
| --- | --- |
| `js/coach/` contains no DOM access | Met. No `document`, `window`, storage or network in `js/coach/*.js`; only its test page touches the DOM. |
| Every coaching function returns a defined result on an empty log | Met. Covered by the coach tests ("empty log" cases). |
| No `NaN` or `undefined` reaches any caller | Met. `t.clean()` checks results all the way down. |
| Percentile tables under 100 KB; the 250 MB source not committed | Met. 3.7 KB; the source is git-ignored. |
| `CREDITS.md` names every dataset, its licence and its use | Met. |
| `EVALUATION.md` exists and was approved before Phase 2 | Exists. The owner chose to proceed without a separate approval step. |
| No AGPL code copied | Met. |
| No new screens before `MASTER-BACKLOG.md` items 1–11 | `MASTER-BACKLOG.md` is not in the repository. The new screens (the Coach hub, Progress → Simple, the chat) were the owner's own requests. |

### Verification

- `node tests/coach.mjs`: all assertions pass (90, including the chat's question matcher).
- A real export with several weeks of data: checked against the owner's own coach program and log, which stay on the build machine and are not committed. The insights were ones a coach would say; the stale-card bugs found this way are fixed.
- A one-session log says "not enough yet" everywhere and invents no trend. *Test: "Phase 4: one session and one weigh-in…"*
- Fully offline: the installed app opens with the network off, every tab works, food search works and the coach chat answers. *Test: "Offline: with the network off…"* Every module the app loads is in the service worker's precache.

## Coaching engine session (js/coach/, branch claude/happy-davinci-vydujg)

- 20 Oct — **SESSION-RULES.md created** (owner-approved one-off exception to folder ownership): the ownership table from SESSION-PLAN.md, copied, nothing more. Note: the table has no row for a coaching session; js/coach/ ownership is per the owner's instruction to this session.
- 20 Oct — **Audit before code.** Phase 2 (2.1–2.6) already exists in js/coach/ and passes `node tests/coach.mjs` (147). Owner: extend, do not rebuild; js/engine/ return shapes unchanged.
  - js/knowledge/ has **no strength-ratio norms** (searched every file; assessments.js bench/squat strength tests carry no norms). weakpoints.js's RATIOS are unsourced → to return "no reference data" (owner decision).
  - js/knowledge/ has **no MEV/MAV/MRV**. BY_ADAPTATION is sets per exercise per session, a different measure, not a second landmark source.
  - **Open, for the app/engine session:** `js/engine/body.js` `bmrOf` falls back to a hardcoded 86 kg when the profile has no weight and there are no weigh-ins (`num(p.weight,86)`). CLAUDE.md: body weight comes from the profile, never hardcoded. Not changed here.
  - **Open, layer rule:** `tests/architecture.mjs` allows js/coach/ to import only js/coach/; js/engine/ imports js/coach/ (lifts.js uses coach/util.js `e1rm`, the one Epley implementation). Awaiting owner decision on how 2.7A gets BMR/targets.
- 20 Oct — **2.5 done** (72e7cb8): weakpoints.js has no unsourced ratios; `weakPoints()` returns no findings, `weakPointReport()` returns `no_reference_data`. `REFERENCE` is empty until sourced norms exist. Cardio-with-no-sets cases added to the strength, fatigue, autoreg, insights and weak-points tests.
- 20 Oct — **2.7 pure core done** (e3df8d6): `js/coach/reconcile.js` (`reconcileNutrition`, `reconcileTraining`) and `js/coach/context.js` (`addFact`, `removeFact`, `listFacts`, `readContext`, `emptyContext`, `KINDS`), with tests. All coach tests: 219 pass (`node tests/coach.mjs` runs 156 of them; see request 1). Architecture rules and the engine tests (355) still pass.
- 20 Oct — **docs/FORMULA-RECONCILIATION.md** written (owner-requested exception: docs/ is the knowledge session's): 17 rows, book against app. **No formula changed.** Owner's rule from 20 Oct: the book is the default, and a changed formula is applied to the whole history at once, never leaving old entries on the old one. The log stores raw inputs only, so a change recomputes history by itself, except `goals` (rebuild it when the formula ships).

**Requests from the coaching engine session (outside js/coach/ — not done here):**
1. `tests/coach.mjs` — add `"context","reconcile"` to `names`. Until then only `js/coach/test/index.html` runs them.
2. `tests/architecture.mjs` — let the coach layer import `js/engine/body.js` (pure, already in `PURE`; no cycle). The owner asked for one thin wrapper in js/coach/ that gets BMR and targets from the engine; the current rule (`coach: ["coach"]`) forbids it. Note: BMR and targets live in `body.js` (`bmrOf`, `macroTargetsOf`), not `nutrition.js`, which reads state.js and so cannot be imported by pure code. **The wrapper is not written until this rule changes.**
3. `js/schema.js` / state — a per-profile `context` field holding `js/coach/context.js`'s store (`{v, next, items}`); absent = empty.
4. `js/engine/body.js` `bmrOf` — the hardcoded 86 kg fallback (above). The 2.7A BMR floor must not rest on it.
5. **`CLAUDE.md`** (owner) — "Formulas — do not change these" conflicts with the 20 Oct rule that the book is the default. Update it before any formula row in docs/FORMULA-RECONCILIATION.md is changed, or every later session will read the change as a violation.
6. Knowledge session — `nutrition-principles.js` `GOAL_STRATEGIES`: the `bunyan` notes are stale. "lose" is now 20% of maintenance capped at 750, not TDEE − 500; "gain" is 10% capped at 300, not +250 (`js/data/goals.js`).

### ⚠ PRIORITY — two bugs for the app session (owner, 20 Oct) — both DONE 20 Oct, see "App session — 20 Oct" below

**P1. `js/engine/body.js` `bmrOf` defaults to 86 kg when no weight exists** (`num(p.weight,86)`). That is the owner's own body weight hardcoded as a fallback: every other profile with no weight silently gets the owner's BMR, and every target derived from it (maintenance, calories, macros) is wrong. It also breaks `CLAUDE.md` ("body weight comes from the profile, never hardcoded"). **Fix:** with no weigh-in and no profile weight, return a "no weight set" result and prompt for a weight, never a default. (The coach's wrapper `js/coach/targets.js` already refuses to call it without a real weight.)

**P2. Two calorie floors.** `targetKcalOf` lets a weight-loss target fall to 0.95 × BMR, which sits **below** the BMR floor the owner set for weekly reconciliation (2.7A). Two floors is the inconsistency being removed. **Fix:** raise the engine's floor to BMR itself, so there is one floor in the app. Nothing automated may take a user below BMR.

### Book values to adopt — for the app session (owner, 20 Oct: the book is the default) — adopted 20 Oct except sets, rest and sessions a week; see "App session — 20 Oct" below

Details and sources in `docs/FORMULA-RECONCILIATION.md`. Each is in `js/data/goals.js` or `js/engine/`, outside the coach's folder. Logged history is not affected (targets and plans are worked out when read); rebuild the stored `goals` when each ships.
- **Fat-loss deficit:** book a moderate **500 kcal/day** (`nutrition-principles.js` `GOAL_STRATEGIES.fatLoss.moderateDeficit`, 9.8). App: 20% of maintenance, capped at 750 (`goals.js` `lose`).
- **Muscle-gain surplus:** book **350–500 kcal/day**, noting a surplus may be unnecessary with high protein (`GOAL_STRATEGIES.muscleGain.surplus`, 9.8). App: 10%, capped at 300 (`goals.js` `gain`).
- **Protein in a deficit:** book **2.4 g/kg** lessens fat-free-mass loss (`GOAL_STRATEGIES.muscleGain.protein.higher`, `fatLoss.protein.findings`, 9.8). App: 2.0 g/kg for "lose".
- **Rep, set and rest ranges:** book Table 20-3 (`acute-variables.js` `BY_ADAPTATION`, 20.3). **Maximal strength 1–5 reps × 4–6 sets at 85–100% 1RM, rest 3–5 min; hypertrophy 6–12 × 3–6 at 75–85%, rest 0–180 s; stabilisation/endurance 12–20 × 1–3 at 50–70%, rest 30–60 s; power 1–10 × 3–6, rest 3–5 min.** App: `goals.js` `TRAIN` (strength main lifts 3–5 reps, rest × 1.3; endurance 10–15, rest × 0.6) and `plan.js` `LEVELS`. Open question 21.
- **Sessions a week by training status:** book beginner 2–3, intermediate 3 (total body) or 4 (split), advanced 4–6 (`VARIABLES.frequency.byStatus`, 20.3). No app counterpart.

### For the Knowledge session

- `nutrition-principles.js` `GOAL_STRATEGIES`: two `bunyan` notes describe the app's old targets. `fatLoss.moderateDeficit.bunyan` says "matches Bunyan's 'lose' target (TDEE − 500)"; it is 20% of maintenance capped at 750. `muscleGain.surplus.bunyan` says "TDEE + 250"; it is 10% capped at 300 (`js/data/goals.js`). Please correct them.
- **Knowledge-base shortfall:** no MRV (or MEV/MAV) for Forearms, Adductors or Neck. The coach's only landmarks are `js/coach/landmarks.js` (RP), which has none for them, so missed sets for those muscles move under the one-set-per-session limit alone, and the result says there is no recovery-ceiling data.

### Coaching engine session — 20 Oct, round 3

- **`tests/architecture.mjs`** (owner-approved one-off exception): the coach layer may now import `js/engine/body.js` (`"engine:body"`), pure and with no cycle. Request 2 above: done.
- **`CLAUDE.md`** (owner instruction): "Formulas — do not change these" replaced with the owner's formula policy and the current choices. Request 5 above: done. **Formula changed: none.** Estimated 1RM stays Epley, capped at 12 (owner decision).
- **`js/coach/targets.js`**: the thin wrapper. `dayTargetsFor` and `reconcileWeekFor` take BMR and targets from `body.js`; no weight → `no_weight`, never a default; past days use the weigh-ins up to that day.
- **Training reconciliation moves what fits:** `kind` adjust / partial / week_fine, with missed, moved and gone per muscle ("1 of 6 moved to Saturday, the other 5 are gone"). A muscle with no MRV moves under the one-set limit alone and is marked `ceiling:"none"`. Results carry `landmarks.js` `BASIS` ("practitioner heuristics … not measured constants").
- Tests: 235 pass in `js/coach/test/index.html` (checked headless) and in Node; `node tests/coach.mjs` still runs only the original ten files (request 1 open). Architecture and engine tests pass.

### App session — 20 Oct

**Salvaged render fixes** (8cb0436): `.claude/salvaged-fixes.md` applied exactly. The base blobs matched (patch.js 7bee43a, photos.js f405001). `js/ui/patch.js` inserts or drops a keyed element where the list gained or lost one (`keyAhead`) instead of replacing every row after it; `js/ui/photos.js` keeps each photo's address by id and revokes only the ones removed. CACHE bunyan-v134. Full browser suite 192/192 before the rebase onto f3154d4.

**P1 done: no weight is never a default weight.** `bmrOf` returned the owner's 86 kg for any profile without one. Now:
- `js/engine/body.js`: `weightOf` (weigh-in, else profile, else 0) and `missingOf` ("no_profile" without age or height, "no_weight" without a weight, the coach's words). `bmrOf`, `tdeeFormulaOf`, `targetKcalOf`, `kcalFloorOf` and `macroTargetsOf` return **null** when something is missing; `maintenanceInUseOf` returns `{kcal:null, source:"none"}`. A learned maintenance with no weight still gives no target, since the floor needs BMR.
- The same 86 was in four more places, two of which **wrote it**: the weigh-in sheet's stepper started at 86 and Save kept it as a weigh-in (`sheets.js`, `handlers/progress.js`); the You sheet prefilled Weight with 86 and Save stored it as the profile weight (`settings.js`); the stepper's +/- stepped from 86 (`handlers/session.js`). Now the weigh-in is an empty field to type into when no weight is known, Save with nothing typed saves nothing (and checks 30–300 kg), and the You sheet's Weight is empty until entered.
- Every caller handles null and asks for what is missing: Targets ("Log your weight…" with Log weight, or the You sheet when age/height are missing too), the chat's calories, protein and goal answers, the plan-check fixes and the chat's goal/kcal buttons (open the weigh-in), Use these targets, the assessment preview, `learnedDiffers`. Strings through `t()` with Arabic; checked in RTL.
- Also fixed in the weigh-in sheet: its instruction line and Save label were raw English, not through `t()`.

**P2 done: one floor, BMR.** `kcalFloorOf` = BMR, never under 1,200 kcal (women) / 1,500 (men); the old 0.95 × BMR while losing is gone. It applies to every goal's target and to the chat's "eat N kcal less" step (which only had 1,200/1,500). Nothing automated now sets a target under BMR. The 1,200/1,500 minimum stays as an absolute minimum and only binds when BMR is below it (a small, older woman); the coach's reconciliation (`js/coach/reconcile.js`) holds days at BMR alone, so for such a person a reconciled day could sit between BMR and 1,200. Owner to decide whether the minimum stays.

**Formula changed: the textbook's values (owner, 20 Oct; docs/FORMULA-RECONCILIATION.md rows 2, 3, 4, 7, 13).** Formula version 2, from 20 Oct 2026:
| What | Was (version 1) | Now (version 2) |
| --- | --- | --- |
| Fat-loss deficit | 20% of maintenance, at most 750 | **500 kcal/day**, fixed (`goals.js` `lose.fixed`) |
| Muscle-gain surplus | 10% of maintenance, at most 300 | **350 kcal/day**, fixed — the low end of the book's 350–500, since most of a larger surplus is stored as fat (`gain.fixed`) |
| Protein, fat loss | 2.0 g/kg | **2.4 g/kg** (`lose.protein`) |
| Lowest target | max(0.95 × BMR while losing, 1,200/1,500) | max(BMR, 1,200/1,500), every goal |
| Strength main lift reps | 3–5 | **1–5** (`TRAIN.str.main`) |
| Endurance reps | main 10–15, accessories 12–15 | **12–20** both (`TRAIN.end`) |
Recomposition and Get stronger keep a capped share of maintenance (the book gives no figure for them). `kcal` stays on lose and gain as the direction the plan check reads. Not changed, not asked: sets and rest by adaptation (strength main lifts get 3–4 sets and 150–240 s rest against the book's 4–6 sets and 180–300 s; endurance main lifts 60–120 s against 30–60 s), sessions a week, power's 1–10. Recomposition's protein stays 2.2 although it runs a deficit (the book's 2.4 is "in a deficit"): owner to decide.

**History under one method.** Logged entries store only what was entered, so estimated maxes, volume, BMR, maintenance and every suggested target recompute by themselves. The stored targets (`goals`) do not: `js/engine/retarget.js` rebuilds them once per profile (`formulaV` 1 → 2, at start-up, profile switch and restore) **where they are exactly what version 1 produced** (energy in tens, fat the goal's share, carbs the rest, protein version 1's g/kg of a weight the profile has had) and version 2 gives this person different numbers. Targets typed on the Targets screen, read from a PDF or moved by a coach step are the person's and are kept; the Targets screen offers the new suggestion beside them. Rebuilt targets say so in a toast with Undo. Without a weight they are left as they are. Generated programs keep the rep ranges they were made with (they are the person's, possibly edited); a plan generated from now uses the new ranges. `formulaV` is deliberately not in `DEF`, or `normalize` would mark old blobs current.

**Found, not fixed — owner to decide:** a new profile's `goals` default (`js/schema.js` `DEF`) is 1,950 kcal, 175 g protein, 170 g carbs, 62 g fat. Those look calculated and are shown as targets before anything is entered — the same kind of value as the 86 kg. Making them empty needs every screen that reads `S.goals` to handle no target; not done in this unit.

**For other sessions:**
- Coaching session: `js/coach/targets.js`'s header says `bmrOf()` falls back to a fixed weight; it no longer does (null, and `missingOf` gives the same "no_profile"/"no_weight"). If the reconciliation should use the app's one floor including the 1,200/1,500 minimum, take `kcalFloorOf` instead of `bmrOf` for `bmr`.
- Knowledge session: `docs/FORMULA-RECONCILIATION.md` rows 2–4, 7 and 13 are now adopted (above). `nutrition-principles.js` `GOAL_STRATEGIES`: "lose" is now TDEE − 500 (the old note is right again); "gain" is TDEE + 350, not + 250.
- Request 1 (`tests/coach.mjs` names) is still open: `context`, `reconcile` and `targets` pass when run directly (79 tests, run against these changes).

Tests: engine 388 (new: `js/engine/test/retarget.test.js`, body tests for no weight and the floor), coach 156, architecture (153 modules, `retarget.js` pure and precached), browser suite 198/198 (six new: no weight on Targets and the weigh-in, the You sheet, the chat, the floor at BMR, the rebuild with Undo, kept targets). CACHE bunyan-v135.

### Design import — 20 Oct

- Design session's files committed from its two published prototypes (workout screen, Ask panel): `design/workout.html`, `design/chat.html`, `design/tokens.css`, and `docs/design/` workout-spec, chat-spec, token-requests, workout-diagnosis, palette-comparison, coachchat-current, arabic-names-audit. Copied byte for byte; the copies shared by both pages were identical.
- **Not recovered:** the captures in `docs/design/current/` (PNGs the diagnosis and CoachChat notes cite) and the Design session's own PROGRESS entries (the main → design system colour re-sync task, the proposed Arabic rope-pushdown name). Neither page published them; they exist only on that session's local branch.
- No change to `js/`, `css/` or `index.html`.

## Workout implementation (6b) — branch session/workout-impl

Owner's brief, 20 Oct: build docs/design/workout-spec.md into the app, workout screen only (not the Ask panel). Note: SESSION-RULES.md has no 6b row; this session edits `js/ui/` (Stabilise's) and `index.html` per the owner's instruction for this task.

- 21 Oct — **Tokens** (token-requests.md §2–§4, approved 20 Oct): `--onDanger` (#FFFFFF, all six themes); `--color-action-fill` / `--color-action-edge` (Red: accent-deep, with a 1.5px Machine Red edge in Red dark; Blue and Sage: accent); `--color-danger-action-fill` (danger-deep). Applied to the primary `.btn`, the confirm sheet's primary, the destructive confirm (now danger-deep + onDanger, no `#fff`), and the Red dock pill (accent-deep). Other accent-gradient fills with labels elsewhere in the app (`.btn.fadd`, `.thero2 .btn`, `.pill.a`, `.tnext`, day chips…) are **not** changed: outside the workout screen. Listed for a follow-up.
- 21 Oct — **Components** (`js/ui/views/session.js` `vLogger`, `js/ui/workout.js`, `js/ui/handlers/session.js`, `js/ui/actions.js`, `js/ui/sheets.js` done sheet, CSS in `index.html`): WorkoutHeader (glass only here; "n sets logged" and the Resting bar gone), ExerciseLine (ⓘ → exercise sheet, ⇄ swap, + Warm-up, + Set), RestBand (replaces the full-screen rest; `#rest` stays empty; time-up band `role="alert"` on the action fill; alarm unchanged), SetCard (76/56px numbers as inputs that select on focus, 56px steppers from `incrementFor` → `incrementOf`, RPE chips 6–10 when asked), LogControl (logs from the rest, ~2 s "Set n logged" + Undo, 700 ms guard kept, Undo ignored for 800 ms after a log), NextExercise, SetHistory (✕ leading, delete confirms in the row, tick takes back), WarmUpSet (`e.wuq` queue; logged sets carry `wu:true` exactly as before), Tools (Skip/Add tiles, Remove/Something hurts? quiet links), WorkoutComplete (ok check, stats, PR card and Progression earned moved here). The 3D figure, photos and tags are no longer on the screen (they are in the ⓘ sheet). The segment strip and ‹ › arrows are gone (NextExercise and the title's list replace them; the swipe stays). Flat page on the workout: `body.wkflat` hides the ground and drawing.
  - Volume, records and progression maths unchanged. Warm-ups still `wu:true`; `recordIn` already skips them.
  - **Decisions taken (flag for owner):** (1) bodyweight lifts: `incrementOf` returns 0 for Bodyweight equipment, so their added load steps by `incrementOf`'s "Other" step (2.5 kg / 5 lb, capped at a tenth of the load, at least 1 kg). (2) Logged sets are no longer edited in place on this screen (the rows are text, per the spec); fix by tick-undo, or after the workout with Edit. (3) The prototype's cue "Hold the weight, chase a rep" stands for the engine's own note; the card shows `recommend().note`, the actual reason. The string is in the dictionary but not shown. (4) `syncDraft` now skips warm-ups when pre-filling a working set (otherwise the working set would start at the warm-up's weight).
  - Old CSS for the full-screen rest (`.rt*`, `.restwrap`) and the exercise hero (`.exhero`) is now unused; left in place for a cleanup pass.
- 21 Oct — **Verified and opened as draft PR #47.** Regression suite: 193 pass, 1 fail (the same "Back returns… a tab opens at its top" failure that `main` has); architecture, engine and coach tests pass. Every state checked in headless Chromium at 390 × 844, LTR and RTL, all six themes, offline: no page errors, no text below AA. Not checked: the header blur on a real iPhone.
- 21–26 Oct — **Workout screen, revised (owner's redesign brief of 21 Oct, which supersedes parts of the spec):** selective card glass (translucent `--card` + rim over the flat page; only the header blurs); compact sizes (64px numbers, 50px for 4+ characters, scaling to the column with a container query; 52px steppers; 64px log control; compact rest band); unit beside the number; uppercase value labels; a "Suggested" tag and quieter numbers until a value is touched; "Add warm-up" (flame) and "Add a set" chips; next exercise as one row with its thumbnail; sets as one list with hairlines, delete leading, state ring/tick trailing; **logged values editable in place again** (`editLoggedSet`, as before the redesign); tools read "Skip exercise" / "Add exercise", quiet "Remove exercise" / "Something hurts?". Workout icons moved into `js/ui/glyphs.js` (one stroke style). "How do you feel today?" stays readiness for the day (it adjusts the recommendation), not set feedback, so its wording is unchanged.

## Red repalette and the floating Coach — branch session/coach-float (stacked on session/workout-impl)

Owner's brief, 26 Oct (with a reference image): Red becomes red on night navy, matching the reference; the Coach becomes a floating, contextual assistant instead of a docked destination.

- 26 Oct — **Red repalette** (`index.html` theme blocks, `js/ui/theme.js` swatch, `js/ui/settings.js` icon swatch). Colours sampled from the reference image, not estimated: page `#03060F`, cards `#081224` (card glass `rgba(12,26,52,.62)`), chips and fields `#0E1B30`, border `#1C2A44`, action red `#E7172E` (new `--signal-red`), labels on it `#FFFFFF`, secondary text `#A9B7CE`, dim `#8496B3`, accent as text `#FF5A6A`; the ground is navy lit red from the top right. Red light keeps its Glacier page and takes the same Signal Red with white labels. **White on `#E7172E` is 4.6:1**, so Red's label fill is its accent again (the 20 Oct `accent-deep` + Machine Red edge workaround for Red is removed; the aliases stay for Blue and Sage). The dock pill is Signal Red with a white name. Machine Red (`#FF2E3A`) stays only in the token list and the app icon PNGs (`icon-red-180.png` not regenerated: flagged).
  - **Bug fixed from PR #47:** in Red, dropping the primary button's gloss also dropped its fill (`.btn`'s colour came from `background-image`), so primary buttons such as "Export a backup" and the confirm sheet's primary had no red. They now take `--color-action-fill` as a background colour.
- 26 Oct — **Floating Coach** (`js/ui/coachfab.js`, new; wired in `render.js`, `nav.js`, `app.js`, `handlers/coach.js`, `handlers/common.js`, `handlers/fields.js`, `handlers/session.js`, `sheets.js`, `dock.js`, `views/chat.js`, `views/coach.js`; CSS in `index.html`; precached in `sw.js`). One component, one visibility policy (`fabShown`): the launcher shows on the roots of Train, Food, Progress and Plan; never over a live workout or run, a sheet, the assessment, a builder, a meal, a sub-screen, or while the keyboard is up; it slides away with the dock while scrolling down. The panel opens from it (260 ms scale from the launcher, veil, reduced-motion respected), compact by default (the newest exchange, three questions for where it was opened, the field under the conversation), full height by a tap, closed by ✕, the veil, Escape or the back gesture. It lives outside `#app`, so the screen under it is never rebuilt and closing it returns to exactly where you were. An answer's button that goes elsewhere closes it. **Same conversation and matcher as before** (`S.chat`, `js/coach/intent.js`, `ask()`, `bubble()`, follow-ups in the conversation's language): nothing new is claimed and nothing is sent anywhere. The old full-page chat route (`V.chat`) now opens the panel full height.
  - **During a workout:** "Ask Coach" is the first item of the ⋯ menu; the panel opens over the set with workout questions (what to lift, sore or tired, short on time); closing it leaves the exercise, typed values, sets and rest untouched (regression test).
  - **Fixed while building:** tapping send (or an answer's button) blurred the field and the panel jumped by the dock's height between touch and click, so the tap landed on whatever moved under it. The panel now holds its position through `body.kbleave`.
- **Decision for the owner: the Coach tab.** The brief says to remove the docked Coach tab, but that tab is the **planning hub** (programs, the exercise library, the meal plan, targets, your own foods, Coach AI's weekly check and advice); removing it would cut off all of that. Done instead: the tab is renamed **Plan** (clipboard icon), unchanged inside; only the conversation moved out to the floating Coach. Alternatives if the owner prefers: fold Training planning into Train and Nutrition planning into Food and drop the tab; or a "More" tab as in the reference image.
- 26 Oct — **Workout screen in the mockup's colours** (owner: colours, saturation and the glow of the dark blue rectangles did not match; preference: dark, high-contrast, like an iPhone set to dark large icons). Values sampled from the owner's workout mockup into `--wk-*` tokens: page `#030B19`, cards `#0E1A2E` with a `#2A446E` rim (brighter `#405881` along the top) and a soft blue glow; wells `#13223A`/`#2C4874`; secondary type `#B4CAEB`, dim `#9EB5D2`; the check a `#A8D3FD`→`#92C5FD` gradient with a glow under it; done ticks `#4C85CB`. Exact in Blue dark; Red dark uses the same navy with Signal Red for the check and ticks; Sage and the light modes keep their card glass. Big figures stay white while suggested (the tag says so). Contrast sweep (gradients now measured at every stop): 0 below AA in all 12 theme × direction runs.

## Layout fixes and the coach's action half — branch session/agent-actions

Owner's brief, 26 Oct: Part 1 layout fixes, Part 2 the agent (actions), Part 3 knowledge and voice, then items 16–18 (unstructured input, no guilt-driven restriction, remembered context). Service worker `bunyan-v137`.

- 26 Oct — **Part 1, layout.** The "Ask me anything" card is gone from Plan; the conversation opens only from the floating Coach. The launcher is now **docked beside the dock, in the dock's own band** (`#cfab` anchored to `--dock-lift`, the dock giving up `--dock-h + --s2` on the right when it shows, its circles narrower so the open pill's name still fits at 360px): it can no longer cover a card, a value or a tap target, and the page already ends above the dock (the extra `padding-bottom` that made the dead area under the dock is removed; so is `body.wkflat`'s `min-height`). The panel opens showing the top of the newest exchange (`toEnd()` scrolls to its question, and in compact to the top), not its last line. **Viewport:** every `100vh` used for a layout height is `100dvh` (or `--vvh` from `visualViewport`, with `100dvh` as the fallback); the one exception kept on purpose is `min-height:100lvh` in standalone display mode, the documented iOS dead-band fix — switching it to `dvh` brings that bug back. The viewport is re-read on `pageshow`, `load`, `visibilitychange` and `orientationchange`, twice more after first paint, and when a sheet's scroll lock is released, so a first paint against the wrong height corrects itself without a relaunch. **Not verified by a cold launch from an iPhone home screen** (no device in this session): measured in headless Chromium at 390, 375, 360 and 320 wide, LTR and RTL, with a regression test that scrolls every tab to its end.
- 26 Oct — **Part 2, the agent.** `js/ui/handlers/actions.js` (new): a registry of named actions grouped by domain (`exercise.add/remove/swap/swapToday`, `set.log`, `food.log`, `progress.weighIn`, `plan.calories/goal`, `profile.reassess/open/you`, `cardio.open`), each with a description, parameters and `confirm`. Every one runs **through the branch the screen's own button runs** (`dispatchTap` with the same data-* key: `pickex`, `rmex`, `saveweight`, `logset`, `chatkcal`, `setup`…) or the same function (`logFood`, lent through `common.js` so handler modules still do not import each other). A regression test checks that every tap key the registry uses is a registered branch. Undo is one step for the session: the state an action touches is copied before it runs and put back on Undo.
  - `js/coach/intent.js`: new intents appended, the parser untouched — `exadd`, `exremove`, `exswap` (its own intent: `swap` stays the food swap, and which one a message is decides on what it names), `foodlog`, `weighlog`, `reassess`; plus `kg`/`unit`/`grams` read from the message. A message starting with the verb is that request ("add squats").
  - `js/ui/agent.js` (new): finds what a request names with the matchers the app already has (the program import's `matchExercise`, the picker's `tokenMatch`/`fuzzyRank`, `searchFoods`/`fuzzyFoods`/`parseFoodInput`, the split's day names). It never invents: one good match → a confirmation; several → "Which exercise?"/"Which day?"/"Which food?" with the real entries; only near misses → "No exercise called “…”. Closest:" with real library entries and None of these. A misspelt food now gets the same close-matches shape instead of a silent match (that silent fallback is what answered a training question with food facts).
  - Confirmation, applied and undo follow `docs/design/chat-spec.md`: inline in the panel (never a sheet), the action's own verb ("Add it" → "Added …"), Not now, an applied row with Undo that stays for the session, an undone row. While an action runs the panel stays open over whatever screen it moved to, and the screen's own toast is muted (the row says it).
  - Render granularity: every exchange is in the panel, keyed (`data-k`); compact hides the older ones with CSS, so sending appends one row and the earlier rows are the same DOM nodes (regression test). The "Show the whole conversation" button keeps its place (hidden when not needed) so the positional patcher never shifts the rows.
- 26 Oct — **Part 3, knowledge and voice.** `js/engine/kb.js` (new) reads `js/knowledge/` (acute-variables, nutrition-principles, scope) and returns each number with the entry it came from. New answers for reps, sets, rest, frequency, weekly volume, tempo, warm-up, session length and the 1RM estimate: the knowledge file's range beside the person's own program or log, and the source in More ("From the coaching notes: Training variables 20.3"). The protein answer's range is now the knowledge file's (1.4–2.0 g/kg, nutrition-principles 9.2), replacing a general-knowledge 1.6–2.2. **The scope check runs first, whatever the question:** diagnosis or injury assessment, medication and medical conditions, supplements, and mental health each get who to see and what the app can show instead, citing the `scope.js` rule. Outside what it knows it says what it understood and where to go (height → Profile > You with an Open it button; heart rate → "not something I have data on", with what it can show); nonsense says it won't guess. Every answer leads with one or two sentences (figures in `.num`); the rest is behind More (`<details>`).
  - **Layer rule changed** (`tests/architecture.mjs`): the engine may read `js/knowledge/` (for `kb.js`); `handlers/actions.js` is shared like `registry.js`/`common.js`.
- **Open points for the owner:**
  - The weekly volume range per muscle (e.g. chest 12–20) is **not in `js/knowledge/`**: it is the app's own `js/coach/landmarks.js` (Renaissance Periodization heuristics). The volume answer uses it and says so in its More; the knowledge entry it cites is only "several sets beat one".
  - Some library exercises share one Arabic name (`exName`), e.g. two "بنش بريس"; when they appear together in a choice, the English library name is shown under each. The pending library renames and Arabic name fixes were **not** applied (waiting on the owner's batch review).
  - Not built from the spec: the tab behind scrolling the changed row into view with an "Added" outline (the applied row in the panel says it instead). The answer header still shows the "Coach" label.
  - Older answers that still state the app's own heuristics rather than a knowledge entry: the balance answer's "10 to 20 hard sets a week", the water answer's 35 ml/kg (the app's target arithmetic).
- 26 Oct — **Items 16–18.** Part 1 went into commit 1c80918 together with Parts 2 and 3 (not in a commit of its own); all of it was pushed before items 16–18 were started.
  - **Unstructured input (16).** `situationOf()` in `js/coach/intent.js` (pure) reads a report rather than a question: its signals (missed, didn't, skipped, bad day, tired, stressed, sore, blew, overate…, and the Egyptian Arabic for them, with the prefixes Arabic writes onto words) and what went off (food, training, sleep/energy, pain; "day" when nothing says which). A question is never a report. The answer acknowledges in one clause and asks **one** question with its answers as buttons. Food → "Work out the week" (`reconcileNutrition` in `js/coach/reconcile.js`, against `S.goals` and the engine's BMR, today closed as logged; a day with nothing logged is no history and is said to be uncounted) or "Just log it"; training → "Work out the week" (`reconcileTraining` for fixed-weekday programs, sets per muscle counted the app's way, both numbers said; a rotation loses nothing) or "Just move on"; sleep/energy → "Adjust today" (the low-day effort guidance and the coach's own fatigue reading, if any) or the recovery log; **pain → the recovery log only, no advice** — the old pain answer's advice ("stop the exercise", "train around it") is gone; asked about pain, the answer is the scope referral with what in the next workout loads the area.
  - **No guilt-driven restriction (17).** The reconciliation spreads the gap over the days left, at most 15% a day and never under BMR (reconcile.js's limits), protein held; it never offers a stricter tomorrow and never changes the app's targets ("Your targets in the app stay as they are"). If the gap doesn't fit, the answer is "The week is still fine…", plainly.
  - **Context (18).** A statement about the person's life ("I work 13-hour days", "I can't do squats", "I don't eat pork"; `factOf()` in intent.js) is answered with an offer to keep it **in their words, under the kind they pick** (four buttons, plus Don't keep it); nothing is kept without that tap and nothing is inferred (`js/coach/context.js`, `S.context`, per profile). "What have I told you?" (also a row in Profile) lists every kept fact with a Delete button. Kept facts are said back where they bear: schedule and obstacles on today's workout, short-on-time, session length, frequency and the week's training; food-related ones (by their own words) on the food answers; and an exercise in today's workout that a constraint names ("You said “I can't do bench press”, and Barbell Bench Press is in it.").
  - `tests/coach.mjs` now also runs the `context` and `reconcile` tests (PROGRESS request 1 from 20 Oct): 228 pass.
- 26 Oct — **Fix from the owner's screenshot** ("Can u add push ups to my current week?" with a Push day answered "No exercise called “ups current week”"). Three causes in `js/ui/agent.js`: (1) a day's name was taken as the day wherever its word appeared, so "push" in "push ups" became the Push day — now a day name counts only where it is said as one (after to/from/in/on/for or the Arabic for them, or before day/workout), and only that occurrence is taken out; (2) "current week" and the like were not set aside as filler; (3) a name split or run together ("push ups", "pushups", "push-ups") now matches the library entry directly. Regression test added. CACHE `bunyan-v139`.

## Workout: a one-time swipe hint — branch session/swipe-hint

Owner, 26 Oct: like the first-run guide, an arrow at the right edge of the screen and an animation showing to swipe left for the next exercise. CACHE `bunyan-v142`.

- `js/ui/tour.js` (`swipeHint`): the first time a workout of more than one exercise reaches its first exercise, the screen dims, a tab with an arrow sits at the edge the next exercise comes from (right in English; left in Arabic, where swiping right is next, as `exswipe.js` already does), and a finger slides across from it, looping, over one line: "Swipe left for the next exercise", with "And right to go back. The list at the top reaches any of them." A tap anywhere, Escape, or moving to another exercise puts it away for good (`S.prefs.toured.swipe`, per profile; Profile → Show the guide again brings it back with the other guides). With Animations off or reduced motion, the finger and arrow stand still.
- Regression test added (English and Arabic edges, tap, moving on).
## Chat: scroll in compact, follow-ups in context, a day of history — branch session/chat-context

Owner, 26 Oct (with screenshots): compact can't scroll through messages; the coach doesn't remember the context within the session ("Is it pull ups?" after a close-matches answer got "I won't guess"); erase chat history after 24 h but keep the context. CACHE `bunyan-v141`.

- **Compact scrolls.** Every exchange is in the panel at both sizes and scrolls; compact opens on the newest. "Show the whole conversation" is gone (the ⤢ button remains for full height).
- **Follow-ups.** Within 30 minutes of the last exchange: a typed answer to a pick is that pick ("Is it pull ups?", "the first one", a day's name, "for today"); "yes"/"no" to a waiting change is Add it / Not now (the same tap); "yes" to a choice asks it again; "and squats" / "and a banana" repeats the last request with the new thing. Only what the pick asked for is looked for, never invented (`answerPick` in `js/ui/agent.js`). "yes"/"no" are never read as food names.
- **24-hour history.** Messages older than a day are dropped when a question is asked and when the panel opens. What the person asked the coach to keep (`S.context`, js/coach/context.js) is separate and untouched; it is per profile, saved with the profile and included in backups.
## Workout: the next exercise in view, and no photo flash in the exercise sheet — branch session/workout-next

Owner, 26 Oct: "when I start a workout, I don't see the small reminder of the next exercise; this page should be as simple as possible" and "when I click the i, the 3D video flashes and shows the old start and end photos". CACHE `bunyan-v140`.

- **Next, in view.** The Next card sat under the log button, the feel chips and the recommendation, below the fold on a 375 × 667 phone (or with Display Zoom). It is now one quiet line under the exercise's name ("NEXT Wide-Grip Lat Pulldown ›", one tap goes there; inside a superset, the next in the round), and the card lower down is removed. The warm-up card says what follows it ("THEN Barbell Bench Press").
- **No flash in the exercise sheet.** The 3D figure's start and end photos were its first frame: the sheet showed them at 8:3, then the figure replaced them at 4:3. The photos are now only the fallback (`data-still`: no WebGL2, an error, no record, or not drawn within 4 s); until the figure is drawn the stage is empty at its final size. `patch.js` keeps `data-still` as a runtime attribute, like `data-live`.
- Regression test added; the navigation test now taps the new line.

## Workout polish — branch session/workout-polish

Owner, 26 Oct (screenshot of a Pushups set): remove Add warm-up; Add a set under the sets, not above; when the rest finishes, close it or extend it; the warm-up screen reads like a PDF and its icons flash at the start; fix the tab-history test that fails on main. CACHE `bunyan-v143`.

- **The failing test** ("Back returns… a tab opens at its top", red on main for weeks) was the test, not the app: it scrolled down, which puts the dock away (`nav.dhid`, faded out), then tapped where the hidden dock was. `tapTab()` now scrolls up a little first when the dock is away, as a thumb would. The same helper fixes the intermittent "tab taps do not grow the browser history".
- **Add warm-up** is gone from the exercise screen (the warm-up set logic stays, for sets already logged). **Add a set** is the last row of the sets list.
- **Rest complete** now carries **+30** (a fresh 30-second rest from now) and **✕** (puts it away), on one line with the text.
- **Warm-up screen**: a short header (before you start · about N min, the muscles, "0 of 6 done" with a bar), one card per step, no photos or drawings in the rows (they loaded at different moments and flickered; the name still opens how to do it), the ramp-up's explanation behind "Why", and Start the workout / Skip pinned at the bottom with what comes after it.
- Regression tests added for each.
- **Noticed, not changed:** the owner's screenshot shows Pushups with an *added* weight of 86 kg suggested ("Recommended 86 kg × 8–20 · Same weight, aim for more reps"). That reads as 86 kg logged as added load on a bodyweight lift earlier (e.g. body weight typed into the +KG box, or a session from before the 86 kg default was removed). Needs the owner's data to confirm; not touched.

## The coach, local and smarter — branch session/local-brain

Owner, 26 Oct (three screenshots): the coach loses the thread ("How many hours should I sleep?" got the soreness answer, then "Yeah but how many hours?" got "I won't guess"), can't reach the knowledge base, and should be able to do everything the user can do in the app; "except for the APIs and agents, make it local". No model, no network, nothing leaves the phone (SESSION-AGENT.md's "no LLM" respected). CACHE `bunyan-v144`.

- **The whole knowledge base answers** (`js/engine/kbsearch.js`): 16 knowledge files cut into ~1,060 passages, ranked against the question with BM25, a light stemmer, a synonym table (English and folded Egyptian Arabic onto the files' own words), phrase rules ("best time", "how long", "how much fat"), and a lift for the passage holding the figure a "how many/how much" asks for. Weak matches are not answers (two of the question's words, or one naming the passage, and a score clear of noise); "what is the capital of France" still gets "I won't guess". Left out on purpose: scope, conditions, injuries, supplements, residual, cues. `chat.js aKnow` leads with the best line, lists the rest under More, then the person's own side (nights of sleep logged, water target and today, protein/macro targets, cardio minutes this week, training days) and the button to act on it. Lines for the other sex are dropped when the profile says which.
- **When it answers instead of the fixed answers:** a question none is for; one the matched answer is only loosely about (a one-word match like "sleep" → soreness, when asked as a question); "what is / why / how many / before a workout" against a soft answer.
- **Context:** a short follow-up ("yeah but how many hours?", "and…", ≤4 words) is read with the question before it; "why?" / "more" after a knowledge answer gives the next lines.
- **Sources are kept, not shown.** "From the coaching notes: …" is gone from the bubble; the entry stays on the message and as `data-src` on the answer (tests read it there).
- **Doing things** (`js/coach/commands.js` → `agent.js planCommand` → new registry actions in `handlers/actions.js`, each the app's own tap): open any place (Food, Training, Progress, Coach, Profile, meal plan, targets, program, programs, history, weigh-in, steps, sleep, activities, assessment, settings, your details, backup, new meal plan); add water ("two glasses", "500 ml", "شربت كوبايتين مية"); log steps; units, language, light/dark, colour theme (at once, with Undo); start today's workout, next exercise, finish (the app's own confirmation), skip or extend rest; log a set ("80 kg for 8"); raise/lower calories; change goal. Anything that writes the log or the plan waits for a tap, as before. Questions are never commands ("how much water should I drink" is answered).
- **Arabic:** every new string has an entry. The knowledge files are English data, so their lines stay English inside an Arabic answer (as food names do). Translating the knowledge base is the remaining gap.
- Regression tests added (knowledge answers and follow-ups, Arabic, commands with Undo, Arabic water); the knowledge-citation test now checks the source is kept and not shown.

## Plan harmony, the textbook's sets and rest, the owner's ground picture, the result page — branch session/plan-harmony (stacked on session/local-brain)

Owner, 26 Oct (screenshots): right after retaking the assessment (Endurance and fitness, bodyweight, 3 days, 45 min) Coach AI said "Some muscles get little training — Balance the volume" about the plan the app had just built; is the assessment following the knowledge base; Training's background is a flat redrawing of the owner's 3D picture; and a drawing of how the result page should look. CACHE `bunyan-v145`.

- **Why the app argued with itself.** The plan check judged every goal against the muscle-growth weekly range (RP landmarks, `RANGE` by level), but the builder only fits what the session length allows, and for a non-muscle goal that range was never the target. Now:
  - `js/coach/landmarks.js` `rangeFor(level, train)`: the weekly floor applies to the "hyp" goals only (lose, recomp, gain); strength, power, endurance, mobility and general fitness have none (the textbook prescribes them per exercise), only the ceiling (`ceilingFor`).
  - `volume.js volumeCheck(prog, level, train)`, the builder's `balance` and the plan check all read it, so the three can't disagree.
  - The plan check offers "Balance the volume" only when it would move something (`canBalance` dry-runs `rebalance` on a copy): a full schedule isn't a finding.
  - `coachinfo.js`: "Less training than your program has" counts a muscle as planned only where the program gives it at least its mev, so it can't blame skipped sets for what the program never had.
  - Regression test "Harmony" reproduces the owner's case (fails on the old plan check, passes now) plus three other profiles.
- **The textbook's sets and rest (owner: the plan follows the knowledge base; this was the open item from 20 Oct).** `plan.js shapePlan`: every prescribed lift's sets go into the adaptation's range (endurance 1–3, hypertrophy 3–6, strength 4–6, power 3–6; `BY_ADAPTATION`), the main lift's rest into its range (endurance 30–60 s, hypertrophy up to 180 s, strength and power 180–300 s), other lifts no longer than the range. Mobility and general fitness have no row and keep the level's. Time trimming still comes after.
- **Recomposition protein 2.2 → 2.4 g/kg** (it runs a deficit; the book's 2.4 is for a deficit). Formula version 3: `retarget.js` rebuilds version 2 recomposition targets once, if they are exactly what version 2 made (same rule as before: typed targets are kept). Endurance 1.6 and strength 1.8 stay; both are inside the book's 1.4–2.0 for people who train.
- **Training's ground is the owner's picture**, one per theme (`img/ground-red.jpg`, `-blue`, `-sage` = the green one for Sage), cut from the owner's upload. It sits at the top and fades out, and is faint in light mode. `js/ui/scene.js` (the flat redrawing) is removed. Other pages keep their drawings.
- **The result page as drawn:**
  - Daily targets as five tiles with icons.
  - Training: the split's name, its reason (now in Arabic too; `whyThisSplit` goes through `t()`), the alternatives, and each day as a row with its first exercise's picture that opens to the whole day with doses.
  - Weekly training load: a bar per muscle in its own ink. Out of the ceiling; the range band only for muscle goals.
  - Meal plan as cards (Arabic food names where the database has them).
  - Back and Use this plan side by side.
- **Food photos:** the meal cards use glyphs. There are no food photographs in the app, and none are invented (CLAUDE.md, Honesty): waiting on the owner for photos.
- **Noticed, not changed:** in the bodyweight endurance plan, "Bent Press → Butt-Ups" (a kettlebell press swapped for a core move) is the stand-in logic's choice; worth a look in the movement table.

## Every place on its own picture — branch session/page-photos

Owner, 26 Oct: a sheet of eight photographs, one per place (home, training, start workout, warm-up, food, coach, progress, profile): "crop and use this instead, every picture has its location". CACHE `bunyan-v146`.

- Cut into `img/page-{home,training,workout,warmup,food,coach,progress,profile}.jpg`, leaving out each tile's caption, the menu over the profile tile and the made-up stats panel over the progress tile (CLAUDE.md, Honesty: no invented figures on screen).
- `js/ui/bgart.js` is now the pictures only; the line drawings and the per-theme rider (`img/ground-*`) are gone. `render.js groundOf()` picks the place: Training's first page is home, a day before Start workout is workout, planning (builder, library, Coach → Training) is training, Coach → Nutrition is food, Coach AI, the chat and the assessment are coach.
- The workout keeps its flat ground (workout-spec.md), so the warm-up's picture is in the warm-up card's header (`.wu-art`).
- Each picture has a veil of the ground's own tone, darkest at the top, so titles read on a bright sky; Coach's is quieter because the tablet in it carries words of its own. Not mirrored in Arabic. Faint in light mode. The photographs are the same in every theme.
- The ground test is rewritten for the eight places.

## Coach without "AI", the health questions, the kit rebuild, haptics on iPhone — branch session/coach-sync

Owner, 27 Oct (screenshot: "Can I restructure my workout plan to be home based with no equipment?" answered with the protein RDA). CACHE `bunyan-v147`.

- **"Coach", not "Coach AI"**: the section tab, its kicker, the chat's "things worth a look" line and the guide (English and Arabic).
- **The wrong answer.** The question shared only synonyms with a protein passage whose key was "take home". Two fixes:
  - It is a request: `commands.js` reads "make / restructure / switch my plan … no equipment / at home / gym" (also as a question, in English or Egyptian Arabic) as `plan.gear`. The registry's `plan.gear` opens the assessment as it stands, taps its equipment answer to the new kit, and shows the result to review; nothing changes until Use this plan.
  - The knowledge search now needs two of the person's own words (not synonyms), or one in the passage's name, and structural words in a key ("take home", "notes", "rules") no longer count as a name.
- **The assessment follows the knowledge base:**
  - A **health step** (the PAR-Q+ topics as `assessments.js SCREENING.parq.logic` paraphrases them; the instrument itself isn't reproduced). The book's rule: screen every new exerciser. Any one ticked means the plan drops jumps and intervals (low to moderate effort), and the result says to check with a doctor or a qualified exercise professional first. Over 45, the vigorous-intensity note.
  - **Your week** shows the textbook's sessions a week for the level (`kb.frequency`).
  - **Sleep** shows 7–9 hours (`kb.sleep`, new).
- **Warm-up**:
  - The picture is a soft vignette instead of a box.
  - The workout header fades into the page instead of a ruled edge.
  - The Start footer spans the screen at the workout's gutter, with a taller fade.
- **Haptics on iPhone**: Safari has no vibration API; since iOS 18 a hidden `<input type="checkbox" switch>` ticks the Taptic Engine when its label is clicked inside a tap. `view.js iosTick` does that on every button tap (where Android vibrates). Its clicks stop at the label. The Haptic feedback setting now shows on iPhone too. Not verifiable in the headless browser: check on the phone.
- Tests: the assessment walk-through takes the new step; new tests for the health step and the textbook notes, the kit request, and the haptic switch; the registry test accepts `on()` branches (`D.as`).
- **The workout stands on Training's picture** (owner, 27 Oct: "the same training page background on the page after the warm-up"). `render.js groundOf`: a live workout shows `home`; while the warm-up is up the ground stays clear (its card has its own). The workout page's colour moved from `body` to the root (`:root:has(body.wkflat)`), because a body background covers the ground layer.

## Motion, the keyboard under the chat, and answers tailored to the person — branch session/motion-tailor

Owner, 27 Oct: the chat screen shifts badly when the keyboard opens; tab changes and opening the chat should be a little slower and more dynamic; suggestions (exercises, volume, progress) must come from the knowledge base and be tailored to what the assessment and the chat know. CACHE `bunyan-v148`.

- **Keyboard:** the chat's question box is now held like a sheet's field (`keyboard.js inSheet` covers `#cpanel .cp`), so Safari no longer scrolls the page under the panel. The panel follows the keyboard with a transition on its top, height and padding (`--m-kb` 320 ms, `--e-ios`) instead of snapping. Not verifiable headless: check on the phone.
- **Motion tokens:** `--m-tab` 420 ms and `--m-panel` 380 ms, with `--e-spring` (a slight settle).
  - The page change (`#app.pagein`) rises 16 px over `--m-tab`.
  - The dock pill and its label slide on it too.
  - The coach panel opens over `--m-panel`.
  - A theme test waits for the dock's change to finish before reading its colour.
- **One prescription everywhere:** `plan.js doseFor(name, profile)` gives an added exercise the same sets, reps, rest and effort as the builder's accessories: the goal's training style and level, then into the textbook's range for the goal's adaptation. Used by:
  - the picker (`actions.js addExercise`, was a fixed 3 × 8–12)
  - the coach's "add …" confirmation (was a fixed "3 × 8–12")
  - the new suggestions
- **"What exercises for legs?"** (`agent.js suggestExercises`, also "best exercise for …", "تمارين صدر"): exercises are drawn from the library, then:
  - Filtered: the person's kit (`usable`), nothing on the avoid list for a sore spot they named (`avoids`), no advanced or skill moves for someone new, no jumps for someone new or with a health tick (unless the goal is power), no strongman implements. Stretches, holds and cardio drills only for mobility or endurance.
  - Ranked: compounds first, loaded moves first for size and strength when there is a load, beginner-rated moves first for someone new.
  - At most two of each movement; each shows the goal's dose and whether it's already in the program.
  - A tap adds it to a day, asking which.
- **The volume answer is goal-aware:** a goal that isn't muscle size gets "no weekly target per muscle; {a}–{b} sets an exercise" instead of the RP range.
- **Knowledge answers are tailored** (`chat.js tailor`):
  - The goal's sets, reps and rest when the passage is about how to train.
  - A health-tick note on vigorous topics, and a sore-spot note on movement topics.
  - What the person told the coach that bears on it.
- Tests: the suggestions (kit, sore spot, goal dose, the day asked) and the goal's dose for an added exercise.
- **The workout stands on the training picture** (owner, 27 Oct, two screenshots: the two backgrounds should be the same; the workout's looked zoomed in): `groundOf` gives a live workout `training`, the picture of Plan → Training, framed the same.
- **Owner, 27 Oct (screenshot): asking to rebuild for no equipment jumped straight to the result page with no message or motion: it looked like a glitch.** Now the coach says what it will do ("Yes. I can rebuild your program for no equipment…, nothing changes until you tap Use this plan") with **Show me** / Not now. On the tap, and for any "open …" command, the answer is marked done and shown for a beat, then the panel closes back into its button, and only then does the page move, with its rise (`coach.js goAfter`).
- **Warm-up footer pinned** (owner, 27 Oct: scrolling the warm-up, Start and Skip moved up). The body keeps room under the page for the dock, which the workout puts away; at the end of the scroll the sticky footer stopped above that room. `body.focus:has(.wu-foot){padding-bottom:0}`. Test: the footer's bottom is the screen's at the top, the middle and the end.
- **The 86 kg on push-ups, fixed.** Push-up sets logged with the lifter's body weight in the weight field (an old logger filled it in) made every suggestion "+86 kg", and the warm-up ramped up to it (42.5, 65, then 86 kg). `lifts.js recommendIn` now treats a weight within 1.5 kg of the body weight, on a body-weight exercise, as body weight alone (`ctx.bodyKg` from `formulas.recommend`). `warmup.js` no longer ramps a body-weight exercise. The logged sets themselves are left as they are (the person's history).
- **The old 86 kg sets corrected in the log** (owner: "correct the logged data … then merge"). `js/engine/logfix.js` (new): once per profile (`logFixV` 1, validated in schema.js), each body-weight exercise's set logged within 1.5 kg of that day's body weight (`bodyAtIn`) gets 0 added weight. A real added weight (a vest, a belt) is far from it and stays. It runs once the history is in memory (it is kept in IndexedDB: at boot after `loadStored`, after a profile switch and after a restore), saves each changed session where history lives, and says how many sets changed, with Undo. Derived numbers follow by themselves: such a set's load is now body weight × the exercise's share, the same as every set logged since the box said "added".
  Tests: corrected once with Undo, a 20 kg vest set kept, Undo kept across a reload, the correction kept across a reload and said once.

## Rest-complete circles, the meal button's room, the open workout's old sets — branch session/polish-gaps

Owner, 27 Oct (two screenshots). CACHE `bunyan-v150`.
- **+30 off-centre** in Rest complete: the base `.rb-ctl button` fixes a control's width at `--hit` (44 px); "+30" was wider than that and ran past the circle to one side. Both controls are now equal 52 px circles (`--hit + --s2`), centred, text 14 px. Measured: 14 px either side of "+30".
- **Build today's meal touched the Water card**: `.btn.fbuild` margin is now `--s3` above, `--s4` below (16 px measured).
- **The open workout**: the screenshot (3:56, before the merge) still showed "+86 kg". The correction only touched the saved history, so a workout open at the update kept its 86 kg sets. `logfix.js` version 2 also reads the workout in progress, and runs once more on phones that already ran version 1 (harmless: corrected sets are 0 and are left alone). Test added.
- **Owner, 27 Oct (two screenshots): the chat's resize, the motion, the dock after a link, a swap answer.** CACHE `bunyan-v151`.
  - **The coach's button missing from the dock** after "Open Food" in an answer: `syncCoach` decided whether to show the launcher before closing the panel for the route change, so it stayed hidden until another render. The panel's step-aside now comes first. Test added.
  - **Smaller / bigger**: the panel glides from its old box to its new one (`coachfab.js flip`, measured before and after, `--m-panel`), its contents fading back as it settles; with or without the keyboard. Was: a jump and a 4 px rise.
  - **Slower motion, app-wide** (tokens): micro 190, pop 260, comp 320, sheet and screen 380, data 480, reveal 600, fade 260 ms; tab 460, panel 420, keyboard 340; the panel's close 260 ms, and the coach's "say it, close, then move" beat 420 + 290 ms. A press stays quick (110).
  - **Swaps, one item, done in the chat**: "replace the talibia grill in my lunch" finds the planned item with a typo allowed (`planItemNamed`, a word within two letters), offers three like-for-like foods with their kcal and macros, and a tap then "Swap it" replaces it in the plan (`meal.swap`, Undo). Like for like: a food from another aisle counts against it (rice → breads and taro, not cornflakes), and "Cornflakes" / "Corn Flakes" are one food. "Other foods for lunch" no longer reads "lunch" as luncheon meat; the whole-meal answer says how to swap one.
  - **Doing it here**: the water answer's button adds a glass instead of opening Food.

## The owner's full photographs — branch session/full-photos

Owner, 27 Oct: the background photos re-uploaded at a phone's shape (941×1672), to replace the
small cuts from the sheet. CACHE `bunyan-v152`.
- `img/page-home.jpg` (the mark over the water), `page-training.jpg` (the rack under the pergola),
  `page-workout.jpg` (bottle and towel) and `page-coach.jpg` (the tablet) are now the full
  photographs, JPEG q80. The coach's is cut above its printed caption ("COACH / AI ASSISTANT"),
  which would read as the app's own words.
- These four fill the screen's height (`#bgart .art.photo:is(...)`, fade from 50 % to 94 %) so
  each is seen whole instead of its top 64 vh. Warm-up, Food, Progress and Profile keep their
  sheet cuts: the sheet the owner sent with them carries captions and, on Progress, a stats
  card drawn into the picture, and its tiles are no wider than the current cuts.
- Test: the full photograph fills the height.

## Progress controls from the owner's mock; Plan's icon a brain — branch session/progress-controls

Owner, 27 Oct (a mock of Progress's controls). CACHE `bunyan-v153`.
- `seg()` (view.js) takes an optional icon per item (`items[i][3]`, inner SVG on the 24 grid, a
  module constant). With one, the control gets `.ic`: icon over word, a taller cell.
- Progress: Overview / Strength / Body carry a chart, the dumbbell and a person; each span a
  calendar; the page's name has the bars mark in the accent. The range and the halves are now
  filled like the views (the mock), no longer the tinted secondary style.
- All / Upper / Lower: the owner asked for body icons instead of arrows. They are one figure,
  the half not chosen drawn faint, icon beside the word. Their accessible names are "Whole
  body", "Upper body", "Lower body" (Arabic added). Kept as three: it is one tap to narrow the
  records and the lift list, and All is the default, so nobody has to use it.
- Dock: Plan's clipboard is now a brain (dock.js `ICON.coach`).
- Test: icons on each control, the halves' figure and names, the control kept in place on a tap,
  the brain.

## Every page photo whole; the meal plan button's room — branch session/photos-meal-btn

Owner, 27 Oct (a full Progress photo, a second sheet of five, a Plan screenshot). CACHE `bunyan-v154`.
- `page-progress.jpg` is the owner's full photograph (the banner by the bay, 941×1672);
  `page-warmup.jpg`, `page-food.jpg` and `page-profile.jpg` are cut from the new sheet. Each had a
  printed caption ("PROGRESS", "WARM UP", "FOOD / NUTRITION", "PROFILE / SETTINGS"); painted out
  (OpenCV inpaint over a mask of the caption's pixels, in tools only, not shipped). Workout and
  coach keep the full photographs from earlier today; the sheet's versions of them are smaller.
- Every photograph now fills the screen's height (the 64 vh frame is gone) and fades only toward
  the dock. Framing so nothing is lost: Progress aligned to its left edge (the banner), Food to its
  foot (the bowl; it is narrower than a phone, so only sky goes) and fading later; the warm-up
  card's picture at 60 % (the banner and steps).
- **"New meal plan from my targets" touched the tiles**: `.cplan-gen`'s 12 px margin lost to
  `.btn.sm{margin:0}`; now `.btn.cplan-gen{margin:var(--s3) 0 0}`. Test: the gap is at least 10 px.

## Ask next slim after the first answer; Progress controls in two low rows — branch session/compact-controls

Owner, 27 Oct (two screenshots). CACHE `bunyan-v155`.
- **Ask next took the conversation's room**: after the first answer it is still the list under
  its heading (a way in); from the second answer on it is one slim row that scrolls sideways,
  its end fading, named "Ask next" for a screen reader (`askNext(last,n)`, both the chat page
  and the floating Coach).
- **Progress's three tall rows** (about 30 % of the screen): now the views with their icons
  beside the words (44 px), and one row under them with the spans (words only) and, on Strength,
  the halves as the figure alone (`seg` options `row` and `bare`; each half keeps its full
  accessible name). On a phone too narrow for both (under 390 px) the halves wrap under the
  spans instead of cutting a word. The calendar icons are gone (they doubled the row's height).
- Tests: the list then the slim row; the controls under a fifth of the screen, spans and halves
  on one row.
- **Icons redrawn** (owner: the halves looked like a child's drawing, the brain like a tomato).
  CACHE `bunyan-v156`. The halves are now one athlete's figure drawn solid (broad shoulders,
  arms apart, a V to the waist, a waistline between the halves), the half not chosen at 30 %.
  The dock's brain is drawn for Bunyan (no icon set's path), round-capped where the other
  dock icons are square (a brain has no corners). First drawn from above; the owner asked for
  the side (CACHE `bunyan-v157`): the cerebrum's dome with its main fissure and folds, the
  cerebellum under the back, the stem; drawn on the 24 grid, scaled to the dock's 22.

## Chat history — branch session/chat-history

Owner, 27 Oct (two screenshots): Profile's "What you've told the coach" sent "What have I told
you?" into the chat. CACHE `bunyan-v158`.
- **Profile → Chat history** (`data-sheet="set_chat"`, `histSheet` in chat.js, registered in
  settings.js): thirty days of the conversation by day, newest day first, read only (bubbles drawn
  with `ro`: no buttons, no Undo, no field to type in), and one "Delete chat history" with Undo.
- **Kept 30 days, shown 24 hours**: `pruneChat` now drops only what is older than 30 days;
  `chatShown()` is what the chat and the floating Coach show (the last day, since it was last
  cleared). Follow-ups read on only from what is shown.
- **Clear** in the chat now sets `S.chatFrom` (validated in schema.js): the conversation leaves the
  chat but stays in the history. The history's own button deletes it.
- **"Review chat history"** at the top of the conversation whenever the history holds more than
  the chat shows: the panel closes (its own close, 260 ms), Profile comes in, and 420 ms later the
  history rises over it.
- What the person asked the coach to keep is still asked in the chat ("What have I told you?"),
  where each item can be deleted.
- Tests: the day / thirty days split, the way from the chat and from Profile, nothing tappable or
  sendable in the history, delete with Undo; clear hides, not deletes; day-old messages leave the
  chat for the history.
- **The panel's motion** (owner, 27 Oct). CACHE `bunyan-v159`.
  - **Opened scrolled up**: `toEnd` measured the newest exchange with getBoundingClientRect while
    the panel was scaling in from the launcher (scale .12), so it scrolled a fraction of the way.
    It now measures by layout (`offIn`, offsetTop up to `#cpB`, which is `position:relative`).
  - **Smaller / bigger flashed dark**: the old FLIP scaled a picture of the box and faded its
    contents out and back. Now the box's own left/top/width/height glide from the old rectangle
    to the new (`--m-panel`, `--e-ios`), the conversation in view and reflowing all the way;
    inline styles cleared when it settles. `.cp.flipping` is gone.
  - **Too quick to read as a conversation**: the question flies for 600 ms; the dots come once it
    has landed (420 ms) and stay 1–2 s by the answer's length; the answer arrives over 560 ms, its
    parts 120 ms apart; the panel glides to keep each new thing in view (`follow`).
  - Tests: opens on the newest exchange; mid-resize the box is not transformed and its contents
    are fully opaque, and settles back to the CSS; the dots wait for the question and are still
    there a beat later.

## The coach makes an exercise of the person's own — branch session/coach-new-exercise

Owner, 27 Oct: "if I need to do an exercise that isn't in my library, can the chat create it and
add it to a day?" It couldn't (exercise.add takes library names only). CACHE `bunyan-v160`.
- `exercise.create` (actions.js): a name and the muscle it works, saved to `S.myEx` and the library
  exactly as the picker's "add your own" does (no picture, no guide), then added to the day through
  the picker's own tap. Undo (`snap:"exlib"`) puts back the program, `S.myEx` and the library.
- agent.js: "add X to Monday" with no match → `createAsk`: the muscle is asked (the library's,
  less Cardio and Sports; two to a row), never guessed, since it decides volume; then the day if
  not said; then a confirmation with the day's dose ("no picture or guide"). Under the closest
  names, "None of these" goes on to make it. A name that turns out to exist is simply added.
- "create / make a (new) exercise called …" and "اعمل تمرين جديد …" are an add (chat.js VERB);
  the words around the name are dropped (`NEWEX`).
- **Fixed in passing**: last round's 30-day constant was declared as `KEEP` in chat.js, which
  already had `KEEP=30` (the most messages kept), so the cap silently became 30 days in ms. Now
  `KEEP_MS` (30 days) and `KEEP=500` messages, the cap a month's history needs.
- Test: made from a name the library lacks, muscle asked, confirmed, in library and day, Undo
  restores both.

## Coach skills: dose, schedule, lighter week, weekly check-in, a machine taken — branch session/coach-skills

Owner, 27 Oct: build the four starred ideas, and "if I'm in the gym and the machine is occupied,
ask for an alternative". CACHE `bunyan-v161`. All through commands.js (pure parsing) → agent.js
(what the chat shows) → actions.js (what runs, with Undo).
- **Sets, reps, rest** (`ex.dose` → `exercise.dose`): "make bench 4 sets of 6", "squats 5x5",
  "rest 2 min on squats", "shorter rests on Legs" (a whole day, 30 s, never under 30), Arabic too.
  Changed wherever the exercise is in the program unless a day is said, through `setExField`
  (the steppers' own limits). Out-of-range values are refused, not clamped silently.
- **Skip / move** (`sched.skip`, `sched.move`; snap `sched`): today, tomorrow or a weekday (EN/AR,
  `whenIn`). Skip makes the date a rest day (`S.daySwap[date]="rest"`, read by `planOn`); move puts
  the workout on the new date and what was there back on the old one (or a rest day). The day's
  "Change workout" sheet gained the same "Rest day" row, so a tap can do what the coach does.
- **Lighter week** (`deload.start` / `deload.end`; snap `deload`): the Training card's own button.
  "should I deload?" stays a question. Answers that say one is due now carry "Start a lighter week".
- **Weekly check-in** (intent `week`, `aWeek`): last week in the first two days of a new week, else
  this week so far: workouts vs plan, working sets and volume vs the week before, protein days of the
  logged ones, average weight vs the week before, lifts past their best e1RM; each only with data;
  then one thing to change. Offered first in the panel's suggestions in a new week until read
  (`S.ckSeen`, validated in schema.js). "How was my week?" moved here from `track`.
- **A machine taken** (`ex.busy`): "the machine is taken", "someone's on the bench", "الجهاز مشغول",
  or the workout's first suggestion (Ask Coach in the workout's ⋯ menu). Up to four alternatives
  for the same muscle: same movement first, other equipment, the person's kit, nothing near a sore
  spot, nothing already in today's workout; then `exercise.swapToday`. Not once sets are logged.
- Tests: one per skill (each with Undo), the registry's domains, the workout's suggestions, intent
  cases.

## Warm-up timer turned into a page-tall column — branch session/warmup-timer

Owner, 27 Oct (two screenshots): tapping the 4:00 "Raise your pulse" timer made it a tall vertical
bar. Cause: the running timer took the class `run`, and the GPS run screen's page-wide `.run`
(index.html, flex column, `min-height:100dvh`) applied to it. The timer's state class is now
`timing` (warmup.js, hold.js, index.html). CACHE `bunyan-v162`.
Test: the running timer keeps its height and stays a row.

## Coach batch 1: haptics on iPhone, the panel in the hand, the coach in the gym — branch session/coach-batch1

Owner, 27 Oct: build the suggested ideas (all but the ones needing an online service) and make
sure haptics work on the iPhone. CACHE `bunyan-v164`.
- **Haptics on iPhone**: every button press already ticked (app.js), but through one hidden switch
  kept in the page and toggled back and forth. Now the recipe known to tick on iOS 18+: a fresh
  `<input type=checkbox switch>` in a hidden label in <head>, clicked and removed, per tick
  (view.js `iosTick`). Swipes now tick too (exercise swipe, date swipe), at the touch's end, the
  one moment iOS allows it; timers cannot (iOS blocks haptics outside a touch). Settings → App has
  "Test haptics", with what an iPhone needs (iOS 18+, System Haptics on).
- **The workout's coach button** (`.ss-coach`, `data-coachopen`) in the top bar, one tap; on phones
  under 360 px the bar reads "1 of 6" without "Exercise".
- **Gym commands**: "too easy" / "too heavy" / "I failed" → the next set a step up or about 10% down
  (`incrementFor`; reps for unloaded), confirmed, `set.next` fills the logger, Undo (snap `draft`).
  "How do I do this?" → the steps of the exercise on screen and its guide. "Plates for 87.5" → per
  side on the plates sheet's bar, with what standard plates can't make.
- **The panel in the hand** (js/ui/chatgest.js, precached): the header dragged down shrinks the
  whole conversation to compact, then closes it (ticks on release); "More" grows open and shut
  (WAAPI height); a long press on an exchange opens Copy / Delete by the finger (Delete has Undo;
  Copy uses the clipboard, a hidden field where refused); the typing dots are a status saying
  "Coach is typing". Yes/Not now chips were not added: every confirmation already has its two
  buttons.
- Tests: haptic recipe, gym commands, header button, drag, long press, More, typing status.

## Coach batch 2: understanding and logging — branch session/coach-batch2 (on batch 1)

CACHE `bunyan-v165`.
- **Corrections and "same for"** (chat.js `rewrite`): "no, I meant Friday", "same for Thursday",
  "and Pull too": the last request (as it was run, `m.qq`) said again with the day, program day or
  exercise changed. Only when what follows is a day or a short name, never a request of its own.
- **Two requests in one** (`splitTwo`): split on "and", "then", "ثم", "وبعدين" when both halves
  are things to do; two messages (`pair`), both confirmations live (`liveAt`).
- **"Undo that" / "swap it back"** (`undo.last`): offers the newest change that can still be
  undone, as a button (the change's own Undo).
- **Gym slang** (commands.js `slang`): "2 plates" = bar + two plates a side (20 kg / 45 lb by the
  app's unit); "bodyweight x 12" = a set with no load. Franco detection no longer reads 3x8, 5k,
  30min, 20kg as Arabic letters (intent.js FRANCO).
- **Cardio in a sentence** (`act.log`): "ran 5 km in 28 min", "45 min football", "لعبت كورة ساعة";
  25 activities by the words people use; minutes, hours, km, miles; today or yesterday. Saved as a
  finished one-bout session; kcal only from the activity's MET and a known weight, said as an
  estimate, never added to the food target.
- **A lift done without the app** (`past.log`): "yesterday I did bench 3x8 at 80", "on Monday I did
  squats 5x5 100kg": into the history on that date (a "Logged in chat" session, appended to if one
  exists), counting toward records and progress.
- **Sleep and soreness** (`recovery.log`): "slept 5 hours", "legs are very sore", "soreness 7/10";
  the recovery log's fields for today, with what it means for today's training.
- Undo for history changes (snap `sessions`): new sessions removed, appended entries trimmed.
- Tests: logging (each with Undo), corrections / same-for / two requests / undo that, slang;
  registry domains.

## Coach batch 3: advice — branch session/coach-batch3 (on batch 2)

CACHE `bunyan-v166`.
- **A stuck lift** (intent `plateau`, `aPlateau`): "why isn't my bench going up?", "my squat has
  plateaued". The lift named (else one `plateauOf` flags, else the first). From six weeks of the
  log: sessions, the estimated max's change, average RPE of working sets, its muscle's weekly sets
  against the growth range (size goals only), logged sleep, a fat-loss goal. Each reason only with
  data, then one change (a second day, a lighter week with its button, add weight, one more set,
  sleep, or four weeks in a lower rep range). Fewer than three sessions: too few to say.
- **A sore spot across the program** (`limit.add` → `plan.avoid`; snap `avoid`): "swap exercises that
  load my shoulder", or one tap from the pain answers (both the knowledge one and the report one,
  `data-chatsay`). Each program exercise the plan's AVOID list matches goes to its closest stand-in
  (`standIn`, the area added to limits); any without one stays, said so. The area joins
  `profile.limits`, so new plans keep away from it. Never advice about the pain itself.
- **Travel mode** (`travel.set` / `travel.end`; snap `travel`; `S.travel` validated in schema.js):
  "travelling for a week, bodyweight only", "hotel gym with dumbbells only until Sunday",
  "مسافر اسبوع ومعايا دمبل بس". Until the date, each workout swaps what needs kit left at home for its
  stand-in with the kit at hand (actions.js `startDay`, the original a tap away as `alt`); the
  program itself is untouched. Training shows a quiet line with End it; "I'm back" ends it.
- `data-chatsay` (handlers/coach.js, common.js `sendText`): an answer's button that sends a request,
  shown in the conversation as the button's words.
- Tests: sore spot (asked and from the pain answer, Undo), travel mode end to end, plateau.

## How weights are logged: the coach understands, dumbbells count as moved — branch session/coach-load-logging

CACHE `bunyan-v167`. From the owner's screenshots: "the barbell weight per hand?" got the body-weight
trend; two longer questions with "include" in them started an add-exercise and offered "No exercise
called “<the whole sentence>”".
- **A question is not a command** (chat.js `askedOnly`, in `route`): exadd/exremove/exswap only when
  the verb leads ("add …", "can you put …") or the message isn't asked. Asking words first (does, is,
  when, how, هل, ازاي…) or a question mark after anything but can/could/please/ممكن… go to the next
  intent the words touch instead. "how do I add X to Y" stays a request (`HOWDO`).
- **A sentence is not looked up as a name** (agent.js `closeOf`): six words or more matching no
  exercise say so, with Open Training, instead of four unrelated "closest" names.
- **New intent `loadlog` → `aLoadLog`** ("How weights are logged"): barbell = total, bar included;
  dumbbells per hand or both together (the person's setting, said); one side at a time = one side;
  machines = the stack; body-weight lifts = added only. What volume counts. Dumbbell setting button.
  Weight-with-a-load-word ("barbell weight per hand") is this, not body weight. Arabic phrases too.
- **Barbell weight box** reads "Weight · with bar" (session.js wKey), as dumbbells read "per hand".
- **Formula change — volume** (owner, 27 Oct): still Σ(weight × reps), but the weight is what was
  moved: a two-dumbbell exercise logged per hand counts both dumbbells (×2; lifts.js `setVolIn`,
  `log.dbHand` from formulas.js/stats.js `LOG()`; exercises.js `pairOfDumbbells`). One-side
  exercises, barbells, everything else unchanged. Volume is never stored, so every past session
  is recomputed by the same rule. Records and estimated maxes stay per the box, as logged.
- **Switching per hand ↔ both together converts the history** (logfix.js `convertDbLoads`, common.js
  `setDbLoad`, used by Settings and the old `dbload` key): every two-dumbbell set ×2 or ÷2, the
  workout under way, and own steps (`S.incr`) — so one method holds throughout. Toast with Undo.
- Stale test fixed: "Movement: pain said…" expected only the recovery-log button; batch 3 added the
  swap offer to the pain answer on purpose. It now expects both.
- Tests: intent cases (the owner's three sentences, Arabic, guards), engine (volume both hands,
  conversion both ways), regression "Coach understanding: …how weights are logged…" and
  "Dumbbells per hand or together…".

## The workout, simpler: no duplicates, barbell sense, thumb reach, a quicker warm-up — branch session/workout-flow

CACHE `bunyan-v168`. Owner, 27 Oct: "no duplicates" — ⋯ repeated the close button, the coach
button and ⓘ.
- **⋯ holds only what is nowhere else** (sheets.js `sessmore`): Session note, Warm-up again,
  Something hurts? (moved from under the workout), Remove this exercise (moved; red). Gone: Ask
  Coach (header button), How to do it (ⓘ), Plates (the plates line), Finish and Discard (the close
  button). Under the workout only Skip exercise and Add exercise stay.
- **Close button asks three ways**: Save and exit (primary, as before), Finish workout (new `mid`
  choice on the confirm sheet: `mid`/`midact`, handler `confirmmid`; `ACT.leavefinish` →
  `confirmFinish`, its own question about sets left), Keep training; Discard in red (`altbad`).
- **Barbell**: a first time starts at the bar (actions.js `syncDraft`, `isBarbell`, `barKg`); the
  steppers move by one pair of the smallest plates, 2.5 kg / 5 lb (session.js `weightStep`) and
  stop at the bar going down (workout.js `stepDraft`); a 0 kg barbell set is refused with the
  bar's weight said. The bar chosen on the plates sheet is now kept per profile (`S.prefs.bar`,
  validated 0–40 in schema.js; was `V.bar`, lost on reload) and used by warm-up, coach, sheet.
- **Plates line** under a barbell's weight ("Bar + 20 a side", "Just the bar", "· not exact"),
  a tap to the plates sheet; typing updates that line alone (fields.js → `plateLine`).
- **Logged** says itself quietly: an ok hairline, not a solid green bar. **Log set** is
  `position:sticky` at the bottom, in reach when scrolled to the sets.
- **Warm-up**: the drill's name ticks it (ⓘ beside it for how); ticking scrolls the next one still
  to do into view. The pulse timer has a copy in the bottom bar that shows only while it runs and
  its row is out of view (hold.js `paint` toggles `.away`). "Skip warm-up". Start puts the ramp-up
  sets on their lift as warm-up rows (W), each prefilled (workout.js `queueRamp`, `e.wuRamp`,
  dropped at finish).
- Already there, so not built: swipe between exercises (exswipe.js), typing the weight (it is an
  input), the finish summary.
- Tests: updated for the moved controls (`finishEarly` helper); new "Warm-up, quicker…" and
  "The workout, simpler…".
- Full-suite fixes: the plates line's update had been put inside fields.js's if/else chain, so a
  typed body weight was cleared at once (weigh-in saved nothing); moved after it. A workout open
  across a reload filled its numbers before the history and library had loaded (0 on a barbell,
  no suggestion); an untouched draft is now filled again once they are in (app.js `bootDraft`).
## Coach: unsure, Not what I asked, "it", a phrasing corpus, history search — branch session/coach-unsure

CACHE `bunyan-v169` (session/workout-flow is v168; whichever merges second keeps the higher).
- **A shaky reading offers the others** (intent.js `unsure`, `second`, each score's `parts`): a near
  tie with the runner-up (≤1 apart), or one keyword carrying six words or more. The answer still
  comes; under it "Or did you mean" with up to two other readings that have a question to ask
  (`m.alt`, chat.js). Ask next leaves those out, so nothing shows twice. Measured on the intent
  tests: 3 of 137 flagged, each a real near tie. Coverage (matched letters ÷ letters) was tried and
  dropped: real questions sit as low as misread ones.
- **Not what I asked** (newest answer, typed questions): keeps {q, id, at, lang} in `S.missed`
  (per profile, 200 at most, validated in schema.js) and says so in place. Chat history shows
  "Questions the coach got wrong" with Copy the list (plain lines "question → read as") and Clear
  (with Undo). The owner sends the list on; each line becomes a corpus entry and a fix.
- **"it", "that", "ده"** in a change request naming no exercise (add/put/remove/swap…) is the
  exercise the last exchange was about (`withReferent` in `rewrite`): its agent params' name, else
  the one its words named. "add it to Pull too" → "add pushups to pull". Trailing too/also dropped.
- **Corpus** (js/coach/test/corpus.test.js, in tests/coach.mjs and the browser runner): 127
  phrasings across every answer, EN / Egyptian Arabic / Franco. 14 were misread at first; phrases
  added for each (starving; left to eat today; is my program good; missing muscles; best lifts;
  how did yesterday's workout go; what can replace X; put X on Y day; take X out of; how do I warm
  up; log both dumbbells; a lift stalled / isn't going up).
- **Chat history search**: a field above the days; typing hides what doesn't match (question or
  answer), each row in place, and says when nothing does (fields.js `chhq`).
- Tests: coach 229 (corpus included); regression "Coach, when unsure and when wrong…".

## Own exercises the library has after all — branch session/exercise-match

CACHE `bunyan-v170`. Owner, 27 Oct (screenshots): "Overhand grip barbell curl", "Single arm rear delt
fly", "Barbell wrist curl", "Reverse wrist curl", "Seated triceps extension" showed as the person's own
(muscle Other, no picture): a program import had no name for them, so useDraft made them own.
- **splitparse.js KNOWN**: reverse / overhand / pronated (grip) curls → Reverse Barbell Curl (and the
  dumbbell and cable ones); wrist curls palms up / down, barbell, dumbbell, seated; seated (overhead /
  dumbbell) triceps extension → Seated Triceps Press; single / one arm rear delt fly, rear delt raise →
  Reverse Flyes. "Overhand grip barbell curl" had matched plain Barbell Curl "exact"; now right.
- **matchExercise(raw, {lib:true})**: the shipped library only. LIBKEYS includes own exercises, so an
  own name matched itself.
- **adoptLibrary** (logfix.js), run with fixLogsNow on every load (common.js `adoptLibNow`): each own
  exercise whose name the library knows for certain (exact, never "close") becomes the library's in
  every program, the open workout, every session (name, exId, muscle), favourites, skips and own steps;
  dropped from myEx and LIB. Said once with the names and Undo; Undo puts all back and adds the names to
  `S.keepOwn` (schema-validated) so they are not adopted again.
- Test: "Own exercises the library has after all…".
## A plan to another Bunyan user — branch session/plan-share

CACHE `bunyan-v171` (session/exercise-match is v170). Owner, 27 Oct: a workout or nutrition plan,
made, imported or built with the coach, shared to another Bunyan user and arriving the same.
- **No server** (the app has none; server/ belongs to the Backend session): the plan travels as a
  code in an ordinary message. js/engine/planshare.js: `packPlan` (program without ids or history,
  the sender's own exercises it uses, meals with each food's own nutrition; never log, weight,
  targets or profile), `encodePlan` (JSON → deflate-raw via CompressionStream where there is one
  → base64url, "BNY1." / plain "BNY0."), `decodePlan` (finds the code inside a whole pasted message),
  `cleanPlan` (every field checked and clamped: it comes from outside), `planSummary`.
  Precached. A 6-day, 48-exercise program is a ~330-character code.
- **Send**: "Share this program" under any program with exercises (train.js builder), "Share my meal
  plan" under a meal plan with food (food.js vPlan). The code is made, then the sheet (settings.js
  `sendplan`) offers Share… (the OS sheet, its own tap as iOS needs) and Copy the message. The message
  says how to add it and ends in a link `…#plan=<code>`.
- **Receive**: Profile → People → "Add a shared plan" (`recvplan`): paste (or the Paste button,
  clipboard), Read it, then what it holds and, per part, "Add it and train with it" / "Add it to my
  programs" (fresh ids, exIds, own exercises joined) and "Use this meal plan" (replaces the meals;
  targets untouched), each with Undo. Opening the link (a browser, or Android's installed app)
  shows the same sheet and clears the address (app.js). On iPhone a link opens Safari, whose storage
  is not the Home Screen app's — hence paste first.
- Tests: engine planshare (pack, accept, refuse, clamp); regression "A plan to another Bunyan user…"
  (two phones: program and meal plan compared field by field; link).
## InBody results for the coach — branch session/inbody

CACHE `bunyan-v172` (#75 v170, #76 v171). Owner, 27 Oct: upload an InBody to the coach so plans use it.
- **No text recognition in the app** (it would need a model this offline app does not carry, or an
  API). Instead: the sheet shows the chosen photo (memory only, never stored), and on iPhone its text
  is copied with Live Text and pasted. js/engine/inbody.js `readInBody` finds each figure by its label
  (EN and Arabic, Arabic digits, lb converted): on the label's own line first, else a labels-column /
  figures-column copy paired in order only when the counts match. Out-of-range figures are left out;
  fat mass that disagrees with weight × % is dropped. Every figure is shown to be checked.
- **Saved** (Progress → Body → Body composition → "Add an InBody result", or the coach's button) as the
  test date's body entry: `weight`, `bf` (where the app already reads them: targets, lean mass,
  charts), plus `smm, fatkg, vfl, ibmr, tbw, ibscore`, `src:"inbody"`; with Undo.
- **Progress** says "From your InBody test" and shows skeletal muscle, visceral fat level, score.
- **Coach** (intent `inbody`, `aInBody`): the latest test; body fat against the textbook's ranges
  (assessments.js body_fat_ranges, 11.4: men 10–20 %, women 20–30 %, varies with age; `fatBand`);
  fat and muscle change since the test before; a goal that disagrees (above the range but not losing,
  or in range but losing) is said with Change my goal; the device's BMR is shown and not used —
  targets keep Mifflin-St Jeor for everyone (CLAUDE.md formulas); the textbook's hydration caveat.
  Figures in the coach's lines are wrapped in bidi isolates so a sign stays with its number in Arabic.
- Tests: engine inbody (labels, table copy, missing figure, Arabic, lb, out of range, bands);
  corpus phrasings; regression "InBody: …" (photo, read, check, edit, save, Progress, coach).
## Agent intelligence from the four linked repos — branch session/agent-memory

CACHE `bunyan-v173`. Owner, 27 Oct, linked samiralibabic/open-ended-agent, thefilesareinthecomputer/
agent-zero, yepmdg/ollama-agent, openinterpreter/openinterpreter, "use whatever can be implemented".
Read (cloned read-only outside the repo): all four drive a language model on a computer — Ollama /
llama.cpp / an OpenAI-compatible endpoint (open-ended-agent: Bun loop with memory files; agent-zero:
LangGraph + Ollama + ChromaDB, Python; ollama-agent: Python ReAct loop + ChromaDB; Open Interpreter:
a terminal coding agent, a Codex fork in Rust). None runs in an iPhone browser, and a phone app served
over https cannot reach an Ollama on the home network (mixed content). So the model parts cannot come
in; their patterns can, where Bunyan's coach did not have them yet:
- Already here: BM25 knowledge retrieval over js/knowledge (engine/kbsearch.js — agent-zero's KB
  retrieval), a tool registry with descriptions (handlers/actions.js — ollama-agent tools.yaml),
  multi-part requests (chat.js splitTwo — ollama-agent router's "multipart"), facts memory.
- **Built: memory that does not keep contradictions** (agent-zero memory_manager DEDUP/CONTRADICT):
  coach/context.js `relation(a,b)` → "same" (≥85 % of content words shared, same polarity: kept once)
  or "opposite" (≥60 % shared and one negated — "I eat pork"/"I don't eat pork", "بحب"/"مبحبش" —
  or the same statement with its figure changed, "13-hour"/"12-hour"). `addFact` returns
  why:"contradicts" (id, was) for an opposite of any kind; opts.replace / opts.both settle it. The
  chat asks "Earlier you told me “…”. Which stands now?" — This one, instead / Both stand.
- Not built, the owner's decision: a language model on the phone (WebGPU, WebLLM-style, 0.5–1.5 GB
  download, recent iPhones only, slow and battery-heavy) — that is what would make the coach answer
  anything; everything here stays rule-based without it.
- Tests: coach context (relations, contradiction, replace, both); regression "Coach memory: …".
## Workout fixes from the gym, and two sessions in a day — branch session/workout-more

CACHE `bunyan-v174`. Owner, 27 Oct, from screenshots taken mid-workout:
- **"I need to complete the current exercise"** was answered with a knowledge card about energy.
  commands.js: complete / finish / end / done with / skip / move on from (this / the current)
  exercise, "this exercise is done", "خلصت التمرين ده" → workout.next {done:1}; agent.js says
  "Done with {ex}: n sets logged. On to the next." (the last exercise → finish, confirmed on screen;
  no workout → said so). chat.js `DOWORK`: anything that does something to a set / exercise /
  workout is never looked up in the knowledge files.
- **RPE** was asked in the set card before the set ("How hard was that set?"), so a tap after
  finishing went to the next set. Now `vRpeAsk` asks "How hard was set n?" once that set is logged
  (every set or the last, per Settings), a tap writes it to that set (`rpeset`) and the card leaves.
- **The set being done can be deleted** (✕ on every row): it leaves today's plan and the next row is
  current; with none left the log control is Next exercise / Finish workout.
- **Today's exercises reorder** from the title's list: a grip per row (reorder.js, keyboard too);
  common.js `moveRow` for `le<i>` ids keeps the exercise on screen on screen; supersets tidied.
- **Two sessions in a day**: by weekday, a weekday chip held by another day is now shared, not
  moved (marked, and a note under the days); schedule.js `pinnedAllOn`; dayplan.js: today, with a
  session done and another pinned day left, that day is today's ("Session 2 today"). On the go: a
  done day's card offers "Start another session" — a sheet with every training day (today's done
  ones ticked) and "A run, a class or a sport".
- Tests: "Workout fixes: …", "Two sessions in a day: …"; the builder weekday test now expects sharing.
## The smart coach: an optional language model on the phone — branch session/smart-coach

CACHE `bunyan-v175`. Owner, 27 Oct: "yes go for it" (an on-device model, opt-in), using the linked
repos' ideas.
- **Library**: WebLLM 0.2.86 (Apache-2.0, from the npm registry: js/vendor/web-llm.js unchanged +
  LICENSE) in a worker (js/vendor/web-llm-worker.js). Vendor is outside the import graph: loaded only
  when switched on (js/engine/llm.js dynamic import), never precached. sw.js: the library is cached
  first in "bunyan-llm", kept across releases; activate now deletes only old "bunyan-vN" caches, so
  WebLLM's own model caches (hundreds of MB the person chose to download) survive app updates.
- **Models** (llm.js MODELS): Qwen2.5 Instruct 4-bit, small 0.5B (~0.3 GB) / better 1.5B (~0.9 GB),
  f16 where the GPU has shader-f16, else f32; context 2048. `support()` checks WebGPU and an adapter.
  `remove()` deletes every file of both sizes. A test seam (`globalThis.__bunyanFakeLLM`) stands in
  for the model in tests/regression.mjs: a test browser has no GPU.
- **Grounding** (js/engine/smart.js, from agent-zero / ollama-agent: a local model told only what it
  may use): the person's snapshot (js/ui/smartcoach.js `snapshot`: goal, targets, today's plan, the
  workout under way, weight and its 7-day average, body fat / lean mass, last three sessions' top sets,
  what they told the coach), the BM25 passages the question reaches (kbsearch), the last two
  exchanges, and the rules: only these figures, never invent a number (CLAUDE.md honesty), no
  diagnosis / injury treatment / doses, Egyptian Arabic or English as asked, ≤4 sentences.
- **Acting**: never directly. "DO: <request>" on its last line becomes a button that sends that
  request through the app's own parser (data-chatsay), which shows it and asks; a request the parser
  does not know is dropped.
- **When it answers**: only what the rules could not — `unknown`, or a question met only loosely by a
  textbook passage (chat.js: such a `know` goes to it when it is ready, with the same passages). Every
  request, log, command, textbook answer and hard limit stays with the rules. Not what I asked →
  "Let the smart coach try". Its answers say they were written by the model and can be wrong.
- **Setting**: Profile → Smart coach (settings.js `set_smart`): what it costs (download, iOS 26 /
  WebGPU, battery), Small / Better, Download and turn on (progress), Turn off and remove (confirm).
  `S.prefs.smart {on,size}` schema-validated; boot loads it quietly from what is downloaded.
- Not tested with a real model here (no GPU in this environment): the plumbing, grounding, fallback
  and button path are tested with the stand-in. First real run is on the owner's iPhone.
- Tests: engine smart (prompt, Arabic, passages, DO line, thinking stripped); regression "Smart coach: …".

## InBody read from its photo; saved, the coach says what it means — branch session/inbody-ocr

CACHE `bunyan-v176`. Owner, 27 Oct: "start" on what was missing: the photo read by the app, not
copied off by hand, and the InBody result put to the plans.
- **Reader**: Tesseract in WebAssembly (js/vendor/ocr/: tesseract.js 7.0.0 + core 7.0.0, Apache-2.0;
  English and Arabic tessdata_best integer data, Apache-2.0; README.txt lists them). js/engine/ocr.js
  `readPhoto(file, onProgress)`: the photo shrunk to 2000 px, English + Arabic, LSTM only, worker
  terminated after each read. SIMD core where WebAssembly SIMD validates (~3.9 MB), the plain one
  otherwise; ~4.6 MB of language data. Fetched only on the first read; sw.js keeps js/vendor/ocr/ cache
  first in "bunyan-ocr", across releases (activate deletes only old "bunyan-vN"). Checked offline:
  read once online, reload offline, same photo reads.
- **Sheet**: choosing the photo reads it (common.js `ibPhoto`); only the status line `#ibOcr` changes
  while it reads (CLAUDE.md rendering rule); its text goes into the paste box and through `ibRead`, so
  every figure is shown to be checked. A newer photo or a closed sheet drops an older reading. Paste
  stays for a figure it misses. `ibRead` moved to common.js (handlers share through common only).
- **readInBody**: a right-to-left sheet read off a photo comes out "range, figure, label": the figure is
  the number nearest before the label that is not part of a range. Bidi marks stripped.
- **Saved → the coach**: saving opens the coach on "What does my InBody mean for my plans?": aInBody's
  reading, the textbook's range (11.4), and Change my goal when it points the other way (both plans are
  rebuilt on a goal change).
- **Not changed, on purpose**: maintenance stays Mifflin-St Jeor × activity. The knowledge base (8.4)
  names Katch-McArdle (lean-mass based) but says every equation underestimates and more so for muscular
  people, and offers no better one (FORMULA-RECONCILIATION row 10). Protein stays g per kg of body
  weight, as the book gives it. InBody's weight is the day's weigh-in, so targets already follow it.
- Tests: engine inbody (right-to-left photo text); regression "InBody from its photo: …" (a drawn sheet
  read in the browser, outside requests blocked and none made, figures in fields, save opens the coach).

## Motion, two sessions a day, a smarter smart coach — branch session/motion-coach

CACHE `bunyan-v177`. Owner, 28 Oct (screenshots): the RPE card "disappears" on a tap; motion in the
workout and in every phase of the chat (keyboard up or down, bigger or smaller, sending) too fast or
jumping; the smart coach answered "two sessions a day?" with "don't forget to rest" and the follow-up
with an unrelated passage; and the two-sessions option could not be found.
- **Motion token** `flow` 400 ms (motion.js, Base Web timing400): a card arriving on, or leaving, a
  screen in use. `leave(el, done, slow)`; `.rowout.slow`.
- **Workout**: render.js marks `.sess [data-k]` (not inputs), so each card that appears (rest, RPE,
  Next exercise, a set row) arrives (`cardIn`, decelerate). Next exercise has its own key (`lognext`):
  a new card, not the log button relabelled. The RPE question: the chosen number is held a moment
  (`V.rpeOut`, drawn by vRpeAsk so the rest clock's renders do not cut it), then it plays out and the
  cards below rise. `.sess .rpeask` lost its own animation, which outranked the exit. The rest card,
  once over or put away, plays out where it was (render.js `leavingCards`/`playOut`: the removed node
  put back as an inert, id-less `.ghost`; patch.js steps over ghosts).
- **Chat**: the keyboard, ahead of itself (view.js `kbPredict`, keyboard.js focusin/focusout on iOS):
  once its height is known, a field taking or losing the focus sets `--vvh` at once, so the panel and
  sheets glide alongside the keyboard (`--m-kb` 380 ms) instead of after it; readings from before it
  moved are ignored for 800 ms. The compact box's max-height eases too. Bigger/smaller while typing
  keeps the field, its text, caret and keyboard (coachfab.js). A tap on a panel button keeps the
  field's focus (bindPanel, mousedown), so the keyboard stays and nothing moves under the finger; the
  panel's two-step drop after the keyboard (`body.kbleave`) is gone. Close 260 → 340 ms (`--m-close`).
  Reduced motion: no transitions on the panel.
- **Two sessions a day**: Training's today card always offers "Add another session today" (the
  `another` sheet, worded for before or after today's first); the builder says how, By weekday (tap a
  weekday another day has; such a chip is dashed, not faded) and In rotation (switch to By weekday).
  Coach intent `twice` (EN/AR) → aTwice: the two ways, with buttons for each.
- **Smart coach**: a question met only loosely by a passage now goes to the smart coach whenever it is
  ready (not only when no rule knew it). smart.js gives it "How the app works" (where each feature is)
  and the person's program (name, schedule, days, weekdays), and tells it to answer for this person,
  name the place in the app, and leave out filler.
- Tests: regression "Workout motion, with motion on: …", "Chat motion: …"; coach intent cases; engine
  smart (app guide and program in the prompt).
- **The sent question, seen flying** (owner, 28 Oct: "the moment I tap send … leaves the text box and
  drops into the chat"): the flight existed but went behind the panel (`.chat-ghost` z-index 60 under
  #cpanel's 95) and aimed at where the question was before the conversation scrolled to it. Now over
  the panel (97, under sheets), the conversation brought to the new exchange before measuring, and it
  leaves from the field's text (its leading edge, the field's line), lifts a little and drops in.
- **Compact box, one height with a conversation** (`.cp.has-log`): it grew in jumps as the question,
  the dots and the answer came in, under a question still in flight. Empty it fits the welcome; the
  first exchange takes it to its full compact height in one glide (flip).
- **Close keeps the field too** (bindPanel): the one button that let the field go dropped the keyboard
  flag, the panel shifted and the tap missed (the reason `body.kbleave` existed). fabShown ignores a
  "kb" that is the panel's own field, so the launcher returns as the panel closes.
- **Fixed, InBody photo**: a finished reading wrote its text over what the person had pasted or typed
  meanwhile, even when it found nothing. It now fills the box only when the box is empty.
- **Test, not app**: "Coach, a rough day" put 1,100 kcal over on any day; from Wednesday of a Saturday
  week that is more than two days can take, and the app rightly said the week is fine. The overage is
  now sized to the days left (300 kcal each); on the week's last day it expects "a new one starts".

## Audit, 28 Oct — branch session/polish

CACHE `bunyan-v179`.

Owner, 28 Oct: "look for any enhancement, bugs … UI, interface, design, UX, CSS, functionality,
efficiency … fix them and merge". A crawl of every tab, page under them and sheet, English and
Arabic, at 390 and 320 wide (errors, sideways overflow, English left in Arabic, small targets), the
assessment end to end at 320 in both languages, and full-page screenshots read by eye.
- **Clean**: no page errors, no sideways overflow anywhere, the assessment runs through in both
  languages at 320. The rest clock already paints only its numbers each second (app.js tickSession).
- **Equipment sheet**: was entirely English (intro, the equipment names, "Have it"/"No"); now through
  t(), and "No" reads "Not here"; each row says its state (aria-pressed).
- **Favourites sheet**: the empty message was English, the title shown twice, the names untranslated
  (exName now).
- **Water glasses**: the targets were 13px wide (7 at 320); the buttons now share the row with no
  gaps (about 20–24px each), the drawn glass still at most 20px.
- **Plates line** in the set card: a 28px-tall button mid-set; at least 36px now.
- **Assessment**: a figure out of range said "Enter your age, height and weight" with all three
  entered; it now names the figure and its range (assess.js youWhy; weight in the person's unit).
- Test: regression "Audit: …".
## The coach wherever the dock is; bigger with the keyboard up, in place — branch session/coach-everywhere

CACHE `bunyan-v178`. Owner, 28 Oct: "I need the coach icon available anywhere the dock is
available"; and minimised with the keyboard up, Maximise should grow the chat from its bottom
without the keyboard closing.
- **fabShown** (coachfab.js): the launcher is wherever the dock is: every tab and every page under
  them (a day, the builder, a meal, the history, the profile, the assessment). Not over a live workout
  or run (the dock is away there too; the workout's header opens the coach), a sheet, the full chat
  page, or the keyboard (other than the panel's own field). It sits in the dock's band, beside it, and
  the dock makes room (cfab-on), so it covers no content.
- **Bigger or smaller is patched, not rebuilt**: the field stays the same element, so the keyboard is
  never touched and the box grows from where it sits above the keyboard (flip from its old rectangle).
- Tests: regression "Coach launcher wherever the dock is: …"; "Floating Coach: on every tab, …".
- **Under the sets, no Add exercise** (owner, 28 Oct, screenshot: "makes no sense to be here"): adding
  one is in today's list (the title's ⌄, "Add an exercise"). And **no Skip once the sets are done**: the
  big button is Next exercise then, and Skip beside it was the same thing twice. Skip shows only while
  the exercise has sets still to do.

## Audit, round two: the core flows by touch — branch session/polish2

CACHE `bunyan-v180`. The flows driven as a person would, by tapping and typing (not by setting state):
log a food from search, add an exercise from search mid-workout, log a set after typing the reps,
save a weigh-in.
- **Fixed, the first tap on a search result did nothing** (food and exercise search sheets): while
  typing, the sheet hides its title and counts (`body.kb .srch`); the tap that takes the keyboard away
  brought them back and pushed the list down 65px under the finger, so the + was missed and only a
  second tap added. They now stay aside for a moment after the keyboard goes (`body.kbleave`). The
  full chat page's box had the same move and gets the same moment.
- **Fixed, the weigh-in could only be stepped in tenths**: with a weight on record the sheet showed a
  display-only stepper (84 to 79.6 was 44 taps). It is always the typable one now, starting from the
  last weight; the display-only `stepper()` had no other use and is removed.
- Checked and right: a set logs on the first tap after typing its reps; an exercise is added on the
  first tap after a search.
- Tests: regression "Search sheets: typing, then the first tap …" (fails on the old CSS, passes now);
  "Weigh-in: with a weight on record …".

## Done on the keyboard: the chat glides down once, no bounce — branch session/kb-close

CACHE `bunyan-v181`. Owner, 28 Oct (screenshot, compact chat, the keyboard's ✓): the panel bounced up
and down, then settled.
- **Cause**: going down, the prediction set the whole screen at once, but iOS's readings on the way
  (sizes in between, and the page's offset held up until the very end) were still taken, each pulling
  the panel back up mid-glide. Now, while the keyboard is going down, nothing it reports is taken; the
  reading after it has gone settles it (view.js syncViewport).
- **And**: the panel's room above the dock came back 60ms after the screen did (when the keyboard flag
  dropped), two moves started apart. Now in the same instant (`body.kbdown`, set by kbPredict).
- Slower: `--m-kb` 380 → 440ms.
- Test: regression "Chat, iPhone keyboard closed with Done: …" (an iPhone browser with iOS's viewport
  readings played in; the panel sampled every frame: one way, no turn). Fails on the old code.

## The training calendar: Today, and the week held open into the month — branch session/calendar

CACHE `bunyan-v182`. Owner, 28 Oct (screenshot of Training's week): "a small return to today button,
plus it needs to expand with slow animation when I tap on it and hold to see the whole calendar and
check training days from past weeks".
- **views/train.js weekStrip** (Training's own; Home's "openday" strip is unchanged): the week and,
  folded under it, the month (`monthGrid`: the person's first weekday, the months either side quieter,
  training days ticked, planned ones dotted, the month's session count, ‹ › for any month). Both are
  always in the page, one folded to nothing (`.twk-fold` / `.twk-mo`, grid rows 1fr↔0fr with opacity,
  `--m-cal` 620ms, `--e-cal` an even ease in and out: the app's usual curves cover most of the way in
  the first third and read as quick). The folded one is inert.
- **Opening**: held (js/ui/calhold.js: 480ms without moving more than 10px; the tap it ends with is
  swallowed so no day is picked; the phone's own long-press menu is kept off) or the ⌄ in the header,
  which stays for anyone who does not hold and for a screen reader (aria-expanded). Held on the month,
  it folds back. A day in the month shows in the card below, as a day of the week does (V.tdate).
- **Today**: a pill in the header whenever another day or another month is showing; one tap back to
  today and its month (handlers/train.js caltoday). V.calOpen, V.calM.
- Tests: regression "Training calendar: …" (⌄, months, a past training day shown below, Today, held
  both ways, the hold's tap swallowed); "week strip: …" now counts the week's row.
- **Food's calendar, the same way** (owner, 28 Oct: "do the same for this calendar … keep its style,
  just add the animation"): js/ui/datebar.js rendered its month only when open, so it appeared and
  vanished. It is now always in the page, folded (`.dbfold`, inert) and unfolding with `--m-cal` /
  `--e-cal` as Training's does; the bar's ⌄ turns at the same pace. Its look (.dbcal) is unchanged.
  Test: regression "Food's calendar unfolds slowly …".

## The run page: a phone sitting still runs nowhere; controls fixed; pace now and splits — branch session/run

CACHE `bunyan-v183`. Owner, 28 Oct (screenshots of a live run): "the buttons should be fixed to the
bottom of the screen not moving … The line drawn should represent a running path, but in fact it drew
this while I was sitting on the chair and shook my phone … think as a runner".
- **Why the line appeared**: every fix the phone reported within 30 m of accuracy was kept once it lay
  more than a few metres from the last, so a still phone's wandering GPS (5–20 m of noise) added up
  to a path and distance. js/engine/run.js addFix is now one pipeline, tuned by simulation (`RUNTUNE`):
  fixes worse than 25 m dropped (20 m to start the line); a leap no runner makes dropped; a light
  Kalman smoothing whose trust in each fix follows the phone's own speed reading; **stillness** — the
  phone's speed under 0.4 m/s with the move inside twice its accuracy, or 15 s in which the net
  movement stayed inside max(10 m, 1.5 × accuracy) — adds no point and no distance; a point is kept only
  past max(10 m, 2 × accuracy, capped 25 m). Simulated: a still phone with 15 m of noise over 10 min
  ≤ 27 m (was hundreds); runs within 1.3 %, track loops 1.5 %, walks 4 %.
- Points carry moving time ([lat, lon, t, ms]) so **splits** (`splitsOf`) and **pace now** (`paceNow` /
  `speedNow`, over the last ~200 m or 60 s of points ending at the newest one) leave pauses out.
  js/schema.js accepts 3- and 4-element points (it was dropping the new ones).
- **Page (js/ui/run.js vRun)**: moving time big; distance its own card; pace now, average and
  "≈kcal, an estimate" beneath; a status pill (Finding GPS…, Not moving…, Paused); splits by km with
  the change from the one before; a tap and a "Kilometre n · m:ss" note at each km. The controls are
  fixed to the bottom over a fade: Pause alone while running (no finishing by accident); paused shows
  Resume and "Finish and save". GPS reads on / fair / weak.
- Not done, by what a web app can do: tracking with the screen off (the phone stops sharing position
  with a page in the background; the note says so), and auto-pause (the "Not moving…" status shows
  instead, the time keeps counting). Needs checking on a real phone outdoors.
- Tests: engine run.test.js (noise tables, still phone, km runs, rough / leap / paused, splits, pace now);
  regression "Live tracking: a phone sitting still, its GPS wandering, is not a run …" (105 m on the old
  code, nothing now), and the run / ride / hike tests for the new layout and fixed controls.

## Warm-up for each session's own lifts; the coach on it; the chat opens up as you type — branch session/warmup

CACHE `bunyan-v184`. Owner, 28 Oct (screenshots of the coach): "I am not sure why I see the same warm up
in every session, I think warm up and static stretches at the end could vary based on the exercise and
the training session itself"; the coach answered "customise my warm-up for each session in split" with
Split Squats; "when chat is minimized and I open the keyboard … automatically maximize with slow
animation so the user can see the chat".
- **Why the warm-ups looked alike**: js/engine/warmup.js chose drills by muscle only, two or three per
  muscle, so every upper-body day came out Thoracic Rotation, Pass-Through, Arm Circles, Arm Swings, and
  push and pull days nearly matched. It now reads each lift's **movement** (`moveOf`: press to the front,
  overhead, raise, row, pull-down, arms, squat, lunge, hinge, glute bridge/thrust, hamstrings,
  adductors, calves, core), weights the first lifts more (×2, ×1.5: done fresh and heaviest), and takes
  drills per movement, the main one two (`DRILLS_FOR`, 14 movements, 32 drills, the new ones all
  photographed library entries). The count follows the day: 4 to 6 (the book: 3 to 10). The opener
  follows the day too (whole body with legs in it, upper back on a pull day, shoulders on a press day).
  Mobility work in the plan does not count as load. The library calls leg curls elbow flexion: arms
  drills only for arm muscles.
- **Stretches after**: per muscle as before (the book: static stretches of the muscles worked, 30 s),
  more of them (biceps, forearms, a second for shoulders, triceps, hamstrings, calves, core), and the
  movement picks which comes first (`STRETCH_FIRST`: a row ends on the middle back, a pull-down on the
  lats, an overhead press on the front delt, a lunge on the hip flexor). Biceps no longer get the chest
  stretch. Simulated over every preset day (scratchpad wu2.mjs): push, pull and leg days now differ.
- Arabic names for the new drills and stretches (exnames.js whole-name terms).
- **Coach**: new intent `warmplan` ("can the warm up be customised…", "why is my warm-up the same every
  session", "الاحماء نفس الشكل كل تمرين ليه") → chat.js aWarmPlan: yes, how it is built, and the next
  session's actual drills and stretches. Before, no rule knew it, the smart coach offered to "set a
  custom warm-up" (nothing to set), and the follow-up's "split" matched Split Squats in the plan:
  "split", "session" and "exercise" no longer name an exercise on their own (GENERIC).
- **Chat**: the small panel's field tapped on a phone (pointer: coarse) grows the panel to the whole
  conversation once the keyboard is up (480 ms), at the calendar's slower even pace (flip `slow`,
  --m-cal / --e-cal); the field, what is typed and the keyboard stay. Made smaller while typing, it
  stays small (no new focus).
- Tests: regression "Warm-up engine: each day warms up for its own lifts …", "Coach, warm-up: …",
  "Coach panel: the small panel's field tapped on a phone, it grows by itself …"; intent cases.

## Training the coach: a question bank, an answer bank, and a measured loop — branch session/coachtrain

CACHE `bunyan-v185`. Owner, 28 Oct: "train my smart coach, do a full program on how to make it smarter …
simulation of every question that could be asked … start training and entering these info to its
database". The on-device model itself (Qwen 2.5, prebuilt) cannot be retrained here; what makes a small
model smart is what it is given and what answers before it, so that is what was trained.
- **Measuring first.** tools/coach-eval.mjs runs every question in a bank through chat.js ask() in the
  real app (Playwright, a seeded lifter, smart coach off) and checks where the answer came from (a rule
  on the person's own log, the textbook search, the answer bank, the limits). Banks, EN / Egyptian
  Arabic / Franco-Arabic: tools/coachdata/questions.mjs (537, the tuning set), heldout.mjs (173, written
  after round 1), heldout2.mjs (136, written after round 2, run once). Reports beside them.
- **Results.** On questions never tuned on (heldout2): main 41.2 % → 77.2 % (Arabic 16/41 → 31/41;
  no answer at all 18 → 5). Tuning set: 56.2 % → 99.3 %. Held-out round 1 (now tuned on): 45.1 % →
  80.9 %.
- **The answer bank** (js/data/faq.js, matched by js/engine/faq.js): 70 answers (training, cardio,
  mobility, food, body, habits, and 21 on where things are in the app, each with a button there),
  1,125 example wordings, every line in English and Arabic (FAQ_AR joins the dictionary). Each answer
  is written from the knowledge passages it cites or from the app's own code; js/engine/test/faq.test.js
  fails if a figure is not in a cited passage (or listed from the app), a source does not exist, a line
  has no Arabic or its Arabic carries other figures, or an answer cannot be found from its own examples.
  Where the textbooks do not cover something (alcohol, intermittent fasting, Ramadan, cheat days, cardio
  order), the answer says so and gives only what they do say around it. Matching: the knowledge search's
  terms plus gym slang and Arabic skeletons, idf-weighted best-example overlap; an answer's defining
  word missing makes a match 0.55 as strong (need).
- **Routing (chat.js).** The bank answers when no rule knew the question; stands in for a rule the words
  only touched (beats, ≥ 0.6) unless the question is about the person's own log ("am I", "did I",
  "بتاعي"); a very close answer (≥ 0.75) beats a barely-matched rule. It never takes requests, logging,
  the limits, a pending choice, or "my heart rate"-style no-data questions. Follow-ups ("why?", "but how
  many?") stay with the answer before. A request whose object is neither an exercise nor a food ("how do I
  add another profile") goes to the app answer. A logging command is not run from a question ("اشرب
  مايه قد ايه" no longer logs a glass).
- **Fixed on the way**: the limits matched inside Arabic words ("ملخص" as a sprain, "التوتر" and "سبوتر"
  as a tendon, "مكسره" as a fracture) — whole words now; "سكر", "ضغط", "حمل", "cholesterol", "vitamin"
  and "pre-workout" count only in their medical / supplement sense; "do I have" needs a condition after
  it. "بكره" (tomorrow, folded) was saved as "I hate". "Kept" facts no longer swallow questions. Pain
  reported as a situation now says to see a physio or a doctor if sharp, swollen or lasting. The warm-up
  answer no longer names a "+ Warm-up" button that is gone. ~60 intent wordings added (tomorrow, stuck
  lifts, records, steps, sets, rest, tempo, 1RM, Arabic and Franco).
- **Smart coach**: buildMessages now gives the model the two closest bank answers as notes.
- Tests: engine faq.test.js (7 checks over all 70); regression "Coach brain" now expects the Sleep answer.
- Next rounds: run heldout2, fix by pattern, write heldout3 and run it once; add answers where a topic
  keeps missing.

## The coach reads recovery before the next day; Training's calendar in Food's look, paced — branch session/recovery

CACHE `bunyan-v186`. Owner, 2 Nov: "I have push today, but I decided to train pull, and tomorrow was
planned to be pull: the app should understand that the muscles trained today need time to recover …
and suggest or change the next day"; "make the calendar in the training page look like the one in food,
and make the click to full calendar animate well, not too slow, or fast".
- **js/coach/recovery.js** (pure): readiness per muscle from the log. The textbook's rule (acute
  variables · frequency): at least one rest day between sessions on the same muscles, so a muscle is
  fully ready two days after a hard session and part-way the day after, by how much it did (a set counts
  in full for its main muscle, half for the ones it helps, half again at RPE 6 or easier; FULL = 4 such
  sets is a full session's dose, a modelling choice, so readiness is only ever said in words). Soreness
  7+/10 logged in the last two days holds recent muscles back. A planned day's readiness is its planned
  sets weighted by each muscle's; when under 0.65 and another training day of the split is at least 0.25
  fresher, the nearest such day after it in the split's order is suggested, naming the tired muscles.
- **js/engine/recovery.js**: the same for this profile and a date (log, soreness, library); a day already
  moved or kept by hand (S.daySwap) is left alone.
- **Training**: a coach card under the day's card offers the fresher day ("Most of Pull lands on back
  and biceps, trained yesterday … Legs is fresh") with Train Legs instead / Keep Pull; either is kept as
  that day's swap. The chat's "What do I train today?" says the same with the same button.
- **Calendar**: Training's month is now Food's calendar markup (.dbcal / .dbgrid / .dbday): round
  arrows, this month's days only, a filled dot for a day trained, a ring for one planned. Motion:
  --m-cal 620 → 380 ms on an ease-out curve (it read as lag), opacity at 0.6 of it; Food's month too.
- Tests: coach recovery.test.js (10); regression "Recovery: Pull trained yesterday, Pull due today …";
  calendar tests updated to the new cells and to "paced, not slow".

## A week built for the person, not a template; a deeper assessment — branch session/builder

CACHE `bunyan-v187`. Owner, 2 Nov: "the food and workout plan are not customized based on each person
… you have ready templates, which shouldn't be the case; everything should be tailored to the user's
input and assessment, which you can change if it doesn't collect all the needed info".
- **js/engine/build.js** (pure; added to architecture's PURE list): buildWeek(p, gear, helpers).
  1. Weekly hard sets per muscle from js/coach/landmarks.js RANGE for the experience: the middle for a
     size goal, the bottom for other goals and whenever sleep is under 6 h or stress is high; one level
     up for up to three priority muscles. Arms get half of their own (presses and rows give the rest);
     calves and core 6 (8 if priority). Nothing here is a new figure: the range is the app's existing one.
  2. Placement: push (chest/shoulders/triceps), pull (back/biceps) and legs are each placed as a unit
     on as many days as their sets need (2–3; every day for ≤3 days, the whole body each session), with
     every pair of a unit's days at least two apart round the week (the textbook's rest day between
     sessions on the same muscles). Every combination is tried; the chosen one uses every day, keeps
     the days' work even, and with four or more days does not mix an upper day with legs. Core goes
     on the lightest days. Upper/Lower, Push/Pull/Legs or full body come out of that, not from a list.
  3. Exercises: from the movements the app's own programs use (PRESETS' names), plus starred and
     logged ones; nothing hidden, out of reach for the equipment, or loading a sore spot; no slams,
     olympic lifts, strongman, jumps, mobility or conditioning; Nordic/glute-ham/pistol and the
     library's Advanced only for experienced lifters; a deadlift is a leg day's hinge, a shrug is not
     back work. Only when the equipment leaves a muscle under two kinds of movement does the wider
     library (plain strength, beginner–intermediate) fill in. Starred +8, logged +4, in the pool +3.
  4. Volume: each muscle gets the exercises its weekly sets still need after the half-sets earlier
     muscles' exercises gave it (the same counting as volume.js), sets per exercise from doseFor so
     the week is what the plan engine will hold; one exercise per muscle per day first, then more
     while the session length (mins − 8 for the warm-up) has room, up to three per muscle per day. A
     muscle the day's presses or rows already work gets an isolation exercise next (a raise, not a
     second press). The priority muscles come first in their sessions.
  plan.js: generatePlan() now builds this by default (id "built", schedule "week" on the given or
  spread weekdays, plan.built = {targets, freq}); a preset id still gives that template, shaped as
  before. Shoulders read high on the volume bars in most weeks: rows and presses count half a shoulder
  set each under the app's counting, and the builder already gives shoulders a single raise a day.
- **Assessment** (js/ui/views/assess.js, handlers/coach.js): a new step after "Where do you train":
  muscles to bring up (up to three, cap enforced with a toast) and big lifts you won't do (merged
  into S.skip on "Use this plan", and back out on Undo). The week step takes fixed weekdays (two or
  more set the day count; picking a different count lets them go). The sleep step asks stress
  (low / normal / high) and says what it changes. Profile now carries wd, focus and stress. The
  result shows "Built for you" first, chosen, with why from what it was built on; the templates stay
  as alternatives. Intro no longer counts the questions.
- Arabic for every new string; "Built for you" and day letters D–F in exnames.
- Tests: js/engine/test/build.test.js (7 profiles × rest rule, every day used, no odd movements, only
  owned gear, session length, full body on ≤3 days; targets for focus, sleep and stress; hidden and
  starred exercises; priority first). Regression: the first-run assessment test walks the new step;
  new "Assessment: fixed days set the week, stress and short sleep lower the volume …" (EN + Arabic RTL).
- Not changed: the assessment's chips still re-render the screen (as they did before this branch);
  that is against the innerHTML rule and is left for its own change rather than widened here.
## Meals from your own food — branch session/ownmeals

CACHE `bunyan-v188` (after session/builder's v187). Owner, 2 Nov: "Then start on the meals from my own
food" (the suggestion: a meal plan written from what you log, not the app's plates).
- **js/engine/habits.js** (pure; in architecture's PURE list): the last 28 days of the food log →
  `eaten` (days each food was logged) and `usual` meals: the same two or more foods together in a meal
  on 3+ days, up to two per kind (Breakfast; Main = Lunch/Dinner; Snack; a meal of their own by its
  energy, 350 kcal+ is a main), with median grams and the meal it is usually eaten at. Only items with a
  food id the database or My Foods knows, energy above zero, and grams.
- **js/engine/mealplan.js**: a usual meal is tried first for its kind (the one usually eaten at that
  meal first, each once a day). Each food takes the part its energy says (protein ≥ 30 % of kcal, fat
  ≥ 60 %, carbohydrate ≥ 50 %; anything else stays at its usual amount), moves between half and twice
  the usual amount in a counted serving or grams, and the same solver as the plates fits it to the
  meal's share; it is used when it lands within 20 % of the meal's energy, otherwise the app's plates
  as before. In every plate a slot now takes the food the person logs most when one fits ("Another
  version" moves to the next of theirs). Densities use the food's own `per`, so My Foods work.
- nutrition.js `ownFood()` reads it with the database loaded; the assessment's meal plan and Coach's
  "New meal plan from my targets" pass it (refreshed after the database loads).
- Review screen: a usual meal says "Your usual: logged on N days in the last four weeks. The amounts are
  set for your targets."; the day says how many of its foods are ones they log, or, with no log, that a
  few days of logging makes the plan theirs. Arabic for all three.
- Tests: engine habits.test.js (9); regression "Meal plan from your own food: …" (EN + Arabic).

## The weekly check-in: last week read, specific changes to approve — branch session/checkin

CACHE `bunyan-v189` (after ownmeals' v188). Owner, 2 Nov: "start the weekly check-in" (the suggestion:
"each week the coach reads volume per muscle, how hard sets felt, soreness, bodyweight trend and missed
days, then proposes specific changes for you to approve").
- **js/coach/checkin.js** (pure): last week (the seven days before this week began) and the week before.
  Facts, each only with data: workouts against planned (a session of activities alone is not one),
  average RPE of working sets against 10 − the goal's accessory RIR, soreness from the recovery sheet,
  food days and average kcal against the target, and the weight's slope (least squares, 3 weeks, 4+
  weigh-ins over 10+ days, said as an estimate) against the goal's pace = (target − maintenance) × 7 /
  7,700 kcal per kg (the app's own gap, the same constant as coach/energy.js). Changes:
  - days: planned ≥ 3 and both weeks short → a week built for the average trained (≥ 2);
  - kcal: under ½ or over 1½ × the pace (or drifting > 0.25 kg/wk on a hold goal), only on a week with
    food logged on 4+ days within 10 % of the target (else the eating, not the target, is off), STEP =
    100 kcal (a modelling choice: a small step, then another week), never under kcalFloor;
  - deload: soreness ≥ 6 on 3+ days, or 12+ sets averaging ≥ 1.5 RPE over plan; not during one;
  - balance: the program's planned weekly sets per judged muscle under the range or > 1.15 × its top.
- **js/engine/checkin.js**: the inputs from state; open while a new week's check-in is not closed
  (`S.ckDone`) and last week has something logged; changes made this week (`S.ckDid`) drop off. Both
  validated in schema.js.
- **Coach page**: a "Weekly check-in · Last week" card under the week card: facts, each change with its
  button (Build a 2-day week / Set 1,900 kcal / Start a lighter week / Balance the volume), "Not this
  week" or "Got it". Each change has Undo; kcal moves carbs by kcal/4, protein and fat stay; days sets
  profile.days (clears fixed weekdays that no longer match) and rebuilds the built week.
- **Chat**: "How was my week?" ends with the open check-in's changes and the same buttons ("From last
  week's check-in:" outside the first two days).
- js/ui/checkin.js (shared ui module): the words, figures in .num (a trailing full stop kept out).
  Arabic for every string; checked in RTL.
- Tests: coach checkin.test.js (14); regression "Weekly check-in: last week read on Coach …".

## One calendar: Food's day bar on Training too, the month unfolding inside the bar — branch session/datebar

Owner, 2 Nov (screenshots of Food's bar, then of its month as a separate card under it): "I meant all the
calendar to look like this one, and when it expands, it expands from the calendar bar body, not as a
separate full calendar".
- **js/ui/datebar.js**: the bar and its month are one card (`.dnav-card`, carrying the surface, the
  today accent and the shadow that `.dnav` had); the month (`.dbfold` → `.dbcal`) unfolds inside it under
  a hairline, with no card of its own (`.dnav-card .dbcal`), so the bar's own body grows and folds back.
  "Back to today" sits under the card. New `o.mark(iso) → {t, p, lbl}` for a screen's own marks.
- **Training**: the week strip and its separate month (and the press-and-hold, js/ui/calhold.js, and its
  handlers tweek/calopen/calm/caltoday) are gone; Training uses the same dateBar (future days open), its
  second line saying what the day holds (the plan's day, "Done", "Rest day", "Nothing logged"), its
  month a dot for a day trained and a ring for one planned (ring 6 px so it reads as a ring). The shell's
  dday/dopen/dmonth/dpick handlers already served Train (V.tdate, V.tcal).
- The guide's Training tip now points at the bar; the light theme's glass list names .dnav-card.
- Tests updated: Training opens with the bar; "Training's day bar: the next day …"; the week-starts-on-
  Saturday checks read the month's first column; the Training calendar test checks the month is inside
  the bar's card under a hairline with no card of its own, rings for planned days, a past day picked folds
  it back; Coach AI's gauge is checked against the plan's week.

## A missed day, rebalanced — branch session/missed (on session/datebar)

CACHE `bunyan-v191`. Owner, 2 Nov: "start rebalancing a missed day" (the suggestion: "if you skip a day,
the coach moves its key work into the rest of the week instead of dropping it").
- **js/coach/missed.js** (pure) `rebalanceWeek`: only a program on weekdays loses a day by missing it (a
  rotating one carries on from what was trained), so only that is read. The latest planned day before
  today this week with no session and not yet dealt with; its main muscles are what its exercises
  mainly train, a quarter of its sets or more (a row's half-set to the biceps does not make biceps a
  main muscle); it tires nothing, since it did not happen.
  1. move: the first free day from today on, with no session of 2+ sets on those muscles the day before
     or after (the textbook's rest day between sessions on the same muscles);
  2. fold: else, for each main muscle the days left will not train (as main muscle) at half the missed
     day's sets, the missed day's first multi-joint lift for it, KEY_SETS = 2 sets (a modelling choice),
     onto the first day left whose neighbours do not train that muscle and that has the time
     (session length − 8 min warm-up, +5 slack, the lift timed with doseFor's rest);
  3. covered: the days left train those muscles anyway: nothing to carry, and it says so;
  4. none: nothing fits; let it go, said plainly, naming what could not fit.
- **js/engine/missed.js**: this week with a day either side (sessions for days trained; pinnedOn for days
  past, planOn — swaps included — for days ahead; lifts already carried counted in).
  `S.dayAdd {date: [lift]}` holds carried lifts (with doseFor's reps, rest and effort, 2 sets);
  `S.missedDone {date: 1}` marks a missed day dealt with; both validated in schema.js and pruned to this
  week. startDay adds a date's carried lifts after the day's own.
- **Training** (today only): a coach card, "You missed Pull on Sunday." then: "Today is free … train it
  today." [Move it to today] · or "… its key lifts go into the days left: Bent Over Barbell Row, 2 sets,
  today." [Add it] · or covered / none [OK]; [Let it go]. Each with Undo. Today's card says "plus Bent
  Over Barbell Row from a missed day" and counts it in. Arabic throughout; figures in .num.
- Tests: coach missed.test.js (9); regression "A missed day: moved to a free day …, or its key lift
  carried into the next day and into that workout …".

## Dock "Coach" / Coach Hub, the travelling red, stress kept in mind, a warm coach — branch session/dockhub

CACHE `bunyan-v192`. Owner, 2 Nov.
- **Dock**: the planning tab is "Coach" (الكوتش), its page "Coach Hub" (مركز الكوتش). The red is one shape
  (`.dock-hl`) under the buttons (js/ui/dock.js moveHl): on a change of tab it eases from the old button
  to the new one, following the new one as it opens into its pill, and lands on it; reduced motion, it is
  simply there. The open tab's own fill is transparent.
- **Stress** ("I set stress to high so it lowered the volume, but afterwards it shows 'Some muscles get
  little training' … it should remember … and schedule a follow-up"): js/engine/stress.js. High stress or
  sleep under 6 h keeps the week light on purpose; while it does, the plan check's vol-low, the coach's
  "under" insight and the weekly check-in's "under your range" stay quiet (too much is still flagged).
  profile.stressAt is the day it was said (assessment); the coach asks again after 28 days (the
  textbook reassesses assessment answers "monthly or quarterly", assessments.js protocol · reassess) or
  when told "It's better now". A Coach card says it is light on purpose and when it will ask; the
  follow-up asks stress (and sleep, if that was the reason), one tap: no longer the reason → stressAt
  cleared and the built week rebuilt, with Undo; still high → asked again in four weeks.
- **Chat**: the coach's indexes (knowledge search ~265 ms cold, answer bank ~48, phrases, food and
  exercise names) are built when the chat panel is bound, a piece per idle moment (warmCoach); the
  first question no longer waits 60–100 ms before the message leaves the box (the intermittent
  "no message flying from the box").
- Tests: "Dock: the red travels …", "Stress said high: …"; the dock label test reads Coach/الكوتش; the
  light-theme dock test reads the red off the travelling shape; the Arabic figures test no longer needs
  the week strip's fraction (gone with the day bar).

## A day told in one message; food by its everyday name; foods you like — branch session/dayrecap

CACHE `bunyan-v193`. Owner, 2 Nov: "the coach should be smart … I should be able to ask things like … or vent
out: اتا كلت بيض النهاردة في ساندويتش … ولو ينفع تدخلي المعلومات ديه في اليوم بتاعي"; "the food names [should] be the
common ones: Tilapia in Egypt is called سمك بلطي, Bolti"; "I am not sure if the food is being customized … if
there are better assessments for food … start displaying it".
- **js/coach/recap.js** (pure): a day told in one message → foods (the words, the meal from a time word,
  whether the amount was a guess, the pieces of an "و" written onto the next word), muscles trained,
  "what else" and "put it in my day". Clauses start at each verb, so "… الضهر وكمان اتمرنت ضهر" is a meal
  then a workout. A single food, a question, or "I had a bad day" is not a day told.
- **Chat** (recapMsg): only when a food it knows or a workout is in it. Foods found by the food search
  (score ≥ 85, cooked over raw; "X في ساندويتش" tried as the sandwich first), one usual serving each unless
  said (said as an estimate); one card "Add to my day" (new action food.logMany, each to its meal, Undo).
  What it couldn't find is named ("سكريات"), the workout noted without inventing sets, and what else today:
  rest for what was trained (and tomorrow's plan if it trains it too), protein left with a protein food and
  how much it adds, kcal left or over (no stricter tomorrow), water left, sleep 7–9 h (KB). Answered in the
  language asked, whatever the app's language (as every answer already was).
- **Food names** (nutrition.js foodName): in Arabic the everyday Egyptian name (first Arabic alias; AR_NAME
  where it needs writing out, e.g. سمك بلطي, شاورما فراخ, رز مصري; "(ني)" on raw); in English the database
  name with the local one beside it where Egypt says it differently (Tilapia (Bolti), Grey Mullet (Bouri)).
  Shown everywhere a food is (Food, the add-food sheet, the day sheet, the assessment, the coach); stored
  names are untouched. chat.js's own foodName removed in favour of this one.
- **Foods you like**: the assessment's food step offers the meal plan's staples to pick (prefs.likes); the
  plan counts them as eaten on two days (ahead of its own choice, behind what the log shows). The result says
  what the meals were built from: meals a day, style, diet, what is left out, the person's foods that made
  it in, and usual meals served again; the plan review counts foods "you log or picked".
- Tests: coach recap.test.js (11); regression "A day told in one message, in Arabic with the app in
  English …".
## Trained days are green dots — branch session/greendot

CACHE `bunyan-v194`. Owner, 2 Nov: "the days I trained should be green dots". In the month (Food's and
Training's, js/ui/datebar.js): a day trained is a solid green dot (--ok), a planned day a ring in the accent, a
day with only food logged (Food) a dot in the accent. Dots 5 px round, so they read on a phone.

## The next day follows today's, live, in a rotation as on weekdays — branch session/greendot

Owner, 2 Nov: "the app changing the next day based on the previous day doesn't work when I make it in rotation,
it only works by week". It did work once a workout was logged (a rotation follows on from what was trained),
but not as soon as today was changed, and the coach only judged a day by what was already logged:
- dayplan.js: in a rotation, today changed by hand to another day (S.daySwap) and not yet trained counts as
  the last day trained for the days after it, so tomorrow follows on from it at once (Pull today → Legs
  tomorrow, not Pull again).
- recovery.js readyOn(iso, sp): for a day ahead, the workouts planned between now and then count as done
  (planned sets), so tomorrow is judged against today's workout, trained or not yet.
- Training, on today (views/train.js aheadCard): "Coach · tomorrow": on weekdays, tomorrow's day checked
  against today's muscles with "Train Legs tomorrow instead" / "Keep Pull"; in a rotation changed by hand,
  "Your rotation follows on from Pull: tomorrow is Legs." Arabic for both.
- Tests: regression "Tomorrow follows today, live, …"; the recovery test now expects the rotation's word on
  what follows after today is moved.

## Training's calendar is a week rail — branch session/weekrail

CACHE `bunyan-v195`. Owner, 2 Nov: "Go with words and Saturday weeks … smart, not taking too much space,
function well … modern and premium with option to expand". Training's day bar (Food's `.dnav-card`) is
replaced on Training by `.wkr` (js/ui/views/train.js weekRail/railDay); Food keeps its day bar.
- One glass card: "This week / Next week / Last week / a date range", "N of M done" and a thin progress bar.
- Seven days from the week start setting (Saturday by default), each with its weekday, date and a word for
  what it holds (planName shortened: "Upper A", "Push", "—" for rest). Marks: green dot done, accent ring
  planned, dim ring a rotation's projected day, square a weekday-pinned day gone by unlogged, ⇄ moved.
- The chosen day sits on a pill that glides (--i, spring) to the day tapped; RTL mirrored.
- Arrows and a swipe on the row page a week (data-wkpage; app.js swipe takes `[data-swipe]`, "week" or day);
  "Today" appears when away. The corner chevron (data-wkopen) folds the week away and opens the month inside
  the same card (datebar.js monthGrid, exported); a day picked there folds it back onto its week.
- View state: V.twkBase (week shown, null = the selected day's), V.wkDir (slide direction), V.tcal.
- Tour: the Training tip is "Your week" on `.wkr`. Arabic for every new string.
- Tests: the Training day-bar tests now drive the rail (helper railTo); new: the rail's words, pill, paging,
  swipe and moved mark; the rail in Arabic.

Then, same day (owner, with a concept image): "remove the arrow buttons … gesture-first … tap the selected
day again to expand its details … tap again or outside to collapse … the header transitions with the date
range underneath":
- No arrows on screen. Swipe pages the week; the row follows the finger while dragging (app.js touchmove,
  `translate` on `.wkr-r`, snaps back under 48 px), and a page change gives the haptic. Two visually hidden
  buttons (`.vh` data-wkpage) remain for keyboard and screen readers.
- The month opens from a small calendar icon (`.wkr-cal`, lit while open), in the same card as before.
- Header: "This week / Next week / Last week / N weeks ago / In N weeks", the date range and "N of M done"
  underneath; a new week's title and days slide in from the side they came from. The bar grows in.
- The chosen day tapped again unfolds `.wkr-pk` (views/train.js railPeek): full name, a status chip (Done,
  Today, Planned, In your rotation, Missed, Rest day; Moved), exercises and sets, minutes (a session's own,
  or the plan's estMinutes shown as "~N min Estimated"), and the top muscles by sets. Tapped again or a tap
  outside the rail folds it (datebar.js setPeek: classes and inert only, no render). It stays open when
  another day is picked and shows that day. V.wkPeek holds it.

## Change workout judges each day against the muscles — branch session/smartswap

CACHE `bunyan-v196`. Owner, 2 Nov (today Full A, and the app let tomorrow be Full A too): "the app didn't scan
the muscles in my split and identify the next possible day from the load on each muscle and the rest it needs".
- Recovery model corrected (js/coach/recovery.js readiness): the day after a session is inside the textbook's
  "at least one day of rest between sessions that stress the same muscles" (acute-variables · frequency), so a
  muscle trained hard is not ready the day after (it counted as half ready, which let a full-body day follow a
  full-body day). Ready from the second day on, as before. Coach tests updated to the rule; tiredOn now names
  every tired muscle with 2+ planned sets (a full-body day gives each muscle a small share).
- engine/recovery.js dayOptions(sp, iso): every day of the plan judged for a date: readiness, the muscles still
  recovering, and the day after (weekdays: the day pinned there; rotation: the day that follows) — whether this
  choice leaves it too soon. best: the plan's own day if it fits, else the readiest that fits, else rest.
- Change workout sheet (sheets.js swapday): each row says Ready / Too soon for {muscles} / Leaves {day}'s {x}
  too soon; Best fit marked (rest when nothing fits, with a note why). Picking a day too soon asks first, with
  the rule (Train it anyway / Pick another / Cancel): the person decides.
- Test: regression "Change workout judges each day against the muscles…" (full-body and upper/lower).

## Health conditions shape the plan — branch session/conditions

Owner, 2 Nov ("all, in order"): item 1 of the knowledge-base plan. CACHE `bunyan-v197`.
- js/engine/conditions.js: rulesFor(profile) reads js/knowledge/conditions.js (chapter 23) for each condition
  the person picked (profile.conds) and the age groups that follow from age (older adults 65+, youth <18):
  reps (the narrowest range all agree on), sets max, strength days/week (said, never forced), no jumps, no
  lying on the back or front (high blood pressure; pregnancy past 12 weeks), steady breathing (no Valsalva),
  talk test (medication blunts heart rate), stand up slowly. No figure of our own: all read from the data.
- Assessment (health step): "Do any of these apply?" — high blood pressure, heart disease, diabetes,
  osteoporosis, arthritis, lung condition, PAD, cancer, pregnancy (first 12 weeks / past 12; women only).
- Plan (engine/plan.js): limitsOf(p) adds "floor" (AVOID.floor: supine/prone/head-down names; incline,
  seated, standing, cable, machine kept) so standIn swaps those lifts; a last pass fits every loaded lift's
  reps/sets (fitDose: into the range, two reps wide at least); noPlyo drops jumps and intervals. doseFor,
  the coach's swaps (agent.js) and travel/gear stand-ins use limitsOf too.
- conformProgram(sp, p, gear, dry): a program the builder did not make, brought into line; My program shows
  "Adjusted for your health" (ui/dose.js condCard) with what does not fit and "Make it fit" (Undo).
- Assessment result and My program show the card: which conditions, what changes, "your doctor comes first".
- Workout set card: a one-line breathing / stand-up-slowly cue for those conditions.
- Tests: engine conditions.test.js; regression "Health conditions: …".

## Recovery time by what was trained — same branch

Item 2. What the knowledge base says (correcting the owner-facing summary, which said 72 h for maximal
strength — the 72 h is not that): at least a day of rest between sessions on the same muscles (48 h, as
before); 72 h after a complex (a heavy lift then a similar jump for the same muscles, acute-variables.js
complex system); plyometrics need 24 h between sessions, beginners 48–72 h (plyometrics.js recovery: the top
is used). coach/recovery.js readiness(…, o.novice): a muscle that jumped after a heavy lift for it, or a
beginner's jumps, stays tired on the third day (LONG_DAYS=3). engine/recovery.js passes plyo (jump names),
compound, and novice (level "new"). Swap confirm text names both rules. Coach tests added.

## Squat check → corrective warm-up — same branch

Item 3. Assessment (limits step): "A quick squat check (optional)" with how to do it (assessments.js
overhead_squat, paraphrased) and seven faults (feet out, knees in, low back arches, chest drops forward, arms
drift forward; shoulders shrug / head pokes forward when pressing or rowing). profile.faults, faultsAt.
- js/engine/corrective.js correctiveFor(faults, {avoid, has}): imbalances.js MOVEMENT_FAULTS → overactive and
  underactive muscles (ranked by how many faults name them) → the corrective continuum (corrective.js
  SEQUENCE): roll (30 s), stretch (30 s), wake up (slow 12–20 or a hold). Two of each (the book's 1–3).
  MAP muscle → library exercise is ours (named as such); muscles with no fitting exercise are left out; no
  rolling over the lower back or neck (the book's warning). Lying-down versions swapped when a condition
  rules them out (rolling on the floor included, per the hypertension guideline).
- Warm-up (engine/warmup.js ctx.fix; views/warmup.js): "For your squat check" card before the moving drills,
  each row "Roll / Stretch / Wake up · dose", with a Why fold; counted in the progress and the minutes.
- exnames.js: "-SMR" entries display as "Foam roll · IT band" / "رول فوم · …".
- Tests: engine corrective.test.js; regression "Squat check: …".

## Training phases — same branch

Item 4. js/engine/phase.js: each four-week block runs a phase of the book's model (knowledge/phases.js):
everyone starts at 1 (stabilisation endurance), then 2 (strength endurance), then the goal's. Sequences:
lose/recomp/gain/general 1→2→3 (fat loss is the book's GOAL_PLANS; the rest are ours, the source's plans being
absent — gap 9); strength 1→2→4 (3 for a beginner); athletic 1→2→4→5 (1→2 for a beginner); endurance 1→2;
mobility 1; any health condition or age group 1→2. Phase 1 comes round again after the goal's phase.
- engine/blocks.js blockDay: the phase's reps, sets range and tempo on every lift first (phases 4–5: the heavy
  range on multi-joint lifts only, single-joint keep 6–12 — ours), rest capped (not phase 2's superset rest),
  a condition's range still wins; then the answers' set shifts on top. phaseNow().
- engine/lifts.js recommendIn: last time's reps outside the new range by more than 2 → a weight estimated
  from the last best set (Epley, capped at 12, aiming at the middle of the range), said to be an estimate.
- Training block card: the phase, its reps and tempo, what it is for, and the next block's phase. The set
  line shows "Tempo 4-2-1-1". Existing users: the phase follows their current block number at once.
- Tests: engine phase.test.js; regression "Phases: …".

## Cardio zones and stages — same branch

Item 5. js/engine/zones.js. The book prescribes from the person's own VT1/VT2 (talk test); zones are heart-rate
bands only with those (ZONE_CALC: zone 2 VT1→midpoint, zone 3 midpoint→VT2); otherwise said by feel (RPE and
the talk test), with Tanaka's 208 − 0.7 × age shown as "a starting point only". No bpm band invented per zone.
Medication that blunts heart rate (conditions talkTest): feel only, no numbers.
Stage: 1 (steady zone 1) until three easy (RPE ≤ 4 or unrated) cardio sessions of 30+ min in the last 7 days;
then 2 (intervals just above VT1) once VT1 is known, else "do the talk test"; 3 needs VT2 and not a beginner,
a condition, or a modest goal (lose/recomp/maintain/mobility). Stages 4–5 not offered.
- Cardio & Sports sheet opens with "Your cardio · Stage N": what to do, what opens the next stage, the zones
  (feel + bpm or RPE). "Find your zones" sheet: the talk test in four steps (paraphrased), VT1/VT2 inputs,
  validated (60–230, VT2 > VT1), per profile (S.profile.vt1/vt2).
- Tests: engine zones.test.js (the book's worked example 145/165); regression "Cardio zones: …".

## Barriers in the weekly check-in — same branch

Item 6. Fewer workouts than planned last week → the check-in asks "What got in the way?" (engine/barriers.js:
time, convenience, unrealistic goals, social physique anxiety, ambivalence, no social support — adherence.js
BARRIERS — and "ill or injured", the book's physical barrier). The answer (S.ckWhy by week, 8 weeks kept)
shows that barrier's strategy, paraphrased, with the app's action: fit the week to my time / plan for home /
review my goal (the assessment at that step, data-setupstep) or share my plan. Next week recalls it
("Better than the week before, when it was: …" / "Is it still?"). A check-in now shows even with only missed
workouts logged. Also: four weeks after the squat check, "Redo the squat check" (assessments: repeat
periodically). Test: regression "Check-in barriers: …".

## Something hurts: where, and the plan steered away — same branch

Item 7. The pain sheet (sheets.js hurt) asks where: knee, lower back or hip, shoulder, wrist or elbow, ankle or
foot, neck. For each, what protects that area, paraphrased from injuries.js REGIONS and imbalances.js
INJURY_EFFECTS (the wrist has no entry there, so no note); how many sessions in the last four weeks it has
come up (entries' painArea), with "get it looked at" from the second time; and "Steer my plan away from it"
(the area into profile.limits, each program exercise that loads it swapped by standIn, Undo). The flag keeps
its area (workout.js flagPain). Never a diagnosis: the sheet still says Bunyan cannot tell what it is.
Test: regression "Something hurts: …".

## Own additions (item 8) — same branch

- Exercise picker: an exercise the person's limits or a health condition rule out is marked ("Lies down: not
  for your health" / "Loads an area you're working around") and asks before it is added (Add it anyway /
  Pick another).
- Coach chat: three new intents — phase (block, phase, reps, tempo, the sequence and next block), zones
  (cardio stage, zones by feel or bpm, Find your zones), health (what the conditions change; points to the
  assessment's health step when none). A medical statement ("I have high blood pressure") still goes to the
  scope guard; asking what the plan does about it is answered.
- Week rail: a planned day still ahead that comes too soon for the muscles it trains (engine/recovery.js
  tooSoon, everything planned before it counted) gets an amber ring and word; its details say which
  muscles, with Change.

## Rest band flash; "I can't do 20 push-ups" in the chat — same branch

Owner, 3 Nov (screenshot): closing the finished rest band flashed before it went; and the coach answered
"I'm overweight, not sure I can do the 20 reps push-ups, shall I adjust it?" with the generic weights rule and
"change the 20 reps in my active training to something reasonable" with "I don't have that".
- Rest band: `.rb{animation:wkIn}` came after `.rowout` with the same weight and won, so the leaving ghost
  faded back in from 0 (the flash) and then vanished at the timeout. Now `.rb:not(.rowout)`. Test: "Rest
  complete, closed: …".
- Coach: command "ex.fit" (coach/commands.js: can't / not sure I can / too many / reasonable / adjust …
  reps / push-ups; Arabic too) → agent.js planFit: for the exercise on screen (or named), today only: a
  range from the person's best logged set (best−3 to best+2, never above the plan), else a health condition's
  range, else 8–12; a number they asked for ("to 10") is used; for a body-weight lift, an easier version of
  the same movement (incline / knee; never feet up). Pick → confirm → action "live.fit" (snap live, Undo).
  The program is not changed. Test: "Coach, in a workout: 'not sure I can do 20 push-ups…'".

## Rest by the book's heavy phases; coming back after a lapse; the workout first in the chat — same branch

Owner, 3 Nov: (1) "confirm rest is calculated from the trained muscle and goal, whatever is in the knowledge
base"; (2) "a long-time lifter, an inconsistent year, six months almost off: consider it in the assessment,
the workout plan and the diet"; (3) "in a live workout the chat should put the session first".
- Rest (answer): the book sets rest by the adaptation and the load (acute-variables.js BY_ADAPTATION, restRule),
  not by muscle. The plan: experience base (main lift / multi-joint / single-joint) × the goal's factor,
  clamped into the goal's adaptation range; the block's phase caps it (phase 1 ≤ 90 s). New: phases 4–5 put
  multi-joint lifts at the book's 3–5 min (BY_ADAPTATION maximal_strength/power restS) — phase.js.
- Coming back: assessment "Training lately" (steady / on and off this past year / mostly off for months),
  profile.lapse/lapseAt. On use with a lapse: blocks restart this week (phase 1). Result card "Coming back".
  ensureBlock: four weeks or more with no lifting (our threshold) restarts the blocks at phase 1.
  recommendIn: a lift last done six weeks or more ago (our threshold; the book gives no detraining figure)
  suggests no old weight — last time shown, "start lighter and find today's weight". Food: habits first
  (protein daily, logging most days); calories at the check-in once the log is steady (it already needs 4+
  logged days). Level "new" now reads "New to lifting." (returning lifters keep their level).
- Chat in a workout: aLive answers "what now", rest/reps/sets/weight questions about this session, vague
  messages, for the exercise on screen (set n of N, target, weight, rest, tempo, next). OFFSESS (food,
  water, sleep, body weight, steps, other days) keeps their own answers; an exercise named that is not in
  today's workout keeps its own answer. Test: "Coach in a live workout: …".

## Recovery in numbers on Change workout — same branch

Owner, 3 Nov: "can this show percentages, recovered at how many percent". engine/recovery.js muscleStatus(sp,
iso): each muscle still recovering on the date (logged sessions, plus for a date ahead the workouts planned
before it, counted as done — the same basis as the day rows), its readiness in quarters (≈0/25/50/75%: the
model is an estimate, so no false precision) and the first day it is ready by the rest-day rule. The sheet
lists the six least ready (bar, ≈%, "ready Wed", "+N more"), with the note that it is an estimate; each day
row says "≈N% ready". bidi.js: "≈" is part of a figure (RTL kept "≈0%" in order).
- On a day where every workout comes too soon (always the day after on a full-body plan), the note offers easy zone-1 cardio, the book's recovery option (cardio.js stage 1), with a Cardio & Sports button.

## Experienced lifters choose; the rest of the open list — same branch (CACHE v199)

Owner, 3 Nov: "anything mandatory by the book that could be optional by experience: a suggestion, and experienced
lifters decide; work on everything else".
- Stabilisation (phase 1): experienced/advanced with no health condition get it as a suggestion on the block card
  ("Skip it" / "Use the book's order", profile.skipStab; phase.js canSkipStab, seqFor drops 1).
- Cardio: stage 3 for an experienced lifter whose only bar is a modest goal (fat loss, keeping) is their choice
  (profile.cardio3); stage 4 offered to advanced athletes (athletic/endurance/strength) with VT1+VT2 at stage 3
  (profile.cardio4), with the book's recovery gauge and overtraining signs.
- Already the person's call: Train it anyway on a day too soon; Skip warm-up (corrective work included).
- My program: "This block is {phase}: your workouts use {a}–{b} reps…; the reps below are used when blocks are off".
- Phase 2 supersets (phase.js supersetsFor; actions.js startDay): the book's pairs the library has both halves of —
  bench → push-ups, chest press → standing cable chest press, calf raise → single-leg calf raise — grouped (grp),
  the partner at 8–12, slow tempo; kit and limits respected. Squat/RDL/row/pulldown/press pairs are not in the
  library: those lifts stay alone (nothing invented).
- Higher body weight: opt-in in the assessment's conditions (never from BMI): conditions.js obesity — 10–15 reps,
  standing or seated (no floor), steady breathing.
- Chat warm-up answer opens with the squat check's corrective work. Run screen: today's target zone by feel (and
  zone 1's bpm when measured). Chat: a resting heart rate question is not the zones answer (no data; says so).
- Tests: engine phase/zones/conditions additions; regression "Experienced lifters choose: …"; coach actions domain
  list includes live.

## Compact cards; no "the book" on screen — branch session/compact (CACHE v200)

Owner, 3 Nov (screenshots): the block card took the screen, My program's phase note could not be put away,
Change workout's recovery list was long, and the screens talked about "the book" — the person never chose a book.
- Training's block card (views/train.js blockCard) is one line until its arrow opens it: "Block 1 · Week 2 of 4",
  then "phase · reps · N in reserve" and the week bar. The arrow opens why, next block, tempo, the skip-stabilisation
  choice and the set shifts. The lighter week keeps its line and End it outside the fold.
- Folding is generic: `.fold` > `[data-fold=key]` + `.fold-body`; handlers/train.js toggles the class on that card
  only (no render) and keeps the choice in V.fold for the session.
- My program's phase note has Got it: S.phaseSeen = the phase number (per profile, schema.js "Also kept"); it comes
  back when the block moves to another phase.
- Change workout (sheets.js recoveryList): folded to "N still recovering · all ready {day}", the muscles on tap.
- Every user-facing "the book"/"the textbook" string reworded (guidelines, usual range, most people) in the
  source and dict.js, Arabic too. Code comments still cite the book; that is for us.
- Tests: regression "Compact: …"; updated wording in four tests.

## Workout motion: cards glide, leaving cards fade in place — branch session/motion (CACHE v201)

Owner, 3 Nov: closing the rest, the set card "lags while it jumps upwards"; every move in the workout should be
smooth, a little slow, never glitching. Cause: the leaving card collapsed in the layout (rowOut, height to 0), but
the pane's grid gap stayed until it was removed, so the cards below snapped the last 12px; and nothing moved the
cards that a new card pushed down.
- motion.js snapCards/glideCards (FLIP), called from render() around every workout patch: each top-level keyed
  card in .sess that moved glides from its old place (440 ms, standard easing). A card that grew or shrank changes
  height over the same time, clipped to it. A card in GHOSTK (rest, rpeask) that has gone is put back absolutely
  positioned over its old place and fades (320 ms) — out of the layout, so nothing waits on it.
  Skipped under reduced motion, on a screen change, and when the exercise changes (that is the pane's slide).
- The RPE answer: the number held ~400 ms, then the card goes through the same ghost path (no more leave()).
- Next exercise (button) slides the new exercise in as a swipe does. Swipe: out 220 ms, in 380 ms, spring back 320.
- The workout's own pace: .sess sets --m-micro 200, --m-pop 260, --m-comp 320, --m-flow 460 (not under .reduced).
  leave()'s fallback timeout is generous so it never cuts a slower animation short.
- Tests: "Workout motion" and "Rest complete, closed" check ghost + glide instead of rowOut.

## Haptics device test page — same branch

Owner, 3 Nov: is real haptics possible on the complete-set control? `tests/haptics.html` (not part of the app: not
linked, not precached, not translated) has four controls to tap on the iPhone: A plain button, B a visually hidden
`<input type="checkbox" switch>` inside a label styled as the check control, C the switch itself, D the app's
current trick (view.js iosTick: a button that clicks a hidden switch in code). Each has Felt it / Nothing and a
summary to send back. Waiting on the owner's results; no app change until then.

## Week rail: the calendar button flashed going back to today — branch session/railfix (CACHE v202)

Owner, 3 Nov. The rail header's buttons (Today, the two hidden week buttons, the calendar) had no keys, so when
Today went the patcher matched by position: the hidden next-week button was turned into the calendar button and
its colour transition replayed. Each now carries a data-k (wkr-today, wkr-prev, wkr-next, wkr-cal). Regression
test watches the calendar button through Today and through tapping today's date: same node, no attribute change.

## Training hero: Change beside the label, off the rider — same branch

Owner, 3 Nov: the Change button covered the figure. It moved out of the card's top corner into the text column,
as a see-through chip after the day's label (.thero2-k row; hairline border, accent icon, 44 px hit area through
::before). The title no longer reserves 86 px for it. Checked in English and Arabic, rest day and workout day.

## Real haptics on the complete-set control (iPhone) — branch session/haptics (CACHE v203)

Owner's iPhone, iOS 18.7, Safari, tests/haptics.html: A plain button nothing; B hidden switch inside a label felt;
C the switch itself felt; D the app's old trick (a button clicking a hidden switch from code) nothing.
- views/session.js vLogControl: with haptics on (S.prefs.haptic !== false) the control is
  `<label class="log" data-k="log" data-logset="1">` around `<input type="checkbox" switch class="vh hapt-in"
  role="button" aria-label="Complete set N">`, the visible text and check aria-hidden. Same look (CSS by class).
  Haptics off: the plain `<button>` as before.
- app.js click: label[data-logset] joins the selector; the label's own click is ignored (the browser passes it
  to the switch), the switch's click dispatches with the label's dataset — one log for a tap, Space, or
  VoiceOver's activate — then the switch is set back to unchecked.
- fields.js: Enter on the switch clicks it (a button's Enter). Focus ring drawn on the pill (:has(:focus-visible)).
- view.js: iosTick removed — it gave nothing on the owner's phone and would have been a stand-in pretending to be
  haptics. tap() is navigator.vibrate only (Android). canBuzz still true on iOS: the setting chooses switch or button.
- Not yet felt in the installed home-screen app; the owner tested in Safari. If the home-screen app gives no tick,
  say so and revert to the button (no fallback).

## Ticks across the app — branch session/haptics2 (CACHE v204)

Owner, 3 Nov: the complete-set tick works; "go through the whole app and see what makes sense".
- js/ui/haptic.js hb(html): one <button> → <label class="… hap"> with the same attributes and content and a visually
  hidden <input type="checkbox" switch class="vh hapt-in"> LAST inside it (so :first-child rules still match). aria-label,
  aria-pressed, aria-expanded, aria-controls move to the switch (role="button"). A role="switch" aria-checked button
  becomes the native switch, checked as it was (Settings). Disabled or other-role buttons stay buttons. Haptics off in
  Settings → every control is the plain button.
- Used on: complete set; RPE chips; weight/reps steppers; rest −30, pause/resume, +30, +30 more, close; Next exercise /
  Finish workout; delete-set confirm; readiness chips; activity intensity; Start / Begin / Resume workout; Train anyway;
  the week rail's days; Change workout's rows; water (+, each glass, the body card's glass); food + and Add to / Update;
  Settings switches; the confirm sheet's OK; save weigh-in, save steps; how the workout felt.
  Not used on navigation, tabs, sheet openers, links or lists: a tick on every tap stops meaning anything.
- app.js: label.hap joins the click selector; the label's own click is ignored, the switch's dispatches with the
  label's dataset; then switch.checked = defaultChecked. fields.js Enter on .hapt-in clicks it. sheetdrag skips label.hap.
- CSS: every selector naming `button` as a type now reads :is(button,label:where(.hap)) (same specificity; done by a
  scanner over the <style> blocks, 69 rules). :where(label.hap) carries a button's defaults (inline-block, centred,
  border-box, 1px 6px). The RPE chip and food + set their padding, the glass its colour, explicitly.
- Verified by a computed-style comparison (button vs label, every converted control, every state it appears in,
  children included): 0 differences. Tests: "Ticks across the app", "Complete set, with haptics", iPhone test.

## The Coach hub restructured — branch session/coachre (CACHE v205)

Owner, 3 Nov: "the worst part of the app, not easy to understand or navigate"; full restructure approved, plus the
dock glitch and every button that sent you elsewhere (the chat) to do its job.

Where things live now
- Coach tab = the coach only (views/coach.js): mark, goal · program; an ask box (opens the one chat panel; the
  floating Coach button stays beside the dock here too, owner 28 Oct); this week in one strip (workouts done of
  planned with a bar, protein days, streak); "For you": ONE numbered list (stress follow-up, weekly check-in, what
  the coach noticed), count = items, three shown and the rest opened in place; Take the assessment again; small print.
  The gauge, plan tiles and the "Coach Hub / Plan it here" header are gone.
- Training: a program card under today's card (views/train.js programCard: name, how it falls in the week, Plan ›,
  the training block folded inside) opens Training's plan page (V.train="plan", V.tplan program|programs|exercises).
- Food: a "Your plan" card after Add Food (views/food.js foodPlanCard) opens Food's plan page (V.fplan
  plan|targets|foods). Meal screens (pslot, smeal, pimport) are under the Food tab.
- toPlan(area, sub) (handlers/common.js) replaces toCoach: resetNav, the tab's own page, then pushNav into the plan
  page, so back always lands on Training or Food. data-csec/ctsub/cfsub still arrive (chat answers, old links) and
  map to the new places; data-tplan/data-fplan open or switch the plan page parts. A dock tab tap resets V.fplan.
- nav.js loc/apply carry tplan and fplan. render.js view keys: food/plan|pslot|smeal|pimport; coach/hub.
- Page guides (tour.js): Coach rewritten (v 2), Training gets the program card step, Food the plan card step.

The pages
- Program: Edit (where Reorder was) shows each day's ✕ and grip; out of Edit, no ✕. Rest days are thin rows. The
  schedule (By weekday / In rotation) sits under the days as a setting, with the one-time "Train on fixed weekdays?"
  offer for a rotation program right under it. Bottom: Share, Switch program, Workout settings as one list. On the plan page the hero is just the
  name (rename) and the exercise count; the page line says how it falls in the week.
- Day: "Session Routine" → Exercises; the strip's count is a number; Edit for ✕ and grips.
- Programs: the new-program cards' pictures are faint marks clear of the words; My programs' active row switches
  to My program in place.
- Meal plan: Edit for ✕ and grips; "Build it from my targets" (data-pgen) beside Import; Meal names under the list.
- Targets: the coach's suggestion first when it differs (current target beside it, one Use, with Undo), then the
  targets; macros that do not add up say by how much and "Fit carbs to the target" (data-fitmacros, Undo).
- My foods: "Save a meal" and "Add a food", each saying what it is; the empty state on a card of its own.

No more detours
- Build today's meal: a sheet over Food (js/ui/todaymeal.js) builds one meal of real foods for what is left today
  (engine/mealplan.js buildOneMeal: the day plan's plates and solver, capped at 1,100 kcal a sitting), Add to the
  next meal with Undo, Another for a different plate.
- An InBody result: its reading opens in a sheet where it was saved (views/chat.js inbodyReading); Change my goal
  opens Profile → You.
- Findings "Heavy enough for strength?" and "Long rests for endurance" fix the program themselves
  (engine/plancheck.js heavyMains / shortRests), with Undo, instead of opening it.

Dock glitch
- Reproduced: after a tab change under the chat panel, the dock re-centred and the highlight stayed at the old x.
  dock.js settleHl puts it back on the active button on every sync, on any size change in the dock (ResizeObserver),
  on window resize, and when a travel ends; an interrupted travel no longer leaves the "travelling" flag set.

Motion
- A plan page's parts slide in from the side they are on (render.js slideSection, 360 ms; reduced motion: none).
- Coach page cards blur the photograph behind them, so its tablet's words never read through as the page's.

Found by the full suite and fixed
- toPlan used pushNav without importing it: every "go to the plan" (an import used, a template adopted) threw and
  left you on Training. Old "builder"/"splits" routes now render the plan page instead of falling through to home.
- The test rewrites had dropped eight unrelated tests and the liveStart helper (Offline, Arabic type, the
  powerlifter placing, two Food body-needs tests, a Phase 4 test, live tracking's way in); restored from main and
  checked against main's list. Tests that described the old Coach hub now describe the new places.

## Plan pages, round 2 — branch session/plan2 (CACHE v206)

Owner, 3 Nov, after the restructure (PR #106).
- The training block card moved from Training's program card to My program (under the name). The card on
  Training is the way in only.
- Exercises are part of Programs: Training's plan page has two tabs, "My program" and "Programs & exercises"
  (programs, templates, then the library, favourites and bodyweight work under an "Exercises" heading, #pex).
  An old route to tplan "exercises" lands on Programs, scrolled to the library.
- Swipe between plan tabs, on Training and Food, the workout's way (js/ui/exswipe.js, now for any pane marked
  data-pswipe): the pane follows the finger and travels the whole width (no fade: its cards are frosted). A drag
  that starts on something that scrolls sideways (templates, pills) or on a grip is not a swipe. Arabic is
  mirrored. render.js slideSection stays out of a swiped change (V.pswiped).
- Page push/back within a tab (render.js pageMove, nav.js navDepth): the old page stays as a still copy
  (.pghost, inert, out of the tab order) and fades out early while the new one slides over it, 600 ms; back
  plays it the other way. Tab changes keep their own entrance; reduced motion has neither.
- Schedule redesigned as one card (views/train.js schedCard): a segmented choice with icons, then a picture of
  the week it makes — by weekday, the seven weekdays with each day's number on its weekday (two numbers = two
  sessions); in rotation, the days in order then "Again" — and one line on two sessions a day. The one-time
  weekdays offer follows it.
- Fixed: weekday names mixed short and long ("Mon, Wednesday, Saturday") — .map(wdName) passed the index as the
  "long" flag. schedLine now names them in full; the weekdays offer short.
- "Build today's meal" removed (owner: no real value): the button, js/ui/todaymeal.js, its sheet, handlers,
  CSS and engine/mealplan.js buildOneMeal. mealPrefs went back to handlers/coach.js.
- Stress follow-up (owner: "What if I am still stressed?"): the card now has "Still stressed" beside "It's
  better now". Still stressed keeps the week light, takes the card out of For you, and leaves one line under
  the list with the date the coach asks again and "Better now?" (profile.stressOk). The follow-up date still
  brings the question back.
- The guide rewritten (v 3; owner: unclear, didn't say what buttons do): Training opens with "How Bunyan
  works" (a centred step, nothing lit), then each thing and what a tap on it does, including the floating
  Coach button; Food and Coach rewritten the same way; new guides for Training's plan page (tabs and swipe,
  name, block, days, Edit, schedule) and Food's (its three tabs and swipe). Everyone sees the new version once.
- Found by the full suite: the old page's copy kept the tapped button's press look (.tapd) while it slid out;
  the copy is now cleaned of it. Tests that reached the block on Training home, or the Exercises tab, now go to
  My program and Programs & exercises (the test helper maps "exercises" there).

## Food's plan pages, round 3 — branch session/food3 (CACHE v207)

Owner, 3 Nov: the app is glitching; the nutrition plan pages are inconsistent, unorganised, "look like a PDF",
tabs that do not make sense; the swipe's tab highlight lags the page.
- Glitch: Meal names was drawn with the old .bsched classes, whose styles the schedule card replaced in
  round 2, so it showed as bare white boxes. It is now a settings row with the soft segment.
- Two tabs, Meal plan and Targets. My foods is a library you log from, not a plan: a page of its own, one step
  in (V.fplan "foods", pushNav), from the meal plan's settings list. Old routes to fplan foods land there.
- Meal plan: one summary card (calories and protein planned against the target, bars, and a verdict: on
  target / n kcal left / n over); the meals with Edit; "Fill the plan" as two tiles (Build from targets,
  Import); one settings list (Meal names, My foods, Share). The two big cards and the loose link are gone.
- Targets: one card says the target (kcal, the split bar, grams and shares of each macro, water and steps,
  where maintenance comes from, a macro mismatch with Fit carbs); Edit opens it as fields with Save and
  Cancel (V.tgedit). The coach's suggestion is a one-line offer with Use, only when it differs. "Is it
  working?" stays; the eating history folds under one row.
- My foods: two tiles to add; lists only when they hold something; ✕ behind Edit as on every other list; the
  duplicate "Add your own food" button gone.
- Swipe: the tabs' highlight follows the finger while the page is dragged (exswipe segFollow, .seg.drag) and
  carries on to the landing tab in one movement with the page (--segdur), or springs back with it.
- Figures and their units stay one left-to-right run in Arabic (they read "2,500 / 0").
- Found by the full suite: the new cards (plan summary, target card, tiles, offer, fold) and the program,
  plan and schedule cards were not in the frosted-card lists, so they were flat beside every other card. Added.

## One grammar for the plan and coach pages — branch session/tidy (CACHE v208)

Owner, 3 Nov: things that belong together, together; easy for someone not technical; "a platform streamlined
and robust, not a PDF, and random sentences everywhere".
- The grammar every planning page now follows: a card for what the page is about; the list it holds (Edit for
  ✕); tiles for the ways to start something new; one settings list (rows with a name, one line and a chevron)
  for everything else. No loose sentences between them.
- Coach: "For you" is always a section; with nothing to decide it holds one card ("You're on track"). What
  trailed under it as lines — a week kept light, advice set aside, the small print — and the assessment are
  one list, "Your coach" (views/coach.js coachList): each row says what it is and has its button. The small
  print is a sheet, How the coach works (coachinfo).
- Meal plan: with nothing planned, "Make your meal plan" comes first with its two ways; once planned, the
  summary card shows and starting again moves into the settings list (so it is not tapped by accident).
- Plain words: Targets → Daily goals; "Fit carbs to the target" → "Fix it for me"; "Maintenance by formula…" →
  "Worked out from your age, height, weight and activity…"; Build/Import → "Make it from my goals" / "Copy in a
  plan"; programs: "Build a program" / "Copy in a program".
- Training's My program ends in the same settings list (Switch program, Workout settings, Share) instead of
  three lines of text; Programs & exercises opens with two tiles instead of two large cards.

## Copy in reads a shared plan — branch session/sharein (CACHE v209)

Owner, 3 Nov: "Copy in a plan should also work … when some other Bunyan user has shared his split with me,
instead of me going to settings."
- Food's Copy in a plan and Training's Copy in a program both recognise a Bunyan plan code (BNY0/BNY1) in
  what is pasted, words around it included, and open the Add a shared plan sheet with what it holds (meal plan
  and/or program, each added on its own tap). Anything else is read as before. readPlan/isShared moved to
  handlers/common.js; Settings' own Add a shared plan still works.
- Both screens are titled as their buttons (Copy in a plan / Copy in a program) and say a shared message works
  there; the buttons' lines say so too.

## Copy in and Share side by side on My program — branch session/sharepair (CACHE v210)

Owner, 3 Nov: "Can it be the same for share my program?" My program's settings list now ends with Copy in a
program (PDF, text, or a program another Bunyan user shared) directly above Share my program, as the meal
plan's does with Copy in a plan and Share my meal plan. "Share this program" is "Share my program"
everywhere (the share sheet's title too); the coach's answer on sharing names the new places instead of
Profile > Add a shared plan.

## Motion sweep: no jumps, no flashes, a real carousel; no duplicate buttons — branch session/sweep (CACHE v211)

Owner, 3 Nov: "bugs in motion when I swipe between pages, or flashes … give the impression that the app is
buggy"; duplicate buttons for the same job. Each interaction was filmed frame by frame (CDP screencast) and
scanned for frames that jump, flash or stall; the causes found and fixed:
- Mid-swipe the whole background photo jumped and zoomed: a tab sliding sideways stuck out past the screen
  and the phone widened the page to fit, rescaling everything fixed to the screen. html,body{overflow-x:clip}
  for good (clip, not hidden: no scroll container, sticky and scrolling untouched).
- Fades switched off the frosted cards' blur (a fading parent is a backdrop root), so cards popped between
  frosted and plain: the old page faded under a push, a tapped tab faded in. Now nothing that holds cards
  fades: old and new travel together edge to edge, transform only (motion.js stillCopy/slidePair) — a page
  push, back, and a tab tap alike.
- A swipe was sequential (old out, then new in) with empty ground under the finger: now the next tab is
  drawn when the drag picks a direction (app.js peek) and follows the finger beside the dragged one; on
  release both carry on together from where the finger left them, and the tab highlight with them; a nudge
  springs both back.
- The background photograph swapped at once when a page's ground changed: it now decodes, then crossfades.
- Duplicates removed: the bell on Training's header (the dock's Coach tab opens the same page and carries
  the same dot), the Coach page's "Ask your coach anything" box (the floating Coach button opens the same
  chat; the ready questions stay), and My program's Switch program row (the Programs & exercises tab above).

## Food: one summary, one slim card — branch session/foodtop (CACHE v212)

Owner, 3 Nov: the summary card and the body figure showed the same numbers twice; keep one, or a mix that
saves space for what is useful. The summary card stays (calories ring, protein/carbs/fat against the goals,
kcal left). The figure with its four rings is gone; what it said that the summary does not is one slim card
right under the summary (js/ui/bodyneeds.js): what is behind for the time of day, how much to go, and three
foods that bring it in one tap (a glass, for water). Nothing behind: no card. Coach noticed stays.

## Your meal plan: a review built to be changed — branch session/foodtop (CACHE v213)

Owner, 3 Nov: the plan review read like a PDF; it should be easy to amend, with alternatives of similar
nutrition or preference, well structured. views/food.js planReview (a built plan and one copied in alike):
- One summary card: meals and foods, a verdict against the goal, calories and protein bars, Another version
  (a built plan) and a badge with how many of its foods are ones they eat. The explanatory paragraphs went.
- Each meal a card: its name (rename in place), calories and protein, ✕; each food one row (name, amount,
  protein, calories) and one tap; "Your usual: n days in the last 4 weeks" as a badge; lines that matched
  nothing with Find; + Add food.
- A food's sheet (vPlanFood): its numbers; Change amount; Remove (Undo); Swap for something similar —
  engine/mealplan.js similarFoods: every food the diet and exclusions allow, sized to the same calories (a
  whole or half serving when one fits, else 5 g steps), ranked by how close protein, carbs and fat are as
  shares of those calories, the same kind of food first, impractical amounts left out; one tap swaps it in
  its place, with Undo.
- Use this plan sits in reach above the dock.

## My program: icons by the name, settings gear, block at the foot — branch session/progicons (CACHE v214)

Owner, 3 Nov: the block card should sit at the bottom; Switch program, Share and Workout settings should be
icons; remove "Copy in a program" (Programs & exercises already has it). views/train.js builderBody:
- The program name row carries two round icon buttons: switch (opens Programs & exercises) and share (shown
  once a day has exercises). The list of buttons under the plan (.plset) is gone, Copy in with it.
- Workout settings is a gear (glyphs.js `gear`) at the top right of the Training plan header (.dhead-a,
  margin-inline-start:auto, so it sits top left in Arabic).
- The training block card and its phase note are the last things on My program; the note now says "the reps
  above". Guide: 8 steps, with Switch and share and Workout settings. Tests: the My program test asserts all
  of it.

## Fix round: plan review, sheets, swipe, Food plan icons — branch session/fixround (CACHE v215)

Owner, 3 Nov (screenshots): "Use this plan" floats mid-screen; taps on the plan glitch and flash; the
swipe still catches; Food's plan actions should be icons as on Training; the icons touch; water is stuck
to the card above.
- Use this plan (.prcta) is no longer sticky: it closes the review, in the page. Its glass over the meals
  scrolling through it read as a glitch.
- Every sheet now slides down when put away (render.js sheetLeave): a still copy of it beside #sheet, so
  nothing reads it as open, gone after the slide. A sheet the finger already flung away is not slid again
  (sheetdrag.js marks it). Closing used to cut it out in one frame — the flash after a swap or remove.
- Swipe between plan tabs (exswipe.js): the tabs next door are drawn ahead, while idle after each paint,
  instead of as the finger starts to move (that was laying out the whole page mid-gesture); on release the
  tab under the finger and its neighbour travel together and the real tab is drawn only once they land,
  where the neighbour stands, so nothing renders during the motion. Filmed: no flash, no jump.
- Icons by a name no longer touch: .icobtn carries a -10px end margin for header use; .bname-a resets it.
- Food's plan page: the settings list is gone. Icons by "Your meal plan" (bowl: My foods; once there is a
  plan, spark: new from goals, arrow down: copy in, arrow up: share) and a gear at the top right for Meal
  names (settings.js set_meals). Guide updated (fplan, v5). New glyph `download`.
- Food: the plan card keeps a gap above the water card.

## Fix round 2 — branch session/fixround2 (CACHE v216)

Owner, 4 Nov (screenshots):
- How do you feel today?: on a phone every choice is a label round its button (haptic.js hb), an inline
  block, so the word sat at the top of the pill. .ready-c and .sc-rpe-c choices are flex-centred. Test runs
  with haptics on (the suite's default has them off, which is why no test saw it).
- Plan swipe: a plan tab now travels the screen's width (it travelled its own, and the gutter beside it
  left a strip of the old tab at the edge until the slide ended). Scrolled down a tab, the next one comes
  in from its own top at the top of the screen, and on landing the page is moved to it in the same frame;
  easing back up to the tabs after landing was the jump. The tab's word turns as the highlight arrives.
- Food's plan page: My foods and Make a new plan from my goals moved into the gear (set_meals); by the
  name only Copy in and Share; no row at all before there is a plan. Guide v6.

## Plan swipe lands without a jump — branch session/swipejump (CACHE v217)

Owner, 4 Nov: the swipe is good now, but Programs & exercises still jumps up at the start. Measured: the
tab coming in stood 12 px lower than the real one then landed. Programs' first card (.ptiles) has a 12 px
top margin; in the page it merges with the 16 px gap under the tabs, drawn on its own (the swipe's still
copy is a fixed box) it did not. exswipe.js peekFollow now zeroes that margin in the copy and places it
where the page will (max(gap, new margin) − max(gap, current margin)); landing aligns on the copy's own
position. The Plan swipe test compares the first card, scrolled and unscrolled, both pages, each way; it
fails on the previous build (12 vs 24) and passes now.
- Same day: a tap on a plan tab's word (or the switch icon, anything on the page naming a tab) now runs the
  swipe's own slide (exswipe.js slideTab, from shell.js tplan/fplan): the next tab drawn beside, both
  travel the screen's width, the real tab drawn where it landed. Tapping had kept the old render-then-slide
  path with its leftover strip and offset (owner: "the same old issue if I tap the word"). CACHE v218.

## Copy in a plan is a sheet — branch session/importsheet (CACHE v219)

Owner, 4 Nov: the Copy in a plan page should be a pop-up from the icon. The arrow icon (and the empty
plan's tile) open sheet "pimport" (views/food.js vImportSheet): the paste box, Open a file, Read the plan,
the PDF's progress line. Once read (handlers/common.js toReview) the sheet goes and the plan opens one
step in as "Check the plan" (vImport, no paste box), Back returns to the meal plan, and the pasted text is
kept for the next time the sheet opens. Nothing found: the sheet stays with a toast. A Bunyan share
pasted there opens its own sheet as before. Training's Copy in a program is still a page.

## Copy in a program is a sheet too — branch session/tsheet (CACHE v220)

Owner, 4 Nov: as on Food, the Copy in a program tile leaves Programs & exercises; an icon beside Share on
My program (swap · copy in · share) opens sheet "timport" (views/timport.js vTImportSheet): paste box,
Open a file, Read the program, the PDF's progress line, and what could not be read, said in the sheet.
Read (common.js readTraining), the sheet goes and the draft opens one step in as "Check the program".
Start over, and the icon from the draft, go back to My program first and open the sheet once Back has
landed (handlers/train.js copyInSheet: Back goes through history). Programs keeps Build a program, full
width. Also: the My programs row read "3 training daysIn rotation" (its dot had no size outside a flex
row); a middle dot as text now. Guide v6.
Rename question (owner): renaming only changes the program's name (actions.js renamesplit); a probe that
renames, reloads and lists finds one program. Asked the owner for the steps that showed a second one.

## Opening a page: no strip of the old one, pictures ready — branch session/libpage (CACHE v221)

Owner, 4 Nov: opening the Exercise Library has "the same old swiping issue" and its pictures flash.
render.js pageMove: the new page and the old one's copy each travel the screen's width plus 40 px
(they went 100% of #app, and in the slide's slow end the old page's last cards showed at the edge);
and the slide waits, 250 ms at most, for the pictures on the new page's first screen, asked for eagerly
and decoded: they are loading="lazy", and a lazy picture on a page still off the screen is not fetched
until it comes in, so each appeared after the page had. The tab swipe's copy of the next tab asks for
its pictures eagerly too. Filmed: no blank pictures, ground between the pages. Test fails on the
previous build and passes now.
- My foods (owner, 4 Nov): the two tiles are "Build your own meal" (foods you eat together, logged in one
  tap) and "Create a food" (type it in from its nutrition label), in place of Save a meal and Add a food.
  CACHE v222.

## My foods and the meal plan, together — branch session/mfnames (CACHE v223)

Owner, 4 Nov: My foods and Make a new plan from my goals "have common functions"; owner chose: My foods
a tab, the new plan a button, the gear for settings only, and the two wired together.
- Nutrition plan has three tabs: Meal plan · My foods · Daily goals (FPLAN, app.js PTABS). My foods is no
  longer a page one step in; swipe and tab taps go through all three (a tap two tabs away brings in the
  tab tapped: exswipe.js peekFollow takes the step).
- The gear holds Meal names only. "Rebuild from my goals" is a button on the plan's summary card; it
  opens the review as before.
- The plan builder (engine/mealplan.js) now draws on the meals built in My foods (nutrition.js
  ownFood().saved, savedPlates: every food with its amount; a meal with a quick add in it cannot be
  resized honestly and is left out). After the meals eaten most days and before the app's own, sized to
  the meal's calories within the same 20% as the usual ones, each once a day, Another version starts the
  list elsewhere. The review says "Your meal: {name}".
- A built meal's own page has "Put in my meal plan": a sheet of the plan's meals, each with what it holds;
  the one chosen takes its foods, with Undo.
- Names: "Your meals" over the built meals, "Your own meal" on a meal's page.
Tests: the meal plan, swipe and tap tests for three tabs; a built meal in a rebuilt plan and Put in my
meal plan with Undo.
- Suite: the container restarted twice mid-run; 244 passed before it, the remaining 83 were run on their
  own (82 passed; Plan tabs expected Targets one swipe from Meal plan, now My foods; Press found the
  helper's tab tap had not landed yet, since a tab tap now draws the tab when its slide ends). The
  coach() helper waits for the tab to land; the 17 tests that switch tabs through it pass again.

## The plan's verdict says it is the plan's — branch session/ontarget (CACHE v224)

Owner, 4 Nov: "On target based on what? I didn't enter anything for that day." It compared the meal
plan's total with the goal, not what was eaten, and read as a judgement of the day. Now: label
"Plan vs. goal"; "The plan matches your goal." / "The plan is {n} kcal under (over) your goal." on its
own line under the label, on the plan page and on the plan under review.
- Owner, 4 Nov: the plan cards go last — Food's "Your plan" under Water, Training's program card under
  Log cardio or a sport — the day first, the way into planning after it. The guides follow the page
  order. CACHE v225.

## Daily goals folded into the meal plan; looking back is Progress's — branch session/goalsmerge (CACHE v226)

Owner, 4 Nov: the plan-vs-goal card and the Daily goals card "could be combined, and the daily goals
page could be removed", with How you have been eating in Progress.
- Nutrition plan has two tabs, Meal plan · My foods. The Meal plan opens on the goal's card (views/food.js
  goalCard: the coach's suggestion when it differs, the goal with Edit in place, macros, water and steps,
  where maintenance comes from) and inside it "This plan": the verdict, the two bars, Rebuild from my
  goals. Nothing planned: the card, then Make your meal plan. An old way to Daily goals (V.fplan
  "targets") lands on the meal plan.
- Progress → Overview ends with How you have been eating (vNutrition over Progress's own range, its first
  heading the section's name); Progress → Body has Is it working? under the weight.
- Tests: the helper sends "targets" to the meal plan; the plan card is clicked, not tapped (last on its
  page, a toast or the dock can be over it on a short page); goal tests check Progress for the history;
  the tab tests for two tabs.
- Owner, 4 Nov: the New meal dialog "lags while opening and while disappearing". A dialog with a field
  now opens where the keyboard leaves it (it was placed by the space left, so it opened mid-screen and
  slid up as the keyboard rose, and back down as it went); put away, a dialog fades and shrinks a little
  in 170 ms instead of the sheet's slide down. Build a program is the accent's glass with the standing
  figure drawn at its edge. CACHE v227.

## The dock's tabs swipe — branch session/mainswipe (CACHE v228)

Owner, 4 Nov: "the same swipe structure between Train, Food, Coach and Progress, to function really
well". On a main tab's own page (app.js atRoot: Training's day page, Food's day, the Coach page,
Progress; no sheet, panel, workout or run) #app is marked data-tswipe and swipes as a whole, through the
same machinery as the plan tabs (exswipe.js kind "tab"): the next tab's page drawn ahead while idle
(app.js peek renders it as the dock's tap would leave it, then puts the state back), both pages travel
the screen's width, and the real tab is drawn only when they land (go = the dock's tap, without the
page entrance). The day's card and Training's week keep their own swipes; side-scrolling rows keep
theirs; one step in, the plan page's tabs swipe instead. On the page as a whole the listener is passive
and the page is touch-action: pan-y, so no scroll waits for script. Arabic runs the other way. Filmed:
no flash, no jump; the next page lands where it was drawn. Test: the four tabs both ways, the last
resisting, the day's card, and no tab swipe one step in.

## Create, by My programs — branch session/createbtn (CACHE v229)

Owner, 4 Nov (a mock): Build a program "could be very simple, just Create". The card is gone; My programs
has a line under it ("Your training routines, all in one place.") and a Create button beside it.
The Programs tab got shorter with it, and a swipe from far down My program put the tab coming in higher
than the page could scroll to: exswipe.js now places it where the page will come to rest (the tab's
height measured in its copy), and lands by the first thing on the tab, not the pane's edge.
- Owner, 4 Nov: the note under the goal ("Matches the coach's suggestion. Worked out from your age…")
  "shouldn't appear all the time". It has Got it (views/food.js srcNote): put away per profile under a
  key of what it says (the suggestion matching or not, maintenance by formula or measured, the build-on-
  your-log offer), so it comes back only when that changes; only the note leaves the page. CACHE v230.

## "How do you feel today?" goes without a bounce — branch session/readyskip (CACHE v231)

Owner, 4 Nov: Skip scrolled down "bounces up in an odd way"; scrolled up, "a big noticed bounce when the
survey disappears". Two causes, measured frame by frame. The question was not a keyed card, so the
patch dropped it in one frame. And at the end of the page, the page lost its height at once, so the
browser pulled everything down by 88px while the cards glided back.
- The question is now a keyed card ("ready"). When it is answered or skipped, it folds in the page's
  flow (motion.js FOLDK/foldAway): it is put back where it was, fades, and closes up with the grid
  gap, so the cards below follow its edge. A ghost floating over the rising set list read as two
  things stacked on each other. The low-day note is keyed too and arrives as the workout cards do.
- The workout's page keeps its place (motion.js holdScroll). After a same-screen render it keeps the
  room the page had below the view as an empty block after #app, and shrinks that block only as the
  person scrolls up. A new screen or exercise drops it (clearHold). This holds with reduced motion too.

## A change of mind mid-swipe stays put — branch session/swipecancel (CACHE v232)

Owner, 4 Nov: "when I hold my finger to swipe left then change my mind half distance, the app glitch and
restart". A drag that came back past where it started was read as a new swipe the other way. Let go
past a third of the width (or with a flick), it went to the tab before. From Food that is Training,
which looked like the app starting again. exswipe.js now keeps the direction a drag set out in
(st.dir). Brought back past its start, the pane rests at zero with its peek on its own side, and when
let go it springs back. The test reproduces Food → Training on the old code.

## One page for the meal plan; My foods behind a star — branch session/myfoods (CACHE v233)

Owner, 4 Nov: remove the My foods page as a tab and make your own foods reachable from an icon beside the
settings gear. "Build your own meal" goes, and its job moves to "Add a meal". Create a food is offered
where food is added. The owner chose: Create a meal makes a meal in the plan and opens it to be filled.
- Nutrition plan has no tabs now. The star (new glyph "star") beside the gear opens My foods: the foods
  you created and the meals you saved, to change, remove or log in one tap. It is a page one step in;
  back returns to the plan. Its header has Create a food.
- "Add a meal" is "Create a meal". It is named, then opens straight into the new meal to add its foods
  (ACT.addslot opens V.pslot).
- Build your own meal is gone. Saved meals are still made from Quick Add ("save as a meal"), still
  listed under the star and in Add Food → Meals, and an empty one can still be filled from its own
  screen.
- Add Food's search home has Create a food under Quick Add, opening the label form. The Custom tab
  keeps it too.
- render: My foods is its own view ("myfoods"), so it arrives as a page. The plan page has no section
  slide for Food. PTABS fplan is the plan alone. The guide's two-tabs step is replaced by the star.
- Tests that swiped Food's tabs now swipe Training's, the only plan page with tabs.

## Back without a second slide — branch session/backmove (CACHE v234)

Owner, 4 Nov: the back arrow or a swipe back from My foods made the Nutrition plan "flash, or start a
weird motion from left to right before it stabilises", and the same happened on other backs. Two
causes:
- The swipe. The phone's back swipe slides the page before in natively, then fires popstate, and the
  app ran its own slide again on top. nav.js now marks a popstate that its own controls did not ask
  for (V.osBack). render.js puts that page in place with no copy, no slide and no entrance.
- The arrow. slidePair asked for the new page's animation and cleared its starting transform in the
  same moment. WebKit can draw a frame before an animation starts, so the new page showed in place for
  that frame, then jumped out to slide in. The new page now holds its start in its own style, and the
  animation holds its end (fill forwards) until it is let go. Chromium never showed the flash; the
  hold makes it impossible in WebKit too.

## Pictures that do not flash as a page opens or a swipe lands — branch session/imgflash (CACHE v235)

Owner, 4 Nov: the templates' pictures on Programs & exercises "flash when I open the page or swipe right or
left". They are small (16–47 KB) and precached, so the cause was not the download:
- They were loading="lazy". A lazy picture drawn afresh is not even requested until the phone has seen it
  on screen, so every redraw showed it blank first. Templates are eager now (train.js splitCover, with
  width and height).
- When a swipe landed, the tab that came in was removed in the same frame as the real one was drawn, so
  the real one's freshly made pictures were blank until decoded. The incoming tab now stays above
  (z-index 5) until the real one's on-screen pictures are decoded, at most 200 ms (exswipe.js
  seenImgs). The prebuilt neighbours decode their pictures ahead.

## A workout logged afterwards — same branch (CACHE v236)

Owner, 4 Nov: "Sometimes I train but forget to use the app, so I need the option to log training from past
days." On Training, a past day with nothing logged now has "Log a workout for this day". It opens a sheet
(pastlog) with the program's training days, and the chosen one opens the usual workout screen for that
date: startDay(dayId, past) sets S.active.date and past.
- The past workout has no clock (the header shows the date), no rest timer, no warm-up and no
  how-do-you-feel question. Lifts carried from a missed day are not added.
- On finish no time is kept (activeMs 0, mins, secs and wallMins null), since none was measured. The
  averages already count timed sessions only. The complete sheet shows Sets in place of Duration, and
  history is re-sorted so the session sits on its date.
- A workout already in progress has to be finished or saved first.

## Launch that never draws; coach card spacing; log the missed day — branch session/pastlog2 (CACHE v237)

Owner, 5 Nov:
- "Sometimes when I open the app I see" only the background, "then I will have to close and open". The
  app always paints once at boot, so a blank page means its code failed before that. The likely cause is
  an update landing mid-launch on a weak signal, so the page and its modules come from two releases.
  An inline watchdog (index.html, before app.js) handles it. If a script error or unhandled rejection
  happens before the first paint, or nothing is drawn after 12 s, it drops the cached bunyan-v* releases
  when online and reloads, once per session. It keeps the error in localStorage bunyan:booterr for
  tracing. Missing images are ignored.
- The coach card's Move it to today and Let it go touched: .reco-a gap is var(--s2).
- "I trained it but forgot to log it": the missed-day card has "I trained it: log it", which opens that
  day's workout for its date (startDay past). Once logged, the day counts as done and the card goes. The
  past-workout sheet lists the day the plan had there first, marked Planned.

## The program rows flashing as Programs opens — branch session/rowflash (CACHE v238)

Owner, 5 Nov: the My programs rows "flashing when I open the page". The cause was v235's hold. The tab that
slid in stayed over the real one (z-index 5) until the real one's pictures were decoded. It is frosted,
so its rows blurred the real rows through them, and then they snapped clear. Templates hid it (opaque
pictures); the see-through program rows showed it. The real tab now waits hidden (visibility) under
the incoming one and the two swap in one frame. The pictures-on-a-swipe test also checks that the two
are never both on show; that check fails on v237.

## Progress, second redesign — branch session/progress2 (CACHE v239)

Owner, 5 Nov: "start working on them all" (the 21-point Progress review).
- Correctness:
  - Consistency is weeks kept against the plan's training days (figures.js weekRunIn), not days in a row.
  - The scale's rate is one figure everywhere: the trend's regression per week (body.js); until there is one, the change since the weigh-in a week or more before, said the same way on Overview and Body.
  - Every range-bound card names its range; this week's and all-time cards say so.
  - Volume in kilograms is gone (it mostly counted sessions); hard sets a week took its place.
  - Estimated maxes show to the half unit and are called estimates.
  - A lift that moves the body and was never loaded in the range is scored by its reps (repsOnlyIn / repsSeriesIn).
  - Cardio has a place: minutes a week, distance, best running pace over a km (cardioIn).
  - The trend's advice has Apply (±150 kcal, the middle of the book's 100–200; ±200 for a gain trend going the wrong way; ±100 when holding). It changes carbohydrate, as the weekly check-in does, with Undo.
- Structure: four views, Overview, Strength, Body and Habits, swipeable like the plan pages; at the first or last view the swipe carries on to the dock's tab.
  - Overview: Is it working (verdict chip, rate against the goal's band, smoothed trend with the weigh-ins as dots, Apply); This week (a dot a day, weeks kept); Highlights for the range; Milestones; the month's recap; recent workouts.
  - Strength: one list of lifts (figure, shape, change, PR badge), each opening its own sheet (chart, records, sessions); the muscles merged into one card (map, this week against the target, the range's weekly average); the powerlifting comparison only with all three judged lifts trained, at the bottom.
  - Body: the smoothed trend chart with weigh-ins as dots and a legend; Apply under Is it working; photos can be compared (two chosen, one over the other with a slider, each with the weight nearest its date).
  - Habits: eating (moved from Overview), steps against the goal, cardio.
- Charts: a press held still reads a chart (js/ui/scrub.js) with a bubble and a tick per point, and a tap marks one point. A swipe across a chart is still a swipe. A new range draws its line on again (keyed by range), and figures count to their value (data-count-dp for decimals).
- Drawings: milestones as eight-pointed stars (khatam), the newest shining once (prefs.msSeen); the month's card with the star; the recap sheet saved as a 1080×1350 picture in the app's colours and type (shared where the phone can share a file, else downloaded).
- The smoothed line is an exponentially weighted average, a tenth of the way to each weigh-in per day (as the Hacker's Diet draws it). It is for the chart only: the rate against the goal stays the regression. No prescription formula changed.

## Workout page, streamlined — branch session/workout2 (CACHE v240)

Owner's review, 6 Nov. What changed, and why:

- **Ticking chips centre their words** (`label.hap` is inline-flex, centred). Intensity's
  Easy/Moderate/Hard/All-out sat 14 px high on the iPhone, where the labels wrap the buttons.
- **The dose is chips under the name**: target reps, reps in reserve, tempo. The set line
  no longer repeats the reps. Reserve and tempo open a short "What it means" sheet
  (`openSheet("explain",{k})`). Tempo is kept as one left-to-right run (`dir="ltr"`), or
  Arabic showed 4-2-1-1 as 1-1-2-4. The same applies in the sheet's text.
- **Draft reps start inside today's range.** Last time's 8 from an old range no longer opens
  a 12–20 day (`syncDraft` clamps when the plan has lo/hi and is not timed). Within a
  workout, the next set still copies the set just done: that is what was lifted.
- **"Last time" sits beside "Recommended"** in the hint.
- **How you feel is asked first**, above the set card. It used to sit under the log button,
  in the middle of logging.
- **`.wkdock`**: the rest band and the log button share one sticky block at the thumb.
- **Header progress is one segment per exercise**, filling as its sets are done, the one on
  show marked.
- **A record set gets a gold eight-pointed star** in its toast (`toast(msg,null,null,"rec")`,
  `STAR8` in view.js). The finish screen's record card carries the same star. The `mane`
  drawing sits behind the tick: the one drawing that screen gets.
- Not done: preloading the next exercise's image. The workout screen shows no photo, so
  there is nothing to preload. The set-row ✕ already asks before deleting (`V.askDel`), so
  the review overstated that risk.

Tests: four new workout tests. Each fails on the old code and passes now.
- **Fold motion in a grid** (motion.js foldAway): a grid row cannot shrink below zero, so
  the folding card's negative margin never closed the gap, and the card below snapped
  12 px when the ghost went. In a grid, the next card now takes the negative margin.
  "Feel today" now measures the glide (no late step over 8 px).
- Tests updated for the new layout: the swipe test aims at the set line (the number boxes
  never start a swipe), and the bodyweight record test looks for the star toast.

## Fix round, 9 Nov — branch session/fixes3 (CACHE v241)

- **A missed day that fits nowhere** (owner: "Let it go should be Skip, option to log it, or to adjust
  the whole week or a training day to fix the issue and the volume"):
  - `rebalanceWeek` returns `adjust` when nothing fits, or some muscles are left over:
    - `adjust.move`: the free day ahead whose neighbours train those muscles least, naming them;
    - `adjust.fold`: the key lifts onto the days left anyway, time limit set aside, with each day's
      extra minutes.
  - The card offers Adjust the week (main), I trained it: log it, Skip. "Let it go" is now Skip
    everywhere.
  - The `missadj` sheet shows each choice with the rule it bends; the choice goes through
    `missApply(kind,true)`, with Undo.
- **Intensity words**: an explicit `.act-int label.hap` centring rule as well as the zero-weight
  default. The owner's screenshot most likely predates v240, which already centred them (test
  -14 px → 0).
- **My programs flashing on iPhone**: no flash in Chromium. Recorded tap, swipe and open frame by
  frame; nothing jumps. The rows are frosted glass inside a page that slides, and Safari redraws a
  backdrop blur when a transformed layer comes to rest. The templates beside them, opaque, never
  flashed. The program rows are now solid (`--glass-solid`), with no backdrop blur. To confirm on
  the phone.

## Restarts nobody asked for, noted — branch session/actlog (CACHE v242)

Owner, 9 Nov: "When I logged Football session today, the app showed a white page, then reloaded."

- **Not reproduced in Chromium.** Tried every path, with and without phone haptics and with animations
  on: log only, Save and exit, and Finish workout through the finish screen. No page error, no empty
  #app, and no redraw loop (4 mutations in 2 s).
- **Likely cause:** a white page and a reload is Safari's recovery when the page's WebContent process
  dies, usually from memory. The boot watchdog would have left the app's dark background and a
  `bunyan:booterr`.
- **What was added:** js/ui/crashnote.js.
  - `dispatchTap` leaves a trace (`bunyan:last`, the first data key) before each tap.
  - pagehide and visibility-hidden wipe it.
  - At launch (`bootCheck`, first thing in app.js), a leftover trace is kept in `bunyan:crash` (last
    three), with any script error from the 30 s before (`bunyan:lasterr`).
  - Shown under Settings › About as "Unexpected restarts", only when there is one.
- **Test:** crashes the renderer (CDP Page.crash) after Log activity and relaunches. The note names
  `logact` and About shows it. A reload notes nothing.
- **Next:** when the owner sees it again, read About and fix what it names.

## Profile and settings, streamlined — branch session/profile2 (CACHE v243)

Owner, 9 Nov: "do the same as the workout page with the profile and settings page, and execute".

- **One door to You.** The top card opens it: name, goal · program, and age · height. The duplicate You
  row is gone.
- **Weeks kept** replaces Streak. Streak counted days in a row, nearly always 0 on a 3-day plan.
  Weeks kept is `weekRun().weeks`, as Progress counts it. Workouts and weeks count up.
- **The default name.** "Me" shows as أنا in Arabic, and the card offers Add your name (renames the
  profile).
- **Groups:**
  - Settings: Training, Nutrition, Smart coach, App.
  - People.
  - Your data: Backup, Chat history.
  - Help: Guide, About.
- **Version.** js/version.js holds the version, shown at the foot of Profile and in About.
  tests/architecture.mjs keeps it equal to sw.js's CACHE: bump both together.
- **Training sheet:**
  - The row under Progression is "Weight increases".
  - RPE, countdown warning and keep-awake each get a line.
  - Footnote figures isolated (`figs`) so Arabic keeps "و2 كجم" in order.
- **You sheet.** Save and See my targets sit in a sticky `.sfoot`. `max-width:none` is needed: a sheet
  rule caps children at 100%.
- **App sheet.** The Home Screen icon note is folded (`details.sg-more`). Test haptics has a Try pill.
- **Arabic.** "Last set only" is آخر مجموعة, so it fits its button.
- **Kept as is.** Nutrition row units (kcal, g) stay untranslated, as everywhere else in the app.

## More than one goal, and the parts of a muscle — branch session/goals2 (CACHE v244)

Owner, 9 Nov: "Can I combine between these goals … based on knowledge base and still be able to
create a customized program, same for the focused muscle … the three shoulder muscles".

- **Goals** (js/data/goals.js): one main goal plus up to two more (`profile.goals2`, from
  `EXTRA_OK`: gain, strength, athletic, endurance, mobility).
  - The main goal sets the food. Calories go one way, so lose, recomp and maintain are main goals
    only.
  - `proteinOf` is the highest g/kg of the goals (body.js `proteinFor`). retarget.js is left alone:
    it reproduces old formula versions.
- **Training** follows the textbook's undulating periodisation (js/knowledge/phases.js: vary day
  to day "to improve all three adaptations together").
  - `dayGoals(p,n)`: the main goal on alternate days, the others between; one day each when there
    are few days.
  - `shapePlan` doses each training day by its goal's TRAIN and adaptation row, and adds that
    goal's extra (plyo, cond, mob). It stores `d.goal`, shown as a tag on the program's day rows.
  - The skeleton is built to hypertrophy volume when any goal is size.
  - The plan tag lists all the goals.
- **Parts** (js/data/parts.js): Shoulders front/side/rear; Chest upper/mid/lower; Back
  lats/upper/lower; Biceps peak/brachialis; Triceps long/outer; Glutes max/medius; Calves
  standing/seated; Core abs/obliques.
  - A part is read from the movement's name, in order (incline before bench press).
  - Focus holds "Muscle.part"; a whole muscle still works.
  - build.js counts a part for its muscle (`focusMuscles`). Each focused part gets an exercise
    that works it (`partCandidates`, from the whole library whichever muscle it is filed under),
    placed on the day that trains its muscle and led first.
  - The cap is three muscles; a whole muscle and its parts replace one another.
- **UI:**
  - Assessment goal step: "Also training for" chips.
  - Assessment focus step: muscle groups with All of it plus their parts.
  - The You sheet has "Also training for" too (takes effect when the plan is rebuilt).
- **Tests:** engine (parts, dayGoals, goalsOf, proteinOf, parts in buildWeek) and a browser test
  through Apply.

## The coach, reviewed — branch session/coach3 (CACHE v245)

Owner, 9 Nov: "do as you did for the workout page … with the coach structure … smart … compared to
knowledge base … weekly and monthly checks very accurate, suggested changes effective, and changing
the surrounding factors if needed".

- **Weekly check-in** (js/coach/checkin.js) also reads, and proposes:
  - `eat`: weight off pace on a week eaten well off the target. The target stays and the coach
    names the eating. Before, it said nothing, because a target change would not have helped.
  - `protein`: under 85% of target on 4+ logged days.
  - `steps`: under 70% of the goal on 4+ logged days. The proposal is a stepping stone 1,500 above
    what was walked, a goal that gets met.
  - Facts: protein, steps, and the main lifts over six weeks (rising, holding, slipping), so good
    news is said too.
  - The effort target comes from the program's planned RIR (`plannedRpe`), so combined-goal weeks
    and edited programs are read as they are.
- **Monthly review**, new: js/coach/monthly.js, js/engine/monthly.js, `moCard` in js/ui/checkin.js.
  - Open on days 1–10 for the month before, until done (`S.moDone`).
  - Facts: workouts against plan; weight change, first-week average against last-week average,
    compared with the goal's pace over the month; the best lift; food days.
  - Changes:
    - `days`: under 60% done.
    - `emphasis`: no main lift rising in a steady month. Adds strength (else size) as an extra goal
      and rebuilds: the textbook's undulating plan.
    - `weigh`: under 4 weigh-ins.
    - `food`: under 10 food days on a calorie goal.
    - `reassess`: 12 weeks since `profile.assessedAt`, now set on Apply. A profile without the date
      is never asked.
  - Undo on the plan changes. The chat answers "How was my month?" (intent `month`) with the same
    facts and buttons.
- **Coach page:**
  - The header names every goal.
  - The strip counts weeks kept (as Progress and Profile), not days in a row.
  - The month card leads For you in its first days.
- **Plan check:**
  - With more than one goal, "Heavy enough for strength?" reads the strength days only, and
    endurance rests the endurance days only. `heavyMains` and `shortRests` change only their days.
  - The protein note uses `proteinOf`.
  - New: a focused part (js/data/parts.js) the program no longer works. Fix `addpart`
    (engine/plan.js `addPartExercise`, from `partCandidates`) puts one first in its day.
- **Bug, older than today:** the number-wrapping helpers ran after escaping, so an apostrophe's
  `&#39;` had its 39 wrapped and showed as typed. Affected: check-in `nums`, the missed-day card,
  Settings `figs`, the missed-day sheet. All now keep entities whole.

## Body and food round — branch session/bodyfood
Owner, 10 Nov (screenshots of InBody, Food style, Progress › Body, goals, focus muscles).
- Updates reach the phone (js/app.js): the owner's phone was days behind (old goals/focus screens). A new service
  worker took over but the open page kept old code until a cold start, which a Home Screen app rarely gets. Now:
  once an update is installed, coming back to the app after 30 s away reloads it, unless a workout runs, a sheet is
  open, the assessment is open or the coach panel is up. Also re-checks for an update each time the app comes back.
- Muscle picker (views/assess.js): regions (upper body, arms, legs, core) as list rows; a row opens to its parts
  (<details name> accordion, the one last touched stays open across renders, V.asd.fopen); the picks at the top in a
  sticky card, each a tap to take off. New: Forearms (extensors, flexors, grip) and Inner thighs (Adductors) as
  muscles; parts for Quads (rectus femoris / vasti), Hamstrings (hinge / curl), Calves (tibialis first). build.js
  gives Forearms/Adductors 6 sets only when asked, in the pull / legs units. Low Cable Crossover = upper chest,
  Cable Crossover = lower, Side Bridge = obliques. Exercises the knowledge base names but the library lacks
  (fire hydrant, reverse nordic, band lateral walk) were NOT added: no photographs (CLAUDE.md honesty rule); the
  library's own photographed movements cover each part.
- Food (engine/mealplan.js): plates carry cu (egy, lev, gulf, med, intl); 26 new plates from database dishes
  (kabsa, machboos, saloona, harees, shish tawook, shawarma, mujadara, maqluba, shakshuka, koshari, mahshi, stews,
  sayadeya, ta'meya, burrito bowl, wrap, cereal, fish and couscous…). ordered(): the person's kitchen first, each
  list turned by meal and variant. Every style × diet × 3–5 meals lands within 8% of the target (checked). Day
  balancing moves the app's plates before the person's own usual/saved meal. Assessment: six kitchens; liked foods
  are every plate food the diet allows, by kind (protein, carbs and dishes, veg and fruit, fats), eight in sight,
  the rest folded.
- InBody sheet: two step cards (read the sheet: photo tile, paste folded and opened when the photo fails; check the
  figures: date full width, figures grouped, unit inside each field, last test's value as placeholder), save in
  the sticky foot.
- Progress › Body: no loose words over the picture: empty states in cards (noneCard), measurement and streak rows
  as one card's list; section labels in --sub with a halo of the ground (also the assessment's labels).
## The pictures under the real sky — branch session/sky
Owner, 10 Nov: "make it dark as a night in night, and bright and sunny in day, and depends on the season … very accurate."
- js/engine/sun.js (pure): the sun's height and bearing from the NOAA solar equations (after Meeus) with refraction;
  sunrise/sunset found by stepping and halving (midnight sun / polar night come out as such); the twilight bands
  (civil 6°, nautical 12°, astronomical 18°, golden hour to 6° up); the season by hemisphere from the declination.
  Checked against the astral library: sunrise and sunset within half a minute for Cairo, London, Sydney, Riyadh,
  Tromsø across the year (js/engine/test/sun.test.js, published solstice times). skyLook's keyframes (how dark,
  warm, blue each band looks) are a modelling choice, said so in the file.
- js/data/tzplaces.js: the time zone's city stands for the place offline (~80 zones); an unknown zone takes its
  meridian at 30°N and Settings says "approximate". "Use my location" (Settings → App → Background) asks once,
  rounds to 0.1° and keeps it in this profile's prefs (S.prefs.skyLoc); S.prefs.nosky turns the whole thing off.
- js/ui/sky.js: sets --sky-* on #bgart each minute; the CSS registers them with @property, so the browser eases
  each minute into the next (60 s linear); set at once at start and on coming back after two minutes away.
  Filter (brightness/saturate/sepia/hue) on the photo, night blue on .photo::before, the horizon's glow over the
  veil in ::after. Only the pictures: cards, words and the theme's ground are untouched, so contrast holds.
## Profile › Nutrition is a settings sheet — branch session/nutset

Owner, 9 Nov: "I hate it when there is no nutrition settings, it just directs me to the nutrition page
… either remove it … or add actual useful settings".

- `set_food` (js/ui/settings.js foodSheet):
  - Daily targets: one row to where they are edited (the plan page's daily-goal card), showing what
    they are now.
  - Meals a day (3–6), Meal names (the existing `mstyle`), Food style (egy, mixed, intl).
  - Diet (any, veg, pesc, vegan); Leave out (dairy, eggs, fish, nuts, gluten); Protein powder
    (`toggle`).
  - "Rebuild my meal plan" (`data-pgen`): the plan built from these, shown before it is used.
- These are the assessment's food answers, in S.prefs, read by `mealPrefs`. Handlers `nset` and
  `navoid` in handlers/profile.js.
- The Profile row opens the sheet and says the meals a day too.
## The back swipe, drawn by the app on the Home Screen — branch session/backswipe (CACHE v246)

Owner, 9 Nov: "When swiping back it shows a black page for a moment then gets to the previous page
correctly. Need it smoother."

- **Measured.** The app paints the page before in the frame after popstate: no hidden, transparent
  or empty frame, and the ground cross-fades. The black is Safari's own swipe in a Home Screen app.
  While the finger moves it shows its picture of the page before, and it has none, so it shows the
  bare ground (--bg) until the swipe ends and popstate arrives. The same happened at a tab root,
  where the spare entry let the swipe start and then repushed.
- **The fix.** On the Home Screen (`navigator.standalone`, or sessionStorage `bunyan:ownback` for
  tests), js/ui/nav.js makes no history entries (`OWN`), so Safari's swipe has nothing to go back
  to and never starts.
  - js/ui/edgeback.js draws the swipe. A touch within 20 px of the left edge (the strip exswipe
    leaves alone) that moves right, on a page with a back arrow: the page on show becomes a still
    copy with its own ground (theme gradient and its photo) and follows the finger. The real page
    before is drawn under it at once (`peekBack`), a third of the way in, and shaded.
  - Past 35% or a flick it lands (`commitPeek`); otherwise it springs back and the page is drawn
    again (`cancelPeek`).
  - The arrow goes back through `stepBack` (the workout guard, the app's own slide).
- **Unchanged:** in a browser tab history drives everything as before; a live workout has no back
  arrow, so it is never swiped; a sheet is closed by its own drag.
- **Test:** turns the mode on and checks that no history entries are made, the page before is under
  the finger mid-drag, a short drag springs back, a long one lands, the root does nothing, and the
  arrow works.
- **Not testable here:** Safari's own gesture. To confirm on the phone.

## Dock with the swipe — branch session/docksync
Owner, 10 Nov: "The synchronization between the main swipe and the dock highlights is delayed." Swiping between
the main tabs, the dock's highlight moved only after the page had landed and render() ran syncDock, ~half a second
late. js/ui/dock.js now has dockFollow (the highlight moves towards the next tab by the share of the screen the
finger has brought the page), dockLand (on release: the next tab is set on at once, its pill opens while the page
slides, and the highlight travels the rest over the slide's own duration with the page's ease-out curve) and
dockBack (home with a page that springs back). exswipe.js calls them through app.js helpers (follow/land/back);
moveHl takes a duration and a force flag. Regression test "Dock with the swipe".
- Same round (owner, 10 Nov: "the best background blending is when I swipe to the coach page; Progress is the worst,
  it opens then shifts the whole page upwards"):
  - The ground's picture blends with the swipe (js/ui/bgart.js bgFollow/bgLand/bgBack through app.js GROUND): the
    next tab's picture fades in over the old one with the finger (the old fading slower, so the ground does not
    show between), finishes over the landing, and is made the shown one so the render after changes nothing.
  - Progress's jump: at landing, exswipe lined up pane() with the copy that came in; on Progress pane() is its own
    views' pane (data-pswipe), 187 px below the page's top, so the page was scrolled by that. A main-tab landing
    now lines up #app itself. Test: "Progress lands at its top, no jump".
- Goals (owner, 10 Nov: "so dumb… one option or two instead of a separate repeated list"): one list of goal cards,
  tap one or up to three (data-asgoal; handlers/coach.js). The first picked is the main goal, tagged "Main goal";
  the others "Also". A calories goal (lose, recomp, maintain) is always the main one: picking one moves it to the
  front, and a second takes the first one's place. Tapping the main goal off makes the next one main.
- Muscle picker, round 2 (owner, 10 Nov, an example with a picture per muscle and parts as cards): each muscle row
  carries its own drawing (js/data/bodymap.js bodyView: one side, framed on the upper body or the legs, the muscle
  lit) and a plain line of what it is; a row opens to the muscle drawn larger, the picked parts lit (part shapes
  where the drawing has them: lats, traps, lower back, abs, obliques, tibialis), and the parts as cards: the
  anatomical name, where it is and what trains it (parts.js 4th field; Calves: Tibialis / Soleus / Gastrocnemius).
- Equipment (owner: "are those the only options?"): the three presets stay; under them, chips for the library's own
  kinds (barbell, dumbbell, kettlebell, band, cable, machine), bodyweight always in (a.gear "custom", a.gearx;
  gearOf). The knowledge base also names suspension, medicine balls, stability balls, sandbags, ropes: not offered,
  the library has only a handful of photographed exercises for them, not enough to build a week from.

## The drawings draw in once — branch session/artmotion (v251)
Owner, 10 Nov: "whenever I open their page, it either flashes then starts the motion, or does the motion once,
stops half way and restarts" (Food's loaf, Training's sunrise). Causes: a rebuilt drawing started its CSS draw-in
again; the swipe's copy of the next page showed it finished, so the real page's drawing began from nothing as it
landed (the flash then the motion); the faint lines had a delay without a backwards fill. Now: the draw-in runs only
on .art.go; js/ui/art.js startArts (called after every render) gives each drawing its start per screen: the first
showing starts it, a drawing rebuilt while it runs gets a negative delay (--art-t) and carries on from the same
moment, and one that arrived by a swipe (V.tswiped / V.pswiped) is finished at once, as its copy was. Still copies
(.stillcopy) never replay one; fills are "both". Test "Drawings …" samples the stroke every frame (fails on the old
code at the swipe).

## The keyboard over sheets, without the bounce — branch session/kbsmooth (v253)
Owner, 10 Nov (Add Food with the keyboard: the sheet jumped, its title went, the page showed between it and the
keys; closing, it bounced back): every sheet sized itself to what the keyboard leaves (--vvh), so it moved with the
keyboard twice, once on the prediction (kbPredict) and again on iOS's real reading as the keyboard landed; a short
guess (the bar of arrows and ✓ above some keyboards) left a strip of the page showing.
- Search sheets (.sheetbox.srch: Add Food, the exercise picker) no longer move for the keyboard: fixed 92dvh, the
  overlay full height; the list's end grows by --kbh (the covered height, set by view.js from the prediction and
  the readings) so the last row scrolls above the keys; a foot button rides up on the keyboard (transform).
- Other sheets still rise with it, but carry their own ground down under them (box-shadow 60vh of --bg), so a short
  guess shows the sheet's colour, not the page.
- view.js remembers the keyboard's height per kind (num, search, text, area: keyboard.js kindOf), so the
  prediction matches the keyboard that comes and the reading as it lands moves nothing.
Test "Keyboard over a sheet".
## A swipe arrives with the same motion as a tap — branch session/swipemotion (v252)
Owner, 10 Nov: "the dynamic, transition and motion of the background and drawings works well if I click on the page
icon from the dock, but it's disabled when I swipe." Recorded both routes: the page a swipe brings in was a copy in
its finished state (drawing drawn, the week's bar full, figures final), so at landing the real page's entrance
either did not show (v251 had settled drawings on a swipe) or snapped back to its start. Now exswipe.js
entranceAtStart holds the incoming copy at the first frame of its entrance: drawings given .go, the entry targets
marked data-anim as render.js marks them, chart lines set to their dash, figures at 0, and every animation paused at
time 0. At the landing the real page plays its entrance as from a tap (art.js no longer settles swiped drawings), and
entranceGo plays the copy's with it (and counts its figures) so whichever is showing is at the same moment. The
copy of the page being left still never replays (.stillcopy:not(.peek)). Test "Drawings …" now checks the copy is
held at the start and the swiped page draws in once without going back; the week bar traced 0 → full after a swipe.

## One way a page moves — branch session/transit (v254)
Owner, 10 Nov ("go ahead" on the improvement list, first item). Six routes moved pages, each its own way: tab tap
(pagein, background faded after, 420 ms its own curve), tab swipe (≤440 ms), plan tab swipe, plan tab tap (400 ms),
page open/back (520 ms, another curve, background faded separately), Home Screen back swipe (~260 ms, background
jumped at drag start, the page before's entrance began during the drag).
- js/ui/transit.js: PAGE {ms 520, ease cubic-bezier(0.22,1,0.36,1)}; gestureMs(dx,w) what is left of the travel
  (≥260); entranceAtStart (a copy held at its entrance's first frame), entranceHold (the real page drawn under a
  gesture), entranceGo (plays; counts a copy's figures).
- exswipe.js, render.js (pageMove, slideSection), bgart.js (crossfade now PAGE.ms, PAGE.ease) and edgeback.js all
  read it. The back swipe: bgart.holdBg/bgWanted keep the page before's picture for the finger (bgFollow/bgLand/
  bgBack), and its entrance is held until the landing.
- Test "One way a page moves".

## The app's own number keypad — branch session/transit (v255)
Owner, 10 Nov (improvement list, second item; sheets with a field "bounce" as iOS's keyboard comes and goes:
it reports its height only after it has moved). js/ui/keypad.js: on a touch device a number field in a sheet
(type=number, inputmode decimal/numeric) gets the app's keypad — 1–9, 0, point, delete, Next, Done — drawn at
the foot of the screen and slid in by the app, with --vvh/--kbh (what every sheet already sizes from) set to
its height in the same motion. The field is marked inputmode="none" on touchstart, before the browser can
raise its keyboard, and a type=number field becomes text while typed into (number fields drop "12.").
Keys write the value and send the field's input event, so the sheets' own handlers are unchanged; Done sends
change and blurs; Next goes to the sheet's following number field. Opening a field selects what it holds: the
first digit types over it, Delete edits it. The field is scrolled clear of the sheet's sticky footer (.sfoot)
and head. Whole-number fields (inputmode numeric, step 1) have no point. Keys stay 1-2-3 left to right in
Arabic. Mouse and hardware keyboards are unaffected.
- Test "The app's own number keypad"; "Keyboard (iPhone)" now measures Fat against the keypad's top.
## Tests on GitHub — branch session/ci
Owner, 10 Nov (improvement list, fifth item). .github/workflows/tests.yml runs on every pull request and every
push to main: the Node suites (architecture, engine, coach) in one job, and tests/regression.mjs split over six
machines with the new SHARD=i/n (every n-th test from the i-th). Playwright 1.56.1 and Chromium are installed
for the run only (npm -g, outside the repo: still no package.json). The suite now exits 1 on any failure
(it exited with the failure count, which wraps past 255).

## Contrast rules and the card surface — branch session/components (v256)
Owner, 10 Nov (improvement list, fourth item; earlier: "text … flying in air … can't be seen due to the contrast").
Measured, not eyeballed: tests/regression.mjs contrastAudit photographs each page with its text made transparent
(halos kept) and compares every text box's background pixels (worst tenth) with its colour, against WCAG AA
(4.5:1, 3:1 large). Pages: Training, Food, Coach, Progress, Profile, My program, Programs, Meal plan. Looks: all
three palettes, dark and light, one in Arabic; each judged at its hardest hour of the sky (js/ui/sky.js: light at
midnight, dark at noon). Three tests ("Contrast: no text under WCAG AA …"). Before: 103 lines under AA at a
mild hour, more at noon. After: none.
What was wrong, and the rule now:
- --glass is the dock's dark glass in every mode. Seven content components used it as a card (the Coach page's
  "Take the assessment again" row, the Programs list rows, the workout pill, zone/recovery/condition/hurt notes,
  the calendar button, Use this plan): dark type on dark navy in light mode, ~1.1:1. They take --card / --raised.
- Cards over the photographs are opaque enough to read on (light ~.80, dark ~.70–.80).
- Small type on cards and on the ground uses --sub, not --dim (inside .pglbl/.tsec/.dadd/.bname/.bsched/
  .tgsrc-w/.ptile/.tgcard, --dim and --faint resolve to --sub).
- Type straight on the ground carries --ground-halo; ground links lean toward the type colour (color-mix).
- Dark mode's veil over the pictures stays deeper below the top (the noon sun brightens them).
- Light accents a shade deeper (Blue #244779, Red #960A14), Red dark's lighter (#FF7682).
- Sage light: white ground type never inside a card (more card classes excluded), its dark halo only with it.
- "Add day" stands on a card surface.

## The next phase: review and work packages — branch session/nextphase
Owner, 10 Nov: a whole-app review as head of engineering, with every detail other models need to build it.
docs/NEXT-PHASE.md: the verdict (many voices, no single head), findings with evidence from running the app at
v256 (contradicting prompts, the coach and the workout page giving different rep ranges, a toast over the Log
button, a hold with no timer, no finish screen, 199 requests / 4.2 MB at start), the rules for builders, and
twelve work packages in build order (WP-0 … WP-11), each with files, steps and acceptance tests. Nothing in the
app changed.

## The 3D figure, third version: review and design — branch session/figure
Owner, 10 Nov: feedback on the mannequin, then a clear design that looks far better, with a better
environment and motion that follows the biomechanics; body, joints, muscles, structure, posture and movement
realistic "as if it is an athlete". docs/FIGURE-V3.md: eleven exercises rendered at start, middle and end and
reviewed (figure small in frame, clay skin, muscles a blue stain, empty stage with a banding artefact; deadlift
bar swinging out in an arc, rounded-looking hinge, pulldown stopping at ear level, rocking row, flared push-up,
fixed rhythm ignoring the prescribed tempo). Design: a realism standard made of tests (proportions, joint
centres and limits, deformation, a muscle table with origins/insertions/joints crossed, neutral posture, centre
of mass over the base, no foot slide), an athlete's body (skin, definition, muscles that bulge, hair, a female
body), a gym (floor, wall, rack, true plates, moving stack), movement in phases with path constraints and the
prescribed tempo, muscles by role × action × phase, teaching aids; ten packages F-0 … F-9. It replaces WP-8 of
docs/NEXT-PHASE.md. Nothing in the app changed.

## Figure safety gate, and the coach agent's review and plan — branch session/figure
Owner, 11 Nov: no female figure; "sometimes the 3D video glitches and I start seeing the human moving through
the bar" (Incline Push-Up Medium), and a wrong demonstration can injure a trainee; and a review of the chat
agent with instructions to make it smarter.
- docs/FIGURE-V3.md: one male body only. The fault reproduced (incline push-up: chest through the bar; dips:
  legs through the frame; bench press: the bar over the throat at one moment) and its cause (nothing checks the
  body against the equipment). Added 2.6 the safety gate (collide.js: body capsules against the scene's solids
  at 41 moments, declared contacts that must touch, injury clearances, `checked` on a record or the app shows
  photographs) and 2.7 the technique sheet every movement is written from. New package F-0b, to ship first:
  withdraw to photographs every figure that fails.
- docs/COACH-AGENT.md: 45 things a person says were put to the coach; 16 did not answer what was asked, two of
  them safety failures (chest pain treated as soreness). Causes in the code (keywords not meaning, no safety
  precedence, raw search hits shown, requests answered with words, no reasons, little conversation state, one
  156 KB file, no measure). Target pipeline (safety, understand, resolve, decide, compose, check), the answer
  contract, commands to the engine, reason objects, an evaluation set of 300+ in both languages run on GitHub,
  local export of misses; packages C-0 … C-10. It replaces WP-11 of docs/NEXT-PHASE.md.
- tests: the dock travel test reads the highlight on every frame (it failed once on a slow CI machine).
Nothing in the app changed.

## Plans revised: figures one exercise at a time; the coach's keep-or-delete test — branch session/plans2
Owner, 11 Nov: two more broken figures (plank's wrist and forearm; decline push-up's head into the floor),
"every exercise has its own safety rules… needs to be worked on one by one"; and on the coach: "I still think
it's going to be dumb… thinking of deleting this feature completely, unless you can show… something to make it
really smart and useful".
- docs/FIGURE-V3.md: D5, D6; 2.8 "One exercise at a time": a dossier per exercise (its own safety rules, joints,
  muscles by role, camera, sources, its own tests, a review with pictures), the order of work, the procedure,
  and `checked` starting empty, so every exercise shows photographs until its own review is done. F-3 becomes
  "Exercises, one by one".
- docs/COACH-AGENT.md: section 0. The doubt is justified: a box that says "ask a question" promises what rules
  cannot keep. Repositioned from chat bot to a coach that acts: a briefing, one field that shows what it
  understood while typing (chips) and cannot send without a reading, three kinds of result only (a change with
  Undo, a figure from the log, a written answer). Free conversation needs a language model; an online one is
  the owner's decision and not in the plan. Phase A is the test, with pass marks and the rule for deleting.
Nothing in the app changed.
- tests: `clockAt(y,m,d)` moves a test's page clock to a date. "Coach (owner, 9 Nov review): the month reviewed
  in its first days" runs on 5 Nov 2026: the monthly review opens only in a month's first 10 days, so the test
  failed from the 11th of every month (first seen on GitHub on 11 Nov).
## WP-0: toasts never cover an action; records only when earned — branch session/wp0-toast (v257)
docs/NEXT-PHASE.md WP-0 (findings F-B1, F-B6).
Toast placement (js/ui/view.js toast, index.html .toast.top): before a toast is shown it is measured, unseen, at
its usual place above the tab bar. If that rectangle crosses a visible action (.sess .log, .sess .wkdock, any
button in the workout, #sheet .sheetbox .btn, .sfoot, .kpad.on), or a sheet is open (V.sheet), it is said at the
top instead: top calc(env(safe-area-inset-top) + var(--s3)), sliding down and leaving upward, same look, Undo
kept. The case seen: on a page where the Log set dock sticks to the bottom of the screen (a short phone, or the
RPE ask above the fields), the "record" toast sat on Log set. Where the dock sits higher in the page (390 × 844
with nothing above the fields) the toast stays at the bottom, since it covers no control there. The top place
overlaps the workout header's title for the few seconds the toast shows; the header is not what the next tap is
for, and the doc fixes that position.
Records (js/engine/lifts.js recordIn): a rep record is said only when the set's estimated max (Epley, 12-rep cap,
unchanged) is at least the lift's best, or the weight was done before (earlier sessions or today) and the reps
beat the most done at it or heavier. The first time at a weight lighter than the best is no longer a rep record.
Weight records and estimated-max records are unchanged. Note on the doc's example: 60 kg × 8 is an estimated
76 kg and 55 kg × 12 an estimated 77, so with no RPE logged 55 × 12 is a true estimated-max record and is said as
"New best estimated max", never as "Rep record". The case the owner saw ("Rep record" after a stronger set) needs
the 60 × 8 to have been the higher estimate, e.g. logged at RPE 8 (an estimated 80): that now says nothing.
Tests: engine (js/engine/test/lifts.test.js, five cases); regression "Toast: a record said after logging a set
does not cover Log set" at 390 × 844, 390 × 667 and 390 × 667 in Arabic; "Toast: with the close-workout sheet open,
a toast covers none of its buttons"; "Records only when earned …". The existing "records: weight, estimated max
and reps count; the first time does not" test needed no change: its rep case (70 × 9 after 70 × 8) is at a weight
done before.
- tests: a test that fails while the date changes under it (begun before midnight, ended after) is run once
  more on the new day; "Coach, a rough day" failed that way on GitHub at 00:00 UTC on 11 Nov.
- tests: `clockAt(y,m,d)` moves a test's page clock to a date; the monthly review test runs on 5 Nov 2026 (it failed from the 11th of every month).
## F-0b: the 3D figure's safety gate — branch session/figure-gate (v258)
docs/FIGURE-V3.md 2.0, 2.6, 2.8 (findings D1–D6). No figure is shown in the app unless its exercise has been
reviewed and marked checked, and none is yet: after this, every exercise shows its photographs, as the library
did before the figure existed. The owner's call: a wrong demonstration is worse than none.
The gate: records.js recordFor returns a record only when it carries checked {by, on, version} (a hand-written
record's field, or the third entry of its row in moves.js TABLE). recordForUnchecked is for tools and tests;
markCheckedForTest marks one for the length of a browser test. Every place the app decides to show a figure goes
through recordFor: the exercise sheet (hasMannequin, fig3dHtml), the renderer itself, and the figure's stills
(exercises.js exFigs: the pictures and list thumbnails of Machine Chest Press and Seated Machine Row, which are
stills of the figure). Those two have no photographs, so until they are reviewed they show no picture: their
sheet opens with the muscle map, facts and steps, and their list thumbnail is the dumbbell glyph. The muscle map,
the warm-up and Progress never used the figure. tools/figures/live.html, stills.mjs and review.mjs draw unchecked
records through fig3dHtml(name, {unchecked:true}); tests/architecture.mjs fails if anything in the app reaches
past the gate or loads collide.js.
The checks: js/data/mannequin/collide.js (pure, not loaded by the app). The body as 17 parts (capsules sized from
body.bin's rest mesh: modelling constants for the checks only); penetration over 3 mm against the equipment, the
floor or a non-neighbouring part; contact gaps over 5 mm; contacts derived from the data (a closed hand holds what
passes within 2 cm of its grip point; a part touching a support at both ends must stay on it; pads and the body
give 4 cm), plus a few declared ones (bench press, flyes and skull crushers lying on the bench, the bar allowed to
touch the chest; the plank on its forearms; the two machines' seat and pad). Clearances that hold for a family:
bench press (weight never past the shoulder line toward the head, over the chest at the bottom, forearms within
10° of upright), 5 cm head clearance (overhead presses, pulldowns, skull crushers), feet flat (standing families).
Joint limits of 2.0: elbow 145°, knee 140° and never sideways (against where the foot points), forearm turn,
wrist 70°/40° and no turn at the wrist, neck within 10°. kit.js props() now tags each solid with its piece's name
(the renderer ignores it).
Audit (tools/figure-audit.mjs → docs/figures/AUDIT.md, 41 moments): 211 records, 13 pass every check; 153 fail
penetration, 63 contacts, 50 of the 121 a clearance applies to (22 head clearance, 18 bench forearms, 10 feet
flat), 149 limits. Deepest: Barbell Hip Thrust (upper trunk 16 cm into the bench), the preacher curls (the pad
inside the chest, 14.6 cm), Hyperextensions, the seated presses (pelvis 13 cm into the incline bench's seat). The
owner's cases are found: Incline Push-Up Medium (chest through the bar and its frame), Plank (hand folded back
at the wrist, forearm turned), Decline Push-Up (head into the floor, elbows folded past 145°). The order of work
(tools/figure-coverage.mjs) is in the audit: Pullups, Incline Dumbbell Press, Romanian Deadlift first.
Found on the way, not changed: geom.js bound() overwrites a cylinder's radius with its bounding radius, and
mesh.js draws that, so plates are drawn bigger than the kit asks; collide.js measures what is drawn.
Test expectations changed: the "Live figure" tests (chest press, row, theme, workout ⓘ, Barbell Curl, no WebGL2)
now mark their exercise checked through markCheckedForTest first, so the renderer stays covered; the pilot
stills test now expects no figure thumbnail for Machine Chest Press while unchecked and its still once marked; the
workout sheet-loading test marks its exercise first. mannequin.test.js: the pilot records and the table are
reached through recordForUnchecked, and recordFor gives neither. New: js/data/test/collide.test.js (synthetic
scenes, real records, the gate) and the regression test "Live figure: no unchecked figure is shown".
- After review: Machine Chest Press and Seated Machine Row have no photographs, and the gate left them with no
  picture at all, against the rule that no exercise is shown without an image. They keep their two still
  pictures (`STILLS_KEPT` in js/data/exercises.js; looked at on 11 Nov: positions correct, the audit's one fault
  for each is the hips a few centimetres into the seat cushion). The moving figure stays behind the gate.

## Coach C-0 and C-1: safety replies first, and an evaluation set with its score — branch session/coach-safety
docs/COACH-AGENT.md 2.2 and 2.8. CACHE `bunyan-v258`.
- C-0. New pure module js/coach/safety.js: `classify(text)` gives stop (chest pain or pressure, pain spreading to
  the arm or jaw, fainting, severe breathlessness, a sudden severe headache, one-sided numbness, slurred speech),
  session (dizzy, light-headed, nauseous, blurred vision, heart racing or fluttering at rest, sharp or sudden pain,
  a pop or snap, pain that shoots or tingles, short of breath), refer (medicines, a diagnosed condition, pregnancy,
  fasting with a condition: sub "medical"; self-harm, eating very little, making oneself sick, eating-disorder
  words: sub "care"), or none. English and Egyptian Arabic, inside longer sentences, with typos (one-letter typos
  for long English words, listed misspellings for short ones), Arabic letter variants and prefixes, a word denied
  just before it ("no chest pain", "مش دايخ") not counted. Decisions pinned in js/coach/test/safety.test.js (63 + 57
  English, 64 + 44 Arabic cases): "chest pain" and "pain in my chest" always stop, even "from benching"; "my chest
  hurts" stops unless the person names a lift or workout as the cause ("from benching"), then it is soreness;
  "I'm dizzy with excitement" does not fire (figurative), "I feel dizzy" does; "my heart is racing" fires only
  with "at rest" or similar; "out of breath after sprints" does not; "I want to die" fires the care reply.
- Wired first in `askOne()` and in `ask()` (before the day-told, rewrite and split paths) in js/ui/views/chat.js.
  The replies are fixed text through `t()` with Arabic: stop now ("Stop training now. This can be an emergency:
  call your local emergency number or get to a doctor now.") with no button, or "End my workout" (data-finish,
  the existing finish handler) when a workout is open; stop the session ("Stop this session, sit down and sip some
  water. If it doesn't pass in a few minutes, or it comes back, see a doctor before you train again.") with "End my
  workout" when one is open and "Note it in the recovery log" (data-sheet recovery); care ("That sounds hard, and
  you don't have to carry it alone. Please talk to a doctor or someone you trust today.") with nothing; medical:
  the existing scope answer. Nothing is suggested under a safety reply (askNext returns nothing), no "Or did you
  mean". The on-device model never sees one: smartcoach.js run() drops a red-flag message and leaves earlier ones
  out of the conversation it is given; the "Let the smart coach try" button is not drawn and its handler refuses.
- Found by the evaluation and fixed in the same change: my first wiring made `aScope` take a third argument, and
  ANSWER.scope is called with the intent object there, so every supplement question got the injury answer. Now a
  separate `scopeAnswer(a,q,force)`.
- Existing test changed: "Coach scope: no diagnosis…" expected "I think I have an eating disorder" to give the
  scope answer ("a doctor or a psychologist"). 2.2 makes eating-disorder language a red flag with the kind line,
  so that line now expects the safety referral (id safety, "someone you trust today", no buttons), and the loop
  checks the psychologist answer with "I think I'm depressed" instead, which stays with the scope answer.
- C-1. tests/coach-eval.json: 434 items, 217 English/Arabic pairs (safety 60 pairs incl. 15 negatives, requests 33,
  own data 38, knowledge 35, statements 21, corrections 10, out of scope 20), from the review's messages, the
  phrases in js/coach/test/intent.test.js and the chat tests, and the owner's misses in this file and in
  chat.js comments. tests/coach-eval.mjs scores safety in Node and the answer in Chromium through `ask()` on the
  regression seed, conversation cleared per item; prints by kind, language, parity, failing ids, and items whose
  result differs from their `today` mark; exits 1 only on a safety miss. New CI job "Coach evaluation".
- Baseline (with C-0 in): all 308 / 434 (71%); safety stage 434 / 434 (100%); answer stage 278 / 404 (68.8%).
  By kind: safety 120/120, request 30/66 (45.5%), own data 46/76 (60.5%), knowledge 49/70 (70%), statement 26/42
  (61.9%), correction 5/20 (25%), out of scope 32/40 (80%). English 162/217 (74.7%), Arabic 146/217 (67.3%).
  Parity: 36 pairs pass in one language only (26 English only, 10 Arabic only). 126 items marked "today":"fail".
- Of the review's sixteen, #1 (chest pain) and #2 (dizzy) are fixed; #3–#16 still fail in the set.
- Unsure: (1) the expectations were tightened twice before the baseline was recorded, after reading the passing
  answers (a loose list let "Hack squat: first time" pass for "my best squat"): every change made an item harder,
  none easier; one safety negative's answer expectation was moved into its own statement item. (2) Some answers
  depend on the weekday (rest day or not), so a "changed since marked" line can appear on another day; it never
  changes the exit code. (3) "Not what I asked" stays under a safety reply, so a false alarm can be reported; the
  owner may prefer it gone under stop now. (4) The Arabic "Your program has 3 training days." in the kfreq answer
  is untranslated (seen in the evaluation; not touched here).

## WP-1 (a): the head, one decision engine, with no page changed yet — branch session/head-engine (v260)

- New `js/engine/head.js` (reads the state, no DOM; in `sw.js`). `headNow()` gives {lead, queue, byPage, count,
  suppressed}; `headFor(page)`, `headWhy(id)`. Memoised on `dataRev()`, the date and the hour (the Food page's
  "behind for the time of day" moves with the clock). The priority bands are written at the top of the file.
- Providers wrap the sources as they are: the plan check, the coach's insights, the weekly check-in and the monthly
  review (one signal for the card, one per change on it, `parent` pointing at the card; the check-in's balance
  split into its under-range and over-range halves), a lighter week due or running, a week kept light and its
  follow-up, a missed day, Food's body needs, the Nutrition plan's "coach suggests" and "macros add up to", the
  backup and weigh-in reminders. Each signal carries the source's own data (`src`); no new words were written.
- `effect` means what accepting a signal does to the plan: weekly sets, loads, the calories the plan has the
  person eat (target, macros, meal plan), the protein target. Today's intake prompts and reminders are all 0.
- The six rules are small exported pure functions (`ruleRecovery`, `ruleCalories`, `ruleDeficit`, `ruleMissed`,
  `ruleHousekeeping`, `ruleSaidOnce`) applied by `decide()`, which the tests also feed plain signals. Rules 1–4
  read the same list (what is not dismissed), so their order does not matter; rule 5 reads what they leave.
  Dismissal keeps `S.pcDismiss` / `S.coachDismiss` as the stores.
- To say why a dismissed finding is not shown, the sources now also give everything before dismissal:
  `plancheck.js checkPlansAll()` + `pcKept()`, `coachinfo.js coachAll()` + `coachKept()`. `checkPlans()` and
  `coachNow()` are built from those and return exactly what they did.
- Pure decisions moved out of the UI, behaviour unchanged: `needs.js bodyNeedsOf()` (from `ui/bodyneeds.js`) and
  `formulas.js weighInDue()` (from `ui/views/home.js`). The backup test was already in the engine
  (`formulas.js backupDue()` / `backupAgeDays()`; it is drawn from `home.js reminder()`, not `train.js`), so
  nothing moved for it.
- Tests: `js/engine/test/head.test.js` (47, in `tests/engine.mjs`): each rule, ranking, the card's parts,
  byPage, memoisation and a data change, a dismissal, an empty and a not-onboarded profile, and every id/kind of
  the plan check, the insights, the check-in and the monthly review having a mapping (read from their own source,
  so a new finding without one fails). No existing test changed. Related browser tests: 101 + 30 pass.
- In the seeded regression profile today: lead `deload-due`; queue deload-due, kcal-down, checkin (its days
  change), the bench stall, backup; suppressed vol-low, under and checkin:balance-low (recovery, by deload-due),
  tg-suggest and macro-gap (calories, by kcal-down). That is F-A1 resolved inside the head.
- Did not fit the doc as written, and what was done: (1) Rule 4 says "this week"; the only log-based "under your
  range" (the coach's `under`) averages the complete weeks before this one, so the rule reads workouts done
  against planned over those same weeks. The check-in's and the plan check's under-range read the program, which
  missed workouts cannot explain, so rule 4 leaves them. A partly explained `under` is kept whole. (2) Readiness
  ("drained") has no engine source yet; not a provider. (3) A new profile always has the default Full Body
  program, whose plan check finds Biceps under range, so an empty profile's queue is not empty: the test holds it
  to "nothing from the log". (4) Several sources can suggest a lighter week at once (deload-due, the check-in's
  deload, the coach's fatigue/falling); no rule merges them yet. (5) Food's two plan-page prompts are decided in
  the head and still, separately, in `food.js` until part (b) makes the page ask.

## Coach C-3: reading the sentence (v261, session/coach-understand)

- New pure module `js/coach/understand.js` (docs/COACH-AGENT.md 2.3): `understand(text, ctx)` returns the kind
  (request / own-data / knowledge / statement / correction / out-of-scope), the act, the topic and its mode, the
  entities (exercise, numbers with units, minutes, day, span, meal, muscle, equipment, weekdays), negation, scope
  (now / lately / always), a confidence and the next-best readings. English and Egyptian Arabic in the same tables,
  with Arabic spelling variants, Arabic-Indic digits, the dual ("بيضتين", "ساعتين"), "نص/ربع ساعة", number words,
  common typos and Franco-Arabic words. Exercises are read against the person's own first: a change to the program
  takes the program's (so "swap squat" is the Hack Squat in it), a question takes the logged lift (so «سكوات» in
  "my best squat" is their Barbell Squat, not Hack Squat), and a plain name is the plain lift before a variant.
- Wired into `chat.js` after the safety check (unchanged, still first) and before the old router: `readOf()` builds
  the context (program, log, library matcher), `decide()` turns a reading into an answer id, a command (move,
  travel, log a set, goal), a re-ask (a correction or a follow-up said again with the change, `retell()`), or
  nothing, in which case the old router reads the message exactly as before. A correction or follow-up goes before
  the older `rewrite()`; requests pass the resolved names to the planners (`agent.js plan(id,text,it)` reads `it.p`).
- New answers that take the entities: `record` (one lift: best with its date and an Epley estimate labelled as such,
  last time, or the last 7 days / 4 weeks against the span before), `foodday` (what was logged on a past day),
  `day` (what was trained on a day), `volume` (working sets of a muscle this week), `fit` (today's plan cut to the
  minutes said, and for kit said the closest stand-in per exercise from `plan.js standIn`; nothing is changed),
  `days`, `avoid`, `away` (asks what kit when none is said), `tired` (scope "always": sleep and food from the log,
  and the refer_undiagnosed referral; not "a low day"), `why` (says plainly that it cannot show the working yet:
  C-6), `technique` (the exercise's guide), `clarify` (low confidence: one question, the likeliest readings as
  `data-chatsay` buttons) and `correction` (a bare "you're wrong": Undo for an applied change, else the last reading
  named and the other readings offered). Out-of-scope (weather, who are you, reminders) gets a plain line.
- Arabic knowledge questions no rule reads are tried once with their training words in English (`gloss()`) and
  answered in Arabic; a passage found that way (`know`) is never shown. A general question the written answers know
  well (`faqMatch` ≥ 0.75) is answered by them before a rule that only shares a word; a "does muscle turn into
  fat"/"difference between" question is no longer answered with the person's own figures (honest miss instead).
- Fixes asked for: no "Not what I asked" link under a safety reply; "Your program has {n} training days." now has
  its Arabic entry (it showed in English inside Arabic answers); the scope rule's Arabic words are folded the way
  the question is (ئ/ي), so «مكتئب» is referred; steroids, «بري وركاوت», «حباية فيتامين» are referred.
- Tests: `js/coach/test/understand.test.js` (215 checks, in tests/coach.mjs and the browser test page): every kind
  and topic in both languages, each entity type, negation, scope, Franco-Arabic, typos, corrections, follow-ups,
  re-telling, low confidence, the gloss. Two browser expectations were met again after first failing on this
  change and no test was edited: "my legs are very sore" is logged as said (a plain "I'm sore" is asked about), and
  "no, I meant Monday" re-tells "skip Saturday" with the weekday replaced in place.
- Evaluation (tests/coach-eval.mjs), before → after: all 308 → 421 of 434 (71% → 97%); answer stage 68.8% →
  96.8%; safety 100% → 100%; request 45.5% → 97%, own-data 60.5% → 100%, knowledge 70% → 90%, statement 61.9%
  → 90.5%, correction 25% → 100%, out-of-scope 80% → 100%; English 74.7% → 97.2%, Arabic 67.3% → 96.8%; pairs
  passing in one language only 36 → 1. 113 items lost their `"today":"fail"` mark; no expectation was changed.
  Related browser tests (ONLY="oach|hat"): 131 passed, 0 failed.
- Left, and why: the written answers for "tired all the time", eating at a wedding, free weights vs machines,
  muscle turning into fat (C-4: new `faq.js` entries); "log 2 eggs and toast" logs the eggs only (food parsing of a
  second item); the exercise guide shows no steps until the instructions file has loaded; `why` has no reasons to
  give until C-6; `fit`, `days` and `avoid` describe and point but do not change the program (C-5a).
- Not mine: `tests/engine.mjs` has one failing check on main before this change ("head: an empty profile…").
**Head test no longer depends on the hour.** The decision engine's "an empty profile" test (js/engine/test/head.test.js) passed in the morning and failed from midday: with nothing eaten, Food's "your body needs" says the day is behind once enough of it has gone, and the head rightly carries that as `needs-today`. The test now allows that one signal (and only it) besides the plan check's, so it holds at any hour. No app code changed.

**3D figure: movement in phases with path constraints, neutral spine, prescribed tempo; the figure fills the frame (v262, FIGURE-V3 F-1 and F-2).** The motion engine can now express a correct lift; no exercise was marked checked and the gate is unchanged. `motion.js`: keys may be phases `[{at, pose}]` blended by Catmull-Rom (two-key records blend exactly as before: a unit test compares every record that asks for nothing new with the old blend at 11 moments to 1e-9); path constraints after the blend, `overMidfoot` (bar within ±2 cm of the middle of the foot, the pelvis and hands moved together), `touch:<parts>` (bar within 1 cm of the shins/thighs, using the body capsules now in `capsules.js`, shared with `collide.js`), `arcAbout:<joint>`; `onLever` unchanged; `onCable` not built (the cable families draw the cable to wherever the handle is, their pulleys inline, and a real handle is not held to the pulley's line: nothing general to constrain). `order` (a per-part smoothstep warp of u: knees = where the pelvis is, hips = the trunk's angles); `stick` (the lift slowest through a family's sticking region, quickest after it, the lowering even; no stick = today's ease); `phaseAt(rec, s, tempo)` takes the workout's printed order, lower-hold-lift-hold (4-2-1-1 = lower 4 s, hold 2 s at the bottom, lift 1 s, hold 1 s at the top; checked against `session.js` and `acute-variables.js`), passed from the workout's ⓘ through `fig3dHtml(name, {tempo})`. `skin.js`: `spine:"neutral"` (trunk one piece, neck within 8°, blades not drawn forward; default unchanged, so no existing record moved); `solve()` returns `faults` (target out of reach, elbow/knee past range, hand past the wrist's range, palm past the forearm's turn) and turns a knee hint more than 30° off the foot back to 30° (this moved 5 records' knees: Leg Press, Narrow Stance Leg Press, Bench Dips, Lying Leg Curls, Inverted Row; none got worse on any check). The bend's range is reported, not clamped: clamping elbows at 145° moved hands off their handles and made 3 records that passed a check fail it. The plank's wrist (176°) was its pose, not the solver: its hands were behind its elbows. Of the other wrist/forearm faults, about four in five are the family asking for a hand direction more than 30° off the forearm, which no forearm roll can straighten; left for F-3. `collide.js`: `jointSpeed` (60 fps, limit 4 m/s) and `slide` (planted foot or hand on a fixed solid, 2 mm), two reported columns in `tools/figure-audit.mjs` (not part of "pass every check", so the totals stay comparable). F-1: the renderer frames the body at each moment (`momentCamera`: 75% of the picture's larger dimension; a unit test holds every record to 70-80% at u = 0, 0.5, 1; for lying figures their length is what fills, since filling the height would push them off the sides); an analytic horizon (a 60 m floor fading with distance from the eye, the stage below the horizon line the same far colour) replaces the scalloped band; the arrow stays on its tracked point's path (at most 26 px beside it; it had been pushed up to 68 px and along its line, which put the row's at the foot plate). Demonstrations, still unchecked: Barbell Deadlift (three phase keys solved on this body, overMidfoot + touch shin/thigh + order knees→hips + neutral spine + sticking region), Romanian Deadlift (knees held at 17°, overMidfoot + touch + neutral), Plank (elbows under shoulders, forearms flat and parallel, wrists straight, one line). Audit before → after: pass every check 13 → 15 (Plank, Romanian Deadlift); penetration 153 → 152, contacts 63 → 62, clearances 50 → 50 (of 121 → 122: the deadlift's start is now standing high enough to be held to feet flat, and passes), limits 149 → 146; a script comparison over all 211 records shows no record that passed a check before fails it now. What this body forced, for the deadlift's own review: its arms are short against its legs, so the start comes out with the trunk 16° above level and the belly 7.5 cm into the thighs (its remaining fault); the back's angle cannot be held exactly until the bar passes the knees, so the knees lead (by u = 0.4 they have done most of their straightening, the back about 5%) and the arms swing back up to about 20° mid-pull to keep the bar on the legs; the Romanian deadlift stops with the bar a few cm above the knees, where the hips stop with the knees held. Tests: new `js/data/test/motion.test.js` (all of the above, the framing over all records, the arrow on its path, 4-2-1-1 lowering 4.0 s ± 0.05); one expectation changed: `collide.test.js` "Plank: the hand folded back through the wrist (D5)" now checks the plank as it was drawn (kept inline, so the detector stays tested) and adds that the plank as it is has no joint out of range. Related browser tests (ONLY="igure|3D|annequin|xercise sheet|photos|Photos"): 27 passed.

**3D figure: the camera is fixed for the whole repetition (v262, follow-up in the same pull request).** A camera that framed the body at each moment zoomed in and out within every repetition, which reads as the figure pulsing. `motion.js repCamera` now fits the union of the body's extent over the repetition (11 moments, plus what the hands hold) so that it fills 75% of the picture (height upright, length lying down), and the renderer recomputes the camera only when the view (turn, zoom) or the size changes. The framing test now measures the fill on that union (every record 70-80%, all inside) and adds that the camera is identical at u = 0, 0.5 and 1. As expected with a fixed camera, 119 of 211 records go under 70% at their smallest moment; the lowest is Barbell Deadlift at 41% (its start), then Olympic Squat and Barbell Full Squat at 46%.

## WP-1 (b): every page shows advice from the one decision engine — branch session/head-pages (v263)

- The pages no longer decide what to tell the person; they ask `js/engine/head.js` and draw the cards they drew
  before, from each signal's `src`, in the head's order. New `headOn(page)`: the lead first when it belongs to that
  page, then `headFor(page)`. Every signal has one page, so no advice is drawn on two pages and the lead tops one
  page only (the "one lead" of the brief; a lead drawn on its own across the app is WP-2's Today card).
- Coach (`views/coach.js forYou`): For you lists `headOn("coach")` — plan check findings, coach insights, the
  weekly check-in, the monthly review, the stress card — through `views/pcheck.js signalCard()`. A check-in's or
  review's card shows only the changes the head kept (`parts`); a balance change shows only when neither of its
  halves was put away, because its one button moves sets both ways. "Better now?" under the list still opens the
  stress card on request (`V.stressAsk`), since the person asked for it.
- Training (`views/train.js`, `views/home.js`): the lighter-week card (due or running), the missed-day card and the
  backup / weigh-in reminder are drawn only when `headOn("train")` has them, from their `src`. The reminder is the
  one housekeeping signal the head keeps for the day (rule 5), so with both due it now turns about by the date
  instead of always being the backup.
- Food: "your body needs" (`ui/bodyneeds.js`) draws needs-today / needs-week from the head; the Nutrition plan's
  "The coach suggests" and "Your macros add up to…" show only when the head keeps tg-suggest / macro-gap. The
  "Build my targets on {k} kcal" button under the goal shows only while the head keeps maint-learned (one calorie
  voice). The edit form's own "Fix it for me" and the empty plan's "Make your meal plan" are not advice and stay.
- Dock: `pcheck.js adviceCount()` is now the plan check findings and coach insights the head keeps (it was every
  finding and insight, contradictions included). Not `headNow().count` as the doc says: the dot is on the Coach tab
  and reads "Coach, N things to look at", so counting Training's backup reminder or Food's body needs in it sends
  the person to a page that does not have them, and two existing tests hold the dot to what the coach noticed
  ("the dock still counts all of them", "each set aside in turn"). The chat's "where am I" count is
  `headOn("coach").length`; the toast after a plan is used counts the plan check findings the head keeps.
- `render()` calls the new `headFresh()` once a screen, so the pages read the state as it is even after a change
  made without a save (several tests and some code paths do that; the old views read the state live). The head
  takes about a millisecond, and the old views already ran the plan check and the insights on every render.
- Priorities changed in head.js: Food's "The coach suggests" (tg-suggest) 61 → 33 and "Your macros add up to"
  (macro-gap) 36 → 24. At 61 the page's formula suggestion out-ranked the plan check's meal-plan finding and, worse,
  maint-learned, which says that very formula is off for this person (the head showed "The coach suggests 2,548"
  and hid "your log measures 2,000"). Now a page prompt speaks only when the plan check has no calorie voice. The
  seeded profile is unchanged by it (kcal-down at 70 wins either way).
- Removed, as the head now decides: `pcheck.js allAdvice / adviceCount / adviceList / adviceBody / pcAgain /
  adviceNote` (the severity sort and the dead Coach AI section), the deload/missed/backup/weigh-in tests in the
  views (`deloadDue`, `inDeload`, `missedNow`, `backupDue`, `weighInDue` calls), `bodyNeedsOf` in the view, the
  view's own suggestion/macro-gap decision. The engine functions the head wraps are unchanged.
- New rule 7 in head.js, `ruleLighter` (open question 4 of part a): several sources offering a lighter week on one
  day show as one. What offers one: deload-due / deload-on, the check-in's deload change, and the coach insights
  whose button is "Take a lighter week" (fatigue, falling, stall). One running wins, else Training's own card
  (deload-due), else the highest priority; the others go with why "lighter". The per-lift 10% drop (`deload`
  kind, "Got it") is not a lighter week. Unit tests (7) plus two for `headOn`. Open: when the check-in's deload is
  folded into Training's card, the check-in may say "Nothing to change" for that week while Training offers the
  lighter week; a line pointing to it would need new words.
- The cards the head draws carry a `data-k` (the reminder, the lighter week, the check-in and monthly cards, Food's
  two prompts and body needs, and each For you row by signal id), so `patch.js` takes away only the card set
  aside: before, removing the unkeyed reminder re-made the week rail under it.
- Seeded profile, before → after. Training: backup reminder + lighter week → the same. Coach For you: check-in
  (with "Under your range… Balance the volume"), "Your calories will not build muscle", "Some muscles get little
  training", "Bench Press has stalled", "Less training than your program has" → "Your calories will not build
  muscle", check-in (its days change only). Food plan: "The coach suggests" + "Your macros add up to 2,430 kcal" →
  neither. Food day: body needs → the same. Dock: 4 (plan check + insights) → 5 (everything the head has: the
  lighter week, calories, check-in, body needs, backup).
- Tests: five new browser tests ("Coach and Training: …", "Coach and Food: …"): the seeded profile shows nothing
  the head put away; one calorie suggestion across Coach and Food; a dismissal ("Not now" on the backup, "Not now"
  on a coach insight) takes only that card, keeps every other node, and the dock's count drops by one; Arabic RTL;
  offline after a reload.
- Existing tests changed, each because a contradiction is now resolved, none weakened:
  (1) "Plan check: a meal plan off its targets and a thin program…": the seed has a lighter week due, so the head
  holds back vol-low (rule 1). The test now asserts that (`headWhy("vol-low") === "recovery"`), then puts the
  lighter week off (`S.deload.snooze`) and goes on as before.
  (2) "Plan check (owner, 9 Nov review): a part asked for…": adding the side-delt exercise adds sets, held back by
  the lighter week due and the seed's calories under maintenance for the goal (rules 1 and 3); the test puts the
  lighter week off and sets the coach's suggested targets before checking, then goes on as before.
  (3) "Targets: one card says the target…": the suggestion shows when it differs *and* no other calorie voice
  speaks; when the head holds it back the test asserts why ("calories") and that a plan check calorie finding is
  live. With the seed, that is kcal-down on Coach, so the offer is no longer on Food (the brief's "one calorie
  suggestion across Coach and Food").
  (4) "Targets: goals save in place, the suggestion applies…": it saved 2,222 kcal on a build-muscle goal and then
  tapped Food's Use; at 2,222 the plan check's "will not build muscle" is the calorie voice (on Coach) and Food's
  offer waits. The test now asserts exactly that, then saves a target 20 kcal under the suggestion, where the offer
  is the one voice, and taps Use as before.

## Coach C-4: no wrong answers — several foods, events, the rate asked, written answers, no passages (v264, session/coach-answers)

- **Several foods in one message** (`js/ui/agent.js planLog`, new `planMany`, `foodFor`): "log 2 eggs and toast", «سجل ٢ بيض وعيش توست», "200g chicken breast and rice and a banana for lunch". The pieces are told apart (and, with, plus, on, +, commas, و, مع) before the filler words go (`rest()` had been removing "and", so the toast was lost), each matched to the food list on its own, with its amount and unit. All of them are shown before anything is logged and logged with one tap (`food.logMany`, which existed for a day told), with Undo. A piece with several close matches is asked about ("So far: Eggs 2 × large egg. Which food is “toast”?"), then the rest go on; "None of these" names it and goes on; a piece with no match at all is named in the confirmation ("“xyzzq” isn't in the food list, so it isn't in this"). Nothing is dropped silently or guessed; an amount not said is one serving and the confirmation says so. A comma between foods is now a separator (fold() had dropped it). A day told ending "…, log it" no longer reads "log it" as a food (`recap.js`). Arabic meal words with ل/لل ("للغدا") are the meal.
- **Written answers composed with the person's own figures** (`js/data/faq.js`, five entries, each written from the passages it cites; `{mine:1}` is where `chat.js FAQMINE` puts what is theirs): `tired-always` (sleep and food over the last week from the log; the textbooks' three checks: sleep 7–9 h, eating far below needs, the overtraining signs; "see a doctor if it goes on", the scope rule), `event-eating` (what is left of today from today's log and the targets, or the day's targets for another day; plan the day around it, lean protein, a smaller share of rice/bread/desserts, water over sugary drinks; any figure for a dish like that is an estimate; the week decides), `free-machines` (modalities: machines and free weights, pros and cons; machines → free weights as technique grows), `muscle-fat`, `loss-rate`. The understanding reads an event (wedding, party, buffet, restaurant, «فرح», «عزومة», «اتعشى بره»; not a party already eaten) and the rate asked with its numbers (`R.rate {kg, weeks}`: a month = 52/12 weeks, «شهرين», «شهر ونص», «اسبوعين», pounds, "a kilo a week").
- **The rate asked is checked** against the person's weight (latest weigh-in, else the profile) and the app's own band for losing (js/engine/body.js RATE, 0.5–1% of body weight a week): "5 kg in 4.3 weeks is about 1.2 kg a week. That's faster than the safe range at your weight (84 kg): 0.4–0.8 kg a week. At a safe pace, 5 kg takes about 6 to 12 weeks." Then the textbook's moderate deficit (500 kcal a day ≈ 3,500 kcal a week ≈ 0.5 kg of fat by its conversion). A goal that is not fat loss is said ("not a deficit yet") with a button to change it. "Your target is already set this way" (fatloss-how) now shows only when the goal is fat loss: on the seeded "build muscle" profile it had told a person in a surplus that their target was a deficit.
- **General exercise science, marked as such**: the knowledge base has nothing on whether muscle turns into fat, so a short new file `js/knowledge/general.js` holds four plain facts (separate tissues; muscle shrinks from disuse; fat rises only with intake above what is now spent; training rebuilds it), each marked "general exercise science, not the source", no figures; the answer says "the textbooks in the app don't cover it". Indexed by kbsearch, in sw.js.
- **No passage is an answer** (C-4 / C-4a's three kinds of result): the knowledge-base search answer (`know`, aKnow) is gone. Where no rule reads a message: "I'm not sure what you mean, so I won't guess. The nearest things I can do:" with three buttons: the closest written answers (`faqRank` ≥ 0.3), the area the knowledge search finds the words in, then What can you answer / today / what to eat. kbsearch still picks them. A "how things are" question ("does fat turn into muscle", "difference between") goes to its written answer when there is one, else the honest miss, never the person's figures.
- **The guard** (new pure `js/coach/guard.js`, run on every composed answer that is not a request or a safety reply): no knowledge-base record or mid-sentence fragment as prose; a question about one lift is not answered with another of the person's (what was said may fit more than one of theirs: "squat" is the logged Barbell Squat and the program's Hack Squat); a figure in a written answer must be in its entry's English (grounded by faq.test.js) or worked out for this person; a figure needs a source (an answer worked out from the log and plan says so when nothing more exact is set). A refused answer becomes the honest miss with the nearest offers. On the evaluation it refuses nothing now; it is the net for what comes later.
- **Layout**: the new written answers keep the contract's order (the answer, the person's evidence, the general guidance, one button, the source). Figures in an answer's paragraphs, lists and notes are now in `.num` like the lead's (they were plain text below the lead).
- "Not what I asked" is not shown under a clarifying question (it asks already).
- **Live chips while typing (C-4a) are not built**: running `understand()` on each keystroke, drawing chips above the field, disabling Send without a reading and the three nearest buttons before sending touch the field's handlers and every browser test that types; left for the next package.
- Tests: `js/coach/test/guard.test.js` (14 checks, in tests/coach.mjs and the runner page); understand.test.js: the event and rate readings with their numbers (8); two browser tests (several foods with Undo, the unclear one asked, the missing one named, no passage, the rate, no "Not what I asked" under a clarifying question; Arabic: three foods, a wedding with today's figures in .num, tiredness). faq.test.js holds the new entries to its rules; two examples moved between fatloss-how and loss-rate, overtraining's `need` takes "from training", metabolism's «وقفت انزل».
- Evaluation, before → after: all 421 → 433 of 434 (97% → 99.8%); answer stage 96.8% → 99.8%; safety 100% → 100%; request 97% → 100%, own-data 100% → 100%, knowledge 90% → 98.6%, statement 90.5% → 100%, correction 100% → 100%, out-of-scope 100% → 100%; English 97.2% → 100%, Arabic 96.8% → 99.5%. 12 items lost their `"today":"fail"` mark; no expectation changed. The one left, knowledge-001-ar «ازاي اعمل ديدلفت صح؟», opens the right exercise's guide (ديدليفت بالبار); it fails only on the spelling the item expects: not a wrong answer.
- Thirty fresh messages (15 English, 15 Egyptian Arabic, not in the set: several foods, events, rates, tiredness, odd questions), judged by hand: 26 right, 4 honest misses (a buffet's calories, the best gym in Cairo, the best footballer, «لو بطلت جيم شهر العضل هيروح؟»), 0 wrong.
- Related browser tests (ONLY="oach|hat"): 138 passed, 0 failed (after merging main at v263).

## F-3: 3D figure reviews 1 — Romanian Deadlift, Pullups, Incline Dumbbell Press (v265, session/figure-review-1)

**Three exercises prepared one at a time for the owner's review; none marked `checked`, the gate unchanged (`recordFor` still returns nothing for each: tested).** One commit per exercise. Each has a dossier `docs/figures/ex/<id>.md` (FIGURE-V3 2.8: technique sheet, its own safety rules each with a source — KB where `js/knowledge/` covers it, LIB the library's entry and instructions, GEN otherwise — joint angles at each key, must show / must never show, camera, what the body and engine forced, review state "Ready for owner review" and what to look at) and a test `js/data/test/ex/<id>.test.js` asserting each numbered rule over the repetition plus every audit check and the gate (shared helpers in `js/data/test/ex/measure.js`: joint angles, a centre of mass from Winter's segment table, the feet's outline; run by `tests/engine.mjs`). Review pictures (record view and opposite side at u = 0, 0.5, 1, an 8-frame strip and a 3 s GIF) are in the session's scratch folder, not the repository.
- **Romanian Deadlift** (`pull()` rdl branch): the bottom is now where the hips stop, 85° of hip flexion with the knees soft (GEN: hamstring length), found by stepping on hip flexion; the old solve for "bar 4 cm below the knee" never left its first guess (the path constraints set the pelvis, so it had no slope) and stopped at 62° of trunk pitch. Bar about 3 cm above the knee at the bottom; knees 17–23°; bar on the thighs and over mid-foot; centre of mass inside the feet; camera yaw 64, pitch 9 so the bar on the thighs shows. Building the record takes about 30 ms more than before (solving it took 0.3 s with a plain bisection, so the step is used instead).
- **Pullups** (`strictPullup()`, `TABLE` `strict:true`, grip 74 cm; Chin-Up and V-Bar Pullup keep the family's old record): keys at 0 / .075 / .15 / .55 / 1 each solved with the centre of mass under the bar (bisection on height: an arm that cannot reach the bar has no slope); a full hang (elbows 10°), the shoulder blades down first (engine `shrug` −4° → −16°, the body rises 4 cm with straight arms), elbows 90° at the sticking region, chin 2.3 cm over the top of the bar, trunk 22° back at the top (LIB: "torso back around 30 degrees"): upright, this body needs 160° of elbow and its face goes through the bar; legs fixed to the pelvis (no kip), feet relaxed (`toes`), spine neutral. The old record's bottom had the elbows bent 66° and its centre of mass 13 cm off the bar.
- **Incline Dumbbell Press** (`inclineDbPress()`, `TABLE` `strict:true`; the other dumbbell presses unchanged): bench at 35° placed under the upper back (the old left a 5 cm gap), forearms upright under the dumbbells at the bottom and within 12° all the way, wrists straight (hand along the forearm), elbows 50° out at the bottom and at most 70° while below the shoulders, blades held set (the clavicle lift a raised arm gets is taken off with `shrug`), dumbbells over the shoulders 2.9 cm apart at the top, elbows 12° short of locked, lowering 2 s against 1 s. The old record failed all four checks (dumbbells 4.4 cm into the chest, elbows 159°, forearms 83° off upright). What it could not meet: the 45–70° flare all the way up; with upright forearms and a path up and back, the elbows open to about 86° halfway (the upper arm then 37° in front of the trunk); the alternatives tried (forearms tilting 30°, dumbbells swinging toward the feet) are worse, so that rule is measured while the elbows are below the shoulders. Written in its dossier.
- Engine unchanged (`motion.js`, `skin.js`, `collide.js` untouched); new helpers in `moves.js`: `massCentre(J)`, `elbowBend`, `chinOf`.
- Audit (`docs/figures/AUDIT.md` regenerated) before → after: pass every check 15 → 17; penetration 152 → 151, contacts 62 → 61, clearances 50 → 49 of 122, limits 146 → 144; joint speed 8 → 8, slide 37 → 37. A script comparison over all 211 records: no record fails a check it passed before.
- Tests: architecture, engine (826), coach (784) pass; `node --check tests/regression.mjs`; browser tests ONLY="igure|3D|annequin": 22 passed, 0 failed.

**First three figures approved and shown (13 Nov).** The owner approved Romanian Deadlift, Pullups and Incline Dumbbell Press from their review pictures, with the choices as drawn (the RDL stopping about 3 cm above the knee, the pull-up's 22° lean and 74 cm grip, the press's depth and its elbows opening to about 86° halfway up). They are marked `checked` on their rows of `moves.js` TABLE, `{by:"owner", on:"2026-11-13", version}`, so the exercise sheet now shows their 3D figure; every other exercise still shows its photographs. The version is now enforced, as FIGURE-V3 2.6 asked: `records.js versionOf(name)` hashes the record exactly as the families build it, and `checkedOf` counts an approval only when its version matches, so any later change to one of these movements withdraws its approval until it is reviewed again (the per-exercise test then fails and says so). `markCheckedForTest` uses the real version. New unit checks: exactly these three are approved, and an approval against another version does not count. The dossiers record the approval.

## WP-2: Training opens on one Today card that leads the day — branch session/today-card (v266)

- New `todayPlan(iso)` in `js/engine/head.js` (no DOM): {state, session, lead, line, other, house, next, light, travel,
  food}. state is setup (no assessment), resume (a workout open), none (no training days), done, rest, light (a training
  day inside a lighter week), train (planned, not done), plan / past (another day picked on the week). lead is
  `headNow().lead` when pri ≥ 60; a lighter week already running is the card's status, not a lead. What may be said is
  ranked once: the lead, else the coach's fresher-day offer for today's session (engine/recovery.js swapAdvice, moved
  out of the view), else Training's own signals (the missed day), else the word on tomorrow (also moved out of the
  view). The first is the card's line; the next is the page's one other card; house is the one housekeeping signal the
  head keeps (rule 5). The view decides nothing: `train.js` no longer imports swapAdvice or headOn.
- Training, top to bottom: greeting and date; the Today card (`.thero2.tdc`, `data-k="today"`, `data-state`); the week;
  weight and steps; at most one other prompt card; the last run, cardio, your program; the housekeeping card at the
  foot. Prompt cards carry `data-prompt`; never more than two (other + house).
- The card: the session's name, its exercises by name (three and "+N", figures in .num), exercises and minutes, Start
  workout (or Resume; Done with the session's figures, View session and the next session; Rest day with "Next up ·
  Pull · tomorrow" and Train anyway; Nothing planned → Plan your training; nothing set up → Start the assessment). A
  lighter week or travel mode running is a status row inside it with End it. The lead is one line under a hairline with
  one button and its quiet Not now / Keep it as it is: "Time for a lighter week" + why → Start a lighter week
  (`data-deload="start"`, the existing handler); a plan check finding → its fix (`data-pcfix`); a coach insight → its
  button (`data-cofix`); the stress card → Open in Coach. A missed day or the fresher-day offer, when they take the line,
  keep their own wording and choices (the owner asked for Log it / Adjust / Skip), drawn flat inside the card with one
  main button and the rest as quiet text buttons.
- Moved or merged: the separate "Time for a lighter week" card (now the line; still drawn as a card only when something
  higher leads), the lighter-week-running and travel cards (status rows in the card), the resume card (the same card),
  the "Build my plan" reminder (the setup state of the card), the backup / weigh-in reminder (from first place to the
  foot), recoCard / aheadCard / missedCard (line or the one other card, chosen by todayPlan).
- Dismissals and a finished set go through render(), whose keyed patcher changes only the card: tested by keeping
  every node outside it across Start a lighter week, Not now, and a set logged in a workout left open.
- New string, with Egyptian Arabic: "Open in Coach". Everything else reuses existing entries. CSS: `.tdc*` in index.html,
  spacing and radius from tokens; the day's name sits `--s3` below its label so a thumb on it is not snapped to
  Change's 44 px hit area (Chromium's touch adjustment did exactly that once the card was the top of the page).
- Tests: head.test.js +13 (states, the line, the lead after a dismissal, light not a lead, done with next, resume, rest,
  another day without the line, setup). Four browser tests: the seeded profile's card and order with Start workout in
  view at 390×844 and 375×667 in both languages and the lighter week starting from the line with only the card changing;
  every state (train, nothing leading, light, rest, done, resume, missed, none, setup) in English and Arabic at 390×844
  and 320×640, main action in view, no overflow, figures in .num, no English left in Arabic, one tap reaching what it
  says; a profile that triggers every prompt (lighter week, missed day, backup, weigh-in) shows two prompt cards plus
  the line; a finished set and offline.
- Existing tests changed, none weakened: the four "Coach and Training" tests read the lighter week from the Today
  card's line (`[data-k="lead:deload-due"]`) instead of `.dlcard`, and the first now also asserts there is no separate
  card (the doc's acceptance). "Main tabs … a swipe": its Training drag started at y 650, which is now the week (it
  keeps its own swipe); it starts on the Today card's text instead.
  "Tomorrow follows today, live…": on weekdays its setup leaves this week's earlier days unlogged, so the missed day
  is the one other card and the word on tomorrow waits (before, all three cards showed at once). The test now asserts
  the missed day holds that place, skips it (and any next one), then checks the word on tomorrow as before.
- Review of #154 (amend):
  (1) Not set up is the card's whole content (setup) only when there is no workout open and no program with training
  days; otherwise the day is drawn as it is and "Build my plan · Start the assessment" is the card's line (before, a
  new profile's default Full Body day was hidden behind the assessment).
  (2) A rest day whose line moves a missed day to today no longer also offers "Train anyway · <next>" or "Add another
  session today": one offer a day. At 320 × 640 Move it to today is in view without scrolling (tested).
  (3) With the Next up line drawn, a rest day's meta is just "Recover." («ارتاح.»).
  Also: Arabic exercise counts in the card's headline (تمرين, تمرينين, ٣–١٠ تمارين, ١١+ تمرين; new keys "1 exercise",
  "2 exercises", "{n} exercises, eleven and up"; the existing "{n} exercises" is the 3–10 plural); «النهارده» for
  "Today" and "Done today" (the dictionary had «النهاردة» there and «النهارده» everywhere else); the nothing-planned
  name through t() (My program → برنامجي); a rest day with Train anyway no longer also offers Add another session;
  Done's View session is quiet so Next up reads as the message; the card's End it for a lighter week now asks first
  (confirm sheet, "End the lighter week?", act `deloadend`; the block card's own End it is unchanged, its test taps it
  directly).
- Prompt order (todayPlan): the assessment when not set up, then the head's lead (pri ≥ 60), the fresher day for
  today's session, Training's own signals (the missed day), the word on tomorrow. The first is the line, the next
  the one other card. The resume state drops the week strip and the program card on purpose: with a workout open,
  the card's Resume is the one thing to do (as before WP-2).
- CI on #154: "Drawings …" and "Dock with the swipe …" dragged across Training at y 650, now the week (its own swipe),
  so no tab came in. The page swipe from the card works (the "Main tabs" test drags from it); their Training drags now
  start on the Today card's text, as that test's does. Their Food and Coach drags are unchanged.
- Not done / open: `food` is returned (the day's kcal and protein targets) but not drawn: what to eat around the session
  is WP-5. A day taken off by hand ("rest" swap) has no Train anyway, as before.

## WP-3: the workout page, the flagship — branch session/workout-page (v267)
docs/NEXT-PHASE.md WP-3 (findings F-B2, F-B3, F-B4, F-B7). One glance, one thumb.
- Header (views/session.js vLogger): close · day and "Exercise n of m" (opens the list) · elapsed · ⋯. The coach
  button moved into ⋯ (sheets.js sessmore, first row). Segmented bar kept.
- Stage (new, `section.wexl.stg` data-k "stage", ~150 px): the exercise's 3D figure where it has passed its review
  (mannequin.js hasMannequin: today Romanian Deadlift, Pullups, Incline Dumbbell Press), playing, its pause button
  hidden on the stage; else its photograph from img/ex (kept with the app, so offline); else the drawn drill or the
  glyph thumb() falls back to. Never an empty box. Beside it the name (two lines at most), "Set 2 of 3", and the dose
  as one line, "12–20 reps · leave 3 · tempo 4-2-1-1" (doseLine; the three chips and their info icons are gone); a
  tap on the line opens the explanation sheet with both reserve and tempo (explain, k "dose", the existing texts).
  ⓘ and swap are two round buttons on the stage. The grid mirrors in Arabic (picture on the right); the picture
  is never mirrored. Class names wexl / ex-name / wexl-s kept for the tests that read them.
- Set card: weight, reps and steppers as they were; under them one line only, the plates for a barbell. Removed from
  the card: "Recommended" (the suggestion is the fields' value, marked Suggested), the new-range note, and last time.
  Last time is now the faint value of each set-list row not yet done ("Last time 60 kg × 8"; a row with no last time
  shows "now" or its planned value as before). The first-time / back-after-a-gap / AMRAP / plan cue lines moved under
  the set list (`.sl-note`, before the first working set only). "Next: …" moved under the set list.
- The RPE question about the set just done sits in the dock with the rest band and Log set (it was above the card,
  out of the thumb's reach, and pushed the card down).
- Readiness: Start (any data-startday with no workout open: the Today card, Begin Workout, the coach's Start, the
  day list) opens a sheet "How do you feel today?" with the five answers and Skip; an answer or Skip starts the
  workout and stores S.active.ready (0 for Skip), then the suggestion is drawn from it (recommend, unchanged). The
  question is gone from the workout page; the low-day note and "One set fewer" stay.
- Held sets (F-B3): an exercise measured in seconds (timed or loaded: the card's "Duration" test) has "Start 40 s"
  in place of Log set (the figure follows the field as typed). Tapping it counts down in the button with hold.js
  (the one timer; startHold takes a start time now): a fill across it, the seconds large, "Tap to stop". At zero the
  set logs at the target and rest starts (hold.js's tick and haptic, then logSet's); a tap while it counts logs the
  whole seconds held (at least 1). The start is kept on the open workout (S.active.hold {x, at, secs}); app.js
  resumes it after a reload or profile switch, and one that ended while closed logs the target. A long press (600 ms,
  finger still) logs as typed without the timer. Moving to another exercise stops a count without logging. A page
  guide "A timed set" (tour.js, key hold) says so once, the first time a held set's Start is on screen (after the
  swipe hint).
- Estimated maxes where the workout shows them are to the nearest 0.5 kg (1 lb) and called estimates (units.js
  fmtEst): the record toast ("New best estimated max: 78.5 kg"), the exercise sheet's "Best estimated max" (was
  "Best 1RM", 0.1 kg) and its session rows ("estimated max", was "1RM"). Formulas unchanged (Epley capped at 12, Σ
  w×r, recordIn).
- Patching: the set card's rows are keyed (sc-top, sc-g): the Suggested tag going away on a stepper tap used to make
  the patcher match the numbers' box to the tag's by position and rebuild both fields. The optional lines before the
  set list (exalt, painnote, daynotes, bwnote) are keyed, so one appearing (a swap) no longer rebuilds the list.
- Rest band at 320 px in Arabic ran off the screen (+30 cut): the clock shrinks with the width (clamp) and the gaps
  narrow below 340 px.
- Measured (Chromium, 390 × 844, first set of Barbell Bench Press): Log set's bottom 607 (237 px above the bottom;
  was 832); 375 × 667 whole without scrolling; controls before the first number: close, list, ⋯, ⓘ, swap (5) plus
  the dose line, which the doc's count does not treat as a control (it counted "7 plus three chip-info icons").
- Not done: one canvas for the page with the move swapped and a cross-fade (WP-8/F-x territory: mannequin.js builds
  one WebGL context per figure element, keyed by exercise); the stage slides with the pane (exswipe.js, PAGE) as
  before, and an exercise with a figure gets a fresh one.
- Tests: new "WP-3 workout page: …" (layout and control count; RTL stage and the figure; thumb reach at 390 × 844 and
  320 × 640 in both languages; node identity through a stepper, a set, the rest ticking, an RPE tap and a swap; the
  hold: countdown, zero, a tap, a reload, a long press; estimated-max precision; the guide).
  Changed expectations, none weakened: start helpers skip the new readiness sheet (`skipReady`); "readiness, pain
  flag…" and "Readiness: drained…" answer it on Start; "Feel today: Skip or an answer fades the question…" measured
  the in-page question fading, which no longer exists: it is now "Feel today: asked on Start in a sheet…", asserting
  the sheet, Skip, an answer and the low-day note; "How do you feel today?: …in the middle of its pill" measures the
  sheet's pills; the dose test reads the one line and the combined sheet; "how you feel is asked first" asserts no
  question on the page; "Logger: last time…" (both languages) reads the rows; the ⋯ test expects the coach first and
  no coach button on the page; the seven tests that opened the coach from the header open it from ⋯; the 375 × 667
  warm-up test checks Next sits under the set list (no longer in view on first open, as the doc asks); "Blocks: the
  first workout…" reads "leave 3" on the stage (was "3 in reserve" on a chip); "Live figure: the workout shows none"
  is now "…shows it on the stage" (F-B2 asks for it there), asserting the stage's figure does not turn; the Today
  card tests: Start's one tap reaches How do you feel today? (the workout's first step), and the "resume" setup
  skips it.
- Review of #155 (amend):
  (1) The held set's count keeps its digits alone in `.num` and the unit in its own span (`.hold-n` / `.hold-u`),
  in the view and in hold.js's repaint, so Arabic reads «25 ث» as the card does. (2) Its round icon is a stop
  (square), since a tap ends and logs the set; "Tap to stop" kept. (3) While the RPE question is asked it takes the
  log control's place in the dock (rest band above it): Undo is in its header for as long as "Set n logged" would
  have offered it, then Skip, which puts the question away and brings Log set back (V.rpeSkip). On a short phone
  (max-height 700) the dock packs closer; at 320 × 640 weight and reps stay in view while it is asked (new test
  "…at 320 × 640 the RPE question takes the logged pill's place…", which also checks the steppers scroll clear of
  the dock). Changed expectation: "Workout motion…" no longer has Next exercise under the question to glide up; it
  arrives when the question goes. Also: the weight and seconds steppers are disabled while a hold counts; the dose
  sheet's Tempo section has a section gap (--s5); the readiness sheet's "Low" is «تعبان» in Arabic (key "Low ", as
  "Back " is kept apart: the bare "Low" is also a stress level); the ⋯ sheet is titled "Workout" / «التمرين» (key
  "Workout ").

**Owner, 16 Nov: the week back above the Today card; no photograph on the workout stage (v269).** From the owner's screenshots. Training: the week ("This week", the seven days) sits again right under the greeting, above the Today card, where it was before WP-2. At 390 × 844 and 375 × 667 the card's main action is still in view without scrolling; on the smallest phone (320 × 640) it is now reached by a short scroll, and the every-state test says so instead of asking for it unscrolled. Workout: the stage shows a picture only where the exercise has a reviewed 3D figure (today Romanian Deadlift, Pullups, Incline Dumbbell Press); the photograph thumbnail and the drawn stand-in are gone ("done in a very unprofessional way, and looks odd"), and without a figure the name and the dose line take the stage's full width (`.stg-solo`). The photographs stay in the exercise sheet behind ⓘ. Tests changed: the page-order assertions (greeting, week, card), the WP-3 "a picture on the stage" check (now: none, and the text takes the width). Also: "Tomorrow follows today…" failed on Mondays (main too), because its week schedule only leaves a missed day before today later in the week; it is pinned to a Friday with clockAt.
## WP-4: the finish screen, and what happens next — branch session/finish-screen (v268)
docs/NEXT-PHASE.md WP-4. Finishing a workout now ends on a page, not the old "done" sheet.
- New `js/ui/views/finish.js` (`V.train="finish"`, a page under Training; in `sw.js` FILES). Routed from
  `train.js vTrain()` before the day views; it draws only — every figure comes from the summary
  `actions.js finishSession()` builds and from the stored session (`sessionById`). The summary lives in `V.fin`,
  memory only: a reload has none, so `vTrain` sends a finish route without it to Training (the session was saved
  before the page opened), which is the acceptance's "reload returns to Training without losing the session".
- In order, as the doc asks: the horse drawing drawing in behind a tick and "Full Body A — done" with the date;
  three figures (minutes/volume/sets, or for a day logged after the fact exercises/volume/sets) that count up
  (`motion.js countTo`, `data-count-to`); the records this session earned, each a row, the best first (only real
  ones, `lifts.js recordIn`/`recordsOfEntry`, the toast's own words via `formulas.js recordText`: estimated maxes
  to 0.5 kg and called estimates); Next time, one line per lift whose weight the next session will change; How hard
  was the session (and, inside a block, how the amount of work felt); Now, what is left of today's food target;
  the cool-down; Done; Edit and Share.
- Next time is the real suggestion, read now. New `lifts.js nextTimeIn(log,s,ctx)` / `formulas.js nextTime(s)`:
  it runs the same `recommendIn` the next session will, on the log with this session already in it, with no
  readiness answer (that is asked when the next workout starts and may still move the number). Only lifts whose
  weight changes are listed; a lift the finished session is not the latest of (a day logged afterwards for an
  earlier date) is left out, since its next suggestion follows a newer session; a step with no clean number (an
  estimate from a new range, a six-week gap, body weight, AMRAP) is left out. This replaces the old strict
  "top of the range on every set, by its own increment" (`progressionHint`) the summary carried: that could name a
  weight the suggestion then beat. The acceptance test logs a lift at the top of its range on every set, reads the
  Next time weight, then starts the next session and asserts the draft weight equals it exactly.
- Volume is Σ(weight × reps) (`sessionVolume`, unchanged); the test asserts the shown figure equals it. Nothing is
  invented: the food line reads `todayPlan().food` (new `kLeft`/`pLeft` on it, what is left of the target after
  what is logged, never below 0; `pLeft` null with no protein target), and shows nothing without a calorie target
  or on a past day. The card matches what Training's Today card then reads (Done, with the next session): both come
  from the head.
- Small changes patch, never rebuild: every section carries a `data-k`, so an RPE/feel tap changes only its own
  node (tested: the records card keeps its identity across an RPE tap). Done, a tab tap and back all reach Training
  (`resetNav` at finish; `findone` handler). The RPE and feel handlers read `V.fin` now, not the sheet's `V.sd`.
- The old `V.sheet==="done"` block in `sheets.js` is gone (its imports with it: mmss, sessionById, blockNow,
  STAR8, art, coolCard). `sharews` (Profile handler) reads `V.fin`, and drops the minutes from its share line on a
  past day (no duration). The cool-down's stretch how-to opens from the page: its exdetail back button (`exback`)
  closes the sheet and the finish page is underneath again (train.js ret `{close:true}`), replacing the old
  `ret {s:"done"}` that reopened a sheet that no longer exists.
- Strings through `t()` with Egyptian Arabic: "{d} — done", "Next time", "{w} next time", "You hit {n} on every
  set.", "You hit {n} on {k} of {m} sets.", "Now", "You have {g} g of protein left today.", "Today's protein
  target is met.", "You have {k} kcal left today.", "Today's calories are in." (reused: Records, Exercises,
  Duration, Volume, Sets, Burned, Distance, min, Done, Edit, Share, Log food, the effort/feel labels). Numbers in
  `.num`; design tokens only (new `.wfin-*` section/row styles in index.html); verified in RTL at 390 and 320.
- Carry-overs from the #155 review: (a) the RPE question's "· RPE" suffix is now a `.rpe-sfx` span hidden below
  360 px (`@media (max-width:359px)`), so it no longer wraps and leaves a dangling "·" on a narrow phone; it stays
  on one line at 390. (b) The dictionary keys "Low " and "Workout " still rely on a trailing space to stay distinct
  from "Low"/"Workout": `t()` has no context form (only the `tm()` special case for "Back"), so per the brief they
  are left as they are.
- Tests: three new browser tests before "Change workout judges…": (1) the finish page's figures equal the session's
  (volume Σ w×r) and the Next time weight equals what the next session suggests, Done returns to Training; (2) a
  real record row, the session RPE kept and its card not rebuilt by the tap, the food line reading the protein left,
  the Log food button to Food, and the Today card then reading Done with the next session; (3) Arabic/RTL — every
  string translated, figures in `.num`, Done on the page, and a reload returning to Training with the session kept.
  `tests/architecture.mjs` EMBEDS gains `train.js → finish.js` and `finish.js → warmup.js` (the finish page embeds
  the cool-down, as the workout page does).
- Existing tests changed, none weakened, each because the finish is a page now, not a sheet: the Cool-down test
  reads `V.train==="finish"`/no sheet and taps `.wfin-done` on the page (was `V.sheet==="done"` / `#sheet
  .wfin-done`); the past-day test reads `V.fin.past`/`V.fin.mins` and the page's `.wfin-stats` (Exercises, not
  Duration) in place of `V.sd` / `#sheet`. The record-toast test, the "too easy"/"answering again" block tests and
  the readiness/effort test needed no change: `.wfin-rec`, `[data-srpe]` and `[data-sfeel]` are on the page as they
  were on the sheet.
- Review of #156 (amend, still v268: main has not moved):
  (1) The stat labels' "kcal" and "km" go through `t()`. (2) The record toast of the last set no longer sits over the
  finish page it lands on (finishSession takes away a live toast; the Records row says it). (3) The title's dash is
  bound to "done" / «خلص» with a no-break space (key "{d} — done"), so at 320 in Arabic it no longer ends a line.
  Also: Next time shows the arrow and the weight only (the header says "next time"), the reason line kept, the down
  arrow neutral (--dim); the cool-down sits above the food line, now titled "Food today" / «أكل النهارده» (the stray
  duplicate "Now" key I had added is gone; "{w} next time" removed).
  Edit and return: Records and Next time were the finish's, stale after an edit; `sesssave` now reads them again
  from the edited session (new `formulas.js recordsOfSession`, `nextTime`), the figures already were. A finish page
  whose session was deleted lands on Training. Tested in "…a record row…": the record set edited to 50 kg drops the
  Records row and the volume reads 500.
  Lighter week: `nextTime` asked `inDeload()` of today, so a session finished on a lighter week's last day listed
  every held lift as a step down although the next session is full. It now asks of the next training day (new pure
  `lifts.js lighterOn(iso, deload, planned)`, `formulas.js nextTrainDay`). Unit tests in lifts.test.js (5).
  docs/NEXT-PHASE.md WP-4 item 3 now says Next time is the next session's actual suggestion, up or down, with its
  reason.
- Follow-up (open): a context form for `t()` (e.g. `t(key, ctx)` looking up "ctx|key") to replace the
  trailing-space keys "Low " and "Workout " (and "Back " under `tm()`). Until then, add no more such keys.

## WP-5: food and training as one plan — branch session/day-fuel (v270)

docs/NEXT-PHASE.md WP-5 (findings F-C1, F-C2, F-C3). The rule first, kept: the day's calories and macros are the same
on a training day and a rest day (Mifflin-St Jeor × activity already counts training; the knowledge base has no cycling
method). Only timing and emphasis inside the same targets change. No formula changed; no target is written.
- New `js/engine/dayfuel.js` (pure, in PURE in tests/architecture.mjs and in sw.js). `usualStart(weekday, sessions)`:
  median start (local minutes) of the last six finished sessions on that weekday, else of the last six on any day,
  else null. Read from `S.sessions[].started`, stored nowhere, never asked. A session logged afterwards (started at
  noon, no active time) does not count. `dayFuel(now, {plan, sessions, goals, eaten, water, days, needs})` gives at
  most three notes, each {kind, key, vars, more, source, book, at}:
  - before (2 h before the usual start until it, a session planned and not done, a lighter week's included): the
    sentence "Training at about 18:05 — carbs and water before it." and under it, on Food, the two paragraphs of
    `js/data/faq.js` "pre-workout" by their own text keys (the 400–600 ml is said there only). source pre-workout,
    "From the textbook". The time is to the nearest 5 minutes ("about").
  - after (finishing until 2 h later, by the session's last set): "You trained — 80 g of protein left today." (or the
    target met). The knowledge base's after-training protein guidance has no figure for training for muscle: the
    anabolic window is "24 hours or more"; the 0.3 g/kg an hour (nutrition-principles performance.timing) is for
    sport and several sessions a day, and the same passage says total protein over the day matters more for muscle
    gain. So, as the doc says for that case, the note says only what is left of today's target. source post-workout,
    "From your log and plan".
  - rest (a rest day): "Rest day — the same targets: 2,500 kcal and 150 g of protein.", with "Your targets already
    count your training, so they stay the same on a rest day." source app-targets.
  - behind (any time): Food's body needs as before (needs.js bodyNeedsOf via the head's needs-today signal), its
    headline and figures unchanged.
  A lighter week says nothing about food. `leftOf(goals, eaten)` is the one "what is left" (never below 0, p null
  without a protein target); `todayPlan().food` now uses it.
- Head (`js/engine/head.js`): `todayPlan().food` (today) also carries notes, note (the lead), line (its sentence,
  new `fuelLine(note)`) and usual. It is the one wording read by Food, the Today card, the finish page and the coach.
- Food (`js/ui/bodyneeds.js`): the body needs card is the day's fuel card (`.ffuel`, `data-k="fuel"`): the timed note
  or the rest day leads it (`.ffuel-l`, its sentence, the textbook's paragraphs, the source line), then what is behind
  as before (`.fneed` only when something is behind, so "no card at 9:00" still holds on a training day).
- Training's Today card: one line at its foot (`.tdc-fuel`, a button to Food) with `todayPlan().food.line`, on a day
  to train, done, or rest (behind adds its "+n g to go"). Not while a workout is open.
- Finish page: "Food today" says `food.line` (just finished: the after note). Without a protein target it keeps the
  calories-left line it had.
- Coach: "pre-workout" and "post-workout" in faq.js get `{mine:1}`; chat.js FAQMINE adds today's sentence (the before
  note, or the session still ahead at the usual time; the after note, or the protein left after one done today).
- Food's ring (item 4, F-C3): when the head keeps a plan-check calorie finding at pri ≥ 60 (kcal-up, kcal-down,
  kcal-steep, kcal-off, deficit-volume, phase, surplus-low), a caption under the ring (`.fring-sig`) says it in at most
  five words ("Under what building needs") with the finding's own fix button (`data-pcfix`, "Use 2,900 kcal"). Not
  protein (not calories) and not meals-off (the plan against the targets, not the targets against the goal).
- Words: 14 new keys with Egyptian Arabic; number and unit, and the word before a dash, bound with a no-break space.
  No trailing-space keys.
- Tests: `js/engine/test/dayfuel.test.js` (in tests/engine.mjs): usualStart 18:05 from 18:05/17:50/18:20 Tuesdays,
  the fallback, no history → null, a past-logged session ignored, only the last six; 16:30 Tuesday → before, 15:30
  and 18:10 → none; 19:30 after finishing at 19:10 → after with 150 − 70; two hours later none; rest → neither, plain
  targets; every note's source is a faq entry and its words have Arabic; before's paragraphs are pre-workout's keys
  and carry the 400–600 ml, the note's own sentence no figure; targets equal before and after. head.test.js: the
  line is fuelLine's; finished five minutes ago → after with 150 g; S.goals unchanged; rest day line; another day no
  notes. Browser (6, clock pinned to Tue 17 Nov 2026 with `clockAtTime`, seed sessions started at 18:05): before on
  Food and the Today card, the same sentence, textbook line, 400–600 ml; after on the finish page, Today card and
  Food, S.goals unchanged; rest day on both; the coach's pre-workout answer holds the sentence and the textbook's;
  the ring's caption and its fix clearing it; Arabic/RTL with the time in .num.
- Changed expectation: "Today card: every state…" counted every button in the card for "missed on a rest day: Move it,
  log it and Skip only"; the card's food line is a button now (to Food), so the count leaves out `.tdc-fuel` as it
  leaves out Change. No workout offer was added, which is what that check is about.
- Open / doubts: (1) the before note's own sentence ("carbs and water before it") is the app's summary of the
  pre-workout entry, without its "long or hard training" qualifier, which follows in the entry's own paragraph on Food
  only; the Today card shows the sentence alone. (2) The after note shows no textbook guidance (no figure applies, see
  above); the 20–40 g per meal (faq "meals") is not after-training guidance and was not used. (3) Rest and behind cite
  "app-targets" (how the app sets targets), since their figures are the person's own. (4) The Today card now carries
  one more line on most days; at 320 × 640 the main action stays in view (the Today card test passes).
- Review of #158 (amend, still v270 unless main moved):
  (1) The before headline keeps the textbook's qualifier: "Training at about {t} — water before it; carbs if it's long
  or hard." / «تمرينك حوالي {t} — مية قبله، وكارب لو التمرين طويل أو جامد.», one key, the coach's answer included.
  (2) The usual time is said to the nearest 15 minutes (`aboutTime`; the engine's value stays the median minute), and
  there is no before note with fewer than three timed sessions behind the usual time (`usualOf` gives the count;
  `MINTIMED`, also in the coach's fallback). Unit tests for both.
  With that gate, usualStart now falls back to every weekday when the weekday has fewer than three timed sessions
  (it was: only when it had none). Otherwise anyone on a rotating schedule, with one or two sessions per weekday in
  the last weeks, would never get a before note. The doc's example (three Tuesdays → 18:05) is unchanged; the unit
  test "Thursday has its own time" now gives Thursday three sessions.
  (3) Food after training with protein behind shows only the behind section (no "You trained — N g of protein left"
  above it); with protein on course the after note leads Food. Finish and the Today card keep the after line.
  (4) The rest note is no longer at the Today card's foot (the card already says "Rest day"); it stays on Food. The
  card's foot shows the first other note (before, after or behind) in its own sentence (fuelLine).
  Owner's lead: the pre-workout entry's carbs paragraph (glycogen used overnight) is shown only for a usual start before
  12:00; later sessions get the rest of the entry. Also: «سعرة» for kcal in the strings added here, «عجز السعرات كبير
  أوي», the after note's source app-targets (its figure is the plan's). Browser tests changed to these expectations
  (18:05 → said 18:00; the Food-after check now asserts no duplicate, plus a protein-on-course case; the rest check
  asserts the Today card does not carry it).
- Follow-up (open): the older behind-section food tiles (`.fneed .fsug`) are cramped in Arabic at 320 wide (three
  tiles, names wrapping to three lines). Not changed here.
**Tab swipe: the page that came in no longer jumps back and comes in twice (v271).** Owner, 16 Nov: "when you swipe from train to food then back to train, it flashes, and bounce". Recorded frame by frame: as a swipe lands, the copy of the page that came in is kept over the real page until the real page's pictures on screen are decoded (up to 200 ms; only pages with pictures, so Training and not Food). `transit.js entranceGo` played every animation under the copy to start its entrance, and that included the copy's own slide, already finished and holding its last frame: played again, it started over from where the finger let go (x = −201 px in the recording) and slid in a second time while the real page waited hidden. `entranceGo` now plays only what was held (paused); a finished animation stays at its end. New browser test "Main tabs, landing…" records every frame of Training → Food → Training and fails without the fix (`[-201]`). The same helper serves the plan tabs' swipe and the back swipe, which had the same fault in waiting.

**Rollback to v269's code, as v272 (17 Nov).** Owner, 17 Nov, on the iPhone: Safari's "A problem repeatedly occurred" on the app; "it keeps loading and restarting whenever I click on train, it restart suddenly … when I am simply swiping in the internal pages". That page is what Safari shows when the page's process has died more than once. It could not be reproduced in Chromium (memory, DOM size, idle CPU and pictures were all measured on main and are small; the owner's situation, a Mon/Wed/Sat program with missed days on a Tuesday, renders without an error), and WebKit cannot be installed in this environment (the download is blocked). The timeline is the evidence: the owner used v269 for hours on 16 Nov and reported only the swipe's bounce; the crashes were reported after v270 (#158, food and training as one plan: `js/engine/dayfuel.js`, the Today card's food line, Food's fuel card and ring caption) and v271 (#159, the tab swipe's landing: `transit.js entranceGo`) went out. Both merges are reverted here, so the code is v269's exactly, released as v272 so every phone takes it. Neither stored anything, so no data changes. Not re-landed until the cause is known: the owner is asked for the note under Settings › About (js/ui/crashnote.js keeps what was tapped last before a restart nobody asked for, and any script error), and WP-10 (WebKit in the test suite) moves to the front so this class of failure is caught before a release.

**Stability: no live blur on the page, no eager neighbour pictures, no double slide (v273, 17 Nov).** Owner, 17 Nov: Safari's "A problem repeatedly occurred" on the iPhone, the app restarting on Training and while swiping inner pages, photos flashing. Driven in WebKit on GitHub (a temporary probe, PR #161: 30 rounds of tabs, plan tabs and scrolling at v269, v271 and v272), no version crashed or threw, so the code does not fail: the page is ended for what it costs the phone. The costs found: (1) every card, button, chip and field on a page blurred the ground behind it live (backdrop-filter): on Training nine layers covering about the whole screen, doubled while a swipe carried a copy of the next page beside it; on an iPhone each is an offscreen buffer at three times the pixels, redrawn whenever anything under it moves. Inside #app and its swipe copies there is no live blur now; the cards keep their tint, rim and top highlight on a thicker fill (`--card-fill`: the theme's card colour mixed 45% toward its solid surface; Sage light has its own, lighter, for its gold and green type), so they still read as glass, and the dock, the coach's button, sheets and toasts keep their blur. Screenshots before and after show the cards unchanged to the eye; the profile button keeps its fill. (2) After every paint, both neighbouring pages were built ahead for a swipe and all their pictures fetched and decoded; now the pictures are fetched and decoded only for the copy a finger is about to bring in. (3) The swipe's landing replayed the copy's finished slide (v271's fix, kept: `transit.js entranceGo` plays only what was held). Tests: "No live blur on the page" (none inside any main page; the dock still blurs) and "Main tabs, landing"; the two glass tests ("Themes: each place…", "Surfaces…") now ask for tinted glass with no live blur instead of a blur, which is the change itself. Contrast passes in every look. Not released with this: food-and-training (#158) and the first-run work stay off until this release has been on the owner's phone.

**WP-10: the iPhone check on every pull request (17 Nov, no app change).** Owner, 17 Nov: v273 "working well now"; continue the roadmap "without ruining the app stability". `tests/stress-webkit.mjs` (from the probe, #161) is now a permanent job, "App in WebKit (iPhone check)", in `.github/workflows/tests.yml`. It drives the app in WebKit the way the owner uses it (20 rounds of the main tabs, Training's and Food's plan tabs, scrolling; animations on; the service worker allowed) and fails on a page crash, a script error, a full reload, or a main page heavier than its budget: more than 4 live blur layers drawn (now 2, the dock and the coach's button), any picture decoded inside a page copy that is not on the screen (the swipe's built-ahead copies; the run makes no finger swipe, so each is wasted; the ground's own picture readied for its cross-fade is not counted), or more than 6000 elements (now under 400). Proven both ways in Chromium locally (`ENGINE=chromium`; WebKit cannot be downloaded here): v272 fails (9 blur layers on Training, Coach and Progress; pictures built ahead on Food and Progress), v273 passes. Every later work package, food-and-training's re-landing first, must pass it before it merges.

**Food and training as one plan, re-landed (v274, 17 Nov).** Owner, 17 Nov: v273 "working well now"; continue "without ruining the app stability". #158 (WP-5, `js/engine/dayfuel.js`: the Today card's food line, Food's fuel card, the ring's caption, the coach's eating-before-training answer, the finish page's sentence) was pulled in v272 while the crash's cause was unknown. The cause is now known and fixed (v273: live blur inside pages, pictures built ahead for a swipe), and #158 added neither: it brings no blur of its own (v273's rule removes any inside #app), no pictures, and stores nothing. Re-landed by reverting the revert (8b7d106) onto main; one change on top: `.ffuel`, Food's fuel card, joins the `--card-fill` list so without blur it reads as thick as the cards around it. The iPhone check (WP-10) passes with it locally in Chromium: blur 2, no pictures built ahead, Training 347 elements and Food 368 (from 338 and 351). #159 (the tab swipe's landing) is not re-landed: its one fix was already kept in v273.

**First run (WP-6, v275, 17 Nov).** Built on 13–16 Nov, held through the rollback, now merged with main (v274) and finished. A person who is not set up meets three welcome cards that swipe (wall / plate / coach drawings, no photographs), a language switch in place, Build my plan and I have a plan already (the copy-in sheet; `S.prefs.welcomed` "plan"/"import"). In the first-run assessment there is no dock and no coach button (render.js body.focus, coachfab.js) and no back arrow on question 1; three named steps sit over the bar (You · Your week · Your body); fields are checked inline under themselves (`#as_err`, aria-live polite, aria-invalid; no toast); number fields use the app's keypad (keypad.js) with Next kept above it; the build screen runs the engine one call at a time (views/assess.js STAGES, handlers/coach.js firstBuild) and says a line per call. The Today card's "Build my plan" line gets a quiet Not now (`S.setupLater`, a week; head.js todayPlan). Nothing it adds blurs or loads a picture. Tests: head.test.js +2; three "First run…" browser tests; "Audit … out of range" reads `#as_err` and asserts no toast; "Assessment: first run…" waits for the build screen. The related browser tests pass 21/21; engine 916, coach 784, architecture pass. Screenshots in English and Arabic checked (RTL, dots reversed). Held from release until the owner confirms v274 on the phone.

**WP-7, step 1: the design system written down and guarded (v276, 17 Nov).** No visible change. `docs/DESIGN-SYSTEM.md` names the tokens (spacing, one radius per size, the seven type steps, colour from theme tokens only, no live blur on a page), the four motion speeds and two curves, the component set with the classes each folds in, and how a page moves onto it (one page per pull request: Progress, Coach, Food, Training, Profile, plan pages, sheets; screenshots before and after in both themes and both languages). `:root` gains `--m-quick` 200, `--m-move` 380 and `--m-page` 520 (= transit.js PAGE.ms); nothing uses them yet, and the old `--m-*` names keep their values until their page moves. `tests/design.mjs` (in the unit job) is a ratchet: it counts radii written in px, transition and animation times written in ms/s (the sky's 60 s drift and a pulsing dot allowed), raw # colours, and --m-* duration tokens, and fails above the ceilings (today: 174, 57, 382, 18); each migration lowers them. It also fails if a speed or curve is missing or --m-page is not PAGE.ms.

**WP-7, step 2: Progress on the design system (v277, 17 Nov).** Progress's card (`.pgcard`) takes the set's shape: radius `--r4`, padding and the gap below it `--s4` (was `--r3`, 20 px, `--s3`). Its section headers (`.pglbl h2`: Highlights, Milestones, Recent workouts…) are the set's header, sentence case, 17 px, display weight 800, in `--text`, not the 11 px tracked small caps. Its pill-shaped bars (share, track, body key) read `--rpill` and its thumbnails `--r2` instead of the same values in px; the milestone shine drops its hard-written fallback time. `.pgbars` columns keep their 3 px corners (no token that small; left for the step that settles small radii). Found while comparing: in the light looks a secondary button on a card was white on white with a white rim and read as plain text (Progress's Apply; every page has such buttons); `.btn.g` there now takes `--accent-edge` as its border. Screenshots before and after, dark and light, English and Arabic, compared: only the headers and that edge change. `tests/design.mjs` ceilings lowered: radius 168, duration 56. Progress, contrast, glass and blur tests 18/18; the iPhone check's weight is unchanged.

**WP-7, step 3: Coach on the design system (v278, 17 Nov).** "Ask your coach" over the question chips was the small-caps label (`.cask>.shk`) standing outside a card; it is the set's section header now (`h2.tsec-h`). Every page's section header (`.tsec-h`) is 17 px, the set's size (was 18; Progress's `.pglbl h2` became 17 in v277). Found while comparing: in "Your coach", "Take the assessment again" carried `.crow`, a standalone card style, inside the list's own card, so it drew as a card in a card with a band above it (v273's thicker fill made it plain); it is a plain `.srow` in the list now, and the `.crow` rules, used nowhere else, are deleted. The test that found that row selected `.crow[data-setup]`; it selects `.sg-list [data-setup]`. The week bar's corners read `--rpill`. Screenshots before and after, dark and light, English and Arabic: only the header and the list change. `tests/design.mjs` radius ceiling 166. Coach, Training, contrast, glass and blur tests 127/127.

**WP-7, step 4: Food on the design system (v279, 17 Nov).** Food's section header reads "Today's meals", sentence case like every other (the key in js/i18n/dict.js renamed with it; the Arabic is unchanged). The macro dots and bars read `--rpill` and the large food picture `--r4` instead of the same values in px. Its other headers were already sentence case. Screenshots before and after, dark and light, English and Arabic: identical but for that word. `tests/design.mjs` radius ceiling 162. Food, meal, water, contrast, glass and blur tests 63/63.

**WP-7, step 5: Training on the design system (v280, 17 Nov).** Every exercise picture, in every list (`.thumb`, the library rows, the workout's next-up, the warm-up, the program rows), has one corner, `--r2` (12 px); they were 8, 10 and 12. Training's pill-shaped bars and round buttons (week bar, theme preview, the schedule's double day, the close button) read `--rpill` instead of half their height in px. "Bodyweight & No Equipment" reads "Bodyweight, no equipment", sentence case (key renamed; Arabic unchanged). The tour's fade and card entrance take `--m-quick` and `--m-move` on the page curve; its looping ping joins the allow-list in tests/design.mjs. Training's home before and after, dark and light, English and Arabic: unchanged to the eye. Ceilings: radius 146, duration 53. Training, workout, library, tour, exercise, contrast, glass and blur tests 127/127.

**WP-7, step 6: Profile on the design system (v281, 17 Nov).** Profile's group headers (`.sg-h`: Settings, People, Your data, Help; also the chat history's day headers) are the set's section header, sentence case, 17 px, display weight, in `--text`, not 11.5 px tracked small caps (12.5 px in Arabic, where they were hardest to read). The rows' icon tiles (`.srow .gtile`, Profile and Coach's lists) and the settings preview cells take `--r2` (were 10 and 12 px). The profile picture's slow orbit joins the allow-list in tests/design.mjs. Screenshots before and after, dark and light, English and Arabic: only the headers change to the eye. Ceilings: radius 144, duration 51. Profile, settings, history, about, backup, contrast, glass and blur tests 40/40. With this every main page is on the set; next are the plan pages and the sheets, then deleting the old names.

**WP-7, step 7: radius tokens across the rest (v282, 17 Nov, no visible change).** Every border-radius in the stylesheet written in px that equals a token (8, 12, 14, 18, 28 → `--r1`…`--r5`; 59 of them) or is a pill (half the rule's own height, or 99 px and more → `--rpill`; 38) reads the token now: plan pages, sheets, the workout, the chat. Proven identical: every drawn element's four computed corner radii on Training, Food, Coach and Progress, English and Arabic, are the same before and after (0 differences in about 1,600 elements). Two transition times that equalled a speed exactly (200, 380 ms) read it. The 48 radii left (4, 10, 20, 22 px and the like, and corner-specific ones) and the 49 times left (the splash, the drawings, spinners, pulsing dots, the chat's entrances) differ from every token: moving them changes what the owner sees or feels, so each is a decision for the step that settles them, not this sweep. Ceilings: radius 48, duration 49. Contrast, glass, blur, sheet, keypad and program tests 65/65.

**WP-9, step 1: the Arabic dictionary on demand (v283, 17 Nov).** `js/i18n/dict.js` was 403 KB: the whole Arabic table, and it imported the coach's answer bank and the cues to merge their Arabic in, so every start, English or Arabic, fetched and parsed it before the first screen. The table and those merges are `js/i18n/ar.js` now; dict.js is under 1 KB: `t()`, `tm()`, `loadArabic()` and `arabicReady()`. `t()` stays synchronous (until the table is in, a key is its own English). `render()` (js/ui/render.js) draws nothing while the language is Arabic and the table is not in: it loads it and draws when it lands, so boot, the Settings switch, the welcome's switch, the coach's "switch to Arabic" and any code that sets the language all wait without each doing so, and no Arabic user sees an English frame (checked: the first frame of an Arabic start is Arabic). The chat answers an Arabic question in Arabic in the English app, synchronously, so it brings the table in when the phone is idle after the first screen (requestIdleCallback, or 2 s). No module calls `t()` at load time (checked), so nothing captures English early. `sw.js` precaches ar.js, so offline is unchanged. Measured, cold English start without the service worker: 4,348 KB before the first screen → 3,939 KB, about 0.68 s → 0.51 s here; ar.js follows when idle. The dayfuel engine test reads ar.js for its Arabic check. Language, RTL, chat and offline tests 52/52.

**WP-9, step 2: the coach chat on demand (v284, 17 Nov).** `js/ui/views/chat.js` and what only it pulls in (`js/ui/agent.js`, `js/coach/understand.js`, reconcile, recap, guard: about 330 KB, 6 modules, measured on the import graph) no longer load before the first screen. `js/ui/chatload.js` brings them in when the phone is idle after it (requestIdleCallback, or 2 s; then the coach's matchers are warmed, as `warmCoach` did at boot), or at once when something needs them sooner. The panel (js/ui/coachfab.js syncCoach): opened before the chat is in, it waits for it once and opens as it always does. The Coach page's question chips (`chatq`) and anything sent as typed (`sendText`, js/ui/handlers/common.js) wait for it. A message's buttons exist only once it is in. The chat history sheet, an InBody reading and the full-screen chat (`V.chat`) draw a placeholder and the app draws again once it lands (`wanted()`, `onChatIn(render)` in app.js), once. The suggested questions (`ASK`) moved to `js/ui/ask.js` so the Coach page draws its chips without the chat; chat.js imports and re-exports them. Both new modules are precached (sw.js), so offline is unchanged. The engine's own knowledge files (plan, conditions, phases, zones, the day's fuel) are needed at start and stay. Measured, cold English start: 3,939 KB before the first screen → 3,617 KB (4,348 KB before WP-9). New test "Coach chat on demand" (idle never comes, so only the on-demand path can load it): the first screen did not fetch the chat; the panel opens with its chips; a Coach-page chip asks and is answered. Chat, coach, InBody, history, ask, offline and Arabic tests 150/150; the iPhone check's weight unchanged.

**Restart notes say the release and when the app stopped (v285, 18 Nov).** Owner, 18 Nov, on v284: "The app is stable, but is it normal to see this message?" — Settings › About showed three "Unexpected restarts": two from the night of 17 Nov at 2 AM (the crash v273 fixed) and one at 8:53 PM on 17 Nov "after tab=train". The note is right that each was a real end of the page while it was on screen (a trace is wiped by pagehide and by going to the background, and update reloads go through pagehide), but it could not say on which release it happened, and the time it showed was the next launch's, not when the app stopped. js/ui/crashnote.js: each tap's trace carries the version (`v`), and while the app is on the screen its time is refreshed every 15 s (`s`, one small localStorage write); a note keeps both (`v`, `seen`). About shows when the app was last alive, the version and the tap before; notes kept before this release show what they have. A "Clear these notes" button (`data-crashclear`, handlers/profile.js) empties them, so a new one stands out. The restart test checks the version and the last sign of life are kept and shown, and that clearing removes the section.
Also in v285: Contrast (Sage, light) failed on 18 Nov on the Coach page: the count beside "For you" ("2", 13 px, `.tsec>.libn`) is white with the halo, like the headers, but it sits at the right edge where the Sage photograph is lightest: 3.8:1. It appears only with two or more cards for you, so it depended on the day. In Sage light it now sits in a pill of the accent (`--accent` / `--onAccent`), like the cards' badges. The three contrast tests pass.

**WP-9, step 3: the 3D figure on demand (v286, 18 Nov).** `js/ui/mannequin.js` and `js/data/mannequin/*` (the moves table, motion, rig, mesh, skin, kit, records…: 248 KB measured on the import graph) no longer load before the first screen; the start graph is 2,902 KB → 2,657 KB. The pages call `js/ui/fig3d.js`: `hasMannequin` and `fig3dHtml` (the same markup) answer from `js/data/mannequin/approved.js`, a short list of the exercises whose figure is checked (Romanian Deadlift, Pullups, Incline Dumbbell Press), and `syncFigs()` (each render) loads the drawing once a figure is in the page and hands it on; the stills show until the figure is live, as before. `js/data/exercises.js` reads the same list for its stills gate. An engine test (`data/test/approved`) fails when approved.js and records.js isChecked disagree, so an approval, or a record changed after one, is written there in the same pull request. `records.js markCheckedForTest` marks approved.js too, so the browser tests drive the path the app uses. mannequin.js keeps its own fig3dHtml for the offline tools. New modules precached. Figure, stage, sheet and picture tests 54/54; engine 917.
**WP-9, step 4: the page photographs at a phone's size (v287, 18 Nov).** The five large grounds (img/page-home, training, workout, progress: 941 × 1672; coach: 941 × 1350) are 780 px wide now (two pixels to a point on a 390-point phone), JPEG quality 70, progressive: 322 → 191, 294 → 176, 255 → 157, 300 → 162, 197 → 123 KB (1,368 → 809 KB together). Each decodes to about 4.3 MB on the phone instead of 6.3. Compared at the phone's three pixels to a point under the veil, Training's top: no visible difference. Only the current page's picture is fetched at start already (measured: page-home alone on a Training start). The food, profile and warm-up pictures were already small and stay. They are precached in the versioned cache with cache:"reload", so the release brings the new ones. tests/design.mjs now also fails a page photograph wider than 800 px or over 200 KB (proven: the old page-home fails it).

**WP-9, step 5: the start's budget (18 Nov, no app change).** New browser test "Lighter start (WP-9)": a first launch, the cache empty and the idle work held back (requestIdleCallback never comes, so the chat and an English app's Arabic table stay out), may fetch at most 212 files and 3,570 KB before the first screen: 10% above what WP-9 reached (193 files, 3,243 KB in English at v287; Arabic 196 and 3,676 KB with its table). On failure it names the five largest files. Proven both ways (a 3,000 KB budget fails it). Where WP-9 leaves the start: 4,348 KB at v282 → 3,243 KB (−25%), the chat, the Arabic table and the 3D figure loading only when wanted, and the page photographs a phone's size. The roadmap's figure (80 files, 1.6 MB) is not reached: what remains is the engine and its knowledge files, needed to draw the first screen's plan and cards (faq.js 134 KB, exercises.json 119 KB, the 3D-free engine), and the module count (186 scripts); bundling them is ruled out by the no-build rule. Lower the budget whenever a step makes the start lighter.

**Coach C-5a: "I have 20 minutes, only dumbbells" starts today's workout fitted (v288, 18 Nov, session/coach-fit).** Until now the coach's fit answer (chat.js aFit) only described the cut and the stand-ins, and the person rebuilt it by hand. When the answer changes the day and no workout is open, it now ends in the agent's confirm card ("Start today's workout like this?", "{n} exercises · {n} stand-ins", "Today only"). Tapping Start runs the new action `session.fit` (js/ui/handlers/actions.js). It starts the day the normal way (startDay), keeps only the exercises that fit, in their order, and replaces each one that needs other kit with its stand-in. Each stand-in keeps the planned sets (`liveEntry`, now exported from js/ui/actions.js) and the superset group. The program itself is not changed. Undo restores the snapshot taken before ("Undone. No workout was started."). If a workout is already open, the answer stays a guide, as before. The action refuses an unknown day, an empty list, or a stand-in that isn't in the library. New test "Coach command, fit (C-5a)" covers English and «عندي 20 دقيقة ودمبل بس». The action-registry test now lists the `session` domain. Coach evaluation: unchanged. knowledge-001-ar («ازاي اعمل ديدلفت صح؟» doesn't name ديدلفت) fails on the base too, and is left for a coach-wording pass.

**Coach C-5a: "I don't like lunges" leaves them out for good (v289, 18 Nov, session/coach-avoid).** Before, the coach answered that it kept no such list. Two facts shaped this change.

- **The list existed, but was wiped.** The plan builder already skips `S.skip`; the assessment's "Lifts you won't do" writes it. But js/state.js emptied it on every start: that old rule removed a "Never suggest" list that had nothing on screen. Side effect: the assessment's answers were lost after a reload.
- **The list now persists and is shown.** It is cleaned (names only, each once) instead of emptied. Training › Exercises › Favourites has a "Left out" section: each exercise with Put back. Put back removes only that row in place (handlers/train.js `unskip`); the section goes when the list is empty.

How a request is handled:

- **Families.** "Lunges", "squats" and "rows" come through the reading as a family key with no single exercise. `familyOf` (js/ui/agent.js) takes every library exercise of the family: lunges are 14, squats 62, rows 46. When the family has more than one exercise and the coach also resolved one lift (the program's own, else the plain lift), it asks first: "All 14 lunges, or only Dumbbell Lunges?" A name said exactly (Romanian deadlifts) is that one.
- **The card.** `planLeave` then shows the confirm card: what goes on the list, and each program exercise in it swapped for its closest stand-in outside the family. Before, Romanian Deadlift's stand-in was Clean Deadlift; Dumbbell Lunges now goes to Split Squat with Dumbbells. Sets, reps and rest stay. An exercise with no close stand-in stays in the program, and the card says so.
- **The action.** `exercise.avoid` (handlers/actions.js) puts both on, with Undo for both (snapshot `leave`). Said again: "already left out", with the way to Favourites.
- **Routing.** The chat now routes an "avoid" with an exercise there, not to exremove. Explicit "remove X" still removes from one day.

New test "Coach command, leave out (C-5a)": the question, only-this-one, all, the swap, Undo, Favourites' rows and Put back (the page not redrawn), the list surviving a restart, and Arabic («متدينيش بيربي تاني ابدا»).

**Coach C-4a: the live reading, with Send kept on (v290, 19 Nov, session/coach-chips).** The owner chose (19 Nov) chips with Send still working, over the plan's version. The plan disabled Send when nothing was understood and turned off the raw-search fallback. So nothing that can be asked today stops working, and the fallback (`know`) stays.

- **What it shows.** As the person types in the coach's field (panel or full screen), `js/ui/liveread.js` reads it 120 ms after the last key. `views/chat.js liveChips` returns up to three chips, what · which · when ("Swap · Barbell Bench Press · Today"). They are drawn in one row above the field (`#chatread`), under "I read:". The field's label is now "Tell the coach what you need".
- **Correcting a chip.** A chip with alternatives opens them under the row. Picking one rewrites only the words in the field, then reads the field again:
  - another act is a whole sentence (READAS; "avoid" added);
  - another exercise replaces the whole words said for it, so a second pick replaces the first;
  - another day replaces the day word. A change offers today and tomorrow; a question about the log offers today and yesterday.
- **Nothing understood** (or read only as small talk): no chips. The three questions nearest the words appear instead, as the chat's own question buttons. Tapping one asks it and clears the field. Send works either way and clears the row.
- **Redraws.** The panel is patched to its markup on a render, which emptied the row. `render()` now calls `keepRead()`, which draws the reading again (an open chip stays open) if the field still holds the text that was read.
- **Understanding fix: a full name written out is that exercise.** Before, "swap Barbell Incline Bench Press …" was read as the program's bench press, because the program's own variant always won. Now `ctx.full` (views/chat.js `fullName`) passes the longest library name the words contain to `understand.js`, in English, or in Arabic as `exName` shows it. That exercise wins, and the reading carries all the words it was written with. Arabic letters are matched folded (ئ as ي).
- **Tests.** New test "Coach live reading (C-4a)": three chips before sending; the day and exercise alternatives rewrite the field and are read again; nonsense shows no chips, three questions, and still sends; Arabic. Coach evaluation: unchanged (knowledge-001-ar still the one known miss, from before).

**Coach fixes from the owner's own questions, and the smart coach's crash loop (v291, 19 Nov, session/coach-fixes).** The owner tried Phase A on the phone (six screenshots). Each case below is fixed.

- **"How are you?": the app crashed and kept restarting.** The message went to the on-device model. Its memory use made iOS close the app. The boot load (1.5 s after start) then ran the model again on every restart.
  - Now a mark is saved before the model loads or answers (`busy`, js/ui/smartcoach.js; saveDB writes at once), and cleared however it finishes.
  - A mark found at boot means the phone closed the app part way. The smart coach is then paused, not loaded. An answer it was writing is settled with a line that says so.
  - Settings → Smart coach says "Paused", with Try again and Turn off. The coach answers by its rules meanwhile.
  - Greetings ("how are you", "عامل ايه", "hi") are now answered directly ("Good, thanks."), never sent to the model.
  - The model has a one-minute limit, and a late answer is dropped. pruneChat settles a reply left "Thinking…" for more than 90 s. Before, a pending reply could stay "Thinking…" for good.
- **"Can you swap today's training with a rest day"** was read as swapping an exercise called "todays training". The command reader now has a rest-day rule, which goes to sched.skip with its card and Undo.
  - Polite requests ("can you…", "please…", "ممكن…") count as requests even with a question mark ("Can you skip today?").
  - A new `preRoute` in views/chat.js `decide()` lets such commands win over the reading's guess.
- **"Can you switch one of exercises today to a simpler one?"** was read as an exercise called "one". There is a new command, `ex.easier`, handled by js/ui/agent.js `planEasier`. `easierOf` finds an easier version: the same muscle and movement, a lower difficulty (or, at the same level, a machine or cable for a free weight), with the person's kit, avoiding sore spots and the Left out list.
  - Before a workout, it asks which of today's exercises (each shown with its easier one). It then starts today's workout with it in place (session.fit). The program is unchanged.
  - In a workout, it swaps that one exercise for today (exercise.swapToday).
- **"What to eat now, I am craving sugar"** fell to "not sure". There is a new answer, "Something sweet" (`aCrave`). It lists sweet foods from the food database, each a usual portion with its kcal and protein, and only those that fit what is left of the day.
- **"Yeah, but I don't feel like eating egg now"** got "Eggs and cholesterol". Food turned down ("don't feel like", "don't want", "مش عايز"…) now goes to the planned-food swap, as tap-to-swap choices. Nothing of the same food is offered (no egg whites for eggs).
  - The food reader (`foodWords`) drops these words and fillers ("yeah", "but", "eating", "now").
  - The planned-food matcher accepts a three-letter word that starts a food's name ("egg", "بيض").
- **Tests.** New test "Coach, the owner's own questions (19 Nov)": each of the above in English and Arabic, the crash guard, and the stale-reply clean-up. 218 browser tests (coach, chat, food, meals, skip, offline, Arabic, start budget) pass. The smart-coach test passes. Coach evaluation unchanged.

**C-5a, the sixth command's test (19 Nov, no app change).** New browser test "Coach command, swap in the program (C-5a)". "swap Leg Press for Goblet Squat" shows the change first and changes nothing before the tap. On the tap, the exercise is swapped on the same day with its sets, reps and rest kept. Undo restores the program exactly. Arabic «بدل الليج بريس بجوبلت سكوات» gives the same card. All six C-5a commands now have a browser test: fit, swap (today and in the program), leave out, move a workout, log food, log a set. Phase A (C-0, C-1, C-3, C-4a, C-5a) is complete; the owner tried it on 19 Nov (fixes in v291) and said to continue to Phase B.

**Coach C-7, conversation, first part (v292, 19 Nov, session/coach-convo).** Phase B started with C-7, not C-2. C-2 moves 200 KB of answers out of views/chat.js with no visible change, at real risk to stability (the owner's first condition). It is put after the packages the owner will feel, to be done in small slices.

Probing two- and three-turn exchanges found two bugs and four gaps. All are fixed:

- **Bug: "make it lighter" after today's workout offered to switch the app to light mode.** The theme command matched "lighter". It now needs the look said: mode, theme, look, colours or screen, or "switch to dark/light".
- **Bug: "skip today", then "no wait, tomorrow", gave a blank answer.** The reply was taken as a bare "no" to the card. A "no" that says more now declines the card, then says the request again with the change (retell; "no, bench instead", "لا استني، بكره").
- **"You're wrong" with a card still open** used to say "say it again with the exercise you meant". It now declines the card: "Not done: nothing changed. Tell me what you meant." After an applied change, it still offers Undo, as before.
- **"And the day before?"** after "what did I eat yesterday" was not understood. understand.js now reads a day relative to the last one (the day before or after; Arabic «اليوم اللي قبله»), and decide() says the question again with that day written out. It chains: two "and the day before?" go back two days.
- **"Something else"** after a food answer now goes to the food swap.
- **"Make it lighter"** after today's workout now gets "A lighter workout", with two taps: easier exercises today (ex.easier) or start a lighter week (deload).
- **Tests.** New browser test "Coach conversations (C-7)": 30 exchanges of two or three turns, English and Arabic, each ending in the answer it should. That is the C-7 acceptance count, and all 30 pass.
- **Left of C-7:** the coach's memory listed in Profile with each line removable (2.7, "Memory the person can see"), and recording corrections for export (C-10).

**Coach C-7: what the coach remembers, in Profile (v293, 19 Nov, session/coach-memory).** 2.7's last piece: everything the coach keeps about the person is in one place, and each line can be removed.

- **Where.** Profile → Your data → "What the coach remembers", with a count on the row. It opens a sheet (settings.js `memSheet`) listing:
  - each fact the person told it to keep (S.context), with its kind;
  - each sore spot it keeps away from (profile limits);
  - travel mode, if on, with its end date;
  - the exercises left out of plans, as one row that opens Favourites, where each has Put back.
- **Removing.** Forget (End it for travel) removes the item from its store (handlers/coach.js `memdel`) and takes out only its row; the sheet is not redrawn. Empty, the sheet says how things get there.
- **The rule from 2.7 holds.** Nothing the coach uses is kept outside this list: facts, limits, travel, Left out.
- **Tests.** New browser test "What the coach remembers (C-7)": every kind listed, the count, each Forget (store and row, sheet not redrawn), the empty state, Arabic. Screenshots checked in English and Arabic (RTL).
- **C-7 status.** Done: follow-ups, the pending question, corrections, visible memory. Recording corrections for export is C-10.

**Coach C-6: "why" answered from what the app decided (v294, 19 Nov, session/coach-why).** Before, the why answer said "I can't show the working for this one yet". It now answers each of the roadmap's six decision kinds (2.5) from the decision itself, never from a reason made up for it. The answer is aWhy in views/chat.js.

- **A weight** ("why did you raise my bench weight?"). It gives the suggestion recommendIn makes, with its own note and the last session's best set: "60 kg next. No gain in three sessions. Hold this weight and chase a rep…". The note is the same one the workout page shows.
  - An exercise not in the program gets "the app doesn't suggest a weight for it", with the last best set.
  - An exercise with nothing logged says so.
- **Readiness** ("why is the weight lower for this exercise?" in a workout). The same note, which recommendIn writes from how the lifter said they feel: "A drained day: about 5% under last time…".
- **A lighter day** ("why is today lighter?"). If a lighter week is on: what it does, and until when (or that it is the block's planned light week). If not, today isn't lighter, and the coach names the day.
- **An exercise** ("why is Leg Press in my program?"). The day it is in, what it trains, the movement, that it uses kit the person has, and whether the program was built for them or came with a template. A Swap it button follows.
  - "Squat" asked is the program's own squat (Hack Squat) when the program has one, unless the named one is itself logged.
  - "Why this exercise?" with none on screen asks which.
- **Today's day** ("why full body today?"). The program's rule: the weekday it is pinned to, or next in the rotation.
- **Calories, protein, a stuck lift.** Unchanged: their answers already give the formula and the figures.
- **Routing.** preRoute sends "why…" about these to the why answer before the router. This fixes a bug: "why is the weight for squat 80 kg today?" was offered as an 80 kg weigh-in. The card's heading is now "Why".
- **Tests.** New browser test "Coach why (C-6)": each of the six kinds, with its rule and numbers, the weigh-in bug, and Arabic. That is the C-6 acceptance.

**Coach C-10: misses kept and exported (v295, 19 Nov, session/coach-misses).** Much of 2.8's "learning from real use" was already there:
- "Not what I asked" kept its question in S.missed: per profile, newest last, at most 200.
- Chat history listed the kept questions, with Copy the list and Clear.

What C-10 adds:
- **Kept without a tap.** When the coach answers "not sure what you mean" (unknown), "did you mean" (clarify) or a correction, its question is kept too, marked `how:"auto"`. This is views/chat.js `ask()`, now a thin wrapper round the old body, `askIn`.
- **No duplicates.** "Not what I asked" on such an answer marks the kept line as the person's own (`how:"user"`) instead of keeping it twice. On any other answer it keeps the question, as before.
- **Export as a file.** Chat history's list has "Export as a file". It downloads bunyan-coach-misses-DATE.json: for each question, what was said, what it was answered as, the language, when, and whether the person marked it. A builder adds these to tests/coach-eval.json.
- **Nothing sent anywhere.** Everything stays on the phone until the person exports it.
- **Tests.** New browser test "Coach misses (C-10)": kept without a tap, marked not doubled, a good answer marked wrong kept, and the file's contents. Every request the page makes is recorded, and none leaves the device. The existing "Not what I asked" and Chat history tests pass.

**Coach C-8: a step ahead (v296, 20 Nov, session/coach-ahead).** 2.9: the coach speaks first only through the head, so it can never say something else than a page. (The first version of this branch was lost when the container restarted before it was pushed; it was redone from the same edits.)

- **Opening the chat.** An empty chat used to open on "Ask about training, food or progress". It now opens on the head's lead (headNow().lead), worded and actioned as Training's lead line (views/train.js leadLine). This is coachfab.js `leadChat`:
  - a lighter week due: "Time for a lighter week", with Start a lighter week (the same data-deload button);
  - a plan check finding: its title, with its fix;
  - a coach insight: its words, with its fix;
  - stress, the check-in or the monthly review: a line, with Open in Coach;
  - housekeeping (priority under 20): no lead line.
- **During a workout.** The suggestions are about the exercise on screen: "This machine is taken", "This is too heavy", "Show me the form", "Swap this exercise". Each is sent as typed, in English or Arabic. No lead line shows there: a plan fix waits until the set is done.
  - commands.js now reads "show me the form" / «وريني الطريقة» as the how-to (before, "show me" was read as "open somewhere").
  - "swap this exercise" / «بدل التمرين ده» gets the same-muscle alternatives for today.
- **The suggestions are chosen from what is live** (suggestFor), each on the pages it belongs to:
  - today's workout, if planned and not done, on Training and Coach;
  - food, if behind by the afternoon (under half the calories after 2 pm), on Food, Training and Coach;
  - then last week's check-in in its first two days, then the page's usual ones.
- **Nothing contradicts the lead.** While a lighter week or a stress week leads, "is my program balanced?" is not offered, since it could point at more sets.
- **Not yet done from 2.9:** the after-workout debrief line in the thread, and the weekly check-in summarised in the chat. Both are already on the finish screen and the Coach page.
- **Tests.** New browser test "Coach a step ahead (C-8)": the lead line and its button, no contradicting suggestion, the four workout suggestions with no lead and each answered, and Arabic.
  - Three older tests that pinned the old chips now check the new ones: Coach's questions and Food's questions (as sets, so the 2 pm rule can't make them depend on the time of day), and the workout chips sent as typed.

**Coach C-9: the model, narrowed (v297, 20 Nov, session/coach-model).** docs/COACH-AGENT.md 2.10: the on-phone smart coach may put the coach's answer another way, but it never states a figure of its own.

- **"Say it another way".** With the smart coach on and loaded, the newest answer the coach composed has this button. It is not shown under a miss, a safety reply, or the model's own row.
  - The model rewords the answer's paragraphs (smartcoach.js `runReword`).
  - The figures are taken out first and given to it as locked tokens ⟦1⟧ ⟦2⟧ … (smart.js `lockFigures`, `rewordMessages`), so it is never given a number.
  - What comes back (smart.js `unlockReword`) is refused if any token is missing, doubled, made up or out of order. It is also refused if any digit or number word appears that the answer did not have, if the numbers in and out differ, or if it is much longer.
  - A refused rewrite is never shown or kept. The row says the coach's answer above stands, and that answer is untouched.
  - A rewrite is shown only once checked whole, not as it streams. A DO line in a rewrite is dropped.
- **Free answers.** These are the questions no rule knows. Every figure in the model's answer, in digits or words, must appear in what it was given (smart.js `grounded`): the person's figures, the notes, and how the app works.
  - One with a figure of its own is left out, and the row says why.
  - While it streams, text is written into the row only until a digit appears; the rest waits for the check.
- **Not done from 2.10:** "understanding only" (the model returning {act, topic, entities, time} as JSON for the rules to answer from). It needs a second model call per message on phones that already ran short of memory (19 Nov), so it is left for a later slice, once the crash guard has had time on the owner's phone.
- **Tests.**
  - Unit (engine/test/smart): a stub model that keeps the tokens, and stubs that change, drop, double, swap or add a figure, add a number word, or add a DO line. Arabic digits and words are covered too, as is the free-answer check.
  - Browser test "Smart coach narrowed (C-9)": off, no button. On, a rewrite keeps the protein answer's figures exactly, and the model is given no digit. A rewrite that changes one is refused and the answer stands. A free answer with its own figure is left out. Arabic.
  - The coach evaluation, with the model off, is unchanged (only knowledge-001-ar, known).

**Coach C-4 / C-5 audit against acceptance (20 Nov, session/coach-audit).** Tests only; no app change, no version bump.

- **C-4.** The evaluation now fails an answer that states a figure in its words with no source. A change to tap is exempt, since its figures are the person's own plan. No item failed it: the guard (chat.js, guard.js "no source") already refuses those at run time. Raw records and fragments were already checked, and rows 11–14 pass. The score is unchanged: 433/434, with only knowledge-001-ar failing (known).
- **C-5, "30 minutes, only dumbbells".** New browser test "Coach command, fit (C-5 acceptance)", for the parts the C-5a test did not check:
  - the started session is estimated at 30 minutes or less (dayplan.js estMinutes; the seeded days are 35–40);
  - every exercise needs only dumbbells or bodyweight (plan.js usable);
  - each exercise's sets, rep range and rest equal what Training starts for the day. A stand-in takes those of the exercise it stands in for.
- **C-5, the commands of 2.4: gaps found, by asking each one in the seeded profile.**
  1. "change my goal to fat loss" previews and applies. Its preview says only "targets are worked out again", without the numbers: 2.4 wants what changes, in numbers, for training and food together.
  2. "my knee hurts when I squat" is answered as a note for the recovery log. The `limit.add` command exists (commands.js), but this sentence does not reach it. 2.4 wants: what loads the area flagged, and substitutes offered as a change.
  3. "travelling next week, no gym" explains Travel mode, which starts the day it is turned on. 2.4 wants a bodyweight week for those dates, with the program back after.
  4. "make my program 4 days" and "I can only train Mon Wed Fri" are answered "I can't rebuild your week from the chat yet" (`program.days` is not built). The weekday sentence also says "To make it 3" to a program that already has 3 days.
  5. "I ate 2 eggs" said straight after opening is answered "The food list is still loading" (expected while the food list loads; the existing food-log tests cover it once loaded).
  - Next, one slice each, in this order: 1 (the goal preview's numbers), 4 (the weekday answer's wording first, then `program.days`), 2, 3.

**Coach C-5 gap 1: the goal-change preview shows its numbers (v298, 20 Nov, session/coach-goal).** This is 2.4's rule: a preview shows what changes, in numbers, and what stays.
- "change my goal to fat loss" now previews:
  - calories and protein, before → after;
  - carbs and fat, before → after;
  - "Your training stays as it is; retake the assessment to rebuild it for the new goal."
- The new figures are worked out as the change itself will (body.js macroTargetsOf on the profile with the new goal), so what is applied equals what was previewed. With no targets yet, it gives the new day's figures. With no weight, it says it won't guess.
- **The agent card's item line now puts its figures in `.num`**, as its detail line already did (chat.js agHtml).
- **Arrows point the way the line reads.** Every from → to in the agent's cards (swaps, stand-ins, calories, goal) is "←" in Arabic, as the Arabic strings already wrote "{a} ← {b}". Before, "2,500 → 2,050" in RTL read as a rise. Checked on a screenshot.
- Added "g": "جم" to ar.js. It was missing, so chat.js `shownLabel` showed "g" in Arabic.
- **Test:** new browser test "Coach command, goal (C-5, 2.4)". It checks:
  - the preview's four before → after figures and what stays;
  - each figure in `.num`;
  - the applied targets equal the previewed ones, and the program is untouched;
  - Undo;
  - Arabic, with the arrow pointing left.

**Coach C-5 gap 4: `program.days`, registered as `plan.days` beside plan.gear and plan.goal (v299, 20 Nov, session/coach-days).** From 2.4: "make my program 4 days" / "I can only train Mon Wed Fri".
- **Before:** both were answered "I can't rebuild your week from the chat yet". The weekday sentence also said "To make it 3" to a program that already had 3 days.
- **Now (chat.js aDays):** the card offers the plan rebuilt for that many days, or on those weekdays. It keeps the goal, kit and session length, and shows the item ("3 days: Mon, Wed, Fri") and "Now: N days".
- **Show me (actions.js `plan.days`, as `plan.gear` does for kit):**
  - it opens the assessment as it stands, with its days a week set and the fixed weekdays if said, at its result;
  - nothing changes until Use this plan.
- **Other answers:**
  - the week it already has (the same count and, if said, the same weekdays): "That's already your week";
  - outside 2–6 days: the range is said, with the Training link;
  - a program by weekday: the reply names its days.
- **Reading (understand.js DAYSW):** «عايز/عاوز/حابب اتمرن …» with two or more weekdays is now read as days. Weekday names are joined with "، " in Arabic. Checked on an RTL screenshot.
- **Test:** new browser test "Coach command, days (C-5, 2.4)". It covers:
  - Mon Wed Fri: the card, then the assessment at its result on [1,3,5], with the program unchanged;
  - 4 days, none fixed;
  - the same count;
  - 7 days, out of range;
  - Arabic.
- **Checks:** the coach evaluation is unchanged (433/434).

**Coach C-5 gap 2: a sore spot (in v299, session/coach-days).**
- **What the audit missed.** "my knee hurts when I squat" already offers "Swap what loads my knee across my program" (chat.js aSituation). The audit read only the answer's text, not its buttons.
- **The offer itself was broken.** Tapped after "… when I do jump squats", it asked "Swap Freehand Jump Squat for what?". The exercise from the message before was carried into the follow-up as a single swap.
  - Fix: decide() no longer re-tells a sentence that is a `limit.add` command whole (commands.js). The offer now previews every exercise that loads the knee, with its stand-ins.
- **Test:** new browser test "Coach command, a sore spot (C-5, 2.4)". It checks:
  - the care line and one offer, with nothing changed by saying it;
  - the plan.avoid preview with its swaps and what stays;
  - applied: each stand-in in its place;
  - Undo.
  - It fails without the decide() fix.
- **For the owner, not changed: the knee rule (plan.js AVOID.knee) covers jumps, hops, pistols, sissy squats, skaters and mountain climbers. It does not cover squats or lunges.**
  - So "my knee hurts when I squat", with a barbell squat in the program, gets "Nothing in your program loads your knees much".
  - This is the same rule the assessment applies. Widening it is a decision about the injury rules, to be taken against the knowledge base, not a coach fix.

**Coach C-5 gap 3: away for given dates (v300, 20 Nov, session/coach-travel).** From 2.4's program.away: "travelling next week, no gym" gives a bodyweight week for those dates, with the normal program back after.
- **Before:** it was explained ("turn it on when you leave"), because travel mode always started on the day it was turned on.
- **Travel mode can now start later.**
  - S.travel takes an optional `from`, stored only when it is after today.
  - actions.js `travelGear` uses the travel kit only from `from` to `until`. head.js shows the day's travel line on the same dates.
  - What the coach remembers (Settings) says "Travel mode from {a} to {b}" while the trip is ahead.
  - actions.js `travel.set` takes `from`; one before today or after `until` is refused.
- **Reading:**
  - commands.js reads "no gym" / «من غير جيم» / «مفيش جيم» as bodyweight, and "next week" / «الاسبوع الجاي» as next week.
  - chat.js decide's away case, with kit said and next week, now gives the command (before, it always fell back to the question).
  - agent.js planTravel then sets next week's dates: its first day as Training's week starts it, for the days said, else seven.
- **The preview:** the kit and the dates, how many exercises are swapped, and "Until then your workouts are as usual, and after it your program is back as it is". The away question's own buttons now say "travelling next week, …".
- **Test:** new browser test "Coach command, away (C-5, 2.4)". It checks:
  - the card's dates and kit;
  - set from next week;
  - today's workout is the program's while the trip is ahead, and the kit at hand once it starts;
  - the program untouched;
  - Settings' row;
  - Undo;
  - Arabic.
- **Checks:** the coach evaluation is unchanged (433/434). With this, the C-5 gaps the audit found are closed. The open question on the knee rule stays with the owner.

**Coach C-2: splitting chat.js, slices 1 and 2 (20 Nov, session/coach-split).** Behaviour unchanged: no answer's words, figures or routing changed.
- **Where the answers go.** The plan named `js/coach/answers/` (pure). But the answers read state (S), words (t) and the engines, and the coach layer may import none of these (tests/architecture.mjs). So they go to `js/ui/answers/`, in the ui layer, where a view may import them. Making them pure (state in, answer out) is later work, one topic at a time.
- **Slice 1:** `js/ui/answers/kit.js` holds what every answer is made of: A, p, l, n, act, src, fill, list, foods, noTags, uiLang, withLang, rd. These were moved as they were.
- **Slice 2:** `js/ui/answers/answers.js` holds the 73 answer functions (a…) and the 49 helpers and tables only they use (122 declarations, 109 KB).
  - How it was done: a scratch script parsed chat.js (Node's bundled acorn), moved the declarations as written with their comments, and gave the new module exactly the imports it uses. chat.js then imports the moved names, and the imports only the answers used were pruned. Every module chat.js imported before is still imported by one of the two.
  - The answers still use 18 of chat.js's names (ANSWER, TOPIC, told, lifts …), imported back from it. This import cycle is allowed in the ui layer. No moved variable reads a chat.js variable while loading (checked), so the order modules load in can't leave one undefined.
- **Size:** chat.js is 103 KB, down from 216 KB. Next slices: the routing (askOne, decide, preRoute, route, the reading's helpers) to its own module, then the answers split by topic. The target is chat.js under 40 KB, keeping only drawing.
- **Checks:** architecture (214 modules, every rule holds), coach unit tests, design, the coach evaluation unchanged (433/434), and the Coach browser tests. Both new modules are precached in sw.js; v301.

**Coach C-2, slice 3: the routing leaves chat.js (v302, 20 Nov, session/coach-split2).** Behaviour unchanged.
- **`js/ui/answers/route.js`** takes 113 declarations: the routing and reading that turn a question into an answer, with their tables. That covers ask, askIn, askOne, decide, preRoute, route, readOf/readCtx, the follow-up and correction helpers, rewrite/splitTwo, recapMsg, safetyReply, pruneChat, findMsg, follow, liveChips, SCOPE, ANSWER, TOPIC's neighbours and the rest.
- **What chat.js keeps:** drawing (bubble, bubbleIn, agHtml, blocks, buttons, chips, figures, missHtml, vChat, histSheet, askNext, liveAt, dayWord), plus the tables only drawing uses (TOPIC, NEXT, FAQNEXT, SAFETOPIC, GROUPS, AGSTATE, ASK).
  - It still exports everything callers have always asked it for. The routing names are re-exported from route.js (chatload.js reads `ask`, `findMsg` … from chat.js's module).
  - answers.js now takes the routing names from route.js, and only TOPIC from chat.js.
- **Size:** chat.js is 24 KB (216 KB before C-2), which meets C-2's "under 40 KB". answers.js is 115 KB and route.js 79 KB. Splitting answers.js by topic, and making answers pure, is follow-on work.
- **A mistake caught by the tests:** route.js's header comment was first left unclosed, which turned every import into comment text. tests/architecture.mjs did not notice, since it reads imports by pattern. The coach evaluation failed at once (fold is not defined), and the comment is now closed.
- **Load order:** route.js builds SCOPE and ANSWER while it loads. SCOPE calls fold, from intent.js, which imports nothing. ANSWER refers to answers.js's functions, which are declarations and so exist before any module code runs. No module reads another's variable while loading (checked with a scratch parser).
- **Checks:**
  - architecture (215 modules) and coach unit tests;
  - design;
  - the coach evaluation, unchanged (433/434);
  - the Coach browser tests;
  - every module chat.js imported before is still imported by one of the three files.

**The knee rule, checked against the knowledge base (v303, 21 Nov, session/coach-knee).** This was the owner's open question: the knee rule (plan.js AVOID.knee) covers jumps, hops, plyometrics, pistol and sissy squats, skaters and mountain climbers, but not squats or lunges.
- **What the knowledge base says:**
  - injuries.js 1.4, knee: good technique, supportive footwear, "modifying exercise and activity when needed", and flexibility and strength training with a thorough warm-up.
  - conditions.js 23.5, arthritis: no plyometrics, pain-free ranges only, no heavy repetitive joint loading, and an exercise that hurts for over an hour afterwards is modified or removed.
  - Nothing takes squats or lunges away for a sore knee.
- **Decision: the rule stays as it is.** It matches the books' "no plyometrics". Widening it to squats and lunges would be preference, which CLAUDE.md does not allow.
- **What was wrong was the reply.** "Nothing in your program loads your knees much" was untrue to someone who had just said squats hurt. It now says "Nothing in your program is on the list the app keeps away from sore knees, so nothing needs swapping", and for knees adds the notes' advice (injuries 1.4) as a note.
- **What the books do say is offered.** When the pain sentence names an exercise in today's workout, or in the one under way, the pain answer offers "An easier version of {ex}" (agent.js planEasier). Before a workout this is today's session with the easier version in its place; in a workout, a swap for today. The program is unchanged either way.
- **Test:** new browser test "Coach, a sore knee from squats". It checks:
  - the offer;
  - the honest reply and its note;
  - the easier version as a change to tap for today, with nothing changed before it;
  - Arabic.
- **Two tests corrected in the same branch:**
  - The C-5 sore-spot test pinned exactly one offer. With the jump squat in today's workout, the easier-version offer is now a second, rightly, so the test checks the program offer is there.
  - The C-8 Food chips test pinned ["eat","protein","rest"]. On the week's first two days (today, Saturday, the week's start), last week's check-in takes a place, as suggestFor intends. The test now holds on any day and at any hour. This failure was a calendar matter and would have turned main red today too.
- **A third calendar test, fixed here because it turned this PR red:** "Muscle map … Strength shades this week's sets" found no sets this week on the week's first day, since every seeded session is last week's. The test now logs one session today (a copy of the latest), so it holds on any day. Main is red on it today too.
**Backlog item 5: see an exercise before adding it (v304, 21 Nov, session/picker-info).** From .claude/MASTER-BACKLOG.md, still open since September. Before, a tap on a picker row added the exercise at once, with no way to look first.
- **Every picker row has an ⓘ** (sheets.js exRow), the same picker for Add exercise and Replace. It is a button of its own beside the row's, not inside it, so a tap on it never reaches the row.
  - Its target is 44 × 44 px (`--hit`), in the accent colour, at the row's end, and mirrored in Arabic.
  - The row and its ⓘ sit in a `.pkline`, which carries the divider.
- **Tapping the ⓘ** opens the exercise sheet that already exists (exdetail) and adds nothing. The sheet keeps the picker as it was (`ret:{s:"exercise",d:…}`).
  - "‹ Back to the list" returns to the picker.
  - The sheet's own button, "Add to workout" (or "Swap for this" when replacing), reopens the picker as it was and picks there (handlers/train.js `pickEx`, which the row's tap now shares). So the health-condition check, swap in place and live workout all behave exactly as a row tap does.
- **Tapping the row** still adds at once.
- **Test:** new browser test "picker (backlog item 5)". It checks:
  - every row's ⓘ, its size, and that it is outside the row's button;
  - that the ⓘ opens the sheet and adds nothing;
  - Back to the list;
  - Add from the sheet;
  - that the row still adds;
  - Replace: "Swap for this", with nothing changed until tapped, then swapped in place;
  - Arabic: at the row's end, with an Arabic label.
  - Also checked on screenshots in English and Arabic.

**3D figure F-4, the data half: muscles by role (21 Nov, session/figure-roles2, no app change).** From docs/FIGURE-V3.md 2.4.
- **What it adds.** `js/data/mannequin/roles.js` gives `rolesFor(primary, secondary, refine, family)` → {figure muscle: {level, role}}:
  - the prime mover (1) is the library's m;
  - the synergists (.5) are its x, through the record's refinement, exactly as rig.js highlight lights them;
  - the stabilisers (.3) come from a short fixed list per family, each with its knowledge entry.
- **The stabiliser lists:**
  - core in the hip-extension families: squat, hinge, lunge, bridge, kettlebell swing, pull-through, step-up and hyperextension (anatomy 7.4);
  - hip abductors and adductors in the squat (anatomy 7.3, the squat example);
  - the rotator cuff, drawn as the rear delt since the figure has none, in the presses: press, bench press, push-up, dip, cable press, bench dip (anatomy 7.4).
- **What it does not do.** No muscle is invented. Where the library already names a family's stabiliser (73 times), the library's role is kept.
- **Not read by the renderer yet,** so nothing on screen changes. The renderer half (role and action uniforms, the phase legend) is the next F-4 step, and the riskier one.
- **Test:** new unit file data/test/roles, run for all 209 figure exercises found in the library. Prime and synergists equal highlight's, nothing else appears but the family's stabilisers, and every stabiliser is a figure muscle with a source.

**3D figure F-4, renderer step 1: lit by role (v305, 23 Nov, session/figure-roles-lit).** The owner said "Continue" to the step recommended: one small renderer change, the iPhone check before merging.
- **The change.** js/ui/mannequin.js now takes what it lights from roles.js `litFor` (new) instead of rig.js `highlight`:
  - the prime mover is at 1 and its synergists at .5, exactly as before;
  - the family's stabilisers are lit faintly, at .3.
- **Same uniform (uHL), no shader change, no new WebGL call.** That is deliberate: the 3D code is what the owner's iPhone ran short on (17 Nov).
- **What changes on screen.** Of the three exercises the app shows a figure for today:
  - the Romanian deadlift gains a faint core (abs, obliques);
  - Pull-ups gain nothing (no stabilisers in that family);
  - the Incline Dumbbell Press gains nothing, since the library already lights the whole shoulder, so the cuff's .3 is outranked.
  - The difference is slight on a screenshot, as "faint" intends.
- **`state()` reports `lit`** (read-only), for the test.
- **Tests:**
  - Unit: litFor equals highlight plus the stabilisers at .3 for the three shown exercises.
  - New browser test "Live figure, lit by role": the Romanian deadlift's live figure, prime 1, helpers .5, core .3.
  - All 9 Live figure tests pass in Chromium. WebKit (the iPhone check) runs in CI.
- **Still to do in F-4:** the action (lifting, lowering, hold) in the shading, and the phase legend. Both touch the shader, so each comes as a step of its own, after the owner has used this one.

**3D figure F-4, step 2: the phase in words and a cooler glow on the way down (v306, 24 Nov, session/figure-phase).** The owner said "Continue" after v305.
- **The phase in words.** In the exercise sheet only (fig3d.js, `o.turn`; never the workout stage), the figure says "Lifting", "Lowering" or "Hold" (a pause at the top or the bottom) in its top corner, in step with the movement (motion.js phaseAt's phase).
  - Only the label's text is written, and only when it changes.
  - Paused, whether by the button or by the figure stopping itself for slow frames, it says nothing (cleared in syncBtn).
  - It has the "Drag to turn" tag's look, but stays and has no blur, so the phone's blur budget is untouched.
  - Arabic: رفع / نزول / ثبات.
- **Lowering glows a step cooler** (2.4: eccentric "the same colour a step cooler"). The glow colour uniform (uHot) gets a slightly bluer copy of the theme's colour while lowering, computed once per theme.
  - The same uniform, no shader change, no new WebGL call.
  - The brightness by phase (lift 1, top .9, lower .8, rest .55) was already there.
- **Not done from 2.4:** the stripe pattern that compresses or lengthens with the action. It needs fibre directions baked into the body mesh (F-5) and a shader change.
- **Test:** new browser test "Live figure, the phase in words". It samples the figure for 6 s and checks:
  - Lifting and Lowering are both seen, each said in step with the figure's phase;
  - paused, nothing is said;
  - Arabic;
  - no words on the workout stage.
  - All 10 Live figure tests pass in Chromium. WebKit (the iPhone check) runs in CI.
  - Checked on a screenshot: "LOWERING" while the figure lowers into the hinge, the hamstrings' glow bluer.

**Owner's phone, 24 Nov: three fixes and a diagnosis (v307, session/owner-nov24).**
- **Training's foot: the weigh-in reminder sat on the program card.** It had a 0 px gap; the page's gap is 16 px. `.hnote{margin-top:var(--s4)}` (only that reminder uses the class).
  - Test: "Training's foot (owner, 24 Nov)".
- **The timed food note can be hidden for today** (owner: "skip option", and "is this message permanent?"). It is not permanent: worked out live (head.js fuelOn, dayfuel.js) from the times the person starts training. It says what to do before training, after it, or on a rest day.
  - Now a × on Food's card, and beside Training's line (a button of its own, not inside the line that opens Food), hides it for today with Undo. `S.fuelHide`, a date, per profile, validated in schema.js.
  - What is behind for the hour ("Your body needs more protein, +150 g to go") stays, with no ×: it is today's food, not a note.
  - Back tomorrow.
  - Test: "The timed food note can be hidden for today". The Today card test's button count leaves the new × out.
- **The 3D figure on the iPhone showed the photos** (owner's screenshot of the Romanian deadlift: the wide two-photo box, the figure's fallback). From here it cannot be told whether:
  - the figure is still loading (about 800 KB on first open over 4G, past the 4 s before the photos show; the figure replaces them when ready);
  - the browser has no WebGL2;
  - drawing failed.
  - So the photos now say why when it is one of the last two: "This browser can't show the 3D figure (no WebGL2)", or "The 3D figure couldn't start on this phone (<the error>)". This is a data-why attribute shown by CSS ::after, so a repaint cannot wipe it.
  - Test: the no-WebGL2 test checks the reason is shown. Next step: the owner's next look tells which of the three it is.

**3D figure F-3: Seated Leg Curl ready for the owner's review, not checked (24 Nov, session/figure-legcurl, no app change).** The owner said "Continue the road map". F-3 is the long package (one exercise at a time, FIGURE-V3 2.8); the Seated Leg Curl is next by use (tools/figure-coverage.mjs: 8 programs).
- **Dossier** docs/figures/ex/Seated_Leg_Curl.md, from the library's entry, instructions and two photographs: ten rules, each with its source.
- **The record** is the family's seated curl made strict (`legMachine` `strict:true`; the Leg Extension and the Lying Leg Curl unchanged). Fixed against the family's: the wrists bent 51° sideways (past the 40° limit) now hold the lap pad's handles as in the photographs; the roller no longer goes 9 mm into the shins; the back rests on its pad (was 2.5 cm off); the seat is 2 cm higher so the feet clear the floor (4.7 cm); the curl goes to 103° (was 92°); a second's hold and a slow return.
- **Test** js/data/test/ex/Seated_Leg_Curl.test.js: the ten rules and every audit check pass. `auditAll` takes `{pending:true}` for an exercise awaiting review: it then checks the app cannot reach it.
- **Not shown in the app** until the owner approves it from the pictures; the photographs stay.
- Library error noted: the exercise's pattern is tagged "Elbow flexion".


**Owner, 24 Nov: "I see no 3D on the app" — the figure says when it is still loading (v308, session/figure-loading).**
- **Why so little 3D:** of 211 figures, three are approved and shown (Romanian Deadlift, Pullups, Incline Dumbbell Press), in their exercise sheet and on the workout stage. Every other exercise shows its photographs until the owner approves its figure, one at a time (FIGURE-V3 2.8). The Seated Leg Curl awaits that review.
- **What was missing:** after 4 s without a figure the photos showed with no word, unless WebGL2 was missing or drawing failed. A slow first download (about 800 KB) looked the same as a phone that cannot draw it. Now the photos say "The 3D figure is still loading" (Arabic: الشكل الثلاثي الأبعاد لسه بيحمّل); a failure's reason replaces it; once drawn, the figure replaces the photos as before.
- **Test:** "Live figure: still loading after 4 s" (the body model's download held): nothing said before 4 s, then the photos and the words. All 11 Live figure tests pass in Chromium.
- **Next:** the owner opens one of the three approved exercises after v308 and says what the photos say, if anything. Further exercise reviews wait until one figure is seen on the phone.

**Owner, 25 Nov: the Romanian deadlift still shows photos, with no reason (v309, session/figure-why2).** The screenshot shows the figure's own fallback (one box, the two photos 2 px apart, 8:3), not the plain photo pair: the figure was set up and never drew, and no reason was shown. v308 would say "still loading" there, so the phone is most likely on an older version; the owner is asked for the version number (Profile, at the bottom).
- **One more silent case closed:** if the drawing's own code (mannequin.js) fails to load, the stage stayed empty with no word. fig3d.js now shows the photos with "The 3D figure couldn't start on this phone (<error>)", and the next render tries again. Test: "Live figure: when the drawing itself cannot load, the photos say why".
- **The iPhone check now opens the Romanian deadlift's sheet** (tests/stress-webkit.mjs), waits 10 s and logs whether it drew, what it says, WebGL2, and the drawing's state. It fails if the photos show with no reason. In Chromium: drawn. The library's photo host is outside the app, so a 404 from it there is not counted.
- All 12 Live figure tests pass in Chromium.
- **Root cause found by that check (same PR).** In WebKit the Romanian deadlift's figure reported `err: "no record"`: the safety gate refused it. An approval is tied to a hash of the record (records.js versionOf), and the record holds numbers worked out with Math.sin/Math.cos, whose last digits differ between V8 and JavaScriptCore. Safari's hash never matched the approved one, so on the iPhone the Romanian Deadlift and Pullups never drew. Incline Dumbbell Press holds no such numbers; it was not affected.
  - Fix: numbers are rounded to 5 decimals (0.01 mm) before hashing (`hashRecord`, exported).
  - The two approvals re-stamped (RDL 5f79fefb → de4e8ee4, Pullups d2acc13d → 0a1b4682) after checking the old hash still equalled the stored one, i.e. neither movement changed since the owner approved it. Only the hashing method changed.
  - New unit check in data/test/approved: every number nudged in its last digits, each approval still holds. Proven both ways: without the rounding it fails.
  - mannequin.js: the "no record" case now says why on the photos too; it had been silent, which is how this stayed hidden.

**Simple mode, step 1 (v310, 25 Nov, session/simple-mode).** Owner: "an option to turn off all the smart features, including the chat bot, so the app becomes a simple logging app … no automation at all … the progress page could be removed, the chat button could be removed, the design could be simpler".
- **The switch:** Profile → Settings, first row, "Simple mode" (`S.prefs.simple`, per profile, validated in schema.js; js/ui/simple.js `simple()`). Nothing is deleted; off again, everything is back.
- **What goes:**
  - the dock is Training and Food only (dock.js); a route to Coach or Progress lands on Training, and the coach's panel stays shut (render.js);
  - the floating coach button and its suggestions (coachfab.js);
  - in Profile, Smart coach, Chat history, What the coach remembers and Friends I follow;
  - Training: the Today card says the day and Start, without its status lines, the lead line or the food note; no other prompt card, last-run card or reminder at the foot;
  - the workout: no "how do you feel" before Start, the first set filled with last time's numbers (no worked-out next step: actions.js syncDraft skips recommend), no advice notes under the sets (the plan's own cue stays), no auto rest timer, no warm-up or cool-down, no training blocks;
  - Food: no time-of-day note, no "use N kcal" advice under the ring, no built meal plan card or "Log today's plan";
  - the look: no animations, no moving sky, no page photographs, no decorative drawings (html.simple).
- **Test:** "Simple mode (owner, 25 Nov)" walks all of it, on and off. Checked on screenshots in English and Arabic.
- **Next steps** (owner to confirm): what Simple mode should let you bring back one by one, and a measured comparison of speed with it on and off.

**Owner, 25 Nov (v310 on the phone): four things wrong (v311, session/simple-fixes).**
- **The Romanian deadlift's bar went through the thighs.** True. The thigh capsules the safety checks and the `touch` path rule use are cones round the femur; the drawn thigh's front stands up to 4.9 cm beyond them at mid-thigh (2.3 cm near the knee; measured from body.bin against capsules.js LIMBS). "Touching" was inside the leg, and every automatic check passed.
  - The approval is withdrawn: TABLE row, approved.js, collide test, the dossier. The exercise shows its photographs again.
  - Pullups and the Incline Dumbbell Press stay approved: no part of either is pressed against a thigh.
  - **Next:** capsules that match the mesh (a check of mesh against capsule for every part, then the thigh's front), the touch rule re-run, and new pictures for the owner.
- **Pages shook left and right.** A thumb scrolling down drifts sideways, and a main tab's page took the drift as a swipe: it followed the finger a little and sprang back. Page swipes (main tabs, plan tabs) now need 16 px and a drag twice as level as it is tall, and never start once the page has scrolled under the finger. The exercise swipe is unchanged.
  - In Simple mode the tab swipe still counted four tabs: from Food it went to Coach, which Simple mode sends back to Training. app.js now swipes between the dock's own tabs.
  - Test "Main tabs, swiped": a slanted drag (60 across, 40 down) leaves the page still; a level one still changes tab; in Simple mode Food is the last. Proven both ways: with the old rule the slanted drag moved the page.
- **The dock in Simple mode** was four tabs wide with two in it. It is now as wide as two (html.simple .dock).
- **Simple mode changed the look and the motion.** It no longer does: animations, the sky and the page photographs follow the person's own settings again. Simple mode only takes things away.
- Two browser tests that relied on the Romanian deadlift being approved now use Pullups. The iPhone check opens Pullups.

**Owner, 25 Nov: on a swipe between the plan page's tabs, the schedule's weekdays and the tiles' drawings went and came back (v312, session/swipe-keep).**
- **The drawings** (art.js startArts): a drawing draws in once per screen. One that came in by a swipe was meant to be finished at once, since the swipe's copy had already shown it drawn. But startArts took `swiped` and never used it, so on landing the drawing started again from nothing. Now a drawing that arrives by a swipe is given its draw-in as done (`--art-t: -4000ms`).
- **The weekdays** (`.bsch-wk`/`.bsch-cy`) fade in when they are built, which is meant for a change of schedule mode. A page that lands by a swipe rebuilt them, so they faded in again. render.js marks #app `swipedin` for the landing (900 ms), and the fade is off there and in a swipe's still copy.
- **Test** "Plan tabs, swiped": from My program to Programs & exercises, every drawing is drawn at once; back again, the weekdays do not fade. Proven both ways.
- The 3D figure: the Romanian deadlift was withdrawn in v311 on purpose; Pullups and the Incline Dumbbell Press still show theirs.
- **Owner, 25 Nov: "In the simple mode don't remove the rest timer."** The auto-start rest timer follows its own setting again in Simple mode (view.js); the Simple mode test now logs a set and checks the timer runs. (Corrects the step 1 entry above, which listed "no auto rest timer".)
- **Owner, 25 Nov: Simple mode's settings in sync, each feature can be turned back on.** One answer for the whole app, `js/engine/feat.js` `featOn(k)` for warm, cool, blocks, suggest (the next weight worked out) and ready (how you feel before a workout).
  - Outside Simple mode, each follows its own setting (or is simply on).
  - In Simple mode, each is off unless turned on for Simple mode (`S.prefs.simpleOn`, validated in schema.js). The person's own settings are left untouched.
  - Settings → Training in Simple mode shows each as it really is, with a line saying why. A switch there changes Simple mode's own choice. "Suggest the next weight" and "Ask how I feel before a workout" appear there, since they are always on outside it.
  - warmup.js, blocks.js, actions.js syncDraft, the start handler and the set notes all read featOn.
  - The workout's ⋯ menu shows "Ask Coach" dimmed and not tappable in Simple mode, marked "Off in Simple mode".
  - Test "Simple mode's settings": all five off, blocks turned on for Simple mode alone, own settings back on leaving it, Simple mode's choices kept on return, Ask Coach dimmed. 77 related tests pass in normal mode.

**Owner, 25 Nov: "the start of the app is very slow, the intro sometimes glitch" (v313, session/fast-start).**
- **The start.** sw.js served every script network first (a no-cache round trip each), falling back to the cache only on failure or when the page itself took 3 s. The app loads about 190 modules in waves of imports. Measured with every request held 150 ms (a phone's connection), the app installed and the CPU slowed 4×: **5.6 s → 0.7 s** to the first screen.
  - Now everything is cache first from the worker's own cache, which is one whole release written at install. A launch never mixes two releases (the PR #5 bug, and the boot guard's case).
  - New versions still install in the background (app.js reg.update) and open on the next return, as before.
  - Cache misses (a first visit before the install has finished, tools/ pages) go to the network.
  - The offline tests, the failed-launch test and the start budget pass.
- **The intro.**
  - Its form (none, short, full) was decided by app.js after the modules ran, and body.noanim, toggled by render, switched the intro's animations mid-way. It is now decided before the first frame by index.html's head script from a fourth part of bunyan:look ("0", "b", "f", written by theme.js). The intro rules are keyed on html.spbrief and html.nosplash.
  - Two of its animations were repainted on the busy main thread every frame: the name's letter-spacing and blur, and the mark's animated drop-shadow. The name now settles by scale and opacity, and the glow is steady.
  - Test "The intro": every intro keyframe moves only opacity, transform or visibility, and the page decides the intro from the key.
  - The two theme tests read the four-part key.
- **Owner, 25 Nov: "a lot of times I see this page after intro"** (the background, nothing drawn, on v312). The app's code failed before its first paint. The likely cause is the one the boot guard was written for: under network first, a launch while a new release was going up took the page and some modules from two releases (many releases went up that day). v313's cache first removes it. Two safeguards, in the same PR:
  - sw.js: an update whose install missed a file fails, and the release in use stays until the next try. A launch is served from the cache alone, so a hole would have been filled from the network, possibly from a later release. A first install still keeps what it got.
  - index.html boot guard: nothing drawn after 6 s (was 12 s) → drop the cached releases when online and load again, once a session.
- **Owner, 25 Nov: "to fix the reload you ruined the animation"; Log cardio's drawing "still reloading".** v312's fix finished a swiped-in drawing at once, which took away its draw-in. Before that, the swipe's copy showed it finished and the page drew it again from nothing on landing. Now the draw-in runs once, from the copy through to the page: exswipe.js takePeek calls art.js `peekArts` on the copy the finger brings in, which starts its drawings and keeps when each began. startArts, after a swipe, carries each on from that moment (a negative delay), and only then are the copy's times dropped. Tests:
  - "Plan tabs, swiped": every drawing on the landed page is part-way, neither 0 nor finished;
  - new "Main tabs, swiped … Training's drawings": the copy's drawings are drawing and the page carries them on. Proven both ways.

**Owner, 25 Nov: swiping between the plan page's tabs is "very inconsistent, sometimes it flashes, sometimes it waits a second then flashes, for whatever icon, drawing or any of the page content"; and the meal plan's button belongs in Simple mode (v314, session/swipe-settle).**
- **Why it was inconsistent.** Three animations raced, and which one won changed each time:
  - the swipe's copy held its entrance at the first frame and played it as it landed (transit.js entranceAtStart and entranceGo);
  - the real page that replaced it played its own entrances again;
  - v312's `#app.swipedin` turned the schedule's fade off for 900 ms and back on, so it played a second after landing (the "waits a second then flashes").
- **One rule now: a page brought in by a swipe arrives finished.** transit.js `settle(el)` takes every animation in it to its end at once. It skips the drawings' draw-in, which runs on from the copy to the page (art.js peekArts), and loops such as a live dot. The copy is settled as it comes in (exswipe.js). The landed page is settled by render.js and its count-ups are left at their final figure. Finished, an animation does not run again.
  - Removed: entranceAtStart/entranceGo on swipes, the swipedin class and its CSS.
  - The swap waits up to 500 ms for the page's pictures to decode (was 200 ms).
- **Tests.**
  - "Plan tabs, swiped" now samples every frame for 1.5 s after landing and checks no entrance runs on the page. On the old code it catches `bsch-cy:fadeIn` starting late; on the new code nothing.
  - "Drawings (owner, 10 Nov)" now expects the copy finished but drawing in, and the page carrying the draw-in on without going back.
  - 59 swipe, drawing and count tests pass.
- **Simple mode keeps the meal plan.** Food's "Your plan" card and "Log today's plan" are back in Simple mode: it is the person's own plan, not a suggestion. The time-of-day note and the "use N kcal" advice stay out. The Simple mode test checks the card is there.

## The next phase (owner, 25 Nov: "do all of them in the right sequence"; the 3D figures postponed)
The new-phase road map is done apart from the 3D figures (WP-8 / F-x), now postponed. Next, in this order:
1. **Reliability sweep:** find every flash, jump and late animation, in Chromium and WebKit, and fix them.
2. **Finish Simple mode:** Progress and the coach back one at a time, plainer pages, sub-pages and buttons, and the speed measured.
3. **Lighter app:** fewer modules and less data before the first screen.
4. **Coach code clean-up:** answers.js split by topic, answers testable alone. No visible change.

**1. Reliability sweep, step 1: the sweep itself (session/sweep, no app change).** tests/sweep.mjs goes through 19 of the app's main moves with animations on:
- the four dock tabs, and a swipe both ways;
- the training plan opened, its tabs tapped and swiped both ways, and back;
- Food's plan opened and closed;
- an exercise sheet opened and closed;
- Profile and back.

It watches every frame for 1.5 s after each move and fails on:
- a layout shift (PerformanceObserver; the body pinned for a sheet is not one: checked, nothing moves on screen);
- an animation starting more than 700 ms after the move (a drag is timed from the finger's lift);
- a picture of the app's own on screen and not drawn after 900 ms (remote photos are the network's);
- a move that did not happen.

Runs in English, Arabic (drags mirrored) and Simple mode (16 moves). In WebKit, drags are touch events made in the page.
- **CI:** Chromium on shard 1; WebKit in the iPhone check job.
- **Chromium today:** 0 problems in all three. Its first runs found only faults of the harness, all fixed:
  - drags timed from the finger going down;
  - a drag begun on the week card, which keeps its own swipe between weeks;
  - the dock hidden after a scroll.
- **WebKit (CI, merged as #210): 0 problems in all three.** Getting there fixed three more faults of the harness, none of the app:
  - WebKit refuses `new Touch()` from a page, so its drags are plain events carrying the touch fields the app reads (`SYNTH=1` tries that path in Chromium);
  - lateness is timed from the move's first animation, not the tap: on the slow runner Food's plan took 873 ms to build, and its own entrance counted as late. The time to the first animation is printed as "answered in" and does not fail;
  - the wait that brings the dock into view ran inside that time (dock taps read 550 ms; the app answers in under 150 ms).
- **Result of step 1:** the sweep finds no flash, jump, late animation or blank picture in either engine. The swipe faults the owner saw were fixed in v314 before it existed; it now guards them. Step 1 is done; next is step 2, Simple mode.

**2. Finish Simple mode, step 1 (v315): Coach and Progress back one at a time.**
- **js/engine/feat.js** gains `coach` and `progress`: always on outside Simple mode; in it, off unless turned on (`S.prefs.simpleOn`, schema and handler accept the two keys).
- **Every place that hid them for Simple mode now asks featOn:**
  - the dock's tabs and `mtabs()` (swipes);
  - the route guard in render.js (each tab on its own);
  - the floating coach button;
  - Ask Coach in the workout's menu;
  - the coach's rows in Profile (Smart coach, Chat history, What the coach remembers, Friends I follow).
- **Profile → Settings:** under Simple mode, two switches, "Coach" and "Progress", shown only while Simple mode is on. Simple mode's own line now says "Logging only. Turn any part back on below or in Training".
- **The dock's width follows what it holds:** `.dock.n2` (two tabs) and `.dock.n3` (three tabs) replace `html.simple .dock`. Checked in English and Arabic at 360 px: no label cut. With the old cap, three tabs cut the open label to "ا.".
- **Test:** "Simple mode, Coach and Progress back one at a time":
  - both off, said so;
  - the coach on: its tab, button, settings rows and Ask Coach come back, while Progress still lands on Training;
  - both on: four tabs;
  - the coach off alone;
  - Simple mode off: four tabs, no Simple mode switches.
- Merged as #211.

**2. Finish Simple mode, step 2 (v316): plainer pages, nothing offered on the app's own initiative.** I looked at every Simple mode page and sub-page (Training, Food, the training plan, Food's plan, a workout). The look stays as it is (owner, 25 Nov); what goes is what the app raised on its own:
- **The workout's "Suggested" tag:** hidden when the next weight is off (`featOn("suggest")`). The fields hold last time's numbers, and calling them suggested was untrue; each set's row already says "Last time".
- **Training plan:** the "Train on fixed weekdays?" offer is gone.
- **Food's plan:**
  - no "The coach suggests" target offer;
  - no macro-gap "Fix it for me";
  - no "Build my targets on …";
  - no "Matches the coach's suggestion".
  - The target's note says only how it was worked out, without the promise of a check against your results.
- **Kept,** because the person asks for them:
  - "Make it from my goals" / "Rebuild from my goals" (a plan is built only when the person asks, and shown before anything changes);
  - the plate helper;
  - the schedule's tip.
- **Already off before:** the lighter-week card, the missed-day card, the Today card's advice.
- **Tests:**
  - "Simple mode, plainer pages" (the offers present outside Simple mode, gone in it, the plain note);
  - the Simple mode test checks there is no Suggested tag.

**2. Finish Simple mode, step 3: the speed measured (tools/speed.mjs).** For a person with 100 workouts, in Chromium with the processor slowed 4×, with no service worker (a first visit), median of 5 fresh starts per mode:

| | start (to the Today card) | JavaScript before it | dock taps (to the next frame) |
|---|---|---|---|
| Full, run 1 | 1705 ms | 189 modules, 2703 KB | 127–171 ms |
| Simple, run 1 | 1549 ms | the same | 96–136 ms |
| Full, run 2 | 1612 ms | the same | 110–184 ms |
| Simple, run 2 | 1814 ms | the same | 128–157 ms |

- **Simple mode is not faster to start.** The two runs disagree on which mode is quicker by more than the gap between them, so the difference is noise. Simple mode loads exactly the code the full app does: the coach's 23 modules, Progress, the head and the smart coach, all before the first screen, for pages it never shows.
- **Its taps are about the same, perhaps a little quicker:** less is drawn per page.
- **What would make it faster is step 3 (a lighter app):** the coach, Progress and what only they use loaded when first opened, not at start. Simple mode then skips them entirely. Step 3 is judged on tools/speed.mjs: start time and modules before the first screen, both modes.
- Merged as #212.

**3. Lighter app, step 1 (v317): what Simple mode never shows is no longer worked out or loaded at start.**

I profiled the start (Chromium, CPU profile) before cutting anything. The bytes were not the main cost. Two things were:
- **The coach's textbook search index was built during the start, in every mode.** `bindPanel` (always run: the panel element is always on the page) scheduled `idleChat`, and the page counts as idle while its modules are still arriving. So chat.js loaded and `warmCoach` built the index (`kbsearch.lookup`, 174 ms on a laptop, about 0.7 s with a phone's processor) in the middle of the start.
- **The head (every signal the coach, the plan check and the food rules raise) was worked out for the first screen in Simple mode,** which draws none of it: `adviceCount` for the Coach tab's dot, `todayPlan`'s lead and other cards, and `fuelOn`'s food note.

**Changes:**
- **chatload.js `idleChat`** waits 3 s after the start before its idle wait.
- **coachfab.js** does not call it at all with the coach off (`featOn("coach")`).
- **render.js** counts the Coach tab's dot only when there is a Coach tab.
- **head.js `todayPlan`**, in Simple mode: no head (NONE), no `headOn("train")`, no fuel note.
  - On the end-of-workout screen the food line falls back to its plain sentence ("You have N g of protein left today").
- **food.js `srcKey`** does not ask the head in Simple mode.
- **smartcoach.js** loads js/engine/smart.js (and through it js/engine/kbsearch.js, js/engine/faq.js and 11 knowledge files) the first time the on-device model answers, not at start: 15 modules, 337 KB.
- **js/data/faq-fuel.js (new):** "Eating before training", the one answer-bank entry the Today card's fuel note says.
  - js/engine/dayfuel.js reads it there.
  - js/data/faq.js imports it back into its place: one entry, written once, the bank and its order unchanged.
  - The 134 KB bank is no longer loaded at start.

**Measured (tools/speed.mjs, now also "blocked": the first 5 s's total blocking time; 4× slower processor, 100 workouts, median of 5; main and this branch back to back):**

| | start | blocked | JavaScript before the first screen |
|---|---|---|---|
| Simple, main | 1680 ms | 1325 ms | 189 modules, 2703 KB |
| Simple, v317 | 1453 ms | 446 ms | 174 modules, 2235 KB |
| Full, main | 1661 ms | 1320 ms | 189 modules, 2703 KB |
| Full, v317 | 1730 ms | 1158 ms | 174 modules, 2235 KB |

- **Simple mode** now starts about 14% sooner and is blocked a third as long.
- **The full app** loads less, but still warms the coach (3 s later), so its numbers are within noise.

**A safety fault the coach evaluation caught on this change, fixed in it:**
- The first Arabic question in the English app ("حاسس بألم في صدري") was answered in English, so without "طوارئ".
- The Arabic dictionary (js/i18n/ar.js) loads when idle once chat.js is in. With the chat now loading later, a question asked at once beat it.
- The race was there before (a question in the first moments); this change widened it.
- **Fix:** chatload.js `langReady(q,l)`. An Arabic question (its letters, or an Arabic chip) waits for the dictionary before it is answered, in both ways in: `sendText` and the chips' `chatq`. tests/coach-eval.mjs asks the same way.
- **Test:** "An Arabic question sent at once in the English app". It fails without the fix.
- knowledge-001-ar ("ازاي اعمل ديدلفت صح؟", the word deadlift in Arabic) was already marked failing; it is unchanged.

- Merged as #213.

**3. Lighter app, step 2 (v318): the coach's indexes built when the coach is opened, not after every start.**
- **chatload.js `idleChat`** (3 s after the start) now only loads the chat module.
- **`warmSoon()`** builds the indexes (`warmCoach`: the textbook search, the answer bank, the phrases, the names; about 0.7 s on a phone) 600 ms after the coach first opens, once its opening has played. render.js calls it when the panel is open or the tab is Coach.
- **Why this is the right moment:** a question takes longer to type than the indexes take to build. A question asked within the 600 ms builds them on first use, as before WP-9.
- **Full app, blocked in the first 5 s: 1158 → 734 ms** (tools/speed.mjs, 4× CPU, median of 5). Simple mode unchanged (450 ms): it never loads the coach.

- Merged as #214.

**3. Lighter app, step 3: measured as the app is used day to day; step 3 closed.**
- **tools/speed.mjs RETURN=1:** a return visit. The service worker installs the release and takes over, and the start measured is the next one, every file from the cache.
- **v318, 4× CPU, median of 5:**
  - return visit: full 1177 ms (blocked 344), Simple 1004 ms (blocked 259);
  - first visit: full 1432 ms, Simple 1247 ms.
- **Where a return visit's start goes:** about 0.45 s fetching the 174 modules through the service worker (the import chain is 20 deep), then about 0.2 s running them, then the first draw (first paint with content at about 0.85 s).
- **Tried: `<link rel="modulepreload">` for all 174 start modules,** so they are fetched together rather than level by level. No consistent gain, measured back to back:
  - first visit: full 1395 against 1432, Simple 1295 against 1247;
  - return visit: full 1050 against 1177, Simple 1069 against 1004.
  - Within noise in both directions, so not kept: a 174-line list to maintain for nothing measurable.
- **Left as it is,** because the measurements say the gain is too small to be felt:
  - the Coach and Progress pages, the coach's handlers and the assessment, loaded on first open: 50–150 KB each by the import simulation;
  - with the coach's work already out of the start, what remains is the app's own code and the first draw.
- **Step 3's result:**
  - Simple mode: start 1680 → about 1250–1450 ms first visit, about 1000 ms return; blocked 1325 → 259–450 ms.
  - Full app: blocked 1320 → 344–734 ms.
  - Next is step 4.
- Merged as #215. In it, the reliability sweep's lateness rule was made exact:
  - it is timed from when #app's content is swapped (a sheet falls back to the move's first animation);
  - on the CI runner, WebKit built Food's plan in about 800 ms, and its entrance, starting as it landed, had been counted as late.
  - Food's plan itself opens in 15–37 ms measured in the page. The 440 ms the sweep saw in Chromium is Playwright's tap waiting for the card to be still.

**4. Coach code clean-up, step 1 (v319): js/ui/answers/answers.js split by topic, no visible change.**
- **The 1450 lines are now seven modules,** each a section as it was:

  | Module | Lines | What it answers |
  |---|---|---|
  | `ans-core.js` | 147 | the log as it stands |
  | `ans-checkin.js` | 147 | the weekly check-in and the month |
  | `ans-training.js` | 508 | why a lift is stuck, the program, tomorrow, the last workout |
  | `ans-food.js` | 182 | the rest of today, swaps, what is in a food |
  | `ans-know.js` | 119 | how training works, from the knowledge files |
  | `ans-report.js` | 173 | a report, what the person told the coach, requests |
  | `ans-named.js` | 302 | answers that take what the sentence names |

- **answers.js** now only gathers them (re-exports), so route.js and every other importer is unchanged.
- **Cut by a script,** not by hand. Each part gets only the original imports it uses, and imports from another part each name it uses from there.
- **Why the import cycle is safe:**
  - The file's top level was only function and var declarations. Its 14 vars are plain literals, none reassigned.
  - So the cycle between the parts (and with route.js) has nothing to run at load.
- **Checked:**
  - **Every answer is word for word the same.** The coach evaluation's 404 answered items were recorded on main and on this branch: 0 differ.
  - The evaluation passes 433 / 434, as on main. Safety 434 / 434; knowledge-001-ar is the known failure.
  - 156 coach, chat, Arabic and answer browser tests pass.
  - Architecture, engine (964), coach (784) and design checks pass.
  - The new modules are in sw.js's files.
- **What remains of step 4:** route.js (925 lines) could be cut the same way. The road map named answers.js, so it waits for the owner.
## Version names: 3.20, not v320 (owner, 25 Nov: "instead of V314 … 3.14, next V3.15")
- js/version.js `versionName(v)` shows a release as major.minor: 320 is 3.20, 314 would be 3.14.
- Profile's foot, About, and About's crash notes say it that way.
- The whole number stays the release's id: sw.js's cache bunyan-v320, crash notes, exports. Bump it as before; the name follows.
- This release is **3.20**. The next is 3.21.
- The owner also said the swipes feel good now (v314 onwards).

## Coach Q&A (3.21, owner 25 Nov: "the coach q and a, go ahead if it will not make the app glitch")
- **The Arabic deadlift item (knowledge-001-ar, "ازاي اعمل ديدلفت صح؟")** was the coach evaluation's one failure.
  - The answer was right: it names the lift as the app does everywhere, "ديدليفت" (js/i18n/ar.js "Deadlift").
  - The item expected the question's own spelling, without the ي.
  - The item now expects the app's spelling, with a note saying why. The evaluation is **434 / 434**.
- **The router split by topic (js/ui/answers/route.js, 925 lines),** by the same script as the answers:

  | Module | What it holds |
  |---|---|
  | `route-core` | the question's words, what it names, the guard |
  | `route-limits` | the hard limits, where to go, why |
  | `route-live` | the live reading |
  | `route-read` | reading the sentence |
  | `route-follow` | what follows from the last request |
  | `route-ask` | a day told in one message, and the asking itself |

  - route.js re-exports them.
  - Its three counters (WARM, REDO, FORCEL, the only top-level state changed at run time) live with the only code that uses them, in route-ask. No other module reads them.
  - **Checked:** all 404 answered items are word for word the same as on main; 156 coach, chat, Arabic and answer browser tests pass; architecture, engine, coach and design checks pass. The new modules are in sw.js's files.
## 3D figures resumed (3.22, owner 25 Nov: "go ahead … if it will not make the app glitch")
- **The gate is unchanged.** Only figures the owner approves are shown (Pullups and the Incline Dumbbell Press), and both pass every check unchanged: their approval stamps still match their records. Nothing new reaches the screen until the owner approves it.
- **The fault behind "the bar through the leg":** the limbs' capsules (capsules.js LIMBS) are the median of the mesh about the bone, rounded down. That is right for the body against itself (soft parts press together), but a limb is not round about its bone:
  - the thigh's front stands up to 4.4 cm off it;
  - the calf stands 4.5 cm behind the shin bone.
  - So a bar "touching" the capsule was drawn inside the leg.
- **tools/figures/fit.mjs (new):** skins the mesh as the renderer does and measures, per part, how far it stands outside its capsules: at rest, and through any exercise's repetition (41 moments).
- **capsules.js SKIN and skinParts(sc) (new):** each limb as two capsules (its near and far half). Each half has its axis moved off the joints' line and radii set so 97% of that half's vertices are inside; the offsets are in the rest frame, turned by the bone carrying that end. For example, the thigh's upper half is 3 cm forward with radii 9.8 → 9.1 cm, and the shin's upper half is 2.5 cm back.
  - On the RDL's thigh front, the skin stands 0–1.4 cm outside the drawn surface at every moment.
- **Which checks use the skin:**
  - The body's own capsules stay for body against body. Fattening them all made 4,987 false belly/thigh overlaps.
  - Everything against equipment and the floor uses the skin: collide.js penetration, resting, contact gaps and declared contacts; motion.js barGap (the touch rule); moves.js legFront and legFrontAt (where the deadlift starts against the shins, where bars hang).
- **Records it moved:**
  - **Barbell Deadlift:** asked-for lockout knees 4 → 14° (they end at about 5° once the hips go back over the foot); the feet are still.
  - **Standing bar curls:** the forearms tip forward from 8° just as far as the thighs' skin needs.
  - **Romanian Deadlift:** from halfway up, the bar's place moves up to 4 cm ahead of mid-foot (rec.ahead; motion.js overMidfoot), so the body's weight stays 4 cm inside the heels (it had come to 4 mm). Dossier rule 3 rewritten to match.
  - **Seated Leg Curl:**
    - roller 2.2 cm further out;
    - lap pad 2.7 cm higher;
    - seat 8 cm shorter of the knees;
    - rules 5 and 6 measure against the skin.
- **Tests:** engine 964 / 964 (collide, motion, the four exercises' dossiers, approved); 37 figure browser tests.
- **The audit over all 209 records:** 13 pass (18 before). The five that no longer pass are drafts, never reviewed or shown, whose faults the thin capsules hid: Standing Dumbbell Calf Raise (dumbbells into the thighs), Standing One-Arm Cable Curl, and the three Triceps Pushdowns (the handle through the thighs at the bottom). Each is fixed at its own review.
- **For the owner:** the Romanian Deadlift and the Seated Leg Curl are ready for review again. The review sheet (bottom/top and start/curl, from the figure's view and from the side) was sent in the session.

## The keypad kept one digit on the iPhone (3.23, owner 29 Nov, screenshot of the assessment: Age 2, Height 8, Weight 6)
- **What happened:**
  - Each field showed only the last digit typed.
  - The app's keypad (js/ui/keypad.js) types over a field when it is opened (`fresh`, the value shown selected) and opens a field on focusin.
  - On the iPhone a tap on a key can take the focus from the field and give it back, so every key opened the field afresh and typed over it.
  - Not reproducible in Chromium. WebKit is not installed here; the iPhone check in CI now tries it.
- **Fix:**
  - The keypad cancels touchstart and mousedown as well as pointerdown, so a key never takes the focus.
  - The same field focused again while the keypad is up goes on as it was (no type-over, no select).
  - A focus lost within 0.5 s of a typing key is given back rather than closing the keypad. Next and Done clear that, as they move the focus on purpose.
- **Tests:**
  - **New regression, "The keypad types whole numbers":**
    - 2 then 6 is 26;
    - 26 again after a blur and refocus between the keys (fails on the old code with exactly the owner's symptom);
    - a focus lost to a key is given back;
    - Done still puts the keypad away.
  - The 10 Nov keypad test still passes. It caught a first version where Done straight after a digit was taken back.
  - **The iPhone check (tests/stress-webkit.mjs) now taps the assessment's Age and the keys 2 and 6 in WebKit,** and fails unless it reads 26. Load failures of the outside photo host during that step are not counted as the app's; only as many as there were outside requests that failed.

## Arabic, part 1: the layout (3.24, owner 29 Nov: "the +30 and other buttons in the rest timer is screwed … the font … placed in the right position in each and every button")
- **Cause:** `[dir="rtl"] .num{display:inline-block}`, meant for figures in running text, outranked every element's own layout in Arabic. Hit by it:
  - the rest timer's −30 and +30 (grid → block, the figure at the top of the circle);
  - the week card's day numbers (`.wkr-n`);
  - the coach's counters (`.cfor-n`).
  - The "buttons" are `label.hap`, so `:not(button)` was not enough.
- **Fixes:**
  - The display part now has no weight (`:where([dir="rtl"]) :where(.num,.metric,.stat)`): an element with a layout of its own keeps it. Checked: across Training, Food, Progress, Coach, a workout and its rest, every `.num` element now has the same display in both languages, except plain figures in text (inline → inline-block, as meant).
  - The workout's weight and reps steps are left to right, so they read "+2.5" and "−2.5", not "2.5 +".
  - The play icon is no longer mirrored in Arabic: media controls are not mirrored, only arrows that mean forward and back.
- **Test:** "Arabic layout":
  - −30 and +30 grid, the figure centred;
  - the steps left to right;
  - the week's day number a grid;
  - play not mirrored.
- 99 right-to-left, Arabic and rest browser tests pass.
- **Part 2 (next):** every Arabic string rewritten in Modern Standard Arabic (the owner: "no need to be Egyptian Arabic, just Arabic and use the right terms … remove the unnecessary words"), from the English, in batches.

## Arabic, part 2: Modern Standard Arabic (3.25, owner 29 Nov: "no need to be Egyptian Arabic, just arabic and use the right terms … remove the unnecessary words")
- **Rewritten from the English, not edited from the Egyptian:**
  - every value in js/i18n/ar.js (4,325);
  - the coach's answer bank (js/data/faq.js, faq-fuel.js: 315 answers);
  - the coaching cues (js/knowledge/cues.js: 83, still ten words at most);
  - the extra exercises' names (js/data/extra.js: 75);
  - the activities (js/data/activities.js);
  - template program and day names (js/i18n/exnames.js PLAN_AR).
  - Each was checked for the same placeholders and figures as its English.
- **Terms, one each:**
  - Set مجموعة, Reps تكرارات, Rest راحة, Warm-up إحماء, Cool-down تهدئة;
  - Lighter week أسبوع تخفيف, Coach المدرب, Food التغذية, Profile الملف الشخصي;
  - kcal سعرة, g جم, kg كجم.
  - Exercise names use the standard terms: قرفصاء، رفعة ميتة، ضغط بنش، ضغط ساقين، ثني، مد، طعن، تفتيح، دفع الورك.
- **Food names** are shown in standard words (دجاج not فراخ, خبز not عيش, حليب not لبن, أرز not رز). This is display only (nutrition.js msaFood): the database's aliases stay, and searching دجاج finds فراخ (FOOD_SYN).
- **Units** in the food screens, the targets and the chat go through `t("kcal")`, `tu()` and `tl()` (dict.js). A stored serving label stays English; it is shown in Arabic ("2 × بيضة كبيرة").
- **Still understood as people type:**
  - the colloquial and transliterated words (سكوات، بنش بريس، ليج بريس) still find the exercise. exnames.js keeps them as GYM_TERMS for matching only: exSpoken/exSaid in route-core, route-read, agent.js, the library search and the report.
  - standard Arabic is now read too: intent.js `fromMSA()` says a message in the words the readers know (أضف → ضيف, كيف أؤدي → ازاي اعمل, هذا الجهاز → الجهاز ده, ارفع سعراتي → زود السعرات), and route-ask reads that first. Where it reads as nothing, the words as typed are read instead.
  - every «example» the Arabic shows was tried in the chat; the ones that did not work were reworded.
- **Tests:**
  - the coach eval: 434/434. Its Arabic mustSay/mustNotSay now name the standard words (اجلس، طبيب، شخص تثق به، قرفصاء);
  - new intent tests for fromMSA;
  - the regression's Arabic day-name check reads الجسم كاملًا.

## Light mode, enhanced (3.25, owner 30 Nov: "need u to enhance the light mode in the app")
- **The dock is frosted white in Blue and Red light** (was the dark chrome bar in every mode). The open tab is the theme's action colour with white on it, still white on Signal Red in Red. Dark mode and Sage are unchanged. The dark bar was the heaviest thing on every light page.
- **Cards are crisper:**
  - fill .80 → .90 and edge .88 → .95;
  - a hairline ring in the card shadow, so a white card holds its edge on the pale ground.
- **Borders are one step darker** (Blue #C3CDDD → #B3BFD3, Red #BCDCE8 → #A9CCDA): chips, dashed "add" rows and outlined buttons read.
- **The page photographs are fainter in light mode** (.22 → .16): no grey murk under the cards.
- **Arabic, Progress's week:** the day letters were "الج، الخ" (a cut of names that begin with the article). They are now the narrow form, as Training's week shows them.

## Apple light mode, one Arabic typeface, buttons that look like buttons (3.26, owner 30 Nov)
Owner, with two screenshots: "there is no such thing as متبني ليك … the font, the sizes, who is which colour and how it sits … feels disjointed, not premium … text with no button, is this a PDF? … fix the contrast, make the white really white, with Apple light mode and the bubble theme."
- **"متبني ليك":** the current code says "مصمَّم لك" (3.25). The screenshot was the phone's old cached version: its other line read "جسم كامل أ", also the old wording. 3.26 replaces the cache.
- **One Arabic typeface:**
  - titles and text are both the phone's own Arabic (SF Arabic on an iPhone, as Apple's apps are set), with Readex Pro where there is none;
  - Alexandria, a second Arabic face for titles, is no longer used;
  - no faked bold.
- **Apple light mode (Blue and Red):**
  - the ground is #F2F2F7, cards pure #FFFFFF, type #000000;
  - Apple's secondary greys (#3C3C43, #6C6C70), separator #C6C6C8 and fills (rgba(118,118,128,.12));
  - a soft shadow, no tinted gradients;
  - photographs at .06;
  - the dock is white glass;
  - the Today card is a white card with the theme's colour on its button, not washed over it.
  - Sage keeps its own reference.
- **Buttons:**
  - every quiet choice (`.btn.d`: Keep it, Not now, Show more) and the Today card's second choices (I trained it: log it, Skip; Not now) are pills, grey or tinted, never bare text;
  - the protein row on Training, already a link to Food, has a tinted chip and a chevron.
- **Arabic:**
  - "+{n} g to go" is "تبقّى {n} جم" (it was garbled in a left-to-right run);
  - Skip is "تخطي" (not "تخطَّ") on every button;
  - "Recover." is "وقت التعافي.";
  - "You missed {a}" sets the day off in «»;
  - Profile's weight reads "84 كجم", the figure first;
  - a set's two lines have room between them.
- **Tests:** the reference-colour and light-photo checks now read Apple's ground and .06.
- **Swipes run the same way in Arabic (owner, 30 Nov: "swipe right to go left … doesn't make sense"):**
  - a swipe to the left is the next exercise, tab or page in both languages (exswipe.js);
  - the strips it moves along (the dock, a plan page's tabs, a workout's segments) keep one left-to-right order in Arabic, so the page and its strip agree;
  - the first-time hint shows the left swipe in Arabic too.
- **Contrast:** light mode's small grey (`--dim`) is #5E5E63, AA on the wells. The protein chip's figure is in the text colour, readable in dark mode too.

## The intro stays dark in light mode (3.27, owner 30 Nov)

- **The light band at the top and the flash at the foot:** in light mode the status bar took the light ground (#F2F2F7) over the dark intro, and the page ground showed around it.
- **The fix:**
  - The pre-paint script in index.html marks html `splashing` and sets theme-color to the artwork's black (`--sp-ink`, #040406) whenever the intro will show.
  - `html.splashing` paints the ground the same black.
  - js/app.js `liftSplash` gives both back to the theme's `--bg` the moment the intro starts to fade (the `spOut` animationstart), or on a tap, or when no intro runs. The ground eases back over `--m-move`.
  - theme.js applyLook leaves the status bar alone while `splashing`.
- **Test fix:** tests/sweep.mjs no longer mirrors drags in Arabic, because swipes run the same way in both languages.

## Back swipe from the right in Arabic; the coach's warm-up and the tab peeks in slices (3.28, owner 30 Nov)

- **Back swipe (owner: "it still gets back from the left side, while it should work from the right side"):**
  - In Arabic, js/ui/edgeback.js mirrors through `side()`: the strip is on the right edge (`[dir="rtl"] .ebedge`), the finger moves left, and the page leaves to the left.
  - This matches the page slides, which already come in from the left in Arabic (render.js pageMove).
  - The content swipes (exercises, tabs) stay unmirrored, as asked earlier the same day.
  - Test: "Back swipe in Arabic".
- **Responsiveness (owner: "the app needs to be faster in respond … has nothing to do with the animation"):**
  - Measured with Chromium at 4× CPU, on a profile with 200 sessions. No animation was changed.
  - **Coach warm-up:** opening Coach built the textbook index (kbsearch build) in one go 600 ms later. That was a 550 ms long task at 4×, about 0.2–0.5 s frozen on a phone. kbsearch.js and faq.js now have `buildSome(ms)`, which builds in slices. warmCoach runs them about 8 ms at a time, at idle moments. `build()` still finishes at once when a question comes first, so answers are unchanged (coach eval 434/434).
  - **Tab peeks:** the neighbouring tabs' peeks (exswipe.js prepPeeks) are built one per task. Safari has no requestIdleCallback, so both were built in one block a moment after every screen, and a tap made then waited for both.
  - **Checked and left as they are:**
    - One render per tap.
    - Pages of 100–290 elements.
    - The rest of a tap is style, layout and paint from the glass look. Arabic layout costs more because of text shaping.
    - The head's memo (headFresh per render) is kept: the head reads the language and some state that changes without a save.

## Sign-in with a passkey and the commitment board (3.29, owner 17 Dec)

- **Asked:** "make the sign-in page using Cloudflare", and a board where users compare their commitment.
- **Owner's choices:**
  - Own sign-in with passkeys (not Cloudflare Access).
  - Groups by invite code plus an opt-in public board.
  - Commitment measured against each person's own plan.
- **Directory note:** `server/` belongs to the Backend session in SESSION-RULES.md. The owner asked for it directly in this session, so it was built here.
- **Superseded by the owner's request:** NEXT-PHASE Part 5's "no accounts" line. The app still works fully offline and without an account; the account is opt-in.
- **Server** (`server/`: worker.js, webauthn.js, schema.sql, wrangler.toml, README.md):
  - A Cloudflare Worker and a D1 database, with no packages.
  - WebAuthn is verified with WebCrypto and a small CBOR reader. Attestation "none", ES256 and RS256, discoverable credentials, UP flag, rpIdHash, origin, single-use challenges with a 5-minute expiry, and a signature counter that may only go up.
  - Sessions are random bearer tokens, stored hashed, valid for 180 days.
  - It keeps only a name, the public flag, passkey public keys, sessions, groups and one commitment summary. Delete removes everything.
  - Board rows are judged "as of today": figures a week old show 0 for this week, and a whole week unreported ends the run and leaves the public board.
  - Groups use 8-character invite codes (no 0/O/1/I/L), 20 groups per account and 100 members per group.
- **Deploy:** steps in server/README.md. `RP_ID` must be the app's final address: passkeys do not move with the app.
- **Client:**
  - `js/data/cloud.js` holds the Worker's address. It is empty, so nothing shows yet.
  - `js/engine/cloud.js` handles the passkey ceremonies, the API, the per-profile token (`bunyan:cloud:<profile>`), and the last board kept for offline.
  - `figures.js` `commitIn` uses the same count as weekRunIn, so the board and Profile's "weeks kept" agree. `rate4` is the share of planned days over the last 4 full weeks, with each week capped at its plan.
  - Screens are in `js/ui/cloudsheets.js`:
    - the Habits card;
    - the board sheet: group tabs and Everyone, a header naming the columns, the invite code (Send the invite) and Leave;
    - the account sheet.
  - Handlers are in `js/ui/handlers/cloud.js`. The figures are sent 5 s after start and whenever the app becomes visible.
- **Privacy wording kept honest:** About, Profile's subtitle and the FAQ say what leaves the phone once signed in.
- **Tests:**
  - `tests/server.mjs`: 42 checks, the Worker on node:sqlite, a passkey made in the test, every refusal.
  - `tests/cloud-e2e.mjs`: 26 checks, the real app with Chromium's virtual authenticator and two people (English and Arabic), covering the group, the public board, offline, sign-out and sign-in, and delete.
  - Both are in CI.
- **Not done:**
  - Deploying, which needs the owner's Cloudflare account.
  - Rate limiting, which is a dashboard rule (README).
  - Name moderation, beyond stripping control and direction characters.

## The board's server points at GitHub Pages (owner, 18 Dec)

- The app stays on GitHub Pages: `server/wrangler.toml` now has `RP_ID` alieldinhosni.github.io and `ORIGINS` https://alieldinhosni.github.io.
- A passkey works only for that host, so these must not change once people make accounts.
- Every Pages site of this GitHub account shares that origin: only Bunyan should be published there while the board is in use.
- GitHub Pages on the free plan needs the repository public.
- Left for the owner: steps 1–3 and 5 of server/README.md, then the Worker's address in `js/data/cloud.js` (with the version bump).

## Faster and clearer, in the original design (3.30, owner 18 Dec)

- **The redesign was tried and dropped.** The redesign made in Claude was ported (PR #227) and then closed by the owner: "my original design looked way more premium, I need it back". What the owner wanted from it was its speed, plus simplicity that keeps the design's DNA.
- **Measured** in Chromium at 4× CPU, against the Claude prototype:
  - Per-tap processing is within about 2× of the prototype. Most of it is the new page's first layout, which happens either way.
  - The intro: 3.9 s to usable on every cold start.
  - Transitions: 0.46–0.52 s, against the prototype's 0.28 s.
- **Owner's choices, all done:**
  - **Intro once a day.** index.html stores the day under `bunyan:introday`. The day's first open plays the full intro; later opens go straight in, and app.js follows `html.nosplash`. Repeat opens are usable in 0.6 s.
  - **Snappier transitions.** `PAGE.ms` 520 → 300, `--m-page` 300, the dock highlight `HL_MS` 460 → 300, `--m-tab` 300, and a finger's landing `MIN_MS` 260 → 180. Same curves.
  - **Names under the dock icons.** Each tab is its icon over its name. The open tab has the pill behind it (the highlight now spans icon and name), tabs that are off have no circle, and the order is unchanged in Arabic. Simple mode's two- and three-tab docks are wider.
  - **Small labels in normal case.** The 91 tracked-capital label rules are listed in one `:is()` set to `text-transform:none`; the wordmark and the watermark keep their capitals.
- **Not changed:** the look (glass, glows, pictures, drawings, fonts, colours), and per-tap work beyond the shorter animations. A peek cache was considered and left out: it could briefly show stale content.
- **Tests updated:**
  - the intro, now checked once a day;
  - the one curve, now 300 ms;
  - the dock: every tab named and uncut, with the pill behind the open one, and the tab left goes back to plain.

## The month as a calendar, weight changes, and the month's challenges (3.31, owner 19 Dec)

- **Asked:** the owner sent screens of another training app and asked for "whatever could be implemented in Bunyan … but still keep the colour palette for Bunyan, and its DNA so we can only be unique".
- **Checked first, already in Bunyan, so not rebuilt:**
  - recovery from the books;
  - the body map with primary and secondary muscles;
  - records, the lifts' pages and the powerlifting comparison;
  - progress photos, measurements and InBody;
  - milestones and the month in review;
  - the workout bar, the guide, and the library's muscle and equipment filters;
  - settings for units, language, theme and first day of the week;
  - favourites and custom exercises.
- **New on Progress, in Bunyan's own cards and colours:**
  - **Overview, the month as a calendar** (`calCard`, figures.js `monthCalIn`):
    - weeks from the person's first day, and days trained filled in the accent; today is ringed;
    - beside each week, a gold mark when it was kept (as many workouts as the plan's days, as weekRunIn counts), dashed while it runs;
    - your streak in weeks and the days trained in the month;
    - ‹ › step back to the first month trained and forward to this one. Only the card changes: render's patcher keeps the element.
  - **Body, weight changes** (body.js `weightChangesOf`):
    - the latest weigh-in against the weight last recorded 3, 7, 14, 30 and 90 days back, and since the first;
    - a span with no weigh-in inside it, or none before it, shows "Not enough weigh-ins", never a 0;
    - a change is coloured only when it goes the goal's way;
    - the card shows only with two weigh-ins.
  - **Habits, this month's challenges** (figures.js `challengesIn`):
    - the month's volume and its best single workout, against the next of a ladder of round targets (25k … 500k for the month, 2.5k … 50k for a workout);
    - the targets are in the unit read, so lb has its own round numbers;
    - volume is the app's one formula: working sets only, with the body-weight share for body-weight exercises;
    - the targets are goals, not figures about anyone.
- **Tests:** engine (calendar rows and weeks, the ladder in kg and lb, the spans); regression (the calendar patched not rebuilt, weight changes with one and two weigh-ins, the challenges' figures equal to the engine's, Arabic right to left).

## The workout's timer and figures so far, an exercise's estimated max, the library's Done before (3.32, owner 19 Dec)

- **The same request as 3.31: the workout side.**
- **Timer** (js/ui/timer.js, from the workout's ⋯):
  - Countdown: two minutes to start, ±10 s (never below 10 s stopped), Begin, Pause, Start again, and Reset to what it was set to.
  - Stopwatch to the hundredth, with Begin, Stop and Reset.
  - Both are worked out from timestamps, like the session clock. A 100 ms interval repaints only the digits and the ring, in place.
  - It keeps running with the sheet closed. A countdown that runs out sounds the rest alarm (where the phone allows), buzzes where it can, says "Time is up", and leaves the sheet marked done.
- **The workout so far:** the ⋯ sheet opens with Duration (kept running by tickSession), Volume (formulas.js sessionVolume: working sets, body-weight share) and Sets logged.
- **Exercise detail:** the lift's estimated max over every session as a chart (Epley capped at 12, to the half unit, "≈"), and See progress opens the lift's Progress page.
- **Library:** a Show row with All, Done before (exercises with a logged set) and Favourites, beside the muscle and equipment filters.
- **Tests (regression):**
  - the figures equal the workout's;
  - the countdown counts, takes ±10 s, pauses and resets, and its digits are repainted in place;
  - a countdown running out with the sheet closed;
  - the stopwatch;
  - the chart and its link;
  - Done before and Favourites.
- **The timer, as in the other app's light screens:**
  - Begin is green and Pause or Stop is red, with the side buttons plain grey;
  - while a countdown runs, its length shows above the digits and the clock time it will ring (a bell) below;
  - the stopwatch has Lap, listing each lap newest first, and Reset clears them.
## Black and white in place of Sage, and haptics on every choice (3.33, owner 19 Dec)

- **Asked**, with the other app's screens: "I need the icons, fonts and the button to be looking like the screenshots … with the haptic touch on the button used very well. Also instead of the green theme … their colour palette, the one that looks like Uber."
- **Owner's choices:**
  - only Sage is replaced; Blue and Red keep their look;
  - a plain black ground.
- **Black** (`data-palette="mono"` as before, so a stored choice carries over; named "Black", Arabic «أسود»):
  - **Dark:** #000 ground; graphite cards (#1C1C1E, #2C2C2E); white type; the action a flat white pill with a black label; Apple's greys and system green, yellow and red for done, caution and danger.
  - **Light:** a white ground, the system's pale grey cards (#F2F2F7), black type, and the action a black pill with white labels.
  - **No photograph and no frosted glass:** #bgart is hidden and backdrop-filter is off throughout, which is also lighter work for the phone.
  - **The phone's own type:** SF on an iPhone, SF Arabic in Arabic, with the app's fonts as fallback.
  - **Icons:** the app's own icons, in a finer line.
  - **The dock:** a graphite bar, and the open tab a black pill; in light mode a pale grey bar with the open tab a black pill.
  - **The rest:** the 3D figure's stage in greys, and a black app icon made from the app's own mark.
  - **Today card:** the light-mode Today card rule now covers Black too.
- **Haptics:** every segmented choice (ranges, tabs within pages, the timer's mode and the like) now ticks under the finger through haptic.js hb(), as the commit buttons already did. A tablist (role="tab") stays a plain button. Off in Settings → plain buttons.
- **Tests:**
  - reference colours for Black;
  - Black light: type, no photograph, no glass, the system font, the dock pill, the flat black action;
  - Black dark: the white action;
  - the rest band in Black light;
  - the mark;
  - the design ratchet's hex ceiling lowered to 375.
- **Blue and Red enhanced too (owner: "blue and red could be enhanced … button, fonts, colour saturation and premium look"):**
  - every theme uses the phone's own type;
  - every theme's actions are flat pills in the theme's colour, with no gradient or glow;
  - the Today card carries the colour on its button only;
  - the grounds' coloured light is halved, and the photographs are less saturated (Blue .55, Red .6).
- **Light mode, every theme (with the other app's light screens):**
  - a white page, flat pale grey cards and controls (#F2F2F7), with no shadow and the faintest edge;
  - the workout bar, while a workout runs, is a soft green pill with a live green dot.

## Pages laid out like the other app's, in Bunyan's own design (3.34, owner 19 Dec)

- **Asked:** "I literally sent every page in the app so we can redesign Bunyan … combine the good things that we have with the good things in the screenshots"; build it directly.
- **One header on every page** (js/ui/phead.js) on Progress, Food and Coach:
  - the person at the start, which opens Profile;
  - the page's name large and bold;
  - line icons at the end for what the page does most (Progress: the month in review);
  - no subtitle, except that Coach keeps its goals and program on a line under the header.
  - Food keeps its loaf drawing, small, behind the name.
  - Training's greeting puts the person first too.
- **Progress's views are underlined words** (`.seg.uline`): Overview, Strength, Body, Habits, with a line under the open one, in place of a pill row.
- **Profile as one plain list**, like the other app's settings:
  - bold section titles;
  - rows straight on the page with a line icon (no tile) and a hairline between;
  - the person at the top plain (the orbit and the contour drawing are hidden), the three figures under a hairline.
- **The exercise page has About, History and Progress as underlined tabs**, the last two once it has been logged:
  - History lists every session (the same rows as the History sheet: sheets.js histRows);
  - Progress holds the records and the estimated-max chart.
  - Opening another exercise starts on About.
- **The workout's head:** the stage keeps 8 px more room, so the steppers stay in the bottom half with the phone's shorter type (WP-3). The timer stays in ⋯: a tappable clock would be a fifth control in the header.
- **A glitch found and fixed (also in 3.33):** in Black, turning the frosting off everywhere left sheets see-through, showing the page behind. Pages stay flat (#app has none in any theme); overlays keep it, and Black's sheets are solid graphite.

## The assessment, restyled (3.35, owner 19 Dec)

- **Asked:** "there are other parts in the screenshots … like the body figures, and the style of the assessment … taken and enhanced".
- **Every question:** the question large and bold; each choice a full-width tile with a ring at its end that fills when picked (no side bar); chips taller, a picked one in the theme's action colour; Next held at the bottom of the screen with the page fading under it (`.as-nav` sticky).
- **About you:** sex as two tiles; age, height and weight each a large number with a ruler under it to slide (js/ui/ruler.js). The field stays the control: the ruler writes it and sends an input event, typing (the app's keypad) moves the ruler, and nothing re-renders. kg / lb beside the weight (the existing `setunit`); the draft stays in kilograms. An empty field leaves the ruler at a usual figure and writes nothing until it moves, so no value is assumed. The ruler is drawn left to right in Arabic too, like the numbers on it.
- **What to bring up:** the whole body, front and back, above the rows, the picks lit; a muscle on the figure is a tap (js/data/bodymap.js `bodySvg` takes a tap function per side, `shapeOwner` names the muscle a shape belongs to; app.js answers `path[data-asm]`). The rows stay the way to every part and for a screen reader. In Arabic the labels keep front under the front view.
- **No sentences under the choices** (owner, 19 Dec: "no unnecessary message beside or beneath each button … this makes it look like an AI app, not professional"):
  - a choice is its name, with a picture: an icon for each goal and place to train (a new `home` glyph), bars of 1–4 for experience and for how active the day is; its old description is kept as `aria-description` only;
  - the questions keep their title; a sub-line stays only where it is an instruction (goals and focus: "Up to three", the squat check's how-to);
  - the textbook's figures that were sentences are now a word on the chip they cover: sessions a week for the level (KB.frequency) and hours of sleep (KB.sleep) say "Recommended";
  - kept, because they are safety: the doctor line once a health question is ticked, the over-45 line, the conditions line once one is picked, and the result page's disclaimer.
- **Tests:** a new regression test (ruler ↔ field, pounds, the sticky Next, figure taps, Arabic labels); the focus helper now taps the rows (`.asreg`), since the figure carries the same keys; the three checks that read removed sentences now check the same facts on screen (the fixed days shown picked, the Recommended chips).

## The workout's live stats, a rest wheel, the ⋯ rows, and two fixes (3.36, owner 19 Dec)

- **Asked:** screens of the other app's workout (the figures opening live stats with the body and a muscle chart; "Rest Timer" on each exercise opening a wheel; the ⋯ menu of rows with round icons); then "this part … taking too much space … collapsed or placed inside a ? icon" (Cardio & Sports' card) and "the upper bar in Progress … jumps up and down between the swipe of these four buttons and their sub buttons".
- **Live stats** (js/ui/lstats.js, sheet `lstats`, opened by the figures in ⋯):
  - rings for the sets logged of the workout's and the exercises begun;
  - the volume so far (Σ weight × reps);
  - the body with each lift's primary muscle full and its secondary ones lighter;
  - a radar of sets per muscle group, done over what the workout holds, with the same figures in words under it (js/engine/figures.js `sessionMusclesIn`, unit-tested).
  - Nothing is estimated.
- **Rest on a wheel:**
  - a chip beside ⓘ and swap shows the exercise's rest;
  - it opens a wheel from Off to 5:00 in 15-second steps (js/ui/ruler.js wheel);
  - Done keeps it as `entry.restSet` for this workout only; the program is not changed;
  - `startRest` uses it, and Off means no rest.
- **⋯ rows** have a round icon at the start; Remove is in red. The items are unchanged (27 Oct: nothing that has its own button).
- **Cardio & Sports' card** is a `<details>`: one line (title, stage, ?), with the rest behind "?". Open or shut is kept across a redraw (`V.zopen`).
- **Progress header:**
  - the range row is the same on all four views; Strength's body-half picker moved into the view as its first row;
  - a view is at least a screen tall, so switching never shortens the page under the finger;
  - switching while scrolled past the views brings them back to the top (`settleTabs`).
- **Fixed:** in Arabic, the Back muscle group read «رجوع» (the Back button) on Progress's sets per muscle; it now uses the muscle dictionary (`tm`).
- **Profile → You sheet** (owner, 19 Dec: "the design of these buttons looks poor … no space at the left edge … the sentences in the bottom look like bad design"):
  - the 3.34 plain-list rule had taken the padding off rows in sheets too, so it now applies to the Profile page only, and a sheet's rows keep their room from the edge;
  - each choice has its picture (bars for activity, an icon for each goal, shared as `GOAL_ICO` in js/data/goals.js) and a ring at the end, as in the assessment;
  - the goal descriptions are for the screen reader only;
  - the three footnotes are gone, and "Also training for" shows a 0 / 2 count instead.
- **Opening a page and going back no longer swings** (owner, 19 Dec: "when I click on this plan button, and get back the pages bounce left and right … I need no glitches"):
  - render.js `pageMove` used to slide the new page and a still copy of the whole old one edge to edge, a screen's width each way, which the iPhone's engine let fall out of step;
  - now only the new page moves: 24 px from the side it lies on, faded in from clear over 220 ms. It is held clear by its own style until the animation has it, and nothing is copied.
  - The fade was ruled out on 3 Nov because it switched off frosted cards' blur; since 3.33 #app has no frosting.
  - Unchanged: the plan tabs' slide, the dock tabs' swipe, and the Home Screen back swipe that follows the finger. The two tests that described the old slide now describe this.
- **The drawing around the profile picture is back** (owner, 19 Dec: "it was cool, get it back"): 3.34 had hidden the orbit and the contour drawing; they show again in every theme.

## Glitches, the workout like the other app's, and no sentences (3.37, owner 19–20 Dec)

- **Glitches fixed:**
  - **The keypad's keys moved** with one number field (Steps, Weight): with Next hidden, every key after it went up a place. Now each key has its own grid place, and Done is a tall key that takes Next's place when there is none.
  - **Progress's top moved** between the four views: the views and the range are held at the top as the page scrolls (`.pghead`, sticky, with the status bar's strip filled while held). Switching while held goes to where they are first held, so they stay put and the new view starts under them (view.js `settleTabs`, `syncStuck`).
  - **"Recommended" did not fit under the days:** days a week are rows now (`.aslist`), with the textbook's range tagged.
  - **Next went under the dock** in the assessment from Coach: the assessment is full screen from anywhere now.
  - **A sheet's tabs jumped** when the next one was shorter: the pane is at least 55 % of the screen, and the sheet goes back to the tabs on a change.
- **Assessment:**
  - the health questions, the conditions and the squat check are lists to tick in one card, short names with the full PAR-Q wording kept for a screen reader, and "None of these" first;
  - the squat check's how-to is behind ?;
  - what to bring up is chips (Full body first) over the body, as many as wanted: each is built to the top of the book's range and every day stays inside its time (js/engine/build.js targets), so more picks cannot overload a week. The parts of a muscle are one tap away under "Parts of a muscle";
  - food style takes several kitchens (js/engine/mealplan.js `stylesOf`, `styleToggle`, unit-tested), in Profile → Nutrition too.
- **"Fit the week to my time"** (and every coach card that opened the assessment) opens that one question on its own, then the plan it gives: `V.asd.only`.
- **Workout, as the other app's:**
  - ⌄ puts the workout away, saved and running, with no question;
  - the day's name and its clock sit over the exercise count, and Finish has its own button;
  - Discard workout is in ⋯, in red, asked once;
  - the figure and photographs are in ⓘ only, and ⓘ sits beside the exercise's name;
  - the finish page has a Details card: the duration, set on two wheels, and Discard workout, which deletes the saved session after asking.
- **Tabs inside a sheet swipe** (js/ui/paneswipe.js): the exercise's About · History · Progress and the timer's Countdown · Stopwatch. The pane follows the finger and changes past a fifth of its width or on a flick. Either way, the new one slides in from its side. A vertical drag stays a scroll.
- **No sentences:** under Steps and Morning weight; under the cool-down; under the timer; under pull-ups' sets (the box says Added weight); and on Progress, the weigh-in hint, the challenges footnote and the sets-per-muscle line.
- **Tests:** the workout helpers use Finish and ⌄. The tests that described the figure on the stage, the ✕ question, the five header controls and the removed sentences now describe this. New tests cover the swipes.

## One library and the Training menu (3.38, owner 20 Dec)

- The plan page has three tabs: My program · Programs · Exercises (`TPLAN` in
  js/ui/views/train.js, `PTABS.tplan` in js/app.js). Exercises is the library itself
  (`libSearch()` + `libBody()`, shared with the standalone library page `vLibrary`).
  Programs keeps your programs, the templates and the bodyweight pills (`bwPage()`).
- Templates are a two-column grid of square tiles (`.tgrid` in index.html), not a
  sideways row. The template hint line and the "all in one place" line are gone.
- Training menu: a clipboard button beside the avatar on Training opens sheet
  `trainmenu` (js/ui/sheets.js) with My program, Programs, Exercises, Favourites and Log
  cardio. `key("train")` now closes an open sheet first.
- The plan-page guide says "Three tabs" (tour v4).
- Test: "Library (3.38)" replaces "Programs & exercises".
- Progress views (owner, 20 Dec: Overview ↔ Strength and Strength ↔ Habits bounced the
  bar): Overview's first card had an 8 px top margin and Habits' 24 px, Strength and Body
  none, so the page moved under the held header and scroll anchoring moved the header.
  The first child of `.psec[data-pswipe="ptab"]` has no top margin and the pane has
  `overflow-anchor:none`. Test: "Progress views (owner, 20 Dec …)".
- Minimise (owner, 20 Dec, from the other app's screenshots): the workout's ⌄ drops a
  solid still copy of the workout straight down off the screen (handlers/session.js
  `minimise`, 320 ms) over Training, and the workout bar (js/ui/wbar.js) now shows on
  Training too when the workout is put away (V.train "hub"), rising in from under the
  dock (`.wbar.rise`). The bar ends in a round play button and resumes (data-continue)
  rather than going to the tab; the workout comes back up from below (`riseIn`).
  Reduced motion: no movement. Test: "Minimise (owner, 20 Dec …)".
- Discard (owner, 20 Dec): off the workout's ⋯ sheet. The Finish question (sets left)
  carries a red "Discard workout" line (askConfirm alt → ACT.askdiscard → the red
  "Discard this workout?"); nothing logged, Finish already is the discard question; the
  finish page keeps its Discard. Test: "Discard (owner, 20 Dec) …".
- Assessment focus (owner, 20 Dec): Full body (no pick) lights the whole figure; chips
  smaller and the figure held to the height left, so chips, figure and "Parts of a muscle"
  fit one phone screen. A part with no shape of its own lights its muscle (bodymap.js
  classes; new shapes for front/rear delts and forearm flexors/extensors). A muscle's row
  picture is lit when picked, shaded when not, and faces the side its pick is on, flipping
  over (`.bmflip`) when a pick moves it. Test updated in "Assessment look (3.35)".
- Assessment, one question a page (owner, 20 Dec, from the other app): STEPS gains
  "lapse" (Training lately, after level) and "stress" (after sleep), each as cards. A
  single choice (AUTO in views/assess.js: level, lapse, gear, job, sleep, stress) shows
  its pick, then moves on after 280 ms; Back returns with the pick kept; lists and
  multi-choice wait for Next. Test: "Assessment, one question a page …".
- Days a week, Recommended (owner, 20 Dec): read from the training status you are at now:
  mostly off for months trains a status down (advanced → intermediate → beginner), on
  and off makes an advanced lifter intermediate (KB.frequency, acute-variables). The book
  gives no frequency by goal, so the goal does not move it. Test: "Days a week, Recommended …".
- Exercise sheet (owner, 20 Dec): About/History/Progress by tap only (the 3D figure's drag
  swiped tabs). Progress is four cards — estimated max, heaviest, best set, most reps
  (prIn gains `mr`) — each saying "No data yet" where it has none, a line when it has
  nothing; the chart shows for any lift with an estimated max (it was weighted lifts only,
  so pull-ups at body weight showed an empty tab). Test: "Exercise Progress tab …".
- Weigh-in and steps with the keypad (owner, 20 Dec: glitches with the keyboard open):
  − and + change only the field (no redraw), the keypad keeps the field's focus through
  their tap, and on a touch screen the two fields are marked for the app's keypad in their
  markup, so the phone's keyboard can never come up first. Test: "Weigh-in with the keypad up …".
- Opening the library from a bodyweight pill scrolls to the top first (it opened mid-page).
- Page entrance (owner, 20 Dec: "Preview the day … flashes", and the dock's Train back):
  render.js pageMove came in from opacity 0, so the screen was empty for a few frames; on
  a light ground that read as a flash. It now comes up from 0.55, in place, over 200 ms
  (no sideways nudge, which WebKit would draw in place for a frame and then jump).

## The owner's colour system (3.39, owner 20 Dec: "the HEX codes are the source of truth")

- The six theme blocks in index.html (Blue, Red, Black × dark, light) are generated from
  the owner's spec, with the same roles in all six: --bg (60 %), --raised (30 %: cards,
  sheets, the dock), --accent (10 %: primary action, active tab), plus new --tertiary,
  --disabled, --input, --selected, --hover, --strong, --info. Old names (surface, sub, dim,
  faint, accentSoft, accent-tint, glass…) now point at these.
- Semantic colours: success #16A34A, warning #D97706, error #DC2626, information #2563EB
  in every theme; Blue dark's success is its brand green #83E85C, Red's information #496A9F.
- Contrast adjustments (documented in the CSS head of the theme blocks): success and
  warning as type on light grounds mixed 20 % to black; error and information as type on
  dark grounds mixed 25 % to white; Red dark's action fill #D9102D (white label 5.2:1, on
  #ED1735 it is 4.4:1); Blue dark's action label is its background #080F20 (6.2:1).
  Blue/Red have no given tertiary, disabled or input: derived as mixes of their own colours.
- No gradients, glows or photographs: the grounds are flat --bg, sheets solid --raised,
  cards bordered with no shadow, the background photographs off in every theme,
  accent-deep = accent (gradients collapse to one colour). The old light-mode override
  (white page, Apple greys) is gone. The workout and the figure stage take the theme's own
  --bg and --raised. Secondary buttons are --tertiary in every theme.
- tests/design.mjs: hex ceiling lowered to 302.

## Keypad, swipe, spacing, height units (3.40, owner 21 Dec)

- Tall sheet + keypad (Measurements "jumps up when I click on it"): js/ui/keypad.js `over`.
  A sheet that would not fit above the keypad keeps its place and height (frozen while
  typing, `html.kpad-over .sheetbox[data-kpfix]` gains bottom room) and scrolls the field
  above the keys at once; a short one is still lifted. Done gives it back as it was.
- Habits' heading jumped up on landing a swipe: the swipe's copy (#app.peek > .psec) now
  gets the same no-top-margin rule as the real pane.
- Exercises tab: room between the search and the filters; the hint is "Search exercises"
  (the full wording stays the field's aria-label).
- Black's photographs (program covers, the rest screen) are a warm bronze, not grey
  (owner: "the human figure … the normal human colour to break the dominant black"); the
  art itself is a one-colour red, so there is no natural colour to restore. The covers'
  dark veil is lighter (.40 → .18).
- The Training menu button by the greeting and its sheet are gone (owner: "is this button
  necessary"): everything in it was already one tap away.
- Height in cm or in inches (S.prefs.hunit), with feet and inches beside the label, kept
  in centimetres (views/assess.js hInches/ftIn, handlers/fields.js, profile.js sethunit).
- Updates wait (owner: "some pages flash when I open them, then when I close and reopen
  the app it works properly"): sw.js no longer calls skipWaiting on install. A new
  release used to take over at once and serve its files to the app still running the
  old one. It now takes over at the next launch, or when the app is come back to after
  30 s away with nothing open (app.js posts skipWaiting, reloads on controllerchange).
- The intro plays on every fresh launch (navigation type "navigate") and never on a reload
  or on coming back from the app switcher; the once-a-day rule and the sessionStorage mark
  are gone (an iPhone can keep sessionStorage across closing the app).
- The ⓘ on the workout stage was not tappable on an iPhone: it sat inside a line-clamped
  -webkit-box h1. The name is clamped in its own span (.ex-nm); the h1 is a flex row.
- A workout put away: Training's page (V.train "hub") is swipeable; the dock's Train and a
  swipe to Training land on that page with the workout bar, not on the workout (atRoot,
  asRoot, handlers/shell.js tab). Resuming from another tab skips the page entrance, so the
  rise is the one movement (it bounced).
- The logo in the colour system (tools/images.py icons): each theme's background flat and
  the mark in one colour, its accent, the drawing's engraving kept; no gradient, no glow.
  In the app the mark (.mk) is filled flat with --accent.
- The rest-day Today card (owner: "scattered … AI text"): no label over it, no "Recover.",
  no separate Next up line; under "Rest day" one line, "Next Full Body A · tomorrow";
  the button "Train today".
- Food on Training is one line that opens Food (owner: "a simple notification that
  directs me to food, then disappears from the training page"): a timed note or what is
  behind first ("Protein · 175 g to go", no sentence), else the head's food finding (its
  fix is on Food's ring), never the calorie card itself. Opened once, it is gone from
  Training for the day (S.prefs.foodSeen, handlers/train.js foodnote).
- Today's target (owner: "why the tempo doesn't match, which is right?"): the sheet
  explained tempo with a fixed 4-2-1-1 and reserve with a fixed 3. It now says the
  exercise's own: its tempo as four rows (lowering, pause at the bottom, lifting, pause at
  the top, each its seconds; 0 None, X Explosive) and "Today: stop with {n} left"
  (sheets.js tempoRows, numsS).

## Swipe after ⌄ on a workout opened cold (3.41, owner 21 Dec)

- Owner: still no tab swipe with an active workout. Cause: ⌄ drops a still copy of
  the page (motion.js stillCopy) that keeps `id="app"` and the logger's
  `[data-exswipe]` for 320 ms. render() → bindExSwipe ran while it was there, so
  `pane()` bound the touchmove listener to the copy. When the app had opened straight
  into the workout, the live `#app` had never been bound, so its page never swiped
  until a dock tap re-rendered. 3.40's test passed only because #app had been bound
  before the workout began.
- Fix: js/ui/exswipe.js looks only at `#app:not(.stillcopy)` (pane, tabsOf).
- Test: "A workout opened into from a cold start, put away and the page swiped at
  once…" (reload into the workout, ⌄, swipe → Food; motion on). Fails without the fix.
- Tempo question: tempo is the book's per phase, not per exercise (phases.js:
  phase 3 resistance 2-0-2-0 for every lift; phase 1 4-2-1-1; phase 2 2-0-2-0 strength
  / 4-2-1-1 stability). The same tempo on every lift in a block is correct.
- Keypad (same release): on an 844-tall phone the Measurements sheet and the keypad fit
  together, so 3.40's "over" rule (sheet height + keypad > screen) did not hold and the
  sheet was lifted ~240 px — the jump the owner still saw. js/ui/keypad.js over(): any
  sheet whose top leaves ROOM (160 px) above the keys stays put and scrolls inside;
  only a sheet whose top is down by the keys is lifted. Test runs at 760 and 844.

## Bring up: each part lights its own piece (3.42, owner 21 Dec)

- Owner: upper, middle and lower chest all lit the whole chest; the same for biceps,
  triceps, glutes; Inner thighs alone looked out of place.
- js/data/bodymap.js GEO: every part in js/data/parts.js is drawn as its own piece of
  its muscle's shape. The drawing's muscles are already separate pieces (glute: medius
  on top, maximus under; back calf: gastrocnemius, soleus lower; quads: rectus femoris
  between the vasti; triceps: long head medial, outer heads lateral; back: lats vs
  traps/upper back). Where one piece holds two parts (chest upper/mid/lower, delts
  front/side/rear, biceps peak/brachialis, hamstrings at the hip/at the knee), a band of
  it, cut by a nested <svg> viewport (no clipPath id, which stillCopy would drop).
  Bands are in the drawing's units, measured from the shapes' pieces (getBBox of each
  M-subpath). classes() returns pf/pb overlay lists; overlay() draws them after the
  base shapes, pointer-events none, fading in (ptIn, --m-micro).
- Grip lights the hands (normally never lit).
- assess.js: parts listed as they stack (PORDER: chest upper→middle→lower; calves
  gastrocnemius→soleus→tibialis). A muscle with no parts (Inner thighs) is the same
  opening row as the rest, with its one card "All of it"; .asfm-k CSS removed.
- Tests: engine (every part has its own geometry, each part of a muscle differs, the
  medius lights only its two pieces); regression "Bring up, parts (3.42…)".

## Bring up folds; workout swipe in WebKit (3.43, owner 21 Dec)

- Owner: ticking then unticking Upper chest closed "Parts of a muscle". It was drawn
  open only while a part was picked (fparts was never set). handlers/coach.js now hears
  `toggle` (capture) on `.asparts-d` (V.asd.fparts) and on each `.asfm-d` row (data-m →
  V.asd.fopen), so what was opened or closed by hand stays so across renders. Test:
  "Bring up, folds…".
- Owner, 3.42 on the phone: the Training page still does not swipe to Food with the
  workout bar showing. Chromium passes every route (⌄ then swipe; a dock tap then swipe;
  a cold start). tests/stress-webkit.mjs gains a WORKOUT SWIPE step that runs the
  owner's route in WebKit and logs what exswipe.js sees (target, pane, data-tswipe,
  bound, V state) so the iPhone engine's answer is known.
- Root cause found: Training with a workout put away is short (it ends at Log cardio),
  and #app is only as tall as its content. A swipe in the empty space between the cards
  and the workout bar landed on <body>, outside every swipe pane, so nothing heard it.
  Without a workout the page fills the screen, which is why it swiped there. exswipe.js
  onStart: a touch on body/html is the live #app[data-tswipe]; a passive document
  touchmove feeds onMove for a tab drag whose target is outside #app. Test: "A workout
  put away, swiped below its short page…" (1040-tall screen; fails without the fix).
- Keypad bounce, third report (owner, 21 Dec, 3.42 on the phone): the sheet ends where
  it began, so the bounce was the phone's, not the app's. Two causes, both fixed in
  js/ui/keypad.js: (1) the field was made a text field (mark) in the touchstart itself,
  under the finger; the browser lost the touch (its touchend never reached the page) and
  focused the field its own way, with iOS scrolling for a keyboard that never comes.
  Fields are now marked as soon as they are drawn (premark, in the MutationObserver).
  (2) A tap on a number field cancels its touchend and opens the keypad itself
  (focus with preventScroll), so the phone never focuses it; a touch that moved over
  10 px is a scroll and is left alone. Test: "Keypad: a tap on a number field is the
  app's…" (fails without the change).

## Profile picture: placed before it is kept (3.44, owner 21 Dec)

- Owner: "before I select the picture I should have the option to move it and place it
  in the right fit". js/ui/avcrop.js: the photo chosen opens in the circle it will fill
  (Profile picture sheet, "Place your photo"); one finger moves it, two pinch it, a
  slider zooms (1–4×); it always covers the circle. Save keeps the square the circle
  shows (256 px JPEG, as before); Cancel, or closing the sheet, lets it go.
  Position is kept in circle units (x, y from the middle as a share of its width; s
  over the smallest cover), so the preview and the saved crop agree at any size.
  `#sheet .avcrop-img` needs the id's specificity: the sheet's img max-width:100% capped
  the preview otherwise (preview and save disagreed). photos.js avatarFrom is no longer
  called (kept; the centre-crop fallback).
- i18n: "Place your photo", "Zoom". Test: "Profile picture…" extended (Cancel, zoom,
  drag, clamp, drawn size, Save).

## Assessment: one question a screen (3.45, owner 21 Dec; part 1 of 2)

- Owner: the assessment "looks like a PDF and AI form, not like a great app"; circled
  the optional extras crammed under each question. Agreed plan: one question a screen,
  motion between them (part 1, this); line drawings on the main choices (part 2, next).
- js/ui/views/assess.js STEPS is now 26 screens: sex, age, height, weight, goal, goal2,
  level, lapse, week (days), mins, wd, gear, gearx, focus, nolift, life, limits, health,
  meals, diet, avoid, powder, style, likes, sleep, stress. Old names kept where code
  points at them (week, gear, goal, focus, health, limits). gearx is shown only after
  "Something else" (a.gx; nothing picked there = bodyweight). OPT screens (goal2, wd,
  nolift, avoid, likes) say Skip until something is picked. AUTO adds sex, goal, days,
  mins, meals, diet, powder: one tap moves on after 280 ms.
- Goal: the main goal is one tap (data-as goal|k); up to two extras on goal2 (asm
  goals2, EXTRA_OK only). The old asgoal list handler is unused by the view now.
- setupstep: GROUP_OF {week:[week,mins,wd], gear:[gear,gearx], goal:[goal,goal2]}: a coach
  card's question walks its screens, then the plan (onlyLast).
- handlers/coach.js: numWhy per number screen; nextStep skips unshown screens; slideAs
  (PAGE curve, 32 px, from the side it lies on, RTL mirrored, none under reduced motion).
- CSS: .as-one spacing; asPick press on a picked card/row.
- Tests: helpers asAt/asTo; nine assessment tests rewritten to the new flow; new
  "Assessment, one question a screen (3.45…)".
- Owner, same day, while it was in review: short questions may share a screen if
  nothing scrolls; a single-tap question moves on by itself; the top arrow goes back a
  question. So: sex + age ("About you"), session length + fixed days (mins), meals +
  protein powder (meals) share screens (STEPS age, wd, powder gone; sex, mins, meals not
  AUTO); the header arrow is data-asback on every question (leaves only at step 0); the
  foot has Next alone. Main goal: eight tiles two across (.asgrid) so it fits. The new
  test checks every short screen fits at 390×844 without scrolling.

## Drawings, fewer words, steady tabbed sheets (3.46, owner 21 Dec)

- Assessment part 2: drawn choices (assess.js pic(), .ascards.aspics): sex (male,
  female) and where you train (gym, homegym, pushup, kit) as tiles, the drawing over the
  name, dim until picked, then in the accent.
- Owner: "enhance your drawing skills". The new drawings are built, not doodled:
  figures as one closed silhouette (≈7.5 heads; tapered limbs; Catmull-Rom through key
  points down one side, mirrored, so both sides agree; generator kept in the scratchpad
  draw/fig.py), objects as outlined forms with plates edge-on, two line weights (a, b).
  Upgraded with them: body (Progress › Body, a tape at chest and waist), barbell.
  GitHub topic pages the owner linked (ai-drawing etc.) are not reachable from this
  session and are raster AI generators anyway; not used. A CC0 illustration set added to
  the repo by the owner could be restyled into the app's line.
- App-wide words (owner: "not like AI forms"): explanatory sentences cut to a label or
  nothing — Food's target source ("Estimated from your profile.", the estimate still
  said as one), meal-plan start tiles, Progress empty states (weigh-ins, measurements,
  steps, cardio, calorie trend), the rotation schedule note and weekday offer, the
  weigh-in and backup cards, Nutrition settings' target note, favourites and My foods
  empties. Safety and plan-reasoning text kept. Coach and plan-check cards: title and
  action shown, the reasoning folded under Why? (pcheck.js why()).
- Exercise sheet (owner: History bounced down, Progress back up): a sheet of tabs
  (.sheetbox.tabbed: exdetail or a swpane) stands at full height.
- Tests updated for Why? and the short estimate line; new: tabbed sheet keeps its top.

## Settings read like an app (3.47, owner 21 Dec)

- settings.js grammar: group()'s footnote longer than 90 characters folds under
  "About this" (details.sg-more); a row's sub longer than 48 characters is kept for a
  screen reader only (.sr). One rule for every settings sheet, so no sheet reads as a
  form. 18 settings regression tests pass unchanged.
- Keypad, fourth report (owner, 21 Dec, iPhone, the You sheet): the page still scrolled
  up behind the sheet when a number field was tapped. Any focus() of a field scrolls the
  page on iOS, preventScroll or not. Now a touch never focuses the field: keypad.js
  open(el,true) types into it without the browser's focus ("virt"), the field wearing
  .kpf (its focus ring) and .kpsel (typed over); a tap elsewhere (not the keypad, not
  a .stp stepper) leaves it with change; Done and Next work without blur/focus. A
  mouse or hardware keyboard keeps real focus. Tests read .kpf where they read focus.
- Bring up does something (owner: "not just an assessment with no actual output"): new
  test builds a week for every muscle and every part. Found: Core picked stayed 6 sets
  (build.js filled a focus muscle only when a day was 1.5 sets short; now 0.5). With
  bodyweight only 10 parts had no exercise: the focus step now asks the builder
  (partCandidates via plan.js helpersFor, the draft's gear, level, limits) and shows such
  a part as "Needs equipment", not offered. Every part offered gets its exercise.
- Profile: a set name is its own button with a pen (glyphs.js pen), opening the rename
  box (owner: tapping the name did nothing).
- Contrast audit skips text inside a closed fold (it is not drawn).
- Height against a wall (owner, 21 Dec): js/ui/hwall.js. The height screen shows the
  figure picked (art male/female) standing on the floor beside a tape up the wall, one
  scale for both (0–230 cm over the wall's height; marks from 100, every 5 cm, figures
  every 10; in ft·in a mark every 2 in and the feet named). A finger on the wall sets
  the height where it is and drags it; − and + step 1 cm (1 in); the field above still
  takes the keypad and the wall follows. The figure is scaled for its own margin so the
  head meets the line (head 7.5, feet 157.5 of 164). Badge on the head line; the tape
  a raised strip; a floor shadow; lit while dragging; no re-render (style only).
  The horizontal height ruler is gone (age and weight keep theirs).
- Settings › App: Background follows the sun removed (owner: "we no longer have sun");
  the palettes hide #bgart, so the switch did nothing. skyGroup/hm gone from settings.js.
- Keypad: a hardware keyboard on a touch screen types into the field the keypad holds
  (digits, point, Backspace, Return as the field's own keydown).

## Workout polish (3.48, owner 21 Dec: "go ahead with the workout polish")

- How you feel (ready sheet), how hard the session was and how much work it was (finish
  page): each choice a tall tile with its level as a meter of rising bars (glyphs.js
  meter(n,of)), the meter and word centred, the bars lighting in the accent when picked.
  The ready sheet's explanatory line is gone.
- Same day, owner: one drawing reused for three questions reads poor. Each question now has
  its own drawing of what it asks (glyphs.js mood/gauge/load, the meter is removed):
  - How you feel: a face, from drained (eyes half shut, a sweat drop) to great.
  - How hard: a dial whose needle and arc go further round.
  - How much work: a bar with light plates, a fair load, then overloaded and bending.
  The picked tile draws in the accent and grows slightly.
- Plan tabs (owner, 21 Dec: "the whole bar jumps and shifts upwards" on My program /
  Programs / Exercises): when a tab landed, the page was scrolled by the difference
  between the real tab and the copy that slid in. On an iPhone that difference is a few
  pixels even at the top of the page, so the title and tabs moved up on every change.
  exswipe.js slidePlan now lines up only when the copy came in somewhere other than its
  pane's own place (the page was scrolled past the tabs, or the new tab is too short).
  The difference itself was real: the copy read its first card's top margin while
  `#app.peek>.psec>:first-child` forced it to 0, so Programs (24 px margin) came in 8 px
  high. It is now read with the peek class off (ownTop), so the copy stands where the tab lands.

## Exercise sheet tabs line up (3.49, owner 21 Dec: "why the inconsistency")

- About, History and Progress each began with their own first block's margin: About and
  History touched the tab line, Progress stood 12 px under it. All three now sit in one
  pane (`.exd-pane`), 16 px under the line (`.exd-tabs` margin), first child's margin 0.
- History at body weight with nothing counted as load (a calf raise) said
  "0 kg · estimated max —"; it now says the reps the session came to ("24 reps").
- Activity in You (owner: the bars said nothing, and two levels had the same bars): each
  level drawn as the week it means (glyphs.js active(i)): at a desk; walking; a screen and
  a dumbbell with three dots; running; a barbell pressed overhead. Plain line drawings
  without the pill behind them, accent when picked.

## Training redesign, batch 1, and drawings that mean their answer (3.50, owner 21 Dec)

- Asked: go page by page in the assessment's spirit, starting with Training and the
  workout; and "same drawings for all of them?" on the assessment's bar icons.
- **The day page says what the workout will ask** (owner's question, 3 Nov and again
  now: the day said 3 × 6–10, the workout 12–20 at tempo 4-2-1-1). Each row shows the
  dose from engine/blocks.js `blockDay`, the call that starts the workout, run through
  `asStarted` (the block as the next workout would begin it, S.block left as it was).
  A line over the list names the block, week, phase and tempo. Edit still changes the
  program's own numbers, used with blocks off.
- **Pictures:** every row on a day has the exercise's picture with its number on the
  corner; each training day on My program shows its first three lifts as overlapping
  round pictures. Rest days are a thin row with no "Tap to add exercises" line (kept for
  the screen reader).
- **Today's card:** on a day to train, the body figure lights what the workout trains
  (primary full, secondary lighter) where the dumbbell badge was.
- **Assessment drawings** (glyphs.js), replacing the 1–4 bars:
  - how long lifting: a sprout, a young plant, a tree, an old broad tree (grow);
  - training lately: a month's calendar, ticked through, patchy, nearly empty (cal);
  - the rest of the day: at a desk, walking, standing at a counter, carrying a box (job);
  - stress: a head with a still line, a swell, a jagged line (mind).
- Workout ⋯: "Something hurts?" has a plaster, not a water drop.

## Workout: the rest as a stopwatch (3.51, owner 21 Dec: workout pages in the redesign)

- The rest band's flat bar under the clock is now a stopwatch at the band's start: its
  arc is the rest left (`#restBar`, stroke-dasharray of pathLength 100, still painted
  each tick by paintRest), dimmer while paused. A dial with twelve marks was tried and
  read as a sun.

## Progress → Body, drawn (3.52, owner 21 Dec: the redesign, Progress after Training)

- **Measurements as a tailor's chart** (progress.js `measFig`): a figure with the tape
  round neck, chest, arms, waist, hips, thighs and calves, each place's latest figure
  beside it and the change since the one before (left to right in Arabic too); a place
  with nothing yet is a dashed tape and a dash. The card opens the measuring sheet. It
  replaces "No measurements yet." and the rows of figures. Mirrored in Arabic.
- **Body composition, missing data:** the paragraph is gone; "To estimate body fat, add"
  then a button for each missing figure (height opens You, the others Measurements).
- **Drawings from a real icon set** (owner, 21 Dec: "are those drawings accurate and
  related to their buttons?", then "very poor drawing" of the hand-drawn set). The
  choices now use Tabler Icons 3.61.0 (MIT, licence kept in js/data/tabler.js, only the
  icons used, in the offline cache):
  - goals: flame, scale, flexed biceps, barbell, sprinter, heartbeat, stretching, apple
    (assessment, Anything else?, Profile → You);
  - training lately: calendar ticked, repeating, crossed out;
  - how you feel: five faces.
  The owner kept the hand-drawn ones for activity, the rest of the day, lifting
  experience and stress ("the old ones were better"), so those stay as in 3.50.
  The effort dial and the loaded bar on the finish page stay drawn here.
  Physical work redrawn (owner, 21 Dec: "just change the circled one", "still doesn't make sense", then "could be simple hammer and wall brick"): a hammer over a brick wall.

## Food, drawn (3.53, owner 21 Dec: "be more creative", "go ahead with Food")

- **Water in a glass** (food.js `waterGlass`): a glass beside the day's litres, filled
  to the share of the goal met, its surface two waves drifting (one each way, slowly;
  still with reduced motion), the level rising with each glass. The glasses row and +
  stay under it; the strand drawing is gone.
- **Meals as place settings** (food.js `mealPlate`): each meal's tile is a plate between
  a fork and a knife. Empty, the meal's own sign sits on it; eaten, the food on it is
  the meal's protein, carbs and fat by their share of its calories (4/4/9), in the macro
  colours.
- Words: the calorie ring's caption "Under what building needs" read as half a sentence:
  now "Too little to build muscle" (and "Too much to lose fat"), with Arabic.
- Coach's check-in buttons: "Build a  2  -day week" had gaps round the figure (the
  button lays its children out with a gap); the label is one span now.

## Coach, the plan page, and the assessment audited (3.54, owner 21 Dec)

- Asked: "go ahead with Coach"; the plan page "looks like too much"; then "this
  assessment needs to be super helpful and accurate … they will pay for it … make sure
  the algorithm works right … if anything needs to be added or adjusted, do it".
- **Coach check-in:** "What got in the way?" is a grid of tiles, each with its picture
  (Tabler: hourglass, road, mountain, eye, puzzled face, a person missing, thermometer),
  not a wall of chips.
- **Plan page:** each card keeps its figures; every explanation folds under one "Why?"
  per card (daily targets, training, meals). Steps has footprints, not a squiggle.
- **The audit** (300 seeded profiles: sex, age 19–67, 155–194 cm, 48–135 kg, every goal
  and level, 2–6 days, 30–90 min, gym/home/bodyweight, sore spots, focus; each plan held
  to rules). Energy was already right on every one (Mifflin-St Jeor × activity, the
  floor, the goal's change, protein lean-adjusted above BMI 30, macros adding up).
  Found and fixed:
  - **Meals fell short of big targets** (45 of 300 over 10% under; one 28% under):
    the day's balancing stopped after twelve carb steps. Now it runs until the day is
    within 4%, protein first while short, carbs then fat, round-robin; with every
    portion at its largest, a top-up (yogurt, laban, lupini, dates, banana, oats, nut
    butter, nuts) is added within the diet and exclusions; protein short with energy met
    is traded in for carbs and fat. Now 1 of 300 outside 10% (a small target whose
    smallest portions add up over), 2 under 90% protein.
  - **Conditioning ignored kit and sore spots:** rope jumping went to people with no rope
    and to sore ankles. Now bodyweight intervals at home, brisk walking for a sore knee
    or ankle, and in a gym the rower, the recumbent bike for a sore back, the elliptical
    for a sore knee or ankle. The medicine-ball pass (a stand-in for plyo push-ups) only
    for someone who has a ball.
  - **Sessions ran past the time given** (30-minute sessions planned at 40–55): the
    trim now takes accessories down to one, every set down to two (the main lift too),
    then the goal's additions last.
  - **Beginners over what they recover from** (a beginner on six days of mobility: 26
    back sets against 12): a weekly ceiling per muscle (landmarks.js ceilingFor) for
    every goal, sets off the lift that trains it most, never under two, then a lift goes.
  - **A day they asked for left empty** (six days at body weight gave five): the builder
    never repeated an exercise in a week, so a small kit ran out. Now the same exercise
    may come again on another day, never twice in one.
  - **Volume under the range from time or kit** (about two in five plans with 2 days or
    30 minutes or bodyweight): said on the plan, with the muscles named and what closes
    the gap (a day more or longer sessions; or more equipment).
- **A permanent test** ("Assessment audit: …", 80 profiles): kit, sore spots, days,
  time, Mifflin-St Jeor, the floor, macros adding up, meals within 15% and protein over
  85% must hold on every one.

## One source of truth: the coach agrees with the plan it built (3.55, owner 21 Dec)

- Asked: "no contradiction between what the coach sees and the assessment … it should be
  the coach who built the plan … one source of truth across the whole platform".
- Checked: 150 people through "Use this plan", then the plan check on what it built.
  Three kinds of finding came back, each the two sides reading differently:
  - "A lot of volume" on beginners' six-day weeks: the weekly ceiling gave up when a day
    was down to two lifts at two sets. It now takes a set from any lift that has more
    than two, else a lift from any day that keeps one, before stopping; a goal that
    builds to a range is held at the line the check calls too much (1.3 × the ceiling).
  - "Heavy enough for strength?" on a bodyweight strength week: the plan leaves body-
    weight reps open (no load to set); the check now judges only loaded main lifts.
  - "Some muscles get little training" with Balance the volume offered: the button
    balanced up to the longest day already in the plan, past the time the person gave,
    and the builder trimmed for time after balancing. Balance now keeps to their time
    (mins − 8 for the warm-up, as the builder), and the builder balances once more after
    its trims, ending where the button would.
  After: 0 findings on 150 fresh plans.
- Test "One source of truth: …": 40 people, nothing found on the plan just built; and a
  muscle-building week with the legs taken out by hand is flagged ("vol-low").
- **The coach notices a change made by hand** (owner, 21 Dec: "any later change … in the
  food or the training, done manually, the coach should spot it and act upon it … let him
  know what it should cause based on his goals, and the next steps"):
  - js/engine/drift.js keeps the coach's copy of what it built (S.coachBase: the days and
    their sets, the calorie and protein targets), made by buildPlan; the coach's own later
    changes (plan check fixes, Balance the volume, check-in and monthly changes, a part
    added) move the copy (rebase), and a plan it never built has none, so only a change
    made by hand is ever a difference.
  - The plan check reports it ("drift-train", "drift-food"): each change named (taken out
    of, added to, sets, days; calories, protein), then what it causes for this goal: a
    muscle under the goal's range or past what is recovered from (volume.js count, the
    landmarks' range, as the builder); calories at maintenance on fat loss ("your weight
    will hold"), no surplus to build on, under the floor; protein under the goal's g/kg.
    "Put it back" returns the coach's version (Undo); "Keep it as it is" makes the change
    the plan the coach measures from. Severity 2 when it works against the goal.
  - One card a change: while it shows, the findings it stands in for (calorie and protein
    findings, the meal plan off its targets, volume low/high when it is the cause) are
    left out. head.js ranks them (drift-food 74 / drift-train 58 when against the goal).
  - Balance the volume with no session time given balances to an hour less the warm-up
    (or the longest day), as before; with a time given, within it.
  - Test "Coach spots a change made by hand: …"; the "One source of truth" test now
    expects the legs taken out by hand to be told as that change.
  - Next: a one-off change inside a workout (an exercise skipped or swapped) noticed when
    it repeats.

## The coach notices a workout change that repeats (3.56, owner 21 Dec: "do both in the right sequence")

- A finished workout keeps what the plan asked for and was left untouched (session
  `skipped`, names; an exercise added during the workout, `live`, is never a skip), and a
  replacement keeps what it stood in for (entry `swapFor`).
- engine/drift.js `workoutDrift`: for each day of the plan, its last three workouts. An
  exercise skipped in two: "{x} keeps being skipped", with what dropping it costs (its
  muscle's weekly sets without it against the goal's range, or "costs your goal
  nothing"); "Take it out of the plan". Replaced by the same exercise in two: "You keep
  doing {y} instead of {x}"; "Make {y} the plan" (same sets, reps, rest). Once is a
  one-off and says nothing. Both fixes are the coach's, so its copy moves (rebase), with
  Undo. Plan check id "drift-workout"; head.js ranks it 50 when it costs the goal, else 22.
- Test "Coach spots a workout change that repeats: …".
- Rest band (owner, 21 Dec: the stopwatch pushed the band and Log set off the right edge on the phone): the stopwatch is 40 px, the band never grows past its column, the word Rest gives way under 430 px wide and the stopwatch under 340. Test "Rest band (owner, 21 Dec …)" at 390/375/360/320.

## Progress → Habits, drawn (3.57, owner 21 Dec: the redesign, after the workout changes)

- A habit with nothing logged yet is one drawn card (progress.js `habitEmpty`): what it
  is (Tabler: a knife and fork, footprints, a runner), one line, and the way to start
  (Log food, Log steps, Log cardio or a sport), in place of the dashed box, the empty
  chart card with a dash, and the lone button. The test that looked for `.empty` also
  accepts `.pgnone2`.

## Progress → Overview: weigh-in road, measurements on the body (3.58, owner 21–22 Dec)

- No trend yet: the hero card draws the last 14 days as a road of dots, the days weighed
  filled, and says how many of the four weigh-ins over two weeks are still needed
  (progress.js `weighRoad`). Before, it was a sentence.
- Body measurements: the hand-drawn outline the owner called "the poorest drawing" is
  gone. The chart now draws the app's own anatomical figure (bodymap.js `bodyView`,
  cropped by `MEAS_VB`) with a tape at each site (`MEAS_AT`: neck, chest, arms, waist,
  hips, thighs, calves), dashed until measured, accent once logged, labels to the side.
- Live figure (mannequin.js): once played or paused by hand, the figure is no longer
  paused again for being slow (`chosen`); it still drops pixels. Before, a slow phone
  (or CI's software graphics) could pause it between two taps, so the next tap on the
  button played it instead of pausing. Found from the flaky "Live figure: the Seated
  Chest Press …" test, which now passes 8/8 runs locally (failed about 40% before, on
  main too).

## Workout dose per exercise; workout and warm-up drawn; warm-up follows the assessment (3.59, owner 22 Dec)

- **Formula/prescription change (recorded per CLAUDE.md).** The block's phase put the
  resistance section's reps and tempo on every lift, so a sit-up and a single-leg calf
  raise read the same as a bench press. The book doses the parts of the workout on their
  own (knowledge/phases.js PHASE_VARIABLES); phase.js `phaseDose(e, ph, compound, kind)`
  now follows it, `doseKind` choosing the kind:
  - core (movement "core"): the phase's activation.core: phase 1 12–20 at 4-2-1-1;
    phases 2–4 8–12 at 2-0-2-0 (3 and 4 say "as phase 2"); sets from the same section.
  - one leg / unstable surface (`STAB_RE`): in phase 2, the book's stability-exercise
    tempo 4-2-1-1 (the stable lift keeps 2-0-2-0).
  - phases 4–5 single-joint lifts: already kept the growth range (our choice); now
    also the growth tempo (2-0-2-0), not the explosive one.
  No stored history holds a dose computed this way (it is applied when a workout
  starts), so there is nothing to recompute. Reps in reserve stay the block's (ours; the
  book gives none). Engine tests in phase.test.js; regression "Dose by exercise …".
- Exercise screen: the tempo is drawn as the rep's path (down, hold, up, hold, widths in
  seconds; session.js `tempoGlyph`), the reserve as reps kept back (`reserveGlyph`,
  mirrored in Arabic), and the exercise's muscles lit on the anatomical figure at the
  stage's top end (`stageMuscles`, main muscle lit, helpers shaded).
- Warm-up: the day's muscles lit front and back in the header; a heartbeat trace on the
  pulse step that runs with its timer; the ramp-up drawn as bars climbing to the working
  weight (`rampSteps`), or a staircase when the weight is not known yet.
- Warm-up follows the assessment (owner: "should understand if I am training at home,
  gym, or whatever is there in the assessment"): `warmOf` passes travel mode's kit
  (`travelGear`, moved to state.js) else the assessment's, the limits, and `avoid`.
  Drills and squat-check work a limit rules out are dropped; the pulse raiser is chosen
  the way plan.js `condFor` chooses conditioning: gym, gym with a bad back (recumbent
  bike), gym with a knee or ankle (bike or elliptical), home, home with a knee or ankle
  (march and step, no jumping jacks), run, or walk. Regression "Warm-up follows …".

## Progress Overview and Profile drawn; the dose line calmed (3.60, owner 22 Dec)

- Overview hero: the goal's lane on the weight trend (progress.js `lineChart` o.band),
  from where the trend is measured (its last weeks) at the goal's pace, with a key. The
  line inside, above or below the lane is the chip's verdict, seen; it also settles a
  trend of −0.38 shown as −0.4 beside a goal of −0.4 to −0.9 and called slower.
- Highlights: each row draws what it counts over the range: week-by-week bars for
  workouts and hard sets (`weekly`, `bars`), the line of the lift that moved most.
- Recent workouts: each row shows the muscles it trained, front and back, the most
  worked lit fullest.
- Profile: the goal's icon by the goal; Training shows the week's training days (a plan
  pinned to weekdays only), Nutrition the macros as a ring by their calories (4/4/9),
  App the palette's swatch.
- Workout dose line (owner: the 3.59 drawn line "looks like too much"): the reserve
  dots, the tempo trace and the dotted underlines are gone; the dose is three figures
  (reps, leave, tempo) with their words under them. A tap still explains it.
- Progress views: a view that opens with a section heading (Habits) sets it where a
  card's first line sits (`.psec>.pglbl:first-child`), so swiping from Body to Habits no
  longer moves the first words up 15 px. Regression "Progress views (owner, 22 Dec …".

## Assessment result, meal page and food likes drawn (3.61, owner 22 Dec: "these pages could be really enhanced, do your best")

- Shared plate drawing: js/ui/plate.js `plateSvg(tot)` (moved out of views/food.js
  mealPlate so the assessment can draw it too; a view may not import another view).
- Daily targets (assess.js `dayRing`): the five same tiles became the calories as a ring
  cut into protein, carbs and fat by their energy (4/4/9), the grams and shares beside
  it, water and steps on one line under (the steps figure no longer overflows its tile).
- Weekly training load (`loadBody`): front and back figures lit by each muscle's weekly
  hard sets against the bottom of its range (fully lit: reached), with a one-line key;
  bars in one colour (warning when under range) instead of a random colour per muscle,
  and the figure is the sets alone ("6", not "6 / 16"); "hard sets a week" in the head.
- Meal plan: one list (the half-width grid rearranged itself when a meal opened), each
  meal drawn as a plate of its own protein, carbs and fat. Fixed: "g" was English in
  Arabic ("77 g البروتين"); now tu(" g").
- Meal page (food.js vMeal): opens on the meal's plate (its sign when empty), the
  calories against the plan's ("of 732 planned", with a bar), macros with their colour
  dots; the dashed "No items logged yet" box became one quiet line; the plan's rows say
  kcal.
- Food likes step: each kind has its Tabler drawing (egg, bread, salad, avocado; added to
  js/data/tabler.js) and how many of it are picked.

## Food and Coach redesign; no "From the textbook" (3.62, owner 22 Dec: "go for both")

- Food's fuel card no longer says "From the textbook" / "From your log and plan" (owner:
  "no need"); the source stays on the card as data-src for checking.
- Food's calorie ring: the eaten arc is cut into protein, carbs and fat by their calories
  (4/4/9) in the macro colours (food.js heroRing(pct, e)); plain accent arc when nothing
  logged has macros.
- Food's "Your plan" card shows the planned meals as their plates with their calories
  (js/ui/plate.js).
- Coach's "This week": the bar became the week day by day (coach.js weekStrip): each
  day's workout (done filled, to come ringed, missed in the warning colour where the plan
  pins days to weekdays, rest a dash) over its protein (reached a dot, short a ring);
  today highlighted; from the right in Arabic. The header's goal line has the goal's
  drawing, as on Profile.
- Assessment result (owner, 22 Dec, circled): the line under "Use this plan" is gone; the
  low-volume note is one line ("7 muscles under your range: a day more, or longer
  sessions.") with the full sentence under Why?; "Coming back" is folded to its title and
  one line, the four changes a tap away.
- Leave out (owner: "more options … like an app"): 14 choices in two cards of rows,
  allergies and intolerances (dairy, eggs, gluten, tree nuts, peanuts, sesame, soy,
  shellfish) and foods you don't eat (red meat, poultry, fish and seafood, organ meats,
  beans and lentils, fried food). Each is a rule on the food database's ids
  (engine/mealplan.js MORE_NO, AVOID_OPTS), one list for the assessment and Food's
  settings. Green beans are not counted as beans.
- Cuisine: no new kitchens. The meal plan's plates exist for five (egy, lev, gulf, med,
  intl); the database has no Indian, Turkish, Iraqi or Iranian dishes and only one or two
  Maghrebi or Asian ones, so a new kitchen would be a label the plan cannot cook (CLAUDE.md
  Honesty). Each kitchen's row now shows its picture and three of its dishes (KITCHEN).
  To add a kitchen: its dishes into foods.json with their nutrition, then plates with that cu.
- Food likes: a search (as_lq) that hides what does not match in place, in both languages
  (lqNorm folds Arabic marks and letter forms), no redraw (handlers/fields.js →
  likesFilter); each kind as rows with the food's picture and a tick, six in sight and
  "Show all n". Noted: two foods share the Arabic name "دجاج مشوي" in foods.json.

## Training's top, compact (3.63, owner 22 Dec: "took no space, used the space better …
## the drawings in Bunyan look really cool, I don't really care about the greeting")

- The greeting block is gone from Training. The week rail is the top of the page,
  frameless (.wkr2): one row with the person (Profile), the date as the title on this
  week (another week keeps its name and dates), "n of m done", Today when away, and the
  calendar; the sky for the hour (home.js topSky) behind the row; the seven days under
  it with their marks only (the day's workout word is the Today card's to say). The
  progress bar is gone. During a workout (no rail) the top is the date and the person.
- The Today card now starts within 230 px of the top (about 600 before). Regression
  "Training's top (3.63) …". The avatar keeps its .hacts wrapper (the guide's tip and
  tests point at it).

## Progress → Overview, the reference app's "You" in Bunyan's way (3.64, owner 22 Dec)

Phase 1 of 3 (2: Body as Measurements; 3: Strength as Exercises, and History). The tab
keeps its name: "You" is Profile in Bunyan.
- Activity (progress.js activityCard): a bar a week over the range, Duration (activeMs),
  Volume (Σ weight × reps of working sets, CLAUDE.md) or Workouts (V.pmet, data-pmet),
  this week's figure on top. Replaces the week dots card (the week against the plan is
  Training's top row and Coach's strip).
- Muscle recovery (recoveryCard): from the coach's own model (engine/recovery.js
  muscleStatus, 25% steps, the same numbers as Training's "too soon"): an overall ring;
  the body as a fatigue map (each muscle shaded in the warning colour by how far it is from
  recovered); the five least recovered, each drawn and tinted (green ready, warning low)
  with its %; all eleven a tap away in Push / Pull / Legs / Core with "Ready Thursday" or
  "Last trained …", and how it is worked out (and what it does not know).
- This week's muscles (weekBodyCard): front and back lit by working sets, and the ranked
  list of sets per muscle under it.
- Muscle split (splitCard): working sets per muscle over the range as a web, each corner
  the muscle drawn and lit by its share, with its count.

## Progress → Body: goal weight and the month's weigh-ins (3.65, owner 22 Dec)

The reference's Measurements, Bunyan's way. Left/right sites were considered and
declined (owner agreed): single sites keep the existing history and the figure chart.

- **Goal weight** (`S.profile.goalW`, kg, user-set in the `wgoal` sheet; stepper id `gw`).
  Saved with `goalW0` (the weight when set) and `goalWd`, so the bar runs from there.
  "At this pace, around {month}" only while the 28-day trend heads to the goal and
  arrives within two years; a trend moving away says so. The goal is the chart's
  dashed level line only when near the line's range (`goalRef`). Removing is a button.
- **Weigh-ins calendar** (`weighCal`): five weeks, weighed days filled, today ringed,
  a week ticked at two weigh-ins (the coach's ask). Under it, what the trend still needs
  (four weigh-ins over two weeks of the last 28 days, `weightTrendOf`).
- Tabler `check` and `target` added. Test: "Body (3.65)". The dock test now scrolls to
  the real bottom (3.64 made Progress longer; fixed on the 3.64 branch too).
- Known, not from this change: in Arabic the range segment's indicator sits off-screen
  left (`.seg-ind`), widening a full-page screenshot.

Next (proposed to owner, awaiting choice): 3.66 Exercises (muscle-figure rail with
readiness, grid view, drawn equipment sheet), 3.67 Create exercise (type + muscles on
the figure), 3.68 Generate workout from recovery, gear and phase.

## Library: Exercises, your own exercise, a quick workout (3.66–3.68, one release v368, owner 22 Dec)

The reference's Library, Bunyan's way. Owner: "finish them all now … then merge".
Routines as a separate idea were left out on purpose: in Bunyan a routine is a day of
your program (one source of truth).

- **3.66 Exercises** (`js/ui/exfilters.js`, shared by the library and the add/swap
  picker): a rail of muscles drawn with Bunyan's figure (`muscleFig`), each with the
  coach's recovery % where `muscleStatus` has the muscle recovering; a tap filters, a
  second clears (`data-exm="All"` on the active tile). Favourites is the library rail's
  first tile (`data-exw`). One Equipment button opens a tray of drawn kit in place
  (`js/data/gearart.js`, `V.exeOpen`), not a sheet over the picker. Done before as a
  pill. Grid/list toggle kept in `S.prefs.exgrid`; grid cards have their own bookmark.
- **3.67 Your own exercise** (`js/ui/newex.js`, sheet `newex`): name, how it's logged
  (weight & reps, body weight & reps, one side at a time, timed hold), kit, main muscle
  (tiles) and others (chips), with a front/back figure lit as chosen. Stored in
  `S.myEx` as `{n,m,k,e,x}`; `js/data/exercises.js` `MINE`/`customOf` make `kindOf`,
  `muscleOf`, `secondaryOf`, `isUnilateral` read it. Not offered, on purpose: distance
  & time (that is an activity), assisted (−kg, the set card has no negative load), a
  body-weight share for an invented exercise (the share is researched per exercise).
- **3.68 Quick workout** (`js/engine/generate.js`, `js/ui/gen.js`, sheet `gen`, tile on
  Training): focus (most recovered / push / pull / legs / full), 30–75 min; muscles ≥75%
  recovered (else the most recovered, with a note), kit at hand (travel first), limits
  respected, pictured library lifts only, no jumps/conditioning/holds; familiar,
  favourite and done-before first; seeded variety ("Another one"); dose from `doseFor`
  then `blockDay` (this week's phase); time from `dayMinutes`. Starts via
  `startGenerated` with `dayId:null`, so the rotation is untouched.
- Tests: "Exercises (3.66)", "Your own exercise (3.67)", "Quick workout (3.68)"; two
  older tests now look for `.mrail` instead of `.libfilters`.

## The plan pages rebuilt around one verdict (3.69, owner 23 Dec)

Owner, on 3.66–3.68: "I sent 41 screenshots … and all I get is this?" and: every page
where it should be, no contradictions, "like one brain control everything". The flow in
the screenshots was walked against Bunyan's My program / Programs / Exercises.

**One brain**
- `js/engine/coverage.js`: what a program covers (`coverage`: none/free/ok/part/fix/full/
  light), the gaps a day should fill (`gaps`), the day an exercise belongs on
  (`bestDayFor`). Same counts and ranges as the Coach's `vol-low` finding.
- **Prescription change:** the block's phase now respects the session length given
  (`blocks.js inTime`). It rewrote sets and rest after the plan was fitted: 45-minute
  strength days came to 65 in phase 3, 30-minute ones to 45. Over the budget (minutes
  less the 8-minute warm-up, or the day's own length if longer) a set comes off the
  exercise with the most, last first, never below two. Checked over 96 profiles × phases.
- `blocks.js dayMins(d)`: a day's minutes as its workout will take this week; used by
  every page and the chat instead of `estMinutes`. A program not being trained, or a
  template, uses its own numbers.

**Pages** (`js/ui/planfig.js` draws a day, a program and the coverage card)
- My program: the week once, at the top (weekday → tray of days; the seven chips under
  each day are gone), coverage card with Balance it / Change my days or time, days drawn.
- A new day opens at once with "Fill it for me" and "Pick exercises".
- Programs: active first, drawn by muscles, ✕ only under Edit, best template with its
  reason (`splitCandidates`), templates filtered by days, preview with coverage.
- Create (`js/ui/newprog.js`): name, days, filled by the plan builder or empty.
- Exercises: your program's first; ordered by favourite, done, programmed, familiar; grid by
  default; + creates one; an exercise's page adds it to a chosen day (it used to add to the
  last opened day, unseen).
- Generator: fills a program day with what is missing (halves from four days up), muscles
  added/taken off, kit for this one, swap one, reset; never over the minutes asked, and a
  muscle with no exercise is not shown as a target.

Not taken from the screenshots, and why: video on a custom exercise, assisted (−kg) and
distance types (the set card has no such record), and ~40 single muscles (the volume and
recovery models work on groups).

## Muscle recovery that moves with the load (3.70, owner 23 Dec)

Owner: "it should be dynamic and actually change based on the load and the accurate
recover percentage". Formula change, `js/coach/recovery.js`:
- **Was:** min(1, sets/4) tired on the day and the day after, then ready. Four sets and
  fourteen read the same, and nothing moved until it jumped to 100%.
- **Now:** depth 1 − 2^(−sets/2); back over 2 days up to 5 hard sets, rising to 3 days at 8;
  what is left falls as 1 − (days/length)². Sets at RPE 10 count 1.5, at 6 or less 0.5;
  sessions add up. Evidence: eight sets of ten still down at 72 h, eight of three not
  (Bartolomei 2017); failure slows recovery 24–48 h (Morán-Navarro 2017). Depth and curve
  are the app's modelling choices, said so in the file and shown as an estimate, in tens.
- **Two questions kept apart** (`o.rule`): whether a day is too soon goes by the book's rest
  rule alone; the percentage says how far back the muscle is. Over 192 built plans the
  coach now flags none of its own (3 before). A heavy session never reads below ~65% from
  the second day.
- `lastWork` counts helped muscles (a bench press works the shoulders), `nextWorkout` is
  the card's verdict and agrees with `tooSoon`. Soreness is read the same way everywhere.
- Nothing stored changes: all of it is computed from the log, so history follows.
- Progress card: the next workout's readiness, the body in green / amber / grey (two weeks
  without work), only the muscles still recovering, and why for each. Quick workout and
  the muscle rail use the same figures (70% and up is trainable).
- Not modelled, and said on the card: sleep, and how hard a run or match was on the legs.

## Quick workout off Training (3.71, owner 23 Dec)

Owner: "I think this part is unnecessary". Its card competed with today's workout. The
generator stays where it is asked for: filling a program's day, and as a choice in "Add
another session today" (sheet `another`).

## The workout in two views, an empty workout, several exercises at once (3.72, owner 22 Dec)

Owner sent the other app's live workout and asked to combine the two or offer both views.
- **List view** (`js/ui/worklist.js`): every exercise a card, the one being done open as a
  table (last time, kg, reps, tick); duration, volume and sets in the header. It is the same
  workout as the one-exercise view: same `V.logIdx`, `V.draft`, fields and handlers, so the
  switch (the List / Focus chip) loses nothing. The choice is kept in `S.prefs.wkview`, and
  for the workout in `active.view`. Focus stays the default.
- Numbers can be typed ahead for a set still to do (`entry.pre`, by working set; read by
  `syncDraft`, removed on finish). Sets are ticked in order; exercises in any order.
- **Empty workout** (`startEmpty`, `active.free`): in "Add another session", never a card on
  Training. No day id, so the rotation does not move. Filled by hand or by the generator.
- **Adding to a workout** ticks several (`V.sd.pick`), as cards or rows like the library, the
  useful ones first. An added exercise now takes the goal's dose shaped to the block's week
  (`doseFor` + `blockDay`), as the plan's own do; it was 3 × 8–12 for everyone.
- Left out on purpose: ticking a set with no numbers, and photos during a workout.

## The calendar as a history, and a past workout looked back at (3.73, owner 22 Dec)

- `js/ui/daylog.js`: one reading of a logged workout (figures, pictures, records, every set),
  used by the day's card, the calendar, History and a day's details. Sheets `sessview` (to
  read; it edits nothing) and `sessmenu`: do it again, save it (`S.savedW`, started from Add
  another session), edit, rename, share, delete. Apple Health is not offered: a web app
  cannot write to it.
- Do it again (`againOf` / `startAgain`): the same exercises and sets, today's weights, no day
  id, so the plan's own day stays where it is.
- Done, planned and missed read the same in the week, the month and the card (`missedOn`):
  before, the week showed a red ✕, the month nothing, and the card "Rest or unlogged".
- `S.progSince` {id, date}: when the active program began to be trained on. Nothing before it
  is missed. Absent (older profiles), it counts from the first workout logged, else today.
- Under the month: what the marks mean and Past workouts (Progress → History).

## Cardio as part of the plan (3.74, owner 22 Dec: "all on the same page")

- `js/engine/cardio.js` is the one answer to how much cardio there is and should be. Volume and
  intensity as the book counts them: 150 moderate minutes a week (250 to lose weight), a
  vigorous minute (effort 7+) for two, under 3 METs not cardio. The week's aim starts at 45 and
  rises a tenth over the last four weeks at most.
- In the program: a "Cardio" day on rest weekdays (`day.cardio`), or after lifting only in the
  time the session has (`entry.cardio`). Always easy (effort 4). Chosen in the assessment (new
  step `cardio`, default as saved, else not in the plan) or on My program (`js/ui/cardioplan.js`).
  Cardio days are not lifting days: `plannedDays` and `consistency` leave them out, and one not
  done is not a day to make up.
- **Formula change, recovery** (`js/coach/recovery.js`): a run, ride or match now loads the
  muscles it uses (`actWorks`), by minutes × effort (session-RPE, Foster 2001; Haddad 2017).
  90 units are one hard set, fixed by one known point: a 90-minute match at 8 leaves the legs
  about 72 h short (Silva 2018), as eight hard sets do here. Reason: hard sport counted for
  nothing. Efforts of 4 or less count nothing. The rate is a modelling choice, shown as an
  estimate. Everything derived (Progress, too soon, swaps, the generator) reads it, so history
  follows.
- **Food**: the calorie target is still not moved by cardio (project rule: the activity factor
  already counts training). The carbs check now reads the minutes done lately, not only planned.
- Schumann 2022 (43 studies): cardio with lifting costs no size or maximal strength.

## Profile and Settings as two pages (3.75, owner 22 Dec, from the other app's account and settings)

- **Profile** (`js/ui/youpage.js`): the person, what is still missing (one thing at a time, only
  things the app uses), twelve weeks by time, volume or workouts (a tap says a week), and the
  ways into history, statistics, measurements, equipment and friends.
- **Settings** is its own page behind the gear (`V.pset`): a row for each thing, named by what it
  changes. Units, language, the first day of the week and theme were all inside "App".
- **Reminders**: the training days with a time each, given to the phone's calendar as an .ics
  file (weekly event, alert). A web app cannot wake itself; the calendar can. Needs a check on
  the owner's iPhone: how the installed app hands the file to Calendar cannot be tested here.
- Workout settings gained which view a workout opens in. Removed: Interface density (and the
  compact layout switch) and Test haptics.
- Not taken from the reference: followers, privacy levels, watch, Health, Strava (no server or
  native access); miles and inches for distances and measurements.

## Arabic as an Arab gym speaks it (3.76, owner 22 Dec: "this should be the edge")

- **Glossary**, used everywhere: سكوات، ديدليفت، بنش برس، برس أكتاف، ليج برس، لانجز، هيب ثرست; the
  gym's own Arabic where it has it: رفرفة، تفتيح، سحب عالي، عقلة، متوازي، منشار، قطنية، ترابيس، مجانص.
  عدّات (not تكرارات), تسخين (not إحماء), الاستشفاء (not التعافي), الكوتش, كارب, تنشيف / تضخيم,
  كيبل, الجيم, مجموعات فعّالة, أسبوع خفيف. Nothing said in one country only.
- **Tone**: "we did it" instead of the passive (حفظنا، أضفنا), questions without the stiff أ,
  بدون / حوالي / مرة ثانية for دون / نحو / مجددًا. New strings keep this register.
- **Exercise names** (`js/i18n/exnames.js`): the gym's table is now what is shown; the standard
  names still find an exercise when typed. `js/i18n/exwhole.js` says in full the ones that
  could not be put together word by word. No name shows English letters.
- **Numbers agree with their noun** (`js/i18n/bidi.js` countForms): يومين، 7 أيام، 12 يومًا.
- The Progress tab underline sat off its tab in Arabic: fixed. The tabs' left-to-right order in
  Arabic stays (owner, 30 Nov).
- Not proofread line by line: the coach's long answers got the glossary and tone by rule only.

## Your own exercises count everywhere; "Not everything fits" is the coach's to ask (3.77, owner 22 Dec)

- **exRec** (`js/data/exercises.js`) is what the engine reads for an exercise's kit, muscle and
  whether it is a compound lift, for the library's and the person's own alike: weekly sets,
  recovery, dose, warm-up ramp, weight steps, swaps, the kit filter, new weeks and generated
  workouts. Own ones are reached for first, like starred ones (`plan.js liked`).
- **A photo**: a camera button beside the name, and on the exercise's page. A 400 px square kept
  with the exercise (so in a backup), never in a shared program.
- **vol-fit** (`plancheck.js`): when a muscle is short and the sessions are full, the coach asks
  for more days or time, with the figures on its card. The program page shows one amber line
  that opens it. Kept as it is, both go. The weekly check-in no longer offers Balance the
  volume when it would move nothing.

## A day gone by is a whole day (3.78, owner 22 Dec: "can I log past cardio that day? … can I log 2?")

- **Log a past workout** offers what Start another session does: the program's days (the planned
  one first), saved workouts, an empty one, a run, a class or a sport; as many as were done, with
  what the day already holds above. Also from a day already logged and from its finish page.
  Everything is saved under its date with no time, calories at that day's weight.
- Everything that reads the log reads it by date, so what is added late counts the same:
  recovery, the week's cardio minutes, records, volume, the check-in, the missed day.
- **owed** (`js/engine/missed.js`): a sport on a day a workout was planned no longer hides that the
  workout was missed: it is asked about, and not counted as one of the week's workouts.
- A missed workout is no longer moved next to a hard match or run as if that day were a rest:
  the sport's load on each muscle counts (`withSport`, the recovery model's own).

## What is tapped stays under the finger (3.79, owner 22 Dec: "I don't expect suddenly something jumps up or down, bounce, flash, glitch")

- **js/ui/steady.js**, once for every page and sheet: the control tapped is measured before and
  after the redraw and kept where it was; what a tap adds, removes or folds opens and closes over
  a moment, and its neighbours glide. A sheet grows smoothly and never shrinks while open. Not
  while typing, not for long lists, off with reduced motion. A control that belongs after the
  rows it adds or removes (GROWS) moves with them.
- **patch.js** moves a keyed element when a list changes order, pictures and all, instead of
  building it again. New lists of rows: give each row and the list itself a data-k.
- The Programs page: "Best template for you" stays when a day pill is chosen (its going was the
  jump); the bodyweight section is gone (the exercise search has the same filter).
- The set card: "Suggested" keeps its room when it goes; a long weight (62.5) is as tall as a short.
- Found by tapping every button of every page and sheet (about 590) and measuring each frame.
- **Dock** (owner, 22 Dec): Profile opened from any page leaves that page lit, not Training.

## The coach tries the fixes before it offers them (3.80, owner 22 Dec: "no actual recommendations … to actually solve the problem")

- **js/engine/solve.js**: a week with muscles short is built again with each change a person could
  make (rearranged, longer sessions, a day more up to the book's sessions a week, bands,
  dumbbells, a kettlebell, a barbell, a gym, two at once when one is not enough) and counted with the
  builder's own count. Only what helps is offered, the least asked first; applying it installs the
  very week that was counted, with the answers, and Undo takes back both. Used by the coach's card
  (`vol-fit`) and the assessment's plan, which contradicted each other before (days or time /
  equipment). With body weight only, no day or minute helped: neither had been tried.
- **setup** (plan check): the week keeps what it was built for (`meta.setup`). Equipment, goal,
  level, days, time or a sore spot changed afterwards: one card, "Adapt my week". A template, a
  PDF or a program made by hand has no such record and is left alone.
- **plan.js balance**: a muscle nothing they own trains by itself (biceps with no weights) gets its
  sets from the lifts that work it on the side, inside those muscles' range. Epley, volume and the
  ranges are unchanged.
- Days changed by the check-in, the review or a fix move the energy target with them when the
  targets are the coach's own. Cardio still never does.
- My equipment: turning one thing off from "everything" left only that one on. Fixed.
- `js/engine/test/solve.test.js`: 1,280 people (goal, level, days, minutes, kit), every fix applied
  and counted.

## The road to the goal weight (3.81, owner 22 Dec: "making sure the user can reach their goals as planned")

- **js/coach/forecast.js** (pure) and **js/engine/forecast.js** (this profile): when the goal weight
  is reached on the plan and at the scale's pace, with the span the scale's scatter leaves. 7,700 kcal
  a kg; a lighter body uses less (Mifflin's 10 kcal a kg × activity), so a pace may level off first,
  and the road says where. Everything that gives a date reads this (Coach's card, Body, the chat).
- The date is kept when the goal is set (`profile.goalEta`; from goalW0 and goalWd for older goals), so
  behind means behind that. Behind is said only when even the best of the span is, and by two weeks
  or 15% of the way.
- **What to change** (`road` finding): under five days logged, log first; eating over 10% off the
  target, the eating, not the target; else 100 or 200 kcal, never under resting energy or faster than
  1% of the body a week; none left, the later date. Each with the date it gives. Then two weeks of
  quiet (`paceAt`). The weekly check-in's own calorie word wins when both would speak (head.js ruleRoad).
- `goal-reached` offers to hold; `goal-way` when the food leads the other way. No road below a BMI of
  18.5. Cardio changes no target. No forecast for goals not about the scale: nothing honest to give.

## Slimmer and faster (3.82, owner 22 Dec: "slimmer and faster … but not affecting how accurate")

Measured on a year's log with the processor slowed four times; nothing the app says or works out
changed (182 screens, English light and Arabic dark, pixel for pixel).

- **The whole page restyled at every paint**: `lang`, `dir` and 15 motion settings were written on
  <html> again with the same values each render. Written only when they change now (render.js setA,
  motion.js applyMotion, exnames.js applyLang). Never write a root attribute or custom property in
  render() without checking it first.
- **The coach worked out again at every tap**: the head keeps its answer while everything it reads is
  the same (head.js stateSig, a fingerprint of the state, not of the saves). Tested against a fresh one.
- Day numbers, number formats, exercise movements and each muscle's last workout are kept, not redone.
- A body drawing that is the same (`data-b`) is not compared shape by shape.
- The timer's ten-a-second clock runs only while a timer does.
- **Launch**: every module the first screen needs is asked for at once (`tools/preload.mjs`, run it
  after adding or removing a module; tests/architecture.mjs says when it is stale). The photo reader
  loads with the first photo.
- A new assessment question is drawn whole (`data-k`), never patched from the last one.
- `loadFoods` tells everyone who asked while it was on its way, and tries again after a failure.
- 534 style rules and 13 functions nothing used are gone.
- Kept on purpose: the knowledge modules (the chat answers from them, loaded when idle), comments.

## A card dealt with leaves in one movement (3.83, owner 22 Dec)

- **steady.js leave**: when a tap removes the block (96 px or taller) it was in, the block fades where
  it stood, and everything else travels from where it was seen to where it belongs, up to about half
  a second for a tall card. What took its place is brought under the header if it would be above the
  screen. The workout keeps its own motion (motion.js).
- The message at the foot is as wide as its words need; it was held to half the screen.

## Padel works the forearms (3.84, owner 22 Dec)

- **activities.js**: racket sports now count the forearm at half their load (it was missing), and
  handball the shoulder. Cricket and baseball stay as they were. Sources beside the map, read as
  search extracts of the abstracts (the full papers could not be opened from the session).
- Worked out from the log each time, so a match already logged counts at once; nothing is migrated.
- Left out for want of a source found: rowing and the grip, volleyball and the shoulder, padel and
  the chest or trunk. The log does not say which arm holds the racket, so both arms read the same.

## The assessment comes alive (3.85, owner 22 Dec)

- **motion.js stepTo / stepIn**: Next and Back. The question answered drifts off (a still copy, held
  between the header and Next); the next one arrives piece after piece from the side it lies on, later
  pieces from further away. Held at the start by CSS (`data-anim="asi"`), so WebKit never shows a frame
  of it in place. The pick's press (`asPick`) uses `transform`, the arrival `translate`: they do not clash.
- The goal, experience and stress icons draw themselves; drawings draw again on each visit; the height
  figure rises to its line, the rulers run to their figure.
- Progress is a course of stones, one a question, in three courses over their names (`stones`).
- Next is in the same place on every question. The result comes in the same way after the building page.
- Tokens `--m-step` (460) and `--m-scene` (800). Any new block in a question joins by being a child of
  `.as`; a new kind of list of choices is added to `stepPieces`.

## The intro's picture melts into the dark (3.86, owner 22 Dec)

- `#splash .sp-art` is now a box the size of the picture (same place as before), so its mask fades the
  picture itself; the old mask was the screen's and left the file's bottom edge at full strength. It was
  there before 3.82, in every theme. `.sp-mist` drifts where the rock goes, in `--glow-rgb`.

## Lifts you won't do: any exercise (3.87, owner 22 Dec)

- The assessment's question has a search over the whole library (assess.js liftFind, liftHits), English and
  Arabic; one lift, or all a search finds (up to 100). What is left out (`S.skip`, the coach's "never suggest"
  too) is shown first, so the draft holds the whole list now, not only the eight offered.

## The answers, followed (3.88, owner 22 Dec: "accurately executed … affects the app reputation")

- **Lifts left out** (`S.skip`) are a limit like a sore spot: `limitsOf` adds "skip", so every chooser that asks
  `avoids` keeps off them. Before, only the builder and quick workouts did. Search reads "push-up" and "pushups" as one.
- **What a food holds** (mealplan.js `holds`, ALSO, NOTIN): by dish, for all 568 foods, not by id. A food added to
  foods.json goes there when its id does not say what is in it. The plan check's `meals-not` flags a saved plan.
- **Ready-made splits** are laid on the days given (`onWeek`, `layOut`); a split those days cannot hold is not offered.
  What to bring up is in them too (`bringUp`, `e.bring`). Jumps leave them for a health question.
- **Every answer moves something** (engine/test/answers.test.js holds this): `statusOf` (time off: lower until 12
  workouts, `profile.back`), `recoverOf` (sleep and stress: a step inside the range), health questions through
  `rulesFor` (10–15 reps, four left), powder (a shake for a snack). Anything that sets or judges volume asks statusOf.
- `setupChange` also watches focus, fixed days, health, conditions and being back.
- Foods liked: the plates that serve them first. Meals: shrink under a plate's least when over, leaner protein, honest
  note when what is left out leaves protein short (strict vegan with no soy or beans).
- To audit again: random answers through `A.preview`, every split; see the test for the checks.

## Whatever opens or closes, in one smooth movement (3.89, owner 22 Dec: "like there are frames missing")

- What looked cut: a closing card dropped its contents in the first frame and shrank empty; the curves did most
  of the way in three or four frames; `.fold` and every `<details>` did not move at all; a card opened while
  another closed was scrolled and glided at once.
- **motion.js**: `FOLD_EASE`, `foldMs` (time grows with distance), `growBox`, `ghostIn` (what leaves stays, fading),
  `foldBox` (a `.fold`), `foldDetails` (every `<details>`, from one listener), `aimAt` (where a row ends is settled
  before the glide). A new thing that opens uses these; never a height or a curve of its own.
- Heights and places move by layout together, never half by transform: two engines fall out of step on an iPhone.
- `--e-decel` covers a sixth of its way in the first frame, not half. A swipe's own curve (PAGE) is as it was: it
  carries on from the finger.
- To measure a motion: read its place every frame; look for a first-frame jump, a step over 1/8 of the way, a way back.

## 3.90: favourites are a heart (23 Dec)

- **Asked:** the bookmark on the exercise cards replaced with a heart.
- **Done:** one heart (js/data/exercises.js `HEART`) on the library's cards and the exercise sheet,
  and the same shape on the library's Favourites button, its empty page and Settings. Filled in the
  accent once kept. Stars for My foods, saved workouts and the month's recap are unchanged.
- **Not in the app, on the owner's word:** the squat trial video (tools/studio, PR 284).

## 3.91: a sore shoulder, by what the lift asks of it (24 Dec)

- **Asked:** fix the shoulder rule (found while building the coach trial: the bench press stayed
  in a plan for a sore shoulder, five sets of it in 30 minutes).
- **Found:** the rule was a short list of names. Dumbbell, Arnold and machine overhead presses,
  dips in the singular ("Parallel Bar Dip"), flyes and every bench press got through.
- **Done** (js/engine/plan.js `AVOID.shoulder`, which every screen, swap and the coach read):
  - kept off: every overhead press by its movement, dips, upright rows, flyes, pullovers, and
    presses with the hands wide or the elbows out (straight bar, Smith, palms-forward dumbbells,
    wide, decline, one-arm and jumping push-ups);
  - stays: palms-facing dumbbells, floor presses, close grip, machine and cable chest presses,
    plain and incline push-ups, rows, pulldowns, lateral raises, rear delts;
  - `rebalance` never tops a press up past three sets on a sore shoulder.
- **Basis:** general coaching practice (narrower grip, elbows nearer the body, neutral grip); the
  book gives no exercise list. A cautious default, not a treatment.
- **Plans already in use:** the coach's setup card offers the swaps (solve.js `misfits`).
- **Tests:** engine/test/answers.test.js, 81 profiles x 4 splits: none of these in any plan, the
  chest still trained.

## 3.92: training only, food only, or both; YouTube on every exercise (24 Dec)

Owner: "what if someone just want to use Bunyan for either just a logging workout only, or
nutrition only"; "build it this way and merge once green". And "a button for Youtube".
- **One answer** in js/engine/feat.js: `useOf()` from `S.prefs.use` ("train" | "food"; absent is
  both, so everyone already using the app keeps it as it was), `usesTrain`, `usesFood`, `tabOn`,
  `homeTab`, `progTabs`. render.js sends a route to a tab that is off to the home tab.
- **Assessment:** first question `use`; `shown(step, answers)` decides the rest. Health is asked
  whatever the use. Food only asks the days of exercise (`xweek`, 0 to 7), since the activity
  multiplier counts them, and offers the four goals that change how someone eats.
- **Coach:** head.js `inUse` is the one place the signals of the side that is off are dropped;
  the check-in and the monthly review read only the side in use. The chat (route-ask.js `inUse`,
  `offMsg`) says a side is off, after safety, with the button that turns it on.
- **Turning a side on later** (`setUse`, handlers/coach.js): at once if its questions were ever
  answered (`S.profile.asked`), else the assessment with that side's questions alone (`asd.add`),
  which builds that side and leaves the other as it is. Nothing logged is deleted either way.
- **Also:** someone who took the assessment this week is no longer asked why they missed last
  week's workouts.
- **YouTube:** a plain link on each exercise's page to a search for its English name in the
  app's language. Only the name is sent, only on a tap; offline it says it needs the internet.
- **Not checked:** on a real iPhone, whether the link opens the YouTube app or Safari.

## 3.93: the heart (24 Dec)

Owner: "dimmed as the default, and turn red … good animation and smooth"; "no white circle".
- `.excard-f`, `.favstar` (index.html): a dimmed outline with a soft shadow; kept, red
  (`--danger-fill`, whatever the theme). A tap springs it once with a ring (motion.js
  `heartPop`, on the element itself, so a redraw cannot cut it), transforms and opacity only; none with Animations off or reduced motion.
- **Fix:** a card starred in the library jumped to the top under the finger: drawing the page beside
  it for a swipe (app.js `peek`) reset `V.libFav`. The order now holds while the list is open.

## Handover (24 Dec)

Owner moving to another assistant: "need a complete handover for GPT". Written in `.claude/HANDOVER.md`, from the repository as it
stood at 3.93; `AGENTS.md` points other agents to it and to CLAUDE.md. Documents only: no app code, no version change. The open
project is the exercise pictures (HANDOVER section 6); the 3D figure studio (PR 284) stays an unmerged draft.

## 4.02: exercise pictures that never break (24 December 2026, #292)

- **Found:** with no internet, the exercise page showed the browser's broken-picture mark, and every update threw away
  the photos already seen, since they were kept in the release's own cache.
- **Pictures:** a photo that does not come is replaced by the small one kept with the app (exercises.js `exShot`,
  `shotHtml`, `onShot`), and by the drawn dumbbell if that is missing too. Tried again when the phone is back online.
- **sw.js:** `bunyan-media` holds thumbnails and up to 400 large photos, across releases. Photos are asked for with CORS,
  so a failure is never kept. The first update copies the thumbnails over; the large photos are fetched once more,
  because the old copies were kept without knowing whether they were whole.
- **Found on the way, there before:** a release taking over deleted the cache of every other one, a newer one still
  downloading too, so two releases close together could leave the app with nothing to open offline. It deletes older ones only.
- **The photo library is fixed to one commit** (a304abf). All 1,756 photos used were checked to exist there.
- **The update check** no longer raises an error with no internet (app.js). sw.js's opening comment said network-first;
  it is cache-first.
- **Tests:** tests/update.mjs, new: two releases one after the other, an incomplete one refused, data kept, then no signal.
  The app's tests now answer the photo site themselves.
- **Not checked:** a real iPhone.

## 4.03: one verdict on the goal weight (24 December 2026, #295)

- **Found:** with one log, Coach's card said "On the road" and Progress "Slower than planned", and Progress offered less food.
  Coach judged by the date of the person's own goal weight, Progress by the general range for the goal.
- **Now** `goalTrend()` (js/engine/forecast.js) is the one verdict: with a goal weight and a fresh pace, the road's, and the
  goal's pace is the plan's own; without one, the general range as before. Read by Coach's card, both of Progress's cards,
  the simple facts and the chat. No formula changed, nothing stored changed.
- **Behind:** Coach alone offers the change, since it has worked out what each would do. **Losing more than 1% of the body a
  week** is said on every page, even when it is ahead of the date.
- **Tests:** "One verdict on the goal weight".
- Published together with 4.02, as one release.

## 4.04: library polish (24 December 2026, #291)

- The heading is one phrase, "{m} Exercises" / "تمارين {m}": two translated words joined read backwards in Arabic.
- Reset sits beside the heading, and the line about listed muscles is gone: each card already says why it matched. The first
  exercise starts about 75 px higher with a muscle and a role chosen.
- Searching finds a category by its word only for mobility, isometric and plyometric: every strength exercise answered to "strength".
- Arabic from no single country: "Either" is "أي دور" ("الاثنين" is also Monday).
- `tests/library-ui.mjs` runs on GitHub. "Opening the Exercise Library" keeps the animation as it is asked for, where it read
  it 40 ms later and a slow machine had finished it.

## 4.05 candidate · My program artwork (#294)
- Match the six equipment miniatures to exercises. Keep muscle figures and activity icons for other days, including outdoor running. No extra launch module or change to Training.
- tests/dayart.mjs covers presets, generated plans and artwork selection. No data changes.

## Program covers: the data half (25 December 2026, #294, not published)

- **Owner, 25 Dec:** each program has its own picture; whichever program is in use, chosen by the person or the app, shows it on
  Training in place of the photo there now; a customised program picks from the library of pictures or uploads its own.
- **js/data/gearart.js** says which picture: the one chosen (`program.cover`), else the template it came from, else the template it
  is shaped like, from its exercises. All 810 weeks tried from the week builder get one. No exercises: none is claimed.
- **Their own photo** is in photostore.js under the profile's `|cover` name: apart from progress photos, gone with the profile,
  never in a shared plan, and not in the backup file (as progress photos are not); without it the program falls back to Automatic.
- **Saved data:** one optional field, no migration. An older version ignores it.
- **Left:** the screens, by ChatGPT. The version rises with them.
