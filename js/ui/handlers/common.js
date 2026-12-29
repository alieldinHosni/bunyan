/* Bunyan — what the tap handlers share
   Helpers more than one handler module (or the app's wiring) needs: going to a Coach
   section, closing a sheet that may hold unsaved typing, the builder being edited, and
   the like. Each is used as it was in app.js; only its home changed. */
import {teamLib} from "../views/profile.js";
import {kitGrown} from "../../data/gearart.js";
import {isActivity} from "../../data/activities.js";
import {exerciseLibraryReady, loadExDB, reconcileExercises} from "../../data/exercises.js";
import {importName, ownSlots} from "../../engine/meals.js";
import {headNow} from "../../engine/head.js";
import {readInBody} from "../../engine/inbody.js";
import {retarget} from "../../engine/retarget.js";
import {adoptLibrary, convertDbLoads, fixBodyweightLogs} from "../../engine/logfix.js";
import {decodePlan} from "../../engine/planshare.js";
import {t} from "../../i18n/dict.js";
import {exName} from "../../i18n/exnames.js";
import {CUR, dayOf, editSplit, S, saveDB, saveSession} from "../../state.js";
import {toKg} from "../../units.js";
import {num, r1, uid} from "../../util.js";
import {askConfirm, closeSheet, openSheet, val} from "../actions.js";
import {pushNav, resetNav} from "../nav.js";
import {fromEl, land} from "../chatmotion.js";
import {render} from "../render.js";
import {toast, V} from "../view.js";
import {langReady, loadChat} from "../chatload.js";
import {loadFoods} from "../../engine/nutrition.js";
import {toEnd} from "../coachfab.js";
import {run as runSmart} from "../smartcoach.js";
import {withIds} from "../views/timport.js";
import {dispatchTap} from "./registry.js";
import {clearRead} from "../liveread.js";
import {remindDays} from "../youpage.js";

/* The exercise open in the edit sheet, and the one place its numbers are bounded:
   at least one set and one rep, the range never inverted, rest in whole seconds. */
function editedEx(){
  var d=dayOf(V.dayId);if(!d||V.sheet!=="editex"||!V.sd)return null;
  return d.ex.filter(function(x){return x.id===V.sd.id;})[0]||null;}
function setExField(e,k,v){
  if(k==="km"&&String(v).trim()===""){e.km=0;return;}
  v=parseFloat(v);if(!isFinite(v))return;
  if(k==="sets")e.sets=Math.max(1,Math.min(20,Math.round(v)));
  else if(k==="rest")e.rest=Math.max(0,Math.min(900,Math.round(v)));
  else if(k==="lo"){e.lo=Math.max(1,Math.min(100,Math.round(v)));if(e.hi<e.lo)e.hi=e.lo;}
  else if(k==="hi"){e.hi=Math.max(1,Math.min(100,Math.round(v)));if(e.lo>e.hi)e.lo=e.hi;}
  else if(k==="min"){e.min=Math.max(1,Math.min(1440,Math.round(v)));}
  else if(k==="km"){e.km=Math.max(0,Math.min(500,r1(v)));}
  if(isActivity(e.name)){e.sets=1;e.rest=0;}}
/* A new query or filter shows its results from the top: the list scrolls on its own
   inside a search sheet, and would otherwise stay wherever the last one was left. */
function topOfResults(){var sb=document.querySelector(".srch-body");if(sb)sb.scrollTop=0;}
/* A superset is a run of neighbours sharing a group id. After a row is removed or
   moved, a run can be split in two or left with one member: each separate run gets
   its own id, and a lone member stops being a superset. */
function tidyGroups(list){
  var ended={};
  for(var i=0;i<list.length;i++){
    var g=list[i].grp;if(!g)continue;
    if(i>0&&list[i-1].grp===g)continue;
    var e=i;while(e+1<list.length&&list[e+1].grp===g)e++;
    var id=ended[g]?"g"+uid():g;ended[g]=1;
    for(var k=i;k<=e;k++)list[k].grp=e>i?id:null;
    i=e;}}
