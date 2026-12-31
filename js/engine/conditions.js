/* Bunyan — a health condition, and what it changes in the plan
   Owner, 2 Nov: "health conditions shape the plan … the most important for trust".
   The assessment's PAR-Q+ questions say only that something needs a professional's
   word; this asks which condition, and applies what the textbook says about training
   with it (js/knowledge/conditions.js, chapter 23). Nothing here is a figure of our own:
   every range and rule is read from the knowledge base, so the two cannot drift.

   Conditions are the person's own answer (profile.conds). The age groups (older adults
   from 65, youth under 18) follow from the age they gave.

   rulesFor(profile) → null | {
     ids[]              the conditions and age groups that apply
     reps {min,max}     the reps every loaded lift keeps to (the narrowest range all agree on)
     sets {max}         sets per exercise at most
     days {max}         strength days a week the book gives (said, never forced)
     noPlyo             no jumps or bounding
     noFloor            no lying on the back or front (head below the heart above all)
     steady             breathe steadily, never hold the breath on the effort (no Valsalva)
     talkTest           medication may blunt the heart rate: judge effort by the talk test
     slowStand          stand up slowly between exercises
     notes[] {id, text} what changed and why, by condition, for the screens
   }
   Pure apart from reading the profile passed in. */
import {birthDays, energyExtra, goalOf, isPreg, kidneys, noCut, whyNoCut, pregLate, bmiOf, veryHeavy} from "../data/goals.js";
import {CONDITIONS, POPULATIONS} from "../knowledge/conditions.js";
import {num, today} from "../util.js";

/* What the assessment offers, in this order. Pregnancy splits at 12 weeks: the book's
   rules change there (no lying on the back or front, no jumps). */
var ASK=[["hypertension","High blood pressure"],["coronary_heart_disease","Heart disease"],["diabetes","Diabetes"],
  ["osteoporosis","Osteoporosis or low bone density"],["arthritis","Arthritis"],["chronic_lung_disease","Asthma or another lung condition"],
  ["peripheral_arterial_disease","Leg pain from poor circulation (PAD)"],["cancer","Cancer, during or after treatment"],
  ["pregnancy_early","Pregnant, first 12 weeks"],["pregnancy_late","Pregnant, past 12 weeks"],["postpartum","Had a baby in the last year"],
  ["kidney_disease","Kidney disease"],
  /* Neither is in the textbook. Seizures: the International League Against Epilepsy's task force (Capovilla, 2016) puts
     lifting and swimming among the sports with a moderate risk to the person, for what happens if one comes mid-lift or
     in water, and finds exercise good for them. An eating disorder: 73% of the patients who counted calories in an app
     said it had fed the illness (Levinson, 2017). Our rules from those, not a clinician's. */
  ["epilepsy","Epilepsy or seizures"],["eating_disorder","An eating disorder, now or in the past"],
  ["pelvic_symptoms","Leaking, or heaviness below"],
  /* Opt-in, never inferred from a BMI (owner, 3 Nov): the book's guidelines for a higher
     body weight are about comfort — standing or seated work, 10–15 reps, breathing. */
  ["obesity","Higher body weight: comfort first (standing or seated)"]];
var LABEL={older_adults:"Age 65 and over",youth:"Under 18"};
ASK.forEach(function(x){LABEL[x[0]]=x[1];});

function byId(id){
  var all=CONDITIONS.concat(POPULATIONS);
  for(var i=0;i<all.length;i++)if(all[i].id===id)return all[i];
  return null;}
function txt(c){return JSON.stringify(c||"").toLowerCase();}
function rng(r){if(r==null)return null;if(typeof r==="number")return {min:r,max:r};return {min:+r.min||0,max:+(r.max||r.upTo)||0};}

/* The ids that apply to this person. */
function idsFor(p){
  p=p||{};var out=(p.conds||[]).filter(function(id){return !!LABEL[id]&&!/^pregnancy/.test(id);});
  /* Which of the two it is follows the due date, not the day it was ticked. */
  if(isPreg(p))out.unshift(pregLate(p)?"pregnancy_late":"pregnancy_early");
  var age=+p.age||0;
  if(age>=65)out.push("older_adults");
  else if(age>0&&age<18)out.push("youth");
  return out;}

