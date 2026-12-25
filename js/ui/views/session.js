/* Bunyan — session
   The live session surface and rest screen. Execution, not editing. */
import {rulesFor} from "../../engine/conditions.js";
import {featOn} from "../../engine/feat.js";
import {t, tm, tu} from "../../i18n/dict.js";
import {exMedia, isBarbell, isUnilateral, muscleOfEntry, secondaryOf} from "../../data/exercises.js";
import {bodyView} from "../../data/bodymap.js";
import {partOf} from "../../data/parts.js";
import {holdState} from "../hold.js";
import {exName, planName} from "../../i18n/exnames.js";
import {barKg, bwShare, dbTotal, incrementFor, inDeload, lastWeight, prevPerf, recommend} from "../../engine/formulas.js";
import {incrementOf} from "../../engine/lifts.js";
import {actInfo, actKcal, actRate, INTENSITY, intensityOf, isActivity} from "../../data/activities.js";
import {S} from "../../state.js";
import {fmtW, inLb, toDisp, wUnit} from "../../units.js";
import {esc, fmtN, num, shortd} from "../../util.js";
import {ex_isTimed, stepperInput, V} from "../view.js";
import {vWarm, warmShown} from "./warmup.js";
import {glyph} from "../glyphs.js";
import {restLabel, restOf} from "../lstats.js";
import {hapOn, hb} from "../haptic.js";
import {visualOf} from "../../data/gearart.js";
import {listOn, strip, vList} from "../worklist.js";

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
/* A1, A2, A3 … the label a lifter expects to see on the card. */
function groupLabel(list,i){
  var run=groupRun(list,i);
  if(run.length<2)return "";
  var letters="ABCDEFGH",n=0;
  for(var k=0;k<run[0];k++)
    if(groupRun(list,k)[0]===k&&groupRun(list,k).length>1)n++;
  return (letters[n]||"?")+(run.indexOf(i)+1);}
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
/* What is next: the next exercise, one tap to go there, under the set list where the eye
   goes after the last set (WP-3). Inside a superset it is the next one in the round. */
function nextLine(a,run){
  var nxI=run&&run.length>1?groupNext(a.entries,V.logIdx):null;
  if(nxI===null||nxI===V.logIdx)nxI=V.logIdx<a.entries.length-1?V.logIdx+1:null;
  if(nxI===null)return "";
  var nxE=a.entries[nxI],nxG=groupLabel(a.entries,nxI);
  return '<button class="wexl-nx" data-jump="'+nxI+'"><span class="wexl-nk">'+t("Next")+'</span>'
    +'<b>'+(nxG?esc(nxG)+' · ':'')+esc(exName(nxE.name))+'</b>'+IC.chev+'</button>';}
/* "6–10 reps", "40–60 s", "max": the reps half of the dose, for the set line. */
/* The prescribed tempo, carried to the exercise sheet so its figure performs it
   (js/ui/mannequin.js fig3dHtml tempo). */
function exTempoAttr(e){var m=e.planned&&e.planned.tempo&&String(e.planned.tempo).match(/[\dX]-[\dX]-[\dX]-[\dX]/);return m?' data-tempo="'+m[0]+'"':"";}
/* The dose as one line on the stage (WP-3; it was three chips, each with its own info
   icon): "12–20 reps · leave 3 · tempo 4-2-1-1". A tap on it opens what reserve and tempo
   mean (sheets.js explain, k "dose"). */
/* The dose as three figures, each with its word under it (owner, 22 Dec: the line with
   its drawn reserve and tempo "looks like too much"): the reps, how many to leave, the
   tempo. Quiet: no glyphs, no underlines; a tap on the row explains reserve and tempo.
   In the markup the word comes first where the phrase reads that way ("leave 3",
   "tempo 4-2-1-1"), so a screen reader says it as a phrase; CSS puts the figure on top. */
