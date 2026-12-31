/* The check-up of 31 December (owner: "do a full check up … coach algorithm for training and food works well"): each fault the
   three checkers found in training, held here as it was reproduced. */
import {recommendIn, incrementOf, prevPerfIn} from "../lifts.js";
import {blockDay, blockNow} from "../blocks.js";
import {avoids, generatePlan} from "../plan.js";
import {missedNow} from "../missed.js";
import {leastLeft, smallOnPurpose} from "../conditions.js";
import {addDays, isoWeekday, weekStartOf} from "../schedule.js";
import {fatigueTrend} from "../../coach/fatigue.js";
import {DEF, migrateDB, normalize} from "../../schema.js";
import {S, setS, makeProgram} from "../../state.js";
import {today} from "../../util.js";

var SQ="Barbell Squat",BP="Barbell Bench Press - Medium Grip";
function person(p){var d=normalize(JSON.parse(JSON.stringify(DEF)));d.onboarded=true;Object.assign(d.profile,{sex:"m",age:35,height:175,weight:80,goal:"gain",level:"some",days:4,mins:60,activity:1.4,assessedAt:today()},p||{});setS(d);return d;}
function sess(ago,name,sets,x){return Object.assign({id:"s"+ago,date:addDays(today(),-ago),entries:[Object.assign({name:name,sets:sets},x&&x.pain?{pain:true}:{})]},x&&x.s||{});}
function next(ss,name,lo,hi,c){return recommendIn({sessions:ss,body:[]},{name:name,planned:{lo:lo,hi:hi},sets:[]},Object.assign({today:today(),increment:function(n,t){return incrementOf(n,t,{});}},c||{}));}
var set=function(w,r,e){return {w:w,r:r,rpe:e||8};},three=function(w,r,e){return [set(w,r,e),set(w,r,e),set(w,r,e)];};