/* Where they are after a birth (js/knowledge/conditions.js POSTPARTUM), or null:
     "first"   under six weeks, or a doctor has not said yes yet: the pelvic floor, the deep
               stomach muscles, bridges, walking
     "build"   from six weeks, cleared; and whatever the week, while something is not right
               (leaking, heaviness, pain, a ridge down the stomach): strength, light, no strain on
               the stomach wall, no impact
     "jump"    from twelve weeks with none of those: the plan as anyone's, no impact until the
               checks before running are passed
     "ready"   and once they are. */
function birthStage(p){
  var d=birthDays(p);if(d==null)return null;
  var b=p.birth;
  if(!b.ok||d<42)return "first";
  if(d<84||(b.signs||[]).length||(p.conds||[]).indexOf("pelvic_symptoms")>=0)return "build";
  return (b.checks||[]).length>=6?"ready":"jump";}
/* Only the gentlest: the first weeks after a birth, or a pregnancy whose doctor or midwife has not said
   training is fine (js/knowledge/conditions.js pregnancy.contraindications). */
/* Lifts that are the whole body (4.97): a pull-up, a row under a bar, a split squat are one weight for everyone, their own,
   and at 160 kg no first plan is. Left out for whoever ticks a higher body weight, and by load alone from a BMI of 35 when
   new to lifting, of 40 at any level. */
