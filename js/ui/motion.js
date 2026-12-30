/* Bunyan — motion
   Every duration and easing in the app, in one place.
   Imports fmtN and num from util so a counted number and a static one are formatted
   by the same rule; motion.js carried a private copy of num() until now.

   Before this there were roughly thirty distinct timing values scattered through the
   stylesheet, most of them chosen once and never compared with anything. The point of
   a token set is not tidiness: it is that "component" means the same length of time
   whether it is a card, a list row or a sheet, so the app reads as one thing rather
   than as a set of screens that each decided for themselves.

   The tokens are written to custom properties on :root, so CSS consumes them directly
   and JS only has to know the names. */
import {fmtN, num} from "../util.js";

/* Durations are Base Web's timing scale, easings are Material 3's. That split is
   deliberate: Uber's scale is the coarser and more disciplined one — seven steps you
   can actually tell apart — while Material's emphasized curves carry more character
   than Base Web's, which are close to linear at the ends.

   Values are taken from the two sources rather than tuned by eye:
     baseweb/src/themes/shared/animation.ts
     material-web/tokens/versions/v0_192/_md-sys-motion.scss */
var DUR={
  press: 100,    /* baseweb timing100  — button and chip press */
  micro: 150,    /* baseweb timing150  — toggles, indicators */
  pop:   200,    /* baseweb timing200  — a set logged, a meal completed */
  comp:  250,    /* baseweb timing250  — cards, rows, list in and out */
  sheet: 360,    /* a sheet's rise and its backdrop (3.89: 300 left too few frames for the way) */
  screen:300,    /* baseweb timing300  — tab and page changes */
  data:  400,    /* baseweb timing400  — rings, counters, bars */
  flow:  400,    /* baseweb timing400  — a card arriving on, or leaving, a screen in use:
                    the workout's rest, RPE and Next exercise, the chat's panel and rows.
                    Owner, 28 Oct: at 250 the RPE card "disappears", the eye cannot follow. */
  step:  460,    /* a piece of the assessment's next question arriving (stepIn) */
  scene: 800,    /* and what it is about coming alive: the figure rising, the ruler running */
  reveal:500     /* baseweb timing500  — chart draw-on, once per view */
};
var EASE={
  /* md-sys-motion easing-standard */
  standard:"cubic-bezier(0.2, 0, 0, 1)",
  /* Things arriving. Material's emphasized decelerate (.05,.7,.1,1) covers half the way in
     the first of a phone's 60 frames a second, which reads as frames missing (owner, 22 Dec);
     this one a sixth. */
  decel:   "cubic-bezier(0.2, 0.7, 0.2, 1)",
  /* md-sys-motion easing-emphasized-accelerate — things leaving */
  accel:   "cubic-bezier(0.3, 0, 0.8, 0.15)",
  /* The one exception to both systems. Neither Material nor Base Web overshoots, and
     for good reason, but a logged set is the single moment in this app that earns a
     touch of life. Used on two things and nothing else. */
  spring:  "cubic-bezier(.2,.9,.3,1.06)",
  /* The dock's glide, and everything that slides the way it does — a shared
     indicator moving between cells. Quick off the mark, long settle, no overshoot. */
  ios:     "cubic-bezier(0.22, 1, 0.36, 1)"
};
/* Opacity is treated separately under reduced motion: a hard cut between two screens
   is disorienting in its own way, so fades are shortened rather than removed. */
var FADE=200, FADE_REDUCED=100;

var _reduced=false;
function prefersReduced(){
  try{ return window.matchMedia("(prefers-reduced-motion:reduce)").matches; }
  catch(e){ return false; }
}
/* Both routes, as the brief requires: the OS setting and the in-app toggle. Either
   one alone is enough to turn movement off. */
function motionOff(appToggleOff){ return prefersReduced()||!!appToggleOff; }
function isReduced(){ return _reduced; }

/* Called at boot and again whenever the in-app toggle changes. Under reduced motion
   the movement tokens collapse to 1ms — not 0, because a zero-length transition never
   fires transitionend and the sheet dismiss listens for it. */
var _applied=null;
function applyMotion(appToggleOff){
  _reduced=motionOff(appToggleOff);
  /* The same as it is: nothing written (3.82), or every paint restyles the whole page. */
  if(_applied===_reduced)return;
  _applied=_reduced;
  var r=document.documentElement.style,k;
  for(k in DUR){
    if(!Object.prototype.hasOwnProperty.call(DUR,k))continue;
    r.setProperty("--m-"+k,(_reduced?1:DUR[k])+"ms");
  }
  r.setProperty("--m-fade",(_reduced?FADE_REDUCED:FADE)+"ms");
  for(k in EASE){
    if(!Object.prototype.hasOwnProperty.call(EASE,k))continue;
    r.setProperty("--e-"+k,EASE[k]);
  }
  document.documentElement.classList.toggle("reduced",_reduced);
}
/* For JS-driven motion, which needs the number rather than the property. */
function ms(name){ return _reduced?1:(DUR[name]||0); }

/* Counting a number up to its new value. Used only where the number itself is the
   thing that changed — a ring total, a day's calories, a finished workout's figures.
   Under reduced motion it sets the final value and returns, as the map specifies. */
