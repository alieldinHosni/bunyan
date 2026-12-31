/* Bunyan — session
   The live session surface and rest screen. Execution, not editing. */
import {rulesFor} from "../../engine/conditions.js";
import {featOn} from "../../engine/feat.js";
import {t, tm, tu} from "../../i18n/dict.js";
import {exMedia, exThumb, isBarbell, isUnilateral, muscleOfEntry, secondaryOf, exRec} from "../../data/exercises.js";
import {bodyView} from "../../data/bodymap.js";
import {partOf} from "../../data/parts.js";
import {holdState} from "../hold.js";
import {exName, planName} from "../../i18n/exnames.js";
import {barKg, bwShare, dbTotal, incrementFor, inDeload, lastWeight, prevPerf, recommend} from "../../engine/formulas.js";
import {incrementOf} from "../../engine/lifts.js";
import {actIcon, actInfo, actKcal, actRate, INTENSITY, intensityOf, isActivity} from "../../data/activities.js";
import {S, travelGear} from "../../state.js";
import {fmtW, inLb, toDisp, wUnit} from "../../units.js";
import {esc, fmtN, num, shortd} from "../../util.js";
import {ex_isTimed, V} from "../view.js";
import {vWarm, warmShown} from "./warmup.js";
import {glyph} from "../glyphs.js";
import {hapOn, hb} from "../haptic.js";
import {atGym, isShared, visualOf} from "../../data/gearart.js";
import {listOn, vList} from "../worklist.js";

/* ============================================================ SESSION
   Execution surface, not an editor. vDay() prescribes the work; this screen only
   runs it. Every control answers one of: what am I doing, which set am I on, what
   did I do last time, am I resting, what is next. */
var LOADED=/Carry|Farmer|Yoke/i;
function painRecent(name){
  var n=0,seen=0;
  for(var i=0;i<S.sessions.length&&seen<3;i++){
    var e=S.sessions[i].entries.filter(function(x){return x.name===name;})[0];
    if(!e)continue;seen++;if(e.pain)n++;}
  return n>=2;}
/* Rows an entry shows: the prescription plus any the user added, never fewer than
   the sets already logged. */
function rowsFor(e){
  /* An activity is one bout unless another is added. */
  if(isActivity(e.name))return Math.max(1+(e.extra||0),e.sets.length);
  return Math.max(1,(e.planned.sets||3)+(e.extra||0),e.sets.length);}

/* ---- supersets ------------------------------------------------------------
   A superset is a shared `grp` tag on exercises that sit next to each other. The
   run is recomputed from adjacency every time rather than stored, so reordering a
   day can never leave a group pointing at exercises that have moved apart — it
   just splits into smaller groups, or back into singles. */
function groupRun(list,i){
  var g=list[i]&&list[i].grp;
  if(!g)return [i];
  var s=i,e=i;
  while(s>0&&list[s-1].grp===g)s--;
  while(e<list.length-1&&list[e+1].grp===g)e++;
  var out=[];for(var k=s;k<=e;k++)out.push(k);
  return out.length>1?out:[i];}
/* Where to go after logging a set inside a superset: across the round first, then
   back to the top for the next round. null once the whole group is done. */
function groupNext(list,i){
  var run=groupRun(list,i);
  if(run.length<2)return null;
  var pos=run.indexOf(i),k,j;
  for(k=pos+1;k<run.length;k++){
    j=run[k];
    if(list[j].sets.length<list[i].sets.length&&list[j].sets.length<rowsFor(list[j]))return j;}
  for(k=0;k<=pos;k++){
    j=run[k];
    if(list[j].sets.length<rowsFor(list[j]))return j;}
  return null;}
/* In a list: the first of a superset says so, and those done with it have a plus (owner, 28 Dec, of "A1" and "A2":
   nobody knew them). */
/* Where it stands among the exercises done with it: 1 the first, 2 between, 3 the last; 0 on its own. */
function groupSpot(list,i){var run=groupRun(list,i),k=run.indexOf(i);return run.length<2?0:k===0?1:k===run.length-1?3:2;}
function groupLabel(list,i){
  var run=groupRun(list,i);return run.length<2?"":run[0]===i?t("Superset"):"+";}
/* prefs.rpe: "every" asks on all sets, "last" only on the final one, "off" never. */
function rpeWanted(i,rows){
  if(S.prefs.rpe==="off")return false;
  if(S.prefs.rpe==="last")return i>=rows-1;
  return true;}
