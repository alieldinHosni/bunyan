/* Bunyan — coach: the road to the goal weight (3.81)
   Owner, 22 Dec: the coach has to be "on top of everything … making sure the user can reach
   their goals as planned", and flexible when anything changes. The goal weight had a bar and a
   straight line; this says when, on the plan and at the pace the scale shows, how far apart
   the two are, and what each change open to the person would do to the date.

   Energy in less energy out, over 7,700 kcal a kilogram (js/coach/energy.js), with one thing
   a straight line leaves out: a lighter body uses less. Resting energy falls by 10 kcal a
   kilogram (Mifflin–St Jeor's own weight term), times the activity factor, so:
   - on the plan, the target moves with the weight (the app works it out again as the weight
     changes), so the gap stays what it is now, until the target would go under resting
     energy, the app's floor, where it stops;
   - at the pace now, what is eaten stays what it is, so the gap closes as the weight comes
     down, and the loss slows: it may level off before the goal, and then the road says where.
   The pace is the trend's (four weeks of weigh-ins), and its scatter gives the date a span:
   the pace one standard error slower and faster. Dates are estimates, said by the month.

   road(o) → {kind, …}
     o: {today, w (kg now), goalW, gap (kcal a day, the target less maintenance), perKg (kcal a
         day maintenance changes by per kg), maint, floor, slope, se (kg a week, or null),
         eta0 (the date the plan first gave), eaten {avg, n}, target, minW}
     kind: nogoal {w12}  no goal weight: where the plan's gap leads in twelve weeks
           low           a goal weight under the healthy range for the height: no date
           reached
           against       the goal weight is one way, the food target the other
           road          {plan:{days, level}, now:{days, early, late, level, away}|null, slip, behind,
                          levers:[{id, by, days}], why}
   Pure: plain data in, a plain answer out. */
import {KCAL_PER_KG} from "./energy.js";
import {dayNo, num} from "./util.js";

var MAX=730,STEPS=[100,200],NEAR=0.25,EAT_WITHIN=0.1,MIN_FOOD=5,FAST=0.01;

/* Days to change by d kg when the gap is g now and closes by k a kilogram; null: never. */
function daysAt(g,d,k){
  if(!d)return 0;
  if(!g||(g>0)!==(d>0))return null;
  var x=1-k*Math.abs(d)/Math.abs(g);
  if(!(k>0))return KCAL_PER_KG*Math.abs(d)/Math.abs(g);
  return x<=0?null:-KCAL_PER_KG/k*Math.log(x);}
/* Where the weight levels off on that intake. */
function levelAt(w,g,k){return k>0?w+g/k:null;}

/* The plan's own road, a day at a time: the same gap, never under the floor. Both the floor
   and maintenance fall with the weight. → [{day, w}] a week apart, and the day it arrives. */
function walk(o,goalW,days){
  var w=num(o.w),path=[{day:0,w:w}],at=null,down=goalW!=null?goalW<w:o.gap<0;
  for(var d=1;d<=days;d++){
    var m=o.maint+(w-o.w)*o.perKg,fl=o.floor?o.floor+(w-o.w)*10:0,eat=Math.max(fl,m+o.gap);
    if(o.minFloor)eat=Math.max(eat,o.minFloor);
    w+=(eat-m)/KCAL_PER_KG;
    if(d%7===0)path.push({day:d,w:w});
    if(goalW!=null&&(down?w<=goalW:w>=goalW)){at=d;path.push({day:d,w:goalW});break;}}
  return {days:at,path:path,end:w};}

function road(o){
  var w=num(o.w),g=num(o.goalW),gap=num(o.gap);
  if(!(w>0))return {kind:"setup"};
  if(!(g>0)){
    if(Math.abs(gap)<100)return {kind:"nogoal",w12:null};
    return {kind:"nogoal",w12:walk(o,null,84).end};}
  if(o.minW&&g<o.minW&&g<w)return {kind:"low",minW:o.minW};
  var d=g-w;
  if(Math.abs(d)<=NEAR||(num(o.w0)&&(num(o.w0)>g?w<=g:w>=g)))return {kind:"reached"};
  var going=o.slope!=null&&Math.abs(o.slope)>=0.05;
  if(Math.abs(d)>=1&&(gap>0)!==(d>0)&&Math.abs(gap)>=50||Math.abs(d)>=1&&Math.abs(gap)<50)return {kind:"against",down:d<0};
  var out={kind:"road",down:d<0,plan:walk(o,g,MAX),now:null,slip:null,behind:false,ahead:false,levers:[],why:""};
  if(o.slope==null)return out;
  var k=num(o.perKg),g0=o.slope/7*KCAL_PER_KG,s=(num(o.se)||0)/7*KCAL_PER_KG,dir=d<0?-1:1,
      cap=function(x){return x!=null&&x<=MAX?x:null;};
  var n=out.now={days:going?cap(daysAt(g0,d,k)):null,early:cap(daysAt(g0+dir*s,d,k)),late:cap(daysAt(g0-dir*s,d,k)),
    away:going&&(o.slope>0)!==(d>0),flat:!going,level:null,g0:g0};
  if(n.days==null&&!n.away&&!n.flat){var lv=levelAt(w,g0,k);if(lv!=null&&(d<0?lv>g:lv<g)&&Math.abs(lv-g)>=0.5)n.level=lv;}
  /* Against the date the plan first gave: behind only when even the best of the span is, so
     noise in the scale never says so. */
  if(o.eta0){var t0=dayNo(o.eta0)-dayNo(o.today),slack=Math.max(14,0.15*(num(o.total)||0));
    out.slip=n.days!=null?Math.round(n.days-t0):null;
    out.behind=(n.early==null||n.early>t0+7)&&(n.days==null||n.days>t0+slack);
    out.ahead=n.days!=null&&n.late!=null&&n.late<t0-7&&n.days<t0-slack;}
  if(!out.behind)return out;
  /* ---- what would change it -------------------------------------------------------- */
  /* Eating well off the target explains it: the target is not what is wrong (the check-in's
     rule, js/coach/checkin.js). Too few days logged to know: that first. */
  var e=o.eaten||{},off=num(e.avg)-num(o.target);
  if(num(e.n)<MIN_FOOD){out.why="log";out.levers.push({id:"log",by:0,days:null});return out;}
  if(off*dir<0&&Math.abs(off)>num(o.target)*EAT_WITHIN){
    out.why="eat";out.levers.push({id:"eat",by:Math.round(-off),days:cap(daysAt(g0-off,d,k))});return out;}
  out.why="target";
  STEPS.forEach(function(st){
    var by=dir*st,to=num(o.target)+by;
    if(dir<0&&o.floor&&to<Math.max(o.floor,num(o.minFloor),num(o.least)))return;
    /* No faster than a hundredth of the body a week: past that, muscle goes too. */
    if(dir<0&&Math.abs(g0+by)*7/KCAL_PER_KG>w*FAST)return;
    var x=cap(daysAt(g0+by,d,k));
    if(x==null&&n.days==null){if(st!==STEPS[STEPS.length-1])return;}
    if(x!=null||n.days==null)out.levers.push({id:"k"+by,by:by,to:to,days:x});});
  /* No step left that is safe: the date moves, not the food. */
  if(!out.levers.length){out.why="floor";out.levers.push({id:"date",by:0,days:n.days});}
  return out;}

export {daysAt, MAX, road, walk};
