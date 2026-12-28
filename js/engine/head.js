/* Bunyan — the head: one decision engine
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
   page's "behind for the time of day" moves with the clock). */
import {checkPlansAll, pcKept, planTotals} from "./plancheck.js";
import {coachAll, coachKept, logSig} from "./coachinfo.js";
import {checkinOpen, plannedWeek} from "./checkin.js";
import {monthlyOpen} from "./monthly.js";
import {backupAgeDays, backupDue, deloadDue, inDeload, macroKcal, macroTargets, weighInDue} from "./formulas.js";
import {offPlanLight} from "./blocks.js";
import {followDue, followOn, lightOnPurpose} from "./conditions.js";
import {missedNow} from "./missed.js";
import {bodyNeedsOf} from "./needs.js";
import {dayFuel, leftOf} from "./dayfuel.js";
import {sumNutrition} from "./intake.js";
import {weeklyVolume} from "../coach/volume.js";
import {addDaysISO, planOn} from "./dayplan.js";
import {swapAdvice} from "./recovery.js";
import {dayNo} from "../coach/util.js";
import {homeTab, usesFood, usesTrain} from "./feat.js";
import {kindOfAdvice, trait} from "./learn.js";
import {EXDB, muscleOf, secondaryOf} from "../data/exercises.js";
import {isActivity} from "../data/activities.js";
import {t} from "../i18n/dict.js";
import {dataRev, S, split} from "../state.js";
import {fmtN, num, today} from "../util.js";

var PAGES=["train","food","coach","progress"];
var HOUSE=20,ADHERE=40,RECOVER=80;
function sign(x){return x>0?1:x<0?-1:0;}
function fx(o){o=o||{};return {volume:sign(o.volume||0),load:sign(o.load||0),kcal:sign(o.kcal||0),protein:sign(o.protein||0)};}

/* ---- the plan check (js/engine/plancheck.js), by finding id ----------------------
   Every id checkPlans() can return has a line here (the test reads checkPlans' own
   source, so a finding added there without one fails). "part:" covers every
   "part:<id>". pri and effect may read the finding. */
