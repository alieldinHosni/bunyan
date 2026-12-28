/* Bunyan — the iPhone check. Runs on every pull request (WP-10).
   The owner's iPhone ended the page ("A problem repeatedly occurred", 17 Nov) for what it
   cost, not for an error: about nine live blur layers on Training, doubled during a swipe,
   and both neighbouring pages' pictures decoded after every paint (fixed in v273).
   This drives the app in WebKit, the iPhone's engine, the way the owner uses it: the tabs
   tapped over and over, Training's and Food's plan tabs moved through, pages scrolled,
   animations on, the service worker allowed. It fails on any page crash, script error or
   reload, and when a main page grows heavier than the budget below, so the cost cannot
   creep back unnoticed.

   STRESS_URL  the app to drive (default http://localhost:8765/index.html)
   ENGINE      webkit (default) or chromium, for a local run where WebKit is missing
   ROUNDS      how many rounds (default 20) */
import {createRequire} from "module";
const require=createRequire(process.env.PW_PATH||import.meta.url);
const PW=require("playwright"),devices=PW.devices,engine=PW[process.env.ENGINE||"webkit"];
const URL_=process.env.STRESS_URL||"http://localhost:8765/index.html";
const LABEL=process.env.ENGINE||"webkit";
const ROUNDS=+process.env.ROUNDS||20;
/* The weight a main page may carry once it has settled. Live blur: the dock and the
   coach's button, with room for one sheet or toast; inside the page there is none.
   Pictures decoded for a swipe copy that is not on the page: none until a finger asks. */
