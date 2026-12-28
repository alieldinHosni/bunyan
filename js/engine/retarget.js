/* Bunyan — stored targets carried to the current formula
   The log keeps only what was entered, so a changed formula recomputes estimated maxes,
   volume, BMR and maintenance by itself the next time they are read. The day's targets
   (goals: kcal, protein, carbs, fat) are the exception: they are stored. When the formula
   behind them changes, targets the old formula made are rebuilt on the new one, once per
   profile, so one method applies throughout (CLAUDE.md, Formulas). Targets the person
   chose (typed on the Targets screen, read from a coach's PDF, moved by a step the coach
   offered) are theirs and are kept; the Targets screen shows the new suggestion beside
   them, one tap away.

   Formula versions (db.formulaV; a blob without one is version 1):
     1  to 20 Oct 2026: fat loss a fifth under maintenance, at most 750; muscle a tenth
        over, at most 300; 2.0 g/kg protein losing fat; the floor 0.95 × BMR while
        losing, never under 1,200 / 1,500 kcal.
     2  20 Oct 2026, the textbook's values (docs/FORMULA-RECONCILIATION.md rows 2–4, 13):
        500 under, 350 over, 2.4 g/kg losing fat; the floor BMR for every goal, never
        under 1,200 / 1,500 kcal.
     3  26 Oct 2026: recomposition runs a deficit, so it takes the textbook's 2.4 g/kg
        for a deficit too (was 2.2); every other number as in version 2.
     4  27 Dec 2026 (4.76): protein by age and by whether they lift, inside a share of the
        energy and leaving 130 g of carbs; from 65 a gentle deficit or none; none for
        whoever is light already; steps from 60 (goals.js proteinRule, whyNoCut, stepsOf).
     5  27 Dec 2026 (4.77): the start for steps from 60 holds for a goal with no steps of its own too.
     6  28 Dec 2026 (4.97): water from the weight at a BMI of 27 above it, as protein; steps start at 6,000 from a BMI of 35.
     7  28 Dec 2026 (4.98): that start holds for every goal, for the very light, and with heart, vessel, lung disease or cancer;
        no cut with cancer. */
import {bmrOf, kcalFloorOf, macroTargetsOf, tdeeOf} from "./body.js";
import {birthDays, goalOf, proteinOf} from "../data/goals.js";
import {num} from "../util.js";

var FORMULA_V=7;
/* What each old version had that goals.js no longer does: version 1 the caps on the
   shares and the protein for fat loss and recomposition, version 2 recomposition's
   protein. Every other goal's numbers are the same throughout. */
var V1={lose:{cap:750,protein:2.0},gain:{cap:300},recomp:{protein:2.2}};
var V2={recomp:{protein:2.2}};

/* The day's targets as version 1 worked them out, at the data given. null without BMR. */
function v1TargetsOf(profile,body,energy){
  var p=profile||{},b=bmrOf(p,body);
  if(b==null)return null;
  var G=goalOf(p.goal),o=V1[p.goal]||{},cap=o.cap!=null?o.cap:G.cap,td=tdeeOf(p,body,energy);
  var d=Math.round(td*G.kcal);
  if(cap)d=Math.max(-cap,Math.min(cap,d));
  var kc=Math.round(Math.max(Math.max(p.sex==="f"?1200:1500,G.kcal<0?Math.round(b*0.95):0),td+d)/10)*10;
  var pr=Math.round(leanKg(p,body)*(o.protein!=null?o.protein:G.protein)),f=Math.round(kc*(G.fat||0.28)/9);
  return {kcal:kc,p:pr,f:f,c:Math.max(50,Math.round((kc-pr*4-f*9)/4))};}
/* The weight protein is worked from: the latest weigh-in, else the profile's, taken
   at a BMI of 27 above a BMI of 30 (as proteinFor does). */
function leanKg(p,body){
  var list=Array.isArray(body)?body:[],w=0;
  for(var i=list.length-1;i>=0&&!w;i--)w=num(list[i]&&list[i].weight);
  w=w||num(p.weight);
  var h=num(p.height)/100;
  return h>1&&w/(h*h)>30?27*h*h:w;}

/* Whether stored targets have the shape version 1 gave them: energy in tens, fat the
   goal's share of it, carbs what is left, and protein the goal's version 1 g/kg of a
   weight this profile has had. Typed, imported and hand-moved targets do not. */
function fromV1(goals,profile,body,old){
  var g=goals||{},p=profile||{},G=goalOf(p.goal),o=(old||V1)[p.goal]||{};
  var kc=num(g.kcal),pr=num(g.p),f=num(g.f),c=num(g.c);
  if(!(kc>0)||kc%10)return false;
  if(f!==Math.round(kc*(G.fat||0.28)/9))return false;
  if(c!==Math.max(50,Math.round((kc-pr*4-f*9)/4)))return false;
  var gk=o.protein!=null?o.protein:G.protein,h=num(p.height)/100;
  var ws=(Array.isArray(body)?body:[]).map(function(b){return num(b&&b.weight);}).concat([num(p.weight)]);
  return ws.some(function(w){
    if(!(w>0))return false;
    if(h>1&&w/(h*h)>30)w=27*h*h;
    return Math.round(w*gk)===pr;});}

