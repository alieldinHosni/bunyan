/* Bunyan — the smart coach, in the app (owner, 27 Oct)
   The on-device model (js/engine/llm.js) as a setting and as a voice in the chat.

   Off unless the person switches it on in Settings → Smart coach, which says what it
   costs (the download, recent phones only, battery) before anything is fetched. Once on,
   the model loads in the background when the app opens; until it is ready, and on a phone
   that cannot run it, the coach answers as it always has.

   What it answers: only what the rule-based coach could not (chat.js marks such a message
   pending). The rules still decide everything they recognise — requests, logging, the
   textbook's answers, the hard limits — so the model never stands between the person and
   a change. Its words are grounded on a snapshot of the person's own log and the textbook
   notes the question reaches (js/engine/smart.js), shown as written by the model, and a
   change it suggests is a button that sends the request through the app's own parser. */
import {ask as llmAsk, free, installed, load, modelId, MODELS, ready, remove, support} from "../engine/llm.js";
import {goalOf} from "../data/goals.js";
import {featOn} from "../engine/feat.js";
import {lastWeight, avg7} from "../engine/formulas.js";
import {bodyFat} from "../engine/stats.js";
import {planOn} from "../engine/dayplan.js";
import {commandOf} from "../coach/commands.js";
import {intentOf, ACTION_IDS} from "../coach/intent.js";
import {classify as safetyOf} from "../coach/safety.js";
import {t} from "../i18n/dict.js";
import {exName, planName} from "../i18n/exnames.js";
import {curProfile, S, saveDB, split} from "../state.js";
import {fmtW} from "../units.js";
import {esc, today} from "../util.js";
import {V} from "./view.js";

/* V.smart: {st, p, why, size, f16}. st: "off", "checking", "unsupported", "loading",
   "ready", "error". */
function state(){if(!V.smart)V.smart={st:"off",p:0,why:"",size:(S.prefs.smart&&S.prefs.smart.size)||"small",f16:false};return V.smart;}
function on(){return !!(S.prefs&&S.prefs.smart&&S.prefs.smart.on);}
function isReady(){return on()&&featOn("coach")&&ready()&&state().st==="ready";}

/* ---- the crash guard (owner, 19 Nov: "How are you?", and the app kept restarting) -----
   The model needs a lot of memory. When the phone runs short it closes the app, and the
   load at boot ran the model again on every restart. So before the model loads or
   answers, a mark is saved (saveDB writes at once); it is cleared when that finishes,
   however it finishes. A mark still there at boot means the phone closed the app part
   way: the smart coach is paused, not loaded again, and an answer it was writing is
   settled. The coach answers as it always has; Settings → Smart coach says what happened
   and has Try again. */
function busy(what){S.prefs.smart=Object.assign({},S.prefs.smart||{},{busy:what?{what:what,at:Date.now()}:null});saveDB();}
function paused(){return !!(S.prefs.smart&&S.prefs.smart.paused);}

var listeners=[];
function changed(){listeners.forEach(function(f){try{f();}catch(e){}});}
function onChange(f){listeners.push(f);}

/* Switch on (and download if need be), from the setting's button; or, at boot, load what
   is already on the phone. */
function start(size,fromBoot){
  var st=state();st.size=size||st.size||"small";st.st="checking";st.p=0;
  if(S.prefs.smart&&S.prefs.smart.paused){S.prefs.smart.paused=false;saveDB();}
  changed();
  return support().then(function(s){
    if(!featOn("coach")){st.st="off";changed();return false;}
    if(!s.ok){st.st="unsupported";st.why=s.why;changed();return false;}
    st.f16=s.f16;var id=modelId(st.size,s.f16);
    return (fromBoot?installed(id):Promise.resolve(true)).then(function(have){
      if(!have){st.st="off";changed();return false;}
      st.st="loading";busy("load");changed();
      return load(id,function(p){st.p=p;changed();}).then(function(){
        st.st="ready";st.p=1;
        S.prefs.smart={on:true,size:st.size};saveDB();changed();return true;});});
  }).catch(function(e){busy(null);st.st="error";st.why=String(e&&e.message||e).slice(0,140);changed();return false;});}
