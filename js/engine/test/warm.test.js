import {actType, cooldownFor, rampFor, warmupFor} from "../warmup.js";
import {avoids, standIn} from "../plan.js";

/* The coach's warm-up and cool-down (owner, 26 Dec): by the training, the activity and the person, never one template. */
function run(t){
  var day=function(ns,lo,hi){return ns.map(function(n){return {name:n,planned:{sets:3,lo:lo||8,hi:hi||12},sets:[{w:20,r:8},{w:20,r:8}]};});};
  var LEGS=day(["Barbell Squat","Romanian Deadlift","Standing Calf Raises"]),BENCH=day(["Barbell Bench Press - Medium Grip","Seated Dumbbell Press","Triceps Pushdown"]),PADEL=day(["Padel"]),RUN=day(["Running"]);
  var who=function(o){return Object.assign({age:31,level:"some"},o||{});};
  var ctx=function(o,lim,x){return Object.assign({who:who(o),limits:lim||[],avoid:function(n){return avoids(n,lim||[]);},work:function(){return 100;},bar:20},x||{});};
  var W=function(e,o,lim,x){return warmupFor(e,ctx(o,lim,x));},names=function(w){return w.drills.map(function(d){return d.name;});},ks=function(w){return w.why.map(function(x){return x.k;});};
  var legs=W(LEGS),padel=W(PADEL),runs=W(RUN),bench=W(BENCH);
  var both=function(a,b){return names(a).filter(function(n){return names(b).indexOf(n)>=0;}).length;};
  t.eq([both(legs,bench),both(padel,bench)<=2,both(legs,padel)<=1],[0,true,true],"leg day, bench day and padel do not share a warm-up");
  t.eq([legs.build,!!legs.ramp,padel.build.name,padel.ramp,runs.build.name],[null,true,"Easy rallies",null,"Easy first kilometre"],"a lift leads up by weight, a sport and a run by an easy start of their own");
  t.eq([legs.pulse.how===padel.pulse.how,padel.pulse.how===runs.pulse.how],[false,false],"the pulse is raised by what fits each");
  var ty={};["Padel","Football","Running","Swimming","Boxing"].forEach(function(n){ty[n]=actType(n);});
  t.eq([ty.Padel,ty.Football,ty.Running,ty.Swimming,ty.Boxing],["racket","field","run","swim","fight"],"each activity is its own kind");
  /* the person */
  var knee=W(LEGS,{},["knee"]);
  t.eq([ks(knee).indexOf("joint")>=0,names(knee).some(function(n){return /Hop|Jump|Skip|Knee Hug/.test(n)&&avoids(n,["knee"]);})],[true,false],"a sore knee is prepared first and nothing that loads it is there");
  var old=W(PADEL,{age:70,heart:true,nojump:true});
  t.eq([old.pulse.min>padel.pulse.min,old.pulse.how,names(old).some(function(n){return /Hop|Skip|Carioca|High Knees/.test(n);})],[true,"walk",false],"70 with a heart condition: longer, walked, nothing that jumps");
  var tight=W(LEGS,{mins:30});t.eq([tight.min<legs.min,tight.drills.length<=2],[true,true],"thirty minutes: only what it cannot do without");
  t.eq(W(PADEL,{mins:30}).drills.length,padel.drills.length,"the minutes are for lifting: a match keeps its warm-up");
  var hv=W(day(["Barbell Squat","Romanian Deadlift"],3,5));
  t.eq([hv.ramp.sets.length>legs.ramp.sets.length,hv.drills.length<=legs.drills.length],[true,true],"a heavy day: more steps to the weight, no more moves");
  t.eq(rampFor(100,true,20,"light").length<rampFor(100,true,20,"heavy").length,true,"a light week: fewer steps");
  var sk={};sk[names(legs)[0]]=1;t.eq(names(W(LEGS,{skipped:sk})).indexOf(names(legs)[0]),-1,"a move always passed over is swapped");
  t.eq(warmupFor(day(["Walking"]),ctx()),null,"a walk needs none");
  /* after */
  var cl=cooldownFor(LEGS,ctx()),cp=cooldownFor(PADEL,ctx()),cb=cooldownFor(BENCH,ctx()),st=function(c){return c.stretches.map(function(s){return s.name;}).join();};
  t.eq([st(cl)===st(cp),st(cl)===st(cb),st(cp)===st(cb),!!cl.down],[false,false,false,true],"the cool-down follows what was done, slowing down first");
  t.eq(cooldownFor(LEGS,ctx({age:70})).down.min>cl.down.min,true,"longer to slow down at 70");
  /* the stand-in for a sore back */
  t.eq(["Barbell Deadlift","Deficit Deadlift","Sumo Deadlift","Rack Pulls","Power Clean"].map(function(n){return avoids(n,["back"]);}),[true,true,true,true,true],"a sore back: no heavy pull off the floor, by any name");
  t.eq(avoids("Hollow Body Hold",["floor"]),true,"a hollow hold is lying down");
  var s=standIn("Barbell Deadlift",null,["back"]);t.eq(!s||!avoids(s,["back"]),true,"its stand-in is not a harder one");}
export {run};
