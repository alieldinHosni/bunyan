/* Food as it is typed (the check-up, 31 Dec): the amount and the food, in Arabic, English and between; and a plan's days near
   their numbers, with nothing nobody eats. */
import {findFoods, FOODDB, gramsFor, parseFoodInput, resolveItem} from "../nutrition.js";
import {buildMealWeek} from "../mealplan.js";
function run(t){
  if(!FOODDB)return;
  var read=function(q){return parseFoodInput(q).map(resolveItem).map(function(x){return x.food?x.food.id+" "+Math.round(x.grams):x.status;}).join(" + ");};
  [["٣ بيض","egg 150"],["بيضتين","egg 100"],["بيضتين و رغيف عيش","egg 100 + baladi 90"],["نص رغيف عيش","baladi 45"],["فول و٣ طعمية","ful 200 + tameya 90"],["ربع كيلو جبنة بيضا","feta 250"],["ربع فرخة","chicken_whole_roast 150"],
   ["نص فرخة","chicken_whole_roast 300"],["half chicken","chicken_whole_roast 300"],["معلقة عسل","honey 21"],["كوباية لبن","milk 244"],["طبق كشري","koshari 400"],["1/2 cup oats","oats 41"],["½ cup oats","oats 41"],["2 slices cheese","cheddar 56"],
   ["ful with oil","ful_zeit 200"],["coffee with milk","coffee_milk 240"],["10 almonds","almonds 12"],["10 grapes","grapes 49"],["10 cashews","cashews 30"],["150 g فراخ","chicken_breast_ck 150"],["2 tbsp زبدة فول سوداني","peanut_butter 32"],["200g chicken breast","chicken_breast 200"],["2 eggs and toast","egg 100 + brown_toast 29"],["two bananas","banana 236"],["1 cup of rice with 100 g chicken","rice_ck 158 + chicken_breast 100"]]
    .forEach(function(x){t.eq(read(x[0]),x[1],x[0]);});
  t.ok(!/kale/.test(read("كيلو لحمة")),"a kilo of meat is not kale");
  t.eq(read("kale"),"kale 21","kale is");
  t.eq(gramsFor(FOODDB.filter(function(f){return f.id==="olives_green";})[0],5,null).g,20,"five olives of a food listed by ten");
  var cf=FOODDB.filter(function(f){return f.hid;}).map(function(f){return f.id;});t.eq(cf,["corn_flakes"],"one food is kept only for what was logged as it");
  t.eq([findFoods("corn flakes")[0].f.id,findFoods("كورن فليكس").filter(function(x){return /corn_?flakes/.test(x.f.id);}).length],["cornflakes",1],"its twin is found, once");
  /* The meal plan. */
  var off=[],lot=[];
  [[1200,90,120,40],[1260,97,130,39],[1660,166,132,52],[3460,117,500,110]].forEach(function(T){["gulf","lev","eg"].forEach(function(st){[4,6].forEach(function(n){["","veg"].forEach(function(diet){
    var w=buildMealWeek({kcal:T[0],p:T[1],c:T[2],f:T[3]},{meals:n,style:st,styles:[st],diet:diet,avoid:[]},"vary",[1,2,3,4,5,6,7]);
    Object.keys(w).forEach(function(d){var k=0,g={};w[d].forEach(function(m){m.items.forEach(function(x){k+=x.kcal;g[x.fid]=(g[x.fid]||0)+x.grams;});});
      if(k/T[0]>1.1||k/T[0]<.88)off.push([T[0],st,n,diet,d,Math.round(k)].join(" "));if((g.egg||0)+(g.egg_boiled||0)>200||(g.tameya||0)>150)lot.push([T[0],st,n,diet,d].join(" "));});});});});});
  t.eq(off,[],"every day of a week near its calories, the first too");t.eq(lot,[],"no more than four eggs or five taameya in a day");}
export {run};
