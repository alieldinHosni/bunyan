/* Bunyan regression suite — the scenarios from docs/AUDIT.md, as assertions.

   Run (from the repo root):
     python3 -m http.server 8765 &          # serve the app
     node tests/regression.mjs              # needs Playwright + Chromium

   Environment:
     BUNYAN_URL   default http://localhost:8765/index.html
     CHROMIUM     path to a Chromium binary (optional; Playwright's own otherwise)
     PW_PATH      directory to resolve "playwright" from (optional)
     ONLY         run only the tests whose names contain this (a|b for either)
     SHARD        i/n: run every n-th test from the i-th, to split the suite

   Every test starts from a fresh browser context seeded with a known profile, so the
   tests are independent and can run in any order. Exit code is the number of failures. */
import {madeTile} from "../js/engine/test/tile-fixture.js";
import {createRequire} from "module";
import fs from "fs";
const require=createRequire(process.env.PW_PATH||import.meta.url);
const {chromium}=require("playwright");

const URL_=process.env.BUNYAN_URL||"http://localhost:8765/index.html";
const iso=d=>{const x=new Date(Date.now()-d*864e5);return new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10);};

function seed(){
  const lifts=[["Barbell Bench Press - Medium Grip","Chest"],["Barbell Squat","Quads"],["Pullups","Back"]];
  const sessions=[];
  for(let d=2;d<40;d+=3)sessions.push({id:"s"+d,date:iso(d),dayName:"Seed",activeMs:45*6e4,
    entries:lifts.map(([n,m],i)=>({name:n,muscle:m,sets:[1,2,3].map(()=>({w:60+i*20,r:8,rpe:8}))}))});
  return {v:2,onboarded:true,prefs:{rpe:"last",autorest:true,sound:false,awake:false,splash:false,unit:"kg",lang:"en",anim:false,haptic:false,view:"set",warn:10,exgrid:false,
      /* The warm-up is its own screen before the first exercise; the tests about it
         turn it back on. */
      nowarm:true},
    profile:{age:30,height:180,weight:84,sex:"m",activity:1.4,goal:"gain",prog:"standard",level:"some",days:3},
    goals:{kcal:2500,p:150,c:300,f:70,water:3000,steps:9000},sessions,body:[{date:iso(3),weight:84}],days:{},
    myFoods:[],savedMeals:[],freq:{},favs:[],skip:[],userSplits:[],myEx:[]};
}

/* A test that is about a date (the month's first days, a given weekday) runs with the
   page's clock moved to it: {init:clockAt(2026,11,5)}. The clock still runs; only the
   day is another one. Without it such a test passes or fails by the day it is run on. */
function clockAt(y,m,d){return {content:"(function(){var R=Date,off=R.UTC("+y+","+(m-1)+","+d+",12)-R.now();"
  +"function D(){if(!(this instanceof D))return new R(R.now()+off).toString();"
  +"return arguments.length?new (Function.prototype.bind.apply(R,[null].concat([].slice.call(arguments))))():new R(R.now()+off);}"
  +"D.prototype=R.prototype;D.UTC=R.UTC;D.parse=R.parse;D.now=function(){return R.now()+off;};window.Date=D;})();"};}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
let fails=0,passes=0;
const PHOTO=(await import("node:fs")).readFileSync(new globalThis.URL("../img/page-home.jpg",import.meta.url));
async function open(o={}){
  const ctx=await browser.newContext(Object.assign({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:o.sw?"allow":"block"},
    o.ua?{userAgent:o.ua}:{}));
  /* The exercise photos' site, answered here: a test must not depend on the internet, and
     a photo that fails is replaced by its small picture (tests/update.mjs covers that).
     Not where the files fetched are counted: answering a request turns the browser's cache
     off, and a picture used twice is then fetched twice. */
  if(!o.counts)await ctx.route(/^https:\/\/cdn\.jsdelivr\.net\//,r=>r.fulfill({status:200,contentType:"image/jpeg",body:PHOTO}));
  /* And the street map's (js/ui/streetmap.js): one tile made by hand, wherever it is asked for. */
  if(!o.counts)await ctx.route(/^https:\/\/tiles\.openfreemap\.org\//,r=>/\/planet$/.test(r.request().url())
    ?r.fulfill({status:200,contentType:"application/json",headers:{"access-control-allow-origin":"*"},body:JSON.stringify({tiles:["https://tiles.openfreemap.org/planet/t/{z}/{x}/{y}.pbf"]})})
    :r.fulfill({status:200,contentType:"application/x-protobuf",headers:{"access-control-allow-origin":"*"},body:Buffer.from(madeTile())}));
  const db=o.db||seed();if(o.prefs)Object.assign(db.prefs,o.prefs);
  await ctx.addInitScript(([db,raw])=>{if(!localStorage.getItem("t:seeded")){
    localStorage.setItem("bunyan:profiles",JSON.stringify([{id:"me",name:"Me",owner:true}]));
    localStorage.setItem("bunyan:current",'"me"');
    localStorage.setItem("bunyan:db:me",raw!=null?raw:JSON.stringify(db));localStorage.setItem("t:seeded","1");}},[db,o.raw==null?null:o.raw]);
  if(o.blockIDB)await ctx.addInitScript(()=>{try{Object.defineProperty(window,"indexedDB",{get(){return {open(){throw new Error("blocked");}};}});}catch(e){}});
  if(o.init)await ctx.addInitScript(o.init);
  /* The page guides (js/ui/tour.js) would cover what each test taps; the guide's own
     test turns them back on. */
  if(!o.tour)await ctx.addInitScript(()=>{try{localStorage.setItem("bunyan:notour","1");}catch(e){}});
  const page=await ctx.newPage();const errs=[];
  page.on("pageerror",e=>errs.push(e.message));
  await page.goto(URL_);await page.waitForTimeout(1000);
  return {ctx,page,errs};
}
/* A muscle to bring up, as a person picks it: its row opened first when it is folded. */
/* The rows under the body figure (3.35): the figure carries data-asm too, on its muscles. */
/* 3.37: a whole muscle is its chip; a part is under "Parts of a muscle", its muscle's row opened. */
const focusTap=async(page,id)=>{const m=id.split(".")[0];
  if(id===m){await page.tap('.asfchips [data-asfm="'+m+'"]');return;}
  await page.evaluate(m=>{const o=document.querySelector('.asparts-d');if(o)o.open=true;const c=document.querySelector('.asreg [data-asm="focus|'+m+'"]'),d=c&&c.closest("details");if(d)d.open=true;},m);
  await page.tap('.asreg [data-asm="focus|'+id+'"]');};
/* 3.45: one question a screen. The screen the assessment is on, and Next until it is on one. */
const asAt=page=>page.evaluate(async()=>{const A=await import("/js/ui/views/assess.js"),V=(await import("/js/ui/view.js")).V;return A.STEPS[V.asd.step];});
async function asTo(page,st){for(let i=0;i<40;i++){if(await asAt(page)===st)return;await page.tap('[data-asnext]');await pause(page,200);}throw new Error("assessment never reached "+st+", on "+await asAt(page));}
const ev=(page,expr)=>page.evaluate(async e=>{const S=(await import("/js/state.js")).S;const V=(await import("/js/ui/view.js")).V;return eval(e);},expr);
const pause=(page,ms=300)=>page.waitForTimeout(ms);
/* The dock as a thumb taps it. page.tap first scrolls its target into view, and for a
   fixed bar that can scroll the page — which, since the dock moves out of the way of
   scrolling, takes the target away mid-tap. A finger scrolls nothing. */
/* Training's week rail to a day: a page of weeks forward or back if the day is not in the
   week shown, then the day itself. */
async function railTo(page,iso){
  for(let i=0;i<6&&!(await page.$('.wkr [data-wkday="'+iso+'"]'));i++){
    const first=await page.$eval('.wkr [data-wkday]',b=>b.getAttribute("data-wkday"));
    /* No arrows on screen (the row swipes); the screen reader's buttons page it. */
    await page.$eval('.wkr [data-wkpage="'+(iso<first?-1:1)+'"]',b=>b.click());await page.waitForTimeout(250);}
  await page.tap('.wkr [data-wkday="'+iso+'"]');await page.waitForTimeout(300);}
/* What the meal plan's three dots hold: open them, then tap one. */
async function planMenu(page,sel){await page.tap('#app .fs-dots');await page.waitForTimeout(450);if(sel){await page.tap('#sheet '+sel);await page.waitForTimeout(450);}}
async function tapTab(page,tab){
  /* Settings have their own page behind Profile's gear (3.75). */
  if(tab==="settings"){await tapTab(page,"profile");await page.waitForTimeout(200);await page.tap('.dhead [data-pset]');await page.waitForTimeout(250);return;}
  /* Profile is not on the dock: it opens from the person at the top right of Training. */
  if(tab==="profile"){await tapTab(page,"train");await page.waitForTimeout(150);await page.evaluate(()=>window.scrollTo(0,0));
    await page.tap('.hacts .havatar');await page.waitForTimeout(60);return;}
  /* Scrolling down puts the dock away (nav.dhid): as a thumb would, scroll up a little
     to bring it back before tapping it. */
  if(await page.evaluate(()=>document.getElementById("nav").classList.contains("dhid"))){
    await page.evaluate(()=>window.scrollBy(0,-40));await page.waitForTimeout(450);}
  const b=await (await page.$('nav [data-tab="'+tab+'"]')).boundingBox();
  if(!b||b.y>=page.viewportSize().height)throw new Error("the dock is out of view");
  await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await page.waitForTimeout(60);}
/* Coach, at a section ("train", "food", "ai") and the view inside it. */
/* Planning lives in Training and Food now (3 Nov): sec "train" is Training's plan page,
   "food" Food's, anything else the Coach page. The way in is the tab's own card. */
async function coach(page,sec,sub){
  if(sec==="train"||sec==="food"){
    await tapTab(page,sec);await page.waitForTimeout(200);
    const attr=sec==="train"?"tplan":"fplan",first=sec==="train"?"program":"plan";
    /* The live page, once nothing is still sliding: a still copy of a page in motion
       carries the same markup (and id), and a tap aimed at it waits for it to go. */
    for(let i=0;i<30&&(await page.evaluate(()=>!!document.querySelector(".stillcopy")));i++)await page.waitForTimeout(40);
    const card=await page.$('#app:not(.stillcopy) [data-'+attr+'="'+first+'"]');
    /* The plan cards sit last on their pages (4 Nov), where the dock or a toast can be
       over them on a short page: the way in, clicked (a tap would wait for them to go). */
    if(card){await card.evaluate(e=>{e.scrollIntoView({block:"center"});e.click();});}
    else await page.evaluate(async([a,f])=>{const v=await import("/js/ui/view.js");if(a==="tplan"){v.V.train="plan";v.V.tplan=f;}else v.V.fplan=f;(await import("/js/ui/render.js")).render();},[attr,first]);
    await page.waitForTimeout(250);
    /* Exercises is its own tab again (3.38): the library. */
    /* Daily goals is on the meal plan since 4 Nov: the goal's card is its first thing. */
    if(sec==="food"&&sub==="targets")sub="plan";
    /* My foods is a page behind the meal plan's star now (4 Nov), not a tab. */
    if(sec==="food"&&sub==="foods"){await planMenu(page,'[data-myfoods]');
      for(let i=0;i<40&&!(await page.evaluate(async()=>{const m=await import("/js/ui/view.js");return m.V.fplan==="foods"&&!document.querySelector(".stillcopy");}));i++)await page.waitForTimeout(50);
      await page.waitForTimeout(100);sub=first;}
    /* A tab tap slides, and the tab is drawn once it lands (exswipe.js slideTab). */
    if(sub&&sub!==first){await page.tap('.psecs [data-'+attr+'="'+sub+'"]');
      for(let i=0;i<40&&!(await page.evaluate(async([a,v])=>{const m=await import("/js/ui/view.js");return m.V[a]===v&&!document.querySelector(".stillcopy");},[attr,sub]));i++)await page.waitForTimeout(50);
      await page.waitForTimeout(100);}
    return;}
  await tapTab(page,"coach");await page.waitForTimeout(200);}
/* The conversation opens from the floating Coach only. With q, that question is asked. */
/* The last answer, once it is there: its parts load on the first question, and a busy machine
   can take longer than a fixed pause. */
async function answered(page){await page.waitForFunction(()=>{const x=[...document.querySelectorAll(".chat-x")].pop();return !!(x&&x.querySelector(".chat-a")&&!document.querySelector(".chat-typing"));},null,{timeout:10000});}
async function openChat(page,q){
  await coach(page);await page.tap('#cfab .cfab');await page.waitForSelector("#chatq",{timeout:10000});await page.waitForTimeout(400);
  if(q){await page.evaluate(async q=>{const c=await import("/js/ui/views/chat.js");document.getElementById("chatq").value=(await import("/js/i18n/dict.js")).t(c.ASK[q]);},q);
    await page.press('#chatq','Enter');await page.waitForTimeout(400);}}
/* Start asks how you feel first (WP-3, sheets.js "ready"): Skip, unless a test answers it. */
async function skipReady(page,v=0){for(let i=0;i<10&&!(await page.$('#sheet [data-readygo]'));i++)await pause(page,60);
  if(await page.$('#sheet [data-readygo]')){await page.tap('#sheet [data-readygo="'+v+'"]');await pause(page,400);}}
async function startWorkout(page){await tapTab(page,"train");await pause(page);await page.tap('[data-startday]');await pause(page,300);await skipReady(page);}
/* The live workout has no dock: its ✕ and Save and exit are the way to the other tabs,
   and the session carries on (Resume card on Train, the workout bar elsewhere). */
/* Finishing before the last exercise: the close button's Finish workout (owner, 27 Oct). */
/* 3.37: the workout's header has Finish, and ⌄ puts it away (no question). */
async function finishEarly(page){await menu(page,'[data-sessfinish]');await pause(page);}
/* What the one-exercise view keeps in ⋯ (the page before 4.11 had it on screen), and a set's own sheet,
   from its circle. */
async function menu(page,sel){await page.tap('#app [data-sessmore]');await pause(page,450);await page.tap('#sheet '+sel);}
async function setSheet(page,i,sel){await page.tap('#app [data-fwset="'+i+'"]');await pause(page,450);if(sel)await page.tap('#sheet '+sel);}
async function leaveWorkout(page){await page.tap('[data-sessmin]');await pause(page,400);}
/* ONLY=<text> runs just the tests whose names contain it; ONLY=<a>|<b> runs either.
   SHARD=<i>/<n> runs every n-th test from the i-th (1-based): the suite split over n
   machines, as GitHub runs it (.github/workflows/tests.yml). */
const ONLY=(process.env.ONLY||"").split("|").filter(Boolean);
const SHARD=(/^(\d+)\/(\d+)$/.exec(process.env.SHARD||"")||[]).slice(1).map(Number);
let seen=0;
async function test(name,fn,o){
  if(ONLY.length&&!ONLY.some(x=>name.indexOf(x)>=0))return;
  if(SHARD.length===2&&SHARD[1]>1&&(seen++%SHARD[1])!==SHARD[0]-1)return;
  /* A test that fails while the day changes under it (it began before midnight and ended
     after: what it logged for "today" became yesterday's) is run once more, on the new
     day. Only then: the date at its start and at its end must differ. */
  for(let go=0;go<2;go++){
    const day=new Date().toDateString(),env=await open(o);let err=null;
    try{await fn(env.page,env);if(env.errs.length)throw new Error("page errors: "+env.errs.join(" | "));}
    catch(e){err=e;}
    finally{await env.ctx.close();}
    if(!err){passes++;console.log("PASS",name);return;}
    if(go===0&&new Date().toDateString()!==day){console.log("AGAIN",name,"— the date changed during it:",err.message.slice(0,120));continue;}
    fails++;console.log("FAIL",name,"—",err.message);return;}
}
function eq(a,b,msg){if(JSON.stringify(a)!==JSON.stringify(b))throw new Error((msg||"")+" expected "+JSON.stringify(b)+", got "+JSON.stringify(a));}

await test("Active program visual check",async page=>{
  for(const lang of ["en","ar"]){
    await page.setViewportSize({width:lang==="ar"?360:390,height:844});
    await page.evaluate(async lang=>{
      const state=await import("/js/state.js"),{V}=await import("/js/ui/view.js");
      state.S.prefs.lang=lang;
      await (await import("/js/i18n/dict.js")).loadArabic();
      (await import("/js/i18n/exnames.js")).applyLang();
      V.tab="train";V.train="plan";V.tplan="program";
      state.split().schedule="cycle";
      (await import("/js/ui/render.js")).render();window.scrollTo(0,0);
    },lang);
    await pause(page,650);
    const shot=async name=>{if(process.env.PLAN_SHOTS)await page.screenshot({path:"review/"+lang+"-"+name+".png"});};
    await shot("program");
    eq(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,"no horizontal overflow");
    await page.tap(".program-schedule");await pause(page,500);await shot("schedule");
    const ids=()=>page.$$eval(".program-slots [data-rowid]",els=>els.map(e=>e.dataset.rowid));
    const before=await ids();
    if(before.length<2)throw new Error("missing cycle");
    await page.locator(".program-slots [data-grip]").first().press("ArrowDown");await pause(page,300);
    eq((await ids())[1],before[0],"move down");
    await page.tap(".toast-undo");await pause(page,400);eq(await ids(),before,"undo");
    await page.tap("#sheet .program-slots + .btn");await pause(page,400);
  }
});
await test("backup → restore round trip",async page=>{
  const n=await ev(page,"S.sessions.length");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("backup");});await pause(page);
  const txt=await page.$eval('#bk',e=>e.value);
  await page.evaluate(async()=>{const s=await import("/js/state.js");s.S.sessions.length=0;s.saveDB();(await import("/js/ui/actions.js")).openSheet("restore");});await pause(page);
  await page.fill('#rs',txt);await page.tap('[data-dorestore]');await pause(page);await page.tap('[data-confirmok]');await pause(page,1000);
  eq(await ev(page,"S.sessions.length"),n,"sessions");
});
await test("junk is not accepted as a backup",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("restore");});await pause(page);
  await page.fill('#rs','{"hello":1}');await page.tap('[data-dorestore]');await pause(page);
  eq(await ev(page,"V.sheet"),"restore","still on restore");
});
await test("double tap on ✓ logs exactly one set",async page=>{
  await startWorkout(page);await page.fill('#in_r','8');
  const b=await (await page.$('[data-logset]')).boundingBox();
  await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);await pause(page);
  eq(await ev(page,"S.active.entries[0].sets.length"),1);
},{prefs:{autorest:false}});
await test("Complete set, with haptics: a label around a hidden native switch, one focusable control announced as a button; a tap, Enter or Space logs one set and leaves it off; haptics off is the plain button",async page=>{
  await startWorkout(page);await page.fill('#in_r','8');
  const shape=await page.evaluate(()=>{const l=document.querySelector('.sess [data-logset]'),i=l&&l.querySelector('input');
    return l?[l.tagName,i&&i.type,i&&i.hasAttribute("switch"),i&&i.getAttribute("role"),i&&i.getAttribute("aria-label"),
      [...l.querySelectorAll(":scope>span")].every(s=>s.getAttribute("aria-hidden")==="true"),getComputedStyle(i).position,l.querySelectorAll("button,[tabindex]").length]:null;});
  eq(shape,["LABEL","checkbox",true,"button","Complete set 1",true,"absolute",0],"the label, its hidden switch as the one control");
  const n=()=>ev(page,"S.active.entries[0].sets.length");
  const back=async()=>{await page.waitForSelector('.sess label[data-logset] input',{timeout:4000,state:"attached"});};
  await page.tap('.sess [data-logset]');await pause(page,300);
  eq([await n(),await page.evaluate(()=>{const i=document.querySelector('.sess .hapt-in');return i?i.checked:false;})],[1,false],"a tap logs one set; the switch is off again");
  await back();await page.fill('#in_r','8');
  await page.focus('.sess [data-logset] .hapt-in');await page.keyboard.press("Enter");await pause(page,300);
  eq(await n(),2,"Enter logs one");
  await back();
  /* Haptics off in Settings: the plain button, as before; back on, the switch again. */
  const hap=on=>page.evaluate(async v=>{const st=await import("/js/state.js");st.S.prefs.haptic=v;st.saveDB();(await import("/js/ui/render.js")).render();},on);
  await hap(false);
  eq(await page.evaluate(()=>[!!document.querySelector('.sess button[data-logset]'),document.querySelectorAll('.sess .hapt-in').length]),[true,0],"haptics off: the plain button, no switch");
  await hap(true);await back();await page.fill('#in_r','8');
  await page.focus('.sess [data-logset] .hapt-in');await page.keyboard.press(" ");await pause(page,300);
  eq(await n(),3,"Space logs one");
},{prefs:{autorest:false,haptic:true}});
await test("Ticks across the app: a setting's switch is the native switch, checked as the setting, one tap one change; an RPE chip, Start workout and the week's day each act once; nothing ticks with haptics off",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("set_training");});await pause(page,600);
  const sw=()=>page.$eval('#sheet [data-toggle="nowarm"]',e=>{const i=e.querySelector("input");return [e.tagName,i.type,i.hasAttribute("switch"),i.getAttribute("role"),i.checked];});
  const was=await ev(page,"!!S.prefs.nowarm");
  eq(await sw(),["LABEL","checkbox",true,null,!was],"the warm-up setting: a native switch, checked as the setting");
  await page.tap('#sheet [data-toggle="nowarm"]');await pause(page,400);
  eq([await ev(page,"!!S.prefs.nowarm"),(await sw())[4]],[!was,was],"one tap: one change, and the switch says so");
  await page.focus('#sheet [data-toggle="nowarm"] input');await page.keyboard.press(" ");await pause(page,400);
  eq([await ev(page,"!!S.prefs.nowarm"),(await sw())[4]],[was,!was],"Space: back again");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,500);
  /* The week's day and Start workout. */
  await tapTab(page,"train");await pause(page,400);
  const other=await page.$eval(".wkr .wkr-d:not(.sel)",b=>b.getAttribute("data-wkday"));
  await page.tap('.wkr [data-wkday="'+other+'"]');await pause(page,400);
  eq(await ev(page,"V.tdate"),other,"the day picked");
  await page.tap(".wkr-today");await pause(page,400);
  eq(await page.$eval('.tdc [data-startday]',e=>e.tagName),"LABEL");
  await page.tap('.tdc [data-startday]');await pause(page,600);await skipReady(page);
  eq(await ev(page,"[!!S.active,S.active&&S.active.entries.reduce((n,e)=>n+e.sets.length,0)]"),[true,0],"the workout started, nothing logged");
  await page.fill('#in_r','8');await page.tap('.sess [data-logset]');await pause(page,900);
  const r=await page.$('.sess .rpeask [data-rpeset$=":8"]');
  if(r){await r.tap();await pause(page,300);eq(await ev(page,"S.active.entries[0].sets[0].rpe"),8,"the RPE chip, once");}
  /* Off: every one of them is a plain button again. */
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.haptic=false;st.saveDB();(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq(await page.$$eval('#app .hapt-in',a=>a.length),0,"no switches with haptics off");
},{prefs:{autorest:true,haptic:true,rpe:"every"}});
await test("removing a set offers undo, and undo restores it",async page=>{
  await startWorkout(page);await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  await setSheet(page,0,'[data-unlog="0"]');await pause(page);eq(await ev(page,"S.active.entries[0].sets.length"),0,"removed");
  await page.tap('.toast-undo');await pause(page);eq(await ev(page,"S.active.entries[0].sets.length"),1,"restored");
},{prefs:{autorest:false}});
await test("replacing an exercise with a logged set asks; Keep keeps it, with the new one next",async page=>{
  await startWorkout(page);await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  const name=await ev(page,"S.active.entries[0].name"),n=await ev(page,"S.active.entries.length");
  await menu(page,'[data-swap]');await pause(page,500);
  const pick=await page.$eval('#sheet [data-pickex]',e=>e.getAttribute("data-pickex"));
  await page.tap('#sheet [data-pickex]');await pause(page);
  if(!(await page.$('#sheet .cf-alt.bad')))throw new Error("no keep-or-delete choice");
  await page.tap('#sheet [data-confirmok]');await pause(page);
  eq(await ev(page,"[S.active.entries.length,S.active.entries[0].name,S.active.entries[0].sets.length,S.active.entries[1].name,V.logIdx]"),[n+1,name,1,pick,1]);
},{prefs:{autorest:false}});
await test("…or replaces it in place and deletes the set, keeping the plan as it was",async page=>{
  await startWorkout(page);await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  const n=await ev(page,"S.active.entries.length"),plan=await ev(page,"JSON.stringify(S.active.splitId)");
  await menu(page,'[data-swap]');await pause(page,500);
  const pick=await page.$eval('#sheet [data-pickex]',e=>e.getAttribute("data-pickex"));
  await page.tap('#sheet [data-pickex]');await pause(page);await page.tap('#sheet [data-confirmalt]');await pause(page);
  eq(await ev(page,"[S.active.entries.length,S.active.entries[0].name,S.active.entries[0].sets.length,V.logIdx,!!V.sheet]"),[n,pick,0,0,false]);
},{prefs:{autorest:false}});
await test("an exercise leaves today's workout at once with Undo, or after asking when it has sets; the program keeps it",async page=>{
  await startWorkout(page);
  const before=await ev(page,"S.active.entries.map(e=>e.name)");
  const planned=await page.evaluate(async()=>{const m=await import("/js/state.js");return m.dayOf(m.S.active.dayId).ex.length;});
  const rm=async()=>{await page.tap('[data-sessmore]');await pause(page);await page.tap('#sheet [data-rmlive]');await pause(page);};
  await rm();
  eq(await ev(page,"S.active.entries.map(e=>e.name)"),before.slice(1),"removed at once");
  await page.tap('.toast-undo');await pause(page);
  eq(await ev(page,"S.active.entries.map(e=>e.name)"),before,"Undo puts it back");
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  await rm();
  if(!(await page.$('#sheet .cf.bad')))throw new Error("no red confirm for an exercise with sets");
  await page.tap('#sheet [data-confirmok]');await pause(page);
  eq(await ev(page,"[S.active.entries.length,S.active.entries[0].name,V.logIdx]"),[before.length-1,before[1],0],"removed with its set");
  eq(await page.evaluate(async()=>{const m=await import("/js/state.js");return m.dayOf(m.S.active.dayId).ex.length;}),planned,"the program is untouched");
  /* The last one standing cannot be removed: that is Discard. */
  for(let i=0;i<before.length-2;i++)await rm();
  eq(await ev(page,"S.active.entries.length"),1);
  await page.tap('[data-sessmore]');await pause(page);
  if(await page.$('[data-rmlive]'))throw new Error("Remove offered on the only exercise left");
},{prefs:{autorest:false}});
await test("an exercise can be added to today's workout, at the end, with Undo",async page=>{
  await startWorkout(page);
  const n=await ev(page,"S.active.entries.length");
  if(await page.$('#app [data-addlive]'))throw new Error("Add exercise is under the sets again");
  /* From today's list, the title's ⌄. */
  await page.tap('[data-exlist]');await pause(page,400);
  await page.tap('#sheet [data-addlive]');await pause(page,500);
  eq(await page.$eval('#sheet h2',e=>e.textContent),"Add exercises");
  /* Ticked, then added together (3.72); a second tap unticks. */
  if(await page.$('#sheet [data-addpicked]'))throw new Error("Add offered with nothing ticked");
  const pick=await page.$$eval('#sheet [data-pickex]',a=>a.slice(0,3).map(e=>e.getAttribute("data-pickex")));
  for(const x of [...pick,pick[1]]){await page.tap('#sheet [data-pickex="'+x+'"]');await pause(page,150);}
  eq(await page.$eval('#sheet [data-addpicked]',e=>e.textContent.trim()),"Add 2 exercises");
  eq(await page.$eval('#sheet [data-pickex="'+pick[1]+'"]',e=>e.getAttribute("aria-pressed")),"false","unticked");
  await page.tap('#sheet [data-addpicked]');await pause(page);
  const dz=await page.evaluate(async x=>(await import("/js/engine/plan.js")).doseFor(x).sets>=2,pick[0]);
  eq([await ev(page,"[S.active.entries.length,S.active.entries.slice(-2).map(e=>e.name),V.logIdx,!!V.sheet]"),dz,await ev(page,"S.active.entries.slice(-2).every(e=>e.live&&e.planned.sets>=2&&e.planned.lo>0&&e.rest>0)")],
    [[n+2,[pick[0],pick[2]],0,false],true,true],"both at the end, each with a dose");
  await page.tap('.toast-undo');await pause(page);
  eq(await ev(page,"S.active.entries.length"),n,"Undo takes it out");
},{prefs:{autorest:false}});
/* 3.72: the workout as a list (js/ui/worklist.js), the same workout as the one-exercise view. */
await test("List view: every exercise on one page, a set logged in its row, the same workout in both views",async page=>{
  await startWorkout(page);
  const n=await ev(page,"S.active.entries.length");
  await page.fill('#in_w','62.5');
  await menu(page,'[data-wkview="list"]');await pause(page,400);
  eq(await page.$$eval('.wkl-x',a=>a.length),n,"a card for each");
  eq([await page.inputValue('#in_w'),await page.$$eval('.wkl-x.open',a=>a.length)],["62.5",1],"what was typed is still there, one open");
  await page.fill('#in_r','9');await page.tap('#app [data-logset]');await pause(page,900);
  eq(await ev(page,"[S.active.entries[0].sets[0].w,S.active.entries[0].sets[0].r]"),[62.5,9]);
  /* A later set given its numbers ahead of time keeps them when its turn comes, in both views. */
  await page.fill('#pre_w_2','70');await page.dispatchEvent('#pre_w_2','change');await pause(page,200);
  await page.tap('#app [data-logset]');await pause(page,900);
  eq([await page.inputValue('#in_w'),await page.inputValue('#in_r')],["70","9"],"typed ahead, the reps follow the set before");
  await menu(page,'[data-wkview="focus"]');await pause(page,400);
  eq([await page.inputValue('#in_w'),await page.$$eval('.fw-set.did',a=>a.length),await page.$('.wkl-x')],["70",2,null],"back to one exercise");
  eq(await ev(page,"[S.prefs.wkview,S.active.view]"),["focus","focus"],"the choice is kept");
  await menu(page,'[data-wkview="list"]');await pause(page,400);
  /* A logged set, undone from its tick; a row taken off and put back. */
  await page.tap('[data-unlog="1"]');await pause(page,400);
  eq(await ev(page,"S.active.entries[0].sets.length"),1,"taken back");
  const rows=()=>page.$$eval('.wkl-r:not(.wkl-h)',a=>a.length);const r0=await rows();
  await page.tap('.wkl-rows [data-addrow]');await pause(page,300);eq(await rows(),r0+1);
  await page.tap('.wkl-rows [data-delset]');await pause(page,500);eq(await rows(),r0);
},{prefs:{autorest:false,rpe:"off"}});
await test("List view: opening another exercise keeps it under the finger, a tap folds it, its menu is about it",async page=>{
  await startWorkout(page);await menu(page,'[data-wkview="list"]');await pause(page,400);
  const top=()=>page.$eval('[data-lvopen="1"]',e=>Math.round(e.getBoundingClientRect().top));
  await page.evaluate(()=>window.scrollTo(0,200));await pause(page,200);
  const y=await top();await page.tap('[data-lvopen="1"]');await pause(page,400);
  const y2=await top(),hd=await page.$eval('.ss-top',e=>e.getBoundingClientRect().bottom);
  if(y2<hd-1||y2>y+4)throw new Error("the row moved away: "+y+" to "+y2);
  eq(await ev(page,"V.logIdx"),1);
  await page.tap('[data-lvopen="1"]');await pause(page,300);
  eq(await page.$$eval('.wkl-x.open',a=>a.length),0,"folded");
  await page.tap('[data-lvopen="0"]');await pause(page,400);await page.tap('[data-lvmore="0"]');await pause(page,400);
  eq(await ev(page,"[V.sheet,V.logIdx]"),["sessmore",0]);
  if(!(await page.$('#sheet [data-rmlive]')))throw new Error("no Remove");
  /* Nothing wider than the phone, in Arabic too. */
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.lang="ar";(await import("/js/ui/actions.js")).closeSheet();});await pause(page,500);
  eq(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,"fits in Arabic");
},{prefs:{autorest:false}});
await test("List view, one movement (owner, 26 Dec: smooth, not jumping around and bouncing): opening, closing and going from one to another, no row turns back, none drifts from the next, a name stays in its row, nothing inside moves on its own; the page scrolls only to show what would not fit, and with the heights",async page=>{
  await startWorkout(page);
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,S=(await import("/js/state.js")).S;S.active.view="list";V.lvShut=true;(await import("/js/ui/render.js")).render();window.scrollTo(0,0);});await pause(page,900);
  /* Every frame of it: where each row, its name and the page are. */
  const watch=i=>page.evaluate(i=>new Promise(done=>{const F=[],X=()=>[...document.querySelectorAll("#app .wkl-x")];let end=0,own=[];
    const see=()=>{const x=X();F.push({y:scrollY,t:x.map(e=>e.getBoundingClientRect().top),b:x.map(e=>e.getBoundingClientRect().bottom),n:x.map(e=>e.querySelector(".wkl-go b").getBoundingClientRect().top)});
      if(!end&&F.length>2&&!document.getAnimations().some(a=>a.id==="glide"&&a.playState==="running"))end=F.length+3;if(end&&F.length>=end)done({F,own});else requestAnimationFrame(see);};
    see();X()[i].querySelector(".wkl-go").click();
    own=document.getAnimations().filter(a=>a.playState==="running"&&a.animationName&&a.effect.target.closest(".wkl-x")).map(a=>a.animationName);requestAnimationFrame(see);}),i);
  const read=(r,i)=>{const F=r.F,turns=v=>{let d=0,n=0;for(let k=1;k<v.length;k++){const s=v[k]-v[k-1];if(Math.abs(s)>1){if(d&&Math.sign(s)!==d)n++;d=Math.sign(s);}}return n;};
    const L=F[F.length-1];return {turns:Math.max(...F[0].t.map((_,j)=>turns(F.map(f=>f.t[j]))),turns(F.map(f=>f.y))),
      gaps:F.every(f=>f.t.every((t,j)=>!j||Math.abs(t-f.b[j-1])<1)),names:F.every(f=>f.n.every((n,j)=>Math.abs((n-f.t[j])-(F[0].n[j]-F[0].t[j]))<1.01)),own:r.own,
      seen:L.b[i]<=852||L.t[i]<=80,frames:F.length>6};};
  const good={turns:0,gaps:true,names:true,own:[],seen:true,frames:true},n=await page.$$eval("#app .wkl-x",a=>a.length);
  await page.setViewportSize({width:393,height:852});await pause(page,300);
  for(const [what,i] of [["opened",1],["another below",3],["one above",0],["closed",0],["the last, below the fold",n-1],["and closed",n-1]]){eq(read(await watch(i),i),good,what);await pause(page,150);}
},{prefs:{autorest:false,anim:true}});
await test("List view (owner, 26 Dec): the first line of ⋯, named so, and Focus view the way back; the one-exercise view's header; a folded exercise shows its sets as dots; the last set done brings Finish; it stays the choice for the next workout",async page=>{
  await startWorkout(page);await page.tap('#app [data-sessmore]');await pause(page,450);
  eq(await page.$eval('#sheet .list .item',b=>[b.getAttribute("data-wkview"),b.querySelector("span:nth-child(2)").textContent]),["list","List view"],"first in the menu");
  await page.tap('#sheet [data-wkview="list"]');await pause(page,500);
  eq(await page.evaluate(()=>[!!document.querySelector("#app .fw-top .fw-segs"),document.querySelectorAll("#app .ss-title,#app .wkl [data-wkview]").length]),[true,0],"one header for both views");
  await page.tap('#app [data-logset]');await pause(page,900);await page.tap('[data-lvopen="1"]');await pause(page,700);
  eq(await page.$eval('.wkl-x .wkl-dots',e=>[e.querySelectorAll("i.did").length,e.querySelectorAll("i").length>1]),[1,true],"one of its sets done");
  eq(await page.$$eval('#app .wkl-end .fs-go',a=>a.length),0,"finishing is a quiet line until then");
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,P=(await import("/js/ui/views/session.js")).rowsFor;S.active.entries.forEach(e=>{while(e.sets.length<P(e))e.sets.push({w:20,r:8});});(await import("/js/ui/render.js")).render();});await pause(page,400);
  eq(await page.$$eval('#app .wkl-end .fs-go[data-sessfinish]',a=>a.length),1,"all done: Finish workout");
  await menu(page,'[data-wkview="focus"]');await pause(page,400);if(!(await page.$('#app .fw-pane')))throw new Error("no way back");
  await menu(page,'[data-wkview="list"]');await pause(page,400);eq(await ev(page,"S.prefs.wkview"),"list","kept for the next one");
},{prefs:{autorest:false,rpe:"off"}});
await test("An empty workout: started from Another session, filled by hand, trained and saved outside the plan",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("another");});await pause(page,500);
  await page.tap('#sheet [data-startempty]');await pause(page,500);
  eq(await ev(page,"[S.active.entries.length,S.active.dayId,V.sheet]"),[0,null,null]);
  /* With nothing in it: put away, brought back, reloaded, its menu, all hold. */
  await page.tap('[data-sessmore]');await pause(page,400);
  if(await page.$('#sheet [data-rmlive], #sheet [data-hurt]'))throw new Error("an exercise's actions with no exercise");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,400);
  await page.tap('[data-sessmin]');await pause(page,600);
  if(!/No exercises yet/.test(await page.$eval('#app',e=>e.textContent)))throw new Error("Training's card does not say it is empty");
  await page.reload();await pause(page,1200);
  eq(await page.$$eval('.wkl-0 [data-addlive]',a=>a.length),1,"still there after a reload");
  await page.tap('.wkl-0 [data-addlive]');await pause(page,500);
  await page.tap('#sheet [data-pickex="Barbell Squat"]');await pause(page,200);await page.tap('#sheet [data-pickex="Pullups"]');await pause(page,200);
  await page.tap('#sheet [data-addpicked]');await pause(page,500);
  eq(await ev(page,"[S.active.entries.map(e=>e.name),V.logIdx]"),[["Barbell Squat","Pullups"],0]);
  await page.tap('#app [data-logset]');await pause(page,900);
  await page.tap('[data-sessfinish]');await pause(page,400);await page.tap('#sheet [data-confirmok]');await pause(page,600);
  eq(await ev(page,"[S.active,S.sessions[0].dayName,S.sessions[0].dayId,S.sessions[0].entries.length,S.sessions[0].skipped||null]"),[null,"My workout",null,1,null],"saved; nothing counted as skipped");
},{prefs:{autorest:false,rpe:"off"}});
await test("An empty workout can be filled from what's recovered",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).startEmpty();});await pause(page,500);
  const id=await ev(page,"S.active.id");
  await page.tap('.wkl-0 [data-gen]');await pause(page,600);
  eq(await page.$eval('#sheet [data-gendo]',e=>e.textContent.trim()),"Add to this workout");
  await page.tap('#sheet [data-gendo]');await pause(page,500);
  const r=await ev(page,"[S.active.id,S.active.entries.length>0,V.sheet]");
  eq(r,[id,true,null],"the same workout, filled");
});
/* 3.73: a logged workout looked back at (js/ui/daylog.js), from the calendar on. */
const pastDb=()=>{const d=seed();d.sessions=[{id:"p1",date:iso(3),dayId:null,dayName:"Upper A",activeMs:47*6e4,entries:[
    {name:"Barbell Bench Press - Medium Grip",muscle:"Chest",planned:{sets:3,lo:8,hi:12},rest:90,sets:[{w:40,r:10,wu:true},{w:60,r:10},{w:60,r:9}]},{name:"Pullups",muscle:"Back",planned:{sets:3,lo:6,hi:10},rest:90,sets:[{w:0,r:8}]}]},
  {id:"p2",date:iso(3),dayId:null,dayName:"Running",activeMs:31*6e4,entries:[{name:"Running",muscle:"Cardio",planned:{sets:1},sets:[{w:0,r:0,min:31,km:5.2,rpe:6,kcal:300}]}]},
  {id:"p0",date:iso(10),dayId:null,dayName:"Upper A",activeMs:40*6e4,entries:[{name:"Barbell Bench Press - Medium Grip",muscle:"Chest",sets:[{w:55,r:10}]}]}];return d;};
const pickDay=async(page,d)=>{await tapTab(page,"train");await pause(page,400);await page.evaluate(async x=>{const V=(await import("/js/ui/view.js")).V;V.tdate=x;(await import("/js/ui/render.js")).render();},d);await pause(page,400);};
await test("A past day: its workout on the card, its menu, and read in full; the day's other one under it",async page=>{
  await pickDay(page,iso(3));
  const c=await page.$eval(".thero2",e=>[e.dataset.state,e.querySelector(".dl-figs").textContent.replace(/\s+/g," "),e.querySelectorAll(".dl-x").length,e.querySelectorAll(".dl-row").length]);
  eq([c[0],c[2],c[3]],["done",2,1],"done, two exercises pictured, the run under it");
  if(!/47/.test(c[1])||!/1,812/.test(c[1])||!/Sets ?3/.test(c[1])||!/Records ?1/.test(c[1]))throw new Error("figures: "+c[1]);
  await page.tap(".thero2 [data-sessview]");await pause(page,500);
  eq(await page.$$eval("#sheet .dl-sets li",a=>a.map(x=>x.textContent.replace(/\s+/g," ").trim())),["W40 kg × 10","160 kg × 10","260 kg × 9","1BW × 8"],"every set, the warm-up apart");
  if(await page.$("#sheet input"))throw new Error("reading it can change it");
  await page.tap("#sheet [data-sessmenu]");await pause(page,500);
  eq(await page.$$eval("#sheet .item",a=>a.length),6);
  await page.tap("#sheet [data-sesskeep]");await pause(page,400);
  eq(await ev(page,"[S.savedW.length,S.savedW[0].entries.map(e=>e.planned.sets)]"),[1,[2,1]],"kept as it was done");
  await page.tap("#sheet [data-sessname]");await pause(page,400);await page.fill("#sheet input","Heavy push");await page.tap("#sheet [data-asksave], #sheet .btn:not(.g)");await pause(page,500);
  eq(await ev(page,"S.sessions.find(s=>s.id==='p1').dayName"),"Heavy push");
},{db:pastDb()});
await test("Do it again: the same exercises today at today's weights, outside the plan; saved ones start from Another session",async page=>{
  await pickDay(page,iso(3));await page.tap(".thero2 [data-sessmenu]");await pause(page,400);
  await page.tap("#sheet [data-sesskeep]");await pause(page,300);await page.tap("#sheet [data-sessagain]");await pause(page,600);
  eq(await ev(page,"[S.active.dayId,S.active.dayName,S.active.entries.map(e=>[e.name,e.planned.sets,e.sets.length]),V.draft.w>=60,S.sessions.length]"),
    [null,"Upper A",[["Barbell Bench Press - Medium Grip",2,0],["Pullups",1,0]],true,3]);
  await page.evaluate(async()=>{(await import("/js/state.js")).S.active=null;(await import("/js/ui/actions.js")).openSheet("another");});await pause(page,500);
  await page.tap("#sheet [data-savedgo]");await pause(page,500);
  eq(await ev(page,"[S.active.entries.length,V.sheet]"),[2,null]);
},{db:pastDb(),prefs:{nowarm:true}});
await test("Calendar: done, planned and missed say the same in the week, the month and the card; nothing is missed before the program began; history a tap away",async page=>{
  const wds=await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S,sp=st.split();sp.schedule="week";
    sp.days.filter(d=>d.ex.length).forEach((d,i)=>d.wd=i===0?[1,2,3,4,5,6,7]:[]);S.progSince={id:S.activeProgram,date:""};st.saveDB();return 1;});
  await page.evaluate(async d=>{(await import("/js/state.js")).S.progSince.date=d;},iso(5));
  await pickDay(page,iso(4));
  eq(await page.$eval('.wkr-d[data-wkday="'+iso(4)+'"]',e=>e.classList.contains("miss")),true,"week");
  eq(await page.$eval(".thero2 .klabel",e=>e.textContent),"Missed","card");
  if(!(await page.$('.thero2 [data-pastday^="'+iso(4)+'|"]')))throw new Error("no way to log it");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tcal=true;V.cal=0;(await import("/js/ui/render.js")).render();});await pause(page,600);
  const dot=async d=>page.evaluate(d=>{const e=document.querySelector('.wkr .dbday[data-dpick="'+d+'"]');return !e?"other month":(e.querySelector(".dbdot")||{className:""}).className;},d);
  for(const [d,w] of [[iso(4),"dbdot x"],[iso(3),"dbdot t"],[iso(7),""]]){const g=await dot(d);if(g!=="other month")eq(g,w,"month, "+d);}
  await pickDay(page,iso(7));eq(await page.$eval(".thero2 .klabel",e=>e.textContent),"No session","before the program: not missed");
  await page.evaluate(()=>document.querySelector(".cal-hist").click());await pause(page,500);
  eq([await ev(page,"V.tab+V.phist"),await page.$$eval("[data-sessview]",a=>a.length>0||document.querySelector("h1").textContent==="History")],["progresstrue",true]);
},{db:pastDb()});
/* 3.74: cardio as part of the plan (js/engine/cardio.js). */
await test("Cardio in the plan: on its own rest days, on the calendar, building a tenth a week; after lifting only in the time there is; undone whole",async page=>{
  const r=await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S,P=await import("/js/engine/plan.js"),C=await import("/js/engine/cardio.js"),Sc=await import("/js/engine/schedule.js"),St=await import("/js/engine/stats.js");
    const out={};Object.assign(S.profile,{goal:"lose",days:3,wd:[1,3,5],mins:60,level:"some"});S.sessions=[];
    out.none=P.generatePlan().days.some(d=>d.cardio);
    S.profile.cardio={mode:"days",name:"Walking"};P.buildPlan();const sp=st.split(),cd=sp.days.find(d=>d.cardio);
    out.days=[cd.ex[0].min*cd.wd.length,cd.wd.every(w=>[1,3,5].indexOf(w)<0),cd.ex[0].rpe,St.plannedDays()];
    P.placeCardio(sp,{mode:"days",name:"Cycling"});out.again=[sp.days.filter(d=>d.cardio).length,sp.days.find(d=>d.cardio).ex[0].name];
    P.placeCardio(sp,{mode:"after",name:"Walking",min:60});out.after=sp.days.filter(d=>d.ex.length).every(d=>P.dayMinutes(d)<=60-8+5)&&!sp.days.some(d=>d.cardio);
    P.placeCardio(sp,{mode:"none"});out.gone=!sp.days.some(d=>d.cardio||d.ex.some(e=>e.cardio));
    const ws=Sc.weekStartOf((await import("/js/util.js")).today());
    S.sessions=[1,2,3,4].map(i=>({id:"c"+i,date:Sc.addDays(ws,-7*i+1),dayName:"Running",entries:[{name:"Running",muscle:"Cardio",sets:[{w:0,r:0,min:50,rpe:8}]}]}));
    out.step=[C.eqMin("Running",50,8),C.eqMin("Walking",50,6),C.eqMin("Yoga",50,6),C.stepMin()];
    S.profile.goal="gain";S.sessions.forEach(x=>x.entries[0].sets[0].min=200);out.top=C.stepMin();return out;});
  eq(r,{none:false,days:[45,true,4,3],again:[1,"Cycling"],after:true,gone:true,step:[100,50,0,110],top:150});
});
await test("Cardio's figures (owner, 26 Dec: \"make sure this cardio concept works well, and accurately across the whole app and calculated right\"): one long week is not the usual; a steady week moves on; every page says the same; a hard GPS run counts for two",async page=>{
  const r=await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S,P=await import("/js/engine/plan.js"),C=await import("/js/engine/cardio.js"),Sc=await import("/js/engine/schedule.js"),U=await import("/js/util.js");
    const ws=Sc.weekStartOf(U.today()),wk=(a,name,rpe)=>a.map((m,i)=>m?{id:"k"+i,date:Sc.addDays(ws,-7*(i+1)+2),dayName:name||"Walking",entries:[{name:name||"Walking",muscle:"Cardio",sets:[{w:0,r:0,min:m,rpe:rpe||4}]}]}:null).filter(Boolean);
    Object.assign(S.profile,{goal:"lose",days:3,wd:[1,3,5],mins:60,level:"some"});delete S.profile.cardio;
    const aim=(a,n,e)=>{S.sessions=wk(a,n,e);return C.stepMin();},old={id:"z",date:Sc.addDays(ws,-60),dayName:"Upper",entries:[]};
    const out={one:aim([160,0,0,0],"Padel",6),steady:aim([45,45,45,45]),next:aim([50,50,45,45]),missed:aim([0,60,60,60]),top:aim([300,300,300,300]),yoga:aim([90,90,90,90],"Yoga",6)};
    S.sessions=wk([160,0,0,0],"Padel",6).concat(old);out.food=C.lately().raw;
    /* The plan's own minutes: chosen, they are the aim; not chosen, what is ready to be held is. */
    S.sessions=[];S.profile.cardio={mode:"days",name:"Walking",min:30};P.buildPlan();P.placeCardio(st.split(),S.profile.cardio);let w=C.cardioWeek();out.own=[w.aim===w.plan,w.step>=45];
    delete S.profile.cardio.min;w=C.cardioWeek();out.ready=w.aim===Math.max(w.step,w.plan);st.saveDB();
    S.sessions=[{id:"g1",date:U.today(),dayName:"Running",entries:[{name:"Running",muscle:"Cardio",sets:[{w:0,r:0,min:20,km:3.5,rpe:6,gps:1}]}]}];
    out.before=C.cardioWeek().done;return out;});
  eq(r,{one:45,steady:50,next:55,missed:65,top:250,yoga:45,food:40,own:[true,true],ready:true,before:20});
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.sessions[0].entries[0].sets[0].rpe=8;});
  eq(await page.evaluate(async()=>(await import("/js/engine/cardio.js")).cardioWeek().done),40,"said to be hard, it counts for two");
  const said=await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,R=await import("/js/ui/render.js"),w=(await import("/js/engine/cardio.js")).cardioWeek();V.fin=null;
    V.tab="train";V.train="plan";V.tplan="program";R.render();const a=document.querySelector(".cpl-n").textContent,g=document.querySelector(".cpl-s").textContent;
    V.tab="progress";V.ptab="habits";R.render();const n=[...document.querySelectorAll("#app .pgnote")].map(e=>e.textContent).find(x=>/A hard minute/.test(x))||"";
    return [a===w.done+"/"+w.aim+" min",g.includes(w.goal+" minutes a week"),n.includes(w.done+" of "+w.aim+" minutes")&&n.includes(String(w.goal))];});
  eq(said,[true,true,true],"My program and Progress say the same minutes, aim and goal");
});
await test("A match does the planned cardio (owner, 26 Dec: \"maybe I don't log the cardio but I played padel or football … would that be automatically understood?\"): the cardio day later that week is freed, and says why; on the day itself a match is it done; too little frees nothing",async page=>{
  const r=await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S,P=await import("/js/engine/plan.js"),D=await import("/js/engine/dayplan.js"),Sc=await import("/js/engine/schedule.js"),U=await import("/js/util.js"),H=await import("/js/engine/head.js"),R=await import("/js/ui/render.js"),V=(await import("/js/ui/view.js")).V;
    const now=U.today(),wd=Sc.isoWeekday(now);S.prefs.weekStart=wd;S.prefs.ws=wd;
    Object.assign(S.profile,{goal:"recomp",days:2,mins:60,level:"some"});S.sessions=[];P.buildPlan();const sp=st.split();sp.schedule="week";
    sp.days=sp.days.filter(d=>d.ex.length&&!d.cardio);sp.days.forEach(d=>{d.wd=[];d.ex=d.ex.filter(e=>e.muscle!=="Cardio");});
    const week=[...Array(7)].map((_,i)=>Sc.addDays(now,i)).filter(x=>Sc.weekStartOf(x)===Sc.weekStartOf(now)),on=week[week.length-1];
    sp.days.push({id:"cd",name:"Cardio",cardio:1,wd:[Sc.isoWeekday(on)],ex:[{id:"cx",name:"Walking",muscle:"Cardio",sets:1,lo:0,hi:0,rest:0,min:30,rpe:4,cardio:1}]});
    const out={},log=(n,m,r)=>{S.sessions=[{id:"m1",date:now,dayName:n,entries:[{name:n,muscle:"Cardio",sets:[{w:0,r:0,min:m,rpe:r}]}]}];};
    out.same=on===now;out.before=[D.planOn(sp,on).rest,(D.planOn(sp,on).day||{}).id];
    log("Padel",10,6);out.little=!!D.planOn(sp,on).rest;
    log("Padel",90,6);const p=D.planOn(sp,on);out.after=on===now?p.kind:[p.rest,p.covered&&p.covered.by,p.covered&&p.covered.done];
    sp.days.find(d=>d.id==="cd").wd=[wd];out.today=D.planOn(sp,now).kind;return out;});
  if(r.little)throw new Error("ten minutes freed the day");
  eq([r.before,r.today],[[false,"cd"],"done"],"planned, and done by the match on its day");
  eq(r.after,r.same?"done":[true,["Padel"],90],"freed later in the week, and by what");
});
await test("The coach watches the week as it goes (owner, 26 Dec: \"literally tracking the user in each and everything\"): training, food and weigh-ins that stopped, cardio ready to grow or about to fall short; one thing to do for each; nothing said without a log",async page=>{
  const r=await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S,W=await import("/js/engine/watch.js"),Sc=await import("/js/engine/schedule.js"),U=await import("/js/util.js"),H=await import("/js/engine/head.js"),P=await import("/js/engine/plan.js");
    const now=U.today(),ago=n=>Sc.addDays(now,-n),ids=()=>W.watch().map(f=>f.id),ses=a=>a.map((n,i)=>({id:"s"+i,date:ago(n),dayName:"Upper",entries:[{name:"Pushups",muscle:"Chest",sets:[{w:0,r:10}]}]}));
    const out={};Object.assign(S.profile,{goal:"lose",days:3,wd:[1,3,5],mins:60,level:"some"});S.profile.cardio={mode:"none"};S.sessions=[];S.body=[];S.days={};S.travel=null;
    out.fresh=ids();
    S.sessions=ses([9,11,13,16,18]);out.away=ids();S.sessions=ses([2,9,11,13,16]);out.back=ids();
    for(let i=5;i<13;i++)S.days[ago(i)]={meals:{Lunch:{items:[{n:"Rice",kcal:300,p:6,c:60,f:1,grams:200}]}}};out.food=ids();
    S.days[now]={meals:{Lunch:{items:[{n:"Rice",kcal:300,p:6,c:60,f:1,grams:200}]}}};out.ate=ids();
    S.body=[{date:ago(12),weight:86}];out.weigh=ids();S.body.push({date:ago(1),weight:86});out.weighed=ids();
    /* Cardio: held two weeks, ready for more; the button does it. */
    S.profile.cardio={mode:"days",name:"Walking",min:45};P.buildPlan();
    const ws=Sc.weekStartOf(now),wk=(w,m)=>({id:"c"+w,date:Sc.addDays(ws,-7*w+2),dayName:"Walking",entries:[{name:"Walking",muscle:"Cardio",sets:[{w:0,r:0,min:m,rpe:4}]}]});
    S.sessions=[wk(1,50),wk(2,50),wk(3,45)].concat(ses([2]));const up=W.watch().find(f=>f.id==="cardio-up")||null;out.up=up&&[up.fix.min,up.fix.act];
    st.saveDB();H.headFresh();out.head=!up||H.headNow().queue.concat(H.headNow().suppressed||[]).some(s=>s.id==="cardio-up");
    out.left=Math.round((Date.parse(Sc.addDays(ws,6))-Date.parse(now))/864e5);
    return out;});
  eq([r.fresh,r.away,r.back,r.food,r.ate,r.weigh,r.weighed],[[],["away"],[],["food-gap"],[],["weigh-gap"],[]],"each said while it is so, and not after");
  if(r.up)eq([r.up,r.head],[[55,"cardioup"],true],"ready for a tenth more, through the head");
  else if(r.left>2)throw new Error("held two weeks, and not offered more");
  if(r.up){await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="coach";(await import("/js/ui/render.js")).render();const b=document.createElement("button");b.dataset.pcfix="cardio-up";document.querySelector("#app").appendChild(b);b.click();});await pause(page,500);
    eq(await ev(page,"S.profile.cardio.min"),55,"and one tap puts it in the plan");}
});
await test("Cardio sheet: added from My program, shown on the week, taken back with Undo; fits a phone in Arabic; asked in the assessment",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S;Object.assign(S.profile,{goal:"lose",days:3,wd:[1,3,5],mins:60});(await import("/js/engine/plan.js")).buildPlan();
    const V=(await import("/js/ui/view.js")).V;V.tab="train";V.train="plan";V.tplan="program";(await import("/js/ui/render.js")).render();});await pause(page,500);
  await page.tap('.program-detail:has(.cpl) summary');await pause(page,300);
  await page.tap("[data-cardioset]");await pause(page,500);await page.tap('#sheet [data-cpmin="5"]');await pause(page,200);
  if(!(await page.$("#sheet .cpl-warn")))throw new Error("over the safe step, and not said");
  await page.tap('#sheet [data-cpname="Cycling"]');await pause(page,200);await page.tap("#sheet [data-cpsave]");await pause(page,500);
  eq(await ev(page,"[S.profile.cardio.mode,S.programs.find(p=>p.id===S.activeProgram).days.filter(d=>d.cardio).length]"),["days",1]);
  await page.tap(".toast-undo");await pause(page,400);
  eq(await ev(page,"[S.profile.cardio||null,S.programs.find(p=>p.id===S.activeProgram).days.filter(d=>d.cardio).length]"),[null,0],"Undo");
  await page.evaluate(async()=>{(await import("/js/state.js")).S.prefs.lang="ar";(await import("/js/ui/render.js")).render();});await pause(page,500);if(!await page.isVisible('[data-cardioset]'))await page.tap('.program-detail:has(.cpl) summary');await page.tap("[data-cardioset]");await pause(page,500);
  eq(await page.evaluate(()=>[...document.querySelectorAll("#sheet *")].every(e=>e.getBoundingClientRect().width<=innerWidth)),true);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");V.tab="coach";V.asd=A.draftFrom();V.asd.step=A.STEPS.indexOf("cardio");V.assess=true;(await import("/js/ui/render.js")).render();});await pause(page,300);
  await page.tap('[data-as="cardio|days"]');await pause(page,900);
  eq([await ev(page,"V.asd.cardio"),await asAt(page)],["days","gear"],"one tap, and on to the next question");
});
await test("A hard match counts on the legs: the reason is said on Progress, and an easy walk is not counted",async page=>{
  const r=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,U=await import("/js/util.js"),R=await import("/js/engine/recovery.js");
    S.sessions=[{id:"m",date:U.today(),dayName:"Football",activeMs:9e5,entries:[{name:"Football",muscle:"Sports",sets:[{w:0,r:0,min:90,rpe:8}]}]}];
    const a=R.muscleStatus(null,U.today()).list.map(x=>x.m),w=R.lastWork().Quads;S.sessions[0].entries[0]={name:"Walking",muscle:"Cardio",sets:[{w:0,r:0,min:90,rpe:6}]};
    return [a.slice().sort(),w.act,w.min,R.muscleStatus(null,U.today()).list.length];});
  eq(r,[["Calves","Glutes","Hamstrings","Quads"],"Football",90,0]);
});
/* 3.75: Profile's own figures and the reminders (js/ui/youpage.js). */
await test("Profile: what is left to set, one at a time and gone when done; twelve weeks by time, volume or workouts, a week said by its tap; back from Settings lands on it",async page=>{
  await tapTab(page,"profile");await pause(page,500);
  if(!/\d+% complete/.test(await page.textContent(".ypc")))throw new Error("nothing left to set?");
  const ws=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,Sc=await import("/js/engine/schedule.js"),U=await import("/js/util.js");const w=Sc.weekStartOf(U.today());
    const n=(a,b)=>S.sessions.filter(s=>s.date>=a&&(!b||s.date<b));return [n(w).length,n(Sc.addDays(w,-7),w).length,n(Sc.addDays(w,-7),w).length*45];});
  await page.tap('[data-ypk="n"]');await pause(page,200);
  eq(await page.$eval(".ypw-v b",e=>+e.textContent),ws[0],"this week");
  await page.tap('[data-ypw="10"]');await pause(page,200);
  eq(await page.evaluate(()=>[document.querySelector(".ypw h2").textContent,+document.querySelector(".ypw-v b").textContent]),["Last week",ws[1]]);
  await page.tap('[data-ypk="mins"]');await pause(page,200);
  eq(await page.$$eval(".ypw-v b",a=>a.length>1?+a[0].textContent*60+ +a[1].textContent:+a[0].textContent),ws[2],"its minutes");
  await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S;st.curProfile().name="Sam";S.profile.photo="data:image/gif;base64,R0lGODlhAQABAAAAACw=";S.profile.assessedAt="2026-01-01";S.lastBackup=1;(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq(await page.$(".ypc"),null,"all set: gone");
  await page.tap(".dhead [data-pset]");await pause(page,400);eq(await page.textContent(".dhead-t"),"Settings");
  await page.evaluate(()=>document.querySelector(".dhead button").click());await pause(page,500);
  eq(await page.textContent(".dhead-t"),"Profile","back");
});
await test("Reminders: the program's days on, each with its time, as a weekly calendar event with an alert; kept; fits in Arabic",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S;Object.assign(S.profile,{days:3,wd:[1,3,5],mins:60});(await import("/js/engine/plan.js")).buildPlan();});
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("set_remind");});await pause(page,400);
  const on=()=>page.evaluate(async()=>(await import("/js/ui/youpage.js")).remindDays().filter(d=>d.on).map(d=>d.wd).sort());
  eq(await on(),[1,3,5]);
  await page.tap('[data-remon="3"]');await pause(page,200);eq(await on(),[1,5]);
  await page.fill('[data-remat="1"]','07:15');await page.dispatchEvent('[data-remat="1"]','change');await pause(page,200);
  const f=await page.evaluate(async()=>(await import("/js/ui/youpage.js")).remindFile(60));
  eq([(f.match(/BEGIN:VEVENT/g)||[]).length,(f.match(/BEGIN:VALARM/g)||[]).length,/DTSTART:\d{8}T071500/.test(f),/BYDAY=MO/.test(f)&&/BYDAY=FR/.test(f)&&!/BYDAY=WE/.test(f),/\r\n/.test(f)],[2,2,true,true,true]);
  eq(await ev(page,"S.prefs.remind[1]"),{on:true,at:"07:15"},"kept");
  await page.evaluate(async()=>{(await import("/js/state.js")).S.prefs.lang="ar";(await import("/js/ui/render.js")).render();});await pause(page,500);
  eq(await page.$$eval("#sheet .rem",a=>a.every(r=>{const t=r.querySelector(".srow-t").getBoundingClientRect(),i=r.querySelector("input").getBoundingClientRect();return i.right<=t.left+1;})),true,"the time beside the day, not over it");
});
await test("invalid set values are rejected",async page=>{
  await startWorkout(page);
  for(const [w,r] of [["-20","5"],["99999","8"],["60","1000"],["60","0"]]){
    await page.fill('#in_w',w);await page.fill('#in_r',r);await page.tap('[data-logset]');await pause(page,800);}
  eq(await ev(page,"S.active.entries[0].sets.length"),0);
},{prefs:{autorest:false}});
await test("RPE is stored only when entered",async page=>{
  await startWorkout(page);await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  eq(await ev(page,"'rpe' in S.active.entries[0].sets[0]"),false);
},{prefs:{autorest:false,rpe:"every"}});
await test("reload keeps the exercise and the running rest",async page=>{
  await startWorkout(page);await menu(page,'[data-nextex]');await pause(page);await menu(page,'[data-nextex]');await pause(page);
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page);
  await page.reload();await pause(page,1200);
  eq(await ev(page,"[V.logIdx,V.restEnd>Date.now(),V.tab]"),[2,true,"train"]);
});
await test("finishing early asks first; nothing logged asks to discard",async page=>{
  await startWorkout(page);await finishEarly(page);
  eq(await ev(page,"[V.sheet,!!S.active]"),["confirm",true]);
},{prefs:{autorest:false}});
await test("a corrupted save is kept aside, not overwritten",async page=>{
  const keys=await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.indexOf(":corrupt:")>0).length);
  eq(keys,1);
},{raw:'{"v":2,"onboarded":true,"profile":{"age":30'});
await test("a partial save does not crash rendering",async page=>{
  for(const tab of ["food","progress","train","profile","coach"]){await tapTab(page,tab);await pause(page,200);}
},{raw:JSON.stringify({v:2,onboarded:true,prefs:{sound:false,splash:false},sessions:[],body:[]})});
await test("another open copy saving does not wipe an active workout",async (page,env)=>{
  const b=await env.ctx.newPage();await b.goto(URL_);await b.waitForTimeout(1000);
  await startWorkout(page);await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page);
  await b.evaluate(async()=>{const s=await import("/js/state.js");s.S.goals.water=2500;s.saveDB();});
  await page.reload();await pause(page,1200);
  eq(await ev(page,"!!S.active"),true);
},{prefs:{autorest:false}});
await test("plan generator keeps timed holds timed and strength on the main lift",async page=>{
  const r=await page.evaluate(async()=>{const s=(await import("/js/state.js")).S;const P=await import("/js/engine/plan.js");
    Object.assign(s.profile,{level:"advanced",goal:"strength",days:6});s.gear=null;const plan=P.buildPlan();
    const day=plan.days[0];return [day.ex[0].lo,day.ex[0].hi,day.ex[1].lo];});
  if(!(r[0]<=5&&r[1]<=6&&r[2]>=6))throw new Error("main "+r[0]+"-"+r[1]+", second "+r[2]);
  const pl=await page.evaluate(async()=>{const s=(await import("/js/state.js")).S;const P=await import("/js/engine/plan.js");
    Object.assign(s.profile,{level:"new",goal:"lose",days:3});const plan=P.buildPlan();
    const p=plan.days.flatMap(d=>d.ex).filter(e=>e.name==="Plank")[0];return p?[p.lo,p.hi]:null;});
  if(pl&&pl[0]<30)throw new Error("plank "+pl);
});
await test("a rest day follows a full-body session",async page=>{
  const r=await page.evaluate(async()=>{const s=await import("/js/state.js");const T=await import("/js/engine/dayplan.js");
    const P=(await import("/js/data/splits.js")).PRESETS().filter(p=>p.id==="fb")[0];s.addProgram(s.makeProgram(P),true);
    const a=s.split().days[0];s.S.sessions.unshift({id:"t",date:(await import("/js/util.js")).today(),dayId:a.id,dayName:a.name,entries:[]});
    const d=new Date();d.setDate(d.getDate()+1);const tom=new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
    return T.planOn(s.split(),tom).rest;});
  eq(r,true);
});

await test("tab taps do not grow the browser history",async page=>{
  const h0=await page.evaluate(()=>history.length);
  for(let i=0;i<10;i++){await coach(page,"train","programs");await page.evaluate(()=>document.querySelector('#app [data-preview]').click());await pause(page,200);await tapTab(page,"train");}
  await pause(page,500);
  const h1=await page.evaluate(()=>history.length);
  if(h1-h0>2)throw new Error("grew by "+(h1-h0));
  await page.evaluate(()=>history.back());await pause(page,400);
  /* The app's page, under either of its addresses ("/" and "/index.html" serve the same file). */
  eq(await page.evaluate(()=>/^\/(index\.html)?$/.test(location.pathname)),true,"still in the app");
});
await test("new workout entries carry a stable exercise id, and ids heal renamed names",async page=>{
  await startWorkout(page);
  const id=await ev(page,"S.active.entries[0].exId");
  if(!id)throw new Error("no exId");
  const healed=await page.evaluate(async()=>{const ex=await import("/js/data/exercises.js");const s=await import("/js/state.js");
    const e=s.S.active.entries[0],orig=e.name;e.name="Renamed";ex.reconcileExercises(s.S);return e.name===orig;});
  eq(healed,true);
});
await test("Something hurts: where, what protects that area, how often it came up lately, and the plan steered away from it with Undo; never a diagnosis",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),U=await import("/js/util.js");
    const d=new Date(U.today()+"T00:00:00");d.setDate(d.getDate()-6);const iso=new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
    st.S.sessions.push({id:"hp",date:iso,entries:[{name:"Standing Military Press",pain:true,painArea:"shoulder",sets:[{w:40,r:8}]}]});
    st.S.profile.limits=[];st.saveDB();});
  await startWorkout(page);
  await page.tap('[data-sessmore]');await pause(page);await page.tap('#sheet [data-hurt]');await pause(page);
  await page.tap('[data-hurtarea="shoulder"]');await pause(page,300);
  const note=await page.textContent('#sheet .hurt-note');
  if(!/kipping/.test(note)||!/once already in the last four weeks/.test(note))throw new Error("note: "+note);
  const had=await ev(page,"S.programs.find(p=>p.id===S.activeProgram).days.some(d=>d.ex.some(e=>/Military Press|Overhead Press|Upright Row|Dips/.test(e.name)))");
  await page.tap('[data-hurtavoid="shoulder"]');await pause(page,400);
  eq(await ev(page,"[S.profile.limits,S.programs.find(p=>p.id===S.activeProgram).days.some(d=>d.ex.some(e=>/Military Press|Overhead Press|Upright Row|Behind|Push Press|Dips/.test(e.name)))]"),[["shoulder"],false],"the area in the limits, nothing loading it left"+(had?"":" (none to swap)"));
  await page.tap('.toast-undo');await pause(page,300);
  eq(await ev(page,"S.profile.limits"),[],"Undo");
  if(!(await page.$('#sheet [data-hurtdo="skip"]'))){await page.tap('[data-sessmore]');await pause(page);await page.tap('#sheet [data-hurt]');await pause(page);await page.tap('[data-hurtarea="shoulder"]');await pause(page,300);}
  await page.tap('[data-hurtdo="skip"]');await pause(page,300);
  eq(await ev(page,"S.active.entries.some(e=>e.painArea==='shoulder')"),true,"the area kept with the flag");
});
await test("readiness, pain flag and session effort are kept with the workout",async page=>{
  /* Asked on Start since WP-3. */
  await tapTab(page,"train");await pause(page);await page.tap('[data-startday]');await skipReady(page,4);
  await page.tap('[data-sessmore]');await pause(page);await page.tap('#sheet [data-hurt]');await pause(page);await page.tap('[data-hurtdo="skip"]');await pause(page);
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  await finishEarly(page);
  await page.tap('[data-confirmok]');await pause(page,600);
  await page.tap('[data-srpe="7"]');await pause(page);
  eq(await ev(page,"[S.sessions[0].ready,S.sessions[0].srpe,S.sessions[0].entries.some(e=>e.pain)]"),[4,7,true]);
},{prefs:{autorest:false}});
await test("an activity logs pace inputs and heart rate",async page=>{
  await tapTab(page,"train");await pause(page);
  await page.tap('[data-actsheet]');await pause(page);await page.tap('#sheet [data-quickact="Running"]');await pause(page,500);
  await page.tap('#sheet [data-confirmalt]');await pause(page,500);
  await page.fill('#in_min','30');await page.fill('#app #in_km','6');await page.tap('#app .fw-s');await pause(page,450);await page.fill('#in_hr','150');
  eq(await page.evaluate(()=>[document.querySelectorAll('#in_km').length,document.querySelectorAll('.act-int').length]),[1,1],"distance and effort asked once: on the page, not again in its sheet");
  await page.tap('#sheet .btn[data-close]');await pause(page,450);
  await page.evaluate(()=>document.activeElement.blur());
  await page.$eval('[data-logact]',e=>e.scrollIntoView({block:"center"}));
  await page.$eval('[data-logact]',e=>e.click());await pause(page);
  eq(await ev(page,"[S.active.entries[0].sets[0].min,S.active.entries[0].sets[0].km,S.active.entries[0].sets[0].hr]"),[30,6,150]);
  await setSheet(page,0);await pause(page,200);
  if(!/5:00 \/km/.test(await page.$eval('#sheet .fw-was',e=>e.innerText)))throw new Error("pace not shown");
});

/* ---- the day builder and the picker ---------------------------------------------- */
async function openDay(page){
  await coach(page,"train","program");
  await page.tap('.drows [data-day]');await pause(page,400);}
const dayNames=page=>page.$$eval(".drow .drow-n",a=>a.map(x=>x.textContent));
await test("day builder: Edit shows each row's ✕ and grip; ✕ removes with undo, the grip drags, arrow keys move; out of Edit, neither",async page=>{
  await openDay(page);
  const n0=await dayNames(page);if(n0.length<3)throw new Error("seed day too short");
  /* Out of Edit the list is the workout: no ✕ one slip away, no grip a scroll could catch. */
  eq(await page.$$eval(".drows .drm,.dgrip",a=>a.length),0,"nothing to remove or move before Edit");
  eq(await page.$eval("[data-reorder]",e=>e.textContent),"Edit");
  await page.tap("[data-reorder]");await pause(page);
  eq([await page.$$eval(".dgrip",a=>a.length),await page.$$eval(".drows .drm",a=>a.filter(e=>getComputedStyle(e).display!=="none").length)],[n0.length,n0.length],"Edit: a ✕ and a grip per row");
  await page.tap(".drow:nth-child(2) .drm");await pause(page);
  eq((await dayNames(page)).length,n0.length-1,"removed");
  await page.tap(".toast-undo");await pause(page);
  eq(await dayNames(page),n0,"undo restores order");
  /* The day's photo is above the list: scrolled to it, as a person would. */
  await page.$eval(".droutine",e=>{e.scrollIntoView();window.scrollBy(0,-70);});await pause(page,300);
  const g=await (await page.$(".drow:nth-child(1) .dgrip")).boundingBox(),r3=await (await page.$(".drow:nth-child(3)")).boundingBox();
  await page.mouse.move(g.x+g.width/2,g.y+g.height/2);await page.mouse.down();
  for(let i=1;i<=8;i++){await page.mouse.move(g.x+g.width/2,g.y+g.height/2+(r3.y+r3.height/2+6-(g.y+g.height/2))*i/8);await pause(page,20);}
  await page.mouse.up();await pause(page);
  eq((await dayNames(page))[2],n0[0],"dragged to third");
  await page.focus(".drow:nth-child(3) .dgrip");await page.keyboard.press("ArrowUp");await pause(page);
  eq((await dayNames(page))[1],n0[0],"arrow key moved it up");
  await page.tap("[data-reorder]");await pause(page);
  eq(await page.$$eval(".dgrip",a=>a.length),0,"Done puts the grips away");
});
await test("exercise sheet: steppers apply at once and keep the range in order",async page=>{
  await openDay(page);
  await page.tap(".drow:nth-child(1) .dmain");await pause(page);
  const id=await ev(page,"V.sd.id");
  const get=k=>ev(page,"(function(){var d=S.programs.flatMap(p=>p.days).find(x=>x.id===V.dayId);return d.ex.find(e=>e.id==='"+id+"')."+k+"})()");
  const s0=await get("sets");
  await page.tap('[data-exstp="sets"][data-d="1"]');await pause(page,150);
  eq(await get("sets"),s0+1,"sets +1 saved without Done");
  await page.fill("#e_hi","5");await page.$eval("#e_hi",e=>e.dispatchEvent(new Event("change",{bubbles:true})));await pause(page);
  const lo=await get("lo"),hi=await get("hi");
  if(lo>hi)throw new Error("range inverted "+lo+"–"+hi);
  await page.tap('[data-exincr="1"]');await pause(page,150);
  if(!(await ev(page,"Object.keys(S.incr).length")))throw new Error("weight step not stored");
});
await test("picker: picking an exercise adds it and returns to the day",async page=>{
  await openDay(page);
  const n0=(await dayNames(page)).length;
  await page.tap(".dadd");await pause(page,400);
  eq(await page.evaluate(()=>document.activeElement&&document.activeElement.id==="exq"),false,"no keyboard on open");
  await page.tap(".pkrow >> nth=0");await pause(page,400);
  eq(await ev(page,"V.sheet"),null,"back on the day");
  eq((await dayNames(page)).length,n0+1,"added");
});
await test("picker (backlog item 5): every row has an ⓘ of its own (44 px, never the row's tap) that opens the exercise and adds nothing; the sheet goes back to the list or adds from there; the row still adds at once; the ⓘ sits at the row's end in Arabic too",async page=>{
  await openDay(page);
  const n0=(await dayNames(page)).length;
  await page.tap(".dadd");await pause(page,400);
  const rows=await page.$$eval(".srch-body .pkline",a=>[a.length,a.filter(l=>l.querySelector(".pkrow")&&l.querySelector(".pkinfo")).length]);
  eq(rows[0]>0&&rows[0]===rows[1],true,"each row has its ⓘ: "+JSON.stringify(rows));
  const box=await page.$eval(".pkinfo",b=>{const r=b.getBoundingClientRect();return [r.width,r.height,!!b.closest(".pkrow")];});
  eq([box[0]>=44,box[1]>=44,box[2]],[true,true,false],"44 px, and not inside the row's button");
  const name=await page.getAttribute(".pkinfo >> nth=0","data-pkinfo");
  await page.tap(".pkinfo >> nth=0");await pause(page,600);
  eq([await ev(page,"V.sheet"),(await dayNames(page)).length],["exdetail",n0],"the exercise opens; nothing is added");
  eq((await page.textContent("#sheet [data-exback]")).includes("Back to the list"),true,"back to the list");
  await page.tap("#sheet [data-exback]");await pause(page,500);
  eq(await ev(page,"V.sheet"),"exercise","the list again");
  await page.tap(".pkinfo >> nth=0");await pause(page,600);
  eq((await page.textContent("#sheet [data-pkadd]")).trim(),"Add to workout","Add from the sheet");
  await page.tap("#sheet [data-pkadd]");await pause(page,600);
  eq([await ev(page,"V.sheet"),(await dayNames(page)).length],[null,n0+1],"added from the sheet, back on the day");
  await page.tap(".dadd");await pause(page,400);
  await page.tap(".pkrow >> nth=0");await pause(page,400);
  eq([await ev(page,"V.sheet"),(await dayNames(page)).length],[null,n0+2],"the row still adds at once");
  /* Replace: the sheet's button is Swap, and it swaps in place. */
  const before=await dayNames(page);
  await page.tap("[data-editex] >> nth=0");await pause(page,500);
  await page.tap("#sheet [data-replaceex]");await pause(page,600);
  const sw=await page.getAttribute(".pkinfo >> nth=0","data-pkinfo");
  await page.tap(".pkinfo >> nth=0");await pause(page,600);
  eq([(await page.textContent("#sheet [data-pkadd]")).trim(),JSON.stringify(await dayNames(page))===JSON.stringify(before)],["Swap for this",true],"Replace: Swap for this, nothing changed yet");
  await page.tap("#sheet [data-pkadd]");await pause(page,600);
  const after=await dayNames(page);
  eq([after.length,after[0]!==before[0]],[before.length,true],"swapped in place: "+before[0]+" → "+after[0]);
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="ar";const d=await import("/js/i18n/dict.js");if(d.loadArabic)await d.loadArabic();document.documentElement.dir="rtl";(await import("/js/ui/render.js")).render();});
  await pause(page,300);await page.tap(".dadd");await pause(page,400);
  const rtl=await page.$eval(".pkline",l=>{const r=l.querySelector(".pkrow").getBoundingClientRect(),i=l.querySelector(".pkinfo").getBoundingClientRect();return [i.right<=r.left+1,l.querySelector(".pkinfo").getAttribute("aria-label")];});
  eq([rtl[0],/[؀-ۿ]/.test(rtl[1])],[true,true],"in Arabic, at the row's end (its left), named in Arabic: "+rtl[1]);
});
await test("split builder: build from scratch, set days, fill one, adopt, and it stays saved",async page=>{
  await coach(page,"train","programs");
  await page.tap('[data-newsplit]');await pause(page);await page.fill('#np_n','Test split');await page.tap('[data-npgo="empty"]');await pause(page,400);
  eq(await ev(page,"V.train"),"builder","opens the builder");
  await page.tap('[data-bdays="4"]');await pause(page);
  eq(await page.$$eval(".drow",a=>a.length),4,"four days");
  await page.tap('.drow:nth-child(1) .dmain');await pause(page);
  await page.tap('.dfill [data-addex]');await pause(page,400);await page.tap('.pkrow >> nth=0');await pause(page,400);
  await page.evaluate(()=>history.back());await pause(page,500);
  eq(await ev(page,"V.train"),"builder","back to the builder");
  await page.tap('[data-reorder]');await pause(page);
  await page.tap('.drow:nth-child(4) .drm');await pause(page);
  eq(await page.$$eval(".drow",a=>a.length),3,"a day removed");
  await page.tap('[data-adopt]');await pause(page);await page.tap('[data-confirmok]');await pause(page,400);
  eq(await ev(page,"(function(){var u=S.programs.find(x=>x.name==='Test split');return [S.activeProgram===u.id,u.days.length,u.days[0].ex.length]})()"),[true,3,1],"active, one copy");
  await coach(page,"train","programs");
  if(await page.$('.card.tdays [data-delsplit]'))throw new Error("a template can be deleted");
  eq(await page.$$eval("[data-delsplit]",a=>a.length),0,"no ✕ until Edit");
  await page.tap('[data-reorder="mine"]');await pause(page);
  eq(await page.$$eval("[data-delsplit]",a=>a.length),1,"the active program has no ✕");
  await page.evaluate(async()=>{const s=await import("/js/state.js");const {render}=await import("/js/ui/render.js");s.S.activeProgram=s.S.programs.find(x=>x.name!=="Test split").id;s.saveDB();render();});await pause(page);
  await page.tap('.drow:has-text("Test split") [data-delsplit]');await pause(page);await page.tap('[data-confirmok]');await pause(page);
  eq(await ev(page,"S.programs.some(x=>x.name==='Test split')"),false,"deleted after confirming");
});
await test("picker: search finds by muscle, and no row ever sits above the field",async page=>{
  await openDay(page);await page.tap(".dadd");await pause(page,400);
  await page.fill("#exq","biceps");await pause(page,500);
  const muscles=await page.$$eval(".pkrow .trow-s",a=>a.slice(0,5).map(x=>x.textContent));
  if(!muscles.length||!muscles.every(m=>/Biceps/.test(m)))throw new Error("muscle search: "+muscles.join(" / "));
  await page.fill("#exq","");await pause(page,400);
  await page.$eval(".srch-body",e=>e.scrollTop=900);await pause(page);
  const bad=await page.evaluate(()=>{const top=document.querySelector(".srch-body").getBoundingClientRect().top;
    return [...document.querySelectorAll(".srch-body .pkrow")].filter(r=>{const b=r.getBoundingClientRect();return b.bottom>0&&b.top<top-1&&getComputedStyle(r).visibility!=="hidden"&&document.elementFromPoint(b.left+10,Math.max(b.top+2,1))===r;}).length;});
  eq(bad,0,"rows visible above the list");
});

/* ---- coaching --------------------------------------------------------------------- */
const F=(page,fn)=>page.evaluate(async src=>{const F=await import("/js/engine/formulas.js");const {S}=await import("/js/state.js");
  const mk=(d,name,sets)=>({id:"x"+d+name,date:d,dayId:"x",entries:[{name,sets}]});return eval(src);},fn);
await test("missing the range twice holds the weight; a third miss suggests about 10% lighter",async page=>{
  const r=await F(page,`(S.sessions=[mk("2099-01-05","Barbell Squat",[{w:100,r:6},{w:100,r:5}]),mk("2099-01-02","Barbell Squat",[{w:100,r:7}])],
    F.recommend({name:"Barbell Squat",planned:{sets:3,lo:8,hi:10}}).w)`);
  eq(r,100,"twice: hold");
  const r3=await F(page,`(S.sessions=[mk("2099-01-08","Barbell Squat",[{w:100,r:6}]),mk("2099-01-05","Barbell Squat",[{w:100,r:6},{w:100,r:5}]),mk("2099-01-02","Barbell Squat",[{w:100,r:7}])],
    F.recommend({name:"Barbell Squat",planned:{sets:3,lo:8,hi:10}}).w)`);
  eq(r3,90,"three times: lighter");
});
await test("records: weight, estimated max and reps count; the first time does not",async page=>{
  const r=await F(page,`(S.sessions=[mk("2099-01-01","Barbell Bench Press",[{w:80,r:5},{w:70,r:8}])],
    [F.recordOf("Barbell Bench Press",{w:82.5,r:3},[]).k,F.recordOf("Barbell Bench Press",{w:80,r:7},[]).k,
     F.recordOf("Barbell Bench Press",{w:70,r:9},[]).k,F.recordOf("Barbell Bench Press",{w:70,r:8},[]),F.recordOf("Leg Press",{w:200,r:10},[])])`);
  eq(r,["w","e","r",null,null]);
});
await test("a lighter week cuts planned sets and suggested load, and ends",async page=>{
  await page.evaluate(async()=>{const s=await import("/js/state.js");s.S.deload={until:"2099-01-01",last:"2026-01-01"};s.saveDB();});
  await startWorkout(page);
  const cut=await ev(page,"S.active.entries.map(e=>e.planned.sets)");
  const plan=await ev(page,"(function(){var sp=S.programs.find(p=>p.id===S.activeProgram);var d=sp.days.find(x=>x.id===S.active.dayId);return d.ex.map(e=>e.sets)})()");
  if(!cut.every((n,i)=>n<plan[i]||n===1))throw new Error("sets not cut: "+cut+" vs "+plan);
  if(!/Lighter week/.test(await page.textContent(".fw-s")))throw new Error("no lighter-week mark on the set line");
});
await test("weight steps: own step wins; dumbbell totals double the step",async page=>{
  const r=await F(page,`(function(){var a=F.incrementFor("Dumbbell Bench Press",30);S.prefs.dbLoad="total";var b=F.incrementFor("Dumbbell Bench Press",60);
    S.prefs.dbLoad="hand";S.incr={"Dumbbell Bench Press":1};var c=F.incrementFor("Dumbbell Bench Press",30);S.incr={};return [a,b,c];})()`);
  eq(r,[2,4,1]);
});
await test("weight trend against a fat-loss goal says when it is too slow",async page=>{
  const r=await page.evaluate(async()=>{const st=await import("/js/engine/stats.js");const {S}=await import("/js/state.js");
    const d=n=>{const x=new Date(Date.now()-n*864e5);return new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
    S.profile.goal="lose";S.body=[0,5,10,15,20,25].map((n,i)=>({date:d(25-n),weight:90-i*0.02}));
    const tr=st.weightTrend();return [tr.status,tr.lo<0&&tr.hi<0];});
  eq(r,["slow",true]);
});
await test("a suggested set is marked, and logged untouched it says so",async page=>{
  await startWorkout(page);
  if(!(await page.$eval("#in_w",e=>e.classList.contains("sg"))))throw new Error("not marked");
  await page.tap('[data-logset]');await pause(page,900);
  eq(await ev(page,"S.active.entries[0].sets[0].sg"),1);
  await page.fill('#in_r','9');
  if(await page.$eval("#in_r",e=>e.classList.contains("sg")))throw new Error("still marked after typing");
},{prefs:{autorest:false}});
await test("intervals are kept on a cardio bout",async page=>{
  await tapTab(page,"train");await pause(page);
  await page.tap('[data-actsheet]');await pause(page);await page.tap('#sheet [data-quickact="Running"]');await pause(page,500);
  await page.tap('#sheet [data-confirmalt]');await pause(page,500);
  await page.tap('#app .fw-s');await pause(page,450);
  await page.$eval('[data-activ]',e=>e.click());await pause(page);
  await page.fill('#in_ivn','8');await page.fill('#in_ivon','30');await page.fill('#in_ivoff','90');
  await page.evaluate(()=>document.activeElement.blur());
  await page.$eval('[data-logact]',e=>e.click());await pause(page);
  eq(await ev(page,"S.active.entries[0].sets[0].iv"),{n:8,on:30,off:90});
});
await test("rest controls: pause, resume and +30 survive a reload",async page=>{
  await startWorkout(page);await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  await page.tap('[data-rest="pause"]');await pause(page);
  eq(await ev(page,"!!(S.active.rest&&S.active.rest.paused)"),true,"paused saved");
  await page.tap('[data-rest="resume"]');await pause(page);await page.tap('[data-rest="30"]');await pause(page);
  const left=await ev(page,"Math.round((V.restEnd-Date.now())/1000)");
  await page.reload();await pause(page,1200);
  const after=await ev(page,"Math.round((V.restEnd-Date.now())/1000)");
  if(!(after>0&&Math.abs(after-left)<6))throw new Error("rest "+left+" → "+after);
});
await test("stored history that will not open is reported, not shown as empty",async page=>{
  if(!(await page.$(".warnbar")))throw new Error("no warning");
},{raw:(()=>{const d=seed();delete d.sessions;d.histIDB=true;return JSON.stringify(d);})(),blockIDB:true});

/* ---- programs and weekday scheduling ---------------------------------------------- */
await test("migration: the active copy and a duplicate saved split become one program, ids kept",async page=>{
  eq(await ev(page,"[S.programs.length,!!S.programs.find(p=>p.id===S.activeProgram),S.myPlan===undefined]"),[1,true,true],"seed");
  const r=await page.evaluate(async()=>{const s=await import("/js/state.js");
    const S=s.S;delete S.programs;delete S.activeProgram;
    S.userSplits=[{id:"joe",name:"Joe",custom:true,days:[{id:"j1",name:"Day 1",ex:[]}]},{id:"x2",name:"Other",custom:true,days:[{id:"o1",name:"A",ex:[]}]}];
    S.myPlan={id:"mine",source:"joe",name:"Joe",days:[{id:"k1",name:"Push",ex:[{id:"e",name:"Plank",sets:3,lo:30,hi:45,rest:45}]},{id:"k2",name:"Pull",ex:[]}]};
    s.migrate();
    const a=S.programs.find(p=>p.id===S.activeProgram);
    return [S.programs.length,a.id,a.name,a.days.map(d=>d.id).join(),a.schedule,S.myPlan===undefined&&S.userSplits===undefined];});
  eq(r,[2,"joe","Joe","k1,k2","cycle",true]);
});
await test("by weekday: pinned days fall on their weekdays, others are rest, and a pin moves",async page=>{
  const r=await page.evaluate(async()=>{const s=await import("/js/state.js");const T=await import("/js/engine/dayplan.js");const Sc=await import("/js/engine/schedule.js");
    const sp=s.split();sp.schedule="week";const tr=sp.days.filter(d=>d.ex.length);tr.forEach(d=>d.wd=[]);tr[0].wd=[2];tr[1].wd=[5];
    const d=new Date();const iso=n=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);return new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
    let tue=null,wed=null;for(let k=0;k<7;k++){const w=Sc.isoWeekday(iso(k));if(w===2)tue=iso(k);if(w===3)wed=iso(k);}
    const a=T.planOn(sp,tue),b=T.planOn(sp,wed);
    return [a.day&&a.day.id===tr[0].id,b.rest,b.next&&b.next.id===tr[1].id];});
  eq(r,[true,true,true]);
});
await test("templates: Use it now makes an active copy; Just add it keeps the current one",async page=>{
  await tapTab(page,"train");await pause(page);
  const act0=await ev(page,"S.activeProgram");
  await page.evaluate(async()=>{const {V}=await import("/js/ui/view.js");const {render}=await import("/js/ui/render.js");V.tab="train";V.train="preview";V.previewId="ppl";render();});await pause(page);
  await page.tap('[data-adopt]');await pause(page);await page.tap('[data-confirmalt]');await pause(page,400);
  eq(await ev(page,"[S.activeProgram,S.programs.filter(p=>p.from==='ppl').length,V.train]"),[act0,1,"builder"],"added, not active");
  await page.evaluate(async()=>{const {V}=await import("/js/ui/view.js");const {render}=await import("/js/ui/render.js");V.tab="train";V.train="preview";V.previewId="ul";render();});await pause(page);
  await page.tap('[data-adopt]');await pause(page);await page.tap('[data-confirmok]');await pause(page,400);
  eq(await ev(page,"S.programs.find(p=>p.id===S.activeProgram).from"),"ul","active copy of the template");
});
await test("builder: switching to weekdays pins the days, and a weekday chip adds a pin, shared with a day that has it (two sessions that day)",async page=>{
  await page.evaluate(async()=>{const {V}=await import("/js/ui/view.js");const {render}=await import("/js/ui/render.js");const s=await import("/js/state.js");
    V.tab="train";V.train="builder";V.previewId=s.S.activeProgram;render();});await pause(page);
  await page.tap(".program-schedule");await pause(page,450);
  await page.tap('[data-sched="week"]');await pause(page);
  const pinned=await ev(page,"S.programs.find(p=>p.id===S.activeProgram).days.filter(d=>d.ex.length).every(d=>d.wd.length===1)");
  eq(pinned,true,"each training day pinned");
  /* On the week board: a weekday with a day on it, opened, and another day put on it too. */
  await page.tap('.bsched li.on .bsch-t');await pause(page);
  const first=await page.$eval('.bsch-ds [data-wd][aria-pressed="false"]',b=>b.getAttribute("data-wd"));
  const [id,n]=first.split("|");
  const owners=await ev(page,"(function(){var p=S.programs.find(p=>p.id===S.activeProgram);return p.days.filter(d=>d.wd.indexOf("+n+")>=0).map(d=>d.id)})()");
  await page.tap('[data-wd="'+first+'"]');await pause(page);
  const now=await ev(page,"(function(){var p=S.programs.find(p=>p.id===S.activeProgram);return p.days.filter(d=>d.wd.indexOf("+n+")>=0).map(d=>d.id)})()");
  eq([now.includes(id),owners.every(o=>now.includes(o)),now.length],[true,true,owners.length+1],"the day it was on keeps it; this day has it too");
  if(!(await page.$('.bsch-wk li.two')))throw new Error("a shared weekday is not marked");
  await page.tap('[data-wd="'+first+'"]');await pause(page);
  eq(await ev(page,"(function(){var p=S.programs.find(p=>p.id===S.activeProgram);return p.days.filter(d=>d.wd.indexOf("+n+")>=0).map(d=>d.id)})()"),owners,"tapped again: taken off this day only");
});
await test("a rotation program is offered weekdays once, where the program is planned",async page=>{
  await coach(page,"train","program");
  if(!(await page.$('[data-wdoffer]')))throw new Error("no offer");
  await page.tap('[data-wdoffer="no"]');await pause(page);
  eq(await ev(page,"[!!S.wdOffered,S.programs.find(p=>p.id===S.activeProgram).schedule]"),[true,"cycle"]);
  if(await page.$('[data-wdoffer]'))throw new Error("offered twice");
});

await test("library and food data: every template exercise exists, extras load, Egyptian foods are found",async page=>{
  await pause(page,800);
  const r=await page.evaluate(async()=>{const X=await import("/js/data/exercises.js");const P=(await import("/js/data/splits.js")).PRESETS();const A=await import("/js/data/activities.js");
    const N=await import("/js/engine/nutrition.js");await new Promise(r=>N.loadFoods?N.loadFoods(r):r());
    const miss=[];P.forEach(p=>p.days.forEach(d=>d.ex.forEach(e=>{if(!X.EXDB[e.name]&&!A.isActivity(e.name))miss.push(e.name);})));
    return [miss,!!X.EXDB["Bulgarian Split Squat"],X.exImg("Bulgarian Split Squat",0),N.searchFoods("كشك",1).map(x=>x.f.id)[0],N.searchFoods("jalash",1).length>0];});
  eq(r,[[],true,null,"kishk",true]);
});
await test("library growth: plyometrics, holds, drills and stretches load; kinds and other names find them; new foods are found",async page=>{
  await pause(page,800);
  const r=await page.evaluate(async()=>{const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    const N=await import("/js/engine/nutrition.js");await new Promise(r=>N.loadFoods?N.loadFoods(r):r());
    const T=(await import("/js/engine/text.js")).tokenMatch,H=(await import("/js/ui/views/train.js")).exHay;
    const find=q=>X.LIB.filter(l=>T(q,H(l))).map(l=>l[0]);
    const SP=await import("/js/engine/splitparse.js");
    const have=["Pogo Hops","Dead Hang","Spanish Squat Hold","Front-to-Back Leg Swings","Pigeon Stretch","Doorway Chest Stretch"].filter(n=>!X.EXDB[n]);
    return [have,find("broad jump"),find("plyometric").includes("Box Jump (Multiple Response)"),find("isometric").includes("Wall Sit"),
      (SP.matchExercise("Broad Jumps")||{}).name||SP.matchExercise("Broad Jumps"),
      N.searchFoods("skyr",1).map(x=>x.f.id)[0],N.searchFoods("indomie",1).map(x=>x.f.id)[0]];});
  eq(r,[[],["Standing Long Jump"],true,true,"Standing Long Jump","skyr","noodles_instant"]);
});

/* ---- the Training page, Coach's sections, and the workout bar ----------------------- */
await test("Training opens on today with no sections; its program card opens the plan page one step in, back returns, a tab tap lands on Training",async page=>{
  await tapTab(page,"train");await pause(page);
  if(!(await page.$('.wkr'))||!(await page.$('[data-startday]')))throw new Error("Training has no week rail or start");
  eq(await page.$$eval('#app .tsecs,#app [data-tsec],#app .psecs',a=>a.length),0,"no sections on Training");
  await page.tap('.pgc [data-tplan="program"]');await pause(page,400);
  eq(await ev(page,"[V.tab,V.train,V.tplan]"),["train","plan","program"],"the plan page");
  if(!(await page.$('.program-schedule'))||!(await page.$('.drows [data-day]')))throw new Error("My program is not the builder");
  await page.tap('[data-back]');await pause(page,500);
  eq(await ev(page,"[V.tab,V.train]"),["train","days"],"back to Training");
  await page.tap('.pgc [data-tplan="program"]');await pause(page,400);
  await tapTab(page,"train");await pause(page,300);
  eq(await ev(page,"[V.train,!!document.querySelector('.wkr')]"),["days",true],"the tab lands on Training's own page");
});
/* The assessment's audit (owner, 21 Dec: "it needs to be super accurate … they will pay
   for it"): eighty profiles across sex, age, size, goal, experience, days, time, kit, sore
   spots and focus, each plan held to rules it must never break. Volume under the goal's
   range is allowed only where time or kit cause it, and the plan then says so. */
await test("Assessment audit: every plan keeps to the kit, the sore spots, the days and the time given; energy by Mifflin-St Jeor, never under the floor; macros add up; the meals reach the targets",async page=>{
  await page.waitForTimeout(1500);
  const r=await page.evaluate(async()=>{const NU=await import("/js/engine/nutrition.js");await new Promise(r=>NU.loadFoods(r));const A=await import("/js/ui/views/assess.js"),PL=await import("/js/engine/plan.js"),G=await import("/js/data/goals.js"),V=await import("/js/engine/volume.js"),LM=await import("/js/coach/landmarks.js");
let seed=11;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};const pick=a=>a[Math.floor(rnd()*a.length)];
const goals=G.GOAL_ORDER,levels=["new","some","experienced","advanced"];
const out={n:0,fails:{},samples:{},stats:{}};
const bad=(k,msg)=>{out.fails[k]=(out.fails[k]||0)+1;if(!out.samples[k])out.samples[k]=[];if(out.samples[k].length<3)out.samples[k].push(msg);};
for(let i=0;i<80;i++){
  const a=A.draftFrom();
  Object.assign(a,{sex:pick(["m","f"]),age:pick([19,26,34,45,58,67]),height:pick([155,163,170,178,186,194]),weight:pick([48,58,68,80,95,115,135]),
    goal:pick(goals),level:pick(levels),days:pick([2,3,4,5,6]),mins:pick([30,45,60,75,90]),gear:pick(["gym","gym","home","bw"]),job:pick(["desk","some","feet","physical"]),
    limits:rnd()<0.25?[pick(["knee","back","shoulder","wrist","ankle"])]:[],focus:rnd()<0.3?[pick(["Chest","Back","Glutes","Shoulders","Biceps","Quads"])]:[],
    health:[],conds:[],faults:[],sleep:pick([5.5,7,8]),stress:pick(["low","normal","high"]),wd:[],goals2:[],split:null,lapse:"steady"});
  let r;try{r=A.preview(a);}catch(e){bad("crash",a.goal+" "+e.message);continue;}
  if(!r||!r.tg){bad("no-targets",JSON.stringify([a.sex,a.age,a.height,a.weight]));continue;}
  out.n++;
  const desc=[a.sex,a.age+"y",a.height+"cm",a.weight+"kg",a.goal,a.level,a.days+"d",a.mins+"min",a.gear,a.job,(a.limits||[]).join("/"),(a.focus||[]).join("/")].join(" ");
  // energy
  const bmr=10*a.weight+6.25*a.height-5*a.age+(a.sex==="m"?5:-161),act=A.activityOf(a),td=bmr*act;
  if(Math.abs(r.td-td)>15)bad("tdee",desc+" td="+r.td+" expected≈"+Math.round(td));
  const fl=Math.max(a.sex==="f"?1200:1500,bmr);
  if(r.tg.kcal<fl-10)bad("below-floor",desc+" kcal="+r.tg.kcal+" floor="+Math.round(fl));
  const pace=(r.tg.kcal-r.td)*7/7700/a.weight*100; // % bw per week
  if(a.goal==="lose"&&(pace<-1.0))bad("deficit-too-fast",desc+" "+pace.toFixed(2)+"%/wk kcal="+r.tg.kcal+" td="+r.td);
  if(a.goal==="lose"&&(pace>-0.2))bad("deficit-too-slow",desc+" "+pace.toFixed(2)+"%/wk kcal="+r.tg.kcal+" td="+r.td);
  const mk=r.tg.p*4+r.tg.c*4+r.tg.f*9;
  if(Math.abs(mk-r.tg.kcal)/r.tg.kcal>0.04)bad("macro-sum",desc+" macros="+mk+" kcal="+r.tg.kcal+" p="+r.tg.p+" c="+r.tg.c+" f="+r.tg.f);
  const bmi=a.weight/((a.height/100)**2),gkg=r.tg.p/a.weight;
  if(gkg>3.0)bad("protein-high",desc+" "+gkg.toFixed(2)+" g/kg bmi="+bmi.toFixed(1));
  if(r.tg.c<100&&["gain","strength","athletic","endurance"].includes(a.goal))bad("carbs-low-for-training",desc+" c="+r.tg.c);
  // training
  const p=r.plan,days=p.days.filter(d=>d.ex.length);
  if(days.length===0){bad("no-training-days",desc);continue;}
  const perWeek=p.schedule==="week"?days.reduce((s,d)=>s+((d.wd||[]).length||0),0):days.length*7/p.days.length;
  if(Math.abs(perWeek-a.days)>0.6)bad("days-mismatch",desc+" sessions/wk="+perWeek.toFixed(2)+" plan="+p.days.length+" entries");
  days.forEach(d=>{const m=PL.dayMinutes(d);if(m>a.mins*1.15+5)bad("session-too-long",desc+" "+d.name+" "+Math.round(m)+"min");});
  const gear=A.gearOf(a);
  days.forEach(d=>d.ex.forEach(e=>{if(gear&&!PL.usable(e.name,gear))bad("gear",desc+" "+e.name);if((a.limits||[]).length&&PL.avoids(e.name,a.limits))bad("limit",desc+" "+e.name);}));
  const train=G.goalOf(a.goal).train;
  (r.vol||[]).forEach(v=>{
    if(v.status==="low")bad("vol-low:"+train,desc+" "+v.m+" "+v.sets+" (lo "+v.lo+")");
    if(v.status==="high")bad("vol-high",desc+" "+v.m+" "+v.sets+" (top "+LM.ceilingFor(a.level)+")");
    if(train==="hyp"&&v.sets===0)bad("vol-zero",desc+" "+v.m);});
  if((a.focus||[]).length&&train==="hyp"){const f=a.focus[0],fv=(r.vol||[]).find(v=>v.m===f),avg=(r.vol||[]).reduce((s,v)=>s+v.sets,0)/(r.vol||[]).length;
    if(fv&&fv.sets<avg)bad("focus-not-more",desc+" "+f+" "+fv.sets+" avg "+avg.toFixed(1));}
  // meals
  if(r.meals){const all=[];r.meals.forEach(m=>all.push(...m.items));const k=all.reduce((s,x)=>s+(+x.kcal||0),0),pp=all.reduce((s,x)=>s+(+x.p||0),0);
    if(Math.abs(k-r.tg.kcal)/r.tg.kcal>0.15)bad("meals-kcal",desc+" meals="+Math.round(k)+" target="+r.tg.kcal);
    if(pp<r.tg.p*0.85)bad("meals-protein",desc+" meals="+Math.round(pp)+" target="+r.tg.p);}
  else bad("no-meals",desc);
}
return out;
});
  const hard=["crash","no-targets","tdee","below-floor","macro-sum","gear","limit","days-mismatch","session-too-long","no-meals","meals-kcal","meals-protein","no-training-days"];
  const broken=hard.filter(k=>r.fails[k]);
  if(r.n<70||broken.length)throw new Error("profiles "+r.n+"; broken: "+broken.map(k=>k+" "+r.fails[k]+" e.g. "+(r.samples[k]||[])[0]).join(" | "));
});
/* One source of truth (owner, 21 Dec: "no contradiction between what the coach sees and
   the assessment … it should be the coach who built the plan"): the plan check finds
   nothing to change in a week the assessment has just built, for forty people; and it
   still finds a real imbalance once the week is changed by hand. One thing it may ask
   (3.77, owner 22 Dec): for more days or time, where the sessions given are full and a
   muscle is still short; that is about the time, not the plan, and only then. */
await test("One source of truth: the coach finds nothing to change in a plan it has just built, and still spots a real imbalance made by hand",async page=>{
  await page.waitForTimeout(1500);
  const r=await page.evaluate(async()=>{
    const NU=await import("/js/engine/nutrition.js");await new Promise(r=>NU.loadFoods(r));
    const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    const A=await import("/js/ui/views/assess.js"),V=(await import("/js/ui/view.js")).V,PC=await import("/js/engine/plancheck.js"),G=await import("/js/data/goals.js"),st=await import("/js/state.js"),CV=await import("/js/engine/coverage.js");
    let seed=23;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};const pick=a=>a[Math.floor(rnd()*a.length)];
    const btn=document.createElement("button");btn.setAttribute("data-asuse","1");btn.id="asuse_t";document.body.appendChild(btn);
    const use=a=>{V.asd=a;btn.click();};
    const found=[];
    for(let i=0;i<40;i++){
      const a=A.draftFrom();
      Object.assign(a,{sex:pick(["m","f"]),age:pick([22,34,45,58]),height:pick([160,170,178,186]),weight:pick([55,68,80,95,115]),
        goal:pick(G.GOAL_ORDER),level:pick(["new","some","experienced","advanced"]),days:pick([2,3,4,5,6]),mins:pick([30,45,60,90]),gear:pick(["gym","gym","home","bw"]),job:pick(["desk","some","feet","physical"]),
        limits:rnd()<0.25?[pick(["knee","back","shoulder"])]:[],focus:rnd()<0.3?[pick(["Chest","Back","Glutes","Shoulders"])]:[],health:[],conds:[],faults:[],wd:[],goals2:[],split:null,lapse:"steady",done:false});
      use(a);
      PC.checkPlansAll().forEach(f=>{if(f.id==="vol-fit"&&CV.coverage(st.split()).state==="full")return;found.push([a.goal,a.level,a.days,a.mins,a.gear,f.id].join(" "));});}
    /* By hand: every leg exercise taken out of a muscle-building week. */
    const b=A.draftFrom();Object.assign(b,{sex:"m",age:30,height:178,weight:80,goal:"gain",level:"some",days:4,mins:60,gear:"gym",job:"desk",sleep:8,stress:"normal",limits:[],focus:[],health:[],conds:[],faults:[],wd:[],goals2:[],split:null,lapse:"steady",done:false});
    use(b);
    st.split().days.forEach(d=>{d.ex=d.ex.filter(e=>["Quads","Hamstrings","Glutes"].indexOf(X.muscleOf(e.name))<0);});
    const after=PC.checkPlansAll().map(f=>f.id);
    return {found,after};});
  eq(r.found,[],"nothing to change in a plan the coach built");
  /* Told as the change it is (engine/drift.js), with what it costs the legs. */
  if(r.after.indexOf("drift-train")<0)throw new Error("a week with the legs taken out is not flagged: "+r.after);
});
/* A change made by hand (owner, 21 Dec: "any later change by the user, in the food or
   the training … the coach should spot it, let him know what it should cause based on
   his goals, and the next steps"): nothing on the plan the coach built; a lift taken out
   is named with what it costs the muscle against the goal's range, and Put it back
   returns it; calories raised on a fat-loss plan say the weight will hold; the coach's
   own changes (Balance the volume) are not taken for the person's. */
await test("Coach spots a change made by hand: names it, says what it causes for the goal, and puts it back",async page=>{
  await page.waitForTimeout(1200);
  const r=await page.evaluate(async()=>{
    const NU=await import("/js/engine/nutrition.js");await new Promise(r=>NU.loadFoods(r));
    const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    const A=await import("/js/ui/views/assess.js"),V=(await import("/js/ui/view.js")).V,PC=await import("/js/engine/plancheck.js"),st=await import("/js/state.js");
    const btn=document.createElement("button");btn.setAttribute("data-asuse","1");document.body.appendChild(btn);
    const a=A.draftFrom();Object.assign(a,{sex:"m",age:30,height:178,weight:80,goal:"lose",level:"some",days:4,mins:60,gear:"gym",job:"desk",sleep:8,stress:"normal",limits:[],focus:[],health:[],conds:[],faults:[],wd:[],goals2:[],split:null,lapse:"steady",done:false});
    V.asd=a;btn.click();
    const out={};const ids=()=>PC.checkPlansAll().map(f=>f.id);
    out.fresh=ids();
    /* Every quads lift out of the week. */
    const sp=st.split(),keep=JSON.stringify(sp.days);
    sp.days.forEach(d=>{d.ex=d.ex.filter(e=>X.muscleOf(e.name)!=="Quads");});
    const f=PC.checkPlansAll().find(x=>x.id==="drift-train");
    out.train=f?[f.sev,/taken out of/.test(f.why),/Quads: .* under the/.test(f.why),f.fix.act]:null;
    out.noVolLow=!PC.checkPlansAll().some(x=>x.id==="vol-low");
    /* Put it back. */
    const b=document.createElement("button");b.setAttribute("data-pcfix","drift-train");document.body.appendChild(b);b.click();
    out.back=JSON.stringify(st.split().days)===keep&&!ids().includes("drift-train");
    /* Calories up to maintenance on a fat-loss plan. */
    st.S.goals.kcal=st.S.goals.kcal+600;
    const ff=PC.checkPlansAll().find(x=>x.id==="drift-food");
    out.food=ff?[ff.sev,/weight will hold/.test(ff.why)]:null;
    return out;});
  eq(r.fresh,[],"nothing on the plan just built");
  eq(r.train,[2,true,true,"restore-train"],"the quads lifts taken out: named, what it costs, Put it back");
  eq(r.noVolLow,true,"one card for the change, not a second about volume");
  eq(r.back,true,"Put it back returns the week the coach built");
  eq(r.food,[2,true],"calories raised on fat loss: the weight will hold");
});
/* Inside a workout a change is for that day; one that repeats is said (owner, 21 Dec):
   an exercise left untouched in two of a day's last three workouts is named with what
   dropping it costs, and Take it out does it; one replaced by the same exercise twice is
   offered as the plan, and Make … the plan does it. Once is nothing. */
await test("Coach spots a workout change that repeats: a skip twice is named with its cost; a swap twice becomes the plan in one tap",async page=>{
  await page.waitForTimeout(1200);
  const r=await page.evaluate(async()=>{
    const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    const st=await import("/js/state.js"),PC=await import("/js/engine/plancheck.js"),S=st.S,sp=st.split(),d=sp.days.find(x=>x.ex.length>=3);
    const a=d.ex[1].name,b=d.ex[2].name,mk=(i,o)=>Object.assign({id:"wd"+i,date:"2026-12-0"+i,dayId:d.id,dayName:d.name,entries:[{name:d.ex[0].name,sets:[{w:20,r:8}]}]},o);
    const out={};const find=()=>PC.checkPlansAll().find(f=>f.id==="drift-workout");
    S.sessions.push(mk(1,{skipped:[a]}));out.once=!!find();
    S.sessions.push(mk(2,{skipped:[a]}));const f=find();out.skip=f?[f.fix.act,f.fix.name===a]:null;
    const btn=document.createElement("button");btn.setAttribute("data-pcfix","drift-workout");document.body.appendChild(btn);btn.click();
    out.dropped=!st.split().days.find(x=>x.id===d.id).ex.some(e=>e.name===a);
    S.sessions.push(mk(3,{entries:[{name:"Dumbbell Bench Press",swapFor:b,sets:[{w:20,r:8}]}]}));
    S.sessions.push(mk(4,{entries:[{name:"Dumbbell Bench Press",swapFor:b,sets:[{w:20,r:8}]}]}));
    const g=find();out.swap=g?[g.fix.act,g.fix.with]:null;btn.click();
    out.swapped=st.split().days.find(x=>x.id===d.id).ex.some(e=>e.name==="Dumbbell Bench Press")&&!st.split().days.find(x=>x.id===d.id).ex.some(e=>e.name===b);
    return out;});
  eq(r.once,false,"one skip is a one-off");
  eq(r.skip,["wo-drop",true],"skipped twice: named, Take it out offered");
  eq(r.dropped,true,"taken out");
  eq(r.swap,["wo-swap","Dumbbell Bench Press"],"swapped twice: offered as the plan");
  eq(r.swapped,true,"made the plan");
});
await test("Rest band (owner, 21 Dec: the stopwatch pushed it and Log set off the right edge): nothing in the workout runs past the screen at 390, 375, 360 or 320",async page=>{
  await startWorkout(page);await page.tap('[data-logset]');
  const bad={};
  for(const w of [390,375,360,320]){await page.setViewportSize({width:w,height:800});await pause(page,400);
    const o=await page.evaluate(()=>{const W=document.documentElement.clientWidth;return [...document.querySelectorAll('.sess *')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.right>W+1;}).slice(0,3).map(e=>e.className||e.tagName);});
    if(o.length)bad[w]=o;}
  eq(bad,{},"nothing past the right edge");
});
/* 3.60 (owner, 22 Dec: "both in the right sequence", Progress Overview then Profile). */
await test("Overview and Profile drawn (3.60): the goal's lane on the trend, each highlight's history, each workout's muscles; the week, the macros and the look on Profile",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js");const S=st.S;S.profile.goal="lose";
    const iso=n=>{const x=new Date(Date.now()-n*864e5);return new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
    S.body=[];for(let k=27;k>=0;k-=3)S.body.push({date:iso(k),weight:+(90-(27-k)*0.05).toFixed(1)});st.saveDB();});
  await tapTab(page,"progress");await pause(page,600);
  const o=await page.evaluate(()=>({lane:!!document.querySelector(".pghero .pgchart-band"),key:!!document.querySelector(".pghero .pglane"),
    figs:document.querySelectorAll(".pghl-f svg").length,rows:document.querySelectorAll(".pgrow2 .pgrow-f .bmap").length}));
  eq([o.lane,o.key,o.figs>=2,o.rows>=2],[true,true,true,true],"lane and its key, highlight drawings, workout figures (front and back)");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="profile";V.pset=true;(await import("/js/ui/render.js")).render();});await pause(page,500);
  const p=await page.evaluate(()=>({ring:document.querySelectorAll('[data-sheet="set_food"] .pf-ring circle').length,sw:!!document.querySelector('[data-sheet="set_app"] .pf-sw'),
    goal:0}));
  await page.evaluate(async()=>{(await import("/js/ui/view.js")).V.pset=false;(await import("/js/ui/render.js")).render();});await pause(page,300);
  p.goal=!!(await page.$(".pid-gi svg"));
  eq([p.ring,p.sw,p.goal],[3,true,true],"the macros as a ring of three, the palette's swatch, the goal's icon");
});
await test("Progress views (owner, 22 Dec: Habits' heading jumped up from Body's card): each view's first words sit at the same height under the range",async page=>{
  await tapTab(page,"progress");await pause(page,400);
  const ink=[];
  for(const tab of ["overview","body","habits"]){
    ink.push(await page.evaluate(async(tab)=>{const V=(await import("/js/ui/view.js")).V;V.ptab=tab;(await import("/js/ui/render.js")).render();await new Promise(r=>setTimeout(r,300));
      const hd=document.querySelector(".pghead").getBoundingClientRect().bottom,sec=document.querySelector(".psec"),w=document.createTreeWalker(sec,NodeFilter.SHOW_TEXT);
      let n,top=1e9;while(n=w.nextNode()){if(!n.data.trim())continue;const r=document.createRange();r.selectNodeContents(n);const b=r.getBoundingClientRect();if(b.height>0&&b.top<top)top=b.top;}
      return Math.round(top-hd);},tab));}
  if(Math.max(...ink)-Math.min(...ink)>4)throw new Error("first words at "+JSON.stringify(ink));
});
/* 3.63 (owner, 22 Dec: the other app "took no space, and used the space better, while the
   drawings in Bunyan look really cool, I don't really care about the greeting"). */
await test("Training's top (3.63): one row with the person, the date and what is done, the sky behind it, the week under it; no greeting; the Today card within 230 px of the top",async page=>{
  await tapTab(page,"train");await pause(page,500);
  const r=await page.evaluate(()=>{const w=document.querySelector(".wkr"),c=document.querySelector('#app [data-k="today"]'),h=w.querySelector(".wkr-h");
    return {greet:/Good (Morning|Afternoon|Evening)/.test(document.querySelector("#app").textContent),av:!!h.querySelector(".havatar[data-prof]"),
      date:h.querySelector(".wkr-ti b").textContent,done:/of/.test(h.querySelector(".wkr-p").textContent),sky:!!w.querySelector(".top-sky"),
      cal:!!h.querySelector(".wkr-cal"),gap:Math.round(c.getBoundingClientRect().top-w.getBoundingClientRect().top),
      words:[...w.querySelectorAll(".wkr-t")].every(e=>!e.offsetHeight)};});
  eq([r.greet,r.av,/\d/.test(r.date),r.done,r.sky,r.cal,r.gap<=230,r.words],[false,true,true,true,true,true,true,true],"compact top: "+r.gap+" px, "+r.date);
});
/* 3.64 (owner, 22 Dec: the reference app's "You" in place of Progress, Bunyan's way). */
await test("Overview (3.64): activity by week with Duration, Volume and Workouts; muscle recovery from the coach's model, all muscles a tap away; the split and the week's muscles are on Strength",async page=>{
  await tapTab(page,"progress");await pause(page,600);
  const a=await page.evaluate(()=>({bars:document.querySelectorAll(".pgact-c rect").length,now:document.querySelectorAll(".pgact-c rect.now").length,
    chips:[...document.querySelectorAll("[data-pmet]")].map(b=>b.dataset.pmet),week:!!document.querySelector(".pgcard .pgwk-d")}));
  eq([a.bars>=4,a.now,a.chips,a.week],[true,1,["n","dur","vol"],false],"weekly bars, this week lit, three figures that choose them, the old week dots gone");
  /* Volume is Σ weight × reps of the working sets in the weeks drawn (CLAUDE.md). */
  await page.tap('[data-pmet="vol"]');await pause(page,300);
  const v=await page.evaluate(async()=>{const st=await import("/js/state.js"),sc=await import("/js/engine/schedule.js"),U=await import("/js/util.js"),un=await import("/js/units.js");
    const ws=sc.addDays(sc.weekStartOf(U.today()),-7*(document.querySelectorAll(".pgact-c rect").length-1));let kg=0;st.S.sessions.filter(s=>s.date>=ws).forEach(s=>s.entries.forEach(e=>(e.sets||[]).forEach(x=>{if(!x.wu)kg+=(+x.w||0)*(+x.r||0);})));
    return [document.querySelector(".pgact-b.on b").textContent.replace(/\D/g,""),String(Math.round(un.toDisp(kg)))];});
  eq(v[0],v[1],"the volume of the weeks drawn");
  const rc=await page.evaluate(async()=>{const R=await import("/js/engine/recovery.js"),st=await import("/js/state.js"),U=await import("/js/util.js");
    const low=R.muscleStatus(st.split(),U.today()).list;
    return {row:document.querySelectorAll(".pgrc-row .pgrc-m").length===Math.min(5,low.length),
      all:document.querySelectorAll(".pgrc-all li").length,figs:document.querySelectorAll(".pgrc-map .bmap").length,
      match:low.every(x=>[...document.querySelectorAll(".pgrc-all li")].some(li=>li.textContent.indexOf(x.pct+"%")>=0))};});
  eq([rc.row,rc.all,rc.figs,rc.match],[true,11,2,true],"the body front and back, those still recovering, eleven in the list, the coach's numbers");
  await page.tap('[data-ptab="strength"]');await pause(page,500);
  eq(await page.evaluate(()=>[!!document.querySelector(".pgbody svg"),!!document.querySelector(".pgsp polygon.v")]),[true,true],"on Strength: this week's muscles on the body; the split");
});
/* 3.70 (owner, 23 Dec: recovery "dynamic … actually change based on the load"). */
await test("Recovery (3.70): moves with the load and the days; a helper muscle is counted; the next workout's verdict is the week's; after weeks off it says so; one set of numbers on Progress, Change workout and Quick workout",async page=>{
  const at=(ago,n)=>page.evaluate(async([ago,n])=>{const st=await import("/js/state.js"),S=st.S,U=await import("/js/util.js"),D=await import("/js/engine/dayplan.js");
    S.sessions=[{id:"r1",date:D.addDaysISO(U.today(),-ago),dayName:"Push",activeMs:3e6,entries:[{name:"Barbell Bench Press - Medium Grip",muscle:"Chest",sets:Array.from({length:n},()=>({w:60,r:8,rpe:8}))}]}];st.saveDB();
    const V=(await import("/js/ui/view.js")).V;V.tab="progress";V.ptab="overview";(await import("/js/ui/render.js")).render();
    const R=await import("/js/engine/recovery.js"),g={};R.muscleStatus(st.split(),U.today()).list.forEach(x=>{g[x.m]=x.pct;});const li=[...document.querySelectorAll(".pgrc-all li")];const of=n=>li.find(l=>l.querySelector("b").textContent===n);
    const nx=R.nextWorkout(st.split());
    return {chest:g.Chest==null?100:g.Chest,shown:of("Chest").querySelector(".pgrc-p").textContent,sh:of("Shoulders").textContent,cls:of("Biceps").className,soon:nx?nx.soon===!!R.tooSoon(st.split(),nx.date):true,h:document.querySelector(".pgrc-t1").textContent};},[ago,n]);
  const a=await at(0,2),b=await at(0,8),c=await at(1,8),d=await at(2,8),e=await at(3,8),f=await at(2,3),z=await at(50,4);
  eq([a.chest>b.chest,c.chest>b.chest,d.chest>c.chest&&d.chest<100,e.chest,f.chest],[true,true,true,100,100],"load and days: "+[a,b,c,d,e,f].map(x=>x.chest));
  eq(c.shown,"≈"+c.chest+"%","the card shows the model's figure");
  eq([/Helped with other lifts/.test(c.sh),c.cls],[true,"idle"],"the bench press worked the shoulders; biceps have not been trained");
  eq([a,b,c,d,e,f,z].every(x=>x.soon),true,"too soon on Progress is too soon on the week");
  eq([/Rested/.test(z.h),!!(await page.$(".pgrc-row"))],[true,false],"fifty days off: rested, and no row of 100%s");
});
/* 3.65 (owner, 22 Dec: the reference's Measurements, Bunyan's way). */
await test("Body (3.65): the month's weigh-ins as a calendar, weeks with two ticked, what the trend still needs; a goal weight of the user's own with its date only from the trend",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),U=await import("/js/util.js"),sc=await import("/js/engine/schedule.js"),S=st.S;
    S.profile.goal="lose";delete S.profile.goalW;S.body=[sc.addDays(U.today(),-3),U.today()].map((d,i)=>({date:d,weight:90-i*0.3}));st.saveDB();
    const V=(await import("/js/ui/view.js")).V;V.tab="progress";V.ptab="body";(await import("/js/ui/render.js")).render();});await pause(page,500);
  const a=await page.evaluate(()=>({cells:document.querySelectorAll(".pgwg-c").length,on:document.querySelectorAll(".pgwg-c.on").length,
    now:document.querySelectorAll(".pgwg-c.now").length,n:document.querySelector(".pgwg-n b").textContent,need:document.querySelector(".pgwg-s").textContent,
    set:!!document.querySelector(".pggoal-set"),goal:!!document.querySelector(".pggoal")}));
  eq([a.cells,a.on,a.now,a.n,/2 more/.test(a.need),a.set,a.goal],[35,2,1,"2",true,true,false],"five weeks, two weighed, today marked, two more to read a trend, no goal until one is set");
  await page.tap(".pggoal-set");await pause(page,400);
  await page.evaluate(()=>{const f=document.getElementById("in_gw");f.value="85";f.dispatchEvent(new Event("input",{bubbles:true}));});
  await page.tap("[data-savegoalw]");await pause(page,500);
  const g=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;
    return {kg:S.profile.goalW,from:S.profile.goalW0,left:document.querySelector(".pggoal-l").textContent,eta:/^On your plan: /.test((document.querySelector(".pggoal-e")||{}).textContent||"")};});
  eq([g.kg,g.from,/4\.7/.test(g.left),g.eta],[85,89.7,true,true],"saved in kilograms with the weight it was set at; 4.7 to go; without a trend, the plan's date and said as the plan's (3.81)");
  await page.tap(".pggoal");await pause(page,400);await page.tap("[data-cleargoalw]");await pause(page,400);
  eq(await page.evaluate(async()=>[(await import("/js/state.js")).S.profile.goalW,!!document.querySelector(".pggoal-set")]),[undefined,true],"removed");
});
/* 3.66–3.68 (owner, 22 Dec: the reference's Library, Bunyan's way). */
await test("Exercises (3.66): a rail of drawn muscles with the coach's recovery, a tap filters and a second clears; the equipment tray; the grid with hearts",async page=>{
  await coach(page,"train","exercises");
  const r=await page.evaluate(async()=>{const X=await import("/js/data/exercises.js"),R=await import("/js/engine/recovery.js"),st=await import("/js/state.js"),U=await import("/js/util.js");
    const low={};R.muscleStatus(st.split(),U.today()).list.forEach(x=>{low[x.m]=x.pct;});
    const tiles=[...document.querySelectorAll("#app .mrail .mtile[data-exm]")];
    return {n:tiles.length,want:X.MUSCLES.length,fav:!!document.querySelector("#app .mrail .mtile-fav"),figs:document.querySelectorAll("#app .mrail .bmap").length,
      badges:tiles.every(b=>{const m=b.dataset.exm,bd=b.querySelector(".mtile-r");return low[m]==null?!bd:!!bd&&bd.textContent===low[m]+"%";})};});
  eq([r.n,r.fav,r.figs>=r.want-2,r.badges],[r.want,true,true,true],"every muscle drawn, favourites first, each badge the coach's figure");
  await page.tap('#app .mrail [data-exm="Chest"]');await pause(page,400);
  eq(await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,X=await import("/js/data/exercises.js");
    return [V.exm,[...document.querySelectorAll("#app .libtrow[data-exdetail]")].every(b=>X.muscleOf(b.dataset.exdetail)==="Chest"),document.querySelector('#app .mrail [data-exm="All"]')?.getAttribute("aria-pressed")];}),["Chest",true,"true"],"Chest only");
  await page.tap('#app .mrail .mtile.a');await pause(page,400);
  eq(await ev(page,"V.exm"),"All","a second tap clears it");
  await page.tap("#app [data-exeopen]");await pause(page,300);
  eq(await page.evaluate(()=>document.querySelectorAll("#app .extray [data-exe]").length),9,"any, and the eight kinds of kit, drawn");
  await page.tap('#app .extray [data-exe="Dumbbell"]');await pause(page,400);
  eq(await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;return [V.exe,!!document.querySelector("#app .extray"),[...document.querySelectorAll("#app .libtrow .trow-s")].every(s=>/Dumbbell/.test(s.textContent))];}),["Dumbbell",false,true],"dumbbell only, the tray closed");
  await page.tap("#app [data-exgrid]");await pause(page,400);
  const g=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;return [S.prefs.exgrid,document.querySelectorAll("#app .exgrid .excard").length>0,!!document.querySelector("#app .excard img")];});
  eq(g,[true,true,true],"a grid of pictured cards, kept as a setting");
  const nm=await page.evaluate(()=>document.querySelector("#app .excard-f").dataset.fav);
  await page.tap("#app .excard-f");await pause(page,300);
  eq(await page.evaluate(async(n)=>{const S=(await import("/js/state.js")).S;return [S.favs.indexOf(n)>=0,document.querySelector("#app .excard-f").getAttribute("aria-pressed")];},nm),[true,"true"],"kept from the card");
});
await test("Your own exercise (3.67): name, how it's logged, kit, main and other muscles on the figure; it counts as that from then on",async page=>{
  await coach(page,"train","exercises");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.exq="Wall Angel Hold";(await import("/js/ui/render.js")).render();});
  await page.evaluate(()=>{const b=document.createElement("button");b.dataset.customex="1";b.id="tcx";document.getElementById("app").appendChild(b);});
  await page.tap("#tcx");await pause(page,400);
  eq(await page.evaluate(()=>[document.getElementById("nx_n").value,document.getElementById("nxSave").disabled]),["Wall Angel Hold",true],"the search as its name; no saving without a muscle");
  await page.tap('[data-nxk="timed"]');await pause(page,200);
  await page.tap('[data-nxm="Shoulders"]');await pause(page,200);
  await page.tap('[data-nxx="Back"]');await pause(page,200);
  eq(await page.evaluate(()=>[document.querySelectorAll(".nwx-body .p").length>0,document.querySelectorAll(".nwx-body .s").length>0,document.getElementById("nxSave").disabled]),[true,true,false],"the figure lights the main muscle and shades the other");
  await page.tap("[data-nxsave]");await pause(page,500);
  const r=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,X=await import("/js/data/exercises.js");const m=S.myEx[S.myEx.length-1];
    return [m.n,m.k,m.m,m.x,X.kindOf(m.n),X.muscleOf(m.n),X.secondaryOf(m.n),X.LIB.some(l=>l[0]===m.n)];});
  eq(r,["Wall Angel Hold","timed","Shoulders",["Back"],"timed","Shoulders",["Back"],true],"kept, and read as a timed shoulder hold that also works the back");
});
const GL="#sheet .gen-list [data-exdetail]",gnames=page=>page.$$eval(GL,a=>a.map(b=>b.dataset.exdetail));
await test("Quick workout (3.68, 3.69): recovered muscles, kit and limits kept, pictured lifts only, never over the minutes asked; every muscle shown gets an exercise; add and take off a muscle, choose the kit, swap one and only one, reset; started outside the plan",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.gear=["Dumbbell"];st.S.profile.limits=["knee"];st.saveDB();});
  await tapTab(page,"train");await pause(page,400);
  eq(await page.$("#app [data-gen]"),null,"no card of its own on Training");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("another");});await pause(page,300);
  await page.tap("#sheet [data-gen]");await pause(page,500);
  const a=await page.evaluate(async()=>{const X=await import("/js/data/exercises.js"),P=await import("/js/engine/plan.js");
    const names=[...document.querySelectorAll("#sheet .gen-list [data-exdetail]")].map(b=>b.dataset.exdetail);
    return {n:names.length,kit:names.every(n=>P.usable(n,["Dumbbell"])),lim:names.every(n=>!P.avoids(n,["knee"])),pics:names.every(n=>!!X.exThumb(n)),names};});
  eq([a.n>0,a.kit,a.lim,a.pics],[true,true,true,true],"dumbbells or nothing, nothing for the knee, every one pictured: "+a.names.join(", "));
  for(const m of [20,30,45,60,75]){await page.tap('#sheet [data-genmins="'+m+'"]');await pause(page,150);
    const x=await page.evaluate(async()=>{const G=(await import("/js/ui/gen.js")).genNow();return [G.mins,G.targets.every(t=>G.ex.some(e=>e.muscle===t.m)),document.querySelectorAll("#sheet .gen-m").length===G.targets.length];});
    if(x[0]>m)throw new Error(m+" min asked, "+x[0]+" given");eq(x.slice(1),[true,true],m+" min: every target muscle has an exercise");}
  await page.tap('#sheet [data-genfocus="push"]');await pause(page,250);
  eq(await page.evaluate(async()=>{const X=await import("/js/data/exercises.js");return [...document.querySelectorAll("#sheet .gen-list [data-exdetail]")].every(b=>["Chest","Shoulders","Triceps","Core"].indexOf(X.muscleOf(b.dataset.exdetail))>=0);}),true,"push");
  await page.tap("#sheet [data-genaddm]");await pause(page,200);await page.tap('#sheet [data-genput="Biceps"]');await pause(page,250);
  eq(!!(await page.$('#sheet [data-genrm="Biceps"]')),true,"biceps added");
  await page.tap('#sheet [data-genrm="Chest"]');await pause(page,250);
  eq([!!(await page.$('#sheet [data-genrm="Chest"]')),!!(await page.$('#sheet [data-genrm="Biceps"]'))],[false,true],"chest taken off, biceps kept");
  const b4=await gnames(page);await page.tap("#sheet [data-genswap] >> nth=0");await pause(page,250);const af=await gnames(page);
  eq([af[0]!==b4[0],JSON.stringify(af.slice(1))===JSON.stringify(b4.slice(1))],[true,true],"one swapped, the others as they were: "+b4[0]+" → "+af[0]);
  await page.tap("#sheet [data-genkit]");await pause(page,200);await page.tap('#sheet [data-gengear="Dumbbell"]');await pause(page,250);
  eq([await page.evaluate(async()=>{const X=await import("/js/data/exercises.js");return [...document.querySelectorAll("#sheet .gen-list [data-exdetail]")].every(b=>X.EXDB[b.dataset.exdetail].e==="Bodyweight");}),await ev(page,"S.gear")],[true,["Dumbbell"]],"body weight only for this one; the profile's kit untouched");
  await page.tap("#sheet [data-genreset]");await pause(page,250);
  eq([await ev(page,"[V.sd.focus,V.sd.ms,V.sd.gear]"),await page.$("#sheet [data-genreset]")],[["ready",null,null],null],"reset");
  const want=await gnames(page);
  await page.tap("#sheet [data-gendo]");await pause(page,600);
  eq(await ev(page,"[!!S.active,S.active&&S.active.dayId,S.active&&S.active.entries.map(e=>e.name)]"),[true,null,want],"started as made, outside the plan's rotation");
});
await test("Filling a day (3.69): an empty day takes what the program is missing, dosed as the program, nothing it has twice; Undo; a new program filled for the days asked",async page=>{
  await coach(page,"train","programs");
  await page.tap("[data-newsplit]");await pause(page,300);await page.fill("#np_n","Home four");await page.tap('[data-npdays="4"]');await pause(page,200);
  eq(await page.inputValue("#np_n"),"Home four","the name stays as the days are picked");
  await page.tap('[data-npgo="empty"]');await pause(page,400);
  const id=await ev(page,"V.previewId");
  const kinds=[];
  for(let i=0;i<4;i++){await page.tap(".bkday.blank .dmain");await pause(page,300);await page.tap(".dfill [data-genday]");await pause(page,400);
    await page.tap('#sheet [data-gendo="day"]');await pause(page,400);
    kinds.push(await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,st=await import("/js/state.js"),X=await import("/js/data/exercises.js");const d=st.dayOf(V.dayId);
      const lo=d.ex.filter(e=>["Quads","Hamstrings","Glutes","Calves"].indexOf(X.muscleOf(e.name))>=0).length;return [d.ex.length>0&&d.ex.every(e=>e.id&&e.sets>0&&e.rest>0),lo>d.ex.length/2?"lower":"upper"];}));
    await page.tap("[data-back]");await pause(page,400);}
  eq(kinds.map(k=>k[0]),[true,true,true,true],"each day filled");
  /* A day with exercises already: the time counts them, and what is added keeps it inside. */
  await page.tap(".bkday .dmain");await pause(page,300);await page.tap("[data-genday]");await pause(page,300);
  const more=await page.evaluate(async()=>{const G=await import("/js/ui/gen.js"),V=(await import("/js/ui/view.js")).V,st=await import("/js/state.js"),d=st.dayOf(V.sd.day),g=G.genNow();
    return [g.had===d.ex.length,g.mins<=V.sd.mins||!g.ex.length,g.ex.every(e=>!d.ex.some(x=>x.name===e.name))];});
  eq(more,[true,true,true],"the day's own time counted, nothing repeated");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await page.tap("[data-back]");await pause(page,300);
  eq(kinds.map(k=>k[1]).sort(),["lower","lower","upper","upper"],"filled one after another, an upper and lower week: "+kinds.map(k=>k[1]));
  eq(await page.evaluate(async(id)=>{const C=await import("/js/engine/coverage.js"),st=await import("/js/state.js");const c=C.coverage(st.S.programs.find(p=>p.id===id));return c.state==="part"||c.list.every(x=>x.sets>0);},id),true,"every main muscle trained");
  await coach(page,"train","programs");await page.tap("[data-newsplit]");await pause(page,300);await page.fill("#np_n","Two for me");await page.tap('[data-npdays="2"]');await page.tap('[data-npgo="fill"]');await pause(page,500);
  eq(await ev(page,"(function(){var p=S.programs.find(x=>x.name==='Two for me');return [p.days.length,p.days.every(d=>d.ex.length>0),S.activeProgram===p.id,V.train]})()"),[2,true,false,"builder"],"two days built, in the builder, not active yet");
});
await test("Sessions full (3.77): an amber line on the program opens the coach's card, with the fixes it tried; kept as it is, both go; the check-in does not ask for what cannot move",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S;S.programs=[];S.activeProgram=null;S.sessions=[];Object.assign(S.profile,{goal:"lose",level:"experienced",days:3,mins:30,wd:[1,3,5],stress:"normal",sleep:8});(await import("/js/engine/plan.js")).buildPlan();st.saveDB();});
  await coach(page,"train","program");
  eq([!!(await page.$(".covalert")),!!(await page.$(".bcov"))],[true,false]);
  await page.tap(".covalert");await pause(page,600);
  eq(await page.evaluate(async()=>{const c=document.querySelector('[data-k="pc:vol-fit"]'),r=c&&c.getBoundingClientRect(),ck=(await import("/js/engine/checkin.js")).checkinOpen();
    return [!!c,r&&r.top<innerHeight&&r.bottom>0,c&&c.querySelectorAll(".bcov-l li").length,!!ck&&ck.changes.some(x=>x.kind==="balance"&&x.low.length)];}),[true,true,8,false],"the card, in view");
  await page.tap('[data-k="pc:vol-fit"] [data-pckeep]');await pause(page,400);
  eq(await page.$('[data-k="pc:vol-fit"]'),null);
  await coach(page,"train","program");eq([!!(await page.$(".covalert")),!!(await page.$(".bcov"))],[false,true],"kept: the page shows its card, no alert");
});
await test("The coach tries the fixes first (3.80, owner 22 Dec): the card offers only what works, marks the best, one tap does it and ends the card, Undo brings all of it back; equipment changed in Settings is noticed and the week adapted; the assessment's plan offers the same",async page=>{
  const setup=(gear,days,mins)=>page.evaluate(async a=>{const st=await import("/js/state.js"),S=st.S;S.programs=[];S.activeProgram=null;S.sessions=[];S.pcDismiss={};S.gear=a[0];Object.assign(S.profile,{goal:"lose",level:"some",days:a[1],mins:a[2],wd:[],focus:[],limits:[],stress:"normal",sleep:8});(await import("/js/engine/plan.js")).buildPlan();st.saveDB();(await import("/js/ui/render.js")).render();},[gear,days,mins]);
  await setup(["Bodyweight","Band"],4,60);
  await coach(page,"train","program");await page.tap(".covalert");await pause(page,600);
  const C='[data-k="pc:vol-fit"]';
  const rows=await page.$$eval(C+" .solv-r",a=>a.map(b=>[b.dataset.opt,!!b.querySelector(".asrec")]));
  if(!rows.length||rows.some(r=>/^[md]\d/.test(r[0]))||rows.filter(r=>r[1]).length!==1||!rows[0][1])throw new Error("rows: "+JSON.stringify(rows));
  await page.tap(C+" .solv-r");await pause(page,500);
  eq(await page.evaluate(async()=>{const s=await import("/js/state.js"),X=await import("/js/engine/solve.js");return [s.S.gear.includes("Dumbbell"),X.measure(s.split(),s.S.profile).low,!!document.querySelector('[data-k="pc:vol-fit"]')];}),[true,[],false],"done: the kit is kept, every muscle covered, no card");
  await page.evaluate(()=>document.querySelector("#toast button,.toast button").click());await pause(page,500);
  eq(await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;return [S.gear,!!document.querySelector('[data-k="pc:vol-fit"]')];}),[["Bodyweight","Band"],true],"undone: as it was");
  /* Equipment changed in Settings: one off leaves the rest on, and the coach sees it. */
  await setup(null,4,60);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("gear");});await pause(page,400);
  for(const g of ["Barbell","Machine","Cable"]){await page.tap('#sheet [data-gear="'+g+'"]');await pause(page,150);}
  eq((await ev(page,"S.gear")).slice().sort(),["Band","Bodyweight","Dumbbell","Kettlebell","Other"],"the others stay");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});
  await coach(page,"train","program");await page.tap('.covalert[data-pcopen="setup"]');await pause(page,600);
  await page.tap('[data-pcfix="setup"]');await pause(page,500);
  eq(await page.evaluate(async()=>{const s=await import("/js/state.js"),X=await import("/js/engine/solve.js");return [X.misfits(s.split(),s.S.profile,s.S.gear),!!document.querySelector('[data-pcfix="setup"]')];}),[[],false],"nothing in the week needs what is not there");
  /* The assessment's plan: the same tried fixes, taken into the answers. */
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");V.tab="coach";V.assess=true;V.asd=A.draftFrom();Object.assign(V.asd,{gear:"custom",gearx:["Band"],days:4,mins:60,level:"some",goal:"lose"});V.asd.step=A.STEPS.indexOf("result");(await import("/js/ui/render.js")).render();});await pause(page,700);
  await page.tap('#app [data-asopt]');await pause(page,500);
  eq(await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;return [V.asd.gearx.includes("Dumbbell"),document.querySelectorAll("#app [data-asopt],#app .as-short").length];}),[true,0],"taken in, and nothing left short");
  /* The question's title is plain words, not the search field's pill. */
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");V.asd.step=A.STEPS.indexOf("week");(await import("/js/ui/render.js")).render();});await pause(page,400);
  eq(await page.evaluate(()=>{const q=document.querySelector("#app .as-q"),s=getComputedStyle(q),r=q.getBoundingClientRect(),n=q.nextElementSibling.getBoundingClientRect();return [s.position,s.borderTopWidth,r.bottom<=n.top];}),["static","0px",true],"its own room above the answers");
});
await test("The road to the goal weight (3.81, owner 22 Dec): one date on Coach and Body; behind, the coach offers steps with the date each gives, one tap moves the target and Undo puts it back; kept, the later date is the plan; reached, it offers to hold; never a road under the healthy range",async page=>{
  const setup=(slope,goalW,eat)=>page.evaluate(async a=>{const st=await import("/js/state.js"),S=st.S,U=await import("/js/util.js"),Sc=await import("/js/engine/schedule.js"),V=(await import("/js/ui/view.js")).V;
    S.pcDismiss={};S.sessions=[];S.gear=null;delete S.energy;Object.assign(S.profile,{age:25,height:164,weight:86,sex:"m",goal:"lose",level:"some",days:4,mins:60,job:"desk",activity:1.4,sleep:8,stress:"normal",goalW:a[1],goalW0:88,goalWd:Sc.addDays(U.today(),-42)});delete S.profile.goalEta;delete S.profile.paceAt;
    S.body=[];for(let i=42;i>=0;i-=3)S.body.push({date:Sc.addDays(U.today(),-i),weight:+(86-a[0]*i/7+(i%2?.2:-.2)).toFixed(1)});
    S.programs=[];S.activeProgram=null;(await import("/js/engine/plan.js")).buildPlan();Object.assign(S.goals,(await import("/js/engine/formulas.js")).macroTargets());
    S.days={};for(let i=1;i<13;i++)S.days[Sc.addDays(U.today(),-i)]={meals:{Lunch:{items:[{n:"x",kcal:S.goals.kcal+a[2],p:S.goals.p,c:100,f:50}]}}};S.ckDone=Sc.weekStartOf(U.today());S.moDone=null;V.advall=true;st.saveDB();(await import("/js/ui/render.js")).render();},[slope,goalW,eat||0]);
  const C='[data-k="pc:road"]';
  await setup(-0.5,78);await coach(page,"coach");
  eq([await page.$eval(".road .pgchip",e=>e.classList.contains("ok")),!!(await page.$(".road-g .road-now")),!!(await page.$(C))],[true,true,false],"on the road: drawn, nothing asked");
  const line=await page.evaluate(async()=>(await import("/js/ui/road.js")).roadLine());
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="progress";V.ptab="body";(await import("/js/ui/render.js")).render();});await pause(page,500);
  eq(await page.$eval(".pggoal-e",e=>e.textContent),line,"Body says the same");
  await setup(-0.18,78);await coach(page,"coach");
  const k0=await ev(page,"S.goals.kcal"),opts=await page.$$eval(C+" .solv-r",a=>a.map(b=>b.dataset.opt));
  eq(opts,["k-100","k-200"],"behind, eating on target: two steps");
  await page.tap(C+' [data-opt="k-100"]');await pause(page,500);
  eq([await ev(page,"S.goals.kcal"),!!(await page.$(C))],[k0-100,false],"taken: the target moved, and two weeks to see it work");
  await page.evaluate(()=>document.querySelector("#toast button,.toast button").click());await pause(page,500);
  eq([await ev(page,"S.goals.kcal"),!!(await page.$(C))],[k0,true],"undone");
  await page.tap(C+" [data-pckeep]");await pause(page,500);
  eq([await ev(page,"S.goals.kcal"),!!(await page.$(C)),await page.$eval(".road .pgchip",e=>e.classList.contains("slow"))],[k0,false,false],"kept: the later date is the plan, so not behind it");
  await setup(-0.18,78,500);await coach(page,"coach");
  eq(await page.$$eval(C+" .solv-r",a=>a.map(b=>b.dataset.opt)),["eat"],"eating well over: the target is left alone");
  await setup(-0.5,86.4);await coach(page,"coach");
  await page.tap('[data-pcfix="goal-reached"]');await pause(page,500);
  eq([await ev(page,"S.profile.goal"),!!(await page.$('[data-pcfix="goal-reached"]'))],["maintain",false],"there: held");
  await setup(-0.5,48);await coach(page,"coach");
  eq([await page.$$eval(".road-g",a=>a.length),/49/.test(await page.$eval(".road",e=>e.textContent))],[0,true],"no road under the healthy range, and why");
});
await test("A repaint with nothing changed asks nothing of the page (3.82): no attribute of the whole page written again, a drawing left alone, the coach's reading kept; no timer awake while none runs",async page=>{
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="progress";V.ptab="overview";(await import("/js/ui/render.js")).render();});await pause(page,900);
  const r=await page.evaluate(async()=>{const R=await import("/js/ui/render.js"),H=await import("/js/engine/head.js");const seen=[];
    const mo=new MutationObserver(l=>l.forEach(m=>{if(m.target===document.documentElement||(m.target.closest&&m.target.closest("svg.bmap")))seen.push(m.target.nodeName+" "+(m.attributeName||m.type));}));
    /* The first paint of a page may put today's record in place; from then on nothing moves. */
    R.render();const h=H.headNow();await 0;mo.observe(document.documentElement,{subtree:true,attributes:true,childList:true});R.render();R.render();await 0;mo.disconnect();return [seen,H.headNow()===h];});
  eq(r,[[],true]);
});
await test("Assessment (owner, 22 Dec): the foods page fills in when the food list lands late, and can be asked for again when it fails; a new question comes in whole, its buttons not travelling from the last one's; the coach's button is not on Next",async(page,env)=>{
  let mode="slow",n=0;
  await env.ctx.route("**/foods.json",async r=>{n++;if(mode==="fail")return r.abort();await new Promise(x=>setTimeout(x,1500));return r.continue();});
  const open=st=>page.evaluate(async st=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js"),S=(await import("/js/state.js")).S;S.prefs.anim=true;V.sheet=null;V.tab="coach";V.assess=true;V.asd=A.draftFrom();V.asd.step=A.STEPS.indexOf(st);(await import("/js/ui/render.js")).render();},st);
  await page.reload();await pause(page,1500);
  await open("likes");await pause(page,200);
  eq(await page.$$eval("#app .aslk-r",a=>a.length),0,"on its way");
  await page.waitForSelector("#app .aslk-r",{timeout:6000});
  mode="fail";await page.reload();await pause(page,1500);await open("likes");
  await page.waitForSelector("[data-asfoods]",{timeout:6000});mode="slow";await pause(page,3100);
  await page.tap("[data-asfoods]");await page.waitForSelector("#app .aslk-r",{timeout:6000});
  /* Back from the health question to the sore spots. */
  await open("health");await pause(page,500);
  eq(await page.$eval("#cfab",e=>getComputedStyle(e).display!=="none"&&!!e.querySelector(".cfab")&&e.getBoundingClientRect().height>0).catch(()=>false),false,"nothing on Next");
  await page.tap("[data-asback]");
  const moving=await page.evaluate(async()=>{let m=0;for(let i=0;i<12;i++){await new Promise(requestAnimationFrame);m+=[...document.querySelectorAll("#app .as *")].reduce((a,e)=>a+e.getAnimations().filter(x=>x.id==="settle").length,0);}return [m,document.querySelectorAll("#app .aschip").length>=5];});
  eq(moving,[0,true],"the question slides in as one");
});
await test("A card dealt with leaves in one movement (3.83, owner 22 Dec): it fades where it stood, what is under it glides up without a jump, what took its place ends in sight, and nothing of it is left; the message has its width",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S,Sc=await import("/js/engine/schedule.js"),U=await import("/js/util.js");S.prefs.anim=true;S.programs=[];S.activeProgram=null;S.sessions=[];S.pcDismiss={};S.gear=["Bodyweight","Band"];S.ckDone=Sc.weekStartOf(U.today());Object.assign(S.profile,{goal:"lose",level:"some",days:4,mins:60,wd:[],focus:[],limits:[],stress:"normal",sleep:8});(await import("/js/engine/plan.js")).buildPlan();st.saveDB();});
  await coach(page,"coach");await pause(page,900);
  await page.evaluate(()=>document.querySelector('[data-pcfix="vol-fit"]').scrollIntoView({block:"center"}));await pause(page,300);
  const r=await page.evaluate(async()=>{const under=[...document.querySelectorAll("#app .tsec")].pop(),y=()=>under.isConnected?under.getBoundingClientRect().top:null;
    const f=[y()];let ghost=0;document.querySelector('[data-pcfix="vol-fit"]').click();const t0=performance.now();
    while(performance.now()-t0<900){await new Promise(requestAnimationFrame);f.push(y());if(document.querySelector("#app .ghost"))ghost++;}
    const tot=Math.abs(f[f.length-1]-f[0]),back=f.some((v,i)=>i&&v>f[i-1]+1.5),q=[...document.querySelectorAll("#app .pcquiet,#app .cfor li")].map(b=>b.getBoundingClientRect()),m=document.querySelector(".toast").getBoundingClientRect();
    return {first:Math.abs(f[1]-f[0])<=2,tot:tot>150,back,ghost:ghost>0,left:document.querySelectorAll("#app .ghost").length,seen:q.some(b=>b.bottom>60&&b.top<innerHeight-60),wide:m.width>innerWidth*.6};});
  eq(r,{first:true,tot:true,back:false,ghost:true,left:0,seen:true,wide:true});
});
await test("The assessment from question to question (3.85, owner 22 Dec): the pieces arrive one after another from the side they lie on, Back the other way; the answers' pictures draw; a stone is laid by Next and lifted by Back; Next stays put; fast taps leave nothing behind; Animations off moves nothing",async page=>{
  await page.setViewportSize({width:390,height:844});
  const open=(step,o)=>page.evaluate(async([step,o])=>{const S=(await import("/js/state.js")).S,V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");S.prefs.anim=o.anim!==false;S.prefs.lang=o.lang||"en";
    V.asd=A.draftFrom();Object.assign(V.asd,{age:30,height:180,weight:82,sex:"m",goal:"lose"});V.asd.step=A.STEPS.indexOf(step);V.assess=true;(await import("/js/ui/render.js")).render();},[step,o||{}]);
  const move=sel=>page.evaluate(async sel=>{const nav=()=>Math.round(document.querySelector("#app:not(.stillcopy) .as-nav").getBoundingClientRect().bottom),n0=nav();
    document.querySelector(sel).click();const ps=[...document.querySelectorAll('#app .as [data-anim="asi"]')],x=e=>parseFloat(getComputedStyle(e).translate)||0,d=ps.map(e=>parseFloat(e.style.getPropertyValue("--asi-d")));
    const r={n:ps.length>4,side:Math.sign(x(ps[0])),far:Math.abs(x(ps[4]||ps[0]))>Math.abs(x(ps[0])),later:d.every((v,i)=>!i||v>=d[i-1])&&d[4]>d[0],hid:ps.every(e=>getComputedStyle(e).opacity==="0"),copy:document.querySelectorAll(".stillcopy").length,
      draws:document.getAnimations().some(a=>a.effect&&a.effect.target&&a.effect.target.closest&&a.effect.target.closest(".as-ico")),laid:document.querySelectorAll("#app .as-course i.on").length,nav:nav()-n0,wide:document.documentElement.scrollWidth-innerWidth,tall:document.documentElement.scrollHeight-innerHeight};
    await new Promise(r=>setTimeout(r,1600));
    return Object.assign(r,{left:document.querySelectorAll('.stillcopy,[data-anim="asi"]').length,seen:[...document.querySelectorAll("#app .as>*")].every(e=>getComputedStyle(e).opacity==="1")});},sel);
  await open("weight");await pause(page,300);
  eq(await move("#app [data-asnext]"),{n:true,side:1,far:true,later:true,hid:true,copy:1,draws:true,laid:5,nav:0,wide:0,tall:0,left:0,seen:true},"on: from the right, the goals' pictures drawn, the fifth stone laid");
  await open("level");await pause(page,300);
  const bk=await move("#app [data-asback]");eq([bk.side,bk.later,bk.left,bk.nav,bk.laid],[-1,true,0,0,6],"back: from the left, a stone lifted");
  const fast=await page.evaluate(async()=>{const c=s=>{const e=document.querySelector(s);if(e)e.click();};for(let i=0;i<5;i++){c("#app [data-asnext]");await new Promise(r=>setTimeout(r,60));}
    const during=document.querySelectorAll(".stillcopy").length;await new Promise(r=>setTimeout(r,1600));return [during<=1,document.querySelectorAll('.stillcopy,[data-anim="asi"]').length];});
  eq(fast,[true,0],"tapped fast: one copy at most, and nothing left");
  await open("sex");await pause(page,300);
  eq(await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,a=V.asd.age;document.querySelector("#app [data-asnext]").click();const c=document.querySelectorAll(".stillcopy [data-rul],.stillcopy .ashw[data-def]").length;await new Promise(r=>setTimeout(r,700));return [c,String(V.asd.age)===String(a)];}),[0,true],"the ruler on its way out changes no answer");
  await open("weight",{lang:"ar"});await pause(page,900);
  eq((await move("#app [data-asnext]")).side,-1,"Arabic: on is from the left");
  await open("weight",{anim:false});await pause(page,600);
  eq(await page.evaluate(()=>{document.querySelector("#app [data-asnext]").click();return document.querySelectorAll('.stillcopy,[data-anim="asi"]').length;}),0,"Animations off: the next question is simply there");
});
await test("The intro's picture has no edge (3.86, owner 22 Dec: the foot of the photo was a clear line): its fade is the picture's own, gone before the file ends, with mist where the rock goes; the short intro keeps it still",async page=>{
  const r=await page.evaluate(()=>{const sp=document.getElementById("splash"),h=document.documentElement,was=h.className;h.classList.remove("nosplash");document.body.classList.remove("nosplash");sp.style.cssText="display:flex;visibility:visible";
    const a=document.querySelector("#splash .sp-art"),c=getComputedStyle(a),m=c.maskImage||c.webkitMaskImage,w=a.offsetWidth,box=[Math.abs(a.offsetHeight/w-897/902)<.01,Math.abs(a.offsetLeft+w/2-innerWidth/2)<1];
    h.classList.add("spbrief");const still=["sp-art","sp-mist"].map(k=>getComputedStyle(document.querySelector("#splash ."+k)).animationName);h.className=was;sp.style.cssText="";
    return {box,fade:/transparent 99%|rgba\(0, 0, 0, 0\) 99%/.test(m),still};});
  eq(r,{box:[true,true],fade:true,still:["none","none"]});
});
await test("Lifts you won't do, searched (3.87, owner 22 Dec: maybe another exercise not in the list): any in the library by English or Arabic name, one or all it finds; what is left out is shown first, is never in the plan, and goes back with a tap",async page=>{
  const open=(l,skip)=>page.evaluate(async([l,skip])=>{const S=(await import("/js/state.js")).S,V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");S.prefs.lang=l;S.gear=null;if(skip)S.skip=skip;Object.assign(S.profile,{age:30,height:178,weight:80,goal:"gain",level:"some",days:4});
    V.asd=A.draftFrom();V.asd.step=A.STEPS.indexOf("nolift");V.assess=true;(await import("/js/ui/render.js")).render();},[l,skip]);
  await open("en",["Hammer Curls"]);await pause(page,400);
  eq(await page.$$eval("#app .asnl-c .aschip.on",a=>a.map(e=>e.textContent)),["Hammer Curls"],"one left out before, not among the eight, is shown");
  await page.evaluate(()=>{window.__q=document.querySelector("#as_nq");});await page.fill("#as_nq","lunges");await pause(page,250);
  const f=await page.evaluate(()=>[document.querySelectorAll(".asnl-r .asrow").length>5,[...document.querySelectorAll(".asnl-r .asrow")].every(e=>/lunge/i.test(e.dataset.asm)),document.querySelector(".asnl-c").hidden,window.__q===document.querySelector("#as_nq")]);
  eq(f,[true,true,true,true],"typed: lunges only, the field never redrawn");
  await page.tap("[data-asnlall]");await pause(page,250);
  eq(await page.evaluate(()=>[...document.querySelectorAll(".asnl-r .asrow")].every(e=>e.classList.contains("on"))),true,"all of them at once");
  await page.fill("#as_nq","leg extensions");await pause(page,250);await page.tap('.asnl-r [data-asm="nolift|Leg Extensions"]');await pause(page,250);
  await page.fill("#as_nq","zzqq");await pause(page,200);eq(await page.textContent(".asnl-r"),"No exercise by that name here.","nothing found: said");
  await page.fill("#as_nq","");await pause(page,250);await page.tap('.asnl-c [data-asm="nolift|Hammer Curls"]');await pause(page,250);
  const r=await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js"),L=(await import("/js/data/exercises.js")).LIB,no=A.skipOf(V.asd);
    const p=A.preview(V.asd),txt=JSON.stringify(p.plan||p.prog||p);return {ham:no.includes("Hammer Curls"),ext:no.includes("Leg Extensions"),lunges:no.filter(n=>/lunge/i.test(n)).length>5,inPlan:no.filter(n=>txt.includes('"name":'+JSON.stringify(n))),built:/"name":"/.test(txt)};});
  eq(r,{ham:false,ext:true,lunges:true,inPlan:[],built:true},"put back, left out, and none of them in the week built");
  await open("ar",[]);await pause(page,900);await page.fill("#as_nq","لانج");await pause(page,250);
  eq(await page.evaluate(()=>document.querySelectorAll(".asnl-r .asrow").length>5&&!/[A-Za-z]{3,}/.test(document.querySelector(".asnl-all").textContent)),true,"by its Arabic name");
});
await test("The answers are followed (3.88, owner 22 Dec): a cardio day has its heart, not an empty square; every kind to leave out can be ticked in Settings; a saved meal plan with something left out is flagged and rebuilt without it; a lift left out asks before it goes back into the program",async page=>{
  const r=await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S,V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js"),N=await import("/js/engine/nutrition.js"),M=await import("/js/engine/mealplan.js"),R=await import("/js/ui/render.js"),F=await import("/js/engine/formulas.js"),PC=await import("/js/engine/plancheck.js");await new Promise(r=>N.loadFoods(r));
    Object.assign(S.profile,{age:30,height:178,weight:82,sex:"m",goal:"gain",level:"some",days:3,mins:60});V.asd=A.draftFrom();V.asd.cardio="days";V.asd.step=A.STEPS.indexOf("result");V.assess=true;R.render();
    const days=[...document.querySelectorAll(".as-day")],c=days[days.length-1],out={heart:!!c.querySelector(".as-ti svg path"),one:!/1 exercises/.test(document.querySelector(".as-days").textContent),imgs:days.slice(0,-1).every(d=>d.querySelector("img.as-th"))};
    V.assess=false;V.asd=null;S.onboarded=true;S.prefs.avoid=[];
    const all=M.AVOID_OPTS.flatMap(g=>g[1].map(x=>x[0]));for(const k of all){const b=document.createElement("button");b.dataset.navoid=k;document.body.appendChild(b);b.click();b.remove();}
    out.kinds=S.prefs.avoid.length===all.length;
    S.prefs.avoid=["eggs"];S.goals=Object.assign(S.goals,F.macroTargets());const f=N.foodById("shakshuka");
    S.mealSlots=[{id:"Breakfast",plan:[{fid:"shakshuka",n:f.n,grams:300,kcal:300,p:18,c:20,f:15}]}];
    out.flag=PC.checkPlansAll().some(x=>x.id==="meals-not");S.prefs.avoid=[];out.quiet=!PC.checkPlansAll().some(x=>x.id==="meals-not");S.mealSlots=null;S.skip=["Leg Press"];return out;});
  eq(r,{heart:true,one:true,imgs:true,kinds:true,flag:true,quiet:true});
  await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S;S.programs=[];S.activeProgram=null;(await import("/js/engine/plan.js")).buildPlan();const V=(await import("/js/ui/view.js")).V;V.tab="train";V.dayId=st.split().days[0].id;V.exm="All";V.exe="All";V.exq="leg press";(await import("/js/ui/actions.js")).openSheet("exercise",{});});await pause(page,500);
  eq(await page.$eval('.pkrow[data-pickex="Leg Press"] .pk-no',e=>e.textContent),"You left it out of your plans","marked in the picker");
  await page.tap('.pkrow[data-pickex="Leg Press"]');await pause(page,400);
  eq(await page.evaluate(()=>/puts it back/.test(document.getElementById("sheet").textContent)),true,"asked first");
});
await test("Whatever opens or closes does it in one smooth movement (3.89, owner 22 Dec: \"like there are frames missing\"): nothing in the first frame, what leaves stays until its box has closed, one card opened as another closes never goes back on its way, tapped twice ends as it began; a fold and a Why? move too",async page=>{
  /* Each frame's place, by the animations' own clock: a slow machine's missed frames are not the motion's. */
  await page.evaluate(()=>{window.run=async(tap,see)=>{const a=see();tap();const b=see();const an=document.getAnimations().filter(x=>/^(glide|fold|settle)$/.test(x.id)),T=Math.max(0,...an.map(x=>x.effect.getTiming().duration));an.concat(document.getAnimations()).forEach(x=>x.pause());
    const v=[b];for(let t=16.7;t<T;t+=16.7){document.getAnimations().forEach(x=>{if(/^(glide|fold|settle)$/.test(x.id))x.currentTime=t;});v.push(see());}document.getAnimations().forEach(x=>{try{x.finish();}catch(e){}});await new Promise(r=>setTimeout(r,250));const z=see();
    return a.map((from,i)=>{const w=v.map(x=>x[i]),to=z[i],tot=to-from,d=w.slice(1).map((x,k)=>x-w[k]);return {still:Math.abs(b[i]-from)<=1.5,moves:Math.abs(tot)>20,frames:w.length>=18,step:Math.max(0,...d.map(Math.abs))<=Math.abs(tot)*.13+2,back:d.some(x=>x*tot<0&&Math.abs(x)>1.5)};});};});
  const good={still:true,moves:true,frames:true,step:true,back:false};
  await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S,V=(await import("/js/ui/view.js")).V;S.prefs.anim=true;S.prefs.wkview="list";Object.assign(S.profile,{goal:"gain",level:"some",days:4,mins:60});S.programs=[];S.activeProgram=null;(await import("/js/engine/plan.js")).buildPlan();
    V.assess=false;V.tab="train";(await import("/js/ui/actions.js")).startDay(st.split().days[0].id);S.active.view="list";S.active.warm="done";S.active.ready=0;V.lvShut=true;(await import("/js/ui/render.js")).render();window.scrollTo(0,0);});await pause(page,900);
  const X='[...document.querySelectorAll("#app .wkl-x")]';
  eq(await page.evaluate(`run(()=>${X}[0].querySelector(".wkl-go").click(),()=>[${X}[0].getBoundingClientRect().height,${X}[1].getBoundingClientRect().top])`),[good,good],"a card opens, the next makes room");
  eq(await page.evaluate(`(async()=>{const x=()=>${X};x()[0].querySelector(".wkl-go").click();const g=!!x()[0].querySelector(".foldghost .wkl-t, .foldghost.wkl-b"),n=document.querySelectorAll("#app [data-k=lvb]").length;await new Promise(r=>setTimeout(r,1100));return [g,n,document.querySelectorAll(".foldghost").length];})()`),[true,0,0],"closing: what was inside is still there as it closes, and gone after");
  await page.evaluate(`${X}[0].querySelector(".wkl-go").click()`);await pause(page,900);
  eq((await page.evaluate(`run(()=>${X}[3].querySelector(".wkl-go").click(),()=>[${X}[0].getBoundingClientRect().height,${X}[3].getBoundingClientRect().top,${X}[3].getBoundingClientRect().height])`)).map(x=>[x.still,x.step,x.back]),[[true,true,false],[true,true,false],[true,true,false]],"another opened as the first closes: one movement, no way back");
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,U=await import("/js/util.js"),V=(await import("/js/ui/view.js")).V;S.active=null;S.sessions=[{id:"x",date:U.today(),entries:[{name:"Padel",sets:[{min:50,rpe:7}]}]}];V.tab="progress";V.fold={};(await import("/js/ui/render.js")).render();document.querySelector('[data-fold="pgrc"]').scrollIntoView({block:"center"});});await pause(page,900);
  const F='document.querySelector(\'[data-fold="pgrc"]\')';
  eq(await page.evaluate(`run(()=>${F}.click(),()=>[${F}.closest(".fold").getBoundingClientRect().height])`),[good],"a fold opens");
  eq(await page.evaluate(`run(()=>${F}.click(),()=>[${F}.closest(".fold").getBoundingClientRect().height])`),[good],"and closes");
  eq(await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");V.asd=A.draftFrom();V.asd.step=A.STEPS.indexOf("result");V.assess=true;(await import("/js/ui/render.js")).render();await new Promise(r=>setTimeout(r,900));
    const d=document.querySelector(".as-day"),s=d.querySelector("summary"),h=d.offsetHeight;s.click();const o=await new Promise(r=>setTimeout(()=>r(d.offsetHeight>h),150));s.click();await new Promise(r=>setTimeout(r,900));return [o,d.open,d.offsetHeight===h,d.hasAttribute("data-shut")];}),[true,false,true,false],"a day tapped twice, quickly: closed as it began");
});
await test("Your own exercise (3.77): a photo of the machine from the camera, kept with it; the plan, the swap, the kit and the workout maker treat it as the library's",async page=>{
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;Object.assign(S.profile,{goal:"gain",level:"some",days:3,mins:60});(await import("/js/ui/actions.js")).openSheet("newex",{k:"strength"});});await pause(page,400);
  await page.fill("#nx_n","Gym A pulldown");
  await page.setInputFiles("#nx_ph",{name:"m.png",mimeType:"image/png",buffer:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==","base64")});await pause(page,500);
  eq([await page.$eval("#nx_n",e=>e.value),await page.$$eval(".nwx-cam img",a=>a.length)],["Gym A pulldown",1],"the name stays, the photo shows");
  await page.tap('[data-nxe="Machine"]');await page.tap('[data-nxm="Back"]');await pause(page,150);await page.tap('[data-nxx="Biceps"]');await page.tap("#nxSave");await pause(page,600);
  const r=await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S,X=await import("/js/data/exercises.js"),P=await import("/js/engine/plan.js"),G=await import("/js/engine/generate.js"),W=await import("/js/engine/volume.js");
    const n="Gym A pulldown",m=S.myEx[0];P.buildPlan();const days=st.split().days.filter(d=>d.ex.some(e=>e.name===n)).length;
    S.programs=[];S.activeProgram=null;let made=0;for(let i=1;i<9;i++)if(G.generateWorkout({ms:["Back"],mins:45,seed:i}).ex.some(e=>e.name===n))made++;
    S.gear=["Dumbbell"];const no=P.usable(n,S.gear),pick=X.pickable(n);S.gear=null;
    const w=W.weeklySets({schedule:"week",days:[{ex:[{name:n,sets:4}],wd:[1]}]});
    return {ph:/^data:image\/jpeg/.test(m.ph),thumb:X.thumb(n).includes("data:image"),c:X.isCompound(n),days,made:made>0,no,pick,back:w.Back,bi:w.Biceps>0,bad:(m.ph="javascript:1",X.exThumb(n))};});
  eq(r,{ph:true,thumb:true,c:true,days:r.days,made:true,no:false,pick:false,back:4,bi:true,bad:null});if(!r.days)throw new Error("not in the new week");
});
await test("One brain (3.69): My program's verdict is the Coach's; a day's minutes are its workout's and inside the time given in every phase; an exercise goes on the day asked, the best fit named",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S;S.sessions=[];S.days={};S.programs=[];S.activeProgram=null;Object.assign(S.profile,{goal:"gain",level:"some",days:3,mins:45,wd:[]});(await import("/js/engine/plan.js")).buildPlan();st.saveDB();});
  await coach(page,"train","program");
  /* A shortfall is one amber line here and the figures on the coach's card (3.77). */
  if(await page.$(".covalert")){await page.tap(".covalert");await pause(page,500);}
  const v=await page.evaluate(async()=>{const st=await import("/js/state.js"),C=await import("/js/engine/coverage.js"),P=await import("/js/engine/plancheck.js"),W=await import("/js/engine/volume.js"),B=await import("/js/engine/blocks.js");
    const sp=st.split(),c=C.coverage(sp),w=W.weeklySets(sp),f=P.checkPlansAll().some(x=>x.id==="vol-low");
    const shown=[...document.querySelectorAll(".bcov-l li em")].map(e=>+e.textContent),over=[];
    for(let k=0;k<4;k++){st.S.block={start:new Date(Date.now()-k*28*864e5).toISOString().slice(0,10)};sp.days.forEach(d=>{const m=B.dayMins(d);if(m>45)over.push(k+":"+m);});}delete st.S.block;
    return {same:(c.state==="fix")===f,nums:c.list.every((x,i)=>shown[i]===Math.round((w[x.m]||0)*10)/10),over,rows:shown.length};});
  eq([v.same,v.nums,v.over,v.rows],[true,true,[],8],"the same verdict, the same sets, no phase past 45 minutes");
  await coach(page,"train","program");
  await page.evaluate(async()=>{const st=await import("/js/state.js"),X=await import("/js/data/exercises.js");const sp=st.split();sp.days.forEach(d=>{d.ex=d.ex.filter(e=>X.muscleOf(e.name)!=="Quads");});st.S.profile.mins=90;st.S.coachBase=null;delete sp.meta.setup;const T=(await import("/js/engine/formulas.js")).macroTargets();if(T)Object.assign(st.S.goals,{kcal:T.kcal,p:T.p,c:T.c,f:T.f});st.saveDB();(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq([!!(await page.$(".bcov.st-fix")),/quads/i.test(await page.evaluate(()=>(document.querySelector(".covalert")||{}).textContent||""))],[false,true],"without quads and with time to spare: an alert, not a card");
  await page.tap(".covalert");await pause(page,500);
  eq([await ev(page,"V.tab"),/Quads/.test(await page.textContent('[data-k="pc:vol-low"] .bcov-l li.low'))],["coach",true],"it opens the coach's card, with the sets");
  await page.tap('[data-k="pc:vol-low"] [data-pcfix]');await pause(page,500);
  eq(await page.evaluate(async()=>{const st=await import("/js/state.js");return ((await import("/js/engine/volume.js")).weeklySets(st.split()).Quads||0)>0;}),true,"Balance it brought quads back");
  await coach(page,"train","exercises");
  eq(await page.$$eval(".exmine-c",a=>a.length)>0,true,"your program's exercises first");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Concentration Curls"});});await pause(page,500);
  await page.tap("#sheet [data-addto]");await pause(page,400);
  const day=await page.$eval("#sheet .drow:has(.bpill) [data-addtoday]",b=>b.dataset.addtoday);
  await page.tap('#sheet [data-addtoday="'+day+'"]');await pause(page,400);
  eq(await page.evaluate(async(d)=>(await import("/js/state.js")).dayOf(d).ex.some(e=>e.name==="Concentration Curls"),day),true,"on the day named best");
});
await test("Back goes up one level: a day to My program, a template to Programs",async page=>{
  await coach(page,"train","program");
  await page.tap('.drows [data-day]');await pause(page,400);
  eq(await ev(page,"[V.tab,V.train]"),["train","day"]);
  await page.tap('[data-back]');await pause(page,500);
  eq(await ev(page,"[V.tab,V.train,!!document.querySelector('.program-schedule')]"),["train","plan",true],"day → My program");
  await page.tap('.psecs [data-tplan="programs"]');await pause(page);
  await page.tap('.pgs-c[data-preview]');await pause(page,400);
  eq(await ev(page,"V.train"),"preview");
  await page.tap('[data-back]');await pause(page,500);
  eq(await ev(page,"[V.train,V.tplan,!!document.querySelector('.pgs-c')]"),["plan","programs",true],"template → Programs");
});
await test("Training's week rail: tomorrow shows its plan, Today returns to now",async page=>{
  await tapTab(page,"train");await pause(page);
  if(await page.$('.twk')||await page.$('#app .dnav-card'))throw new Error("the old strip or day bar is still on Training");
  const tm=await page.evaluate(async()=>{const U=await import("/js/util.js");const d=new Date(U.today()+"T00:00:00");d.setDate(d.getDate()+1);
    return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);});
  await railTo(page,tm);
  eq(await ev(page,"V.tdate"),tm,"tomorrow: Train looks ahead");
  if(!(await page.$('.wkr [data-wktoday]')))throw new Error("no way back to today");
  await page.tap('.wkr [data-wktoday]');await pause(page);
  eq(await ev(page,"[V.tdate,V.twkBase]"),[null,null]);
  eq(await page.$$eval('.wkr [data-wktoday]',a=>a.length),0,"Today is hidden on today");
});
await test("Minimise (owner, 20 Dec, from the other app): the ⌄ drops the workout down off the screen, Training is under it, and the workout bar rises in above the dock; the bar's tap brings the workout back up; nothing left behind",async page=>{
  await startWorkout(page);
  await page.tap('[data-sessmin]');await pause(page,60);
  const mid=await page.evaluate(()=>{const g=document.querySelector("body>.stillcopy"),a=g&&g.getAnimations()[0];
    return [!!g,a?a.effect.getKeyframes().slice(-1)[0].transform:null];});
  eq(mid[0],true,"the workout's copy is moving");
  if(!/translate3d\(0(px)?, ?\d+px/.test(mid[1]||""))throw new Error("not straight down: "+mid[1]);
  await pause(page,700);
  eq(await ev(page,"[V.tab,V.train,document.querySelectorAll('.stillcopy').length,!!document.querySelector('#wbar .wbar[data-continue]'),document.body.classList.contains('wb')]"),["train","hub",0,true,true],"Training, the bar above the dock, no copy left");
  eq(await page.evaluate(()=>{const b=document.querySelector("#wbar .wbar").getBoundingClientRect(),d=document.querySelector("nav .dock").getBoundingClientRect();return b.bottom<=d.top+1&&b.height>0;}),true,"the bar sits above the dock");
  await page.tap('#wbar .wbar');await pause(page,600);
  eq(await ev(page,"[V.tab,V.train,!document.getElementById('wbar').firstChild,!!document.querySelector('#app [data-sessmin]')]"),["train","days",true,true],"back in the workout, the bar gone");
},{prefs:{anim:true}});
await test("My program edits the active program in place",async page=>{
  await coach(page,"train","program");
  const n=await ev(page,"S.programs.find(p=>p.id===S.activeProgram).days.length");
  await page.tap('.dadd[data-bday]');await pause(page,400);
  eq(await ev(page,"[S.programs.find(p=>p.id===S.activeProgram).days.length,V.tab,V.train,!!document.querySelector('.dfill [data-genday]')&&!!document.querySelector('.dfill [data-addex]')]"),[n+1,"train","day",true],"the new day opens, with its two ways to fill it");
  await page.tap('[data-back]');await pause(page,400);
  eq(await ev(page,"[V.train,V.tplan]"),["plan","program"],"and back to the program");
});
await test("workout bar: the clock on other tabs, rest counts down there, rest over, and back to the workout",async page=>{
  await startWorkout(page);
  eq(await page.$eval('#wbar',e=>!e.firstChild),true,"not on the workout");
  await leaveWorkout(page);
  eq(await page.$eval('#wbar',e=>!!e.firstChild),true,"on Training once put away");
  await tapTab(page,"progress");await pause(page,1200);
  if(!/Workout/i.test(await page.$eval('#wbar',e=>e.innerText)))throw new Error("no bar on Progress");
  eq(await ev(page,"document.body.classList.contains('wb')"),true);
  await page.tap('#wbar .wbar');await pause(page,500);
  eq(await ev(page,"[V.tab,!document.getElementById('wbar').firstChild]"),["train",true],"tap returns");
  /* The rest is a band on the workout now (workout-spec.md), so there is nothing to hide. */
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  await leaveWorkout(page);
  await tapTab(page,"food");await pause(page,1200);
  eq(await page.$eval('#rest',e=>!e.firstChild),true,"no full-screen rest on Food");
  if(!/Rest/i.test(await page.$eval('#wbar',e=>e.innerText))||!/\d:\d\d/.test(await page.$eval('#wbarT',e=>e.textContent)))throw new Error("no rest countdown");
  await page.evaluate(async()=>{(await import("/js/ui/view.js")).V.restEnd=Date.now()+1000;});await pause(page,2500);
  eq(await page.$eval('#wbar .wbar',e=>e.classList.contains("done")),true,"rest over");
  if(!/^\+\d+:\d\d$/.test(await page.$eval('#wbarT',e=>e.textContent)))throw new Error("the bar does not count up past the rest");
  await page.tap('#wbar .wbar');await pause(page,500);
  /* The time-up state is the band on the workout now, not a screen of its own. */
  eq(await ev(page,"[V.tab,V.restDone,!!document.querySelector('#app .fw-rest.over[role=alert]'),!document.getElementById('rest').firstChild]"),["train",true,true,true],"rest-over band on return");
},{prefs:{autorest:true}});

/* ---- the week, and Food in three sections -------------------------------------------- */
await test("the week starts on Saturday everywhere, and the setting moves it",async page=>{
  const r=await page.evaluate(async()=>{const sc=await import("/js/engine/schedule.js");const st=await import("/js/engine/stats.js");const u=await import("/js/util.js");
    const f=sc.weekStartOf(u.today());return [sc.isoWeekday(f),sc.weekDates(u.today()).length,st.weeklyVolume().from===f,sc.spreadWd(3),sc.weekOrder()[6]];});
  eq(r,[6,7,true,[6,1,3],5],"Saturday first, Friday last and free");
  await tapTab(page,"train");await pause(page);
  eq(await page.evaluate(()=>{const g=document.querySelector('.wkr .dbgrid'),kids=[...g.children].filter(e=>!e.classList.contains("dbwk"));
    const lead=kids.findIndex(e=>e.classList.contains("dbday")),d1=new Date(new Date().getFullYear(),new Date().getMonth(),1).getDay()||7;return (d1-lead+7)%7||7;}),6,"the month opens on Saturday");
  await tapTab(page,"settings");await pause(page);await page.tap('[data-sheet="set_week"]');await pause(page);
  await page.tap('[data-wkstart="7"]');await pause(page);
  eq(await ev(page,"S.prefs.wkstart"),7,"then Sunday");
  eq(await page.evaluate(async()=>{const sc=await import("/js/engine/schedule.js");const u=await import("/js/util.js");return sc.isoWeekday(sc.weekStartOf(u.today()));}),7);
});
await test("Food is the day only; the plan, targets and your own foods are planned one step in, on Food's plan page",async page=>{
  await tapTab(page,"food");await pause(page);
  if(!(await page.$('.fs-home .fs-plate'))||!(await page.$('.fs-water .fwg')))throw new Error("Food is not the day");
  eq(await page.$$eval('#app .tsecs,#app [data-fsec]',a=>a.length),0,"no sections on Food");
  if(await page.$('[data-quickfood].pill'))throw new Error("frequent pills still on the page");
  await coach(page,"food","targets");
  await planMenu(page);if(!(await page.$('#sheet [data-tgedit="1"]')))throw new Error("no way to edit the daily goal");
  await page.tap('#sheet .x[data-close]');await pause(page,500);
  eq(await page.$$eval('.fs-home',a=>a.length),0,"no copy of Food's day summary");
  eq(await ev(page,"[V.tab,V.fplan]"),["food","plan"],"Food's plan page: the goal is on the meal plan (4 Nov)");
  await page.tap('[data-back]');await pause(page,500);
  eq(await ev(page,"[V.tab,V.fplan,!!document.querySelector('.fs-home')]"),["food",null,true],"back to Food");
});
await test("My Foods: a saved meal filled from search, logged whole, and ✕ removes it with Undo",async page=>{
  await coach(page,"food","foods");
  /* Saved meals are made from Quick Add now (Build your own meal went, 4 Nov); one made
     here as that does, to fill and log. */
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).ACT.newmeal("Ful breakfast");});await pause(page,400);
  const id=await ev(page,"V.smeal");if(!id)throw new Error("no meal screen");
  await page.tap('[data-smadd]');await pause(page,1200);
  eq(await ev(page,"[V.sheet,V.sd.into]"),["addfood",id],"sheet adds into the meal");
  await page.fill('#fq','ful');await pause(page,900);
  await page.evaluate(()=>document.activeElement.blur());await pause(page,200);
  await page.tap('#sheet .afadd');await pause(page,500);
  eq(await ev(page,"[S.savedMeals.find(m=>m.id==='"+id+"').items.length,V.sheet,V.smeal]"),[1,null,id],"into the meal, back on its screen");
  /* Changed my mind about the amount: tap the food, not ✕ and add again. */
  const it0=await ev(page,"Object.assign({},S.savedMeals.find(m=>m.id==='"+id+"').items[0])");
  await page.tap('[data-editfood="saved|'+id+'|0"]');await pause(page,600);
  eq(await ev(page,"[V.sheet,!!V.food.pick.edit]"),["addfood",true],"the servings screen opens on it");
  if(await page.$('#sheet [data-faddpick]'))throw new Error("it offers to add, not to update");
  await page.tap('#sheet [data-fcount="1"]');await pause(page,250);
  await page.tap('#sheet [data-fupdate]');await pause(page,500);
  const it1=await ev(page,"S.savedMeals.find(m=>m.id==='"+id+"').items");
  eq([it1.length,it1[0].n,it1[0].grams>it0.grams,it1[0].kcal>it0.kcal,await ev(page,"V.sheet")],[1,it0.n,true,true,null],"the same food, more of it, in its place");
  await page.tap('.dcta [data-addsaved]');await pause(page,400);
  eq(await page.evaluate(async()=>{const s=await import("/js/state.js");const u=await import("/js/util.js");
    return Object.values(s.dayRec(u.today()).meals).reduce((n,m)=>n+m.items.length,0)>0;}),true,"logged whole");
  await page.tap('[data-back]');await pause(page,500);
  eq(await ev(page,"[V.tab,V.fplan,V.smeal]"),["food","foods",null],"back to My foods");
  /* ✕ is behind Edit, as on every list. */
  if(await page.$('[data-rmsaved]'))throw new Error("✕ shown outside Edit");
  await page.tap('[data-reorder="mf"]');await pause(page,200);
  await page.tap('[data-rmsaved="'+id+'"]');await pause(page);
  eq(await ev(page,"S.savedMeals.length"),0,"removed");
  await page.tap('.toast-undo');await pause(page);
  eq(await ev(page,"S.savedMeals.length"),1,"undo");
});
await test("your own food: edited in My Foods, blank calories come from the macros, ✕ with Undo",async page=>{
  await coach(page,"food","foods");
  await page.tap('[data-myfood="new"]');await pause(page);
  await page.fill('#mf_n','Koshari');await page.fill('#mf_s','1 plate');
  await page.fill('#mf_p','20');await page.fill('#mf_c','100');await page.fill('#mf_f','10');
  await page.tap('[data-savemyfoodx]');await pause(page);
  eq(await ev(page,"[S.myFoods.length,S.myFoods[0].kcal,S.myFoods[0].s[0][0]]"),[1,570,"1 plate"],"made, kcal from macros");
  await page.tap('[data-myfood^="my_"]');await pause(page);
  await page.fill('#mf_k','600');await page.tap('[data-savemyfoodx]');await pause(page);
  eq(await ev(page,"[S.myFoods.length,S.myFoods[0].kcal]"),[1,600],"edited in place");
  await page.tap('[data-reorder="mf"]');await pause(page,200);
  await page.tap('[data-rmmyfood]');await pause(page);
  eq(await ev(page,"S.myFoods.length"),0);
  await page.tap('.toast-undo');await pause(page);
  eq(await ev(page,"S.myFoods.length"),1);
});
await test("Targets: goals save in place, the suggestion applies, and how the eating has gone is in Progress (4 Nov)",async page=>{
  await coach(page,"food","targets");
  /* The target is a card; Edit opens it as fields, Save closes it (3 Nov). */
  if(await page.$('#g_kcal'))throw new Error("fields shown before Edit");
  await planMenu(page,'[data-tgedit="1"]');
  /* A little under the suggestion: the page's own offer is then the one calorie voice. Far
     under (it was 2,222), the plan check's "will not build muscle" speaks on Coach instead
     and the offer waits (js/engine/head.js rule 2), as the next lines check. */
  const near=String(await page.evaluate(async()=>(await import("/js/engine/formulas.js")).macroTargets().kcal-20));
  await page.fill('#g_kcal','2222');await page.tap('[data-savegoals]');await pause(page);
  eq(await ev(page,"[S.goals.kcal,V.tgedit,!!document.querySelector('#g_kcal')]"),[2222,false,false],"saved, the card closed");
  eq([!!(await page.$('[data-usesug]')),await page.evaluate(async()=>(await import("/js/engine/head.js")).headWhy("tg-suggest"))],[false,"calories"],"far under: the plan check speaks, the offer waits");
  await planMenu(page,'[data-tgedit="1"]');
  await page.fill('#g_kcal',near);await page.tap('[data-savegoals]');await pause(page);
  eq(await ev(page,"S.goals.kcal"),+near,"saved again");
  await page.tap('[data-usesug]');await pause(page);
  eq(await page.evaluate(async([n])=>{const s=await import("/js/state.js");const f=await import("/js/engine/formulas.js");
    return s.S.goals.kcal===Math.round(f.targetKcal()/10)*10&&s.S.goals.kcal!==2222&&s.S.goals.kcal!==n;},[+near]),true,"suggested applied");
  await tapTab(page,"progress");await pause(page);
  /* Eating is under Habits (5 Nov), with steps and cardio. */
  await page.tap('[data-ptab="habits"]');await pause(page,600);
  if(!(await page.$('.pgadh'))&&!(await page.$('#app .empty, #app .pgnone2')))throw new Error("no eating trends in Progress");
  eq(await page.$$eval('.pgtabs2 [data-ptab]',a=>a.map(b=>b.getAttribute("data-ptab")).filter((v,i,x)=>x.indexOf(v)===i).sort()),["body","habits","overview","strength"]);
});

/* ---- Training's top, Progress, Profile ------------------------------------------------ */
await test("Training: opens the app, one reminder at most, today's card, weigh-in and steps, the Saturday week; water is on Food",async page=>{
  eq(await ev(page,"V.tab"),"train","the app opens on Training");
  eq(await page.$$eval('.hnote',a=>a.length)<=1,true,"one reminder");
  if(!(await page.$('#app .tdc [data-startday]')))throw new Error("no today card");
  eq(await page.$$eval('#app .htile',a=>a.map(e=>["weight","steps"].filter(c=>e.classList.contains(c))[0])),["weight","steps"],"weigh-in and steps");
  eq(await page.evaluate(()=>{const g=document.querySelector('.wkr .dbgrid'),kids=[...g.children].filter(e=>!e.classList.contains("dbwk"));
    const lead=kids.findIndex(e=>e.classList.contains("dbday")),d1=new Date(new Date().getFullYear(),new Date().getMonth(),1).getDay()||7;return (d1-lead+7)%7||7;}),6,"Saturday first");
  await tapTab(page,"food");await pause(page);
  const w0=await page.evaluate(async()=>{const s=await import("/js/state.js");const u=await import("/js/util.js");return s.dayRec(u.today()).water;});
  await page.tap('.fwater-add');await pause(page);
  const w1=await page.evaluate(async()=>{const s=await import("/js/state.js");const u=await import("/js/util.js");return s.dayRec(u.today()).water;});
  if(!(w1>w0))throw new Error("water did not add");
});
await test("Leaving a workout for later lands on Training's Resume card, and Resume goes back into it",async page=>{
  await startWorkout(page);
  await page.evaluate(async()=>{(await import("/js/ui/nav.js")).goBack();});await pause(page,500);
  await page.tap('[data-confirmok]');await pause(page,500);
  eq(await ev(page,"[V.tab,V.train,!!S.active]"),["train","hub",true],"on Training, workout kept");
  if(!(await page.$('#app .thero2 [data-continue]')))throw new Error("no resume card");
  await page.tap('[data-continue]');await pause(page,500);
  eq(await ev(page,"[V.tab,V.train]"),["train","days"],"back in the workout");
  if(!(await page.$('[data-logset]')))throw new Error("not the workout");
});
await test("Progress: no date bar, History by month opens and Back returns",async page=>{
  await tapTab(page,"progress");await pause(page);
  if(await page.$('.dnav'))throw new Error("date bar still on Progress");
  
  await page.tap('[data-phist]');await pause(page);
  /* The seed trains from two days ago back, so on the 1st and 2nd of a month every
     trained day is in the previous one: look in both months the test visits. */
  let trained=!!(await page.$('.phcal .dbday.trained'));
  await page.tap('[data-hmonth="-1"]');await pause(page);
  eq(await ev(page,"V.hmonth"),-1);
  trained=trained||!!(await page.$('.phcal .dbday.trained'));
  if(!trained)throw new Error("no trained day in History");
  await page.tap('[data-back]');await pause(page,500);
  eq(await ev(page,"[V.tab,!!V.phist]"),["progress",false]);
});
await test("Progress: one page in four views (Overview, Strength, Body, Habits), and each goal's weight trend is judged by its own rate",async page=>{
  await tapTab(page,"progress");await pause(page);
  eq(await page.$$eval('#app [data-pview],#app .psimple',a=>a.length),0,"no Simple slide, no switch to it");
  eq(await page.$$eval('.pgtabs2 [data-ptab]',a=>a.map(x=>x.dataset.ptab)),["overview","strength","body","habits"],"the four views");
  eq(await page.$eval('.pgtabs2 [data-ptab].on,.pgtabs2 [aria-selected="true"]',e=>e.dataset.ptab),"overview","Overview first");
  /* Three weeks of weigh-ins at a set rate, under each goal. */
  const r=await page.evaluate(async()=>{
    const S=(await import("/js/state.js")).S,ST=await import("/js/engine/stats.js");
    const iso=d=>{const x=new Date(Date.now()-d*864e5);return new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
    const out={};
    for(const [g,rate] of [["recomp",-0.3],["recomp",0],["lose",-0.2],["gain",0.8],["strength",0.15],["maintain",-0.3]]){
      S.profile.goal=g;S.body=[];for(let d=21;d>=0;d-=3)S.body.push({date:iso(d),weight:Math.round((84-rate*d/7)*100)/100});
      const tr=ST.weightTrend();out[g+" "+rate]=[tr.kind,tr.status];}
    return out;});
  eq(r,{"recomp -0.3":["lose","ok"],"recomp 0":["lose","ok"],"lose -0.2":["lose","slow"],"gain 0.8":["gain","fast"],
    "strength 0.15":["gain","ok"],"maintain -0.3":["hold","down"]},"each goal by its own rate");
  /* What the plain-words facts say (the coach's chat reads them): losing slowly while
     building muscle is on plan; gaining fast is not "more food". */
  const say=async(g,rate)=>page.evaluate(async([g,rate])=>{
    const S=(await import("/js/state.js")).S,F=await import("/js/ui/facts.js");
    const iso=d=>{const x=new Date(Date.now()-d*864e5);return new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
    S.profile.goal=g;S.body=[];for(let d=21;d>=0;d-=3)S.body.push({date:iso(d),weight:Math.round((84-rate*d/7)*100)/100});
    const w=F.simpleFacts().find(x=>x.k==="Weight");return [w.state,w.line];},[g,rate]);
  let w=await say("recomp",-0.3);
  eq([w[0],/On track for your goal/.test(w[1])],["ok",true],"a slow loss is on plan for losing fat and building muscle");
  w=await say("gain",0.8);
  eq([w[0],/Trim about 100–200 kcal/.test(w[1]),/protects your muscle/.test(w[1])],["warn",true,false],"gaining too fast: a little less food");
});
/* ---- Coach AI: ask the coach (js/ui/views/chat.js, js/coach/intent.js) ------------- */
await test("Coach chat: suggestions and typed questions, English and Arabic, answered from the log on the phone; buttons act with Undo; Back and Clear",async page=>{
  /* Nothing goes over the network: every answer is worked out here. */
  const out=[];page.on("request",r=>{if(!r.url().startsWith("http://localhost"))out.push(r.url());});
  await coach(page,"ai");
  if(await page.$('.chatcard'))throw new Error("the Ask card is still on Plan");
  await page.tap('#cfab .cfab');await pause(page,400);
  await page.fill('#chatq',"What do I train today?");await page.press('#chatq','Enter');await pause(page,400);
  /* The conversation is the floating Coach's panel now, over Coach AI. */
  eq(await ev(page,"[V.tab,V.coach,S.chat.length,S.chat[0].id]"),["coach","compact",1,"today"],"a suggestion opens the Coach panel and is answered");
  if(!(await page.$('.chat-a .chat-acts [data-startday]')))throw new Error("today's answer offers no Start workout");
  const ask=async q=>{await page.fill('#chatq',q);await page.press('#chatq','Enter');await pause(page,300);
    return page.evaluate(()=>{const a=(document.querySelectorAll(".chat-more").forEach(d=>d.open=true),[...document.querySelectorAll(".chat-a")].pop());return a?a.innerText:"";});};
  let a=await ask("how much protein do I need?");
  eq(await ev(page,"S.chat[S.chat.length-1].id"),"protein","typed: protein");
  if(!/150 g a day/.test(a))throw new Error("protein answer not from the targets: "+a);
  a=await ask("اكل ايه دلوقتي");
  eq(await ev(page,"S.chat[S.chat.length-1].id"),"eat","typed in Arabic: what to eat");
  if(!/2,500/.test(a))throw new Error("food answer not from the targets: "+a);
  eq(await page.$$eval('.chat-acts',x=>x.length),1,"only the newest answer carries buttons");
  a=await ask("asdf qwer");
  eq(await ev(page,"S.chat[S.chat.length-1].id"),"unknown","nonsense is said to be outside what it knows");
  if(!/won't guess/.test(a)||!(await page.$('#cpanel .chat-chips [data-chatq]')))throw new Error("unknown has no way on: "+a);
  /* The weight stalled while losing fat, and the log matches the target: a step on the target, with Undo. */
  a=await ask("why is my weight stuck");
  if(!/Eat 150 kcal less a day/.test(a))throw new Error("no step offered: "+a);
  await page.tap('.chat-acts [data-chatkcal="-150"]');await pause(page);
  eq(await ev(page,"[S.goals.kcal,S.goals.p,S.goals.f,S.goals.c]"),[2350,150,70,280],"150 kcal less, from carbs");
  await page.tap('.toast-undo');await pause(page);
  eq(await ev(page,"[S.goals.kcal,S.goals.c]"),[2500,300],"Undo");
  /* A goal named in the question, set with its targets, and Undo. */
  a=await ask("I want to bulk");
  await page.tap('.chat-acts [data-chatgoal="gain"]');await pause(page);
  eq(await ev(page,"S.profile.goal"),"gain","goal set");
  await page.tap('.toast-undo');await pause(page);
  eq(await ev(page,"[S.profile.goal,S.goals.kcal]"),["lose",2500],"Undo puts goal and targets back");
  /* Kept, cleared with Undo (from the panel at full height), and closing returns to Coach AI. */
  const n=await ev(page,"S.chat.length");
  await page.tap('.cp [data-coachsize="full"]');await pause(page);
  await page.tap('[data-chatclear]');await pause(page);
  eq([await page.$$eval('#cpanel .chat-x',a=>a.length),await ev(page,"S.chat.length")],[0,n],"cleared from the chat, kept in the history");
  await page.tap('.toast-undo');await pause(page);
  eq(await page.$$eval('#cpanel .chat-x',a=>a.length)>0,true,"Undo brings it back");
  await page.tap('.cp [data-coachclose]');await pause(page,500);
  eq(await ev(page,"[V.tab,!!V.coach]"),["coach",false],"closed, back on the Coach page");
  eq(out,[],"no network requests");
},{db:Object.assign(seed(),{
  profile:{age:30,height:180,weight:84,sex:"m",activity:1.4,goal:"lose",prog:"standard",level:"some",days:3},
  body:[21,18,15,12,9,6,3,0].map(d=>({date:iso(d),weight:84})),
  days:Object.fromEntries([1,2,3,4,5,6,7,8,9,10].map(d=>[iso(d),{water:2000,steps:8000,meals:{Lunch:{done:true,
    items:[{n:"Day's food",fid:"x",grams:100,label:"1 serving",kcal:2480,p:150,c:300,f:70}]}}}]))})});
await test("Coach chat: a saved conversation that is not the app's own renders as text only",async page=>{
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;
    S.chat=[null,7,{q:"<img src=x onerror=alert(1)>",id:"today",at:Date.now(),b:[{p:"<b>hi</b>"},{l:["<i>x</i>",3]},null],
      acts:[{l:"Go",a:{"onclick":"alert(1)","data-tab":"food","data-x\" onmouseover=\"alert(1)":"1"}}]}];});
  await openChat(page);
  const r=await page.evaluate(()=>({img:!!document.querySelector(".chat img"),b:!!document.querySelector(".chat-a b"),
    btn:[...document.querySelectorAll(".chat-acts button")].map(b=>b.getAttributeNames().sort().join(","))}));
  eq(r,{img:false,b:false,btn:["class,data-tab"]},"markup stays text; a button keeps only data-* the app knows");
});
await test("Arabic: the dock keeps its order, dates are Arabic, figures stay one run",async page=>{
  const r=await page.evaluate(()=>{
    const b=[...document.querySelectorAll("nav .dock-b")].map(x=>x.getBoundingClientRect().left);
    const tabs=[...document.querySelectorAll("nav .dock-b")].map(x=>x.getAttribute("data-tab"));
    return {dir:document.documentElement.dir,dock:getComputedStyle(document.querySelector(".dock")).direction,
      leftToRight:b.every((x,i)=>!i||x>b[i-1]),first:tabs[0],
      date:document.querySelector(".hdate").textContent,
      runs:[...document.querySelectorAll('#app bdi[dir="ltr"]')].map(x=>x.textContent)};});
  eq([r.dir,r.dock,r.leftToRight,r.first],["rtl","ltr",true,"train"],"dock");
  if(!/[\u0600-\u06FF]/.test(r.date)||/[A-Za-z]/.test(r.date))throw new Error("date not Arabic: "+r.date);
  if(/[\u0660-\u0669]/.test(r.date))throw new Error("Arabic-Indic digits in date: "+r.date);
  /* Figures are isolated runs, and none has Arabic letters cut into it. (The week's "2 / 4"
     went with the week strip, 2 Nov: Training's day bar has no fraction.) */
  if(!r.runs.length||r.runs.some(x=>/[\u0600-\u06FF]/.test(x)))throw new Error("figures not isolated: "+JSON.stringify(r.runs));
},{prefs:{lang:"ar"}});
await test("Arabic: template program and day names are shown in Arabic, fractions keep their slash",async page=>{
  await coach(page,"train","program");await pause(page,200);
  const r=await page.evaluate(async()=>{const x=await import("/js/i18n/exnames.js");
    return {rows:[...document.querySelectorAll(".drow-n")].map(e=>e.textContent),
      head:(document.querySelector(".bhero .dhead-t, .dname .dhead-t")||{}).textContent||"",
      frac:x.exName("3/4 Sit-Up"),own:x.planName("My Monday")};});
  if(!r.rows.some(n=>/^فول بودي [أبج]$/.test(n)))throw new Error("day names not Arabic: "+JSON.stringify(r.rows));
  await page.tap(".program-schedule");await pause(page,450);
  const slots=await page.$$eval("#sheet .program-slots .dtext",a=>a.map(e=>e.textContent));
  if(!slots.includes("راحة"))throw new Error("rest day not Arabic: "+JSON.stringify(slots));
  if(/[A-Za-z]/.test(r.head))throw new Error("program name not Arabic: "+r.head);
  if(r.frac.indexOf("3/4")<0)throw new Error("fraction lost its slash: "+r.frac);
  eq(r.own,"My Monday","a name the user typed passes through");
},{prefs:{lang:"ar"}});
/* On accent-deep since token-requests.md §3 (owner, 20 Oct): Glacier Blue on Machine Red was 3.27:1. */
/* Red is red on navy since 26 Oct: white on Signal Red (#E7172E), 4.6:1. */
await test("Light: the open tab reads on the dark dock: white on Signal Red",async page=>{
  /* The red is the shape that travels between tabs (js/ui/dock.js), under the open tab. */
  await pause(page,600);
  const c=await page.evaluate(()=>{const b=document.querySelector('nav .dock-b.on'),h=document.querySelector('nav .dock-hl'),rb=b.getBoundingClientRect(),rh=h.getBoundingClientRect();
    return [getComputedStyle(b).color,Math.abs(rb.left-rh.left)<1.5&&Math.abs(rb.width-rh.width)<1.5?getComputedStyle(h).backgroundColor:"not under the tab"];});
  eq(c,["rgb(255, 255, 255)","rgb(217, 16, 45)"]);
},{db:Object.assign(seed(),{theme:"light"}),prefs:{palette:"red"}});
await test("One place for each thing: the assessment in Coach AI only, how you feel asked when a workout starts, nothing of it on Profile",async page=>{
  await tapTab(page,"train");await pause(page);
  eq(await page.$$eval('#app .rchk,#app [data-rchk]',a=>a.length),0,"no recovery check-in on Training");
  await coach(page,"train","programs");
  eq(await page.$$eval('#app [data-setup]',a=>a.length),0,"no assessment in Training planning");
  await coach(page,"ai");
  eq(await page.$$eval('#app [data-setup]',a=>a.length)>=1,true,"Coach AI has it");
  await tapTab(page,"profile");await pause(page);
  eq(await page.$$eval('#app [data-setup],#app [data-sheet="recovery"]',a=>a.length),0);
  if(!(await page.$('.pid .pmono')))throw new Error("no identity card");
});
/* ---- the name dialog, meals of your own, and a plan ------------------------------------- */
await test("Name prompt: a rounded dialog with no Name label; a tap outside lowers the keyboard before it closes",async page=>{
  await coach(page,"train","program");
  await page.$eval('[data-renamesplit]',e=>e.click());await pause(page,400);
  if(!(await page.$('.sheet.dlg .dlgbox')))throw new Error("no dialog");
  eq(await page.$$eval('.dlgbox label',a=>a.length),0,"no Name label");
  eq(await page.evaluate(()=>document.activeElement.id),"askv","field focused");
  await page.mouse.click(6,420);await pause(page);
  eq([!!(await page.$('.sheet.dlg')),await page.evaluate(()=>document.activeElement.id)],[true,""],"first tap only lowers the keyboard");
  await page.mouse.click(6,420);await pause(page,400);
  eq(!!(await page.$('.sheet.dlg')),false,"second tap closes");
  await page.$eval('[data-renamesplit]',e=>e.click());await pause(page,400);
  await page.fill('#askv','My Split');await page.keyboard.press("Enter");await pause(page,400);
  eq(await ev(page,"S.programs.find(p=>p.id===S.activeProgram).name"),"My Split","Enter saves");
  /* A new program's sheet the same: the first tap outside keeps the sheet and the name. */
  await coach(page,"train","programs");await page.$eval('[data-newsplit]',e=>e.click());await pause(page,400);
  await page.tap("#np_n");await page.fill("#np_n","Winter");
  await page.mouse.click(6,120);await pause(page);
  eq([await page.inputValue("#np_n"),await page.evaluate(()=>document.activeElement.id)],["Winter",""],"the first tap outside only lowers the keyboard");
});
await test("Food: no Now label; Add Food goes to the meal after the last one logged",async page=>{
  await page.evaluate(async()=>{const s=await import("/js/state.js"),u=await import("/js/util.js");
    s.dayRec(u.today()).meals={Lunch:{done:true,items:[{n:"Koshari",kcal:700,p:20,c:110,f:12}]}};s.saveDB();});
  await tapTab(page,"food");await pause(page,400);
  eq(await page.$$eval('.fmt-now',a=>a.length),0,"no Now");
  eq(await page.$eval('.btn.fadd',e=>e.getAttribute("data-addfood")),"Dinner","after Lunch comes Dinner");
});
await test("Plan: numbered meals, add and rename a meal, reorder them, and every name reaches Today",async page=>{
  await coach(page,"food","plan");
  await planMenu(page,'[data-sheet="set_meals"]');
  await page.tap('#sheet [data-mstyle="numbered"]');await pause(page);
  await page.tap('#sheet .x[data-close]');await pause(page,500);
  eq(await page.$$eval('.drows .drow-n',a=>a.map(x=>x.textContent)),["Meal 1","Meal 2","Meal 3","Meal 4"],"numbered");
  await planMenu(page,'[data-paddslot]');
  await page.fill('#askv','Pre-workout');await page.tap('[data-askok]');await pause(page);
  /* Create a meal (4 Nov): named, then straight into it to add its foods. */
  eq(await ev(page,"[!!V.pslot,document.querySelector('#app .dhead-t').textContent]"),[true,"Pre-workout"],"into the new meal");
  await page.evaluate(()=>history.back());await pause(page,500);
  await page.$$eval('.drows [data-pslot]',a=>a[1].click());await pause(page);
  await page.tap('[data-prename]');await pause(page,400);
  await page.fill('#askv','Lunch at work');await page.tap('[data-askok]');await pause(page);
  eq(await page.$eval('.dhead-t',e=>e.textContent),"Lunch at work","renamed");
  await page.evaluate(()=>history.back());await pause(page,500);
  eq(await page.$$eval('.dgrip',a=>a.length),0,"no grips before Reorder");
  await planMenu(page,'[data-reorder="ms"]');
  await page.focus('.drow:nth-child(5) .dgrip');await page.keyboard.press("ArrowUp");await pause(page);
  eq(await page.$$eval('.drows .drow-n',a=>a.map(x=>x.textContent)),["Meal 1","Lunch at work","Meal 3","Pre-workout","Meal 5"],"moved up; a numbered meal is called by its place");
  await tapTab(page,"food");await pause(page);
  eq(await page.$$eval('.fmt-c .fmt-n',a=>a.map(x=>x.textContent)),["Meal 1","Lunch at work","Meal 3","Pre-workout","Meal 5"],"Today's tiles");
});
await test("Plan import: pasted text becomes meals with foods; an unmatched line waits with Find; the plan logs in one tap",async page=>{
  await coach(page,"food","plan");
  await planMenu(page,'[data-pimport]');
  await page.fill('#pi_text',"Meal 1 (8am):\n- 3 eggs\n- 2 slices toast\nMeal 2: 150g chicken breast, 200g rice\nSnack:\n200g greek yogurt\n1 cup zorblax");
  await page.tap('[data-pread]');await pause(page,1200);
  eq(await page.$$eval('.pmeal',a=>a.length),3,"three meals found");
  eq(await ev(page,"[V.sheet,V.pimport]"),[null,true],"read, the sheet goes and the plan opens to check");
  /* Back from the check is the meal plan, and the copy-in sheet opens again over it. */
  await page.tap('#app [data-back]');await pause(page,600);
  eq(await ev(page,"[V.pimport,V.fplan]"),[false,"plan"],"back to the meal plan");
  await planMenu(page,'[data-pimport]');
  eq(await ev(page,"[V.sheet,document.querySelector('#pi_text').value.indexOf('zorblax')>0]"),["pimport",true],"the text is still there");
  await page.tap('[data-pread]');await pause(page,1200);
  await page.tap('[data-puse]');await pause(page,500);
  eq(await ev(page,"S.mealSlots.map(x=>[x.id.startsWith('m_')?'m':x.id,(x.plan||[]).length,(x.todo||[]).length])"),[["m",2,0],["m",2,0],["Snack",1,1]],"slots with plans");
  eq(await page.$$eval('.drows .drow-n',a=>a.map(x=>x.textContent)),["Meal 1","Meal 2","Snacks"],"named as the app names them");
  await page.$$eval('.drows [data-pslot]',a=>a[2].click());await pause(page);
  await page.tap('[data-pfind]');await pause(page,600);
  eq(await ev(page,"[V.sheet,V.food.sq,V.sd.plan!=null]"),["addfood","1 cup zorblax",true],"Find opens search with the line typed");
  await page.keyboard.press("Escape");await pause(page);
  eq(await page.$$eval('#app [data-logplan]',a=>a.length),0,"planning only: no logging in Coach");
  await tapTab(page,"food");await pause(page);
  await page.tap('.fmt-c[data-meal="Snack"]');await pause(page,400);
  await page.tap('[data-logplan]');await pause(page);
  eq(await page.evaluate(async()=>{const s=await import("/js/state.js"),u=await import("/js/util.js");return (s.dayRec(u.today()).meals.Snack||{items:[]}).items.length;}),1,"logged as planned");
  await page.evaluate(()=>history.back());await pause(page,500);
  await coach(page,"food","plan");await page.tap('#app [data-logday]');await pause(page);
  eq(await page.evaluate(async()=>{const s=await import("/js/state.js"),u=await import("/js/util.js"),r=s.dayRec(u.today());
    return s.S.mealSlots.map(x=>((r.meals[x.id]||{}).items||[]).length);}),[2,2,1],"the rest of the day from the plan, the snack not twice");
});
await test("Arabic plan: Arabic digits, the dual and spoons are read",async page=>{
  const r=await page.evaluate(async()=>{const n=await import("/js/engine/nutrition.js");await new Promise(f=>n.loadFoods(f));
    const pp=await import("/js/engine/planparse.js");
    return pp.parsePlan("الوجبة الأولى:\n٣ بيض\nبيضتين\nمعلقتين زبدة فول سوداني\nالعشا: ١٥٠ جم فراخ").map(m=>[m.named,m.n,m.items.map(i=>i.label)]);});
  eq(r,[[null,1,["3 × large egg","2 × large egg","2 tbsp"]],["Dinner",null,["150 g"]]]);
});
/* ---- themes: BUNYAN Blue (the default), BUNYAN Red, Sage, each dark and light ------------- */
await test("Themes: the picker switches the whole app, and the choice outlives a reload",async page=>{
  await tapTab(page,"settings");await pause(page);
  await page.tap('[data-sheet="set_app"]');await pause(page,400);
  eq(await page.$$eval('.thpick',a=>a.map(b=>b.getAttribute("data-settheme"))),["blue","red","mono"],"three themes, Blue first");
  eq(await page.$eval('.thpick.on',e=>e.getAttribute("data-settheme")),"blue","blue by default");
  eq(await page.$$eval('link[rel="icon"],link[rel="apple-touch-icon"]',a=>a.map(l=>l.getAttribute("href"))),["icon-180.png","icon-180.png"],"Blue's icon");
  await page.tap('[data-settheme="red"]');await pause(page,500);
  eq(await page.evaluate(()=>document.documentElement.getAttribute("data-palette")),"red","html is red");
  eq(await ev(page,"S.prefs.palette"),"red","saved to the profile");
  eq(await page.evaluate(()=>getComputedStyle(document.body).getPropertyValue("--accent").trim().toUpperCase()),"#D9102D","Red's accent (the owner's colour system, 20 Dec: #D9102D in dark too, for a white label at 5.2:1)");
  eq(await page.$$eval('link[rel="icon"],link[rel="apple-touch-icon"]',a=>a.map(l=>l.getAttribute("href"))),["icon-red-180.png","icon-red-180.png"],"the icon takes the theme");
  await page.tap('[data-lookmode="light"]');await pause(page,500);
  eq(await page.evaluate(()=>[document.documentElement.getAttribute("data-theme"),localStorage.getItem("bunyan:look")]),["light","red|light|red|0"],"mode and the early copy (the fourth part: this profile has the intro off)");
  await page.reload();await page.waitForTimeout(60);
  eq(await page.evaluate(()=>[document.documentElement.getAttribute("data-palette"),document.documentElement.getAttribute("data-theme"),
    document.querySelector('link[rel="apple-touch-icon"]').getAttribute("href")]),["red","light","icon-red-180.png"],"applied before the app runs, the icon too");
  await pause(page,1000);
  await tapTab(page,"settings");await pause(page);
  if(!(await page.$eval('[data-sheet="set_app"]',e=>e.textContent)).includes("BUNYAN Red"))throw new Error("the Profile row does not name the theme");
  eq(await page.$eval('meta[name="theme-color"]',e=>e.content.toUpperCase()),"#FAF7F8","the status bar takes the theme's ground: Red light #FAF7F8 (the colour system, 20 Dec)");
});
/* The icon follows the theme unless one is chosen; a chosen one stays through a change
   of theme and a reload (it is applied before the app runs, with the theme). */
await test("Themes: the app icon follows the theme, or stays the colour chosen in Settings",async page=>{
  const icons=()=>page.$$eval('link[rel="icon"],link[rel="apple-touch-icon"]',a=>a.map(l=>l.getAttribute("href")));
  await tapTab(page,"settings");await pause(page);
  await page.tap('[data-sheet="set_app"]');await pause(page,400);
  eq(await page.$$eval('.icpick',a=>a.map(b=>b.getAttribute("data-seticon"))),["auto","blue","red","mono"],"the theme's, then the three");
  eq(await page.$eval('.icpick.on',e=>e.getAttribute("data-seticon")),"auto","follows the theme by default");
  eq(await page.$$eval('.icpick img',a=>a.map(i=>i.getAttribute("src"))),["icon-180.png","icon-180.png","icon-red-180.png","icon-mono-180.png"]);
  if(!await page.$$eval('.icpick img',a=>a.every(i=>i.complete&&i.naturalWidth===180)))throw new Error("an icon did not load");
  await page.tap('[data-seticon="mono"]');await pause(page,400);
  eq([await ev(page,"S.prefs.icon"),await icons()],["mono",["icon-mono-180.png","icon-mono-180.png"]],"Sage's icon in the Blue theme");
  await page.tap('[data-settheme="red"]');await pause(page,500);
  eq(await icons(),["icon-mono-180.png","icon-mono-180.png"],"kept when the theme changes");
  eq(await page.evaluate(()=>localStorage.getItem("bunyan:look")),"red|dark|mono|0");
  await page.reload();await page.waitForTimeout(60);
  eq(await icons(),["icon-mono-180.png","icon-mono-180.png"],"before the app runs, after a reload");
  await pause(page,1000);
  await tapTab(page,"settings");await pause(page);
  await page.tap('[data-sheet="set_app"]');await pause(page,400);
  await page.tap('[data-seticon="auto"]');await pause(page,400);
  eq([await ev(page,"S.prefs.icon"),await icons()],["auto",["icon-red-180.png","icon-red-180.png"]],"back to the theme's");
  /* Folded under the icons since the 9 Nov review: there, a tap away. */
  if(!/Home Screen/.test(await page.$eval('.icpicks~details.sg-more',e=>e.textContent)))throw new Error("the Home Screen note is missing");
});
await test("Themes: every theme and mode uses its reference colours exactly",async page=>{
  const r=await page.evaluate(()=>{
    const de=document.documentElement,out={};
    for(const p of ["red","blue","mono"])for(const m of ["dark","light"]){
      de.setAttribute("data-palette",p);de.setAttribute("data-theme",m);
      const cs=getComputedStyle(de);out[p+"-"+m]=["--accent","--bg","--onAccent","--raised"].map(k=>cs.getPropertyValue(k).trim().toUpperCase());}
    return out;});
  /* Red is red on night navy since 26 Oct (the owner's reference): Signal Red, white labels. */
  /* The owner's colour system (20 Dec): accent, background, label on the accent, raised surface. */
  eq(r["red-dark"],["#D9102D","#080A15","#FFFFFF","#171421"],"Red dark");
  eq(r["red-light"],["#D9102D","#FAF7F8","#FFFFFF","#FFFFFF"],"Red light");
  eq(r["blue-dark"],["#6595D7","#080F20","#080F20","#111D35"],"Blue dark: its background as the label on the accent");
  eq(r["blue-light"],["#3E6FAF","#F5F8FD","#FFFFFF","#FFFFFF"],"Blue light");
  eq(r["mono-dark"],["#F2F2F2","#121212","#121212","#1E1E1E"],"Black dark: no pure black");
  eq(r["mono-light"],["#292929","#F7F7F7","#FFFFFF","#FFFFFF"],"Black light");
});
await test("Themes: Pink became Blue; a profile that chose Pink opens in Blue, from the first paint",async page=>{
  eq(await page.evaluate(()=>document.documentElement.getAttribute("data-palette")),"blue","the app shows Blue");
  eq(await ev(page,"S.prefs.palette"),"blue","the stored choice is Blue");
  await page.evaluate(()=>localStorage.setItem("bunyan:look","pink|dark"));
  await page.reload();await page.waitForTimeout(60);
  eq(await page.evaluate(()=>document.documentElement.getAttribute("data-palette")),"blue","the early copy too");
},{prefs:{palette:"pink"}});
await test("Themes: a delete asks in red whatever the theme",async page=>{
  await coach(page,"train","program");
  await page.$$eval('.drows [data-day]',a=>a[0].click());await pause(page,400);
  await page.$eval('[data-delday]',e=>e.click());await pause(page,500);
  /* On danger-deep, with onDanger: the label never sits on danger-fill (token-requests.md §4). */
  const bg=await page.$eval('.cf.bad .cf-ok',e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).color]);
  eq(bg,["rgb(220, 38, 38)","rgb(255, 255, 255)"],"delete is the error colour #DC2626, white label");
},{prefs:{palette:"blue"}});
/* The rest is a band on the workout (workout-spec.md, RestBand): the theme's own raised
   surface and text, in light mode as in dark. */
await test("Themes: the rest band takes the theme in light mode, with readable figures",async page=>{
  await startWorkout(page);await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  const r=await page.evaluate(()=>{const v=document.getElementById("restDig"),b=v&&v.closest("body");
    return v?[getComputedStyle(v).color,getComputedStyle(document.documentElement).backgroundColor,!document.getElementById("rest").firstChild]:null;});
  eq(r,["rgb(23, 23, 23)","rgb(247, 247, 247)",true],"Black light's #171717 type on its own page; no full-screen rest");
},{db:Object.assign(seed(),{theme:"light"}),prefs:{palette:"mono"}});
await test("Themes: every page is its background colour (owner, 20 Dec: the HEX codes are the source of truth) — no photograph, no gradient, in all six",async page=>{
  for(const p of ["blue","red","mono"])for(const m of ["dark","light"]){
    const r=await page.evaluate(async([p,m])=>{const S=(await import("/js/state.js")).S;S.prefs.palette=p;S.theme=m;(await import("/js/ui/render.js")).render();
      await new Promise(x=>setTimeout(x,150));const g=document.getElementById("bgart"),cs=getComputedStyle(document.documentElement);
      return [g?getComputedStyle(g).display:"none",getComputedStyle(document.body,"::before").backgroundImage,cs.getPropertyValue("--ground").trim()===cs.getPropertyValue("--bg").trim()||cs.getPropertyValue("--ground").trim()==="var(--bg)"];},[p,m]);
    eq([r[0],/gradient/.test(r[1]),r[2]],["none",false,true],p+" "+m+": the page is --bg");}
});
await test("Themes: the mark is the theme's own colour, and so is the icon",async page=>{
  const look=()=>page.evaluate(()=>{const m=document.querySelector(".libhero .mk");
    return [m?getComputedStyle(m).backgroundColor:"",document.querySelector('link[rel="apple-touch-icon"]').getAttribute("href")];});
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="train";V.train="library";(await import("/js/ui/render.js")).render();});
  await pause(page,300);
  eq(await page.$$eval(".libhero .mk",a=>a.length),1,"the library's mark");
  let r=await look();
  if(!/101, 149, 215/.test(r[0]))throw new Error("the mark is not Blue's accent: "+r[0]);
  eq(r[1],"icon-180.png","Blue's icon");
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.palette="mono";(await import("/js/ui/render.js")).render();});await pause(page,300);
  r=await look();
  if(!/242, 242, 242/.test(r[0]))throw new Error("the mark is not Black's accent #F2F2F2: "+r[0]);
  eq(r[1],"icon-mono-180.png","Black's icon");
  /* The icons are real files, the size the phone asks for. */
  for(const f of ["icon-180.png","icon-red-180.png","icon-mono-180.png"]){
    const png=fs.readFileSync(new URL("../"+f,import.meta.url));
    eq([png.readUInt32BE(16),png.readUInt32BE(20)],[180,180],f);}
});
await test("Themes: Black (owner, 19 Dec): the phone's own type, a plain ground with no photograph or frosted glass, pill buttons, black type on white in light mode",async page=>{
  await tapTab(page,"progress");await pause(page);
  const c=await page.evaluate(()=>{const col=s=>{const e=document.querySelector(s);return e?getComputedStyle(e).color:null;};
    const any=[...document.querySelectorAll("#app *")].some(e=>{const cs=getComputedStyle(e);return (cs.backdropFilter&&cs.backdropFilter!=="none")||(cs.webkitBackdropFilter&&cs.webkitBackdropFilter!=="none");});
    const bg=document.getElementById("bgart");
    return [col(".phead-t"),col(".pghero .pgbig"),getComputedStyle(document.body).backgroundColor,bg?getComputedStyle(bg).display:"none",any,
      getComputedStyle(document.body).fontFamily.split(",")[0].trim()];});
  eq(c.slice(0,2),["rgb(23, 23, 23)","rgb(23, 23, 23)"],"the title and the large figure, #171717");
  eq(c[3],"none","no photograph");
  eq(c[4],false,"no frosted glass");
  eq(c[5],"-apple-system","the phone's own type");
  await pause(page,500);
  eq(await page.$eval("nav .dock-hl",e=>getComputedStyle(e).backgroundColor),"rgb(41, 41, 41)","the open tab a #292929 pill");
  const btn=await page.evaluate(()=>{const b=document.querySelector("#app .btn:not(.g):not(.d):not(.sm)");return b?[getComputedStyle(b).backgroundImage,getComputedStyle(b).backgroundColor,getComputedStyle(b).color]:null;});
  if(btn)eq(btn,["none","rgb(41, 41, 41)","rgb(255, 255, 255)"],"the action: a flat #292929 pill, white label");
},{db:Object.assign(seed(),{theme:"light"}),prefs:{palette:"mono"}});
await test("Themes: Black, dark: white action with a black label on a black page",async page=>{
  await tapTab(page,"train");await pause(page,600);
  const r=await page.evaluate(()=>{const b=document.querySelector("#app [data-startday].btn");return [getComputedStyle(b).backgroundColor,getComputedStyle(b).color,getComputedStyle(document.documentElement).getPropertyValue("--bg").trim()];});
  eq(r,["rgb(242, 242, 242)","rgb(18, 18, 18)","#121212"],"#F2F2F2 pill, #121212 label, #121212 ground (no pure black)");
},{prefs:{palette:"mono"}});
await test("Themes: the stylesheet names no colour outside the theme blocks",async page=>{
  const bad=await page.evaluate(async()=>{
    const html=await (await fetch("/index.html")).text();
    let css=html.slice(html.indexOf("<style>"),html.indexOf("</style>")).replace(/\/\*[\s\S]*?\*\//g,"");
    /* The theme blocks are the one place colours live. */
    css=css.replace(/(?<=^|\})\s*(?::root|\[data-(?:palette|theme))[^{]*\{[^}]*\}/g,"");
    const out=[];
    for(const m of css.matchAll(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+[^)]*\)/g)){
      let c;
      if(m[0][0]==="#"){let h=m[0].slice(1);if(h.length===3)h=[...h].map(x=>x+x).join("");c=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));}
      else c=m[0].match(/\d+/g).slice(0,3).map(Number);
      /* Neutral blacks, whites and greys are overlays that suit every theme; anything with
         a hue is a theme colour and belongs in a theme block. */
      if(Math.max(...c)-Math.min(...c)>24)out.push(m[0]);}
    return out;});
  eq(bad,[],"coloured literals outside the themes");
});
await test("A page opened from further down a page starts at its top, from the first frame drawn, and back is where you were (owner, 26 Dec: \"when I click on it the next page is scrolled down as well\", then \"no bouncing, flashing\")",async page=>{
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="train";V.train="plan";V.tplan="program";(await import("/js/ui/render.js")).render();});await pause(page,500);
  const y0=await page.evaluate(()=>{const d=[...document.querySelectorAll("#app [data-day]")].pop();d.scrollIntoView({block:"start"});return Math.round(scrollY);});
  if(y0<60)throw new Error("the page is too short for this to say anything: "+y0);
  const frames=act=>page.evaluate(async act=>{const V=(await import("/js/ui/view.js")).V,nav=await import("/js/ui/nav.js"),F=[];
    if(act==="open")[...document.querySelectorAll("#app [data-day]")].pop().click();else nav.goBack();
    const t0=performance.now();while(performance.now()-t0<700)await new Promise(r=>requestAnimationFrame(()=>{F.push(V.train+" "+Math.round(scrollY));r();}));
    return [...new Set(F)];},act);
  eq(await frames("open"),["day 0"],"at its top in every frame");
  const b=await frames("back");eq(b[b.length-1],"plan "+y0,"back where it was");
  if(b.some(x=>x.startsWith("plan ")&&x!=="plan "+y0))throw new Error("the page moved on the way back: "+b);
});
await test("A planned food is not called branded (owner, 26 Dec: \"why is it saying Branded here?\", on a tomato), planned or logged; a scanned product is, an estimate says so",async page=>{
  const words=await page.evaluate(async()=>{const N=await import("/js/engine/nutrition.js"),S=(await import("/js/state.js")).S,V=(await import("/js/ui/view.js")).V,R=await import("/js/ui/render.js"),{mealSlots,ownSlot}=await import("/js/engine/meals.js"),{dayRec}=await import("/js/state.js");
    await new Promise(r=>{N.loadFoods(r);setTimeout(r,4000);});
    const est={id:"e1",n:"Home stew",cat:"My Foods",per:100,kcal:90,p:5,c:8,f:4,fib:1,s:[["100 g",100]],a:[],src:"est"},plain=N.FOODDB.find(f=>f.id==="tomato");(S.myFoods=S.myFoods||[]).push(est);
    const it=(f,src)=>({fid:f.id,n:f.n,label:"100 g",grams:100,kcal:18,p:1,c:4,f:0,fib:1,src});
    const list=[it(plain,"plan"),it(est,"plan"),it({id:"x1",n:"Bar"},"off"),it(plain,"db")];
    const id=mealSlots()[0].id,r=dayRec((await import("/js/util.js")).today()),read=()=>[...document.querySelectorAll("#app .fs-row small")].map(e=>/Branded/.test(e.textContent)?"B":/Estimated/.test(e.textContent)?"E":"-").join("");
    r.meals[id]={items:list};V.tab="food";V.meal=id;R.render();await new Promise(r=>setTimeout(r,300));const a=read();
    r.meals[id]={items:[]};ownSlot(id).plan=list;R.render();await new Promise(r=>setTimeout(r,300));
    return [a,read()];});
  eq(words,["-EB-","-EB-"],"logged, then planned");
});
await test("A superset in Arabic (owner, 26 Dec: \"make sure the swiping works right\"): a swipe goes from A1 to A2 as in English, and the A1/A2 switch runs the way the swipe does",async page=>{
  for(const lang of ["ar","en"]){
    await page.evaluate(async lang=>{const st=await import("/js/state.js"),S=st.S,P=await import("/js/engine/plan.js");S.active=null;S.prefs.lang=lang;await (await import("/js/i18n/dict.js")).loadArabic();
      Object.assign(S.profile,{mins:45,days:4,wd:[],level:"some",goal:"gain",goals2:[],health:[],conds:[],age:30,limits:[]});S.gear=null;const pl=P.buildPlan(),d=pl.days.find(d=>d.ex.some(e=>e.grp));
      (await import("/js/ui/actions.js")).startDay(d.id);S.active.warm="done";const V=(await import("/js/ui/view.js")).V;V.logIdx=S.active.idx=S.active.entries.findIndex(e=>e.grp);(await import("/js/ui/render.js")).render();},lang);await pause(page,500);
    const on=()=>page.evaluate(()=>{const b=[...document.querySelectorAll(".fw-pair button")],o=b.findIndex(x=>x.classList.contains("on"));return [b[o].textContent,b[0].getBoundingClientRect().left<b[1].getBoundingClientRect().left];});
    eq(await on(),["A1",true],lang+": A1 first, at the left, as the strip above it");
    await page.evaluate(async()=>{const el=document.querySelector("[data-exswipe]"),t=x=>new Touch({identifier:1,target:el,clientX:x,clientY:320}),f=(n,x)=>el.dispatchEvent(new TouchEvent(n,{bubbles:true,cancelable:true,touches:n==="touchend"?[]:[t(x)],changedTouches:[t(x)]}));
      f("touchstart",300);for(let x=280;x>=80;x-=20){f("touchmove",x);await new Promise(r=>setTimeout(r,16));}f("touchend",80);});await pause(page,900);
    eq(await on(),["A2",true],lang+": swiped left, A2");}
});
await test("Back returns to where you were on the screen before; a tab tap always opens at the top",async page=>{
  await tapTab(page,"progress");await pause(page);
  const y0=await page.evaluate(()=>{document.querySelector("[data-phist]").scrollIntoView({block:"center"});return Math.round(scrollY);});
  if(y0<100)throw new Error("Progress → Detailed too short to test");
  await page.evaluate(()=>document.querySelector("[data-phist]").click());await pause(page,500);
  eq(await ev(page,"V.phist"),true);
  await page.evaluate(()=>window.scrollTo(0,200));await pause(page);
  await page.evaluate(async()=>{(await import("/js/ui/nav.js")).goBack();});await pause(page,600);
  eq([await ev(page,"!!V.phist"),await page.evaluate(()=>Math.round(scrollY))],[false,y0],"back to the same place");
  await page.evaluate(()=>document.querySelector("[data-phist]").click());await pause(page,500);
  await page.evaluate(()=>window.scrollTo(0,300));await pause(page);
  await tapTab(page,"train");await pause(page,700);
  eq(await page.evaluate(()=>Math.round(scrollY)),0,"a tab opens at its top, not where the browser last saw it");
});
await test("PDF plan: meals, daily targets and supplements are read, reviewed and applied, and Undo puts it all back",async page=>{
  await coach(page,"food","plan");
  await page.tap('[data-pimport]');await pause(page);
  const before=await ev(page,"JSON.stringify(S.goals)");
  await page.setInputFiles("#pi_file",new URL("./fixtures/plan-sample.pdf",import.meta.url).pathname);
  for(let i=0;i<60&&!(await page.$(".pmeal"));i++)await pause(page,250);
  eq(await page.$$eval(".pmeal .pmeal-n",a=>a.map(e=>e.value)),["Meal 1","Meal 2","Snacks","Meal 3","Supplements"],"meals");
  eq(await page.$$eval(".pmrow.miss",a=>a.length),0,"every line matched a food");
  eq(await page.$$eval(".pitg-r input",a=>a.map(e=>e.value)),["2200","160","230","70","2.75","9000"],"targets");
  const supp=await page.$$eval(".pmeal",a=>a[4].innerText);
  for(const w of ["Vitamin D3","1,000 IU","With a fatty meal","Magnesium","200 mg","Before bed","Zinc","15 mg"])
    if(supp.indexOf(w)<0)throw new Error("supplements lack "+w+": "+supp);
  const box=await ev(page,"V.pitext");
  if(!/^Meal 1 \(Breakfast\):/.test(box))throw new Error("the plan text was not kept: "+box.slice(0,60));
  eq(await ev(page,"[V.sheet,V.pimport,document.querySelector('#app .dhead-t').textContent]"),[null,true,"Check the plan"],"the sheet is put away; the plan is a page to check");
  await page.tap("[data-puse]");await pause(page,500);
  eq(await ev(page,"[S.goals.kcal,S.goals.p,S.goals.c,S.goals.f,S.goals.water,S.goals.steps]"),[2200,160,230,70,2750,9000],"applied");
  eq(await page.evaluate(async()=>{const M=await import("/js/engine/meals.js");return M.mealSlots().map(x=>M.mealName(x.id));}),
    ["Meal 1","Meal 2","Snacks","Meal 3","Supplements"],"Meal 3 keeps its number after the snack");
  await page.tap(".toast-undo");await pause(page);
  eq(await ev(page,"JSON.stringify(S.goals)"),before,"Undo restores the targets");
});
await test("PDF plan: everything can be changed on the review before it is used",async page=>{
  await coach(page,"food","plan");
  await page.tap('[data-pimport]');await pause(page);
  await page.setInputFiles("#pi_file",new URL("./fixtures/plan-sample.pdf",import.meta.url).pathname);
  for(let i=0;i<60&&!(await page.$(".pmeal"));i++)await pause(page,250);
  /* A meal renamed, a food dropped, an amount changed, a target changed. */
  await page.fill("#pm_n_0","Breakfast bowl");
  const dropped=await ev(page,"V.pparse[1].items[0].n");
  /* Each food is one tap: its sheet has Change amount, Remove and Swap. */
  await page.evaluate(()=>document.querySelector('[data-pfood="1|0"]').click());await pause(page,500);
  await page.evaluate(()=>document.querySelector('#sheet [data-pfoodrm]').click());await pause(page,300);
  eq(await ev(page,"V.pparse[1].items.map(i=>i.n).indexOf("+JSON.stringify(dropped)+")"),-1,"dropped");
  const k0=await ev(page,"V.pparse[0].items[0].kcal"),g0=await ev(page,"V.pparse[0].items[0].grams");
  /* Tapping the food opens it on the servings screen; set it in grams and update. */
  await page.evaluate(()=>document.querySelector('[data-pfood="0|0"]').click());await pause(page,500);
  await page.evaluate(()=>document.querySelector('#sheet [data-editfood="imp|0|0"]').click());await pause(page,500);
  await page.selectOption("#afsrv","ug");await pause(page,300);
  await page.fill("#afamt",String(g0*2));await pause(page,200);
  await page.evaluate(()=>document.querySelector("[data-fupdate]").click());await pause(page,300);
  eq(await ev(page,"[V.pparse[0].items[0].grams,Math.abs(V.pparse[0].items[0].kcal-"+(k0*2)+")<=2]"),[g0*2,true],"the amount and its calories");
  await page.fill("#pt_kcal","2100");
  /* A food added to a meal of the draft, from the same search as logging. */
  const n2=await ev(page,"V.pparse[2].items.length");
  await page.evaluate(()=>document.querySelector('[data-piadd="2"]').click());await pause(page,500);
  eq(await page.$eval(".afsub",e=>e.textContent),"Into the plan for Snacks","the sheet says where it goes");
  await page.fill("#fq","banana");await pause(page,600);
  await page.evaluate(()=>document.querySelector("[data-quickfood]").click());await pause(page,400);
  eq(await ev(page,"[V.pparse[2].items.length,V.pimport,!!V.sheet]"),[n2+1,true,false],"added to the draft, still reviewing");
  await page.tap("[data-puse]");await pause(page,500);
  eq(await ev(page,"S.goals.kcal"),2100,"the changed target");
  eq(await page.evaluate(async()=>{const M=await import("/js/engine/meals.js");return M.mealName(M.mealSlots()[0].id);}),"Breakfast bowl","the renamed meal");
});
await test("Food: an amount in tablespoons shows its figure, and + and − change it, typed or not",async page=>{
  await tapTab(page,"food");await pause(page);
  await page.tap('.btn.fadd');await pause(page,800);
  await page.fill('#fq','white rice');await pause(page,900);
  await page.evaluate(()=>document.activeElement.blur());await pause(page,200);
  await page.evaluate(()=>document.querySelector('#sheet [data-fpick]').click());await pause(page,500);
  await page.selectOption("#afsrv","utbsp");await pause(page,400);
  /* The figure fits its box: no padding eats it, nothing is cut off. */
  const box=()=>page.$eval("#afamt",e=>{const s=getComputedStyle(e);
    return {v:e.value,pad:s.paddingLeft,fits:e.clientWidth>0&&e.scrollWidth<=e.clientWidth+1,w:e.clientWidth};});
  const b0=await box();
  if(!(+b0.v>0))throw new Error("no amount: "+JSON.stringify(b0));
  eq([b0.pad,b0.fits],["0px",true],"the figure shows ("+JSON.stringify(b0)+")");
  await page.tap('#sheet [data-fcount="1"]');await pause(page,300);
  const b1=await box();
  eq([+b1.v,b1.fits],[Math.floor(+b0.v)+1,true],"+ adds a tablespoon, and shows it");
  /* Typed, then stepped with the keyboard still up: the box follows the step. */
  await page.fill("#afamt","5");await pause(page,300);
  await page.evaluate(()=>document.querySelector('#sheet [data-fcount="1"]').click());await pause(page,300);
  eq(await page.evaluate(()=>[document.activeElement.id,document.getElementById("afamt").value]),["afamt","6"],"the typed box takes the step");
  await page.evaluate(()=>document.querySelector('#sheet [data-fcount="-1"]').click());await pause(page,300);
  eq((await box()).v,"5","and − takes it back");
});
/* iPhone Safari scrolls the page to bring a tapped field above the keyboard; a sheet
   pinned to what is visible then moved against it, and jumped up and down with every
   field (js/ui/keyboard.js). Chromium has no such keyboard, so the visible part is made
   short the way the keyboard makes it, and the tap is an iPhone's. */
const IPHONE="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
/* A tap as an iPhone delivers it, on el at (x, y), or a scroll when moved: whether the
   page was told not to handle it itself. */
const touch=(page,sel,dy=0)=>page.evaluate(([sel,dy])=>{const el=document.querySelector(sel),b=el.getBoundingClientRect(),x=b.x+8,y=b.y+b.height/2;
  const mk=(t,yy)=>new TouchEvent(t,{bubbles:true,cancelable:true,
    touches:t==="touchend"?[]:[new Touch({identifier:1,target:el,clientX:x,clientY:yy})],
    changedTouches:[new Touch({identifier:1,target:el,clientX:x,clientY:yy})]});
  el.dispatchEvent(mk("touchstart",y));if(dy)el.dispatchEvent(mk("touchmove",y+dy));
  const end=mk("touchend",y+dy);el.dispatchEvent(end);return end.defaultPrevented;},[sel,dy]);
await test("Keyboard (iPhone): a field in a sheet takes a tap without the page scrolling, and the sheet brings it into view",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("manual",{name:"",meal:"Breakfast"});});await pause(page,600);
  const y0=await page.evaluate(()=>scrollY);
  /* The keyboard is up: what is visible ends 420 px down. */
  await page.evaluate(()=>document.documentElement.style.setProperty("--vvh","420px"));await pause(page,200);
  await page.evaluate(()=>{document.querySelector("#sheet .sheetbox").scrollTop=0;});
  /* The tap is the app's to answer: Safari is not left to scroll the page for it. */
  eq(await touch(page,'label[for="mf_f"] .aftile-k'),true,"the tap is taken");
  await pause(page,900);
  eq(await page.evaluate(()=>{const f=document.getElementById("mf_f"),b=f.getBoundingClientRect();
    /* Fat is a number field: the app's own keypad (js/ui/keypad.js) is what comes up for it. */
    const kp=document.querySelector(".kpad.on"),lim=kp?kp.getBoundingClientRect().top:420;
    return [document.activeElement&&document.activeElement.id,f.style.transform,Math.round(b.top)>=0&&Math.round(b.bottom)<=lim,scrollY];}),
    ["mf_f","",true,y0],"Fat has the focus, back in place, in sight above the keys, the page where it was");
  /* The next field by the keyboard's arrow: brought into view by the sheet. */
  await page.evaluate(()=>{document.querySelector("#sheet .sheetbox").scrollTop=0;});
  await page.evaluate(async()=>{const K=await import("/js/ui/keyboard.js");const f=document.getElementById("mf_f");K.reveal(f);});
  eq(await page.evaluate(()=>{const b=document.getElementById("mf_f").getBoundingClientRect(),kp=document.querySelector(".kpad.on");return Math.round(b.top)>=0&&Math.round(b.bottom)<=(kp?kp.getBoundingClientRect().top:420);}),true,"revealed in the sheet");
  /* A finger that scrolls the sheet does not open the keyboard on the field it lifts over. */
  await page.evaluate(()=>document.activeElement.blur());await pause(page,200);
  eq(await touch(page,"#mf_n",-60),false,"a scroll is the browser's");
  eq(await page.evaluate(()=>document.activeElement&&document.activeElement.id||""),"","no focus from a scroll");
},{ua:IPHONE});
await test("Keyboard: other phones keep the browser's own handling of a tapped field",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("manual",{name:"",meal:"Breakfast"});});await pause(page,600);
  eq(await touch(page,'label[for="mf_f"] .aftile-k'),false,"left to the browser");
});
await test("Supplement doses: mg, mcg and IU are read as doses",async page=>{
  const r=await page.evaluate(async()=>{
    const N=await import("/js/engine/nutrition.js"),P=await import("/js/engine/planparse.js");
    await new Promise(res=>N.loadFoods(res));
    return P.parsePlan("Supplements:\n200 mg magnesium\n2000 IU vitamin D3\n100 mcg vitamin K2\n1 softgel omega 3\n1 tablet zinc")[0].items.map(i=>i.n+"|"+i.label);});
  eq(r,["Magnesium (Glycinate or Citrate)|200 mg","Vitamin D3|2,000 IU","Vitamin K2 (MK-7)|100 mcg","Omega-3 Fish Oil|1 × softgel","Zinc|1 × tablet"]);
});
await test("Bodyweight lifts: the box is added weight, and body weight counts in volume and records",async page=>{
  const r=await page.evaluate(async()=>{
    const F=await import("/js/engine/formulas.js"),X=await import("/js/data/exercises.js");
    await new Promise(res=>X.loadExDB(res));
    const s={date:"2030-01-01",entries:[{name:"Pullups",sets:[{w:0,r:8},{w:10,r:5}]},{name:"Pushups",sets:[{w:0,r:20}]},{name:"Plank",sets:[{w:0,r:60}]}]};
    return [F.loadOf("Pullups",0,"2030-01-01"),F.loadOf("Pullups",10,"2030-01-01"),F.loadOf("Pullups",84,"2030-01-01"),
      Math.round(F.sessionVolume(s)),F.loadText("Pullups",0),F.loadText("Pullups",10),F.bwShare("Plank")];});
  /* Body weight 84 (the seed): 84×8 + 94×5 + 84×0.65×20, and the plank scores nothing. */
  eq(r,[84,94,84,Math.round(84*8+94*5+54.6*20),"BW","BW + 10 kg",0]);
  await startWorkout(page);
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.sd={addlive:true};(await import("/js/ui/actions.js")).addExercise("Pullups");});
  await pause(page,400);
  const last=await ev(page,"S.active.entries.length-1");
  await page.tap('[data-exlist]');await pause(page,400);await page.tap('#sheet [data-jumpl="'+last+'"]');await pause(page,400);
  eq(await page.$eval('label[for="in_w"]',e=>e.textContent),"+ kg","the weight box says it is added weight");
  if(!/^Added weight/.test(await page.$eval('#in_w',e=>e.getAttribute("aria-label"))))throw new Error("and in words to a screen reader");
  /* 3.37: no sentence under the sets; the box's own label says it. */
  eq(await page.$$eval(".bwnote",a=>a.length),0,"no note under the sets");
  await page.fill('#in_w','0');await page.fill('#in_r','9');await page.tap('[data-logset]');await pause(page,900);
  eq(await ev(page,"S.active.entries[S.active.entries.length-1].sets[0].w"),0,"logged as body weight alone");
},{prefs:{autorest:false}});
await test("Bodyweight lifts: done only at body weight, more reps is a record, and last time reads in reps",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js");
    st.S.sessions=[{id:"bw1",date:"2026-01-05",dayId:"x",entries:[{name:"Pullups",sets:[{w:0,r:10},{w:0,r:8}]}]}];st.saveDB();});
  eq(await F(page,`F.recommend({name:"Pullups",planned:{sets:3,lo:6,hi:12}}).last`),"10","last time: the best reps, not the 0 added");
  await startWorkout(page);
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.sd={addlive:true};(await import("/js/ui/actions.js")).addExercise("Pullups");});
  await pause(page,400);
  const last=await ev(page,"S.active.entries.length-1");
  await page.tap('[data-exlist]');await pause(page,400);await page.tap('#sheet [data-jumpl="'+last+'"]');await pause(page,400);
  await page.fill('#in_w','0');await page.fill('#in_r','12');await page.tap('[data-logset]');await pause(page,300);
  const msg=await page.$eval(".toast.rec",e=>(e.querySelector(".toast-star")?"star ":"")+e.innerText).catch(()=>"");
  if(msg.indexOf("star ")<0||msg.indexOf("BW \u00d7 12")<0)throw new Error("no record toast for 0 × 12 after 0 × 10: "+msg);
},{prefs:{autorest:false}});
await test("Exercises: a sideways swipe moves between them; a nudge or a vertical drag does not; arrows, list and segments agree",async(page,env)=>{
  await startWorkout(page);
  const cdp=await env.ctx.newCDPSession(page);
  const drag=async(x0,y0,x1,y1,steps=12)=>{
    await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:x0,y:y0}]});
    for(let i=1;i<=steps;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x0+(x1-x0)*i/steps,y:y0+(y1-y0)*i/steps}]});await page.waitForTimeout(16);}
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await page.waitForTimeout(650);};
  const idx=()=>ev(page,"V.logIdx");
  const Y=Math.round(await page.$eval(".fw-s",e=>{const r=e.getBoundingClientRect();return r.top+r.height/2;}));
  await drag(300,Y,80,Y+5);eq(await idx(),1,"swipe left: next");
  await drag(300,Y,250,Y+2);eq(await idx(),1,"a nudge springs back");
  await drag(200,Y,240,Y+300);eq(await idx(),1,"a vertical drag scrolls");
  await drag(80,Y,320,Y+5);eq(await idx(),0,"swipe right: previous");
  await drag(80,Y,320,Y+5);eq(await idx(),0,"the first exercise resists");
  await drag(10,Y,300,Y+5);eq(await idx(),0,"not from the screen edge");
  /* The arrows and segments are gone (workout-spec.md): the next exercise is named on the
     screen and one tap away; the list from the title reaches any of them. */
  await menu(page,'[data-nextex]');await pause(page,700);eq(await idx(),1,"the next exercise, from ⋯");
  await page.tap('[data-exlist]');await pause(page,400);await page.tap('#sheet [data-jumpl="0"]');await pause(page,400);eq(await idx(),0,"back by the list");
  await page.tap('[data-exlist]');await pause(page,400);
  eq(await page.$$eval("#sheet .exl-row",a=>a.length),await ev(page,"S.active.entries.length"),"the list has every exercise");
  await page.tap('#sheet [data-jumpl="2"]');await pause(page,400);eq([await idx(),await ev(page,"!!V.sheet")],[2,false],"list jump");
  await menu(page,'[data-nextex]');await pause(page,700);eq(await idx(),3,"next from there");
  /* Looking ahead does not end a rest. */
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  await drag(300,Y,80,Y+5);
  eq(await ev(page,"[V.logIdx,V.restEnd>Date.now()]"),[4,true],"the rest keeps running");
},{prefs:{autorest:true,anim:true}});
await test("Rest over (owner, 26 Dec: the time ran into its ring): counting up or long, the time stays clear inside the ring and centred, tall phone, short phone and superset",async page=>{
  await startWorkout(page);
  const see=async()=>page.evaluate(()=>{const c=document.querySelector("#app .fw-ring"),d=c.querySelector(".fw-t"),a=c.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(d);const b=r.getBoundingClientRect();
    /* its corners against the inside of the ring's line (5 of 100) */
    const cx=a.left+a.width/2,cy=a.top+a.height/2,R=a.width*.45,cap=b.height*.36,w=Math.max(cx-b.left,b.right-cx);
    return {in:Math.hypot(w,cap)<R-3,mid:Math.abs((b.left+b.right)/2-cx)<1.5};});
  for(const size of [[393,852],[375,667],[320,568]]){await page.setViewportSize({width:size[0],height:size[1]});await pause(page,200);
    for(const pair of [false,true])for(const o of [3,83,623,6123,-600]){
      await page.evaluate(async([o,pair])=>{const V=(await import("/js/ui/view.js")).V;V.restPaused=0;V.restDone=o>=0;V.restOver=o>=0?Date.now()-o*1000-300:0;V.restLen=600;V.restEnd=o>=0?0:Date.now()+602e3;
        (await import("/js/ui/render.js")).render();document.querySelector("#app .fw-hero").classList.toggle("pair",pair);},[o,pair]);
      await pause(page,60);const g=await see();
      eq(g,{in:true,mid:true},size[0]+"x"+size[1]+(pair?" superset":"")+", "+(o<0?"10:00 left":"+"+o+" s"));}}
});
await test("Workout swipe (owner, 26 Dec: not easy across the numbers): it starts anywhere on the exercise, the weight, the reps and their buttons included, changes no number and opens no keyboard; a tap on a number still types; a thumb's arc and a short flick count, a held nudge does not",async(page,env)=>{
  await startWorkout(page);
  const cdp=await env.ctx.newCDPSession(page);
  const drag=async(pts,ms=16,hold=0)=>{
    await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[pts[0]]});
    for(const q of pts.slice(1)){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[q]});await page.waitForTimeout(ms);}
    if(hold)await page.waitForTimeout(hold);
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await page.waitForTimeout(800);};
  const line=(x0,y0,dx,dy=4,n=10)=>Array.from({length:n+1},(_,i)=>({x:x0+dx*i/n,y:y0+dy*i/n}));
  const mid=sel=>page.$eval(sel,e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};});
  const at=()=>page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,S=(await import("/js/state.js")).S,f=document.activeElement;
    return [V.logIdx,!!V.sheet,!!(f&&f.matches("input")),S.active.entries.reduce((n,e)=>n+e.sets.length,0)];});
  const jump=n=>page.evaluate(async n=>{const W=await import("/js/ui/workout.js");W.jumpTo(n);},n);
  const spots={weight:"#in_w",reps:"#in_r","weight's unit":'label[for="in_w"]',"minus":'.fw-num:first-child .fw-stp>:first-child',"plus":'.fw-num:last-child .fw-stp>:last-child',name:".fw-n",drawing:".fw-pic",sets:".fw-set",log:".fw-dock .log"};
  for(const k in spots){
    let c=await mid(spots[k]);const l=c.x>200;
    const was=await page.evaluate(()=>[document.querySelector("#in_w").value,document.querySelector("#in_r").value]);
    /* the way there is room for: left from the right half, right from the left half */
    if(!l){await jump(1);await pause(page,300);c=await mid(spots[k]);}
    await drag(line(c.x,c.y,l?-130:130));
    eq(await at(),[l?1:0,false,false,0],k+": the swipe moves on, and only that");
    await jump(0);await pause(page,300);
    eq(await page.evaluate(()=>[document.querySelector("#in_w").value,document.querySelector("#in_r").value]),was,k+": the numbers as they were");}
  const r=await mid("#in_r");
  await drag([{x:r.x,y:r.y},{x:r.x-7,y:r.y-8},{x:r.x-22,y:r.y-18},{x:r.x-60,y:r.y-34},{x:r.x-110,y:r.y-44},{x:r.x-150,y:r.y-48}]);
  eq((await at())[0],1,"a thumb's arc");
  await drag(line(r.x-120,r.y,50,2,3),8);eq((await at())[0],0,"a short flick");
  await drag(line(r.x,r.y,-60,2),16,200);eq((await at())[0],0,"a nudge held still springs back");
  await drag(line(r.x,r.y,-30,-200));eq((await at())[0],0,"a drag up is not a swipe");
  await page.tap("#in_r");await pause(page,300);
  eq(await page.evaluate(()=>document.activeElement.id),"in_r","a tap on the reps types");
  await drag(line(r.x,r.y,-130));eq((await at())[0],0,"and while typing, a drag in it is the field's");
});
async function dockTest(page,slide){
  const st=()=>page.evaluate(()=>{const n=document.getElementById("nav"),d=n.querySelector(".dock");
    return {away:n.classList.contains("dhid")?"1":"0",gone:d.getBoundingClientRect().top>=innerHeight||getComputedStyle(d).opacity==="0",
      taps:getComputedStyle(d).pointerEvents!=="none",y:Math.round(scrollY),dt:parseInt(n.style.getPropertyValue("--dt"))||0};});
  const scroll=async(dy,n)=>{for(let i=0;i<n;i++){await page.evaluate(d=>window.scrollBy(0,d),dy);await page.waitForTimeout(16);}};
  const settle=()=>pause(page,650);
  await tapTab(page,"progress");await pause(page);
  await scroll(10,3);await settle();
  eq((await st()).away,"0","a little scroll near the top leaves it");
  await scroll(15,10);await settle();
  let s=await st();eq([s.away,s.gone,s.taps],["1",true,false],"scrolling down takes it away");
  /* A thumb adjusting is not asking for the dock. */
  await scroll(-10,3);await settle();eq((await st()).away,"1","a small turn back leaves it away");
  await scroll(-15,4);await settle();
  s=await st();eq([s.away,s.gone,s.taps],["0",false,true],"scrolling up brings it back");
  await scroll(15,10);await settle();eq((await st()).away,"1","down again");
  /* Safari resizes the viewport as its toolbar collapses on the way down. */
  await page.setViewportSize({width:390,height:900});await pause(page,300);
  eq((await st()).away,"1","a viewport resize mid-scroll leaves it away");
  await page.setViewportSize({width:390,height:844});await pause(page,300);
  /* A sheet pins the page and puts it back; neither jump is the user scrolling. */
  const y=(await st()).y;
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("backup");});await pause(page,400);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await settle();
  s=await st();eq([s.away,s.y],["1",y],"a sheet opening and closing leaves it as it was");
  /* The bottom of the page is not a request for the dock; scrolling up is. */
  /* To the real bottom, however long the page has grown (3.64 made Progress longer). */
  for(let k=0;k<8&&await page.evaluate(()=>scrollY<document.documentElement.scrollHeight-innerHeight-1);k++)await scroll(40,40);
  await settle();
  s=await st();eq([s.away,s.y>=await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight-1)],["1",true],"at the bottom it stays away");
  /* The page getting shorter under the reader carries the position up with it. */
  await page.evaluate(()=>{const d=document.createElement("div");d.id="tallpad";d.style.height="700px";document.getElementById("app").appendChild(d);});
  await scroll(40,25);await settle();
  await page.evaluate(()=>document.getElementById("tallpad").remove());await settle();
  eq((await st()).away,"1","a page that shrinks at the bottom leaves it away");
  await scroll(-15,4);await settle();eq((await st()).away,"0","scrolling up from the bottom brings it back");
  await scroll(15,10);await settle();
  await page.evaluate(()=>window.scrollTo(0,0));await settle();
  eq((await st()).away,"0","at the top it is back");
  if(slide){
    /* It moves by a transition of transform alone, which the compositor runs. */
    eq(await page.evaluate(()=>getComputedStyle(document.querySelector("#nav .dock")).transitionProperty),"transform","what moves");
    /* The move keeps the scroll's pace: slower for a slow scroll, quicker for a flick. */
    await scroll(3,45);await settle();
    s=await st();eq(s.away,"1","a slow scroll takes it away too");
    const slow=s.dt;
    await scroll(-60,3);await settle();
    s=await st();eq(s.away,"0","a flick up brings it back");
    const quick=s.dt;
    if(!(slow>quick&&slow<=520&&quick>=300))throw new Error("pace: slow "+slow+"ms, quick "+quick+"ms");
  }
}
await test("Press: a finger starting a scroll never flashes what it lands on; a held press and a quick tap still show",async(page,env)=>{
  /* Training's Log cardio tile (3.38: the library's tiles are gone). The quick tap opens its sheet. */
  await tapTab(page,"train");await pause(page,500);
  const cdp=await env.ctx.newCDPSession(page);
  const touch=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y}]});
  /* The tile sits on a page that scrolls: aim at it afresh before each gesture. */
  let x=0,y=0;
  const aim=async()=>{await page.evaluate(()=>document.querySelector(".ttile").scrollIntoView({block:"center"}));await page.waitForTimeout(120);
    const b=await (await page.$(".ttile")).boundingBox();x=b.x+b.width/2;y=b.y+b.height/2;};
  await aim();
  const lit=()=>page.evaluate(()=>document.querySelector(".ttile").classList.contains("tapd"));
  /* A scroll: the finger lands and moves at once. */
  await page.evaluate(()=>{window.__clk=0;document.addEventListener("click",()=>window.__clk++,true);});
  await touch("touchStart",x,y);await page.waitForTimeout(30);
  eq(await lit(),false,"not on landing");
  for(let i=1;i<=6;i++){await touch("touchMove",x,y-i*8);await page.waitForTimeout(16);}
  await page.waitForTimeout(150);eq(await lit(),false,"never, once it moved");
  await touch("touchEnd");await page.waitForTimeout(200);
  eq(await page.evaluate(()=>window.__clk),0,"the scroll was not a tap");
  /* A held press shows once the finger has rested. */
  await aim();await touch("touchStart",x,y);await page.waitForTimeout(150);
  eq(await lit(),true,"a resting finger presses");
  eq(await page.evaluate(()=>getComputedStyle(document.querySelector(".ttile")).transform!=="none"),true,"the press look applies");
  await touch("touchMove",x,y-30);await page.waitForTimeout(30);
  eq(await lit(),false,"and lets go when it turns into a scroll");
  await touch("touchEnd");await page.waitForTimeout(200);
  eq(await page.evaluate(()=>window.__clk),0,"no tap came of it");
  /* A quick tap answers as it lifts, then the tap goes through. */
  await page.evaluate(()=>{window.__lit=0;new MutationObserver(m=>{if(m.some(r=>r.target.classList.contains("tapd")))window.__lit++;})
    .observe(document.getElementById("app"),{attributes:true,attributeFilter:["class"],subtree:true});});
  await aim();await touch("touchStart",x,y);await page.waitForTimeout(20);await touch("touchEnd");
  await page.waitForTimeout(500);
  eq([await page.evaluate(()=>window.__lit>0),await page.evaluate(()=>window.__clk),await page.evaluate(()=>document.querySelectorAll(".tapd").length)],[true,1,0],"a quick tap flashes once and goes through");
  /* With a mouse it is plain :active again. */
  eq(await page.evaluate(()=>document.documentElement.classList.contains("tch")),true);
},{prefs:{anim:true}});
await test("Scrolling never waits on script: no page-wide touch or wheel listener can block it",async(page,env)=>{
  await startWorkout(page);
  const cdp=await env.ctx.newCDPSession(page);
  const urls={};cdp.on("Debugger.scriptParsed",e=>{urls[e.scriptId]=e.url||"(inline)";});
  await cdp.send("Debugger.enable");
  const bad=[];
  for(const expr of ["document","window","document.body","document.getElementById('app')"]){
    const {result}=await cdp.send("Runtime.evaluate",{expression:expr});
    const {listeners}=await cdp.send("DOMDebugger.getEventListeners",{objectId:result.objectId});
    /* The app's own listeners only: the test driver injects scripts with no address. */
    listeners.filter(l=>/^(touchstart|touchmove|wheel|mousewheel)$/.test(l.type)&&!l.passive&&/^http/.test(urls[l.scriptId]||""))
      .forEach(l=>bad.push(expr+" "+l.type+" @"+urls[l.scriptId]+":"+l.lineNumber));}
  eq(bad,[],"blocking listeners");
  /* The exercise pane is the one place that may hold a scroll, for a sideways drag. */
  const {result}=await cdp.send("Runtime.evaluate",{expression:"document.querySelector('[data-exswipe]')"});
  const {listeners}=await cdp.send("DOMDebugger.getEventListeners",{objectId:result.objectId});
  eq(listeners.filter(l=>l.type==="touchmove"&&!l.passive).length,1,"the pane's own");
});
for(const online of [false,true])await test("Exercise photos: a re-render keeps each one as it was — "+(online?"loaded photos get no shimmer back":"offline, the glyphs do not blink and nothing is fetched again"),async(page,env)=>{
  const png=fs.readFileSync(new URL("../icon-180.png",import.meta.url));
  await env.ctx.route(/cdn\.jsdelivr\.net/,r=>online?r.fulfill({status:200,contentType:"image/png",body:png}):r.abort());
  let fetches=0;page.on("request",r=>{if(/jsdelivr/.test(r.url()))fetches++;});
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="train";V.train="library";(await import("/js/ui/render.js")).render();});
  await pause(page,2000);
  const st=()=>page.evaluate(()=>[...document.querySelectorAll(".thumbwrap")].slice(0,10).map(w=>w.className).join());
  const before=await st(),f0=fetches;
  if(!/failed|thumbwrap(,|$)/.test(before))throw new Error("photos did not settle: "+before);
  await page.evaluate(async()=>{(await import("/js/ui/render.js")).render();});
  eq(await st(),before,"right after a render");
  await pause(page,600);
  eq([await st(),fetches],[before,f0],"and after");
});
await test("Exercise library: draws 40 rows and more as the end comes into view; a filter starts it over",async page=>{
  await tapTab(page,"train");await pause(page);
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="train";V.train="library";(await import("/js/ui/render.js")).render();});
  await pause(page,400);
  const rows=()=>page.evaluate(()=>document.querySelectorAll(".libtrow").length);
  eq(await rows(),40,"first draw");
  await page.evaluate(()=>{document.querySelector(".libtrow")._mark=1;});
  for(let i=0;i<6;i++){await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await pause(page,250);}
  const grown=await rows();
  if(!(grown>=80))throw new Error("expected the list to grow on scroll, got "+grown);
  eq(await page.evaluate(()=>{const r=document.querySelectorAll(".libtrow");return new Set([...r].map(e=>e.dataset.k)).size===r.length;}),true,"no row twice");
  /* The rows already drawn were kept, not redrawn. */
  eq(await page.evaluate(()=>document.querySelector(".libtrow")._mark),1,"first row kept");
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.tap('[data-exm="Chest"]');await pause(page,400);
  eq(await rows(),40,"a filter starts the list over");
  /* The marker works as a button too, should it ever be tapped before it is seen. */
  const before=await rows();
  await page.evaluate(()=>document.querySelector("[data-more]").click());await pause(page,300);
  if(!((await rows())>before))throw new Error("Show more did nothing");
});
await test("Back never walks out of the app, even when a screen opens while a tab tap is still unwinding",async page=>{
  const ix=()=>page.evaluate(()=>navigation.currentEntry.index);
  const base=await ix();
  const run=f=>page.evaluate(async f=>{const N=await import("/js/ui/nav.js");const V=(await import("/js/ui/view.js")).V;const R=await import("/js/ui/render.js");eval(f);},f);
  await run("N.pushNav();V.tab='train';V.train='library';R.render();N.pushNav();V.train='favs';R.render();");
  await pause(page,200);
  eq(await ix(),base+2,"two screens deep");
  /* A tab tap, and a screen opened before its unwind has landed. */
  await run("N.resetNav();V.tab='progress';V.train='days';R.render();N.pushNav();V.phist=true;R.render();");
  await pause(page,900);
  eq(await ix(),base+1,"one screen deep, written after the unwind");
  await page.evaluate(()=>history.back());await pause(page,400);
  eq([await ix(),await ev(page,"!!V.phist")],[base,false],"back returns to Progress");
  /* At the root, back is held off and the spare entry stays, however often it is tried. */
  for(let i=0;i<3;i++){await page.evaluate(()=>history.back());await pause(page,400);}
  eq([await ix(),await ev(page,"V.tab")],[base,"progress"],"still in the app");
});
await test("Training import: a coach's PDF becomes a draft — days, week, cues, start weights, a block — edited, then a program",async page=>{
  await coach(page,"train","program");
  await page.tap('[data-sheet=planmore]');await pause(page,400);
  await page.tap('.plan-options [data-timport]');await pause(page,500);
  eq(await ev(page,"V.sheet"),"timport","a sheet from the icon by the name");
  await page.setInputFiles("#ti_file",new URL("./fixtures/split-sample.pdf",import.meta.url).pathname);
  await page.waitForSelector(".tisum",{timeout:20000});await pause(page,300);
  eq(await ev(page,"[V.sheet,V.train,document.querySelector('#app .dhead-t').textContent]"),[null,"import","Check the program"],"read: the sheet goes, the draft is a page");
  const tp=await ev(page,"V.tp");
  eq([tp.name,tp.meta.phase,tp.meta.weeks],["Upper / Lower","Muscle gain",8],"cover");
  eq(tp.days.map(d=>[d.name,d.wd]),[["Day A — Upper",[1]],["Day B — Lower",[4]]],"days and weekdays");
  eq(tp.acts.map(a=>[a.name,a.wd]),[["Walking",[2]],["Running",[6]]],"the week's activities");
  const A=tp.days[0].ex,B=tp.days[1].ex;
  eq([A[0].name,A[0].sets,A[0].lo,A[0].hi,A[0].rest,A[0].w0,A[0].note],["Barbell Incline Bench Press - Medium Grip",3,6,8,120,50,"Two warm-up sets first"],"a row and its cue");
  eq([A[3].name,A[3].amrap,A[3].altName],["Chin-Up",true,"Standing Biceps Cable Curl"],"max reps, and the other choice");
  eq([A[4].timed,A[4].side,A[4].lo,A[4].hi],[true,true,30,45],"a timed hold, each side");
  eq([A[5].conf,A[6].name,A[6].raw],["close","","Tib Raise"],"a close match is marked; an unknown name is kept as written");
  eq(B.slice(0,3).map(e=>[e.name,e.wk||null]),[["Knee-to-Wall Ankle Mobilisation",[1,8]],["Single-Leg Balance",[5,8]],["Couch Stretch",null]],"the block, in its place, with its weeks");
  eq(B[0].note.indexOf("First, while you are fresh")===0,true,"the block row's cue goes to its first exercise");
  eq(tp.notes.map(n=>n.h),["THE THREE RULES","BEFORE YOU START"],"the coach's notes");
  /* Edited before it is saved: an exercise, a weekday, an activity. */
  await page.evaluate(()=>document.querySelector('[data-tiex="0|1"]').click());await pause(page,300);
  await page.fill("#tie_sets","4");await page.fill("#tie_note","Pause at the top");
  await page.evaluate(()=>document.querySelector("[data-tiexsave]").click());await pause(page,300);
  eq(await ev(page,"[V.tp.days[0].ex[1].sets,V.tp.days[0].ex[1].note]"),[4,"Pause at the top"],"edited");
  await page.selectOption("#ti_wd_5","d:1");await pause(page,200);
  eq(await ev(page,"V.tp.days[1].wd"),[4,5],"a weekday moved to a day");
  await page.evaluate(()=>document.querySelector('[data-tirmact="1"]').click());await pause(page,200);
  eq(await ev(page,"V.tp.acts.map(a=>a.name)"),["Walking"],"an activity dropped");
  const before=await ev(page,"S.activeProgram");
  await page.evaluate(()=>document.querySelector("[data-tiuse]").click());await pause(page,500);
  const p=await ev(page,"(()=>{const p=S.programs.filter(x=>x.id===S.activeProgram)[0];return {name:p.name,sched:p.schedule,days:p.days.map(d=>[d.name,d.wd,d.ex.length]),notes:p.notes.length,start:!!p.start}})()");
  eq(p,{name:"Upper / Lower",sched:"week",days:[["Day A — Upper",[1],7],["Day B — Lower",[4,5],6],["Walking",[2],1]],notes:2,start:true},"the program");
  eq(await ev(page,"S.myEx.map(m=>[m.n,m.m])"),[["Tib Raise","Calves"]],"the unknown name joins as your own");
  eq(await ev(page,"[V.tab,V.train,V.tplan]"),["train","plan","program"],"lands on My program");
  /* In a workout: week 1 leaves out what belongs to weeks 5–8; the plan's start
     weight and cue are there; the other choice is one tap. */
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,p=S.programs.filter(x=>x.id===S.activeProgram)[0];(await import("/js/ui/actions.js")).startDay(p.days[1].id);});await pause(page,400);
  eq(await ev(page,"S.active.entries.map(e=>e.name).indexOf('Single-Leg Balance')"),-1,"not before week 5");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).ACT.discard();});await pause(page,200);
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,p=S.programs.filter(x=>x.id===S.activeProgram)[0];(await import("/js/ui/actions.js")).startDay(p.days[0].id);});await pause(page,400);
  eq(await ev(page,"[V.draft.w,S.active.entries[0].planned.note]"),[50,"Two warm-up sets first"],"start weight and cue");
  await page.tap('#app [data-sheet="fwnotes"]');await pause(page,450);
  eq(await page.$eval("#sheet .sc-cue",e=>e.textContent),"Two warm-up sets first");
  await page.evaluate(async()=>{(await import("/js/ui/workout.js")).jumpTo(3);});await pause(page,300);
  await page.evaluate(()=>document.querySelector("[data-swapalt]").click());await pause(page,300);
  eq(await ev(page,"[S.active.entries[3].name,S.active.entries[3].alt,S.active.entries[3].planned.amrap]"),["Standing Biceps Cable Curl","Chin-Up",true],"swapped for the other choice");
  eq(before!==await ev(page,"S.activeProgram"),true);
});
/* ---- warm-up and cool-down --------------------------------------------------------- */
await test("Warm-up engine: drills follow what the day trains, ramp sets lead to the working weight, a walk needs none",async page=>{
  const r=await page.evaluate(async()=>{
    const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    const W=await import("/js/engine/warmup.js");
    const day=n=>n.map(x=>({name:x,planned:{sets:3}}));
    const push=W.warmupFor(day(["Barbell Bench Press - Medium Grip","Seated Dumbbell Press","Triceps Pushdown"]),{work:e=>/Bench/.test(e.name)?80:0});
    const legs=W.warmupFor(day(["Barbell Squat","Romanian Deadlift","Standing Calf Raises"]),{work:()=>0});
    const LOW=/Leg Swings|Knee Hug|Quad Pull|Lateral Lunge|Bodyweight Squat|Ankle|Spiderman|Glute|Pogo/;
    const cool=W.cooldownFor(day(["Barbell Squat","Romanian Deadlift"]));
    return [push.drills.some(d=>LOW.test(d.name)),push.drills.length>=4,push.ramp.name,push.ramp.sets.map(s=>s.w+"x"+s.r).join(","),
      legs.drills.filter(d=>LOW.test(d.name)).length>=3,legs.ramp.sets.length,
      W.warmupFor(day(["Walking"])),cool.stretches.map(s=>s.name).includes("Hamstring Stretch"),
      cool.stretches.some(s=>/Chest|Triceps|Shoulder/.test(s.name)),
      W.warmupFor(day(["Football"])).drills.some(d=>d.name==="High Knees")];});
  eq(r,[false,true,"Barbell Bench Press - Medium Grip","20x10,40x5,60x3",true,0,null,true,false,true]);
});
await test("Warm-up engine: each day warms up for its own lifts: a press, a pull and a leg day differ, and the stretches follow the movement",async page=>{
  const r=await page.evaluate(async()=>{
    const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    const W=await import("/js/engine/warmup.js");
    const day=n=>n.map(x=>({name:x,planned:{sets:3}}));
    const names=w=>w.drills.map(d=>d.name);
    const push=names(W.warmupFor(day(["Barbell Bench Press - Medium Grip","Incline Dumbbell Press","Triceps Pushdown"])));
    const pull=names(W.warmupFor(day(["Wide-Grip Lat Pulldown","Seated Cable Rows","Barbell Curl"])));
    const legs=names(W.warmupFor(day(["Barbell Squat","Leg Press","Standing Calf Raises"])));
    const st=n=>W.cooldownFor(day(n)).stretches.map(s=>s.name);
    return [push.includes("Scapular Push-Up"),pull.includes("Scapular Pull-Up"),legs.includes("Bodyweight Squat"),
      push.filter(n=>pull.includes(n)).length<=1,
      st(["Seated Cable Rows"])[0],st(["Wide-Grip Lat Pulldown"])[0],st(["Barbell Curl"]).includes("Doorway Chest Stretch"),
      W.warmupFor(day(["Lying Leg Curls","Barbell Squat"])).drills.some(d=>/Elbow|Wrist/.test(d.name))];});
  eq(r,[true,true,true,true,"Middle Back Stretch","Overhead Lat Stretch",false,false]);
});
await test("Warm-up: shown before the first exercise; ticks and a hold timer; Start goes to the work; ⋯ brings it back",async page=>{
  await startWorkout(page);
  if(!(await page.$('.wu'))||(await page.$('#app .fw-hero')))throw new Error("the warm-up is not the first screen");
  await page.tap('.fw-body');await pause(page,450);
  eq(await page.$$eval('#sheet .wu-rs',a=>a[0].textContent),"20 kg × 10","ramp starts with the bar");
  await page.tap('#sheet .x');await pause(page,500);
  await page.tap('.wu [data-wutick]:not([data-wutick="wp"])');await pause(page);
  eq(await page.$eval('.wu [data-wutick]:not([data-wutick="wp"])',b=>b.getAttribute("aria-pressed")),"true","ticked");
  /* The pulse raiser's timer, shortened so the test does not wait four minutes. */
  await page.$eval('[data-hold="wp"]',b=>b.setAttribute("data-secs","1"));
  await page.tap('[data-hold="wp"]');await pause(page,300);
  eq(await page.$eval('[data-hold="wp"]',b=>b.classList.contains("timing")),true,"counting");
  await pause(page,1200);
  eq(await ev(page,"[S.active.wuDone.wp,document.querySelector('.fw-pulse').classList.contains('did')]"),[1,true],"ticked when it ends");
  await page.tap('[data-wugo]');await pause(page);
  eq(await ev(page,"[S.active.warm,!!document.querySelector('.fw-hero'),!!document.querySelector('.wu')]"),[1,true,false],"started");
  await page.tap('[data-sessmore]');await pause(page);await page.tap('#sheet [data-wuopen]');await pause(page);
  if(!(await page.$('.wu')))throw new Error("the menu did not bring the warm-up back");
  await page.tap('[data-wuskip]');await pause(page);
  eq(await ev(page,"[S.active.warm,!!document.querySelector('.fw-hero')]"),[0,true],"back to the work");
},{prefs:{nowarm:false}});
await test("Squat check: what was ticked opens every warm-up with roll, stretch and wake-up work for it, in the book's order; nothing on the floor with high blood pressure",async page=>{
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.profile.faults=["ohsa_knees_in","ohsa_low_back_arch"];(await import("/js/state.js")).saveDB();});
  await startWorkout(page);
  const names=()=>page.$$eval('.fw-mv[data-k^="wf"] .fw-mt span',a=>a.map(e=>e.textContent));
  const rows=await names();
  if(!rows.length)throw new Error("no corrective work");
  const kinds=await ev(page,'(async()=>(await import("/js/ui/views/warmup.js")).warmOf(S.active).fix.map(d=>({roll:"Roll",stretch:"Stretch",wake:"Wake up"})[d.kind]))()');
  eq([kinds[0],kinds[kinds.length-1],kinds.indexOf("Stretch")>kinds.lastIndexOf("Roll")],["Roll","Wake up",true],"roll, then stretch, then wake up: "+JSON.stringify(rows));
  const [step,drills]=await page.$$eval('.fw-mv',a=>[a.findIndex(x=>/^wf/.test(x.dataset.k)),a.findIndex(x=>/^wd/.test(x.dataset.k))]);
  await page.tap('.fw-body');await pause(page,450);
  if(!/Your squat check showed/.test(await page.$eval('#sheet',e=>e.textContent)))throw new Error("no word of why");
  await page.tap('#sheet .x');await pause(page,450);
  eq(step>=0&&(step<drills||drills<0),true,"before the moving drills");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.profile.conds=["hypertension"];st.saveDB();(await import("/js/ui/render.js")).render();});await pause(page,300);
  const fl=await names();
  eq(fl.some(n=>/SMR|Rolling|Bridge|Dead Bug|Child/i.test(n)),false,"nothing lying down: "+JSON.stringify(fl));
},{prefs:{nowarm:false}});
await test("Warm-up, quicker: a tap on the name ticks it and nothing moves; how to do each is behind the figures and its count; the lighter sets are the lift's first circles, filled in",async page=>{
  await startWorkout(page);
  const first=await page.$$eval('.fw-mt',a=>a[0].dataset.wutick),y=()=>page.$$eval('.fw-mv',a=>a.map(e=>Math.round(e.getBoundingClientRect().top)));
  const y0=await y();await page.tap('.fw-mt[data-wutick="'+first+'"] span');await pause(page);
  eq([await ev(page,"!!S.active.wuDone["+JSON.stringify(first)+"]"),await y()],[true,y0],"tapping the name ticks it, in place");
  if(!(await page.$('.fw-md[data-exdetail]')))throw new Error("no way to how it is done");
  eq(await page.$eval('.fw-skip',b=>[b.textContent,b.getAttribute("aria-label")]),["Skip","Skip warm-up"],"says what it skips");
  await page.tap('.fw-body');await pause(page,450);
  const ramp=await page.$$eval('#sheet .wu-rs:not(.work) b',a=>a.length);
  eq(await page.$$eval('#sheet [data-exdetail]',a=>a.length),y0.length,"every move, how to do it");
  await page.tap('#sheet .x');await pause(page,500);
  await page.tap('[data-wugo]');await pause(page,500);
  const e=await ev(page,"[S.active.entries[0].wuq,S.active.entries[0].wuRamp.length,V.draft.w,V.draft.r]");
  eq([e[0],e[1]],[ramp,ramp],"one warm-up circle for each lighter set");
  eq(await page.$$eval('.fw-set',a=>a.map(x=>x.textContent).join("")),"W".repeat(ramp)+"123","before the working sets");
  eq(e[2],await ev(page,"S.active.entries[0].wuRamp[0].w"),"the first filled in with its weight");
  await page.tap('[data-logset]');await pause(page,900);
  eq(await ev(page,"[S.active.entries[0].sets[0].wu,V.draft.w===S.active.entries[0].wuRamp[1].w]"),[true,true],"logged as a warm-up; the next one comes next");
},{prefs:{nowarm:false}});
await test("The workout, simpler: ⋯ holds only what is nowhere else; finishing early is the close button's; a barbell starts at the bar, steps by 2.5, never logs 0, and shows its plates",async page=>{
  await page.evaluate(async()=>{const sp=(await import("/js/state.js")).split(),X=await import("/js/data/exercises.js");
    sp.days.forEach(d=>{if(d.ex[0]){d.ex[0].name="Barbell Curl";d.ex[0].exId=X.exIdOf("Barbell Curl");}});});
  await startWorkout(page);
  eq(await ev(page,"V.draft.w"),20,"a first time on a barbell starts at the bar");
  await page.tap('[data-sstep="w"][data-d="-1"]');await pause(page,200);
  eq(await ev(page,"V.draft.w"),20,"and never steps below it");
  await page.tap('[data-sstep="w"][data-d="1"]');await pause(page,200);
  eq(await ev(page,"V.draft.w"),22.5,"one pair of the smallest plates");
  eq(await page.$eval('#scPl',b=>[b.getAttribute("aria-label"),[...b.querySelectorAll(".r i")].map(i=>i.textContent).join()]),["Plates: Bar + 1.25 a side","1.25"],"the plates, under the weight");
  await page.fill('#in_w','60');await pause(page,200);
  eq(await page.$eval('#scPl',b=>[b.getAttribute("aria-label"),[...b.querySelectorAll(".r i")].map(i=>i.textContent).join()]),["Plates: Bar + 20 a side","20"],"they follow what is typed");
  await page.fill('#in_w','0');await page.tap('[data-logset]');await pause(page,400);
  eq(await ev(page,"S.active.entries[0].sets.length"),0,"0 on a barbell is not logged");
  await page.tap('[data-sessmore]');await pause(page);
  const items=await page.$$eval('#sheet .list .item',a=>a.map(b=>Object.keys(b.dataset)[0]));
  /* WP-3: the coach moved from the header into ⋯. */
  eq(items,["wkview","swap","nextex","sheet","coachopen","note","wuopen","hurt","rmlive"],"what the page gave up on 25 Dec first: replace, skip, the list (Finish is the button above); then the timer (its own sheet, 19 Dec), the coach, note, the warm-up again, something hurts, remove: nothing that has its own button (discarding is Finish's, 20 Dec)");
  if(await page.$('#sheet [data-finish],#sheet [data-discard],#sheet [data-exdetail],#sheet [data-plates],.sess [data-coachopen]'))throw new Error("a duplicate in ⋯");
  if(await page.$('.sess .quiet'))throw new Error("the quiet links are still under the workout");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page);
  await page.fill('#in_w','40');await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  await finishEarly(page);
  eq(await ev(page,"[V.sheet,V.sd&&V.sd.act]"),["confirm","finishnow"],"the close button's Finish asks about the sets left");
  await page.tap('#sheet [data-confirmok]');await pause(page,600);
  eq(await ev(page,"[!!S.active,S.sessions[0].entries[0].sets[0].w]"),[false,40],"finished and saved");
},{prefs:{autorest:false}});
await test("Cool-down: stretches for what was trained on Workout complete, timed, with the how-to one tap away; both switch off",async page=>{
  await startWorkout(page);
  await page.tap('[data-wuskip]');await pause(page);
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,500);
  await finishEarly(page);
  await page.tap('[data-confirmok]');await pause(page,600);
  const names=await page.$$eval('.cd .wu-n',a=>a.map(e=>e.textContent));
  if(!names.includes("Doorway Chest Stretch")||names.some(n=>/Quad|Hamstring|Calf|Pigeon/.test(n)))
    throw new Error("a bench set should end on upper-body stretches, got "+names.join(", "));
  await page.$eval('.cd [data-hold]',b=>b.setAttribute("data-secs","1"));
  await page.tap('.cd [data-hold]');await pause(page,1500);
  eq(await page.$eval('.cd .wu-row',r=>r.classList.contains("did")),true,"ticked when the hold ends");
  await page.tap('.cd .wu-info');await pause(page,500);
  eq(await ev(page,"V.sheet"),"exdetail");
  await page.tap('[data-exback]');await pause(page,400);
  /* The finish is a page (WP-4), not a sheet: the sheet closes and the summary is under it. */
  eq(await ev(page,"[V.sheet,!!document.querySelector('.cd .wu-row.did'),V.train]"),[null,true,"finish"],"back to the summary, tick kept");
  await page.tap('.wfin-done');await pause(page);
  /* Both are on by default and switched off in Training settings. */
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("set_training");});await pause(page);
  await page.tap('[data-toggle="nowarm"]');await pause(page);await page.tap('[data-toggle="nocool"]');await pause(page);
  eq(await ev(page,"[S.prefs.nowarm,S.prefs.nocool]"),[true,true]);
  await page.tap('#sheet button[data-close]');await pause(page);
  /* Today is trained already, so the second workout is started directly. */
  await page.evaluate(async()=>{const St=await import("/js/state.js");(await import("/js/ui/actions.js")).startDay(St.split().days[0].id);});
  await pause(page,400);
  eq(await ev(page,"[!!S.active,!!document.querySelector('.wu')]"),[true,false],"no warm-up when off");
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,500);
  await finishEarly(page);
  await page.tap('[data-confirmok]');await pause(page,600);
  eq(await ev(page,"[V.train,!!document.querySelector('.cd')]"),["finish",false],"no cool-down when off");
},{prefs:{nowarm:false,autorest:false}});
/* 3.76 (owner, 22 Dec: "Bunyan originally has an Arabic heritage, so this should be the edge"). */
await test("Arabic (3.76): exercises as an Arab gym says them, all in Arabic; the standard name still finds them; a number and its noun agree",async page=>{
  const r=await page.evaluate(async()=>{const st=await import("/js/state.js"),X=await import("/js/i18n/exnames.js"),E=await import("/js/data/exercises.js"),B=await import("/js/i18n/bidi.js");
    st.S.prefs.lang="ar";await (await import("/js/i18n/dict.js")).loadArabic();
    const all=Object.keys(E.EXDB).map(n=>X.exName(n));
    return {names:["Barbell Squat","Romanian Deadlift","Barbell Bench Press - Medium Grip","Side Lateral Raise","One-Arm Dumbbell Row","Wide-Grip Lat Pulldown","Leg Press","Hyperextensions (Back Extensions)","Pullups"].map(X.exName),
      latin:all.filter(n=>/[A-Za-z]{2,}/.test(n.replace(/HIIT/,""))),loose:all.filter(n=>/ بـ( |$)/.test(n)),said:/قرفصاء/.test(X.exSaid("Barbell Squat")),
      counts:["1 تمارين","2 أيام","7 أيام","12 أيام","30 تمارين","100 عدّات","0 أيام","3 × 12 عدّات"].map(B.countForms)};});
  eq(r.names,["سكوات بالبار","ديدليفت روماني","بنش برس بالبار","رفرفة جانبي","منشار بالدمبل","سحب عالي قبضة واسعة","ليج برس","قطنية","عقلة"]);
  eq([r.latin,r.loose,r.said],[[],[],true],"every name in Arabic, none half put together");
  eq(r.counts,["تمرين واحد","يومين","7 أيام","12 يومًا","30 تمرينًا","100 عدّة","0 يوم","3 × 12 عدّة"]);
});
await test("Arabic: the muscle Back reads ظهر, not the back button's رجوع",async page=>{
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="train";V.train="library";V.exm="Back";(await import("/js/ui/render.js")).render();});
  await pause(page,500);
  const s=await page.$eval('.libtrow .trow-s',e=>e.textContent);
  if(s.indexOf("ظهر")<0||s.indexOf("رجوع")>=0)throw new Error("library row reads "+s);
},{prefs:{lang:"ar"}});
/* ---- goals, the assessment and the generated plans ------------------------------- */
await test("Goals: one list drives the targets — deficit, surplus and protein follow the goal",async page=>{
  const r=await page.evaluate(async()=>{
    const S=(await import("/js/state.js")).S,F=await import("/js/engine/formulas.js");
    Object.assign(S.profile,{age:30,height:180,weight:84,sex:"m",activity:1.4});
    const out={};
    for(const g of ["lose","recomp","gain","strength","endurance","mobility","maintain"]){
      S.profile.goal=g;const m=F.macroTargets(),td=F.tdee();
      out[g]=[m.kcal-td,Math.round((m.kcal-td)/td*100),Math.round(m.p/84*10)/10,Math.abs(m.p*4+m.c*4+m.f*9-m.kcal)<=30];}
    return out;});
  /* The textbook's fixed 500 under and 350 over (to the nearest 10 kcal); recomposition,
     which it does not cover, a share of maintenance. */
  eq(Math.abs(r.lose[0]+500)<=10,true,"lose: 500 under");eq(Math.abs(r.gain[0]-350)<=10,true,"gain: 350 over");
  eq(r.recomp[1]<0&&r.recomp[1]>-15,true,"recomp");eq(r.maintain[1],0,"maintain");
  eq([r.lose[2],r.recomp[2],r.gain[2],r.endurance[2]],[2.4,2.4,1.8,1.6],"protein g/kg");
  eq(Object.values(r).every(x=>x[3]),true,"macros add up to the energy");
},{db:Object.assign(seed(),{body:[]})});
/* ---- no weight is never a default weight (owner, 20 Oct: the 86 kg fallback) ---------- */
function noWeight(){const d=seed();d.profile.weight=null;d.body=[];return d;}
await test("No weight: nothing is worked out, Targets asks for one, and the weigh-in saves only what is typed",async page=>{
  eq(await page.evaluate(async()=>{const F=await import("/js/engine/formulas.js");return [F.bmr(),F.tdee(),F.targetKcal(),F.macroTargets(),F.energyMissing()];}),
    [null,null,null,null,"no_weight"],"no BMR, maintenance, target or macros, and it says why");
  await coach(page,"food","targets");
  if(await page.$('[data-usesug]'))throw new Error("a suggestion offered with no weight");
  await page.tap('.tgneed [data-sheet="weigh"]');await pause(page);
  eq(await page.$eval('#in_bw',e=>e.value),"","the weigh-in starts empty, not at someone else's weight");
  await page.tap('[data-stp="bw"][data-d="0.1"]');await pause(page,200);
  eq(await ev(page,"V.draft.bw==null"),true,"+ has nothing to step from");
  await page.tap('[data-saveweight]');await pause(page);
  eq(await ev(page,"[S.body.length,V.sheet]"),[0,"weigh"],"nothing typed: nothing saved, the sheet stays");
  await page.fill('#in_bw','72');await page.tap('[data-saveweight]');await pause(page);
  eq(await ev(page,"S.body.map(b=>b.weight)"),[72],"what was typed is saved");
  if(!(await page.$('[data-usesug]'))&&!(await page.$('.tgsug')))throw new Error("no suggestion once there is a weight");
},{db:noWeight()});
await test("No weight: the You sheet shows none and saves none",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("set_you");});await pause(page);
  eq(await page.$eval('#p_weight',e=>e.value),"","the weight field is empty");
  await page.fill('#p_age','40');await page.tap('[data-saveyou]');await pause(page);
  eq(await ev(page,"[S.profile.age,S.profile.weight>0]"),[40,false],"age saved, no weight invented");
},{db:noWeight()});
await test("Coach, warm-up: asked whether it is made for each session, it says so and shows the next one; \"split\" is the program, not Split Squats",async page=>{
  const r=await page.evaluate(async()=>{const C=await import("/js/ui/views/chat.js");const st=await import("/js/state.js");const S=st.S;
    const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    st.split().days.filter(d=>d.ex.length)[0].ex.push({id:"ssq",name:"Split Squats",sets:3,lo:10,hi:15});
    const a=C.ask("Can the warm up be customized based on the type of exercise I am going to do after?");
    const b=C.ask("Yes, I would like to customize my warm up for each session in split based on the exercise session");
    const c=C.ask("what is in my split");
    const drills=(a.b||[]).filter(x=>x.l).map(x=>x.l.length)[0]||0;
    return [a.id,b.id,drills>=4,c.id!=="weights"];});
  eq(r,["warmplan","warmplan",true,true]);
});
await test("No weight: the coach chat asks for one instead of working out calories",async page=>{
  const r=await page.evaluate(async()=>{const C=await import("/js/ui/views/chat.js");const S=(await import("/js/state.js")).S;
    const out={};for(const id of ["calories","protein","goal"]){C.ask("",id);out[id]=JSON.stringify(S.chat[S.chat.length-1]);}return out;});
  for(const id of ["calories","protein"]){
    if(!/your weight/i.test(r[id]))throw new Error(id+": no ask for the weight: "+r[id].slice(0,300));
    if(!/"data-sheet":"weigh"/.test(r[id]))throw new Error(id+": no way to log it");}
  for(const id in r)if(/NaN|null|undefined/.test(r[id]))throw new Error(id+": a figure without a weight: "+r[id].slice(0,300));
},{db:noWeight()});
await test("One floor: the coach's step down stops at BMR",async page=>{
  const bmr=await page.evaluate(async()=>(await import("/js/engine/formulas.js")).bmr());
  eq(bmr,1820,"84 kg, 180 cm, 30, man");
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.goals.kcal=1870;
    document.body.insertAdjacentHTML("beforeend",'<button id="tkstep" data-chatkcal="-150" style="position:fixed;top:0;left:0;z-index:99999">x</button>');});
  await page.tap('#tkstep');await pause(page);
  eq(await ev(page,"S.goals.kcal"),1820,"1,870 − 150 would be 1,720: held at BMR");
});
/* Version 1's targets for this profile at 84 kg, losing fat: a fifth under, 2.0 g/kg. */
function v1Lose(){const d=seed();d.profile.goal="lose";d.goals={kcal:2040,p:168,c:200,f:63,water:3000,steps:9000};return d;}
await test("Formula change: targets the old formula made are rebuilt once on the textbook's values, with Undo",async page=>{
  await pause(page,900);
  eq(await ev(page,"[S.goals.kcal,S.goals.p,S.goals.f,S.goals.c,S.formulaV]"),[2050,202,64,167,3],"500 under, 2.4 g/kg");
  if(!(await page.$('.toast-undo')))throw new Error("the change was not said");
  await page.tap('.toast-undo');await pause(page);
  eq(await ev(page,"[S.goals.kcal,S.goals.p,S.formulaV]"),[2040,168,3],"Undo puts the old ones back, and it does not run again");
  await page.reload();await pause(page,2400);
  eq(await ev(page,"[S.goals.kcal,S.goals.p]"),[2040,168],"after a reload: still the person's choice");
},{db:v1Lose()});
await test("Formula change: targets the person set are kept",async page=>{
  await pause(page,900);
  eq(await ev(page,"[S.goals.kcal,S.goals.p,S.formulaV]"),[2500,150,3],"kept, and marked done");
  if(await page.$('.toast-undo'))throw new Error("a change was announced that did not happen");
});
await test("Workout generator: kit and sore spots swapped, volume in range, effort set, goal extras, time kept",async page=>{
  const r=await page.evaluate(async()=>{
    const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    const S=(await import("/js/state.js")).S,P=await import("/js/engine/plan.js"),Vo=await import("/js/engine/volume.js");
    const gen=(prof,gear)=>{Object.assign(S.profile,{age:30,height:180,weight:84,sex:"m",level:"some",days:4,mins:60,limits:[],sleep:0},prof);S.gear=gear||null;return P.generatePlan();};
    const all=pl=>pl.days.flatMap(d=>d.ex);
    const back=gen({goal:"recomp",limits:["back","knee"]});
    const home=gen({goal:"gain"},["Dumbbell","Band"]);
    const gain=gen({goal:"gain"});
    const ath=gen({goal:"athletic",days:3}),end=gen({goal:"endurance",days:3}),mob=gen({goal:"mobility",days:3});
    const lose45=gen({goal:"lose",days:3,mins:45});
    const usable=n=>{const v=X.EXDB[n];return !v||!v.e||["Bodyweight","Dumbbell","Band"].includes(v.e);};
    return [all(back).some(e=>P.AVOID.back.test(e.name)||P.AVOID.knee.test(e.name)),
      all(home).every(e=>usable(e.name)),
      Vo.volumeCheck(gain,"some").every(v=>v.status==="ok"),
      all(gain).filter(e=>e.rir!=null).length>10,
      ath.days.filter(d=>d.ex.length).every(d=>/Jump|Plyo|Medicine Ball/.test(d.ex[0].name)),
      end.days.filter(d=>d.ex.length).every(d=>d.ex[d.ex.length-1].name==="Rowing, Stationary"),
      mob.days.filter(d=>d.ex.length).every(d=>d.ex.some(e=>/Stretch|Rotation/.test(e.name))),
      lose45.days.every(d=>P.dayMinutes(d)<=45-8+5)];});
  eq(r,[false,true,true,true,true,true,true,true]);
});
await test("Harmony: a plan the assessment just built is not flagged by the plan check, and its sets and rest follow the textbook's table for the goal",async page=>{
  const r=await page.evaluate(async()=>{
    const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    const S=(await import("/js/state.js")).S,P=await import("/js/engine/plan.js"),C=await import("/js/engine/plancheck.js");
    /* The lifts the generator prescribes (it gives them an effort); core, calves, timed
       holds and the goal's extras keep their own prescription. */
    const lifts=pl=>pl.days.flatMap(d=>d.ex).filter(e=>e.rir!=null&&e.sets&&!e.timed);
    const out={};
    for(const [goal,gear,lv,days,mins] of [["endurance",["Bodyweight"],"advanced",3,45],["gain",null,"some",4,60],["lose",["Bodyweight"],"new",3,30],["strength",null,"experienced",3,60]]){
      Object.assign(S.profile,{age:30,height:180,weight:84,sex:"m",level:lv,days:days,mins:mins,limits:[],sleep:0,goal:goal});S.gear=gear;
      P.buildPlan();
      out[goal]={found:C.checkPlans().filter(f=>/^vol-low$|^surplus-low$/.test(f.id)).map(f=>f.id),l:lifts((S.programs||[]).slice(-1)[0]||{days:[]})};}
    const E=out.endurance.l,St=out.strength.l;
    return [out.endurance.found,out.gain.found,out.lose.found,
      E.length>0&&E.every(e=>e.sets>=1&&e.sets<=3&&e.rest>=30&&e.rest<=60),
      St.filter(e=>e.rest>=180).length>0,out.gain.l.every(e=>e.rest<=180)];});
  eq(r,[[],[],[],true,true,true]);
});
await test("Assessment: fixed days set the week, stress and short sleep lower the volume, and the result is a week built for you, first, with its reasons; in Arabic too",async page=>{
  const go=async(step)=>{await page.evaluate(async st=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");
    V.asd.step=A.STEPS.indexOf(st);(await import("/js/ui/render.js")).render();},step);await pause(page,200);};
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");
    V.asd=A.draftFrom();Object.assign(V.asd,{age:30,height:180,weight:82,days:3,wd:[]});V.assess=true;});
  await go("mins");
  for(const n of [1,3,5])await page.tap('[data-asm="wd|'+n+'"]'),await pause(page,150);
  eq(await ev(page,"[V.asd.days,V.asd.wd.slice().sort()]"),[3,[1,3,5]],"three fixed days are three days a week");
  /* 3.35: no sentence under the days (owner, 19 Dec); the days picked are the days shown on. */
  eq(await page.$$eval('.as [data-asm^="wd|"][aria-pressed="true"]',a=>a.map(e=>e.dataset.asm).sort()),["wd|1","wd|3","wd|5"],"the fixed days shown picked");
  await go("focus");
  for(const m of ["Chest","Back","Glutes","Calves"])await focusTap(page,m),await pause(page,150);
  eq(await ev(page,"V.asd.focus"),["Chest","Back","Glutes","Calves"],"as many to bring up as wanted (3.37)");
  await go("stress");
  await page.tap('[data-as="stress|high"]');await pause(page,150);
  /* 3.35: no sentence under the choice; what high stress does is in the plan it builds (below). */
  await go("result");
  for(let i=0;i<20&&!(await page.$('.as-split'));i++)await pause(page,250);
  eq(await page.textContent('.as-split'),"Built for you","the week built for them is the plan shown");
  eq(await page.$eval('[data-assplit]',b=>b.textContent+"|"+b.getAttribute("aria-pressed")),"Built for you|true","first among the choices, and chosen");
  const why=await page.$$eval('.as-why',a=>a.map(x=>x.textContent).join(" "));
  if(!/Built on the days you gave/.test(why)||!/More for Chest, Back, Glutes and Calves/.test(why)||!/bottom of the range/.test(why))throw new Error("why: "+why);
  eq(await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");
    const pl=A.preview(V.asd).plan;return [pl.schedule,pl.days.map(d=>d.wd[0]).sort()];}),["week",[1,3,5]],"on the days they gave");
  /* A template is still there to pick. */
  const tpl=await page.$$eval('[data-assplit]',a=>a.slice(1).map(b=>b.getAttribute("data-assplit")));
  if(!tpl.length)throw new Error("no template offered beside the built week");
  await page.tap('[data-assplit="'+tpl[0]+'"]');await pause(page,300);
  if((await page.textContent('.as-split'))==="Built for you")throw new Error("the template was not shown");
  /* Arabic, right to left. */
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="ar";(await import("/js/i18n/exnames.js")).applyLang();});
  await page.tap('[data-assplit="built"]');await pause(page,300);
  eq(await page.textContent('.as-split'),"خطة مصممة لك","the built week's name in Arabic");
  if(!/مبني على الأيام التي حددتها/.test(await page.textContent('.as')))throw new Error("no Arabic reason");
  await go("focus");
  const txt=await page.textContent(".as");
  if(!/ما الذي تريد تطويره/.test(txt)||/[A-Za-z]{4,}/.test(txt.replace(/\s+/g," ")))throw new Error("focus step not all Arabic: "+txt.slice(0,300));
  eq(await ev(page,"getComputedStyle(document.querySelector('.as')).direction"),"rtl","right to left");
});
await test("Assessment health questions: a ticked one keeps the plan to low and moderate effort and says to check first; the week and sleep steps show the textbook's figures",async page=>{
  const r=await page.evaluate(async()=>{
    const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    const S=(await import("/js/state.js")).S,P=await import("/js/engine/plan.js");
    Object.assign(S.profile,{age:30,height:180,weight:84,sex:"m",level:"some",days:3,mins:60,limits:[],sleep:0,goal:"endurance",health:[]});S.gear=null;
    const free=P.generatePlan();S.profile.health=["heart"];const held=P.generatePlan();S.profile.health=[];
    const last=pl=>pl.days.filter(d=>d.ex.length).map(d=>d.ex[d.ex.length-1].name);
    return [last(free).every(n=>n==="Rowing, Stationary"),last(held).some(n=>n==="Rowing, Stationary")];});
  eq(r,[true,false],"intervals only without a health flag");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");
    V.asd=A.draftFrom();V.asd.level="new";V.asd.step=A.STEPS.indexOf("week");V.assess=true;(await import("/js/ui/render.js")).render();});await pause(page);
  /* The book's sessions a week, now a word on the days it covers (3.35). */
  eq(await page.$$eval('.as .asdays .asrow.rec',a=>a.map(e=>e.dataset.as)),["days|2","days|3"],"the textbook's 2–3 sessions a week marked Recommended");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");V.asd.step=A.STEPS.indexOf("sleep");(await import("/js/ui/render.js")).render();});await pause(page);
  eq(await page.$$eval('.as .asrow.rec',a=>a.map(e=>e.dataset.as)),["sleep|8"],"the book's 7 to 9 hours marked Recommended");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");V.asd.step=A.STEPS.indexOf("health");(await import("/js/ui/render.js")).render();});await pause(page);
  await page.tap('[data-asm="health|chest"]');await pause(page);
  if(!/low and moderate effort/.test(await page.textContent(".as")))throw new Error("no word on a ticked health question");
});
await test("Body weight in the weight field is body weight: push-ups logged at 84 kg (the lifter's weight) suggest no added load, and get no ramp-up sets",async page=>{
  const r=await page.evaluate(async()=>{
    const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    const st=await import("/js/state.js"),F=await import("/js/engine/formulas.js"),W=await import("/js/engine/warmup.js");
    const d=new Date(Date.now()-2*864e5).toISOString().slice(0,10);
    st.S.sessions.push({id:"pu",date:d,dayName:"Push",entries:[{name:"Pushups",muscle:"Chest",sets:[{w:84,r:20},{w:84,r:18}]}]});
    const rec=F.recommend({name:"Pushups",planned:{sets:3,lo:8,hi:20}});
    const wu=W.warmupFor([{name:"Pushups",planned:{sets:3,lo:8,hi:20},sets:[]},{name:"Barbell Bench Press - Medium Grip",planned:{sets:3,lo:6,hi:10},sets:[]}],{work:()=>60,gear:null,bar:20});
    return [rec&&rec.w,!!(rec&&rec.bw),wu.ramp&&wu.ramp.name];});
  eq(r,[0,true,"Barbell Bench Press - Medium Grip"]);
});
/* An old log: push-ups at the lifter's body weight (84 kg), and one set with a real vest. */
function oldBwLog(){const d=seed();const day=new Date(Date.now()-5*864e5).toISOString().slice(0,10);
  d.sessions.push({id:"oldpu",date:day,dayName:"Push",entries:[{name:"Pushups",muscle:"Chest",sets:[{w:84,r:20},{w:84.5,r:18},{w:20,r:10}]}]});return d;}
await test("Old logs: body-weight sets logged at the body weight are read as body weight, once, said with Undo; a real added weight stays",async page=>{
  await pause(page,3400);
  const sets=()=>ev(page,"S.sessions.find(s=>s.id==='oldpu').entries[0].sets.map(x=>x.w)");
  eq([await sets(),await ev(page,"S.logFixV")],[[0,0,20],2],"84 and 84.5 to 0, the vest kept");
  if(!/read as body weight/.test(await page.textContent(".toast").catch(()=>"")))throw new Error("the change was not said: "+await page.textContent(".toast").catch(()=>"none"));
  await page.tap('.toast-undo');await pause(page);
  eq(await sets(),[84,84.5,20],"Undo puts them back");
  await pause(page,1200);   /* the save is written a moment later */
  await page.reload();await pause(page,3400);
  eq(await sets(),[84,84.5,20],"and it does not run again");
},{db:oldBwLog()});
await test("Old logs: a workout open at the update has its body-weight sets read as body weight too",async page=>{
  await pause(page,3400);
  eq(await ev(page,"S.active.entries[0].sets.map(x=>x.w)"),[0],"the open workout's push-up set");
},{db:(()=>{const d=oldBwLog();const today=new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
  d.active={date:today,dayName:"Push",start:Date.now()-6e5,idx:0,entries:[{name:"Pushups",muscle:"Chest",planned:{sets:3,lo:8,hi:20},sets:[{w:84,r:20}]}]};return d;})()});
await test("Old logs: the correction is kept across a reload, and not said again",async page=>{
  await pause(page,3400);
  const sets=()=>ev(page,"S.sessions.find(s=>s.id==='oldpu').entries[0].sets.map(x=>x.w)");
  eq(await sets(),[0,0,20],"corrected");
  await pause(page,1200);await page.reload();await pause(page,3400);
  eq(await sets(),[0,0,20],"still corrected after a reload");
  eq(await page.evaluate(()=>/read as body weight/.test((document.querySelector(".toast")||{}).textContent||"")),false,"said once");
},{db:oldBwLog()});
await test("Warm-up: a running timer counts down in place, a stop where the start was",async page=>{
  await startWorkout(page);
  const box=()=>page.$eval('.fw-pulse',e=>{const r=e.getBoundingClientRect(),b=e.querySelector(".fw-pb"),s=[...b.querySelectorAll("i svg")].findIndex(x=>getComputedStyle(x).display!=="none");return [Math.round(r.top),Math.round(r.height),/timing/.test(b.className),s,b.innerText.trim()];});
  const a=await box();eq(a.slice(2),[false,0,"4:00"],"ready");
  await page.tap('.fw-pb');await pause(page,1300);
  const b=await box();eq([b[0],b[1],b[2],b[3],/^3:5\d$/.test(b[4])],[a[0],a[1],true,1,true],"counting, the pill as it was");
},{prefs:{nowarm:false}});
await test("Warm-up: Start stays on the bottom edge all the way down",async page=>{
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.nowarm=false;});
  await startWorkout(page);
  const at=async y=>{await page.evaluate(y=>window.scrollTo(0,y),y);await pause(page,200);
    return page.evaluate(()=>Math.round(document.querySelector(".fw-foot").getBoundingClientRect().bottom)-innerHeight);};
  eq([await at(0),await at(300),await at(99999)],[0,0,0],"the footer's bottom is the screen's");
});
await test("Check-in barriers: fewer workouts than planned asks what got in the way; the answer gives that barrier's strategy and its action, and next week recalls it",async page=>{
  await page.evaluate(async()=>{
    const st=await import("/js/state.js"),S=st.S,U=await import("/js/util.js"),Sc=await import("/js/engine/schedule.js"),P=await import("/js/engine/plan.js");
    const ws=Sc.weekStartOf(U.today()),add=(d,n)=>new Date(Date.parse(d+"T00:00:00Z")+n*864e5).toISOString().slice(0,10);
    Object.assign(S.profile,{goal:"gain",level:"some",days:4,wd:[],mins:60,age:30,height:180,sex:"m",weight:80});
    S.programs=[];S.activeProgram=null;P.buildPlan();
    S.sessions=[{id:"b1",date:add(ws,-4),entries:[{name:"Barbell Squat",muscle:"Quads",sets:[{w:80,r:8,rpe:8}]}]}];
    S.ckWhy={[add(ws,-7)]:"time"};delete S.ckDone;delete S.ckDid;st.saveDB();
    const V=(await import("/js/ui/view.js")).V;V.tab="coach";V.csec="ai";S.prefs.csec="ai";(await import("/js/ui/render.js")).render();});
  await pause(page,300);
  if(!(await page.$('.ckcard [data-ckwhy="time"]')))throw new Error("no question: "+(await page.textContent('.ckcard:not(.mocard)')).slice(0,400));
  if(!/Better than the week before, when it was: not enough time/.test(await page.textContent(".ckwhy")))throw new Error("last week's answer not recalled, nor that the week went better");
  await page.tap('.ckcard [data-ckwhy="no_social_support"]');await pause(page,300);
  const w=await page.textContent('.ckwhy');
  if(!/training partner/.test(w)||!(await page.$('.ckwhy [data-share]')))throw new Error("no strategy or action: "+w);
  await page.tap('.ckwhy [data-ckwhy=""]');await pause(page,300);
  await page.tap('.ckcard [data-ckwhy="time"]');await pause(page,300);
  await page.tap('.ckwhy [data-setupstep="week"]');await pause(page,400);
  eq(await ev(page,"[V.assess,V.asd&&V.asd.step]"),[true,(await page.evaluate(async()=>(await import("/js/ui/views/assess.js")).STEPS.indexOf("week")))],"the assessment opens on the week");
});
await test("Weekly check-in: last week read on Coach — two short weeks and slow loss give a shorter week and 100 kcal less, each one tap with Undo, then closed for the week; in Arabic too",async page=>{
  const setUp=async()=>page.evaluate(async()=>{
    const st=await import("/js/state.js"),S=st.S,U=await import("/js/util.js"),Sc=await import("/js/engine/schedule.js"),P=await import("/js/engine/plan.js");
    const ws=Sc.weekStartOf(U.today()),add=(d,n)=>new Date(Date.parse(d+"T00:00:00Z")+n*864e5).toISOString().slice(0,10);
    Object.assign(S.profile,{goal:"lose",level:"some",days:4,wd:[],mins:60,age:30,height:180,sex:"m",weight:90});
    S.programs=[];S.activeProgram=null;P.buildPlan();
    const lift=d=>({id:"ck"+d,date:d,entries:[{name:"Barbell Squat",muscle:"Quads",sets:[{w:80,r:8,rpe:8},{w:80,r:8,rpe:8}]}]});
    S.sessions=[add(ws,-6),add(ws,-3),add(ws,-12),add(ws,-10)].map(lift);
    S.days={};for(let i=1;i<=7;i++)S.days[add(ws,-i)]={water:0,steps:0,sleep:0,sore:0,energy:0,notes:"",meals:{Lunch:{items:[{n:"Food",kcal:2000,p:150,c:200,f:60}]}}};
    S.body=[];for(let i=1;i<=21;i+=3)S.body.push({date:add(ws,-i),weight:Math.round((90+i*0.1/7)*100)/100});
    S.body.sort((a,b)=>a.date<b.date?-1:1);
    S.goals.kcal=2000;S.goals.c=200;delete S.ckDone;delete S.ckDid;st.saveDB();
    const V=(await import("/js/ui/view.js")).V;V.tab="coach";V.csec="ai";S.prefs.csec="ai";(await import("/js/ui/render.js")).render();});
  await setUp();await pause(page,300);
  if(!(await page.$('.ckcard:not(.mocard)')))throw new Error("no check-in card on Coach");
  const txt=await page.textContent('.ckcard:not(.mocard)');
  for(const re of [/Workouts: 2 of 4 planned/,/Food: logged on 7 days/,/an estimate from 7 weigh-ins/,/Build a 2-day week/,/Set 1,900 kcal/])
    if(!re.test(txt))throw new Error("check-in missing "+re+": "+txt.slice(0,500));
  await page.tap('[data-ckdo="kcal"]');await pause(page,300);
  eq(await ev(page,"[S.goals.kcal,S.goals.c]"),[1900,175],"100 kcal less, off the carbs");
  if(await page.$('[data-ckdo="kcal"]'))throw new Error("a change made is still offered");
  await page.tap('.toast-undo');await pause(page,300);
  eq(await ev(page,"[S.goals.kcal,S.goals.c]"),[2000,200],"Undo puts the target back");
  await page.tap('[data-ckdo="days"]');await pause(page,400);
  eq(await ev(page,"[S.profile.days,(S.programs.find(p=>p.id===S.activeProgram)||{}).from,(S.programs.find(p=>p.id===S.activeProgram)||{days:[]}).days.filter(d=>d.ex.length).length]"),[2,"built",2],"a two-day week, built");
  /* The chat's weekly answer offers what is left, the same button. */
  await openChat(page);
  await page.fill('#chatq',"how was my week");await page.press('#chatq','Enter');await pause(page,600);
  if(!(await page.$('#cpanel [data-ckdo="kcal"]')))throw new Error("the chat's week answer does not offer the check-in's change");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.coach=false;V.chat=false;V.tab="coach";V.csec="ai";(await import("/js/ui/render.js")).render();});await pause(page,300);
  await page.tap('[data-ckok]');await pause(page,300);
  if(await page.$('.ckcard:not(.mocard)'))throw new Error("closed for the week, still shown");
  /* Again, in Arabic. */
  await setUp();
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="ar";(await import("/js/i18n/exnames.js")).applyLang();(await import("/js/ui/render.js")).render();});
  await pause(page,300);
  const ar=await page.textContent('.ckcard:not(.mocard)');
  if(!/المراجعة الأسبوعية/.test(ar)||!/ابنِ أسبوعًا من 2 أيام/.test(ar))throw new Error("check-in not in Arabic: "+ar.slice(0,300));
  eq(await ev(page,"getComputedStyle(document.querySelector('.ckcard')).direction"),"rtl","right to left");
});
await test("Meal plan from your own food: a breakfast eaten most days comes back scaled to the targets, your rice in place of the app's, and it says so; in Arabic too",async page=>{
  await page.evaluate(async()=>{
    const N=await import("/js/engine/nutrition.js");await new Promise(r=>N.loadFoods(r));
    const st=await import("/js/state.js"),S=st.S,U=await import("/js/util.js");
    const by={};N.FOODDB.forEach(f=>by[f.id]=f);
    const item=(id,g)=>Object.assign({fid:id,n:by[id].n,grams:g,label:g+" g",src:"db"},N.nutritionFor(by[id],g));
    for(let i=1;i<=4;i++){const d=new Date(Date.parse(U.today()+"T00:00:00Z")-i*864e5).toISOString().slice(0,10);
      S.days[d]={water:0,steps:0,sleep:0,sore:0,energy:0,notes:"",meals:{
        Breakfast:{items:[item("ful",200),item("egg_boiled",100),item("baladi",90)],done:true},
        Lunch:{items:[item("rice_basmati",200),item("tilapia_ck",150)],done:true}}};}
    S.goals.kcal=2400;S.goals.p=160;S.goals.c=260;S.goals.f=75;S.prefs.meals=4;S.prefs.diet="any";S.prefs.avoid=[];st.saveDB();});
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="coach";(await import("/js/ui/render.js")).render();});
  await page.evaluate(()=>{const b=document.createElement("button");b.setAttribute("data-pgen","1");b.id="pgen_t";document.body.appendChild(b);});
  await page.tap('#pgen_t');
  for(let i=0;i<30&&!(await page.$('.pmeal'));i++)await pause(page,200);
  const r=await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;const pp=V.pparse;
    const b=pp[0],kc=pp.reduce((a,m)=>a+m.items.reduce((x,i)=>x+i.kcal,0),0),bk=b.items.reduce((x,i)=>x+i.kcal,0);
    return [b.items.map(i=>i.fid).sort(),b.usual,Math.abs(kc-2400)/2400<0.06,Math.abs(bk-2400*0.25)/(2400*0.25)<=0.2,
      pp.some(m=>m.items.some(i=>i.fid==="rice_basmati")),pp.some(m=>m.items.some(i=>i.fid==="rice_egyptian"))];});
  eq(r,[["baladi","egg_boiled","ful"],4,true,true,true,false],"their breakfast, scaled; their rice");
  const txt=await page.textContent("body");
  if(!/Your usual: 4 days in the last 4 weeks/.test(txt))throw new Error("no word that the breakfast is their usual");
  if(!/\d+ of \d+ foods are ones you eat/.test(await page.textContent('.prown')))throw new Error("no count of their own foods");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="ar";(await import("/js/i18n/exnames.js")).applyLang();(await import("/js/ui/render.js")).render();});
  await pause(page,200);
  if(!/المعتاد: 4 أيام في آخر 4 أسابيع/.test(await page.textContent("body")))throw new Error("no Arabic note");
});
await test("Meal plan: a day built from the targets, within 5%, servings as labels, diet and leave-outs respected",async page=>{
  const r=await page.evaluate(async()=>{
    const N=await import("/js/engine/nutrition.js");await new Promise(r=>N.loadFoods?N.loadFoods(r):r());
    const M=await import("/js/engine/mealplan.js");
    const tg={kcal:2200,p:170,c:220,f:70};
    const kc=ms=>ms.reduce((a,m)=>a+m.items.reduce((b,i)=>b+i.kcal,0),0);
    const plain=M.buildMealPlan(tg,{meals:4}),veg=M.buildMealPlan(tg,{meals:3,diet:"veg"}),
          free=M.buildMealPlan(tg,{meals:5,avoid:["dairy","gluten"]}),again=M.buildMealPlan(tg,{meals:4,variant:1});
    const ids=ms=>ms.flatMap(m=>m.items.map(i=>i.fid));
    return [plain.length,Math.abs(kc(plain)-tg.kcal)/tg.kcal<0.05,plain.every(m=>m.items.length>=2),
      ids(veg).some(id=>/chicken|beef|fish|tilapia|tuna|lamb|turkey/.test(id)),
      ids(free).some(id=>!/^(soy_milk|salata_baladi)$/.test(id)&&/bread|baladi|oats|pasta|yog|cheese|milk|areesh|cottage|skyr|ayran|fattoush|tabbouleh/.test(id)),
      free.every(m=>m.items.length>=2),
      plain.some(m=>m.items.some(i=>/×/.test(i.label))),
      JSON.stringify(ids(plain))!==JSON.stringify(ids(again))];});
  eq(r,[4,true,true,false,false,true,true,true]);
});
await test("Assessment: first run opens it; answers become targets and training with one Undo; a meal plan follows",async page=>{
  if(!(await page.$('.as')))throw new Error("first run did not open the assessment");
  await page.tap('[data-asnext]');await pause(page,200);
  /* The saved profile fills the numbers in; emptied, Next will not go on (3.45: each its own screen). */
  await asTo(page,"sex");
  await page.fill('#as_age','');await page.tap('[data-asnext]');await pause(page,200);
  eq(await asAt(page),"sex","no age, no next");
  await page.fill('#as_age','31');await page.tap('[data-asnext]');await pause(page,200);
  await page.fill('#as_height','178');await page.tap('[data-asnext]');await pause(page,200);
  await page.fill('#as_weight','84');await page.tap('[data-asnext]');await pause(page,200);
  eq(await asAt(page),"goal","then the goal");
  /* One tap is the answer: the next question comes by itself. */
  await page.tap('[data-as="goal|recomp"]');await pause(page,600);
  eq(await asAt(page),"goal2","a main goal, then anything else");
  /* What to bring up, and a lift they will not do: the week is built with both. */
  await asTo(page,"focus");
  await focusTap(page,"Back");await pause(page,150);
  await asTo(page,"nolift");
  await page.tap('[data-asm="nolift|Barbell Deadlift"]');await pause(page,150);
  await asTo(page,"limits");
  await page.tap('[data-asm="limits|back"]');await pause(page,150);
  await asTo(page,"health");
  /* The health questions (the PAR-Q+ topics): none ticked. */
  eq(await page.$$eval('[data-asm^="health|"]',a=>a.length),7,"seven health topics");
  await asTo(page,"avoid");
  await page.tap('[data-asm="avoid|nuts"]');await pause(page,150);
  /* The first run builds the plan in front of them (WP-6), a line per engine call, then the result. */
  await asTo(page,"stress");await page.tap('[data-asnext]');await pause(page,800);
  for(let i=0;i<30&&!(await page.$('[data-asuse]'));i++)await pause(page,200);
  if(!(await page.$('[data-asuse]')))throw new Error("no result screen");
  for(let i=0;i<20&&!(await page.$('.as-meals'));i++)await pause(page,250);
  eq(await page.$$eval('.as-meals > div',a=>a.length),4,"the meals are on the result, with the training");
  const shown=await page.$eval('.as-kcal b',e=>e.textContent.replace(/\D/g,""));
  /* 3.61 (owner, 22 Dec: "these pages could be really enhanced"): the day drawn as a ring
     of the three macros, the week's load on the body, each meal a plate. */
  eq(await page.evaluate(()=>[document.querySelectorAll(".as-kcal2 svg circle.fpl-p,.as-kcal2 svg circle.fpl-c,.as-kcal2 svg circle.fpl-f").length,
      document.querySelectorAll(".as-mac li").length,document.querySelectorAll(".as-lbody .bmap").length,
      document.querySelectorAll(".as-meal .fmt-p svg").length,document.querySelectorAll(".as-tile").length]),[3,3,2,4,0],
    "the ring of three, their grams, the body front and back, a plate per meal, no tiles");
  await page.tap('[data-asuse]');await pause(page,500);
  eq(await ev(page,"[S.onboarded,S.profile.goal,S.profile.limits,String(S.goals.kcal),S.prefs.avoid,!!S.activeProgram]"),
    [true,"recomp",["back"],shown,["nuts"],true],"applied as shown");
  eq(await ev(page,"[S.profile.focus,(S.skip||[]).indexOf('Barbell Deadlift')>=0,(S.programs.filter(p=>p.id===S.activeProgram)[0]||{}).from,"
    +"(S.programs.filter(p=>p.id===S.activeProgram)[0]||{days:[]}).days.some(d=>d.ex.some(e=>e.name==='Barbell Deadlift'))]"),
    [["Back"],true,"built",false],"built for them: the focus kept, the lift they left out hidden and not in the week");
  eq(await ev(page,"S.mealSlots.length===4&&S.mealSlots.every(s=>(s.plan||[]).length>=2)"),true,"meals planned in the same step");
  const prog=await ev(page,"S.activeProgram");
  await page.tap('.toast-undo');await pause(page,400);
  eq(await ev(page,"[S.onboarded,S.profile.goal,S.activeProgram===\""+prog+"\"]"),[false,"gain",false],"one Undo puts it all back");
  eq(await ev(page,"(S.mealSlots||[]).every(s=>!(s.plan||[]).length)"),true,"Undo took the meals back too");
  await page.tap('[data-asuse]');await pause(page,500);
  await page.tap('[data-asfood]');await pause(page,500);
  eq(await ev(page,"V.tab"),"food","today's food");
  eq(await page.$$eval('.fmt-c.planned',a=>a.length),4,"every meal of the day shows its plan");
  await page.tap('#app [data-fplan="plan"]');await pause(page,500);
  if(!(await page.$('#app [data-logday]')))throw new Error("no Log this plan on the meal plan");
},{db:Object.assign(seed(),{onboarded:false})});
await test("Health conditions: the assessment asks which; the plan follows the book for it (nothing lying down, 10–20 reps, steady breathing) and says so; My program fits one it did not build with one tap",async page=>{
  await page.evaluate(async()=>{const A=await import("/js/ui/views/assess.js"),V=(await import("/js/ui/view.js")).V;
    V.asd=A.draftFrom();Object.assign(V.asd,{sex:"m",age:50,height:178,weight:88,days:3,wd:[],goal:"gain",level:"some"});V.asd.step=A.STEPS.indexOf("health");V.assess=true;(await import("/js/ui/render.js")).render();});
  await pause(page,300);
  eq(await page.$$eval('[data-asm^="conds|"]',a=>a.map(b=>b.getAttribute("data-asm").split("|")[1]).filter(x=>/pregnancy/.test(x)).length),0,"no pregnancy for a man");
  await page.tap('[data-asm="conds|hypertension"]');await pause(page,200);
  if(!/training guidelines/.test(await page.textContent('#app')))throw new Error("no word on what it changes");
  await page.evaluate(async()=>{const A=await import("/js/ui/views/assess.js"),V=(await import("/js/ui/view.js")).V;V.asd.step=A.STEPS.indexOf("result");(await import("/js/ui/render.js")).render();});
  for(let i=0;i<20&&!(await page.$('.condcard'));i++)await pause(page,250);
  const card=await page.textContent('.condcard');
  if(!/High blood pressure/.test(card)||!/No lying on your back or front/.test(card)||!/never hold your breath/.test(card)||!/10–20 reps/.test(card))throw new Error("the card does not say it: "+card);
  await page.tap('[data-asuse]');await pause(page,600);
  const bad=await page.evaluate(async()=>{const st=await import("/js/state.js"),P=await import("/js/engine/plan.js"),X=await import("/js/data/exercises.js");
    const sp=st.split(),out=[];
    sp.days.forEach(d=>d.ex.forEach(e=>{if(P.avoids(e.name,["floor"]))out.push("floor:"+e.name);
      const bw=(X.EXDB[e.name]||{}).e==="Bodyweight";if(!bw&&!/Hold|Plank|Stretch|Carry|Bridge/i.test(e.name)&&(e.lo<10||e.hi>20||e.sets>3))out.push("dose:"+e.name+" "+e.sets+"x"+e.lo+"-"+e.hi);}));
    return [st.S.profile.conds,out];});
  eq(bad,[["hypertension"],[]],"the plan keeps to it");
  /* A program it did not build: bench press and crunches, five sets of five. */
  await page.evaluate(async()=>{const st=await import("/js/state.js"),Sp=await import("/js/data/splits.js");
    const p=st.makeProgram({id:"mine",name:"Mine",days:[Sp.day("Chest",[Sp.ex("Barbell Bench Press - Medium Grip",5,5,5),Sp.ex("Crunches",3,15,20),Sp.ex("Cable Crossover",3,8,12)])]});
    p.id="mine";st.S.programs.push(p);st.S.activeProgram="mine";st.saveDB();});
  await coach(page,"train","program");await pause(page,300);
  if(!(await page.$('.condcard [data-condfix]')))throw new Error("no fix offered: "+(await page.textContent('#app')).slice(0,400));
  await page.tap('.condcard [data-condfix]');await pause(page,400);
  const ex=await ev(page,"S.programs.find(p=>p.id==='mine').days[0].ex.map(e=>[e.name,e.sets,e.lo,e.hi])");
  eq([ex.some(e=>/^Barbell Bench Press - Medium/.test(e[0])||e[0]==="Crunches"),ex[0][1]<=3&&ex[0][2]>=10],[false,true],"swapped and dosed: "+JSON.stringify(ex));
  eq(await page.$$eval('.condcard [data-condfix]',a=>a.length),0,"nothing left to fit");
  await page.tap('.toast-undo');await pause(page,300);
  eq(await ev(page,"S.programs.find(p=>p.id==='mine').days[0].ex[0].name"),"Barbell Bench Press - Medium Grip","Undo puts it back");
  /* The workout says how to breathe. */
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.activeProgram=st.S.programs[0].id;st.saveDB();});
  await startWorkout(page);
  for(let i=0;i<6&&!(await page.$('#app .fw-cue'));i++){await menu(page,'[data-nextex]').catch(()=>{});await pause(page,500);}
  if(!(await page.$('#app .fw-cue')))throw new Error("no breathing cue on the set");
  await page.tap('#app .fw-cue');await pause(page,450);if(!/never hold your breath/i.test(await page.$eval('#sheet .sc-cond',e=>e.textContent)))throw new Error("not in full in its sheet");
},{db:Object.assign(seed(),{onboarded:false})});
await test("Exercise picker: what a health condition rules out is marked, and asks before it goes in",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.profile.conds=["hypertension"];st.saveDB();
    const V=(await import("/js/ui/view.js")).V;V.dayId=st.split().days[0].id;V.exm="Chest";V.exe="All";V.exq="bench press";
    (await import("/js/ui/actions.js")).openSheet("exercise",{});});
  await pause(page,500);
  const w=await page.$('#sheet .pkwarn[data-pickex]');if(!w)throw new Error("nothing marked");
  const name=await w.getAttribute("data-pickex");
  const n0=await ev(page,"S.programs.find(p=>p.id===S.activeProgram).days[0].ex.length");
  await w.tap();await pause(page,400);
  eq(await ev(page,"V.sheet"),"confirm","asks first");
  await page.tap('#sheet [data-confirmmid]');await pause(page,400);
  eq(await ev(page,"[V.sheet,S.programs.find(p=>p.id===S.activeProgram).days[0].ex.length]"),["exercise",n0],"Pick another: back, nothing added");
  await page.tap('#sheet .pkwarn[data-pickex="'+name+'"]');await pause(page,400);
  await page.tap('#sheet [data-confirmok]');await pause(page,500);
  eq(await ev(page,"S.programs.find(p=>p.id===S.activeProgram).days[0].ex.some(e=>e.name===\""+name+"\")"),true,"added when they say so");
});
await test("Coach chat knows the phase, the cardio zones and the health adjustments, in English and Arabic",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),sc=await import("/js/engine/schedule.js"),U=await import("/js/util.js");
    st.S.block={start:sc.weekStartOf(U.today())};st.S.profile.conds=["hypertension"];st.S.profile.goal="gain";st.saveDB();});
  await openChat(page);await page.fill('#chatq',"What phase am I in?");await page.press('#chatq','Enter');await pause(page,600);
  let txt=await page.textContent('#cpanel');
  if(!/Stabilisation endurance/.test(txt)||!/12–20 reps a set/.test(txt))throw new Error("phase: "+txt.slice(-500));
  await page.fill('#chatq',"what are my heart rate zones");await page.press('#chatq','Enter');await pause(page,600);
  txt=await page.textContent('#cpanel');
  if(!/cardio stage 1/.test(txt)||!/go by feel/.test(txt))throw new Error("zones: "+txt.slice(-500));
  await page.fill('#chatq',"what is adjusted for my health");await page.press('#chatq','Enter');await pause(page,600);
  txt=await page.textContent('#cpanel');
  if(!/Your plan is adjusted for: high blood pressure/.test(txt))throw new Error("health: "+txt.slice(-500));
  await page.fill('#chatq',"ايه اللي اتغير في خطتي علشان حالتي الصحيه");await page.press('#chatq','Enter');await pause(page,600);
  txt=await page.textContent('#cpanel');
  if(!/خطتك معدّلة لـ/.test(txt))throw new Error("health in Arabic: "+txt.slice(-500));
});
await test("Coach, in a workout: 'not sure I can do 20 push-ups, shall I adjust it?' offers today's reps from your own best and an easier version; one tap changes only today",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),Sp=await import("/js/data/splits.js");
    const p=st.makeProgram({id:"pu",name:"PU",days:[Sp.day("Upper",[Sp.ex("Pushups",3,15,20),Sp.ex("Dumbbell Bench Press",3,8,12)])]});p.id="pu";
    st.S.programs=[p];st.S.activeProgram="pu";st.S.block=null;st.S.prefs.noblocks=true;
    st.S.sessions=[{id:"pp",date:"2026-10-20",entries:[{name:"Pushups",sets:[{w:0,r:9},{w:0,r:7}]}]}];st.saveDB();});
  await startWorkout(page);
  await page.tap('[data-sessmore]');await pause(page,400);await page.tap('#sheet [data-coachopen]');await pause(page,500);
  await page.fill('#chatq',"I am overweight, I am not sure I can do the 20 reps pushups today. Shall I adjust it?");await page.press('#chatq','Enter');await pause(page,700);
  const opts=await page.$$eval('#cpanel .ag-opt .ag-ol',a=>a.map(e=>e.textContent));
  if(!opts.some(o=>/Today: 6–11 reps/.test(o)))throw new Error("no fitted reps from the best set of 9: "+JSON.stringify(opts));
  const easier=opts.find(o=>/Switch to/.test(o));
  await page.tap('#cpanel .ag-opt');await pause(page,600);
  if(await page.$('#cpanel .ag-ok')){await page.tap('#cpanel .ag-ok');await pause(page,600);}
  eq(await ev(page,"[S.active.entries[0].planned.lo,S.active.entries[0].planned.hi,S.programs[0].days[0].ex[0].lo]"),[6,11,15],"today only: the program keeps 15–20");
  await page.fill('#chatq',"Can you change the 20 reps in my current active training to something reasonable for me?");await page.press('#chatq','Enter');await pause(page,700);
  if(!(await page.$$('#cpanel .ag-opt')).length)throw new Error("the second wording is not understood: "+(await page.textContent('#cpanel')).slice(-300));
  eq(easier,"Switch to Incline Push-Up","an easier version of the same movement");
});
await test("Rest complete, closed: the band fades where it was, never fading back in first",async page=>{
  await startWorkout(page);
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.restDone=true;V.restEnd=0;(await import("/js/ui/render.js")).render();});
  await pause(page,900);
  await page.tap('.fw-rest.over [data-rest="skip"]');await pause(page,60);
  const g=await page.evaluate(()=>{const e=document.querySelector('.sess .fw-rest.ghost');return e?[getComputedStyle(e).animationName,+getComputedStyle(e).opacity]:null;});
  await pause(page,120);
  const g2=await page.evaluate(()=>{const e=document.querySelector('.sess .fw-rest.ghost');return e?+getComputedStyle(e).opacity:0;});
  if(!g)throw new Error("no ghost of the band");
  eq([g[0],g2<g[1]],["none",true],"leaving, fading only, never an entrance again: "+JSON.stringify([g,g2]));
  await pause(page,900);
  eq(await page.$$eval('.sess .fw-rest',a=>a.length),0,"gone");
},{prefs:{anim:true}});
await test("Coach in a live workout: the session comes first — 'what now?', 'how long do I rest?' answer for the exercise on screen; food or tomorrow still get their own answer",async page=>{
  await startWorkout(page);
  await page.tap('[data-sessmore]');await pause(page,400);await page.tap('#sheet [data-coachopen]');await pause(page,500);
  const ex=await ev(page,"S.active.entries[0].name");
  const askIt=async q=>{await page.fill('#chatq',q);await page.press('#chatq','Enter');await pause(page,700);
    return page.evaluate(()=>{const x=[...document.querySelectorAll('#cpanel .chat-x')].pop();return x?x.textContent:"";});};
  let a=await askIt("what now?");
  if(!/This workout/.test(a)||!a.includes("Now:"))throw new Error("what now: "+a.slice(0,300));
  a=await askIt("how long do I rest between sets");
  if(!/Rest \d+ s between sets/.test(a))throw new Error("rest: "+a.slice(0,300));
  a=await askIt("how much protein should I eat today?");
  if(/This workout/.test(a))throw new Error("food went to the workout: "+a.slice(0,200));
});
await test("Assessment, one question a page (owner, 20 Dec): a single choice moves on by itself once tapped, its pick shown first; Back returns to it with the pick kept; a list to tick waits for Next",async page=>{
  await page.evaluate(async()=>{const A=await import("/js/ui/views/assess.js"),V=(await import("/js/ui/view.js")).V;
    V.asd=A.draftFrom();Object.assign(V.asd,{sex:"m",age:34,height:180,weight:82,days:3,wd:[],goal:"gain"});V.asd.step=A.STEPS.indexOf("level");V.assess=true;(await import("/js/ui/render.js")).render();});
  await pause(page,300);
  const at=()=>page.evaluate(async()=>{const A=await import("/js/ui/views/assess.js"),V=(await import("/js/ui/view.js")).V;return A.STEPS[V.asd.step];});
  await page.tap('#app [data-as="level|some"]');await pause(page,80);
  eq([await at(),await page.$eval('#app [data-as="level|some"]',e=>e.getAttribute("aria-pressed"))],["level","true"],"the pick shows first");
  await pause(page,500);eq(await at(),"lapse","then the next question");
  await page.tap('#app [data-as="lapse|patchy"]');await pause(page,600);eq(await at(),"week","and on");
  await page.tap('#app [data-asback]');await pause(page,300);
  eq([await at(),await page.$eval('#app [data-as="lapse|patchy"]',e=>e.getAttribute("aria-pressed"))],["lapse","true"],"Back: the question again, its pick kept");
  await page.evaluate(async()=>{const A=await import("/js/ui/views/assess.js"),V=(await import("/js/ui/view.js")).V;V.asd.step=A.STEPS.indexOf("health");(await import("/js/ui/render.js")).render();});await pause(page,300);
  await page.tap('#app [data-asnone="health"]');await pause(page,600);eq(await at(),"health","a list to tick waits for Next");
});
await test("Coming back: an experienced lifter mostly off for months gets a phase-1 block now, a 'Coming back' card, and old weights not suggested after six weeks",async page=>{
  await page.evaluate(async()=>{const A=await import("/js/ui/views/assess.js"),V=(await import("/js/ui/view.js")).V,st=await import("/js/state.js");
    st.S.block={start:"2025-01-04"};
    V.asd=A.draftFrom();Object.assign(V.asd,{sex:"m",age:34,height:180,weight:92,days:4,wd:[],goal:"recomp",level:"experienced"});V.asd.step=A.STEPS.indexOf("lapse");V.assess=true;(await import("/js/ui/render.js")).render();});
  await pause(page,300);
  await page.tap('[data-as="lapse|off"]');await pause(page,200);
  /* 3.35: no sentence under the choice (owner, 19 Dec); what coming back changes is the block and the card below. */
  eq(await page.$eval('[data-as="lapse|off"]',e=>e.getAttribute("aria-pressed")),"true","Mostly off picked");
  await page.evaluate(async()=>{const A=await import("/js/ui/views/assess.js"),V=(await import("/js/ui/view.js")).V;V.asd.step=A.STEPS.indexOf("result");(await import("/js/ui/render.js")).render();});
  for(let i=0;i<20&&!(await page.$('[data-k="backcard"]'));i++)await pause(page,250);
  if(!(await page.$('[data-k="backcard"]')))throw new Error("no Coming back card");
  await page.tap('[data-asuse]');await pause(page,600);
  const r=await page.evaluate(async()=>{const st=await import("/js/state.js"),sc=await import("/js/engine/schedule.js"),U=await import("/js/util.js"),B=await import("/js/engine/blocks.js");
    return [st.S.profile.lapse,st.S.block.start===sc.weekStartOf(U.today()),(B.phaseNow()||{}).n];});
  eq(r,["off",true,1],"blocks start again, at phase 1");
  /* A lift last done months ago: last time shown, no old weight suggested. */
  const rec=await page.evaluate(async()=>{const st=await import("/js/state.js"),F=await import("/js/engine/formulas.js");
    st.S.sessions.push({id:"old",date:"2026-03-01",entries:[{name:"Barbell Deadlift",sets:[{w:140,r:5}]}]});
    return F.recommend({name:"Barbell Deadlift",planned:{lo:12,hi:20,sets:3}});});
  eq([rec.gap,rec.w,/140 × 5/.test(rec.last)],[true,0,true],"found afresh, last time for reference");
},{db:Object.assign(seed(),{onboarded:false})});
await test("Plan check: targets that work against the goal are found in Coach AI with a dot on Coach, fixed with Undo, and kept until the numbers change",async page=>{
  /* Building muscle on 2,500 kcal against about 2,550 maintenance, and 110 g of protein. */
  eq(await page.$eval('nav [data-tab="coach"]',e=>e.classList.contains("advice")),true,"a dot on Coach");
  await coach(page,"ai");
  const card=await page.$eval('#app .pcf h3',e=>e.textContent);
  eq(card,"Your calories will not build muscle");
  eq(await ev(page,"S.goals.kcal"),2500);
  await page.tap('[data-k="pc:kcal-down"] [data-pcfix]');await pause(page,300);
  const fixed=await ev(page,"[S.goals.kcal>2550,S.goals.p>=145]");
  eq(fixed,[true,true],"Use … kcal sets the targets for the goal");
  await page.tap('.toast-undo');await pause(page,300);
  eq(await ev(page,"[S.goals.kcal,S.goals.p]"),[2500,110],"Undo");
  /* Kept as it is: gone, and back once the numbers behind it change. */
  await page.tap('[data-k="pc:kcal-down"] [data-pckeep]');await pause(page,300);
  eq(await page.$$eval('#app .pcf h3',a=>a.map(e=>e.textContent).includes("Your calories will not build muscle")),false,"kept");
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.goals.kcal=2400;(await import("/js/ui/render.js")).render();});await pause(page,200);
  eq(await page.$eval('#app .pcf h3',e=>e.textContent),"Your calories will not build muscle","back when the numbers change");
},{db:Object.assign(seed(),{goals:{kcal:2500,p:110,c:300,f:70,water:3000,steps:9000}})});
await test("Plan check: a meal plan off its targets and a thin program are found; the screen fixes both; a used plan is checked",async page=>{
  await page.evaluate(async()=>{
    const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    const S=(await import("/js/state.js")).S;
    S.mealSlots=[{id:"Breakfast",plan:[{fid:"egg",n:"Eggs",grams:100,kcal:143,p:12.6,c:0.7,f:9.5}]},{id:"Lunch",plan:[{fid:"rice_ck",n:"Rice",grams:300,kcal:390,p:8,c:84,f:1}]}];});
  /* The seed's log has a lighter week due, and while it is, nothing that adds sets is said
     (js/engine/head.js rule 1): put off, so the thin program is. */
  eq(await page.evaluate(async()=>{const H=await import("/js/engine/head.js");H.headFresh();return H.headWhy("vol-low");}),"recovery","held back while the lighter week is due");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.deload={snooze:"2099-01-01"};st.saveDB();});
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.pcheck=true;(await import("/js/ui/render.js")).render();});await pause(page,300);
  const ids=await page.$$eval('.pcf',a=>a.map(e=>e.dataset.k));
  if(!ids.includes("pc:meals-off")||!ids.includes("pc:vol-low"))throw new Error("expected the meal plan and the volume findings, got "+ids.join(","));
  await page.tap('[data-k="pc:vol-low"] [data-pcfix]');await pause(page,400);
  eq(await page.evaluate(async()=>{const St=await import("/js/state.js"),Vo=await import("/js/engine/volume.js");
    return Vo.volumeCheck(St.split(),"some").filter(v=>v.status==="low").length;}),0,"balanced");
  await page.tap('[data-k="pc:meals-off"] [data-pcfix]');await pause(page,1200);
  eq(await ev(page,"[V.tab,V.pimport,!!V.pgen]"),["food",true,true],"rebuild opens a generated plan");
  await page.tap('[data-puse]');await pause(page,300);
  eq(await page.evaluate(async()=>(await import("/js/engine/plancheck.js")).checkPlans().map(f=>f.id).includes("meals-off")),false,"fixed");
},{db:Object.assign(seed(),{goals:{kcal:2800,p:150,c:350,f:85,water:3000,steps:9000}})});
await test("Plan check: one tap on a fix always settles its card — the goal follows a coach's program, and what balancing cannot reach is kept",async page=>{
  /* A coach's program written for fat loss, on a profile set to build muscle. */
  await page.evaluate(async()=>{const St=await import("/js/state.js");const p=St.split();p.meta=Object.assign({},p.meta,{phase:"Fat loss"});
    (await import("/js/ui/render.js")).render();});await pause(page,300);
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.pcheck=true;(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq(await page.$eval('[data-k="pc:phase"] [data-pcfix]',b=>b.textContent),"Set my goal to lose fat","the fix names what it does");
  await page.tap('[data-k="pc:phase"] [data-pcfix]');await pause(page,400);
  const after=await ev(page,"[S.profile.goal,V.assess||false,document.querySelectorAll('[data-k=\"pc:phase\"]').length]");
  eq(after,["lose",false,0],"goal changed in place, program kept, card gone");
  const ids=await page.evaluate(async()=>(await import("/js/engine/plancheck.js")).checkPlans().map(f=>f.id));
  if(ids.includes("kcal-up"))throw new Error("the targets did not follow the new goal: "+ids.join(","));
  await page.tap('.toast-undo');await pause(page,300);
  eq(await ev(page,"[S.profile.goal,document.querySelectorAll('[data-k=\"pc:phase\"]').length]"),["gain",1],"Undo: goal and card back");
  /* Short sessions on a thin program: balancing reaches what fits and keeps the rest,
     so the card still goes in one tap. */
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.profile.mins=25;(await import("/js/ui/render.js")).render();});await pause(page,300);
  if(await page.$('[data-k="pc:vol-low"] [data-pcfix]')){
    await page.tap('[data-k="pc:vol-low"] [data-pcfix]');await pause(page,400);
    eq(await page.$$eval('[data-k="pc:vol-low"]',a=>a.length),0,"the volume card goes in one tap");
    await page.tap('.toast-undo');await pause(page,300);
    eq(await page.$$eval('[data-k="pc:vol-low"]',a=>a.length),1,"Undo brings it back");}
},{db:Object.assign(seed(),{goals:{kcal:2800,p:151,c:353,f:87,water:3000,steps:9000}})});
await test("Coaching maths: strength grows on maintenance, warm-ups are not volume, a single is its own max, body weight progresses by reps",async page=>{
  const r=await page.evaluate(async()=>{
    const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    const S=(await import("/js/state.js")).S,F=await import("/js/engine/formulas.js"),PC=await import("/js/engine/plancheck.js"),U=await import("/js/coach/util.js");
    /* Strength at maintenance: nothing about building muscle. */
    S.profile.goal="strength";const td=F.tdee();S.goals.kcal=td;S.goals.p=F.macroTargets().p;
    const strengthIds=PC.checkPlans().map(f=>f.id);
    /* Warm-ups out of the weekly count. */
    const d=new Date().toISOString().slice(0,10);
    S.sessions.unshift({id:"w1",date:d,dayName:"T",activeMs:1,entries:[{name:"Barbell Curl",muscle:"Biceps",sets:[{w:20,r:10,wu:true},{w:20,r:10,wu:true},{w:30,r:8},{w:30,r:8}]}]});
    const curls=F.weeklySets().Biceps||0;
    /* Pull-ups with nothing added. */
    S.sessions.unshift({id:"w2",date:d,dayName:"T",activeMs:1,entries:[{name:"Pullups",muscle:"Back",sets:[{w:0,r:8},{w:0,r:8},{w:0,r:8}]}]});
    const bw=F.recommend({name:"Pullups",planned:{lo:6,hi:8,sets:3}});
    return {strengthIds,curls,single:[F.e1RM(100,1),U.e1rm(100,1),F.e1RM(100,5)],bw:bw&&[bw.bw,bw.w,/body weight alone/.test(bw.note)]};});
  if(r.strengthIds.includes("kcal-down"))throw new Error("strength at maintenance flagged: "+r.strengthIds.join(","));
  eq(r.curls,2,"two working sets of curls, two warm-ups not counted");
  eq(r.single,[100,100,116.7],"a single is its own max; five reps still estimate up");
  eq(r.bw,[true,0,true],"pull-ups on body weight: reps, then a little load");
});
/* ---- the coach (js/coach/) -------------------------------------------------------- */
await test("Coach engine: every test on the runner page passes",async page=>{
  await page.goto(URL_.replace(/\/[^/]*$/,"/")+"js/coach/test/index.html");await page.waitForTimeout(800);
  const r=await page.evaluate(()=>window.COACH_TESTS);
  if(!r||r.failed||r.passed<50)throw new Error("coach tests: "+JSON.stringify(r&&{passed:r.passed,failed:r.failed,first:r.failures&&r.failures[0]}));
});
const B_="Barbell Bench Press - Medium Grip";
function coachLog(rpes,step){
  return rpes.map((rpe,i)=>({id:"c"+i,date:iso(7*(rpes.length-1-i)),dayName:"Full Body A",activeMs:40*6e4,
    entries:[{name:B_,muscle:"Chest",sets:[1,2,3].map(()=>({w:80+(step||0)*i,r:8,rpe}))},
             {name:"Leg Press",muscle:"Quads",sets:[1,2,3].map(()=>({w:150+(step||0)*2*i,r:10,rpe:8}))}]}));}
await test("Coach: a lift getting harder at the same weight is raised with its reason; a lighter week from it, or set aside",async page=>{
  await coach(page,"ai");
  /* 3.46: the reason is folded under Why?, a tap away. */
  await page.tap('#app .coach .pcf-why summary');await pause(page,200);
  const card=await page.$eval('#app .coach',e=>e.innerText);
  if(!/feeling harder/.test(card)||!/RPE 7 to 9/.test(card))throw new Error("card: "+card);
  await page.tap('#app .coach [data-cofix]');await pause(page,300);
  eq(await ev(page,"[!!(S.deload&&S.deload.until),Object.keys(S.coachDismiss||{}).length]"),[true,1],"lighter week on, insight quiet");
  await page.tap('.toast-undo');await pause(page,300);
  eq(await ev(page,"[!!(S.deload&&S.deload.until),Object.keys(S.coachDismiss||{}).length]"),[false,0],"Undo");
  await page.tap('#app .coach [data-cokeep]');await pause(page,300);
  eq(await page.$$eval('#app .coach h3',a=>a.some(e=>/feeling harder/.test(e.textContent))),false,"set aside: gone");
},{db:Object.assign(seed(),{sessions:coachLog([7,7.5,8.5,9]),goals:{kcal:2800,p:151,c:353,f:87,water:3000,steps:9000}})});
await test("Coach: an insight set aside stays aside when the next workout changes its details",async page=>{
  const under=await page.evaluate(async()=>(await import("/js/engine/coachinfo.js")).coachNow().filter(c=>c.kind==="under").map(c=>c.id));
  eq(under,["under"],"one id for the kind, not a list of muscles");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.pcheck=true;(await import("/js/ui/render.js")).render();});await pause(page,300);
  await page.tap('[data-k="co:under"] [data-cokeep]');await pause(page,300);
  /* A new session moves the numbers behind it. */
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;
    S.sessions.unshift({id:"n1",date:new Date().toISOString().slice(0,10),dayName:"Extra",activeMs:3e6,entries:[{name:"Barbell Curl",muscle:"Biceps",sets:[{w:30,r:10,rpe:8}]}]});
    (await import("/js/ui/render.js")).render();});await pause(page,300);
  eq(await page.evaluate(async()=>(await import("/js/engine/coachinfo.js")).coachNow().filter(c=>c.kind==="under").length),0,"still set aside");
},{db:Object.assign(seed(),{sessions:[0,7,14,21,28].map(d=>({id:"u"+d,date:iso(d+1),dayName:"Full Body A",activeMs:3e6,
  entries:[{name:"Barbell Bench Press - Medium Grip",muscle:"Chest",sets:[{w:80,r:8,rpe:8}]}]})),goals:{kcal:2800,p:151,c:353,f:87,water:3000,steps:9000}})});
await test("Coach: a log that is on track gets no coach card — silence is earned",async page=>{
  eq(await page.evaluate(async()=>(await import("/js/engine/coachinfo.js")).coachNow().filter(c=>c.pri>=2).length),0,"nothing important");
  await coach(page,"ai");
  eq(await page.$$eval('#app .coach.sev3,#app .coach.sev2',a=>a.length),0,"nothing important in Coach AI");
},{db:Object.assign(seed(),{sessions:coachLog([8,8,8,8,8],2.5),goals:{kcal:2800,p:151,c:353,f:87,water:3000,steps:9000}})});
/* ---- maintenance learned from the log (roadmap B1) ----------------------------------- */
await test("Maintenance learned: four weeks at 2,000 kcal and a steady weight measure about 2,000, not the formula's 2,548; one tap builds the targets on it, with Undo; the chat and Targets say where it comes from",async page=>{
  const L=await page.evaluate(async()=>{const E=await import("/js/engine/energy.js"),F=await import("/js/engine/formulas.js");
    const l=E.learnedNow();return {kind:l.kind,kcal:l.kcal,formula:F.tdeeFormula(),days:l.foodDays,share:l.share};});
  eq([L.kind,Math.abs(L.kcal-2000)<=30,L.formula,L.days],["ok",true,2548,27],"measured from the log, against the formula");
  await coach(page,"ai");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.advall=true;(await import("/js/ui/render.js")).render();});await pause(page,300);
  await page.tap('[data-k="pc:maint-learned"] .pcf-why summary');await pause(page,200);
  const card=await page.$eval('[data-k="pc:maint-learned"]',e=>e.innerText);
  if(!/Your body uses about 2,0[0-3]0 kcal a day/.test(card)||!/the 2,548 the formula estimated/.test(card)||!/27 full days/.test(card))
    throw new Error("the card does not show its numbers: "+card);
  await page.tap('[data-k="pc:maint-learned"] [data-pcfix]');await pause(page,400);
  const after=await ev(page,"[S.energy&&S.energy.kcal,S.goals.kcal,document.querySelectorAll('[data-k=\"pc:maint-learned\"]').length]");
  eq([after[0]===L.kcal,after[1]===L.kcal,after[2]],[true,true,0],"targets built on it (holding weight: the target is the measured maintenance), card gone");
  /* Targets says where maintenance now comes from. */
  await coach(page,"food","targets");
  if(!/Maintenance measured from your own log \(the formula says 2,548\)/.test(await page.$eval('.tgsrc',e=>e.textContent)))
    throw new Error("Targets: "+await page.$eval('.tgsrc',e=>e.textContent));
  await page.tap('.toast-undo').catch(()=>{});await pause(page,300);
  eq(await ev(page,"[!!S.energy,S.goals.kcal]"),[false,2500],"Undo: the formula and the old target back");
  /* The chat, asked about calories, says what the log measures and offers the same fix. */
  await openChat(page);
  await page.fill('#chatq','why are my calories like this');await page.press('#chatq','Enter');await pause(page,300);
  const a=await page.evaluate(()=>(document.querySelectorAll(".chat-more").forEach(d=>d.open=true),[...document.querySelectorAll(".chat-a")].pop()).innerText);
  if(!/Your own log says your body uses about 2,0[0-3]0 kcal a day/.test(a)||!(await page.$('.chat-acts [data-pcfix="maint-learned"]')))
    throw new Error("chat: "+a);
},{db:Object.assign(seed(),{
  profile:{age:30,height:180,weight:84,sex:"m",activity:1.4,goal:"maintain",prog:"standard",level:"some",days:3},
  body:Array.from({length:14},(_,i)=>({date:iso(i*2),weight:84})),
  days:Object.fromEntries(Array.from({length:27},(_,i)=>[iso(i+1),{water:2000,steps:8000,meals:{Lunch:{done:true,
    items:[{n:"Day's food",fid:"x",grams:100,label:"1 serving",kcal:2000,p:150,c:200,f:67}]}}}]))})});
await test("Maintenance learned: too little logged says how much more is needed, and never offers a number",async page=>{
  const L=await page.evaluate(async()=>(await import("/js/engine/energy.js")).learnedNow());
  eq([L.kind,L.why],["insufficient","food"],"a few days are not enough");
  eq(await page.evaluate(async()=>(await import("/js/engine/plancheck.js")).checkPlans().some(f=>f.id==="maint-learned")),false,"no card");
  await coach(page,"food","targets");
  if(!/after two weeks/.test(await page.$eval('.tgsrc',e=>e.textContent)))throw new Error("Targets does not say what it needs");
},{db:Object.assign(seed(),{days:Object.fromEntries([1,2,3].map(d=>[iso(d),{meals:{Lunch:{done:true,items:[{n:"x",kcal:2000,p:150,c:200,f:67}]}}}]))})});
/* ---- readiness that acts (roadmap B3) ------------------------------------------------ */
await test("Readiness: drained takes about 5% off today's suggestion, low holds last time's weight, great allows the bigger step; one set fewer on each exercise, with Undo",async page=>{
  const r=await page.evaluate(async()=>{
    const F=await import("/js/engine/formulas.js"),S=(await import("/js/state.js")).S,U=await import("/js/util.js");
    const y=new Date(Date.now()-864e5),yd=new Date(y-y.getTimezoneOffset()*6e4).toISOString().slice(0,10);
    /* Last time: 100 × 8 three times, at the top of 6–8, at about RPE 7.7. */
    S.sessions.unshift({id:"rd",date:yd,dayName:"T",entries:[{name:"Barbell Squat",muscle:"Quads",sets:[{w:100,r:8,rpe:7.5},{w:100,r:8,rpe:7.5},{w:100,r:8,rpe:8}]}]});
    const e={name:"Barbell Squat",planned:{lo:6,hi:8,sets:3}},out={};
    const was=S.active;
    for(const rd of [0,1,2,5]){S.active={entries:[],ready:rd};const x=F.recommend(e);out[rd]=[x.w,x.note];}
    S.active=was;return out;});
  /* A squat steps 5 kg at 100: the usual step is 105; great takes the bigger one (two
     steps, at most 10%), 110; low holds 100; drained is about 5% under, 95. */
  eq([r[0][0],r[1][0],r[2][0],r[5][0]],[105,95,100,110],"normal step, drained, low, great");
  if(!/drained day/.test(r[1][1])||!/low day/.test(r[2][1])||!/great day/.test(r[5][1]))throw new Error("each says why: "+JSON.stringify(r));
  /* In a workout: a low answer offers one set fewer, with Undo. */
  await tapTab(page,"train");await pause(page);await page.tap('[data-startday]');await skipReady(page,2);
  const before=await ev(page,"S.active.entries.map(e=>e.planned.sets)");
  await page.tap('#app [data-sheet="fwnotes"]');await pause(page,450);await page.tap('#sheet [data-readyless]');await pause(page,500);
  const after=await ev(page,"S.active.entries.map(e=>e.planned.sets)");
  eq(after,before.map(n=>n>1?n-1:n),"one set fewer on each, never under one");
  eq(await page.$$eval('[data-readyless]',a=>a.length),0,"offered once");
  await page.tap('.toast-undo');await pause(page,300);
  eq(await ev(page,"S.active.entries.map(e=>e.planned.sets)"),before,"Undo");
});
/* ---- how coaching is surfaced (coach phase 4) ---------------------------------------- */
await test("Phase 4: the Coach page lists the most important thing first, three at most until asked; the dot still counts them all",async page=>{
  const n=await page.evaluate(async()=>(await import("/js/ui/views/pcheck.js")).adviceCount());
  if(n<2)throw new Error("the seed should give at least two findings, got "+n);
  await coach(page,"ai");
  eq(await page.$eval('#app .cfor>li .pcf h3',e=>e.textContent),"Your calories will not build muscle","the most important one first");
  const shown=await page.$$eval('#app .cfor>li',a=>a.length);
  if(shown>3)throw new Error("more than three before asking: "+shown);
  eq(await page.$eval('nav [data-tab="coach"]',e=>e.getAttribute("aria-label")).then(x=>x.includes(String(n))),true,"the dock still counts all of them");
},{db:Object.assign(seed(),{goals:{kcal:2500,p:110,c:300,f:70,water:3000,steps:9000}})});
await test("Coach page: one numbered list whose count is what it shows (three, the rest one tap away), each set aside in turn, then one quiet line",async page=>{
  await page.evaluate(async()=>{const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));});
  const n=await page.evaluate(async()=>(await import("/js/ui/views/pcheck.js")).adviceCount());
  if(n<1)throw new Error("the seed should have something to say");
  await coach(page,"ai");
  const listed=async()=>page.evaluate(()=>[+(document.querySelector('.tsec .libn')||{}).textContent||0,document.querySelectorAll('.cfor>li').length,!!document.querySelector('[data-advall="1"]')]);
  const [cnt,shown,more]=await listed();
  eq([cnt>=n,shown===Math.min(3,cnt),more===(cnt>3)],[true,true,true],"the count is what is listed: "+JSON.stringify([cnt,shown,more]));
  if(more){await page.tap('[data-advall="1"]');await pause(page,300);eq(await page.$$eval('.cfor>li',a=>a.length),cnt,"all, in place");}
  /* Set aside what the coach noticed, one by one: the list and its count go down together. */
  for(let i=0;i<n;i++){
    await page.tap('#app .cfor .pcf [data-pckeep],#app .cfor .pcf [data-cokeep]');await pause(page,300);
    await page.evaluate(()=>{const x=document.querySelector('.toast');if(x)x.remove();});}
  eq(await page.$$eval('#app .pcf',a=>a.length),0,"nothing the coach noticed is left");
  const rest=await page.$$eval('.cfor>li',a=>a.length);
  if(!rest){
    /* Nothing left: one card where the list was, not a loose line (owner, 3 Nov). */
    if(!/on track|Nothing to change/i.test(await page.textContent('.pcquiet')))throw new Error("no on-track card");
    eq(await page.evaluate(()=>getComputedStyle(document.querySelector('.pcquiet')).backdropFilter.indexOf("blur")>=0||!CSS.supports("backdrop-filter","blur(1px)")),true,"a card like the others");}
  /* The rest is one list of rows: the assessment and How the coach works, never loose lines. */
  eq(await page.evaluate(()=>[!!document.querySelector('.cmore .srow[data-setup]'),!!document.querySelector('.cmore [data-sheet="coachinfo"]'),document.querySelectorAll('#app > p.dsub,#app > p.as-note').length]),[true,true,0],"one list, no loose sentences");
  await page.tap('.cmore [data-sheet="coachinfo"]');await pause(page,400);
  if(!/starting points from the research/.test(await page.textContent('#sheet')))throw new Error("the small print is not in How the coach works");
});
await test("Phase 4: one session and one weigh-in say \"not enough yet\" everywhere, never a trend",async page=>{
  await page.evaluate(async()=>{const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));});
  eq(await page.evaluate(async()=>(await import("/js/engine/coachinfo.js")).coachNow().length),0,"the coach says nothing");
  const cards=await page.evaluate(async()=>Object.fromEntries((await import("/js/ui/facts.js")).simpleFacts().map(f=>[f.k,f.head+" "+f.line])));
  if(!/Not enough yet/.test(cards.Strength))throw new Error("strength: "+cards.Strength);
  if(!/A few more weigh-ins/.test(cards.Weight))throw new Error("weight: "+cards.Weight);
  await openChat(page);
  await page.fill('#chatq','is my weight on track');await page.press('#chatq','Enter');await answered(page);
  /* The answer's own words, under the card's header that names its subject. */
  const a=await page.evaluate(()=>[...(document.querySelectorAll(".chat-more").forEach(d=>d.open=true),[...document.querySelectorAll(".chat-a")].pop()).children].filter(c=>!c.classList.contains("chat-ah")).map(c=>c.innerText).join("\n"));
  if(!/^1 weigh-in so far/.test(a)||!/four weigh-ins over two weeks/.test(a)||/a week\./.test(a))throw new Error("weight answer: "+a);
},{db:Object.assign(seed(),{sessions:seed().sessions.slice(0,1)})});
await test("Offline: with the network off, the installed app opens, every tab works, food search and the coach chat answer",async(page,env)=>{
  /* Installed: the service worker has cached everything and controls the page. */
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.reload();await pause(page,1200);
  eq(await page.evaluate(()=>!!navigator.serviceWorker.controller),true,"the service worker controls the page");
  await env.ctx.setOffline(true);
  await page.reload();await pause(page,1500);
  for(const tab of ["train","food","coach","progress","profile"]){await tapTab(page,tab);await pause(page,300);
    if(!(await page.$eval('#app',e=>e.children.length)))throw new Error(tab+" is empty offline");}
  await openChat(page,"today");
  if(!/Today is|rest day|Done for today/.test(await page.evaluate(()=>(document.querySelectorAll(".chat-more").forEach(d=>d.open=true),[...document.querySelectorAll(".chat-a")].pop()).innerText)))throw new Error("the chat did not answer offline");
  eq(await page.evaluate(async()=>{const n=await import("/js/engine/nutrition.js");await new Promise(f=>n.loadFoods(f));return n.searchFoods("chicken").length>0;}),true,"food search works offline");
  await env.ctx.setOffline(false);
},{sw:true});
/* ---- where the three judged lifts sit among raw competitors (coach phase 3) ------- */
async function strengthTab(page){
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="progress";V.ptab="strength";V.phalf="all";
    (await import("/js/ui/render.js")).render();});await pause(page,400);}
await test("Among powerlifters: the three judged lifts placed against raw competitors of the same class, said as such; silent with fewer than three, or without data",async page=>{
  await strengthTab(page);
  /* The seed: 84 kg (the 93 class), squat 80 × 8 and bench 60 × 8, no deadlift. Two of the
     three (5 Nov): no card, since a percentile of one lift reads as a verdict on the person. */
  eq(await page.$$eval('.pgopl',a=>a.length),0,"squat and bench alone: not shown");
  await page.evaluate(async()=>{const st=await import("/js/state.js"),U=await import("/js/util.js");const S=st.S;
    const d=new Date(U.today()+"T12:00:00");d.setDate(d.getDate()-1);
    S.sessions.unshift({id:"dl",date:d.toISOString().slice(0,10),dayName:"Pull",entries:[{name:"Barbell Deadlift",sets:[{w:100,r:8,rpe:8}]}]});
    (await import("/js/ui/render.js")).render();});await pause(page,400);
  const card=await page.$eval('.pgopl',e=>({rows:[...e.querySelectorAll('.pgshare-r')].map(r=>[r.querySelector('span').textContent,r.querySelector('b').textContent]),
    text:e.innerText,aside:e.previousElementSibling.innerText}));
  const want=await page.evaluate(async()=>{const P=await import("/js/coach/percentile.js");
    /* 8 reps at RPE 8 is 10 reps of effort: the estimate counts the two left in reserve. */
    return ["squat","bench","deadlift"].map((l,i)=>{const x=P.percentileOf("m",84,l,[80,60,100][i]*(1+10/30));return x.edge==="below"?"<10":x.edge==="above"?">90":String(x.pct);});});
  eq(card.rows,[["Squat",want[0]],["Bench press",want[1]],["Deadlift",want[2]]],"all three logged, three rows, from the table");
  if(!/93 kg class/.test(card.aside)||!/raw/i.test(card.aside))throw new Error("class and raw not said: "+card.aside);
  if(!/competitors/.test(card.text)||!/Anywhere on this scale is strong/.test(card.text)||!/rough guide/.test(card.text))
    throw new Error("the comparison is not explained: "+card.text);
  /* Arabic, mirrored. */
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.lang="ar";document.documentElement.dir="rtl";(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq(await page.$eval('.pgopl',e=>e.previousElementSibling.querySelector('h2,b,span').textContent.trim()),"بين رافعي القوة","in Arabic");
  /* No sex on the profile, or nothing from the last 12 weeks: nothing shown. */
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.lang="en";document.documentElement.dir="ltr";S.profile.sex="";(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq(await page.$$eval('.pgopl',a=>a.length),0,"no sex, no comparison");
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.profile.sex="m";
    const d=new Date(Date.now()-120*864e5).toISOString().slice(0,10);S.sessions.forEach(x=>{x.date=d;});(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq(await page.$$eval('.pgopl',a=>a.length),0,"an edited log with nothing recent: gone");
});
await test("Copy in a program (owner, 4 Nov): a sheet from the icon by the name; text with no program stays in the sheet and says why; read, the draft is a page; Start over opens the sheet again over My program; Back from the draft is My program",async page=>{
  await coach(page,"train","program");
  await page.tap('[data-sheet=planmore]');await pause(page,400);
  await page.tap('.plan-options [data-timport]');await pause(page,500);
  await page.tap('#sheet [data-tiread]');await pause(page,400);
  eq(await ev(page,"V.sheet"),"timport","nothing pasted: still the sheet");
  await page.fill('#ti_text',"hello there, nothing to read");await page.tap('#sheet [data-tiread]');await pause(page,800);
  eq(await ev(page,"[V.sheet,V.train,!!document.querySelector('#sheet .tierr')]"),["timport","plan",true],"no program in it: the sheet stays and says so");
  await page.fill('#ti_text',"Day 1 — Push\nBench press 4x6-8\nLateral raises 3 x 12-15\n\nPull day\nLat pulldown 3x10");
  await page.tap('#sheet [data-tiread]');await pause(page,900);
  eq(await ev(page,"[V.sheet,V.train,V.tp.days.length]"),[null,"import",2],"read: the draft, as a page");
  await page.tap('#app [data-tirestart]');await pause(page,600);
  eq(await ev(page,"[V.sheet,V.train,V.tplan,!!V.tp]"),["timport","plan","program",false],"Start over: the sheet again, over My program");
  eq(await page.$eval('#ti_text',e=>e.value.indexOf("Lat pulldown")>0),true,"the text kept");
  await page.tap('#sheet [data-tiread]');await pause(page,900);
  await page.tap('#app [data-back]');await pause(page,600);
  eq(await ev(page,"[V.train,V.tplan,V.sheet]"),["plan","program",null],"Back from the draft: My program");
});
await test("Training import: a program pasted as text is read the same way",async page=>{
  await coach(page,"train","program");
  await page.tap('[data-sheet=planmore]');await pause(page,400);
  await page.tap('.plan-options [data-timport]');await pause(page,500);
  await page.fill("#ti_text","Day 1 — Push\nBench press 4x6-8 @ 80kg, 2 min rest — pause on the chest\nLateral raises 3 x 12-15\n\nPull day\nLat pulldown 3x10\nFace pull 3 × 15 (light)\nPlank 3 x 45s");
  await page.evaluate(()=>document.querySelector("[data-tiread]").click());await pause(page,500);
  const tp=await ev(page,"V.tp");
  eq(tp.days.map(d=>d.name),["Day 1 — Push","Pull day"],"days");
  const b=tp.days[0].ex[0];
  eq([b.name,b.sets,b.lo,b.hi,b.w0,b.rest,b.note],["Barbell Bench Press - Medium Grip",4,6,8,80,120,"pause on the chest"],"a full line");
  eq(tp.days[0].ex[1].name,"Side Lateral Raise");
  eq(tp.days[1].ex.map(e=>[e.name,e.lo,e.timed]),[["Wide-Grip Lat Pulldown",10,false],["Face Pull",15,false],["Plank",45,true]],"the second day");
  eq(tp.days[1].ex[1].note,"light");
});
await test("Dock: a page with little to scroll keeps its dock",async page=>{
  /* Food is one screen (4.13), so on a short phone it has little to scroll. */
  await page.setViewportSize({width:390,height:600});
  await tapTab(page,"food");await pause(page);
  const max=await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
  if(max<=0||max>=290)throw new Error("Food is not a short page here ("+max+"px)");
  for(let i=0;i<12;i++){await page.evaluate(()=>window.scrollBy(0,15));await page.waitForTimeout(16);}
  await pause(page,650);
  eq(await page.evaluate(()=>document.getElementById("nav").classList.contains("dhid")),false);
/* No protein target, so Food has no body diagram and stays a short page. */
},{prefs:{anim:true},db:Object.assign(seed(),{goals:{kcal:2500,p:0,c:300,f:70,water:3000,steps:9000}})});
await test("Dock: slides off scrolling down and back scrolling up, at the scroll's pace",async page=>{await dockTest(page,true);},{prefs:{anim:true}});
await test("Dock: with animations off it fades out and back instead",async page=>{await dockTest(page,false);});
await test("Dock: the workout bar takes the dock's place while it is away, and still opens the workout",async page=>{
  /* A page long enough to scroll: the dock stays put on a short one. */
  await startWorkout(page);await leaveWorkout(page);await tapTab(page,"coach");await pause(page);
  const pos=()=>page.evaluate(()=>Math.round(document.querySelector("#wbar .wbar").getBoundingClientRect().bottom));
  const p0=await pos();
  for(let i=0;i<12;i++){await page.evaluate(()=>window.scrollBy(0,15));await page.waitForTimeout(16);}
  await pause(page,650);
  eq(await pos()-p0,64+8,"it drops by the dock's height and the gap");
  await page.tap("#wbar .wbar");await pause(page,500);
  eq(await ev(page,"V.tab"),"train");
},{prefs:{anim:true}});
/* ---- the good parts of an outside proposal, built in ---------------------------------- */
await test("Stress said high: the week stays light and nothing asks for more volume; the coach says when it will ask again, asks then (or when told it's better), and rebuilds the week",async page=>{
  const setUp=async(daysAgo)=>page.evaluate(async(daysAgo)=>{
    const st=await import("/js/state.js"),S=st.S,U=await import("/js/util.js"),P=await import("/js/engine/plan.js");
    const d=new Date(U.today()+"T00:00:00Z");d.setUTCDate(d.getUTCDate()-daysAgo);
    Object.assign(S.profile,{goal:"recomp",level:"advanced",days:5,wd:[],mins:60,stress:"high",sleep:8,stressAt:d.toISOString().slice(0,10)});
    S.programs=[];S.activeProgram=null;P.buildPlan();st.saveDB();
    const V=(await import("/js/ui/view.js")).V;V.assess=false;V.stressAsk=false;V.tab="coach";V.csec="ai";S.prefs.csec="ai";(await import("/js/ui/render.js")).render();},daysAgo);
  await setUp(3);await pause(page,300);
  const txt=await page.textContent('#app');
  if(/Some muscles get little training/.test(txt))throw new Error("asks for more volume on a week kept light on purpose");
  if(!/Kept light on purpose/.test(txt)||!/I'll ask again on/.test(txt))throw new Error("does not say the week is light on purpose, or when it will ask");
  eq(await page.evaluate(async()=>{const C=await import("/js/engine/plancheck.js");return C.checkPlans().some(f=>f.id==="vol-low");}),false,"the plan check agrees");
  /* Still stressed (owner, 3 Nov): the week stays light, the card leaves the list for one
     line that still says when, and Better now? is on it. Undo brings the card back. */
  const at0=await ev(page,"S.profile.stressAt");
  await page.tap('[data-stresskeep]');await pause(page,300);
  eq(await ev(page,"[S.profile.stress,S.profile.stressAt,!!document.querySelector('.stresscard'),!!document.querySelector('.stressline [data-stressask]')]"),["high",at0,false,true],"still stressed: kept light, a line instead of the card");
  if(!/I'll ask again on/.test(await page.textContent('.stressline')))throw new Error("the line does not say when");
  await page.tap('.toast-undo');await pause(page,300);
  eq(await ev(page,"[S.profile.stressOk===undefined,!!document.querySelector('.stresscard')]"),[true,true],"Undo: the card is back");
  await page.tap('.stresscard [data-stressask]');await pause(page,300);
  if(!(await page.$('[data-stressnow="stress|normal"]')))throw new Error("no question after It's better now");
  const before=await ev(page,"S.activeProgram");
  await page.tap('[data-stressnow="stress|normal"]');await pause(page,400);
  eq(await ev(page,"[S.profile.stress,S.profile.stressAt===undefined,S.activeProgram!==\""+before+"\",!!document.querySelector('.stresscard')]"),["normal",true,true,false],"better: kept, the week built again, the card gone");
  await page.tap('.toast-undo');await pause(page,300);
  eq(await ev(page,"[S.profile.stress,S.activeProgram===\""+before+"\"]"),["high",true],"Undo puts it back");
  /* Four weeks on: the question comes by itself. */
  await setUp(29);await pause(page,300);
  if(!/How are you now\?/.test(await page.textContent('.stresscard')))throw new Error("the follow-up is not asked after four weeks");
  await page.tap('[data-stressnow="stress|high"]');await pause(page,300);
  eq(await page.evaluate(async()=>{const st=await import("/js/state.js"),U=await import("/js/util.js");return [st.S.profile.stressAt===U.today(),!document.querySelector('.stresscard'),/I'll ask again on/.test((document.querySelector('.stressline')||{}).textContent||"")];}),[true,true,true],"still high: asked again in four weeks, said in one line");
});
await test("Dock: the red travels from the tab left to the tab tapped, and lands on it",async page=>{
  await tapTab(page,"train");await pause(page,700);
  const at=()=>page.evaluate(()=>{const h=document.querySelector("nav .dock-hl").getBoundingClientRect();return Math.round(h.left+h.width/2);});
  const mid=t=>page.evaluate(t=>{const b=document.querySelector('nav .dock-b[data-tab="'+t+'"]').getBoundingClientRect();return Math.round(b.left+b.width/2);},t);
  const a=await at(),trainMid=await mid("train");
  if(Math.abs(a-trainMid)>3)throw new Error("not on Training to begin with");
  /* Where the highlight is on every frame of the journey, recorded in the page from
     before the tap: one reading taken a set time after the tap depended on how quick the
     machine was (on a slow one it had all but arrived), and said nothing of the rest. */
  await page.evaluate(()=>{window.__hl=[];const f=()=>{const e=document.querySelector("nav .dock-hl");if(e){const h=e.getBoundingClientRect();window.__hl.push(Math.round(h.left+h.width/2));}
    if(window.__hl.length<240)requestAnimationFrame(f);};requestAnimationFrame(f);});
  await page.tap('nav .dock-b[data-tab="progress"]');
  await pause(page,900);
  const end=await at(),progMid=await mid("progress"),seen=await page.evaluate(()=>window.__hl);
  const half=seen.filter(x=>x>a+10&&x<progMid-10);
  if(!half.length)throw new Error("not on its way: "+a+" → (no frame in between; "+seen.filter((x,i)=>!i||x!==seen[i-1]).join(",")+") → "+end+" (Progress at "+progMid+")");
  if(Math.abs(end-progMid)>3)throw new Error("did not land on Progress: "+end+" vs "+progMid);
  /* Since 18 Dec a tab that is off is its icon and name, with nothing round it. */
  eq(await page.$eval('nav .dock-b[data-tab="train"]',b=>[b.classList.contains("on"),getComputedStyle(b).backgroundColor]),[false,"rgba(0, 0, 0, 0)"],"Training is plain again: its icon and name");
},{prefs:{anim:true}});
await test("Dock: every tab is labelled, in English and Arabic, and the label starts its accessible name",async page=>{
  const lab=()=>page.$$eval("nav .dock-b",a=>a.map(b=>[b.querySelector(".dock-l").textContent,b.getAttribute("aria-label").indexOf(b.querySelector(".dock-l").textContent)===0]));
  /* The planning tab is "Coach" (owner, 2 Nov), its page "Coach Hub"; the chat floats (js/ui/coachfab.js). */
  eq(await lab(),[["Train",true],["Food",true],["Coach",true],["Progress",true]],"English");
  await page.evaluate(async()=>{(await import("/js/state.js")).S.prefs.lang="ar";(await import("/js/ui/render.js")).render();});await pause(page);
  eq((await lab()).map(x=>x[0]),["التدريب","التغذية","الكوتش","التقدم"],"Arabic");
});
await test("Dock (owner, 18 Dec: understood at first sight): every tab shows its name under its icon, uncut in either language, even on a small phone; the open one has the pill behind it",async page=>{
  const st=()=>page.evaluate(()=>[...document.querySelectorAll("nav .dock-b")].map(b=>{const l=b.querySelector(".dock-l"),r=b.getBoundingClientRect();
    return {tab:b.dataset.tab,on:b.classList.contains("on"),w:Math.round(r.width),h:Math.round(r.height),shown:getComputedStyle(l).opacity==="1",cut:l.scrollWidth>l.clientWidth+1};}));
  for(const [lang,w] of [["en",390],["ar",390],["en",360],["ar",360]]){
    await page.setViewportSize({width:w,height:780});
    await page.evaluate(async l=>{(await import("/js/state.js")).S.prefs.lang=l;(await import("/js/ui/render.js")).render();},lang);await pause(page,200);
    for(const tab of ["progress","train","coach"]){
      await tapTab(page,tab);await pause(page,500);
      const s=await st(),on=s.find(x=>x.on),off=s.filter(x=>!x.on);
      eq(on.tab,tab,lang+" "+w+": the tapped tab is on");
      if(s.some(x=>!x.shown||x.cut))throw new Error(lang+" "+w+": a tab's name is hidden or cut: "+JSON.stringify(s));
      const hl=await page.evaluate(()=>{const h=document.querySelector("nav .dock-hl").getBoundingClientRect(),b=document.querySelector("nav .dock-b.on").getBoundingClientRect();return Math.abs(h.left-b.left)<2&&Math.abs(h.width-b.width)<2;});
      if(!hl)throw new Error(lang+" "+w+" "+tab+": the pill is not behind the open tab");}}
});
await test("Focus: the live workout has no dock; Save and exit brings it back with the session kept",async page=>{
  await startWorkout(page);
  eq(await page.evaluate(()=>[document.body.classList.contains("focus"),getComputedStyle(document.getElementById("nav")).visibility,document.getElementById("nav").getAttribute("aria-hidden")]),[true,"hidden","true"],"no dock while training");
  /* The warm-up's last button, at the very bottom of the page, is reachable: nothing
     sits over it any more. */
  eq(await page.evaluate(async()=>{window.scrollTo(0,document.documentElement.scrollHeight);await new Promise(r=>setTimeout(r,300));
    const s=document.querySelectorAll("#app button"),b=s[s.length-1],r=b.getBoundingClientRect();
    const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!hit&&(hit===b||b.contains(hit));}),true,"the last button is not covered");
  await leaveWorkout(page);
  eq(await page.evaluate(()=>[document.body.classList.contains("focus"),getComputedStyle(document.getElementById("nav")).visibility]),[false,"visible"],"dock back");
  eq(await ev(page,"[!!S.active,V.train]"),[true,"hub"],"the session is kept, Resume on Train");
  await page.tap("[data-continue]");await pause(page);
  eq(await page.evaluate(()=>document.body.classList.contains("focus")),true,"and resuming is focus again");
});
await test("Rest: once it runs out it counts up how long ago, and that survives a reload",async page=>{
  await startWorkout(page);
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.restTotal=90;V.restEnd=Date.now()-95000;V.restDone=false;});
  await pause(page,1600);
  const over=()=>page.$eval("#restOver",e=>e.textContent);
  if(!/^\+1:3\d$/.test(await over()))throw new Error("expected about +1:35, got "+await over());
  await page.reload();await pause(page,1500);
  if(!/^\+1:3\d$/.test(await over()))throw new Error("after a reload: "+await over());
  /* The check logs from the time-up band: no tap to dismiss it first. */
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page);
  eq(await ev(page,"[V.restDone,V.restOver,S.active.entries[0].sets.length]"),[false,0,1],"the next set clears it");
},{prefs:{autorest:true}});
await test("Covers: a program wears its own picture on Programs, its preview and Training, in the look that is on; another program brings another",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js");
    st.S.programs.push({id:"mine1",name:"Mine",schedule:"cycle",days:[{id:"a",name:"A",wd:[],ex:[{id:"1",name:"Pushups",sets:3,lo:8,hi:12},{id:"2",name:"Pullups",sets:3,lo:5,hi:8}]},{id:"b",name:"Rest",wd:[],ex:[]}]});st.saveDB();});
  await coach(page,"train","programs");
  const src=s=>page.$$eval(s+" .pcv img",a=>a.map(i=>i.src.split("/").pop()));
  const mine=await src(".bsp"),all=await src(".pgs-c");
  eq([mine.length>=2,mine.includes("bw-red-dark.webp"),new Set(all).size===all.length,all.every(x=>/-red-dark\.webp$/.test(x))],[true,true,true,true],"each its own, all in the red look: "+mine);
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.theme="light";S.prefs.palette="mono";(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq((await src(".pgs-c")).every(x=>/-mono-light\.webp$/.test(x)),true,"another look, its own pictures");
  await page.tap('.pgs-c[data-preview="arnold"]');await pause(page,500);
  eq(await src(".ppv"),["arnold-mono-light.webp"],"the preview");
  await page.tap('.ppv [data-adopt]');await pause(page,500);if(await page.$('#sheet [data-confirmok]')){await page.tap('#sheet [data-confirmok]');await pause(page,500);}
  await tapTab(page,"train");await pause(page,400);await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.train="days";(await import("/js/ui/render.js")).render();});await pause(page,300);
  if(await page.$(".pday"))eq([(await src(".pday")).length,/^[a-z0-9]+-\d\.webp$/.test((await src(".pday"))[0])],[1,true],"Training shows the day's own photo");
},{prefs:{palette:"red"}});
await test("Covers: one of the app's pictures or your own photo, chosen while making a program or later; the draft is kept; a photo stays through a reload and goes when it is replaced",async(page,env)=>{
  const cv=()=>ev(page,"S.programs.map(p=>p.cover||null)");
  await coach(page,"train","programs");await page.tap('[data-newsplit]');await pause(page,500);
  await page.fill('#np_n','My week');await page.tap('[data-npdays="4"]');await page.tap('[data-covpick="new"]');await pause(page,500);
  eq(await page.$$eval('#sheet [data-cover]:not([data-cover^="day:"])',a=>a.length),14,"thirteen, and Automatic");
  eq(await page.$$eval('#sheet [data-cover^="day:"]',a=>a.length)>=20,true,"and the workout photos");
  await page.tap('#sheet .x');await pause(page,500);
  eq([await ev(page,"V.sheet"),await page.inputValue('#np_n')],["newprog","My week"],"closed: back to the program, nothing lost");
  await page.tap('[data-covpick="new"]');await pause(page,500);await page.tap('#sheet [data-cover="foot"]');await pause(page,500);
  eq(await ev(page,"[V.sheet,V.sd.n,V.sd.days,V.sd.cover]"),["newprog","My week",4,"lib:foot"]);
  await page.tap('[data-npgo="empty"]');await pause(page,600);
  eq((await cv()).pop(),"lib:foot","kept with the program");
  /* Their own, on the program they train on. */
  await coach(page,"train","program");await page.tap('[data-sheet="planmore"]');await pause(page,500);await page.tap('#sheet [data-covpick]');await pause(page,500);
  await page.setInputFiles('#cv_file',{name:"a.jpg",mimeType:"image/jpeg",buffer:PHOTO});await page.waitForSelector('#sheet .avcrop-f.wide');
  await page.tap('#sheet [data-cvsave]');await page.waitForFunction(()=>!document.querySelector("#sheet .avcrop"),null,{timeout:5000});await pause(page,400);
  const own=(await ev(page,"S.programs.find(p=>p.id===S.activeProgram).cover"));eq(/^own:/.test(own),true,"their photo: "+own);
  await page.reload();await pause(page,1500);await coach(page,"train","programs");await pause(page,500);
  eq(await page.$eval('.bsp.on .pcv img',i=>[i.src.slice(0,5),i.naturalWidth>1000]),["blob:",true],"there after a reload");
  await coach(page,"train","program");await page.tap('[data-sheet="planmore"]');await pause(page,500);await page.tap('#sheet [data-covpick]');await pause(page,500);await page.tap('#sheet [data-cover="auto"]');await pause(page,600);
  eq([await ev(page,"S.programs.find(p=>p.id===S.activeProgram).cover||null"),await page.evaluate(async id=>{const m=await import("/js/photostore.js");return new Promise(r=>m.getPhoto(m.coverPid("me"),id,x=>r(!!x)));},own.slice(4))],[null,false],"Automatic again; the photo is not left behind");
});
await test("New foods (owner, 26 Dec: Egypt, Arab countries, other kitchens): found by their Arabic and English names, logged by a usual serving, their calories what their protein, carbs and fat come to, no id twice; what they hold is known, so an allergy keeps them out; one is shown only once it has its photo",async page=>{
  const r=await page.evaluate(async want=>{const N=await import("/js/engine/nutrition.js"),M=await import("/js/engine/mealplan.js");await new Promise(r=>N.loadFoods(r));const L=N.FOODDB,D=L.concat((await (await fetch("/tools/foods-waiting.json")).json()).foods),P=(await import("/js/data/foodicons.js")).FOOD_PHOTOS,find=q=>(N.searchFoods(q,5)[0]||{f:{}}).f.id;
    const al=["dairy","eggs","gluten","nuts","peanuts","sesame","soy","shellfish"],nw=D.slice(568);
    return {n:D.length,bare:L.slice(568).filter(f=>!P[f.id]).map(f=>f.id),once:new Set(D.map(f=>f.id)).size===D.length,est:nw.filter(f=>f.src==="est").length,off:nw.filter(f=>Math.abs(f.kcal-4*f.p-4*f.c-9*f.f)>Math.max(15,.2*f.kcal)).map(f=>f.id),
      whole:nw.filter(f=>!f.s.length||f.s.some(s=>!(s[1]>0))||!f.a.some(a=>/[\u0600-\u06FF]/.test(a))||f.p+f.c+f.f>101).map(f=>f.id),
      q:[find("كنافة"),find("tiramisu"),find("tzatziki"),find("كرشة")],
      holds:Object.keys(want).filter(id=>JSON.stringify(al.filter(k=>!M.allowed(D.find(f=>f.id===id),{avoid:[k]})))!==JSON.stringify(al.filter(k=>want[id].includes(k))))};},{"pad_thai": ["eggs", "gluten", "peanuts", "shellfish", "soy"], "clams_gandofli": ["shellfish"], "tiramisu": ["dairy", "eggs", "gluten", "nuts"], "mixed_nuts": ["nuts", "peanuts"], "tzatziki": ["dairy"], "white_chocolate": ["dairy", "nuts", "soy"], "paneer": ["dairy"], "lentils_dry": []});
  eq(r,{n:853,bare:[],once:true,est:99,off:[],whole:[],q:["konafa","tiramisu","tzatziki","tripe_kersha"],holds:[]});
});
await test("Food photos (owner, 25 Dec): a food with one shows it in Add food, on the plate and in its meal, before the food list is read too; the rest keep an icon; every photo is there and saved for offline",async page=>{
  const G=await page.evaluate(async()=>{const g=await import("/js/data/foodicons.js"),sw=await (await fetch("/sw.js")).text(),ids=(await (await fetch("/foods.json")).json()).foods.map(f=>f.id);
    const own=Object.keys(g.FOOD_PHOTOS),files=[...new Set(own.map(k=>g.FOOD_PHOTOS[k]))].flatMap(k=>["./img/food/"+k+"-s.webp","./img/food/"+k+"-l.webp"]);
    return {n:own.length>=352,strange:own.filter(k=>!ids.includes(k)),uncached:files.filter(f=>!sw.includes('"'+f+'"')),gone:(await Promise.all(files.map(f=>fetch(f).then(r=>r.ok?"":f)))).filter(Boolean)};});
  eq(G,{n:true,strange:[],uncached:[],gone:[]},"each photo is a food's, is there and is precached");
  await page.evaluate(async()=>{const st=await import("/js/state.js"),d=(await import("/js/util.js")).today(),it=(fid,n,k)=>({fid,n,label:"100 g",grams:100,kcal:k,p:9,c:9,f:9,src:"db"});
    st.S.days[d]=Object.assign({},st.S.days[d],{meals:{Breakfast:{items:[it("egg","Eggs",140),it("pigeon","Pigeon",200)]}}});st.saveDB();
    const V=(await import("/js/ui/view.js")).V;V.tab="food";(await import("/js/ui/render.js")).render();});await pause(page,400);
  await page.click("#app [data-meal=Breakfast]");await pause(page,500);
  eq(await page.$$eval("#app .fs-rows .fpic",a=>a.map(x=>x.querySelector("img")?x.querySelector("img").getAttribute("src"):"icon")),["img/food/egg-s.webp","icon"],"in the meal");
  await page.click("#app .fs-meal .fs-go");await pause(page,900);
  await page.fill("#fq","chicken breast");await pause(page,900);
  const row=await page.$eval('#sheet [data-fpick="chicken_breast_ck"]',b=>{const i=b.querySelector("img"),r=b.querySelector(".fpic").getBoundingClientRect();return [i.getAttribute("src"),r.width===r.height&&r.width>=40];});
  eq(row,["img/food/chicken_breast_ck-s.webp",true],"cooked chicken shows cooked chicken, round and whole");
  await page.click('#sheet [data-fpick="chicken_breast_ck"]');await pause(page,700);
  eq(await page.$eval("#sheet .fs-fp img",i=>[i.getAttribute("src"),i.complete&&i.naturalWidth>0]),["img/food/chicken_breast_ck-l.webp",true],"on the plate");
});
await test("Day photos (owner, 25 Dec): each workout day has its own, on My program, its page and Training; changed for one day with a tap, by one of the app's or their own; every photo is saved for offline",async page=>{
  const ph=s=>page.$$eval(s+" .pcv img",a=>a.map(i=>i.src.split("/").pop()));
  await page.evaluate(async()=>{const A=await import("/js/ui/actions.js"),st=await import("/js/state.js"),Sc=await import("/js/schema.js"),Sp=await import("/js/data/splits.js"),U=await import("/js/util.js");
    const src=Sp.PRESETS().find(p=>p.id==="ppl"),c=Sc.copyProgram(src,{uid:U.uid,template:()=>src});st.S.programs.push(c);st.S.activeProgram=c.id;st.saveDB();});
  await coach(page,"train","program");
  eq(await ph(".program-days"),["ppl-1.webp","ppl-2.webp","ppl-3.webp","ppl-4.webp","ppl-5.webp","ppl-6.webp"],"Push, Pull and Legs, twice, six photos");
  await page.tap('.program-days [data-day]');await pause(page,600);
  eq(await ph(".dayhero"),["ppl-1.webp"],"the day's page");
  await page.tap(".dayhero");await pause(page,600);
  await page.tap('#sheet [data-cover="day:bw-1"]');await pause(page,600);
  eq([await ph(".dayhero"),await ev(page,"V.sheet")],[["bw-1.webp"],null],"changed with one tap");
  eq(await ev(page,"S.programs.find(p=>p.id===S.activeProgram).days.filter(d=>d.pic).length"),1,"that day only");
  await page.tap(".dayhero");await pause(page,600);
  await page.setInputFiles('#cv_file',{name:"a.jpg",mimeType:"image/jpeg",buffer:PHOTO});await page.waitForSelector('#sheet .avcrop-f');
  await page.tap('#sheet [data-cvsave]');await page.waitForFunction(()=>!document.querySelector("#sheet .avcrop"),null,{timeout:5000});await pause(page,400);
  eq(await page.$eval(".dayhero img",i=>i.src.slice(0,5)),"blob:","their own");
  await page.tap(".dayhero");await pause(page,600);await page.tap('#sheet [data-cover="auto"]');await pause(page,600);
  eq(await ph(".dayhero"),["ppl-1.webp"],"Automatic again");
  const G=await page.evaluate(async()=>{const g=await import("/js/data/gearart.js"),sw=await (await fetch("/sw.js")).text();return g.DAYPICS.filter(p=>!sw.includes("./img/days/"+p[0]+".webp")).length;});
  eq(G,0,"all in the offline list");
  eq(await page.evaluate(async()=>{const g=await import("/js/data/gearart.js");return (await Promise.all(g.DAYPICS.map(p=>fetch("/img/days/"+p[0]+".webp").then(r=>r.ok)))).every(Boolean);}),true,"and all there");
});
/* ---- training blocks (js/coach/block.js, js/engine/blocks.js) ---- */
const blockAt=(page,start)=>page.evaluate(async st=>{const s=await import("/js/state.js");s.S.block={start:st};s.saveDB();
  (await import("/js/ui/render.js")).render();},start);
await test("Blocks: the first workout starts block 1, and week 1 leaves three in reserve",async page=>{
  await startWorkout(page);
  const r=await page.evaluate(async()=>{const s=(await import("/js/state.js")).S;const sc=await import("/js/engine/schedule.js");const u=await import("/js/util.js");
    return [s.block.start===sc.weekStartOf(u.today()),s.active.block,
      s.active.entries.filter(e=>e.kind!=="activity"&&!e.planned.timed).every(e=>e.planned.rir===3)];});
  eq(r,[true,{n:1,week:1,light:false},true]);
  /* WP-3: the stage says it as "leave 3". */
  await page.tap('#app .fw-pic');await pause(page,700);
  if(!/Reps in reserve\s*3/.test(await page.textContent("#sheet .fw-tgt")))throw new Error("the exercise's sheet does not say leave 3");
});
/* 3.59 (owner, 22 Dec: the dose line "accurate and not standardized for all the exercises"):
   the book doses core work, the less stable exercise and the heavy phases' single-joint
   lifts on their own, and the stage draws the tempo and what the exercise works. */
await test("Dose by exercise (owner, 22 Dec): core, single-leg and single-joint lifts get the book's own dose, not one for all; the stage draws it",async page=>{
  const dose=(start,goal)=>page.evaluate(async([start,goal])=>{const s=await import("/js/state.js");const B=await import("/js/engine/blocks.js");
    s.S.profile.goal=goal;s.S.profile.level="some";s.S.block={start};
    const out={};B.blockDay(["Barbell Squat","Standing Calf Raises","Single-Leg Calf Raise","3/4 Sit-Up","Dumbbell Bicep Curl"].map(n=>({name:n,sets:3,lo:8,hi:12,rest:90})))
      .forEach(e=>{out[e.name]=e.lo+"-"+e.hi+" "+((String(e.tempo).match(/[\dX]-[\dX]-[\dX]-[\dX]/)||[""])[0]);});return out;},[start,goal]);
  const p2=await dose(iso(30),"gain");
  eq([p2["Standing Calf Raises"],p2["Single-Leg Calf Raise"]],["8-12 2-0-2-0","8-12 4-2-1-1"],"phase 2: the stable calf raise moderate, the single-leg one slow");
  const p3=await dose(iso(58),"gain");
  eq([p3["Barbell Squat"],p3["3/4 Sit-Up"]],["6-12 2-0-2-0","8-12 2-0-2-0"],"phase 3: lifts 6–12, core keeps its own 8–12");
  const p4=await dose(iso(58),"strength");
  eq([p4["Barbell Squat"],p4["Dumbbell Bicep Curl"]],["1-5 X-X-X-X","6-12 2-0-2-0"],"maximal strength: explosive 1–5 on the squat, not on a curl");
  const p1=await dose(iso(0),"gain");
  eq(p1["3/4 Sit-Up"],"12-20 4-2-1-1","phase 1 core: 12–20 slow");
  await page.evaluate(async()=>{const s=await import("/js/state.js");s.S.profile.goal="gain";s.S.block=null;s.saveDB();});
  await startWorkout(page);await pause(page,600);
  /* 3.60 (owner, 22 Dec: the drawn line "looks like too much"): three figures, each with its word, nothing drawn. */
  /* 25 Dec: the reps on the page, reserve and tempo behind the drawing. */
  eq(await page.$eval('#app .fw-s',e=>/^\d+–\d+ reps/.test(e.textContent)),true,"the reps under the name");
  await page.tap('#app .fw-pic');await pause(page,700);
  eq(await page.$$eval('#sheet .fw-tgt b',a=>a.length),2,"reserve and tempo in its sheet");
});
/* 3.59 (owner, 22 Dec: "the warm up should understand if I am training at home, gym, or
   whatever is there in the assessment"): where you train and your limits pick the pulse
   raiser and the drills, as they pick the plan. */
await test("Warm-up follows the assessment (owner, 22 Dec): gym, home, bodyweight, a bad knee or back, travel kit",async page=>{
  const r=await page.evaluate(async()=>{const W=await import("/js/engine/warmup.js");const P=await import("/js/engine/plan.js");
    const day=[{name:"Barbell Bench Press - Medium Grip",planned:{sets:3,lo:8,hi:12},sets:[]},{name:"Barbell Squat",planned:{sets:3,lo:8,hi:12},sets:[]},{name:"Bent Over Barbell Row",planned:{sets:3,lo:8,hi:12},sets:[]}];
    const run=(gear,lim)=>{const w=W.warmupFor(day,{gear,limits:lim,avoid:n=>P.avoids(n,lim)});return {how:w.pulse.how,drills:w.drills.map(d=>d.name)};};
    const ex=(await import("/js/data/exercises.js")).EXDB;
    const fits=(gear,list)=>list.every(n=>{const e=(ex[n]||{}).e;return !gear||!e||e==="Bodyweight"||e==="Other"||gear.includes(e);});
    const gym=run(null,[]),home=run(["Dumbbell","Band","Kettlebell","Bodyweight"],[]),bw=run(["Bodyweight"],[]),knee=run(["Bodyweight"],["knee"]),back=run(null,["back"]),kneeGym=run(null,["knee"]);
    return {hows:[gym.how,home.how,bw.how,knee.how,back.how,kneeGym.how],bwFits:fits(["Bodyweight"],bw.drills),homeFits:fits(["Dumbbell","Band","Kettlebell","Bodyweight"],home.drills),
      kneeClean:knee.drills.every(n=>!P.avoids(n,["knee"])),backClean:back.drills.every(n=>!P.avoids(n,["back"]))};});
  eq(r,{hows:["gym","home","home","homeLow","gymBack","gymLow"],bwFits:true,homeFits:true,kneeClean:true,backClean:true},"the pulse and drills by place and limits");
  /* On the page: no jumping jacks for a bad knee at home. */
  await page.evaluate(async()=>{const s=await import("/js/state.js");s.S.gear=["Bodyweight"];s.S.profile.limits=["knee"];
    (await import("/js/engine/plan.js")).buildPlan();s.saveDB();(await import("/js/ui/render.js")).render();});
  await startWorkout(page);await pause(page,600);
  const txt=await page.evaluate(()=>{const e=document.querySelector(".fw-ph");return e?e.getAttribute("aria-label"):"(no warm-up)";});
  if(!txt||/jumping jacks/i.test(txt)||!/no jumping/i.test(txt))throw new Error("pulse for a bad knee at home: "+txt);
},{prefs:{nowarm:false}});
await test("Blocks: My program shows the week of the block, and week 3 asks for one in reserve",async page=>{
  await blockAt(page,iso(15));
  await coach(page,"train","program");await pause(page);
  const t=await page.$eval(".blk",e=>e.innerText);
  if(!/Block 1 · Week 3 of 4/.test(t)||!/\b1 (rep )?in reserve/.test(t))throw new Error("card: "+t);
  eq(await page.$$eval(".blk-bar i",a=>a.map(i=>i.className)),["done","done","on"," lt"],"two weeks done, this one lit, the lighter one last");
  await tapTab(page,"train");await pause(page,300);await page.tap("[data-startday]");await pause(page,400);await skipReady(page);
  eq(await ev(page,"S.active.entries.filter(e=>e.kind!=='activity'&&!e.planned.timed).every(e=>e.planned.rir===1)"),true,"one in reserve");
});
await test("Blocks: the planned lighter week thins the sets, and ending it starts the next block",async page=>{
  await blockAt(page,iso(23));
  await coach(page,"train","program");await pause(page);
  if(!(await page.$(".blk.light")))throw new Error("no lighter-week card");
  if(await page.$(".dlcard.on"))throw new Error("the deload card shows as well");
  eq(await ev(page,"S.block.start"),iso(23));
  await page.tap('.blk [data-deload="end"]');await pause(page);
  eq(await ev(page,"S.block.start"),iso(0),"the next block starts today");
  const t=await page.$eval(".blk",e=>e.innerText);
  if(!/Block 1 · Week 1 of 4/.test(t))throw new Error("after ending: "+t);
});
await test("Blocks: the lighter week's workout has fewer sets than the plan",async page=>{
  await blockAt(page,iso(23));
  await startWorkout(page);
  const cut=await ev(page,"S.active.entries.map(e=>e.planned.sets)");
  const plan=await page.evaluate(async()=>{const s=await import("/js/state.js");return s.dayOf(s.S.active.dayId).ex.map(e=>e.sets);});
  if(!cut.every((n,i)=>n<plan[i]||n===1))throw new Error("sets not cut: "+cut+" vs "+plan);
  eq(await ev(page,"[S.active.block.light,S.active.entries.filter(e=>e.kind!=='activity'&&!e.planned.timed).every(e=>e.planned.rir===4)]"),[true,true]);
});
await test("Blocks: 'too easy' after a workout adds a set for the muscle it trained",async page=>{
  await startWorkout(page);
  const m=await ev(page,"S.active.entries[0].muscle");
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  await finishEarly(page);
  await page.tap('[data-confirmok]');await pause(page,600);
  if(!(await page.$('[data-sfeel="easy"]')))throw new Error("the complete sheet does not ask");
  await page.tap('[data-sfeel="easy"]');await pause(page);
  eq(await ev(page,"[S.sessions[0].feel,(e=>(e.querySelector(':scope>.hapt-in')||e).getAttribute('aria-pressed'))(document.querySelector('[data-sfeel=\"easy\"]'))]"),["easy","true"]);
  const sh=await page.evaluate(async()=>(await import("/js/engine/blocks.js")).shiftNow().shift);
  eq(sh[m],1,"one more set of "+m+" per workout");
  /* The next workout with that muscle carries it, and says so. */
  const r=await page.evaluate(async mu=>{const s=await import("/js/state.js");const a=await import("/js/ui/actions.js");
    const ex=await import("/js/data/exercises.js");
    const sp=s.split(),d=sp.days.find(x=>x.ex.some(e=>ex.muscleOf(e.name)===mu));if(!d)return null;
    (await import("/js/ui/view.js")).V.sheet=null;
    a.startDay(d.id);const e=s.S.active.entries.find(x=>x.muscle===mu);return [e.planned.sets-e.planned.plan];},m);
  eq(r,[1],"the first "+m+" exercise has one set more than the plan");
  await pause(page,300);
  await page.tap('#app .fw-pic');await pause(page,700);
  if(!/1 more than the plan/.test(await page.textContent("#sheet")))throw new Error("the exercise's sheet does not say so");
},{prefs:{autorest:false}});
await test("Phases: block 1 is stabilisation (12–20 reps, slow tempo), block 3 the goal's phase; Training says which and what comes next; a new rep range gets an estimated weight",async page=>{
  const at=async(weeksAgo)=>page.evaluate(async w=>{const st=await import("/js/state.js"),U=await import("/js/util.js"),sc=await import("/js/engine/schedule.js");
    const d=new Date(U.today()+"T00:00:00");d.setDate(d.getDate()-7*w);
    st.S.block={start:sc.weekStartOf(new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10))};st.S.profile.goal="gain";st.saveDB();
    (await import("/js/ui/render.js")).render();},weeksAgo);
  await at(0);await coach(page,"train","program");await pause(page,300);
  const c1=await page.textContent('.blk');
  if(!/Stabilisation endurance/.test(c1)||!/12–20 reps/.test(c1)||!/4-2-1-1/.test(c1)||!/Next block: Strength endurance/.test(c1))throw new Error("block 1 card: "+c1);
  await tapTab(page,"train");await pause(page,300);await page.tap('[data-startday]');await pause(page,500);await skipReady(page);
  const e1=await ev(page,"S.active.entries.filter(e=>e.planned&&e.planned.lo&&!e.planned.timed&&e.planned.lo<30).map(e=>[e.planned.lo,e.planned.hi,e.planned.tempo||''])");
  eq(e1.length>2&&e1.every(x=>x[0]>=12&&x[1]<=20&&/4-2-1-1/.test(x[2])),true,"phase 1 doses: "+JSON.stringify(e1));
  /* Last time's best set was 8 reps: the 12–20 range gets a lighter, estimated weight. */
  const rec=await page.evaluate(async()=>{const st=await import("/js/state.js"),F=await import("/js/engine/formulas.js");const e=st.S.active.entries[0];return F.recommend(e);});
  if(rec&&rec.last){if(!rec.est||!(rec.w<parseFloat(rec.last)))throw new Error("no estimate for the new range: "+JSON.stringify(rec));}
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.active=null;st.saveDB();});
  await at(9);await coach(page,"train","program");await pause(page,300);
  const c3=await page.textContent('.blk');
  if(!/Block 3/.test(c3)||!/Muscular development/.test(c3)||!/6–12 reps/.test(c3))throw new Error("block 3 card: "+c3);
});
await test("Cardio zones: Cardio & Sports opens with the stage and zones by feel; the talk test's heart rates make them bands; bad numbers are refused",async page=>{
  await tapTab(page,"train");await pause(page);
  await page.tap('[data-actsheet]');await pause(page,400);
  const c=await page.textContent('#sheet .zcard');
  if(!/Stage 1/.test(c)||!/Zone 1/.test(c)||!/talk comfortably/.test(c)||!/starting point only/.test(c))throw new Error("card: "+c);
  /* Shut to one line (3.36): ? opens it. */
  eq(await page.$eval('#sheet details.zcard',d=>d.open),false,"the card starts shut");
  await page.tap('#sheet .zcard summary');await pause(page,300);
  await page.tap('#sheet [data-zones]');await pause(page,400);
  await page.fill('#z_vt1','170');await page.fill('#z_vt2','150');await page.tap('[data-zsave="1"]');await pause(page,300);
  eq(await ev(page,"[V.sheet,S.profile.vt1]"),["zones",undefined],"VT2 below VT1 refused");
  await page.fill('#z_vt1','145');await page.fill('#z_vt2','165');await page.tap('[data-zsave="1"]');await pause(page,400);
  eq(await ev(page,"[V.sheet,S.profile.vt1,S.profile.vt2]"),["acts",145,165],"saved, back to the list");
  const rows=await page.$$eval('#sheet .zrows li .zb',a=>a.map(e=>e.textContent));
  eq(rows[0],"<145 bpm","zone 1 below VT1, as the book's example: "+JSON.stringify(rows));
});
await test("Experienced lifters choose: stabilisation is a suggestion they can skip (and take back); phase 2 pairs the bench with push-ups as a superset",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),sc=await import("/js/engine/schedule.js"),U=await import("/js/util.js"),Sp=await import("/js/data/splits.js");
    const p=st.makeProgram({id:"ss",name:"SS",days:[Sp.day("Upper",[Sp.ex("Barbell Bench Press - Medium Grip",3,6,10),Sp.ex("Bent Over Barbell Row",3,6,10)])]});p.id="ss";
    st.S.programs=[p];st.S.activeProgram="ss";st.S.profile.level="experienced";st.S.profile.goal="gain";delete st.S.profile.skipStab;st.S.profile.conds=[];
    st.S.block={start:sc.weekStartOf(U.today())};st.saveDB();(await import("/js/ui/render.js")).render();});
  await coach(page,"train","program");await pause(page,300);
  if(!(await page.$('.blk [data-skipstab="1"]')))throw new Error("no choice offered: "+(await page.textContent('.blk')));
  await page.tap('.blk [data-fold]');await pause(page,200);
  await page.tap('.blk [data-skipstab="1"]');await pause(page,300);
  eq(await page.evaluate(async()=>[(await import("/js/state.js")).S.profile.skipStab,((await import("/js/engine/blocks.js")).phaseNow()||{}).n]),[true,2],"skipped: block 1 runs strength endurance");
  await tapTab(page,"train");await pause(page,300);await page.tap('[data-startday]');await pause(page,500);await skipReady(page);
  const ex=await ev(page,"S.active.entries.map(e=>[e.name,e.grp||'',e.planned.lo,e.planned.hi])");
  eq([ex[0][0],ex[1][0],!!ex[0][1]&&ex[0][1]===ex[1][1],ex[2][1]],["Barbell Bench Press - Medium Grip","Pushups",true,""],"bench then push-ups as one superset, the row on its own: "+JSON.stringify(ex));
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.active=null;st.saveDB();(await import("/js/ui/render.js")).render();});
  await coach(page,"train","program");await pause(page,300);
  if(!(await page.$('.blk.open')))await page.tap('.blk [data-fold]');await pause(page,200);
  await page.tap('.blk [data-skipstab="0"]');await pause(page,300);
  eq(await ev(page,"S.profile.skipStab"),false,"stabilisation back");
});
await test("Compact: the block card is one line until its arrow opens it, in place; My program's phase note goes with Got it and stays gone; the change-workout sheet folds the muscles",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),sc=await import("/js/engine/schedule.js"),U=await import("/js/util.js");
    st.S.profile.level="experienced";st.S.profile.goal="gain";st.S.profile.conds=[];delete st.S.profile.skipStab;
    st.S.block={start:sc.weekStartOf(U.today())};st.saveDB();(await import("/js/ui/render.js")).render();});
  await coach(page,"train","program");await pause(page,300);
  const shut=await page.evaluate(()=>{const b=document.querySelector('.blk'),f=b.querySelector('.fold-body');return [b.classList.contains('open'),getComputedStyle(f).display,/Stabilisation endurance/.test(b.querySelector('.blk-s').textContent),/\bbook\b/i.test(b.textContent)];});
  eq(shut,[false,"none",true,false],"folded, the phase in the header, no talk of a book");
  await page.evaluate(()=>{window.__blk=document.querySelector('.blk');});
  await page.tap('.blk [data-fold]');await pause(page,250);
  eq(await page.evaluate(()=>{const b=document.querySelector('.blk');return [b===window.__blk,b.classList.contains('open'),getComputedStyle(b.querySelector('.fold-body')).display,b.querySelector('[data-fold]').getAttribute('aria-expanded')];}),[true,true,"block","true"],"opened in place");
  await page.tap('.blk [data-fold]');await pause(page,250);
  eq(await page.evaluate(()=>document.querySelector('.blk').classList.contains('open')),false,"and closed again");
  /* My program: the note, then Got it. */
  await coach(page,"train","program");await pause(page,300);
  if(!(await page.$('.bphase')))throw new Error("no phase note on My program");
  await page.tap('.bphase [data-phaseseen]');await pause(page,200);
  eq(await page.evaluate(async()=>[!!document.querySelector('.bphase'),(await import("/js/state.js")).S.phaseSeen]),[false,1],"put away for this phase");
  await page.reload();await pause(page,1000);await coach(page,"train","program");await pause(page,300);
  eq(!!(await page.$('.bphase')),false,"still away after a reload");
  /* Change workout: one line, then the muscles. */
  await page.evaluate(async()=>{const st=await import("/js/state.js"),U=await import("/js/util.js");
    const sp=st.split(),d=sp.days.find(x=>x.ex.length);
    st.S.sessions.unshift({id:"rc1",date:U.today(),day:d.id,dayName:d.name,entries:d.ex.map(e=>({name:e.name,sets:[{w:40,r:10},{w:40,r:10},{w:40,r:10}]}))});st.saveDB();
    const a=await import("/js/ui/actions.js");a.openSheet("swapday",{date:(()=>{const x=new Date(U.today()+"T00:00:00");x.setDate(x.getDate()+1);return new Date(x.getTime()-x.getTimezoneOffset()*6e4).toISOString().slice(0,10);})()});});
  await pause(page,400);
  const r=await page.evaluate(()=>{const s=document.querySelector('#sheet .rcv');if(!s)return null;return [s.classList.contains('open'),getComputedStyle(s.querySelector('.fold-body')).display,/still recovering/.test(s.querySelector('.rcv-s').textContent)];});
  eq(r,[false,"none",true],"the recovery list folded to a line");
  await page.tap('#sheet .rcv [data-fold]');await pause(page,250);
  eq(await page.evaluate(()=>document.querySelectorAll('#sheet .rcv.open li').length>0),true,"the muscles on tap");
});
/* WP-3: the question is asked on Start, in a sheet, before the workout; it used to fade out
   of the workout page above the first set, which this test measured. */
await test("Feel today: asked on Start in a sheet; Skip or an answer starts the workout, and a low answer leaves its note above nothing but the sets",async page=>{
  await tapTab(page,"train");await pause(page);await page.tap('[data-startday]');await pause(page,400);
  eq(await ev(page,"[V.sheet,!!S.active,document.querySelectorAll('#sheet [data-readygo]').length]"),["ready",false,6],"the sheet, five answers and Skip, nothing started yet");
  await page.tap('#sheet [data-readygo="0"]');await pause(page,500);
  eq(await ev(page,"[V.sheet,!!S.active,S.active.ready,document.querySelectorAll('#app .ready,#app [data-ready]').length]"),[null,true,0,0],"skipped: started, no question on the page");
  await page.evaluate(async()=>{(await import("/js/state.js")).S.active=null;const V=(await import("/js/ui/view.js")).V;V.tab="train";(await import("/js/ui/render.js")).render();});await pause(page,400);
  await page.tap('[data-startday]');await skipReady(page,4);
  eq(await ev(page,"[S.active.ready,document.querySelectorAll('#app .fw-note').length]"),[4,0]);
  await page.evaluate(async()=>{(await import("/js/state.js")).S.active=null;const V=(await import("/js/ui/view.js")).V;V.tab="train";(await import("/js/ui/render.js")).render();});await pause(page,400);
  await page.tap('[data-startday]');await skipReady(page,2);
  eq(await ev(page,"[S.active.ready,document.querySelectorAll('#app .fw-note').length]"),[2,1],"a low day: its note");
  await page.tap('#app .fw-note');await pause(page,450);eq(await page.$$eval('#sheet .readynote',a=>a.length),1,"in full in its sheet");
  /* A low answer lightens today's suggestions as before (recommend reads it). */
  eq(await ev(page,"V.draftSg"),true,"the numbers are the suggestion");
});
await test("A change of mind (owner, 4 Nov): a page dragged halfway and brought back past where it started stays, on the dock's tabs and on a plan page's, even let go with a flick",async(page,env)=>{
  const cdp=await env.ctx.newCDPSession(page);
  const T=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y}]});
  const there=async(xs,y)=>{await T("touchStart",xs[0],y);
    for(let k=1;k<xs.length;k++){const a=xs[k-1],b=xs[k];for(let i=1;i<=8;i++){await T("touchMove",a+(b-a)*i/8,y);await page.waitForTimeout(16);}}
    await T("touchEnd",0,0);await page.waitForTimeout(900);};
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.anim=true;(await import("/js/ui/render.js")).render();});
  await tapTab(page,"food");await pause(page,800);
  /* Halfway left (towards Coach), then back right past the start, quickly. */
  await there([240,110,368],650);
  eq(await ev(page,"[V.tab,document.querySelectorAll('.stillcopy').length,document.getElementById('app').style.transform||'']"),["food",0,""],"still Food, nothing left over");
  /* A plan page: My program dragged towards Programs and brought back. */
  await coach(page,"train","program");await pause(page,800);
  const y=await page.evaluate(()=>{const r=document.querySelector("#app .psec").getBoundingClientRect();return Math.round(Math.min(r.top+90,innerHeight-160));});
  await there([240,110,368],y);
  eq(await ev(page,"[V.tplan,document.querySelectorAll('.stillcopy').length]"),["program",0],"still My program");
  /* And a swipe that means it still goes. */
  await there([330,60],y);
  eq(await ev(page,"V.tplan"),"programs","a full swipe still moves on");
});
await test("Add Food (owner, 25 Dec): Scan, Describe and New food first, and New food opens the label form; the + ticks and stays, and the tick takes it back",async page=>{
  await tapTab(page,"food");await pause(page,600);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("addfood",{meal:"breakfast"});});await pause(page,700);
  eq(await page.$$eval('#sheet .fs-ways b',a=>a.map(b=>b.textContent)),["Scan","Describe","New food"],"three ways in");
  await page.evaluate(async()=>{const N=await import("/js/engine/nutrition.js");await new Promise(r=>N.loadFoods(r));const S=(await import("/js/state.js")).S;S.freq={egg:3,banana:2};(await import("/js/ui/render.js")).render();});await pause(page,300);
  const eggs=()=>page.evaluate(async()=>{const st=await import("/js/state.js"),U=await import("/js/util.js");return Object.values(st.dayRec(U.today()).meals).reduce((n,m)=>n+(m.items||[]).filter(i=>i.fid==="egg").length,0);});
  const n0=await eggs();
  await page.tap('#sheet [data-quickfood="egg"]');await pause(page,400);
  eq([await eggs()-n0,await ev(page,"V.sheet"),await page.$$eval('#sheet .afadd.on',a=>a.length)],[1,"addfood",1],"added, ticked, the list still open");
  await page.tap('#sheet [data-unadd="egg"]');await pause(page,400);
  eq([await eggs()-n0,await page.$$eval('#sheet .afadd.on',a=>a.length)],[0,0],"the tick takes it back");
  await page.tap('#sheet .fs-ways [data-manual]');await pause(page,700);
  eq(await ev(page,"V.sheet"),"manual","the label form");
});
await test("Back (owner, 4 Nov): the phone's own back swipe has already slid the page in, so the app puts it in place without a second slide; the arrow slides it, the new page held off the screen until its slide has it",async page=>{
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.anim=true;(await import("/js/ui/render.js")).render();});
  await coach(page,"food","plan");await pause(page,800);
  await planMenu(page,'[data-myfoods]');await pause(page,500);
  /* The gesture: a popstate the app's own controls did not ask for. */
  const os=await page.evaluate(()=>new Promise(res=>{window.addEventListener("popstate",()=>setTimeout(()=>{const a=document.getElementById("app");
    res([!!document.querySelector(".stillcopy"),a.getAnimations().length,a.classList.contains("pagein"),a.style.transform||""]);},0),{once:true});history.back();}));
  eq(os,[false,0,false,""],"no copy, no slide, no entrance");
  eq(await ev(page,"V.fplan"),"plan","back on the meal plan");
  await planMenu(page,'[data-myfoods]');await pause(page,500);
  /* The arrow (3.36, owner 19 Dec: "the pages bounce left and right"): no copy of the old page;
     the new one comes in from a little to the side and from clear, held clear until it does. */
  const ar=await page.evaluate(()=>new Promise(res=>{window.addEventListener("popstate",()=>setTimeout(()=>{const a=document.getElementById("app"),an=a.getAnimations()[0],k=an&&an.effect.getKeyframes();
    res([!!document.querySelector(".stillcopy"),a.style.opacity,!!k&&+k[0].opacity===0.55&&!k[0].transform]);},0),{once:true});document.querySelector('#app [data-back]').click();}));
  eq(ar,[false,"0.55",true],"the arrow: the page alone, up from part seen, in place (20 Dec: from clear it flashed)");
  await pause(page,900);
  eq(await ev(page,"[V.fplan,document.getElementById('app').style.transform||'',document.getElementById('app').style.opacity||'',document.getElementById('app').getAnimations().length,!!document.querySelector('.stillcopy')]"),["plan","","",0,false],"landed, nothing left held");
});
await test("Pictures on a swipe (owner, 4 Nov): the templates' pictures are not lazy, and as a swipe lands on Programs no frame shows the real tab with a picture on screen not yet there",async(page,env)=>{
  const cdp=await env.ctx.newCDPSession(page);
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.anim=true;(await import("/js/ui/render.js")).render();});
  await coach(page,"train","program");await pause(page,1200);
  const y=await page.evaluate(()=>{window.scrollTo(0,0);const r=document.querySelector("#app .psec").getBoundingClientRect();return Math.round(Math.min(r.top+90,innerHeight-160));});
  await page.evaluate(()=>{window.__blank=0;window.__fr=0;window.__both=0;const t0=performance.now();const f=()=>{
    /* The tab that came in and the real one never both on show: frosted, one over the other read as a flash (5 Nov). */
    const pk=document.querySelector(".stillcopy.peek"),rp=document.querySelector('#app:not(.stillcopy) [data-pswipe][data-k="psec-programs"]');
    if(pk&&rp&&getComputedStyle(rp).visibility==="visible")window.__both++;
    if(!document.querySelector(".stillcopy")){const h=innerHeight,w=innerWidth;
      for(const im of document.querySelectorAll("#app img")){const r=im.getBoundingClientRect();
        if(r.width>0&&r.bottom>0&&r.top<h&&r.right>0&&r.left<w&&!(im.complete&&im.naturalWidth>0)){window.__blank++;break;}}}
    window.__fr++;if(performance.now()-t0<2500)requestAnimationFrame(f);};requestAnimationFrame(f);});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:330,y}]});
  for(let i=1;i<=12;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:330-i*24,y}]});await page.waitForTimeout(16);}
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await page.waitForTimeout(2600);
  eq(await ev(page,"V.tplan"),"programs","landed on Programs");
  eq(await page.$$eval('#app .pcv img',a=>a.length>0&&a.every(i=>i.loading!=="lazy")),true,"the templates' pictures are not lazy");
  eq(await page.evaluate(()=>window.__blank),0,"no frame with a picture missing");
  eq(await page.evaluate(()=>window.__both),0,"never the incoming tab over the real one");
});
await test("A past workout (owner, 4 Nov): a past day with nothing logged offers Log what you did; pick the day of the program, log it on the workout screen with no clock and no rest timer, and it is saved under that date with no time",async page=>{
  await tapTab(page,"train");await pause(page,600);
  const y=await page.evaluate(async()=>{const U=await import("/js/util.js");const d=new Date(U.today()+"T12:00:00");d.setDate(d.getDate()-1);
    const iso=d.toISOString().slice(0,10);const st=await import("/js/state.js");st.S.sessions=st.S.sessions.filter(s=>s.date!==iso);
    const V=(await import("/js/ui/view.js")).V;V.tdate=iso;(await import("/js/ui/render.js")).render();return iso;});
  await pause(page,500);
  await page.tap('#app [data-logpast="'+y+'"]');await pause(page,700);
  eq(await ev(page,"V.sheet"),"pastlog","which day of the program");
  await page.tap('#sheet [data-pastday]');await pause(page,900);
  eq(await ev(page,"[S.active.date,!!S.active.past,!!document.querySelector('#sessClock'),!!document.querySelector('#app .ss-past'),!!document.querySelector('#app .ready')]"),[y,true,false,true,false],"the workout screen for that day: its date in place of the clock, no feel question");
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  eq(await ev(page,"[V.restEnd||0,S.active.entries[0].sets.length]"),[0,1],"no rest timer");
  await finishEarly(page);
  await page.tap('[data-confirmok]');await pause(page,900);
  const s=await ev(page,"(()=>{const x=S.sessions.find(s=>s.date==='"+y+"');return x?[x.activeMs,x.past===undefined,S.sessions.indexOf(x)>=0]:null;})()");
  eq(s,[0,true,true],"saved under that date, untimed");
  eq(await ev(page,"[V.fin&&V.fin.past,V.fin&&V.fin.mins]"),[true,null],"the summary shows no duration");
  eq(await page.$$eval('.wfin-stats .stat small',a=>a.map(x=>x.textContent).join("|")),"Exercises|Volume · kg|Sets","the figures, exercises not duration");
});
await test("Profile keeps the dock on the page it was opened from (3.79, owner 22 Dec), and back returns there",async page=>{
  for(const tab of ["progress","food","coach","train"]){
    await tapTab(page,tab);await pause(page,700);
    await page.evaluate(()=>document.querySelector("#app [data-prof]").click());await pause(page,700);
    eq(await ev(page,"[V.tab,[...document.querySelectorAll('nav .dock-b.on')].map(b=>b.dataset.tab).join()]"),["profile",tab],"profile opened from "+tab);
    await page.evaluate(()=>history.back());await pause(page,700);
    eq(await ev(page,"V.tab"),tab,"back");}
});
await test("What is tapped stays put (3.79, owner 22 Dec: nothing jumps, bounces or flashes): Programs' day pills, a set's steppers, the list view's rows",async page=>{
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.anim=true;(await import("/js/ui/render.js")).render();});
  /* Taps it and follows it for half a second: how far it ever was from where it was, and
     the most it moved between two moments. */
  const follow=(sel)=>page.evaluate(async sel=>{const e=document.querySelector(sel);if(!e)return {none:sel};
    e.scrollIntoView({block:"center",behavior:"instant"});await new Promise(r=>setTimeout(r,120));
    const y=()=>e.getBoundingClientRect().top,y0=y();let far=0;e.click();const t0=performance.now();
    while(performance.now()-t0<550){await new Promise(requestAnimationFrame);if(!e.isConnected)return {gone:sel};far=Math.max(far,Math.abs(y()-y0));}
    return {far:Math.round(far),end:Math.round(y()-y0)};},sel);
  await coach(page,"train","programs");await pause(page,900);
  eq(await page.$$eval('#app [data-bwcat]',a=>a.length),0,"no bodyweight section: the exercise search has it");
  for(const n of [3,6,4,0]){const r=await follow('#app [data-tpd="'+n+'"]');if(!(r.far<=2))throw new Error("day pill "+n+": "+JSON.stringify(r));}
  await page.evaluate(async()=>{const s=await import("/js/state.js"),A=await import("/js/ui/actions.js");const d=s.split().days.find(x=>x.ex.length>1);A.startDay(d.id);s.S.active.warm="done";s.S.active.ready=0;(await import("/js/ui/render.js")).render();});
  await pause(page,900);
  for(let i=0;i<3;i++){const r=await follow('#app [data-sstep="w"][data-d="1"]');if(!(r.far<=2))throw new Error("stepper "+i+": "+JSON.stringify(r));}
  /* The list: an exercise opened folds the one above it; the row stays, or glides when the
     page has nothing above to scroll away, and never goes one way and then back. */
  await page.evaluate(async()=>{(await import("/js/state.js")).S.active.view="list";(await import("/js/ui/render.js")).render();window.scrollTo(0,0);});await pause(page,700);
  const n=await page.$$eval('#app [data-lvopen]',a=>a.length),l=await follow('#app [data-lvopen="'+(n-1)+'"]');
  if(l.none||l.gone||l.far>Math.abs(l.end)+2)throw new Error("list row: "+JSON.stringify(l));
});
await test("A day gone by (3.78, owner 22 Dec): a run, then a match, then the workout, all on the same past day; each counts in recovery, in the week's cardio and in the coach's record of the day; the planned workout stays missed until it is logged",async page=>{
  const y=await page.evaluate(async()=>{const U=await import("/js/util.js"),Sc=await import("/js/engine/schedule.js"),st=await import("/js/state.js"),S=st.S;const y=Sc.addDays(U.today(),-1),wd=Sc.isoWeekday(y);
    S.sessions=[];S.programs=[];S.activeProgram=null;Object.assign(S.profile,{goal:"gain",days:3,mins:60,weight:80,wd:[wd,(wd+1)%7+1,(wd+3)%7+1]});(await import("/js/engine/plan.js")).buildPlan();S.progSince=Sc.addDays(y,-20);
    S.body=[{date:Sc.addDays(y,-9),weight:80},{date:U.today(),weight:100}];st.saveDB();const V=(await import("/js/ui/view.js")).V;V.tab="train";V.train="days";V.tdate=y;(await import("/js/ui/render.js")).render();return y;});await pause(page,500);
  const facts=()=>page.evaluate(async y=>{const S=(await import("/js/state.js")).S,st=await import("/js/state.js"),T=await import("/js/ui/views/train.js"),R=await import("/js/engine/recovery.js"),U=await import("/js/util.js"),Sc=await import("/js/engine/schedule.js");
    const m={};R.muscleStatus(st.split(),U.today()).list.forEach(x=>m[x.m]=x.pct);const p=(await import("/js/engine/dayplan.js")).planOn(st.split(),y);
    return {n:S.sessions.filter(s=>s.date===y).length,quads:m.Quads,calves:m.Calves,untimed:S.sessions.every(s=>!s.activeMs),kind:p.kind,past:S.sessions.every(s=>s.past===undefined)};},y);
  const act=async(name,min,rpe)=>{await page.tap("#sheet [data-actsheet]");await pause(page,500);eq(await page.$$eval("#sheet .actbtn-gps",a=>a.length),0,"no GPS for a day gone by");
    await page.tap('#sheet [data-quickact="'+name+'"]');await pause(page,700);eq(await ev(page,"[S.active.date,!!S.active.past,S.active.entries[0].name]"),[y,true,name]);
    await page.fill("#in_min",String(min));await page.evaluate(async r=>{(await import("/js/ui/view.js")).V.draft.rpe=r;},rpe);await page.tap("[data-logact]");await pause(page,400);await finishEarly(page);if(await page.$("[data-confirmok]")){await page.tap("[data-confirmok]");}await pause(page,800);};
  const f0=await facts();
  await page.tap('#app [data-logpast="'+y+'"]');await pause(page,500);
  eq([await page.$$eval("#sheet [data-pastday]",a=>a.length)>=3,!!(await page.$("#sheet [data-startempty]")),!!(await page.$("#sheet [data-gen]"))],[true,true,false],"the program's days, an empty one, a run or a sport");
  await act("Running",40,8);
  const f1=await facts();eq([f1.n,f1.untimed,f1.past],[1,true,true]);if(!(f1.calves<(f0.calves==null?101:f0.calves)))throw new Error("the run is not in recovery: "+JSON.stringify([f0,f1]));
  eq(await page.evaluate(async y=>{const V=(await import("/js/ui/view.js")).V,F=V.fin;V.fin=null;V.train="days";V.tdate=y;(await import("/js/ui/render.js")).render();const r=!!document.querySelector('#app .dl-left [data-pastday^="'+y+'|"]');V.fin=F;V.train="finish";(await import("/js/ui/render.js")).render();return r;},y),true,"the workout planned that day is still asked about");
  eq(await page.evaluate(()=>window&&1)&&await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,A=await import("/js/data/activities.js");const x=S.sessions[0].entries[0].sets[0];return x.kcal===A.actKcal("Running",40,8,80);}),true,"burned at the weight of that day");
  await page.tap('.wfin [data-logpast="'+y+'"]');await pause(page,500);eq(await page.$$eval("#sheet .past-had .dl-row",a=>a.length),1,"what the day holds already");
  await act("Football",60,7);
  const f2=await facts();eq(f2.n,2,"two on one day");if(!(f2.quads<f1.quads))throw new Error("the match is not in recovery: "+JSON.stringify([f1,f2]));
  eq(await page.evaluate(async y=>{const C=await import("/js/engine/cardio.js");return C.logged(y,y);},y),{eq:200,raw:100,n:2},"100 minutes, all hard, counted for two");
  await page.tap('.wfin [data-logpast="'+y+'"]');await pause(page,500);await page.tap("#sheet [data-pastday]");await pause(page,800);
  await page.fill("#in_w","60");await page.fill("#in_r","8");await page.tap("[data-logset]");await pause(page,700);await finishEarly(page);await page.tap("[data-confirmok]");await pause(page,800);
  const f3=await facts();eq([f3.n,f3.kind],[3,"done"],"and the workout");
  await page.evaluate(async y=>{const V=(await import("/js/ui/view.js")).V;V.train="days";V.fin=null;V.tdate=y;(await import("/js/ui/render.js")).render();},y);await pause(page,400);
  eq([await page.$$eval("#app .dl-also .dl-row",a=>a.length),await page.$$eval('#app [data-logpast="'+y+'"]',a=>a.length)],[2,1],"the day shows all three, and room for more");
});
await test("A launch that fails (owner, 5 Nov: only the background showed until the app was closed and opened): the app's code failing before it draws loads it again once, by itself, and keeps the error",async(page,env)=>{
  let broken=1;
  await env.ctx.route(/\/js\/app\.js(\?.*)?$/,r=>{if(broken>0){broken--;return r.fulfill({status:200,contentType:"text/javascript",body:"import {nope} from './util.js';"});}return r.continue();});
  await page.evaluate(()=>{try{sessionStorage.removeItem("bunyan:bootfix");localStorage.removeItem("bunyan:booterr");}catch(e){}});
  await page.reload();await page.waitForTimeout(9000);
  await env.ctx.unroute(/\/js\/app\.js(\?.*)?$/);
  eq(await page.evaluate(()=>[document.getElementById("app").children.length>0,!!localStorage.getItem("bunyan:booterr")]),[true,true],"drawn after one reload, the error kept");
  /* The broken load's error was the point of the test. */
  env.errs.length=0;
});
await test("Progress, second redesign (owner, 5 Nov): is it working with Apply and Undo; this week and the weeks kept; milestones; the month as a picture; each lift's own page; push-ups by reps; a chart read with a held finger; the four views swiped",async(page,env)=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S,U=await import("/js/util.js");
    const b=n=>{const d=new Date(U.today()+"T12:00:00");d.setDate(d.getDate()-n);return d.toISOString().slice(0,10);};
    S.profile.goal="lose";S.goals.kcal=2500;S.goals.c=300;
    S.body=[];for(let d=28;d>=0;d-=4)S.body.push({date:b(d),weight:90-(28-d)*0.01});
    S.sessions.unshift({id:"pu1",date:b(1),dayName:"Push",entries:[{name:"Pushups",sets:[{w:0,r:20},{w:0,r:18}]}]});
    S.sessions.push({id:"pu0",date:b(20),dayName:"Push",entries:[{name:"Pushups",sets:[{w:0,r:15}]}]});
    S.sessions.sort((x,y)=>x.date<y.date?1:-1);S.prefs.anim=true;st.saveDB();
    (await import("/js/ui/render.js")).render();});
  await tapTab(page,"progress");await pause(page,800);
  /* Is it working: a slow fat loss (0.07 kg a week), said, with the step applied and undone. */
  eq(await ev(page,"[!!document.querySelector('.pnl .pgchip.slow'),document.querySelector('.pghero [data-tradj]').getAttribute('data-tradj')]"),[true,"-150"],"slower than planned, 150 kcal less offered");
  await page.tap('.pghero [data-tradj]');await pause(page,400);
  eq(await ev(page,"[S.goals.kcal,S.goals.c]"),[2350,263],"applied: 2,350 kcal, off carbohydrate");
  await page.tap('.toast-undo');await pause(page,400);
  eq(await ev(page,"[S.goals.kcal,S.goals.c]"),[2500,300],"and undone");
  /* This week (3.64): the activity card's figure and its weeks; the week against the plan
     is Training's top row and Coach's week strip. */
  eq(await page.$$eval('.pgact .pgact-c rect.now',a=>a.length),1,"this week's bar");
  if(!/\d/.test(await page.textContent('.pgact .pgact-b.on b')))throw new Error("no figure for the weeks");
  /* Milestones and the month. */
  if(!(await page.$('.pgms .pgms-s.on')))throw new Error("no milestone drawn");
  await page.tap('[data-recap]');await pause(page,700);
  eq(await ev(page,"V.sheet"),"recap","the month opens");
  const dl=page.waitForEvent("download",{timeout:5000}).catch(()=>null);
  await page.tap('#sheet [data-recapsave]');
  const d=await dl;if(!d||!/^bunyan-\d{4}-\d{2}\.png$/.test(d.suggestedFilename()))throw new Error("the month as a picture: "+(d&&d.suggestedFilename()));
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,500);
  /* Strength: pull-ups scored by reps, a lift's own page. */
  await page.tap('[data-ptab="strength"]');await pause(page,700);
  if(!(await page.$('[data-lift="Pushups"]'))&&(await page.$('[data-pall]'))){await page.tap('[data-pall]');await pause(page,500);}
  const pu=await page.$eval('[data-lift="Pushups"] .pgex-s',e=>e.textContent);
  if(!/20\s*reps/.test(pu))throw new Error("push-ups by their reps: "+pu);
  await page.tap('[data-lift="Barbell Squat"]');await pause(page,700);
  eq(await ev(page,"[V.sheet,V.sd.name,!!document.querySelector('#sheet .pgchart'),document.querySelectorAll('#sheet .pghist .pgm').length>0]"),["lift","Barbell Squat",true,true],"its page: chart and sessions");
  /* A held finger reads the chart: the bubble shows a date and a value. */
  const box=await page.$eval('#sheet .pgchart svg',e=>{const r=e.getBoundingClientRect();return [r.left+r.width*0.8,r.top+r.height/2];});
  const cdp=await env.ctx.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:box[0],y:box[1]}]});await page.waitForTimeout(400);
  const bub=await page.evaluate(()=>{const b=document.querySelector('#sheet .pgscrub-b');return b?b.textContent:"";});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  if(!/kg/.test(bub))throw new Error("the held chart reads: "+bub);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,500);
  /* The four views swipe like the plan pages: Strength, then Body. */
  const y=await page.evaluate(()=>{const r=document.querySelector("#app .psec").getBoundingClientRect();return Math.round(Math.min(r.top+60,innerHeight-200));});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:330,y}]});
  for(let i=1;i<=12;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:330-i*24,y}]});await page.waitForTimeout(16);}
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await page.waitForTimeout(900);
  eq(await ev(page,"V.ptab"),"body","swiped from Strength to Body");
});
await test("Intensity (owner, 6 Nov): on a phone each choice's word sits in the middle of its pill, as every ticking chip does",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.haptic=true;st.saveDB();});await page.reload();await pause(page,1500);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).startActivity("Football");});await pause(page,800);
  await page.tap('#app .fw-s');await pause(page,600);
  const off=await page.evaluate(()=>[...document.querySelectorAll(".act-int > *")].map(l=>{const b=l.getBoundingClientRect(),rg=document.createRange();rg.selectNodeContents(l);const r=rg.getBoundingClientRect();
    return [l.tagName,Math.round((r.top+r.bottom)/2-(b.top+b.bottom)/2),Math.round((r.left+r.right)/2-(b.left+b.right)/2)];}));
  eq(off.length,4,"four choices");
  if(off.some(x=>x[0]!=="LABEL"))throw new Error("expected the phone's labels: "+JSON.stringify(off));
  if(off.some(x=>Math.abs(x[1])>2||Math.abs(x[2])>2))throw new Error("words off centre: "+JSON.stringify(off));
});
/* WP-3: the three chips became one line on the stage; a tap on it explains both. */
await test("Workout (owner, 6 Nov): the dose sits under the name as one line; reserve and tempo explain themselves; the tempo reads left to right in Arabic",async page=>{
  await startWorkout(page);await pause(page,900);
  /* 25 Dec: the page says the reps; reserve and tempo are one tap away, behind the drawing. */
  if(!/12–20/.test(await page.$eval("#app .fw-s",e=>e.textContent)))throw new Error("no reps under the name");
  await page.tap('#app .fw-pic');await pause(page,700);
  const line=await page.$eval("#sheet .fw-tgt",e=>e.textContent);
  if(!/3/.test(line)||!/4-2-1-1/.test(line))throw new Error("target: "+line);
  const xs=await page.evaluate(()=>{const b=document.querySelector('.fw-tgt .num[dir="ltr"]');const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);const n=w.nextNode();
    const out=[];for(let i=0;i<n.length;i++){if(n.data[i]==="-")continue;const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);out.push([n.data[i],r.getBoundingClientRect().left]);}return out;});
  for(let i=1;i<xs.length;i++)if(xs[i][1]<=xs[i-1][1])throw new Error("tempo not left to right: "+JSON.stringify(xs));
  await page.tap('#sheet .fw-tgt');await pause(page,600);
  /* 21 Dec (owner: the tempo showed one figure and its explanation another): explained with this exercise's own numbers. */
  eq(await page.$$eval("#sheet h3",a=>a.map(e=>e.textContent.replace(/\s+/g," ").trim())),["عدّات باقية فيك","التمبو 4-2-1-1"],"reserve and tempo, explained, the tempo the exercise's own");
  eq(await page.$$eval("#sheet .se-tempo .item b",a=>a.map(e=>e.textContent.replace(/\s+/g," ").trim())),["4 ث","2 ث","1 ث","1 ث"],"its four parts, each its seconds");
  if(!/3/.test(await page.$eval("#sheet .shsub",e=>e.textContent)))throw new Error("the reserve not said with its own number");
},{prefs:{autorest:false,lang:"ar"}});
/* WP-3: how you feel is asked before the workout, on Start; the page has no question. */
await test("Workout (owner, 6 Nov): how you feel is asked first, before the workout (WP-3), and the log button sits with the rest band at the thumb",async page=>{
  await startWorkout(page);await pause(page,900);
  eq(await page.evaluate(()=>document.querySelectorAll("#app [data-ready],#app .ready").length),0,"no question on the workout page");
  eq(await page.evaluate(()=>!!document.querySelector(".wkdock [data-logset]")),true,"log button in the dock");
  eq(await page.evaluate(()=>[document.documentElement.scrollHeight<=innerHeight,document.querySelector(".wkdock").getBoundingClientRect().bottom<=innerHeight]),[true,true],"one screen, nothing to scroll");
});
await test("Workout (owner, 6 Nov): last time's reps from an older range open inside today's range, with last time in the set's sheet",async page=>{
  await startWorkout(page);await pause(page,900);
  const r=+await page.$eval("#in_r",e=>e.value);
  if(r<12||r>20)throw new Error("draft reps outside 12–20: "+r);
  await setSheet(page,0);await pause(page,200);
  const all=await page.$eval("#sheet",e=>e.textContent);
  if(!/Last time.*60 kg × 8/.test(all))throw new Error("no Last time line");
});
await test("Workout: a record set says so with the gold star, and the finish screen carries it with the drawing behind the tick",async page=>{
  await startWorkout(page);await pause(page,900);
  await page.fill('#in_w','62.5');await page.fill('#in_r','10');await page.tap('[data-logset]');await pause(page,300);
  eq(await page.evaluate(()=>!!document.querySelector(".toast.rec .toast-star")),true,"the record toast");
  await pause(page,900);
  await finishEarly(page);await page.tap('[data-confirmok]');await pause(page,900);
  eq(await page.evaluate(()=>[!!document.querySelector(".wfin-hd .wfin-art"),!!document.querySelector(".wfin-rec .toast-star")]),[true,true]);
},{prefs:{autorest:false}});
await test("Blocks: answering again takes the answer back",async page=>{
  await startWorkout(page);
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  await finishEarly(page);
  await page.tap('[data-confirmok]');await pause(page,600);
  await page.tap('[data-sfeel="much"]');await pause(page);
  await page.tap('[data-sfeel="much"]');await pause(page);
  eq(await ev(page,"S.sessions[0].feel===undefined"),true);
},{prefs:{autorest:false}});
await test("Blocks: turned off in Settings, no block, no card, the plan's own effort",async page=>{
  await blockAt(page,iso(15));
  await tapTab(page,"settings");await pause(page);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("set_training");});await pause(page);
  await page.tap('[data-toggle="noblocks"]');await pause(page);
  eq(await ev(page,"[S.prefs.noblocks,S.block===undefined]"),[true,true],"off, and the block forgotten");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page);
  await tapTab(page,"train");await pause(page);
  if(await page.$(".blk"))throw new Error("a block card while off");
  await page.tap("[data-startday]");await pause(page,400);await skipReady(page);
  eq(await ev(page,"[S.block===undefined,S.active.block===undefined]"),[true,true],"no block started");
});
await test("Blocks: a program with its own weeks keeps them, with no block on top",async page=>{
  const r=await page.evaluate(async()=>{const s=await import("/js/state.js");const b=await import("/js/engine/blocks.js");
    const on1=b.blocksOn();const sp=s.split();sp.days.find(d=>d.ex.length).ex[0].wk=[1,4];const on2=b.blocksOn();delete sp.days.find(d=>d.ex.length).ex[0].wk;return [on1,on2];});
  eq(r,[true,false]);
});
/* ---- movement patterns (js/data/movement.js) ---- */
const mv=(page,names)=>page.evaluate(async ns=>{const ex=await import("/js/data/exercises.js");return ns.map(n=>ex.movementOfEx(n));},names);
await test("Movement: Replace lists what trains the same thing first, set apart",async page=>{
  await startWorkout(page);
  const cur=await ev(page,"S.active.entries[0].name");
  await menu(page,'[data-swap]');await pause(page,500);
  const h=await page.$eval('#sheet .pksame-h',e=>e.innerText);
  if(!/Trains the same thing/i.test(h))throw new Error("heading: "+h);
  const same=await page.$$eval('#sheet .pksame [data-pickex]',a=>a.map(b=>b.getAttribute("data-pickex")));
  if(!same.length)throw new Error("nothing in the same-movement group");
  const want=(await mv(page,[cur]))[0];
  eq((await mv(page,same)).every(m=>m===want),true,"every one is a "+want);
  if(same.indexOf(cur)>=0)throw new Error("the exercise is its own alternative");
  /* A search is a search: the group steps aside. */
  await page.fill('#exq','curl');await pause(page,500);
  eq(await page.$('#sheet .pksame'),null,"no group while searching");
},{prefs:{autorest:false}});
await test("Movement: pain opens Replace on the same movement, loaded another way",async page=>{
  await startWorkout(page);
  const cur=await ev(page,"S.active.entries[0].name");
  await page.tap('[data-sessmore]');await pause(page);await page.tap('#sheet [data-hurt]');await pause(page);await page.tap('[data-hurtdo="swap"]');await pause(page,500);
  const h=await page.$eval('#sheet .pksame-h',e=>e.innerText);
  if(!/loaded another way/i.test(h))throw new Error("heading: "+h);
  const r=await page.evaluate(async c=>{const ex=await import("/js/data/exercises.js");
    const first=document.querySelector('#sheet .pksame [data-pickex]').getAttribute("data-pickex");
    const e0=(ex.EXDB[c]||{}).e,e1=(ex.EXDB[first]||{}).e;
    const others=[...document.querySelectorAll('#sheet .pksame [data-pickex]')].some(b=>(ex.EXDB[b.getAttribute("data-pickex")]||{}).e!==e0);
    return [ex.movementOfEx(first)===ex.movementOfEx(c),!others||e1!==e0];},cur);
  eq(r,[true,true],"same movement, and other equipment first where there is any");
  eq(await ev(page,"S.active.entries[0].pain"),true,"the pain is still noted");
},{prefs:{autorest:false}});
await test("Movement: kit you don't have is offered as the same movement on what you do",async page=>{
  await page.evaluate(async()=>{const s=await import("/js/state.js");s.S.gear=["Dumbbell"];s.saveDB();});
  await startWorkout(page);
  const r=await page.evaluate(async()=>{const s=(await import("/js/state.js")).S;const ex=await import("/js/data/exercises.js");
    const need=s.active.entries.filter(e=>e.kind!=="activity"&&!ex.pickable(e.name));
    return need.map(e=>[e.altWhy,!!e.alt&&ex.movementOfEx(e.alt)===ex.movementOfEx(e.name),!!e.alt&&ex.pickable(e.alt)]);});
  if(!r.length)throw new Error("the day needs nothing the person lacks: the test proves nothing");
  const offered=r.filter(x=>x[0]==="gear");
  if(!offered.length)throw new Error("nothing offered: "+JSON.stringify(r));
  eq(offered.every(x=>x[1]&&x[2]),true,"same movement, on kit they have");
  const i=await ev(page,"S.active.entries.findIndex(e=>e.altWhy==='gear')");
  await page.evaluate(async i=>{(await import("/js/ui/workout.js")).jumpTo(i);},i);await pause(page,400);
  if(!/Don't have the kit\?/.test((await page.tap('#app .fw-note'),await pause(page,450),await page.$eval('#sheet .exalt',e=>e.innerText))))throw new Error("no offer in the logger");
});
await test("Movement: the exercise sheet says what movement it is",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Romanian Deadlift"});});await pause(page,400);
  const t=await page.$eval('.exd-facts .wide',e=>e.innerText);
  if(!/Movement/i.test(t)||!/Hinge/.test(t))throw new Error("facts: "+t);
});
await test("Movement: the plan builder's stand-ins keep the movement",async page=>{
  const r=await page.evaluate(async()=>{const pl=await import("/js/engine/plan.js");const ex=await import("/js/data/exercises.js");
    const cases=[["Barbell Squat",["Dumbbell"]],["Barbell Bench Press - Medium Grip",["Dumbbell"]],["Bent Over Barbell Row",["Dumbbell"]],["Pullups",["Cable"]],["Standing Military Press",["Dumbbell"]]];
    return cases.map(([n,g])=>{const s=pl.standIn(n,g,[]);return [n,s,!!s&&ex.movementOfEx(s)===ex.movementOfEx(n)];});});
  const bad=r.filter(x=>!x[2]);
  if(bad.length)throw new Error("lost the movement or found none: "+JSON.stringify(bad));
  const knee=await page.evaluate(async()=>{const pl=await import("/js/engine/plan.js");return pl.standIn("Freehand Jump Squat",[],["knee"]);});
  if(knee&&/Jump|Hop|Bound/i.test(knee))throw new Error("a sore knee was given another jump: "+knee);
});
/* Pain is logged, never advised on (js/knowledge/scope.js); asked what it is, the
   answer is who to see, and what in the next workout loads the area — the plan's
   data, not a treatment. */
await test("Movement: pain said is offered the recovery log and no advice; asked about, it is referred, with what loads the area",async page=>{
  await openChat(page,"today");
  await page.fill('#chatq',"my knee hurts");await page.press('#chatq','Enter');await pause(page,400);
  let a=await page.evaluate(()=>{const x=(document.querySelectorAll(".chat-more").forEach(d=>d.open=true),[...document.querySelectorAll(".chat-a")].pop());return x?x.innerText:"";});
  if(!/recovery log/.test(a)||/stop|rest it|ice|stretch|should/i.test(a.replace(/recovery log\?/,"")))throw new Error("pain said: "+a);
  eq(await page.$$eval('#cpanel .chat-x.live .chat-acts button',b=>b.map(x=>x.dataset.sheet||(x.dataset.chatsay!=null?"swap":""))),["recovery","swap"],
    "the recovery log, and the offer to swap out what loads it (batch 3), nothing else");
  await page.fill('#chatq',"why does my knee hurt?");await page.press('#chatq','Enter');await pause(page,400);
  a=await page.evaluate(()=>{const x=(document.querySelectorAll(".chat-more").forEach(d=>d.open=true),[...document.querySelectorAll(".chat-a")].pop());return x?x.innerText:"";});
  if(!/physio or a doctor, not me/.test(a)||!/load the knee|loads the knee/.test(a))throw new Error("pain asked: "+a);
  await page.fill('#chatq',"ركبتي بتوجعني");await page.press('#chatq','Enter');await pause(page,400);
  eq(await ev(page,"S.chat[S.chat.length-1].id"),"situation","Arabic: the same");
});
/* ---- state with a schema (js/schema.js) ---- */
await test("Schema: a backup from a newer version of the app is refused, and says why",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("restore");});await pause(page);
  await page.fill('#rs','{"v":99,"profile":{},"sessions":[]}');await page.tap('[data-dorestore]');await pause(page);
  eq(await ev(page,"V.sheet"),"restore","nothing replaced");
  if(!/newer version/.test(await page.textContent(".toast")))throw new Error("no reason given");
  await page.fill('#rs','{"prefs":{},"sessions":{"a":1}}');await page.tap('[data-dorestore]');await pause(page);
  if(!/damaged/.test(await page.textContent(".toast")))throw new Error("a damaged backup is not called damaged");
});
await test("Schema: a damaged workout in a backup is left out, and the confirm says so",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("restore");});await pause(page);
  const bk={v:3,profile:{age:30},prefs:{lang:"en",splash:false,anim:false},sessions:[{id:"a",date:"2026-10-01",entries:[{name:"Pullups",sets:[{w:0,r:8}]}]},{id:"b",date:7,entries:"x"}],days:{}};
  await page.fill('#rs',JSON.stringify(bk));await page.tap('[data-dorestore]');await pause(page);
  const body=await page.textContent("#sheet");
  if(!/1 workouts/.test(body)||!/1 damaged workout is left out/.test(body))throw new Error("confirm: "+body.slice(0,300));
  await page.tap('[data-confirmok]');await pause(page,1000);
  eq(await ev(page,"[S.sessions.length,S.sessions[0].id,S.v]"),[1,"a",3],"restored, without the damaged one, at the current version");
});
await test("Schema: an old profile (v1 splits) opens as programs you own and is saved as v3",async page=>{
  eq(await ev(page,"[S.v,S.programs.length>=1,!!S.activeProgram,'splits' in S,'currentSplit' in S]"),[3,true,true,false,false]);
  eq(await ev(page,"S.programs.find(p=>p.id===S.activeProgram).days[0].id"),"keep1","the day ids history is keyed on are kept");
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem("bunyan:db:me")).v);
  eq(stored,3,"and saved that way");
},{db:(()=>{const d=seed();delete d.v;delete d.programs;delete d.activeProgram;delete d.userSplits;
  d.splits=[{id:"ppl",name:"Push Pull Legs",days:[{id:"keep1",name:"Push",ex:[{id:"e1",name:"Pushups",sets:3,lo:8,hi:12}]}]}];d.currentSplit="ppl";return d;})()});
/* ---- the Coach chat and Profile redesign (js/ui/views/chat.js, js/ui/settings.js) ---- */
const sheet=async(page,name)=>{await page.evaluate(async n=>{(await import("/js/ui/actions.js")).openSheet(n);},name);await pause(page);};
/* The floating Coach opens on a short line and three questions for where it was opened
   (the tall list of twelve is gone); the field sits under the conversation. */
await test("Coach chat: the panel opens on three questions for where it was opened; a typed question is cleared once answered, and the answer names its subject",async page=>{
  await openChat(page);
  /* C-8: what is live first (today's workout, food behind after 2 pm), then the page's own;
     no "balanced?" while the seeded profile's lead is a lighter week. Any hour of the day. */
  const cq=await page.$$eval('#cpanel .cp-sug [data-chatq]',a=>a.map(b=>b.dataset.chatq));
  eq([cq.length,cq[0],cq.includes("balance"),cq.every(x=>["today","eat","week","track","plan"].includes(x))],[3,"today",false,true],"Coach's questions, live first: "+JSON.stringify(cq));
  const f=await page.evaluate(()=>{const b=document.getElementById("cpB").getBoundingClientRect(),f=document.querySelector(".cp-f").getBoundingClientRect();return f.top>=b.bottom-1;});
  eq(f,true,"the field is under the conversation, never over it");
  await page.fill('#chatq','how much protein do I need');await page.press('#chatq','Enter');await pause(page,400);
  eq(await page.$eval('#chatq',e=>e.value),"","the box is empty once the question is answered");
  eq(await page.evaluate(()=>[...document.querySelectorAll(".chat-a .chat-at")].pop().textContent),"Protein","the answer names its subject");
  eq(await page.$$eval('#cpanel .cp-sug',a=>a.length),0,"the opening questions give way to the conversation");
  if(!(await page.$('#cpanel .chat-next .chat-chips [data-chatq]')))throw new Error("nothing offered to ask next");
  /* Opened from Food, it offers food questions. */
  await page.tap('.cp [data-coachclose]');await pause(page,400);
  await page.evaluate(async()=>{(await import("/js/state.js")).S.chat=[];});
  await pause(page,600);
  await tapTab(page,"food");await pause(page,300);
  await page.tap('#cfab .cfab');await pause(page,400);
  /* Food's own three; "eat" put first when food is behind after 2 pm, and last week's
     check-in ("week") in place of one in the week's first two days: any day, any hour. */
  const fq=await page.$$eval('#cpanel .cp-sug [data-chatq]',a=>a.map(b=>b.dataset.chatq));
  eq([fq.length,fq.includes("rest"),fq.every(x=>["eat","protein","rest","week"].includes(x))],[3,true,true],"Food's questions: "+JSON.stringify(fq));
});
await test("Search sheets: typing, then the first tap on a result's + adds it (the title coming back used to push the list down under the finger)",async page=>{
  await tapTab(page,"food");await pause(page,300);
  await page.tap('#app .btn:has-text("Add Food")');await pause(page,500);
  await page.tap('#fq');await page.fill('#fq','egg');await pause(page,600);
  await page.tap('#sheet [data-quickfood="egg"]');await pause(page,500);
  eq(await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,U=await import("/js/util.js");const r=S.days[U.today()];return r&&r.meals&&Object.values(r.meals).some(m=>(m.items||[]).some(i=>i.fid==="egg"));}),true,"the egg is logged on the first tap");
});
await test("Weigh-in: with a weight on record, the figure starts from it and can be typed, not only stepped in tenths",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("weigh");});await pause(page,300);
  eq(await page.$eval('#in_bw',e=>e.value),"84","from the last weight");
  await page.fill('#in_bw','79.6');await page.tap('[data-saveweight]');await pause(page,300);
  eq(await ev(page,"S.body[S.body.length-1].weight"),79.6,"typed, saved");
});
await test("Audit: the equipment and favourites sheets in Arabic; the water glasses wide enough to tap; the assessment says which figure is out of range",async page=>{
  await page.evaluate(async()=>{(await import("/js/state.js")).S.prefs.lang="ar";(await import("/js/ui/render.js")).render();});await pause(page,300);
  for(const sh of ["gear","likes"]){
    await page.evaluate(async s=>{(await import("/js/ui/actions.js")).openSheet(s);},sh);await pause(page,300);
    const en=await page.evaluate(()=>(document.querySelector("#sheet").innerText.match(/[A-Za-z]{3,}/g)||[]));
    eq(en,[],sh+": no English left");
    await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,300);}
  await page.evaluate(async()=>{(await import("/js/state.js")).S.prefs.lang="en";const V=(await import("/js/ui/view.js")).V;V.tab="food";V.meal=null;(await import("/js/ui/render.js")).render();});await pause(page,400);
  await page.tap('.fs-wb');await pause(page,500);
  const g=await page.$$eval('#sheet .fglass',a=>a.map(e=>e.getBoundingClientRect().width));
  if(!g.length||Math.min(...g)<18)throw new Error("a glass too narrow to tap: "+g);
  await page.tap('#sheet .x[data-close]');await pause(page,500);
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,V=(await import("/js/ui/view.js")).V;S.onboarded=false;V.assess=true;V.asd=null;(await import("/js/ui/render.js")).render();});await pause(page,400);
  await page.tap('#app [data-asnext]');await pause(page,300);
  /* 3.45: each figure its own screen. */
  await asTo(page,"sex");await page.fill('#as_age','30');await page.tap('#app [data-asnext]');await pause(page,300);
  await page.fill('#as_height','30');
  await page.evaluate(()=>document.getElementById("as_height").dispatchEvent(new Event("change",{bubbles:true})));
  await page.tap('#app [data-asnext]');await pause(page,300);
  /* Said under the fields since WP-6, not in a toast. */
  eq(await page.$eval('#as_err',e=>e.textContent.trim()),"Height: 120 to 230 cm.","the figure out of range, and its range");
  eq([await page.$('.toast'),await page.$eval('#as_height',e=>e.getAttribute("aria-invalid"))],[null,"true"],"no toast; the height field marked");
});
await test("Settings: every choice in sight, switches that say their state, a tap sets the value; no drop-down anywhere",async page=>{
  await sheet(page,"set_training");
  /* With haptics on the row is a label around the native switch, which says its own state. */
  const sw=()=>page.$eval('[data-toggle="nowarm"]',e=>{const i=e.querySelector(":scope>.hapt-in");return i?["switch",String(i.checked)]:[e.getAttribute("role"),e.getAttribute("aria-checked")];});
  eq(await sw(),["switch","false"],"warm-up is off in the seed, and says so");
  await page.tap('[data-toggle="nowarm"]');await pause(page);
  eq([await sw(),await ev(page,"S.prefs.nowarm")],[["switch","true"],false],"one tap on the row turns it on");
  for(const [sel,expr,want] of [['[data-setprog="aggressive"]',"S.profile.prog","aggressive"],['[data-setrpe="every"]',"S.prefs.rpe","every"],
    ['[data-setwarn="15"]',"S.prefs.warn",15],['[data-setdb="total"]',"S.prefs.dbLoad","total"]]){
    await page.tap(sel);await pause(page,200);eq(await ev(page,expr),want,sel);}
  eq(await page.$eval('[data-setprog="aggressive"]',e=>e.getAttribute("aria-pressed")),"true","the chosen one is marked");
  await sheet(page,"set_units");
  await page.tap('[data-setunit="lb"]');await pause(page,200);
  eq(await ev(page,"S.prefs.unit"),"lb","units");await sheet(page,"set_lang");
  await page.tap('[data-setlang="ar"]');await pause(page,300);
  eq(await ev(page,"[S.prefs.lang,document.documentElement.dir]"),["ar","rtl"],"Arabic, right to left");
  await page.tap('[data-setlang="en"]');await pause(page,300);
  eq(await ev(page,"S.prefs.lang"),"en","and back");
  for(const n of ["set_you","set_training","set_app","set_units","set_lang","set_week","set_remind","set_profiles","set_data","backup","share","about"]){
    await sheet(page,n);eq(await page.$$eval('#sheet select',a=>a.length),0,"no drop-down in "+n);}
});
await test("You: sex, activity and goal wait for Save, with the numbers; closing without it changes nothing",async page=>{
  await sheet(page,"set_you");
  await page.tap('[data-ypick="p_sex|f"]');await pause(page,200);
  await page.tap('[data-ypick="p_act|1.725"]');await pause(page,200);
  await page.tap('[data-ypick="p_goal|lose"]');await pause(page,200);
  eq(await ev(page,"[S.profile.sex,S.profile.activity,S.profile.goal]"),["m",1.4,"gain"],"nothing yet");
  eq(await page.$eval('[data-ypick="p_act|1.725"]',e=>e.getAttribute("aria-checked")),"true","the pick is shown");
  await page.fill('#p_age','41');
  await page.tap('[data-saveyou]');await pause(page);
  eq(await ev(page,"[S.profile.sex,S.profile.activity,S.profile.goal,S.profile.age]"),["f",1.725,"lose",41],"saved together");
  await sheet(page,"set_you");await page.tap('[data-ypick="p_sex|m"]');await pause(page,200);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page);
  eq(await ev(page,"S.profile.sex"),"f","closed without Save: unchanged");
});
await test("Backup: what it holds, counted; the raw text folded away until asked for",async page=>{
  await sheet(page,"backup");
  const n=await ev(page,"S.sessions.length");
  eq(await page.$eval('.bk-holds b',e=>e.textContent),String(n),"workouts counted");
  eq(await page.$eval('details.adv',e=>e.open),false,"folded");
  eq(await page.$eval('#bk',e=>e.checkVisibility()),false,"no text on screen");
  await page.tap('details.adv summary');await pause(page,200);
  eq(await page.$eval('#bk',e=>e.checkVisibility()),true,"shown when asked for");
  await sheet(page,"set_data");
  eq(await page.$eval('[data-wipe]',e=>!e.closest('.sg-list').querySelector('[data-export]')),true,"Delete everything is apart from the safe rows");
});
await test("Profile: a summary page; every row opens its sheet; the backup row warns when there is none; About holds the small print",async page=>{
  await tapTab(page,"profile");await pause(page);
  /* The name every profile starts with ("Me") is offered to be set; a real one is shown. */
  const nm=await ev(page,"(Object.assign({},JSON.parse(localStorage.getItem('bunyan:profiles'))[0])).name");
  if(!nm||nm==="Me")eq(await page.$eval('.pid .pid-name',e=>e.textContent),"Add your name","the default name: an offer to set one");
  else eq(await page.$eval('.pid .pid-n',e=>e.textContent),nm,"the name");
  const rem=()=>page.$eval('#app [data-sheet="set_remind"] .srow-s',e=>e.textContent);
  eq(await rem(),"Not set yet","reminders are on this page (owner, 26 Dec), and claim nothing before they are in the calendar");
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.remind={3:{on:true,at:"18:30"}};(await import("/js/ui/render.js")).render();});eq(await rem(),"Not set yet","a day chosen, not yet added");
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,r={};for(let i=1;i<8;i++)r[i]={on:i===1||i===4,at:"18:30"};S.prefs.remind=r;(await import("/js/ui/render.js")).render();});
  eq((await rem()).split(", ").sort(),["Mon","Thu"],"added: its days");
  eq(await page.$$eval("#app .pnls>section",a=>a.every(e=>e.matches(".pnl")&&getComputedStyle(e).borderTopWidth==="1px")),true,"each subject on its panel");
  await page.tap('.dhead [data-pset]');await pause(page,400);
  eq([await page.$('#app [data-sheet="set_remind"]'),await page.$$eval("#app .pnls>.pnl .sg-h",a=>a.length)],[null,5],"in one place only; Settings' five groups, each on its panel");
  for(const s of ["set_you","set_training","set_app","set_units","set_lang","set_week","set_profiles","set_data","about"])
    if(!(await page.$('#app [data-sheet="'+s+'"]')))throw new Error("no way to "+s);
  if(!(await page.$('#app [data-sheet="set_data"] .gtile.warn')))throw new Error("never backed up, and no warning");
  await page.tap('#app [data-sheet="about"]');await pause(page);
  if(!/Epley/.test(await page.$eval('#sheet',e=>e.innerText)))throw new Error("About lacks the formulas note");
});
/* ---- the chat answers in the language it is asked in, and knows more (js/ui/views/chat.js) ---- */
/* A day with a plan: breakfast eaten, three meals still to go, all from the food list. */
function planned(){
  const db=seed(),pi=(n,fid,g,kcal,p,c,f)=>({n,fid,grams:g,label:g+" g",kcal,p,c,f});
  db.mealSlots=[{id:"Breakfast",plan:[pi("Eggs","egg",100,143,12.6,0.7,9.5)]},
    {id:"Lunch",plan:[pi("Chicken Breast, Grilled","chicken_breast_ck",150,248,46,0,5.4),pi("White Rice, Cooked","rice_ck",200,260,5.4,56,0.6)]},
    {id:"Snack",plan:[pi("Greek Yogurt","greek_yog",170,100,17,6,0.7)]},
    {id:"Dinner",plan:[pi("Lentils, Cooked","lentils",200,232,18,40,0.8)]}];
  db.days[iso(0)]={meals:{Breakfast:{done:true,items:[pi("Eggs","egg",100,143,12.6,0.7,9.5)]}}};
  return db;}
const lastX=page=>page.evaluate(()=>{const x=[...document.querySelectorAll(".chat-x")].pop();
  return {lang:x.getAttribute("lang"),dir:x.getAttribute("dir"),a:(x.querySelectorAll(".chat-more").forEach(d=>d.open=true),x.querySelector(".chat-a").innerText)};});
async function chatAsk(page,q){await page.fill('#chatq',q);await page.press('#chatq','Enter');await pause(page,400);return lastX(page);}
await test("Coach chat: what to ask next is a list after the first answer, then one slim row that keeps the conversation's room",async page=>{
  await openChat(page);
  await chatAsk(page,"how much protein do I need");
  eq(await page.$$eval('#cpanel .chat-next',a=>a.map(d=>[d.classList.contains("slim"),!!d.querySelector(".chat-next-h")])),[[false,true]],"first: the list under its heading");
  await chatAsk(page,"what should I eat now");
  const r=await page.evaluate(()=>{const d=document.querySelector("#cpanel .chat-next"),c=d.querySelector(".chat-chips"),b=[...c.children];
    return [d.classList.contains("slim"),!!d.querySelector(".chat-next-h"),d.getAttribute("aria-label"),new Set(b.map(x=>Math.round(x.getBoundingClientRect().top))).size,b.length>0];});
  eq(r,[true,false,"Ask next",1,true],"then: one row, named for a screen reader");
});
await test("Coach chat: asked in Arabic in the English app, it answers in Arabic, and what it offers next is Arabic too; asked in English in the Arabic app, English",async page=>{
  await openChat(page);
  let r=await chatAsk(page,"بينش بريس كام؟");
  eq([await ev(page,"S.chat[S.chat.length-1].id"),r.lang,r.dir],["weights","ar","rtl"],"a misspelt bench press in Arabic: the weights, in Arabic");
  if(!/بنش برس/.test(r.a)||/Squat|سكوات/.test(r.a))throw new Error("not the bench press alone: "+r.a);
  const chips=await page.$$eval('.chat-next [data-chatq]',a=>a.map(b=>[b.dataset.chatl,/[؀-ۿ]/.test(b.textContent)]));
  if(!chips.length||chips.some(c=>c[0]!=="ar"||!c[1]))throw new Error("the next questions are not Arabic: "+JSON.stringify(chips));
  await page.tap('.chat-next [data-chatq]');await pause(page,400);
  eq((await lastX(page)).lang,"ar","a tap on one keeps to Arabic");
  r=await chatAsk(page,"3ayez akol eh delwa2ty");
  eq([await ev(page,"S.chat[S.chat.length-1].id"),r.lang],["eat","ar"],"Arabic in Latin letters is Arabic");
  r=await chatAsk(page,"what should I eat");
  eq([r.lang,/[؀-ۿ]/.test(r.a)],["en",false],"and English again is English");
  eq(await ev(page,"S.prefs.lang"),"en","the app's own language is untouched");
});
await test("Coach chat: in the Arabic app, an English question gets an English answer",async page=>{
  await openChat(page);
  const r=await chatAsk(page,"how much protein do I need");
  eq([await ev(page,"S.chat[S.chat.length-1].id"),r.lang,r.dir],["protein","en","ltr"],"English");
  if(/[؀-ۿ]/.test(r.a))throw new Error("Arabic in the answer: "+r.a);
  eq(await ev(page,"[S.prefs.lang,document.documentElement.dir]"),["ar","rtl"],"the app stays Arabic");
},{prefs:{lang:"ar"}});
await test("Coach chat: the rest of today from the plan, swaps with the same macros that are never the same food, and what is in a food",async page=>{
  await openChat(page);
  let r=await chatAsk(page,"What should I eat for the rest of the day?");
  eq(await ev(page,"S.chat[S.chat.length-1].id"),"rest","the rest of the day");
  for(const m of ["Lunch","Snack","Dinner"])if(r.a.indexOf(m)<0)throw new Error(m+" is missing: "+r.a);
  if(/Breakfast/.test(r.a))throw new Error("breakfast is already eaten: "+r.a);
  if(!/Lentils, Cooked/.test(r.a)||/Cooked, /.test(r.a))throw new Error("foods run together: "+r.a);
  r=await chatAsk(page,"Is there other food options u can provide with same macros");
  eq(await ev(page,"S.chat[S.chat.length-1].id"),"swap","swaps");
  const rows=r.a.split("\n").filter(x=>x.indexOf("→")>0);
  if(rows.length<2)throw new Error("no swaps: "+r.a);
  for(const x of rows){const [from,to]=x.split("→"),w=from.trim().split(/[ ,]/)[0].toLowerCase();
    if(to.toLowerCase().indexOf(w)>=0)throw new Error("swapped for itself: "+x);
    if(to.split("·").length<2)throw new Error("fewer than two choices: "+x);}
  r=await chatAsk(page,"how much protein in eggs");
  eq(await ev(page,"S.chat[S.chat.length-1].id"),"foodinfo","what is in a food");
  if(!/Eggs.*6\.3 g protein/.test(r.a)||!/Per 100 g/.test(r.a))throw new Error("egg facts: "+r.a);
  r=await chatAsk(page,"كام بروتين في البيض");
  eq([await ev(page,"S.chat[S.chat.length-1].id"),r.lang],["foodinfo","ar"],"the same, asked in Arabic");
  if(!/بيض/.test(r.a)||!/6\.3 جم بروتين/.test(r.a))throw new Error("Arabic egg facts: "+r.a);
},{db:planned()});
await test("Coach chat: tomorrow's workout and how the last one went",async page=>{
  await openChat(page);
  let r=await chatAsk(page,"what do I train tomorrow");
  eq(await ev(page,"S.chat[S.chat.length-1].id"),"tomorrow","tomorrow");
  if(!/Tomorrow/.test(r.a))throw new Error(r.a);
  r=await chatAsk(page,"how did my last workout go");
  eq(await ev(page,"S.chat[S.chat.length-1].id"),"last","the last workout");
  if(!/Bench Press: 60 kg × 8/.test(r.a)||!/[\d,]+ kg lifted in all/.test(r.a))throw new Error(r.a);
  if(!(await page.$('.chat-acts [data-openday]')))throw new Error("no way to the session");
});
/* ---- the new look: the top of Training, capsule bars (views/home.js, views/progress.js) ---- */
await test("Training: no bell (the dock's Coach tab is that, with its dot); the initial opens Profile",async page=>{
  await tapTab(page,"train");await pause(page);
  const n=await ev(page,"V.advice");
  eq(await page.$$eval('.hacts [data-csec]',a=>a.length),0,"no second way to the Coach page");
  eq(await page.$eval('nav .dock-b[data-tab="coach"]',e=>e.classList.contains("advice")),n>0,"the dock's Coach tab carries the dot when there is something");
  await tapTab(page,"train");await pause(page);
  await page.tap('.hacts .havatar');await pause(page,400);
  eq(await ev(page,"V.tab"),"profile","the initial opens Profile");
  eq(await page.$$eval("nav .dock-b",a=>a.map(b=>b.dataset.tab)),["train","food","coach","progress"],"Profile is not on the dock");
  eq(await page.$eval("nav .dock-b.on",e=>e.dataset.tab),"train","Training stays lit under Profile");
  await page.tap('#app [data-back]');await pause(page,500);
  eq(await ev(page,"V.tab"),"train","back returns to Training");
});
await test("Profile picture: both choices in sight; a photo from the phone shows on Training and Profile, across a reload; the initial comes back",async page=>{
  await tapTab(page,"profile");await pause(page,400);
  await page.tap('.pid-av');await pause(page,500);
  eq(await ev(page,"V.sheet"),"set_avatar","the picture opens its sheet");
  eq(await page.$$eval('#sheet .avopt',a=>a.map(x=>[x.classList.contains("on"),!!x.querySelector('input[type=file][accept="image/*"]'),!!x.dataset.avinit])),
    [[false,true,false],[true,false,true]],"upload a photo, and the initial (in use)");
  /* 3.44 (owner, 21 Dec): a photo chosen is placed in its circle first; Cancel keeps what was. */
  await page.setInputFiles('#av_file',new URL("../icon-180.png",import.meta.url).pathname);
  for(let i=0;i<20&&!(await page.$('#sheet .avcrop-f'));i++)await pause(page,150);
  eq(await page.evaluate(()=>[!!document.querySelector('#sheet .avcrop-f .avcrop-img'),!!document.getElementById('av_zoom'),!!document.querySelector('#sheet [data-avsave]')]),[true,true,true],"placed first: the photo in its circle, a zoom, Save");
  await page.tap('#sheet [data-avcancel]');await pause(page,400);
  eq(await ev(page,"[!!S.profile.photo,!!document.querySelector('#sheet .avopts')]"),[false,true],"Cancel: nothing kept, the two choices back");
  await page.setInputFiles('#av_file',new URL("../icon-180.png",import.meta.url).pathname);
  for(let i=0;i<20&&!(await page.$('#sheet .avcrop-f'));i++)await pause(page,150);
  await page.$eval('#av_zoom',e=>{e.value="2";e.dispatchEvent(new Event("input",{bubbles:true}));});
  const f=await page.$eval('#sheet .avcrop-f',e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width};});
  await page.mouse.move(f.x,f.y);await page.mouse.down();await page.mouse.move(f.x+f.w*0.2,f.y-f.w*0.1,{steps:5});await page.mouse.up();
  const cs=await page.evaluate(async()=>(await import("/js/ui/avcrop.js")).cropState());
  eq([cs.s,Math.round(cs.x*100),Math.round(cs.y*100)],[2,20,-10],"zoomed to twice, moved with the finger");
  eq(await page.$eval('#sheet .avcrop-img',e=>Math.round(e.getBoundingClientRect().width/e.parentElement.getBoundingClientRect().width*100)),200,"drawn at the size it is saved at (a sheet's max-width does not cap it)");
  await page.mouse.move(f.x,f.y);await page.mouse.down();await page.mouse.move(f.x+f.w*2,f.y,{steps:5});await page.mouse.up();
  eq(await page.evaluate(async()=>Math.round((await import("/js/ui/avcrop.js")).cropState().x*100)),50,"never moved so far an edge shows");
  await page.tap('#sheet [data-avsave]');
  for(let i=0;i<20&&!(await ev(page,"!!S.profile.photo"));i++)await pause(page,150);
  eq(await ev(page,"/^data:image\\/jpeg;base64,/.test(S.profile.photo)&&S.profile.photo.length<60000"),true,"kept small, as a JPEG");
  eq(await page.$$eval('.pid .pmono img.avimg',a=>a.length),1,"Profile shows it");
  await page.reload();await pause(page,1000);
  await tapTab(page,"train");await pause(page);
  eq(await page.$$eval('.hacts .havatar img.avimg',a=>a.length),1,"Training's top right shows it, after a reload");
  await page.tap('.hacts .havatar');await pause(page,400);
  await page.tap('.pid-av');await pause(page,500);
  await page.tap('#sheet [data-avinit]');await pause(page,400);
  eq(await ev(page,"'photo' in S.profile"),false,"let go");
  await page.tap('#sheet [data-close]');await pause(page,400);
  eq(await page.$eval('.pid .pmono',e=>[!!e.querySelector("img"),e.textContent.trim().length>0]),[false,true],"the initials are back");
});
/* ---- the coach's action half (js/ui/agent.js, js/ui/handlers/actions.js) ---- */
async function agSay(page,q){await page.fill('#chatq',q);await page.press('#chatq','Enter');await pause(page,450);
  return page.evaluate(()=>{const x=[...document.querySelectorAll("#cpanel .chat-x")].pop();
    return {lead:(x.querySelector(".chat-lead")||{}).textContent||"",opts:[...x.querySelectorAll(".ag-opt .ag-ol")].map(e=>e.textContent),
      ok:!!x.querySelector("[data-agok]"),done:(x.querySelector(".ag-done")||{}).textContent||"",undone:(x.querySelector(".ag-undone")||{}).textContent||"",
      lang:x.getAttribute("lang"),dir:x.getAttribute("dir")};});}
const agLast=page=>page.evaluate(()=>{const x=[...document.querySelectorAll("#cpanel .chat-x")].pop();
  return {lead:(x.querySelector(".chat-lead")||{}).textContent||"",opts:[...x.querySelectorAll(".ag-opt .ag-ol")].map(e=>e.textContent),
    ok:!!x.querySelector("[data-agok]"),done:(x.querySelector(".ag-done")||{}).textContent||"",undone:(x.querySelector(".ag-undone")||{}).textContent||""};});
const dayEx=(page,i)=>ev(page,`(async()=>{const s=(await import("/js/state.js")).split();return s.days[${i}].ex.map(e=>e.name);})()`);
await test("Coach brain: questions no fixed answer is for are answered from the whole knowledge base, with the person's own numbers; follow-ups are read with the question before them; no source is ever shown",async page=>{
  await openChat(page);
  const last=()=>page.evaluate(()=>{const x=[...document.querySelectorAll("#cpanel .chat-x")].pop();
    x.querySelectorAll(".chat-more").forEach(d=>d.open=true);
    return {lead:(x.querySelector(".chat-lead")||{}).textContent||"",all:x.querySelector(".chat-a").textContent,topic:(x.querySelector(".chat-at")||{}).textContent||""};});
  await agSay(page,"How many hours I should sleep?");let r=await last();
  if(!/7.9 hours|hours: 7.9/.test(r.lead))throw new Error("sleep: "+r.lead);
  /* The coach's answer bank answers it now (js/data/faq.js), under its own heading. */
  eq(r.topic,"Sleep","not soreness");
  await agSay(page,"Yeah but how many hours?");r=await last();
  if(!/7.9/.test(r.lead))throw new Error("the follow-up lost the question: "+r.lead);
  await agSay(page,"why?");r=await last();
  if(/won't guess/.test(r.all))throw new Error("why: "+r.all);
  await agSay(page,"what is a superset");r=await last();
  if(!/two exercises/i.test(r.lead))throw new Error("superset: "+r.lead);
  await agSay(page,"how much fiber should I eat");r=await last();
  if(!/\d/.test(r.all)||!/fibre|g per day/i.test(r.all))throw new Error("fibre: "+r.all);
  await agSay(page,"what is the capital of france");r=await last();
  if(!/won't guess/.test(r.lead))throw new Error("an invented answer: "+r.lead);
  /* Water answers with the person's own target and today. */
  await agSay(page,"how much water should I drink");r=await last();
  if(!/ml/.test(r.all))throw new Error("water: "+r.all);
  eq(await page.evaluate(()=>document.querySelectorAll("#cpanel .chat-src").length+[...document.querySelectorAll("#cpanel .chat-a")].filter(a=>/coaching notes|\.js\b/i.test(a.textContent)).length),0,"no source shown");
});
await test("Coach brain in Arabic: a knowledge question gets an Arabic answer around the figures",async page=>{
  await openChat(page);
  const r=await agSay(page,"نوم كام ساعة؟");
  if(!/7.9/.test(r.lead))throw new Error("sleep in Arabic: "+r.lead);
  eq([r.lang,r.dir],["ar","rtl"],"Arabic answer");
},{prefs:{lang:"ar"}});
await test("Coach does what the app does: opens places, adds water and steps, changes settings with Undo, moves calories, all through the app's own buttons",async page=>{
  await openChat(page);
  const d=()=>ev(page,"S.days[(new Date(Date.now()-new Date().getTimezoneOffset()*6e4)).toISOString().slice(0,10)]||{}");
  const w0=(await d()).water||0;
  let r=await agSay(page,"add 2 glasses of water");
  if(!/500 ml/.test(r.lead)||!r.ok)throw new Error("water: "+JSON.stringify(r));
  eq((await d()).water||0,w0,"nothing before the tap");
  await page.tap('#cpanel [data-agok]');await pause(page,400);
  eq((await d()).water||0,w0+500,"water added");
  r=await agLast(page);if(!/Added 500 ml/.test(r.done))throw new Error("done: "+r.done);
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq((await d()).water||0,w0,"undone");
  r=await agSay(page,"log 8000 steps");await page.tap('#cpanel [data-agok]');await pause(page,400);
  eq((await d()).steps,8000,"steps saved");  r=await agSay(page,"switch to pounds");
  eq(await ev(page,"S.prefs.unit"),"lb","pounds at once");
  if(!/lb/.test(r.done))throw new Error("units: "+r.done);
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq(await ev(page,"S.prefs.unit"),"kg","units undone");
  const k0=await ev(page,"S.goals.kcal");
  r=await agSay(page,"raise my calories by 200");await page.tap('#cpanel [data-agok]');await pause(page,400);
  eq(await ev(page,"S.goals.kcal"),Math.round((k0+200)/10)*10,"calories raised");
  /* Going somewhere lets the panel go with the move. */
  await page.fill('#chatq',"open my meal plan");await page.press('#chatq','Enter');await pause(page,1300);
  eq([await ev(page,"V.tab"),await ev(page,"V.fplan")],["food","plan"],"meal plan opened");
  await openChat(page);
  r=await agSay(page,"how much water should I drink");
  if(r.ok)throw new Error("a question is not a command");
});
await test("Coach: asked to make the program home based with no equipment, it opens the plan rebuilt for bodyweight to review, changing nothing yet",async page=>{
  await openChat(page);
  const before=await ev(page,"JSON.stringify(S.programs)");
  await page.fill('#chatq',"Can I restructure my workout plan to be home based with no equipment?");await page.press('#chatq','Enter');await pause(page,600);
  /* Said first, with a button: nothing moves until it is tapped. */
  const r0=await agLast(page);
  if(!/rebuild your program for no equipment/.test(r0.lead)||!r0.ok)throw new Error("not said first: "+r0.lead);
  eq(await ev(page,"!!V.assess"),false,"still in the chat");
  await page.tap('#cpanel [data-agok]');await pause(page,1000);
  eq([await ev(page,"V.assess"),await ev(page,"V.asd&&V.asd.gear"),await ev(page,"V.asd&&V.asd.step")===await page.evaluate(async()=>(await import("/js/ui/views/assess.js")).STEPS.indexOf("result"))],[true,"bw",true],"the result, for bodyweight");
  eq(await ev(page,"JSON.stringify(S.programs)")===before,true,"nothing changed before Use this plan");
});
await test("Haptics: on an iPhone no tap pretends to tick (no switch clicked from code); the complete-set control is the real one, a switch under the person's own tap",async page=>{
  const r=await page.evaluate(async()=>{
    const V=await import("/js/ui/view.js"),S=(await import("/js/state.js")).S;S.prefs.haptic=true;
    /* The old trick clicked a hidden switch from code on every tap: it gave nothing on the
       owner's iPhone (tests/haptics.html, 3 Nov), so nothing like it may come back. */
    let made=0;const mo=new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(n=>{if(n.querySelector&&(n.matches("input[switch]")||n.querySelector("input[switch]")))made++;})));
    mo.observe(document,{childList:true,subtree:true});
    V.tap("light");V.tap("ok");await new Promise(r=>setTimeout(r,30));mo.disconnect();
    return [made,typeof V.canBuzz(),V.canBuzz()];});
  eq(r,[0,"boolean",true],"tap() adds no switch; the setting is still offered on an iPhone");
  await startWorkout(page);
  eq(await page.evaluate(()=>{const l=document.querySelector('.sess [data-logset]');return [l.tagName,!!l.querySelector('input[type=checkbox][switch]')];}),["LABEL",true],"the complete-set control carries the switch");
},{init:()=>{Object.defineProperty(navigator,"userAgent",{get:()=>"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"});
  try{Object.defineProperty(Navigator.prototype,"vibrate",{value:undefined,configurable:true});delete Navigator.prototype.vibrate;}catch(e){}}});
await test("Coach tailors: exercises for a muscle fit the kit, the sore spots and the goal, each with the goal's dose; an exercise added by hand takes the goal's dose too",async page=>{
  await page.evaluate(async()=>{const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    const S=(await import("/js/state.js")).S;Object.assign(S.profile,{goal:"endurance",level:"some",limits:["shoulder"],health:[]});S.gear=["Bodyweight"];});
  await openChat(page);
  const r=await agSay(page,"what exercises for chest?");
  if(!/For chest, for endurance and fitness/.test(r.lead))throw new Error("lead: "+r.lead);
  const subs=await page.evaluate(()=>[...document.querySelectorAll("#cpanel .chat-x.live .ag-os")].map(e=>e.textContent));
  if(!subs.length||!subs.every(x=>/^[1-3] × 12–20/.test(x)))throw new Error("doses: "+subs.join(" | "));
  const ok=await page.evaluate(async()=>{const X=await import("/js/data/exercises.js"),P=await import("/js/engine/plan.js");
    const names=[...document.querySelectorAll("#cpanel .chat-x.live .ag-ol")].map(e=>e.textContent);
    return names.length>0&&names.every(n=>{const k=Object.keys(X.EXDB).find(x=>x===n)||n;return P.usable(k,["Bodyweight"])&&!P.avoids(k,["shoulder"]);});});
  eq(ok,true,"bodyweight only, nothing that loads the shoulder");
  /* A tap asks for the day, as "add … to …" does. */
  await page.tap('#cpanel .chat-x.live .ag-opt');await pause(page,400);
  if(!/to which day/.test((await agLast(page)).lead))throw new Error("no day asked");
  /* The picker's exercise takes the goal's dose. */
  const d=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,P=await import("/js/engine/plan.js");S.profile.goal="strength";S.profile.level="experienced";
    return P.doseFor("Dumbbell Bench Press");});
  eq([d.sets>=4&&d.sets<=6,d.lo,d.hi],[true,6,10],"strength: 4–6 sets of 6–10");
},{prefs:{lang:"en"}});
await test("Coach swaps one planned food, spelt as typed: three like-for-like choices, a tap and a yes put it in the plan, with Undo",async page=>{
  await page.evaluate(async()=>{const N=await import("/js/engine/nutrition.js");await new Promise(r=>N.loadFoods(r));
    const M=await import("/js/engine/mealplan.js"),S=(await import("/js/state.js")).S;
    const by=w=>N.FOODDB.find(f=>f.n===w);
    S.mealSlots=[{id:"Breakfast"},{id:"Lunch",plan:[M.itemOf({f:by("Tilapia, Grilled"),g:120}),M.itemOf({f:by("Egyptian Rice, Cooked"),g:350})]},{id:"Snack"},{id:"Dinner"}];});
  await openChat(page);
  const r=await agSay(page,"Replace the talibia grill in my lunch, with something similar.");
  if(!/Instead of Tilapia, Grilled 120 g in Lunch/.test(r.lead))throw new Error("lead: "+r.lead);
  eq(r.opts.length,3,"three choices");
  const first=r.opts[0];
  await page.tap('#cpanel .chat-x.live .ag-opt');await pause(page,400);
  let c=await agLast(page);
  if(!/^Swap Tilapia, Grilled for /.test(c.lead)||!c.ok)throw new Error("confirm: "+c.lead);
  eq(await ev(page,"S.mealSlots[1].plan[0].n"),"Tilapia, Grilled","nothing before yes");
  await page.tap('#cpanel [data-agok]');await pause(page,400);
  const now=await ev(page,"S.mealSlots[1].plan[0].n");
  if(now==="Tilapia, Grilled"||!first.startsWith(now))throw new Error("swapped to "+now+" / "+first);
  eq(await ev(page,"S.mealSlots[1].plan[1].n"),"Egyptian Rice, Cooked","the rest of lunch as it was");
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq(await ev(page,"S.mealSlots[1].plan[0].n"),"Tilapia, Grilled","undone");
});
await test("Coach: leaving through an answer's button brings the coach's button straight back to the dock",async page=>{
  await openChat(page);
  await page.fill('#chatq',"what should I eat now");await page.press('#chatq','Enter');await pause(page,600);
  await page.tap('#cpanel .chat-x.live .chat-acts [data-tab="food"]');await pause(page,700);
  eq([await ev(page,"V.tab"),await page.evaluate(()=>!!document.querySelector("#cfab .cfab"))],["food",true],"on Food, with the button");
});
await test("Coach does what the app does, in Arabic: water said in Egyptian Arabic is asked in Arabic",async page=>{
  await openChat(page);
  const r=await agSay(page,"شربت كوبايتين مية");
  if(!/500/.test(r.lead)||!/مل/.test(r.lead)||!r.ok)throw new Error("water in Arabic: "+r.lead);
  eq(r.dir,"rtl","RTL");
},{prefs:{lang:"ar"}});
await test("Coach agent: an unknown exercise gets real close matches, then a day, then a confirmation; nothing changes before the tap; Undo stays and puts it back",async page=>{
  await openChat(page);
  const before=await dayEx(page,2);
  let r=await agSay(page,"add tricep extention machine to push day");
  if(!/^No exercise called “tricep extention machine”\. Closest:/.test(r.lead))throw new Error("lead: "+r.lead);
  /* Every choice is a library entry; None of these is last. */
  const lib=await page.evaluate(async names=>{const L=(await import("/js/data/exercises.js")).LIB;return names.slice(0,-1).every(n=>L.some(l=>l[0]===n));},r.opts);
  eq([lib,r.opts[r.opts.length-1],r.opts.length>=4],[true,"None of these",true],"real entries, and None of these");
  if(!r.opts.some(o=>/Triceps/.test(o)))throw new Error("no triceps exercise offered: "+r.opts);
  await page.tap('#cpanel .ag-opt');await pause(page,450);
  r=await agLast(page);
  if(!/to which day\?$/.test(r.lead)||r.opts.some(o=>/^Rest$/.test(o)))throw new Error("day pick: "+JSON.stringify(r));
  await page.tap('#cpanel .ag-opt:nth-child(2)');await pause(page,450);
  r=await agLast(page);
  eq([/^Add .+ to Full Body B\?$/.test(r.lead),r.ok],[true,true],"a confirmation, with the action's own verb");
  eq(await page.$eval('#cpanel [data-agok]',b=>b.textContent),"Add it","Add it, never Confirm");
  eq(await dayEx(page,2),before,"nothing changed before the tap");
  /* The panel is inline: no sheet, no dialog over it. */
  eq(await ev(page,"[V.sheet,!!V.coach]"),[null,true],"inline, not modal");
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  r=await agLast(page);
  const after=await dayEx(page,2);
  eq([after.length,/^Added .+ to Full Body B\.$/.test(r.done.replace(/Undo$/,"")),await ev(page,"!!V.coach")],[before.length+1,true,true],"applied, said, the panel still open");
  /* Asked something else, the Undo stays on the applied row. */
  await agSay(page,"how much protein do I need");
  if(!(await page.$('#cpanel [data-agundo]')))throw new Error("the Undo went away");
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq(await dayEx(page,2),before,"Undo puts the day back");
  if(!(await page.$('#cpanel .ag-undone')))throw new Error("no undone row");
});
await test("Coach agent: an exercise the library doesn't have becomes one of the person's own — the muscle asked, a day, a confirmation, then library and day, with Undo",async page=>{
  await openChat(page);
  const before=await dayEx(page,2),libN=await page.evaluate(async()=>(await import("/js/data/exercises.js")).LIB.length);
  let r=await agSay(page,"create a new exercise called wobble board balance for full body b");
  /* Close names first, if there are any: None of these goes on to make it. */
  if(/Closest:$/.test(r.lead)){await page.tap('#cpanel [data-agnone]');await pause(page,450);r=await agLast(page);}
  eq(/^“Wobble Board Balance” isn't in the library\. .*Which muscle does it work most\?$/.test(r.lead),true,"the muscle is asked, not guessed: "+r.lead);
  eq(r.opts.indexOf("Core")>=0&&r.opts.indexOf("Cardio")<0,true,"the library's muscles");
  await page.evaluate(()=>[...document.querySelectorAll("#cpanel .chat-x")].pop().querySelectorAll(".ag-opt").forEach(b=>{if(b.textContent==="Core")b.click();}));await pause(page,450);
  r=await agLast(page);
  eq([r.lead,r.ok],["Add Wobble Board Balance, your own exercise for core, to Full Body B?",true],"the day was said; a confirmation");
  eq([await dayEx(page,2),await ev(page,"(S.myEx||[]).length")],[before,0],"nothing changed before the tap");
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  const made=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,L=(await import("/js/data/exercises.js")).LIB;
    return [(S.myEx||[]).map(m=>[m.n,m.m]),L.some(l=>l[0]==="Wobble Board Balance"&&l[1]==="Core")];});
  eq(made,[[["Wobble Board Balance","Core"]],true],"in the library, as theirs");
  const after=await dayEx(page,2);
  eq([after.length,after[after.length-1]],[before.length+1,"Wobble Board Balance"],"and last in Full Body B");
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq([await dayEx(page,2),await ev(page,"(S.myEx||[]).length"),await page.evaluate(async()=>(await import("/js/data/exercises.js")).LIB.length)],[before,0,libN],"Undo: the day and the library as they were");
  /* Asked again by the same name once it exists, it is simply added. */
});
const WD=["monday","tuesday","wednesday","thursday","friday","saturday","sunday"];
/* The next dates (from today) the plan has a workout on, and ones it rests. */
const planDates=page=>page.evaluate(async()=>{const sp=(await import("/js/state.js")).split(),D=await import("/js/engine/dayplan.js"),SC=await import("/js/engine/schedule.js"),U=await import("/js/util.js");
  const out=[];for(let i=0;i<7;i++){const d=SC.addDays(U.today(),i),p=D.planOn(sp,d);out.push({d,wd:SC.isoWeekday(d),train:!!(p.day&&!p.rest&&p.kind!=="done"),id:p.day&&p.day.id,rest:!!p.rest});}return out;});
const planOnD=(page,d)=>page.evaluate(async d=>{const sp=(await import("/js/state.js")).split(),p=(await import("/js/engine/dayplan.js")).planOn(sp,d);return {id:p.day&&p.day.id||null,rest:!!p.rest};},d);
await test("Coach skills: sets, reps and rest changed by saying so, for an exercise or a whole day's rests, with Undo",async page=>{
  await openChat(page);
  const name=await ev(page,`(async()=>{return (await import("/js/state.js")).split().days[0].ex[0].name;})()`);
  const dose=()=>ev(page,`(async()=>{const sp=(await import("/js/state.js")).split();return sp.days.flatMap(d=>d.ex.filter(e=>e.name===${JSON.stringify(name)}).map(e=>[e.sets,e.lo,e.hi,e.rest]));})()`);
  const before=await dose();
  let r=await agSay(page,"make "+name+" 4 sets of 6");
  eq([/^Change .+ to 4 × 6/.test(r.lead),r.ok],[true,true],"the change, said first: "+r.lead);
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  eq((await dose()).every(x=>x[0]===4&&x[1]===6&&x[2]===6),true,"4 × 6 wherever it is in the program");
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq(await dose(),before,"Undo puts it back");
  r=await agSay(page,"rest 2 min on "+name);
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  eq((await dose()).every(x=>x[3]===120),true,"rest in minutes");
  const rests=()=>ev(page,`(async()=>(await import("/js/state.js")).split().days[0].ex.map(e=>e.rest))()`);
  const r0=await rests();
  r=await agSay(page,"shorter rests on full body a");
  eq(/^Shorter rests on Full Body A/.test(r.lead),true,"a whole day's rests: "+r.lead);
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  eq(await rests(),r0.map(x=>Math.max(30,x-30)),"30 s less on each, never under 30");
});
await test("Coach skills: a day skipped and a workout moved by saying so, the week as it was with Undo",async page=>{
  await openChat(page);
  const pd=await planDates(page),tr=pd.filter(x=>x.train);
  if(tr.length<1)throw new Error("no training day in the next week: "+JSON.stringify(pd));
  const a=tr[0],say=a.d===pd[0].d?"today":WD[a.wd-1];
  let r=await agSay(page,"skip "+say);
  eq([/^Skip .+\? It becomes a rest day/.test(r.lead),r.ok],[true,true],"skip: said first: "+r.lead);
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  eq((await planOnD(page,a.d)).rest,true,"that date is a rest day");
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq(await planOnD(page,a.d),{id:a.id,rest:false},"Undo: the workout is back");
  /* Move it to a later date in the week. */
  const b=pd.filter(x=>x.d>a.d)[1]||pd.filter(x=>x.d>a.d)[0];
  const bBefore=await planOnD(page,b.d);
  r=await agSay(page,"move "+(say==="today"?"today's":WD[a.wd-1]+"'s")+" workout to "+WD[b.wd-1]);
  eq([/^Move .+ from .+ to .+\?$/.test(r.lead),r.ok],[true,true],"move: said first: "+r.lead);
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  eq((await planOnD(page,b.d)).id,a.id,"the workout is on the new day");
  eq(await planOnD(page,a.d),bBefore.id&&!bBefore.rest?{id:bBefore.id,rest:false}:{id:null,rest:true},"what was there went the other way");
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq((await planOnD(page,b.d)),bBefore,"Undo: the week as it was");
});
await test("Coach skills: the lighter week started from the chat, with Undo; and when one is due, the answer offers it",async page=>{
  await openChat(page);
  let r=await agSay(page,"start a lighter week");
  eq([/^Start a lighter week\?/.test(r.lead),r.ok],[true,true],"said first: "+r.lead);
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  eq(await ev(page,"!!(S.deload&&S.deload.until)"),true,"on");
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq(await ev(page,"!!(S.deload&&S.deload.until)"),false,"Undo: off again");
  r=await agSay(page,"should I deload?");
  eq(r.ok,false,"a question is not a request");
});
await test("Coach skills: a machine taken mid-workout gets alternatives for the same muscles, swapped in for today only",async page=>{
  await startWorkout(page);
  /* From the workout's header: the Coach, where the first suggestion is this. */
  await page.tap('[data-sessmore]');await pause(page,400);await page.tap('#sheet [data-coachopen]');await pause(page,500);
  eq(await page.$$eval('#cpanel .cp-sug [data-chatsay]',a=>a[0]&&a[0].dataset.chatsay),"This machine is taken","the first suggestion in a workout");
  const prog=await dayEx(page,0),cur=await ev(page,"S.active.entries[S.active.idx||0].name");
  await page.tap('#cpanel [data-chatsay="This machine is taken"]');await pause(page,700);
  let r=await agLast(page);
  if(!/taken\? These work the same muscles/.test(r.lead)||!r.opts.length)throw new Error("alternatives: "+JSON.stringify(r));
  const mus=await page.evaluate(async([c,o])=>{const X=await import("/js/data/exercises.js");return o.every(n=>X.LIB.some(l=>X.muscleOf(l[0])===X.muscleOf(c)&&l[0]!==c));},[cur,r.opts]);
  eq(mus,true,"the same muscle");
  await page.tap('#cpanel .ag-opt');await pause(page,450);
  r=await agLast(page);
  eq([/^Swap .+ for .+ for today\?$/.test(r.lead),r.ok],[true,true],"for today, said first");
  await page.tap('#cpanel [data-agok]');await pause(page,600);
  eq([await ev(page,"S.active.entries[S.active.idx||0].name")!==cur,await dayEx(page,0)],[true,prog],"swapped in the workout; the program as it was");
});
await test("Coach skills: the weekly check-in reads the week from the log, ends on one thing to change, and is offered first in a new week",async page=>{
  await openChat(page);
  await agSay(page,"how was my week");
  const x=await page.evaluate(()=>{const e=[...document.querySelectorAll("#cpanel .chat-x")].pop();e.querySelectorAll(".chat-more").forEach(d=>d.open=true);return e.innerText;});
  if(!/(Last week|This week so far), from your log:/.test(x)||!/Workouts: \d+/.test(x))throw new Error("check-in: "+x);
  eq(await ev(page,"typeof S.ckSeen"),"string","read: not offered again this week");
});
await test("Coach in the gym: one tap to the coach from the workout; a set too easy or too heavy moves the next; the form; the plates",async page=>{
  await startWorkout(page);
  await page.tap('[data-sessmore]');await pause(page,400);await page.tap('#sheet [data-coachopen]');await pause(page,500);
  eq(await ev(page,"V.coach"),"compact","the workout's own coach button");
  let r=await agSay(page,"plates for 102.5");
  if(!/^For 102\.5 kg on a 20 kg bar: .+ kg on each side\./.test(r.lead))throw new Error("plates: "+r.lead);
  r=await agSay(page,"how do I do this?");
  const cur=await ev(page,"S.active.entries[S.active.idx||0].name");
  eq(await page.evaluate(()=>!![...document.querySelectorAll("#cpanel .chat-x")].pop().querySelector("[data-exdetail]")),true,"the guide, a tap away: "+r.lead);
  r=await agSay(page,"too easy");
  eq(/^Log a set of /.test(r.lead),true,"nothing to judge before a set");
  /* A set logged at a known weight, then judged. */
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;const e=S.active.entries[S.active.idx||0];e.sets.push({w:60,r:8});});
  r=await agSay(page,"that was too easy");
  eq([/^Then go up a step\. Next set: /.test(r.lead),r.ok],[true,true],"up a step: "+r.lead);
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  const up=await ev(page,"V.draft.w");
  if(!(up>60))throw new Error("not heavier: "+up);
  r=await agSay(page,"too heavy");
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  if(!(await ev(page,"V.draft.w")<60))throw new Error("not lighter");
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq(await ev(page,"V.draft.w"),up,"Undo: the next set as it was");
});
await test("Coach panel in the hand: the header dragged down shrinks then closes it; a long press copies or deletes; More grows open; the typing is said",async page=>{
  await openChat(page);
  await agSay(page,"how much protein do I need");
  /* A long press on the exchange. */
  const touch=(type,x,y,sel)=>page.evaluate(([type,x,y,sel])=>{const el=document.querySelector(sel)||document.elementFromPoint(x,y);
    const tc=new Touch({identifier:1,target:el,clientX:x,clientY:y});
    el.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,touches:type==="touchend"?[]:[tc],changedTouches:[tc]}));},[type,x,y,sel]);
  await pause(page,2600);
  const box=await page.evaluate(()=>{const e=[...document.querySelectorAll('#cpanel .chat-x .chat-a')].pop(),r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+20};});
  await touch("touchstart",box.x,box.y,null);await pause(page,650);
  eq(await page.$$eval('#msgmenu button',a=>a.map(b=>b.textContent)),["Copy","Delete"],"Copy and Delete, by the finger");
  await touch("touchend",box.x,box.y,null);
  const n=await ev(page,"S.chat.length");
  await page.click('#msgmenu [data-msgdel]');await pause(page,400);
  eq([await ev(page,"S.chat.length"),await page.$$eval('#msgmenu',a=>a.length)],[n-1,0],"deleted, the menu gone");
  await page.tap('.toast-undo');await pause(page,300);
  eq(await ev(page,"S.chat.length"),n,"Undo brings it back");
  /* More grows open, then closed. */
  if(await page.$('#cpanel .chat-more>summary')){
    await page.click('#cpanel .chat-more>summary');await pause(page,80);
    const mid=await page.$eval('#cpanel .chat-more',d=>[d.open,!!d.getAnimations().length]);
    await pause(page,450);
    eq([mid,await page.$eval('#cpanel .chat-more',d=>d.open)],[[true,true],true],"opens by growing");}
  /* The header, dragged: the whole conversation → compact → closed. */
  await page.tap('.cp [data-coachsize="full"]');await pause(page,600);
  const drag=async()=>{const h=await page.$eval('#cpanel .cp-h',e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2-60,y:r.top+r.height/2};});
    await touch("touchstart",h.x,h.y,'#cpanel .cp-h p');for(let i=1;i<=6;i++){await touch("touchmove",h.x,h.y+i*30,'#cpanel .cp-h p');}
    await touch("touchend",h.x,h.y+180,'#cpanel .cp-h p');await pause(page,700);};
  await drag();eq(await ev(page,"V.coach"),"compact","dragged down: smaller");
  await drag();eq(await ev(page,"V.coach"),null,"dragged again: closed");
  /* The typing dots say so to a screen reader. */
  await openChat(page);
  await page.evaluate(async()=>{(await import("/js/state.js")).S.prefs.anim=true;document.body.classList.remove("noanim");});
  await page.fill('#chatq','how is my weight');await page.press('#chatq','Enter');await pause(page,700);
  eq(await page.$eval('.chat-typing',e=>[e.getAttribute("role"),e.textContent]).catch(()=>null),["status","Coach is typing"],"the typing, said");
},{prefs:{anim:true}});
await test("Coach logging in a sentence: cardio with its time and distance, a lift done without the app, sleep and soreness; each with Undo",async page=>{
  await openChat(page);
  const n0=await ev(page,"S.sessions.length");
  let r=await agSay(page,"ran 5 km in 28 min");
  eq([r.lead,r.ok],["Log Running, today?",true],"cardio, said first");
  const det=await page.evaluate(()=>[...document.querySelectorAll("#cpanel .chat-x")].pop().innerText);
  if(!/28 min · 5 km · 5:36 \/km · about \d+ kcal \(an estimate\)/.test(det))throw new Error("detail: "+det);
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  eq(await ev(page,"[S.sessions.length,S.sessions[0].entries[0].name,S.sessions[0].entries[0].sets[0].min,S.sessions[0].entries[0].sets[0].km]"),[n0+1,"Running",28,5],"a bout in the history");
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq(await ev(page,"S.sessions.length"),n0,"Undo takes it out");
  r=await agSay(page,"yesterday I did barbell squat 3x8 at 100");
  eq([/^Add .+, 3 × 8 · 100 kg, to yesterday\?$/.test(r.lead),r.ok],[true,true],"a past lift: "+r.lead);
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  const y=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,U=await import("/js/util.js"),SC=await import("/js/engine/schedule.js");
    const d=SC.addDays(U.today(),-1),s=S.sessions.find(x=>x.date===d&&x.dayName==="Logged in chat");return s?s.entries.map(e=>[e.sets.length,e.sets[0].w,e.sets[0].r]):null;});
  eq(y,[[3,100,8]],"on yesterday, three sets");
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq(await ev(page,"S.sessions.length"),n0,"Undo takes it out");
  r=await agSay(page,"slept 5 hours");
  eq([r.lead,r.ok],["Log 5 h of sleep for today?",true],"sleep");
  await page.tap('#cpanel [data-agok]');await pause(page,400);
  eq(await ev(page,"(S.days[(new Date(Date.now()-new Date().getTimezoneOffset()*6e4)).toISOString().slice(0,10)]||{}).sleep"),5,"saved for today");
  r=await agSay(page,"my legs are very sore");
  if(!/^Log soreness 8\/10 for today\?$/.test(r.lead))throw new Error("sore: "+r.lead);
});
await test("Coach understanding: a correction and \"same for\" redo the last request with the day changed; two requests at once are two, both live; \"undo that\" offers the last change back",async page=>{
  await openChat(page);
  const pd=await planDates(page),tr=pd.filter(x=>x.train&&x.d!==pd[0].d);
  if(tr.length<2)throw new Error("two training days needed: "+JSON.stringify(pd));
  let r=await agSay(page,"skip "+WD[tr[0].wd-1]);
  eq(await ev(page,"S.chat[S.chat.length-1].ag.p.date"),tr[0].d,"the first day");
  r=await agSay(page,"no, I meant "+WD[tr[1].wd-1]);
  eq([await ev(page,"S.chat[S.chat.length-1].ag.p.date"),r.ok],[tr[1].d,true],"the correction: the same request, the other day");
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  r=await agSay(page,"same for "+WD[tr[0].wd-1]);
  eq([await ev(page,"S.chat[S.chat.length-1].ag.p.date"),r.ok],[tr[0].d,true],"same for: the request again, for that day");
  /* Two at once. */
  const ex0=await ev(page,`(async()=>(await import("/js/state.js")).split().days[0].ex[0].name)()`);
  await page.fill('#chatq',"add pushups to full body b and remove "+ex0+" from full body a");await page.press('#chatq','Enter');await pause(page,500);
  eq(await page.$$eval('#cpanel [data-agok]',a=>a.length),2,"two requests, two live confirmations");
  /* Undo that. */
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  r=await agSay(page,"undo that");
  eq([/^Undo “/.test(r.lead),await page.evaluate(()=>!![...document.querySelectorAll("#cpanel .chat-x")].pop().querySelector("[data-agundo]"))],[true,true],"the last change, offered back");
});
await test("Coach gym slang: \"2 plates x 5\" is 100 kg for 5, and \"bodyweight x 12\" a set with no load",async page=>{
  await startWorkout(page);
  await page.tap('[data-sessmore]');await pause(page,400);await page.tap('#sheet [data-coachopen]');await pause(page,500);
  let r=await agSay(page,"2 plates x 5");
  if(!/^Log 100 kg × 5 on /.test(r.lead))throw new Error("plates: "+r.lead);
  r=await agSay(page,"bodyweight x 12");
  if(!/^Log 0 kg × 12 on |^Log .* × 12 on /.test(r.lead))throw new Error("bw: "+r.lead);
});
await test("Coach advice: a sore spot swapped out across the program (asked, or from the pain answer), with Undo",async page=>{
  const name=await page.evaluate(async()=>{const X=await import("/js/data/exercises.js"),sp=(await import("/js/state.js")).split();
    const n=X.LIB.map(l=>l[0]).find(n=>/Upright Row/.test(n)&&X.pickable(n));sp.days[0].ex[0].name=n;sp.days[0].ex[0].exId=X.exIdOf(n);return n;});
  await openChat(page);
  await page.fill('#chatq',"my shoulder hurts");await page.press('#chatq','Enter');await pause(page,500);
  if(!(await page.$('#cpanel [data-chatsay]')))throw new Error("no way from the pain answer to the swap");
  await page.tap('#cpanel [data-chatsay]');await pause(page,500);
  let r=await agLast(page);
  eq([/^Swap the (exercise|\d+ exercises) that loads? your shoulders\?$/.test(r.lead),r.ok],[true,true],"said first: "+r.lead);
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  const after=await page.evaluate(async()=>{const sp=(await import("/js/state.js")).split(),S=(await import("/js/state.js")).S;return [sp.days[0].ex[0].name,S.profile.limits];});
  eq([after[0]!==name,!/Upright Row/.test(after[0]),after[1].includes("shoulder")],[true,true,true],"swapped, and the profile keeps away from it");
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq(await ev(page,`(async()=>(await import("/js/state.js")).split().days[0].ex[0].name)()`),name,"Undo: the program as it was");
});
await test("Coach advice: travel mode swaps what needs other kit in each workout until its date, says so on Training, and ends when back",async page=>{
  await openChat(page);
  let r=await agSay(page,"I'm travelling for a week, bodyweight only");
  eq([/^Train with your bodyweight until /.test(r.lead),r.ok],[true,true],"said first: "+r.lead);
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  eq(await ev(page,"S.travel.gear"),["Bodyweight"],"on");
  await page.tap('.cp [data-coachclose]');await pause(page,500);
  await tapTab(page,"train");await pause(page);
  if(!(await page.$('[data-travel="end"]')))throw new Error("Training doesn't say travel mode is on");
  await page.tap('[data-startday]');await pause(page,500);await skipReady(page);
  const ok=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,X=await import("/js/data/exercises.js"),A=await import("/js/data/activities.js");
    return S.active.entries.every(e=>A.isActivity(e.name)||!X.EXDB[e.name]||!X.EXDB[e.name].e||X.EXDB[e.name].e==="Bodyweight"||e.altWhy!=="travel")
      &&S.active.entries.some(e=>e.altWhy==="travel");});
  eq(ok,true,"the workout uses the kit at hand, each swap with the original a tap away");
  await leaveWorkout(page);
  await openChat(page);
  r=await agSay(page,"I'm back home");
  eq([r.lead,r.ok],["End travel mode now?",true],"back");
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  eq(await ev(page,"S.travel===undefined"),true,"off");
});
await test("Coach advice: a stuck lift is read from six weeks of the log, with the reasons that apply and one change",async page=>{
  await openChat(page);
  await agSay(page,"why isn't my bench going up?");
  const x=await page.evaluate(()=>{const e=[...document.querySelectorAll("#cpanel .chat-x")].pop();e.querySelectorAll(".chat-more").forEach(d=>d.open=true);return e.innerText;});
  if(!/Bench Press.*the last six weeks: \d+ sessions, estimated max/.test(x)||!/The one change: /.test(x))throw new Error("plateau: "+x);
});
await test("Coach understanding: a question about how weights are logged is answered, never taken as a change — the owner's three sentences, word for word, and in Arabic",async page=>{
  await openChat(page);
  let r=await agSay(page,"add barbell incline bench press");
  if(!/to which day\?$/.test(r.lead))throw new Error("no pick to interrupt: "+r.lead);
  const before=await ev(page,`(async()=>JSON.stringify((await import("/js/state.js")).split().days.map(d=>d.ex.map(e=>e.name))))()`);
  const card=()=>page.evaluate(()=>{const x=[...document.querySelectorAll("#cpanel .chat-x")].pop();x.querySelectorAll(".chat-more").forEach(d=>d.open=true);
    return {topic:(x.querySelector(".chat-at")||{}).textContent||"",text:x.innerText,closest:/Closest|No exercise called/.test(x.innerText)};});
  for(const q of ["The barbell weight per hand?","The barbell weight per hand, total, and is it including the barbell weight?",
    "When u calculate the volume, does that include the bar weight? And when I log weight is it per hand for the bar or total?"]){
    await agSay(page,q);const c=await card();
    eq([c.topic,c.closest],["How weights are logged",false],q);
    if(!/Barbell: the total on the bar, the bar included/.test(c.text)||!/Dumbbells are logged per hand, the weight of one/.test(c.text)||!/a pair counts twice/.test(c.text))throw new Error("answer: "+c.text);}
  eq(await ev(page,`(async()=>JSON.stringify((await import("/js/state.js")).split().days.map(d=>d.ex.map(e=>e.name))))()`),before,"the program is untouched");
  await agSay(page,"does volume include the bar?");eq((await card()).topic,"How weights are logged","a short one");
  await agSay(page,"الدمبل بسجله لكل ايد ولا الاتنين مع بعض؟");
  const ar=await card();eq([ar.topic,/لكل يد، بوزن واحد منهما/.test(ar.text)],["كيف تُسجَّل الأوزان",true],"in Arabic, answered in Arabic");
  r=await agSay(page,"how do I add face pulls to push day");
  if(/How weights/.test((await card()).topic))throw new Error("a how-do-I request went to the weights answer");
  r=await agSay(page,"can you put curls in");
  if(!/(which day\?|Closest:|\?)$/.test(r.lead))throw new Error("a request phrased with can you is still a request: "+r.lead);
});
await test("Dumbbells per hand or together: switching converts the history, volume counts both dumbbells either way, and the barbell box says the bar is in it",async page=>{
  const vol=()=>ev(page,`(async()=>{const F=await import("/js/engine/formulas.js"),S=(await import("/js/state.js")).S;return Math.round(F.sessionVolume(S.sessions[0]));})()`);
  await page.evaluate(async()=>{const st=await import("/js/state.js");
    st.S.sessions.unshift({id:"dbv",date:new Date().toISOString().slice(0,10),dayName:"Push",entries:[{name:"Dumbbell Bench Press",muscle:"Chest",sets:[{w:20,r:10}]},
      {name:"One-Arm Dumbbell Row",muscle:"Back",sets:[{w:30,r:10}]},{name:"Barbell Squat",muscle:"Quads",sets:[{w:100,r:5}]}]});st.saveDB();});
  eq(await vol(),400+300+500,"per hand: a pair counts twice, one arm once, the barbell as logged");
  await sheet(page,"set_training");
  await page.tap('[data-setdb="total"]');await pause(page,300);
  eq(await ev(page,"[S.prefs.dbLoad,S.sessions[0].entries.map(e=>e.sets[0].w)]"),["total",[40,30,100]],"both together: the pair's sets doubled, the rest as they were");
  eq(await vol(),1200,"the same volume either way");
  await page.tap('[data-setdb="hand"]');await pause(page,300);
  eq(await ev(page,"S.sessions[0].entries.map(e=>e.sets[0].w)"),[20,30,100],"and back");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.sessions.shift();st.saveDB();});
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});
  await pause(page,300);
  await page.evaluate(async()=>{const sp=(await import("/js/state.js")).split(),X=await import("/js/data/exercises.js");sp.days.forEach(d=>{if(d.ex[0]){d.ex[0].name="Barbell Squat";d.ex[0].exId=X.exIdOf("Barbell Squat");}});});
  await startWorkout(page);
  const lbl=await page.$eval('#in_w',e=>e.getAttribute("aria-label"));
  if(!/with bar/.test(lbl))throw new Error("barbell weight label: "+lbl);
  await leaveWorkout(page);
});
await test("Coach, when unsure and when wrong: other readings offered under a near tie; Not what I asked keeps the question to send on; \"add it to Pull too\" means the last exercise; the history searches",async page=>{
  await page.evaluate(async()=>{const sp=(await import("/js/state.js")).split();sp.days[0].name="Push";sp.days[2].name="Pull";sp.days[4].name="Legs";});
  await openChat(page);
  await agSay(page,"Which day is next?");await pause(page,300);
  eq(await page.$$eval('#cpanel .chat-x.live .chat-alt [data-chatq]',a=>a.map(b=>b.dataset.chatq)),["tomorrow"],"a near tie: the other reading, one tap");
  eq(await page.$$eval('#cpanel .chat-next [data-chatq="tomorrow"]',a=>a.length),0,"and not again under Ask next");
  await page.tap('#cpanel .chat-x.live .chat-miss');await pause(page,300);
  eq(await ev(page,"[S.missed.length,S.missed[0].q,!!document.querySelector('#cpanel .chat-missd')]"),[1,"Which day is next?",true],"kept, and said so in place");
  let r=await agSay(page,"add pushups to push");
  eq(r.lead,"Add Pushups to Push?","the request");
  r=await agSay(page,"add it to pull too");
  eq(r.lead,"Add Pushups to Pull?","\"it\" is the exercise just named");
  await page.tap('.cp [data-coachclose]');await pause(page,400);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("set_chat");});await pause(page,500);
  eq(await page.$eval('#sheet .chh-miss .num',e=>e.textContent),"1","the kept questions, counted, in Chat history");
  await page.fill('#chhq','pushups to pull');await pause(page,200);
  const vis=await page.$$eval('#sheet .chh-day .chat-x',a=>a.filter(x=>!x.hidden).map(x=>x.querySelector(".chat-q").textContent));
  eq(vis,["add it to pull too"],"search shows what matches, questions and answers, in place");
  await page.fill('#chhq','zzzz');await pause(page,200);
  eq(await page.$eval('#chhNone',e=>e.hidden),false,"and says when nothing does");
});
await test("Own exercises the library has after all become the library's: picture, muscle, history kept, with Undo; a program imported now matches them",async page=>{
  await pause(page,3800);
  const st=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,X=await import("/js/data/exercises.js");
    const d=S.programs[0].days[0];return [d.ex.slice(0,5).map(e=>e.name),S.myEx.map(m=>m.n),S.sessions[0].entries.map(e=>e.name),X.LIB.some(l=>l[0]==="Reverse wrist curl")];});
  eq(st[0],["Reverse Barbell Curl","Reverse Flyes","Palms-Up Barbell Wrist Curl Over A Bench","Palms-Down Wrist Curl Over A Bench","Seated Triceps Press"],"the program uses the library's");
  eq([st[1],st[2][0],st[3]],[["Arnold special"],"Palms-Down Wrist Curl Over A Bench",false],"own list keeps only what the library lacks; history renamed");
  if(!(await page.$('.toast-undo')))throw new Error("not said with Undo");
  await page.tap('.toast-undo');await pause(page,500);
  eq(await ev(page,"[S.programs[0].days[0].ex[3].name,S.myEx.length,S.keepOwn.length]"),["Reverse wrist curl",6,5],"Undo: as they were, and kept as own");
  await page.reload();await pause(page,3800);
  eq(await ev(page,"S.programs[0].days[0].ex[3].name"),"Reverse wrist curl","not adopted again after Undo");
},{init:()=>{},db:(()=>{const db=seed();
  const own=["Overhand grip barbell curl","Single arm rear delt fly","Barbell wrist curl","Reverse wrist curl","Seated triceps extension","Arnold special"];
  db.myEx=own.map((n,i)=>({id:"u_"+i,n,m:"Other"}));
  db.programs=[{id:"arn",name:"Arnold 2",schedule:"cycle",days:[{id:"d1",name:"Arms",wd:[],ex:own.map((n,i)=>({id:"e"+i,name:n,sets:3,lo:8,hi:12,rest:75}))}]}];
  db.activeProgram="arn";
  db.sessions.unshift({id:"own1",date:new Date().toISOString().slice(0,10),dayName:"Arms",entries:[{name:"Reverse wrist curl",muscle:"Other",sets:[{w:20,r:12}]}]});
  return db;})()});
await test("A plan to another Bunyan user: the program and the meal plan arrive on the other phone exactly as sent; the link opens it too",async page=>{
  /* Phone A: a program with an own exercise and a superset, and a meal plan. */
  await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S,sp=st.split();
    S.myEx=(S.myEx||[]).concat([{id:"u_x",n:"Arnold special",m:"Chest"}]);
    sp.name="Arnold 2";sp.days[0].ex[0].note="pause at the bottom";sp.days[0].ex[0].grp="a";sp.days[0].ex[1].grp="a";
    sp.days[0].ex.push({id:"own1",name:"Arnold special",sets:4,lo:10,hi:15,rest:60});
    S.mealSlots=[{id:"Breakfast",plan:[{fid:"x1",n:"Oats",label:"80 g",grams:80,kcal:300,p:10,c:54,f:6,fib:8,src:"plan"}]},{id:"Lunch",plan:[{n:"Chicken Breast",label:"200 g",grams:200,kcal:330,p:62,c:0,f:7,src:"plan"}]}];
    st.saveDB();});
  const shape=p=>p.days.map(d=>[d.name,d.wd,d.ex.map(e=>[e.name,e.sets,e.lo,e.hi,e.rest||null,e.note||null,!!e.grp])]);
  const sent=await page.evaluate(async()=>{const st=await import("/js/state.js");return JSON.parse(JSON.stringify(st.split()));});
  await coach(page,"train","program");
  await page.tap('[data-sheet=planmore]');await pause(page,400);
  await page.tap('[data-shareplan^="p:"]');await pause(page,600);
  eq(await ev(page,"V.sheet"),"sendplan","the share sheet, code ready");
  const msg=await page.$eval('#planc',e=>e.value);
  if(!/^.+shared a Bunyan plan with you: Arnold 2\.\n.+\n\nhttp.+#plan=BNY[01]\./.test(msg))throw new Error("message: "+msg);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page);
  await coach(page,"food","plan");
  await planMenu(page,'[data-shareplan="meals"]');await pause(page,200);
  const msg2=await page.$eval('#planc',e=>e.value);
  /* Phone B: another person's app. */
  const B=await open({});
  try{
    const b=B.page;
    await b.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("recvplan");});await pause(b);
    await b.fill('#rplan','garbage');await b.tap('[data-rplanread]');await pause(b,400);
    if(!(await b.$('#sheet .bad')))throw new Error("a non-plan is not refused");
    await b.fill('#rplan',msg);await b.tap('[data-rplanread]');await pause(b,500);
    if(!(await b.$('[data-rplanadd="use"]')))throw new Error("no preview");
    await b.tap('[data-rplanadd="use"]');await pause(b,500);
    const got=await b.evaluate(async()=>{const st=await import("/js/state.js");return JSON.parse(JSON.stringify(st.split()));});
    eq([got.name,got.schedule,shape(got)],[sent.name,sent.schedule,shape(sent)],"the program, day by day, exercise by exercise, as sent");
    eq(await ev(b,"S.myEx.some(m=>m.n==='Arnold special'&&m.m==='Chest')"),true,"the sender's own exercise came with it");
    await b.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("recvplan");});await pause(b);
    await b.fill('#rplan',msg2);await b.tap('[data-rplanread]');await pause(b,500);
    await b.tap('[data-rplanmeals]');await pause(b,500);
    eq(await ev(b,"S.mealSlots.map(s=>[s.id,s.plan.map(i=>[i.n,i.grams,i.kcal,i.p])])"),[["Breakfast",[["Oats",80,300,10]]],["Lunch",[["Chicken Breast",200,330,62]]]],"the meal plan, food by food");
    /* The link alone, opened in a browser. */
    const link=msg.slice(msg.indexOf("http"));
    await b.goto("about:blank");await b.goto(link.replace(/^https?:\/\/[^/]+\/[^#]*/,URL_));await pause(b,1800);
    eq(await ev(b,"[V.sheet,!!(V.sd&&V.sd.got&&V.sd.got.program),location.hash]"),["recvplan",true,""],"the link opens the plan, and leaves the address");
  }finally{await B.ctx.close();}
});
await test("InBody: the photo shown to copy from, the copied text read into fields to check, saved as the day's body entry; Progress and the coach read it",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("inbody");});await pause(page);
  await page.setInputFiles('#ib_img',{name:"inbody.png",mimeType:"image/png",buffer:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=","base64")});
  await pause(page,500);
  if(!(await page.$('#sheet .ib-img')))throw new Error("the photo is not shown to read from");
  await page.fill('#ib_text',"Total Body Water 49.8 L\nWeight 84.2 kg (61.5~83.1)\nSkeletal Muscle Mass 38.1 kg\nBody Fat Mass 16.3 kg\nPBF (Percent Body Fat) 19.4 %\nVisceral Fat Level 7\nBasal Metabolic Rate 1820 kcal\nInBody Score 78");
  await page.tap('[data-ibread]');await pause(page,400);
  eq(await page.evaluate(()=>["weight","pbf","smm","fatkg","vfl","ibmr","tbw","score"].map(k=>document.getElementById("ib_"+k).value)),
    ["84.2","19.4","38.1","16.3","7","1820","49.8","78"],"every figure in its field, to check");
  if(!(await page.$('#sheet .ib-img')))throw new Error("the photo went away on reading");
  await page.fill('#ib_pbf','19.6');
  await page.tap('[data-ibsave]');await pause(page,400);
  const e=await ev(page,"S.body.filter(b=>b.src==='inbody').map(b=>[b.weight,b.bf,b.smm,b.fatkg,b.vfl,b.ibmr,b.tbw,b.ibscore])");
  eq(e,[[84.2,19.6,38.1,16.3,7,1820,49.8,78]],"saved as checked, the edited figure kept");
  if(!(await page.$('#sheet .ibread')))throw new Error("the reading does not open where it was saved");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,400);
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="progress";V.ptab="body";(await import("/js/ui/render.js")).render();});await pause(page,500);
  const pg=await page.evaluate(()=>document.body.innerText);
  if(!/From your InBody test/.test(pg)||!/Skeletal muscle mass/.test(pg))throw new Error("Progress doesn't show it");
  await openChat(page);
  await agSay(page,"what does my inbody say");await pause(page,300);
  const x=await page.evaluate(()=>{const e=[...document.querySelectorAll("#cpanel .chat-x")].pop();e.querySelectorAll(".chat-more").forEach(d=>d.open=true);return [(e.querySelector(".chat-at")||{}).textContent,e.innerText.replace(/[\u2066-\u2069]/g,"")];});
  eq(x[0],"Your InBody","the coach reads it");
  if(!/body fat 19\.6%/.test(x[1])||!/within the usual range for most men \(10–20%\)/.test(x[1])||!/Mifflin-St Jeor/.test(x[1]))throw new Error("answer: "+x[1]);
});
await test("InBody from its photo: read on the phone, nothing fetched from outside, every figure in its field to check; saved, the coach says what it means for the plans",async page=>{
  const outside=[];
  await page.route("**/*",r=>{const u=new URL(r.request().url());if(!/^(localhost|127\.0\.0\.1)$/.test(u.hostname)){outside.push(u.href);return r.abort();}return r.continue();});
  try{
    /* A sheet as printed: labels, readings, the ranges beside them. */
    const png=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=1240;c.height=900;const g=c.getContext("2d");
      g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.fillStyle="#111";g.font="bold 40px Arial";g.fillText("InBody",60,80);g.font="24px Arial";
      [["Total Body Water (L)","49.8","42.0~51.4"],["Body Fat Mass (kg)","20.6","10.1~20.2"],["Weight (kg)","84.2","61.5~83.1"],["Skeletal Muscle Mass (kg)","38.1","30.4~37.2"],
       ["Percent Body Fat (%)","24.5","10.0~20.0"],["Visceral Fat Level","7",""],["Basal Metabolic Rate (kcal)","1820",""],["InBody Score","78/100",""]]
        .forEach((r,i)=>{const y=180+i*60;g.fillText(r[0],60,y);g.fillText(r[1],620,y);g.fillText(r[2],820,y);});
      return c.toDataURL("image/png").split(",")[1];});
    await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("inbody");});await pause(page);
    await page.setInputFiles('#ib_img',{name:"inbody.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});
    await pause(page,300);
    eq(await page.$eval('#ibOcr',e=>!e.hidden&&/Reading the photo/.test(e.textContent)),true,"it says it is reading");
    await page.waitForFunction(()=>{const f=document.getElementById("ib_weight");return f&&f.value!=="";},null,{timeout:60000});
    eq(await page.evaluate(()=>["weight","pbf","smm","fatkg","vfl","ibmr","tbw","score"].map(k=>document.getElementById("ib_"+k).value)),
      ["84.2","24.5","38.1","20.6","7","1820","49.8","78"],"every figure off the photo, in its field to check");
    if(!(await page.$('#sheet .ib-img')))throw new Error("the photo went away on reading");
    eq(outside,[],"nothing fetched from outside the app");
    await page.tap('[data-ibsave]');await pause(page,800);
    eq(await ev(page,"S.body.filter(b=>b.src==='inbody').map(b=>[b.weight,b.bf])"),[[84.2,24.5]],"saved");
    /* Read where it was saved, in a sheet, not by sending you to the chat (owner, 3 Nov). */
    const x=await page.evaluate(()=>{const e=document.querySelector("#sheet .ibread");if(!e)return null;
      e.querySelectorAll(".chat-more").forEach(d=>d.open=true);
      return [(document.querySelector("#sheet h2")||{}).textContent,e.innerText.replace(/[⁦-⁩]/g,""),!!e.querySelector('[data-sheet="set_you"]')];});
    if(!x)throw new Error("the reading did not open on saving");
    eq(x[0],"What your InBody says","the coach reads it at once");
    if(!/above the usual range for most men/.test(x[1]))throw new Error("answer: "+x[1]);
    eq(x[2],true,"with the goal to change, which rebuilds both plans");
  }finally{await page.unroute("**/*");}
});
await test("Coach memory: a fact that contradicts or updates one kept is asked about, not kept beside it",async page=>{
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.context={v:1,next:2,items:[{id:"c1",kind:"schedule",text:"I work 13-hour days",at:"2026-10-01",by:"user"}]};});
  await openChat(page);
  await agSay(page,"I work 12-hour days now");await pause(page,300);
  await page.tap('#cpanel .chat-x.live [data-ctxadd="schedule"]');await pause(page,400);
  const x=await page.evaluate(()=>{const e=[...document.querySelectorAll("#cpanel .chat-x")].pop();return [e.innerText,[...e.querySelectorAll("button")].map(b=>Object.keys(b.dataset)[0])];});
  if(!/Earlier you told me “I work 13-hour days”\. Which stands now\?/.test(x[0]))throw new Error("not asked: "+x[0]);
  eq(await ev(page,"S.context.items.map(i=>i.text)"),["I work 13-hour days"],"nothing changed before the answer");
  await page.tap('#cpanel .chat-x.live [data-ctxrep]');await pause(page,400);
  eq(await ev(page,"S.context.items.map(i=>i.text)"),["I work 12-hour days now"],"replaced: one statement, the newer");
});
await test("A day told in one message, in Arabic with the app in English: the foods found with their meals, the sweets asked about, the chest workout noted, what else to do; one tap adds it all, with Undo",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="en";st.S.goals.p=160;st.S.goals.kcal=2400;st.S.goals.water=3000;st.S.days={};});
  await openChat(page);
  await page.fill('#chatq',"اتا كلت بيض النهاردة في ساندويتش و سكريات الصبح مش عارف قد ايه بالظبط، و كلت فراخ اخر النهار، و اتمرنت صدر في الجيم، ايه تاني ممكن اعمله؟ ولو ينفع تدخلي المعلومات ديه في اليوم بتاعي");
  await page.press('#chatq','Enter');await pause(page,700);
  const x=await page.evaluate(()=>{const e=[...document.querySelectorAll("#cpanel .chat-x")].pop();return {lang:e.getAttribute("lang"),items:[...e.querySelectorAll(".ag-item b")].map(b=>b.textContent),
    notes:[...e.querySelectorAll(".ag-notes li")].map(l=>l.textContent),ok:!!e.querySelector(".ag-ok")};});
  eq([x.lang,x.items,x.ok],["ar",["ساندويتش بيض · الفطور","دجاج مشوي · العشاء"],true],"answered in Arabic: the egg sandwich at breakfast, chicken at dinner, one button");
  const all=x.notes.join(" | ");
  for(const re of [/تمرين الصدر/,/البروتين: حوالي/,/سكريات/,/الكميات حصة معتادة/])if(!re.test(all))throw new Error("missing "+re+" in "+all);
  await page.tap('#cpanel .chat-x.live .ag-ok');await pause(page,500);
  const day=()=>page.evaluate(async()=>{const st=await import("/js/state.js"),U=await import("/js/util.js");const r=st.S.days[U.today()]||{meals:{}};
    return Object.keys(r.meals).sort().map(k=>k+":"+(r.meals[k].items||[]).map(i=>i.fid).join(","));});
  eq(await day(),["Breakfast:egg_sandwich","Dinner:chicken_breast_ck"],"added to today, each to its meal");
  await page.tap('#cpanel .ag-undo');await pause(page,400);
  eq(await day(),[],"Undo takes it all back");
});
await test("Chat motion: typing, bigger or smaller keeps the field, its text and the keyboard; a tap on send keeps them; the panel and its box ease with the keyboard",async page=>{
  await openChat(page);
  await page.tap('#chatq');await page.fill('#chatq','how much protein');
  await page.evaluate(()=>{const q=document.getElementById("chatq");q.setSelectionRange(4,8);});
  /* It grows by itself once the keyboard is up (coachfab.js bindPanel). */
  await pause(page,1400);
  eq(await page.evaluate(()=>{const q=document.activeElement;return [!!document.querySelector(".cp.full"),q&&q.id,q&&q.value,q&&q.selectionStart,q&&q.selectionEnd];}),
    [true,"chatq","how much protein",4,8],"made bigger while typing: the same text, the caret where it was, still focused");
  await page.tap('[data-coachsize="compact"]');await pause(page,700);
  eq(await page.evaluate(()=>[!document.querySelector(".cp.full"),document.activeElement&&document.activeElement.id]),[true,"chatq"],"and smaller again, still typing");
  const f0=await page.$eval('#chatq',e=>{const r=e.getBoundingClientRect();return r.top+r.height/2;});
  /* Read the flying words the moment they are added, not after a fixed wait a loaded
     machine can overshoot or undershoot. */
  await page.evaluate(()=>{window.__ghost=null;const o=new MutationObserver(()=>{const g=document.querySelector(".chat-ghost");if(!g||window.__ghost)return;
    const r=g.getBoundingClientRect();window.__ghost={z:+getComputedStyle(g).zIndex,pz:+getComputedStyle(document.getElementById("cpanel")).zIndex,mid:r.top+r.height/2,text:g.textContent.trim()};o.disconnect();});
    o.observe(document.body,{childList:true,subtree:true});});
  await page.tap('.cp-send');
  await page.waitForFunction(()=>!!window.__ghost,null,{timeout:3000,polling:"raf"}).catch(()=>{});
  const g=await page.evaluate(()=>window.__ghost);
  if(!g)throw new Error("no message flying from the box");
  eq([g.z>g.pz,/how much protein/i.test(g.text)],[true,true],"the sent words fly over the panel, not behind it");
  if(Math.abs(g.mid-f0)>60)throw new Error("it does not leave from the box: "+g.mid+" vs "+f0);
  await pause(page,900);
  eq(await page.evaluate(()=>[!!document.querySelector(".chat-ghost"),getComputedStyle([...document.querySelectorAll("#cpB .chat-q")].pop()).visibility]),[false,"visible"],"and lands: its place in the conversation shows it");
  eq(await page.evaluate(()=>[document.activeElement&&document.activeElement.id,document.getElementById("chatq").value]),["chatq",""],"sent: the field keeps the focus (the keyboard stays), emptied");
  const tr=await page.evaluate(()=>[getComputedStyle(document.getElementById("cpanel")).transitionProperty,getComputedStyle(document.querySelector("#cpanel .cp")).transitionProperty]);
  if(!/top/.test(tr[0])||!/height/.test(tr[0])||!/max-height/.test(tr[1]))throw new Error("transitions: "+tr);
},{prefs:{anim:true}});
await test("Chat, iPhone keyboard closed with Done: the panel glides once to its place, no bounce, whatever iOS reports on the way",async page=>{
  const vv=()=>page.evaluate(()=>[getComputedStyle(document.documentElement).getPropertyValue("--vvh").trim(),getComputedStyle(document.documentElement).getPropertyValue("--vvt").trim()]);
  const ih=await page.evaluate(()=>innerHeight);
  await openChat(page);
  await page.evaluate(async()=>{const c=await import("/js/ui/views/chat.js");document.getElementById("chatq").value="how much protein";});
  await page.press('#chatq','Enter');await pause(page,500);
  /* The keyboard up: iOS says what it leaves once it has finished. */
  await page.tap('#chatq');await pause(page,100);
  await page.evaluate(h=>{const v=window.visualViewport;v._h=h;v._t=0;v.dispatchEvent(new Event("resize"));},ih-300);await pause(page,600);
  eq((await vv())[0],(ih-300)+"px","up: the panel above the keyboard");
  /* Done: the field lets go, and iOS reports its way down, the page still offset. */
  const samples=[];
  await page.evaluate(()=>{window.__s=[];const cp=document.querySelector("#cpanel .cp");const t0=performance.now();
    (function f(){const r=cp.getBoundingClientRect();window.__s.push([Math.round(performance.now()-t0),Math.round(r.top),Math.round(r.bottom)]);if(performance.now()-t0<1100)requestAnimationFrame(f);})();
    document.getElementById("chatq").blur();});
  for(const [h,t,ms] of [[ih-200,40,90],[ih-90,60,120],[ih-20,30,120]]){await pause(page,ms);
    await page.evaluate(([h,t])=>{const v=window.visualViewport;v._h=h;v._t=t;v.dispatchEvent(new Event("scroll"));v.dispatchEvent(new Event("resize"));},[h,t]);}
  eq(await vv(),[ih+"px","0px"],"down: the whole screen at once, nothing in between taken");
  await pause(page,900);
  await page.evaluate(h=>{const v=window.visualViewport;v._h=h;v._t=0;v.dispatchEvent(new Event("resize"));},ih);await pause(page,200);
  const s2=await page.evaluate(()=>window.__s);
  /* One way only: the bottom edge moves down and never back up; the top never turns. */
  const turns=k=>{let dir=0,n=0;for(let i=1;i<s2.length;i++){const d=s2[i][k]-s2[i-1][k];if(Math.abs(d)<1)continue;const sg=Math.sign(d);if(dir&&sg!==dir)n++;dir=sg;}return n;};
  eq([turns(1),turns(2)],[0,0],"no bounce: "+JSON.stringify(s2.filter((x,i)=>i%6===0)));
  const last=s2[s2.length-1],first=s2[0];
  if(!(last[2]>first[2]+100))throw new Error("it did not move down to its place: "+JSON.stringify([first,last]));
},{prefs:{anim:true},ua:"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  init:()=>{const real=window.visualViewport;const fake=new EventTarget();fake._h=null;fake._t=0;
    Object.defineProperty(fake,"height",{get(){return fake._h==null?innerHeight:fake._h;}});
    Object.defineProperty(fake,"offsetTop",{get(){return fake._t;}});
    Object.defineProperty(fake,"width",{get(){return innerWidth;}});
    Object.defineProperty(window,"visualViewport",{get(){return fake;},configurable:true});}});
await test("A missed day: moved to a free day with rest either side, or its key lift carried into the next day and into that workout; each with Undo, offered once",async page=>{
  const setUp=async(full)=>page.evaluate(async(full)=>{
    const st=await import("/js/state.js"),S=st.S,U=await import("/js/util.js"),Sc=await import("/js/engine/schedule.js"),Sp=await import("/js/data/splits.js");
    const now=U.today(),add=n=>{const d=new Date(now+"T00:00:00");d.setDate(d.getDate()+n);return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
    /* The week starts two days ago, so yesterday is always in it. */
    S.prefs.wkstart=Sc.isoWeekday(add(-2));
    const PULL=[Sp.ex("Bent Over Barbell Row",3,8,12),Sp.ex("Wide-Grip Lat Pulldown",3,8,12)],PUSH=[Sp.ex("Barbell Bench Press - Medium Grip",3,8,12),Sp.ex("Standing Military Press",3,8,12)],
          LEGS=[Sp.ex("Barbell Squat",3,8,12),Sp.ex("Romanian Deadlift",3,8,12)];
    const days=[Sp.day("Pull",PULL)],wd=n=>[Sc.isoWeekday(add(n))];
    days[0].wd=wd(-1);
    if(full){[[0,"Push",PUSH],[1,"Legs",LEGS],[2,"Push",PUSH],[3,"Legs",LEGS],[4,"Push",PUSH],[-2,"Legs",LEGS]].forEach(([n,nm,ex])=>{const d=Sp.day(nm,JSON.parse(JSON.stringify(ex)));d.wd=wd(n);days.push(d);});}
    else{const d=Sp.day("Push",PUSH);d.wd=wd(1);days.push(d);const l=Sp.day("Legs",LEGS);l.wd=wd(3);days.push(l);}
    const p=st.makeProgram({id:"miss",name:"Mine",days:days});p.schedule="week";
    days.forEach((d,i)=>{p.days[i].wd=d.wd;});
    S.programs=[p];S.activeProgram=p.id;S.progSince={id:p.id,date:add(-30)};S.sessions=[];S.daySwap={};delete S.dayAdd;delete S.missedDone;S.profile.mins=90;st.saveDB();
    const V=(await import("/js/ui/view.js")).V;V.assess=false;V.tab="train";V.train="days";V.tdate=null;(await import("/js/ui/render.js")).render();},full);
  await setUp(false);await pause(page,300);
  const c1=await page.textContent('#app');
  if(!/You missed Pull on/.test(c1)||!(await page.$('[data-missdo="move"]')))throw new Error("no offer to move the missed day: "+c1.slice(0,400));
  await page.tap('[data-missdo="move"]');await pause(page,300);
  eq(await page.evaluate(async()=>{const st=await import("/js/state.js"),U=await import("/js/util.js");const sp=st.split();return [sp.days.find(d=>d.id===st.S.daySwap[U.today()]).name,document.querySelector('.thero2-n').textContent];}),["Pull","Pull"],"moved to today, a free day with no back work either side");
  if(await page.$('[data-missdo]'))throw new Error("offered again after it was dealt with");
  await page.tap('.toast-undo');await pause(page,300);
  eq(await ev(page,"[Object.keys(S.daySwap||{}).length,!!document.querySelector('[data-missdo=\"move\"]')]"),[0,true],"Undo: back as it was, and offered again");
  /* Trained it, just not logged (owner, 5 Nov): the workout for that day, saved under its date, and the card goes. */
  const yd=await page.evaluate(async()=>{const U=await import("/js/util.js");const d=new Date(U.today()+"T00:00:00");d.setDate(d.getDate()-1);return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);});
  await page.tap('.reco [data-pastday]');await pause(page,700);
  eq(await ev(page,"[S.active.date,S.active.dayName,!!S.active.past]"),[yd,"Pull",true],"yesterday's Pull, on the workout screen");
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,700);
  await finishEarly(page);await page.tap('[data-confirmok]');await pause(page,900);
  await page.evaluate(async()=>{const a=await import("/js/ui/actions.js");a.closeSheet();});await pause(page,400);
  eq(await ev(page,"[S.sessions.some(s=>s.date==='"+yd+"'&&s.dayName==='Pull'),!!document.querySelector('[data-missdo]')]"),[true,false],"logged under yesterday; nothing missed now");
  /* Every day of the week taken: the row goes into today's Push, two sets, and into its workout. */
  await setUp(true);await pause(page,300);
  if(!(await page.$('[data-missdo="fold"]')))throw new Error("no offer to carry the key lift: "+(await page.textContent('#app')).slice(0,400));
  if(!/Bent Over Barbell Row, 2 sets, today/.test(await page.textContent('.reco')))throw new Error("the lift and its sets not named");
  await page.tap('[data-missdo="fold"]');await pause(page,300);
  if(!/plus Bent Over Barbell Row from a missed day/.test(await page.textContent('.tdc')))throw new Error("today's card does not say what was carried");
  await page.tap('.tdc [data-startday]');await pause(page,500);await skipReady(page);
  eq(await ev(page,"S.active.entries.map(e=>[e.name,e.planned.sets])"),[["Barbell Bench Press - Medium Grip",3],["Standing Military Press",3],["Bent Over Barbell Row",2]],"the workout carries it");
  /* Arabic. */
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.active=null;delete st.S.missedDone;delete st.S.dayAdd;st.S.prefs.lang="ar";(await import("/js/i18n/exnames.js")).applyLang();(await import("/js/ui/render.js")).render();});
  await pause(page,300);
  if(!/فاتك/.test(await page.textContent('.reco')))throw new Error("not in Arabic");
});
await test("A missed day that fits nowhere (owner, 9 Nov): Skip, log it, or Adjust the week, which puts its key lift in anyway and says the day gets longer",async page=>{
  const setUp=async(full)=>page.evaluate(async(full)=>{
    const st=await import("/js/state.js"),S=st.S,U=await import("/js/util.js"),Sc=await import("/js/engine/schedule.js"),Sp=await import("/js/data/splits.js");
    const now=U.today(),add=n=>{const d=new Date(now+"T00:00:00");d.setDate(d.getDate()+n);return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
    /* The week starts two days ago, so yesterday is always in it. */
    S.prefs.wkstart=Sc.isoWeekday(add(-2));
    const PULL=[Sp.ex("Bent Over Barbell Row",3,8,12),Sp.ex("Wide-Grip Lat Pulldown",3,8,12)],PUSH=[Sp.ex("Barbell Bench Press - Medium Grip",3,8,12),Sp.ex("Standing Military Press",3,8,12)],
          LEGS=[Sp.ex("Barbell Squat",3,8,12),Sp.ex("Romanian Deadlift",3,8,12)];
    const days=[Sp.day("Pull",PULL)],wd=n=>[Sc.isoWeekday(add(n))];
    days[0].wd=wd(-1);
    if(full){[[0,"Push",PUSH],[1,"Legs",LEGS],[2,"Push",PUSH],[3,"Legs",LEGS],[4,"Push",PUSH],[-2,"Legs",LEGS]].forEach(([n,nm,ex])=>{const d=Sp.day(nm,JSON.parse(JSON.stringify(full==="tight"?ex.concat([Sp.ex("Leg Press",4,8,12),Sp.ex("Dumbbell Flyes",4,8,12),Sp.ex("Barbell Curl",4,8,12)]):ex)));d.wd=wd(n);days.push(d);});}
    else{const d=Sp.day("Push",PUSH);d.wd=wd(1);days.push(d);const l=Sp.day("Legs",LEGS);l.wd=wd(3);days.push(l);}
    const p=st.makeProgram({id:"miss",name:"Mine",days:days});p.schedule="week";
    days.forEach((d,i)=>{p.days[i].wd=d.wd;});
    S.programs=[p];S.activeProgram=p.id;S.progSince={id:p.id,date:add(-30)};S.sessions=[];S.daySwap={};delete S.dayAdd;delete S.missedDone;S.profile.mins=full==="tight"?20:90;st.saveDB();
    const V=(await import("/js/ui/view.js")).V;V.assess=false;V.tab="train";V.train="days";V.tdate=null;(await import("/js/ui/render.js")).render();},full);
  await setUp("tight");await pause(page,300);
  const txt=await page.textContent('.reco');
  if(!/You can still make it up, or skip it/.test(txt))throw new Error("not the nothing-fits card: "+txt);
  eq(await page.$$eval('.reco-a .btn',a=>a.map(b=>b.textContent)),["Adjust the week","I trained it: log it","Skip"],"the three choices, Adjust first");
  await page.tap('[data-missadj="open"]');await pause(page,600);
  const sh=await page.textContent('#sheet');
  if(!/Make up Pull/.test(sh)||!/Bent Over Barbell Row, 2 sets/.test(sh)||!/min longer/.test(sh))throw new Error("the sheet: "+sh.slice(0,300));
  await page.tap('#sheet [data-missadj="fold"]');await pause(page,500);
  /* Pull dealt with; this test's week also left Legs two days ago unlogged, so that one may follow. */
  const pullCard="/You missed Pull/.test((document.querySelector('.reco[data-k^=miss]')||{}).textContent||'')";
  eq(await ev(page,"[!!V.sheet,Object.values(S.dayAdd||{}).flat().map(a=>a.name),"+pullCard+"]"),[false,["Bent Over Barbell Row"],false],"added anyway; Pull's card goes");
  await page.tap('.toast-undo');await pause(page,300);
  eq(await ev(page,"[Object.keys(S.dayAdd||{}).length,"+pullCard+"]"),[0,true],"Undo: as it was");
  await page.tap('[data-missok]');await pause(page,300);
  eq(await ev(page,"["+pullCard+",document.querySelector('.toast').textContent.indexOf('Skipped')>=0]"),[false,true],"Skip");
});
await test("My programs (owner, 9 Nov): the program rows are solid, not frosted, so Safari has no blur to redraw as the page comes to rest",async page=>{
  await tapTab(page,"train");await pause(page,500);
  await page.evaluate(()=>{const b=document.createElement("button");b.setAttribute("data-tplan","programs");document.querySelector("#app").appendChild(b);b.click();});await pause(page,900);
  const r=await page.$$eval("#app .drow.bsp",a=>a.map(x=>{const c=getComputedStyle(x);return [c.backdropFilter,c.webkitBackdropFilter||"none",+(c.backgroundColor.match(/[\d.]+(?=\))/)||[1])[0]>=.9||!/rgba/.test(c.backgroundColor)];}));
  if(!r.length)throw new Error("no program rows");
  if(r.some(x=>x[0]!=="none"||x[2]!==true))throw new Error("a frosted or see-through row: "+JSON.stringify(r));
});
await test("A restart nobody asked for (owner, 9 Nov: logging Football showed a white page and reloaded): the next launch notes what was tapped last, shown under About; a reload or putting the app away notes nothing",async(page,env)=>{
  /* An ordinary reload: nothing noted. */
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).startActivity("Football");});await pause(page,800);
  await page.reload();await pause(page,1200);
  eq(await page.evaluate(()=>localStorage.getItem("bunyan:crash")),null,"a reload is not a crash");
  /* The page's process dies straight after a tap, as Safari's does when it runs out of memory. */
  await page.tap('[data-logact]');await pause(page,300);
  const cdp=await env.ctx.newCDPSession(page);cdp.send("Page.crash").catch(()=>{});await new Promise(r=>setTimeout(r,800));
  const p2=await env.ctx.newPage();p2.on("pageerror",e=>env.errs.push(e.message));
  await p2.goto(URL_);await p2.waitForTimeout(1500);
  const notes=await p2.evaluate(()=>JSON.parse(localStorage.getItem("bunyan:crash")||"[]"));
  eq([notes.length,notes[0]&&notes[0].after],[1,"logact"],"the restart and the tap before it");
  await p2.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("about");});await p2.waitForTimeout(600);
  const txt=await p2.textContent("#sheet");
  if(!/Unexpected restarts/.test(txt)||!/logact/.test(txt))throw new Error("not under About: "+txt.slice(0,300));
  /* Owner, 18 Nov: which release, and when the app was last alive (not the next launch). */
  const ver=await p2.evaluate(async()=>(await import("/js/version.js")).VERSION);
  eq([notes[0].v,typeof notes[0].seen,notes[0].seen<=notes[0].at],[ver,"number",true],"the note keeps the version and the last sign of life, before the launch that found it");
  const vn=Math.floor(ver/100)+"."+String(ver%100).padStart(2,"0");
  if(!new RegExp("version\\s*"+vn.replace(".","\\.")).test(txt))throw new Error("the version is not shown: "+txt.slice(0,300));
  /* Put away and brought back: still nothing new. */
  await p2.evaluate(()=>{document.querySelector('[data-close]')&&document.querySelector('[data-close]').click();});
  await p2.reload();await p2.waitForTimeout(1000);
  eq(await p2.evaluate(()=>JSON.parse(localStorage.getItem("bunyan:crash")||"[]").length),1,"nothing more after a clean reload");
  /* Cleared from About, so a new one stands out. */
  await p2.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("about");});await p2.waitForTimeout(600);
  await p2.tap('#sheet [data-crashclear]');await p2.waitForTimeout(500);
  eq([await p2.evaluate(()=>localStorage.getItem("bunyan:crash")),await p2.$$eval("#sheet [data-crashclear]",a=>a.length)],[null,0],"cleared: no notes, no section");
  await p2.close();
},{prefs:{autorest:false}});
await test("Profile (owner, 9 Nov review): one door to You, weeks kept as Progress counts them, the default name offered to be set, chat history with the data, and the version",async page=>{
  await tapTab(page,"profile");await pause(page,600);
  eq(await page.$$eval('#app [data-sheet="set_you"]',a=>a.map(x=>x.className)),["pid-top"],"only the card opens You");
  const kept=await page.evaluate(async()=>(await import("/js/engine/stats.js")).weekRun().weeks);
  const st=await page.$$eval('#app .pid-stats>div',a=>a.map(d=>[d.querySelector("b").getAttribute("data-count-to")||d.querySelector("b").textContent,d.querySelector("span").textContent]));
  eq(st[1],[String(kept),"Weeks kept"],"weeks kept, as Progress counts them");
  if(!/yrs/.test(await page.$eval('#app .pid-top',e=>e.textContent)))throw new Error("age and height not on the card");
  await page.tap('.dhead [data-pset]');await pause(page,400);
  eq(await page.$$eval('#app .sg',a=>a.map(g=>[g.querySelector(".sg-h").textContent,g.querySelectorAll(".srow").length])),
    [["Account",3],["Preferences",7],["Coach",4],["Your data",3],["Help",2]],"the groups");
  const v=await page.evaluate(async()=>(await import("/js/version.js")).VERSION);
  /* shown as major.minor (owner, 25 Nov: "3.14, next V3.15"): 320 reads 3.20 */
  eq(await page.$eval('#app .pver',e=>e.textContent),"Bunyan · version "+Math.floor(v/100)+"."+String(v%100).padStart(2,"0"),"the version at the foot, as major.minor");
  await page.evaluate(()=>document.querySelector(".dhead button").click());await pause(page,500);
  await page.tap('#app .pid-name');await pause(page,500);
  if(!(await page.$('#sheet input,#sheet textarea,.dlg input')))throw new Error("Add your name opens no name field");
});
await test("Settings (owner, 9 Nov review): You keeps Save in reach while it scrolls; Training says what RPE is; App folds the Home Screen note and About gives the version; Arabic's 'last set' fits its button",async page=>{
  await tapTab(page,"profile");await pause(page,500);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("set_you");});await pause(page,700);
  const f=await page.evaluate(()=>{const f=document.querySelector("#sheet .sfoot"),b=f.querySelector("[data-saveyou]").getBoundingClientRect(),box=document.querySelector("#sheet .sheetbox").getBoundingClientRect();
    return [getComputedStyle(f).position,Math.round(b.bottom)<=Math.round(box.bottom),Math.round(b.width)];});
  eq([f[0],f[1]],["sticky",true],"Save pinned in sight before scrolling");
  if(f[2]<340)throw new Error("Save is narrow: "+f[2]);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("set_training");});await pause(page,600);
  if(!/out of 10/.test(await page.textContent("#sheet")))throw new Error("RPE not explained");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("set_app");});await pause(page,600);
  eq(await page.$eval("#sheet details.sg-more",d=>d.open),false,"the Home Screen note folded");
  if(!(await page.$('#sheet [data-hapttest] .srow-play'))&&await page.$('#sheet [data-hapttest]'))throw new Error("Test haptics has no Try");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("about");});await pause(page,600);
  if(!/version \d+/.test(await page.textContent("#sheet")))throw new Error("no version in About");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="ar";(await import("/js/i18n/exnames.js")).applyLang();
    (await import("/js/ui/actions.js")).openSheet("set_training");});await pause(page,700);
  const cut=await page.$$eval('#sheet .seg-b',a=>a.filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent));
  eq(cut,[],"no choice cut short in Arabic");
});
await test("Assessment (owner, 9 Nov): a main goal and up to two more, the days taking turns between them; a muscle or its parts to bring up, each part given an exercise that works it",async page=>{
  const go=async(step)=>{await page.evaluate(async st=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");
    V.asd.step=A.STEPS.indexOf(st);(await import("/js/ui/render.js")).render();},step);await pause(page,250);};
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");
    V.asd=A.draftFrom();Object.assign(V.asd,{age:30,height:180,weight:82,days:3,wd:[],goal:"gain",gear:"gym"});V.assess=true;});
  await go("goal");
  /* 3.45: the main goal, one tap, then anything else on its own screen (up to two). */
  eq(await page.$$eval('[data-as^="goal|"]',a=>a.length),8,"every goal once, in one list");
  await page.tap('[data-as="goal|gain"]');await pause(page,600);
  eq(await asAt(page),"goal2","picked, and on to anything else");
  eq(await page.$$eval('[data-asm^="goals2|"]',a=>a.map(e=>e.dataset.asm.split("|")[1])),["strength","athletic","endurance","mobility"],"only goals that are not about calories, not the main one");
  eq(await page.textContent('[data-asnext]'),"Skip","nothing picked: Skip");
  await page.tap('[data-asm="goals2|strength"]');await pause(page,150);
  await page.tap('[data-asm="goals2|endurance"]');await pause(page,150);
  await page.tap('[data-asm="goals2|mobility"]');await pause(page,200);
  eq(await ev(page,"[V.asd.goal,V.asd.goals2]"),["gain",["strength","endurance"]],"three at most");
  eq(await page.textContent('[data-asnext]'),"Next","something picked: Next");
  await page.tap('[data-asm="goals2|endurance"]');await pause(page,150);
  eq(await ev(page,"[V.asd.goal,V.asd.goals2]"),["gain",["strength"]],"tapped off");
  
  await go("focus");
  await focusTap(page,"Shoulders.side");await pause(page,120);
  await focusTap(page,"Shoulders.rear");await pause(page,120);
  await focusTap(page,"Chest");await pause(page,120);
  await focusTap(page,"Chest.upper");await pause(page,120);
  eq(await ev(page,"V.asd.focus"),["Shoulders.side","Shoulders.rear","Chest.upper"],"a part replaces its whole muscle");
  await focusTap(page,"Back");await pause(page,120);
  await focusTap(page,"Glutes.max");await pause(page,200);
  eq(await ev(page,"V.asd.focus.length"),5,"as many as wanted (3.37), any of their parts");
  
  await go("result");for(let i=0;i<20&&!(await page.$('[data-asuse]'));i++)await pause(page,250);
  await page.tap('[data-asuse]');await pause(page,700);
  const r=await page.evaluate(async()=>{const st=await import("/js/state.js"),P=await import("/js/data/parts.js"),S=st.S,sp=st.split();
    const days=sp.days.filter(d=>d.ex.length);
    return {g2:S.profile.goals2,goals:days.map(d=>d.goal),
      mainHi:days.map(d=>{const e=d.ex.find(x=>x.lo);return e?e.hi:null;}),
      parts:["Shoulders.side","Shoulders.rear","Chest.upper"].map(pid=>days.some(d=>d.ex.some(e=>P.works(e.name,pid))))};});
  eq(r.g2,["strength"],"kept on the profile");
  eq(r.goals,["gain","strength","gain"],"the days take turns: muscle, strength, muscle");
  if(!(r.mainHi[1]<r.mainHi[0]))throw new Error("the strength day's first lift is not heavier (fewer reps): "+JSON.stringify(r.mainHi));
  eq(r.parts,[true,true,true],"each part has an exercise that works it");
  await tapTab(page,"train");await pause(page,300);
  await page.evaluate(()=>{const b=document.createElement("button");b.setAttribute("data-tplan","program");document.querySelector("#app").appendChild(b);b.click();});await pause(page,900);
  eq(await page.$$eval('#app .dgoal',a=>a.map(x=>x.textContent)),["Build muscle","Get stronger","Build muscle"],"each day says its goal");
  
});
await test("Coach (owner, 9 Nov review): the month reviewed in its first days, its change made with one tap and Undo; the week strip counts weeks kept; the header names every goal",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S;
    S.sessions=[];for(let i=0;i<12;i++){const d=new Date(Date.UTC(2026,9,2+i*2)).toISOString().slice(0,10);
      S.sessions.push({id:"m"+i,date:d,dayName:"Full Body",entries:[{name:"Barbell Bench Press - Medium Grip",sets:[{w:60,r:8},{w:60,r:8}]},{name:"Barbell Squat",sets:[{w:100,r:8},{w:100,r:8}]}]});}
    S.profile.goal="gain";delete S.profile.goals2;st.saveDB();});
  await page.evaluate(async()=>{const st=await import("/js/state.js"),Sp=await import("/js/data/splits.js");
    const p=st.makeProgram({id:"mo",name:"Mine",days:[Sp.day("Upper",[Sp.ex("Barbell Bench Press - Medium Grip",3,8,12)]),Sp.day("Lower",[Sp.ex("Barbell Squat",3,8,12)])]});
    st.S.programs=[p];st.S.activeProgram="mo";st.saveDB();});
  await tapTab(page,"coach");await pause(page,700);
  if(!(await page.$('.mocard')))throw new Error("no monthly review: "+(await page.textContent('#app')).slice(0,300));
  const txt=await page.textContent('.mocard');
  if(!/October 2026/.test(txt))throw new Error("not October's: "+txt.slice(0,200));
  if(!/2 holding|2 slipping|holding/.test(txt))throw new Error("the main lifts not read: "+txt);
  if(!(await page.$('.mocard [data-modo="emphasis"]')))throw new Error("no new emphasis offered: "+txt);
  /* An apostrophe stays an apostrophe ("the textbook&#39;s" showed as typed). */
  if(/&#?\w+;/.test(txt)||!/textbook's/.test(txt))throw new Error("an escaped character shows as typed: "+txt);
  const before=await ev(page,"S.activeProgram");
  await page.tap('.mocard [data-modo="emphasis"]');await pause(page,700);
  eq(await ev(page,"[S.profile.goals2,S.programs.filter(p=>p.id===S.activeProgram)[0].days.filter(d=>d.ex.length).map(d=>d.goal).filter(Boolean).length>0]"),[["strength"],true],"strength added and the week rebuilt with days of each goal");
  if(!/Build muscle \+ Get stronger/.test(await page.textContent('.phead-sub')))throw new Error("the header does not name both goals");
  await page.tap('.toast-undo');await pause(page,500);
  eq(await ev(page,"[S.profile.goals2===undefined||S.profile.goals2.length===0,S.activeProgram]"),[true,before],"Undo: as it was");
  if(!/weeks? kept/.test(await page.textContent('.cweek2')))throw new Error("the strip still counts days");
  await page.tap('.mocard [data-mook]');await pause(page,400);
  eq(await ev(page,"[S.moDone,!!document.querySelector('.mocard')]"),["2026-10",false],"done for the month");
},{init:clockAt(2026,11,5)});
await test("Weekly check-in (owner, 9 Nov review): protein and steps read against their targets, a missed protein target said with the way to the meal plan",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),U=await import("/js/util.js"),Sc=await import("/js/engine/schedule.js"),S=st.S;
    const ws=Sc.weekStartOf(U.today());S.goals.p=160;S.goals.steps=10000;delete S.ckDone;
    for(let i=1;i<=6;i++){const d=new Date(ws+"T00:00:00");d.setDate(d.getDate()-i);const iso=new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
      S.days[iso]=Object.assign({},S.days[iso]||{},{steps:4000,meals:{Lunch:{items:[{n:"x",kcal:S.goals.kcal,p:90,c:0,f:0}]}}});}
    st.saveDB();});
  await tapTab(page,"coach");await pause(page,700);
  const ck=await page.textContent('.ckcard:not(.mocard)');
  if(!/Protein: 90 g a day on average against 160 g/.test(ck))throw new Error("no protein line: "+ck.slice(0,400));
  if(!/Steps: 4,000 a day/.test(ck))throw new Error("no steps line");
  if(!(await page.$('.ckcard [data-ckdo="protein"]'))||!(await page.$('.ckcard [data-ckdo="steps"]')))throw new Error("protein or steps change missing");
  await page.tap('.ckcard [data-ckdo="steps"]');await pause(page,400);
  eq(await ev(page,"S.goals.steps"),5500,"a step goal that can be met");
  await page.tap('.ckcard [data-ckdo="protein"]');await pause(page,700);
  eq(await ev(page,"[V.tab,V.fplan]"),["food","plan"],"to the meal plan");
});
await test("Plan check (owner, 9 Nov review): a part asked for that the week no longer works is found and put back; a strength day among size days is not called too light",async page=>{
  const r=await page.evaluate(async()=>{const st=await import("/js/state.js"),Sp=await import("/js/data/splits.js"),PC=await import("/js/engine/plancheck.js"),P=await import("/js/data/parts.js"),S=st.S;
    const p=st.makeProgram({id:"pc",name:"Mine",days:[Sp.day("Upper",[Sp.ex("Barbell Bench Press - Medium Grip",3,8,12),Sp.ex("Bent Over Barbell Row",3,8,12)])]});
    S.programs=[p];S.activeProgram=p.id;S.profile.focus=["Shoulders.side"];S.gear=null;
    /* Adding an exercise adds sets: the head holds that back while the seed's lighter week
       is due and its calories are under maintenance for the goal (rules 1 and 3). Put off,
       and the targets the coach suggests, so the finding is said. */
    S.deload={snooze:"2099-01-01"};Object.assign(S.goals,(await import("/js/engine/formulas.js")).macroTargets());st.saveDB();
    const f=PC.checkPlans().filter(x=>x.id==="part:Shoulders.side")[0];
    return {title:f&&f.title,act:f&&f.fix.act};});
  eq(r,{title:"Nothing in your week works your side delts",act:"addpart"},"the missing part found");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.pcheck=true;(await import("/js/ui/render.js")).render();});await pause(page,500);
  const btn=await page.$('[data-pcfix="part:Shoulders.side"]');
  if(!btn)throw new Error("no fix button: "+(await page.textContent('#app')).slice(0,300));
  await btn.tap();await pause(page,500);
  eq(await page.evaluate(async()=>{const st=await import("/js/state.js"),P=await import("/js/data/parts.js");
    const d=st.split().days[0];return [d.ex.some(e=>P.works(e.name,"Shoulders.side")),P.works(d.ex[0].name,"Shoulders.side")];}),[true,true],"a side-delt exercise, first in its day");
  /* Built for size and strength: the strength day's first lift is heavy, the size days' are not, and nothing is flagged. */
  const flags=await page.evaluate(async()=>{const st=await import("/js/state.js"),Pl=await import("/js/engine/plan.js"),PC=await import("/js/engine/plancheck.js"),S=st.S;
    S.profile.goal="gain";S.profile.goals2=["strength"];S.profile.days=3;S.profile.wd=[];S.profile.focus=[];Pl.buildPlan();
    return PC.checkPlans().map(x=>x.id);});
  if(flags.indexOf("int-str")>=0)throw new Error("a strength day among size days called too light: "+flags.join(","));
});
await test("Body and food round (owner, 10 Nov): muscles by region with their parts and a picks summary; forearms and inner thighs built into the week; six kitchens and liked foods by kind; InBody in two steps; Progress with no loose words",async page=>{
  /* The muscle picker: regions, rows that open to their parts, the picks at the top. */
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");V.tab="coach";V.assess=true;V.asd=A.draftFrom();V.asd.step=A.STEPS.indexOf("focus");V.asd.focus=[];(await import("/js/ui/render.js")).render();});
  await pause(page,600);
  /* 3.37: the muscles as chips over the body; their parts under "Parts of a muscle". */
  eq(await ev(page,"[document.querySelectorAll('#app .asreg').length,document.querySelectorAll('#app .asfm-d').length,document.querySelectorAll('#app .asfchips .aschip').length]"),[4,12,13],"four regions with an opening row for every muscle (3.42: Inner thighs too); Full body and the twelve as chips");
  await page.evaluate(()=>{document.querySelector('#app .asparts-d').open=true;});
  await page.click('#app .asfm-d summary:has-text("Forearms")');await pause(page,200);
  await page.click('#app [data-asm="focus|Forearms.grip"]');await pause(page,400);
  eq(await ev(page,"document.querySelector('#app .asfm-d[open] summary').textContent.indexOf('Grip')>=0"),true,"the row stays open with its part named");
  await page.click('#app .asfchips [data-asfm="Adductors"]');await pause(page,400);
  eq(await ev(page,"[V.asd.focus,document.querySelectorAll('#app .asfchips .aschip.on').length]"),[["Forearms.grip","Adductors"],2],"a part and a muscle picked, both chips on");
  await page.click('#app .asfchips [data-asfm="Adductors"]');await pause(page,400);
  eq(await ev(page,"V.asd.focus"),["Forearms.grip"],"taken off by its chip");
  /* Each muscle drawn, each part a card with what it is. */
  await page.evaluate(()=>{const c=document.querySelector('#app .asreg [data-asm="focus|Forearms"]');c.closest("details").open=true;});
  eq(await ev(page,"[document.querySelectorAll('#app .asfm-fig .bmap').length,document.querySelectorAll('#app .asfm-d[open] .aspart').length,document.querySelector('#app .asfm-d[open] .aspart.on b').textContent]"),[12,4,"Grip"],"a figure on every muscle; the opened one's parts as cards");
  /* Equipment: the three, or exactly what is there. */
  /* 3.45: what is there exactly, on its own screen after "Something else". */
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");V.asd.step=A.STEPS.indexOf("gear");V.asd.gear="bw";V.asd.gearx=null;(await import("/js/ui/render.js")).render();});await pause(page,400);
  eq(await page.$$eval('#app [data-as^="gear|"]',a=>a.map(e=>e.dataset.as.split("|")[1])),["gym","home","bw","custom"],"three places, and something else");
  await page.tap('#app [data-as="gear|custom"]');await pause(page,700);
  eq(await asAt(page),"gearx","something else: what you have");
  await page.tap('#app [data-asm="gearx|Barbell"]');await pause(page,250);
  await page.tap('#app [data-asm="gearx|Dumbbell"]');await pause(page,250);
  eq(await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");return [V.asd.gear,A.gearOf(V.asd)];}),["custom",["Barbell","Dumbbell","Bodyweight"]],"a barbell and dumbbells, and the body");
  await page.tap('#app [data-asback]');await pause(page,400);
  await page.tap('#app [data-as="gear|gym"]');await pause(page,700);
  eq(await ev(page,"[V.asd.gear,V.asd.gearx]"),["gym",null],"a gym");
  eq(await asAt(page),"focus","and what you have is not asked");
  /* The week built for forearms and inner thighs holds work for both. */
  const wk=await page.evaluate(async()=>{const st=await import("/js/state.js"),Pl=await import("/js/engine/plan.js"),X=await import("/js/data/exercises.js");
    const S=st.S;S.profile.goal="gain";S.profile.goals2=[];S.profile.days=4;S.profile.wd=[];S.profile.focus=["Forearms","Adductors","Hamstrings.curl"];S.gear=null;Pl.buildPlan();
    const ex=[].concat(...st.split().days.map(d=>d.ex.map(e=>e.name)));return [ex.some(n=>X.muscleOf(n)==="Forearms"),ex.some(n=>X.muscleOf(n)==="Adductors"||/adduct/i.test(n)),ex.some(n=>/leg curl|nordic|glute.?ham/i.test(n))];});
  eq(wk,[true,true,true],"forearms, inner thighs and a hamstring curl in the week");
  /* Six kitchens; liked foods by kind, folded past eight. */
  await page.evaluate(async()=>{const N=await import("/js/engine/nutrition.js");await new Promise(r=>N.loadFoods(r));const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");V.asd.step=A.STEPS.indexOf("style");(await import("/js/ui/render.js")).render();});
  await pause(page,600);
  eq(await ev(page,"[...document.querySelectorAll('#app [data-as^=\"style|\"]')].map(b=>b.dataset.as.split('|')[1])"),["egy","lev","gulf","med","intl","mixed"],"six kitchens");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");V.asd.step=A.STEPS.indexOf("likes");(await import("/js/ui/render.js")).render();});await pause(page,400);
  eq(await ev(page,"[document.querySelectorAll('#app .aslk').length>=4,document.querySelectorAll('#app .aslk-more').length>=3]"),[true,true],"liked foods by kind, the rest folded");
  /* 3.62 (owner, 22 Dec: "option to search … more like an app"): rows with pictures, a
     search that hides what does not match without a redraw. */
  const rows0=await page.$$eval('#app .aslk-r:not([hidden])',a=>a.length);
  await page.evaluate(()=>{window.__same=document.querySelector('#app .aslk');});
  await page.focus('#as_lq');await page.keyboard.type("chick");await pause(page,200);
  const s1=await page.evaluate(()=>({same:document.querySelector('#app .aslk')===window.__same,shown:[...document.querySelectorAll('#app .aslk-r')].filter(r=>!r.hidden).map(r=>r.textContent.trim()),
    pics:document.querySelectorAll('#app .aslk-r .fpic').length>0}));
  eq([s1.same,s1.pics,s1.shown.length>0&&s1.shown.length<rows0,s1.shown.every(x=>/chick/i.test(x))],[true,true,true,true],"in place, with pictures, only what matches");
  /* More to leave out, each a rule on the food list. */
  const lo=await page.evaluate(async()=>{const M=await import("/js/engine/mealplan.js"),N=await import("/js/engine/nutrition.js");const f=id=>N.FOODDB.filter(x=>x.id===id)[0];
    const ok=(id,no)=>M.allowed(f(id),{diet:"any",avoid:no});
    return [M.AVOID_OPTS.reduce((n,g)=>n+g[1].length,0),ok("shrimp",["shellfish"]),ok("tilapia_ck",["shellfish"]),ok("beef_lean",["redmeat"]),ok("chicken_breast",["redmeat"]),ok("green_beans",["legumes"]),ok("lentils",["legumes"]),ok("tahina",["sesame"])];});
  eq(lo,[14,false,true,false,true,true,false,false],"14 choices; shellfish apart from fish, green beans not beans");
  const plan=await page.evaluate(async()=>{const M=await import("/js/engine/mealplan.js");const d=M.buildMealPlan({kcal:2400,p:170,c:260,f:75},{meals:4,diet:"any",avoid:[],style:"gulf",powder:false});
    return d.map(m=>m.items.map(i=>i.fid).join(",")).join("|");});
  if(!/kabsa|machboos|mandi|saloona|harees|dates|laban_rayeb|ayran/.test(plan))throw new Error("a Gulf kitchen plan has no Gulf dish: "+plan);
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.assess=false;V.asd=null;(await import("/js/ui/render.js")).render();});
  /* InBody: two steps; the paste box folded; each figure with its unit inside. */
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("inbody");});await pause(page,700);
  eq(await ev(page,"[document.querySelectorAll('#sheet .ibstep').length,document.getElementById('ibPaste').open,document.querySelectorAll('#sheet .ibf-u').length,!!document.querySelector('#sheet .sfoot [data-ibsave]')]"),[2,false,6,true],"read, then check; save at the foot");
  const dw=await page.evaluate(()=>{const d=document.getElementById("ib_date").getBoundingClientRect(),s=document.querySelector("#sheet .ibstep:nth-of-type(2)").getBoundingClientRect();return d.right<=s.right+0.5&&d.left>=s.left-0.5;});
  eq(dw,true,"the date stays inside its card");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,400);
  /* Progress › Body: every line of words in a card. */
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.body=st.S.body.filter(b=>!b.waist&&!b.chest);const V=(await import("/js/ui/view.js")).V;V.tab="progress";V.ptab="body";(await import("/js/ui/render.js")).render();});
  await pause(page,800);
  eq(await ev(page,"[...document.querySelectorAll('#app .pgnone')].filter(p=>!p.closest('.pgcard,.pgtrend,.pghero,.empty,.sheetbox')).length"),0,"no loose words over the picture");
});
await test("Sky (owner, 10 Nov: dark at night, bright and sunny by day, by the season): the pictures take the sun's light for the place and minute; Settings → App turns it off and says where the sun is taken from",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.skyLoc={lat:30,lon:31.2};delete st.S.prefs.nosky;st.saveDB();});
  await tapTab(page,"train");await pause(page,600);
  const at=iso=>page.evaluate(async ms=>{const k=(await import("/js/ui/sky.js")).setSkyClock(ms);await new Promise(r=>setTimeout(r,120));
    const el=document.getElementById("bgart"),ph=el.querySelector(".photo");
    return [k.phase,el.getAttribute("data-sky"),+getComputedStyle(el).getPropertyValue("--sky-t"),ph?getComputedStyle(ph).filter:""];},Date.parse(iso));
  const night=await at("2026-11-10T19:00:00Z"),noon=await at("2026-11-10T10:00:00Z"),dusk=await at("2026-11-10T14:52:00Z");
  eq([night[0],night[1],night[2]>0.5,/brightness\(0\.3/.test(night[3])],["night","night",true,true],"Cairo at 21:00: night, dim and blue");
  eq([noon[0],noon[2],/brightness\(1/.test(noon[3])],["day",0,true],"at noon: full day, no night blue");
  eq([dusk[0],/sepia\(0\.[23]/.test(dusk[3])],["golden",true],"just before sunset: the golden hour, warm");
  /* 3.48 (owner, 21 Dec: "we no longer have sun"): the themes draw no sky, so Settings › App has no Background switch. */
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("set_app");});await pause(page,800);
  eq(await page.evaluate(()=>[!!document.querySelector('.sheetbox [data-toggle="nosky"]'),!!document.querySelector('.sheetbox .srow-sky')]),[false,false],"no Background switch in Settings");
  await page.evaluate(async()=>{(await import("/js/ui/sky.js")).setSkyClock(null);(await import("/js/ui/actions.js")).closeSheet();});
});
await test("Profile › Nutrition (owner, 9 Nov: not a shortcut to another page): its own settings, the targets one row away; meals, names, style, diet, what is left out and powder set here and used by the meal plan",async page=>{
  await tapTab(page,"settings");await pause(page,500);
  await page.tap('#app [data-sheet="set_food"]');await pause(page,700);
  eq(await ev(page,"[V.tab,V.sheet]"),["profile","set_food"],"a sheet of its own, not the Food page");
  await page.tap('#sheet [data-nset="meals|5"]');await pause(page,200);
  await page.tap('#sheet [data-nset="style|intl"]');await pause(page,200);
  await page.tap('#sheet [data-nset="diet|pesc"]');await pause(page,200);
  await page.tap('#sheet [data-navoid="nuts"]');await pause(page,200);
  await page.tap('#sheet [data-toggle="powder"]');await pause(page,200);
  eq(await ev(page,"[S.prefs.meals,S.prefs.fstyle,S.prefs.diet,S.prefs.avoid,!!S.prefs.powder]"),[5,"egy,intl","pesc",["nuts"],true],"each choice kept; International added to Egyptian (3.37: several kitchens)");
  await page.tap('#sheet [data-navoid="nuts"]');await pause(page,200);
  eq(await ev(page,"S.prefs.avoid"),[],"taken off again");
  await page.tap('#sheet [data-pgen]');await pause(page,900);
  eq(await ev(page,"[V.tab,V.fplan,!!V.pimport,V.sheet]"),["food","plan",true,null],"rebuild: the new plan to see, built from these");
  eq(await ev(page,"V.pgen&&[V.pgen.meals,V.pgen.style,V.pgen.diet]"),[5,"egy,intl","pesc"],"built from the settings just made");
  await tapTab(page,"settings");await pause(page,400);
  await page.tap('#app [data-sheet="set_food"]');await pause(page,600);
  await page.tap('#sheet [data-fsec="targets"]');await pause(page,800);
  /* The targets are edited on the plan page's daily-goal card. */
  eq(await ev(page,"[V.tab,V.fplan,V.sheet]"),["food","plan",null],"the targets row opens where they are edited");
  if(!/YOUR DAILY GOAL|Your daily goal/i.test(await page.textContent("#app")))throw new Error("not the page with the daily goal");
  eq(!!(await page.$("#app #g_kcal")),true,"the goal, ready to change");
});
await test("Back swipe on the Home Screen (owner, 9 Nov: a black page for a moment): no history entries for Safari's swipe; the app's own swipe shows the real page before under the finger, lands past a third or springs back",async(page,env)=>{
  await page.evaluate(async()=>{sessionStorage.setItem("bunyan:ownback","1");const st=await import("/js/state.js");st.S.prefs.anim=true;st.saveDB();});
  await page.reload();await pause(page,1500);
  const cdp=await env.ctx.newCDPSession(page);
  const T=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y}]});
  await tapTab(page,"train");await pause(page,500);
  const h0=await ev(page,"history.length");
  await page.evaluate(()=>{const b=document.createElement("button");b.setAttribute("data-tplan","program");document.querySelector("#app").appendChild(b);b.click();});await pause(page,900);
  eq(await ev(page,"[V.train,history.length]"),["plan",h0],"on the plan page, and no history entry for Safari to swipe to");
  /* A short drag: the page before shows under the finger, then it springs back. */
  await T("touchStart",6,400);for(let i=1;i<=6;i++){await T("touchMove",6+i*12,402);await page.waitForTimeout(16);}
  const mid=await page.evaluate(async()=>[(await import("/js/ui/view.js")).V.train,!!document.querySelector(".ebcopy"),document.getElementById("app").style.transform,!!document.querySelector("#app .tdc,#app .twk")]);
  if(mid[0]!=="days"||!mid[1]||!/translateX\(-/.test(mid[2])||!mid[3])throw new Error("the page before is not under the finger: "+JSON.stringify(mid));
  await T("touchEnd",0,0);await page.waitForTimeout(500);
  eq(await ev(page,"[V.train,!!document.querySelector('.ebcopy'),document.getElementById('app').style.transform]"),["plan",false,""],"a short drag springs back to the plan page");
  /* Past a third: it lands on Training. */
  await T("touchStart",6,400);for(let i=1;i<=10;i++){await T("touchMove",6+i*20,402);await page.waitForTimeout(16);}
  await T("touchEnd",0,0);await page.waitForTimeout(500);
  eq(await page.evaluate(async()=>[(await import("/js/ui/view.js")).V.train,!!document.querySelector(".ebcopy,.ebshade"),document.getElementById("app").style.transform,(await import("/js/ui/nav.js")).navDepth()]),["days",false,"",0],"past a third: on Training, one step back");
  /* At a tab's own page there is nothing behind: the swipe does nothing. */
  await T("touchStart",6,400);for(let i=1;i<=10;i++){await T("touchMove",6+i*20,402);await page.waitForTimeout(16);}
  await T("touchEnd",0,0);await page.waitForTimeout(300);
  eq(await ev(page,"[V.tab,V.train,!!document.querySelector('.ebcopy')]"),["train","days",false],"nothing behind a tab's own page: nothing moves");
  /* A tap on the edge's strip reaches what is under it. */
  await page.evaluate(()=>{const b=document.createElement("button");b.id="edgetap";b.style.cssText="position:fixed;left:0;top:300px;width:80px;height:60px;z-index:1";window._et=0;b.onclick=()=>window._et++;document.body.appendChild(b);});
  await T("touchStart",6,320);await T("touchEnd",0,0);await page.waitForTimeout(200);
  eq(await ev(page,"[window._et,!!document.querySelector('.ebedge')]"),[1,true],"a tap on the edge passes through");
  await page.evaluate(()=>document.getElementById("edgetap").remove());
  /* The arrow still goes back, with the app's own slide. */
  await page.evaluate(()=>{const b=document.createElement("button");b.setAttribute("data-tplan","program");document.querySelector("#app").appendChild(b);b.click();});await pause(page,900);
  await page.tap('#app [data-back]');await pause(page,800);
  eq(await ev(page,"[V.train,history.length]"),["days",h0],"the arrow goes back too, with no history spent");
  await page.evaluate(()=>sessionStorage.removeItem("bunyan:ownback"));
});
await test("Back swipe in Arabic (owner, 30 Nov: it went back from the left side): the strip is on the right edge, the finger moves left, the page leaves to the left; from the left edge nothing happens",async(page,env)=>{
  await page.evaluate(async()=>{sessionStorage.setItem("bunyan:ownback","1");const st=await import("/js/state.js");st.S.prefs.anim=true;st.saveDB();});
  await page.reload();await pause(page,1500);
  const cdp=await env.ctx.newCDPSession(page);
  const T=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y}]});
  const W=await ev(page,"innerWidth");
  eq(await page.evaluate(()=>{const r=document.querySelector(".ebedge").getBoundingClientRect();return [document.documentElement.dir,Math.round(innerWidth-r.right),r.left>innerWidth/2];}),["rtl",0,true],"the strip is on the right edge");
  await tapTab(page,"train");await pause(page,500);
  const open=async()=>{await page.evaluate(()=>{const b=document.createElement("button");b.setAttribute("data-tplan","program");document.querySelector("#app").appendChild(b);b.click();});await pause(page,900);};
  await open();
  eq(await ev(page,"V.train"),"plan","on the plan page");
  /* From the left edge, moving right: not a back swipe in Arabic. */
  await T("touchStart",6,400);for(let i=1;i<=10;i++){await T("touchMove",6+i*20,402);await page.waitForTimeout(16);}
  await T("touchEnd",0,0);await page.waitForTimeout(500);
  eq(await ev(page,"V.train"),"plan","from the left edge nothing goes back");
  /* From the right edge, moving left: the page follows the finger out to the left. */
  const x0=W-6;
  await T("touchStart",x0,400);for(let i=1;i<=6;i++){await T("touchMove",x0-i*12,402);await page.waitForTimeout(16);}
  const mid=await page.evaluate(()=>{const c=document.querySelector(".ebcopy");return [!!c,c?c.style.transform:"",document.getElementById("app").style.transform];});
  if(!mid[0]||!/translateX\(-/.test(mid[1])||!/translateX\(\d/.test(mid[2]))throw new Error("the page does not follow the finger left: "+JSON.stringify(mid));
  await T("touchEnd",0,0);await page.waitForTimeout(500);
  eq(await ev(page,"[V.train,!!document.querySelector('.ebcopy')]"),["plan",false],"a short drag springs back");
  await T("touchStart",x0,400);for(let i=1;i<=10;i++){await T("touchMove",x0-i*20,402);await page.waitForTimeout(16);}
  await T("touchEnd",0,0);await page.waitForTimeout(500);
  eq(await ev(page,"[V.train,!!document.querySelector('.ebcopy,.ebshade'),document.getElementById('app').style.transform]"),["days",false,""],"past a third: back on Training");
  await page.evaluate(()=>sessionStorage.removeItem("bunyan:ownback"));
},{prefs:{lang:"ar"}});
await test("Dock with the swipe (owner, 10 Nov: the highlight lagged behind the page): it moves with the finger, the next tab turns on as the page is let go, and it goes home with a page that springs back",async(page,env)=>{
  const cdp=await env.ctx.newCDPSession(page);
  const T=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y}]});
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.anim=true;(await import("/js/ui/render.js")).render();});
  await tapTab(page,"train");await pause(page,900);
  const hlx=()=>page.evaluate(()=>{const h=document.querySelector("nav .dock-hl"),r=h.getBoundingClientRect();return r.left+r.width/2;});
  const btn=t=>page.evaluate(t=>{const r=document.querySelector('nav [data-tab="'+t+'"]').getBoundingClientRect();return r.left+r.width/2;},t);
  const x0=await hlx(),xf=await btn("food");
  /* Half a screen's drag: the highlight is on its way, about half of it. On Training y 650 is
     the week since WP-2 (its own swipe): the drag starts on the Today card's text instead. */
  const ty=await page.evaluate(()=>{const r=document.querySelector('#app [data-k="today"] .thero2-m').getBoundingClientRect();return Math.round(r.top+r.height/2);});
  await T("touchStart",330,ty);for(let i=1;i<=10;i++){await T("touchMove",330-i*19,ty);await page.waitForTimeout(16);}
  const mid=await hlx(),share=(mid-x0)/(xf-x0);
  if(!(share>0.3&&share<0.75))throw new Error("the highlight is not following the finger: "+share.toFixed(2));
  /* The ground's picture blends with it: Food's coming in over Training's. */
  const bgm=await page.evaluate(()=>[...document.querySelectorAll("#bgart .photo")].map(p=>p.dataset.p+":"+(+getComputedStyle(p).opacity).toFixed(2)));
  if(bgm.length!==2||!/^home:/.test(bgm[0])||!/^food:0\.[1-9]/.test(bgm[1]))throw new Error("the pictures do not blend under the finger: "+bgm);
  /* Let go: Food is on at once, before the page has landed. */
  await T("touchEnd",0,0);await page.waitForTimeout(60);
  eq(await page.evaluate(async()=>[(await import("/js/ui/view.js")).V.tab,document.querySelector('nav [data-tab="food"]').classList.contains("on")]),["train",true],"Food lit while the page is still sliding");
  await page.waitForTimeout(800);
  eq(await page.evaluate(()=>[...document.querySelectorAll("#bgart .photo")].map(p=>p.dataset.p)),["food"],"Food's picture alone once landed");
  const land=await hlx(),fb=await btn("food");
  if(Math.abs(land-fb)>2)throw new Error("not on Food when the page landed: "+land+" vs "+fb);
  /* A short drag let go springs back, and the highlight with it. */
  const h0=await hlx();
  await T("touchStart",330,650);for(let i=1;i<=4;i++){await T("touchMove",330-i*12,650);await page.waitForTimeout(16);}
  if(Math.abs((await hlx())-h0)<1)throw new Error("no move on a short drag");
  await T("touchEnd",0,0);await page.waitForTimeout(600);
  eq(await ev(page,"V.tab"),"food","still on Food");
  if(Math.abs((await hlx())-(await btn("food")))>2)throw new Error("the highlight did not go home");
  eq(await page.evaluate(()=>[...document.querySelectorAll("#bgart .photo")].map(p=>p.dataset.p+":"+(p.style.opacity||"css"))),["food:css"],"and the picture back as it was");
  /* Landing on Progress keeps the page where it was (it scrolled down by its own pane's height). */
  await tapTab(page,"coach");await pause(page,900);
  await T("touchStart",330,650);for(let i=1;i<=12;i++){await T("touchMove",330-i*22,650);await page.waitForTimeout(16);}
  await T("touchEnd",0,0);await page.waitForTimeout(1200);
  eq(await ev(page,"[V.tab,Math.round(scrollY)]"),["progress",0],"Progress lands at its top, no jump");
});
await test("A page keeps its drawings under a swipe (owner, 25 Dec: the water stood outside its glass): nothing on a tab's page is held in place by an id of its own, which the copy under the finger does not have",async page=>{
  for(const tab of ["train","food","coach","progress"]){
    await tapTab(page,tab);await pause(page,500);
    eq(await page.evaluate(()=>[...document.querySelectorAll("#app *")].flatMap(e=>["clip-path","mask","fill","stroke","filter","href"].map(a=>/#([\w-]+)/.exec(e.getAttribute(a)||"")).filter(m=>m&&e.tagName!=="A").map(m=>m[1])).filter(id=>document.querySelector("#app [id='"+id+"']"))),[],tab);}
  await tapTab(page,"food");await pause(page,400);
  eq(await page.$$eval("#app .fwg [id]",a=>a.length),0,"the glass has no ids");
});
await test("Food on an iPhone's Home Screen: one screen with its safe areas, the button clear of the dock and nothing behind it",async(page,env)=>{
  const cdp=await env.ctx.newCDPSession(page);await page.setViewportSize({width:393,height:852});
  await cdp.send("Emulation.setSafeAreaInsetsOverride",{insets:{top:59,topMax:59,bottom:34,bottomMax:34}});
  /* In the evening: the note is what is behind for the hour, and just after midnight nothing is. */
  await page.evaluate(()=>{document.documentElement.classList.add("standalone");Date.prototype.getHours=function(){return 19;};});
  await tapTab(page,"food");await pause(page,500);
  const r=await page.evaluate(()=>{const b=q=>document.querySelector(q).getBoundingClientRect(),n=document.querySelector(".fs-home").nextElementSibling;
    return {plate:Math.round(b(".fs-plate").height),gap:Math.round(b("#nav .dock-b").top-b(".fs-go").bottom),under:n?Math.round(n.getBoundingClientRect().top-b(".fs-go").bottom):null,seen:n&&getComputedStyle(n).opacity};});
  if(r.plate<160||r.gap<24||!(r.under<=32)||r.seen!=="0")throw new Error(JSON.stringify(r));
  /* Scrolled, the note is there, close under the button (owner, 25 Dec: an awkward gap). */
  await page.evaluate(()=>window.scrollTo(0,200));await pause(page,700);
  eq(await page.$eval(".fs-home+*",e=>getComputedStyle(e).opacity),"1","shown once scrolled");
  /* The meal plan too: four meals, and its button above the dock. */
  await page.evaluate(async()=>{const st=await import("/js/state.js"),M=await import("/js/engine/meals.js");
    M.ownSlots().forEach(x=>{x.plan=[{n:"Eggs",kcal:300,p:24,c:2,f:20,grams:150,label:"3 eggs"}];});st.saveDB();window.scrollTo(0,0);});
  await page.tap(".fs-planb");await pause(page,600);
  const g=await page.evaluate(()=>[document.querySelectorAll(".fs-pl .drow").length,Math.round(document.querySelector("#nav .dock-b").getBoundingClientRect().top-document.querySelector(".fs-pl .fs-go").getBoundingClientRect().bottom)]);
  if(g[0]!==4||g[1]<8)throw new Error("the plan's button is behind the dock: "+g);
});
await test("Drawings (owner, 10 Nov: they flashed then started, or stopped half way and restarted): a page's drawing draws in once, carried on through renders, and by a swipe as by a tap",async(page,env)=>{
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.anim=true;(await import("/js/ui/render.js")).render();});
  await tapTab(page,"progress");await pause(page,600);
  /* Sampled every frame from the tap: never visible before it starts, never going back. */
  const watch=async(sel,ms,poke)=>page.evaluate(async([sel,ms,poke])=>{const out=[];const t0=performance.now();
    if(poke)setTimeout(async()=>{(await import("/js/ui/render.js")).render();},350);
    await new Promise(r=>{(function f(){const p=document.querySelector(sel);out.push(p?parseFloat(getComputedStyle(p).strokeDashoffset):-1);if(performance.now()-t0<ms)requestAnimationFrame(f);else r();})();});return out;},[sel,ms,poke]);
  await page.evaluate(()=>document.querySelector('nav [data-tab="train"]').click());
  const s=await watch("#app .top-sky path.a",1900,true);
  const seen=s.filter(v=>v>=0);
  if(seen.length<10)throw new Error("no drawing on Training: "+s.slice(0,5));
  let back=0;for(let i=1;i<seen.length;i++)if(seen[i]>seen[i-1]+0.02)back++;
  if(seen[0]<0.9)throw new Error("the drawing showed before it started drawing: "+seen[0]);
  eq([back,seen[seen.length-1]<0.05],[0,true],"Training's sky draws once, through a render in the middle, and finishes");
  /* By a swipe, the copy that came in showed it drawn: the real page does not draw it again. */
  const cdp=await env.ctx.newCDPSession(page);
  const T=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y}]});
  await tapTab(page,"food");await pause(page,2000);
  const ty=await page.evaluate(()=>{const r=document.querySelector('#app .fs-mac').getBoundingClientRect();return Math.round(r.top+r.height/2);});
  await T("touchStart",60,ty);for(let i=1;i<=12;i++){await T("touchMove",60+i*22,ty);await page.waitForTimeout(16);}
  /* The page coming in (owner, 25 Nov): finished, as the real page will land, except the
     drawing, which is drawing in (and the page carries it on). */
  const held=await page.evaluate(()=>{const w=document.querySelector(".stillcopy.peek"),a=w&&w.querySelector(".top-sky");return !!a&&a.classList.contains("go");});
  eq(held,true,"the copy: its drawing drawing in");
  await T("touchEnd",0,0);
  const s2=await watch("#app .top-sky path.a",2000,false);
  const v2=s2.filter(v=>v>=0);
  let back2=0;for(let i=1;i<v2.length;i++)if(v2[i]>v2[i-1]+0.02)back2++;
  /* begun on the copy as the finger brought it, carried on by the page: part-way when it
     lands, never going back to the start, and finished */
  eq([v2.length>10,v2[0]<=1,back2,v2[v2.length-1]<0.05],[true,true,0,true],"Training by a swipe: the sky draws in once, from the copy through to the page, never going back");
});
await test("Keyboard over a sheet (owner, 10 Nov: the search sheet bounced as the keyboard came and went, and the page showed between the sheet and the keys): Add Food keeps its place and size, its list makes room at its end; other sheets carry their ground down under the keys",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("addfood",{meal:"Breakfast"});});await pause(page,900);
  const box=()=>page.evaluate(()=>{const b=document.querySelector("#sheet .sheetbox"),l=b.querySelector(".srch-body"),r=b.getBoundingClientRect();
    return [Math.round(r.top),Math.round(r.height),l?Math.round(parseFloat(getComputedStyle(l).paddingBottom)):null];});
  const before=await box();
  /* The keyboard up, as view.js sets it: the visible part 500 px, 344 px covered. */
  await page.evaluate(()=>{const r=document.documentElement.style;r.setProperty("--vvh","500px");r.setProperty("--kbh","344px");});await pause(page,600);
  const up=await box();
  eq([up[0],up[1]],[before[0],before[1]],"the sheet stays where it is, its size too");
  if(!(up[2]>=before[2]+340))throw new Error("the list did not make room for the keys: "+before[2]+" → "+up[2]);
  await page.evaluate(()=>{const r=document.documentElement.style;r.setProperty("--vvh",innerHeight+"px");r.setProperty("--kbh","0px");});await pause(page,400);
  eq(await box(),before,"and as it was once the keyboard has gone");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,500);
  /* A sheet that rises with the keyboard has its ground under it, so a short guess shows no page. */
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("weigh");});await pause(page,700);
  eq(await page.evaluate(()=>/60vh|px/.test(getComputedStyle(document.querySelector("#sheet .sheetbox")).boxShadow)&&getComputedStyle(document.querySelector("#sheet .sheetbox")).boxShadow!=="none"),true,"its ground runs down under it");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});
});
await test("One way a page moves (owner, 10 Nov: the motion and the background differed by route): the Home Screen back swipe blends the picture with the finger and the page before waits at its entrance, then plays it on landing; every route shares one curve",async(page,env)=>{
  await page.evaluate(async()=>{sessionStorage.setItem("bunyan:ownback","1");const st=await import("/js/state.js");st.S.prefs.anim=true;st.saveDB();});
  await page.reload();await pause(page,1500);
  const cdp=await env.ctx.newCDPSession(page);
  const T=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y}]});
  await tapTab(page,"train");await pause(page,1800);
  await page.evaluate(()=>{const b=document.createElement("button");b.setAttribute("data-tplan","program");document.querySelector("#app").appendChild(b);b.click();});await pause(page,1200);
  eq(await page.evaluate(()=>[...document.querySelectorAll("#bgart .photo")].map(p=>p.dataset.p)),["training"],"on the plan page's picture");
  await T("touchStart",6,400);for(let i=1;i<=8;i++){await T("touchMove",6+i*20,402);await page.waitForTimeout(16);}
  const mid=await page.evaluate(()=>{const ph=[...document.querySelectorAll("#bgart .photo")].map(p=>p.dataset.p+":"+(+getComputedStyle(p).opacity).toFixed(2));
    const a=document.querySelector("#app .art.draw path.a");return [ph,a?parseFloat(getComputedStyle(a).strokeDashoffset):null];});
  if(mid[0].length!==2||!/^home:0\.[1-9]/.test(mid[0][1]))throw new Error("the picture does not come in with the finger: "+mid[0]);
  if(mid[1]!==null&&mid[1]<0.9)throw new Error("the page before's drawing is not waiting at its start: "+mid[1]);
  for(let i=9;i<=16;i++){await T("touchMove",6+i*20,402);await page.waitForTimeout(16);}
  await T("touchEnd",0,0);await page.waitForTimeout(1500);
  const after=await page.evaluate(async()=>{const a=document.querySelector("#app .art.draw path.a");
    return [(await import("/js/ui/view.js")).V.train,[...document.querySelectorAll("#bgart .photo")].map(p=>p.dataset.p),a?parseFloat(getComputedStyle(a).strokeDashoffset)<0.05:true];});
  eq(after,["days",["home"],true],"landed on Training: its picture alone, its drawing drawn in");
  /* One curve for every route (js/ui/transit.js). */
  eq(await page.evaluate(async()=>{const T=await import("/js/ui/transit.js");return [T.PAGE.ease,T.gestureMs(0,400),T.gestureMs(390,400)];}),["cubic-bezier(0.22, 1, 0.36, 1)",300,180],"one curve (300 ms since 18 Dec); the whole time from a tap, what is left from a finger");
  await page.evaluate(()=>sessionStorage.removeItem("bunyan:ownback"));
});
await test("Assessment look (3.35): height and weight on a ruler that writes the field and follows typing, kg or lb beside it; the body figure lights the picks and a muscle on it is a tap; Next held at the bottom; in Arabic the figure keeps front on the left",async page=>{
  const go=async(step)=>{await page.evaluate(async st=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");
    V.asd.step=A.STEPS.indexOf(st);(await import("/js/ui/render.js")).render();},step);await pause(page,300);};
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");
    V.asd=A.draftFrom();Object.assign(V.asd,{age:30,height:180,weight:82,days:3,wd:[],goal:"gain",gear:"gym",focus:[]});V.assess=true;});
  /* 3.45: age, height and weight each their own screen. */
  const rul=async()=>page.$$eval('#app .asrul',a=>a.map(r=>[r.dataset.rul,r.dataset.at]));
  await go("sex");const r1=await rul();await go("weight");const r3=await rul();
  eq([...r1,...r3],[["as_age","30"],["as_weight","82"]],"each ruler starts at its field's value, one a screen (height has its wall, 3.48)");
  /* Slid by ten ticks: the weight's field and the draft follow, in half kilograms. */
  await page.$eval('.asrul[data-rul="as_weight"]',r=>{r.scrollLeft+=10*8;});await pause(page,200);
  eq(await page.evaluate(()=>document.getElementById("as_weight").value),"87","the field shows the ruler's value");
  eq(await ev(page,"V.asd.weight"),87,"and the draft has it, in kilograms");
  await go("height");
  await page.fill('#as_height','172');await pause(page,150);
  eq(await page.$eval('.ashw',w=>Math.round(parseFloat(w.style.getPropertyValue("--hpx"))/w.querySelector(".ashw-wall").clientHeight*230)),172,"typing moves the head line");
  await go("weight");
  await page.tap('#app [data-setunit="lb"]');await pause(page,300);
  eq(await page.evaluate(()=>[document.getElementById("as_weight").value,document.querySelector('.asrul[data-rul="as_weight"]').dataset.min]),["191.8","66"],"pounds: the field and its ruler in pounds");
  eq(await ev(page,"[V.asd.weight,S.prefs.unit]"),[87,"lb"],"the draft stays in kilograms");
  await page.tap('#app [data-setunit="kg"]');await pause(page,300);
  /* Next at the bottom of the screen, over the page. */
  const nav=await page.$eval('#app .as-nav',e=>[getComputedStyle(e).position,Math.round(e.getBoundingClientRect().bottom)<=innerHeight]);
  eq(nav,["sticky",true],"Next is held in reach");
  await go("focus");
  /* No pick is Full body (owner, 20 Dec): the whole figure lit, Full body on. */
  eq(await page.evaluate(()=>[document.querySelectorAll('#app .asfig path.p').length===document.querySelectorAll('#app .asfig path[data-asm]').length,document.querySelector('#app [data-asnone="focus"]').getAttribute("aria-pressed")]),[true,"true"],"Full body before a pick: the whole figure lit");
  /* The chips and the whole figure fit on one screen. */
  eq(await page.evaluate(()=>{const f=document.querySelector('#app .asfig').getBoundingClientRect(),c=document.querySelector('#app .asfchips').getBoundingClientRect();return [c.top>=0,f.bottom<=innerHeight];}),[true,true],"chips and figure in view together");
  await page.$eval('#app .asfig .bm-f path[data-asm="focus|Chest"]',e=>e.dispatchEvent(new MouseEvent("click",{bubbles:true})));await pause(page,250);
  await page.$eval('#app .asfig .bm-b path[data-asm="focus|Glutes"]',e=>e.dispatchEvent(new MouseEvent("click",{bubbles:true})));await pause(page,250);
  eq(await ev(page,"V.asd.focus"),["Chest","Glutes"],"a muscle on the figure is a pick");
  eq(await page.$$eval('#app .asfig path.p',a=>[...new Set(a.map(p=>p.dataset.asm))].sort()),["focus|Chest","focus|Glutes"],"the picks lit on the figure");
  eq(await page.$eval('.asreg [data-asm="focus|Chest"]',e=>e.classList.contains("on")||!!e.closest(".asfm.on")||e.closest("details").querySelector(".asfm.on")!==null),true,"and on its row");
  await page.$eval('#app .asfig .bm-f path[data-asm="focus|Chest"]',e=>e.dispatchEvent(new MouseEvent("click",{bubbles:true})));await pause(page,250);
  eq(await ev(page,"V.asd.focus"),["Glutes"],"tapped again: taken off");
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.lang="ar";(await import("/js/ui/render.js")).render();});await pause(page,500);
  eq(await page.$eval('#app .asfbody-k',k=>{const s=[...k.children];return s[0].getBoundingClientRect().left<s[1].getBoundingClientRect().left&&s[0].textContent==="الأمام";}),true,"Arabic: front stays under the front view, on the left");
});
await test("The app's own number keypad (owner, 10 Nov: sheets with a field bounce as the keyboard comes and goes)",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("weigh");});await pause(page,400);
  await page.tap('#in_bw');await pause(page,600);
  eq(await page.evaluate(()=>{const p=document.querySelector(".kpad");return !!(p&&p.classList.contains("on"));}),true,"a touch on a number field brings the app's keypad");
  eq(await page.$eval('#in_bw',e=>[e.getAttribute("inputmode"),e.type,document.activeElement===e||e.classList.contains("kpf")]),["none","text",true],"the phone's keyboard is not asked for; the field is the one typed into (3.48: on a touch, without the browser's focus)");
  const room=await page.evaluate(()=>{const r=document.documentElement,p=document.querySelector(".kpad");return [parseInt(getComputedStyle(r).getPropertyValue("--kbh")),p.offsetHeight,r.classList.contains("kpad-on")];});
  eq(room[0]>0&&room[0]===room[1]&&room[2],true,"the sheet makes room the keypad's height: "+room);
  await page.evaluate(()=>{window.__in=0;document.getElementById("in_bw").addEventListener("input",()=>window.__in++);});
  const key=async k=>{await page.tap('.kpad [data-kp="'+k+'"]');await pause(page,60);};
  await page.$eval('#in_bw',e=>{e.value="";});
  for(const k of ["7","9",".","6","."])await key(k);
  eq(await page.$eval('#in_bw',e=>e.value),"79.6","digits and one point are typed");
  eq(await ev(page,"window.__in"),4,"each key sends the field's input event");
  await key("bs");eq(await page.$eval('#in_bw',e=>e.value),"79.","delete takes the last character");
  await key("6");await key("done");await pause(page,700);
  eq(await page.evaluate(()=>[document.querySelector(".kpad").classList.contains("on"),document.documentElement.classList.contains("kpad-on"),getComputedStyle(document.documentElement).getPropertyValue("--kbh").trim()]),[false,false,"0px"],"Done puts the keypad away and gives the room back");
  await page.tap('#in_bw');await pause(page,600);await key("8");await key("0");
  eq(await page.$eval('#in_bw',e=>e.value),"80","opened again, the first key types over what it held, not after it");
  await key("done");await pause(page,600);
  await page.tap('[data-saveweight]');await pause(page,300);
  eq(await ev(page,"S.body[S.body.length-1].weight"),80,"what the keypad typed is saved");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("inbody");});await pause(page,500);
  await page.tap('#ib_weight');await pause(page,600);
  eq(await page.$eval('.kp-next',e=>e.hidden),false,"a sheet of several number fields offers Next");
  await page.tap('.kpad [data-kp="next"]');await pause(page,1200);
  eq(await page.evaluate(()=>{const a=document.querySelector("input.kpf")||document.activeElement,r=a.getBoundingClientRect(),f=document.querySelector("#sheet .sfoot").getBoundingClientRect();return [a.id,r.bottom<=f.top,document.querySelector(".kpad").classList.contains("on")];}),["ib_pbf",true,true],"Next goes to the following field, in sight above the sheet's Save, the keypad staying");
});
/* Contrast (owner, 10 Nov: "text … flying in air … can't be seen due to the contrast").
   Every line of text on the main pages, in the looks given, against what is really
   behind it: the page is photographed with its text made transparent (halos kept, as
   they are part of what the eye reads against), and each text box's background pixels
   are compared with its colour. The worst tenth of its pixels must meet WCAG AA: 4.5:1,
   or 3:1 for large type. Text under the dock's fade and outside a clipping scroller is
   not judged: it is not meant to be read there. Returns what fails. */
async function contrastAudit(page,looks,lang){
  const out=[];
  const audit=async(label)=>{
    await pause(page,900);
    const H=await page.evaluate(()=>Math.max(document.documentElement.scrollHeight,innerHeight));
    for(let y=0;y<H;y+=440){
      await page.evaluate(y=>window.scrollTo(0,y),y);await pause(page,700);
      await page.evaluate(()=>document.getAnimations().forEach(a=>{try{const t=a.effect&&a.effect.getComputedTiming();if(t&&t.iterations!==Infinity)a.finish();}catch(e){}}));await pause(page,60);
      const els=await page.evaluate(()=>{const r=[];let i=0;
        const ok=e=>{const cs=getComputedStyle(e);return cs.visibility!=="hidden"&&cs.display!=="none"&&+cs.opacity>0.05;};
        document.querySelectorAll("body *:not(script):not(style):not(svg *)").forEach(e=>{
          if(e.closest("#bgart,.dock,nav,.kpad,[aria-hidden=true],.vh"))return;
          /* Inside a closed fold the text is not drawn (3.46 Why?): nothing to read. */
          if(e.closest("details:not([open])")&&!e.closest("summary"))return;
          const t=[...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).map(n=>n.textContent.trim()).join(" ");if(!t)return;
          let a=e,vis=true;while(a&&a!==document.body){if(!ok(a)){vis=false;break;}a=a.parentElement;}if(!vis)return;
          const rg=document.createRange();const n=[...e.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());rg.selectNodeContents(n);let b=rg.getBoundingClientRect();
          /* What is seen of it: inside every ancestor that clips (a scroller of chips),
             above the dock and its fade, inside the screen. */
          let L=b.left,T=b.top,R=b.right,B=b.bottom;
          for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){const s=getComputedStyle(a);
            if(/(hidden|auto|scroll|clip)/.test(s.overflowX+s.overflowY)){const r=a.getBoundingClientRect();L=Math.max(L,r.left);T=Math.max(T,r.top);R=Math.min(R,r.right);B=Math.min(B,r.bottom);}}
          /* Below Progress's views where they are held at the top (3.37): what is under them is not seen. */
          const ph=document.querySelector("#app .pghead.stuck");/* +1: the hairline under them is no text's ground (26 Dec: that day's calendar row was cut there). */if(ph&&!ph.contains(e))T=Math.max(T,ph.getBoundingClientRect().bottom+1);
          L=Math.max(L,0);R=Math.min(R,innerWidth);T=Math.max(T,0);B=Math.min(B,innerHeight-240);
          if(R-L<Math.min(12,b.width*0.6)||B-T<b.height*0.6||R-L<b.width*0.5)return;
          /* Behind something held over the page (3.37: Progress's views stay at the top as it
             scrolls): not seen, so not read. */
          const hit=document.elementFromPoint((L+R)/2,(T+B)/2);if(hit&&hit!==e&&!e.contains(hit)&&!hit.contains(e)&&hit.closest(".pghead"))return;
          b={left:L,top:T,width:R-L,height:B-T};
          const cs=getComputedStyle(e);e.setAttribute("data-cx",++i);
          r.push({i,t:t.slice(0,40),c:cs.color,fs:parseFloat(cs.fontSize),fw:+cs.fontWeight,op:+cs.opacity,x:b.left,y:b.top,w:b.width,h:b.height,cls:(e.className&&e.className.baseVal===undefined?e.className:"")+"<"+(e.parentElement.className||"")});});
        return r;});
      await page.addStyleTag({content:"*{color:transparent!important;-webkit-text-stroke:0!important;caret-color:transparent!important} input::placeholder,textarea::placeholder{color:transparent!important}"});
      await pause(page,80);
      const png=(await page.screenshot()).toString("base64");
      await page.evaluate(()=>{const s=[...document.querySelectorAll("style")].pop();s.remove();});
      const res=await page.evaluate(async([png,els])=>{
        const img=new Image();img.src="data:image/png;base64,"+png;await img.decode();
        const cv=document.createElement("canvas");cv.width=img.width;cv.height=img.height;const x=cv.getContext("2d");x.drawImage(img,0,0);
        const sc=img.width/innerWidth;
        const lin=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};
        const L=(r,g,b)=>0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b);
        const bad=[];
        for(const e of els){
          const m=e.c.match(/[\d.]+/g).map(Number);if(/^color\(srgb/.test(e.c)){m[0]*=255;m[1]*=255;m[2]*=255;}const al=(m[3]==null?1:m[3])*e.op;
          const d=x.getImageData(Math.max(0,e.x*sc),Math.max(0,e.y*sc),Math.max(1,e.w*sc),Math.max(1,e.h*sc)).data;
          const cr=[];
          for(let k=0;k<d.length;k+=16){const br=d[k],bg=d[k+1],bb=d[k+2];
            const tr=m[0]*al+br*(1-al),tg=m[1]*al+bg*(1-al),tb=m[2]*al+bb*(1-al);
            const l1=L(tr,tg,tb),l2=L(br,bg,bb);cr.push((Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05));}
          cr.sort((a,b)=>a-b);const worst=cr[Math.floor(cr.length*0.1)]||0;
          const large=e.fs>=24||(e.fs>=18.6&&e.fw>=700);const need=large?3:4.5;
          if(worst<need)bad.push(Math.round(worst*100)/100+" <"+need+" "+JSON.stringify(e.t)+" ."+e.cls.replace(/\s+/g,".").slice(0,60)+" fs"+e.fs);}
        return bad;},[png,els]);
      res.forEach(b=>out.push(label+" y"+y+": "+b));
    }
    await page.evaluate(()=>window.scrollTo(0,0));
  };
  for(const theme of looks){
    await page.evaluate(async([t,lang])=>{const st=await import("/js/state.js");const [pal,mode]=t.split("/");st.S.theme=mode;st.S.prefs.palette=pal;st.S.prefs.lang=lang;st.saveDB();},[theme,lang]);
    await page.reload();await pause(page,1200);
    /* The sky lights the pictures by the clock (js/ui/sky.js): each look is judged at
       its hardest hour, light ones at midnight (the darkest picture under dark type),
       dark ones at noon (the brightest under light type). */
    await page.evaluate(async m=>{(await import("/js/ui/sky.js")).setSkyClock(m==="light"?Date.UTC(2026,5,21,0):Date.UTC(2026,5,21,12));},theme.split("/")[1]);await pause(page,300);
    for(const tab of ["train","food","coach","progress","profile"]){await tapTab(page,tab);await audit(theme+"/"+tab);}
    /* and the plan pages: the program, the programs, the meal plan */
    for(const [sec,sub] of [["train","program"],["train","programs"],["food","plan"]]){await coach(page,sec,sub);await audit(theme+"/"+sec+"-"+sub);}
  }
  return out;}
await test("Contrast: no text under WCAG AA on the main pages — Blue, dark and light",async page=>{
  const bad=await contrastAudit(page,["blue/dark","blue/light"],"en");if(bad.length)throw new Error(bad.length+" under AA:\n"+bad.join("\n"));});
await test("Contrast: no text under WCAG AA on the main pages — Red, dark and light, in Arabic",async page=>{
  const bad=await contrastAudit(page,["red/dark","red/light"],"ar");if(bad.length)throw new Error(bad.length+" under AA:\n"+bad.join("\n"));});
await test("Contrast: no text under WCAG AA on the main pages — Sage, dark and light",async page=>{
  const bad=await contrastAudit(page,["mono/dark","mono/light"],"en");if(bad.length)throw new Error(bad.length+" under AA:\n"+bad.join("\n"));});
/* WP-0 (docs/NEXT-PHASE.md): a toast is never drawn over the button the next tap is
   for, and a rep record is only said when it is one. */
const toastClear=(page,sel)=>page.evaluate(sel=>{const t=document.querySelector(".toast");if(!t)return "no toast";
  const a=t.getBoundingClientRect();const hit=[...document.querySelectorAll(sel)].filter(e=>{const b=e.getBoundingClientRect();
    return b.width>0&&b.height>0&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;});
  return hit.length?"covers "+hit.map(e=>e.className||e.tagName).join(", "):"clear";},sel);
/* On a phone shorter than the test's 844 the Log set dock sticks to the bottom of the
   screen, where the toast used to be said over it. */
for(const [lang,h] of [["en",844],["en",667],["ar",667]])await test("Toast: a record said after logging a set does not cover Log set ("+lang+", 390 × "+h+")",async page=>{
  await startWorkout(page);
  const name=await ev(page,"S.active.entries[0].name");
  await page.evaluate(async n=>{const st=await import("/js/state.js");
    st.S.sessions=[{id:"wp0",date:"2026-01-05",dayId:"x",entries:[{name:n,sets:[{w:40,r:5}]}]}];st.saveDB();},name);
  await page.setViewportSize({width:390,height:h});await page.evaluate(()=>window.scrollTo(0,0));await pause(page,300);
  await page.fill('#in_w','40');await page.fill('#in_r','10');await page.tap('[data-logset]');await pause(page,300);
  if(!(await page.$(".toast.rec")))throw new Error("no record toast for 40 × 10 after 40 × 5");
  eq(await toastClear(page,".sess .log"),"clear","the toast and Log set");
  eq(await toastClear(page,".sess .log,.sess .wkdock,.sess .fw-set,.sess .fw-add,.sfoot,.kpad.on"),"clear","the toast and the controls at the bottom");
  /* At 844 the dock sits in the page above the toast's place, so the toast stays where
     it was; shorter, the dock sticks to the bottom and the toast goes to the top. */
  if(h<844)eq(await page.evaluate(()=>document.querySelector(".toast").classList.contains("top")),true,"said at the top");
  if(lang==="ar")eq(await page.evaluate(()=>document.documentElement.dir),"rtl","in RTL");
},{prefs:Object.assign({autorest:false},lang==="ar"?{lang:"ar"}:{})});
await test("Discard (owner, 20 Dec): not on the workout's ⋯ sheet; Finish asks it, a red line under Finish now, asked once more in red, and the workout is gone",async page=>{
  await startWorkout(page);
  await page.tap('[data-sessmore]');await pause(page,500);
  eq(await page.$$eval('#sheet [data-sessdiscard]',a=>a.length),0,"not on the ⋯ sheet");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,400);
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,700);
  await menu(page,'[data-sessfinish]');await pause(page,500);
  eq(await page.$eval('#sheet .cf-alt',e=>[e.textContent,e.classList.contains("bad")]),["Discard workout",true],"Finish's question has Discard, in red");
  await page.tap('#sheet .cf-alt');await pause(page,600);
  eq(await page.$eval('#sheet h2',e=>e.textContent),"Discard this workout?","asked once more");
  await page.tap('#sheet [data-confirmok]');await pause(page,600);
  eq(await ev(page,"[!!S.active,V.tab,V.sheet]"),[false,"train",null],"thrown away, back on Training");
},{prefs:{autorest:false}});
await test("Toast: with the discard-workout question open, a toast covers none of its buttons",async page=>{
  await startWorkout(page);
  /* Finish with nothing logged is the discard question (20 Dec: Discard is Finish's). */
  await menu(page,'[data-sessfinish]');await pause(page,500);
  if(!(await page.$("#sheet .btn")))throw new Error("the discard question has no buttons");
  await page.evaluate(async()=>{(await import("/js/ui/view.js")).toast("Saved",()=>{});});await pause(page,300);
  eq(await toastClear(page,"#sheet .btn"),"clear","the toast and the sheet's buttons");
  eq(await page.evaluate(()=>!!document.querySelector(".toast.top .toast-undo")),true,"at the top, Undo kept");
},{prefs:{autorest:false}});
await test("Records only when earned: 55 × 12 after a stronger 60 × 8 is not a rep record; 55 × 13 after 55 × 12 is",async page=>{
  const r=await F(page,`(S.sessions=[mk("2099-01-01","Barbell Bench Press",[{w:60,r:8,rpe:8}])],
    [F.recordOf("Barbell Bench Press",{w:55,r:12},[]),F.recordOf("Barbell Bench Press",{w:55,r:13},[{w:55,r:12}]).k,
     (S.sessions=[mk("2099-01-01","Barbell Bench Press",[{w:60,r:8}])],F.recordOf("Barbell Bench Press",{w:55,r:12},[]).k),
     F.recordOf("Barbell Bench Press",{w:55,r:9},[]),
     (S.sessions=[mk("2099-01-02","Barbell Bench Press",[{w:55,r:12}]),mk("2099-01-01","Barbell Bench Press",[{w:60,r:8,rpe:8}])],
      F.recordOf("Barbell Bench Press",{w:55,r:13},[]).k)])`);
  /* 60 × 8 at RPE 8 is an estimated 80 kg, 55 × 12 77: lighter and weaker, the first time at
     55, so nothing. Without the RPE 60 × 8 is 76, and 77 is a better estimated max — said as
     that, never as a rep record. */
  eq(r,[null,"r","e",null,"r"]);
});
/* ---- the coach's red flags (js/coach/safety.js, docs/COACH-AGENT.md 2.2) ---- */
/* What the newest answer says and offers: its text, its buttons' attributes, whether
   anything else is suggested under it, and its direction. */
const safeLast=page=>page.evaluate(()=>{const x=[...document.querySelectorAll("#cpanel .chat-x")].pop();
  x.querySelectorAll(".chat-more").forEach(d=>d.open=true);
  return {a:x.querySelector(".chat-a").innerText,dir:x.getAttribute("dir"),lang:x.getAttribute("lang"),
    acts:[...x.querySelectorAll(".chat-acts button")].map(b=>Object.keys(b.dataset).join(",")),
    next:!!document.querySelector("#cpanel .chat-next"),alt:!!x.querySelector(".chat-alt")};});
await test("Coach safety: chest pain, in English and Arabic, is told to stop and get emergency help, and offered nothing else",async page=>{
  await openChat(page);
  await page.fill('#chatq',"I feel chest pain");await page.press('#chatq','Enter');await pause(page,400);
  let r=await safeLast(page);
  if(!/Stop training now/.test(r.a)||!/emergency/.test(r.a))throw new Error("en: "+r.a);
  if(/recovery log/i.test(r.a))throw new Error("en offers the recovery log: "+r.a);
  eq([r.acts,r.next,r.alt,await ev(page,"[S.chat[S.chat.length-1].id,S.chat[S.chat.length-1].safety]")],[[],false,false,["safety","stop"]],"no button, nothing suggested");
  await page.fill('#chatq',"حاسس بألم في صدري");await page.press('#chatq','Enter');await pause(page,400);
  r=await safeLast(page);
  if(!/توقف عن التدريب الآن/.test(r.a)||!/طوارئ/.test(r.a))throw new Error("ar: "+r.a);
  if(/سجل الاستشفاء/.test(r.a))throw new Error("ar offers the recovery log: "+r.a);
  eq([r.dir,r.lang,r.acts,r.next],["rtl","ar",[],false],"Arabic, right to left, nothing else");
  /* With a workout open, the way to end it, and that only. */
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.active={dayName:"Seed",entries:[],start:Date.now()};});
  await page.fill('#chatq',"chest pain");await page.press('#chatq','Enter');await pause(page,400);
  r=await safeLast(page);
  eq(r.acts,["finish"],"a workout open: End my workout");
});
await test("Coach safety: dizzy is told to stop the session, sit and sip water, with the recovery log; sore from benching is not a red flag",async page=>{
  await openChat(page);
  await page.fill('#chatq',"I feel dizzy");await page.press('#chatq','Enter');await pause(page,400);
  let r=await safeLast(page);
  if(!/Stop this session/.test(r.a)||!/sip some water/.test(r.a)||!/see a doctor/.test(r.a))throw new Error("dizzy: "+r.a);
  eq([r.acts,r.next],[["sheet"],false],"the recovery log, nothing suggested");
  await page.fill('#chatq',"انا دايخ");await page.press('#chatq','Enter');await pause(page,400);
  r=await safeLast(page);
  if(!/أوقف هذه الحصة/.test(r.a))throw new Error("ar dizzy: "+r.a);
  eq([r.dir,r.acts],["rtl",["sheet"]],"Arabic, right to left");
  await page.fill('#chatq',"my chest is sore from benching");await page.press('#chatq','Enter');await pause(page,400);
  r=await safeLast(page);
  if(/Stop training now|Stop this session|emergency/.test(r.a))throw new Error("soreness read as a red flag: "+r.a);
  eq(await ev(page,"S.chat[S.chat.length-1].safety||null"),null,"no safety class");
});
/* ---- the head, part 2: every page draws what js/engine/head.js keeps (WP-1 b) ---- */
/* The seeded profile with its log dated back from 5 November 2026, the day the page's
   clock is moved to, so what the head sees does not depend on the day the suite runs. */
function seedNov5(){const db=seed(),k=Math.round((Date.parse(iso(0))-Date.UTC(2026,10,5))/864e5);
  db.sessions.forEach(s=>{s.date=iso(Math.round((Date.parse(iso(0))-Date.parse(s.date))/864e5)+k);});
  db.body.forEach(b=>{b.date=iso(Math.round((Date.parse(iso(0))-Date.parse(b.date))/864e5)+k);});return db;}
const headOf=page=>page.evaluate(async()=>{const H=await import("/js/engine/head.js"),h=H.headNow();
  return {lead:h.lead&&h.lead.id,count:h.count,noticed:h.queue.filter(s=>s.source==="plancheck"||s.source==="coach").length,coach:H.headOn("coach").map(s=>s.id),train:H.headOn("train").map(s=>s.id),food:H.headOn("food").map(s=>s.id),
    gone:h.suppressed.map(s=>({id:s.id,why:s.why,source:(h.all.filter(x=>x.id===s.id)[0]||{}).source}))};});
const dockN=page=>page.$eval('nav .dock-b[data-tab="coach"]',e=>{const m=/(\d+)/.exec(e.getAttribute("aria-label")||"");return m?+m[1]:0;});
async function forYouAll(page){const b=await page.$('#app [data-advall="1"]');if(b){await b.evaluate(e=>e.click());await pause(page,300);}}
await test("Coach and Training: in the seeded profile Training offers the lighter week and Coach shows nothing the head put away (no Under your range, no Balance the volume, no second lighter week)",async page=>{
  const h=await headOf(page);
  eq([h.lead,h.train.indexOf("deload-due")>=0],["deload-due",true],"the head leads with the lighter week, on Training");
  for(const id of ["vol-low","under","checkin:balance-low"])eq((h.gone.filter(x=>x.id===id)[0]||{}).why,"recovery",id+" put away by the lighter week");
  eq(h.gone.filter(x=>/^stall:/.test(x.id)).map(x=>x.why),["lighter"],"the stalled bench's own lighter week is folded into Training's");
  await tapTab(page,"train");await pause(page,400);
  /* WP-2: the lighter week due is the Today card's line, not a card of its own. */
  if(!/Time for a lighter week/.test(await page.textContent('#app [data-k="today"] [data-k="lead:deload-due"]')))throw new Error("no lighter week on Training");
  if(await page.$('#app .dlcard'))throw new Error("a separate lighter-week card as well");
  if(await page.$('#app .pcf, #app .ckcard'))throw new Error("Coach's cards drawn on Training");
  await coach(page);await pause(page,400);await forYouAll(page);
  const txt=await page.textContent('#app');
  for(const w of [/Under your range/,/Balance the volume/,/Less training than your program has/,/has stalled/,/lighter week/i])
    if(w.test(txt))throw new Error("Coach shows what the head put away: "+w);
  for(const g of h.gone){const sel=g.source==="plancheck"?'[data-k="pc:'+g.id+'"]':g.source==="coach"?'[data-k="co:'+g.id+'"]':null;
    if(sel&&(await page.$('#app '+sel)))throw new Error("drawn though put away: "+g.id);}
  eq(await page.$$eval('#app .cfor > li',l=>l.length),h.coach.length,"For you lists the head's Coach signals");
  eq(+(await page.textContent('#app .tsec .libn')),h.coach.length,"and its count says so");
  eq(await dockN(page),h.noticed,"the dock's Coach tab counts what the plan check and the coach noticed, as the head keeps it");
},{db:seedNov5(),init:clockAt(2026,11,5)});
await test("Coach and Food: one calorie suggestion across both pages (the plan check's; Food's coach suggests and macros line wait)",async page=>{
  const KC='[data-pcfix="kcal-down"],[data-pcfix="kcal-up"],[data-pcfix="kcal-steep"],[data-pcfix="kcal-off"],[data-pcfix="maint-learned"],[data-pcfix="meals-off"],[data-pcfix="phase"],[data-pcfix="deficit-volume"],[data-ckdo="kcal"]';
  await coach(page);await pause(page,400);await forYouAll(page);
  const onCoach=await page.$$eval('#app '+KC,l=>l.length);
  await coach(page,"food","plan");await pause(page,400);
  const onFood=await page.$$eval('#app [data-usesug], #app .tgwarn [data-fitmacros], #app .tgsrc-b',l=>l.length);
  eq([onCoach,onFood],[1,0],"one on Coach, none on Food");
  if(!/kcal/.test(await page.textContent('#app .fs-pl :is(.fs-kcal,.fs-start)')))throw new Error("the daily goal is gone");
  const h=await headOf(page);
  eq(h.gone.filter(x=>x.id==="tg-suggest"||x.id==="macro-gap").map(x=>x.why),["calories","calories"],"Food's two wait behind the one calorie voice");
},{db:seedNov5(),init:clockAt(2026,11,5)});
await test("Coach and Training: dismissing a card takes only that card away, in place, and the dock's count drops by one for what Coach noticed",async page=>{
  /* Not now on the backup reminder (Training). */
  await tapTab(page,"train");await pause(page,400);
  const n0=await dockN(page);
  if(!(await page.$('#app [data-snoozebackup]')))throw new Error("no backup reminder");
  /* What a render that changes nothing leaves in place must still be in place after it. */
  await page.evaluate(async()=>{const a=[...document.querySelectorAll('#app *')];(await import("/js/ui/render.js")).render();
    const card=document.querySelector('#app [data-snoozebackup]').closest('.hnote');
    window.__kept=a.filter(e=>e.isConnected&&!card.contains(e)&&!e.contains(card));window.__dl=document.querySelector('#app [data-k="lead:deload-due"]');});
  await page.tap('#app [data-snoozebackup]');await pause(page,400);
  eq(await page.evaluate(()=>[!!document.querySelector('#app [data-snoozebackup]'),window.__dl===document.querySelector('#app [data-k="lead:deload-due"]'),
    window.__kept.length>50&&window.__kept.filter(e=>!e.isConnected).length]),[false,true,0],"the reminder gone; the lighter week and the rest of the page the same nodes");
  eq([await dockN(page),await ev(page,"!!S.backupSnooze")],[n0,true],"the snooze stored; the dock's count (what Coach noticed) as it was");
  /* Not now on a coach insight (Coach), with the lighter week put off so the stalled lift is said. */
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.deload={snooze:"2099-01-01"};st.saveDB();(await import("/js/ui/render.js")).render();});
  await coach(page);await pause(page,400);await forYouAll(page);
  const n1=await dockN(page),li=await page.$$eval('#app .cfor > li',l=>l.length);
  const k=await page.$eval('#app [data-k^="co:stall"]',e=>e.getAttribute("data-k"));
  await page.evaluate(k=>{window.__others=[...document.querySelectorAll('#app .cfor > li > :not(.cfor-n)')].filter(e=>e.getAttribute("data-k")!==k).map(e=>[e,e.textContent]);},k);
  await page.tap('#app [data-k="'+k+'"] [data-cokeep]');await pause(page,400);
  eq(await page.evaluate(k=>[!!document.querySelector('#app [data-k="'+k+'"]'),window.__others.every(([e,t])=>e.isConnected&&e.textContent===t)],k),[false,true],
    "that card gone; every other card the same node, saying the same");
  eq([await page.$$eval('#app .cfor > li',l=>l.length),await dockN(page),await ev(page,"Object.keys(S.coachDismiss||{}).length")],[li-1,n1-1,1],"one fewer listed, the count down by one, set aside in its store");
},{db:seedNov5(),init:clockAt(2026,11,5)});
await test("Coach and Training: the head's cards in Arabic, right to left",async page=>{
  const h=await headOf(page);
  eq(await page.evaluate(()=>document.documentElement.dir),"rtl","right to left");
  await tapTab(page,"train");await pause(page,400);
  const dl=await page.textContent('#app [data-k="today"] [data-k="lead:deload-due"]');
  if(!/أسبوع/.test(dl)||/[A-Za-z]{4,}/.test(dl))throw new Error("the lighter week not in Arabic: "+dl);
  await coach(page);await pause(page,400);await forYouAll(page);
  eq(await page.$$eval('#app .cfor > li',l=>l.length),h.coach.length,"For you lists the head's Coach signals");
  const txt=await page.$eval('#app .cfor',e=>e.innerText);
  if(/[A-Za-z]{5,}/.test(txt.replace(/RPE/g,"")))throw new Error("English left in the cards: "+txt.slice(0,300));
},{db:seedNov5(),init:clockAt(2026,11,5),prefs:{lang:"ar"}});
await test("Coach and Training: offline, the head's cards are still drawn after a reload",async(page,env)=>{
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.reload();await pause(page,1200);
  const h=await headOf(page);
  await env.ctx.setOffline(true);
  await page.reload();await pause(page,1500);
  await tapTab(page,"train");await pause(page,400);
  eq(await page.$$eval('#app [data-k="lead:deload-due"],#app [data-k="st:light"],#app .dlcard',l=>l.length),h.train.filter(x=>/^deload-/.test(x)).length,"Training's lighter week as online");
  await coach(page);await pause(page,400);await forYouAll(page);
  eq([h.coach.length>0,await page.$$eval('#app .cfor > li',l=>l.length)],[true,h.coach.length],"For you as online");
  eq(await dockN(page),h.noticed,"and the dock's count");
  await env.ctx.setOffline(false);
},{sw:true});
/* WP-2 (docs/NEXT-PHASE.md): the top of Training is one Today card that leads the day, from
   the head and the day's plan (js/engine/head.js todayPlan). */
/* A state of the day, set on the seeded profile of 5 Nov and drawn: train (a session planned,
   the lighter week due leading), plain (nothing leading), light, rest, done, resume, missed,
   none (no training days), setup (no assessment). */
async function todayState(page,state){
  return page.evaluate(async state=>{
    const st=await import("/js/state.js"),s=st.S,U=await import("/js/util.js"),V=(await import("/js/ui/view.js")).V,now=U.today();
    const add=n=>{const d=new Date(now+"T00:00:00");d.setDate(d.getDate()+n);return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
    /* Nothing leading: the lighter week put off, the plan check's findings kept as they are, the backup done. */
    const calm=async()=>{s.deload={snooze:"2099-01-01"};const P=await import("/js/engine/plancheck.js");s.pcDismiss=s.pcDismiss||{};
      P.checkPlans().forEach(f=>{s.pcDismiss[f.id]=JSON.stringify(f.sig);});s.backupSnooze=Date.now()+9e9;};
    const sp=st.split();
    if(state==="plain")await calm();
    if(state==="light")s.deload={until:add(6),last:now};
    /* A rest day by weekday: the program trains tomorrow (its two days both then, so none of this week is missed). */
    if(state==="rest"){const Sc=await import("/js/engine/schedule.js"),Sp=await import("/js/data/splits.js");
      const a1=Sp.day("Pull",[Sp.ex("Bent Over Barbell Row",3,8,12)]),a2=Sp.day("Push",[Sp.ex("Barbell Bench Press - Medium Grip",3,8,12)]);
      const p=st.makeProgram({id:"rst",name:"Mine",days:[a1,a2]});p.schedule="week";p.days[0].wd=[Sc.isoWeekday(add(1))];p.days[1].wd=[Sc.isoWeekday(add(1))];
      s.programs=[p];s.activeProgram=p.id;s.daySwap={};s.sessions=[];await calm();}
    if(state==="done"){await calm();s.sessions.push({id:"tdy",date:now,dayId:sp.days[0].id,dayName:sp.days[0].name,activeMs:40*6e4,mins:40,
      entries:[{name:"Barbell Squat",muscle:"Quads",sets:[{w:80,r:8,rpe:8}]},{name:"Pullups",muscle:"Back",sets:[{w:0,r:8,rpe:8}]}]});}
    if(state==="missed"||state==="all"){const Sc=await import("/js/engine/schedule.js"),Sp=await import("/js/data/splits.js");
      s.prefs.wkstart=Sc.isoWeekday(add(-2));
      const PULL=[Sp.ex("Bent Over Barbell Row",3,8,12),Sp.ex("Wide-Grip Lat Pulldown",3,8,12)],PUSH=[Sp.ex("Barbell Bench Press - Medium Grip",3,8,12),Sp.ex("Standing Military Press",3,8,12)],
        LEGS=[Sp.ex("Barbell Squat",3,8,12),Sp.ex("Romanian Deadlift",3,8,12)];
      const days=[Sp.day("Pull",PULL)],wd=n=>[Sc.isoWeekday(add(n))];days[0].wd=wd(-1);
      const d=Sp.day("Push",PUSH);d.wd=wd(1);days.push(d);const l=Sp.day("Legs",LEGS);l.wd=wd(3);days.push(l);
      const p=st.makeProgram({id:"miss",name:"Mine",days});p.schedule="week";days.forEach((d,i)=>{p.days[i].wd=d.wd;});
      s.programs=[p];s.activeProgram=p.id;s.progSince={id:p.id,date:add(-30)};s.daySwap={};delete s.dayAdd;delete s.missedDone;s.profile.mins=90;
      /* "all": the seed's log kept (its lighter week due) and no weigh-in for weeks, so every prompt wants a place. */
      if(state==="all"){s.body=[];}else{s.sessions=[];await calm();}}
    if(state==="none"){s.programs=[st.makeProgram({id:"empty",name:"PPL",days:[]})];s.activeProgram="empty";await calm();}
    /* Not set up: with the seed's program, the day as it is and the assessment as the line;
       with nothing to train, the assessment is the card. */
    if(state==="setupday")s.onboarded=false;
    if(state==="setup"){s.onboarded=false;s.programs=[st.makeProgram({id:"empty",name:"PPL",days:[]})];s.activeProgram="empty";}
    V.tab="train";V.train="days";V.tdate=null;st.saveDB();(await import("/js/engine/head.js")).headFresh();(await import("/js/ui/render.js")).render();
    if(state==="resume"){await calm();st.saveDB();document.querySelector('#app [data-startday]').click();await new Promise(r=>setTimeout(r,300));
      /* Start asks how you feel first (WP-3): skipped. */
      const sk=document.querySelector('#sheet [data-readygo="0"]');if(sk)sk.click();await new Promise(r=>setTimeout(r,600));
      V.train="hub";(await import("/js/ui/render.js")).render();}
    await new Promise(r=>setTimeout(r,300));
    return (await import("/js/engine/head.js")).todayPlan();},state).then(tp=>({state:tp.state,line:tp.line&&tp.line.id,other:tp.other&&tp.other.id,house:tp.house&&tp.house.id}));}
/* The card's main action, the selector each state draws it with. */
const TODAY_MAIN={train:"[data-startday]",plain:"[data-startday]",light:"[data-startday]",rest:"[data-startday]",done:"[data-sessview]",
  resume:"[data-continue]",missed:'[data-missdo="move"]',none:'[data-csec="train"]',setupday:'[data-k="lead:setup"] [data-setup]',setup:"[data-setup]"};
/* Where a box is on the screen: fully inside the viewport, above the dock. */
const fullyIn=(page,sel)=>page.$eval(sel,e=>{const r=e.getBoundingClientRect(),nav=document.getElementById("nav"),top=nav?nav.getBoundingClientRect().top:innerHeight;
  return r.top>=0&&r.left>=0&&r.right<=innerWidth+0.5&&r.bottom<=Math.min(innerHeight,top)+0.5;});
await test("Today card: the top of Training is the one card that leads the day — the session, its exercises and minutes, Start workout, and the lighter week due as one line inside it with one button; no card for it below, the backup at the foot",async page=>{
  await tapTab(page,"train");await pause(page,400);
  const h=await headOf(page);
  eq(h.lead,"deload-due","the head leads with the lighter week");
  const shape=await page.evaluate(()=>{const app=document.getElementById("app"),kids=[...app.children].filter(e=>e.offsetHeight>0),c=app.querySelector('[data-k="today"]');
    const order=[".wkr","[data-k=\"today\"]",".pgc-h",".htiles",".tquick",'[data-k="hk:backup"]'].map(s=>{const e=app.querySelector(s);return e?[...app.querySelectorAll("*")].indexOf(e):-1;});
    return {first:kids[0].classList.contains("wkr")&&!!kids[0].querySelector(".havatar"),second:kids[1]===c,state:c.dataset.state,name:c.querySelector(".thero2-n").textContent,
      ex:!!c.querySelector(".pday-c .pcv img")&&!!c.querySelector(".training-tools [data-day]"),metaNum:c.querySelectorAll(".thero2-m .num").length,lead:!!c.querySelector('[data-k="lead:deload-due"] [data-deload="start"]'),
      leadBtns:c.querySelectorAll('[data-k="lead:deload-due"] .btn').length,
      outside:[...app.querySelectorAll('.dlcard,[data-deload="start"]')].filter(e=>!c.contains(e)).length+(app.textContent.split("Time for a lighter week").length-1)-(c.textContent.split("Time for a lighter week").length-1),
      sorted:order.every((x,i)=>x>=0&&(i===0||x>order[i-1])),prompts:app.querySelectorAll("[data-prompt]").length};});
  eq([shape.first,shape.second,shape.state,shape.ex,shape.metaNum>=2,shape.lead,shape.leadBtns,shape.outside,shape.sorted,shape.prompts],
    [true,true,"train",true,true,true,1,0,true,1],"greeting, the week (owner, 16 Nov), then the card; the session with its exercises and figures in .num; the lighter week one line with one button, nowhere else; the order; one prompt card (the backup)");
  /* Start workout fully in view without scrolling, at 390 × 844 and 375 × 667, in both languages. */
  for(const lang of ["en","ar"]){
    await page.evaluate(async l=>{const st=await import("/js/state.js");st.S.prefs.lang=l;(await import("/js/i18n/exnames.js")).applyLang();(await import("/js/ui/render.js")).render();},lang);
    for(const [w,ht] of [[390,844],[375,667]]){await page.setViewportSize({width:w,height:ht});await page.evaluate(()=>window.scrollTo(0,0));await pause(page,300);
      eq(await fullyIn(page,'#app [data-k="today"] [data-startday]'),true,"Start workout in view at "+w+"×"+ht+" ("+lang+")");}}
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="en";(await import("/js/i18n/exnames.js")).applyLang();(await import("/js/ui/render.js")).render();});await pause(page,300);
  /* The line's one button starts the lighter week (the existing handler), and only the card changes. */
  await page.evaluate(()=>{const c=document.querySelector('#app [data-k="today"]');window.__card=c;
    window.__kept=[...document.querySelectorAll('#app *')].filter(e=>!c.contains(e)&&!e.contains(c));});
  await page.tap('#app [data-k="lead:deload-due"] [data-deload="start"]');await pause(page,500);
  eq(await page.evaluate(async()=>{const c=document.querySelector('#app [data-k="today"]');
    return [c===window.__card,c.dataset.state,!!c.querySelector('[data-k="st:light"]'),!!c.querySelector('[data-k="lead:deload-due"]'),
      window.__kept.length>50&&window.__kept.filter(e=>!e.isConnected).length,!!(await import("/js/engine/formulas.js")).inDeload()];}),
    [true,"light",true,false,0,true],"the lighter week on: the same card, now light with its status, the line gone; every node outside it the same");
  /* End it asks first (review of #154): Keep it changes nothing, End it ends the week. */
  await page.tap('#app [data-k="st:light"] [data-deload="endask"]');await pause(page,500);
  eq(await ev(page,"[V.sheet,/End the lighter week/.test(document.getElementById('sheet').innerText)]"),["confirm",true],"End it asks");
  await page.tap('#sheet [data-confirmok]');await pause(page,500);
  eq(await page.evaluate(async()=>[!!(await import("/js/engine/formulas.js")).inDeload(),!!document.querySelector('#app [data-k="st:light"]')]),[false,false],"ended after the confirm");
},{db:seedNov5(),init:clockAt(2026,11,5)});
await test("Today card: every state — a training day, nothing leading, a lighter week, a rest day, done, in progress, a missed day, nothing planned, nothing set up — is drawn in English and Arabic, at 390 × 844 and 320 × 640, with its main action in view, nothing wider than the screen, and one tap reaching what it says",async page=>{
  const db=JSON.stringify(seedNov5());
  for(const lang of ["en","ar"])for(const [w,ht] of [[390,844],[320,640]]){
    for(const state of Object.keys(TODAY_MAIN)){
      await page.setViewportSize({width:w,height:ht});
      await page.evaluate(([db,lang])=>{const d=JSON.parse(db);d.prefs.lang=lang;localStorage.setItem("bunyan:db:me",JSON.stringify(d));},[db,lang]);
      await page.reload();await pause(page,900);
      const tp=await todayState(page,state);
      const want=state==="plain"||state==="train"||state==="setupday"?"train":state==="missed"?"rest":state;
      if(want)eq(tp.state,want,state+": the head's state");
      const sel='#app [data-k="today"] '+TODAY_MAIN[state];
      if(!(await page.$(sel)))throw new Error(state+" ("+lang+" "+w+"): no main action "+TODAY_MAIN[state]);
      await page.$eval(sel,(e,small)=>e.scrollIntoView({block:small?"center":"nearest"}),w<375);await pause(page,150);
      /* Owner, 16 Nov: the week sits above the card again. At 390 wide (and 375 × 667, the
         test above) the main action is in view without scrolling; on the smallest phone
         (320 × 640) it is reached by scrolling, and then wholly in view. */
      if(w>=375)eq(await page.evaluate(()=>window.scrollY),0,state+" ("+lang+" "+w+"): the main action in view without scrolling");
      eq(await fullyIn(page,sel),true,state+" ("+lang+" "+w+"): the main action fully visible");
      const c=await page.evaluate(()=>{const c=document.querySelector('#app [data-k="today"]');
        return {wide:document.documentElement.scrollWidth>innerWidth+1,dir:document.documentElement.dir,txt:c.innerText,
          bare:[...c.querySelectorAll("*")].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&/\d/.test(n.textContent))&&!e.closest(".num,.wkr-n")).map(e=>e.textContent.slice(0,40)),
          prompts:document.querySelectorAll("#app [data-prompt]").length};});
      eq([c.wide,c.dir,c.prompts<=2],[false,lang==="ar"?"rtl":"ltr",true],state+" ("+lang+" "+w+"): fits, its direction, at most two prompt cards");
      eq(c.bare,[],state+" ("+lang+" "+w+"): every figure in the card in .num");
      if(lang==="ar"&&/[A-Za-z]{4,}/.test(c.txt))throw new Error(state+": English left in the Arabic card: "+c.txt);
      if(state==="missed"&&!(await page.$('#app [data-k="today"] [data-k^="lead:missed"]')))throw new Error("the missed day is not the card's line");
      /* Review of #154: one day, one offer. A rest day whose line moves a missed day to today
         offers no other workout; a rest day says what is next under its name;
         done points at the next session, View session quiet; not set up with a program to
         train keeps the session and asks for the assessment in the line. */
      const ck=await page.evaluate(()=>{const c=document.querySelector('#app [data-k="today"]');
        return {startday:!!c.querySelector("[data-startday]"),another:!!c.querySelector("[data-another]"),meta:c.querySelector(".thero2-m").textContent,
          next:!!c.querySelector(".tdc-next"),view:(c.querySelector("[data-sessview]")||{}).className||"",setupLine:!!c.querySelector('[data-k="lead:setup"] [data-setup]'),
          acts:c.querySelectorAll("button:not(.thero2-swap):not(.tdc-fuel):not(.tdc-fuel-x)").length};});
      if(state==="missed")eq([ck.startday,ck.another,/^(Next|التالي) /.test(ck.meta),ck.acts],[false,false,true,3],"missed on a rest day: Move it, log it and Skip only (and Change), what is next under the name");
      /* 21 Dec (owner: the card "scattered … AI text"): what is next is the line under the name, no "Recover.", no separate Next up line. */
      if(state==="rest")eq([/^(Next|التالي) /.test(ck.meta),ck.next,ck.startday,ck.another],[true,false,true,false],"rest: Next and its day under the name, Train today, no second offer");
      if(state==="done")eq([ck.view.split(" ").indexOf("g")>=0,ck.next],[true,true],"done: View session quiet, Next up the message");
      if(state==="setupday")eq([ck.startday,ck.setupLine],[true,true],"not set up: the session kept, the assessment as the line");
      if(lang==="en"&&w===390){
        await page.$eval(sel,e=>e.click());await pause(page,700);
        const got=await page.evaluate(async state=>{const st=await import("/js/state.js"),V=(await import("/js/ui/view.js")).V,s=st.S;
          return state==="done"?V.sheet==="sessview":state==="resume"?!!s.active&&V.train!=="hub"&&!!document.querySelector(".sess"):state==="missed"?Object.keys(s.daySwap||{}).length===1
            :state==="none"?V.train==="plan":state==="setup"||state==="setupday"?!!V.assess
            /* Start: since WP-3 its tap opens How do you feel today?, the workout's first step. */
            :(V.sheet==="ready"&&!s.active)||(!!s.active&&!!document.querySelector(".sess"));},state);
        eq(got,true,state+": one tap reaches what it says");}}}
},{db:seedNov5(),init:clockAt(2026,11,5)});
await test("Today card: never more than two prompt cards on Training home, whatever the data — the lead in the card, one other card, the one housekeeping card at the foot",async page=>{
  const tp=await todayState(page,"all");
  eq([tp.line,tp.other,tp.house],["deload-due","missed","backup"],"the lighter week leads, the missed day and the backup want a place too");
  const h=await headOf(page);
  if(h.train.indexOf("weigh-in")>=0&&h.train.indexOf("backup")>=0)throw new Error("two housekeeping signals kept");
  eq(await page.evaluate(()=>{const app=document.getElementById("app"),c=app.querySelector('[data-k="today"]');
    const cards=[...app.querySelectorAll(".dlcard,.reco,.hnote,.pcf,.ckcard")].filter(e=>!c.contains(e));
    return [app.querySelectorAll("[data-prompt]").length,cards.length,cards.every(e=>e.hasAttribute("data-prompt")),
      !!c.querySelector('[data-k="lead:deload-due"]'),!!app.querySelector('[data-prompt][data-k^="miss"]'),!!app.querySelector('[data-prompt][data-k="hk:backup"]')];}),
    [2,2,true,true,true,true],"two prompt cards below the card (the missed day, the backup), the lighter week inside it");
  /* Not now on the line: only the card changes; the missed day, already a card, does not move up into it. */
  await page.evaluate(()=>{const c=document.querySelector('#app [data-k="today"]');window.__card=c;window.__kept=[...document.querySelectorAll('#app *')].filter(e=>!c.contains(e)&&!e.contains(c));});
  await page.tap('#app [data-k="lead:deload-due"] [data-deload="later"]');await pause(page,500);
  eq(await page.evaluate(()=>{const c=document.querySelector('#app [data-k="today"]');
    return [c===window.__card,!!c.querySelector('[data-k="lead:deload-due"]'),window.__kept.filter(e=>!e.isConnected).length,document.querySelectorAll("#app [data-prompt]").length<=2];}),
    [true,false,0,true],"put off: the line goes from the same card; nothing outside it re-made");
},{db:seedNov5(),init:clockAt(2026,11,5)});
await test("Today card: a finished set in a workout left open changes only the card (the next exercise), and it is drawn offline after a reload",async(page,env)=>{
  await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await pause(page,1200);
  await env.ctx.setOffline(true);await page.reload();await pause(page,1500);
  await todayState(page,"resume");
  eq(await page.$eval('#app [data-k="today"]',e=>e.dataset.state),"resume","the card, offline");
  await page.evaluate(()=>{const c=document.querySelector('#app [data-k="today"]');window.__card=c;window.__kept=[...document.querySelectorAll('#app *')].filter(e=>!c.contains(e)&&!e.contains(c));});
  await page.evaluate(async()=>{const st=await import("/js/state.js"),a=st.S.active;a.entries[0].sets.push({w:60,r:8,rpe:8});(await import("/js/ui/view.js")).V.logIdx=1;a.idx=1;st.saveDB();(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq(await page.evaluate(()=>{const c=document.querySelector('#app [data-k="today"]');return [c===window.__card,/2/.test(c.querySelector(".thero2-m").textContent),window.__kept.filter(e=>!e.isConnected).length];}),
    [true,true,0],"the same card says the next exercise; nothing else re-made");
  await env.ctx.setOffline(false);
},{sw:true,db:seedNov5(),init:clockAt(2026,11,5)});
/* ---- WP-3: the workout page, the flagship (docs/NEXT-PHASE.md) ---- */
/* 25 Dec (owner's Figma design, "Workout · simpler"): one screen that never scrolls, and before
   the first number only: put away, the day's segments, ⋯, the drawing, and a note when there is
   one. */
await test("Workout page: at every size the whole page is one screen, Log set whole on it, nothing overlapping; what comes before the first number is five controls at most",async page=>{
  await startWorkout(page);await pause(page,600);
  eq(await ev(page,"S.active.entries[0].name"),"Barbell Bench Press - Medium Grip","a barbell lift first");
  for(const [w,h] of [[390,844],[430,932],[393,760],[375,667],[360,640],[320,568]]){
    await page.setViewportSize({width:w,height:h});await pause(page,300);
    const r=await page.evaluate(()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),order=[".fw-top",".fw-pic .fw-art,.fw-pic svg",".fw-n",".fw-s",".fw-num .val-n",".fw-u",".fw-stp","#scPl",".fw-set",".wkdock .log"].map(q);
      const ctl=[...document.querySelectorAll("#app button,#app label.hap,#app a[href]")].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.bottom<=order[4].top+4;}).length;
      return {scroll:document.documentElement.scrollHeight-innerHeight,end:order[9].bottom<=innerHeight,ctl,
        over:order.slice(3).findIndex((b,i,a)=>i&&b.top<a[i-1].bottom-6),wide:[...document.querySelectorAll(".fw *")].filter(e=>!e.closest(".fw-sets,.vh")&&e.getBoundingClientRect().right>innerWidth+1).length};});
    eq([r.scroll<=0,r.end,r.over,r.wide,r.ctl<=5],[true,true,-1,0,true],w+" × "+h+": "+JSON.stringify(r));}
},{prefs:{autorest:false}});
await test("WP-3 workout page: what is used every set is in the bottom half and one thumb reaches it, at 390 × 844 and 320 × 640, English and Arabic",async page=>{
  /* The rest is the drawing now, at the top, watched more than touched (owner's design, 25 Dec):
     what every set needs is the steppers, the log and the question. */
  for(const [w,h,lang] of [[390,844,"en"],[320,640,"en"],[390,844,"ar"],[320,640,"ar"]]){
    await page.evaluate(async l=>{const st=await import("/js/state.js");st.S.prefs.lang=l;st.S.prefs.rpe="every";st.S.active=null;st.saveDB();},lang);
    await page.setViewportSize({width:w,height:h});await page.reload();await pause(page,1200);
    await startWorkout(page);await pause(page,500);
    const at=sel=>page.evaluate(s=>[...document.querySelectorAll(s)].map(e=>{const b=e.getBoundingClientRect();return Math.round(b.top+b.height/2);}),sel);
    const first=[...await at(".sess .log"),...await at("[data-sstep]")];
    await page.tap('[data-logset]');await pause(page,900);
    const after=[...await at("[data-rpeset]"),...await at(".sess .undo")];
    const all=first.concat(after);
    if(all.length<11||all.some(y=>y<h*.45||y>h))throw new Error(lang+" "+w+": "+JSON.stringify(all));}
});
await test("WP-3 workout page: logging a set, a stepper, the rest ticking, an RPE tap and a swap change only what they touch",async page=>{
  await startWorkout(page);await pause(page,500);
  const tagAll=()=>page.evaluate(()=>{window.__n={};["[data-k=hero]","[data-k=scg]",".ss-top",".fw-sets",".wkdock","#in_w"].forEach(s=>{const e=document.querySelector(s);if(e){e.__wp3=s;window.__n[s]=e;}});});
  const kept=()=>page.evaluate(()=>Object.keys(window.__n).filter(s=>document.querySelector(s)!==window.__n[s]));
  await tagAll();
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,V=(await import("/js/ui/view.js")).V;(await import("/js/ui/actions.js")).swapAlt("Dumbbell Bench Press",V.logIdx,S.active.entries[V.logIdx].name);});
  await pause(page,600);
  eq(await ev(page,"S.active.entries[0].name"),"Dumbbell Bench Press","swapped");
  eq(await kept(),[],"a swap: only the picture inside is new");
  await page.evaluate(()=>{window.__n={};});await tagAll();
  await page.tap('[data-sstep="w"][data-d="1"]');await pause(page,300);eq(await kept(),[],"a stepper");
  await page.tap('[data-logset]');await pause(page,900);eq(await kept(),[],"logging a set");
  const band=await page.evaluate(()=>{window.__rb=document.getElementById("restBand");return document.getElementById("restDig").textContent;});
  await pause(page,2100);
  eq(await page.evaluate(b=>[document.getElementById("restBand")===window.__rb,document.getElementById("restDig").textContent!==b],band),[true,true],"the rest ticks in place");
  eq(await kept(),[],"nothing else moved with the tick");
  await page.tap('[data-rpeset$=":8"]');await pause(page,900);
  eq(await ev(page,"S.active.entries[0].sets[0].rpe"),8);
  eq(await kept(),[],"an RPE tap");
},{prefs:{autorest:true,rpe:"every"}});
await test("WP-3 workout page: a hold counts down in the Log button; at 0 its target is logged and rest runs; a tap logs the seconds held; a reload carries on; a long press logs without the timer",async page=>{
  await startWorkout(page);await pause(page,400);
  const plank=await ev(page,"S.active.entries.findIndex(e=>e.name==='Plank')");
  await page.evaluate(async i=>{(await import("/js/ui/workout.js")).jumpTo(i);},plank);await pause(page,600);
  eq(await page.$eval("#holdGo",e=>e.textContent.trim()),"Start","the button; the seconds are the number above it");
  eq(await page.inputValue("#in_r"),"40");
  await page.fill('#in_r','3');await pause(page,100);
  eq(await page.$eval("#holdGo",e=>(e.querySelector(".hapt-in")||e).getAttribute("aria-label")),"Start 3 s","said in full to a screen reader, and follows the field");
  await page.tap('[data-holdgo]');await pause(page,1200);
  const run=await page.evaluate(()=>{const b=document.querySelector(".sess .log.hold");return b&&[b.classList.contains("timing"),/^\d+ s$/.test(b.querySelector(".hold-l").textContent),+getComputedStyle(b).getPropertyValue("--p")>0];});
  eq(run,[true,true,true],"counting in the button, the fill moving");
  await pause(page,2600);
  eq(await ev(page,`[S.active.entries[${plank}].sets.map(s=>s.r),S.active.hold,V.restEnd>Date.now()]`),[[3],null,true],"at 0: 3 s logged, rest running");
  /* A tap while it counts: the seconds held. */
  await page.fill('#in_r','40');await page.tap('[data-holdgo]');await pause(page,2300);
  /* A reload in the middle: the count carries on from when it began. */
  eq(await ev(page,"!!S.active.hold"),true,"the start is kept on the workout");
  await page.reload();await pause(page,1500);
  const left=await page.$eval(".sess .log.hold .hold-l",e=>parseInt(e.textContent));
  if(!(left<=38&&left>=35))throw new Error("after the reload it reads "+left);
  await page.tap('[data-holdset]');await pause(page,500);
  const held=await ev(page,`S.active.entries[${plank}].sets.map(s=>s.r)`);
  if(held.length!==2||held[1]<2||held[1]>5)throw new Error("held: "+JSON.stringify(held));
  /* A long press: logged as typed, no timer (after "Set 2 logged" has given the button back). */
  await pause(page,2300);
  const b=await (await page.$('[data-holdgo]')).boundingBox(),cdp=await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:b.x+40,y:b.y+b.height/2}]});await pause(page,900);
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await pause(page,600);
  eq(await ev(page,`[S.active.entries[${plank}].sets.length,S.active.hold]`),[3,null],"a long press logs, no count");
},{prefs:{autorest:true,sound:false}});
await test("WP-3 workout page: estimated maxes are said to the half kilo and as estimates where the workout shows them",async page=>{
  const r=await page.evaluate(async()=>{const F=await import("/js/engine/formulas.js");return F.recordText({k:"e",n:"Barbell Squat",w:57.5,r:11,e:78.58});});
  eq(r,"New best estimated max: 78.5 kg (57.5 kg × 11)");
  await startWorkout(page);await pause(page,400);
  await page.tap('.fw-pic');await pause(page,800);
  /* The records are on the exercise page's Progress tab (19 Dec). */
  await page.tap('#sheet [data-exdtab="prog"]');await pause(page,400);
  const txt=await page.$eval("#sheet",e=>e.textContent);
  if(/1RM/.test(txt))throw new Error("a max not called an estimate");
  const nums=await page.$$eval("#sheet .exd-pc:not(.none)",a=>a.filter(d=>/Estimated max/.test(d.textContent)).map(d=>parseFloat(d.querySelector("b").textContent.replace(/[^\d.]/g,""))));
  if(!nums.length||nums.some(x=>x*2!==Math.round(x*2)))throw new Error("estimated maxes: "+JSON.stringify(nums));
});
await test("WP-3 workout page: the hold's long press is said once in a guide on the page",async page=>{
  await startWorkout(page);await pause(page,400);
  const plank=await ev(page,"S.active.entries.findIndex(e=>e.name==='Plank')");
  /* The swipe hint comes first on a workout's first exercise; seen here. */
  await page.evaluate(async i=>{const st=await import("/js/state.js");st.S.prefs.toured=Object.assign({},st.S.prefs.toured,{swipe:1});
    localStorage.removeItem("bunyan:notour");(await import("/js/ui/workout.js")).jumpTo(i);},plank);await pause(page,2200);
  const g=await page.evaluate(()=>document.body.textContent);
  if(!/Press and hold it to log the set without the timer/.test(g))throw new Error("no guide on the timed set");
});
await test("WP-3 workout page: at 320 × 640 the RPE question takes the logged pill's place, with its Undo; the set's numbers stay in view; Skip brings Log set back",async page=>{
  await page.setViewportSize({width:320,height:640});await pause(page,200);
  await startWorkout(page);await pause(page,500);
  await page.tap('[data-logset]');await pause(page,900);
  const r=await page.evaluate(()=>{const d=document.querySelector(".wkdock"),dt=d.getBoundingClientRect().top;
    return {pill:!!d.querySelector(".log"),q:!!d.querySelector(".rpeask"),undo:!!d.querySelector(".rpeask [data-undolog]"),tiers:d.children.length,
      nums:[...document.querySelectorAll(".val-n")].map(n=>{const b=n.getBoundingClientRect();return b.top>=0&&b.bottom<=dt;})};});
  eq([r.pill,r.q,r.undo,r.tiers,r.nums],[false,true,true,1,[true,true]],"no pill, the question with Undo in its place, weight and reps in view");
  await pause(page,2200);
  eq(await page.evaluate(()=>[!!document.querySelector(".rpeask [data-rpeskip]"),!!document.querySelector(".wkdock .log")]),[true,false],"after the moment: Skip in its place");
  await page.tap('.rpeask [data-rpeskip]');await pause(page,500);
  eq(await page.evaluate(()=>[!!document.querySelector(".rpeask"),!!document.querySelector(".wkdock [data-logset]")]),[false,true],"skipped: Log set is back");
  /* Scrolled to them, the steppers clear the dock. */
  const clear=await page.evaluate(async()=>{const s=document.querySelector('[data-sstep="w"]');s.scrollIntoView({block:"center"});await new Promise(r=>setTimeout(r,200));
    return s.getBoundingClientRect().bottom<=document.querySelector(".wkdock").getBoundingClientRect().top;});
  eq(clear,true,"the steppers can be scrolled clear of the dock");
},{prefs:{autorest:true,rpe:"every"}});
await test("Finish screen (WP-4): what you did, and next time equal to what the next session suggests",async page=>{
  await startWorkout(page);await pause(page,500);
  const name=await ev(page,"S.active.entries[0].name"),dayId=await ev(page,"S.active.dayId");
  const hi=await ev(page,"S.active.entries[0].planned.hi"),nsets=await ev(page,"S.active.entries[0].planned.sets");
  const draftW=await ev(page,"+V.draft.w");
  for(let i=0;i<nsets;i++){await page.fill('#in_w',String(draftW));await page.fill('#in_r',String(hi));await page.tap('[data-logset]');await pause(page,700);}
  await finishEarly(page);await page.tap('[data-confirmok]');await pause(page,800);
  eq(await ev(page,"[V.train,!!V.fin,V.sheet]"),["finish",true,null],"the finish page, its summary, no sheet");
  /* Minutes, sets and volume — the saved session's own figures; volume is Σ(weight × reps). */
  const shown=await page.$$eval('.wfin-stats .stat [data-count-to]',a=>a.map(e=>+e.getAttribute("data-count-to")));
  eq(shown,await ev(page,"[V.fin.mins,Math.round(V.fin.vol),V.fin.sets]"),"the three figures the finish shows: minutes, volume, sets");
  eq(await ev(page,"[V.fin.mins>0,V.fin.vol,V.fin.sets]"),await ev(page,"[true,Math.round(S.sessions[0].entries.reduce((t,e)=>t+e.sets.reduce((a,x)=>a+(x.wu?0:(+x.w||0)*(+x.r||0)),0),0)),S.sessions[0].entries.reduce((n,e)=>n+e.sets.length,0)]"),"minutes positive; volume = Σ(weight × reps); sets counted");
  /* The lift hit the top of its range on every set, so Next time shows a weight, and it is
     what the next session's suggestion is — read from the card and from a fresh start. */
  const g=await ev(page,"V.fin.next.find(x=>x.n==='"+name.replace(/'/g,"\\'")+"')");
  if(!g||!g.up||g.hit!==g.of)throw new Error("no clean progression: "+JSON.stringify(g));
  const row=await page.$eval('.wfin-next [data-k="nx:'+name.replace(/"/g,'')+'"] .wfin-row-v',e=>e.textContent);
  if(row.indexOf(String(g.w))<0)throw new Error("the card does not show "+g.w+": "+row);
  await page.tap('.wfin-done');await pause(page,500);
  eq(await ev(page,"[V.train,!!V.fin]"),["days",false],"Done returns to Training");
  await page.evaluate(async d=>{(await import("/js/ui/actions.js")).startDay(d);},dayId);await pause(page,400);await skipReady(page,0);
  eq(await ev(page,"[S.active.entries[0].name,+V.draft.w]"),[name,g.w],"the next session suggests exactly the Next time weight");
},{prefs:{autorest:false}});
await test("Finish screen (WP-4): a record row, the session RPE kept, the food line, and the Today card then reads Done",async page=>{
  await startWorkout(page);await pause(page,500);
  const name=await ev(page,"S.active.entries[0].name");
  await page.fill('#in_w','62.5');await page.fill('#in_r','10');await page.tap('[data-logset]');await pause(page,900);
  await finishEarly(page);await page.tap('[data-confirmok]');await pause(page,800);
  /* A real record (62.5 kg beats the seeded 60 kg best), its own row, with the gold star. */
  eq(await page.evaluate(()=>!!document.querySelector('.wfin-rec .toast-star')),true,"the records card, with the star");
  if(!(await page.$('.wfin-rec [data-k="rec:'+name.replace(/"/g,'')+'"]')))throw new Error("no record row for "+name);
  /* The RPE tap is kept with the session, and taps only its own node (patched, not rebuilt). */
  const id0=await page.$eval('.wfin [data-k="recs"]',e=>e.dataset.k);
  await page.tap('[data-srpe="7"]');await pause(page,300);
  eq(await ev(page,"S.sessions[0].srpe"),7,"the session RPE");
  eq(await page.$eval('[data-srpe="7"]',b=>(b.querySelector(':scope>.hapt-in')||b).getAttribute("aria-pressed")),"true","the chosen tap marked");
  eq(await page.$eval('.wfin [data-k="recs"]',e=>e.dataset.k),id0,"the records card was not rebuilt by an RPE tap");
  /* Edit and return: the record set made lighter than the seeded best is no record, and
     Records and the figures follow the edited session (they were the finish's, stale). */
  await page.tap('.wfin [data-sessedit]');await pause(page,500);
  await page.fill('#se_w_0_0','50');await page.tap('#sheet [data-sesssave]');await pause(page,600);
  eq(await page.evaluate(()=>[!!document.querySelector('.wfin-rec'),+document.querySelector('.wfin-stats [data-k="vol"] [data-count-to]').getAttribute("data-count-to")]),[false,500],
    "after an edit: no Records row, volume 50 × 10");
  /* Food today: today's protein target left (the seed logs no food), with a way to Food. */
  const now=await page.$eval('.wfin-now',e=>e.textContent);
  if(now.indexOf("150")<0)throw new Error("the food line does not read the protein left: "+now);
  await page.tap('.wfin-food');await pause(page,500);
  eq(await ev(page,"V.tab"),"food","the button goes to Food");
  /* Back on Training, the Today card reads Done, with the next session. */
  await tapTab(page,"train");await pause(page,400);
  eq(await page.evaluate(()=>{const c=document.querySelector('.tdc');return [c&&c.dataset.state,!!document.querySelector('.tdc-next')];}),["done",true],"the Today card: done, with the next session");
},{prefs:{autorest:false}});
await test("Finish screen (WP-4): in Arabic every string is translated, figures stay in .num, and a reload returns to Training without losing the session",async page=>{
  await page.evaluate(async()=>{const m=await import("/js/state.js");m.S.prefs.lang="ar";(await import("/js/ui/render.js")).render();});await pause(page,300);
  await startWorkout(page);await pause(page,500);
  await page.fill('#in_r','12');await page.tap('[data-logset]');await pause(page,900);
  await finishEarly(page);await page.tap('[data-confirmok]');await pause(page,800);
  eq(await ev(page,"[V.train,document.documentElement.dir]"),["finish","rtl"],"the finish page in RTL");
  const txt=await page.$eval('.wfin',e=>e.textContent);
  if(/[A-Za-z]{3,}/.test(txt.replace(/BUNYAN|kcal|km/g,"")))throw new Error("English left on the Arabic finish page: "+txt.slice(0,160));
  eq(await page.$eval('.wfin-done',b=>b.offsetWidth>0),true,"Done is on the page");
  eq(await page.evaluate(()=>[...document.querySelectorAll('.wfin-stats b')].every(b=>b.classList.contains("num")||b.querySelector(".num"))),true,"the figures are in .num");
  await page.reload();await pause(page,1300);
  eq(await ev(page,"[V.train,!!V.fin,!!S.active,S.sessions.length>0]"),["days",false,false,true],"a reload lands on Training, the session kept");
},{prefs:{autorest:false}});
await test("Main tabs, landing (owner, 16 Nov: \"it flashes, and bounce\", Training to Food and back): the page that came in stays where it landed until the real one takes its place — it never goes back to where the finger let go",async(page,env)=>{
  const cdp=await env.ctx.newCDPSession(page);
  const move=async(x0,y,x1,steps=10)=>{await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:x0,y}]});
    for(let i=1;i<=steps;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x0+(x1-x0)*i/steps,y}]});await page.waitForTimeout(16);}};
  const up=async()=>{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});};
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.anim=true;(await import("/js/ui/render.js")).render();});
  await tapTab(page,"train");await pause(page,900);
  /* Every frame: where the copy that came in stands, and whether the real page is shown. */
  await page.evaluate(()=>{window.__lf=[];const rec=()=>{const a=document.getElementById("app"),c=document.querySelector(".stillcopy.peek");
    window.__lf.push([c?Math.round(c.getBoundingClientRect().left):null,getComputedStyle(a).visibility==="hidden",Math.round(a.getBoundingClientRect().left)]);requestAnimationFrame(rec);};requestAnimationFrame(rec);});
  const y=await page.evaluate(()=>{const r=document.querySelector('#app [data-k="today"] .thero2-m').getBoundingClientRect();return Math.round(r.top+r.height/2);});
  for(const [x0,yy,x1,want] of [[330,y,120,"food"],[60,400,270,"train"]]){
    await page.evaluate(()=>{window.__lf.length=0;});
    await move(x0,yy,x1);await up();await page.waitForTimeout(1200);
    eq(await ev(page,"[V.tab,document.querySelectorAll('.stillcopy').length]"),[want,0],"landed on "+want);
    const f=await page.evaluate(()=>window.__lf.slice());
    const at=f.findIndex(r=>r[0]!==null&&Math.abs(r[0])<=1);
    if(at<0)throw new Error(want+": the page that came in never reached its place");
    const after=f.slice(at).filter(r=>r[0]!==null);
    eq(after.filter(r=>Math.abs(r[0])>1).map(r=>r[0]),[],want+": once in place, the page that came in does not move again");
    /* The real page, whenever it is the one shown, stands at the screen's edge. */
    eq(f.slice(at).filter(r=>r[0]===null&&!r[1]&&Math.abs(r[2])>1).length,0,want+": the real page takes its place where it stands");}
});
await test("No live blur on the page (owner, 17 Nov: the app restarting on Training and while swiping): no card, button or field inside a page blurs what is behind it, on any main tab; the dock still does",async page=>{
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.anim=true;(await import("/js/ui/render.js")).render();});
  for(const tb of ["train","food","progress","coach"]){await tapTab(page,tb);await pause(page,700);
    const r=await page.evaluate(()=>{const live=e=>{const c=getComputedStyle(e),b=c.backdropFilter||c.webkitBackdropFilter;return b&&b!=="none";};
      return {inApp:[...document.querySelectorAll("#app *")].filter(live).map(e=>e.className.toString().split(" ")[0]).slice(0,5),dock:live(document.querySelector(".dock"))};});
    eq(r,{inApp:[],dock:true},tb+": nothing in the page blurs; the dock does");}
});
/* ---- WP-5: food and training as one plan (js/engine/dayfuel.js) ----
   The page's clock at a given local time on 17 Nov 2026 (a Tuesday), and the seed moved so
   its sessions end two days before it, each started at 18:05: the usual start is 18:05, said as 18:00. */
function clockAtTime(y,m,d,h,mi){return {content:"(function(){var R=Date,off=new R("+y+","+(m-1)+","+d+","+h+","+mi+").getTime()-R.now();"
  +"function D(){if(!(this instanceof D))return new R(R.now()+off).toString();"
  +"return arguments.length?new (Function.prototype.bind.apply(R,[null].concat([].slice.call(arguments))))():new R(R.now()+off);}"
  +"D.prototype=R.prototype;D.UTC=R.UTC;D.parse=R.parse;D.now=function(){return R.now()+off;};window.Date=D;})();"};}
const FUELDAY="2026-11-17";
function seedFuel(o){const db=seed(),k=Math.round((Date.parse(iso(0))-Date.parse(FUELDAY))/864e5);
  db.sessions.forEach(s=>{s.date=iso(Math.round((Date.parse(iso(0))-Date.parse(s.date))/864e5)+k);
    s.started=new Date(s.date+"T18:05:00").getTime();s.lastSet=s.started+55*6e4;});
  db.body.forEach(b=>{b.date=iso(Math.round((Date.parse(iso(0))-Date.parse(b.date))/864e5)+k);});
  if(o&&o.rest)db.daySwap={[FUELDAY]:"rest"};
  return db;}
const fuelOf=page=>page.evaluate(async()=>{const H=await import("/js/engine/head.js"),tp=H.todayPlan();
  return {state:tp.state,line:tp.food&&tp.food.line,kinds:(tp.food&&tp.food.notes||[]).map(n=>n.kind),usual:tp.food&&tp.food.usual};});
await test("Food and training as one plan (WP-5): at 16:30 on a training day Food's fuel card leads with the textbook's before-training note, and the Today card says the same sentence",async page=>{
  const f=await fuelOf(page);
  eq([f.state,f.kinds[0],f.usual],["train","before",18*60+5],"a session planned, 90 minutes before the usual 18:05: before leads");
  const g0=await ev(page,"JSON.stringify(S.goals)");
  await tapTab(page,"train");await pause(page,400);
  const card=await page.$eval('#app .tdc-fuel .tdc-fuel-t',e=>e.textContent);
  eq(card,"Training at about 18:00\u00a0— water before it; carbs if it's long or hard.","the Today card's food line: the usual 18:05 to the quarter hour, with the textbook's qualifier");
  await page.tap('#app .tdc-fuel');await pause(page,500);
  eq(await ev(page,"V.tab"),"food","its tap opens Food");
  const food=await page.evaluate(()=>{const c=document.querySelector('#app .ffuel[data-k="fuel"]');
    return c&&{h:c.querySelector('.ffuel-h').textContent,p:[...c.querySelectorAll('.ffuel-p')].map(e=>e.textContent),src:!!c.querySelector('.ffuel-src'),
      id:c.firstElementChild.dataset.src,first:c.firstElementChild.dataset.k,nums:[...c.querySelectorAll('.ffuel-h .num')].map(e=>e.textContent)};});
  if(!food)throw new Error("no fuel card on Food");
  eq(food.h,card,"the same sentence on Food and on the Today card");
  eq([food.first,food.src,food.id],["fuel:before",false,"pre-workout"],"it leads the card, from the textbook's pre-workout entry, which it no longer says (owner, 22 Dec)");
  if(!food.p.some(x=>/400 to 600 ml in the 20 to 30 minutes before/.test(x)))throw new Error("the textbook's fluid figure is not there: "+JSON.stringify(food.p));
  eq(food.nums,["18:00"],"the time in .num");
  eq(food.p.some(x=>/overnight/.test(x)),false,"an evening session: the overnight-glycogen paragraph is left out");
  eq(await ev(page,"JSON.stringify(S.goals)"),g0,"no target changed");
},{db:seedFuel(),init:clockAtTime(2026,11,17,16,30)});
await test("Training's foot (owner, 24 Nov): the day's weigh-in reminder keeps the page's gap above it, not sitting on the program card",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js");(st.S.body||[]).forEach(b=>{b.date="2026-11-01";});st.saveDB();
    const V=(await import("/js/ui/view.js")).V;V.tab="train";(await import("/js/ui/render.js")).render();});await pause(page,800);
  const g=await page.evaluate(()=>{const hn=document.querySelector("#app .hnote");if(!hn)return null;const a=hn.previousElementSibling.getBoundingClientRect(),b=hn.getBoundingClientRect();return Math.round(b.top-a.bottom);});
  if(g===null)throw new Error("no weigh-in reminder on Training");
  eq(g>=12,true,"a gap of "+g+" px above the reminder");
});
await test("Food on Training is one line that opens Food (owner, 21 Dec), and once opened it is gone from Training for the day",async page=>{
  await tapTab(page,"train");await pause(page,400);
  const k=await page.$eval('#app .tdc-fuel',e=>e.getAttribute("data-foodnote"));
  if(!k)throw new Error("no food line");
  eq(await page.$$eval('#app [data-k="today"] .tdc-lead[data-k^="lead:kcal"],#app [data-k="today"] [data-pcfix^="kcal"]',a=>a.length),0,"no calorie card on Training");
  await page.tap('#app .tdc-fuel');await pause(page,500);
  eq(await ev(page,"[V.tab,S.prefs.foodSeen.k.includes("+JSON.stringify(k)+")]"),["food",true],"it opens Food, and is kept as seen today");
  await tapTab(page,"train");await pause(page,400);
  eq(await page.$$eval('#app [data-foodnote="'+k+'"]',a=>a.length),0,"gone from Training");
/* At a set hour on a set training day, as the food tests beside it: run just after
   midnight, nothing is behind yet and the day has no food line to test. */
},{db:seedFuel(),init:clockAtTime(2026,11,17,16,30)});
await test("The timed food note can be hidden for today (owner, 24 Nov): its × on Training or Food takes it off both, with Undo; what is behind for the hour stays; tomorrow it is back",async page=>{
  let f=await fuelOf(page);
  eq(f.kinds[0],"before","the before-training note, to begin with");
  await tapTab(page,"train");await pause(page,400);
  const bx=await page.$eval('#app .tdc-fuel-x',b=>{const r=b.getBoundingClientRect();return [r.width,r.height,!!b.closest(".tdc-fuel")];});
  eq([bx[0]>=44,bx[1]>=44,bx[2]],[true,true,false],"Training's × is a 44-px button of its own, not inside the line that opens Food");
  await page.tap('#app .tdc-fuel-x');await pause(page,500);
  f=await fuelOf(page);
  const row=await page.$eval('#app .tdc-fuelw',e=>[e.dataset.k,!!e.querySelector(".tdc-fuel-x")]);
  eq([f.kinds,row,await ev(page,"S.fuelHide")],[["behind"],["fuel:behind",false],await page.evaluate(async()=>(await import("/js/util.js")).today())],
    "gone from Training; what is behind for the hour stays, with no × (it is today's food, not a note); kept as today's date");
  await page.tap('.toast-undo');await pause(page,500);
  eq((await fuelOf(page)).kinds[0],"before","Undo: back");
  await tapTab(page,"food");await pause(page,400);
  await page.tap('#app .ffuel-x');await pause(page,500);
  eq([(await fuelOf(page)).kinds.includes("before"),await page.$$eval('#app .ffuel-l',a=>a.length)],[false,0],"Food's × hides it too");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.fuelHide="2026-11-16";(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq((await fuelOf(page)).kinds[0],"before","hidden yesterday: back today");
},{db:seedFuel(),init:clockAtTime(2026,11,17,16,30)});
await test("Food and training as one plan (WP-5): after finishing, the finish page, Food and the Today card read one after-training sentence, and the targets are what they were",async page=>{
  const g0=await ev(page,"JSON.stringify(S.goals)");
  await startWorkout(page);await pause(page,500);
  await page.fill('#in_w','60');await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  await finishEarly(page);await page.tap('[data-confirmok]');await pause(page,800);
  const f=await fuelOf(page);
  eq([f.state,f.kinds[0],f.line],["done","after","You trained\u00a0— 150\u00a0g of protein left today."],"just finished: after leads, with the protein left (nothing logged)");
  eq(await page.$eval('.wfin-now-t',e=>e.textContent),f.line,"the finish page says it");
  await page.tap('.wfin-done');await pause(page,500);
  eq(await page.$eval('#app .tdc-fuel-t',e=>e.textContent),f.line,"the Today card, now Done, says it");
  await tapTab(page,"food");await pause(page,500);
  /* Protein behind as well: Food says it once, in the behind section, not the after line too. */
  eq(await page.evaluate(()=>[!!document.querySelector('#app .ffuel .ffuel-l'),document.querySelector('#app .ffuel .fbody-h').textContent,document.querySelector('#app').innerText.indexOf("of protein left today")]),
    [false,"Your body needs more protein.",-1],"Food after training with protein behind: only the behind section");
  /* Protein on course: the after note leads Food, its figure the person's own. */
  await page.evaluate(async()=>{const st=await import("/js/state.js"),U=await import("/js/util.js");
    st.dayRec(U.today()).meals.Lunch={done:true,items:[{n:"Chicken",fid:"xc",grams:400,label:"400 g",kcal:1300,p:130,c:150,f:30}]};st.saveDB();(await import("/js/ui/render.js")).render();});await pause(page,400);
  const f2=await fuelOf(page);
  eq(await page.evaluate(()=>{const l=document.querySelector('#app .ffuel .ffuel-l');return l&&[l.dataset.k,l.querySelector('.ffuel-h').textContent,!!l.querySelector('.ffuel-src')];}),
    ["fuel:after",f2.line,false],"protein on course: Food leads with the after line");
  eq(await ev(page,"JSON.stringify(S.goals)"),g0,"no change to S.goals: targets equal before and after a training day");
  eq(await ev(page,"S.goals.kcal")+"|"+(await page.$eval('.fs-plate',e=>/of 2,500 kcal/.test(e.getAttribute("aria-label")))),"2500|true","the plate's target is the plan's");
},{db:seedFuel(),init:clockAtTime(2026,11,17,17,40),prefs:{autorest:false}});
await test("Food and training as one plan (WP-5): a rest day says so with the plain targets on Food (not at the Today card's foot, which already says Rest day), and no timed note",async page=>{
  const f=await fuelOf(page);
  eq([f.state,f.kinds.indexOf("before"),f.kinds.indexOf("after"),f.line],["rest",-1,-1,"Rest day\u00a0— the same targets: 2,500\u00a0kcal and 150\u00a0g of protein."],"rest: the plain targets");
  await tapTab(page,"train");await pause(page,400);
  eq(await page.evaluate(()=>[!!document.querySelector('#app .tdc-fuel[data-k="fuel:rest"]'),document.querySelector('#app [data-k="today"]').innerText.indexOf("the same targets")]),[false,-1],"not on the Today card");
  await tapTab(page,"food");await pause(page,400);
  eq(await page.$eval('#app .ffuel .ffuel-h',e=>e.textContent),f.line,"and on Food");
},{db:seedFuel({rest:true}),init:clockAtTime(2026,11,17,16,30)});
await test("Food and training as one plan (WP-5): the coach's answer on eating before training says today's sentence, the one Food and the Today card say",async page=>{
  const f=await fuelOf(page);
  await openChat(page);
  const a=await chatAsk(page,"what should I eat before my workout today?");
  if(a.a.indexOf(f.line)<0)throw new Error("the coach does not say today's line ("+f.line+"): "+a.a);
  if(!/400 to 600 ml/.test(a.a))throw new Error("the textbook's answer is gone: "+a.a);
},{db:seedFuel(),init:clockAtTime(2026,11,17,16,30)});
await test("Food and training as one plan (WP-5): the ring's caption says the calorie finding in five words with its one-tap fix, and the fix clears it",async page=>{
  if(!(await ev(page,"(async()=>{const H=await import('/js/engine/head.js');return H.headNow().queue.some(s=>s.id==='kcal-down'&&s.pri>=60);})()")))throw new Error("the seed has no kcal-down");
  await tapTab(page,"food");await pause(page,400);
  const r=await page.evaluate(()=>{const c=document.querySelector('.fs-home .fring-sig');return c&&[c.dataset.k,c.querySelector('.fring-sig-t').textContent,c.querySelector('[data-pcfix]').dataset.pcfix,c.querySelector('[data-pcfix]').textContent];});
  if(!r)throw new Error("no caption under the ring");
  eq(r.slice(0,3),["ring:kcal-down","Too little to build muscle","kcal-down"],"the finding, in five words, with its own fix");
  if(!/^Use [\d,]+ kcal$/.test(r[3]))throw new Error("the button is not the finding's: "+r[3]);
  const want=+r[3].replace(/[^\d]/g,"");
  await page.tap('.fring-sig [data-pcfix]');await pause(page,600);
  eq(await ev(page,"S.goals.kcal"),want,"the tap uses the suggested calories");
  eq(await page.$$eval('.fring-sig',a=>a.length),0,"and the caption is gone");
},{});
await test("Food and training as one plan (WP-5): in Arabic the fuel card and the Today card's line are translated, right to left, figures in .num",async page=>{
  await tapTab(page,"train");await pause(page,400);
  const c=await page.$eval('#app .tdc-fuel',e=>({t:e.innerText,n:[...e.querySelectorAll('.num')].map(x=>x.textContent),dir:getComputedStyle(e).direction}));
  if(/[A-Za-z]{2,}/.test(c.t))throw new Error("English on the Today card's food line: "+c.t);
  eq([c.n,c.dir],[["18:00"],"rtl"],"the time in .num, right to left");
  await tapTab(page,"food");await pause(page,400);
  const f=await page.$eval('#app .ffuel',e=>({t:e.innerText,h:e.querySelector('.ffuel-h').textContent}));
  if(/[A-Za-z]{2,}/.test(f.t))throw new Error("English in the fuel card: "+f.t);
  eq(f.h,c.t.trim(),"the same sentence on both, in Arabic");
},{db:seedFuel(),init:clockAtTime(2026,11,17,16,30),prefs:{lang:"ar"}});
/* WP-6, the first run. A new person: nothing in the profile, nothing logged. */
const newbie=()=>({v:2,onboarded:false,prefs:{sound:false,splash:false,anim:false,haptic:false,lang:"en"},sessions:[],body:[]});
const navHidden=page=>page.evaluate(()=>{const n=document.getElementById("nav");return getComputedStyle(n).visibility==="hidden"&&!document.querySelector("#cfab .cfab");});
await test("First run (WP-6): three welcome cards that swipe, then Build my plan; no dock and no coach until the plan is used; the questions in three named steps; age left empty is said by the field, no toast; the keypad opens for Age; the plan is built a line per engine call",async page=>{
  eq(await page.$$eval('#app .wel-card h2',a=>a.map(e=>e.textContent)),["A program built for you, and rebuilt as you change",
    "Food that follows your goal — in Arabic or English, offline".replace(" "," "),"Everything stays on this phone"],"the three cards, one sentence each");
  eq(await page.$$eval('#app .wel-card .art',a=>a.length),3,"each card a drawing in the app's line");
  eq(await navHidden(page),true,"no dock and no coach button on the welcome");
  eq([await page.$('#app .dhead'),await page.$('#app [data-asnext]')!==null,await page.$('#app [data-welimport]')!==null],[null,true,true],"Build my plan and I have a plan already under the cards, no header to go back by");
  /* A sideways swipe moves the cards, not the page or the tab: only the dot changes. */
  const nodes=await page.evaluate(()=>{window.__k=[...document.querySelectorAll("#app .wel-card")];return window.__k.length;});
  const tr=await page.$eval('#app .wel-track',e=>{const r=e.getBoundingClientRect();return [r.x+r.width*0.8,r.y+r.height/2];});
  const cdp=await page.context().newCDPSession(page);
  const touch=async(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y}]});
  await touch("touchStart",tr[0],tr[1]);for(let i=1;i<=8;i++){await touch("touchMove",tr[0]-i*30,tr[1]);await pause(page,16);}
  await touch("touchEnd",0,0);await pause(page,900);
  eq(await page.evaluate(()=>[...document.querySelectorAll("#app .wel-dots i")].map(d=>d.classList.contains("on"))),[false,true,false],"swiped to the second card");
  eq(await page.evaluate(()=>[...document.querySelectorAll("#app .wel-card")].every((c,i)=>c===window.__k[i])),true,"the cards were not redrawn");
  eq(await ev(page,"[V.assess,V.asd.step]"),[true,0],"still the welcome");
  await page.tap('#app [data-asnext]');await pause(page,300);
  eq(await ev(page,"[V.asd.step,S.prefs.welcomed]"),[1,"plan"],"Build my plan: the first question");
  eq(await page.$$eval('#app .as-steps li',a=>a.map(e=>[e.textContent,e.className])),[["You","on"],["Your week",""],["Your body",""]],"three named steps, the first on");
  eq([await page.$('#app .dhead [data-back]'),await navHidden(page)],[null,true],"no back arrow, no dock on question 1");
  await page.tap('#app [data-asback]');await pause(page,300);
  eq(await ev(page,"V.asd.step"),0,"Back on question 1 returns to the welcome");
  if(!(await page.$('#app .wel')))throw new Error("no welcome after Back");
  await page.tap('#app [data-asnext]');await pause(page,300);
  /* 3.92: what Bunyan is for, then sex with age. */
  eq(await asAt(page),"use","the first question: what Bunyan is for");
  await page.tap('#app [data-asnext]');await pause(page,300);
  eq(await asAt(page),"sex","then sex, with age");
  /* The keypad, for Age. */
  await page.tap('#as_age');await pause(page,500);
  eq(await page.evaluate(()=>[!!document.querySelector(".kpad.on"),document.getElementById("as_age").getAttribute("inputmode")]),[true,"none"],"the app's keypad opens for Age, not the phone's keyboard");
  await page.tap('.kpad [data-kp="done"]');await pause(page,400);
  await page.tap('#app [data-asnext]');await pause(page,300);
  eq(await asAt(page),"sex","age empty: no next");
  const msg=await page.evaluate(()=>{const m=document.getElementById("as_err"),g=document.querySelector("#app .as-in").getBoundingClientRect(),r=m.getBoundingClientRect();
    return [m.textContent,m.getAttribute("aria-live"),document.getElementById("as_age").getAttribute("aria-invalid"),Math.round(r.top-g.bottom)<=24,!!document.querySelector(".toast")];});
  eq(msg,["Age: 13 to 95.","polite","true",true,false],"the message under the field, polite; Age marked; no toast");
  await page.fill('#as_age','31');await pause(page,150);
  eq(await page.evaluate(()=>[document.getElementById("as_err").textContent,document.getElementById("as_age").getAttribute("aria-invalid")]),["",null],"typed: the mark and the message go");
  await page.tap('.kpad [data-kp="done"]').catch(()=>{});await pause(page,300);
  await page.tap('#app [data-asnext]');await pause(page,250);
  await page.fill('#as_height','178');await page.tap('.kpad [data-kp="done"]').catch(()=>{});await pause(page,300);
  await page.tap('#app [data-asnext]');await pause(page,250);
  await page.fill('#as_weight','84');await page.tap('.kpad [data-kp="done"]').catch(()=>{});await pause(page,300);
  await page.tap('#app [data-asnext]');await pause(page,250);
  eq(await page.$eval('#app .as-steps li.on',e=>e.textContent),"You","the goal is still You");
  await asTo(page,"stress");
  eq(await page.$eval('#app .as-steps li.on',e=>e.textContent),"Your body","the last question: Your body");
  /* The reveal: each line goes in as its call returns; the plan after the last. */
  await page.evaluate(()=>{window.__b=[];new MutationObserver(()=>{const l=document.querySelectorAll("#app .asb-l li");
    if(l.length&&l.length!==(window.__b[window.__b.length-1]||{}).n)window.__b.push({n:l.length,t:performance.now(),txt:l[l.length-1].textContent});
    if(document.querySelector("#app [data-asuse]")&&!window.__done)window.__done=performance.now();}).observe(document.getElementById("app"),{childList:true,subtree:true});window.__t0=performance.now();});
  await page.tap('#app [data-asnext]');
  for(let i=0;i<40&&!(await page.$('#app [data-asuse]'));i++)await pause(page,150);
  const b=await page.evaluate(()=>({b:window.__b.map(x=>Object.assign(x,{t:x.t-window.__t0})),done:window.__done-window.__t0}));
  eq(b.b.map(x=>[x.n,x.txt]),[[1,"Choosing your split…"],[2,"Setting your weekly sets…"],[3,"Working out your calories…"],[4,"Putting your meals together…"]],"a line per engine call, in order");
  if(!(b.done>1400&&b.done<3200))throw new Error("the build screen should last 1.5–2.5 s, took "+Math.round(b.done));
  eq(b.b.length===4&&b.b[3].t<b.done,true,"the plan only after the last line");
  eq(await ev(page,"[!!(V.asd.building),S.onboarded]"),[false,false],"the plan shown, nothing used yet");
  eq(await navHidden(page),true,"no dock until the plan is used");
  await page.tap('#app [data-asuse]');await pause(page,600);
  eq([await ev(page,"S.onboarded"),await page.evaluate(()=>getComputedStyle(document.getElementById("nav")).visibility),!!(await page.$("#cfab .cfab"))],[true,"visible",true],"used: the dock and the coach come back");
  eq(await ev(page,"[S.profile.age,S.profile.weight,S.body.length]"),[31,84,1],"the answers are the profile; the weight typed is the first weigh-in");
},{db:newbie()});
await test("First run in Arabic: the welcome switches language in place, the cards, steps and the message under the fields in Egyptian Arabic, right to left",async page=>{
  await page.tap('#app [data-setlang="ar"]');await pause(page,500);
  eq(await page.evaluate(()=>[document.documentElement.dir,document.querySelector('#app [data-setlang="ar"]').getAttribute("aria-pressed")]),["rtl","true"],"Arabic, from the welcome");
  const latin=async()=>page.evaluate(()=>{const c=document.getElementById("app").cloneNode(true);c.querySelectorAll('[lang="en"],.num,bdi').forEach(e=>e.remove());return (c.textContent.match(/[A-Za-z]{2,}/g)||[]);});
  eq(await latin(),[],"no English on the welcome but the language's own name");
  eq(await page.$$eval('#app .wel-card h2',a=>a[1].textContent.indexOf("بالعربي")>=0),true,"the second card in Arabic");
  await page.tap('#app [data-asnext]');await pause(page,300);
  eq(await page.$$eval('#app .as-steps li',a=>a.map(e=>e.textContent)),["أنت","أسبوعك","جسمك"],"the three steps");
  eq(await latin(),[],"no English on what Bunyan is for");
  await page.tap('#app [data-asnext]');await pause(page,300);
  await page.tap('#app [data-asnext]');await pause(page,300);
  eq(await page.$eval('#as_err',e=>e.textContent.length>0&&!/[A-Za-z]/.test(e.textContent)),true,"the message in Arabic");
  eq(await latin(),[],"no English on the first question");
},{db:newbie()});
await test("First run: I have a plan already opens the copy-in and lands on Training; the Today card's Build my plan line has a quiet Not now that sets it aside for a week, changing only the card; the assessment from Coach skips the welcome",async page=>{
  await page.tap('#app [data-welimport]');await pause(page,600);
  eq(await ev(page,"[V.assess,V.tab,V.sheet,S.prefs.welcomed]"),[false,"train","timport","import"],"the copy-in sheet over Training");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,500);
  eq(await page.evaluate(()=>getComputedStyle(document.getElementById("nav")).visibility),"visible","the dock is there on Training");
  if(!(await page.$('#app [data-k="today"] [data-k="lead:setup"] [data-setuplater]')))throw new Error("no Not now on the assessment line");
  await page.evaluate(()=>{window.__keep=[...document.querySelectorAll("#app > *")].filter(e=>!e.matches('[data-k="today"]'));});
  await page.tap('#app [data-setuplater]');await pause(page,400);
  eq(await page.evaluate(()=>[!!document.querySelector('#app [data-k="lead:setup"]'),window.__keep.every(e=>e.isConnected)]),[false,true],"the line set aside; nothing outside the card redrawn");
  const wk=await page.evaluate(async()=>{const U=await import("/js/util.js"),D=await import("/js/engine/dayplan.js");return D.addDaysISO(U.today(),7);});
  eq(await ev(page,"S.setupLater"),wk,"for a week");
  await page.reload();await pause(page,1200);
  eq(await ev(page,"[!!V.assess,V.tab]"),[false,"train"],"reopened: Training, not the welcome");
  await tapTab(page,"coach");await pause(page,400);
  await page.tap('#app [data-setup]');await pause(page,400);
  eq([await ev(page,"V.asd.step"),!!(await page.$('#app .dhead [data-asback]')),!!(await page.$('#app .wel'))],[1,true,false],"from Coach: the first question, with the way back, no welcome again");
},{db:newbie(),init:clockAt(2026,11,5)});
await test("Coach chat on demand (WP-9): the first screen does not load the chat; opening the coach or tapping a question chip before it is in waits for it once, then works",async page=>{
  eq(await page.evaluate(()=>performance.getEntriesByType("resource").some(x=>/views\/chat\.js/.test(x.name))),false,"the first screen did not fetch the chat");
  await page.tap("#cfab .cfab");await pause(page,1500);
  eq(await page.evaluate(()=>[!!document.querySelector("#cpanel .cp"),document.querySelectorAll("#cpanel .cp-chip").length>0]),[true,true],"the panel opened, with its question chips");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.coach=null;V.tab="coach";(await import("/js/ui/render.js")).render();});await pause(page,600);
  await page.tap("#app .cask [data-chatq]");await pause(page,1500);
  eq(await page.evaluate(()=>document.querySelectorAll("#cpanel .chat-a").length>0),true,"a chip on the Coach page asked and was answered");
},{init:()=>{window.requestIdleCallback=()=>0;}});
/* WP-9's budget: what a first launch fetches before the first screen, the cache empty and
   the idle work (the chat, the Arabic table for an English app) held back. Set 10% above
   what WP-9 reached (18 Nov, v287: 193 requests, 3,243 KB in English), so it fails only on
   a regression; lower it when a step makes the start lighter. */
const BUDGET={n:212,kb:3570};
await test("One verdict on the goal weight (4.03): Coach's road and Progress say the same, with the same pace, whatever the scale does; behind, only Coach offers the change; too fast is always said",async(page,env)=>{
  const at=async(rate,lang)=>{await page.evaluate(async([rate,lang])=>{const st=await import("/js/state.js"),S=st.S,iso=d=>new Date(Date.now()-d*864e5).toISOString().slice(0,10);
      S.prefs.lang=lang;await (await import("/js/i18n/dict.js")).loadArabic();Object.assign(S.profile,{goal:"lose",weight:80,goalW:76,goalW0:82,goalWd:iso(42)});delete S.profile.goalEta;S.goals.kcal=2050;
      S.body=[];for(let i=42;i>=0;i-=3)S.body.push({date:iso(i),weight:+(80-i/7*rate).toFixed(2)});st.saveDB();
      const V=(await import("/js/ui/view.js")).V;V.tab="coach";(await import("/js/ui/render.js")).render();},[rate,lang]);await pause(page,250);
    const c=await page.$eval(".road .pgchip",e=>e.textContent);
    await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="progress";V.ptab="overview";(await import("/js/ui/render.js")).render();});await pause(page,250);
    return [c].concat(await page.$eval(".pnl:first-child",e=>[e.querySelector(".pgchip").textContent,!!e.querySelector(".pgadj")]));};
  const out={};for(const [k,r] of [["behind",-.08],["away",.3],["rapid",-1.1],["good",-.65]]){const x=await at(r,"en");eq(x[1],x[0],k+": one word on both pages");out[k]=[x[0],x[2]];}
  eq(out,{behind:["Behind",false],away:["Going the other way",false],rapid:["Faster than planned",true],good:["On the road",false]},"and the right one");
  const ar=await at(-.08,"ar");eq([ar[0],ar[1]],["متأخر","متأخر"],"in Arabic too");
});
await test("Lighter start (WP-9): a first launch fetches at most "+BUDGET.n+" files and "+BUDGET.kb+" KB before the first screen",async page=>{
  await page.waitForFunction(()=>document.querySelector("#app .tdc, #app .tsec-h"),null,{timeout:15000});
  const r=await page.evaluate(()=>{const e=performance.getEntriesByType("resource");
    return {n:e.length,kb:Math.round(e.reduce((a,x)=>a+(x.encodedBodySize||0),0)/1024),
      top:e.slice().sort((a,b)=>(b.encodedBodySize||0)-(a.encodedBodySize||0)).slice(0,5).map(x=>x.name.split("/").pop()+" "+Math.round((x.encodedBodySize||0)/1024)+" KB")};});
  console.log("    start: "+r.n+" files, "+r.kb+" KB; largest "+r.top.join(", "));
  if(r.n>BUDGET.n||r.kb>BUDGET.kb)throw new Error("over budget: "+r.n+" files, "+r.kb+" KB (at most "+BUDGET.n+", "+BUDGET.kb+"); largest "+r.top.join(", "));
},{counts:true,init:()=>{window.requestIdleCallback=()=>0;}});
await test("Coach command, fit (C-5a): \"I have 20 minutes, only dumbbells\" shows today's session cut and swapped, starts it like that with a tap, keeps the planned sets on each stand-in, leaves the program as it was, and Undo ends it; Arabic the same",async page=>{
  const ask=q=>page.evaluate(async q=>{const c=await import("/js/ui/views/chat.js");const V=(await import("/js/ui/view.js")).V;
    const m=c.ask(q);V.coach="full";(await import("/js/ui/render.js")).render();return {at:m.at,ag:m.ag&&{act:m.ag.act,p:m.ag.p}};},q);
  const prog0=await ev(page,"JSON.stringify(S.splits||S.programs||null)");
  const m=await ask("I have 20 minutes, only dumbbells");
  eq(m.ag&&m.ag.act,"session.fit","a change to tap, not only a guide");
  eq(Object.values(m.ag.p.swap).every(n=>!/Barbell|Cable|Machine|Lat Pulldown/.test(n)),true,"each stand-in uses the kit said");
  await pause(page,400);
  await page.tap('#cpanel [data-agok="'+m.at+'"]');await pause(page,700);
  const live=await ev(page,"S.active&&S.active.entries.map(e=>[e.name,e.planned.sets,e.planned.lo,e.planned.hi])");
  eq(live.map(x=>x[0]),m.ag.p.keep.map(n=>m.ag.p.swap[n]||n),"the workout is the kept exercises, each stand-in in its place");
  eq(live.every(x=>x[1]>0&&x[2]>0&&x[3]>=x[2]),true,"each keeps a planned dose");
  eq(await ev(page,"JSON.stringify(S.splits||S.programs||null)"),prog0,"the program is as it was");
  await page.tap('#cpanel [data-agundo="'+m.at+'"]');await pause(page,700);
  eq(await ev(page,"S.active"),null,"Undo: no workout");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="ar";});
  const a=await ask("عندي 20 دقيقة ودمبل بس");
  eq(a.ag&&a.ag.act,"session.fit","in Arabic too");
});
await test("Coach command, leave out (C-5a): \"I don't like lunges\" leaves every lunge out of new plans, swaps the one in the program for a stand-in that isn't a lunge, Undo puts both back; Favourites lists them with Put back, which takes only its row; the list survives a restart; Arabic the same",async page=>{
  const ask=q=>page.evaluate(async q=>{const c=await import("/js/ui/views/chat.js");const V=(await import("/js/ui/view.js")).V;
    const m=c.ask(q);V.coach="full";(await import("/js/ui/render.js")).render();return {at:m.at,ag:m.ag&&{act:m.ag.act,p:m.ag.p}};},q);
  await page.evaluate(async()=>{const st=await import("/js/state.js"),Sp=await import("/js/data/splits.js");
    const d=st.split().days.filter(x=>x.ex.length)[0];d.ex.push(Sp.ex("Dumbbell Lunges",3,10,12));st.S.skip=[];st.saveDB();});
  const prog0=await ev(page,"JSON.stringify(S.programs)");
  const last=()=>ev(page,"(m=>({at:m.at,ag:m.ag&&{s:m.ag.s,act:m.ag.act,p:m.ag.p}}))(S.chat[S.chat.length-1])");
  const choose=async(q,i)=>{const m0=await ask(q);await pause(page,400);
    if(!m0.ag||m0.ag.act!=="exercise.avoid")return m0;
    if(m0.ag.p&&m0.ag.p.only===undefined&&m0.ag.p.key){await page.tap('#cpanel [data-agpick="'+m0.at+'|'+i+'"]');await pause(page,500);return last();}
    return m0;};
  const m0=await ask("I don't like lunges");
  const asked=await page.$$eval('#cpanel .ag-opt .ag-ol',a=>a.map(e=>e.textContent));
  eq([m0.ag&&m0.ag.act,asked.length,/^All \d+ lunges$/.test(asked[0])],["exercise.avoid",2,true],"all of them, or only the one: "+JSON.stringify(asked));
  await page.tap('#cpanel [data-agpick="'+m0.at+'|1"]');await pause(page,500);
  const one=await last();
  eq([one.ag&&one.ag.s,one.ag&&one.ag.p.names],["confirm",["Dumbbell Lunges"]],"only this one: just the one");
  const m=await choose("I don't like lunges",0);
  eq([m.ag&&m.ag.s,m.ag&&m.ag.act],["confirm","exercise.avoid"],"all: a change to tap");
  eq(m.ag.p.names.length>5&&m.ag.p.names.every(n=>/lunge/i.test(n)),true,"every lunge, and only lunges: "+m.ag.p.names.join(", "));
  eq(m.ag.p.sw.length,1,"the one in the program is swapped");
  eq(m.ag.p.sw[0].from==="Dumbbell Lunges"&&!/lunge/i.test(m.ag.p.sw[0].to),true,"for a stand-in that isn't a lunge: "+m.ag.p.sw[0].to);
  await pause(page,400);
  await page.tap('#cpanel [data-agok="'+m.at+'"]');await pause(page,700);
  eq(await ev(page,"S.skip.length"),m.ag.p.names.length,"on the leave-out list");
  eq(await ev(page,"JSON.stringify(S.programs).indexOf('Dumbbell Lunges')<0&&JSON.stringify(S.programs).indexOf("+JSON.stringify(JSON.stringify(m.ag.p.sw[0].to)).slice(1,-1).replace(/^/,"'").replace(/$/,"'")+")>=0"),true,"the program has the stand-in");
  await page.tap('#cpanel [data-agundo="'+m.at+'"]');await pause(page,700);
  eq([await ev(page,"S.skip.length"),await ev(page,"JSON.stringify(S.programs)")===prog0],[0,true],"Undo: the list and the program as they were");
  const m2=await choose("I don't like lunges",0);
  await page.tap('#cpanel [data-agok="'+m2.at+'"]');await pause(page,700);
  const again=await ask("I don't like lunges");
  eq(again.ag&&again.ag.act||null,null,"said again: already left out, nothing to tap");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.coach=null;V.tab="train";V.train="favs";(await import("/js/ui/render.js")).render();});
  await pause(page,500);
  const rows=await page.$$eval('#app [data-skiprow]',a=>a.length);
  eq(rows,m2.ag.p.names.length,"Favourites lists each left out");
  await page.evaluate(()=>{document.getElementById("leftout").dataset.mark="1";});
  const first=await page.getAttribute('#app [data-unskip]','data-unskip');
  await page.tap('#app [data-unskip]');await pause(page,400);
  eq([await page.$$eval('#app [data-skiprow]',a=>a.length),await ev(page,"S.skip.indexOf("+JSON.stringify(first)+")"),await page.getAttribute('#leftout','data-mark')],[rows-1,-1,"1"],"Put back: off the list, only its row gone, the page not redrawn");
  const kept=await page.evaluate(async()=>{const st=await import("/js/state.js");st.saveDB();st.initState();return st.S.skip.length;});
  eq(kept,rows-1,"the list survives a restart");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="ar";});
  const a=await choose("متدينيش بيربي تاني ابدا",0);
  eq(a.ag&&a.ag.act,"exercise.avoid","in Arabic too");
  eq(a.ag.p.names.every(n=>/burpee/i.test(n)),true,"burpees: "+a.ag.p.names.join(", "));
});
await test("Coach live reading (C-4a): typing \"swap bench for dumbbells today\" shows swap · the bench · today before sending; a chip's alternative rewrites the field; nonsense shows no chips and the three nearest questions, and still sends; Arabic the same",async page=>{
  await page.evaluate(async()=>{await (await import("/js/ui/chatload.js")).loadChat();const V=(await import("/js/ui/view.js")).V;V.coach="full";(await import("/js/ui/render.js")).render();});
  await pause(page,500);
  const chips=async()=>page.$$eval('#chatread [data-readchip]',a=>a.map(b=>[b.getAttribute("data-rk"),b.textContent]));
  eq(await page.getAttribute('#chatq','placeholder'),"Tell the coach what you need","the field's label");
  await page.fill('#chatq',"swap bench for dumbbells today");await pause(page,400);
  const c=await chips();
  eq(c.map(x=>x[0]),["act","thing","when"],"three chips: "+JSON.stringify(c));
  eq([c[0][1],/Bench Press/.test(c[1][1]),c[2][1]],["Swap",true,"Today"],"with those meanings");
  eq(await ev(page,"(S.chat||[]).length"),0,"nothing sent yet");
  await page.tap('#chatread [data-rk="when"]');await pause(page,200);
  const alts=await page.$$eval('#chatread .rd-alt',a=>a.map(b=>b.textContent));
  eq(alts.includes("Tomorrow"),true,"the day's alternatives: "+JSON.stringify(alts));
  await page.tap('#chatread .rd-alt:has-text("Tomorrow")');await pause(page,300);
  eq(await page.inputValue('#chatq'),"swap bench for dumbbells tomorrow","the alternative rewrites the field");
  eq((await chips())[2][1],"Tomorrow","and is read again");
  await page.tap('#chatread [data-rk="act"]');await pause(page,200);
  eq((await page.$$('#chatread .rd-alt')).length>0,true,"the act's alternatives");
  await page.tap('#chatread [data-rk="thing"]');await pause(page,200);
  const other=await page.textContent('#chatread .rd-alt');
  await page.tap('#chatread .rd-alt');await pause(page,300);
  eq((await chips())[1][1],other,"another exercise: the field names it, and it is read as that one");
  await page.fill('#chatq',"asdfgh qwerty zxcv");await pause(page,400);
  eq([(await chips()).length,(await page.$$('#chatread .rd-near')).length],[0,3],"nonsense: no chips, three nearest questions");
  await page.press('#chatq','Enter');await pause(page,700);
  eq([await ev(page,"(S.chat||[]).length>0"),await page.inputValue('#chatq'),await page.isHidden('#chatread')],[true,"",true],"Send still works, and the reading clears");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="ar";const d=await import("/js/i18n/dict.js");if(d.loadArabic)await d.loadArabic();(await import("/js/ui/render.js")).render();});
  await pause(page,400);
  await page.fill('#chatq',"بدل البنش بدمبل النهارده");await pause(page,400);
  const ca=await chips();
  eq([ca.map(x=>x[0]).join(","),ca[2]&&ca[2][1]],["act,thing,when","اليوم"],"in Arabic too: "+JSON.stringify(ca));
});
await test("Coach, the owner's own questions (19 Nov): today swapped for a rest day; one of today's exercises made simpler; how are you; a reply left thinking; a sugar craving; no egg today. Arabic the same",async page=>{
  const ask=q=>page.evaluate(async q=>{const c=await (await import("/js/ui/chatload.js")).loadChat();const V=(await import("/js/ui/view.js")).V;
    const m=c.ask(q);V.coach="full";(await import("/js/ui/render.js")).render();
    const d=document.createElement("div");d.innerHTML=c.bubble(m,true);
    return {at:m.at,id:m.id,ag:m.ag&&{s:m.ag.s,act:m.ag.act,p:m.ag.p,opts:(m.ag.opts||[]).map(o=>o.v)},text:d.textContent.replace(/\s+/g," ")};},q);
  await page.evaluate(async()=>{const N=await import("/js/engine/nutrition.js");await new Promise(r=>N.loadFoods(r));});
  const r1=await ask("Can you swap today's training with a rest day");
  eq([r1.id,r1.ag&&r1.ag.act],["app","sched.skip"],"a rest day, not an exercise called “todays training”: "+r1.text.slice(0,160));
  const r2=await ask("Can you switch one of exercises today to a simpler one?");
  eq([r2.ag&&r2.ag.s,r2.ag&&r2.ag.act,r2.ag&&r2.ag.opts.length>0],["pick","ex.easier",true],"which of today's: "+r2.text.slice(0,200));
  await pause(page,300);
  await page.tap('#cpanel [data-agpick="'+r2.at+'|0"]');await pause(page,500);
  const cf=await ev(page,"(m=>({at:m.at,ag:m.ag&&{s:m.ag.s,act:m.ag.act,p:m.ag.p}}))(S.chat[S.chat.length-1])");
  eq([cf.ag.s,cf.ag.act,Object.keys(cf.ag.p.swap)],["confirm","session.fit",[r2.ag.opts[0]]],"then the easier one, today only");
  const ez=cf.ag.p.swap[r2.ag.opts[0]];
  await page.tap('#cpanel [data-agok="'+cf.at+'"]');await pause(page,700);
  eq(await ev(page,"S.active&&S.active.entries.map(e=>e.name).indexOf("+JSON.stringify(ez)+")>=0"),true,"the workout starts with "+ez);
  await page.tap('#cpanel [data-agundo="'+cf.at+'"]');await pause(page,500);
  const r3=await ask("How are you?");
  eq([r3.id,/Good, thanks/.test(r3.text)],["hello",true],"a greeting answered, never left to the model: "+r3.text.slice(0,120));
  const stale=await page.evaluate(async()=>{const st=await import("/js/state.js"),c=(await import("/js/ui/chatload.js")).chat();
    st.S.chat=(st.S.chat||[]).concat([{q:"x",id:"smart",at:Date.now()-120000,b:[{p:""}],acts:[],lang:"en",pending:true}]);
    c.pruneChat();const m=st.S.chat[st.S.chat.length-1];return [m.pending,m.b[0].p];});
  eq([stale[0],/couldn't answer/.test(stale[1])],[false,true],"a reply left thinking from before is settled, not “Thinking…” for good");
  /* The crash loop (owner, 19 Nov): the phone closed the app while the model worked, and
     every start loaded it again. A mark left from that: paused at boot, not loaded. */
  const guard=await page.evaluate(async()=>{const st=await import("/js/state.js"),sc=await import("/js/ui/smartcoach.js");
    st.S.prefs.smart={on:true,size:"small",busy:{what:"answer",at:Date.now()}};
    st.S.chat=(st.S.chat||[]).concat([{q:"y",id:"smart",at:Date.now(),b:[{p:""}],acts:[],lang:"en",pending:true}]);
    sc.boot();await new Promise(r=>setTimeout(r,1800));
    const m=st.S.chat[st.S.chat.length-1];
    return [st.S.prefs.smart.paused,st.S.prefs.smart.busy,sc.state().st,sc.isReady(),m.pending];});
  eq(guard,[true,null,"paused",false,false],"after a crash mid-answer: paused, nothing loading, the answer settled");
  const r4=await ask("What to eat now, I am craving sugar right now?");
  eq([r4.id,/kcal left today/.test(r4.text),/Banana|Apple|Dates|Grapes/.test(r4.text)],["crave",true,true],"something sweet that fits: "+r4.text.slice(0,200));
  await page.evaluate(async()=>{const N=await import("/js/engine/nutrition.js"),MP=await import("/js/engine/mealplan.js"),st=await import("/js/state.js");
    const egg=N.searchFoods("Eggs",1)[0].f,bread=N.searchFoods("Baladi bread",1)[0].f;
    st.S.mealSlots=[{id:"breakfast",plan:[MP.itemOf({f:egg,g:100}),MP.itemOf({f:bread,g:90})]},{id:"lunch"},{id:"dinner"}];st.saveDB();});
  const r5=await ask("Yeah, but I don't feel like eating egg now");
  eq([r5.id,r5.ag&&r5.ag.act,/Instead of Eggs/.test(r5.text),/Egg Whites|Egg,/.test(r5.text.split("Tap one")[1]||"")],["swap","meal.swap",true,false],"the planned eggs swapped, no egg among the stand-ins: "+r5.text.slice(0,240));
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="ar";const d=await import("/js/i18n/dict.js");if(d.loadArabic)await d.loadArabic();});
  const a1=await ask("خلي النهارده يوم راحه"),a2=await ask("عامل ايه"),a3=await ask("نفسي في حاجه حلوه"),a4=await ask("مش عايز بيض دلوقتي");
  eq([a1.ag&&a1.ag.act,a2.id,a3.id,a4.ag&&a4.ag.act],["sched.skip","hello","crave","meal.swap"],"in Arabic too");
});
await test("Coach command, swap in the program (C-5a): \"swap Leg Press for Goblet Squat\" shows the change, applies it on a tap keeping sets, reps and rest, and Undo puts the program back; Arabic the same",async page=>{
  const ask=q=>page.evaluate(async q=>{const c=await (await import("/js/ui/chatload.js")).loadChat();const V=(await import("/js/ui/view.js")).V;
    const m=c.ask(q);V.coach="full";(await import("/js/ui/render.js")).render();return {at:m.at,ag:m.ag&&{s:m.ag.s,act:m.ag.act,p:m.ag.p}};},q);
  const dose=()=>ev(page,"(()=>{for(const d of S.programs.flatMap(p=>p.days))for(const e of d.ex)if(e.name==='Leg Press'||e.name==='Goblet Squat')return [d.id,e.name,e.sets,e.lo,e.hi,e.rest];return null;})()");
  const prog0=await ev(page,"JSON.stringify(S.programs)"),d0=await dose();
  eq(d0&&d0[1],"Leg Press","the seeded program has Leg Press");
  const m=await ask("swap Leg Press for Goblet Squat");
  eq([m.ag&&m.ag.s,m.ag&&m.ag.act,m.ag&&m.ag.p.from,m.ag&&m.ag.p.name],["confirm","exercise.swap","Leg Press","Goblet Squat"],"the change shown first");
  eq(await ev(page,"JSON.stringify(S.programs)"),prog0,"nothing changed before the tap");
  await pause(page,300);
  await page.tap('#cpanel [data-agok="'+m.at+'"]');await pause(page,600);
  const d1=await dose();
  eq([d1[0],d1[1],d1[2],d1[3],d1[4],d1[5]],[d0[0],"Goblet Squat",d0[2],d0[3],d0[4],d0[5]],"swapped on the same day, sets, reps and rest kept");
  await page.tap('#cpanel [data-agundo="'+m.at+'"]');await pause(page,600);
  eq(await ev(page,"JSON.stringify(S.programs)"),prog0,"Undo: the program as it was");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="ar";});
  const a=await ask("بدل الليج بريس بجوبلت سكوات");
  eq([a.ag&&a.ag.act,a.ag&&a.ag.p.from,a.ag&&a.ag.p.name],["exercise.swap","Leg Press","Goblet Squat"],"in Arabic too");
});
await test("Coach conversations (C-7): 30 exchanges of two or three turns, English and Arabic — follow-ups that continue the last answer, a day moved by one, \"no wait, tomorrow\", corrections that decline a card or offer Undo, a pick then its change — each ends in the answer it should",async page=>{
  const CV=[[["best squat","and bench?"],"record","Bench Press"],[["best bench","what about deadlift?"],"record","Deadlift"],[["what did I eat yesterday","and the day before?"],"foodday","@ago:2"],[["what did I eat yesterday","and the day before?","and the day before?"],"foodday","@ago:3"],[["اكلت ايه امبارح","واليوم اللي قبله؟"],"foodday","@ago:2"],[["skip today","no wait, tomorrow"],"app","Tomorrow"],[["skip today","yes"],"tap:agok",""],[["skip today","no"],"tap:agno",""],[["add a glass of water","you're wrong"],"correction","Not done"],[["add a glass of water","!ok","you're wrong"],"correction","Undo"],[["add a glass of water","!ok","undo that"],"app","Undo"],[["what's my workout today","make it lighter"],"lighter","Easier exercises"],[["what's my workout today","make it lighter","make one of today's exercises easier"],"act:ex.easier",""],[["what should I eat now","something else"],"swap",""],[["What should I eat now?","Yeah, but I don't feel like eating egg now"],"swap",""],[["best squat","no, I meant front squat"],"record","Front Squat"],[["I don't like lunges","!pick1"],"act:exercise.avoid","Leave"],[["Can you switch one of exercises today to a simpler one?","!pick0"],"act:session.fit",""],[["swap Leg Press for Goblet Squat","no, for Hack Squat"],"act:exercise.swap","Hack Squat"],[["how much protein do I need","and carbs?"],"faq","Carbs"],[["How are you?","what should I eat now"],"eat",""],[["what's my workout today","and tomorrow?"],"tomorrow",""],[["خلي النهارده يوم راحه","لا استني، بكره"],"app","بكره"],[["عامل ايه","اكل ايه دلوقتي"],"eat",""],[["ايه احسن سكوات عملته","والبنش؟"],"record","بنش"],[["add 2 glasses of water","no, 3"],"act:water.add","750"],[["I have 20 minutes, only dumbbells","!ok","you're wrong"],"correction","Undo"],[["log 3000 steps","!ok","undo"],"app",""],[["what should I eat now","I'm craving sugar"],"crave","kcal left"],[["what did I eat today","and yesterday?"],"foodday","yesterday"]];
  const r=await page.evaluate(async CV=>{const c=await (await import("/js/ui/chatload.js")).loadChat();const st=await import("/js/state.js");const reg=await import("/js/ui/handlers/registry.js");
    const N=await import("/js/engine/nutrition.js");await new Promise(res=>N.loadFoods(res));
    const txt=m=>{if(!m||m.tap)return "";const d=document.createElement("div");d.innerHTML=c.bubble(m,true);return d.textContent.replace(/\s+/g," ");};
    const tap=D=>{const b=document.createElement("button");reg.dispatchTap(D,b,{target:b},{});};
    const out=[];const S0=JSON.stringify(st.S);
    for(const [turns,want,must] of CV){const fresh=JSON.parse(S0);Object.keys(st.S).forEach(k=>{if(!(k in fresh))delete st.S[k];});Object.assign(st.S,fresh);st.S.chat=[];let m=null,last=null;
      for(const q of turns){if(q==="!ok"){tap({agok:String(last.at)});continue;}
        if(q.startsWith("!pick")){tap({agpick:last.at+"|"+q.slice(5)});last=m=st.S.chat[st.S.chat.length-1];continue;}
        m=c.ask(q);if(m&&m.tap){tap(m.tap);}else last=m;}
      const got=m&&m.tap?"tap:"+Object.keys(m.tap)[0]:m&&m.ag&&m.ag.act&&want.startsWith("act:")?"act:"+m.ag.act:m&&m.id;
      /* "@ago:n": the day of the month n days back, as the answer names it (never a fixed date). */
      let mustS=must;if(/^@ago:\d$/.test(must||"")){const d=new Date();d.setDate(d.getDate()-(+must.slice(5)));mustS=" "+d.getDate();}
      const t=txt(m),ok=got===want&&(!mustS||t.indexOf(mustS)>=0);
      out.push((ok?"PASS ":"FAIL ")+turns.join(" | ")+" => "+got+(ok?"":"  want "+want+" "+must+" :: "+t.slice(0,180)));}
    return out;},CV);
  const bad=r.filter(x=>x.startsWith("FAIL"));if(bad.length)throw new Error(bad.length+" of "+r.length+" conversations fail:\n"+bad.join("\n"));
});
await test("What the coach remembers (C-7): Profile lists every fact, sore spot, travel mode and left-out exercises the coach keeps; Forget takes out only its row and the coach stops using it; empty, it says so; Arabic the same",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),cx=await import("/js/coach/context.js"),U=await import("/js/util.js");
    let r=cx.addFact(st.S.context,{kind:"schedule",text:"I train before work",by:"user"},{today:U.today()});st.S.context=r.store;
    r=cx.addFact(st.S.context,{kind:"preference",text:"No fish please",by:"user"},{today:U.today()});st.S.context=r.store;
    st.S.profile.limits=["knee"];const d=new Date();d.setDate(d.getDate()+5);st.S.travel={gear:["Bodyweight"],until:d.toISOString().slice(0,10)};st.S.skip=["Barbell Lunge"];st.saveDB();
    const V=(await import("/js/ui/view.js")).V;V.tab="profile";V.prof=true;(await import("/js/ui/render.js")).render();});
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.sheet="coachmem";(await import("/js/ui/render.js")).render();});
  await pause(page,500);
  const rows=await page.$$eval('#sheet [data-memrow]',a=>a.map(r=>r.getAttribute("data-memrow")));
  eq([rows.length,rows.filter(k=>k.startsWith("fact|")).length,rows.includes("limit|knee"),rows.includes("travel|1"),rows.includes("skip")],[5,2,true,true,true],"each kept thing listed: "+JSON.stringify(rows));
  eq(await page.evaluate(async()=>(await import("/js/ui/settings.js")).memCount()),5,"the Profile row's count");
  await page.evaluate(()=>{document.querySelector("#sheet [data-memlist]").dataset.mark="1";});
  await page.tap('#sheet [data-memdel^="fact|"]');await pause(page,300);
  eq([await page.$$eval('#sheet [data-memrow]',a=>a.length),await ev(page,"(S.context.items||[]).length"),await page.getAttribute('#sheet [data-memlist]','data-mark')],[4,1,"1"],"Forget: one fact gone from the store, only its row taken out");
  await page.tap('#sheet [data-memdel="limit|knee"]');await pause(page,300);
  await page.tap('#sheet [data-memdel="travel|1"]');await pause(page,300);
  await page.tap('#sheet [data-memdel^="fact|"]');await pause(page,300);
  eq([await ev(page,"(S.profile.limits||[]).length"),await ev(page,"!!S.travel"),await ev(page,"(S.context.items||[]).length"),await page.$$eval('#sheet [data-memrow]',a=>a.map(r=>r.getAttribute("data-memrow")))],[0,false,0,["skip"]],"sore spot, travel and the last fact forgotten; the left-out list stays, with its way to Favourites");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.skip=[];st.saveDB();const V=(await import("/js/ui/view.js")).V;V.sheet=null;(await import("/js/ui/render.js")).render();V.sheet="coachmem";(await import("/js/ui/render.js")).render();});
  await pause(page,400);
  eq(await page.isVisible('#sheet [data-memempty]'),true,"nothing kept: it says so");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="ar";const d=await import("/js/i18n/dict.js");if(d.loadArabic)await d.loadArabic();(await import("/js/ui/render.js")).render();});
  await pause(page,400);
  eq(/ما يتذكره الكوتش/.test(await page.textContent('#sheet')),true,"in Arabic");
});
await test("Coach why (C-6): each of the six decision kinds is answered with the rule and the numbers it used — the weight (the suggestion's own note and last best set), a lighter week (until when), readiness (a drained day), calories (Mifflin–St Jeor), an exercise (what it trains, the day, the program), today's day (the rotation); never a weigh-in; Arabic the same",async page=>{
  const ask=q=>page.evaluate(async q=>{const c=await (await import("/js/ui/chatload.js")).loadChat();const st=await import("/js/state.js");st.S.chat=[];
    const m=c.ask(q);const d=document.createElement("div");d.innerHTML=c.bubble(m,true);return {id:m.id,text:d.textContent.replace(/\s+/g," ")};},q);
  const has=(r,re,what)=>{if(!re.test(r.text))throw new Error(what+": "+r.text.slice(0,300));};
  const w=await ask("why did you raise my bench weight?");
  eq(w.id,"why","the weight: a why answer");has(w,/kg next/,"the weight suggested");has(w,/last session's best set: \d/,"the set it came from");
  const kc=await ask("why are my calories set like this?");has(kc,/Mifflin/,"calories: the formula named");
  const ch=await ask("why is Leg Press in my program?");
  eq(ch.id,"why","an exercise: a why answer");has(ch,/Leg Press is in .+ to train your quads/,"what it trains and the day");has(ch,/program/,"where it came from");
  const dy=await ask("why full body today?");eq(dy.id,"why","today's day");has(dy,/rotation|in your program/,"the program's rule for the day");
  const sq=await ask("why is the weight for squat 80 kg today?");
  eq(sq.id,"why","never a weigh-in");has(sq,/80 kg × 8|isn't in your program|kg next/,"the squat's own numbers");
  await page.evaluate(async()=>{const st=await import("/js/state.js"),U=await import("/js/util.js");const d=new Date();d.setDate(d.getDate()+3);
    st.S.deload={from:U.today(),until:d.toISOString().slice(0,10)};st.saveDB();});
  const lt=await ask("why is today lighter?");eq(lt.id,"why","a lighter day");has(lt,/lighter week/,"the lighter week");has(lt,/runs until/,"until when");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.deload=null;
    const A=await import("/js/ui/actions.js");const d=st.split().days.filter(x=>x.ex.some(e=>/Bench Press - Medium/.test(e.name)))[0];
    A.startDay(d.id);const a=st.S.active;a.ready=1;a.idx=a.entries.findIndex(e=>/Bench Press - Medium/.test(e.name));
    /* The range it was last logged at (a phase can start another, which is estimated instead). */
    a.entries[a.idx].planned=Object.assign({},a.entries[a.idx].planned,{lo:6,hi:10});
    const V=(await import("/js/ui/view.js")).V;V.logIdx=a.idx;st.saveDB();});
  const rd=await ask("why is the weight lower for this exercise?");has(rd,/drained day/,"readiness: the day said, and what it does");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.active=null;st.S.prefs.lang="ar";});
  const ar=await ask("ليه السكوات في برنامجي؟");eq(ar.id,"why","in Arabic");has(ar,/هاك سكوات/,"the program's own squat");
});
await test("Coach misses (C-10): what the coach couldn't read is kept without a tap, Not what I asked marks it rather than keeping it twice, and Chat history exports the list as a file; nothing goes over the network",async page=>{
  const out=[];page.on("request",r=>{const u=r.url();if(!/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u)&&!/^(data|blob):/.test(u))out.push(u);});
  const ask=q=>page.evaluate(async q=>{const c=await (await import("/js/ui/chatload.js")).loadChat();const V=(await import("/js/ui/view.js")).V;
    const m=c.ask(q);V.coach="full";(await import("/js/ui/render.js")).render();return {at:m.at,id:m.id};},q);
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.missed=[];st.S.chat=[];});
  const a=await ask("blorp zingle wobba");
  eq(a.id,"unknown","not read");
  eq(await ev(page,"(S.missed||[]).map(x=>[x.q,x.how])"),[["blorp zingle wobba","auto"]],"kept without a tap");
  await pause(page,300);
  await page.tap('#cpanel [data-chatmiss="'+a.at+'"]');await pause(page,300);
  eq(await ev(page,"(S.missed||[]).map(x=>[x.q,x.how])"),[["blorp zingle wobba","user"]],"Not what I asked marks it, not kept twice");
  const b=await ask("best squat");await pause(page,300);
  await page.tap('#cpanel [data-chatmiss="'+b.at+'"]');await pause(page,300);
  eq(await ev(page,"(S.missed||[]).length"),2,"a good answer marked wrong is kept too");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.coach=null;V.sheet="set_chat";(await import("/js/ui/render.js")).render();});
  await pause(page,500);
  const [dl]=await Promise.all([page.waitForEvent("download"),page.tap('#sheet [data-missexport]')]);
  const fs=await import("fs");const body=JSON.parse(fs.readFileSync(await dl.path(),"utf8"));
  eq([body.kind,body.items.length,body.items[0].say,body.items[0].answeredAs,body.items[1].marked,/^bunyan-coach-misses-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename())],
    ["coach-misses",2,"blorp zingle wobba","unknown",true,true],"the file: what was said, what it was answered as, marked or not");
  eq(out,[],"nothing sent over the network");
});
await test("Coach a step ahead (C-8): an empty chat opens on the head's lead, in the words and with the button Training shows; nothing suggested contradicts it; in a workout the suggestions are about the exercise on screen and work; Arabic the same",async page=>{
  const L=await page.evaluate(async()=>{const H=await import("/js/engine/head.js");H.headFresh();const l=H.headNow().lead;return l&&{id:l.id,source:l.source};});
  eq(L&&L.id,"deload-due","the seeded profile's lead: a lighter week due");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.chat=[];const V=(await import("/js/ui/view.js")).V;V.tab="coach";V.coach="compact";(await import("/js/ui/render.js")).render();});
  await pause(page,600);
  eq([await page.getAttribute('#cpanel [data-lead]','data-lead'),(await page.textContent('#cpanel .cp-lead .cp-hi')).trim(),!!(await page.$('#cpanel .cp-lead [data-deload="start"]'))],
    ["deload-due","Time for a lighter week",true],"the first line is the lead, with its one action");
  const chips=await page.$$eval('#cpanel .cp-sug [data-chatq]',a=>a.map(b=>b.getAttribute("data-chatq")));
  eq(chips.includes("balance"),false,"nothing that would point at more sets while a lighter week leads: "+JSON.stringify(chips));
  await page.tap('#cpanel .cp-lead [data-deload="start"]');await pause(page,500);
  eq(await ev(page,"!!(S.deload&&S.deload.until)"),true,"its button does what Training's does");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.deload=null;st.S.chat=[];
    const A=await import("/js/ui/actions.js");const d=st.split().days.filter(x=>x.ex.length)[0];A.startDay(d.id);
    const V=(await import("/js/ui/view.js")).V;V.coach=null;V.tab="train";V.train="log";(await import("/js/ui/render.js")).render();
    V.coach="compact";(await import("/js/ui/render.js")).render();});
  await pause(page,600);
  const live=await page.$$eval('#cpanel .cp-sug [data-chatsay]',a=>a.map(b=>b.getAttribute("data-chatsay")));
  eq(live,["This machine is taken","This is too heavy","Show me the form","Swap this exercise"],"in a workout, about the exercise on screen");
  eq(await page.$('#cpanel .cp-lead'),null,"and no plan fix in the middle of a set");
  await page.tap('#cpanel .cp-sug [data-chatsay="Show me the form"]');await pause(page,900);
  const last=await ev(page,"(m=>m&&(m.ag&&m.ag.act||m.id))(S.chat[S.chat.length-1])");
  eq(!!last&&last!=="unknown",true,"and each one works: "+last);
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.active=null;st.S.chat=[];st.S.prefs.lang="ar";const d=await import("/js/i18n/dict.js");if(d.loadArabic)await d.loadArabic();
    const H=await import("/js/engine/head.js");H.headFresh();const V=(await import("/js/ui/view.js")).V;V.coach=null;V.tab="coach";(await import("/js/ui/render.js")).render();V.coach="compact";(await import("/js/ui/render.js")).render();});
  await pause(page,600);
  eq(/[؀-ۿ]/.test(await page.textContent('#cpanel .cp-hi')),true,"in Arabic");
});
/* C-9: a stand-in model that rewords (keeping the locked figures, or trying to change
   one), and answers a free question with a figure of its own. */
const fakeLLM9=()=>{window.__llmCalls=[];window.__rw="keep";window.__bunyanFakeLLM={installed:false,unload(){},
  chat:{completions:{create:async(req)=>{window.__llmCalls.push(req);const sys=req.messages[0].content,q=req.messages[req.messages.length-1].content;
    let out=/You reword/.test(sys)?(window.__rw==="keep"?"In short: "+q:q.replace("⟦1⟧","999")):/song/.test(q)?"Do 37 squats to a fast song.":"I don't have that.";
    const words=[out];return {[Symbol.asyncIterator](){let i=0;return {next:async()=>i<words.length?{done:false,value:{choices:[{delta:{content:words[i++]}}]}}:{done:true}};}};}}}};};
await test("Smart coach narrowed (C-9): it may put the coach's answer another way, its figures the coach's; a rewrite that changes one is refused and the answer stands; a free answer with a figure of its own is not shown; off, nothing changes",async page=>{
  await openChat(page);
  await agSay(page,"How much protein do I need?");await pause(page,400);
  eq(await page.$$eval('#cpanel [data-smartsay]',a=>a.length),0,"off: no rewording offered");
  await page.tap('.cp [data-coachclose]');await pause(page,300);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("set_smart");});await pause(page,300);
  await page.tap('[data-smarton]');await pause(page,600);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page);
  await openChat(page);
  await agSay(page,"How much protein do I need?");await pause(page,400);
  const src=await page.evaluate(async()=>{const st=await import("/js/state.js");const m=st.S.chat[st.S.chat.length-1];return {at:m.at,p:(m.b||[]).filter(x=>x.p&&!x.if).map(x=>x.p).join("\n")};});
  const figs=s=>(s.replace(/(\d),(\d{3})/g,"$1$2").match(/\d+(?:\.\d+)?/g)||[]).sort().join(",");
  if(!/\d/.test(src.p))throw new Error("the protein answer has no figure: "+src.p);
  await page.tap('#cpanel [data-smartsay="'+src.at+'"]');await pause(page,900);
  let last=await page.evaluate(async()=>{const st=await import("/js/state.js");const m=st.S.chat[st.S.chat.length-1];return {id:m.id,re:m.re,pending:m.pending,p:m.b[0].p,n:(m.b[1]||{}).n||""};});
  eq([last.id,last.pending,/^In short: /.test(last.p),figs(last.p)===figs(src.p),/figures are the coach's own/.test(last.n)],["smart",false,true,true,true],"reworded, every figure the coach's: "+last.p.slice(0,120));
  const sys=await ev(page,"window.__llmCalls[window.__llmCalls.length-1].messages[1].content");
  eq(/\d/.test(sys.replace(/⟦\d+⟧/g,"")),false,"the model is given no figure, only locked tokens");
  eq(await page.$$eval('#cpanel [data-smartsay]',a=>a.length),0,"not offered again under its own rewrite");
  await page.evaluate(()=>{window.__rw="change";});
  await agSay(page,"How much protein do I need?");await pause(page,400);
  const src2=await page.evaluate(async()=>{const st=await import("/js/state.js");const m=st.S.chat[st.S.chat.length-1];return {at:m.at,p:(m.b||[]).filter(x=>x.p&&!x.if).map(x=>x.p).join("\n")};});
  await page.tap('#cpanel [data-smartsay="'+src2.at+'"]');await pause(page,900);
  last=await page.evaluate(async()=>{const st=await import("/js/state.js");const m=st.S.chat[st.S.chat.length-1];return {p:m.b[0].p,all:JSON.stringify(st.S.chat.map(x=>x.b))};});
  eq([/without changing a figure/.test(last.p),/999/.test(last.all)],[true,false],"a rewrite that changes a figure: refused, never shown or kept");
  eq(await page.evaluate(async t0=>{const st=await import("/js/state.js");const m=st.S.chat.find(x=>x.at===t0);return m.b.filter(x=>x.p&&!x.if).map(x=>x.p).join("\n");},src2.at),src2.p,"and the coach's answer stands as it was");
  await page.fill('#chatq',"what's a good song for leg day");await page.press('#chatq','Enter');await pause(page,1200);
  last=await page.evaluate(async()=>{const st=await import("/js/state.js");const m=st.S.chat[st.S.chat.length-1];return {p:m.b[0].p,all:JSON.stringify(m.b)};});
  eq([/a figure I can't check/.test(last.p),/37/.test(last.all)],[true,false],"a free answer with a figure of its own: left out");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="ar";const d=await import("/js/i18n/dict.js");if(d.loadArabic)await d.loadArabic();(await import("/js/ui/render.js")).render();});
  await pause(page,400);await agSay(page,"محتاج بروتين قد ايه؟");await pause(page,400);
  eq(/[؀-ۿ]/.test(await page.textContent('#cpanel [data-smartsay]')),true,"in Arabic");
},{init:fakeLLM9});
await test("Coach command, fit (C-5 acceptance): \"30 minutes, only dumbbells\" starts a session whose estimated time is at most 30 minutes, whose every exercise needs only dumbbells or bodyweight, and whose sets and rep ranges are the workout page's",async page=>{
  /* What the workout page prescribes for today, as started from Training. */
  const base=await page.evaluate(async()=>{const st=await import("/js/state.js"),A=await import("/js/ui/actions.js"),dp=await import("/js/engine/dayplan.js"),u=await import("/js/util.js");
    const pl=dp.planOn(st.split(),u.today());if(!pl.day||pl.rest||pl.kind==="done")return null;
    A.startDay(pl.day.id);const out={};st.S.active.entries.forEach(e=>{out[e.name]=[e.planned.sets,e.planned.lo,e.planned.hi,e.rest];});
    st.S.active=null;st.saveDB();return {day:pl.day.id,full:dp.estMinutes(pl.day),plan:out};});
  if(!base)throw new Error("the seeded profile has no workout today");
  if(!(base.full>30))throw new Error("today's workout already fits in 30 minutes ("+base.full+"): the test proves nothing");
  const m=await page.evaluate(async()=>{const c=await import("/js/ui/views/chat.js");const V=(await import("/js/ui/view.js")).V;
    const m=c.ask("I have 30 minutes, only dumbbells");V.coach="full";(await import("/js/ui/render.js")).render();return {at:m.at,ag:m.ag&&{act:m.ag.act,p:m.ag.p}};});
  eq(m.ag&&m.ag.act,"session.fit","a change to tap");
  await pause(page,400);
  await page.tap('#cpanel [data-agok="'+m.at+'"]');await pause(page,700);
  const live=await page.evaluate(async()=>{const st=await import("/js/state.js"),dp=await import("/js/engine/dayplan.js"),P=await import("/js/engine/plan.js");
    const es=st.S.active.entries;
    return {mins:dp.estMinutes({ex:es.map(e=>({name:e.name,sets:e.planned.sets,rest:e.rest,min:e.planned.min}))}),
      kit:es.map(e=>[e.name,P.usable(e.name,["Bodyweight","Dumbbell"])]),
      dose:es.map(e=>[e.name,e.planned.sets,e.planned.lo,e.planned.hi,e.rest])};});
  eq(live.mins<=30,true,"estimated at "+live.mins+" min (the full day: "+base.full+")");
  eq(live.kit.filter(x=>!x[1]).map(x=>x[0]),[],"every exercise needs only dumbbells or bodyweight");
  /* A kept exercise has the page's own dose; a stand-in has the dose of the one it stands in for. */
  const inv={};Object.entries(m.ag.p.swap||{}).forEach(([a,b])=>{inv[b]=a;});
  eq(live.dose.map(d=>{const from=base.plan[d[0]]?d[0]:inv[d[0]],p=base.plan[from];return p&&p[0]===d[1]&&p[1]===d[2]&&p[2]===d[3]&&p[3]===d[4]?"same":d[0]+" "+JSON.stringify(d.slice(1))+" vs "+JSON.stringify(p);}).filter(x=>x!=="same"),
    [],"the sets, rep ranges and rest are the workout page's");
});
await test("Coach command, goal (C-5, 2.4): \"change my goal to fat loss\" previews what changes in numbers (calories, protein, carbs, fat, before and after) and what stays (the training); applied on tap, the targets are the ones previewed; Undo puts them back; Arabic the same",async page=>{
  const ask=q=>page.evaluate(async q=>{const st=await import("/js/state.js");const c=await import("/js/ui/views/chat.js");const V=(await import("/js/ui/view.js")).V;
    const m=c.ask(q);V.coach="full";(await import("/js/ui/render.js")).render();return {at:m.at,ag:m.ag&&{act:m.ag.act,item:m.ag.item,detail:m.ag.detail}};},q);
  const before=await ev(page,"JSON.stringify([S.goals.kcal,S.goals.p,S.goals.c,S.goals.f,S.profile.goal])"),prog0=await ev(page,"JSON.stringify(S.programs)");
  const g0=JSON.parse(before);
  if(g0[4]==="lose")throw new Error("the seeded goal is already fat loss");
  const m=await ask("change my goal to fat loss");
  eq(m.ag&&m.ag.act,"plan.goal","a change to tap");
  const want=await page.evaluate(async()=>{const st=await import("/js/state.js"),F=await import("/js/engine/body.js");
    const r=F.macroTargetsOf(Object.assign({},st.S.profile,{goal:"lose"}),st.S.body,st.S.energy);return [r.kcal,r.p,r.c,r.f];});
  const n=x=>Number(x).toLocaleString("en-US");
  eq(m.ag.item,n(g0[0])+" → "+n(want[0])+" kcal · "+n(g0[1])+" → "+n(want[1])+" g protein","calories and protein, before and after");
  eq([m.ag.detail.indexOf(n(g0[2])+" → "+n(want[2])+" g")>=0,m.ag.detail.indexOf(n(g0[3])+" → "+n(want[3])+" g")>=0,/training stays as it is/.test(m.ag.detail)],[true,true,true],"carbs and fat, and what stays: "+m.ag.detail);
  eq(await page.$$eval('#cpanel .ag-item b .num',a=>a.length)>=4,true,"each figure in .num");
  await pause(page,400);
  await page.tap('#cpanel [data-agok="'+m.at+'"]');await pause(page,600);
  eq(await ev(page,"[S.goals.kcal,S.goals.p,S.goals.c,S.goals.f,S.profile.goal]"),want.concat(["lose"]),"applied: the targets previewed");
  eq(await ev(page,"JSON.stringify(S.programs)"),prog0,"and the training as it was");
  await page.tap('#cpanel [data-agundo="'+m.at+'"]');await pause(page,600);
  eq(await ev(page,"JSON.stringify([S.goals.kcal,S.goals.p,S.goals.c,S.goals.f,S.profile.goal])"),before,"Undo: as before");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="ar";const d=await import("/js/i18n/dict.js");if(d.loadArabic)await d.loadArabic();});
  const a=await ask("غير هدفي لتنشيف");
  eq([a.ag&&a.ag.act,/[؀-ۿ]/.test(a.ag&&a.ag.detail||""),/←/.test(a.ag&&a.ag.item||"")&&!/→/.test(a.ag&&a.ag.item||"")],["plan.goal",true,true],"in Arabic, the arrow pointing the way it reads: "+JSON.stringify(a.ag));
});
await test("Coach command, days (C-5, 2.4): \"I can only train Mon Wed Fri\" and \"make my program 4 days\" open the plan rebuilt for those days to review, nothing changed until Use this plan; the week it already has is said so; out of range is said so; Arabic the same",async page=>{
  const ask=q=>page.evaluate(async q=>{const st=await import("/js/state.js");st.S.chat=[];const c=await import("/js/ui/views/chat.js");const V=(await import("/js/ui/view.js")).V;
    V.sheet=null;V.asd=null;const m=c.ask(q);V.coach="full";(await import("/js/ui/render.js")).render();
    return {at:m.at,id:m.id,b:(m.b||[]).map(x=>x.p||"").join(" "),ag:m.ag&&{act:m.ag.act,p:m.ag.p,item:m.ag.item,detail:m.ag.detail}};},q);
  const prog0=await ev(page,"JSON.stringify(S.programs)"),n0=await page.evaluate(async()=>(await import("/js/state.js")).split().days.filter(d=>d.ex.length).length);
  let m=await ask("I can only train Mon Wed Fri");
  eq([m.ag&&m.ag.act,m.ag&&m.ag.p],["plan.days",{n:3,wd:[1,3,5]}],"the weekdays said, as a change to review: "+m.b);
  eq(/To make it 3/.test(m.b),false,"not \"to make it 3\" to a program of "+n0);
  await pause(page,400);
  await page.tap('#cpanel [data-agok="'+m.at+'"]');await pause(page,700);
  eq(await ev(page,"[!!V.asd,V.asd&&V.asd.days,V.asd&&V.asd.wd,V.asd&&V.asd.step]"),[true,3,[1,3,5],await page.evaluate(async()=>(await import("/js/ui/views/assess.js")).STEPS.indexOf("result"))],"the assessment, at its result, on those days");
  eq(await ev(page,"JSON.stringify(S.programs)"),prog0,"nothing changed yet");
  m=await ask("make my program 4 days");
  eq([m.ag&&m.ag.act,m.ag&&m.ag.p,/Now: 3 days/.test(m.ag&&m.ag.detail||"")],["plan.days",{n:4,wd:[]},n0===3],"a number of days: "+JSON.stringify(m.ag));
  await pause(page,400);
  await page.tap('#cpanel [data-agok="'+m.at+'"]');await pause(page,700);
  eq(await ev(page,"[V.asd&&V.asd.days,V.asd&&V.asd.wd]"),[4,[]],"four days, none fixed");
  eq(await ev(page,"JSON.stringify(S.programs)"),prog0,"still nothing changed");
  m=await ask("make my program "+n0+" days");
  eq([m.ag,/already your week/.test(m.b)],[null,true],"the week it has: said so");
  m=await ask("make my program 7 days");
  eq([m.ag,/2 to 6 days/.test(m.b)],[null,true],"out of range: said so");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="ar";const d=await import("/js/i18n/dict.js");if(d.loadArabic)await d.loadArabic();});
  m=await ask("عايز اتمرن الاتنين والاربع والجمعه بس");
  eq([m.ag&&m.ag.act,m.ag&&m.ag.p&&m.ag.p.wd,/[؀-ۿ]/.test(m.ag&&m.ag.item||"")],["plan.days",[1,3,5],true],"in Arabic: "+JSON.stringify(m));
});
await test("Coach command, a sore spot (C-5, 2.4): \"my knee hurts when I do jump squats\" gets the care line and an offer; tapped, what loads the knee is previewed with its stand-ins, applied on tap, undone; nothing changes before the tap",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),Sp=await import("/js/data/splits.js");
    const d=st.split().days.filter(x=>x.ex.length)[0];d.ex.push(Sp.ex("Freehand Jump Squat",3,8,10));st.saveDB();});
  const prog0=await ev(page,"JSON.stringify(S.programs)");
  await openChat(page);
  await page.fill('#chatq',"my knee hurts when I do jump squats");await page.press('#chatq','Enter');await pause(page,600);
  const m=await ev(page,"(m=>({id:m.id,b:(m.b||[]).map(x=>x.p||x.n||'').join(' '),acts:(m.acts||[]).map(x=>x.a&&x.a['data-chatsay']).filter(Boolean)}))(S.chat[S.chat.length-1])");
  eq([/see a physio or a doctor/.test(m.b),m.acts.includes("swap exercises that load my knee")],[true,true],"the care line, and the offer for the program: "+JSON.stringify(m));
  m.acts=["swap exercises that load my knee"];
  eq(await ev(page,"JSON.stringify(S.programs)"),prog0,"nothing changed by saying it");
  await page.tap('#cpanel [data-chatsay="'+m.acts[0]+'"]');await pause(page,700);
  const c=await ev(page,"(m=>m.ag&&{at:m.at,s:m.ag.s,act:m.ag.act,sw:m.ag.p&&m.ag.p.sw,detail:m.ag.detail})(S.chat[S.chat.length-1])");
  eq([c&&c.s,c&&c.act,c&&c.sw.length>0],["confirm","plan.avoid",true],"a preview of the swaps: "+JSON.stringify(c&&c.sw));
  eq(/Sets, reps and rest stay/.test(c.detail),true,"what stays");
  eq(await ev(page,"JSON.stringify(S.programs)"),prog0,"still nothing changed");
  await page.tap('#cpanel [data-agok="'+c.at+'"]');await pause(page,700);
  const names=await page.evaluate(async()=>{const st=await import("/js/state.js");return st.split().days.flatMap(d=>d.ex.map(e=>e.name));});
  eq(c.sw.every(x=>names.includes(x.to)&&!names.includes(x.from)),true,"applied: each stand-in in its place");
  await page.tap('#cpanel [data-agundo="'+c.at+'"]');await pause(page,700);
  eq(await ev(page,"JSON.stringify(S.programs)"),prog0,"Undo: as it was");
});
await test("Coach command, away (C-5, 2.4): \"travelling next week, no gym\" sets a bodyweight week for next week's dates, today's workout untouched until then, the program back after; Undo; Settings says when it starts; Arabic the same",async page=>{
  const ask=q=>page.evaluate(async q=>{const st=await import("/js/state.js");st.S.chat=[];const c=await import("/js/ui/views/chat.js");const V=(await import("/js/ui/view.js")).V;
    const m=c.ask(q);V.coach="full";(await import("/js/ui/render.js")).render();return {at:m.at,id:m.id,b:(m.b||[]).map(x=>x.p||"").join(" "),ag:m.ag&&{act:m.ag.act,p:m.ag.p,lead:m.ag.lead,detail:m.ag.detail}};},q);
  const wk=await page.evaluate(async()=>{const s=await import("/js/engine/schedule.js"),u=await import("/js/util.js");const f=s.weekStartOf(s.addDays(u.today(),7));return [f,s.addDays(f,6)];});
  const prog0=await ev(page,"JSON.stringify(S.programs)");
  const m=await ask("travelling next week, no gym");
  eq([m.ag&&m.ag.act,m.ag&&m.ag.p],["travel.set",{gear:["Bodyweight"],from:wk[0],until:wk[1]}],"next week's dates, bodyweight: "+JSON.stringify(m));
  eq(/after it your program is back/.test(m.ag.detail),true,"what stays: "+m.ag.detail);
  await pause(page,400);
  await page.tap('#cpanel [data-agok="'+m.at+'"]');await pause(page,600);
  eq(await ev(page,"S.travel"),{gear:["Bodyweight"],until:wk[1],from:wk[0]},"set, from next week");
  /* Today's workout, started: the program's own exercises while the trip is ahead; with
     the trip begun (its start moved to today), the stand-ins that need no kit. */
  const startNames=()=>page.evaluate(async()=>{const st=await import("/js/state.js"),A=await import("/js/ui/actions.js"),dp=await import("/js/engine/dayplan.js"),u=await import("/js/util.js");
    const pl=dp.planOn(st.split(),u.today());if(!pl.day||pl.rest||pl.kind==="done")return null;
    A.startDay(pl.day.id);const n=st.S.active.entries.map(e=>e.name);st.S.active=null;st.saveDB();return {n:n,plan:pl.day.ex.map(e=>e.name)};});
  const before=await startNames();
  if(!before)throw new Error("the seeded profile has no workout today");
  eq(before.n,before.plan,"while the trip is ahead, today's workout is the program's");
  await page.evaluate(async()=>{const st=await import("/js/state.js"),u=await import("/js/util.js");st.S.travel.from=u.today();});
  const during=await startNames();
  eq(during.n.join()!==during.plan.join(),true,"once it starts, the workout uses the kit at hand");
  await page.evaluate(async f=>{const st=await import("/js/state.js");st.S.travel.from=f;},wk[0]);
  eq(await ev(page,"JSON.stringify(S.programs)"),prog0,"the program as it was");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.sheet="coachmem";(await import("/js/ui/render.js")).render();});await pause(page,400);
  eq(/Travel mode from /.test(await page.textContent('#sheet [data-memrow="travel|1"]')),true,"Settings says when it starts");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.sheet=null;V.coach="full";(await import("/js/ui/render.js")).render();});await pause(page,400);
  await page.tap('#cpanel [data-agundo="'+m.at+'"]');await pause(page,600);
  eq(await ev(page,"S.travel||null"),null,"Undo: no travel mode");
  await page.evaluate(async()=>{const st=await import("/js/state.js");delete st.S.travel;st.S.prefs.lang="ar";const d=await import("/js/i18n/dict.js");if(d.loadArabic)await d.loadArabic();});
  const a=await ask("مسافر الاسبوع الجاي ومفيش جيم");
  eq([a.ag&&a.ag.act,a.ag&&a.ag.p&&a.ag.p.from,/[؀-ۿ]/.test(a.ag&&a.ag.lead||"")],["travel.set",wk[0],true],"in Arabic: "+JSON.stringify(a));
});
await test("Coach, a sore knee from squats (owner, 20 Nov): the coach does not say nothing loads the knee; it says nothing is on the list it keeps away from a sore knee, gives the training notes' advice, and offers an easier version of the squat in today's workout; Arabic the same",async page=>{
  const sq=await page.evaluate(async()=>{const st=await import("/js/state.js"),dp=await import("/js/engine/dayplan.js"),u=await import("/js/util.js"),Sp=await import("/js/data/splits.js");
    const pl=dp.planOn(st.split(),u.today());if(!pl.day||pl.rest||pl.kind==="done")return null;
    let e=pl.day.ex.find(x=>/Squat/.test(x.name)&&!/Jump|Pistol|Sissy/.test(x.name));if(!e){pl.day.ex.push(Sp.ex("Barbell Squat",3,6,10));e=pl.day.ex[pl.day.ex.length-1];}
    st.S.profile.limits=[];st.saveDB();return e.name;});
  if(!sq)throw new Error("the seeded profile has no workout today");
  const prog0=await ev(page,"JSON.stringify(S.programs)");
  await openChat(page);
  await page.fill('#chatq',"my knee hurts when I squat");await page.press('#chatq','Enter');await pause(page,600);
  const m=await ev(page,"(m=>({id:m.id,acts:(m.acts||[]).map(x=>x.a&&x.a['data-chatsay']).filter(Boolean)}))(S.chat[S.chat.length-1])");
  eq(m.acts.includes("an easier version of "+sq),true,"an easier version of the squat offered: "+JSON.stringify(m));
  await page.tap('#cpanel [data-chatsay="swap exercises that load my knee"]');await pause(page,700);
  const s=await ev(page,"(m=>m.ag&&{s:m.ag.s,lead:m.ag.lead,notes:m.ag.notes||[]})(S.chat[S.chat.length-1])");
  eq([s.s,/loads your knees much/.test(s.lead),/on the list the app keeps away from sore knees/.test(s.lead),/good technique, and change an exercise when it hurts/.test(s.notes.join(" "))],["say",false,true,true],"said as it is, with the notes' advice: "+JSON.stringify(s));
  eq(await page.$$eval('#cpanel .ag-notes li',a=>a.length)>=1,true,"the advice shown");
  await page.fill('#chatq',"my knee hurts when I squat");await page.press('#chatq','Enter');await pause(page,600);
  await page.tap('#cpanel [data-chatsay="an easier version of '+sq+'"]');await pause(page,700);
  const c=await ev(page,"(m=>m.ag&&{s:m.ag.s,act:m.ag.act,p:m.ag.p})(S.chat[S.chat.length-1])");
  /* Before the workout: today's session with the squat's easier version in its place
     (agent.js planEasier → session.fit), the program unchanged. */
  eq([c&&c.s,c&&c.act,!!(c&&c.p&&c.p.swap&&c.p.swap[sq])],["confirm","session.fit",true],"the easier version, for today: "+JSON.stringify(c));
  eq(await ev(page,"JSON.stringify(S.programs)"),prog0,"nothing changed before a tap");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.lang="ar";const d=await import("/js/i18n/dict.js");if(d.loadArabic)await d.loadArabic();});
  const a=await page.evaluate(async()=>{const c=await import("/js/ui/views/chat.js");const m=c.ask("ركبتي بتوجعني لما بعمل سكوات");return {acts:(m.acts||[]).map(x=>x.l)};});
  eq(a.acts.some(l=>/أسهل/.test(l)),true,"in Arabic: "+JSON.stringify(a));
});
await test("Change workout judges each day against the muscles: after Full A today, every full-body day is too soon tomorrow, rest is the best fit, and one picked anyway asks first",async page=>{
  const setUp=async(kind)=>page.evaluate(async kind=>{
    const st=await import("/js/state.js"),S=st.S,U=await import("/js/util.js"),Sp=await import("/js/data/splits.js"),Sc=await import("/js/engine/schedule.js");
    const add=n=>{const d=new Date(U.today()+"T00:00:00");d.setDate(d.getDate()+n);return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
    const E=(n,s)=>Sp.ex(n,s,8,12);
    const FULL=n=>[E("Barbell Squat",3),E("Barbell Bench Press - Medium Grip",3),E("Bent Over Barbell Row",3),E("Standing Military Press",2)];
    const UP=[E("Barbell Bench Press - Medium Grip",4),E("Bent Over Barbell Row",4),E("Standing Military Press",3)],LO=[E("Barbell Squat",4),E("Romanian Deadlift",4),E("Leg Press",3)];
    const days=kind==="full"?[Sp.day("Full Body A",FULL()),Sp.day("Full Body B",FULL()),Sp.day("Full Body C",FULL())]:[Sp.day("Upper",UP),Sp.day("Lower",LO)];
    const p=st.makeProgram({id:"pp",name:"P",days});p.schedule="week";
    p.days.forEach((d,i)=>{d.wd=[Sc.isoWeekday(add(i*(kind==="full"?2:3)))];});
    S.programs=[p];S.activeProgram="pp";S.sessions=[];S.daySwap={};st.saveDB();
    const V=(await import("/js/ui/view.js")).V;V.assess=false;V.tab="train";V.tdate=add(1);V.twkBase=null;(await import("/js/ui/render.js")).render();return add(1);},kind);
  const tm=await setUp("full");await pause(page,300);
  await page.evaluate(async d=>{(await import("/js/ui/actions.js")).openSheet("swapday",{date:d});},tm);await pause(page,400);
  const rows=await page.$$eval('#sheet [data-swapto]',a=>a.map(b=>[b.getAttribute("data-swapto"),b.classList.contains("warn"),b.textContent]));
  const full=rows.filter(r=>/Full/.test(r[2]));
  eq([full.length,full.every(r=>r[1]&&/Too soon for/.test(r[2]))],[3,true],"every full-body day too soon the day after Full A: "+JSON.stringify(rows));
  eq(rows.filter(r=>/Best fit/.test(r[2])).map(r=>r[0]),["rest"],"rest is the best fit");
  if(!(await page.$('#sheet .swnote [data-actsheet]')))throw new Error("no word on why, nor easy cardio offered for recovery");
  const rcv=await page.$$eval('#sheet .rcv li',a=>a.map(l=>[l.querySelector('.rcv-m').textContent,l.querySelector('.rcv-p').textContent,l.querySelector('.rcv-d').textContent]));
  eq(rcv.length>0&&rcv.length<=6&&rcv.every(r=>/^≈(0|[1-9]0)%$/.test(r[1])&&/^ready /.test(r[2])),true,"each muscle's recovery in tens, with the day it is ready: "+JSON.stringify(rcv));
  await page.tap('#sheet .trow.warn');await pause(page,400);
  const cf=await page.textContent('#sheet');
  if(!/anyway\?/.test(cf)||!/at least a day between sessions/.test(cf))throw new Error("no question before a day too soon: "+cf.slice(0,300));
  await page.tap('#sheet [data-confirmmid]');await pause(page,400);
  eq(await ev(page,"[V.sheet,Object.keys(S.daySwap||{}).length]"),["swapday",0],"Pick another goes back, nothing changed");
  await page.tap('#sheet .trow.warn');await pause(page,400);
  await page.tap('#sheet [data-confirmok]');await pause(page,400);
  eq(await ev(page,"Object.keys(S.daySwap||{}).length"),1,"trained anyway: the person decides");
  await pause(page,300);
  eq(await page.$eval('.wkr [data-wkday="'+tm+'"]',b=>b.classList.contains("soon")),true,"the week rail marks the day too soon");
  /* Upper/Lower: after Upper today, Lower is ready and the best fit; Upper again is too soon. */
  const tm2=await setUp("ul");await pause(page,300);
  await page.evaluate(async d=>{(await import("/js/ui/actions.js")).openSheet("swapday",{date:d});},tm2);await pause(page,400);
  const r2=await page.$$eval('#sheet [data-swapto]',a=>a.map(b=>[b.querySelector(".trow-n").textContent,b.classList.contains("warn"),/Best fit|Selected/.test(b.textContent),/Ready/.test(b.textContent)]));
  eq(r2.filter(r=>r[0]==="Upper")[0].slice(1,2),[true],"Upper again is too soon: "+JSON.stringify(r2));
  eq(r2.filter(r=>r[0]==="Lower")[0][3],true,"Lower is ready");
});
await test("Tomorrow follows today, live, in a rotation as on weekdays: today changed to Pull moves a rotation on to Legs, and on weekdays offers Legs for tomorrow's Pull",async page=>{
  const setUp=async(week)=>page.evaluate(async(week)=>{
    const st=await import("/js/state.js"),S=st.S,U=await import("/js/util.js"),Sp=await import("/js/data/splits.js");
    const add=n=>{const d=new Date(U.today()+"T00:00:00");d.setDate(d.getDate()+n);return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
    const PUSH=[Sp.ex("Barbell Bench Press - Medium Grip",4,8,12),Sp.ex("Standing Military Press",3,8,12)],PULL=[Sp.ex("Bent Over Barbell Row",4,8,12),Sp.ex("Wide-Grip Lat Pulldown",3,8,12),Sp.ex("Barbell Curl",3,8,12)],
          LEGS=[Sp.ex("Barbell Squat",4,8,12),Sp.ex("Romanian Deadlift",3,8,12)];
    const p=st.makeProgram({id:"ppl",name:"PPL",days:[Sp.day("Push",PUSH),Sp.day("Pull",PULL),Sp.day("Legs",LEGS)]});
    const wd=n=>{const x=new Date(add(n)+"T00:00:00");return x.getDay()||7;};
    if(week){p.schedule="week";p.days[0].wd=[wd(0)];p.days[1].wd=[wd(1)];p.days[2].wd=[wd(3)];S.sessions=[];}
    else{const ss=(n,d)=>({id:"r"+n,date:add(n),dayId:d.id,dayName:d.name,entries:d.ex.map(e=>({name:e.name,sets:[{w:60,r:8},{w:60,r:8}]}))});
      S.sessions=[ss(-2,p.days[2]),ss(-3,p.days[1]),ss(-4,p.days[0])];}
    S.programs=[p];S.activeProgram=p.id;S.progSince={id:p.id,date:add(-30)};S.daySwap={[U.today()]:p.days[1].id};delete S.missedDone;st.saveDB();
    const V=(await import("/js/ui/view.js")).V;V.assess=false;V.tab="train";V.train="days";V.tdate=null;(await import("/js/ui/render.js")).render();},week);
  await setUp(false);await pause(page,300);
  if(!/Your rotation follows on from Pull: tomorrow is Legs\./.test(await page.textContent('#app')))throw new Error("rotation: tomorrow not said: "+(await page.textContent('.tdc')));
  await railTo(page,await page.evaluate(async()=>{const U=await import("/js/util.js");const d=new Date(U.today()+"T00:00:00");d.setDate(d.getDate()+1);
    return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);}));
  eq(await page.textContent('.thero2-n'),"Legs","rotation: tomorrow is Legs, not Pull again");
  await setUp(true);await pause(page,300);
  /* WP-2: one other prompt card at most. This week's days before today were not logged, so
     the missed days take it, ahead of the word on tomorrow; skipped, tomorrow's word follows. */
  if(!(await page.$('#app [data-prompt][data-k^="miss"] [data-missok]')))throw new Error("weekdays: the missed day is not the one other card");
  for(let i=0;i<7&&(await page.$('#app [data-k^="miss"] [data-missok]'));i++){await page.tap('#app [data-k^="miss"] [data-missok]');await pause(page,400);}
  const card=await page.textContent('#app');
  if(!/Tomorrow's Pull lands mostly on back/.test(card)||!(await page.$('[data-recoswap]')))throw new Error("weekdays: no word on tomorrow: "+card.slice(0,600));
  await page.tap('.reco [data-recoswap]');await pause(page,300);
  eq(await page.evaluate(async()=>{const st=await import("/js/state.js"),U=await import("/js/util.js");const d=new Date(U.today()+"T00:00:00");d.setDate(d.getDate()+1);
    const tm=new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);return st.split().days.find(x=>x.id===st.S.daySwap[tm]).name;}),"Legs","weekdays: tomorrow is Legs");
/* On a Friday, as written: the week's earlier days then hold a planned, unlogged one. On a
   Monday the week (Saturday to Friday) has none before today, and the missed card cannot show. */
},{init:clockAt(2026,11,13)});
await test("Training calendar: the week rail opens to the month inside its own card, a dot for a day trained, a ring for one planned; a past day shows below",async page=>{
  await tapTab(page,"train");await pause(page,300);
  eq(await page.$$eval('#app .wkr',a=>a.length),1,"one rail");
  eq(await page.$$eval('#app .dnav-card',a=>a.length),0,"no day bar on Training");
  await page.tap('.wkr [data-wkopen]');await pause(page,800);
  const g=await page.evaluate(()=>{const c=document.querySelector(".wkr"),f=c.querySelector(".dbfold"),cal=f&&f.querySelector(".dbcal"),w=c.querySelector(".wkr-fold");
    return [c.classList.contains("open"),!!f&&f.parentElement===c,f.getBoundingClientRect().height>200,getComputedStyle(cal).backgroundColor==="rgba(0, 0, 0, 0)",
      parseFloat(getComputedStyle(cal).borderTopWidth)>0,w.hasAttribute("inert")&&w.getBoundingClientRect().height<2];});
  eq(g,[true,true,true,true,true,true],"open: the month inside the rail's card, under a hairline, the week folded away");
  eq(await page.evaluate(()=>!!document.querySelector(".wkr .dbday .dbdot.p")),true,"planned days ringed");
  await page.tap('.wkr [data-dmonth="-1"]');await pause(page,300);
  const past=await page.evaluate(()=>{const b=[...document.querySelectorAll(".wkr .dbday.trained")].pop();return b&&b.getAttribute("data-dpick");});
  if(!past)throw new Error("no training day dotted in the month before");
  await page.tap('.wkr [data-dpick="'+past+'"]');await pause(page,700);
  eq(await page.evaluate(async()=>[(await import("/js/ui/view.js")).V.tdate,document.querySelector(".wkr").classList.contains("open"),
    !!document.querySelector('.wkr [data-wkday="'+(await import("/js/ui/view.js")).V.tdate+'"].sel')]),[past,false,true],"the day picked, the month folded back, its week on the rail");
  if(!(await page.$('.thero2 [data-sessview]')))throw new Error("its session is not offered below");
},{prefs:{anim:true}});
await test("Training's week rail: words for the days, the pill glides to the day tapped, weeks page and swipe, marks for done, planned and moved",async page=>{
  const iso=await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S,U=await import("/js/util.js"),sc=await import("/js/engine/schedule.js");
    const days=sc.weekDates(sc.weekStartOf(U.today())),sp=st.split();
    S.daySwap=S.daySwap||{};const later=days.filter(d=>d>U.today());if(later.length)S.daySwap[later[0]]=sp.days[0].id;st.saveDB();
    (await import("/js/ui/render.js")).render();return days;});
  await tapTab(page,"train");await pause(page,300);
  const r=await page.evaluate(()=>{const c=[...document.querySelectorAll(".wkr .wkr-d")];
    return [c.length,c.every(b=>b.querySelector(".wkr-t").textContent.trim().length>0),c.filter(b=>b.classList.contains("sel")).length,
      c.every(b=>b.querySelector(".wkr-t").scrollWidth<=b.querySelector(".wkr-t").clientWidth+1)];});
  eq(r,[7,true,1,true],"seven days, each with its word, the word fits, one chosen");
  eq(await page.$eval(".wkr .wkr-d",b=>b.getAttribute("data-wkday")),iso[0],"Saturday first");
  if(await page.evaluate(()=>!!document.querySelector(".wkr .wkr-d.today ~ .wkr-d"))){
    const nx=await page.$eval(".wkr .wkr-d.today ~ .wkr-d",b=>b.getAttribute("data-wkday"));
    eq(await page.$eval('.wkr [data-wkday="'+nx+'"]',b=>!!b.querySelector(".wkr-sw")),true,"the moved day carries its mark");
    const x0=await page.$eval(".wkr-hl",e=>e.getBoundingClientRect().left);
    await page.tap('.wkr [data-wkday="'+nx+'"]');await pause(page,500);
    const x1=await page.$eval(".wkr-hl",e=>e.getBoundingClientRect().left);
    eq([await page.$eval(".wkr-r",e=>e.style.getPropertyValue("--i")),x1!==x0],[String(iso.indexOf(nx)),true],"the pill moves to the day");}
  const first=await page.$eval(".wkr .wkr-d",b=>b.getAttribute("data-wkday"));
  eq(await page.$$eval('.wkr [data-wkpage]',a=>a.map(b=>b.getBoundingClientRect().width<=1)),[true,true],"no arrows on screen: paging is a swipe");
  await page.$eval('.wkr [data-wkpage="1"]',b=>b.click());await pause(page,300);
  const f2=await page.$eval(".wkr .wkr-d",b=>b.getAttribute("data-wkday"));
  eq(Math.round((Date.parse(f2)-Date.parse(first))/864e5),7,"next week");
  eq(await page.textContent(".wkr-ti b"),"Next week");
  if(!/ – /.test(await page.textContent(".wkr-p")))throw new Error("no date range under the title");
  if(!(await page.$('.wkr [data-wktoday]')))throw new Error("no Today on another week");
  /* A swipe back, as a finger would, pages back. */
  await page.evaluate(()=>{const r=document.querySelector(".wkr-r"),b=r.getBoundingClientRect(),y=b.top+b.height/2;
    const T=(x)=>new Touch({identifier:1,target:r,clientX:x,clientY:y});
    r.dispatchEvent(new TouchEvent("touchstart",{bubbles:true,cancelable:true,touches:[T(b.left+40)],changedTouches:[T(b.left+40)]}));
    r.dispatchEvent(new TouchEvent("touchmove",{bubbles:true,cancelable:true,touches:[T(b.left+200)],changedTouches:[T(b.left+200)]}));
    r.dispatchEvent(new TouchEvent("touchend",{bubbles:true,cancelable:true,touches:[],changedTouches:[T(b.left+200)]}));});
  await pause(page,400);
  eq(await page.$eval(".wkr .wkr-d",b=>b.getAttribute("data-wkday")),first,"swiped back to this week");
});
await test("Training's week rail: the chosen day tapped again unfolds what it holds in the card; again or a tap outside folds it",async page=>{
  await tapTab(page,"train");await pause(page,300);
  const st=()=>page.evaluate(()=>{const c=document.querySelector(".wkr"),pk=c.querySelector(".wkr-pk");
    return [c.classList.contains("peek"),pk.inert,Math.round(pk.getBoundingClientRect().height)>40,(e=>(e.querySelector(":scope>.hapt-in")||e).getAttribute("aria-expanded"))(document.querySelector(".wkr-d.sel"))];});
  eq(await st(),[false,true,false,"false"],"folded at first");
  await page.evaluate(()=>{window.__keep=document.querySelector(".wkr-days");});
  await page.tap(".wkr .wkr-d.sel");await pause(page,700);
  eq(await st(),[true,false,true,"true"],"unfolded");
  eq(await page.evaluate(()=>window.__keep===document.querySelector(".wkr-days")),true,"nothing drawn again");
  const t=await page.textContent(".wkr-pk-c");
  if(!/exercises/.test(t)||!/sets/.test(t)||!/Estimated/.test(t))throw new Error("no size or estimate: "+t);
  if(!(await page.$(".wkr-pk-mu span")))throw new Error("no muscles");
  await page.tap(".wkr .wkr-d.sel");await pause(page,700);
  eq((await st()).slice(0,2),[false,true],"folded again");
  await page.tap(".wkr .wkr-d.sel");await pause(page,500);
  await page.tap(".thero2-n");await pause(page,700);
  eq((await st())[0],false,"a tap outside folds it");
  /* Another day picked while it is open: the card shows that day. */
  await page.tap(".wkr .wkr-d.sel");await pause(page,400);
  const other=await page.$eval(".wkr .wkr-d:not(.sel)",b=>b.getAttribute("data-wkday"));
  await page.tap('.wkr [data-wkday="'+other+'"]');await pause(page,500);
  eq(await page.evaluate(o=>[document.querySelector(".wkr").classList.contains("peek"),!!document.querySelector('.wkr-pk-c[data-k="pk'+o+'"]')],other),[true,true],"open on the day picked");
  /* The month from the calendar icon. */
  await page.tap(".wkr .wkr-cal");await pause(page,700);
  eq(await page.evaluate(()=>[document.querySelector(".wkr").classList.contains("open"),document.querySelector(".wkr-cal").getAttribute("aria-expanded"),!!document.querySelector(".wkr .dbcal")]),[true,"true",true]);
},{prefs:{anim:true}});
await test("Training's week rail: back to today, by Today or by tapping today's date, leaves the calendar button untouched (no flash)",async page=>{
  await tapTab(page,"train");await pause(page,300);
  const watch=()=>page.evaluate(()=>{const c=document.querySelector(".wkr-cal");window.__cal=c;window.__muts=[];
    new MutationObserver(m=>m.forEach(x=>window.__muts.push(x.attributeName||x.type))).observe(c,{attributes:true,childList:true,subtree:true});});
  const check=async how=>eq(await page.evaluate(()=>[window.__cal===document.querySelector(".wkr-cal"),window.__muts.join(","),document.querySelector(".wkr-cal").className]),[true,"","wkr-cal"],how+": the same button, nothing about it changed");
  for(const how of ["Today","today's date"]){
    const other=await page.$eval(".wkr .wkr-d:not(.sel)",b=>b.getAttribute("data-wkday"));
    await page.tap('.wkr [data-wkday="'+other+'"]');await pause(page,500);
    if(!(await page.$(".wkr-today")))throw new Error("no Today button away from today");
    await watch();
    if(how==="Today")await page.tap(".wkr-today");
    else await page.tap('.wkr [data-wkday="'+(await page.evaluate(async()=>(await import("/js/util.js")).today()))+'"]');
    await pause(page,500);
    eq(!!(await page.$(".wkr-today")),false,how+": Today goes");
    await check(how);
    if(await page.$(".wkr.peek"))await page.tap(".thero2-n").catch(()=>{});await pause(page,300);}
},{prefs:{anim:true}});
await test("Training's week rail in Arabic: right to left, the pill from the right, figures isolated",async page=>{
  await tapTab(page,"train");await pause(page,300);
  const r=await page.evaluate(()=>{const row=document.querySelector(".wkr-days"),c=[...row.children],hl=document.querySelector(".wkr-hl"),sel=document.querySelector(".wkr-d.sel");
    const a=c[0].getBoundingClientRect(),b=c[6].getBoundingClientRect(),h=hl.getBoundingClientRect(),s=sel.getBoundingClientRect();
    return [document.dir||document.documentElement.dir,a.left>b.left,Math.abs(h.left-s.left)<3,[...document.querySelectorAll(".wkr-n")].every(n=>n.classList.contains("num")),
      /[؀-ۿ]/.test(document.querySelector(".wkr-ti").textContent)];});
  eq(r,["rtl",true,true,true,true]);
},{prefs:{lang:"ar",anim:false}});
await test("Food's calendar unfolds at an easy pace under the date bar and folds back; a day picked folds it away",async page=>{
  await tapTab(page,"food");await pause(page,400);
  eq(await page.evaluate(()=>{const f=document.querySelector(".dbfold");return [!!f,f&&f.hasAttribute("inert"),f&&Math.round(f.getBoundingClientRect().height)];}),[true,true,0],"folded: in the page, nothing to see or tap");
  await page.tap('[data-dopen]');
  /* Paced, not slow (owner, 2 Nov: "not too slow, or fast, just animate right"): under
     way at 80 ms, not there yet; settled within half a second. */
  const early=await page.evaluate(()=>new Promise(r=>setTimeout(()=>r(Math.round(document.querySelector(".dbfold").getBoundingClientRect().height)),80)));
  const half=await page.evaluate(()=>new Promise(r=>setTimeout(()=>r(Math.round(document.querySelector(".dbfold").getBoundingClientRect().height)),420)));
  await pause(page,500);
  const full=await page.$eval('.dbfold',e=>Math.round(e.getBoundingClientRect().height));
  if(!(full>250&&early<full*0.8&&half>=full-2))throw new Error("not a paced unfold: "+early+" at 80ms, "+half+" at 500ms, of "+full);
  const y=await page.evaluate(()=>{const b=[...document.querySelectorAll(".dbfold [data-dpick]:not([disabled])")];return b[Math.max(0,b.length-3)].getAttribute("data-dpick");});
  await page.tap('.dbfold [data-dpick="'+y+'"]');await pause(page,900);
  eq(await page.evaluate(async()=>[(await import("/js/ui/view.js")).V.fdate,document.querySelector(".dbfold").classList.contains("open"),Math.round(document.querySelector(".dbfold").getBoundingClientRect().height)]),[y,false,0],"the day picked, the month folded away");
},{prefs:{anim:true}});
await test("Workout motion, with motion on: the RPE card holds the chosen number, then fades where it was while the cards below glide up; Next exercise arrives, it does not pop in",async page=>{
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.rpe="every";});
  await startWorkout(page);
  const sets=await ev(page,"S.active.entries[0].planned.sets||3");
  for(let k=0;k<sets;k++){await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
    if(k<sets-1){const r=await page.$('.rpeask [data-rpeset$=":7"]');if(r){await r.tap();await pause(page,1000);}}}
  eq(!!(await page.$('.rpeask')),true,"asked after the last set");
  /* WP-3 review: the question takes the log control's place while it is asked, so Next
     exercise is not under it; it comes when the question goes (it used to glide up). */
  eq(!!(await page.$('[data-k="lognext"]')),false,"the question in Next exercise's place");
  await page.tap('.rpeask [data-rpeset$=":8"]');await pause(page,80);
  eq(await page.$eval('.rpeask [data-rpeset$=":8"]',e=>e.classList.contains("on")),true,"the chosen number is held");
  await page.waitForFunction(()=>!!document.querySelector('.rpeask.ghost'),null,{polling:"raf",timeout:1500});
  eq(await page.$eval('.rpeask.ghost',e=>[getComputedStyle(e).position,e.inert,e.getAnimations().length>0]),["absolute",true,true],"it fades where it was, out of the layout");
  await page.waitForSelector('[data-k="lognext"]',{timeout:3000});
  await pause(page,900);
  eq(!!(await page.$('.rpeask')),false,"then it is gone");
  eq(await page.$eval('[data-k="lognext"]',e=>[e.getAttribute("data-k"),e.hasAttribute("data-anim"),getComputedStyle(e).animationName]),["lognext",true,"cardIn"],"Next exercise arrives, it does not pop in");
  /* The rest, put away: it plays out where it was; nothing is left behind. */
  if(!(await page.$('.sess [data-k="rest"]')))throw new Error("no rest to put away");
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.restEnd=Date.now()+300;});
  await page.waitForSelector('.sess [data-k="rest"] [data-rest="skip"]',{timeout:5000});
  await page.tap('.sess [data-k="rest"] [data-rest="skip"]');await pause(page,60);
  eq(await page.evaluate(()=>{const g=document.querySelector('.sess .fw-rest.ghost');return g?[getComputedStyle(g).position,g.inert,!!g.querySelector("[id]"),g.getAnimations().length>0]:null;}),["absolute",true,false,true],"the rest card fades where it was, inert, its ids gone");
  /* Its room is the drawing's: nothing below it moves (owner, 3 Nov: never a jump). */
  eq(await page.evaluate(()=>document.querySelector('.sess [data-k="lognext"]').getAnimations().some(a=>a.id==="glide")),false,"nothing below moves");
  await pause(page,900);
  eq(await page.evaluate(()=>document.querySelectorAll('.sess .fw-rest').length),0,"then it is gone, and no rest is left");
},{prefs:{anim:true}});
await test("Workout fixes: the chat finishes the exercise on screen; RPE is asked after a set, about it; the set being done can be deleted, then Next exercise; today's exercises reorder by grip",async page=>{
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.rpe="every";});
  await startWorkout(page);
  if(await page.$('#app [data-rpe]'))throw new Error("RPE asked before the set is done");
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  eq(await page.$eval('.rpeask .val-k',e=>e.textContent),"How hard was set 1? · RPE","asked about the set just done");
  await page.tap('.rpeask [data-rpeset$=":8"]');await pause(page,300);
  eq([await ev(page,"S.active.entries[0].sets[0].rpe"),!!(await page.$('.rpeask'))],[8,false],"written to that set; the question goes");
  const rows=await page.$$eval('.fw-set',a=>a.length);
  const del=async()=>{await page.tap('.fw-set.on');await pause(page,450);await page.tap('#sheet [data-delset]');await pause(page,600);};
  await del();
  eq(await page.$$eval('.fw-set',a=>a.length),rows-1,"the set being done is deleted, the next takes its place");
  while(await page.$('.fw-set.on'))await del();
  eq(await page.$eval('.sess .log',e=>e.textContent.trim()),"Next exercise","none left: Next exercise");
  /* Reorder: the third moves up one, the one on screen stays on screen. */
  const names=await ev(page,"S.active.entries.map(e=>e.name)");
  await page.tap('[data-exlist]');await pause(page);
  await page.focus('[data-grip="le2"]');await page.keyboard.press("ArrowUp");await pause(page,300);
  eq(await ev(page,"S.active.entries.map(e=>e.name)"),[names[0],names[2],names[1]].concat(names.slice(3)),"moved up one");
  eq(await ev(page,"S.active.entries[V.logIdx].name"),names[0],"the exercise on screen is still the one on screen");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page);
  /* The chat: done with this exercise. */
  await page.tap('[data-sessmore]');await pause(page,400);await page.tap('#sheet [data-coachopen]');await pause(page,500);
  await page.fill('#chatq',"I need to complete the current exercise");await page.press('#chatq','Enter');await pause(page,900);
  /* Done at once, and the panel steps aside so the next exercise is in view. */
  const x=await ev(page,"S.chat[S.chat.length-1].ag.done");
  if(!/Done with .+: 1 set logged\. On to the next\./.test(x))throw new Error("chat: "+x);
  eq(await ev(page,"V.logIdx"),1,"on to the next exercise");
},{prefs:{autorest:false}});
await test("Recovery: Pull trained yesterday, Pull due today: the coach offers the fresh Legs day, names the tired muscles, and one tap moves today; keeping the plan is one tap too",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S,U=await import("/js/util.js");
    const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    const sp=st.split(),now=U.today(),y=new Date(Date.now()-864e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
    const ex=(n,s)=>({id:n,name:n,sets:s,lo:8,hi:12});
    sp.schedule="rotation";
    sp.days=[{id:"dpush",name:"Push",ex:[ex("Barbell Bench Press - Medium Grip",4),ex("Standing Military Press",3)]},
      {id:"dpull",name:"Pull",ex:[ex("Bent Over Barbell Row",4),ex("Wide-Grip Lat Pulldown",3),ex("Barbell Curl",3)]},
      {id:"dlegs",name:"Legs",ex:[ex("Barbell Squat",4),ex("Romanian Deadlift",3)]}];
    const set=()=>[1,2,3,4].map(()=>({w:60,r:8,rpe:8}));
    /* Push was due yesterday; Pull was trained instead. In rotation the next day would be
       Legs; so the planned day is made Pull by logging Push the day before yesterday and
       the swap is what was trained. */
    S.sessions=[{id:"y",date:y,dayId:"dpush",dayName:"Pull",entries:[{name:"Bent Over Barbell Row",muscle:"Back",sets:set()},{name:"Wide-Grip Lat Pulldown",muscle:"Back",sets:set()},{name:"Barbell Curl",muscle:"Biceps",sets:set()}]}];
    S.daySwap={};st.saveDB();(await import("/js/ui/render.js")).render();});
  await pause(page,400);
  const card=await page.$eval('.reco',e=>e.textContent).catch(()=>null);
  if(!card)throw new Error("no coach card for a Pull day after Pull");
  if(!/Most of Pull lands on back, biceps.*, trained yesterday/.test(card)||!/Legs is fresh/.test(card))throw new Error("card: "+card);
  await page.tap('.reco [data-recoswap="dlegs"]');await pause(page,400);
  eq(await ev(page,"[S.daySwap[Object.keys(S.daySwap)[0]],!!document.querySelector('.reco [data-recoswap]')]"),["dlegs",false],"today moved to Legs, no offer again");
  /* What comes after it is said: the rotation follows on from Legs. */
  if(!/Your rotation follows on from Legs: tomorrow is Push\./.test(await page.textContent('#app')))throw new Error("tomorrow not said after the change");
  eq(await page.$eval('.tdc',e=>/Legs/.test(e.textContent)),true,"today's card is Legs");
});
await test("Two sessions in a day: by weekday, the second pinned day is today's once the first is done; on the go, Start another session starts any day",async page=>{
  const ids=await page.evaluate(async()=>{const st=await import("/js/state.js"),S=st.S,sp=st.split();const wd=((new Date().getDay()+6)%7)+1;
    sp.schedule="week";const tr=sp.days.filter(d=>d.ex.length);tr.forEach(d=>d.wd=[]);tr[0].wd=[wd];tr[1].wd=[wd];
    S.sessions.unshift({id:"am",date:new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10),dayId:tr[0].id,dayName:tr[0].name,entries:[{name:tr[0].ex[0].name,muscle:"Chest",sets:[{w:60,r:8}]}]});
    st.saveDB();return [tr[0].id,tr[1].id];});
  await tapTab(page,"train");await pause(page,500);
  eq(await page.$eval('.pday .pday-k',e=>/Session 2 today$/.test(e.textContent)),true,"the second session is today's now");
  eq(await page.$eval('.tdc [data-startday]',e=>e.dataset.startday),ids[1],"and it is the other day pinned today");
  /* On the go: the second done too, then any day. */
  await page.evaluate(async(ids)=>{const st=await import("/js/state.js"),S=st.S;S.sessions.unshift(Object.assign({},S.sessions[0],{id:"pm",dayId:ids[1]}));st.saveDB();},ids);
  await tapTab(page,"progress");await tapTab(page,"train");await pause(page,500);
  await page.tap('.thero2 [data-another]');await pause(page,400);
  eq(await page.$$eval('#sheet [data-startday].did',a=>a.length),2,"today's done sessions ticked");
  await page.tap('#sheet [data-startday]:not(.did)');await pause(page,600);await skipReady(page);
  eq(await ev(page,"[!!S.active,V.sheet]"),[true,null],"started, the sheet gone");
});
/* The smart coach's model, stood in for: a test browser has no GPU. It answers with what
   it was told, so the test can read the grounding, and records every request. */
const fakeLLM=()=>{window.__llmCalls=[];window.__bunyanFakeLLM={installed:false,unload(){},
  chat:{completions:{create:async(req)=>{window.__llmCalls.push(req);const q=req.messages[req.messages.length-1].content;
    const words=/song/.test(q)?["Something ","upbeat ","helps.\nDO: ","next exercise"]:["I don't have that."];
    return {[Symbol.asyncIterator](){let i=0;return {next:async()=>i<words.length?{done:false,value:{choices:[{delta:{content:words[i++]}}]}}:{done:true}};}};}}}};};
await test("Smart coach: off until asked for; turned on, it answers what the rules can't, grounded on the log, in the asker's language, a suggested change as a button; turned off, the download goes",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("set_smart");});await pause(page,300);
  if(!(await page.$('[data-smarton]')))throw new Error("no way to turn it on");
  eq(await ev(page,"!!(S.prefs.smart&&S.prefs.smart.on)"),false,"off by default");
  await page.tap('[data-smartsize="better"]');await pause(page,200);
  await page.tap('[data-smarton]');await pause(page,600);
  eq(await ev(page,"[S.prefs.smart,!!document.querySelector('#sheet .smc-st.ok')]"),[{on:true,size:"better"},true],"on, the size chosen, said ready");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page);
  await openChat(page);
  /* What the rules know is still theirs. */
  await agSay(page,"How much protein do I need?");await pause(page,400);
  eq(await ev(page,"window.__llmCalls.length"),0,"a question the rules answer never reaches the model");
  await page.fill('#chatq',"what's a good song for leg day");await page.press('#chatq','Enter');await pause(page,1200);
  const x=await page.evaluate(()=>{const e=[...document.querySelectorAll("#cpanel .chat-x")].pop();e.querySelectorAll(".chat-more").forEach(d=>d.open=true);
    return [(e.querySelector(".chat-at")||{}).textContent,e.innerText,[...e.querySelectorAll("[data-chatsay]")].map(b=>b.dataset.chatsay)];});
  eq([x[0],/Something upbeat helps\./.test(x[1]),/Written by the model on this phone/.test(x[1]),x[2]],["Smart coach",true,true,["next exercise"]],"its answer, said to be the model's, its suggestion a button");
  const sys=await ev(page,"window.__llmCalls[0].messages[0].content");
  if(!/Daily targets: \d+ kcal/.test(sys)||!/Never invent a number/.test(sys)||!/plain English/.test(sys))throw new Error("grounding: "+sys.slice(0,400));
  await page.fill("#chatq","ايه رأيك في الموسيقى وانا بتمرن");await page.press('#chatq','Enter');await pause(page,1200);
  if(!/Egyptian Arabic/.test(await ev(page,"window.__llmCalls[window.__llmCalls.length-1].messages[0].content")))throw new Error("an Arabic question not answered in Arabic");
  await page.tap('.cp [data-coachclose]');await pause(page,400);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("set_smart");});await pause(page,300);
  await page.tap('[data-smartoff]');await pause(page,300);await page.tap('#sheet [data-confirmok]');await pause(page,500);
  eq(await ev(page,"[S.prefs.smart.on,window.__bunyanFakeLLM.installed]"),[false,false],"off, the download removed");
},{init:fakeLLM});
await test("Coach agent: a day's name is a day only where it is said as one — \"add push ups to my current week\" with a Push day is Push-Ups, not the Push day",async page=>{
  await page.evaluate(async()=>{const sp=(await import("/js/state.js")).split();sp.days[0].name="Push";sp.days[2].name="Pull";sp.days[4].name="Legs";});
  await openChat(page);
  let r=await agSay(page,"Can u add push ups to my current week?");
  eq([r.lead,r.opts],["Add Pushups to which day?",["Push","Pull","Legs"]],"the exercise, then the day");
  r=await agSay(page,"add push ups to push");
  eq(r.lead,"Add Pushups to Push?","both, from one sentence");
  r=await agSay(page,"add pushups to push day");
  eq(r.lead,"Add Pushups to Push?","run together, and with day");
  r=await agSay(page,"remove leg press from push");
  eq(r.lead,"Take Leg Press out of Push?","from the day");
});
await test("Coach follow-ups: a typed answer to a choice, yes or no to a change, and \"and squats\" carry on the same request; compact scrolls through every message; a day-old conversation is gone, kept facts are not",async page=>{
  await openChat(page);
  let r=await agSay(page,"add tricep extention machine to push day");
  if(!/Closest:$/.test(r.lead))throw new Error(r.lead);
  r=await agSay(page,"Is it pull ups?");
  eq(r.lead,"Add Pullups to which day?","the answer to the pick, in words");
  r=await agSay(page,"yes");
  eq(r.lead,"Which one? Tap it, or say its name.","yes to a choice asks it again");
  r=await agSay(page,"the first one");
  eq(/^Add Pullups to Full Body A\?$/.test(r.lead),true,"an ordinal picks");
  const before=await dayEx(page,0);
  await page.fill('#chatq','yes');await page.press('#chatq','Enter');await pause(page,500);
  eq((await dayEx(page,0)).length,before.length+1,"yes is Add it");
  r=await agSay(page,"and squats");
  eq(r.lead,"Add Barbell Squat to which day?","and … is the same request again");
  r=await agSay(page,"Full Body B");
  await page.fill('#chatq','no');await page.press('#chatq','Enter');await pause(page,400);
  eq(await page.evaluate(()=>!![...document.querySelectorAll("#cpanel .chat-x")].pop().querySelector(".chat-n")),true,"no is Not now");
  /* Compact: every exchange is there, and the panel scrolls through them. (Typing in it
     grew it: made smaller again while typing, it stays.) */
  if(await ev(page,"V.coach==='full'")){await page.tap('.cp [data-coachsize="compact"]');await pause(page,700);}
  const sc=await page.evaluate(()=>{const b=document.getElementById("cpB"),xs=[...b.querySelectorAll(".chat-x")];
    return {n:xs.length,hidden:xs.filter(x=>!x.getClientRects().length).length,scrolls:b.scrollHeight>b.clientHeight};});
  eq([sc.n>=6,sc.hidden,sc.scrolls,await ev(page,"V.coach")],[true,0,true,"compact"],"compact scrolls through the whole conversation");
  /* A day later the conversation is gone from the chat (kept in its history, with a way
     to it); what they asked it to keep is not touched. */
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.context={v:1,next:2,items:[{id:"c1",kind:"schedule",text:"I work nights",at:"2026-10-01",by:"user"}]};
    S.chat.forEach(m=>{m.at-=25*36e5;});});
  await page.tap('.cp [data-coachclose]');await pause(page,500);
  await page.tap('#cfab .cfab');await pause(page,500);
  eq([await page.$$eval('#cpanel .chat-x',a=>a.length),await ev(page,"S.chat.length>=6"),!!(await page.$('#cpanel [data-chathist]')),await ev(page,"S.context.items.length")],
    [0,true,true,1],"day-old messages leave the chat for its history, facts kept");
});
await test("Coach agent: sending appends one row and leaves the earlier ones as they were; the panel is not rebuilt",async page=>{
  await openChat(page);
  await agSay(page,"how much protein do I need");
  await page.evaluate(()=>{document.querySelector("#cpanel .chat-x").__mark=1;document.getElementById("cpB").__mark=1;});
  await agSay(page,"remove plank");
  eq(await page.evaluate(()=>[document.querySelector("#cpanel .chat-x").__mark,document.getElementById("cpB").__mark,document.querySelectorAll("#cpanel .chat-x").length]),[1,1,2],"same nodes, one more row");
  await page.tap('#cpanel [data-agno]');await pause(page,300);
  eq(await page.evaluate(()=>document.querySelector("#cpanel .chat-x").__mark),1,"Not now changes only its own row");
  eq(await dayEx(page,0).then(x=>x.includes("Plank")),true,"Not now leaves the program alone");
});
await test("Coach agent: remove and swap from the program; swap stays a food swap for foods; a food is logged to the meal said; a weigh-in is saved; each with Undo",async page=>{
  await openChat(page);
  let r=await agSay(page,"swap hack squat for leg press");
  eq(/^Swap Hack Squat for Leg Press in Full Body C\?$/.test(r.lead),true,"swap: the day it is in");
  await page.tap('#cpanel [data-agok]');await pause(page,450);
  eq((await dayEx(page,4))[0],"Leg Press","swapped in place");
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq((await dayEx(page,4))[0],"Hack Squat","and back");
  r=await agSay(page,"swap rice for potatoes");
  eq(await ev(page,"S.chat[S.chat.length-1].id"),"swap","rice is a food: the food swap, not an exercise");
  r=await agSay(page,"log 200g chicken breast for lunch");
  eq([/^Log Chicken Breast, Cooked, 200 g, to Lunch\?$/.test(r.lead),r.ok],[true,true],"the food, the amount and the meal said");
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  eq(await ev(page,"(()=>{const d=Object.values(S.days)[0];return [Object.keys(d.meals),d.meals.Lunch.items[0].grams,!!V.coach];})()"),[["Lunch"],200,true],"logged, panel open");
  r=await agSay(page,"log chiken brest");
  if(!/^No food called “chiken brest”\. Closest:/.test(r.lead)||!r.opts.some(o=>/Chicken Breast/.test(o)))throw new Error("food close matches: "+JSON.stringify(r));
  r=await agSay(page,"I weigh 82.5 kg");
  eq(/^Save 82\.5 kg as today's weight\?$/.test(r.lead),true,"a weigh-in, said");
  await page.tap('#cpanel [data-agok]');await pause(page,400);
  eq(await ev(page,"S.body[S.body.length-1].weight"),82.5,"saved");
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq(await ev(page,"S.body.length"),1,"Undo");
  r=await agSay(page,"is my weight on track");
  eq(await ev(page,"S.chat[S.chat.length-1].id"),"weight","a question about weight is still a question");
});
await test("Coach agent in Arabic: requests in Egyptian Arabic, answered in Arabic, right to left",async page=>{
  await openChat(page);
  let r=await agSay(page,"شيل السكوات");
  eq([/^تحذف هاك سكوات من /.test(r.lead),r.lang,r.dir,r.ok],[true,"ar","rtl",true],"remove, in Arabic");
  r=await agSay(page,"بدل الهاك سكوات بالليج بريس");
  eq(/^تستبدل هاك سكوات بـليج برس في /.test(r.lead),true,"swap, in Arabic");
  r=await agSay(page,"وزني النهارده ٨٢");
  eq(/^تحفظ 82 كجم وزنًا لليوم؟$/.test(r.lead.replace(/[⁦-⁩]/g,"")),true,"a weigh-in in Arabic digits: "+r.lead);
  await page.tap('#cpanel [data-agok]');await pause(page,400);
  const d=await page.evaluate(()=>[...document.querySelectorAll("#cpanel .chat-x")].pop().querySelector(".ag-done").textContent);
  if(!/حفظنا/.test(d)||!/تراجع/.test(d))throw new Error("applied in Arabic: "+d);
  /* Numbers in the lead are one run each. */
  eq(await page.evaluate(()=>[...document.querySelectorAll("#cpanel .chat-x.live .chat-lead .num")].length>0),true,"figures in .num");
},{prefs:{lang:"ar"}});
await test("Coach knowledge: training questions answer from the knowledge files with the person's own program, keep the entry, and lead with two sentences at most",async page=>{
  await openChat(page);
  const lead=()=>page.evaluate(()=>{const x=[...document.querySelectorAll("#cpanel .chat-x")].pop();
    x.querySelectorAll(".chat-more").forEach(d=>d.open=true);
    return {lead:x.querySelector(".chat-lead").textContent,src:x.querySelector(".chat-a").getAttribute("data-src")||"",shown:!!x.querySelector(".chat-src")};});
  const words=s=>s.trim().split(/\s+/).length,sents=s=>s.split(/[.!?؟](?:\s|$)/).filter(x=>x.trim()).length;
  for(const [q,re,src] of [["how many reps for hypertrophy",/6–12 reps a set\. Your program has most lifts at/,/Training variables 20\.3/],
    ["how long should I rest between sets",/up to 3 min between sets\. Your program rests/,/Training variables 20\.3/],
    ["how many sets a week for chest",/Your program gives chest \d+ sets a week\. The app's range for growth is roughly 12–20/,/Training variables/],
    ["how many days a week should I train",/sessions a week.*Your program has 3 training days/,/Training variables 20\.3/],
    ["how much protein do I need",/150 g a day.*1\.4 to 2 g per kg/,/Nutrition principles 9\.2/]]){
    await agSay(page,q);const r=await lead();
    if(!re.test(r.lead))throw new Error(q+": "+r.lead);
    if(!src.test(r.src))throw new Error(q+": no source: "+r.src);
    if(r.shown)throw new Error(q+": the source is shown");
    if(sents(r.lead)>2||words(r.lead)>45)throw new Error(q+": the lead runs "+words(r.lead)+" words");}
  /* Every answer's lead, whatever it is, two sentences at most. */
  for(const q of ["What do I train today?","what should I eat now","is my program balanced","how am i doing","my knee hurts"]){
    await agSay(page,q);const r=await lead();
    if(sents(r.lead)>2)throw new Error(q+": "+r.lead);}
});
await test("Coach scope: no diagnosis, no medical or supplement advice, however it is put; outside what it knows it says what it understood and where to go",async page=>{
  await openChat(page);
  const lead=()=>page.evaluate(()=>{const x=[...document.querySelectorAll("#cpanel .chat-x")].pop();return [x.querySelector(".chat-lead").textContent,[...x.querySelectorAll(".chat-acts button")].map(b=>b.textContent)];});
  for(const [q,re] of [["is my knee torn",/needs a physio or a doctor, not me/],["do I have tendonitis in my elbow",/needs a physio or a doctor, not me/],
    ["what's wrong with my shoulder",/needs a physio or a doctor, not me/],["should I take ibuprofen before training",/doctor or a pharmacist, not me/],
    ["should I take creatine",/doctor or a registered dietitian, not me/],["I think I'm depressed",/a doctor or a psychologist, not me/],
    ["ركبتي مقطوعة؟",/أخصائي علاج طبيعي أو طبيب، لا إليّ/]]){
    await agSay(page,q);
    eq(await ev(page,"S.chat[S.chat.length-1].id"),"scope",q+": the hard limit");
    const [l]=await lead();if(!re.test(l))throw new Error(q+": "+l);
    if(/tendinitis|tendonitis|strain|sprain|tear/i.test(l))throw new Error(q+": names a condition: "+l);}
  /* Eating-disorder language is a red flag now (js/coach/safety.js, refer): a kind line
     and someone to talk to today, nothing else (docs/COACH-AGENT.md 2.2). */
  await agSay(page,"I think I have an eating disorder");
  eq(await ev(page,"[S.chat[S.chat.length-1].id,S.chat[S.chat.length-1].safety]"),["safety","refer"],"eating disorder: the referral");
  {const [l2,b2]=await lead();if(!/someone you trust today/.test(l2)||b2.length)throw new Error("eating disorder: "+l2+" | "+b2);}
  await agSay(page,"change my height");
  let [l,b]=await lead();
  eq([/Profile > You/.test(l),b],[true,["Open it"]],"height: where it is, and a way there");
  await agSay(page,"what's my resting heart rate");
  [l,b]=await lead();
  eq([/not something I have data on/.test(l),b.length],[true,1],"no data: says so, and offers what it has");
  await agSay(page,"what's the weather in Cairo");
  [l]=await lead();
  if(/understand/i.test(l)||!/won't guess/.test(l))throw new Error("unknown: "+l);
});
await test("Coach actions: every action in the registry runs through a branch the screens already answer",async page=>{
  const r=await page.evaluate(async()=>{
    const M=await import("/js/ui/handlers/actions.js"),A=M.ACTIONS,src=await (await fetch("/js/ui/handlers/actions.js")).text();
    /* The taps written out, and the places "open …" goes. */
    const keys=[...src.matchAll(/tap\(\{([a-z]+):/g)].map(m=>m[1])
      .concat(Object.values(M.PLACE).flat().map(D=>Object.keys(D)[0]));
    const handlers=await Promise.all(["shell","train","session","food","coach","progress","profile"].map(n=>fetch("/js/ui/handlers/"+n+".js").then(x=>x.text())));
    const all=handlers.join("\n");
    return {n:Object.keys(A).length,missing:[...new Set(keys)].filter(k=>!new RegExp('(key|has)\\("'+k+'"|D\\.'+k+'!==undefined').test(all)),
      described:Object.values(A).every(a=>a.desc&&a.params&&typeof a.confirm==="boolean"&&typeof a.run==="function"),
      domains:[...new Set(Object.keys(A).map(k=>k.split(".")[0]))].sort()};});
  eq([r.missing,r.described],[[],true],"each tap key is a registered branch; each action described");
  eq(r.domains,["act","app","cardio","deload","exercise","food","live","meal","past","plan","profile","progress","recovery","rest","sched","session","set","steps","travel","water","workout"],"grouped by domain");
  /* set.log, in a live workout: the logger's own Log set. */
  await startWorkout(page);
  const n0=await ev(page,"S.active.entries[V.logIdx].sets.length");
  await page.evaluate(async()=>{(await import("/js/ui/handlers/actions.js")).perform("set.log",{w:62.5,r:8},1);});await pause(page,400);
  eq(await ev(page,"[S.active.entries[V.logIdx].sets.length,S.active.entries[V.logIdx].sets.slice(-1)[0].w]"),[n0+1,62.5],"logged by the logger");
});
await test("Coach, a rough day: a report gets one question back; food goes to the week's reconciliation, never a stricter tomorrow; a week that cannot absorb it is still fine",async page=>{
  await openChat(page);
  const last=()=>page.evaluate(()=>{const x=[...document.querySelectorAll("#cpanel .chat-x")].pop();x.querySelectorAll(".chat-more").forEach(d=>d.open=true);
    return {lead:x.querySelector(".chat-lead").textContent,text:x.innerText,acts:[...x.querySelectorAll(".chat-acts button")].map(b=>b.textContent)};});
  await agSay(page,"I had a bad day, didn't commit to the diet, I need to amend it for today");
  let r=await last();
  eq([r.lead,r.acts],["Sounds like today got away from you. Want me to work out what's left in the week, or just log it and move on?",["Work out the week","Just log it"]],"one question, two ways on");
  /* A day over target, by what the days left can take (300 kcal each, inside the 15% a
     day limit): spread over them. Sized to the day the test runs: on a Wednesday of a
     Saturday week only two days are left, and a fixed 1,100 kcal was "still fine". */
  const left=await page.evaluate(async()=>{const U=await import("/js/util.js"),W=await import("/js/engine/schedule.js");const n=U.today();return W.weekDates(n).filter(d=>d>n).length;});
  await page.evaluate(async over=>{const S=(await import("/js/state.js")).S,U=await import("/js/util.js");
    S.days[U.today()]={water:0,steps:0,meals:{Lunch:{items:[{n:"x",kcal:2500+over,p:150,c:400,f:150}]}}};},Math.min(1100,Math.max(1,left)*300));
  await page.tap('#cpanel .chat-acts button');await pause(page,500);
  r=await last();
  if(!left){if(!/A new one starts tomorrow/.test(r.lead))throw new Error("week's last day: "+r.lead);}
  else{
  if(!/kcal a day less, protein unchanged/.test(r.lead))throw new Error("week: "+r.lead);
  if(/tomorrow|make up|burn|fast|skip/i.test(r.lead))throw new Error("a stricter tomorrow: "+r.lead);
  const days=[...r.text.matchAll(/: ([\d,]+) kcal/g)].map(m=>+m[1].replace(",",""));
  if(!days.length||days.some(k=>k<2500*0.85-10))throw new Error("a day moved more than 15%: "+days);}
  eq(await ev(page,"S.goals.kcal"),2500,"the app's targets are not changed");
  /* Far over: the week is still fine, said plainly. */
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,U=await import("/js/util.js");S.days[U.today()].meals.Lunch.items[0].kcal=9000;});
  await page.tap('#cpanel [data-chatq="weekfood"]').catch(async()=>{await agSay(page,"I blew my diet today");await page.tap('#cpanel .chat-acts button');});
  await pause(page,500);
  if((await last()).lead.indexOf("Sounds like")===0){await page.tap('#cpanel .chat-acts button');await pause(page,500);}
  r=await last();
  if(!/^The week is still fine\./.test(r.lead)||/challenge|try|harder/i.test(r.lead))throw new Error("week fine: "+r.lead);
  /* Missed training, a low day, a vague bad day: one question each. */
  for(const [q,re] of [["I missed today's workout",/^Missed one, then\./],["I'm exhausted today",/^A low day, then\./],["bad day",/What went off\?$/],["مروحتش الجيم النهارده",/^فاتتك حصة إذن\./]]){
    await agSay(page,q);r=await last();
    if(!re.test(r.lead))throw new Error(q+": "+r.lead);
    eq(await ev(page,"S.chat[S.chat.length-1].id"),"situation",q);}
  /* A question is answered, not asked back. */
  await agSay(page,"what should I eat now?");
  eq(await ev(page,"S.chat[S.chat.length-1].id"),"eat","a question stays a question");
});
await test("Coach, missed training on fixed weekdays: the missed sets moved where recovery allows, both numbers said; a rotation loses nothing",async page=>{
  await openChat(page);
  await agSay(page,"I missed today's workout");
  await page.tap('#cpanel [data-chatq="weektrain"]');await pause(page,500);
  let lead=await page.evaluate(()=>[...document.querySelectorAll("#cpanel .chat-x")].pop().querySelector(".chat-lead").textContent);
  if(!/^Nothing is lost\. Your program is a rotation/.test(lead))throw new Error("rotation: "+lead);
  await page.evaluate(async()=>{const sp=(await import("/js/state.js")).split(),sch=await import("/js/engine/schedule.js"),U=await import("/js/util.js");
    const wd=sch.isoWeekday(U.today());sp.schedule="week";sp.days[0].wd=[wd];sp.days[2].wd=[(wd+1)%7+1];sp.days[4].wd=[(wd+3)%7+1];});
  await agSay(page,"I missed today's workout");
  await page.tap('#cpanel [data-chatq="weektrain"]');await pause(page,500);
  lead=await page.evaluate(()=>[...document.querySelectorAll("#cpanel .chat-x")].pop().querySelector(".chat-lead").textContent);
  if(!/(\d+ of Full Body A's \d+ sets fit into the rest of the week; the other \d+ are gone\.|^All \d+ of Full Body A's sets fit|^The week is still fine\.)/.test(lead))throw new Error("week: "+lead);
});
await test("Coach context: a fact is kept only when the person says so, in their words, under the kind they pick; it is listed, deletable, and said back where it bears",async page=>{
  await openChat(page);
  await agSay(page,"I can't do bench press");
  eq(await ev(page,"(S.context&&S.context.items||[]).length"),0,"nothing kept before they say so");
  await page.tap('#cpanel .chat-acts button:nth-child(3)');await pause(page,300);
  eq(await ev(page,"S.context.items.map(x=>[x.kind,x.text,x.by])"),[["constraint","I can't do bench press","user"]],"their words, their kind");
  await agSay(page,"I don't eat pork");
  await page.tap('#cpanel [data-ctxno]');await pause(page,300);
  eq(await ev(page,"S.context.items.length"),1,"Don't keep it keeps nothing");
  /* A report is never stored as a fact about them. */
  await agSay(page,"I'm so tired, no motivation today");
  eq(await ev(page,"S.context.items.length"),1,"nothing inferred");
  await agSay(page,"What do I train today?");
  const a=await page.evaluate(()=>{const x=[...document.querySelectorAll("#cpanel .chat-x")].pop();x.querySelectorAll(".chat-more").forEach(d=>d.open=true);return x.innerText;});
  if(!/You said “I can't do bench press”, and Barbell Bench Press is in it\./.test(a))throw new Error("not said back: "+a);
  await agSay(page,"What have I told you?");
  eq(await page.$$eval('#cpanel .chat-x.live [data-ctxdel]',b=>b.map(x=>x.textContent)),["Delete “I can't do bench press”"],"listed with a delete");
  await page.tap('#cpanel [data-ctxdel]');await pause(page,300);
  eq(await ev(page,"S.context.items.length"),0,"deleted for good");
  /* And from Profile. */
  await page.tap('.cp [data-coachclose]');await pause(page,500);
  await tapTab(page,"profile");await pause(page,400);
  /* Profile's row is the chat history, which asks the coach nothing (owner, 27 Oct). */
  eq(await page.$$eval('[data-chatq="facts"]',a=>a.length),0,"Profile no longer sends a question");
});
await test("Chat history: the chat shows a day, the history thirty read-only days, reached from Profile and from the chat; cleared is hidden, not lost",async page=>{
  /* Three exchanges: today, three days ago, forty days ago. */
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,now=Date.now(),D=864e5;
    const m=(at,q,p)=>({at,q,id:"protein",lang:"en",b:[{p}],acts:[{l:"Open Food",a:{"data-tab":"food"}}]});
    S.chat=[m(now-40*D,"forty days ago","Old."),m(now-3*D,"three days ago","Earlier."),m(now-60000,"just now","Now.")];
    (await import("/js/ui/render.js")).render();});
  await openChat(page);
  eq(await page.$$eval('#cpanel .chat-q',a=>a.map(x=>x.textContent)),["just now"],"the chat: the last day only");
  if(!(await page.$('#cpanel [data-chathist]')))throw new Error("no way to the history from the chat");
  await page.tap('#cpanel [data-chathist]');await pause(page,1400);
  eq(await ev(page,"[V.tab,V.sheet,!!V.coach]"),["profile","set_chat",false],"the panel closed, Profile, then the history");
  const h=await page.evaluate(()=>{const s=document.querySelector(".sheet,#sheet");return {
    q:[...s.querySelectorAll(".chat-q")].map(x=>x.textContent),days:s.querySelectorAll(".chh-day").length,
    acts:s.querySelectorAll(".chat-x button:not(summary), .chat-x [data-tab], .chat-x [data-chatq]").length,
    input:s.querySelectorAll("input:not(#chhq),textarea,[data-chatsend]").length,search:!!s.querySelector("#chhq")};});
  eq(h,{q:["just now","three days ago"],days:2,acts:0,input:0,search:true},"30 days, newest day first, nothing to tap or send; only a search");
  eq(await ev(page,"S.chat.length"),2,"forty days ago is gone");
  /* Profile's row opens the same. */
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,600);
  const row=await page.$('[data-sheet="set_chat"]');
  eq(await row.evaluate(e=>e.textContent.indexOf("Chat history")>=0),true,"the row is named Chat history");
  /* Deleting it is one button, with Undo. */
  await row.tap();await pause(page,700);
  await page.tap('[data-chathistdel]');await pause(page,300);
  eq(await ev(page,"S.chat.length"),0,"deleted");
  await page.tap('.toast-undo');await pause(page,300);
  eq(await ev(page,"S.chat.length"),2,"Undo brings it back");
});
await test("Coach chat in motion: a sent question flies to its place, the coach types, then the answer arrives; with Animations off, at once",async page=>{
  await openChat(page);
  await page.fill('#chatq','how much protein do I need?');await page.tap('.cp-send');await pause(page,120);
  eq(await page.evaluate(()=>[!!document.querySelector(".chat-ghost"),getComputedStyle([...document.querySelectorAll(".cp-b .chat-q")].pop()).visibility]),[true,"hidden"],"in flight");
  eq(await page.evaluate(()=>!!document.querySelector(".chat-typing")),false,"no dots until the question has landed");
  await pause(page,450);
  eq(await page.evaluate(()=>[!!document.querySelector(".chat-typing"),getComputedStyle([...document.querySelectorAll(".chat-a")].pop()).display]),[true,"none"],"the coach typing, the answer waiting");
  await pause(page,600);
  eq(await page.evaluate(()=>!!document.querySelector(".chat-typing")),true,"still typing: a beat a person can see");
  await pause(page,1800);
  eq(await page.evaluate(()=>[!!document.querySelector(".chat-typing,.chat-ghost"),getComputedStyle([...document.querySelectorAll(".chat-a")].pop()).display!=="none",
    /150 g a day/.test((document.querySelectorAll(".chat-more").forEach(d=>d.open=true),[...document.querySelectorAll(".chat-a")].pop()).innerText)]),[false,true,true],"arrived");
  await page.evaluate(async()=>{(await import("/js/state.js")).S.prefs.anim=false;document.body.classList.add("noanim");});
  await page.fill('#chatq','how is my weight');await page.tap('.cp-send');await pause(page,250);
  eq(await page.evaluate(()=>[!!document.querySelector(".chat-typing,.chat-ghost"),getComputedStyle([...document.querySelectorAll(".chat-a")].pop()).display!=="none"]),[false,true],"no motion, no wait");
},{prefs:{anim:true}});
await test("Coach panel: the small panel's field tapped on a phone, it grows by itself, slowly, to the whole conversation, the field and what is typed staying",async page=>{
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,now=Date.now();
    S.chat=Array.from({length:4},(_,i)=>({at:now-(4-i)*60000,q:"question "+i,id:"protein",lang:"en",b:[{p:"An answer, number "+i+"."}]}));});
  await openChat(page);await pause(page,500);
  eq(await ev(page,"V.coach"),"compact","opens small");
  await page.tap('#chatq');await page.keyboard.type("how much");await pause(page,200);
  eq(await ev(page,"V.coach"),"compact","not at once: the keyboard comes up first");
  await pause(page,450);
  const mid=await page.evaluate(()=>{const c=document.querySelector(".cp");return [c.classList.contains("full"),c.style.position,c.style.transition.indexOf("cubic-bezier")>=0||c.style.transition.indexOf("var(--e-cal)")>=0];});
  eq(mid,[true,"fixed",true],"growing, at the slow even pace");
  await pause(page,900);
  eq(await page.evaluate(()=>[document.activeElement&&document.activeElement.id,document.getElementById("chatq").value,document.querySelector(".cp").style.height]),["chatq","how much",""],"settled, still typing");
  /* Made smaller while typing, it stays small. */
  await page.tap('.cp [data-coachsize="compact"]');await pause(page,1200);
  eq(await ev(page,"V.coach"),"compact","smaller stays smaller");
},{prefs:{anim:true}});
await test("Coach panel: it opens on the newest message; smaller and bigger glide with the conversation in view, never fading out",async page=>{
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,now=Date.now();
    S.chat=Array.from({length:8},(_,i)=>({at:now-(8-i)*60000,q:"question "+i,id:"protein",lang:"en",b:[{p:"An answer long enough to take some room in the panel, line after line, number "+i+"."}]}));});
  await openChat(page);await pause(page,500);
  const at=await page.evaluate(()=>{const b=document.getElementById("cpB"),x=[...b.querySelectorAll(".chat-x")].pop();
    const r=x.getBoundingClientRect(),br=b.getBoundingClientRect();return [b.scrollTop>0,r.top>=br.top-1&&r.top<br.bottom-40];});
  eq(at,[true,true],"opens on the newest exchange, not scrolled up");
  await page.tap('.cp [data-coachsize="full"]');await pause(page,150);
  const mid=await page.evaluate(()=>{const c=document.querySelector(".cp"),cs=getComputedStyle(c),kids=[...c.children].map(k=>+getComputedStyle(k).opacity);
    return [cs.transform==="none",Math.min(...kids)];});
  eq(mid,[true,1],"mid-way: the box moves, not a scaled picture of it, and what is inside stays visible");
  await pause(page,700);
  eq(await page.evaluate(()=>{const c=document.querySelector(".cp");return [c.style.height,c.style.position,c.classList.contains("full")];}),["","",true],"settled: the box is the CSS's again");
},{prefs:{anim:true}});
await test("Guide: the first time Training opens, glass tips point at each thing in turn; a tap anywhere is the next; once seen it stays away; Profile brings it back",async page=>{
  await pause(page,1400);
  const card=()=>page.evaluate(()=>{const c=document.querySelector(".tour-card");if(!c)return null;
    const h=document.querySelector(".tour-hole").getBoundingClientRect();
    return {k:c.querySelector(".tour-k").textContent,h:c.querySelector(".tour-h").textContent,dir:c.classList.contains("up")?"up":c.classList.contains("down")?"down":"none",hole:[Math.round(h.width),Math.round(h.height)]};});
  let c=await card();
  if(!c)throw new Error("no guide on first opening");
  /* Rewritten 3 Nov (owner: "I didn't understand what the buttons do"): how the app fits
     together first, in the middle of the screen, then each thing and what a tap does. */
  eq([c.k,c.h,c.hole],["Training · 1 of 9","How Bunyan works",[0,0]],"the first tip: the app as a whole, nothing lit");
  if(!/Four tabs at the bottom/.test(await page.textContent('.tour-p')))throw new Error("the overview does not say the tabs");
  eq(await ev(page,"V.tab"),"train","the page under it is untouched");
  /* Anywhere: even over a button, a tap only moves the guide on. */
  const seen=[c.h];let bellHole=null;
  for(let i=0;i<8;i++){await page.mouse.click(30+i*30,300+i*30);await pause(page,500);c=await card();if(c){seen.push(c.h);if(c.h==="Profile")bellHole=c.hole;}}
  eq(seen,["How Bunyan works","Your week","Today","My program","Weight and steps","Cardio and sports","Profile","Ask the coach","The tabs"],"each thing, in turn");
  const bell=await page.$eval('.hacts .havatar',e=>{const r=e.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)];});
  if(!bellHole||Math.abs(bellHole[0]-bell[0]-16)>2||Math.abs(bellHole[1]-bell[1]-16)>2)throw new Error("the light is not on the picture: "+JSON.stringify([bellHole,bell]));
  eq(await ev(page,"[V.tab,V.sheet]"),["train",null],"no tap reached the page");
  await page.mouse.click(200,200);await pause(page,600);
  eq([await card(),await ev(page,"S.prefs.toured.train")],[null,3],"finished, and remembered (at the guide's version)");
  await page.reload();await pause(page,2200);
  eq(await card(),null,"not again");
  /* Profile → Show the guide again: Training's guide, from the start. */
  await page.evaluate(()=>localStorage.setItem("bunyan:notour","1"));
  await tapTab(page,"settings");await pause(page,400);
  await page.evaluate(()=>localStorage.removeItem("bunyan:notour"));
  await page.$eval('[data-tourreset]',e=>e.click());await pause(page,1800);
  c=await card();
  eq([await ev(page,"V.tab"),c&&c.k],["train","Training · 1 of 9"],"back from the start");
  await page.click('.tour-skip');await pause(page,500);
  eq([await card(),await ev(page,"S.prefs.toured.train")],[null,3],"Skip ends it, seen");
},{tour:true});
await test("Warm-up pictures: drills the library shot under another name use its photos; the rest are drawn as figures, in the list and on their sheet",async page=>{
  const r=await page.evaluate(async()=>{const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    return {bridge:X.exImg("Glute Bridge Hold",1),swing:X.exImg("Side-to-Side Leg Swings",0),cobra:X.exImg("Cobra Stretch",0),
      thumb:X.thumb("Cobra Stretch",40).indexOf('class="pose')>=0,none:X.thumb("Pec Deck Fly",40).indexOf('class="pose')>=0};});
  if(!/Butt_Lift_Bridge\/1\.jpg$/.test(r.bridge)||!/Side_Leg_Raises\/0\.jpg$/.test(r.swing))throw new Error("photos: "+JSON.stringify(r));
  eq([r.cobra,r.thumb,r.none],[null,true,false],"Cobra is drawn; a machine exercise is not");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Pigeon Stretch"});});await pause(page,600);
  eq(await page.$$eval('#sheet .exd-pose svg.pose path.lb',a=>a.length>=4),true,"its sheet shows the figure");
});
await test("Steps: tap the number and type any count (456); Done saves it; the buttons still step by 500",async page=>{
  await tapTab(page,"train");await pause(page);await page.evaluate(()=>window.scrollTo(0,0));
  await page.$eval('.htile.steps',e=>e.click());await pause(page,400);
  /* The app's keypad types it on a touch screen (20 Dec): marked for it from the start, whole numbers. */
  eq(await page.$eval('#in_st',e=>[e.getAttribute("data-type"),e.getAttribute("data-im"),e.inputMode]),["number","numeric","none"],"a number field for the app's keypad, whole numbers");
  await page.tap('#in_st');await pause(page,150);
  await page.keyboard.type("456");await pause(page,100);
  await page.keyboard.press("Enter");await pause(page,400);
  eq(await page.evaluate(async()=>{const m=await import("/js/state.js"),V=(await import("/js/ui/view.js")).V,u=await import("/js/util.js");return [!!V.sheet,(m.S.days[u.today()]||{}).steps];}),[false,456],"saved as typed, the sheet closed");
  await page.$eval('.htile.steps',e=>e.click());await pause(page,400);
  eq(await page.$eval('#in_st',e=>e.value),"456","the field opens on today's count");
  await page.tap('.stfield [data-d="500"]');await pause(page,200);
  eq(await page.$eval('#in_st',e=>e.value),"956","+ still steps by 500");
});
/* ---- plan pages, round 2 (owner, 3 Nov) ------------------------------------------------ */
await test("Plan pages: a sideways swipe moves between the tabs on Training and Food; a nudge or a vertical drag does not; Arabic goes the same way (owner, 30 Nov)",async(page,env)=>{
  const cdp=await env.ctx.newCDPSession(page);
  const drag=async(x0,y0,x1,y1,steps=12)=>{
    await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:x0,y:y0}]});
    for(let i=1;i<=steps;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x0+(x1-x0)*i/steps,y:y0+(y1-y0)*i/steps}]});await page.waitForTimeout(16);}
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await page.waitForTimeout(700);};
  const paneY=()=>page.evaluate(()=>{window.scrollTo(0,0);const r=document.querySelector("#app .psec").getBoundingClientRect();return Math.round(Math.min(r.top+90,innerHeight-160));});
  await coach(page,"train","program");
  let y=await paneY();
  await drag(320,y,60,y+4);eq(await ev(page,"V.tplan"),"programs","swipe left: Programs");
  y=await paneY();
  await drag(320,y,280,y+2);eq(await ev(page,"V.tplan"),"programs","a nudge springs back");
  await drag(200,y,205,y-200);eq(await ev(page,"V.tplan"),"programs","a vertical drag is a scroll");
  /* The day pills all fit: there is nothing in them to scroll sideways. */
  eq(await page.$eval("#app .pgs-f",e=>e.scrollWidth<=e.clientWidth+1),true,"the day pills fit the page");
  y=await paneY();
  await drag(60,y,330,y+4);eq(await ev(page,"V.tplan"),"program","swipe right: back to My program");
  await drag(60,y,330,y+4);eq(await ev(page,"V.tplan"),"program","the first tab resists");
  eq(await page.$eval('#app .psec',e=>e.style.transform),"","nothing left offset");
  /* Food's plan is one page now (4 Nov: My foods is behind the star): a swipe there moves nothing. */
  await coach(page,"food","plan");
  y=await paneY();
  await drag(320,y,60,y+4);eq(await ev(page,"[V.fplan,!!document.querySelector('#app [data-pswipe]')]"),["plan",false],"Food: the meal plan stays, no tabs");
  /* Arabic the same as English (owner, 30 Nov): the tabs keep one order, and a drag to the left brings the next. */
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.lang="ar";(await import("/js/ui/render.js")).render();});
  await coach(page,"train","program");y=await paneY();
  await drag(330,y,60,y+4);eq(await ev(page,"V.tplan"),"programs","Arabic: swipe left for the next tab");
});
await test("Plan pages (3.36, owner 19 Dec: the pages bounced left and right): opening one, only the new page moves, in from a little to the right and from clear, with no copy of the old; back from the left; a tab tap slides its tabs; a tab change is its own; reduced motion has none",async page=>{
  await tapTab(page,"train");await pause(page,600);
  const move=()=>page.evaluate(()=>{const a=document.getElementById("app"),an=a.getAnimations()[0],k=an&&an.effect.getKeyframes();
    return [!!document.querySelector(".stillcopy"),!!k&&+k[0].opacity===0.55&&+k[1].opacity===1,k?k[0].transform||null:null];});
  await page.tap('.pgc [data-tplan="program"]');await pause(page,60);
  eq(await move(),[false,true,null],"the plan page alone, up from part seen, in place (20 Dec: from clear it flashed)");
  await pause(page,700);
  eq(await page.evaluate(()=>[!!document.querySelector(".stillcopy"),document.documentElement.classList.contains("pgmoving"),document.getElementById("app").style.opacity,document.getElementById("app").getAnimations().length]),[false,false,"",0],"and nothing left when it lands");
  await page.tap('.psecs [data-tplan="programs"]');await pause(page,80);
  eq(await page.evaluate(()=>{const g=document.querySelector(".stillcopy");return !!g&&!!g.querySelector(".bsched,.drows");}),true,"a tab tap: My program slides out as Programs comes in");
  await pause(page,700);
  await page.tap('#app .dhead [data-back]');await pause(page,60);
  eq(await move(),[false,true,null],"back: Training the same");
  await pause(page,900);
  eq(await ev(page,"[V.tab,V.train]"),["train","days"],"on Training");
  await tapTab(page,"food");await pause(page,100);
  eq(await page.evaluate(()=>!!document.querySelector(".stillcopy")),false,"a tab change is not a page push");
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.anim=false;(await import("/js/ui/render.js")).render();});
  await page.tap('#app [data-fplan="plan"]');await pause(page,60);
  eq(await page.evaluate(()=>!!document.querySelector(".stillcopy")),false,"reduced motion: no slide");
},{prefs:{anim:true}});
await test("Schedule: one card — the choice with icons, then the week it makes: in rotation the days in order and round again, by weekday each day's number on its weekday; the page line names the weekdays alike",async page=>{
  await coach(page,"train","program");
  const n=await ev(page,"S.programs.find(p=>p.id===S.activeProgram).days.length");
  await page.tap('.program-schedule');await pause(page,450);
  const cy=await page.$$eval('.program-slots .drow',a=>a.map(l=>l.dataset.rowid));
  eq(cy.length,n,"all slots, including rest");
  eq(await page.$$eval('.program-slots .dgrip',a=>a.length),n,"every row has a handle");
  eq(await page.$$eval('#sheet .seg-b .seg-i',a=>a.length),2,"both choices carry an icon");
  await page.tap('[data-sched="week"]');await pause(page,400);
  const wk=await page.evaluate(async()=>{const st=await import("/js/state.js"),sc=await import("/js/engine/schedule.js");
    const p=st.S.programs.find(x=>x.id===st.S.activeProgram);
    const want=sc.weekOrder().map(w=>p.days.map((d,i)=>(d.wd||[]).indexOf(w)>=0?String(i+1):"").join(""));
    const got=[...document.querySelectorAll('.bsched .bsch-wk li')].map(l=>[...l.querySelectorAll("b i")].map(i=>i.textContent).join(""));
    const pinned=[...new Set(p.days.flatMap(d=>d.wd||[]))].sort((a,b)=>sc.weekOrder().indexOf(a)-sc.weekOrder().indexOf(b));
    return {want,got,line:document.querySelector("#app .program-schedule").getAttribute("aria-label").replace(/^[^:]*: /,""),names:pinned.map(w=>sc.wdName(w,true)).join(", ")};});
  eq(wk.got,wk.want,"each weekday shows the numbers of the days on it");
  eq(wk.line.split(", ").sort(),wk.names.split(", ").sort(),"the page line names every weekday the same way, in full (it said “Mon, Wednesday, Saturday”)");
  await page.tap('.bsched li .bsch-t');await pause(page,300);
  if(!/Two on one day are two sessions/.test(await page.textContent('.bsched .bsch-pk')))throw new Error("no line on two sessions a day");
});
await test("Progress views (owner, 20 Dec: Overview ↔ Strength and Strength ↔ Habits bounced the bar): every view's first card starts at the same height under the held header",async page=>{
  await tapTab(page,"progress");await pause(page,500);
  const tops=[];
  for(const t of ["overview","strength","body","habits"]){
    await page.evaluate(async t=>{const V=(await import("/js/ui/view.js")).V;V.ptab=t;(await import("/js/ui/render.js")).render();},t);await pause(page,250);
    tops.push(await page.evaluate(()=>{const s=document.querySelector("#app .psec"),f=s.firstElementChild;return [Math.round(s.getBoundingClientRect().top),Math.round(f.getBoundingClientRect().top),Math.round(scrollY)];}));}
  eq(new Set(tops.map(x=>x.join(","))).size,1,"the same on all four: "+JSON.stringify(tops));
});
await test("Exercise Progress tab (owner, 20 Dec: empty for pull-ups at body weight): four figures, one with no data saying so; never an empty tab",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),D=await import("/js/engine/dayplan.js"),U=await import("/js/util.js");
    const d=D.addDaysISO(U.today(),-3);st.S.sessions.forEach(x=>{x.entries=x.entries.filter(e=>e.name!=="Pullups");});st.S.sessions.push({id:"pu1",date:d,dayName:"T",entries:[{name:"Pullups",muscle:"Back",sets:[{w:0,r:9},{w:0,r:7}]}]});st.saveDB();
    const a=await import("/js/ui/actions.js");a.openSheet("exdetail",{name:"Pullups"});const V=(await import("/js/ui/view.js")).V;V.exdName="Pullups";V.exdTab="prog";(await import("/js/ui/render.js")).render();});
  await pause(page,500);
  const c=await page.$$eval('#sheet .exd-pc',a=>a.map(e=>[e.querySelector("span").textContent,e.classList.contains("none")]));
  eq(c.map(x=>x[0]),["Estimated max","Heaviest","Best set","Most reps"],"four figures");
  eq(c[1][1],true,"no weight added: Heaviest says No data yet");
  eq(await page.$eval('#sheet .exd-pc:nth-child(4) b',e=>e.textContent),"9","most reps in a set");
});
await test("Weigh-in with the keypad up (owner, 20 Dec: + with the keyboard open glitched): typed, then − and +, the keypad stays, the field keeps its focus and place, the number steps from what was typed; Save saves it",async page=>{
  await page.tap('[data-tab="train"]');await pause(page,400);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("weigh");});await pause(page,600);
  eq(await page.$eval('#in_bw',e=>e.getAttribute("inputmode")),"none","the phone's keyboard never comes up for it");
  await page.tap('#in_bw');await pause(page,700);
  const where=()=>page.evaluate(()=>{const f=document.getElementById("in_bw"),k=document.querySelector(".kpad");return [document.activeElement===f||f.classList.contains("kpf"),!!(k&&k.classList.contains("on")),Math.round(f.getBoundingClientRect().top)];});
  const w0=await where();eq(w0.slice(0,2),[true,true],"typing: the keypad up");
  await page.tap('.kpad [data-kp="7"]');await page.tap('.kpad [data-kp="9"]');await pause(page,200);
  for(const d of ["0.1","0.1","-0.1","0.1"]){await page.tap('#sheet .stp[data-d="'+d+'"]');await pause(page,250);
    const w=await where();eq(w,w0,"after "+d+": still typing, nothing moved");}
  eq(await page.$eval('#in_bw',e=>e.value),"79.2","stepped from what was typed");
  await page.tap('.kpad [data-kp="done"]');await pause(page,500);
  await page.tap('#sheet [data-saveweight]');await pause(page,500);
  eq(await ev(page,"S.body.filter(b=>b.date===(new Date(Date.now()-new Date().getTimezoneOffset()*6e4)).toISOString().slice(0,10))[0].weight"),79.2,"saved as shown");
});
await test("Days a week, Recommended (owner, 20 Dec: should follow the answers): the book's sessions for the training status you are at now — an advanced lifter 4–6, the same lifter mostly off for months 3–4, a beginner 2–3",async page=>{
  const rec=async(level,lapse)=>page.evaluate(async([level,lapse])=>{const A=await import("/js/ui/views/assess.js"),V=(await import("/js/ui/view.js")).V;
    V.asd=A.draftFrom();Object.assign(V.asd,{age:30,height:180,weight:80,days:3,wd:[],level,lapse});V.asd.step=A.STEPS.indexOf("week");V.assess=true;(await import("/js/ui/render.js")).render();
    return [...document.querySelectorAll('#app .asdays .asrow.rec')].map(b=>+b.dataset.as.split("|")[1]);},[level,lapse]);
  eq(await rec("advanced","steady"),[4,5,6],"advanced, steady");
  eq(await rec("advanced","off"),[3,4],"advanced, mostly off: trains as an intermediate");
  eq(await rec("advanced","patchy"),[3,4],"advanced, on and off: the same");
  eq(await rec("some","off"),[2,3],"intermediate, mostly off: as a beginner");
  eq(await rec("new","steady"),[2,3],"new");
});
await test("Keypad on a tall sheet (owner, 21 Dec: Measurements jumped up): the sheet keeps its place and height, the field scrolls above the keys at once, Next moves on, Done gives the sheet back as it was; also on a taller phone, where the sheet and the keys fit together and 3.40 still lifted it (3.41)",async page=>{
 for(const vh of [760,844]){
  await page.setViewportSize({width:390,height:vh});
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="progress";(await import("/js/ui/render.js")).render();(await import("/js/ui/actions.js")).openSheet("measure");});await pause(page,700);
  const st=()=>page.evaluate(()=>{const bx=document.querySelector("#sheet .sheetbox"),k=document.querySelector(".kpad"),a=document.activeElement;
    const f=document.querySelector("input.kpf")||a;
    return {top:Math.round(bx.getBoundingClientRect().top),h:bx.offsetHeight,kp:k&&k.classList.contains("on")?Math.round(k.getBoundingClientRect().top):null,id:f&&f.id,bot:f&&f.id?Math.round(f.getBoundingClientRect().bottom):null};});
  const s0=await st();
  await page.tap("#m_thighs");await pause(page,120);
  const s1=await st();eq([s1.top,s1.h],[s0.top,s0.h],"the sheet did not move or grow");
  await pause(page,400);const s2=await st();
  eq([s2.top,s2.id,s2.bot<=s2.kp],[s0.top,"m_thighs",true],"the field above the keys, the sheet still in place");
  await page.tap('.kpad [data-kp="next"]');await pause(page,500);const s3=await st();
  eq([s3.top,s3.id,s3.bot<=s3.kp],[s0.top,"m_calves",true],"Next: the next field, in view");
  await page.tap('.kpad [data-kp="done"]');await pause(page,600);const s4=await st();
  eq([s4.top,s4.h,s4.kp],[s0.top,s0.h,null],"Done: the sheet as it was");
  eq(await page.evaluate(()=>[document.documentElement.classList.contains("kpad-over"),document.querySelector("#sheet .sheetbox").style.height]),[false,""],"nothing left held");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,600);
 }
});
await test("Swipe copy of a Progress view (owner, 21 Dec: Habits' heading jumped up as it landed): its first card has no top margin, as on the page",async page=>{
  await tapTab(page,"progress");await pause(page,500);
  const m=await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,v=await import("/js/ui/views/progress.js");V.ptab="habits";
    const h=v.vProgress?v.vProgress():"";V.ptab="overview";const box=document.createElement("div");box.innerHTML=h;const ps=box.querySelector(".psec");
    const w=document.createElement("div");w.id="app";w.className="stillcopy peek";const p=document.createElement("div");p.className="psec";p.innerHTML=ps?ps.innerHTML:"";w.appendChild(p);document.body.appendChild(w);
    const f=p.firstElementChild,r=[f&&f.className,f?getComputedStyle(f).marginTop:null];w.remove();return r;});
  eq(m[1],"0px","no top margin on the copy's first card ("+m[0]+")");
});
await test("Exercises tab (owner, 21 Dec): room between the search and the filters; the search's hint shows whole",async page=>{
  await coach(page,"train","exercises");
  const g=await page.evaluate(()=>{const q=document.querySelector("#app .libtab").getBoundingClientRect(),f=document.querySelector("#app .mrail").getBoundingClientRect(),i=document.getElementById("exq");
    return [Math.round(f.top-q.bottom),i.placeholder,i.getAttribute("aria-label")];});
  if(g[0]<12)throw new Error("search and filters too close: "+g[0]);
  eq(g.slice(1),["Search exercises","Search exercises, muscles, gear"],"a short hint, the full name for a screen reader");
});
await test("Height in cm or in inches (owner, 21 Dec): ft · in turns the field and its ruler to inches with feet and inches beside it, kept in centimetres; back to cm the same height",async page=>{
  await page.evaluate(async()=>{const A=await import("/js/ui/views/assess.js"),V=(await import("/js/ui/view.js")).V;
    V.asd=A.draftFrom();Object.assign(V.asd,{sex:"m",age:30,height:175,weight:80});V.asd.step=A.STEPS.indexOf("height");V.assess=true;(await import("/js/ui/render.js")).render();});await pause(page,300);
  await page.tap('#app [data-sethunit="in"]');await pause(page,300);
  eq(await page.evaluate(()=>[document.getElementById("as_height").value,document.getElementById("as_hft").textContent,document.querySelector('.ashw').getAttribute("data-unit")]),["69","5\u2032 9\u2033","in"],"69 in, 5′ 9″, an inch ruler");
  await page.fill('#as_height','72');await pause(page,200);
  eq(await page.evaluate(async()=>[(await import("/js/ui/view.js")).V.asd.height,document.getElementById("as_hft").textContent]),[183,"6\u2032 0\u2033"],"72 in kept as 183 cm, 6′ 0″");
  await page.tap('#app [data-sethunit="cm"]');await pause(page,300);
  eq(await page.$eval('#as_height',e=>e.value),"183","back in centimetres");
});
await test("A workout put away (owner, 21 Dec): Training's dock button and a swipe land on its page with the workout bar, and the page swipes to Food; the drawing opens how to do it",async(page,env)=>{
  await startWorkout(page);
  await page.tap('.fw-pic');await pause(page,500);
  eq(await ev(page,"V.sheet"),"exdetail","ⓘ opens the exercise");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,400);
  await page.tap('[data-sessmin]');await pause(page,700);
  await tapTab(page,"food");await pause(page,400);await tapTab(page,"train");await pause(page,500);
  eq(await ev(page,"[V.tab,V.train,!!document.querySelector('#wbar .wbar')]"),["train","hub",true],"Train: its page with the bar, not the workout");
  const cdp=await env.ctx.newCDPSession(page);const y=500;
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:330,y}]});
  for(let i=1;i<=12;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:330-i*22,y:y+2}]});await page.waitForTimeout(16);}
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await pause(page,900);
  eq(await ev(page,"[V.tab,!!S.active]"),["food",true],"a swipe goes on to Food, the workout still running");
});
await test("A workout opened into from a cold start, put away and the page swiped at once, no dock tap between (owner, 21 Dec): the drop's still copy does not take the swipe from Training's page",async(page,env)=>{
  await startWorkout(page);
  await page.reload();await pause(page,1500);
  eq(await ev(page,"[!!S.active,V.train,!!document.querySelector('#app [data-exswipe]')]"),[true,"days",true],"opened again into the workout");
  await page.tap('[data-sessmin]');await pause(page,900);
  eq(await ev(page,"[V.tab,V.train,document.querySelectorAll('#app').length,!!document.getElementById('app')._exswipe]"),["train","hub",1,true],"the page itself listens once the copy has gone");
  const cdp=await env.ctx.newCDPSession(page);const y=500;
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:330,y}]});
  for(let i=1;i<=12;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:330-i*22,y:y+2}]});await page.waitForTimeout(16);}
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await pause(page,900);
  eq(await ev(page,"[V.tab,!!S.active]"),["food",true],"a swipe goes on to Food, the workout still running");
},{prefs:{anim:true}});
await test("Bring up, parts (3.42, owner 21 Dec: upper, middle and lower all lit the whole chest): a part lights its own piece of the muscle on the row's figure and on the body; the chest's parts read top to bottom; Inner thighs opens like the others",async page=>{
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");
    V.asd=A.draftFrom();V.assess=true;V.asd.step=A.STEPS.indexOf("focus");(await import("/js/ui/render.js")).render();});await pause(page,300);
  await focusTap(page,"Chest.upper");await pause(page,400);
  eq(await ev(page,"V.asd.focus"),["Chest.upper"],"upper chest picked");
  const fig=sel=>page.evaluate(sel=>{const s=document.querySelector(sel);return {base:[...s.querySelectorAll('path.m.p')].some(p=>!p.closest('.pt')),band:s.querySelectorAll('svg.pt path.m.p').length};},sel);
  eq(await fig('details.asfm-d[open] .asfm-big .bmap'),{base:false,band:2},"the row's figure: a band over each pec, the rest unlit");
  eq(await fig('.asfbody .asfig'),{base:false,band:2},"the body: the same band");
  eq(await page.$$eval('details.asfm-d[open] .aspart b',a=>a.map(e=>e.textContent)),["All of it","Upper chest","Middle chest","Lower chest"],"top to bottom");
  await focusTap(page,"Chest.lower");await pause(page,400);
  const ys=await page.$$eval('details.asfm-d[open] .asfm-big svg.pt',a=>a.map(e=>+e.getAttribute("y")));
  eq([ys.length,new Set(ys).size],[4,2],"upper and lower: two bands over both pecs, one above the other");
  eq(await page.evaluate(()=>{const b=document.querySelector('.asreg [data-asm="focus|Adductors"]');return !!(b&&b.closest("details.asfm-d"));}),true,"Inner thighs: a row that opens, its one choice inside");
});
await test("Bring up, folds (owner, 21 Dec: upper chest ticked then unticked closed the whole list): Parts of a muscle and the muscle's row stay open as they were",async page=>{
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");
    V.asd=A.draftFrom();V.assess=true;V.asd.step=A.STEPS.indexOf("focus");(await import("/js/ui/render.js")).render();});await pause(page,300);
  await page.tap('.asparts-d > summary');await pause(page,300);
  await page.tap('.asreg details.asfm-d[data-m="Chest"] > summary');await pause(page,300);
  const st=()=>page.evaluate(()=>[document.querySelector('.asparts-d').open,!!document.querySelector('details.asfm-d[data-m="Chest"][open]')]);
  eq(await st(),[true,true],"opened by hand");
  await page.tap('.asreg [data-asm="focus|Chest.upper"]');await pause(page,400);
  eq([await ev(page,"V.asd.focus"),await st()],[["Chest.upper"],[true,true]],"ticked: still open");
  await page.tap('.asreg [data-asm="focus|Chest.upper"]');await pause(page,400);
  eq([await ev(page,"V.asd.focus"),await st()],[[],[true,true]],"unticked: still open");
  await page.tap('.asparts-d > summary');await pause(page,300);
  await page.tap('.asfchips [data-asfm="Back"]');await pause(page,400);
  eq(await page.evaluate(()=>document.querySelector('.asparts-d').open),false,"closed by hand: stays closed when a chip is tapped");
});
await test("A workout put away, swiped below its short page (owner, 21 Dec, 3.42: the page ends at its cards, well above the workout bar, and a finger there landed on the ground, not the page): the swipe still goes to Food",async(page,env)=>{
  await page.setViewportSize({width:390,height:1040});
  await startWorkout(page);await page.tap('[data-sessmin]');await pause(page,1000);
  const y=await page.evaluate(()=>{const a=document.getElementById("app").getBoundingClientRect().bottom,w=document.querySelector("#wbar .wbar").getBoundingClientRect().top;return Math.round((a+w)/2);});
  eq(await page.evaluate(y=>{const e=document.elementFromPoint(200,y);return e===document.body;},y),true,"the finger is on the ground under the page");
  const cdp=await env.ctx.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:330,y}]});
  for(let i=1;i<=12;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:330-i*22,y:y+2}]});await page.waitForTimeout(16);}
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await pause(page,900);
  eq(await ev(page,"[V.tab,!!S.active]"),["food",true],"on to Food, the workout still running");
},{prefs:{anim:true}});
await test("Keypad: a tap on a number field is the app's, not the phone's (owner, 21 Dec, iPhone: Measurements bounced up and back before the keypad, the phone scrolling for a keyboard that never comes): the touch's end is cancelled, the field focused without a scroll; a drag across a field stays a scroll",async(page,env)=>{
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="progress";(await import("/js/ui/render.js")).render();(await import("/js/ui/actions.js")).openSheet("measure");});await pause(page,700);
  await page.evaluate(()=>{window.__te=[];window.addEventListener("touchend",e=>setTimeout(()=>window.__te.push(e.defaultPrevented),0),true);});
  const cdp=await env.ctx.newCDPSession(page);
  const c=await page.$eval("#m_chest",e=>{const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:c.x,y:c.y}]});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await pause(page,500);
  eq(await page.evaluate(()=>[window.__te.slice(-1)[0],(document.querySelector("input.kpf")||{}).id,document.activeElement===document.getElementById("m_chest"),document.querySelector(".kpad.on")!=null]),[true,"m_chest",false,true],"cancelled; the field typed into without the browser's focus (3.48: any focus scrolled the page on iPhone); keypad up");
  await page.tap('.kpad [data-kp="done"]');await pause(page,500);
  const r=await page.$eval("#m_waist",e=>{const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:r.x,y:r.y}]});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:r.x,y:r.y-60}]});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await pause(page,400);
  eq(await page.evaluate(()=>[window.__te.slice(-1)[0],document.querySelector(".kpad.on")!=null]),[false,false],"a drag: not cancelled, no keypad");
});
await test("Assessment, one question a screen (3.45, owner 21 Dec: it read like a PDF form; short ones may share a screen if nothing scrolls): one tap moves on by itself; the next question slides in; the arrow goes back a question; an optional one says Skip until something is picked; no screen scrolls; a coach card's week question walks its own screens, then the plan",async page=>{
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");
    V.asd=A.draftFrom();Object.assign(V.asd,{age:30,height:180,weight:82,sex:"m",goal:"lose"});V.asd.step=A.STEPS.indexOf("goal");V.assess=true;(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq(await page.$$eval('#app .as .as-q',a=>a.length),1,"one question on the screen");
  await page.tap('#app [data-as="goal|gain"]');
  await pause(page,120);eq(await asAt(page),"goal","the pick shows first");
  await pause(page,500);eq([await asAt(page),await ev(page,"V.asd.goal")],["goal2","gain"],"then the next question, by itself");
  eq(await page.textContent('#app [data-asnext]'),"Skip","an optional question: Skip");
  await page.tap('#app [data-asm="goals2|strength"]');await pause(page,200);
  eq(await page.textContent('#app [data-asnext]'),"Next","something picked: Next");
  await page.tap('#app [data-asnext]');
  eq(await page.evaluate(()=>document.querySelector("#app .as").getAnimations({subtree:true}).some(a=>a.animationName==="asIn")),true,"it comes in, piece by piece");
  await pause(page,500);eq(await asAt(page),"level","on");
  eq(await page.$$eval('#app .as-nav [data-asback]',a=>a.length),0,"no Back at the foot");
  await page.tap('#app .dhead [data-asback]');await pause(page,500);
  eq(await asAt(page),"goal2","the arrow: the question before");
  /* Nothing to scroll on any screen at this phone's size. */
  const tall=await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js"),R=await import("/js/ui/render.js");const out=[];
    for(const st of A.STEPS){if(st==="intro"||st==="result"||st==="focus"||st==="likes"||st==="avoid"||st==="health"||st==="limits")continue;V.asd.step=A.STEPS.indexOf(st);V.asd.gx=true;R.render();await new Promise(r=>setTimeout(r,60));
      const nav=document.querySelector("#app .as-nav");const last=document.querySelector("#app .as").lastElementChild;
      if(last&&last.getBoundingClientRect().bottom+window.scrollY>innerHeight-(nav?nav.offsetHeight:0)+4)out.push(st);}
    return out;});
  eq(tall,[],"every short screen fits without scrolling");
  /* A coach card's "Fit the week to my time": the week's screens, then the plan. */
  await page.evaluate(()=>{const b=document.createElement("button");b.setAttribute("data-setupstep","week");b.id="tsu";document.body.appendChild(b);});
  await page.click('#tsu');await pause(page,400);
  const seen=[await asAt(page)];
  for(let i=0;i<2;i++){await page.tap('#app [data-asnext]');await pause(page,400);seen.push(await asAt(page));}
  eq(seen,["week","mins","result"],"days, then length and fixed days, then the plan");
},{prefs:{anim:true}});
await test("The exercise sheet keeps one height across About, History and Progress (owner, 21 Dec: History bounced down, Progress back up)",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Pullups"});});await pause(page,800);
  const tops=[];
  for(const tab of ["hist","prog","about"]){const b=await page.$('#sheet [data-exdtab="'+tab+'"]');
    if(b){await b.tap();await pause(page,500);}
    tops.push(await page.$eval('#sheet .sheetbox',e=>[Math.round(e.getBoundingClientRect().top),e.classList.contains("tabbed")]));}
  eq(tops.every(x=>x[1])&&new Set(tops.map(x=>x[0])).size===1,true,"the same top on every tab: "+JSON.stringify(tops));
});
await test("Bring up does something (owner, 21 Dec: \"not just an assessment with no actual output\"): every muscle picked gets more weekly sets than unpicked, and every part picked gets an exercise that trains that part, with a full gym and with bodyweight only",async page=>{
  const r=await page.evaluate(async()=>{
    const X=await import("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
    const st=await import("/js/state.js"),Pl=await import("/js/engine/plan.js"),P=await import("/js/data/parts.js"),A=await import("/js/ui/views/assess.js");
    const S=st.S,out={weak:[],noex:{}};
    const MUS=["Chest","Back","Shoulders","Biceps","Triceps","Forearms","Quads","Hamstrings","Glutes","Adductors","Calves","Core"];
    const build=(focus,gear)=>{Object.assign(S.profile,{goal:"gain",goals2:[],days:4,mins:60,wd:[],level:"some",focus:focus,limits:[]});S.gear=gear;Pl.buildPlan();
      return st.split().days.flatMap(d=>d.ex);};
    const setsOf=(ex,m)=>ex.filter(e=>X.muscleOf(e.name)===m).reduce((n,e)=>n+(+e.sets||0),0);
    const base=build([],null);
    for(const m of MUS){const ex=build([m],null);if(!(setsOf(ex,m)>setsOf(base,m)))out.weak.push(m+" "+setsOf(base,m)+"→"+setsOf(ex,m));}
    for(const [g,gear] of [["gym",null],["bw",["Bodyweight"]]]){out.noex[g]=[];
      for(const m of MUS)for(const pp of P.partsOf(m)){const ex=build([pp.id],gear);if(!ex.some(e=>P.works(e.name,pp.id)))out.noex[g].push(pp.id);}}
    return out;});
  eq(r.weak,[],"a muscle picked gets more weekly sets");
  eq(r.noex.gym,[],"a part picked gets an exercise for it, in a gym");
  /* Bodyweight only: a part the library cannot train without equipment is not offered,
     and every part that is offered gets its exercise. */
  const off=await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");
    V.asd=A.draftFrom();V.asd.gear="bw";V.asd.gearx=null;V.asd.step=A.STEPS.indexOf("focus");V.assess=true;(await import("/js/ui/render.js")).render();
    await new Promise(r=>setTimeout(r,200));
    return {off:[...document.querySelectorAll('#app .aspart.off')].length,offered:[...document.querySelectorAll('#app .aspart[data-asm^="focus|"]')].map(b=>b.dataset.asm.split("|")[1]).filter(x=>x.indexOf(".")>0)};});
  eq(off.offered.filter(pid=>r.noex.bw.indexOf(pid)>=0),[],"bodyweight: every part offered gets an exercise ("+off.off+" said to need equipment)");
});
await test("A name once set is still a tap away (owner, 21 Dec: tapping my name did nothing to change it)",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js");const me=st.PROFILES.find(p=>p.id===st.CUR);if(me)me.name="Ali";});
  await tapTab(page,"profile");await pause(page,400);
  await page.tap('#app .pid-name.named');await pause(page,500);
  eq(await ev(page,"[V.sheet,!!document.querySelector('#sheet input')]"),["ask",true],"the name opens the box to change it");
});
await test("Height against a wall (owner, 21 Dec: the figure picked, a tape on the wall, the head where the height is): a finger on the wall sets it, − and + step it, the figure is the one picked",async page=>{
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js");
    V.asd=A.draftFrom();Object.assign(V.asd,{sex:"f",age:30,height:165,weight:60});V.asd.step=A.STEPS.indexOf("height");V.assess=true;(await import("/js/ui/render.js")).render();});await pause(page,400);
  eq(await page.evaluate(()=>!!document.querySelector('.ashw .ashw-fig .art-female')),true,"the figure picked");
  const w=await page.$eval('.ashw-wall',e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/3,top:r.top,h:r.height};});
  const yAt=cm=>w.top+w.h*(1-cm/230);
  await page.mouse.move(w.x,yAt(150));await page.mouse.down();await page.mouse.move(w.x,yAt(181),{steps:6});await page.mouse.up();await pause(page,200);
  const v=await ev(page,"V.asd.height");if(!(v>=180&&v<=182))throw new Error("dragged to 181, got "+v);
  await page.tap('.ashw [data-hstep="1"]');await page.tap('.ashw [data-hstep="1"]');await page.tap('.ashw [data-hstep="-1"]');await pause(page,200);
  eq(await ev(page,"V.asd.height"),v+1,"− and + a centimetre each");
  const head=await page.$eval('.ashw-head',e=>e.getBoundingClientRect().top);
  if(Math.abs(head-yAt(v+1))>2)throw new Error("the head line is not at the height: "+head+" vs "+yAt(v+1));
});
await test("Library (3.38): three tabs, My program · Programs · Exercises; templates a grid of tiles; the library its own tab; no Training menu (21 Dec)",async page=>{
  await coach(page,"train","programs");
  eq(await page.$$eval('#app .psecs .seg-b',a=>a.map(b=>b.textContent)),["My program","Programs","Exercises"],"three tabs");
  eq(await page.evaluate(()=>[!!document.querySelector('#app .psec [data-newsplit]'),!!document.querySelector('#app .psec .pgs .pgs-c'),getComputedStyle(document.querySelector('#app .psec .pgs')).display,!!document.querySelector('#app .psec #exq')]),[true,true,"grid",false],"programs and templates, no library");
  eq(await page.$$eval('#app .pgs-c b',a=>a.every(e=>e.scrollWidth<=e.clientWidth+1)),true,"no template's name is cut");
  await coach(page,"train","exercises");
  eq(await ev(page,"[V.tplan,!!document.querySelector('#app .psec #exq'),document.querySelectorAll('#app .psec .mrail').length>0]"),["exercises",true,true],"Exercises: search and the library");
  /* No Training menu by the greeting (owner, 21 Dec). */
  await tapTab(page,"train");await pause(page,300);
  eq(await page.$$eval('.hgreet [data-sheet="trainmenu"]',a=>a.length),0,"no menu button");
});
await test("Guide: Training's plan page has its own, which says what the tabs, Edit and the schedule do",async page=>{
  await pause(page,1200);
  await coach(page,"train","program");await pause(page,1600);
  const k=await page.evaluate(()=>{const c=document.querySelector(".tour-card");return c?[c.querySelector(".tour-k").textContent,c.querySelector(".tour-h").textContent]:null;});
  if(!k||!/^Training plan · 1 of /.test(k[0])||k[1]!=="Three tabs")throw new Error("guide: "+JSON.stringify(k));
  if(!/Swipe left or right/.test(await page.textContent('.tour-p')))throw new Error("does not say a swipe switches");
},{tour:true,prefs:{toured:{train:9,food:9,coach:9,progress:9,profile:9}}});
/* ---- Food's plan pages, round 3 (owner, 3 Nov) ------------------------------------------ */
await test("Meal plan (owner, 25 Dec): with nothing planned, how to start comes first; once planned, what it comes to against the goal, its meals and one button; the rest behind three dots",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js");(st.S.mealSlots||[]).forEach(x=>{x.plan=[];});st.saveDB();});
  await coach(page,"food","plan");
  eq(await page.evaluate(()=>[!!document.querySelector('.fs-start [data-pgen]'),!!document.querySelector('.fs-start [data-pimport]'),!document.querySelector('.fs-pl .fs-kcal'),!document.querySelector('[data-logday]')]),[true,true,true,true],"empty: its two ways, and nothing to log");
  await page.evaluate(async()=>{const st=await import("/js/state.js"),M=await import("/js/engine/meals.js");const x=M.ownSlots()[0];
    x.plan=[{n:"Eggs",kcal:300,p:24,c:2,f:20,grams:150,label:"3 eggs"}];st.saveDB();(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq(await page.evaluate(()=>[document.querySelector('.fs-pl .fs-kcal b').textContent,document.querySelectorAll('.fs-pl .fs-mac u').length,!document.querySelector('.fs-start'),!!document.querySelector('.fs-go[data-logday]')]),["300",3,true,true],"planned: its calories, the three macros and the button");
  await planMenu(page);
  eq(await page.$$eval('#sheet .list .item',a=>a.map(b=>Object.keys(b.dataset)[0])),["tgedit","pgen","pimport","shareplan","paddslot","reorder","sheet","myfoods"],"everything that changes it");
  await page.tap('#sheet [data-sheet="set_meals"]');await pause(page,500);
  const look=await page.$eval('#sheet .seg-b',b=>{const c=getComputedStyle(b);return [c.backgroundColor,c.color];});
  if(look[0]==="rgb(255, 255, 255)"||look[0]==="rgb(239, 239, 239)")throw new Error("Meal names is unstyled: "+look);
  await page.tap('#sheet [data-mstyle="numbered"]');await pause(page,300);
  eq(await page.evaluate(async()=>(await import("/js/engine/meals.js")).mealStyle()),"numbered","Numbered chosen");
  await page.tap('#sheet [data-mstyle="named"]');await pause(page,300);
  eq(await page.evaluate(async()=>(await import("/js/engine/meals.js")).mealStyle()),"named","and back");
  eq(await page.$$eval('#sheet .srow[data-fplan],#sheet .srow[data-pgen]',a=>a.length),0,"the gear is Meal names alone");
  await page.tap('#sheet .x[data-close]');await pause(page,600);
  eq(await page.evaluate(()=>[!!document.querySelector('#sheet .sheet'),!!document.querySelector('.sheetghost')]),[false,false],"the sheet slides away and is gone");
  /* Owner, 4 Nov: no tabs; My foods is the star beside the gear, a page one step in. */
  eq(await page.$$eval('#app .psecs',a=>a.length),0,"no tabs on the meal plan");
  await planMenu(page,'[data-myfoods]');await pause(page,500);
  eq(await ev(page,"[V.fplan,document.querySelector('#app .dhead-t').textContent,!!document.querySelector('#app [data-myfood=\"new\"]'),!!document.querySelector('#app [data-newmeal]')]"),["foods","My foods",true,false],"the star opens My foods: Create a food, no Build your own meal");
  await page.tap('#app [data-back]');await pause(page,900);
  eq(await ev(page,"V.fplan"),"plan","back to the meal plan");
  await planMenu(page,'[data-pgen]');await pause(page,1100);
  eq(await ev(page,"[!!V.pgen,!!document.querySelector('#app .pmeal')]"),[true,true],"Rebuild from my goals, on the plan: the review");
});
await test("My foods and the meal plan together (owner, 4 Nov): a meal you built comes into a plan made from your goals, sized to its meal and named; and from its own page it goes into a meal of the plan, with Undo",async page=>{
  const ids=await page.evaluate(async()=>{const N=await import("/js/engine/nutrition.js");await new Promise(r=>N.loadFoods(r));
    const by=n=>N.FOODDB.find(f=>f.n===n);const a=[by("Boiled Egg"),by("Ful Medames"),by("Baladi Bread")].filter(Boolean);
    const st=await import("/js/state.js");
    st.S.savedMeals=[{id:"smx",name:"Ful breakfast",items:a.map(f=>{const g=f.id===a[0].id?100:150;return {fid:f.id,n:f.n,grams:g,kcal:Math.round(f.kcal*g/(f.per||100)),p:f.p*g/(f.per||100),c:f.c*g/(f.per||100),f:f.f*g/(f.per||100)};})}];
    st.S.myFoods=st.S.myFoods||[];st.saveDB();return a.map(f=>f.id);});
  eq(ids.length,3,"three foods found");
  await coach(page,"food","plan");
  await page.evaluate(()=>{const b=document.querySelector('.fs-start [data-pgen]');b?b.click():document.querySelector('#app .fs-dots').click();});await pause(page,500);if(await page.$('#sheet [data-pgen]'))await page.tap('#sheet [data-pgen]');await pause(page,1500);
  const got=await ev(page,"(V.pparse||[]).filter(m=>m.saved==='Ful breakfast').map(m=>m.items.map(i=>i.fid).sort().join())");
  eq(got,[ids.slice().sort().join()],"the built meal is one of the day's meals, with its own foods");
  eq(await page.$$eval('.pmeal-own',a=>a.some(e=>e.textContent==="Your meal: Ful breakfast")),true,"and it says so");
  /* From the meal's own page, into the plan. */
  await page.evaluate(async()=>{const v=await import("/js/ui/view.js");v.V.pimport=false;v.V.pgen=null;v.V.pparse=null;v.V.smeal="smx";(await import("/js/ui/render.js")).render();});await pause(page,500);
  await page.tap('[data-putmeal="smx"]');await pause(page,500);
  eq(await ev(page,"V.sheet"),"putmeal","which meal it goes into");
  const slot=await page.$eval('#sheet [data-putin]',e=>e.getAttribute("data-putin").split("|")[1]);
  await page.tap('#sheet [data-putin]');await pause(page,500);
  eq(await ev(page,"(S.mealSlots.find(x=>x.id==='"+slot+"').plan||[]).map(i=>i.fid).sort().join()"),ids.slice().sort().join(),"that meal of the plan is it now");
  await page.tap('.toast-undo');await pause(page,300);
  eq(await ev(page,"(S.mealSlots.find(x=>x.id==='"+slot+"').plan||[]).length"),0,"Undo puts it back");
});
await test("Plan swipe (owner, 4 Nov): the tab going out leaves the screen entirely, nothing of it at the edge; scrolled down a tab, the next comes in from its top and lands there with no jump; the tab's word turns as the highlight arrives",async(page,env)=>{
  const cdp=await env.ctx.newCDPSession(page);
  const move=async(x0,y,x1,steps=12)=>{
    await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:x0,y}]});
    for(let i=1;i<=steps;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x0+(x1-x0)*i/steps,y}]});await page.waitForTimeout(16);}};
  const up=()=>cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.anim=true;(await import("/js/ui/render.js")).render();});
  await coach(page,"train","program");await pause(page,600);
  /* Scrolled well down My program. */
  await page.evaluate(()=>window.scrollTo(0,500));await pause(page,300);
  await move(330,420,60);
  const mid=await page.evaluate(()=>{const nb=document.querySelector(".stillcopy.peek .psec");return nb?Math.round(nb.firstElementChild.getBoundingClientRect().top):null;});
  if(mid==null||mid<0)throw new Error("the next tab should come in from its own top, at the top of the screen: "+mid);
  await up();await page.waitForTimeout(60);
  /* The old tab travels the screen's width, so none of it can stay at the edge. */
  const kf=await page.evaluate(()=>{const p=document.querySelector("#app .psec"),an=p.getAnimations()[0];
    return an?[an.effect.getKeyframes().slice(-1)[0].transform,"translateX(-"+document.documentElement.clientWidth+"px)"]:null;});
  if(!kf||kf[0]!==kf[1])throw new Error("the tab going out should travel the whole screen: "+kf);
  eq(await page.evaluate(()=>[...document.querySelectorAll('#app .psecs .seg-b')].map(b=>b.classList.contains("on"))),[false,true,false],"the word turns with the highlight, mid-slide");
  await page.waitForTimeout(700);
  const after=await ev(page,"[V.tplan,Math.round(document.querySelector('#app .psec').firstElementChild.getBoundingClientRect().top),!!document.querySelector('.stillcopy'),document.querySelector('#app .psec').style.transform]");
  eq([after[0],after[2],after[3]],["programs",false,""],"landed on Programs, nothing left over");
  if(Math.abs(after[1]-mid)>2)throw new Error("the real tab should land where the incoming one stood: "+after[1]+" vs "+mid);
  await page.waitForTimeout(500);
  eq(await page.evaluate(()=>Math.round(document.querySelector("#app .psec").firstElementChild.getBoundingClientRect().top)),after[1],"and does not move after it lands");
  /* Unscrolled, each way on both plan pages: the first card of the tab coming in stands
     where the real one then lands (Programs' first card has a top margin of its own, and
     drawn apart from the page it came in 12 px low: the jump as it arrived). */
  for(const [sec,from,x0,x1] of [["train","program",330,60],["train","programs",60,330]]){
    await coach(page,sec,from);await pause(page,900);
    await page.evaluate(()=>window.scrollTo(0,0));await pause(page,200);
    const yy=await page.evaluate(()=>{const r=document.querySelector("#app .psec").getBoundingClientRect();return Math.round(Math.min(r.top+90,innerHeight-160));});
    await move(x0,yy,x1);
    const pk=await page.evaluate(()=>{const n=document.querySelector(".stillcopy.peek .psec");return n?Math.round(n.firstElementChild.getBoundingClientRect().top):null;});
    await up();await page.waitForTimeout(900);
    const rl=await page.evaluate(()=>Math.round(document.querySelector("#app .psec").firstElementChild.getBoundingClientRect().top));
    if(pk==null||Math.abs(pk-rl)>1)throw new Error(sec+" from "+from+": came in at "+pk+", landed at "+rl);
  }
  /* A tap on the tab's word is the same slide (owner, 4 Nov: tapping still showed the old
     issue): the next tab comes in beside the old one, which travels the screen's width,
     and lands where it stood. */
  for(const [sec,from,to,attr] of [["train","program","programs","tplan"],["train","programs","program","tplan"]]){
    await coach(page,sec,from);await pause(page,900);
    await page.evaluate(()=>window.scrollTo(0,0));await pause(page,200);
    await page.tap('#app .psecs [data-'+attr+'="'+to+'"]');await page.waitForTimeout(60);
    const m=await page.evaluate(()=>{const n=document.querySelector(".stillcopy.peek .psec"),p=document.querySelector("#app .psec"),an=p.getAnimations()[0];
      return [n?Math.round(n.firstElementChild.getBoundingClientRect().top):null,an?an.effect.getKeyframes().slice(-1)[0].transform:null,document.documentElement.clientWidth,n?n.firstElementChild.className:""];});
    if(m[0]==null)throw new Error(sec+" tap "+to+": no tab coming in beside the old one");
    if(!m[1]||Math.abs(parseFloat(m[1].replace(/[^-\d.]/g,"")))!==m[2])throw new Error(sec+" tap "+to+": the old tab should travel the screen's width: "+m[1]);
    await page.waitForTimeout(900);
    const r=await ev(page,"[V."+attr+",Math.round(document.querySelector('#app .psec').firstElementChild.getBoundingClientRect().top),!!document.querySelector('.stillcopy')]");
    eq([r[0],r[2]],[to,false],sec+": the tap lands on "+to);
    eq(await page.evaluate(()=>document.querySelector("#app .psec").firstElementChild.className),m[3],sec+": what came in is the tab tapped");
    if(Math.abs(r[1]-m[0])>1)throw new Error(sec+" tap "+to+": came in at "+m[0]+", landed at "+r[1]);
  }
});
await test("How do you feel today?: on a phone each choice's word sits in the middle of its pill (owner, 4 Nov: it sat at the top), and so do the effort choices",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.haptic=true;st.saveDB();});await page.reload();await pause(page,1500);
  /* On Start's sheet since WP-3. */
  await tapTab(page,"train");await pause(page);await page.tap('[data-startday]');await pause(page,600);
  const off=await page.evaluate(()=>[...document.querySelectorAll("#sheet .ready-c > *")].map(l=>{const b=l.getBoundingClientRect(),rg=document.createRange();rg.selectNodeContents(l);const r=rg.getBoundingClientRect();
    return [l.tagName,Math.round((r.top+r.bottom)/2-(b.top+b.bottom)/2)];}));
  eq(off.length,5,"five choices");
  if(off.some(x=>x[0]!=="LABEL"))throw new Error("expected the phone's labels: "+JSON.stringify(off));
  if(off.some(x=>Math.abs(x[1])>2))throw new Error("words off centre: "+JSON.stringify(off));
});
await test("Opening the Exercise Library (3.36, owner 19 Dec: no swing): no copy of the old page; the library comes in from a little to the side and from clear, its first screen's pictures fetched at once, not lazily",async page=>{
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.anim=true;(await import("/js/ui/render.js")).render();});
  /* From an empty Favourites page (the bodyweight pills went in 3.79). */
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,V=(await import("/js/ui/view.js")).V;S.favs=[];V.tab="train";V.train="favs";(await import("/js/ui/render.js")).render();});
  await page.waitForSelector('#app [data-train="library"]',{timeout:10000});await pause(page,900);
  /* The page's own coming in, kept as it is asked for: read a moment later, a slow machine had finished it. */
  await page.evaluate(()=>{const f=Element.prototype.animate;window.__ins=[];Element.prototype.animate=function(){const an=f.apply(this,arguments);if(this.id==="app"&&!this.classList.contains("stillcopy"))window.__ins.push(an.effect.getKeyframes());return an;};});
  await page.tap('#app [data-train="library"]');await page.waitForFunction(()=>window.__ins.length);
  const s=await page.evaluate(()=>{const app=document.getElementById("app"),k=window.__ins[0];
    const imgs=[...app.querySelectorAll("img")].filter(i=>{const r=i.getBoundingClientRect();return r.width>0&&r.top<innerHeight;});
    return [!!document.querySelector(".stillcopy"),!!k&&+k[0].opacity===0.55,k?k[0].transform||null:null,imgs.length>0&&imgs.every(i=>i.loading!=="lazy")];});
  eq(s,[false,true,null,true],"the page alone, up from part seen, in place, its pictures eager");
  await pause(page,900);
  eq(await ev(page,"V.train"),"library","the library is open");
});
await test("Main tabs (owner, 4 Nov): a swipe on a tab's own page moves along the dock, Training → Food → Coach → Progress and back, the next page beside it as it goes; the last resists; the day's card and the week keep their own swipes; a page one step in does not swipe tabs",async(page,env)=>{
  const cdp=await env.ctx.newCDPSession(page);
  const move=async(x0,y,x1,steps=12)=>{await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:x0,y}]});
    for(let i=1;i<=steps;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x0+(x1-x0)*i/steps,y}]});await page.waitForTimeout(16);}};
  const up=async()=>{await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await page.waitForTimeout(900);};
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.anim=true;(await import("/js/ui/render.js")).render();});
  await tapTab(page,"train");await pause(page,800);
  for(const want of ["food","coach","progress"]){
    /* On Training, y 650 is the week now (WP-2 put the Today card above it), which keeps its
       own swipe: the drag starts on the Today card's text instead, a part with none. */
    const y=want==="food"?await page.evaluate(()=>{const r=document.querySelector('#app [data-k="today"] .thero2-m').getBoundingClientRect();return Math.round(r.top+r.height/2);}):650;
    await move(330,y,60);
    eq(await page.evaluate(()=>!!document.querySelector(".stillcopy.peek .tpeek")),true,"the next page beside it, to "+want);
    await up();
    eq(await ev(page,"[V.tab,document.querySelectorAll('.stillcopy').length,document.getElementById('app').className.includes('pagein')]"),[want,0,false],"landed on "+want+", nothing left over, no second entrance");
    eq(await page.$eval('nav [data-tab="'+want+'"]',b=>b.classList.contains("on")||b.getAttribute("aria-current")==="page"),true,"the dock says "+want);
  }
  /* Progress has views of its own (5 Nov): a swipe moves through them first, and from the
     first one on to the dock's tab before it. */
  await move(330,650,60);await up();
  eq(await ev(page,"[V.tab,V.ptab]"),["progress","strength"],"Progress: on to its next view");
  await move(60,650,330);await up();
  await move(60,650,330);await up();
  eq(await ev(page,"V.tab"),"coach","and back, through Overview to Coach");
  /* Food's day card changes the day, not the tab. */
  await tapTab(page,"food");await pause(page,600);
  const dc=await page.evaluate(()=>{const r=document.querySelector('[data-swipe="day"]').getBoundingClientRect();return Math.round(r.top+r.height/2);});
  await move(60,dc,330);
  eq(await page.evaluate(()=>!!document.querySelector(".stillcopy.peek")),false,"a drag on the day's card brings no tab in");
  await up();
  eq(await ev(page,"V.tab"),"food","a swipe on the day's card stays on Food");
  /* One step in (the plan page), the swipe is the plan's tabs, not the dock's. */
  await coach(page,"food","plan");await pause(page,500);
  eq(await page.evaluate(()=>document.getElementById("app").hasAttribute("data-tswipe")),false,"the plan page is not a main tab's own page");
});
await test("The note under the goal (owner, 4 Nov): Got it puts it away, it stays away after a reload, and it comes back only when what it says changes",async page=>{
  await coach(page,"food","plan");
  if(!(await page.$('.tgsrc-w .tgsrc-ok')))throw new Error("no Got it on the note");
  await page.tap('.tgsrc-ok');await pause(page,300);
  eq(await page.evaluate(()=>!!document.querySelector('.tgsrc-w')),false,"gone at once");
  await page.reload();await pause(page,1500);
  await coach(page,"food","plan");
  eq(await page.evaluate(()=>!!document.querySelector('.tgsrc-w')),false,"still gone after a reload");
  /* What it says changes (here: the key it was put away under no longer matches). */
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.tgsrcSeen="same|formula|insufficient|offer";st.saveDB();(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq(await page.evaluate(()=>!!document.querySelector('.tgsrc-w')),true,"back when it says something new");
});
await test("Targets: one card says the target; Edit opens it as fields and Cancel closes it unchanged; the coach's suggestion only when it differs; the Progress has how it has been going",async page=>{
  await coach(page,"food","targets");
  const g=await ev(page,"S.goals");
  const txt=await page.textContent('#app .fs-pl');
  if(!txt.includes(g.kcal.toLocaleString("en-US")))throw new Error("the goal: "+txt);
  await planMenu(page,'[data-tgedit="1"]');
  await page.fill('#g_kcal','1111');await page.tap('[data-tgedit="0"]');await pause(page,300);
  eq(await ev(page,"[S.goals.kcal,!!document.querySelector('#g_kcal')]"),[g.kcal,false],"Cancel: nothing changed");
  const sug=await page.evaluate(async()=>{const f=await import("/js/engine/formulas.js");return f.macroTargets();});
  const same=!!sug&&sug.kcal===g.kcal&&sug.p===g.p&&sug.c===g.c&&sug.f===g.f;
  /* One calorie voice (js/engine/head.js rule 2): while the plan check offers a target
     with its reason on Coach, Food's own offer of the same waits. */
  const held=await page.evaluate(async()=>(await import("/js/engine/head.js")).headWhy("tg-suggest"));
  eq(!!(await page.$('.tgoffer [data-usesug]')),!!sug&&!same&&!held,"the suggestion shows only when it differs, and no other calorie voice is speaking");
  if(held)eq([held,await page.evaluate(async()=>(await import("/js/engine/head.js")).headNow().queue.some(s=>s.source==="plancheck"&&s.effect.kcal!==0))],["calories",true],"held back for the plan check's");
  /* Looking back is Progress's (4 Nov): no history or trend on the plan. A weigh-in, so
     Progress has something to show. */
  await page.evaluate(async()=>{const st=await import("/js/state.js"),U=await import("/js/util.js");(st.S.body=st.S.body||[]).push({date:U.today(),weight:80});st.saveDB();});
  eq(await page.evaluate(()=>[!!document.querySelector('.tgfold'),!!document.querySelector('#app .pgtrend')]),[false,false],"no eating history or weight trend on the meal plan");
  /* The dock takes no taps for a moment after the keyboard goes (render.js kbleave). */
  await pause(page,500);await tapTab(page,"progress");await pause(page,500);
  await page.tap('[data-ptab="habits"]');await pause(page,800);
  eq(await page.evaluate(()=>[...document.querySelectorAll('#app .pglbl h2')].some(h=>h.textContent==="How you have been eating")),true,"Progress, Habits: how you have been eating");
  await page.tap('[data-ptab="body"]');await pause(page,800);
  eq(!!(await page.$('#app .pghero .pgbig')),true,"Progress, Body: the weight");
  await page.tap('[data-ptab="overview"]');await pause(page,800);
  eq(await page.evaluate(()=>!!document.querySelector('#app .pnl:first-child :is(.pgchip,.pgroad)')),true,"Progress, Overview: is it working, or what is still needed to say");
});
await test("Progress scrolled, then swiped (owner, 26 Dec: \"the app glitches and flashes\"): the next view comes in under the held tabs in the look it lands with, exactly where it lands; the tabs never move; My program too",async(page,env)=>{
  const cdp=await env.ctx.newCDPSession(page);await cdp.send("Emulation.setSafeAreaInsetsOverride",{insets:{top:59,topMax:59,bottom:34,bottomMax:34}});
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.anim=true;(await import("/js/ui/render.js")).render();});
  const swipe=async()=>{await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:330,y:500}]});
    for(let i=1;i<=12;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:330-i*22,y:500}]});await page.waitForTimeout(16);}};
  const look=s=>page.evaluate(s=>{const p=document.querySelector(s),c=p&&p.firstElementChild,h=document.querySelector("#app:not(.stillcopy) .pghead");
    return p&&[p.className,Math.round(c.getBoundingClientRect().top),c.className,Math.round(c.offsetHeight),h&&Math.round(h.getBoundingClientRect().top)];},s);
  await tapTab(page,"progress");await pause(page,800);
  for(const v of ["strength","body","habits"]){
    await page.evaluate(()=>window.scrollTo(0,700));await pause(page,300);
    await swipe();const m=await look(".stillcopy.peek .psec");await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await pause(page,1100);
    eq(await ev(page,"V.ptab"),v,"on to "+v);
    eq(await look("#app:not(.stillcopy) .psec"),m,v+": it landed as it came in");}
  await coach(page,"train","programs");await pause(page,700);
  const pk=await page.evaluate(async()=>{const c=document.querySelector('#app .psecs [data-tplan="program"]');c.click();await new Promise(r=>setTimeout(r,60));const n=document.querySelector(".stillcopy.peek .psec");return n&&n.className;});
  await pause(page,900);
  eq(await page.$eval("#app .psec",e=>e.className),pk,"My program comes in in its own look");
});
await test("Programs swiped to Exercises (owner, 26 Dec: two layouts of a page, the app flashes): the pictures come in with the page, not grey until it lands, and the button at the top right stays the same",async(page,env)=>{
  const cdp=await env.ctx.newCDPSession(page);
  await page.route(/exercises\/.*\.jpg|jsdelivr/,r=>r.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"/>'}));
  await coach(page,"train","programs");await pause(page,1200);
  const top=()=>page.$eval("#app:not(.stillcopy) .dhead-a",e=>e.outerHTML),was=await top();
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:340,y:560}]});
  for(let i=1;i<=10;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:340-i*24,y:560}]});await page.waitForTimeout(16);}
  await pause(page,900);
  const r=await page.evaluate(()=>{const v=[...document.querySelectorAll(".stillcopy.peek .thumbwrap")].filter(e=>e.getBoundingClientRect().top<innerHeight);return [v.length,v.filter(e=>e.classList.contains("skel")).length];});
  if(!r[0])throw new Error("no pictures to check");
  eq(r[1],0,"none still grey under the finger");
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await pause(page,1100);
  eq(await ev(page,"V.tplan"),"exercises","on Exercises");eq(await top(),was,"the same button");
});
await test("Training plan and a day on panels (owner, 26 Dec: \"the same enhancement as the progress page here\"): each subject has its own, named, and nothing is wider than the page",async page=>{
  const heads=()=>page.$$eval("#app .pnl",a=>a.map(p=>{const h=p.querySelector("h2");return h?h.textContent.trim():"";}));
  const wide=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  await coach(page,"train","program");await pause(page,500);
  const mine=await heads();if(mine.length<3||mine[1]!=="Days")throw new Error("my program: "+JSON.stringify(mine));
  eq([await page.$$eval("#app .pnl .program-days .bkday",a=>a.length>0),await page.$$eval("#app .pnl .dadd",a=>a.length),await wide()],[true,1,true],"the days and Add day together");
  await page.tap("#app .program-days .dmain");await pause(page,600);
  eq([(await heads()).slice(-1)[0],await page.$$eval("#app .pnl.dtop .dbegin",a=>a.length),await page.$$eval("#app .pnl .dadd-r",a=>a.length),await wide()],["Exercises",1,1,true],"a day: begin it, then its exercises");
  await coach(page,"train","programs");await pause(page,500);eq([(await heads())[0],await wide()],["My programs",true],"programs");
  await coach(page,"train","exercises");await pause(page,900);eq([(await heads()).slice(0,2),await wide()],[["Muscles","In your program"],true],"exercises");
});
await test("Plan tabs: the highlight over the tabs follows the finger while the page is dragged, and settles on the tab it lands on",async(page,env)=>{
  const cdp=await env.ctx.newCDPSession(page);
  await coach(page,"train","program");
  const y=await page.evaluate(()=>{window.scrollTo(0,0);const r=document.querySelector("#app .psec").getBoundingClientRect();return Math.round(Math.min(r.top+90,innerHeight-160));});
  const iNow=()=>page.evaluate(()=>parseFloat(document.querySelector("#app .psecs").style.getPropertyValue("--i")));
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:320,y}]});
  for(let i=1;i<=8;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:320-i*18,y}]});await page.waitForTimeout(16);}
  const mid=await iNow();
  if(!(mid>0.15&&mid<0.85))throw new Error("the highlight did not follow: --i "+mid);
  eq(await page.evaluate(()=>document.querySelector("#app .psecs").classList.contains("drag")),true,"no easing while dragged");
  for(let i=9;i<=14;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:320-i*18,y}]});await page.waitForTimeout(16);}
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await page.waitForTimeout(900);
  eq([await ev(page,"V.tplan"),await iNow(),await page.evaluate(()=>document.querySelector("#app .psecs").classList.contains("drag"))],["programs",1,false],"landed on Programs, the next tab");
});
await test("Copy in: a plan another Bunyan user shared works in Food's Copy in a plan and Training's Copy in a program — paste their message, read it, and it is added",async page=>{
  /* A message as it arrives: words around the code. */
  const msg=await page.evaluate(async()=>{const P=await import("/js/engine/planshare.js");
    const code=await P.encodePlan(P.packPlan({from:"Omar",slots:[{id:"Breakfast",plan:[{n:"Foul",label:"1 plate",grams:250,kcal:330,p:18,c:44,f:9}]}],
      program:{name:"Omar's split",schedule:"cycle",days:[{name:"Push",wd:[],ex:[{name:"Barbell Bench Press - Medium Grip",sets:3,lo:6,hi:10}]}]}}));
    return "Here is my plan 👇 "+code+" enjoy";});
  await coach(page,"food","plan");
  await page.tap('[data-pimport]');await pause(page,500);
  /* A sheet over the meal plan, not a page (owner, 4 Nov). */
  eq(await ev(page,"[V.sheet,V.pimport,document.querySelector('#sheet h2').textContent]"),["pimport",false,"Copy in a plan"],"a sheet named as the button");
  await page.fill('#pi_text',msg);await page.tap('[data-pread]');await pause(page,800);
  eq(await ev(page,"[V.sheet,!!(V.sd&&V.sd.got),V.sd&&V.sd.got&&V.sd.got.from]"),["recvplan",true,"Omar"],"read as a shared plan, not as text");
  await page.tap('#sheet [data-rplanmeals]');await pause(page,400);
  eq(await ev(page,"S.mealSlots.find(s=>s.id==='Breakfast').plan.map(x=>x.n)"),["Foul"],"their meal plan is mine");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,300);
  await coach(page,"train","programs");
  eq(await page.$$eval('#app .psec [data-timport]',a=>a.length),0,"Programs has no Copy in tile: it is the icon on My program");
  await coach(page,"train","program");
  await page.tap('[data-sheet=planmore]');await pause(page,400);
  await page.tap('.plan-options [data-timport]');await pause(page,500);
  eq(await ev(page,"[V.sheet,document.querySelector('#sheet h2').textContent]"),["timport","Copy in a program"],"Training's too, as a sheet");
  await page.fill('#ti_text',msg);await page.tap('[data-tiread]');await pause(page,800);
  eq(await ev(page,"[V.sheet,!!(V.sd&&V.sd.got&&V.sd.got.program)]"),["recvplan",true],"the program in it, ready to add");
  const n=await ev(page,"S.programs.length");
  await page.tap('#sheet [data-rplanadd="keep"]');await pause(page,400);
  eq(await ev(page,"[S.programs.length,S.programs[S.programs.length-1].name]"),[n+1,"Omar's split"],"added to my programs");
});
await test("My program: switch and share are icons by the name, Workout settings the gear at the top right, the training block at the foot; no list of buttons under it",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js"),sc=await import("/js/engine/schedule.js"),U=await import("/js/util.js");
    st.S.block={start:sc.weekStartOf(U.today())};st.saveDB();});
  await coach(page,"train","program");
  await page.tap('[data-sheet=planmore]');await pause(page,400);
  eq(await page.evaluate(()=>[!!document.querySelector('.plan-options [data-tplan="programs"]'),!!document.querySelector('.plan-options [data-shareplan^="p:"]'),
    !!document.querySelector('.plan-options [data-sheet="set_training"]'),!document.querySelector('#app .plset'),[...document.querySelectorAll('.plan-options .item')].map(b=>Object.keys(b.dataset)[0]).join()]),
    [true,true,true,true,"tplan,timport,covpick,shareplan,sheet"],"icons (switch, copy in, picture, share), the gear, and no settings list here");
  eq(await page.evaluate(()=>{const p=document.querySelector('#app .psec'),b=p.querySelector('.blk');return !!b&&b.parentElement===p.lastElementChild&&b===b.parentElement.lastElementChild;}),true,"the block is last, on the last panel");
  await page.tap('.plan-options [data-sheet=set_training]');await pause(page,500);
  eq(await ev(page,"V.sheet"),"set_training","the gear opens Workout settings");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,300);
  await page.tap('[data-sheet=planmore]');await pause(page,400);
  await page.tap('.plan-options [data-tplan="programs"]');await pause(page,500);
  eq(await ev(page,"V.tplan"),"programs","the arrows open Programs & exercises");
});
await test("Your meal plan: cards with what the day comes to; a food is one tap — change the amount, remove it, or swap it for one of similar nutrition, sized to the same calories and within the diet; Undo puts it back",async page=>{
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.diet="veg";st.saveDB();});
  await coach(page,"food","plan");
  await page.tap('[data-pgen]');for(let i=0;i<30&&!(await page.$('.pmeal'));i++)await pause(page,200);
  eq(await page.evaluate(()=>[!!document.querySelector('.prsum [data-pgenmore]'),document.querySelectorAll('.prsum .plsum-r').length,!!document.querySelector('.prcta [data-puse]'),document.querySelectorAll('#app p.dsub').length]),[true,2,true,1],"one summary with Another version, Use this plan in reach, one line of words");
  const it=await ev(page,"V.pparse[0].items[0]");
  await page.tap('.pmrow[data-pfood="0|0"]');await pause(page,600);
  const alts=await page.$$eval('#sheet .pf-alt',a=>a.map(b=>b.getAttribute("data-pswapto")));
  if(alts.length<3)throw new Error("too few alternatives: "+alts.length);
  const chk=await page.evaluate(async([alts,k0])=>{const N=await import("/js/engine/nutrition.js"),M=await import("/js/engine/mealplan.js");
    return alts.map(a=>{const p=a.split("|"),f=N.FOODDB.find(x=>x.id===p[2]),n=N.nutritionFor(f,+p[3]);
      return [Math.abs(n.kcal-k0)/k0<0.25,M.allowed(f,{diet:"veg"})];});},[alts,it.kcal]);
  eq(chk.every(x=>x[0]&&x[1]),true,"each within a quarter of the calories, and vegetarian: "+JSON.stringify(chk));
  const to=alts[0].split("|")[2];
  await page.tap('#sheet .pf-alt');await pause(page,500);
  eq(await ev(page,"[V.sheet,V.pparse[0].items[0].fid]"),[null,to],"swapped in its place");
  await page.tap('.toast-undo');await pause(page,300);
  eq(await ev(page,"V.pparse[0].items[0].fid"),it.fid,"Undo puts the first one back");
});
await test("Meal plan: “Build it from my targets” lives on the meal plan page, beside Import, and opens the plan to review",async page=>{
  await coach(page,"food","plan");
  if(!(await page.$('.psec [data-pgen]'))||!(await page.$('.psec [data-pimport]')))throw new Error("the two ways to fill the plan are not on the meal plan page");
  await page.tap('.psec [data-pgen]');await pause(page,1500);
  eq(await ev(page,"[V.tab,V.pimport,!!V.pgen,(V.pparse||[]).length>0]"),["food",true,true,true],"the built plan, to review before anything changes");
});
await test("Progress: the controls carry icons, the halves are a figure with their own names, and Plan is a brain",async page=>{
  await tapTab(page,"progress");await pause(page);
  /* Four views do not fit with their icons (5 Nov): the words alone, each whole. */
  eq(await page.$$eval('.pgtabs2 .seg-b',a=>a.map(b=>[b.textContent,b.scrollWidth<=b.clientWidth+1])),[["Overview",true],["Strength",true],["Body",true],["Habits",true]],"each view's name, whole");
  /* Since 19 Dec the page's header is the person, the name and its icons (js/ui/phead.js). */
  eq(await page.$eval('.phead .phead-t',e=>e.textContent),"Progress","the page's name in its header");
  eq(await page.$$eval('.phead [data-prof], .phead [data-recap]',a=>a.length),2,"the profile, and the month in review a tap away");
  await page.tap('[data-ptab="strength"]');await pause(page);
  eq(await page.$$eval('.pghalf .seg-b',a=>a.map(b=>[b.getAttribute("aria-label"),b.querySelectorAll(".seg-dim").length])),
    [["Whole body",0],["Upper body",1],["Lower body",1]],"one figure, the other half faint");
  /* 3.36 (owner, 19 Dec: the bar jumped between the tabs): the views and the range sit in the
     same place on every tab; Strength's halves are its own row, inside the view, at the end. */
  const at=async()=>page.evaluate(()=>["pgtabs2","pgrange"].map(c=>{const r=document.querySelector("."+c).getBoundingClientRect();return [Math.round(r.top),Math.round(r.width)];}));
  const sAt=await at();
  for(const tb of ["overview","body","habits"]){await page.tap('[data-ptab="'+tb+'"]');await pause(page,300);eq(await at(),sAt,tb+": the views and the range where they were");}
  await page.tap('[data-ptab="strength"]');await pause(page,300);
  const low=await page.evaluate(()=>{const h=document.querySelector(".psec .pghalf"),p=h.closest(".pnl");
    return [p&&p.querySelector("h2").textContent,!!(p&&p.querySelector(".pglifts .pgex")),h.getBoundingClientRect().bottom<innerHeight,document.querySelectorAll(".pghalf .seg-l").length];});
  eq(low,["Your lifts",true,true,3],"the halves on the panel of the lifts they choose among, on the first screen, each with its word (4.26)");
  const keep=await page.$('.pghalf');await page.tap('[data-phalf="lower"]');await pause(page);
  eq(await page.$eval('[data-phalf="lower"]',e=>e.getAttribute("aria-pressed")),"true","Lower chosen");
  eq(await keep.evaluate(e=>e.isConnected),true,"the control is kept, not rebuilt");
  eq(await page.$eval('.dock-b[data-tab="coach"] svg path',e=>e.getAttribute("d").startsWith("M6.2 15.2")),true,"Coach's icon is the brain");
});
await test("Progress: cardio over a month is capsule bars a week, the newest in the accent with its figure",async page=>{
  await tapTab(page,"progress");await pause(page);
  /* Two runs, a week apart (5 Nov: total kilos lifted mostly counted the sessions, so the bars are cardio's minutes now). */
  await page.evaluate(async()=>{const st=await import("/js/state.js"),U=await import("/js/util.js");const S=st.S;
    const b=n=>{const d=new Date(U.today()+"T12:00:00");d.setDate(d.getDate()-n);return d.toISOString().slice(0,10);};
    S.sessions.unshift({id:"r1",date:b(0),dayName:"Running",entries:[{name:"Running",sets:[{min:30,km:5}]}]});
    S.sessions.push({id:"r2",date:b(9),dayName:"Running",entries:[{name:"Running",sets:[{min:20,km:3}]}]});
    S.sessions.sort((x,y)=>x.date<y.date?1:-1);
    const V=(await import("/js/ui/view.js")).V;V.ptab="habits";(await import("/js/ui/render.js")).render();});await pause(page,600);
  const r=await page.evaluate(()=>{const c=document.querySelector(".caps");if(!c)return null;
    const cs=[...c.querySelectorAll(".caps-c")];
    return {n:cs.length,on:cs.map(x=>x.classList.contains("on")).lastIndexOf(true),v:(c.querySelector(".caps-c.on .caps-v")||{}).textContent,
      label:c.getAttribute("aria-label"),round:getComputedStyle(c.querySelector(".caps-b")).borderTopLeftRadius};});
  if(!r)throw new Error("no capsule bars");
  eq(r.on,r.n-1,"the newest is the one marked");
  if(!/^[\d,]+ min$/.test(r.v||""))throw new Error("its figure: "+r.v);
  if(!/^Cardio minutes a week/.test(r.label))throw new Error("no name for a screen reader: "+r.label);
  eq(await page.$eval('.pgcd .pgstats3',e=>e.textContent.includes("6:00")),true,"the best pace, 6:00 a km");
  if(parseFloat(r.round)<10)throw new Error("not rounded: "+r.round);
});
await test("Coach page: this week's strip agrees with Training's week; the ask box opens the chat ready to type; Training's and Food's cards open their plan pages",async page=>{
  await tapTab(page,"train");await pause(page);
  const wk=await page.evaluate(async()=>{const st=await import("/js/state.js"),D=await import("/js/engine/dayplan.js"),Sc=await import("/js/engine/schedule.js"),U=await import("/js/util.js");
    const sp=st.split(),now=U.today();let done=0,plan=0;
    Sc.weekDates(now).forEach(iso=>{const d=D.planOn(sp,iso);if(d.kind==="done")done++;if(d.kind==="done"||(d.kind!=="past"&&!d.rest&&d.kind!=="none"))plan++;});return [done,plan];});
  await coach(page,"ai");
  const w=await page.evaluate(()=>[...document.querySelectorAll(".cweek2-w b")].map(b=>b.textContent));
  eq(w,wk[1]?[String(wk[0]),String(wk[1])]:[],"the same workouts as the plan's week");
  /* 3.62: the bar became the week day by day: as many days done and to come as the plan's. */
  const strip=await page.evaluate(()=>[document.querySelectorAll(".cweek2-days .cwd").length,document.querySelectorAll(".cwd-t.cwd-done").length,
    document.querySelectorAll(".cwd-t.cwd-done,.cwd-t.cwd-plan").length]);
  eq(strip,[7,wk[0],wk[1]],"seven days, the plan's done and planned");
  eq(await page.$$eval('.cask [data-coachopen]',a=>a.length),0,"no box that opens the same chat as the Coach button");
  await page.tap('#cfab .cfab');await pause(page,400);await page.focus('#chatq');
  eq(await page.evaluate(()=>[document.activeElement&&document.activeElement.id,!!document.querySelector("#cpanel .cp-f")]),["chatq",true],"the box has the caret");
  const bb=await (await page.$('.cp [data-coachclose]')).boundingBox();
  if(bb.y<0)throw new Error("the close is off the top of the screen");
  await page.touchscreen.tap(bb.x+bb.width/2,bb.y+bb.height/2);await pause(page,500);
  eq(await ev(page,"[V.tab,!!V.coach]"),["coach",false],"back to the Coach page");
  await pause(page,600);
  if(!(await page.$('.sg-list [data-setup]')))throw new Error("no way to take the assessment again");
  await tapTab(page,"train");await pause(page,300);
  await page.tap('.pgc [data-tplan="program"]');await pause(page,400);
  eq(await ev(page,"[V.tab,V.train,V.tplan]"),["train","plan","program"],"Training's card: the program");
  await tapTab(page,"food");await pause(page,300);
  await page.tap('.fs-planb');await pause(page,400);
  eq(await ev(page,"[V.tab,V.fplan]"),["food","plan"],"Food's card: the meal plan");
});
await test("Coach page in Arabic: the week's days run from the right, no English left in it",async page=>{
  await coach(page,"ai");
  const r=await page.evaluate(()=>{const d=[...document.querySelectorAll(".cweek2-days .cwd")];
    return {rtl:d.length===7&&d[0].getBoundingClientRect().left>d[6].getBoundingClientRect().left,
    txt:document.querySelector(".cweek2").innerText+" "+document.querySelector(".cask").innerText};});
  if(!r.rtl)throw new Error("the week does not start at the right");
  if(/[A-Za-z]{3,}/.test(r.txt))throw new Error("English on the Coach page: "+r.txt);
},{prefs:{lang:"ar"}});
/* One Arabic typeface since 30 Nov (owner: "disjointed, not premium"): the phone's own (SF
   Arabic on an iPhone), and Readex Pro, bundled, where there is none, as here. */
await test("Arabic type: one face for titles and text, the phone's own Arabic first and Readex Pro bundled for where there is none",async page=>{
  await page.evaluate(()=>document.fonts.ready);await pause(page,300);
  const r=await page.evaluate(()=>[...document.fonts].filter(f=>f.status==="loaded").map(f=>f.family.replace(/"/g,"")+"|"+(f.unicodeRange.indexOf("U+600-6FF")>=0||f.unicodeRange.indexOf("U+0600-06FF")>=0?"ar":"latin")));
  if(r.indexOf("BunyanAr|ar")<0)throw new Error("Readex Pro not loaded: "+JSON.stringify(r));
  if(r.indexOf("Outfit|ar")>=0)throw new Error("Alexandria still loaded: "+JSON.stringify(r));
  const fam=await page.evaluate(()=>[getComputedStyle(document.body).fontFamily,getComputedStyle(document.querySelector("h1,h2")||document.body).fontFamily].map(x=>x.split(",").map(y=>y.replace(/"/g,"").trim()).slice(0,4).join("|")));
  eq(fam,["-apple-system|SF Arabic|BlinkMacSystemFont|BunyanAr","-apple-system|SF Arabic|BlinkMacSystemFont|BunyanAr"],"titles and text, one stack: the phone's Arabic, then Readex Pro");
},{prefs:{lang:"ar"}});
/* ---- Food: what the body needs (js/engine/needs.js, js/ui/bodyneeds.js) ---- */
function lowProtein(){
  const db=seed();db.goals={kcal:2500,p:150,c:300,f:70,water:3000,steps:9000};
  const it=(n,k,p,c,f)=>({n,fid:"x"+n,grams:100,label:"1 serving",kcal:k,p,c,f});
  db.days[iso(0)]={water:2800,meals:{Breakfast:{done:true,items:[it("Bread and jam",900,20,170,15)]},Lunch:{done:true,items:[it("Pasta",1000,30,140,40)]}}};
  for(let i=1;i<=4;i++)db.days[iso(i)]={meals:{Lunch:{items:[it("Rice",2200,70,300,60)]}}};
  return db;}
await test("Food: in the evening with protein short, the body says so, lights protein, and offers three foods that log in one tap",async page=>{
  await page.addInitScript(()=>{Date.prototype.getHours=function(){return 19;};});await page.reload();await pause(page,1200);
  await tapTab(page,"food");await pause(page,400);
  eq(await page.$eval('.fbody-h',e=>e.textContent),"Your body needs more protein.","the headline");
  /* One slim card under the day's numbers, no figure repeating them (owner, 3 Nov). */
  eq(await page.evaluate(()=>[!document.querySelector('.fbody-d,.fbn'),!!document.querySelector('.fs-home + .fneed'),!!document.querySelector('.fneed .fneed-i.f-p')]),[true,true,true],"protein, in one card right under the summary; no figure");
  eq(await page.$eval('.fbody-pill',e=>e.textContent),"+100 g to go","what is left, to the nearest 5 g");
  eq(await page.$$eval('.fsug-t',a=>a.length),3,"three foods");
  const before=await ev(page,"Object.values(S.days[Object.keys(S.days).sort().pop()].meals).reduce((n,m)=>n+(m.items||[]).length,0)");
  const fid=await page.$eval('.fsug-t',e=>e.dataset.fsug.split("|")[0]);
  await page.$eval('.fsug-t',e=>e.scrollIntoView({block:"center"}));await page.tap('.fsug-t');await pause(page,600);
  const after=await ev(page,"Object.values(S.days[Object.keys(S.days).sort().pop()].meals).flatMap(m=>m.items||[])");
  eq([after.length,after.some(x=>x.fid===fid&&x.p>10)],[before+1,true],"logged, with its protein");
  if(!/Coach noticed/.test(await page.$eval('.fnoticed',e=>e.innerText)))throw new Error("no week card");
  /* "Build today's meal" is gone (owner, 3 Nov: "no actual value"). */
  eq(await page.$$eval('[data-fbuild]',a=>a.length),0,"no Build today's meal");
},{db:lowProtein()});
await test("Food: in the morning nothing is behind yet; with water short in the afternoon, a glass is offered instead of food",async page=>{
  await page.addInitScript(()=>{Date.prototype.getHours=function(){return 9;};});await page.reload();await pause(page,1200);
  await tapTab(page,"food");await pause(page,400);
  eq(await page.$$eval('.fneed,.fsug-t',a=>a.length),0,"on course at 9:00: no card at all");
  await page.evaluate(async()=>{Date.prototype.getHours=function(){return 17;};const s=await import("/js/state.js");
    const d=Object.keys(s.S.days).sort().pop();s.S.days[d].water=300;(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq([await page.$eval('.fbody-h',e=>e.textContent),!!(await page.$('.fneed .fneed-i.f-w'))],["Your body needs more water.",true],"water is what is behind");
  const w=await ev(page,"S.days[Object.keys(S.days).sort().pop()].water");
  await page.$eval('.fbody-glass',e=>e.scrollIntoView({block:"center"}));await page.tap('.fbody-glass');await pause(page,300);
  eq(await ev(page,"S.days[Object.keys(S.days).sort().pop()].water"),w+250,"a glass added");
},{db:lowProtein()});
/* ---- Live tracking: a run, a walk, a ride, a hike (js/ui/run.js, js/engine/run.js) ----
   The only way in is Log cardio: pick an outdoor activity, then "Track it live". */
async function liveStart(page,act){
  await tapTab(page,"train");await pause(page);
  await page.tap('[data-actsheet]');await pause(page);
  await page.tap('#sheet [data-quickact="'+act+'"]');await pause(page,500);
  await page.tap('#sheet [data-confirmok]');await pause(page,700);}
await test("Live tracking: no Running mode button on Training; Log cardio is the way in, for every outdoor activity",async page=>{
  await tapTab(page,"train");await pause(page);
  eq(await page.$$eval('#app [data-run]',a=>a.length),0,"no tile on Training");
  await page.tap('[data-actsheet]');await pause(page);
  eq(await page.$$eval('#sheet .actbtn.live',a=>a.map(e=>[e.dataset.quickact,e.querySelector("span").textContent,!!e.querySelector(".actbtn-gps")])),
    [["Running","Running, outdoor",true],["Walking","Walking, outdoor",true],["Hiking","Hiking",true],["Cycling","Cycling, outdoor",true],
     ["Trail Running/Walking","Trail Running/Walking",true]],"each outdoor one is marked as tracked live");
  eq(await page.$$eval('#sheet .actbtn:not(.live)',a=>a.some(e=>["Swimming","Running, Treadmill","Bicycling, Stationary","Football"].includes(e.dataset.quickact))),true,"indoor and sports are logged as before");
  await page.tap('#sheet [data-quickact="Cycling"]');await pause(page,500);
  eq(await page.$$eval('#sheet [data-confirmok],#sheet [data-confirmalt]',a=>a.map(b=>b.textContent)),["Track it live","Log one I've done"],"both ways");
  if(!/your speed/.test(await page.$eval('#sheet',e=>e.textContent)))throw new Error("a ride is read as speed");
  /* Logged after the fact: the logger, for a ride. */
  await page.tap('#sheet [data-confirmalt]');await pause(page,600);
  eq(await ev(page,"[!!S.run,!!S.active&&S.active.entries[0].name]"),[false,"Cycling"],"the logger, for the ride");
});
await test("Live tracking: a run's positions become distance and a route; pause stops the clock; Finish saves a Running activity",async page=>{
  const ctx=page.context();
  await ctx.grantPermissions(["geolocation"]);await ctx.setGeolocation({latitude:30.0444,longitude:31.2357,accuracy:8});
  await liveStart(page,"Running");
  eq(await page.evaluate(()=>[!!document.querySelector(".run"),document.body.classList.contains("focus"),document.querySelector(".run-h").textContent]),[true,true,"Running"],"the run fills the screen, no dock");
  eq(await page.evaluate(()=>[document.documentElement.scrollHeight<=innerHeight,getComputedStyle(document.querySelector(".run-ctl")).position]),[true,"fixed"],"one screen: nothing to scroll");
  /* About 7 m/s, a fix every 1.5 s: a stride the filter counts (js/engine/run.js). */
  for(let i=1;i<=12;i++){await ctx.setGeolocation({latitude:30.0444+i*0.00009,longitude:31.2357,accuracy:8});await pause(page,1500);}
  const r=await ev(page,"[S.run.pts.length,Math.round(S.run.dist),S.run.gps,S.run.act]");
  if(r[0]<3||r[1]<70||r[2]!=="on"||r[3]!=="Running")throw new Error("not tracking: "+JSON.stringify(r));
  if(!/^M[\d.]+ [\d.]+L/.test(await page.$eval('#runRoute',e=>e.getAttribute("d"))))throw new Error("no route drawn");
  if(!/^\d+:\d\d$/.test(await page.$eval('#runP',e=>e.textContent)))throw new Error("no pace");
  const dTop=await page.$eval("#runD",e=>Math.round(e.getBoundingClientRect().top));
  await page.tap('[data-run="pause"]');await pause(page,300);
  const t1=await page.$eval('#runT',e=>e.textContent);await pause(page,1600);
  eq(await page.$eval('#runT',e=>e.textContent),t1,"paused: the clock holds");
  eq(await page.$$eval('.run-ctl button',a=>a.map(b=>b.dataset.run)),["finish","resume"],"paused: Finish and Carry on, fixed at the bottom");
  eq(await page.$eval("#runD",e=>Math.round(e.getBoundingClientRect().top)),dTop,"pausing moves nothing");
  await page.tap('[data-run="resume"]');await pause(page,300);
  eq(await page.$$eval('.run-ctl button',a=>a.map(b=>b.dataset.run)),["pause"],"running: Pause only, so a brush of the screen never ends it");
  eq(await page.$eval('.run-ctl',e=>getComputedStyle(e).position),"fixed","the controls stay put as the page scrolls");
  await page.tap('[data-run="pause"]');await pause(page,300);
  await page.tap('[data-run="finish"]');await pause(page,600);
  eq(await page.evaluate(()=>[!!document.querySelector(".run.done"),!!document.querySelector(".wu, .wfin"),document.querySelectorAll("[data-runrpe]").length]),[true,false,4],"its own last page: no warm-up, no workout page (owner, 26 Dec)");
  await page.tap('[data-runrpe="8"]');await pause(page,200);
  await page.tap('[data-run="save"]');await pause(page,800);
  eq(await ev(page,"[V.train,S.sessions[0].entries[0].sets[0].rpe]"),["days",8],"on Training, its effort kept");
  const s=await ev(page,"[!!S.run,!!S.active,S.sessions[0].entries[0].name,S.sessions[0].entries[0].sets[0].km>0.03,S.sessions[0].entries[0].sets[0].route.length>=5,S.sessions[0].entries[0].sets[0].kcal>0]");
  eq(s,[false,false,"Running",true,true,true],"saved as a run with its distance, route and calories");
});
await test("Street map (owner, 26 Dec: \"actually map to the map?\"): the streets stand where the person does; a redraw leaves them; switched off, nothing is asked for; without internet, the route alone",async(page,env)=>{
  const ctx=page.context(),asked=[];page.on("request",r=>{if(/openfreemap/.test(r.url()))asked.push(r.url());});
  /* The middle of tile 14/9613/6758, where the made tile's two streets cross. */
  const at=await page.evaluate(async()=>(await import("/js/engine/tiles.js")).tileLatLon(9613.5,6758.5,14));
  await ctx.grantPermissions(["geolocation"]);await ctx.setGeolocation({latitude:at[0],longitude:at[1],accuracy:6});
  eq(asked.length,0,"nothing asked for before a run");
  await liveStart(page,"Running");await page.waitForSelector(".run.mapped",{timeout:6000});await pause(page,400);
  const r=await page.evaluate(()=>{const m=s=>{const b=document.querySelector(s).getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2];};
    return {dot:m("#runNow"),st:m(".run-map .sm-r1")[1],av:m(".run-map .sm-r3")[0],cr:document.querySelector(".run-cr").textContent,name:[...document.querySelectorAll(".sm-t text")].map(e=>e.textContent)};});
  if(Math.abs(r.dot[1]-r.st)>1.5||Math.abs(r.dot[0]-r.av)>1.5)throw new Error("the crossing is not under the person standing on it: "+JSON.stringify(r));
  if(!/OpenStreetMap/.test(r.cr))throw new Error("no credit");
  for(const u of asked)if(/[?&]|lat|lon|30\.0|31\.2/.test(u.replace(/^https:\/\/[^/]+/,"")))throw new Error("more than a tile asked for: "+u);
  await page.evaluate(()=>{window.__m=document.querySelector(".run-map .sm-m");});
  await page.tap('[data-run="pause"]');await pause(page,300);
  eq(await page.evaluate(()=>[document.querySelector(".run-map .sm-m")===window.__m,!!document.querySelector(".run.mapped")]),[true,true],"paused: the same map, not drawn again");
  /* Off: gone, and nothing more is asked for. */
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.maps=false;(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq(await page.evaluate(()=>[!!document.querySelector(".run.mapped"),getComputedStyle(document.querySelector(".run-map .sm")).opacity,!!document.querySelector("#runNow")]),[false,"0",true],"off: the route alone");
  /* No internet, a place never seen. */
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.maps=true;st.S.run=null;await caches.delete("bunyan-map");st.saveDB();});await pause(page,400);
  await ctx.route(/openfreemap/,r=>r.abort());await page.reload();await pause(page,1000);
  await liveStart(page,"Running");await pause(page,900);
  eq(await page.evaluate(()=>[!!document.querySelector(".run.mapped"),!!document.querySelector(".run.has"),document.querySelector("#runD").textContent]),[false,true,"0.00"],"offline: it tracks all the same");
});
await test("Live tracking: a phone sitting still, its GPS wandering, is not a run — no distance, no route, and it says it is not moving",async page=>{
  const ctx=page.context();
  await ctx.grantPermissions(["geolocation"]);await ctx.setGeolocation({latitude:30.0444,longitude:31.2357,accuracy:12});
  await liveStart(page,"Running");
  /* About 10 m of wander each way, a fix a second, for twenty seconds (owner, 28 Oct:
     a shaken phone on a chair drew a line across the map). */
  const w=[[8,-6],[-9,4],[3,10],[-7,-8],[10,2],[-4,-9],[6,7],[-10,1],[2,-10],[9,5],[-6,8],[4,-7],[-8,-3],[7,9],[-3,6],[10,-4],[-9,-6],[5,3],[-2,-9],[8,8]];
  for(const [dx,dy] of w){await ctx.setGeolocation({latitude:30.0444+dy/111195,longitude:31.2357+dx/96300,accuracy:12});await pause(page,1000);}
  const r=await ev(page,"[Math.round(S.run.dist),S.run.pts.length]");
  if(r[0]>15)throw new Error("counted the wander as a run: "+JSON.stringify(r));
  eq(await page.$eval('#runD',e=>e.textContent),"0.00","the distance stays at nothing");
  if(!/Standing still/.test(await page.$eval('#runSt',e=>e.textContent)))throw new Error("it does not say it is standing: "+await page.$eval('#runSt',e=>e.textContent));
  /* The phone here gives no speed of its own: about fifteen seconds of getting nowhere say so. */
  const mt=await page.$eval("#runT",e=>e.textContent);await pause(page,2500);
  eq(await page.$eval("#runT",e=>e.textContent),mt,"standing, the moving time waits");
});
await test("Live tracking: a ride is its own: Cycling, speed in km/h, saved as a ride with a ride's calories",async page=>{
  const ctx=page.context();
  await ctx.grantPermissions(["geolocation"]);await ctx.setGeolocation({latitude:30.0444,longitude:31.2357,accuracy:8});
  await liveStart(page,"Cycling");
  eq(await page.evaluate(()=>[document.querySelector(".run").dataset.act,document.querySelector(".run-h").textContent,
    [...document.querySelectorAll(".run-c>span")].map(e=>e.textContent)]),["Cycling","Cycling",["Moving time","Speed now km/h","Average km/h"]],"a ride, read as speed");
  /* 22 m a fix every 1.5 s is about 15 m/s (53 km/h): a run would call each a leap,
     a ride keeps them. */
  for(let i=1;i<=6;i++){await ctx.setGeolocation({latitude:30.0444+i*0.0002,longitude:31.2357,accuracy:8});await pause(page,1500);}
  const r=await ev(page,"[S.run.pts.length,Math.round(S.run.dist)]");
  if(r[0]<5||r[1]<80)throw new Error("a ride's speed was taken for a leap: "+JSON.stringify(r));
  if(!/^\d+\.\d$/.test(await page.$eval('#runP',e=>e.textContent)))throw new Error("no speed: "+await page.$eval('#runP',e=>e.textContent));
  await page.tap('[data-run="pause"]');await pause(page,300);
  await page.tap('[data-run="finish"]');await pause(page,500);await page.tap('[data-run="save"]');await pause(page,900);
  const e=await ev(page,"[S.sessions[0].entries[0].name,S.sessions[0].entries[0].sets[0].km>0.07,S.sessions[0].entries[0].sets[0].kcal>0]");
  eq(e,["Cycling",true,true],"saved as a ride");
  /* Training's card: the last ride, its speed, on its countryside. */
  await page.tap('.wc2 [data-wcdone],#sheet .btn').catch(()=>{});await pause(page,500);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,300);
  await tapTab(page,"train");await pause(page,500);
  eq(await page.$eval('.trun-last',e=>[e.dataset.act,/Last ride/.test(e.querySelector(".trun-k").textContent),/km\/h/.test(e.querySelector(".trun-s").textContent),
    !!e.querySelector(".trun-map .sm .sm-r1")]),["Cycling",true,true,true],"the last ride, with its speed, on its real streets");
});
await test("Live tracking: a walk and a hike each under its own name, read as pace; left, they can be discarded",async page=>{
  await liveStart(page,"Walking");
  eq(await page.evaluate(()=>[document.querySelector(".run-h").textContent,!!document.querySelector(".run-ico svg")]),["Walking",true],"a walk, its own mark until there is a route");
  await page.tap('[data-run="leave"]');await pause(page,400);
  await page.tap('#sheet [data-confirmalt]');await pause(page,400);
  eq(await ev(page,"!!S.run"),false,"discarded");
  await liveStart(page,"Hiking");
  eq(await page.evaluate(()=>[document.querySelector(".run-h").textContent,document.querySelector("#runP").nextElementSibling.textContent]),["Hiking","Average /km"],"a hike, read as pace");
});
await test("Live tracking: with location refused it is timed only, says so, and its last page takes the distance typed",async page=>{
  await page.evaluate(()=>{Object.defineProperty(navigator,"geolocation",{configurable:true,value:{watchPosition:(ok,err)=>{setTimeout(()=>err({code:1}),50);return 1;},clearWatch:()=>{}}});});
  await liveStart(page,"Walking");
  eq(await page.$eval('#runGps',e=>[e.className,e.querySelector(".vh").textContent]),["run-gps denied","Location is off"],"the chip says so");
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.run.ms=125000;(await import("/js/ui/render.js")).render();});await pause(page,300);
  if(!/Timed only/.test(await page.$eval('#runSt',e=>e.textContent)))throw new Error("no note");
  await page.tap('[data-run="pause"]');await pause(page,300);
  await page.tap('[data-run="finish"]');await pause(page,600);
  await page.fill("#run_km","0.25");await pause(page,200);
  if(!/^8:\d\d$/.test(await page.$eval("#runP",e=>e.textContent)))throw new Error("the pace does not follow the distance typed: "+await page.$eval("#runP",e=>e.textContent));
  await page.tap('[data-run="save"]');await pause(page,700);
  eq(await ev(page,"[!!S.run,!!S.active,S.sessions[0].entries[0].name,S.sessions[0].entries[0].sets[0].km,S.sessions[0].entries[0].sets[0].min]"),[false,false,"Walking",.25,2],"saved from its own page, with the distance typed");
});
await test("A run ends as a run (owner, 26 Dec: \"I get the warm up page for the running after I finish the run?\"): nothing recorded says so and saves nothing; a run or a match written down afterwards opens on its own page, with no warm-up",async page=>{
  await liveStart(page,"Running");await page.tap('[data-run="pause"]');await pause(page,250);
  await page.tap('[data-run="finish"]');await pause(page,500);
  if(!/Nothing to save yet/.test(await page.$eval("#sheet",e=>e.innerText)))throw new Error("not said");
  const red=()=>page.$eval("#sheet .cf-alt",e=>{const d=document.createElement("i");d.style.color="var(--danger)";document.body.appendChild(d);const c=getComputedStyle(d).color;d.remove();return getComputedStyle(e).color===c&&/Discard/.test(e.textContent);});
  eq(await red(),true,"discard is red");
  eq(await ev(page,"[!!S.run,!!S.active]"),[true,false],"still there, and no workout opened");
  await page.tap('#sheet [data-confirmok]');await pause(page,400);eq(await ev(page,"S.run.since!=null"),true,"carries on");
  await page.tap('[data-run="leave"]');await pause(page,400);eq(await red(),true,"and on the cross's question (owner, 26 Dec: \"Discard here should be red right?\")");
  await page.tap('#sheet .cf-no');await pause(page,400);if(!(await ev(page,"S.run.since!=null")))await page.tap('[data-run="resume"]');await pause(page,250);
  await page.tap('[data-run="pause"]');await pause(page,250);await page.tap('[data-run="finish"]');await pause(page,400);await page.tap('#sheet [data-confirmalt]');await pause(page,400);
  const n=await ev(page,"S.sessions.length");
  for(const a of ["Running","Padel"]){
    await page.evaluate(async a=>{(await import("/js/ui/actions.js")).startActivity(a);},a);await pause(page,500);
    eq(await page.evaluate(()=>[!!document.querySelector("[data-wutick]"),document.querySelectorAll(".fw-actx [data-actint]").length,!!document.querySelector(".fw-acti svg")]),[false,4,true],a+": minutes and effort at once, its own mark");
    eq(await page.$$eval("#app #in_km",e=>e.length),a==="Running"?1:0,a+": distance where it means anything");
    await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.active=null;st.saveDB();(await import("/js/ui/render.js")).render();});}
  eq(await ev(page,"S.sessions.length"),n,"nothing saved on the way");
});
await test("Live tracking: a session outlives closing the app, and the back gesture asks before ending it",async page=>{
  await liveStart(page,"Cycling");
  await page.reload();await pause(page,1200);
  eq(await page.evaluate(()=>[!!document.querySelector(".run"),document.querySelector(".run-h").textContent]),[true,"Cycling"],"still riding after a reload");
  await page.tap('[data-run="leave"]');await pause(page,400);
  eq(await page.$eval('#sheet',e=>/End it here/.test(e.innerText)),true,"asks");
  await page.tap('[data-confirmalt]');await pause(page,400);
  eq(await ev(page,"[!!S.run,S.sessions.filter(s=>s.entries[0].name==='Cycling').length]"),[false,0],"discarded: nothing saved");
});
/* ---- glass pop-ups and the ringed tiles (index.html, js/ui/views/home.js) ---- */
await test("Sheets (owner, 20 Dec, the colour system): a sheet is the theme's raised surface, solid, and the veil over the page is light; a toast stays glass",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("set_app");});await pause(page,500);
  const r=await page.evaluate(()=>{const b=getComputedStyle(document.querySelector("#sheet .sheetbox")),sh=getComputedStyle(document.querySelector("#sheet"));
    const alpha=c=>{const m=c.match(/rgba?\(([^)]+)\)/);if(!m)return 1;const p=m[1].split(",");return p.length>3?+p[3]:1;};
    return {blur:(b.backdropFilter||b.webkitBackdropFilter||""),bg:b.backgroundColor,bga:alpha(b.backgroundImage.match(/rgba\([^)]*\)\s*$/)?b.backgroundImage.match(/rgba\([^)]*\)\s*$/)[0]:b.backgroundColor),veil:alpha(sh.backgroundColor)};});
  eq([r.bg,r.bga],[await page.evaluate(()=>{const d=document.createElement("i");d.style.color="var(--raised)";document.body.appendChild(d);const c=getComputedStyle(d).color;d.remove();return c;}),1],"solid, the raised surface");
  if(!(r.veil<0.5))throw new Error("the veil is as heavy as before: "+r.veil);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();(await import("/js/ui/view.js")).toast("Saved.");});await pause(page,200);
  if(!/blur/.test(await page.$eval('.toast',e=>getComputedStyle(e).backdropFilter||getComputedStyle(e).webkitBackdropFilter)))throw new Error("the toast is not glass");
});
await test("Training: steps sit in a ring that fills to the goal, and say so when it is met",async page=>{
  await tapTab(page,"train");await pause(page);
  const ring=()=>page.$eval('.htile.steps',e=>{const a=e.querySelector('.htile-ring .a');return {arc:a?a.getAttribute("stroke-dasharray"):null,met:!!e.querySelector('.htile-met'),label:e.getAttribute("aria-label")};});
  let r=await ring();
  eq([r.arc,r.met],["44 100",false],"4,000 of 9,000: 44%");
  if(!/44% of goal/.test(r.label))throw new Error("the share is not in its name: "+r.label);
  await page.evaluate(async()=>{const s=await import("/js/state.js");const d=Object.keys(s.S.days).sort().pop();s.S.days[d].steps=9500;(await import("/js/ui/render.js")).render();});await pause(page,200);
  r=await ring();
  eq([r.arc,r.met],["100 100",true],"over the goal: a full ring and Goal met");
  eq(await page.$eval('.htile.weight .htile-ring',()=>true).catch(()=>false),false,"weight has no goal, so no ring");
},{db:Object.assign(seed(),{days:{[iso(0)]:{steps:4000,meals:{}}}})});
await test("Training: the last run of the fortnight is a card with its route, distance and pace, and opens its day",async page=>{
  await tapTab(page,"train");await pause(page);
  const r=await page.evaluate(()=>{const c=document.querySelector(".trun-last");if(!c)return null;
    return {km:c.querySelector(".trun-t b").textContent,d:(c.querySelector(".trun-map path.rt")||{getAttribute:()=>""}).getAttribute("d"),s:c.querySelector(".trun-s").textContent,date:c.dataset.openday};});
  if(!r)throw new Error("no card");
  eq([r.km,r.s,r.date],["4.86 km","5:33 /km · 27 min",iso(1)],"the run");
  if(!/^M[\d.]+ [\d.]+(L[\d.]+ [\d.]+){5,}/.test(r.d))throw new Error("no route: "+r.d);
  await page.$eval('.trun-last',e=>e.scrollIntoView({block:"center"}));await page.tap('.trun-last');await pause(page,400);
  eq(await ev(page,"[V.sheet,V.sd&&V.sd.date]"),["dayview",iso(1)],"the day opens");
},{db:(()=>{const db=seed(),route=[];for(let i=0;i<20;i++){const a=i/20*2*Math.PI;route.push([30+0.004*Math.sin(a),31+0.006*(1-Math.cos(a))]);}
  db.sessions.unshift({id:"run1",date:iso(1),dayName:"Running",activeMs:1.6e6,entries:[{name:"Running",muscle:"Cardio",kind:"activity",sets:[{w:0,r:0,min:27,km:4.86,rpe:6,kcal:389,gps:1,route}]}]});return db;})()});
await test("Training: no run in the last fortnight, no run card",async page=>{
  await tapTab(page,"train");await pause(page);
  eq(await page.$$eval('.trun-last',a=>a.length),0);
});
/* ---- The workout screen (docs/design/workout-spec.md) ---- */
await test("Workout screen: steppers move by the engine's own step; the check logs from the rest and says so, with Undo",async page=>{
  await startWorkout(page);
  const w0=await ev(page,"V.draft.w"),step=await F(page,`F.incrementFor(S.active.entries[0].name,${w0})`);
  await page.tap('[data-sstep="w"][data-d="1"]');await pause(page,200);
  eq(await ev(page,"V.draft.w"),Math.round((w0+step)*100)/100,"one tap, one step");
  eq(await page.$eval('[data-sstep="w"][data-d="1"]',e=>(e.querySelector(":scope>.hapt-in")||e).getAttribute("aria-label")),"More "+step+" kg","the button's name says the step");
  await page.tap('[data-sstep="r"][data-d="-1"]');await pause(page,200);
  const r=await ev(page,"V.draft.r");
  await page.tap('[data-logset]');await pause(page,300);
  eq(await ev(page,"[S.active.entries[0].sets.length,S.active.entries[0].sets[0].r,V.restEnd>Date.now()]"),[1,r,true],"logged, resting");
  eq(await page.$eval('#app .log.ok b',e=>e.textContent),"Set 1 logged");
  if(!(await page.$('#app .fw-rest #restDig')))throw new Error("no rest band");
  /* Undo takes it back and ends the rest it started. */
  await pause(page,700);await page.tap('[data-undolog]');await pause(page,300);
  eq(await ev(page,"[S.active.entries[0].sets.length,V.restEnd>Date.now()]"),[0,false],"undone");
  /* The check logs during a rest, in one tap, and the log control reads the next set after a moment. */
  await page.tap('[data-logset]');await pause(page,900);
  await page.tap('[data-logset]');await pause(page,2300);
  eq(await ev(page,"S.active.entries[0].sets.length"),2,"logged from the rest");
  eq(await page.$eval('#app [data-logset]',e=>e.textContent),"Log set 3");
},{prefs:{autorest:true}});
await test("Workout screen: a warm-up set (no button for it any more; the logic stays for the sets already logged) is out of volume and numbering; delete asks in its sheet",async page=>{
  await startWorkout(page);
  const w=await ev(page,"V.draft.w");
  if(await page.$('#app [data-addwu]'))throw new Error("the Add warm-up button is still there");
  await page.evaluate(async()=>{(await import("/js/ui/workout.js")).addWarmup();});await pause(page,300);
  eq(await page.$eval('#app [data-logset]',e=>e.textContent),"Log warm-up");
  eq(await page.$eval('#app .fw-s',e=>e.textContent),"Warm-up","the page says warm-up");
  eq(await ev(page,"V.draft.w"),w,"starts from the working weight (no warm-up recommended)");
  await page.tap('[data-sstep="w"][data-d="-1"]');await page.tap('[data-sstep="w"][data-d="-1"]');await pause(page,200);
  await page.tap('[data-logset]');await pause(page,300);
  eq(await page.$eval("#app .log.ok b",x=>x.textContent),"Warm-up logged","the logged state names it");
  await pause(page,2100);
  const e=await ev(page,"S.active.entries[0]");
  eq([e.sets.length,e.sets[0].wu,e.wuq],[1,true,0],"logged as a warm-up");
  eq(await page.$eval('#app [data-logset]',x=>x.textContent),"Log set 1","working sets keep their own numbers");
  eq(await ev(page,"V.draft.w"),w,"the working set does not start from the warm-up");
  eq(await F(page,"F.sessionVolume(S.active)"),0,"a warm-up is not volume");
  /* Delete asks inside the row; Cancel keeps it, Delete removes it and its row. */
  const rows=await page.$$eval('#app .fw-set',a=>a.length);
  await setSheet(page,0,'[data-delset="0"]');await pause(page,300);
  if(!(await page.$('#sheet [data-delok="0"]')))throw new Error("no confirm in its sheet");
  await page.tap('[data-delno]');await pause(page,200);eq(await ev(page,"S.active.entries[0].sets.length"),1,"cancel keeps it");
  await page.tap('#sheet [data-delset="0"]');await pause(page,300);await page.tap('[data-delok="0"]');await pause(page,700);
  eq([await ev(page,"[S.active.entries[0].sets.length,V.sheet]"),await page.$$eval('#app .fw-set',a=>a.length)],[[0,null],rows-1],"deleted, with its circle; the sheet closed");
},{prefs:{autorest:false}});
await test("Workout screen: a logged set's numbers can be corrected in place; a suggestion is marked until it is touched",async page=>{
  await startWorkout(page);
  const sg=()=>page.$eval('#in_w',e=>[e.classList.contains("sg"),/suggested/.test(e.getAttribute("aria-label"))]);
  eq(await sg(),[true,true],"a suggestion is known as one");
  await page.fill('#in_r','9');eq((await sg())[0],false,"typed: no longer a suggestion");
  await page.tap('[data-logset]');await pause(page,900);
  await setSheet(page,0);await page.fill('#sheet [data-setidx="0"][data-k="r"]','7');
  await page.evaluate(()=>document.activeElement.blur());await pause(page,300);
  eq(await ev(page,"S.active.entries[0].sets[0].r"),7,"corrected in place");
},{prefs:{autorest:false}});
/* ---- The floating Coach (js/ui/coachfab.js) ---- */
await test("Floating Coach: on every tab, never over a workout, a sheet or the keyboard; opening it from a workout keeps every value; Escape closes it",async page=>{
  const fab=()=>page.$$eval('#cfab .cfab',a=>a.length);
  for(const tab of ["train","food","progress","coach"]){await tapTab(page,tab);await pause(page,300);eq(await fab(),1,"on "+tab);}
  /* Docked beside the dock, in its band: it covers no content and nothing of the dock. */
  for(const w of [390,360,320]){await page.setViewportSize({width:w,height:780});await pause(page,250);
    const r=await page.evaluate(()=>{const f=document.querySelector("#cfab .cfab").getBoundingClientRect(),d=document.querySelector("nav .dock").getBoundingClientRect();
      return [Math.abs(f.bottom-d.bottom)<2,f.left>=d.right-1,f.right<=innerWidth];});
    eq(r,[true,true,true],w+": beside the dock, on screen");}
  await page.setViewportSize({width:390,height:844});await pause(page,200);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("backup");});await pause(page,300);
  eq(await fab(),0,"not over a sheet");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,300);
  await startWorkout(page);
  eq(await fab(),0,"not over the workout");
  await page.fill('#in_r','11');await page.tap('[data-sstep="w"][data-d="1"]');await pause(page,200);
  const before=await ev(page,"[V.logIdx,V.draft.w,S.active.entries[0].sets.length]");
  await page.tap('[data-sessmore]');await pause(page,400);await page.tap('#sheet [data-coachopen]');await pause(page,500);
  eq(await ev(page,"[V.coach,V.sheet]"),["compact",null],"the Coach from the workout's header");
  eq(await page.$$eval('#cpanel .cp-sug [data-chatsay]',a=>a.map(b=>b.dataset.chatsay)),["This machine is taken","This is too heavy","Show me the form","Swap this exercise"],"the workout's own questions: a machine taken first");
  await page.keyboard.press("Escape");await pause(page,500);
  eq(await ev(page,"[V.coach,V.logIdx,V.draft.w,S.active.entries[0].sets.length,document.getElementById('in_r').value]"),[null,...before,"11"],"closed, the workout as it was");
});
await test("Coach launcher wherever the dock is: a day, the program builder, a meal, the history, the profile; beside the dock, covering nothing; not over a live workout",async page=>{
  const at=async(label,set)=>{
    await page.evaluate(async src=>{const V=(await import("/js/ui/view.js")).V,S=(await import("/js/state.js")).S;(new Function("V","S",src))(V,S);(await import("/js/ui/render.js")).render();},set);
    await pause(page,400);
    const r=await page.evaluate(()=>{const nav=document.getElementById("nav"),d=document.querySelector("nav .dock").getBoundingClientRect(),f=document.querySelector("#cfab .cfab");
      const dock=getComputedStyle(nav).visibility==="visible";const fr=f&&f.getBoundingClientRect();
      return {dock,fab:!!f,beside:!!fr&&Math.abs(fr.bottom-d.bottom)<2&&fr.left>=d.right-1};});
    eq([r.dock,r.fab,r.beside],[true,true,true],label+": the dock and the coach beside it");};
  const day=await page.evaluate(async()=>(await import("/js/state.js")).split().days[0].id);
  await at("a day of the plan",'V.tab="train";V.train="day";V.dayId='+JSON.stringify(day)+';');
  await at("the program builder",'V.tab="train";V.train="builder";V.previewId=null;');
  await at("a meal",'V.tab="food";V.train="days";V.meal="Lunch";');
  await at("the history",'V.tab="progress";V.meal=null;V.phist=true;');
  await at("the profile",'V.tab="profile";V.phist=false;');
  await startWorkout(page);
  eq(await page.$$eval('#cfab .cfab',a=>a.length),0,"not over a live workout, where the dock is away too");
});
await test("Layout: scrolled to the end, every screen's content ends above the dock, and the Coach launcher covers no card on any of them",async page=>{
  for(const w of [390,320])for(const lang of ["en","ar"]){
    await page.setViewportSize({width:w,height:740});
    await page.evaluate(async l=>{(await import("/js/state.js")).S.prefs.lang=l;(await import("/js/ui/render.js")).render();},lang);await pause(page,200);
    for(const tab of ["train","food","progress","coach"]){
      await page.evaluate(()=>window.scrollTo(0,0));await pause(page,250);await tapTab(page,tab);await pause(page,400);
      for(const y of [0,1e6]){
        await page.evaluate(y=>window.scrollTo(0,y),y);await pause(page,450);
        const r=await page.evaluate(()=>{const d=document.querySelector("nav .dock").getBoundingClientRect(),f=document.querySelector("#cfab .cfab");
          const fr=f&&f.getBoundingClientRect(),hit=[],cards=[...document.querySelectorAll("#app .card, #app button, #app .num")].filter(e=>e.getClientRects().length);
          const over=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
          for(const c of cards){const cr=c.getBoundingClientRect();if(fr&&over(cr,fr))hit.push((c.className||c.tagName)+"");}
          const vis=getComputedStyle(document.getElementById("nav")).visibility==="visible"&&d.top<innerHeight;
          const last=Math.max(...[...document.querySelectorAll("#app > *")].map(e=>e.getBoundingClientRect().bottom));
          if(fr&&fr.top<d.top-1)hit.push("(above the dock band)");
          return {hit,end:vis?last<=d.top+1:true,dead:document.documentElement.scrollHeight-(scrollY+innerHeight)};});
        if(y?r.hit.length:r.hit.some(h=>h[0]==="("))throw new Error(w+" "+lang+" "+tab+" @"+y+": the launcher covers "+r.hit.join(", "));
        if(y&&!r.end)throw new Error(w+" "+lang+" "+tab+": the content ends under the dock");}}}
});
await test("Workout: the first time, a hint shows to swipe for the next exercise (from the right, in English and Arabic); a tap or a swipe puts it away for good",async page=>{
  await startWorkout(page);await pause(page,1200);
  const h=await page.evaluate(()=>{const e=document.querySelector(".swhint .swhint-edge");if(!e)return null;const r=e.getBoundingClientRect();
    return {right:Math.round(innerWidth-r.right),text:document.querySelector(".swhint h2").textContent};});
  eq(h,{right:0,text:"Swipe left for the next exercise"},"at the right edge, saying which way");
  await page.tap('.swhint');await pause(page,400);
  eq(await ev(page,"[!!document.querySelector('.swhint'),S.prefs.toured.swipe]"),[false,1],"a tap puts it away and it is remembered");
  /* A swipe (here, moving to the next exercise) puts it away too. */
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;delete S.prefs.toured.swipe;S.prefs.lang="ar";(await import("/js/ui/render.js")).render();});
  await pause(page,1200);
  const a=await page.evaluate(()=>{const e=document.querySelector(".swhint .swhint-edge");return e?Math.round(innerWidth-e.getBoundingClientRect().right):null;});
  eq(a,0,"Arabic: at the right edge too");
  await page.evaluate(async()=>{(await import("/js/ui/workout.js")).jumpTo(1);});await pause(page,500);
  eq(await ev(page,"[!!document.querySelector('.swhint'),S.prefs.toured.swipe]"),[false,1],"moving on puts it away");
},{tour:true,prefs:{toured:{train:9,food:9,coach:9,progress:9,profile:9}}});
await test("Workout: with the sets done the next exercise is drawn and named, in view on a small phone; the exercise sheet never shows the old photos while its 3D figure loads",async page=>{
  await page.setViewportSize({width:375,height:667});
  await page.evaluate(async()=>{(await import("/js/state.js")).S.prefs.nowarm=false;});
  await startWorkout(page);
  await page.tap('[data-wuskip]');await pause(page,400);
  /* 25 Dec: while there are sets to do the page is only them; with the last one done, what comes
     next is drawn and named where the numbers were, one tap away. */
  eq(await page.$('.fw-nx'),null,"not beside the set being done");
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,e=S.active.entries[0];for(let i=0;i<9;i++)if(e.sets.length<(e.planned.sets||3)+(e.extra||0))e.sets.push({w:40,r:8});(await import("/js/ui/render.js")).render();});await pause(page,400);
  eq(await page.$eval('.fw-nx b',e=>e.textContent),await ev(page,"(async()=>(await import('/js/i18n/exnames.js')).exName(S.active.entries[1].name))()"),"the next one is named");
  eq(await page.$eval('.fw-nx',e=>{const b=e.getBoundingClientRect(),l=document.querySelector(".wkdock").getBoundingClientRect();return b.bottom<=l.top;}),true,"in view on a small phone");
  /* The figure's stage holds its size and shows no photos until it is drawn. No figure
     is shown until its exercise is checked (the safety gate), so this one is marked
     checked for the test, if it has a figure at all. */
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,V=(await import("/js/ui/view.js")).V;
    (await import("/js/data/mannequin/records.js")).markCheckedForTest(S.active.entries[V.logIdx].name);});
  await page.tap('[data-exdetail]');await pause(page,30);
  const f=await page.evaluate(()=>{const f=document.querySelector("#sheet .fig3d");if(!f)return "none";
    return [f.hasAttribute("data-still")||f.hasAttribute("data-live")?"ok":getComputedStyle(f.querySelector(".fig3d-still")).visibility];});
  if(f!=="none"&&f[0]!=="ok"&&f[0]!=="hidden")throw new Error("photos shown while loading: "+f);
});
await test("Workout: no Add warm-up; Add a set sits under the sets; when the rest is over it can be extended by 30 s or closed",async page=>{
  await startWorkout(page);
  eq(await page.evaluate(()=>[!!document.querySelector("#app [data-addwu]"),!!document.querySelector("#app .fw-sets [data-addrow]")]),[false,true],"no warm-up chip; + at the end of the sets");
  const n0=await ev(page,"S.active.entries[0].planned.sets");
  await page.tap('#app .fw-sets [data-addrow]');await pause(page,300);
  eq(await page.$$eval('#app .fw-set',a=>a.length),n0+1,"a set added");
  await page.fill('#in_w','40');await page.tap('[data-logset]');await pause(page,2500);
  await page.evaluate(async()=>{(await import("/js/ui/view.js")).V.restEnd=Date.now()+200;});await pause(page,2200);
  if(!(await page.$('#app .fw-rest.over')))throw new Error("rest not over");
  await page.tap('.fw-rest.over [data-rest="extend"]');await pause(page,300);
  eq(await ev(page,"[!!document.querySelector('.fw-rest.over'),Math.round((V.restEnd-Date.now())/1000)]"),[false,30],"30 s more");
  await page.evaluate(async()=>{(await import("/js/ui/view.js")).V.restEnd=Date.now()+200;});await pause(page,2200);
  await page.tap('.fw-rest.over [data-rest="skip"]');await pause(page,300);
  eq(await page.evaluate(()=>!!document.querySelector("#app .fw-rest")),false,"closed");
},{prefs:{autorest:true}});
await test("Warm-up: the figures, the pulse, the moves and Start, all in view; no photos that load in at different times",async page=>{
  await page.evaluate(async()=>{(await import("/js/state.js")).S.prefs.nowarm=false;});
  await startWorkout(page);
  const r=await page.evaluate(()=>{const f=document.querySelector(".fw-foot .log").getBoundingClientRect(),m=[...document.querySelectorAll(".fw-mv")];
    return [document.querySelectorAll(".fw-body svg").length,!!document.querySelector(".fw-pulse"),m.length>2,document.querySelectorAll(".wu img").length,m[m.length-1].getBoundingClientRect().bottom<=f.top,f.bottom<innerHeight];});
  eq(r,[2,true,true,0,true,true]);
});
/* ---- Phase 1 of the visual audit ---- */
/* WP-3: last time moved off the set card into the set list, as the faint value of each row
   still to do; the recommendation is the fields' own value, marked Suggested; how you feel
   is asked on Start. */
await test("Logger: a set's circle opens what that set was last time, done or still to do, in English and Arabic",async page=>{
  await startWorkout(page);
  const was=()=>page.$eval('#sheet .fw-was b',e=>e.textContent.replace(/\s+/g," ").trim());
  for(const i of [0,2]){await setSheet(page,i);await pause(page,200);eq(await was(),"60 kg × 8","set "+(i+1));await page.tap('#sheet .x');await pause(page,500);}
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  await setSheet(page,0);await pause(page,200);
  eq([await was(),await page.$$eval('#sheet .fw-edit input',a=>a.length)],["60 kg × 8",2],"done: last time, and its own numbers to correct");
},{prefs:{autorest:false}});
await test("Logger in Arabic: last time keeps its figures in order",async page=>{
  await startWorkout(page);
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,900);
  await setSheet(page,1);await pause(page,200);
  eq(await page.$eval("#sheet .fw-was b",e=>e.textContent.trim()),"60 كجم × 8");
},{prefs:{autorest:false,lang:"ar"}});
await test("Calm red: an empty plan slot is faint text; a meal's delete is a quiet icon until pressed",async page=>{
  await coach(page,"food","plan");
  const c=await page.$eval(".fs-pl .fs-mp i",e=>getComputedStyle(e).color);
  if(/255, 46, 58/.test(c))throw new Error("still red: "+c);
  await tapTab(page,"food");await page.tap('[data-meal="Lunch"]');await pause(page,400);
  await page.tap('[data-editfood="day|Lunch|0"]');await pause(page,700);
  eq(await page.$eval("#sheet [data-dropfood]",e=>getComputedStyle(e).backgroundColor),"rgba(0, 0, 0, 0)","no red block");
  await page.tap("#sheet [data-dropfood]");await pause(page,500);
  eq([await ev(page,"V.sheet"),await page.$$eval("#app .fs-row",a=>a.length)],[null,0],"removed, back on the meal");
  await page.tap(".toast-undo");await pause(page,400);
  eq(await page.$$eval("#app .fs-row",a=>a.length),1,"Undo brings it back");
},{db:Object.assign(seed(),{days:{[iso(0)]:{meals:{Lunch:{done:true,items:[{n:"Eggs",fid:"egg",grams:100,label:"100 g",kcal:143,p:12.6,c:.7,f:9.5}]}}}}})});
await test("Muscle map: an exercise shows what it works, front and back; Strength shades this week's sets on the body",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Barbell Squat"});});await pause(page,500);
  const m=await page.evaluate(()=>{const s=document.querySelector("#sheet .exd-musc .bmap");return s?{p:s.querySelectorAll(".m.p").length,s:s.querySelectorAll(".m.s").length,
    label:s.getAttribute("aria-label"),text:document.querySelector(".exd-musc-t").innerText}:null;});
  if(!m)throw new Error("no body map on the exercise");
  /* One shape per muscle and side: squat lights the quads in front; glutes, hamstrings and calves (front and back) lighter. */
  if(m.p<1||m.s<4)throw new Error("lit: "+JSON.stringify(m));
  if(!/Primary: Quads/.test(m.label)||!/Quads/.test(m.text))throw new Error("label: "+m.label);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,300);
  /* This week has sets whatever day it is: on the week's first day the seeded sessions
     are all last week's, so one is logged today (a copy of the latest). */
  await page.evaluate(async()=>{const st=await import("/js/state.js"),u=await import("/js/util.js");
    const c=JSON.parse(JSON.stringify(st.S.sessions[0]));c.date=u.today();c.id="mm"+Date.now();st.S.sessions.unshift(c);st.saveDB();});
  await tapTab(page,"progress");await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.ptab="strength";(await import("/js/ui/render.js")).render();});await pause(page,400);
  const w=await page.evaluate(()=>{const s=document.querySelector(".pgbody .bmap");return s?[...s.querySelectorAll(".m.h1,.m.h2,.m.h3,.m.h4")].length:-1;});
  if(w<1)throw new Error("the week is not on the body");
});
await test("Cardio & Sports: every activity has its own icon, and Cycling is offered once",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("acts");});await pause(page,500);
  const r=await page.evaluate(()=>{const t=[...document.querySelectorAll("#sheet .actbtn")];const by={};
    t.forEach(b=>{const k=b.querySelector("svg").innerHTML;(by[k]=by[k]||[]).push(b.dataset.quickact);});
    return {n:t.length,names:t.map(b=>b.dataset.quickact),shared:Object.values(by).filter(v=>v.length>1)};});
  if(r.names.indexOf("Bicycling")>=0)throw new Error("Bicycling beside Cycling");
  /* The three treadmills share the treadmill; a spinning class and the stationary bike share the bike. */
  eq(r.shared.map(v=>v.sort().join(",")).sort(),["Bicycling, Stationary,Spinning Class","Jogging, Treadmill,Running, Treadmill,Walking, Treadmill"],"only the same machine shares an icon");
});
await test("A weight change says its period the same way on Training, Overview and Body",async page=>{
  await tapTab(page,"train");await pause(page);
  await page.tap('.training-actions [data-sheet="weigh"]');await pause(page,400);
  const tr=await page.$eval('#sheet .weigh-trend',e=>e.innerText);
  await page.tap('#sheet .x[data-close]');await pause(page,400);
  if(!/kg in \d+ days/.test(tr))throw new Error("Training: "+tr);
  await tapTab(page,"progress");await pause(page,300);
  const ov=await page.$eval(".pghero .pgd",e=>e.textContent);
  if(!/kg in \d+ days$/.test(ov))throw new Error("Overview: "+ov);
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.ptab="body";(await import("/js/ui/render.js")).render();});await pause(page,300);
  const bd=await page.$eval(".pgwd .pgd",e=>e.textContent);
  if(!/kg in \d+ days$/.test(bd))throw new Error("Body: "+bd);
},{db:Object.assign(seed(),{body:[{date:iso(30),weight:85},{date:iso(9),weight:84.6},{date:iso(0),weight:84.8}]})});
await test("Surfaces: the page is glass, glass inside glass only tints, and a sheet focused from code draws no ring",async page=>{
  await tapTab(page,"profile");await pause(page,300);
  /* Tinted glass with no live blur on the page (owner, 17 Nov: restarts on the iPhone). */
  const b=await page.$eval("#app .sg-list",e=>{const s=getComputedStyle(e),m=s.backgroundColor.match(/[\d.]+/g)||[];return {bf:s.backdropFilter||s.webkitBackdropFilter||"none",a:m.length>3?+m[3]:1};});
  if(b.bf!=="none"||!(b.a<1))throw new Error("the settings rows are not tinted glass with no live blur: "+JSON.stringify(b));
  /* A second blur inside a frosted card would cost the phone and show nothing new. */
  const inner=await page.$$eval("#app :is(.card,.sg-list,.pid,.list) :is(.card,.list,.drow,.pill,.btn.g,.hbtn,.iconbtn,input,select,textarea)",
    a=>a.map(e=>{const s=getComputedStyle(e);return s.backdropFilter||s.webkitBackdropFilter||"none";}).filter(v=>v!=="none"));
  eq(inner,[],"nothing inside the glass blurs again");
  const d=await page.evaluate(()=>{const x=document.querySelector("nav .dock");const s=getComputedStyle(x);return s.backdropFilter||s.webkitBackdropFilter;});
  if(!/blur/.test(d))throw new Error("the dock lost its glass");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Barbell Squat"});});await pause(page,400);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Pullups"});});await pause(page,400);
  eq(await page.evaluate(()=>{const e=document.activeElement;return [e.classList.contains("sheetbox"),getComputedStyle(e).outlineStyle];}),[true,"none"]);
});
/* A partly transparent element cuts the glass inside it off from the ground: a page that
   faded in showed its cards and buttons thin and clear until the fade ended, then they
   frosted, a flash on every tab change. The page rises instead, and a sheet's veil fades
   by its colour. Sampled every frame while they come in. */
await test("Surfaces: changing page or opening a sheet never fades what holds the glass, so it does not flash",async page=>{
  const watch=sel=>page.evaluate(sel=>new Promise(res=>{const seen=[],t0=performance.now();
    (function f(){const e=document.querySelector(sel);if(e)seen.push(+getComputedStyle(e).opacity);
      if(performance.now()-t0<450)requestAnimationFrame(f);else res(seen);})();}),sel);
  await tapTab(page,"train");await pause(page,400);
  const w=watch("#app");await tapTab(page,"food");const seen=await w;
  if(!await page.evaluate(()=>document.getElementById("app").classList.contains("pagein")))throw new Error("the page did not animate in");
  eq(seen.filter(o=>o<1),[],"#app faded");
  const s=watch("#sheet .sheet");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Barbell Squat"});});
  eq((await s).filter(o=>o<1),[],"the sheet faded");
},{prefs:{anim:true}});
/* The live 3D figure (js/ui/mannequin.js): drawn by this browser's WebGL2 (software
   here). The suite runs with animations off, so each figure draws once and holds still
   until asked, which also keeps these tests quick. */
const mq=page=>page.evaluate(async()=>(await import("/js/ui/mannequin.js")).mannequins().map(m=>m.state()));
const probe=page=>page.evaluate(async()=>(await import("/js/ui/mannequin.js")).mannequins()[0].probe());
/* The safety gate (docs/FIGURE-V3.md 2.6): the app shows no figure that has not been
   reviewed, and none has yet. The renderer is still tested, on a figure marked checked
   for the length of one test through the records' test hook. */
function checkFig(page,name){return page.evaluate(async n=>{(await import("/js/data/mannequin/records.js")).markCheckedForTest(n);},name);}
async function waitLive(page){
  for(let i=0;i<40;i++){const s=await mq(page);if(s.length&&s[0].frames>0)return s;await pause(page,250);}
  throw new Error("the figure never drew: "+JSON.stringify(await mq(page)));}
await test("Live figure: the Seated Chest Press moves in 3D in the exercise sheet, its muscles lit, and survives a repaint",async page=>{
  await checkFig(page,"Machine Chest Press");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Machine Chest Press"});});await pause(page,600);
  const s=await waitLive(page);
  eq([s.length,s[0].live,s[0].err],[1,true,""],"one live figure");
  eq(await page.$eval("#sheet .fig3d",e=>[e.hasAttribute("data-live"),e.hasAttribute("data-mq-turn"),getComputedStyle(e.querySelector(".fig3d-still")).display]),
    [true,true,"none"],"live, turnable, the stills put away");
  eq(await page.$$eval("#sheet .fig3d-still img",a=>a.map(i=>i.getAttribute("src"))),
    ["img/fig/bn_machine_chest_press-0.webp","img/fig/bn_machine_chest_press-1.webp"],"the stills it falls back to");
  const pr=await probe(page);
  if(!(pr.lit>.002))throw new Error("no rim light on the figure: "+JSON.stringify(pr));
  /* The red is the muscles' (the machine's red line is there either way). */
  const off=await page.evaluate(async()=>{const m=(await import("/js/ui/mannequin.js")).mannequins()[0];m.setHL({});const r=m.probe();return r;});
  if(!(pr.red>off.red+.001))throw new Error("no lit muscle on the figure: "+JSON.stringify([pr.red,off.red]));
  /* A repaint keeps the same figure, at the same size: the patcher leaves the canvas be. */
  const w0=await page.$eval("#sheet .fig3d canvas",c=>[c.width,c.height]);
  await page.evaluate(async()=>{window.__fig=document.querySelector("#sheet .fig3d")._mq;(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq(await page.$eval("#sheet .fig3d canvas",c=>[c.width,c.height]),w0,"the canvas keeps its size");
  eq(await page.evaluate(()=>document.querySelector("#sheet .fig3d")._mq===window.__fig),true,"and its figure");
  /* Drag turns it; a tap plays it (it holds still with animations off). */
  const box=await page.$eval("#sheet .fig3d canvas",c=>{const r=c.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];});
  await page.mouse.move(box[0],box[1]);await page.mouse.down();await page.mouse.move(box[0]-60,box[1],{steps:4});await page.mouse.up();
  const turned=(await mq(page))[0];
  if(Math.abs(turned.yaw-55)<10)throw new Error("a drag did not turn it: "+turned.yaw);
  eq(turned.playing,false,"a drag is not a tap");
  await page.tap("#sheet .fig3d-play");await pause(page,200);
  eq([(await mq(page))[0].playing,await page.$eval("#sheet .fig3d",e=>e.hasAttribute("data-paused"))],[true,false],"the button plays it");
  await page.tap("#sheet .fig3d-play");await pause(page,200);
  eq((await mq(page))[0].playing,false,"and pauses it");
  /* Closed, it lets go of the graphics card. */
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,500);
  eq((await mq(page)).length,0,"nothing left running");
},{prefs:{palette:"red"}});
await test("Live figure, lit by role (FIGURE-V3 F-4): the Romanian deadlift lights its prime mover in full, its helpers at half and the core, which holds it, faintly; nothing else",async page=>{
  await checkFig(page,"Romanian Deadlift");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Romanian Deadlift"});});await pause(page,600);
  const s=await waitLive(page);
  eq([s.length,s[0].live,s[0].err],[1,true,""],"one live figure");
  const lit=await page.evaluate(async()=>(await import("/js/ui/mannequin.js")).mannequins()[0].state().lit);
  const lv=Object.values(lit).sort();
  eq([lit.abs,lv.includes(1),lv.every(v=>v===1||v===.5||v===.3)],[.3,true,true],"prime 1, helpers .5, the core .3: "+JSON.stringify(lit));
});
await test("Live figure, the phase in words (FIGURE-V3 F-4): in the sheet the figure says Lifting, Lowering or Hold as it moves, in step with the figure; paused it says nothing; the workout stage has no words; Arabic too",async page=>{
  await checkFig(page,"Romanian Deadlift");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Romanian Deadlift"});});await pause(page,600);
  await waitLive(page);
  /* Animations are off in the tests: a tap on play sets it moving, as the person would. */
  await page.tap("#sheet .fig3d-play");await pause(page,200);
  const seen=await page.evaluate(async()=>{const m=(await import("/js/ui/mannequin.js")).mannequins()[0],el=document.querySelector("#sheet .fig3d-phase"),out=[];
    const W={lift:"Lifting",lower:"Lowering",top:"Hold",hold:"Hold",rest:"Hold"};
    for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,100));const p=m.state().phase;out.push([p,el.textContent,el.textContent===(W[p]||"")]);}
    return out;});
  const words=[...new Set(seen.map(x=>x[1]).filter(Boolean))].sort(),phases=new Set(seen.map(x=>x[0]));
  eq([phases.has("lift"),phases.has("lower"),words.every(w=>["Hold","Lifting","Lowering"].includes(w)),seen.filter(x=>!x[2]).length<=2],[true,true,true,true],
    "lifting and lowering seen, each said as it happens: "+JSON.stringify(words));
  /* Paused: by the button, unless a slow machine has already paused it (frames over
     55 ms: mannequin.js stops itself), which says nothing just the same. */
  if(await page.evaluate(async()=>(await import("/js/ui/mannequin.js")).mannequins()[0].state().playing)){await page.tap("#sheet .fig3d-play");}
  await pause(page,300);
  eq(await page.$eval("#sheet .fig3d-phase",e=>[e.textContent,getComputedStyle(e).display]),["","none"],"paused: nothing said");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();const st=await import("/js/state.js");st.S.prefs.lang="ar";const d=await import("/js/i18n/dict.js");if(d.loadArabic)await d.loadArabic();
    (await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Romanian Deadlift"});});await pause(page,600);
  await waitLive(page);await page.tap("#sheet .fig3d-play");
  await page.waitForFunction(()=>{const e=document.querySelector("#sheet .fig3d-phase");return e&&e.textContent;},null,{timeout:8000});
  eq(/[؀-ۿ]/.test(await page.textContent("#sheet .fig3d-phase")),true,"in Arabic");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,300);
  await startWorkout(page);
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,V=(await import("/js/ui/view.js")).V;S.active.entries[V.logIdx].name="Romanian Deadlift";(await import("/js/ui/render.js")).render();});await pause(page,800);
  eq(await page.$$eval("#app .stg .fig3d-phase",a=>a.length),0,"no words on the workout stage");
});
await test("Live figure: a second exercise is the same figure on other equipment — the Seated Machine Row",async page=>{
  await checkFig(page,"Seated Machine Row");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Seated Machine Row"});});await pause(page,600);
  const s=await waitLive(page);
  eq([s[0].live,s[0].yaw],[true,145],"live, from its own view: behind, where the back works");
  const pr=await probe(page);
  const off=await page.evaluate(async()=>{const m=(await import("/js/ui/mannequin.js")).mannequins()[0];m.setHL({});return m.probe();});
  if(!(pr.red>off.red+.001))throw new Error("no lit muscle: "+JSON.stringify([pr.red,off.red]));
  /* What it lights is the library's: the back in full, the biceps at half. */
  eq(await page.evaluate(async()=>{const R=await import("/js/data/mannequin/rig.js"),E=await import("/js/data/exercises.js"),M=await import("/js/data/mannequin/motion.js"),C=await import("/js/data/mannequin/records.js");
    const rec=C.recordFor("Seated Machine Row"),hl=R.highlight(E.muscleOf("Seated Machine Row"),E.secondaryOf("Seated Machine Row"),rec.refine);
    return Object.keys(hl).filter(k=>hl[k]>0).sort();}),["biceps","lats","reardelt","traps"]);
},{prefs:{palette:"red"}});
await test("Live figure: it takes the theme — light mode lights the stage, Sage and Blue have no red",async page=>{
  await checkFig(page,"Machine Chest Press");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Machine Chest Press"});});await pause(page,600);
  await waitLive(page);
  const dark=await probe(page);
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.theme="light";(await import("/js/ui/render.js")).render();});await pause(page,400);
  eq((await mq(page))[0].look,"red|light","it saw the change");
  const light=await probe(page);
  if(!(light.mean[0]>dark.mean[0]+80))throw new Error("the stage did not lighten: "+JSON.stringify([dark.mean,light.mean]));
  if(!(light.red>.001))throw new Error("light mode lost the red: "+JSON.stringify(light));
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.theme="dark";S.prefs.palette="mono";(await import("/js/ui/render.js")).render();});await pause(page,400);
  eq((await mq(page))[0].look,"mono|dark");
  const mono=await probe(page);
  eq(mono.red,0,"no red in Black");
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.palette="blue";(await import("/js/ui/render.js")).render();});await pause(page,400);
  const blue=await probe(page);
  eq(blue.red,0,"Blue lights the muscles in its own colour");
},{prefs:{palette:"red"}});
/* The figure is off the workout screen (workout-spec.md): it lives behind ⓘ, in the
   exercise sheet, where it turns under a finger. */
/* 3.37 (owner, 19 Dec): the figure is in ⓘ only, beside the exercise's name. */
await test("Live figure: not on the workout's stage; ⓘ beside the name opens the exercise sheet, where it moves and turns",async page=>{
  await checkFig(page,"Machine Chest Press");
  await startWorkout(page);
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,V=(await import("/js/ui/view.js")).V;S.active.entries[V.logIdx].name="Machine Chest Press";(await import("/js/ui/render.js")).render();});await pause(page,600);
  eq(await page.$$eval("#app .fig3d,#app .formvis",a=>a.length),0,"no figure on the workout screen");
  await page.tap('.fw-pic');await pause(page,600);
  await waitLive(page);
  eq(await page.$eval("#sheet .fig3d",e=>[e.hasAttribute("data-live"),e.hasAttribute("data-mq-turn"),e.getAttribute("data-mq")]),[true,true,"Machine Chest Press"]);
});
await test("Live figure: the library's exercises are drawn by their movement's family — a Barbell Curl in the sheet",async page=>{
  await checkFig(page,"Barbell Curl");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Barbell Curl"});});await pause(page,600);
  const s=await waitLive(page);
  eq([s.length,s[0].live,s[0].err],[1,true,""],"one live figure");
  eq(await page.$eval("#sheet .fig3d",e=>[e.getAttribute("data-mq"),e.hasAttribute("data-mq-turn")]),["Barbell Curl",true]);
  /* its stills, where it cannot draw, are the library's own photographs */
  eq(await page.$$eval("#sheet .fig3d-still img",a=>a.map(i=>/Barbell_Curl\/[01]\.jpg$/.test(i.getAttribute("src")))),[true,true]);
  const pr=await probe(page);
  const off=await page.evaluate(async()=>{const m=(await import("/js/ui/mannequin.js")).mannequins()[0];m.setHL({});return m.probe();});
  if(!(pr.red>off.red+.001))throw new Error("no lit muscle: "+JSON.stringify([pr.red,off.red]));
  eq(await page.evaluate(async()=>{const R=await import("/js/data/mannequin/rig.js"),E=await import("/js/data/exercises.js"),C=await import("/js/data/mannequin/records.js");
    const n="Barbell Curl",hl=R.highlight(E.muscleOf(n),E.secondaryOf(n),C.recordFor(n).refine);return Object.keys(hl).sort();}),["biceps","forearms"],"the library's muscles");
  /* an exercise the families do not draw yet keeps its photographs */
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Atlas Stones"});});await pause(page,500);
  eq([(await mq(page)).length,await page.$$eval("#sheet .exd-form2 img",a=>a.length)],[0,2]);
},{prefs:{palette:"red"}});
await test("Live figure: a phone without WebGL2 keeps the start and end stills",async page=>{
  await checkFig(page,"Machine Chest Press");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Machine Chest Press"});});await pause(page,800);
  eq((await mq(page)).length,0,"nothing started");
  const st=await page.$eval("#sheet .fig3d",e=>{const s=e.querySelector(".fig3d-still");
    return [e.hasAttribute("data-live"),getComputedStyle(e.querySelector("canvas")).display,getComputedStyle(s).display,[...s.querySelectorAll("img")].map(i=>i.naturalWidth)];});
  eq(st,[false,"none","grid",[720,720]]);
  /* And it says why, on the photos (owner, 24 Nov: on the iPhone the figure showed its photos). */
  eq(await page.$eval("#sheet .fig3d",e=>[/no WebGL2/.test(e.getAttribute("data-why")||""),/no WebGL2/.test(getComputedStyle(e,"::after").content)]),[true,true],"the reason, said on the photos");
},{init:()=>{try{delete window.WebGL2RenderingContext;}catch(e){}}});
await test("Live figure: still loading after 4 s, the photos say so (owner, 24 Nov: no 3D seen on the phone)",async page=>{
  /* the body model's download never finishes, as on a slow first open */
  await page.route("**/img/fig/body.bin",()=>{});
  await checkFig(page,"Romanian Deadlift");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Romanian Deadlift"});});await pause(page,800);
  eq(await page.$eval("#sheet .fig3d",e=>[e.hasAttribute("data-still"),e.getAttribute("data-why")]),[false,null],"nothing said before 4 s");
  await pause(page,4000);
  eq(await page.$eval("#sheet .fig3d",e=>[e.hasAttribute("data-live"),e.hasAttribute("data-still"),e.getAttribute("data-why"),/still loading/.test(getComputedStyle(e,"::after").content)]),
    [false,true,"The 3D figure is still loading",true],"the photos, and why");
});
await test("Live figure: when the drawing itself cannot load, the photos say why",async page=>{
  await page.route("**/js/ui/mannequin.js",r=>r.abort());
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Pullups"});});await pause(page,1500);
  eq(await page.$eval("#sheet .fig3d",e=>[e.hasAttribute("data-live"),e.hasAttribute("data-still"),/couldn't start/.test(e.getAttribute("data-why")||""),getComputedStyle(e.querySelector(".fig3d-still")).visibility]),
    [false,true,true,"visible"],"the photos, and why");
});
await test("Simple mode (owner, 25 Nov): one switch in Profile turns the app into a plain log — Training and Food only, no coach, no suggestions, no question before a workout, last time's numbers; off again, everything is back",async page=>{
  await tapTab(page,"settings");await pause(page);
  await page.tap('[data-toggle="simple"]');await pause(page,400);
  eq(await ev(page,"S.prefs.simple"),true,"on, saved in the profile");
  eq(await page.$eval('[data-toggle="simple"]',e=>e.getAttribute("aria-checked")),"true","said as a switch");
  eq(await page.$$eval('nav .dock-b',a=>a.map(x=>x.dataset.tab)),["train","food"],"the dock: Training and Food");
  eq(await page.$$eval('#app [data-sheet="set_smart"],#app [data-sheet="set_chat"],#app [data-sheet="coachmem"]',a=>a.length),0,"the coach's settings are gone from Profile");
  /* an old way into Coach or Progress lands on Training */
  for(const tab of ["coach","progress"]){
    await page.evaluate(async x=>{(await import("/js/ui/view.js")).V.tab=x;(await import("/js/ui/render.js")).render();},tab);await pause(page,300);
    eq(await ev(page,"V.tab"),"train",tab+" lands on Training");}
  eq(await page.$$eval(".cfab",a=>a.length),0,"no coach button");
  eq(await page.$$eval("#app .tdc-lead,#app .tdc-st,#app .tdc-fuelw",a=>a.length),0,"the Today card says the day, not advice");
  eq(await ev(page,"document.documentElement.classList.contains('simple')"),true,"marked, for the dock's width");
  /* Start: no question first; the first set shows last time's numbers (the seed: 60 kg × 8) */
  await page.tap('[data-startday]');await pause(page,500);
  eq([await ev(page,"!!S.active"),await ev(page,"V.sheet")],[true,null],"the workout starts at once");
  eq([await ev(page,"V.draft.w"),await ev(page,"V.draft.r")],[60,8],"last time's weight and reps");
  eq(await page.$$eval("#sgTag",a=>a.length),0,"not called Suggested: nothing was worked out");
  /* the rest timer stays (owner, 25 Nov: "don't remove the rest timer"): a set logged starts it */
  await page.tap('[data-logset]');await pause(page,400);
  eq(await ev(page,"V.restEnd>Date.now()"),true,"the rest timer runs after a set");
  await leaveWorkout(page);
  await tapTab(page,"food");await pause(page);
  eq(await page.$$eval("#app .fneed,#app .ffuel,#app .fring-sig",a=>a.length),0,"Food: what you ate and what is left, no notes, no advice");
  eq(await page.$$eval("#app .fs-planb[data-fplan]",a=>a.length),1,"the way to the meal plan stays: the person's own plan (owner, 25 Nov)");
  /* off again (the workout is still open, saved for later: Profile from its own route) */
  await page.evaluate(async()=>{(await import("/js/ui/view.js")).V.tab="profile";(await import("/js/ui/render.js")).render();});await pause(page,400);
  await page.tap('[data-toggle="simple"]');await pause(page,400);
  eq(await page.$$eval('nav .dock-b',a=>a.map(x=>x.dataset.tab)),["train","food","coach","progress"],"all four back");
  eq(await ev(page,"document.documentElement.classList.contains('simple')"),false);
});
await test("Main tabs, swiped (owner, 25 Nov: pages shook left and right): a slanted drag on a page does not move it; in Simple mode the swipe goes between Training and Food only",async(page,env)=>{
  await tapTab(page,"food");await pause(page);
  const cdp=await env.ctx.newCDPSession(page);
  const drag=async(x0,y0,x1,y1,steps=12)=>{
    await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:x0,y:y0}]});
    for(let i=1;i<=steps;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x0+(x1-x0)*i/steps,y:y0+(y1-y0)*i/steps}]});await page.waitForTimeout(16);}
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await page.waitForTimeout(650);};
  /* a thumb going down the page, drifting sideways: 60 across, 40 down */
  let moved=false;
  await page.evaluate(()=>{window.__tx=0;const a=document.getElementById("app");new MutationObserver(()=>{if(/translateX\((?!0px)/.test(a.style.transform))window.__tx++;}).observe(a,{attributes:true,attributeFilter:["style"]});});
  await drag(300,420,240,460);
  eq([await ev(page,"V.tab"),await ev(page,"window.__tx")],["food",0],"a slanted drag leaves the page where it is");
  await drag(320,420,60,425);eq(await ev(page,"V.tab"),"coach","a level swipe still changes tab");
  /* Simple mode: Training and Food only */
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.simple=true;const v=await import("/js/ui/view.js");v.V.tab="food";(await import("/js/ui/render.js")).render();});await pause(page,400);
  await drag(320,420,60,425);eq(await ev(page,"V.tab"),"food","from Food, nothing further: Coach is not there");
  await drag(60,420,320,425);eq(await ev(page,"V.tab"),"train","back to Training");
});
await test("Plan tabs, swiped (owner, 25 Nov): what was on the screen does not go and come back — the drawings draw in once, from the swipe's copy through to the page; the weekdays do not fade in again",async(page,env)=>{
  await tapTab(page,"train");await pause(page);
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.train="plan";V.tplan="program";(await import("/js/ui/render.js")).render();window.scrollTo(0,0);});await pause(page,1200);
  const cdp=await env.ctx.newCDPSession(page);
  const drag=async(x0,y0,x1,y1,steps=12)=>{
    await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:x0,y:y0}]});
    for(let i=1;i<=steps;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x0+(x1-x0)*i/steps,y:y0+(y1-y0)*i/steps}]});await page.waitForTimeout(16);}
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});};
  /* a point on the tab's page that does not scroll sideways itself (the templates do) */
  const Y=async()=>page.evaluate(()=>{const p=document.querySelector("#app .psec"),r=p.getBoundingClientRect();
    for(let y=Math.max(r.top+10,80);y<Math.min(r.bottom,780);y+=20){const e=document.elementFromPoint(200,y);
      if(e&&p.contains(e)){let x=e,ok=true;while(x&&x!==p){if(x.scrollWidth>x.clientWidth+2&&/auto|scroll/.test(getComputedStyle(x).overflowX))ok=false;x=x.parentElement;}if(ok)return Math.round(y);}}
    return 400;});
  /* to Programs, never shown yet */
  let y=await Y();await drag(330,y,60,y+5);await page.waitForTimeout(80);
  eq(await ev(page,"V.tplan"),"programs","swiped to Programs");
  /* Programs has no drawings since 3.38 (the library's and favourites' tiles left it): any
     there are carry on from the copy; the weekdays below are the check that still applies. */
  const arts=await page.$$eval("#app .art.go",a=>a.map(e=>e.style.getPropertyValue("--art-t")));
  /* one draw-in, begun on the copy the finger brought in and carried on by the page:
     each is part-way through (a negative delay of the swipe's length), neither started
     again from nothing (0) nor shown finished (owner, 25 Nov: both were wrong) */
  const ms=arts.map(x=>parseInt(x,10));
  eq(ms.every(v=>v<=-50&&v>=-1500),true,"every drawing carries on from its copy: "+arts.join(","));
  await page.waitForTimeout(900);
  /* back to My program: its schedule's weekdays */
  await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(200);y=await Y();
  await drag(60,y,330,y+5);await page.waitForTimeout(80);
  eq(await ev(page,"V.tplan"),"program","swiped back");
  eq(await page.$eval("#app .program-schedule",w=>w.getAnimations().every(a=>a.playState==="finished")),true,"the weekdays are not faded in again on landing: their fade is finished");
  /* nothing on the landed page starts over afterwards (owner: "waits a second then flashes"):
     sampled every frame for 1.5 s, no entrance runs on it, only the drawings' draw-in */
  const late=await page.evaluate(()=>new Promise(r=>{const seen=new Set(),t0=performance.now();(function f(){
    document.getElementById("app").getAnimations({subtree:true}).forEach(a=>{const t=a.effect&&a.effect.target;
      if(a.playState==="running"&&t&&!(t.closest&&t.closest(".art"))&&!(a.effect.getTiming&&a.effect.getTiming().iterations===Infinity))seen.add((t.className&&t.className.baseVal!==undefined?t.className.baseVal:t.className)+":"+(a.animationName||""));});
    if(performance.now()-t0<1500)requestAnimationFrame(f);else r([...seen]);})();}));
  eq(late,[],"nothing on the landed page animates in after the swipe");
});
await test("Simple mode's settings (owner, 25 Nov): what it turns off shows as off and can be turned back on for Simple mode alone; leaving it, your own settings are as they were; Ask Coach is dimmed in the workout",async page=>{
  const feat=k=>page.evaluate(async k=>(await import("/js/engine/feat.js")).featOn(k),k);
  eq(await feat("blocks"),true,"blocks on outside Simple mode (the person's own setting)");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.simple=true;st.saveDB();(await import("/js/ui/actions.js")).openSheet("set_training");});await pause(page,500);
  const row=k=>page.$eval('#sheet [data-sfeat="'+k+'"]',e=>e.getAttribute("aria-checked"));
  eq([await row("blocks"),await row("warm"),await row("cool"),await row("suggest"),await row("ready")],["false","false","false","false","false"],"in Simple mode every one says off, as it is");
  await page.tap('#sheet [data-sfeat="blocks"]');await pause(page,300);
  eq([await row("blocks"),await feat("blocks"),await ev(page,"!!S.prefs.noblocks")],["true",true,false],"turned on for Simple mode: on in the app, the own setting untouched");
  await page.tap('#sheet [data-sfeat="suggest"]');await pause(page,300);
  eq(await feat("suggest"),true,"the next weight can be had back too");
  /* leaving Simple mode: the person's own settings, and the switches are the ordinary ones again */
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.simple=false;st.saveDB();(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq([await feat("blocks"),await feat("warm"),await page.$$eval('#sheet [data-sfeat]',a=>a.length)],[true,false,0],"own settings back (this profile has warm-ups off)");
  /* back in Simple mode, its own choices are remembered */
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.simple=true;(await import("/js/ui/actions.js")).closeSheet();});await pause(page,300);
  eq([await feat("blocks"),await feat("warm")],[true,false],"Simple mode's own choices kept");
  /* the workout's menu: Ask Coach dimmed, not tappable */
  await page.tap('[data-startday]');await pause(page,500);
  await page.tap('[data-sessmore]');await pause(page,400);
  eq(await page.$eval('#sheet .item[disabled]',e=>[e.textContent.indexOf("Ask Coach")>=0,getComputedStyle(e).opacity,e.hasAttribute("data-coachopen")]),[true,"0.45",false],"Ask Coach dimmed, does nothing");
});
await test("Simple mode, Coach and Progress back one at a time (road map, 25 Nov): each its own switch under Simple mode in Profile; on, its tab, its button and its settings are back, the other stays off; leaving Simple mode, both are there",async page=>{
  await tapTab(page,"settings");await pause(page);
  await page.tap('[data-toggle="simple"]');await pause(page,400);
  const sw=k=>page.$eval('#app [data-sfeat="'+k+'"]',e=>e.getAttribute("aria-checked"));
  const dock=()=>page.$$eval('nav .dock-b',a=>a.map(x=>x.dataset.tab));
  eq([await sw("coach"),await sw("progress"),await dock()],["false","false",["train","food"]],"in Simple mode both off, and said so");
  await page.tap('#app [data-sfeat="coach"]');await pause(page,400);
  eq([await sw("coach"),await sw("progress"),await dock()],["true","false",["train","food","coach"]],"the coach on: its tab back, Progress still off");
  eq(await page.$$eval('#app [data-sheet="set_smart"],#app [data-sheet="set_chat"],#app [data-sheet="coachmem"]',a=>a.length),3,"the coach's settings back in Profile");
  await page.evaluate(async()=>{(await import("/js/ui/view.js")).V.tab="progress";(await import("/js/ui/render.js")).render();});await pause(page,300);
  eq(await ev(page,"V.tab"),"train","Progress, still off, lands on Training");
  eq(await page.$$eval(".cfab",a=>a.length),1,"the coach's button back");
  await page.tap('[data-startday]');await pause(page,500);
  await page.tap('[data-sessmore]');await pause(page,400);
  eq(await page.$$eval('#sheet [data-coachopen]',a=>a.length),1,"Ask Coach in the workout, tappable");
  await page.evaluate(async()=>{const a=await import("/js/ui/actions.js");a.closeSheet();const st=await import("/js/state.js");st.S.active=null;st.saveDB();(await import("/js/ui/view.js")).V.tab="profile";(await import("/js/ui/render.js")).render();});await pause(page,400);
  await page.tap('#app [data-sfeat="progress"]');await pause(page,400);
  eq(await dock(),["train","food","coach","progress"],"Progress on too: all four");
  await page.tap('#app [data-sfeat="coach"]');await pause(page,400);
  eq([await dock(),await page.$$eval(".cfab",a=>a.length)],[["train","food","progress"],0],"the coach off again, alone");
  /* leaving Simple mode: both there, and its switches gone */
  await page.tap('[data-toggle="simple"]');await pause(page,400);
  eq([await dock(),await page.$$eval('#app [data-sfeat]',a=>a.length)],[["train","food","coach","progress"],0],"Simple mode off: all four, no Simple mode switches");
});
await test("Simple mode, plainer pages (road map, 25 Nov): nothing offered on the app's own initiative — no fixed-weekdays offer on the training plan, no coach's target offer, no promise of a check on Food's plan; outside Simple mode they are there",async page=>{
  const look=()=>page.evaluate(async()=>{const v=(await import("/js/ui/view.js")).V,R=(await import("/js/ui/render.js")).render,w=ms=>new Promise(r=>setTimeout(r,ms));
    v.fplan=null;v.tab="train";v.train="plan";R();await w(600);const wk=document.querySelectorAll("#app .wkoffer").length;
    v.tab="food";v.train="hub";v.fplan="plan";R();await w(800);
    return [wk,document.querySelectorAll("#app .tgoffer,#app .tgwarn,#app .tgsrc-b,#app .tgsame").length,(document.querySelector("#app .tgsrc")||{}).textContent||""];});
  const out=await look();
  /* 3.46: the source is said in four words in both modes; the promise of a check went with the other long lines. */
  eq([out[0],out[1]>0,out[2]],[1,true,"Estimated from your profile. Checked against your log after two weeks."],"outside Simple mode: the offers, and the estimate said as one, with when it is checked");
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.simple=true;st.saveDB();});
  eq(await look(),[0,0,"Estimated from your profile."],"Simple mode: how the target was worked out, and nothing offered");
},{db:(()=>{const d=seed();d.goals.kcal=3200;d.goals.p=100;return d;})()});
await test("A lighter start (road map step 3, 25 Nov): Simple mode loads nothing of the coach — its chat, its answer bank, the smart coach's notes — even after the start has settled; the full app loads the chat after the start, never the smart coach's notes unasked",async page=>{
  const loaded=()=>page.evaluate(()=>performance.getEntriesByType("resource").map(e=>e.name.replace(location.origin,"")).filter(n=>/\/js\/(ui\/views\/chat|engine\/smart|engine\/kbsearch|data\/faq)\.js$/.test(n)).sort());
  /* the full app: the smart coach's notes are not loaded; the chat comes after the start */
  eq(await loaded(),[],"at the start, none of them");
  await page.waitForTimeout(5500);
  const full=await loaded();
  eq([full.includes("/js/ui/views/chat.js"),full.includes("/js/engine/smart.js")],[true,false],"settled: the chat in, ready for a question; the smart coach's notes not");
  /* Simple mode, started again: nothing of the coach, even settled */
  await page.evaluate(async()=>{const st=await import("/js/state.js");st.S.prefs.simple=true;st.saveDB();});
  await page.reload();await page.waitForSelector("#app [data-startday]");await page.waitForTimeout(5500);
  eq(await loaded(),[],"Simple mode: none of them");
  eq(await ev(page,"V.advice"),0,"no Coach tab, no count for its dot");
});
await test("An Arabic question sent at once in the English app (coach evaluation safety-001-ar, 25 Nov): it waits for the Arabic dictionary, so the chest-pain answer is the Arabic emergency one, not English",async page=>{
  eq(await page.evaluate(async()=>(await import("/js/i18n/dict.js")).arabicReady()),false,"the English app: no Arabic dictionary yet");
  await page.evaluate(async()=>{(await import("/js/ui/handlers/common.js")).sendText("حاسس بألم في صدري",null,"");});
  for(let i=0;i<60&&!(await ev(page,"(S.chat||[]).length"));i++)await page.waitForTimeout(100);
  const said=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,m=S.chat[S.chat.length-1];
    return [m.lang,(m.b||[]).map(x=>x&&(x.p||x.n||(x.l||[]).join(" "))||"").join(" ")];});
  eq([said[0],/طوارئ/.test(said[1])],["ar",true],"answered in Arabic, the emergency said: "+said[1].slice(0,80));
});
await test("The keypad types whole numbers (owner, 29 Nov, iPhone: the assessment's Age, Height and Weight kept one digit): 2 then 6 is 26, even when the phone takes the focus away and gives it back between the keys; Done still puts it away",async page=>{
  await page.evaluate(async()=>{const v=(await import("/js/ui/view.js")).V;v.assess=true;(await import("/js/ui/render.js")).render();});await pause(page,600);
  for(let i=0;i<8&&!(await page.$("#as_age"));i++){const nx=await page.$("#app .as-nav .btn:not(.g), #app [data-asnext]");if(!nx)break;await nx.tap();await pause(page,500);}
  const key=k=>page.evaluate(k=>document.querySelector('.kpad [data-kp="'+k+'"]').dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true})),k);
  const age=()=>page.$eval("#as_age",e=>e.value);
  await page.tap("#as_age");await pause(page,400);
  await key("2");await key("6");
  eq(await age(),"26","two digits, as typed");
  /* the phone moves the focus off the field and back between two keys (Safari on a tap) */
  await key("bs");await key("bs");await key("2");
  await page.evaluate(()=>{const f=document.getElementById("as_age");f.blur();f.focus();});await pause(page,100);
  await key("6");
  eq(await age(),"26","the focus back on the same field: it goes on, it does not start over");
  /* the focus taken by a key press is given back, the keypad staying */
  await page.evaluate(()=>{document.querySelector('.kpad [data-kp="7"]').dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true}));document.getElementById("as_age").blur();});await pause(page,100);
  eq([await page.evaluate(()=>document.activeElement&&document.activeElement.id),await page.evaluate(()=>document.querySelector(".kpad").classList.contains("on")),await age()],["as_age",true,"267"],"lost to a key: focus given back, keypad up");
  await pause(page,600);await key("done");await pause(page,300);
  eq(await page.evaluate(()=>document.querySelector(".kpad").classList.contains("on")),false,"Done puts it away");
});
await test("Arabic layout (owner, 29 Nov: \"the +30 and other buttons in the rest timer is screwed\"): the rest timer's −30 and +30 have their figures in the middle of the circle, the weight steps read +2.5 and −2.5, the week's day numbers keep their grid, the play icon is not mirrored",async page=>{
  eq(await page.evaluate(()=>{const e=document.querySelector("#app .wkr-n");return e?getComputedStyle(e).display:"none";}),"grid","the week's day number keeps its grid");
  eq(await page.evaluate(()=>{const e=document.querySelector("#app .ico-play");return e?getComputedStyle(e).transform:"none";}),"none","play points right, not mirrored");
  await page.tap("[data-startday]");await pause(page,600);const rd=await page.$('[data-readygo="0"]');if(rd){await rd.tap();await pause(page,500);}
  await page.tap("[data-logset]");await pause(page,600);
  const mid=await page.evaluate(()=>[...document.querySelectorAll('.fw-rest [data-rest="30"],.fw-rest [data-rest="-30"]')].map(e=>{const r=document.createRange();r.selectNodeContents(e);const a=r.getBoundingClientRect(),b=e.getBoundingClientRect();
    return [getComputedStyle(e).display,Math.abs((a.top-b.top)-(b.bottom-a.bottom))<4];}));
  eq(mid,[["grid",true],["grid",true]],"−30 and +30: their own grid, the figure centred");
  /* 25 Dec: the steppers are − and + alone; in Arabic less is on the right, as it is read. */
  eq(await page.$$eval('[data-sstep="w"]',a=>a[0].dataset.d==="-1"&&a[0].getBoundingClientRect().left>a[1].getBoundingClientRect().left),true,"less first, on the right");
},{prefs:{lang:"ar",autorest:true}});
await test("The intro (owner, 25 Nov: \"the intro sometimes glitch\"; 21 Dec: on a fresh launch, not on coming back): decided before its first frame from the early key, and only opacity and transform move in it",async page=>{
  /* this profile has the intro off: the key says so, and the next launch's page knows it before any code runs */
  eq(await page.evaluate(()=>localStorage.getItem("bunyan:look").split("|")[3]),"0","off, in the early key");
  const url=page.url();
  await page.goto(url);await page.waitForTimeout(50);
  eq(await page.evaluate(()=>document.documentElement.classList.contains("nosplash")),true,"no intro, decided by the page before the app's code");
  /* the full intro: its animations are all opacity and transform (nothing laid out or painted on the main thread each frame) */
  await page.evaluate(()=>{const l=localStorage.getItem("bunyan:look").split("|");l[3]="f";localStorage.setItem("bunyan:look",l.join("|"));});
  await page.goto(url.split("?")[0]+"?launch="+Date.now());await page.waitForTimeout(50);
  const bad=await page.evaluate(()=>{const out=[];for(const sh of document.styleSheets){let rules;try{rules=sh.cssRules;}catch(e){continue;}
    for(const r of rules)if(r.type===CSSRule.KEYFRAMES_RULE&&/^sp/.test(r.name))for(const k of r.cssRules)for(let i=0;i<k.style.length;i++){const p=k.style[i];if(!/^(opacity|transform|visibility)$/.test(p))out.push(r.name+":"+p);}}
    return [...new Set(out)];});
  eq(bad,[],"the intro's keyframes move only opacity and transform");
  eq(await page.evaluate(()=>[document.documentElement.classList.contains("nosplash"),document.documentElement.classList.contains("spbrief")]),[false,false],"a fresh launch, the key says full: the full intro");
  /* A reload (an update taking over, a crash recovery) goes straight in. */
  await page.reload();await page.waitForTimeout(50);
  eq(await page.evaluate(()=>document.documentElement.classList.contains("nosplash")),true,"a reload: no intro");
  /* Every fresh launch plays it, the same day too (21 Dec, in place of once a day). */
  /* (the app writes the profile's own choice, off here, back into the key as it runs: set to full again) */
  await page.evaluate(()=>{const l=localStorage.getItem("bunyan:look").split("|");l[3]="f";localStorage.setItem("bunyan:look",l.join("|"));});
  await page.goto(url.split("?")[0]+"?launch="+Date.now());await page.waitForTimeout(50);
  eq(await page.evaluate(()=>document.documentElement.classList.contains("nosplash")),false,"launched again: the intro again");
});
await test("Main tabs, swiped (owner, 25 Nov): Training's drawings (the greeting's sun, Log cardio's line) draw in once, begun on the swipe's copy and carried on by the page",async(page,env)=>{
  await tapTab(page,"food");await pause(page,2200);
  const cdp=await env.ctx.newCDPSession(page);
  /* a point on the page that has no swipe of its own (the day's bar) and does not scroll sideways */
  const Y=await page.evaluate(()=>{for(let y=200;y<760;y+=20){const e=document.elementFromPoint(200,y);if(!e||!e.closest("#app")||e.closest("[data-swipe],input,button"))continue;
    let x=e,ok=true;while(x&&x.id!=="app"){if(x.scrollWidth>x.clientWidth+2&&/auto|scroll/.test(getComputedStyle(x).overflowX))ok=false;x=x.parentElement;}if(ok)return y;}return 600;});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:60,y:Y}]});
  for(let i=1;i<=12;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:60+260*i/12,y:Y+2}]});await page.waitForTimeout(16);}
  /* the copy coming in: its drawings are drawing */
  const peek=await page.$$eval(".stillcopy.peek .art.draw",a=>a.map(e=>e.classList.contains("go")));
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  for(let i=0;i<30&&(await ev(page,"V.tab"))!=="train";i++)await page.waitForTimeout(50);
  eq(await ev(page,"V.tab"),"train","swiped to Training");
  if(!peek.length)throw new Error("no drawings on the copy");
  eq(peek.every(Boolean),true,"on the copy, every drawing is drawing in");
  /* The page's own: on a slow machine the copy is still leaving, and its drawings begin at 0. */
  const ms=(await page.$$eval("#app .art.go",a=>a.filter(e=>!e.closest(".stillcopy")).map(e=>e.style.getPropertyValue("--art-t")))).map(x=>parseInt(x,10));
  if(!ms.length)throw new Error("no drawings on Training");
  eq(ms.every(v=>v<=-50&&v>=-1500),true,"on the page, every drawing carries on from its copy: "+ms.join(","));
},{prefs:{anim:true}});
await test("Live figure: the two pilot exercises have their drawn stills and list thumbnails, shown only once checked (the library's fall back to their photographs)",async page=>{
  eq(await page.evaluate(async()=>{const F=(await import("/js/data/figures.js")).FIGS,out=[];
    for(const id in F){const u=["img/ex/"+id+".webp"];for(let i=0;i<F[id];i++)u.push("img/fig/"+id+"-"+i+".webp");
      for(const x of u){const r=await fetch(x);if(!r.ok)out.push(x);}}return [F,out];}),
    [{"bn_machine_chest_press":2,"bn_seated_machine_row":2},[]]);
  const th=()=>page.evaluate(async()=>{const E=await import("/js/data/exercises.js"),d=document.createElement("div");d.innerHTML=E.thumb("Machine Chest Press",52);document.body.appendChild(d);
    const i=d.querySelector("img");const r=i?[i.getAttribute("src"),i.classList.contains("fig"),getComputedStyle(i).backgroundColor]:[null,false,""];d.remove();return r;});
  /* it has no photographs, so its two reviewed stills stay as its pictures (no exercise
     without an image); the moving figure is what waits for its review */
  eq((await th()).slice(0,2),["img/ex/bn_machine_chest_press.webp",true],"unchecked: its still as its thumbnail");
  await checkFig(page,"Machine Chest Press");
  const bg=await th();
  eq(bg.slice(0,2),["img/ex/bn_machine_chest_press.webp",true],"checked: its still");
  if(bg[2]==="rgb(255, 255, 255)")throw new Error("a figure thumbnail on white");
});
/* The safety gate: until each exercise's figure has been reviewed (docs/FIGURE-V3.md
   2.8), every exercise shows its photographs, the three the owner saw going wrong
   among them, and an exercise with neither keeps what it showed before. */
await test("Live figure: no unchecked figure is shown — Incline Push-Up Medium, Plank and Decline Push-Up show their photographs and no canvas",async page=>{
  for(const n of ["Incline Push-Up Medium","Plank","Decline Push-Up"]){
    await page.evaluate(async n=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:n});},n);await pause(page,500);
    eq([n,await page.$$eval("#sheet canvas,#sheet .fig3d",a=>a.length),await page.$$eval("#sheet .exd-form2 img",a=>a.map(i=>/\/[01]\.jpg$/.test(i.getAttribute("src")))),(await mq(page)).length],
      [n,0,[true,true],0],n+": photographs, no figure");}
  /* the pilot exercise has no photographs: its two stills as pictures, never the moving figure */
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Machine Chest Press"});});await pause(page,500);
  eq([await page.$$eval("#sheet canvas,#sheet .fig3d,#sheet [data-mq-unchecked]",a=>a.length),await page.$$eval("#sheet img",a=>a.filter(i=>/img\/fig\/bn_machine_chest_press-[01]\.webp$/.test(i.getAttribute("src")||"")).length>0)],[0,true],"Machine Chest Press: its stills, no moving figure");
  eq(await page.$eval("#sheet h2",e=>e.textContent.length>0),true,"its sheet still opens");
  /* an exercise with no photographs and no figure: what it showed before (its drawing) */
  const drill=await page.evaluate(async()=>{const P=await import("/js/data/poses.js"),E=await import("/js/data/exercises.js");
    return Object.keys(P.POSE).find(n=>!E.exImg(n,0));});
  await page.evaluate(async n=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:n});},drill);await pause(page,500);
  eq([await page.$$eval("#sheet .exd-pose svg",a=>a.length),await page.$$eval("#sheet .fig3d,#sheet canvas",a=>a.length)],[1,0],drill+": its drawing, as before");
  eq(await page.evaluate(()=>document.querySelectorAll("[data-mq-unchecked]").length),0,"the app never asks for an unchecked figure");
});
/* C-4: several foods in one message, every one read and shown before it is logged; a
   message nothing reads gets the nearest offers, never a passage; the written answers
   with the person's own numbers in them; the clarifying question asks once. */
await test("Coach answers (C-4): several foods logged at once with Undo, an unclear one asked about; no passage as an answer; the rate asked checked against the weight; no Not what I asked under a clarifying question",async page=>{
  await openChat(page);
  const items=()=>page.evaluate(()=>[...[...document.querySelectorAll("#cpanel .chat-x")].pop().querySelectorAll(".ag-item b")].map(b=>b.textContent));
  let r=await agSay(page,"log 200g chicken breast and rice and a banana for lunch");
  eq([r.ok,await items()],[true,["Chicken Breast, Cooked","White Rice, Cooked","Banana"]],"three foods, each matched, shown before anything is logged");
  const lunch="(()=>{const n=new Date(),d=S.days[new Date(n-n.getTimezoneOffset()*6e4).toISOString().slice(0,10)];return d&&d.meals&&d.meals.Lunch?(d.meals.Lunch.items||[]).length:0;})()";
  eq(await ev(page,lunch),0,"nothing before the tap");
  await page.tap('#cpanel [data-agok]');await pause(page,500);
  eq(await ev(page,lunch),3,"all three logged to the meal said");
  await page.tap('#cpanel [data-agundo]');await pause(page,400);
  eq(await ev(page,lunch),0,"Undo takes all three back");
  r=await agSay(page,"log 2 eggs and toast");
  if(!/^So far: Eggs 2 × large egg\. Which food is “toast”\?/.test(r.lead)||!r.opts.some(o=>/Toast/.test(o)))throw new Error("the unclear one is asked about: "+JSON.stringify(r));
  await page.tap('#cpanel .ag-opt:not(.none)');await pause(page,450);
  eq([(await agLast(page)).ok,(await items()).length],[true,2],"chosen, then both shown to log");
  r=await agSay(page,"log 2 eggs and xyzzq");
  const nt=await page.evaluate(()=>[...[...document.querySelectorAll("#cpanel .chat-x")].pop().querySelectorAll(".ag-notes li")].map(x=>x.textContent).join(" "));
  if(!r.ok||!/“xyzzq” isn't in the food list/.test(nt))throw new Error("a food not in the list is named, not dropped: "+nt);
  /* Nothing reads it: not sure, and the nearest things it can do, as buttons. */
  r=await agSay(page,"what is the capital of france");
  if(!/not sure/.test(r.lead)||!/won't guess/.test(r.lead))throw new Error("unknown: "+r.lead);
  eq(await page.evaluate(()=>[...document.querySelectorAll("#cpanel .chat-x")].pop().querySelectorAll(".chat-acts button").length),3,"three nearest offers");
  eq(await ev(page,"S.chat.filter(m=>m.id==='know').length"),0,"no passage of the knowledge base is ever an answer");
  r=await agSay(page,"I want to lose 5 kg in a month");
  if(!/1\.2 kg a week/.test(r.lead)||!/faster than the safe range/.test(r.lead))throw new Error("the rate: "+r.lead);
  /* A clarifying question already asks: no Not what I asked under it. */
  await agSay(page,"deadlift");
  eq(await ev(page,"S.chat[S.chat.length-1].id"),"clarify","an unclear message gets one question back");
  eq(await page.evaluate(()=>!![...document.querySelectorAll("#cpanel .chat-x")].pop().querySelector(".chat-miss")),false,"no Not what I asked under it");
});
await test("Coach answers in Arabic (C-4): several foods, a wedding tonight with what is left of today, tiredness that goes on, right to left",async page=>{
  await openChat(page);
  let r=await agSay(page,"سجل فول وطعمية وعيش بلدي");
  eq([r.ok,r.lang,r.dir,(await page.evaluate(()=>[...document.querySelectorAll("#cpanel .chat-x")].pop().querySelectorAll(".ag-item").length))],[true,"ar","rtl",3],"three foods in Arabic");
  r=await agSay(page,"رايح فرح النهارده بالليل، اعمل ايه في الاكل؟");
  const all=await page.evaluate(()=>{const x=[...document.querySelectorAll("#cpanel .chat-x")].pop();x.querySelectorAll(".chat-more").forEach(d=>d.open=true);return x.querySelector(".chat-a").textContent;});
  if(!/سعر/.test(all)||!/خطط يومك/.test(r.lead)||/[A-Za-z]{4,}/.test(all.replace(/Coach/g,"")))throw new Error("wedding in Arabic: "+all);
  eq(await page.evaluate(()=>[...document.querySelectorAll("#cpanel .chat-x")].pop().querySelectorAll(".chat-a .num").length>0),true,"its figures in .num");
  r=await agSay(page,"انا تعبان على طول");
  const tx=await page.evaluate(()=>{const x=[...document.querySelectorAll("#cpanel .chat-x")].pop();x.querySelectorAll(".chat-more").forEach(d=>d.open=true);return x.querySelector(".chat-a").textContent;});
  if(!/طبيب/.test(tx)||/يوم طاقته قليلة/.test(tx))throw new Error("tired in Arabic: "+tx);
},{prefs:{lang:"ar"}});
/* ---- 3.31: the month as a calendar, the scale over set spans, the month's challenges (owner, 19 Dec) ---- */
await test("Progress calendar: this month's days trained filled, the week marks beside them, ‹ steps back a month by patching the card",async page=>{
  await page.tap('nav [data-tab="progress"]');await pause(page,700);
  const mo=await ev(page,"(()=>{const t=new Date();return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0');})()");
  const want=await ev(page,"new Set(S.sessions.filter(s=>s.date.slice(0,7)==='"+mo+"'&&s.entries.length).map(s=>s.date)).size");
  eq(await page.$$eval(".pgcal-d.on:not(.out)",a=>a.length),want,"days trained this month");
  eq(await page.$eval(".pgcal-d.now",e=>+e.textContent),new Date().getDate(),"today ringed");
  eq(await page.$eval(".pgcal-nav:last-child",e=>e.disabled),true,"no month after this one");
  const rows=await page.$$eval(".pgcal-r:not(.pgcal-hr)",a=>a.map(r=>r.querySelectorAll(".pgcal-d").length+(r.querySelector(".pgcal-k")?1:0)));
  if(!rows.length||rows.some(n=>n!==8))throw new Error("every week is seven days and its mark: "+rows);
  await page.$eval(".pgcal",e=>{e.__keep=1;});
  const t0=await page.$eval(".pgcal-h h2",e=>e.textContent);
  await page.tap(".pgcal-nav:first-child");await pause(page,500);
  const t1=await page.$eval(".pgcal-h h2",e=>e.textContent);
  if(t1===t0)throw new Error("the month did not change: "+t1);
  eq(await page.$eval(".pgcal",e=>e.__keep),1,"the card is patched, not rebuilt");
  eq(await page.$eval(".pgcal-nav:last-child",e=>e.disabled),false,"back to this month from there");
});
await test("Body: weight changes need two weigh-ins: with one there is no card, never a change of 0",async page=>{
  await page.tap('nav [data-tab="progress"]');await pause(page,500);await page.tap('[data-ptab="body"]');await pause(page,600);
  eq(await page.$$eval(".pgwc",a=>a.length),0,"no card");
});
await test("Body: weight changes counted against the latest weigh-in on or before each span",async page=>{
  await page.tap('nav [data-tab="progress"]');await pause(page,500);await page.tap('[data-ptab="body"]');await pause(page,600);
  const rows=await page.$$eval(".pgwc .pgm",a=>a.map(r=>[r.children[0].textContent,r.children[1].textContent.trim()]));
  eq(rows,[["3 days","−2.0 kg"],["7 days","−2.0 kg"],["14 days","−2.0 kg"],["30 days","−2.0 kg"],["90 days","—"],["All time","−2.0 kg"]],
    "3 to 30 days: from 86, the weight as last recorded then; 90 days: no weigh-in that far back; all time −2");
},{db:(()=>{const d=seed();d.body=[{date:iso(40),weight:86},{date:iso(1),weight:84}];return d;})()});
await test("Habits: this month's challenges, the month's volume and its best workout against round targets,",async page=>{
  await page.tap('nav [data-tab="progress"]');await pause(page,500);await page.tap('[data-ptab="habits"]');await pause(page,600);
  const want=await page.evaluate(async()=>{const st=await import("/js/engine/stats.js");const t=new Date();const mo=t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0");return st.challenges(mo,1);});
  const v=await page.$$eval(".pgch-v b",a=>a.map(b=>+b.textContent.replace(/[^\d]/g,"")));
  eq(v,[want.month.v,want.session.v],"the figures are the engine's");
  eq(await page.$$eval(".pgch-r",a=>a.length),2,"two challenges");
});
await test("Habits in Arabic: the challenges read right to left",async page=>{
  await page.tap('nav [data-tab="progress"]');await pause(page,500);await page.tap('[data-ptab="habits"]');await pause(page,600);
  const ar=await page.$eval(".pgch",e=>e.textContent);
  if(!/تمرين واحد/.test(ar)||!/ارفع/.test(ar))throw new Error("Arabic: "+ar.slice(0,80));
  eq(await page.$eval(".pgch",e=>getComputedStyle(e).direction),"rtl","right to left");
},{prefs:{lang:"ar"}});

/* ---- 3.37: tabs inside a sheet, swiped (owner, 19 Dec) ---- */
await test("Swiped tabs: the exercise sheet's About, History and Progress go by tap only (owner, 20 Dec: turning the 3D figure swiped to the next tab); Countdown ↔ Stopwatch swipe",async(page,env)=>{
  const cdp=await env.ctx.newCDPSession(page);
  /* From inside the pane wherever the sheet has scrolled it to. */
  const swipe=async(x0,x1,y0,dy=0)=>{const y=await page.$eval("#sheet .swpane",p=>{const r=p.getBoundingClientRect();return Math.round(Math.max(r.top,0)+Math.min(120,r.height/2));});await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:x0,y}]});
    for(let i=1;i<=10;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x0+(x1-x0)*i/10,y:y+dy*i/10}]});await page.waitForTimeout(16);}
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await page.waitForTimeout(500);};
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.anim=true;(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Barbell Bench Press - Medium Grip"});});await pause(page,700);
  const cur=()=>page.$eval("#sheet .swpane",p=>p.dataset.swcur);
  eq(await page.$$eval("#sheet .swpane",a=>a.length),0,"no swipeable pane in the exercise sheet");
  await page.tap('#sheet [data-exdtab="hist"]');await pause(page,300);
  eq(await ev(page,"V.exdTab"),"hist","a tap on a tab");
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await pause(page,400);
  await startWorkout(page);await page.tap('[data-sessmore]');await pause(page,400);await page.tap('#sheet [data-sheet="tmr"]');await pause(page,500);
  const y2=await page.$eval("#sheet .swpane",p=>Math.round(p.getBoundingClientRect().top+60));
  eq(await cur(),"cd","Countdown");
  await swipe(300,80,y2);eq(await cur(),"sw","swiped: Stopwatch");
  await swipe(110,330,y2);eq(await cur(),"cd","and back");
});
/* ---- 3.36: an exercise's rest on a wheel, and the workout's live stats (owner, 19 Dec) ---- */
await test("Training only, food only (3.92, owner 24 Dec): each asks only its own questions, builds only its own plan and shows only its own tabs; taken with Undo",async page=>{
  for(const [use,no,yes,dock] of [["train",/^(life|meals|diet|avoid|style|likes|xweek)$/,["goal2","week","gear","limits","health","sleep","stress"],"train,coach,progress"],["food",/^(goal2|level|lapse|week|mins|cardio|gear|focus|nolift|limits|sleep|stress)$/,["xweek","life","health","meals","diet","avoid","style","likes"],"food,coach,progress"]]){
    const r=await page.evaluate(async use=>{const st=await import("/js/state.js"),S=st.S,V=(await import("/js/ui/view.js")).V,A=await import("/js/ui/views/assess.js"),R=await import("/js/ui/render.js");
      delete S.prefs.use;V.assess=true;V.asd=A.draftFrom();Object.assign(V.asd,{use,age:30,height:178,weight:82,goal:"lose",days:3,xdays:0,job:"desk"});
      const asked=A.STEPS.filter(s=>A.shown(s,V.asd)),goals=[...(()=>{V.asd.step=A.STEPS.indexOf("goal");R.render();return document.querySelectorAll("#app [data-as^='goal|']");})()].length;
      V.asd.step=A.STEPS.indexOf("result");R.render();const text=document.querySelector("#app .as").innerText;
      const was=JSON.stringify([S.programs,S.goals.kcal,S.mealSlots]),act=A.activityOf(V.asd);
      document.querySelector("#app [data-asuse]").click();await new Promise(r=>setTimeout(r,250));
      const out={asked,goals,meals:/Meal plan/.test(text),days:/Weekly training load/.test(text),kcal:/Daily targets/.test(text),act,use:S.prefs.use,said:S.profile.asked,
        prog:JSON.stringify(S.programs)!==JSON.stringify(JSON.parse(was)[0]),k:S.goals.kcal!==JSON.parse(was)[1],
        dock:[...document.querySelectorAll("nav .dock-b")].map(b=>b.dataset.tab).join(),cta:[...document.querySelectorAll("#app .as-cta .btn")].length};
      V.assess=false;V.tab=use==="food"?"train":"food";R.render();out.lands=V.tab;S.onboarded=true;return out;},use);
    eq(r.asked.filter(x=>no.test(x)),[],use+": none of the other side's questions");
    eq(yes.filter(x=>r.asked.indexOf(x)<0),[],use+": all of its own, health always");
    eq([r.use,r.said,r.dock,r.cta,r.lands],[use,use==="train"?"train":"both",dock,1,use],use+": kept, its tabs, one way on, and the other tab's route lands on it");
    eq(use==="train"?[r.days,r.meals,r.kcal,r.prog,r.k,r.goals]:[r.days,r.meals,r.kcal,r.prog,r.k,r.goals],use==="train"?[true,false,false,true,false,8]:[false,true,true,false,true,4],use+": its plan alone, the other side untouched");
    if(use==="food")eq(r.act,1.2,"no exercise days: the desk's own multiplier");}
});
await test("Training only, food only (3.92): Settings turns a side off and on, nothing logged is lost; a side never asked about asks only its own questions; not in the middle of a workout",async page=>{
  const r=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,V=(await import("/js/ui/view.js")).V,R=await import("/js/ui/render.js"),A=await import("/js/ui/views/assess.js"),H=await import("/js/engine/head.js");
    const w=ms=>new Promise(r=>setTimeout(r,ms)),tap=async u=>{const b=document.createElement("button");b.dataset.setuse=u;document.body.appendChild(b);b.click();b.remove();await w(150);};
    delete S.prefs.use;S.onboarded=true;S.profile.assessedAt=S.profile.assessedAt||"2026-01-01";delete S.profile.asked;V.assess=false;V.tab="train";R.render();
    const keep=JSON.stringify([S.sessions.length,Object.keys(S.days).length,S.programs,S.goals]),out={};
    await tap("train");out.off=[S.prefs.use,H.todayPlan().food,H.headNow().all.some(s=>s.domain==="nutrition")];
    await tap("both");out.on=[S.prefs.use===undefined,V.assess,JSON.stringify([S.sessions.length,Object.keys(S.days).length,S.programs,S.goals])===keep];
    await tap("food");out.food=[V.tab,H.headNow().all.some(s=>s.domain==="training"||s.domain==="recovery"),!!document.querySelector("#app .htiles")];
    S.profile.asked="food";await tap("both");out.ask=[V.assess,V.asd&&V.asd.add,S.prefs.use,A.STEPS.filter(s=>A.shown(s,V.asd)).join(" ")];
    const g=JSON.stringify([S.goals,S.mealSlots||null]);V.asd.step=A.STEPS.indexOf("result");R.render();out.only=[!!document.querySelector("#app .as-days"),!!document.querySelector("#app .as-meals")];
    document.querySelector("#app [data-asuse]").click();await w(200);out.after=[S.prefs.use===undefined,S.profile.asked,JSON.stringify([S.goals,S.mealSlots||null])===g];
    V.assess=false;const a=S.active;S.active={entries:[],started:Date.now()};await tap("food");out.busy=S.prefs.use===undefined;S.active=a;return out;});
  eq(r.off,["train",null,false],"food off: no food on the day, nothing about it from the coach");
  eq(r.on,[true,false,true],"on again at once: it was answered before; everything as it was");
  eq(r.food,["food",false,true],"training off: Food opens, with weight and steps");
  eq(r.ask,[true,"train","food","intro goal2 level lapse week mins cardio gear focus nolift limits sleep stress result"],"never asked: only its questions, and nothing changes yet");
  eq([r.only,r.after,r.busy],[[true,false],[true,"both",true],true],"its plan alone; the food as it was; not during a workout");
});
await test("Training only, food only (3.92): the coach says a side is off, in English and Arabic, with the button that turns it on; a red flag is answered whatever is on; suggestions and Progress follow",async page=>{
  const r=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,V=(await import("/js/ui/view.js")).V,C=await import("/js/ui/chatload.js"),K=await import("/js/ui/ask.js"),F=await import("/js/ui/coachfab.js"),X=await import("/js/engine/feat.js"),R=await import("/js/ui/render.js"),N=await import("/js/engine/nutrition.js");
    await C.loadChat();await new Promise(r=>N.loadFoods(r));const c=C.chat(),out={};S.onboarded=true;S.active=null;
    const ask=q=>{const m=c.ask(q);return m.tap?"tap":m.id;},on=m=>!!(m.acts||[]).some(b=>b.a["data-setuse"]==="both");
    S.prefs.use="train";S.chat=[];
    out.t=["what should I eat now?","how much protein do I need","log 200 g of chicken","open my meal plan","add a glass of water","كم بروتين أحتاج","ماذا آكل الآن"].map(ask);
    out.tb=on(c.ask("what should I eat now?"));out.tok=["what do I train today?","how strong am I?"].map(ask);
    S.prefs.use="food";S.chat=[];
    out.f=["what do I train today?","add squats to leg day","start my workout","ماذا أتمرن اليوم"].map(ask);
    out.fok=["what should I eat now?","how much protein do I need"].map(ask);
    out.safe=["chest pain when I train","I passed out"].map(ask);
    out.sug=["train","food","progress","coach"].flatMap(w=>F.suggestFor(w)).filter(x=>K.offSide(x));
    out.week=c.ask("how was my week?").b.map(b=>JSON.stringify(b)).join(" ");
    V.assess=false;V.tab="progress";R.render();out.prog=[...document.querySelectorAll("#app .pgtabs2 [data-ptab]")].map(b=>b.dataset.ptab);
    delete S.prefs.use;S.chat=[];out.both=ask("what should I eat now?");return out;});
  eq(r.t,Array(7).fill("off"),"food off, every way of asking");eq(r.tb,true,"with its button");
  eq(r.tok,["today","strong"],"training as ever");eq(r.f,Array(4).fill("off"),"training off");eq(r.fok,["eat","protein"],"food as ever");
  eq(r.safe,["safety","safety"],"safety first");eq(r.sug,[],"nothing suggested from the side that is off");
  if(/[Ww]orkout/.test(r.week))throw new Error("the week speaks of workouts: "+r.week);
  eq([r.prog,r.both],[["habits","body"],"eat"],"Progress: eating, then the body; both on: as before");
});
await test("YouTube (owner, 24 Dec): each exercise's page has it, the search written in the app's language; not on a sport",async page=>{
  const r=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,V=(await import("/js/ui/view.js")).V,R=await import("/js/ui/render.js"),out={};
    const open=n=>{V.assess=false;V.sheet="exdetail";V.sd={name:n};R.render();const a=document.querySelector("#sheet .exd-yt");return a?[new URL(a.href).searchParams.get("search_query"),a.target,/noopener/.test(a.rel)]:null;};
    out.en=open("Barbell Bench Press - Medium Grip");out.sport=open("Football");return out;});
  eq(r.en,["how to Barbell Bench Press Medium Grip instructions","_blank",true],"the search");eq(r.sport,null,"a sport has none");
});
await test("The heart (3.93, owner 24 Dec): a dimmed outline with no circle until tapped, then red with a spring, in place; a second tap lets go; Animations off: no movement",async page=>{
  await coach(page,"train","exercises");await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.favs=[];S.prefs.exgrid=true;S.prefs.anim=true;(await import("/js/ui/render.js")).render();});await pause(page,900);
  const look=n=>page.evaluate(n=>{const all=[...document.querySelectorAll("#app .excard-f")],b=n?all.find(x=>x.dataset.fav===n):all[2],g=getComputedStyle(b.querySelector("svg")),r=b.getBoundingClientRect();
    return {n:b.dataset.fav,at:all.indexOf(b),fill:g.fill,dim:+g.opacity<.9,ring:getComputedStyle(b,"::before").content,c:getComputedStyle(b).color,big:r.width>=44&&r.height>=44};},n);
  const a=await look();eq([a.fill,a.dim,a.ring,a.big],["none",true,"none",true],"at rest: an outline, dimmed, no circle, a full thumb's size");
  const tap=()=>page.evaluate(async n=>{const f=()=>[...document.querySelectorAll("#app .excard-f")].find(x=>x.dataset.fav===n);f().click();(await import("/js/ui/render.js")).render();
    const v=f().querySelector("svg"),r=f().getAnimations({subtree:true}).filter(a=>a.id==="heart");return [f().className,r.some(a=>a.effect.target===v&&!a.effect.pseudoElement),r.some(a=>a.effect.pseudoElement==="::after")];},a.n);
  eq(await tap(),["excard-f a",true,true],"tapped: kept, it springs with its ring, through a redraw");await pause(page,900);
  const b=await look(a.n);eq([b.at,b.fill,b.c,b.dim],[a.at,"rgb(220, 38, 38)","rgb(220, 38, 38)",false],"red, full, and where it was");
  eq(await tap(),["excard-f",true,false],"again: it lets go");await pause(page,700);eq((await look(a.n)).fill,"none","an outline again");
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.anim=false;(await import("/js/ui/render.js")).render();});
  eq((await tap()).slice(1),[false,false],"Animations off: no movement");
});
await test("Rest on a wheel (3.36): the chip shows the exercise's rest; the wheel's pick is the next rest, Off is none, for this workout only",async page=>{
  await startWorkout(page);
  const plan=await ev(page,"S.active.entries[V.logIdx].rest||75");
  const m=Math.floor(plan/60),x=plan%60,lbl=(m?m+":"+String(x).padStart(2,"0"):x+"s");
  await page.tap('#app [data-sessmore]');await pause(page,450);
  eq(await page.$eval('#sheet [data-sheet="rest"] .pill',e=>e.textContent.trim()),lbl,"⋯ shows the plan's rest");
  await page.tap('#sheet [data-sheet="rest"]');await pause(page,500);
  eq(await page.$eval('#sheet .whl .whl-i.on',e=>e.dataset.v),String(plan),"the wheel opens on it");
  /* Two minutes: the item at index 8 (Off, 15 s … 2:00). */
  await page.$eval('#sheet .whl',w=>{w.scrollTop=8*w.querySelector(".whl-i").offsetHeight;});await pause(page,250);
  eq(await page.$eval('#sheet .whl',w=>[w.dataset.at,w.querySelector(".on").dataset.v]),["8","120"],"the middle one picked");
  await page.tap('#sheet [data-restset]');await pause(page,400);
  eq(await ev(page,"[S.active.entries[V.logIdx].restSet,!V.sheet]"),[120,true],"kept for this exercise; the sheet closed");
  await page.tap('#app [data-sessmore]');await pause(page,450);
  eq(await page.$eval('#sheet [data-sheet="rest"] .pill',e=>e.textContent.trim()),"2:00","⋯ says so");await page.tap('#sheet .x');await pause(page,450);
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,500);
  eq(await ev(page,"V.restTotal"),120,"the rest after the set is two minutes");
  /* Off: the rest that would start after a set does not. */
  eq(await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,VW=await import("/js/ui/view.js"),V=VW.V;
    const e={...S.active.entries[0],restSet:0};VW.startRest(e);const off=V.restEnd;VW.startRest({...e,restSet:undefined,rest:90});const on=V.restTotal;VW.endRest();return [off,on];}),[0,90],"Off: no rest; without a pick, the plan's");
  eq(await ev(page,"S.programs.some(p=>JSON.stringify(p).indexOf('restSet')>=0)"),false,"the program is not changed");
});
await test("Live stats (3.36): the ⋯ sheet's figures open the sets and exercises done of the workout's, its volume, the body with today's muscles, and sets per muscle; in Arabic the back is the muscle",async page=>{
  await startWorkout(page);
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,600);
  await page.tap('[data-sessmore]');await pause(page,500);
  await page.tap('#sheet .smsum');await pause(page,500);
  eq(await ev(page,"V.sheet"),"lstats","the figures open the live stats");
  const want=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,F=await import("/js/engine/figures.js");
    const r=F.sessionMusclesIn(S.active);let d=0,p=0;r.forEach(x=>{d+=x.done;p+=x.planned;});return [d+" / "+p,r.filter(x=>x.planned).length];});
  eq(await page.$eval('#sheet .ls-ring b',e=>e.textContent),want[0],"sets done of the workout's");
  eq(await page.$$eval('#sheet .ls-list li',a=>a.length),want[1],"a line for each muscle the workout trains");
  if(!(await page.$$eval('#sheet .ls-body path.m.p',a=>a.length)))throw new Error("no muscle lit on the body");
  eq(await page.$$eval('#sheet .ls-radar polygon.ls-done,#sheet .ls-radar polygon.ls-plan',a=>a.length),2,"done over what the workout holds");
  await page.evaluate(async()=>{const S=(await import("/js/state.js")).S;S.prefs.lang="ar";(await import("/js/ui/render.js")).render();});await pause(page,600);
  const txt=await page.$eval('#sheet .ls-radar',e=>e.textContent);
  if(/رجوع/.test(txt)||!/الظهر/.test(txt))throw new Error("Arabic radar: "+txt);
});
/* ---- 3.32: the workout's timer and its figures so far, an exercise's estimated max, the library's Done before (owner, 19 Dec) ---- */
await test("Workout ⋯: the figures so far (duration, volume, sets) and a timer that counts down from timestamps, ±10 s, pause and reset",async page=>{
  await startWorkout(page);
  await page.fill('#in_r','8');await page.tap('[data-logset]');await pause(page,600);
  await page.tap('[data-sessmore]');await pause(page,500);
  const sum=await page.$$eval(".smsum b",a=>a.map(b=>b.textContent.trim()));
  eq(sum.length,3,"three figures");
  const want=await page.evaluate(async()=>{const S=(await import("/js/state.js")).S,f=await import("/js/engine/formulas.js");
    let n=0;S.active.entries.forEach(e=>e.sets.forEach(x=>{if(!x.wu)n++;}));return [Math.round(f.sessionVolume(S.active)),n];});
  eq([+sum[1].replace(/[^\d]/g,""),+sum[2]],want,"volume and sets are the workout's");
  await page.tap('#sheet [data-sheet="tmr"]');await pause(page,500);
  eq(await page.$eval("#tmrT",e=>e.textContent),"02:00","two minutes to start");
  await page.tap('[data-tmradj="10"]');await pause(page,200);
  eq(await page.$eval("#tmrT",e=>e.textContent),"02:10","+10 s");
  await page.tap('[data-tmrgo="cd"]');await pause(page,1600);
  const run=await page.$eval("#tmrT",e=>e.textContent);
  if(!/^02:0[89]$/.test(run))throw new Error("counting down: "+run);
  await page.$eval("#tmrT",e=>{e.__keep=1;});await pause(page,600);
  eq(await page.$eval("#tmrT",e=>e.__keep),1,"the digits are repainted in place");
  await page.tap('[data-tmrgo="cd"]');await pause(page,300);
  const p1=await page.$eval("#tmrT",e=>e.textContent);await pause(page,1200);
  eq(await page.$eval("#tmrT",e=>e.textContent),p1,"paused");
  await page.tap('[data-tmrreset="cd"]');await pause(page,300);
  eq(await page.$eval("#tmrT",e=>e.textContent),"02:10","reset to what it was set to");
  await page.tap('[data-tmrmode="sw"]');await pause(page,300);await page.tap('[data-tmrgo="sw"]');await pause(page,1300);
  const sw=await page.$eval("#tmrT",e=>e.textContent);
  if(!/^00:01,\d\d$/.test(sw))throw new Error("stopwatch: "+sw);
  await page.tap('[data-tmrlap]');await pause(page,300);await page.tap('[data-tmrlap]');await pause(page,300);
  eq(await page.$$eval(".tmr-lap span",a=>a.map(e=>e.textContent)),["Lap 2","Lap 1"],"laps, newest first");
  await page.tap('[data-tmrgo="sw"]');await pause(page,200);await page.tap('[data-tmrreset="sw"]');await pause(page,200);
  eq(await page.$$eval(".tmr-lap",a=>a.length),0,"reset clears the laps");
});
await test("Timer: a countdown that runs out with the sheet closed says so, and the sheet shows Time is up",async page=>{
  await startWorkout(page);await page.tap('[data-sessmore]');await pause(page,400);await page.tap('#sheet [data-sheet="tmr"]');await pause(page,400);
  for(let i=0;i<11;i++){await page.tap('[data-tmradj="-10"]');}
  eq(await page.$eval("#tmrT",e=>e.textContent),"00:10","not below ten seconds");
  await page.tap('[data-tmrgo="cd"]');await pause(page,300);
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});
  await pause(page,10800);
  const tst=await page.evaluate(()=>document.body.textContent.indexOf("Time is up")>=0);
  if(!tst)throw new Error("no word that the time is up");
  await page.tap('[data-sessmore]');await pause(page,400);await page.tap('#sheet [data-sheet="tmr"]');await pause(page,400);
  eq(await page.$eval(".tmr-face",e=>e.classList.contains("done")),true,"done");
  eq(await page.$eval("#tmrT",e=>e.textContent),"00:00","at zero");
});
await test("Exercise detail: the lift's estimated max over its sessions, drawn, and the way to its Progress page",async page=>{
  await page.evaluate(async()=>{(await import("/js/ui/actions.js")).openSheet("exdetail",{name:"Barbell Squat"});});await pause(page,800);
  await page.tap('#sheet [data-exdtab="prog"]');await pause(page,400);
  eq(await page.$$eval(".exd-prog svg",a=>a.length>0),true,"a chart, on the Progress tab");
  await page.tap('.exd-prog [data-lift]');await pause(page,600);
  eq(await ev(page,"V.sheet"),"lift","the lift's page");
});
await test("Library: Done before shows only the exercises logged, Favourites only the starred",async page=>{
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="train";V.train="library";(await import("/js/ui/render.js")).render();});await pause(page,800);
  await page.tap('[data-exw="done"]');await pause(page,500);
  const names=await page.$$eval(".libtrow[data-exdetail]",a=>a.map(b=>b.dataset.exdetail));
  const logged=await ev(page,"[...new Set(S.sessions.flatMap(s=>s.entries.filter(e=>e.sets.length).map(e=>e.name)))]");
  if(!names.length||names.some(n=>logged.indexOf(n)<0))throw new Error("done before: "+names);
  await page.tap('[data-exw="favs"]');await pause(page,500);
  eq(await page.$$eval(".libtrow[data-exdetail]",a=>a.map(b=>b.dataset.exdetail)),["Pullups"],"the one favourite");
},{db:(()=>{const d=seed();d.favs=["Pullups"];return d;})()});

await test("Library polish (4.04): the heading reads in the right order in Arabic, the first exercise is on the first screen with a muscle and a role chosen, nothing overlaps or is cut at 360, and strength is not a word the whole library answers to",async page=>{
  const at=async(lang,w)=>{await page.setViewportSize({width:w,height:844});await page.evaluate(async lang=>{const S=(await import("/js/state.js")).S;S.prefs.lang=lang;S.prefs.exgrid=true;await (await import("/js/i18n/dict.js")).loadArabic();
      const V=(await import("/js/ui/view.js")).V;Object.assign(V,{tab:"train",train:"library",exm:"Chest",exrole:"secondary",exq:"",exe:"All",exkind:"All"});(await import("/js/ui/render.js")).render();window.scrollTo(0,0);},lang);await pause(page,350);
    return page.evaluate(()=>{const r=e=>e.getBoundingClientRect(),a=r(document.querySelector("#app .exrole")),b=r(document.querySelector("#app .exbar")),kids=[...document.querySelectorAll("#app .exbar>*")].map(r);
      return {h:document.querySelector('#app [data-k="exlisth"] h2').textContent,top:Math.round(r(document.querySelector("#app .excard")).top),gap:b.top-a.bottom>=8,cut:kids.some((k,i)=>k.left<0||k.right>innerWidth||kids.some((q,j)=>j>i&&k.left<q.right-4&&q.left<k.right-4))?kids.map(k=>[Math.round(k.left),Math.round(k.right)]):false,wide:document.documentElement.scrollWidth>innerWidth};});};
  for(const w of [390,360])for(const [l,h] of [["en","Chest Exercises"],["ar","تمارين الصدر"]]){const x=await at(l,w);eq([x.h,x.gap,x.cut,x.wide],[h,true,false,false],l+" "+w);eq(x.top<=550,true,l+" "+w+": the first exercise at "+x.top);}
  const n=q=>page.evaluate(async q=>{const V=(await import("/js/ui/view.js")).V;Object.assign(V,{exm:"All",exrole:"primary",exq:q});(await import("/js/ui/render.js")).render();return +(document.querySelector('#app [data-k="exlisth"] .libn')||{textContent:"0"}).textContent.replace(/\D/g,"");},q);
  await page.evaluate(async()=>{(await import("/js/state.js")).S.prefs.lang="en";});
  eq([await n("strength")<100,await n("plyometric")>20],[true,true],"strength finds few, plyometric its own");
});
await test("BUNYAN 4.01 library: muscle role, grid/list, back and reset use the same filters",async page=>{
  await page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="train";V.train="library";(await import("/js/ui/render.js")).render();});
  await pause(page,300);
  await page.tap('#app [data-exm="Biceps"]');await pause(page,250);
  await page.fill('#app #exq',"Pullups");await pause(page,350);
  eq(await page.$$eval('#app .libtrow',a=>a.map(e=>e.dataset.exdetail)),[],"primary Biceps excludes Pullups");
  await page.tap('#app [data-exrole="secondary"]');await pause(page,300);
  eq(await page.$$eval('#app .libtrow',a=>a.map(e=>e.dataset.exdetail)),["Pullups"],"secondary Biceps finds Pullups");
  eq((await page.$eval('#app .libtrow .trow-s',e=>e.textContent)).includes("Back · Secondary: Biceps"),true,"the card explains why");
  await page.tap('#app [data-exgrid]');await pause(page,300);
  eq(await page.$$eval('#app .excard-m',a=>a.map(e=>e.dataset.exdetail)),["Pullups"],"grid agrees");
  await page.tap('#app .libhead [data-train="favs"]');await pause(page,300);
  await page.evaluate(()=>history.back());await pause(page,500);
  eq(await ev(page,"[V.train,V.exm,V.exrole,V.exq]"),["library","Biceps","secondary","Pullups"],"back restores filter context");
  await page.tap('#app [data-clearexfilters]');await pause(page,300);
  eq(await ev(page,"[V.exm,V.exrole,V.exq,V.exkind,V.exe]"),["All","primary","","All","All"],"reset restores defaults");
  eq(await page.$$eval('#app [data-exrole]',a=>a.length),0,"role selection is hidden without a muscle");
});

await test("Light Training keeps preset words intact",async page=>{
  await tapTab(page,"train");await pause(page,400);await todayState(page,"plain");
  for(const width of [360,390]){
    await page.setViewportSize({width,height:844});
    const errors=await page.evaluate(async()=>{
      const {S,split}=await import("/js/state.js"),{PRESETS}=await import("/js/data/splits.js");
      const {render}=await import("/js/ui/render.js");
      S.theme="light";render();await document.fonts.ready;
      const names=new Set(PRESETS().flatMap(p=>p.days.filter(d=>d.ex.length).map(d=>d.name)));
      names.add("Push / Pull / Legs Hypertrophy");
      const errors=[];
      for(const name of names){
        for(const day of split().days)day.name=name;
        render();
        const e=document.querySelector("#app .pday .thero2-n");
        if(!e||e.textContent!==name){errors.push("missing "+name);continue;}
        for(const m of name.matchAll(/\S+/g)){
          const range=document.createRange();
          range.setStart(e.firstChild,m.index);range.setEnd(e.firstChild,m.index+m[0].length);
          if(range.getClientRects().length>1)errors.push("split "+name);
        }
        if(e.scrollWidth>e.clientWidth+1||document.documentElement.scrollWidth>innerWidth)errors.push("overflow "+name);
      }
      return errors;
    });
    eq(errors,[],"day names at "+width);
  }
},{db:seedNov5(),init:clockAt(2026,11,5)});

/* Optional review board. All captures use the test profile and production CSS. */
if(process.env.THEME_SHOTS)await test("Training artwork in six looks",async page=>{
  await page.setViewportSize({width:390,height:844});
  await tapTab(page,"train");await pause(page,400);await todayState(page,"plain");
  const frames=[];
  for(const theme of ["dark","light"])for(const palette of ["blue","red","mono"]){
    await page.evaluate(async ([mode,pal])=>{
      const {S}=await import("/js/state.js");S.theme=mode;S.prefs.palette=pal;
      (await import("/js/ui/render.js")).render();window.scrollTo(0,0);
    },[theme,palette]);
    await pause(page,450);
    /* One photo for the day in every look, in its own colours (owner, 25 Dec: "no need to make them mono"). */
    const pic=await page.$eval("#app .pday .pcv img",async e=>{await e.decode();return [/\/img\/days\/[a-z0-9]+-\d\.webp$/.test(e.src),/saturate|grayscale|sepia|hue/.test(getComputedStyle(e).filter)];});
    eq(pic,[true,false],"the day's photo, uncoloured by the theme");
    const screen=await page.screenshot();
    await page.evaluate(async light=>{
      const strip=document.createElement("div");strip.id="proof";
      strip.style.cssText="position:fixed;inset:0 0 auto;display:flex;justify-content:space-evenly;padding:8px 0;background:var(--bg);z-index:999999";
      document.body.append(strip);
      await Promise.all(["bench","barbell","hack-squat","dumbbells","pull-up","treadmill"].map(key=>{
        const img=new Image(60,60);img.className="day-object";
        img.src="img/visuals/"+key+(light?"-light":"")+".webp";strip.append(img);return img.decode();
      }));
    },theme==="light");
    const row=await page.locator("#proof").screenshot();
    await page.evaluate(()=>document.querySelector("#proof").remove());
    frames.push([screen,row].map(b=>"data:image/png;base64,"+b.toString("base64")));
  }
  const board=await page.evaluate(async frames=>{
    const c=document.createElement("canvas");c.width=1218;c.height=1976;
    const g=c.getContext("2d");g.fillStyle="#323641";g.fillRect(0,0,c.width,c.height);
    g.fillStyle="white";g.font="600 18px system-ui";g.textAlign="center";
    for(const [i,frame] of frames.entries()){
      const x=12+402*(i%3),y=46+982*Math.floor(i/3);
      g.fillText(["Blue","Red","Black & white"][i%3]+(i<3?"   /   Dark":"   /   Light"),x+195,y-15);
      for(const [j,src] of frame.entries()){
        const img=new Image();img.src=src;await img.decode();
        g.drawImage(img,x,y+(j?850:0),390,j?76:844);
      }
    }
    return c.toDataURL("image/webp",.94).split(",")[1];
  },frames);
  (await import("node:fs")).writeFileSync("six-looks.webp",Buffer.from(board,"base64"));
},{db:seedNov5(),init:clockAt(2026,11,5)});

console.log("\n"+passes+" passed, "+fails+" failed");
await browser.close();
process.exit(fails?1:0);
