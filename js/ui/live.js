/* Bunyan — following along: when things go and come (5.29; js/engine/room.js locks and carries them)
   Loaded only where there is a server (data/cloud.js) and someone to follow or be followed by.

   A person who trains: what their coach may see goes a few seconds after it changes, and as the app is put away; what
   they train now goes with it, set by set. A coach: the people they help are looked at every few seconds while their
   pages are open, once a minute otherwise. Without a connection it waits, and nothing is lost: what goes is always how
   things are now, and what a coach sent stays here until it has gone.

   Kept on the pair: lv (it is live), at the coach's: tt (the last note read), q (what was sent and is not answered),
   qs (not gone yet, and what the other phone is told); at the other's: ct, told, fl (what the coach was told of), met. */
import {addLog, sayOut, words, ownChanges, cleanChanges, cleanNow, cleanUpdate, joined, packUpdate, weekOf} from "../engine/team.js";
import {canLive, flushStops, leave, look, pushKey, tellMe, toStop} from "../engine/room.js";
import {CUR, S, dataRev, saveDB} from "../state.js";
import {rd, wr} from "../util.js";
import {rowsFor} from "./views/session.js";
import {V} from "./view.js";
import {render} from "./render.js";

var WAIT=1500,NEAR=4000,FAR=6e4,OPEN=2e4,BEAT=8*6e4,ON=false,PAIRS={},LAST=0,BUSY=false,SENDING={};
function helpers(){return Array.isArray(S.helpers)?S.helpers:[];}
function people(){return Array.isArray(S.people)?S.people:[];}
/* What is known of a pair only while the app is open. */
function mem(x){var k=CUR+":"+x.id;return PAIRS[k]=PAIRS[k]||{};}
/* What they train now, on the coach's phone: only while it is fresh. */
function nowOf(x){var m=mem(x);return m.now&&Date.now()-m.at<25*6e4?m.now:null;}
function seenAt(x){return mem(x).at||0;}

/* ---- going ------------------------------------------------------------------------------------- */
function trainingNow(){
  var a=S.active;if(!a||a.past||!(a.entries||[]).length)return null;
  var e=a.entries[V.logIdx]||a.entries[0],done=function(y){return y.sets.filter(function(s){return !s.wu;}).length;},d=0,n=0;
  a.entries.forEach(function(y){var k=done(y);d+=k;n+=Math.max(k,rowsFor(y));});
  return {n:a.dayName||"",e:e.name,i:done(e),of:Math.max(done(e),rowsFor(e)),d:d,t:n,s:+a.started||0};}
function mine(h){return {k:"st",v:1,u:packUpdate(h.see,h.may,h.ans,h),now:h.see.indexOf("train")>=0?trainingNow():null};}
function sumOf(o){var u=Object.assign({},o.u);delete u.at;return JSON.stringify([u,o.now]);}
/* now: as the app is put away, without the few seconds' wait. */
function sendMine(h,now){
  var m=mem(h),r=dataRev()+"|"+V.logIdx,t=Date.now();if(SENDING[h.id])return Promise.resolve();
  if(m.rev!==r){m.rev=r;m.since=t;}
  if(m.done===r&&!(S.active&&t-m.at>BEAT))return Promise.resolve();
  if(!now&&(t-m.since<WAIT||m.failed&&t-m.failed<FAR/2))return Promise.resolve();
  var o=mine(h),s=sumOf(o);if(s===m.sum&&!(S.active&&t-m.at>BEAT)){m.done=r;return Promise.resolve();}
  /* What the coach is told of: an answer, or something new worth a look. */
  var fl=weekOf(cleanUpdate(JSON.parse(JSON.stringify(o.u)))||o.u).flags.filter(function(f){return f.sev>1;}).map(function(f){return f.k;}),was=h.fl||[],
    an=h.an||0,mineL=sayOut(h),wrote=mineL.length?mineL[mineL.length-1].at:0,asm=o.u.asm?o.u.asm.at:0,say=asm&&asm!==h.asmTold?"done":!h.told&&h.told!==0?"join":wrote>(h.saidAt||0)?"say":an!==h.told?"ans":fl.some(function(k){return was.indexOf(k)<0;})?"need":"";
  var who=CUR;SENDING[h.id]=1;
  return leave(h.key,"t",o,say).then(function(){
    if(CUR!==who)return;m.done=r;m.sum=s;m.at=t;m.failed=0;h.sentAt=t;
    if(h.told!==an||fl.join()!==was.join()||say){h.told=an;h.fl=fl;h.saidAt=wrote;h.asmTold=asm;var still=dataRev()+"|"+V.logIdx===r;saveDB();/* What was written meanwhile still has to go. */if(still)m.rev=m.done=dataRev()+"|"+V.logIdx;}},
    function(e){if(CUR!==who)return;if(e&&e.code==="gone")over(h);else m.failed=t;}).then(function(){delete SENDING[h.id];});}
