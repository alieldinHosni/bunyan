/* Bunyan — the weekly check-in, for this profile
   js/coach/checkin.js reads a week and says what to change; this hands it the log, the
   targets, the program's weekly sets and the range for the person's experience, and
   says whether the check-in is still open this week (not yet marked done, and with
   something logged last week to read). Nothing changes by itself: each change waits
   for a tap (Coach, the chat), with Undo. */
import {checkin} from "../coach/checkin.js";
import {rangeFor, statusOf} from "../coach/landmarks.js";
import {goalOf, kidneys, noCut, trainOf} from "../data/goals.js";
import {muscleOf, secondaryOf} from "../data/exercises.js";
import {isActivity} from "../data/activities.js";
import {S, split} from "../state.js";
import {num, today} from "../util.js";
import {inDeload, leastKcal, tdee, who} from "./formulas.js";
import {addDays, weekStartOf} from "./schedule.js";
import {cannotTrain, JUDGED, weeklySets} from "./volume.js";
import {smallOnPurpose} from "./conditions.js";
import {canBalance} from "./plancheck.js";
import {programFacts} from "./coachinfo.js";
import {usesFood, usesTrain} from "./feat.js";

var INFO={muscle:muscleOf,secondary:secondaryOf,activity:isActivity};

/* The effort the program plans: 10 less its working sets' reps in reserve, on average.
   From the program, not the goal, so a week whose days serve different goals (js/data/
   goals.js dayGoals) and a hand-edited program are read as they are; the goal's own
   effort when the program says none. */
function plannedRpe(sp,p){
  var n=0,sum=0;
  ((sp&&sp.days)||[]).forEach(function(d){(d.ex||[]).forEach(function(e){
    if(e&&e.rir!=null&&!isActivity(e.name)){sum+=num(e.rir);n++;}});});
  return n?Math.round((10-sum/n)*10)/10:10-num(trainOf(p.goal).rir&&trainOf(p.goal).rir[1]);}

/* How many workouts the program plans in a week. */
function plannedWeek(sp){
  if(!sp)return num((S.profile||{}).days);
  var train=sp.days.filter(function(d){return d.ex.length;});
  if(sp.schedule==="week"){var n=0;train.forEach(function(d){n+=(d.wd||[]).length;});return n;}
  return num((S.profile||{}).days)||train.length;}

function checkinNow(){
  var p=S.profile||{},g=S.goals||{},sp=split(),ws=weekStartOf(today()),tr=trainOf(p.goal);
  var maint=tdee(),kcal=num(g.kcal);
  return onlyUsed(checkin({today:today(),weekStart:ws,sessions:S.sessions||[],days:S.days||{},body:S.body||[],
    planned:plannedWeek(sp),kcal:kcal,protein:kidneys(p)?0:num(g.p),steps:num(g.steps),gap:maint>0&&kcal>0?kcal-maint:null,floor:leastKcal(),hold:noCut(who()),
    rpeTarget:plannedRpe(sp,p),range:rangeFor(statusOf(p),goalOf(p.goal).train),mains:programFacts().mains,paceAt:p.paceAt||null,
    plannedSets:sp?weeklySets(sp):null,judged:JUDGED,deloadOn:inDeload(),info:INFO}));}
/* Only the side of the app in use is read (js/engine/feat.js): with food off, no eating and
   no calorie step; with training off, no workouts, effort, soreness or lifts. */
var FOODCH={kcal:1,eat:1,protein:1},TRAINCH={days:1,deload:1,balance:1};
function onlyUsed(c){
  if(!usesFood()){c.food=null;if(c.weight)c.weight.pace=null;}
  if(!usesTrain()){c.done=0;c.donePrev=0;c.planned=0;c.rpe=null;c.sore=null;c.lifts=null;}
  c.changes=c.changes.filter(function(x){return (usesFood()||!FOODCH[x.kind])&&(usesTrain()||!TRAINCH[x.kind]);});
  return c;}

/* Open: a new week, not marked done, and last week has something to read. The changes
   already made this week are left out. */
function checkinOpen(){
  var ws=weekStartOf(today());
  if(S.ckDone===ws)return null;
  var c=checkinNow();
  /* Legs they cannot use are not short of sets. */
  c.changes=c.changes.map(function(x){return x.kind==="balance"?Object.assign({},x,{low:x.low.filter(function(m){return !cannotTrain(m);})}):x;}).filter(function(x){return x.kind!=="balance"||x.low.length||x.high.length;});
  /* Kept light on purpose (js/engine/stress.js): no "under your range". */
  /* Nor when the sessions are full: Balance the volume would move nothing, and the coach
     asks for days or time instead (plancheck.js vol-fit, 3.77). */
  if(smallOnPurpose(S.profile)||split()&&!canBalance(split(),S.profile))c.changes=c.changes.map(function(x){return x.kind==="balance"?Object.assign({},x,{low:[]}):x;})
    .filter(function(x){return x.kind!=="balance"||x.high.length;});
  /* Fewer workouts than planned: worth a check-in even with nothing else logged, to ask
     what got in the way (js/knowledge/adherence.js BARRIERS). The answer is kept by week
     and read again next week (BARRIER_RULES.coachRole: check in often, barriers change). */
  /* Nothing was missed before there was a plan to miss (3.92). */
  var since=(S.profile||{}).assessedAt;
  /* Nor in a week this program was not yet there for the whole of. */
  var ps=S.progSince&&S.progSince.id===S.activeProgram?S.progSince.date:"";
  c.missed=!!(c.planned&&c.done<c.planned)&&(!since||since<=c.from&&(!ps||ps<=c.from));
  var why=S.ckWhy||{},pw=addDays(ws,-7);
  c.barrier=why[ws]||null;c.prevBarrier=why[pw]||null;
  /* The squat check again after four weeks (assessments.js overhead_squat: repeat it
     periodically to track progress). */
  var fa=(S.profile||{}).faultsAt;
  c.recheck=!!(usesTrain()&&fa&&((S.profile||{}).faults||[]).length&&(Date.parse(today())-Date.parse(fa))/864e5>=28);
  if(!c.done&&!c.food&&!c.weight&&!c.sore&&!c.missed)return null;
  var did=S.ckDid&&S.ckDid.w===ws?S.ckDid.k||[]:[];
  c.changes=c.changes.filter(function(x){return did.indexOf(x.kind)<0;});
  c.week=ws;
  return c;}

export {checkinNow, checkinOpen, plannedWeek};