var PLAN={
  "maint-learned":{domain:"nutrition",pri:34,effect:function(f){return {kcal:num(f.sig&&f.sig[0])-num(f.sig&&f.sig[1])};}},
  "no-cut":{domain:"nutrition",pri:88,effect:{kcal:1}},
  "weight-lost":{domain:"nutrition",pri:88,effect:{kcal:1}},
  "ask-medicine":{domain:"nutrition",pri:89,effect:{}},"ask-older":{domain:"data",pri:70,effect:{}},
  "kcal-up":{domain:"nutrition",pri:70,effect:{kcal:-1}},
  "kcal-down":{domain:"nutrition",pri:70,effect:{kcal:1}},
  "kcal-steep":{domain:"nutrition",pri:72,effect:{kcal:1}},
  "kcal-off":{domain:"nutrition",pri:64,effect:function(f){return {kcal:num(f.sig&&f.sig[1])-num(f.sig&&f.sig[0])};}},
  "protein":{domain:"nutrition",pri:66,effect:{protein:1}},
  /* Food they leave out, an allergy it may be, on the plan: above every figure (3.88). */
  "meals-not":{domain:"nutrition",pri:88,effect:function(){return {};}},
  /* Kidney disease, and a plan with far more protein than the target (4.84). */
  "meals-protein":{domain:"nutrition",pri:89,effect:{}},
  "meals-off":{domain:"nutrition",pri:60,effect:function(){
    var pt=planTotals(),g=S.goals||{},cur=num(g.kcal),off=pt.kcal-cur;
    return {kcal:Math.abs(off)>cur*0.1?-off:0,protein:num(g.p)&&pt.p-num(g.p)<-num(g.p)*0.15?1:0};}},
  "vol-low":{domain:"training",pri:function(f){return f.sev>=2?38:30;},effect:{volume:1}},
  /* A muscle nothing they have can train, and a way to train it in the house: not a finer point. */
  "vol-fit":{domain:"training",pri:function(f){return f.home?57:28;},effect:function(f){return f.home?{}:{volume:1};}},
  /* The road to the goal weight (engine/forecast.js). Under the check-in's own calorie step
     (62), which says the same from the same scale: one voice (rule 2, and ruleRoad). */
  "road":{domain:"nutrition",pri:61,effect:function(f){return {kcal:/^k/.test(f.fix.opt)?num(f.fix.opt.slice(1)):0};}},
  "goal-way":{domain:"nutrition",pri:71,effect:function(f){return {kcal:f.fix.goal==="lose"?-1:1};}},
  "goal-reached":{domain:"nutrition",pri:73,effect:function(f){return {kcal:f.up?-1:1};}},
  "setup":{domain:"training",pri:61,effect:{}},
  "bar":{domain:"training",pri:61,effect:{}},
  "empty-day":{domain:"training",pri:58,effect:{}},
  "vol-high":{domain:"training",pri:32,effect:{volume:-1}},
  "int-str":{domain:"training",pri:34,effect:{load:1}},
  "int-end":{domain:"training",pri:26,effect:{}},
  "mob-none":{domain:"training",pri:62,effect:{}},
  "part:":{domain:"training",pri:60,effect:{volume:1}},
  "phase":{domain:"nutrition",pri:65,effect:function(f){return {kcal:f.fix&&f.fix.goal==="lose"?-1:1};}},
  "deficit-volume":{domain:"nutrition",pri:68,effect:{kcal:1}},
  "surplus-low":{domain:"training",pri:63,effect:{volume:1}},
  "carbs-sport":{domain:"nutrition",pri:30,effect:{}},
  /* The week as it goes (engine/watch.js): what stopped, ahead of what could be better. */
  "pain":{domain:"recovery",pri:86,effect:{}},
  "sleep-short":{domain:"recovery",pri:81,effect:{volume:-1}},
  /* What it reasoned (engine/reason.js): less work where the cause is recovery, more where it is
     too little. */
  "why-lifts":{domain:"training",pri:function(f){return f.options?44:76;},effect:function(f){return {volume:/^(fatigue|sleep|stress)$/.test(f.cause)?-1:f.cause==="few"?1:0};}},
  "why-scale":{domain:"nutrition",pri:function(f){return f.options?47:69;},effect:{}},
  "fast-loss":{domain:"nutrition",pri:74,effect:{kcal:1}},
  "weight-way":{domain:"nutrition",pri:59,effect:{}},
  "overrun":{domain:"training",pri:52,effect:{}},
  "timefit":{domain:"training",pri:50,effect:{}},
  "miss-day":{domain:"training",pri:51,effect:{}},
  "level-up":{domain:"training",pri:37,effect:{volume:1}},
  "learn-ask":{domain:"setup",kind:"info",pri:36,effect:{}},
  "preg-date":{domain:"recovery",pri:84,effect:{}},
  "preg-over":{domain:"recovery",pri:82,effect:{}},
  "preg-ok":{domain:"training",pri:57,effect:{}},
  "birth-signs":{domain:"recovery",pri:83,effect:{}},
  "birth-six":{domain:"training",pri:58,effect:{}},
  "birth-twelve":{domain:"training",pri:39,effect:{}},
  "fibre":{domain:"nutrition",pri:23,effect:{}},
  "away":{domain:"training",kind:"log",pri:54,effect:{}},
  "food-gap":{domain:"nutrition",kind:"log",pri:49,effect:{}},
  "weigh-gap":{domain:"body",kind:"log",pri:46,effect:{}},
  "cardio-left":{domain:"training",kind:"log",pri:41,effect:{}},
  "cardio-up":{domain:"training",pri:27,effect:{}},
  "cardio-none":{domain:"training",pri:25,effect:{}},
  /* A change made by hand since the coach built the plan (engine/drift.js): ahead of the
     generic findings it stands in for when it works against the goal. */
  "drift-train":{domain:"training",pri:function(f){return f.sev>=2?58:24;},effect:{}},
  "drift-food":{domain:"nutrition",pri:function(f){return f.sev>=2?74:24;},effect:{}},
  "drift-workout":{domain:"training",pri:function(f){return f.sev>=2?50:22;},effect:{}}};
/* A kind of advice they always put off comes later in the queue (engine/learn.js); what is about their
   recovery or safety, or 80 and over, never does. */
function later(pri,m,f){var k=kindOfAdvice(f.id,f.area);return k&&pri<80&&m.domain!=="recovery"&&!f.options&&trait("advice:"+k)?Math.max(1,pri-12):pri;}
function planMapping(id){return PLAN[id]||(/^part:/.test(id)?PLAN["part:"]:null);}

/* ---- the coach's insights (js/coach/insights.js), by kind ------------------------ */
var COACH={
  fatigue:{domain:"recovery",pri:84,effect:{volume:-1,load:-1}},
  falling:{domain:"recovery",pri:84,effect:{volume:-1,load:-1}},
  stall:{domain:"training",pri:36,effect:{volume:-1,load:-1}},
  deload:{domain:"training",pri:38,kind:"info",effect:{load:-1}},
  over:{domain:"training",pri:62,effect:{volume:-1}},
  under:{domain:"training",pri:42,effect:{volume:1}},
  weak:{domain:"training",pri:22,kind:"info",effect:{}}};

/* ---- the weekly check-in's changes (js/coach/checkin.js), by kind ------------------
   balance is split in two, its muscles under the range and those over it, because they
   pull opposite ways: checkinOpen already does the same split for a week kept light. */
var CHECKIN={
  days:{domain:"training",pri:48,effect:{volume:-1}},
  kcal:{domain:"nutrition",pri:62,effect:function(x){return {kcal:x.by};}},
  deload:{domain:"recovery",pri:82,effect:{volume:-1,load:-1}},
  "balance-low":{domain:"training",pri:34,effect:{volume:1}},
  "balance-high":{domain:"training",pri:34,effect:{volume:-1}},
  eat:{domain:"nutrition",pri:46,kind:"info",effect:{}},
  protein:{domain:"nutrition",pri:46,kind:"info",effect:{}},
  steps:{domain:"body",pri:44,effect:{}}};