/* A weekday's reminder changed and kept (js/ui/youpage.js). */
function keepRemind(wd,f){
  var x=remindDays().filter(function(d){return d.wd===wd;})[0];if(!x)return;
  var v={on:x.on,at:x.at};f(v);S.prefs.remind=Object.assign({},S.prefs.remind||{});S.prefs.remind[wd]=v;saveDB();}
/* A reminder's time, from its field (fields.js onChange). */
function remindAt(wd,at){if(/^\d\d:\d\d$/.test(at))keepRemind(wd,function(x){x.at=at;});}
/* Words to the phone's share sheet, or the clipboard where there is none. */
function shareText(line,done){
  if(navigator.share){navigator.share({title:"BUNYAN",text:line}).then(function(){if(done)done();},function(){});return;}
  /* writeText rejects asynchronously — a plain try/catch around it catches nothing,
     so a blocked clipboard answered the tap with silence. */
  var wrote=null;
  try{wrote=navigator.clipboard&&navigator.clipboard.writeText(line);}catch(e){}
  if(wrote&&wrote.then)
    wrote.then(function(){toast(t("Copied. Paste it wherever you like."));if(done)done();},
               function(){toast(t("Sharing is not available here."));});
  else toast(t("Sharing is not available here."));}
/* The program a builder control acts on: the one open in the builder, or the active
   one when Coach → Training → My program shows it inline. */
function builderId(){
  if(V.tab!=="train")return null;
  if(V.train==="builder")return V.previewId;
  if(V.train==="plan"&&(V.tplan||"program")==="program")return S.activeProgram;
  return null;}
/* Drag and the arrow keys both land here: a day in the split builder, or an
   exercise in a day. */
function moveRow(id,to){
  /* Today's workout, from its list (exlist sheet): the exercise on screen stays on screen. */
  if(V.sheet==="exlist"&&S.active&&/^le\d+$/.test(id)){
    var en=S.active.entries,li=+id.slice(2),cur=en[V.logIdx];
    to=Math.max(0,Math.min(en.length-1,to));
    if(!en[li]||to===li)return;
    en.splice(to,0,en.splice(li,1)[0]);tidyGroups(en);
    V.logIdx=Math.max(0,en.indexOf(cur));S.active.idx=V.logIdx;saveDB();render();return;}
  if(V.tab==="food"&&V.reorder==="ms"){
    var sl=ownSlots(),k0=sl.findIndex(function(x){return x.id===id;});
    to=Math.max(0,Math.min(sl.length-1,to));
    if(k0<0||to===k0)return;
    sl.splice(to,0,sl.splice(k0,1)[0]);saveDB();render();return;}
  if(builderId()){
    var sp=editSplit(builderId());if(!sp)return;
    var k=sp.days.findIndex(function(x){return x.id===id;});
    to=Math.max(0,Math.min(sp.days.length-1,to));
    if(k<0||to===k)return;
    sp.days.splice(to,0,sp.days.splice(k,1)[0]);saveDB();render();
    if(V.sheet==="planschedule")toast(t("Day moved"),function(){
      var pos=sp.days.findIndex(d=>d.id===id);
      if(pos<0)return;
      sp.days.splice(k,0,sp.days.splice(pos,1)[0]);saveDB();render();});
    return;}
  moveDayEx(id,to);}
function moveDayEx(id,to){
  var d=dayOf(V.dayId);if(!d)return;
  var i=d.ex.findIndex(function(x){return x.id===id;});
  to=Math.max(0,Math.min(d.ex.length-1,to));
  if(i<0||to===i)return;
  d.ex.splice(to,0,d.ex.splice(i,1)[0]);
  tidyGroups(d.ex);saveDB();render();}
/* A PDF's supplement table says when each one is taken; that rides on the plan's
   supplement items as a note. Matched by name, the table's order as the fallback. */
function withNotes(pp){
  var su=V.psupps||[];if(!su.length)return pp;
  pp.forEach(function(m){
    if(!/^supplements?$/i.test(String(m.name||"").trim()))return;
    m.items.forEach(function(it,i){
      var nm=String(it.n||"").toLowerCase();
      var hit=su.filter(function(x){return nm.indexOf(String(x.name).toLowerCase())>-1;})[0]
        ||su.filter(function(x){return nm.indexOf(String(x.name).toLowerCase().split(/\s+/)[0])>-1;})[0]||su[i];
      if(hit)it.note=[hit.when,hit.note].filter(Boolean).join(" \u00b7 ");});});
  return pp;}
