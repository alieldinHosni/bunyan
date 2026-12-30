/* Bunyan — the pages of someone who helps you, and of the people you help (4.81)
   The rules and the messages are js/engine/team.js. V.team says which page: {p}
     mine     who can see my progress, sending an update, stopping
     people   the people I help
     person   one of them: how it goes in a line, what is worth a look and the way to mend it, the
              week a day at a time, weight, and their plan, each line of it changed where it stands
     paste    a message they sent, read
   What a coach suggests waits on Personal trainer (S.helpers[].wait) until it is answered, and is in the bell.
   Its sheets: tmfix (ways to mend one thing), tmed (one line of the plan), tmsend, tmsay, tminv.
   Loaded when one of them opens (views/profile.js), with its taps. */
import {t, tl} from "../i18n/dict.js";
import {CUR, S, addProgram, curProfile, dataRev, makeProgram, saveDB, split} from "../state.js";
import {esc, fmtN, num, pretty, shortd, today, uid} from "../util.js";
import {isoWeekday, wdName} from "../engine/schedule.js";
import {fmtW} from "../units.js";
import {plannedDays} from "../engine/stats.js";
import {exName, planName} from "../i18n/exnames.js";
import {foodName, loadFoods} from "../engine/nutrition.js";
import {GOALS, GOAL_ORDER, goalOf} from "../data/goals.js";
import {EXDB, LIB, addMine, exIdOf, loadExDB} from "../data/exercises.js";
import {slotsOf, packPlan, planSummary} from "../engine/planshare.js";
import {mealSlots} from "../engine/meals.js";
import {diffMeals, diffProg} from "../engine/plandiff.js";
import {rebase} from "../engine/drift.js";
import {joined, bare, cleanInvite, packInvite, cleanChanges, cleanUpdate, daysApart, fixesOf, mealSig, newPair, nowOf, packChanges, packUpdate, seal, stripOf, unseal, weekOf, weigh} from "../engine/team.js";
import {whyNoCut} from "../data/goals.js";
import {who} from "../engine/formulas.js";
import {WHOCUT} from "../engine/conditions.js";
import {backArrow, cameFrom, goBack, pushNav} from "./nav.js";
import {glyph} from "./glyphs.js";
import {goBtn, fi} from "./plate.js";
import {hb} from "./haptic.js";
import {SHEETS, seg, toast, V} from "./view.js";
import {render} from "./render.js";
import {dropSpace, leave, openStudio, spaceOf, register as studioTaps, studioHome, studioTag, working} from "./studio.js";
import {draftFrom, nextStep} from "./views/assess.js";
import {askConfirm, ACT, closeSheet, openSheet} from "./actions.js";
import {has, key} from "./handlers/registry.js";
import {bar as planBar, clashCard, diffOf, inside, register as planTaps, sayDiff, settle, syncBar, vEating, vTraining} from "./trainerplan.js";
import {addLog, freshOf} from "../engine/team.js";
import {isTrainer, ledBy} from "../engine/role.js";
import {usesFood, usesTrain} from "../engine/feat.js";
import {register as assistant, weekWords} from "./trainer.js";
import {clearBox, grow, pairOf, put, seen, toEnd, vAnswers, vChat, wrote} from "./teamtalk.js";
import {canLive, doneInvite, invite, openInvite, rnd, tokenIn} from "../engine/room.js";
import {isDone, noteOwn, canTell, endPair, initLive, lookNow, nowOf as doingNow, openRoom, post, sendMine, setTell, tellTalk, telling} from "./live.js";
import {rd, wr} from "../util.js";

function helpers(){return Array.isArray(S.helpers)?S.helpers:(S.helpers=[]);}
function people(){return Array.isArray(S.people)?S.people:(S.people=[]);}
function byId(l,id){return l.filter(function(x){return x.id===id;})[0]||null;}
function fill(s,o){Object.keys(o||{}).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
/* Was and now, pointing the way the line is read. */
function ARR(){return S.prefs.lang==="ar"?" ← ":" → ";}
/* A weight: the figure on its own, its unit after it, whichever way the line is read. */
function wt(v){var a=fmtW(v).split(" ");return n(a[0])+(a[1]?' '+esc(a.slice(1).join(" ")):'');}
function n(x){return '<span class="num">'+esc(x)+'</span>';}
function ago(d){var k=daysApart(d,today());return k<=0?t("today"):k===1?t("yesterday"):fill(t("{n} days ago"),{n:k});}
function dayOfAt(at){var d=new Date(at);return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2);}
function top(title,sub,act){return '<div class="dhead fs-top">'+backArrow()+'<div class="fs-top-t"><h1 class="dhead-t">'+esc(title)+'</h1>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</div>'+(act||'<i></i>')+'</div>';}
function topAct(attr,icon,label){return '<button class="icobtn" '+attr+' aria-label="'+esc(label)+'">'+glyph(icon)+'</button>';}
function sw(attr,on,name,sub){return '<button class="srow" '+attr+' role="switch" aria-checked="'+on+'"><span class="srow-t"><span class="srow-n">'+esc(name)+'</span>'+(sub?'<span class="srow-s">'+esc(sub)+'</span>':'')+'</span><span class="tgl'+(on?' on':'')+'" aria-hidden="true"><i></i></span></button>';}
function face(name){return '<span class="tm-f" aria-hidden="true">'+esc((String(name||"?").trim().charAt(0)||"?").toUpperCase())+'</span>';}
/* A coach sees it all (owner, 29 Dec: "I should automatically see all that so I can better help"): said in a line before
   the yes, and on the page, instead of a switch for each. Someone who chose less before that keeps it until they say so. */
var ALL=["train","food","weight"];
function seesAll(h){return !!h.may&&!!h.dir&&!h.app&&ALL.every(function(k){return h.see.indexOf(k)>=0;});}
function seesLine(nm,h){
  var all=!h||seesAll(h),see=h?h.see:ALL,l=ALL.filter(function(k){return see.indexOf(k)>=0;}).map(function(k){return t(SEEN[k][0]);}).join(S.prefs.lang==="ar"?"، ":", ");
  return esc(all?fill(t("{x} sees your assessment, workouts, food, weight and what hurts, and can change your plan. You are told, and can undo it."),{x:nm}):fill(t("{x} sees: {l}. Their changes wait for your yes."),{x:nm,l:l}));}
var SEEN={train:["Workouts","Your goal, your program and the last four weeks"],food:["Food","What you ate, your goal, targets and meal plan"],weight:["Weight","Your weigh-ins of the last three months"]};

/* The message is sealed before the button is tapped: the phone's share sheet only opens inside the tap.
   One made before something was logged, a switch was changed or the day turned is made again. */
var READY={};
function stamp(h){return [dataRev(),today(),h.see.join(),!!h.may].join("|");}
function prepare(h){
  var k=stamp(h),r=READY[h.id];if(r&&r.k===k)return;r=READY[h.id]={k:k,text:""};
  updateText(h).then(function(x){r.text=x;},function(){if(READY[h.id]===r)delete READY[h.id];});}
var FAILED="That didn't work on this phone. Update the phone's software and try again.";
/* → Promise of whether it went: closing the share sheet is not sending. Where the phone has none, or
   refuses, it is copied. */
function shareIt(x){
  var copy=function(){return navigator.clipboard.writeText(x).then(function(){toast(t("Copied. Paste it in WhatsApp."));return true;},function(){toast(t(FAILED));return false;});};
  if(!navigator.share)try{return copy();}catch(e){return Promise.resolve(false);}
  return navigator.share({text:x}).then(function(){return true;},function(e){if(e&&e.name==="AbortError")return false;try{return copy();}catch(z){return false;}});}
/* The pair goes with every update, so a coach with a new phone, or who let them go, is not locked out.
   The week is said first, in words: the code under it is for Bunyan. */
function updateText(h){
  var u=packUpdate(h.see,h.may,h.ans,h),w=weekOf(cleanUpdate(u)||u),l=[];
  if(u.sess)l.push(t("Workouts this week:")+" "+w.done);
  if(w.kcal)l.push(t("Food:")+" "+fill(t("about {n} kcal a day"),{n:fmtN(w.kcal)}));
  if(w.w)l.push(t("Weight:")+" "+fmtW(w.w));
  return seal(u,h,true).then(function(c){
    return "*"+t("My Bunyan update")+"*\n"+l.join("\n")+"\n\n"+t("To see it all: copy this whole message, then in Bunyan open Trainee (or Profile, I am a trainer), Paste their message.")+"\n\n"+c;});}

/* ---- live (5.29, js/ui/live.js) ---------------------------------------------------------------- */
function since(at){var m=Math.floor((Date.now()-at)/6e4);return m<1?t("just now"):m<60?fill(t("{n} min ago"),{n:m}):ago(dayOfAt(at));}
/* On an iPhone a link opens in Safari, which keeps its own log: the app on the home screen would never know of it. */
function inSafari(){return (/iPhone|iPad|iPod/.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)&&!navigator.standalone;}
function tellRow(sub){
  if(!canLive())return "";
  return canTell()?'<div class="sg-list tm-l">'+sw('data-tmtell="1"',telling(),t("Notifications"),t(sub))+'</div>':inSafari()?'<p class="tm-n">'+esc(t("For notifications, add Bunyan to your home screen and open it from there."))+'</p>':"";}
/* The chat, with a dot while something in it is not read. */
function talkAct(x){return '<button class="icobtn tc-b'+(freshOf(x)?' new':'')+'" data-tctalk="'+esc(x.id)+'" aria-label="'+esc(t(freshOf(x)?"Chat, new message":"Chat"))+'">'+glyph("msg")+'</button>';}
var SORE={knee:"Knees",back:"Lower back",shoulder:"Shoulders",wrist:"Wrists",ankle:"Ankles",arm1:"One arm",leg1:"One leg",legs0:"Both legs"};
/* What they wrote, and what they changed themselves, until the coach has seen it. */
function ownCard(x){if(!x.own)return "";
  return '<section class="tm-k" data-k="tmown"><span class="tm-pill warn">'+esc(fill(t("{x} changed this"),{x:x.name||t("Someone")}))+'</span><p class="tm-kt">'+x.own.l.map(function(c){return c.f==="meals"?esc(t(LBL.meals)):c.f==="program"&&c.was===c.now?esc(t(LBL.program))+': '+esc(planName(c.now)):lineSaid(c);}).join("<br>")+'</p><button class="btn g tm-b" data-tmown="'+esc(x.id)+'">'+esc(t("Got it"))+'</button></section>';}
/* On the trainee's page: what their coach changed, with the way back. */
function didCard(h){
  var d=h.did;if(!d||d.ok)return "";var nm=h.to||t("Your trainer");
  return '<section class="tm-k tm-new" data-k="tmdid"><div class="tm-h"><span><b>'+esc(fill(t(d.un?"You undid it":d.l.length?"{x} changed your plan":"{x} wanted to change your plan"),{x:nm}))+'</b><small>'+esc(ago(dayOfAt(d.at)))+'</small></span></div>'
    +(d.note?'<blockquote class="tm-q" dir="auto">'+esc(d.note)+'</blockquote>':'')+'<p class="tm-kt">'+d.l.map(lineSaid).join("<br>")+'</p>'
    +(d.no.length?'<p class="tm-n">'+d.no.map(function(y){return esc(t(LBL[y.f]))+': '+whyNot(y.j);}).join("<br>")+'</p>':'')
    +(d.l.length&&!d.un?'<div class="tm-two"><button class="btn g" data-tmundo="'+esc(h.id)+'">'+esc(t("Undo"))+'</button><button class="btn" data-tmdidok="'+esc(h.id)+'">'+esc(t("Got it"))+'</button></div>':'<button class="btn tm-b" data-tmdidok="'+esc(h.id)+'">'+esc(t("Got it"))+'</button>')+'</section>';}
/* What they train now, as they do it. */
function nowCard(x){
  var o=doingNow(x);if(!o)return "";
  return '<section class="tm-k tm-now" data-k="tmnow"><span class="tm-pill ok">'+esc(t("Training now"))+'</span><p class="tm-kt"><b>'+esc(exName(o.e))+'</b></p><div class="tm-ln"><span>'+fill(esc(t("Set {n} of {m}")),{n:n(Math.min(o.i+1,Math.max(1,o.of))),m:n(Math.max(1,o.of))})+'</span><span>'+esc(planName(o.n))+'</span></div>'
   +'<span class="tm-bar" aria-hidden="true"><i style="width:'+(o.t?Math.min(100,Math.round(o.d/o.t*100)):0)+'%"></i></span></section>';}
/* The link for someone to follow me: made once, and good until it is opened. */
var MAKING={};
function linkFor(h){
  if(!h.lv||h.met||MAKING[h.id]||h.lk&&Date.now()-h.lk.at<12*864e5)return;
  MAKING[h.id]=1;
  /* What they may see is there before the link is, so that opening it shows a person and not an empty page. */
  sendMine(h,true).then(function(){return invite({k:"sh",v:1,id:h.id,key:h.key,name:unnamed()?"":curProfile().name});}).then(function(l){h.lk={l:l,at:Date.now()};delete MAKING[h.id];saveDB();render();},function(){setTimeout(function(){delete MAKING[h.id];},15000);});}
function liveCard(x){
  linkFor(x);
  return '<div class="tm-h">'+face(x.to)+'<span><b>'+esc(x.to||t("Personal trainer"))+'</b><small>'+esc(!x.met?t("Waiting for them to open the link"):x.sentAt?t("Live")+" · "+since(x.sentAt):t("Live"))+'</small></span></div>'
   +(x.met?'':goBtn('data-tmlink="'+esc(x.id)+'"'+(x.lk?'':' disabled'),esc(t("Send the link")),"up")+'<p class="tm-n tm-ctr">'+esc(t("It opens once, on their phone."))+'</p>');}
var LERR={used:"This link was opened already. Ask for a new one.",expired:"This link is too old. Ask for a new one.",not_found:"This link does not work. Ask for a new one.",offline:"No connection. Try again when you are online."};
function vLink(){
  var d=V.team;
  if(d.err)return '<div class="fs tm">'+top("")+'<div class="tm-hero" aria-hidden="true">'+glyph("people")+'</div><p class="tm-lead">'+esc(t(LERR[d.err]||"Something went wrong. Try again in a minute."))+'</p>'
    +(LERR[d.err]&&d.err!=="offline"?'':goBtn('data-tmlinkgo="1"',esc(t("Try again")),"right"))+'<button class="tlink fs-alt" data-tmjoin="0">'+esc(t("Close"))+'</button></div>';
  if(d.ask)return '<div class="fs tm">'+top("")+'<div class="tm-hero" aria-hidden="true">'+glyph("people")+'</div><h2 class="tm-jt">'+esc(t("Open it in your Bunyan app"))+'</h2>'
    +'<ol class="tm-ol"><li>'+esc(t("Copy the link."))+'</li><li>'+esc(t("Open Bunyan from your home screen. Not there yet? Tap Share, then Add to Home Screen."))+'</li><li>'+esc(t(d.sh?"In Bunyan: Trainee (or Profile, I am a trainer), Paste their message.":"Tap I was invited by a trainer, then Paste."))+'</li></ol>'
    +goBtn('data-tmlinkcopy="1"',esc(t("Copy the link")),"right")+'<button class="tlink fs-alt" data-tmlinkgo="1">'+esc(t("Go on in Safari"))+'</button></div>';
  return '<div class="fs tm">'+top("")+'<p class="tm-lead">'+esc(t("Opening your invitation…"))+'</p></div>';}