/* ---- the monthly review's changes (js/coach/monthly.js), by kind ------------------- */
var MONTHLY={
  days:{domain:"training",pri:47,effect:{volume:-1}},
  emphasis:{domain:"training",pri:30,effect:{}},
  weigh:{domain:"body",pri:44,kind:"log",effect:{}},
  food:{domain:"nutrition",pri:44,kind:"log",effect:{}},
  reassess:{domain:"setup",pri:40,effect:{}}};

function val(v,x){return typeof v==="function"?v(x):v;}
function sig(o){
  return {id:o.id,domain:o.domain,kind:o.kind||"act",pri:o.pri,effect:fx(o.effect),page:o.page,source:o.source,src:o.src,
    parent:o.parent||null,dismissed:!!o.dismissed,quiet:!!o.quiet,title:o.title,body:o.body,actions:o.actions||null,expires:o.expires||null};}

/* ---- the providers: each returns its signals, in its own order ------------------- */
function fromPlans(){
  return checkPlansAll().map(function(f){
    var m=planMapping(f.id);if(!m)return null;
    return sig({id:f.id,domain:m.domain,kind:m.kind,pri:later(val(m.pri,f),m,f),effect:val(m.effect,f),page:"coach",source:"plancheck",src:f,
      dismissed:pcKept(f),title:f.title,body:f.why,
      actions:[{label:f.fix.label,attr:{"data-pcfix":f.id}},{label:t(f.later?"Not now":"Keep it as it is"),attr:{"data-pckeep":f.id}}]});}).filter(Boolean);}
function fromCoach(){
  return coachAll().map(function(c){
    var m=COACH[c.kind];if(!m)return null;
    return sig({id:c.id,domain:m.domain,kind:m.kind,pri:m.pri,effect:m.effect,page:"coach",source:"coach",src:c,dismissed:coachKept(c)});}).filter(Boolean);}
/* The check-in as one card (asks for a look at last week: log), and each change on it. */
function changes(id,r,map,page){
  var out=[];
  (r.changes||[]).forEach(function(x){
    var parts=x.kind==="balance"?[x.low&&x.low.length?"balance-low":null,x.high&&x.high.length?"balance-high":null].filter(Boolean):[x.kind];
    parts.forEach(function(k){var m=map[k];if(!m)return;
      out.push(sig({id:id+":"+k,domain:m.domain,kind:m.kind,pri:m.pri,effect:val(m.effect,x),page:page,source:id,src:x,parent:id}));});});
  return out;}
function fromCheckin(){
  var c=checkinOpen();if(!c)return [];
  return [sig({id:"checkin",domain:"data",kind:"log",pri:50,effect:{},page:"coach",source:"checkin",src:c,expires:c.week})].concat(changes("checkin",c,CHECKIN,"coach"));}
function fromMonthly(){
  var r=monthlyOpen();if(!r)return [];
  return [sig({id:"monthly",domain:"data",kind:"log",pri:52,effect:{},page:"coach",source:"monthly",src:r})].concat(changes("monthly",r,MONTHLY,"coach"));}
/* A lighter week: due (Training's card offers it), or running. A block's planned lighter
   week is drawn by the block's own card (src.planned). */
function fromDeload(){
  if(inDeload())return [sig({id:"deload-on",domain:"recovery",kind:"info",pri:80,effect:{volume:-1,load:-1},page:"train",source:"deload",
    src:{until:S.deload&&S.deload.until||null,planned:!offPlanLight()},actions:[{attr:{"data-deload":"end"}}]})];
  var due=deloadDue();if(!due)return [];
  return [sig({id:"deload-due",domain:"recovery",pri:85,effect:{volume:-1,load:-1},page:"train",source:"deload",src:due,
    actions:[{attr:{"data-deload":"start"}},{attr:{"data-deload":"later"}}]})];}
/* A week kept light on purpose (js/engine/stress.js): said while it holds, asked about
   again when the follow-up is due. "Still stressed" puts the card away (quiet) while the
   week stays light, so it still holds back more volume. */
function fromStress(){
  var p=S.profile||{};if(!lightOnPurpose(p))return [];
  var due=followDue(p),src={stress:p.stress||null,sleep:num(p.sleep)||null,on:followOn(p)||null};
  if(due)return [sig({id:"stress-follow",domain:"recovery",kind:"log",pri:86,effect:{volume:-1},page:"coach",source:"stress",src:src})];
  return [sig({id:"stress-light",domain:"recovery",kind:"info",pri:80,effect:{volume:-1},page:"coach",source:"stress",src:src,quiet:!!p.stressOk})];}
function fromMissed(){
  var r=missedNow();if(!r)return [];
  return [sig({id:"missed",domain:"training",pri:50,effect:{},page:"train",source:"missed",src:r})];}
/* Food's "your body needs" (js/engine/needs.js bodyNeedsOf): today, read from the log
   without creating the day's record. */
