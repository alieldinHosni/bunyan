/* Bunyan — a workout made now (3.68; owner, 22 Dec: the reference's Generate Workout).

   From what is already known, nothing guessed:
   - which muscles are ready: the coach's recovery model (js/engine/recovery.js), the
     same figures Progress shows;
   - what can be used: the kit at hand (travel mode's, else the profile's) and nothing a
     sore spot or a health condition rules out (js/engine/plan.js usable, avoids);
   - how much: the goal's dose for each lift (doseFor), then this week's phase of the
     block (js/engine/blocks.js blockDay), as a planned day gets it.
   Exercises come only from the library's illustrated ones, the familiar ones from the
   built-in programs and the person's favourites and past workouts first. A seed varies
   the picks among the best few, for "another one"; the same seed gives the same
   workout. The time is the plan's own estimate (dayMinutes), filled up to the minutes
   asked for. */
import {EXDB, exThumb, isCompound, LIB, muscleOf, patternOf} from "../data/exercises.js";
import {isActivity} from "../data/activities.js";
import {PRESETS} from "../data/splits.js";
import {avoids, dayMinutes, doseFor, limitsOf, usable} from "./plan.js";
import {blockDay} from "./blocks.js";
import {muscleStatus} from "./recovery.js";
import {S, split, travelGear} from "../state.js";
import {today} from "../util.js";

var GROUPS={push:["Chest","Shoulders","Triceps"],pull:["Back","Biceps","Forearms"],legs:["Quads","Hamstrings","Glutes","Calves"],
  full:["Quads","Chest","Back","Hamstrings","Shoulders","Glutes"]};
/* Muscles big enough to take a second exercise when there is time for it. */
var BIG={Chest:1,Back:1,Quads:1,Glutes:1,Hamstrings:1,Shoulders:1};
var TIMED=/Hold|Plank|Wall Sit|Balance|Isometric|Stretch|Dead Hang|L-Sit|Carry|Farmer|SMR|Side Bridge/i;
/* Jumps and conditioning are not a strength session's lifts: the plan adds them only for
   the goals that call for them, first and fully rested. */
var JUMPY=/\b(jumps?|hops?|bounds?|plyo|burpees?|sprints?)\b/i;

function readiness(){
  var r={};try{muscleStatus(split(),today()).list.forEach(function(x){r[x.m]=x.pct;});}catch(e){}
  return function(m){return r[m]==null?100:r[m];};}
/* The group to train when asked for "what's recovered": the one whose muscles are,
   on average, furthest recovered; with all of them fully recovered, the whole body. */
function bestGroup(rd){
  var best="full",bv=-1,all=true;
  ["legs","push","pull"].forEach(function(g){var v=0;GROUPS[g].forEach(function(m){v+=rd(m);if(rd(m)<100)all=false;});v/=GROUPS[g].length;
    if(v>bv){bv=v;best=g;}});
  return all?"full":best;}
function rng(seed){var s=(seed>>>0)||1;return function(){s=(s*1103515245+12345)>>>0;return s/4294967296;};}

var FAM=null;
function familiar(){if(!FAM){FAM={};PRESETS().forEach(function(p){p.days.forEach(function(d){d.ex.forEach(function(e){FAM[e.name]=1;});});});}return FAM;}

/* o: {mins 30–90, focus "ready"|"push"|"pull"|"legs"|"full", seed} */
function generateWorkout(o){
  o=o||{};
  var mins=Math.max(20,Math.min(120,+o.mins||45)),rd=readiness();
  var focus=o.focus&&GROUPS[o.focus]?o.focus:bestGroup(rd);
  var gear=travelGear()||S.gear,lim=limitsOf(S.profile),skilled=/experienced|advanced/.test((S.profile||{}).level||"");
  var favs=S.favs||[],done={},fam=familiar(),rand=rng(o.seed||1);
  (S.sessions||[]).slice(0,40).forEach(function(s){(s.entries||[]).forEach(function(e){if((e.sets||[]).length)done[e.name]=1;});});
  /* The muscles: those of the group that are ready enough (three quarters or more),
     most recovered first in the group's own order; never none. */
  var ms=GROUPS[focus].filter(function(m){return rd(m)>=75;});
  if(!ms.length)ms=GROUPS[focus].slice().sort(function(a,b){return rd(b)-rd(a);}).slice(0,2);
  var taken={};
  function pick(m,compound){
    var c=[];
    LIB.forEach(function(l){var n=l[0],v=EXDB&&EXDB[n];
      if(!v||taken[n]||l[1]!==m||isActivity(n)||TIMED.test(n)||JUMPY.test(n)||patternOf(n)==="Conditioning"||!usable(n,gear)||avoids(n,lim))return;
      /* Only one with its picture (CLAUDE.md: no exercise without an image). */
      if(!exThumb(n))return;
      if(v.d==="Advanced"&&!skilled)return;
      var sc=(fam[n]?4:0)+(favs.indexOf(n)>=0?4:0)+(done[n]?2:0)+(isCompound(n)===compound?3:0)
        +(v.d==="Beginner"||v.d==="Intermediate"?1:0)-(/ - |\(/.test(n)?1:0);
      c.push([n,sc]);});
    c.sort(function(a,b){return b[1]-a[1]||(a[0]<b[0]?-1:1);});
    /* Among the best few, not always the first: another seed, another workout. */
    var top=c.filter(function(x){return x[1]>=(c[0]?c[0][1]-2:0);}).slice(0,4);
    var x=top.length?top[Math.floor(rand()*top.length)][0]:null;
    if(x)taken[x]=1;return x;}
  function entry(n){var d=doseFor(n);return {name:n,muscle:muscleOf(n),sets:d.sets,lo:d.lo,hi:d.hi,rest:d.rest,rir:d.rir};}
  var list=[];
  /* A round: one exercise for each muscle, compound for the first ones, then a second
     for the big muscles, until the time is used. */
  function fits(e){var t2=dayMinutes({ex:list.concat([e])});return t2<=mins+5;}
  ms.forEach(function(m,i){var n=pick(m,i<2||BIG[m]);if(!n)return;var e=entry(n);if(!list.length||fits(e))list.push(e);else taken[n]=0;});
  ms.filter(function(m){return BIG[m];}).forEach(function(m){if(dayMinutes({ex:list})>=mins-5)return;
    var n=pick(m,false);if(!n)return;var e=entry(n);if(fits(e))list.push(e);});
  if(dayMinutes({ex:list})<mins-8&&rd("Core")>=75){var nc=pick("Core",false);if(nc){var ec=entry(nc);if(fits(ec))list.push(ec);}}
  /* This week of the block, as a planned day has it. */
  var shaped=blockDay(list);
  return {focus:focus,tired:ms.every(function(m){return rd(m)<75;}),mins:dayMinutes({ex:shaped}),targets:ms.map(function(m){return {m:m,pct:rd(m)};}),ex:shaped};}

export {generateWorkout, GROUPS as GEN_GROUPS};