function countTo(el,to,opts){
  if(!el)return;
  opts=opts||{};
  /* Grouped by default, and by the same function the views use. Having a private
     format here is what let the Food tab render "2,450 / 1950" — the counted half and
     the static half formatted by different rules. */
  var fmt=opts.format||fmtN;
  var from=num(el.getAttribute("data-count"),opts.from!=null?opts.from:0);
  to=num(to,0);
  el.setAttribute("data-count",to);
  if(_reduced||from===to){ el.textContent=fmt(to); return; }
  var dur=opts.ms||DUR.data, t0=0;
  /* One handle per element, so rapid changes replace rather than queue. */
  if(el._countRaf)cancelAnimationFrame(el._countRaf);
  function step(t){
    if(!t0)t0=t;
    var p=Math.min(1,(t-t0)/dur);
    /* Same deceleration as the CSS token, so JS and CSS motion agree. */
    var e=1-Math.pow(1-p,3);
    el.textContent=fmt(from+(to-from)*e);
    if(p<1)el._countRaf=requestAnimationFrame(step);
    else{el._countRaf=0;el.textContent=fmt(to);}
  }
  el._countRaf=requestAnimationFrame(step);
}

/* Play an element out, then do the thing that removes it.

   Anything leaving has to outlive the state change that removed it, or there is
   nothing left to animate. Deleting a set, dropping a food item, and a workout card that
   has done its job (the RPE question once answered, slow: the card is larger than a row).

   Under reduced motion, and if the element has gone, it calls straight through: the
   removal must happen whether or not the animation can. */
function leave(el,done,slow){
  if(!el||_reduced||!el.parentNode){ done(); return; }
  /* Freeze the measured height so the exit can collapse it and the rows below slide up
     instead of snapping. An auto height cannot be animated at all, and the usual
     max-height workaround either clips a tall row or spends the first part of the
     duration travelling through empty space on a short one. This costs one layout read
     on an element that is about to be destroyed. */
  el.style.height=el.getBoundingClientRect().height+"px";
  el.classList.add("rowout");
  if(slow)el.classList.add("slow");
  var fired=false;
  var go=function(){ if(fired)return; fired=true;
    el.removeEventListener("animationend",go);
    /* Drop the frozen height before the re-render. The patcher preserves style as a
       runtime attribute and matches nodes by key, so a reused row would otherwise
       inherit the pixel height of the row that just left. */
    el.style.height="";
    done(); };
  el.addEventListener("animationend",go);
  /* animationend does not arrive if the element is hidden or the animation is
     cancelled, and a row that never disappears is worse than one that vanishes. */
  /* Generous: the workout runs its own, slower durations (index.html, .sess), and a
     fallback that fires first cuts the last frames off. */
  setTimeout(go,(slow?DUR.flow:DUR.comp)+260);
}

/* Runs an entry animation exactly once per element, keyed by a name. The patcher keeps
   nodes alive across re-renders, so without this a "once per view" reveal would only
   ever fire on the very first paint — or, if keyed wrongly, on every one. */
function once(el,key,fn){
  if(!el)return;
  if(el.getAttribute("data-anim")===key)return;
  el.setAttribute("data-anim",key);
  if(_reduced)return;
  fn(el);
}


/* ---- the workout's cards moving as one surface (owner, 3 Nov: "the box with the reps
   and weight lags while it jumps upwards … everything streamlined, a little slow, never
   glitching").

   A re-render changes the layout in one frame: a card that appears or leaves pushes the
   ones below by its height, at once. snapCards() notes where each card is on screen
   before the change; glideCards() then starts every card that moved from where it was
   and lets it travel to where it now is (FLIP). A card that has gone (the rest put
   away) is put back as a ghost over its old place, out of the layout, and fades there,
   so nothing waits on it and nothing snaps when it finally goes.

   Cards are the workout's top-level keyed blocks: [data-k] inside .sess that are not
   inside another keyed block. Inputs are never moved. Positions are read with the
   transform in place, so a card caught mid-glide carries on from where it is seen. */
var GHOST=320;
/* ---- anything that opens, closes or makes room (3.89) ----------------------------------
   Owner, 22 Dec: "a little bit cutting, like there are frames missing … all the animation
   should be very accurate in frames". Three things made it look cut, wherever a card opens:
   what was inside went in the first frame, leaving an empty box to close; the curve did most
   of its way in three or four frames; and some folds did not move at all. So one motion for
   all of them: the same soft curve (no frame moves more than a twelfth of the way), a time
   that grows with the distance, and what leaves stays, fading, until its box has closed
   over it. Heights and places are moved together by layout, in one engine, so no two layers
   can fall out of step. */
var FOLD_EASE="cubic-bezier(0.33, 0.1, 0.25, 1)",GLIDE_EASE=FOLD_EASE;
function foldMs(d){return _reduced?1:Math.round(Math.min(620,300+Math.abs(d)*0.42));}
/* What has left a box, put back over its old place until the box has closed over it. */
function ghostIn(box,node,at,t){
  if(!node.animate)return;
  if(getComputedStyle(box).position==="static")box.style.position="relative";
  [node].concat([].slice.call(node.querySelectorAll("[id],[data-k]"))).forEach(function(x){x.removeAttribute("id");x.removeAttribute("data-k");x.removeAttribute("data-anim");});
  node.classList.add("ghost","foldghost");node.setAttribute("aria-hidden","true");node.inert=true;
  var c=getComputedStyle(box),bl=parseFloat(c.borderLeftWidth)||0,bt=parseFloat(c.borderTopWidth)||0;
  node.style.cssText="position:absolute;margin:0;box-sizing:border-box;pointer-events:none;top:"+(at.top-bt)+"px;left:"+(at.left-bl)+"px;width:"+at.w+"px;height:"+at.h+"px";
  box.appendChild(node);
  var a=node.animate([{opacity:1},{opacity:0,offset:.75},{opacity:0}],{duration:t,easing:"linear",fill:"forwards"});a.id="ghost";
  var gone=function(){if(node.parentNode)node.parentNode.removeChild(node);};a.onfinish=gone;a.oncancel=gone;setTimeout(gone,t+120);}
