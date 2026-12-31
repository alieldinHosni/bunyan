/* Bunyan — Coach AI
   Coach AI: the assessment, the plan check and the coach's cards, the chat, and a meal
   plan built from the targets. */
import {ACTS, ledBy} from "../../engine/role.js";
import {teamLib} from "../views/profile.js";
import {useOf, usesFood, usesTrain} from "../../engine/feat.js";
import {coachNow} from "../../engine/coachinfo.js";
import {tell} from "../../engine/reason.js";
import {accept, deny, heard} from "../../engine/learn.js";
import {addDaysISO} from "../../engine/dayplan.js";
import {lastWeight, leastKcal, macroTargets} from "../../engine/formulas.js";
import {buildMealDay, buildMealWeek, styleToggle} from "../../engine/mealplan.js";
import {FOODDB, loadFoods, ownFood} from "../../engine/nutrition.js";
import {addPartExercise, buildPlan, fitToTime, HOW, rebalance} from "../../engine/plan.js";
import {generateWorkout} from "../../engine/generate.js";
import {exIdOf} from "../../data/exercises.js";
import {ex} from "../../data/splits.js";
import {exName, planName} from "../../i18n/exnames.js";
import {checkinOpen} from "../../engine/checkin.js";
import {followOn, forFood, forTrain, lightOnPurpose, tidy} from "../../engine/conditions.js";
import {isoWeekday, addDays, weekStartOf} from "../../engine/schedule.js";
import {forecast, roadStart, when} from "../../engine/forecast.js";
import {adaptWeek, applySolution, noteSetup, optionSays, setDays, targetsFollow} from "../../engine/solve.js";
import {checkPlans, heavyMains, shortRests} from "../../engine/plancheck.js";
import {t} from "../../i18n/dict.js";
import {S, saveDB, split} from "../../state.js";
import {restartAfter} from "../../engine/blocks.js";
import {fmtN, num, pretty, today} from "../../util.js";
import {ACT, askConfirm, closeSheet, openSheet} from "../actions.js";
import {isReady, run as runSmart, start as smartStart, state as smartState, stop as smartStop} from "../smartcoach.js";
import {goBack, pushNav, resetNav} from "../nav.js";
import {fromEl, land} from "../chatmotion.js";
import {foldBox, isReduced, showIn, stepIn, stepTo} from "../motion.js";
import {fmtW} from "../../units.js";
import {render} from "../render.js";
import {toast as sayToast, V} from "../view.js";
import {VERSION} from "../../version.js";
import {draftAgain, AUTO, GROUP_OF, hInches, liftFind, nextStep, onlyLast, shown, buildLine, draftFrom, FOCUS_MAX, foodPrefs, gearOf, kitOf, profileOf, skipOf, takeOption, stageRun, stagesFor, STAGES, STEPS, doesFood, doesTrain} from "../views/assess.js";
import {isPreg, EXTRA_MAX, EXTRA_OK, goalOf, GOALS, goalsOf} from "../../data/goals.js";
import {evenSays, rebase, traced, untrace} from "../../engine/drift.js";
import {lastMonth, monthlyNow, monthlyOpen} from "../../engine/monthly.js";
import {focusMuscles} from "../../data/parts.js";
import {chat, langReady, loadChat} from "../chatload.js";
/* The chat loads on demand (js/ui/chatload.js). A message's buttons exist only once it is
   in; a question chip on the Coach page can be tapped sooner, and waits for it. */
function ask(q,id,l){return chat().ask(q,id,l);}
function findMsg(id){var c=chat();return c?c.findMsg(id):null;}
function follow(a,b){var c=chat();return c?c.follow(a,b):false;}
function isSafety(q){var c=chat();return c?c.isSafety(q):false;}
import {coachAct} from "../views/pcheck.js";
import {words} from "../coachwords.js";
import {chatSend, sendText, slotsFrom, slotsFromWeek, toPlan} from "./common.js";
import {closeCoach, holdCoach, toEnd} from "../coachfab.js";
import {perform, tapKey, undo} from "./actions.js";
import {addFact, removeFact} from "../../coach/context.js";
import {dispatchTap, has, key, on} from "./registry.js";

/* What the coach changes is written down as it is made (engine/drift.js traced): what it said,
   what was done, in the words of the message shown, and taken out again by its own Undo. */
var MADE=null;
function toast(m,undo,l,k){var M=MADE;if(M)M.did=m;
  return sayToast(m,M&&undo?function(){undo();if(M.e){untrace(M.e);saveDB();}}:undo,l,k);}
function made(id,say,fn){var M=MADE={};
  try{M.e=traced(id,say,fn,function(){return M.did;});}finally{MADE=null;}
  if(M.e)saveDB();}

/* The meal plan's preferences as saved (diet, foods left out, style, likes). */
function mealPrefs(){
  var pr=S.prefs||{};
  return {meals:num(pr.meals)||4,diet:pr.diet||"any",/* While pregnant: nothing raw or cured, no liver (engine/mealplan.js PREGNO), as the coach's own ideas. */
    avoid:(pr.avoid||[]).concat(isPreg(S.profile||{})?["p:"]:[]),powder:!!pr.powder,style:pr.fstyle||"egy",likes:(pr.likes||[]).slice(),sex:(S.profile||{}).sex,variant:0,how:/^(vary|mix|same)$/.test(pr.mweek)?pr.mweek:"vary"};}
/* The seven weekdays, today first. */
function daysFrom(wd){return [0,1,2,3,4,5,6].map(function(i){return (wd-1+i)%7+1;});}
function makeReview(){
  var p=V.pgen,wd=isoWeekday(today());V.pwd=wd;p.variant=0;
  V.pweek=p.how==="same"?null:buildMealWeek(S.goals,p,p.how,daysFrom(wd));
  V.pparse=V.pweek?V.pweek[wd]:buildMealWeek(S.goals,p,"vary",[wd])[wd];}
import {closeMenu, msgText} from "../chatgest.js";
import {clearRead, openChip, pickAlt} from "../liveread.js";
/* Where the clipboard API is missing or refused: a hidden field, selected and copied. */
function copyOld(tx){try{var f=document.createElement("textarea");f.value=tx;f.setAttribute("readonly","");f.style.position="fixed";f.style.opacity="0";
  document.body.appendChild(f);f.select();document.execCommand("copy");f.remove();}catch(e){}}

/* The answer marked done and shown for a beat, the panel closed, then the move. */
var BEAT=420,CLOSE=290,HIST_IN=420;
function goAfter(m){
  m.ag.s="applied";saveDB();render();toEnd();
  setTimeout(function(){
    if(V.coach)closeCoach(render);
    setTimeout(function(){
      if(!perform(m.ag.act,m.ag.p,m.at)){m.ag.s="failed";saveDB();render();}},V.coach===null?CLOSE:0);},BEAT);}
/* The kept message a button in the conversation belongs to: the newest one (only the
   newest carries buttons). */
function lastAsked(){var c=S.chat||[];return c[c.length-1]||null;}
/* The assessment's answers become the profile, the daily targets and the training
   plan, all at once and all with one Undo. */
function useAssessment(){
  var A=V.asd;if(!A)return;
  var keys=["profile","prefs","gear","skip","goals","programs","activeProgram","progSince","onboarded","plannedWeekly","body","mealSlots","block","kit"];
  var before=JSON.parse(JSON.stringify(keys.reduce(function(o,k){o[k]=S[k];return o;},{})));
  /* Only the side the answers were for is set (3.92): training only leaves the food targets
     and the meals as they were, food only the program; turning a side on later touches that
     side alone. What each side was asked is kept, so adding one asks only what is missing. */
  var tr=doesTrain(A),fo=doesFood(A),P=profileOf(A),was=S.profile.asked||(S.profile.assessedAt?"both":"");
  if(A.add==="food")P={job:P.job,activity:P.activity,steady:P.steady,medi:P.medi};
  /* asked: said below, once it is known what was asked before. */
  else if(!tr)P=["sex","age","height","weight","goal","job","activity","health","surgAt","conds","birth","preg","steady","medi"].reduce(function(o,k){o[k]=P[k];return o;},{xdays:num(A.xdays)});
  else if(!fo){delete P.job;delete P.activity;}
  if(A.add==="train")["sex","age","height","weight","goal","health","surgAt","conds","birth","preg"].forEach(function(k){delete P[k];});
  Object.assign(S.profile,P);
  S.profile.asked=tr&&fo||was==="both"||was&&was!==(tr?"train":"food")?"both":tr?"train":"food";
  if(A.use==="train"||A.use==="food")S.prefs.use=A.use;else delete S.prefs.use;
  /* When the plan was last built from answers: the monthly review asks again after a
     while (js/coach/monthly.js REASSESS_DAYS). */
  S.profile.assessedAt=today();S.profile.asmAt=Date.now();
  if(fo){S.prefs.meals=num(A.meals);S.prefs.diet=A.diet;S.prefs.avoid=A.avoid.slice();S.prefs.powder=!!A.powder;S.prefs.fstyle=A.style;S.prefs.likes=(A.likes||[]).slice();S.prefs.mweek=A.mweek;}
  if(tr){S.gear=gearOf(A);var kk=kitOf(A);if(kk)S.kit=kk;else delete S.kit;S.skip=skipOf(A);}
  if(!A.add){var bt=S.body.filter(function(b){return b.date===today();})[0];
    if(bt)bt.weight=S.profile.weight;else S.body.push({date:today(),weight:S.profile.weight});}
  /* The assessment asks for a weight (youOk), so there are targets; if not, none are set. */
  /* Asked again with a trainer who guides the plan (js/engine/role.js): the answers are kept, the plan stays theirs. */
  var led=before.profile.assessedAt&&!A.add&&ledBy();
  if(led){S.onboarded=true;A.done=true;V.assess=false;V.asd=null;V.tab="profile";V.team={p:"mine"};saveDB();render();window.scrollTo(0,0);teamLib(function(){render();});
    toast(t("Your answers are saved. The plan stays as {x} made it.").replace("{x}",led.to||t("Your trainer")),function(){keys.forEach(function(k){S[k]=before[k];});saveDB();render();});return;}
  var m=macroTargets();
  if(m)(fo?["kcal","p","c","f","water","steps"]:A.add?[]:["steps"]).forEach(function(k){if(m[k])S.goals[k]=m[k];});
  /* A new plan gives the goal weight a new date (engine/forecast.js). */
  if(fo){delete S.profile.paceAt;roadStart();}
  if(tr)buildPlan(A.split||undefined);
  /* Food alone: the coach's own targets are these now, or "Put it back" would bring the old ones. */
  else if(fo)rebase("food");
  /* Coming back after a lapse: the blocks start again at phase 1 this week (the book:
     everyone starts there; it returns between harder phases for recovery). */
  if(tr&&(A.lapse==="off"||A.lapse==="patchy"))S.block={start:weekStartOf(today())};
  /* The meals the result showed, worked out again from the targets just set. */
  if(fo&&FOODDB){var wd0=isoWeekday(today()),fp=foodPrefs(A),mw=buildMealWeek(S.goals,fp,fp.how,fp.how==="same"?[wd0]:daysFrom(wd0));if(mw[wd0].length)S.mealSlots=fp.how==="same"?slotsFrom(mw[wd0]):slotsFromWeek(mw,wd0);}
  S.onboarded=true;A.done=true;saveDB();render();window.scrollTo(0,0);
  toast(t(tr&&fo?"Your plan is in: training and meals.":tr?"Your training plan is in.":"Your food plan is in."),function(){
    keys.forEach(function(k){S[k]=before[k];});A.done=false;saveDB();render();});}
