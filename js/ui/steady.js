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
import {holdBusy, holdScroll, isReduced, ms} from "./motion.js";

var TAPS="button,label,summary,a,[role=button],[role=switch],[role=radio]";
/* Its tap adds or takes a row just before it: the control belongs after the rows. */
var GROWS=["data-more","data-advall","data-addrow","data-exsteps","data-addwu","data-delset"];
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
var EASE="cubic-bezier(0.2,0,0,1)",DEEP=7,MANY=16,FAR=900;
function beforePage(root){
  var tapped=T&&Date.now()-T.at<WINDOW&&root.contains(T.el);
  var s={y0:window.scrollY,b:before(root),el:tapped?T.el:null,m:null};
  if(!tapped||isReduced())return s;
  s.m=new Map();var vh=window.innerHeight;
  (function walk(p,d){
    if(d>DEEP||p.children.length>200)return;
    var pt=p.getBoundingClientRect(),kids=[].slice.call(p.children),at=new Map();
    if(pt.bottom<-FAR||pt.top>vh+FAR)return;
    kids.forEach(function(c){at.set(c,c.getBoundingClientRect().top-pt.top);});
    s.m.set(p,{h:pt.height,top:pt.top,at:at});
    kids.forEach(function(c){if(c.nodeType===1&&!(c instanceof SVGElement)&&c.children.length)walk(c,d+1);});})(root,0);
  return s;}
function afterPage(root,s){
  if(s.m)root.getAnimations&&root.getAnimations({subtree:true}).forEach(function(a){if(a.id==="settle")a.cancel();});
  var d=shifted(s.b,root,s),y=s.y0+d;
  holdScroll(root,Math.max(0,y));
  if(!s.m)return;
  holdBusy(ms("comp"));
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
      if(a){a.onfinish=off;a.oncancel=off;}else off();}});
  /* A page opening to a longer one starts as short as it was: room below until it is done. */
  holdScroll(root,Math.max(0,y),true);}
function play(el,frames){if(!el.animate)return null;var a=el.animate(frames,{duration:ms("comp"),easing:EASE});a.id="settle";return a;}

/* How far it has moved since; 0 when it is gone. */
function shifted(b,root,page){
  if(!b)return 0;var el=again(b.el,root);if(!el||!el.offsetParent)return 0;
  if(el!==b.el&&T)T.el=el;
  /* The browser may already have pulled a shorter page down: that is not the control moving. */
  return Math.round(topOf(el)-b.y+(page?window.scrollY-page.y0:0));}

/* ---- sheets ---- */
function beforeSheet(sheet){
  var box=sheet.querySelector(".sheetbox");if(!box)return null;
  (box.getAnimations?box.getAnimations():[]).forEach(function(a){if(a.id==="grow")a.cancel();});
  var b=before(sheet);return {box:box,h:box.offsetHeight,b:b,top:topOf(box)};}
function afterSheet(sheet,s){
  if(!s||!s.box.isConnected||s.box.classList.contains("dlgbox"))return;
  var box=s.box;
  /* Inside the sheet: the tapped control's place against the sheet's own top. */
  if(s.b){var d=shifted(s.b,sheet)-(topOf(box)-s.top);if(Math.abs(d)>=1&&box.scrollHeight>box.clientHeight)box.scrollTop+=d;}
  if(box.offsetHeight<s.h)box.style.minHeight=s.h+"px";
  else grow(box,s.h);}
function grow(box,h0){
  var h1=box.offsetHeight;if(!box.isConnected||h1<=h0+1||isReduced()||!box.animate)return;
  var a=box.animate([{height:h0+"px"},{height:h1+"px"}],{duration:ms("comp"),easing:EASE});a.id="grow";}

export {afterPage, afterSheet, beforePage, beforeSheet};
