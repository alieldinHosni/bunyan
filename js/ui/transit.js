/* Bunyan — one way a page moves
   Owner, 10 Nov: the motion worked from the dock and not from a swipe, the background
   blended on one page and not another, a page jumped as it landed. Each came from a route
   that moved pages in its own way: a tab tapped, a tab swiped, a plan page's tab tapped or
   swiped, a page opened or closed, the back swipe on the Home Screen. Each had its own
   duration, its own curve, its own idea of when the ground's picture changed and of what
   the page coming in showed while it moved.

   They all ask here now:
   - PAGE: the one duration and curve a page travels with. A tap gives it the whole
     duration; a finger that has already brought the page part of the way gives it what
     is left of it (gestureMs), never less than MIN_MS, so a flick is not a jump.
   - The page coming in is held at the first frame of its entrance while it moves
     (entranceAtStart for a copy of it, entranceHold for the real page drawn under a
     gesture) and plays it as it lands (entranceGo): the drawing draws in, the bars fill,
     the figures count, whichever way it came.
   - The ground's picture changes with the page, over the same time and curve
     (js/ui/bgart.js reads PAGE; under a finger it follows the finger: bgFollow). */
import {countTo, isReduced} from "./motion.js";
import {syncMore} from "./view.js";

/* 300 ms (owner, 18 Dec: "as fast as the one in Claude"): the same curve, sooner done;
   it was 520. */
var PAGE={ms:300,ease:"cubic-bezier(0.22, 1, 0.36, 1)"};
var MIN_MS=180;
/* What is left of the travel when a finger let go at dx of a width w. */
function gestureMs(dx,w){
  w=w||1;return Math.max(MIN_MS,Math.min(PAGE.ms,Math.round((w-Math.abs(dx||0))/w*PAGE.ms)));}

/* What render.js animates as it appears, marked the same way on a copy. */
var ENTER=".empty,.setrow[data-k],.list .item[data-k],.bar,.sess [data-k]:not(input)";
function anims(el){return el&&el.getAnimations?el.getAnimations({subtree:true}):[];}
/* A copy of the page coming in (a swipe's peek), held at its entrance's first frame: the
   drawings undrawn, the bars empty, the chart lines undrawn, the figures at 0. */
function entranceAtStart(w){
  if(!w||isReduced())return;
  w.querySelectorAll(".art.draw").forEach(function(a){a.classList.add("go");});
  w.querySelectorAll(ENTER).forEach(function(e){e.setAttribute("data-anim","peek");});
  w.querySelectorAll("svg path.line").forEach(function(p){var len=0;try{len=p.getTotalLength();}catch(e){}
    if(len){p.style.strokeDasharray=len;p.style.strokeDashoffset=len;p.setAttribute("data-anim","peek");}});
  w.querySelectorAll("[data-count-to]").forEach(function(e){var dp=+e.getAttribute("data-count-dp")||0;
    e.textContent=dp?(0).toFixed(dp):"0";e.setAttribute("data-count","0");});
  anims(w).forEach(function(a){try{a.pause();a.currentTime=0;}catch(e){}});}
/* The real page, drawn under a gesture (the back swipe draws the page before under the
   finger): its entrance, already begun by the render, waits at its start for the landing. */
function entranceHold(el){
  if(!el||isReduced())return;
  anims(el).forEach(function(a){try{a.pause();a.currentTime=0;}catch(e){}});}
/* Landed: the entrance plays. counts: a copy's figures count up with it. */
function entranceGo(el,counts){
  if(!el||isReduced())return;
  /* Only what was held: an animation already at its end stays there. Played again, the
     copy's own slide started over from where the finger let go and the page that had
     just arrived came in a second time (owner, 16 Nov: "it flashes, and bounce"). */
  anims(el).forEach(function(a){try{if(a.playState==="paused")a.play();}catch(e){}});
  if(counts)el.querySelectorAll("[data-count-to]").forEach(function(e){var dp=+e.getAttribute("data-count-dp")||0;
    countTo(e,e.getAttribute("data-count-to"),dp?{format:function(v){return Number(v).toFixed(dp);}}:undefined);});}

/* A page brought in by a swipe arrives finished (owner, 25 Nov: "sometimes it flashes,
   sometimes it waits a second then flashes … I am sick of this inconsistency"). The copy
   the finger drags and the real page that replaces it as it lands must look the same, or
   the swap is seen: so neither plays an entrance. Every animation in it is taken to its
   end at once, except the drawings' draw-in (.art), which runs on from the copy to the
   page (art.js peekArts). Finished, an animation stays finished: it does not run again
   later, as one turned off for a moment and back on did. */