/* ---- training only, food only, or both (3.92; js/engine/feat.js) ------------------------
   Changed from Settings or from the chat. Turning a side off hides it and deletes nothing,
   with Undo. Turning one on: straight away when its questions were answered before (or the
   person never took the assessment and brought a plan of their own), else the assessment
   with that side's questions alone, and nothing changes until its plan is used. */
function setUse(u){
  if(u===useOf())return;
  if(u==="food"&&(S.active||S.run)){toast(t("Finish your workout first, then change this."));return;}
  var p=S.profile||{},add=u==="both"?(usesTrain()?"food":"train"):u==="train"&&!usesTrain()?"train":u==="food"&&!usesFood()?"food":null;
  if(add&&p.assessedAt&&p.asked&&p.asked!=="both"&&p.asked!==add){
    if(V.sheet)closeSheet();if(V.coach)closeCoach(function(){});
    pushNav();V.assess=true;V.asd=draftFrom();V.asd.add=add;V.asd.use=u;V.asd.step=0;V.asd.step=nextStep(V.asd,1);
    render();window.scrollTo(0,0);if(!FOODDB)loadFoods(function(){});return;}
  var b=S.prefs.use;if(u==="both")delete S.prefs.use;else S.prefs.use=u;
  saveDB();render();
  toast(t(u==="both"?"Training and food are both on.":u==="train"?"Food is off. What you logged is kept.":"Training is off. What you logged is kept."),
    function(){if(b)S.prefs.use=b;else delete S.prefs.use;saveDB();render();});}
/* The first run's reveal (docs/NEXT-PHASE.md WP-6 item 5): after the last question, the
   work "Use this plan" stands on is done one engine call at a time (views/assess.js
   STAGES), and each call's line is put in when it returns, then the plan. A short beat
   between calls lets each line be read; no line is shown before its work is done, and the
   plan only once all of it is. Leaving the assessment stops it. Only the element that
   changes is touched: each line goes into the list. */
var BEAT=450;
function firstBuild(a){
  a.building=[];render();window.scrollTo(0,0);
  var o={},i=0,L=stagesFor(a),live=function(){return V.assess&&V.asd===a&&!!a.building;};
  var finish=function(){if(!live())return;a.building=null;render();window.scrollTo(0,0);stepIn(document.querySelector("#app .as"),document.documentElement.getAttribute("dir")==="rtl"?-1:1);
    if(!FOODDB)loadFoods(function(){render();});};
  var go=function(){
    if(!live())return;
    if(STAGES[L[i]][0]==="meals"&&!FOODDB&&!a.fwait){a.fwait=1;loadFoods(go);return;}
    try{stageRun(a,L[i],o);}catch(e){a.building=null;render();return;}
    a.building.push(L[i]);
    var ul=document.querySelector("#app .asb-l");if(ul)ul.insertAdjacentHTML("beforeend",buildLine(L[i]));
    i++;setTimeout(i<L.length?go:finish,BEAT);};
  requestAnimationFrame(function(){setTimeout(go,60);});}
/* The plan check's fixes. Each one is what the finding offered, with Undo. A fix done
   here (targets, protein, carbs, the goal, the volume) always settles its card: if
   something is still off afterwards (a muscle that would need longer sessions), what
   is left is kept as it is, so the card goes, and comes back only if those numbers
   change. Undo puts everything back, the card included. */
/* One question of the assessment on its own (a coach card's button), then the plan. */
function askStep(step){if(V.sheet)closeSheet();pushNav();V.assess=true;V.asd=draftFrom();
  var i=STEPS.indexOf(step);if(i>=0){V.asd.step=i;V.asd.only=step;}render();window.scrollTo(0,0);
  if(!FOODDB)loadFoods(function(){});}
/* The date at the pace now becomes the plan's. False when the pace has no date. */
function keepLater(){
  var e0=S.profile.goalEta,fw=forecast(),nd=fw.now&&fw.now.days!=null?fw.date(fw.now.days):null;if(!nd)return false;
  S.profile.goalEta=nd;saveDB();render();
  toast(t("Kept: the plan is now {w}.").replace("{w}",when(nd)),function(){if(e0)S.profile.goalEta=e0;else delete S.profile.goalEta;saveDB();render();});return true;}
/* A yes or a no to something it learned (engine/learn.js), from the card or from Settings, with Undo. */
function learnSay(id,yes){var w=JSON.parse(JSON.stringify([S.learnOk||null,S.unlearn||null,S.learnAt||null]));if(yes)accept(id);else deny(id);saveDB();render();
  toast(t(yes?"Good. I will go by that from now on.":"Noted: I will not go by that."),function(){["learnOk","unlearn","learnAt"].forEach(function(k,i){if(w[i])S[k]=w[i];else delete S[k];});saveDB();render();});}
