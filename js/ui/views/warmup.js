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
import {S, travelGear} from "../../state.js";
import {fmtW} from "../../units.js";
import {esc, num} from "../../util.js";
import {V} from "../view.js";
import {holdLabel, holdState} from "../hold.js";
import {bodyView} from "../../data/bodymap.js";

var TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
var PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>';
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
var STAIRS='<svg class="wu-stairs" viewBox="0 0 72 40" aria-hidden="true" focusable="false"><path d="M2 38h16v-10h16v-10h16v-10h20"/><path class="wu-st-f" d="M62 8V1l7 3-7 3"/></svg>';

var PULSE={
  gym:"Easy bike, rower or a brisk walk. Breathing harder, still able to talk.",
  gymBack:"Easy recumbent bike, the seat with a back, or a brisk walk. Breathing harder, still able to talk.",
  gymLow:"Easy bike or elliptical, nothing that lands hard. Breathing harder, still able to talk.",
  home:"March or jog on the spot, then a few jumping jacks. Breathing harder, still able to talk.",
  homeLow:"March on the spot, then step side to side, no jumping. Breathing harder, still able to talk.",
  run:"Walk briskly, then jog easily. Breathing harder, still able to talk.",
  walk:"Walk, easy at first, then brisk. Breathing harder, still able to talk."};

/* The warm-up: a short header with how far along it is, then one card per step (the
   pulse, the moves, the ramp-up sets), and Start pinned at the bottom with what comes
   after it. The why is behind a fold, not a paragraph in the way. */
