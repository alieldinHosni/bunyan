/* Bunyan — following along, end to end (5.29): the app and its server as they run on a server of one's own
   (server/host.mjs), and two phones. A link, opened once; what one trains seen by the other, set by set; a suggestion
   and its answer with nothing pasted; who is told, and of what; nothing readable on the server; stopped is stopped.
     node tests/live-e2e.mjs      SHOTS=<dir> also saves screenshots; ONLY_AR=1 in Arabic */
import {createRequire} from "module";
import {start} from "../server/host.mjs";
const require=createRequire(process.env.PW_PATH||import.meta.url);let chromium;try{({chromium}=require("playwright"));}catch(e){({chromium}=createRequire("/")("playwright"));}
const PORT=+process.env.PORT||8799,U="http://localhost:"+PORT+"/",SHOTS=process.env.SHOTS||"",AR=!!process.env.ONLY_AR,told=[];
const H=await start({url:U,port:PORT,data:"",env:{PUSH_FETCH:async(u)=>{told.push(u);return {status:201};}}}),DB=H.env.DB.raw;
let pass=0,fail=0;const eq=(a,b,msg)=>{const x=JSON.stringify(a),y=JSON.stringify(b);if(x===y)pass++;else{fail++;console.log("FAIL "+msg+"\n  got      "+x+"\n  expected "+y);}};
const KEY=Buffer.from(await crypto.subtle.exportKey("raw",(await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"])).publicKey)).toString("base64url");
const browser=await chromium.launch(),errs=[],wait=ms=>new Promise(r=>setTimeout(r,ms));
async function phone(name,o={}){
  const c=await browser.newContext({viewport:{width:393,height:852},hasTouch:true,isMobile:true,serviceWorkers:"block",deviceScaleFactor:SHOTS?2:1,userAgent:o.ua}),p=await c.newPage();p.setDefaultTimeout(9000);p.on("pageerror",e=>errs.push(name+": "+e.message));
  await p.addInitScript(([n,key])=>{localStorage.setItem("bunyan:notour","1");sessionStorage.setItem("x","1");window.__out=[];navigator.share=x=>{window.__out.push(x.text);return Promise.resolve();};
    /* A phone that can be told, as far as the page sees. */
    const s={toJSON:()=>({endpoint:"https://fcm.googleapis.com/fcm/send/"+n,keys:{p256dh:key,auth:"AAAAAAAAAAAAAAAAAAAAAA=="}})};let on=null;
    window.PushManager=window.PushManager||function(){};Object.defineProperty(Notification,"permission",{get:()=>window.__perm||"default"});Notification.requestPermission=async()=>window.__perm="granted";
    Object.defineProperty(navigator,"serviceWorker",{value:{addEventListener(){},register:async()=>({addEventListener(){}}),getRegistration:async()=>null,ready:Promise.resolve({pushManager:{getSubscription:async()=>on,subscribe:async()=>on=s}})}});},[name,KEY]);
  await p.goto(U+(o.hash||""));await p.waitForTimeout(1300);
  return {p,go:async h=>{await p.goto(U+"?again"+(h||""));await p.waitForTimeout(1300);},
    tap:async q=>{await p.waitForSelector(q,{state:"attached"});await p.evaluate(q=>document.querySelector(q).click(),q);await wait(350);},
    ev:(s,a)=>p.evaluate(([s,a])=>Promise.all(["/js/state.js","/js/ui/view.js","/js/ui/actions.js","/js/ui/render.js","/js/ui/live.js"].map(m=>import(m))).then(([st,v,ac,r,L])=>Function("S","V","st","ac","r","L","a","return (async()=>("+s+"))()")(st.S,v.V,st,ac,r,L,a)),[s,a]),
    text:()=>p.evaluate(()=>document.querySelector("#app").innerText.replace(/\s+/g," ")),shot:n=>SHOTS?p.waitForTimeout(500).then(()=>p.screenshot({path:SHOTS+"/lv_"+(AR?"ar_":"")+n+".png"})):null,sent:()=>p.evaluate(()=>window.__out.pop()||"")};}
/* each look is asked for at once; the app's own timing (every 20 seconds) is waited for where a change must arrive by itself */
const look=()=>Promise.all([T,C].map(x=>x.ev("L&&L.lookNow().then(()=>0)").catch(()=>0)));
const until=async(f,ms=24000,own)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await f())return true;if(!own)await look();await wait(150);}return false;};
const seed=(ph,n)=>ph.p.evaluate(async([n,ar])=>{const im=x=>import(x),st=await im("/js/state.js"),{DEF,normalize}=await im("/js/schema.js"),F=await im("/js/engine/formulas.js"),P=await im("/js/engine/plan.js"),U=await im("/js/util.js"),X=await im("/js/data/exercises.js");await new Promise(r=>X.loadExDB(r));
  const d=normalize(JSON.parse(JSON.stringify(DEF)));d.onboarded=true;st.setS(d);const S=st.S;Object.assign(S.profile,{sex:"m",age:30,height:178,weight:82,goal:"lose",level:"some",days:3,mins:60,activity:1.4,assessedAt:U.today(),limits:[],health:[],conds:[],focus:[]});S.body=[{date:U.today(),weight:82}];Object.assign(S.goals,F.macroTargets());P.buildPlan();S.prefs.anim=false;S.prefs.autorest=false;S.prefs.warm=false;S.theme="light";
  if(ar){S.prefs.lang="ar";await (await im("/js/i18n/dict.js")).loadArabic();}
  (await im("/js/ui/actions.js")).ACT.renameprofile(n);const V=(await im("/js/ui/view.js")).V;V.assess=false;V.tab="profile";V.pset=false;V.team=null;st.saveDB();(await im("/js/ui/render.js")).render();},[n,AR]);
