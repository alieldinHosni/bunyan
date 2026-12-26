/* Does it find the true cause? (engine/reason.js; owner, 26 Dec: "train it how to take the right and
   accurate decision".) People made up with one real problem each: it leaves its traces in their log as it
   would, the rest is ordinary life with noise, and part of what they could have logged they did not.
   Judged on two things: when it concludes, is it right; and how often it finds what is there. */
import {bestAsk, conclude, LIFTS, reasons, SCALE, tell, weigh, whyLifts, whyScale} from "../reason.js";
import {S, setS} from "../../state.js";
import {DEF, normalize} from "../../schema.js";
import {buildPlan} from "../plan.js";
import {split} from "../../state.js";
import {macroTargets, tdee} from "../formulas.js";
import {addDays} from "../schedule.js";
import {today} from "../../util.js";
import {isActivity} from "../../data/activities.js";

var seed=3;function rnd(){seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;}
function nz(s){return (rnd()+rnd()+rnd()-1.5)/1.5*s;}
/* cause: what is really wrong. has: which logs they keep {sleep, food, rpe}. */
function person(cause,has,o){
  o=o||{};var db=normalize(JSON.parse(JSON.stringify(DEF)));db.onboarded=true;db.programs=[];db.sessions=[];db.body=[];db.days={};setS(db);
  var f=rnd()<.5;Object.assign(db.profile,{sex:f?"f":"m",age:22+Math.floor(rnd()*30),height:f?165:179,weight:f?64:80,goal:o.goal||["gain","strength"][Math.floor(rnd()*2)],goals2:[],level:"some",days:3+Math.floor(rnd()*2),mins:60,activity:1.5,
    limits:[],focus:[],health:[],conds:[],faults:[],wd:[],sleep:7.5,stress:cause==="stress"?"high":"normal",cardio:null});
  db.goals=Object.assign(db.goals,macroTargets());db.body=[{date:addDays(today(),-70),weight:db.profile.weight}];buildPlan();
  var sp=split(),D=sp.days.filter(function(d){return d.ex.some(function(e){return !isActivity(e.name);});}),T=today(),td=tdee(),per=D.length,w0=db.profile.weight,i=0;
  if(cause==="few")D.forEach(function(d){d.ex.forEach(function(e){e.sets=1;});});
  db.progSince={id:db.activeProgram,date:addDays(T,-70)};
  var skip=cause==="missed"?.5:.06,rate=cause==="underfed"?-.006:.0008;
  for(var n=70;n>=1;n--){var day=addDays(T,-n),wk=(70-n)/7,late=n<=30,r=db.days[day]={meals:{}};
    if(has.sleep&&n<=30)r.sleep=Math.round((late&&cause==="sleep"?5.5:7.5)*10+nz(9))/10;
    if(has.food&&n<=30&&rnd()<.92){var k=(cause==="underfed"&&late?td-620:db.goals.kcal)+nz(180),p=(cause==="protein"&&late?.5:1)*db.goals.p+nz(12);r.meals.Lunch={items:[{n:"x",kcal:k,p:p,c:200,f:60}]};}
    if(n%3===0)db.body.push({date:day,weight:Math.round((w0*(1+rate*(late?(30-n)/7:0))+nz(.5))*10)/10});
    if(cause==="fatigue"&&n<=9)r.sore=7;
    if((70-n)%7<per*2&&(70-n)%2===0&&i<999&&rnd()>=(late?skip:.05)){var d=D[i++%per];
      db.sessions.push({id:"s"+n,date:day,dayId:d.id,dayName:d.name,activeMs:36e5,entries:d.ex.filter(function(e){return !isActivity(e.name);}).map(function(e,x){
        var stuck=cause!=="none"&&(cause!=="local"||x===0&&d===D[0]),g=stuck&&late?40/7:wk,base=20+x*6+(x?0:40);
        var rpe=cause==="easy"&&late?6:cause==="fatigue"&&late?8+Math.min(1.8,(30-n)/14):8;
        return {name:e.name,muscle:e.muscle,sets:Array.from({length:cause==="few"?1:3},function(){return Object.assign({w:Math.round(base*(1+.012*g)*2)/2,r:8},has.rpe?{rpe:Math.max(5,Math.min(10,Math.round((rpe+nz(.5))*2)/2))}:{});})};})});}}
  return db;}

