/* Bunyan — the pages of someone who helps you, and of the people you help (4.80)
   The rules and the messages are js/engine/team.js. V.team says which page: {p}
     mine     who can see my progress, sending an update, stopping
     people   the people I help
     person   one of them: this week, what is worth a look, weight, workouts, food, plan
     adjust   what I suggest for them
     paste    a message they sent, read
     changes  what my coach suggests, was and now, taken or not
   Loaded when one of them opens (views/profile.js), with its taps. */
import {t, tl} from "../i18n/dict.js";
import {CUR, S, addProgram, curProfile, dataRev, makeProgram, saveDB} from "../state.js";
import {esc, fmtN, num, r1, shortd, today, uid} from "../util.js";
import {fmtW} from "../units.js";
import {exName, planName} from "../i18n/exnames.js";
import {foodName, loadFoods} from "../engine/nutrition.js";
import {GOALS, GOAL_ORDER, goalOf} from "../data/goals.js";
import {EXDB, LIB, addMine, exIdOf} from "../data/exercises.js";
import {packPlan, planSummary} from "../engine/planshare.js";
import {mealSlots} from "../engine/meals.js";
import {rebase} from "../engine/drift.js";
import {cleanChanges, cleanUpdate, daysApart, newPair, nowOf, packChanges, packUpdate, seal, unseal, weekOf, weigh} from "../engine/team.js";
import {whyNoCut} from "../data/goals.js";
import {who} from "../engine/formulas.js";
import {WHOCUT} from "../engine/conditions.js";
import {backArrow, goBack, pushNav} from "./nav.js";
import {glyph} from "./glyphs.js";
import {goBtn, fi} from "./plate.js";
import {hb} from "./haptic.js";
import {toast, V} from "./view.js";
import {render} from "./render.js";
import {askConfirm, ACT} from "./actions.js";
import {has, key} from "./handlers/registry.js";

function helpers(){return Array.isArray(S.helpers)?S.helpers:(S.helpers=[]);}
function people(){return Array.isArray(S.people)?S.people:(S.people=[]);}
function byId(l,id){return l.filter(function(x){return x.id===id;})[0]||null;}
function fill(s,o){Object.keys(o||{}).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
/* Was and now, pointing the way the line is read. */
function ARR(){return S.prefs.lang==="ar"?" ← ":" → ";}
function n(x){return '<span class="num">'+esc(x)+'</span>';}
function ago(d){var k=daysApart(d,today());return k<=0?t("today"):k===1?t("yesterday"):fill(t("{n} days ago"),{n:k});}
function dayOfAt(at){var d=new Date(at);return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2);}
function top(title,sub){return '<div class="dhead fs-top">'+backArrow()+'<div class="fs-top-t"><h1 class="dhead-t">'+esc(title)+'</h1>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</div><i></i></div>';}
function sw(attr,on,name,sub){return '<button class="srow" '+attr+' role="switch" aria-checked="'+on+'"><span class="srow-t"><span class="srow-n">'+esc(name)+'</span>'+(sub?'<span class="srow-s">'+esc(sub)+'</span>':'')+'</span><span class="tgl'+(on?' on':'')+'" aria-hidden="true"><i></i></span></button>';}
function face(name){return '<span class="tm-f" aria-hidden="true">'+esc((String(name||"?").trim().charAt(0)||"?").toUpperCase())+'</span>';}
var SEEN={train:["Workouts","Your goal, your program and the last four weeks"],food:["Food","What you ate, your goal, targets and meal plan"],weight:["Weight","Your weigh-ins of the last three months"]};

/* The message is sealed before the button is tapped: the phone's share sheet only opens inside the tap.
   One made before something was logged, a switch was changed or the day turned is made again. */
var READY={};
function stamp(h){return [dataRev(),today(),h.see.join(),!!h.may].join("|");}
function prepare(h){
  var k=stamp(h),r=READY[h.id];if(r&&r.k===k)return;r=READY[h.id]={k:k,text:""};
  updateText(h).then(function(x){r.text=x;},function(){if(READY[h.id]===r)delete READY[h.id];});}
var FAILED="That didn't work on this phone. Update the phone's software and try again.";
/* → Promise of whether it went: closing the share sheet is not sending. Where the phone has none, or
   refuses, it is copied. */
function shareIt(x){
  var copy=function(){return navigator.clipboard.writeText(x).then(function(){toast(t("Copied. Paste it in WhatsApp."));return true;},function(){toast(t(FAILED));return false;});};
  if(!navigator.share)try{return copy();}catch(e){return Promise.resolve(false);}
  return navigator.share({text:x}).then(function(){return true;},function(e){if(e&&e.name==="AbortError")return false;try{return copy();}catch(z){return false;}});}
/* The pair goes with every update, so a coach with a new phone, or who let them go, is not locked out. */
function updateText(h){
  return seal(packUpdate(h.see,h.may),h,true).then(function(c){
    return t("My Bunyan update.")+" "+t("In Bunyan: Profile, People I help, Paste their message.")+"\n\n"+c;});}