/* Where a child stands in its box, for ghostIn. */
function placeIn(box,c){var b=box.getBoundingClientRect(),r=c.getBoundingClientRect();return {top:r.top-b.top,left:r.left-b.left,w:r.width,h:r.height};}
/* What has just come in shows as one piece, not each part of it fading on its own. */
function showIn(c,t){
  if(!c.animate)return;
  (c.getAnimations?c.getAnimations({subtree:true}):[]).forEach(function(a){if(a.animationName==="cardIn"||a.animationName==="wkIn")try{a.finish();}catch(e){}});
  c.animate([{opacity:0},{opacity:1}],{duration:Math.round(t*.6),easing:"linear"});}
/* A box's height as it is while it moves: with a height set, the margin of its last part is inside it, not after it
   (a hair of padding measures it so). */
function tallOf(box){
  if(parseFloat(getComputedStyle(box).paddingBottom)>0)return box.getBoundingClientRect().height;
  var pb=box.style.paddingBottom;box.style.paddingBottom=".02px";var h=box.getBoundingClientRect().height;box.style.paddingBottom=pb;return h;}
/* A box from the height it had to the one it has now, pushing what is below it. */
function growBox(box,h0,t){
  var h1=tallOf(box);if(!box.animate||Math.abs(h1-h0)<1)return null;
  var of=box.style.overflow;box.style.overflow="clip";
  var a=box.animate([{height:h0+"px"},{height:h1+"px"}],{duration:t,easing:FOLD_EASE});a.id="fold";
  var off=function(){if(box._fold===a){box.style.overflow=of==="clip"?"":of;box._fold=null;}};
  box._fold=a;a.onfinish=off;a.oncancel=off;return a;}
/* ---- a fold closing near the end of what scrolls (5.18) ----
   Owner, 29 Dec, on his iPhone: "if it's open and I am scrolled down and tap on it to collapse, it animates very bad".
   The page got shorter than where it was scrolled to, and the browser pulled it back in its own time, a frame or more
   behind the fold. Now it is put where it will end from the first frame, and everything in it travels there from where
   it was seen, in the same layout and on the same curve as the fold: by a margin, so nothing can fall out of step. */
function scrollerOf(el){
  for(var p=el.parentElement;p&&p!==document.body&&p!==document.documentElement;p=p.parentElement){
    if(/auto|scroll/.test(getComputedStyle(p).overflowY)&&p.scrollHeight>p.clientHeight+1)return p;}
  return null;}
function scrollAt(sc){return sc?sc.scrollTop:window.scrollY;}
function scrollGo(sc,y){if(Math.abs(scrollAt(sc)-y)<.5)return;if(sc)sc.scrollTop=y;else window.scrollTo(0,y);}
/* The furthest it can be scrolled, as it is laid out now. */
function scrollEnd(sc){var e=sc||document.scrollingElement||document.documentElement;return Math.max(0,e.scrollHeight-(sc?sc.clientHeight:window.innerHeight));}
/* From y0, with an end now at y1: returns what stops it (true: it arrived). */
function travel(sc,y0,y1,t){
  var d=y0-y1;if(d<1){scrollGo(sc,y0);return null;}
  var el=sc?[].slice.call(sc.children).filter(function(c){return /static|relative/.test(getComputedStyle(c).position)&&c.getClientRects().length;})[0]:document.getElementById("app");
  if(!el||!el.animate){scrollGo(sc,y1);return null;}
  if(el._trip)el._trip(false);
  var base=parseFloat(getComputedStyle(el).marginTop)||0,a=el.animate([{marginTop:(base-d)+"px"},{marginTop:base+"px"}],{duration:t,easing:FOLD_EASE,fill:"forwards"});a.id="trip";
  /* What the margin takes off the length is given back at the end while it moves, or the scroll had not that far to go
     and was pulled up by as much again in one frame (5.24: half of every fold that closed at the very end). */
  var room=document.createElement("div");room.className="ghost triproom";room.setAttribute("aria-hidden","true");room.style.cssText="flex:none;pointer-events:none;height:0";(sc||document.body).appendChild(room);
  room.animate([{height:d+"px"},{height:"0px"}],{duration:t,easing:FOLD_EASE,fill:"forwards"});
  scrollGo(sc,y1);
  var stop=function(end){if(el._trip!==stop)return;el._trip=null;room.remove();var left=end?0:base-(parseFloat(getComputedStyle(el).marginTop)||0),y=scrollAt(sc);a.onfinish=null;a.cancel();if(left>=1)scrollGo(sc,y+left);};
  el._trip=stop;return stop;}
/* A row that opens in place: change() opens or closes it. body(): what it opens to. */
var FOLDING=false;
function folding(){return FOLDING;}
function foldBox(box,body,change0){
  var change=function(){FOLDING=true;try{change0();}finally{FOLDING=false;}};
  if(_reduced||!box.animate){change();return;}
  var h0=tallOf(box),b0=body(),vis=b0&&b0.getClientRects().length>0,at=vis?placeIn(box,b0):null,copy=vis?b0.cloneNode(true):null;
  if(box._fold)box._fold.cancel();
  if(box._stop){box._stop(false);box._stop=null;}
  [].slice.call(box.querySelectorAll(":scope>.foldghost")).forEach(function(g){g.remove();});
  var sc=scrollerOf(box),y0=scrollAt(sc);
  change();
  var h1=tallOf(box),t=foldMs(h1-h0),b1=body(),now=b1&&b1.getClientRects().length>0;
  if(h1<h0-1&&!sc)clearHold();
  var trip=h1<h0-1?travel(sc,y0,Math.min(y0,scrollEnd(sc)),t):null;
  holdBusy(t);var ga=growBox(box,h0,t);
  if(trip&&ga){box._stop=trip;var of=ga.onfinish,oc=ga.oncancel;ga.onfinish=function(){of();trip(true);};ga.oncancel=function(){oc();trip(false);};}else if(trip)trip(true);
  if(vis&&!now)ghostIn(box,copy,at,t);else if(now&&!vis)showIn(b1,t);}
