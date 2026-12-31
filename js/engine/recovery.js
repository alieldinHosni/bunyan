/* Bunyan — recovery, for this profile
   js/coach/recovery.js decides how ready each muscle is and whether a day of the
   program fits better than the one due; this hands it the log, the soreness logged on
   the recovery sheet and the library's answers, and says what the coach would offer for
   a date: the day due, the fresher one, and the muscles that make the difference.

   Nothing is changed by itself: the person decides (Training's card, the coach). A day
   already moved or kept by hand (S.daySwap) is the person's decision and is left alone. */
import {dayReady, loadOf, LOW, readiness, suggest, tiredOn} from "../coach/recovery.js";
import {EXDB, isCompound, muscleOf, secondaryOf} from "../data/exercises.js";
import {actGentle, actWorks, isActivity} from "../data/activities.js";
import {dataRev, S} from "../state.js";
import {addDaysISO, planOn} from "./dayplan.js";
import {today} from "../util.js";
import {weekStartOf} from "./schedule.js";

var JUMPY=/\b(jumps?|hops?|bounds?|plyo|depth jump|box jump)\b/i;
var INFO={muscle:muscleOf,secondary:secondaryOf,activity:isActivity,works:actWorks,gentle:actGentle,plyo:function(n){return JUMPY.test(n);},compound:isCompound};
/* A beginner gets the top of the book's 48–72 h after jumps. */
/* rule: judged by the rest rule alone (may this be trained?), rather than how far back
   the muscle is (the percentage shown): js/coach/recovery.js readiness. */
function opts(rule){return {novice:((S.profile||{}).level)==="new",rule:!!rule};}

/* Readiness on a date, from everything logged before it (and earlier that day). For a
   date ahead, the workouts planned between now and then count as done, as they will be:
   tomorrow is judged against today's workout, trained or not yet (owner, 2 Nov: change the
   next day from the day before, in a rotation as on weekdays). */
/* A planned exercise as if done: its sets, or an activity's minutes and effort. */
function asDone(e){
  if(isActivity(e.name))return [{w:0,r:0,min:+e.min||30,rpe:+e.rpe||6}];
  var n=Math.max(1,+e.sets||3),sets=[];for(var i=0;i<n;i++)sets.push({w:0,r:8});return sets;}
function plannedBetween(sp,from,to){
  var out=[];
  for(var d=from;d<to;d=addDaysISO(d,1)){
    if((S.sessions||[]).some(function(s){return s.date===d&&(s.entries||[]).length;}))continue;
    var p=planOn(sp,d);if(!p||p.rest||!p.day||!(p.day.ex||[]).length)continue;
    out.push({date:d,entries:p.day.ex.map(function(e){var sets=asDone(e);
      return {name:e.name,muscle:e.muscle,sets:sets};})});}
  return out;}
function readyOn(iso,sp,rule){
  var days=S.days||{},sore=Math.max(+((days[iso]||{}).sore)||0,+((days[addDaysISO(iso,-1)]||{}).sore)||0),now=today();
  var log=(S.sessions||[]).filter(function(s){return s.date<=iso;});
  if(sp&&iso>now)log=log.concat(plannedBetween(sp,now,iso));
  return readiness(log,iso,INFO,sore,opts(rule));}

/* p: dayplan.js planOn for that date. → {from, to, fromDay, toDay, tired} or null. */
function swapAdvice(sp,iso,p){
  if(!sp||!p||p.rest||!p.day||(p.kind!=="today"&&p.kind!=="plan"))return null;
  if(S.daySwap&&S.daySwap[iso])return null;
  var idx=-1;sp.days.forEach(function(d,i){if(d.id===p.day.id)idx=i;});
  if(idx<0)return null;
  var from=weekStartOf(iso),done={};(S.sessions||[]).forEach(function(x){if(x.dayId&&x.date>=from&&x.date<iso)done[x.dayId]=1;});
  var s=suggest(sp.days,idx,readyOn(iso,sp,true),INFO,done);
  if(!s)return null;
  s.fromDay=sp.days[idx];s.toDay=sp.days.filter(function(d){return d.id===s.to;})[0];
  return s;}