/* tk: the token of a link tapped, or pasted. ask: on an iPhone's Safari, the app first. */
function fromLink(tk,ask){
  V.assess=false;V.sheet=null;V.tab="profile";V.pset=false;
  if(ask&&inSafari()){V.team={p:"link",tk:tk,ask:1};render();window.scrollTo(0,0);return Promise.resolve();}
  V.team={p:"link",tk:tk};render();window.scrollTo(0,0);
  var c=rd("bunyan:claim",null);if(!c||c.tk!==tk){c={tk:tk,c:rnd(16)};wr("bunyan:claim",c);}
  var mine=CUR,bad=function(e){if(CUR!==mine)return;V.team={p:"link",tk:tk,err:e};render();};
  /* Another profile opened meanwhile is another person: the link still opens, here, for a day. */
  return openInvite(tk,c.c).then(function(o){
    if(CUR!==mine)return;
    if(!o||!/^[A-Za-z0-9_-]{8,24}$/.test(o.id)||!/^[A-Za-z0-9_-]{22}$/.test(o.key)){bad("not_found");return;}
    if(o.k==="inv"){var iv=cleanInvite(o.m);if(!iv||byId(people(),o.id)){bad("not_found");return;}gotInvite(o.id,o.key,iv,tk);return;}
    if(o.k==="sh"){
      if(byId(helpers(),o.id)){bad("not_found");return;}
      var x=byId(people(),o.id),nm=String(o.name||"").slice(0,40);if(!x){x={id:o.id,key:o.key,name:nm,at:Date.now()};people().unshift(x);}
      x.lv=1;delete x.gone;saveDB();doneInvite(tk).catch(function(){});openRoom(x);
      return lookNow().then(function(){V.team=x.up?{p:"person",id:x.id}:{p:"people"};render();window.scrollTo(0,0);toast(fill(t("You follow {x} now."),{x:x.name||t("Someone")}));});}
    bad("not_found");},function(e){bad(e&&e.code||"server");});}

/* ---- mine ---------------------------------------------------------------------------------- */
function unnamed(){var x=curProfile().name;return !x||x==="Me";}
/* 5.34 (owner, 30 Dec, of the page before: "what a miss, clearly not an app"): a person, not a form. Who they are, what they
   last said or changed, your week as they see it, and one way to write to them. How it is set up is behind ⋯. */
function mainOf(){var l=helpers();return byId(l,(V.team||{}).id)||ledBy()||l[0]||null;}
function stateOf(x){return x.gone?t("They stopped following you."):x.lv?(!x.met?t("Waiting for them to open the link"):x.sentAt?t("Live")+" · "+since(x.sentAt):t("Live")):x.sentAt?fill(t("Last sent {d}"),{d:ago(dayOfAt(x.sentAt))}):t("Nothing sent yet");}
/* Not looked at yet: where it stands, as their trainer sees it from the other side. */
function startCard(x,nm){
  if(x.gone||x.lv&&!x.met||x.app||x.wait||x.did||(x.hist||[]).length||(x.log||[]).some(function(y){return !y.m;}))return "";
  var st=function(on,b,sm){return '<li class="'+(on?'on':'')+'"><i aria-hidden="true">'+(on?fi("check"):'')+'</i><span><b>'+esc(b)+'</b>'+(sm?'<small>'+esc(sm)+'</small>':'')+'</span></li>';},done=!!(S.profile||{}).assessedAt;
  return '<ol class="tm-steps">'+st(done,t("You answer a few questions"),"")+st(!!x.sentAt,t(x.sentAt?"Your answers are sent":"Send your answers"),x.sentAt?ago(dayOfAt(x.sentAt)):"")+st(false,fill(t("{x} looks at your plan"),{x:nm}),usesTrain()?t("You can start training now."):"")+'</ol>'
    +(!done?goBtn('data-setup="1"',esc(t("Start the questions")),"right")+(S.onboarded&&!x.lv?'<button class="btn g tm-b" data-tmsend="'+esc(x.id)+'">'+esc(t("Send my week"))+'</button>':""):x.sentAt||x.lv?"":goBtn('data-tmsend="'+esc(x.id)+'"',esc(t("Send my answers")),"up"));}
/* The last thing they said, a tap from the answer. Writing is one of the round buttons: not said twice. */
function sayCard(x,nm){
  var l=(x.log||[]),y=l[l.length-1],nw=!!freshOf(x);if(x.gone||!y)return "";
  return '<button class="tm-k tt-m'+(nw?' new':'')+'" data-k="ttsay" data-tctalk="'+esc(x.id)+'"><small>'+esc(y.m?t("You"):nm)+' · '+esc(ago(dayOfAt(y.a)))+'</small><span dir="auto">'+esc(y.x)+'</span></button>';}
/* What one does here, as the round buttons on Profile. */
function doorsOf(x,nm){
  /* Writing to them is the round button beside the dock (js/ui/coachfab.js), so not here too; it is while Bunyan's coach guides,
     whose button that is then. */
  var l=[],w=plannedDays();if(x.gone)return "";
  if(ledBy()!==x)l.push(['data-tctalk="'+esc(x.id)+'"',"msg",t("Message"),freshOf(x),freshOf(x)?t("New"):""]);
  if(!x.lv)l.push(['data-tmsend="'+esc(x.id)+'"',"up",t("Send my week"),0,x.sentAt?fill(t("Last sent {d}"),{d:ago(dayOfAt(x.sentAt))}):""]);
  if(usesTrain())l.push(['data-tmplan="train"',"dumbbell",t("Workouts"),0,w?t("{n} days a week").replace("{n}",w):""]);
  if(usesFood())l.push(['data-tmplan="food"',"bowl",t("Meals"),0,num((S.goals||{}).kcal)?fmtN(num(S.goals.kcal))+" "+t("kcal"):""]);
  return '<div class="pv-doors n'+l.length+'">'+l.map(function(d){return '<button class="pv-door-b" '+d[0]+'><span class="pv-door-c'+(d[3]?' new':'')+'" aria-hidden="true">'+(d[1]==="up"?fi("up"):glyph(d[1]))+'</span><b>'+esc(d[2])+'</b><small>'+esc(d[4]||"")+'</small></button>';}).join("")+'</div>';}
/* 5.34 (owner: "to match the whole spirit of the app"): as Food's day and Profile's goal, one ring at the centre with the
   figures under it. Round the trainer is the week trained, from the same figures they get; before they have looked, the steps
   that are done. */
function hero(x,nm,st){
  var u=x.gone?null:cleanUpdate(JSON.parse(JSON.stringify(packUpdate(ALL,true,null,x)))),w=u&&weekOf(u),F=[],C=2*Math.PI*100,pc=0,line=t("Your personal trainer"),fresh=!(S.sessions||[]).length&&!(u&&(u.food||[]).length);
  if(st)pc=((S.profile||{}).assessedAt?1:0)/3+(x.sentAt?1:0)/3;
  if(w&&!fresh){
    var fd=(u.food||[]).filter(function(y){return daysApart(y[0],u.day)<7;}).length;
    if(!st)pc=usesTrain()?(w.plan?w.done/w.plan:0):fd/7;
    line=t("Your last seven days");
    if(usesTrain())F.push([n(w.done||0)+(w.plan?'<i>/'+n(w.plan)+'</i>':''),t("Workouts")]);
    if(usesFood())F.push([n(fd)+'<i>/'+n(7)+'</i>',t("Food days")]);
    if(w.w)F.push([wt(w.w),t("Weight")]);}
  pc=Math.min(1,pc);
  return '<section class="pv" data-k="ttpv"><div class="pv-ring"><svg viewBox="0 0 216 216" aria-hidden="true" focusable="false"><circle cx="108" cy="108" r="100"/>'+(pc>.005?'<circle class="v" cx="108" cy="108" r="100" stroke-dasharray="'+(C*pc).toFixed(1)+' '+C.toFixed(1)+'"/>':'')+'</svg><span class="pv-pic pmono"><span class="avini" aria-hidden="true">'+esc(nm.trim().charAt(0).toUpperCase())+'</span></span></div>'
    +'<h2 class="tt-n">'+esc(nm)+'</h2><p class="pv-line">'+esc(x.gone||x.lv?stateOf(x):line)+'</p>'
    +(F.length?'<div class="pv-figs n'+F.length+'">'+F.map(function(f){return '<div><b'+(/<i>/.test(f[0])?' dir="ltr"':'')+'>'+f[0]+'</b><span>'+esc(f[1])+'</span></div>';}).join("")+'</div>':'')
    +(x.lv&&!x.met||st&&!x.sentAt&&!x.lv?'':doorsOf(x,nm))+'</section>';}
function vMine(){
  var l=helpers(),d=V.team;
  if(l.length&&!d.add){
    var x=mainOf(),nm=x.to||t("Your trainer"),st=startCard(x,nm),H=(x.hist||[]).slice(0,6);if(!x.lv)prepare(x);
    return '<div class="fs tm tt" data-k="tt:'+esc(x.id)+'">'+top(t("Personal trainer"),"",'<button class="icobtn fs-dots" data-sheet="tmopt" aria-label="'+esc(t("More"))+'">'+fi("dots")+'</button>')
      +hero(x,nm,st)+(x.lv&&!x.met?liveCard(x):'')+st
      +didCard(x)+waitCard(x)+sayCard(x,nm)
      +(H.length?'<h2 class="fs-ih">'+esc(fill(t("What {x} changed"),{x:nm}))+'</h2><section class="tm-k tm-r">'+H.map(function(y){return '<p><b>'+esc(shortd(y.d))+'</b><span>'+y.l.map(lineSaid).join("<br>")+'</span></p>';}).join("")+'</section>':'')
      +(x.lv||x.gone?'':'<button class="tlink fs-alt" data-tmpaste="1">'+esc(fill(t("Got a message from {x}? Paste it here"),{x:nm}))+'</button>')
      +(l.length>1?'<h2 class="fs-ih">'+esc(t("Also follow you"))+'</h2><section class="tm-k tm-kl">'+l.filter(function(y){return y!==x;}).map(function(y){return '<button class="fs-row tm-p" data-tmsel="'+esc(y.id)+'">'+face(y.to)+'<span class="fs-rt"><b>'+esc(y.to||t("Your trainer"))+'</b><small>'+esc(freshOf(y)?t("New message"):y.wait||y.did&&!y.did.ok?t("Something new"):stateOf(y))+'</small></span><span class="ico ico-chev" aria-hidden="true"></span></button>';}).join("")+'</section>':'')
      +'</div>';}
  var f=d.f=d.f||{};
  return '<div class="fs tm">'+top(t("Personal trainer"))
   +'<div class="tm-hero" aria-hidden="true">'+glyph("people")+'</div><p class="tm-lead">'+esc(t(canLive()?"A personal trainer, or someone in your family, can follow how you are doing and help with your plan. Send them a link once, and they see it as it happens.":"A personal trainer, or someone in your family, can follow how you are doing and help with your plan. You send it to them on WhatsApp, whenever you like."))+'</p>'
   +'<label class="tm-in"><span>'+esc(t("Who is it?"))+'</span><input id="tm_to" type="text" maxlength="40" autocomplete="off" value="'+esc(f.to||"")+'" placeholder="'+esc(t("Their name"))+'"></label>'
   /* A profile still called what every profile starts as says nothing to whoever receives it. */
   +(unnamed()?'<label class="tm-in"><span>'+esc(t("Your name"))+'</span><input id="tm_me" type="text" maxlength="40" autocomplete="off" value="'+esc(f.me||"")+'" placeholder="'+esc(t("So they know it is you"))+'"></label>':'')
   +'<p class="tm-sees">'+seesLine(t("Your trainer"))+'</p>'
   +'<p class="tm-n">'+esc(t(canLive()?NEVERL:NEVER))+'</p>'
   +goBtn('data-tmnew="1"',esc(t("Continue")),"right")+'</div>';}
var NEVERL="Never sent: photos, notes, your chat with the coach, illnesses, medicines and measurements. The rest is locked on your phone, and only theirs can open it.";
var NEVER="Never sent: photos, notes, your chat with the coach, illnesses, medicines and measurements. Send it only to them: whoever has the message can read it.";

/* How it is set up: who guides, what they see, others, and the way out. */
SHEETS.tmopt=function(){
  var x=mainOf();if(!x)return "";var nm=x.to||t("Your trainer");
  return '<h2>'+esc(nm)+'</h2>'
    +(x.gone||!x.may||!x.dir?'':'<p class="tm-n">'+esc(t("Who guides your plan"))+'</p><div class="sg-list tm-gd" role="radiogroup" aria-label="'+esc(t("Who guides your plan"))+'">'+[["",nm,"Their changes go into your plan"],["app",t("Bunyan's coach"),"Their changes wait for your yes"]].map(function(g){var on=(x.app?"app":"")===g[0];
      return '<button class="srow" role="radio" aria-checked="'+on+'" data-guide="'+esc(x.id)+'|'+g[0]+'"><span class="srow-t"><span class="srow-n">'+esc(g[1])+'</span><span class="srow-s">'+esc(t(g[2]))+'</span></span><span class="tm-rd'+(on?' on':'')+'" aria-hidden="true"></span></button>';}).join("")+'</div>')
    +tellRow("When they change or suggest something")
    +'<p class="tm-sees">'+seesLine(nm,x)+'</p><p class="tm-n">'+esc(t(x.lv?NEVERL:NEVER))+'</p>'
    +(seesAll(x)||x.app||x.gone?'':'<button class="btn g tm-b" data-tmall="'+esc(x.id)+'">'+esc(t("Let them change my plan"))+'</button>')
    +(canLive()&&!x.lv&&!x.gone?'<button class="btn g tm-b" data-tmgolive="'+esc(x.id)+'">'+esc(t("Let them follow live"))+'</button>':'')
    +'<button class="btn g tm-b" data-tmadd="1">'+esc(t("Share with someone else too"))+'</button>'
    +'<button class="tlink d fs-alt" data-tmstop="'+esc(x.id)+'">'+esc(fill(t("Stop sharing with {x}"),{x:nm}))+'</button>';};

