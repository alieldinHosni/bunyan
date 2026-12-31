/* Bunyan — moving between a workout's exercises by swipe
   The exercise follows the finger left and right with the next one beside it, edge to
   edge; let go past a quarter of the screen, or with a quick flick, and the two travel on
   together. Short of that they go back, so a nudge never changes the exercise. (Until 5.14
   the old one left on its own, the screen stood empty, and only then did the next one
   come; owner, 29 Dec: "the transition between these pages is very slow".)

   The rules that keep it from firing by mistake:
   - Direction is decided once per touch, after 10px of movement: more across than down is
     a swipe, plainly down (1.3 ×) a scroll for the rest of that touch, and between the two
     it waits for the finger to say (a thumb sets out in an arc).
   - A touch that starts within 20px of either screen edge (the system's own back gesture),
     or in a field being typed into, is never a swipe. A number not being typed into is part
     of the page: the weight and the reps are a third of the screen, and a swipe across them
     did nothing (owner, 26 Dec). A tap on one still opens it.
   - At the first and last exercise the pane resists and always springs back.
   - After a change there is a short pause before another swipe is read, so one fling
     cannot carry it two exercises.
   - The tap that ends a swipe never reaches the button under the finger.

   Direction follows the content: dragging it left brings in what is to the right —
   the next exercise in English, the previous one in Arabic.

   The plan pages' tabs move the same way (owner, 3 Nov: "navigate through these pages by
   swiping left and right as I am doing in the workout page"): a pane marked data-pswipe
   ("tplan" Training, "fplan" Food) is one tab; swiped, the next tab comes in. A touch that starts in something that scrolls sideways
   (templates, pills) or on a grip is that thing's, not a swipe. */
import {isReduced} from "./motion.js";
import {gestureMs, PAGE, settle} from "./transit.js";
import {tap} from "./view.js";
import {peekArts} from "./art.js";
import {onImg} from "../data/exercises.js";

var NEXT=null,H=null,st=null,lockUntil=0,swallowUntil=0;
var EDGE=20,SLOP=10,RATIO=1.3;
/* A whole page (a main tab, a plan page's tab) asks for a plainer sideways drag than an
   exercise does: further (PSLOP), more level (PRATIO), and never while the page is
   scrolling under the finger. A thumb scrolling down drifts sideways; read as a page
   swipe, the page followed it a little and sprang back, a shake left and right on
   every page (owner, 25 Nov). */
var PSLOP=16,PRATIO=2;

/* Swipes run the same way in both languages (owner, 30 Nov: in Arabic "swipe right to
   go left … doesn't make sense"): a swipe to the left is the next one. What a swipe moves
   along — the dock, the plan pages' tabs, a workout's segments — keeps one left-to-right
   order in Arabic too (index.html), so the page and its strip always agree. */
function rtl(){return false;}
/* The exercise a drag of dx moves to: +1 next, -1 previous. */
function stepOf(dx){var s=dx<0?1:-1;return rtl()?-s:s;}
var SEL="[data-exswipe],[data-pswipe],#app[data-tswipe]";
/* The thing a swipe moves: an exercise, a plan page's tab, or, on a main tab's own page
   (render.js marks #app data-tswipe), the page itself, between the four tabs of the dock. */
/* The live page only: a still copy of it (js/ui/motion.js stillCopy, the workout dropping
   away on ⌄) keeps the id and the workout's own pane for its 320 ms. Bound then, the copy
   took the listener and the page under it never swiped (owner, 21 Dec). */
var LIVE="#app:not(.stillcopy)";
function pane(){return document.querySelector(LIVE+" [data-exswipe],"+LIVE+" [data-pswipe]")||document.querySelector(LIVE+"[data-tswipe]");}
function kindOf(p){return p.getAttribute("data-pswipe")||(p.hasAttribute("data-tswipe")?"tab":"ex");}
/* Something between the touch and the pane that scrolls sideways keeps the touch. */
function sideScroller(el,p){
  for(var e=el;e&&e!==p;e=e.parentElement){
    if(e.scrollWidth>e.clientWidth+2){var o=getComputedStyle(e).overflowX;if(o==="auto"||o==="scroll")return true;}}
  return false;}

