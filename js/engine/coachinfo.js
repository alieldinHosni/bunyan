/* Bunyan — the coach, connected to the app
   js/coach/ is pure and knows nothing of the app. This hands it what it needs: the log,
   what each exercise is (its muscles, whether it is cardio, the load a set moved with
   body weight counted), and from the active program its main lifts (the first compound
   of each day), their rep ranges and the muscles it trains. Declined insights stay
   quiet until the date they were set aside to.

   Worked out once per change to the log, the program or the dismissals: Home asks on
   every render. */
import {insights} from "../coach/insights.js";
import {standing} from "../coach/percentile.js";
import {isActivity} from "../data/activities.js";
import {EXDB, isCompound, muscleOf, secondaryOf} from "../data/exercises.js";
import {lastWeight, loadOf, who} from "./formulas.js";
import {S, split} from "../state.js";
import {num, today} from "../util.js";
import {dayNo} from "../coach/util.js";
import {LANDMARKS} from "../coach/landmarks.js";
import {cannotTrain, weeklySets} from "./volume.js";
import {lightOnPurpose} from "./conditions.js";
import {usesFood} from "./feat.js";
import {eatGoalOf, goalOf} from "../data/goals.js";

var INFO={muscle:muscleOf,secondary:secondaryOf,activity:isActivity,load:loadOf};
/* A cheap fingerprint of the log, so an edited workout (a set, a weight, a date) is
   noticed as well as an added or deleted one: dates, exercise names and sets. */
function logSig(ss){
  var h=ss.length;
  ss.forEach(function(x){
    var d=String(x&&x.date||"");for(var i=0;i<d.length;i++)h=(h*31+d.charCodeAt(i))%1000000007;
    ((x&&x.entries)||[]).forEach(function(e){
      var n=String(e&&e.name||"");for(var j=0;j<n.length;j++)h=(h*31+n.charCodeAt(j))%1000000007;
      ((e&&e.sets)||[]).forEach(function(z){if(!z)return;
        h=(h*31+Math.round((+z.w||0)*10)*7+(+z.r||0)*3+(z.wu?1:0)+Math.round((+z.rpe||0)*2))%1000000007;});});});
  return h;}
var MEMO={k:null,v:[]};
/* The program's shape, so a balanced or edited program is noticed too. */
function progSig(prog){
  return ((prog&&prog.days)||[]).map(function(d){
    return (d.ex||[]).map(function(e){return e?e.name+"×"+(e.sets||0):"";}).join(",");}).join("|");}
/* Set-asides from before over/under had one id each ("over:Chest,Back") still count. */
function dismissals(){
  var d=S.coachDismiss||{},out={};
  Object.keys(d).forEach(function(k){
    var m=/^(over|under):/.exec(k),key=m?m[1]:k;
    if(!out[key]||d[k]>out[key])out[key]=d[k];});
  return out;}

function programFacts(){
  var prog=split(),mains=[],ranges={},planned={};
  ((prog&&prog.days)||[]).forEach(function(d){
    var first=true;
    (d.ex||[]).forEach(function(e){
      if(!e||isActivity(e.name))return;
      planned[muscleOf(e.name)]=1;
      if(first&&isCompound(e.name)){if(mains.indexOf(e.name)<0)mains.push(e.name);first=false;}
      if(e.lo&&e.hi&&!ranges[e.name])ranges[e.name]={lo:e.lo,hi:e.hi};});});
  /* "You trained less than your plan" is only true where the program has enough:
     a muscle counts as planned when its weekly sets reach where growth starts (mev). */
  var ws=prog?weeklySets(prog):{};
  return {mains:mains,ranges:ranges,id:prog&&prog.id,
    planned:Object.keys(planned).filter(function(m){var L=LANDMARKS[m];return !L||num(ws[m])>=L.mev;})};}

/* Every insight, before the ones set aside are left out: the head (js/engine/head.js)
   reads these, so it can say why one is not shown. */
/* Eating under maintenance because the goal asks for it. */
function cutting(){return usesFood()&&goalOf(eatGoalOf(who())).kcal<0;}
function coachAll(){
  var ss=S.sessions||[],pf=programFacts();
  /* The library loads after the first render; until it has, muscles are guesses, so
     the answer is worked out again once it is in. */
  var light=lightOnPurpose(S.profile);
  var k=[!!EXDB,today(),logSig(ss),pf.id,progSig(split()),light,cutting()].join("|");
  if(MEMO.k===k)return MEMO.v;
  var v=[];
  try{v=insights(ss,INFO,{today:today(),mains:pf.mains,ranges:pf.ranges,planned:pf.planned,cutting:cutting()});}
  catch(e){v=[];}
  /* A week kept light on purpose (js/engine/stress.js) is not "under its minimum". */
  if(light)v=v.filter(function(x){return x.kind!=="under";});
  v=v.filter(function(x){return !(x.kind==="under"&&(x.muscles||[]).length&&x.muscles.every(function(m){return cannotTrain(m.m||m);}));});
  MEMO={k:k,v:v};
  return v;}
/* Set aside ("Not now"), until the date it was set aside to (js/coach/insights.js). */
function coachKept(c,dis){dis=dis||dismissals();return !!(dis[c.id]&&dayNo(today())<dayNo(dis[c.id]));}
var NMEMO={a:null,d:null,v:[]};
function coachNow(){
  var all=coachAll(),dis=dismissals(),dk=JSON.stringify(dis);
  if(NMEMO.a===all&&NMEMO.d===dk)return NMEMO.v;
  var v=all.filter(function(x){return !coachKept(x,dis);});
  NMEMO={a:all,d:dk,v:v};
  return v;}

/* Where the squat, bench and deadlift sit among raw powerlifting competitors, from the
   last 12 weeks. Needs the profile's sex and a bodyweight; otherwise "none". */
var SMEMO={k:null,v:null};
function standingNow(){
  var ss=S.sessions||[],p=S.profile||{},bw=lastWeight()||+p.weight||0;
  var k=[!!EXDB,today(),logSig(ss),p.sex,bw].join("|");
  if(SMEMO.k===k)return SMEMO.v;
  var v;
  try{v=standing(ss,INFO,{today:today(),sex:p.sex,bodyweight:bw});}
  catch(e){v={kind:"none",lifts:[]};}
  SMEMO={k:k,v:v};
  return v;}

export {INFO, logSig, coachAll, coachKept, coachNow, standingNow, programFacts};
