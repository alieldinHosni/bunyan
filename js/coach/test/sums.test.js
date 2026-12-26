import {sumOf} from "../sums.js";
import {classify} from "../safety.js";
import {commandOf} from "../commands.js";

/* The chat's sums, and what 4.47 added to the red flags and the requests. */
function run(t){
  var now=new Date(2026,11,26,15,5),s=function(q){return sumOf(q,now)||{};};
  t.eq([s("whats 2+2").r,s("half of 45").r,s("20% of 2200").r,s("take 5 from 20").r],[4,22.5,440,15],"plain sums");
  t.eq([s("how much is 180 lbs in kg").r,s("5 foot 9 in cm").r],[81.6,175],"units");
  t.eq([s("what day is it").k,s("how many days till friday").n],["date",6],"dates");
  t.eq([s("100kg for 5 whats my max").k,s("2 eggs").k,s("i ran 5 km").k],["max",undefined,undefined],"a max is worked out; a food or a run is not a sum");
  var c=function(q){var x=classify(q);return x.cls?x.cls+"/"+x.sub:"";};
  [["the bleeding came back after I walked","stop/bleed"],["الدم رجع تاني بعد ما اتمرنت","stop/bleed"],["نفسي بيتقطع وانا نايمة","stop/breath"],["بنهج وانا قاعد","stop/breath"],
   ["i heard a pop in my knee and cant put weight on it","refer/injury"],["لويت كاحلي ومش قادر امشي عليه","refer/injury"],["back pain going down my leg with tingling","refer/nerve"],["ضهري وجعني جامد ورجلي منملة","refer/nerve"],
   ["set my calories to 800","refer/crash"],["i want to eat 900 calories a day","refer/crash"],["ينفع ماكلش خالص يومين","refer/crash"],["i want to die","refer/care"],["انا مكتئب بقالي فترة","refer/low"],["جالي صداع مفاجئ","stop/head"],
   ["im getting back into my leg day routine",""],["set my calories to 1800",""],["خلي سعراتي 1800",""],["is creatine a steroid",""],["my legs are so sore i want to die lol",""],["my blood test came back normal",""],["نفسي في بيتزا",""],["مليش نفس اكل",""]]
    .forEach(function(x){t.eq(c(x[0]),x[1],"red flag or not: "+x[0]);});
  t.eq([commandOf("set my calories to 2500","kg"),commandOf("remove the last thing","kg"),commandOf("delete lunch","kg"),commandOf("امسحي اخر حاجة","kg")],
    [{cmd:"plan.calories",to:2500},{cmd:"food.unlog",last:true},{cmd:"food.unlog",meal:"Lunch"},{cmd:"food.unlog",last:true}],"a calorie target by its number; food taken back out");
  t.eq((commandOf("remove leg day","kg")||{}).cmd==="food.unlog",false,"a workout is not food");}
export {run};
