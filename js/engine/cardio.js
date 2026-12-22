/* Bunyan — cardio, as part of the plan (3.74)
   Owner, 22 Dec: "make sure that creating a workout plan might include cardio, and calculate
   cardio to the effort, volume, intensity, and recovery … along with the nutrition plan …
   all on the same page". One place says how much cardio there is, how much there should be
   this week, and puts it in the program; every page reads it from here.

   Volume and intensity, the textbook's (js/knowledge/cardio.js GUIDELINES): 150 minutes of
   moderate work a week or 75 vigorous, or a mix of the two, so a vigorous minute counts for
   two; 250 for losing weight. Vigorous is an effort of 7 or more out of 10. What asks less
   than 3 METs (stretching, yoga, pilates' lighter forms) is not cardio and is not counted.

   Progression, the book's too: about 15 minutes three times a week to start, and never more
   than a tenth more a week. So this week's aim (step) comes from what the last four weeks
   held, not from the guideline at once.

   In the program: cardio on its own days (one "Cardio" day on rest weekdays), or after the
   lifting, in the time the session has left. Always easy (an effort of 4: talking is
   comfortable): easy work is what the book uses between hard sessions, and it holds no
   muscle back (js/coach/recovery.js). Strength and power suffer, if at all, when hard
   cardio shares a session with them (Schumann et al. 2022, Sports Med, 43 studies: no harm
   to size or maximal strength; explosive strength may give a little in the same session).

   Food: the calorie target is not moved by cardio. The activity factor already counts
   training, and what the body really uses is measured from the log (js/engine/energy.js);
   carbs are checked against the minutes done (js/engine/plancheck.js). */
import {actInfo, isActivity} from "../data/activities.js";
import {goalsOf} from "../data/goals.js";
import {S, split} from "../state.js";
import {num, today, uid} from "../util.js";
import {addDays, weekOrder, weekStartOf} from "./schedule.js";
import {perWeek} from "./volume.js";

var START=45,EASY=4,HARD=7,MIN_BOUT=10,MAX_BOUT=60;
function r5(x){return Math.round(x/5)*5;}
/* Minutes as the guideline counts them. */
function eqMin(name,min,rpe){
  var a=actInfo(name);if(!a||a.met<3)return 0;
  return num(min)*(num(rpe)>=HARD?2:1);}
/* What was logged between two dates, both included. raw: minutes as done, sport and all. */
function logged(from,to){
  var o={eq:0,raw:0,n:0};
  (S.sessions||[]).forEach(function(s){if(s.date<from||s.date>to)return;var k=0;
    (s.entries||[]).forEach(function(e){if(!isActivity(e.name))return;(e.sets||[]).forEach(function(x){var q=eqMin(e.name,x.min,x.rpe);o.eq+=q;if(q){o.raw+=num(x.min);k=1;}});});
    o.n+=k;});
  o.eq=Math.round(o.eq);o.raw=Math.round(o.raw);return o;}
/* The four full weeks before this one, from the first with any cardio in it: minutes a
   week, as counted and as done. */
function lately(){
  var ws=weekStartOf(today()),w=[];
  for(var i=1;i<=4;i++)w.push(logged(addDays(ws,-7*i),addDays(ws,-7*i+6)));
  while(w.length&&!w[w.length-1].eq)w.pop();
  if(!w.length)return {eq:0,raw:0};
  var sum=function(k){return Math.round(w.reduce(function(a,x){return a+x[k];},0)/w.length);};
  return {eq:sum("eq"),raw:sum("raw")};}
/* What the program holds in a week. */
function planned(sp){
  var o={eq:0,raw:0,n:0};
  (sp&&sp.days||[]).forEach(function(d){var k=perWeek(sp,d),any=0;
    (d.ex||[]).forEach(function(e){if(!isActivity(e.name))return;var m=num(e.min)||30;o.eq+=eqMin(e.name,m,e.rpe)*k;if(eqMin(e.name,m,e.rpe)){o.raw+=m*k;any=1;}});
    o.n+=any*k;});
  o.eq=Math.round(o.eq);o.raw=Math.round(o.raw);return o;}
