/* Bunyan — the automatic backup, end to end (5.16).
   The real Worker over SQLite on a local port, the real app: one phone turns it on and trains; the
   server holds nothing readable; the phone is lost, and a new one brings everything back with the
   code; two phones on one code never write over each other unasked; off, nothing is left.
     BUNYAN_URL=http://localhost:8765/index.html node tests/backup-e2e.mjs
   SHOTS=<dir> also saves screenshots. */
import {createRequire} from "module";
import worker from "../server/worker.js";
import {d1, serve} from "./fixtures/d1.mjs";
const require=createRequire(process.env.PW_PATH||import.meta.url);let chromium;try{({chromium}=require("playwright"));}catch(e){({chromium}=createRequire("/")("playwright"));}
const URL_=process.env.BUNYAN_URL||"http://localhost:8765/index.html",APP=new URL(URL_).origin,PORT=8798,SHOTS=process.env.SHOTS||"";
let pass=0,fail=0;
function eq(a,b,msg){const x=JSON.stringify(a),y=JSON.stringify(b);if(x===y)pass++;else{fail++;console.log("FAIL "+msg+"\n  got      "+x+"\n  expected "+y);}}
const env={DB:d1(),RP_ID:"localhost",ORIGINS:APP},srv=await serve(worker,env,PORT);
const iso=d=>{const x=new Date(Date.now()-d*864e5);return new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
const sessions=[];for(let d=1;d<200;d+=2)sessions.push({id:"s"+d,date:iso(d),dayName:"Seed",activeMs:27e5,entries:[{name:"Barbell Squat",muscle:"Quads",sets:[{w:100,r:5,rpe:8},{w:100,r:5,rpe:8}]}]});
const SEED={v:2,onboarded:true,prefs:{lang:"en",anim:false,splash:false,haptic:false},profile:{age:30,height:180,weight:84,sex:"m",activity:1.4,goal:"gain",level:"some",days:3},goals:{kcal:2500,p:150,c:300,f:70},sessions,body:[{date:iso(3),weight:84}],days:{[iso(1)]:{meals:{Lunch:{items:[{n:"Koshari secret",kcal:900,p:30,c:150,f:15}]}}}},myFoods:[],savedMeals:[],freq:{},favs:[],skip:[],myEx:[]};
const browser=await chromium.launch();
async function phone(db,lang){
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:"block",deviceScaleFactor:SHOTS?2:1});
  await ctx.addInitScript(([db,lang])=>{delete Navigator.prototype.share;delete Navigator.prototype.canShare;localStorage.setItem("bunyan:notour","1");if(db&&!localStorage.getItem("t:s")){localStorage.setItem("t:s","1");db.prefs.lang=lang||"en";localStorage.setItem("bunyan:profiles",JSON.stringify([{id:"me",name:"Me",owner:true}]));localStorage.setItem("bunyan:current",'"me"');localStorage.setItem("bunyan:db:me",JSON.stringify(db));}},[db,lang]);
  await ctx.route("**/js/data/cloud.js",r=>r.fulfill({contentType:"text/javascript",body:'var CLOUD={url:"http://localhost:'+PORT+'",board:false};export {CLOUD};'}));
  const page=await ctx.newPage(),errs=[];page.on("pageerror",e=>errs.push(e.message));await page.goto(URL_);await page.waitForTimeout(1500);return {ctx,page,errs};}
const sheet=(p,s)=>p.evaluate(async s=>{(await import("/js/ui/actions.js")).openSheet(s);},s).then(()=>p.waitForTimeout(300));
const say=p=>p.evaluate(()=>{const s=document.querySelector(".sheetbox");return s?s.innerText.replace(/\s+/g," "):"";});
const has=p=>p.evaluate(async()=>{const S=(await import("/js/state.js")).S;return [S.sessions.length,Object.keys(S.days).length,S.profile.weight,S.onboarded];});
const st=p=>p.evaluate(async()=>(await import("/js/engine/backup.js")).autoState());
const save=(p,...a)=>p.evaluate(async a=>(await import("/js/engine/backup.js")).saveNow(...a).catch(e=>"!"+e.code),a);
const until=async(f,ms=6000)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await f())return true;await new Promise(r=>setTimeout(r,100));}return false;};
const shot=async(p,n)=>{if(SHOTS)await p.screenshot({path:SHOTS+"/bk_"+n+".png"});};

