/* Bunyan — render
   The single render entry point. */
import {applyLang} from "../i18n/exnames.js";
import {isolateNums} from "../i18n/bidi.js";
import {arabicReady, loadArabic, t} from "../i18n/dict.js";
import {setFigure} from "../data/bodymap.js";
import {vFood} from "./views/food.js";
import {vCoach} from "./views/coach.js";
import {FOODDB, loadFoods, namesMissed} from "../engine/nutrition.js";
import {vAssess} from "./views/assess.js";
import {headFresh} from "../engine/head.js";
import {adviceCount, notesNew} from "./views/pcheck.js";
import {vProfile, vWork, workTag} from "./views/profile.js";
import {doorOf} from "./views/progress.js";
import {vSheet} from "./sheets.js";
import {S, saveDB, storeWarning, curProfile} from "../state.js";
import {vTrain} from "./views/train.js";
import {ensureRunWatch, paintCardMap, vRun} from "./run.js";
import {tourCheck} from "./tour.js";
import {syncRest} from "./views/session.js";
import {warmShown} from "./views/warmup.js";
import {PERSIST} from "../util.js";
import {lockScroll, syncStuck, syncWorkoutState, V} from "./view.js";
import {plateLive} from "./plate.js";
import {patch, replace} from "./patch.js";
import {checkDock, syncDock} from "./dock.js";
import {syncWbar} from "./wbar.js";
import {afterPage, afterSheet, beforePage, beforeSheet} from "./steady.js";
import {applyMotion, clearHold, countTo, glideCards, isReduced, once, slidePair, snapCards, stillCopy} from "./motion.js";
import {navDepth} from "./nav.js";
import {applyLook} from "./theme.js";
import {bindExSwipe} from "./exswipe.js";
import {bindMore} from "./more.js";
import {syncFigs} from "./fig3d.js";
import {syncRulers} from "./ruler.js";
import {syncWall} from "./hwall.js";
import {syncBgArt} from "./bgart.js";
import {startArts} from "./art.js";
import {fadeFrom, fadeTo, PAGE, settle, zoomFrom, zoomTo} from "./transit.js";
import {syncCoach} from "./coachfab.js";
import {keepRead} from "./liveread.js";
import {simple} from "../engine/feat.js";
import {isTrainer, ledBy} from "../engine/role.js";
import {featOn, homeTab, tabOn} from "../engine/feat.js";
import {warmSoon} from "./chatload.js";

/* ============================================================ render */
/* Motion is applied after the DOM has settled, and only to what changed.

   Each entry animation is keyed by the surface it belongs to and marked with once(),
   because the patcher deliberately keeps nodes alive across renders: without a key a
   "once per view" reveal would either replay on every repaint or never fire at all.
   A node that is genuinely new has no marker, so it animates; one that survived a
   patch keeps its marker and stays still. */
function paintMotion(root,viewKey,settled){
  if(!root)return;
  var i,els;

  /* Marking is the whole mechanism: the CSS keys its entry animations off
     [data-anim], which the patcher is told to preserve. An earlier version added a
     class instead and the patcher stripped it every render, because `class` appears
     in the markup and `data-anim` does not. Marking is also cheaper. */
  /* The workout's cards too (.sess): each one that appears — the rest, the RPE
     question, Next exercise — arrives rather than popping in (owner, 28 Oct). */
  els=root.querySelectorAll(".empty,.setrow[data-k],.list .item[data-k],.bar,.sess [data-k]:not(input)");
  for(i=0;i<els.length;i++)once(els[i],viewKey,function(){});

  /* The one that needs more than a marker: a draw-on needs the path's own length,
     which only the browser can measure. The inline style survives because the view
     never sets one on this element. */
  els=root.querySelectorAll("svg path.line");
  for(i=0;i<els.length;i++)once(els[i],viewKey,function(p){
    var len=0;
    try{len=p.getTotalLength();}catch(e){}
    if(!len)return;
    p.style.strokeDasharray=len;
    p.style.strokeDashoffset=len;
  });

  /* Numbers that changed count to their new value. Opt-in from the view, because
     only some numbers are the thing the user just altered. */
  els=root.querySelectorAll("[data-count-to]");
  /* data-count-dp: its decimals (a weight to the tenth). */
  for(i=0;i<els.length;i++){var dp=+els[i].getAttribute("data-count-dp")||0;
    /* settled: the figure as the view wrote it, final, no count from 0 */
    if(settled)continue;
    countTo(els[i],els[i].getAttribute("data-count-to"),dp?{format:fmtDp(dp)}:undefined);}
}