/* Owner, 2 Nov (today Full A, and the app let tomorrow be Full A too): "the app should
   scan the muscles in my split and find the next possible day from the load on each
   muscle and the rest it needs". Every day of the plan, judged for a date before it is
   picked, by the textbook's rule (at least one day of rest between sessions that stress
   the same muscles, acute-variables · frequency):
     ready   how ready that day's planned work is on the date (dayReady, 0..1)
     tired   the muscles still recovering that carry a real share of it
     next    the day after: the workout it would then hold, and whether this choice
             leaves that one too soon (on weekdays the day pinned there; in a rotation
             the day that follows this one)
     ok      ready, and the day after still ready
   best: the plan's own day when it is ok, else the readiest ok day nearest after it in
   the program's order, else "rest" — nothing fits, and resting is the right call.
   → {date, days:[{id, name, rest, ready, tired[], next, ok}], best} */
function virt(d,iso){return {date:iso,entries:(d.ex||[]).map(function(e){var sets=asDone(e);
  return {name:e.name,muscle:e.muscle,sets:sets};})};}
function dayOptions(sp,iso){
  if(!sp||!(sp.days||[]).length)return null;
  var now=today(),ready=readyOn(iso,sp,true),back=readyOn(iso,sp),cur=planOn(sp,iso),nx=addDaysISO(iso,1),len=sp.days.length;
  var days=S.days||{},sore=Math.max(+((days[iso]||{}).sore)||0,+((days[nx]||{}).sore)||0);
  var base=(S.sessions||[]).filter(function(s){return s.date<=iso;});
  if(iso>now)base=base.concat(plannedBetween(sp,now,iso));
  var out=sp.days.map(function(d,i){
    var o={id:d.id,name:d.name,rest:!(d.ex||[]).length,ready:1,tired:[],next:null,ok:true};
    if(o.rest)return o;
    o.ready=dayReady(d.ex,ready,INFO);o.tired=o.ready<LOW?tiredOn(d.ex,ready,INFO):[];
    /* The day after, if this one is trained. */
    var nd=null;
    if(sp.schedule==="week"){var np=planOn(sp,nx);nd=np&&!np.rest&&np.day&&(np.day.ex||[]).length?np.day:null;}
    else{var c=sp.days[(i+1)%len];nd=c&&(c.ex||[]).length&&len>1?c:null;}
    if(nd){var r2=readiness(base.concat([virt(d,iso)]),nx,INFO,sore,opts(true)),nr=dayReady(nd.ex,r2,INFO);
      o.next={date:nx,id:nd.id,name:nd.name,ready:nr,tired:nr<LOW?tiredOn(nd.ex,r2,INFO):[]};}
    o.ok=o.ready>=LOW&&(!o.next||o.next.ready>=LOW);
    return o;});
  var at=-1;sp.days.forEach(function(d,i){if(cur.day&&d.id===cur.day.id)at=i;});
  var best=null;
  if(at>=0&&out[at].ok&&!out[at].rest)best=out[at].id;
  else{var bi=-1;
    for(var k=0;k<len;k++){var j=((at<0?0:at)+k)%len,c=out[j];
      if(c.rest||!c.ok)continue;if(bi<0||c.ready>out[bi].ready+0.05)bi=j;}
    best=bi>=0?out[bi].id:"rest";}
  /* Chosen by the rule; shown as how far back the body is, as on Progress. */
  out.forEach(function(o,i){if(!o.rest)o.pct=pctOf(dayReady(sp.days[i].ex,back,INFO));});
  return {date:iso,days:out,best:best};}

/* A planned day still ahead that comes too soon for the muscles it trains, judged with
   everything planned before it counted as done: the muscles, or null (the week rail
   marks it, owner, 2 Nov: "the app should identify the next possible day"). */
function tooSoon(sp,iso){
  if(!sp||iso<today())return null;
  var p=planOn(sp,iso);if(!p||p.rest||!p.day||!(p.day.ex||[]).length)return null;
  var r=readyOn(iso,sp,true),k=dayReady(p.day.ex,r,INFO);
  return k<LOW?tiredOn(p.day.ex,r,INFO):null;}

