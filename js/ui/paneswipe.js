/* Bunyan — tabs inside a sheet, swiped (3.37)
   Owner, 19 Dec: "the about, history, and progress tabs should be swipeable, also the
   transition between these tabs should be smooth … same for the countdown and stopwatch".

   A sheet's tabbed content sits in a pane: <div class="swpane" data-swpane="ATTR"
   data-swtabs="a,b,c" data-swcur="b">, where ATTR is the data attribute of the tab buttons
   above it (tmrmode; the exercise sheet is tap only since 20 Dec). A finger that moves sideways more than down takes the pane:
   it follows the finger (held back at either end), and let go past a fifth of its width,
   or flicked, the tab beside it is tapped, as a tap on its button would. Otherwise it goes
   back. However the tab changes, by a swipe or by a tap, the new pane comes in from the
   side the tab lies on, a short way and from faint, over the page's own curve. A vertical
   drag stays a scroll of the sheet. In Arabic the tabs run right to left, and so does the
   swipe. Nothing here re-renders: the tab's own button does. */
import {PAGE} from "./transit.js";
import {isReduced} from "./motion.js";
import {tap} from "./view.js";

var g=null,pend=0;
function rtl(){return document.documentElement.getAttribute("dir")==="rtl";}
function tabsOf(p){return String(p.getAttribute("data-swtabs")||"").split(",");}
function btnFor(p,v){return document.querySelector('#sheet [data-'+p.getAttribute("data-swpane")+'="'+v+'"]');}
/* The new pane in from where its tab lies: dir +1 from the end side, −1 from the start. */
function slideIn(dir){
  if(isReduced())return;
  var p=document.querySelector("#sheet .swpane");if(!p||!p.animate)return;
  var dx=(rtl()?-dir:dir)*48;
  p.animate([{transform:"translateX("+dx+"px)",opacity:0.35},{transform:"none",opacity:1}],{duration:Math.round(PAGE.ms*0.8),easing:PAGE.ease});}
function go(p,step){
  var l=tabsOf(p),i=l.indexOf(p.getAttribute("data-swcur"))+step;
  if(i<0||i>=l.length)return false;
  var b=btnFor(p,l[i]);if(!b)return false;
  pend=step;b.click();return true;}

function start(ev){
  var p=ev.target.closest&&ev.target.closest("#sheet .swpane");
  if(!p||ev.touches.length!==1||ev.target.closest("input,textarea,.whl,.asrul")){g=null;return;}
  g={p:p,x:ev.touches[0].clientX,y:ev.touches[0].clientY,t:Date.now(),on:false,dx:0};
  /* The move is heard on the pane alone, and only while a finger is on it: a page-wide
     listener that can stop a scroll would make every scroll wait on script. */
  if(!p.__sw){p.__sw=true;p.addEventListener("touchmove",move,{passive:false});}}
function move(ev){
  if(!g)return;
  var dx=ev.touches[0].clientX-g.x,dy=ev.touches[0].clientY-g.y;
  if(!g.on){
    if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){g=null;return;}
    if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.3)return;
    g.on=true;}
  ev.preventDefault();
  /* Held back where there is no tab to go to. */
  var l=tabsOf(g.p),i=l.indexOf(g.p.getAttribute("data-swcur")),step=(dx<0?1:-1)*(rtl()?-1:1);
  var end=i+step<0||i+step>=l.length;
  g.dx=dx;g.p.style.transition="none";g.p.style.transform="translateX("+(end?dx*0.25:dx*0.6)+"px)";}
function stop(){
  if(!g)return;var c=g;g=null;if(!c.on)return;
  var w=c.p.offsetWidth||1,v=Math.abs(c.dx)/Math.max(1,Date.now()-c.t);
  var step=(c.dx<0?1:-1)*(rtl()?-1:1);
  c.p.style.transform="";c.p.style.transition="";
  if((Math.abs(c.dx)>w*0.2||v>0.5)&&go(c.p,step)){tap("light");return;}
  if(c.p.animate&&!isReduced())c.p.animate([{transform:"translateX("+(c.dx*0.6)+"px)"},{transform:"none"}],{duration:200,easing:PAGE.ease});}
/* A tab's button tapped (or tapped for a swipe): which way the new pane comes from. */
function onClick(ev){
  var b=ev.target.closest&&ev.target.closest("#sheet button");if(!b)return;
  var p=document.querySelector("#sheet .swpane");if(!p)return;
  var a=p.getAttribute("data-swpane"),v=b.getAttribute("data-"+a);if(v==null)return;
  var l=tabsOf(p),from=l.indexOf(p.getAttribute("data-swcur")),to=l.indexOf(v);
  if(from<0||to<0||from===to){pend=0;return;}
  var dir=pend||(to>from?1:-1);pend=0;
  requestAnimationFrame(function(){settle();slideIn(dir);});}
/* Scrolled past the tabs, the sheet goes back to them, so the new pane starts at its top
   and the tabs do not jump (the pane is at least a screen tall, index.html). */
function settle(){
  var p=document.querySelector("#sheet .swpane"),box=p&&p.closest(".sheetbox");if(!box)return;
  var tabs=p.previousElementSibling,top=(tabs||p).getBoundingClientRect().top-box.getBoundingClientRect().top+box.scrollTop-8;
  if(box.scrollTop>top)box.scrollTop=Math.max(0,top);}

function bindPanes(){
  document.addEventListener("touchstart",start,{passive:true});
  document.addEventListener("touchend",stop,{passive:true});
  document.addEventListener("touchcancel",function(){if(g){g.p.style.transform="";g=null;}},{passive:true});
  document.addEventListener("click",onClick,true);}
export {bindPanes};