export function run(t){
  /* The arithmetic, by itself. */
  var P={a:0,b:0,other:1},A={id:"1",src:"x",w:{a:2.6}},B={id:"2",src:"y",w:{a:1.4}};
  t.eq(conclude(weigh([A],P)),null,"one fact is never a conclusion, however strong");
  t.eq((conclude(weigh([A,B],P))||{}).id,"a","two, from two places, are");
  t.eq(conclude(weigh([A,{id:"3",src:"x",w:{a:1.4}}],P)),null,"two from the same place are one");
  t.eq(conclude(weigh([A,B,{id:"4",src:"z",w:{b:4}}],P)),null,"two causes as likely: neither");
  t.eq((conclude(weigh([A,{id:"5",src:"z",w:{b:-2}},{id:"6",src:"q",w:{c:-2}}],{a:0,b:0,c:0,other:.6}))||{}).out,["b","c"],"or one strong fact, with the others checked and ruled out");
  t.eq((bestAsk([A],P,[{id:"dull",ans:[{id:"y",w:{b:.1}},{id:"n",w:{b:-.1}}]},{id:"sharp",ans:[{id:"y",w:{a:3}},{id:"n",w:{a:-3}}]}])||{}).id,"sharp","the question that settles most is the one asked");
  /* People with a known cause. */
  var KIND=["sleep","underfed","missed","easy","fatigue","protein","few","local"],hit={},wrong=[],said=0,right=0,all=0,quiet=0,N=30;
  KIND.forEach(function(c){hit[c]=0;for(var i=0;i<N;i++){
    var has={sleep:c==="sleep"||rnd()<.5,food:/underfed|protein/.test(c)||rnd()<.6,rpe:/easy|fatigue/.test(c)||rnd()<.7};
    person(c,has);all++;var r=whyLifts();if(!r||!r.top){quiet++;continue;}
    said++;if(r.top.id===c||r.also&&r.also.id===c&&r.top.p<.82){right++;hit[c]++;}else wrong.push(c+"→"+r.top.id);}});
  t.ok(right/said>=.93,"when it concludes it is right: "+right+" of "+said+" ("+all+" people), wrong: "+wrong.slice(0,12).join(", "));
  t.ok(right/all>=.6,"and it finds most of what is there: "+JSON.stringify(hit)+" of "+N);
  /* Nothing wrong: nothing said. */
  var noise=0;for(var j=0;j<60;j++){person("none",{sleep:rnd()<.6,food:rnd()<.7,rpe:rnd()<.8});var x=whyLifts();if(x&&x.top)noise++;}
  t.ok(noise<=1,"lifts going up: nothing to explain ("+noise+" of 60)");
  /* "That's not it" is listened to. */
  seed=5;person("sleep",{sleep:1,food:1,rpe:1});var a=whyLifts();
  if(a&&a.top){tell("no:"+a.top.id);var b=whyLifts();t.ok(!b.top||b.top.id!==a.top.id,"told it is not that, it stops saying so");}else t.ok(false,"the sleep case concludes");
  /* It hurts: nothing is reasoned over it. */
  seed=5;person("sleep",{sleep:1,food:1,rpe:1});S.sessions[S.sessions.length-1].entries.forEach(function(e){e.pain=1;});var z=whyLifts();t.eq([!!z.top,!!z.ask],[false,false],"pain is never argued with");
  /* Someone with a health answer is never told to do more. */
  var more=0;["few","easy"].forEach(function(c){for(var i=0;i<12;i++){person(c,{sleep:1,food:1,rpe:1});S.profile.health=["heart"];var r=whyLifts();if(r&&r.top&&/^(few|easy)$/.test(r.top.id))more++;}});
  t.eq(more,0,"a health answer: never told to do more");
  /* ---- the scale ---- */
  var SC=["unlogged","over","recomp","water"],sh={},sr=0,ss=0,sa=0,sw=[];
  SC.forEach(function(c){sh[c]=0;for(var i=0;i<N;i++){sa++;var db=person("none",{sleep:0,food:0,rpe:1},{goal:"lose"}),T=today(),td=tdee(),tg=db.goals.kcal,w=db.profile.weight;
    db.body=[];db.days={};if(c==="water")db.sessions=db.sessions.filter(function(s){return s.date>=addDays(T,-16);});
    for(var n=28;n>=1;n--){var d=addDays(T,-n);if(c==="water"&&n>18)continue;
      if(n%2===0)db.body.push({date:d,weight:Math.round((w+nz(.5))*10)/10});
      var logs=c==="unlogged"?.55:.96;if(rnd()<logs)db.days[d]={meals:{Lunch:{items:[{n:"x",kcal:(c==="over"?tg*1.22:tg)+nz(120),p:120,c:200,f:60}]}}};}
    if(c==="recomp"||rnd()<.3){db.body[0].waist=90;db.body[db.body.length-1].waist=c==="recomp"?87.5:90;}
    var r=whyScale();if(!r||!r.top)continue;ss++;if(r.top.id===c){sr++;sh[c]++;}else sw.push(c+"→"+r.top.id);}});
  t.ok(ss&&sr/ss>=.9,"the scale: right "+sr+" of the "+ss+" times it concludes ("+sa+" people), wrong: "+sw.slice(0,10).join(", "));
  t.ok(sr/sa>=.5,"the scale: finds most: "+JSON.stringify(sh)+" of "+N);
  person("none",{sleep:0,food:1,rpe:1},{goal:"lose"});S.profile.sex="f";S.profile.conds=["pregnancy_late"];t.eq(whyScale(),null,"never a word on the scale in pregnancy");
}