function ownHard(p){p=p||{};return (p.conds||[]).indexOf("obesity")>=0||veryHeavy(p)&&(p.level==="new"||!p.level||bmiOf(p)>=40);}
function gentle(p){return birthStage(p)==="first"?"birth":isPreg(p)&&(p.preg||{}).ok===0?"preg":((p||{}).health||[]).indexOf("surgery")>=0?"surg":"";}
function rulesFor(p){
  /* A health question ticked and not cleared yet (the PAR-Q+ topics): low and moderate
     effort. It said so and changed only the jumps and intervals (3.88): now the reps are
     moderate and every set stops well short, whatever the goal, in everything that asks
     these rules. RPE 5 to 6 out of 10 is moderate (ACSM): four reps left or more. */
  var ids=idsFor(p),scr=((p||{}).health||[]).length>0,fell=num((p||{}).age)>=60&&String(((p||{}).steady||{}).fall)==="1",bm=bmiOf(p),thin=num((p||{}).age)>=18&&bm>0&&bm<16;if(!ids.length&&!scr&&!fell&&!thin)return null;
  var R={ids:ids,screen:scr,strain:false,birth:null,rir:scr?4:0,reps:null,sets:null,days:null,noPlyo:false,noFloor:false,steady:false,talkTest:false,slowStand:false,notes:[]};
  var BS=birthStage(p);R.birth=BS;
  if(BS==="first"||BS==="build"){R.strain=true;R.steady=true;R.noPlyo=true;R.rir=Math.max(R.rir,BS==="first"?4:3);R.sets={max:BS==="first"?2:3};}
  /* Back to normal training, but not to its hardest sets at once ("gradually", the book). */
  /* Expecting, at any stage: the breath is never held, nothing that jumps is started, and past twelve
     weeks nothing strains the stomach wall or twists it hard (the textbook, 23.6; ACOG and CSEP for the
     jumps, contact and falls). Until a doctor has said yes, the pelvic floor and walking only. */
  if(isPreg(p)){R.steady=true;R.noPlyo=true;R.preg=true;if(pregLate(p))R.strain=true;R.rir=Math.max(R.rir,gentle(p)?4:2);}
  if(BS==="jump"){R.noPlyo=true;R.rir=Math.max(R.rir,2);}
  /* Leaking or heaviness, birth or not: nothing that jumps, no breath held, no strain on the
     floor of the pelvis, and the squeezes every day (NICE NG210; knowledge/conditions.js). */
  if(ids.indexOf("epilepsy")>=0){R.seize=true;R.notes.push({id:"epilepsy",why:["seize"]});}
  if(ids.indexOf("eating_disorder")>=0){R.eat=true;R.notes.push({id:"eating_disorder",why:["eat"]});}
  if(ids.indexOf("pelvic_symptoms")>=0){R.noPlyo=true;R.steady=true;R.strain=true;R.rir=Math.max(R.rir,2);R.notes.push({id:"pelvic_symptoms",why:["plyo","breath"]});}
  ids.forEach(function(id){
    /* Past the first stages the light doses end; the birth is still theirs to see on the card. */
    if(id==="postpartum"&&!R.strain){R.notes.push({id:id,why:[]});return;}
    var preg=/^pregnancy/.test(id),c=byId(preg?"pregnancy":id);if(!c)return;
    var g=c.guidelines||{},rs=g.resistance||{},sp=txt(g.special),all=txt(c),why=[];
    var reps=rng(rs.reps),sets=rng(rs.sets),days=rng(rs.daysPerWeek);
    if(reps&&reps.max){
      if(!R.reps)R.reps={min:reps.min,max:reps.max};
      else{var lo=Math.max(R.reps.min,reps.min),hi=Math.min(R.reps.max,reps.max);R.reps=lo<=hi?{min:lo,max:hi}:R.reps;}
      why.push("reps");}
    if(sets&&sets.max){R.sets={max:R.sets?Math.min(R.sets.max,sets.max):sets.max};why.push("sets");}
    if(days&&days.max)R.days={max:R.days?Math.min(R.days.max,days.max):days.max};
    /* Breath held on the effort raises blood pressure: the book says no, by name. */
    if(/valsalva|breath-holding|breathe normally/.test(sp)){R.steady=true;why.push("breath");}
    /* Lying on the back or front: high blood pressure (head below the heart above all),
       and pregnancy past 12 weeks. */
    var pos=txt(c.positions);
    if((id==="hypertension"&&/supine or prone/.test(pos))||(id==="pregnancy_late"&&/no prone or supine/.test(sp))
       ||(id==="obesity"&&/standing/.test(pos)&&/prone and supine/.test(pos))){R.noFloor=true;why.push("floor");}
    if(id==="obesity"&&/breathe properly/.test(txt(c.breathing))){R.steady=true;why.push("breath");}
    /* Jumps: not with osteoporosis ("not typically recommended"), diabetes ("avoid
       excessive"), heart disease, nor in the second and third trimesters. */
    var ply=txt(c.plyometrics);
    if(/not typically|avoid excessive plyometrics/.test(ply+sp)||(id==="pregnancy_late"&&/no plyometrics/.test(sp))||id==="coronary_heart_disease"){R.noPlyo=true;why.push("plyo");}
    /* Medication that blunts the heart rate makes a predicted heart rate wrong. */
    if(/talk test|no predicted-hrmax|prediction equations become invalid/.test(all)){R.talkTest=true;why.push("talk");}
    if(/stand up slowly/.test(sp)){R.slowStand=true;}
    R.notes.push({id:id,why:why});});
  /* 4.98. Pain in the chest, fainting, or "only supervised", not cleared: easy walking first, and little of the rest. */
  if(((p||{}).health||[]).some(function(x){return /^(chest|dizzy|supervised|surgery)$/.test(x);})){R.wait=true;R.steady=true;
    /* An operation: nothing that strains the stomach wall either (NHS hospitals' leaflets: walking from the first days, no
       heavy lifting for six to twelve weeks, the surgeon's word first). */
    if(p.health.indexOf("surgery")>=0){R.surgery=true;R.strain=true;}R.noPlyo=true;R.sets={max:Math.min(2,R.sets?R.sets.max:2)};}
  /* Very light for the height (a BMI under 16, the WHO's severe thinness): two sets, and a doctor. */
  if(thin){R.thin=true;R.noPlyo=true;R.sets={max:Math.min(2,R.sets?R.sets.max:2)};R.rir=Math.max(R.rir,3);}
  if(fell){R.noPlyo=true;R.fell=true;}
  if(scr){R.noPlyo=true;if(!R.reps)R.reps={min:10,max:15};}
  return R;}