/* ---- reading and saving an imported program ------------------------------------ */
/* Pages from a PDF, or pasted text, into the draft the import screen shows. */
function readTraining(src){
  V.tierr="";V.tibusy=false;
  /* The reader comes when a program does (4.87): it is no part of the start. */
  var lib=import("../../engine/splitparse.js").catch(function(){return null;});
  loadExDB(function(){lib.then(function(m){
    var r=null;
    try{r=m.readSplit(src);}catch(e){r=null;}
    if(!r||!r.days.length){V.tp=null;
      V.tierr="No training days or exercises were found in that file. If it is a meal plan, import it under Food.";
      render();return;}
    /* Read: the sheet goes and the draft opens one step in from the plan page. */
    V.tp=withIds(r);V.sheet=null;V.sd=null;
    if(V.tab!=="train"||V.train!=="import"){pushNav();V.tab="train";V.train="import";}
    render();window.scrollTo(0,0);});});}
/* The question typed into the chat, asked; and the newest question brought into view
   with its answer under it. */
function chatSend(){
  var el=document.getElementById("chatq"),q=el?String(el.value||"").trim():"";
  if(!q){if(el)el.focus();return;}
  /* Emptied before the render: the field is kept across renders, value and all, and a
     question that stayed in the box after its answer read as not yet sent. */
  var from=fromEl(el);
  el.value="";clearRead();
  sendText(q,from,"");}
/* A request sent as if typed: from the box, or from an answer's button that asks for
   something (data-chatsay), shown as that button's words. */
function sendText(q,from,shown){
  Promise.all([loadChat().then(function(c){return c.mindReady().then(function(){return c;});}),langReady(q)]).then(function(r){var c=r[0];loadFoods(function(){
    var m=c.ask(q);if(m&&!m.tap&&shown)m.q=shown;
    /* "yes" or "no" to a change waiting for a tap: that tap. */
    if(m&&m.tap){dispatchTap(m.tap,document.createElement("button"),{},{typingAsk:false});return;}
    /* Something to do at once: it runs, and its row says it was done. */
    if(m&&m.ag&&m.ag.run&&m.ag.s==="confirm"){saveDB();render();land(from);toEnd();
      dispatchTap({agrun:String(m.at)},document.createElement("button"),{},{typingAsk:false});return;}
    saveDB();render();land(from);toEnd();
    /* No rule for it: the smart coach writes the answer into its row. */
    if(m&&m.pending)runSmart(m,saveDB,function(){render();toEnd();});});});}
function chatEnd(){
  requestAnimationFrame(function(){
    var qs=document.querySelectorAll(".chat-q"),q=qs[qs.length-1];
    if(q)window.scrollTo(0,Math.max(0,q.getBoundingClientRect().top+window.pageYOffset-72));});}
/* A plan, reviewed or built by the coach, as the day's meals: the four named ones by
   their names, the rest numbered, each with its foods and whatever is still to find. */
function slotsFrom(pp){
  var used={};
  return pp.map(function(m,i){
    var x={};
    /* Renamed on the review screen: its own meal, by that name. */
    if(m.custom){x.id="m_"+uid();x.name=m.custom;}
    else if(m.named&&!used[m.named]){x.id=m.named;used[m.named]=1;}
    else{x.id="m_"+uid();var nm=importName(m,i);
      /* A numbered meal out of place (Meal 3 after a snack) keeps its number by name. */
      if(m.named||(!m.n&&m.name)||(m.n&&m.n!==i+1))x.name=nm;}
    if(m.items.length)x.plan=m.items;
    if(m.todo&&m.todo.length)x.todo=m.todo;
    return x;});}
/* A week of days (engine/mealplan.js buildMealWeek): the slots by the day it was looked at on, each with every
   weekday's foods; the one plan an older app reads is that day's. */
