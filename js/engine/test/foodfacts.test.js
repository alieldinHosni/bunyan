/* The food list's figures and the sums made with them (5.00; owner, 28 Dec: "make sure all the calories and macros in the app
   is accurate cause this might affect reaching the goal"). What can be held without a table: that a food's calories are what
   its protein, carbs and fat come to, that nothing holds more than itself, and that every measure adds up. */
import {FOODDB, figuresOn, foodName, gramsFor, nutritionFor, refigure, sumNutrition} from "../nutrition.js";
import {PICKS} from "../needs.js";
import {DEF, normalize} from "../../schema.js";
import {S, setS} from "../../state.js";
function run(t){
  var off=[],more=[],bad=[],n=0;
  FOODDB.forEach(function(f){
    /* Fibre gives about 2 kcal a gram, and some tables count it inside the carbs, some beside. Vinegar's is its acid; USDA counts cocoa at 1.3 to 3.6 a gram, as little of it is absorbed, and ketchup's sugars at 3.6. */
    var hi=4*f.p+4*f.c+9*f.f,lo=hi-4*(f.fib||0);
    if(!/^(vinegar|cocoa_powder|ketchup)$/.test(f.id)&&(f.kcal>hi+Math.max(12,.1*f.kcal)||f.kcal<lo-Math.max(12,.1*f.kcal)))off.push(f.id+" "+f.kcal+" of "+Math.round(hi));
    if(f.p+f.c+f.f>101||f.kcal>902||Math.min(f.kcal,f.p,f.c,f.f,f.fib||0)<0)more.push(f.id);
    (f.s||[]).forEach(function(s){[.5,1,2,3].forEach(function(q){n++;var g=gramsFor(f,q,s[0]).g,x=nutritionFor(f,g);
      if(Math.abs(g-q*s[1])>.6||Math.abs(x.kcal-f.kcal*g/100)>.51||Math.abs(x.p-f.p*g/100)>.051)bad.push(f.id+" "+q+" "+s[0]+": "+g+" g");});});});
  t.eq(off,[],"a food's calories are what is in it: "+FOODDB.length+" foods");t.eq(more,[],"nothing holds more than itself");t.eq(bad.slice(0,6),[],"every measure, by what it weighs: "+n+" amounts");
  var by=function(id){return FOODDB.filter(function(f){return f.id===id;})[0];};
  t.eq([gramsFor(by("pancake"),2,"pancake").g,gramsFor(by("egg_white_ck"),2,"white").g,gramsFor(by("butter"),1,"tbsp").g],[100,66,14],"two pancakes are two, not two lots of three; a spoon of butter is 14 g");
  var items=FOODDB.slice(0,60).map(function(f,i){return nutritionFor(f,35+i*7);}),exact=FOODDB.slice(0,60).reduce(function(a,f,i){return a+f.kcal*(35+i*7)/100;},0);
  t.ok(Math.abs(sumNutrition(items).kcal-exact)<8,"sixty foods in a day: "+sumNutrition(items).kcal+" of "+exact.toFixed(1));
  /* A label from outside (5.04): missing is missing, never 0; and it has to add up. */
  var L=function(k,p,c,f,fi){return figuresOn({"energy-kcal_100g":k,proteins_100g:p,carbohydrates_100g:c,fat_100g:f,fiber_100g:fi});};
  t.eq([L(250,undefined,30,10),L(250,8,30,null),L(2100,8,50,30),L(250,50,60,20),L(400,2,10,2)],[null,null,null,null,null],"no protein given, no fat given, kJ as kcal, more than itself, does not add up: not taken");
  t.eq([L(539,6.3,57.5,30.9),L(240,8,60,0.5,25)].map(function(x){return x&&x.kcal;}),[539,240],"a chocolate spread; a sweet made with sweeteners");
  /* A plan made on the old figures takes the new; one with figures of its own keeps them. */
  var keep=S,b=by("beef_lean");setS(normalize(JSON.parse(JSON.stringify(DEF))));
  S.mealSlots=[{id:"Lunch",plan:[{fid:"beef_lean",n:b.n,grams:200,kcal:374,p:52,c:0,f:18,src:"plan"},{fid:"beef_lean",n:b.n,grams:200,kcal:300,p:50,c:0,f:10,src:"plan"}]}];
  t.eq([refigure(FOODDB),S.mealSlots[0].plan.map(function(x){return x.kcal;}),refigure(FOODDB)],[1,[260,300],0],"raw lean beef: 187 kcal was a cooked figure");
  /* Owner, 28 Dec: three quarters of a grilled chicken were 162 g of protein. With its skin, roasted: USDA 239 kcal, 27.3 and 13.6 g; half a chicken without the bones 299 g. */
  S.mealSlots=[{id:"Lunch",plan:[{fid:"charcoal_chicken",label:"1 × quarter chicken",grams:200,kcal:380,p:54,c:0,f:18,src:"plan"}]}];refigure(FOODDB);var q=S.mealSlots[0].plan[0];
  t.eq([q.grams,q.label,q.kcal,Math.round(q.p),Math.round(q.f)],[150,"1 × quarter chicken",359,41,20],"a quarter of a grilled chicken, with its skin, off the bone");setS(keep);
  checked(t);}