/* Reps kept inside the range; sets no more than the most. For a loaded lift only. */
function fitDose(e,R){
  if(!R)return e;
  /* Into the range, two reps wide at least (6–8 becomes 10–12, not 10–10); a range
     already partly inside keeps its top (8–12 becomes 10–12). */
  if(R.reps){
    e.lo=Math.max(R.reps.min,Math.min(+e.lo||R.reps.min,R.reps.max));
    e.hi=Math.min(R.reps.max,Math.max(+e.hi||0,e.lo+2));}
  if(R.sets&&e.sets>R.sets.max)e.sets=R.sets.max;
  if(R.rir)e.rir=Math.max(+e.rir||0,R.rir);
  return e;}

/* What the plan does about it, as lines for the screens: [key, values] pairs, the key
   an English string the UI translates, the values filled in after. Most important
   first: what is left out, then how to breathe, then the dose. */
function ids0(R,id){return R.ids.indexOf(id)>=0;}
/* The pelvic floor on every training day: after a birth, in pregnancy, with leaking or heaviness. */
function pelvicDaily(p){return !!birthStage(p)||ispreg(p)||((p||{}).conds||[]).indexOf("pelvic_symptoms")>=0;}
function ispreg(p){return isPreg(p);}
function lines(R,p){
  if(!R)return [];
  var out=[];
  if(R.surgery)out.push(["After an operation, ask your surgeon when you can lift. Until then your plan is easy walking.",{}]);
  else if(R.wait)out.push(["See your doctor before you train. Until then, easy walking, and stop if it comes back.",{}]);
  if(R.eat)out.push(["No calorie cut, and no reminders to weigh yourself. Counting calories can make an eating disorder worse: ask your doctor or therapist first, and use training only if that feels better.",{}]);
  if(R.seize)out.push(["No weight held over your face, head or back, nothing to climb or hang from. Machines, cables and moves on the floor instead.",{}],
    ["Swim, or cycle on the road, only with someone beside you who knows. Train where others can see you, and not after a bad night.",{}]);
  if(R.thin)out.push(["You are very light for your height: see your doctor first. The plan stays short and light, and your food is not cut.",{}]);
  if(p&&(kidneys(p)||ids0(R,"coronary_heart_disease")))out.push(["If your doctor limits how much you drink, keep to their number, not the one here.",{}]);
  if(R.birth==="first")out.push([p.birth&&p.birth.how==="c"&&!p.birth.ok?"After a caesarean, ask your doctor before you start. Then this gentle start: pelvic floor, deep stomach muscles, bridges and walking."
    :"A gentle start: pelvic floor, deep stomach muscles, bridges and walking. More comes from six weeks, once your doctor says yes.",{}]);
  if(gentle(p)==="preg")out.push(["Until your doctor or midwife says yes: pelvic floor squeezes and walking only.",{}]);
  if(R.preg)out.push(["Stop and call your doctor if you bleed, leak fluid, feel dizzy, have contractions, chest pain or a swollen calf, or the baby moves less.",{}]);
  if((R.birth==="first"||R.birth==="build")&&p.birth&&p.birth.how==="c")out.push(["Your scar: nothing resting on it and no bar across your hips. If it is red, open, wet or more painful, see your doctor.",{}]);
  if(R.strain&&!(R.surgery&&!R.birth&&!R.preg&&!ids0(R,"pelvic_symptoms")))out.push([R.birth?"No sit-ups, planks or heavy straining yet: they push on the stomach wall and the pelvic floor.":"No sit-ups, planks or heavy straining for now: they push on the pelvic floor.",{}]);
  if(R.birth&&p.birth&&(p.birth.signs||[]).length)out.push(["Leaking, heaviness, pain or a ridge down your stomach: see a pelvic health physiotherapist or your doctor. The plan stays gentle until it is gone.",{}]);
  if(R.birth==="first"||R.birth==="build")out.push(["No running or jumping before 12 weeks, and then only with no leaking, heaviness or pain.",{}]);
  if(R.birth==="jump")out.push(["No running or jumping until you pass the six checks.",{}]);
  if(ids0(R,"pelvic_symptoms")&&!((p.birth||{}).signs||[]).length)out.push(["Leaking or heaviness is common and can be treated: see a pelvic health physiotherapist or your doctor.",{}]);
  if(R.birth||ispreg(p)||ids0(R,"pelvic_symptoms"))out.push(["Pelvic floor squeezes three times a day, every day: 10 slow, held 8 to 10 seconds, and 10 quick.",{}]);
  if(p&&energyExtra(p)&&p.birth&&energyExtra(p)!==300)out.push(["Your food target has about {n} kcal more a day for making milk.",{n:energyExtra(p)}]);
  if(p&&kidneys(p))out.push(["Protein is kept low for your kidneys. If your doctor or dietitian gave you a number, use theirs.",{}]);
  if(R.noFloor)out.push(["No lying on your back or front: those lifts are swapped for seated, standing or incline ones.",{}]);
  if(p&&noCut(p)&&goalOf(p.goal).kcal<0)out.push(["No calorie cut: your food target is what you burn in a day. Talk to your doctor before trying to lose weight.",{}]);
  if(ids0(R,"osteoporosis"))out.push(["No crunches, sit-ups or bending the back under load: they press on the spine.",{}]);
  if(ids0(R,"obesity"))out.push(["Nothing hung from a bar, on one leg or jumped: your own weight is the load there.",{}]);
  if(R.noPlyo&&!R.birth)out.push([R.preg?"No jumps, and no sport with contact or a risk of falling.":"No jumps.",{}]);
  if(R.rir&&R.screen&&!R.surgery)out.push(["Every set stops with {n} reps or more left, until your doctor clears you for hard training.",{n:R.rir}]);
  if(R.steady)out.push(["Breathe out on the effort and never hold your breath.",{}]);
  if(R.reps&&!R.surgery)out.push(["{a}–{b} reps a set, with a load to match.",{a:R.reps.min,b:R.reps.max}]);
  if(R.sets&&!R.surgery)out.push([R.sets.max===1?"One set an exercise.":"Up to {n} sets an exercise.",{n:R.sets.max}]);
  if(R.talkTest)out.push(["Judge effort by the talk test: you should still be able to speak. Medication can change your heart rate, so a heart-rate number may mislead.",{}]);
  if(R.fell)out.push(["After a fall: both feet on the floor to start, and something steady within reach. Tell your doctor about it if you have not.",{}]);
  if(R.slowStand)out.push(["Stand up slowly between exercises.",{}]);
  if(R.days&&p&&+p.days>R.days.max)out.push(["The guidelines give up to {n} strength days a week for this; you chose {d}.",{n:R.days.max,d:+p.days}]);
  return out;}

