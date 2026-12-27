/* Bunyan — coach: volume landmarks
   The one place the app's volume ranges live. Nothing here is measured on the user.

   Per muscle, hard sets a week:
     mev  minimum effective volume: below it, a muscle is mostly maintained;
     mav  the range most people grow best in;
     mrv  maximum recoverable volume: above it, most people stop recovering.
   Source: Renaissance Periodization's published hypertrophy guidelines (Israetel and
   colleagues), rounded. These are practitioner heuristics, not physiology, with wide
   differences between people; anything that shows them has to say so. A set counts in
   full for its main muscle and half for the muscles it also works, which is how the
   app counts everywhere.

   Per experience level, the range a plan is built and checked against (the generator
   in js/engine/plan.js and the plan check use these): narrower and lower for a
   beginner, who grows from less, wider and higher for someone years in. */

var LANDMARKS={
  Chest:     {mev:6, mav:[12,20],mrv:22},
  Back:      {mev:10,mav:[14,22],mrv:25},
  Shoulders: {mev:8, mav:[16,22],mrv:26},
  Quads:     {mev:8, mav:[12,18],mrv:20},
  Hamstrings:{mev:4, mav:[10,16],mrv:20},
  Glutes:    {mev:0, mav:[4,12], mrv:16},
  Biceps:    {mev:8, mav:[14,20],mrv:26},
  Triceps:   {mev:6, mav:[10,14],mrv:18},
  Calves:    {mev:8, mav:[12,16],mrv:20},
  Core:      {mev:0, mav:[16,20],mrv:25}
};

/* Carried with every result built on these numbers, so nothing shows them as facts. */
var BASIS="practitioner heuristics (Renaissance Periodization), not measured constants";

var RANGE={new:[8,12],some:[10,16],experienced:[12,20],advanced:[14,22]};

/* The range is about growing muscle (and keeping it while losing fat): it is what the
   plan is built to and checked against only for a goal trained that way (the "hyp"
   style in js/data/goals.js TRAIN). Strength, power, endurance, mobility and general
   fitness are prescribed per exercise by the textbook's adaptation table instead
   (sets, reps and rest; js/knowledge/acute-variables.js BY_ADAPTATION), and hold no
   weekly target per muscle; for them only the top of the range is kept, as a ceiling
   on what most people recover from. null: no floor. */
function rangeFor(level,train){return train==="hyp"?RANGE[level]||RANGE.some:null;}
function ceilingFor(level){return (RANGE[level]||RANGE.some)[1];}

/* The status they train at now, which is not always the experience they have (3.88; owner,
   3 Nov: "a long-time lifter, but … six months almost off"). Skill stays; what the body
   recovers from has gone down, and the book prescribes by training status. Mostly off for
   months, or on and off: a step or two down until they are back (p.back 1, set with the
   assessment's answer; 0 after BACK_AFTER workouts, state.js, the app's modelling choice).
   Everything that sets or judges volume asks this, so the plan and the coach agree. */
var DOWN={off:{advanced:"experienced",experienced:"new",some:"new",new:"new"},patchy:{advanced:"experienced",experienced:"some",some:"some",new:"new"}},BACK_AFTER=12;
function statusOf(p){p=p||{};var lv=RANGE[p.level]?p.level:"some";return p.back&&DOWN[p.lapse]?DOWN[p.lapse][lv]:lv;}
/* How well they recover, from sleep and stress: -1 slow (under six hours, or high stress),
   -0.5 (six to seven hours), 0, and 1 for low stress on a full night. Where in the book's
   range a week is built, never outside it: the steps are the app's modelling choice. */
function recoverOf(p){p=p||{};var s=+p.sleep||0;
  /* On and off this past year counts as the half step too, until they are back. */
  return (s>0&&s<6)||p.stress==="high"?-1:(s>0&&s<7)||(p.back&&p.lapse==="patchy")?-0.5:p.stress==="low"&&s>=7?1:0;}

/* ---- the time a session has (4.74) ----
   The assessment asks "How long is each session?" and says "Warm-up included." It did not hold:
   the lifting was never given less than 25 minutes, and then five more, with the warm-up on
   top, so 30 minutes came to 35–38 and twenty was the same workout as thirty (owner, 27 Dec).
   One place says what is left for lifting, for the builder, the trimming, the balance, the
   phases and the days moved after a miss, and it is a ceiling, not a target to go past.

   The warm-up's own minutes are the warm-up engine's (js/engine/warmup.js): a short one of
   about five where there are thirty or less, about eight otherwise, and three more from 65 or
   with a heart to look after. */
function carefulStart(p){
  var h=p.health||[],c=p.conds||[];
  return (+p.age||0)>=65||["heart","chest","dizzy"].some(function(k){return h.indexOf(k)>=0;})||c.some(function(x){return /hypertension|heart/.test(typeof x==="string"?x:(x&&x.id)||"");});}
/* Minutes of warm-up inside a session of this length, for this person. */
function warmMins(p){var m=(+p.mins||0)||60;return (m<=30?5:8)+(carefulStart(p)?3:0);}
/* Minutes left for the lifting. Never under twelve: less than that is not a workout. */
function liftMins(p){return Math.max(12,((+p.mins||0)||60)-warmMins(p));}
export {liftMins, warmMins, BACK_AFTER, recoverOf, statusOf, BASIS, ceilingFor, LANDMARKS, RANGE, rangeFor};
