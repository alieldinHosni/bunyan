import {dayReady, readiness, suggest} from "../recovery.js";

/* The owner's case (2 Nov): Pull trained today instead of Push, and Pull is tomorrow. */
var MUS={"Row":"Back","Pulldown":"Back","Curl":"Biceps","Bench":"Chest","Press":"Shoulders","Pushdown":"Triceps","Squat":"Quads","RDL":"Hamstrings","Calf":"Calves"};
var SEC={"Row":["Biceps"],"Pulldown":["Biceps"],"Bench":["Triceps","Shoulders"],"Squat":["Glutes"],"RDL":["Glutes"]};
var info={muscle:function(n){return MUS[n]||"Other";},secondary:function(n){return SEC[n]||[];},activity:function(n){return n==="Running";}};
function sets(k,rpe){var a=[];for(var i=0;i<k;i++)a.push({w:50,r:8,rpe:rpe||8});return a;}
var push={id:"push",name:"Push",ex:[{name:"Bench",sets:4},{name:"Press",sets:3},{name:"Pushdown",sets:3}]};
var pull={id:"pull",name:"Pull",ex:[{name:"Row",sets:4},{name:"Pulldown",sets:3},{name:"Curl",sets:3}]};
var legs={id:"legs",name:"Legs",ex:[{name:"Squat",sets:4},{name:"RDL",sets:3},{name:"Calf",sets:3}]};
var rest={id:"rest",name:"Rest",ex:[]};