/* A field keeps its touch; on an exercise, only the one being typed into does. */
function holdsTouch(el,p){
  var f=el.closest("input,textarea,select,[contenteditable],[data-grip]");
  return !!f&&!(kindOf(p)==="ex"&&f.matches("input")&&f!==document.activeElement);}

function onStart(ev){
  /* A new finger is a new tap: only the swipe's own click is swallowed (31 Dec: the first tap after any swipe did nothing for 0.4 s). */
  swallowUntil=0;
  /* A second finger, or an end never heard: what was being dragged goes back, and its neighbour with it. */
  cancel();
  if(!H||ev.touches.length!==1||Date.now()<lockUntil)return;
  var t0=ev.target,p=t0&&t0.closest&&t0.closest(SEL);
  /* Below a short page (owner, 21 Dec: Training with a workout put away ends at its
     cards, well above the workout bar), the finger lands on the page's ground, not on
     the page: that is the page too. */
  var bare=!p&&(t0===document.body||t0===document.documentElement);
  if(bare)p=document.querySelector(LIVE+"[data-tswipe]");
  if(!p||(!bare&&(holdsTouch(t0,p)||sideScroller(t0,p))))return;
  /* On a main tab's page, the day's card and Training's week keep their own swipes. */
  if(p.hasAttribute("data-tswipe")&&t0.closest("[data-swipe]"))return;
  var tt=ev.touches[0];
  if(tt.clientX<EDGE||tt.clientX>window.innerWidth-EDGE)return;
  /* A plan tab travels the whole screen, not its own width: by its own width the margin
     beside it was still on screen when the slide ended, and the old tab showed there for
     a moment before it went (owner, 4 Nov). */
  var k0=kindOf(p);
  st={p:p,k:k0,x:tt.clientX,y:tt.clientY,mode:null,dx:0,w:document.documentElement.clientWidth||window.innerWidth,
      samples:[[Date.now(),tt.clientX]],sy:window.scrollY||0};}

function onMove(ev){
  if(!st)return;
  if(ev.touches.length!==1){cancel();return;}
  var tt=ev.touches[0],dx=tt.clientX-st.x,dy=tt.clientY-st.y;
  /* A chart held to be read (js/ui/scrub.js) keeps the finger; a swipe across one that
     was not held is still a swipe. */
  if(!st.mode&&document.documentElement.classList.contains("scrubbing")){st=null;return;}
  if(!st.mode){
    var pg=st.k!=="ex",slop=pg?PSLOP:SLOP;
    /* the page has scrolled since the touch began: it is a scroll, not a swipe */
    if(pg&&Math.abs((window.scrollY||0)-st.sy)>1){st=null;return;}
    if(Math.abs(dx)<slop&&Math.abs(dy)<slop)return;
    if(pg)st.mode=Math.abs(dx)>Math.abs(dy)*PRATIO?"h":"v";
    else if(Math.abs(dx)>Math.abs(dy))st.mode="h";
    else if(Math.abs(dy)>Math.abs(dx)*RATIO)st.mode="v";
    else return;
    if(st.mode==="v"){st=null;return;}
    /* The way the drag set out is the only way it can go. Brought back past where it
       started, the finger has changed its mind: the pane rests there and, let go, stays.
       Read the other way, coming back went on to the tab before, and from Food that is
       Training, which looked like the app starting again (owner, 4 Nov). */
    st.dir=dx<0?-1:1;
    /* At the first or last of a main tab's own tabs (Progress), the swipe carries on to
       the dock's next tab, as it would on a page without tabs of its own. */
    if(st.k!=="ex"&&st.k!=="tab"&&!H.can(stepOf(st.dir),st.k)){var ap=document.getElementById("app");
      if(ap&&ap.hasAttribute("data-tswipe")&&H.can(stepOf(st.dir),"tab")){st.p=ap;st.k="tab";st.w=document.documentElement.clientWidth||window.innerWidth;}}
    /* Measured from here, so the pane does not jump by the slop. */
    st.x=tt.clientX;dx=0;}
  if(dx*st.dir<0)dx=0;
  if(ev.cancelable&&st.k!=="tab")ev.preventDefault();
  st.dx=dx;
  st.samples.push([Date.now(),tt.clientX]);
  if(st.samples.length>6)st.samples.shift();
  var x=H.can(stepOf(st.dir),st.k)?dx:dx*0.3;
  /* A plan page: the highlight over its tabs moves with the finger, the same share of a
     tab as the page has moved of its width (owner, 3 Nov: it lagged behind the page). */
  if(st.k!=="ex"&&st.k!=="tab")segFollow(st,x);
  peekFollow(st,x,stepOf(st.dir));
  /* A main tab's page: the dock's highlight goes with it (js/ui/dock.js dockFollow). */
  if(st.k==="tab"&&H.follow&&H.can(stepOf(st.dir),"tab"))H.follow(stepOf(st.dir),Math.abs(x)/st.w);
  st.p.style.transition="none";
  st.p.style.transform="translateX("+Math.round(x)+"px)";}

