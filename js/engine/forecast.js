/* Bunyan — the road to the goal weight, for this profile (3.81)
   js/coach/forecast.js works it out; this hands it the trend, the target, maintenance and
   what was eaten, and keeps the date the plan first gave, so being behind means behind the
   road that was set, not a new one each day. Read by the Coach's road card, Body's goal row,
   the plan check (findings "road", "goal-way", "goal-reached") and the chat, so every page
   gives one date. It changes nothing in S; the date is set when the goal is (roadStart). */
import {road, walk} from "../coach/forecast.js";
import {dayNo} from "../coach/util.js";
import {kcalFloor, lastWeight, leastKcal, tdee, who} from "./formulas.js";
import {streaks, weekRun, weightTrend} from "./stats.js";
import {usesFood, usesTrain} from "./feat.js";
import {whyNoCut} from "../data/goals.js";
import {smoothWeightsIn} from "./figures.js";
import {intakeDays} from "./energy.js";
import {addDays} from "./schedule.js";
import {rateOf} from "./body.js";
import {dataRev, S} from "../state.js";
import {dfmt, num, today} from "../util.js";
import {t} from "../i18n/dict.js";

var FRESH=14;
/* The pace's standard error, kg a week: the scatter of the last four weeks round their line,
   never less than a day's own swing of 0.3 kg (js/coach/energy.js). */
function paceError(body){
  var l=(body||[]).filter(function(b){return num(b.weight)>0;});if(l.length<4)return null;
  var last=dayNo(l[l.length-1].date),p=l.map(function(b){return [dayNo(b.date),num(b.weight)];}).filter(function(x){return last-x[0]<=28;}),n=p.length;
  if(n<4)return null;
  var mx=0,my=0;p.forEach(function(x){mx+=x[0]/n;my+=x[1]/n;});
  var sxx=0,sxy=0;p.forEach(function(x){sxx+=(x[0]-mx)*(x[0]-mx);sxy+=(x[0]-mx)*(x[1]-my);});if(!sxx)return null;
  var b=sxy/sxx,res=0;p.forEach(function(x){var e=x[1]-my-b*(x[0]-mx);res+=e*e;});
  return Math.max(0.3,Math.sqrt(res/(n-2)))/Math.sqrt(sxx)*7;}
/* What the body is fed on the days that look fully logged, the last two weeks. */
function eatenLately(){
  var now=today(),from=addDays(now,-14),l=intakeDays().filter(function(x){return x.date>=from&&x.date<now&&num(x.kcal)>0;}),v=l.map(function(x){return num(x.kcal);}).sort(function(a,b){return a-b;});
  var mid=v.length?v[Math.floor(v.length/2)]:0;v=v.filter(function(x){return x>=mid*0.6;});
  return {n:v.length,avg:v.length?Math.round(v.reduce(function(a,b){return a+b;},0)/v.length):0};}
/* The healthy range's lower end (a BMI of 18.5, the WHO's), for adults. */
function minWeight(p){var h=num(p.height)/100;return h>1&&num(p.age)>=18?Math.ceil(18.5*h*h*10)/10:null;}

function facts(){
  var p=S.profile||{},m=tdee(),k=num((S.goals||{}).kcal),tr=weightTrend(),raw=lastWeight()||num(p.weight),
      l=(S.body||[]).filter(function(b){return num(b.weight)>0;}),last=l.length?l[l.length-1].date:null,
      fresh=!!last&&dayNo(today())-dayNo(last)<=FRESH,sm=tr&&fresh?smoothWeightsIn(S.body,0,today()):[];
  var w=sm.length?sm[sm.length-1].v:raw;
  return {today:today(),w:w,w0:num(p.goalW0),goalW:num(p.goalW),gap:m>0&&k>0?k-m:0,maint:m||0,perKg:10*num(p.activity,1.4),
    floor:kcalFloor()||0,least:leastKcal()||0,minFloor:p.sex==="f"?1200:1500,minW:minWeight(p),target:k,slope:tr&&fresh?tr.perWk:null,se:tr&&fresh?paceError(S.body):null,
    eaten:eatenLately(),known:m>0&&k>0&&w>0,fresh:fresh,last:last};}
