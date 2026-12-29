/* Bunyan — the account and the commitment board, end to end.
   The real Worker (server/worker.js) on a local port over SQLite (tests/fixtures/d1.mjs),
   the real app, and Chromium's virtual passkey authenticator: two people make accounts
   with passkeys, one makes a group and the other joins with its code, both see the
   board; Arabic, offline, signing out and in again, the public board, and deleting.
     BUNYAN_URL=http://localhost:8797/index.html PW_PATH=… node tests/cloud-e2e.mjs
   SHOTS=<dir> also saves screenshots of the board and the account sheet. */
import {createRequire} from "module";
import worker from "../server/worker.js";
import {d1, serve} from "./fixtures/d1.mjs";
const require=createRequire(process.env.PW_PATH||import.meta.url);
const {chromium}=require("playwright");
const URL_=process.env.BUNYAN_URL||"http://localhost:8765/index.html";
const APP=new URL(URL_).origin,API_PORT=8799,API="http://localhost:"+API_PORT,SHOTS=process.env.SHOTS||"";

let pass=0,fail=0;
function eq(a,b,msg){const x=JSON.stringify(a),y=JSON.stringify(b);if(x===y)pass++;else{fail++;console.log("FAIL "+msg+"\n  got      "+x+"\n  expected "+y);}}
const env={DB:d1(),RP_ID:"localhost",ORIGINS:APP};
const srv=await serve(worker,env,API_PORT);

const iso=d=>{const x=new Date(Date.now()-d*864e5);return new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
function seed(lang,every){
  const sessions=[];for(let d=1;d<60;d+=every)sessions.push({id:"s"+d,date:iso(d),dayName:"Seed",activeMs:45*6e4,
    entries:[{name:"Barbell Squat",muscle:"Quads",sets:[{w:100,r:5,rpe:8}]}]});
  return {v:2,onboarded:true,prefs:{rpe:"last",autorest:true,sound:false,awake:false,splash:false,unit:"kg",lang,anim:false,haptic:false,view:"set",warn:10,nowarm:true},
    profile:{age:30,height:180,weight:84,sex:"m",activity:1.4,goal:"gain",prog:"standard",level:"some",days:3},
    goals:{kcal:2500,p:150,c:300,f:70,water:3000,steps:9000},sessions,body:[{date:iso(3),weight:84}],days:{},
    myFoods:[],savedMeals:[],freq:{},favs:[],skip:[],userSplits:[],myEx:[]};}

const browser=await chromium.launch();
async function person(lang,every){
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:"block",deviceScaleFactor:SHOTS?2:1});
  await ctx.addInitScript(([db])=>{if(!localStorage.getItem("t:seeded")){
    localStorage.setItem("bunyan:profiles",JSON.stringify([{id:"me",name:"Me",owner:true}]));localStorage.setItem("bunyan:current",'"me"');
    localStorage.setItem("bunyan:db:me",JSON.stringify(db));localStorage.setItem("t:seeded","1");localStorage.setItem("bunyan:notour","1");}},[seed(lang,every)]);
  /* The server's address, as js/data/cloud.js holds it once deployed. */
  await ctx.route("**/js/data/cloud.js",r=>r.fulfill({contentType:"text/javascript",body:'var CLOUD={url:"'+API+'"};export {CLOUD};'}));
  const page=await ctx.newPage();const errs=[];page.on("pageerror",e=>errs.push(e.message));
  const cdp=await ctx.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  const {authenticatorId}=await cdp.send("WebAuthn.addVirtualAuthenticator",{options:{protocol:"ctap2",transport:"internal",
    hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
  await page.goto(URL_);await page.waitForTimeout(1200);
  return {ctx,page,cdp,authenticatorId,errs};}
const ev=(page,e)=>page.evaluate(async e=>{const V=(await import("/js/ui/view.js")).V;const C=await import("/js/engine/cloud.js");return eval(e);},e);
const open=(page,sheet)=>page.evaluate(async s=>{(await import("/js/ui/actions.js")).openSheet(s);},sheet);
const sheetText=page=>page.evaluate(()=>{const s=document.querySelector(".sheetbox");return s?s.innerText.replace(/\s+/g," "):"";});
const until=async(page,fn,ms=5000)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await page.evaluate(fn))return true;await page.waitForTimeout(100);}return false;};
async function ask(page,text){await page.fill("#askv",text);await page.click("[data-askok]");}