/* What the coach sent and is not answered yet, all of it, so one that was missed is not lost. */
function sendTheirs(x){
  var m=mem(x),q=x.q,say=x.qs,who=CUR;if(!say||SENDING[x.id]||m.failed&&Date.now()-m.failed<FAR/2)return Promise.resolve(!say);SENDING[x.id]=1;var go=m.go;
  /* Gone only if nothing was added or answered while it was on its way: the list is always a new one then. */
  return leave(x.key,"c",{k:"q",v:1,l:q||[],say:sayOut(x),rd:x.rdTo||0},say==="-"?"":say).then(function(){m.failed=0;if(CUR===who&&x.q===q&&x.qs===say&&m.go===go){delete x.qs;saveDB();}return true;},
    function(e){if(CUR===who){if(e&&e.code==="gone")over(x);else m.failed=Date.now();}return false;}).then(function(ok){delete SENDING[x.id];return ok;});}
/* msg: as packChanges makes it. → whether it has gone; if not, it goes by itself later. */
function post(x,msg){
  x.q=(x.q||[]).concat(msg).slice(-10);x.qs=msg.do?"chg":msg.ch.length?"sug":"msg";mem(x).failed=0;saveDB();return sendTheirs(x);}
/* Words in the chat (js/ui/teamtalk.js), already in its log. */
function tellTalk(x){if(x.see)return sendMine(x,true);x.qs=x.qs&&x.qs!=="-"?x.qs:"msg";mem(x).failed=0;mem(x).go=(mem(x).go||0)+1;saveDB();return sendTheirs(x);}
/* The place is made, with nothing in it: before an invitation goes, so this phone can be told when it is accepted. */
function openRoom(x){if(!x.q)x.q=[];if(!x.qs)x.qs="-";return sendTheirs(x);}
function over(x){delete x.lv;delete x.qs;x.gone=1;saveDB();paint();}

/* ---- coming ------------------------------------------------------------------------------------- */
/* What a coach changed goes in here (js/ui/team.js applyDos), as soon as it can: not in the middle of a workout. */
function settle(){if((S.helpers||[]).some(function(h){return h.dos&&h.dos.length;}))import("./team.js").then(function(m){m.applyDos();}).catch(function(){});}
function isDone(h,at){return !!h.ans&&((h.ans.at||[]).indexOf(at)>=0||(h.ans.l||[]).some(function(y){return y.at===at;}));}
/* What they changed themselves since the update before, kept until the coach has seen it. */
function noteOwn(x,u){
  if(!x.up)return;var m={};[x.sent,x.done].forEach(function(s){if(s)s.ch.forEach(function(c){m[c.f]=Math.max(m[c.f]||0,s.at);});});
  /* What was just put in, or undone, is the coach's own change answered: the answer says it, once. */
  var was=(x.up.ans||{}).l||[];((u.ans||{}).l||[]).forEach(function(y){var p=was.find(function(z){return z.at===y.at;});if(p&&p.un===y.un)return;y.f.concat(p?p.f:[],x.done&&x.done.at===y.at?x.done.ch.map(function(c){return c.f;}):[]).forEach(function(f){m[f]=Infinity;});});
  var l=ownChanges(x.up,u,m);if(!l.length)return;
  x.own={at:Date.now(),l:((x.own||{}).l||[]).filter(function(y){return !l.some(function(z){return z.f===y.f;});}).concat(l)};}
