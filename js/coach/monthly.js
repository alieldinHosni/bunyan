/* Bunyan — coach: the month, reviewed
   Why it works as it does: docs/ENGINE-NOTES.md */
import {e1rmTrend} from "./strength.js";
import {dayNo, infoOf, num, r1} from "./util.js";

var KCAL_PER_KG=7700,ADHERE=0.6,MIN_WEIGH=4,MIN_FOOD=10,REASSESS_DAYS=84,MIN_DONE=6;
var CAL_GOALS={lose:1,recomp:1,gain:1};

function iso(n){return new Date(n*864e5).toISOString().slice(0,10);}
function monthSpan(m){
  var y=+m.slice(0,4),mo=+m.slice(5,7),a=dayNo(m+"-01"),b=dayNo(new Date(Date.UTC(y,mo,1)).toISOString().slice(0,10))-1;
  return [a,b];}
function avg(xs){return xs.length?xs.reduce(function(a,b){return a+b;},0)/xs.length:null;}

function monthly(o){
  var I=infoOf(o.info),sp=monthSpan(o.month),a=sp[0],b=sp[1],days=b-a+1;
  var inM=function(d){var n=dayNo(d);return n>=a&&n<=b;};
  var done=(o.sessions||[]).filter(function(s){return s&&s.date&&inM(s.date)&&(s.entries||[]).some(function(e){return !I.activity(e.name);});}).length;
  var planned=Math.round(num(o.perWeek)*days/7);
  var w=(o.body||[]).filter(function(x){return x&&x.date&&num(x.weight)>0&&inM(x.date);});
  var first=w.filter(function(x){return dayNo(x.date)<a+7;}).map(function(x){return num(x.weight);}),
      last=w.filter(function(x){return dayNo(x.date)>b-7;}).map(function(x){return num(x.weight);});
  var foodDays=0;
  for(var d=a;d<=b;d++){var r=(o.days||{})[iso(d)];
    if(r&&Object.keys(r.meals||{}).some(function(m){return ((r.meals[m]||{}).items||[]).length;}))foodDays++;}
  if(done<2&&w.length<2&&foodDays<5)return null;
  var out={month:o.month,done:done,planned:planned,weighIns:w.length,weight:null,foodDays:foodDays,lifts:null,best:null,changes:[]};
  if(first.length&&last.length)out.weight={change:r1(avg(last)-avg(first)),
    expected:o.gap!=null?r1(num(o.gap)*days/KCAL_PER_KG):null};
  /* The main lifts across the month: its last day, five weeks back. */
  var up=0,flat=0,down=0,best=null;
  (o.mains||[]).forEach(function(n){
    var tr=e1rmTrend(o.sessions,n,o.info,{today:iso(b),weeks:5});
    if(tr.direction==="insufficient")return;
    if(tr.direction==="rising")up++;else if(tr.direction==="falling")down++;else flat++;
    var ws=tr.weeks,g=ws.length>=2?ws[ws.length-1].best-ws[0].best:0;
    if(g>0&&(!best||g>best.by))best={name:n,from:ws[0].best,to:ws[ws.length-1].best,by:r1(g)};});
  if(up+flat+down)out.lifts={up:up,flat:flat,down:down};
  out.best=best;

  /* ---- what to change ---------------------------------------------------------------- */
  if(planned>=8&&done<planned*ADHERE&&done>0){
    var n=Math.max(2,Math.round(done*7/days));
    if(n<num(o.perWeek))out.changes.push({kind:"days",to:n,done:done,planned:planned});}
  var goals=o.goals||[];
  /* Not on a cut: lifts that hold there are what was asked for. */
  if(!(o.gap!=null&&num(o.gap)<=-150)&&out.lifts&&!up&&flat+down>=2&&done>=MIN_DONE&&goals.length<3){
    var add=goals.indexOf("strength")<0?"strength":goals.indexOf("gain")<0?"gain":null;
    if(add)out.changes.push({kind:"emphasis",add:add,flat:flat,down:down});}
  if(out.weighIns<MIN_WEIGH)out.changes.push({kind:"weigh",n:out.weighIns});
  if(CAL_GOALS[goals[0]]&&foodDays<MIN_FOOD)out.changes.push({kind:"food",n:foodDays});
  if(o.assessedAt&&dayNo(o.today)-dayNo(o.assessedAt)>=REASSESS_DAYS)
    out.changes.push({kind:"reassess",weeks:Math.round((dayNo(o.today)-dayNo(o.assessedAt))/7)});
  return out;}

export {monthly, REASSESS_DAYS};