function slotsFromWeek(week,wd){
  return slotsFrom(week[wd]).map(function(x,i){x.week={};x.plan=x.plan||[];
    Object.keys(week).forEach(function(w){x.week[w]=JSON.parse(JSON.stringify((week[w][i]||{items:[]}).items));});return x;});}
/* Coach, at a section and the view inside it: a change of place, so a fresh trail. */
/* The places planning lives (owner, 3 Nov: the Coach hub restructured). area:
     "train"  Training's plan page: sub "program" (default), "programs" or "exercises"
     "food"   Food's plan page: sub "plan" (default), "targets" or "foods"
     "ai"     the Coach page
   From anywhere: the tab's own page first, then the plan page one step in, so back
   lands on Training or Food, never somewhere unrelated. */
function toPlan(area,sub){
  if(V.sheet)closeSheet();
  resetNav();V.meal=null;V.smeal=null;V.pslot=null;V.pimport=false;V.chat=false;V.assess=false;V.pcheck=false;V.fplan=null;V.train="days";
  if(area==="train"||area==="food"){
    V.tab=area;pushNav();
    if(area==="train"){V.train="plan";V.tplan=sub||"program";}
    else V.fplan=sub||"plan";}
  else V.tab="coach";
  render();window.scrollTo(0,0);}
/* After a plan is used, say what the check found, one tap from the details. */
/* What the plan check has that the head (js/engine/head.js) keeps: one it has put away
   (a lighter week due holds back "add sets", one calorie voice) is not counted. */
function pcKeptN(){return headNow().queue.filter(function(x){return x.source==="plancheck";}).length;}
function pcAfter(){
  if(!pcKeptN())return;
  /* Counted when it shows, not when the plan was used: fixes made in between count. */
  setTimeout(function(){
    var n=pcKeptN();if(!n||V.pcheck)return;
    toast(t(n===1?"Plan check: 1 thing to look at":"Plan check: {n} things to look at").replace("{n}",n),
      function(){toPlan("ai");},t("Show me"));},5600);}
/* A plan another Bunyan user shared: what it holds, or why not, in the Add a shared plan
   sheet. From Settings, and from either Copy in screen when what was pasted is one
   (owner, 3 Nov: "Copy in a plan should also work … when some other Bunyan user has
   shared his split with me"). */
var SHARED=/BNY[01]\.[A-Za-z0-9_-]{8,}/;
function isShared(text){return SHARED.test(String(text||""));}
/* A plan copied in has been read: the sheet goes and the plan opens as a page to check,
   one step in from the meal plan (views/food.js vImport). */
function toReview(){
  V.pibusy=false;
  /* Nothing to check: say so where the text is, so it can be fixed there. */
  if(!(V.pparse&&V.pparse.length)&&!(V.ptargets&&Object.keys(V.ptargets).length)){
    render();toast(t("No meals or foods were found in that text."));return;}
  V.sheet=null;V.sd=null;
  if(!V.pimport){pushNav();V.tab="food";V.pimport=true;V.pgen=null;V.pweek=null;}
  render();window.scrollTo(0,0);}
function readPlan(text){
  if(/BNT[01]\./.test(String(text||""))){import("../team.js").then(function(m){m.register();if(V.sheet)closeSheet();pushNav();V.pset=false;V.tab="profile";V.team={p:"mine"};teamLib(function(){m.readTeam(text);});});return;}
  decodePlan(text).then(function(g){
    if(!g){openSheet("recvplan",{text:text,err:1});return;}
    openSheet("recvplan",{got:g,done:{}});});}
/* ---- closing a sheet ------------------------------------------------------ */
/* Most sheets show what is already stored, so closing them costs nothing. The ones
   holding typed input that has not been saved anywhere ask first. */
var MF=["mf_n","mf_s","mf_k","mf_p","mf_c","mf_f"];
function sheetDirty(){
  if(V.sheet!=="manual")return false;
  return !!(V.sd&&V.sd.ph)||MF.some(function(id){var el=document.getElementById(id);
    return el&&String(el.value).trim()!=="";});
}
/* Every way out of a sheet goes through here: the ✕, a tap outside, a drag down and
   Escape. One of them skipping the check would make the guard pointless. */