/* ---- one switch ------------------------------------------------------------------- */
const A=await phone(SEED);
await sheet(A.page,"set_data");eq(await A.page.$eval("[data-bkauto]",e=>e.getAttribute("aria-checked")),"false","off until asked for");
eq(env.DB.raw.prepare("SELECT COUNT(*) AS n FROM backups").get().n,0,"and nothing has left the phone");await shot(A.page,"off");
await A.page.click("[data-bkauto]");await A.page.waitForSelector(".bk-code");
const code=await A.page.$eval(".bk-code",e=>e.textContent);eq(/^([0-9A-Z]{4}-){4}[0-9A-Z]{4}$/.test(code),true,"the code, shown at once: "+code);await shot(A.page,"code");
eq(await until(async()=>(await st(A.page)).at>0),true,"the first copy is saved by itself");
const kept=env.DB.raw.prepare("SELECT data FROM backup_parts").all().map(r=>r.data).join(""),all=JSON.stringify(env.DB.raw.prepare("SELECT * FROM backups").all())+kept;
eq([/Koshari|Squat|sessions/.test(Buffer.from(kept,"base64url").toString("latin1")),all.includes(code.replace(/-/g,"")),kept.length<JSON.stringify(SEED).length/3],[false,false,true],"what the server holds: nothing readable, not the code, and small");
await A.page.click('[data-bkkeep="done"]');await A.page.waitForTimeout(300);
eq([await A.page.$eval("[data-bkauto]",e=>e.getAttribute("aria-checked")),/Saved just now/.test(await say(A.page)),/A locked copy is kept online/.test(await say(A.page)),/Nothing is uploaded/.test(await say(A.page))],["true",true,true,false],"on, and what it says is true");await shot(A.page,"on");
eq(await save(A.page,true),"same","nothing changed: nothing sent");
await A.page.evaluate(async()=>{const s=await import("/js/state.js");s.recordSession({id:"new",date:new Date().toISOString().slice(0,10),dayName:"New",activeMs:1e6,entries:[{name:"Pullups",muscle:"Back",sets:[{w:0,r:8}]}]});s.saveDB();});
eq([await save(A.page),await save(A.page,true)],["wait","saved"],"a change waits its few minutes, or goes at once after a workout");
eq(await A.page.evaluate(()=>JSON.stringify(Object.keys(localStorage)).includes("bunyan:bk:me")&&!localStorage.getItem("bunyan:db:me").includes(JSON.parse(localStorage.getItem("bunyan:bk:me")).code)),true,"the code is not in the log");

/* ---- the phone is lost ------------------------------------------------------------- */
const want=await has(A.page);
const B=await phone(null);
await B.page.click('.wel-have');await B.page.waitForSelector("#sheet [data-import]");eq(await B.page.$$eval("#sheet .srow-n",a=>a.map(e=>e.textContent)),["An invitation","A plan","A backup"],"a new phone: the way back is on the first screen");await shot(B.page,"welcome");
await B.page.click('#sheet [data-import]');await B.page.waitForSelector("#rscode");await shot(B.page,"restore");
await B.page.fill("#rscode",code.slice(0,-1)+(code.endsWith("A")?"B":"A"));await B.page.click("[data-bkback]");await B.page.waitForTimeout(400);
eq((await has(B.page))[3],false,"a wrong letter: nothing happens but a word about it");
await B.page.fill("#rscode"," "+code.toLowerCase().replace(/-/g," "));await B.page.click("[data-bkback]");
eq(await until(async()=>(await has(B.page))[3]),true,"the code, typed loosely, brings it back");await B.page.waitForTimeout(700);
eq(await has(B.page),want,"every workout, food day and figure");await shot(B.page,"back");
eq([!!(await B.page.$("#app .dock-b, nav .dock-b")),(await st(B.page)).code],[true,code.replace(/-/g,"")],"in the app, and the backup goes on from here");
await B.page.reload();await B.page.waitForTimeout(1500);eq(await has(B.page),want,"still there after a reload");

