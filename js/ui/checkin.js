/* Bunyan — the weekly check-in, said (js/engine/checkin.js decides it; a shared ui module)
   What last week's log shows, a line each where there is data, and each change the
   coach proposes with the one button that makes it. Shared by Coach's card and the
   chat's "How was my week?", so the two say the same. */
import {BARRIER_HELP, BARRIERS_ASK} from "../engine/barriers.js";
import {t, tm} from "../i18n/dict.js";
import {fmtW} from "../units.js";
import {dfmt, esc, fmtN, pretty} from "../util.js";
import {exName} from "../i18n/exnames.js";
import {glyph} from "./glyphs.js";
import {tabler} from "../data/tabler.js";

function fill(x,o){Object.keys(o).forEach(function(k){x=x.split("{"+k+"}").join(o[k]);});return x;}
function list(ms){return ms.map(function(m){return tm(m).trim();}).join(", ");}
/* Escaped, with every figure (a sign and a unit with it) in .num, so right to left
   keeps "−0.1 kg" whole. */
/* An escaped character (&#39; for an apostrophe) is kept whole: its digits are not a
   figure ("the textbook&#39;s" showed as typed). */
function nums(x){return esc(x).replace(/&#?\w+;|[−+]?\d(?:[\d,.]*\d)?(?:\s?(?:kg|lb|kcal))?/g,function(m){return m.charAt(0)==="&"?m:'<span class="num">'+m+'</span>';});}
function signed(kg){return (kg>0?"+":kg<0?"−":"")+fmtW(Math.abs(kg));}

function ckFacts(c){
  var L=[];
  if(c.planned)L.push(fill(t("Workouts: {n} of {p} planned"),{n:c.done,p:c.planned}));
  else if(c.done)L.push(fill(t("Workouts: {n}"),{n:c.done}));
  if(c.rpe)L.push(fill(t(c.rpe.target?"Effort: RPE {r} on average over {n} sets, against about {t} planned":"Effort: RPE {r} on average over {n} sets"),
    {r:c.rpe.avg,n:c.rpe.n,t:c.rpe.target}));
  if(c.sore)L.push(fill(t("Soreness: {s} out of 10 on average, on the {n} days you logged it"),{s:c.sore.avg,n:c.sore.n}));
  if(c.food)L.push(fill(t(c.food.target?"Food: logged on {n} days, {k} kcal a day on average against {t}":"Food: logged on {n} days, {k} kcal a day on average"),
    {n:c.food.n,k:fmtN(c.food.avg),t:fmtN(c.food.target||0)}));
  if(c.food&&c.food.pTarget)L.push(fill(t("Protein: {p} g a day on average against {t} g"),{p:c.food.p,t:c.food.pTarget}));
  if(c.steps)L.push(fill(t(c.steps.target?"Steps: {s} a day on average against {t}, on the {n} days you logged them":"Steps: {s} a day on average, on the {n} days you logged them"),
    {s:fmtN(c.steps.avg),t:fmtN(c.steps.target||0),n:c.steps.n}));
  /* The main lifts over the last six weeks: said when it is good news too. */
  if(c.lifts)L.push([c.lifts.up?fill(t(c.lifts.up===1?"1 main lift rising":"{n} main lifts rising"),{n:c.lifts.up}):"",
    c.lifts.flat?fill(t(c.lifts.flat===1?"1 holding":"{n} holding"),{n:c.lifts.flat}):"",
    c.lifts.down?fill(t(c.lifts.down===1?"1 slipping":"{n} slipping"),{n:c.lifts.down}):""].filter(Boolean).join(" · "));
  if(c.weight)L.push(fill(t(c.weight.pace!=null?"Weight: {r} a week, an estimate from {n} weigh-ins over three weeks; your goal's pace is {p}":"Weight: {r} a week, an estimate from {n} weigh-ins over three weeks"),
    {r:signed(c.weight.perWeek),n:c.weight.n,p:signed(c.weight.pace||0)}));
  return L;}

/* {text, btn} for a change. */
function ckChange(x){
  if(x.kind==="days")return {text:fill(t("You trained {a} times last week and {b} the week before, against {p} planned. A {n}-day week, built for you, fits the weeks you have."),
    {a:x.done,b:x.donePrev,p:x.planned,n:x.to}),btn:fill(t("Build a {n}-day week"),{n:x.to})};
  if(x.kind==="kcal")return {text:t(x.why==="slow"?(x.by<0?"Weight is coming off at under half your goal's pace, on a week you ate to target. A little less: {k} kcal a day.":"Weight is going on at under half your goal's pace, on a week you ate to target. A little more: {k} kcal a day.")
      :x.why==="fast"?(x.by>0?"Weight is coming off faster than your goal's pace, which costs muscle. A little more: {k} kcal a day.":"Weight is going on faster than your goal's pace, most of it fat. A little less: {k} kcal a day.")
      :(x.by>0?"Your weight is drifting down while the goal is to hold it. A little more: {k} kcal a day.":"Your weight is drifting up while the goal is to hold it. A little less: {k} kcal a day."))
      .replace("{k}",fmtN(x.to))+" "+t("Then another week to see."),btn:fill(t("Set {k} kcal"),{k:fmtN(x.to)})};
  if(x.kind==="deload")return {text:t(x.sore&&x.hard?"Sore most days and the sets harder than planned: a lighter week, then build back up."
      :x.sore?"Sore on three days or more: a lighter week lets it settle, then build back up."
      :"Your sets were well harder than planned: a lighter week, then build back up."),btn:t("Start a lighter week")};
  if(x.kind==="balance")return {text:[x.low.length?fill(t("Under your range of {lo} sets a week: {m}."),{lo:x.lo,m:list(x.low)}):"",
      x.high.length?fill(t("Well over {hi} sets a week: {m}."),{hi:x.hi,m:list(x.high)}):""].filter(Boolean).join(" "),btn:t("Balance the volume")};
  /* The target is right; the eating is what moved the scale (or held it). */
  if(x.kind==="eat")return {text:fill(t(x.over>0?"You ate about {d} kcal a day over your target of {t}, so the target itself is not what slowed you down. Keep it, and bring the eating back to it: the meal plan is built to it."
      :"You ate about {d} kcal a day under your target of {t}, so the target itself is not what held you back. Keep it, and eat up to it: the meal plan is built to it."),
      {d:fmtN(Math.abs(x.over)),t:fmtN(x.target)}),btn:t("Open my meal plan")};
  if(x.kind==="protein")return {text:fill(t("Protein averaged {p} g a day against {t} g. It is what keeps and builds muscle, whatever the goal: a protein food at each meal closes most of the gap."),
      {p:x.avg,t:x.target}),btn:t("Open my meal plan")};
  if(x.kind==="steps")return {text:fill(t("You walked about {s} steps a day against a goal of {t}. A goal you meet does more than one you miss: {n} for now, raised again once it is easy."),
      {s:fmtN(x.avg),t:fmtN(x.target),n:fmtN(x.to)}),btn:fill(t("Set {n} steps"),{n:fmtN(x.to)})};
  return {text:"",btn:""};}

/* Fewer workouts than planned: what got in the way (engine/barriers.js), and once said,
   that barrier's strategy with what the app can do about it. Last week's answer is
   recalled when this week went better or no better. */
var WHY_ICO={time:"hourglass",convenience:"road",unrealistic_goals:"mountain",social_physique_anxiety:"eye",
  ambivalence:"mood-puzzled",no_social_support:"users-minus",ill:"thermometer"};
function ckWhy(c){
  if(!c.missed)return "";
  var h='<div class="ckwhy" data-k="ckwhy">';
  if(c.prevBarrier&&c.donePrev!=null){var lab=(BARRIERS_ASK.filter(function(x){return x[0]===c.prevBarrier;})[0]||[])[1];
    if(lab)h+='<p class="ckwhy-p">'+esc(fill(t(c.done>c.donePrev?"Better than the week before, when it was: {b}.":"The week before, it was: {b}. Is it still?"),{b:t(lab).toLowerCase()}))+'</p>';}
  if(!c.barrier){
    h+='<p class="ckwhy-q">'+esc(t("Fewer workouts than planned. What got in the way?"))+'</p><div class="ckwhy-g">'
     /* Each answer a tile with its picture (owner, 21 Dec: the wall of chips read as a form). */
     +BARRIERS_ASK.map(function(x){return '<button class="ckwhy-t" data-ckwhy="'+x[0]+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+tabler(WHY_ICO[x[0]]||"mood-puzzled")+'</svg><span>'+esc(t(x[1]))+'</span></button>';}).join("")+'</div>';}
  else{var H=BARRIER_HELP[c.barrier]||{},lb=(BARRIERS_ASK.filter(function(x){return x[0]===c.barrier;})[0]||[])[1]||"";
    h+='<p class="ckwhy-q"><b>'+esc(t(lb))+'</b> <button class="ckwhy-x" data-ckwhy="">'+esc(t("Change"))+'</button></p>'
     +'<p>'+esc(t(H.text||""))+'</p>'
     +(H.act==="setup"?'<button class="btn sm" data-setupstep="'+H.step+'">'+esc(t(H.btn))+'</button>':H.act==="share"?'<button class="btn sm" data-share="1">'+esc(t(H.btn))+'</button>':'');}
  return h+'</div>';}
function fact(f){var m=/^([^:]{2,24}): (.+)$/.exec(f);return m?'<li><b>'+esc(m[1])+'<i class="vh">: </i></b><span>'+nums(m[2])+'</span></li>':'<li><span>'+nums(f)+'</span></li>';}
/* Coach's card: last week, what changes, and done for the week. */
function ckCard(c){
  if(!c)return "";
  var facts=ckFacts(c);
  /* "Workouts: 3 of 4 planned": what it is, then the figure, in two columns. */
  return '<section class="ckcard" data-k="ckcard" aria-labelledby="ck_h">'
   +'<div class="ckcard-h"><span class="ckcard-i" aria-hidden="true">'+glyph("whistle")+'</span>'
   +'<div><span class="shk">'+esc(t("Weekly check-in"))+'</span><h2 id="ck_h">'+esc(t("Last week"))+'</h2>'
   +'<p>'+esc(pretty(c.from)+" – "+pretty(c.to))+'</p></div></div>'
   +(facts.length?'<ul class="ckcard-f">'+facts.map(fact).join("")+'</ul>':'')
   +ckWhy(c)
   +(c.recheck?'<div class="ckcard-c"><p>'+esc(t("Four weeks since your squat check: do it again to see what has changed."))+'</p><button class="btn sm" data-setupstep="limits">'+esc(t("Redo the squat check"))+'</button></div>':'')
   +(c.changes.length?c.changes.map(function(x){var w=ckChange(x);
      return '<div class="ckcard-c"><p>'+nums(w.text)+'</p><button class="btn sm" data-ckdo="'+esc(x.kind)+'"><span>'+nums(w.btn)+'</span></button></div>';}).join("")
     :'<p class="ckcard-ok">'+esc(t("Nothing to change: keep going as you are."))+'</p>')
   +'<button class="btn g sm ckcard-done" data-ckok="1">'+esc(t(c.changes.length?"Not this week":"Got it"))+'</button></section>';}

/* ---- the month (js/engine/monthly.js) ----------------------------------------------
   What the month shows, a line each where there is data, and the larger changes it
   proposes, each with its one button. */
var GOALWORD={strength:"Get stronger",gain:"Build muscle"};
function moName(m){return dfmt(new Date(m+"-15T12:00:00"),{month:"long",year:"numeric"});}
function moFacts(r){
  var L=[];
  var used=r.used||{train:true,food:true};
  if(used.train)L.push(fill(t(r.planned?"Workouts: {n} of {p} planned":"Workouts: {n}"),{n:r.done,p:r.planned}));
  if(r.weight)L.push(fill(t(r.weight.expected!=null?"Weight: {c} over the month; your goal's pace would give about {e}":"Weight: {c} over the month"),
    {c:signed(r.weight.change),e:signed(r.weight.expected||0)}));
  if(r.lifts)L.push([r.lifts.up?fill(t(r.lifts.up===1?"1 main lift rising":"{n} main lifts rising"),{n:r.lifts.up}):"",
    r.lifts.flat?fill(t(r.lifts.flat===1?"1 holding":"{n} holding"),{n:r.lifts.flat}):"",
    r.lifts.down?fill(t(r.lifts.down===1?"1 slipping":"{n} slipping"),{n:r.lifts.down}):""].filter(Boolean).join(" · "));
  if(r.best)L.push(fill(t("Best: {x}, estimated max {a} → {b}"),{x:exName(r.best.name),a:fmtW(r.best.from),b:fmtW(r.best.to)}));
  if(used.food)L.push(fill(t(r.foodDays===1?"Food logged on 1 day":"Food logged on {n} days"),{n:r.foodDays}));
  return L;}
function moChange(x){
  if(x.kind==="days")return {text:fill(t("You trained {n} of the {p} workouts planned. A week of the days you actually train fits better than one you keep missing: {d} days."),{n:x.done,p:x.planned,d:x.to}),
    btn:fill(t("Build a {n}-day week"),{n:x.to})};
  if(x.kind==="emphasis")return {text:fill(t("A month of steady training and no main lift rising: time to change the stimulus. Adding {g} gives it days of its own, taking turns with your main goal, as the textbook's undulating plan does."),{g:t(GOALWORD[x.add]).toLowerCase()}),
    btn:fill(t("Add {g} and rebuild"),{g:t(GOALWORD[x.add]).toLowerCase()})};
  if(x.kind==="weigh")return {text:fill(t(x.n===0?"No weigh-ins last month. Twice a week, same time, lets the coach read your trend and steer your calories.":x.n===1?"One weigh-in last month. Twice a week, same time, lets the coach read your trend and steer your calories.":"{n} weigh-ins last month. Twice a week, same time, lets the coach read your trend and steer your calories."),{n:x.n}),
    btn:t("Log weight")};
  if(x.kind==="food")return {text:fill(t("Food logged on {n} days. Your goal is about the calories, and the coach steers them from your log: most days logged is what lets it."),{n:x.n}),
    btn:t("Open Food")};
  if(x.kind==="reassess")return {text:fill(t("{w} weeks since your assessment. Your body, your week and your lifts have moved: answer it again and the plan is built from where you are now."),{w:x.weeks}),
    btn:t("Take the assessment again")};
  return {text:"",btn:""};}
function moCard(r){
  if(!r)return "";
  return '<section class="ckcard mocard" data-k="mocard" aria-labelledby="mo_h">'
   +'<div class="ckcard-h"><span class="ckcard-i" aria-hidden="true">'+glyph("clipboard")+'</span>'
   +'<div><span class="shk">'+esc(t("Monthly review"))+'</span><h2 id="mo_h">'+esc(moName(r.month))+'</h2></div></div>'
   +'<ul class="ckcard-f">'+moFacts(r).map(fact).join("")+'</ul>'
   +(r.changes.length?r.changes.map(function(x){var w=moChange(x);
      return '<div class="ckcard-c"><p>'+nums(w.text)+'</p><button class="btn sm" data-modo="'+esc(x.kind)+'"><span>'+nums(w.btn)+'</span></button></div>';}).join("")
     :'<p class="ckcard-ok">'+esc(t("A good month: nothing to change. Keep going as you are."))+'</p>')
   +'<button class="btn g sm ckcard-done" data-mook="1">'+esc(t(r.changes.length?"Not this month":"Got it"))+'</button></section>';}

export {ckCard, ckChange, ckFacts, moCard, moChange, moFacts};
