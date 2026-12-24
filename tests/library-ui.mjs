/* Render the real library view and exercise the Home Screen nav state without a browser.
   This does not check CSS, touch, DOM patching or the native Safari gesture; regression.mjs
   covers the interactive flows when Playwright's Chromium is installed. */
import assert from "node:assert/strict";
import fs from "node:fs";
globalThis.window={addEventListener(){},pageYOffset:0,scrollTo(){},matchMedia(){return {matches:false,addListener(){},addEventListener(){}};}};
globalThis.document={addEventListener(){},documentElement:{classList:{contains(){return false;}}},getElementById(){return null;}};
globalThis.sessionStorage={getItem(){return "1";}};
globalThis.localStorage={getItem(){return null;},setItem(){}};
const {vTrain}=await import("../js/ui/views/train.js");
const {V}=await import("../js/ui/view.js");
const State=await import("../js/state.js");
const E=await import("../js/data/exercises.js");
const N=await import("../js/ui/nav.js");
const {loadArabic}=await import("../js/i18n/dict.js");
const {muscleRoleRail}=await import("../js/ui/exfilters.js");
State.setS(State.normalize({prefs:{lang:"en",exgrid:false},favs:["Pullups"],sessions:[],myEx:[]}));
E.useUserData(()=>State.S);
globalThis.fetch=async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL("../exercises.json",import.meta.url),"utf8"))});
let passed=0;
function check(label,f){f();passed++;console.log("PASS "+label);}
function view(changes={}){Object.assign(V,{tab:"train",train:"library",exm:"Biceps",exrole:"secondary",exq:"Pullups",exe:"All",exkind:"All",exw:"all",exd:null},changes);return vTrain();}
function names(h){return [...h.matchAll(/data-k="(?:lib|lg):[^"]+"(?:><button class="excard-m")? data-exdetail="([^"]+)"/g)].map(m=>m[1]);}
check("initial library shows loading rather than a false empty result",()=>{assert.ok(view().includes('role="status">Loading…'));});
globalThis.fetch=async()=>({ok:false});
await E.loadExDB();
check("partial catalogue shows a retry action rather than pretending to be complete",()=>{const h=view();assert.ok(h.includes('data-exretry="1"'));assert.ok(h.includes("Only part of the exercise library is available."));});
globalThis.fetch=async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL("../exercises.json",import.meta.url),"utf8"))});
await E.loadExDB();
check("successful retry removes the partial state",()=>assert.ok(!view().includes('data-exretry="1"')));
check("secondary list discloses main and assisting muscles",()=>{const h=view();assert.deepEqual(names(h),["Pullups"]);assert.match(h,/Back · Secondary: Biceps/);assert.match(h,/Secondary matches use listed muscles only/);});
check("primary-only does not include exercises only assisting",()=>assert.deepEqual(names(view({exrole:"primary"})),[]));
check("either finds the assisting exercise and preserves category and gear filters",()=>{assert.deepEqual(names(view({exrole:"either",exkind:"Strength",exe:"Bodyweight"})),["Pullups"]);assert.deepEqual(names(view({exrole:"either",exkind:"Mobility"})),[]);});
check("grid uses the same matching and detail target",()=>{State.S.prefs.exgrid=true;try{const h=view();assert.deepEqual(names(h),["Pullups"]);assert.match(h,/class="excard-s">Back · Secondary: Biceps/);}finally{State.S.prefs.exgrid=false;}});
check("favourites and done before combine with role",()=>{assert.deepEqual(names(view({exw:"favs"})),["Pullups"]);assert.deepEqual(names(view({exw:"done"})),[]);});
check("role choices are not shown with all muscles selected",()=>{view({exm:"All"});assert.equal(muscleRoleRail(),"");});
await loadArabic();
check("Arabic role labels and muscle names are translated",()=>{State.S.prefs.lang="ar";try{const h=view();assert.match(h,/دور العضلة/);assert.ok(h.includes("الظهر · ثانوية: البايسبس"),"Arabic list label");assert.ok(!h.includes("Secondary matches use listed muscles only."));}finally{State.S.prefs.lang="en";}});
check("back and cancelled swipe restore the corresponding browse controls",()=>{
  N.initNav({});view({exkind:"Strength",exe:"Bodyweight"});N.pushNav();
  Object.assign(V,{train:"bodyweight",exm:"All",exrole:"primary",exe:"All",exkind:"All",exq:""});
  const cur=N.peekBack();assert.deepEqual([V.train,V.exm,V.exrole,V.exe,V.exkind,V.exq],["library","Biceps","secondary","Bodyweight","Strength","Pullups"]);
  N.cancelPeek(cur);assert.deepEqual([V.train,V.exm,V.exrole,V.exe,V.exkind,V.exq],["bodyweight","All","primary","All","All",""]);
  N.goBack();assert.deepEqual([V.train,V.exm,V.exrole,V.exe,V.exkind,V.exq],["library","Biceps","secondary","Bodyweight","Strength","Pullups"]);
});
console.log(passed+" passed, 0 failed");