function pcFix(id,opt){
  var f=checkPlans().filter(function(x){return x.id===id;})[0];if(!f)return;
  var act=f.fix.act;if(!/^(reason|learn)$/.test(act))heard(id,f.area,true);
  if(act==="meals"){openMealPlan(mealPrefs());return;}
  /* What the coach's watch asks for (engine/watch.js): taken to where it is done. */
  var go={totrain:{tab:"train"},tofood:{tab:"food"},toweigh:{sheet:"weigh"},tocardio:{actsheet:"1"},cardioset:{cardioset:"1"},cardioup:{cardioup:String(f.fix.min||0)}}[act];
  if(go){tapKey(go);return;}
  /* Fixed in the program itself, with Undo (engine/plancheck.js). */
  if(act==="heavy"||act==="shortrest"){
    var pg=split();if(!pg)return;
    var dB=JSON.parse(JSON.stringify(pg.days)),nC=act==="heavy"?heavyMains(pg):shortRests(pg);rebase("train");saveDB();render();
    toast(t(act==="heavy"?"Main lifts set to 3–6 reps with longer rests: {n} changed.":"Rests shortened to 60 s: {n} exercises changed.").replace("{n}",nC),
      function(){pg.days=dB;saveDB();render();});return;}
  /* A part they asked to bring up, back in the week (engine/plan.js addPartExercise). */
  if(act==="addpart"){
    var pp=split();if(!pp)return;
    var dP=JSON.parse(JSON.stringify(pp.days)),nm=addPartExercise(pp,f.fix.part);
    if(!nm){toast(t("Nothing you can do with your equipment works it. Change your equipment, or the part you asked for."));return;}
    rebase("train");saveDB();render();
    toast(t("{x} added, first in its day.").replace("{x}",exName(nm)),function(){pp.days=dP;saveDB();render();});return;}
  /* Back to the plan the coach built (engine/drift.js), with Undo. */
  if(act==="restore-train"||act==="restore-food"){var B=S.coachBase,pr=split();if(!B)return;
    var undo=JSON.parse(JSON.stringify({days:pr?pr.days:null,goals:S.goals}));
    if(act==="restore-train"&&pr&&B.days)pr.days=JSON.parse(JSON.stringify(B.days));
    if(act==="restore-food"){S.goals.kcal=Math.max(B.kcal,Math.round((leastKcal()||0)/10)*10);S.goals.p=B.p;var mR=macroTargets();
      if(mR){S.goals.f=Math.round(S.goals.kcal*(goalOf(S.profile.goal).fat||0.28)/9);S.goals.c=Math.max(50,Math.round((S.goals.kcal-B.p*4-S.goals.f*9)/4));}}
    saveDB();render();
    toast(t(act==="restore-train"?"Your training is back to the plan.":"Your targets are back to the plan."),function(){if(pr&&undo.days)pr.days=undo.days;S.goals=undo.goals;saveDB();render();});return;}
  /* A change inside workouts that repeats, made the plan (engine/drift.js workoutDrift). */
  if(act==="wo-drop"||act==="wo-swap"){var pw=split();if(!pw)return;var dw=pw.days.filter(function(d){return d.name===f.fix.day;})[0];if(!dw)return;
    var undoW=JSON.parse(JSON.stringify(pw.days));
    if(act==="wo-drop")dw.ex=dw.ex.filter(function(e){return e.name!==f.fix.name;});
    else dw.ex.forEach(function(e){if(e.name===f.fix.name){e.name=f.fix.with;e.exId=undefined;}});
    rebase("train");saveDB();render();
    toast(act==="wo-drop"?t("{x} taken out of {d}.").replace("{x}",exName(f.fix.name)).replace("{d}",f.fix.day):t("{y} is in the plan now.").replace("{y}",exName(f.fix.with)),
      function(){pw.days=undoW;rebase("train");saveDB();render();});return;}
  /* The road to the goal weight (engine/forecast.js): a step on the target, carbs with it, or
     the page where the eating is. Two weeks before the road says more about it. */
  if(act==="road"&&(opt||f.fix.opt)==="date"){keepLater();return;}
  if(act==="road"){var lid=opt||f.fix.opt,L=(f.options||[]).filter(function(x){return x.id===lid;})[0];if(!L)return;
    var pw0=S.profile.paceAt,gR=JSON.parse(JSON.stringify(S.goals)),bR=JSON.parse(JSON.stringify(S.coachBase||null));
    S.profile.paceAt=today();
    if(!L.by){saveDB();if(V.tab!=="food"){resetNav();V.tab="food";}V.fplan=null;V.fdate=null;V.smeal=null;V.pslot=null;V.pimport=false;render();window.scrollTo(0,0);toast(L.say+".");return;}
    S.goals.kcal=L.to;S.goals.c=Math.max(0,Math.round(num(S.goals.c)+L.by/4));rebase("food");saveDB();render();
    toast(t("Daily target now {k} kcal.").replace("{k}",fmtN(L.to))+" "+L.give+".",function(){S.goals=gR;if(bR)S.coachBase=bR;if(pw0)S.profile.paceAt=pw0;else delete S.profile.paceAt;saveDB();render();});return;}
  /* An answer to its question (engine/reason.js): kept a month, and it thinks again at once. */
  if(act==="reason"){var r0=JSON.parse(JSON.stringify(S.reason||null));tell(f.fix.q,opt);saveDB();render();
    toast(t("Thanks, that helps."),function(){if(r0)S.reason=r0;else delete S.reason;saveDB();render();});return;}
  if(act==="learn"){learnSay(f.fix.q,opt==="yes");return;}
  if(act==="program"){toPlan("train","program");return;}
  if(act==="birth"||act==="preg"||act==="women"){askStep(act);return;}
  if(act==="moveday"){openSheet("planschedule");return;}
  /* A lift that keeps hurting (engine/watch.js): out of every day it is in, for the one that
     trains the same another way, and kept off later plans until it is taken off the list. */
  if(act==="painswap"){var pq=split();if(!pq)return;
    var dq=JSON.parse(JSON.stringify(pq.days)),sk=(S.skip||[]).slice(),mq=JSON.parse(JSON.stringify(pq.meta||null)),bq=JSON.parse(JSON.stringify(S.coachBase||null)),hurt=f.fix.name,to=f.fix.with;
    pq.days.forEach(function(d){var has=d.ex.some(function(e){return e.name===to;});
      d.ex=d.ex.filter(function(e){if(e.name!==hurt)return true;if(!to||has)return false;e.name=to;delete e.exId;delete e.muscle;return true;});
      d.ex.forEach(function(e){if(e.grp&&d.ex.filter(function(x){return x.grp===e.grp;}).length<2)delete e.grp;});});
    if(sk.indexOf(hurt)<0)S.skip=sk.concat([hurt]);noteSetup();rebase("train");saveDB();render();
    toast(to?t("{y} instead of {x}, and {x} stays off your plans.").replace("{y}",exName(to)).split("{x}").join(exName(hurt)):t("{x} is off your plans for now.").replace("{x}",exName(hurt)),
      function(){pq.days=dq;S.skip=sk;if(mq)pq.meta=mq;else delete pq.meta;if(bq)S.coachBase=bq;saveDB();render();});return;}
  /* Workouts that run over: the pace they really take is kept (profile.pace), the week cut to it. */
  if(act==="pace"){var pt=split();if(!pt)return;
    var dT=JSON.parse(JSON.stringify(pt.days)),p0=S.profile.pace,bT=JSON.parse(JSON.stringify(S.coachBase||null));
    if(opt==="more"){var m0=S.profile.mins,mt=JSON.parse(JSON.stringify(pt.meta||null));noteSetup();S.profile.mins=f.fix.mins;S.profile.pace=f.fix.pace;
      if(pt.meta&&pt.meta.setup)pt.meta.setup.mins=f.fix.mins;saveDB();render();
      toast(t("Your plan counts on {a} minutes now.").replace("{a}",f.fix.mins),function(){S.profile.mins=m0;if(mt)pt.meta=mt;else delete pt.meta;if(p0)S.profile.pace=p0;else delete S.profile.pace;saveDB();render();});return;}
    var how0=pt.meta&&pt.meta.setup&&pt.meta.setup.how;S.profile.pace=f.fix.pace;var cut=fitToTime(pt,S.profile);if(how0)pt.meta.setup.how=HOW;rebase("train");saveDB();render();
    toast((cut.sets?t("{n} sets fewer over the week.").replace("{n}",cut.sets):t("No sets had to go."))+(cut.paired?" "+t("Some lifts are done in pairs now."):""),
      function(){pt.days=dT;if(how0)pt.meta.setup.how=how0;if(p0)S.profile.pace=p0;else delete S.profile.pace;if(bT)S.coachBase=bT;saveDB();render();});return;}
  if(act==="lighter"){var d0=JSON.parse(JSON.stringify(S.deload||null)),b0=S.block?JSON.parse(JSON.stringify(S.block)):null;
    var dz=S.deload=S.deload||{};dz.until=addDaysISO(today(),6);dz.last=today();delete dz.snooze;if(S.block)restartAfter(dz.until);saveDB();render();
    toast(t("Lighter week on. Your next workouts have fewer sets and lighter suggestions."),function(){if(d0)S.deload=d0;else delete S.deload;if(b0)S.block=b0;saveDB();render();});return;}
  /* A fix the coach tried (engine/solve.js), or the week adapted to answers that moved on:
     the answers and the week change together, and so does Undo. */
  /* A training day with nothing in it (engine/plancheck.js empty-day): what the rest of the week
     leaves short, as the sheet that fills a day chooses it (ui/gen.js). */
  if(act==="fillday"){var fp=split(),fd=fp&&fp.days.filter(function(d){return d.id===f.fix.day;})[0];if(!fd)return;
    var g0=generateWorkout({sp:fp,day:fd.id,focus:"missing",mins:num(S.profile.mins)||45,gear:S.gear});if(!g0.plan.length){toast(t("Nothing in the library fits that day with what you have."));return;}
    g0.plan.forEach(function(x){var e=ex(x.name,x.sets,x.lo,x.hi,x.rest);e.rir=x.rir;e.exId=exIdOf(x.name);fd.ex.push(e);});
    var base0=JSON.parse(JSON.stringify(S.coachBase||null));rebase("train");saveDB();render();
    toast(t("{n} exercises added to {d}.").replace("{n}",g0.plan.length).replace("{d}",planName(fd.name)),function(){fd.ex=[];if(base0)S.coachBase=base0;saveDB();render();});return;}
  if(act==="solve"||act==="adapt"||act==="levelup"||act==="bar"){
    var K=["profile","gear","programs","activeProgram","progSince","goals","coachBase","plannedWeekly","pcDismiss","pcTook","block","kit"],
      was=JSON.parse(JSON.stringify(K.reduce(function(o,k){o[k]=S[k]===undefined?null:S[k];return o;},{})));
    if(act==="levelup"){noteSetup();S.profile.level=f.fix.level;}
    /* The answer, and with it whatever the week needs for it, in the one tap. */
    if(act==="bar"){noteSetup();S.profile.bar=opt==="no"?"no":"yes";}
    var did=act==="solve"?applySolution(opt||f.fix.opt):adaptWeek();if(!did&&act!=="levelup"&&act!=="bar")return;
    var say=act==="bar"||act==="adapt"&&did.back?t(!did?"Noted. Your week already fits.":did.back?(did.eased?"Your earlier week is back, starting with easier weeks.":"Your earlier week is back."):did.built?"Your week is built for what you have.":"Your week fits what you have."):act==="levelup"?t(did?"Your week is rebuilt a step up. Your weights carry on from here.":"Your level is changed. Your own program stays as it is."):act==="adapt"?t("Your week fits your answers again."):optionSays(did)+". "+t(did.all?"Every muscle is covered now.":"Closer: your week is as good as that change makes it.");
    if(act==="solve"&&!did.all){var rest=checkPlans().filter(function(x){return x.id===id;})[0];if(rest){S.pcTook=S.pcTook||{};S.pcTook[id]=JSON.stringify(rest.sig);}}
    saveDB();render();
    toast(say,function(){K.forEach(function(k){if(was[k]===null&&k!=="gear")delete S[k];else S[k]=was[k];});saveDB();render();});return;}
  if(act==="step"){V.pcheck=false;askStep(f.fix.step);return;}
  if(act==="assess"){V.pcheck=false;pushNav();V.assess=true;V.asd=draftAgain();render();window.scrollTo(0,0);return;}
  var prog=split(),before={goals:JSON.parse(JSON.stringify(S.goals)),goal:S.profile.goal,eta:S.profile.goalEta,pace:S.profile.paceAt,
    days:prog?JSON.parse(JSON.stringify(prog.days)):null,dis:JSON.parse(JSON.stringify(S.pcDismiss||{})),took:JSON.parse(JSON.stringify(S.pcTook||{})),
    energy:S.energy?JSON.parse(JSON.stringify(S.energy)):null};
  var g=S.goals,w=lastWeight()||num(S.profile.weight),msg="";
  /* These fixes are built on the targets, which need a weight: ask for it, never assume one. */
  if(/^(targets|protein|carbs|learned|phasegoal)$/.test(act)&&!macroTargets()){openSheet("weigh");return;}
  if(act==="targets"){var m=macroTargets();g.kcal=m.kcal;g.p=m.p;g.c=m.c;g.f=m.f;msg=t("Your day is {n} kcal now.").replace("{n}",fmtN(m.kcal));}
  /* Protein or carbs up, the other two moved so the calories stay where they are. */
  else if(act==="protein"){g.p=macroTargets().p;g.c=Math.max(50,Math.round((g.kcal-g.p*4-g.f*9)/4));
    msg=t("Protein raised; carbs moved to keep your calories.");}
  else if(act==="carbs"){g.c=Math.round(w*3/5)*5;g.f=Math.max(Math.round(w*0.6),Math.round((g.kcal-g.p*4-g.c*4)/9));
    msg=t("Carbs raised; fat moved to keep your calories.");}
  /* What the log measured becomes the maintenance the targets are built on. */
  else if(act==="learned"){S.energy={kcal:f.fix.kcal,at:today()};var m4=macroTargets();g.kcal=m4.kcal;g.p=m4.p;g.c=m4.c;g.f=m4.f;
    msg=t("Your target is {k} kcal a day now, from your own log.").replace("{k}",fmtN(m4.kcal));}
  else if(act==="phasegoal"){S.profile.goal=f.fix.goal;var m2=macroTargets();g.kcal=m2.kcal;g.p=m2.p;g.c=m2.c;g.f=m2.f;
    msg=t(id==="goal-reached"?"Holding here: your targets are set to maintenance.":id==="goal-way"?"Your goal and your targets point the same way now.":"Goal and targets now match your program.");if(id!=="phase"){delete S.profile.paceAt;roadStart();}}
  else if(act==="balance"){var r=prog?rebalance(prog,S.profile,S.gear):{sets:0,added:0};
    msg=r.sets||r.added?evenSays(r.sets,r.added)
      :t("Nothing could be moved without making sessions longer.");}
  else return;
  rebase();
  var still=checkPlans().filter(function(x){return x.id===id;})[0];
  if(still){S.pcTook=S.pcTook||{};S.pcTook[id]=JSON.stringify(still.sig);}
  saveDB();render();
  toast(msg,function(){S.goals=before.goals;S.profile.goal=before.goal;
    [["goalEta",before.eta],["paceAt",before.pace]].forEach(function(x){if(x[1])S.profile[x[0]]=x[1];else delete S.profile[x[0]];});if(prog&&before.days)prog.days=before.days;
    S.pcDismiss=before.dis;S.pcTook=before.took;if(before.energy)S.energy=before.energy;else delete S.energy;saveDB();render();});}
