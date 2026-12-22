/* The road to the goal weight (js/coach/forecast.js, 3.81): checked against the arithmetic it
   stands on, and over every pace, goal and appetite, for what it must never say. */
import {daysAt, road, walk} from "../forecast.js";

var B={today:"2026-12-22",w:86,w0:86,goalW:78,maint:2500,gap:-500,perKg:14,floor:1700,minFloor:1500,target:2000,slope:null,se:0.1,eaten:{n:10,avg:2000},eta0:"2027-04-24",total:123};
function o(x){return Object.assign({},B,x);}
export function run(t){
  var r=road(o({}));
  t.ok(r.kind==="road"&&Math.abs(r.plan.days-8*7700/500)<=1,"8 kg at 500 a day: "+r.plan.days+" days, 7,700 kcal each");
  t.ok(daysAt(-500,-8,0)===123.2,"no change in maintenance: a straight line");
  t.ok(daysAt(-500,-8,14)>123.2&&daysAt(-500,-8,14)<150,"on the same food a lighter body loses slower");
  t.ok(daysAt(-100,-8,14)===null,"100 a day under runs out before 8 kg");
  t.ok(daysAt(300,-8,14)===null&&daysAt(0,-8,14)===null,"gaining or level never gets there");
  t.ok(road(o({slope:-0.45,se:0.05})).behind===false,"at the plan's pace: not behind");
  r=road(o({slope:-0.2,se:0.05}));
  t.ok(r.behind&&r.why==="target"&&r.levers.length===2&&r.levers[1].days<r.levers[0].days,"half the pace, eating on target: two steps, the bigger one sooner");
  t.ok(r.levers.every(function(l){return l.days!=null&&(r.now.days==null||l.days<r.now.days);}),"each brings the date closer");
  t.ok(road(o({slope:-0.2,se:0.3})).behind===false,"the scale too noisy to say: it does not say behind");
  r=road(o({slope:-0.1,se:0.03,eaten:{n:10,avg:2400}}));
  t.ok(r.why==="eat"&&r.levers.length===1&&r.levers[0].by===0||r.levers[0].id==="eat","eating 400 over: the target is not touched");
  r=road(o({slope:-0.1,se:0.03,eaten:{n:2,avg:2000}}));t.ok(r.why==="log","two days logged: log first");
  r=road(o({slope:-0.1,se:0.02,target:1750,eaten:{n:10,avg:1750}}));t.ok(r.levers.every(function(l){return !l.to||l.to>=1700;})&&r.why==="floor"&&r.levers[0].id==="date","no step goes under resting energy: the date moves instead");
  t.ok(road(o({goalW:52,minW:53.5})).kind==="low","under the healthy range: no road");
  t.ok(road(o({goalW:92})).kind==="against"&&road(o({goalW:92,gap:350})).kind==="road","a goal the food does not lead to");
  t.ok(road(o({w:77.9})).kind==="reached"&&road(o({w:78.2})).kind==="reached","there");
  t.ok(road(o({goalW:0})).w12<86-3,"no goal weight: where twelve weeks lead");
  t.ok(walk(o({floor:2300}),78,730).days>200,"held at the floor, the plan takes longer");
  var bad=[],n=0;
  [55,70,86,120].forEach(function(w){[-15,-6,-1,1,6].forEach(function(d){[-700,-500,-200,0,200,350].forEach(function(gap){[-1.2,-0.6,-0.2,0,0.1,0.4,null].forEach(function(sl){[0.02,0.2].forEach(function(se){[[0,0],[9,0],[9,400],[9,-500]].forEach(function(e){
    var x=o({w:w,w0:w,goalW:w+d,gap:gap,maint:2400,target:2400+gap,floor:1500,slope:sl,se:se,eaten:{n:e[0],avg:2400+gap+e[1]},eta0:"2027-03-01",total:69}),q=road(x);n++;
    var s=JSON.stringify(q);
    if(/NaN|Infinity|undefined/.test(s)||s.indexOf("null,null,null,null,null")>=0)bad.push("nan "+w+" "+d+" "+gap+" "+sl);
    if(q.kind!=="road")return;
    if(q.behind&&!q.levers.length&&q.why!=="target")bad.push("nothing to do");
    q.levers.forEach(function(l){
      if(l.by&&(l.by<0)!==(d<0)&&l.id!=="eat")bad.push("wrong way "+l.id);
      if(l.to&&l.to<1500)bad.push("under the floor");
      if(l.id!=="date"&&l.days!=null&&q.now.days!=null&&l.days>=q.now.days)bad.push("no closer "+[w,d,gap,sl,se,e,l.id].join());});
  });});});});});});
  t.ok(!bad.length,n+" roads: no broken figure, no step the wrong way, none that is not sooner, none under the floor"+(bad.length?": "+bad.slice(0,3).join("; "):""));}
