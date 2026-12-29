/* Bunyan — goals
   One list of what someone can be training for, read by everything that depends on
   it: the calorie and protein targets, the training plan and the split it is built
   on, the warm-up and cool-down, and the plan check. Before this there were two
   lists — the plan builder's four and the nutrition screen's four — and they did not
   agree: "Recomposition" built a fat-loss training plan, "Get stronger" got
   maintenance calories with no reason given.

   Each goal says, and only says, what it changes:
     kcal     which way the goal leans against maintenance (under 0 a deficit, over 0
              a surplus) and how far, as a share of it, capped (cap, kcal); the plan
              check reads it to know what the goal needs
     fixed    a set change a day in kcal, which replaces the share: the textbook's
              500 under for fat loss and 350 over for muscle (FORMULA-RECONCILIATION
              rows 2 and 3, adopted 20 Oct 2026)
     protein  g per kg of body weight (lean-adjusted above a BMI of 30 elsewhere)
     fat      share of energy from fat; carbs take the rest
     train    the training style in TRAIN below
     split    how much each split suits it (added to the days and level scores)
     steps    a daily step target, where the goal leans on daily movement
   Where the textbook gives a figure, it is the one used (docs/FORMULA-RECONCILIATION.md):
   500 kcal under maintenance for fat loss, 350 over for muscle (the low end of its
   350–500, since most of a larger surplus is stored as fat), 2.4 g/kg protein in a
   deficit (fat loss, and recomposition, which runs one: 26 Oct), and its rep ranges
   for strength and endurance. Where it gives none
   (recomposition, getting stronger), a share of maintenance, capped. They are starting
   points the plan check and the weekly review adjust from, and every one of them can
   be overridden. */
import {today} from "../util.js";

var GOALS={
  lose:     {label:"Lose fat",                 desc:"Lose fat and keep the muscle you have.",
             kcal:-0.20,fixed:-500,protein:2.4,fat:0.28,train:"hyp",steps:10000,
             split:{fb:5,ul:4,ap:3,ppl:1,bro:-4,arnold:-4,bw:3}},
  recomp:   {label:"Lose fat, build muscle",   desc:"Leaner and more muscular at once: slower, but both.",
             kcal:-0.10,cap:400,protein:2.4,fat:0.28,train:"hyp",steps:9000,
             split:{fb:3,ul:4,ap:4,ppl:2,bro:-2,arnold:-2,bw:1}},
  gain:     {label:"Build muscle",             desc:"Add size, with as little fat as possible.",
             kcal:0.10,fixed:350,protein:1.8,fat:0.28,train:"hyp",
             split:{fb:-2,ul:1,ap:2,ppl:5,bro:4,arnold:4,bw:-2}},
  strength: {label:"Get stronger",             desc:"Lift more on the big lifts.",
             kcal:0.05,cap:200,protein:1.8,fat:0.28,train:"str",
             split:{fb:3,ul:5,ap:3,ppl:0,bro:-4,arnold:-4,bw:-3}},
  athletic: {label:"Power and athleticism",    desc:"Jump higher, sprint faster, move better in sport.",
             kcal:0,protein:1.8,fat:0.25,train:"pow",
             split:{fb:4,ul:5,ap:3,ppl:0,bro:-5,arnold:-5,bw:1}},
  endurance:{label:"Endurance and fitness",    desc:"More engine: last longer, recover faster.",
             kcal:0,protein:1.6,fat:0.25,train:"end",steps:10000,
             split:{fb:5,ul:3,ap:2,ppl:-1,bro:-5,arnold:-5,bw:4}},
  mobility: {label:"Mobility and flexibility", desc:"Move freely, with less stiffness and fewer niggles.",
             kcal:0,protein:1.6,fat:0.28,train:"mob",
             split:{fb:5,ul:3,ap:3,ppl:-1,bro:-5,arnold:-5,bw:5}},
  maintain: {label:"Stay fit and healthy",     desc:"Keep what you have and feel good doing it.",
             kcal:0,protein:1.8,fat:0.28,train:"gen",
             split:{fb:2,ul:3,ap:3,ppl:1,bro:0,arnold:0,bw:2}}
};
var GOAL_ORDER=["lose","recomp","gain","strength","athletic","endurance","mobility","maintain"];

