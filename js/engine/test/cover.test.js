import {COVERS, coverOf, coverOk, dayPicsOf, DAYPICS, frontPic} from "../../data/gearart.js";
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
  t.eq(cleanPlan({k:"bunyan-plan",v:1,program:{name:"x",cover:"own:x1",days:[{name:"D",ex:[]}]}}).program.cover,undefined,"nor accepted");

  /* A photo for each workout day (owner, 25 Dec: "each one is relevant to the day title"). */
  var ids=function(sp){var m=dayPicsOf(sp);return sp.days.filter(function(d){return d.ex.length;}).map(function(d){return m[d.id]?m[d.id].id:null;});};
  var by=function(id){return all.filter(function(p){return p.id===id;})[0];};
  t.eq(["ap","ppl","ul","fb","bw","sl5","db","foot","bro","ppl3","glute","fl"].map(function(id){return ids(by(id)).every(function(x,i){return x===id+"-"+(i+1);});}),[true,true,true,true,true,true,true,true,true,true,true,true],"a template's days show the photos made for them");
  var shows=function(sp){var m=dayPicsOf(sp);return sp.days.filter(function(d){return d.ex.length;}).map(function(d){return !!m[d.id]&&d.ex.some(function(e){return DAYPICS.some(function(p){return p[0]===m[d.id].id&&p[1]===e.name;});});});};
  t.eq([shows(by("arnold")),shows(by("bro"))],[[true,true,true,true,true,true],[true,true,true,true,true]],"with none made for the day, a photo of an exercise in it");
  /* Training's card (owner, 26 Dec): the app never puts a bare chest there; chosen, it is. */
  var bare={"ap":1,"arnold":1,"bro":1,"bw":1,"db":1,"fb":1,"ppl":1,"ppl3":1,"sl5":1};DAYPICS.forEach(function(p){if(p[4])bare[p[0]]=1;});
  var odd=prog([["Cycling"],["Neck Curl Nobody Has"],[B]],{from:"arnold"}),front=function(sp){return sp.days.filter(function(d){return d.ex.length;}).map(function(d){var c=frontPic(sp,d);return c&&bare[c.id]?sp.id+": "+c.id:"";}).filter(Boolean);};
  t.eq([].concat.apply([],all.concat([odd]).map(front)),[],"every day of every program: a clothed picture on Training");
  odd.days[2].pic="day:arnold-5";t.eq([frontPic(odd,odd.days[2]).id,frontPic(odd,odd.days[0]).id],["arnold-5","fl"],"what the person chose is shown; cycling has the rower");
  t.eq(all.filter(function(p){var x=ids(p).filter(Boolean);return new Set(x).size!==x.length;}).map(function(p){return p.id;}),[],"no photo twice in a program");
  var cp=copyProgram(by("ppl"),env);cp.name="Renamed";cp.days.forEach(function(d){d.name="x";});cp.days.reverse();
  t.eq(ids(cp).sort(),["ppl-1","ppl-2","ppl-3","ppl-4","ppl-5","ppl-6"],"the person's copy, renamed and turned round, too");
  t.eq(ids(prog([["Pullups"],["Running, Treadmill"],["Barbell Curl"]])),["bw-2","fl-4","bro-4"],"any program: a photo of an exercise in the day");
  t.eq(ids(prog([["Walking"],["Running"],["Cycling"]])),["fl-2","foot-3",null],"a walk, a run; no photo of a bicycle, so none");
  var home=dayPicsOf(prog([["Dumbbell Lunges","Goblet Squat"]])).d0;
  t.eq(home&&DAYPICS.filter(function(p){return p[0]===home.id;})[0].slice(2),["lower"],"at home with dumbbells: legs, and no gym machine");
  var ch=prog([[B],[Q]]);ch.days[0].pic="day:bw-1";ch.days[1].pic="day:nope";
  t.eq([dayPicsOf(ch).d0.id,dayPicsOf(ch).d1.id==="nope"],["bw-1",false],"what the person chose comes first; anything else is not a photo");
  ch.days[0].pic="own:x1";t.eq([dayPicsOf(ch).d0.kind,dayPicsOf(ch,true).d0.kind],["own","day"],"their own photo, or Automatic where it cannot be read");
  t.eq(copyProgram(Object.assign(ch,{days:[Object.assign(ch.days[0],{pic:"day:bw-1"})]}),env).days[0].pic,"day:bw-1","a copy keeps it");
  var sent=cleanPlan(JSON.parse(JSON.stringify(packPlan({program:prog([[B]],{cover:"day:ul-2"})})))).program;t.eq(sent.cover,"day:ul-2","a workout photo as the program's cover is sent too");
  ch.days[0].pic="own:x1";t.eq(JSON.stringify(packPlan({program:ch})).indexOf("own:"),-1,"a day's own photo is never sent");}

export {run};