/* ---- mine ---------------------------------------------------------------------------------- */
function unnamed(){var x=curProfile().name;return !x||x==="Me";}
function vMine(){
  var l=helpers(),d=V.team;
  if(l.length&&!d.add){
    var h='<div class="fs tm">'+top(t("My coach"));
    l.forEach(function(x){
      prepare(x);
      h+='<section class="tm-c"><div class="tm-h">'+face(x.to)+'<span><b>'+esc(x.to||t("My coach"))+'</b><small>'+esc(x.sentAt?fill(t("Last sent {d}"),{d:ago(dayOfAt(x.sentAt))}):t("Nothing sent yet"))+'</small></span></div>'
       +goBtn('data-tmsend="'+esc(x.id)+'"',esc(t("Send an update")),"up")
       +'<button class="btn g tm-b" data-tmpaste="1">'+esc(t("Read what they sent"))+'</button>'
       +'<h2 class="fs-ih">'+esc(fill(t("{x} can see"),{x:x.to||t("Your coach")}))+'</h2><div class="sg-list tm-l">'
       +["train","food","weight"].map(function(k){return sw('data-tmsee="'+esc(x.id)+'|'+k+'"',x.see.indexOf(k)>=0,t(SEEN[k][0]),t(SEEN[k][1]));}).join("")
       +sw('data-tmmay="'+esc(x.id)+'"',!!x.may,t("They can suggest changes"),t("Nothing changes until you say yes"))+'</div>'
       +(x.hist&&x.hist.length?'<h2 class="fs-ih">'+esc(t("What you accepted"))+'</h2><div class="tm-r">'+x.hist.slice(0,6).map(function(y){return '<p><b>'+esc(shortd(y.d))+'</b><span>'+y.l.map(lineSaid).join("<br>")+'</span></p>';}).join("")+'</div>':'')
       +'<button class="tlink d fs-alt" data-tmstop="'+esc(x.id)+'">'+esc(fill(t("Stop sharing with {x}"),{x:x.to||t("your coach")}))+'</button></section>';});
    return h+'<p class="tm-n">'+esc(t(NEVER))+'</p><button class="tlink fs-alt" data-tmadd="1">'+esc(t("Share with someone else too"))+'</button></div>';}
  var f=d.f=d.f||{see:["train","food","weight"],may:true};
  return '<div class="fs tm">'+top(t("Share with a coach"))
   +'<div class="tm-hero" aria-hidden="true">'+glyph("people")+'</div><p class="tm-lead">'+esc(t("A coach, or someone in your family, can follow how you are doing and help with your plan. You send it to them on WhatsApp, whenever you like."))+'</p>'
   +'<label class="tm-in"><span>'+esc(t("Who is it?"))+'</span><input id="tm_to" type="text" maxlength="40" autocomplete="off" value="'+esc(f.to||"")+'" placeholder="'+esc(t("Their name"))+'"></label>'
   /* A profile still called what every profile starts as says nothing to whoever receives it. */
   +(unnamed()?'<label class="tm-in"><span>'+esc(t("Your name"))+'</span><input id="tm_me" type="text" maxlength="40" autocomplete="off" value="'+esc(f.me||"")+'" placeholder="'+esc(t("So they know it is you"))+'"></label>':'')
   +'<h2 class="fs-ih">'+esc(t("What they can see"))+'</h2><div class="sg-list tm-l">'
   +["train","food","weight"].map(function(k){return sw('data-tmf="'+k+'"',f.see.indexOf(k)>=0,t(SEEN[k][0]),t(SEEN[k][1]));}).join("")
   +sw('data-tmf="may"',f.may,t("They can suggest changes"),t("Nothing changes until you say yes"))+'</div>'
   +'<p class="tm-n">'+esc(t(NEVER))+'</p>'
   +goBtn('data-tmnew="1"',esc(t("Continue")),"right")+'</div>';}
var NEVER="Never sent: photos, notes, your chat, health answers and measurements. Send it only to them: whoever has the message can read it.";

/* ---- the people I help ---------------------------------------------------------------------- */
function vPeople(){
  var l=people(),h='<div class="fs tm">'+top(t("People I help"));
  if(!l.length)h+='<div class="tm-hero" aria-hidden="true">'+glyph("people")+'</div><p class="tm-lead">'+esc(t("Follow someone's training, food and weight, and adjust their plan."))+'</p>'
    +'<ol class="tm-ol"><li>'+esc(t("They open Bunyan: Profile, then Share with a coach, and send you the message."))+'</li><li>'+esc(t("Copy the whole message in WhatsApp."))+'</li><li>'+esc(t("Come back here and tap Paste their message."))+'</li></ol>';
  else h+='<div class="fs-rows">'+l.slice().sort(function(a,b){return sevOf(b)-sevOf(a)||b.at-a.at;}).map(function(x){
      var w=weekOf(x.up),s=w.flags[0],line=w.old>7?esc(fill(t("No update for {n} days"),{n:w.old})):s?flagSays(s,x,true):esc(t(w.sees?"On track":"Not enough logged yet to tell"));
      return '<button class="fs-row tm-p" data-k="tp:'+esc(x.id)+'" data-tmperson="'+esc(x.id)+'">'+face(x.name)+'<span class="fs-rt"><b>'+esc(x.name||t("Someone"))+'</b><small>'+line+'</small></span>'
       +(s&&s.sev>1||w.old>7?'<i class="tm-dot'+(s&&s.sev>2?' bad':'')+'" aria-hidden="true"></i>':'')+'<span class="ico ico-chev" aria-hidden="true"></span></button>';}).join("")+'</div>';
  return h+goBtn('data-tmpaste="1"',esc(t("Paste their message")),"download")+'</div>';}
