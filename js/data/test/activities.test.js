import {actWorks} from "../activities.js";
import {loadOf, readiness} from "../../coach/recovery.js";
import {isActivity} from "../activities.js";

/* The muscles a sport works (js/data/activities.js), read as recovery reads them. */
function run(t){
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