const BUDGET={blur:4,offImgs:0,nodes:6000};
const iso=d=>{const x=new Date(Date.now()-d*864e5);return new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
/* Like the owner's: a three-day home program (Mon, Wed, Sat), a few weeks of logs with
   start times, a missed day this week, body weight, food. */
function seed(){
  const A=["3/4 Sit-Up","Pushups","Bodyweight Squat","Plank","Pullups"];
  const sessions=[];
  for(let d=2;d<45;d+=2){const st=new Date(iso(d)+"T18:05:00").getTime();
    sessions.push({id:"s"+d,date:iso(d),dayName:["Full Body A","Full Body B","Full Body C"][d%3],started:st,lastSet:st+38*6e4,activeMs:38*6e4,
      entries:A.map(n=>({name:n,sets:[1,2,3,4].map(()=>({w:0,r:20}))}))});}
  const days={};for(let d=0;d<10;d++)days[iso(d)]={meals:{Breakfast:[{name:"Eggs",kcal:300,p:20,c:2,f:22,g:150}]},water:1500};
  return {v:2,onboarded:true,prefs:{rpe:"last",autorest:true,sound:false,awake:false,splash:false,unit:"kg",lang:"en",anim:true,haptic:false,view:"set",warn:10,nowarm:true},
    profile:{age:30,height:180,weight:86,sex:"m",activity:1.4,goal:"gain",prog:"standard",level:"some",days:3},
    goals:{kcal:2500,p:150,c:300,f:70,water:3000,steps:9000},sessions,body:[{date:iso(10),weight:86},{date:iso(1),weight:86}],days,
    myFoods:[],savedMeals:[],freq:{},favs:[],skip:[],userSplits:[],myEx:[]};}

const browser=await engine.launch();
const dev=devices["iPhone 13"]||{viewport:{width:390,height:844},isMobile:true,hasTouch:true};
const ctx=await browser.newContext({...dev,serviceWorkers:"allow"});
await ctx.addInitScript(db=>{if(!localStorage.getItem("t:seeded")){
  localStorage.setItem("bunyan:profiles",JSON.stringify([{id:"me",name:"Me",owner:true}]));
  localStorage.setItem("bunyan:current",'"me"');localStorage.setItem("bunyan:db:me",JSON.stringify(db));
  localStorage.setItem("bunyan:notour","1");localStorage.setItem("t:seeded","1");}},seed());
/* A picture decoded inside a copy of a page that is not on the screen's page was built
   ahead for a swipe. The run makes no finger swipe, so each is work done for nothing. (A
   lone picture with no parent is the ground's, readied for its cross-fade: needed now.) */
await ctx.addInitScript(()=>{const d=HTMLImageElement.prototype.decode;window.__offDecodes=0;
  if(d)HTMLImageElement.prototype.decode=function(){if(!this.isConnected&&this.parentNode)window.__offDecodes++;return d.call(this);};});
const page=await ctx.newPage();
const ev=[];let navs=0,crashed=0;
page.on("crash",()=>{crashed++;ev.push("CRASH");});
page.on("pageerror",e=>ev.push("PAGEERROR "+e.message+" @ "+String(e.stack||"").split("\n").slice(0,3).join(" < ")));
page.on("console",m=>{if(m.type()==="error")ev.push("CONSOLE "+m.text().slice(0,240));});
/* A full page load (not the app's own history entries, which framenavigated also counts). */
page.on("load",()=>navs++);
const t0=Date.now();
await page.goto(URL_);await page.waitForTimeout(3500);
const tab=async n=>{const t=Date.now();await page.evaluate(()=>{window.__offDecodes=0;const nv=document.getElementById("nav");if(nv)nv.classList.remove("dhid");});
  /* A tap that does not land says which tab, and what was at that place. */
  await page.tap('nav [data-tab="'+n+'"]',{timeout:5000}).catch(async err=>{const why=String(err&&err.message||"").split("\n").filter(x=>/stable|intercept|visible|enabled|viewport/.test(x)).slice(-2).join(" / ").slice(0,300);const at=await page.evaluate(n=>{const b=document.querySelector('nav [data-tab="'+n+'"]'),r=b&&b.getBoundingClientRect(),e=r&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return JSON.stringify({nav:document.getElementById("nav").className,at:r&&[r.left,r.top,r.width,r.height].map(Math.round),top:e&&(e.tagName+"."+e.className),y:scrollY,body:document.body.className});},n).catch(x=>x.message);throw new Error("tab "+n+" not tapped: "+at+" "+why);});
  await page.waitForTimeout(450);return Date.now()-t;};
const slow=[],heavy=[],seen={};
/* What the settled page costs: live blur layers that are drawn, pictures decoded for a
   swipe copy that is not on the page (since the last tab tap), and the number of elements. */
const weigh=async where=>{await page.waitForTimeout(900);
  const w=await page.evaluate(()=>{let blur=0;
    document.querySelectorAll("body *").forEach(e=>{const c=getComputedStyle(e),b=c.backdropFilter||c.webkitBackdropFilter;
      if(b&&b!=="none"&&e.getClientRects().length&&c.visibility!=="hidden"&&c.display!=="none")blur++;});
    return {blur,offImgs:window.__offDecodes||0,nodes:document.querySelectorAll("*").length};}).catch(()=>null);
  if(!w)return;
  const m=seen[where]=seen[where]||{blur:0,offImgs:0,nodes:0};for(const k in w)m[k]=Math.max(m[k],w[k]);
  for(const k in BUDGET)if(w[k]>BUDGET[k])heavy.push(where+" "+k+" "+w[k]+" > "+BUDGET[k]);};
for(let r=0;r<ROUNDS&&!crashed;r++){
  try{
    for(const n of ["train","food","train","coach","progress","train"]){const ms=await tab(n);if(ms>1500)slow.push(n+" "+ms+"ms");if(r<2)await weigh(n);}
    /* The plan tabs (the swipe's landing code, through slideTab), and back. */
    await page.evaluate(async()=>{const m=await import("/js/ui/exswipe.js");const V=(await import("/js/ui/view.js")).V;
      V.tab="train";V.train="hub";(await import("/js/ui/render.js")).render();});
    await page.waitForTimeout(400);
    for(const to of ["programs","exercises","program"]){await page.evaluate(async to=>{const m=await import("/js/ui/exswipe.js");m.slideTab("tplan",to);},to);await page.waitForTimeout(700);}
    await page.evaluate(()=>window.scrollTo(0,600));await page.waitForTimeout(200);await page.evaluate(()=>window.scrollTo(0,0));
    if(r<2)await weigh("training plan");
    await tab("food");
    for(const to of ["plan","goals","today"]){await page.evaluate(async to=>{const m=await import("/js/ui/exswipe.js");m.slideTab("fplan",to);},to).catch(()=>{});await page.waitForTimeout(600);}
  }catch(e){ev.push("STEP "+String(e.message).split("\n")[0].slice(0,200));}
    if(r<2)await weigh("food plan");
  if(r%5===4)console.log(LABEL,"round",r+1,"navs",navs,"events",ev.length,"nodes",await page.evaluate(()=>document.querySelectorAll("*").length).catch(()=>"?"));}
/* The slide between Training and its plan page, tapped as the owner does (owner, 24 Nov:
   "the next page shakes left and right, and shakes again when I try to get back"). Every
   frame, where the page is (its own transform, and the still copy of the page it left),
   and whether anything has moved sideways that should not: the window's scroll and
   WebKit's visual viewport. One slide is one movement: the page's position only ever
   goes one way, and nothing scrolls sideways. */
const shakes=[];
if(!crashed){
  const rec=()=>page.evaluate(()=>{window.__xs=[];const t0=performance.now();
    (function f(){const a=document.getElementById("app"),g=document.querySelector(".stillcopy"),vv=window.visualViewport;
      window.__xs.push([Math.round(performance.now()-t0),Math.round(new DOMMatrix(getComputedStyle(a).transform).m41),
        g?Math.round(new DOMMatrix(getComputedStyle(g).transform).m41):null,window.scrollX,vv?Math.round(vv.offsetLeft):0,vv?Math.round(vv.pageLeft):0]);
      if(performance.now()-t0<1400)requestAnimationFrame(f);})();});
  const judge=async what=>{const xs=await page.evaluate(()=>window.__xs).catch(()=>[]);
    const xsm=xs.filter(x=>x[2]!==null).map(x=>x[1]);   /* from the slide's start: before it, the old page sits at 0 */let dir=0,turns=0;
    for(let i=1;i<xsm.length;i++){const d=Math.sign(xsm[i]-xsm[i-1]);if(!d)continue;if(dir&&d!==dir)turns++;dir=d;}
    const side=xs.filter(x=>x[3]||x[4]||x[5]).length;
    if(turns||side)shakes.push(what+": "+turns+" turns, "+side+" frames moved sideways; "+JSON.stringify(xs.filter((x,i,a)=>i===0||x[1]!==a[i-1][1]||x[3]||x[4]||x[5]).slice(0,40)));};
  try{
    await tab("train");await page.waitForTimeout(800);
    for(let k=0;k<5;k++){
      await rec();await page.tap('.pgc [data-tplan="program"]',{timeout:5000});await page.waitForTimeout(1500);await judge("into the plan "+k);
      await rec();await page.tap('#app .dhead [data-back]',{timeout:5000});await page.waitForTimeout(1500);await judge("back to Training "+k);}
  }catch(e){ev.push("SLIDE "+String(e.message).split("\n")[0].slice(0,200));}}
shakes.forEach(s=>console.log("  SHAKE",s));
/* The 3D figure in Safari's engine (owner, 25 Nov: the Romanian deadlift showed its
   photos on the iPhone, with no reason). Its sheet opened as the owner opens it; after
   10 s, whether it drew, and if not, what it says and what the drawing reports. Logged
   either way. A figure that neither drew nor said why fails: the owner would see
   photos with no explanation. */
if(!crashed){try{
  /* the library's photos come from an outside host (cdn.jsdelivr.net): one it cannot
     reach here is not the app's error */
  const ev0=ev.length;
  /* An exercise that still opens on its figure: those with Bunyan's own photographs show them instead (4.51). */
  await page.evaluate(async()=>{const R=await import("/js/data/mannequin/records.js"),E=await import("/js/data/exercises.js");await E.loadExDB();
    const n=E.LIB.map(l=>l[0]).find(x=>!E.ownShots(x)&&E.exIdOf(x)&&R.recordForUnchecked(x));R.markCheckedForTest(n);(await import("/js/ui/actions.js")).openSheet("exdetail",{name:n});});
  await page.waitForTimeout(10000);
  for(let i=ev.length-1;i>=ev0;i--)if(/^CONSOLE Failed to load resource/.test(ev[i]))ev.splice(i,1);
  const fig=await page.evaluate(async()=>{const e=document.querySelector("#sheet .fig3d");if(!e)return {none:true};
    let st=null;try{const m=(await import("/js/ui/mannequin.js")).mannequins().find(x=>x.el===e);st=m?m.state():"no instance";}catch(x){st="mannequin.js: "+x.message;}
    let gl2=null;try{gl2=!!document.createElement("canvas").getContext("webgl2");}catch(x){gl2="threw "+x.message;}
    return {live:e.hasAttribute("data-live"),still:e.hasAttribute("data-still"),why:e.getAttribute("data-why"),webgl2:gl2,state:st};});
  console.log("  FIGURE",JSON.stringify(fig));
  if(fig.none)ev.push("FIGURE no .fig3d in its sheet");
  else if(!fig.live&&!fig.why)ev.push("FIGURE photos with no reason: "+JSON.stringify(fig));
}catch(e){ev.push("FIGURE "+String(e.message).split("\n")[0].slice(0,200));}}

/* The app's number keypad in Safari's engine (owner, 29 Nov, iPhone: the assessment's
   Age, Height and Weight kept one digit, the last typed). Real taps on the field and the
   keys: 2 then 6 must read 26. */
if(!crashed){try{
  /* the Pullups sheet's library photos (an outside host this run may not reach) can fail
     while this runs: those failures, and only those, are not the app's */
  const ev1=ev.length;let outside=0;const onR=r=>{if(r.status()>=400&&!r.url().startsWith(new URL(URL_).origin))outside++;};page.on("response",onR);
  await page.evaluate(async()=>{const a=await import("/js/ui/actions.js");a.closeSheet&&a.closeSheet();const v=(await import("/js/ui/view.js")).V;v.assess=true;(await import("/js/ui/render.js")).render();});
  await page.waitForTimeout(800);
  for(let i=0;i<8&&!(await page.$("#as_age"));i++){const nx=await page.$("#app .as-nav .btn:not(.g), #app [data-asnext]");if(!nx)break;await nx.tap();await page.waitForTimeout(600);}
  await page.tap("#as_age");await page.waitForTimeout(500);
  for(const k of ["2","6"]){await page.tap('.kpad [data-kp="'+k+'"]');await page.waitForTimeout(250);}
  const v=await page.$eval("#as_age",e=>e.value),act=await page.evaluate(()=>document.activeElement&&document.activeElement.id);
  console.log("  KEYPAD age after 2, 6:",JSON.stringify(v),"focus",act);
  page.off("response",onR);
  for(let i=ev.length-1;i>=ev1&&outside>0;i--)if(/^CONSOLE Failed to load resource/.test(ev[i])){ev.splice(i,1);outside--;}
  if(v!=="26")ev.push("KEYPAD 2 then 6 gave "+JSON.stringify(v)+", not 26");
}catch(e){ev.push("KEYPAD "+String(e.message).split("\n")[0].slice(0,200));}}

/* The tab swipe with a workout put away (owner, 21 Dec, iPhone: "still the swipe from the
   training page to food is disabled when the green workout bar is on"). As the owner does
   it: a workout started from Training, put away with ⌄, then the page swiped at once,
   and again after a dock tap. WebKit here has no finger to drag, so the touches are sent
   as the page's own events, to the element under the finger; what decides the swipe
   (exswipe.js) is logged at each step either way. */
if(!crashed){try{
  const swipe=async()=>page.evaluate(async()=>{
    const pt=(x,y)=>({clientX:x,clientY:y,pageX:x,pageY:y,screenX:x,screenY:y,identifier:1});
    const send=(el,type,list)=>{const e=new Event(type,{bubbles:true,cancelable:true});
      Object.defineProperty(e,"touches",{value:list});Object.defineProperty(e,"targetTouches",{value:list});
      Object.defineProperty(e,"changedTouches",{value:list.length?list:[pt(0,0)]});el.dispatchEvent(e);};
    const y=470,x0=330,el=document.elementFromPoint(x0,y);
    const V=(await import("/js/ui/view.js")).V,S=(await import("/js/state.js")).S,app=document.getElementById("app");
    const why={target:el?(el.className&&String(el.className.baseVal!=null?el.className.baseVal:el.className)).slice(0,60)||el.tagName:null,
      inApp:!!(el&&el.closest("#app")),pane:!!(el&&el.closest("[data-exswipe],[data-pswipe],#app[data-tswipe]")),noSwipe:!!(el&&el.closest("[data-swipe]")),
      tswipe:app.hasAttribute("data-tswipe"),bound:!!app._exswipe,apps:document.querySelectorAll("#app").length,
      tab:V.tab,train:V.train,run:!!S.run,sheet:V.sheet||null,coach:!!V.coach,assess:!!V.assess,pcheck:!!V.pcheck};
    send(el,"touchstart",[pt(x0,y)]);
    for(let i=1;i<=12;i++){await new Promise(r=>setTimeout(r,16));send(el,"touchmove",[pt(x0-i*22,y+2)]);}
    send(el,"touchend",[]);
    await new Promise(r=>setTimeout(r,900));
    why.after=V.tab;return why;});
  const back=async()=>{await tab("train");await page.waitForTimeout(600);};
  await page.evaluate(async()=>{const a=await import("/js/ui/actions.js");a.closeSheet&&a.closeSheet();const V=(await import("/js/ui/view.js")).V;V.assess=false;(await import("/js/ui/render.js")).render();});
  await page.waitForTimeout(500);await back();
  await page.tap('[data-startday]',{timeout:5000});await page.waitForTimeout(500);
  for(let i=0;i<10&&!(await page.$('#sheet [data-readygo]'));i++)await page.waitForTimeout(60);
  if(await page.$('#sheet [data-readygo]')){await page.tap('#sheet [data-readygo="0"]');await page.waitForTimeout(500);}
  await page.tap('[data-sessmin]',{timeout:5000});await page.waitForTimeout(900);
  const a=await swipe();console.log("  WORKOUT SWIPE after ⌄",JSON.stringify(a));
  if(a.after!=="food")ev.push("WORKOUT SWIPE after ⌄ stayed on "+a.after+": "+JSON.stringify(a));
  await back();
  const b=await swipe();console.log("  WORKOUT SWIPE after a dock tap",JSON.stringify(b));
  if(b.after!=="food")ev.push("WORKOUT SWIPE after a dock tap stayed on "+b.after+": "+JSON.stringify(b));
}catch(e){ev.push("WORKOUT SWIPE "+String(e.message).split("\n")[0].slice(0,200));}}

/* Words in the middle of their buttons, in Safari's engine (owner, 26 Dec, iPhone: All, Upper
   and Lower stood at the top of their row; Chromium drew them in the middle). Every row of
   choices on the pages below, drawn as the iPhone draws them, haptic labels on: how far each
   word's middle is from its row's middle. */
if(!crashed){try{
  const rows=async w=>{await page.evaluate(async w=>{const a=await import("/js/ui/actions.js");a.closeSheet&&a.closeSheet();
      const V=(await import("/js/ui/view.js")).V,S=(await import("/js/state.js")).S;S.active=null;S.prefs.haptic=true;
      Object.assign(V,{phist:false,assess:false,coach:false},w);(await import("/js/ui/render.js")).render();window.scrollTo(0,0);},w);
    await page.waitForTimeout(700);
    return page.evaluate(()=>[...document.querySelectorAll("#app .seg-b")].filter(b=>b.getClientRects().length).map(b=>{
      const g=b.closest(".seg"),gr=g.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(b.querySelector(".seg-l")||b.firstChild);
      const t=r.getBoundingClientRect();return [(g.className+" "+b.textContent.trim()).slice(0,60),Math.round((t.top+t.height/2)-(gr.top+gr.height/2))];}));};
  let n=0;const off=[];
  for(const w of [{tab:"progress",ptab:"overview"},{tab:"progress",ptab:"strength"},{tab:"progress",ptab:"body"},{tab:"train",train:"plan",tplan:"program"}]){
    const r=await rows(w);n+=r.length;r.filter(x=>Math.abs(x[1])>3&&!/uline/.test(x[0])).forEach(x=>off.push((w.ptab||w.tplan)+": "+x.join(" ")+" px"));}
  console.log("  CHOICES",n,"checked, off the middle:",off.length);
  if(n<10)ev.push("CHOICES only "+n+" found");
  off.forEach(x=>ev.push("CHOICES "+x));
}catch(e){ev.push("CHOICES "+String(e.message).split("\n")[0].slice(0,200));}}

for(const k in seen)console.log("  weight",k.padEnd(14),"blur",seen[k].blur,"pictures built ahead",seen[k].offImgs,"elements",seen[k].nodes);
console.log("==",LABEL,"rounds done; crashes",crashed,"reloads",navs-1,"events",ev.length,"slow taps",slow.length,"time",Math.round((Date.now()-t0)/1000)+"s");
[...new Set(ev)].slice(0,25).forEach(e=>console.log("  ",e));
slow.slice(0,10).forEach(s=>console.log("  slow",s));
[...new Set(heavy)].forEach(s=>console.log("  TOO HEAVY",s));
await browser.close();
process.exit(crashed||navs>1||ev.length||heavy.length||shakes.length?1:0);