function fromNeeds(){
  var now=today(),r=(S.days||{})[now]||{},items=[];
  Object.keys(r.meals||{}).forEach(function(k){items=items.concat((r.meals[k]&&r.meals[k].items)||[]);});
  var b=bodyNeedsOf(sumNutrition(items),S.goals||{},num(r.water),new Date().getHours(),usesTrain()?S.sessions:[],S.days,now);
  if(!b)return [];
  var out=[];
  if(b.focus)out.push(sig({id:"needs-today",domain:"nutrition",kind:"info",pri:44,effect:{},page:"food",source:"needs",src:b,expires:now}));
  if(b.week)out.push(sig({id:"needs-week",domain:"nutrition",kind:"info",pri:b.week.kind==="kept"?20:42,effect:{},page:"food",source:"needs",src:b.week}));
  return out;}
/* The Nutrition plan page's own prompts: the coach's suggested targets when they differ,
   and macros that do not add up to the calories (drawn by js/ui/views/food.js goalCard
   when the head keeps them). Both rank under the plan check's calorie findings: the
   suggestion is the same formula's target that kcal-up/down/steep and phase already offer
   with their reason, and maint-learned says that formula is off for this person; macros
   that do not add up are tidied by whichever target is chosen. So a page prompt speaks
   only when the plan check has no calorie voice. */
function fromFood(){
  var g=S.goals||{},sg=macroTargets(),out=[];
  /* Worth a word when it is more than the scale's own noise: a target worked out again from this
     morning's weight differs by tens every day, and the suggestion came and went with it. */
  if(sg&&(!num(g.kcal)||Math.abs(sg.kcal-num(g.kcal))>=100||Math.abs(sg.p-num(g.p))>=15))
    out.push(sig({id:"tg-suggest",domain:"nutrition",pri:33,effect:{kcal:sg.kcal-num(g.kcal),protein:sg.p-num(g.p)},page:"food",source:"food",src:sg}));
  var gap=Math.round(num(g.kcal)-macroKcal(g.p,g.c,g.f));
  if(num(g.kcal)&&Math.abs(gap)>40)
    out.push(sig({id:"macro-gap",domain:"nutrition",pri:24,effect:{kcal:gap},page:"food",source:"food",src:{gap:gap}}));
  return out;}
function fromHouse(){
  var out=[];
  if(backupDue())out.push(sig({id:"backup",domain:"data",pri:10,effect:{},page:homeTab(),source:"housekeeping",src:{age:backupAgeDays()}}));
  var w=weighInDue();
  /* Once the goal cannot be judged without it, the coach says it (weigh-gap), not this line too. */
  if(w&&!checkPlansAll().some(function(f){return f.id==="weigh-gap";}))out.push(sig({id:"weigh-in",domain:"body",kind:"log",pri:8,effect:{},page:homeTab(),source:"housekeeping",src:w}));
  return out;}
var PROVIDERS=[fromStress,fromDeload,fromPlans,fromCoach,fromCheckin,fromMonthly,fromMissed,fromNeeds,fromFood,fromHouse];

/* What rule 4 needs: workouts done a week against those planned, over the weeks the
   coach's volume reading averages (js/coach/volume.js: the complete weeks before this
   one with a lifting session). */
var VINFO={muscle:muscleOf,secondary:secondaryOf,activity:isActivity};
function weekCtx(){
  var vol=weeklyVolume(S.sessions||[],VINFO,{today:today()}),done=vol.weeks.slice(0,-1).filter(function(w){return w.sessions>0;});
  return {planned:num(plannedWeek(split())),done:done.length?done.reduce(function(a,w){return a+w.sessions;},0)/done.length:0};}

/* ================================================================ the rules ======
   Each takes the signals and returns [{id, why, by}]: what to take out, the rule's name,
   and the signal that made it so. */
function out(list,why,by){return list.map(function(s){return {id:s.id,why:why,by:by};});}

/* 1. Recovery beats progression. */
function ruleRecovery(list){
  var rec=list.filter(function(s){return s.pri>=RECOVER&&(s.effect.volume<0||s.effect.load<0);}).sort(function(a,b){return b.pri-a.pri;})[0];
  if(!rec)return [];
  return out(list.filter(function(s){return s.effect.volume>0;}),"recovery",rec.id);}
/* 2. One calorie voice: the highest priority (the first, at a tie). */
function ruleCalories(list){
  var k=list.filter(function(s){return s.effect.kcal!==0;});
  if(k.length<2)return [];
  var win=k.reduce(function(a,s){return s.pri>a.pri?s:a;},k[0]);
  return out(k.filter(function(s){return s!==win;}),"calories",win.id);}
/* 2b. Being behind on the road and the check-in's word on the eating are one matter: the
   check-in, which has last week, says it. */
function ruleRoad(list){
  var c=list.filter(function(s){return s.id==="checkin:eat"||s.id==="checkin:kcal";})[0];
  return c?out(list.filter(function(s){return s.id==="road"||s.id==="weight-way";}),"calories",c.id):[];}