function sevOf(x){var w=weekOf(x.up);return w.old>7?2:(w.flags[0]||{sev:0}).sev;}
/* What is worth a look, in words. short: one line, for the list. */
function flagSays(f,x,short){
  var v=f.v,M={none:["No workouts in four weeks","No workout in the last four weeks. Ask what is in the way before changing the plan."],
    gap:["No workout for {n} days","No workout for {n} days. Ask if something hurts, or if the days no longer suit."],
    missed:["Missed {n} workouts this week","{n} planned workouts were missed this week. Fewer or shorter ones may be kept better."],
    nolog:["Food logged on {n} of 7 days","Food was logged on {n} of the last 7 days, too few to judge what they eat."],
    low:["Eating very little: {n} kcal","About {n} kcal a day on the days logged, well under the {k} they need. Ask how they are, and whether everything was logged."],
    over:["{n} kcal over target","About {n} kcal a day over the target. Look at what repeats below before lowering anything."],
    under:["{n} kcal under target","About {n} kcal a day under the target, or not everything was logged."],
    protein:["Protein {n} of {k} g","Protein averages {n} g of {k} g. An egg, yogurt or cheese at breakfast is the easy fix."],
    fast:["Losing weight fast","Losing about {w} a week, faster than is safe. Raise the calories, and if it was not meant, a doctor should see them."],
    noweigh:["No weigh-in for {n} days","No weigh-in for {n} days, so the trend is not known."]}[f.k];
  var s=esc(t(M[short?0:1]));Object.keys(v).forEach(function(k){s=s.split("{"+k+"}").join(n(k==="w"?fmtW(Math.round(v[k]*10)/10):fmtN(v[k])));});return s;}
function tile(v,l,sub){return '<div><b class="num">'+v+'</b><span>'+esc(l)+'</span><small>'+sub+'</small></div>';}
/* Their weight as a line: the first and the last said, the shape between. */
function wline(b,goal){
  if(b.length<3)return "";
  var a=b.map(function(x){return x[1];}),lo=Math.min.apply(null,a),hi=Math.max.apply(null,a),sp=Math.max(.6,hi-lo),d0=Date.parse(b[0][0]),dd=Math.max(1,Date.parse(b[b.length-1][0])-d0);
  var pt=b.map(function(x){return [(4+(Date.parse(x[0])-d0)/dd*292).toFixed(1),(70-(x[1]-lo)/sp*60).toFixed(1)];}),e=pt[pt.length-1];
  return '<svg class="tm-w" viewBox="0 0 300 78" role="img" aria-label="'+esc(t("Weight")+" "+fmtW(a[0])+" → "+fmtW(a[a.length-1]))+'"><polyline points="'+pt.map(function(p){return p.join();}).join(" ")+'"/><circle cx="'+e[0]+'" cy="'+e[1]+'" r="4"/></svg>'
   +'<p class="tm-wl"><span>'+esc(shortd(b[0][0]))+' · '+n(fmtW(a[0]))+'</span><span>'+esc(shortd(b[b.length-1][0]))+' · '+n(fmtW(a[a.length-1]))+'</span></p>'+(goal?'<p class="tm-n">'+esc(t("Goal weight"))+' '+n(fmtW(goal))+'</p>':'');}