/* <details>, wherever they are: they opened and closed in one frame. A closed one shows
   nothing but its summary, so it closes at the end (data-shut turns its arrow at once). */
function foldDetails(d){
  if(_reduced||!d.animate)return false;
  var sum=d.querySelector(":scope>summary");if(!sum)return false;
  var h0=tallOf(d),shut=d.open&&!d.hasAttribute("data-shut");
  /* Tapped on its way: the page stands where it is seen before anything else is measured (oncancel comes later). */
  if(d._fold){if(d._stop)d._stop(false);else d._fold.cancel();}
  if(!shut){d.removeAttribute("data-shut");d.open=true;
    var h1=tallOf(d),t=foldMs(h1-h0);growBox(d,h0,t);
    if(h0<h1*.9)[].slice.call(d.children).forEach(function(c){if(c!==sum)showIn(c,t);});return true;}
  var sc=scrollerOf(d),y0=scrollAt(sc);if(!sc)clearHold();
  d.open=false;var hc=tallOf(d),y1=Math.min(y0,scrollEnd(sc));d.open=true;d.setAttribute("data-shut","");
  var t2=foldMs(hc-h0);d.style.overflow="clip";
  var a=d.animate([{height:h0+"px"},{height:hc+"px"}],{duration:t2,easing:FOLD_EASE,fill:"forwards"});a.id="fold";d._fold=a;
  var trip=travel(sc,y0,y1,t2);
  [].slice.call(d.children).forEach(function(c){if(c!==sum&&c.animate)c.animate([{opacity:1},{opacity:0}],{duration:Math.round(t2*.8),easing:"linear",fill:"forwards"}).id="shut";});
  var done=d._stop=function(end){if(d._fold!==a)return;d._fold=d._stop=null;d.style.overflow="";d.removeAttribute("data-shut");
    if(end)d.open=false;a.onfinish=a.oncancel=null;a.cancel();if(trip)trip(end);
    (d.getAnimations?d.getAnimations({subtree:true}):[]).forEach(function(x){if(x.id==="shut")x.cancel();});};
  a.onfinish=function(){done(true);};a.oncancel=function(){done(false);};
  return true;}
document.addEventListener("click",function(ev){
  var s=ev.target&&ev.target.closest&&ev.target.closest("summary"),d=s&&s.parentNode;
  if(!d||d.nodeName!=="DETAILS"||ev.defaultPrevented||(ev.target.closest("button,a,input")&&s.contains(ev.target.closest("button,a,input"))))return;
  if(foldDetails(d))ev.preventDefault();});
function cardsOf(root){
  var out=[];if(!root)return out;
  root.querySelectorAll(".sess [data-k]:not(input)").forEach(function(el){
    var up=el.parentElement&&el.parentElement.closest("[data-k]");
    if(up&&root.contains(up))return;
    if(el.classList.contains("ghost"))return;
    out.push(el);});
  return out;}
function snapCards(root){
  if(_reduced)return null;
  var m={},ls=root.querySelector(".sess .wkl");
  if(ls&&ls.querySelector(".wkl-x"))m[ROWS]=snapRows(ls);
  else cardsOf(root).forEach(function(el){var k=el.getAttribute("data-k");m[k]={el:el,r:el.getBoundingClientRect(),kids:[].slice.call(el.children).map(function(c){return {el:c,at:placeIn(el,c)};})};
    if(FOLDK[k]){m[k].up=el.parentElement;m[k].next=el.nextElementSibling;}});
  /* A card that may leave as a ghost is noted wherever it sits (the RPE question is
     inside the set card). */
  Object.keys(GHOSTK).forEach(function(k){if(m[k])return;var el=root.querySelector('.sess [data-k="'+k+'"]');
    if(el)m[k]={el:el,r:el.getBoundingClientRect(),inner:true};});
  return m;}
/* The keys whose cards may play out as ghosts when they go: those that stand alone. The
   log button turns into the next one in place and needs no ghost of the last. */
var GHOSTK={rest:1,rpeask:1};
/* Cards that fold away in the page's flow instead: put back where they were, they fade
   and close up, and the cards below follow their edge rather than gliding beneath them.
   The readiness question (owner, 4 Nov: Skip "bounces"; a ghost over the rising set
   list read as two things on top of each other). */
