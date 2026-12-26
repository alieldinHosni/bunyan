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
   than about a tenth more a week. So this week's aim comes from what the last four weeks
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
import {addDays, pinnedAllOn, weekOrder, weekStartOf} from "./schedule.js";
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
/* The four full weeks before this one.
   eq: the usual week, as counted: the most that two of the four held (26 Dec). The average
   of only the weeks with cardio in them made one long padel weekend the usual, and its aim
   175 minutes; an average of all four lags so far behind that a steady week never moved on.
   Held twice, a level is really there, and a missed week does not undo it.
   raw: minutes a week as done, on average, a week without any as zero (what food is checked
   against), counted from the first week anything at all was logged. */
function lately(){
  var ws=weekStartOf(today()),w=[],first=(S.sessions||[]).reduce(function(a,s){return s.date<a?s.date:a;},"9999");
  for(var i=1;i<=4;i++){var from=addDays(ws,-7*i),to=addDays(ws,-7*i+6);if(to>=first)w.push(logged(from,to));}
  if(!w.length)return {eq:0,raw:0};
  var top=w.map(function(x){return x.eq;}).sort(function(a,b){return b-a;});
  return {eq:top[1]||0,raw:Math.round(w.reduce(function(a,x){return a+x.raw;},0)/w.length)};}
/* What the program holds in a week. */
function planned(sp){
  var o={eq:0,raw:0,n:0};
  (sp&&sp.days||[]).forEach(function(d){var k=perWeek(sp,d),any=0;
    (d.ex||[]).forEach(function(e){if(!isActivity(e.name))return;var m=num(e.min)||30;o.eq+=eqMin(e.name,m,e.rpe)*k;if(eqMin(e.name,m,e.rpe)){o.raw+=m*k;any=1;}});
    o.n+=any*k;});
  o.eq=Math.round(o.eq);o.raw=Math.round(o.raw);return o;}
function goalMin(p){return goalsOf(p||S.profile)[0]==="lose"?250:150;}
/* What this week could hold: a tenth over the usual week, from the book's start, to the
   nearest 5 minutes. (Rounded down, 45 a week led to 45 a week for ever.) */
function stepMin(p){return Math.min(goalMin(p),Math.max(START,r5(lately().eq*1.1)));}
/* The week, in one answer, for every page: done, planned and the aim (counted minutes), what
   it could hold, the goal. The aim is what the plan holds, or what the person is ready for
   where that is more, unless they set the minutes themselves. */
function cardioWeek(){
  var ws=weekStartOf(today()),d=logged(ws,today()),sp=null;try{sp=split();}catch(e){}
  var c=(S.profile||{}).cardio,own=!!(c&&c.mode&&c.mode!=="none"&&num(c.min)),plan=planned(sp).eq,step=stepMin();
  return {done:d.eq,raw:d.raw,n:d.n,plan:plan,step:step,aim:own&&plan?plan:Math.max(step,plan),own:own,goal:goalMin(),lately:lately()};}

/* What was logged on a day that stands in for the cardio planned on it: enough minutes,
   whatever they were (a match, a ride), as counted. */
function didCardio(iso,day){
  var want=(day.ex||[]).reduce(function(a,e){return a+eqMin(e.name,num(e.min)||30,e.rpe);},0);
  return want>0&&logged(iso,iso).eq>=want?(S.sessions||[]).filter(function(s){return s.date===iso&&(s.entries||[]).some(function(e){return isActivity(e.name);});})[0]:null;}
/* Cardio still to come this week that is no longer needed (owner, 26 Dec: "maybe I don't log
   the cardio but I played padel or football … would that be automatically understood?"): what
   was done has reached the plan's minutes, counting what other days this week still hold.
   {done, plan, by: [names]}, or null. */
function coveredOn(sp,iso){
  var now=today(),ws=weekStartOf(now);if(!sp||sp.schedule!=="week"||iso<now||iso>addDays(ws,6))return null;
  var d=logged(ws,now),pl=planned(sp).eq,need=pl-d.eq;if(!pl||!d.eq)return null;
  for(var x=now;x<=iso;x=addDays(x,1)){
    var here=pinnedAllOn(sp,x).filter(function(k){return !(S.sessions||[]).some(function(s){return s.date===x&&s.dayId===k.id;});});
    here.forEach(function(k){if(x===iso&&k.cardio)return;
      (k.ex||[]).forEach(function(e){if(isActivity(e.name))need-=eqMin(e.name,num(e.min)||30,e.rpe);});});}
  if(need>=5)return null;
  var by=[];(S.sessions||[]).forEach(function(s){if(s.date<ws||s.date>now)return;(s.entries||[]).forEach(function(e){
    if(isActivity(e.name)&&(e.sets||[]).some(function(q){return eqMin(e.name,q.min,q.rpe)>0;})&&by.indexOf(e.name)<0)by.push(e.name);});});
  return {done:d.eq,plan:pl,by:by};}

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

export {cardioWeek, coveredOn, didCardio, logged, eqMin, goalMin, lately, place, planned, stepMin, strip as stripCardio};