/* ---- Ali: an account, from Settings ------------------------------------------------ */
const A=await person("en",2);
await A.page.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;V.tab="profile";V.pset=true;(await import("/js/ui/render.js")).render();});
await A.page.waitForTimeout(300);
eq(await A.page.$eval('[data-sheet="account"] .srow-s',e=>e.textContent),"Sign in to compare commitment","Settings has the Account row once the server is set");
await A.page.click('[data-sheet="account"]');await A.page.waitForTimeout(300);
const acc=await sheetText(A.page);
eq([/no password/i.test(acc),/workouts, weights, food and photos stay on this phone/.test(acc)],[true,true],"before signing in, it says there is no password and what stays on the phone");
if(SHOTS)await A.page.screenshot({path:SHOTS+"/account-en.png"});
await A.page.fill("#cbname","");await A.page.click("[data-cbsignup]");await A.page.waitForTimeout(200);
eq(await A.page.$eval(".cberr",e=>e.textContent),"Enter a name first.","no name: said on the sheet");
await A.page.fill("#cbname","Ali");await A.page.click("[data-cbsignup]");
eq(await until(A.page,()=>!!document.querySelector(".cbtabs")),true,"a passkey made with the phone's authenticator: signed in, the board opens");
eq((await A.cdp.send("WebAuthn.getCredentials",{authenticatorId:A.authenticatorId})).credentials.map(c=>[c.isResidentCredential,c.rpId]),[[true,"localhost"]],"the passkey lives on the phone, for the app's address");
eq(await ev(A.page,"[C.signedIn(),C.me().name,localStorage.getItem('bunyan:cloud:me').indexOf('token')>0]"),[true,"Ali",true],"signed in, per profile");
const sent=env.DB.raw.prepare("SELECT c.done,c.need,c.streak,c.rate4 FROM commits c JOIN users u ON u.id=c.user_id WHERE u.name='Ali'").get();
const mine=await A.page.evaluate(async()=>{const c=(await import("/js/engine/stats.js")).commitNow();return {done:c.done,need:c.need,streak:c.streak,rate4:c.rate4};});
eq(sent,mine,"the server holds exactly the figures the app worked out, and nothing else of the log");

/* A group, and its code. */
await A.page.click("[data-cbnew]");await A.page.waitForTimeout(200);await ask(A.page,"Gym crew");
eq(await until(A.page,()=>!!document.querySelector(".cbcode")),true,"the new group's board, with its invite code");
const code=(await A.page.$eval(".cbcode",e=>e.textContent)).replace("-","");
eq(/^[A-HJ-NP-Z2-9]{8}$/.test(code),true,"an eight-character code");

/* ---- Sara, in Arabic: joins with the code ----------------------------------------- */
const B=await person("ar",3);
await open(B.page,"account");await B.page.waitForTimeout(400);
eq(await B.page.evaluate(()=>document.documentElement.dir),"rtl","Sara's app is in Arabic");
eq(/مفتاح المرور/.test(await sheetText(B.page)),true,"the account sheet in Arabic");
await B.page.fill("#cbname","سارة");await B.page.click("[data-cbsignup]");
await until(B.page,()=>!!document.querySelector(".cbtabs"));
await B.page.click("[data-cbjoin]");await B.page.waitForTimeout(200);await ask(B.page,code.slice(0,4).toLowerCase()+" "+code.slice(4));
eq(await until(B.page,()=>document.querySelectorAll(".cbrow:not(.cbhead)").length===2),true,"joined with the code typed loosely: both on the board");
const rows=await B.page.$$eval(".cbrow:not(.cbhead)",l=>l.map(r=>[r.querySelector(".cbn").textContent.replace(/\s*أنت$/,""),r.classList.contains("me")]));
eq(rows.map(r=>r[0]).sort(),["Ali","سارة"].sort(),"the group's board lists both");
eq(rows.filter(r=>r[1]).map(r=>r[0]),["سارة"],"her own row is marked");
const over=await B.page.evaluate(()=>[...document.querySelectorAll(".sheetbox [class^=cb], .sheetbox [class^=cb] *, .sheetbox .aschip")].filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflowX!=="auto"&&getComputedStyle(e).overflowX!=="scroll"&&!e.classList.contains("cbn")).map(e=>e.className).slice(0,5));
eq(over,[],"nothing overflows in Arabic");
if(SHOTS)await B.page.screenshot({path:SHOTS+"/board-ar.png"});

