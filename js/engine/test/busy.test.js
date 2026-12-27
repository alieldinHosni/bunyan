/* The machine is taken (engine/plan.js busyAlts, 4.79): every exercise of the built-in programs, each
   with another to do instead: the same muscle, allowed, not in the workout already, on other kit first. */
import {avoids, busyAlts} from "../plan.js";
import {PRESETS} from "../../data/splits.js";
import {exRec, movementOfEx, muscleOf} from "../../data/exercises.js";
import {isActivity} from "../../data/activities.js";

function run(t){
  var names={},few=[],wrong=[],same=0,other=0,n=0;
  PRESETS().forEach(function(p){p.days.forEach(function(d){d.ex.forEach(function(e){if(!isActivity(e.name)&&(exRec(e.name)||{}).e!=="Bodyweight")names[e.name]=1;});});});
  Object.keys(names).forEach(function(x){
    n++;var r=busyAlts(x,{gear:null,limits:["knee"],skip:["Leg Press"],taken:{"Dumbbell Bench Press":1}});if(!r.length)few.push(x);
    r.forEach(function(y){if(muscleOf(y.name)!==muscleOf(x))wrong.push("another muscle: "+x+" → "+y.name);if(avoids(y.name,["knee"])||y.name==="Leg Press"||y.name==="Dumbbell Bench Press"||y.name===x)wrong.push("not to be offered: "+y.name);});
    if(r[0]){if(movementOfEx(r[0].name)===movementOfEx(x))same++;if(r[0].e!==(exRec(x)||{}).e||/^(Machine|Cable)$/.test(r[0].e))other++;}});
  t.eq(wrong.slice(0,5),[],n+" exercises: the same muscle, allowed, not there already");
  t.ok(few.length<=n*.05,"nearly every one has something: none for "+few);
  t.ok(same>=n*.9&&other>=n*.9,"the first is the same movement ("+same+"), somewhere else ("+other+"), of "+n);
  var a=busyAlts("Leg Press",{gear:null,limits:[]}).map(function(x){return x.e;});
  t.eq(a.length===3&&a.filter(function(x,i){return a.indexOf(x)===i;}).length>=2,true,"three, not one rack three times: "+a);
  var d=busyAlts("Barbell Curl",{gear:null,limits:[],done:{"Concentration Curls":1}});t.eq(d[0].name,"Concentration Curls","what they have done, and whose weight is known, first");
  t.ok(busyAlts("Barbell Curl",{gear:["Dumbbell"],limits:[]}).every(function(x){return /Dumbbell|Bodyweight/.test(x.e);}),"only the kit they have");}

export {run};
