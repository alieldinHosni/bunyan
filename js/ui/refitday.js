/* Bunyan — today's meals still to come, made to fit after one went over (5.00; the arithmetic: engine/refit.js).
   Food's page says it on a card under the day, the coach's chat when told of it. Today alone, with Undo; the
   meal's own page has the way back to the plan. */
import {noCut} from "../data/goals.js";
import {eatenToday, who} from "../engine/formulas.js";
import {leftFor, mealName, mealSlots, ownPlanFor, planFor} from "../engine/meals.js";
import {foodById} from "../engine/nutrition.js";
import {refit} from "../engine/refit.js";
import {t} from "../i18n/dict.js";
import {dayRec, S, saveDB} from "../state.js";
import {esc, fmtN, today} from "../util.js";
import {glyph} from "./glyphs.js";

function refitToday(){
  var d=today();
  return refit({eaten:eatenToday(d),goal:S.goals||{},hold:noCut(who()),food:function(it){return foodById(it.fid);},
    meals:mealSlots().map(function(s){return {id:s.id,items:leftFor(s.id,d)};})});}
function mealsOf(r){var l=r.meals.map(function(m){return mealName(m.id);}),ar=S.prefs.lang==="ar";
  return l.length<2?l[0]:l.slice(0,-1).join(ar?"، ":", ")+(ar?" و":" and ")+l[l.length-1];}
/* What the button says: what it does, and by how much. */
function refitLabel(r){return t(r.meals.length>1?"Trim the rest by {n} kcal":"Trim {m} by {n} kcal").replace("{m}",mealsOf(r)).replace("{n}",fmtN(r.cut));}
/* The card: how far over, what the button does, and the way to have it gone for the day. */
function refitCard(){
  var r=refitToday();if(!r)return "";
  return '<section class="fbody fneed ffuel glass" data-k="refit"><div class="ffuel-l"><span class="fneed-i ffuel-i" aria-hidden="true">'+glyph("bowl")+'</span>'
   +'<div class="fneed-t"><h2 class="ffuel-h">'+numsIn(t("On course for {n} kcal over").replace("{n}",fmtN(r.over)))+'</h2>'
   +'<p class="ffuel-p">'+numsIn(t("Smaller portions can take back {n} of it, today only.").replace("{m}",mealsOf(r)).replace("{n}",fmtN(r.cut)))+'</p></div>'
   +'<button class="ffuel-x" data-refithide="1" aria-label="'+esc(t("Hide for today"))+'"><span aria-hidden="true">\u00d7</span></button></div>'
   +'<button class="btn g" data-refit="1">'+esc(t("Trim the rest"))+'</button></section>';}
function numsIn(x){return esc(x).replace(/&#?\w+;|[0-9][0-9.,]*/g,function(m){return m.charAt(0)==="&"?m:'<span class="num">'+m+'</span>';});}
/* Done, or null; the way back is returned. */
function doRefit(){
  var r=refitToday(),d=today(),day=dayRec(d);if(!r)return null;
  var was=JSON.stringify(day.plan||{});
  r.meals.forEach(function(m){var at=m.items.map(function(x){return planFor(m.id,d).indexOf(x[0]);}),own=ownPlanFor(m.id,d,day).items;
    m.items.forEach(function(x,i){if(at[i]>=0)own[at[i]]=x[1];});});
  saveDB();return {r:r,names:mealsOf(r),undo:function(){dayRec(d).plan=JSON.parse(was);saveDB();}};}
export {refitCard, doRefit, mealsOf, refitLabel, refitToday};