/* ---- invited (5.27) -------------------------------------------------------------------------- */
function vJoin(){
  var v=V.team.inv;if(!v){V.team={p:"mine"};return vMine();}
  var nm=v.from||t("Your trainer"),pl=v.ch.filter(function(c){return c.f==="program";})[0],ml=v.ch.filter(function(c){return c.f==="meals";})[0],k=v.ch.filter(function(c){return c.f==="kcal";})[0],P=[];
  if(pl)P.push(esc(planName(pl.now.program.name))+" · "+n(planSummary(pl.now).days)+" "+esc(t("days")));
  if(ml)P.push(n(planSummary(ml.now).meals)+" "+esc(t("meals"))+" · "+n(fmtN(Math.round(planSummary(ml.now).kcal)))+" "+esc(t("kcal")));else if(k)P.push(n(fmtN(k.now))+" "+esc(t("kcal")));
  return '<div class="fs tm">'+top("")+'<div class="tm-hero" aria-hidden="true">'+esc(nm.trim().charAt(0).toUpperCase())+'</div><h2 class="tm-jt">'+esc(fill(t("{x} wants to help you train"),{x:nm}))+'</h2>'
   +(v.note?'<blockquote class="tm-q" dir="auto">'+esc(v.note)+'</blockquote>':'')
   +(P.length?'<section class="tm-k"><span class="tm-pill ok">'+esc(t("Your plan is ready"))+'</span><p class="tm-kt">'+P.join("<br>")+'</p>'+(S.onboarded?'':'<p class="tm-n">'+esc(t("First a few questions about you and your health, so it is checked for you."))+'</p>')+'</section>':'')
   +'<ul class="tt-l">'+[S.onboarded?null:["clipboard",t("You answer a few questions")],["people",fill(t("{x} looks after your plan"),{x:nm})],["msg",t("You can write to each other")],["eye",fill(t("{x} sees your training, food, weight and what hurts"),{x:nm})]].filter(Boolean).map(function(r){return '<li>'+glyph(r[0])+'<span>'+esc(r[1])+'</span></li>';}).join("")+'</ul>'
   +'<p class="tm-n">'+esc(t("You can undo any change. Never sent: photos, notes, your chat with the coach, illnesses, medicines and measurements."))+'</p>'
   +goBtn('data-tmjoin="1"',esc(t("Accept the invitation")),"right")+'<button class="tlink fs-alt" data-tmjoin="0">'+esc(t("No thanks"))+'</button></div>';}
/* Yes: the coach is one who may see and suggest; the plan waits as any suggestion does, and an app never set up
   asks its questions first, begun from what the coach already knew. */
function join(){
  var d=V.team,v=d.inv,f=d.f;if(!v)return;
  helpers().push({id:d.id,key:d.key,to:v.from||"",see:ALL.slice(),may:true,dir:1,at:Date.now(),sentAt:0,first:1});if(d.lv){helpers()[helpers().length-1].lv=1;helpers()[helpers().length-1].met=1;doneInvite(d.lv).catch(function(){});}
  var h=helpers()[helpers().length-1];if(v.ch.length||v.note)h.wait=joined(null,{at:v.at,from:v.from,note:v.note,ch:v.ch});
  if(v.name&&unnamed()&&ACT.renameprofile)ACT.renameprofile(v.name);
  S.prefs.welcomed="invite";setTimeout(initLive,0);
  if(!S.onboarded){S.invited=v.who||{};saveDB();V.team=null;V.assess=true;V.asd=draftFrom();V.asd.step=V.asd.known?nextStep(V.asd,1):1;}
  else{saveDB();V.team={p:"mine"};}
  render();window.scrollTo(0,0);}

/* ---- the people I help ---------------------------------------------------------------------- */
/* While an answer is waited for, what was already seen when it was sent is not said again; anything new is, and so is
   a serious one still there in an update that came after. */
/* Waiting for their answer: sent, and their last update is older than it. */
function awaits(x){return !!x.sent&&!answerOf(x);}
/* What they said to the last thing sent: "yes", "part", "no", or "" while it is not known. A Bunyan that
   does not say so yet is read from the figures. */
function ansOf(x,s){return ((x.up.ans||{}).l||[]).filter(function(y){return y.at===s.at;})[0]||null;}
function answerOf(x){
  var s=x.sent,u=x.up;if(!s||!s.ch.length)return s?"yes":"";
  var an=ansOf(x,s);if(an){var yn=s.ch.filter(function(c){return an.f.indexOf(c.f)>=0;}).length;return yn===s.ch.length?"yes":yn?"part":"no";}
  if(u.ans&&u.ans.at.indexOf(s.at)>=0){var y=s.ch.filter(function(c){return u.ans.f.indexOf(c.f)>=0;}).length;return y===s.ch.length?"yes":y?"part":"no";}
  return tookAll(x)?"yes":"";}
function flagsOf(x){
  var s=awaits(x)&&daysApart(dayOfAt(x.sent.at),today())<=7?x.sent:null,l=weekOf(x.up).flags;
  return s?l.filter(function(f){return (s.fl||[]).indexOf(f.k)<0||f.sev>2&&x.up.at>s.at;}):l;}
/* They answered the assessment, and it has not been looked at here yet. */
function isNewAsm(x){return !!(x.up&&x.up.asm&&x.up.asm.at>(x.asmOk||0));}
function needs(x){if(x.gone)return null;if(isNewAsm(x))return {k:"asm",sev:3,v:{}};if(freshOf(x))return {k:"say",sev:2,v:{}};if(x.own)return {k:"own",sev:1,v:{}};var w=weekOf(x.up);return w.old>7?{k:"old",sev:2,v:{n:w.old}}:flagsOf(x)[0]||null;}
function lineOf(x){
  if(x.gone)return esc(t("They stopped sharing."));
  var w=weekOf(x.up),f=needs(x);
  if(f&&f.k==="asm")return esc(t("Finished the assessment"));if(f&&f.k==="say")return esc(freshOf(x).x);if(f&&f.k==="own")return esc(fill(t("Changed: {l}"),{l:x.own.l.map(function(c){return t(LBL[c.f]);}).join(", ")}));
  if(f)return f.k==="old"?esc(fill(t("No update for {n} days"),{n:w.old})):flagSays(f,x,true);
  if(awaits(x))return esc(fill(t("You sent changes {d}. Waiting for an answer."),{d:ago(dayOfAt(x.sent.at))}));
  return esc(t(w.sees?"On track":"Not enough logged yet to tell"));}
/* The one button for one thing worth a look. */
var MEND={hurt:"Ask how it is",none:"Ask what is in the way",gap:"Make it easier",missed:"Make it easier",nolog:"Ask them to log it",low:"Ask how they are",over:"Help with it",under:"Ask about it",protein:"Fix the protein",fast:"Raise the calories",noweigh:"Ask for a weigh-in"};
function mendBtn(x,f,main){
  if(f.k==="say")return '<button class="btn'+(main?'':' g')+' tm-b" data-tctalk="'+esc(x.id)+'">'+esc(t("Reply"))+'</button>';
  if(f.k==="asm")return '<button class="btn'+(main?'':' g')+' tm-b" data-tmreview="'+esc(x.id)+'">'+esc(t("Review it"))+'</button>';
  if(f.k==="own")return '<button class="btn'+(main?'':' g')+' tm-b" data-tmperson="'+esc(x.id)+'">'+esc(t("See it"))+'</button>';
  return f.k==="old"?'<button class="btn'+(main?'':' g')+' tm-b" data-tmask="1">'+esc(t("Ask for an update"))+'</button>'
    :'<button class="btn'+(main?'':' g')+' tm-b" data-tmfix="'+esc(x.id+"|"+f.k)+'">'+esc(t(x.up.may?MEND[f.k]:"Send a message"))+'</button>';}
function tone(f){return f.k==="asm"?"ok":f.sev>2?"bad":"warn";}
function vPeople(){
  var l=people(),h='<div class="fs tm">'+top(t("Trainee"),"",topAct('data-tmadd2="1"',"plus",t("Add a trainee")));
  if(!l.length)return h+'<div class="tm-hero" aria-hidden="true">'+glyph("people")+'</div><p class="tm-lead">'+esc(t("Send someone the assessment. When they have answered it you review their plan, adjust it, and follow how they do."))+'</p>'
    +goBtn('data-tmadd2="1"',esc(t("Add a trainee")),"plus")+'<button class="btn g tm-b" data-tmpaste="1">'+esc(t("Paste their message"))+'</button></div>';
  /* Many people: found by name, or by what they need, or by the group the coach put them in. */
  var gs=[],set=l.filter(function(x){return !x.up;}),q=String(V.team.q||""),fl=V.team.fl||"";l.forEach(function(x){if(x.grp&&gs.indexOf(x.grp)<0)gs.push(x.grp);});
  if(fl&&fl!=="need"&&fl!=="new"&&gs.indexOf(fl.slice(2))<0)fl="";
  var needN=l.filter(function(x){return x.up&&needs(x);}).length,many=l.length>4,chips=[["",t("All"),l.length],["need",t("Needs you"),needN],["new",t("Setting up"),set.length]].concat(gs.sort().map(function(g){return ["g:"+g,g,l.filter(function(x){return x.grp===g;}).length];})).filter(function(c){return !c[0]||c[2];});
  if(l.length>7)h+='<input id="tm_q" class="dlg-in tm-q1" type="search" autocomplete="off" value="'+esc(q)+'" placeholder="'+esc(t("Find a person"))+'" aria-label="'+esc(t("Find a person"))+'">';
  if(many&&chips.length>1)h+='<div class="tm-f2" role="group">'+chips.map(function(c){return '<button data-tmfl="'+esc(c[0])+'" class="'+(fl===c[0]?"on":"")+'" aria-pressed="'+(fl===c[0])+'">'+esc(c[1])+' '+n(c[2])+'</button>';}).join("")+'</div>';
  var hide=function(x){return q&&String(x.name||"").toLowerCase().indexOf(q.toLowerCase())<0?' hidden':'';};
  l=l.filter(function(x){return !fl||(fl==="need"?x.up&&needs(x):fl==="new"?!x.up:x.grp===fl.slice(2));});set=set.filter(function(x){return l.indexOf(x)>=0;});l=l.filter(function(x){return x.up;});
  var on=l.filter(function(x){return doingNow(x);});l=l.filter(function(x){return on.indexOf(x)<0;});
  if(on.length)h+='<h2 class="fs-ih">'+esc(t("Training now"))+'</h2><div class="tm-k tm-kl">'+on.map(function(x){var o=doingNow(x);return '<button class="fs-row tm-p" data-k="tl:'+esc(x.id)+'" data-tmperson="'+esc(x.id)+'" data-n="'+esc(x.name)+'"'+hide(x)+'>'+face(x.name)+'<span class="fs-rt"><b>'+esc(x.name||t("Someone"))+'</b><small class="ok">'+esc(exName(o.e))+' · '+fill(esc(t("Set {n} of {m}")),{n:n(Math.min(o.i+1,Math.max(1,o.of))),m:n(Math.max(1,o.of))})+'</small></span></button>';}).join("")+'</div>';
  var N=l.map(function(x){return [x,needs(x)];}),need=N.filter(function(p){return p[1];}).sort(function(a,b){return b[1].sev-a[1].sev||b[0].at-a[0].at;}),well=N.filter(function(p){return !p[1];});
  var row=function(x,cls){return '<button class="fs-row tm-p" data-k="tp:'+esc(x.id)+'" data-tmperson="'+esc(x.id)+'"'+(cls?'':' data-n="'+esc(x.name)+'"'+hide(x))+'>'+face(x.name)+'<span class="fs-rt"><b>'+esc(x.name||t("Someone"))+'</b><small'+(cls?' class="'+cls+'"':'')+'>'+lineOf(x)+'</small></span><span class="ico ico-chev" aria-hidden="true"></span></button>';};
  if(need.length)h+='<h2 class="fs-ih">'+esc(t("Needs you"))+'</h2>'+need.map(function(p,i){return '<section class="tm-k'+(many?' tm-cmp':'')+'" data-k="tn:'+esc(p[0].id)+'" data-n="'+esc(p[0].name)+'"'+hide(p[0])+'>'+row(p[0],tone(p[1]))+mendBtn(p[0],p[1],!i)+'</section>';}).join("");
  if(well.length)h+='<h2 class="fs-ih">'+esc(t(need.length||on.length?"Doing well":"Nobody needs you now"))+'</h2><div class="tm-k tm-kl">'+well.map(function(p){return row(p[0]);}).join("")+'</div>';
  if(set.length)h+='<h2 class="fs-ih">'+esc(t("Setting up"))+'</h2><div class="tm-k tm-kl">'+set.map(function(x){return '<button class="fs-row tm-p" data-k="tp:'+esc(x.id)+'" data-tmperson="'+esc(x.id)+'" data-n="'+esc(x.name)+'"'+hide(x)+'>'+face(x.name)+'<span class="fs-rt"><b>'+esc(x.name||t("Someone"))+'</b><small>'+esc(x.inv?fill(t("Assessment sent {d}"),{d:ago(dayOfAt(x.inv))}):t("Assessment not sent yet"))+'</small></span><span class="ico ico-chev" aria-hidden="true"></span></button>';}).join("")+'</div>';
  return h+tellRow("When someone answers or needs you")+(l.concat(set).every(function(x){return x.lv;})?'':'<button class="btn g tm-b" data-tmpaste="1">'+esc(t("Paste their message"))+'</button>')+'</div>';}
/* What is worth a look, in words. short: one line, for the list. */
function flagSays(f,x,short){
  var v=f.k==="hurt"?{}:f.v,M={hurt:["Something hurt","Something hurt in a workout this week. Ask how it is, or change the exercise."],none:["No workouts in four weeks","No workout in the last four weeks. Ask what is in the way before changing the plan."],
    gap:["No workout for {n} days","No workout for {n} days. Ask if something hurts, or if the days no longer suit."],
    missed:["Missed {n} workouts this week","{n} planned workouts were missed this week. Fewer or shorter ones may be kept better."],
    nolog:["Food logged on {n} of 7 days","Food was logged on {n} of the last 7 days, too few to judge what they eat."],
    low:["Eating very little: {n} kcal","About {n} kcal a day on the days logged, well under the {k} they need. Ask how they are, and whether everything was logged."],
    over:["{n} kcal over target","About {n} kcal a day over the target. Look at what repeats below before lowering anything."],
    under:["{n} kcal under target","About {n} kcal a day under the target, or not everything was logged."],
    protein:["Protein {n} of {k} g","Protein averages {n} g of {k} g. An egg, yogurt or cheese at breakfast is the easy fix."],
    fast:["Losing weight fast","Losing about {w} a week, faster than is safe. Raise the calories, and if it was not meant, a doctor should see them."],
    noweigh:["No weigh-in for {n} days","No weigh-in for {n} days, so the trend is not known."]}[f.k];
  var s=esc(t(M[short?0:1]));Object.keys(v).forEach(function(k){s=s.split("{"+k+"}").join(k==="w"?wt(Math.round(v[k]*10)/10):n(fmtN(v[k])));});return s;}
