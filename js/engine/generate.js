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
import {exRec, EXDB, exThumb, isCompound, LIB, muscleOf, patternOf} from "../data/exercises.js";
import {isActivity} from "../data/activities.js";
import {avoids, dayMinutes, doseFor, familiar, liked, limitsOf, usable} from "./plan.js";
import {asStarted, blockDay} from "./blocks.js";
import {gaps} from "./coverage.js";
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

/* As the recovery card has it (coach/recovery.js LOW, shown in tens): past its day of rest. */
var OK=70;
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
/* A pick that depends on the seed, the muscle and which of its exercises it is, and on
   nothing else: swapping one exercise leaves the others as they were. */
function roll(seed,m,slot){var h=(seed*2654435761+slot*40503)>>>0;for(var i=0;i<m.length;i++)h=Math.imul(h^m.charCodeAt(i),16777619)>>>0;
  h^=h>>>15;return (h>>>0)/4294967296;}

/* The kinds of kit to use: what was chosen for this workout, else what is at hand. */
function kitNow(o){return o&&o.gear||travelGear()||S.gear;}
/* What a day of a program should train (3.69): the muscles the rest of the program
   leaves shortest (engine/coverage.js gaps, the Coach's own count), at most six. With
   four days or more there is no need to put the whole body in one: the half that needs
   it most, a half trained the day before or after waiting its turn, so days filled one
   after another come out as an upper and lower week. */
var HALVES=[["Chest","Back","Shoulders","Biceps","Triceps"],["Quads","Hamstrings","Glutes","Calves"]];
function missing(sp,dayId,some){
  var g=gaps(sp,dayId,some);
  if(!some&&sp.days.length>=4){
    var sc=HALVES.map(function(h){var x=g.filter(function(y){return h.indexOf(y.m)>=0;});
      return x.reduce(function(a,y){return a+(y.near?0:y.need);},0)/x.length;});
    return HALVES[sc[1]>sc[0]?1:0].slice();}
  var need=g.filter(function(x){return x.need>0;});
  return (need.length>=3?need:g).slice(0,6).map(function(x){return x.m;});}

/* o: {mins, focus "ready"|"missing"|"push"|"pull"|"legs"|"full", ms muscles chosen by
   hand, gear chosen for this one, seed, skip {name:1} swapped away, list the names
   as they stand and swap the one to change, sp and day: the
   program and day it fills, so a day is dosed by the program and nothing repeats}. */
