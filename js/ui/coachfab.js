/* Bunyan — the floating Coach
   The coach is a small round button near the bottom right of the ordinary screens, and
   it opens into a panel over whatever is on screen: the same conversation (S.chat), the
   same matcher and answers (js/ui/views/chat.js, js/coach/intent.js), nothing sent
   anywhere. The panel can go full height to read the conversation, and closing it puts
   you back exactly where you were: it lives in its own containers outside #app, so the
   screen under it is never rebuilt, and nothing in it touches the route.

   Where it shows is decided here, once (fabShown): wherever the dock is (owner, 28 Oct),
   so not over a live workout or run (the workout opens it from its ⋯ menu instead), a
   sheet, or while the keyboard is up.

   V.coach: null (closed), "compact" or "full". */
import {askable} from "./ask.js";
import {t} from "../i18n/dict.js";
import {isolateNums} from "../i18n/bidi.js";
import {S, saveDB, split} from "../state.js";
import {esc, num, today} from "../util.js";
import {headNow} from "../engine/head.js";
import {isTrainer, ledBy} from "../engine/role.js";
import {featOn, usesFood, usesTrain} from "../engine/feat.js";
import {loadFoods} from "../engine/nutrition.js";
import {planOn} from "../engine/dayplan.js";
import {eatenToday} from "../engine/formulas.js";
import {words} from "./coachwords.js";
import {addDays, weekStartOf} from "../engine/schedule.js";
import {V} from "./view.js";
import {glyph} from "./glyphs.js";
import {patch, replace} from "./patch.js";
import {chat, idleChat, loadChat} from "./chatload.js";

/* What to offer first, by where it was opened. Only questions the coach answers. */
var SUGGEST={train:["today","weights","tomorrow"],workout:["busy","weights","sore"],food:["rest","eat","protein"],
  profile:["track","strong","weight"],coach:["balance","track","plan"]};
/* In the first two days of a new week, last week's check-in comes first until read. */
function suggestFor(w){
  var n=today(),ws=weekStartOf(n),fresh=n<=addDays(ws,1)&&S.ckSeen!==ws&&(S.sessions||[]).length;
  var base=fresh?["week"].concat(SUGGEST[w].filter(function(x){return x!=="week";}).slice(0,2)):SUGGEST[w].slice();
  /* What is live today first (C-8): a workout planned and not done, food behind by the
     afternoon, each where it belongs. And nothing the lead contradicts: while a lighter
     week or a stress week leads, no "is my program balanced?" (it would point at more sets). */
  var out=[],add=function(x){if(out.indexOf(x)<0)out.push(x);},ld=null;try{ld=headNow().lead;}catch(e){ld=null;}
  try{var pl=planOn(split(),n);if((w==="train"||w==="coach")&&pl.day&&!pl.rest&&pl.kind!=="done"&&!S.active)add("today");}catch(e){}
  try{var g=S.goals||{},e=eatenToday(n);if((w==="food"||w==="train"||w==="coach")&&new Date().getHours()>=14&&num(g.kcal)&&e.kcal<num(g.kcal)*0.5)add("eat");}catch(e){}
  base.forEach(add);
  if(ld&&/^(deload|stress)$/.test(ld.source))out=out.filter(function(x){return x!=="balance";});
  return askable(out.slice(0,3));}
/* In a workout, about the exercise on screen (C-8, 2.9), each said as typed. */
var LIVEASK=[["This machine is taken","هذا الجهاز مشغول"],["This is too heavy","هذا ثقيل جدًا"],["Show me the form","أرني طريقة الأداء"],["Swap this exercise","استبدل هذا التمرين"]];
/* The lead (js/engine/head.js), as the chat's first line, with its one action: the same
   words and the same button as Training's lead line (views/train.js leadLine), so the
   chat never says something else than the page. */