/* Their weight as a line: the first and the last said, the shape between. */
function wline(b){
  if(b.length<3)return "";
  var a=b.map(function(x){return x[1];}),lo=Math.min.apply(null,a),hi=Math.max.apply(null,a),sp=Math.max(.6,hi-lo),d0=Date.parse(b[0][0]),dd=Math.max(1,Date.parse(b[b.length-1][0])-d0);
  var pt=b.map(function(x){return [(4+(Date.parse(x[0])-d0)/dd*292).toFixed(1),(70-(x[1]-lo)/sp*60).toFixed(1)];}),e=pt[pt.length-1];
  return '<svg class="tm-w" viewBox="0 0 300 78" role="img" aria-label="'+esc(t("Weight")+" "+fmtW(a[0])+" → "+fmtW(a[a.length-1]))+'"><polyline points="'+pt.map(function(p){return p.join();}).join(" ")+'"/><circle cx="'+e[0]+'" cy="'+e[1]+'" r="4"/></svg>'
   +'<p class="tm-wl"><span>'+esc(shortd(b[0][0]))+' · '+wt(a[0])+'</span><span>'+esc(shortd(b[b.length-1][0]))+'</span></p>';}
/* The day opened on their page: the one tapped, else the last with anything in it. */
function dayAt(L){var i=V.team.day;if(i!=null&&L[i])return i;for(i=6;i>0;i--)if(L[i].st==="t"||L[i].food)return i;return 6;}
function bar(v,of){return of?'<span class="tm-bar" aria-hidden="true"><i style="width:'+Math.min(100,Math.round(v/of*100))+'%"></i></span>':'';}
function ofLine(l,v,of,unit){return '<div class="tm-ln"><span>'+esc(l)+'</span><span>'+(of?fill(esc(t("{n} of {k}")),{n:n(fmtN(v)),k:n(fmtN(of))}):n(fmtN(v)))+' '+esc(t(unit))+'</span></div>'+bar(v,of);}
function vDay(u,x,doing){
  var h='<b class="tm-dn">'+esc(x.d===today()?t("Today"):pretty(x.d))+'</b>';
  if(u.sess)h+=x.sess.length?x.sess.map(function(s){return '<div class="tm-ln hd"><span>'+esc(planName(s.n)||t("Workout"))+'</span><span>'+(s.m?n(s.m)+' '+esc(t("min")):'')+'</span></div>'
      +s.e.map(function(e){return '<div class="tm-ln"><span>'+esc(exName(e[0]))+'</span>'+setsOf(e[1])+'</div>';}).join("");}).join("")
    :'<div class="tm-ln"><span'+(x.st==="m"?' class="bad"':'')+'>'+esc(t(doing&&x.d===today()?"Training now":x.st==="m"?"Workout missed":"No workout"))+'</span></div>';
  if(u.food)h+='<div class="tm-fd">'+(x.food?ofLine(t("Food"),x.food[1],u.t.kcal,"kcal")+ofLine(t("Protein"),x.food[2],u.t.p,"g")
      +(x.food[3].length?'<p class="tm-n">'+esc(x.food[3].map(function(z){return foodName({n:z});}).join(" · "))+'</p>':''):'<div class="tm-ln"><span>'+esc(t("No food logged"))+'</span></div>')+'</div>';
  return h;}
/* A weight said once where every set had it: "80 kg × 8, 8, 7". */
function setsOf(l){
  var one=l.length&&l.every(function(y){return y[0]===l[0][0];}),w=function(v){return v?esc(S.prefs.lang==="ar"?fmtW(v).split(" ")[0]:fmtW(v))+" × ":"";};
  return '<bdi class="num" dir="ltr">'+(one?w(l[0][0])+l.map(function(y){return y[1];}).join(", "):l.map(function(y){return (y[0]?esc(fmtW(y[0]).replace(/ .*/,""))+"×":"")+y[1];}).join(", "))+'</bdi>';}
function weightSays(w){return w.rate==null?esc(t("Not enough weigh-ins yet to see which way it goes.")):Math.abs(w.rate)<.05?esc(t("Steady.")):fill(esc(t(w.rate<0?"Losing about {w} a week.":"Gaining about {w} a week.")),{w:wt(Math.round(Math.abs(w.rate)*10)/10)});}
function gist(u,w){
  if(w.old>7)return fill(t("This is {n} days old."),{n:w.old});
  var f=w.flags.length,tr=u.sess&&w.plan&&w.done>=w.plan&&!w.flags.some(function(x){return /^(none|gap|missed)$/.test(x.k);});
  return !f?t(w.sees?"Everything is on track. Tell them so.":"Not enough logged yet to tell"):(tr?t("All workouts done.")+" ":"")+t(f===1?"One thing needs a look.":"A few things need a look.");}
function vPerson(){
  var x=byId(people(),V.team.id);if(!x){V.team={p:"people"};return vPeople();}
  if(!x.up)return vSetting(x);
  /* One workout or one meal of theirs, open (js/ui/trainerplan.js). */
  if(openOne()){var one=inside(x);if(one)return one;}
  var u=x.up,v=V.team.v||(isNewAsm(x)?"asm":"now");if(v==="plan")v="train";var h='<div class="fs tm">'+top(x.name||t("Someone"),x.gone?t("They stopped sharing."):x.lv?t("Live")+" · "+since(x.up.at):fill(t("Updated {d}"),{d:ago(u.day)}),x.gone?'':talkAct(x))
    +seg({items:[["now",t("Overview")],["train",t("Training")],["food",t("Food")],["asm",t("Answers")]],value:v,attr:"tmtab",label:x.name||t("Someone"),tabs:true,soft:true,key:"tmtab",cls:"tm-tabs"});
  return h+'<div class="tm-v2" data-k="tmv:'+v+'">'+(v==="train"?vTraining(x):v==="food"?vEating(x):v==="asm"?vAsm(x):vNow(x)+dropLink(x))+'</div>'+(/^(train|food)$/.test(v)?planBar(x):'')+'</div>';}
/* Last on their first page (it was at the foot of Answers, where nobody looked: owner, 30 Dec, "what if I need to remove a trainee"). */
function dropLink(x){return '<button class="tlink d fs-alt" data-tmdrop="'+esc(x.id)+'">'+esc(fill(t("Remove {x}"),{x:x.name||t("them")}))+'</button>';}
function openOne(){return V.team.wo!=null||V.team.ml!=null;}
/* Not in Bunyan with this trainer yet: where it stands, and the one thing to do about it. */
function vSetting(x){
  var st=function(on,b,sm){return '<li class="'+(on?'on':'')+'"><i aria-hidden="true">'+(on?fi("check"):'')+'</i><span><b>'+esc(b)+'</b>'+(sm?'<small>'+esc(sm)+'</small>':'')+'</span></li>';},sp=spaceOf(x.id);
  return '<div class="fs tm">'+top(x.name||t("Someone"),"",topAct('data-tmedit="'+esc(x.id)+'"',"sliders",t("Name and email")))
    +'<ol class="tm-steps">'+st(!!x.inv,t(x.inv?"Assessment sent":"Send the assessment"),x.inv?ago(dayOfAt(x.inv)):t("They answer it on their own phone."))
      +st(false,t("They answer it"),t("Bunyan makes a plan from the answers."))+st(false,t("You review it"),t(canLive()?"You are told when it is ready.":"They send it to you when it is ready."))+'</ol>'
    +(x.inv?'<button class="btn g tm-b" data-tmask2="'+esc(x.id)+'">'+esc(t("Send it again"))+'</button>':goBtn('data-tmask2="'+esc(x.id)+'"',esc(t("Send the assessment")),"up"))
    +(canLive()&&x.lv?'':'<button class="btn g tm-b" data-tmpaste="1">'+esc(t("Paste their message"))+'</button>')
    +'<button class="tlink fs-alt" data-tmopen="'+esc(x.id)+'">'+esc(t(sp?"Open the plan you prepared":"Prepare a plan before they join"))+'</button>'
    +dropLink(x)+'</div>';}
/* What they answered. New: the plan made from it is a tap away, and one says it has been looked at. */
function vAsm(x){
  var u=x.up,sore=(u.sore||[]).map(function(k){return esc(t(SORE[k]));}).join(S.prefs.lang==="ar"?"، ":", "),h="";
  if(isNewAsm(x))h='<section class="tm-k tm-new" data-k="tmasm"><b>'+esc(fill(t("{x} finished the assessment"),{x:x.name||t("Someone")}))+'</b><p class="tm-n">'+esc(t("Bunyan made a plan from these answers. Look at it, and change what you like."))+'</p><div class="tm-two"><button class="btn g" data-tmasmok="'+esc(x.id)+'">'+esc(t("Looks right"))+'</button><button class="btn" data-tmasmok="'+esc(x.id)+'|plan">'+esc(t("See the plan"))+'</button></div></section>';
  return h+vAnswers(u,sore);}
function vNow(x){
  var u=x.up,w=weekOf(u),hold=awaits(x),doing=!!doingNow(x),h=nowCard(x)+ownCard(x)+(x.gone||doing&&!w.sees?'':'<p class="tm-gist">'+esc(gist(u,w))+'</p>');
  if(w.old>7&&!x.gone)h+=mendBtn(x,{k:"old"},true);
  /* An answer is news for a week. */
  if(x.sent&&x.sent.ch.length&&(!answerOf(x)||daysApart(dayOfAt(x.sent.at),today())<8)){var a=answerOf(x);
    h+='<section class="tm-k" data-k="tmsent"><span class="tm-pill '+(a==="yes"?"ok":a==="no"?"bad":"")+'">'+esc(t(a==="yes"?"Accepted":a==="part"?"Accepted in part":a==="no"?"Not accepted":"Waiting for an answer"))+'</span><p class="tm-kt">'+x.sent.ch.map(sentSays).join("<br>")+'</p>'
     +'<p class="tm-n">'+esc(fill(t("You sent it {d}."),{d:ago(dayOfAt(x.sent.at))}))+(a?'':' '+esc(t("Their next update says whether they took it.")))+'</p></section>';}
  if(x.done&&daysApart(dayOfAt(x.done.at),today())<8){var dn=ansOf(x,x.done),asks=!dn&&(x.up.asks||[]).indexOf(x.done.at)>=0,said=dn&&!dn.un&&x.done.ch.length&&!dn.f.length&&!dn.no.length,no=dn?x.done.ch.filter(function(c){return dn.no.indexOf(c.f)>=0;}):[];
    h+='<section class="tm-k" data-k="tmdone"><span class="tm-pill '+(!dn?asks?"warn":"":said?"bad":dn.un||no.length?"warn":"ok")+'">'+esc(t(!dn?asks?"Waiting for an answer":"On its way":said?"Not accepted":dn.un?"They undid it":no.length===x.done.ch.length?"Not changed":"Changed"))+'</span><p class="tm-kt">'+x.done.ch.map(sentSays).join("<br>")+'</p>'
     +(asks?'<p class="tm-n">'+esc(t("The program has exercises their plan avoids, so they decide."))+'</p>':'')
     +(no.length?'<p class="tm-n">'+esc(t("Not safe for them, so it stayed as it was:"))+' '+esc(no.map(function(c){return t(LBL[c.f]);}).join(", "))+'</p>':'')+'</section>';}
  /* Sent already for it: what is worth a look waits for the answer with it. */
  /* One line for each thing: what it is, and what a tap does about it. */
  var F=w.old<=7&&!x.gone?flagsOf(x).slice(0,4):[];
  if(F.length)h+='<section class="tm-k tm-kl" data-k="tmflags">'+F.map(function(f){return '<button class="fs-row tm-fl" data-k="tf:'+f.k+'" data-tmfix="'+esc(x.id+"|"+f.k)+'"><i class="'+tone(f)+'" aria-hidden="true"></i><span class="fs-rt"><b>'+flagSays(f,x,true)+'</b><small>'+esc(t(u.may?MEND[f.k]:"Send a message"))+'</small></span><span class="ico ico-chev" aria-hidden="true"></span></button>';}).join("")+'</section>';
  if(!w.flags.length&&w.sees&&!hold&&!x.gone)h+='<button class="btn g tm-b" data-tmfix="'+esc(x.id)+'|ok">'+esc(t("Say well done"))+'</button>';
  if(u.sore&&u.sore.length||u.ache&&u.ache.length)h+='<h2 class="fs-ih">'+esc(t("Take care with"))+'</h2><section class="tm-k" data-k="tmsore">'+(u.sore||[]).map(function(k){return '<p class="tm-kt">'+esc(t(SORE[k]))+'</p>';}).join("")
    +(u.ache||[]).slice(-3).reverse().map(function(a){return '<p class="tm-kt">'+esc(exName(a[1]))+'<br><small class="tm-n">'+esc(fill(t("It hurt {d}"),{d:ago(a[0])})+(SORE[a[2]]?" · "+t(SORE[a[2]]):""))+'</small></p>';}).join("")+'</section>';
  if(u.sess||u.food){var L=stripOf(u),i=dayAt(L);
    h+='<h2 class="fs-ih">'+esc(t("The last seven days"))+'</h2><section class="tm-k tm-wkc"><div class="tm-wk" role="group">'+L.map(function(d,k){
      return '<button data-tmday="'+k+'" aria-pressed="'+(k===i)+'" class="'+d.st+(k===i?' on':'')+'" aria-label="'+esc(pretty(d.d)+", "+t(d.st==="t"?"Workout done":d.st==="m"?"Workout missed":"No workout"))+'"><span>'+esc(S.prefs.lang==="ar"?new Date(d.d+"T00:00:00").toLocaleDateString("ar-EG",{weekday:"narrow"}):wdName(isoWeekday(d.d)))+'</span><i aria-hidden="true">'+(d.st==="t"?fi("check"):d.st==="m"?fi("skip"):'')+'</i></button>';}).join("")+'</div><div class="tm-day" data-k="td:'+i+'">'+vDay(u,L[i],doing)+'</div></section>';}
  if(u.body&&w.w)h+='<h2 class="fs-ih">'+esc(t("Weight"))+'</h2><section class="tm-k"><b class="tm-big">'+wt(w.w)+'</b><p class="tm-n">'+(w.rate==null&&u.body.length>2?'':weightSays(w))+(u.goalW?' '+esc(t("Goal weight"))+' '+wt(u.goalW):'')+'</p>'+wline(u.body)+'</section>';
  return h;}
