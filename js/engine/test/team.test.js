/* A coach, and the people one helps (engine/team.js, 4.80): what is shown is only what was chosen, what
   arrives is checked field by field, and nothing unsafe for this person is taken, whoever sent it. */
import {cleanNow, fixesOf, stripOf, cleanChanges, cleanUpdate, judge, ownChanges, newPair, packChanges, packUpdate, seal, unseal, weekOf, weigh} from "../team.js";
import {macroTargets, leastKcal, tdee} from "../formulas.js";
import {buildPlan} from "../plan.js";
import {DEF, normalize} from "../../schema.js";
import {PROFILES, S, setProfiles, setS, split} from "../../state.js";
import {today} from "../../util.js";
import {addDays} from "../schedule.js";

async function run(t){
  var pf=PROFILES;setProfiles([{id:"p1",name:"Sara",owner:true}]);
  var keep=S,back=function(n){return addDays(today(),-n);};
  var me=function(o,goals){var d=normalize(JSON.parse(JSON.stringify(DEF)));d.onboarded=true;setS(d);
    Object.assign(S.profile,{sex:"f",age:34,height:165,weight:72,goal:"lose",level:"some",asked:"both",days:3,mins:45,activity:1.4,limits:[],focus:[],health:[],conds:[],assessedAt:today()},o);
    S.body=[{date:back(30),weight:S.profile.weight+1},{date:today(),weight:S.profile.weight}];Object.assign(S.goals,macroTargets(),goals||{});buildPlan();};
  me({conds:["kidney_disease"],health:["x"],limits:["knee"]});
  S.sessions=[{id:"a",date:back(2),dayName:"Day A",activeMs:2520000,notes:"SECRET note",entries:[{name:"Barbell Curl",pain:true,note:"SECRET",sets:[{w:20,r:10},{w:20,r:9}]}]}];
  [1,2,3,4].forEach(function(n){S.days[back(n)]={water:0,steps:4000,meals:{Lunch:{done:true,items:[{n:"Rice",kcal:700,p:20,c:100,f:10}]}}};});
  S.chat=[{q:"SECRET chat"}];var sp=split();sp.notes=[{h:"SECRET",t:["x"]}];sp.days[0].notes=["SECRET"];sp.days[0].ex[0].note="SECRET";
  var u=packUpdate(["train","food","weight"],true),raw=JSON.stringify(u);
  t.ok(!/SECRET|kidney|knee|pain|conds|limits|photo/.test(raw),"no notes, chat, pain, health answers or sore spots are in it: "+(raw.match(/.{30}(SECRET|kidney|knee|pain|conds|limits|photo).{20}/)||[""])[0]);
  var only=packUpdate(["weight"],false);t.eq([only.sess,only.food,only.t,only.prog,only.goal,only.body.length],[undefined,undefined,undefined,undefined,"",2],"what is switched off is not in it");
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
  t.eq(flags({sess:ss([1,3,5]),food:fd(900,98)})[0],"low","eating very little comes first");

  /* ---- what may be done about it (5.26) ---- */
  var up=function(o){return cleanUpdate(Object.assign({k:"up",v:1,day:today(),see:["train","food","weight"],may:true,week:3,sess:[],food:[],t:{kcal:1800,p:100},body:[]},o));},ways=function(k,u){return fixesOf(k,u,weekOf(u)).map(function(x){return x.k;});};
  var fast=up({t:{kcal:1700,p:150},body:Array.from({length:9},function(_,i){return [back((8-i)*4),90-i*.8];})}),r1=fixesOf("fast",fast,weekOf(fast))[0];
  t.ok(weekOf(fast).flags[0].k==="fast"&&r1.k==="kcal"&&r1.c.now>1700&&r1.c.now<=2200&&r1.c.now%50===0,"losing too fast: more calories, by at most 500: "+(r1.c||{}).now);
  t.eq(ways("low",up({food:fd(900,98)})),["say"],"eating very little: asked first, no figure changed");
  t.eq(ways("over",up({steps:6000,food:fd(2300,98)})),["say","steps"],"over: words, or more steps; never less food by itself");
  t.eq(ways("protein",Object.assign(up({food:fd(1790,60)}),{may:false})),["say"],"to look at only: words and nothing else");
  var pw=up({food:fd(1790,60)});t.eq(fixesOf("protein",pw,weekOf(pw)).map(function(x){return [x.k,x.c&&x.c.now];}),[["p",80],["say",undefined]],"protein: halfway to what is eaten");
  t.ok(["none","gap","missed","nolog","low","over","under","protein","fast","noweigh","ok"].every(function(k){return fixesOf(k,pw,weekOf(pw)).every(function(x){return x.n&&x.n[0]&&/[\u0600-\u06ff]/.test(x.n[1]);});}),"each way has its words in both languages");
  var tw=packUpdate(["train"],true);tw.since=back(20);var st=stripOf(cleanUpdate(JSON.parse(JSON.stringify(tw))));t.eq([st.length,st[4].st,st[6].st!=="m",st[6].d],[7,"t",true,today()],"seven days, today last and never a missed day before it is over");
  tw.since=today();t.eq(stripOf(cleanUpdate(JSON.parse(JSON.stringify(tw)))).some(function(x){return x.st==="m";}),false,"a program begun today has missed nothing");
  tw.since=back(20);tw.sess=[1,3,5].map(function(n){return {d:back(n),n:"A",m:40,e:[]};});t.eq(stripOf(cleanUpdate(JSON.parse(JSON.stringify(tw)))).filter(function(x){return x.st==="m";}).length,0,"three of three done, on whichever days: none is said to be missed");
  t.eq(cleanUpdate(Object.assign({},tw,{ans:{at:5,f:["kcal",{},"p"]}})).ans,{at:[5],f:["kcal","p"],l:[]},"what was answered, read as text only");
  t.ok(flags({sess:ss([12]),food:fd(1800,40)}).join()==="gap,protein","no workout for twelve days, and little protein");
  t.eq(flags({sess:ss([1,3,5]),food:fd(1800,100,1)}),["nolog"],"one day of food is not a week");
  t.eq(flags({sess:ss([1,3,5]),food:fd(1800,100),body:[[back(35),80],[back(28),80],[back(3),75],[back(0),75]]}),["fast"],"weight going too fast");

  t.eq(flags({sess:ss([1,3,5]),food:fd(1800,100),body:[[back(14),80],[back(7),77],[back(0),74]]}),["fast"],"six kilos in two weeks, with nothing older to go by");
  t.eq(flags({sess:ss([2,4,7]),food:fd(1800,100)}),[],"sent before today's workout: today is not a miss");
  t.eq(flags({sess:ss([1]),since:back(3),food:fd(1800,100)}),[],"a program begun three days ago has missed nothing");
  t.eq(weekOf(cleanUpdate({k:"up",v:1,day:today(),see:["weight"],body:[]})).sees,0,"nothing seen is not all well");

  /* ---- taken only if it is safe for them ---- */
  var J=function(f,now,was){return judge({f:f,now:now,was:was});};
  me({});t.eq([J("kcal",Math.ceil(leastKcal()/10)*10+100).ok,J("kcal",900).why,J("p",400).why],[true,"least","protein"],"an adult: a fair change, not one under the least, nor a mountain of protein");
  me({conds:["pregnancy_late"],preg:{ok:1},goal:"maintain"});t.eq([J("kcal",1500).why,J("goal","lose").why,J("goal","gain").ok],["hold","hold",true],"pregnant: no cut, by number or by goal");
  me({age:16,goal:"maintain",weight:55});t.eq([J("kcal",1300).why,J("goal","recomp").ok===J("goal","lose").ok],["hold",true],"sixteen: the same");
  me({age:50,conds:["diabetes"],medi:{sugar:"1",ok:"0"},goal:"maintain"});t.eq(J("goal","lose").why,"hold","sugar-lowering medicine: not before the doctor's yes");
  me({conds:["pregnancy_late"],preg:{ok:1},goal:"maintain"});t.eq([J("p",20).why,J("water",500).why,J("steps",30000).why],["little","waterlow","steps"],"pregnant: enough protein and water, and no leap in steps");
  me({age:16,goal:"maintain",weight:60});t.eq([J("p",180).why,J("p",25).why],["protein","little"],"sixteen: protein by age, both ways");
  me({conds:["kidney_disease"]},{water:2000});t.eq([J("water",6000).why,J("p",20).why],["kidneywater","little"],"kidney disease: water is their doctor's to say");
  /* Weighed together, with the goal that comes with them. */
  me({age:68,sex:"m",weight:95,height:175,goal:"lose"});var kl=Math.ceil(leastKcal()/10)*10,both=cleanChanges(packChanges([{f:"kcal",was:0,now:kl},{f:"goal",was:"lose",now:"maintain"}],"","A")).ch;
  t.eq([weigh(both,{1:true}).list[0].j.ok,weigh(both,{}).list[0].j.ok],[true,tdee()-kl<11],"calories fair for losing are not for holding: judged with the goal beside them");
  me({goal:"lose"});var w=weigh(cleanChanges(packChanges([{f:"goal",was:"lose",now:"gain"}],"","A")).ch,{});t.ok(w.food.kcal>S.goals.kcal&&w.food.p>0,"a goal alone brings its own food, and says it");
  me({conds:["kidney_disease"]});t.eq([J("p",130).why,J("p",55).ok],["kidney",true],"kidney disease: not more protein");
  me({conds:["kidney_disease"],medi:{protein:50}});t.eq([J("p",60).why,J("p",50).ok],["kidney",true],"nor past what their doctor said");
  me({});S.prefs.avoid=["nuts"];
  var ml=function(n){return cleanChanges(packChanges([{f:"meals",was:"",now:{k:"bunyan-plan",v:1,meals:[{id:"Lunch",plan:[{n:n,kcal:200,p:5,c:5,f:18,grams:30}]}]}}],"","A")).ch[0];};
  /* Carbs and fat against the day (security review, 29 Dec: 900 g was taken without a word). */
  {const g0=Object.assign({},S.goals);Object.assign(S.goals,{kcal:2000,p:150,c:215,f:60});
    t.eq([J("c",900).why,J("f",300).why,J("f",26).why,J("c",200).ok,J("f",65).ok],["carbs","fat","fatlow",true,true],"carbs and fat no day holds are refused");
    t.eq(judge({f:"c",now:330},"",[{f:"kcal",now:2600},{f:"c",now:330}]).ok,true,"judged with the calories that come with them");Object.assign(S.goals,g0);}
  t.eq([judge(ml("Almonds")).why,judge(ml("Boiled rice")).ok],["avoid",false],"a meal with what they leave out is refused; so is one of a food not known");
  var meal=function(its){return cleanChanges(packChanges([{f:"meals",was:"",now:{k:"bunyan-plan",v:1,meals:[{id:"Lunch",plan:its}]}}],"","A")).ch[0];},big=function(n,fid){return {n:n,fid:fid,kcal:2400,p:60,c:250,f:90,grams:900};};
  t.eq([judge(meal([big("Peanut Butter","rice_egyptian")])).why,judge(meal([big("Peanut Butter","constructor")])).why,judge(meal([big("Snickers")])).why],["avoid","avoid","unknown"],"a name that is not its number's, or one nobody knows: not on trust");
  S.prefs.avoid=[];t.eq([judge(meal([big("Snickers")])).ok,judge(meal([{n:"Soup",kcal:300,p:10,c:30,f:5,grams:300}])).why],[true,"mealslow"],"nothing left out: their choice; a day of 300 kcal is not a plan");
  me({},{steps:6000});t.eq([J("steps",7000,5000).moved,J("steps",6000,5000).same],[true,true],"changed by them since, or theirs already: said");

  /* ---- what is not a message of ours ---- */
  /* A change and a suggestion (5.30). */
  var one=[{f:"kcal",was:2000,now:2100}];t.eq([!!cleanChanges(packChanges(one,"","A",true)).do,!!cleanChanges(packChanges(one,"","A")).do],[true,false],"a change says it is one; a suggestion does not");
  var A={at:10,goal:"lose",t:{kcal:2000,p:150,water:2500},steps:6000},B={at:20,goal:"lose",t:{kcal:2200,p:151,water:2500},steps:8000};
  t.eq([ownChanges(A,B,{}).map(function(x){return x.f;}),ownChanges(A,B,{kcal:15}).map(function(x){return x.f;}),ownChanges(A,B,{kcal:5}).map(function(x){return x.f;}),ownChanges(A,A,{})],[["kcal","steps"],["steps"],["kcal","steps"],[]],"what they changed themselves: not the coach's own change, nor a rounding");
  var od=cleanUpdate({k:"up",v:1,day:today(),see:["weight"],sore:["knee",{},7],ache:[1,["x"]],say:"x"});t.eq([cleanNow(null),!!od,(od.sore||[]).every(function(x){return typeof x==="string";})],[null,true,true],"sore spots and words are read as text, and rubbish does not stop it");
  t.eq([cleanUpdate(null),cleanUpdate({k:"up",v:2}),cleanChanges({k:"up"})],[null,null,null],"not one of ours");
  var bad=cleanChanges({k:"ch",v:1,ch:[{f:"kcal",now:1e9},{f:"__proto__",now:1},{f:"goal",now:"<img>"},{f:"goal",now:"constructor"},{f:"goal",now:["lose"]},{f:"toString",now:1},{f:"p",now:"120"},{f:"p",now:300},null,{f:"program",now:{k:"x"}}],note:"x".repeat(9999)});
  t.eq([bad.ch.map(function(x){return x.f+x.now;}),bad.note.length],[["p120"],400],"only what is known, in range, once each");
  setS(keep);setProfiles(pf);}

export {run};
