/* Bunyan — sheets
   Every bottom sheet, dispatched by vSheet(). */
import {exBar, muscleRail} from "./exfilters.js";
import {camBtn, foodName1, vNewEx} from "./newex.js";
import {vCoverPick, vGen, vNewProg} from "./gen.js";
import {vCardio} from "./cardioplan.js";
import {sessRow, vSess, vSessMenu} from "./daylog.js";
import {dayFig} from "./planfig.js";
import {bestDayFor} from "../engine/coverage.js";
import {dayMins} from "../engine/blocks.js";
import {chat, wanted} from "./chatload.js";
import {featOn, usesFood, usesTrain} from "../engine/feat.js";
import {hb} from "./haptic.js";
import {t, tm, tl, tu} from "../i18n/dict.js";
import {kitFrom, needsOf} from "../data/gearart.js";
import {kitField, kitList, kitSort} from "./exfilters.js";
import {HEART, exSetup, loadInstructions, stepsToCome, ownShots, customOf, exRec, isUnilateral, difficultyOf, empty, EQUIP, EXDB, exFigs, exImg, exShot, shotHtml, exMedia, exSteps, exVariant, isFav, LIB, libFind, loadable, movementOfEx, muscleOf, muscleOfEntry, MUSCLES, patternOf, pickable, secondaryOf, thumb} from "../data/exercises.js";
import {hasPose, poseSvg} from "../data/poses.js";
import {bodySvg, onMap, pelvisSvg} from "../data/bodymap.js";
import {movementLabel} from "../data/movement.js";
import {exName, outdoorName, planName} from "../i18n/exnames.js";
import {dayMeals, mealName} from "../engine/meals.js";
import {weightTrend} from "./views/home.js";
import {dayCover, exHay, programOptions, scheduleEditor} from "./views/train.js";
import {dayPicsOf} from "../data/gearart.js";
import {planOn} from "../engine/dayplan.js";
import {dayOptions, muscleStatus} from "../engine/recovery.js";
import {familiar, avoids, limitsOf, whyIn, busyAlts} from "../engine/plan.js";
import {changeSays, coachLog, outcomeOf} from "../engine/drift.js";
import {addDays, pinnedOn} from "../engine/schedule.js";
import {stageFor, zonesFor} from "../engine/zones.js";
import {ACT_GROUPS, actIcon, actInfo, actRate, actsIn, INTENSITY, intensityOf, isActivity, outdoorOf} from "../data/activities.js";
import {barKg, bwShare, incrementFor, bestE1RM, eatenToday, lastWeight, macroKcal, prevPerf, prFor, sessionVolume, targetKcal, tdee, volume} from "../engine/formulas.js";
import {sumNutrition, foodName} from "../engine/nutrition.js";
import {fuzzyRank} from "../engine/text.js";
import {found, nameFit} from "../engine/exmatch.js";
import {actSheet, groupLabel, groupRun, ivText, mmss, notesSheet, platePlan, rowsFor, sessionClock, setSheet, canBusy} from "./views/session.js";
import {listOn} from "./worklist.js";
import {ensureSessionIds, sessionById, dayOf, dayRec, S, split} from "../state.js";
import {missedNow} from "../engine/missed.js";
import {friends, snapStats} from "../engine/share.js";
import {fmtEst, fmtW, inLb, toDisp, wUnit} from "../units.js";
import {dfmt, esc, fmtN, num, pretty, r1, shortd, today} from "../util.js";
import {CUES, ex_isTimed, GRIPSVG, mistakesFor, wordsOf, progressBar, seg, sparkline, stepperInput, V} from "./view.js";
import {glyph, mood} from "./glyphs.js";
import {photoById} from "./photos.js";
import {afHead, afTile, fitCh, vAddFood, vManual} from "./views/addfood.js";
import {mealIdeasSheet, mealMenu, planMenu, slotMenu, vImportSheet, vPlanFood, vPutMeal, waterSheet} from "./views/food.js";
import {est, lineChart, stepsPast, vLiftSheet, vPhotoCompare, vRecapSheet, vWeighIns} from "./views/progress.js";
import {e1rmSeries} from "../engine/stats.js";
import {tiexSheet, vTImportSheet} from "./views/timport.js";
import {warmOf, warmShown, wuSheet} from "./views/warmup.js";
import {settingsSheet} from "./settings.js";
import {cloudSheet} from "./cloudsheets.js";
import {timerSheet} from "./timer.js";
import {durSheet, liveStats, restLabel, restOf, restSheet} from "./lstats.js";
import {fig3dHtml, hasMannequin} from "./fig3d.js";

/* One figure in the exercise sheet: a label, the number (typeable), and − / + either
   side. The steps are the plan's own: a set, a rep, fifteen seconds of rest. */
/* What is searched for: the library's own English name, which is what videos are titled by,
   inside a phrase in the app's language. */
/* What the coach changed (4.68): a day at a time, each change by what is different now, the figures before
   and after, and why; what came of the day's changes is said once, at its foot. */
