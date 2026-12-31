/* Bunyan — the live workout
   A workout under way: starting and resuming, the warm-up and cool-down, how you feel,
   moving between exercises, logging sets and activities, rest, swapping and adding,
   pain, plates, notes, finishing and leaving. */
import {isReduced, ms, stillCopy} from "../motion.js";
import {featOn} from "../../engine/feat.js";
import * as W from "../workout.js";
import {lastWeight} from "../../engine/formulas.js";
import {t} from "../../i18n/dict.js";
import {dayRec, removeSession, S, saveDB, saveSession, sessionById, split} from "../../state.js";
import {avoids, limitsOf, standIn} from "../../engine/plan.js";
import {muscleOf} from "../../data/exercises.js";
import {toDisp} from "../../units.js";
import {setsIn} from "../../engine/logfix.js";
import {num, r1} from "../../util.js";
import {showRow} from "../worklist.js";
import {ACT, addLive, askConfirm, closeSheet, liveEntry, openSheet, startActivity, startEmpty, startDay, swapAlt, syncDraft, val} from "../actions.js";
import {enter as enterEx, fromOf, leave as leaveEx} from "../exswipe.js";
import {holding, startHold, stopHold} from "../hold.js";
import {pushNav, resetNav} from "../nav.js";
import {render} from "../render.js";
import {noteOf, endRest, keepAwake, tap, toast, V} from "../view.js";
import {warmShown} from "../views/warmup.js";
import {discardRun, effortRun, finishRun, pauseIt, resumeIt, saveRun, startRun} from "../run.js";
import {isActivity, outdoorOf} from "../../data/activities.js";
import {exName, outdoorName} from "../../i18n/exnames.js";
import {has, key, NEXT, on} from "./registry.js";

/* ---- leaving an active workout ------------------------------------------- */
/* One prompt, reached by every exit. nav.js routes the back arrow, Safari's edge
   swipe and the OS gesture through this same guard, so no control hardcodes a
   destination and none of them can behave differently from the others.

   The protocol: return true to cancel this back and take responsibility for it. The
   guard is handed the function that finishes the job and calls it once the user has
   chosen, so "Keep workout and exit" leaves exactly where the gesture was going.

   Leaving has not ended a session since Round 2 — the session is saved and resumable
   either way. The sheet is not there to prevent loss; it is there to say so, because
   a user who does not know their sets are safe will not risk the gesture. That is why
   keeping is the primary and discarding is the secondary, outlined rather than filled:
   the dangerous option should be reachable, not inviting. */
var leaveResume=null;
/* While the logger is the screen you are looking at, the back gesture is held off and
   the ✕ is the way out. Same condition as navGuard below, because it has to be the
   same screen: anywhere else in the app the gesture keeps working normally.

   Pure. canBack() consults it on every render to decide whether to draw a back arrow,
   so anything with a side effect here would fire on every repaint. */
function sessionLocked(){
  /* The workout itself, not its Resume card on the Training page ("hub"). */
  return !!(S.active&&V.tab==="train"&&V.train!=="hub"&&!V.sheet&&!V.coach);
}
/* A gesture answered by nothing at all reads as a frozen app, so it says what to do
   instead — once per workout, not per swipe, which would be its own annoyance. Only
   the session has anything to explain: a swipe at a tab root does nothing because
   there is nowhere to go, which needs no telling. */
var lockSaid=false;
function backBlocked(){
  if(!S.active){lockSaid=false;return;}         /* armed again for the next workout */
  if(!sessionLocked()||lockSaid)return;
  lockSaid=true;toast(t("Tap the close button to leave this workout."));
}

/* Live tracking's way out (a run, a walk, a ride, a hike), from its ✕ and from any back
   gesture while it is on screen: save it, throw it away, or carry on. */
function askEndRun(){
  askConfirm({title:t("End it here?"),icon:"leave",
    body:t("Save it to your training, or throw it away. Carry on and nothing changes."),
    cta:t("Finish and save"),act:"runfinish",cancel:t("Carry on"),
    alt:t("Discard it"),altact:"rundiscard",altbad:true});}