var FOLDK={ready:1};
function glideCards(root,before){
  if(!before||_reduced)return;
  var ls=root.querySelector(".sess .wkl"),rows=before[ROWS];delete before[ROWS];
  if(rows&&ls)glideRows(ls,rows);
  Object.keys(FOLDK).forEach(function(k){
    var b=before[k];if(!b||b.el.isConnected||!b.up||!b.up.isConnected||root.querySelector('.sess [data-k="'+k+'"]'))return;
    foldAway(b.el,b.up,b.next&&b.next.parentElement===b.up?b.next:null,b.r.height);});
  var now=rows||ls?[]:cardsOf(root);
  /* Stop any glide still running so the new layout is measured without it. */
  now.forEach(function(el){(el.getAnimations?el.getAnimations():[]).forEach(function(a){if(a.id==="glide")a.cancel();});});
  /* All measured first, then all moved for the same time: a height being moved pushes what
     is below it, which must not be read as its new place. */
  var mv=[],far=0,tall=false;
  now.forEach(function(el){
    var b=before[el.getAttribute("data-k")];if(!b||!el.animate)return;
    var r=el.getBoundingClientRect(),dy=b.r.top-r.top,dh=b.el===el?b.r.height-r.height:0;
    if(Math.abs(dy)<1)dy=0;if(Math.abs(dh)<1)dh=0;if(!dy&&!dh)return;
    far=Math.max(far,Math.abs(dy),Math.abs(dh));tall=tall||!!dh;mv.push({el:el,b:b,r:r,dy:dy,dh:dh});});
  var T=foldMs(far);if(mv.length)holdBusy(T);
  mv.forEach(function(x){var el=x.el;
    /* With a card changing height, places are moved by layout too, in step with it; when
       cards only move, by transform, which costs nothing. */
    if(x.dy){var flow=tall&&getComputedStyle(el).position==="static";if(flow)el.style.position="relative";
      var a=flow?el.animate([{top:x.dy+"px"},{top:"0px"}],{duration:T,easing:GLIDE_EASE})
        :el.animate([{transform:"translateY("+x.dy+"px)"},{transform:"translateY(0)"}],{duration:T,easing:GLIDE_EASE});a.id="glide";
      if(flow){var back=function(){el.style.position="";};a.onfinish=back;a.oncancel=back;}}
    /* A card that grew or shrank changes its height over the same time, clipped to it, and
       the room it takes stays what it will be: what is below has its own way to go. What
       left it fades inside it as it closes; what came shows as it opens. */
    if(x.dh){
      el.style.overflow="clip";
      var mb=parseFloat(getComputedStyle(el).marginBottom)||0;
      var h=el.animate([{height:x.b.r.height+"px",marginBottom:(mb-x.dh)+"px"},{height:x.r.height+"px",marginBottom:mb+"px"}],{duration:T,easing:GLIDE_EASE});h.id="glide";
      var done=function(){el.style.overflow="";};h.onfinish=done;h.oncancel=done;
      var was=x.b.kids.map(function(c){return c.el;});
      if(x.dh>0)x.b.kids.forEach(function(c){if(!c.el.isConnected&&c.at.h>=24&&!c.el.classList.contains("ghost"))ghostIn(el,c.el,c.at,T);});
      else [].slice.call(el.children).forEach(function(c){if(was.indexOf(c)<0&&!c.classList.contains("ghost"))showIn(c,T);});}});
  Object.keys(before).forEach(function(k){
    if(!GHOSTK[k]||root.querySelector('.sess [data-k="'+k+'"]'))return;
    var g=before[k].el,host=root.querySelector(".sess");
    if(!host||g.isConnected||!g.animate)return;
    var hr=host.getBoundingClientRect(),r=before[k].r;
    g.removeAttribute("data-k");g.removeAttribute("id");g.querySelectorAll("[id]").forEach(function(x){x.removeAttribute("id");});
    g.classList.add("ghost");g.classList.remove("rowout");g.setAttribute("aria-hidden","true");g.inert=true;
    g.style.cssText="position:absolute;margin:0;z-index:0;pointer-events:none;top:"+(r.top-hr.top)+"px;left:"+(r.left-hr.left)+"px;width:"+r.width+"px;height:"+r.height+"px";
    host.appendChild(g);
    var a=g.animate([{opacity:1,transform:"none"},{opacity:0,transform:"translateY(-8px) scale(.97)"}],{duration:GHOST,easing:"cubic-bezier(0.3, 0, 0.8, 0.15)",fill:"forwards"});
    var gone=function(){if(g.parentNode)g.parentNode.removeChild(g);};
    a.onfinish=gone;a.oncancel=gone;setTimeout(gone,GHOST+120);});}

/* ---- the workout's list, opening and closing (owner, 26 Dec: "smooth motion, not jumping
   around and bouncing") ------------------------------------------------------------------
   One movement and nothing else. Only heights move: the row that closes and the one that
   opens change height together over one time and one curve, and the page's own layout carries
   the rows between and below. The page moves only when the open exercise would not fit where
   it lands, no further than it must. It is not scrolled there step by step (until 5.14: the page
   was still too short to be scrolled that far while the last exercise opened, so it stood and
   then ran after it, and a scroll goes in whole pixels while heights do not; owner, 29 Dec: "the
   last exercise at the bottom"). It is put where it will end at once, and the list's own top
   margin takes up the difference and lets it go in the same layout as the heights: one movement,
   and a finger on the screen can scroll it meanwhile. */
var ROWS=" rows";
/* How far the list stands from its place while it is still moving. */
function rowsOff(ls){return ls._off?(parseFloat(getComputedStyle(ls).marginTop)||0)-ls._off.base:0;}
function rowsRest(ls){var o=ls._off;if(!o)return;ls._off=null;o.a.onfinish=o.a.oncancel=null;o.a.cancel();document.documentElement.style.minHeight="";}
function rowName(x){return String(x.getAttribute("data-k")).replace(/^lvx:\d+:/,"");}
function snapRows(ls){
  return {y:window.scrollY-rowsOff(ls),l:[].slice.call(ls.querySelectorAll(":scope>.wkl-x")).map(function(x){
    var b=x.querySelector(":scope>.wkl-b");
    return {n:rowName(x),el:x,h:x.getBoundingClientRect().height,open:x.classList.contains("open"),body:b,at:b?placeIn(x,b):null};})};}
