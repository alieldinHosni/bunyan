/* node tests/dayart.mjs — no browser, network, or saved profile. */
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {dayObjects,trainingPhoto} from "../js/ui/dayart.js";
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
const sw=read("sw.js").toString(),date="2026-12-24";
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
    const photo=trainingPhoto(day,[],date);
    if(photo)asset(photo);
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
assert.equal(trainingPhoto(day("Barbell Squat"),[],date),"rack");
assert.equal(trainingPhoto(day("Running"),[],date),"track");
assert.equal(trainingPhoto(day("Swimming"),[],date),"");
assert.equal(trainingPhoto(day(),[],date),"");
const log={dayId:fb[0].id,date:"2026-12-23"};
const first=trainingPhoto(fb[0],[],date);
assert.equal(trainingPhoto(fb[0],[{...log,date},{...log,dayId:fb[1].id}],date),first);
assert.notEqual(trainingPhoto(fb[0],[log],date),first);
assert.equal(trainingPhoto(fb[0],[log,log,log],date),first);
let total=0;
for(const gear of [[],["Dumbbell","Bodyweight"],["Bodyweight"]]){
  for(const days of [2,3,4,5,6]){
    const plan=generatePlan(null,{days,goal:"gain",level:"new",mins:45},gear);
    assert.ok(plan.days.some(d=>d.ex.length));
    check(plan.days);total++;
  }
}
console.log("Day art passed for "+presets.length+" presets and "+total+" generated plans.");
