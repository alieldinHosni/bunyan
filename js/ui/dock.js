/* Bunyan — dock
   The bottom navigation: a floating pill of round buttons, the one that is on opened out
   into a pill of its own with its name beside the icon.

   It is built once and then only updated. render() used to patch the whole bar on
   every state change, which restarted every transition from nothing; the buttons have
   to be the same elements from one tab to the next for the one being left to close as
   the new one opens. So the markup is written the first time and again only when the
   language changes the labels; every other render touches two things: the active
   class and aria-current.

   Position is CSS alone (see "The dock" in index.html). Nothing here moves the fixed
   bar; the one thing that moves is the dock inside it, out of the way on scroll (see
   "out of the way while reading" below). */
import {t} from "../i18n/dict.js";
import {featOn} from "../engine/feat.js";

/* Icons on one grid (22), one stroke, one cut: square ends and mitred corners, the
   structural style of the brand. Training is a dumbbell, plates and bar, which says
   lifting where the old heartbeat line said cardio; Coach is a whistle, the coach's
   own tool, where a speech bubble said only "chat". Food is the pie chart with a leaf
   set into the open quarter; Progress three rising bars. Profile is not here: it
   opens from the person at the top right of Training. Inline rather than masks, so the stroke takes the colour of the circle
   or the pill it sits in. */
var ICON={
  home:'<path d="M13.75 19.25v-7.33a.92.92 0 0 0-.92-.92H9.17a.92.92 0 0 0-.92.92v7.33M2.75 9.17a1.83 1.83 0 0 1 .65-1.4l6.42-5.5a1.83 1.83 0 0 1 2.36 0l6.42 5.5a1.83 1.83 0 0 1 .65 1.4v8.25a1.83 1.83 0 0 1-1.83 1.83H4.58a1.83 1.83 0 0 1-1.83-1.83z"/>',
  train:'<path d="M7.25 11h7.5M4.25 6h3v10h-3zM14.75 6h3v10h-3zM1.75 8.5h2.5v5h-2.5zM17.75 8.5h2.5v5h-2.5z"/>',
  food:'<path d="M11 2.4a8.6 8.6 0 1 0 8.6 8.6H11z"/><path d="M13.4 8.6c0-3.6 2.4-6 6.2-6 0 3.7-2.5 6-6.2 6z"/><path d="M13.4 8.6l3.2-3.2"/>',
  progress:'<path d="M3.5 19V13.5h4V19zM9 19V8.5h4V19zM14.5 19V3h4v16z"/>',
  /* The planning tab (programs, the library, meals, targets): a brain seen from the
     side (owner, 27 Oct; drawn for Bunyan): the cerebrum's dome with its main fissure and
     folds, the cerebellum tucked under the back, the stem. Drawn on the 24 grid and
     scaled to the dock's 22, round-capped where the others are cut square (a brain has
     no corners; index.html, the dock). The coach itself is the floating button now
     (js/ui/coachfab.js). */
  /* The redesign's tab bar (18 Dec): Coach is where the conversation is now, so a speech
     outline with the coach's line; Profile is a person. */
  coach:'<path d="M3.67 5h14.66v9.6H10.1l-4.1 3.2v-3.2H3.67z"/><path d="M7.8 9.8h6.4"/>',
  profile:'<circle cx="11" cy="7.3" r="3.6"/><path d="M3.7 19.3c.9-3.7 3.7-5.6 7.3-5.6s6.4 1.9 7.3 5.6"/>',
  brain:'<g transform="scale(.9167)"><path d="M6.2 15.2C4 14.4 2.8 12.2 3.2 9.8C3.6 6.6 6.4 4.1 10 3.6C13.8 3.1 17.6 4.4 19.6 7.2C21.2 9.4 21.2 12.4 19.8 14.2"/><path d="M6.2 15.2C8 15.9 10.6 16 12.6 15.4C13.6 15.1 14.4 15 15.2 15.1"/><path d="M15.2 15.1C15.2 17.3 16.9 18.9 18.8 18.5C20.5 18.1 21.2 16.2 20.2 14.6C19.6 13.8 18.6 13.6 17.6 13.9"/><path d="M13.1 15.6C13.4 17.4 13.8 19 14.4 20.6"/><path d="M6.4 12.6C8.6 11.4 11.4 11.2 13.8 12.4"/><path d="M12.6 3.5C11.8 5.2 13 6.6 12 8.6"/><path d="M6.2 6.6C7.6 7 8.2 8.2 7.6 9.6"/><path d="M16.4 5.2C15.8 6.6 16.8 7.8 18.4 8"/><path d="M15.2 10.2C16.6 10 17.8 10.8 18.4 12"/></g>'
};
/* id, what a screen reader announces, and the word beside the icon when its tab is on.
   The names are the sections', not the icons'; each label is the start of its
   accessible name, so what is read aloud matches what is seen. Short enough for the
   open pill on a small phone, in either language. */