/* How recovered each muscle is on a date, from what was logged (owner, 3 Nov: "can this
   show percentages"; 23 Dec: "dynamic and actually change based on the load"). An
   estimate (js/coach/recovery.js), so in tens, never to the percent, and never 100 while
   anything is left. Muscles still recovering, least ready first:
   [{m, pct 0..90, ready: the first date it is fully recovered}] */
function tens(x){return Math.max(0,Math.min(90,Math.round(x*10)*10));}
/* A readiness of 0..1 as every page says it. */
function pctOf(x){return x>=.995?100:tens(x);}
function muscleStatus(sp,iso){
  /* What is logged, and for a date ahead what is planned before it (counted as done, as
     the day options count it): the same basis as the days judged below it, soreness of
     the day and the one before included (3.70: the two read it differently). */
  var now=today(),log=(S.sessions||[]).filter(function(s){return s.date<=iso;});
  var planned=sp&&iso>now?plannedBetween(sp,now,iso):[];log=log.concat(planned);
  var o=opts(),r=readyOn(iso,sp),out=[];
  Object.keys(r).forEach(function(m){if(r[m]>=1)return;
    var d=iso;for(var k=1;k<=4;k++){d=addDaysISO(iso,k);var rr=readiness(log,d,INFO,0,o);if(rr[m]==null||rr[m]>=1)break;}
    out.push({m:m,pct:tens(r[m]),ready:d});});
  return {list:out.sort(function(a,b){return a.pct-b.pct||(a.m<b.m?-1:1);}),planned:planned.length>0};}

/* When each muscle last worked and how much (3.70): its hard sets in that session, half
   for each it only helped with, as everywhere. A bench press works the shoulders: they
   were said to be "not trained lately" the day after one. {m: {d, sets, helped}} */
var LW={k:null,ss:null,v:null};
function lastWork(){
  /* Read again only when the log has changed (3.82): a year of it, for every muscle. */
  var ss=S.sessions||[],k=[dataRev(),ss.length,!!EXDB].join("|");
  if(LW.k===k&&LW.ss===ss)return LW.v;
  var v=workRead();LW={k:k,ss:ss,v:v};return v;}
function workRead(){
  var out={};(S.sessions||[]).forEach(function(s){var l=loadOf(s,INFO);
    Object.keys(l).forEach(function(m){if(out[m]&&out[m].d>=s.date)return;
      var lift=(s.entries||[]).some(function(e){return !isActivity(e.name)&&(muscleOf(e.name)===m||secondaryOf(e.name).indexOf(m)>=0)&&(e.sets||[]).some(function(x){return !x.wu;});});
      /* Worked by a run, a match, a ride and by no lift: said as that. */
      var act=lift?null:(s.entries||[]).filter(function(e){return isActivity(e.name)&&(actWorks(e.name)||{})[m];})[0];
      out[m]={d:s.date,sets:l[m],act:act?act.name:"",min:act?act.sets.reduce(function(a,x){return a+(+x.min||0);},0):0,
        helped:!(s.entries||[]).some(function(e){return !isActivity(e.name)&&muscleOf(e.name)===m&&(e.sets||[]).some(function(x){return !x.wu;});})};});});
  return out;}
/* The next workout of the plan and how ready the body is for it on its date: today's if
   it is not done yet, else the next. {date, day, ready 0..100, tired[], soon} or null */
function nextWorkout(sp){
  if(!sp)return null;
  for(var k=0;k<=9;k++){var iso=addDaysISO(today(),k),p=planOn(sp,iso);
    if(!p||p.rest||!p.day||p.kind==="done"||p.kind==="past"||!(p.day.ex||[]).some(function(e){return !isActivity(e.name);}))continue;
    var r=readyOn(iso,sp,true),x=dayReady(p.day.ex,r,INFO);
    return {date:iso,day:p.day,ready:pctOf(dayReady(p.day.ex,readyOn(iso,sp),INFO)),tired:tiredOn(p.day.ex,r,INFO),soon:x<LOW};}
  return null;}

export {dayOptions, lastWork, muscleStatus, nextWorkout, pctOf, readyOn, swapAdvice, tooSoon};
