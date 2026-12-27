/* Bunyan — an update, as an installed phone lives it.
   Serves this checkout as one release and then as the next (only the number changes) and
   checks what must hold: the new release waits, the person's data and the pictures already
   seen are kept, an incomplete release is refused, and a photo that cannot be fetched
   shows its small picture. A local server plays the photo site: its address is put in the
   files as they are served, so nothing here needs the internet.
     node tests/update.mjs      PW_PATH as in regression.mjs */
import {createRequire} from "module";
import fs from "node:fs";import http from "node:http";import os from "node:os";import path from "node:path";
const require=createRequire(process.env.PW_PATH||import.meta.url),{chromium}=require("playwright");
const ROOT=path.resolve(new URL("..",import.meta.url).pathname);
const N=+/VERSION=(\d+)/.exec(fs.readFileSync(ROOT+"/js/version.js","utf8"))[1];
const TYPE={js:"text/javascript",mjs:"text/javascript",html:"text/html",json:"application/json",webp:"image/webp",png:"image/png",jpg:"image/jpeg",woff2:"font/woff2",webmanifest:"application/manifest+json"};
let release=N,hole=null,photoMode="ok",bad=0;
const eq=(a,b,m)=>{const x=JSON.stringify(a),y=JSON.stringify(b);if(x===y)console.log("PASS "+m);else{bad++;console.log("FAIL "+m+": got "+x+", want "+y);}};
const app=http.createServer((q,r)=>{
  const p=decodeURIComponent(q.url.split("?")[0]),f=p==="/"?"/index.html":p;
  try{if(f===hole)throw 0;let b=fs.readFileSync(ROOT+f);
    if(f==="/sw.js"||f==="/js/version.js")b=b.toString().replace("bunyan-v"+N,"bunyan-v"+release).replace("VERSION="+N,"VERSION="+release);
    if(f==="/sw.js"||f==="/js/data/exercises.js")b=b.toString().replace(/https:\/\/cdn\.jsdelivr\.net/g,"http://127.0.0.1:"+cdn.address().port).replace(/"cdn\.jsdelivr\.net"/g,'"127.0.0.1"');
    r.writeHead(200,{"content-type":TYPE[f.split(".").pop()]||"text/plain","cache-control":"no-cache"});r.end(b);
  }catch(e){r.writeHead(404);r.end();}});
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"bunyan-"));
const pic=fs.readFileSync(ROOT+"/img/page-home.jpg");
const cdn=http.createServer((q,r)=>{
  r.writeHead(photoMode==="ok"?200:503,{"content-type":"image/jpeg","access-control-allow-origin":"*"});r.end(photoMode==="ok"?pic:"");});
await new Promise(d=>app.listen(0,d));await new Promise(d=>cdn.listen(0,d));
const URL_="http://localhost:"+app.address().port+"/";
const ctx=await chromium.launchPersistentContext(dir+"/profile",{viewport:{width:390,height:844},hasTouch:true,isMobile:true,
  executablePath:process.env.CHROMIUM||undefined});
const errs=[];
const open=async()=>{const p=await ctx.newPage();p.on("pageerror",e=>errs.push(e.message));await p.goto(URL_);
  await p.waitForFunction(()=>document.querySelector("#app")&&document.querySelector("#app").children.length,null,{timeout:15000});return p;};
/* Every page closed and one opened: the app closed and opened again. */
const reopen=async()=>{const keep=await ctx.newPage();for(const p of ctx.pages())if(p!==keep)await p.close();await new Promise(d=>setTimeout(d,900));const p=await open();await keep.close();return p;};
/* Opened again until the waiting release is in: with the last page gone the browser hands
   over in its own time, and on a slow machine an app opened at once still gets the old one,
   whole, as a phone would. */
