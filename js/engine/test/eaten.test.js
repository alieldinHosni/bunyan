/* A planned meal ticked food by food (engine/meals.js eatenAt, leftFor, 4.80). */
import {eatenAt, leftFor, leftOn, ownPlanFor} from "../meals.js";
import {DEF, normalize} from "../../schema.js";
import {dayRec, S, setS} from "../../state.js";

function run(t){
  var keep=S;setS(normalize(JSON.parse(JSON.stringify(DEF))));
  var f=function(id,k,o){return Object.assign({fid:id,n:id,kcal:k,grams:100,src:"plan"},o);},d="2026-12-20",log=function(l){dayRec(d).meals.Dinner={done:true,items:l};},ids=function(){return leftFor("Dinner",d).map(function(x){return x.fid;}).join();};
  var plan=[f("egg",150),f("bread",200),f("egg",150),f("salad",40)];S.mealSlots=[{id:"Dinner",plan:plan}];
  t.eq(ids(),"egg,bread,egg,salad","nothing eaten: all of it is left");
  t.eq(eatenAt(plan,[f("egg",150)]),[0,-1,-1,-1],"one egg eaten is one egg ticked, not both");
  log([f("egg",150),f("bread",90,{grams:45})]);t.eq(ids(),"egg,salad","two eaten, one in another amount: two left");
  log([f("coffee",20,{src:"db"})]);t.eq(ids(),"egg,bread,egg,salad","a coffee does not take dinner's place");
  log([f("pizza",600,{src:"db"})]);t.eq(ids(),"","a pizza does");
  log([f("egg",150,{src:"db"})]);t.eq(eatenAt(plan,dayRec(d).meals.Dinner.items)[0],-1,"an egg added by hand is another egg");
  log([]);t.eq(ids(),"egg,bread,egg,salad","taken back: all of it is left again");
  ownPlanFor("Dinner",d,dayRec(d)).items.splice(0,1,f("tuna",140));log([f("tuna",140,{pl:1})]);t.eq(ids(),"bread,egg,salad","swapped for that day, then eaten");
  t.eq(leftOn("2026-12-21")[0].plan.length,4,"the next day is whole");
  setS(keep);}

export {run};
