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
import {EXDB, LIB, exerciseLibraryReady, fillLib, exIdOf, nameOfExId, loadExDB, useUserData} from "../js/data/exercises.js";
import {fixBodyweightLogs, adoptLibrary} from "../js/engine/logfix.js";

const lib=fillLib(JSON.parse(fs.readFileSync(new URL("../exercises.json",import.meta.url),"utf8")));
for(const n of Object.keys(EXTRA))if(!lib[n])lib[n]=EXTRA[n];
/* The engine reads what an exercise is (its equipment, whether it is bodyweight) from
   the library, which the app fetches at boot: here it is handed the same file. */
const readLibrary=()=>JSON.parse(fs.readFileSync(new URL("../exercises.json",import.meta.url),"utf8"));
const loading=makeT("library loading");
const local={myEx:[{n:"My test exercise",id:"test-own-id",m:"Back",x:["Biceps"],e:"Cable",k:"strength"}]};
useUserData(()=>local);
let requests=0,release,called=[];
/* Slow/offline startup: nobody can run against an empty catalogue. The fallback still
   contains local custom entries, but it cannot mark a once-only log repair complete. */
globalThis.fetch=()=>{requests++;return new Promise(r=>{release=r;});};
const first=loadExDB(()=>called.push("first")),second=loadExDB(()=>called.push("second"));
await Promise.resolve();
loading.eq([requests,called],[1,[]],"concurrent boot consumers wait for the same request");
release({ok:false,json:async()=>({})});
await Promise.all([first,second]);
loading.eq([called,exerciseLibraryReady(),nameOfExId("test-own-id")],[["first","second"],false,"My test exercise"],"HTTP failure leaves fallback and custom exercise; callbacks fire once");
const history={profile:{weight:80},body:[],sessions:[{id:"s",date:"2026-12-01",entries:[{name:"Pushups",sets:[{w:80,r:8}]}]}]};
const saved=JSON.stringify(history);
loading.eq([fixBodyweightLogs(history),JSON.stringify(history)],[null,saved],"partial catalogue cannot mark a once-only history repair done");
const ownBefore=JSON.stringify(local);
loading.eq([adoptLibrary(local).names,JSON.stringify(local)],[[],ownBefore],"partial catalogue cannot adopt someone's own exercise");
globalThis.fetch=async()=>{requests++;return {ok:true,json:async()=>({broken:null})};};
await loadExDB();
loading.eq([requests,exerciseLibraryReady(),nameOfExId("test-own-id")],[2,false,"My test exercise"],"malformed data leaves the fallback and allows another retry");
/* The profile can change while a retry is pending. Rebuild from the current profile,
   not the one from which the original request came. */
globalThis.fetch=async()=>{requests++;return {ok:true,json:async()=>{local.myEx.length=0;return readLibrary();}};};
let threw=0,other=0;
const failedCallback=loadExDB(()=>{threw++;throw Error("test consumer");}).catch(()=>{});
const successfulCallback=loadExDB(()=>{other++;});
await Promise.all([failedCallback,successfulCallback]);
loading.eq([requests,threw,other,exerciseLibraryReady()],[3,1,1,true],"consumer error neither discards the full library nor repeats callbacks");
loading.eq([nameOfExId(exIdOf("Pullups")),nameOfExId("test-own-id"),LIB.filter(l=>l[0]==="My test exercise").length],["Pullups",null,0],"retry keeps built-in IDs and does not leak the previous profile exercise");
loading.eq([fixBodyweightLogs(history)?.changed,history.sessions[0].entries[0].sets[0].w],[1,0],"the existing history repair can run once the full catalogue arrives");
let immediate=false;loadExDB(()=>{immediate=true;});loading.eq([requests,immediate],[3,true],"warm catalogue is reused synchronously without another download");
loading.eq(Object.keys(EXDB).length,Object.keys(lib).length,"full catalogue matches the shipped records after retry");
/* Continue the ordinary engine suite against the full catalogue, no custom fixture. */
useUserData(()=>({}));
globalThis.fetch=async()=>({json:async()=>readLibrary()});

const files=["engine/test/cover","engine/test/solve","engine/test/answers","engine/test/body","engine/test/retarget","engine/test/intake","engine/test/lifts","engine/test/figures","engine/test/needs","engine/test/run","engine/test/tiles","engine/test/planshare","data/test/movement","data/test/parts","data/test/activities","data/test/bodymap","data/test/mannequin","data/test/roles","data/test/collide","data/test/motion","data/test/ex/Romanian_Deadlift","data/test/ex/Pullups","data/test/ex/Incline_Dumbbell_Press","data/test/ex/Seated_Leg_Curl","test/schema", "engine/test/inbody", "engine/test/smart", "engine/test/faq", "engine/test/build", "engine/test/habits", "engine/test/conditions", "engine/test/corrective", "engine/test/warm", "engine/test/phase", "engine/test/zones", "engine/test/sun", "engine/test/head", "engine/test/dayfuel", "engine/test/routes","engine/test/eaten","engine/test/busy", "data/test/approved", "engine/test/mealstyle", "engine/test/watch", "engine/test/birth", "engine/test/reason", "engine/test/cando", "engine/test/learn", "engine/test/goalring"];
let pass=0,fail=0;
for(const r of loading.results){if(r.pass)pass++;else fail++;console.log((r.pass?"PASS ":"FAIL ")+"library loading: "+r.label+(r.detail?" — "+r.detail:""));}
files.push("engine/test/safer","engine/test/takeback","engine/test/instead","engine/test/team","engine/test/week","engine/test/mealmore","engine/test/foodsearch","engine/test/refit","engine/test/foodfacts","engine/test/foodsaid","engine/test/exnew","engine/test/exsearch");
for(const f of files){
  /* The food list, which the app fetches when Food is opened: for the one test that needs it, last, so
     the others still run without it. */
  if(f==="engine/test/instead"){
    globalThis.EXERCISES_WAITING=JSON.parse(fs.readFileSync(new URL("../tools/exercises-waiting.json",import.meta.url),"utf8"));
    globalThis.FOODS_WAITING=JSON.parse(fs.readFileSync(new URL("../tools/foods-waiting.json",import.meta.url),"utf8")).foods.map(f=>f.id);
    globalThis.EX_EXAM=JSON.parse(fs.readFileSync(new URL("exercise-search.json",import.meta.url),"utf8"));
    globalThis.FOOD_EXAM=JSON.parse(fs.readFileSync(new URL("food-search.json",import.meta.url),"utf8"));
    globalThis.fetch=async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL("../foods.json",import.meta.url),"utf8"))});
    const N=await import("../js/engine/nutrition.js");await new Promise(r=>N.loadFoods(r));}
  const n=f.split("/").pop();
  const mod=await import("../js/"+f+".test.js");
  const t=makeT(n);
  try{await mod.run(t,lib);if(mod.runFemale)await mod.runFemale(t);}catch(e){t.results.push({file:n,pass:false,label:"threw",detail:String(e&&e.stack||e)});}
  for(const r of t.results){
    if(r.pass)pass++;else fail++;
    console.log((r.pass?"PASS ":"FAIL ")+n+": "+r.label+(r.detail?" — "+r.detail:""));}}
console.log("\n"+pass+" passed, "+fail+" failed");
process.exit(fail?1:0);