function settle(el){
  if(!el)return;
  anims(el).forEach(function(a){
    var t=a.effect&&a.effect.target;
    if(t&&t.closest&&t.closest(".art"))return;
    /* a loop (a live dot's pulse) is not an entrance: it carries on */
    var tm=a.effect&&a.effect.getTiming?a.effect.getTiming():null;
    if(tm&&tm.iterations===Infinity)return;
    try{a.finish();}catch(e){}});}

/* ---- a picture that opens into its page, and closes back into it (4.85) ----------------
   Owner, 28 Dec, of the meals on Food: "need the animation while it transitions to the next page
   to be better and smoother, same when I am getting back". The two pages were one to the app, so
   a meal's page was patched together out of the day's, piece by piece. Now what was tapped is what
   opens: the meal's circle grows into the plate at the top of its page as the rest of the day
   fades and the meal comes up; back, the plate goes home into its circle. A planned food the
   same, from its row to its picture.
   from, to: a selector on the page left and on the one opened, of the same thing. zoomFrom
   before the page is redrawn, zoomTo after it. Opacity and transform only; nothing is left. */
/* The page left and the one coming in change over the same time, one going as the other comes: faded one
   after the other, the whole screen went pale between them, a flash (owner, 28 Dec: "make sure nothing is
   flashing in these pages"). */
var ZOOM={ms:380,out:160,late:10,rest:190,ease:"cubic-bezier(0.32, 0.72, 0, 1)"},_zoom=null;
/* The round part of it: a plate's rim without its fork and knife. */
function roundOf(el){return (el.querySelector(".fd-rim")||el.querySelector(".fs-mph,i")||el).getBoundingClientRect();}
/* All of the page but what carries el. */
function aside(root,el){
  var out=[];for(var e=el;e&&e!==root;e=e.parentElement)[].forEach.call(e.parentElement.children,function(k){if(k!==e)out.push(k);});
  return out;}
/* The cards el stands in: they are of its page, so their ground and edge go and come with the rest of it. Left
   as they were, an empty white box lay over the page coming in until it had landed. */
function cardsOf(root,el){
  var out=[];for(var e=el.parentElement;e&&e!==root;e=e.parentElement){var c=getComputedStyle(e);
    if(c.backgroundColor!=="rgba(0, 0, 0, 0)"||parseFloat(c.borderTopWidth)||c.boxShadow!=="none")out.push([e,{backgroundColor:c.backgroundColor,borderColor:c.borderTopColor,boxShadow:c.boxShadow},{backgroundColor:"transparent",borderColor:"transparent",boxShadow:"none"}]);}
  return out;}
/* The transform that puts el's round part on the rect r. */
function onto(el,r){
  var b=el.getBoundingClientRect(),c=roundOf(el),k=r.width/(c.width||1);
  return "translate("+(r.left-b.left-(c.left-b.left)*k)+"px,"+(r.top-b.top-(c.top-b.top)*k)+"px) scale("+k+")";}
function zoomFrom(app,from,to){
  if(isReduced()||!app.animate)return null;
  if(_zoom)_zoom();
  var el=app.querySelector(from);if(!el)return null;
  var r=roundOf(el);if(r.bottom<0||r.top>(window.innerHeight||800)||!r.width)return null;
  return {g:setAside(app),el:el,r:r,to:to};}
/* The page being left, itself, not a copy: a copied picture is decoded again, and every one on the
   page went blank for a frame. The page is written anew after this (render.js, replace). */
function setAside(app){
  var b=app.getBoundingClientRect(),g=app.cloneNode(false),held=[];
  app.querySelectorAll("*").forEach(function(x){if(x.scrollLeft||x.scrollTop)held.push([x,x.scrollLeft,x.scrollTop]);});
  g.classList.remove("tapd","pagein","fades");g.classList.add("stillcopy");g.setAttribute("aria-hidden","true");g.inert=true;
  g.style.cssText="position:fixed;left:"+b.left+"px;top:"+b.top+"px;width:"+b.width+"px;margin:0;box-sizing:border-box;pointer-events:none;z-index:1";
  document.body.appendChild(g);while(app.firstChild)g.appendChild(app.firstChild);
  g.querySelectorAll("[id]").forEach(function(x){x.removeAttribute("id");});
  g.querySelectorAll("[data-count-to]").forEach(function(x){x.removeAttribute("data-count-to");});
  held.forEach(function(h){h[0].scrollLeft=h[1];h[0].scrollTop=h[2];});
  return g;}
