import {canSkipStab, doseKind, phaseDose, phaseOf, seqFor, supersetsFor} from "../phase.js";

/* The book's phases (js/knowledge/phases.js): everyone starts at 1, then 2, then the goal's. */
function run(t){
  t.eq([seqFor({goal:"lose"}),seqFor({goal:"gain"}),seqFor({goal:"strength",level:"some"}),seqFor({goal:"strength",level:"new"}),
        seqFor({goal:"athletic",level:"experienced"}),seqFor({goal:"endurance"}),seqFor({goal:"mobility"})],
    [[1,2,3],[1,2,3],[1,2,4],[1,2,3],[1,2,4,5],[1,2],[1]],"each goal's sequence; no maximal strength or power for a beginner");
  t.eq(seqFor({goal:"strength",level:"some",conds:["hypertension"]}),[1,2],"a health condition keeps to phases 1 and 2");
  t.eq([phaseOf(1,{goal:"gain"}).n,phaseOf(3,{goal:"gain"}).n,phaseOf(4,{goal:"gain"}).n],[1,3,1],"block by block, phase 1 again after the goal's");
  var p1=phaseOf(1,{goal:"gain"});
  t.eq([p1.reps,p1.sets,p1.restMax,/4-2-1-1/.test(p1.tempo)],[{min:12,max:20},{min:1,max:3},90,true],"phase 1 from the data: 12–20, 1–3 sets, rest up to 90 s, slow tempo");
  var p4=phaseOf(3,{goal:"strength",level:"some"});
  t.eq([phaseDose({sets:3,lo:8,hi:12,rest:120},p4,true).lo,phaseDose({sets:3,lo:8,hi:12,rest:120},p4,false).lo],[1,6],"maximal strength: 1–5 on the big lifts, the growth range on single-joint ones");
  t.eq(phaseDose({sets:3,lo:8,hi:12,rest:120},phaseOf(2,{goal:"gain"}),true).rest,120,"phase 2's superset rest is not put on a lift done alone");
  t.eq([phaseDose({sets:3,lo:8,hi:12,rest:120},p4,true).rest,phaseDose({sets:3,lo:8,hi:12,rest:120},p4,false).rest],[180,120],"maximal strength: 3–5 min on the multi-joint lifts (the book's), the rest as planned");
  t.eq(phaseDose({sets:3,lo:8,hi:12,rest:150},phaseOf(1,{goal:"gain"}),true).rest,90,"phase 1: rest no longer than 90 s");
  /* Not one dose for every exercise (owner, 22 Dec): the book doses core work, the less
     stable exercise and, in the heavy phases, single-joint lifts on their own. */
  var p2=phaseOf(2,{goal:"gain"}),D=function(ph,c,k){var e=phaseDose({sets:3,lo:8,hi:12,rest:90},ph,c,k);return [e.lo,e.hi,(String(e.tempo).match(/[\dX]-[\dX]-[\dX]-[\dX]/)||[""])[0]];};
  t.eq([D(p2,true,""),D(p2,false,"stab"),D(p2,false,"core")],[[8,12,"2-0-2-0"],[8,12,"4-2-1-1"],[8,12,"2-0-2-0"]],"phase 2: the lift moderate, the single-leg one slow, core 8–12 moderate");
  t.eq([D(p1,false,"core"),D(phaseOf(3,{goal:"gain"}),true,""),D(phaseOf(3,{goal:"gain"}),false,"core")],[[12,20,"4-2-1-1"],[6,12,"2-0-2-0"],[8,12,"2-0-2-0"]],"phase 1 core 12–20 slow; phase 3 lifts 6–12, its core 8–12 (as phase 2)");
  t.eq([D(p4,true,""),D(p4,false,""),D(p4,true,"core")],[[1,5,"X-X-X-X"],[6,12,"2-0-2-0"],[8,12,"2-0-2-0"]],"maximal strength: explosive 1–5 on the big lifts only; a curl keeps the growth tempo; core its own");
  t.eq([doseKind("Single-Leg Calf Raise",""),doseKind("3/4 Sit-Up","core"),doseKind("Barbell Squat","squat")],["stab","core",""],"which part of the workout");
  /* Experienced lifters may skip stabilisation; nobody else, and not with a condition. */
  t.eq([seqFor({goal:"gain",level:"experienced",skipStab:true}),seqFor({goal:"gain",level:"some",skipStab:true}),seqFor({goal:"gain",level:"advanced",skipStab:true,conds:["diabetes"]})],
    [[2,3],[1,2,3],[1,2]],"skipping stabilisation: the experienced lifter's choice only");
  t.eq([canSkipStab({level:"advanced"}),canSkipStab({level:"new"})],[true,false],"who may choose");
  /* Phase 2's supersets: only pairs the library has both halves of. */
  var day=[{name:"Barbell Bench Press - Medium Grip"},{name:"Barbell Squat"},{name:"Standing Calf Raises"},{name:"Wide-Grip Lat Pulldown"}];
  t.eq(supersetsFor(day,function(){return true;}),[{after:0,name:"Pushups"},{after:2,name:"Single-Leg Calf Raise"}],"bench with push-ups, calves with single-leg calves; the squat and the pulldown on their own");
  t.eq(supersetsFor(day,function(n){return n!=="Pushups";}),[{after:2,name:"Single-Leg Calf Raise"}],"a partner ruled out (lying down): no pair");}

export {run};