/* The tabs' highlight: where it was when the drag began, and where the drag has it now. */
function tabsOf(){return document.querySelector(LIVE+" .psecs");}
function segFollow(s,x){
  var g=tabsOf();if(!g)return;
  if(s.i0==null){s.g=g;s.i0=parseFloat(g.style.getPropertyValue("--i"))||0;s.n=parseFloat(g.style.getPropertyValue("--n"))||2;}
  var f=(rtl()?x:-x)/s.w;
  g.classList.add("drag");
  g.style.setProperty("--i",String(Math.max(-0.15,Math.min(s.n-0.85,s.i0+f))));}
function segSettle(s,to,ms){
  var g=s&&s.g;if(!g||s.i0==null)return;
  g.style.setProperty("--segdur",(ms||320)+"ms");
  g.classList.remove("drag");
  void g.offsetWidth;
  g.style.setProperty("--i",String(to));}
/* The tab next door, under the finger: drawn when the drag picks a direction (H.peek),
   placed beside the tab being dragged and moved with it, so the next tab slides in as
   the finger goes rather than empty ground. Turning back the other way swaps it. */
function peekFollow(s,x,toStep){
  /* A tap can name a tab further than next door (Meal plan straight to Daily goals). */
  var step=toStep||stepOf(x);
  if(!H.can(step,s.k)||!H.peek){peekDrop(s);return;}
  if(!s.nb||s.nbStep!==step){
    peekDrop(s);
    var w=takePeek(step,s.k);if(!w)return;
    if(s.k==="ex"){besideEx(s,w,x);s.nb=w;s.nbStep=step;return;}
    if(!s.base){var t0=s.p.style.transform;s.p.style.transform="";s.base=s.p.getBoundingClientRect();s.p.style.transform=t0;
      /* Scrolled down this tab, the next one comes in from its own top, at the top of the
         screen, not from as far down it as this one was; landing puts the page there. */
      s.top=Math.max(s.base.top,safeTop()+12);
      /* Progress holds its tabs at the top: the next one comes in under them, where the page
         lands (view.js settleTabs), not behind them (owner, 26 Dec). */
      var stick=s.k==="tab"?null:document.querySelector(LIVE+" .pgstick"),hd=stick&&document.querySelector(LIVE+" .pghead");
      if(hd)s.top=Math.max(s.base.top,s.base.top-stick.getBoundingClientRect().top+(parseFloat(getComputedStyle(hd).top)||0));}
    var tabk=s.k==="tab";
    /* A whole page comes in from its top, at the top of the screen, with the page's own
       padding round it; a plan tab's content sits where the tab's pane stands. */
    if(tabk)s.top=Math.max(s.base.top,0);
    w.style.cssText="position:fixed;left:"+s.base.left+"px;top:"+s.top+"px;width:"+s.base.width+"px;margin:0;padding:"+(tabk?getComputedStyle(s.p).padding:"0")+";max-width:none;pointer-events:none;z-index:0";
    w.style.transform="translateX("+Math.round(x+((x||s.dir)<0?s.w:-s.w))+"px)";
    document.body.appendChild(w);
    /* finished, as the page will land (transit.js settle) */
    settle(w);
    /* In the page the first card's top margin merges with the gap under the tabs; drawn
       on its own it does not, and the tab came in lower than it then landed: the page
       jumped up as it arrived (owner, 4 Nov: Programs, 12 px). Placed as the page will
       place it. */
    var fc=tabk?null:w.querySelector(".psec").firstElementChild,cur=s.p.firstElementChild,tabs=tabsOf(),
        mb=tabs?parseFloat(getComputedStyle(tabs).marginBottom)||0:0,
        mn=fc?ownTop(w,fc):0,mc=cur?parseFloat(getComputedStyle(cur).marginTop)||0:0;
    /* A tab with room of its own at the top keeps its first card's margin inside it. */
    if(fc&&parseFloat(getComputedStyle(fc.parentNode).paddingTop)>0){fc.style.marginTop=mn+"px";mn=mc=mb;}
    else if(fc)fc.style.marginTop="0px";
    /* Scrolled down this tab, the next comes in from its top, unless it is too short for
       the page to scroll that far: then it stands where the page will come to rest with
       it (the end of the page), not where it could never land. */
    var sy=window.scrollY||0;
    if(sy>0){
      var docH=document.documentElement.scrollHeight,vh=window.innerHeight,
          newDoc=docH-s.p.offsetHeight+w.offsetHeight,maxS=Math.max(0,newDoc-vh),
          paneDoc=s.base.top+sy,want=paneDoc-s.top;
      if(want>maxS){s.top=paneDoc-maxS;if(tabk)w.style.top=s.top+"px";}}
    if(!tabk)w.style.top=(s.top+Math.max(mb,mn)-Math.max(mb,mc))+"px";
    s.nb=w;s.nbStep=step;}
  s.nb.style.transform="translateX("+Math.round(x+((x||s.dir)<0?s.w:-s.w))+"px)";}
