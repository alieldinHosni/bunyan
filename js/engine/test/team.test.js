/* A coach, and the people one helps (engine/team.js, 4.80): what is shown is only what was chosen, what
   arrives is checked field by field, and nothing unsafe for this person is taken, whoever sent it. */
import {cleanChanges, cleanUpdate, judge, newPair, packChanges, packUpdate, seal, unseal, weekOf} from "../team.js";
import {macroTargets, leastKcal} from "../formulas.js";
import {buildPlan} from "../plan.js";
import {DEF, normalize} from "../../schema.js";
import {S, setS} from "../../state.js";
import {today} from "../../util.js";
import {addDays} from "../schedule.js";

async function run(t){
  var keep=S,back=function(n){return addDays(today(),-n);};
  var me=function(o,goals){var d=normalize(JSON.parse(JSON.stringify(DEF)));d.onboarded=true;setS(d);
    Object.assign(S.profile,{sex:"f",age:34,height:165,weight:72,goal:"lose",level:"some",asked:"both",days:3,mins:45,activity:1.4,limits:[],focus:[],health:[],conds:[],assessedAt:today()},o);
    S.body=[{date:back(30),weight:S.profile.weight+1},{date:today(),weight:S.profile.weight}];Object.assign(S.goals,macroTargets(),goals||{});buildPlan();};
  me({conds:["kidney_disease"],health:["x"],limits:["knee"]});
  S.sessions=[{id:"a",date:back(2),dayName:"Day A",activeMs:2520000,notes:"SECRET note",entries:[{name:"Barbell Curl",pain:true,note:"SECRET",sets:[{w:20,r:10},{w:20,r:9}]}]}];
  [1,2,3,4].forEach(function(n){S.days[back(n)]={water:0,steps:4000,meals:{Lunch:{done:true,items:[{n:"Rice",kcal:700,p:20,c:100,f:10}]}}};});
  S.chat=[{q:"SECRET chat"}];
  var u=packUpdate(["train","food","weight"],true),raw=JSON.stringify(u);
  t.ok(!/SECRET|kidney|knee|pain|conds|limits|photo/.test(raw),"no notes, chat, pain, health answers or sore spots are in it");
  var only=packUpdate(["weight"],false);t.eq([only.sess,only.food,only.t,only.prog,only.least,only.body.length],[undefined,undefined,undefined,undefined,undefined,2],"what is switched off is not in it");
  var c=cleanUpdate(JSON.parse(raw));t.eq([c.sess.length,c.food.length,c.body.length,c.sess[0].e[0]],[1,4,2,["Barbell Curl",[[20,10],[20,9]]]],"read back as it was sent");

  if(globalThis.crypto&&crypto.subtle){
    var pair=newPair(),first=await seal(u,pair,true),next=await seal(u,pair,false);
    var r=await unseal("Hi!\n\n"+first+"\nsent from WhatsApp",function(){return "";});t.eq([r.id,r.key,r.first,r.msg.k],[pair.id,pair.key,true,"up"],"a whole message pasted: the pair is made");
    t.eq((await unseal(next,function(){return "";})).err,"stranger","a later one opens only for the pair");
    t.eq((await unseal(next,function(){return pair.key;})).msg.day,today(),"and does for them");
    t.eq((await unseal(next.slice(0,-9),function(){return pair.key;})).err,"cut","cut short: said so");
    t.eq((await unseal(next.replace(pair.id,newPair().id),function(){return pair.key;})).err,"cut","another pair's name on it: refused");
    t.eq((await unseal("hello",function(){return "";})).err,"no","no message in it");
    var big=JSON.stringify(u).length;t.ok(first.length<12000,"it fits a message: "+first.length+" characters from "+big);}

  /* ---- what is worth a look ---- */
  var flags=function(o){return weekOf(cleanUpdate(Object.assign({k:"up",v:1,day:today(),see:["train","food","weight"],week:3,sess:[],food:[],t:{kcal:1800,p:100},body:[]},o))).flags.map(function(f){return f.k;});};
  var fd=function(k,p,n){return Array.from({length:n||6},function(_,i){return [back(i+1),k,p];});},ss=function(l){return l.map(function(n){return {d:back(n),n:"A",m:40,e:[]};});};
  t.eq(flags({sess:ss([1,3,5]),food:fd(1790,98)}),[],"a good week: nothing");
  t.eq(flags({sess:ss([1,3,5]),food:fd(900,98),least:1500})[0],"low","eating very little comes first");
  t.ok(flags({sess:ss([12]),food:fd(1800,40)}).join()==="gap,protein","no workout for twelve days, and little protein");
  t.eq(flags({sess:ss([1,3,5]),food:fd(1800,100,1)}),["nolog"],"one day of food is not a week");
  t.eq(flags({sess:ss([1,3,5]),food:fd(1800,100),body:[[back(35),80],[back(28),80],[back(3),75],[back(0),75]]}),["fast"],"weight going too fast");

  /* ---- taken only if it is safe for them ---- */
  var J=function(f,now,was){return judge({f:f,now:now,was:was});};
  me({});t.eq([J("kcal",Math.ceil(leastKcal()/10)*10+100).ok,J("kcal",900).why,J("p",400).why],[true,"least","protein"],"an adult: a fair change, not one under the least, nor a mountain of protein");
  me({conds:["pregnancy_late"],preg:{ok:1},goal:"maintain"});t.eq([J("kcal",1500).why,J("goal","lose").why,J("goal","gain").ok],["hold","hold",true],"pregnant: no cut, by number or by goal");
  me({age:16,goal:"maintain",weight:55});t.eq([J("kcal",1300).why,J("goal","recomp").ok===J("goal","lose").ok],["hold",true],"sixteen: the same");
  me({age:50,conds:["diabetes"],medi:{sugar:"1",ok:"0"},goal:"maintain"});t.eq(J("goal","lose").why,"hold","sugar-lowering medicine: not before the doctor's yes");
  me({conds:["kidney_disease"]});t.eq([J("p",130).why,J("p",55).ok],["kidney",true],"kidney disease: not more protein");
  me({conds:["kidney_disease"],medi:{protein:50}});t.eq([J("p",60).why,J("p",50).ok],["kidney",true],"nor past what their doctor said");
  me({});S.prefs.avoid=["nuts"];
  var ml=function(n){return cleanChanges(packChanges([{f:"meals",was:"",now:{k:"bunyan-plan",v:1,meals:[{id:"Lunch",plan:[{n:n,kcal:200,p:5,c:5,f:18,grams:30}]}]}}],"","A")).ch[0];};
  t.eq([judge(ml("Mixed nuts")).why,judge(ml("Boiled rice")).ok],["avoid",true],"a meal with what they leave out is refused");
  me({},{steps:6000});t.eq([J("steps",7000,5000).moved,J("steps",6000,5000).same],[true,true],"changed by them since, or theirs already: said");

  /* ---- what is not a message of ours ---- */
  t.eq([cleanUpdate(null),cleanUpdate({k:"up",v:2}),cleanChanges({k:"up"})],[null,null,null],"not one of ours");
  var bad=cleanChanges({k:"ch",v:1,ch:[{f:"kcal",now:1e9},{f:"__proto__",now:1},{f:"goal",now:"<img>"},{f:"p",now:"120"},{f:"p",now:300},null,{f:"program",now:{k:"x"}}],note:"x".repeat(9999)});
  t.eq([bad.ch.map(function(x){return x.f+x.now;}),bad.note.length],[["p120"],400],"only what is known, in range, once each");
  setS(keep);}

export {run};