/* The whole list was read against USDA's files (5.04; owner, 28 Dec: "make sure all the macros of food or drinks in my food library are
   right"): docs/FOOD-CHECK.md has every food and what it was held against. These are the ones that were furthest off or are eaten most. */
var OFFICIAL={pasta_ck:[158,5.8,30.9,.9],oats:[379,13.2,67.7,6.5],hummus_dip:[243,7.3,14.9,17.1],beef_lean_ck:[203,29.9,0,8.4],chicken_breast_ck:[165,31,0,3.6],chicken_thigh:[179,24.8,0,8.2],
  mackerel:[262,23.8,0,17.8],shrimp_ck:[90,17.2,1.2,1.3],pigeon:[213,23.9,0,13],rice_egyptian:[130,2.4,28.6,.2],taro:[142,.5,34.6,.1],protein_bar:[412,30.3,38.4,15.2],egg:[143,12.6,.7,9.5],kabsa:[198,9.9,19.8,8.5],koshari:[162,4.9,25.5,4.6]};
function checked(t){
  /* What Food's card offers (needs.js) says the list's own figures. */
  var off=PICKS.filter(function(r){var f=(FOODDB||[]).filter(function(x){return x.id===r[1];})[0];
    return !f||[f.kcal,f.p,f.c,f.f].some(function(v,i){return Math.abs(v*r[2]/100-r[5+i])>Math.max(.6,r[5+i]*.03);});}).map(function(r){return r[1];});
  t.eq(off,[],"every pick has the food list's figures for its portion");
  var by={};off=[];FOODDB.forEach(function(f){by[f.id]=f;});
  Object.keys(OFFICIAL).forEach(function(id){var f=by[id],o=OFFICIAL[id];if([f.kcal,f.p,f.c,f.f].some(function(x,i){return Math.abs(x-o[i])>Math.max(.6,o[i]*.03);}))off.push(id+" "+[f.kcal,f.p,f.c,f.f]);});
  t.eq(off,[],"the foods eaten most, as their official entries have them");
  var ar=function(id){var k=S;setS(normalize(JSON.parse(JSON.stringify(DEF))));S.prefs.lang="ar";var n=foodName(by[id]);setS(k);return n;};
  t.ok(!/قريش/.test(ar("cottage"))&&/قريش/.test(ar("gebna_areesh")),"cottage cheese is not areesh: "+ar("cottage")+", "+ar("gebna_areesh"));
  t.eq(["kabsa","koshari","mansaf","moussaka_eg","fatta"].filter(function(id){return by[id].src!=="est";}),[],"a home dish says it is estimated");
  /* A fillet is what one weighs now; done once, not at every opening. */
  var keep=S;setS(normalize(JSON.parse(JSON.stringify(DEF))));S.mealSlots=[{id:"Lunch",plan:[{fid:"tilapia_ck",label:"1 × fillet",grams:150,kcal:192,p:39,c:0,f:4.1,src:"plan"}]}];
  var a=refigure(FOODDB),g=S.mealSlots[0].plan[0].grams,b=refigure(FOODDB);setS(keep);t.eq([a,g,b],[1,87,0],"a planned fillet takes its right weight, once");}
export {run};