function doseLine(e,timed){
  var p=e.planned||{},c=[];
  if(p.amrap)c.push('<span class="dzv"><b>'+esc(t("As many as you can"))+'</b></span>');
  else if(p.lo||p.hi){var r=p.lo+(p.hi&&p.hi!==p.lo?"–"+p.hi:"");
    c.push('<span class="dzv"><b class="num">'+r+'</b> <span class="dzk">'+esc(timed?t("s"):t("reps"))+(p.side?" "+esc(t("/ side")):"")+'</span></span>');}
  var rir=p.rir!=null&&!timed;
  if(rir){var lv=esc(t("leave {n}")).split("{n}");
    c.push('<span class="dzv up"><span class="dzk">'+lv[0].trim()+'</span> <b class="num">'+num(p.rir)+'</b>'+(lv[1]&&lv[1].trim()?' <span class="dzk">'+lv[1].trim()+'</span>':'')+'</span>');}
  /* The tempo is read left to right in both languages (down, hold, up, hold): kept as
     one left-to-right run, or Arabic shows 4-2-1-1 as 1-1-2-4. */
  var tm=p.tempo&&!timed&&String(p.tempo).match(/[\dX]-[\dX]-[\dX]-[\dX]/);
  if(tm){var tw=esc(t("tempo {t}")).split("{t}");
    c.push('<span class="dzv up"><span class="dzk">'+tw[0].trim()+'</span> <b class="num" dir="ltr">'+tm[0]+'</b></span>');}
  if(!c.length)return "";
  var what=c.join("");
  return rir||tm?'<button class="stg-dose stg-dose2" data-explain="dose">'+what+'</button>':'<p class="stg-dose stg-dose2">'+what+'</p>';}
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
/* An exercise's rest and a barbell's plates: a tap each to change, in both views. */
function restChip(e){
  return !S.prefs.autorest||(S.active&&S.active.past)?'':'<button class="rchip" data-sheet="rest" aria-label="'+esc(t("Rest timer")+": "+restLabel(restOf(e)))+'">'+glyph("clock")+'<span class="num" dir="ltr">'+esc(restLabel(restOf(e)))+'</span></button>';}
function platesBtn(e,row,timed){
  if(timed||row.wu||!isBarbell(e.name)||!(barKg()>0))return "";
  var pl=plateLine(V.draft.w);
  return '<button class="sc-pl" id="scPl" data-plates="1" aria-label="'+esc(t("Plates"))+'"'+(pl?'':' hidden')+'>'+pl+'</button>';}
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
  if(!p&&!timed)
    out.push(num(e.planned.w0)
      ?esc(t("First time on this one. Your plan starts it at"))+' <b>'+fmtW(e.planned.w0)+'</b>.'
      :esc(t(S.profile&&S.profile.level==="new"
        ?"First time on this one. Pick a weight you could lift three or four more times than the reps asked, and learn the movement before adding load."
        :"First time on this one. Use the first set to find a working weight, then settle in.")));
  /* Back on a lift after six weeks or more (engine/lifts.js): today's weight is found,
     not taken from then; last time is in the rows, for reference. */
  else if(rec&&rec.gap)out.push(esc(t("Last time"))+' <b><span class="num">'+esc(rec.last)+'</span></b> · '+esc(shortd(rec.lastDate))+'. '+esc(t(rec.note)));
  else if(rec&&rec.amrap)out.push(esc(t("As many clean reps as you can. Beat last time.")));
  /* The coach's cue for it, from an imported plan or a note of your own. */
  if(e.planned.note)out.push('<span class="sc-cue">'+esc(e.planned.note)+'</span>');
  return out.length?'<p class="sl-note" data-k="slnote">'+out.join(" ")+'</p>':"";}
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
  var lbl=row.wu?t("Log warm-up"):t("Complete set")+' '+row.n,txt=row.wu?t("Log warm-up"):pair?esc(t("Log"))+" "+esc(pair):fill(t("Log set {n}"),row.n);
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
/* A logged set's numbers stay editable in place: fields.js saves a change through
   editLoggedSet, as before. */
function cellIn(i,k,v,label){
  return '<input class="wcell num" type="number" inputmode="'+(k==="w"?'decimal':'numeric')+'" step="any" min="0" enterkeyhint="done" '
   +'value="'+v+'" data-setidx="'+i+'" data-k="'+k+'" style="'+chW(v)+'" aria-label="'+esc(label)+'">';}
