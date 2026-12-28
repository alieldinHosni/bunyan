/* The food list's figures and the sums made with them (5.00; owner, 28 Dec: "make sure all the calories and macros in the app
   is accurate cause this might affect reaching the goal"). What can be held without a table: that a food's calories are what
   its protein, carbs and fat come to, that nothing holds more than itself, and that every measure adds up. */
import {FOODDB, figuresOn, gramsFor, nutritionFor, refigure, sumNutrition} from "../nutrition.js";
import {DEF, normalize} from "../../schema.js";
import {S, setS} from "../../state.js";
function run(t){
  var off=[],more=[],bad=[],n=0;
  FOODDB.forEach(function(f){
    /* Fibre gives about 2 kcal a gram, and some tables count it inside the carbs, some beside. Vinegar's is its acid; USDA counts cocoa at 1.3 to 3.6 a gram, as little of it is absorbed. */
    var hi=4*f.p+4*f.c+9*f.f,lo=hi-4*(f.fib||0);
    if(!/^(vinegar|cocoa_powder)$/.test(f.id)&&(f.kcal>hi+Math.max(12,.1*f.kcal)||f.kcal<lo-Math.max(12,.1*f.kcal)))off.push(f.id+" "+f.kcal+" of "+Math.round(hi));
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
  t.eq([q.grams,q.label,q.kcal,Math.round(q.p),Math.round(q.f)],[150,"1 × quarter chicken",359,41,20],"a quarter of a grilled chicken, with its skin, off the bone");setS(keep);}
export {run};