function vPerson(){
  var x=byId(people(),V.team.id);if(!x){V.team={p:"people"};return vPeople();}
  var u=x.up,w=weekOf(u),h='<div class="fs tm">'+top(x.name||t("Someone"),fill(t("Updated {d}"),{d:ago(u.day)}));
  if(w.old>7)h+='<div class="tm-a"><p>'+esc(fill(t("This is {n} days old."),{n:w.old}))+'</p><button class="tlink" data-tmask="'+esc(x.id)+'">'+esc(t("Ask for an update"))+'</button></div>';
  var T=[];
  if(u.sess)T.push(tile(w.done+(w.plan?'<i>/'+w.plan+'</i>':''),t("Workouts"),esc(t("last 7 days"))));
  if(u.food)T.push(tile(w.kcal?fmtN(w.kcal):"—",t("kcal a day"),u.t.kcal?esc(t("target"))+' '+n(fmtN(u.t.kcal)):""));
  if(u.body)T.push(tile(w.w?esc(fmtW(w.w).replace(/ .*/,"")):"—",fmtW(1).replace(/^[\d.,]+\s*/,""),w.rate!=null&&Math.abs(w.rate)>=.05?(w.rate>0?"↑ ":"↓ ")+esc(fmtW(Math.round(Math.abs(w.rate)*10)/10))+' '+esc(t("a week")):w.rate!=null?esc(t("steady")):esc(t("Weight"))));
  if(T.length)h+='<div class="tm-t">'+T.join("")+'</div>';
  h+='<h2 class="fs-ih">'+esc(t("Worth a look"))+'</h2>'+(w.flags.length?'<ul class="tm-fl">'+w.flags.slice(0,3).map(function(f){return '<li class="s'+f.sev+'">'+flagSays(f,x)+'</li>';}).join("")+'</ul>':w.sees?'<p class="tm-ok">'+fi("check")+esc(t("Everything is on track. Tell them so."))+'</p>':'<p class="tm-n">'+esc(t("Not enough logged yet to tell"))+'</p>');
  if(u.may)h+=goBtn('data-tmadjust="'+esc(x.id)+'"',esc(t("Adjust their plan")),"right");
  else h+='<p class="tm-n">'+esc(t("They share this to look at only."))+'</p>';
  if(x.sent)h+='<p class="tm-n">'+esc(fill(t("You sent changes {d}."),{d:ago(dayOfAt(x.sent.at))}))+' '+esc(t(tookAll(x)?"They are in place.":"Not seen in their last update yet."))+'</p>';
  if(u.body&&u.body.length>2)h+='<h2 class="fs-ih">'+esc(t("Weight"))+'</h2>'+wline(u.body,u.goalW);
  if(u.sess)h+='<h2 class="fs-ih">'+esc(t("Workouts"))+'</h2>'+(u.sess.length?'<div class="tm-ds">'+u.sess.slice(0,8).map(function(s){
      var sets=s.e.reduce(function(a,e){return a+e[1].length;},0);
      return '<details><summary><b>'+esc(planName(s.n)||t("Workout"))+'</b><span>'+esc(shortd(s.d))+' · '+n(sets)+' '+esc(t("sets"))+(s.m?' · '+n(s.m)+' '+esc(t("min")):'')+'</span></summary>'
       +s.e.map(function(e){return '<p><span>'+esc(exName(e[0]))+'</span><bdi class="num" dir="ltr">'+e[1].map(function(y){return (y[0]?esc(fmtW(y[0]).replace(/ .*/,""))+"×":"")+y[1];}).join(" · ")+'</bdi></p>';}).join("")+'</details>';}).join("")+'</div>':'<p class="tm-n">'+esc(t("None in the last four weeks."))+'</p>');
  if(u.food)h+='<h2 class="fs-ih">'+esc(t("Food"))+'</h2>'+(u.food.length?'<div class="tm-ds">'+u.food.slice().reverse().slice(0,7).map(function(y){
      var hd='<b>'+esc(y[0]===today()?t("Today"):shortd(y[0]))+'</b><span>'+n(fmtN(y[1]))+' '+esc(t("kcal"))+' · '+n(y[2])+' '+esc(t("g protein"))+'</span>';
      return y[3].length?'<details><summary>'+hd+'</summary><p><span>'+esc(y[3].map(function(z){return foodName({n:z});}).join(" · "))+'</span></p></details>':'<div class="tm-dr">'+hd+'</div>';}).join("")+'</div>':'<p class="tm-n">'+esc(t("Nothing logged in the last two weeks."))+'</p>');
  if(u.prog)h+='<h2 class="fs-ih">'+esc(t("Their program"))+'</h2><div class="tm-ds">'+u.prog.program.days.filter(function(d){return d.ex.length;}).map(function(d){
      return '<details><summary><b>'+esc(planName(d.name))+'</b><span>'+n(d.ex.length)+' '+esc(t("exercises"))+'</span></summary>'+d.ex.map(function(e){return '<p><span>'+esc(exName(e.name))+'</span><bdi class="num" dir="ltr">'+e.sets+' × '+e.lo+(e.hi!==e.lo?"–"+e.hi:"")+'</bdi></p>';}).join("")+'</details>';}).join("")+'</div>';
  return h+'<button class="tlink d fs-alt" data-tmdrop="'+esc(x.id)+'">'+esc(fill(t("Stop following {x}"),{x:x.name||t("them")}))+'</button></div>';}
/* Whether their last update has what was sent. */
function valOf(u,f){return f==="goal"?u.goal:f==="program"?u.prog&&u.prog.program.name:f==="meals"?"":f==="steps"?u.steps:u.t?u.t[f]:null;}
function tookAll(x){return x.up.at>x.sent.at&&x.sent.ch.every(function(c){return c.f==="meals"||String(valOf(x.up,c.f))===String(c.f==="program"?c.n:c.now);});}

/* ---- adjusting ------------------------------------------------------------------------------- */
var STEP={kcal:50,p:5,water:250,steps:500},LBL={kcal:"Calories",p:"Protein",water:"Water",steps:"Steps a day",goal:"Goal",program:"Program",meals:"Meal plan"},UNIT={kcal:"kcal",p:"g",water:"ml",steps:""};
function draftOf(x){
  var d=V.team.d;if(d)return d;var u=x.up;
  return V.team.d={kcal:u.t?u.t.kcal:0,p:u.t?u.t.p:0,water:u.t?u.t.water:0,steps:u.steps||0,goal:u.goal||"",program:"",meals:false,note:""};}