function fmtDp(dp){return function(v){return Number(v).toFixed(dp);};}
var lastView="",lastSheet=null,lastEx=-2,lastSec=null;
/* A plan page's parts (Training: program, programs, exercises; Food: meal plan, targets,
   my foods): changing part slides the new one in from the side it is on, the way the
   week moves, rather than swapping in place (owner, 3 Nov: everything animated). The
   page itself arriving is a page change and has its own entrance. */
var SECS={t:["program","programs"],f:["plan","targets"]};
function secNow(){
  if(V.tab==="train"&&V.train==="plan"&&!S.active)return "t:"+(V.tplan||"program");
  return null;}
/* Before the page is redrawn: if a plan page's tab is about to change by a tap (a swipe
   moves its own), a still copy of the tab on show, and which way the new one comes. */
function sectionCopy(root,moved){
  var now=secNow(),was=lastSec;
  if(moved||V.pswiped||!now||!was||now===was||now[0]!==was[0]||isReduced())return null;
  var el=root.querySelector(".psec");if(!el||!el.animate)return null;
  var list=SECS[now[0]],dir=list.indexOf(now.slice(2))>list.indexOf(was.slice(2))?1:-1;
  if(document.documentElement.getAttribute("dir")==="rtl")dir=-dir;
  return {g:stillCopy(el),dir:dir};}
/* After it: the new tab and the copy of the old one travel together, the way a swipe does. */
function slideSection(root,moved,sc){
  var swiped=V.pswiped;lastSec=secNow();V.pswiped=false;
  if(!sc)return;
  var el=root.querySelector(".psec");if(!el){sc.g.remove();return;}
  slidePair(el,sc.g,(sc.dir*100)+"%",(-sc.dir*100)+"%",PAGE.ms,PAGE.ease);}
/* Going one page deeper within a tab, or back up (owner, 3 Nov: slower and smooth, then
   "flashes … give the impression that the app is buggy"): the page you were on and the
   new one travel together, edge to edge, the new one in from the side it lies on, the old
   one out the other way — transform only (motion.js stillCopy, slidePair). Back plays it
   the other way round. A tab change keeps its own entrance; reduced motion has neither. */
/* The trainer's pages are pages (5.38; owner, 30 Dec: "getting back from this page makes this Trainee word and its surrounding
   bounce"): all of them were one, so going back moved what the two have in common to its new place instead of showing the list.
   A person's tabs are places on one page and stay so. */
function teamAt(){var x=V.team;return "team/"+[x.p,x.id||"",x.wo!=null?"wo":x.ml!=null?"ml":""].join("/");}
var lastDepth=0,lastTab="",navWas=false,PG_MS=PAGE.ms,PG_EASE=PAGE.ease;
function pageMoveOf(moved,view){
  var d=navDepth(),dd=d-lastDepth,same=V.tab===lastTab;lastDepth=d;lastTab=V.tab;
  /* From one of the trainer's pages to another with no step back between (a trainee removed): the same quiet arrival. */
  if(!dd&&/^profile\/team/.test(view)&&navWas)dd=1;navWas=/^profile\/team/.test(view);
  if(!moved||!same||!dd||isReduced()||V.assess||V.osBack||/\/(session|run)$/.test(view))return 0;
  return dd>0?1:-1;}
/* A page opened from a page, or back (owner, 19 Dec: "when I click on this plan button,
   and get back the pages bounce left and right … I need no glitches"). It used to be the
   new page and a still copy of the whole old one sliding edge to edge, a screen's width
   each way: two big layers in step, which the iPhone's engine let fall out of step for a
   frame (4 Nov, 16 Nov, 25 Nov, and now). Now only the new page moves: in from a little to
   the side it lies on, and from clear, over a short time. Nothing is copied, nothing
   crosses the screen, and nothing can be left behind. (A fade used to switch off frosted
   cards' blur, the flash of 3 Nov; since 3.33 #app has no frosting in any theme.) The
   page is held clear by its own style until the animation has it, so the one frame
   WebKit draws before an animation starts shows nothing rather than the page in place. */
/* Owner, 20 Dec: "Preview the day … flashes", and the dock's Train back the same: from
   clear, the screen was empty for a few frames between the old page and the new, which on
   a light ground reads as a flash. Now the new page is never gone: it comes up from part
   seen, in place (a nudge from the side would be drawn in place for WebKit's first frame
   and then jump). Nothing copied, nothing moves sideways. */