function vWarm(a){
  var w=warmOf(a);
  if(!w)return "";
  var done=a.wuDone||{},pk="wp";
  var keys=[pk].concat((w.fix||[]).map(function(d){return d.name;})).concat(w.own?[]:w.drills.map(function(d){return d.name;}));
  var nDone=keys.filter(function(k){return done[k];}).length;
  var h='<section class="wu wu2">'
   /* The warm-up's picture: the runner on the steps, behind the header (the workout's
      ground is flat, so it lives in the card). */
   +'<div class="wu-art" aria-hidden="true"></div>'
   /* What the day trains, lit on the figure, front and back: what the drills warm up. */
   +(w.focus.length?'<div class="wu-fig" aria-hidden="true">'+(function(){var lit={};w.focus.forEach(function(m){lit[m]="p";});
      return bodyView(lit,"f","","","wu-fb")+bodyView(lit,"b","","","wu-fb");})()+'</div>':'')
   +'<div class="wu-head"><span class="shk">'+t("Before you start")+' · '+t("About {n} min").replace("{n}",w.min)+'</span>'
   +'<h1>'+t("Warm-up")+'</h1>'
   +(w.focus.length?'<p class="sub">'+esc(t("for {m}").replace("{m}",muscles(w.focus)))+'</p>':'')
   +'<div class="wu-prog" data-k="wuprog"><span class="num">'+esc(t("{d} of {n} done").replace("{d}",nDone).replace("{n}",keys.length))+'</span>'
   +'<i aria-hidden="true"><b style="width:'+Math.round(nDone/keys.length*100)+'%"></b></i></div></div>';
  var step=0;
  /* 1. Pulse: timed as a whole, so it can run while you get on the bike. */
  var phs=holdState(pk);
  h+='<div class="wu-step wu-card wu-pcard"><div class="wu-sh"><b>'+(++step)+'</b><span>'+t("Raise your pulse")+'</span>'+ECG+'</div>'
   +'<div class="wu-row wu-pulse'+(done[pk]?' did':'')+'" data-k="wp">'
   +'<button class="wu-tick" data-wutick="'+pk+'" aria-pressed="'+(done[pk]?"true":"false")+'" aria-label="'+esc(t("Done")+": "+t("Raise your pulse"))+'">'+TICK+'</button>'
   +'<button class="wu-ex wu-txt" data-wutick="'+pk+'" aria-hidden="true" tabindex="-1">'+esc(t(PULSE[w.pulse.how]))+'</button>'
   +'<button class="wu-hold'+(phs?' timing':'')+'" data-hold="'+pk+'" data-secs="'+w.pulse.min*60+'" data-side="0" data-holdn="'+pk+'" data-holdt="'+pk+'"'
   +(phs?' style="--p:'+phs.p.toFixed(3)+'"':'')+' aria-label="'+esc(t(phs?"Stop the timer":"Start the timer"))+'">'
   +PLAY+'<span class="hold-l">'+esc(holdLabel(pk,w.pulse.min*60))+'</span></button></div></div>';
  /* 2. The squat check's corrective work: roll, stretch, wake up (the book's order). */
  if((w.fix||[]).length){
    var FK={roll:"Roll",stretch:"Stretch",wake:"Wake up"};
    h+='<div class="wu-step wu-card wu-fix"><div class="wu-sh"><b>'+(++step)+'</b><span>'+t("For your squat check")+'</span></div>';
    w.fix.forEach(function(d,i){
      h+=row("wf"+i,d.name,t(FK[d.kind])+" · "+doseOf(d),d.sec,d.side,done[d.name],"data-wutick");});
    h+='<details class="wu-why"><summary>'+t("Why")+'</summary><p>'
     +esc(t("Your squat check showed {f}. Tight muscles are calmed and lengthened first, then the weak ones are woken up, so the lifts that follow move better.")
       .replace("{f}",faultWords((S.profile||{}).faults||[])))+'</p></details></div>';}
  /* 3. The drills for what the day trains, or a word that the plan has its own. */
  if(w.own)
    h+='<div class="wu-step wu-card"><div class="wu-sh"><b>'+(++step)+'</b><span>'+t("Move what you'll train")+'</span></div>'
     +'<p class="wu-note">'+t("Your plan opens with its own mobility work. Do that next, as the session lists it.")+'</p></div>';
  else if(w.drills.length){
    h+='<div class="wu-step wu-card"><div class="wu-sh"><b>'+(++step)+'</b><span>'+t("Move what you'll train")+'</span></div>';
    w.drills.forEach(function(d,i){
      h+=row("wd"+i,d.name,doseOf(d),d.sec,d.side,done[d.name],"data-wutick");});
    h+='</div>';}
  /* 3. Ramp-up sets on the first heavy lift. */
  if(w.ramp){
    h+='<div class="wu-step wu-card"><div class="wu-sh"><b>'+(++step)+'</b><span>'
     +esc(t("Ramp up to {ex}").replace("{ex}",exName(w.ramp.name)))+'</span></div>';
    if(w.ramp.sets.length)
      h+='<div class="wu-ramp wu-ramp2">'+rampSteps(w.ramp.sets,w.ramp.work)+'</div>'
       /* Logged where they are done (owner, 27 Oct): Start puts them on the lift as
          warm-up rows (W), their weights filled in. */
       +'<p class="wu-note">'+esc(t("Start the workout and they're on {ex} as warm-up sets (W), filled in.").replace("{ex}",exName(w.ramp.name)))+'</p>';
    else h+='<div class="wu-stairw">'+STAIRS+'<p class="wu-note">'+t("Build up over two or three lighter sets to your first working weight.")+'</p></div>';
    h+='<details class="wu-why"><summary>'+t("Why")+'</summary>'
     +'<p>'+t("Lighter sets, short rests, nothing near failure. They get you ready, and count for nothing in volume or records.")
     +(w.moreLifts?' '+t("Each big lift after it: one lighter set of five first."):'')+'</p>'
     +'<p>'+t("Moving drills now, held stretches at the end: a long hold just before lifting can take a little off your strength for a while.")+'</p></details></div>';}
  /* Start stays in reach at the bottom, with what follows it. */
  /* The pulse's timer stays in sight at the bottom while it runs, the list free to
     scroll (owner, 27 Oct). The same timer as the row's: hold.js paints both. */
  h+='<div class="wu-foot">'
   +'<button class="wu-hold wu-hold-mini'+(phs?' timing':'')+'" data-hold="'+pk+'" data-secs="'+w.pulse.min*60+'" data-side="0" data-holdn="'+pk+'" data-holdt="'+pk+'"'
   +(phs?' style="--p:'+phs.p.toFixed(3)+'"':'')+' aria-label="'+esc(t("Stop the timer"))+'">'
   +'<span class="wu-hm-k">'+esc(t("Raise your pulse"))+'</span><span class="hold-l num">'+esc(holdLabel(pk,w.pulse.min*60))+'</span></button>'
   +(a.entries[0]?'<p class="wu-then"><span>'+t("Then")+'</span> <b>'+esc(exName(a.entries[0].name))+'</b></p>':'')
   +'<div class="wu-acts"><button class="btn wu-go" data-wugo="1">'+t("Start the workout")+'</button>'
   +'<button class="btn g wu-skip" data-wuskip="1">'+t("Skip warm-up")+'</button></div></div>'
   +'</section>';
  return h;}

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

export {coolCard, coolFor, vWarm, warmOf, warmShown};