/* How a training style sets the work. Reps are the main lift's and the accessories';
   rir is reps in reserve (how many more could have been done), on the main lift
   and the rest; rest is a multiplier on the level's rest. add names what a day gets
   on top: plyometrics first, conditioning or a mobility block last. sets moves the
   accessories' set count. Strength's main lift (1–5) and endurance (12–20) are the
   textbook's ranges by adaptation (Table 20-3; js/knowledge/acute-variables.js
   BY_ADAPTATION), adopted 20 Oct 2026. */
var TRAIN={
  hyp:{main:[6,10],acc:[8,12],rir:[2,1],rest:1,  sets:0, add:null},
  str:{main:[1,5], acc:[6,10],rir:[2,2],rest:1.3,sets:0, add:null},
  pow:{main:[3,5], acc:[6,10],rir:[3,2],rest:1.3,sets:0, add:"plyo"},
  end:{main:[12,20],acc:[12,20],rir:[2,1],rest:0.6,sets:0, add:"cond"},
  mob:{main:[8,12],acc:[10,15],rir:[3,2],rest:0.8,sets:-1,add:"mob"},
  gen:{main:[8,12],acc:[10,15],rir:[2,2],rest:0.9,sets:0, add:null}
};

/* ---- more than one goal ---------------------------------------------------------------
   Owner, 9 Nov: "Can I combine between these goals … based on knowledge base and still
   be able to create a customized program". One main goal, up to two more (goals2):

   - The main goal sets the food. Calories go one way or the other, never both, so the
     goals that are about the calories (lose, recomp, maintain) are a main goal only;
     protein is the highest any of the goals asks for (proteinOf), steps the same.
   - The training days take turns, the textbook's undulating periodisation: "vary
     volume, intensity and selection day to day … to improve all three adaptations
     together", its example a week of endurance on Monday, power on Wednesday and
     hypertrophy on Friday (js/knowledge/phases.js PERIODISATION.undulating). The main
     goal keeps the larger share of the days (dayGoals); each day is dosed by its own
     goal's style and gets that goal's addition (plyometrics, conditioning, mobility). */
var EXTRA_OK=["gain","strength","athletic","endurance","mobility"],EXTRA_MAX=2;
/* The goals someone trains for, the main one first, the others as they can be combined. */
function goalsOf(p){
  p=p||{};var main=GOALS[p.goal]?p.goal:"maintain",out=[main];
  (p.goals2||[]).forEach(function(k){if(EXTRA_OK.indexOf(k)>=0&&out.indexOf(k)<0&&out.length<=EXTRA_MAX)out.push(k);});
  return out;}
/* Which goal each of n training days serves, in week order: the main goal on every
   other day, the others between; with too few days for that, one day each. */
function dayGoals(p,n){
  var g=goalsOf(p),k=g.length-1,out=[];
  for(var i=0;i<n;i++){
    if(!k)out.push(g[0]);
    else if(n<=k+1)out.push(g[Math.min(i,k)]);
    else out.push(i%2===0?g[0]:g[1+((i-1)/2|0)%k]);}
  return out;}
/* Who is never put on a cut (owner's plan audit, 26 Dec: "lose fat" gave a pregnant woman 1,760
   kcal and a 16-year-old 500 under): pregnancy and anyone still growing eat what they burn,
   whatever the goal says, and are sent to their doctor. The training goal is left as it is. */
/* And who is light already (4.76): a BMI under 18.5 (the WHO's line), under 22 from 70, where being
   light is the danger (GLIM); and from 65 below a BMI of 27: ESPEN's guideline for older people
   advises against weight-loss diets for overweight, and only a gentle one in obesity. 27 is ours. */
