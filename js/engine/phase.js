/* Bunyan — the training phase each block runs
   Owner, 2 Nov ("all, in order"), item 4: "real phases instead of blocks that only
   change volume: each block moves you along the phase sequence by goal and level, with
   the book's reps, tempo and rest, and says why this month is different".

   The book's model (js/knowledge/phases.js): five phases, everyone starting at phase 1
   (stabilisation endurance), then phase 2 (strength endurance), then the phase the goal
   needs: 3 muscle growth, 4 maximal strength, 5 power. Each phase lasts 2–6 weeks: here
   one four-week block (js/coach/block.js), lighter week included. Phase 1 comes back
   between the harder ones, for recovery; fat loss runs 1 → 2 → 3 and repeats (GOAL_PLANS).

   The sequence for each goal is the book's where it gives one (fat loss); for the others,
   whose plans the source announces but does not print, it is ours, built from what each
   phase is for (PHASES[].who) and the same 1 → 2 → goal shape:
     lose, recomp, gain, general  1 → 2 → 3
     strength                     1 → 2 → 4   (3 in place of 4 for a beginner)
     power                        1 → 2 → 4 → 5 (phase 4 raises what phase 5 gives;
                                               1 → 2 for a beginner)
     endurance                    1 → 2
     mobility                     1
   A health condition or an age group (engine/conditions.js) keeps to phases 1 and 2:
   their rep ranges are the ones the condition's guidelines overlap.

   phaseOf(block, p) → {n, id, name, seq[], reps{min,max}, sets{min,max}, restMax, tempo, why}
   Pure apart from the profile it is handed. */
import {PHASES, PHASE_VARIABLES} from "../knowledge/phases.js";
import {BY_ADAPTATION} from "../knowledge/acute-variables.js";
var ADAPT_REST={};
[[4,"maximal_strength"],[5,"power"]].forEach(function(x){var a=BY_ADAPTATION.filter(function(r){return r.adaptation===x[1];})[0];
  if(a&&a.restS)ADAPT_REST[x[0]]={min:+a.restS.min,max:+a.restS.max};});
import {goalOf} from "../data/goals.js";
import {rulesFor} from "./conditions.js";

/* What the book makes everyone do but an experienced lifter may choose to leave out
   (owner, 3 Nov: "anything mandatory by the book that could be optional by experience:
   a suggestion, and experienced lifters decide"): the stabilisation phase. Experienced or
   advanced, no health condition, and they said so (p.skipStab): the sequence starts at
   phase 2 and does not come back to 1. */
function canSkipStab(p){p=p||{};return (p.level==="experienced"||p.level==="advanced")&&!rulesFor(p);}
function seqFor(p){
  p=p||{};
  var tr=goalOf(p.goal).train,novice=p.level==="new";
  if(rulesFor(p))return [1,2];
  var sq=seqBook(p,tr,novice);
  if(p.skipStab&&canSkipStab(p)&&sq.length>1)sq=sq.filter(function(n){return n!==1;});
  return sq;}
function seqBook(p,tr,novice){
  if(tr==="mob")return [1];
  if(tr==="end")return [1,2];
  if(tr==="str")return novice?[1,2,3]:[1,2,4];
  if(tr==="pow")return novice?[1,2]:[1,2,4,5];
  return [1,2,3];}

function rng(r){return r&&typeof r==="object"&&r.min!=null?{min:+r.min,max:+r.max}:null;}
function tempoOf(v){var t=v.tempo;if(!t)return "";if(typeof t==="string")return t;return t.strengthExercise||"";}
/* A phase's own section, or the one it says it shares ("as phase 2"). */
function sectionOf(n,key){
  for(var i=0;i<4;i++){var V=PHASE_VARIABLES.filter(function(x){return x.phase===n;})[0]||{},v=V[key];
    if(v&&typeof v==="object")return v;
    var m=typeof v==="string"&&v.match(/phase (\d)/);if(!m)return null;n=+m[1];}
  return null;}
/* The core section's dose for a phase (activation.core): 12–20 slow in phase 1, 8–12
   moderate in 2 to 4, explosive in 5. */
function coreOf(n){var a=sectionOf(n,"activation"),c=a&&a.core;if(!c)return null;
  return {reps:rng(c.reps),sets:rng(c.sets),tempo:c.tempo||""};}

/* The phase a block runs: the sequence in turn, from the first block on. */
function phaseOf(block,p){
  var seq=seqFor(p),n=seq[(Math.max(1,+block||1)-1)%seq.length];
  var P=PHASES.filter(function(x){return x.phase===n;})[0]||{},V=PHASE_VARIABLES.filter(function(x){return x.phase===n;})[0]||{},R=V.resistance||{};
  var reps=rng(R.reps)||(R.reps&&rng(R.reps.strength))||null;
  var rest=R.rest&&R.rest.s?+R.rest.s.max:(R.rest&&R.rest.betweenPairsS?+R.rest.betweenPairsS.max:0);
  var T3=(PHASE_VARIABLES.filter(function(x){return x.phase===3;})[0]||{}).resistance||{};
  return {n:n,id:P.id||"",name:P.name||"",seq:seq,reps:reps,sets:rng(R.sets),restMax:rest||0,tempo:tempoOf(R),
    stabTempo:R.tempo&&typeof R.tempo==="object"?R.tempo.stabilityExercise||"":"",core:coreOf(n),growTempo:tempoOf(T3),
    progressBy:P.progressBy||"",purpose:P.purpose||""};}