/* The weekly check-in's changes (js/engine/checkin.js), each with Undo. A change made
   is left off the check-in for the rest of the week; "Not this week" closes it. */
function ckDid(kind){var ws=weekStartOf(today());
  if(!S.ckDid||S.ckDid.w!==ws)S.ckDid={w:ws,k:[]};
  if(S.ckDid.k.indexOf(kind)<0)S.ckDid.k.push(kind);}
function ckApply(kind){
  var c=checkinOpen(),x=c&&c.changes.filter(function(y){return y.kind===kind;})[0];if(!x)return;
  var snap=JSON.parse(JSON.stringify({profile:S.profile,goals:S.goals,programs:S.programs,activeProgram:S.activeProgram,
    deload:S.deload||null,block:S.block||null,ckDid:S.ckDid||null}));
  var msg="";
  if(kind==="days"){
    targetsFollow(function(){setDays(x.to);});
    buildPlan();msg=t("A {n}-day week is built for you. It is on the Training page.").replace("{n}",x.to);}
  else if(kind==="kcal"){
    /* The step comes off or goes on carbohydrate; protein and fat stay. */
    S.goals.kcal=x.to;S.goals.c=Math.max(0,Math.round(num(S.goals.c)+x.by/4));S.profile.paceAt=today();
    msg=t("Daily target now {k} kcal.").replace("{k}",fmtN(x.to));}
  else if(kind==="deload"){
    var dl=S.deload=S.deload||{};dl.until=addDaysISO(today(),6);dl.last=today();delete dl.snooze;
    if(S.block)restartAfter(dl.until);
    msg=t("Lighter week on. Your next workouts have fewer sets and lighter suggestions.");}
  else if(kind==="balance"){
    var sp=split();if(!sp)return;
    var r=rebalance(sp,S.profile,S.gear);
    msg=r.sets||r.added?evenSays(r.sets,r.added)
      :t("Nothing could be moved without making sessions longer.");}
  else if(kind==="steps"){S.goals.steps=x.to;msg=t("Step goal now {n}.").replace("{n}",fmtN(x.to));}
  /* The eating, not the target: to the meal plan, where it is built to the target. */
  else if(kind==="eat"||kind==="protein"){ckDid(kind);saveDB();
    if(V.tab!=="food"){resetNav();V.tab="food";}pushNav();V.fplan="plan";V.smeal=null;V.pslot=null;V.pimport=false;render();window.scrollTo(0,0);return;}
  ckDid(kind);rebase();saveDB();render();
  toast(msg,function(){
    ["profile","goals","programs","activeProgram"].forEach(function(k){S[k]=snap[k];});
    if(snap.deload)S.deload=snap.deload;else delete S.deload;
    if(snap.block)S.block=snap.block;else delete S.block;
    if(snap.ckDid)S.ckDid=snap.ckDid;else delete S.ckDid;
    saveDB();render();});}

/* The month's changes (js/engine/monthly.js): each made with its one tap, Undo where it
   changes the plan; the ones that open a screen open it. */
function moDid(kind){var m=lastMonth(today());
  if(!S.moDid||S.moDid.m!==m)S.moDid={m:m,k:[]};
  if(S.moDid.k.indexOf(kind)<0)S.moDid.k.push(kind);}
function moApply(kind){
  /* From the card in its first days, or from the chat's "How was my month?" any day. */
  var r=monthlyOpen()||monthlyNow(lastMonth(today())),x=r&&r.changes.filter(function(y){return y.kind===kind;})[0];if(!x)return;
  if(kind==="weigh"){moDid(kind);saveDB();openSheet("weigh");return;}
  if(kind==="food"){moDid(kind);saveDB();resetNav();V.tab="food";render();window.scrollTo(0,0);return;}
  if(kind==="reassess"){moDid(kind);saveDB();pushNav();V.assess=true;V.asd=draftAgain();render();window.scrollTo(0,0);return;}
  var snap=JSON.parse(JSON.stringify({profile:S.profile,goals:S.goals,programs:S.programs,activeProgram:S.activeProgram,moDid:S.moDid||null})),msg="";
  if(kind==="days"){
    targetsFollow(function(){setDays(x.to);});
    buildPlan();msg=t("A {n}-day week is built for you. It is on the Training page.").replace("{n}",x.to);}
  else if(kind==="emphasis"){
    S.profile.goals2=goalsOf(S.profile).slice(1).concat([x.add]);
    buildPlan();msg=t("Your week is rebuilt: your days now take turns between your goals.");}
  moDid(kind);rebase();saveDB();render();
  toast(msg,function(){["profile","goals","programs","activeProgram"].forEach(function(k){S[k]=snap[k];});
    if(snap.moDid)S.moDid=snap.moDid;else delete S.moDid;saveDB();render();});}

/* The coach's insights: act on one, or set it aside for two weeks. Taking a lighter
   week also quiets the insight that asked for it until well after the week ends. */
function coachSetAside(id,days){S.coachDismiss=S.coachDismiss||{};S.coachDismiss[id]=addDaysISO(today(),days);}
function coachFix(id){
  var c=coachNow().filter(function(x){return x.id===id;})[0];if(!c)return;
  var act=coachAct(c);
  if(act==="deload"){
    var dlBefore=JSON.parse(JSON.stringify(S.deload||{})),disBefore=JSON.parse(JSON.stringify(S.coachDismiss||{})),
        blBefore=S.block?JSON.parse(JSON.stringify(S.block)):null;
    var dl=S.deload=S.deload||{};dl.until=addDaysISO(today(),6);dl.last=today();delete dl.snooze;
    /* A training block starts again after it, as from the Train page's card. */
    if(S.block)restartAfter(dl.until);
    coachSetAside(id,14);saveDB();render();
    toast(t("Lighter week on. Your next workouts have fewer sets and lighter suggestions."),function(){
      S.deload=dlBefore;S.coachDismiss=disBefore;if(blBefore)S.block=blBefore;saveDB();render();});return;}
  if(act==="balance"){
    var prog=split();if(!prog)return;
    var daysBefore=JSON.parse(JSON.stringify(prog.days)),disB=JSON.parse(JSON.stringify(S.coachDismiss||{}));
    var r=rebalance(prog,S.profile,S.gear);rebase("train");coachSetAside(id,14);saveDB();render();
    toast(r.sets||r.added?evenSays(r.sets,r.added)
      :t("Nothing could be moved without making sessions longer."),function(){prog.days=daysBefore;S.coachDismiss=disB;saveDB();render();});
    return;}
  if(act==="program"){coachSetAside(id,14);saveDB();toPlan("train","program");return;}
  coachSetAside(id,28);saveDB();render();}
/* A meal plan built from the daily targets, opened on the same review an imported
   plan gets: every food and amount can be changed before it is used. */
function openMealPlan(prefs){
  loadFoods(function(){
    if(!FOODDB||!FOODDB.length){toast(t("The food list did not open. Check the connection and try again."));return;}
    V.assess=false;V.pcheck=false;resetNav();V.tab="food";
    /* Food, the plan, the review: back from each is the one before. */
    V.fplan=V.meal=V.pitem=V.smeal=V.pslot=null;V.pimport=false;pushNav();V.fplan="plan";pushNav();
    /* Read once the food database is in: the log's foods are looked up in it. */
    Object.assign(prefs,ownFood());
    V.pimport=true;V.pgen=prefs;V.pitext="";V.ptargets=null;
    makeReview();
    render();window.scrollTo(0,0);});}

/* What this module answers. app.js calls register() once, at boot, in the order
   the branches are tried in (see registry.js). */