function generateWorkout(o){
  o=o||{};
  var mins=Math.max(20,Math.min(120,+o.mins||45)),rd=readiness(),fill=!!(o.sp&&o.day);
  var focus=o.focus&&(GROUPS[o.focus]||o.focus==="missing"&&fill)?o.focus:bestGroup(rd);
  var gear=kitNow(o),lim=limitsOf(S.profile),skilled=/experienced|advanced/.test((S.profile||{}).level||"");
  var favs=liked(),no=S.skip||[],done={},fam=familiar(),seed=o.seed||1,skip=o.skip||{};
  (S.sessions||[]).slice(0,40).forEach(function(s){(s.entries||[]).forEach(function(e){if((e.sets||[]).length)done[e.name]=1;});});
  /* What the day already holds: its time counts, and it is not chosen again. */
  var have=fill?(o.sp.days.filter(function(d){return d.id===o.day;})[0]||{ex:[]}).ex:[];
  /* The muscles: chosen by hand, or the focus's. For now (not a day of the plan), those
     ready enough: past the rest rule and most of the way back; never none. A program's day is trained on
     another date, so today's recovery says nothing about it. */
  var base=o.ms&&o.ms.length?o.ms.slice():focus==="missing"?missing(o.sp,o.day,have.length>0):GROUPS[focus].slice(),ms=base;
  if(!fill&&!(o.ms&&o.ms.length)){
    ms=base.filter(function(m){return rd(m)>=OK;});
    if(!ms.length)ms=base.sort(function(a,b){return rd(b)-rd(a);}).slice(0,2);}
  var taken={};
  have.forEach(function(e){taken[e.name]=1;});
  function pick(m,compound,slot){
    var c=[];
    LIB.forEach(function(l){var n=l[0],v=exRec(n);
      if(!v||taken[n]||skip[n]||no.indexOf(n)>=0||l[1]!==m||isActivity(n)||TIMED.test(n)||JUMPY.test(n)||patternOf(n)==="Conditioning"||!usable(n,gear)||avoids(n,lim))return;
      /* Only one with its picture (CLAUDE.md: no exercise without an image), or one they
         made themselves: they know it, and can photograph it (3.77). */
      if(!exThumb(n)&&!v.mine)return;
      if(v.d==="Advanced"&&!skilled)return;
      var sc=(fam[n]?4:0)+(favs.indexOf(n)>=0?4:0)+(done[n]?2:0)+(v.mine?5:0)+(isCompound(n)===compound?3:0)
        /* With loads at hand, a loaded lift before a body-weight one, as the plan builder
           picks (engine/plan.js standIn): it can keep getting heavier. */
        +(v.e!=="Bodyweight"&&(!gear||gear.some(function(k){return k!=="Bodyweight";}))?2:0)
        +(v.d==="Beginner"||v.d==="Intermediate"?1:0)-(/ - |\(/.test(n)?1:0);
      c.push([n,sc]);});
    c.sort(function(a,b){return b[1]-a[1]||(a[0]<b[0]?-1:1);});
    /* Among the best few, not always the first: another seed, another workout. */
    var top=c.filter(function(x){return x[1]>=c[0][1]-2;}).slice(0,4);
    return top.length?top[Math.floor(roll(seed,m,slot)*top.length)][0]:null;}
  function entry(n){var d=doseFor(n);return {name:n,muscle:muscleOf(n),sets:d.sets,lo:d.lo,hi:d.hi,rest:d.rest,rir:d.rir};}
  /* The time is the workout's own, after this week's phase has set its sets and rests
     (3.69: 45 minutes asked for came to 50): nothing goes in that takes it over. */
  function shape(l){l=have.concat(l);if(fill&&o.sp.id!==S.activeProgram)return l;return asStarted(function(){return blockDay(l.map(function(e){return Object.assign({},e);}));});}
  var list=[];
  function add(m,compound,slot){var n=pick(m,compound,slot);if(!n)return false;
    var e=entry(n);if((list.length||have.length)&&dayMinutes({ex:shape(list.concat([e]))})>mins)return false;
    list.push(e);taken[n]=1;return true;}
  /* The list as it stands (o.list), one of it changed for another (o.swap): the same
     muscle and kind of lift, in its place, and nothing else moves. */
  if(o.list){
    list=o.list.map(entry);o.list.forEach(function(n){taken[n]=1;});
    var at=o.swap?o.list.indexOf(o.swap):-1;
    if(at>=0){skip[o.swap]=1;
      for(var k=0,nw;k<12&&(nw=pick(muscleOf(o.swap),isCompound(o.swap),0));k++){taken[nw]=1;
        var tr=list.slice();tr[at]=entry(nw);if(dayMinutes({ex:shape(tr)})<=mins){list=tr;break;}}}
    ms=list.map(function(e){return e.muscle;}).filter(function(m,i,a){return a.indexOf(m)===i;});}
  else{
  /* One exercise for each muscle, compound first for the big ones, then a second for the
     big muscles, then the core, while there is time. */
  ms.forEach(function(m,i){add(m,i<2||!!BIG[m],0);});
  ms.filter(function(m){return BIG[m];}).forEach(function(m){add(m,false,1);});
  if(!(o.ms&&o.ms.length)&&ms.indexOf("Core")<0&&(fill||rd("Core")>=OK))add("Core",false,0);}
  /* A muscle there was no time or kit for is not claimed as a target. */
  var hit={};list.forEach(function(e){hit[e.muscle]=1;});
  var shaped=shape(list),on=ms.filter(function(m){return hit[m];});
  return {focus:focus,tired:!fill&&on.length>0&&on.every(function(m){return rd(m)<OK;}),mins:Math.round(dayMinutes({ex:shaped})),
    targets:on.map(function(m){return {m:m,pct:rd(m)};}),left:ms.filter(function(m){return !hit[m];}),
    ex:shaped.slice(have.length),had:have.length,plan:list,gear:gear};}

export {generateWorkout, kitNow, readiness, GROUPS as GEN_GROUPS};