function items(){
  /* Simple mode drops Coach and Progress unless turned back on for it (js/engine/feat.js). */
  return [
  /* The tab bar (owner, 18 Dec, the redesign): Training, Food, Progress, Coach, Profile,
     each with its name under it. "Profile " (the space) is the tab's short word in
     Arabic, الملف: the title's الملف الشخصي does not fit a fifth of the screen. */
  ["train",t("Training"),t("Training")],["food",t("Food"),t("Food")],["progress",t("Progress"),t("Progress")],
  ["coach",t("Coach"),t("Coach")],["profile",t("Profile"),t("Profile ").trim()]].filter(function(it){return it[0]!=="coach"&&it[0]!=="progress"||featOn(it[0]);});}

var built=null;   /* the label set the markup was written with */

function build(el){
  var list=items();
  el.setAttribute("aria-label",t("Main navigation"));
  /* n2, n3: Simple mode's shorter dock, as wide as what it holds (index.html) */
  el.innerHTML='<div class="dock'+(list.length<4?' n'+list.length:'')+'">'
   +list.map(function(it){
     return '<button type="button" class="dock-b" data-tab="'+it[0]+'" aria-label="'+it[1]+'">'
      +'<svg viewBox="0 0 22 22" width="24" height="24" aria-hidden="true" focusable="false">'
      +ICON[it[0]]+'</svg><span class="dock-l" aria-hidden="true">'+it[2]+'</span></button>';}).join("")
   +'<span class="dock-hl" aria-hidden="true"></span></div>';
  built=key(list);hlOn=null;
  if(ro){ro.disconnect();ro=null;}
  watchHl(el);
}

/* ---- the highlight that travels --------------------------------------------------
   Owner, 2 Nov: "the red highlight … should be animated as it's moving from training to
   progress". The red is one shape under the buttons, not each button's own fill: on a
   change of tab it leaves the old button and lands on the new one. The new button opens
   into its pill as it arrives (its width is a CSS transition), so each frame the shape
   is eased from where it started towards where the new button is at that frame, and it
   lands exactly on it. Reduced motion: it is simply there. */