function coachLogSheet(){
  var days=[],y=new Date(today()+"T00:00:00Z");y.setUTCDate(y.getUTCDate()-1);y=y.toISOString().slice(0,10);
  coachLog().reverse().forEach(function(e){var d=days[days.length-1];if(!d||d.at!==e.at)days.push(d={at:e.at,l:[]});d.l.push(e);});
  var nums=function(x){return esc(x).replace(/&#?\w+;|[0-9][0-9.,]*/g,function(m){return m.charAt(0)==="&"?m:'<span class="num">'+m+'</span>';});};
  return '<h2>'+esc(t("What the coach changed"))+'</h2>'+days.map(function(d){
    var said=d.l.map(sinceSays),one=said.every(function(x){return x===said[0];});
    return '<section class="clog-g" data-k="cl:'+d.at+'"><h3>'+esc(d.at===today()?t("Today"):d.at===y?t("Yesterday"):pretty(d.at))+'</h3><ol class="clog">'+d.l.map(function(e,i){
      var c=changeSays(e);
      return '<li><b><bdi>'+nums(c.head)+'</bdi></b>'
       +(c.rows.length?'<dl>'+c.rows.map(function(r){return '<div><dt><bdi>'+esc(r[0])+'</bdi></dt><dd>'+(r[1]!==""?'<span class="clog-b">'+nums(String(r[1]))+'</span><span class="vh">'+esc(t("before, now"))+'</span>'+glyph("arrow"):'')+'<b>'+nums(String(r[2]))+'</b></dd></div>';}).join("")+'</dl>':'')
       +c.lines.map(function(l){return '<p>'+(l[0]?'<span>'+esc(l[0])+':</span> ':'')+'<bdi>'+nums(l[1])+'</bdi></p>';}).join("")
       +(c.why?'<p class="clog-w"><span>'+esc(t("Why"))+':</span> <bdi>'+nums(c.why)+'</bdi></p>':'')
       +(one?'':'<p class="clog-o">'+nums(said[i])+'</p>')+'</li>';}).join("")+'</ol>'
     +(one?'<p class="clog-o">'+nums(said[0])+'</p>':'')+'</section>';}).join("");}

/* What came of one change of the coach's, in words. Never "because": the log shows what
   happened after it, not why. */
function sinceSays(e){
  var o=outcomeOf(e),f=function(x,v){x=t(x);Object.keys(v).forEach(function(k){x=x.split("{"+k+"}").join(v[k]);});return x;},out=[];
  if(o.wait)return f("I check what came of it on {d}.",{d:pretty(o.wait)});
  if(o.rate!=null)out.push(Math.abs(o.rate)<0.05?t("Your weight has held steady since."):f(o.rate>0?"Your weight went up about {k} a week since.":"Your weight went down about {k} a week since.",{k:fmtW(Math.abs(o.rate))}));
  if(o.done!=null)out.push(f(o.done===1?"1 workout in the {w} weeks after it.":"{n} workouts in the {w} weeks after it.",{n:o.done,w:o.weeks}));
  if(o.pain!=null&&o.done)out.push(o.pain?f("Pain flagged in {n} of them.",{n:o.pain}):t("No pain flagged in them."));
  if(o.mins)out.push(f("About {n} minutes each.",{n:o.mins}));
  return out.join(" ")||t("Not enough logged since to say.");}

function ytSearch(n){var q=String(n).replace(/\s+-\s+/g," ").trim();
  return "https://www.youtube.com/results?search_query="+encodeURIComponent(S.prefs.lang==="ar"?"طريقة أداء تمرين "+q:"how to "+q+" instructions");}
function exStep(k,label,v,unit){
  return '<div class="exs"><span class="exs-l">'+esc(label)+'</span><div class="exs-c">'
   +'<button class="exs-b" data-exstp="'+k+'" data-d="-1" aria-label="'+esc(t("Less")+" "+label)+'">&minus;</button>'
   +'<span class="exs-v"><input id="e_'+k+'" type="number" inputmode="numeric" value="'+v+'" aria-label="'+esc(label)+'">'
   +(unit?'<i>'+esc(unit)+'</i>':'')+'</span>'
   +'<button class="exs-b" data-exstp="'+k+'" data-d="1" aria-label="'+esc(t("More")+" "+label)+'">+</button></div></div>';}

/* Every session an exercise was logged in, newest first: its date, volume and estimated
   max, and its sets (the History sheet, and the exercise page's History tab). */
function histRows(nm3){
  var rows=[],b="";
  S.sessions.forEach(function(ss){ss.entries.forEach(function(en){
    if(en.name===nm3&&en.sets.length)rows.push({d:ss.date,s:en.sets});});});
  if(!rows.length)return '<p class="tiny">'+t("Nothing recorded yet.")+'</p>';
    var hA=isActivity(nm3);
    rows.forEach(function(r){
      if(hA){
        b+='<div class="card"><div class="row"><span class="tiny">'+pretty(r.d)+'</span></div>'
         +'<div class="num mt" style="font-size:15px">'+r.s.map(function(x){
            return num(x.min)+' '+t("min")+(num(x.km)?' · '+x.km+' km':'')
             +(actRate(nm3,num(x.min),num(x.km))?' · '+actRate(nm3,num(x.min),num(x.km)):'')
             +' · '+t(intensityOf(x.rpe||6)[1])+(x.iv?' · '+ivText(x.iv):'')+(num(x.hr)?' · '+num(x.hr)+' bpm':'')
             +(x.kcal?' · '+fmtN(x.kcal)+tu(" kcal")+'':'');}).join('<br>')+'</div></div>';
        return;}
      /* Nothing lifted counted as a load (a calf raise at body weight): the reps it came
         to, not "0 kg · estimated max —" (owner, 21 Dec). */
      var vR=volume(r.s,nm3,r.d),eR=bestE1RM(r.s,nm3,r.d);
      /* The date, and what was lifted, in words: "30 kg  12 reps  4 sets", a line of its own only for a set that differs (4.63, owner 27 Dec: "simpler,
         easy to understand, remove anything unnecessary"). Warm-ups, totals and
         effort are the day's own page; the estimated max is Progress, the tab beside this one. */
      var bw=bwShare(nm3),work=r.s.filter(function(x){return !x.wu;}),l=[];
      (work.length?work:r.s).forEach(function(x){var z=l[l.length-1],w=num(x.w),n=num(x.r);if(z&&z.w===w&&z.r===n)z.n++;else l.push({w:w,r:n,n:1});});
      b+='<div class="hs-r"><h3>'+pretty(r.d)+'</h3><ul>'+l.map(function(z){
        return '<li>'+(z.w?'<b><bdi>'+(bw?'+':'')+'<span class="num">'+toDisp(z.w)+'</span> '+esc(wUnit())+'</bdi></b>':'')
         +'<span><span class="num">'+z.r+'</span> '+esc(t(z.r===1?"rep":"reps"))+'</span>'+(z.n>1?'<small><span class="num">'+z.n+'</span> '+esc(t("sets"))+'</small>':'')+'</li>';}).join("")+'</ul></div>';});
  if(!hA)b='<section class="card hs">'+b+'</section>';
  return b;}

/* ============================================================ sheets */
var SHEET_KICK={editex:"Exercise",tiex:"Import",recovery:"Recovery",weigh:"Body",weighins:"Body",wgoal:"Body",newex:"Exercise",gen:"Training",newprog:"Training",covpick:"Training",addto:"Exercise",measure:"Body",photo:"Body",steps:"Activity",recovery:"Recovery",
  gear:"Training",likes:"Training",exercise:"Training",exhist:"History",share:"Sharing",coach:"Sharing",
  backup:"Your data",restore:"Your data",set_you:"Settings",set_avatar:"Profile",set_training:"Settings",pimport:"Nutrition",putmeal:"Nutrition",timport:"Training",set_app:"Settings",set_units:"Settings",set_lang:"Settings",set_week:"Settings",set_remind:"Settings",
  set_profiles:"Settings",set_data:"Settings",set_chat:"Settings",set_learned:"Settings",set_knows:"Settings",set_use:"Settings",about:"Settings",plates:"Workout",note:"Workout",tmr:"Workout",text:"Nutrition",exdetail:"Exercise"};
var CFICON={
  leave:'<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M9 16l-4-4 4-4M5 12h11"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  swap:'<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  route:'<path d="M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>'
};
/* The change-workout sheet: each muscle still recovering on the date, how far (in
   tens: the model is an estimate) and the day it is ready by the rest-day rule. */
/* A choice's circle at the end of its row: ticked when it is the one. */
function pickMark(on){return '<span class="exl-n'+(on?' on':'')+'" aria-hidden="true">'+(on?'<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg>':'')+'</span>';}
function recoveryList(iso){
  var st={list:[],planned:false};try{st=muscleStatus(split(),iso);}catch(e){}
  var ms=st.list;
  if(!ms.length)return '<p class="rcv-none">'+esc(t("Every muscle is recovered for this day."))+'</p>';
  /* Folded to one line (owner, 3 Nov: "in a drop down to save space"): how many are still
     recovering and the day all are ready; the arrow opens the muscles. */
  var last=ms.reduce(function(a,x){return x.ready>a?x.ready:a;},ms[0].ready),open=!!(V.fold&&V.fold.rcv);
  return '<section class="rcv fold'+(open?' open':'')+'" aria-label="'+esc(t("How recovered your muscles are"))+'">'
   +'<button class="rcv-h" data-fold="rcv" aria-expanded="'+open+'"><span class="rcv-t">'+esc(t("How recovered your muscles are"))+'</span>'
   +'<span class="rcv-s">'+esc(t("{n} still recovering · all ready {d}")).replace("{n}",'<span class="num">'+ms.length+'</span>').replace("{d}",esc(wdShort(last)))+'</span>'
   +glyph("chev","fold-chev")+'</button><div class="fold-body">'
   +'<ul>'+ms.slice(0,6).map(function(x){return '<li><span class="rcv-m">'+esc(tm(x.m).trim())+'</span>'
     +'<span class="rcv-bar" aria-hidden="true"><i style="width:'+x.pct+'%"></i></span>'
     +'<span class="rcv-p num">≈'+x.pct+'%</span><span class="rcv-d">'+esc(t("ready {d}").replace("{d}",wdShort(x.ready)))+'</span></li>';}).join("")+'</ul>'
   +(ms.length>6?'<p class="rcv-n">'+esc(t("+{n} more, nearly recovered.").replace("{n}",ms.length-6))+'</p>':'')
   +'<p class="rcv-n">'+esc(t("An estimate from the sets you logged and a day of rest between sessions on the same muscles, rounded to tens."))
   +(st.planned?' '+esc(t("Workouts planned before this day count as done.")):'')+'</p></div></section>';}
/* The change-workout sheet's words: muscles as a short list, a date as its weekday. */
function listOf(ms){var a=ms.slice(0,3).map(function(m){return tm(m).trim().toLowerCase();}),ar=S.prefs&&S.prefs.lang==="ar";
  return a.length<2?a.join(""):a.slice(0,-1).join(ar?"، ":", ")+(ar?" و":" "+t("and")+" ")+a[a.length-1];}
function wdShort(iso){return dfmt(new Date(iso+"T00:00:00"),{weekday:"short"});}
var glyphI='<span class="swnote-i" aria-hidden="true"></span>';

/* Cardio: the stage to train at and the zones (engine/zones.js), at the top of Cardio &
   Sports. Heart rates where they are the person's own; feel otherwise. */
var ZFEEL={1:"Easy: you can talk comfortably",2:"Talking in full sentences gets hard",3:"Short phrases only",4:"You can hardly speak"};
var STAGE_DO={1:"Steady, in zone 1. Start around 15 minutes three times a week and add a few minutes each week, no more than a tenth more a week.",
  2:"Intervals: a minute just above VT1 (zone 2), then three minutes in zone 1, repeated; warm up and cool down 5–10 minutes. New to intervals: alternate these with steady days.",
  3:"Mostly zone 1 with short zone 2 and 3 intervals, zone 2 the longer ones. Rotate an easy, a medium and a hard day. Never zone 4.",
  4:"Mostly zone 1, with brief intervals up through zone 4: about 10 seconds in zone 4, then a minute in zone 1 as the gauge. If your heart rate has not come down in that minute, stay in zone 1 for the rest of the session."};
function cardioCard(){
  var p=S.profile||{},z=zonesFor(p),st=stageFor(p,S.sessions,today(),{cardio:function(n){var a=actInfo(n);return !!(a&&a.grp==="Cardio");}});
  /* One line until asked (owner, 19 Dec: "taking too much space … could be collapsed or
     placed inside a ? icon"): the title and the stage, and ? to open the rest. Open or
     shut is kept across a redraw (V.zopen, app.js toggle). */
  var h='<details class="zcard" data-k="zcard"'+(V.zopen?' open':'')+'><summary class="zc-h"><b>'+esc(t("Your cardio"))+'</b><span class="zc-st">'+esc(t("Stage {n}").replace("{n}",st.stage))+'</span>'
   +'<span class="zc-q" aria-hidden="true">?</span></summary>'
   +'<p class="zc-do">'+esc(t(STAGE_DO[st.stage]))+'</p>';
  if(st.needVT1)h+='<p class="zc-next">'+esc(t("Three easy 30-minute sessions this week: you are ready for intervals. Do the talk test first to find your zones."))+'</p>';
  else if(st.needVT2)h+='<p class="zc-next">'+esc(t("Ready for harder intervals: add your VT2 heart rate to unlock stage 3."))+'</p>';
  else if(st.stage===1)h+='<p class="zc-next">'+esc(t("Stage 2 opens after three easy sessions of 30 minutes or more in a week."))+'</p>';
  h+='<ul class="zrows">'+z.rows.filter(function(r){return st.stage>=4||r.zone<=Math.max(2,Math.min(3,st.stage));}).map(function(r){
    /* The figure isolated from its unit, so Arabic keeps "<145" and "145–154" in order. */
    var fig=r.min||r.max?(r.min&&r.max?r.min+"–"+r.max:r.min?r.min+"+":"<"+(r.max+1)):"";
    var bpm=fig?'<bdi dir="ltr">'+esc(fig)+'</bdi> '+esc(t("bpm")):"";
    return '<li><span class="zn">'+esc(t("Zone {n}").replace("{n}",r.zone))+'</span><span class="zf">'+esc(t(ZFEEL[r.zone]))+'</span>'
      +'<span class="zb num">'+(bpm||esc(t("RPE {a}–{b}")).replace("{a}–{b}",'<bdi dir="ltr">'+r.rpe.min+"–"+r.rpe.max+'</bdi>'))+'</span></li>';}).join("")+'</ul>';
  if(z.feelOnly)h+='<p class="zc-note">'+esc(t("Your medication can change your heart rate, so go by feel and the talk test, not a number."))+'</p>';
  else if(!z.measured&&z.hrmax)h+='<p class="zc-note">'+esc(t("Estimated maximum heart rate about {n} bpm (208 − 0.7 × age): a starting point only.").replace("{n}",z.hrmax))+'</p>';
  /* Stage 3 for an experienced lifter with a modest goal: their choice (zones.js can3). */
  if(st.can3)h+='<p class="zc-next">'+esc(t(p.cardio3?"You chose stage 3 with your experience: it's usually kept for performance goals.":"Stage 3 is usually kept for performance goals. With your experience you can choose it."))
    +' <button class="blk-optb" data-cardio3="'+(p.cardio3?"0":"1")+'">'+esc(t(p.cardio3?"Back to stage 2":"Use stage 3"))+'</button></p>';
  /* Stage 4: the advanced athlete's choice (engine/zones.js can4). */
  if(st.can4)h+='<p class="zc-next">'+esc(t(p.cardio4?"You chose stage 4: maximal performance in short bursts, not maximal effort. Signs of overtraining (poor sleep, heavy fatigue, falling performance) mean back to stage 3."
      :"Stage 4 is open to you: very short zone 4 intervals for anaerobic power. A choice for advanced athletes, not a requirement."))
    +' <button class="blk-optb" data-cardio4="'+(p.cardio4?"0":"1")+'">'+esc(t(p.cardio4?"Back to stage 3":"Use stage 4"))+'</button></p>';
  if(!z.feelOnly)h+='<button class="btn g zc-set" data-zones="1">'+esc(t(z.measured?"Change your zones":"Find your zones"))+'</button>';
  return h+'</details>';}
/* The pain sheet's areas: the plan's work-around keys (engine/plan.js AVOID) and the
   neck, which the book covers but no lift is steered away from. */
var HURT_AREAS=[["knee","Knee"],["back","Lower back or hip"],["shoulder","Shoulder"],["wrist","Wrist or elbow"],["ankle","Ankle or foot"],["neck","Neck"]];
/* What protects each area, paraphrased from injuries.js REGIONS and imbalances.js
   INJURY_EFFECTS; the wrist has no entry there, so it gets none here. */
var HURT_NOTE={knee:"Knees are protected by good technique (knees tracking over the toes), supportive shoes, a thorough warm-up, and regular strength and flexibility work. The ankle and hip often decide how the knee moves.",
  back:"A strong, stable core protects the lower back: keep the spine neutral under load, and keep up core stability work.",
  shoulder:"Keep overhead work to what you can control, keep up upper-body flexibility, and leave out swinging (kipping) pull-ups. An injured shoulder often needs its rotator cuff strengthened again.",
  ankle:"An ankle hurt once is easily hurt again until it is made strong and stable: balance work helps. Trouble here can travel up to the knee, hip and back.",
  neck:"Neck pain often comes from the head drifting forward. Keep your head in line with your body as you lift, and look up from the phone between sets."};
function hurtNote(area){
  if(!area)return "";
  var since=addDays(today(),-28),n=0;
  (S.sessions||[]).forEach(function(s){if(s.date>=since&&(s.entries||[]).some(function(e){return e.painArea===area;}))n++;});
  var lim=((S.profile||{}).limits||[]).indexOf(area)>=0,canAvoid=/^(knee|back|shoulder|wrist|ankle)$/.test(area);
  return '<div class="hurt-note">'+(HURT_NOTE[area]?'<p>'+esc(t(HURT_NOTE[area]))+'</p>':'')
   +(n?'<p class="hurt-rep">'+esc(t(n===1?"It hurt there once already in the last four weeks: worth getting it looked at.":"It has hurt there in {n} sessions in the last four weeks: get it looked at before training through it.").replace("{n}",n))+'</p>':'')
   +(canAvoid&&!lim?'<button class="btn g sm" data-hurtavoid="'+area+'">'+esc(t("Steer my plan away from it"))+'</button>'
     :canAvoid?'<p class="hurt-ok">'+esc(t("Your plan already works around it."))+'</p>':'')+'</div>';}
/* A row's round icon (the ⋯ sheet, 3.36: the other app's menu of rows). */
function ici(g){return '<span class="ici" aria-hidden="true">'+glyph(g)+'</span>';}
/* Figures in a sentence kept in .num, so bidi does not reorder them. */
function numsS(x){return esc(x).replace(/&#?\w+;|[0-9][0-9.,]*/g,function(m){return m.charAt(0)==="&"?m:'<span class="num">'+m+'</span>';});}
/* A tempo ("2-0-2-0", the book's order: lower, pause, lift, pause) as four rows, each part
   and its seconds; 0 is no pause, X as fast as you can. */
function tempoRows(tp){
  var p=String(tp).split("-"),L=["Lowering","Pause at the bottom","Lifting","Pause at the top"];
  return '<div class="list se-tempo">'+L.map(function(l,i){var v=p[i];
    var val=v==="X"?t("Explosive"):v==="0"?t("None"):numsS(t("{n} s").replace("{n}",v));
    return '<div class="item"><span>'+esc(t(l))+'</span><b>'+val+'</b></div>';}).join("")+'</div>';}
/* How it is done and its common mistakes, inside their panel. wait: the steps are on their way and four lines hold
   their place: the page never waits for them (owner, 27 Dec: taps that did nothing on a slow connection). */
function howHtml(n,yt,wait){
  var words=wordsOf(patternOf(n),muscleOf(n));
  var steps=exSteps(n)||CUES[words]||CUES.Isolation,allSteps=!!V.exsteps,few=steps.length<=4;
  /* The setup first, as short lines with their name: it decides the exercise as much as the movement does (owner, 27 Dec). */
  var set=!wait&&exSetup(n);
  /* Done with what is in the house: how to load it (js/data/gearart.js "bags"). */
  if(!wait&&S.kit&&S.kit.indexOf("bags")>=0&&S.kit.indexOf("db")<0&&/bags/.test(needsOf(n,exRec(n))||""))
    set=[[t("With bags"),t("Fill both the same. A litre of water is a kilo: log what you hold in each hand.")]].concat(set||[]);
  var b='<div class="pn-h"><h3>'+t("How to do it")+'</h3>'+yt+'</div>'+(set?'<h4 class="exd-sub">'+t("Set up")+'</h4><dl class="exd-set">'
    +set.map(function(x){return '<div><dt>'+esc(t(x[0]))+'</dt><dd dir="auto">'+esc(x[1])+'</dd></div>';}).join("")+'</dl><h4 class="exd-sub">'+t("Technique")+'</h4>':'')
    +'<ol class="exd-steps"'+(wait?' aria-busy="true"':'')+'>';
  if(wait)for(var w=0;w<4;w++)b+='<li class="exd-step wait" aria-hidden="true"><span class="exd-num"></span><p><i class="skelbar"></i><i class="skelbar"></i></p></li>';
  else (few||allSteps?steps:steps.slice(0,3)).forEach(function(c,i){
    b+='<li class="exd-step"><span class="exd-num num" aria-hidden="true">'+(i+1)+'</span><p dir="auto">'+esc(t(c))+'</p></li>';});
  b+='</ol>';
  if(!few&&!wait)b+='<button class="exd-more" data-exsteps="1" aria-expanded="'+allSteps+'"><span>'+esc(allSteps?t("Show less"):t("Show all {n}").replace("{n}",steps.length))+'</span><span class="ico ico-cdown" aria-hidden="true"></span></button>';
  b+='<button class="exd-more" data-exmiss="1" aria-expanded="'+!!V.exmiss+'"><span>'+t("Common mistakes")+'</span><span class="ico ico-cdown" aria-hidden="true"></span></button>';
  if(V.exmiss){
    b+='<ul class="exd-miss" data-k="exmiss">';
    mistakesFor(n,words).forEach(function(c){b+='<li><b aria-hidden="true">\u00d7</b><span>'+esc(t(c))+'</span></li>';});
    b+='</ul>';}
  return b;}
/* Only that panel is drawn again, once, when they come; after five seconds without them, the short lines. */
var NOSTEPS=null,WAITS=null;
function awaitSteps(n){
  if(WAITS===n)return;WAITS=n;NOSTEPS=null;
  function fill(){if(WAITS!==n)return;WAITS=null;
    var el=document.querySelector("#sheet .exd-how"),yt=el&&el.querySelector(".exd-yt");
    if(el&&el.querySelector(".wait")&&V.sheet==="exdetail"&&V.sd&&V.sd.name===n)el.innerHTML=howHtml(n,yt?yt.outerHTML:"",false);}
  loadInstructions(function(){if(stepsToCome(n))NOSTEPS=n;fill();});
  setTimeout(function(){if(WAITS===n){NOSTEPS=n;fill();}},5000);}
/* What could be done instead of a machine that is taken (engine/plan.js busyAlts), and why each. */
function busyHere(e){
  var tk={},dn={},a=S.active;a.entries.forEach(function(x){tk[x.name]=1;});
  (S.sessions||[]).slice(0,80).forEach(function(x){(x.entries||[]).forEach(function(y){if((y.sets||[]).length)dn[y.name]=1;});});
  return busyAlts(e.name,{gear:S.gear,limits:limitsOf(S.profile),skip:S.skip||[],taken:tk,done:dn,fav:isFav});}
function busySays(x){
  var l=null;if(x.done)(S.sessions||[]).some(function(s){return (s.entries||[]).some(function(e){if(e.name===x.name&&(e.sets||[]).length){l=e.sets[e.sets.length-1];return true;}});});
  return esc(t(x.e||"Other"))+' · '+(l&&num(l.w)>0?esc(t("last time"))+' <span class="num">'+esc(fmtW(num(l.w)))+' × '+num(l.r)+'</span>':esc(t(x.same?"the same movement":"the same muscle")));}

function vSheet(){
  if(!V.sheet)return "";
  var b="";
  /* Two generic sheets stand in for every native prompt() and confirm(). Native
     dialogs cannot be styled, look wrong in a standalone PWA, and are blocked
     outright in some embedded browsers. */
  /* The ask prompt is a dialog, not a sheet: a card rounded all the way round, held in
     the part of the screen the keyboard leaves. As a bottom sheet the keyboard pushed it
     up the screen with its square bottom edge showing, and it jumped when the keyboard
     went. Cancel and the main action sit side by side under the field.
     A name needs no "Name" label over it — the title says what is being named — and the
     word is what made iOS offer to fill the field from your contacts. */
  /* Profile's settings sheets are written in settings.js. */
  var sset=settingsSheet(V.sheet);
  if(sset!==null)b=sset;
  /* The account and the commitment board are written in cloudsheets.js. */
  else if(cloudSheet(V.sheet)!==null)b=cloudSheet(V.sheet);
  else if(V.sheet==="ask"){
    var o=V.sd||{};
    return '<div class="sheet dlg" data-close="1">'
     +'<div class="sheetbox dlgbox" data-stop="1" role="dialog" aria-modal="true" aria-labelledby="askt">'
     +'<h2 id="askt">'+esc(o.title||"")+'</h2>'
     +(o.body?'<p class="dlg-b">'+esc(o.body)+'</p>':'')
     +(o.label?'<label class="dlg-l" for="askv">'+esc(o.label)+'</label>':'')
     +'<input id="askv" class="dlg-in" type="'+(o.numeric?"number":"text")+'"'
     +(o.numeric?' inputmode="decimal"':'')
     +(o.label?'':' aria-labelledby="askt"')
     +' value="'+esc(o.value==null?"":o.value)+'" placeholder="'+esc(o.ph||"")+'"'
     +' autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done">'
     +'<div class="dlg-acts"><button class="btn g" data-close="1">'+esc(t("Cancel"))+'</button>'
     +'<button class="btn" data-askok="1">'+esc(o.cta||t("Save"))+'</button></div>'
     +'</div></div>';
  }
  else if(V.sheet==="confirm"){
    var c=V.sd||{};
    /* An optional second action, between the primary and Cancel. One sheet asks three
       questions rather than two — used by the leave-workout prompt, where keeping the
       workout is the primary and discarding it is a real but secondary choice. It is
       styled .danger rather than .btn so the two cannot be confused at a glance. */
    /* Centred, with an optional icon, pill buttons in sentence case. The secondary
       action is a quiet red text button under the other two, so it reads as the real
       but rarer choice it is; Cancel can be renamed ("Keep training") where plain
       Cancel would be ambiguous. */
    b='<div class="cf'+(c.icon==="trash"||c.danger?' bad':'')+'">'
     +(c.icon&&CFICON[c.icon]?'<span class="cf-i'+(c.icon==="trash"?' bad':'')+'" aria-hidden="true"><svg viewBox="0 0 24 24">'+CFICON[c.icon]+'</svg></span>':'')
     +'<h2>'+esc(c.title||"")+'</h2>'
     +(c.body?'<p class="cf-b">'+esc(c.body)+'</p>':'')
     +'<div class="cf-acts">'
     +hb('<button class="btn cf-ok" data-confirmok="1">'+esc(c.cta||t("Delete"))+'</button>')
     /* mid: a second real choice beside the primary, as plain as Cancel. */
     +(c.mid?'<button class="btn g cf-mid" data-confirmmid="1">'+esc(c.mid)+'</button>':'')
     +'<button class="btn g cf-no" '+(c.back?'data-restore="1"':'data-close="1"')+'>'+esc(c.cancel||t("Cancel"))+'</button>'
     /* altbad: the second choice is the one that deletes, so it reads in danger red. */
     +(c.alt?'<button class="cf-alt'+(c.altbad?' bad':'')+'" data-confirmalt="1">'+esc(c.alt)+'</button>':'')
     +'</div></div>';
  }
  else if(V.sheet==="exercise"){
    var q=V.exq.toLowerCase();
    var target=(V.sd&&V.sd.like)||null,swapping0=!!(V.sd&&(V.sd.replace||V.sd.swaplive));
    /* Token matching, not substring: names carry qualifiers, so "incline bench" has
       to find "Barbell Incline Bench Press - Medium Grip" whichever order the words
       are typed in. Same matcher the food search uses. */
    var list=LIB.filter(function(l){
      /* The exercise being replaced is not one of its own alternatives. It ranked
         near the top of its own list, because it scores full marks against itself. */
      if(V.sd&&(V.sd.replace||V.sd.swaplive)&&l[0]===target)return false;
      if(V.exm!=="All"&&l[1]!==V.exm)return false;
      if(V.exe&&V.exe!=="All"&&l[2]!==V.exe)return false;
      if(q&&!found(q,exHay(l)))return false;
      if(!V.showAll&&!pickable(l[0]))return false;
      return true;});
    /* Zero hits only, exactly as in the food search: a near miss is offered under
       "Did you mean…", never chosen for you. */
    var guess=[];
    if(q&&!list.length){
      var pool=LIB.filter(function(l){return V.showAll||pickable(l[0]);});
      guess=fuzzyRank(q,pool,function(l){return [l[0]];},6)
        .map(function(r){return r.item;});
    }
    /* Replacing: what trains the same thing comes first — the same movement pattern
       (js/data/movement.js) on the same main muscle — and is set apart above the rest.
       It follows the filters like everything else, so "Dumbbell" with no dumbbell bench
       to hand shows the dumbbell ways to do the same push. For pain, the same movement
       loaded another way ranks first: other equipment, then the steadier machines and
       cables. */
    var LIMS=limitsOf(S.profile),same=[],tmv=target?movementOfEx(target):"",pain=!!(V.sd&&V.sd.pain);
    if(target){
      var tmus=muscleOf(target),te=(exRec(target)||{}).e;
      list.sort(function(a,b){
        function sc(l){var s2=0;
          if(l[1]===tmus)s2+=4; if(movementOfEx(l[0])===tmv)s2+=3;
          if(pain){if(l[2]!==te)s2+=2;if(l[2]==="Machine"||l[2]==="Cable")s2+=1;}
          else if(l[2]===te)s2+=2;
          if(isFav(l[0]))s2+=2; return -s2;}
        return sc(a)-sc(b);});
      if(swapping0&&tmv&&!V.exq)same=list.filter(function(l){return l[1]===tmus&&movementOfEx(l[0])===tmv&&!avoids(l[0],LIMS);}).slice(0,8);}
    /* Into a workout: the favourites, what was done before, the program's own, then the
       lifts the built-in programs use, as the library orders them (not from "3/4 Sit-Up"). */
    else if(V.sd&&V.sd.addlive){var fam=familiar(),did={},inP={},pr=split();
      (S.sessions||[]).slice(0,60).forEach(function(x){(x.entries||[]).forEach(function(e){if((e.sets||[]).length)did[e.name]=1;});});
      (pr&&pr.days||[]).forEach(function(d){d.ex.forEach(function(e){inP[e.name]=1;});});
      var rk=function(n){return (isFav(n)?8:0)+(did[n]?4:0)+(inP[n]?3:0)+(fam[n]?2:0);};
      list.sort(function(a,b){return rk(b[0])-rk(a[0]);});}
    else list.sort(function(a,b){return (isFav(b[0])?1:0)-(isFav(a[0])?1:0);});
    /* Asked for by name, the name comes first, as on the library page. */
    if(q){var fit={};list.forEach(function(l){fit[l[0]]=nameFit(q,l[0],exName(l[0]));});list.sort(function(a,b){return fit[b[0]]-fit[a[0]];});}
    /* What the plan keeps away from comes last in what is offered, never hidden (3.88). */
    if(!q&&LIMS.length)list=list.filter(function(l){return !avoids(l[0],LIMS);}).concat(list.filter(function(l){return avoids(l[0],LIMS);}));
    if(same.length)list=list.filter(function(l){return same.indexOf(l)<0;});
    list=list.slice(0,80);
    /* Swapping the live exercise is a replacement too — it titled itself "Add
       exercise", which is what the sheet does in its other mode, not this one. */
    var swapping=!!(V.sd&&(V.sd.replace||V.sd.swaplive));
    /* The same search as the library page: the pill field, the two filter rows, the
       rows with their pictures. Everything above the results is fixed in place and
       only the results scroll, so nothing can slide up behind the field. */
    /* Into a workout under way: rows and cards are ticked, and go in together (3.72). As
       cards or rows, as the library is shown. */
    var picks=V.sd&&V.sd.addlive&&V.sd.pick&&S.active?V.sd.pick:null,cards=!!picks&&!(S.prefs&&S.prefs.exgrid===false);
    var inW={};if(picks)S.active.entries.forEach(function(e){inW[e.name]=1;});
    b='<div class="srch-top"><div class="shh srch-title"><span class="shk">'+t("Training")+'</span>'
     +'<h2>'+t(swapping?"Replace Exercise":picks?"Add exercises":"Add exercise")+'</h2></div>';
    /* The frame names what is being replaced before listing what could replace it. */
    if(swapping&&target)
      b+='<div class="exswapfrom srch-hide"><div style="min-width:0">'
       +'<div class="exswapfrom-k">'+t("Current exercise")+'</div>'
       +'<div class="exswapfrom-n">'+esc(exName(target))+'</div></div>'
       +'<span class="exswapfrom-b">'+t("SWAPPING")+'</span></div>';
    b+='<div class="libq"><span class="ico ico-search" aria-hidden="true"></span>'
     +'<input id="exq" type="search" placeholder="'+t("Search exercises, muscles, gear")+'\u2026" value="'+esc(V.exq)+'" '
     +'autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="search"'
     +' aria-label="'+t("Search exercises, muscles, gear")+'">'
     +(V.exq?'<button class="libq-x" data-clearexq="1" aria-label="'+t("Clear")+'">\u2715</button>':'')+'</div>'
     +muscleRail(false)+exBar(false)+'</div>';
    /* The frame's result row: picture, name, then variant · muscle · equipment ·
       difficulty, then the action. The muscle only earns a slot when the muscle
       filter is not already showing it. Picking one adds it and returns to the day. */
    var NOT={easy:"Hard to start with: your plan has an easier one",floor:"Lies down: not for your health",skip:"You left it out of your plans"};
    function whyNot(n){for(var i=0;i<LIMS.length;i++)if(avoids(n,[LIMS[i]]))return LIMS[i];return "";}
    function exRow(l,k){
      var meta=[exVariant(l[0])?esc(t(exVariant(l[0]))):"",
                V.exm==="All"?tm(l[1]):"",
                t(l[2]),t(difficultyOf(l[0]))].filter(Boolean).join(" \u00b7 ");
      /* What the person's limits or a health condition rule out is still there, marked, and
         asks before it goes in (handlers/train.js pickex). */
      var no=avoids(l[0],LIMS),tk=!!picks&&picks.indexOf(l[0])>=0;
      if(picks&&inW[l[0]])meta=t("In this workout")+" \u00b7 "+meta;
      if(cards)return '<div class="excard pkcard'+(tk?' on':'')+(no?' pkwarn':'')+'" data-k="'+k+':'+esc(l[0])+'"><button class="excard-m" data-pickex="'+esc(l[0])+'" aria-pressed="'+tk+'">'
       +'<span class="excard-p">'+thumb(l[0],150)+'</span><span class="excard-n">'+esc(exName(l[0]))+'</span><span class="excard-s">'+(inW[l[0]]?esc(t("In this workout")):tm(l[1]))+'</span>'
       +(no?'<span class="pk-no">'+esc(t(NOT[whyNot(l[0])]||"Loads an area you're working around"))+'</span>':'')
       +'<span class="pkc-t" aria-hidden="true">'+(tk?glyph("check"):'')+'</span></button>'
       +'<button class="pkinfo" data-pkinfo="'+esc(l[0])+'" aria-label="'+esc(t("About {ex}").replace("{ex}",exName(l[0])))+'">'+glyph("info")+'</button></div>';
      /* Backlog item 5: the row adds (or swaps) as before; the ⓘ beside it, a button of its
         own with its own 44-px target, opens the exercise first and adds nothing. */
      return '<div class="pkline" data-k="'+k+':'+esc(l[0])+'"><button class="trow libtrow pkrow'+(no?' pkwarn':'')+(tk?' on':'')+'" data-pickex="'+esc(l[0])+'"'+(picks?' aria-pressed="'+tk+'"':'')+'>'+thumb(l[0],48)
       +'<span><span class="trow-n">'+esc(exName(l[0]))+'</span><span class="trow-s">'+meta+'</span>'
       +(no?'<span class="pk-no">'+esc(t(NOT[whyNot(l[0])]||"Loads an area you're working around"))+'</span>':'')+'</span>'
       +(swapping?'<span class="pkswap">'+t("Swap")+'</span>'
          :'<span class="pkadd" aria-hidden="true">'+(tk?glyph("check"):'+')+'</span>')+'</button>'
       +'<button class="pkinfo" data-pkinfo="'+esc(l[0])+'" aria-label="'+esc(t("About {ex}").replace("{ex}",exName(l[0])))+'">'+glyph("info")+'</button></div>';}
    b+='<div class="srch-body"><p class="srch-n srch-hide">'
     +(target?t("Best alternatives first.")+' ':'')
     +(list.length+same.length)+' '+t("shown")+(S.gear&&S.gear.length&&!V.showAll?', '+t("matched to your equipment"):'')+'.</p>';
    if(same.length){
      b+='<div class="overline pksame-h">'+esc(t(pain?"The same movement, loaded another way":"Trains the same thing"))
       +' · '+esc(t(movementLabel(tmv)))+'</div><div class="card tdays pksame">';
      same.forEach(function(l){b+=exRow(l,"sm");});
      b+='</div>';
      if(list.length)b+='<div class="overline pksame-h">'+t("Everything else")+'</div>';}
    if(list.length){
      b+='<div class="'+(cards?'exgrid':'card tdays')+'">';
      list.forEach(function(l){b+=exRow(l,"ex");});
      b+='</div>';}
    if(!list.length&&!same.length&&guess.length){
      b+='<div class="overline" style="margin-top:var(--s2)">'+t("Did you mean")+'\u2026</div><div class="'+(cards?'exgrid':'card tdays')+'">';
      guess.forEach(function(l){b+=exRow(l,"gs");});
      b+='</div>';
    }
    if(!list.length&&!same.length&&!guess.length)b+=empty("search",
      V.exq?t("Nothing matches")+" \u201c"+esc(V.exq)+"\u201d":t("Nothing matches those filters"),
      S.gear&&S.gear.length&&!V.showAll
        ?t("You may have filtered it out with your equipment, or it may not be in the library.")
        :t("Your gym may call it something else, or it may not be in the library at all."),
      '<button class="btn" data-customex="1">'+t("Add it yourself")+'</button>');
    b+='<button class="btn g" data-showall="1">'
     +t(V.showAll?"Only what I can do":"Show everything, including gear I lack")+'</button></div>';
    if(picks&&picks.length)b+='<div class="srch-foot" data-k="pkfoot">'+hb('<button class="btn" data-addpicked="1">'
     +(picks.length===1?esc(t("Add 1 exercise")):'<span>'+esc(t("Add {n} exercises")).replace("{n}",'<bdi class="num">'+picks.length+'</bdi>')+'</span>')+'</button>')+'</div>';
  }
  /* The session's overflow. Canvas screen 4 leaves two links under the set table and
     nothing else, so the five infrequent actions live here instead of in a six-button
     row competing with the set you are trying to log. Nothing was dropped. */
  /* Today's exercises at a glance, from the session title: where each one stands, and
     a tap to go to it. The order is the workout's; supersets keep their letters. */
  /* Another session today (owner, 27 Oct): any training day of the program, the ones
     done today ticked, or a run, a class, a sport. */
  else if(V.sheet==="planschedule")b=scheduleEditor();
  else if(V.sheet==="planmore")b=programOptions();
  else if(V.sheet==="another"||V.sheet==="pastlog"){
    /* One more session, today or on a day gone by (3.78, owner 22 Dec: the past day's sheet
       held the program's days only, "can I log past cardio that day? … can I log 2?"). The
       same choices either way; a past one is saved under its date, with no time. */
    var pd=V.sheet==="pastlog"?V.sd.date:"",on=pd||today(),asp=split(),doneT={};
    var had=(S.sessions||[]).filter(function(s){return s.date===on;});had.forEach(function(s){if(s.dayId)doneT[s.dayId]=1;});
    var anyT=had.length,adays=(asp?asp.days:[]).filter(function(d){return d.ex.length;}),pin=pd&&asp&&asp.schedule==="week"?pinnedOn(asp,pd):null;
    /* The day the plan had there comes first, marked. */
    if(pin)adays=adays.slice().sort(function(a,b){return (b.id===pin.id)-(a.id===pin.id);});
    b=pd?'<div class="se-top"><span class="se-k">'+esc(pretty(pd))+'</span><h2>'+t("Log a past workout")+'</h2><p class="shsub">'
       +esc(t(anyT?"Add another: what is logged on this day stays.":"What did you do? Add as many as you did, one at a time."))+'</p></div>'
     :'<div class="se-top"><h2>'+t(anyT?"Start another session":"Add another session today")+'</h2><p class="shsub">'
       +esc(t(anyT?"Today's first session stays as it is.":"Today only. Your planned workout stays too."))+'</p></div>';
    if(pd&&anyT)b+='<div class="dl-also past-had">'+had.map(sessRow).join("")+'</div>';
    b+='<div class="exl pick">';
    var apics=asp?dayPicsOf(asp):{};
    adays.forEach(function(d){
      b+='<button class="exl-row'+(doneT[d.id]?' did':'')+'" '+(pd?'data-pastday="'+esc(pd)+'|'+esc(d.id)+'"':'data-startday="'+esc(d.id)+'"')+'>'
       +dayCover(asp,d,"pickph",false,apics)
       +'<span class="exl-t"><b>'+esc(planName(d.name))+'</b><small><bdi class="num">'+d.ex.length+'</bdi> '+t(d.ex.length===1?"exercise":"exercises")+(doneT[d.id]?' · '+t(pd?"logged":"done today"):'')+'</small></span>'
       +(pin&&pin.id===d.id&&!doneT[d.id]?'<span class="tnext best">'+t("Planned")+'</span>':'')
       +'<span class="exl-n" aria-hidden="true">'+(doneT[d.id]?'<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg>':'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>')+'</span></button>';});
    /* A workout made now lives here, for someone asking for an extra session (owner, 23 Dec:
       its own card on Training was unnecessary: it competed with today's workout). */
    /* Workouts kept from the history (js/ui/daylog.js), to do again. */
    if((S.savedW||[]).length)b+='</div><h3 class="dv-h">'+esc(t("Saved workouts"))+'</h3><div class="exl">'+S.savedW.map(function(k){
      return '<div class="exl-r" data-k="sw:'+esc(k.id)+'"><button class="exl-row" data-savedgo="'+esc(k.id)+'"><span class="exl-n" aria-hidden="true">'+glyph("star")+'</span><span class="exl-t"><b>'+esc(planName(k.name)||t("Workout"))+'</b><small><bdi class="num">'+k.entries.length+'</bdi> '+esc(t(k.entries.length===1?"exercise":"exercises"))+'</small></span></button>'
       +'<button class="exl-grip" data-savedrm="'+esc(k.id)+'" aria-label="'+esc(t("Take {x} off").replace("{x}",planName(k.name)))+'">'+glyph("close")+'</button></div>';}).join("");
    var more=function(a,ic,w){return '<button class="exl-row" '+a+'><span class="exl-ic" aria-hidden="true">'+ic+'</span><span class="exl-t"><b>'+esc(t(w))+'</b></span><span class="ico ico-chev" aria-hidden="true"></span></button>';};
    b+='</div><div class="exl pick more">'+more('data-startempty="1"',glyph("dumbbell"),pd?"Another workout, exercise by exercise":"Start an empty workout")
     +(pd?'':more('data-gen="1"',glyph("spark"),"Make one from what's recovered"))
     +more('data-actsheet="1"',actIcon("Running",24),"A run, a class or a sport")+'</div>';
  }
  else if(V.sheet==="exlist"){
    var la=S.active;
    if(!la)return "";
    b='<h2>'+t("Today's exercises")+'</h2>'
     +'<p class="sub" style="margin:2px 0 14px">'+esc(planName(la.dayName))+'</p><div class="exl">';
    la.entries.forEach(function(x,i){
      var rws=rowsFor(x),dn=Math.min(x.sets.length,rws),cur=i===V.logIdx,fin=x.sets.length>=rws;
      var gl=groupLabel(la.entries,i);
      /* Each row moves by its grip (owner, 27 Oct): today's order, not the program's. */
      b+='<div class="exl-r" data-rowid="le'+i+'"><button class="exl-row'+(cur?' on':'')+(fin?' did':'')+'" data-jumpl="'+i+'"'+(cur?' aria-current="step"':'')+'>'
       +'<span class="exl-n" aria-hidden="true">'+(fin?'<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg>':(gl||(i+1)))+'</span>'
       +'<span class="exl-t"><b>'+esc(exName(x.name))+'</b><small>'+esc(tm(muscleOfEntry(x)))
       +' \u00b7 <bdi class="num">'+dn+'/'+rws+'</bdi> '+t(isActivity(x.name)?"bouts":"sets")+'</small></span>'
       +(cur?'<span class="exl-cur">'+t("Current")+'</span>':'')
       +'</button>'
       +(la.entries.length>1?'<button class="exl-grip" data-grip="le'+i+'" aria-label="'+esc(t("Move")+" "+exName(x.name))+'">'+GRIPSVG+'</button>':'')
       +'</div>';});
    b+='</div><button class="btn g" data-addlive="1">'+t("Add an exercise")+'</button>';
  }
  else if(V.sheet==="sessmore"){
    var sm=S.active,smE=sm&&sm.entries[V.logIdx];
    if(!sm)return "";
    /* Only what is nowhere else on the screen (owner, 27 Oct): how to do it is ⓘ, the
       plates are under the weight, and finishing or throwing the workout away is the
       close button's question. The coach is here since WP-3 (the header keeps four
       controls). */
    /* "Workout", as Today calls it (the key with the space: the Arabic is the definite
       «التمرين», where the bare word is «تمرين»). */
    /* The workout so far, in three figures (owner, 19 Dec): the clock (tickSession keeps
       it running), the volume (Σ weight × reps, working sets) and the sets logged. */
    var smSets=0;sm.entries.forEach(function(e){(e.sets||[]).forEach(function(x){if(!x.wu)smSets++;});});
    b='<h2>'+t("Workout ").trim()+'</h2>'
     +'<p class="sub" style="margin:2px 0 12px">'+esc(smE?exName(smE.name):planName(sm.dayName))+'</p>'
     /* A tap on the figures opens the live stats (3.36, js/ui/lstats.js). */
     +'<button class="smsum" data-k="smsum" data-sheet="lstats" aria-label="'+esc(t("Live stats"))+'"><span><small>'+esc(t("Duration"))+'</small><b class="num" id="smDur" dir="ltr">'+mmss(sessionClock(sm).ms/1000)+'</b></span>'
     +'<span><small>'+esc(t("Volume"))+'</small><b class="num">'+fmtN(toDisp(Math.round(sessionVolume(sm))))+' <i>'+esc(wUnit())+'</i></b></span>'
     +'<span><small>'+esc(t("Sets"))+'</small><b class="num">'+smSets+'</b></span><span class="ico ico-chev smsum-c" aria-hidden="true"></span></button>'
     /* Finishing first: neither view has a Finish at its top. */
     +'<button class="btn" data-sessfinish="1">'+t("Finish workout")+'</button>'
     +'<div class="list icl">'
     /* The two views of the workout, first (owner, 26 Dec: "name this option list view, and
        make it in the three dots"). */
     +(!smE||warmShown(sm)?'':listOn(sm)?'<button class="item" data-wkview="focus">'+ici("target")+'<span>'+t("Focus view")+'</span><span class="pill">'+t("One exercise at a time")+'</span></button>'
       :'<button class="item" data-wkview="list">'+ici("list")+'<span>'+t("List view")+'</span><span class="pill">'+t("All on one page")+'</span></button>')
     /* In the list only: the exercise's own page has the button. */
     +(!smE||warmShown(sm)||!listOn(sm)||!canBusy(smE,false,false)?'':'<button class="item" data-busy="1">'+ici("swap")+'<span>'+t("Machine busy?")+'</span><span class="chev">›</span></button>')
     +(!smE||warmShown(sm)?'':'<button class="item" data-swap="1">'+ici("swap")+'<span>'+t("Replace this exercise")+'</span><span class="chev">›</span></button>'
       +(!S.prefs.autorest||sm.past||isActivity(smE.name)?'':'<button class="item" data-sheet="rest">'+ici("clock")+'<span>'+t("Rest timer")+'</span><span class="pill"><bdi class="num" dir="ltr">'+esc(restLabel(restOf(smE)))+'</bdi></span></button>')
       +(V.logIdx<sm.entries.length-1&&smE.sets.length<rowsFor(smE)?'<button class="item" data-nextex="1">'+ici("skip")+'<span>'+t("Skip exercise")+'</span><span class="chev">›</span></button>':''))
     +'<button class="item" data-sheet="tmr">'+ici("clock")+'<span>'+t("Timer")+'</span><span class="pill">'+t("Countdown")+' · '+t("Stopwatch")+'</span></button>'
     /* The coach off (Simple mode, unless turned back on): shown dimmed and not tappable (owner, 25 Nov). */
     +(!featOn("coach")?'<button class="item" disabled aria-disabled="true">'+ici("spark")+'<span>'+t("Ask Coach")+'</span><span class="pill">'+t("Off in Simple mode")+'</span></button>'
       :'<button class="item" data-coachopen="1">'+ici("spark")+'<span>'+t("Ask Coach")+'</span><span class="chev">›</span></button>')
     +'<button class="item" data-note="1">'+ici("clipboard")+'<span>'+t("Session note")+'</span>'
     +(sm.notes?'<span class="pill a">'+t("Saved")+'</span>':'<span class="chev">›</span>')+'</button>'
     /* The warm-up again, whenever it is wanted: after skipping it, or before a
        second heavy lift. */
     +(smE&&warmOf(sm)?'<button class="item" data-wuopen="1">'+ici("flame")+'<span>'+t("Warm-up again")+'</span><span class="chev">›</span></button>':'')
     /* Today only, for this exercise: the program keeps its plan. */
     +(!smE?'':'<button class="item'+(smE.pain?' on':'')+'" data-hurt="1">'+ici("plaster")+'<span>'+t(smE.pain?"Pain noted":"Something hurts?")+'</span>'
     +(smE.pain?'<span class="pill a">'+t("Noted")+'</span>':'<span class="chev">›</span>')+'</button>')
     +(sm.entries.length>1||sm.free&&smE?'<button class="item d" data-rmlive="1">'+ici("trash")+'<span>'+t("Remove this exercise")+'</span><span class="chev">›</span></button>':'')
     /* Discarding the workout is Finish's question now (owner, 20 Dec: workout.js confirmFinish,
        and the finish page's Discard). */
     +'</div>';
  }
  /* The one-exercise view's own sheets (views/session.js, views/warmup.js). */
  else if(V.sheet==="fwset"){b=setSheet(V.sd?V.sd.i:0);}
  else if(V.sheet==="fwact"){b=actSheet();}
  else if(V.sheet==="fwnotes"){b=notesSheet();}
  else if(V.sheet==="fwwarm"){b=wuSheet();}
  else if(V.sheet==="tiex"){b=tiexSheet();}
  else if(V.sheet==="tmr"){b=timerSheet();}
  else if(V.sheet==="lstats"){b=liveStats(S.active);}
  else if(V.sheet==="rest"){b=restSheet(S.active);}
  else if(V.sheet==="findur"){b=durSheet(V.fin?V.fin.mins:0);}
  else if(V.sheet==="editex"){
    var d=dayOf(V.dayId),e=null;
    if(d)e=d.ex.filter(function(x){return x.id===V.sd.id;})[0];
    if(!e)return "";
    /* Changes apply as they are made — a stepper tap, a typed number — so Done only
       closes. Order is changed on the day screen itself, by dragging the row. */
    var eIdx=d.ex.findIndex(function(x){return x.id===e.id;});
    var eqE=(exRec(e.name)||{}).e;
    b='<h2>'+esc(exName(e.name))+'</h2><p class="tiny">'+esc(tm(muscleOfEntry(e)))
     +(eqE&&!isActivity(e.name)?' · '+esc(t(eqE)):'')+'</p>';
    var acts=[];
    if(isActivity(e.name)){
      /* A match or a run: planned as how long, how hard, and how far where that
         applies — the same three things the session logs. */
      var aiE=actInfo(e.name),curE=intensityOf(e.rpe||6)[0];
      b+='<div class="exsg one">'+exStep("min",t("Planned duration"),e.min||(aiE.grp==="Sports"?60:30),t("min"))+'</div>'
       +(aiE.dist?'<div class="act-lbl">'+t("Target distance")+' <i>'+t("optional")+'</i></div>'
         +'<div class="act-km"><input id="e_km" type="number" inputmode="decimal" step="0.1" min="0" value="'+(e.km||"")+'" placeholder="0.0" aria-label="'+t("Target distance")+'"><span>km</span></div>':'')
       +'<div class="act-lbl">'+t("Intensity")+'</div><div class="act-int">'
       +INTENSITY.map(function(x){return '<button class="'+(curE===x[0]?'on':'')+'" data-exint="'+x[0]+'" aria-pressed="'+(curE===x[0])+'">'+t(x[1])+'</button>';}).join("")
       +'</div>';
      acts.push(['data-replaceex="'+e.id+'"',t("Replace with another activity")]);
      acts.push(['data-exhist="'+esc(e.name)+'"',t("See my history")]);
    }else{
      b+='<div class="exsg">'
       +exStep("sets",t("Sets"),e.sets,"")
       +exStep("rest",t("Rest"),e.rest,t("s"))
       +exStep("lo",t("Min reps"),e.lo,"")
       +exStep("hi",t("Max reps"),e.hi,"")
       +'</div>';
      /* The load step this exercise progresses by: automatic from its equipment, or
         the lifter's own — a stack that moves in 7 kg, micro plates at 0.5. */
      if(eqE&&eqE!=="Bodyweight"){
        var own=S.incr&&S.incr[e.name],auto=incrementFor(e.name,prFor(e.name).w,true);
        b+='<div class="exsg one"><div class="exs"><span class="exs-l">'+t("Weight step")+'</span><div class="exs-c">'
         +'<button class="exs-b" data-exincr="-1" aria-label="'+esc(t("Smaller step"))+'">&minus;</button>'
         +'<span class="exs-v exs-step"><b>'+(own?fmtW(own):t("Auto"))+'</b>'
         +(own?'':'<i>'+(auto?fmtW(auto):"—")+'</i>')+'</span>'
         +'<button class="exs-b" data-exincr="1" aria-label="'+esc(t("Bigger step"))+'">+</button></div></div></div>';}
      /* Supersets are built by pairing an exercise with the one under it, which is how
         they read on paper: A1 then A2. Chain three and you have a triset. */
      var eRun=groupRun(d.ex,eIdx),paired=eRun.length>1,nextEx=d.ex[eIdx+1];
      if(paired)
        b+='<div class="exsuper"><b>'+t("Superset")+' '+groupLabel(d.ex,eIdx)+'</b>'
         +'<span>'+t("No rest until the round is done. Rest comes after the last exercise in the group.")+'</span></div>';
      acts.push(['data-replaceex="'+e.id+'"',t("Replace exercise")]);
      if(paired)acts.push(['data-ungroup="'+e.id+'"',t("Break the superset")]);
      /* Offered whenever the exercise below is not already part of this run, so a pair
         can be extended into a triset by walking down the list. */
      else if(nextEx&&!isActivity(nextEx.name))acts.push(['data-group="'+e.id+'"',t("Superset with")+' '+esc(exName(nextEx.name))]);
      acts.push(['data-exdetail="'+esc(e.name)+'"',t("How to do it")]);
      acts.push(['data-exhist="'+esc(e.name)+'"',t("See my history for this lift")]);
    }
    b+='<div class="list exacts">'+acts.map(function(a){
      return '<button class="item" '+a[0]+'><span>'+a[1]+'</span><span class="chev">\u203a</span></button>';}).join("")+'</div>'
     +'<button class="btn" data-saveex="'+e.id+'">'+t("Done")+'</button>'
     +'<button class="ddel exrm" data-delex="'+e.id+'">'+t("Remove from this day")+'</button>';
  }
  /* An InBody result, read the moment it is saved (views/chat.js inbodyReading). */
  /* The small print of the Coach page, as a page of its own (views/coach.js coachList). */
  else if(V.sheet==="coachinfo")b='<h2>'+esc(t("How the coach works"))+'</h2><div class="cinfo">'
    +'<p>'+esc(t("Everything the coach says comes from your own log, your plan and your targets. Nothing changes until you tap."))+'</p>'
    +'<p>'+esc(t("Ranges and targets here are starting points from the research, not rules. How you feel, recover and progress over a few weeks says more."))+'</p>'
    +'<p>'+esc(t("Advice you turn down stays away until the numbers behind it change."))+'</p></div>';
  /* What the coach changed, the newest first, and what the log says since (engine/drift.js). */
  else if(V.sheet==="coachlog")b=coachLogSheet();
  /* A food of the plan under review: amount, swap, remove (views/food.js vPlanFood). */
  else if(V.sheet==="pfood")b=vPlanFood();
  else if(V.sheet==="pimport")b=vImportSheet();
  else if(V.sheet==="putmeal")b=vPutMeal();
  else if(V.sheet==="timport")b=vTImportSheet();
  else if(V.sheet==="ibread")b='<h2>'+esc(t("What your InBody says"))+'</h2><div class="ibread">'+(chat()?chat().inbodyReading():(wanted(),""))+'</div>';
  else if(V.sheet==="weigh"){
    /* The stepper starts from the last weight known. With none, an empty field to type
       it into: a stepper has to start somewhere, and any number put there would be a
       guess that one tap on Save would keep as a weigh-in. */
    var lw=lastWeight()||num(S.profile.weight),bst=inLb()?0.2:0.1;
    var trend=weightTrend();
    b='<h2 style="margin-bottom:var(--s4)">'+t("Morning weight")+'</h2>'+(trend?'<p class="tiny weigh-trend">'+esc(trend)+'</p>':"")
     /* V.draft.bw is held in the user's display unit while this sheet is open and
        converted back to kilograms on save. */
     /* Typed or stepped (the audit, 28 Oct: only − and + in tenths, so 84 to 79.6 was
        44 taps). From the last weight known, or empty to type into. */
     +'<div class="stfield">'+stepperInput("bw",V.draft.bw!=null?V.draft.bw:(lw?toDisp(lw):""),bst,wUnit())+'</div>'
     +hb('<button class="btn" data-saveweight="1">'+esc(t("Save for today"))+'</button>');
  }
  /* The goal weight (3.65): the user's own figure, stepped from the one set before or
     the last weigh-in. Removing it is a button here, never a zero. */
  else if(V.sheet==="newex")b=vNewEx();
  else if(V.sheet==="gen")b=vGen();
  else if(V.sheet==="newprog")b=vNewProg();
  else if(V.sheet==="covpick")b=vCoverPick();
  /* Which day an exercise goes on: the one that trains its muscle with the most room is
     named (engine/coverage.js bestDayFor); any other is a tap too. */
  else if(V.sheet==="addto"){
    var nA=V.sd.name,spA=split(),bd=spA&&bestDayFor(spA,nA,dayMins);
    b='<h2>'+esc(t("Add to which day?"))+'</h2><p class="tiny addto-n">'+esc(exName(nA))+'</p><div class="drows">'
     +(spA?spA.days:[]).map(function(d){var has=d.ex.some(function(e){return e.name===nA;});
       return '<div class="drow" data-k="at:'+d.id+'"><button class="dmain" data-addtoday="'+d.id+'"'+(has?' disabled':'')+'>'+dayFig(d)
        +'<span class="dtext"><span class="drow-n">'+esc(planName(d.name))+'</span><span class="drow-s">'+(has?esc(t("Already in it")):d.ex.length?'<span>~<span class="num">'+dayMins(d)+'</span> '+esc(t("min"))+'</span>':esc(t("Empty")))+'</span></span>'
        +(bd&&bd.id===d.id?'<span class="bpill">'+esc(t("Best fit"))+'</span>':'')+'</button></div>';}).join("")+'</div>';}
  else if(V.sheet==="wgoal"){
    var gw0=num(S.profile.goalW),gfrom=gw0||lastWeight()||num(S.profile.weight);
    b='<h2 style="margin-bottom:var(--s4)">'+esc(t("Goal weight"))+'</h2>'
     +'<div class="stfield">'+stepperInput("gw",V.draft.gw!=null?V.draft.gw:(gfrom?toDisp(gfrom):""),inLb()?1:0.5,wUnit())+'</div>'
     +hb('<button class="btn" data-savegoalw="1">'+esc(t("Save goal"))+'</button>'
       +(gw0?'<button class="btn g" data-cleargoalw="1">'+esc(t("Remove goal"))+'</button>':''));
  }
  /* An InBody result (owner, 27 Oct; js/engine/inbody.js): the sheet's photo, read on
     the phone (js/engine/ocr.js) or its text copied off it and pasted, every figure
     shown to be checked, then saved as the day's body entry. V.sd.ib holds what was read; V.sd.img the photo. */
  else if(V.sheet==="inbody"){
    var ib=(V.sd&&V.sd.ib)||{},IBF=[["weight","Weight",wUnit()],["pbf","Body fat","%"],["smm","Skeletal muscle mass",wUnit()],
      ["fatkg","Body fat mass",wUnit()],["vfl","Visceral fat level",""],["ibmr","BMR (the device's)","kcal"],["tbw","Total body water","L"],["score","InBody score",""]];
    var kgF={weight:1,smm:1,fatkg:1},byK={};IBF.forEach(function(f){byK[f[0]]=f;});
    /* Two steps, each in its own card (owner, 10 Nov: "fix this InBody page, as you did
       with the workout pages"): read the sheet, then check the figures. The photo is the
       way in; the pasted text is folded under it, for a figure the photo missed. Each
       figure shows its unit inside the field and, faintly, the last test's value. */
    var last=(S.body||[]).filter(function(x){return x.src==="inbody";}).slice(-1)[0]||null,lastK={pbf:"bf",score:"ibscore"};
    var field=function(k){var f=byK[k],v=ib[k];if(v!=null&&kgF[k])v=toDisp(v);
      var lv=last?last[lastK[k]||k]:null;if(lv!=null&&kgF[k])lv=toDisp(lv);
      return '<div class="ibf"><label for="ib_'+k+'">'+esc(t(f[1]))+'</label><div class="ibf-in">'
       +'<input id="ib_'+k+'" class="num" type="number" inputmode="decimal" step="any" value="'+(v!=null?v:"")+'"'+(lv!=null?' placeholder="'+esc(String(lv))+'"':'')+'>'
       +(f[2]?'<span class="ibf-u">'+esc(f[2])+'</span>':'')+'</div></div>';};
    var grp=function(title,ks){return '<div class="ibgrp"><h4>'+esc(t(title))+'</h4><div class="ibgrid">'+ks.map(field).join("")+'</div></div>';};
    var img=V.sd&&V.sd.img;
    b='<h2>'+t("InBody result")+'</h2>'
     +'<section class="ibstep"><h3><span class="ibn num">1</span>'+esc(t("Read your sheet"))+'</h3>'
     +(img?'<img class="ib-img" src="'+esc(img)+'" alt="'+esc(t("Your InBody sheet"))+'">':'')
     +'<label class="ib-drop'+(img?' sm':'')+'"><span class="gtile">'+glyph("camera")+'</span><span class="ib-drop-t"><b>'
     +esc(t(img?"Choose another photo":"Take or choose a photo"))+'</b><span>'+esc(t("Read here on the phone. The photo is not kept or sent anywhere."))+'</span></span>'
     +'<input id="ib_img" type="file" accept="image/*" hidden></label>'
     +'<p id="ibOcr" class="ib-st" role="status" hidden><span class="ib-stl"></span> <span class="num ib-stn"></span></p>'
     +'<details id="ibPaste" class="ib-paste"><summary>'+esc(t("A figure missed? Paste the sheet's text"))+'</summary>'
     +'<textarea id="ib_text" class="adv-t ib-text" rows="3" placeholder="'+esc(t("Paste the copied text here"))+'"></textarea>'
     +'<div class="sacts"><button class="btn g" data-ibpaste="1">'+esc(t("Paste"))+'</button><button class="btn g" data-ibread="1">'+esc(t("Read the numbers"))+'</button></div></details></section>'
     +'<section class="ibstep"><h3><span class="ibn num">2</span>'+esc(t("Check the figures"))+'</h3>'
     +'<p class="ib-hint">'+esc(t(last?"Against your sheet. The faint figures are your last test's.":"Against your sheet. Leave blank what it does not show."))+'</p>'
     +'<div class="ibf ibf-date"><label for="ib_date">'+esc(t("Date of the test"))+'</label><input id="ib_date" type="date" max="'+today()+'" value="'+esc(ib.date||today())+'"></div>'
     +grp("Weight and fat",["weight","pbf","fatkg"])+grp("Muscle and water",["smm","tbw"])+grp("The device's readings",["vfl","ibmr","score"])
     +'<p class="ib-hint">'+esc(t("Bioimpedance reads body water, so drinking, sweating or a full bladder moves it. Test at the same time of day each time, before eating or training."))+'</p></section>'
     +'<div class="sfoot"><button class="btn" data-ibsave="1">'+esc(t("Save the result"))+'</button></div>';
  }
  else if(V.sheet==="steps"){
    b='<h2>'+t("Steps today")+'</h2><p class="tiny" style="margin:2px 0 14px">'
     +esc(t("Target")+" ")+'<bdi class="num">'+fmtN(S.goals.steps)+'</bdi></p>'
     +'<div class="stfield">'+stepperInput("st",V.draft.st!=null?V.draft.st:(dayRec().steps||0),500,t("steps"),true)+'</div>'
     +hb('<button class="btn" data-savesteps="1">'+esc(t("Save"))+'</button>')+stepsPast();
  }
  else if(V.sheet==="recovery"){
    var r=dayRec();
    b='<h2>'+t("Recovery")+'</h2><p class="tiny" style="margin:2px 0 14px">'
     +t("Raw inputs only. No score, no verdict. You decide what to do with them.")+'</p>'
     +'<div class="grid2"><div><label class="tiny">'+t("Sleep (hours)")+'</label><input id="r_sleep" type="number" step="0.25" value="'+(r.sleep||"")+'"></div>'
     +'<div><label class="tiny">'+t("Soreness 0-10")+'</label><input id="r_sore" type="number" value="'+(r.sore||"")+'"></div>'
     +'<div><label class="tiny">'+t("Energy 0-10")+'</label><input id="r_energy" type="number" value="'+(r.energy||"")+'"></div>'
     +'<div><label class="tiny">'+t("Pain or discomfort 0-10")+'</label><input id="r_ankle" type="number" value="'+(r.ankle||"")+'"></div></div>'
     +'<div class="mt"><label class="tiny">'+t("Notes")+'</label><input id="r_notes" value="'+esc(r.notes||"")+'"></div>'
     +'<button class="btn" data-saverec="1">'+t("Save")+'</button>';
  }
  else if(V.sheet==="measure"){
    /* Each field shows its own last reading as a hint, not as a value. Prefilled
       values were saved again as today's reading, so measuring only the waist also
       logged an unchanged chest, and Progress reported "±0" against it.

       Hips and body fat are here because Progress reads both (engine/stats.js):
       hips for the circumference body-fat estimate, which needs them for women, and
       an entered body-fat figure from a scale or scan, which it prefers. Neither
       could be entered before, so a woman never got an estimate at all. */
    var lastOf=function(k){var r=S.body.filter(function(x){return num(x[k])>0;}).slice(-1)[0];return r?r[k]:"";};
    b='<h2>'+t("Measurements")+'</h2><p class="tiny" style="margin:2px 0 14px">'+t("In centimetres. Leave blank to skip.")+'</p>'
     +'<div class="grid2">'
     +[["Chest","m_chest","chest"],["Waist","m_waist","waist"],["Hips","m_hips","hips"],["Arms","m_arms","arms"],
       ["Thighs","m_thighs","thighs"],["Calves","m_calves","calves"],["Neck","m_neck","neck"],["Body fat %","m_bf","bf"]]
      .map(function(m){return '<div><label class="tiny" for="'+m[1]+'">'+esc(t(m[0]))+'</label>'
        +'<input id="'+m[1]+'" type="number" inputmode="decimal" step="0.1" placeholder="'+esc(lastOf(m[2]))+'"></div>';}).join("")
     +'</div><button class="btn" data-savemeasure="1">'+t("Save for today")+'</button>';
  }
  /* Progress: a lift's own page, the month in review, two photos compared. */
  /* The dose's words, said plainly (the workout's chips). */
  else if(V.sheet==="explain"&&V.sd&&V.sd.k==="dose"){
    /* The stage's one line (views/session.js doseLine): reserve and tempo together, each said
       with this exercise's own numbers (owner, 21 Dec: the tempo showed 2-0-2-0 and its
       explanation a fixed 4-2-1-1). */
    var ap=S.active&&S.active.entries[V.logIdx],pp=(ap&&ap.planned)||{};
    var tmD=pp.tempo&&String(pp.tempo).match(/[\dX]-[\dX]-[\dX]-[\dX]/);
    b='<div class="se-top"><span class="se-k">'+t("What it means")+'</span><h2>'+esc(t("Today's target"))+'</h2></div>'
     +(pp.rir!=null?'<h3 class="se-h">'+esc(t("Reps in reserve"))+'</h3><p class="shsub">'+esc(t("How many more good reps you could still have done when you stop the set."))
       +' '+numsS(t(+pp.rir===0?"Today: to the last good rep.":+pp.rir===1?"Today: stop with 1 left.":"Today: stop with {n} left.").replace("{n}",pp.rir))+'</p>':'')
     +(tmD?'<h3 class="se-h">'+esc(t("Tempo"))+' <bdi class="num" dir="ltr">'+tmD[0]+'</bdi></h3>'+tempoRows(tmD[0]):'')
     +'<button class="btn" data-close="1">'+t("Got it")+'</button>';}
  /* How you feel, asked on Start, before the workout (WP-3): the answer sets today's
     suggestions (engine readiness rules, unchanged); Skip starts it all the same. */
  else if(V.sheet==="ready"){
    b='<h2>'+t("How do you feel today?")+'</h2>'
     /* Five tiles, each a face (3.48); what a low day does is in the plan it gives. */
     +'<div class="ready-c rdy-c lvlc" role="group" aria-label="'+esc(t("How do you feel today?"))+'">'
     /* "Low " with the space: how you feel, «تعبان»; the bare "Low" is also a low stress level. */
     +[[1,"Drained"],[2,"Low "],[3,"OK"],[4,"Good"],[5,"Great"]].map(function(x){return hb('<button data-readygo="'+x[0]+'">'+mood(x[0])+'<span>'+t(x[1]).trim()+'</span></button>');}).join("")
     +'</div><button class="btn g rdy-skip" data-readygo="0">'+t("Skip")+'</button>';}
  else if(V.sheet==="explain"){var xk=V.sd&&V.sd.k;
    b='<div class="se-top"><span class="se-k">'+t("What it means")+'</span><h2>'+esc(t(xk==="tempo"?"Tempo":xk==="superset"?"Superset":"Reps in reserve"))+'</h2></div>'
     +'<p class="shsub">'+esc(t(xk==="superset"?"Do one set of each exercise, one straight after the other. Then rest, and go again.":xk==="tempo"
       ?"Seconds for each part of a rep: lowering, the pause at the bottom, lifting, the pause at the top. 4-2-1-1 is four seconds down, two held, one up, one at the top. Slow lowering builds control."
       :"How many more good reps you could still have done when you stop the set. 3 in reserve means you stop with about three left in you: hard, but not to failure."))
       /* Left to right in Arabic too, as on the chip (views/session.js doseChips). */
       .replace("4-2-1-1",'<bdi class="num" dir="ltr">4-2-1-1</bdi>')+'</p>'
     +'<button class="btn" data-close="1">'+t("Got it")+'</button>';}
  else if(V.sheet==="lift")b=vLiftSheet(V.sd&&V.sd.name);
  else if(V.sheet==="weighins")b=vWeighIns();
  else if(V.sheet==="recap")b=vRecapSheet(V.sd&&V.sd.mo);
  else if(V.sheet==="phcmp")b=vPhotoCompare(V.sd||{});
  else if(V.sheet==="photo"){
    /* One progress photo, large, with its date and the way to delete it. */
    var ph=photoById(V.sd&&V.sd.id);
    if(!ph)b='<h2>'+t("Progress photo")+'</h2><p class="sub">'+t("This photo is no longer on this phone.")+'</p>';
    else b='<h2>'+t("Progress photo")+'</h2><p class="tiny" style="margin:2px 0 12px">'+esc(pretty(ph.d))+'</p>'
     +'<img class="pgphoto-img" src="'+ph.url+'" alt="'+esc(t("Progress photo")+", "+pretty(ph.d))+'"'
     +' width="'+(ph.w||300)+'" height="'+(ph.h||400)+'">'
     +'<button class="btn danger" data-delphoto="'+esc(ph.id)+'">'+t("Delete photo")+'</button>';
  }
  else if(V.sheet==="text"){
    b='<h2>'+esc(V.sd.title)+'</h2><p class="tiny" style="margin:2px 0 12px">'+esc(V.sd.note||"")+'</p>'
     +'<input id="txt" value="'+esc(V.sd.value||"")+'" placeholder="'+esc(V.sd.ph||"")+'">'
     +'<button class="btn" data-savetext="1">Save</button>';
  }
  /* The food group's sheets live in views/addfood.js — three modes and the manual
     entry are more than belongs inline among twenty others. */
  else if(V.sheet==="addfood"){b=vAddFood();}
  else if(V.sheet==="howto"){b='<div class="fs fs-amt">'+afHead("",{sub:'<span class="afsub"><b>'+esc(foodName(V.sd.f))+'</b></span>'})+V.sd.view(V.sd.f,V.sd.g,V.sd.step)+'</div>';}
  else if(V.sheet==="fwater"){b=waterSheet();}
  else if(V.sheet==="fplanm"){b=planMenu();}
  else if(V.sheet==="fmealm"){b=mealMenu();}
  else if(V.sheet==="pslotm"){b=slotMenu();}
  else if(V.sheet==="mealideas"){b=mealIdeasSheet();}
  else if(V.sheet==="manual"){b=vManual();}
  else if(V.sheet==="pickfood"){
    var pi=V.sd.idx, cur=V.food.items[pi];
    b=afHead(t("Which one?"),{sub:'<span class="afsub">'+esc(t("You typed"))+' “'
       +esc(cur.parsed.raw)+'”</span>'})
     +'<div class="afresults">';
    cur.alts.forEach(function(f,i){
      var on=f.id===cur.food.id;
      b+='<div class="afres"><button class="afres-b" data-choose="'+pi+'|'+i+'">'
       +'<span class="afres-n">'+esc(foodName(f))+'</span>'
       +'<span class="afres-m">'+fmtN(f.kcal)+tu(" kcal")+' / '+tl("100 g")+(f.cat?' · '+esc(t(f.cat)):'')+'</span></button>'
       +(on?'<span class="afcur">'+esc(t("Current"))+'</span>':'')+'</div>';});
    b+='</div><button class="btn g" data-online="'+esc(cur.parsed.query)+'">'+esc(t("Search online instead"))+'</button>';
  }
  else if(V.sheet==="cardio"){b=vCardio(V.sd,split());}
  else if(V.sheet==="sessview"||V.sheet==="sessmenu"){
    var ss0=sessionById(V.sd.id);if(!ss0)return "";
    b=V.sheet==="sessview"?vSess(ss0):vSessMenu(ss0);
  }
  else if(V.sheet==="dayview"){
    ensureSessionIds();
    var dv=V.sd.date, rv2=S.days[dv]||{meals:{}}, sess=S.sessions.filter(function(x){return x.date===dv;});
    var et=eatenToday(dv);
    /* One day at a glance, in the same order as the tabs: food, then training. */
    b='<div class="se-top"><span class="se-k">'+t("Day details")+'</span><h2>'+pretty(dv)+'</h2></div>';
    if(usesFood()){
    b+='<div class="wc2-stats dv-stats">'
     +'<div><b>'+fmtN(et.kcal||0)+'</b><span>'+esc(t("kcal"))+'</span></div>'
     +'<div><b>'+(et.p||0)+'<small>'+esc(tu("g"))+'</small></b><span>'+t("Protein")+'</span></div>'
     +'<div><b>'+(et.c||0)+'<small>'+esc(tu("g"))+'</small></b><span>'+t("Carbs")+'</span></div>'
     +'<div><b>'+(et.f||0)+'<small>'+esc(tu("g"))+'</small></b><span>'+t("Fat")+'</span></div></div>';
    b+='<h3 class="dv-h">'+t("Meals")+'</h3>';
    var anyMeal=false;
    dayMeals(dv).forEach(function(mn){
      var mm=rv2.meals[mn];
      if(!mm||!(mm.items||[]).length)return;anyMeal=true;
      b+='<div class="dv-card"><div class="dv-row"><b>'+esc(mealName(mn))+'</b>'
       +'<span class="dv-k">'+fmtN(sumNutrition(mm.items).kcal)+tu(" kcal")+'</span></div>';
      mm.items.forEach(function(it){
        b+='<div class="dv-row dv-it"><span>'+esc(foodName(it))+'</span><span>'+fmtN(it.kcal)+'</span></div>';});
      b+='</div>';});
    if(!anyMeal)b+='<p class="dv-none">'+t("No food logged.")+'</p>';
    }
    if(usesTrain()){
    b+='<h3 class="dv-h">'+t("Training")+'</h3>';
    if(!sess.length)b+='<p class="dv-none">'+t("No session logged.")+'</p>';
    sess.forEach(function(x){
      var n=x.entries.filter(function(e){return e.sets.length;}).length;
      var extra=[];
      if(x.srpe)extra.push(t("Effort")+" "+x.srpe+"/10");
      if(x.ready)extra.push(t("Felt")+" "+t(["","Drained","Low ","OK","Good","Great"][x.ready]||"").trim());
      if(x.entries.some(function(e){return e.pain;}))extra.push(t("pain noted"));
      b+='<button class="dv-card dv-sess" data-sessview="'+esc(x.id)+'" aria-label="'+esc(t("View workout")+": "+planName(x.dayName))+'">'
       +'<span class="dv-row"><b>'+esc(planName(x.dayName))+'</b><span class="dv-k">'+fmtW(Math.round(sessionVolume(x)))+'</span></span>'
       +'<span class="dv-row dv-it"><span>'+n+' '+t(n===1?"exercise":"exercises")+(extra.length?' · '+esc(extra.join(" · ")):'')+'</span>'
       +'<span class="dv-edit">'+t("View")+' ›</span></span></button>';});
    }
    if(rv2.steps)b+='<div class="dv-card dv-row"><b>'+t("Steps")+'</b><span class="dv-k">'+fmtN(rv2.steps)+'</span></div>';
    if(usesFood())b+='<div class="cf-acts se-acts"><button class="btn g cf-no" data-jumpfood="'+dv+'">'+t("Open this day in Food")+'</button></div>';
  }
  else if(V.sheet==="zones"){
    /* The talk test that finds VT1 (js/knowledge/assessments.js talk_test_vt1, paraphrased),
       and the heart rates it gives. */
    var pz=S.profile||{};
    b='<div class="se-top"><span class="se-k">'+t("Cardio")+'</span><h2>'+t("Find your zones")+'</h2>'
     +'<p class="shsub">'+t("Your zones come from your own heart rate where talking gets hard, found with the talk test.")+'</p></div>'
     +'<ol class="zsteps">'+["Warm up on a bike or treadmill with a heart-rate monitor.","Start light. Every 1 to 3 minutes, once your heart rate has settled, go up a step and say something from memory for 20 seconds.",
       "The first step where talking without a break gets challenging (not yet difficult) is VT1. Note your heart rate there.",
       "VT2, for performance goals only: the hardest pace you could hold for 20 minutes, where you can no longer speak. Note that heart rate too."]
       .map(function(x){return '<li>'+esc(t(x))+'</li>';}).join("")+'</ol>'
     +'<div class="zin"><label><span>'+t("Heart rate at VT1")+'</span><input id="z_vt1" class="num" type="number" inputmode="numeric" min="60" max="230" value="'+(num(pz.vt1)||"")+'"><i>'+t("bpm")+'</i></label>'
     +'<label><span>'+t("Heart rate at VT2 (optional)")+'</span><input id="z_vt2" class="num" type="number" inputmode="numeric" min="60" max="230" value="'+(num(pz.vt2)||"")+'"><i>'+t("bpm")+'</i></label></div>'
     +'<div class="cf-acts se-acts"><button class="btn" data-zsave="1">'+t("Save")+'</button>'
     +((pz.vt1||pz.vt2)?'<button class="btn g" data-zsave="clear">'+t("Clear them")+'</button>':'')+'</div>';
  }
  else if(V.sheet==="acts"){
    /* A run, a match, a class: pick one and it opens straight into logging it. */
    b='<div class="se-top"><span class="se-k">'+esc(V.sd&&V.sd.date?pretty(V.sd.date):t("Training"))+'</span><h2>'+t("Cardio & Sports")+'</h2></div>'
     +(V.sd&&V.sd.date?'':cardioCard());
    ACT_GROUPS.forEach(function(g){
      b+='<div class="exd-h">'+t(g)+'</div><div class="actgrid">';
      actsIn(g).forEach(function(n){
        /* What is done outdoors (a run, a walk, a ride, a hike) can be tracked live: it
           says so, by name where an indoor one is beside it (Running, outdoor). */
        var o=V.sd&&V.sd.date?null:outdoorOf(n);
        b+='<button class="actbtn'+(o?' live':'')+'" data-quickact="'+esc(n)+'">'+actIcon(n,24)+'<span>'+esc(o?outdoorName(n):exName(n)).replace("/","/<wbr>")+'</span>'
         +(o?'<i class="actbtn-gps">'+esc(t("GPS"))+'</i>':'')+'</button>';});
      b+='</div>';});
  }
  else if(V.sheet==="missadj"){
    /* Making a missed day up when nothing fits by the rules (owner, 9 Nov): train it on a
       free day, or put its key lifts into the days left, each with its cost said. */
    var mr=missedNow(),MA=mr&&mr.adjust,nW=function(x){return x.replace(/&#?\w+;|\d+/g,function(m){return m.charAt(0)==="&"?m:'<span class="num">'+m+'</span>';});},wdL=function(d){return d===today()?t("today"):dfmt(new Date(d+"T00:00:00"),{weekday:"long"});};
    b='<div class="se-top"><span class="se-k">'+esc(t("Coach"))+'</span><h2>'+esc(t("Make up {a}").replace("{a}",mr?planName(mr.missed.name):""))+'</h2>'
     +'<p class="shsub">'+esc(t("Pick how to fit it in. Each choice bends one rule, and says which."))+'</p></div><div class="card tdays">';
    if(MA&&MA.move){var nr=MA.move.near;
      b+=hb('<button class="trow'+(nr.length?' warn':'')+'" data-missadj="move"><span><span class="trow-n">'
       +esc(MA.move.to===today()?t("Train it today"):t("Train it on {d}").replace("{d}",wdL(MA.move.to)))+'</span>'
       +'<span class="trow-s"><span class="trow-r'+(nr.length?'':' ok')+'">'+esc(nr.length?t("No rest day between it and {x}").replace("{x}",nr.map(function(n){return planName(n.name)+" ("+wdShort(n.date)+")";}).join(t(" and "))):t("A rest day either side"))+'</span></span></span></button>');}
    if(MA&&MA.fold){
      b+=hb('<button class="trow warn" data-missadj="fold"><span><span class="trow-n">'+esc(t("Add its key lifts to the days left"))+'</span>'
       +'<span class="trow-s">'+MA.fold.adds.map(function(a){return nW(esc(t("{x}, {n} sets, {w}").replace("{x}",exName(a.name)).replace("{n}",a.sets).replace("{w}",wdL(a.date))));}).join("<br>")
       +'<br><span class="trow-r">'+MA.fold.mins.map(function(m){return nW(esc(t("{d} about {n} min longer").replace("{d}",wdL(m.date)).replace("{n}",m.mins)));}).join(" · ")+'</span></span></span></button>');}
    b+='</div>';
  }
  else if(V.sheet==="swapday"){
    /* Which day of the plan this date runs. The rotation's own pick is marked, and
       choosing it again clears the swap. */
    var sd2=V.sd.date,spx=split(),cur=planOn(spx,sd2);
    /* Each day judged for this date by what the muscles have had (engine/recovery.js
       dayOptions): ready, or which muscles are still recovering, and what it leaves for
       the day after. The best fit is marked; a day that comes too soon asks first. */
    var opt=null;try{opt=dayOptions(spx,sd2);}catch(e){opt=null;}
    var byId={};((opt&&opt.days)||[]).forEach(function(o){byId[o.id]=o;});
    var restBest=opt&&opt.best==="rest";
    b='<div class="se-top"><span class="se-k">'+esc(pretty(sd2))+'</span><h2>'+t("Change workout")+'</h2>'
     +'<p class="shsub">'+t("The rest of your plan moves on from what you train.")+'</p>'
     +(restBest?'<p class="swnote">'+glyphI+'<span>'+esc(t("Every workout in your plan trains muscles that are still recovering. A rest day here lets them come back."))
       /* The book's own recovery option: steady zone-1 cardio (cardio.js STAGES, stage 1:
          "also recovery after hard sessions"). */
       +' '+esc(t("Want to move anyway? Easy cardio in zone 1, a walk or a ride where you can talk comfortably, helps recovery."))
       +' <button class="swnote-b" data-actsheet="1">'+esc(t("Cardio & Sports"))+'</button></span></p>':'')
     +'</div>'+recoveryList(sd2)+'<div class="tdays pick">';
    /* One rest day, however many the rotation has: the one it is on, else the first. */
    var restId=null,spics=dayPicsOf(spx);spx.days.forEach(function(d){if(!d.ex.length&&(!restId||cur.day&&cur.day.id===d.id))restId=d.id;});
    spx.days.forEach(function(d){
      if(!d.ex.length&&d.id!==restId)return;
      var on=cur.day&&cur.day.id===d.id,o=byId[d.id],best=opt&&(opt.best===d.id||(restBest&&d.id===restId));
      var why="";
      if(o&&!o.rest){
        /* How ready the day's planned work is, in tens (an estimate). */
        why=o.pct<100?t("≈{p}% ready").replace("{p}",o.pct)+" · ":"";
        if(o.tired.length)why+=t("Too soon for {m}").replace("{m}",listOf(o.tired));
        else if(o.next&&o.next.tired.length)why+=t("Leaves {d}'s {x} too soon").replace("{d}",wdShort(o.next.date)).replace("{x}",planName(o.next.name));
        else why=t("Ready");}
      b+=hb('<button class="trow'+(on?' on':'')+(o&&!o.ok?' warn':'')+'" data-swapto="'+d.id+'" aria-pressed="'+(on?"true":"false")+'">'
       +(d.ex.length?dayCover(spx,d,"pickph",false,spics):'<span class="pickph pickr" aria-hidden="true">'+glyph("moon")+'</span>')
       +'<span class="trow-t"><span class="trow-n">'+esc(planName(d.name))+'</span>'
       +'<span class="trow-s">'+(d.ex.length?'<span class="num">'+d.ex.length+'</span> '+esc(t(d.ex.length===1?"exercise":"exercises")):esc(t("Take this day off")))
       +(why&&o.ok?' · <span class="trow-r ok">'+esc(why)+'</span>':'')+'</span>'+(why&&!o.ok?'<span class="trow-r">'+esc(why)+'</span>':'')+'</span>'
       +(best&&!on?'<span class="tnext best">'+t("Best fit")+'</span>':'')+pickMark(on)+'</button>');});
    /* The day taken off (the coach's "skip today" is this row). Only where the program has
       no rest day of its own to pick. */
    if(!restId){var off=(S.daySwap||{})[sd2]==="rest";
      b+=hb('<button class="trow'+(off?' on':'')+'" data-swapto="rest" aria-pressed="'+off+'"><span class="pickph pickr" aria-hidden="true">'+glyph("moon")+'</span><span class="trow-t"><span class="trow-n">'+t("Rest day")+'</span>'
       +'<span class="trow-s">'+t("Take this day off")+'</span></span>'+(restBest&&!off?'<span class="tnext best">'+t("Best fit")+'</span>':'')+pickMark(off)+'</button>');}
    b+='</div>';
    if((S.daySwap||{})[sd2])b+='<button class="btn g" data-swapto="">'+t("Back to the plan")+'</button>';
  }
  else if(V.sheet==="busy"){
    var bE=S.active&&S.active.entries[V.logIdx],bL=bE?busyHere(bE):[],bT=S.active&&V.logIdx<S.active.entries.length-1&&!bE.grp;
    b='<h2>'+esc(t("Is it taken?"))+'</h2><p class="bz-s">'+esc(t(bL.length?"These work the same muscles. Your sets and reps stay, and it is for today only.":"Nothing else you have trains the same muscles."))+'</p>'
     +'<div class="card tdays bz-l">'+bL.map(function(x){
       return '<button class="trow libtrow" data-k="bz:'+esc(x.name)+'" data-busyto="'+esc(x.name)+'">'+thumb(x.name,56,true)
        +'<span><span class="trow-n">'+esc(exName(x.name))+'</span><span class="trow-s">'+busySays(x)+'</span></span></button>';}).join("")+'</div>'
     +'<div class="bz-a">'+(bT?'<button class="btn g" data-busylater="1">'+esc(t("Do it later in this workout"))+'</button>':'')
     +'<button class="tlink" data-swap="1">'+esc(t("More choices"))+'</button></div>';
  }
  else if(V.sheet==="hurt"){
    /* Not a diagnosis and never advice to push through. Three honest choices, and the
       flag stays on the exercise so a pattern can be noticed later. */
    b='<div class="cf">'
     +'<span class="cf-i bad" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3l9 16H3zM12 10v4M12 17h.01"/></svg></span>'
     +'<h2>'+t("Something hurts?")+'</h2>'
     +'<p class="cf-b">'+t("Stop this exercise. Sharp, sudden or lasting pain is a reason to see a professional, not to push through. Bunyan cannot tell what it is.")+'</p>'
     /* Where (js/knowledge/injuries.js REGIONS): what the book says protects that area, how
        often it has come up lately, and the plan steered away from it. Never a diagnosis. */
     +'<div class="hurt-where"><span>'+esc(t("Where?"))+'</span><div class="aschips">'+HURT_AREAS.map(function(x){var on=(V.sd||{}).area===x[0];
       return '<button class="aschip'+(on?' on':'')+'" data-hurtarea="'+x[0]+'" aria-pressed="'+on+'">'+esc(t(x[1]))+'</button>';}).join("")+'</div></div>'
     +hurtNote((V.sd||{}).area)
     +'<div class="cf-acts">'
     +'<button class="btn cf-ok" data-hurtdo="swap">'+t("Replace this exercise")+'</button>'
     +'<button class="btn g cf-no" data-hurtdo="skip">'+t("Skip it today")+'</button>'
     +'<button class="cf-alt" data-hurtdo="keep">'+t("It was minor, keep going")+'</button>'
     +'</div></div>';
  }
  else if(V.sheet==="sessedit"){
    /* A logged workout, correctable after the fact: the date, every set's load and
       reps, a set or a whole exercise removed — or the session thrown away. It edits a
       working copy (V.sd.work) and writes only on Save, so backing out changes nothing. */
    var ws2=V.sd.work;
    b='<div class="se">'
     +'<div class="se-top"><span class="se-k">'+t("Edit workout")+'</span>'
     +'<h2>'+esc(planName(ws2.dayName)||t("Workout"))+'</h2>'
     +'<label class="se-date"><span>'+t("Date")+'</span>'
     +'<input type="date" id="se_date" value="'+esc(ws2.date)+'" max="'+today()+'"></label></div>';
    var any=false;
    ws2.entries.forEach(function(en,ei){
      if(!en.sets.length)return;any=true;
      var isA=isActivity(en.name);
      b+='<section class="se-ex"><div class="se-exh"><h3>'+esc(exName(en.name))+'</h3>'
       +'<button class="se-rm" data-sexdel="'+ei+'" aria-label="'+esc(t("Remove exercise"))+'">'
       +'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg></button></div>'
       +'<div class="se-hd" aria-hidden="true"><span>'+t(isA?"Bout":"Set")+'</span><span>'+(isA?t("min"):wUnit())+'</span><span></span><span>'+(isA?"km":t("Reps"))+'</span><span></span></div>';
      en.sets.forEach(function(st,si){
        if(isA){
          b+='<div class="se-row"><span class="se-n">'+(si+1)+'</span>'
           +'<input id="se_m_'+ei+'_'+si+'" type="number" inputmode="numeric" min="1" value="'+num(st.min)+'" aria-label="'+esc(t("Duration"))+'">'
           +'<span class="se-x" aria-hidden="true">·</span>'
           +'<input id="se_k_'+ei+'_'+si+'" type="number" inputmode="decimal" step="0.1" min="0" value="'+(num(st.km)||"")+'" placeholder="—" aria-label="'+esc(t("Distance"))+'">'
           +'<button class="se-del" data-ssetdel="'+ei+':'+si+'" aria-label="'+esc(t("Delete")+" "+(si+1))+'">✕</button></div>';
          return;}
        b+='<div class="se-row"><span class="se-n">'+(si+1)+'</span>'
         +'<input id="se_w_'+ei+'_'+si+'" type="number" inputmode="decimal" step="any" min="0" value="'+(st.w?toDisp(st.w):"")+'" placeholder="—" aria-label="'+esc(t("Set")+" "+(si+1)+" "+wUnit())+'">'
         +'<span class="se-x" aria-hidden="true">×</span>'
         +'<input id="se_r_'+ei+'_'+si+'" type="number" inputmode="numeric" min="0" value="'+(st.r||"")+'" aria-label="'+esc(t("Set")+" "+(si+1)+" "+t("Reps"))+'">'
         +'<button class="se-del" data-ssetdel="'+ei+':'+si+'" aria-label="'+esc(t("Delete set")+" "+(si+1))+'">✕</button></div>';});
      b+='</section>';});
    if(!any)b+='<p class="se-empty">'+t("No sets left in this workout.")+'</p>';
    b+='<div class="cf-acts se-acts">'
     +'<button class="btn cf-ok" data-sesssave="1">'+t("Save changes")+'</button>'
     +'<button class="btn g cf-no" data-close="1">'+t("Cancel")+'</button>'
     +'<button class="cf-alt" data-sessdel="1">'+t("Delete workout")+'</button></div></div>';
  }
  else if(V.sheet==="exdetail"){
    var nD=V.sd.name, mD=muscleOf(nD), pD=patternOf(nD), secD=secondaryOf(nD), lD=libFind(nD);
    var prD=prFor(nD), pvD=prevPerf(nD);
    b=(V.sd.prev&&V.sd.prev.length
        ?'<button class="exd-back" data-exback="1"><span class="ico ico-chev" aria-hidden="true"></span>'+esc(exName(V.sd.prev[V.sd.prev.length-1]))+'</button>'
        /* Opened from the cool-down: back to the workout's summary. */
        :V.sd.ret?'<button class="exd-back" data-exback="1"><span class="ico ico-chev" aria-hidden="true"></span>'+esc(t(V.sd.ret.s==="exercise"?"Back to the list":"Cool down"))+'</button>':'');
    if(exVariant(nD))b+='<p class="exd-var">'+esc(t(exVariant(nD)))+'</p>';
    /* Why the coach picked it, where a rule of its own did (engine/build.js whyFor). */
    var whD=whyIn(nD);
    if(whD)b+='<p class="exd-why">'+esc(t(whD[0]).replace("{m}",whD[1].m?tm(whD[1].m):""))+'</p>';
    /* During the workout: how many to leave in reserve and the tempo, a tap from their
       meaning. They are here, behind the drawing, not on the page being worked from. */
    var liveD=S.active&&S.active.entries[V.logIdx],plD=liveD&&liveD.name===nD&&liveD.planned||{},tpD=plD.tempo&&String(plD.tempo).match(/[\dX]-[\dX]-[\dX]-[\dX]/);
    if(plD.rir!=null&&!ex_isTimed(liveD)||tpD)b+='<button class="fw-tgt pn" data-explain="dose">'
      +(plD.rir!=null&&!ex_isTimed(liveD)?'<span><small>'+t("Reps in reserve")+'</small><b class="num">'+num(plD.rir)+'</b></span>':'')
      +(tpD?'<span><small>'+t("Tempo")+'</small><b class="num" dir="ltr">'+tpD[0]+'</b></span>':'')+'<span class="ico ico-chev" aria-hidden="true"></span></button>';
    var pdD=plD.plan!=null?num(plD.sets)-num(plD.plan):0;
    if(pdD)b+='<p class="tiny">'+esc(t(pdD>0?"{n} more than the plan":"{n} fewer than the plan").replace("{n}",Math.abs(pdD)))+'</p>';
    /* About, History, Progress (owner, 19 Dec, from the other app's exercise page): the
       last two only once it has been logged. */
    if(V.exdName!==nD){V.exdName=nD;V.exdTab="about";}
    var headD=b,tabD=pvD&&(V.exdTab==="hist"||V.exdTab==="prog")?V.exdTab:"about";b="";
    /* The two positions first — what the movement looks like is what someone opening
       this between sets wants — then the four facts as one even grid. */
    var med=exMedia(nD),figD=exFigs(nD);
    /* An exercise with a 3D record moves, live, and turns under a finger
       (js/ui/mannequin.js); its start and end stills show until it is drawn, and
       wherever it cannot be. The rest show their photographs, or the drawn figure
       (js/data/figures.js) where there are none. */
    b+='<section class="pn exd-top">';
    var own2=ownShots(nD);
    if(!own2&&hasMannequin(nD))
      b+=fig3dHtml(nD,{turn:true,label:exName(nD),stills:[exShot(nD,0)||exImg(nD,0),exShot(nD,1)||exImg(nD,1)],tempo:V.sd.tempo});
    /* Their own: the photo they took of it, and the camera to take one (3.77). */
    else if(customOf(nD)){var phD=exImg(nD,0);
      b+='<div class="exd-own'+(phD?' has':'')+'">'+(phD?'<img src="'+phD+'" alt="'+esc(exName(nD))+'">':'')
       +camBtn("ex_ph","",nD)+(phD?'<button class="exd-own-x" data-exphx="'+esc(nD)+'" aria-label="'+esc(t("Remove the photo"))+'">✕</button>':'<span>'+esc(t("Add a photo of the machine, so you find it again."))+'</span>')+'</div>';}
    else if(med&&exImg(nD,0))
      b+='<div class="exd-form2'+(own2?' own':figD?' fig':'')+'">'
       +'<figure>'+shotHtml(nD,0)+'<figcaption>'+t("Start")+'</figcaption></figure>'
       +'<figure>'+shotHtml(nD,1)+'<figcaption>'+t("End")+'</figcaption></figure></div>';
    /* No photographs, but the drill is drawn (js/data/poses.js). */
    else if(hasPose(nD))b+='<div class="exd-pose" role="img" aria-label="'+esc(exName(nD))+'">'+poseSvg(nD)+'</div>';
    /* What it works, drawn: the primary muscle in the accent, the secondary ones
       lighter, front and back, beside the same two facts in words. */
    var pfD=/pelvic floor/i.test(nD),mnD=pfD?esc(t("Pelvic floor")):tm(mD);
    var secT=secD.length?secD.map(function(s){return tm(s);}).join(" \u00b7 "):"—";
    var mapD=onMap(mD),musD="";
    if(mapD){
      var litD={};secD.forEach(function(s){litD[s]="s";});if(pfD)litD["Core.pf"]="p";else litD[mD]="p";
      musD='<section class="pn"><h3>'+t("Muscles worked")+'</h3><div class="exd-musc">'+(pfD?pelvisSvg(esc(t("Primary"))+": "+mnD):bodySvg(litD,t("Primary")+": "+mnD+". "+t("Secondary")+": "+secT+"."))
       +'<div class="exd-musc-t"><div><span><i class="bmk p" aria-hidden="true"></i>'+t("Primary")+'</span><b>'+mnD+'</b></div>'
       +(secD.length?'<div><span><i class="bmk s" aria-hidden="true"></i>'+t("Secondary")+'</span><b>'+secT+'</b></div>':'')+'</div>'+(pfD?'<p class="pelv-say">'+esc(t("A sling of muscle inside the pelvis, from the pubic bone to the tailbone."))+'</p>':'')+'</div></section>';}
    /* A video of it (owner, 24 Dec, from the other app): YouTube with the search done, in the
       app's language. Only the exercise's name is sent, and only on a tap. */
    var ytD=isActivity(nD)?"":'<a class="exd-yt" data-yt="1" href="'+esc(ytSearch(nD))+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(t("Watch on YouTube")+": "+exName(nD))+'">'
      +'<svg viewBox="0 0 24 24" aria-hidden="true"><path class="r" d="M5 5h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z"/><path class="p" d="M10 8.8v6.4l5.4-3.2z"/></svg><span dir="ltr">YouTube</span></a>';
    b+='<div class="exd-facts">'
     +(mapD?'':'<div><span>'+t("Primary")+'</span><b>'+mnD+'</b></div>'
       +'<div><span>'+t("Secondary")+'</span><b>'+secT+'</b></div>')
     +'<div><span>'+t("Equipment")+'</span><b>'+t(lD?lD[2]:"Other")+'</b></div>'
     +(customOf(nD)?'':'<div><span>'+t("Difficulty")+'</span><b>'+t(difficultyOf(nD))+'</b></div>')
     /* What it trains as a coach would say it: what a replacement keeps. */
     +(movementOfEx(nD)?'<div class="wide"><span>'+t("Movement")+'</span><b>'+t(movementLabel(movementOfEx(nD)))+'</b></div>':'')+'</div>'
     +(isUnilateral(nD)?'<p class="exd-uni">'+t("One side at a time. Log the reps for one side; with dumbbells, the weight in one hand.")+'</p>':'')+'</section>';
    /* How it is done: every step when they are few, else three and the rest a tap away (nobody
       reads five paragraphs between sets), the row that opens them last in the list as in every
       other one. The mistakes come from the movement, so every press shows the same three: one
       closed row under the steps. */
    /* A leg curl is filed with the elbow curls, a leg raise with the rows: each is told what is its own (view.js wordsOf). */
    var waitD=stepsToCome(nD)&&NOSTEPS!==nD;if(waitD)awaitSteps(nD);
    b+='<section class="pn exd-how">'+howHtml(nD,ytD,waitD);
    b+='</section>'+musD;
    /* The frame pins ADD TO WORKOUT to the foot of the screen. It shows only when
       there is a day open to put the exercise in and no workout running. V.dayId
       survives into a live session, so the day test alone would offer "add" from the
       ⓘ mid-set — and it would add to the plan, not to the workout in front of you. */
    /* Opened from the picker's ⓘ: its own Add (or Swap), which goes back to the picker as it
       was and picks there, so every way the picker adds or swaps is the one used. */
    if(V.sd.ret&&V.sd.ret.s==="exercise"){var rdD=V.sd.ret.d||{};
      b+='<button class="btn exd-add" data-pkadd="'+esc(nD)+'">'+esc(t(rdD.replace||rdD.swaplive?"Swap for this":"Add to workout"))+'</button>';}
    else if(!S.active&&V.tab==="train"&&V.train==="day"&&dayOf(V.dayId)&&!V.sd.ret)
      b+='<button class="btn exd-add" data-pickex="'+esc(nD)+'">'+t("Add to workout")+'</button>';
    /* From anywhere else, it asks which day (3.69: it used to add to whichever day was
       opened last, unseen), and says when the program already has it. */
    else if(!S.active&&!V.sd.ret&&split()&&V.tab==="train"&&!isActivity(nD)){
      var onD=split().days.filter(function(x){return x.ex.some(function(e){return e.name===nD;});}).map(function(x){return planName(x.name);});
      b+=(onD.length?'<p class="exd-on">'+esc(t("In your program: {d}").replace("{d}",onD.join(S.prefs.lang==="ar"?"، ":", ")))+'</p>':'')
       +'<button class="btn exd-add" data-addto="'+esc(nD)+'">'+esc(t("Add to my program"))+'</button>';}
    var aboutD=b;b="";
    /* Progress (owner, 20 Dec: an empty tab for pull-ups, done at body weight): four figures
       from every session of it — the estimated max (Epley, capped at 12 reps, counting body
       weight where it is part of the load), the heaviest load added, the best set (load ×
       reps) and the most reps in a set. A figure it has no data for says so; a lift with no
       figure at all says that, in a line. */
    var cardD=function(v,lbl){return '<div class="exd-pc'+(v?'':' none')+'"><b class="num">'+(v||esc(t("No data yet")))+'</b><span>'+esc(t(lbl))+'</span></div>';};
    if(prD.e||prD.w||prD.vol||prD.mr)
      b+='<div class="exd-pcs">'+cardD(prD.e?fmtEst(prD.e):"","Estimated max")+cardD(prD.w?fmtW(prD.w):"","Heaviest")
       +cardD(prD.vol?fmtN(toDisp(Math.round(prD.vol)))+' '+esc(wUnit()):"","Best set")+cardD(prD.mr?String(prD.mr):"","Most reps")+'</div>';
    else b+='<p class="exd-none">'+esc(t("Nothing to show yet: log this exercise and its progress shows here."))+'</p>';
    /* Its estimated max over every session (owner, 19 Dec): Epley capped at 12 reps,
       as everywhere, to the half unit and called an estimate. The lift's own page
       (Progress) has the range and the records. */
    var serD=prD.e?e1rmSeries(nD,0):[];
    if(serD.length>=2)b+='<div class="pn exd-prog"><h3>'+t("Estimated max")+'</h3>'
     +lineChart(serD.map(function(p){return {d:p.d,v:est(p.v)};}),{fill:true,key:"exd"+nD,fmt:function(v){return "≈"+v+" "+wUnit();},aria:exName(nD)+", "+t("Estimated max")})
     +'<button class="pglink" data-lift="'+esc(nD)+'">'+esc(t("See progress"))+' <span class="ico ico-chev" aria-hidden="true"></span></button></div>';
    var progD=b;b="";
    var simD=LIB.filter(function(l){return l[1]===mD&&l[0]!==nD&&(S.skip||[]).indexOf(l[0])<0&&patternOf(l[0])===pD;}).slice(0,6);
    if(simD.length){
      b+='<section class="pn exd-sim"><h3>'+t("Similar exercises")+'</h3><div class="tdays">';
      simD.forEach(function(l){
        b+='<button class="trow libtrow" data-exdetail="'+esc(l[0])+'">'+thumb(l[0],44)
         +'<span><span class="trow-n">'+esc(exName(l[0]))+'</span>'
         +'<span class="trow-s">'+t(l[2])+' \u00b7 '+t(difficultyOf(l[0]))+'</span></span>'
         +'<span class="ico ico-chev" aria-hidden="true"></span></button>';});
      b+='</div></section>';}
    var simHtml=b;
    b=headD+(pvD?seg({items:[["about",t("About")],["hist",t("History")],["prog",t("Progress")]],value:tabD,attr:"exdtab",tabs:true,cls:"uline exd-tabs",label:t("Exercise"),key:"exdtabs"}):'')
     /* Tabs by tap only (owner, 20 Dec: turning the 3D figure swiped to the next tab). */
     /* Each tab in the same pane, so all three start the same distance under the line
        (owner, 21 Dec: About and History touched it, Progress stood 12 px below). */
     +'<div class="exd-pane">'+(tabD==="hist"?'<div class="exd-hist">'+histRows(nD)+'</div>':tabD==="prog"?progD:aboutD+simHtml)+'</div>';
  }
  /* The finish screen is a page now (js/ui/views/finish.js, WP-4), not a sheet. */
  else if(V.sheet==="gear"){
    /* The equipment library (4.63): searched or picked from, and the coach follows it. */
    var full=!S.gear||!S.gear.length,have=S.kit||kitFrom(S.gear,(S.profile||{}).bar);
    if(!V.kitmine&&!full)V.kitmine=have.slice();
    b='<div class="srch-top"><div class="shh srch-title"><span class="shk">'+t("Training")+'</span><h2>'+t("My equipment")+'</h2></div>'
     +kitField(V.kitq,"kitq")
     +'<div class="kit-p" role="group" data-k="kitp">'+[["full","Full gym",full],["none","No equipment",!full&&!have.length]].map(function(x){
        return '<button class="pill'+(x[2]?' a':'')+'" data-kitset="'+x[0]+'" aria-pressed="'+x[2]+'">'+esc(t(x[1]))+'</button>';}).join("")+kitSort()+'</div></div>'
     +'<div class="srch-body"><div class="kit-l" data-k="kitl">'+kitList(have,V.kitq,V.kitmine)+'</div></div>';
  }
  else if(V.sheet==="likes"){
    b='<h2>'+t("Favourites")+'</h2>';
    if(!S.favs.length)b+='<p class="tiny">'+esc(t("Star an exercise to keep it here."))+'</p>';
    else{b+='<div class="list">';
      S.favs.forEach(function(n){b+='<button class="item" data-fav="'+esc(n)+'">'+thumb(n,36)
        +'<span style="flex:1">'+esc(exName(n))+'</span><span class="pill a">'+t("Remove")+'</span></button>';});
      b+='</div>';}
  }
  else if(V.sheet==="exhist"){
    var nm3=V.sd.name,rows=[];
    S.sessions.forEach(function(ss){ss.entries.forEach(function(en){
      if(en.name===nm3&&en.sets.length)rows.push({d:ss.date,s:en.sets});});});
    b='<h2>'+esc(exName(nm3))+'</h2><p class="tiny" style="margin:2px 0 14px">'+rows.length+' '+t("sessions logged")+'</p>';
    b+=histRows(nm3);
  }
  else if(V.sheet==="coach"){
    var F=friends(),names=Object.keys(F);
    b='<h2>'+t("Friends I follow")+'</h2><p class="tiny" style="margin:2px 0 14px">'
     +'Read only. Nothing here touches your own log.</p>';
    if(!names.length)b+='<p class="tiny">Nobody yet. Ask a friend to tap Share my progress '
      +'and send you the code.</p>';
    names.forEach(function(n){
      var st=snapStats(F[n]);
      b+='<div class="card"><div class="row"><h3>'+esc(n)+'</h3>'
       +'<span class="tiny">'+(F[n].at?shortd(F[n].at):"")+'</span></div>'
       +'<div class="grid3 mt">'
       +'<div><div class="tiny">'+t("Sessions")+'</div><div class="big" style="font-size:19px">'+st.count+'</div></div>'
       +'<div><div class="tiny">'+t("Volume")+'</div><div class="big" style="font-size:19px">'+Math.round(st.vol/1000)+'k</div></div>'
       +'<div><div class="tiny">'+t("Weight")+'</div><div class="big" style="font-size:19px">'+(st.avg7||st.weight||"—")+'</div></div>'
       +'</div>';
      if(st.last)b+='<p class="tiny mt">Last trained '+shortd(st.last)+'</p>';
      if(st.body.length>1)b+=sparkline(st.body.map(function(x){return x[1];}),
        st.body.map(function(x){return shortd(x[0]);}),"var(--accent)");
      var pk=Object.keys(st.prs).slice(0,6);
      if(pk.length){b+='<div class="tiny mt">'+t("Best lifts")+'</div>';
        pk.forEach(function(k){b+='<div class="row" style="font-size:13px;margin-top:3px">'
          +'<span class="dim">'+esc(k)+'</span><span class="num">'+st.prs[k][0]+' × '+st.prs[k][1]+'</span></div>';});}
      b+='<button class="btn d sm mt" data-unfollow="'+esc(n)+'">Remove '+esc(n)+'</button></div>';});
    b+='<div class="sec">'+t("Add or update a friend")+'</div>'
     +'<textarea id="fp" placeholder="Paste the code they sent you" style="width:100%;height:120px;'
     +'background:var(--raised);color:var(--text);border:1px solid var(--border);border-radius:11px;'
     +'padding:12px;font-size:12px"></textarea>'
     +'<button class="btn" data-addfriend="1">'+t("Add them")+'</button>';
  }
  else if(V.sheet==="restore"){
    b='<h2>'+t("Restore")+'</h2><p class="tiny" style="margin:2px 0 12px">'+t("Paste a backup. This replaces everything currently in the app.")+'</p>'
     +'<label class="btn g" style="cursor:pointer">'+t("Choose backup file")
     +'<input type="file" id="rsfile" accept="application/json,.json,text/plain" style="display:none"></label>'
     +'<textarea id="rs" placeholder="'+esc(t("…or paste the backup text here"))+'" style="width:100%;height:160px;margin-top:10px;background:var(--raised);color:var(--text);'
     +'border:1px solid var(--border);border-radius:11px;padding:12px;font-size:16px"></textarea>'
     +'<button class="btn" data-dorestore="1">'+t("Restore")+'</button>';
  }
  /* One of your own foods, per serving: the name, what a serving is, and what is in
     it. Opened from My Foods, for a new food or one you made before. */
  else if(V.sheet==="myfood"){
    var mid=V.sd&&V.sd.id,mfx=mid&&mid!=="new"?(S.myFoods||[]).filter(function(x){return x.id===mid;})[0]:null;
    var mv=mfx||{n:"",kcal:"",p:"",c:"",f:"",s:[[""]]};
    b=afHead(t(mfx?"Edit food":"New food"),{sub:'<span class="afsub">'+esc(t("Per serving"))+'</span>'})
     +'<label class="aflbl" for="mf_n">'+esc(t("Food name"))+'</label>'
     +foodName1(V.sd&&V.sd.ph!==undefined?V.sd.ph:mv.ph,mv.n)
     +'<label class="aflbl" for="mf_s">'+esc(t("Serving size"))+'</label>'
     +'<input id="mf_s" class="affield" value="'+esc((mv.s&&mv.s[0]&&mv.s[0][0])||"")+'" placeholder="'+esc(t("1 serving"))+'" autocomplete="off">'
     +'<div class="aflbl">'+esc(t("Macronutrients"))+'</div>'
     +'<div class="aftiles">'
     +afTile("mf_k",t("Calories"),"kcal",mv.kcal,t("Auto"),"numeric")
     +afTile("mf_p",t("Protein"),"g",mv.p,"0","decimal")
     +afTile("mf_c",t("Carbs"),"g",mv.c,"0","decimal")
     +afTile("mf_f",t("Fat"),"g",mv.f,"0","decimal")+'</div>'
     +(mfx?'<p class="afnote">'+esc(t("Anything already logged keeps the numbers it was logged with."))+'</p>':'')
     +'<button class="btn afcta" data-savemyfoodx="'+esc(mfx?mfx.id:"new")+'">'+esc(t("Save"))+'</button>';
  }
  else if(V.sheet==="plates"){
    var pw=num(V.draft.w),pbar=barKg();
    var plan=platePlan(pw,pbar);
    b='<h2>'+t("Plates")+'</h2>'
     +'<p class="tiny" style="margin:2px 0 14px">'+t("Per side, heaviest first.")+'</p>'
     +'<div class="card" style="text-align:center">'
     +'<div class="tiny">'+t("Target")+'</div>'
     +'<div class="metric" style="font-size:34px;margin-top:2px">'+fmtW(pw)+'</div></div>';
    b+='<div class="rowc" style="gap:var(--s2);flex-wrap:wrap;margin-bottom:var(--s3)">'
     +'<span class="tiny" style="width:100%">'+t("Bar")+'</span>'
     +[20,15,10,0].map(function(bw){
       return '<button class="pill'+(pbar===bw?" a":"")+'" data-bar="'+bw+'">'
         +(bw?toDisp(bw)+wUnit():t("No bar"))+'</button>';}).join("")
     +'</div>';
    /* With no weight entered the target is 0, which is not a bar problem — saying so
       sent people looking for a fault that was not there. */
    if(!pw){
      b+='<p class="tiny">'+t("Enter a weight for this set first.")+'</p>';
    }else if(plan.under){
      b+='<p class="tiny">'+t("The target is lighter than the bar.")+'</p>';
    }else if(!plan.plates.length){
      b+='<p class="tiny">'+t("Just the bar.")+'</p>';
    }else{
      b+='<div class="list">'+plan.plates.map(function(x){
        return '<div class="item"><span style="font-weight:700">'+x.w+wUnit()+'</span>'
          +'<span class="dim">× '+x.n+'</span></div>';}).join("")+'</div>';
      b+='<p class="tiny">'+t("Each side")+': '+r1(plan.perSide)+wUnit()+'.'
       +(plan.left>0?' '+t("Cannot make the last")+' '+plan.left+wUnit()+'.':'')+'</p>';
    }
  }
  else if(V.sheet==="note"){
    b='<h2>'+t("Session note")+'</h2>'
     +'<p class="tiny" style="margin:2px 0 12px">'
     +t("Saved with the workout. How you felt, what hurt, what to change next time.")+'</p>'
     +'<textarea id="snote" rows="5" placeholder="'+t("Left shoulder tight on the second set…")+'" '
     +'style="width:100%;background:var(--raised);color:var(--text);border:1px solid var(--border);'
     +'border-radius:11px;padding:12px;font-size:16px;resize:none">'
     +esc((S.active&&S.active.notes)||"")+'</textarea>'
     +'<button class="btn" data-savenote="1">'+t("Save")+'</button>';
  }
  /* One wrapper, 21 sheets. The close control is sticky so it survives long content —
     tapping outside only ever exposed a ~12vh strip, which is why sheets felt trapped. */
  /* ask and confirm already carry their own explicit Cancel, so the wrapper's
     trailing Close would be a third way to dismiss the same sheet. */
  /* A destructive confirmation is the one sheet a stray tap must not dismiss: an
     ambiguous dismiss on a prompt like that is unsafe. It keeps the ✕ and Cancel. */
  var hard=(V.sheet==="confirm"&&V.sd&&V.sd.hard);
  /* Exercise names run long and wrap; a heart sitting inline beside one gets shoved
     around by the wrap, so it belongs in the header where its position is fixed. */
  var favName=(V.sheet==="exdetail"&&V.sd&&V.sd.name)?V.sd.name:null;
  var star=favName
    ?'<button class="favstar'+(isFav(favName)?" on":"")+'" data-fav="'+esc(favName)+'" '
      +'aria-pressed="'+(isFav(favName)?"true":"false")+'" aria-label="'
      +(isFav(favName)?t("Remove from favourites"):t("Add to favourites"))+'">'
      +HEART+'</button>'
    :'';
  /* Every sheet opens the same way as My Training: a red kicker naming where it
     belongs, a large title, then its subtitle. The sheets write a plain <h2> and a
     p.tiny; this lifts that pair into the shared header rather than editing thirty
     templates that would then drift apart again. */
  var kick=SHEET_KICK[V.sheet];
  if(kick)b=b.replace(/^\s*<h2([^>]*)>([\s\S]*?)<\/h2>(\s*<p class="(?:tiny|sub)"[^>]*>[\s\S]*?<\/p>)?/,
    function(m,at,title,sub){
      return '<div class="shh"><span class="shk">'+esc(t(kick))+'</span><h2'+at+'>'+title+'</h2>'
        +(sub?sub.replace(/<p class="(?:tiny|sub)"[^>]*>/,'<p class="shsub">'):'')+'</div>';});
  var cf=V.sheet==="confirm"||V.sheet==="done"||V.sheet==="hurt";
  /* A search sheet is laid out differently from the rest: a fixed top (title, field,
     filters) over a list that scrolls on its own, sized to what the keyboard leaves. */
  var srch=b.indexOf('<div class="srch-top">')===0;
  /* A sheet of tabs (the exercise's About · History · Progress, the timer's modes) keeps one
     height whichever tab is open (owner, 21 Dec: History "bounces down", Progress back up). */
  var tabbed=V.sheet==="exdetail"||b.indexOf('class="swpane')>=0;
  return '<div class="sheet"'+(hard?'':' data-close="1"')+'>'
        +'<div class="sheetbox'+(cf?' cfbox':'')+(srch?' srch':'')+(tabbed?' tabbed':'')+(favName?' exdb':'')+'" data-stop="1" role="dialog" aria-modal="true">'
        +'<div class="sheethead">'
        +(hard?'':'<span class="grab" aria-hidden="true"></span>')
        +(favName?'<h2 class="exd-t" dir="auto">'+esc(exName(favName))+'</h2>':'')
        +star
        +'<button class="x" data-close="1" aria-label="'+t("Close")+'">✕</button></div>'
        /* The ✕, a tap outside and a drag down all close this. A fourth control at
           the end of the scroll was noise. */
        +b+'</div></div>';}


export {busyHere, busySays, vSheet};
