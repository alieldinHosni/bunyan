/* Bunyan — the guide
   The first time a page opens, it is explained where it stands: one thing at a time,
   the rest of the screen dimmed, the thing lit, and a glass card beside it with an
   arrow pointing at it, saying in a sentence or two what it is and what a tap does.
   A tap anywhere moves on to the next; after the last the page is the user's. Each
   page's guide is shown once (S.prefs.toured, per profile); Profile → Show the guide
   again brings them all back.

   A step names what it points at by selector. One that is not on the screen (no
   reminder today, no advice, Coach open on another section) is passed over, so a
   guide never points at nothing.

   New things later: a step can carry v (the guide's version it arrived in). Someone
   who has seen the page's guide sees only the steps newer than what they saw. */
import {useOf} from "../engine/feat.js";
import {t} from "../i18n/dict.js";
import {S, saveDB} from "../state.js";
import {esc} from "../util.js";
import {V} from "./view.js";

/* Rewritten 3 Nov (v 3; owner: "un useful and unclear info, I didn't understand what the
   buttons do"). Each tip names the thing, then says what a tap on it does, in those
   words. Training opens with how the app fits together (a step with center: no target,
   the card in the middle). The plan pages have guides of their own. */
var GUIDES={
  train:{name:"Training",steps:[
    {use:"train",center:true,v:3,h:"How Bunyan works",p:"Three tabs at the bottom. Training: today's workout and your program. Coach: what to change this week. Progress: your results. Tap anywhere to walk through this page."},
    {use:"both",center:true,v:3,h:"How Bunyan works",p:"Four tabs at the bottom. Training: today's workout and your program. Food: what you eat against your targets. Coach: what to change this week. Progress: your results. Tap anywhere to walk through this page."},
    {sel:".wkr",v:3,h:"Your week",p:"Every day of this week with what is planned on it. Tap a day to see its workout below; tap it again to open it. The calendar button opens the whole month."},
    {sel:".thero2",v:3,h:"Today",p:"Start begins today's workout and logs your sets as you go. Change trains another day of your program instead. On a rest day you can add a session."},
    {sel:".htiles",v:3,h:"Weight and steps",p:"Tap Weight to log today's weight, and Steps to type today's count. Your coach reads both."},
    {sel:"[data-actsheet]",v:3,h:"Cardio and sports",p:"Log a game, a class or a swim by minutes and effort. A run, walk, ride or hike can be tracked live with your phone's GPS."},
    {sel:".pgc",v:3,h:"Your program",p:"The days and exercises you follow. Tap Plan to edit your days, change when you train, switch to another program or browse exercises."},
    {sel:".hacts .havatar",v:3,h:"Profile",p:"Your details and targets, the app's settings, and your backups."},
    {sel:"#cfab .cfab",fixed:true,v:3,h:"Ask the coach",p:"On every page. Tap it to chat: ask anything, or tell the coach what to change, in English or Arabic."},
    {use:"train",sel:"nav .dock",fixed:true,v:3,h:"The tabs",p:"Tap one to switch between Training, Coach and Progress."},
    {use:"both",sel:"nav .dock",fixed:true,v:3,h:"The tabs",p:"Tap one to switch between Training, Food, Coach and Progress."}]},
  /* Training's plan page (views/train.js vTrainPlan). */
  tplan:{name:"Training plan",steps:[
    {sel:".psecs",v:4,h:"Three tabs",p:"My program is what you follow now. Programs has your other programs and the templates. Exercises is the library. Swipe left or right to switch."},
    {sel:".bname .dname",v:3,h:"The name",p:"Tap it to rename your program."},
    {sel:".bname-a",v:6,h:"Switch, copy in, share",p:"The arrows switch to another of your programs or a template. The arrow down copies a program in from a PDF, text or another Bunyan user; the arrow up shares this one."},
    {sel:".bcov",v:369,h:"What it covers",p:"Each muscle lit by the sets your week gives it. A dark place on the body is a gap; Balance it fills it when there is room."},
    {sel:".drows",v:3,h:"Your days",p:"Tap a day to add, remove or change its exercises."},
    {sel:".droutine [data-reorder]",v:3,h:"Edit",p:"Shows a ✕ to remove a day and a handle to drag days into a new order. Tap Done when you have finished."},
    {sel:".bsched",v:369,h:"Your week",p:"Fixed days: tap a weekday to change what trains on it. In rotation: the next day comes whenever you train."},
    {sel:".blk",v:3,h:"Training block",p:"Where you are in this block, and the reps and effort it asks for. Tap it to see why, and what comes next."},
    {sel:".dhead-a",fixed:true,v:5,h:"Workout settings",p:"The gear holds how weight goes up, the warm-up, the rest timer and your equipment."}]},
  food:{name:"Food",steps:[
    {use:"food",center:true,v:3,h:"How Bunyan works",p:"Three tabs at the bottom. Food: what you eat against your targets. Coach: what to change this week. Progress: your results. Tap anywhere to walk through this page."},
    {sel:".dnav-card",v:3,h:"The day",p:"Food opens on today. Swipe or use the arrows to look at or fill in another day."},
    {sel:".fsum",v:3,h:"Today's numbers",p:"Calories eaten and left, with protein, carbs and fat against your targets."},
    {sel:".fmt",v:3,h:"Meals",p:"Tap a meal to log it as planned, change an amount or remove a food."},
    {sel:"[data-addfood]",v:3,h:"Add food",p:"Search the food list, scan a barcode, or type what you ate in words."},
    {sel:".fbody",v:3,h:"What you are short of",p:"What is behind for this time of day, and foods that cover it. Tap one to log it."},
    {sel:".fwater",v:3,h:"Water",p:"Tap a glass for each one you drink."},
    {use:"food",sel:".htiles",v:3,h:"Weight and steps",p:"Tap Weight to log today's weight, and Steps to type today's count. Your coach reads both."},
    {sel:".fpc",v:3,h:"Your plan",p:"Tap Plan for your meal plan, your daily targets and the foods you saved."}]},
  /* Food's plan page (views/food.js vFoodPlan). */
  fplan:{name:"Nutrition plan",steps:[
    {sel:".tgcard",v:8,h:"Your daily goal",p:"Calories, protein, carbs and fat for a day, with Edit to change them. Under it, what your meal plan comes to against it. How it has been going is in Progress."},
    {sel:".psec .bname-a",v:8,h:"Copy in and share",p:"The arrow down copies a plan in; the arrow up shares yours with another Bunyan user."},
    {sel:"[data-myfoods]",fixed:true,v:9,h:"My foods",p:"The star holds the foods you created and the meals you saved, to change or log in one tap."},
    {sel:'[data-sheet="set_meals"]',fixed:true,v:8,h:"Meal plan settings",p:"The gear holds how meals are named."}]},
  coach:{name:"Coach",steps:[
    {sel:".cask",v:4,h:"Ask your coach",p:"Tap a question and the coach answers it from your own log, plan and targets. To ask anything else, use the chat button beside the tabs."},
    {use:"train",sel:".cweek2",v:3,h:"This week",p:"Workouts done out of those planned, and the weeks you have kept."},
    {use:"food",sel:".cweek2",v:3,h:"This week",p:"The days you logged your food, and the days you reached your protein."},
    {use:"both",sel:".cweek2",v:3,h:"This week",p:"Workouts done out of those planned, the days you reached your protein, and your streak."},
    {sel:".cfor",v:3,h:"For you",p:"What the coach wants you to decide, most important first. Nothing changes until you tap, and most changes can be undone."},
    {sel:".cmore",v:4,h:"Your coach",p:"A lighter week, advice you set aside, the assessment, and how the coach works. Each row says what a tap does."}]},
  progress:{name:"Progress",steps:[
    {use:"train",sel:".pgtabs2",v:2,h:"Four views",p:"Overview: is it working. Strength: your lifts. Body: weight, measurements and photos. Habits: steps and cardio. Swipe between them."},
    {use:"food",sel:".pgtabs2",v:2,h:"Two views",p:"Eating: your calories, protein and steps. Body: weight, measurements and photos. Swipe between them."},
    {use:"both",sel:".pgtabs2",v:2,h:"Four views",p:"Overview: is it working. Strength: your lifts. Body: weight, measurements and photos. Habits: eating, steps and cardio. Swipe between them."},
    {sel:".pgrange",h:"How far back",p:"From the last week to the last year. Every chart on the page follows it."},
    {sel:".pghero",v:2,h:"Is it working?",p:"Your weight's trend against your goal, and what to change if it is off. Press and hold any chart to read it."}]},
  profile:{name:"Profile",steps:[
    {sel:".pid-av",h:"Your picture",p:"Tap it to upload a photo from your phone, or keep your initial."},
    {sel:".pid-top",h:"Your details",p:"Age, height, weight, goal and activity. Your plan is worked out from them."},
    {sel:".sg",h:"Settings",p:"Each row says what is set now. Tap one to change it."},
    {sel:'[data-sheet="set_data"]',h:"Your data",p:"Everything stays on this phone. Save a backup now and then, so nothing can be lost."}]},
  chat:{name:"Ask the coach",steps:[
    {sel:".chat-topics",h:"Tap a question",p:"Pick one, and the coach answers from your own log, plan and targets."},
    {sel:".chat-form",fixed:true,h:"Or type your own",p:"In English or Arabic. Nothing you type leaves your phone."}]},
  /* The workout's one guide (WP-3): a set held for seconds, the first time one is up. */
  hold:{name:"Timed set",steps:[
    {sel:"#app [data-holdgo]",h:"A timed set",p:"Start counts the seconds in this button and logs the set at zero. Tap it while it counts to log the seconds you held. Press and hold it to log the set without the timer, if you timed it on the gym's clock."}]},
  run:{name:"Live tracking",steps:[
    {sel:".run-gps",h:"GPS",p:"Whether your phone has your position. Green means the route and distance are being tracked."},
    {sel:".run-play",h:"Pause and carry on",p:"Pause stops the clock and the distance; tap again to carry on."},
    {sel:".run-end",h:"Finish and save",p:"Saves it to your training, with its route, distance and calories."}]}};