/* The first date: kept when the goal was set (goalEta), or, for a goal set before 3.81, what
   the plan would have given from the weight and day it was set at. */
function firstDate(o){
  var p=S.profile||{};
  if(p.goalEta)return p.goalEta;
  if(!p.goalWd||!(num(p.goalW0)>0))return null;
  var f=walk(Object.assign({},o,{w:num(p.goalW0),maint:o.maint+(num(p.goalW0)-o.w)*o.perKg,floor:o.floor?o.floor+(num(p.goalW0)-o.w)*10:0}),num(p.goalW),730);
  return f.days==null?null:addDays(p.goalWd,f.days);}
var MEMO={k:null,s:null,v:null};
function forecast(){
  var p=S.profile||{},g=S.goals||{},k=[dataRev(),today(),(S.body||[]).length,lastWeight(),p.goalW,p.goalW0,p.goalWd,p.goalEta,p.goal,p.activity,p.height,p.age,g.kcal,S.energy&&S.energy.kcal].join("|");
  if(MEMO.k===k&&MEMO.s===S)return MEMO.v;
  var o=facts(),v;
  if(!o.known)v={kind:"setup"};
  else{o.eta0=o.goalW?firstDate(o):null;
    if(o.eta0&&p.goalWd)o.total=dayNo(o.eta0)-dayNo(p.goalWd);
    v=road(o);v.o=o;v.eta0=o.eta0;v.date=function(d){return d==null?null:addDays(o.today,Math.round(d));};}
  MEMO={k:k,s:S,v:v};return v;}
/* Is it working? One verdict for every page (24 Dec 2026: with one log, Coach said "On the
   road" and Progress "Slower than planned", and offered less food). With a goal weight and a
   fresh pace, it is the road's: behind or ahead of the date the plan gave, and the goal's pace
   is the plan's own this week, not the general range for the goal. Without one it is the
   general range (js/engine/body.js RATE). Losing faster than 1% of the body a week is said
   whichever it is: the road may like it, the muscle does not.
   The same shape as weightTrend, plus road: true and plan (kg a week) when it is the road's. */
function goalTrend(){
  var tr=weightTrend();if(!tr)return null;
  var f=forecast(),n=f.now;
  if(f.kind!=="road"||!n||!f.plan.path[1])return tr;
  var per=(f.plan.path[1].w-f.plan.path[0].w)*7/(f.plan.path[1].day||7),half=Math.max(0.1,num(f.o.se)),
      rapid=f.down&&tr.perWk<-0.01*num(f.o.w);
  return Object.assign({},tr,{road:true,kind:f.down?"lose":"gain",plan:Math.round(per*100)/100,
    lo:Math.round((per-half)*100)/100,hi:Math.round((per+half)*100)/100,
    status:rapid?"fast":f.behind?(n.away?"wrong":"slow"):f.ahead?"ahead":"ok"});}
/* The date the plan gives a goal weight as it is set (or taken as the plan again). */
function roadStart(){
  var p=S.profile;delete p.goalEta;
  var o=facts();if(!o.known||!o.goalW)return;
  var f=walk(o,o.goalW,730),d=o.goalW-o.w;
  if(f.days!=null&&(o.gap>0)===(d>0)&&Math.abs(o.gap)>=50)p.goalEta=addDays(today(),f.days);}
/* Being behind is worth a word when the food target has had time to show on the scale: two
   weeks after it was last moved for this. */
function roadDue(){var a=(S.profile||{}).paceAt;return !a||dayNo(today())-dayNo(a)>=14;}
/* Whether the goal itself is about the scale. */
function aboutWeight(){return rateOf((S.profile||{}).goal)[0]!=="hold";}

/* A date at the precision it has: weeks when near, else the month (the year when it is not
   this one's next twelve months' plain reading). */
function when(iso){
  var n=dayNo(iso)-dayNo(today());
  if(n<=10)return t("in about a week");
  if(n<=45)return t("in about {n} weeks").replace("{n}",Math.round(n/7));
  return t("around {m}").replace("{m}",monthOf(iso));}
