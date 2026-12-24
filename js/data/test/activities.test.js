import {LIB, LIB_KINDS, libraryKind} from "../exercises.js";
import {actWorks} from "../activities.js";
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

  t.eq(["Padel","Tennis","Squash","Badminton","Table Tennis"].map(function(n){return (actWorks(n)||{}).Forearms;}),[.5,.5,.5,.5,.5],"racket sports work the forearm");
  t.eq([(actWorks("Handball")||{}).Shoulders,(actWorks("Football")||{}).Shoulders],[.5,undefined],"handball works the shoulder, football does not");
  t.eq([(actWorks("Cricket")||{}).Forearms,(actWorks("Cricket")||{}).Quads],[undefined,1],"a bat sport stays as it was");
  var info={activity:isActivity,works:actWorks,muscle:function(){return "Other";},secondary:function(){return [];}};
  var log=[{date:"2026-11-02",entries:[{name:"Padel",sets:[{min:50,rpe:7}]}]}];
  var l=loadOf(log[0],info),r=readiness(log,"2026-11-02",info,0),r2=readiness(log,"2026-11-04",info,0);
  t.eq([l.Forearms===l.Shoulders,l.Forearms>0,r.Forearms<1,r.Quads<r.Forearms,r2.Forearms],[true,true,true,true,undefined],
    "50 minutes of padel leave the forearms recovering, less than the legs, and ready two days later");
}
export {run};