function amt(f,v){return n(fmtN(v))+(UNIT[f]?' '+esc(t(UNIT[f])):"");}
function vAdjust(){
  var x=byId(people(),V.team.id);if(!x){V.team={p:"people"};return vPeople();}
  var u=x.up,d=draftOf(x),h='<div class="fs tm">'+top(t("Adjust their plan"),x.name);
  var row=function(f,base){return base?'<div class="tm-s"><span><b>'+esc(t(LBL[f]))+'</b><small id="tm_w_'+f+'">'+was(f,base,d[f])+'</small></span>'
    +hb('<button data-tmstep="'+f+'|-1" aria-label="'+esc(t("Less")+": "+t(LBL[f]))+'">'+fi("minus")+'</button>')+'<b class="tm-v" id="tm_v_'+f+'">'+amt(f,d[f])+'</b>'+hb('<button data-tmstep="'+f+'|1" aria-label="'+esc(t("More")+": "+t(LBL[f]))+'">'+fi("plus")+'</button>')+'</div>':"";};
  if(u.t)h+=row("kcal",u.t.kcal)+row("p",u.t.p)+row("water",u.t.water);
  h+=row("steps",u.steps);
  h+='<label class="tm-in"><span>'+esc(t("Goal"))+'</span><select id="tm_goal">'+GOAL_ORDER.map(function(g){return '<option value="'+g+'"'+(d.goal===g?' selected':'')+'>'+esc(t(GOALS[g].label))+'</option>';}).join("")+'</select></label>';
  if(u.sess)h+='<label class="tm-in"><span>'+esc(t("Program"))+'</span><select id="tm_prog"><option value="">'+esc(t("Keep theirs"))+'</option>'+(S.programs||[]).map(function(p){return '<option value="'+esc(p.id)+'"'+(d.program===p.id?' selected':'')+'>'+esc(fill(t("Send mine: {x}"),{x:planName(p.name)}))+'</option>';}).join("")+'</select></label>'
    +(u.prog?'<button class="tlink tm-cp" data-tmcopy="'+esc(x.id)+'">'+esc(t("Copy theirs to my programs, to edit it"))+'</button>':'');
  if(u.food&&mealSlots().some(function(s){return (s.plan||[]).length;}))h+='<div class="sg-list tm-l">'+sw('data-tmmeals="1"',!!d.meals,t("Send my meal plan"),t("It replaces theirs, if they accept"))+'</div>';
  return h+'<label class="tm-in"><span>'+esc(t("A note to them"))+'</span><textarea id="tm_note" rows="3" maxlength="400" placeholder="'+esc(t("Well done this week. Try…"))+'">'+esc(d.note||"")+'</textarea></label>'
   +'<p class="as-err" id="tm_err" aria-live="polite"></p>'+goBtn('data-tmgo="'+esc(x.id)+'"',esc(fill(t("Send to {x}"),{x:x.name||t("them")})),"up")+'<p class="tm-n">'+esc(t("They see what it was and what it becomes, and choose. Their Bunyan refuses what is not safe for them."))+'</p></div>';}
function was(f,a,b){return a===b?esc(t("as it is")):esc(t("was"))+' '+amt(f,a);}
function changesOf(x){
  var u=x.up,d=draftOf(x),l=[],base={kcal:u.t&&u.t.kcal,p:u.t&&u.t.p,water:u.t&&u.t.water,steps:u.steps};
  Object.keys(base).forEach(function(f){if(base[f]&&d[f]!==base[f])l.push({f:f,was:base[f],now:d[f]});});
  if(d.goal&&d.goal!==u.goal)l.push({f:"goal",was:u.goal,now:d.goal});
  var p=d.program&&(S.programs||[]).filter(function(y){return y.id===d.program;})[0];
  if(p)l.push({f:"program",was:u.prog?u.prog.program.name:"",now:packPlan({program:p,own:S.myEx||[],from:curProfile().name}),n:p.name});
  if(d.meals)l.push({f:"meals",was:"",now:packPlan({slots:mealSlots(),from:curProfile().name}),n:""});
  return l;}
function keepForm(){var d=V.team&&V.team.d,g=document.getElementById("tm_goal"),p=document.getElementById("tm_prog"),o=document.getElementById("tm_note");if(!d)return;if(g)d.goal=g.value;if(p)d.program=p.value;if(o)d.note=o.value;}

/* ---- reading a message ------------------------------------------------------------------------- */
var ERR={no:"There is no Bunyan message in that. Copy the whole WhatsApp message and paste it here.",cut:"That message was cut short or changed on the way. Copy all of it, or ask for it again.",stranger:"That message is for someone else, or sharing with them was stopped. Ask them to share with you again.",bad:"That message could not be read. Both phones may need the latest Bunyan."};
function vPaste(){
  var d=V.team;return '<div class="fs tm">'+top(t("Paste their message"))+'<p class="tm-lead">'+esc(t("In WhatsApp, hold the message, tap Copy, then come back and tap Paste."))+'</p>'
   +goBtn('data-tmclip="1"',esc(t("Paste")),"download")
   +'<label class="tm-in"><span>'+esc(t("Or paste it here"))+'</span><textarea id="tm_txt" rows="4">'+esc(d.text||"")+'</textarea></label>'
   +'<p class="as-err" id="tm_err" role="alert">'+(d.err?esc(t(ERR[d.err]||ERR.bad)):"")+'</p><button class="btn g tm-b" data-tmread="1">'+esc(t("Read it"))+'</button></div>';}
function keyFor(id){var x=byId(people(),id)||byId(helpers(),id);return x?x.key:"";}
function readTeam(text){
  var bad=function(e){V.team={p:"paste",err:e};render();var b=document.getElementById("tm_txt");if(b)b.value="";};
  return unseal(text,keyFor).then(function(r){
    if(r.err){bad(r.err);return;}
    if(r.msg&&r.msg.k==="up"){
      /* My own message, pasted back into my own Bunyan: nobody follows themselves by mistake. */
      if(byId(helpers(),r.id)){bad("stranger");return;}
      var u=cleanUpdate(r.msg);if(!u){bad("bad");return;}
      var x=byId(people(),r.id),isNew=!x;
      if(!x){x={id:r.id,key:r.key,name:u.name&&u.name!=="Me"?u.name:""};people().unshift(x);}
      else if(x.up&&u.at<x.up.at){V.team={p:"person",id:x.id};render();toast(t("You already have a newer update from them."));return;}
      if(u.name&&u.name!=="Me")x.name=u.name;x.at=Date.now();x.up=u;saveDB();
      V.team={p:"person",id:x.id};render();window.scrollTo(0,0);toast(fill(t(isNew?"You follow {x} now.":"{x} is up to date."),{x:x.name||t("Someone")}));return;}
    if(r.msg&&r.msg.k==="ch"){
      var h=byId(helpers(),r.id),c=h&&h.may&&cleanChanges(r.msg);if(!c||!c.ch.length&&!c.note){bad(h&&!h.may?"stranger":"bad");return;}
      loadFoods(function(){V.team={p:"changes",id:h.id,c:c,off:{}};render();window.scrollTo(0,0);});return;}
    bad("bad");});}