function leadChat(){
  var s=null;try{s=headNow().lead;}catch(e){s=null;}
  if(!s||s.pri<20)return null;
  var b=function(attr,label){return '<button class="btn sm" '+attr+'>'+esc(label)+'</button>';};
  if(s.id==="deload-due")return {id:s.id,line:t("Time for a lighter week"),btn:b('data-deload="start"',t("Start a lighter week"))};
  if(s.source==="plancheck"&&s.src&&s.src.fix)return {id:s.id,line:s.src.title,btn:b('data-pcfix="'+esc(s.src.id)+'"',s.src.fix.label)};
  if(s.source==="coach"){var w=words(s.src);if(w)return {id:s.id,line:w[0],btn:b('data-cofix="'+esc(s.src.id)+'"',w[2])};}
  if(s.source==="stress")return {id:s.id,line:t(s.id==="stress-follow"?"How are you now?":"Kept light on purpose"),btn:b('data-tab="coach"',t("Open in Coach"))};
  if(s.source==="checkin")return {id:s.id,line:t("Your weekly check-in is ready"),btn:b('data-tab="coach"',t("Open in Coach"))};
  if(s.source==="monthly")return {id:s.id,line:t("Your monthly review is ready"),btn:b('data-tab="coach"',t("Open in Coach"))};
  if(s.title)return {id:s.id,line:s.title,btn:b('data-tab="'+esc(s.page||"coach")+'"',t("Open"))};
  return null;}
function where(){return S.active&&V.tab==="train"&&V.train!=="hub"?"workout":(SUGGEST[V.tab]?V.tab:"train");}

/* ---- where the launcher may sit ------------------------------------------------------ */
function fabShown(){
  if(!featOn("coach")&&!ledBy())return false;
  if(V.coach||V.sheet||V.chat)return false;
  /* The keyboard up hides it, as it hides the dock — but not the panel's own field's:
     closing while typing (a tap in the panel keeps the field's focus, bindPanel), the
     field goes with the panel. */
  if(typeof document!=="undefined"&&document.body.classList.contains("kb")){
    /* Asked of what has the focus now, not of the flag alone: closing the chat while typing takes the field away, and
       the flag falls a moment later, with nothing to draw the button again (owner, 26 Dec: it was gone until another page). */
    var ae=document.activeElement;if(ae&&ae.id!=="chatq"&&ae.matches("input,textarea,[contenteditable=true]"))return false;}
  /* Wherever the dock is, the coach is (owner, 28 Oct: "available anywhere the dock is
     available"): only a live workout or run puts the dock away (render.js body.focus),
     and there the workout's ⋯ menu opens the coach. */
  /* Nor during the first run's assessment, where the dock is away too (render.js). */
  if(V.assess&&!S.onboarded)return false;
  /* Nor over a question asked again later: it sat on the end of Next (owner, 22 Dec). The
     plan at the end has it. */
  if(V.assess&&document.querySelector("#app .as-nav"))return false;
  return !(V.tab==="train"&&!V.assess&&((!!S.active&&V.train!=="hub")||(!!S.run&&!S.active)));}

/* The coach's mark: a speech outline with the coach's whistle line, on the dock's grid. */
var MARK='<svg class="gl" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 5.5h16v10.5H11l-4.5 3.5V16H4z"/><path d="M8.5 10.75h7"/></svg>';

/* With a trainer who guides the plan, the app's coach does not talk (owner, 30 Dec: "since they are now a trainee under a
   personal trainer's watch, the coach chat should be turned off"): the same button writes to the trainer. */
function talkBtn(h){var nw=(h.log||[]).some(function(y){return !y.m&&!y.n&&y.a>(h.rdTo||0);});
  return '<button class="cfab'+(nw?' new':'')+'" type="button" data-team="chat:'+esc(h.id)+'" aria-label="'+esc(t(nw?"Chat with {x}, new message":"Chat with {x}").replace("{x}",h.to||t("your trainer")))+'">'+glyph("msg")+'</button>';}
