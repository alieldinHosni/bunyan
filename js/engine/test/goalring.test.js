/* The ring round the person on Profile (js/engine/forecast.js, 5.08): one measure, never a wrong one. */
import {ringOf} from "../forecast.js";
function f(o){return Object.assign({kind:"road",date:function(d){return "D"+d;},now:{days:90},o:{w:82.8,w0:86,goalW:78}},o||{});}
function run(t){
  var r=ringOf({f:f(),w:82.4,train:true});
  t.eq([r.k,Math.round(r.pct*100),r.done.toFixed(1),r.left.toFixed(1),r.down,r.date],["goal",45,"3.6","4.4",true,"D90"],"86 to 78, 82.4 on the scale: 3.6 down, 4.4 to go, by the last weigh-in as Body says it, not the trend");
  r=ringOf({f:f({o:{w:71,w0:70,goalW:75}}),train:true});
  t.eq([r.k,r.pct,r.down],["goal",.2,false],"gaining is the same ring, the other way");
  t.eq(ringOf({f:f({now:null}),w:82.4,train:true}).date,null,"no pace yet: no date, never one from the plan alone");
  t.eq(ringOf({f:f({now:{days:90,flat:true}}),w:82.4,train:true}).date,null,"not moving: no date");
  t.eq(ringOf({f:f({now:{days:null}}),w:82.4,train:true}).date,null,"over two years away: no date");
  r=ringOf({f:f(),w:87.5,train:true});
  t.eq([r.k,r.pct,r.by,r.up],["away",0,1.5,true],"heavier than where they started, losing: an empty ring and how far, said plainly");
  t.eq(ringOf({f:f(),w:86.1,train:true}).k,"goal","a hundred grams the wrong way is a day's water, not a setback");
  t.eq(ringOf({f:f({o:{w:86,w0:0,goalW:78}}),w:86,train:true}).pct,0,"no starting weight kept: from here, not from zero");
  t.eq(ringOf({f:f({kind:"reached"}),w:78,train:true}).k,"there","reached: full");
  t.eq(ringOf({f:{kind:"nogoal"},about:true,train:true}).k,"setgoal","losing or gaining with no weight set: the line offers one");
  t.eq(ringOf({f:{kind:"nogoal"},about:false,weeks:7,train:true}),{k:"weeks",pct:7/8,n:7,next:8},"a goal that is not the scale's: the weeks kept, towards the next star");
  t.eq(ringOf({f:{kind:"nogoal"},about:false,weeks:8,train:true}).next,12,"a star reached: the next one");
  t.eq(ringOf({f:{kind:"nogoal"},about:false,days:0}),{k:"days",pct:0,n:0,next:3},"food only: days of protein, from nothing");
  /* Pregnant, after a birth, under 18: never measured against a weight, whatever is in the profile. */
  t.eq(["road","reached","nogoal"].map(function(k){return ringOf({f:f({kind:k}),w:87.5,quiet:true,about:true,weeks:2,train:true}).k;}),["weeks","weeks","weeks"],"not to be weighed against a target: the weeks, never the weight");
  t.eq((function(r){return [r.k,r.date];})(ringOf({f:Object.assign(f({kind:"against"}),{now:undefined}),w:82.4,about:true,weeks:1,train:true})),["goal",null],"a food target that does not lead there: how far they are is still true, with no date");
  t.eq(ringOf({f:f({kind:"low"}),w:50,weeks:1,train:true}).k,"weeks","a goal under the healthy range is not drawn as a ring to fill");
  t.eq(ringOf({f:null,weeks:300,train:true}).next,400,"past the last star: the next hundred");}
export {run};