/* ---- what my coach suggests ------------------------------------------------------------------------ */
function valSays(f,v){return f==="goal"?esc(GOALS[v]?t(GOALS[v].label):"—"):f==="program"?esc(planName(v||"")||"—"):amt(f,v);}
function lineSaid(l){return l.f==="meals"?esc(t("A new meal plan")):esc(t(LBL[l.f]))+': '+valSays(l.f,l.was)+ARR()+valSays(l.f,l.now);}
function whyNot(j){
  var w=whyNoCut(who()),a=j.args||{},names=function(){return esc((a.l||[]).map(function(x){return foodName({n:x});}).join(", "));};
  var M={least:["Under the least that is safe for you:","kcal"],kidney:["Too much protein with kidney disease. Your limit here is","p"],protein:["More protein than is right for you. The most is about","p"],little:["Too little protein for you. The least is about","p"],
    waterlow:["Too little water for you. The least is","water"],waterhigh:["Too much water in a day. The most is","water"],kidneywater:["With kidney disease, how much you drink is your doctor's to say. Yours stays at","water"],steps:["Too big a jump for you now. The most is about","steps"],
    mealslow:["Too little food for a day. You need at least","kcal"]}[j.why];
  return j.why==="hold"?esc(t(WHOCUT[w]||""))+' '+esc(t("Eating less is not safe for you now, so this stays as it is."))
    :j.why==="avoid"?esc(t("It has food you leave out:"))+' '+names():j.why==="unknown"?esc(t("What is in these is not known, and you leave some foods out:"))+' '+names()
    :j.why==="noweight"?esc(t("Log your weight first, so it can be checked.")):M?esc(t(M[0]))+' '+amt(M[1],a.k)+'.':"";}
function vChanges(){
  var d=V.team,h0=byId(helpers(),d.id),c=d.c;if(!h0||!c){V.team={p:"mine"};return vMine();}
  var nm=h0.to||c.from||t("Your coach"),W=weigh(c.ch,d.off),can=0,h='<div class="fs tm">'+top(fill(t("From {x}"),{x:nm}),shortd(dayOfAt(c.at)));
  if(c.note)h+='<blockquote class="tm-q" dir="auto">'+esc(c.note)+'</blockquote>';
  if(c.ch.length)h+='<h2 class="fs-ih">'+esc(t("What would change"))+'</h2><div class="tm-ch">'+W.list.map(function(r,i){
    var x=r.c,j=r.j,on=r.on;if(on)can++;
    var body=x.f==="program"?'<small>'+valSays("program",nowOf("program"))+ARR()+'<b>'+esc(planName(x.now.program.name))+'</b> · '+n(planSummary(x.now).days)+' '+esc(t("days"))+'</small>'
      :x.f==="meals"?'<small>'+n(planSummary(x.now).meals)+' '+esc(t("meals"))+' · '+n(fmtN(Math.round(planSummary(x.now).kcal)))+' '+esc(t("kcal"))+'</small>'
      :'<small>'+valSays(x.f,nowOf(x.f))+ARR()+'<b>'+valSays(x.f,x.now)+'</b></small>';
    /* A new goal changes the day's food with it, as choosing it oneself does: said before the yes. */
    if(x.f==="goal"&&on&&W.food)body+=["kcal","p"].filter(function(f){return W.food[f]&&W.food[f]!==num(S.goals[f]);}).map(function(f){return '<small>'+esc(t(LBL[f]))+': '+amt(f,S.goals[f])+ARR()+'<b>'+amt(f,W.food[f])+'</b></small>';}).join("");
    var nt=!j.ok?'<small class="bad">'+whyNot(j)+'</small>':j.same?'<small>'+esc(t("You have it already"))+'</small>':j.moved?'<small class="warn">'+esc(t("You changed this yourself since your last update."))+'</small>'
      :j.warn?'<small class="warn">'+esc(fill(t("{n} exercises in it are ones your plan avoids. The coach will offer to change them."),{n:j.warn}))+'</small>':"";
    return '<button class="tm-cr'+(on?' on':'')+'" data-tmtick="'+i+'" role="checkbox" aria-checked="'+on+'"'+(j.ok&&!j.same?'':' disabled')+'><span><b>'+esc(t(LBL[x.f]))+'</b>'+body+nt+'</span><i aria-hidden="true">'+(on?fi("check"):'')+'</i></button>';}).join("")+'</div>';
  h+=can?goBtn('data-tmtake="1"',esc(t(can===1?"Use this change":"Use these {n} changes").replace("{n}",can)),"check"):'';
  return h+'<button class="tlink fs-alt" data-tmno="1">'+esc(t(can?"Not now":"Done"))+'</button></div>';}