/* 2c. One direction for the work: a lift that has stalled asked for a lighter week while the plan
   check asked for more sets (found by tests/coach-sim.mjs, on three weeks in five of one made-up
   life). The higher priority speaks; one card's own two sides (a check-in: this muscle up, that
   one down) are one voice. */
function ruleVolume(list){
  var v=list.filter(function(s){return s.kind==="act"&&s.effect.volume!==0;});if(v.length<2)return [];
  var win=v.reduce(function(a,s){return s.pri>a.pri?s:a;},v[0]);
  return out(v.filter(function(s){return s.effect.volume!==win.effect.volume&&!(s.parent&&s.parent===win.parent);}),"volume",win.id);}
/* 4b. The day that gets missed explains the week that comes up short: moving it is asked first. */
function ruleMissDay(list){
  var d=list.filter(function(s){return s.id==="miss-day";})[0];
  return d?out(list.filter(function(s){return s.id==="checkin:days"||s.id==="monthly:days";}),"missed",d.id):[];}
/* 3. Deficit and volume. */
var DEFICIT=["kcal-down","kcal-steep","deficit-volume"];
function ruleDeficit(list){
  var d=list.filter(function(s){return DEFICIT.indexOf(s.id)>=0;})[0];
  if(!d)return [];
  return out(list.filter(function(s){return s.effect.volume>0;}),"deficit",d.id);}
/* 4. A missed week is not a weak week. ctx {planned, done}: workouts a week. A muscle's
   shortfall is explained when its logged sets, scaled up to the workouts planned, reach
   where growth starts (its mev): it was the workouts that were missing, not the sets. */
function explainedBy(c,ctx){
  if(!(ctx&&ctx.planned>0&&ctx.done<ctx.planned))return [];
  return (c.muscles||[]).filter(function(m){return ctx.done<=0||num(m.avg)*ctx.planned/ctx.done>=num(m.mev);}).map(function(m){return m.m;});}
function ruleMissed(list,ctx){
  return out(list.filter(function(s){
    if(!(s.source==="coach"&&s.src&&s.src.kind==="under"))return false;
    var ms=s.src.muscles||[];return ms.length>0&&explainedBy(s.src,ctx).length===ms.length;}),"missed",null);}
/* 5. Housekeeping: one a day, turn about by the date. Never the lead while something at
   40 or more is live (pickLead). */
function ruleHousekeeping(list,day){
  var h=list.filter(function(s){return s.pri<HOUSE;});
  if(h.length<2)return [];
  var keep=h[((day||0)%h.length+h.length)%h.length];
  return out(h.filter(function(s){return s!==keep;}),"housekeeping",keep.id);}
/* 7. One lighter week. What offers one: Training's card (deload-due, or deload-on while
   one runs), the check-in's change, and the coach's insights whose one button is "Take a
   lighter week" (js/ui/coachwords.js: fatigue, falling, stall). */
var LIGHTER_COACH=["fatigue","falling","stall"];
function isLighter(s){
  return s.id==="deload-due"||s.id==="deload-on"||s.id==="checkin:deload"||s.id==="sleep-short"
    ||(s.source==="coach"&&!!s.src&&LIGHTER_COACH.indexOf(s.src.kind)>=0);}
function ruleLighter(list){
  var l=list.filter(isLighter);
  if(l.length<2)return [];
  var win=l.filter(function(s){return s.id==="deload-on";})[0]||l.filter(function(s){return s.id==="deload-due";})[0]
    ||l.reduce(function(a,s){return s.pri>a.pri?s:a;},l[0]);
  return out(l.filter(function(s){return s!==win;}),"lighter",win.id);}
/* 7b. A lift that stopped, and why: once the facts together say why (engine/reason.js), the reading
   that only says it stopped is part of that card, not a second one. While it only has a question,
   the question goes first and the general advice waits; a lift going down is still said. */
function ruleReasoned(list){
  var w=list.filter(function(s){return s.id==="why-lifts";})[0],c=list.filter(function(s){return s.id==="why-scale";})[0],o=[];
  if(w){var ask=!!(w.src&&w.src.options),cause=w.src&&w.src.cause,rest=/^(fatigue|sleep|stress|underfed|sport|deficit)$/.test(cause);
    /* A cause that asks for more, or for one lift, leaves the warnings about the others standing. */
    o=out(list.filter(function(s){return s.source==="coach"&&s.src&&(rest?LIGHTER_COACH.indexOf(s.src.kind)>=0:s.src.kind==="stall");}),"reasoned",w.id);
    if(!ask&&/^(sleep|fatigue)$/.test(cause))o=o.concat(out(list.filter(function(s){return s.id==="sleep-short"||s.id==="deload-due";}),"reasoned",w.id));}
  /* "Change nothing" or "log it all first" is not said beside "eat less". */
  if(c&&!(c.src&&c.src.options)){var k=c.src&&c.src.cause;
    o=o.concat(out(list.filter(function(s){return s.id==="weight-way"||s.id==="food-gap"||k!=="over"&&/^(checkin:kcal|monthly:kcal|road|kcal-up)$/.test(s.id)||/^(water|recomp)$/.test(k)&&s.id==="checkin:eat";}),"reasoned",c.id));}
  return o;}
