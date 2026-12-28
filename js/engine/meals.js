/* Bunyan — the day's meals
   Which meals a day is made of, what they are called, and what is planned for each.

   They were fixed: Breakfast, Lunch, Dinner and Snack, with the clock choosing which
   one an add went to and a "Now" label on it. A day is the user's own now. It starts as
   those four; it can be numbered instead (Meal 1, Meal 2 …, which suits a coach's plan
   and a day that starts late), and any meal can be renamed, added, removed or moved.

   S.mealSlots is the list, [{id, name?, plan?, todo?}], absent until the user changes
   something. A day's log is still keyed by the meal's id, so the four named meals keep
   the keys they always had and nothing already logged moves:
     · one of the four ids with no name of its own reads as that meal, translated;
     · any other id with no name reads as its place in the day, "Meal 3";
     · a name, once given, is the name.
   plan holds the foods planned for that meal, in the log's own item shape, so logging
   the plan is a copy. todo holds the lines of an imported plan that matched no food,
   kept so they can be found one by one rather than lost. */
import {t} from "../i18n/dict.js";
import {S} from "../state.js";
import {uid} from "../util.js";
import {isoWeekday} from "./schedule.js";

var NAMED=["Breakfast","Lunch","Dinner","Snack"];

function mealSlots(){
  var s=S.mealSlots;
  return s&&s.length?s:NAMED.map(function(id){return {id:id};});}
/* The list made real, for an edit to land in. */
function ownSlots(){
  if(!S.mealSlots||!S.mealSlots.length)S.mealSlots=NAMED.map(function(id){return {id:id};});
  return S.mealSlots;}
function slotOf(id){return mealSlots().filter(function(x){return x.id===id;})[0]||null;}
/* The same meal, from the list made real: what an edit holds on to. */
function ownSlot(id){return ownSlots().filter(function(x){return x.id===id;})[0]||null;}
function isNamedId(id){return NAMED.indexOf(id)>=0;}
function numberedName(n){return t("Meal {n}").replace("{n}",n);}
function mealName(id){
  var sl=mealSlots(),i=-1;
  for(var k=0;k<sl.length;k++)if(sl[k].id===id){i=k;break;}
  if(i>=0&&sl[i].name)return sl[i].name;
  if(isNamedId(id))return t(id==="Snack"?"Snacks":id);
  if(i>=0)return numberedName(i+1);
  /* A meal that was logged under a list since changed: its id is all there is. */
  return /^m_/.test(id)?t("Meal"):id;}
/* Whether the day is numbered: every meal is unnamed and none is one of the four. */
function mealStyle(){
  var sl=mealSlots();
  return sl.every(function(s){return !s.name&&!isNamedId(s.id);})?"numbered"
    :sl.every(function(s){return isNamedId(s.id);})?"named":"own";}

function itemsOf(r,id){return (r&&r.meals&&r.meals[id]&&r.meals[id].items)||[];}
/* The meals a date shows: the day's list, then anything logged that day under a meal
   no longer in it — logged food is never hidden by a change to the list. */
function dayMeals(d){
  var ids=mealSlots().map(function(s){return s.id;}),r=S.days[d];
  if(r&&r.meals)Object.keys(r.meals).forEach(function(k){
    if(ids.indexOf(k)<0&&itemsOf(r,k).length)ids.push(k);});
  return ids;}
/* Where an add goes when nothing on screen says which: the meal after the last one
   with anything in it. Not the clock — a late start makes the first meal of the day a
   lunchtime one. A day with nothing yet starts at the first meal; once the last meal
   has food in it, that is where more goes. */
function nextMeal(d){
  var ids=mealSlots().map(function(s){return s.id;}),r=S.days[d],last=-1;
  ids.forEach(function(id,i){if(itemsOf(r,id).length)last=i;});
  return ids[Math.min(last+1,ids.length-1)];}

/* ---- a plan for each day of the week (4.87, owner 28 Dec: "different options for different days") ----
   A slot has its foods (plan), and may have them for each weekday (week: {1..7: foods}, 1 Monday). All of a
   day's meals are read through here with a date, a weekday's number, or nothing for the one plan. */
function wdOf(k){return typeof k==="number"?k:/^\d{4}-\d\d-\d\d$/.test(k||"")?isoWeekday(k):0;}
function isWeek(){return mealSlots().some(function(s){return !!s.week;});}
function planOf(id,k){var s=slotOf(id),w=wdOf(k);return s&&(w&&s.week&&s.week[w]||s.plan)||[];}
/* The same made real, for a change to land in: that weekday's where the week has days of its own. */
function ownPlanOf(id,k){
  var s=ownSlot(id),w=wdOf(k);if(!s)return [];
  if(!w||!isWeek())return s.plan=s.plan||[];
  s.week=s.week||{};return s.week[w]=s.week[w]||JSON.parse(JSON.stringify(s.plan||[]));}
/* Every list of foods a slot holds: what is checked for something they leave out. */
function plansOf(s){return s.week?[1,2,3,4,5,6,7].map(function(w){return s.week[w]||s.plan||[];}):[s.plan||[]];}
/* One weekday's meals for every day: a meal (id), or all of them. */
function sameDaily(w,id){
  ownSlots().forEach(function(s){if(id&&s.id!==id)return;
    var p=JSON.parse(JSON.stringify(planOf(s.id,w)));s.plan=p;
    if(!id)delete s.week;else if(s.week)s.week={};});
  if(!ownSlots().some(function(s){return s.week&&Object.keys(s.week).length;}))ownSlots().forEach(function(s){delete s.week;});}