/* A profile's blob brought to FORMULA_V. null when nothing was due; otherwise
   {changed, before}, before being the old targets, for Undo. formulaV is set either
   way, so this runs once per profile. Rebuilt only where the targets came from the old
   formula and the new one gives this person different numbers; without a weight there
   is nothing to rebuild them on, and they are left as they are. */
/* Version 2's targets: today's formula with version 2's protein; energy and fat are
   the same, carbs take what the protein leaves. */
function v2TargetsOf(profile,body,energy){
  var now=v3TargetsOf(profile,body,energy),o=V2[(profile||{}).goal];
  if(!now||!o)return now;
  var pr=Math.round(leanKg(profile||{},body)*o.protein);
  return {kcal:now.kcal,p:pr,f:now.f,c:Math.max(50,Math.round((now.kcal-pr*4-now.f*9)/4))};}
/* Version 3's, whole: today's body.js without what 4.76 brought. */
function v3Goal(p){var a=num(p.age),b=birthDays(p),hold=(a>0&&a<18)||(p.conds||[]).some(function(c){return /^pregnancy/.test(c);})||b!=null&&b<84;
  return hold&&goalOf(p.goal).kcal<0?"maintain":p.goal;}
function v3TargetsOf(profile,body,energy){
  var p=profile||{},fl=kcalFloorOf(p,body);if(fl==null)return null;
  var G=goalOf(v3Goal(p)),td=tdeeOf(p,body,energy),d=G.fixed!=null?G.fixed:Math.round(td*G.kcal);
  if(G.fixed==null&&G.cap)d=Math.max(-G.cap,Math.min(G.cap,d));
  var kc=Math.round(Math.max(fl,td+d)/10)*10,pr=Math.round(leanKg(p,body)*v3Protein(p)),f=Math.round(kc*(G.fat||0.28)/9);
  return {kcal:kc,p:pr,f:f,c:Math.max(50,Math.round((kc-pr*4-f*9)/4))};}
function v3Protein(p){return proteinOf(Object.assign({},p,{goal:v3Goal(p),age:30,weight:0,conds:[],birth:null}));}
/* Whether stored targets are version 3's for this person at a weight they have had. */
function fromV3(goals,profile,body){
  var g=goals||{},p=profile||{},G=goalOf(v3Goal(p)),kc=num(g.kcal),pr=num(g.p),f=num(g.f),h=num(p.height)/100,gk=v3Protein(p);
  if(!(kc>0)||kc%10||f!==Math.round(kc*(G.fat||0.28)/9)||num(g.c)!==Math.max(50,Math.round((kc-pr*4-f*9)/4)))return false;
  return (Array.isArray(body)?body:[]).map(function(b){return num(b&&b.weight);}).concat([num(p.weight)]).some(function(w){
    if(!(w>0))return false;if(h>1&&w/(h*h)>30)w=27*h*h;return Math.round(w*gk)===pr;});}
/* The steps go with them: only where they are the old start, not a number the person chose. */
function resteps(db,now,out){
  /* A goal with no steps of its own had every profile's opening 9,000 (schema.js). */
  var old=goalOf(v3Goal(db.profile||{})).steps||(now.steps?9000:0);
  if(!old||num((db.goals||{}).steps)!==old||(now.steps||0)===old)return;
  if(now.steps)db.goals.steps=now.steps;else delete db.goals.steps;out.changed=true;}
/* The water, only where it is the old 35 ml for each kilo of a weight they have had. */
function rewater(db,now,out){
  var w0=num((db.goals||{}).water);if(!now.water||w0<=now.water)return;
  var had=(Array.isArray(db.body)?db.body:[]).map(function(b){return num(b&&b.weight);}).concat([num((db.profile||{}).weight)]).some(function(w){return w>0&&Math.max(2000,Math.round(w*35/250)*250)===w0;});
  if(had){db.goals.water=now.water;out.changed=true;}}
function retarget(db){
  if(!db||num(db.formulaV)>=FORMULA_V)return null;
  var out={changed:false,before:JSON.parse(JSON.stringify(db.goals||{}))};
  var v=num(db.formulaV)||1;
  db.formulaV=FORMULA_V;
  if(!db.goals)return out;
  var use=(db.prefs||{}).use,me=Object.assign({},db.profile,use==="food"||use==="train"?{asked:use==="food"?"food":"both"}:{});
  var now=macroTargetsOf(me,db.body,db.energy);
  if(now)resteps(db,now,out);
  if(now)rewater(db,now,out);
  /* Versions 5 to 7 leave the food alone, but for a cut with cancer: the coach says that one. */
  if(v>=4)return out;
  var third=v>=3||!fromV1(db.goals,db.profile,db.body,v>=2?V2:V1);
  if(third&&!fromV3(db.goals,db.profile,db.body))return out;
  var was=third?v3TargetsOf(db.profile,db.body,db.energy):v>=2?v2TargetsOf(db.profile,db.body,db.energy):v1TargetsOf(db.profile,db.body,db.energy);
  if(!now||!was)return out;
  if(["kcal","p","c","f"].every(function(k){return now[k]===was[k];}))return out;
  ["kcal","p","c","f"].forEach(function(k){if(db.goals[k]!==now[k]){db.goals[k]=now[k];out.changed=true;}});
  return out;}

export {FORMULA_V, fromV1, v3TargetsOf, retarget, v1TargetsOf, v2TargetsOf};
