# The head: one decision engine

The opening notes of `js/engine/head.js`, kept here since 5.00 so that no phone downloads them. Its rules are below as the code numbers them.

```
Bunyan — the head: one decision engine
   Everything the app tells the person without being asked comes from here (docs/
   NEXT-PHASE.md WP-1). Before it, five parts of the code each decided on their own and
   contradicted each other on the same day: Training said "Time for a lighter week" while
   Coach said "Under your range: Balance the volume" (F-A1). The head collects what each
   source would say, as signals of one shape, resolves the contradictions by fixed rules,
   and ranks what is left.

   It wraps the sources; it does not rewrite them. What each one works out stays where it
   is (plancheck.js, coachinfo.js and js/coach/insights.js, checkin.js, monthly.js,
   formulas.js, stress.js, missed.js, needs.js), and so do the words: a signal carries
   the source's own data (src) for a page to draw its existing card from. Reads the state;
   no DOM.

   A signal:
     {id        stable: the source's own id (a plan check finding's, a coach insight's),
                or the head's for the rest; used for dismissal and the tests
      domain    training | nutrition | recovery | body | data | setup
      kind      act (changes a plan) | log (asks for data) | info
      pri       0-100, by the bands below
      effect    {volume, load, kcal, protein}, each -1 | 0 | +1: what accepting it does to
                the plan: the weekly sets planned, the loads planned, the calories the plan
                has the person eat (the target, the macros, the meal plan) and the protein
                target. A signal that changes no plan (today's intake, a reminder) is all 0.
      page      where it belongs when it is not the lead: train | food | coach | progress
      source    which provider: plancheck | coach | checkin | monthly | deload | stress |
                missed | needs | food | housekeeping
      src       the source's own data, as it returns it
      parent    for one change of the weekly check-in or the monthly review: that card's id
      title, body, actions   where the source already gives them through t() (the plan
                check's findings); otherwise left to the page that draws the card}

   Priority bands (fixed):
     100     Safety: a health condition or injury rule being broken, calories under the floor
     80-90   Recovery: lighter week due, stress/sleep protocol, pain reported
     60-79   Plan is wrong for the goal: calories vs goal, protein, volume far out of range
     40-59   Adherence: missed sessions, check-in open, monthly review
     20-39   Optimisation: balance the volume, phase change, learned maintenance
     0-19    Housekeeping: backup, weigh-in reminder, name not set

   The conflict rules, each a small pure function over the list (exported, and tested in
   js/engine/test/head.test.js). Rules 1-4 read the same list, the signals not dismissed;
   rule 5 reads what they leave; rule 6 holds what was dismissed. Each says why it took a
   signal out, for headWhy:
     1 recovery      a recovery signal (pri >= 80 that lowers volume or load) is live:
                     nothing that adds volume shows
     2 calories      at most one signal that changes calories: the highest priority
     volume          a lighter call and a call for more sets: the higher priority speaks
     3 deficit       a deficit is live (kcal-down, kcal-steep, deficit-volume): nothing that
                     adds volume shows; deficit-volume says why
     4 missed        fewer workouts done than planned: "less training than your program has"
                     goes when the missed workouts explain every muscle in it
     5 housekeeping  never leads while anything at 40 or more is live, and one a day
     6 said-once     dismissed (S.pcDismiss, S.coachDismiss, kept as the stores), or put
                     away on its own card ("Still stressed"): not in the queue
     7 lighter       one lighter week, said once: several sources can offer it on the same
                     day (Training's lighter week due, the check-in's, a lift the coach saw
                     getting harder, going backwards or stalled). One shows: a lighter week
                     already running says it, else Training's own card (deload-due), else
                     the highest priority. Read with rules 1-4.

   headNow()      {lead, queue, byPage:{train,food,coach,progress}, count, suppressed}
   headFor(page)  the queue's signals for that page, the lead left out
   headWhy(id)    the rule that took a signal out, or null
   headFresh()    forget the memo: render() asks afresh once a screen
   headOn(page)   what a page draws, in the head's order: the lead first when it is the
                  page's own, then headFor(page). Every signal belongs to one page, so no
                  advice is drawn on two, and the lead tops one page only.
   todayPlan(iso) the Training page's Today card (WP-2): what the day is (state), its
                  session, the lead worth a line in the card, and the at most one other
                  prompt and one housekeeping card the page may draw below it.
   Worked out once per change to the data (dataRev), per day and per hour (the Food
   page's "behind for the time of day" moves with the clock).
```