function doneVals(e,r,timed,lbl){
  var x=r.set,bwl=bwShare(e.name)>0;
  if(timed)return cellIn(r.i,"r",num(x.r),lbl+', '+t("Duration"))+' '+t("s");
  return (bwl?'+':'')+cellIn(r.i,"w",toDisp(x.w),lbl+', '+(bwl?t("Added weight"):t("Weight"))+' '+wUnit())+' '+wUnit()
    +' × '+cellIn(r.i,"r",num(x.r),lbl+', '+t("Reps"));}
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

function sessHead(a,clock,list){
  /* --- the header: the only glass on this screen. The bar says how much is done, so
     the count of sets logged and the hidden-rest bar are gone. --- */
  var h='<div class="sess"><div class="ss-top"><div class="ss-row">'
   /* Down, not close (owner, 19 Dec, with the other app's workout): the workout is put
      away, saved and still running, and the bar over the other tabs brings it back. Finish
      is its own button; Discard is in ⋯. The phone's back gesture still asks (navGuard). */
   +'<button class="ss-back ss-min" data-sessmin="1" aria-label="'+t("Minimise workout")+'">'+glyph("chev","ss-down")+'</button>'
   /* The title opens today's exercises as a list: the overview, and a way to go
      straight to any of them; the clock beside the day's name. */
   +'<button class="ss-title" data-exlist="1" aria-haspopup="dialog" aria-label="'+t("Today's exercises")+'">'
   +'<span class="ss-name">'+esc(planName(a.dayName))
   /* A stopped clock with nothing to explain it reads as a bug, so the paused state
      says so rather than just freezing. Logged afterwards: the day it is for. */
   +(a.past?' · <span class="ss-past">'+esc(shortd(a.date))+'</span>'
     :(list?'':' · <span class="num" id="sessClock" dir="ltr">'+mmss(clock.ms/1000)+'</span>')+'<span class="ss-paused" id="sessPaused"'+(clock.paused?'':' hidden')+'> '+t("Paused")+'</span>')+'</span>'
   +'<span class="ss-meta">'+(!a.entries.length?esc(t("No exercises yet")):'<span class="ss-mw">'+t("Exercise")+' </span><span class="num">'+(V.logIdx+1)+'</span> '+t("of")
   +' <span class="num">'+a.entries.length+'</span>')+IC.down+'</span></button>'
   +'<button class="ss-fin" data-sessfinish="1">'+t("Finish")+'</button>'
   +'<button class="ss-more" data-sessmore="1" aria-label="'+t("More")+'">'+IC.more+'</button>'
   /* One segment an exercise, filling as its sets are done, the one on show marked: where
      you are in the day at a glance (owner, 6 Nov). */
   +'</div><div class="ss-bar ss-segs" aria-hidden="true">'+a.entries.map(function(x,i){var rr=rowsFor(x),dd=Math.min(rr,x.sets.length);
     return '<i class="'+(i===V.logIdx?'on':dd>=rr&&rr?'done':'')+'"><b style="width:'+(rr?Math.round(dd/rr*100):0)+'%"></b></i>';}).join("")+'</div>'+(list?strip(a,{rowPlan:rowPlan,mmss:mmss,clock:clock}):'')+'</div>';
  return h;}
