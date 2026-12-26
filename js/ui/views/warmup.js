/* Bunyan — the warm-up step and the cool-down card
   The warm-up is the workout's first screen, before the first exercise: raise the
   pulse, the drills for what the day trains, the lighter sets that lead up to the
   first heavy lift. One button starts the workout, one skips it; the ⋯ menu brings
   it back. The cool-down is a card on the Workout complete sheet: a stretch for
   each muscle worked, each with a hold timer. What they contain comes from
   js/engine/warmup.js; this file only draws it. */
import {correctiveFor, FAULTS_ASK} from "../../engine/corrective.js";
import {featOn} from "../../engine/feat.js";
import {avoids, limitsOf} from "../../engine/plan.js";
import {t, tm} from "../../i18n/dict.js";
import {exName} from "../../i18n/exnames.js";
import {barKg, recommend} from "../../engine/formulas.js";
import {cooldownFor, warmupFor} from "../../engine/warmup.js";
import {loadInstructions} from "../../data/exercises.js";
import {S, travelGear} from "../../state.js";
import {fmtW} from "../../units.js";
import {esc, num} from "../../util.js";
import {V} from "../view.js";
import {holdLabel, holdState} from "../hold.js";
import {bodyView} from "../../data/bodymap.js";

var TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
var PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>';
var STOPI='<svg class="stop" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg>';
var INFO='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.2"/></svg>';

/* The weight the first set of an exercise will be done at: the recommendation
   from last time, or the plan's starting weight. 0 when neither is known. */
function workKg(e){
  var r=null;try{r=recommend(e);}catch(err){}
  return (r&&num(r.w))||num(e.planned&&e.planned.w0)||0;}

/* The squat check's corrective work for this person (engine/corrective.js), without
   what a health condition rules out (lying down). */
function fixOf(){
  var f=(S.profile||{}).faults||[];if(!f.length)return null;
  var lim=limitsOf(S.profile);
  return correctiveFor(f,{avoid:function(n){return avoids(n,lim);}});}
/* Where you train (the assessment's answer, or travel mode's kit while away) and your
   limits decide what the warm-up asks for, as they decide the plan. */
function warmOf(a){
  var lim=limitsOf(S.profile);
  return warmupFor(a.entries,{work:workKg,gear:travelGear()||S.gear||null,bar:barKg(),fix:fixOf(),
    limits:lim,avoid:function(n){return avoids(n,lim);}});}

/* The warm-up shows before the first set of a session, unless it is switched off;
   from the ⋯ menu it shows whenever asked for. */
function warmShown(a){
  if(!a||!a.entries||!a.entries.length)return false;
  if(a.warm==="open")return true;
  if(a.warm!=null||!featOn("warm"))return false;
  if(a.entries.some(function(e){return e.sets&&e.sets.length;}))return false;
  return !!warmOf(a);}

function faultWords(ids){
  var m={};FAULTS_ASK.forEach(function(x){m[x[0]]=x[1];});
  return ids.filter(function(i){return m[i];}).map(function(i){return t(m[i]).toLowerCase();}).join(S.prefs.lang==="ar"?"، ":", ");}
function muscles(list){
  return list.map(function(m){return tm(m).trim().toLowerCase();}).join(S.prefs.lang==="ar"?"، ":", ");}

function doseOf(d){
  if(d.sec)return d.sec+" "+t("s")+(d.side?" "+t("/ side"):"");
  return d.n+" "+(d.side?t("/ side"):t("reps"));}

/* A drill or a stretch: tick, the exercise, ⓘ for how, and a hold timer when it is
   held rather than repeated. The name ticks it as the circle does (owner, 27 Oct): the
   whole row is the target, not a small circle to hunt for. */
