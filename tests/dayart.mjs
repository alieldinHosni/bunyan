/* node tests/dayart.mjs — no browser, network, or saved profile. */
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {dayObjects,trainingCover} from "../js/data/gearart.js";
import {PRESETS} from "../js/data/splits.js";
import {loadExDB,exRec} from "../js/data/exercises.js";
import {setS,DEF} from "../js/state.js";
import {generatePlan} from "../js/engine/plan.js";

const read=file=>readFileSync(new URL("../"+file,import.meta.url));
const fetch0=globalThis.fetch;
globalThis.fetch=async file=>({json:()=>JSON.parse(read(file))});
try{await loadExDB();}finally{globalThis.fetch=fetch0;}
assert.ok(exRec("Hack Squat"));
setS(JSON.parse(JSON.stringify(DEF)));
const sw=read("sw.js").toString();
function asset(key){
  const file="img/visuals/"+key+".webp";
  assert.ok(sw.includes('"./'+file+'"'),file+" not precached");
  assert.equal(read(file).toString("ascii",8,12),"WEBP");
}
function check(days){
  const before=JSON.stringify(days),pictures=dayObjects(days);
  assert.equal(pictures.size,new Set(pictures.values()).size);
  for(const day of days){
    if(!day.ex.length)assert.ok(!pictures.has(day));
    if(pictures.has(day))asset(pictures.get(day));
  }
  assert.equal(JSON.stringify(days),before);
}
const presets=PRESETS();
for(const plan of presets)check(plan.days);
const fb=presets.find(p=>p.id==="fb").days.filter(d=>d.ex.length);
assert.deepEqual([...dayObjects(fb).values()],["bench","barbell","hack-squat"]);
const renamed=fb.map(d=>({...d,name:"تمرين"})).reverse();
assert.deepEqual([...dayObjects(renamed).values()],["hack-squat","barbell","bench"]);
const day=(...names)=>({ex:names.map(name=>({name}))});
const mixed=[day("Hack Squat"),day("Hack Squat","Pullups","Romanian Deadlift"),day("Pullups"),day("Unknown")];
assert.deepEqual(mixed.map(d=>dayObjects(mixed).get(d)),["hack-squat","barbell","pull-up",undefined]);
assert.equal(dayObjects([day("Walking"),day("Swimming")]).size,0);
let total=0;
for(const gear of [[],["Dumbbell","Bodyweight"],["Bodyweight"]]){
  for(const days of [2,3,4,5,6]){
    const plan=generatePlan(null,{days,goal:"gain",level:"new",mins:45},gear);
    assert.ok(plan.days.some(d=>d.ex.length));
    check(plan.days);total++;
  }
}
console.log("Day art passed for "+presets.length+" presets and "+total+" generated plans.");

const press={id:"push",ex:[{name:"Barbell Bench Press"}]},date="2026-12-24";
const history=[{dayId:"legs",date:"2026-12-20"},{dayId:"push",date}];
assert.equal(trainingCover(press,history,date),"focus");
history.push({dayId:"push",date:"2026-12-21"});
assert.equal(trainingCover(press,history,date),"bar");
assert.equal(trainingCover({ex:[{name:"Running, Treadmill"}]},[],date),"focus");
assert.equal(trainingCover({ex:[{name:"Dumbbell Bench Press"}]},[],date),"bells");
for(const key of ["bar","bells","focus"]){
  const path="img/visuals/"+key+".webp";
  assert.ok(read("sw.js").toString().includes('"./'+path+'"'));
  assert.ok(read(path).length<120000);
}

/* Every Training and plan illustration has an offline daylight exposure. */
for(const key of ["focus","bar","bells","bench","barbell","hack-squat","dumbbells","pull-up","treadmill", "calendar"]){
  asset(key);asset(key+"-light");
  assert.ok(read("img/visuals/"+key+"-light.webp").length<120000);
}