/* What the list view (js/ui/worklist.js) draws with, so both views say the same things. */
function listKit(a,e){
  var run=e?groupRun(a.entries,V.logIdx):[];
  return {rowPlan:rowPlan,rowsFor:rowsFor,groupLabel:groupLabel,doseLine:doseLine,restChip:restChip,plates:platesBtn,cue:condCue,
    rpeAsk:vRpeAsk,logControl:vLogControl,tempo:exTempoAttr,flags:exFlags,kind:kindOfSet,
    notes:function(x,row,o){return exNotes(x,row,prevPerf(x.name),o.timed||o.loaded);},
    next:function(){var n=nextLine(a,run);return n?'<div class="wexl-nxw" data-k="next">'+n+'</div>':'';},
    actBody:function(){var rows=rowsFor(e);return actBody(a,e,rows,e.sets.length<rows?e.sets.length:-1);},
    top:function(){return dayTop(a,a.entries.reduce(function(n,x){return n+x.sets.length;},0));},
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
  if(!e)return sessHead(a,sessionClock(a),true)+vList(a,listKit(a,null))+'</div>';
  var kd=kindOfSet(e),loaded=kd.loaded,timed=kd.timed,rows=rowsFor(e);
  var active=e.sets.length<rows?e.sets.length:-1;
  var run=groupRun(a.entries,V.logIdx);

  var doneAll=a.entries.reduce(function(n,x){return n+x.sets.length;},0);
  var clock=sessionClock(a);

  var warm=warmShown(a),h=list&&!warm?sessHead(a,clock,true):focusHead(a,clock,warm);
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
var HEART='<svg class="fw-ecg" viewBox="0 0 300 90" aria-hidden="true" focusable="false"><path d="M4 52h66l12-18 12 18h26l10 18 16-62 16 74 10-30h28l12-16 12 16h72"/></svg>';
/* The drawing: the exercise's own equipment where there is a picture of it, the pulse for
   cardio, else the figure with what it works lit. */
function focusArt(e,act,pair){
  if(act)return HEART;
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
      +(x.iv?' · <bdi dir="ltr">'+ivText(x.iv)+'</bdi>':'')+(num(x.hr)?' · <span class="num">'+num(x.hr)+'</span> bpm':'')+(x.kcal?' · '+fmtN(x.kcal)+tu(" kcal"):'')+'</span></p>'+setTools(i,true);}
  var r=rowPlan(e)[i];if(!r)return "";
  var kd=kindOfSet(e),lbl=r.wu?t("Warm-up"):t("Set")+' '+r.n,p=prevPerf(e.name);
  var ps=!r.wu&&p&&p.sets?p.sets.filter(function(x){return !x.wu;})[r.n-1]:null;
  return '<h2>'+(r.wu?t("Warm-up"):t("Set")+' <span class="num">'+r.n+'</span>')+'</h2><p class="tiny">'+esc(r.wu?t("Not counted in volume or records"):exName(e.name)+(kd.timed?'':' · '+weightLabel(e)))+'</p>'
   +(r.done?'<div class="fw-edit">'+doneVals(e,r,kd.timed,lbl)+'</div>':'')
   +(ps?'<p class="fw-was"><span>'+t("Last time")+' · '+esc(shortd(p.date))+'</span><b>'+setText(e.name,ps,kd.timed)+'</b></p>':'')
   +setTools(i,r.done);}
function setTools(i,done){
  if(V.askDel&&V.askDel.x===V.logIdx&&V.askDel.i===i)
    return '<div class="btnrow">'+hb('<button class="btn danger" data-delok="'+i+'">'+t("Delete")+'</button>')+'<button class="btn g" data-delno="1">'+t("Cancel")+'</button></div>';
  return '<div class="list icl">'+(done&&!isActivity(S.active.entries[V.logIdx].name)?'<button class="item" data-unlog="'+i+'">'+glyph("restore")+'<span>'+t("Undo set")+'</span></button>':'')
   +'<button class="item d" data-delset="'+i+'">'+glyph("trash")+'<span>'+t(done?"Delete":"Remove a set")+'</span></button></div>';}
/* The rest of a cardio bout ("fwact"): how hard, how far, intervals, heart rate. */
function actSheet(){
  var a=S.active,e=a&&a.entries[V.logIdx];if(!e||!isActivity(e.name))return "";
  return '<h2>'+esc(exName(e.name))+'</h2><div class="fw-act">'+actFields(e,num(V.draft.min)||30)+'</div><button class="btn" data-close="1">'+t("Done")+'</button>';}
function vFocus(a,e,o){
  var act=o.act,plan=act?null:rowPlan(e),row=!act&&o.active>=0?plan[o.active]:null;
  var pair=o.run.length>1,name=exName(e.name),p=e.planned||{},resting=!act&&restOn(),todo=act?o.active>=0:!!row;
  /* What is asked, in one quiet line, with only what changes it today. */
  var s;
  if(act){
    s=[esc(t(intensityOf(V.draft.rpe||6)[1]))];
    if(num(V.draft.km))s.push('<span class="num">'+V.draft.km+'</span> km');
    if(num(V.draft.hr))s.push('<span class="num">'+num(V.draft.hr)+'</span> bpm');}
  else{
    s=[row&&row.wu?esc(t("Warm-up")):p.amrap?esc(t("As many as you can"))
      :p.lo||p.hi?'<bdi class="num" dir="ltr">'+p.lo+(p.hi&&p.hi!==p.lo?"–"+p.hi:"")+'</bdi> '+esc(o.timed||o.loaded?t("s"):t("reps")):""];
    if(p.side||isUnilateral(e.name))s.push(esc(t("Each side")));
    if(inDeload())s.push(esc(t("Lighter week")));}
  s=s.filter(Boolean).join(" · ");
  var n=focusNotes(a,e,row),two=name.length>21;
  var CR=!row||row.wu?null:rulesFor(S.profile),cue=CR&&(CR.steady||CR.slowStand)?t(CR.steady?"Breathe out on the effort":"Stand up slowly"):"";
  var rpe=act?"":vRpeAsk(e,plan?workCount(plan):0);
  return '<div class="ex-pane wb fw-pane" data-exswipe="1">'
   +'<div class="fw-hero'+(two?' two':'')+(pair?' pair':'')+'" data-k="hero">'
   +(pair?'<div class="fw-pair" role="group" aria-label="'+t("Superset")+'">'+o.run.map(function(i){var on=i===V.logIdx;
      return '<button'+(on?' class="on" aria-current="true"':'')+' data-jump="'+i+'" aria-label="'+esc(groupLabel(a.entries,i)+": "+exName(a.entries[i].name))+'">'+esc(groupLabel(a.entries,i))+'</button>';}).join("")+'</div>':'')
   +(resting?focusRest():'<button class="fw-pic" data-k="pic" '+(act?'data-sheet="fwact"':'data-exdetail="'+esc(e.name)+'"'+exTempoAttr(e))+' aria-label="'+esc(t(act?"More":"How to do it")+": "+name)+'">'+focusArt(e,act,pair)+'</button>')
   +(n.html?'<button class="fw-note'+(n.pain?' pain':'')+'" data-k="fwnote" data-sheet="fwnotes" aria-label="'+esc(t("Notes"))+'">'+glyph(n.pain?"plaster":"info")+'</button>':'')+'</div>'
   +'<h1 class="ex-name fw-n'+(name.length>46?' two xl':two?' two':'')+'">'+esc(name)+'</h1>'
   +(act?'<button class="fw-s" data-k="fws" data-sheet="fwact" aria-label="'+esc(t("Intensity"))+'">'+s+IC.down+'</button>':'<p class="fw-s" data-k="fws">'+(s||'&nbsp;')+'</p>')
   +(cue?'<button class="fw-cue" data-k="cond" data-sheet="fwnotes">'+esc(cue)+'</button>':'')
   +'<div class="fw-mid">'+(todo?focusNums(e,{act:act,timed:o.timed,loaded:o.loaded,row:row}):focusNext(a,o.run))+'</div>'
   +focusSets(e,plan,o.active,act)
   +'<div class="wkdock fw-dock" data-k="dock">'+(rpe||(act&&todo?hb('<button class="log" data-logact="1"><span>'+t("Log")+'</span><span class="log-c" aria-hidden="true">'+IC.check+'</span></button>')
     :vLogControl(e,row,o.timed||o.loaded,pair?groupLabel(a.entries,V.logIdx):"")))+'</div></div>';}

/* ---- cardio, sports, classes ----------------------------------------------------
   Logged as what they are: how long, how far where that means anything, how hard.
   Calories come from the activity's MET and the latest weigh-in. */
var TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
/* "8 × 30s / 90s" */
function ivText(iv){return iv&&iv.n?iv.n+' \u00d7 '+iv.on+'s'+(iv.off?' / '+iv.off+'s':''):"";}
/* Everything about a bout but its minutes: the list shows it in place, the one-exercise view
   in a sheet (actSheet). */
function actFields(e,mins){
  var info=actInfo(e.name),kg=lastWeight()||0,rpe=V.draft.rpe||6,cur=intensityOf(rpe)[0];
  return (info.dist?'<div class="act-lbl">'+t("Distance")+' <i>'+t("optional")+'</i></div>'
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
     +(num(V.draft.hr)?V.draft.hr:"")+'" placeholder="—" aria-label="'+t("Avg heart rate")+'"><span>bpm</span></div>'
     +'<div class="act-lbl">'+t("Intensity")+'</div><div class="act-int" role="group" aria-label="'+t("Intensity")+'">'
     +INTENSITY.map(function(x){
        return hb('<button class="'+(cur===x[0]?'on':'')+'" data-actint="'+x[0]+'" aria-pressed="'+(cur===x[0])+'">'+t(x[1])+'</button>');}).join("")
     +'</div>'
     +(kg?'<div class="act-kcal"><span>'+t("Estimated burn")+'</span><b id="actKcal">'+fmtN(actKcal(e.name,mins,rpe,kg))+tu(" kcal")+'</b></div>'
        :'<p class="act-note">'+t("Log a weigh-in and Bunyan estimates the calories burned.")+'</p>');}
function actBody(a,e,rows,active){
  var info=actInfo(e.name),last=V.logIdx>=a.entries.length-1;
  var h='<div class="act-tags"><span class="etag">'+(info.dist?t("Time and distance"):t("Time and effort"))+'</span></div>';
  h+='<section class="setcard actcard">';
  if(active>=0){
    var mins=num(V.draft.min)||30;
    h+='<div class="setcard-h"><h2>'+t("Log activity")+'</h2>'
     +(e.sets.length?'<span class="setcard-c">'+t("Bout")+' '+(e.sets.length+1)+'</span>':'')+'</div>'
     +'<div class="act-lbl">'+t("Duration")+'</div>'
     +stepperInput("min",mins,5,t("min"))
     +actFields(e,mins)
     +'<button class="btn act-log" data-logact="1">'+TICK+t("Log activity")+'</button>';
  }
  if(e.sets.length){
    h+='<div class="act-done">';
    e.sets.forEach(function(st,i){
      h+='<div class="act-row'+(V.fresh===i?' fresh':'')+'" data-k="act:'+i+'"><span class="act-ok" aria-hidden="true">'+TICK+'</span>'
       +'<span class="act-t"><b>'+num(st.min)+' '+t("min")+(num(st.km)?' · '+st.km+' km':'')
         +(actRate(e.name,num(st.min),num(st.km))?' · '+actRate(e.name,num(st.min),num(st.km)):'')+'</b>'
       +'<span>'+t(intensityOf(st.rpe||6)[1])+(st.iv?' · '+ivText(st.iv):'')+(num(st.hr)?' · '+num(st.hr)+' bpm':'')+(st.kcal?' · '+fmtN(st.kcal)+tu(" kcal")+'':'')+'</span></span>'
       +'<button class="delset" data-delset="'+i+'" aria-label="'+t("Delete")+' '+(i+1)+'">✕</button></div>';});
    h+='</div>';
    if(active<0)h+='<div class="addrow"><button class="addset2" data-addrow="1"><span aria-hidden="true">+</span>'+t("Add another bout")+'</button></div>';
  }
  h+='</section>';
  if(active<0)h+=hb('<button class="btn ss-next" data-nextex="1">'+(last?t("Finish workout"):t("Next exercise"))+'</button>');
  return h;}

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

export {actSheet, notesSheet, plateDraw, plateWords, setSheet, ivText, groupLabel, groupNext, groupRun, IDLE_PAUSE, LOGGED_MS, mmss, noteSet, overText, paintOver, paintRest, plateLine, platePlan, rowPlan, rowsFor, sessionClock, sessionWall, syncRest, vLogger, weightStep};