var PG_FROM=0.55,PG_IN=200;
function pageMove(appEl,dir){
  if(!appEl.animate||!dir)return;
  /* Its first screen's pictures fetched now, not when lazily scrolled to: they come in with it. */
  firstScreenImgs(appEl);
  /* And any drawn into it a moment later (a list's pictures put in once checked): asked
     for while it comes in, not left lazy. */
  requestAnimationFrame(function(){firstScreenImgs(appEl);});setTimeout(function(){firstScreenImgs(appEl);},PG_IN/2);
  appEl.style.opacity=String(PG_FROM);
  var a=appEl.animate([{opacity:PG_FROM},{opacity:1}],{duration:PG_IN,easing:PG_EASE});
  var end=function(){appEl.style.opacity="";};
  a.onfinish=end;a.oncancel=end;setTimeout(end,PG_IN+200);}
/* The pictures within the first screen of a page, asked for now rather than lazily. */
function firstScreenImgs(root){
  var h=window.innerHeight||800,out=[];
  root.querySelectorAll("img").forEach(function(im){
    var r=im.getBoundingClientRect();
    if(r.bottom>-50&&r.top<h+50&&r.width>0){if(im.loading==="lazy")im.loading="eager";out.push(im);}});
  return out;}
/* Which picture a place stands on: Training's first page is home; a day about to be
   started is the workout's; planning a program is training's; Coach's sections are
   their own; the assessment is Coach's. */
function groundOf(){
  if(V.assess)return "coach";
  /* The workout stands on the same picture as planning your training, framed the same
     way (owner, 27 Oct); the warm-up carries
     its own in its card, so the ground stays clear while it is up. */
  if(V.tab==="train"&&S.active&&V.train!=="hub")return warmShown(S.active)?"":"training";
  if(V.tab==="train")return V.train==="day"||V.train==="preview"?"workout":V.train==="days"?"home":"training";
  /* The Coach page stands on Coach's own ground. */
  if(V.tab==="coach")return "coach";
  return V.tab==="profile"&&!V.pset&&!V.team?"progress":V.tab;}
/* Two pages with one picture between them: where it is on each (transit.js zoomFrom). */
var lastPlace=null;
function zoomPair(a,b){
  if(!a||!b)return null;
  var q=function(k,v){return '['+k+'="'+CSS.escape(v)+'"] ';},tile=function(p){return q("data-meal",p.meal)+".fs-mp";},row=function(p){return q("data-pitem",p.meal+"|"+p.pitem.i)+".fpic";},
    P=".fs-meal .fs-plate",H=".fs-pone .fs-hero";
  if(a.view==="food/"&&b.view==="food/meal")return [tile(b),P];
  if(a.view==="food/meal"&&b.view==="food/")return [P,tile(a)];
  if(a.view==="food/meal"&&b.view==="food/planned")return [row(b),H];
  if(a.view==="food/planned"&&b.view==="food/meal")return [H,row(a)];
  /* The plan's own, the same (4.86). */
  var ptile=function(p){return q("data-pslot",p.pslot)+".fs-mp";},prow=function(p){return q("data-pitem",p.pslot+"|"+p.pitem.i)+".fpic";};
  if(a.view==="food/plan"&&b.view==="food/pslot")return [ptile(b),P];
  if(a.view==="food/pslot"&&b.view==="food/plan")return [P,ptile(a)];
  if(a.view==="food/pslot"&&b.view==="food/pslotfood")return [prow(b),H];
  if(a.view==="food/pslotfood"&&b.view==="food/pslot")return [H,prow(a)];
  return null;}
function dropSheetGhosts(){
  document.querySelectorAll("#sheetgone").forEach(function(g){g.remove();});}
/* The workout, drawn afresh once a sheet over it has gone. On the owner's iPhone (29 Dec) a band of the page behind the
   sheet's top edge stayed blank after it closed, the numbers and the picture cut in half: Safari had not drawn what the
   sheet covered and did not draw it again. A hair of transparency for two frames makes it a layer of its own and back,
   which draws all of it; nothing is seen to change. */
function redraw(){
  var a=document.getElementById("app");if(!a||!document.body.classList.contains("focus"))return;
  a.style.opacity=".999";requestAnimationFrame(function(){requestAnimationFrame(function(){a.style.opacity="";});});}
