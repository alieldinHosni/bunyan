/* Bunyan — what a program covers (3.69; owner, 23 Dec: "one brain control everything")
   The one answer to "does this program train my whole body?", for every page that asks:
   My program, the builder, a template's preview, the Coach's plan check and the workout
   generator. The sets are counted and judged by engine/volume.js, against the range for
   the person's experience and goal, exactly as the Coach's finding is; this file only
   turns that into a state a page can show, and into the gaps a new day should fill.

   state: none   nothing in it yet
          free   the goal has no weekly target per muscle (strength, endurance…): what it
                 trains is shown, nothing is judged
          ok     no judged muscle is short
          part   some are short and there are days still empty (open: how many)
          fix    some are short and the sessions have room: Balance it works
          full   some are short and the time given is used up
          light  short on purpose, while stress is high or sleep is low */
import {isActivity} from "../data/activities.js";
import {muscleOf} from "../data/exercises.js";
import {goalOf} from "../data/goals.js";
import {JUDGED, RANGE, rangeFor, volumeCheck, weeklySets} from "./volume.js";
import {canBalance} from "./plancheck.js";
import {LEVELS} from "./plan.js";
import {lightOnPurpose} from "./conditions.js";
import {S} from "../state.js";

function levelNow(){var l=(S.profile||{}).level;return LEVELS[l]?l:"some";}
function coverage(sp){
  var p=S.profile||{},train=goalOf(p.goal).train,range=rangeFor(levelNow(),train);
  var list=volumeCheck(sp,levelNow(),train),low=list.filter(function(x){return x.status==="low";}).map(function(x){return x.m;});
  /* A day on a weekday with nothing in it yet is a program half made: what is short is
     what those days are for, not what does not fit. */
  var open=sp.schedule==="week"?(sp.days||[]).filter(function(d){return !(d.ex||[]).length&&(d.wd||[]).length;}).length:0;
  var any=(sp.days||[]).some(function(d){return (d.ex||[]).some(function(e){return !isActivity(e.name);});});
  var state=!any?"none":!range?"free":!low.length?"ok":open?"part":lightOnPurpose(p)?"light":canBalance(sp,p)?"fix":"full";
  return {state:state,list:list,low:low,range:range,open:open};}

/* The muscles a day should add: the program without that day (or, keep, with what it
   already has), the shortest of its range
   first. A goal with no weekly target has no floor, so the least trained come first,
   measured against the level's own range. By weekday, a muscle trained the day before or
   after waits behind one that is not: it would still be recovering. */
function gaps(sp,dayId,keep){
  var rest=Object.assign({},sp,{days:(sp.days||[]).map(function(d){return d.id===dayId&&!keep?Object.assign({},d,{ex:[]}):d;})});
  var w=weeklySets(rest),lo=(rangeFor(levelNow(),goalOf((S.profile||{}).goal).train)||RANGE[levelNow()])[0];
  var me=(sp.days||[]).filter(function(d){return d.id===dayId;})[0],near={};
  if(sp.schedule==="week"&&me)(me.wd||[]).forEach(function(n){
    [n%7+1,(n+5)%7+1].forEach(function(k){sp.days.forEach(function(d){if(d!==me&&(d.wd||[]).indexOf(k)>=0)
      (d.ex||[]).forEach(function(e){if(!isActivity(e.name))near[muscleOf(e.name)]=1;});});});});
  return JUDGED.map(function(m,i){return {m:m,need:Math.max(0,lo-(w[m]||0)),near:!!near[m],i:i};})
    .sort(function(a,b){return (a.near?1:0)-(b.near?1:0)||b.need-a.need||a.i-b.i;});}

/* The day an exercise belongs on: one that trains its main muscle already, the shortest
   of them; with none, the shortest training day. Never one that has it. */
function bestDayFor(sp,name,mins){
  var m=muscleOf(name),ds=(sp.days||[]).filter(function(d){return d.ex.length&&!d.ex.some(function(e){return e.name===name;});});
  var w=ds.filter(function(d){return d.ex.some(function(e){return muscleOf(e.name)===m;});});
  return (w.length?w:ds).slice().sort(function(a,b){return mins(a)-mins(b);})[0]||null;}

export {bestDayFor, coverage, gaps};