const reopenTo=async want=>{let p=await reopen();for(let i=0;i<5&&(await ver(p))!==want;i++){await new Promise(d=>setTimeout(d,1500));p=await reopen();}return p;};
const ver=p=>p.evaluate(async()=>(await import("/js/version.js")).VERSION);
const caches_=p=>p.evaluate(async()=>(await caches.keys()).sort());
const media=p=>p.evaluate(async()=>{const c=await caches.open("bunyan-media");return (await c.keys()).map(r=>r.url.split("/").slice(-2).join("/")).sort();});
/* As an exercise whose own photographs are not made yet: these checks are of the library's, which come from another site. */
const show=async(p,name)=>{await p.evaluate(async n=>{const a=await import("/js/ui/actions.js"),V=(await import("/js/ui/view.js")).V;const E=await import("/js/data/exercises.js");await E.loadExDB();E.noShotsForTest(n);
    V.tab="train";V.train="library";(await import("/js/ui/render.js")).render();a.openSheet("exdetail",{name:n});},name);
  await p.waitForTimeout(1200);
  return p.$$eval(".exd-form2 figure",a=>a.map(f=>{const i=f.querySelector("img");return i?(i.naturalWidth?i.getAttribute("src").replace(/^http.*exercises\//,"photo:"):"BROKEN"):"drawn";}));};
const installed=(p,state)=>p.waitForFunction(async s=>{const r=await navigator.serviceWorker.getRegistration();return !!(r&&r[s]&&!r.installing);},state,{timeout:40000});

/* The person's data is there before the app first opens, as on their phone: put in while the
   app runs, its own save on closing could write over it. */
const DATA={v:3,onboarded:true,prefs:{lang:"en",splash:false,anim:false},
  profile:{age:30,height:180,weight:80,sex:"m",activity:1.4,goal:"lose",level:"some",days:3},goals:{kcal:2222,p:170,c:200,f:70,water:3000,steps:9000},favs:["Pushups"],
  sessions:[{id:"a",date:"2026-12-20",dayName:"A",entries:[{name:"Pushups",sets:[{w:0,r:8}]}]}],days:{}};
await ctx.addInitScript(d=>{if(!localStorage.getItem("t:seeded")){localStorage.setItem("t:seeded","1");localStorage.setItem("bunyan:notour","1");localStorage.setItem("bunyan:db:me",JSON.stringify(d));}},DATA);
/* The start-up guard (index.html) clears the release's cache when nothing is drawn in six
   seconds. It has its own test; here a slow machine must not set it off half way through. */
await ctx.addInitScript(()=>{try{sessionStorage.setItem("bunyan:bootfix","1");}catch(e){}});
const kept=p=>p.evaluate(async()=>{const S=(await import("/js/state.js")).S;return [S.sessions.length,S.goals.kcal,S.favs];});
let p=await open();
await installed(p,"active");p=await reopen();
await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:20000});
const A="Barbell Bench Press - Medium Grip",a0="Barbell_Bench_Press_-_Medium_Grip";
eq(await kept(p),[1,2222,["Pushups"]],"the person's data is in before anything changes");
eq(await show(p,A),["photo:"+a0+"/0.jpg","photo:"+a0+"/1.jpg"],"online, the exercise's own photos show");
eq((await media(p)).filter(x=>x.startsWith(a0)),[a0+"/0.jpg",a0+"/1.jpg"],"both are kept, apart from the release");

/* A photo the site refuses: its small picture, and nothing bad kept. */
photoMode="down";
eq(await show(p,"Leg Press"),["img/ex/Leg_Press.webp","img/ex/Leg_Press.webp"],"a photo that fails shows its small picture");
eq(await p.$$eval(".exd-form2 figure",a=>a.filter(f=>f.offsetHeight).map(f=>f.textContent)),["Start"],"shown once, as the start: it is not the end position");
eq((await media(p)).some(x=>x.startsWith("Leg_Press/")),false,"a failure is never kept");

/* A release with a file missing is refused. */
release=N+1;hole="/js/util.js";
await p.evaluate(async()=>{try{await (await navigator.serviceWorker.getRegistration()).update();}catch(e){}});await p.waitForTimeout(4000);
eq(await p.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting),false,"an incomplete release is refused");
p=await reopen();eq(await ver(p),N,"and the app stays on the one it had");

/* How every exercise is done: read once, it is kept apart from the release, so an update does not cost it again (27 Dec). */
const steps=p=>p.evaluate(async()=>{const E=await import("/js/data/exercises.js");await E.loadExDB();await new Promise(r=>E.loadInstructions(r));return (E.exSteps("Leg Press")||[]).length>1;});
eq(await steps(p),true,"the steps of an exercise load");
eq((await media(p)).filter(x=>/instructions/.test(x)).length,1,"and are kept, apart from the release");

/* The next release, whole: it waits, then opens with everything kept. */
hole=null;release=N+2;
await p.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update();});await installed(p,"waiting");
eq(await ver(p),N,"a new release waits while the app is open");
/* A release newer still, as if it were downloading. */
await p.evaluate(async n=>{await (await caches.open("bunyan-v"+n)).put("/js/util.js",new Response("x"));},N+9);
p=await reopenTo(N+2);eq(await ver(p),N+2,"it opens when the app is opened again");
eq((await caches_(p)).includes("bunyan-v"+N),true,"before the old release is put away, not after");
/* The old files go once the new release has taken over, which a busy machine can take seconds over: a few seconds after it is open: waited for, up to thirty. */
let ks=await caches_(p);for(let i=0;i<120&&ks.includes("bunyan-v"+N);i++){await p.waitForTimeout(250);ks=await caches_(p);}
eq(ks.includes("bunyan-v"+(N+9)),true,"a newer release still downloading keeps its files");
eq([ks.includes("bunyan-v"+N),ks.includes("bunyan-v"+(N+2)),ks.includes("bunyan-media")],[false,true,true],"the old release is gone, the pictures are not");
eq(await kept(p),[1,2222,["Pushups"]],"the person's data is as it was");

/* No signal at all. */
await new Promise(d=>{app.close(d);app.closeAllConnections();});cdn.close();cdn.closeAllConnections();
p=await reopen();
eq(await show(p,A),["photo:"+a0+"/0.jpg","photo:"+a0+"/1.jpg"],"offline after an update, photos already seen still show");
eq(await steps(p),true,"offline after an update, the steps are there");
eq((await show(p,"Zottman Curl")).includes("BROKEN"),false,"offline, one never seen shows no broken picture");
eq(errs,[],"no script error");
await ctx.close();fs.rmSync(dir,{recursive:true,force:true});
console.log(bad?bad+" failed":"all passed");process.exit(bad?1:0);