function glideRows(ls,was){
  /* Drawn again on its way: it is already at the place it is going to. */
  var going=!!ls._off;
  clearHold();rowsRest(ls);
  var rows=[].slice.call(ls.querySelectorAll(":scope>.wkl-x")),by={};was.l.forEach(function(b){by[b.n]=b;});
  rows.forEach(function(x){(x.getAnimations?x.getAnimations():[]).forEach(function(a){if(a.id==="glide")a.cancel();});
    [].slice.call(x.querySelectorAll(":scope>.foldghost")).forEach(function(g){g.remove();});});
  /* The end of it, measured with nothing moving. */
  var y=window.scrollY,vh=window.innerHeight,end=Math.max(0,document.documentElement.scrollHeight-vh),far=0,aim=null;
  var mv=rows.map(function(x){var b=by[rowName(x)],r=x.getBoundingClientRect(),m={x:x,b:b,h0:b?b.h:0,h1:r.height,top:r.top+y};
    far=Math.max(far,Math.abs(m.h1-m.h0));if(x.classList.contains("open")&&!(b&&b.open))aim=m;return m;}).filter(function(m){return Math.abs(m.h1-m.h0)>=1;});
  var y1=going&&!aim?y:was.y;
  if(aim){var hd=document.querySelector("#app .ss-top"),dk=ls.querySelector(".wkdock"),top=(hd?hd.getBoundingClientRect().height:0)+8,foot=vh-(dk?dk.offsetHeight+16:16);
    if(aim.top+aim.h1-y1>foot)y1=aim.top+aim.h1-foot;
    if(aim.top-y1<top)y1=aim.top-top;}
  y1=Math.round(Math.max(0,Math.min(end,y1)));
  /* An exercise taken off closes up where it was. */
  was.l.forEach(function(b,i){if(rows.some(function(x){return rowName(x)===b.n;}))return;
    var nx=null;was.l.slice(i+1).some(function(c){nx=rows.filter(function(x){return rowName(x)===c.n;})[0]||null;return !!nx;});
    if(b.el.isConnected)b.el.remove();foldAway(b.el,ls,nx||ls.querySelector(".wkl-end"),b.h);far=Math.max(far,b.h);});
  if(!mv.length&&y1===was.y){if(window.scrollY!==y1)window.scrollTo(0,y1);return;}
  /* Quicker than a page's own cards (owner, 30 Dec: "faster … smoothly and accurately with no bouncing"): a set waits for it. */
  var T=_reduced?1:Math.round(Math.min(380,240+Math.max(far,Math.abs(y1-was.y))*.25));holdBusy(T);
  mv.forEach(function(m){var x=m.x,b=m.b,body=x.querySelector(":scope>.wkl-b");
    x.style.overflow="clip";
    var a=x.animate([{height:m.h0+"px"},{height:m.h1+"px"}],{duration:T,easing:FOLD_EASE});a.id="glide";
    var off=function(){x.style.overflow="";};a.onfinish=off;a.oncancel=off;
    if(b&&b.body&&!body)ghostIn(x,b.body,b.at,T);else if(body&&!(b&&b.body))showIn(body,T);});
  var d=y1-was.y;
  if(Math.abs(d)>=.5){
    var base=parseFloat(getComputedStyle(ls).marginTop)||0,
        m=ls.animate([{marginTop:(base+d)+"px"},{marginTop:base+"px"}],{duration:T,easing:FOLD_EASE});m.id="glide";
    ls._off={a:m,base:base};m.onfinish=m.oncancel=function(){rowsRest(ls);};
    /* Room to stand there from the first frame, on a list shorter than the screen. */
    document.documentElement.style.minHeight=(y1+vh)+"px";}
  if(window.scrollY!==y1)window.scrollTo(0,y1);}

function foldAway(g,up,next,h){
  g.removeAttribute("data-k");g.removeAttribute("id");g.querySelectorAll("[id]").forEach(function(x){x.removeAttribute("id");});
  g.classList.add("ghost");g.setAttribute("aria-hidden","true");g.inert=true;
  up.insertBefore(g,next);
  if(!g.animate){g.remove();return;}
  var ucs=getComputedStyle(up),gap=parseFloat(ucs.rowGap)||0;
  g.style.overflow="clip";g.style.pointerEvents="none";
  /* The gap the ghost's row adds closes with it. A grid row never shrinks below zero, so
     there the card below takes the negative margin (it pulls its row up); in a flex
     column the ghost's own margin does (owner, 6 Nov: the set card under the question
     glided, then snapped the last 12 px). */
  var grid=/grid/.test(ucs.display)&&next,nx=null;
  var a=g.animate([{height:h+"px",opacity:1,marginBottom:"0px"},{opacity:0,offset:.45},{height:"0px",opacity:0,marginBottom:(grid?0:-gap)+"px"}],
    {duration:foldMs(h),easing:GLIDE_EASE,fill:"forwards"});
  if(grid&&next.animate)nx=next.animate([{marginTop:"0px"},{marginTop:(-gap)+"px"}],{duration:foldMs(h),easing:GLIDE_EASE,fill:"forwards"});
  var gone=function(){if(g.parentNode)g.parentNode.removeChild(g);if(nx){nx.cancel();nx=null;}};
  a.onfinish=gone;a.oncancel=gone;setTimeout(gone,foldMs(h)+160);}

/* ---- the page keeps its place when a card leaves near its end ----------------------
   A card that goes shortens the page. Scrolled to the bottom, the browser then pulls the
   whole page down by that much in one frame, and everything above the card moves though
   nothing there changed (owner, 4 Nov: Skip on "How do you feel today?" scrolled down
   "bounces up in an odd way"). So the page keeps the room it had below the view, as an
   empty block after it, and gives it back only as the person scrolls up, where it is
   never seen to go. A new screen drops it (clearHold). */
var _hold=null,_holdOn=false,_busy=0,_busyT=0;
/* While blocks are closing (steady.js) the page is still taller than it will be: the room
   is not given back until they are done, or the page would be pulled down as they close. */
function holdBusy(n){_busy=Date.now()+n;clearTimeout(_busyT);_busyT=setTimeout(function(){if(_hold)holdFit();},n+30);}
function holdFit(){
  if(Date.now()<_busy)return;
  var sp=_hold;if(!sp||!sp.isConnected){clearHold();return;}
  var se=document.scrollingElement||document.documentElement;
  var content=se.scrollHeight-sp.offsetHeight,need=Math.max(0,Math.ceil(window.scrollY+window.innerHeight-content));
  if(need<1){clearHold();return;}
  sp.style.height=need+"px";}
