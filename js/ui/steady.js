/* Bunyan — what is tapped stays under the finger (3.79)
   Owner, 22 Dec: "when I click on a button the app behaves as it was expected to … I don't
   expect suddenly something jumps up or down, bounce, flash, glitch". Most of what jumped had
   one of two causes, so each is settled once, here, for every page and sheet:

   - A tap changes what is above it (a card goes, a row folds, a month closes) and the page
     slides under the finger; or the page gets shorter and the browser pulls it down. The
     tapped control is measured before the redraw and after it, and the page is scrolled by
     the difference, with room kept below when there is too little page left (motion.js
     holdScroll). Not for a control whose tap adds what comes after it in its place ("Show
     more"): there the new things belong where it stood.
   - A sheet stands on the bottom edge, so a change in its height moves all of it. It grows
     to its new height smoothly, and never gets shorter while it is open.

   - A card answered and gone, a filter that takes some away, a row that folds: the block that
     lost or gained something closes or opens over a moment, and what stays glides to its new
     place (settle). Only after a tap, never while typing, and not for a long list, which
     simply is the new list.

   render.js asks around its two patches. */
import {FOLD_EASE, folding, foldMs, ghostIn, growBox, holdBusy, holdScroll, isReduced, ms, scrollAt, scrollEnd, scrollerOf, showIn, tallOf, travel} from "./motion.js";

var TAPS="button,label,summary,a,[role=button],[role=switch],[role=radio]";
/* Its tap adds or takes a row just before it: the control belongs after the rows. */
var GROWS=["data-more","data-advall","data-addrow","data-exsteps","data-addwu","data-delset","data-aslo"];
var WINDOW=700,T=null;
function noteTap(ev){
  var el=ev.target&&ev.target.closest&&ev.target.closest(TAPS);
  T=el?{el:el,at:Date.now()}:null;
  if(el&&el.nodeName==="SUMMARY"){var box=el.closest(".sheetbox");if(box){var h=box.offsetHeight;setTimeout(function(){grow(box,h);},0);}}}
document.addEventListener("click",noteTap,true);
/* The same control in the new markup, when its own element was replaced. */
function again(el,root){
  if(el.isConnected)return el;
  var a=[].slice.call(el.attributes).filter(function(x){return /^data-/.test(x.name)&&x.name!=="data-k"&&x.name!=="data-anim";})[0];
  if(!a)return null;
  return [].slice.call(root.querySelectorAll("["+a.name+"]")).filter(function(x){return x.getAttribute(a.name)===a.value;})[0]||null;}
function topOf(el){return el.getBoundingClientRect().top;}
/* Before a redraw of root: the control just tapped in it, and where it stands. */
function before(root){
  var el=T&&Date.now()-T.at<WINDOW&&T.el;
  if(!el||!root.contains(el))return null;
  if(GROWS.some(function(a){return el.hasAttribute(a);}))return null;
  return {el:el,y:topOf(el)};}
/* ---- the page ----
   beforePage/afterPage go round the page's patch. The workout glides its own cards
   (motion.js glideCards): there only what is inside a card is settled here. */
function card(c){return !!(c.closest(".sess")&&(!c.parentElement.closest("[data-k]")));}
var EASE=FOLD_EASE,SETTLE=340,DEEP=7,MANY=16,FAR=900,TALL=96,ROOM=132;
function beforePage(root){
  var tapped=T&&Date.now()-T.at<WINDOW&&root.contains(T.el);
  var s={y0:window.scrollY,b:before(root),el:tapped?T.el:null,m:null,big:new Map()};
  /* A fold with a box of its own (motion.js foldBox) moves everything itself: two at once pulled the page about (5.24). */
  if(folding()){s.fold=true;s.b=null;return s;}
  if(!tapped||isReduced())return s;
  s.m=new Map();var vh=window.innerHeight;
  (function walk(p,d){
    if(d>DEEP||p.children.length>200)return;
    var pt=p.getBoundingClientRect(),kids=[].slice.call(p.children),at=new Map(),pl=new Map();
    if(pt.bottom<-FAR||pt.top>vh+FAR)return;
    kids.forEach(function(c){var r=c.getBoundingClientRect();at.set(c,r.top-pt.top);if(r.height>=24)pl.set(c,{top:r.top-pt.top,left:r.left-pt.left,w:r.width,h:r.height});if(r.height>=TALL)s.big.set(c,r);});
    s.m.set(p,{h:pt.height,top:pt.top,at:at,pl:pl});
    kids.forEach(function(c){if(c.nodeType===1&&!(c instanceof SVGElement)&&c.children.length)walk(c,d+1);});})(root,0);
  return s;}