/* The exercise next door, level with this one, a screen's width away. */
function besideEx(s,w,x){
  var r=s.p.getBoundingClientRect(),left=r.left-(new DOMMatrix(getComputedStyle(s.p).transform)).m41;
  overPage(w,left,r.top,r.width);
  w.style.transform="translateX("+Math.round(x+((x||s.dir)<0?s.w:-s.w))+"px)";
  settle(w);}
/* A copy of an exercise laid over the page where the exercise itself stands. */
function overPage(w,left,top,width){
  w.style.cssText="position:fixed;left:"+left+"px;top:"+top+"px;width:"+width+"px;margin:0;padding:0;max-width:none;pointer-events:none;z-index:0";
  document.body.appendChild(w);
  var d=top-w.querySelector("[data-exswipe]").getBoundingClientRect().top;
  if(Math.abs(d)>.5)w.style.top=(top+d)+"px";}

/* The tabs next door, drawn ahead while nothing is happening (owner, 3 Nov: the swipe
   still caught). Drawing one meant laying out the whole page as it would be, and doing
   that as the finger began to move was the hitch at the start of every swipe. Made
   again after every paint, since what they show may have changed. */
var pre={},preT=0;
function buildPeek(step,k,now){
  var html=H.peek(step,k);if(html==null)return null;
  var w=document.createElement("div");w.id="app";w.className="stillcopy peek";w.setAttribute("aria-hidden","true");w.inert=true;
  var p=document.createElement("div");p.className=html.c||(k==="tab"?"tpeek":"psec");p.innerHTML=html.c?html.h:html;if(html.k)p.setAttribute("data-pswipe",html.k);
  p.querySelectorAll("[id]").forEach(function(e){e.removeAttribute("id");});
  /* Built ahead it is off the page, where the page's own listener does not hear a picture
     arrive: its grey stayed until the tab landed, then every row's picture came in at once
     (owner, 26 Dec: "the app glitches, flashes"). */
  w.addEventListener("load",onImg,true);w.addEventListener("error",onImg,true);
  /* Off the screen until the finger brings it, so a lazy picture would wait to load
     until it was already showing: asked for now. */
  /* Only for the copy a finger is about to bring in: built ahead while idle, after every
     paint, the pictures of both neighbours were fetched and decoded each time, memory
     the phone could not spare (owner, 17 Nov: restarts while swiping). */
  if(now){
    p.querySelectorAll('img[loading="lazy"]').forEach(function(im){im.loading="eager";});
    p.querySelectorAll("img").forEach(function(im){if(im.decode)im.decode().catch(function(){});});}
  w.appendChild(p);return w;}
