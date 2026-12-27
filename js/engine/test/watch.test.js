/* The coach's watch (js/engine/watch.js), what it does about it, and the record of what it
   changed (js/engine/drift.js), 4.32. Whole lives are lived in tests/coach-sim.mjs; here, the
   edges: when each speaks, and when it must not. */
import {watch} from "../watch.js";
import {fitToTime, buildPlan, dayMinutes, HOW} from "../plan.js";
import {liftMins, warmMins} from "../../coach/landmarks.js";
import {dayMins} from "../blocks.js";
import {isCompound, muscleOf} from "../../data/exercises.js";
import {changeSays, evenSays, coachLog, outcomeOf, traced, untrace} from "../drift.js";
import {headFresh, headNow} from "../head.js";
import {addDays} from "../schedule.js";
import {isActivity} from "../../data/activities.js";
import {S, dayRec, saveDB, setS, split} from "../../state.js";
import {DEF, normalize} from "../../schema.js";
import {today} from "../../util.js";
import {macroTargets} from "../formulas.js";
import {checkinNow} from "../checkin.js";
import {forecast} from "../forecast.js";
import {checkPlansAll} from "../plancheck.js";

var NOW=today(),ago=function(n){return addDays(NOW,-n);};
function person(o){
  var db=normalize(JSON.parse(JSON.stringify(DEF)));db.onboarded=true;setS(db);
  Object.assign(S.profile,{sex:"m",age:30,height:178,weight:80,goal:"gain",level:"some",days:3,mins:60,sleep:8,stress:"normal"},o||{});
  S.gear=null;S.body=[{date:ago(0),weight:80}];buildPlan();S.progSince={id:S.activeProgram,date:ago(60)};saveDB();}
/* The plan's own days done, every other day back from yesterday. f(session, k) alters one. */
function trained(n,f){
  var days=split().days.filter(function(d){return d.ex.some(function(e){return !isActivity(e.name);});});
  for(var k=n-1;k>=0;k--){var d=days[k%days.length],s={id:"s"+k,date:ago(1+k*2),dayId:d.id,dayName:d.name,activeMs:45*6e4,
    entries:d.ex.filter(function(e){return !isActivity(e.name);}).map(function(e){return {name:e.name,rest:e.rest,sets:Array.from({length:e.sets},function(){return {w:40,r:e.lo||8,rpe:8};})};})};
    if(f)f(s,k);S.sessions.unshift(s);}
  saveDB();}
function says(id){return watch().filter(function(x){return x.id===id;})[0];}

