/* Bunyan — the coach's eye on the week as it goes
   Owner, 26 Dec: "I need the coach to be literally tracking the user in each and everything
   and always think to step in if there is something to be amended or to make sure we are on
   track to reach the goal". The plan check (plancheck.js) reads the plan against the goal and
   the weekly check-in reads the week that ended; this reads what is happening now, and speaks
   while there is still time:

     away         no session of any kind for a week, from someone who trains
     food-gap     food was being logged and stopped three days ago
     weigh-gap    a goal that is a weight, and no weigh-in for ten days: nothing to judge by
     cardio-left  the week is nearly over and what is left of the plan cannot reach its aim
     cardio-up    held for two weeks: ready for a tenth more (engine/cardio.js)
     cardio-none  losing fat or building endurance, and no cardio planned or done

   Each is a finding of the plan check's shape (one reason, one thing to do), so the head
   (head.js) ranks it with everything else, keeps the page to one voice, and "Not now" puts
   it away until the thing itself changes. Nothing is said of a person without the log to
   say it from. Reads the state; no DOM. */
import {goalsOf} from "../data/goals.js";
import {S, split} from "../state.js";
import {num, today} from "../util.js";
import {t} from "../i18n/dict.js";
import {cardioWeek, coveredOn, eqMin} from "./cardio.js";
import {planOn} from "./dayplan.js";
import {usesFood, usesTrain} from "./feat.js";
import {addDays, weekStartOf} from "./schedule.js";
import {isActivity} from "../data/activities.js";

function fill(s,o){Object.keys(o).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
function gap(from,to){return Math.round((Date.parse(to)-Date.parse(from))/864e5);}
function ate(iso){var m=((S.days||{})[iso]||{}).meals||{};return Object.keys(m).some(function(k){return ((m[k]&&m[k].items)||[]).length>0;});}

function watch(){
  var out=[],p=S.profile||{},now=today(),ws=weekStartOf(now),goals=goalsOf(p),ss=S.sessions||[];
  var add=function(o){o.later=1;out.push(o);};
  /* ---- training stopped ---- */
  if(usesTrain()&&ss.length&&!S.active){
    var last=ss.reduce(function(a,s){return s.date>a&&s.date<=now?s.date:a;},""),n=last?gap(last,now):0;
    var before=ss.filter(function(s){return s.date>addDays(last,-28);}).length;
    if(n>=7&&n<=60&&before>=4&&!S.travel)
      add({id:"away",area:"train",sev:2,title:fill(t("{n} days since your last session"),{n:n}),
        why:t("Strength holds for two or three weeks without training, so nothing is lost yet. One session, lighter if you like, starts the week again."),
        fix:{label:t("See today's workout"),act:"totrain"},sig:[last,Math.floor(n/7)]});}
  /* ---- food logging stopped ---- */
  if(usesFood()&&!ate(now)&&!ate(addDays(now,-1))&&!ate(addDays(now,-2))&&!ate(addDays(now,-3))){
    var k=0,l="";for(var i=4;i<=17;i++){var d=addDays(now,-i);if(ate(d)){k++;if(!l)l=d;}}
    if(k>=5)add({id:"food-gap",area:"food",sev:2,title:fill(t("Nothing eaten is logged since {d} days ago"),{d:gap(l,now)}),
      why:t("Your calories and protein are judged from what you log. Even one meal a day keeps the picture true, and your usual foods are one tap."),
      fix:{label:t("Log food"),act:"tofood"},sig:[l]});}
  /* ---- a weight goal with nothing to judge it by ---- */
  var b=(S.body||[]).filter(function(x){return num(x.weight)>0;}).map(function(x){return x.date;}).sort(),lw=b[b.length-1];
  if(/^(lose|gain|recomp)$/.test(goals[0])&&lw&&gap(lw,now)>=10&&gap(lw,now)<=90)
    add({id:"weigh-gap",area:"food",sev:2,title:fill(t("{n} days without a weigh-in"),{n:gap(lw,now)}),
      why:t("Your goal is read from your weight. Four weigh-ins over two weeks show the real trend, and whether your calories are right."),
      fix:{label:t("Log weight"),act:"toweigh"},sig:[lw,Math.floor(gap(lw,now)/7)]});
  /* ---- cardio ---- */
  if(usesTrain()){
    var w=cardioWeek(),sp=null;try{sp=split();}catch(e){}
    var c=p.cardio,on=c&&c.mode&&c.mode!=="none",left=gap(now,addDays(ws,6)),coming=0;
    if(sp&&w.plan)for(var j=0;j<=left;j++){var pl=planOn(sp,addDays(now,j));
      if(pl.day&&!pl.rest&&pl.kind!=="done")(pl.day.ex||[]).forEach(function(e){if(isActivity(e.name))coming+=eqMin(e.name,num(e.min)||30,e.rpe);});}
    var short=w.aim-w.done-coming;
    if(on&&w.plan&&left<=2&&short>=15)
      add({id:"cardio-left",area:"train",sev:1,title:fill(t("{n} minutes of cardio left this week"),{n:Math.round((w.aim-w.done)/5)*5}),
        why:t("Walking counts, and so does a match or a ride: log whatever you did. A hard minute counts for two."),
        fix:{label:t("Log cardio or a sport"),act:"tocardio"},sig:[ws]});
    else if(on&&w.plan&&w.step>w.plan&&w.lately.eq>=w.plan*.9)
      add({id:"cardio-up",area:"train",sev:1,title:fill(t("Ready for {n} minutes of cardio a week"),{n:w.step}),
        why:fill(t("You have held {a} minutes a week. About a tenth more is the safe step on the way to {g}."),{a:w.lately.eq,g:w.goal}),
        fix:{label:fill(t("Step up to {n} minutes a week"),{n:w.step}),act:"cardioup",min:w.step},sig:[w.step]});
    else if(!c&&!w.plan&&!w.done&&!w.lately.eq&&ss.length>=4&&(goals.indexOf("lose")>=0||goals.indexOf("endurance")>=0))
      add({id:"cardio-none",area:"train",sev:1,title:t("No cardio in your plan yet"),
        why:fill(t("Your food does most of the work. Easy cardio helps keep the result and your heart fit: {n} minutes this week is a good start."),{n:w.step}),
        fix:{label:t("Add cardio to my plan"),act:"cardioset"},sig:[goals]});}
  return out;}

export {watch};
