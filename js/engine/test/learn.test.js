/* What it learns (engine/learn.js): only what is really a habit, it changes a decision, and "not true"
   ends it. Habits are planted in made-up logs, and life without them is made up too. */
import {heard, learned, trait, unlearn} from "../learn.js";
import {generatePlan, helpersFor, weekdaysOf} from "../plan.js";
import {S, saveDB, setS} from "../../state.js";
import {DEF, normalize} from "../../schema.js";
import {addDays} from "../schedule.js";
import {today} from "../../util.js";
var seed=5;function rnd(){seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;}
function nz(s){return (rnd()+rnd()+rnd()-1.5)/1.5*s;}
function wd(d){return new Date(d+"T00:00:00Z").getUTCDay()||7;}
/* o: days [weekdays], keep: how often they really train on them, short: what a bad night costs, big: a weekday
   and its extra kcal, thin: breakfast protein, swap. */
function life(o){
  var db=normalize(JSON.parse(JSON.stringify(DEF)));db.onboarded=true;db.programs=[];db.sessions=[];db.days={};setS(db);var T=today();
  Object.assign(db.profile,{sex:"m",age:30,height:180,weight:80,goal:"gain",goals2:[],level:"some",days:(o.days||[1,3,5]).length,mins:60,wd:[],limits:[],health:[],conds:[],focus:[],faults:[]});db.goals=Object.assign(db.goals,{kcal:2600,p:150,c:300,f:80});
  for(var n=83;n>=0;n--){var d=addDays(T,-n),z=rnd()<.4?5.2+rnd()*.6:7.2+rnd(),r=db.days[d]={sleep:Math.round(z*10)/10,meals:{}},k=2500+nz(350)+(o.big&&wd(d)===o.big[0]?o.big[1]:0),bp=o.thin?8+nz(3):30+nz(6);
    if(rnd()<.85)r.meals={Breakfast:{items:[{n:"a",kcal:k*.25,p:bp,c:50,f:15}]},Lunch:{items:[{n:"b",kcal:k*.4,p:o.thin?45:60,c:80,f:20}]},Dinner:{items:[{n:"c",kcal:k*.35,p:o.thin?45:60,c:80,f:20}]}};
    var go=o.random?rnd()<.45:(o.days||[1,3,5]).indexOf(wd(d))>=0?rnd()<.9:rnd()<.04;
    if(go&&n)db.sessions.push({id:"s"+n,date:d,dayName:"x",entries:[["Barbell Bench Press - Medium Grip",60],["Barbell Squat",90],["Bent Over Barbell Row",55]].map(function(x){var f=(1+.0015*(83-n))*(z<6?1-(o.short||0):1)*(1+nz(.012)),e={name:x[0],sets:[1,2,3].map(function(){return {w:Math.round(x[1]*f*4)/4,r:8};})};
      if(o.swap&&x[0]===o.swap[0]&&n<60){e.name=o.swap[1];e.swapFor=o.swap[0];}return e;})});}
  saveDB&&0;return db;}
export function run(t){
  var ids=function(){return learned().map(function(x){return x.id;});},N=20,i,hit={d:0,s:0,b:0,m:0},wrong=[];
  for(i=0;i<N;i++){life({days:[2,4,6],short:.06,big:[5,800],thin:1});var a=ids();if(a.indexOf("days")>=0&&trait("days").days.join()==="2,4,6")hit.d++;if(a.indexOf("sleepfx")>=0&&trait("sleepfx").pct>=3)hit.s++;if(a.indexOf("bigday")>=0&&trait("bigday").days.join()==="5")hit.b++;if(a.indexOf("thinmeal")>=0&&trait("thinmeal").meal==="Breakfast")hit.m++;}
  t.ok(hit.d>=16&&hit.s>=14&&hit.b>=16&&hit.m>=18,"planted habits are found: "+JSON.stringify(hit)+" of "+N);
  for(i=0;i<40;i++){life({random:1});ids().forEach(function(x){var z=trait(x);if(x!=="sleepfx"||z.pct>0)wrong.push(x);});}
  t.ok(wrong.length<=2,"a life with no habit in it: "+wrong.length+" of 40 seen where there is none ("+wrong.join(", ")+")");
  for(i=0;i<6;i++){life({days:[2,4,6]});if(trait("days"))break;}t.eq(weekdaysOf(S.profile),[2,4,6],"a new plan goes on the days they really train");
  S.profile.wd=[1,3,5];t.eq(weekdaysOf(S.profile),[1,3,5],"the days they fixed come first");S.profile.wd=[];
  S.profile.days=4;t.eq(weekdaysOf(S.profile).length,4,"another number of days: spread as before");S.profile.days=3;
  unlearn("days");t.ok(ids().indexOf("days")<0&&weekdaysOf(S.profile).join()!=="2,4,6","not true: gone, and the plan stops going by it");
  life({swap:["Barbell Squat","Leg Press"]});var h=helpersFor(S.profile);t.eq([h.favs.indexOf("Leg Press")>=0,h.skip.indexOf("Barbell Squat")>=0],[true,true],"the lift they always choose is the one a new week starts from");
  var pl=generatePlan(undefined,S.profile,null).days.reduce(function(x,d){return x.concat(d.ex.map(function(e){return e.name;}));},[]);t.ok(pl.indexOf("Barbell Squat")<0,"and the one they never do is not in it");
  life({});for(i=0;i<3;i++)heard("cardio-none","train",false);t.ok(ids().indexOf("advice:cardio")>=0,"advice put off three times is known");heard("cardio-up","train",true);t.ok(ids().indexOf("advice:cardio")<0,"taken once: it is not a habit");
  life({});learned().forEach(function(x){t.ok(x.say&&x.seen&&x.use,"says what, where from and what for: "+x.id);});
}
