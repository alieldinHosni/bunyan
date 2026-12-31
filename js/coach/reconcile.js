/* Bunyan — coach: a bad day, reconciled against the week
   Why it works as it does: docs/ENGINE-NOTES.md */
import {BASIS, LANDMARKS} from "./landmarks.js";
import {dayNo, num} from "./util.js";

var DAY_SHIFT=0.15, STEP=10;
var ISO=/^\d{4}-\d{2}-\d{2}/;

function byDay(a,b){return dayNo(a.date)-dayNo(b.date);}

/* Spread `units` over the days' capacities (in units) as evenly as they allow.
   The caller has checked the capacities add up to at least `units`. */
function spread(units,caps){
  var give=caps.map(function(){return 0;}),left=units;
  var order=caps.map(function(c,i){return i;}).sort(function(a,b){return caps[a]-caps[b]||a-b;});
  order.forEach(function(i,k){
    var g=Math.min(caps[i],Math.floor(left/(order.length-k)));give[i]=g;left-=g;});
  for(var guard=0;left>0&&guard<units+caps.length;guard++)
    for(var i=0;i<caps.length&&left>0;i++)if(give[i]<caps[i]){give[i]++;left--;}
  return give;}

function withShift(d,shift){
  var T=d.target,p=num(T.p),c=num(T.c),f=num(T.f),cK=c*4,fK=f*9,nonP=cK+fK;
  var dc=nonP>0?shift*cK/nonP/4:shift/4,df=nonP>0?shift*fK/nonP/9:0;
  return {date:d.date,kcal:Math.round(num(T.kcal)+shift),p:p,c:Math.max(0,Math.round(c+dc)),
    f:Math.max(0,Math.round(f+df)),shift:shift};}

function reconcileNutrition(input){
  input=input||{};
  var out={kind:"none",gap:0,unlogged:[],days:[],why:""};
  var bmr=num(input.bmr),from=String(input.from||"");
  if(!(bmr>0)){out.why="bmr";return out;}
  if(!ISO.test(from)){out.why="from";return out;}
  var week=(Array.isArray(input.days)?input.days:[]).filter(function(d){
    return d&&ISO.test(String(d.date||""))&&d.target&&num(d.target.kcal)>0;}).slice().sort(byDay);
  if(!week.length){out.why="targets";return out;}
  var start=dayNo(from),gap=0;
  var open=week.filter(function(d){return dayNo(d.date)>=start;});
  week.forEach(function(d){
    if(dayNo(d.date)>=start)return;
    if(!d.eaten||!(num(d.eaten.kcal)>0)){out.unlogged.push(d.date);return;}
    gap+=num(d.target.kcal)-num(d.eaten.kcal);});
  out.gap=Math.round(gap);
  var units=Math.round(Math.abs(gap)/STEP),up=gap>0;
  if(!units){out.kind="on_track";out.days=open.map(function(d){return withShift(d,0);});return out;}
  if(!open.length){out.kind="week_fine";out.why="no_days_left";return out;}
  var caps=open.map(function(d){
    var T=num(d.target.kcal),most=Math.floor(T*DAY_SHIFT);
    var room=up?most:T<=bmr?0:Math.min(most,T-bmr,num(d.target.c)*4+num(d.target.f)*9);
    return Math.floor(Math.max(0,room)/STEP);});
  if(caps.reduce(function(a,b){return a+b;},0)<units){out.kind="week_fine";out.why="limits";return out;}
  var give=spread(units,caps);
  out.kind="adjust";
  out.days=open.map(function(d,i){return withShift(d,(up?1:-1)*give[i]*STEP);});
  return out;}

function loads(s,m){return num(s&&s.sets&&s.sets[m])>=1;}

function reconcileTraining(input){
  input=input||{};
  var out={kind:"none",add:[],muscles:[],missed:0,moved:0,gone:0,basis:BASIS};
  var missed=input.missed,from=String(input.from||"");
  if(!missed||!ISO.test(String(missed.date||""))||!ISO.test(from))return out;
  var sessions=(Array.isArray(input.sessions)?input.sessions:[]).filter(function(s){
    return s&&ISO.test(String(s.date||""))&&s.sets&&typeof s.sets==="object";}).slice().sort(byDay);
  var need={};
  Object.keys(missed.sets||{}).forEach(function(m){var n=Math.floor(num(missed.sets[m]));if(n>0)need[m]=n;});
  var names=Object.keys(need).sort();
  if(!names.length){out.kind="nothing_missed";return out;}
  var start=dayNo(from),add=[];
  names.forEach(function(m){
    var L=LANDMARKS[m],n=need[m];
    var week=sessions.reduce(function(a,s){return a+num(s.sets[m]);},0);
    var room=L?Math.max(0,Math.floor(L.mrv-week)):n;
    var later=sessions.filter(function(s){return dayNo(s.date)>=start&&loads(s,m);});
    var fit=later.filter(function(s){
      return !sessions.some(function(o){return o!==s&&loads(o,m)&&Math.abs(dayNo(o.date)-dayNo(s.date))<=1;});});
    var moved=Math.min(n,room,fit.length),why="";
    if(moved<n)why=L&&room<=fit.length?"mrv":!later.length?"no_session":!fit.length?"rest_days":"per_session";
    fit.slice(0,moved).forEach(function(s){add.push({date:s.date,muscle:m,sets:1});});
    out.muscles.push({muscle:m,missed:n,moved:moved,gone:n-moved,ceiling:L?"mrv":"none",why:why});
    out.missed+=n;out.moved+=moved;});
  out.gone=out.missed-out.moved;
  out.kind=!out.moved?"week_fine":out.gone?"partial":"adjust";
  out.add=add.sort(function(a,b){return byDay(a,b)||(a.muscle<b.muscle?-1:1);});
  return out;}

export {DAY_SHIFT, reconcileNutrition, reconcileTraining};