/* ---- a week kept light on purpose, and the check-in that follows it
   Owner, 2 Nov: "I set stress to high so it lowered the volume … but afterwards it shows
   [Some muscles get little training]. Isn't this a contradiction? It should remember the
   situation … and schedule a follow-up … to ask if he is still stressed, and amend the
   plan accordingly."

   High stress or under six hours of sleep, said in the assessment, builds the week to the
   bottom of the range (js/engine/build.js) because recovery is slower. While that holds,
   nothing in the app asks for more volume: the plan check's "little training", the
   coach's "under its minimum" and the weekly check-in's "under your range" stay quiet
   (more is still flagged when it is too much).

   And it is asked about again: the textbook reassesses an assessment's answers "monthly
   or quarterly" (js/knowledge/assessments.js, assessment protocol · reassess), so the
   coach asks after FOLLOW_DAYS, the sooner of the two, or whenever the person says it is
   better. profile.stressAt is the day it was said. */
var FOLLOW_DAYS=28;

/* A week kept small on purpose, for that or because they start at sixty or later (plan.js startsEasy), are
   expecting or have not long had a baby: nothing asks for more of it. */
/* What is left out of any food offered or planned: what they said, and what pregnancy rules out. The one place that says so. */
function leaveOut(pr,p){return ((pr||{}).avoid||[]).concat(isPreg(p||{})?["p:"]:[]);}
/* Drinks not offered to them (4.92): a cutting shake only to who is losing weight and may, a bulking one only to who
   is gaining, sugared ones not with diabetes. All can still be found and logged. "n:" goes with a drink's own "h". */