function takePeek(step,k){
  var c=pre[step],w=c&&c.k===k?c.w:null;pre[step]=null;
  if(w){w.querySelectorAll('img[loading="lazy"]').forEach(function(im){im.loading="eager";});
    w.querySelectorAll("img").forEach(function(im){if(im.decode)im.decode().catch(function(){});});}
  w=w||buildPeek(step,k,true);
  /* its drawings start drawing as it comes in, and the page carries them on (art.js) */
  if(w)peekArts(w);
  return w;}
function prepPeeks(){
  pre={};clearTimeout(preT);
  var p=pane();if(!p||!H||!H.peek)return;
  /* An exercise is drawn as the finger sets out: it is small, and a rest's clock runs on it. */
  var k=kindOf(p);if(k==="ex")return;
  var idle=window.requestIdleCallback||function(f){return setTimeout(f,120);};
  /* One neighbour at a time, each its own task (owner, 30 Nov: "needs to be faster in
     respond"): Safari has no requestIdleCallback, so both were drawn in one block a
     moment after every screen, and a tap made then waited for the two. */
  var one=function(step,then){idle(function(){
    if(st||pane()!==p)return;
    if(H.can(step,k)){var w=buildPeek(step,k);if(w)pre[step]={k:k,w:w};}
    if(then)then();});};
  preT=setTimeout(function(){one(-1,function(){preT=setTimeout(function(){one(1);},0);});},250);}
/* The pictures of a page within the screen, asked for now rather than lazily. */
function seenImgs(root){
  var h=window.innerHeight||800,w=window.innerWidth||400,out=[];
  root.querySelectorAll("img").forEach(function(im){
    var r=im.getBoundingClientRect();
    if(r.bottom>-50&&r.top<h+50&&r.right>-50&&r.left<w+50&&r.width>0){if(im.loading==="lazy")im.loading="eager";out.push(im);}});
  return out;}
var _sat=null;
function safeTop(){
  if(_sat==null){var d=document.createElement("div");d.style.cssText="position:fixed;top:0;height:0;padding-top:env(safe-area-inset-top);visibility:hidden";
    document.body.appendChild(d);_sat=d.offsetHeight||0;d.remove();}
  return _sat;}
/* The top margin a tab's first card has in the page. The copy's style takes it away
   (#app.peek>.psec>:first-child), so read as the copy it was always 0, and Programs came
   in 8 px above where it lands; the page was then scrolled to match, the title and tabs
   moving up at every tab change (owner, 21 Dec). */
function ownTop(w,fc){w.classList.remove("peek");var m=parseFloat(getComputedStyle(fc).marginTop)||0;w.classList.add("peek");return m;}
function peekDrop(s){if(s&&s.nb){s.nb.remove();s.nb=null;s.nbStep=0;}}
function springBack(p,s){
  if(s)segSettle(s,s.i0,320);
  if(s&&s.k==="tab"&&H.back)H.back(320);
  /* The tab next door goes back where it came from with the dragged one. */
  if(s&&s.nb){var nb=s.nb;s.nb=null;
    if(isReduced()||!nb.animate)nb.remove();
    else{var a=nb.animate([{transform:nb.style.transform},{transform:"translateX("+(((s.dir||s.dx)<0)?s.w:-s.w)+"px)"}],{duration:320,easing:"cubic-bezier(0.2,0,0,1)",fill:"forwards"});
      a.onfinish=function(){nb.remove();};setTimeout(function(){if(nb.parentNode)nb.remove();},600);}}
  if(isReduced()){p.style.transition="";p.style.transform="";p.style.opacity="";return;}
  p.style.transition="transform 320ms cubic-bezier(0.2,0,0,1),opacity 320ms ease";
  p.style.transform="";p.style.opacity="";
  /* Left on, the page's next move (the back swipe) eased after the finger. */
  setTimeout(function(){if(/^transform 320ms/.test(p.style.transition))p.style.transition="";},360);}