/* On the trainees' pages it is the trainer's assistant (js/ui/trainer.js). */
function assists(){return V.tab==="profile"&&!!V.team&&/^(people|person)$/.test(V.team.p)&&isTrainer();}
function fabHtml(){
  var lb=!assists()&&ledBy();if(lb)return talkBtn(lb);
  return '<button class="cfab" type="button" '+(assists()?'data-sheet="tmasst" aria-label="'+esc(t("Trainer assistant")):'data-coachopen="1" aria-label="'+esc(t("Open Coach")))+'" aria-haspopup="dialog">'+(assists()?glyph("clipboard"):MARK)+'</button>';}

/* ---- the panel ------------------------------------------------------------------------ */
function panelHtml(){
  var c=chat(),full=V.coach==="full",log=c.chatShown();
  /* Every exchange is in the panel and scrolls, compact or full height: a new one is one
     more row and nothing before it is rebuilt (js/ui/patch.js keys them). Compact opens
     on the newest; full height is the same conversation, taller. */
  /* The veil is a button so a tap on it reaches the tap handler; it closes the panel and
     does nothing else. Not in the tab order: the panel's own ✕ is the control. */
  var h='<button class="cp-veil" type="button" tabindex="-1" data-coachclose="1" aria-hidden="true"></button>'
   +'<section class="cp'+(full?' full':'')+(log.length?' has-log':'')+'" role="dialog" aria-modal="true" aria-labelledby="cpT" tabindex="-1">'
   +'<header class="cp-h"><span class="cp-mark" aria-hidden="true">'+MARK+'</span>'
   +'<div class="cp-ht"><h2 id="cpT">'+esc(t("Coach"))+'</h2></div>'
   +(c.hasOlder()?'<button class="cp-ib" data-chathist="1" aria-label="'+esc(t("Review chat history"))+'">'+glyph("clock")+'</button>':'')
   +(full&&log.length?'<button class="cp-ib" data-chatclear="1" aria-label="'+esc(t("Clear"))+'">'+glyph("trash")+'</button>':'')
   +'<button class="cp-ib" data-coachsize="'+(full?'compact':'full')+'" aria-label="'+esc(t(full?"Smaller":"Show the whole conversation"))+'">'
   +(full?'<svg class="gl" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 4.5v5h-5M14.5 19.5v-5h5"/></svg>'
         :'<svg class="gl" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4.5h5.5V10M10 19.5H4.5V14"/></svg>')+'</button>'
   +'<button class="cp-ib" data-coachclose="1" aria-label="'+esc(t("Close"))+'">'+glyph("close")+'</button></header>'
   +'<div class="cp-b" id="cpB" role="log" aria-live="polite">';
  /* Not in a workout: there the suggestions are about the exercise, and a plan fix waits. */
  var ld=log.length||where()==="workout"?null:leadChat();
  if(ld)h+='<div class="cp-lead" data-lead="'+esc(ld.id)+'"><p class="cp-hi">'+esc(ld.line)+'</p>'+ld.btn+'</div>';
  else if(!log.length)h+='<p class="cp-hi">'+esc(t(!usesFood()?"Ask about training, recovery or progress":!usesTrain()?"Ask about food, your weight or progress":"Ask about training, food or progress"))+'</p>';
  else{
    log.forEach(function(m,i){h+=c.bubble(m,c.liveAt(log,i),i<log.length-1);});}
  /* What to ask: for where it was opened, then, after an answer, what follows from it,
     in the conversation's language. */
  var last=log[log.length-1];
  if(last)h+=c.askNext(last,log.length);
  else if(where()==="workout")h+='<div class="cp-sug">'+LIVEASK.map(function(x){var ar=S.prefs&&S.prefs.lang==="ar";
    return '<button class="cp-chip" data-chatsay="'+esc(ar?x[1]:x[0])+'">'+esc(ar?x[1]:t(x[0]))+'</button>';}).join("")+'</div>';
  else h+='<div class="cp-sug rows">'+suggestFor(where()).map(c.openRow).join("")+'</div>'
    +'<p class="cp-priv">'+glyph("lock")+'<span>'+esc(t("From your log, worked out on this phone"))+'</span></p>';
  h+='</div><div id="chatread" class="rd" aria-live="polite" hidden></div><div class="cp-f"><input id="chatq" type="text" enterkeyhint="send" autocomplete="off" maxlength="300" placeholder="'
   +esc(t("Tell the coach what you need"))+'" aria-label="'+esc(t("Tell the coach what you need"))+'">'
   +'<button class="cp-send" data-chatsend="1" aria-label="'+esc(t("Ask"))+'">'+glyph("send")+'</button></div></section>';
  return h;}

