/* Bunyan — training blocks, for this profile
   js/coach/block.js decides what a block is and how answers move sets; this hands it
   the program, the log and the soreness asked on the recovery sheet, and keeps where
   the current block started (S.block.start).

   When blocks apply: on unless turned off in Settings (S.prefs.noblocks, an "off" flag
   like the warm-up's, so everyone gets them without a migration), and not for a
   program that brings its own weeks (an imported plan with exercises kept for weeks
   1–4 or from week 9 is already periodised; a second scheme on top would fight it).

   Where a block starts: the first workout started with blocks on begins block 1 on the
   first day of that week. After that the blocks roll on by themselves, four weeks at a
   time. Ending a lighter week early starts the next block that day; an unplanned
   lighter week (started from the card) starts the next block the day after it ends. */
import {blockAt, LIGHT_RIR, planVolume, setShift, shiftDay} from "../coach/block.js";
import {liftMins, warmMins} from "../coach/landmarks.js";
import {featOn} from "./feat.js";
import {estMinutes} from "./dayplan.js";
import {isActivity} from "../data/activities.js";
import {exRec, isCompound, movementOfEx, muscleOf, secondaryOf} from "../data/exercises.js";
import {doseKind, phaseDose, phaseOf} from "./phase.js";
import {fitDose, leastLeft, rulesFor} from "./conditions.js";
import {S, split} from "../state.js";
import {today} from "../util.js";
import {addDays, weekStartOf} from "./schedule.js";

var INFO={muscle:muscleOf,secondary:secondaryOf,activity:isActivity};

/* A program with its own weeks: any exercise kept for only some of them. */
function ownWeeks(sp){
  return !!(sp&&(sp.days||[]).some(function(d){return (d.ex||[]).some(function(e){return !!e.wk;});}));}
function blocksOn(){return featOn("blocks")&&!ownWeeks(split());}
/* Where a date falls in the blocks, or null: blocks off, none started yet, or the date
   is before the current one began (an unplanned lighter week runs then). */
function blockNow(date){
  if(!blocksOn()||!S.block||!S.block.start)return null;
  var b=blockAt(S.block.start,date||today()),least=leastLeft(S.profile);
  if(b&&b.rir<least)b=Object.assign({},b,{rir:least});
  return b;}
/* The planned lighter week, as inDeload() asks it. */
function plannedLight(date){var b=blockNow(date);return !!(b&&b.light);}
/* Called as a workout starts: begins block 1 if none has been — after an unplanned
   lighter week if one is running, so the block does not start inside it. */
var GAP_DAYS=28;
/* Where the block stands once a workout starts: the start ensureBlock would leave, or
   null with blocks off. */
function startNext(){
  if(!blocksOn())return null;
  /* Back after four weeks or more with no lifting (our threshold, not the book's): the
     blocks start again at phase 1, which the book puts first and between harder phases. */
  if(S.block&&S.block.start){
    var last=(S.sessions||[]).filter(function(s){return (s.entries||[]).some(function(e){return !isActivity(e.name)&&(e.sets||[]).length;});})
      .map(function(s){return s.date;}).sort().pop();
    if(last&&(Date.parse(today())-Date.parse(last))/864e5>=GAP_DAYS)return weekStartOf(today());
    return S.block.start;}
  var dl=S.deload;
  return dl&&dl.until&&today()<=dl.until?addDays(dl.until,1):weekStartOf(today());}
function ensureBlock(){var st=startNext();if(st&&!(S.block&&S.block.start===st))S.block={start:st};}
/* fn run as the next workout would see the block, nothing kept (a page showing what the
   workout will ask, before the first workout has begun the block). */
function asStarted(fn){var keep=S.block,st=startNext();
  if(st&&!(keep&&keep.start===st))S.block={start:st};
  try{return fn();}finally{S.block=keep;}}
/* An unplanned lighter week is running (started from the card or the coach). */
function offPlanLight(){var dl=S.deload;return !!(dl&&dl.until&&today()<=dl.until);}
/* The next block starts on a given day: after a lighter week ended early or taken
   off-schedule. */
function restartBlock(on){if(S.block||blocksOn())S.block={start:on||today()};}
function restartAfter(until){restartBlock(addDays(until,1));}

/* Sets per workout to add or take for each muscle, from this block's answers. */
function shiftNow(date){
  var b=blockNow(date);if(!b||b.light)return {shift:{},answers:0,why:{}};
  var pv=planVolume(split().days,INFO);
  return setShift(S.sessions,INFO,{start:S.block.start,today:date||today(),days:S.days,planned:pv.planned,freq:pv.freq});}