function row(key,name,dose,secs,side,done,tickAttr){
  var hs=secs?holdState(key):null;
  return '<div class="wu-row'+(done?' did':'')+'" data-k="'+key+'">'
   +'<button class="wu-tick" '+tickAttr+'="'+esc(name)+'" aria-pressed="'+(done?"true":"false")+'" aria-label="'
   +esc(t("Done")+": "+exName(name))+'">'+TICK+'</button>'
   /* No photo: a list of photos and drawings that load at different moments flickers,
      and reads like a printout. The name opens how to do it. */
   +'<button class="wu-ex" '+tickAttr+'="'+esc(name)+'" aria-hidden="true" tabindex="-1">'
   +'<span class="wu-t"><span class="wu-n">'+esc(exName(name))+'</span><span class="wu-d">'+esc(dose)+'</span></span></button>'
   +'<button class="wu-info" data-exdetail="'+esc(name)+'" aria-label="'+esc(t("How to do it")+": "+exName(name))+'">'+INFO+'</button>'
   +(secs?'<button class="wu-hold'+(hs?' timing':'')+'" data-hold="'+key+'" data-secs="'+secs+'" data-side="'+(side?1:0)
     +'" data-holdn="'+esc(name)+'" data-holdt="'+key+'"'+(hs?' style="--p:'+hs.p.toFixed(3)+'"':'')
     +' aria-label="'+esc(t(hs?"Stop the timer":"Start the timer")+": "+exName(name))+'">'
     +PLAY+'<span class="hold-l">'+esc(holdLabel(key,secs))+'</span></button>':'')
   +'</div>';}

/* The pulse step's heartbeat: a trace that runs while its timer does. */
var ECG='<svg class="wu-ecg" viewBox="0 0 96 24" aria-hidden="true" focusable="false"><path pathLength="100" d="M0 14h22l4-6 4 6h8l3 6 5-18 5 22 3-10h10l4-5 4 5h24"/></svg>';
/* The ramp-up as what it is: steps climbing to the working weight, each bar as tall as
   its share of that weight. With no weights known yet, the steps alone. */
function rampSteps(sets,work){
  var top=num(work)||Math.max.apply(null,sets.map(function(s){return num(s.w);}).concat([1]));
  return sets.map(function(s){var f=Math.max(.14,Math.min(1,num(s.w)/top));
      return '<span class="wu-rs"><i aria-hidden="true" style="--f:'+f.toFixed(2)+'"></i><b>'+esc(fmtW(s.w))+'</b> × '+s.r+'</span>';}).join("")
   +'<span class="wu-rs work"><i aria-hidden="true" style="--f:1"></i>'+esc(t("then"))+' <b>'+esc(fmtW(work))+'</b></span>';}

var PULSE={
  gym:"Easy bike, rower or a brisk walk. Breathing harder, still able to talk.",
  gymBack:"Easy recumbent bike, the seat with a back, or a brisk walk. Breathing harder, still able to talk.",
  gymLow:"Easy bike or elliptical, nothing that lands hard. Breathing harder, still able to talk.",
  home:"March or jog on the spot, then a few jumping jacks. Breathing harder, still able to talk.",
  homeLow:"March on the spot, then step side to side, no jumping. Breathing harder, still able to talk.",
  run:"Walk briskly, then jog easily. Breathing harder, still able to talk.",
  walk:"Walk, easy at first, then brisk. Breathing harder, still able to talk."};

/* One move of the warm-up, a line: its circle ticks it, its name opens how to do it (owner, 26 Dec; until then the whole
   line ticked); at its end how many, or, when it is held, its timer. The circle's tap is as tall as the line and reaches the
   name, so it is not a small one to hunt for. */