function sheetLeave(sheetEl){
  if(sheetEl.firstElementChild)setTimeout(redraw,isReduced()?60:460);
  var old=sheetEl.firstElementChild;
  if(!old||isReduced()||old.getAttribute("data-flung"))return;
  dropSheetGhosts();
  /* The sheet itself, not a copy (4.63, owner 27 Dec, iPhone: the pictures flash while it closes):
     a copied picture is decoded again, and Safari shows it empty until it is. */
  var g=old,b=old.querySelector(".sheetbox");
  g.classList.remove("entering");g.classList.add("sheetghost");
  g.removeAttribute("id");g.setAttribute("aria-hidden","true");
  g.querySelectorAll("[id]").forEach(function(x){x.removeAttribute("id");});
  /* The parts that scroll inside it, where they were: moving it lets go of them. */
  var held=[];g.querySelectorAll("*").forEach(function(x){if(x.scrollTop||x.scrollLeft)held.push([x,x.scrollTop,x.scrollLeft]);});
  /* In a place of its own that the style sheet knows as #sheet's twin (#sheetgone): outside #sheet it lost every rule
     written for one, and was laid out another way while it went (owner, 30 Dec: "as if its inconsistent app"). */
  var gone=document.createElement("div");gone.id="sheetgone";gone.appendChild(g);
  sheetEl.parentNode.insertBefore(gone,sheetEl.nextSibling);
  held.forEach(function(h){h[0].scrollTop=h[1];h[0].scrollLeft=h[2];});
  /* Laid out where the sheet stood, so one lifted by the keypad goes down with it from there. */
  if(b)b.getBoundingClientRect();
  /* Moved, what came in with a fade would come in again: only the sheet itself moves now. */
  if(g.getAnimations)g.getAnimations({subtree:true}).forEach(function(x){var e=x.effect&&x.effect.target;if(e!==g&&e!==b)try{x.finish();}catch(_){}});
  setTimeout(function(){gone.remove();},420);}