/* The phase asks for its sets and rests, but the session still has to fit the time the
   person said they have (3.69: a 45-minute day came to 65 in the heavy phase). The same
   budget the plan was built to (engine/plan.js: their minutes less the warm-up), or the
   day's own length if it was made longer on purpose. Over it, a set comes off the
   exercise with the most, the last of them first, so the day's main lift is the last to
   give one up, and never below two. */
function inTime(exs,raw){
  var m=+((S.profile||{}).mins)||0;if(!m)return exs;
  /* A superset rests once a round, after the pair. */
  var restOf=function(l,i){var n=l[i+1];return l[i].grp&&n&&n.grp===l[i].grp?10:+l[i].rest||75;};
  var secs=function(l){return l.reduce(function(a,e,i){return a+(isActivity(e.name)?0:(+e.sets||0)*(restOf(l,i)+35));},0);};
  var cap=Math.max(liftMins(S.profile)*60,secs(raw)),over=secs(exs)-cap;
  while(over>0){var at=-1;
    exs.forEach(function(e,i){if(isActivity(e.name)||e.timed||(+e.sets||0)<=2)return;if(at<0||e.sets>=exs[at].sets)at=i;});
    if(at<0)break;
    /* A round is a set of each: both halves give it up. */
    var gone=exs[at].grp?exs.filter(function(e){return e.grp===exs[at].grp&&e.sets>2;}):[exs[at]];
    gone.forEach(function(e){e.sets--;});over=secs(exs)-cap;}
  return exs;}

/* A day's exercises as today's block has them: sets moved by the answers, effort set
   by the week. Lighter-week sets are left to the caller, which already thins them
   (deloadSets). Activities and timed holds keep the plan's own prescription. */
function blockDay(exs,date){
  var b=blockNow(date);if(!b)return exs;
  /* The block's phase (engine/phase.js) first: its reps, sets and tempo, by the part of
     the workout each exercise is (core, a less stable one, a lift; a jump or a timed hold
     keeps its own); a health condition's range still wins, as it
     keeps to phases 1 and 2, whose ranges it overlaps. Then the answers move sets on top. */
  var ph=phaseOf(b.block,S.profile),R=rulesFor(S.profile),raw=exs;
  exs=exs.map(function(e){var c={};Object.keys(e).forEach(function(k){c[k]=e[k];});
    if(isActivity(c.name)||c.timed||/\b(jumps?|hops?|bounds?|plyo)\b|Hold|Plank|Stretch|SMR|Pelvic Floor/i.test(c.name))return c;
    var lo=c.lo,hi=c.hi,rest=c.rest;
    phaseDose(c,ph,isCompound(c.name),doseKind(c.name,movementOfEx(c.name)));
    /* Your own weight is not a load you can set: "1 to 5 push-ups, then three minutes" is no heavy phase. */
    if(ph&&ph.n>=4&&(exRec(c.name)||{}).e==="Bodyweight"){c.lo=lo;c.hi=hi;c.rest=rest;}if(R)fitDose(c,R);return c;});
  exs=inTime(exs,raw);
  var out=b.light?exs:shiftDay(exs,shiftNow(date).shift,INFO);
  out.forEach(function(e){if(!isActivity(e.name)&&!e.timed)e.rir=Math.max(b.light?LIGHT_RIR:b.rir,leastLeft(S.profile));});
  return out;}
/* How long a day of the program takes this week: the sets and rest its workout will ask
   for (blockDay), not the program's own numbers under them. Every page that says a
   day's minutes says these (3.69: the day read 30 minutes and its workout took 50). */
/* What a day takes, its warm-up in it, as the time they gave has it in (4.74: a day built for 30
   minutes read 20). A day of cardio alone has none. dayLift is the work alone. */
function dayMins(d){return timed(d,(d.ex||[]).some(function(e){return !isActivity(e.name);})?warmMins(S.profile||{}):0);}
function dayLift(d){return timed(d,0);}
function timed(d,warm){
  /* The block shapes the program being trained; another program, or a template, is its own numbers. */
  if(d.id&&!(split()&&split().days||[]).some(function(x){return x.id===d.id;}))return estMinutes(d,warm);
  return asStarted(function(){return estMinutes({ex:blockDay(d.ex||[])},warm);});}
/* The phase the current block runs, or null when blocks are off. */
function phaseNow(date){var b=blockNow(date);return b?phaseOf(b.block,S.profile):null;}

export {dayLift, dayMins, asStarted, blockDay, blockNow, phaseNow, blocksOn, ensureBlock, offPlanLight, ownWeeks, plannedLight, restartAfter, restartBlock, shiftNow, INFO as BLOCK_INFO};