function zoomTo(app,z){
  var el=app.querySelector(z.to);if(!el){z.g.remove();return;}
  var rest=aside(app,el).filter(function(e){return e.getClientRects().length;}),full=[],as=[],done=false;
  /* Held at the start by their own style: WebKit draws a frame before an animation has begun. */
  rest.forEach(function(e){e.style.opacity="0";});el.style.opacity="0";
  var end=function(){if(done)return;done=true;if(_zoom===end)_zoom=null;
    rest.concat([el]).forEach(function(e){e.style.opacity="";});el.style.transform=el.style.transformOrigin="";
    as.forEach(function(a){try{a.cancel();}catch(e){}});z.g.remove();};
  _zoom=end;
  /* Once the page is where it will be (nav.js puts it back to its scroll after the render), and
     still before it is seen. */
  Promise.resolve().then(function(){
    if(done)return;if(!el.isConnected){end();return;}
    /* What each comes in to, now that the page knows whether it is scrolled: what it keeps hidden stays so. */
    syncMore();
    rest.forEach(function(e,i){e.style.opacity="";full[i]=getComputedStyle(e).opacity;e.style.opacity="0";});
    var r=roundOf(el),run=function(e,f,o){o.fill="both";var a=e.animate(f,o);a.id="zoom";as.push(a);return a;};
    var a=onto(z.el,r),b=onto(el,z.r);
    el.style.transformOrigin=z.el.style.transformOrigin="0 0";el.style.transform=b;
    aside(z.g,z.el).forEach(function(e){run(e,[{opacity:getComputedStyle(e).opacity},{opacity:0}],{duration:ZOOM.out,easing:"linear"});});
    cardsOf(z.g,z.el).forEach(function(x){run(x[0],[x[1],x[2]],{duration:ZOOM.out,easing:"linear"});});
    cardsOf(app,el).forEach(function(x){run(x[0],[x[2],x[1]],{duration:ZOOM.rest,delay:ZOOM.late,easing:"linear"});});
    run(z.el,[{transform:"none"},{transform:a}],{duration:ZOOM.ms,easing:ZOOM.ease});
    run(z.el,[{opacity:1},{opacity:0}],{duration:ZOOM.ms*.42,delay:ZOOM.ms*.12,easing:"linear"});
    /* Under the other from the start, so the two never make a paler one between them. */
    run(el,[{opacity:0},{opacity:1}],{duration:ZOOM.ms*.2,easing:"linear"});
    rest.forEach(function(e,i){run(e,[{opacity:0},{opacity:full[i]}],{duration:ZOOM.rest,delay:ZOOM.late,easing:"linear"});});
    run(el,[{transform:b},{transform:"none"}],{duration:ZOOM.ms,easing:ZOOM.ease}).onfinish=end;
    setTimeout(end,ZOOM.ms+200);});}
/* Two of Food's pages with no picture between them (the day and its meal plan): the one goes as the other comes,
   over the same time, in place. A page drawn part seen over nothing was a pale frame on every way in and out. */
function fadeFrom(app){
  if(isReduced()||!app.animate)return null;
  if(_zoom)_zoom();
  return {g:setAside(app),fade:true};}
function fadeTo(app,z){
  var as=[],done=false;app.style.opacity="0";
  var end=function(){if(done)return;done=true;if(_zoom===end)_zoom=null;app.style.opacity="";
    as.forEach(function(a){try{a.cancel();}catch(e){}});z.g.remove();};
  _zoom=end;
  Promise.resolve().then(function(){
    if(done)return;
    [[z.g,1,0,ZOOM.out],[app,0,1,ZOOM.rest]].forEach(function(x){var a=x[0].animate([{opacity:x[1]},{opacity:x[2]}],{duration:x[3],easing:"linear",fill:"both"});a.id="zoom";as.push(a);});
    as[1].onfinish=end;setTimeout(end,ZOOM.rest+200);});}
export {entranceAtStart, entranceGo, entranceHold, fadeFrom, fadeTo, gestureMs, PAGE, settle, zoomFrom, zoomTo};