function navGuard(resume){
  /* Only when the workout is the thing you are actually looking at. vTrain() returns
     the logger for as long as a session is live, so "the Train tab" and "the workout"
     are the same screen and that is the whole condition. Without the tab test, every
     back gesture anywhere in the app — on Food, on Progress — would stop to ask about
     a workout the user is not currently in. */
  if(S.run&&!S.active&&V.tab==="train"){askEndRun();return true;}
  if(!S.active||V.tab!=="train"||V.train==="hub")return false;
  leaveResume=resume||null;
  askConfirm({title:t("Leave workout?"),icon:"leave",
    body:t("Your sets are saved. Pick up where you left off any time."),
    cta:t("Save and exit"),act:"leavekeep",mid:t("Finish workout"),midact:"leavefinish",cancel:t("Keep training"),
    alt:t("Discard workout"),altact:"leavediscard",altbad:true});
  return true;
}
/* Cancel needs no handler: closing the sheet without choosing leaves the session and
   the screen exactly as they were, which is what Cancel means.

   Both outcomes land on Home rather than calling the resume the gesture was carrying.
   That is not a shortcut — back inside Train resolves to a Train route, and a Train
   route with a live session renders the logger, so honouring the gesture's own
   destination would put the user straight back in the workout they just left. Home is
   also the screen that carries the Resume card, so leaving and returning are adjacent.
   The destination is decided here, once, for the arrow and the swipe alike. */
function leaveTo(tab){
  leaveResume=null;
  resetNav();V.tab=tab||"train";V.train=V.tab==="train"&&S.active?"hub":"days";render();window.scrollTo(0,0);
}

/* The ⌄ (owner, 20 Dec, from the other app): the workout drops down off the screen like
   a sheet put away, Training's page is under it, and the workout bar rises in above the
   dock (js/ui/wbar.js). One layer moves, straight down, with a solid ground so the page
   under it does not show through; reduced motion has none of it. */
var DROP_MS=320,RISE_MS=280;
function minimise(){
  var app=document.getElementById("app"),g=null;
  if(app&&app.animate&&!isReduced()){
    g=stillCopy(app,60);
    g.style.background="rgb(var(--bg-rgb))";g.style.minHeight=window.innerHeight+"px";
    g.style.boxShadow="var(--shadow-float)";g.style.willChange="transform";}
  V.wbRise=!!g;
  leaveTo("train");
  if(!g)return;
  var dy=Math.max(window.innerHeight,600),end=function(){if(g.parentNode)g.remove();};
  var a=g.animate([{transform:"translate3d(0,0,0)",opacity:1},{transform:"translate3d(0,"+dy+"px,0)",opacity:.6}],
    {duration:DROP_MS,easing:"cubic-bezier(.32,0,.67,0)"});
  a.onfinish=end;a.oncancel=end;setTimeout(end,DROP_MS+300);}
/* And back: the workout comes up from below, the way it went. */
function riseIn(){
  var app=document.getElementById("app");if(!app||!app.animate||isReduced())return;
  app.animate([{transform:"translate3d(0,48px,0)",opacity:0},{transform:"none",opacity:1}],{duration:RISE_MS,easing:"cubic-bezier(.2,.8,.2,1)"});}

/* What this module answers. app.js calls register() once, at boot, in the order
   the branches are tried in (see registry.js). */
/* The long press on a held set's Start: LONG_MS with the finger still, then the set is
   logged as typed and the click the lift brings is ignored. */
var LONG_MS=600,longT=0,longDone=0,longXY=null;
function longOff(){if(longT){clearTimeout(longT);longT=0;}}
if(typeof document!=="undefined"){
  document.addEventListener("pointerdown",function(ev){
    var b=ev.target.closest&&ev.target.closest("[data-holdgo]");longOff();if(!b)return;
    longXY=[ev.clientX,ev.clientY];
    longT=setTimeout(function(){longT=0;if(!S.active||S.active.hold)return;longDone=Date.now();W.logSet();},LONG_MS);},true);
  document.addEventListener("pointermove",function(ev){if(longT&&longXY&&Math.hypot(ev.clientX-longXY[0],ev.clientY-longXY[1])>10)longOff();},true);
  ["pointerup","pointercancel"].forEach(function(n){document.addEventListener(n,longOff,true);});}