function sentSays(c){return c.f==="meals"?esc(t("A new meal plan")):esc(t(LBL[c.f]))+': '+(c.f==="program"?esc(planName(c.n)):(c.was?valSays(c.f,c.was)+ARR():'')+'<b>'+valSays(c.f,c.now)+'</b>');}

/* Whether their last update has what was sent. */
function valOf(u,f){return f==="goal"?u.goal:f==="program"?u.prog&&u.prog.program.name:f==="meals"?"":f==="steps"?u.steps:u.t?u.t[f]:null;}
function tookAll(x){return x.up.at>x.sent.at&&x.sent.ch.every(function(c){return c.f!=="meals"&&String(valOf(x.up,c.f))===String(c.f==="program"?c.n:c.now);});}

/* ---- adjusting ------------------------------------------------------------------------------- */
var STEP={kcal:50,p:5,water:250,steps:500},LBL={kcal:"Calories",p:"Protein",c:"Carbs",f:"Fat",water:"Water",steps:"Steps a day",goal:"Goal",program:"Program",meals:"Meal plan"},UNIT={kcal:"kcal",p:"g",c:"g",f:"g",water:"ml",steps:""};
function baseOf(u){return {kcal:u.t?u.t.kcal:0,p:u.t?u.t.p:0,water:u.t?u.t.water:0,steps:u.steps||0,goal:u.goal||""};}
function draftOf(x){
  /* Kept with the person, so what is changed and not sent is there the next time too (5.35). */
  var d=x.dr,b=baseOf(x.up);
  if(!d)d=x.dr=Object.assign({program:"",meals:false,note:"",b:b,at:x.up.at},b);
  if(V.team){V.team.d=d;
    /* Built in their workspace (js/ui/studio.js): kept as the rest is. What has no place of its own here (carbs, fat) beside it. */
    if(V.team.list){
      /* All that is changed is in it: what was here went into the workspace when it was opened. */
      if(V.team.whole){Object.keys(d).forEach(function(k){if(k!=="note"&&k!=="progB"&&k!=="foodB")delete d[k];});Object.assign(d,{program:"",meals:false,b:b,at:x.up.at},b);V.team.whole=null;}
      V.team.list.forEach(function(c){
      if(c.f==="program"){d.prog=c.now;d.program="";}else if(c.f==="meals"){d.food=c.now;d.meals=false;}else if(c.f==="goal"||b[c.f]!==undefined)d[c.f]=c.now;
      else d.more=(d.more||[]).filter(function(y){return y.f!==c.f;}).concat({f:c.f,was:c.was,now:c.now});});V.team.list=null;settle(x,d);saveDB();}}
  /* Theirs moved on while this page is open: what was not touched here moves with it. */
  if(d.b&&d.at!==x.up.at){Object.keys(b).forEach(function(f){if(d[f]===d.b[f])d[f]=b[f];});d.b=b;d.at=x.up.at;settle(x,d);}
  return d;}
