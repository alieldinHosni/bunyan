/* The coach's tried fixes (js/engine/solve.js, 3.80): whatever the level, the goal, the
   days, the time and the equipment, what is offered does what it says once applied, and a
   card is never left asking with nothing behind it. */
import {applySolution, measure, setupChange, adaptWeek, solve, misfits, optionSays} from "../solve.js";
import {checkPlansAll} from "../plancheck.js";
import {buildPlan} from "../plan.js";
import {S, saveDB, setS, split} from "../../state.js";
import {DEF, normalize} from "../../schema.js";

var GEAR={bw:["Bodyweight"],db:["Bodyweight","Dumbbell"],band:["Bodyweight","Band"],home:["Dumbbell","Band","Kettlebell"],gym:null};
function person(o){
  var db=normalize(JSON.parse(JSON.stringify(DEF)));db.onboarded=true;setS(db);
  Object.assign(S.profile,{sex:"m",age:25,height:175,weight:80,goal:"lose",level:"some",days:4,mins:60,sleep:8,stress:"normal"},o.p||{});
  S.gear=o.gear===undefined?null:o.gear;S.body=[{date:"2026-11-01",weight:80}];buildPlan();saveDB();}
function vol(){return checkPlansAll().filter(function(f){return f.id==="vol-fit";})[0];}

export function run(T){
  var t={ok:function(label,c,more){T.ok(!!c,label+(c||!more?"":": "+more));}};
  var n=0,offered=0,broken=[],stuck=[],hollow=[],mis=[];
  ["lose","gain","strength","fit"].forEach(function(goal){["new","some","experienced","advanced"].forEach(function(level){
    Object.keys(GEAR).forEach(function(g){[2,3,4,5].forEach(function(days){[30,45,60,90].forEach(function(mins){
      var o={p:{goal:goal,level:level,days:days,mins:mins},gear:GEAR[g]},who=[goal,level,g,days,mins].join(" ");
      person(o);n++;
      if(misfits(split(),S.profile,S.gear).length||setupChange())mis.push(who);
      var f=vol();if(!f)return;
      if(!f.options.length||f.fix.opt!==f.options[0].id)hollow.push(who);
      f.options.forEach(function(op,i){
        offered++;
        if(i)person(o);
        var want=op.r.by,did=applySolution(op.id);
        if(!did||JSON.stringify(measure(split(),S.profile).by)!==JSON.stringify(want))broken.push(who+": "+op.id);
        if(op.all&&vol())stuck.push(who+": "+op.id);
        if(setupChange())stuck.push(who+": setup "+op.id);});});});});});});
  t.ok("over "+n+" people a new week never holds what they cannot do",!mis.length,mis.slice(0,4).join("; "));
  t.ok("a card always has a fix that was tried",!hollow.length,hollow.slice(0,4).join("; "));
  t.ok("each of "+offered+" fixes gives exactly the sets it promised",offered>100&&!broken.length,broken.slice(0,4).join("; "));
  t.ok("a fix that covers every muscle ends the card",!stuck.length,stuck.slice(0,4).join("; "));

  /* The owner's own case, 22 Dec: body weight, days or time offered, neither helped. */
  person({p:{level:"some",days:4,mins:60},gear:["Bodyweight"]});
  t.ok("body weight, four days of an hour: the week covers every muscle by itself",!measure(split(),S.profile).low.length,JSON.stringify(measure(split(),S.profile)));
  person({p:{level:"some",days:4,mins:60},gear:["Bodyweight","Band"]});
  var s=solve(split(),S.profile,S.gear);
  t.ok("where only equipment helps, no day or minute is offered",s&&s.cause==="kit"&&s.options.every(function(o){return !o.change.days&&!o.change.mins;}),s&&s.options.map(optionSays).join("; "));

  /* The answers move on. */
  person({p:{},gear:null});
  t.ok("nothing changed: nothing to say",setupChange()===null);
  S.gear=["Bodyweight","Dumbbell"];
  var c=setupChange();t.ok("the gym left behind is noticed",c&&c.what[0]==="gear"&&c.out.length>0,JSON.stringify(c));
  t.ok("one card for it, and no count of a week about to change",checkPlansAll().filter(function(f){return f.id==="setup";}).length===1&&!vol());
  adaptWeek();t.ok("adapted: every exercise can be done, and the card is gone",!misfits(split(),S.profile,S.gear).length&&!setupChange()&&split().days.every(function(d){return d.ex.length>0;}),JSON.stringify(setupChange()));
  S.profile.limits=["knee"];c=setupChange();
  if(c){adaptWeek();}t.ok("a sore knee: nothing left that loads it",!misfits(split(),S.profile,S.gear).length);
  S.profile.goal="strength";c=setupChange();t.ok("a new goal is noticed",c&&c.what.indexOf("goal")>=0,JSON.stringify(c));
  adaptWeek();t.ok("and the week is dosed for it",!setupChange()&&split().meta.goal==="strength");
  S.profile.mins=30;c=setupChange();t.ok("less time is noticed",c&&c.what.indexOf("mins")>=0);
  adaptWeek();delete split().meta.setup.how;c=setupChange();
  t.ok("a week built the old way: the new one is offered, as its own card",c&&c.what.join()==="method"&&checkPlansAll().some(function(f){return f.id==="setup"&&f.fix.act==="adapt"&&f.sev===2;}),JSON.stringify(c));
  adaptWeek();t.ok("built again, it is not offered twice",setupChange()===null);
  var pr=split();delete pr.meta.setup;t.ok("a program with no record of its answers is left alone",setupChange()===null);}