function goalMin(p){return goalsOf(p||S.profile)[0]==="lose"?250:150;}
/* This week's aim: a tenth over what the last weeks held, from the book's start. */
function stepMin(p){
  var a=lately().eq;return Math.min(goalMin(p),Math.max(START,r5(Math.floor(a*1.1/5)*5)));}
/* The week, in one answer: done and planned (counted minutes), the aim now, the goal. */
function cardioWeek(){
  var ws=weekStartOf(today()),d=logged(ws,today()),sp=null;try{sp=split();}catch(e){}
  return {done:d.eq,raw:d.raw,n:d.n,plan:planned(sp).eq,step:stepMin(),goal:goalMin(),lately:lately()};}

/* ---- in the program --------------------------------------------------------------- */
function lifts(d){return (d.ex||[]).some(function(e){return !isActivity(e.name);});}
/* The rest weekdays cardio goes on: spread out, up to three, or as many as keep a session
   from being longer than an hour. */
function restDays(sp,want,top){
  var used={};sp.days.forEach(function(d){if(d.cardio||!(d.ex||[]).length)return;(d.wd||[]).forEach(function(w){used[w]=1;});});
  var free=weekOrder().filter(function(w){return !used[w];}),n=Math.min(free.length,Math.max(want<30?1:want<40?2:3,Math.ceil(want/(top||MAX_BOUT))));
  var out=[];for(var i=0;i<n;i++)out.push(free[Math.floor((i+.5)*free.length/n)]);
  return out;}
/* Taken out: what this file put in, and nothing the goal or the person did. */
function strip(sp){
  sp.days=sp.days.filter(function(d){return !d.cardio;});
  sp.days.forEach(function(d){d.ex=(d.ex||[]).filter(function(e){return !e.cardio;});});}
/* c: {mode "days" | "after" | "none", name, min (a week)}. o: {mins(day), budget} for the
   room after lifting. Changes sp; returns what went in: {n, per[], raw, short}. */
function place(sp,c,o){
  strip(sp);
  var out={n:0,per:[],raw:0,short:false};
  if(!c||c.mode==="none"||!sp.days.some(lifts))return out;
  /* What the goal's own finishers hold already counts towards it. */
  var want=Math.max(0,r5(num(c.min)-planned(sp).eq)),name=actInfo(c.name)?c.name:"Walking";
  /* Asked for days of its own: one goes in even when the goal's finishers cover the week's
     aim, or the answer would do nothing (3.88). */
  if(want<MIN_BOUT){if(c.mode!=="days")return out;want=MIN_BOUT;}
  var make=function(m){return {id:uid(),name:name,muscle:"Cardio",sets:1,lo:0,hi:0,rest:0,min:m,rpe:EASY,cardio:1};};
  if(c.mode==="days"&&sp.schedule==="week"){
    /* No longer than the session they gave (3.88). */
    var top=Math.max(MIN_BOUT,Math.min(MAX_BOUT,num(o&&o.top)||MAX_BOUT)),wd=restDays(sp,want,top);if(!wd.length){out.short=true;return out;}
    var m=Math.max(MIN_BOUT,Math.min(top,r5(want/wd.length)));
    sp.days.push({id:uid(),name:"Cardio",wd:wd,ex:[make(m)],cardio:1});
    out.n=wd.length;out.per=[m];out.raw=m*wd.length;out.wd=wd;return out;}
  var ds=sp.days.filter(lifts),times=0;
  ds.forEach(function(d){times+=perWeek(sp,d);});
  ds.forEach(function(d){
    var room=Math.floor((o.budget-o.mins(d))/5)*5,m=Math.min(room,r5(want/(times||1)));
    if(m<MIN_BOUT){out.short=true;return;}
    if(m<want/(times||1)-5)out.short=true;
    d.ex.push(make(m));out.n+=perWeek(sp,d);out.per.push(m);out.raw+=m*perWeek(sp,d);});
  out.n=Math.round(out.n);out.raw=Math.round(out.raw);
  return out;}

export {cardioWeek, logged, eqMin, goalMin, lately, place, planned, stepMin, strip as stripCardio};