ACT.smartoff=function(){smartStop().then(function(){toast(t("Smart coach off. The download is removed."));});};
/* A number screen (age, height, weight): what stops Next, said under the field. */
function numWhy(a,s){
  if(s==="preg"){var pd=(a.preg||{}).due,pn=pd?Math.round((Date.parse(pd)-Date.parse(today()))/864e5):-99;return !pd?t("Pick the date to go on."):pn<-21||pn>290?t("A date in the next nine months."):"";}
  if(s==="birth"){var bd=(a.birth||{}).at,dd=bd?Math.round((Date.parse(today())-Date.parse(bd))/864e5):-1;return !bd?t("Pick the date to go on."):dd<0||dd>365?t("A date in the last year."):"";}
  if(s==="sex"){var age=num(a.age);if(!a.sex)return t("Choose male or female to go on.");return age>=13&&age<=95?"":t("Age: 13 to 95.");}
  if(s==="height"){var cm=num(a.height);return cm>=120&&cm<=230?"":t(hInches()?"Height: 48 to 90 inches.":"Height: 120 to 230 cm.");}
  if(s==="goal")return a.goal?"":t("Choose a goal to go on.");
  /* What keeps them safe is not skipped. */
  if(s==="older"){var sy=a.steady||{};return (forTrain(a)&&(sy.chair==null||sy.fall==null))||(!a.add||forFood(a))&&sy.lost==null?t("Answer yes or no to go on."):"";}
  if(s==="medicine"&&(a.conds||[]).indexOf("diabetes")>=0&&(a.medi||{}).sugar==null)return t("Answer yes or no to go on.");
  if(s==="medicine"){var pg=(a.medi||{}).protein;if(!pg)return "";
    /* Kidneys: 1.5 g per kg is past what is given even on dialysis; more is a slip of the finger. */
    var hi=num(a.weight)>0?Math.max(40,Math.min(200,Math.round(num(a.weight)*1.5/5)*5)):200;
    return num(pg)>=20&&num(pg)<=hi?"":t("Protein: 20 to {n} g a day, or leave it empty.").replace("{n}",hi);}
  if(s==="weight"){var kg=num(a.weight);return kg>=30&&kg<=300?"":t("Weight: {a} to {b}.").replace("{a}",fmtW(30)).replace("{b}",fmtW(300));}
  return "";}