function run(t){
  var today="2026-11-02",tomorrow="2026-11-03";
  var log=[{date:today,entries:[{name:"Row",sets:sets(4)},{name:"Pulldown",sets:sets(3)},{name:"Curl",sets:sets(3)}]}];
  var r=readiness(log,tomorrow,info,0);
  t.eq([r.Back<0.3,r.Biceps<0.3,r.Chest],[true,true,undefined],"a day after a full Pull: back and biceps need that day of rest; chest untouched");
  var r2=readiness(log,"2026-11-04",info,0);
  t.eq([dayReady(pull.ex,r2,info)>=0.65,r2.Back<1],[true,true],"two days after: Pull may be trained again (a rest day between), though seven sets of back are not all the way back");
  t.eq(readiness(log,"2026-11-05",info,0),{},"three days after: all of it");
  /* 3.70: it changes with the load and with the days. */
  var at=function(k,d,rpe){return readiness([{date:today,entries:[{name:"Row",sets:sets(k,rpe)}]}],d,info,0).Back;};
  t.eq([at(2,today)>at(4,today),at(4,today)>at(10,today)],[true,true],"more sets, more tired the same day");
  t.eq([at(4,tomorrow)>at(4,today),at(4,"2026-11-04")],[true,undefined],"better the day after than the day itself; four sets are back on the second day");
  t.eq([at(8,"2026-11-04")<1,at(8,"2026-11-05")],[true,undefined],"eight hard sets take the third day");
  t.eq(at(4,tomorrow,10)<at(4,tomorrow,8),true,"sets to failure hold it back longer");
  t.eq([2,3,4,6,10].map(function(k){return at(k,tomorrow)<0.65;}),[true,true,true,true,true],"the day after is a rest day, whatever the load");
  t.eq([4,8,14].every(function(k){var x=at(k,"2026-11-04");return x==null||x>=0.65-1e-9;}),true,"the book's day of rest is enough to train again, however heavy it was");
  t.eq(dayReady(pull.ex,r,info)<0.65&&dayReady(legs.ex,r,info)===1,true,"tomorrow's Pull is not ready; Legs is fresh");
  var s=suggest([push,pull,legs,rest],1,r,info);
  t.eq([s&&s.to,s&&s.tired],["legs",["Back","Biceps"]],"swap Pull for Legs, the next fresh day in the split's order, naming why");
  t.eq(suggest([push,pull,legs],0,r,info),null,"Push is ready: no suggestion");
  /* A light touch is not a full session. */
  var light=readiness([{date:today,entries:[{name:"Curl",sets:sets(2)}]}],tomorrow,info,0);
  t.eq(light.Biceps>0.6&&light.Biceps<0.65,true,"two sets the day before: more than half back");
  t.eq(readiness([{date:today,entries:[{name:"Row",sets:sets(4,6)}]}],tomorrow,info,0).Back,light.Biceps,"easy sets (RPE 6) count half: four are as two");
  var one=[{date:today,entries:[{name:"Curl",sets:sets(1)}]}];
  t.eq([readiness(one,tomorrow,info,0).Biceps,readiness(one,tomorrow,info,8).Biceps],[readiness(one,tomorrow,info,0).Biceps>0.7?readiness(one,tomorrow,info,0).Biceps:0,0.5],"sore 8/10: held back to half at most");
  t.eq(readiness([{date:today,entries:[{name:"Running",sets:[{r:30}]}]}],tomorrow,info,0),{},"a run is not lifting");
  /* Jumps (plyometrics.js recovery; the complex system): a squat then squat jumps holds the
     legs three days; jumps alone, two; a beginner's jumps, three. */
  var pinfo=Object.assign({},info,{plyo:function(n){return /Jump/.test(n);},compound:function(n){return n==="Squat";},
    muscle:function(n){return n==="Squat Jump"?"Quads":info.muscle(n);}});
  var cx=[{date:today,entries:[{name:"Squat",sets:sets(4)},{name:"Squat Jump",sets:sets(3)}]}],jo=[{date:today,entries:[{name:"Squat Jump",sets:sets(4)}]}];
  t.eq([readiness(cx,"2026-11-04",pinfo,0).Quads<0.65,readiness(cx,"2026-11-05",pinfo,0).Quads],[true,undefined],"a complex: 72 h, ready on the third day");
  t.eq(readiness(jo,"2026-11-04",pinfo,0).Quads,undefined,"jumps alone: the usual day of rest");
  t.eq(readiness(jo,"2026-11-04",pinfo,0,{novice:true}).Quads<0.65,true,"a beginner's jumps: 72 h");
  /* No day is fresher: nothing is suggested (rest is always open). */
  var all=[{date:today,entries:[{name:"Bench",sets:sets(4)},{name:"Row",sets:sets(4)},{name:"Squat",sets:sets(4)},{name:"RDL",sets:sets(3)}]}];
  /* Cardio and sport (3.74): minutes × effort, on the muscles they use; an easy one costs nothing. */
  var ai=Object.assign({},info,{works:function(n){return n==="Running"||n==="Football"?{Quads:1,Hamstrings:1,Calves:1,Glutes:0.5}:null;},activity:function(n){return /Running|Football|Walking/.test(n);}});
  var act=function(n,min,rpe){return [{date:today,entries:[{name:n,sets:[{r:0,min:min,rpe:rpe}]}]}];};
  var eight=readiness([{date:today,entries:[{name:"Squat",sets:sets(8)}]}],tomorrow,Object.assign({},ai,{muscle:function(){return "Quads";}}),0).Quads;
  t.eq(Math.abs(readiness(act("Football",90,8),tomorrow,ai,0).Quads-eight)<1e-9,true,"a full match is as eight hard sets on the legs");
  t.eq(readiness(act("Football",90,8),"2026-11-04",ai,0).Quads<1,true,"and is still felt on the second day");
  t.eq([readiness(act("Running",60,4),tomorrow,ai,0),readiness(act("Walking",90,6),tomorrow,ai,0)],[{},{}],"an easy run, and a walk, hold nothing back");
  t.eq(readiness(act("Running",30,6),tomorrow,ai,0).Quads>readiness(act("Running",60,6),tomorrow,ai,0).Quads,true,"longer, more tired");
  t.eq(dayReady([{name:"Running",min:45,rpe:8}],readiness(act("Football",90,8),tomorrow,ai,0),ai)<0.65,true,"a hard run the day after a match is too soon");
  t.eq(dayReady([{name:"Running",min:30,rpe:4}],readiness(act("Football",90,8),tomorrow,ai,0),ai),1,"an easy one is not");
  t.eq(suggest([push,pull,legs],1,readiness(all,tomorrow,info,0),info),null,"everything trained: no better day to offer");}

export {run};