function move(key,d,done){
  var hs=d.sec?holdState(key):null,nm=exName(d.name);
  return '<div class="fw-mv'+(done?' did':'')+'" data-k="'+key+'"><button class="fw-mt" data-wutick="'+esc(d.name)+'" aria-pressed="'+(done?"true":"false")+'" aria-label="'+esc(t("Done")+": "+nm)+'">'
   +'<i aria-hidden="true">'+TICK+'</i></button><button class="fw-mn" data-exdetail="'+esc(d.name)+'" aria-label="'+esc(nm+". "+t("How to do it"))+'"><span>'+esc(nm)+'</span></button>'
   +(d.sec?'<button class="fw-md hold'+(hs?' timing':'')+'" data-hold="'+key+'" data-secs="'+d.sec+'" data-side="'+(d.side?1:0)+'" data-holdn="'+esc(d.name)+'" data-holdt="'+key+'" aria-label="'
      +esc(t(hs?"Stop the timer":"Start the timer")+": "+nm)+'"><span class="hold-l">'+esc(holdLabel(key,d.sec))+'</span>'+(d.side&&!hs?'<span class="fw-x2"> × 2</span>':'')+'</button>'
     :'<button class="fw-md" data-exdetail="'+esc(d.name)+'" aria-label="'+esc(d.n+" "+(d.side?t("/ side"):t("reps"))+". "+t("How to do it")+": "+nm)+'"><bdi class="num" dir="ltr">'+d.n+(d.side?" × 2":"")+'</bdi></button>')+'</div>';}
function movesOf(w){return (w.fix||[]).concat(w.own?[]:w.drills);}
/* The warm-up (owner, 25 Dec, Figma "Workout · simpler"): what the day trains lit on the
   figure, front and back, the pulse with its clock, the moves, Start. The lighter sets that
   lead to the first lift are its first circles once the workout starts (W). How to do each
   move, and why, is behind the figures (wuSheet). */
/* The steps of every exercise are one file: fetched while the page is looked at, so the first name tapped opens at once. */
var FETCHED=false;
function fetchSteps(){if(FETCHED)return;FETCHED=true;setTimeout(function(){loadInstructions(function(){});},400);}
function vWarm(a){
  fetchSteps();
  var w=warmOf(a);
  if(!w)return "";
  var done=a.wuDone||{},pk="wp",phs=holdState(pk),lit={},secs=w.pulse.min*60,fx=(w.fix||[]).length;
  w.focus.forEach(function(m){lit[m]="p";});
  var h='<section class="wu fw-pane fw-wu"><button class="fw-body" data-sheet="fwwarm" aria-label="'+esc(t("How to do it")+". "+t("About {n} min").replace("{n}",w.min))+'">'
   +bodyView(lit,"f","","","fw-b")+bodyView(lit,"b","","","fw-b")+'</button>'
   /* The name opens what the figure opens, as on an exercise (owner, 26 Dec). */
   +'<h1 class="fw-n"><button class="fw-nb" data-sheet="fwwarm">'+t("Warm-up")+'</button></h1>'
   +'<div class="fw-pulse'+(done[pk]?' did':'')+'" data-k="wp"><button class="fw-pb'+(phs?' timing':'')+'" data-hold="'+pk+'" data-secs="'+secs+'" data-side="0" data-holdn="'+pk+'" data-holdt="'+pk+'"'
   +(phs?' style="--p:'+phs.p.toFixed(3)+'"':'')+' aria-label="'+esc(t(phs?"Stop the timer":"Start the timer")+": "+t("Raise your pulse"))+'"><i aria-hidden="true">'+(done[pk]?TICK:PLAY)+STOPI+'</i>'
   +'<span class="hold-l num" dir="ltr">'+esc(holdLabel(pk,secs))+'</span></button>'
   +'<button class="fw-ph" data-sheet="fwwarm" aria-label="'+esc(t("Raise your pulse")+": "+t(PULSE[w.pulse.how]))+'">'+ECG+'</button></div>'
   +'<div class="fw-mvs">'+movesOf(w).map(function(d,i){return move(i<fx?"wf"+i:"wd"+(i-fx),d,done[d.name]);}).join("")
   +(w.own?'<p class="fw-own">'+t("Your plan opens with its own mobility work. Do that next, as the session lists it.")+'</p>':'')+'</div>'
   +'<div class="fw-foot"><button class="log" data-wugo="1"><span>'+t("Start ").trim()+'</span><span class="log-c" aria-hidden="true">'+PLAY.replace("<svg",'<svg class="solid"')+'</span></button>'
   +'<button class="fw-skip" data-wuskip="1" aria-label="'+esc(t("Skip warm-up"))+'">'+t("Skip")+'</button></div></section>';
  return h;}