/* The next question, or the one before (motion.js stepTo). */
function slideAs(dir){stepTo(dir,"#app .as",function(){render();window.scrollTo(0,0);});}
/* The pause between a single choice's tap and the next question: long enough to see it picked. */
var autoT=0,AUTO_MS=280;
function register(){
  /* The assessment, from Explore, Home or Profile: a fresh draft from what is saved. */
  key("setup",function(){if(V.sheet)closeSheet();pushNav();V.assess=true;V.asd=draftAgain();
    /* Not set up, and the welcome already seen: straight to the first question. */
    if(!S.onboarded&&S.prefs.welcomed)V.asd.step=1;
    render();window.scrollTo(0,0);return;});
  /* Bring up's folds stay as they were left (owner, 21 Dec: upper chest ticked and then
     unticked closed the whole list): "Parts of a muscle" and the muscle row open are
     remembered when opened or closed by hand, not read from what is picked. toggle does
     not bubble: heard on the way down. */
  document.addEventListener("toggle",function(ev){var d=ev.target;if(!V.asd||!d||!d.classList)return;
    if(d.classList.contains("asparts-d"))V.asd.fparts=d.open;
    else if(d.classList.contains("asfm-d")&&d.dataset.m){if(d.open)V.asd.fopen=d.dataset.m;else if(V.asd.fopen===d.dataset.m)V.asd.fopen=null;}},true);
  /* The welcome's cards: the dot of the one in view (only the dots change). */
  document.addEventListener("scroll",function(ev){var el=ev.target;
    if(!el||!el.classList||!el.classList.contains("wel-track"))return;
    var w=el.clientWidth||1,i=Math.round(Math.abs(el.scrollLeft)/w);
    if(i===V.welAt)return;V.welAt=i;
    [].forEach.call(document.querySelectorAll("#app .wel-dots i"),function(d,k){d.classList.toggle("on",k===i);});},true);
  on(function(D){return D.as!==undefined&&V.asd;},function(D){var ap=D.as.split("|"),af=ap[0],av=ap[1];
    V.asd[af]=/^(days|xdays|mins|meals|sleep)$/.test(af)?num(av):af==="powder"?av==="1":af==="style"?styleToggle(V.asd.style,av):av;
    /* Food only offers the goals that change how you eat: another one becomes its nearest, "Stay fit". */
    if(af==="use"){V.asd.split=null;if(av==="food"&&!/^(lose|recomp|gain|maintain)$/.test(V.asd.goal))V.asd.goal="maintain";}
    /* A number of days other than the fixed days picked lets the fixed days go. */
    if(af==="days"&&(V.asd.wd||[]).length>=2&&V.asd.wd.length!==num(av))V.asd.wd=[];
    /* A different goal, level, week or kit can change which splits are on offer. */
    if(/^(goal|level|days|gear)$/.test(af))V.asd.split=null;
    /* "Something else": what you have is picked on the next screen, from nothing. */
    if(af==="gear"){V.asd.gx=av==="custom";V.asd.kit=av==="custom"?(V.asd.kit||[]):null;V.asd.kq="";}
    /* The main goal is not also one of the others. */
    if(af==="goal"&&V.asd.goals2)V.asd.goals2=V.asd.goals2.filter(function(k){return k!==av;});
    render();
    /* A page's one choice, tapped: the pick shows, then the next question (owner, 20 Dec, as
       the other app does it). Not if the page changed in the meantime. */
    if(AUTO[af]){var at=V.asd.step,ad=V.asd;clearTimeout(autoT);
      autoT=setTimeout(function(){if(V.assess&&V.asd===ad&&ad.step===at&&!V.sheet)asNext();},AUTO_MS);}
    return;});
  /* The goal list: the first picked is the main goal, up to two more (views/assess.js). */
  on(function(D){return D.asgoal!==undefined&&V.asd;},function(D){
    var k=D.asgoal,a=V.asd,list=goalsOf({goal:a.goal,goals2:a.goals2}),at=list.indexOf(k);
    if(!GOALS[k])return;
    if(at>0)list.splice(at,1);
    else if(at===0){if(list.length<2)return;list.shift();}
    else if(EXTRA_OK.indexOf(k)<0){
      /* A calories goal: main, in place of the main one if that is one too. */
      if(EXTRA_OK.indexOf(list[0])<0)list[0]=k;else{list.unshift(k);if(list.length>EXTRA_MAX+1)list.pop();}}
    else{if(list.length>EXTRA_MAX){toast(t("Up to three goals. Take one off first."));return;}list.push(k);}
    var main=list.filter(function(g){return EXTRA_OK.indexOf(g)<0;})[0]||list[0];
    a.goal=main;a.goals2=list.filter(function(g){return g!==main;});
    a.split=null;render();return;});
  /* "None of these" on a list to tick (views/assess.js mlist): the list emptied. */
  on(function(D){return D.asnone!==undefined&&V.asd;},function(D){if(D.asnone==="women"){var W=V.asd;W.conds=(W.conds||[]).filter(function(c){return !/^(pregnancy|postpartum|pelvic)/.test(c);});W.focus=(W.focus||[]).filter(function(f){return f!=="Core.pf";});W.split=null;render();return;}
    if(/^(health|conds|bsigns|faults|focus)$/.test(D.asnone)){V.asd[D.asnone]=[];if(D.asnone==="focus")V.asd.split=null;render();}return;});
  /* A muscle's chip (views/assess.js focus): on when it or any part of it is picked; a tap
     picks the whole of it, or takes it and its parts off. */
  on(function(D){return D.asfm!==undefined&&V.asd;},function(D){var m=D.asfm,ml=V.asd.focus||(V.asd.focus=[]);
    var had=ml.filter(function(x){return x===m||x.indexOf(m+".")===0&&!(x==="Core.pf"&&V.asd.sex==="f");});
    if(had.length)V.asd.focus=ml.filter(function(x){return had.indexOf(x)<0;});else ml.push(m);
    V.asd.fopen=m;V.asd.split=null;render();return;});
  on(function(D){return D.asm!==undefined&&V.asd;},function(D){var mp=D.asm.split("|"),f=mp[0],v=f==="wd"?num(mp[1]):mp[1];
    var ml=V.asd[f]||(V.asd[f]=[]),mi=ml.indexOf(v);
    /* Focus: up to three muscles, any of their parts; a whole muscle and its parts
       replace one another (js/data/parts.js). */
    if(f==="focus"){var mu=String(v).split(".")[0];V.asd.fopen=mu;
      if(mi<0&&focusMuscles(ml).indexOf(mu)<0&&focusMuscles(ml).length>=FOCUS_MAX){toast(t("Up to three muscles. Take one off first."));return;}
      if(mi<0)for(var fi=ml.length-1;fi>=0;fi--){var fx=ml[fi];if(v===mu?fx.indexOf(mu+".")===0:fx===mu)ml.splice(fi,1);}
      mi=ml.indexOf(v);}
    if(f==="goals2"&&mi<0&&ml.length>=EXTRA_MAX){toast(t("Up to two more goals. Take one off first."));return;}
    if(mi>=0)ml.splice(mi,1);else ml.push(v);
    /* One of the three at a time: expecting, further on, or already had the baby. */
    if(f==="conds"&&mi<0&&/^(pregnancy|postpartum)/.test(v))V.asd.conds=ml=ml.filter(function(c){return c===v||!/^(pregnancy|postpartum)/.test(c);});
    /* Fixed days set how many: two or more picked are the week. */
    if(f==="wd"&&ml.length>=2)V.asd.days=Math.min(6,ml.length);
    if(f==="wd"&&ml.length>6){ml.splice(ml.indexOf(v),1);toast(t("Six days at most: keep one for rest."));return;}
    if(f==="wd"||f==="nolift"||f==="focus"||f==="goals2")V.asd.split=null;
    render();return;});
  /* Every lift the search found, left out at once, or put back. */
  on(function(D){return D.asnlall&&V.asd;},function(){var a=V.asd,f=liftFind(a.nq),no=a.nolift||[],all=f.every(function(n){return no.indexOf(n)>=0;});
    a.nolift=no.filter(function(n){return f.indexOf(n)<0;}).concat(all?[]:f);a.split=null;render();return;});
  on(function(D){return D.asnext&&V.asd;},function(){/* Twice, quickly: the question that came up was never seen. */
    if(V.asAt&&Date.now()-V.asAt<280)return;V.asAt=Date.now();clearTimeout(autoT);asNext();return;});
  function asNext(){
    var a=V.asd;
    /* Leaving the first run's welcome for the questions: a reopened app starts on them. */
    if(STEPS[a.step]==="intro"){V.welAt=0;if(!S.onboarded&&!S.prefs.welcomed){S.prefs.welcomed="plan";saveDB();}}
    /* What stops Next is said under the fields it is about, and they are marked (WP-6
       item 3). Nothing is focused for them: the keypad would cover what was said. */
    var cur=STEPS[a.step],bad=numWhy(a,cur);
    if(bad){a.err=bad;a.bad=[cur==="sex"?"age":cur==="medicine"?"protein":cur];render();return;}
    a.err="";a.bad=[];
    /* An answer changed on the way back takes with it what stood on it. */
    tidy(a,profileOf(a));
    /* "Something else" with nothing picked is bodyweight only. */
    if(cur==="gearx"&&a.gear==="custom"&&!(a.kit||[]).length){a.gear="bw";a.kit=null;a.bar="no";a.gx=false;}
    /* One question on its own (a coach card's button, setupstep): its screens, then the plan. */
    a.step=a.only&&onlyLast(a)?STEPS.indexOf("result"):nextStep(a,1);
    if(STEPS[a.step]==="result"&&!S.onboarded&&!a.done){firstBuild(a);return;}
    slideAs(1);
    if(STEPS[a.step]==="result"&&!FOODDB)loadFoods(function(){render();});}
  /* The welcome's other way on: a plan of their own, copied in (views/timport.js). */
  key("welimport",function(){S.prefs.welcomed="import";saveDB();V.assess=false;V.asd=null;resetNav();V.tab="train";V.train="days";V.tdate=null;
    render();window.scrollTo(0,0);V.tp=null;V.tierr="";V.tibusy=false;openSheet("timport");return;});
  /* Invited by a coach: their message is pasted, and read (js/ui/team.js). */
  key("welinv",function(){V.sheet=null;V.assess=false;V.asd=null;resetNav();V.pset=false;V.tab="profile";V.team={p:"paste",inv:1};render();window.scrollTo(0,0);teamLib(function(){render();});return;});
  /* Not set up, on the Today card: set aside for a week (todayPlan); Coach keeps it. */
  key("setuplater",function(){var b=S.setupLater;S.setupLater=addDaysISO(today(),7);saveDB();render();
    toast(t("Set aside for a week. The assessment is in Profile any time."),function(){if(b)S.setupLater=b;else delete S.setupLater;saveDB();render();});return;});
  on(function(D){return D.asback&&V.asd;},function(){clearTimeout(autoT);var a=V.asd;
    /* One question on its own: back from the plan is the question; back from the question is out. */
    if((a.add||a.again)&&nextStep(a,-1)<=0){goBack();return;}
    if(a.only){var g=(GROUP_OF[a.only]||[a.only]).filter(function(x){return shown(x,a);}),gi=g.indexOf(STEPS[a.step]);
      if(STEPS[a.step]==="result"){a.step=STEPS.indexOf(g[g.length-1]);slideAs(-1);}
      else if(gi>0){a.step=STEPS.indexOf(g[gi-1]);slideAs(-1);}
      else goBack();return;}
    a.step=nextStep(a,-1);slideAs(-1);return;});
  on(function(D){return D.assplit&&V.asd;},function(D){V.asd.split=D.assplit;render();return;});
  key("setuse",function(D){setUse(D.setuse);return;});
  key("aslo",function(D,elo){var A=V.asd;if(!A)return;A.lo=A.lo||{};var was=A.lo[D.aslo];
    var turn=function(){if(was)delete A.lo[D.aslo];else A.lo[D.aslo]=1;render();},lb=elo.parentElement;
    /* The rest of a long list opens where its button stood; closed, the page is at that list's top again, seen to come in. */
    if(was||!lb)turn();else foldBox(lb,function(){return null;},turn);
    /* Closed from its end: back to the top of that list, not left somewhere further down the page. */
    if(was){var el=document.querySelector('#app [data-k="lk:'+D.aslo.slice(2)+'"]')||document.querySelector('#app [data-aslo="'+D.aslo+'"]'),sq=document.querySelector("#app .as-sq"),y=el&&el.getBoundingClientRect().top-(sq?sq.offsetHeight+16:16);
      if(el&&y<0)window.scrollBy(0,y);
      if(!isReduced())showIn(document.getElementById("app"),300);}
    return;});
  key("asb",function(D){var A=V.asd,x=D.asb.split("|"),w=x[2]||"birth";if(!A)return;(A[w]=A[w]||{})[x[0]]=x[1];render();return;});
  key("asuse",function(){made("assess",t("Your answers"),useAssessment);
    /* The plan their coach built is waiting: it is next, now that there are answers to judge it by. */
    if(S.invited){delete S.invited;saveDB();var hp=(S.helpers||[]).slice(-1)[0];
      /* Live: their trainer is told by itself. Else it is theirs to send, on the page that has the button. */
      if(hp&&hp.lv&&!hp.wait)toast(t("Your plan is ready. {x} gets your answers and can adjust it.").replace("{x}",hp.to||t("Your trainer")));
      else if(hp){V.assess=false;V.asd=null;resetNav();V.pset=false;V.tab="profile";V.team={p:"mine"};render();window.scrollTo(0,0);teamLib(function(){render();});}}
    return;});
  key("ckdo",function(D){made("checkin:"+D.ckdo,t("Your weekly check-in"),function(){ckApply(D.ckdo);});return;});
  key("modo",function(D){made("monthly:"+D.modo,t("Your monthly review"),function(){moApply(D.modo);});return;});
  key("mook",function(){var m=lastMonth(today()),before=S.moDone;S.moDone=m;saveDB();render();
    toast(t("Done for the month."),function(){if(before)S.moDone=before;else delete S.moDone;saveDB();render();});return;});
  /* The stress follow-up (views/coach.js stressCard): what they say now is kept; when it
     is no longer the reason for a light week, the week built for them is built again,
     with Undo; still high, the coach asks again in four weeks. */
  key("stressask",function(){V.stressAsk=true;render();return;});
  /* Still stressed: the week stays light, the card leaves the list, the date stands. */
  key("stresskeep",function(){var was=S.profile.stressOk;S.profile.stressOk=today();saveDB();render();
    var on=followOn(S.profile);
    toast(t("Kept light. I'll ask again on {d}.").replace("{d}",on?pretty(on):""),function(){
      if(was)S.profile.stressOk=was;else delete S.profile.stressOk;saveDB();render();});return;});
  key("stressnow",function(D){var ps=D.stressnow.split("|"),f=ps[0],v=ps[1];
    var before=JSON.parse(JSON.stringify({profile:S.profile,programs:S.programs,activeProgram:S.activeProgram}));
    if(f==="stress")S.profile.stress=v;else S.profile.sleep=num(v);
    var msg;
    if(lightOnPurpose(S.profile)){S.profile.stressAt=today();S.profile.stressOk=today();V.stressAsk=false;
      msg=t("Noted. Your week stays light; I'll ask again in four weeks.");}
    else{delete S.profile.stressAt;delete S.profile.stressOk;V.stressAsk=false;
      var sp=split(),built=sp&&sp.from==="built";
      if(built)buildPlan();
      msg=t(built?"Good to hear. Your week is built again for full recovery.":"Good to hear. The volume checks are back on.");}
    saveDB();render();
    toast(msg,function(){S.profile=before.profile;S.programs=before.programs;S.activeProgram=before.activeProgram;saveDB();render();});return;});
  /* What got in the way last week (ui/checkin.js ckWhy), kept by week; "" takes it back. */
  has("ckwhy",function(D){var ws=weekStartOf(today());S.ckWhy=S.ckWhy||{};
    if(D.ckwhy)S.ckWhy[ws]=D.ckwhy;else delete S.ckWhy[ws];
    /* Only the last couple of months are kept: older answers say nothing about now. */
    Object.keys(S.ckWhy).forEach(function(k){if(k<addDays(ws,-56))delete S.ckWhy[k];});
    saveDB();render();return;});
  /* The assessment, opened at one step (a check-in's strategy, the squat check again). */
  /* A coach card's button (owner, 19 Dec: "Fit the week to my time" made him go through the
     whole assessment): that one question on its own, then the plan it gives, to use or not. */
  key("setupstep",function(D){askStep(D.setupstep);return;});
  key("ckok",function(){S.ckDone=weekStartOf(today());saveDB();render();return;});
  key("astrain",function(){V.assess=false;V.pcheck=false;resetNav();V.tab="train";V.train="days";V.tdate=null;render();window.scrollTo(0,0);return;});
  key("asfoods",function(){loadFoods(function(){render();});return;});
  key("asopt",function(D){var a=V.asd,o=a&&takeOption(a,D.asopt);if(!o)return;render();
    toast(optionSays(o)+". "+t(o.all?"Every muscle is covered now.":"Closer: your week is as good as that change makes it."));return;});
  key("asfood",function(){V.assess=false;V.pcheck=false;resetNav();V.tab="food";V.train="days";V.fdate=null;render();window.scrollTo(0,0);return;});
  /* The plan check: open it, fix a finding, keep one as it is, look at kept ones again. */
  key("pcopen",function(D){toPlan("ai");V.advall=true;render();
    /* From an alert elsewhere: its own card, in view (3.77). */
    var c=D.pcopen&&D.pcopen!=="1"&&document.querySelector('#app [data-k="pc:'+D.pcopen+'"]');if(c)c.scrollIntoView({block:"center"});return;});
  /* Coach AI's advice: the most important thing, or all of it. */
  key("advall",function(D){V.advall=D.advall==="1";render();return;});
  key("pcfix",function(D){var f=checkPlans().filter(function(x){return x.id===D.pcfix;})[0];if(f)made(f.id,f.title,function(){pcFix(D.pcfix,D.opt);});return;});
  key("learnyes",function(D){learnSay(D.learnyes,true);return;});
  key("learnno",function(D){learnSay(D.learnno,false);return;});
  /* The chat's own question, answered with a tap (answers/ans-training.js askBack): said as their words. */
  key("rztell",function(D,el){var r=D.rztell.split("|");tell(r[1],r[2]);saveDB();if(!V.coach)V.coach="compact";
    sendText(t(r[0]==="scale"?"why is my weight not moving?":"why isn't it going up?"),fromEl(el),el&&el.textContent||"");return;});
  /* "Which of these do you mean?": the meaning picked is answered, and remembered (answers/mean.js). */
  key("chatmean",function(D,el){var from=fromEl(el),r=D.chatmean.split("|");if(!V.coach&&!V.chat)V.coach="compact";
    loadChat().then(function(c){loadFoods(function(){c.meant(r[1],r[0]);saveDB();render();land(from);toEnd();});});return;});
  key("notit",function(D){var r0=JSON.parse(JSON.stringify(S.reason||null));tell("no:"+D.notit);saveDB();render();
    toast(t("Noted. I will look for another reason."),function(){if(r0)S.reason=r0;else delete S.reason;saveDB();render();});return;});
  key("pckeep",function(D){var fk=checkPlans().filter(function(x){return x.id===D.pckeep;})[0];
    /* A change made by hand, kept: it becomes the plan the coach measures from. */
    if(fk&&/^drift-/.test(fk.id)){var bk=JSON.parse(JSON.stringify(S.coachBase||null));rebase(fk.id==="drift-train"?"train":"food");saveDB();render();
      toast(t("Kept: the coach plans from it now."),function(){S.coachBase=bk;saveDB();render();});return;}
    /* Behind the road and kept: the later date is the plan from here. */
    if(fk&&fk.id==="road"&&keepLater())return;
    if(fk){var unsay=heard(fk.id,fk.area,false);S.pcDismiss=S.pcDismiss||{};S.pcDismiss[fk.id]=JSON.stringify(fk.sig);saveDB();render();
      toast(t("Kept as it is."),function(){unsay();delete S.pcDismiss[fk.id];saveDB();render();});}return;});
  key("pcreset",function(){S.pcDismiss={};S.coachDismiss={};saveDB();render();return;});
  key("cofix",function(D){var c=coachNow().filter(function(x){return x.id===D.cofix;})[0],w=c&&words(c);made("coach:"+(c?c.kind:""),w?w[0]:"",function(){coachFix(D.cofix);});return;});
  /* Ask the coach (js/ui/views/chat.js): open the conversation, ask a suggestion or what
     was typed, clear it with Undo. */
  /* "Ask me anything" opens it ready to type: the field takes focus inside the tap, which
     is what lets a phone raise its keyboard. */
  /* The conversation is the floating Coach's panel (js/ui/coachfab.js), over the screen
     it was opened from: no route changes, so closing it is back where you were. */
  key("chat",function(D){V.coach=D.chat==="ask"?"compact":"full";render();
    if(D.chat==="ask"){var q=document.getElementById("chatq");if(q){try{q.focus({preventScroll:true});}catch(e){q.focus();}}}
    return;});
  key("coachopen",function(D,el){var lb=ledBy();if(lb){dispatchTap({team:"chat:"+lb.id},el,{},{typingAsk:false});return;}if(V.sheet)closeSheet();V.coach="compact";render();return;});
  key("coachclose",function(){closeCoach(render);return;});
  key("chatsay",function(D,el){if(!V.coach)V.coach="compact";sendText(D.chatsay,fromEl(el),el&&el.textContent||"");return;});
  /* A long press on an exchange (js/ui/chatgest.js): copy it, or delete it with Undo. */
  key("msgcopy",function(D){var tx=msgText(D.msgcopy);closeMenu();
    var ok=function(){toast(t("Copied."));};
    try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(tx).then(ok,function(){copyOld(tx);ok();});return;}}catch(e){}
    copyOld(tx);ok();return;});
  /* Not what I asked: the question kept for the owner to send on (S.missed, newest last,
     200 at most); the link becomes its thanks, that element alone. */
  key("chatmiss",function(D,el){var m=findMsg(D.chatmiss);if(!m||m.miss)return;
    /* Kept already, as a miss the coach knew it had (chat.js ask): marked as the
       person's own word, not kept twice. */
    var ls=Array.isArray(S.missed)?S.missed:[],had=m.missKept?ls.filter(function(x){return x.q===String(m.q||"").slice(0,300)&&x.how==="auto";}).pop():null;
    if(had)had.how="user";
    else S.missed=ls.concat([{q:String(m.q||"").slice(0,300),id:String(m.id||""),at:Date.now(),lang:m.lang==="ar"?"ar":"en",how:"user"}]).slice(-200);
    m.miss=1;saveDB();
    var p=document.createElement("p");p.className="chat-missd";p.textContent=t("Kept, thanks. Try saying it another way, or tap a question below.");
    if(el&&el.parentNode)el.parentNode.replaceChild(p,el);return;});
  /* The kept misses as a file (C-10): what was said, what it was answered as, the
     language, when, and whether the person marked it. Made on the phone; nothing is sent. */
  key("missexport",function(){
    var items=(Array.isArray(S.missed)?S.missed:[]).map(function(x){return {say:x.q,answeredAs:x.id,lang:x.lang,at:new Date(num(x.at)).toISOString(),marked:x.how!=="auto"};});
    var blob=new Blob([JSON.stringify({app:"bunyan",kind:"coach-misses",version:VERSION,exported:new Date().toISOString(),items:items},null,1)],{type:"application/json"});
    var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="bunyan-coach-misses-"+today()+".json";
    document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},0);
    toast(t("Exported. The file is on this phone; send it on when you like."));return;});
  /* The smart coach (js/ui/smartcoach.js): a question the rules missed, tried again by
     the model; the setting's buttons. */
  key("smarttry",function(D){var m0=findMsg(D.smarttry);if(!m0||!isReady()||m0.id==="safety"||isSafety(m0.qq||m0.q))return;
    var m={q:m0.qq||m0.q,id:"smart",at:Date.now(),b:[{p:""}],acts:[],lang:m0.lang,pending:true};
    S.chat=(S.chat||[]).concat([m]);saveDB();render();toEnd();
    runSmart(m,saveDB,function(){render();toEnd();});return;});
  key("smartsay",function(D){var m0=findMsg(D.smartsay);if(!m0||!isReady()||m0.id==="safety"||m0.safety||isSafety(m0.qq||m0.q))return;
    var m={q:m0.qq||m0.q,id:"smart",re:m0.at,at:Date.now(),b:[{p:""}],acts:[],lang:m0.lang,pending:true};
    S.chat=(S.chat||[]).concat([m]);saveDB();render();toEnd();
    runSmart(m,saveDB,function(){render();toEnd();});return;});
  key("smarton",function(){smartStart(smartState().size);return;});
  key("smartsize",function(D){if(/^(small|better)$/.test(D.smartsize)){smartState().size=D.smartsize;render();}return;});
  key("smartoff",function(){askConfirm({title:t("Turn off the smart coach?"),icon:"trash",
    body:t("The model is removed from this phone. The coach answers as before; turn it on again any time."),cta:t("Turn off and remove"),act:"smartoff",danger:true});return;});
  key("misscopy",function(){
    var tx=(S.missed||[]).map(function(x){return x.q+"  →  "+x.id;}).join("\n");
    var ok=function(){toast(t("Copied."));};
    try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(tx).then(ok,function(){copyOld(tx);ok();});return;}}catch(e){}
    copyOld(tx);ok();return;});
  key("missclear",function(D,el){var before=S.missed||[];S.missed=[];saveDB();
    var sec=el&&el.closest&&el.closest(".chh-miss");if(sec)sec.remove();
    toast(t("Cleared."),function(){S.missed=before;saveDB();render();});return;});
  key("msgdel",function(D){closeMenu();var before=S.chat||[],at=+D.msgdel;
    S.chat=before.filter(function(m){return !(m&&m.at===at);});saveDB();render();
    toast(t("Deleted."),function(){S.chat=before;saveDB();render();});return;});
  key("coachsize",function(D){V.coach=D.coachsize==="full"?"full":"compact";render();return;});
  /* The food database loads first (from the cache, offline): swaps and food facts
     answer from it. */
  /* The live reading's chips (js/ui/liveread.js): a chip opens its alternatives, one
     tapped rewrites the field. Only the reading row changes. */
  key("readchip",function(D){openChip(D.readchip);return;});
  key("readalt",function(D){pickAlt(D.readalt);return;});
  key("chatq",function(D,el){var from=fromEl(el);if(!V.coach)V.coach="compact";
    /* One of the nearest questions, instead of what was typed: the field is cleared. */
    if(el&&el.classList&&el.classList.contains("rd-near")){var qf=document.getElementById("chatq");if(qf)qf.value="";clearRead();}
    Promise.all([loadChat(),langReady("",D.chatl)]).then(function(){loadFoods(function(){ask("",D.chatq,D.chatl);saveDB();render();land(from);toEnd();});});return;});
  key("chatsend",function(){chatSend();return;});
  /* A request in the chat (js/ui/agent.js): Add it runs the action the way its screen
     does (js/ui/handlers/actions.js) and the row turns to done, with Undo for the
     session; Not now leaves everything as it is. Only that row changes. */
  key("agok",function(D){var m=findMsg(D.agok);if(!m||!m.ag||m.ag.s!=="confirm")return;
    /* The plan is a trainer's to change (js/engine/role.js). */
    if(ledBy()&&ACTS.test(m.ag.act)){V.coach=null;openSheet("led",{});return;}
    /* A confirmed move to another screen (the plan rebuilt for other kit): the same
       sequence as one that runs at once. */
    if(/^(app\.go|plan\.gear)$/.test(m.ag.act)){goAfter(m);return;}
    loadFoods(function(){
      var ok=holdCoach(function(){return perform(m.ag.act,m.ag.p,m.at);});
      m.ag.s=ok?"applied":"failed";saveDB();render();});return;});
  /* Something the person told the coach to do that runs at once (js/ui/agent.js
     planCommand). A setting keeps the panel open, with Undo. Going somewhere (and the
     workout's buttons) is said first: the answer shows for a beat, the panel closes
     back into its button, and only then does the page move, with its own rise, so the
     change never looks like a jump. */
  key("agrun",function(D){var m=findMsg(D.agrun);if(!m||!m.ag||m.ag.s!=="confirm"||!m.ag.run)return;
    if(ledBy()&&ACTS.test(m.ag.act)){V.coach=null;openSheet("led",{});return;}
    var go=/^(app\.go|workout\.|rest\.|plan\.gear)/.test(m.ag.act);
    if(go){goAfter(m);return;}
    m.ag.s="applied";saveDB();
    if(!holdCoach(function(){return perform(m.ag.act,m.ag.p,m.at);}))m.ag.s="failed";
    saveDB();render();toEnd();return;});
  key("agno",function(D){var m=findMsg(D.agno);if(!m||!m.ag||m.ag.s!=="confirm")return;
    m.ag.s="declined";saveDB();render();return;});
  key("agundo",function(D){var m=findMsg(D.agundo);if(!m||!m.ag||m.ag.s!=="applied")return;
    if(holdCoach(function(){return undo(m.at);})){m.ag.s="undone";saveDB();render();}return;});
  /* A choice on a pick, or None of these: one more exchange, as if typed. */
  key("agpick",function(D,el){var pr=String(D.agpick).split("|"),from=fromEl(el);
    loadFoods(function(){var m=follow(pr[0],+pr[1]);if(!m)return;saveDB();render();land(from);toEnd();
      /* Chosen is done, where the choice is one that Undo takes back (a meal for today). */
      if(m.ag&&m.ag.run&&m.ag.s==="confirm")dispatchTap({agrun:String(m.at)},document.createElement("button"),{},{typingAsk:false});});return;});
  /* What the person said, kept in their words under the kind they picked
     (js/coach/context.js), or not kept; and deleted when they ask. */
  key("ctxadd",function(D,el){var m=lastAsked(el);if(!m)return;
    var r=addFact(S.context,{kind:D.ctxadd,text:m.q,by:"user"},{today:today()});
    if(r.ok)S.context=r.store;
    /* It says the opposite of something kept: which stands is the person's to say. */
    if(r.why==="contradicts"){
      m.b=[{p:t("Earlier you told me “{was}”. Which stands now?").replace("{was}",r.was)}];
      m.acts=[{l:t("This one, instead"),a:{"data-ctxrep":r.id+"|"+D.ctxadd}},{l:t("Both stand"),a:{"data-ctxboth":D.ctxadd}}];
      saveDB();render();return;}
    m.acts=[];m.b=[{p:r.ok||r.why==="duplicate"?t("Kept, in your words. Ask “What have I told you?” to see or delete it."):t("That couldn't be kept.")}];
    saveDB();render();return;});
  key("ctxrep",function(D,el){var m=lastAsked(el);if(!m)return;var pr=String(D.ctxrep).split("|");
    var r=addFact(S.context,{kind:pr[1],text:m.q,by:"user"},{today:today(),replace:pr[0]});
    if(r.ok)S.context=r.store;
    m.acts=[];m.b=[{p:r.ok?t("Updated: the old one is gone, this one is kept."):t("That couldn't be kept.")}];saveDB();render();return;});
  key("ctxboth",function(D,el){var m=lastAsked(el);if(!m)return;
    var r=addFact(S.context,{kind:D.ctxboth,text:m.q,by:"user"},{today:today(),both:true});
    if(r.ok)S.context=r.store;
    m.acts=[];m.b=[{p:r.ok||r.why==="duplicate"?t("Kept, in your words. Ask “What have I told you?” to see or delete it."):t("That couldn't be kept.")}];saveDB();render();return;});
  key("ctxno",function(D,el){var m=lastAsked(el);if(!m)return;m.acts=[];m.b=[{p:t("Not kept.")}];saveDB();render();return;});
  /* Forget, on "What the coach remembers": off the store, and only its row goes. */
  key("memdel",function(D,el){
    var pr=String(D.memdel).split("|"),k=pr[0],v=pr.slice(1).join("|");
    if(k==="fact"){var r=removeFact(S.context,v);if(!r.ok)return;S.context=r.store;}
    else if(k==="limit"){var lim=(S.profile.limits||[]),i=lim.indexOf(v);if(i<0)return;lim.splice(i,1);}
    else if(k==="travel"){if(!S.travel)return;delete S.travel;}
    else return;
    saveDB();
    var row=el&&el.closest&&el.closest("[data-memrow]");if(row)row.remove();
    var ls=document.querySelector("[data-memlist]"),em=document.querySelector("[data-memempty]");
    if(ls&&em&&!ls.children.length)em.hidden=false;
    toast(t("Forgotten."));return;});
  key("ctxdel",function(D){var r=removeFact(S.context,D.ctxdel);S.context=r.store;
    (S.chat||[]).forEach(function(m){if(m&&Array.isArray(m.acts))m.acts=m.acts.filter(function(b){return !(b.a&&b.a["data-ctxdel"]===D.ctxdel);});});
    saveDB();render();toast(t("Deleted."));return;});
  key("agnone",function(D,el){var from=fromEl(el);if(follow(D.agnone,null)){saveDB();render();land(from);toEnd();}return;});
  /* Clearing the conversation hides it from the chat; the history keeps it (its own
     button deletes that). */
  key("chatclear",function(){var fB=S.chatFrom;S.chatFrom=Date.now();saveDB();render();
    toast(t("Conversation cleared."),function(){S.chatFrom=fB;saveDB();render();});return;});
  /* From the chat to its history: the panel closes, Profile comes in, then the history
     rises over it, each move given its own time (owner, 27 Oct: not fast). */
  key("chathist",function(){
    var go=function(){pushNav();V.tab="profile";V.pset=true;V.train="days";render();window.scrollTo(0,0);
      setTimeout(function(){openSheet("set_chat");},HIST_IN);};
    if(V.coach){closeCoach(render);setTimeout(go,CLOSE);}else go();return;});
  key("chathistdel",function(){var cB=S.chat||[],fB=S.chatFrom;S.chat=[];S.chatFrom=0;saveDB();render();
    toast(t("Chat history deleted."),function(){S.chat=cB;S.chatFrom=fB;saveDB();render();});return;});
  /* What an answer offers to change: a small step on the calorie target, carbs moving
     with it so protein and fat stay where they are; or the goal, with its targets. */
  /* Never under the app's one floor (BMR): a step down stops there. Without a weight
     there is no floor to check against, so a step down waits for one. */
  key("chatkcal",function(D){var gB=JSON.parse(JSON.stringify(S.goals)),gK=S.goals,dK=+D.chatkcal||0,flK=leastKcal();
    if(dK<0&&flK==null){openSheet("weigh");return;}
    gK.kcal=Math.max(flK==null?0:Math.ceil(flK/10)*10,Math.round((num(gK.kcal)+dK)/10)*10);gK.c=Math.max(50,Math.round((gK.kcal-num(gK.p)*4-num(gK.f)*9)/4));
    saveDB();render();
    toast(t(dK<0?"Target lowered to {k} kcal; carbs moved with it.":"Target raised to {k} kcal; carbs moved with it.").replace("{k}",fmtN(gK.kcal)),
      function(){S.goals=gB;saveDB();render();});return;});
  key("chatgoal",function(D){var cgB={goals:JSON.parse(JSON.stringify(S.goals)),goal:S.profile.goal};
    S.profile.goal=D.chatgoal;var cgM=macroTargets();if(cgM){S.goals.kcal=cgM.kcal;S.goals.p=cgM.p;S.goals.c=cgM.c;S.goals.f=cgM.f;}
    var cgE=S.profile.goalEta;roadStart();
    saveDB();render();
    toast(t(cgM?"Goal and targets updated.":"Goal updated. Log your weight and its targets are worked out."),function(){S.goals=cgB.goals;S.profile.goal=cgB.goal;if(cgE)S.profile.goalEta=cgE;else delete S.profile.goalEta;saveDB();render();});return;});
  key("cokeep",function(D){var ck=D.cokeep,cb=JSON.parse(JSON.stringify(S.coachDismiss||{}));coachSetAside(ck,14);saveDB();render();
    toast(t("Set aside for two weeks."),function(){S.coachDismiss=cb;saveDB();render();});return;});
  /* A meal plan from the targets, from Food's plan section, and another version of it. */
  key("pgen",function(D){if(V.sheet){V.sheet=null;V.sd=null;}
    /* "m3": the same plan in three meals a day (the coach's answer to "I want 3 meals"). */
    var mp=mealPrefs(),mn=/^m([2-6])$/.exec(D.pgen);if(mn)mp.meals=+mn[1];if(/^(vary|mix|same)$/.test(D.pgen))mp.how=D.pgen;openMealPlan(mp);return;});
  /* The review: how the week goes, and the day of it on show. */
  key("phow",function(D){if(!V.pgen||V.pgen.how===D.phow)return;V.pgen.how=D.phow;makeReview();render();return;});
  key("pwd",function(D){if(!V.pweek)return;V.pwd=+D.pwd;V.pparse=V.pweek[V.pwd];render();return;});
  on(function(D){return D.pgenmore&&V.pgen;},function(){V.pgen.again=(V.pgen.again||0)+1;
    /* The day on show made another way; the rest of the week stays. Meals taken off or renamed stay so. */
    var was=V.pparse,base=Object.assign({},V.pgen,{variant:0}),nw=V.pweek?buildMealDay(S.goals,base,V.pgen.how,V.pweek,V.pwd,V.pgen.again):buildMealDay(S.goals,base,"vary",{},V.pwd,V.pgen.again);
    nw=nw.filter(function(m){return was.some(function(w){return w.named===m.named&&w.n===m.n;});});nw.forEach(function(m){was.forEach(function(w){if(w.named===m.named&&w.n===m.n&&w.custom)m.custom=w.custom;});});
    V.pparse=nw;if(V.pweek)V.pweek[V.pwd]=nw;render();return;});}

export {register};