function cancel(){var s=st;st=null;if(s&&s.mode==="h")springBack(s.p,s);}

function onEnd(){
  var s=st;st=null;
  if(!s||s.mode!=="h")return;
  swallowUntil=Date.now()+400;
  var step=stepOf(s.dir);
  /* Back where it started, or nearly: a change of mind, never the other tab. */
  if(s.dx*s.dir<=0){springBack(s.p,s);return;}
  /* Speed over the last moments of the drag, px/ms. */
  var a=s.samples[0],b=s.samples[s.samples.length-1],v=b[0]>a[0]?(b[1]-a[1])/(b[0]-a[0]):0;
  /* Held still before it was let go: no speed left. An exercise asks for less than a page. */
  if(Date.now()-b[0]>120)v=0;
  var ex=s.k==="ex",far=Math.abs(s.dx)>s.w*(ex?0.24:0.3),flick=Math.abs(v)>(ex?0.35:0.45)&&Math.abs(s.dx)>(ex?28:40)&&(v<0)===(s.dx<0);
  if(!H.can(step,s.k)||!(far||flick)){springBack(s.p,s);return;}
  lockUntil=Date.now()+380;
  /* The touch's own end: the one moment an iPhone allows the tick. */
  tap();
  /* Dragged left, the old exercise leaves to the left and the new one comes in from
     the right; dragged right, the other way round. */
  var from=s.dx<0?1:-1;
  if(isReduced()){peekDrop(s);s.p.style.transition="";s.p.style.transform="";s.p.style.opacity="";H.go(step,s.k);return;}
  slidePlan(s,step);}

/* An exercise changed by a tap (a superset's other picture, Next, ⋯): the one leaving is
   copied before the change (leave), and the two travel across together after it (enter),
   as a swipe let go moves them. from: +1 the new one comes from the right, -1 the left. */
function leave(){
  var p=pane();if(!p||kindOf(p)!=="ex"||isReduced()||!p.animate||st||document.documentElement.classList.contains("pgmoving"))return null;
  var r=p.getBoundingClientRect(),w=document.createElement("div"),o=document.createElement("div"),c=p.cloneNode(true);
  w.id="app";w.className="stillcopy peek";w.setAttribute("aria-hidden","true");w.inert=true;o.className="sess fw";
  c.querySelectorAll("[id]").forEach(function(e){e.removeAttribute("id");});
  c.querySelectorAll("img").forEach(function(e){e.decoding="sync";});
  o.appendChild(c);w.appendChild(o);
  return {w:w,r:r};}
function enter(from,old){
  var p=pane();if(!p||!old||!from||kindOf(p)!=="ex")return;
  var W=document.documentElement.clientWidth||window.innerWidth,o={duration:PAGE.ms,easing:SE};
  overPage(old.w,old.r.left,old.r.top,old.r.width);settle(old.w);settle(p);
  lockUntil=Date.now()+PAGE.ms;
  var done=function(){old.w.remove();};
  p.animate([{transform:"translateX("+from*W+"px)"},{transform:"none"}],o);
  var a=old.w.animate([{transform:"none"},{transform:"translateX("+(-from*W)+"px)"}],Object.assign({fill:"forwards"},o));
  a.onfinish=a.oncancel=done;setTimeout(done,PAGE.ms+250);}

/* A plan tab let go: the tab you dragged and the next one travel on together, edge to
   edge, from where the finger left them (a still copy of the old one goes out as the new
   one comes in; transform only, so the frosted cards never lose their blur), at the
   pace the rest of the width needs. The highlight over the tabs lands with them. If the
   page had been scrolled past its tabs, it eases back up to them once the tab is in. */
