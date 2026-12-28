# What is stored, and how it changes shape

The opening notes of `js/schema.js`, kept here since 4.97 so that no phone downloads them.

```
Bunyan — what is stored, and how it changes shape
   One profile's data is one object, S, kept as a JSON blob (localStorage) with the
   history and the food log beside it in IndexedDB (js/db.js). This module says what
   that object holds (the types below), fills in what a blob from an older version or
   a hand-edited backup is missing (normalize), carries old shapes forward one
   numbered version at a time (migrateDB), and checks that a file offered as a backup
   is one of ours before anything is replaced (checkBackup).

   Pure: plain data in, plain data out. It imports nothing; what a migration needs
   from the app (the program templates, an id maker) is handed in. tests/engine.mjs
   runs its tests in Node.

   ---- the types --------------------------------------------------------------------
   @typedef {Object} DB  one profile, everything it keeps
   @property {number}   v              schema version (VERSION below); missing means 1
   @property {Profile}  profile
   @property {Prefs}    prefs
   @property {Goals}    goals          the day's targets
   @property {Program[]} programs      every program the person owns
   @property {?string}  activeProgram  the id of the one trained on
   @property {Session[]} sessions      finished workouts, newest first
   @property {?Active}  active         the workout under way, or null
   @property {BodyEntry[]} body        weigh-ins and measurements, oldest first
   @property {Object<string,DayRec>} days  the food and recovery log by date ("YYYY-MM-DD")
   @property {?string[]} gear          equipment owned; null means a full gym (kit: the exact items, js/data/gearart.js, when chosen; a bar to hang from: profile.bar "yes" | "no", absent when not asked)
   @property {string[]} favs           starred exercise names
   @property {string[]} skip           exercise names never suggested
   @property {Food[]}   myFoods        foods the person added (ph: their photo of it, a JPEG data URL)
   @property {SavedMeal[]} savedMeals
   @property {Object<string,number>} freq  food id → times logged
   @property {CustomEx[]} myEx         exercises the person added
   @property {Object<string,number>} incr  exercise name → own weight step, kg
   @property {Object<string,string>} daySwap  date → day id trained instead
   @property {Deload}   deload         the lighter week, started or put off
   @property {Block=}   block          where the current training block began (js/engine/blocks.js)
   @property {Energy=}  energy         maintenance measured from the log, once chosen
   @property {Object=}  coachBase      the plan the coach built, to tell a change made by hand (js/engine/drift.js)
   @property {number=}  formulaV       the formula version the stored targets are on
                                       (js/engine/retarget.js); missing means 1. Not in
                                       DEF, or normalize would mark old blobs as current
   @property {number=}  logFixV        the one-time log corrections done (js/engine/logfix.js)
   @property {Slot[]=}  mealSlots      the day's meals, when not the usual four
   @property {string=}  ckDone         the week (its first day) the weekly check-in was closed
   @property { {w:string,k:string[]}=} ckDid  the check-in's changes made that week
   @property {Object<string,number>=} missedDone  a missed day dealt with (date → 1)
   @property {Object<string,Object[]>=} dayAdd  lifts carried onto a date from a missed day
   @property {Object[]=} chat          the coach chat's kept conversation (30 days)
   @property {number=} chatFrom        when the chat was last cleared (ms); the history keeps it
   @property {Object[]=} missed        questions marked Not what I asked: {q, id, at, lang}
   @property {Object=}  context        facts the person told the coach, in their words (js/coach/context.js)
   @property {number}   lastBackup     ms since 1970, 0 for never
   @property {number}   backupSnooze   ms; no reminder before then
   @property {boolean}  onboarded
   @property {string=}  setupLater     not set up: the Today card's assessment line set aside until this date
   @property {Object[]=} coachLog      each change made from the coach's advice: {at, id, say, was, h} (js/engine/drift.js)
   @property {Object<string,{at:string,a:*}>=} reason  answers to the coach's own questions, and "no:<cause>" where it was told that is not it (js/engine/reason.js)
   @property {Object<string,string>=} learnOk  a learned pattern they said yes to → what it was then
   @property {string=} learnAt  the day they last answered about one
   @property {Object<string,string>=} unlearn  a learned pattern the person said is not true → the day they said it (js/engine/learn.js)
   @property {Object<string,{y:string[],n:string[]}>=} advice  each kind of advice: the days it was taken, and put off
   Also kept, each optional and read where it is written: coachDismiss and pcDismiss
   (id → date a card was set aside until), barcodes (code → food), wdOffered, phaseSeen (the phase whose
   note on My program was put away).

   @typedef {Object} Profile
   @property {?number} age  @property {?number} height  cm  @property {?number} weight  kg
   @property {"m"|"f"} sex  @property {number} activity  1.2–1.9
   @property {string} goal  a key of js/data/goals.js
   @property {"conservative"|"standard"|"aggressive"} prog  how fast weight goes up
   @property {number=} pace  how long their workouts take beside what was reckoned, 1 to 1.6
   @property {"new"|"some"|"experienced"|"advanced"} level  @property {number} days  a week
   @property {string[]=} limits  sore areas: knee, back, shoulder, wrist, ankle
   @property { {at:string,how:"v"|"c",feed:"full"|"part"|"no",ok:number,signs:string[],checks:string[],asked:string}=} birth
     a birth in the last year (js/engine/conditions.js birthStage); missing for anyone else
   @property {string=} photo  the profile picture, a JPEG data URL of about 256 px a
     side, or missing for the initial

   @typedef {Object} Prefs  the Settings screens; the off flags (nowarm, nocool,
     noblocks) are false or missing for on, so a new setting needs no migration.
     welcomed: the first run's welcome left for the questions ("plan") or for a plan of
     their own copied in ("import"); missing until then.

   @typedef {Object} Goals
   @property {number} kcal @property {number} p @property {number} c @property {number} f
   @property {number} water  ml  @property {number} steps

   @typedef {Object} Program
   @property {string} id  @property {string} name  @property {?string} from  the template it came from
   @property {"week"|"cycle"} schedule  pinned to weekdays, or the next day in order
   @property {Day[]} days  @property {string=} start  "YYYY-MM-DD", for a program with weeks
   @property {string=} cover  the picture chosen, "lib:<template>" or "own:<photo id>"; missing is Automatic (js/data/gearart.js)

   @typedef {Object} Day
   @property {string} id  @property {string} name  @property {number[]} wd  weekdays, Monday 1
   @property {string=} pic  the photo chosen for it, "day:<id>" or "own:<photo id>"; missing is Automatic (js/data/gearart.js dayPicsOf)
   @property {PlanEx[]} ex  @property {string[]=} notes

   @typedef {Object} PlanEx  an exercise as the plan prescribes it
   @property {string} id  @property {string} name  @property {number} sets
   @property {number} lo  @property {number} hi  reps, or seconds when timed
   @property {number=} rest  s  @property {number=} rir  reps in reserve
   @property {boolean=} timed  @property {boolean=} side  @property {boolean=} amrap
   @property {number[]=} wk  [from, to] weeks it belongs to  @property {string=} alt
   @property {string=} grp  superset group  @property {string=} note

   @typedef {Object} Session  a finished workout
   @property {string} id  @property {string} date  "YYYY-MM-DD"  @property {string=} dayId
   @property {string} dayName  @property {Entry[]} entries  @property {number=} activeMs
   @property {number=} srpe  how hard, 1–10  @property {"easy"|"right"|"much"=} feel  the amount of work
   @property {number=} ready  how they felt starting, 1–5
   @property { {n:number,week:number,light:boolean}=} block  the training block it fell in

   @typedef {Object} Entry
   @property {string} name  @property {string=} exId  @property {string=} muscle
   @property {SetRow[]} sets  @property {Object=} planned  what the plan asked of it
   @property {boolean=} pain  @property {string=} swapFor  the lift it stands in for  @property {"pain"|"away"=} swapWhy

   @typedef {Object} SetRow
   @property {number} w  kg added (bodyweight lifts) or moved  @property {number} r  reps or seconds
   @property {number=} rpe  @property {boolean=} wu  a warm-up set: counts for nothing
   @property {number=} min  @property {number=} km  activities

   @typedef {Session} Active  plus started, lastSet, idx: the clock and where they are

   @typedef {Object} BodyEntry
   @property {string} date  @property {number=} weight  kg  @property {number=} bf  %
   @property {number=} waist  @property {number=} neck  @property {number=} hips  cm, and the other tape measures

   @typedef {Object} DayRec
   @property {number} water  @property {number} steps  @property {number} sleep  h
   @property {number} sore  0–10  @property {Object<string,{items:Item[],done:boolean}>} meals

   @typedef {Object} Item  @property {number} kcal @property {number} p @property {number} c
     @property {number} f @property {number=} fib @property {string=} fid  the food it came from

   @typedef { {until:string=,last:string=,snooze:string=}} Deload
   @typedef { {start:string}} Block
   @typedef { {kcal:number,at:string}} Energy
```