function noCut(p){return !!whyNoCut(p);}
function bmiOf(p){var h=(+(p||{}).height||0)/100,w=+(p||{}).weight||0;return h>1&&w>0?w/(h*h):0;}
/* "age" | "preg" | "birth" | "eat" | "heal" | "lost" | "light" | "sugar" | "cancer" | "older", or "". */
function whyNoCut(p){
  p=p||{};var a=+p.age||0,b=birthDays(p),m=bmiOf(p);
  return a>0&&a<18?"age":(p.conds||[]).some(function(c){return /^pregnancy/.test(c);})?"preg":b!=null&&b<84?"birth"
    /* An eating disorder, now or before: no cut from an app, whatever the weight (their team's to decide). Healing from
       an operation takes energy and protein: nothing is taken off until their doctor has cleared them. */
    :(p.conds||[]).indexOf("eating_disorder")>=0?"eat":(p.health||[]).indexOf("surgery")>=0?"heal"
    :String((p.steady||{}).lost)==="1"&&a>=60?"lost"
    :m&&m<(a>=70?22:18.5)?"light"
    /* Insulin or sugar-lowering tablets: no cut until their doctor says so (the ADA's caution). */
    :(p.conds||[]).indexOf("diabetes")>=0&&String((p.medi||{}).sugar)==="1"&&String((p.medi||{}).ok)!=="1"?"sugar"
    /* During cancer and its treatment weight and muscle are to be kept (ESPEN, 2021); a cut is their team's to give. */
    :(p.conds||[]).indexOf("cancer")>=0?"cancer":a>=65&&m&&m<27?"older":"";}
/* Nobody with an eating disorder is told to step on a scale, or that they are off their weight. */
function noScale(p){return ((p||{}).conds||[]).indexOf("eating_disorder")>=0;}
/* A number their doctor or dietitian gave for protein, with kidney disease: used as it is. */
function setProtein(p){var g=kidneys(p)?+((p.medi||{}).protein)||0:0;return g>=20&&g<=200?Math.round(g):0;}
/* Whether they lift with Bunyan: food only does not (profile.asked, S.prefs.use). */
function lifts(p){return (p||{}).asked!=="food";}
function kidneys(p){return ((p||{}).conds||[]).indexOf("kidney_disease")>=0;}
/* What protein a day is worked from, g per kg, and the most of the energy it may be (4.76; the
   reasons are in PROGRESS.md). The textbook's figures are for people who lift, and stay theirs.
   Someone who does not was given 2.4 g/kg to lose weight: at 72, 168 g on 1,200 kcal, which left
   50 g of carbs. Not lifting: 1.0, 1.2 while losing. From 65: 1.2, lifting 1.5 (ESPEN: at least 1).
   Under 18: 1.0, lifting 1.4. Kidney disease: 0.8 (KDIGO). The most: 35% of the energy (the
   Institute of Medicine's range), 30% under 18 and from 65 (ours). For an adult who lifts the book's figure stands, held only at 40%
   (ours), which a small body on few calories went past. */
function proteinRule(p){
  p=p||{};var a=+p.age||0,on=lifts(p),cut=goalOf(eatGoalOf(p)).kcal<0;
  if(kidneys(p))return {g:.8,least:.6,top:.2};
  if(a>0&&a<18)return {g:on?1.4:1,least:1,top:.3};
  if(a>=65)return {g:on?1.5:1.2,least:1,top:.3};
  if(!on)return {g:cut?1.2:1,least:.8,top:.35};
  return {g:proteinOf(p),least:1.6,top:.4};}
/* The daily steps a goal starts from: 10,000 on the first day was for everybody. From 60 the
   benefit levels off at 6,000 to 8,000 (Paluch 2022); the starts are ours, and stand for a goal that
   names no steps of its own too (4.77: maintaining kept the 9,000 every profile opens with). */