/* Which guide fits the screen now, or null. */
function pageKey(){
  if(V.sheet||V.assess)return null;
  if(V.tab==="train"&&S.run&&!S.active)return "run";
  if(S.active)return !SH&&document.querySelector("#app [data-holdgo]")?"hold":null;
  if(V.tab==="coach"&&V.chat)return "chat";
  if(V.tab==="train")return V.train==="days"?"train":V.train==="plan"?"tplan":null;
  if(V.tab==="coach")return !V.pcheck?"coach":null;
  if(V.tab==="food")return V.smeal||V.pslot||V.pimport||V.meal?null:V.fplan?"fplan":"food";
  if(V.tab==="progress")return !V.phist?"progress":null;
  if(V.tab==="profile")return "profile";
  return null;}
function seen(key){var s=(S.prefs&&S.prefs.toured)||{};return +s[key]||0;}
function stepsFor(key){
  var g=GUIDES[key],was=seen(key);
  /* use: a step for one way of using the app (js/engine/feat.js useOf); none: all of them. */
  return g.steps.filter(function(st){return (st.v||1)>was&&(!st.use||st.use===useOf());});}
function version(key){return GUIDES[key].steps.reduce(function(m,st){return Math.max(m,st.v||1);},1);}
function off(){try{return !!localStorage.getItem("bunyan:notour");}catch(e){return false;}}
/* The intro still on screen: wait for it. */
function splashing(){return !!document.getElementById("splash")&&!document.body.classList.contains("nosplash");}

