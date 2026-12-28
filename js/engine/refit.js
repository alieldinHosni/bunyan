/* Bunyan — a meal went over: the rest of the day, a little smaller (5.00)
   Owner, 28 Dec: "If I exceeded the expected macros and calories in a meal should the coach notice this and suggest change in
   the remaining meals for the day?" What is still planned today is made to fit what is left, by amounts alone, for today alone.

   Gently, on purpose: a day made up for by going hungry is how a hard day becomes a bad week. So
     nothing is said under 120 kcal, or 7 % of the goal, over;
     bread, rice, oil and sweets give first, down to half; protein foods only when the day has protein to spare, by a quarter
     at most; vegetables never;
     all of it takes at most a third of what was still planned, and what is over beyond that is let go;
     nobody who is not to eat less is asked to (js/data/goals.js whyNoCut), nor once nothing planned is left.
   The limits are ours; the book has none for a single day. Pure: what was eaten and what is left in, a proposal out. */
import {itemOf, roleOf} from "./mealplan.js";

var LEAST=120,PART=.07,MOST=.35;
/* The nearest amount somebody would serve: halves of a piece where it is counted by the piece, tens of grams else. */
function served(f,it,g){
  var u=(f.s||[]).filter(function(x){return x[1]>0&&!/^\d|^(cup|tbsp|tsp)/.test(x[0]);})[0],by=u&&/×/.test(it.label||"")?u[1]/2:it.grams<40?1:it.grams<100?5:10;
  return Math.max(by,Math.round(g/by)*by);}
/* o: {eaten:{kcal,p}, goal:{kcal,p}, meals:[{id, items}] what is planned and not eaten, food:function(item), hold: not to eat less}
   → null, or {over, cut, short: what stays over, meals:[{id, items:[[was, now]]}]} */
function refit(o){
  var g=+o.goal.kcal||0,ate=+o.eaten.kcal||0,all=[],left=0,lp=0;
  if(!g||!ate||o.hold)return null;
  (o.meals||[]).forEach(function(m){m.items.forEach(function(it){left+=+it.kcal||0;lp+=+it.p||0;all.push({id:m.id,it:it,f:o.food(it)});});});
  var over=Math.round(ate+left-g);
  if(!left||over<Math.max(LEAST,g*PART))return null;
  var spare=(+o.eaten.p||0)+lp-(+o.goal.p||0),want=Math.min(over,left*MOST),got=0,out={};
  all.forEach(function(x){x.r=x.f&&x.it.grams>0&&!(x.f.cat==="Vegetables"&&x.f.kcal<60)?roleOf(x.f)||"C":"";});
  [["C",.5],["F",.5],["P",spare>15?.75:1]].forEach(function(w){
    var l=all.filter(function(x){return x.r===w[0];}),room=l.reduce(function(a,x){return a+x.it.kcal*(1-w[1]);},0);
    if(room<=0||want-got<20)return;
    var part=Math.min(1,(want-got)/room);
    l.forEach(function(x){
      var gr=served(x.f,x.it,x.it.grams*(1-part*(1-w[1])));if(gr>=x.it.grams||gr<x.it.grams*(w[1]-.05))return;
      if(w[0]==="P"){spare-=x.it.p-x.it.p*gr/x.it.grams;if(spare<0)return;}
      var now=Object.assign(itemOf({f:x.f,g:gr}),x.it.note?{note:x.it.note}:{});got+=x.it.kcal-now.kcal;
      (out[x.id]=out[x.id]||[]).push([x.it,now]);});});
  if(got<60)return null;
  return {over:over,cut:Math.round(got/10)*10,short:Math.max(0,over-Math.round(got)),meals:Object.keys(out).map(function(id){return {id:id,items:out[id]};})};}
export {refit};
