# Bunyan: why it is being redesigned, and what each page does

For ChatGPT, who designs. **This file says why, and what exists. It does not say how anything should look or be arranged: that is ChatGPT's to decide and the owner's to approve.** Claude does not direct the design.

## Why the owner is redesigning

In the owner's words, lightly shortened:

- Each page should be **"more easy to use, easy to understand, navigate from the first sight"**.
- **"Simple, yet very smart and premium, giving the impression it's very useful and easy to use in a day-to-day workout."**
- "The purpose is to make the page as simple as possible."
- "What is tapped stays under the finger. I don't expect suddenly something jumps up or down, bounce, flash, glitch."

What is behind it: Bunyan already does a great deal, and it grew one feature at a time. The problem to solve is not missing features. It is that a person opening a page does not see at once what it is for and what to do.

## The owner's standing rule for every design

Given to ChatGPT on 25 December 2026, to be used for **any** Bunyan design or redesign. The owner's own words:

> Make sure that the user can do whatever they want to do in the app with the lowest number of clicks possible, so it's always easy to use, understand, navigate, and looks familiar and making sense. The design always needs to be smart, elegant, premium, yet simple. The app needs to look professional, not like AI generated. It should always serve the purpose of the trainee being able to use it on a daily basis, so it's always easy, should make sense and be easy to use and function in a good logical way.
>
> Also always make sure to create relevant drawings, figures and icons for the right places and situations. And always be creative to make things good, premium and simple.

### A design the owner chose as the reference

The [workout and warm-up design](reference/workout/README.md), 25 December 2026. Look at it before designing another page.

### ChatGPT is also the owner's consultant

Given to ChatGPT the same day. The owner's own words, spelling tidied:

> I need you to be my personal consultant, meaning if you are redesigning and found that a certain feature should be added, removed or changed, you can let me know. Also if there is a contradiction in design, which means that the feature is placed in the wrong location, or it does not make sense to be placed here, or maybe duplicate with no purpose or need, you can let me know, and immediately design the right one.

In practice: tell the owner, with the right design beside it. The owner's yes comes before a feature is added, removed or changed in the app. Claude then checks what a removal or a move does to saved data and to other pages.

Claude's part in it is only what can be measured: the number of taps for each everyday task, before and after.

## Who uses it, and when

- The owner, every day, on an iPhone, added to the Home Screen. Others may follow, from beginners to experienced lifters.
- In the gym: standing, one hand, between sets, often with a poor signal.
- At a meal: a few seconds to log what was eaten.
- In the evening or once a week: how am I doing, and what should change?
- In English or Arabic, both first-class.
- Some use it for training only, some for food only.

The name means "structure". The line is "Built Through Discipline".

## How to approach a page

1. **Understand it first.** Read its code and the functions listed below. Know what each thing is for and when someone needs it.
2. **Decide what the page is for,** and what a person must grasp at first sight.
3. **Decide what happens to every function:** kept, joined, moved or, with the owner's agreement, removed. Nothing disappears by accident.
4. **Design it your way** and show the owner.
5. **After the owner's yes,** build it, and show the built page beside the picture.

With each design, tell the owner in a few plain lines: what the page is for, where each function went, why it is easier now, and the taps each everyday task takes, before and after.

## What each page does today

Screens with made-up data are in [`screens/`](screens/). The lists are what the code does, to save time: check them against it.

### Training (home) · `js/ui/views/train.js` `vTrainHome`, `todayCard`; `js/ui/views/home.js`
Purpose today: start the right workout.

| Function | Detail |
|---|---|
| The week | Seven days: trained, planned, missed, moved. Tap a day to see it, swipe to other weeks, open the month |
| Today's workout | Name, number of exercises, minutes, muscles, first exercises. Start it |
| Change | Swap the day for another of the program |
| Add or start another session | Another day of the program, a saved workout, a quick one, a run, a class, a sport |
| Food line | What is left to eat, leading to Food |
| Weight and steps | See today's, log them |
| Cardio or a sport | Log one, or track a run live by GPS |
| Last run | Shown for two weeks after an outdoor session |
| My program | Leads to the plan |
| One message from the coach, one reminder | Such as a missed day, or a backup that is due |
| Profile, and the coach's chat | Always in reach |

**The states it must handle:** no program yet; a workout planned; a workout in progress (resume); done today; a rest day (train anyway); a missed day (log it, or move it); a past day (log what was done); a future day (preview); a running outdoor session; Simple mode, with no coach messages; training only, with no food.

### My program, Programs and Exercises · `vTrainPlan`, `builderBody`, `programsPage`, `vLibrary`, `vDay`
See the program's days and open one; train on fixed weekdays or in rotation; rename, reorder, add and remove days; edit a day's exercises, sets, reps and rest; see which muscles get enough; cardio in the plan; switch, import, share; 13 ready programs; create one; search 979 exercises by muscle, kind and equipment; favourites; add your own.

### Workout · `js/ui/views/session.js`, `warmup.js`, `finish.js`
How do you feel today; warm-up; for each exercise: what to do (sets, reps, reps to leave, tempo), last time, the suggested weight, log a set, change or undo it, rest timer, plates, how to do it, replace it; the list of all exercises; notes; pain; put the workout away and come back; finish with what was done and what comes next; cool-down.

### Food · `js/ui/views/food.js`, `addfood.js`
Calories and protein, carbs, fat for the day; other days; meals; add food by search, barcode, recent, saved meal or in words; what to eat to fill a gap; water; the meal plan; targets; own foods.

### Coach · `js/ui/views/coach.js`, `chat.js`, `js/ui/road.js`
Ask the coach; this week; the road to the goal weight; the weekly check-in; advice with a reason, applied by one tap with Undo; take the assessment again; how the coach works.

### Progress · `js/ui/views/progress.js`
Is it working; activity; muscle recovery; muscles trained; records and estimated maxes; body weight, measurements, photos; eating, steps, streaks and challenges; over a week to a year.

### Profile and settings · `js/ui/views/profile.js`
The person, their numbers and history; equipment; what they use Bunyan for; units, theme, language; workout and food settings; the coach's memory; backup and restore; share; help.

### First run · `js/ui/views/assess.js`
Language; what they want it for; about them, their goal, week, equipment, limits, health and food; then the plan to accept.

## What cannot change without the owner

Saved data, exercise IDs and the coach's calculations; working with no internet; English and Arabic; the owner's logo `mark.png`; no other brand anywhere. No invented figures: only data the app has.

`docs/DESIGN-SYSTEM.md` says how the app is styled today. ChatGPT may propose better.

## Who decides

- **ChatGPT** decides the design.
- **The owner** says yes or no.
- **Claude** checks that it works, that no function or data is lost, that Arabic reads well and that it is fast. Claude reports a problem as a fact, never as a matter of taste.