var T=null,timer=null;

/* ---- the workout's swipe hint ------------------------------------------------------
   The first time a workout of more than one exercise reaches its first exercise: the
   screen dims, an arrow points at the screen's edge, and a finger slides from that edge
   across, looping, with one line: swipe left for the next exercise (right in Arabic,
   where the next one comes from the left). A tap anywhere, or the first swipe, puts it
   away for good (S.prefs.toured.swipe, per profile; Show the guide again brings it back
   with the others). With reduced motion the finger stays still, the arrow says it. */
var SH=null;
function swipeDue(){
  var a=S.active;
  return !!a&&V.tab==="train"&&V.train!=="hub"&&!V.sheet&&!V.coach&&!off()&&!seen("swipe")
    &&a.entries&&a.entries.length>1&&!!document.querySelector("#app [data-exswipe]");}
function swipeHint(){
  if(SH||T||!swipeDue())return;
  /* The hint shows the swipe as it is in both languages: to the left (exswipe.js). */
  var ar=false,idx=V.logIdx;
  var el=document.createElement("div");
  el.className="swhint"+(ar?" rtl":"");el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");
  el.setAttribute("aria-label",t("Swipe for the next exercise"));
  el.innerHTML='<div class="swhint-edge" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></div>'
   +'<div class="swhint-track" aria-hidden="true"><span class="swhint-dot"></span></div>'
   +'<div class="swhint-card"><h2>'+esc(t("Swipe left for the next exercise"))+'</h2>'
   +'<p>'+esc(t("And right to go back. The list at the top reaches any of them."))+'</p>'
   +'<span class="tour-tap">'+esc(t("Tap anywhere to continue"))+'</span></div>';
  document.body.appendChild(el);
  SH={el:el,idx:idx};
  el.addEventListener("click",function(ev){ev.stopPropagation();ev.preventDefault();swipeDone();},false);
  ["wheel","touchmove"].forEach(function(n){el.addEventListener(n,function(ev){ev.preventDefault();},{passive:false});});
  document.addEventListener("keydown",swipeKey,true);
  requestAnimationFrame(function(){el.classList.add("on");});}