function drinksOut(p){p=p||{};var o=[];if(!/^(lose|recomp)$/.test(p.goal)||noCut(p))o.push("n:cut");if(p.goal!=="gain")o.push("n:bulk");
  if((p.conds||[]).indexOf("diabetes")>=0)o.push("n:sugar");return o;}
/* What a food offered in another's place must keep to. Powder only for who said they use it, and not with kidney disease. */
function offerTo(pr,p){pr=pr||{};return {diet:pr.diet,avoid:leaveOut(pr,p).concat(drinksOut(p)),powder:!!pr.powder&&!kidneys(p)};}
/* Two sets an exercise at most, by the guidelines for who they are (4.97: a 15-year-old's plan was told off for it). */
function fewSets(p){var R=rulesFor(p);return !!(R&&R.sets&&R.sets.max<=2);}
function smallOnPurpose(p){return ((p||{}).health||[]).length>0||lightOnPurpose(p)||fewSets(p)||easyStart(p)||isPreg(p)||/^(first|build)$/.test(birthStage(p)||"");}
function lightOnPurpose(p){p=p||{};return p.stress==="high"||(num(p.sleep)>0&&num(p.sleep)<6);}
/* The fewest reps that may be left in a set, whatever the week of the block asks: a heart question not cleared, a
   pregnancy, a birth, the pelvic floor, or new to it from 60 (31 Dec: the block's 3, 2, 1 went under all of them). */