function mmss(s){s=Math.max(0,Math.round(s));
  return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");}

/* ---- the session clock ----------------------------------------------------
   Seven minutes with no set logged is a break, not a rest. Arbitrary, and it will
   occasionally clip a genuinely long rest between heavy singles, so it is one
   constant and one line to change. */
var IDLE_PAUSE=7*60*1000;
/* Derived from timestamps, never counted by an interval. iOS suspends the page the
   moment it is backgrounded, so anything that ticks is wrong the instant the phone
   is put down; this returns the right number even after hours asleep.

   Inactivity means no set logged — not the app being backgrounded. Someone can sit
   with the session open between sets, and that time counts. */
function sessionClock(a){
  if(!a)return {ms:0,paused:false};
  var last=a.lastSet||a.started||Date.now();
  var base=a.activeMs||0;
  var since=Date.now()-last;
  if(since<IDLE_PAUSE)return {ms:base+since,paused:false};
  return {ms:base+IDLE_PAUSE,paused:true};
}
/* Wall clock, kept alongside active time. Summing only the active periods would
   throw away when the session actually happened, which cannot be recovered. */
function sessionWall(a){ return a&&a.started?Date.now()-a.started:0; }
/* Called when a set is logged: closes the period that just ended and starts a new
   one. Anything past the threshold was a break and does not accrue. */
function noteSet(a){
  if(!a)return;
  var now=Date.now(), last=a.lastSet||a.started||now;
  a.activeMs=(a.activeMs||0)+Math.min(now-last,IDLE_PAUSE);
  a.lastSet=now;
}

/* The weight step of an exercise at a load: the progression engine's own
   (lifts.js incrementOf, through formulas.js for the lifter's own step, the unit and
   how dumbbells are logged), so the steppers and the suggestions cannot disagree.
   Bodyweight lifts have no equipment step; their added load steps as other kit does. */
/* A barbell moves by the smallest pair of plates, one a side: 2.5 kg, or 5 lb. */
function weightStep(name,w){
  var s=incrementFor(name,w)||incrementOf("",w,{lb:inLb()});
  return isBarbell(name)?Math.max(s,inLb()?5/2.2046:2.5):s;}

/* ---- the rows of an exercise, in order --------------------------------------
   Logged sets first, then what is still to do: the warm-ups queued with + Warm-up
   (e.wuq), then the working sets. A warm-up has no number; working sets are counted
   1, 2, 3 on their own. */
function rowPlan(e){
  var rows=rowsFor(e),out=[],k=0,q=Math.max(0,num(e.wuq)),i;
  for(i=0;i<rows;i++){
    var done=i<e.sets.length,wu=done?!!e.sets[i].wu:(i-e.sets.length)<q;
    if(!wu)k++;
    out.push({i:i,done:done,wu:wu,n:wu?0:k,set:done?e.sets[i]:null});}
  return out;}
/* The working sets of an exercise, planned and done. */
function workCount(plan){return plan.filter(function(r){return !r.wu;}).length;}
/* "6–10 reps", "40–60 s", "max": the reps half of the dose, for the set line. */
/* The prescribed tempo, carried to the exercise sheet so its figure performs it
   (js/ui/mannequin.js fig3dHtml tempo). */
function exTempoAttr(e){var m=e.planned&&e.planned.tempo&&String(e.planned.tempo).match(/[\dX]-[\dX]-[\dX]-[\dX]/);return m?' data-tempo="'+m[0]+'"':"";}
/* Which side of the body, and which half of it, shows a muscle best. */
var MFRAME={Chest:["f","upper"],Back:["b","upper"],Shoulders:["f","upper"],Biceps:["f","upper"],Triceps:["b","upper"],
  Forearms:["f","upper"],Core:["f","upper"],Quads:["f","legs"],Hamstrings:["b","legs"],Glutes:["b","legs"],
  Adductors:["f","legs"],Calves:["b","legs"]};
/* A set as the rows and the reference line say it: "60 kg × 8", "+10 kg × 6", "BW × 12",
   "45 s". */
function setText(name,x,timed){
  if(timed)return '<span class="num">'+num(x.r)+'</span> '+t("s");
  var bwl=bwShare(name)>0;
  if(num(x.w))return '<span class="num">'+(bwl?"+":"")+toDisp(x.w)+'</span> '+wUnit()+' × <span class="num">'+num(x.r)+'</span>';
  return (bwl?t("BW")+' × ':'')+'<span class="num">'+num(x.r)+'</span>'+(bwl?'':' '+t("reps"));}
function fill(s,n){return s.replace("{n}",'<span class="num">'+n+'</span>');}

/* The workout's icons, from the app's one line set (js/ui/glyphs.js). */
var IC={info:glyph("info"),swap:glyph("swap"),check:glyph("check"),chev:glyph("chev","flip"),skip:glyph("skip","flip"),
  plus:glyph("plus"),minus:glyph("minus"),down:glyph("caret","ss-caret"),pause:glyph("pause","i-pause"),play:glyph("play","i-play"),
  flame:glyph("flame"),close:glyph("close"),more:glyph("more")};
/* How long the "Set 2 logged" state holds the log control before it reads "Log set 3". */
var LOGGED_MS=2000;
function justLogged(){
  var j=V.justLogged;
  return j&&j.idx===V.logIdx&&Date.now()-j.at<LOGGED_MS?j:null;}

/* ---- the rest, in place --------------------------------------------------------
   A band above the next set, not a screen over it: the set's numbers and the check stay
   under the thumb, and the check logs from here. Time up, the band is the alert. */
function restOn(){return !!S.active&&(V.restEnd>Date.now()||V.restPaused||V.restDone);}
function restLeft(){return V.restPaused?V.restLeft:Math.max(0,Math.ceil((V.restEnd-Date.now())/1000));}
function restPct(){var total=Math.max(1,V.restTotal||1);return Math.max(0,Math.min(100,restLeft()/total*100));}
function vRestBand(){
  if(V.restDone)
    return '<section class="rb over" data-k="rest" role="alert"><div class="rb-l"><div class="rb-done">'+t("Rest complete")+'</div>'
     +(V.restOver?'<div class="rb-sub"><span class="num" id="restOver">'+overText()+'</span> '+t("over your rest")+'</div>':'')
     +'</div><div class="rb-ctl">'
     /* More rest, or put it away: the choice is the lifter's, not the timer's. */
     +hb('<button class="num rb-more" data-rest="extend" dir="ltr" aria-label="'+t("30 seconds more rest")+'">+30</button>')
     +hb('<button class="rb-close" data-rest="skip" aria-label="'+t("Close")+'">'+IC.close+'</button>')+'</div></section>';
  var paused=V.restPaused;
  return '<section class="rb wglass'+(paused?' paused':'')+'" data-k="rest" id="restBand" aria-label="'+t("Rest")+'"><div class="rb-top">'
   /* The rest as a stopwatch running down (owner, 21 Dec: the redesign): the arc is what
      is left. It replaced a flat bar under the band. */
   +'<svg class="rb-ring" viewBox="0 0 44 44" aria-hidden="true"><path class="rb-crown" d="M18.5 3.5h7M22 3.5v3.6M33.6 9.6l2.2-2.2"/>'
   +'<circle class="rb-tr" cx="22" cy="25" r="15"/><circle id="restBar" class="rb-arc" cx="22" cy="25" r="15" pathLength="100" stroke-dasharray="'+restPct().toFixed(1)+' 100" transform="rotate(-90 22 25)"/></svg>'
   +'<div class="rb-l"><div class="rb-k">'+t("Rest")+'</div><div class="rb-t num" id="restDig">'+mmss(restLeft())+'</div></div>'
   +'<div class="rb-ctl">'
   +hb('<button class="num" data-rest="-30" aria-label="'+t("30 seconds less")+'">−30</button>')
   +hb('<button id="restMain" data-rest="'+(paused?"resume":"pause")+'" aria-label="'+t(paused?"Resume":"Pause")+'">'+IC.pause+IC.play+'</button>')
   +hb('<button class="num" data-rest="30" aria-label="'+t("30 seconds more")+'">+30</button>')+'</div></div>'
   +'</section>';}

/* ---- the set being done -----------------------------------------------------------
   Its two numbers are the largest thing on the screen; the steppers move them by the
   progression engine's own step, so the buttons and the suggestions cannot disagree.
   Tapping a number types into it, for a big jump. */
/* A number box as wide as its figure, so its unit sits beside it (fields.js keeps it so
   while typing). */
function chW(v){return 'width:'+(Math.max(1,String(v).length)+0.4)+'ch';}
/* A health condition's cue on every working set (engine/conditions.js): how to breathe,
   and to get up slowly. Quiet, one line; both views of the workout say it. */
function condCue(row){
  var CR=!row||row.wu?null:rulesFor(S.profile);
  return CR&&(CR.steady||CR.slowStand)?'<p class="sc-cond" data-k="cond">'+esc(t(CR.steady&&CR.slowStand?"Breathe out on the effort, never hold your breath, and stand up slowly."
    :CR.steady?"Breathe out on the effort and never hold your breath.":"Stand up slowly between exercises."))+'</p>':"";}
/* What there is to say about the exercise before its first working set, under the set
   list (WP-3 moved it off the set card): the first time on it, back after a long gap, the
   rule of an AMRAP set, the plan's own cue. Quiet; nothing once a working set is in. */
function exNotes(e,row,p,timed){
  if(!row||row.wu||e.sets.some(function(x){return !x.wu;}))return "";
  /* Simple mode: only the plan's own cue, nothing the app works out. */
  if(!featOn("suggest"))return e.planned&&e.planned.note?'<p class="sl-note" data-k="slnote"><span class="sc-cue">'+esc(e.planned.note)+'</span></p>':"";
  var rec=recommend(e),out=[];
  /* That it is the first time is plain from "Last time" being empty (owner, 30 Dec: "obvious and unnecessary"); someone new to
     weights is still told how heavy. */
  if(!p&&!timed){if(!num(e.planned.w0)&&S.profile&&S.profile.level==="new"&&!(bwShare(e.name)>0)&&(exMedia(e.name)||{}).e!=="Bodyweight")out.push(esc(t("Pick a weight you could lift three or four more times.")));}
  /* Back on a lift after six weeks or more (engine/lifts.js): today's weight is found,
     not taken from then; last time is in the rows, for reference. */
  else if(rec&&rec.gap)out.push(esc(t("Last time"))+' <b><span class="num">'+esc(rec.last)+'</span></b> · '+esc(shortd(rec.lastDate))+'. '+esc(t(rec.note)));
  else if(rec&&rec.amrap)out.push(esc(t("As many clean reps as you can. Beat last time.")));
  /* The coach's cue for it, from an imported plan or a note of your own. */
  if(e.planned.note)out.push('<span class="sc-cue">'+esc(e.planned.note)+'</span>');
  return out.length?'<p class="sl-note" data-k="slnote">'+out.join(" ")+'</p>':"";}
/* Today's suggestion in a few words, for the head of an open row of the list (js/ui/worklist.js): what to lift against last
   time, before the first set. "" when there is nothing to go by. */
function todaySay(e,row){
  if(!row||row.wu||isActivity(e.name)||!featOn("suggest")||e.sets.some(function(x){return !x.wu;}))return "";
  var r=recommend(e);if(!r)return "";
  if(r.gap)return esc(t("A long time since the last one: start lighter."));
  if(r.amrap)return esc(t("As many clean reps as you can. Beat last time."));
  if(r.est)return esc(t("Estimated from your best set. Adjust after the first."));
  /* A day to go easy, or one with no weight of its own: the figures in the row say it. */
  if(r.bw||r.ready||r.hold||!num(r.w)||!num(parseFloat(r.last)))return "";
  var d=Math.round((num(r.w)-parseFloat(r.last))*100)/100;
  return d>0?fill1(t("{w} more than last time"),fmtW(d)):d<0?fill1(t("{w} less than last time"),fmtW(-d)):esc(t("Same weight as last time"));}
function fill1(s,w){return esc(s).replace("{w}",'<b><bdi>'+esc(w)+'</bdi></b>');}
/* The plates line's words for a total, kg: "" when there is nothing to load. The
   field's typing updates it in place (handlers/fields.js), the rest of the card as it is. */
function plateLine(w){
  if(!(num(w)>0)||!(barKg()>0))return "";
  var pp=platePlan(w,barKg());
  if(pp.under)return esc(t("Lighter than the bar"));
  if(!pp.plates.length)return esc(t("Just the bar"));
  return esc(t("Bar"))+' + '+pp.plates.map(function(x){return '<span class="num">'+(x.n>1?x.n+'×':'')+x.w+'</span>';}).join(' + ')
    +' '+esc(t("a side"))+(pp.left>0?' <span class="sc-pl-x">· '+esc(t("not exact"))+'</span>':'');}
/* The weight step the buttons show, in the unit on screen. */
function stepOf(e){
  var s=weightStep(e.name,V.draft.w);
  return r2(toDisp(s));}
function r2(x){return Math.round(x*100)/100;}

/* How hard the set just logged was: asked about that set, by its number, once it is
   done, when the setting asks for it (every set, or the last); a tap writes it to the
   set and the question goes. Not asked again once answered or once another set is in. */
function vRpeAsk(e,workN){
  if(S.prefs.rpe==="off")return "";
  var i=e.sets.length-1,x=e.sets[i];if(!x||x.wu)return "";
  /* Answered: drawn on while it plays out (V.rpeOut, handlers/session.js rpeset), the
     chosen number held, so a render in the meantime (the rest clock) does not cut it. */
  var out=V.rpeOut&&V.rpeOut.x===V.logIdx&&V.rpeOut.i===i?V.rpeOut:null;
  if(x.rpe&&!out)return "";
  if(!out&&V.rpeSkip&&V.rpeSkip.x===V.logIdx&&V.rpeSkip.i===i)return "";
  var k=e.sets.filter(function(s){return !s.wu;}).length;
  if(!out&&!rpeWanted(k-1,workN))return "";
  return '<section class="sc-rpe rpeask wglass'+(out&&out.go?' rowout slow':'')+'" data-k="rpeask" role="group" aria-label="'+esc(t("How hard was set {n}?").replace("{n}",k))+' (RPE)">'
   /* It takes the log control's place while it is asked (WP-3 review: a third tier hid the
      numbers on a small phone), so the set's Undo is here for as long as it is offered;
      after that, Skip puts the question away and Log set is back. */
   +'<div class="sc-rpe-h"><span class="val-k">'+esc(t("How hard was set {n}?").replace("{n}",k))+'<span class="rpe-sfx"> · RPE</span></span>'
   +(out?'':justLogged()?'<button class="undo" data-undolog="1">'+t("Undo")+'</button>':'<button class="rpe-skip" data-rpeskip="'+i+'">'+t("Skip")+'</button>')
   +'</div><div class="sc-rpe-c">'
   +[6,7,8,9,10].map(function(v){return hb('<button class="num'+(out&&out.v===v?' on':'')+'" data-rpeset="'+i+':'+v+'"'+(out?' disabled':'')+'>'+v+'</button>');}).join("")
   +'</div></section>';}
/* ---- the one primary action -------------------------------------------------------
   The check. It logs from the rest too; for a moment after, it says the set is logged
   and offers Undo, then reads the next set. */
/* A tap on a counting hold ends it and logs it: a stop, not a pause. */
var STOP='<svg class="gl i-stop" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg>';
/* The list keeps the seconds in the button; one exercise at a time has them above it. */
function list1(){return listOn(S.active);}
function holdDigits(s){return s>=60?mmss(s):String(s);}
function vLogControl(e,row,secs,pair){
  var j=justLogged();
  if(j)return '<div class="log ok" data-k="logok" role="status"><span class="log-c" aria-hidden="true">'+IC.check+'</span>'
    +'<b>'+(j.wu?t("Warm-up logged"):fill(t("Set {n} logged"),j.n))+'</b>'
    +'<button class="undo" data-undolog="1">'+t("Undo")+'</button></div>';
  if(!row){
    var last=V.logIdx>=S.active.entries.length-1;
    /* Its own key: a new button arriving, not the log button relabelled in place. */
    return hb('<button class="log" data-k="lognext" data-nextex="1"><span>'+t(last?"Finish workout":"Next exercise")+'</span>'
     +'<span class="log-c" aria-hidden="true">'+IC.chev+'</span></button>');}
  /* Held for seconds (a plank, a carry: the sets the card counts in Duration): the button
     starts the count, in itself (WP-3, F-B3). The count is hold.js's, painted into the
     button (data-holdt) a few times a second; at zero the set logs at the target. A tap
     while it runs logs the seconds held; a long press logs without the timer. The start
     is kept on the open workout (S.active.hold), so a reload carries on. */
  if(secs&&!row.wu&&!(S.active&&S.active.past)){
    var hd=S.active&&S.active.hold,run=hd&&hd.x===V.logIdx?holdState("wk"):null;
    if(run)return '<button class="log hold timing" data-k="log" data-holdset="1" data-holdt="wk" style="--p:'+run.p.toFixed(3)+'" aria-label="'+esc(t("Stop and log the seconds held"))+'">'
      /* Digits alone in .num (left to right); the unit beside it, so Arabic puts it on its own side. */
      +'<span class="hold-l" aria-live="off"><span class="hold-n num">'+holdDigits(run.left)+'</span> <span class="hold-u"'+(run.left>=60?' hidden':'')+'>'+t("s")+'</span></span>'
      +'<span class="hold-k">'+t("Tap to stop")+'</span>'
      +'<span class="log-c" aria-hidden="true">'+STOP+'</span></button>';
    return hb('<button class="log" data-k="log" id="holdGo" data-holdgo="1" aria-label="'+esc(t("Start {n} s").replace("{n}",num(V.draft.r)))+'">'
      +'<span>'+(list1()?fill(t("Start {n} s"),num(V.draft.r)):t("Start ").trim())+'</span>'
      +'<span class="log-c" aria-hidden="true">'+IC.play+'</span></button>');}
  var lbl=row.wu?t("Log warm-up"):t("Complete set")+' '+row.n,txt=row.wu?t("Log warm-up"):fill(t("Log set {n}"),row.n);
  /* The tick in the hand (owner, 3 Nov; tested on the iPhone with tests/haptics.html):
     Safari has no vibration API, but a native switch ticks the Taptic Engine when a tap
     toggles it, through its label too. So the control is a label around a visually hidden
     switch, looking and acting as the button did. The switch is the one focusable control,
     announced as a button with the same name; Space toggles it natively and Enter is
     wired in fields.js; app.js logs on the switch's click and ignores the label's own,
     so a tap logs once. With haptics off in Settings it is the plain button again. */
  return hb('<button class="log" data-k="log" data-logset="1" aria-label="'+esc(lbl)+'">'
   +'<span'+(hapOn()?' aria-hidden="true"':'')+'>'+txt+'</span>'
   +'<span class="log-c" aria-hidden="true">'+IC.check+'</span></button>');}

/* ---- sets so far ----------------------------------------------------------------
   Delete leads the row (settled), the tick ends it and takes the set back. Delete asks
   inside the row itself, not in a sheet. */
/* What is said before the day's first set: a low day, the plan's notes. */
function dayTop(a,doneAll){
  var h='';
  if(a.ready&&a.ready<=2&&doneAll===0){
    /* Today's suggestions are already lighter (see recommend()); fewer sets is offered. */
    h+='<div class="readynote" data-k="readynote">'+t("A low day. Today's suggestions are lighter; drop a set if you need to, or stop early. It still counts.")
     +(a.lighter?'':'<button class="btn g sm readyless" data-readyless="1">'+t("One set fewer on each exercise")+'</button>')+'</div>';
  }
  if(doneAll===0&&a.dayNotes&&a.dayNotes.length)
    h+='<details class="daynotes" data-k="daynotes"><summary>'+t("Notes for today")+'</summary>'
     +a.dayNotes.map(function(l){return '<p>'+esc(l)+'</p>';}).join("")+'</details>';
  return h;}
function exFlags(e){
  var h='';
  /* Pain flagged on this exercise in two of its last three sessions: say so before
     the first set, once, and point at a substitute. */
  if(!e.sets.length&&painRecent(e.name))
    h+='<div class="painnote" data-k="painnote">'+t("You flagged pain on this exercise recently. Consider a substitute, and if it keeps coming back, get it looked at.")
     +' <button class="linkbtn" data-swap="1">'+t("Replace it")+'</button></div>';
  /* The plan's other choice for this slot ("Pull-Ups or Seated Row"), one tap away
     until a set is logged. These optional lines are keyed, so one coming or going is
     put in or taken out and the set list after them is kept, not rebuilt. */
  if(e.alt&&!e.sets.length)
    h+='<button class="linkbtn exalt" data-k="exalt" data-swapalt="1">'+esc(t(e.altWhy==="gear"?"Don't have the kit?":"Or"))+' '+esc(exName(e.alt))+'</button>';
  return h;}

/* What the list view (js/ui/worklist.js) draws with, so both views say the same things. */
function listKit(a,e){
  var run=e?groupRun(a.entries,V.logIdx):[];
  return {rowPlan:rowPlan,rowsFor:rowsFor,groupLabel:groupLabel,cue:condCue,mmss:mmss,clock:sessionClock(a),
    rpeAsk:vRpeAsk,logControl:vLogControl,tempo:exTempoAttr,kind:kindOfSet,
    spot:groupSpot,say:function(x){return a.past||isActivity(x.name)?"":todaySay(x,curRow(x));},
    ask:function(x){return isActivity(x.name)?esc(tm(muscleOfEntry(x)).trim()):askedLine(x);},
    notes:function(x){return focusNotes(a,x,isActivity(x.name)?null:curRow(x));},
    /* The bar with its plates, as the one-exercise view draws it. */
    plates:function(x,timed){
      if(timed||!isBarbell(x.name)||!(barKg()>0))return "";
      var ph=plateDraw(V.draft.w);
      return '<button class="fw-pl" id="scPl" data-draw="1" data-plates="1" aria-label="'+esc(plateWords(V.draft.w))+'"'+(ph?'':' hidden')+'>'+ph+'</button>';},
    figure:function(){return bodyView({},"f","top","","fw-fig");},
    actBody:function(){var on=e.sets.length<rowsFor(e);return (on?focusNums(e,{act:1})
      +'<button class="fw-s" data-k="fws" data-sheet="fwact" aria-label="'+esc(t("Intensity"))+'">'+actLine()+IC.down+'</button>':'')
      +(e.sets.length?focusSets(e,null,on?e.sets.length:-1,true):'')
      +(on?hb('<button class="log" data-logact="1"><span>'+t("Log")+'</span><span class="log-c" aria-hidden="true">'+IC.check+'</span></button>'):'');},
    rest:function(){return restOn()?vRestBand():'';}};}
/* A carry is timed but loaded: it keeps the weight and counts seconds. */
function kindOfSet(e){var loaded=ex_isTimed(e)&&LOADED.test(e.name);return {loaded:loaded,timed:ex_isTimed(e)&&!loaded};}

function vLogger(){
  var a=S.active;
  if(V.logIdx>=a.entries.length)V.logIdx=a.entries.length-1;
  if(V.logIdx<0)V.logIdx=0;
  var e=a.entries[V.logIdx];
  if(!e){V.logIdx=0;e=a.entries[0];}
  var list=listOn(a);
  if(!e)return focusHead(a,sessionClock(a),false)+vList(a,listKit(a,null))+'</div>';
  var kd=kindOfSet(e),loaded=kd.loaded,timed=kd.timed,rows=rowsFor(e);
  var active=e.sets.length<rows?e.sets.length:-1;
  var run=groupRun(a.entries,V.logIdx);

  var doneAll=a.entries.reduce(function(n,x){return n+x.sets.length;},0);
  var clock=sessionClock(a);

  var warm=warmShown(a),h=focusHead(a,clock,warm);
  /* The warm-up routine comes first, in place of the first exercise, until it is done
     or skipped (js/ui/views/warmup.js). */
  if(warm)return h+vWarm(a)+'</div>';
  if(list)return h+vList(a,listKit(a,e))+'</div>';

  return h+vFocus(a,e,{act:isActivity(e.name),timed:timed,loaded:loaded,rows:rows,active:active,run:run,done:doneAll})+'</div>';}

/* ---- one exercise at a time ------------------------------------------------------------
   The owner's design of 25 Dec (Figma, "Workout · simpler"): one drawing, the name, what is
   asked, two large numbers, the bar drawn with its plates, the sets as circles, one button.
   Nothing else is on the page. What used to be there is one tap away: the drawing opens how
   to do it, with the reserve and the tempo; a circle opens that set, with last time's; the
   segments open today's list; everything about the workout is in ⋯. The page is one screen
   tall and nothing on it moves when a set is logged or a rest runs. */
/* The header: put away, one segment an exercise filling as its sets are done, more. */
function focusHead(a,clock,warm){
  var cap=a.past?'<span class="ss-past">'+esc(shortd(a.date))+'</span>'
    :'<span class="ss-paused" id="sessPaused"'+(clock.paused?'':' hidden')+'>'+t("Paused")+'</span>';
  return '<div class="sess fw"><div class="ss-top fw-top">'
   +'<button class="fw-ib ss-min" data-sessmin="1" aria-label="'+t("Minimise workout")+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 9.5 12 16l6.5-6.5"/></svg></button>'
   +'<button class="fw-segs" data-exlist="1" aria-haspopup="dialog" aria-label="'+esc(t("Today's exercises")+": "+planName(a.dayName)+". "+t("Exercise")+" "+(V.logIdx+1)+" "+t("of")+" "+a.entries.length)+'">'
   +a.entries.map(function(x,i){var rr=rowsFor(x),dd=Math.min(rr,x.sets.length);
     return '<i'+(i===V.logIdx&&!warm?' class="on"':'')+'><b style="width:'+(rr?Math.round(dd/rr*100):0)+'%"></b></i>';}).join("")+'</button>'
   +'<button class="fw-ib ss-more" data-sessmore="1" aria-label="'+t("More")+'"><svg viewBox="0 0 24 24" class="fw-dots" aria-hidden="true"><circle cx="3" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="21" cy="12" r="2"/></svg></button>'
   +cap+'</div>';}
/* The drawing: the exercise's own equipment where there is a picture of it, the pulse for
   cardio, else the figure with what it works lit. */
function focusArt(e,act,pair){
  /* The activity's own mark, not one line for them all (owner, 26 Dec: "an uncustomized page"). */
  if(act)return '<span class="fw-acti">'+actIcon(e.name,132)+'</span>';
  var key=pair?"":visualOf(e.name);
  if(key)return '<img class="fw-art day-object" src="img/visuals/'+key+(S.theme==="light"?"-light":"")+'.webp" alt="" width="206" height="206" decoding="async">';
  var m=muscleOfEntry(e),fr=MFRAME[m]||["f","upper"],lit={};
  (secondaryOf(e.name)||[]).forEach(function(x){lit[x]="s";});lit[m]="p";
  /* The rear shoulder is on the back. */
  if(m==="Shoulders"&&partOf(e.name,m)==="Shoulders.rear")fr=["b","upper"];
  return bodyView(lit,fr[0],fr[1]==="legs"?"low":"top","","fw-fig"+(fr[1]==="legs"?" low":""));}
/* The rest, where the drawing was: a stopwatch running down. A tap on it holds it; over, it
   counts what is past the rest, with half a minute more or away at its sides. */
function focusRest(){
  var over=V.restDone,paused=V.restPaused,tm=over?(overText()||"0:00"):mmss(restLeft());
  var face='<i class="fw-crown" aria-hidden="true"></i><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="t" cx="50" cy="50" r="47.5"/>'
   +'<circle class="v"'+(over?'':' id="restBar"')+' cx="50" cy="50" r="47.5" pathLength="100" stroke-dasharray="'+(over?100:restPct()).toFixed(1)+' 100" transform="rotate(-90 50 50)"/></svg>'
   +'<span class="fw-t num" id="'+(over?'restOver':'restDig')+'" data-n="'+tm.length+'" dir="ltr">'+tm+'</span>';
  return '<section class="fw-rest'+(over?' over':paused?' paused':'')+'" data-k="rest"'+(over?' role="alert"':' id="restBand"')+' aria-label="'+t(over?"Rest complete":"Rest")+'">'
   +(over?hb('<button class="fw-r" data-rest="skip" aria-label="'+t("Close")+'">'+IC.close+'</button>')
     :hb('<button class="fw-r num" data-rest="-30" aria-label="'+t("30 seconds less")+'">\u221230</button>'))
   +(over?'<div class="fw-ring">'+face+'</div>':hb('<button class="fw-ring" id="restMain" data-rest="'+(paused?"resume":"pause")+'" aria-label="'+t(paused?"Resume":"Pause")+'">'+face+'</button>'))
   +hb('<button class="fw-r num" data-rest="'+(over?"extend":"30")+'" dir="ltr" aria-label="'+t(over?"30 seconds more rest":"30 seconds more")+'">+30</button>')+'</section>';}
/* The bar with what goes on each side, heaviest inside, drawn in proportion. */
function plateDraw(w){
  if(!(num(w)>0)||!(barKg()>0))return "";
  var pp=platePlan(w,barKg());
  if(pp.under)return '<span class="fw-plx">'+esc(t("Lighter than the bar"))+'</span>';
  var list=[];pp.plates.forEach(function(x){for(var i=0;i<x.n;i++)list.push(x.w);});
  var big=inLb()?35:15,mid=inLb()?25:10,k=inLb()?10:5,n=list.length;
  var side=list.map(function(x){return '<i class="'+(x>=big?'a':x>=mid?'b':x>=k?'c':'d')+'"'+(n>4?' style="--pn:'+n+'"':'')+'>'+x+'</i>';}).join("");
  return '<span class="fw-bar" aria-hidden="true"><span class="l">'+side+'</span><span class="r">'+side+'</span></span>'
   +(pp.left>0?'<span class="fw-plx sm">'+esc(t("not exact"))+'</span>':'');}
function plateWords(w){return t("Plates")+": "+plateLine(w).replace(/<[^>]*>/g,"");}
/* One number with its unit under it and its two buttons. */
function bigNum(id,val,unit,lbl,step,o){
  var mode=id==="w"?"decimal":"numeric",attr=o.stp?'data-stp="'+id+'" data-d="':'data-sstep="'+id+'" data-d="',len=String(val).length;
  return '<div class="fw-num"><input class="val-n num'+(o.sg?' sg':'')+(len>4?' long xl':len>3?' long':'')+'" id="in_'+id+'" type="number" inputmode="'+mode+'" step="'+(id==="w"?'any':'1')+'" min="0" enterkeyhint="done" value="'+val+'" style="'+chW(val)+'" aria-label="'+esc(lbl+(o.sg?", "+t("suggested"):""))+'">'
   +'<label class="fw-u" for="in_'+id+'">'+unit+'</label><div class="fw-stp">'
   +hb('<button '+attr+(o.stp?-step:-1)+'"'+(o.dis?' disabled':'')+' aria-label="'+esc(t("Less")+' '+step+' '+o.say)+'">'+IC.minus+'</button>')
   +hb('<button '+attr+(o.stp?step:1)+'"'+(o.dis?' disabled':'')+' aria-label="'+esc(t("More")+' '+step+' '+o.say)+'">'+IC.plus+'</button>')+'</div></div>';}
/* What the weight box holds, for a screen reader and the set's own sheet. */
function weightLabel(e){
  var bwl=bwShare(e.name)>0,med=exMedia(e.name);
  return t(bwl?"Added weight":"Weight")
    +(med&&med.e==="Dumbbell"?' · '+t(dbTotal()&&!isUnilateral(e.name)?"both together":"per hand"):'')
    +(med&&med.e==="Barbell"?' · '+t("with bar"):'')+', '+wUnit();}
function focusNums(e,o){
  if(o.act)return '<div class="fw-nums one" data-k="scg">'+bigNum("min",num(V.draft.min)||30,esc(t("minutes")),t("Duration"),5,{stp:1,say:t("minutes")})+'</div>';
  var secs=o.timed||o.loaded,dis=!!(S.active.hold&&S.active.hold.x===V.logIdx),bwl=bwShare(e.name)>0,ws=stepOf(e);
  var pl=!o.timed&&isBarbell(e.name)&&barKg()>0,ph=pl?plateDraw(V.draft.w):"";
  return '<div class="fw-nums'+(o.timed?' one':pl?'':' np')+'" data-k="scg">'
   +(o.timed?'':bigNum("w",toDisp(V.draft.w),(bwl?'+ ':'')+esc(wUnit()),weightLabel(e),ws,{sg:V.draftSg,dis:dis,say:wUnit()}))
   +bigNum("r",num(V.draft.r),esc(secs?t("seconds"):t("reps")),secs?t("Duration"):t("Reps"),secs?5:1,{sg:V.draftSg,dis:dis,say:secs?t("seconds"):t("Reps")})+'</div>'
   +(pl?'<button class="fw-pl" id="scPl" data-draw="1" data-plates="1" aria-label="'+esc(plateWords(V.draft.w))+'"'+(ph?'':' hidden')+'>'+ph+'</button>':'');}
/* Every set done: what comes next, or what the workout came to. */
function focusNext(a,run){
  var nx=run.length>1?groupNext(a.entries,V.logIdx):null;
  if(nx===null||nx===V.logIdx)nx=V.logIdx<a.entries.length-1?V.logIdx+1:null;
  if(nx===null){
    var n=0;a.entries.forEach(function(x){x.sets.forEach(function(s){if(!s.wu)n++;});});
    return '<div class="fw-sum" data-k="fwsum"><p><b class="num">'+n+'</b><span>'+esc(t("sets"))+'</span></p>'
     +(a.past?'':'<p><b class="num">'+Math.max(1,Math.round(sessionClock(a).ms/60000))+'</b><span>'+esc(t("minutes"))+'</span></p>')+'</div>';}
  var ne=a.entries[nx];
  return '<button class="fw-nx" data-k="next" data-jump="'+nx+'"><small>'+t("Next")+'</small><span class="fw-nxa" aria-hidden="true">'+focusArt(ne,isActivity(ne.name),false)+'</span><b>'+esc(exName(ne.name))+'</b></button>';}
/* The sets as circles: done, the one being done, still to do, one more. */
function focusSets(e,plan,active,act){
  if(act){
    if(!e.sets.length)return '<div class="fw-sets" data-k="sl"></div>';
    plan=e.sets.map(function(x,i){return {i:i,done:true,wu:false,n:i+1};});}
  return '<div class="fw-sets" data-k="sl"><div role="list" aria-label="'+t("Sets")+'">'+plan.map(function(r){
      var on=r.i===active,nm=r.wu?t("Warm-up"):t("Set")+' '+r.n;
      return '<span role="listitem" data-k="set:'+r.i+'"><button class="fw-set'+(r.done?' did':on?' on':'')+(r.done&&V.fresh===r.i?' fresh':'')+'" data-fwset="'+r.i+'" aria-label="'+esc(nm+(r.done?', '+t("Done"):on?', '+t("now"):''))+'">'
       +(r.done?IC.check:r.wu?'W':'<span class="num">'+r.n+'</span>')+'</button></span>';}).join("")
   +'<button class="fw-add" data-k="addrow" data-addrow="1" aria-label="'+esc(t(act?"Add another bout":"Add a set"))+'">'+IC.plus+'</button></div></div>';}
/* What there is to say about this exercise or this day, only when there is something: a
   pain flag, a low day, the plan's note, its other choice, a first time. One small icon
   beside the drawing opens it all. */
function focusNotes(a,e,row){
  var act=isActivity(e.name),kd=kindOfSet(e),all=a.entries.reduce(function(n,x){return n+x.sets.length;},0);
  var pain=!e.sets.length&&painRecent(e.name);
  return {pain:pain,html:dayTop(a,all)+exFlags(e)+(act?'':exNotes(e,row,prevPerf(e.name),kd.timed||kd.loaded))};}
function curRow(e){var p=rowPlan(e);return e.sets.length<rowsFor(e)?p[e.sets.length]:null;}
/* That sheet (js/ui/sheets.js "fwnotes"). */
function notesSheet(){
  var a=S.active,e=a&&a.entries[V.logIdx];if(!e)return "";
  var row=isActivity(e.name)?null:curRow(e);
  return '<h2>'+esc(exName(e.name))+'</h2><div class="fw-notes">'+(focusNotes(a,e,row).html+(isActivity(e.name)?'':condCue(row))||'<p class="tiny">'+t("Nothing recorded yet.")+'</p>')+'</div>';}
/* One set's sheet ("fwset"): what it was last time, its numbers to correct once done, and
   the ways to take it back. */
function setSheet(i){
  var a=S.active,e=a&&a.entries[V.logIdx];if(!e)return "";
  if(isActivity(e.name)){var x=e.sets[i];if(!x)return "";
    return '<h2>'+esc(exName(e.name))+'</h2><p class="fw-was"><b><span class="num">'+num(x.min)+'</span> '+esc(t("minutes"))+(num(x.km)?' · <span class="num">'+x.km+'</span> km':'')+(actRate(e.name,num(x.min),num(x.km))?' · <bdi dir="ltr">'+actRate(e.name,num(x.min),num(x.km))+'</bdi>':'')+'</b><span>'+esc(t(intensityOf(x.rpe||6)[1]))
      +(x.iv?' · <bdi dir="ltr">'+ivText(x.iv)+'</bdi>':'')+(num(x.hr)?' · <span class="num">'+num(x.hr)+'</span> '+esc(t("bpm")):'')+(x.kcal?' · '+fmtN(x.kcal)+tu(" kcal"):'')+'</span></p>'+setTools(i,true,false);}
  var r=rowPlan(e)[i];if(!r)return "";
  var kd=kindOfSet(e),lbl=r.wu?t("Warm-up"):t("Set")+' '+r.n,p=prevPerf(e.name);
  var ps=!r.wu&&p&&p.sets?p.sets.filter(function(x){return !x.wu;})[r.n-1]:null;
  /* Its numbers, as large as the page's and changed the same way: what was done, or, for a set still to come, what it
     will start from. The set being done has its own on the page. */
  var secs=kd.timed||kd.loaded,cur=i===e.sets.length,pre=!r.done&&(e.pre||{})[r.n]||{},own=r.done||!cur&&!r.wu;
  var w=r.done?num(r.set.w):pre.w!=null?pre.w:num(V.draft.w),rp=r.done?num(r.set.r):pre.r!=null?pre.r:num(V.draft.r),bwl=bwShare(e.name)>0;
  var cell=function(k,v,unit,say,step){
    var st=function(d){return hb('<button data-setstp="'+i+'|'+k+'|'+(d*step)+'" aria-label="'+esc(t(d<0?"Less":"More")+' '+step+' '+say)+'">'+(d<0?IC.minus:IC.plus)+'</button>');};
    return '<div><input class="wcell num" id="se_'+k+'" type="number" inputmode="'+(k==="w"?'decimal':'numeric')+'" step="any" min="0" enterkeyhint="done" value="'+v+'" '
      +(r.done?'data-setidx="'+i+'" data-k="'+k+'"':'data-prei="'+r.n+'" data-pk="'+k+'"')+' aria-label="'+esc(lbl+', '+say)+'"><span>'+esc(unit)+'</span><div class="fw-es">'+st(-1)+st(1)+'</div></div>';};
  return '<div class="fw-sh"><h2>'+(r.wu?t("Warm-up"):t("Set")+' <span class="num">'+r.n+'</span>')+'</h2><p>'+esc(r.wu?t("Not counted in volume or records"):exName(e.name))+'</p></div>'
   +(own?'<div class="fw-edit'+(kd.timed?' one':'')+'">'+(kd.timed?'':cell("w",toDisp(w),(bwl?'+ ':'')+wUnit(),t(bwl?"Added weight":"Weight"),stepOf(e)))+cell("r",rp,t(secs?"seconds":"reps"),t(secs?"Duration":"Reps"),secs?5:1)+'</div>':'')
   +(ps?'<p class="fw-was"><span>'+t("Last time")+' · '+esc(shortd(p.date))+'</span><b>'+setText(e.name,ps,kd.timed)+'</b></p>':'')
   +setTools(i,r.done,r.wu);}
/* One way back, not two (owner, 29 Dec): a set logged by mistake is undone and is still to do; one still to do can be
   taken out. A warm-up or a bout goes for good, so it asks. */
function setTools(i,done,wu){
  if(V.askDel&&V.askDel.x===V.logIdx&&V.askDel.i===i)
    return '<div class="btnrow">'+hb('<button class="btn danger" data-delok="'+i+'">'+t("Delete")+'</button>')+'<button class="btn g" data-delno="1">'+t("Cancel")+'</button></div>';
  var act=isActivity(S.active.entries[V.logIdx].name);
  return '<div class="fw-tools">'+(done&&!act?'<button class="btn g" data-unlog="'+i+'">'+glyph("restore")+'<span>'+t("Undo set")+'</span></button>':'')
   +(done&&!act&&!wu?'':'<button class="btn g" data-delset="'+i+'">'+glyph("trash")+'<span>'+t(done?"Delete":"Remove this set")+'</span></button>')+'</div>';}
/* The rest of a cardio bout ("fwact"): how hard, how far, intervals, heart rate. */
function actSheet(){
  var a=S.active,e=a&&a.entries[V.logIdx];if(!e||!isActivity(e.name))return "";
  return '<h2>'+esc(exName(e.name))+'</h2><div class="fw-act">'+actFields(e,num(V.draft.min)||30,a.view!=="list"&&e.sets.length<rowsFor(e))+'</div><button class="btn" data-close="1">'+t("Done")+'</button>';}
/* What says most about a bout after its minutes, on the page itself: how far, where that
   means anything, and how hard. The rest is one tap away. */
function actMain(e){
  var cur=intensityOf(V.draft.rpe||6)[0];
  return '<div class="fw-actx" data-k="actx">'+(actInfo(e.name).dist?'<label class="act-km"><input id="in_km" type="number" inputmode="decimal" step="0.1" min="0" value="'
      +(num(V.draft.km)?V.draft.km:"")+'" placeholder="'+esc(t("Distance"))+'" aria-label="'+esc(t("Distance"))+' '+esc(t("km"))+'"><span>'+esc(t("km"))+'</span></label>':'')
   +'<div class="act-int" role="group" aria-label="'+esc(t("Intensity"))+'">'+INTENSITY.map(function(x){
      return hb('<button class="'+(cur===x[0]?'on':'')+'" data-actint="'+x[0]+'" aria-pressed="'+(cur===x[0])+'">'+esc(t(x[1]))+'</button>');}).join("")+'</div></div>';}
/* What is asked of an exercise today, in one line. */
function askedLine(e,row){
  var p=e.planned||{},kd=kindOfSet(e),s=[row&&row.wu?esc(t("Warm-up")):p.amrap?esc(t("As many as you can"))
    :p.lo||p.hi?'<bdi class="num" dir="ltr">'+p.lo+(p.hi&&p.hi!==p.lo?"–"+p.hi:"")+'</bdi> '+esc(kd.timed||kd.loaded?t("s"):t("reps")):""];
  if(p.side||isUnilateral(e.name))s.push(esc(t("Each side")));
  if(inDeload())s.push(esc(t("Lighter week")));
  return s.filter(Boolean).join(" · ");}
/* And of a cardio bout, as it will be logged. */
function actLine(onPage){
  if(onPage&&!num(V.draft.hr)&&!num(V.draft.ivn))return esc(t("Intervals, heart rate"));
  return esc(t(intensityOf(V.draft.rpe||6)[1]))+(num(V.draft.km)?' · <span class="num">'+V.draft.km+'</span> '+esc(t("km")):'')+(num(V.draft.hr)?' · <span class="num">'+num(V.draft.hr)+'</span> '+esc(t("bpm")):'');}
/* Kit that someone else can be on (data/gearart.js), at a gym, with sets of it still to do. */
function canBusy(e,act,resting){var tv=travelGear();return !act&&!resting&&!!e&&!isActivity(e.name)&&e.sets.length<rowsFor(e)&&atGym(tv||S.gear,tv?null:S.kit)&&isShared(e.name,exRec(e.name));}
function vFocus(a,e,o){
  var act=o.act,plan=act?null:rowPlan(e),row=!act&&o.active>=0?plan[o.active]:null;
  var pair=o.run.length>1,name=exName(e.name),p=e.planned||{},resting=!act&&restOn(),todo=act?o.active>=0:!!row;
  /* What is asked, in one quiet line, with only what changes it today. */
  var s;
  s=act?actLine(todo):askedLine(e,row);
  var n=focusNotes(a,e,row),two=name.length>21;
  var CR=!row||row.wu?null:rulesFor(S.profile),cue=CR&&(CR.steady||CR.slowStand)?t(CR.steady?"Breathe out on the effort":"Stand up slowly"):"";
  /* The figure, and the name with the line under it (.fw-nb::after covers it), open how to do it
     (owner, 26 Dec). */
  var opens=act?'data-sheet="fwact"':'data-exdetail="'+esc(e.name)+'"'+exTempoAttr(e);
  var rpe=act?"":vRpeAsk(e,plan?workCount(plan):0);
  return '<div class="ex-pane wb fw-pane" data-exswipe="1">'
   +'<div class="fw-hero'+(two?' two':'')+(pair?' pair':'')+'" data-k="hero">'
   /* The exercises done together, as their pictures with a plus between them, and the word under them. */
   +(pair?'<div class="fw-pair'+(o.run.length>2?' many':'')+'" role="group" aria-label="'+esc(t("Superset"))+'"><div>'+o.run.map(function(i,k){var on=i===V.logIdx,nm=a.entries[i].name,im=exThumb(nm);
      return (k?'<i aria-hidden="true">+</i>':'')+'<button'+(on?' class="on" aria-current="true"':'')+' data-jump="'+i+'" aria-label="'+esc(exName(nm)+", "+(k+1)+"/"+o.run.length)+'">'+(im?'<img src="'+im+'" alt="" decoding="sync">':'<b>'+esc(exName(nm).charAt(0))+'</b>')+'</button>';}).join("")+'</div><button class="fw-ss" data-explain="superset">'+esc(t("Superset"))+'</button></div>':'')
   +(resting?focusRest():'<button class="fw-pic" data-k="pic" '+opens+' aria-label="'+esc(t(act?"More":"How to do it")+": "+name)+'">'+focusArt(e,act,pair)+'</button>')
   +(canBusy(e,act,resting)?'<button class="fw-busy" data-k="busy" data-busy="1" aria-label="'+esc(t("The machine is busy: have another exercise instead"))+'">'+glyph("swap")+'<span>'+esc(t("Busy?"))+'</span></button>':'')
   +(n.html?'<button class="fw-note'+(n.pain?' pain':'')+'" data-k="fwnote" data-sheet="fwnotes" aria-label="'+esc(t("Notes"))+'">'+glyph(n.pain?"plaster":"info")+'</button>':'')+'</div>'
   +'<h1 class="ex-name fw-n'+(name.length>46?' two xl':two?' two':'')+'"><button class="fw-nb" '+opens+'>'+esc(name)+'</button></h1>'
   +(act?'<button class="fw-s" data-k="fws" data-sheet="fwact" aria-label="'+esc(t("Intensity"))+'">'+s+IC.down+'</button>':'<p class="fw-s" data-k="fws">'+(s||'&nbsp;')+'</p>')
   +(cue?'<button class="fw-cue" data-k="cond" data-sheet="fwnotes">'+esc(cue)+'</button>':'')
   +'<div class="fw-mid">'+(todo?focusNums(e,{act:act,timed:o.timed,loaded:o.loaded,row:row}):focusNext(a,o.run))+'</div>'+(act&&todo?actMain(e):'')
   +focusSets(e,plan,o.active,act)
   +'<div class="wkdock fw-dock" data-k="dock">'+(rpe||(act&&todo?hb('<button class="log" data-logact="1"><span>'+t("Log")+'</span><span class="log-c" aria-hidden="true">'+IC.check+'</span></button>')
     :vLogControl(e,row,o.timed||o.loaded,pair?groupLabel(a.entries,V.logIdx):"")))+'</div></div>';}

/* ---- cardio, sports, classes ----------------------------------------------------
   Logged as what they are: how long, how far where that means anything, how hard.
   Calories come from the activity's MET and the latest weigh-in. */
/* "8 × 30s / 90s" */
function ivText(iv){var u=t("s")==="s"?"s":" "+t("s");return iv&&iv.n?iv.n+' \u00d7 '+iv.on+u+(iv.off?' / '+iv.off+u:''):"";}
/* Everything about a bout but its minutes, in a sheet from either view (actSheet). onPage:
   the distance and the effort are on the page under it (actMain), so they are not asked twice. */
function actFields(e,mins,onPage){
  var info=actInfo(e.name),kg=lastWeight()||0,rpe=V.draft.rpe||6,cur=intensityOf(rpe)[0];
  return (info.dist&&!onPage?'<div class="act-lbl">'+t("Distance")+' <i>'+t("optional")+'</i></div>'
       +'<div class="act-km"><input id="in_km" type="number" inputmode="decimal" step="0.1" min="0" value="'
       +(num(V.draft.km)?V.draft.km:"")+'" placeholder="0.0" aria-label="'+t("Distance")+' km"><span>km</span></div>':'')
     /* Intervals are optional and folded away: rounds × work / rest, in seconds. */
     +(V.actIv||num(V.draft.ivn)
       ?'<div class="act-lbl">'+t("Intervals")+' <i>'+t("optional")+'</i></div>'
         +'<div class="act-iv"><input id="in_ivn" type="number" inputmode="numeric" min="1" max="99" value="'+(num(V.draft.ivn)||"")+'" placeholder="8" aria-label="'+t("Rounds")+'">'
         +'<span>\u00d7</span><input id="in_ivon" type="number" inputmode="numeric" min="1" max="3600" value="'+(num(V.draft.ivon)||"")+'" placeholder="30" aria-label="'+t("Work, seconds")+'">'
         +'<span>/</span><input id="in_ivoff" type="number" inputmode="numeric" min="0" max="3600" value="'+(num(V.draft.ivoff)||"")+'" placeholder="90" aria-label="'+t("Rest, seconds")+'"><i>'+t("sec")+'</i></div>'
       :'<button class="linkbtn act-ivon" data-activ="1">+ '+t("Intervals")+'</button>')
     +'<div class="act-lbl">'+t("Avg heart rate")+' <i>'+t("optional")+'</i></div>'
     +'<div class="act-km"><input id="in_hr" type="number" inputmode="numeric" min="30" max="240" value="'
     +(num(V.draft.hr)?V.draft.hr:"")+'" placeholder="—" aria-label="'+t("Avg heart rate")+'"><span>'+esc(t("bpm"))+'</span></div>'
     +(onPage?'':'<div class="act-lbl">'+t("Intensity")+'</div><div class="act-int" role="group" aria-label="'+t("Intensity")+'">'
     +INTENSITY.map(function(x){
        return hb('<button class="'+(cur===x[0]?'on':'')+'" data-actint="'+x[0]+'" aria-pressed="'+(cur===x[0])+'">'+t(x[1])+'</button>');}).join("")
     +'</div>')
     +(kg?'<div class="act-kcal"><span>'+t("Estimated burn")+'</span><b id="actKcal">'+fmtN(actKcal(e.name,mins,rpe,kg))+tu(" kcal")+'</b></div>'
        :'<p class="act-note">'+t("Log a weigh-in and Bunyan estimates the calories burned.")+'</p>');}
/* What to hang on each side of the bar. Greedy from the heaviest plate down, which is
   how anyone actually loads one. Returns null when the target cannot be made from the
   plates on hand, because a wrong answer here is worse than no answer. */
var PLATES_KG=[25,20,15,10,5,2.5,1.25],
    PLATES_LB=[45,35,25,10,5,2.5];
function platePlan(totalKg,barKg){
  var total=toDisp(totalKg),bar=toDisp(barKg);
  if(total<bar)return {under:true};
  var perSide=(total-bar)/2;
  var sizes=inLb()?PLATES_LB:PLATES_KG, out=[], left=perSide;
  sizes.forEach(function(s){
    var n=Math.floor((left+1e-9)/s);
    if(n>0){out.push({w:s,n:n});left=Math.round((left-n*s)*1000)/1000;}});
  return {perSide:perSide,plates:out,left:Math.round(left*100)/100,bar:bar};}

/* ---- the rest band, kept still ---------------------------------------------------
   A tick changes the digits, the bar and the pause control, and nothing else, so only
   those are touched; the band itself is part of the workout and is patched with it. */
/* The ring's time; its length sizes it (.fw-t[data-n]), so "+0:03" and "10:00" stay inside. */
function setTime(el,s){if(el.textContent===s)return;el.textContent=s;el.setAttribute("data-n",s.length);}
function paintRest(){
  var paused=V.restPaused;
  var d=document.getElementById("restDig");
  if(d){var s=mmss(restLeft());setTime(d,s);}
  var bar=document.getElementById("restBar");
  if(bar)bar.setAttribute("stroke-dasharray",restPct().toFixed(1)+" 100");
  var band=document.getElementById("restBand");
  if(band)band.classList.toggle("paused",!!paused);
  var main=document.getElementById("restMain");
  if(main){
    /* Its name is on the switch inside when it carries a tick (js/ui/haptic.js). */
    var nm=main.querySelector(".hapt-in")||main;
    nm.setAttribute("aria-label",paused?t("Resume"):t("Pause"));
    main.setAttribute("data-rest",paused?"resume":"pause");}
}
/* Time since the rest ran out, as "+m:ss". Empty when it is not known. */
function overText(){
  if(!V.restOver)return "";
  return "+"+mmss(Math.max(0,Math.floor((Date.now()-V.restOver)/1000)));}
/* The count-up on the time-up band, repainted each second by tickSession. */
function paintOver(){
  var el=document.getElementById("restOver");
  if(!el)return;
  var s=overText();
  setTime(el,s);}
/* The rest used to own a full-screen container outside #app. It is a band on the
   workout now (workout-spec.md, RestBand), so the container stays empty. */
function syncRest(){
  var host=document.getElementById("rest");
  if(host&&host.firstChild)host.textContent="";
  /* More circles than the row holds: the set being done is brought into it. */
  var on=document.querySelector("#app .fw-set.on"),row=on&&on.closest(".fw-sets");
  if(row&&row.scrollWidth>row.clientWidth+1){var a=on.getBoundingClientRect(),b=row.getBoundingClientRect();
    row.scrollLeft+=a.left+a.width/2-b.left-b.width/2;}}

export {canBusy, actSheet, notesSheet, plateDraw, plateWords, setSheet, ivText, groupLabel, groupNext, groupRun, IDLE_PAUSE, LOGGED_MS, mmss, noteSet, overText, paintOver, paintRest, plateLine, platePlan, rowPlan, rowsFor, sessionClock, sessionWall, syncRest, vLogger, weightStep};