/* The program a coach sent, as one of mine and in use. */
function takeProgram(pk){
  (pk.ex||[]).forEach(function(m){if(EXDB&&EXDB[m.n]||LIB.some(function(l){return l[0].toLowerCase()===m.n.toLowerCase();}))return;var r=Object.assign({id:"u_"+uid()},m);(S.myEx=S.myEx||[]).push(r);addMine(r);});
  var src=JSON.parse(JSON.stringify(pk.program));src.id="shared";src.from=null;src.days.forEach(function(d){d.id="x";d.ex.forEach(function(e){e.id="x";});});
  var p=makeProgram(src);p.days.forEach(function(d){d.ex.forEach(function(e){var id=exIdOf(e.name);if(id)e.exId=id;});});return p;}
function take(){
  var d=V.team,h=byId(helpers(),d.id),l=[],lib=LIB.length,mine=CUR;if(!h)return;
  var keep=JSON.stringify({goals:S.goals,goal:S.profile.goal,programs:S.programs,act:S.activeProgram,since:S.progSince,ms:S.mealSlots||null,myEx:S.myEx||null,base:S.coachBase||null,hist:h.hist||null});
  var W=weigh(d.c.ch,d.off),ok=W.list.filter(function(r){return r.on;}).map(function(r){return r.c;}),got=function(f){return ok.some(function(c){return c.f===f;});};
  if(!ok.length)return;
  /* The goal first: the food is worked out for it. The program last, over what is kept of the old one. */
  ok.sort(function(a,b){var o={goal:0,program:2};return (o[a.f]==null?1:o[a.f])-(o[b.f]==null?1:o[b.f]);});
  ok.forEach(function(c){
    l.push({f:c.f,was:nowOf(c.f),now:c.f==="program"?c.now.program.name:c.f==="meals"?"":c.now});
    if(c.f==="goal"){S.profile.goal=c.now;if(W.food)["kcal","p"].forEach(function(f){if(W.food[f]&&W.food[f]!==num(S.goals[f])){l.push({f:f,was:num(S.goals[f]),now:W.food[f]});S.goals[f]=W.food[f];}});}
    else if(c.f==="program")addProgram(takeProgram(c.now),true);
    else if(c.f==="meals")S.mealSlots=c.now.meals.map(function(m){var s={id:m.id,plan:JSON.parse(JSON.stringify(m.plan))};if(m.name)s.name=m.name;return s;});
    else S.goals[c.f]=c.now;});
  if(got("kcal")||got("p")||got("goal")){var g=S.goals,fat=goalOf(S.profile.goal).fat||.28;g.f=Math.round(num(g.kcal)*fat/9);g.c=Math.max(50,Math.round((num(g.kcal)-num(g.p)*4-g.f*9)/4));
    /* These are the coach's own targets now, whichever program is on: the plan check does not offer to undo a yes. */
    if(S.coachBase){S.coachBase.kcal=num(g.kcal);S.coachBase.p=num(g.p);}rebase("food");}
  if(got("program"))rebase("train");
  h.hist=[{d:today(),l:l}].concat(h.hist||[]).slice(0,30);
  saveDB();V.team={p:"mine"};render();window.scrollTo(0,0);
  toast(t(ok.length===1?"Changed. Send an update so they see it.":"{n} changes made. Send an update so they see them.").replace("{n}",ok.length),function(){
    /* Another profile opened meanwhile is another person. */
    if(CUR!==mine)return;
    var k=JSON.parse(keep);S.goals=k.goals;S.profile.goal=k.goal;S.programs=k.programs;S.activeProgram=k.act;if(k.since!==undefined)S.progSince=k.since;else delete S.progSince;
    if(k.ms)S.mealSlots=k.ms;else delete S.mealSlots;if(k.myEx)S.myEx=k.myEx;else delete S.myEx;LIB.length=lib;
    if(k.base)S.coachBase=k.base;else delete S.coachBase;var h2=byId(helpers(),h.id);if(h2){if(k.hist)h2.hist=k.hist;else delete h2.hist;}saveDB();render();});}

function page(){var p=(V.team||{}).p;return p==="people"?vPeople():p==="person"?vPerson():p==="adjust"?vAdjust():p==="paste"?vPaste():p==="changes"?vChanges():vMine();}
function go(o){pushNav();V.team=o;render();window.scrollTo(0,0);}