/* 6. Said once: dismissed in its store, or its card put away. */
function ruleSaidOnce(list){return out(list.filter(function(s){return s.dismissed||s.quiet;}),"said-once",null);}

/* Highest priority first; at a tie, in the order collected. */
function rank(list){
  return list.map(function(s,i){return [s,i];}).sort(function(a,b){return b[0].pri-a[0].pri||a[1]-b[1];}).map(function(x){return x[0];});}
function pickLead(queue){
  var big=queue.some(function(s){return s.pri>=ADHERE;});
  for(var i=0;i<queue.length;i++)if(!(big&&queue[i].pri<HOUSE))return queue[i];
  return null;}

/* The rules over a list of signals, then the ranking. ctx: {planned, done, day}. Pure. */
function decide(signals,ctx){
  ctx=ctx||{};
  var gone={},why=[];
  var take=function(list){list.forEach(function(x){if(!gone[x.id]){gone[x.id]=x;why.push(x);}});};
  take(out(signals.filter(function(s){return s.dismissed;}),"said-once",null));
  var live=signals.filter(function(s){return !s.dismissed;});
  take(ruleRecovery(live));take(ruleCalories(live));take(ruleRoad(live));take(ruleDeficit(live));take(ruleMissed(live,ctx));take(ruleMissDay(live));
  /* Put away with "Not now", it still speaks for what it covered: the same matter does not come back as another card. Put away by another rule, it does not:
     what it covered is said again, or nobody would. */
  take(ruleReasoned(signals.filter(function(s){return !gone[s.id]||gone[s.id].why==="said-once";})));take(ruleLighter(live.filter(function(s){return !gone[s.id];})));
  take(ruleVolume(live.filter(function(s){return !gone[s.id];})));
  var left=live.filter(function(s){return !gone[s.id];});
  take(ruleHousekeeping(left,ctx.day));
  take(ruleSaidOnce(left));
  var kept=rank(signals.filter(function(s){return !gone[s.id];}));
  /* A check-in's or a review's changes ride on their card: the queue holds the card,
     with the changes still standing (parts). */
  var queue=kept.filter(function(s){return !s.parent;}).map(function(s){
    var parts=kept.filter(function(x){return x.parent===s.id;}).map(function(x){return x.id;});
    return parts.length||signals.some(function(x){return x.parent===s.id;})?Object.assign({},s,{parts:parts}):s;});
  var lead=pickLead(queue),byPage={};
  PAGES.forEach(function(p){byPage[p]=queue.filter(function(s){return s!==lead&&s.page===p;});});
  return {lead:lead,queue:queue,byPage:byPage,count:queue.length,suppressed:why};}

/* ================================================================ the state ======= */
/* A side of the app turned off (js/engine/feat.js: training only, food only) is not spoken
   of: the one place its signals are dropped, so no page, card or chat line brings it up.
   Weight, steps, the backup and the reviews belong to both. */
var CROSS={"deficit-volume":1,"surplus-low":1,"phase":1};
function inUse(s){
  if(usesTrain()&&usesFood())return true;
  if(CROSS[s.id])return false;
  return s.domain==="nutrition"?usesFood():s.domain==="training"||s.domain==="recovery"?usesTrain():true;}
function collect(){
  var all=[],errors=[];
  PROVIDERS.forEach(function(f){
    try{all=all.concat(f());}catch(e){errors.push({provider:f.name,error:String(e&&e.message||e)});}});
  return {signals:all.filter(inUse),errors:errors};}

var NONE={lead:null,queue:[],byPage:{train:[],food:[],coach:[],progress:[]},count:0,suppressed:[],errors:[]};
var MEMO={k:null,s:null,v:null,f:null};
/* Everything the head reads, as it stands: the log's fingerprint, the last weeks' days, and
   the rest of the profile whole. The same fingerprint is the same answer, so a tap that
   changes nothing the head reads does not have it worked out again (3.82; it was, at every
   paint, about half the cost of one on a phone with a year's log). */
var HEAVY={sessions:1,days:1,chat:1,programs:1,active:1,freq:1,run:1};
function stateSig(){
  var lite={},k,now=today(),d=[],sp=S.programs?split():null;
  for(k in S)if(!HEAVY[k])lite[k]=S[k];
  for(var i=0;i<45;i++)d.push((S.days||{})[addDaysISO(now,-i)]||0);
  return [dataRev(),now,new Date().getHours(),!!EXDB,!!S.active,logSig(S.sessions||[])].join("|")
    +JSON.stringify([lite,sp,d],function(key,v){return key==="photo"?(v?v.length:0):v;});}