/* Ali's Awards page says the place. */
await A.page.evaluate(async()=>{const a=await import("/js/ui/actions.js");a.closeSheet();const V=(await import("/js/ui/view.js")).V;V.pset=false;V.tab="profile";V.ptab="awards";(await import("/js/ui/render.js")).render();});
await A.page.waitForTimeout(300);
await A.page.evaluate(async()=>{await (await import("/js/engine/cloud.js")).loadBoard((await import("/js/ui/cloudsheets.js")).boardKey());(await import("/js/ui/render.js")).render();});
await A.page.waitForTimeout(200);
eq(/You are \d of 2 on Gym crew\./.test(await A.page.$eval(".cbcard",e=>e.innerText.replace(/\s+/g," "))),true,"Awards: his place on the group's board");
if(SHOTS){await A.page.evaluate(()=>window.scrollTo(0,0));await A.page.screenshot({path:SHOTS+"/habits-en.png"});}

/* ---- the public board: by choice only --------------------------------------------- */
await A.page.click("[data-cboard]");await until(A.page,()=>!!document.querySelector(".cbtabs"));
await A.page.click('[data-cbk="public"]');await A.page.waitForTimeout(400);
eq(/You are not on the public board/.test(await sheetText(A.page)),true,"not on the public board until he chooses");
await A.page.click('.cbopt [data-cbpublic="1"]');
eq(await until(A.page,()=>document.querySelectorAll(".cbrow:not(.cbhead)").length===1),true,"on it once chosen; Sara, who did not choose, is not");
if(SHOTS)await A.page.screenshot({path:SHOTS+"/board-public-en.png"});

/* ---- offline: the last board still shows, and says so ----------------------------- */
await A.ctx.setOffline(true);
await A.page.click('.cbtabs .aschip');await A.page.waitForTimeout(600);
const off=await sheetText(A.page);
eq([/You are offline/.test(off),/Updated/.test(off),await A.page.$$eval(".cbrow:not(.cbhead)",l=>l.length)],[true,true,2],"offline: the group's last board, its time, and why it is not newer");
await A.ctx.setOffline(false);

/* ---- signing out and in again, with the passkey alone ----------------------------- */
await open(A.page,"account");await A.page.waitForTimeout(200);
await A.page.click("[data-cbout]");await A.page.waitForTimeout(400);
eq(await ev(A.page,"[C.signedIn(),localStorage.getItem('bunyan:cloud:me')]"),[false,null],"signed out: nothing of the account left on the phone");
await A.page.click("[data-cbsignin]");
eq(await until(A.page,async()=>!!(await import("/js/engine/cloud.js")).signedIn()),true,"signed in again with the passkey: no name, no password");
eq(await ev(A.page,"C.myGroups().map(g=>g.name)"),["Gym crew"],"his groups came back with him");

/* ---- deleting ---------------------------------------------------------------------- */
await open(B.page,"account");await B.page.waitForTimeout(200);
await B.page.click("[data-cbdelete]");await B.page.waitForTimeout(200);await B.page.click("[data-confirmok]");
await until(B.page,async()=>!(await import("/js/engine/cloud.js")).signedIn());
eq(env.DB.raw.prepare("SELECT COUNT(*) AS n FROM users WHERE name='سارة'").get().n,0,"her account is gone from the server");
eq(await B.page.evaluate(async()=>(await import("/js/state.js")).S.sessions.length>0),true,"her log on the phone is untouched");
await A.page.evaluate(async()=>{const a=await import("/js/ui/actions.js");a.closeSheet();});
await A.page.evaluate(async()=>{await (await import("/js/engine/cloud.js")).refresh();});
await A.page.click('[data-cboard]').catch(()=>{});
await A.page.evaluate(async()=>{const m=await import("/js/engine/cloud.js");await m.loadBoard(m.myGroups()[0].id);});
eq(await ev(A.page,"C.boardOf(C.myGroups()[0].id).rows.map(r=>r.name)"),["Ali"],"the group's board no longer has her");

eq([A.errs,B.errs],[[],[]],"no script errors");
await browser.close();srv.close();
console.log(pass+" passed, "+fail+" failed");
/* The automatic backup, on the same server (tests/backup-e2e.mjs): run with this one, so CI runs it too. */
const more=(await import("node:child_process")).spawnSync(process.execPath,[new URL("./backup-e2e.mjs",import.meta.url).pathname],{stdio:"inherit",env:process.env});
process.exit(fail||more.status?1:0);
