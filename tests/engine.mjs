/* Runs the engine, data and schema tests (js/engine/test/, js/data/test/,
   js/test/) in Node. The modules they test take everything as arguments and import
   nothing that reads the app's state (tests/architecture.mjs holds them to that), so
   they run here as they are. The head (js/engine/head.js) reads the state: its test puts
   a profile in S first (state.js setS), as the app's boot leaves it.
     node tests/engine.mjs
   (the others:)
     node tests/engine.mjs
   The movement test also gets the whole exercise library, read from exercises.json
   and merged with the app's own additions, as the app merges them on load. */
import fs from "node:fs";
import {makeT} from "../js/coach/test/assert.js";
import {EXTRA} from "../js/data/extra.js";
import {loadExDB} from "../js/data/exercises.js";

const lib=JSON.parse(fs.readFileSync(new URL("../exercises.json",import.meta.url),"utf8"));
for(const n of Object.keys(EXTRA))if(!lib[n])lib[n]=EXTRA[n];
/* The engine reads what an exercise is (its equipment, whether it is bodyweight) from
   the library, which the app fetches at boot: here it is handed the same file. */
globalThis.fetch=async()=>({json:async()=>JSON.parse(fs.readFileSync(new URL("../exercises.json",import.meta.url),"utf8"))});
await new Promise(r=>loadExDB(r));

const files=["engine/test/solve","engine/test/answers","engine/test/body","engine/test/retarget","engine/test/intake","engine/test/lifts","engine/test/figures","engine/test/needs","engine/test/run","engine/test/planshare","data/test/movement","data/test/parts","data/test/activities","data/test/bodymap","data/test/mannequin","data/test/roles","data/test/collide","data/test/motion","data/test/ex/Romanian_Deadlift","data/test/ex/Pullups","data/test/ex/Incline_Dumbbell_Press","data/test/ex/Seated_Leg_Curl","test/schema", "engine/test/inbody", "engine/test/smart", "engine/test/faq", "engine/test/build", "engine/test/habits", "engine/test/conditions", "engine/test/corrective", "engine/test/phase", "engine/test/zones", "engine/test/sun", "engine/test/head", "engine/test/dayfuel", "data/test/approved", "engine/test/mealstyle"];
let pass=0,fail=0;
for(const f of files){
  const n=f.split("/").pop();
  const mod=await import("../js/"+f+".test.js");
  const t=makeT(n);
  try{mod.run(t,lib);}catch(e){t.results.push({file:n,pass:false,label:"threw",detail:String(e&&e.stack||e)});}
  for(const r of t.results){
    if(r.pass)pass++;else fail++;
    console.log((r.pass?"PASS ":"FAIL ")+n+": "+r.label+(r.detail?" — "+r.detail:""));}}
console.log("\n"+pass+" passed, "+fail+" failed");
process.exit(fail?1:0);