function headNow(){
  if(!S||!S.onboarded)return NONE;
  var now=today(),k=[dataRev(),now,new Date().getHours(),!!EXDB].join("|");
  if(MEMO.k===k&&MEMO.s===S)return MEMO.v;
  var c=collect(),ctx={day:dayNo(now)},v;
  try{var w=weekCtx();ctx.planned=w.planned;ctx.done=w.done;}catch(e){c.errors.push({provider:"weekCtx",error:String(e&&e.message||e)});}
  v=decide(c.signals,ctx);
  v.errors=c.errors;v.all=c.signals;
  MEMO={k:k,s:S,v:v,f:stateSig()};
  return v;}
/* Worked out again at the next ask: render() calls it once a screen, so the pages read the
   state as it is even when something changed it without a save: kept only when nothing it
   reads has changed. */
/* all: whatever it holds (the tests, to compare with). */
function headFresh(all){if(!all&&MEMO.v&&MEMO.s===S&&MEMO.f===stateSig())return;MEMO={k:null,s:null,v:null,f:null};}
export {stateSig};
function headFor(page){return headNow().byPage[page]||[];}
function headOn(page){
  var h=headNow(),l=h.lead&&h.lead.page===page?[h.lead]:[];
  return l.concat(h.byPage[page]||[]);}
function headWhy(id){
  var x=headNow().suppressed.filter(function(s){return s.id===id;})[0];
  return x?x.why:null;}

/* ================================================================ today (WP-2) ====
   What the top of Training says: what to do now. Read from the head and today's plan; the
   page only draws it.
     state    setup (no assessment yet, and nothing to train: otherwise the day as it is,
              with the assessment as the line) | resume (a workout is open) | none (the program
              has no training days) | done (trained that day) | rest | light (a training
              day inside a lighter week) | train (a session planned, not done) | plan (a
              day still ahead) | past (a day gone with nothing logged)
     session  the day of the program it is ({day, name}), or the session done
     lead     headNow().lead when it is worth leading the day with (pri >= 60). A lighter
              week already running is the card's own status (light), not a lead.
     line     the one prompt drawn inside the card, today only: the assessment when not
              set up, else the lead, else what the
              coach says about today's session (a fresher day), else what Training's own
              signals say (a missed day), else a word on tomorrow
     other    the next of those, drawn as its own card below the day: at most one
     house    the one housekeeping signal the head keeps for the day (backup, weigh-in),
              drawn at the foot of the page
     next     the next session, on a day done or a rest day ({date, name})
     light    the lighter week running ({until, planned}); travel ({until}) likewise
     food     the day's targets the plan sets ({kcal, p}) and what is left of them after
              what is logged that day ({kLeft, pLeft}, never below 0; pLeft null with no
              protein target); null with no calorie target. Today, also the day's fuel
              (js/engine/dayfuel.js, WP-5): notes, the lead note (note) and its sentence
              (line, fuelLine), and usual (the minute the person usually starts, or
              null). The one wording Food, the Today card, the finish page and the coach
              say. It changes no target: the same kcal and p on every day
   Never more than two prompt cards on the page: other and house. */
var LEAD=60;
function nextSession(sp,iso){
  for(var i=1;i<=14;i++){var d=addDaysISO(iso,i),p=planOn(sp,d);
    if(p&&p.day&&!p.rest&&(p.kind==="plan"||p.kind==="today"))return {date:d,name:p.name,day:p.day};}
  return null;}
/* Tomorrow, from today: the fresher day the coach would train instead, or, in a rotation
   changed by hand today, what tomorrow follows on with. */
function aheadOf(sp,iso){
  var tm=addDaysISO(iso,1),p1=planOn(sp,tm),s=swapAdvice(sp,tm,p1);
  if(s)return {kind:"swap",id:"ahead"+iso,swap:s,date:tm,ahead:true};
  var p0=planOn(sp,iso);
  if(sp.schedule!=="week"&&S.daySwap&&S.daySwap[iso]&&p0.swapped&&p0.day&&p1&&p1.day&&!p1.rest)
    return {kind:"note",id:"ahead"+iso,from:p0.day.name,to:p1.day.name,date:tm};
  return null;}
function foodOn(iso,g){
  if(!(num(g.kcal)>0)||!usesFood())return null;
  var r=(S.days||{})[iso]||{},items=[];
  Object.keys(r.meals||{}).forEach(function(k){items=items.concat((r.meals[k]&&r.meals[k].items)||[]);});
  var e=sumNutrition(items),p=num(g.p)||null,l=leftOf(g,e);
  return {kcal:num(g.kcal),p:p,kLeft:l.kcal,pLeft:l.p,eaten:e,water:num(r.water),notes:[],note:null,line:null,usual:null};}
/* The day's fuel on the food of today (WP-5): what dayFuel says for the day as todayPlan
   reads it. The behind note is Food's body needs as the head keeps it (needs-today). */