function paint(){
  if(V.tab==="profile"&&V.team&&V.team.p==="chat"){import("./teamtalk.js").then(function(m){m.freshen();}).catch(function(){});return;}
  var a=document.activeElement,team=V.tab==="profile"&&V.team||V.tab==="coach"||V.tab==="train";
  if(team&&!V.sheet&&!V.assess&&!(a&&/^(INPUT|TEXTAREA)$/.test(a.tagName)))render();}
function gotTheirs(x,r){
  var o=r.o,u=o&&o.k==="st"&&cleanUpdate(o.u),m=mem(x),ch=false;x.tt=r.at;
  /* When it was left there, not when it was read: a workout of yesterday is not now. */
  m.at=Math.min(Date.now(),r.at);m.now=cleanNow(o&&o.now);
  if(u){addLog(x,u.say);if(u.rd)x.rdBy=u.rd;}
  if(u&&(!x.up||u.at>x.up.at)){noteOwn(x,u);x.up=u;x.at=Date.now();if(u.name&&u.name!=="Me")x.name=x.name||u.name;ch=true;}
  if(u&&u.ans&&(x.q||[]).length){var q=x.q.filter(function(y){return u.ans.at.indexOf(y.at)<0&&!u.ans.l.some(function(z){return z.at===y.at;})&&Date.now()-y.at<14*864e5;});if(q.length!==x.q.length)x.q=q;}
  return ch;}
function gotMine(h,r){
  var o=r.o,l=o&&o.k==="q"&&Array.isArray(o.l)?o.l.slice(-10):[],n=0;h.ct=r.at;if(!h.met){h.met=1;}
  l.forEach(function(y){
    var c=cleanChanges(y);if(!c)return;if(!h.may)c.ch=[];if(!c.ch.length&&!c.note)return;
    if(c.note)addLog(h,[{at:c.at,x:c.note}],0,!!c.ch.length);
    if(!c.ch.length)return;
    if(c.at<=(h.seen||0)||h.wait&&(h.wait.at>=c.at||(h.wait.ats||[]).indexOf(c.at)>=0))return;
    if(isDone(h,c.at))return;
    if(c.do){h.dos=(h.dos||[]).filter(function(z){return z.at!==c.at;}).concat(c).slice(-10);n++;return;}
    /* Suggested before a change of theirs that is in already: overtaken. */
    if(c.ch.length){c.ch=c.ch.filter(function(z){return !((h.dof||{})[z.f]>=c.at);});if(!c.ch.length)return;}
    h.wait=joined(h.wait,c);n++;});
  if(o&&o.k==="q"){addLog(h,words(o.say));var rdb=+o.rd;if(rdb>0)h.rdBy=rdb;}
  return n;}
/* → a promise, when what is new is in. */
function lookNow(){
  if(BUSY||!canLive())return Promise.resolve();
  var P=people().filter(function(x){return x.lv;}),H=helpers().filter(function(x){return x.lv;}),who=CUR;if(!P.length&&!H.length)return Promise.resolve();
  BUSY=true;LAST=Date.now();
  return look(P.map(function(x){return {key:x.key,slot:"t",since:x.tt||0};}).concat(H.map(function(h){return {key:h.key,slot:"c",since:h.ct||0};}))).then(function(l){
    if(CUR!==who||!l.length)return;
    l.forEach(function(r){
      var x=P.filter(function(y){return y.key===r.key;})[0],h=H.filter(function(y){return y.key===r.key;})[0];
      if(r.gone){if(x||h)over(x||h);return;}
      if(r.bad){if(x)x.tt=r.at;if(h)h.ct=r.at;return;}
      if(x)gotTheirs(x,r);if(h)gotMine(h,r);});
    saveDB();paint();settle();}).catch(function(){}).then(function(){BUSY=false;});}

