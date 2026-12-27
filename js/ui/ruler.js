/* Bunyan — a number picked on a ruler
   The assessment's height and weight (owner, 19 Dec: the style of Lyfta's assessment): a
   ruler under the field that a finger slides sideways, the value under the centre line
   written into the field as it moves, with a light tick on each whole step. The field is
   still the place the number lives: typing into it (the app's keypad) moves the ruler to
   match, and the assessment reads only the field (handlers/fields.js onInput). Nothing
   here re-renders: the field's value is set and an input event sent, as typing would.

   Markup (views/assess.js ruler): <div class="asrul" data-rul="FIELD_ID" data-min data-max
   data-step data-tick> with a track of the full width inside. The ruler is always drawn
   left to right, Arabic too: it is a scale, like the numbers on it. */
import {isReduced} from "./motion.js";
import {tap} from "./view.js";

var setting=null,own=false;
function num(x){var n=parseFloat(x);return isFinite(n)?n:0;}
function geo(r){
  return {min:num(r.getAttribute("data-min")),max:num(r.getAttribute("data-max")),
    step:num(r.getAttribute("data-step"))||1,tick:num(r.getAttribute("data-tick"))||8,def:num(r.getAttribute("data-def"))};}
function round(v,step){var d=String(step).split(".")[1];return +(Math.round(v/step)*step).toFixed(d?d.length:0);}
/* The ruler moved to a value, without answering its own scroll. */
function place(r,v){
  /* An empty field: the ruler starts at a usual figure, and nothing is written until it moves. */
  var g=geo(r);if(!isFinite(v)||v<=0)v=g.def||(g.min+g.max)/2;
  v=Math.max(g.min,Math.min(g.max,v));
  setting=r;r.scrollLeft=(v-g.min)/g.step*g.tick;
  r.setAttribute("data-at",String(round(v,g.step)));
  requestAnimationFrame(function(){if(setting===r)setting=null;});}
/* A wheel (lstats.js restSheet): a column of choices that snaps, the one in the middle
   picked. data-at is its index; the item in it marked, a light tick on each step. */
function wheelScroll(w){
  var it=w.querySelector(".whl-i");if(!it)return;
  var ih=it.offsetHeight||44,n=w.children.length,i=Math.max(0,Math.min(n-1,Math.round(w.scrollTop/ih)));
  if(String(i)===w.getAttribute("data-at"))return;
  var was=w.children[+w.getAttribute("data-at")];if(was){was.classList.remove("on");was.setAttribute("aria-selected","false");}
  w.setAttribute("data-at",String(i));w.children[i].classList.add("on");w.children[i].setAttribute("aria-selected","true");tap("light");}
/* The figure over a ruler moving fast (owner, 27 Dec: "the numbers doesn't animate smoothly when I …
   move the scroller fast"): a scroll reports where it is once a frame, ten kilos on from the last,
   and "78" and "78.5" are not as wide. So the figure counts its way there, a share of what is left
   each frame, always with the scale's decimals. A short move is shown as it is. */
var GL=null;
function said(v,step){var d=String(step).split(".")[1];return v.toFixed(d?d.length:0);}
function glide(f,from,to,step){
  if(isReduced()||Math.abs(to-from)<=step*2){GL=null;f.value=said(to,step);return;}
  var run=GL&&GL.f===f;GL={f:f,at:from,to:to,step:step};f.value=said(round(from,step),step);
  if(run)return;
  var go=function(){
    var s=GL;if(!s||!s.f.isConnected||document.activeElement===s.f&&!s.f.readOnly){if(s&&s.f.isConnected)s.f.value=said(s.to,s.step);GL=null;return;}
    var left=s.to-s.at,by=Math.max(s.step,Math.abs(left)*.4);
    s.at=Math.abs(left)<=by?s.to:s.at+(left>0?by:-by);
    s.f.value=said(round(s.at,s.step),s.step);
    if(s.at===s.to){GL=null;return;}
    requestAnimationFrame(go);};
  requestAnimationFrame(go);}
function onScroll(ev){
  var r=ev.target;if(r&&r.classList&&r.classList.contains("whl")){if(setting!==r)wheelScroll(r);return;}
  if(!r||!r.classList||!r.classList.contains("asrul"))return;
  if(setting===r)return;
  var g=geo(r),v=round(g.min+Math.round(r.scrollLeft/g.tick)*g.step,g.step);
  v=Math.max(g.min,Math.min(g.max,v));
  if(String(v)===r.getAttribute("data-at"))return;
  var was=num(r.getAttribute("data-at"));r.setAttribute("data-at",String(v));
  var f=document.getElementById(r.getAttribute("data-rul"));if(!f)return;
  /* What is kept is where the ruler is, at once; what is seen glides there. */
  var seen=GL&&GL.f===f?GL.at:was;
  f.value=said(v,g.step);own=true;try{f.dispatchEvent(new Event("input",{bubbles:true}));}finally{own=false;}
  glide(f,seen,v,g.step);
  if(Math.floor(v)!==Math.floor(was))tap("light");}
/* Typing into the field moves its ruler. */
function onInput(ev){
  var f=ev.target;if(own||!f||!f.id)return;
  var r=document.querySelector('.asrul[data-rul="'+f.id+'"]');if(!r||setting===r)return;
  GL=null;var v=num(f.value);if(v)place(r,v);}
/* After a render: a ruler is put at its field's value when it is new, or when its scale
   or the field changed under it (kilograms to pounds). */
function syncRulers(){
  var ws=document.querySelectorAll(".whl");
  for(var j=0;j<ws.length;j++){var w=ws[j];if(w.__placed)continue;w.__placed=true;
    var it=w.querySelector(".whl-i");setting=w;w.scrollTop=num(w.getAttribute("data-at"))*((it&&it.offsetHeight)||44);
    (function(w){requestAnimationFrame(function(){if(setting===w)setting=null;});})(w);}
  var rs=document.querySelectorAll(".asrul[data-rul]");
  for(var i=0;i<rs.length;i++){var r=rs[i],f=document.getElementById(r.getAttribute("data-rul"));
    var k=[r.getAttribute("data-min"),r.getAttribute("data-max"),r.getAttribute("data-step"),f?f.value:""].join("|");
    /* Drawn again with nothing changed, the markup has no data-at: put back (3.82). */
    if(r.__placed===k&&r.hasAttribute("data-at"))continue;r.__placed=k;place(r,f?num(f.value):0);}}
function bindRulers(){
  document.addEventListener("scroll",onScroll,true);
  document.addEventListener("input",function(ev){if(ev.target&&!ev.target.closest(".asrul"))onInput(ev);},true);}
export {bindRulers, syncRulers};