function swipeKey(ev){if(SH&&(ev.key==="Escape"||ev.key==="Enter"||ev.key===" ")){ev.preventDefault();ev.stopPropagation();swipeDone();}}
function swipeDone(){
  if(!SH)return;
  var el=SH.el;SH=null;
  document.removeEventListener("keydown",swipeKey,true);
  el.classList.remove("on");
  setTimeout(function(){if(el.parentNode)el.parentNode.removeChild(el);},260);
  S.prefs.toured=Object.assign({},S.prefs.toured||{});S.prefs.toured.swipe=1;saveDB();}

/* After every render: if this page has a guide not yet seen, it starts once the
   screen has settled. */
function tourCheck(){
  /* The workout moved on (a swipe, the list) or ended: the hint has done its job. */
  if(SH&&(!S.active||V.logIdx!==SH.idx||V.sheet))swipeDone();
  if(!SH&&swipeDue())setTimeout(swipeHint,700);
  if(T)return;
  clearTimeout(timer);
  timer=setTimeout(function(){
    var key=pageKey();
    if(!key||T||off()||!stepsFor(key).length)return;
    if(splashing()){tourCheck();return;}
    start(key);},900);}

function start(key){
  var steps=stepsFor(key).filter(function(st){return st.center||!!visibleEl(st.sel);});
  if(!steps.length){finish(key);return;}
  T={key:key,steps:steps,i:0,el:null};
  var el=document.createElement("div");
  el.className="tour";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");
  el.setAttribute("aria-label",t("Guide")+": "+t(GUIDES[key].name));
  el.innerHTML='<div class="tour-hole"></div><div class="tour-card" tabindex="-1"><i class="tour-arrow"></i>'
   +'<div class="tour-k"></div><h2 class="tour-h"></h2><p class="tour-p"></p>'
   +'<div class="tour-f"><span class="tour-tap"></span><button class="tour-skip" type="button">'+esc(t("Skip"))+'</button></div></div>';
  document.body.appendChild(el);document.body.classList.add("touring");
  T.el=el;
  el.addEventListener("click",function(ev){
    ev.stopPropagation();ev.preventDefault();
    if(ev.target.closest(".tour-skip"))end();else next();},false);
  /* The page under it stays where it is. */
  ["wheel","touchmove"].forEach(function(n){el.addEventListener(n,function(ev){ev.preventDefault();},{passive:false});});
  window.addEventListener("resize",onResize);
  window.addEventListener("popstate",end);
  document.addEventListener("keydown",onKey,true);
  requestAnimationFrame(function(){el.classList.add("on");show();});}
function visibleEl(sel){
  var e=document.querySelector(sel);if(!e)return null;
  var r=e.getBoundingClientRect();return r.width>0&&r.height>0?e:null;}
function onResize(){if(T)place();}
function onKey(ev){
  if(!T)return;
  if(ev.key==="Escape"){ev.preventDefault();ev.stopPropagation();end();}
  else if(ev.key==="Enter"||ev.key===" "||ev.key==="ArrowRight"||ev.key==="ArrowLeft"){ev.preventDefault();ev.stopPropagation();next();}}
function next(){
  if(!T)return;
  T.i++;
  if(T.i>=T.steps.length){end();return;}
  show();}