function monthOf(iso){return dfmt(new Date(iso+"T00:00:00"),iso.slice(0,4)===today().slice(0,4)||dayNo(iso)-dayNo(today())<300?{month:"long"}:{month:"long",year:"numeric"});}
/* What each change gives, in words, as the coach's tried fixes are listed (ui/solutions.js). */
function roadOptions(f){
  return f.levers.map(function(l){
    var d=l.days!=null?f.date(l.days):null,give=d?t("Your goal {w}").replace("{w}",when(d)):t("Moving again, slowly");
    if(l.id==="log")return {id:l.id,say:t("Log what you eat for a week"),give:t("Then I can tell the target from the eating")};
    if(l.id==="date")return {id:l.id,say:t("Take the later date as the plan"),give:give};
    if(l.id==="eat")return {id:l.id,say:t("Eat to the target you have"),give:give};
    return {id:l.id,by:l.by,to:l.to,say:t(l.by<0?"{n} kcal less a day":"{n} kcal more a day").replace("{n}",Math.abs(l.by)),give:give};});}

/* ---- the ring round the person on Profile (5.08) ----
   One measure, the one their goal is about, and always named in the line under it:
     goal      a goal weight: from where they set it to there, by the weight today
     there     that weight reached
     away      the scale is the wrong side of where they started: an empty ring, how far, no date
     setgoal   the goal is about the scale and no weight is set: the ring waits, the line offers it
     weeks     every other goal (muscle at the same weight, strength, health), and anybody not to be
               weighed against a target (pregnancy, after birth, under 18 …): the weeks kept, towards
               the next star
     days      food only: the days in a row protein was reached, the same way
   A date is given only when the scale's own pace gives one (forecast.js), never from a plan alone.
   Pure: ringOf takes it all; goalRing hands it this profile's. */
var WEEKS=[2,4,8,12,26,52,104,156,208,260],DAYS=[3,7,14,30,60,100,200,365];
function towards(n,list){for(var i=0;i<list.length;i++)if(n<list[i])return list[i];return Math.ceil((n+1)/100)*100;}
/* o: {f: forecast(), w: the last weigh-in, about: the goal is the scale's, quiet: not to be weighed against a target, weeks, days, train} */
function ringOf(o){
  var f=o.f||{},x=f.o||{},n=f.now,w=o.w>0?o.w:x.w;
  if(!o.quiet&&f.kind==="reached")return {k:"there",pct:1,goal:x.goalW};
  if(!o.quiet&&/^(road|against)$/.test(f.kind)&&x.goalW>0&&x.w>0){
    var w0=x.w0>0?x.w0:w,span=w0-x.goalW,done=w0-w,left=Math.abs(w-x.goalW);
    if(Math.abs(span)>.05&&done/span<-.02&&Math.abs(done)>=.3)return {k:"away",pct:0,by:Math.abs(done),up:w>w0,left:left};
    return {k:"goal",pct:Math.abs(span)>.05?Math.max(0,Math.min(1,done/span)):0,done:Math.abs(done),down:span>0,left:left,
      date:n&&!n.away&&!n.flat&&n.level==null&&n.days!=null&&f.date?f.date(n.days):null};}
  if(!o.quiet&&o.about&&f.kind==="nogoal")return {k:"setgoal",pct:0};
  if(!o.train){var d=towards(o.days||0,DAYS);return {k:"days",pct:(o.days||0)/d,n:o.days||0,next:d};}
  var w=towards(o.weeks||0,WEEKS);return {k:"weeks",pct:(o.weeks||0)/w,n:o.weeks||0,next:w};}
function goalRing(){return ringOf({w:lastWeight(),f:usesFood()||usesTrain()?forecast():null,about:aboutWeight(),quiet:!!whyNoCut(who()),weeks:weekRun().weeks,days:streaks().protein,train:usesTrain()});}
export {goalRing, ringOf, goalTrend, monthOf, roadOptions, when, aboutWeight, forecast, roadDue, roadStart};
