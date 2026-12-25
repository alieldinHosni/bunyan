import {COVERS, coverOf, coverOk} from "../../data/gearart.js";
import {cleanPlan, packPlan} from "../planshare.js";
import {copyProgram, normProg} from "../../schema.js";
import {PRESETS} from "../../data/splits.js";

/* The picture a program wears: every way a program comes to be, and what each shows. */
function run(t){
  var n=0,env={uid:function(){return "u"+(++n);},template:function(id){return PRESETS().filter(function(p){return p.id===id;})[0]||null;}};
  var all=PRESETS(),prog=function(days,x){return Object.assign({id:"p",name:"Leg day chest",from:null,days:days.map(function(ns,i){
    return {id:"d"+i,name:"Chest",wd:[],ex:ns.map(function(m){return {name:m,sets:3};})};})},x||{});};
  t.eq(all.map(function(p){return p.id;}).sort(),COVERS.slice().sort(),"every template has a picture of its own, and no picture is without one");
  t.eq(all.filter(function(p){var c=coverOf(p);return !c||c.id!==p.id;}),[],"a template shows its own");
  t.eq(all.filter(function(p){var c=copyProgram(p,env);c.name="Renamed";c.days.reverse();return coverOf(c).id!==p.id;}),[],"and so does the person's copy, renamed and reordered");

  var B="Barbell Bench Press - Medium Grip",R="Bent Over Barbell Row",Q="Barbell Squat";
  t.eq(coverOf(prog([[B,R,Q],[B,R,Q]],{from:"built"})),{kind:"lib",id:"fb"},"a week the app built: full body");
  t.eq(coverOf(prog([[B,R],[Q,"Romanian Deadlift"]],{from:"built"})).id,"ul","upper and lower days");
  t.eq(coverOf(prog([[B],[R],[Q]],{from:"built"})).id,"ppl","push, pull and legs, whatever the days are called");
  t.eq(coverOf(prog([["Pushups","Pullups"]])).id,"bw","made by hand with no kit");
  t.eq(coverOf(prog([["Dumbbell Bench Press","Pushups"]])).id,"db","with dumbbells only");
  t.eq(coverOf(prog([["Running, Treadmill"]])).id,"fl","cardio only");
  t.eq([coverOf(prog([[],[]])),coverOf(null)],[null,null],"no exercises: no picture is claimed");

  t.eq([coverOf(prog([[B]],{cover:"lib:foot",from:"ppl"})),coverOf(prog([[]],{cover:"own:x1"}))],[{kind:"lib",id:"foot"},{kind:"own",id:"x1"}],"what the person chose comes first");
  t.eq(coverOf(prog([[B]],{cover:"own:x1",from:"ppl"}),true).id,"ppl","their photo cannot be read here: Automatic");
  t.eq(["lib:nope","own:../x","http://x",7,"",null].map(coverOk),[null,null,null,null,null,null],"anything else is not a cover");
  t.eq(coverOf(prog([[B]],{cover:"lib:nope",from:"ppl"})).id,"ppl","and falls back to Automatic");
  t.eq(normProg(prog([[B]],{cover:"lib:foot"})).cover,"lib:foot","a chosen cover is kept on load");

  var there=function(sp){return cleanPlan(JSON.parse(JSON.stringify(packPlan({program:sp})))).program.cover;};
  t.eq(there(prog([[B]],{from:"bro"})),"lib:bro","sent to someone else, it arrives with the same picture");
  t.eq(JSON.stringify(packPlan({program:prog([[B]],{cover:"own:x1",from:"bro"})})).indexOf("own:"),-1,"the person's own photo is never sent, nor its id");
  t.eq(cleanPlan({k:"bunyan-plan",v:1,program:{name:"x",cover:"own:x1",days:[{name:"D",ex:[]}]}}).program.cover,undefined,"nor accepted");}

export {run};