/* Behind the figures ("fwwarm"): what to do for the pulse, how each move is done, the lighter
   sets waiting on the first lift, and why. */
function wuSheet(){
  var a=S.active,w=a&&warmOf(a);if(!w)return "";
  var b='<h2>'+t("Warm-up")+'</h2><p class="tiny">'+esc(t("About {n} min").replace("{n}",w.min)+(w.focus.length?" · "+t("for {m}").replace("{m}",muscles(w.focus)):""))+'</p>'
   +'<h3 class="se-h">'+t("Raise your pulse")+'</h3><p class="shsub">'+esc(t(PULSE[w.pulse.how]))+'</p>';
  var ms=movesOf(w);
  if(ms.length)b+='<h3 class="se-h">'+t("Move what you'll train")+'</h3><div class="list">'+ms.map(function(d){
    return '<button class="item" data-exdetail="'+esc(d.name)+'"><span>'+esc(exName(d.name))+'</span><span class="pill">'+esc(doseOf(d))+'</span><span class="chev">›</span></button>';}).join("")+'</div>';
  if((w.fix||[]).length)b+='<h3 class="se-h">'+t("For your squat check")+'</h3><p class="shsub">'
     +esc(t("Your squat check showed {f}. Tight muscles are calmed and lengthened first, then the weak ones are woken up, so the lifts that follow move better.")
       .replace("{f}",faultWords((S.profile||{}).faults||[])))+'</p>';
  if(w.ramp)b+='<h3 class="se-h">'+esc(t("Ramp up to {ex}").replace("{ex}",exName(w.ramp.name)))+'</h3>'
     +(w.ramp.sets.length?'<div class="wu-ramp wu-ramp2">'+rampSteps(w.ramp.sets,w.ramp.work)+'</div><p class="shsub">'
        +esc(t("Start the workout and they're on {ex} as warm-up sets (W), filled in.").replace("{ex}",exName(w.ramp.name)))+'</p>'
       :'<p class="shsub">'+t("Build up over two or three lighter sets to your first working weight.")+'</p>')
     +'<p class="shsub">'+t("Lighter sets, short rests, nothing near failure. They get you ready, and count for nothing in volume or records.")
     +(w.moreLifts?' '+t("Each big lift after it: one lighter set of five first."):'')+'</p>';
  return b+'<p class="shsub">'+t("Moving drills now, held stretches at the end: a long hold just before lifting can take a little off your strength for a while.")+'</p>';}

/* The cool-down for a finished session, worked out once, at the finish. */
function coolFor(entries){
  if(!featOn("cool"))return null;
  return cooldownFor(entries,{avoid:function(n){return avoids(n,limitsOf(S.profile));}});}

function coolCard(c){
  if(!c||!c.stretches||!c.stretches.length)return "";
  var done=V.cdDone||{};
  var h='<section class="cd"><div class="cd-h"><span>'+t("Cool down")+'</span><span class="cd-m">'
   +t("About {n} min").replace("{n}",c.min)+'</span></div>'
   /* No instruction under the title (owner, 19 Dec): each stretch's ⓘ says how. */;
  c.stretches.forEach(function(s,i){
    h+=row("cd"+i,s.name,s.sec+" "+t("s")+(s.side?" "+t("/ side"):""),s.sec,s.side,done[s.name],"data-cdtick");});
  return h+'</section>';}

export {coolCard, coolFor, vWarm, warmOf, warmShown, wuSheet};