/* more: keep at least the room there is (it is measured again while blocks are moving). */
function holdScroll(after,y0,more){
  if(!after||y0==null)return;
  var se=document.scrollingElement||document.documentElement;
  var cur=_hold&&_hold.isConnected?_hold.offsetHeight:0;
  var content=se.scrollHeight-cur,need=Math.max(more?cur:0,Math.ceil(y0+window.innerHeight-content));
  if(need<1){clearHold();if(Math.abs(window.scrollY-y0)>=1&&y0<=se.scrollHeight-window.innerHeight)window.scrollTo(0,y0);return;}
  if(!_hold||!_hold.isConnected){_hold=document.createElement("div");_hold.className="phold";_hold.setAttribute("aria-hidden","true");}
  if(_hold.previousElementSibling!==after)after.after(_hold);
  _hold.style.height=need+"px";
  if(Math.abs(window.scrollY-y0)>=1)window.scrollTo(0,y0);
  if(!_holdOn){_holdOn=true;window.addEventListener("scroll",holdFit,{passive:true});}}
function clearHold(){
  if(_holdOn){_holdOn=false;window.removeEventListener("scroll",holdFit);}
  if(_hold&&_hold.parentNode)_hold.parentNode.removeChild(_hold);_hold=null;}

/* ---- a still copy, for things that leave as their replacement arrives ----------------
   A page, or a plan page's tab, about to be replaced is copied where it stands (fixed, out
   of reach, ids and pressed looks removed) so the old and the new can travel together,
   edge to edge. Transform only, never opacity: a fading parent switches off its frosted
   cards' blur for the length of the fade, which read as a flash (owner, 3 Nov). */
function stillCopy(el,z){
  var r=el.getBoundingClientRect(),g=el.cloneNode(true);
  /* A copied picture is decoded again: with the copy, not after it, or it shows empty first (4.63). */
  g.querySelectorAll("img").forEach(function(i){i.decoding="sync";i.loading="eager";});
  g.querySelectorAll("[id]").forEach(function(e){e.removeAttribute("id");});
  g.classList.remove("tapd","pagein");g.querySelectorAll(".tapd").forEach(function(e){e.classList.remove("tapd");});
  g.classList.add("stillcopy");g.setAttribute("aria-hidden","true");g.inert=true;
  var cs=getComputedStyle(el);
  g.style.cssText="position:fixed;left:"+r.left+"px;top:"+r.top+"px;width:"+r.width+"px;margin:0;box-sizing:border-box;"
    +"padding:"+cs.padding+";pointer-events:none;transform:none;transition:none;opacity:1;z-index:"+(z||0);
  /* A part of the page is wrapped as the page, so the page's own styles (its frosted
     cards are styled under #app) still draw it exactly as it was. */
  if(el.id!=="app"&&el.closest("#app")){
    var w=document.createElement("div");w.id="app";w.className="stillcopy";w.setAttribute("aria-hidden","true");w.inert=true;
    w.style.cssText=g.style.cssText+";padding:0;max-width:none";g.classList.remove("stillcopy");g.style.cssText="margin:0;transform:none;transition:none;opacity:1";
    w.appendChild(g);document.body.appendChild(w);return w;}
  document.body.appendChild(g);
  return g;}
/* The new and the copy of the old, moving together: the new from `from` (a translateX
   value) to rest, the copy from rest to `to`. done runs once, however it ends. */
function slidePair(live,copy,from,to,ms,ease,done){
  document.documentElement.classList.add("pgmoving");
  /* The new page is held where it starts by its own style until the animation has it,
     and the animation holds where it ends until it is let go here. WebKit draws a
     frame between asking for an animation and starting it: without the hold the new
     page showed in its place for that frame, then jumped out to slide in (owner,
     4 Nov: the page before "flashes" on back). */
  live.style.transform="translateX("+from+")";
  var a=live.animate([{transform:"translateX("+from+")"},{transform:"none"}],{duration:ms,easing:ease,fill:"forwards"});
  var fin=false,end=function(){if(fin)return;fin=true;
    live.style.transform="";try{a.cancel();}catch(e){}
    if(copy.parentNode)copy.remove();
    if(!document.querySelector(".stillcopy"))document.documentElement.classList.remove("pgmoving");if(done)done();};
  copy.animate([{transform:"none"},{transform:"translateX("+to+")"}],{duration:ms,easing:ease,fill:"forwards"});
  a.onfinish=end;a.oncancel=end;setTimeout(end,ms+250);
  return a;}
/* ---- from one question to the next, and back (3.85) -------------------------------------
   Owner, 22 Dec: "it needs to give the impression that this app is cool, and premium … the
   animations works good when we move forward thru the pages, or backwards". It was one block
   sliding 32 px in from an empty screen. Now the question answered drifts off the way it is
   going as the next one comes in behind it, piece after piece: the title, then each choice,
   the later ones from a little further away, and the pictures draw themselves. Back is the
   same, the other way round.
   change() redraws. sel: the block both questions are drawn in. The pieces are held at their
   start by a CSS animation (index.html, data-anim="asi"), never by one asked for after the
   page is up: WebKit shows a frame of the page in place first. */
var STEP_LAG=34,STEP_MOST=9,STEP_OUT=180,STEP_AFTER=110,_stepT=0,_stepG=null;
function stepClear(root){
  clearTimeout(_stepT);
  root.querySelectorAll('[data-anim="asi"]').forEach(function(e){e.removeAttribute("data-anim");e.style.removeProperty("--asi-d");e.style.removeProperty("--asi-x");});}
function stepPieces(el){
  var out=[];
  [].forEach.call(el.children,function(c){
    if(/\b(ascards|aschips|aslist|asfchips)\b/.test(c.className||"")&&c.children.length>1){
      if(c.classList.contains("aslist"))out.push(c);
      [].push.apply(out,c.children);}
    else if(c.classList.contains("asnl-c"))[].forEach.call(c.children,function(k){if(k.classList.contains("aschips"))[].push.apply(out,k.children);else out.push(k);});
    else if(c.classList.contains("wel"))[].push.apply(out,c.children);
    else out.push(c);});
  return out;}