/* ---- today is not every day (4.78, owner 27 Dec: "what if I am not feeling like eating it now") ----
   A planned food changed, swapped or skipped is changed for that date alone: S.days[date].plan holds
   the meal's foods as they are that day, {mealId:{of, items}}, and the plan itself stays. "of" is the
   plan it was copied from: change that, and the copy no longer stands. */
function sigOf(pl){
  var s=(pl||[]).map(function(x){return [x.fid||x.n,x.grams,x.kcal].join();}).join("|"),h=7;
  for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;
  return (pl||[]).length+":"+h;}
function dayCopy(id,d){var r=S.days[d],c=r&&r.plan&&r.plan[id];return c&&Array.isArray(c.items)&&c.of===sigOf(planOf(id,d))?c:null;}
/* What is planned for a meal on a date. */
function planFor(id,d){var c=dayCopy(id,d);return c?c.items:planOf(id,d);}
/* Whether that date's meal is not the plan's. */
function planChanged(id,d){var c=dayCopy(id,d);return !!c&&sigOf(c.items)!==c.of;}
/* The day's copy made real, for a change to land in. r: the day's record (state.js dayRec). */
function ownPlanFor(id,d,r){
  var c=dayCopy(id,d);if(c)return c;
  r.plan=r.plan||{};return r.plan[id]={of:sigOf(planOf(id,d)),items:JSON.parse(JSON.stringify(planOf(id,d)))};}
/* The plan about to be changed: a day from today on that has its own meal in this one's place
   keeps it. Called before the change; what it returns, after. */
function daysKept(id,from){
  var l=Object.keys(S.days||{}).filter(function(d){return d>=from&&planChanged(id,d);}).map(function(d){return [d,dayCopy(id,d)];});
  return function(){l.forEach(function(x){x[1].of=sigOf(planOf(id,x[0]));});};}
/* The day's meals, each with what is planned for it on that date: what the coach reads. */
function slotsOn(d){return mealSlots().map(function(s){return s.week||dayCopy(s.id,d)?Object.assign({},s,{plan:planFor(s.id,d)}):s;});}
/* ---- ticked one by one (4.80, owner 27 Dec: "if I logged food by mistake and need to un-log it, there is
   no flexibility") ---- For each planned food, where it is among what was eaten, or -1. A logged food
   belongs to the plan when it was logged from it (pl, or src "plan" before 4.80) and is the same food,
   whatever its amount is now. */
function eatenAt(plan,items){
  var used={};
  return (plan||[]).map(function(p){for(var j=0;j<(items||[]).length;j++){var x=items[j];if(!used[j]&&(x.pl||x.src==="plan")&&(p.fid?x.fid===p.fid:x.n===p.n)){used[j]=1;return j;}}return -1;});}
/* What is planned for that date's meal and not eaten yet. A meal where something else was eaten, half the
   plan's energy or more, has been eaten; a coffee has not taken breakfast's place. */
function leftFor(id,d){
  var it=itemsOf(S.days[d],id),pl=planFor(id,d);if(!it.length)return pl;
  var at=eatenAt(pl,it),k=function(l){return l.reduce(function(a,x){return a+(+x.kcal||0);},0);};
  if(at.every(function(j){return j<0;})&&k(it)>=k(pl)/2)return [];
  return pl.filter(function(_,i){return at[i]<0;});}
/* The day's meals with what is left of each plan: what the coach says is next. */
function leftOn(d){return mealSlots().map(function(s){return Object.assign({},s,{plan:leftFor(s.id,d)});});}
function hasPlan(){return mealSlots().some(function(s){return plansOf(s).some(function(p){return p.length;});});}

/* Switching between the four named meals and a numbered day. Plans follow their meal by
   place, so the third meal's plan is still the third meal's; the count is kept. */
function setStyle(style){
  var old=mealSlots(),n=Math.max(old.length,style==="named"?4:3);
  var ids=style==="named"?NAMED.slice():null;
  var out=[];
  for(var i=0;i<(style==="named"?4:n);i++){
    var was=old[i]||{};
    out.push({id:ids?ids[i]:(isNamedId(was.id)||!was.id?"m_"+uid():was.id),
      plan:was.plan,week:was.week,todo:was.todo});}
  /* Named meals beyond the four keep going as numbered ones, plan and all. */
  if(style==="named")for(var j=4;j<old.length;j++)
    out.push({id:isNamedId(old[j].id)?"m_"+uid():old[j].id,name:old[j].name,plan:old[j].plan,week:old[j].week,todo:old[j].todo});
  out.forEach(function(s){if(!s.plan)delete s.plan;if(!s.week)delete s.week;if(!s.todo)delete s.todo;if(!s.name)delete s.name;});
  S.mealSlots=out;}
function newSlot(name){
  var s={id:"m_"+uid()};name=String(name||"").trim();if(name)s.name=name;
  ownSlots().push(s);return s;}

/* What a meal read from an imported plan is called: the name it was given on the
   review screen, one of the four named meals, or its number. */
function importName(m,i){
  /* Renamed on the review screen. */
  if(m.custom)return m.custom;
  if(m.named)return t(m.named==="Snack"?"Snacks":m.named);
  if(m.n)return t("Meal {n}").replace("{n}",m.n);
  if(!m.name)return t("Meal {n}").replace("{n}",i+1);
  return m.name;}

export {isWeek, ownPlanOf, plansOf, sameDaily, wdOf, dayCopy, daysKept, sigOf, eatenAt, leftFor, leftOn, ownPlanFor, planChanged, planFor, slotsOn, importName, dayMeals, hasPlan, isNamedId, mealName, mealSlots, mealStyle, NAMED, newSlot, nextMeal, numberedName, ownSlot, ownSlots, planOf, setStyle, slotOf};
