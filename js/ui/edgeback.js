/* Bunyan — the back swipe, drawn by the app (on the iPhone's Home Screen)
   Owner, 9 Nov: "When swiping back it shows a black page for a moment then gets to the
   previous page correctly. Need it smoother." On the Home Screen, Safari's own swipe had
   no picture of the page before to show under the finger, so it showed the bare ground
   until the swipe ended and the app drew the page. There the app makes no history
   entries (js/ui/nav.js OWN), so Safari's swipe never starts, and this draws it instead:

   - a finger that starts on the left edge's strip (the right edge's in Arabic) (.ebedge, the gutter's width) (the strip js/ui/exswipe.js leaves
     alone, so the two never both start) and moves right, on a page with a
     back arrow (nav.js canBack), takes the page;
   - the page you are on is frozen as a copy (motion.js stillCopy) and follows the finger;
     the real page before is drawn under it at once (nav.js peekBack), a third of the way
     in and shaded, and comes to rest as the finger goes, as iOS draws its own;
   - let go past COMMIT of the width, or flicked faster than FLICK, it lands on the page
     before; otherwise it springs back and the page you were on is drawn again
     (cancelPeek): the page itself, set aside whole while the finger was down and put back as
     it was, never built again, so no picture on it goes and comes (owner, 27 Dec: "If I swiped
     the page … then change my mind, the photos flashes"). A live workout has no back arrow, so it is never taken.

   In Arabic all of it is mirrored (owner, 30 Nov: "it still gets back from the left
   side, while it should work from the right side"): pages open in from the left there
   (js/ui/render.js pageMove) and the back arrow is on the right, so the strip is on the
   right edge and the finger moves left. side() is the one sign that turns it.

   Only in that mode: in a browser tab the browser's own swipe and back button stay.

   The touches are caught by that strip, whose
   touch-action keeps the browser from scrolling a touch that starts there, rather than
   by a page-wide listener that can stop a scroll: every other scroll never waits on
   script. A tap that lands on the strip is passed to what is under it. */
import {cancelPeek, commitPeek, ownBack, peekBack} from "./nav.js";
import {stillCopy} from "./motion.js";
import {entranceGo, entranceHold, gestureMs, PAGE} from "./transit.js";
import {bgBack, bgFollow, bgLand, bgWanted, holdBg} from "./bgart.js";

var START=10,COMMIT=0.35,FLICK=0.5,PARALLAX=0.3,SHADE=0.28;
/* The one page curve (js/ui/transit.js); the time is what is left of the travel. */
var EASE=PAGE.ease;
var g=null;   /* the gesture under way */

/* 1 left-to-right, -1 in Arabic: the way the page before lies, and the finger moves. */
function side(){return document.documentElement.getAttribute("dir")==="rtl"?-1:1;}
function width(){return document.documentElement.clientWidth||window.innerWidth||390;}
function place(p){
  var w=width(),s=g.s;
  g.copy.style.transform="translateX("+Math.round(s*p*w)+"px)";
  g.app.style.transform="translateX("+Math.round(-s*(1-p)*PARALLAX*w)+"px)";
  g.shade.style.opacity=String((1-p)*SHADE);
  /* The page before's picture comes in with it (js/ui/bgart.js). */
  if(g.bg)bgFollow(g.bg,p);}
/* The page you are leaving moves as a whole page, not as glass over the one coming in:
   its own ground under its cards, the theme's and the picture it stood on (bgart.js),
   framed to the screen as they were. */