/* ---- told on this phone ----------------------------------------------------------------------------- */
function tellKey(){return "bunyan:tell:"+CUR;}
function canTell(){return canLive()&&"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;}
function telling(){return canTell()&&Notification.permission==="granted"&&!!(rd(tellKey(),null)||{}).on;}
function subNow(make){
  return navigator.serviceWorker.ready.then(function(reg){return reg.pushManager.getSubscription().then(function(s){
    return s||!make?s:pushKey().then(function(k){
      var b=atob(k.replace(/-/g,"+").replace(/_/g,"/")),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);
      return reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:a});});});});}
function plain(s){var j=s.toJSON();return {endpoint:j.endpoint,p256dh:j.keys.p256dh.replace(/=+$/,""),auth:j.keys.auth.replace(/=+$/,""),lang:S.prefs.lang==="ar"?"ar":"en"};}
/* Every pair that has not been told of this phone yet. */
function enrol(){
  var st=rd(tellKey(),null);if(!st||!st.on||!telling())return Promise.resolve();
  var tag=function(x){return x.id+(S.prefs.lang==="ar"?"a":"e");},l=people().map(function(x){return [x,"c"];}).concat(helpers().map(function(h){return [h,"t"];})).filter(function(p){return p[0].lv&&!p[0].qs&&(st.l||[]).indexOf(tag(p[0]))<0;});
  if(!l.length)return Promise.resolve();
  return subNow(true).then(function(s){var o=plain(s);return Promise.all(l.map(function(p){return tellMe(p[0].key,p[1],o).then(function(){return tag(p[0]);},function(){return "";});}));}).then(function(d){
    st=rd(tellKey(),{})||{};if(!st.on)return;st.l=(st.l||[]).concat(d.filter(Boolean)).slice(-200);wr(tellKey(),st);}).catch(function(){});}
/* Asked for in the tap itself: a phone only asks then. → "on", "no" or "off" */
function setTell(on){
  if(!on){
    wr(tellKey(),{on:0});
    return subNow(false).then(function(s){if(!s)return;var o=plain(s);
      return Promise.all(people().map(function(x){return x.lv&&tellMe(x.key,"c",o,true).catch(function(){});}).concat(helpers().map(function(h){return h.lv&&tellMe(h.key,"t",o,true).catch(function(){});})));}).then(function(){return "off";},function(){return "off";});}
  return Promise.resolve(Notification.requestPermission()).then(function(p){if(p!=="granted")return "no";wr(tellKey(),{on:1,l:[]});return enrol().then(function(){return "on";});});}

/* ---- when -------------------------------------------------------------------------------------------- */
function tick(now){
  if(!canLive()||!S.onboarded&&!people().length)return;
  if(now||Date.now()-LAST>=FAR)flushStops();
  settle();
  helpers().forEach(function(h){if(h.lv)sendMine(h,now);});
  people().forEach(function(x){if(x.lv&&x.qs)sendTheirs(x);});
  var near=V.tab==="profile"&&V.team;if(!document.hidden&&Date.now()-LAST>=(near?NEAR:OPEN))lookNow().then(enrol);}
function initLive(){
  if(ON||!canLive())return;ON=true;
  setInterval(function(){if(!document.hidden)tick();},1000);
  document.addEventListener("visibilitychange",function(){if(document.hidden)tick(true);else{LAST=0;tick();}});
  window.addEventListener("online",function(){LAST=0;flushStops();Object.keys(PAIRS).forEach(function(k){PAIRS[k].failed=0;});tick();});
  tick();}

/* Stopped here: its place is emptied, and an invitation not opened yet called back (js/engine/room.js STOPS). */
function endPair(x){if(x&&(x.lv||x.lk))toStop([x]);}

export {tellTalk, isDone, noteOwn, endPair, canTell, initLive, lookNow, nowOf, openRoom, post, seenAt, sendMine, setTell, telling, trainingNow};
