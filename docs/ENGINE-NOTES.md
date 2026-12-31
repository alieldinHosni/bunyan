# Why the engine works as it does

The long notes that opened these files, moved out of them (5.46): every phone downloads the files before the first screen.
The rules in them still hold. Read the file's own section here before you change it.

## js/engine/build.js

Bunyan — a program built for the person, from nothing (owner, 2 Nov: "the food and
workout plan are not customised based on each person … you have ready templates,
which shouldn't be the case: everything should be tailored to the user's input and
assessment")

The templates gave every lifter one of a dozen weeks, adjusted. This builds the week:

1. How much each muscle gets. Hard sets a week from the range for the person's
   experience (js/coach/landmarks.js RANGE): the middle of it, the top for the muscles
   they asked to bring up, the bottom when sleep is short or stress high (recovery is
   slower; js/knowledge/adherence.js on sleep). A goal not trained for size keeps
   every muscle trained at the bottom of the range; the textbook's adaptation table
   sets its sets and reps per exercise afterwards.
2. How often. Each big muscle twice a week where the days allow, more when its sets
   would not fit in two sessions (SESSION sets a session, a working limit, not a
   sourced figure); small ones as often as their sets need.
3. On which days. The training days sit where the person trains them (the weekdays
   they gave, or spread evenly), and a muscle's sessions are placed at least two days
   apart: the textbook's rule, a rest day between sessions on the same muscles
   (acute-variables · frequency). Among the placements that keep it, the one that
   puts it with the muscles it works with (a press trains chest, shoulders and
   triceps; a row back and biceps) and on the lighter days wins. With few days this
   comes out as the whole body each time; with more, halves and then parts of the
   body, because that is what the rest rule and the grouping leave, not because a
   template said so.
4. Which exercises. For each muscle on each day, the movement it has not had yet this
   week first (a vertical pull, then a row; a squat, then a lunge), compound before
   isolation; only what the person owns, nothing that loads a sore spot, nothing they
   hid, the ones they starred first, then the familiar ones.
   Among those, the ones that suit the person best (suit, below).
5. In order: the muscles they asked for first, compounds before isolation (the
   textbook's order: the priority first, multi-joint before single-joint).

What comes out is the week's skeleton: days, their exercises, a set count per
exercise. js/engine/plan.js then doses it (sets, reps, rest and effort from the goal,
experience and the textbook's adaptation table), fits each day to the session length
and balances the weekly volume, as it does for any program.

buildWeek(p, gear, h) → {name, days:[{name, wd, ex:[{name, muscle, sets}]}], why[]}
  p: the profile (days, mins, level, goal, sleep, stress, focus, wd);
  h: the plan engine's helpers, passed in so this file imports nothing above it:
     usable(name, gear), avoids(name, limits), familiar() → {name:1} they have logged,
     pool {name:1} the app's programs use, dose(name) → {sets, rest}, train(goal),
     favs[], skip[], skilled, weekdays(n) → ISO weekdays.

## js/coach/recovery.js

Bunyan — coach: is each muscle ready, and is the next day the right one
Owner, 2 Nov: "I have push today, but I decided to train pull, and tomorrow was
planned to be pull: the app should understand that the muscles trained today need
time to recover … and suggest or change the next day to the appropriate training
day based on my split … based on the overall load on the majority of the muscles
that day compared to the rest taken."

The textbook's rule (js/knowledge/acute-variables.js, variables · frequency): at least
one day of rest between sessions that stress the same muscles. So a muscle trained
hard on a day is ready two days later, and not the day after: that day is the rest
the rule asks for (owner, 2 Nov: Full A the day after Full A was let through when the
day after counted as half-way there). How tired it is depends on how much it did, and it comes back over the days (3.70;
owner, 23 Dec: "dynamic and actually change based on the load"). Before, four sets
counted the same as fourteen, and a muscle sat at one number for two days and then
jumped to ready.

What each part rests on:
- the dose: a hard set counts one for its main muscle and half for those it helps, as
  everywhere in the app; an easy set (RPE 6 or less) half, a set to failure (RPE 10)
  one and a half: training to failure slowed recovery by 24–48 h against the same work
  short of it (Morán-Navarro et al. 2017, Eur J Appl Physiol, 10 trained men);
- the length: the book's day of rest (ready on the second day) up to about five sets,
  rising to a third day at eight: eight sets of ten still held strength down at 72 h
  (Bartolomei et al. 2017, Eur J Appl Physiol, 12 trained men);
- the shape between those points (how deep a dose goes, and that most of the coming
  back is late, so the day after is still a rest day) is the app's modelling choice.
Cardio and sport (3.74): a hard one tires the muscles that did it, and it used to count
for nothing. Its load is minutes × effort out of 10, the session-RPE method (Foster et
al. 2001; validated across sports, Haddad et al. 2017, Front Neurosci), set against
lifting by one known point: a football match, 90 minutes at 8, leaves the legs about
three days short (Silva et al. 2018, Sports Med, a meta-analysis), which is what eight
hard sets do here. So 90 units count as one hard set; that rate is the app's modelling
choice. An effort of 4 or less counts nothing: easy cardio is what the book puts between
hard sessions.
So the figure is an estimate and is shown as one, in tens. Sessions add up.
Soreness the person logged on the recovery sheet (7 or more out of 10, in the last
two days) holds back every muscle they trained in that time.

readiness(sessions, today, info, sore) → {muscle: 0..1}
dayReady(dayEx, ready, info)           → 0..1, weighted by the day's planned sets
suggest(days, plannedIdx, ready, info)  → {from, to, ready, toReady, tired[]} or null

Pure, like the rest of js/coach/: sessions, dates and the library's answers come in
as arguments.

## js/coach/checkin.js

Bunyan — coach: the weekly check-in
Owner, 2 Nov, after the coach was asked to be "more like a coach": once a week, read
the week that ended and say what to change, specifically, for the person to approve.

It reads last week (the seven days before this week began) and the week before it:
- workouts done against those planned, both weeks;
- how hard the working sets were (the RPE logged) against the effort the goal plans;
- the soreness logged on the recovery sheet;
- the food logged: on how many days, and the energy eaten against the target;
- body weight: the slope of a line through three weeks of weigh-ins (not the first
  against the last, so one heavy morning does not swing it), against the pace the
  goal's own energy gap gives (7,700 kcal per kg, as js/coach/energy.js).
And proposes, each only where the log has the data for it:
- days:    the week planned is not the week trained, two weeks running: a week built
           for the days actually trained (never under two);
- kcal:    weight moving at under half or over one and a half times the goal's pace,
           on a week eaten close to the target (so the target, not the eating, is
           what is off): STEP kcal a day the right way, never under the floor given;
- deload:  soreness of SORE+ on three or more days, or working sets averaging
           RPE_OVER above the effort planned over a dozen sets or more: a lighter week;
- balance: the program's weekly sets for a muscle under the range, or well over it;
- eat:     weight off the goal's pace on a week eaten well off the target: the target
           is not what is wrong, so it stays, and the coach says what is (owner, 9 Nov:
           "suggested changes to be effective"; changing a target nobody eats to
           changes nothing);
- protein: protein under PROTEIN_SHARE of the target on the days food was logged
           (the protein that keeps and builds muscle is the goal's, js/data/goals.js);
- steps:   a step goal missed by far on the days steps were logged: a stepping stone
           STEPS_ABOVE above what was walked, a goal that is met, then raised again.
And reads, for what it says only, the program's main lifts over the last weeks
(lifts: how many are rising, flat or falling, js/coach/strength.js), so a good week is
said as well as a bad one.
STEP is a modelling choice (a small step, then another week to see), not a figure
from a source, and the weight rate is said as an estimate.

checkin(o) → {from, to, done, donePrev, planned, rpe, sore, food, weight, steps, lifts, changes[]}
o: {today, weekStart, sessions, days, body, planned, kcal, protein, steps, gap, floor,
    rpeTarget, range:[lo,hi]|null, plannedSets:{muscle:sets}, judged[], deloadOn,
    mains[], info, paceAt: the day the calorie target was last moved}
Pure: plain data in, a plain answer out.

## js/coach/missed.js

Bunyan — coach: a missed day, rebalanced
Owner, 2 Nov (from the coach's suggestions): "if you skip a day, the coach moves its
key work into the rest of the week instead of dropping it."

Only a program on weekdays loses a day by missing it; one that rotates simply carries
on from what was trained, so nothing is lost there and nothing is offered.

For the latest planned day this week that went by without a session:
1. move:  a free day still ahead this week, with no session on its main muscles the
          day before or the day after (the textbook's rest day between sessions on the
          same muscles, acute-variables · frequency): the whole day goes there.
2. fold:  else its key work joins the days left: for each muscle it trained most that
          the rest of the week will not train (as its exercises' main muscle) at half
          what the missed day gave it, the
          day's first multi-joint lift for that muscle, KEY_SETS sets, on the first day
          left whose neighbours do not train that muscle and that has the time.
3. covered: the days left already train those muscles at half or more: nothing to
          carry, and it says so.
4. none:  else nothing fits without breaking a rest day: let it go, and the plan
          carries on (said plainly, not forced).
When nothing fits (4), or some muscles are left over (2), adjust holds what it would
take anyway, for the lifter to choose (owner, 9 Nov: "adjust the whole week or a
training day to fix the issue and the volume"), each with what it costs said plainly:
  adjust.move: the free day ahead whose neighbours train those muscles least, and
               the neighbouring days it leaves without a rest day between;
  adjust.fold: every key lift onto a day left, a day without a clash first, else the
               one with fewest sets on that muscle, the time limit set aside; with the
               minutes each day gains.
KEY_SETS is a modelling choice (enough to keep the lift moving, small enough to fit
another session), not a figure from a source.

rebalanceWeek(o) → null | {missed:{date,dayId,name}, kind:"move"|"fold"|"covered"|"none", to?, adds[], left[], adjust?}
o: {today, days:[{date, dayId, name, ex[], done, load:{muscle:sets}, mins}] — the week,
    with a day either side for the neighbours; handled:{date:1}; budget (minutes);
    addMin(name, sets) → minutes; info (muscle, secondary, activity, compound)}
Pure: plain data in, a plain answer out.

## js/coach/monthly.js

Bunyan — coach: the month, reviewed
Owner, 9 Nov: "weekly and monthly checks … very accurate, suggested changes to be
effective, and changing the surrounding factors if needed". The weekly check-in
(js/coach/checkin.js) steers the week: a calorie step, a lighter week, a step goal.
The month is long enough to see what a week cannot, and its changes are the larger
ones:

It reads the calendar month that ended:
- workouts done against those the program planned (weeks in the month × a week's);
- weigh-ins: how many, and the change between the first week's average and the last
  week's (an average each end, so one heavy morning does not decide it), against
  what the goal's energy gap would give over the month (7,700 kcal a kg);
- the days food was logged;
- the program's main lifts over the month (js/coach/strength.js), the best one named.
And proposes, each only where the month has the data:
- days:     fewer than ADHERE of the planned workouts done: a week of the days that
            were actually trained (never under two), so the plan fits the life;
- emphasis: no main lift rising across a month of steady training: the stimulus
            changes, the textbook's undulating plan ("vary … to improve all three
            adaptations together", js/knowledge/phases.js): a goal added for days of
            its own, strength where it is not trained for, else size;
- weigh:    under MIN_WEIGH weigh-ins: twice a week is what the weekly reading of the
            trend needs (js/coach/checkin.js wants four in three weeks);
- food:     a goal about the calories logged on under MIN_FOOD days: the calorie
            advice reads the log, so without it the coach cannot steer the target;
- reassess: REASSESS_DAYS since the assessment: the textbook re-evaluates between
            phases (a macrocycle "with evaluations"); the body, the week and the goal
            have moved, so the plan is built again from today's answers.
ADHERE, MIN_WEIGH, MIN_FOOD and REASSESS_DAYS are modelling choices, not figures from
a source.

monthly(o) → null | {month, done, planned, weighIns, weight, foodDays, lifts, best, changes[]}
o: {month "YYYY-MM", sessions, days, body, perWeek, gap, goals[], mains[], assessedAt,
    today, info}
Pure: plain data in, a plain answer out.

## js/engine/reason.js

Bunyan — the coach reasons
Owner, 26 Dec: "there might be option to combine multiple data or info together to conclude a new
fact, this is art of thinking … the case could be not crystal clear by the book … give it as much
probability as possible, and train it how to take the right and accurate decision."

Every other reading in the app is one measure against one line in the book. This one asks why. A
lift that has stopped, or a scale that will not move, has many possible causes, and each leaves
traces in different places: a short night, a set that felt harder, a day not logged. So:

  1. Facts are gathered from the log, each from its own place, each true or not said at all.
     A thing that was never logged is not a fact either way.
  2. Each fact makes some causes likelier and others less (the weights below), and they add up,
     as odds do (Bayes' rule, the weights being the log of how much likelier). "Something else"
     is always one of the causes, so a thin case stays a thin case.
  3. A conclusion needs a cause well ahead of the rest AND either two facts that point to it from
     different places, or one strong fact with at least three of the other causes ruled out by facts
     of their own (what is left when the rest is checked). One fact alone is never a conclusion.
  4. Short of that, the one question that would settle most is asked (the answer that leaves the
     least doubt on average), or nothing is said.
  5. What it concludes is shown with every fact it came from, how sure it is, and what would
     change its mind; and it is called the coach's own reasoning, not the book's.
  6. Safety is not weighed. Pain, a birth, a pregnancy, a health answer: those rules speak first
     (engine/watch.js, conditions.js), and nothing here ever tells such a person to do more or
     eat less.

THE WEIGHTS ARE OURS. The directions are the book's and plain arithmetic (short sleep slows
recovery; energy in and out must balance); how much each counts is judgement, tried on made-up
people whose cause is known (engine/test/reason.test.js) and on whole lives (tests/coach-sim.mjs).

The person's own answers are kept a month (S.reason), and "That's not it" counts against that
cause for six weeks. Reads the state; no DOM.

## js/coach/forecast.js

Bunyan — coach: the road to the goal weight (3.81)
Owner, 22 Dec: the coach has to be "on top of everything … making sure the user can reach
their goals as planned", and flexible when anything changes. The goal weight had a bar and a
straight line; this says when, on the plan and at the pace the scale shows, how far apart
the two are, and what each change open to the person would do to the date.

Energy in less energy out, over 7,700 kcal a kilogram (js/coach/energy.js), with one thing
a straight line leaves out: a lighter body uses less. Resting energy falls by 10 kcal a
kilogram (Mifflin–St Jeor's own weight term), times the activity factor, so:
- on the plan, the target moves with the weight (the app works it out again as the weight
  changes), so the gap stays what it is now, until the target would go under resting
  energy, the app's floor, where it stops;
- at the pace now, what is eaten stays what it is, so the gap closes as the weight comes
  down, and the loss slows: it may level off before the goal, and then the road says where.
The pace is the trend's (four weeks of weigh-ins), and its scatter gives the date a span:
the pace one standard error slower and faster. Dates are estimates, said by the month.

road(o) → {kind, …}
  o: {today, w (kg now), goalW, gap (kcal a day, the target less maintenance), perKg (kcal a
      day maintenance changes by per kg), maint, floor, slope, se (kg a week, or null),
      eta0 (the date the plan first gave), eaten {avg, n}, target, minW}
  kind: nogoal {w12}  no goal weight: where the plan's gap leads in twelve weeks
        low           a goal weight under the healthy range for the height: no date
        reached
        against       the goal weight is one way, the food target the other
        road          {plan:{days, level}, now:{days, early, late, level, away}|null, slip, behind,
                       levers:[{id, by, days}], why}
Pure: plain data in, a plain answer out.

## js/engine/dayfuel.js

Bunyan — the day's fuel: food and training as one plan (docs/NEXT-PHASE.md WP-5)

The rule first: the day's calories and macros do not change between a training day
and a rest day. The activity multiplier (Mifflin-St Jeor × activity) already counts
the training (CLAUDE.md), and the knowledge base gives no day-by-day cycling method.
What changes is timing and emphasis inside the same targets, and only where the
knowledge base says so:

  before   from 2 h before the person's usual start until the start, on a day with a
           session planned and not done: the textbook's guidance on carbs and fluid
           before training, in the words of js/data/faq.js "pre-workout" (its text
           keys; the 400-600 ml is said there and only there)
  after    from finishing until 2 h later: the protein still to go today. The
           knowledge base's guidance on protein after training has no figure for a
           person training for muscle (its anabolic window is "24 hours or more";
           the 0.3 g/kg an hour is for sport and multi-session days, and it says
           that for muscle gain the day's total matters more), so the note says only
           what is left of today's target (its figure is the plan's: app-targets).
           On Food it gives way to behind when protein is behind (one sentence)
  rest     a rest day: says so, with the plain targets
  behind   any time: what Food's body needs (js/engine/needs.js) says today, unchanged

When the person trains is learned, never asked: usualStart(weekday) is the median
start of the last six finished sessions on that weekday (all weekdays when there are
fewer than three on it; none at all is null, "no history"), and no before note rests
on fewer than three timed sessions. Stored nowhere.

Pure: the sessions, the targets, the day's log and the clock come in; a small plan
goes out. No state, no words: a note carries its dictionary key and figures, and the
head (js/engine/head.js fuelLine) says it. tests/architecture.mjs holds it to that;
js/engine/test/dayfuel.test.js runs it in Node.

## js/coach/reconcile.js

Bunyan — coach: a bad day, reconciled against the week
When a day goes badly — a blown day of eating, a missed session — the answer to
"how do I make up for it" is worked out against the week, never by making tomorrow
harder. What is left of the week's budget is spread over the days that remain, and
every day stays inside hard limits. If the gap does not fit inside them, nothing is
forced: the honest answer is "the week is still fine" and the gap is let go.
The limits win over the reconciliation, on both sides.

Nutrition — reconcileNutrition({days, bmr, from})
  days  the week's days: [{date, target:{kcal,p,c,f}, eaten:{kcal,…}|null}]. The
        target is the day's normal one from the engine; cardio calories are never
        added to it (the activity multiplier already counts training).
  bmr   the profile's Mifflin-St Jeor resting energy, kcal — handed in, never
        assumed; without it nothing is computed.
  from  the first day that can still change; days before it are closed.
The gap is the closed days' targets minus what was eaten on them. A closed day with
nothing logged is no history: it adds nothing to the gap, and is listed in
`unlogged`, never read as zero eaten. Each remaining day may move at most 15% from
its normal target, either way, and never below BMR (a day whose target already sits
at or under BMR cannot move down). The gap is spread as evenly as the limits allow,
in steps of 10 kcal, rather than loaded onto one day. Protein holds; carbs and fat
take the change, in proportion to their share of the day's non-protein energy.

Training — reconcileTraining({missed, sessions, from})
  missed    the session that did not happen: {date, sets:{muscle:n}}
  sessions  the week's other sessions: [{date, sets:{muscle:n}}] — those before
            `from` as done, those on or after it as planned
Sets per muscle are counted the app's way (full for the main muscle, half for each
one an exercise also works); a session loads a muscle when it gives it a whole set
or more. Whole missed sets are moved, at most one per muscle per remaining session
(block.js's limit), only into sessions that already train that muscle, never into
one with another session loading the same muscle the day before or after (at least
one rest day between sessions for the same muscles: js/knowledge/acute-variables.js
VARIABLES.frequency, source 20.3), and never past the muscle's weekly maximum
recoverable volume (js/coach/landmarks.js — practitioner heuristics, not measured
constants; see BASIS there). Catching up past what can be recovered from is the
opposite of what a missed session calls for.

What fits is moved and the rest is let go, and both numbers are said: "1 of 6 sets
moved to Saturday, the other 5 are gone" — a partial move is not a fix, and the
result must not read as one. Per muscle:
  {muscle, missed, moved, gone, ceiling, why}
  ceiling  "mrv", or "none" where landmarks.js has no MRV for the muscle (Forearms,
           Adductors, Neck): then the one-set-per-session limit governs alone, and
           the result says there is no recovery-ceiling data for it
  why      what stopped the rest ("" when everything moved):
    mrv          the week would pass the muscle's MRV
    no_session   no remaining session trains the muscle
    rest_days    the sessions that do sit next to another one for the same muscle
    per_session  more sets missed than sessions to take one each
kind: "adjust" (all moved), "partial" (some), "week_fine" (none: the week is still
fine, this one's gone).

Both return a defined result for any input — never NaN, never undefined.

## js/engine/run.js

Bunyan — a run, a walk, a ride or a hike, measured
The arithmetic of live tracking (js/ui/run.js): the clock, the distance the phone's
positions add up to, the pace or the speed, the calories, and the route as a drawing.
Pure: a session is a plain object passed in and handed back, so
js/engine/test/run.test.js runs it in Node with made-up positions.

A session: {started, act, ms, since, pts:[[lat, lon, t]], dist}
  act    the activity (Running, Walking, Cycling, Hiking, Trail Running/Walking);
         one saved before there was a choice is a run
  ms     time banked before the current stretch (pauses are not counted)
  since  when the current stretch began, or null while paused
  idle   of that, the ms spent standing still, banked; idle0 when the stand being had
         began, or null (moving time is what is left: movingMs)
  pts    the positions kept, oldest first; dist the metres between them

A phone's position wanders even standing still, and now and then leaps (owner, 28 Oct:
sitting on a chair, a shaken phone drew a run). Each fix goes through, in turn:
- its accuracy: worse than 25 m is not trusted ("rough"), and the route starts only
  at a fix of 20 m or better;
- a leap: further from where we are than the activity's top speed could have gone
  (js/data/activities.js: 9 m/s for a run, 20 for a ride) plus the fix's own
  uncertainty is a jump of the GPS, not a stride ("leap");
- smoothing: a Kalman filter on the position, each fix weighed by its accuracy, the
  route allowed to move about as fast as the activity goes (run.kf);
- stillness: when the phone's own speed says it is not moving, a step smaller than
  twice the fix's uncertainty is the wander ("still"); so is not having got further
  in the last 15 seconds than the fixes' uncertainty, whatever the phone says;
  otherwise a step has to clear the uncertainty (at least 10 m, up to twice the
  accuracy) before it counts ("same").
A point kept carries the moving time at that moment, for the splits and the pace now:
[lat, lon, t, moving ms], and a fifth, 1, where the route starts again after a pause:
what was walked while paused is not part of it (owner, 26 Dec: "accurate").

Standing still stops the moving time (26 Dec: it counted on beside "Not moving", so a
red light slowed the average). It takes a few seconds to be sure of a stop and about as
long to be sure of the start after it, so the two even out and the clock never jumps
back. With no position coming in, nothing says it is a stop: the time counts.

## js/ui/edgeback.js

Bunyan — the back swipe, drawn by the app (on the iPhone's Home Screen)
Owner, 9 Nov: "When swiping back it shows a black page for a moment then gets to the
previous page correctly. Need it smoother." On the Home Screen, Safari's own swipe had
no picture of the page before to show under the finger, so it showed the bare ground
until the swipe ended and the app drew the page. There the app makes no history
entries (js/ui/nav.js OWN), so Safari's swipe never starts, and this draws it instead:

- a finger that starts on the left edge's strip (the right edge's in Arabic) (.ebedge, the gutter's width) (the strip js/ui/exswipe.js leaves
  alone, so the two never both start) and moves right, on a page with a
  back arrow (nav.js canBack), takes the page;
- the page you are on is frozen as a copy (motion.js stillCopy) and follows the finger;
  the real page before is drawn under it at once (nav.js peekBack), a third of the way
  in and shaded, and comes to rest as the finger goes, as iOS draws its own;
- let go past COMMIT of the width, or flicked faster than FLICK, it lands on the page
  before; otherwise it springs back and the page you were on is drawn again
  (cancelPeek): the page itself, set aside whole while the finger was down and put back as
  it was, never built again, so no picture on it goes and comes (owner, 27 Dec: "If I swiped
  the page … then change my mind, the photos flashes"). A live workout has no back arrow, so it is never taken.

In Arabic all of it is mirrored (owner, 30 Nov: "it still gets back from the left
side, while it should work from the right side"): pages open in from the left there
(js/ui/render.js pageMove) and the back arrow is on the right, so the strip is on the
right edge and the finger moves left. side() is the one sign that turns it.

Only in that mode: in a browser tab the browser's own swipe and back button stay.

The touches are caught by that strip, whose
touch-action keeps the browser from scrolling a touch that starts there, rather than
by a page-wide listener that can stop a scroll: every other scroll never waits on
script. A tap that lands on the strip is passed to what is under it.

## js/ui/exswipe.js

Bunyan — moving between a workout's exercises by swipe
The exercise follows the finger left and right with the next one beside it, edge to
edge; let go past a quarter of the screen, or with a quick flick, and the two travel on
together. Short of that they go back, so a nudge never changes the exercise. (Until 5.14
the old one left on its own, the screen stood empty, and only then did the next one
come; owner, 29 Dec: "the transition between these pages is very slow".)

The rules that keep it from firing by mistake:
- Direction is decided once per touch, after 10px of movement: more across than down is
  a swipe, plainly down (1.3 ×) a scroll for the rest of that touch, and between the two
  it waits for the finger to say (a thumb sets out in an arc).
- A touch that starts within 20px of either screen edge (the system's own back gesture),
  or in a field being typed into, is never a swipe. A number not being typed into is part
  of the page: the weight and the reps are a third of the screen, and a swipe across them
  did nothing (owner, 26 Dec). A tap on one still opens it.
- At the first and last exercise the pane resists and always springs back.
- After a change there is a short pause before another swipe is read, so one fling
  cannot carry it two exercises.
- The tap that ends a swipe never reaches the button under the finger.

Direction follows the content: dragging it left brings in what is to the right —
the next exercise in English, the previous one in Arabic.

The plan pages' tabs move the same way (owner, 3 Nov: "navigate through these pages by
swiping left and right as I am doing in the workout page"): a pane marked data-pswipe
("tplan" Training, "fplan" Food) is one tab; swiped, the next tab comes in. A touch that starts in something that scrolls sideways
(templates, pills) or on a grip is that thing's, not a swipe.

## js/ui/view.js

The segmented control: the dock's sliding indicator, for any row of equal choices
that picks one view of the same thing — Progress's sections and ranges, the
add-food tabs, a filter. One element slides between the cells by transform, so
the choice moves rather than blinking from one place to another, and the row never
changes size.

o.items   [[value, label, accessible name?, icon?], …] (an icon is inner SVG markup on
          the 24 grid, the caller's constant; with one, every cell has the icon's room)
o.value   the selected value
o.attr    the data attribute each button carries (the click handler's key)
o.label   the group's accessible name
o.tabs    true for a tablist (it switches what is shown below), else a button group
o.soft    a secondary control: tinted indicator rather than the solid accent
o.key     a stable data-k, so the patcher keeps the element and the slide can run
o.row     icons beside their words rather than over them (a low control)
o.bare    icons alone, the word only in each cell's accessible name (items[i][2])

## js/ui/view.js

The rest alarm. Eight seconds of a two-tone pattern rather than one beep, because it
has to be noticed from across a gym floor by someone who is not looking at the phone.
A single chirp is what the timer had, and it is inaudible at three metres over music.

Every oscillator is scheduled up front against the audio clock, so the rhythm does not
depend on setTimeout drift or on the page getting frames — the tab can be throttled
and the pattern still plays correctly. They are kept so the whole thing can be cut
short the moment the user acts, which is the common case: nobody waits out eight
seconds once they have seen it.

What this deliberately does NOT do, because it cannot: play through the iPhone's
ring/silent switch, or play while the app is backgrounded or the phone is locked.
iOS applies the hardware switch to all web audio and suspends the page. There is no
workaround, so there is no setting pretending otherwise — the screen carries the
alert on its own instead.

## js/ui/views/train.js

---- the week rail ---------------------------------------------------------------------
Owner, 2 Nov: Training's calendar should answer the week, not one date ("words under each
day, Saturday weeks; smart, not taking too much space, modern and premium, with an option
to expand"). One card: "This week · 2 of 4 done" with its bar, then the seven days, each
its initial, its date, a mark and the one word of what it holds:
  green dot   trained            ring          planned
  faint ring  a rotation's day ahead, which moves with what is trained
  red ✕       a weekday's workout that went by without a session
  ⇄           a day the coach or the person moved
The selected day sits on an accent pill that glides between days (one shape, its place a
CSS variable, so the move is the compositor's). A tap shows the day below, and a second
tap unfolds what it holds in the card (railPeek); a swipe goes a week either side, the
row following the finger (owner, 2 Nov: "remove the arrows … gesture-first"); "Today"
brings it back; the calendar icon opens the month inside the same card (Food's month,
js/ui/datebar.js, the same marks) and folds it back.
