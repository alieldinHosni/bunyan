/* Bunyan — the assessment
   A few minutes of questions, one screen each, and then the plan they add up to:
   daily targets, the training plan with its weekly volume and effort, and a meal
   plan from the food database on request. It replaces the four-question setup
   sheet, which could not tell a sore back from a full gym or a vegetarian from
   anyone else.

   Answers are a draft (V.asd) until "Use this plan": backing out changes nothing.
   The result is worked out from the draft without touching what is saved, so what
   is shown is exactly what "Use this plan" would do. Every number on it says where
   it came from. */
import {useOf} from "../../engine/feat.js";
import {t, tm, tl, tu} from "../../i18n/dict.js";
import {noCut, whyNoCut, EXTRA_MAX, EXTRA_OK, GOAL_ICO, GOAL_ORDER, GOALS, goalOf, goalsOf, trainOf, isPreg, veryHeavy} from "../../data/goals.js";
import {focusMuscles, partLabel, partsOf} from "../../data/parts.js";
import {bodySvg, bodyView, classes, pelvisSvg, shapeOwner} from "../../data/bodymap.js";
import {BUILT, dayMinutes, generatePlan, helpersFor, LEVELS, splitCandidates} from "../../engine/plan.js";
import {partCandidates} from "../../engine/build.js";
import {isoWeekday, wdName, weekOrder} from "../../engine/schedule.js";
import {lastWeight, macroTargets, tdee} from "../../engine/formulas.js";
import {volumeCheck} from "../../engine/volume.js";
import {AVOID_OPTS, allowed, buildMealWeek, likeable, plateFoods} from "../../engine/mealplan.js";
import {leftName, FOODDB, foodById, foodName, ownFood, findFoods, sumNutrition} from "../../engine/nutrition.js";
import {exName, planName} from "../../i18n/exnames.js";
import {S} from "../../state.js";
import {fmtW, toDisp, toKg, wUnit} from "../../units.js";
import {esc, fmtN, num, today} from "../../util.js";
import {SHEETS, V} from "../view.js";
import {backArrow} from "../nav.js";
import {importName} from "../../engine/meals.js";
import {ceilingFor, recoverOf, statusOf} from "../../coach/landmarks.js";
import * as KB from "../../engine/kb.js";
import {findEx} from "../exfind.js";
import {alsoKnown, alsoNames, exAlias, EXDB, exThumb, LIB, muscleOf, thumb} from "../../data/exercises.js";
import {cardioOn, kindsOf, kitFrom} from "../../data/gearart.js";
import {kitPicker} from "../exfilters.js";
import {isActivity} from "../../data/activities.js";
import {doseText} from "../dose.js";
import {cal, glyph, goalArt, grow, job, mind} from "../glyphs.js";
import {tabler} from "../../data/tabler.js";
import {canAuto} from "../../engine/backup.js";
import {asked, BIRTH_AGE, birthStage, condLines, CONDS_ASK, forFood, forTrain, goalOpen, rulesFor, STEPS, WHOCUT, holdFood} from "../../engine/conditions.js";
import {FAULTS_ASK} from "../../engine/corrective.js";
import {condCard} from "../dose.js";
import {art, markArt} from "../art.js";
import {wallHtml} from "../hwall.js";

/* Equipment as a choice of three, and what each means in the equipment list. */
var GEARS={gym:null,home:["Dumbbell","Band","Kettlebell"],bw:["Bodyweight"]};
/* Or exactly what someone has (owner, 10 Nov: "are those the only options?"; 27 Dec: searched for in
   the equipment library, js/data/gearart.js), the same list as My equipment. */
function kitOf(a){return a.gear==="custom"&&(a.kit||[]).length?a.kit.slice():null;}
function gearOf(a){
  var k=kitOf(a);if(k)return kindsOf(k);
  return a.gear==="custom"?["Bodyweight"]:GEARS[a.gear]?GEARS[a.gear].slice():null;}
/* What was saved, as the question's answer: one of the three, or the list. */
function gearDraft(g,kit,bar){
  if(!g||!g.length)return {gear:"gym",kit:null};
  if(kit&&kit.length)return {gear:"custom",kit:kit.slice()};
  var same=function(p){return p.filter(function(x){return x!=="Bodyweight";}).sort().join()===g.filter(function(x){return x!=="Bodyweight";}).sort().join();};
  if(same(GEARS.bw))return {gear:"bw",kit:null};if(same(GEARS.home))return {gear:"home",kit:null};
  return {gear:"custom",kit:kitFrom(g,bar)};}
/* Daily life, as the base of the energy multiplier; training days add to it. A desk
   job and three sessions comes to about 1.35, a physical job and five to 1.75 —
   the usual sedentary-to-very-active scale, built from two answers instead of one
   that mixed them. */
var JOB={desk:1.2,some:1.3,feet:1.4,physical:1.5};
/* Food only: the days they exercise, asked on their own (xweek), in place of the week's. */
function activityOf(a){return Math.min(1.9,Math.round((JOB[a.job]||1.3)*1000+num(doesTrain(a)||a.add==="food"?a.days:a.xdays)*50)/1000);}
/* What this run of the assessment builds (3.92; js/engine/feat.js): use, "both", "train" or
   "food"; add, the one side being turned on later, when only its own questions are asked and
   only its own part of the plan is built. The other side is left as it is. */
var doesTrain=forTrain,doesFood=forFood;
var LIMITS=[["knee","Knees"],["back","Lower back"],["shoulder","Shoulders"],["wrist","Wrists"],["ankle","Ankles"]];
/* A part of the body that cannot be used (5.15): the plan is made of what the rest can do. */
var LOST=[["arm1","One arm"],["leg1","One leg"],["legs0","Both legs"]];
var AVOIDS=[].concat.apply([],AVOID_OPTS.map(function(g){return g[1];}));
/* The health questions before a new programme: the PAR-Q+ topics as the knowledge base
   paraphrases them (js/knowledge/assessments.js SCREENING.parq.logic; the instrument
   itself is not reproduced). The book's rule: screen every new exerciser first. */
var HEALTH=[["heart","A heart condition or high blood pressure, as a doctor told you"],["chest","Chest pain at rest, in daily life or when active"],
  ["dizzy","Dizziness that cost you your balance, or fainting, in the last 12 months"],["chronic","Another long-term condition a doctor diagnosed"],
  ["meds","Medication prescribed for a long-term condition"],["joint","A bone, joint or muscle problem in the last year that activity could worsen"],
  ["surgery","A recent operation, and my surgeon has not cleared me yet"],
  ["supervised","A doctor said to exercise only under medical supervision"]];
/* One question a page (owner, 20 Dec, from the other app): "level" and "lapse", "sleep" and
   "stress" were two to a page. A single choice moves on by itself once tapped (AUTO,
   handlers/coach.js); Back goes to the one before. */
/* One question a screen (owner, 21 Dec: the assessment "looks like a PDF and AI form, not
   like a great app"; the other app asks one thing at a time). The optional ones (goal2, wd,
   nolift, avoid, likes) say Skip until something is picked; gearx is asked only when
   "Something else" is the answer to where you train. */
/* Owner, 21 Dec, after: short questions may share a screen, as long as nothing has to be
   scrolled to: sex with age, session length with fixed days, meals with protein powder.
   A screen whose one question is a single tap moves on by itself (AUTO); a screen with two
   questions, a number or a list to tick has Next. */
import {causeSays, solve} from "../../engine/solve.js";
import {solutions} from "../solutions.js";
import {plateSvg} from "../plate.js";
import {foodPhoto, foodPic} from "../../data/foodicons.js";
/* A birth in the last year: its own few questions (js/engine/conditions.js birthStage). */
function hadBaby(a){return asked("birth",Object.assign({},a,{add:null}));}
/* Every woman is asked, on a screen of its own, early (owner, 26 Dec: "make sure the post pregnancy and
   pelvic floor shows in the assessment when the user choose female … this is very crucial"). */
var WOMEN=["pregnancy_early","pregnancy_late","postpartum","pelvic_symptoms"];
var AUTO={use:1,xdays:1,goal:1,level:1,lapse:1,days:1,cardio:1,gear:1,bar:1,job:1,diet:1,mweek:1,sleep:1,stress:1};
/* Optional: the list a screen fills; empty, Next says Skip. */
var OPT={goal2:"goals2",nolift:"nolift",avoid:"avoid",likes:"likes"};
/* Asked at all: the table of who is asked what is the engine's (js/engine/conditions.js WHEN), so the
   coach and the tests read the same one. */
/* Begun from what a coach already answered (5.27, js/ui/team.js join): only what is theirs to say is asked, who they
   are and their health and what they do not eat; the rest is the coach's plan. */
var OWN=/^(intro|lapse|sex|women|preg|birth|birthfeed|birthnow|birthrun|height|weight|older|limits|health|medicine|diet|avoid|food|result)$/;
/* Again, for someone who has answered before (owner, 30 Dec: "shouldn't be asked every time I take the assessment when I am
   already in the app"): no welcome and no "what is Bunyan for", straight to the first question about them. */
function draftAgain(){var a=draftFrom();if(S.onboarded&&(S.profile||{}).assessedAt){a.again=1;a.step=nextStep(a,1);}return a;}
function shown(s,a){return !(a.again&&s==="use")&&!(a.known&&!OWN.test(s))&&asked(s,a,s==="birthrun"?birthStage(profileOf(a)):"");}
/* The last question before the plan. */
function lastStep(a){return nextStep(a,1)===STEPS.length-1;}
/* A coach card's one question (setupstep) with the screens that belong to it. */
var GROUP_OF={women:["women","preg","birth","birthfeed","birthnow","birthrun"],birth:["birth","birthfeed","birthnow","birthrun"],health:["health","medicine"],week:["week","mins"],gear:["gear","gearx","bar"],goal:["goal","goal2"]};
function nextStep(a,dir){
  var i=a.step+dir;
  while(i>0&&i<STEPS.length-1&&!shown(STEPS[i],a))i+=dir;
  return Math.max(0,Math.min(STEPS.length-1,i));}
/* The muscles someone can ask to bring up (up to FOCUS_MAX), and the big lifts someone
   can say they will not do: those are hidden from the plan, as the ⋯ menu's "Never
   suggest" would, and the week is built without them. */
var FOCUS=[["Chest","Chest"],["Back","Back"],["Shoulders","Shoulders"],["Biceps","Biceps"],["Triceps","Triceps"],["Forearms","Forearms"],
  ["Quads","Quads"],["Hamstrings","Hamstrings"],["Glutes","Glutes"],["Adductors","Inner thighs"],["Calves","Calves"],["Core","Core"]];
/* The muscles by region, as someone looks for them (owner, 10 Nov: "organized and
   engineered better to be more easy"): upper body, arms, legs, the middle. */
var REGIONS=[["Upper body",["Chest","Back","Shoulders"]],["Arms",["Biceps","Triceps","Forearms"]],
  ["Legs",["Quads","Hamstrings","Glutes","Adductors","Calves"]],["Core",["Core"]]];
/* Where each muscle is drawn (its side and half of the body) and what it is, in plain words. */
var MUS={Chest:["f","upper","Pecs, the front of the chest"],Back:["b","upper","Lats, traps and the lower back"],Shoulders:["f","upper","The three delts"],
  Biceps:["f","upper","Front of the upper arm"],Triceps:["b","upper","Back of the upper arm"],Forearms:["f","upper","Wrists and grip"],
  Quads:["f","legs","Front of the thigh"],Hamstrings:["b","legs","Back of the thigh"],Glutes:["b","legs","Hips and seat"],
  Adductors:["f","legs","Inside of the thigh"],Calves:["b","legs","Lower leg and shin"],Core:["f","upper","Abs, obliques and the pelvic floor"]};
function focusName(m){var x=FOCUS.filter(function(f){return f[0]===m;})[0];return x?(x[0]===x[1]?tm(m).trim():t(x[1])):m;}
/* As many as wanted (owner, 19 Dec: "it allows me to add more than three muscles"): each is
   built to the top of the book's range for it (js/engine/build.js targets), and each day
   stays inside its time, so more picks cannot overload the week. */
var FOCUS_MAX=12;
var BSIGNS=[["leak","Leaking when you cough, laugh or move"],["heavy","Heaviness or a dragging feeling below"],["pain","Pain in the pelvis, scar or stomach"],["dome","A ridge or bulge down the middle of the stomach"]];
/* js/knowledge/conditions.js POSTPARTUM.impact.checks, in its order. */
var BCHECKS=[["walk","Walk for 30 minutes"],["bal","Balance on one leg, 10 seconds each"],["sq","10 single-leg squats, each side"],["jog","Jog on the spot for 1 minute"],["bound","10 forward bounds"],["hop","10 hops on the spot, each leg"]];
/* A muscle whose parts stack, listed as they sit on the body. */
var PORDER={Chest:["upper","mid","lower"],Calves:["standing","seated","tib"]};
var NOLIFT=["Barbell Squat","Barbell Deadlift","Barbell Bench Press - Medium Grip","Standing Military Press",
  "Bent Over Barbell Row","Pullups","Leg Press","Barbell Walking Lunge"];

function draftFrom(){
  var iv=!S.onboarded&&S.invited,d=draft0();if(iv){Object.assign(d,JSON.parse(JSON.stringify(iv)));d.known=!!(iv.level&&iv.age);d.gx=d.gear==="custom";}
  return d;}