ACT.tmstop=function(_,id){S.helpers=helpers().filter(function(x){return x.id!==id;});saveDB();V.team={p:"mine"};render();toast(t("Sharing stopped."));};
ACT.tmdrop=function(_,id){S.people=people().filter(function(x){return x.id!==id;});saveDB();V.team={p:"people"};render();};
var ON=false;
function register(){
  if(ON)return;ON=true;
  key("tmsee",function(D){var a=D.tmsee.split("|"),h=byId(helpers(),a[0]);if(!h)return;var i=h.see.indexOf(a[1]);if(i>=0)h.see.splice(i,1);else h.see.push(a[1]);saveDB();render();return;});
  key("tmmay",function(D){var h=byId(helpers(),D.tmmay);if(!h)return;h.may=!h.may;saveDB();render();return;});
  key("tmf",function(D){var f=V.team.f,o=document.getElementById("tm_to"),m=document.getElementById("tm_me");if(o)f.to=o.value;if(m)f.me=m.value;if(D.tmf==="may")f.may=!f.may;else{var i=f.see.indexOf(D.tmf);if(i>=0)f.see.splice(i,1);else f.see.push(D.tmf);}render();return;});
  key("tmnew",function(){var f=V.team.f,o=document.getElementById("tm_to"),nm=String(o&&o.value||"").trim();
    if(!nm){toast(t("Write their name first."));if(o)o.focus();return;}
    var me=document.getElementById("tm_me"),mn=me?String(me.value||"").trim():"";
    if(me&&!mn){toast(t("Write your name, so they know it is you."));me.focus();return;}
    if(!f.see.length){toast(t("Choose at least one thing they can see."));return;}
    if(mn&&ACT.renameprofile)ACT.renameprofile(mn);
    var p=newPair();helpers().push({id:p.id,key:p.key,to:nm.slice(0,40),see:f.see.slice(),may:!!f.may,at:Date.now(),sentAt:0});saveDB();V.team={p:"mine"};render();window.scrollTo(0,0);return;});
  key("tmadd",function(){go({p:"mine",add:1});return;});
  key("tmsend",function(D){var h=byId(helpers(),D.tmsend);if(!h)return;prepare(h);var r=READY[h.id];
    var go=function(x){shareIt(x).then(function(ok){if(!ok)return;h.sentAt=Date.now();saveDB();render();});};
    if(r&&r.text)go(r.text);else updateText(h).then(go,function(){toast(t(FAILED));});return;});
  key("tmstop",function(D){var h=byId(helpers(),D.tmstop);if(!h)return;askConfirm({title:fill(t("Stop sharing with {x}?"),{x:h.to}),icon:"leave",body:t("Nothing more is sent, and what they suggest no longer opens. They keep what you already sent."),cta:t("Stop sharing"),act:"tmstop",data:h.id});return;});
  key("tmdrop",function(D){var x=byId(people(),D.tmdrop);if(!x)return;askConfirm({title:fill(t("Stop following {x}?"),{x:x.name||t("them")}),icon:"leave",body:t("Their updates are deleted from this phone. Theirs is not touched."),cta:t("Stop following"),act:"tmdrop",data:x.id});return;});
  key("tmperson",function(D){go({p:"person",id:D.tmperson});return;});
  key("tmadjust",function(D){go({p:"adjust",id:D.tmadjust});return;});
  key("tmask",function(){shareIt(t("Could you send me an update? In Bunyan: Profile, My coach, Send an update."));return;});
  key("tmpaste",function(){go({p:"paste"});return;});
  key("tmclip",function(){var f=document.getElementById("tm_txt"),hand=function(){toast(t("Paste it into the box, then Read it."));if(f)f.focus();};
    try{navigator.clipboard.readText().then(function(x){if(f)f.value=x;readTeam(x);},hand);}catch(e){hand();}return;});
  key("tmread",function(){readTeam((document.getElementById("tm_txt")||{}).value||"");return;});
  /* One step on one figure: its own line, nothing else drawn. */
  key("tmstep",function(D){var a=D.tmstep.split("|"),f=a[0],x=byId(people(),V.team.id);if(!x)return;var d=draftOf(x),u=x.up,lo=f==="kcal"?800:STEP[f],base=f==="steps"?u.steps:u.t[f];
    d[f]=Math.max(lo,Math.round((d[f]+(+a[1])*STEP[f])/STEP[f])*STEP[f]);
    var v=document.getElementById("tm_v_"+f),w=document.getElementById("tm_w_"+f);if(v)v.innerHTML=amt(f,d[f]);if(w)w.innerHTML=was(f,base,d[f]);return;});
  key("tmmeals",function(){keepForm();V.team.d.meals=!V.team.d.meals;render();return;});
  key("tmcopy",function(D){var x=byId(people(),D.tmcopy);if(!x||!x.up.prog)return;keepForm();var p=takeProgram(x.up.prog);p.name=(planName(x.up.prog.program.name)+" · "+(x.name||"")).slice(0,60);addProgram(p,false);V.team.d.program=p.id;saveDB();render();
    toast(fill(t("{x} is in My program, All programs. Edit it there, then come back and send it."),{x:p.name}));return;});
  key("tmgo",function(D){var x=byId(people(),D.tmgo);if(!x)return;keepForm();var l=changesOf(x),nt=(V.team.d.note||"").trim(),e=document.getElementById("tm_err");
    if(!l.length&&!nt){if(e)e.textContent=t("Change something, or write a note first.");return;}
    var msg=packChanges(l,nt,curProfile().name==="Me"?"":curProfile().name);
    seal(msg,x,false).then(function(c){
      return shareIt(t("From your coach, in Bunyan.")+" "+t("Open Bunyan: Profile, My coach, Read what they sent.")+"\n\n"+c).then(function(ok){
        /* Not sent: what was chosen stays on the page. */
        if(!ok)return;x.sent={at:msg.at,ch:l.map(function(y){return {f:y.f,now:typeof y.now==="object"?"":y.now,n:y.n||""};})};saveDB();goBack();});}).catch(function(){toast(t(FAILED));});return;});
  has("tmtick",function(D){V.team.off[D.tmtick]=!V.team.off[D.tmtick];render();return;});
  key("tmtake",function(){take();return;});
  key("tmno",function(){V.team={p:"mine"};render();return;});}

export {page, readTeam, register};
