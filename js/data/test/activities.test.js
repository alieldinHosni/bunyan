import {LIB, LIB_KINDS, libraryKind, libraryMatchesMuscle, libraryMuscleRole} from "../exercises.js";
import {ACT_GROUPS, actGentle, actsIn, actWorks} from "../activities.js";
import {loadOf, readiness} from "../../coach/recovery.js";
import {isActivity} from "../activities.js";

/* The muscles a sport works (js/data/activities.js), read as recovery reads them. */
function run(t){
  const get=n=>libraryKind(LIB.find(l=>l[0]===n));
  t.eq(["Incline Dumbbell Press","Pullups","Bodyweight Squat","Standing Long Jump","Jumping Jacks","Running","Padel","Yoga","Stretching","Isometric Chest Squeezes"].map(get),
    ["Strength","Strength","Strength","Plyometric","Conditioning","Cardio","Sports","Classes","Mobility","Isometric"],
    "browse groups distinguish strength, stretching, jumping, sports and classes");
  t.eq(LIB.filter(l=>!LIB_KINDS.includes(libraryKind(l))).map(l=>l[0]),[],"every library exercise belongs to a browse category");
  t.eq(LIB.filter(l=>l[5]==="Mobility"&&libraryKind(l)!=="Mobility").map(l=>l[0]),[],"explicit mobility entries stay in mobility");
  const pull=LIB.find(l=>l[0]==="Pullups"),press=LIB.find(l=>l[0]==="Incline Dumbbell Press");
  t.eq([libraryMuscleRole(pull,"Back"),libraryMuscleRole(pull,"Biceps"),libraryMuscleRole(press,"Triceps")],["primary","secondary","secondary"],"primary and secondary are the listed exercise-specific roles");
  t.eq(["primary","secondary","either"].map(r=>libraryMatchesMuscle(pull,"Biceps",r)),[false,true,true],"assisting exercise is discoverable without changing its main target");
  t.eq(["primary","secondary","either"].map(r=>libraryMatchesMuscle(pull,"Back",r)),[true,false,true],"primary is not also counted as assisting");
  const missing=["Unlisted","Shoulders","Dumbbell",0,"","Isolation",[]];
  t.eq([libraryMuscleRole(missing,"Traps"),libraryMatchesMuscle(missing,"Back","either"),libraryMatchesMuscle(missing,"All","secondary")],[null,false,true],"no heuristic secondary matches and All never filters by role");
  const custom=["Own","Core","Other",0,"","",["Glutes"]];
  t.eq(libraryMatchesMuscle(custom,"Glutes","secondary"),true,"explicit custom exercise helpers work");
  t.eq(LIB.filter(l=>libraryMatchesMuscle(l,"Biceps","either")).length,
    LIB.filter(l=>libraryMatchesMuscle(l,"Biceps","primary")).length+LIB.filter(l=>libraryMatchesMuscle(l,"Biceps","secondary")).length,"either is the disjoint union of listed roles");


  t.eq(["Padel","Tennis","Squash","Badminton","Table Tennis"].map(function(n){return (actWorks(n)||{}).Forearms;}),[.5,.5,.5,.5,.5],"racket sports work the forearm");
  t.eq([(actWorks("Handball")||{}).Shoulders,(actWorks("Football")||{}).Shoulders],[.5,undefined],"handball works the shoulder, football does not");
  t.eq([(actWorks("Cricket")||{}).Forearms,(actWorks("Cricket")||{}).Quads],[undefined,1],"a bat sport stays as it was");
  /* Every activity counted, or left out on purpose. */
  t.eq(ACT_GROUPS.reduce(function(a,g){return a.concat(actsIn(g));},[]).filter(function(n){return !actWorks(n);}),["Golf","Stretching"],"every activity that works a muscle says which; golf and stretching work none hard");
  t.eq(["Volleyball","Rugby","Hockey","Dance"].map(function(n){var w=actWorks(n)||{};return [w.Shoulders||0,w.Quads||0];}),[[.5,1],[.5,1],[.5,1],[0,1]],"the arms in volleyball, rugby and hockey; the legs in dance");
  var gi={activity:isActivity,works:actWorks,gentle:actGentle,muscle:function(){return "Other";},secondary:function(){return [];}},
    walk=function(r){return loadOf({entries:[{name:"Walking",sets:[{min:60,rpe:r}]}]},gi).Calves||0;};
  t.eq([walk(4),walk(6),walk(8)>0],[0,0,true],"a walk tires nothing, unless it was hard");
  var info={activity:isActivity,works:actWorks,muscle:function(){return "Other";},secondary:function(){return [];}};
  var log=[{date:"2026-11-02",entries:[{name:"Padel",sets:[{min:50,rpe:7}]}]}];
  var l=loadOf(log[0],info),r=readiness(log,"2026-11-02",info,0),r2=readiness(log,"2026-11-04",info,0);
  t.eq([l.Forearms===l.Shoulders,l.Forearms>0,r.Forearms<1,r.Quads<r.Forearms,r2.Forearms],[true,true,true,true,undefined],
    "50 minutes of padel leave the forearms recovering, less than the legs, and ready two days later");
}
export {run};
