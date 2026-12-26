/* "Can I do this one?" (engine/cando.js): every exercise against many bodies; it never says yes to what
   the plan would not give them, a no names something they can do, and the chain says why. */
import {canDo} from "../cando.js";
import {avoids, limitsOf} from "../plan.js";
import {rulesFor} from "../conditions.js";
import {LIB} from "../../data/exercises.js";
import {isActivity} from "../../data/activities.js";
import {S, setS} from "../../state.js";
import {DEF, normalize} from "../../schema.js";
import {addDays} from "../schedule.js";
import {today} from "../../util.js";
export function run(t){
  var db=normalize(JSON.parse(JSON.stringify(DEF)));db.onboarded=true;setS(db);
  var base={sex:"f",age:31,height:166,weight:72,goal:"lose",goals2:[],level:"some",days:3,mins:45,limits:[],focus:[],health:[],conds:[]};
  var B=function(n,o){return {conds:["postpartum"],birth:Object.assign({at:addDays(today(),-n),how:"v",ok:1,signs:[],checks:[]},o)};};
  var P=[{},{limits:["knee"]},{limits:["back","shoulder"]},{limits:["wrist","ankle"]},B(20),B(60),B(60,{ok:0}),B(200,{signs:["leak"]}),B(150),{conds:["pregnancy_early"]},{conds:["pregnancy_late"]},{conds:["pelvic_symptoms"]},{conds:["hypertension"]},{health:["heart"]}];
  var L=LIB.map(function(l){return l[0];}).filter(function(n){return !isActivity(n);}),bad=[],alt=[],mute=[],n=0,named=0,nos=0;
  P.forEach(function(o,i){S.profile=Object.assign({},base,o);var lim=limitsOf(S.profile),R=rulesFor(S.profile);
    L.forEach(function(x){n++;var r=canDo(x),un=avoids(x,lim)||R&&R.noPlyo&&/jump|hop\b|bound|plyo/i.test(x);
      if(un&&/^(yes|care)$/.test(r.ans))bad.push(i+":"+x);if(!r.chain.length)mute.push(x);
      if(/^(no|later)$/.test(r.ans)){nos++;if(r.alt)named++;}
      if(r.alt&&(avoids(r.alt,lim)||R&&R.noPlyo&&/jump|hop\b|bound|plyo/i.test(r.alt)))alt.push(i+":"+r.alt);});});
  t.eq(bad.slice(0,8),[],n+" pairs of body and exercise: never a yes to what is ruled out for them");
  t.eq(alt.slice(0,8),[],"what it offers instead is never ruled out either");
  t.eq(mute.length,0,"always with its reasons");
  t.ok(named>=nos*.6,"most of the time there is something else to offer: "+named+" of "+nos);
  S.profile=Object.assign({},base,{limits:["knee"]},B(60));var r=canDo("Front Box Jump");
  t.ok(r.chain.length>=4&&r.ans==="no","a sore knee and a birth, both in the chain: "+r.chain.join(" | "));
  S.profile=Object.assign({},base);t.eq(canDo("Barbell Squat").ans,"yes","nothing in the way: a plain yes");
}