function requestCloseSheet(){
  if(sheetDirty()){
    askConfirm({title:t("Discard what you typed?"),icon:"trash",
      body:t("This food has not been added to your log yet."),
      cta:t("Discard"),act:"dropsheet",
      back:{name:val("mf_n"),s:val("mf_s"),k:val("mf_k"),p:val("mf_p"),c:val("mf_c"),f:val("mf_f"),
            meal:(V.sd&&V.sd.meal)||"",bc:(V.sd&&V.sd.bc)||"",ph:(V.sd&&V.sd.ph)||undefined}});
    return;}
  closeSheet();
}

/* Targets the old formula made, rebuilt on the current one (js/engine/retarget.js), once
   per profile: at start-up, on a profile switch and after a restore. Said once, with
   Undo, since the day's numbers move. Undo puts the old ones back on the profile they
   came from, and only there. */
function retargetNow(){
  var r=retarget(S);
  if(!r)return;
  saveDB();
  if(!r.changed)return;
  var s0=S,before=r.before;
  setTimeout(function(){
    if(S!==s0)return;
    toast(t("Your daily targets now fit you better: your age, your weight and whether you train."),
      function(){if(S!==s0)return;Object.assign(S.goals,before);saveDB();render();});},1200);}
/* Reconcile only once both the real library and the current profile are available.
   Shared by boot and the library's explicit retry. */
function applyExReconcile(){
  var r=reconcileExercises(S);
  if(r.plansChanged)saveDB();
  r.changedSessions.forEach(function(s){saveSession(s);});
}
/* Body-weight sets logged with the body weight as the weight (js/engine/logfix.js),
   read back as body weight, once per profile, when the history and the exercise
   library are both in (app.js calls it once the history has loaded; a profile switch
   and a restore after theirs). Each changed session is saved where history is kept.
   Said, with Undo, when anything changed. */
var logsReady=new WeakSet();
function fixLogsNow(retry){
  var state=S;
  /* The ordinary callers run after storage has arrived. A library retry may be
     pressed sooner; leave the one-time repair to that storage callback in that case. */
  if(retry&&!logsReady.has(state))return;
  if(!retry)logsReady.add(state);
  loadExDB(function(){
    /* A fallback catalogue must not mark a one-time history migration complete. */
    if(S!==state||!exerciseLibraryReady())return;
    adoptLibNow();
    var f=fixBodyweightLogs(S);if(!f)return;
    f.sessions.forEach(function(s){saveSession(s);});
    saveDB();if(!f.changed)return;
    render();
    var prof=CUR;
    setTimeout(function(){if(CUR!==prof)return;
      toast(t(f.changed===1?"1 body-weight set logged with your body weight as the weight now reads as body weight.":"{n} body-weight sets logged with your body weight as the weight now read as body weight.").replace("{n}",f.changed),
        function(){if(CUR!==prof)return;f.undo(S).forEach(function(s){saveSession(s);});saveDB();render();});},2600);});}
/* Own exercises the library has after all become the library's (js/engine/logfix.js
   adoptLibrary), said once with their names and Undo. Runs with fixLogsNow, so on every
   load: a name the library learns later is adopted then. */
function adoptLibNow(){
  /* A list of equipment chosen before some items became several (js/data/gearart.js SPLIT). */
  if(S.kit&&!(S.kitV>=2)){S.kit=kitGrown(S.kit);S.kitV=2;saveDB();}
  var a=adoptLibrary(S);if(!a.names.length)return;
  a.sessions.forEach(function(s){saveSession(s);});saveDB();render();
  var prof=CUR,list=a.names.map(function(p){return exName(p[1]);}).join(", ");
  setTimeout(function(){if(CUR!==prof)return;
    toast(t(a.names.length===1?"1 exercise of your own is the library's now, with its picture and how-to: {list}.":"{n} exercises of your own are the library's now, with their pictures and how-to: {list}.")
      .replace("{n}",a.names.length).replace("{list}",list),
      function(){if(CUR!==prof)return;a.undo(S).forEach(function(s){saveSession(s);});saveDB();render();});},3200);}