var lastAs=-1,foodsAsked=false;
function toTop(){if(window.pageYOffset)window.scrollTo(0,0);}
/* The page held still under a sheet (view.js lockScroll). */
function pinned(){return document.body.style.position==="fixed";}
/* An attribute written only when it changes. */
function setA(el,k,v){if(el.getAttribute(k)!==v)el.setAttribute(k,v);}
var DREW=false;
function render(){
  /* Arabic: the dictionary loads on demand (WP-9). Nothing is drawn until it is in, so an
     Arabic user never sees an English frame; the call that waited draws once it lands. */
  if(S.prefs&&S.prefs.lang==="ar"&&!arabicReady()){loadArabic().then(render);return;}
  /* The body map is the person's own (js/data/bodymap.js): a woman's is read once, before the
     first screen, or behind the one already up when Female is ticked in the assessment. */
  var fig=setFigure((V.assess&&V.asd||S.profile||{}).sex);
  if(fig){fig.then(render);if(!DREW)return;}
  DREW=true;
  if(syncWorkoutState())saveDB();
  applyLook();
  applyLang();
  /* Both routes into reduced motion, re-evaluated every render so the in-app toggle
     takes effect immediately rather than on the next load. */
  /* Simple mode takes things away; it does not change the look or the motion, which
     stay the person's own settings (owner, 25 Nov). */
  var plain=simple();
  applyMotion(S.prefs&&S.prefs.anim===false);
  document.body.classList.toggle("noanim",S.prefs&&S.prefs.anim===false);
  document.documentElement.classList.toggle("simple",plain);
  /* Home is gone (Training opens the app) and the plan check lives in Coach AI; an old
     route to either lands on its new place. */
  if(V.tab==="home"||!V.tab)V.tab=homeTab();
  /* Progress is inside Profile (5.08): an old route to it, a saved chat message's button too, lands there. */
  if(V.tab==="progress"){V.tab="profile";V.pset=false;V.team=null;}
  /* A tab that is off, Training or Food (3.92), Coach or Progress (Simple mode): a route to it
     lands on the tab the app opens on (js/engine/feat.js). */
  if(!tabOn(V.tab)&&!(V.pcheck&&featOn("coach"))){V.tab=homeTab();V.train=V.train==="hub"&&S.active?"hub":"days";V.fplan=V.meal=V.smeal=V.pslot=null;V.pimport=false;}
  /* Coach off: its panel stays shut too. */
  if(!featOn("coach")){V.coach=false;V.pcheck=false;}
  /* The coach open (its panel or its tab): its indexes are built now (js/ui/chatload.js). */
  if(V.coach||V.tab==="coach")warmSoon();
  /* The plan check, asked for: Coach AI with every finding open. */
  if(V.pcheck){V.pcheck=false;V.tab="coach";V.advall=true;}
  /* The chat is a Coach screen; leaving Coach leaves it (back restores it from the trail). */
  if(V.tab!=="coach")V.chat=false;
  /* The conversation is the floating Coach's now (js/ui/coachfab.js): a route that
     still asks for the old chat screen (an answer asked from Food) opens the panel. */
  if(V.chat){V.chat=false;V.coach=V.coach||"compact";}
  /* Planning lives in its own tab now (owner, 3 Nov): Training's plan page and its
     builders under train/, Food's plan page and its meal screens under food/. */
  var view=V.assess?"assess":V.tab+"/"+(V.tab==="train"?(S.active?"session":S.run?"run":V.train)
    :V.tab==="food"?(V.smeal?"smeal":V.pslot?(V.pitem&&V.pitem.every?"pslotfood":"pslot"):V.pimport?"pimport":V.fplan==="foods"?"myfoods":V.fplan?"plan":V.meal?(V.pitem&&V.pitem.id===V.meal?"planned":"meal"):"")
    :V.tab==="coach"?"hub":V.tab==="profile"?(V.team?teamAt():V.pset?"settings":V.phist?"history":doorOf()||""):"");
  /* A back swipe let go of: the page itself is back in place, and this render only goes over it
     (js/ui/edgeback.js). It has not moved, and nothing on it arrives. */
  if(V.reorder==="ms"&&view!=="food/plan")V.reorder=null;   /* editing the list ends with leaving it */
  var kept=!!V.kept;V.kept=false;
  var moved=view!==lastView&&!kept;lastView=view;
  /* A page just opened starts at its top, however far down the one it was opened from was
     (owner, 26 Dec: "I need to scroll down a little bit, so when I click on it the next page
     is scrolled down as well"). Here, once, for every page: each tap used to have to ask for
     it. Going back puts the page where it was left, after this (nav.js). */
  var fresh=(moved||navDepth()>lastDepth)&&!V.osBack&&!V.tswiped;
  /* Came in by a swipe: its drawings were already drawn on the copy that brought it. */
  var place={view:view,meal:V.meal,pitem:V.pitem,pslot:V.pslot},zm=moved&&!V.osBack&&!V.tswiped&&!lastSheet&&!V.sheet?zoomPair(lastPlace,place)||(lastPlace&&/^food\//.test(lastPlace.view)&&/^food\//.test(view)?[]:null):null;lastPlace=place;
  var copied=!!(V.tswiped||V.pswiped||V.osBack||kept);
  var swipedIn=!!(V.tswiped||V.pswiped||kept||zm);
  /* Note what has focus and where the caret sits before the rebuild destroys it.
     Restoring the caret to the end of the value, which is what this used to do,
     threw the cursor to the end of the word on every debounced keystroke. */
  var was=document.activeElement, wasId=was&&was.id?was.id:null, selS=null, selE=null;
  if(wasId&&was.setSelectionRange){
    try{selS=was.selectionStart;selE=was.selectionEnd;}catch(e){selS=null;}
  }
  /* The head (js/engine/head.js) asked afresh once a screen; how many things the coach
     has noticed, counted once from it: the bell shows it. Worked out only when there is a coach. */
  headFresh();V.advice=featOn("coach")?adviceCount():0;V.bellDot=!V.advice&&featOn("coach")&&(V.tab==="food"||V.tab==="train")?notesNew():0;
  var h="",inwork=!!(curProfile()||{}).work;
  /* A trainer never answers the assessment for someone: whatever asked for it in their plan's pages leads to the plan's own page. */
  if(inwork&&V.assess){V.assess=false;V.asd=null;V.tab="profile";V.fplan=null;V.train="days";}
  /* Someone's plan being built (js/ui/studio.js): Training, Food and Profile have one page there, and every page
     inside says whose plan it is. */
  if(V.assess)h=vAssess();
  else if(inwork&&(V.tab!=="train"||V.train==="days"||V.train==="hub")&&(V.tab!=="food"||!V.fplan&&!V.pslot&&!V.pimport))h=vWork(render);
  /* A run in progress is the Training tab, as a workout is (js/ui/run.js). */
  else if(V.tab==="train"&&S.run&&!S.active)h=vRun();
  else if(V.tab==="train")h=vTrain();
  else if(V.tab==="coach")h=vCoach();
  else if(V.tab==="food")h=vFood();
  else{h=vProfile();
    /* What was open is gone since (a workout of theirs, in a live update): the page now shown is the one to compare the next with. */
    if(V.team&&!V.assess)lastView="profile/"+teamAt();}
  if(inwork)h=workTag(h);
  if(!PERSIST)h='<div class="card" style="border-color:var(--accent)"><p class="tiny" style="margin:0">'
    +'This browser is blocking storage, so nothing will be saved. Open the hosted link in Safari or Chrome.</p></div>'+h;
  /* Not during a workout: that screen has one job, and nothing logged there is at risk. */
  var sw=storeWarning();
  if(sw&&!(V.tab==="train"&&S.active))
    h='<div class="warnbar" role="alert"><b>'+t(sw==="hist"?"Your workout history did not open":"Your food log did not open")+'</b>'
     +'<span>'+t("Nothing has been deleted; it is still on this phone. Close the app fully and open it again. Anything you log meanwhile is kept and joins it.")+'</span></div>'+h;
  /* Whether a surface is *appearing* or merely *changing* decides both how it is
     written and whether its entry animation runs. A rebuild is for the first case
     only; the second patches, so unchanged nodes — images, the focused field, an
     element mid-animation — are never destroyed and recreated. */
  /* Arabic: every figure is one left-to-right run (see i18n/bidi.js). */
  var rtl=S.prefs&&S.prefs.lang==="ar";
  if(rtl)h=isolateNums(h);
  var appEl=document.getElementById("app");
  /* Restarting the animation takes more than leaving the class on. #app itself is
     never replaced — only its children are — so on two tab changes in a row the class
     was already present, CSS saw no change, and pageIn did not fire. Tapping straight
     across the tab bar played no transition at all; it only reappeared after some
     same-tab render happened to clear the class. Removing it and forcing a reflow
     before re-adding is the standard way to replay a CSS animation. */
  appEl.classList.remove("pagein");
  /* The workout's cards glide to their new places, and one put away fades where it was
     (motion.js glideCards); a new screen is a page change and has its own entrance. */
  /* The list view shows them all, so there a change of exercise is a row opening.
     Not when the exercise itself changes: that is the pane's slide (exswipe.js), and
     the cards it brings are new ones, not the old ones moved. */
  var exNow=S.active?V.logIdx:-1,sameEx=exNow===lastEx||(!!S.active&&S.active.view==="list");lastEx=exNow;
  var before=moved||kept||!sameEx?null:snapCards(appEl);
  var pm=pageMoveOf(moved,view),sc=sectionCopy(appEl,moved||kept);
  /* What was tapped stays where it is (js/ui/steady.js), and the page never snaps up
     because it got shorter. */
  /* The next question of the assessment is a new page, not this one with things moved in it:
     its buttons do not travel from the last one's (owner, 22 Dec). */
  var asNow=V.assess&&V.asd?V.asd.step:-1,sameAs=asNow===lastAs;lastAs=asNow;
  /* The workout's list keeps its own place as it opens and closes (motion.js glideRows). */
  var keep=!moved&&!kept&&sameEx&&sameAs&&!(before&&S.active&&appEl.querySelector(".sess .wkl-x")),st0=keep?beforePage(appEl):null;
  if(zm)zm=zm[0]&&zoomFrom(appEl,zm[0],zm[1])||fadeFrom(appEl);
  if(moved)replace(appEl,h); else patch(appEl,h);
  /* The assessment's foods and meals need the food list: asked for as it opens, and the
     page drawn again when it is in. */
  if(V.assess&&!FOODDB&&!foodsAsked){foodsAsked=true;loadFoods(function(){foodsAsked=false;if(V.assess)render();});}
  /* The workout's page holds its place when a card near its end goes (motion.js). */
  if(keep)afterPage(appEl,st0);else clearHold();
  glideCards(appEl,before);
  slideSection(appEl,moved,sc);
  if(zm)(zm.fade?fadeTo:zoomTo)(appEl,zm);
  else if(pm)pageMove(appEl,pm);
  /* A swipe between the dock's tabs brought the page in itself (exswipe.js). */
  else if(moved&&!V.tswiped&&!V.osBack){ void appEl.offsetWidth; appEl.classList.add("pagein"); }
  V.tswiped=false;V.osBack=false;
  bindExSwipe();

  /* The live workout owns the screen, so the dock leaves while it is up. Its own ✕ is
     the way out: Save and exit lands on Train with the Resume card, where the dock is
     back. The page stops keeping room for the dock too (body.focus in index.html). */
  var focus=!V.assess&&V.tab==="train"&&((!!S.active&&V.train!=="hub")||(!!S.run&&!S.active));
  /* The first run's assessment has no dock either (docs/NEXT-PHASE.md WP-6): it comes with
     the plan, once "Use this plan" is tapped. */
  /* From Coach too (owner, 19 Dec: Next went under the dock): the assessment is a flow of
     its own, full screen, its way out the back arrow. */
  if(V.assess&&!(V.asd&&V.asd.done&&S.onboarded))focus=true;
  if(inwork||V.team&&(V.team.p==="join"||V.team.p==="chat"||V.team.inv===1))focus=true;
  document.body.classList.toggle("focus",focus);document.body.classList.toggle("inwork",inwork);
  /* The workout itself is flat: no ground, no drawing behind it (workout-spec.md). */
  document.body.classList.toggle("wkflat",focus&&!!(S.active||S.run)&&!V.assess);
  /* The dock is built once and only its state changes after that — see dock.js. */
  syncDock(document.getElementById("nav"),V.tab==="profile"&&V.team&&(isTrainer()?/^(people|person)$/:/^(mine|paste)$/).test(V.team.p)&&tabOn("team")?"team":V.tab);
  document.body.classList.toggle("led",!!ledBy());
  /* The place's picture on the ground (js/ui/bgart.js); the assessment is Coach's. */
  syncBgArt(groundOf());
  ensureRunWatch();paintCardMap();
  /* The page's guide, the first time it opens (js/ui/tour.js). */
  tourCheck();
  /* A workout under way, seen from another tab. */
  syncWbar();
  /* A new screen opens with the dock in view (see dock.js). */
  checkDock([V.tab,V.tab==="train"?(S.active?"session":V.train):"",V.previewId,V.dayId,V.meal,V.smeal,V.pslot,
    V.pimport,V.phist,V.tab==="profile"?V.ptab+"/"+!!V.pset+"/"+(V.team?teamAt():""):"",V.chat].join("|"));

  /* The sheet animates in when it opens and never again. Replaying sheetIn on every
     render is what made tapping the favourite star look like the sheet was being
     dragged. #app has been gated this way for a while; this is the same rule. */
  var sheetEl=document.getElementById("sheet");
  var appearing=V.sheet&&V.sheet!==lastSheet;
  var sheetHtml=vSheet();
  if(rtl)sheetHtml=isolateNums(sheetHtml);
  /* A sheet put away slides down rather than vanishing: what is left of it moves out of
     #sheet into a still copy beside it, so nothing reads the closed sheet as open, and
     goes when the slide ends (owner, 3 Nov: taps on the plan "glitch and flash"). One
     already pulled off the screen by the finger has done its leaving (sheetdrag.js). */
  if(!V.sheet&&lastSheet)sheetLeave(sheetEl);
  else if(appearing)dropSheetGhosts();
  if(appearing||!V.sheet)replace(sheetEl,sheetHtml);
  else{var sh0=beforeSheet(sheetEl);patch(sheetEl,sheetHtml);afterSheet(sheetEl,sh0);}
  var boxEl=sheetEl.firstChild;
  if(boxEl&&boxEl.classList)boxEl.classList.toggle("entering",!!appearing);
  /* Owns its own container and rebuilds only when it is genuinely a different rest
     screen, so a repaint elsewhere cannot restart the ring. */
  syncRest();
  /* A sheet is modal, so hide the screen behind it from assistive tech and move
     focus into it the moment it opens. Sheets used to be invisible to both. */
  /* The floating Coach: the launcher where it may sit, the panel when it is open. */
  syncCoach();
  /* The coach's live reading is drawn outside the markup: a render put it back as it was. */
  keepRead();
  setA(appEl,"aria-hidden",V.sheet||V.coach?"true":"false");
  setA(document.getElementById("nav"),"aria-hidden",V.sheet||focus?"true":"false");
  setA(document.getElementById("wbar"),"aria-hidden",V.sheet?"true":"false");
  /* And stop it moving, for the same reason it is hidden from assistive tech: while
     a sheet is up, the screen behind is not something the user is operating. */
  if(fresh&&!pinned())toTop();
  lockScroll(V.sheet||V.coach);
  /* Opened from a sheet: letting the page go put it back where it was held. */
  if(fresh&&!pinned())toTop();
  var opened=V.sheet&&V.sheet!==lastSheet;
  lastSheet=V.sheet;
  /* Only a rebuild can lose focus. On the patch path the field the user is typing in
     was never destroyed, so touching it here would be the caret bug reintroduced. */
  var rebuilt=moved||appearing||!V.sheet;
  var restored=!rebuilt&&!!wasId&&document.activeElement===was;
  if(!restored&&wasId){
    var back=document.getElementById(wasId);
    /* Never back into the screen behind an open sheet: that is how the library's
       search field kept the keyboard up over the exercise sheet. */
    if(back&&V.sheet&&!sheetEl.contains(back))back=null;
    if(back){
      if(back!==document.activeElement){
        try{back.focus({preventScroll:true});}catch(e){try{back.focus();}catch(e2){}}
      }
      if(selS!=null&&back.setSelectionRange){
        try{back.setSelectionRange(selS,selE);}catch(e){}
      }
      restored=true;
    }
  }
  /* The keyboard flag follows the focused element, not the focus events alone. A
     render that replaces the field being typed in destroys it without a focusout,
     which left "kb" on the body and the dock hidden on the next screen. */
  syncKeyboard();
  /* A page brought in by a swipe arrives finished: no count-up, no entrance (settle,
     below); the copy the finger brought showed it finished. */
  paintMotion(appEl,view,swipedIn);
  paintMotion(sheetEl,"sheet:"+(V.sheet||""));
  /* The live 3D figures: new ones start, kept ones carry on, gone ones let go of the
     graphics card (js/ui/mannequin.js). */
  bindMore(render);
  syncFigs();
  syncRulers();syncWall();
  /* A food named in Arabic before the food list was in: drawn again when it is. */
  if(namesMissed()&&!foodsAsked){foodsAsked=true;loadFoods(function(){foodsAsked=false;render();});}
  syncStuck();
  /* The drawings: each draws in once a screen, carried on through re-renders (js/ui/art.js). */
  startArts(asNow<0?view:view+asNow,swipedIn);
  /* A page that came in by a swipe was already on the screen, in the copy the finger
     brought: its entrances are taken to their end now, once (transit.js settle). */
  if(swipedIn)settle(appEl);
  /* After settle, which ends every entrance. Brought in by a finger, the copy has shown it as it is now. */
  if(V.tab==="food")plateLive(appEl,copied?null:moved,isReduced(),countTo);

  /* No search field is focused for you. Opening the picker with the keyboard already
     up hid half the list behind it before anything was typed; browsing by muscle
     needs no keyboard, and the field is one tap away. */
  if(appearing&&V.sheet){
    var ae=document.activeElement;
    if(ae&&ae!==document.body&&!sheetEl.contains(ae)&&ae.blur)ae.blur();}
  var av=document.getElementById("askv");
  if(!restored&&av&&document.activeElement!==av){av.focus();try{av.select();}catch(e){}}
  if(opened&&!restored&&!av){
    var sb=document.querySelector(".sheetbox");
    if(sb){sb.setAttribute("tabindex","-1");try{sb.focus({preventScroll:true});}catch(e){}}}
}


/* Whether a text field has focus — the one time the dock steps aside, because iOS lays
   a fixed bar out against the layout viewport and would float it over the keyboard.
   Pickers, checkboxes and file inputs raise no keyboard and leave it alone. */
function isTyping(el){
  if(!el||!el.matches)return false;
  if(el.matches("textarea,[contenteditable=true]"))return true;
  return el.matches("input")&&!el.matches("[type=checkbox],[type=radio],[type=range],[type=file],[type=button],[type=submit],[type=color]");
}
/* When the keyboard goes away the dock fades back in — right where a finger may be
   landing on the button that dismissed it (the ✓ of a set typed near the bottom of
   the screen). For a moment after it returns the dock lets taps through, so that tap
   reaches the button under it instead of a tab. */
var kbLeaveTimer=0;
function syncKeyboard(){
  var b=document.body,typing=isTyping(document.activeElement),was=b.classList.contains("kb");
  b.classList.toggle("kb",typing);
  /* The chat's button hides with the dock while typing, and comes back with it. */
  if(was!==typing&&!V.coach)syncCoach();
  if(was&&!typing){
    b.classList.add("kbleave");
    clearTimeout(kbLeaveTimer);
    kbLeaveTimer=setTimeout(function(){b.classList.remove("kbleave");},450);
  }
}

export {isTyping, render, syncKeyboard};
