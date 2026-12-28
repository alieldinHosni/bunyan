/* Bunyan — meal after meal in a meal's place (engine/mealmore.js, 4.88). */
import {FOODDB} from "../nutrition.js";
import {allowed} from "../mealplan.js";
import {FORMS, KNOWN, moreMeals} from "../mealmore.js";

function run(t){
  if(!FOODDB){t.ok(false,"the food list is needed");return;}
  var by={};FOODDB.forEach(function(f){by[f.id]=f;});
  /* A food waiting for its photo (tools/foods-waiting.json) has its place here already; until it is in, no meal has it. */
  var wait={},gone=[];(globalThis.FOODS_WAITING||[]).forEach(function(id){wait[id]=1;});
  [FORMS,KNOWN].forEach(function(T){Object.keys(T).forEach(function(k){T[k].forEach(function(x){x.s.forEach(function(p){p.ids.forEach(function(id){if(!by[id]&&!wait[id])gone.push(id);});});});});});
  t.eq(gone,[],"every food of every form is in the library");
  var sum=function(m,q){return m.items.reduce(function(a,x){return a+(+x[q]||0);},0);},key=function(m){return m.items.map(function(x){return x.fid;}).sort().join();};
  [["Breakfast",{kcal:576,p:47,c:39,f:26},{style:"egy",likes:["egg_scrambled","skyr","banana"]},300],
   ["Main",{kcal:700,p:55,c:75,f:18},{style:"egy",likes:["salmon_ck","koshari","kofta"]},800],
   ["Main",{kcal:550,p:35,c:60,f:18},{style:"lev",avoid:["dairy","gluten","p:"]},200],
   ["Breakfast",{kcal:450,p:22,c:58,f:14},{style:"egy",diet:"vegan"},40],
   ["Snack",{kcal:220,p:13,c:27,f:7},{style:"mixed",avoid:["nuts"]},200],
   ["Main",{kcal:650,p:22,c:95,f:20,maxP:24},{style:"egy"},60]].forEach(function(c){
    var g=moreMeals(c[0],c[1],c[2],{}),seen={},n=0,bad=[],first=null,l,rare=false;
    while((l=g.next(6)).length&&n<4000){if(!first)first=l;l.forEach(function(m){n++;if(!m.known)rare=true;else if(rare)bad.push("a known one after the rest: "+key(m));var k=key(m),kc=sum(m,"kcal"),p=sum(m,"p");
      if(seen[k])bad.push("twice "+k);seen[k]=1;
      if(Math.abs(kc/c[1].kcal-1)>.09||p<Math.min(c[1].p*.8,c[1].p-4.5)||c[1].maxP&&p>c[1].maxP*1.06)bad.push(Math.round(kc)+" kcal "+Math.round(p)+" g: "+k);
      m.items.forEach(function(x){if(!allowed(by[x.fid],c[2]))bad.push("left out: "+x.fid);if(!(x.grams>=5&&x.grams<=460))bad.push(x.fid+" "+x.grams+" g");});});}
    var name=c[0]+" "+c[1].kcal+" "+(c[2].diet||(c[2].avoid||[]).join()||c[2].style);
    t.eq(bad.slice(0,5),[],name+": near its numbers, nothing left out, none twice, "+n+" meals");
    t.ok(n>=c[3]&&g.done(),name+": "+n+" meals, to the last");
    if(c[2].likes)t.ok(first.filter(function(m){return m.liked;}).length>=2&&first[0].liked&&first.every(function(m){return m.known;}),name+": known meals first, led by what they like");
    t.ok(Object.keys(first.reduce(function(o,m){o[m.k]=1;return o;},{})).length>=3||n<100,name+": six of more than one sort");});
  /* Somebody Egyptian with nothing picked: ful, areesh and besara soon, for breakfast; molokhia, koshari, liver for lunch. */
  var soon=function(kind,tg,ids,n){var l=moreMeals(kind,tg,{style:"egy"},{}).next(n).map(function(m){return m.items.map(function(x){return x.fid;}).join();}).join();return ids.filter(function(id){return l.indexOf(id)<0;});};
  t.eq(soon("Breakfast",{kcal:500,p:32,c:50,f:19},["ful","gebna_areesh","egg_boiled","besara","tameya"],18),[],"the breakfasts everyone knows, in the first three pages");
  t.eq(soon("Main",{kcal:700,p:50,c:75,f:22},["koshari","molokhia_plain","kebda_eskandarani","hawawshi","bamia_meat","mahshi_mix","fish"],24),[],"the lunches everyone knows, in the first four");
  /* Little known of what it is to be, or little that can be: still an answer, and soon. */
  [["Main",{kcal:600,p:40},{}],["Main",{kcal:600},{}],["Breakfast",{kcal:576,p:47,c:39,f:26},{avoid:["dairy","eggs","gluten"]}],["Breakfast",{kcal:450,p:40,c:8,f:28},{avoid:["fish"]}]].forEach(function(c){t.ok(moreMeals(c[0],c[1],c[2],{}).next(6).length>=4,"some for "+JSON.stringify(c.slice(1)));});
  t.eq([moreMeals("Main",{},{},{}).next(6).length,moreMeals("Main",{},{},{}).done()],[0,true],"no numbers, no meals");
  /* What is there now is not offered; a food they like that no form holds has meals of its own; only what is asked for. */
  var S1={kcal:250,p:15,c:30,f:8},a=moreMeals("Snack",S1,{style:"egy"},{}).next(1)[0],b=moreMeals("Snack",S1,{style:"egy"},{now:a.items.map(function(x){return x.fid;})}),got=false;
  for(var i=0;i<40;i++)b.next(6).forEach(function(m){if(key(m)===key(a))got=true;});
  t.eq(got,false,"not the meal it is to replace");
  t.ok(moreMeals("Main",{kcal:650,p:40,c:60,f:25},{style:"egy",likes:["duck_ck"]},{}).next(60).some(function(m){return m.items.some(function(x){return x.fid==="duck_ck";});}),"any food they like has its meal");
  t.ok(moreMeals("Main",{kcal:500,p:40,c:40,f:15},{style:"egy"},{ok:function(id){return id!=="chicken_breast_ck";}}).next(30).every(function(m){return m.items.every(function(x){return x.fid!=="chicken_breast_ck";});}),"only what is asked for");}
export {run};