function stepTo(dir,sel,change){
  var old=document.querySelector(sel);
  if(_reduced||!old||!old.animate){change();return;}
  if(_stepG){_stepG.remove();_stepG=null;}
  /* Tapped again while its pieces were still arriving: the copy keeps them as they are seen. */
  var live=[].map.call(old.querySelectorAll('[data-anim="asi"]'),function(e){var c=getComputedStyle(e);return [c.opacity,c.translate];});
  var r=old.getBoundingClientRect(),g=stillCopy(old,1),x=(document.documentElement.getAttribute("dir")==="rtl"?-dir:dir);
  [].forEach.call(g.querySelectorAll('[data-anim="asi"]'),function(e,i){if(live[i]){e.style.opacity=live[i][0];e.style.translate=live[i][1];}});
  /* As it was seen: a ruler at its figure, and level with the page (margins meet differently in a copy). */
  var rl=old.querySelectorAll(".asrul");[].forEach.call(g.querySelectorAll(".asrul"),function(e,i){
    /* Not a ruler any more: it is never read, nor set (ruler.js). */
    e.removeAttribute("data-rul");e.scrollLeft=rl[i].scrollLeft;});
  [].forEach.call(g.querySelectorAll(".ashw"),function(e){e.removeAttribute("data-def");});
  var o1=old.firstElementChild,g1=g.querySelector(".as");g1=g1&&g1.firstElementChild;
  if(o1&&g1)g.style.top=(r.top+o1.getBoundingClientRect().top-g1.getBoundingClientRect().top)+"px";
  _stepG=g;change();
  var el=document.querySelector(sel);
  /* The copy never covers the header or the buttons, which stay where they are. */
  var nav=document.querySelector("#app:not(.stillcopy) .as-nav"),top=el?el.getBoundingClientRect().top-r.top:0,
    foot=nav?r.bottom-nav.getBoundingClientRect().top:0;
  g.style.clipPath="inset("+Math.max(0,top)+"px -40px "+Math.max(0,foot)+"px -40px)";
  var a=g.animate([{transform:"none",opacity:1},{transform:"translateX("+(-x*36)+"px)",opacity:0}],{duration:STEP_OUT,easing:"cubic-bezier(0.3, 0, 0.6, 1)",fill:"forwards"});
  var gone=function(){g.remove();if(_stepG===g)_stepG=null;};a.onfinish=gone;a.oncancel=gone;setTimeout(gone,STEP_OUT+200);
  if(el)stepIn(el,x);}
/* x: 1 in from the right, -1 from the left. */
function stepIn(el,x){
  if(_reduced||!el)return;
  stepClear(el);
  var vh=window.innerHeight||800,ps=stepPieces(el).filter(function(p){return !p.hasAttribute("data-anim");});
  /* Only what is on the screen moves: the rest is there when scrolled to. */
  var tops=ps.map(function(p){return p.getBoundingClientRect().top;}),n=0;
  ps.forEach(function(p,i){
    if(tops[i]>vh)return;
    var k=Math.min(n++,STEP_MOST);
    p.style.setProperty("--asi-d",(STEP_AFTER+k*STEP_LAG)+"ms");p.style.setProperty("--asi-x",(x*(28+k*5))+"px");
    p.setAttribute("data-anim","asi");
    /* A choice's icon is drawn as its tile arrives. */
    p.querySelectorAll(".as-ico path").forEach(function(q){
      var len=0;try{len=q.getTotalLength();}catch(e){}
      if(len)q.animate([{strokeDasharray:len+" "+len,strokeDashoffset:len},{strokeDasharray:len+" "+len,strokeDashoffset:0}],{duration:DUR.scene,delay:STEP_AFTER+k*STEP_LAG+60,easing:EASE.standard,fill:"backwards"});});});
  _stepT=setTimeout(function(){stepClear(el);},STEP_AFTER+STEP_MOST*STEP_LAG+DUR.scene+100);}
/* The heart, tapped (3.93; owner, 24 Dec: "needs good animation and smooth"): it draws in,
   springs past its size and settles while a ring opens round it; taken off, it lets go. On the
   element itself, so a redraw in the middle does not cut it. Nothing under reduced motion. */
function heartPop(b,on){
  var v=b&&b.querySelector("svg");if(!v||!v.animate||isReduced())return;
  var k=function(a){return a.map(function(x){return {offset:x[0],transform:"scale("+x[1]+")"};});};
  v.getAnimations().forEach(function(a){if(a.id==="heart")a.cancel();});
  if(!on){v.animate(k([[0,1],[.45,.78],[1,1]]),{id:"heart",duration:DUR.pop,easing:EASE.ios||"ease-out"});return;}
  v.animate(k([[0,1],[.18,.66],[.48,1.32],[.72,.94],[1,1]]),{id:"heart",duration:DUR.data,easing:EASE.ios||"ease-out"});
  if(b.classList.contains("excard-f"))try{b.animate([{opacity:0,transform:"scale(.45)"},{opacity:.75,transform:"scale(.8)",offset:.3},{opacity:0,transform:"scale(1.55)"}],
    {id:"heart",pseudoElement:"::after",duration:DUR.data,easing:"ease-out"});}catch(e){}}

export {folding, growBox, scrollAt, scrollEnd, scrollerOf, showIn, tallOf, travel, heartPop, FOLD_EASE, foldBox, foldMs, ghostIn, stepIn, stepTo, applyMotion, clearHold, countTo, DUR, EASE, glideCards, holdBusy, holdScroll, isReduced, leave, motionOff, ms, once, slidePair, snapCards, stillCopy};