/* ---- keeping the containers in step ---------------------------------------------------- */
var lastMode=null,lastFab=null,openKey="",held=false;
function routeKey(){return [V.tab,V.train,V.tplan,V.fplan,V.dayId,V.previewId,V.meal,V.smeal,V.pslot,V.pimport,V.phist].join("|");}
function syncCoach(){
  var fab=document.getElementById("cfab"),pan=document.getElementById("cpanel");
  if(!fab||!pan)return;
  var rtl=S.prefs&&S.prefs.lang==="ar";
  /* An answer's button that goes somewhere (another screen, a sheet, the assessment)
     is the person leaving the conversation: the panel steps aside for it. Decided
     first, so the launcher comes back in the same render: decided after, the dock was
     left without it until something else redrew the screen. */
  if(V.coach&&lastMode&&!held&&(V.sheet||V.assess||routeKey()!==openKey))V.coach=null;
  var show=fabShown();
  var lb=ledBy(),kind=show?assists()?"t":lb?fabHtml():"c":"";if(kind!==lastFab){fab.innerHTML=show?fabHtml():"";lastFab=kind;}
  /* Its place beside the dock is kept while a sheet or the chat is over the page: giving it back moved the dock under it. */
  document.body.classList.toggle("cfab-on",show||((featOn("coach")||!!lb)&&!!(V.sheet||V.coach)));
  var mode=V.coach||null;
  if(!mode){if(pan.firstChild&&!pan.classList.contains("closing"))pan.textContent="";lastMode=null;pan.hidden=true;return;}
  /* The chat loads on demand (js/ui/chatload.js): opened before it is in, the panel
     waits for it, once, and opens as it always does. */
  if(!chat()){loadChat().then(syncCoach);return;}
  pan.hidden=false;
  var html=panelHtml();if(rtl)html=isolateNums(html);
  var opening=lastMode===null,resized=lastMode&&lastMode!==mode;
  /* A day-old conversation is gone when the panel opens (what the person asked the coach
     to remember is kept apart, in S.context). */
  if(opening){openKey=routeKey();if(chat().pruneChat()){saveDB();html=panelHtml();if(rtl)html=isolateNums(html);}}
  /* Smaller or bigger: the panel grows or shrinks from where it was to where it is
     going (measured before and after, then played back), rather than jumping and
     fading in. With the keyboard up or not, it is the same two boxes. */
  /* The first exchange takes the compact box from the welcome's height to the
     conversation's: that one change glides too (flip), rather than jumping. */
  var cp0=pan.querySelector(".cp"),grow=!opening&&!resized&&cp0&&!cp0.classList.contains("has-log")&&chat().chatShown().length>0;
  var was=(resized||grow)&&cp0,r0=was?was.getBoundingClientRect():null;
  /* Typing when it is resized: the field, what is in it and the keyboard stay (owner,
     28 Oct: maximised with the keyboard up, the rebuild dropped the keyboard halfway
     through the box's glide, and the two fought). Within the tap, so iOS keeps it up. */
  var q0=resized&&document.activeElement&&document.activeElement.id==="chatq"?document.activeElement:null;
  var typed=q0?{v:q0.value,s:q0.selectionStart,e:q0.selectionEnd}:null;
  /* Bigger or smaller is the same panel changed in place, not rebuilt: the field is the
     same element, so with the keyboard up it stays up the whole way and the box grows
     from where it sits above the keyboard (owner, 28 Oct). */
  if(opening)replace(pan,html);else patch(pan,html);
  pan.classList.toggle("opening",opening);
  if(r0)flip(pan.querySelector(".cp"),r0,resized&&slowGrow);
  slowGrow=false;
  pan.classList.remove("resized");
  lastMode=mode;
  if(opening||resized){
    var box=pan.querySelector(".cp"),q1=typed&&document.getElementById("chatq");
    if(q1){q1.value=typed.v;try{q1.focus({preventScroll:true});q1.setSelectionRange(typed.s,typed.e);}catch(e){}}
    else if(box)try{box.focus({preventScroll:true});}catch(e){}
    toEnd();}}