export function run(T){
  var t={ok:function(l,c,m){T.ok(!!c,l+(c||!m?"":": "+m));}};
  /* The time they gave is the time, warm-up in it (4.74): no day over it, whoever they are; legs, a
     push and a pull are not what a short whole-body week gives up; heavy lifts and older hearts rest. */
  var over=[],noLegs=[],thin=[];
  ["gain","lose","strength","athletic"].forEach(function(goal){[30,45,60].forEach(function(mins){[2,3,4].forEach(function(days){
    [{level:"new"},{level:"some"},{level:"some",age:68},{level:"some",health:["heart"]},{level:"some",cardio:{mode:"after",min:90}}].forEach(function(o){
      person(Object.assign({goal:goal,mins:mins,days:days},o));var L=[goal,mins,days,JSON.stringify(o)].join(" "),ds=split().days.filter(function(d){return d.ex.some(function(e){return !isActivity(e.name);});}),has={};
      ds.forEach(function(d){if(dayMinutes(d)>liftMins(S.profile)+1)over.push(L+" "+Math.round(dayMinutes(d)));d.ex.forEach(function(e){has[muscleOf(e.name)]=1;
        if(goal!=="lose"&&(o.age||o.health)&&isCompound(e.name)&&e.rest<90)thin.push(L+" "+e.name+" "+e.rest);});});
      if(!(has.Quads||has.Hamstrings||has.Glutes)||!has.Back)noLegs.push(L);});});});});
  t.ok("no day is planned past the time they gave, warm-up included",!over.length,over.slice(0,4).join(" | "));
  t.ok("the legs and the back stay in the shortest weeks",!noLegs.length,noLegs.slice(0,4).join(" | "));
  t.ok("older, or with a heart condition: ninety seconds or more after a big lift",!thin.length,thin.slice(0,4).join(" | "));
  person({goal:"strength",mins:30});t.ok("strength keeps its long rests on the main lift",split().days.every(function(d){return d.ex[0].rest>=180;}));
  person({mins:30});t.ok("a day says its minutes with the warm-up",split().days.every(function(d){return dayMins(d)<=30&&dayMins(d)>=20;})&&warmMins({mins:30})===5&&warmMins({mins:60,age:70})===11,split().days.map(dayMins).join());
  t.ok("a week built so says nothing",!says("timefit"));
  /* A week from before: offered, fitted in a tap, not said again. */
  var pf=split();pf.meta.setup.how=2;pf.days.forEach(function(d){d.ex.forEach(function(e){e.sets=4;e.rest=150;delete e.grp;});});
  var tf=says("timefit");t.ok("a week built longer than they asked: the coach offers to fit it",tf&&tf.fix.act==="pace",JSON.stringify(tf));
  fitToTime(pf,S.profile);pf.meta.setup.how=HOW;t.ok("and it fits, every day with its work",!says("timefit")&&pf.days.every(function(d){return d.ex.length>=3&&dayMinutes(d)<=liftMins(S.profile)+1;}),pf.days.map(function(d){return Math.round(dayMinutes(d))+"/"+d.ex.length;}).join());
  /* Whoever is not to eat less is never told to, by the week's review or the road (4.76). */
  [["pregnant",{sex:"f",age:30,conds:["pregnancy_late"],goal:"maintain"},.4],["fourteen",{age:14,height:160,weight:50,goal:"maintain"},.3],["seventy, light",{age:72,height:165,weight:60,goal:"lose"},.3]].forEach(function(x){
    person(x[1]);S.goals=Object.assign({},S.goals,macroTargets());var w0=S.profile.weight;S.body=[];
    for(var i=0;i<=28;i+=4)S.body.push({date:ago(28-i),weight:w0+x[2]*i/7});
    for(i=1;i<15;i++)dayRec(ago(i)).meals={Lunch:{items:[{n:"x",kcal:S.goals.kcal+60,p:S.goals.p,c:200,f:60}]}};saveDB();
    var ch=checkinNow().changes.filter(function(c){return c.kind==="kcal"&&c.by<0||c.kind==="eat"&&c.over>0;}),fc=forecast(),lv=(fc.levers||[]).filter(function(l){return l.by<0;});
    t.ok(x[0]+" and gaining: never told to eat less",!ch.length&&!lv.length&&!checkPlansAll().some(function(f){return f.id==="kcal-up"&&x[0]!=="";}),JSON.stringify([ch,lv,checkPlansAll().map(function(f){return f.id;})]));});
  /* pain */
  person();var lift=split().days[0].ex.filter(function(e){return !isActivity(e.name);})[0].name;
  trained(9);t.ok("nothing wrong, nothing said",!watch().filter(function(x){return /pain|overrun|sleep|fast|level|miss/.test(x.id);}).length,watch().map(function(x){return x.id;}).join());
  person();trained(9,function(s,k){if(k===0||k===1||k===2)s.entries.forEach(function(e){if(e.name===lift)e.pain=true;});});
  t.ok("pain once is not a pattern",!says("pain"));
  person();trained(9,function(s,k){if(k<6)s.entries.forEach(function(e){if(e.name===lift)e.pain=true;});});
  var p=says("pain");t.ok("pain in two of its last three: said",p&&p.fix.name===lift);
  t.ok("with another that is not in the plan already",p&&p.fix.with&&p.fix.with!==lift&&!split().days.some(function(d){return d.ex.some(function(e){return e.name===p.fix.with;});}));
  headFresh();t.ok("and it leads",headNow().lead&&headNow().lead.id==="pain",headNow().lead&&headNow().lead.id);
  /* time */
  person();trained(6,function(s){s.activeMs=95*6e4;});var o=says("overrun");
  t.ok("workouts over the time they have: said, with their real pace",o&&o.fix.pace>1.1&&o.fix.pace<=1.6);
  if(o){S.profile.pace=o.fix.pace;var cut=fitToTime(split(),S.profile);t.ok("fitting the week takes sets off or pairs them",cut.sets>0||cut.paired);
    t.ok("every day keeps a lift",split().days.every(function(d){return d.ex.length>0;}));t.ok("said once, not again at that pace",!says("overrun"));}
  person();trained(6,function(s){s.activeMs=55*6e4;});t.ok("inside their time: not said",!says("overrun"));
  person();trained(6,function(s){delete s.activeMs;});t.ok("no time logged is no time, not zero",!says("overrun"));
  /* sleep */
  person();trained(6);for(var i=0;i<4;i++)dayRec(ago(i)).sleep=5;t.ok("four short nights: a lighter week",says("sleep-short"));
  dayRec(ago(0)).sleep=7;t.ok("three: not yet",!says("sleep-short"));
  /* the scale */
  person({goal:"lose"});S.body=[];for(var w=0;w<=28;w+=3)S.body.push({date:ago(28-w),weight:80-w*0.2});saveDB();
  t.ok("1.4 kg a week from 80: too fast",says("fast-loss"));
  person({goal:"lose"});S.body=[];for(w=0;w<=28;w+=3)S.body.push({date:ago(28-w),weight:80-w*0.08});saveDB();
  t.ok("0.56 a week: as planned",!says("fast-loss"));
  /* the record */
  person();var g0=S.goals.kcal,e=traced("kcal-up","Eat less",function(){S.goals.kcal=g0-200;},function(){return "Done.";});
  t.ok("a change is written down with what it was for",e&&coachLog().length===1&&coachLog()[0].was.kcal===g0&&coachLog()[0].did==="Done.");
  t.ok("nothing changed, nothing written",traced("x","x",function(){})===null&&coachLog().length===1);
  t.ok("too soon to say what came of it",outcomeOf(coachLog()[0]).wait);
  S.goals.kcal=g0;t.ok("taken back by hand to what it was: not on the record",coachLog().length===0);
  S.goals.kcal=g0-200;untrace(e);t.ok("its own Undo takes it off",!S.coachLog);
  /* what is written down is the difference, and it is said from it (4.68) */
  person();S.goals.kcal=1770;var e2=traced("kcal-down","Your weight has not moved",function(){S.goals.kcal=1650;},function(){return "Targets updated.";}),c2=changeSays(e2);
  t.ok("fewer calories, before and after, and why",c2.head==="Fewer calories"&&c2.rows.length===1&&c2.rows[0][1]==="1,770"&&c2.rows[0][2]==="1,650"&&c2.why==="Your weight has not moved",JSON.stringify(c2));
  var d0=split().days[0].ex[0].name;e2=traced("pain","It hurts",function(){split().days.forEach(function(d){d.ex=d.ex.filter(function(x){return x.name!==d0;});});});c2=changeSays(e2);
  t.ok("an exercise taken out is named",/^Exercises taken out/.test(c2.head)&&c2.lines.some(function(l){return l[0]==="Taken out"&&l[1].length>2;}),JSON.stringify(c2));
  c2=changeSays({say:"Some muscles get little training",did:"Volume balanced: 1 sets moved, 0 exercises added.",was:{kcal:1970,to:1970}});
  t.ok("one from before, in better words, and no figures made up",c2.head==="1 set moved to a muscle that needed it"&&!c2.rows.length,JSON.stringify(c2));
  c2=changeSays({say:"A big deficit",did:"Targets updated.",was:{kcal:1770,to:1970}});t.ok("its calories were kept",c2.head==="More calories"&&c2.rows[0][1]==="1,770");
  t.ok("nothing said of what did not happen",evenSays(1,0).indexOf("0")<0&&evenSays(0,2).indexOf("0")<0);
  S.coachLog=[{at:ago(20),id:"pain",say:"x",was:{kcal:g0,to:g0}}];trained(6);
  var r=outcomeOf(S.coachLog[0]);t.ok("three weeks on: the workouts since and the pain in them",r.done===6&&r.pain===0,JSON.stringify(r));
}