const rows=()=>JSON.stringify(["rooms","slots","invites","subs"].map(t=>DB.prepare("SELECT * FROM "+t).all()));

/* ---- one link ---------------------------------------------------------------------------- */
const T=await phone("omar"),C=await phone("sara");await seed(T,"Omar");await seed(C,"Sara");
eq([DB.prepare("SELECT COUNT(*) AS n FROM rooms").get().n,DB.prepare("SELECT COUNT(*) AS n FROM invites").get().n],[0,0],"nothing leaves a phone until someone is asked to follow");
await T.p.evaluate(async()=>{const V=(await import("/js/ui/view.js")).V;await new Promise(async r=>(await import("/js/ui/views/profile.js")).teamLib(r));V.team={p:"mine"};(await import("/js/ui/render.js")).render();});
await T.p.fill("#tm_to","Sara");await T.tap("[data-tmnew]");await T.p.waitForSelector("[data-tmlink]:not([disabled])");await T.shot("t1_link");await T.tap("[data-tmlink]");
const msg=await T.sent(),link=(/https?:\S+/.exec(msg)||[""])[0];eq([/^http:\/\/localhost:\d+\/#j=[A-Za-z0-9_-]{22}$/.test(link),msg.length<120],[true,true],"a short link, and nothing else to copy: "+msg);
await C.go(link.slice(U.length));await C.ev("0");
eq(await until(async()=>/Omar/.test(await C.text())&&await C.ev("!!(V.team&&V.team.p==='person')")),true,"tapped: the coach follows them, on their page");await C.shot("c1_person");
eq(await C.p.evaluate(()=>location.hash),"","the link is out of the address");
const E=await phone("else",{hash:link.slice(U.length)});eq(await until(async()=>E.ev("!!(V.team&&V.team.err==='used')")),true,"passed on, it opens nothing");await E.shot("e1_used");
eq(await C.p.$$eval("#app .tc-a",a=>a.length)>=2&&await C.ev("!('health' in S.people[0].up.asm)"),true,"first, what they answered, and never their health");await C.tap("[data-tmasmok$='|plan']");eq(await C.p.$$eval('#app [data-tmed$="|kcal"]',a=>a.length),1,"then the plan made of it");await C.shot("c1_plan");
eq(DB.prepare("SELECT data FROM invites").all().map(r=>r.data),[""],"and nothing of it is kept");
eq(await until(()=>T.ev("!!S.helpers[0].met")),true,"the one who trains sees that it was opened");await T.shot("t2_live");

/* ---- told -------------------------------------------------------------------------------- */
await C.tap("[data-tmtell]").catch(()=>{});if(!(await C.ev("L.telling()"))){await C.ev("(V.team={p:'people'},r.render())");await C.tap("[data-tmtell]");}
await T.tap('[data-sheet="tmopt"]');await T.tap("#sheet [data-tmtell]");eq(await until(()=>DB.prepare("SELECT COUNT(*) AS n FROM subs").get().n===2),true,"both phones asked to be told");await T.p.evaluate(async()=>{(await import("/js/ui/actions.js")).closeSheet();});await wait(500);await C.shot("c2_people");

/* ---- live -------------------------------------------------------------------------------- */
await T.ev("(V.team=null,V.tab='train',ac.startDay(S.programs[0].days[0].id),S.active.warm=1,r.render())");await wait(300);
const t0=Date.now();eq(await until(async()=>new RegExp(AR?"يتمرّن الآن":"Training now").test(await C.text())),true,"training now, on the coach's page");const lag=Date.now()-t0;await C.shot("c3_now");
await T.p.fill("#in_w","40").catch(()=>{});await T.p.fill("#in_r","8");await T.tap("[data-logset]");
eq(await until(()=>C.ev("(L.nowOf(S.people[0])||{}).d===1")),true,"set by set");console.log("  seen after "+lag+" ms");
eq(told.length,0,"and nobody is told of a set");
await C.ev("(V.team={p:'person',id:S.people[0].id},r.render())");await C.shot("c4_set");
await T.ev("(S.active=null,V.tab='profile',V.team={p:'mine'},st.saveDB(),r.render())");
eq(await until(()=>C.ev("!L.nowOf(S.people[0])")),true,"finished: no longer training now");

/* ---- a suggestion, and its answer ----------------------------------------------------------- */
const more=async(n=3)=>{await C.ev("(S.people[0].asmOk=1e13,V.team={p:'person',id:S.people[0].id,v:'plan'},r.render())");await C.tap('[data-tmed$="|kcal"]');for(let i=0;i<n;i++)await C.tap('[data-tmstep="kcal|1"]');return C.ev("V.team.d.kcal");};
let want=await more();eq(await C.p.$$eval("#sheet [data-tmout]",a=>a.map(b=>b.dataset.do||"")),["1",""],"two ways: change it, or suggest it");await C.shot("c5_change");await C.tap('#sheet [data-tmout]:not([data-do])');
eq(await until(()=>T.ev("!!S.helpers[0].wait&&S.helpers[0].wait.ch[0].now")),true,"suggested: it waits on their phone");const k0=await T.ev("S.goals.kcal");eq(k0<want,true,"and changes nothing");await wait(400);await T.shot("t3_suggest");
eq(told.map(u=>u.split("/").pop()),["omar"],"and they are told");
await T.tap("[data-tmtake]");eq(await T.ev("S.goals.kcal"),want,"accepted");
eq(await until(async()=>new RegExp(AR?"قُبل|وافق":"Accepted").test(await C.text())),true,"the coach sees the answer");await C.shot("c6_yes");
eq([told.length,told[1].split("/").pop(),await C.ev("(S.people[0].q||[]).length")],[2,"sara",0],"and is told; nothing is left waiting");
eq(await C.p.$$eval("#app .tm-stick",a=>a.length),0,"nor is what was accepted offered to be sent again");

/* ---- changed, not suggested (5.30) ------------------------------------------------------------------- */
await T.ev("(V.team=null,V.tab='food',r.render())");const k1=want;want=await more(2);await C.tap('#sheet [data-do="1"]');
eq(await until(()=>T.ev("S.goals.kcal==="+want),24000,true),true,"changed: it is in their plan by itself");eq(await T.ev("[!!S.helpers[0].wait,S.helpers[0].did.l[0].f]"),[false,"kcal"],"with nothing to answer");
await T.ev("(V.tab='coach',r.render())");eq(await T.p.$$eval("#app .tm-nw",a=>a.length),1,"it is in the bell");await T.shot("t5_bell");await T.ev("(V.tab='profile',V.team={p:'mine'},r.render())");await T.p.waitForSelector("[data-tmundo]");await T.shot("t6_changed");
eq(await until(()=>C.ev("(S.people[0].up.t||{}).kcal==="+want+"&&S.people[0].up.ans.l.some(y=>y.at===S.people[0].done.at)")),true,"the coach sees that it is in");eq(await C.ev("!!S.people[0].own"),false,"and it is not taken for a change of their own");await C.shot("c10_done");
await T.tap("[data-tmundo]");eq(await T.ev("S.goals.kcal"),k1,"undone: as it was");eq(await until(async()=>new RegExp(AR?"تراجع عنه":"They undid it").test(await C.text())),true,"and the coach sees that");
/* Unsafe: never, whoever says so. */
await C.ev("(async()=>{const P=(await import('/js/engine/team.js')).packChanges,x=S.people[0],m=P([{f:'kcal',was:2000,now:850}],'','Sara',true);x.done={at:m.at,ch:[{f:'kcal',was:2000,now:850,n:''}]};L.post(x,m);})()");
eq(await until(()=>T.ev("!!S.helpers[0].did&&S.helpers[0].did.no&&S.helpers[0].did.no.length===1")),true,"850 kcal is refused on their phone");eq(await T.ev("S.goals.kcal"),k1,"and nothing changed");await T.shot("t7_refused");
eq(await until(async()=>new RegExp(AR?"غير آمن":"Not safe for them").test(await C.text())),true,"the coach is told why");await T.tap("[data-tmdidok]");
/* Not in the middle of a workout. */
await T.ev("(V.team=null,V.tab='train',ac.startDay(S.programs[0].days[0].id),r.render())");want=await more(1);await C.tap('#sheet [data-do="1"]');eq(await until(()=>T.ev("!!(S.helpers[0].dos&&S.helpers[0].dos.length)")),true,"it has come");await wait(2500);eq(await T.ev("S.goals.kcal"),k1,"and waits for the workout to end");
await T.ev("(S.active=null,V.tab='profile',V.team={p:'mine'},st.saveDB(),r.render())");eq(await until(()=>T.ev("S.goals.kcal==="+want)),true,"then it goes in");await T.tap("[data-tmdidok]");

/* ---- what hurts, what they change, what they write ---------------------------------------------------- */
await until(()=>C.ev("(S.people[0].up.t||{}).kcal==="+want));
await T.ev("(S.profile.limits=['shoulder'],S.sessions.unshift({id:'p1',date:new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10),dayName:'A',started:1,lastSet:1,entries:[{name:'Barbell Squat',pain:true,painArea:'knee',sets:[{w:60,r:5}]}]}),S.goals.p-=30,st.saveDB())");
eq(await until(()=>C.ev("!!S.people[0].own&&S.people[0].own.l[0].f==='p'&&S.people[0].up.sore[0]==='shoulder'")),true,"the coach learns what is sore, and what they changed themselves");
await C.tap("[data-tmown]");eq(await C.p.$$eval('#app [data-k="tmown"]',a=>a.length),0,"seen, and put away");await C.shot("c12_sore");
/* The chat (5.32): both ways, as it was written, read marks, and nothing typed is lost when words come in. */
const says=ph=>ph.p.$$eval("#app .tc-m",a=>a.map(e=>(e.classList.contains("me")?"me ":"")+e.querySelector("p").textContent));
await T.tap('#cfab [data-team^="chat:"]');await T.p.fill("#tm_say","My knee hurt today <b>x</b>");await T.tap("[data-tcsend]");eq(await T.p.inputValue("#tm_say"),"","sent, and the box is empty");
eq(await until(()=>C.p.$$eval("#app .tc-b.new",a=>a.length===1)),true,"the trainer has a dot on the chat");eq(await C.ev("(V.team=null,V.tab='coach',r.render(),document.querySelectorAll('#app [data-team^=\"chat:\"]').length)"),1,"and it is in the bell");
await C.tap('#app [data-team^="chat:"]');eq(await says(C),["My knee hurt today <b>x</b>"],"as they wrote it");eq(await C.p.$$eval("#app .tc-m b",a=>a.length),0,"and only as words");
await T.p.fill("#tm_say","still typ");await C.p.fill("#tm_say","Rest it today");await C.tap("[data-tcsend]");
eq(await until(async()=>(await says(T)).length===2),true,"the answer comes into the open chat");eq([await says(T),await T.p.inputValue("#tm_say")],[["me My knee hurt today <b>x</b>","Rest it today"],"still typ"],"beside what was written, and what is being typed stays");
eq(await until(()=>C.p.$$eval("#app .tc-m.me small",a=>/Seen|قُرئت/.test(a[a.length-1].textContent))),true,"the trainer sees that it was read");await C.shot("c11_chat");await T.shot("t8_chat");
await T.p.fill("#tm_say","");await C.ev("(V.team={p:'person',id:S.people[0].id,v:'now'},r.render())");await T.ev("(V.team={p:'mine'},r.render())");
/* The app's own coach does not argue with theirs. */
eq(await T.ev("(async()=>{const H=await import('/js/engine/head.js'),R=await import('/js/engine/role.js');H.headFresh(true);const a=H.headNow().queue.map(s=>s.id),had=!!R.ledBy();const d=S.helpers[0].dir;delete S.helpers[0].dir;H.headFresh(true);const b=H.headNow().queue.filter(s=>s.kind!=='info'&&s.kind!=='log').map(s=>s.id);S.helpers[0].dir=d;H.headFresh(true);return [had,b.length>0,a.filter(x=>/^(kcal|protein|vol|tg-|road|goal-|part:)/.test(x))];})()"),[true,true,[]],"with a coach, the app's own does not offer to change the plan");

/* ---- no connection ----------------------------------------------------------------------- */
await C.p.context().setOffline(true);await C.tap("[data-tctalk]");await C.p.fill("#tm_say","Well done");await C.tap("[data-tcsend]");await wait(500);eq(await C.ev("S.people[0].qs"),"msg","without a connection it waits");
await C.p.context().setOffline(false);eq(await until(()=>T.ev("S.helpers[0].log.some(y=>!y.m&&y.x==='Well done')")),true,"and goes by itself");

/* ---- what the server knows ------------------------------------------------------------------- */
const all=rows(),keyT=await T.ev("S.helpers[0].key");
eq([/Omar|Sara|Well done|knee|kcal|Press|Squat/.test(all),all.includes(keyT),/"data":"[A-Za-z0-9_-]+"/.test(all)],[false,false,true],"no name, no word, no figure, and not the key");

/* ---- three sent at once (security review, 29 Dec) ------------------------------------------------ */
await C.ev("(async()=>{const x=S.people[0],P=(await import('/js/engine/team.js')).packChanges;x.q=[];const c=[{f:'steps',was:8000,now:9000}];L.post(x,P(c,'first','Sara'));L.post(x,Object.assign(P(c,'second','Sara'),{at:Date.now()+5}));L.post(x,Object.assign(P(c,'third','Sara'),{at:Date.now()+9}));})()");
eq(await until(()=>T.ev("!!S.helpers[0].wait&&S.helpers[0].wait.note==='third'")),true,"the last of three sent at once is not lost");await T.ev("(V.team={p:'mine'},r.render())");await T.tap("[data-tmno]");
/* An old note is not "now". */
await T.ev("(S.active={id:'a',date:'2026-01-01',dayName:'A',started:Date.now(),entries:[{name:'Pushups',sets:[],planned:{sets:3}}]},V.logIdx=0,L.sendMine(S.helpers[0],true))");await until(()=>C.ev("!!L.nowOf(S.people[0])"));await T.ev("(S.active=null)");
await C.ev("(S.people[0].tt=0)");DB.exec("UPDATE slots SET at="+(Date.now()-3*36e5)+" WHERE slot='t'");await wait(4600);const nw=await C.ev("[S.people[0].tt>0,!!L.nowOf(S.people[0])]");eq(nw[1],false,"three hours old is not training now");

/* ---- stopped, without a connection ---------------------------------------------------------------- */
await T.ev("(V.team={p:'mine'},r.render())");await T.tap('[data-sheet="tmopt"]');await T.p.waitForSelector("#sheet .tm-sees");eq([await T.p.$$eval("#sheet [role=switch]",a=>a.length),await T.p.$eval("#sheet .tm-sees",e=>e.textContent.includes("Sara"))],[1,true],"one line says what the coach sees; the one switch is for notifications");await T.shot("t4_page");
await T.p.context().setOffline(true);await T.tap("#sheet [data-tmstop]");await T.tap("#sheet [data-confirmok]");await wait(700);eq([DB.prepare("SELECT COUNT(*) AS n FROM slots").get().n>0,await T.ev("!!localStorage.getItem('bunyan:stops')")],[true,true],"without a connection it is remembered");await T.p.context().setOffline(false);
eq(await until(()=>DB.prepare("SELECT COUNT(*) AS n FROM slots").get().n===0),true,"stopped: the server is empty of them");eq(await until(()=>T.ev("!localStorage.getItem('bunyan:stops')")),true,"and that is done");
eq(await until(()=>C.ev("!!S.people[0].gone&&!S.people[0].lv")),true,"and the coach is told so on the page");eq(told[told.length-1].split("/").pop(),"sara","and by a notification");eq(await C.ev("(V.team=null,V.tab='coach',r.render(),document.querySelectorAll('#app .tm-nw').length)"),1,"and in the bell");await C.shot("c9_bell");await C.tap("#app .tm-nw");eq(await C.ev("S.people[0].gone"),2,"which lets it go once it is read");await C.ev("(V.team={p:'person',id:S.people[0].id},r.render())");eq(await C.p.$$eval("#app [data-tmed],#app [data-tmfix],#app [data-tctalk]",a=>a.length),0,"with nothing more to send them");await C.shot("c7_stopped");

/* ---- invited by a coach, with a plan ----------------------------------------------------------- */
await C.ev("(V.team={p:'people'},r.render())");await C.tap("[data-tmadd2]");await C.p.fill("#tm_wn","Lina");await C.tap("[data-tmwhogo]");await C.p.waitForSelector('[data-tminvsend="share"]:not([disabled])');await C.shot("c8_invite");await C.tap('[data-tminvsend="share"]');
const inv=await C.sent(),l2=(/#j=\S+/.exec(inv)||[""])[0];eq([l2.length,inv.length<160],[25,true],"her invitation is a line and a link: "+inv.replace(/\n/g," / "));
const IOS="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const L=await phone("lina",{hash:l2,ua:IOS});eq(await L.p.$$eval("[data-tmlinkcopy]",a=>a.length),1,"in an iPhone's Safari: open it in the app, before anything is used up");await L.shot("l1_ios");
await L.tap("[data-tmlinkgo]");await L.p.waitForSelector('[data-tmjoin="1"]');await L.shot("l2_join");await L.tap('[data-tmjoin="1"]');eq(await L.ev("[!!V.assess,S.helpers.length,!!S.helpers[0].lv]"),[true,1,true],"accepted: the questions first");
/* A link pasted, as a message is. */
const P=await phone("paste");await P.tap('[data-sheet="welmore"]');await P.tap("[data-welinv]");await P.p.fill("#tm_txt",inv);await P.tap("[data-tmread]");eq(await until(()=>P.ev("V.team&&V.team.err==='used'")),true,"pasted, a link is read as a link; this one is used");
/* Someone removed before they opened their invitation: it opens nothing. */
await C.ev("(V.team={p:'people'},r.render())");await C.tap("[data-tmadd2]");await C.p.fill("#tm_wn","Nour");await C.tap("[data-tmwhogo]");await C.p.waitForSelector('[data-tminvsend="share"]:not([disabled])');await C.tap('[data-tminvsend="share"]');
const l3=(/#j=\S+/.exec(await C.sent())||[""])[0];await C.ev("ac.ACT.tmdrop('',S.people.filter(x=>x.name==='Nour')[0].id)");await wait(900);const G=await phone("nour",{hash:l3});eq(await until(()=>G.ev("!!(V.team&&V.team.err)")),true,"an invitation called back opens nothing");
/* Everything deleted, without a connection: everything, as soon as there is one. */
await C.p.context().setOffline(true);await C.ev("ac.ACT.wipe('DELETE')");await wait(500);await C.p.context().setOffline(false);eq(await until(()=>DB.prepare("SELECT COUNT(*) AS n FROM slots").get().n===0),true,"Delete everything empties the server too, even one begun without a connection");
eq(errs,[],"no errors on any phone");
console.log(pass+" passed, "+fail+" failed");await browser.close();H.srv.close();H.srv.closeAllConnections();process.exit(fail?1:0);