/* The box itself moves: its edges glide from the old rectangle to the new one, and the
   conversation inside stays in view the whole way, reflowing as it goes (owner, 27 Oct:
   the old way scaled a picture of the box and faded what was in it out and back, which
   flashed dark). */
var MORPH=["position","left","top","width","height","max-width","max-height","margin","transition"];
/* slow: the panel opening by itself as the keyboard comes up (bindPanel) takes the
   calendar's slower, even pace: nothing was tapped, so nothing should snap. */
function flip(box,r0,slow){
  if(!box||document.body.classList.contains("noanim")||document.documentElement.classList.contains("reduced"))return;
  /* Where it is going, not the first step of its own glide there. */
  box.style.transition="none";
  var r1=box.getBoundingClientRect();if(!r1.width||!r1.height){box.style.removeProperty("transition");return;}
  var set=function(r){box.style.left=r.left+"px";box.style.top=r.top+"px";box.style.width=r.width+"px";box.style.height=r.height+"px";};
  box.style.transition="none";box.style.position="fixed";box.style.margin="0";box.style.maxWidth="none";box.style.maxHeight="none";
  /* By itself, only its top and bottom move: its sides are at their place from the start, so the conversation is
     not laid out again on every frame. */
  set(slow?{left:r1.left,top:r0.top,width:r1.width,height:r0.height}:r0);box.getBoundingClientRect();
  var d=slow===2?"var(--m-kb) var(--e-ios)":slow?"var(--m-cal) var(--e-cal)":"var(--m-panel) var(--e-ios)";
  box.style.transition="left "+d+",top "+d+",width "+d+",height "+d;
  set(r1);
  var t=setTimeout(done,slow?900:560);
  function done(){clearTimeout(t);box.removeEventListener("transitionend",end);MORPH.forEach(function(k){box.style.removeProperty(k);});}
  function end(e){if(e.target===box&&e.propertyName==="height")done();}
  box.addEventListener("transitionend",end);}
/* Where an exchange sits in the conversation, by layout, not by what is on screen: the
   panel scales in from the launcher as it opens, and a measure taken then is a fraction
   of the real one (owner, 27 Oct: it opened scrolled up, not on the newest message). */
function offIn(el,b){var y=0;while(el&&el!==b){y+=el.offsetTop;el=el.offsetParent;}return y;}
/* The newest exchange in view, from its top: the question and the start of the answer,
   never the end of a long answer with its first lines scrolled away. */
function toEnd(){
  requestAnimationFrame(function(){
    var b=document.getElementById("cpB");if(!b)return;
    var xs=b.querySelectorAll(".chat-x"),x=xs[xs.length-1];
    if(!x){b.scrollTop=0;return;}
    b.scrollTop=Math.max(0,offIn(x,b)-12);});}
/* A change the coach makes on the person's behalf runs the screen's own code, which
   may move the screen behind (a food logged opens Food): the panel stays over it, and
   what is behind it now is where closing it returns to. */