var FUELPLAN={train:"train",light:"train",done:"done",rest:"rest"};
function fuelOn(f,state){
  if(!f)return f;
  var ns=headOn("food").filter(function(s){return s.id==="needs-today";})[0];
  /* Food only: no word about training days, before, after or rest. */
  var tr=usesTrain();
  var d=dayFuel(new Date(),{plan:tr&&FUELPLAN[state]||"other",sessions:tr?S.sessions||[]:[],goals:S.goals||{},eaten:f.eaten,water:f.water,days:S.days||{},
    needs:ns?ns.src:null});
  /* Hidden for today by the person (owner, 24 Nov: a way to skip it): the timed note
     (before, after, rest) goes; what is behind for the hour stays. Back tomorrow. */
  if(S.fuelHide===today())d.notes=d.notes.filter(function(n){return n.kind==="behind";});
  f.notes=d.notes;f.note=d.notes[0]||null;f.line=f.note?fuelLine(f.note):null;f.usual=d.usual;f.usualN=d.usualN;
  return f;}
/* A note's sentence, in the language of the app. Figures go in as they are; a page puts
   them in .num. */
function fuelLine(n){
  if(!n)return "";
  var s=t(n.key),v=n.vars||{};
  Object.keys(v).forEach(function(k){s=s.split("{"+k+"}").join(k==="k"?fmtN(v[k]):String(v[k]));});
  return s;}
function todayPlan(iso){
  var now=today();iso=iso||now;
  var isNow=iso===now,sp=split(),g=S.goals||{};
  var r={date:iso,state:null,session:null,plan:null,lead:null,line:null,other:null,house:null,next:null,light:null,travel:null,
    food:foodOn(iso,g)};
  /* Not set up: the assessment is the card only when there is nothing else to do today (no
     workout open, no program with training days); otherwise the day is drawn as it is and
     the assessment is the card's line. */
  var setup=!S||!S.onboarded;
  if(setup&&!S.active&&!(sp&&(sp.days||[]).some(function(d){return d.ex&&d.ex.length;}))){r.state="setup";return r;}
  /* Simple mode (S.prefs.simple) draws none of what the head says on Training (its lead,
     its status lines, its other cards: js/ui/views/train.js): it is not worked out, which
     is most of the first screen's work (road map step 3, 25 Nov). */
  var quiet=!!(S.prefs&&S.prefs.simple),h=quiet?NONE:headNow(),train=quiet?[]:headOn("train");
  r.house=(quiet||usesTrain()?train:headOn(homeTab())).filter(function(s){return s.source==="housekeeping";})[0]||null;
  var p=sp?planOn(sp,iso):{kind:"none"};r.plan=p;
  if(isNow&&S.active)r.state="resume";
  else if(p.kind==="none")r.state="none";
  else if(p.kind==="done")r.state="done";
  else if(p.kind==="past")r.state="past";
  else if(p.rest)r.state="rest";
  else r.state=!isNow?"plan":inDeload()?"light":"train";
  if(r.state==="resume")r.session={name:S.active.dayName,day:null};
  else if(p.kind==="done")r.session={name:p.name,day:p.day||null,done:p.session};
  else if(p.day&&!p.rest)r.session={name:p.name,day:p.day};
  if(sp&&(r.state==="done"||r.state==="rest"))r.next=nextSession(sp,iso);
  var on=h.queue.filter(function(s){return s.id==="deload-on";})[0];
  if(on)r.light={until:on.src.until,planned:!!on.src.planned};
  var tv=S.travel;if(tv&&tv.until&&now<=tv.until&&(!tv.from||now>=tv.from))r.travel={until:tv.until};
  /* The day's fuel note is advice: Simple mode says what is left, not what to eat when. */
  if(isNow&&!quiet)fuelOn(r.food,r.state);
  var l=h.lead;r.lead=l&&l.pri>=LEAD&&l.id!=="deload-on"?l:null;
  /* What may be said, in order; the first is the card's line, the next its one other card. */
  var says=[];
  /* Not set up leads the day (a new profile has no history for anything else to stand on)
     unless it was set aside with its Not now, for a week (S.setupLater); Coach keeps it. */
  if(isNow&&setup&&!(S.setupLater&&now<S.setupLater))says.push({kind:"setup",id:"setup"});
  if(isNow&&r.lead)says.push({kind:"lead",id:r.lead.id,sig:r.lead});
  var sw=sp&&(r.state==="train"||r.state==="light"||r.state==="plan")?swapAdvice(sp,iso,p):null;
  if(sw)says.push({kind:"swap",id:"reco"+iso,swap:sw,date:iso});
  if(isNow)train.forEach(function(s){
    if(s===r.lead||s.source==="housekeeping"||s.id==="deload-on")return;
    says.push({kind:"sig",id:s.id,sig:s});});
  if(isNow&&sp){var a=aheadOf(sp,iso);if(a)says.push(a);}
  if(isNow&&r.state!=="setup"){r.line=says[0]||null;r.other=says[1]||null;}
  else r.other=says[0]||null;
  return r;}

export {COACH, CHECKIN, decide, fuelLine, headFor, headFresh, headNow, headOn, headWhy, isLighter, MONTHLY, pickLead, PLAN, planMapping, rank, ruleCalories,
  ruleDeficit, ruleHousekeeping, ruleLighter, ruleMissed, ruleRecovery, ruleSaidOnce, todayPlan};
