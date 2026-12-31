/* Bunyan — a missed day, for this profile
   js/coach/missed.js decides where a missed day's work can go; this hands it this week
   (with a day either side, for the neighbours): what was trained on each date, what is
   planned on each date still ahead (a day moved by hand included, and any lifts already
   carried onto it), how long each takes, and the session length. Only a program on
   weekdays loses a day by missing it, so a rotating one gets nothing.

   Nothing changes by itself: Training's card offers it (handlers/train.js), with Undo.
   S.dayAdd {date: [lift]} holds lifts carried onto a date; startDay adds them to that
   date's workout. S.missedDone {date: 1} marks a missed day dealt with (moved, folded or
   let go), so it is offered once. */
import {rebalanceWeek} from "../coach/missed.js";
import {isCompound, muscleOf, secondaryOf} from "../data/exercises.js";
import {loadOf as sportLoad} from "../coach/recovery.js";
import {actGentle, actWorks, isActivity} from "../data/activities.js";
import {programSince, S, split} from "../state.js";
import {num, today} from "../util.js";
import {addDaysISO, planOn} from "./dayplan.js";
import {dayLift} from "./blocks.js";
import {liftMins} from "../coach/landmarks.js";
import {doseFor} from "./plan.js";
import {pinnedOn, weekDates} from "./schedule.js";

var INFO={muscle:muscleOf,secondary:secondaryOf,activity:isActivity,compound:isCompound};

function loadOf(ex){
  var m={};
  (ex||[]).forEach(function(e){
    if(!e||isActivity(e.name))return;
    /* A logged entry's working sets, or a planned one's set count. */
    var s=Array.isArray(e.sets)?e.sets.filter(function(x){return x&&!x.wu;}).length:Math.max(1,num(e.sets)||3),mu=muscleOf(e.name);
    if(!s)return;
    m[mu]=(m[mu]||0)+s;
    (secondaryOf(e.name)||[]).forEach(function(x){if(x!==mu)m[x]=(m[x]||0)+s/2;});});
  return m;}

/* What a match or a hard run left in the legs that day, in hard sets, as recovery counts it
   (coach/recovery.js): a workout is not moved next to it as if the day had been a rest. */
function withSport(l,iso){
  var ex=[];(S.sessions||[]).forEach(function(s){if(s.date===iso)(s.entries||[]).forEach(function(e){if(isActivity(e.name))ex.push(e);});});
  if(!ex.length)return l;
  var a=sportLoad({entries:ex},{activity:isActivity,works:actWorks,gentle:actGentle,muscle:muscleOf,secondary:secondaryOf});
  Object.keys(a).forEach(function(m){l[m]=(l[m]||0)+a[m];});return l;}

/* A day gone by with a run or a match on it and the workout the plan had there not logged
   (3.78): that workout. The sport counts for all it is (recovery, the week's cardio), but
   it is not the planned workout done. */
function owed(sp,iso){
  if(!sp||sp.schedule!=="week"||iso>=today()||iso<programSince())return null;
  var d=pinnedOn(sp,iso),ss=(S.sessions||[]).filter(function(x){return x.date===iso;});
  if(!d||d.cardio||!d.ex.length||!d.ex.some(function(e){return !isActivity(e.name);})||!ss.length)return null;
  return ss.some(function(x){return (x.entries||[]).some(function(e){return !isActivity(e.name);});})?null:d;}

/* The lifts carried onto a date for a day of the program. */
function addsOn(iso,dayId){return ((S.dayAdd||{})[iso]||[]).filter(function(a){return !dayId||!a.dayId||a.dayId===dayId;});}

function missedNow(){
  var sp=split(),now=today(),p=S.profile||{};
  if(!sp||sp.schedule!=="week")return null;
  var wk=weekDates(now),dates=[addDaysISO(wk[0],-1)].concat(wk,[addDaysISO(wk[6],1)]);
  var byId={};sp.days.forEach(function(d){byId[d.id]=d;});
  /* A workout done on another day of this week is done, not missed (31 Dec): Tuesday's, moved to Wednesday and trained. */
  var elsewhere={};(S.sessions||[]).forEach(function(s){if(s.dayId&&dates.indexOf(s.date)>=0){var pd=pinnedOn(sp,s.date);if(!pd||pd.id!==s.dayId)elsewhere[s.dayId]=1;}});
  var days=dates.map(function(iso){
    var ss=(S.sessions||[]).filter(function(s){return s.date===iso&&(s.entries||[]).some(function(e){return !isActivity(e.name);});});
    if(ss.length){var ex=[];ss.forEach(function(s){ex=ex.concat(s.entries||[]);});
      return {date:iso,dayId:ss[0].dayId||"done",name:ss[0].dayName||"",ex:ex,done:true,load:withSport(loadOf(ex),iso),mins:0};}
    var d=null,sw=(S.daySwap||{})[iso];
    /* Taken off by hand: a rest they chose, neither missed nor a free day to fill. */
    if(sw==="rest")return {date:iso,dayId:null,name:"",ex:[],done:true,load:withSport({},iso),mins:0};
    if(iso<now&&sw&&byId[sw])d=byId[sw];
    else if(iso<now)d=iso>=programSince()?pinnedOn(sp,iso):null;
    else{var pl=planOn(sp,iso);d=pl.rest?null:pl.day;}
    /* An easy walk not taken is let go: it leaves nothing to make up (3.74). */
    if(d&&(d.cardio||elsewhere[d.id])&&iso<now)d=null;
    if(!d||!d.ex.length)return {date:iso,dayId:null,name:"",ex:[],done:false,load:withSport({},iso),mins:0};
    var all=d.ex.concat(iso>=now?addsOn(iso,d.id):[]);
    return {date:iso,dayId:d.id,name:d.name,ex:d.ex,done:false,load:withSport(loadOf(all),iso),mins:dayLift({ex:all})};});
  return rebalanceWeek({today:now,days:days,handled:S.missedDone||{},budget:liftMins(p),
    addMin:function(n,sets){var e=doseFor(n,p);return sets*((e.rest||90)+35)/60;},info:INFO});}

export {owed, addsOn, missedNow};