/* A planned exercise as the phase has it. The book doses each part of the workout on
   its own (PHASE_VARIABLES), so not every exercise gets the resistance section's numbers
   (owner, 22 Dec: "accurate and not standardized for all the exercises"):
   - kind "core": a core exercise takes the phase's core section (activation.core):
     its reps, sets and tempo. Phase 1: 12–20 at 4-2-1-1; phases 2–4: 8–12 at 2-0-2-0.
   - kind "stab": an exercise on one leg or an unstable surface is, in phase 2, the book's
     stability exercise: its tempo is the slow one (4-2-1-1), the stable lift's moderate.
   - Phases 4 and 5 put their heavy range (1–5) and explosive tempo on the multi-joint
     lifts only; a single-joint lift there keeps the growth range and tempo (phase 3's),
     our choice: five-rep explosive curls are not what the book's heavy phases are about.
   Rest no longer than the phase allows. */
function phaseDose(e,ph,compound,kind){
  if(!ph||!ph.reps)return e;
  var r=ph.reps,s=ph.sets,tp=ph.tempo;
  var core=kind==="core"&&ph.core&&ph.core.reps?ph.core:null;
  if(core){r=core.reps;s=core.sets||s;tp=core.tempo||tp;}
  else if(ph.n>=4&&!compound){r={min:6,max:12};s={min:3,max:6};tp=ph.growTempo||tp;}
  else if(kind==="stab"&&ph.stabTempo)tp=ph.stabTempo;
  e.lo=r.min;e.hi=r.max;
  if(s){e.sets=Math.max(s.min,Math.min(s.max,+e.sets||s.min));}
  /* Phase 2's short rest is the rest after a superset, which the plan does not build: not
     applied to a lift done on its own. */
  if(ph.restMax&&ph.n!==2&&+e.rest>ph.restMax)e.rest=ph.restMax;
  /* The heavy phases' rest is the book's for the adaptation (acute-variables.js
     BY_ADAPTATION): maximal strength and power 3–5 min, "more effective and safer for
     multi-joint lifts", ATP taking about 4 min to come back. On the multi-joint lifts. */
  var AD=compound&&!core?ADAPT_REST[ph.n]:null;
  if(AD&&AD.min)e.rest=Math.max(AD.min,Math.min(AD.max||AD.min,+e.rest||AD.min));
  e.phase=ph.n;if(tp)e.tempo=tp;
  return e;}
/* Which part of the book's workout an exercise belongs to, for phaseDose. */
var STAB_RE=/\b(single|one)[- ]?leg(ged)?\b|pistol|bosu|stability ball|swiss ball|exercise ball|bottoms?[- ]up/i;
function doseKind(name,move){return move==="core"?"core":STAB_RE.test(String(name||""))?"stab":"";}

/* Phase 2 is supersets (PHASE_VARIABLES[2].supersets, 13.3): a stable strength exercise,
   then straight away a less stable one with the same joint actions, slow. Of the book's
   pairs, the ones this library has both halves of: chest (bench press → push-up; machine
   or cable chest press → standing cable chest press) and calves (machine or standing
   calf raise → single-leg calf raise). The book's single-leg squat, single-leg Romanian
   deadlift and standing rows are not in the library, so those lifts stay on their own;
   nothing is put in their place. ok(name) → the partner can be done (kit, limits).
   → [{after: index in exs, name}] */
var PAIRS=[[/^(Barbell|Dumbbell)( Incline)? Bench Press|^Dumbbell Bench Press/i,"Pushups"],
  [/Chest Press/i,"Standing Cable Chest Press"],
  [/Calf (Raise|Press)/i,"Single-Leg Calf Raise"]];
function supersetsFor(exs,ok){
  var out=[],used={},have={};(exs||[]).forEach(function(e){have[e.name]=1;});
  (exs||[]).forEach(function(e,i){
    if(e.grp)return;
    for(var k=0;k<PAIRS.length;k++){var pr=PAIRS[k];
      if(!pr[0].test(e.name)||/Single-Leg|Standing Cable/i.test(e.name))continue;
      if(used[pr[1]]||have[pr[1]]||!(ok?ok(pr[1]):true))break;
      used[pr[1]]=1;out.push({after:i,name:pr[1]});break;}});
  return out;}

export {canSkipStab, doseKind, phaseDose, phaseOf, seqFor, supersetsFor};
