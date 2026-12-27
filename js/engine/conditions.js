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
import {birthDays, energyExtra, goalOf, isPreg, kidneys, noCut, pregLate} from "../data/goals.js";
import {CONDITIONS, POPULATIONS} from "../knowledge/conditions.js";
import {num, today} from "../util.js";

/* What the assessment offers, in this order. Pregnancy splits at 12 weeks: the book's
   rules change there (no lying on the back or front, no jumps). */
var ASK=[["hypertension","High blood pressure"],["coronary_heart_disease","Heart disease"],["diabetes","Diabetes"],
  ["osteoporosis","Osteoporosis or low bone density"],["arthritis","Arthritis"],["chronic_lung_disease","Asthma or another lung condition"],
  ["peripheral_arterial_disease","Leg pain from poor circulation (PAD)"],["cancer","Cancer, during or after treatment"],
  ["pregnancy_early","Pregnant, first 12 weeks"],["pregnancy_late","Pregnant, past 12 weeks"],["postpartum","Had a baby in the last year"],
  ["kidney_disease","Kidney disease"],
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
function gentle(p){return birthStage(p)==="first"?"birth":isPreg(p)&&(p.preg||{}).ok===0?"preg":"";}
function rulesFor(p){
  /* A health question ticked and not cleared yet (the PAR-Q+ topics): low and moderate
     effort. It said so and changed only the jumps and intervals (3.88): now the reps are
     moderate and every set stops well short, whatever the goal, in everything that asks
     these rules. RPE 5 to 6 out of 10 is moderate (ACSM): four reps left or more. */
  var ids=idsFor(p),scr=((p||{}).health||[]).length>0;if(!ids.length&&!scr)return null;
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
  if(R.birth==="first")out.push([p.birth&&p.birth.how==="c"&&!p.birth.ok?"After a caesarean, ask your doctor before you start. Then this gentle start: pelvic floor, deep stomach muscles, bridges and walking."
    :"A gentle start: pelvic floor, deep stomach muscles, bridges and walking. More comes from six weeks, once your doctor says yes.",{}]);
  if(gentle(p)==="preg")out.push(["Until your doctor or midwife says yes: pelvic floor squeezes and walking only.",{}]);
  if(R.preg)out.push(["Stop and call your doctor if you bleed, leak fluid, feel dizzy, have contractions, chest pain or a swollen calf, or the baby moves less.",{}]);
  if((R.birth==="first"||R.birth==="build")&&p.birth&&p.birth.how==="c")out.push(["Your scar: nothing resting on it and no bar across your hips. If it is red, open, wet or more painful, see your doctor.",{}]);
  if(R.strain)out.push([R.birth?"No sit-ups, planks or heavy straining yet: they push on the stomach wall and the pelvic floor.":"No sit-ups, planks or heavy straining for now: they push on the pelvic floor.",{}]);
  if(R.birth&&p.birth&&(p.birth.signs||[]).length)out.push(["Leaking, heaviness, pain or a ridge down your stomach: see a pelvic health physiotherapist or your doctor. The plan stays gentle until it is gone.",{}]);
  if(R.birth==="first"||R.birth==="build")out.push(["No running or jumping before 12 weeks, and then only with no leaking, heaviness or pain.",{}]);
  if(R.birth==="jump")out.push(["No running or jumping until you pass the six checks.",{}]);
  if(ids0(R,"pelvic_symptoms")&&!((p.birth||{}).signs||[]).length)out.push(["Leaking or heaviness is common and can be treated: see a pelvic health physiotherapist or your doctor.",{}]);
  if(R.birth||ispreg(p)||ids0(R,"pelvic_symptoms"))out.push(["Pelvic floor squeezes three times a day, every day: 10 slow, held 8 to 10 seconds, and 10 quick.",{}]);
  if(p&&energyExtra(p)&&p.birth&&energyExtra(p)!==300)out.push(["Your food target has about {n} kcal more a day for making milk.",{n:energyExtra(p)}]);
  if(p&&kidneys(p))out.push(["Protein is kept low for your kidneys. If your doctor or dietitian gave you a number, use theirs.",{}]);
  if(R.noFloor)out.push(["No lying on your back or front: those lifts are swapped for seated, standing or incline ones.",{}]);
  if(p&&noCut(p)&&goalOf(p.goal).kcal<0)out.push(["No calorie cut: your food target is what you burn in a day. Talk to your doctor before trying to lose weight.",{}]);
  if(R.noPlyo&&!R.birth)out.push([R.preg?"No jumps, and no sport with contact or a risk of falling.":"No jumps.",{}]);
  if(R.rir&&R.screen)out.push(["Every set stops with {n} reps or more left, until your doctor clears you for hard training.",{n:R.rir}]);
  if(R.steady)out.push(["Breathe out on the effort and never hold your breath.",{}]);
  if(R.reps)out.push(["{a}–{b} reps a set, with a load to match.",{a:R.reps.min,b:R.reps.max}]);
  if(R.sets)out.push([R.sets.max===1?"One set an exercise.":"Up to {n} sets an exercise.",{n:R.sets.max}]);
  if(R.talkTest)out.push(["Judge effort by the talk test: you should still be able to speak. Medication can change your heart rate, so a heart-rate number may mislead.",{}]);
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

/* A week kept small on purpose, for that or because they start at sixty or later (plan.js startsEasy):
   nothing asks for more of it. */
function smallOnPurpose(p){return lightOnPurpose(p)||num((p||{}).age)>=60&&(p||{}).level==="new";}
function lightOnPurpose(p){p=p||{};return p.stress==="high"||(num(p.sleep)>0&&num(p.sleep)<6);}
function addDays(iso,n){var d=new Date(iso+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
/* The day the coach asks again, or "". */
function followOn(p){p=p||{};return lightOnPurpose(p)&&p.stressAt?addDays(p.stressAt,FOLLOW_DAYS):"";}
function followDue(p){var f=followOn(p);return !!f&&today()>=f;}

export {smallOnPurpose, FOLLOW_DAYS, followDue, followOn, lightOnPurpose, birthStage, gentle, ispreg, pelvicDaily, lines as condLines, ASK as CONDS_ASK, LABEL as COND_LABEL, fitDose, idsFor, rulesFor};