/* The one page curve (js/ui/transit.js). */
var SE=PAGE.ease;
function slidePlan(s,step){
  var w=s.w,dx=s.dx,ms=gestureMs(dx,w);
  segSettle(s,(s.i0||0)+step,ms);
  /* The dock lands with the page: the next tab on now, the highlight there as it arrives. */
  if(s.k==="tab"&&H.land)H.land(step,ms);
  /* The words change colour as the highlight arrives under them, not after it has. */
  if(s.g)s.g.querySelectorAll(".seg-b").forEach(function(b,i){b.classList.toggle("on",i===Math.round((s.i0||0)+step));});
  var nb=s.nb,p=s.p,out=dx<0?-w:w,was=H.at?H.at(s.k):null;s.nb=null;
  document.documentElement.classList.add("pgmoving");
  var fin=false,end=function(){if(fin)return;fin=true;
    /* The real tab is drawn now that nothing moves: exactly where the one that came in
       stands, so swapping one for the other cannot be seen. */
    /* Somewhere else already, by a tap while it moved: that is where they are. */
    if(!H.at||H.at(s.k)===was)H.go(step,s.k);
    /* A main tab lands as the whole page: Progress has a pane of its own views inside it,
       and lining that up with the top of the page that came in scrolled the page down by
       its height (owner, 10 Nov: "opens then shifts the whole page upwards"). */
    var np=s.k==="tab"?document.getElementById("app"):pane();
    if(s.k==="ex")settle(np);
    [p,np].forEach(function(e){if(e){e.style.transition="none";e.style.transform="";e.style.opacity="";
      if(e.getAnimations)e.getAnimations().forEach(function(x){x.cancel();});}});
    /* The real tab exactly where the one that came in stands: if the page had been
       scrolled down the old tab, it is moved up to it in the same frame, unseen. Easing
       the page back up to the tabs afterwards was the jump (owner, 4 Nov). */
    /* Lined up by the first thing on the tab, where the eye is: the pane's own top can sit
       a margin away from it, differently in the page and in the copy. */
    var ft=function(e){var c=e&&e.firstElementChild;return (c||e).getBoundingClientRect().top;};
    /* Only when the tab came in somewhere other than where its pane stands (the page had
       been scrolled past the tabs, or the new tab is too short to stay that far down).
       Otherwise the real tab is already where it belongs, and any difference from the copy
       is the copy's own measuring: scrolling the page to match it moved the title and the
       tabs up on an iPhone at every tab change (owner, 21 Dec). */
    if(np&&nb&&s.top!=null&&s.base&&Math.abs(s.top-s.base.top)>=1){var d=ft(np)-ft(nb.querySelector(".psec,.tpeek")||nb);if(Math.abs(d)>=1)window.scrollBy({top:d,behavior:"instant"});}
    /* The tab that came in stays over the real one until the real one's pictures on the
       screen are ready to draw (a fifth of a second at most): drawn fresh, a picture is
       blank until it is decoded, and that blank was the flash as a swipe landed (owner,
       4 Nov: Programs' templates). */
    var ims=np?seenImgs(np):[];
    /* The real tab waits unseen under it, not drawn through it: the tab that came in is
       frosted, and over the real one it blurred the real one's rows into its own, which
       read as the program rows flashing (owner, 5 Nov). */
    var drop=function(){if(np)np.style.visibility="";if(nb)nb.remove();
      if(!document.querySelector(".stillcopy"))document.documentElement.classList.remove("pgmoving");
      /* A tab tapped while this one was still arriving: on to it. */
      if(NEXT){var n=NEXT;NEXT=null;var bt=document.querySelector(LIVE+' [data-'+n[0]+'="'+n[1]+'"]');if(bt)bt.click();}};
    if(!nb||!ims.length){drop();return;}
    if(np)np.style.visibility="hidden";
    /* Half a second at most (a fifth was too short on a phone: the picture came in after
       the swap, a flash a moment late). */
    Promise.race([Promise.all(ims.map(function(im){return im.decode?im.decode().catch(function(){}):null;})),
      new Promise(function(r){setTimeout(r,500);})]).then(drop);};
  /* Both travel on together, edge to edge, from where the finger left them, transform
     only; nothing is drawn until they land. */
  var a=p.animate([{transform:"translateX("+dx+"px)"},{transform:"translateX("+out+"px)"}],{duration:ms,easing:SE,fill:"forwards"});
  if(nb)nb.animate([{transform:"translateX("+(dx+(dx<0?w:-w))+"px)"},{transform:"translateX(0px)"}],{duration:ms,easing:SE,fill:"forwards"});
  a.onfinish=end;a.oncancel=end;setTimeout(end,ms+250);}