function register(){
  ACT.leavekeep=function(){leaveTo("train");};
  /* The header's ⌄ (views/session.js): put away, saved, without a question. */
  key("sessmin",function(){if(!S.active)return;tap("light");minimise();return;});
  key("sessfinish",function(){if(!S.active)return;if(V.sheet==="sessmore")closeSheet();W.confirmFinish();return;});
  /* Finish → Discard workout, asked once, in red (owner, 20 Dec: off the ⋯ sheet). */
  var askDiscardW=function(){if(!S.active)return;if(V.sheet)closeSheet();
    askConfirm({title:t("Discard this workout?"),icon:"trash",danger:true,body:t("It won't be saved. This can't be undone."),
      cta:t("Discard workout"),act:"leavediscard",cancel:t("Cancel")});};
  key("sessdiscard",function(){askDiscardW();return;});
  /* From the Finish question's red line: that sheet closes first (runAct), then this one opens. */
  ACT.askdiscard=function(){setTimeout(askDiscardW,0);};
  /* Finishing early is the close button's choice too (owner, 27 Oct): its own question
     follows when sets are left (workout.js confirmFinish). */
  ACT.leavefinish=function(){leaveResume=null;setTimeout(function(){W.confirmFinish();},0);};
  /* Discarding ends the workout, so there is nothing to resume and no reason to leave
     Train: you stay on the Train hub, ready to pick another day. */
  ACT.leavediscard=function(){
    S.active=null;endRest();V.fresh=-1;
    keepAwake(false);saveDB();
    leaveTo("train");
  };
  on(function(D){return D.ready!==undefined&&S.active;},function(D){W.setReady(+D.ready);return;});
  on(function(D){return D.readyless&&S.active;},function(){if(V.sheet==="fwnotes")closeSheet();W.lighterDay();return;});
  /* How the amount of work felt, inside a training block. Tapping the chosen answer
     again takes it back. */
  key("sfeel",function(D){
    var sf=V.fin&&sessionById(V.fin.id);if(!sf)return;
    if(sf.feel===D.sfeel)delete sf.feel;else sf.feel=D.sfeel;
    saveSession(sf);render();return;});
  key("srpe",function(D){
    var sw9=V.fin&&sessionById(V.fin.id);if(!sw9)return;
    sw9.srpe=+D.srpe;    saveSession(sw9);render();return;});
  /* The finish page's duration, from its two wheels (lstats.js durSheet). */
  key("findurok",function(){var sf=V.fin&&sessionById(V.fin.id),h=document.querySelector('#sheet .whl[data-whl="h"]'),m=document.querySelector('#sheet .whl[data-whl="m"]');
    if(sf&&h&&m){var mins=num(h.getAttribute("data-at"))*60+num(m.getAttribute("data-at"));
      if(mins>0){sf.activeMs=mins*60000;saveSession(sf);V.fin.mins=mins;V.fin.secs=mins*60;}}
    closeSheet();render();return;});
  /* Thrown away after it was saved: taken out of the history, back to Training. */
  key("findiscard",function(){var id=V.fin&&V.fin.id;if(!id)return;
    askConfirm({title:t("Discard this workout?"),icon:"trash",danger:true,body:t("It won't be saved. This can't be undone."),
      cta:t("Discard workout"),act:"findiscard",cancel:t("Cancel")});return;});
  ACT.findiscard=function(){var id=V.fin&&V.fin.id;if(id)removeSession(id);V.fin=null;resetNav();V.tab="train";V.train="days";render();window.scrollTo(0,0);};
  /* The finish page's Done: Training, whose Today card now reads Done with the next session. */
  key("findone",function(){V.fin=null;V.cdDone={};resetNav();V.tab="train";V.train="days";render();window.scrollTo(0,0);return;});
  key("hurt",function(){openSheet("hurt");return;});
  /* Where it hurts (sheets.js hurt): the note for that area. */
  key("hurtarea",function(D){V.sd=Object.assign({},V.sd||{},{area:(V.sd||{}).area===D.hurtarea?null:D.hurtarea});render();return;});
  /* The plan steered away from it: the area joins the profile's limits, and each exercise
     in the program that loads it is swapped for the closest stand-in that does not, with
     Undo. What has no stand-in stays, and is said. */
  key("hurtavoid",function(D){var area=D.hurtavoid,sp=split();if(!sp)return;
    var before={programs:JSON.parse(JSON.stringify(S.programs)),limits:((S.profile||{}).limits||[]).slice()};
    var lim=S.profile.limits=(S.profile.limits||[]);if(lim.indexOf(area)<0)lim.push(area);
    var all=limitsOf(S.profile),taken={},n=0,kept=0;
    sp.days.forEach(function(d){d.ex.forEach(function(e){taken[e.name]=1;});});
    sp.days.forEach(function(d){d.ex.forEach(function(e){
      if(isActivity(e.name)||!avoids(e.name,[area]))return;
      var to=standIn(e.name,S.gear,all,taken);
      if(to){taken[to]=1;e.name=to;e.muscle=muscleOf(to);delete e.exId;n++;}else kept++;});});
    saveDB();render();
    toast(t(n?(kept?"Plan steered away from it: {n} swapped, {k} with no stand-in kept.":"Plan steered away from it: {n} swapped."):"Nothing in your plan loads it. New plans will keep away from it too.")
      .replace("{n}",n).replace("{k}",kept),function(){S.programs=before.programs;S.profile.limits=before.limits;saveDB();render();});return;});
  key("hurtdo",function(D){W.flagPain(D.hurtdo);return;});
  /* A past day trained without the app: which day of the program, then the workout. */
  key("explain",function(D){openSheet("explain",{k:D.explain});return;});
  /* The past day the open sheet is about ("pastlog", then "acts" from it), or null. */
  function sheetDay(){return (V.sheet==="pastlog"||V.sheet==="acts")&&V.sd&&V.sd.date||null;}
  key("logpast",function(D){
    if(S.active){toast(t("Finish or save the workout in progress first."));return;}
    openSheet("pastlog",{date:D.logpast});return;});
  key("pastday",function(D){if(S.active){toast(t("Finish or save the workout in progress first."));return;}var pp=String(D.pastday).split("|");closeSheet();pushNav();startDay(pp[1],pp[0]);return;});
  /* Start asks how you feel first, in a sheet (WP-3: it was a question above the first
     set): an answer, or Skip, starts the workout. A workout already open is left as it was. */
  key("startday",function(D){if(V.sheet==="another"){V.sheet=null;V.sd=null;}
    /* Simple mode starts at once: no question first. */
    if(!S.active&&featOn("ready")){openSheet("ready",{day:D.startday});return;}
    pushNav();startDay(D.startday);return;});
  has("readygo",function(D){var id=V.sd&&V.sd.day,v=Math.max(0,Math.min(5,Math.round(+D.readygo||0)));
    V.sheet=null;V.sd=null;if(!id)return;
    pushNav();startDay(id);
    if(S.active&&!S.active.past){S.active.ready=v;syncDraft();saveDB();render();}
    return;});
  /* From another tab the page's own entrance is left out: the rise is the one movement
     (owner, 21 Dec: from Coach it "bounces and jumps a little"). */
  has("continue",function(){var min=V.tab==="train"&&V.train==="hub"||!!document.querySelector("#wbar .wbar");if(min)V.tswiped=true;W.resume();if(min)riseIn();return;});
  /* Moving between exercises: the segments, the arrows either side of them, and the
     list from the title all slide the new one in from the side it lies on. */
  /* The warm-up: done, skipped, brought back from the ⋯ menu; its ticks and timers,
     and the cool-down's on the complete sheet. */
  on(function(D){return D.wugo||D.wuskip;},function(D){if(S.active){S.active.warm=D.wugo?1:0;stopHold();
    if(D.wugo){W.queueRamp();syncDraft();}saveDB();window.scrollTo(0,0);render();}return;});
  has("wutick",function(D){var wa=S.active;if(wa){wa.wuDone=wa.wuDone||{};
    var on=!wa.wuDone[D.wutick];
    if(on)wa.wuDone[D.wutick]=1;else delete wa.wuDone[D.wutick];saveDB();
    /* That line only: the rest of the page stays as it is, and the tick is drawn in. */
    document.querySelectorAll(".fw-mt[data-wutick]").forEach(function(b){if(b.dataset.wutick!==D.wutick)return;
      b.setAttribute("aria-pressed",on?"true":"false");b.parentNode.classList.toggle("did",on);});
    }
    return;});
  has("cdtick",function(D){V.cdDone=V.cdDone||{};
    var con=!V.cdDone[D.cdtick];if(con)V.cdDone[D.cdtick]=1;else delete V.cdDone[D.cdtick];
    document.querySelectorAll(".cd [data-cdtick]").forEach(function(b){if(b.dataset.cdtick!==D.cdtick)return;b.setAttribute("aria-pressed",con?"true":"false");b.parentNode.classList.toggle("did",con);});return;});
  key("hold",function(D){var hk=D.hold,hn=D.holdn;
    if(holding(hk)){stopHold();render();return;}
    startHold(hk,+D.secs||30,D.side==="1",function(){
      if(hk.indexOf("cd")===0){V.cdDone=V.cdDone||{};V.cdDone[hn]=1;}
      else if(S.active){S.active.wuDone=S.active.wuDone||{};S.active.wuDone[hn]=1;saveDB();}
      render();});
    return;});
  on(function(D){return (D.jump!==undefined||D.exnav!==undefined||D.jumpl!==undefined)&&S.active&&warmShown(S.active);},function(){
    S.active.warm=S.active.warm==="open"?1:0;stopHold();return NEXT;});
  has("jump",function(D){var jF=+D.jump-V.logIdx,o=jF?leaveEx():null;W.jumpTo(+D.jump);if(jF)enterEx(fromOf(jF),o);return;});
  has("exnav",function(D){var nS=+D.exnav,nT=V.logIdx+nS;if(S.active&&nT>=0&&nT<S.active.entries.length){var o=leaveEx();W.jumpTo(nT);enterEx(fromOf(nS),o);}return;});
  has("exlist",function(){openSheet("exlist");return;});
  has("jumpl",function(D){closeSheet();if(+D.jumpl===V.logIdx)showRow(V.logIdx);else W.jumpTo(+D.jumpl);return;});
  /* The two views of the workout (js/ui/worklist.js): the one picked is kept for this
     workout and for the next. What is typed or counting carries on. */
  key("wkview",function(D){var a=S.active;if(!a)return;
    if(V.sheet){V.sheet=null;V.sd=null;}
    a.view=S.prefs.wkview=D.wkview==="list"?"list":"focus";V.lvShut=false;saveDB();render();
    if(a.view==="list")showRow(V.logIdx);else window.scrollTo(0,0);return;});
  /* An exercise in the list: opened, or the open one folded away. */
  has("lvopen",function(D){var i=+D.lvopen;if(!S.active)return;
    if(i===V.logIdx){V.lvShut=!V.lvShut;render();}else W.jumpTo(i);return;});
  /* Its ⋯: the workout's own menu, about that exercise. */
  has("lvmore",function(D){var i=+D.lvmore;if(!S.active)return;
    if(i!==V.logIdx)W.jumpTo(i);openSheet("sessmore");return;});
  key("startempty",function(){if(S.active||S.run)return;var dy=sheetDay();V.sheet=null;V.sd=null;pushNav();startEmpty(dy);window.scrollTo(0,0);return;});
  key("stp",function(D){
    var id=D.stp,d1=parseFloat(D.d);
    /* With no weight known the weigh-in is typed (js/ui/sheets.js): +/- has nothing to
       step from until it is, rather than starting from someone else's weight. */
    var bw0=lastWeight()||num(S.profile.weight);
    if(id==="bw"&&V.draft.bw==null&&!bw0){var bwf=document.getElementById("in_bw");if(bwf)bwf.focus();return;}
    var cur=id==="bw"?(V.draft.bw!=null?V.draft.bw:toDisp(bw0))
           :id==="st"?(V.draft.st!=null?V.draft.st:(dayRec().steps||0))
           :id==="gw"?(V.draft.gw!=null?V.draft.gw:toDisp(num(S.profile.goalW)||bw0)):V.draft[id];
    var min=id==="w"?0:id==="rpe"?1:id==="st"?0:1;
    var max=id==="rpe"?10:1e6;
    V.draft[id]=Math.min(max,Math.max(min,r1(num(cur)+d1)));
    /* A sheet's one number (weigh-in, steps): only the field changes, no redraw (owner,
       20 Dec: with the keypad up, + redrew the sheet and the keypad dropped). */
    var sf=(id==="bw"||id==="st"||id==="gw")&&document.getElementById("in_"+id);
    if(sf){sf.value=String(V.draft[id]);return;}
    render();return;});
  /* The set card's RPE chips: tapping the chosen one again takes it back, since how a
     set felt is the lifter's to say or leave out. */
  key("rpe",function(D){V.draft.rpe=V.draft.rpe===+D.rpe?null:+D.rpe;render();return;});
  /* How hard a logged set was, written to that set; the question leaves in place. */
  /* The RPE question put away unanswered: Log set takes its place again. */
  has("rpeskip",function(D){V.rpeSkip={x:V.logIdx,i:+D.rpeskip};render();return;});
  key("rpeset",function(D){var pr=String(D.rpeset).split(":"),e=S.active&&S.active.entries[V.logIdx],x=e&&e.sets[+pr[0]];
    if(!x||V.rpeOut)return;x.rpe=+pr[1];S.active.lastSet=S.active.lastSet||Date.now();saveDB();
    /* The chosen number held a moment, then the card fades where it was while what is
       below glides up into its place (js/ui/motion.js glideCards); views/session.js
       vRpeAsk draws it till then. */
    var out=V.rpeOut={x:V.logIdx,i:+pr[0],v:+pr[1],go:false};render();
    setTimeout(function(){if(V.rpeOut!==out)return;V.rpeOut=null;render();},ms("comp")+150);
    return;});
  key("sstep",function(D){W.stepDraft(D.sstep,+D.d<0?-1:1);return;});
  key("addwu",function(){W.addWarmup();return;});
  key("undolog",function(){W.undoLogged();return;});
  /* A circle of the one-exercise view: that set's own sheet. */
  has("fwset",function(D){V.askDel=null;openSheet("fwset",{i:+D.fwset});return;});
  /* What is done to a set from its sheet closes it first. */
  function offSet(){if(V.sheet==="fwset")closeSheet();}
  has("delok",function(D){offSet();W.deleteSet(+D.delok);return;});
  key("delno",function(){W.cancelDelete();return;});
  key("actint",function(D){V.draft.rpe=+D.actint;render();return;});
  key("logact",function(){W.logBout();return;});
  /* Live tracking (js/ui/run.js). */
  ACT.runfinish=function(){finishRun(render);};
  ACT.runresume=function(){resumeIt();render();};
  key("runrpe",function(D){effortRun(D.runrpe);render();return;});
  ACT.rundiscard=function(){discardRun();render();toast(t("Discarded."));};
  key("run",function(D){
    if(D.run==="pause"){pauseIt();render();return;}
    if(D.run==="resume"){resumeIt();render();return;}
    if(D.run==="finish"){finishRun(render);return;}
    if(D.run==="save"){saveRun();return;}
    if(D.run==="leave"){askEndRun();return;}
    return;});
  key("activ",function(){V.actIv=true;render();var ivf=document.getElementById("in_ivn");if(ivf)ivf.focus();return;});
  /* An outdoor activity from Log cardio (a run, a walk, a ride, a hike: js/data/
     activities.js OUTDOOR): tracked live, or logged after the fact. This is the only
     way into live tracking. During a workout it is logged into it, as any activity is. */
  ACT.runlive=function(){if(S.active||S.run)return;resetNav();V.tab="train";V.train="days";startRun(V.runAct);render();window.scrollTo(0,0);};
  ACT.runlog=function(){startActivity(V.runAct||"Running");};
  key("quickact",function(D){
    var dy=sheetDay(),o=dy?null:outdoorOf(D.quickact);
    if(o&&!S.active&&!S.run){
      V.runAct=D.quickact;
      askConfirm({title:outdoorName(D.quickact),icon:"route",
        body:t(o.read==="speed"?"Track it live with your phone's GPS: the route on a map, the distance, your speed and the time. Or log one you have already done."
          :"Track it live with your phone's GPS: the route on a map, the distance, your pace and the time. Or log one you have already done."),
        cta:t("Track it live"),act:"runlive",alt:t("Log one I've done"),altact:"runlog"});
      return;}
    V.sheet=null;V.sd=null;if(dy)pushNav();startActivity(D.quickact,dy);return;});
  key("actsheet",function(){var dy=sheetDay();if(dy)openSheet("acts",{date:dy});else openSheet("acts");return;});
  key("another",function(){if(S.active)return;openSheet("another");return;});
  key("logset",function(){W.logSet();return;});
  /* A held set (views/session.js vLogControl): Start counts in the button, a tap while it
     counts logs the seconds held. A long press on Start logs the target without the
     timer, for someone who timed it on the gym's clock (said once in the page guide). */
  key("holdgo",function(){if(longDone&&Date.now()-longDone<800){longDone=0;return;}W.holdStart();return;});
  key("holdset",function(){W.holdEnd(false);return;});
  has("delset",function(D){var i=+D.delset,e=S.active&&S.active.entries[V.logIdx];if(e&&i>=e.sets.length)offSet();W.removeRow(i);return;});
  has("unlog",function(D){offSet();W.unlogSet(+D.unlog);return;});
  /* A step on a set's own numbers, in its sheet: one done is corrected, one to come starts from it. */
  key("setstp",function(D){
    var a=D.setstp.split("|"),i=+a[0],k=a[1],e=S.active&&S.active.entries[V.logIdx],f=document.getElementById("se_"+k);if(!e||!f)return;
    var v=Math.max(k==="r"?1:0,Math.round((num(f.value)+(+a[2]))*100)/100);f.value=v;
    if(i<e.sets.length)W.editLoggedSet(i,k,v);else W.planRow(+f.dataset.prei,k,String(v),f);return;});
  key("addrow",function(){W.addRow();return;});
  key("rest",function(D){W.restControl(D.rest);return;});
  /* The rest wheel's Done (js/ui/lstats.js): this exercise rests what is in the middle of
     the wheel, from its next set, for this workout. */
  key("restset",function(){var a=S.active,e=a&&a.entries[V.logIdx],w=document.querySelector('#sheet .whl[data-whl="rest"]');
    if(e&&w){var it=w.children[num(w.getAttribute("data-at"))];if(it){e.restSet=num(it.getAttribute("data-v"));saveDB();syncDraft();}}
    closeSheet();render();return;});
  /* The machine is taken (js/ui/sheets.js "busy"): another one in its place for today, with the sets and
     reps that were left; or this one after the next. Both with Undo. */
  key("busy",function(){if(!S.active)return;openSheet("busy");return;});
  function liveDo(fn,msg){
    var was=JSON.stringify(S.active),i0=V.logIdx;fn(S.active);S.active.idx=V.logIdx;endRest();V.fresh=-1;saveDB();if(V.sheet)closeSheet();syncDraft();render();
    var id=S.active.id,n=setsIn(S.active);
    toast(msg,function(){if(!S.active||S.active.id!==id)return;
      /* A set logged since is kept: only the order goes back, or nothing. */
      if(setsIn(S.active)!==n){var w=JSON.parse(was).entries.map(function(e){return e.name;}),cur=S.active.entries;
        if(cur.map(function(e){return e.name;}).sort().join("|")!==w.slice().sort().join("|")){toast(t("You have logged sets since, so it stays as it is."));return;}
        var at=cur[V.logIdx];cur.sort(function(x,y){return w.indexOf(x.name)-w.indexOf(y.name);});V.logIdx=S.active.idx=Math.max(0,cur.indexOf(at));saveDB();syncDraft();render();return;}
      S.active=JSON.parse(was);V.logIdx=i0;S.active.idx=i0;saveDB();syncDraft();render();});}
  key("busyto",function(D){
    var a=S.active,cur=a&&a.entries[V.logIdx];if(!cur)return;
    liveDo(function(x){var i=V.logIdx,c=x.entries[i],n=c.sets.length,f=liveEntry(D.busyto,c);
      f.planned=JSON.parse(JSON.stringify(c.planned||f.planned));delete f.planned.tempo;f.rest=c.rest;f.swapFor=c.swapFor||c.name;f.swapWhy="busy";
      /* Sets done stay where they were done; the new one takes the rest. */
      if(n){f.planned.sets=Math.max(1,num(c.planned&&c.planned.sets)-n);c.planned.sets=n;x.entries.splice(i+1,0,f);V.logIdx=i+1;}
      else{f.grp=c.grp||null;x.entries[i]=f;}},t("{b} instead of {a}, today only.").replace("{b}",exName(D.busyto)).replace("{a}",exName(cur.name)));return;});
  key("busylater",function(){
    var a=S.active,i=V.logIdx,cur=a&&a.entries[i];if(!cur||i>=a.entries.length-1)return;
    liveDo(function(x){var g=x.entries[i+1].grp,k=i+1;while(g&&k+1<x.entries.length&&x.entries[k+1].grp===g)k++;
      x.entries.splice(k,0,x.entries.splice(i,1)[0]);V.logIdx=i;},t("{ex} comes after the next one.").replace("{ex}",exName(cur.name)));return;});
  key("swap",function(){
    var eS=S.active.entries[V.logIdx];
    V.exm=W.pickMuscle(eS&&eS.name);V.exe="All";V.exq="";
    openSheet("exercise",{swaplive:true,like:eS?eS.name:null});return;});
  /* The next exercise slides in as a swipe brings it (owner, 3 Nov: every move animated);
     the workout ending is its own screen. */
  key("nextex",function(){if(V.sheet==="sessmore")closeSheet();var was=V.logIdx,o=leaveEx();W.nextExercise();if(S.active&&V.logIdx!==was)enterEx(fromOf(V.logIdx-was),o);return;});
  /* From ⋯: the menu goes first, so Undo or the question is what is left on screen. */
  key("rmlive",function(){if(V.sheet==="sessmore")closeSheet();W.removeExercise();return;});
  /* Added to this workout only: the picker starts from the whole library. */
  key("addlive",function(){V.exm="All";V.exe="All";V.exq="";openSheet("exercise",{addlive:true,pick:[]});return;});
  key("addpicked",function(){var l=V.sd&&V.sd.pick||[];if(!S.active||!l.length)return;addLive(l.slice());return;});
  has("sessmore",function(){openSheet("sessmore");return;});
  key("finish",function(){W.confirmFinish();return;});
  has("discard",function(){W.askDiscard();return;});
  /* The plan's other choice for this exercise, before anything is logged on it. */
  on(function(D){return D.swapalt&&S.active;},function(){var ea=S.active.entries[V.logIdx];if(!ea||!ea.alt||ea.sets.length)return;if(V.sheet==="fwnotes")closeSheet();
    swapAlt(ea.alt,V.logIdx,ea.name);return;});
  key("plates",function(){openSheet("plates");return;});
  has("bar",function(D){S.prefs.bar=+D.bar;saveDB();render();return;});
  key("note",function(){openSheet("note");return;});
  key("savenote",function(){
    var o=noteOf();if(o){o.notes=val("snote");saveDB();}
    closeSheet();render();toast(t("Note saved."));return;});}

export {backBlocked, navGuard, register, sessionLocked};