function stop(){
  var st=state();
  return remove().then(function(){S.prefs.smart={on:false,size:st.size};st.st="off";st.p=0;saveDB();changed();});}
/* At boot: a coach switched on before loads quietly from what is already downloaded. */
/* Simple mode: out of memory, the download and the choice kept. */
function sleep(){if(on()){free();state().st="off";changed();}}
function boot(){
  if(!on()||!featOn("coach"))return;
  if(S.prefs.smart.busy){
    S.prefs.smart.paused=true;S.prefs.smart.busy=null;
    (S.chat||[]).forEach(function(m){if(m&&m.pending){m.pending=false;
      m.b=[{p:t("The phone closed the app while the smart coach was answering, so it is paused. Ask me another way, or turn it back on in Settings → Smart coach.")}];m.acts=[];}});
    saveDB();}
  if(paused()){state().st="paused";changed();return;}
  setTimeout(function(){start(S.prefs.smart.size,true);},1500);}

/* ---- what the model is told about the person ---------------------------------------- */
function snapshot(){
  var p=S.profile||{},g=S.goals||{},out={name:(curProfile()||{}).name||""};
  out.goal=t(goalOf(p.goal).label);
  if(g.kcal)out.targets=g.kcal+" kcal, "+(g.p||0)+" g protein, "+(g.c||0)+" g carbs, "+(g.f||0)+" g fat a day";
  try{var sp0=split(),WD=["","Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
    if(sp0)out.program=planName(sp0.name||"")+", "+(sp0.schedule==="week"?"by weekday":"in rotation")+": "+sp0.days.map(function(d){
      return planName(d.name)+(sp0.schedule==="week"&&(d.wd||[]).length?" ("+d.wd.map(function(n){return WD[n];}).join(", ")+")":"")+" "+d.ex.length+" exercises";}).join("; ");}catch(e){}
  try{var sp=split(),pl=sp&&planOn(sp,today());
    if(pl)out.today=pl.kind==="done"?"trained today ("+planName(pl.name||"")+")":pl.rest?"rest day":pl.day?planName(pl.day.name)+": "+pl.day.ex.map(function(e){return exName(e.name)+" "+e.sets+"×"+e.lo+"-"+e.hi;}).join(", "):"";}catch(e){}
  if(S.active){var a=S.active,e=a.entries[V.logIdx||0];
    if(e)out.workout=planName(a.dayName)+", now "+exName(e.name)+" ("+e.sets.length+" sets logged"+(e.sets.length?", last "+fmtW(e.sets[e.sets.length-1].w)+" × "+e.sets[e.sets.length-1].r:"")+")";}
  var w=lastWeight();if(w){var a7=avg7();out.body=fmtW(w)+(a7?", 7-day average "+fmtW(a7):"")+(p.height?", height "+p.height+" cm":"")+(p.age?", age "+p.age:"");}
  try{var bf=bodyFat();if(bf&&bf.bf!=null)out.inbody="body fat "+bf.bf+"%"+(bf.lean!=null?", lean mass "+fmtW(bf.lean):"");}catch(e){}
  out.recent=(S.sessions||[]).slice(0,3).map(function(s){
    return s.date+" "+planName(s.dayName||"")+": "+(s.entries||[]).slice(0,4).map(function(e){
      var top=(e.sets||[]).filter(function(x){return !x.wu;}).sort(function(a,b){return (b.w||0)-(a.w||0);})[0];
      return exName(e.name)+(top?" "+fmtW(top.w)+"×"+top.r:"");}).join(", ");});
  out.facts=((S.context&&S.context.items)||[]).map(function(x){return x.text;}).slice(0,8);
  return out;}

/* What turns a question and the notes into the model's prompt, and checks its answer
   (js/engine/smart.js), with the textbook notes it searches: loaded the first time the
   model answers, not when the app starts (road map step 3: a lighter start). It is in
   the service worker's release like every module, so it loads offline too. */
var SM=null;
function smartLib(){return SM?Promise.resolve(SM):import("../engine/smart.js").then(function(m){SM=m;return m;});}

/* ---- an answer, written into its row as it comes ------------------------------------ */
function rowOf(m){return document.querySelector('.chat-x[data-k="x'+m.at+'"] .chat-lead');}
/* The coach's own answer, as the words a rewrite starts from: its paragraphs, not its
   lists, notes or buttons. */
function proseOf(m){return (m&&Array.isArray(m.b)?m.b:[]).filter(function(x){return x&&x.p&&!x.if;}).map(function(x){return String(x.p);}).join("\n").slice(0,700);}
/* "Say it another way" (docs/COACH-AGENT.md 2.10, C-9): the model rewords the coach's
   answer, its figures locked (js/engine/smart.js unlockReword). Nothing is written into
   the row as it comes, since a rewrite is checked whole before anything is shown; one
   that is refused is said so, and the coach's answer above stands as it was. */
function runReword(m,save,paint){
  var src=(S.chat||[]).filter(function(x){return x&&String(x.at)===String(m.re);})[0],text=proseOf(src);
  var fail=function(){m.pending=false;m.b=[{p:t("The smart coach couldn't put that another way without changing a figure, so the coach's answer above stands.")}];m.acts=[];save();paint();};
  if(!text||safetyOf(m.qq||m.q).cls||src.safety){fail();return;}
  smartLib().then(function(L){
  var R=L.rewordMessages(text,m.lang==="ar"?"ar":"en");
  busy("answer");
  var done=false,give=setTimeout(function(){if(done)return;done=true;busy(null);fail();},60000);
  llmAsk(R.msgs,null).then(function(full){
    if(done)return;done=true;clearTimeout(give);busy(null);
    var out=L.unlockReword(full,R.lock,text);if(!out){fail();return;}
    m.pending=false;m.b=[{p:out},{n:t("Put another way by the model on this phone. The figures are the coach's own, unchanged.")}];m.acts=[];save();paint();
  },function(){if(done)return;done=true;clearTimeout(give);busy(null);fail();});
  },fail);}
function run(m,save,paint){
  if(!m||!m.pending)return;
  if(m.re){runReword(m,save,paint);return;}
  /* A red flag (js/coach/safety.js) never reaches the model: its answer is the coach's
     fixed text. The row the model would have written is taken away. */
  if(safetyOf(m.qq||m.q).cls){S.chat=(S.chat||[]).filter(function(x){return x!==m;});save();paint();return;}
  /* Nor does one said earlier, as the conversation it is given. */
  var prev=(S.chat||[]).filter(function(x){return x&&x!==m&&x.q&&Array.isArray(x.b)&&x.b[0]&&x.b[0].p&&!x.safety&&!safetyOf(x.qq||x.q).cls;}).slice(-2)
    .map(function(x){return {q:x.qq||x.q,a:x.b[0].p};});
  smartLib().then(function(L){
  var msgs=L.buildMessages(m.qq||m.q,snapshot(),m.lang==="ar"?"ar":"en",prev);
  /* No answer within a minute (the model stalled, or the phone put it to sleep): said so,
     never "Thinking…" for good (owner, 19 Nov). A late answer is dropped. */
  busy("answer");
  var done=false,give=setTimeout(function(){if(done)return;done=true;busy(null);m.pending=false;
    m.b=[{p:t("The smart coach couldn't answer that one. Ask me another way, or try again.")}];
    m.acts=[{l:t("What can I ask?"),a:{"data-chatq":"help"}}];save();paint();},60000);
  /* Written as it comes, until a figure appears: from there it waits for the check. */
  llmAsk(msgs,function(txt){if(done)return;var el=rowOf(m),s=L.readReply(txt).text;if(el&&!/[0-9\u0660-\u0669]/.test(s))el.textContent=s||"…";}).then(function(full){
    if(done)return;done=true;clearTimeout(give);busy(null);
    var r=L.readReply(full);
    /* A figure of its own (one the person's log, the notes and the app's text do not
       hold) is not shown: the model never states a number (2.10). */
    if(r.text&&!L.grounded(r.text,msgs)){m.pending=false;m.b=[{p:t("The smart coach's answer had a figure I can't check against your log or the training notes, so I've left it out. Ask me another way, or try again.")}];
      m.acts=[{l:t("What can I ask?"),a:{"data-chatq":"help"}}];save();paint();return;}
    m.pending=false;m.b=[{p:r.text||t("I don't have that. Ask me about your training, food or progress.")},
      {n:t("Written by the model on this phone, from your log and the training notes. It can be wrong: check a figure against your plan before you act on it.")}];
    m.acts=[];
    /* A change it suggests: a button that sends the request through the app's own
       parser, which shows it and asks before anything changes. Only one the parser knows. */
    if(r.act){var known=false;try{known=!!commandOf(r.act,S.prefs.unit)||ACTION_IDS.indexOf(intentOf(r.act).id)>=0;}catch(e){}
      if(known)m.acts.push({l:r.act.charAt(0).toUpperCase()+r.act.slice(1),a:{"data-chatsay":r.act}});}
    save();paint();
  },function(){if(done)return;done=true;clearTimeout(give);busy(null);m.pending=false;m.b=[{p:t("The smart coach couldn't answer just now. Ask me another way, or try again in a moment.")}];save();paint();});
  },function(){m.pending=false;m.b=[{p:t("The smart coach couldn't answer just now. Ask me another way, or try again in a moment.")}];save();paint();});}

/* ---- the setting -------------------------------------------------------------------- */
function sheet(){
  var st=state(),sz=st.size||"small",h='<h2>'+esc(t("Smart coach"))+'</h2>'
   +'<p class="tiny">'+esc(t("A language model that runs on this phone, so the coach understands questions it has no rule for. It answers from your own log and the training notes, and nothing you type leaves the phone."))+'</p>'
   +'<div class="sg-card smc"><p>'+esc(t("It is a download of its own, works on recent iPhones (iOS 26) and other phones with WebGPU, and is slower and heavier on the battery than the rest of the app. Turn it off any time and the download is removed."))+'</p></div>';
  if(st.st==="unsupported")return h+'<p class="smc-st bad" role="status">'+esc(t(st.why==="nogpu"?"This browser can't run it: it has no WebGPU. On iPhone it needs iOS 26 or later.":"This phone's GPU isn't available to the browser, so it can't run here."))+'</p>';
  if(st.st==="loading"||st.st==="checking")return h+'<div class="smc-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(st.p*100)+'"><i style="width:'+Math.round(st.p*100)+'%"></i></div>'
    +'<p class="smc-st" role="status"><span class="num">'+Math.round(st.p*100)+'%</span> · '+esc(t("Downloading and loading the model. Keep the app open; the coach answers as usual meanwhile."))+'</p>';
  if(st.st==="paused")return h+'<p class="smc-st bad" role="alert">'+esc(t("Paused: the phone closed the app while the smart coach was working, most likely short of memory. The coach answers as it always has meanwhile."))+'</p>'
    +'<button class="btn" data-smarton="1">'+esc(t("Try again"))+'</button>'
    +'<button class="btn danger" data-smartoff="1">'+esc(t("Turn off and remove the download"))+'</button>';
  if(st.st==="ready")return h+'<p class="smc-st ok" role="status">✓ '+esc(t(sz==="better"?"On: the better model is ready.":"On: the small model is ready."))+'</p>'
    +'<button class="btn danger" data-smartoff="1">'+esc(t("Turn off and remove the download"))+'</button>';
  h+='<div class="smc-pick" role="radiogroup" aria-label="'+esc(t("Model size"))+'">'
    +[["small","Small",MODELS.small.gb,"Quicker, lighter: most questions."],["better","Better",MODELS.better.gb,"Understands more, for phones with 8 GB of memory."]].map(function(o){
      return '<button class="'+(sz===o[0]?'on':'')+'" data-smartsize="'+o[0]+'" role="radio" aria-checked="'+(sz===o[0])+'"><b>'+esc(t(o[1]))+'</b>'
        +'<span>'+esc(t("About {n} GB").replace("{n}",o[2]))+' · '+esc(t(o[3]))+'</span></button>';}).join("")+'</div>'
    +(st.st==="error"?'<p class="smc-st bad" role="alert">'+esc(t("It didn't load. Check the connection and that there is free space, then try again."))+'</p>':'')
    +'<button class="btn" data-smarton="1">'+esc(t("Download and turn on"))+'</button>';
  return h;}

export {boot, sleep, isReady, onChange, proseOf, run, sheet, snapshot, start, state, stop};