function draft0(){
  var p=S.profile||{},pr=S.prefs||{};
  return {step:0,use:useOf(),add:null,xdays:p.xdays!=null?num(p.xdays):num(p.days)||3,/* A first time, nothing is answered for them: a sex and a goal picked by nobody set the calories. */
    sex:S.onboarded||num(p.age)?p.sex||"m":"",age:num(p.age)||"",height:num(p.height)||"",
    weight:lastWeight()||num(p.weight)||"",goal:!(S.onboarded||num(p.age))?"":GOALS[p.goal]?p.goal:"lose",steady:JSON.parse(JSON.stringify(p.steady||{})),medi:JSON.parse(JSON.stringify(p.medi||{})),level:LEVELS[p.level]?p.level:"some",
    days:num(p.days)||3,mins:num(p.mins)||60,cardio:(p.cardio&&p.cardio.mode)||"none",gear:gearDraft(S.gear,S.kit,p.bar).gear,kit:gearDraft(S.gear,S.kit,p.bar).kit,kq:"",gx:gearDraft(S.gear,S.kit,p.bar).gear==="custom",bar:p.bar||null,job:p.job||"desk",limits:(p.limits||[]).slice(),health:(p.health||[]).slice(),conds:(p.conds||[]).slice(),birth:JSON.parse(JSON.stringify(p.birth||{})),preg:JSON.parse(JSON.stringify(p.preg||{})),bsigns:((p.birth||{}).signs||[]).slice(),bchecks:((p.birth||{}).checks||[]).slice(),faults:(p.faults||[]).slice(),lapse:p.lapse||"steady",
    meals:num(pr.meals)||4,diet:pr.diet||"any",avoid:(pr.avoid||[]).slice(),powder:!!pr.powder,style:pr.fstyle||"egy",mweek:/^(vary|mix|same)$/.test(pr.mweek)?pr.mweek:"vary",likes:(pr.likes||[]).slice(),
    sleep:num(p.sleep)||7.5,stress:p.stress||"normal",wd:(p.wd||[]).map(Number),focus:(p.focus||[]).slice(),goals2:goalsOf(p).slice(1),
    nolift:(S.skip||[]).slice(),split:null,done:false};}

/* Cardio in the plan (js/engine/cardio.js): where it goes; the kind they chose on Training
   is kept, walking until then, and the minutes follow the week's aim. */
function cardioOf(a){var was=(S.profile||{}).cardio||{};
  /* On the machine they have, unless another kind was chosen (js/data/gearart.js cardioOn). */
  var own=cardioOn(kitOf(a));
  return {mode:a.cardio||"none",name:(!was.name||was.name==="Walking")&&own?own[0]:was.name||"Walking"};}
/* The profile the draft describes. */
function profileOf(a){
  return {asked:doesTrain(a)?"both":"food",sex:a.sex||"m",age:num(a.age),height:num(a.height),weight:num(a.weight),goal:a.goal||"maintain",
    steady:asked("older",a)?Object.assign({},a.steady,{at:today()}):null,medi:asked("medicine",Object.assign({},a,{add:null}))?Object.assign({},a.medi):null,level:a.level,
    days:(a.wd||[]).length>=2?a.wd.length:num(a.days),mins:num(a.mins),cardio:cardioOf(a),job:a.job,activity:activityOf(a),limits:a.limits.slice(),
    health:(a.health||[]).slice(),surgAt:(a.health||[]).indexOf("surgery")>=0?today():null,lapse:a.level!=="new"&&a.lapse||"steady",back:a.level!=="new"&&a.lapse&&a.lapse!=="steady"?1:0,lapseAt:a.level!=="new"&&a.lapse&&a.lapse!=="steady"?today():null,faults:(a.faults||[]).slice(),faultsAt:(a.faults||[]).length?today():null,conds:(a.conds||[]).filter(function(c){return WOMEN.indexOf(c)<0||a.sex==="f"&&(c==="pelvic_symptoms"||num(a.age)<=BIRTH_AGE);}),preg:asked("preg",Object.assign({},a,{add:null}))?{due:(a.preg||{}).due||"",ok:(a.preg||{}).ok==null?0:+a.preg.ok,asked:today()}:null,birth:hadBaby(a)&&(a.birth||{}).at?{at:a.birth.at,how:a.birth.how||"v",feed:a.birth.feed||"no",ok:a.birth.ok==="1"||a.birth.ok===1?1:0,signs:(a.bsigns||[]).slice(),checks:(a.bchecks||[]).slice(),asked:today()}:null,sleep:num(a.sleep),stress:a.stress||"normal",
    /* The day high stress or short sleep was said, for the coach's follow-up (js/engine/stress.js). */
    stressAt:a.stress==="high"||(num(a.sleep)>0&&num(a.sleep)<6)?today():null,
    wd:(a.wd||[]).length>=2?a.wd.map(Number).sort(function(x,y){return x-y;}):[],focus:(a.focus||[]).slice(),
    goals2:goalsOf({goal:a.goal,goals2:a.goals2}).slice(1),bar:kitOf(a)?(a.kit.indexOf("bar")>=0?"yes":"no"):a.gear==="gym"?null:a.bar||null};}
/* What "Never suggest" holds once the answers are used: the lifts they ticked, and none
   of the ones they unticked. */
function skipOf(a){return (a.nolift||[]).slice();}
/* Any lift in the library left out, not only the eight offered (3.87, owner 22 Dec: "maybe
   I have another exercise that is not listed"): found by every word typed, in English or
   Arabic, the names that begin with it first. */
var NL_MAX=20,NL_ALL=100,NLK={ar:null,db:null,l:[]};
function liftFind(qs){
  var qn=lqNorm(qs);if(!qn||!EXDB)return [];
  if(NLK.db!==EXDB||NLK.al!==alsoNames()||NLK.ar!==S.prefs.lang||NLK.mine!==(S.myEx||[]).length)NLK={db:EXDB,al:alsoNames(),ar:S.prefs.lang,mine:(S.myEx||[]).length,
    l:LIB.filter(function(x){return !isActivity(x[0]);}).map(function(x){return {n:x[0],k:lqNorm([x[0],exName(x[0]),exAlias(x[0]),alsoKnown(x[0])].join(" "))};})};
  /* "push-up", "push up" and "pushups" are one word to a person: read with the gaps closed
     too, or "leave out all" left the plain Pushups in (3.88). */
  var ws=qn.replace(/-/g," ").split(" ").filter(Boolean),tight=function(v){return v.replace(/[-\s]+/g,"");},qt=tight(qn).replace(/s$/,"");
  return NLK.l.filter(function(x){return (qt.length>3&&tight(x.k).indexOf(qt)>=0)||ws.every(function(w){return x.k.indexOf(w)>=0||(w.length>3&&/s$/.test(w)&&x.k.indexOf(w.slice(0,-1))>=0);});})
    .sort(function(x,y){return (x.k.indexOf(qn)===0?0:1)-(y.k.indexOf(qn)===0?0:1)||x.n.length-y.n.length||(x.n<y.n?-1:1);}).map(function(x){return x.n;});}
/* The same, and by its other names or with a letter wrong when that finds none (js/engine/exsearch.js). */
function liftsBy(q){var f=liftFind(q);return f.length||!lqNorm(q)||!EXDB?f:findEx(q,{}).list.map(function(l){return l[0];}).filter(function(n){return !isActivity(n);});}
function liftHits(a){
  var f=liftsBy(a.nq),no=a.nolift||[];
  if(!lqNorm(a.nq))return "";
  if(!f.length)return '<p class="aslk-none">'+esc(t("No exercise by that name here."))+'</p>';
  var all=f.every(function(n){return no.indexOf(n)>=0;});
  /* All at once only for what has the word in its name, never for a guess. */
  return (f.length>1&&f.length<=NL_ALL&&liftFind(a.nq).length?'<button class="btn g sm asnl-all" data-asnlall="1" aria-pressed="'+all+'"><span>'+esc(t(all?"Put all {n} back":"Leave out all {n}")).replace("{n}",'<bdi class="num">'+f.length+'</bdi>')+'</span></button>':'')
   +'<div class="aslist">'+f.slice(0,NL_MAX).map(function(n){var on=no.indexOf(n)>=0;
      return '<button class="asrow aslk-r'+(on?' on':'')+'" data-asm="nolift|'+esc(n)+'" aria-pressed="'+on+'">'+thumb(n)
       +'<span>'+esc(exName(n))+'<small>'+esc(tm(muscleOf(n)).trim())+'</small></span><i class="asrow-k" aria-hidden="true"></i></button>';}).join("")+'</div>'
   +(f.length>NL_MAX?'<p class="aslk-none">'+esc(t("The first {a} of {n}. Type more to narrow it.")).replace("{a}",'<bdi class="num">'+NL_MAX+'</bdi>').replace("{n}",'<bdi class="num">'+f.length+'</bdi>')+'</p>':'');}
/* Typed: only the results change, and the chips step aside for them. */
function liftsFilter(a){
  var r=document.querySelector("#app .asnl-r"),c=document.querySelector("#app .asnl-c");if(!r||!c)return;
  r.innerHTML=liftHits(a);c.hidden=!!lqNorm(a.nq);}
function foodPrefs(a,variant){
  return Object.assign({meals:num(a.meals)||4,diet:a.diet,avoid:a.avoid.concat(isPreg(a)?["p:"]:[]),powder:!!a.powder,style:a.style,likes:(a.likes||[]).slice(),sex:a.sex,variant:variant||0,how:a.mweek||"vary"},FOODDB?ownFood():{});}
/* The kitchens a meal plan can be written from (js/engine/mealplan.js). */
/* A food name made searchable: lower case, Arabic without its marks and with one alef,
   ya and ta marbuta each. */