function ground(copy){
  var top=-(parseFloat(copy.style.top)||0),h=window.innerHeight||800;
  /* Only where the ground shows one: the colour themes have none (index.html), and a faint one
     came up behind the page as it was dragged (owner, 27 Dec). */
  var art=document.getElementById("bgart"),pic=art&&art.getClientRects().length?art.querySelector(".photo:last-child"):null,layer="";
  /* With the light of the sky the picture is under now (js/ui/sky.js): its filter, the
     night's blue over it and the veil and glow from its sky, as the ground shows them. */
  if(pic){var cs=getComputedStyle(pic),bf=getComputedStyle(pic,"::before"),af=getComputedStyle(pic,"::after");
    var q=function(x){return String(x).replace(/"/g,"'");};
    var box='position:absolute;left:0;right:0;top:'+top+'px;height:'+h+'px;pointer-events:none;';
    layer='<div aria-hidden="true" style="'+box+'z-index:-1;opacity:'+cs.opacity+';filter:'+q(cs.filter)+';-webkit-mask-image:'+q(cs.webkitMaskImage||cs.maskImage||"none")+';mask-image:'+q(cs.maskImage||cs.webkitMaskImage||"none")+'">'
      +'<div style="position:absolute;inset:0;background-image:'+q(cs.backgroundImage)+';background-size:'+cs.backgroundSize+';background-position:'+cs.backgroundPosition+';background-repeat:no-repeat"></div>'
      +(bf.content&&bf.content!=="none"?'<div style="position:absolute;inset:0;background:'+q(bf.backgroundColor)+';opacity:'+bf.opacity+'"></div>':'')
      +(af.content&&af.content!=="none"?'<div style="position:absolute;inset:0;background-image:'+q(af.backgroundImage)+'"></div>':'')+'</div>';}
  copy.style.background="var(--ground,var(--bg))";copy.style.backgroundAttachment="scroll";
  copy.style.minHeight=(top+h)+"px";copy.style.isolation="isolate";
  if(layer)copy.insertAdjacentHTML("afterbegin",layer);}
/* What is scrolled sideways inside the page (a row of days, of foods): an element loses its
   place when it is copied or taken out, so it is noted and given again. */
function scrolled(root){
  var out=[];[].forEach.call(root.querySelectorAll("*"),function(e,i){if(e.scrollLeft||e.scrollTop)out.push([i,e,e.scrollLeft,e.scrollTop]);});
  return out;}
function rescroll(list,root){
  var all=root&&list.length?root.querySelectorAll("*"):null;
  list.forEach(function(s){var e=all?all[s[0]]:s[1];if(e){e.scrollLeft=s[2];e.scrollTop=s[3];}});}
/* The pictures on the screen, drawn with the page and not a moment after it. */
function onScreen(root){
  var h=window.innerHeight||800;
  return [].filter.call(root.querySelectorAll("img"),function(i){var r=i.getBoundingClientRect();return r.bottom>0&&r.top<h;});}
function drawNow(root){var l=onScreen(root);l.forEach(function(i){i.loading="eager";i.decoding="sync";});return l;}
/* The copy goes once the page under it has its pictures, and a frame has shown them. */
var HOLD=250;
function uncover(copy,root){
  var gone=false,go=function(){if(gone)return;gone=true;copy.remove();};
  setTimeout(go,HOLD);
  Promise.all(drawNow(root).map(function(i){return i.decode?i.decode().catch(function(){}):null;})).then(function(){
    requestAnimationFrame(function(){requestAnimationFrame(go);});});}
function begin(){
  var app=document.getElementById("app");if(!app)return false;
  /* The page you are on, frozen, above everything the page before will draw. */
  var at=scrolled(app),copy=stillCopy(app,6),page=document.createDocumentFragment();
  rescroll(at,copy);ground(copy);
  /* The page before is drawn under the finger: its picture waits for the finger, and its
     entrance (the drawing, the bars, the figures) waits at its start for the landing. */
  holdBg(true);
  var cur=peekBack(function(){while(app.firstChild)page.appendChild(app.firstChild);});
  if(!cur){holdBg(false);copy.remove();return false;}
  g.bg=bgWanted();holdBg(false);
  entranceHold(app);drawNow(app);
  g.put=function(){app.textContent="";app.appendChild(page);rescroll(at);};
  var shade=document.createElement("div");
  shade.className="ebshade";shade.setAttribute("aria-hidden","true");
  document.body.appendChild(shade);
  copy.classList.add("ebcopy");
  document.documentElement.classList.add("pgmoving","ebmoving");
  g.copy=copy;g.app=app;g.shade=shade;g.cur=cur;g.on=true;
  place(0);
  return true;}
function finish(keep){
  var x=g;g=null;
  var w=width(),s=x.s,p=x.p||0,to=keep?1:0,ms=gestureMs((1-Math.abs(to-p))*w,w);
  if(x.bg){if(keep)bgLand(x.bg,ms);else bgBack(ms);}
  [x.copy,x.app,x.shade].forEach(function(e){e.style.transition="transform "+ms+"ms "+EASE+",opacity "+ms+"ms "+EASE;});
  requestAnimationFrame(function(){
    x.copy.style.transform="translateX("+(keep?s*w:0)+"px)";
    x.app.style.transform="translateX("+(keep?0:Math.round(-s*PARALLAX*w))+"px)";
    x.shade.style.opacity=String(keep?0:SHADE);});
  var done=false,end=function(){if(done)return;done=true;
    if(keep){commitPeek();entranceGo(x.app);}else cancelPeek(x.cur,x.put);
    x.shade.remove();x.app.style.transition="";x.app.style.transform="";
    /* Landed, the copy is off the screen; sprung back, it covers the page until that is drawn. */
    if(keep)x.copy.remove();else uncover(x.copy,x.app);
    document.documentElement.classList.remove("pgmoving","ebmoving");};
  x.copy.addEventListener("transitionend",end);setTimeout(end,ms+80);}

function onStart(ev){
  if(g||ev.touches.length!==1)return;
  var tch=ev.touches[0];
  g={x0:tch.clientX,y0:tch.clientY,s:side(),on:false,p:0,t:[[tch.clientX,Date.now()]]};}
function onMove(ev){
  if(!g)return;
  var tch=ev.touches[0],dx=g.s*(tch.clientX-g.x0),dy=tch.clientY-g.y0;
  if(!g.on){
    if(Math.abs(dx)>3||Math.abs(dy)>3)g.moved=true;
    if(Math.abs(dy)>START&&Math.abs(dy)>Math.abs(dx)){g=null;return;}
    if(dx<START)return;
    if(!begin()){g=null;return;}}
  g.p=Math.max(0,Math.min(1,dx/width()));
  g.moved=true;g.t.push([tch.clientX,Date.now()]);if(g.t.length>6)g.t.shift();
  place(g.p);}
function onEnd(){
  if(!g)return;
  if(!g.on){var x=g;g=null;
    if(!x.moved)passTap(x.x0,x.y0);
    return;}
  var a=g.t[0],b=g.t[g.t.length-1],v=g.s*(b[0]-a[0])/Math.max(1,b[1]-a[1]);
  finish(g.p>=COMMIT||(v>=FLICK&&g.p>0.08));}
function onCancel(){if(g&&g.on)finish(false);else g=null;}

var strip=null;
/* A tap on the strip (no drag): to what lies under it, as if the strip were not there. */
function passTap(x,y){
  strip.style.pointerEvents="none";var el=document.elementFromPoint(x,y);strip.style.pointerEvents="";
  if(!el)return;
  if(/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)){el.focus();return;}
  el.click();}
function initEdgeBack(){
  if(!ownBack()||strip)return;
  strip=document.createElement("div");strip.className="ebedge";strip.setAttribute("aria-hidden","true");
  document.body.appendChild(strip);
  strip.addEventListener("touchstart",onStart,{passive:true});
  strip.addEventListener("touchmove",onMove,{passive:true});
  strip.addEventListener("touchend",onEnd,{passive:true});
  strip.addEventListener("touchcancel",onCancel,{passive:true});}
export {initEdgeBack};