function stepsOf(p){var s=goalOf(eatGoalOf(p)).steps||0,a=+(p||{}).age||0,m=a>=70?4000:a>=60?6000:0;return m?Math.min(s||m,m):gentleStart(p)?6000:s;}
/* The first steps are 6,000 for whoever carries a lot, is very light, or has a heart, leg-vessel or lung condition or cancer
   (4.98; the book starts each of them low and adds time first). A start, theirs to raise. */
function gentleStart(p){var m=bmiOf(p);return veryHeavy(p)||m>0&&m<16||((p||{}).conds||[]).some(function(c){return /^(coronary_heart_disease|peripheral_arterial_disease|chronic_lung_disease|cancer)$/.test(c);});}
/* A lot of weight to carry (4.97): a BMI of 35 or more. For what is a matter of load, never of health: how
   far the first walks are (the book starts them low and adds time first), and what lifts the whole body (engine/conditions.js
   ownHard). A condition is still only what they tick (owner, 3 Nov). */
function veryHeavy(p){return bmiOf(p)>=35;}
/* Days since the birth they told us of, within its first year; null for anyone else. Food is not
   cut for the first twelve weeks: ours, to go with the training, which is not hard before then. */
function birthDays(p){
  var b=(p||{}).birth;if(!b||!b.at||((p.conds||[]).indexOf("postpartum")<0))return null;
  var d=Math.round((Date.parse(today())-Date.parse(b.at))/864e5);return d>=0&&d<=365?d:null;}
/* How far along a pregnancy is, in weeks, from its due date (40 weeks); null when they have not given
   one. pregLate: past the first 12 weeks, by the date when there is one, else by what was ticked. */
function pregWeeks(p){var d=((p||{}).preg||{}).due;return isPreg(p)&&d?Math.floor(40-(Date.parse(d)-Date.parse(today()))/6048e5):null;}
function isPreg(p){return ((p||{}).conds||[]).some(function(c){return /^pregnancy/.test(c);});}
function pregLate(p){var w=pregWeeks(p);return isPreg(p)&&(w!=null?w>12:p.conds.indexOf("pregnancy_late")>=0);}
/* What making milk, or a pregnancy past its first months, adds to a day's energy, kcal: the
   middle of the CDC's 330 to 400 for breastfeeding, half of it when only partly (our reading of
   "varies with the extent"); the textbook's 300 in pregnancy (js/knowledge/conditions.js). */
function energyExtra(p){
  p=p||{};if(pregLate(p))return 300;
  var f=birthDays(p)==null?"":p.birth.feed;return f==="full"?365:f==="part"?180:0;}
/* The goal their food is worked out for. */
function eatGoalOf(p){p=p||{};return noCut(p)&&goalOf(p.goal).kcal<0?"maintain":p.goal;}
/* Protein, g per kg: the most any of the goals asks for. */
function proteinOf(p){return Math.max.apply(null,goalsOf(Object.assign({},p,{goal:eatGoalOf(p)})).map(function(k){return GOALS[k].protein;}));}

function goalOf(k){return GOALS[k]||GOALS.maintain;}
function trainOf(k){return TRAIN[goalOf(k).train]||TRAIN.hyp;}

/* Each goal's icon (js/ui/glyphs.js), where a goal is a choice: the assessment, Profile. */
var GOAL_ICO={lose:"flame",recomp:"balance",gain:"dumbbell",strength:"medal",athletic:"spark",endurance:"route",mobility:"person",maintain:"target"};
export {noScale, isPreg, pregLate, pregWeeks, birthDays, energyExtra, GOAL_ICO, dayGoals, eatGoalOf, noCut, setProtein, whyNoCut, bmiOf, veryHeavy, lifts, kidneys, proteinRule, stepsOf, EXTRA_MAX, EXTRA_OK, GOAL_ORDER, GOALS, goalOf, goalsOf, proteinOf, TRAIN, trainOf};