function leastLeft(p){var R=rulesFor(p);return Math.max(R&&R.rir||0,easyStart(p)?3:0);}
function addDays(iso,n){var d=new Date(iso+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
/* The day the coach asks again, or "". */
function followOn(p){p=p||{};return lightOnPurpose(p)&&p.stressAt?addDays(p.stressAt,FOLLOW_DAYS):"";}
function followDue(p){var f=followOn(p);return !!f&&today()>=f;}

/* ---- who is asked what (4.77) ------------------------------------------------------------
   Owner, 27 Dec: "each question should work as if then … choosing only food opens a different path,
   then male or female, then age … it should have all the possible probability … this might cause
   safety issues". One table: a question, and when it is asked. The assessment walks it
   (ui/views/assess.js), the coach's follow-ups use it, and engine/test/routes.test.js walks every
   path there is and checks what comes out of each. A question may only stand on answers before it.

   a: the draft {use, add, sex, age, conds, level, gear, gx, birth, …}; birth: its stage. */
var STEPS=["intro","use","sex","women","preg","birth","birthfeed","birthnow","birthrun","height","weight","older","goal","goal2","level","lapse","week","xweek","mins","cardio","gear","gearx","bar","focus","nolift","life","limits","health","medicine",
  "meals","diet","avoid","style","likes","mweek","sleep","stress","result"];
function forTrain(a){return a.add?a.add==="train":a.use!=="food";}
function forFood(a){return a.add?a.add==="food":a.use!=="train";}
/* Past 55 nobody is asked about a pregnancy or a birth. */
var BIRTH_AGE=55,OLDER=60;
function mayBear(a){return a.sex==="f"&&num(a.age)<=BIRTH_AGE;}
function has(a,c){return (a.conds||[]).indexOf(c)>=0;}
var both=function(a){return !a.add;};
var WHEN={intro:function(){return true;},result:function(){return true;},
  use:both,sex:both,height:both,weight:both,goal:both,health:both,
  women:function(a){return !a.add&&a.sex==="f";},
  preg:function(a){return !a.add&&mayBear(a)&&isPreg(a);},
  birth:function(a){return !a.add&&mayBear(a)&&has(a,"postpartum");},
  /* From sixty: rising from a chair and a fall, where they train; weight lost without trying, where they eat. */
  older:function(a){return num(a.age)>=OLDER;},
  /* What a medicine or a diet sheet changes: sugar-lowering tablets, a doctor's protein number. */
  medicine:function(a){return a.add!=="train"&&(has(a,"diabetes")||has(a,"kidney_disease"));},
  goal2:forTrain,level:forTrain,week:forTrain,mins:forTrain,cardio:forTrain,gear:forTrain,focus:forTrain,limits:forTrain,sleep:forTrain,stress:forTrain,
  /* Someone new has no time off to come back from, and no lifts to refuse by name. */
  lapse:function(a){return forTrain(a)&&a.level!=="new";},nolift:function(a){return forTrain(a)&&a.level!=="new";},
  gearx:function(a){return forTrain(a)&&!!a.gx;},bar:function(a){return forTrain(a)&&(a.gear==="home"||a.gear==="bw");},
  /* Food alone: the days they exercise count in the calories. */
  xweek:function(a){return !a.add&&a.use==="food";},
  life:forFood,meals:forFood,diet:forFood,avoid:forFood,style:forFood,likes:forFood,mweek:forFood};
WHEN.birthfeed=WHEN.birthnow=WHEN.birth;
WHEN.birthrun=function(a,stage){return WHEN.birth(a)&&/^(jump|ready)$/.test(stage||"");};
function asked(s,a,stage){return !!(WHEN[s]&&WHEN[s](a,stage));}
/* The goals that can be offered: nobody growing or expecting is offered one that eats less (4.76
   held their food anyway; now it is not a choice that means nothing). */
function goalOpen(k,p){return !(goalOf(k).kcal<0&&/^(age|preg|birth|eat)$/.test(whyNoCut(p)));}
/* An answer that no longer stands on the ones before it is let go: a draft walked back and changed. */
function tidy(a,p){
  if(!mayBear(a))a.conds=(a.conds||[]).filter(function(c){return !/^(pregnancy|postpartum)/.test(c)&&(a.sex==="f"||c!=="pelvic_symptoms");});
  if(a.level==="new")a.lapse="steady";
  if(num(a.age)<OLDER)a.steady={};
  if(!has(a,"diabetes")&&!has(a,"kidney_disease"))a.medi={};
  if(a.goal&&!goalOpen(a.goal,p||a))a.goal="maintain";
  return a;}
/* Why nothing is taken off the food, said to the person (goals.js whyNoCut). */
var WHOCUT={eat:"You told us about an eating disorder.",heal:"You are healing from an operation.",cancer:"With cancer, keeping your weight and muscle matters more than losing.",age:"You are still growing.",preg:"You are pregnant.",birth:"You had a baby not long ago.",light:"You are light for your height.",older:"At your age, holding your weight and strength matters more than losing.",
  lost:"You lost weight without trying: see your doctor about it first.",sugar:"With medicine that lowers your sugar, eating less can take it too low. Ask your doctor first."};
/* What their food does meanwhile: growing, expecting and healing are not "holding a weight". */
function holdFood(w){return /^(age|preg|birth|eat|heal)$/.test(w)?"Nothing is taken off your food.":"Your food will hold your weight for now.";}
/* An easy start (plan.js startsEasy): new at sixty or later, or at any level when rising from a chair
   takes the hands, or after a fall. */
function easyStart(p){p=p||{};var s=p.steady||{};return num(p.age)>=OLDER&&(p.level==="new"||String(s.chair)==="0"||String(s.fall)==="1");}

export {leastLeft, drinksOut, leaveOut, offerTo, STEPS, asked, forFood, forTrain, goalOpen, tidy, WHOCUT, holdFood, easyStart, ownHard, BIRTH_AGE, OLDER, smallOnPurpose, FOLLOW_DAYS, followDue, followOn, lightOnPurpose, birthStage, gentle, ispreg, pelvicDaily, lines as condLines, ASK as CONDS_ASK, LABEL as COND_LABEL, fitDose, idsFor, rulesFor};