function lqNorm(x){return String(x||"").toLowerCase().replace(/[\u064B-\u0652\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/\s+/g," ").trim();}
/* ---- the foods they like ------------------------------------------------------------------
   Every food in the app (owner, 26 Dec: "make sure all the foods is included in the assessment …
   I was searching for the milk and I couldn't find the full fat one"): it offered only the 149
   the plan's own plates hold. The search is Add food's, so it finds by the same names in both
   languages, in any order. Not searching: the usual ones by kind, then all of them by group, a
   group drawn when it is opened. Any of them has a place in the plan (engine/mealplan.js). */
var FOOD_CATS=["Egyptian","Middle Eastern","Protein","Dairy","Grains","Vegetables","Fruits","Fats","Beverages","Sweets","Fast Food","Condiments"];
function likeRow(f,on){
  return '<button class="asrow aslk-r'+(on?' on':'')+'" data-asm="likes|'+esc(f.id)+'" aria-pressed="'+on+'">'
   +foodPic(f,"aslk-pic")+'<span>'+esc(foodName(f))+'</span><i class="asrow-k" aria-hidden="true"></i></button>';}
function likesList(a){
  var pr={diet:a.diet,avoid:a.avoid,powder:!!a.powder},lk=a.likes||[],ok=function(f){return likeable(f)&&allowed(f,pr);},row=function(f){return likeRow(f,lk.indexOf(f.id)>=0);};
  if(lqNorm(a.lq)){
    var hits=findFoods(a.lq).map(function(x){return x.f;});
    var can=hits.filter(ok);
    if(can.length)return '<section class="aslk"><div class="aslist">'+can.slice(0,80).map(row).join("")+'</div></section>';
    return '<p class="aslk-none">'+esc(t(hits.length?"Your diet or what you leave out rules it out.":"No food by that name here."))+'</p>';}
  var stl=String(a.style||"egy").split(","),pf=plateFoods();
  pf.sort(function(x,y){return (stl.indexOf(y.cu)>=0?1:0)-(stl.indexOf(x.cu)>=0?1:0);});
  /* Each kind with its drawing and how many of it are picked (3.61, owner 22 Dec). */
  var h=[["P","Protein","egg"],["C","Carbs and dishes","bread"],["V","Vegetables and fruit","salad"],["F","Fats","avocado"]].map(function(g){
    var fs=pf.filter(function(x){return x.role===g[0];}).map(function(x){return foodById(x.id);}).filter(function(f){return f&&ok(f);});
    if(!fs.length)return "";
    /* Six, those picked further down, and a row that opens the rest under them; opened, it is at
       the end and closes them again (owner, 26 Dec: the button "stays there in a weird way"). */
    var on=!!(a.lo||{})["k:"+g[0]],got=fs.filter(function(f){return lk.indexOf(f.id)>=0;}).length,
      see=on?fs:fs.filter(function(f,i){return i<6||lk.indexOf(f.id)>=0;});
    return '<section class="aslk" data-k="lk:'+g[0]+'"><h3><span class="aslk-i" aria-hidden="true"><svg viewBox="0 0 24 24">'+tabler(g[2])+'</svg></span><span>'+esc(t(g[1]))+'</span>'
     +(got?'<small class="aslk-n">'+esc(t(got===1?"1 picked":"{n} picked").replace("{n}",got))+'</small>':'')+'</h3>'
     +'<div class="aslist">'+see.map(row).join("")
     +(on||see.length<fs.length?'<button class="asrow aslk-c aslk-all1" data-k="more:'+g[0]+'" data-aslo="k:'+g[0]+'" aria-expanded="'+on+'"><span>'
       +(on?esc(t("Show less")):esc(t("Show all {n}")).replace("{n}",'<bdi class="num">'+fs.length+'</bdi>'))+'</span><i class="aslk-cv" aria-hidden="true">'+glyph("caret")+'</i></button>':'')+'</div></section>';}).join("");
  var by={};(FOODDB||[]).forEach(function(f){if(ok(f))(by[f.cat]=by[f.cat]||[]).push(f);});
  var mine=(S.myFoods||[]).filter(ok);if(mine.length)by["My Foods"]=mine;
  h+='<section class="aslk aslk-all"><h3><span class="aslk-i" aria-hidden="true">'+glyph("bowl")+'</span><span>'+esc(t("Every food"))+'</span></h3><div class="aslist">'
   +["My Foods"].concat(FOOD_CATS).filter(function(c){return by[c];}).map(function(c){
      var l=by[c],on=!!(a.lo||{})[c],got=l.filter(function(f){return lk.indexOf(f.id)>=0;}).length;
      return '<button class="asrow aslk-c" data-aslo="'+esc(c)+'" aria-expanded="'+on+'">'+foodPic(l[0],"aslk-pic")+'<span>'+esc(t(c))+'</span>'
       +(got?'<small class="aslk-n">'+esc(t(got===1?"1 picked":"{n} picked").replace("{n}",got))+'</small>':'')+'<bdi class="num">'+l.length+'</bdi><i class="aslk-cv" aria-hidden="true">'+glyph("caret")+'</i></button>'
       +(on?'<div class="aslist aslk-in">'+l.slice().sort(function(x,y){return foodName(x).localeCompare(foodName(y));}).map(row).join("")+'</div>':'');}).join("")+'</div></section>';
  return h;}
/* Typed: only the list under the field is drawn again. */
function likesFilter(){var el=document.querySelector(".as .aslk-list");if(el&&V.asd)el.innerHTML=likesList(V.asd);}
/* Three dishes each kitchen's plates are built on, all in the food database. */
var KITCHEN={egy:["ful","koshari","molokhia_plain"],lev:["shawarma_ch","mujadara","tabbouleh"],gulf:["kabsa","saloona","harees"],
  med:["salmon_ck","couscous","feta"],intl:["oats","tortilla","tofu_firm"]};
var STYLES=[["egy","Egyptian home food"],["lev","Levantine (Syrian, Lebanese)"],["gulf","Gulf (Khaleeji)"],["med","Mediterranean"],["intl","International"],["mixed","A mix of all of them"]];
/* Everything "Use this plan" would set, worked out with the draft in place of what
   is saved, then put back. Cached on the answers. */
var CACHE={k:null,v:null};
function previewKey(a){return JSON.stringify([a.use,a.add,profileOf(a),a.gear,a.kit,a.bar,a.split,foodPrefs(a),skipOf(a),!!FOODDB]);}
/* fn run with the draft in place of what is saved, then everything put back. */
function withDraft(a,fn){
  var keep={profile:S.profile,gear:S.gear,kit:S.kit,body:S.body,skip:S.skip};
  try{
    S.profile=Object.assign({},S.profile,profileOf(a));
    S.gear=gearOf(a);S.kit=kitOf(a)||undefined;
    S.body=[{date:today(),weight:num(a.weight)}];S.skip=skipOf(a);
    return fn();
  }finally{S.profile=keep.profile;S.gear=keep.gear;if(keep.kit)S.kit=keep.kit;else delete S.kit;S.body=keep.body;S.skip=keep.skip;}}
/* Which of them this plan needs: the training, the food, or both. */
function stagesFor(a){return STAGES.map(function(x,i){return i;}).filter(function(i){return STAGES[i][3]==="food"?doesFood(a):doesTrain(a);});}
/* The work "Use this plan" stands on, one engine call at a time, so the first run's build
   screen can say each as it returns (STAGES). preview() runs them all at once. */
var STAGES=[
  ["split","Choosing your split…",function(a,o){
    var cands=[];try{cands=splitCandidates(S.profile.days,a.level,a.goal,S.gear,S.profile.wd);}catch(e){}
    /* The week built from these answers first; the app's programs as other choices. */
    o.cands=[{id:BUILT,name:"Built for you"}].concat(cands);
    o.plan=generatePlan(a.split||BUILT);},"train"],
  ["sets","Setting your weekly sets…",function(a,o){o.vol=volumeCheck(o.plan,statusOf(S.profile),goalOf(a.goal).train);},"train"],
  ["kcal","Working out your calories…",function(a,o){o.tg=macroTargets();o.td=tdee();},"food"],
  /* The meals need the food database, which loads on the way to this screen. */
  ["meals","Putting your meals together…",function(a,o){o.meals=null;
    if(o.tg&&FOODDB)try{var wd=isoWeekday(today()),fp=foodPrefs(a);o.meals=buildMealWeek(o.tg,fp,"vary",[wd])[wd];}catch(e){o.meals=null;}},"food"]];
function stageRun(a,i,o){withDraft(a,function(){STAGES[i][2](a,o);});
  /* The assessment asks for a weight before this step (youOk); without one there are no targets. */
  var l=stagesFor(a);
  if(i===l[l.length-1])CACHE={k:previewKey(a),v:(doesFood(a)?o.tg:o.plan)?{tg:o.tg,td:o.td,plan:o.plan,cands:o.cands,vol:o.vol,meals:o.meals}:null};}
function preview(a){
  var key=previewKey(a);
  if(CACHE.k===key)return CACHE.v;
  var o={};stagesFor(a).forEach(function(i){stageRun(a,i,o);});
  return CACHE.v;}

/* What the coach would change to cover the muscles this plan leaves short, tried with these
   answers; and one of them taken into the answers. */
function solveOf(a,plan){return withDraft(a,function(){return solve(plan,S.profile,S.gear,true);});}
function takeOption(a,id){
  var r=preview(a),sol=r&&solveOf(a,r.plan),o=sol&&sol.options.filter(function(x){return x.id===id;})[0];if(!o)return null;
  var c=o.change;
  if(c.mins)a.mins=c.mins;
  if(c.days){a.days=c.days;a.wd=[];}
  if(c.home){a.kit=o.kit.slice();a.gear="custom";a.gx=true;}
  if(c.focus)a.focus=(o.p.focus||[]).slice();
  return o;}

function fill(x,o){Object.keys(o).forEach(function(k){x=x.split("{"+k+"}").join(o[k]);});return x;}
/* ---- pieces ------------------------------------------------------------------------- */
function chip(field,val,label,on,multi){
  return '<button class="aschip'+(on?' on':'')+'" data-'+(multi?'asm':'as')+'="'+field+'|'+esc(String(val))+'" aria-pressed="'+(on?"true":"false")+'">'+esc(label)+'</button>';}
function chips(field,list,cur){
  return '<div class="aschips">'+list.map(function(x){return chip(field,x[0],x[1],String(cur)===String(x[0]));}).join("")+'</div>';}
/* A longer list to tick (owner, 19 Dec: the health page "looks like AI, or PDF, not like an
   app"): rows in one card, each its short name and a check at the end; the full wording
   for a screen reader (aria-description). none: a first row that clears the list. */
function mlist(field,list,cur,short,none){
  var nn=none&&!cur.length;
  return '<div class="aslist" role="group">'
   +(none?'<button class="asrow'+(nn?' on':'')+'" data-asnone="'+field+'" aria-pressed="'+nn+'"><span>'+esc(t(none))+'</span><i class="asrow-k" aria-hidden="true"></i></button>':'')
   +list.map(function(x){var on=cur.indexOf(x[0])>=0,sh=short&&short[x[0]];
    return '<button class="asrow'+(on?' on':'')+'" data-asm="'+field+'|'+esc(x[0])+'" aria-pressed="'+on+'"'+(sh?' aria-description="'+esc(t(x[1]))+'"':'')+'>'
     +'<span>'+esc(t(sh||x[1]))+'</span><i class="asrow-k" aria-hidden="true"></i></button>';}).join("")+'</div>';}
/* The health questions and conditions, short: what each row says. The PAR-Q topic in full
   stays as the row's description. */
var HEALTH_SHORT={heart:"Heart condition or high blood pressure",chest:"Chest pain",dizzy:"Dizziness or fainting this year",
  chronic:"Another long-term condition",meds:"Long-term medication",joint:"Bone, joint or muscle problem",surgery:"A recent operation, not cleared yet",supervised:"Told to exercise only supervised"};
/* Theirs to tick, and first where it may be wanted (4.97); nothing is ticked for them. */
function condsFor(a){var o=CONDS_ASK.filter(function(x){return WOMEN.indexOf(x[0])<0;}),big=function(x){return veryHeavy(a)&&x[0]==="obesity"?0:1;};return o.slice().sort(function(x,y){return big(x)-big(y);});}
var COND_SHORT={peripheral_arterial_disease:"Poor leg circulation (PAD)",cancer:"Cancer, during or after treatment",obesity:"Higher body weight: gentler on the joints",chronic_lung_disease:"Asthma or a lung condition"};
function mchips(field,list,cur){
  return '<div class="aschips">'+list.map(function(x){return chip(field,x[0],t(x[1]),cur.indexOf(x[0])>=0,true);}).join("")+'</div>';}
/* A choice that needs a line of explanation: a goal, a level, where you train. */
/* The owner, 19 Dec: "no unnecessary message beside or beneath each button … this makes it
   look like an AI app, not professional". A choice is its name, with a picture where one says
   it (lead: an icon, or bars for how much); what it means is in the plan it builds. desc is
   kept by callers as the choice's meaning, for the screen reader only. */
function card(field,val,title,desc,on,lead){
  return '<button class="ascard'+(on?' on':'')+(lead?' lead':'')+'" data-as="'+field+'|'+esc(String(val))+'" aria-pressed="'+(on?"true":"false")+'"'+(desc?' aria-description="'+esc(desc)+'"':'')+'>'
   +(lead?'<span class="as-ico" aria-hidden="true">'+lead+'</span>':'')+'<b>'+esc(title)+'</b></button>';}
/* A part the plan can train for them (owner, 21 Dec: a pick must change the plan, never be
   a choice with no output): asked of the builder itself (js/engine/build.js
   partCandidates), with their equipment, level and sore spots. With the library not
   loaded yet, offered. */
var PARTOK={};
function partOk(pid,a){
  if(!EXDB||!Object.keys(EXDB).length)return true;
  var gear=gearOf(a),k=[pid,(gear||[]).join(","),(a.kit||[]).join(","),a.level,(a.limits||[]).join(",")].join("|");
  if(PARTOK[k]!=null)return PARTOK[k];
  var p=profileOf(a);
  return (PARTOK[k]=partCandidates(pid,gear,p,helpersFor(p)).length>0);}
/* A choice drawn (3.46): a tile with its drawing over its name (js/ui/art.js). */
function pic(field,val,title,desc,on,name){
  return '<button class="ascard pic'+(on?' on':'')+'" data-as="'+field+'|'+esc(String(val))+'" aria-pressed="'+(on?"true":"false")+'"'+(desc?' aria-description="'+esc(desc)+'"':'')+'>'
   +'<span class="as-pic" aria-hidden="true">'+art(name)+'</span><b>'+esc(title)+'</b></button>';}
/* How much, drawn as what it is (js/ui/glyphs.js grow, cal, job, mind; owner 21 Dec). */
/* A question is its title; sub is kept only where it is an instruction to follow. */
function q(title,sub,keep){return '<h2 class="as-q">'+esc(title)+'</h2>'+(sub&&keep?'<p class="as-sub">'+esc(sub)+'</p>':'');}
function lbl(text){return '<div class="as-l">'+esc(text)+'</div>';}
/* A ruler for a number field (js/ui/ruler.js): min to max in steps, a tick every tick
   px, a number every ten steps. Hidden from screen readers: the field is the control. */
function ruler(id,min,max,step,tick,def){
  var n=Math.round((max-min)/step),off=Math.round((Math.ceil(min/(10*step))*10*step-min)/step),lab='';
  /* A number and a long tick on each round ten of steps (20, 30 … or 35, 40 kg), not counted from the end. */
  for(var i=off;i<=n;i+=10)lab+='<span style="--i:'+i+'">'+(+(min+i*step).toFixed(1))+'</span>';
  return '<div class="asrul" dir="ltr" aria-hidden="true" data-rul="'+id+'" data-min="'+min+'" data-max="'+max+'" data-step="'+step+'" data-tick="'+tick+'" data-def="'+def+'" style="--tick:'+tick+'px;--n:'+n+';--off:'+off+'">'
   +'<div class="asrul-t"><div class="asrul-l">'+lab+'</div></div></div>';}

/* Height typed in inches (S.prefs.hunit "in") or centimetres (the default); kept in cm. */
function hInches(){return !!(S.prefs&&S.prefs.hunit==="in");}
/* 175 cm → 5′ 9″; empty for no height. */
function ftIn(cm){if(!(cm>0))return "";var i=Math.round(cm/2.54);return Math.floor(i/12)+"\u2032 "+(i%12)+"\u2033";}
function youOk(a){return !youWhy(a);}
/* Why the step cannot go on, said about the figure that stops it (the audit, 28 Oct: a
   height typed as 30 was answered "Enter your age, height and weight", all three of
   which were there). "" when it can. */
function youWhy(a){
  var kg=num(a.weight),age=num(a.age),cm=num(a.height);
  if(!a.age||!a.height||!a.weight)return t("Enter your age, height and weight to go on.");
  if(!(age>=13&&age<=95))return t("Age: 13 to 95.");
  if(!(cm>=120&&cm<=230))return t(hInches()?"Height: 48 to 90 inches.":"Height: 120 to 230 cm.");
  if(!(kg>=30&&kg<=300))return t("Weight: {a} to {b}.").replace("{a}",fmtW(30)).replace("{b}",fmtW(300));
  return "";}
/* The fields youWhy is about: the empty ones, else the one out of range. */
function youBad(a){
  var e=["age","height","weight"].filter(function(k){return !a[k];});
  if(e.length)return e;
  var age=num(a.age),cm=num(a.height);
  return !(age>=13&&age<=95)?["age"]:!(cm>=120&&cm<=230)?["height"]:youWhy(a)?["weight"]:[];}
function field(a,k,label,mode,val,step){
  var bad=(a.bad||[]).indexOf(k)>=0;
  return '<label><span>'+label+'</span><input id="as_'+k+'" type="number" inputmode="'+mode+'"'+(step?' step="'+step+'"':'')+' value="'+val+'"'
   +(bad?' aria-invalid="true" aria-describedby="as_err"':'')+'></label>';}

/* ---- the first run: what Bunyan is, before anything is asked (docs/NEXT-PHASE.md WP-6) --
   Three cards that swipe sideways (a scroll-snapped row: the browser moves it, nothing is
   redrawn; js/ui/handlers/coach.js welDots marks the dot), each a drawing in the app's
   line and one sentence. Build my plan and I have a plan already sit under every card, so
   nothing has to be swiped through to get on. The language is chosen here too: card two
   says Arabic or English, and there is no dock yet to reach Profile by. */
var WELCOME=[["wall","A program built for you, and rebuilt as you change"],
  ["plate","Food that follows your goal — in Arabic or English, offline"],
  ["phone","Everything stays on this phone"]];
function welcome(){
  var ar=S.prefs.lang==="ar";
  var lang=function(k,l){var on=ar===(k==="ar");
    return '<button class="wel-lang'+(on?' on':'')+'" data-setlang="'+k+'" aria-pressed="'+on+'" lang="'+k+'">'+l+'</button>';};
  return '<div class="wel" data-k="welcome">'
   +'<div class="wel-top">'+markArt("wel-mk")+'<div class="wel-langs" role="group" aria-label="'+esc(t("Language"))+'">'+lang("en","English")+lang("ar","العربية")+'</div></div>'
   +'<div class="wel-track" data-swipe="1" role="group" aria-label="'+esc(t("What you get"))+'">'
   +WELCOME.map(function(c,i){
      return '<section class="wel-card" data-wel="'+i+'" aria-label="'+esc(t("{i} of {n}").replace("{i}",i+1).replace("{n}",WELCOME.length))+'">'
       +'<span class="wel-art">'+art(c[0])+'</span><h2 class="wel-h">'+esc(t(c[1]))+'</h2></section>';}).join("")+'</div>'
   +'<div class="wel-dots" aria-hidden="true">'+WELCOME.map(function(c,i){return '<i'+(i===(V.welAt||0)?' class="on"':'')+'></i>';}).join("")+'</div></div>';}
/* The eleven questions in three named steps, shown in the header so the assessment reads as
   three short parts; the bar still fills per question. */
var GROUPS=[["You",["use","sex","women","preg","birth","birthfeed","birthnow","birthrun","height","weight","older","goal","goal2","level","lapse"]],["Your week",["week","xweek","mins","cardio","gear","gearx","bar","focus","nolift","life"]],["Your body",["limits","health","medicine","meals","diet","avoid","style","likes","mweek","sleep","stress"]]];
function groupOf(s){for(var i=0;i<GROUPS.length;i++)if(GROUPS[i][1].indexOf(s)>=0)return i;return -1;}
/* The progress is a course of stones being laid (3.85; bunyan is a structure): one for each
   question, over the name of its part; Next sets the next one down, Back lifts it off. */
function stones(qs,qi){
  return '<div class="as-prog" role="progressbar" aria-valuemin="1" aria-valuemax="'+qs.length+'" aria-valuenow="'+qi+'" aria-valuetext="'+esc(t("Question {i} of {n}").replace("{i}",qi).replace("{n}",qs.length))+'">'
   +groupsOf(qs).map(function(g,k){return '<span class="as-course" data-k="g'+k+'">'+g[1].filter(function(x){return qs.indexOf(x)>=0;}).map(function(x){
      var i=qs.indexOf(x)+1;return '<i data-k="st:'+x+'"'+(i<qi?' class="on"':i===qi?' class="on now"':'')+'></i>';}).join("")+'</span>';}).join("")+'</div>';}
/* The parts that have a question to ask. */
function groupsOf(qs){return GROUPS.filter(function(g){return g[1].some(function(x){return qs.indexOf(x)>=0;});});}
function stepsHead(s,qs){
  var l=groupsOf(qs),g=l.indexOf(GROUPS[groupOf(s)]);
  return '<ol class="as-steps">'+l.map(function(x,i){
    return '<li class="'+(i<g?'done':i===g?'on':'')+'"'+(i===g?' aria-current="step"':'')+'>'+esc(t(x[0]))+'</li>';}).join("")+'</ol>';}
/* The first run's reveal: each line is put in as its engine call returns (handlers/coach.js
   firstBuild), then the plan. */
function buildLine(i){return '<li data-k="b:'+STAGES[i][0]+'">'+glyph("check")+'<span>'+esc(t(STAGES[i][1]))+'</span></li>';}
function building(a){
  return '<div class="asb" data-k="build" role="status"><span class="asb-art">'+art("wall")+'</span>'
   +'<h1 class="asb-h">'+esc(t("Building your plan"))+'</h1>'
   +'<ul class="asb-l" aria-live="polite">'+a.building.map(buildLine).join("")+'</ul></div>';}

/* The three ways to use the app, each with what it holds and its drawings. */
var USES=[["both","Training and food","Your workouts and your meals, working together",["lifter","plate"]],
  ["train","Training only","Workouts, strength, recovery. No food",["lifter"]],
  ["food","Food only","Calories, protein, meals. No workouts",["plate"]]];
/* The goals that change how someone eats: the ones offered for food only. */
var FOODGOALS=["lose","recomp","gain","maintain"];
function body(a){
  var s=STEPS[a.step],h='';
  if(s==="intro"&&!S.onboarded)h+=welcome();
  else if(s==="intro"){
    h+='<div class="as-hero"><span class="shk">'+t("A few minutes")+'</span><h1>'+t("Let's build your plan")+'</h1>'
     +'<p class="as-sub">'+t("Short questions about you, your goal, your week, what you want to bring up and your food. From them: your daily targets, a training week built for you with the right volume and effort, and a meal plan from foods you eat.")+'</p>'
     +'<p class="as-sub">'+t("Everything stays on this phone. You see the whole plan before anything changes, and every part of it can be edited afterwards.")+'</p></div>';}
  /* What Bunyan is for (3.92; owner, 24 Dec): the first question, since it decides which of
     the others are asked and what the app shows after. */
  else if(s==="use"){
    h+=q(t("What do you want Bunyan for?"),t("You can change it any time in Settings."),1);
    h+='<div class="ascards as-use" role="group">'+USES.map(function(u){var on=a.use===u[0];
      return '<button class="ascard as-usec'+(on?' on':'')+'" data-as="use|'+u[0]+'" aria-pressed="'+on+'">'
       +'<span class="as-useart" aria-hidden="true">'+u[3].map(function(n){return art(n,{still:true});}).join("")+'</span>'
       +'<span class="as-uset"><b>'+esc(t(u[1]))+'</b><small>'+esc(t(u[2]))+'</small></span></button>';}).join("")+'</div>';}
  /* Food only: the calories count the days they exercise, wherever they do it. */
  else if(s==="xweek"){
    h+=q(t("How many days a week do you exercise?"),t("Any exercise counts. Your calories are worked out from it."),1);
    h+='<div class="aslist asdays" role="radiogroup">'+[0,1,2,3,4,5,6,7].map(function(d){var on=num(a.xdays)===d;
      return '<button class="asrow radio'+(on?' on':'')+'" role="radio" data-as="xdays|'+d+'" aria-checked="'+on+'" aria-pressed="'+on+'">'
       +'<span>'+esc(d===0?t("I don't exercise"):d===1?t("1 day"):t("{n} days").replace("{n}",d))+'</span><i class="asrow-k" aria-hidden="true"></i></button>';}).join("")+'</div>';}
  /* Sex and age together; height and weight each a screen: a big field with a ruler under
     it to slide (js/ui/ruler.js); what stops Next said under it, not in a toast. */
  else if(s==="sex"){
    h+=q(t("About you"));
    h+=lbl(t("Sex"))+'<div class="ascards as2 aspics">'+pic("sex","m",t("Male"),"",a.sex==="m","male")+pic("sex","f",t("Female"),"",a.sex==="f","female")+'</div>';
    h+='<div class="as-in"><div class="asnum">'+field(a,"age",t("Age"),"numeric",esc(String(a.age)))+ruler("as_age",13,95,1,10,30)+'</div></div>'
     +'<p class="as-err" id="as_err" aria-live="polite">'+esc(a.err||"")+'</p>';}
  else if(s==="height"){
    h+=q(t("How tall are you?"));
    var hin=hInches();
    /* Height in centimetres or in inches (owner, 21 Dec: "some people don't use height in cm"),
       the inches also shown as feet and inches; kept in centimetres either way. */
    h+='<div class="as-in as-one"><div class="asnum"><div class="asnum-u" role="group" aria-label="'+esc(t("Units"))+'">'
       +'<button class="aschip'+(hin?'':' on')+'" data-sethunit="cm" aria-pressed="'+!hin+'">'+esc(t("cm"))+'</button>'
       +'<button class="aschip'+(hin?' on':'')+'" data-sethunit="in" aria-pressed="'+hin+'">'+esc(t("ft · in"))+'</button></div>'
       +(hin?field(a,"height",t("Height (in)")+' <b class="num ashft" id="as_hft" dir="ltr">'+esc(ftIn(num(a.height)))+'</b>',"numeric",num(a.height)?String(Math.round(num(a.height)/2.54)):"")
        :field(a,"height",t("Height (cm)"),"numeric",esc(String(a.height))))+'</div></div>'
     /* Against a wall (owner, 21 Dec): the figure picked, a tape beside it, the head where
        the height is (js/ui/hwall.js). */
     +wallHtml({fig:art(a.sex==="f"?"female":"male",{still:true}),inches:hin,def:a.sex==="f"?163:176,less:esc(t("Shorter")),more:esc(t("Taller"))})
     +'<p class="as-err" id="as_err" aria-live="polite">'+esc(a.err||"")+'</p>';}
  else if(s==="weight"){
    h+=q(t("How much do you weigh?"),t("For your calorie needs. Nothing leaves this phone."));
    var lb=wUnit()!==t("kg");
    h+='<div class="as-in as-one"><div class="asnum"><div class="asnum-u" role="group" aria-label="'+esc(t("Units"))+'">'
       +'<button class="aschip'+(lb?'':' on')+'" data-setunit="kg" aria-pressed="'+!lb+'">'+esc(t("kg"))+'</button>'
       +'<button class="aschip'+(lb?' on':'')+'" data-setunit="lb" aria-pressed="'+lb+'">'+esc(t("lb"))+'</button></div>'
       +field(a,"weight",t("Weight")+' ('+wUnit()+')',"decimal",num(a.weight)?toDisp(num(a.weight)):"","0.1")
       +(lb?ruler("as_weight",66,660,1,8,a.sex==="f"?143:165):ruler("as_weight",30,300,0.5,8,a.sex==="f"?65:75))+'</div></div>'
     +'<p class="as-err" id="as_err" aria-live="polite">'+esc(a.err||"")+'</p>';}
  else if(s==="goal"){
    /* The main goal, one tap; others, if any, on the next screen (js/data/goals.js). */
    /* What the picked one means, in plain words (owner, 27 Dec: "not all the
       people understand everything"). One line, always there, so nothing moves. */
    h+=q(t("What's your main goal?"),holdSays(a)||t(GOALS[a.goal]?GOALS[a.goal].desc:"Tap one to see what it means."),1);
    h+='<div class="ascards asgoals asgrid">'+(doesTrain(a)?GOAL_ORDER:FOODGOALS).filter(function(k){return goalOpen(k,profileOf(a));}).map(function(k){
      return card("goal",k,t(GOALS[k].label),t(GOALS[k].desc),a.goal===k,goalArt(k));}).join("")+'</div>'
     +'<p class="as-err" id="as_err" aria-live="polite">'+esc(a.err||"")+'</p>';}
  else if(s==="goal2"){
    /* Up to two more, each with training days of its own in turn with the main one, the
       textbook's undulating plan. Only goals that are not about calories can be extra. */
    h+=q(t("Anything else?"),t("Up to two more. They get training days of their own."),1);
    var g2=a.goals2||[];
    h+='<div class="ascards asgoals">'+EXTRA_OK.filter(function(k){return k!==a.goal;}).map(function(k){
      var on=g2.indexOf(k)>=0;
      return '<button class="ascard lead'+(on?' on':'')+'" data-asm="goals2|'+k+'" aria-pressed="'+on+'" aria-description="'+esc(t(GOALS[k].desc))+'">'
       +'<span class="as-ico" aria-hidden="true">'+goalArt(k)+'</span><b>'+esc(t(GOALS[k].label))+'</b></button>';}).join("")+'</div>';}
  else if(s==="level"){
    h+=q(t("How long have you been lifting?"),t("Consistently, not counting long breaks."));
    var LD={new:"New to lifting.",some:"Training regularly for six months or more.",
      experienced:"A couple of years, and you know the main lifts.",advanced:"Many years, and progress has slowed right down."};
    h+='<div class="ascards">'+Object.keys(LEVELS).map(function(k,i){return card("level",k,t(LEVELS[k].label),t(LD[k]),a.level===k,grow(i));}).join("")+'</div>';
    /* Experience and recent training are two things (owner, 3 Nov: "a long-time lifter, but
       an inconsistent year and six months almost off"): the skill stays, the fitness and the
       habit need rebuilding. The plan starts at phase 1 again, weights are found afresh after
       a long gap, and food starts from habits before numbers. */
  }
  else if(s==="lapse"){
    h+=q(t("Training lately"));
    var lp=a.lapse||"steady";
    h+='<div class="ascards">'+card("lapse","steady",t("Steady"),"",lp==="steady",cal(0))
     +card("lapse","patchy",t("On and off this past year"),"",lp==="patchy",cal(1))
     +card("lapse","off",t("Mostly off for months"),"",lp==="off",cal(2))+'</div>';
  }
  else if(s==="week"){
    h+=q(t("How many days a week can you train?"),t("What you can keep up on a normal week, not your best one."));
    var fixed=(a.wd||[]).length>=2;
    /* The textbook's sessions a week for this much experience (acute-variables), marked on
       the days it covers, a word on the chip in place of a sentence under them. */
    /* Read from the answers so far (owner, 20 Dec: "should be smart … based on my goal and the
       assessment"): the book's sessions a week go by training status, and a status is what you
       can do now, not what you once did. Mostly off for months, you train a status down until
       you are back (advanced → intermediate → beginner); on and off, an advanced lifter trains
       as an intermediate. The book gives no frequency by goal, so the goal does not move it. */
    var lvNow=statusOf(profileOf(a));
    var fr=KB.frequency(lvNow),pw=fr&&fr.per;
    var lo=pw?(pw.min!=null?pw.min:Math.min(pw.totalBody||3,pw.split||4)):0,hi=pw?(pw.max!=null?pw.max:Math.max(pw.totalBody||3,pw.split||4)):0;
    var dcur=fixed?a.wd.length:a.days;
    /* One row a choice, as the other app asks it (owner, 19 Dec: the word did not fit under
       the number), the book's range marked on its rows. */
    h+='<div class="aslist asdays" role="radiogroup">'+[2,3,4,5,6].map(function(d){
      var rec=lo&&d>=lo&&d<=hi,on=String(dcur)===String(d);
      return '<button class="asrow radio'+(on?' on':'')+(rec?' rec':'')+'" role="radio" data-as="days|'+d+'" aria-checked="'+on+'" aria-pressed="'+on+'">'
       +'<span>'+esc(t("{n} days").replace("{n}",d))+'</span>'+(rec?'<em class="asrec">'+esc(t("Recommended"))+'</em>':'')+'<i class="asrow-k" aria-hidden="true"></i></button>';}).join("")+'</div>';
  }
  else if(s==="mins"){
    h+=q(t("How long is each session?"),t("Warm-up included."),1);
    h+='<div class="aslist" role="radiogroup">'+[30,45,60,75,90].map(function(m){var on=String(a.mins)===String(m);
      return '<button class="asrow radio'+(on?' on':'')+'" role="radio" data-as="mins|'+m+'" aria-checked="'+on+'" aria-pressed="'+on+'"><span>'+esc(m+" "+t("min"))+'</span><i class="asrow-k" aria-hidden="true"></i></button>';}).join("")+'</div>';
    /* The days they train on, if they are fixed: the week is built on those, the rest
       days between a muscle's sessions where the week puts them. */
    h+=lbl(t("Days that are fixed (optional)"))+'<div class="aschips as-wd">'+weekOrder().map(function(n){
        return chip("wd",n,wdName(n),(a.wd||[]).indexOf(n)>=0,true);}).join("")+'</div>';}
  else if(s==="cardio"){
    h+=q(t("Cardio in your plan?"),t("Easy, at a pace you can talk at, and building up week by week."),1);
    h+='<div class="aslist" role="radiogroup">'+[["days","On its own days","rec"],["after","After lifting"],["none","Not in the plan"]].map(function(x){var on=a.cardio===x[0];
      return '<button class="asrow radio'+(on?' on':'')+(x[2]?' rec':'')+'" role="radio" data-as="cardio|'+x[0]+'" aria-checked="'+on+'" aria-pressed="'+on+'"><span>'+esc(t(x[1]))+'</span>'+(x[2]?'<em class="asrec">'+esc(t("Recommended"))+'</em>':'')+'<i class="asrow-k" aria-hidden="true"></i></button>';}).join("")+'</div>';}
  else if(s==="gear"){
    h+=q(t("Where do you train?"),t("Exercises you cannot do are swapped for ones that work the same muscles."));
    h+='<div class="ascards as2 aspics">'+pic("gear","gym",t("A gym"),t("Machines, cables, barbells and dumbbells."),a.gear==="gym","gym")
     +pic("gear","home",t("At home, with dumbbells"),t("Dumbbells, bands or a kettlebell, and a bench or a chair."),a.gear==="home","homegym")
     +pic("gear","bw",t("Bodyweight only"),t("No equipment: the floor and your own weight."),a.gear==="bw","pushup")
     +pic("gear","custom",t("Something else"),t("Pick exactly what you have"),a.gear==="custom","kit")+'</div>';}
  else if(s==="gearx"){
    h+=q(t("An invitation or a plan"));
    h+=kitPicker(a.kit||[],a.kq,"as_kq");}
  /* Body weight has two weeks in it: with something to hang from there are chin-ups for the back and
     biceps, without there are not (4.62, engine/plan.js needsBar). */
  else if(s==="bar"){
    h+=q(t("Do you have a bar to hang from?"))+'<div class="aslist" role="radiogroup">'+[["yes","Yes, I have one"],["no","No bar"]].map(function(x){var on=a.bar===x[0];
      return '<button class="asrow radio'+(on?' on':'')+'" role="radio" data-as="bar|'+x[0]+'" aria-checked="'+on+'" aria-pressed="'+on+'"><span>'+esc(t(x[1]))+'</span><i class="asrow-k" aria-hidden="true"></i></button>';}).join("")+'</div>';}
  else if(s==="focus"){
    h+=q(t("What do you want to bring up?"),t("Pick as many as you like."),1);
    /* Each muscle, then its parts (owner, 9 Nov: "the three shoulder muscles, and the
       same for the other muscles"): a part gets an exercise that works it, first in its
       day (js/data/parts.js, js/engine/build.js). The whole and its parts replace one
       another. */
    var fo=a.focus||[],picked=focusMuscles(fo);
    /* What is picked, at the top, each one a tap to take off; then the muscles by region,
       one row each. A row opens to its parts (one open at a time: the one last touched
       stays open across a re-render); a muscle with no parts is picked by its row. */
    var label=function(id){return id.indexOf(".")>0?t(partLabel(id)):focusName(id);};
    /* As the other app asks it (owner, 19 Dec): the muscles as chips, Full body first (no
       muscle brought up, every one its share), and the body under them with the picks lit;
       a muscle on the body is a tap too. A chip is on when the muscle or any part of it is
       picked; tapped then, the muscle and its parts come off. */
    /* Full body lights the whole figure (owner, 20 Dec); otherwise the picks, parts as their muscle. */
    var flit={};if(fo.length)fo.forEach(function(id){flit[id]="p";});else FOCUS.forEach(function(x){flit[x[0]]="p";flit["Core.pf"]="p";});
    var fm=FOCUS.map(function(x){return x[0];}),tp=function(side){return function(sh){if(sh==="pelvic")return 'data-asm="focus|Core.pf"';var m=shapeOwner(sh,side,fm);return m?'data-asm="focus|'+m+'"':"";};};
    h+='<div class="asfchips" aria-live="polite">'
     +'<button class="aschip'+(fo.length?'':' on')+'" data-asnone="focus" aria-pressed="'+!fo.length+'">'+esc(t("Full body"))+'</button>'
     +FOCUS.map(function(x){var on=picked.indexOf(x[0])>=0;
        /* A woman's pelvic floor has its own, after Core (owner, 26 Dec); Core is then the rest of it. */
        if(x[0]==="Core"&&a.sex==="f")on=fo.some(function(f){return /^Core/.test(f)&&f!=="Core.pf";});
        return '<button class="aschip'+(on?' on':'')+'" data-asfm="'+x[0]+'" aria-pressed="'+on+'">'+esc(focusName(x[0]))+'</button>';}).join("")
     +(a.sex==="f"?(function(on){return '<button class="aschip'+(on?' on':'')+'" data-asm="focus|Core.pf" aria-pressed="'+on+'">'+esc(t("Pelvic floor"))+'</button>';})(fo.indexOf("Core.pf")>=0):'')+'</div>';
    h+='<div class="asfbody">'+bodySvg(flit,"","asfig",tp("f"),tp("b"))
     +'<div class="asfbody-k" aria-hidden="true"><span>'+esc(t("Front side"))+'</span><span>'+esc(t("Back side"))+'</span></div>'
     +(fo.indexOf("Core.pf")>=0?'<div class="asfpelv">'+pelvisSvg(esc(t("Pelvic floor")))+'<p>'+esc(t("A sling of muscle inside the pelvis, from the pubic bone to the tailbone."))+'</p></div>':'')+'</div>';
    var parted=fo.some(function(id){return id.indexOf(".")>0;});
    h+='<details class="asparts-d"'+(a.fparts!=null?(a.fparts?' open':''):(parted?' open':''))+'><summary class="as-l">'+esc(t("Parts of a muscle"))+'<span class="ico ico-chev asfm-c" aria-hidden="true"></span></summary>';
    /* Each muscle a row with its own picture (js/data/bodymap.js, framed on its side and
       half of the body, the muscle lit) and what it is in plain words; a row opens to the
       muscle drawn larger and its parts as cards, each with its anatomical name, where
       it is and what trains it, the parts picked lit on the drawing. */
    /* A muscle's picture faces the side its picks are drawn on (owner, 20 Dec: "the figure
       is showing the back side when I click quads"): the shin and the front delts face
       forward, the soleus and the rear delts away. When a pick turns it over, it flips on
       its upright axis to the new side (.bmflip, index.html). */
    var fig=function(m,lit,cls){var mm=MUS[m]||["f","upper"],c=classes(lit),hf=Object.keys(c.f).length+c.pf.length,hb=Object.keys(c.b).length+c.pb.length;
      var side=hf&&!hb?"f":hb&&!hf?"b":mm[0],k=m+(cls||""),was=(V.fside=V.fside||{})[k];V.fside[k]=side;
      return bodyView(lit,side,mm[1],"",(cls||"")+(was&&was!==side?" bmflip":""));};
    h+=REGIONS.map(function(rg){
      return '<section class="asreg"><h3>'+esc(t(rg[0]))+'</h3>'+rg[1].map(function(m){
        /* Parts top to bottom where they stack (owner, 21 Dec: upper, lower, middle read out of order). */
        var ord=PORDER[m],pi=function(id){return ord?ord.indexOf(id.split(".")[1]):0;};
        var ps=partsOf(m).sort(function(x,y){return pi(x.id)-pi(y.id);}),whole=fo.indexOf(m)>=0,mine=fo.filter(function(f){return f.indexOf(m+".")===0;}).sort(function(x,y){return pi(x)-pi(y);}),on=whole||mine.length;
        /* The row's picture agrees with the big figure: lit when picked, a shade when not. */
        var lit={};if(mine.length)mine.forEach(function(f){lit[f]="p";});else lit[m]=whole?"p":"s";
        var full=!on&&picked.length>=FOCUS_MAX,sub=MUS[m]?t(MUS[m][2]):"";
        var state=whole?t("All of it"):mine.map(function(f){return t(partLabel(f));}).join(t(", "));
        var head='<span class="asfm-fig">'+fig(m,lit)+'</span><span class="asfm-t"><span class="asfm-n">'+esc(focusName(m))+'</span>'
          +'<span class="asfm-s">'+esc(on?state:sub)+'</span></span>';
        var card=function(id,title,desc,sel,off){return off&&!sel
          ?'<button class="aspart off" disabled aria-disabled="true"><span class="aspart-k" aria-hidden="true"></span><b>'+esc(title)+'</b><span>'+esc(t("Needs equipment"))+'</span></button>'
          :'<button class="aspart'+(sel?' on':'')+'" data-asm="focus|'+esc(id)+'" aria-pressed="'+(sel?"true":"false")+'">'
          +'<span class="aspart-k" aria-hidden="true"></span><b>'+esc(title)+'</b><span>'+esc(desc)+'</span></button>';};
        return '<details class="asfm-d" name="asfm" data-m="'+esc(m)+'"'+((a.fopen===m)?' open':'')+'><summary class="asfm'+(on?' on':'')+(full?' full':'')+'">'+head
          +'<span class="asfm-c-w">'+(on||!ps.length?'':'<span class="asfm-np">'+esc(t("{n} parts")).replace("{n}",'<bdi class="num">'+ps.length+'</bdi>')+'</span>')
          +'<span class="ico ico-chev asfm-c" aria-hidden="true"></span></span></summary>'
          +'<div class="asfm-body"><div class="asfm-big">'+fig(m,lit,"big")+'</div><div class="asparts">'
          +card(m,t("All of it"),t("Every part of it, evenly"),whole)
          +ps.map(function(pp){return card(pp.id,t(pp.label),t(pp.sub),fo.indexOf(pp.id)>=0,!partOk(pp.id,a));}).join("")+'</div></div></details>';}).join("")+'</section>';}).join("")+'</details>';
  ;}
  else if(s==="nolift"){
    h+=q(t("Any lifts you won't do?"),t("They are left out of your plan."),1);
    var no=a.nolift||[],noOn=!!(a.lo||{}).nolift,own=no.filter(function(n){return NOLIFT.indexOf(n)<0;}),nch=function(n){return chip("nolift",n,exName(n),no.indexOf(n)>=0,true);};
    h+='<label class="as-sq"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'
     +'<input id="as_nq" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="'+esc(t("Search exercises"))+'" value="'+esc(a.nq||"")+'" aria-label="'+esc(t("Search exercises"))+'"></label>'
     +'<div class="asnl-r" aria-live="polite">'+liftHits(a)+'</div>'
     /* What they found themselves first, each a tap to put back; then the usual ones. */
     +'<div class="asnl-c"'+(lqNorm(a.nq)?' hidden':'')+'>'
     +(own.length?lbl(t("Left out"))+'<div class="aschips">'+(noOn?own:own.slice(0,8)).map(nch).join("")
       +(own.length>8?'<button class="aschip aslk-c" data-k="more:nolift" data-aslo="nolift" aria-expanded="'+noOn+'">'+(noOn?esc(t("Show less")):esc(t("Show all {n}")).replace("{n}",'<bdi class="num">'+own.length+'</bdi>'))+'<i class="aslk-cv" aria-hidden="true">'+glyph("caret")+'</i></button>':'')+'</div>'
       +lbl(t("Often left out")):'')
     +'<div class="aschips">'+NOLIFT.map(nch).join("")+'</div></div>';}
  else if(s==="life"){
    h+=q(t("The rest of your day"),t("Outside training. It sets your daily calories, not your training; the weekly check-in corrects it from your weigh-ins."));
    h+='<div class="ascards">'+card("job","desk",t("Mostly sitting"),t("A desk, a car, a sofa."),a.job==="desk",job(0))
     +card("job","some",t("Some walking"),t("On your feet now and then, errands, stairs."),a.job==="some",job(1))
     +card("job","feet",t("On my feet most of the day"),t("Shop floor, teaching, nursing, a lot of walking."),a.job==="feet",job(2))
     +card("job","physical",t("Physical work"),t("Lifting, carrying, building, farming."),a.job==="physical",job(3))+'</div>';}
  else if(s==="limits"){
    h+=q(t("Anything to work around?"),t("A sore spot steers the plan away from what loads it. This is not a diagnosis: pain that lasts or is sharp deserves a physio."));
    h+=mchips("limits",LIMITS,a.limits)+lbl(t("A part you can't use"))+mchips("limits",LOST,a.limits);

    /* The overhead squat self-check (js/knowledge/assessments.js, 12.3): what they notice
       maps to the muscles to calm and to wake (engine/corrective.js), in every warm-up. */
    /* How to do it is behind the ?, not a paragraph on the page (owner, 19 Dec). */
    h+='<details class="ashow"><summary class="as-l">'+esc(t("A quick squat check (optional)"))+'<span class="zc-q" aria-label="'+esc(t("How"))+'">?</span></summary>'
     +'<p class="as-sub">'+esc(t("Barefoot, feet shoulder-width and pointing ahead, arms straight overhead. Squat to about chair height five times, in front of a mirror or filmed from the front and the side. Tick what you see."))+'</p></details>'
     +mlist("faults",FAULTS_ASK,a.faults||[]);
  }
  else if(s==="health"){
    h+=q(t("Any of these apply to you?"),t("The standard questions before starting a new programme. Tick any that apply to you."));
    h+=mlist("health",HEALTH,a.health||[],HEALTH_SHORT,"None of these");
    /* Safety, so it stays: said only once something is ticked. */
    if(((a.health||[]).length||(a.conds||[]).length)&&!doesTrain(a))h+='<p class="as-note as-warnl">'+t("Then check with your doctor or a dietitian before you change how you eat.")+'</p>';
    else if((a.health||[]).length)h+='<p class="as-note as-warnl">'+t("Then check with your doctor or a qualified exercise professional before hard training. Until then your plan keeps to low and moderate effort: no jumps and no intervals.")+'</p>';
    if(num(a.age)>45&&doesTrain(a))h+='<p class="as-note">'+t("Over 45 and not used to hard efforts? Check with a qualified exercise professional before training at a vigorous intensity.")+'</p>';
    /* Which condition, so the plan can follow the book's guidelines for it (engine/
       conditions.js), not only stay easy. */
    h+=lbl(t("Conditions a doctor told you about"))
     +mlist("conds",condsFor(a),a.conds||[],COND_SHORT);
    var cl=condLines(rulesFor(profileOf(a)),profileOf(a));
    if(cl.length&&doesTrain(a))h+='<p class="as-note">'+esc(t("Your plan follows the training guidelines for these. Your doctor's advice comes first."))+'</p>';}
  /* From sixty (4.77): what they can do today, and weight that went by itself. */
  else if(s==="older"){
    var sy=a.steady||{},yn=function(w,k,v,x){var on=String(v)===x[0];return '<button class="aschip'+(on?' on':'')+'" role="radio" aria-checked="'+on+'" data-asb="'+k+'|'+x[0]+'|'+w+'">'+esc(t(x[1]))+'</button>';},
      ask=function(w,k,v,text){return lbl(t(text))+'<div class="aschips" role="radiogroup" aria-label="'+esc(t(text))+'">'+[["1","Yes"],["0","No"]].map(function(x){return yn(w,k,v,x);}).join("")+'</div>';};
    h+=q(t("A few more about you"),t("So the start is safe and right for you."),1);
    if(doesTrain(a))h+=ask("steady","chair",sy.chair,"Can you get up from a chair without using your hands?")+ask("steady","fall",sy.fall,"Have you fallen in the past year?");
    if(!a.add||doesFood(a))h+=ask("steady","lost",sy.lost,"Have you lost weight in the past six months without trying?");
    if(String(sy.lost)==="1")h+='<p class="as-note as-warnl">'+esc(t("At your age that is worth a doctor's look, even if you feel well. Until then your food holds your weight: nothing is taken off."))+'</p>';
    h+='<p class="as-err" id="as_err" aria-live="polite">'+esc(a.err||"")+'</p>';}
  else if(s==="medicine"){
    var md=a.medi||{},ask2=function(k,text){return lbl(t(text))+'<div class="aschips" role="radiogroup" aria-label="'+esc(t(text))+'">'+[["1","Yes"],["0","No"]].map(function(x){var on=String(md[k])===x[0];
      return '<button class="aschip'+(on?' on':'')+'" role="radio" aria-checked="'+on+'" data-asb="'+k+'|'+x[0]+'|medi">'+esc(t(x[1]))+'</button>';}).join("")+'</div>';};
    h+=q(t("Your doctor's advice"),t("Your plan follows it."),1);
    if((a.conds||[]).indexOf("diabetes")>=0){h+=ask2("sugar","Do you take insulin, or tablets that lower your sugar?");
      if(String(md.sugar)==="1")h+=ask2("ok","Has your doctor said you can eat less to lose weight?")
        +'<p class="as-note as-warnl">'+esc(t("Know the signs of low sugar: shaking, sweating, confusion. Keep something sweet with you when you train."))+'</p>';}
    if((a.conds||[]).indexOf("kidney_disease")>=0)h+='<div class="as-in"><div class="asnum">'+field({bad:a.bad},"protein",t("Protein your doctor or dietitian set (g a day)"),"numeric",esc(String(md.protein||"")))+'</div></div>'
      +'<p class="as-note">'+esc(t("Leave it empty if you were not given a number: yours is kept low."))+'</p>';
    h+='<p class="as-err" id="as_err" aria-live="polite">'+esc(a.err||"")+'</p>';}
  else if(s==="meals"){
    h+=q(t("How many meals a day?"));
    h+='<div class="aslist" role="radiogroup">'+[3,4,5,6].map(function(m){var on=String(a.meals)===String(m);
      return '<button class="asrow radio'+(on?' on':'')+'" role="radio" data-as="meals|'+m+'" aria-checked="'+on+'" aria-pressed="'+on+'"><span class="num">'+m+'</span><i class="asrow-k" aria-hidden="true"></i></button>';}).join("")+'</div>';
    h+=lbl(t("Protein powder"))+'<div class="ascards as2">'+card("powder","1",t("I use it"),"",!!a.powder)+card("powder","0",t("No powder"),"",!a.powder)+'</div>';}
  /* 4.87 (owner, 28 Dec: "it can also be a question in the assessment, if the user prefers which option"). */
  else if(s==="mweek"){
    /* Three days of each, a breakfast and a dinner: seen, not explained. */
    var fits=function(ids){return ids.map(function(id){return (FOODDB||[]).filter(function(f){return f.id===id;})[0];}).filter(function(f){return f&&foodPhoto(f)&&allowed(f,{diet:a.diet,avoid:a.avoid||[]});}).slice(0,3);},
      am=fits(["egg_boiled","ful","mango","oats","banana","apple"]),pm=fits(["salmon_ck","koshari","kofta","lentils","rice_egyptian","potato_baked"]),
      ph=function(f){return '<img src="'+foodPhoto(f)+'" alt="" decoding="async">';},days=function(x,y){return am.length<3||pm.length<3?'':'<span class="aswk" aria-hidden="true">'+[0,1,2].map(function(n){return '<span>'+ph(am[x?n:0])+ph(pm[y?n:0])+'</span>';}).join("")+'</span>';};
    h+=q(t("Your week of meals"));
    h+='<div class="aslist" role="radiogroup">'+[["vary","Different every day",1,1],["mix","Same breakfast",0,1],["same","Same every day",0,0]].map(function(x){var on=a.mweek===x[0];
      return '<button class="asrow radio two'+(on?' on':'')+'" role="radio" data-as="mweek|'+x[0]+'" aria-checked="'+on+'" aria-pressed="'+on+'"><span>'+esc(t(x[1]))+days(x[2],x[3])+'</span><i class="asrow-k" aria-hidden="true"></i></button>';}).join("")+'</div>';}
  else if(s==="diet"){
    h+=q(t("How do you eat?"));
    h+='<div class="ascards">'+[["any","Everything"],["veg","Vegetarian"],["pesc","Pescatarian"],["vegan","Vegan"]].map(function(x){
      return card("diet",x[0],t(x[1]),"",a.diet===x[0]);}).join("")+'</div>';}
  else if(s==="avoid"){
    /* Two cards of rows, by kind (owner, 22 Dec: "more options … like an app"): what a body
       reacts to, and what someone does not eat; each is a rule on the food list
       (engine/mealplan.js AVOID_OPTS). */
    h+=q(t("Anything to leave out?"),t("The meal plan never uses it."),1);
    h+=AVOID_OPTS.map(function(g){return '<div class="as-l">'+esc(t(g[0]))+'</div>'+mlist("avoid",g[1],a.avoid||[]);}).join("")
     /* What the rules rest on, said where an allergy is ticked (3.88). */
     +'<p class="as-note">'+esc(t("Goes by how each dish is usually made. With an allergy, check the label or the recipe."))+'</p>';}
  else if(s==="women"){
    var wc=a.conds||[],pfOn=(a.focus||[]).indexOf("Core.pf")>=0,none=!pfOn&&!wc.some(function(c){return WOMEN.indexOf(c)>=0;});
    h+=q(t("Any of these for you?"),t("Your training and food are built around it."),1);
    h+='<div class="aslist" role="group"><button class="asrow'+(none?' on':'')+'" data-asnone="women" aria-pressed="'+none+'"><span>'+esc(t("None of these"))+'</span><i class="asrow-k" aria-hidden="true"></i></button>'
     +CONDS_ASK.filter(function(x){return WOMEN.indexOf(x[0])>=0&&x[0]!=="pregnancy_late"&&(num(a.age)<=BIRTH_AGE||x[0]==="pelvic_symptoms");}).map(function(x){var pg=x[0]==="pregnancy_early",on=pg?isPreg(a):wc.indexOf(x[0])>=0;if(pg)x=[wc.indexOf("pregnancy_late")>=0?"pregnancy_late":x[0],"I'm pregnant"];
        return '<button class="asrow'+(on?' on':'')+'" data-asm="conds|'+x[0]+'" aria-pressed="'+on+'"><span>'+esc(t(x[1]))+'</span><i class="asrow-k" aria-hidden="true"></i></button>';}).join("")
     +(doesTrain(a)?'<button class="asrow'+(pfOn?' on':'')+'" data-asm="focus|Core.pf" aria-pressed="'+pfOn+'"><span>'+esc(t("I want to train my pelvic floor"))+'</span><i class="asrow-k" aria-hidden="true"></i></button>':'')+'</div>';
    if(wc.some(function(c){return WOMEN.indexOf(c)>=0;}))h+='<p class="as-note as-warnl">'+esc(t("Your doctor's or midwife's advice comes first. Stop and call them if you bleed, feel dizzy, or have pain in your chest, stomach or calf."))+'</p>';}
  else if(s==="preg"||/^birth/.test(s)){
    var bb=(s==="preg"?a.preg:a.birth)||{},bch=function(k,l){return '<div class="aschips" role="radiogroup">'+l.map(function(x){return '<button class="aschip'+(String(bb[k])===String(x[0])?' on':'')+'" role="radio" aria-checked="'+(String(bb[k])===String(x[0]))+'" data-asb="'+k+'|'+x[0]+(s==="preg"?'|preg':'')+'">'+esc(t(x[1]))+'</button>';}).join("")+'</div>';};
    if(s==="preg")h+=q(t("About your pregnancy"))+lbl(t("When is your baby due?"))+'<input id="as_due" class="affield as-date" type="date" aria-label="'+esc(t("When is your baby due?"))+'" min="'+today()+'" value="'+esc(bb.due||"")+'">'
     +'<p class="as-err" id="as_err" aria-live="polite">'+esc(a.err||"")+'</p>'
     +lbl(t("Has your doctor or midwife said you can train?"))+bch("ok",[["1","Yes"],["0","Not yet"]])
     +'<p class="as-note">'+esc(t("Not yet, too, if you have bleeding, a low placenta, high blood pressure, a stitch in the cervix, or early labour now or before."))+'</p>';
    else if(s==="birth")h+=q(t("About the birth"))+lbl(t("When was it?"))+'<input id="as_birth" class="affield as-date" type="date" aria-label="'+esc(t("When was it?"))+'" max="'+today()+'" value="'+esc(bb.at||"")+'">'
     +'<p class="as-err" id="as_err" aria-live="polite">'+esc(a.err||"")+'</p>'
     +lbl(t("How was it?"))+bch("how",[["v","Vaginal birth"],["c","Caesarean"]]);
    else if(s==="birthfeed")h+=q(t("Feeding and your check-up"))+lbl(t("Are you breastfeeding?"))+bch("feed",[["full","Yes"],["part","Partly"],["no","No"]])
     +lbl(t("Has your doctor or midwife said you can train?"))+bch("ok",[["1","Yes"],["0","Not yet"]]);
    else if(s==="birthnow")h+=q(t("Any of these now?"),t("They change what is safe for you."))+mlist("bsigns",BSIGNS,a.bsigns||[],null,"None of these");
    else h+=q(t("Ready to run or jump?"),t("Tick what you can do with no leaking, heaviness or pain."))+mlist("bchecks",BCHECKS,a.bchecks||[]);}
  else if(s==="style"){
    /* Several kitchens at once (owner, 19 Dec), or a mix of all of them. */
    h+=q(t("Which food do you like?"),t("Pick one or more. The meal plan uses it first."),1);
    var stl=String(a.style||"egy").split(",");
    /* Each kitchen with its picture and three of the dishes its plates are made of
       (engine/mealplan.js PLATES), so a choice shows what it brings (owner, 22 Dec: "like
       an app"). */
    h+='<div class="aslist as-kit">'+STYLES.map(function(x){var on=stl.indexOf(x[0])>=0,ds=(KITCHEN[x[0]]||[]).map(foodById).filter(Boolean);
      return '<button class="asrow'+(on?' on':'')+'" data-as="style|'+x[0]+'" aria-pressed="'+on+'">'
       +(ds.length?foodPic(ds[0],"as-kpic"):'<span class="fpic as-kpic" aria-hidden="true">'+glyph("bowl")+'</span>')
       +'<span class="as-kt"><span>'+esc(t(x[1]))+'</span>'+(ds.length?'<small>'+esc(ds.map(foodName).join(S.prefs.lang==="ar"?"، ":", "))+'</small>':'')+'</span>'
       +'<i class="asrow-k" aria-hidden="true"></i></button>';}).join("")+'</div>';}
  else if(s==="likes"){
    h+=q(t("Any foods you like?"),t("The meal plan is written from them."),1);
    /* Foods to say you like: every food the meal plan can serve, by what it is in a
       meal, only those this diet and these exclusions allow; the first few of each kind
       in sight, the rest a tap away. Their own kitchen's first. */
    if(FOODDB&&!FOODDB.length)h+='<p class="as-sub">'+esc(t("The foods did not load. Try again, or go on without."))+'</p><button class="btn g sm" data-asfoods="1">'+esc(t("Try again"))+'</button>';
    else if(FOODDB){
      h+='<label class="as-sq"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'
       +'<input id="as_lq" type="search" enterkeyhint="search" autocomplete="off" placeholder="'+esc(t("Search every food"))+'" value="'+esc(a.lq||"")+'" aria-label="'+esc(t("Search every food"))+'"></label>'
       +'<div class="aslk-list">'+likesList(a)+'</div>';}
    else h+='<p class="as-sub" role="status">'+esc(t("Loading the foods…"))+'</p>';}
  else if(s==="sleep"){
    h+=q(t("How do you sleep?"),t("Most nights. Short sleep slows recovery, so the plan asks a little less of you."));
    /* The book's hours a night (KB.sleep) marked on the chip they fall in. */
    var sl=KB.sleep();
    h+='<div class="aslist" role="radiogroup">'+[[5,t("Under 6 hours")],[6.5,t("6 to 7 hours")],[8,t("7 hours or more")]].map(function(x){
      var on=String(a.sleep>=7?8:a.sleep)===String(x[0]),rec=sl&&x[0]>=sl.min&&x[0]<=sl.max;
      return '<button class="asrow radio'+(on?' on':'')+(rec?' rec':'')+'" role="radio" data-as="sleep|'+x[0]+'" aria-checked="'+on+'" aria-pressed="'+on+'"><span>'+esc(x[1])+'</span>'+(rec?'<em class="asrec">'+esc(t("Recommended"))+'</em>':'')+'<i class="asrow-k" aria-hidden="true"></i></button>';}).join("")+'</div>';
  }
  else if(s==="stress"){
    h+=q(t("Stress from work and life, lately"));
    var st=a.stress||"normal";
    h+='<div class="ascards">'+card("stress","low",t("Low stress"),"",st==="low",mind(0))
     +card("stress","normal",t("Normal stress"),"",st==="normal",mind(1))
     +card("stress","high",t("High stress"),"",st==="high",mind(2))+'</div>';
  }
  else if(s==="result")h+=result(a);
  return h;}

/* What the meals were built from, said: the meals a day, the style, what is left out,
   the foods they picked or log that made it in, and a usual meal served again. */
function mealsWhy(a,meals){
  var P=foodPrefs(a),eat=(P.habits&&P.habits.eaten)||{},likes=a.likes||[],mine=[],usual=0,ar=S.prefs.lang==="ar";
  meals.forEach(function(m){if(m.usual)usual++;m.items.forEach(function(it){if((likes.indexOf(it.fid)>=0||eat[it.fid])&&mine.indexOf(it.fid)<0)mine.push(it.fid);});});
  var x=fill(t("Built for {n} meals a day, {s}"),{n:num(a.meals)||4,s:String(a.style||"egy").split(",").map(function(k){return t({intl:"international food first",mixed:"a mix of every kitchen",lev:"Levantine food first",gulf:"Gulf food first",med:"Mediterranean food first"}[k]||"Egyptian home food first");}).join(ar?" و":", ")});
  if(a.diet&&a.diet!=="any")x+=", "+t({veg:"vegetarian",pesc:"pescatarian",vegan:"vegan"}[a.diet]||a.diet);
  if((a.avoid||[]).length)x+=", "+t("without")+" "+a.avoid.map(function(v){return v.charAt(1)===":"?leftName(v):t((AVOIDS.filter(function(z){return z[0]===v;})[0]||[v,v])[1]).toLowerCase();}).join(ar?" و":", ");
  x+=".";
  if(mine.length)x+=" "+t("With your foods:")+" "+mine.slice(0,6).map(function(id){return foodName({fid:id});}).join(ar?"، ":", ")+".";
  if(usual)x+=" "+t(usual===1?"One of them is a meal you eat often, sized for your targets.":"{n} are meals you eat often, sized for your targets.").replace("{n}",usual);
  if(!mine.length&&!likes.length)x+=" "+t("Pick foods you like above, or log a few days of food, and the plan is written from them.");
  return x;}

/* Why the built week looks as it does, from what it was built on. */
function builtWhy(a,plan){
  var p=profileOf(a),fr=plan.built.freq||{},twice=Object.keys(fr).filter(function(m){return fr[m]>=2;}).length;
  var x=t(p.wd.length?"Built on the days you gave":"Built from your answers")+": "
    +t(twice?"each muscle trained {n} times a week, with a rest day between sessions on it.":"the whole body each session, with a rest day between.")
      .replace("{n}",Math.max.apply(null,Object.keys(fr).map(function(m){return fr[m];}).concat([1])));
  if(p.focus.length){var fm=p.focus.map(function(m){return m.indexOf(".")>0?t(partLabel(m)):tm(m).trim();}),and=S.prefs.lang==="ar"?" و":" and ";
    x+=" "+t(fm.length>1?"More for {m}, and they go first in their sessions.":"More for {m}, and it goes first in its sessions.")
      .replace("{m}",fm.length>1?fm.slice(0,-1).join(S.prefs.lang==="ar"?"، ":", ")+and+fm[fm.length-1]:fm[0]);}
  if(p.stress==="high"||(p.sleep>0&&p.sleep<6))x+=" "+t("Volume at the bottom of the range while sleep or stress slow recovery.");
  var rc=recoverOf(p);
  if(rc===-0.5&&p.sleep>0&&p.sleep<7)x+=" "+t("A little under the middle of the range: six to seven hours of sleep recovers less than a full night.");
  else if(rc===1)x+=" "+t("A little over the middle of the range: you sleep well and stress is low.");
  if(p.back)x+=" "+t("Built lighter than your experience while you get back into it; after about 12 workouts the coach offers to bring it back up.");
  if((a.nolift||[]).length)x+=" "+t("Without the lifts you left out.");
  return x;}

/* The goal asks for less food and their food will not go down: why, where it is picked and on the plan. */
function holdSays(a){var w=goalOf(a.goal||"maintain").kcal<0?whyNoCut(profileOf(a)):"";
  return w&&WHOCUT[w]?t(WHOCUT[w])+" "+t(holdFood(w)):"";}
/* What the energy target means, said once: maintenance, the change, the pace. */
function kcalWhy(a,r){
  var d=r.tg.kcal-r.td,G=goalOf(a.goal);
  var line=t("Maintenance is about {m} kcal a day.").replace("{m}",fmtN(Math.round(r.td/10)*10));
  if(holdSays(a))return line+" "+holdSays(a);
  if(Math.abs(d)<40)return line+" "+t("Your target holds you there.");
  /* About 7,700 kcal to a kilo of body weight; a guide, not a promise. */
  var kg=Math.abs(d)*7/7700,pace=kg<0.15?t("slowly"):t("about {k} kg a week").replace("{k}",(Math.round(kg*20)/20).toFixed(2).replace(/0$/,""));
  return line+" "+t(d<0?"{d} kcal less a day, to lose {p}.":"{d} kcal more a day, to gain {p}.")
    .replace("{d}",fmtN(Math.abs(Math.round(d/10)*10))).replace("{p}",pace)
    +(G.kcal<0?" "+t("Eat at least this; much less and you lose muscle with the fat."):"");}

/* The result, as the owner drew it (26 Oct): the goal, then three cards — the day's
   targets as tiles, the training as its days (each with its first exercise's picture,
   opening to the whole day) and its weekly load per muscle, and the meals as cards —
   and Back and Use this plan side by side. */
var MUSCLE_INK={Chest:"--accent",Back:"--mac-p",Shoulders:"--gold",Quads:"--accentHi",Hamstrings:"--ok",Glutes:"--mac-f",Biceps:"--mac-c",Triceps:"--warning"};
var MEAL_GLYPH=[[/breakfast|فطار|فطور/i,"grain"],[/lunch|غدا/i,"bowl"],[/dinner|عشا/i,"flame"],[/snack|سناك/i,"avocado"]];
/* A food by its Arabic name where the database has one, as the Food page shows it. */
function foodLabel(x){return foodName(x);}
function tile(ico,v,label){return '<div class="as-tile">'+(ico.indexOf("tb:")===0?'<svg class="gl" viewBox="0 0 24 24" aria-hidden="true">'+tabler(ico.slice(3))+'</svg>':glyph(ico))+'<b class="num">'+v+'</b><span>'+esc(label)+'</span></div>';}
/* The reasoning behind a card, folded (owner, 21 Dec: the plan page "looks like too much"):
   the card shows its figures; Why? opens the sentences. */
function whyFold(ps){ps=ps.filter(Boolean);if(!ps.length)return "";
  return '<details class="pcf-why as-whyf"><summary>'+esc(t("Why?"))+'</summary>'+ps.map(function(p){return '<p class="'+p[0]+'">'+p[1]+'</p>';}).join("")+'</details>';}
function cardHead(ico,label){return '<div class="as-ch">'+glyph(ico)+'<span>'+esc(label)+'</span></div>';}
/* Coming back after a lapse: what the plan does about it, training and food. */
function backCard(a){
  var L=[t("A lighter first block (stabilisation): higher reps, slower, to rebuild joints, tendons and the habit before the heavy work."),
    t("Your working weights found afresh: where your last time on a lift is six weeks old or more, the set asks you to start lighter and find today's weight."),
    t("A full rest day between sessions on the same muscles: soreness comes back hard after time off."),
    t("Food: two habits first, protein every day and logging most days. Calories are fine-tuned at the weekly check-in once the log is steady.")];
  /* Folded to its title and one line (owner, 22 Dec: "minimized"); the four changes open on a tap. */
  return '<section class="ascard2 condcard backcard2" data-k="backcard"><details><summary>'+cardHead("info",t("Coming back"))
   +'<p class="as-note">'+esc(t("A lighter start: four changes while you get back into it."))+'</p>'+glyph("chev","as-chev")+'</summary>'
   +'<ul class="cond-l">'+L.map(function(x){return '<li>'+esc(x)+'</li>';}).join("")+'</ul>'
   +'<p class="as-note">'+esc(t("Goals you can keep beat goals that look good: the surest way back to it."))+'</p></details></section>';}
/* The day's targets drawn (3.61, owner 22 Dec: "these pages could be really enhanced"):
   the calories as a ring cut into protein, carbs and fat by the energy each brings (4, 4
   and 9 a gram), the figure in its middle; beside it the three in grams with their
   share; water and steps on one quiet line under. */
function dayRing(tg){
  var M=[["p",tg.p,4,"Protein","shaker"],["c",tg.c,4,"Carbs","grain"],["f",tg.f,9,"Fat","avocado"]],T=0;
  M.forEach(function(m){T+=(+m[1]||0)*m[2];});
  var R=52,at=0,arcs=T?M.map(function(m){var v=(+m[1]||0)*m[2]/T*100,c='<circle class="fpl-'+m[0]+'" cx="60" cy="60" r="'+R+'" pathLength="100" stroke-dasharray="'+Math.max(0,v-1).toFixed(2)+' 100" stroke-dashoffset="'+(-at).toFixed(2)+'"/>';at+=v;return c;}).join(""):"";
  var h='<div class="as-dring"><div class="as-kcal as-kcal2"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="as-rtrack" cx="60" cy="60" r="'+R+'"/><g transform="rotate(-90 60 60)">'+arcs+'</g></svg>'
   +'<b class="num">'+fmtN(tg.kcal)+'</b><span>'+t("kcal")+'</span></div><ul class="as-mac">'
   +M.map(function(m){var pc=T?Math.round((+m[1]||0)*m[2]/T*100):0;
      return '<li class="'+m[0]+'"><i aria-hidden="true"></i><span>'+esc(t(m[3]))+'</span><b class="num">'+m[1]+tu(" g")+'</b><small class="num">'+pc+'%</small></li>';}).join("")+'</ul></div>';
  var ex=[];
  if(tg.water)ex.push('<span>'+glyph("drop")+'<b class="num">'+(tg.water/1000).toFixed(1)+' L</b> '+esc(t("Water"))+'</span>');
  if(tg.steps)ex.push('<span><svg class="gl" viewBox="0 0 24 24" aria-hidden="true">'+tabler("footsteps")+'</svg><b class="num">'+fmtN(tg.steps)+'</b> '+esc(t("Steps"))+'</span>');
  return h+(ex.length?'<div class="as-ex">'+ex.join("")+'</div>':'');}
/* The week's training load on the body, front and back: each muscle lit by its weekly
   hard sets against the bottom of its range where the goal has one (fully lit: reached),
   else against the most most people recover from (the bars' own scale). */
function loadBody(vol,top){
  var ranged=vol[0]&&vol[0].lo!=null,lit={};
  vol.forEach(function(v){lit[v.m]=Math.max(.12,Math.min(1,v.sets/(ranged?v.lo||top:top)));});
  return '<div class="as-lbody" aria-hidden="true">'+bodyView(lit,"f","","","as-lb")+bodyView(lit,"b","","","as-lb")+'</div>'
   +'<p class="as-lkey">'+esc(t(ranged?"Fully lit: a muscle that reaches its weekly range.":"Lit fuller: more of what most people recover from."))+'</p>';}
/* A day's picture: its first lift that has one; a cardio day, a heart with its beat (owner,
   22 Dec: "add a cardio icon, which could be heart": it was an empty white square). */
function dayPic(d){
  var src=d.cardio?null:d.ex.map(function(e){return isActivity(e.name)?null:exThumb(e.name);}).filter(Boolean)[0];
  return src?'<img class="as-th" src="'+esc(src)+'" alt="" loading="lazy" decoding="async">'
    :'<span class="as-th as-ti" aria-hidden="true">'+(d.cardio||d.ex.every(function(e){return isActivity(e.name);})?'<svg viewBox="0 0 24 24">'+tabler("heartbeat")+'</svg>':glyph("bars"))+'</span>';}
/* The training half of the plan, and the food half: each drawn only when it is built. */
function trainResult(a,r){
  var T=trainOf(a.goal),plan=r.plan,h='';
  /* Training. */
  var c0=r.cands.filter(function(c){return c.id===(a.split||BUILT);})[0];
  h+='<section class="ascard2">'+cardHead("dumbbell",t("Training"))
   +'<h2 class="as-split">'+esc(planName(plan.name))+'</h2>';
  var trWhy=[plan.built?["as-why",esc(builtWhy(a,plan))]:c0&&c0.why?["as-why",esc(c0.why)]:null];
  if(r.cands.length>1)h+='<div class="aschips as-alt">'+r.cands.map(function(c){
      var on=c.id===(a.split||BUILT);
      return '<button class="aschip'+(on?' on':'')+'" data-assplit="'+esc(c.id)+'" aria-pressed="'+on+'">'+esc(planName(c.name))+'</button>';}).join("")+'</div>';
  h+='<div class="as-days">'+plan.days.filter(function(d){return d.ex.length;}).map(function(d){
      var names=d.ex.slice(0,3).map(function(e){return exName(e.name);}).join(", ");
      return '<details class="as-day"><summary>'+dayPic(d)
       +'<span class="as-dt"><b>'+esc(planName(d.name))+'</b><small>'+esc(names)+'</small></span>'
       +'<span class="as-dm">'+(d.cardio||d.ex.length<2?'':'<span class="num">'+d.ex.length+'</span> '+esc(t("exercises"))+'<br>')+'~<span class="num">'+Math.round(dayMinutes(d)/5)*5+'</span> '+esc(t("min"))+'</span>'
       +glyph("chev","as-chev")+'</summary>'
       +'<ul class="as-dex">'+d.ex.map(function(e){return '<li><span>'+esc(exName(e.name))+'</span><span class="num">'+esc(doseText(e))+'</span></li>';}).join("")+'</ul></details>';}).join("")+'</div>';
  trWhy.push(["as-note",esc(t("Effort: stop each set with {a} reps left in reserve on the main lift and {b} on the rest. That is close enough to failure to grow, far enough to recover.").replace("{a}",T.rir[0]).replace("{b}",T.rir[1]))
   +(T.add&&(T.add==="mob"||!(a.health||[]).length)?" "+esc(t(T.add==="plyo"?"Jumps open each session, while you are fresh.":T.add==="cond"?"Each session ends with twelve minutes of intervals.":"Each session ends with mobility work for what it trained.")):"")]);
  /* Weekly sets per muscle: against the range where the goal is muscle, against the
     ceiling of what most people recover from otherwise. */
  var top=ceilingFor(statusOf(profileOf(a))),ranged=r.vol[0]&&r.vol[0].lo!=null;
  h+='<div class="as-ch as-ch2">'+glyph("bars")+'<span>'+esc(t("Weekly training load"))+'</span><small>'+esc(t("hard sets a week"))+'</small></div>'
   +loadBody(r.vol,top)+'<div class="as-vol">'
   +r.vol.map(function(v){
      return '<div class="as-vr '+v.status+'"><span>'+esc(tm(v.m))+'</span>'
       +'<i>'+(ranged?'<em style="inset-inline-start:'+(v.lo/top*100)+'%;width:'+(Math.min(v.hi,top)-v.lo)/top*100+'%"></em>':'')
       +'<b style="width:'+(Math.min(v.sets,top)/top*100)+'%"></b></i>'
       +'<span class="num">'+v.sets+'</span></div>';}).join("")+'</div>';
  trWhy.push(["as-note",esc(ranged
      ?t("Hard sets a week. The shaded band is a typical range for your experience: {lo}–{hi} sets. It is a starting point, not a rule; how you recover decides.").replace("{lo}",r.vol[0].lo).replace("{hi}",r.vol[0].hi)
      :t("Hard sets a week, out of {n}, about the most people recover from. Your goal isn't muscle size, so there is no weekly target per muscle: each exercise's sets and rest follow your goal.").replace("{n}",top))]);
  /* Said where it can be fixed (owner, 21 Dec: the plan has to reach the goal): muscles
     the time or kit given leave under the goal's weekly range, and what would close it. */
  var lowV=ranged?r.vol.filter(function(v){return v.status==="low";}):[];
  /* Since 3.80 what would close it is tried first (engine/solve.js) and offered here, one tap
     each; the plan on this page is built again with it. */
  var sol=lowV.length?solveOf(a,plan):null;
  if(sol){
    /* One line under the bars (owner, 22 Dec: "minimized"): how many are short and what
       closes it; the bars show which, the full sentence is under Why?. */
    h+='<p class="as-short as-short2">'+glyph("info")+'<span>'+esc(t(lowV.length===1?"One muscle is under your range.":"{n} muscles under your range.")).replace("{n}",'<span class="num">'+lowV.length+'</span>')+" "+esc(causeSays(sol,profileOf(a))).replace(/\d+/g,'<span class="num">$&</span>')+'</span></p>';
    if(!a.done&&sol.options.length)h+=solutions(sol.options,function(o){return 'data-asopt="'+esc(o.id)+'"';});}
  var sw=plan.meta&&plan.meta.swaps||[];
  if(sw.length)h+='<div class="as-l">'+t("Swapped for your equipment and sore spots")+'</div><ul class="as-swaps">'
    +sw.map(function(x){return '<li>'+esc(exName(x[0]))+' → <b>'+esc(exName(x[1]))+'</b></li>';}).join("")+'</ul>';
  h+=whyFold(trWhy)+'</section>';
  return h;}
function mealsResult(a,r){
  var h='';
  /* Meals: the day's targets as food, in the meals and style asked for. */
  h+='<section class="ascard2">'+cardHead("bowl",t("Meal plan"));
  if(!r.meals)h+='<p class="as-why">'+esc(t("Putting your meals together…"))+'</p>';
  else{
    var all=[];r.meals.forEach(function(m){all=all.concat(m.items);});
    var mt=sumNutrition(all);
    h+='<div class="as-meals">'+r.meals.map(function(m,i){
        var tot=sumNutrition(m.items),nm=importName(m,i);
        return '<div class="as-meal"><details><summary><span class="fmt-p" aria-hidden="true">'+plateSvg(tot).svg+'</span>'
         +'<span class="as-mt"><b>'+esc(nm)+'</b><small>'+esc(m.items.slice(0,3).map(foodLabel).join(S.prefs.lang==="ar"?"، ":", "))+'</small>'
         +'<small><span class="num">'+fmtN(tot.kcal)+'</span> '+t("kcal")+' · <span class="num">'+tot.p+'</span>'+tu(" g")+' '+esc(t("protein"))+'</small></span>'+glyph("chev","as-chev")+'</summary>'
         +'<ul class="as-dex">'+m.items.map(function(x){return '<li><span>'+esc(foodLabel(x))+'</span><span class="num">'+esc(tl(x.label||""))+'</span></li>';}).join("")+'</ul></details></div>';}).join("")+'</div>'
     /* What the diet and the foods left out cost, said in sight, not folded (3.88). */
     +(mt.p<r.tg.p*.9?'<p class="as-note">'+esc(t("With what you leave out, these meals reach {a} g of your {b} g of protein.").replace("{a}",mt.p).replace("{b}",r.tg.p))+'</p>':'')
     +(a.mweek!=="same"?'<p class="as-note">'+esc(t(a.mweek==="mix"?"These are today's meals. Lunch and dinner change through the week.":"These are today's meals. Each day of the week has its own."))+'</p>':'')
     +whyFold([["as-why",esc(mealsWhy(a,r.meals))],["as-note",esc(t("The day comes to {k} kcal and {p} g of protein. Every food and amount can be changed in Food → Plan.").replace("{k}",fmtN(mt.kcal)).replace("{p}",mt.p))]]);}
  h+='</section>';
  return h;}
function result(a){
  var r=preview(a);
  if(!r)return '<p class="as-sub">'+t("Something went wrong working this out. Go back a step and try again.")+'</p>';
  var G=goalOf(a.goal),tg=r.tg,h='',tr=doesTrain(a),fo=doesFood(a);
  h+='<div class="as-hero"><span class="shk">'+t("Your plan")+'</span><h1>'+esc(t(G.label))+'</h1>'
   +'<p class="as-sub">'+esc(tr?t(LEVELS[a.level].label)+" · "+a.days+" "+t("days a week")+" · "+a.mins+" "+t("min"):t("{n} meals a day").replace("{n}",num(a.meals)||4))+'</p></div>';
  if(tr)h+=condCard(profileOf(a));
  if(tr&&(a.lapse==="off"||a.lapse==="patchy"))h+=backCard(a);
  if(!tr&&rulesFor(profileOf(a))&&noCut(profileOf(a)))h+=condCard(profileOf(a));
  if(!tr&&((a.health||[]).length||(a.conds||[]).length))h+='<div class="as-warn" role="note">'+glyph("info")+'<span>'+t("You ticked a health question: check with your doctor or a dietitian before you change how you eat.")+'</span></div>';
  if(tr&&(a.health||[]).length&&!rulesFor(profileOf(a)).ids.length)h+='<div class="as-warn" role="note">'+glyph("info")+'<span>'+t("You ticked a health question: check with your doctor or a qualified exercise professional before hard training. This plan keeps to low and moderate effort.")+'</span></div>';
  if(a.done)h+='<div class="as-done" role="status">'+t(tr&&fo?"Your plan is in: today's training is on the Training page and today's meals on the Food page. Change anything there.":tr?"Your plan is in: today's training is on the Training page. Change anything there, under My program.":"Your plan is in: today's meals are on the Food page. Change anything there, in the meal plan.")+'</div>';
  /* Daily targets. */
  if(fo)h+='<section class="ascard2">'+cardHead("target",t("Daily targets"))+dayRing(tg)
   +whyFold([["as-why",esc(kcalWhy(a,r))],["as-note",esc(t(a.use==="food"?"Protein at {g} g per kg keeps and builds muscle; fat at about a quarter of your energy; carbs are the rest.":"Protein at {g} g per kg keeps and builds muscle; fat at about a quarter of your energy; carbs fuel the training.").replace("{g}",G.protein))]])+'</section>';
  if(tr)h+=trainResult(a,r);
  if(fo)h+=mealsResult(a,r);
  h+='<p class="as-note as-disc">'+glyph("info")+'<span>'+t(!tr?"Bunyan is a food log, not medical advice. If you have a health condition, or you are pregnant, check with a doctor or a dietitian first.":"Bunyan is a training log, not medical advice. If you have an injury or a health condition, check with a professional first, and stop any exercise that causes sharp pain.")+'</span></p>';
  if(!a.done)h+='<div class="as-cta"><button class="btn g" data-asback="1">'+glyph("arrow","as-back")+t("Back")+'</button>'
    +'<button class="btn dbegin" data-asuse="1">'+glyph("check")+t("Use this plan")+'</button></div>';
  /* No line under the buttons (owner, 22 Dec: "remove"). */
  else h+='<div class="as-cta">'+(a.use!=="train"?'<button class="btn'+(a.use==="food"?' dbegin':' g')+'" data-asfood="1">'+t("Today's food")+'</button>':'')
    +(a.use!=="food"?'<button class="btn dbegin" data-astrain="1">'+t("Today's training")+'</button>':'')+'</div>';
  return h;}

/* The last screen of a coach card's one question (setupstep): Next there is the plan. */
function onlyLast(a){var g=GROUP_OF[a.only]||[a.only],sh=g.filter(function(x){return shown(x,a);});return STEPS[a.step]===sh[sh.length-1];}
function vAssess(){
  var a=V.asd||(V.asd=draftFrom()),s=STEPS[a.step],first=!S.onboarded;
  if(s==="result"&&a.building)return building(a);
  var wel=s==="intro"&&first,h='';
  /* The first run has nothing behind it to go back to; the welcome is step 0, Back on the
     first question returns to it. Someone who came in from Training (after choosing to copy
     in a plan of their own) has the way back. */
  /* The arrow is the way to the question before (owner, 21 Dec); on the first screen it
     leaves, where there is somewhere to go back to. */
  var arrow=a.step>0&&!(s==="result"&&a.done)?'<button class="icobtn back" data-asback="1" aria-label="'+esc(t("Back"))+'"><span class="ico ico-cleft" aria-hidden="true"></span></button>'
    :(first&&(S.prefs||{}).welcomed!=="import"?'':backArrow());
  if(!wel)h+='<div class="dhead">'+arrow+'<h1 class="dhead-t">'+t(a.only?"Your plan":a.add==="food"?"Turn food on":a.add==="train"?"Turn training on":"Assessment")+'</h1></div>';
  /* Counted over the questions asked (gearx only after "Something else"). */
  var qs=STEPS.filter(function(x){return x!=="intro"&&x!=="result"&&shown(x,a);}),qi=qs.indexOf(s)+1;
  if(s!=="intro"&&s!=="result"&&!a.only)
    h+=stones(qs,qi)+stepsHead(s,qs);
  /* Each question is its own (3.82): the one before never turns into it, piece by piece. */
  h+='<div class="as" data-k="as:'+s+'">'+body(a)+'</div>';
  if(wel)h+='<div class="as-nav wel-nav"><button class="btn" data-asnext="1">'+t("I want to train")+'</button>'
     +'<button class="btn g" data-betrainer="new">'+t("I am a trainer")+'</button></div>'
     /* Everything else someone may come with, behind one line. */
     +'<button class="tlink wel-have" data-sheet="welmore">'+t("I have an invitation or a plan")+'</button>'
     ;
  else if(s!=="result"){
    /* Checked on Next rather than by disabling it: typing must not redraw the screen. */
    h+='<div class="as-nav">'
     +'<button class="btn" data-asnext="1">'+t(s==="intro"?"Start":(a.only?onlyLast(a):lastStep(a))?"See my plan":OPT[s]&&!(a[OPT[s]]||[]).length?"Skip":"Next")+'</button></div>';}
  return h;}

/* What someone already has: an invitation, a plan of their own, or, on a new phone, the log with its code (engine/backup.js). */
SHEETS.welmore=function(){
  var r=function(a,ic,nm,sub){return '<button class="srow" '+a+'><span class="gtile">'+glyph(ic)+'</span><span class="srow-t"><span class="srow-n">'+esc(t(nm))+'</span><span class="srow-s">'+esc(t(sub))+'</span></span><span class="ico ico-chev" aria-hidden="true"></span></button>';};
  return '<h2>'+esc(t("An invitation or a plan"))+'</h2><div class="sg-list">'+r('data-welinv="1"',"people","An invitation","From your trainer")+r('data-welimport="1"',"clipboard","A plan","A file or text, copied in")
    +(canAuto()?r('data-import="1"',"restore","A backup","From another phone"):'')+'</div>';};
export {draftAgain, doesFood, doesTrain, stagesFor, liftFind, liftsFilter, takeOption, likesFilter, AUTO, GROUP_OF, nextStep, onlyLast, shown, ftIn, hInches, activityOf, buildLine, draftFrom, foodPrefs, FOCUS_MAX, GEARS, gearOf, kitOf, preview, previewKey, profileOf, skipOf, stageRun, STAGES, STEPS, vAssess, youBad, youOk, youWhy};