function afterPage(root,s){
  /* A trainee's tabs are pages in the same place, not a card that grew (owner, 30 Dec: "switching between these pages makes the content bounce"). */
  if(s.fold||s.el&&s.el.closest&&s.el.closest(".tm-tabs"))return;
  if(s.m)root.getAnimations&&root.getAnimations({subtree:true}).forEach(function(a){if(a.id==="settle")a.cancel();});
  var d=shifted(s.b,root,s),y=s.y0+d,go=s.m&&leaver(root,s);
  if(go){leave(root,s,go);return;}
  holdScroll(root,Math.max(0,y));
  if(!s.m)return;
  holdBusy(SETTLE);
  /* Nothing above to scroll away: the page glides the rest of the way as one. */
  if(y<-1)play(root,[{transform:"translateY("+(-y)+"px)"},{transform:"none"}]);
  var el=s.b&&again(s.b.el,root),ey=el?topOf(el):-1e9;
  s.m.forEach(function(o,p){
    if(p===root||!p.isConnected)return;
    var now=[].slice.call(p.children),changed=now.length!==o.at.size||now.some(function(c){return !o.at.has(c);});
    /* Around the tapped control, which stayed: what the scroll moved instead glides too. */
    var round=!!(el&&d&&p.contains(el));
    if(!(changed||round)||now.length>MANY||o.at.size>MANY)return;
    var r=p.getBoundingClientRect();
    /* All of it above what was tapped: the scroll has already made up for it. */
    if(el&&!p.contains(el)&&r.bottom<=ey+1)return;
    now.forEach(function(c){
      if(!o.at.has(c)){if(o.at.size&&getComputedStyle(c).position==="static")play(c,[{opacity:0},{opacity:1}]);return;}
      var ct=c.getBoundingClientRect().top,dy=round?o.top+o.at.get(c)-ct:o.at.get(c)-(ct-r.top);
      /* What is scrolled to its place already is not moved again. */
      if(el&&(c===el||c.contains(el))||card(c))return;
      if(Math.abs(dy)>=1&&Math.abs(dy)<FAR)play(c,[{transform:"translateY("+dy+"px)"},{transform:"none"}]);});
    if(!card(p)&&Math.abs(r.height-o.h)>=1&&(!el||p.contains(el)||r.top>=ey)&&!(el&&p.contains(el)&&d)){
      p.style.overflow="clip";
      var a=play(p,[{height:o.h+"px"},{height:r.height+"px"}]),off=function(){p.style.overflow="";};
      if(a){a.onfinish=off;a.oncancel=off;}else off();
      /* What left it fades inside it as it closes, not in the first frame (3.89). */
      if(r.height<o.h)o.pl.forEach(function(at,c){if(!c.isConnected&&at.top<o.h)ghostIn(p,c,at,SETTLE);});}});
  /* A page opening to a longer one starts as short as it was: room below until it is done. */
  holdScroll(root,Math.max(0,y),true);}
/* ---- a card dealt with and gone ----
   Owner, 22 Dec: "the animation when the whole card disappears and the reframe of the page
   could be smoother": it went in one frame, and what was under it jumped up its height in a
   quarter of a second, past what had taken its place. Now it is one movement: the card fades
   where it stood, everything else travels from where it was seen to where it now belongs, and
   what took the card's place is in sight at the end. The taller the card, the longer it takes. */
function leaver(root,s){
  if(root.querySelector(".sess")||!s.el||s.el.isConnected)return null;
  var out=null;
  s.m.forEach(function(o,p){if(out||!p.isConnected)return;
    o.at.forEach(function(_,c){var r=s.big.get(c);if(!out&&r&&!c.isConnected&&c.contains(s.el)&&r.bottom>0&&r.top<window.innerHeight)out={el:c,p:p,r:r};});});
  return out;}