/* ---- both phones in use ------------------------------------------------------------- */
await B.page.evaluate(async()=>{const s=await import("/js/state.js");s.S.body.push({date:"2026-01-01",weight:80});s.saveDB();});eq(await save(B.page,true),"saved","the new phone saves");
await A.page.evaluate(async()=>{const s=await import("/js/state.js");s.S.body.push({date:"2026-02-02",weight:99});s.saveDB();});
eq([await save(A.page,true),(await st(A.page)).clash,await save(A.page,true)],["!newer",true,"wait"],"the old one does not write over it: it stops and says so");
await sheet(A.page,"set_data");eq([/another phone saved/.test(await say(A.page)),!!(await A.page.$("[data-bkmine]"))],[true,true],"and asks which to keep");await shot(A.page,"clash");
await A.page.click("[data-bkmine]");eq(await until(async()=>!(await st(A.page)).clash),true,"this one's, when asked");

/* ---- no connection, a log that did not load, damage ----------------------------------- */
await A.page.evaluate(async()=>{const s=await import("/js/state.js");s.S.body.push({date:"2026-03-03",weight:98});s.saveDB();});
await A.ctx.setOffline(true);eq([await save(A.page,true),(await st(A.page)).err],["!offline","offline"],"no connection: it waits, and says so only in Settings");
await A.ctx.setOffline(false);eq(await until(async()=>(await st(A.page)).err===""&&true,2500)||await save(A.page,true)==="saved",true,"back on line: saved");
env.DB.raw.prepare("UPDATE backup_parts SET data=substr(data,1,200)||'AAAA'||substr(data,205)").run();
eq(await A.page.evaluate(async c=>(await import("/js/engine/backup.js")).fetchBack(c).then(()=>"read",e=>e.code),code),"damaged","changed on the server by anyone: refused, never half read");

/* ---- off ----------------------------------------------------------------------------- */
await sheet(A.page,"set_data");await A.page.click("[data-bkauto]");await A.page.waitForSelector("[data-confirmok]");await A.page.click("[data-confirmok]");
eq(await until(()=>env.DB.raw.prepare("SELECT COUNT(*) AS n FROM backup_parts").get().n===0),true,"off: the copy is deleted");
eq([await A.page.evaluate(()=>localStorage.getItem("bunyan:bk:me")),(await has(A.page))[0]],[null,want[0]],"the log stays");

/* ---- Arabic -------------------------------------------------------------------------- */
const C=await phone(SEED,"ar");await sheet(C.page,"set_data");await C.page.click("[data-bkauto]");await C.page.waitForSelector(".bk-code");await C.page.waitForTimeout(500);
const ar=(await say(C.page)).replace(await C.page.$eval(".bk-code",e=>e.textContent),"");eq([/[A-Za-z]{3,}/.test(ar),await C.page.$eval(".bk-code",e=>getComputedStyle(e).direction)],[false,"ltr"],"Arabic, the code left to right");await shot(C.page,"code_ar");
await C.page.evaluate(()=>0);await C.page.click('[data-bkkeep="done"]');await C.page.waitForTimeout(300);await shot(C.page,"on_ar");
eq([A.errs,B.errs,C.errs],[[],[],[]],"no script error");
await browser.close();srv.close();console.log(pass+" passed, "+fail+" failed");process.exit(fail?1:0);