function holdCoach(fn){
  held=true;
  try{return fn();}finally{held=false;openKey=routeKey();}}
/* Closing plays the panel back into the launcher, then lets go; focus returns to it. */
function closeCoach(render){
  var pan=document.getElementById("cpanel");
  V.coach=null;
  var reduced=document.documentElement.classList.contains("reduced")||document.body.classList.contains("noanim");
  /* The keyboard goes as the panel does, not after it. */
  var q=document.activeElement;if(q&&q.id==="chatq")q.blur();
  if(!pan||!pan.firstChild||reduced){render();focusFab();return;}
  pan.classList.add("closing");
  setTimeout(function(){pan.classList.remove("closing");pan.textContent="";render();focusFab();},340);}
/* While typing, a tap on a button in the panel (send, a suggestion, an answer's button,
   bigger or smaller, close) does not take the focus from the field: the keyboard stays
   and nothing moves under the finger before the tap lands, as in a messaging app. A tap
   that closes the panel takes the field with it, and the keyboard goes then. */
/* The field tapped in the small panel on a phone (owner, 28 Oct: "when chat is minimized
   and I open the keyboard, make chat automatically maximize with slow animation so the
   user can see the chat"): once the keyboard is up, the panel grows to the whole
   conversation above it, slowly, the field and the keyboard staying where they are.
   Where the keyboard's height is known ahead (view.js kbPredict, an iPhone) the panel takes its place above it at once,
   in one movement with it (owner, 26 Dec: it went down, waited, went up and then grew); elsewhere it waits for the
   keyboard first, which keeps the two from moving the panel at once. grow is
   app.js's: V.coach to "full" and a render. */
var GROW_AFTER=480,slowGrow=false,growT=0;
function touchPhone(){try{return matchMedia("(pointer: coarse)").matches;}catch(e){return false;}}
function bindPanel(grow){
  var pan=document.getElementById("cpanel");if(!pan)return;
  /* The coach off (Simple mode): nothing of it loaded ahead of time. */
  if(featOn("coach"))idleChat();
  /* The food list and its search, for whoever logs food: ready before Add food is opened (5.14). */
  if(usesFood())setTimeout(function(){(window.requestIdleCallback||setTimeout)(function(){loadFoods(function(){});});},6000);
  /* On the window, so it hears the focus last, in the same moment: by then the keyboard's place is set (keyboard.js), and
     no frame is drawn between that and the panel's own move (it dipped for one on a slow machine). */
  window.addEventListener("focusin",function(e){
    if(!grow||!e.target||e.target.id!=="chatq"||V.coach!=="compact"||!touchPhone())return;
    clearTimeout(growT);
    if(!chat())return;
    var sent0=chat().chatShown().length;
    if(parseFloat(document.documentElement.style.getPropertyValue("--kbh"))>120)up(2);else growT=setTimeout(up,GROW_AFTER);
    function up(k){
      var q=document.getElementById("chatq");
      if(V.coach!=="compact"||!q||document.activeElement!==q)return;
      /* Sent already, before the keyboard was even up: the answer is the thing to see,
         and the panel stays as it is under it. */
      if(chat().chatShown().length!==sent0)return;
      /* Already sent: the message is flying into the conversation, or the answer is on
         its way. The panel does not move under it. */
      if(document.querySelector("#cpanel .chat-ghost,#cpanel .chat-typing,.chat-ghost"))return;
      slowGrow=k===2?2:true;grow();}});
  pan.addEventListener("mousedown",function(e){
    var b=e.target&&e.target.closest&&e.target.closest("button");
    if(!b)return;
    if(document.activeElement&&document.activeElement.id==="chatq")e.preventDefault();});}
function focusFab(){var b=document.querySelector("#cfab .cfab");if(b)try{b.focus({preventScroll:true});}catch(e){}}

export {bindPanel, closeCoach, fabShown, holdCoach, suggestFor, syncCoach, toEnd};