function amt(f,v){return n(fmtN(v))+(UNIT[f]?' '+esc(t(UNIT[f])):"");}
/* ---- the coach's sheets ---------------------------------------------------------------------- */
function op(attr,on,name,sub){return '<button class="tm-op'+(on?' on':'')+'" '+attr+' role="radio" aria-checked="'+on+'"><span><b>'+name+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span><i aria-hidden="true"></i></button>';}
function noteBox(v){return '<label class="tm-in"><span>'+esc(t("What you say to them"))+'</span><textarea id="tm_note" rows="3" maxlength="400" dir="auto" placeholder="'+esc(t("Well done this week. Try…"))+'">'+esc(v||"")+'</textarea></label>';}
/* Two ways (owner, 29 Dec: "if I am amending it should be changed directly, or if I am suggesting this is up to the trainee").
   plain: words only, nothing to choose between. */
function sendBtn(x,attr,plain){
  var e='<p class="as-err" id="tm_err" aria-live="polite"></p>',how=x.lv?"":" "+t("It goes on WhatsApp.");
  if(plain||!x.up.may)return e+'<button class="btn" '+attr+'>'+esc(fill(t("Send to {x}"),{x:x.name||t("them")}))+'</button>'+(how?'<p class="tm-n tm-ctr">'+esc(how.trim())+'</p>':'');
  return e+'<button class="btn" '+attr+' data-do="1">'+esc(t("Change it"))+'</button><button class="btn g tm-b" '+attr+'>'+esc(t("Suggest it"))+'</button>'
    +'<p class="tm-n tm-ctr">'+esc(t(x.up.dir?"Change it: their plan changes and they are told. Suggest it: they say yes or no.":"They say yes to the first change. After that, Change it goes straight in.")+how)+'</p>';}
function inTheirs(x,pair){return pair?pair[x.up.ar?1:0]:"";}
function fixNow(){var a=V.sd||{},x=byId(people(),a.id);return x?{x:x,l:fixesOf(a.k,x.up,weekOf(x.up))}:null;}
SHEETS.tmfix=function(){
  var q=fixNow();if(!q)return "";var x=q.x,d=V.sd,f=weekOf(x.up).flags.filter(function(y){return y.k===d.k;})[0],l=q.l,c=l[d.i||0]||l[0];
  var says=function(o){
    if(o.k==="say")return [esc(t(d.k==="ok"?"Say well done":"Send a message")),esc(t("Nothing in the plan changes"))];
    if(o.k==="kcal")return [fill(esc(t("Raise calories to {n}")),{n:n(fmtN(o.c.now))}),esc(t("Now"))+' '+amt("kcal",o.c.was)];
    if(o.k==="p")return [fill(esc(t("Lower the protein target to {n} g")),{n:n(o.c.now)}),esc(t("Now"))+' '+amt("p",o.c.was)];
    if(o.k==="steps")return [fill(esc(t("Walk more: {n} steps a day")),{n:n(fmtN(o.c.now))}),esc(t("Now"))+' '+n(fmtN(o.c.was))];
    if(o.k==="meals")return [esc(t("Add Greek yogurt to breakfast")),fill(esc(t("{p} g protein, {k} kcal, every day")),{p:n(o.c.p),k:n(o.c.kcal)})];
    return [esc(t("Send another program")),esc(t("One with fewer or shorter days"))];};
  return '<h2>'+(f?flagSays(f,x,true):esc(fill(t("Message to {x}"),{x:x.name||t("them")})))+'</h2>'+(l.length>1?'<div role="radiogroup" class="tm-ops">'+l.map(function(o,i){var y=says(o);return op('data-tmopt="'+i+'"',o===c,y[0],y[1]);}).join("")+'</div>':'')
    +(c.k==="program"?'<button class="btn tm-b" data-tmed="'+esc(x.id)+'|program">'+esc(t("Choose the program"))+'</button>':noteBox(d.note!=null?d.note:inTheirs(x,c.n))+sendBtn(x,'data-tmfixgo="1"',!c.c));};
SHEETS.tmed=function(){
  var a=V.sd||{},x=byId(people(),a.id);if(!x)return "";
  var u=x.up,d=draftOf(x),f=a.f,h='<h2>'+esc(t(LBL[f]))+'</h2>',mine=S.programs||[];
  if(STEP[f]){var base=f==="steps"?u.steps:u.t[f],i=function(k){return hb('<button data-tmstep="'+f+'|'+(k==="minus"?-1:1)+'" aria-label="'+esc(t(k==="minus"?"Less":"More")+": "+t(LBL[f]))+'">'+fi(k)+'</button>');};
    h+='<div class="tm-st">'+i("minus")+'<span><b class="tm-v num" id="tm_v_'+f+'">'+fmtN(d[f])+'</b><small>'+esc(UNIT[f]?t(UNIT[f]):t("steps"))+'</small></span>'+i("plus")+'</div><p class="tm-n tm-ctr" id="tm_w_'+f+'">'+was(f,base,d[f])+'</p>';}
  else if(f==="goal")h+='<div role="radiogroup" class="tm-ops">'+GOAL_ORDER.map(function(g){return op('data-tmpick="goal|'+g+'"',d.goal===g,esc(t(GOALS[g].label)),g===u.goal?esc(t("What it is now")):"");}).join("")+'</div>';
  else if(f==="program")h+='<div role="radiogroup" class="tm-ops">'+op('data-tmpick="program|"',!d.program,esc(u.prog?planName(u.prog.program.name):t("Keep theirs")),esc(t("What it is now")))
    +mine.map(function(p){return op('data-tmpick="program|'+esc(p.id)+'"',d.program===p.id,esc(planName(p.name)),n((p.days||[]).filter(function(q){return (q.ex||[]).length;}).length)+' '+esc(t("days")));}).join("")+'</div>'
    +'<button class="btn g tm-b" data-tmopen="'+esc(x.id)+'">'+esc(t("Build another one"))+'</button>'+(u.prog?'<button class="tlink tm-cp" data-tmcopy="'+esc(x.id)+'">'+esc(t("Copy theirs to my programs, to edit it"))+'</button>':'');
  else h+='<div role="radiogroup" class="tm-ops">'+op('data-tmpick="meals|"',!d.meals,esc(t("Keep their meals")),"")+op('data-tmpick="meals|1"',!!d.meals,esc(t("Send my meal plan")),esc(t("It replaces theirs, if they accept")))+'</div>';
  return h+noteBox(d.note)+sendBtn(x,'data-tmout="'+esc(x.id)+'" data-now="1"')+'<button class="btn g tm-b" data-tmkeep="1">'+esc(t("Change something else too"))+'</button>';};
SHEETS.tmsend=function(){
  var x=byId(people(),(V.sd||{}).id);if(!x)return "";
  return '<h2>'+esc(fill(t("Send to {x}"),{x:x.name||t("them")}))+'</h2>'+clashCard(x,"prog")+clashCard(x,"food")+'<div class="tp-sy">'+changesOf(x).map(function(c){var l=diffOf(x,c.f);return (l.length?l:[c.f==="meals"?esc(t("A new meal plan")):sentSays(c)]).map(function(y){return '<p>'+y+'</p>';}).join("");}).join("")+'</div>'+noteBox(draftOf(x).note)+sendBtn(x,'data-tmout="'+esc(x.id)+'" data-now="1"')+(changesOf(x).length?'<button class="tlink d fs-alt" data-tpundo="1">'+esc(t("Undo all"))+'</button>':'');};
/* A person: their name, their email, the group they are in. In a workspace it is that person's (js/ui/studio.js). */
function whoNow(){return working()?S.work:byId(people(),(V.sd||{}).id)||{};}
SHEETS.tmwho=function(){
  var w=whoNow(),isNew=!w.name&&!w.pid&&!w.id,G2=[];if(!working())people().forEach(function(x){if(x.grp&&G2.indexOf(x.grp)<0)G2.push(x.grp);});
  var f=function(id,l,v,type,ph){return '<label class="tm-in"><span>'+esc(t(l))+'</span><input id="'+id+'" type="'+type+'" maxlength="80" autocomplete="off"'+(type==="email"?' inputmode="email" autocapitalize="off" dir="ltr"':'')+' value="'+esc(v||"")+'" placeholder="'+esc(t(ph))+'"></label>';};
  return '<h2>'+esc(t(isNew?"Add a trainee":"Name and email"))+'</h2>'+f("tm_wn","Name",w.name,"text","Their name")+f("tm_wm","Email",w.mail,"email","If you want to invite them by email")+f("tm_wg","Group",w.grp,"text","For example: Online, Morning")
    +(G2.length?'<div class="tm-f2">'+G2.sort().map(function(g){return '<button data-tmgrp="'+esc(g)+'">'+esc(g)+'</button>';}).join("")+'</div>':'')
    +'<p class="as-err" id="tm_err" aria-live="polite"></p><button class="btn" data-tmwhogo="'+(isNew?"new":"1")+'">'+esc(t(isNew?"Next":"Save"))+'</button>'+(isNew?'<p class="tm-n tm-ctr">'+esc(t("This stays on your phone."))+'</p>':'')
    +(w.pid&&!w.up?'<button class="tlink d fs-alt" data-tmgone="1">'+esc(t("Remove this person"))+'</button>':'');};
/* The assessment, sent: an invitation with no plan in it. */
function askThem(x){V.sheet=null;V.sd=null;openSheet("tminvite",{id:x.id,ch:[]});inviteReady(V.sd);}
/* The invitation, with the plan in it when there is one. Sealed as the sheet opens: the share sheet, the mail and
   the copy all want it inside the tap. */
function inviteReady(sd){
  var x=byId(people(),sd.id);if(!x)return;
  var msg=packInvite({from:unnamed()?"":curProfile().name,name:x.name,ar:S.prefs.lang==="ar",note:"",who:sd.who,ch:sd.ch});sd.at=msg.at;
  /* A short link where there is a server; the whole invitation in the message where there is none, or no connection. */
  if(canLive()){invite({k:"inv",v:1,id:x.id,key:x.key,m:msg}).then(function(l){sd.code=l;sd.link=1;if(V.sheet==="tminvite")render();},old);return;}
  old();function old(){seal(msg,x,true).then(function(c){sd.code=c;if(V.sheet==="tminvite")render();},function(){toast(t(FAILED));});}}
function inviteWords(x,sd){
  if(sd.link)return fill(t(sd.ch&&sd.ch.length?"Hi {x}, your training and food plan is ready in Bunyan.":"Hi {x}, answer these few questions in Bunyan. I will review your plan."),{x:x.name||""})+"\n"+sd.code;
  return fill(t(sd.ch&&sd.ch.length?"Hi {x}, your training and food plan is ready in Bunyan.":"Hi {x}, answer these few questions in Bunyan. I will review your plan."),{x:x.name||""})+"\n\n"+t("1. Open Bunyan:")+" "+location.origin+location.pathname+"\n"+t("2. Tap I was invited by a trainer.")+"\n"+t("3. Copy this whole message and paste it there.")+"\n\n"+(sd.code||"");}
SHEETS.tminvite=function(){
  var sd=V.sd||{},x=byId(people(),sd.id);if(!x)return "";
  var L=(sd.ch||[]).map(sentSays),off=sd.code?'':' disabled';
  return '<h2>'+esc(fill(t(L.length?"Invite {x}":"Send {x} the assessment"),{x:x.name||t("them")}))+'</h2>'+(L.length?'<p class="tm-n">'+esc(t("In the invitation:"))+'</p><div class="tm-r"><p><span class="tm-kt">'+L.join("<br>")+'</span></p></div>':'<p class="tm-n">'+esc(t(canLive()?"They answer it on their own phone, and you are told when it is ready to review.":"They answer it on their own phone, then send it to you to review."))+'</p>')
   +'<button class="btn" data-tminvsend="share"'+off+'>'+esc(t("Send on WhatsApp"))+'</button>'
   +'<button class="btn g tm-b" data-tminvsend="mail"'+off+'>'+esc(x.mail?fill(t("Email it to {m}"),{m:x.mail}):t("Send by email"))+'</button>'
   +'<button class="btn g tm-b" data-tminvsend="copy"'+off+'>'+esc(t("Copy it"))+'</button><p class="tm-n tm-ctr">'+esc(t(sd.link?"The link opens once, on their phone, for two weeks.":"Send it only to them: whoever has it can join in their place."))+'</p>';};
SHEETS.tminv=function(){
  return '<h2>'+esc(t("Invite someone"))+'</h2><p class="tm-n">'+esc(t("They get this on WhatsApp:"))+'</p><p class="tm-q">'+esc(inviteText())+'</p><button class="btn" data-tminvgo="1">'+esc(t("Send the invitation"))+'</button>';};
function inviteText(){return t("I'd like to follow your training in Bunyan and help with your plan.")+"\n\n"+t("1. Open Bunyan:")+" "+location.origin+location.pathname+"\n"+t("2. Profile, then Personal trainer.")+"\n"+t("3. Send me the message it makes.");}

function was(f,a,b){return esc(t(a===b?"As it is now":"Now"))+(a===b?'':' '+amt(f,a));}
function changesOf(x){
  var u=x.up,d=draftOf(x),l=[],base={kcal:u.t&&u.t.kcal,p:u.t&&u.t.p,water:u.t&&u.t.water,steps:u.steps};
  Object.keys(base).forEach(function(f){if(base[f]&&d[f]!==base[f])l.push({f:f,was:base[f],now:d[f]});});
  if(d.goal&&d.goal!==u.goal)l.push({f:"goal",was:u.goal,now:d.goal});
  var p=d.program&&(S.programs||[]).filter(function(y){return y.id===d.program;})[0];
  if(p)l.push({f:"program",was:u.prog?u.prog.program.name:"",now:packPlan({program:bare(JSON.parse(JSON.stringify(p))),own:S.myEx||[],from:curProfile().name}),n:p.name});
  if(d.meals)l.push({f:"meals",was:mealSig(u.meals),now:packPlan({slots:mealSlots(),from:curProfile().name}),n:""});
  /* Their own, changed exercise by exercise and food by food (js/ui/trainerplan.js). */
  if(d.prog&&!p)l.push({f:"program",was:u.prog?u.prog.program.name:"",now:Object.assign({},d.prog,{from:curProfile().name}),n:d.prog.program.name});
  if(d.food&&!d.meals)l.push({f:"meals",was:mealSig(u.meals),now:Object.assign({},d.food,{from:curProfile().name}),n:""});
  /* And what has no line of its own here. */
  return l.concat(d.more||[]);}
/* What was typed for them, kept as the sheet is drawn again. */
function keepForm(){var o=document.getElementById("tm_note");if(!o)return;if(V.sheet==="tmfix"){if(o.value!==o.defaultValue||V.sd.note!=null)V.sd.note=o.value;}else if(V.team&&V.team.d)V.team.d.note=o.value;}
/* → sent on WhatsApp; only then is it kept as sent. */
function sendTo(x,l,note,done,direct){
  /* Words and nothing else: that is the chat. */
  if(!l.length&&x.lv){put(x,note);tellTalk(x);if(done)done();if(V.sheet)closeSheet();else render();toast(t("Sent."));return;}
  var msg=packChanges(l,note,unnamed()?"":curProfile().name,direct),ar=x.up.ar,keep=function(){
    if(note)addLog(x,[{at:msg.at,x:note}],1,!!l.length);
    var flat=function(y){return {f:y.f,was:typeof y.was==="object"||y.f==="meals"?"":y.was,now:typeof y.now==="object"?"":y.now,n:y.n||""};};
    if(msg.do){x.done={at:msg.at,ch:l.map(flat)};
      /* Changed now: a suggestion about the same thing is no longer one. */
      if(awaits(x)){x.sent.ch=x.sent.ch.filter(function(y){return !l.some(function(z){return z.f===y.f;});});if(!x.sent.ch.length)delete x.sent;}}
    if(l.length&&V.team&&V.team.p==="person")V.team.v="now";
    if(!msg.do&&l.length){var old=awaits(x)?x.sent.ch.filter(function(y){return !l.some(function(z){return z.f===y.f;});}):[];
      x.sent={at:msg.at,fl:weekOf(x.up).flags.map(function(f){return f.k;}),ch:old.concat(l.map(function(y){return {f:y.f,was:typeof y.was==="object"||y.f==="meals"?"":y.was,now:typeof y.now==="object"?"":y.now,n:y.n||""};}))};}saveDB();if(done)done();if(V.sheet)closeSheet();else render();};
  /* Live: it is on their phone in seconds, or as soon as this one has a connection. */
  if(x.lv){var g=post(x,msg);keep();g.then(function(ok){toast(t(ok?"Sent.":"It goes as soon as you are online."));});return;}
  seal(msg,x,false).then(function(c){
    return shareIt((note?note+"\n\n":"")+(ar?"للرد: انسخ هذه الرسالة كاملة، ثم افتح في بنيان تبويب المدرب واضغط «الصقها هنا».":"To answer: copy this whole message, then in Bunyan open Trainer and tap Paste it here.")+"\n\n"+c).then(function(ok){
      if(ok)keep();});}).catch(function(){toast(t(FAILED));});}

/* ---- reading a message ------------------------------------------------------------------------- */
var ERR={no:"There is no Bunyan message in that. Copy the whole WhatsApp message and paste it here.",cut:"That message was cut short or changed on the way. Copy all of it, or ask for it again.",stranger:"That message is for someone else, or sharing with them was stopped. Ask them to share with you again.",bad:"That message could not be read. Both phones may need the latest Bunyan."};
function vPaste(){
  var d=V.team;return '<div class="fs tm">'+top(t("Paste their message"))+'<p class="tm-lead">'+esc(t("In WhatsApp, hold the message, tap Copy, then come back and tap Paste."))+'</p>'
   +goBtn('data-tmclip="1"',esc(t("Paste")),"download")
   +'<label class="tm-in"><span>'+esc(t("Or paste it here"))+'</span><textarea id="tm_txt" rows="4">'+esc(d.text||"")+'</textarea></label>'
   +'<p class="as-err" id="tm_err" role="alert">'+(d.err?esc(t(ERR[d.err]||ERR.bad)):"")+'</p><button class="btn g tm-b" data-tmread="1">'+esc(t("Read it"))+'</button>'+(d.inv?'<button class="tlink fs-alt" data-tmjoin="0">'+esc(t("Back"))+'</button>':'')+'</div>';}
function keyFor(id){var x=byId(people(),id)||byId(helpers(),id);return x?x.key:"";}
/* lv: the link it came by, when it came by one. */
function gotInvite(id,k,iv,lv){
  var hv=byId(helpers(),id);
  if(hv){var nw=iv.at>(hv.seen||0)&&!(hv.wait&&hv.wait.at>=iv.at)&&iv.ch.length;if(nw)hv.wait=joined(hv.wait,{at:iv.at,from:iv.from,note:iv.note,ch:iv.ch});
    if(lv){hv.lv=hv.met=1;delete hv.gone;doneInvite(lv).catch(function(){});}if(nw||lv)saveDB();
    V.team={p:"mine"};render();window.scrollTo(0,0);if(!nw)toast(t("You accepted that invitation already."));return;}
  V.assess=false;V.team={p:"join",id:id,key:k,inv:iv,lv:lv};render();window.scrollTo(0,0);}
function readTeam(text){
  var bad=function(e){V.team={p:"paste",err:e,inv:V.team&&V.team.inv===1?1:undefined};render();var b=document.getElementById("tm_txt");if(b)b.value="";};
  var tk=tokenIn(text);if(tk&&canLive())return fromLink(tk);
  return unseal(text,keyFor).then(function(r){
    if(r.err){bad(r.err);return;}
    if(r.msg&&r.msg.k==="up"){
      /* My own message, pasted back into my own Bunyan: nobody follows themselves by mistake. */
      if(byId(helpers(),r.id)){bad("stranger");return;}
      var u=cleanUpdate(r.msg);if(!u){bad("bad");return;}
      var x=byId(people(),r.id),isNew=!x;
      if(!x){x={id:r.id,key:r.key,name:u.name&&u.name!=="Me"?u.name:""};people().unshift(x);}
      else if(x.up&&u.at<x.up.at){V.team={p:"person",id:x.id};render();toast(t("You already have a newer update from them."));return;}
      if(u.name&&u.name!=="Me")x.name=u.name;x.at=Date.now();noteOwn(x,u);x.up=u;addLog(x,u.say);if(u.rd)x.rdBy=u.rd;saveDB();
      V.team={p:"person",id:x.id};render();window.scrollTo(0,0);toast(fill(t(isNew?"You follow {x} now.":"{x} is up to date."),{x:x.name||t("Someone")}));return;}
    if(r.msg&&r.msg.k==="inv"){
      var iv=cleanInvite(r.msg);if(!iv||byId(people(),r.id)){bad(iv?"stranger":"bad");return;}
      gotInvite(r.id,r.key,iv);return;}
    if(r.msg&&r.msg.k==="ch"){
      var h=byId(helpers(),r.id),c=h&&cleanChanges(r.msg);if(c&&!h.may)c.ch=[];if(!c||!c.ch.length&&!c.note){bad(h&&!h.may?"stranger":"bad");return;}
      if(c.note)addLog(h,[{at:c.at,x:c.note}],0,!!c.ch.length);
      if(!c.ch.length){seen(h);saveDB();V.team={p:"chat",id:h.id};render();toEnd();return;}
      if(c.do&&!isDone(h,c.at)){h.dos=(h.dos||[]).filter(function(z){return z.at!==c.at;}).concat(c).slice(-10);saveDB();V.team={p:"mine",id:h.id};render();window.scrollTo(0,0);applyDos();if(S.active)toast(t("Your plan changes when this workout is finished."));return;}
      if(isDone(h,c.at)||c.at<=(h.seen||0)||h.wait&&h.wait.at>=c.at){V.team={p:"mine",id:h.id};render();toast(t(h.wait?"You have it already. It waits for your answer below.":"You have answered that one already."));return;}
      h.wait=joined(h.wait,c);saveDB();V.team={p:"mine",id:h.id,off:{}};render();window.scrollTo(0,0);return;}
    bad("bad");});}

/* ---- what my coach suggests ------------------------------------------------------------------------ */
function valSays(f,v){return f==="goal"?esc(GOALS[v]?t(GOALS[v].label):"—"):f==="program"?esc(planName(v||"")||"—"):amt(f,v);}
/* A plan of the same name with things changed in it says which (engine/plandiff.js). */
function lineSaid(l){if(l.x&&l.x.length)return sayDiff(l.x,l.f==="meals").join("<br>")+(l.more?"<br>"+esc(fill(t("and {n} more"),{n:l.more})):"");return l.f==="meals"?esc(t("A new meal plan")):esc(t(LBL[l.f]))+': '+valSays(l.f,l.was)+ARR()+valSays(l.f,l.now);}
function whyNot(j){
  var w=whyNoCut(who()),a=j.args||{},names=function(){return esc((a.l||[]).map(function(x){return foodName({n:x});}).join(", "));};
  var M={least:["Under the least that is safe for you:","kcal"],kidney:["Too much protein with kidney disease. Your limit here is","p"],protein:["More protein than is right for you. The most is about","p"],little:["Too little protein for you. The least is about","p"],
    waterlow:["Too little water for you. The least is","water"],waterhigh:["Too much water in a day. The most is","water"],kidneywater:["With kidney disease, how much you drink is your doctor's to say. Yours stays at","water"],steps:["Too big a jump for you now. The most is about","steps"],
    carbs:["More carbs than fit in your day. The most is about","c"],fat:["More fat than fits in your day. The most is about","f"],fatlow:["Too little fat for you. The least is about","f"],
    mealslow:["Too little food for a day. You need at least","kcal"]}[j.why];
  return j.why==="hold"?esc(t(WHOCUT[w]||""))+' '+esc(t("Eating less is not safe for you now, so this stays as it is."))
    :j.why==="avoid"?esc(t("It has food you leave out:"))+' '+names():j.why==="unknown"?esc(t("What is in these is not known, and you leave some foods out:"))+' '+names()
    :j.why==="noweight"?esc(t("Log your weight first, so it can be checked.")):M?esc(t(M[0]))+' '+amt(M[1],a.k)+'.':"";}
/* What a coach suggests, on Personal trainer until it is answered. The food list is needed to judge a meal plan:
   until it is in, the card waits. Kept as it was checked when it came; judged again each time it is drawn. */
var FOODS=0;
function offOf(id){var o=V.team.off=V.team.off||{};return o[id]=o[id]||{};}
/* Answered: what was taken, for their coach to read, and nothing up to it opens again. */
function answered(h,f){
  var w=h.wait;delete h.first;h.seen=Math.max(h.seen||0,w.at);if(w.ch.length)addAns(h,w.ats||[w.at],f,[]);delete h.wait;}
/* Each message answered on its own, so that a change taken does not answer for a suggestion still waiting. */
function addAns(h,ats,f,no,un){
  var l=((h.ans||{}).l||[]).filter(function(y){return ats.indexOf(y.at)<0;}).concat(ats.map(function(a){return {at:a,f:f,no:no,un:un?1:0};})).slice(-12);
  h.ans={at:ats,f:f,l:l};h.an=(h.an||0)+1;}
function waitCard(h0){
  var c=h0.wait;if(!c)return "";
  if(c.ch.some(function(x){return x.f==="meals";})&&FOODS<2){if(!FOODS){FOODS=1;loadFoods(function(){FOODS=2;render();});}return "";}
  var off=offOf(h0.id),nm=h0.to||c.from||t("Your trainer"),W=weigh(c.ch,off),can=0,left=W.list.filter(function(r){return !r.j.same;}).length,one=c.ch.length===1;
  var h='<section class="tm-k tm-new" data-k="tmw:'+c.at+'"><div class="tm-h">'+face(nm)+'<span><b>'+esc(fill(t(h0.first&&c.ch.length?"Your plan from {x}":c.ch.length?"{x} suggests":"{x} says"),{x:nm}))+'</b><small>'+esc(ago(dayOfAt(c.at)))+'</small></span></div>';
  if(c.note)h+='<blockquote class="tm-q" dir="auto">'+esc(c.note)+'</blockquote>';
  if(c.ch.length)h+='<div class="tm-ch">'+W.list.map(function(r,i){
    /* What they have already is not a change: said only when there is nothing else. */
    if(r.j.same&&left)return '';
    var x=r.c,j=r.j,on=r.on;if(on)can++;
    var body=x.f==="program"?'<small>'+valSays("program",nowOf("program"))+ARR()+'<b>'+esc(planName(x.now.program.name))+'</b> · '+n(planSummary(x.now).days)+' '+esc(t("days"))+'</small>'
      :x.f==="meals"?'<small>'+n(planSummary(x.now).meals)+' '+esc(t("meals"))+' · '+n(fmtN(Math.round(planSummary(x.now).kcal)))+' '+esc(t("kcal"))+'</small>'
      :'<small>'+valSays(x.f,nowOf(x.f))+ARR()+'<b>'+valSays(x.f,x.now)+'</b></small>';
    /* A new goal changes the day's food with it, as choosing it oneself does: said before the yes. */
    if(x.f==="goal"&&on&&W.food)body+=["kcal","p"].filter(function(f){return W.food[f]&&W.food[f]!==num(S.goals[f]);}).map(function(f){return '<small>'+esc(t(LBL[f]))+': '+amt(f,S.goals[f])+ARR()+'<b>'+amt(f,W.food[f])+'</b></small>';}).join("");
    var nt=!j.ok?'<small class="bad">'+whyNot(j)+'</small>':j.same?'<small>'+esc(t("You have it already"))+'</small>':j.moved?'<small class="warn">'+esc(t(x.f==="meals"?"You changed your meals after this was made. Accepting replaces them.":"You changed this yourself since your last update."))+'</small>'
      :j.warn?'<small class="warn">'+esc(fill(t("{n} exercises in it are ones your plan avoids. The coach will offer to change them."),{n:j.warn}))+'</small>':"";
    var inn='<span><b>'+esc(t(LBL[x.f]))+'</b>'+body+nt+'</span>';
    return one?'<div class="tm-cr on">'+inn+'</div>':'<button class="tm-cr'+(on?' on':'')+'" data-tmtick="'+esc(h0.id)+'|'+i+'" role="checkbox" aria-checked="'+on+'"'+(j.ok&&!j.same?'':' disabled')+'>'+inn+'<i aria-hidden="true">'+(on?fi("check"):'')+'</i></button>';}).join("")+'</div>';
  var id=esc(h0.id);
  if(c.do)h+='<p class="tm-n">'+esc(fill(t("After your yes, {x}'s changes go straight into your plan. You are told each time, and can undo it."),{x:nm}))+'</p>';
  return h+(can?'<div class="tm-two"><button class="btn g" data-tmno="'+id+'">'+esc(t("No thanks"))+'</button><button class="btn" data-tmtake="'+id+'">'+esc(t(can===left?"Accept":"Accept {n}").replace("{n}",can))+'</button></div>':'<button class="btn tm-b" data-tmno="'+id+'">'+esc(t("Got it"))+'</button>')+'</section>';}

/* The program a coach sent, as one of mine and in use. */
function takeProgram(pk){
  (pk.ex||[]).forEach(function(m){if(EXDB&&EXDB[m.n]||LIB.some(function(l){return l[0].toLowerCase()===m.n.toLowerCase();}))return;var r=Object.assign({id:"u_"+uid()},m);(S.myEx=S.myEx||[]).push(r);addMine(r);});
  var src=JSON.parse(JSON.stringify(pk.program));src.id="shared";src.from=null;src.days.forEach(function(d){d.id="x";d.ex.forEach(function(e){e.id="x";});});
  var p=makeProgram(src);p.days.forEach(function(d){d.ex.forEach(function(e){var id=exIdOf(e.name);if(id)e.exId=id;});});return p;}
/* Puts what is on in place. W: as weigh gives it. → what changed, each {f,was,now}, and what it takes to go back. */
function putIn(W){
  var l=[],ok=W.list.filter(function(r){return r.on;}).map(function(r){return r.c;}),got=function(f){return ok.some(function(c){return c.f===f;});},copy=function(x){return x==null?null:JSON.parse(JSON.stringify(x));},
    was={g:copy(S.goals),goal:S.profile.goal,act:S.activeProgram,since:copy(S.progSince),ms:got("meals")?copy(S.mealSlots)||0:undefined,base:copy(S.coachBase)};
  /* The goal first: the food is worked out for it. The program last, over what is kept of the old one. */
  ok.sort(function(a,b){var o={goal:0,program:2};return (o[a.f]==null?1:o[a.f])-(o[b.f]==null?1:o[b.f]);});
  ok.forEach(function(c){
    var z=c.f==="program"&&c.now.program.name===split().name?diffProg(split(),c.now.program):c.f==="meals"?diffMeals(packPlan({slots:mealSlots()}).meals||[],c.now.meals):[];
    l.push({x:z.length&&z.length<30?z.slice(0,8).map(function(y){return y.k==="add"?{k:y.k,d:y.d,n:y.n}:y;}):undefined,more:Math.max(0,z.length-8)||undefined,f:c.f,was:nowOf(c.f),now:c.f==="program"?c.now.program.name:c.f==="meals"?"":c.now});
    if(c.f==="goal"){S.profile.goal=c.now;if(W.food)["kcal","p"].forEach(function(f){if(W.food[f]&&W.food[f]!==num(S.goals[f])){l.push({f:f,was:num(S.goals[f]),now:W.food[f]});S.goals[f]=W.food[f];}});}
    else if(c.f==="program")addProgram(takeProgram(c.now),true);
    else if(c.f==="meals")S.mealSlots=slotsOf(c.now.meals);
    else S.goals[c.f]=c.now;});
  if(got("kcal")||got("p")||got("goal")){var g=S.goals,fat=goalOf(S.profile.goal).fat||.28;if(!got("f"))g.f=Math.round(num(g.kcal)*fat/9);if(!got("c"))g.c=Math.max(50,Math.round((num(g.kcal)-num(g.p)*4-g.f*9)/4));
    /* These are the coach's own targets now, whichever program is on: the plan check does not offer to undo a yes. */
    if(S.coachBase){S.coachBase.kcal=num(g.kcal);S.coachBase.p=num(g.p);}rebase("food");}
  if(got("program"))rebase("train");
  var now={g:copy(S.goals),goal:S.profile.goal,act:S.activeProgram,pr:got("program")?progSig(S.activeProgram):"",ms:got("meals")?mealSig(packPlan({slots:mealSlots()})):""};
  return {l:l,un:{was:was,now:now}};}
/* Back to what it was, each thing only if it is still as it was put: what they changed since is theirs. */
function progSig(id){var p=(S.programs||[]).filter(function(x){return x.id===id;})[0];return p?JSON.stringify([p.name,p.days]).length+":"+JSON.stringify([p.name,p.days]).split("").reduce(function(a,c){return (a*31+c.charCodeAt(0))|0;},7):"";}
function putBack(u){
  var w=u.was,n=u.now;
  Object.keys(w.g||{}).forEach(function(k){if(S.goals[k]===n.g[k])S.goals[k]=w.g[k];});
  if(S.profile.goal===n.goal)S.profile.goal=w.goal;
  if(n.act!==w.act&&S.activeProgram===n.act&&(S.programs||[]).some(function(p){return p.id===w.act;})){
    var np=(S.programs||[]).filter(function(p){return p.id===n.act;})[0],its=function(s){return !!s&&np.days.some(function(d){return d.id===s.dayId;});},
      /* Trained with, or changed by them since: it stays in their list. */
      used=np&&(n.pr!==progSig(n.act)||its(S.active)||(S.sessions||[]).some(its));
    S.activeProgram=w.act;if(w.since)S.progSince=w.since;else delete S.progSince;if(!used)S.programs=S.programs.filter(function(p){return p.id!==n.act;});}
  if(w.ms!==undefined&&mealSig(packPlan({slots:mealSlots()}))===n.ms){if(w.ms)S.mealSlots=w.ms;else delete S.mealSlots;}
  if(w.base)S.coachBase=w.base;else delete S.coachBase;}
function kept(h,l,at){h.hist=[{d:today(),at:at||0,l:l}].concat(h.hist||[]).slice(0,30);}
function take(id){
  var h=byId(helpers(),id),mine=CUR;if(!h||!h.wait)return;
  var keep=JSON.stringify({hist:h.hist||null,wait:h.wait,ans:h.ans||null,seen:h.seen||0,dir:h.dir||0,first:h.first||0}),W=weigh(h.wait.ch,offOf(h.id));
  if(!W.list.some(function(r){return r.on;}))return;
  var r=putIn(W);if(h.wait.do&&!h.app)h.dir=1;
  answered(h,W.list.filter(function(r){return r.on||r.j.same;}).map(function(r){return r.c.f;}));kept(h,r.l);
  saveDB();V.team={p:"mine",id:h.id};render();window.scrollTo(0,0);
  var many=r.l.length>1;
  toast(t(h.lv?"Your plan is changed.":many?"{n} changes made. Send your week so they see them.":"Changed. Send your week so they see it.").replace("{n}",r.l.length),function(){
    /* Another profile opened meanwhile is another person. */
    if(CUR!==mine)return;
    putBack(r.un);var k=JSON.parse(keep),h2=byId(helpers(),h.id);if(h2){["hist","ans"].forEach(function(f){if(k[f])h2[f]=k[f];else delete h2[f];});h2.seen=k.seen;h2.wait=k.wait;if(k.dir)h2.dir=1;else delete h2.dir;if(k.first)h2.first=1;h2.an=(h2.an||0)+1;}saveDB();render();});}
/* What a coach changed (not suggested): put in at once, for someone who said yes to that; the unsafe part never. Not in the
   middle of a workout, and only with the lists of foods and exercises there to judge it by. */
/* Another before the first was looked at: one card for both, one line for each thing, and Undo goes back past both. */
function didMore(a,b){
  if(!a||a.ok)return b;var l=a.l.map(function(x){return Object.assign({},x);});
  b.l.forEach(function(y){var x=l.filter(function(z){return z.f===y.f;})[0];if(x)x.now=y.now;else l.push(y);});
  return {at:b.at,ats:a.ats.concat(b.ats),note:b.note||a.note,l:l,no:a.no.filter(function(y){return !b.no.concat(b.l).some(function(z){return z.f===y.f;});}).concat(b.no),uns:a.uns.concat(b.uns)};}
var DOING=0;
function applyDos(){
  var who=CUR,l=helpers().filter(function(h){return h.dos&&h.dos.length;});if(!l.length||DOING||!S.onboarded)return;
  l.forEach(function(h){if(h.may&&h.dir&&!h.app)return;
    /* Not said yes to yet: the first waits as a suggestion does, and says what a yes means. */
    h.dos.forEach(function(c){if(h.may)h.wait=Object.assign(joined(h.wait,c),{do:1});});delete h.dos;saveDB();if(!V.sheet&&V.tab!=="food")render();});
  l=l.filter(function(h){return h.dos;});if(!l.length||S.active||S.run)return;
  DOING=1;loadExDB(function(){loadFoods(function(){
    DOING=0;if(CUR!==who||S.active)return;
    l.forEach(function(h){(h.dos||[]).sort(function(a,b){return a.at-b.at;}).forEach(function(c){
        if(isDone(h,c.at))return;
        /* Older than what is in already, read late or a second time: never over the newer. */
        var had=c.ch.length,dof=h.dof=h.dof||{};c.ch=c.ch.filter(function(y){return !(dof[y.f]>=c.at);});
        if(had&&!c.ch.length){addAns(h,[c.at],[],[]);return;}
        var W=weigh(c.ch,{}),no=W.list.filter(function(r){return !r.j.ok;}).map(function(r){return {f:r.c.f,j:{why:r.j.why,args:r.j.args}};});
        /* A program with exercises their sore spots or health rule out is not put in unasked: it waits, and says so. */
        if(W.list.some(function(y){return y.on&&y.j.warn;})){delete c.do;h.wait=joined(h.wait,c);return;}
        var r=putIn(W);W.list.forEach(function(y){if(y.on||y.j.same)dof[y.c.f]=c.at;});
        /* A suggestion about the same thing has been overtaken. */
        if(h.wait&&h.wait.at<c.at&&h.wait.ch.length){h.wait.ch=h.wait.ch.filter(function(y){return !(dof[y.f]===c.at);});if(!h.wait.ch.length&&!h.wait.note){addAns(h,h.wait.ats||[h.wait.at],[],[]);delete h.wait;}}
        addAns(h,[c.at],W.list.filter(function(y){return y.on||y.j.same;}).map(function(y){return y.c.f;}),no.map(function(y){return y.f;}));
        if(r.l.length)kept(h,r.l,c.at);delete h.first;
        if(r.l.length||no.length||c.note)h.did=didMore(h.did,{at:c.at,ats:[c.at],note:c.note,l:r.l,no:no,uns:r.l.length?[r.un]:[]});});
      delete h.dos;});
    saveDB();if(!V.sheet&&!V.assess)render();});});}

function page(){var p=(V.team||{}).p;return p==="people"?vPeople():p==="person"?vPerson():p==="chat"?vChat(top)||vMine():p==="paste"?vPaste():p==="join"?vJoin():p==="link"?vLink():vMine();}
function go(o){pushNav();V.team=o;render();window.scrollTo(0,0);}

ACT.tmstop=function(_,id){endPair(byId(helpers(),id));S.helpers=helpers().filter(function(x){return x.id!==id;});saveDB();V.team={p:"mine"};render();toast(t("Sharing stopped."));};
/* The last one gone, a trainer is still a trainer: the page stays, empty. */
ACT.tmdrop=function(_,id){if(isTrainer())S.prefs.trainer=1;endPair(byId(people(),id));dropSpace(id);S.people=people().filter(function(x){return x.id!==id;});saveDB();
  /* Back where they were opened from, the step spent: an arrow left behind led to this same list. */
  var b=cameFrom();if(b&&b.team&&b.team.p==="people"){goBack();return;}V.team={p:"people"};render();};
var ON=false;
function register(){
  if(ON)return;ON=true;planTaps({byId:byId,draftOf:draftOf,changesOf:changesOf,top:top,setsOf:setsOf,wt:wt,ago:ago,push:pushNav,goal:function(g){return valSays("goal",g);},mine:function(){return mealSlots();}});
  studioTaps(inviteReady);initLive();
  assistant({needs:needs,lineOf:lineOf,flagSays:flagSays,mend:function(f){return MEND[f.k];}});
  key("asto",function(D){closeSheet();go({p:"person",id:D.asto});return;});
  key("aswords",function(D){var x=byId(people(),D.aswords);if(!x)return;V.sheet=null;go({p:"chat",id:x.id,txt:weekWords(x)});return;});
  key("tmlink",function(D){var h=byId(helpers(),D.tmlink);if(!h||!h.lk)return;shareIt(fill(t("Follow my training in Bunyan: {l}"),{l:h.lk.l}));return;});
  key("tmall",function(D){var h=byId(helpers(),D.tmall);if(!h)return;h.see=ALL.slice();h.may=true;h.dir=1;saveDB();render();return;});
  key("tmgolive",function(D){var h=byId(helpers(),D.tmgolive);if(!h)return;h.lv=1;delete h.met;delete h.told;saveDB();if(V.sheet)closeSheet();render();window.scrollTo(0,0);return;});
  key("tmown",function(D){var x=byId(people(),D.tmown);if(!x)return;delete x.own;saveDB();render();return;});
  key("tmdidok",function(D){var h=byId(helpers(),D.tmdidok);if(!h||!h.did)return;h.did={at:h.did.at,ok:1};saveDB();render();return;});
  key("tmundo",function(D){var h=byId(helpers(),D.tmundo),d=h&&h.did;if(!d||!(d.uns||[]).length)return;d.uns.slice().reverse().forEach(putBack);addAns(h,d.ats,[],[],1);h.hist=(h.hist||[]).filter(function(y){return !y.at||d.ats.indexOf(y.at)<0;});h.did={at:d.at,ok:1};saveDB();render();toast(t("As it was. Your trainer sees that you undid it."));return;});
  key("tmlinkgo",function(){fromLink(V.team.tk);return;});
  key("tmlinkcopy",function(){navigator.clipboard.writeText(location.origin+location.pathname+"#j="+V.team.tk).then(function(){toast(t("Copied."));},function(){toast(t(FAILED));});return;});
  key("tmtell",function(){var on=!telling();setTell(on).then(function(r){render();toast(t(r==="on"?"Notifications are on.":r==="no"?"Notifications are off for Bunyan in your phone's settings.":"Notifications are off."));},function(){toast(t("Something went wrong. Try again in a minute."));});return;});
  key("tmjoin",function(D){if(D.tmjoin==="1")join();else{V.team=null;if(!S.onboarded){V.assess=true;V.asd=draftFrom();}else V.team={p:"mine"};render();window.scrollTo(0,0);}return;});
  key("tmadd2",function(){openSheet("tmwho",{});return;});
  has("tmfl",function(D){V.team.fl=D.tmfl;render();return;});
  key("tmgrp",function(D){var e=document.getElementById("tm_wg");if(e)e.value=D.tmgrp;return;});
  key("tmopen",function(D){var x=byId(people(),D.tmopen);if(x)openStudio(x,mealSig,takeProgram,x.up&&(answerOf(x)||x.done&&ansOf(x,x.done)),x.up&&x.up.may?changesOf(x):[]);return;});
  key("tmwhogo",function(D){
    var g=function(i){return String((document.getElementById(i)||{}).value||"").trim();},nm=g("tm_wn").slice(0,40),m=g("tm_wm"),gr=g("tm_wg").slice(0,24),e=document.getElementById("tm_err");
    if(!nm){e.textContent=t("Write their name first.");return;}
    if(m&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)){e.textContent=t("That email doesn't look right.");return;}
    if(D.tmwhogo==="new"){var p=newPair(),x={id:p.id,key:p.key,name:nm,mail:m,grp:gr,at:Date.now(),made:1};people().unshift(x);saveDB();if(V.team&&V.team.p==="people")pushNav();V.team={p:"person",id:x.id};askThem(x);return;}
    var w=whoNow();w.name=nm;w.mail=m;w.grp=gr;if(working())ACT.renameprofile(nm);saveDB();closeSheet();return;});
  key("tmgone",function(){askConfirm({title:fill(t("Remove {x}?"),{x:S.work.name}),icon:"trash",danger:true,body:t("The plan you were building for them is deleted from this phone."),cta:t("Remove"),act:"tmgone",data:S.work.pid});return;});
  ACT.tmgone=function(_,id){leave(function(){if(isTrainer())S.prefs.trainer=1;endPair(byId(people(),id));S.people=people().filter(function(x){return x.id!==id;});saveDB();dropSpace(id);V.team={p:"people"};});};
  key("tminvsend",function(D){
    var sd=V.sd,x=byId(people(),sd.id);if(!x||!sd.code)return;var w=inviteWords(x,sd),done=function(){x.inv=Date.now();if(sd.link){x.lv=1;x.lk={l:sd.code,at:Date.now()};delete x.gone;openRoom(x);}x.sig=sd.sig;if(sd.ch&&sd.ch.length)x.sent={at:sd.at,fl:[],ch:sd.ch.map(function(c){return {f:c.f,was:"",now:typeof c.now==="object"?"":c.now,n:c.n||""};})};saveDB();if(V.sheet)closeSheet();else render();};
    if(D.tminvsend==="copy"){navigator.clipboard.writeText(w).then(function(){toast(t("Copied. Paste it in WhatsApp."));done();},function(){toast(t(FAILED));});return;}
    /* A mail link holds only so much on some phones: a long one goes through the share sheet, which has Mail in it. */
    if(D.tminvsend==="mail"&&w.length<7000){location.href="mailto:"+encodeURIComponent(x.mail||"").replace(/%40/g,"@")+"?subject="+encodeURIComponent(t("Your plan in Bunyan"))+"&body="+encodeURIComponent(w);done();return;}
    shareIt(w).then(function(ok){if(ok)done();});return;});
  document.addEventListener("input",function(ev){if(ev.target.id==="tm_say"){V.team.txt=ev.target.value;grow(ev.target);return;}if(ev.target.id!=="tm_q")return;var q=ev.target.value.trim().toLowerCase();V.team.q=q;document.querySelectorAll("#app [data-n]").forEach(function(e){e.hidden=!!q&&e.dataset.n.toLowerCase().indexOf(q)<0;});});
  key("tmnew",function(){var f=V.team.f,o=document.getElementById("tm_to"),nm=String(o&&o.value||"").trim();
    if(!nm){toast(t("Write their name first."));if(o)o.focus();return;}
    var me=document.getElementById("tm_me"),mn=me?String(me.value||"").trim():"";
    if(me&&!mn){toast(t("Write your name, so they know it is you."));me.focus();return;}
    if(mn&&ACT.renameprofile)ACT.renameprofile(mn);
    var p=newPair();helpers().push({id:p.id,key:p.key,to:nm.slice(0,40),see:ALL.slice(),may:true,dir:1,at:Date.now(),sentAt:0});if(canLive())helpers()[helpers().length-1].lv=1;saveDB();V.team={p:"mine",id:p.id};render();window.scrollTo(0,0);return;});
  /* The plan they look after, on its own page. */
  key("tmplan",function(D){pushNav();V.team=null;V.fplan=null;if(D.tmplan==="train"){V.tab="train";V.train="plan";V.tplan="program";}else{V.tab="food";V.fplan="plan";}render();window.scrollTo(0,0);return;});
  key("tmsel",function(D){go({p:"mine",id:D.tmsel});return;});
  key("tmadd",function(){if(V.sheet)closeSheet();go({p:"mine",add:1});return;});
  key("tmsend",function(D){var h=byId(helpers(),D.tmsend);if(!h)return;prepare(h);var r=READY[h.id];
    var go=function(x){shareIt(x).then(function(ok){if(!ok)return;h.sentAt=Date.now();saveDB();render();});};
    if(r&&r.text)go(r.text);else updateText(h).then(go,function(){toast(t(FAILED));});return;});
  key("tmstop",function(D){var h=byId(helpers(),D.tmstop);if(!h)return;askConfirm({title:fill(t("Stop sharing with {x}?"),{x:h.to}),icon:"leave",body:t("Nothing more is sent, and what they suggest no longer opens. They keep what you already sent."),cta:t("Stop sharing"),act:"tmstop",data:h.id});return;});
  key("tmdrop",function(D){var x=byId(people(),D.tmdrop);if(!x)return;askConfirm({title:fill(t("Remove {x}?"),{x:x.name||t("them")}),icon:"leave",body:t("Their updates are deleted from this phone. Theirs is not touched."),cta:t("Remove"),act:"tmdrop",data:x.id});return;});
  key("tctalk",function(D){var x=pairOf(D.tctalk);if(!x)return;if(seen(x))saveDB();go({p:"chat",id:x.id});toEnd();return;});
  key("tcsend",function(D){
    var x=pairOf(D.tcsend),v=x&&wrote(x);if(!v)return;
    if(x.lv&&canLive()){put(x,v);clearBox();tellTalk(x).then(function(){var l=x.log[x.log.length-1];if(!navigator.onLine&&l.x===v)toast(t("It goes as soon as you are online."));});return;}
    /* No server: a trainer's words are read by their Bunyan too, so they go locked; a trainee's go as they are, and come in with the next update. */
    var at=Date.now(),ok=function(y){if(y){put(x,v,at);clearBox();}};
    if(x.see||!x.up){shareIt(v).then(ok);return;}
    seal(Object.assign(packChanges([],v,unnamed()?"":curProfile().name),{at:at}),x,false).then(function(c){return shareIt(v+"\n\n"+t(x.see?"To keep it in our chat: copy this whole message, then in Bunyan open Trainee, Paste their message.":"To keep it in our chat: copy this whole message, then in Bunyan open Trainer and tap Paste it here.")+"\n\n"+c);}).then(ok).catch(function(){toast(t(FAILED));});return;});
  key("tmask2",function(D){var x=byId(people(),D.tmask2);if(x)askThem(x);return;});
  key("tmedit",function(D){openSheet("tmwho",{id:D.tmedit});return;});
  key("tmreview",function(D){go({p:"person",id:D.tmreview,v:"asm"});return;});
  key("tmasmok",function(D){var a=D.tmasmok.split("|"),x=byId(people(),a[0]);if(!x||!x.up||!x.up.asm)return;x.asmOk=x.up.asm.at;V.team.v=a[1]||"now";saveDB();render();window.scrollTo(0,0);return;});
  has("tmtab",function(D){V.team.v=D.tmtab;render();return;});
  key("tmperson",function(D){go({p:"person",id:D.tmperson});return;});
  has("tmday",function(D){V.team.day=+D.tmday;render();return;});
  key("tminv",function(){openSheet("tminv");return;});
  key("tminvgo",function(){shareIt(inviteText()).then(function(ok){if(ok)closeSheet();});return;});
  /* The food list first: a way to mend the protein may be a food. */
  key("tmfix",function(D){var a=D.tmfix.split("|");loadFoods(function(){openSheet("tmfix",{id:a[0],k:a[1],i:0});});return;});
  has("tmopt",function(D){V.sd.i=+D.tmopt;V.sd.note=null;render();return;});
  key("tmfixgo",function(D){keepForm();var q=fixNow();if(!q)return;var o=q.l[V.sd.i||0]||q.l[0],e=document.getElementById("tm_note"),nt=(e?e.value:"").trim();
    if(!o.c&&!nt){document.getElementById("tm_err").textContent=t("Write a few words first.");return;}
    sendTo(q.x,o.c?[{f:o.c.f,was:o.c.was,now:o.c.now}]:[],nt,null,!!D.do);return;});
  key("tmed",function(D){var a=D.tmed.split("|");keepForm();if(!V.team||V.team.p!=="person"||V.team.id!==a[0]){V.sheet=null;go({p:"person",id:a[0]});}openSheet("tmed",{id:a[0],f:a[1]});return;});
  key("tmpick",function(D){var a=D.tmpick.split("|"),x=byId(people(),V.sd.id),d;if(!x)return;keepForm();d=draftOf(x);d[a[0]]=a[0]==="meals"?!!a[1]:a[1];delete d[a[0]==="meals"?"food":a[0]==="program"?"prog":"_"];saveDB();render();return;});
  key("tmkeep",function(){keepForm();closeSheet();return;});
  /* What is changed and not sent yet: listed with the words that go with it, then sent. */
  key("tmout",function(D){var x=byId(people(),D.tmout);if(!x)return;
    if(!D.now){openSheet("tmsend",{id:x.id});return;}
    keepForm();var l=changesOf(x),nt=((V.team.d||{}).note||"").trim();
    if(!l.length&&!nt){document.getElementById("tm_err").textContent=t("Change something, or write a note first.");return;}
    var sg=V.team.sig;sendTo(x,l,nt,function(){if(sg){x.sig=sg;saveDB();}delete x.dr;saveDB();if(V.team)V.team.d=V.team.list=V.team.sig=null;},!!D.do);return;});
  key("tmask",function(){shareIt(t("Could you send me an update? In Bunyan: Trainer, Send my week."));return;});
  key("tmpaste",function(){go({p:"paste"});return;});
  key("tmclip",function(){var f=document.getElementById("tm_txt"),hand=function(){toast(t("Paste it into the box, then Read it."));if(f)f.focus();};
    try{navigator.clipboard.readText().then(function(x){if(f)f.value=x;readTeam(x);},hand);}catch(e){hand();}return;});
  key("tmread",function(){readTeam((document.getElementById("tm_txt")||{}).value||"");return;});
  /* One step on one figure: its own line, nothing else drawn. */
  key("tmstep",function(D){var a=D.tmstep.split("|"),f=a[0],x=byId(people(),V.team.id);if(!x)return;var d=draftOf(x),u=x.up,lo=f==="kcal"?800:STEP[f],base=f==="steps"?u.steps:u.t[f];
    d[f]=Math.max(lo,Math.round((d[f]+(+a[1])*STEP[f])/STEP[f])*STEP[f]);
    var v=document.getElementById("tm_v_"+f),w=document.getElementById("tm_w_"+f);if(v)v.textContent=fmtN(d[f]);if(w)w.innerHTML=was(f,base,d[f]);if(v)v.classList.toggle("ch",d[f]!==base);saveDB();syncBar(x);return;});
  key("tmcopy",function(D){var x=byId(people(),D.tmcopy);if(!x||!x.up.prog)return;keepForm();var p=takeProgram(x.up.prog);p.name=(planName(x.up.prog.program.name)+" · "+(x.name||"")).slice(0,60);addProgram(p,false);V.team.d.program=p.id;saveDB();render();
    toast(fill(t("{x} is in My program, All programs. Edit it there, then come back and send it."),{x:p.name}));return;});
  has("tmtick",function(D){var a=D.tmtick.split("|"),o=offOf(a[0]);o[a[1]]=!o[a[1]];render();return;});
  key("tmtake",function(D){take(D.tmtake);return;});
  key("tmno",function(D){var h=byId(helpers(),D.tmno);if(!h||!h.wait)return;answered(h,weigh(h.wait.ch,{}).list.filter(function(r){return r.j.same;}).map(function(r){return r.c.f;}));saveDB();render();return;});}

export {applyDos, fromLink, needs, page, readTeam, register, studioHome, studioTag};
