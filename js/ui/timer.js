/* Bunyan — the workout's timer (owner, 19 Dec)
   A countdown and a stopwatch, for what the rest timer does not cover: a timed hold, a
   carry, a stretch, intervals. Opened from the workout's ⋯; it keeps running when the
   sheet is closed, and a countdown that runs out sounds the rest alarm (where the phone
   lets a page play sound) and buzzes where it can.

   Like the session clock it is worked out from timestamps, never counted by an
   interval: a phone that suspends the page comes back to the right figure. The interval
   below only repaints the digits and the ring, in place, while the sheet is open, and
   notices a countdown reaching zero. */
import {t} from "../i18n/dict.js";
import {esc} from "../util.js";
import {render} from "./render.js";
import {alarmStart, alarmStop, buzz, seg, toast, V} from "./view.js";

var STEP=10,MAX=99*60;
var TM={mode:"cd",dur:120,left:120,end:0,run:false,done:false,swRun:false,swFrom:0,swAcc:0};

function cdLeft(){return TM.run?Math.max(0,(TM.end-Date.now())/1000):TM.left;}
function swMs(){return TM.swAcc+(TM.swRun?Date.now()-TM.swFrom:0);}
function mmss(s){s=Math.max(0,Math.ceil(s));return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");}
function swText(ms){var cs=Math.floor(ms/10),s=Math.floor(cs/100);
  return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")+","+String(cs%100).padStart(2,"0");}

var R=88,C=2*Math.PI*R;
function ringOff(){var f=TM.dur>0?cdLeft()/TM.dur:0;return (C*(1-Math.max(0,Math.min(1,f)))).toFixed(1);}

function timerSheet(){
  var cd=TM.mode==="cd",b='<h2>'+esc(t("Timer"))+'</h2>';
  b+=seg({items:[["cd",t("Countdown")],["sw",t("Stopwatch")]],value:TM.mode,attr:"tmrmode",cls:"tmr-seg",label:t("Timer"),key:"tmrseg"});
  if(cd){
    b+='<div class="tmr-face'+(TM.done?' done':'')+'" data-k="tmrface"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="tmr-t" cx="100" cy="100" r="'+R+'"/>'
     +'<circle class="tmr-v" id="tmrRing" cx="100" cy="100" r="'+R+'" stroke-dasharray="'+C.toFixed(1)+'" stroke-dashoffset="'+ringOff()+'" transform="rotate(-90 100 100)"/></svg>'
     +'<b class="num" id="tmrT" dir="ltr" role="timer" aria-live="off">'+mmss(cdLeft())+'</b>'
     +(TM.done?'<span class="tmr-up">'+esc(t("Time is up"))+'</span>':'')+'</div>'
     +'<div class="tmr-acts">'
     +'<button class="tmr-b" data-tmradj="-'+STEP+'" aria-label="'+esc(t("{n} seconds less").replace("{n}",STEP))+'"><span class="num">−'+STEP+'</span></button>'
     +'<button class="tmr-go'+(TM.run?' on':'')+'" data-tmrgo="cd">'+esc(t(TM.run?"Pause":TM.done?"Start again":"Begin"))+'</button>'
     +'<button class="tmr-b" data-tmradj="'+STEP+'" aria-label="'+esc(t("{n} seconds more").replace("{n}",STEP))+'"><span class="num">+'+STEP+'</span></button></div>'
     +(TM.run||TM.done||TM.left!==TM.dur?'<div class="tmr-rw"><button class="btn d sm tmr-reset" data-tmrreset="cd">'+esc(t("Reset"))+'</button></div>':'');}
  else{
    b+='<div class="tmr-face sw" data-k="tmrface"><b class="num" id="tmrT" dir="ltr" role="timer" aria-live="off">'+swText(swMs())+'</b></div>'
     +'<div class="tmr-acts sw"><button class="tmr-b" data-tmrreset="sw"'+(TM.swRun||!TM.swAcc?' disabled':'')+'>'+esc(t("Reset"))+'</button>'
     +'<button class="tmr-go'+(TM.swRun?' on':'')+'" data-tmrgo="sw">'+esc(t(TM.swRun?"Stop":"Begin"))+'</button></div>';}
  b+='<p class="tiny tmr-n">'+esc(t("Keeps running when you close this. Where the phone allows sound, the end of a countdown sounds the alarm."))+'</p>';
  return b;}

/* The digits and the ring, in place. */
function paintTimer(){
  var el=document.getElementById("tmrT");if(!el)return;
  if(TM.mode==="cd"){el.textContent=mmss(cdLeft());var rg=document.getElementById("tmrRing");if(rg)rg.setAttribute("stroke-dashoffset",ringOff());}
  else el.textContent=swText(swMs());}

function endCountdown(){
  TM.run=false;TM.left=0;TM.done=true;
  alarmStart();buzz([200,120,200,120,200]);
  if(V.sheet==="tmr")render();else toast(t("Time is up"));}
setInterval(function(){
  if(TM.run&&TM.end<=Date.now()){endCountdown();return;}
  if(V.sheet==="tmr"&&(TM.run||TM.swRun))paintTimer();},100);

/* The taps (js/ui/handlers/session.js). */
function timerMode(m){if(m==="cd"||m==="sw")TM.mode=m;render();}
function timerGo(m){
  var now=Date.now();
  if(m==="sw"){if(TM.swRun){TM.swAcc+=now-TM.swFrom;TM.swRun=false;}else{TM.swFrom=now;TM.swRun=true;}}
  else if(TM.run){TM.left=Math.max(0,(TM.end-now)/1000);TM.run=false;}
  else{alarmStop();if(TM.done||TM.left<=0){TM.left=TM.dur;TM.done=false;}
    if(TM.left>0){TM.end=now+TM.left*1000;TM.run=true;}}
  render();}
/* ±10 s: while it runs, to the time left; stopped, to the time it is set to. */
function timerAdj(d){
  d=+d||0;
  if(TM.run){var left=Math.min(MAX,Math.max(0,cdLeft()+d));TM.end=Date.now()+left*1000;if(left>TM.dur)TM.dur=Math.ceil(left);}
  else{TM.done=false;alarmStop();var base=TM.left===TM.dur?TM.dur:TM.left,v=Math.min(MAX,Math.max(STEP,Math.round(base+d)));
    if(TM.left===TM.dur)TM.dur=v;TM.left=v;if(TM.left>TM.dur)TM.dur=TM.left;}
  render();}
function timerReset(m){
  if(m==="sw"){TM.swRun=false;TM.swAcc=0;}
  else{alarmStop();TM.run=false;TM.done=false;TM.left=TM.dur;}
  render();}

export {paintTimer, timerAdj, timerGo, timerMode, timerReset, timerSheet};