function leave(root,s,go){
  var hub=go.p,o=s.m.get(hub),kids=[].slice.call(hub.children),fresh=kids.filter(function(c){return !o.at.has(c);})[0];
  /* Where the card stood, as the page is now: what took its place, else the end of what was
     before it. Brought under the header when that is above the screen. */
  var b=0;kids.forEach(function(c){if(o.at.has(c)&&o.at.get(c)<o.at.get(go.el))b=c.getBoundingClientRect().bottom;});
  var spot=(fresh?fresh.getBoundingClientRect().top:b||hub.getBoundingClientRect().top)+window.scrollY-s.y0,
    y=spot<ROOM?Math.max(0,s.y0-(ROOM-spot)):s.y0;
  holdScroll(root,y);
  var t=Math.round(Math.min(ms("reveal")*1.04,ms("comp")*(1.3+go.r.height/900)));
  holdBusy(t);
  s.m.forEach(function(was,p){
    if(!p.isConnected||!p.contains(hub)&&p!==hub)return;
    [].slice.call(p.children).forEach(function(c){
      if(c!==hub&&c.contains(hub)||c===hub)return;
      if(!was.at.has(c)){play(c,[{opacity:0},{opacity:0,offset:.35},{opacity:1}],t,"linear");return;}
      var dy=was.top+was.at.get(c)-c.getBoundingClientRect().top;
      /* A moment after the card has begun to fade, so nothing slides over its words. */
      if(Math.abs(dy)>=1)play(c,[{transform:"translateY("+dy+"px)"},{transform:"translateY("+dy+"px)",offset:.2,easing:EASE},{transform:"none"}],t,"linear");});});
  var g=go.el,op;g.classList.add("ghost");g.setAttribute("aria-hidden","true");g.inert=true;
  g.removeAttribute("data-k");[g].concat([].slice.call(g.querySelectorAll("[id]"))).forEach(function(x){x.removeAttribute("id");});
  g.style.cssText="position:absolute;margin:0;z-index:0;pointer-events:none;width:"+go.r.width+"px;height:"+go.r.height+"px;top:0;left:0";
  hub.appendChild(g);
  op=g.getBoundingClientRect();g.style.top=(go.r.top-op.top)+"px";g.style.left=(go.r.left-op.left)+"px";
  var a=g.animate?g.animate([{opacity:1,transform:"none"},{opacity:0,transform:"scale(.98)"}],{duration:Math.round(t*.42),easing:"ease-out",fill:"forwards"}):null,off=function(){if(g.parentNode)g.parentNode.removeChild(g);};
  if(a){a.onfinish=off;a.oncancel=off;setTimeout(off,t+120);}else off();}
function play(el,frames,t,ease){if(!el.animate)return null;var a=el.animate(frames,{duration:t||(isReduced()?1:SETTLE),easing:ease||EASE});a.id="settle";return a;}

/* How far it has moved since; 0 when it is gone. */
function shifted(b,root,page){
  if(!b)return 0;var el=again(b.el,root);if(!el||!el.offsetParent)return 0;
  if(el!==b.el&&T)T.el=el;
  /* The browser may already have pulled a shorter page down: that is not the control moving. */
  return Math.round(topOf(el)-b.y+(page?window.scrollY-page.y0:0));}

/* ---- a part of a sheet that opens and closes (5.24) ----
   Owner, 29 Dec, of a food's "Hide nutrition facts": "this makes the same bouncing issue we faced before in different tabs.
   Make sure we don't face this anywhere else". Closed, it went in one frame, the sheet's scroll ran out under it and
   everything fell 236 px. So for all of them, in one place: a control that says it opens something (aria-expanded),
   in a sheet, needs nothing more. What it is in is measured before the redraw, and after it the height goes from one to
   the other, what left fades as it closes, what stays travels, and the scroll with them, all on the folds' own curve
   (motion.js foldBox, which those with a box of their own still ask). */
function foldFrom(sheet,box){
  var el=T&&Date.now()-T.at<WINDOW&&T.el;
  if(!el||!el.hasAttribute("aria-expanded")||!sheet.contains(el)||folding()||isReduced()||!box.animate)return null;
  var up=[],sc=box.contains(scrollerOf(el))||scrollerOf(el)===box?scrollerOf(el):null;
  for(var p=el.parentElement;p&&sheet.contains(p)&&p!==sheet;p=p.parentElement){
    if(p._fold)p._fold.cancel();[].slice.call(p.children).forEach(function(c){if(c._fold)c._fold.cancel();if(c.classList.contains("foldghost"))c.remove();});}
  if(sc&&sc._foldstop){sc._foldstop(false);sc._foldstop=null;}
  for(p=el.parentElement;p&&sheet.contains(p)&&p!==sheet;p=p.parentElement){
    var r=p.getBoundingClientRect(),at=new Map();
    [].slice.call(p.children).forEach(function(c){var q=c.getBoundingClientRect();at.set(c,{top:q.top-r.top,left:q.left-r.left,w:q.width,h:q.height});});
    up.push({p:p,h:tallOf(p),at:at});if(p===box)break;}
  return {up:up,sc:sc,y:scrollAt(sc||box)};}