/* A tap on a plan page's tab (or anything else there that names one, like the switch
   icon): the same slide as a swipe let go at the start, so the two cannot look different.
   Tapped, it used to be drawn first and then slid, with the old tab's copy only its own
   width away and the new one placed apart from the page (owner, 4 Nov: "the same old
   issue if I tap the word"). True when it took the change; false leaves it to the caller. */
function slideTab(k,to){
  var p=pane();if(!p||!H||!H.peek||isReduced()||st)return false;
  if(kindOf(p)!==k)return false;
  if(document.documentElement.classList.contains("pgmoving")){NEXT=[k,to];return true;}
  var g=tabsOf();if(!g)return false;
  var bs=[].slice.call(g.querySelectorAll(".seg-b")),
      from=bs.findIndex(function(b){return b.classList.contains("on");}),
      dest=bs.findIndex(function(b){return b.getAttribute("data-"+k)===String(to);});
  var step=dest-from;if(from<0||dest<0||!step||!H.can(step,k))return false;
  var w=document.documentElement.clientWidth||window.innerWidth;
  var s={p:p,k:k,mode:"h",w:w,dx:0,g:g,i0:parseFloat(g.style.getPropertyValue("--i"))||from,n:bs.length};
  /* The sign a finger would have had for this step. */
  var x=(step>0?-1:1)*(rtl()?-1:1);
  peekFollow(s,x,step);
  if(!s.nb)return false;
  s.dx=x;lockUntil=Date.now()+460;
  slidePlan(s,step);
  return true;}

/* Where an exercise change by step comes in from, on screen. */
function fromOf(step){return (rtl()?-1:1)*(step>0?1:-1);}

/* The one listener here that can stop a scroll — it has to, to keep a sideways drag
   from also scrolling the page — sits on the exercise pane alone. On the document it
   made every scroll in the app wait for script before it could start, on every tab.
   render() calls this after each paint; a pane already bound is left alone. */
function bindExSwipe(){
  /* A main tab's own page swipes as a whole; any other page does not. */
  var app=document.getElementById("app");
  if(app&&H&&H.root)app.toggleAttribute("data-tswipe",!!H.root());
  var p=pane();
  /* The whole page of a main tab listens without the power to stop a scroll (the page
     says pan-y in CSS, so a sideways drag is not the browser's): every scroll there would
     otherwise wait for script. */
  if(p&&!p._exswipe){p._exswipe=true;p.addEventListener("touchmove",onMove,{passive:kindOf(p)==="tab"});}
  prepPeeks();}

function initExSwipe(hooks){
  H=hooks;
  document.addEventListener("touchstart",onStart,{passive:true});
  document.addEventListener("touchend",onEnd,{passive:true});
  /* A drag begun on the ground under a short page is heard here: the page's own listener
     hears only what starts inside it. Passive, as the page's own is. */
  document.addEventListener("touchmove",function(ev){
    if(st&&st.k==="tab"&&!(ev.target&&ev.target.closest&&ev.target.closest("#app")))onMove(ev);},{passive:true});
  document.addEventListener("touchcancel",cancel,{passive:true});
  document.addEventListener("click",function(ev){
    if(swallowUntil&&Date.now()<swallowUntil){swallowUntil=0;ev.preventDefault();ev.stopPropagation();}},true);}

export {bindExSwipe, enter, fromOf, initExSwipe, leave, slideTab};
