/* Bunyan — "can I do this one?"
   The other half of the coach's reasoning (engine/reason.js). No book has a line for every exercise
   beside every body, and it does not need one. What an exercise asks of a body is one fact (it lands
   hard, it loads the lower back, it is done lying down); what this body has said is another (a sore
   knee, a birth eight weeks ago); a third joins them (landing is hard on a knee; not before twelve
   weeks). Chained, they answer a pair nobody ever wrote down, and the chain is shown.

   The joining rules are the ones the plan itself is built by (engine/plan.js avoids, conditions.js
   rulesFor), so an answer here never disagrees with the plan. A "no" always comes with what trains the
   same another way. With a health answer a doctor must clear, the doctor is named. Reads only. */
import {t} from "../i18n/dict.js";
import {S} from "../state.js";
import {exName} from "../i18n/exnames.js";
import {birthDays} from "../data/goals.js";
import {birthStage, ispreg, rulesFor} from "./conditions.js";
import {avoids, limitsOf, standIn, usable} from "./plan.js";

function fill(s,o){Object.keys(o).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
var KNEES=/leg press|squat|lunge|step.?up|leg extension|hack|sissy/i;
var LANDS=/jump|hop|bound|plyo|skater|burpee|sprint|\brun|jog|box (?!squat)|pogo/i;
/* [what the exercise asks, what they said] for each sore place. */
var SORE={knee:["It bends the knee hard, or lands on it.","You said your knees are sore."],back:["It loads the lower back.","You said your lower back is sore."],
  shoulder:["It works the shoulder overhead or at its widest.","You said your shoulders are sore."],wrist:["It bends the wrist under load.","You said your wrists are sore."],ankle:["It lands on the ankle.","You said your ankles are sore."],
  arm1:["It needs both arms.","You said you can't use one arm."],leg1:["It needs both legs, or balance on one.","You said you can't use one leg."],legs0:["It needs your legs.","You said you can't use your legs."]};

/* {ans:"no"|"later"|"care"|"yes", chain:[…], alt: another exercise's name or null, doc: whether a
   doctor is part of it, gear: the equipment is what is missing}. */
function canDo(name){
  var p=S.profile||{},R=rulesFor(p),bs=birthStage(p),d=birthDays(p),L=limitsOf(p),chain=[],ans="yes",doc=false,wk=d==null?0:Math.floor(d/7);
  var no=function(a,why){if(a==="no"||ans!=="no")ans=ans==="no"?"no":a;why.forEach(function(x){if(x&&chain.indexOf(x)<0)chain.push(x);});};
  (p.limits||[]).forEach(function(k){if(SORE[k]&&avoids(name,[k]))no("no",[t(SORE[k][0]),t(SORE[k][1])]);});
  var since=bs?(bs==="first"&&p.birth&&!p.birth.ok?t("Your doctor has not said you can train yet."):fill(t("You had a baby {n} weeks ago."),{n:wk})):"";
  var signs=p.birth&&(p.birth.signs||[]).length,pel=(p.conds||[]).indexOf("pelvic_symptoms")>=0;
  /* Healing from an operation: everything but walking is the surgeon's to allow. */
  if(R&&R.surgery&&!/^(treadmill )?walk/i.test(name)){doc=true;no("later",[t("You are healing from an operation."),t("Ask your surgeon when you can do this one.")]);}
  if(L.indexOf("seize")>=0&&avoids(name,["seize"])){doc=true;no("no",[t("It holds a weight over you, or has you off the ground."),t("You told me about seizures.")]);}
  if(L.indexOf("strain")>=0&&avoids(name,["strain"])&&(bs||signs||pel||ispreg(p))){doc=doc||!!signs||pel;
    no(bs?"later":"no",[t("It pushes hard on the stomach wall and the pelvic floor."),bs?since:signs||pel||!ispreg(p)?t("You said there is leaking, or heaviness below."):t("You are pregnant."),signs?t("You said something is not right since the birth."):""
      ,bs&&!signs&&!pel?t("Both need until about 12 weeks to be ready for it."):ispreg(p)&&!signs&&!pel?t("It waits until after the birth."):t("It should wait until that is gone.")]);}
  if(R&&R.noPlyo&&LANDS.test(name)){doc=doc||!!R.screen||!!signs||pel;
    no(bs?"later":"no",[t("It lands hard."),bs?since:pel?t("You said there is leaking, or heaviness below."):ispreg(p)?t("You are pregnant."):t("You ticked a health condition that rules out jumps."),
      bs?t(bs==="jump"?"The six checks before running are not all passed yet.":"Landing waits until 12 weeks, with no leaking, heaviness or pain."):""]);}
  /* Running and jumping land with several times the body's weight: not on a sore knee, ankle or back. */
  var sore=(p.limits||[]).filter(function(k){return /^(knee|ankle|back|hip)$/.test(k);})[0];
  if(sore&&LANDS.test(name)&&ans!=="no")no("no",[t("It lands hard, several times your weight on each step."),SORE[sore]?t(SORE[sore][1]):t("You said a joint there is sore.")]);
  if(L.indexOf("floor")>=0&&avoids(name,["floor"])){doc=true;no("no",[t("It is done lying on your back or front."),ispreg(p)?t("You are past the first 12 weeks of pregnancy, when lying down can lower the blood flow."):t("Your health answers rule out lying flat to train.")]);}
  if(L.indexOf("preg")>=0&&avoids(name,["preg"])){doc=true;no("no",[t("It pushes the hips apart or together under load."),t("You are past the first 12 weeks of pregnancy.")]);}
  if(L.indexOf("easy")>=0&&avoids(name,["easy"]))no("later",[t("It asks for more strength or balance than a start should."),t("Your plan starts easy, so it comes later.")]);
  /* Whatever else keeps it out of their plan (no doctor's word yet, thin bones, their own weight): never "nothing rules it out". */
  if(ans==="yes"&&L.some(function(k){return k!=="skip"&&avoids(name,[k]);}))no("no",[t("What you told me about your health keeps it out of your plan.")]);
  if((S.skip||[]).indexOf(name)>=0&&ans==="yes")no("care",[t("You asked me to leave it out of your plans.")]);
  var gear=false;if(S.gear&&!usable(name,S.gear)){gear=true;if(ans==="yes")no("care",[t("It needs equipment you told me you don't have.")]);}
  if(ans==="yes"&&R&&R.screen){doc=true;ans="care";chain.push(t("You ticked a health question, so your doctor clears you for hard training first."),t("Until then: light, with four reps or more left in every set."));}
  else if(ans==="yes"&&R&&(R.ids||[]).length&&(R.reps||R.steady)){ans="care";
    chain.push(t("Nothing you told me rules it out."),R.reps?fill(t("For you: {a} to {b} reps, light enough to breathe through."),{a:R.reps.min,b:R.reps.max}):t("Breathe out on the effort and never hold your breath."));}
  var alt=null;if(ans!=="yes"&&(ans!=="care"||gear||(S.skip||[]).indexOf(name)>=0)){try{alt=standIn(name,S.gear,L.concat([]),{});}catch(e){alt=null;}
    if(alt&&(avoids(alt,L)||R&&R.noPlyo&&LANDS.test(alt)))alt=null;}
  /* Cleared, in the first year after a birth: yes, with the signs to stop at. */
  if(ans==="yes"&&d!=null&&d<=365&&(LANDS.test(name)||avoids(name,["strain"]))){ans="care";chain.push(fill(t("You had a baby {n} weeks ago."),{n:wk}),t("Build up slowly, and stop at any leaking, heaviness below, pain at a scar, or a ridge down the middle of your stomach."));}
  /* Not ruled out, but it bends a sore knee under load: yes, lighter and shallower. */
  if(ans==="yes"&&(p.limits||[]).indexOf("knee")>=0&&KNEES.test(name)){ans="care";chain.push(t(SORE.knee[1]),t("It bends the knee under load: go lighter, only as deep as it stays comfortable, and stop if it hurts."));}
  if(ans==="yes")chain.push(t("Nothing you told me rules it out: no sore spot it loads, no condition it goes against."));
  if(ans==="no"&&!alt&&/run|jog|sprint/i.test(name))alt=avoids("Cycling",L)?null:"Cycling";
  return {name:name,ans:ans,chain:chain,alt:alt,doc:doc,gear:gear};}
/* The answer in one line. */
function canSay(r){var x=exName(r.name);
  return r.ans==="yes"?fill(t("Yes, you can do {x}."),{x:x}):r.ans==="later"?fill(t("Not yet: leave {x} for now."),{x:x}):r.ans==="no"?fill(t("I would leave {x} out for now."),{x:x}):r.gear?fill(t("{x} would suit you, but not with what you have."),{x:x}):fill(t("Yes, with care: {x}."),{x:x});}

export {canDo, canSay};