/* How dumbbells are entered, per hand or both together, with the logged history
   converted to match (js/engine/logfix.js convertDbLoads). Said, with Undo, when any
   set changed. */
function setDbLoad(to,quiet){
  var from=S.prefs.dbLoad==="total"?"total":"hand";if(to===from)return;
  var c=convertDbLoads(S,to);
  c.sessions.forEach(function(s){saveSession(s);});
  saveDB();render();
  if(c.changed&&!quiet)toast(t(to==="total"?"{n} dumbbell sets now read as both dumbbells together.":"{n} dumbbell sets now read as one dumbbell.").replace("{n}",c.changed),
    function(){setDbLoad(from,true);});}
/* Functions a handler module lends the coach's actions (js/ui/handlers/actions.js),
   set when it registers: the actions run what the screens run without the handler
   modules importing each other. */
var LENT={};
/* The text copied off the sheet, read: what was found fills the fields, the rest stay
   as typed, and the sheet says how many it found. */
function ibRead(text){
  var got=readInBody(text),n=Object.keys(got).length;
  if(!n){toast(t("No InBody figures found in that text. Copy the numbers with their labels."));return;}
  var cur=Object.assign({},(V.sd&&V.sd.ib)||{});
  ["date","weight","pbf","smm","fatkg","vfl","ibmr","tbw","score"].forEach(function(k){var f=document.getElementById("ib_"+k);if(f&&f.value!=="")cur[k]=k==="date"?f.value:(k==="weight"||k==="smm"||k==="fatkg"?toKg(num(f.value)):num(f.value));});
  openSheet("inbody",{img:V.sd&&V.sd.img,ib:Object.assign(cur,got)});
  toast(t(n===1?"Read 1 figure. Check it against your sheet.":"Read {n} figures. Check them against your sheet.").replace("{n}",n));}
/* The sheet's photo, read on the phone (js/engine/ocr.js): its text goes where a pasted
   copy would and is read the same way. Only the status line changes while it reads; a
   newer photo, or the sheet closed, drops an older reading. */
var OCR=0;
function ibStatus(txt,pct){var el=document.getElementById("ibOcr");if(!el)return;
  el.hidden=!txt;el.querySelector(".ib-stl").textContent=txt||"";el.querySelector(".ib-stn").textContent=pct!=null?pct+"%":"";}
function ibPhoto(file){
  var my=++OCR,img=V.sd&&V.sd.img;
  ibStatus(t("Reading the photo…"),0);
  /* Loaded with the first photo, not at launch (3.81). */
  import("../../engine/ocr.js").then(function(m){return m.readPhoto(file,function(p){if(my===OCR)ibStatus(t("Reading the photo…"),Math.round(p*100));});}).then(function(txt){
    if(my!==OCR||V.sheet!=="inbody"||(V.sd&&V.sd.img)!==img)return;
    /* What the person pasted or typed meanwhile is theirs: the photo's text goes in
       only where the box is still empty, and is read only when it holds figures. */
    var f=document.getElementById("ib_text");
    if(f&&f.value.trim())return;
    if(f)f.value=txt;
    if(Object.keys(readInBody(txt)).length){ibRead(txt);return;}
    ibStatus(t("No InBody figures found on the photo. Copy its text and paste it below."));ibOpenPaste();
  },function(){if(my===OCR&&V.sheet==="inbody"){ibStatus(t("The photo couldn't be read on this phone. Copy its text and paste it below."));ibOpenPaste();}});}
/* The folded paste box, opened when the photo could not give the figures. */
function ibOpenPaste(){var d=document.getElementById("ibPaste");if(d)d.open=true;}
export {applyExReconcile, keepRemind, remindAt, shareText, toReview, builderId, chatEnd, chatSend, editedEx, fixLogsNow, ibPhoto, ibRead, isShared, LENT, MF, moveDayEx, moveRow, pcAfter, readPlan, readTraining, requestCloseSheet, retargetNow, sendText, setDbLoad, setExField, sheetDirty, slotsFrom, slotsFromWeek, tidyGroups, toPlan, topOfResults, withNotes};