function run(t){
  var keep=S;
  /* 1. The block's week never asks for more effort than a condition allows. */
  var left=function(p,week){person(p);S.block={start:addDays(weekStartOf(today()),-7*(week-1))};var b=blockNow(),e=blockDay([{name:SQ,sets:3,lo:8,hi:12,rest:90,rir:3}])[0];return Math.min(b.rir,e.rir);};
  t.eq([1,2,3].map(function(w){return left({age:55,health:["heart"]},w);}),[4,4,4],"a heart question not cleared: four left in every week of the block");
  t.eq([1,2,3].map(function(w){return left({age:66,level:"new"},w);}),[3,3,3],"new to it from 60: three left");
  t.eq(left({},3)<3,true,"nothing to hold back: the block's own");
  person({health:["heart"]});t.eq([leastLeft(S.profile),smallOnPurpose(S.profile)],[4,true],"and it is not told to add sets, days or minutes");
  /* 2. Pain, or two weeks away: never more, a new rep range included. */
  t.eq([next([sess(4,BP,three(60,12),{pain:true})],BP,1,5).w<=60,next([sess(16,BP,three(60,12))],BP,1,5).w<=60,next([sess(4,BP,three(60,12))],BP,1,5).w>60],[true,true,true],"pain or two weeks away: no more than last time, whatever the new range would give");
  /* 3. A lighter week is not what the next weight is taken from, nor cut twice. */
  var light={s:{light:true}},L=[sess(2,SQ,three(45,12,6),light),sess(6,SQ,three(50,12))];
  t.eq([prevPerfIn({sessions:L},SQ).sets[0].w,next(L,SQ,8,12,{deload:true}).w,next([sess(9,SQ,three(45,12,6),{s:{block:{n:1,week:4,light:true}}}),sess(13,SQ,three(50,12))],SQ,8,12).w>=50],[50,45,true],"the lighter week is a tenth under the week before it, once; then it carries on from there");
  t.eq([next([sess(9,SQ,three(45,12,6),light),sess(16,SQ,three(50,12,8))],SQ,8,12).hold],[undefined],"and trained lighter is not two weeks away");
  t.eq(next([sess(4,SQ,three(50,17,8))],SQ,1,5).w>55,true,"past 12 reps the estimate is read as 12, not as nothing");
  /* 4. A rep more each time, as the plan asks, is not tiredness. */
  var F=function(l){return fatigueTrend(l.map(function(x,i){return {date:addDays(today(),-20+i*5),entries:[{name:SQ,sets:three(x[0],x[1],x[2])}]};}),SQ,{},{today:today()}).status;};
  t.eq([F([[50,15,7],[50,16,8],[50,16,8]]),F([[50,15,7],[50,15,8],[50,15,9]])],["steady","rising"],"harder for more reps is the plan working; harder for the same is not");
  /* 5. What a limit keeps away, by every name it has. */
  t.eq([["Dumbbell Step Ups","knee"],["Barbell Step Ups","knee"],["Kettlebell Sumo High Pull","shoulder"],["Kettlebell Windmill","strain"],["Advanced Kettlebell Windmill","strain"],["Double Kettlebell Windmill","strain"],["Natural Glute Ham Raise","strain"],["Floor Glute-Ham Raise","bones"],["Natural Glute Ham Raise","bones"]].filter(function(x){return !avoids(x[0],[x[1]]);}),[],"kept away");
  t.eq(avoids("Step Mill",["shoulder"]),false,"and no more than it should be");
  /* 6 and 7. The plan: from 65 nothing jumps, whatever the goal; a plank is held for seconds. */
  var plan=function(p,gear){person(p);S.gear=gear||[];return generatePlan(null,S.profile,S.gear);},all=function(pl){return [].concat.apply([],(pl.plan||pl).days.map(function(d){return d.ex;}));};
  var J=[];["athletic","endurance","power"].forEach(function(g){[70,80].forEach(function(a){[[],["Bodyweight"]].forEach(function(k){all(plan({age:a,goal:g,level:"some",days:3},k)).forEach(function(e){if(/\b(jumps?|hops?|plyo|HIIT)\b/i.test(e.name))J.push(a+" "+g+" "+e.name);});});});});
  t.eq(all(plan({age:70,goal:"athletic",days:3})).length>8,true,"a plan was built");
  t.eq(J,[],"from 65 nothing jumps and nothing is an interval");
  var H=[],planks=0;["gain","lose","strength"].forEach(function(g){["new","some"].forEach(function(l){all(plan({goal:g,level:l,days:3},["Bodyweight"])).forEach(function(e){if(/Plank/.test(e.name))planks++;if(/^(Plank|Kneeling Side Plank|Bear Plank|Reverse Plank)$/.test(e.name)&&(e.hi<20||!e.timed))H.push(e.name+" "+e.lo+"–"+e.hi);});});});
  t.eq([H,planks>0],[[],true],"no plank for 8 to 12 seconds");
  /* 9. Body weight keeps its open reps in the heavy phases. */
  person({goal:"strength"});S.block={start:addDays(weekStartOf(today()),-7*13)};
  t.eq([1,2,3,4,5].every(function(k){S.block={start:addDays(weekStartOf(today()),-7*(4*k+1))};var e=blockDay([{name:"Pushups",sets:3,lo:8,hi:15,rest:75,rir:2}])[0];return e.hi>5&&e.rest<=120;}),true,"push-ups are never 1 to 5 with three minutes' rest");
  /* 10 and 11. A weight there is; and help from a machine goes down as you get stronger. */
  t.eq([next([sess(4,SQ,three(47.5,12))],SQ,8,12).w,next([sess(4,"Dumbbell Bench Press",three(14,12))],"Dumbbell Bench Press",8,12).w,next([sess(4,"Alternating Kettlebell Press",three(12,12))],"Alternating Kettlebell Press",8,12).w].map(function(w){return w*4%1===0&&(w*2)%1===0;}),[true,true,true],"every step is a weight the equipment has");
  var A="Assisted Pull-Up Machine";
  t.eq([next([sess(4,A,three(30,12))],A,8,12).w<30,next([sess(4,A,three(30,8))],A,8,12).w,next([sess(4,A,three(30,12))],A,8,12,{deload:true}).w>30],[true,30,true],"less help after a good day, more in a lighter week");
  /* 8. Done on another day is done; a day taken off is not a free one. */
  person({});S.prefs.wkstart=isoWeekday(addDays(today(),-3));
  var wd=function(n){return [isoWeekday(addDays(today(),n))];},ex=[{name:SQ,sets:3,lo:8,hi:12,rest:90}],p=makeProgram({id:"m",name:"M",days:[{id:"a",name:"A",ex:ex,wd:wd(-2)},{id:"b",name:"B",ex:[{name:BP,sets:3,lo:8,hi:12,rest:90}],wd:wd(3)}]});
  p.schedule="week";p.days.forEach(function(d,i){d.wd=[wd(-2),wd(3)][i];});S.programs=[p];S.activeProgram=p.id;S.progSince={id:p.id,date:addDays(today(),-30)};
  var a=p.days[0].id,m0=missedNow();S.sessions=[{id:"x",date:addDays(today(),-1),dayId:a,dayName:"A",entries:[{name:SQ,sets:three(50,10)}]}];var m1=missedNow();
  S.sessions=[];S.daySwap={};S.daySwap[addDays(today(),1)]="rest";var m2=missedNow();
  t.eq([m0&&m0.missed.name,m1,m2&&m2.to===addDays(today(),1)],["A",null,false],"missed; then trained a day later, not missed; and never moved onto a day taken off");
  /* A damaged backup opens without what is broken in it; a plank saved for 8 to 12 is 20 to 40 seconds. */
  var bad=normalize({v:3,profile:{},programs:[null,{id:"q",name:"Q",schedule:"week",days:[null,{id:"d",name:"D",wd:[1],ex:[null,{name:"Plank",sets:3,lo:8,hi:12},{name:SQ,sets:3,lo:8,hi:12}]}]}],activeProgram:"q",
    sessions:[{id:"1",date:"2026-01-01",entries:[null,{name:SQ,sets:[null,{w:1,r:1}]},{name:BP}]}],active:{entries:[null,{name:SQ,sets:[null]}]}});migrateDB(bad,{uid:function(){return "u";},template:function(){return null;}});
  t.eq([bad.sessions[0].entries.map(function(e){return e.sets.length;}),bad.active.entries.length],[[1,0],1],"holes in a backup are left out");
  t.eq([bad.programs.length,bad.programs[0].days.length,bad.programs[0].days[0].ex.map(function(e){return [e.name,e.lo,e.hi,!!e.timed];})],[1,1,[["Plank",20,40,true],[SQ,8,12,false]]],"and its program");
  setS(keep);}

export {run};
