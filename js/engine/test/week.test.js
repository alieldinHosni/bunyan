/* Bunyan — different meals on different days (4.87). */
import {FOODDB} from "../nutrition.js";
import {allowed, buildMealDay, buildMealWeek} from "../mealplan.js";
import {cleanPlan, packPlan, planSummary, slotsOf} from "../planshare.js";
import {daysKept, isWeek, leftOn, ownPlanFor, ownPlanOf, planChanged, planFor, planOf, plansOf, sameDaily, slotsOn} from "../meals.js";
import {DEF, normalize} from "../../schema.js";
import {dayRec, S, setS} from "../../state.js";

var DAYS=[1,2,3,4,5,6,7];
function tot(p,k){return p.reduce(function(a,m){return a+m.items.reduce(function(b,x){return b+x[k];},0);},0);}
function run(t){
  whole(t);rules(t);days(t);}
/* Each day is a whole day for the same targets, and the foods they like go round. */
function whole(t){
    var like=["omelette","ful","gebna_areesh","shakshuka","tuna_water","chicken_breast_ck","salmon_ck","shrimp_ck","kofta","pasta_ck","sweet_potato_baked","oats","banana","apple","strawberries","labneh","almonds","avocado","koshari","mango"].filter(function(id){return FOODDB.some(function(f){return f.id===id;});});
    [[2000,140,210,65],[1500,90,165,50],[3000,180,350,90]].forEach(function(g){[3,4,5].forEach(function(n){
      var T={kcal:g[0],p:g[1],c:g[2],f:g[3]},w=buildMealWeek(T,{meals:n,style:"egy",likes:like},"vary",DAYS),seen={},keys={};
      DAYS.forEach(function(d){var k=tot(w[d],"kcal"),p=tot(w[d],"p");
        t.ok(Math.abs(k/T.kcal-1)<.11&&p>T.p*.85,"day "+d+" of "+T.kcal+" in "+n+": "+Math.round(k)+" kcal, "+Math.round(p)+" g");
        w[d].forEach(function(m){m.items.forEach(function(x){seen[x.fid]=1;});});keys[w[d].map(function(m){return m.items.map(function(x){return x.fid;}).join("+");}).join("|")]=1;});
      t.eq(Object.keys(keys).length,7,"seven different days");
      var got=like.filter(function(id){return seen[id];}).length;t.ok(got>=like.length*(n<4?.65:.8),got+" of "+like.length+" liked foods in the week, "+n+" meals");});});}
/* Kidney disease, foods left out and pregnancy hold on every day; the same breakfast is the same. */
function rules(t){
    ["vary","mix"].forEach(function(how){var w=buildMealWeek({kcal:1800,p:60,c:240,f:65},{meals:4,style:"egy",likes:["kofta","salmon_ck","greek_yog_0"]},how,DAYS);
      DAYS.forEach(function(d){t.ok(tot(w[d],"p")<=60*1.15&&Math.abs(tot(w[d],"kcal")/1800-1)<.1,how+" "+d+": "+Math.round(tot(w[d],"p"))+" g of protein for 60");});});
    var pref={meals:4,style:"egy",diet:"any",avoid:["dairy","nuts","p:"],likes:["halloumi","almonds","liver","sushi","salmon_ck"]},w=buildMealWeek({kcal:2100,p:110,c:250,f:70},pref,"vary",DAYS);
    DAYS.forEach(function(d){w[d].forEach(function(m){m.items.forEach(function(x){t.ok(allowed(FOODDB.filter(function(f){return f.id===x.fid;})[0],pref),x.n+" is left out");});});});
    var m=buildMealWeek({kcal:2000,p:130,c:220,f:65},{meals:3,style:"egy",likes:["ful"]},"mix",[5,6,7,1,2,3,4]),b=function(d){return JSON.stringify(m[d][0].items);};
    t.ok(DAYS.filter(function(d){return b(d)===b(5);}).length>=6,"one breakfast");t.ok(JSON.stringify(m[1][1].items)!==JSON.stringify(m[2][1].items),"and other lunches");
    var x=buildMealDay({kcal:2000,p:130,c:220,f:65},{meals:3,style:"egy",likes:[]},"vary",m,3,1);t.ok(Math.abs(tot(x,"kcal")/2000-1)<.11,"one day made again");}
/* A date has its weekday's meals; a change is that weekday's; shared whole; one day for all. */
function days(t){
  var keep=S;setS(normalize(JSON.parse(JSON.stringify(DEF))));
  var f=function(id){return {fid:id,n:id,kcal:100,p:10,c:10,f:2,fib:1,grams:100,label:"100 g",src:"plan"};},wk={};
  DAYS.forEach(function(d){wk[d]=[f("d"+d)];});S.days={};S.mealSlots=[{id:"Lunch",plan:[f("d1")],week:wk},{id:"Dinner",plan:[f("x")]}];
  var mon="2026-12-28",tue="2026-12-29";
  t.eq([isWeek(),planFor("Lunch",mon)[0].fid,planFor("Lunch",tue)[0].fid,planOf("Lunch",7)[0].fid,planFor("Dinner",tue)[0].fid],[true,"d1","d2","d7","x"],"each weekday's");
  t.eq([slotsOn(tue)[0].plan[0].fid,leftOn(tue)[0].plan[0].fid,plansOf(S.mealSlots[0]).length],["d2","d2",7],"what the coach reads");
  ownPlanFor("Lunch",tue,dayRec(tue)).items=[f("mine")];t.eq([planChanged("Lunch",tue),planChanged("Lunch",mon)],[true,false],"that date's own");
  var k=daysKept("Lunch",mon);ownPlanOf("Lunch",2)[0]=f("new");k();
  t.eq([planFor("Lunch",tue)[0].fid,planFor("Lunch","2027-01-05")[0].fid,planFor("Lunch",mon)[0].fid],["mine","new","d1"],"Tuesdays changed, this one keeps its own, Mondays do not");
  ownPlanOf("Dinner",3).push(f("y"));t.eq([planOf("Dinner",3).length,planOf("Dinner",4).length],[2,1],"a meal with one plan gets days of its own when one is changed");
  var got=cleanPlan(JSON.parse(JSON.stringify(packPlan({slots:S.mealSlots}))));t.eq(planSummary(got).kcal,Math.round((100*7)/7)+Math.round(800/7),"its size is the week's");t.eq([slotsOf(got.meals)[0].week[2][0].fid,Object.keys(got.meals[0].week).length],["new",7],"shared whole");
  t.eq(cleanPlan({k:"bunyan-plan",v:1,meals:[{id:"L",plan:[{n:"a"}],week:{9:[{n:"b"}],2:"x",3:[{n:"c"}]}}]}).meals[0].week[3][0].n,"c","checked on the way in");
  sameDaily(2,"Lunch");t.eq([planOf("Lunch",5)[0].fid,planOf("Dinner",3).length,isWeek()],["new",2,true],"one meal the same daily, the rest as they were");
  sameDaily(3);t.eq([isWeek(),planOf("Dinner",6).length],[false,2],"one day for all");
  setS(keep);}

export {run};