var HL_MS=460,hlOn=null,hlAnim=0;
function ease(x){var c=1.25;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2);}   /* out, with a small overshoot */
/* The page's own landing curve, for the highlight that lands with a swiped page. */
function easeOut(x){return 1-Math.pow(1-x,3);}
function rectOf(b){return {x:b.offsetLeft,w:b.offsetWidth};}
function place(hl,r){hl.style.transform="translate3d("+r.x.toFixed(1)+"px,0,0)";hl.style.width=r.w.toFixed(1)+"px";}
function hlNow(hl){return hl.style.width?{x:parseFloat((hl.style.transform.match(/translate3d\(([-\d.]+)px/)||[0,0])[1]),w:parseFloat(hl.style.width)}:null;}
function moveHl(el,btn,ms,force){
  var hl=el.querySelector(".dock-hl");if(!hl||!btn)return;
  var id=btn.getAttribute("data-tab"),dur=ms||HL_MS;
  cancelAnimationFrame(hlAnim);traveling=false;
  var from=hlNow(hl);
  if(!from||(!force&&(hlOn===null||hlOn===id))||reducedMotion()){
    hlOn=id;
    /* Follow the button while it opens, without travelling. */
    var t0=performance.now();
    (function stick(){place(hl,rectOf(btn));if(performance.now()-t0<HL_MS)hlAnim=requestAnimationFrame(stick);})();
    return;}
  hlOn=id;
  var start=performance.now();
  traveling=true;
  (function step(now){
    var k=Math.min(1,(now-start)/dur),e=ms?easeOut(k):ease(k),to=rectOf(btn);
    place(hl,{x:from.x+(to.x-from.x)*e,w:Math.max(8,from.w+(to.w-from.w)*e)});
    if(k<1)hlAnim=requestAnimationFrame(step);else{traveling=false;settleHl(el);}})(start);}
/* The highlight put back on the button that is on, where that button is now (owner,
   3 Nov: after the chat opened over a tab change and closed, the red sat half on the
   wrong button). Its place is measured while it travels; if the dock moved or resized
   in the meantime — hidden under a panel, a button still opening into its pill — that
   measure was stale and nothing measured again until the next tab change. Now any
   change of size in the dock, a window resize, and every sync settle it on the button,
   unless it is mid-flight. A hidden dock (no width) is left for when it shows. */
var traveling=false,ro=null;
function settleHl(el){
  if(traveling||!el)return;
  var hl=el.querySelector(".dock-hl"),on=el.querySelector(".dock-b.on");
  if(!hl||!on||!on.offsetWidth)return;
  place(hl,rectOf(on));}
function watchHl(el){
  if(ro||typeof ResizeObserver==="undefined")return;
  ro=new ResizeObserver(function(){settleHl(el);});
  el.querySelectorAll(".dock,.dock-b").forEach(function(x){ro.observe(x);});
  window.addEventListener("resize",function(){settleHl(el);});}
function key(list){return list.map(function(it){return it[1]+"/"+it[2];}).join("|");}

/* ---- out of the way while reading ------------------------------------------------
   Scrolling down slides the dock away and scrolling up brings it back.

   Each move is one CSS transition, handed to the compositor whole. It used to be a
   position written from script on every scroll event, and on a phone that lands a
   frame behind the page — the dock judders against the content it is meant to move
   with — and a layer pushed off the screen that way is repainted when it comes back,
   so its icons flicker in. A transition runs off the main thread: it is smooth however
   busy the page is, and the dock is never repainted while it moves.

   It still keeps the scroll's pace. The move is slower for a slow scroll and quicker
   for a flick (SLOW…QUICK ms), and it always eases out, so it never snaps. A change of
   mind half-way turns it round from where it is.

   When it moves:
   - Away once the page has gone AWAY px down in one go, past the first TOP px.
   - Back once it has come BACK px up in one go. A small reversal — a thumb adjusting,
     a flick settling — is not someone asking for the dock.

   These are short pages, not a feed, so:
   - The rubber band past either end is not scrolling: positions are clamped to the
     page, so the bounce at the bottom can never read as a scroll up.
   - Reaching the bottom does not bring it back. Only scrolling up does.
   - A page that gets shorter under the reader (a set deleted at the end) carries the
     position up with it. That is not a scroll up either.
   - A page with less than about a third of a screen to scroll keeps its dock. Hiding
     it there buys almost nothing and only makes it flicker.
   It is always there at the top of a page, on a new screen, and when focus moves into
   it.

   Only the dock inside <nav> moves, and the workout bar's pill, which drops into the
   dock's place rather than leaving, so a workout in progress stays one tap away. The
   fixed boxes themselves never move (see "The dock" in index.html). */
var TOP=56,AWAY=24,BACK=40,QUICK=300,SLOW=520;
var navEl=null,wbEl=null,away=false,travel=0,lastY=null,lastMax=0,acc=0,trail=[];
function measure(){
  var d=navEl&&navEl.firstChild;if(!d)return;
  var lift=parseFloat(getComputedStyle(navEl).paddingBottom)||12;
  /* Its height, the gap under it, and room for its shadow. */
  travel=d.offsetHeight+lift+24;}
function reducedMotion(){
  try{return document.body.classList.contains("noanim")||matchMedia("(prefers-reduced-motion: reduce)").matches;}
  catch(e){return false;}}
function maxScroll(){return Math.max(0,document.documentElement.scrollHeight-window.innerHeight);}
function tooShort(){return maxScroll()<Math.max(travel*2,window.innerHeight*.35);}
/* How fast the page is moving, px/ms, over about the last tenth of a second. */
function speed(){
  if(trail.length<2)return 0;
  var a=trail[0],b=trail[trail.length-1];
  return b[0]>a[0]?Math.abs(b[1]-a[1])/(b[0]-a[0]):0;}
/* A slow scroll (0.15 px/ms and under) gets the slow move, a flick (1.5 and over) the
   quick one, and everything between is in proportion. */
function paceFor(v){
  var k=Math.min(1,Math.max(0,(v-.15)/1.35));
  return Math.round(SLOW-(SLOW-QUICK)*k);}
function setAway(on,ms){
  if(away===on)return;
  away=on;
  var fade=reducedMotion();
  /* The floating Coach (js/ui/coachfab.js) steps aside with the dock. */
  [navEl,wbEl,document.getElementById("cfab")].forEach(function(el){
    if(!el)return;
    /* Duration first, in the same style change as the class: a transition takes the
       timing of the style it is going to. */
    el.style.setProperty("--dt",(fade?150:ms||SLOW)+"ms");
    el.classList.toggle("dfade",fade);
    el.classList.toggle("dhid",on);});}
function showDock(){acc=0;setAway(false,paceFor(speed()));}
function onScroll(){
  /* A sheet pins the page (lockScroll), which reads as a jump to the top and, when it
     closes, back down again. Neither is the user scrolling. */
  if(document.body.style.position==="fixed"){lastY=null;return;}
  var max=maxScroll(),now=performance.now();
  /* Clamped: iOS reports positions past either end while the page bounces. */
  var y=Math.min(max,Math.max(0,window.pageYOffset||0));
  var shrank=max<lastMax&&y>=max-1;
  lastMax=max;
  if(lastY===null||shrank){lastY=y;acc=0;trail=[[now,y]];return;}
  var dy=y-lastY;
  if(!travel)measure();
  /* The first event of a new scroll is measured over one frame: the one before it
     belongs to the last scroll, however long ago that was. */
  if(!trail.length||now-trail[trail.length-1][0]>100)trail=[[now-16,lastY]];
  lastY=y;
  trail.push([now,y]);
  while(trail.length>2&&now-trail[0][0]>110)trail.shift();
  if(y<=TOP||tooShort()){showDock();return;}
  if(!dy)return;
  /* Distance in one direction; turning round starts the count again. */
  acc=(acc*dy>0?acc:0)+dy;
  if(!away&&acc>=AWAY)setAway(true,paceFor(speed()));
  else if(away&&acc<=-BACK)setAway(false,paceFor(speed()));}
function initDockScroll(){
  navEl=document.getElementById("nav");wbEl=document.getElementById("wbar");
  window.addEventListener("scroll",onScroll,{passive:true});
  /* Only re-measured: Safari fires resize as its toolbar collapses mid-scroll, and
     showing the dock then would bring it back while scrolling down. */
  window.addEventListener("resize",function(){measure();lastMax=maxScroll();
    var on=navEl&&navEl.querySelector(".dock-b.on"),hl=navEl&&navEl.querySelector(".dock-hl");if(on&&hl)place(hl,rectOf(on));});
  /* Keyboard and screen-reader users reach the dock by focus, not by scrolling. */
  if(navEl)navEl.addEventListener("focusin",showDock);}
/* After every render. A new screen — another tab, or a page inside one, like a day or
   the exercise library — always opens with the dock in view, and so does a page too
   short to be worth hiding it on. */
var lastScreen=null;
function checkDock(screen){
  var moved=lastScreen!==null&&screen!==lastScreen;
  lastScreen=screen;
  /* A new screen starts its own scroll: whatever position it lands on, or an event
     still in flight from the old one, is not the user scrolling it. */
  if(moved){lastY=null;acc=0;}
  if(!away)return;
  if(!travel)measure();
  if(moved||tooShort())showDock();}

/* The whole of what changes when the tab does. */
/* advice: how many things Coach AI has to say. A dot on Coach says there is
   something; the number is in its accessible name. */
function syncDock(el,tab,advice){
  if(!el)return;
  /* Profile opens from Training's header, so Training stays lit under it. */
  if(tab==="profile")tab="train";
  if(built!==key(items())||!el.firstChild)build(el);
  var btns=el.querySelectorAll(".dock-b");
  for(var i=0;i<btns.length;i++){
    var id=btns[i].getAttribute("data-tab"),on=id===tab;
    btns[i].classList.toggle("on",on);
    if(on){btns[i].setAttribute("aria-current","page");if(hlOn!==id)moveHl(el,btns[i]);}
    else btns[i].removeAttribute("aria-current");
    if(id==="coach"){
      var dot=!!advice;
      if(btns[i].classList.contains("advice")!==dot)btns[i].classList.toggle("advice",dot);
      var lbl=t("Coach")+(dot?", "+t(advice===1?"1 thing to look at":"{n} things to look at").replace("{n}",advice):"");
      if(btns[i].getAttribute("aria-label")!==lbl)btns[i].setAttribute("aria-label",lbl);}
  }
  settleHl(el);
}

/* ---- with the finger ----------------------------------------------------------
   Owner, 10 Nov: swiping between the main tabs, the highlight moved only once the page
   had landed and been drawn, half a second behind it. Now it travels with the page:
   dockFollow moves it towards the next tab by the share of the screen the finger has
   brought the page; dockLand sets the next tab on at once (its pill opens as the page
   slides) and carries the highlight the rest of the way over the slide's own time;
   dockBack takes it home with a page that springs back. */
var dragFrom=null;
function navOf(){return navEl||document.getElementById("nav");}
function dockFollow(tab,f){
  var el=navOf(),hl=el&&el.querySelector(".dock-hl"),cur=el&&el.querySelector(".dock-b.on"),to=el&&el.querySelector('.dock-b[data-tab="'+tab+'"]');
  if(!hl||!cur||!to||reducedMotion())return;
  cancelAnimationFrame(hlAnim);traveling=true;
  if(!dragFrom)dragFrom=rectOf(cur);
  var a=dragFrom,b=rectOf(to),k=Math.max(0,Math.min(1,f));
  place(hl,{x:a.x+(b.x-a.x)*k,w:Math.max(8,a.w+(b.w-a.w)*k)});}
function dockLand(tab,ms){
  var el=navOf();if(!el)return;dragFrom=null;
  var btns=el.querySelectorAll(".dock-b"),on=null;
  for(var i=0;i<btns.length;i++){var id=btns[i].getAttribute("data-tab"),y=id===tab;
    btns[i].classList.toggle("on",y);if(y){btns[i].setAttribute("aria-current","page");on=btns[i];}else btns[i].removeAttribute("aria-current");}
  if(on){hlOn=null;moveHl(el,on,ms,true);hlOn=tab;}}
function dockBack(ms){
  var el=navOf();dragFrom=null;if(!el)return;
  var on=el.querySelector(".dock-b.on");if(!on){traveling=false;return;}
  moveHl(el,on,ms||320,true);}

export {checkDock, dockBack, dockFollow, dockLand, initDockScroll, syncDock};