function foldInto(s,box){
  var f=s.f,sc=f.sc||box,todo=[],most=0;
  if(box.offsetHeight<s.h)box.style.minHeight=s.h+"px";
  f.up.forEach(function(o){
    if(!o.p.isConnected||o.p===box||o.p===sc)return;
    var kids=[].slice.call(o.p.children),out=[],now=tallOf(o.p),mixed=kids.length!==o.at.size||kids.some(function(c){return !o.at.has(c);});
    o.at.forEach(function(r,c){if(!c.isConnected&&r.h)out.push([c,r]);});
    /* A part beside the control's own that changed inside. */
    kids.forEach(function(c){var r=o.at.get(c);if(r&&!f.up.some(function(u){return u.p===c;})&&r.h&&Math.abs(tallOf(c)-r.h)>=2)todo.push({p:c,h0:r.h,h1:tallOf(c),kids:[],out:[],at:new Map()});});
    if(mixed)todo.push({p:o.p,h0:o.h,h1:now,kids:kids,out:out,at:o.at});});
  /* Straight in the part that scrolls: that is not given a height of its own, only what is in it moves. */
  var last=f.up.filter(function(o){return o.p===sc;})[0],loose=last&&[].slice.call(sc.children),stay=[];
  if(last&&loose.some(function(c){return !last.at.has(c);})||last&&loose.length!==last.at.size)stay=[{p:sc,kids:loose,at:last.at,out:[],h0:0,h1:0}],last.at.forEach(function(r,c){if(!c.isConnected&&r.h)stay[0].out.push([c,r]);});
  todo.concat(stay).forEach(function(x){most=Math.max(most,Math.abs(x.h1-x.h0),x.out.reduce(function(a,o){return a+o[1].h;},0));});
  if(!todo.length&&!stay.length){grow(box,s.h);return;}
  var t=foldMs(most),y1=Math.min(f.y,scrollEnd(sc)),stop=y1<f.y-1?travel(sc,f.y,y1,t):null;
  if(stop){sc._foldstop=stop;setTimeout(function(){if(sc._foldstop===stop){sc._foldstop=null;stop(true);}},t);}
  holdBusy(t);
  todo.concat(stay).forEach(function(x){
    var r=x.p.getBoundingClientRect(),off=x.p===sc?scrollAt(sc)-f.y:0;
    x.kids.forEach(function(c){var was=x.at.get(c);
      if(!was){showIn(c,t);return;}
      var dy=was.top-(c.getBoundingClientRect().top-r.top)-off;if(!stop&&Math.abs(dy)>=1)play(c,[{transform:"translateY("+dy+"px)"},{transform:"none"}],t);});
    /* In a column that gives way (flex), its parts would be squeezed while it is short: they keep their height. */
    if(x.p!==sc&&/flex/.test(getComputedStyle(x.p).display)){x.p.setAttribute("data-still","fold");setTimeout(function(){if(x.p.getAttribute("data-still")==="fold")x.p.removeAttribute("data-still");},t+40);}
    if(x.p!==sc)growBox(x.p,x.h0,t);
    x.out.forEach(function(o){ghostIn(x.p,o[0],o[1],t);});});
  if(box.offsetHeight>s.h)grow(box,s.h);}

/* ---- sheets ---- */
function beforeSheet(sheet){
  var box=sheet.querySelector(".sheetbox");if(!box)return null;
  (box.getAnimations?box.getAnimations():[]).forEach(function(a){if(a.id==="grow")a.cancel();});
  var b=folding()?null:before(sheet);return {box:box,h:box.offsetHeight,b:b,top:topOf(box),f:foldFrom(sheet,box)};}
function afterSheet(sheet,s){
  if(!s||!s.box.isConnected||s.box.classList.contains("dlgbox"))return;
  var box=s.box;
  if(s.f){foldInto(s,box);return;}
  /* Inside the sheet: the tapped control's place against the sheet's own top. */
  if(s.b){var d=shifted(s.b,sheet)-(topOf(box)-s.top);if(Math.abs(d)>=1&&box.scrollHeight>box.clientHeight)box.scrollTop+=d;}
  if(box.offsetHeight<s.h)box.style.minHeight=s.h+"px";
  else grow(box,s.h);}
function grow(box,h0){
  var h1=box.offsetHeight;if(!box.isConnected||h1<=h0+1||isReduced()||!box.animate)return;
  var a=box.animate([{height:h0+"px"},{height:h1+"px"}],{duration:foldMs(h1-h0),easing:EASE});a.id="grow";}

export {afterPage, afterSheet, beforePage, beforeSheet};