function show(){
  /* The page changed under the guide (a redraw, a reminder): it stops, unseen, and
     the page now on screen gets its own. */
  if(pageKey()!==T.key){quit();tourCheck();return;}
  var st=T.steps[T.i],tgt=st.center?document.body:visibleEl(st.sel);
  if(!tgt){next();return;}
  var card=T.el.querySelector(".tour-card");
  card.classList.remove("in");
  card.querySelector(".tour-k").textContent=t(GUIDES[T.key].name)+" · "+t("{i} of {n}").replace("{i}",T.i+1).replace("{n}",T.steps.length);
  card.querySelector(".tour-h").textContent=t(st.h);
  card.querySelector(".tour-p").textContent=t(st.p);
  card.querySelector(".tour-tap").textContent=t(T.i===T.steps.length-1?"Tap anywhere to finish":"Tap anywhere for the next tip");
  if(st.center)window.scrollTo(0,0);
  else if(!st.fixed)tgt.scrollIntoView({block:"center",inline:"nearest"});
  /* After the scroll has landed. */
  setTimeout(function(){if(T)place();},st.fixed?20:260);}
function place(){
  var st=T.steps[T.i];
  if(st.center){placeCenter();return;}
  var tgt=visibleEl(st.sel);if(!tgt)return;
  T.el.querySelector(".tour-hole").classList.remove("off");
  var r=tgt.getBoundingClientRect(),vw=window.innerWidth,vh=window.innerHeight,pad=8;
  var hole=T.el.querySelector(".tour-hole"),card=T.el.querySelector(".tour-card"),arrow=card.querySelector(".tour-arrow");
  var rad=parseFloat(getComputedStyle(tgt).borderTopLeftRadius)||12;
  var hl=Math.max(6,r.left-pad),ht=Math.max(6,r.top-pad),hr=Math.min(vw-6,r.right+pad),hb=Math.min(vh-6,r.bottom+pad);
  hole.style.left=hl+"px";hole.style.top=ht+"px";hole.style.width=(hr-hl)+"px";hole.style.height=(hb-ht)+"px";
  hole.style.borderRadius=Math.min(rad+pad,(hb-ht)/2,28)+"px";
  var cw=Math.min(340,vw-32),ch;
  card.style.width=cw+"px";ch=card.offsetHeight;
  var below=vh-hb,above=ht,top,dir;
  if(below>=ch+30){top=hb+16;dir="up";}
  else if(above>=ch+30){top=ht-16-ch;dir="down";}
  else{top=Math.max(16,vh-ch-24);dir="none";}
  var cx=r.left+r.width/2,left=Math.max(16,Math.min(vw-16-cw,cx-cw/2));
  card.style.left=left+"px";card.style.top=top+"px";
  card.className="tour-card "+dir+" in";
  arrow.style.left=Math.max(22,Math.min(cw-40,cx-left-9))+"px";
  try{card.focus({preventScroll:true});}catch(e){}}
function end(){
  if(!T)return;
  var key=T.key;quit();
  finish(key);
  window.scrollTo(0,0);
  /* Another page's guide may be waiting where this one ended. */
  tourCheck();}
/* A step about the whole app: the screen dimmed, nothing lit, the card in the middle. */
function placeCenter(){
  var vw=window.innerWidth,vh=window.innerHeight,hole=T.el.querySelector(".tour-hole"),card=T.el.querySelector(".tour-card");
  hole.classList.add("off");hole.style.left=(vw/2)+"px";hole.style.top=(vh/2)+"px";hole.style.width="0px";hole.style.height="0px";
  var cw=Math.min(340,vw-32);card.style.width=cw+"px";
  card.style.left=((vw-cw)/2)+"px";card.style.top=Math.max(16,(vh-card.offsetHeight)/2)+"px";
  card.className="tour-card none in";
  try{card.focus({preventScroll:true});}catch(e){}}
/* Takes the guide off the screen. */
function quit(){
  if(!T)return;
  var el=T.el;T=null;
  window.removeEventListener("resize",onResize);
  window.removeEventListener("popstate",end);
  document.removeEventListener("keydown",onKey,true);
  document.body.classList.remove("touring");
  el.classList.remove("on");
  setTimeout(function(){if(el.parentNode)el.parentNode.removeChild(el);},260);}
function finish(key){
  S.prefs.toured=Object.assign({},S.prefs.toured||{});
  S.prefs.toured[key]=version(key);
  saveDB();}
/* Profile → Show the guide again. */
function tourReset(){S.prefs.toured={};saveDB();}

export {GUIDES, pageKey, tourCheck, tourReset};
