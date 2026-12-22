/* Bunyan — progress
   Progress tab: the Progress frames from the user's export (Overview, Strength,
   Body), with the segmented control from frame 2:484 as the way between them. The
   fourth frame, Nutrition Trends, is drawn here (vNutrition) but shown in Food →
   Targets, next to the targets it measures.

   The four frames each draw a back chevron, as pushed screens, and none shows how
   they are reached. 2:484 answers that: they are views of one tab, switched in
   place. So there is no chevron — a back arrow on a tab's own root would lead
   nowhere — and "See All" under the records is the one link into another view.

   Every figure is computed in js/engine/stats.js from what was logged. Where a
   frame's sample number has no source in the app, the tile or line is left out or
   says what is missing, rather than showing a plausible invention.

   Departures from the frames, each for a reason:
   - Overview's second row of stats was hidden under the chart in the frame; it is
     laid out here (average duration, streak). 2:484's "Discipline Timeline"
     heading overlapped its measurement cards the same way. Neither is reproduced.
   - The gear is gone: settings are the Profile tab.
   - The range chips drive every span on every view, not only Overview's, so no
     chart is scoped by a control that is off screen.
   - The date navigator and its "that day" card, which the app already had, open
     Overview, above the range, as Food has them; they scope only that card. */
import {habitsCommit} from "../cloudsheets.js";
import {t, tm, tl, tu} from "../../i18n/dict.js";
import {empty, thumb} from "../../data/exercises.js";
import {exName, planName} from "../../i18n/exnames.js";
import {rateOf, weightTrend, weeklyVolume, bodyFat, daysBetween, e1rmSeries, liftHalf, liftProgress, measurements, nutrition, overview, streaks, strengthIndex, TOL, topLifts, weighIns, weightChange,
        cardio, challenges, liftHistory, milestones, monthCal, monthRecap, weightChanges, repsOnly, repsSeries, smoothWeights, steps, weekRun, weeklySetsAvg} from "../../engine/stats.js";
import {standingNow} from "../../engine/coachinfo.js";
import {ensureSessionIds, S} from "../../state.js";
import {fmtW, inLb, toDisp, wUnit} from "../../units.js";
import {dfmt, esc, fmtN, num, pretty, r1, shortd, today} from "../../util.js";
import {inDays, seg, streak, V} from "../view.js";
import {art} from "../art.js";
import {glyph} from "../glyphs.js";
import {tabler} from "../../data/tabler.js";
import {bodySvg, bodyView} from "../../data/bodymap.js";
import {backArrow} from "../nav.js";
import {phead} from "../phead.js";
import {isoWeekday, wdName, weekDates, weekOrder, weekStart, weekStartOf, addDays} from "../../engine/schedule.js";
import {lastWork, muscleStatus, nextWorkout} from "../../engine/recovery.js";
import {split} from "../../state.js";
import {OPL_NAME, trendSays} from "../facts.js";
import {photoList} from "../photos.js";
import {render} from "../render.js";

/* ---- shared pieces ----------------------------------------------------------- */
var RANGES=[[7,"1W"],[30,"1M"],[90,"3M"],[180,"6M"],[365,"1Y"]];
var PAST={7:"Past 7 days",30:"Past 30 days",90:"Past 90 days",180:"Past 6 months",365:"Past year"};
var VS={7:"vs the week before",30:"vs the 30 days before",90:"vs the 90 days before",
        180:"vs the 6 months before",365:"vs the year before"};
function range(){var r=+V.range;return PAST[r]?r:30;}

function lbl(text,aside){
  return '<div class="pglbl"><h2>'+esc(text)+'</h2>'+(aside||'')+'</div>';}
/* 24 Oct, with the year only when it is not this one. */
function dateStr(iso){
  var d=new Date(iso+"T00:00:00"),o={day:"numeric",month:"short"};
  if(d.getFullYear()!==new Date().getFullYear())o.year="numeric";
  return dfmt(d,o);}
function ago(iso){
  var n=daysBetween(iso,today());
  if(n<=0)return t("Today");
  if(n===1)return t("Yesterday");
  if(n<7)return t("{n} days ago").replace("{n}",n);
  return dateStr(iso);}
/* ↑ +1 / ↓ −1, coloured only when it is progress. */
function delta(v,dp,good,unit,suffix){
  if(v==null)return "";
  var up=v>0,down=v<0,abs=Math.abs(v);
  var s=(up?"↑ +":down?"↓ −":"±")+(dp?r1(abs):Math.round(abs))+(unit||"");
  var cls=(good>0&&up)||(good<0&&down)?" ok":"";
  return '<span class="pgd'+cls+'">'+s+(suffix?' '+esc(suffix):'')+'</span>';}
/* Grouped, and past six figures shortened, so it fits a half-width tile. */
function bigW(kg){
  var v=toDisp(kg);
  return v>=100000?fmtN(v/1000)+"k":fmtN(v);}
/* A muscle group's name. "Back" is also the navigation word, and the dictionary
   keeps the muscle under "Back " for that reason. */
function gname(g){return tm(g);}

/* The frames' line chart. Drawn left to right in both languages — time runs that way
   on a chart whatever the script — with three dates under it. `ref` is a dashed
   level line: the target, or the average. o.raw: values beside each point drawn as
   faint dots (the weigh-ins under the weight's trend). o.key: the chart's identity, so
   a new range is a new line and draws itself on again rather than jumping. o.fmt: a
   value as words, for reading the chart with a finger (js/ui/scrub.js). */
function lineChart(pts,o){
  o=o||{};
  var W=320,H=120,PX=4,PY=10,vals=pts.map(function(p){return p.v;});
  var all=o.ref!=null?vals.concat([o.ref]):vals;
  if(o.raw)all=all.concat(o.raw.filter(function(v){return v!=null;}));
  /* o.band {from, lo, hi}: the goal's lane, from point from on, at lo to hi per week (in
     the chart's units), starting at that point's value. */
  var B=null;
  if(o.band&&pts[o.band.from]){var b0=pts[o.band.from],t0=Date.parse(b0.d);
    B=pts.slice(o.band.from).map(function(p){var w=(Date.parse(p.d)-t0)/(7*864e5);return [b0.v+o.band.lo*w,b0.v+o.band.hi*w];});
    B.forEach(function(x){all.push(x[0],x[1]);});}
  var mn=Math.min.apply(null,all),mx=Math.max.apply(null,all);
  if(mx===mn){mx+=1;mn-=1;}
  var pad=(mx-mn)*0.08;mn-=pad;mx+=pad;
  function X(i){return r1(PX+i*(W-2*PX)/(pts.length-1));}
  function Y(v){return r1(PY+(H-2*PY)*(1-(v-mn)/(mx-mn)));}
  var d=pts.map(function(p,i){return (i?"L":"M")+X(i)+" "+Y(p.v);}).join(" ");
  var last=pts.length-1,mid=Math.floor(last/2);
  /* Each point for the finger: across and down as shares of the box, its date, its value. */
  var fmt=o.fmt||function(v){return String(v);};
  var scrub=pts.map(function(p,i){
    return [r1(X(i)/W*100),r1(Y(p.v)/H*100),shortd(p.d),fmt(p.v)+(o.raw&&o.raw[i]!=null&&o.rawFmt?" · "+o.rawFmt(o.raw[i]):"")];});
  var h='<figure class="pgchart" dir="ltr" role="img" aria-label="'+esc(o.aria||"")+'"'+(o.key?' data-k="ch:'+esc(o.key)+'"':'')
   +' data-pts="'+esc(JSON.stringify(scrub))+'">'
   +'<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true">';
  if(o.grid)[1,2,3].forEach(function(k){
    var gx=r1(W*k/4);h+='<line x1="'+gx+'" y1="0" x2="'+gx+'" y2="'+H+'" class="pgchart-g"/>';});
  if(o.fill)h+='<path d="'+d+' L'+X(last)+' '+H+' L'+X(0)+' '+H+' Z" class="pgchart-a"/>';
  if(B){var up=B.map(function(x,j){return (j?"L":"M")+X(o.band.from+j)+" "+Y(x[1]);}).join(" "),
      dn=B.slice().reverse().map(function(x,j){return "L"+X(o.band.from+B.length-1-j)+" "+Y(x[0]);}).join(" ");
    h+='<path class="pgchart-band" d="'+up+" "+dn+' Z"/>';}
  if(o.ref!=null){var ry=Y(o.ref);
    h+='<line x1="0" y1="'+ry+'" x2="'+W+'" y2="'+ry+'" class="pgchart-r"/>';}
  /* Points are zero-length round-capped strokes, not circles: the box stretches to
     the card (preserveAspectRatio none), which would squash a circle into an ellipse,
     while a non-scaling stroke stays round at any size. o.dots marks every point; the
     last is always marked. */
  function dot(i){var m='M'+X(i)+' '+Y(pts[i].v)+'h0';
    return '<path class="pgchart-po" d="'+m+'"/><path class="pgchart-p" d="'+m+'"/>';}
  if(o.raw)h+=o.raw.map(function(v,i){return v==null?'':'<path class="pgchart-raw" d="M'+X(i)+' '+Y(v)+'h0"/>';}).join("");
  h+='<path class="line pgchart-l" d="'+d+'"/>'
   +(o.dots&&pts.length<=24?pts.map(function(p,i){return dot(i);}).join(""):dot(last))+'</svg>'
   +'<figcaption class="pgaxis"><span>'+esc(shortd(pts[0].d))+'</span>'
   +(last>1?'<span>'+esc(shortd(pts[mid].d))+'</span>':'')
   +'<span>'+esc(shortd(pts[last].d))+'</span></figcaption></figure>';
  return h;}
/* Measurements as a tailor draws them (owner, 21 Dec: the redesign): a figure with the
   tape round each place, its latest figure beside it and the change since the one
   before; an empty place shows a dash. The whole card opens the measuring sheet. */
/* Measurements as a tailor marks them (owner, 21 Dec): the app's own anatomical figure
   (js/data/bodymap.js, front), the tape round each place in its coordinates, the latest
   figure beside it with the change since the one before; a place not measured yet has a
   dashed tape and a dash. The whole card opens the measuring sheet.
   [tape's height, label's side, tape from x to x, label's height], figure units. */
var MEAS_AT={neck:[268,"e",332,394,250],chest:[382,"e",250,472,470],arms:[452,"s",180,234,420],waist:[600,"s",268,454,640],
  hips:[702,"e",240,484,700],thighs:[862,"s",240,346,870],calves:[1082,"s",250,314,1090]};
var MEAS_VB=[60,40,604,1380];
function measFig(ms){
  var by={};ms.forEach(function(m){by[m.k]=m;});
  var lines="",labs="";
  Object.keys(MEAS_AT).forEach(function(k){var a=MEAS_AT[k],m=by[k],y=a[0];
    lines+='<path class="'+(m?'on':'')+'" d="M'+a[2]+' '+y+'Q'+((a[2]+a[3])/2)+' '+(y+18)+' '+a[3]+' '+y+'"/>';
    var nm=({neck:"Neck",chest:"Chest",arms:"Arms",waist:"Waist",hips:"Hips",thighs:"Thighs",calves:"Calves"})[k];
    labs+='<span class="pgmf-l '+a[1]+(m?' on':'')+'" style="top:'+((a[4]-MEAS_VB[1])/MEAS_VB[3]*100).toFixed(1)+'%"><i>'+esc(t(nm))+'</i>'
     +'<b class="num">'+(m?r1(m.v).toFixed(1):'\u2014')+'</b>'
     +(m&&m.delta?'<small dir="ltr">'+delta(m.delta,true,m.good,"")+'</small>':'')+'</span>';});
  var fig=bodyView({},"f","","","pgmf-b").replace('viewBox="0 0 724 1448"','viewBox="'+MEAS_VB.join(" ")+'"')
    .replace(/<\/svg>$/,'<g class="pgmf-t">'+lines+'</g></svg>');
  return '<button class="pgcard pgmf" data-sheet="measure" aria-label="'+esc(t(ms.length?"Update":"Add")+" · "+t("Measurements"))+'">'
   +fig+labs+'<span class="pgmf-u">'+esc(t("cm"))+'</span></button>';}
function tooFew(text){return '<p class="pgnone">'+esc(text)+'</p>';}
/* The same, standing on its own: in a card, never as loose words over the picture
   (owner, 10 Nov: "text just flying in air with no structure"). */
function noneCard(text,btn){return '<div class="pgcard pgempty">'+tooFew(text)+(btn||'')+'</div>';}
/* Bars as capsules, the way the reference draws a week: each value a rounded column on
   a glass track, its date inside at the foot, and the newest filled in the accent with
   its figure above it. For a short series only (up to 16), where each bar is wide
   enough to carry its date; a longer one is a line. fmt turns a value into its label. */
function capsChart(pts,o){
  var mx=Math.max.apply(null,pts.map(function(p){return p.v;}))||1,last=pts.length-1;
  return '<figure class="caps" role="img" aria-label="'+esc(o.aria||"")+'"><div class="caps-r" dir="ltr" aria-hidden="true">'
   +pts.map(function(p,i){
     var h=Math.max(16,Math.round(p.v/mx*100)),dd=String(+String(p.d).slice(8,10));
     return '<div class="caps-c'+(i===last?' on':'')+'">'
      +(i===last?'<span class="caps-v">'+esc(o.fmt(p.v))+'</span>':'')
      +'<span class="caps-b" style="height:'+h+'%"><span class="caps-l">'+esc(dd)+'</span></span></div>';}).join("")
   +'</div><figcaption class="pgaxis"><span>'+esc(shortd(pts[0].d))+'</span><span>'+esc(shortd(pts[last].d))+'</span></figcaption></figure>';}

/* ---- the tab ------------------------------------------------------------------- */
/* Four views (owner, 5 Nov): what the goal is doing, the lifts, the body, and the
   habits that feed them (eating, steps, cardio), which had no place of their own. */
var TABS=[["overview","Overview"],["strength","Strength"],["body","Body"],["habits","Habits"]];
/* The controls' icons (owner's mock, 27 Oct), on the 24 grid in the metric badges'
   stroke: a chart for Overview, the dumbbell for Strength, a person for Body, a pulse
   for Habits. The halves are one athlete's figure, drawn solid (owner, 27 Oct: the line
   figure looked childish): broad shoulders tapering to the waist, the half not chosen
   faint, so All, Upper and Lower read as the body they filter by. */
var FIG_UP='<circle cx="12" cy="2.9" r="2"/><path d="M8.1 5.8C9.3 5.4 10.6 5.3 12 5.3C13.4 5.3 14.7 5.4 15.9 5.8C17 6.1 17.7 6.9 17.9 8L18.9 12.8C19 13.4 18.6 13.9 18 13.9C17.5 13.9 17.2 13.6 17.1 13.2L16 9.2L14.6 13.3C14.5 13.6 14.4 13.8 14.2 13.9H9.8C9.6 13.8 9.5 13.6 9.4 13.3L8 9.2L6.9 13.2C6.8 13.6 6.5 13.9 6 13.9C5.4 13.9 5 13.4 5.1 12.8L6.1 8C6.3 6.9 7 6.1 8.1 5.8Z"/>',
  FIG_LO='<path d="M9.7 14.4H14.3L14.8 16.2L14.2 22.4C14.1 23 13.7 23.4 13.1 23.4C12.6 23.4 12.3 23 12.3 22.5L12.1 17.4H11.9L11.7 22.5C11.7 23 11.4 23.4 10.9 23.4C10.3 23.4 9.9 23 9.8 22.4L9.2 16.2Z"/>';
var SEGI={
  overview:'<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><path d="M7 15l3.5-3.5 2.5 2.5 4-4"/>',
  strength:'<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  body:'<circle cx="12" cy="4.5" r="2"/><path d="M9 21.5v-8H7.5V10A2.5 2.5 0 0 1 10 7.5h4a2.5 2.5 0 0 1 2.5 2.5v3.5H15v8M12 14v7.5"/>',
  habits:'<path d="M3 12.5h3.5l2.2-5 4.3 10 2.2-5H21"/>',
  all:'<g class="fig">'+FIG_UP+FIG_LO+'</g>',
  upper:'<g class="fig">'+FIG_UP+'<g class="seg-dim">'+FIG_LO+'</g></g>',
  lower:'<g class="fig"><g class="seg-dim">'+FIG_UP+'</g>'+FIG_LO+'</g>'};
function anything(){
  if(S.sessions.length||weighIns().length||measurements().length)return true;
  for(var d in S.days)if(S.days[d]&&S.days[d].meals)
    for(var m in S.days[d].meals)if((S.days[d].meals[m].items||[]).length)return true;
  return false;}

/* An empty state with its drawing, in place of the small icon. */
function artEmpty(name,title,line,cta){
  return '<div class="empty artempty">'+art(name,{cls:"empty-art"})+'<h3>'+esc(title)+'</h3>'
   +(line?'<p class="tiny">'+esc(line)+'</p>':'')+(cta?'<div class="empty-a">'+cta+'</div>':'')+'</div>';}

/* ---- History: every workout, a month at a time --------------------------------
   Reached from Recent workouts → See all. The month is a calendar with a dot on each
   day something was trained; a day opens its details, a workout opens to be edited. */
function vHistory(){
  ensureSessionIds();
  var base=new Date();base.setDate(1);base.setMonth(base.getMonth()+(+V.hmonth||0));
  var y=base.getFullYear(),m=base.getMonth(),mo=y+"-"+String(m+1).padStart(2,"0");
  var list=S.sessions.filter(function(s){return s.date.slice(0,7)===mo;});
  var on={};list.forEach(function(s){on[s.date]=1;});
  var first=((new Date(y,m,1).getDay()||7)-weekStart()+7)%7,days=new Date(y,m+1,0).getDate(),now=today();
  var h='<div class="dhead">'+backArrow()+'<h1 class="dhead-t">'+esc(t("History"))+'</h1></div>'
   +'<p class="dsub">'+esc(S.sessions.length+" "+t(S.sessions.length===1?"workout":"workouts"))+'</p>';
  h+='<div class="dbcal phcal"><div class="dbcal-h">'
   +'<button class="dnav-arrow sm" data-hmonth="-1" aria-label="'+esc(t("Previous month"))+'">‹</button>'
   +'<strong aria-live="polite">'+esc(dfmt(base,{month:"long",year:"numeric"}))+'</strong>'
   +'<button class="dnav-arrow sm" data-hmonth="1" aria-label="'+esc(t("Next month"))+'"'+((+V.hmonth||0)>=0?' disabled':'')+'>›</button></div>'
   +'<div class="dbgrid">'+weekOrder().map(function(n){return '<div class="dbwk" aria-hidden="true">'
      +esc(dfmt(new Date(2024,0,n),{weekday:"narrow"}))+'</div>';}).join("");
  for(var i=0;i<first;i++)h+='<div></div>';
  for(var d=1;d<=days;d++){
    var iso=mo+"-"+String(d).padStart(2,"0");
    h+='<button class="dbday'+(on[iso]?' trained':'')+(iso===now?' today':'')+'" data-openday="'+iso+'"'+(iso>now?' disabled':'')
     +' aria-label="'+esc(pretty(iso)+(on[iso]?", "+t("trained"):""))+'">'+d
     +(on[iso]?'<span class="dbdot t" aria-hidden="true"></span>':'')+'</button>';}
  h+='</div></div>';
  if(!list.length)return h+artEmpty("calendar",t("No workouts this month"),t("Train and each session lands on its day here."),"");
  h+=lbl(t("Workouts"),'<span class="pgaside">'+list.length+'</span>');
  list.forEach(function(s){
    var n=s.entries.filter(function(e){return (e.sets||[]).length;}).length;
    var mins=s.activeMs>0?Math.round(s.activeMs/60000):null;
    h+='<button class="pgrow" data-sessview="'+esc(s.id)+'" aria-label="'+esc(t("View workout")+": "+(planName(s.dayName)||t("Workout")))+'"><span class="pgrow-t">'
     +'<span class="pgrow-n"><span>'+esc(planName(s.dayName)||t("Workout"))+'</span></span>'
     +'<span class="pgrow-s">'+(mins!=null?mins+' '+esc(t("min"))+' · ':'')+n+' '+esc(t(n===1?"exercise":"exercises"))+'</span></span>'
     +'<span class="pgrow-e">'+esc(shortd(s.date))+'</span>'
     +'<span class="ico ico-chev" aria-hidden="true"></span></button>';});
  return h;}

function vProgress(){
  if(V.phist)return vHistory();
  /* The page's header (js/ui/phead.js): the month in review a tap away, and the profile. */
  var h=phead(t("Progress"),[['data-recap="'+recapMonth()+'"',t("Month in review"),"calendar"]],{k:"phead-progress"});
  /* A wall of zeroes tells a new user nothing. Show the two things that start
     filling this screen instead. */
  if(!anything())
    return h+artEmpty("mane",t("Nothing to chart yet"),
      t("Finish one workout or log your weight, and volume, records, streaks and trends all start here."),
      '<button class="btn" data-go="train">'+t("Start a workout")+'</button>'
      +'<button class="btn g" data-sheet="weigh">'+t("Log weight")+'</button>');
  var tab=ptabNow();
  /* psecs: the tabs a swipe moves between (js/ui/exswipe.js), as on the plan pages. */
  /* Words alone: four with their icons did not fit a phone's width (each was cut short). */
  /* The views and the range held at the top of the screen as the page scrolls (owner, 19
     Dec: "the upper part of the page keeps going up or down when I swipe between the four
     tabs"): the views change under them, and they never move (view.js settleTabs). */
  h+='<i class="pgstick" aria-hidden="true"></i><div class="pghead" data-k="pghead">';
  h+=seg({items:TABS.map(function(x){return [x[0],t(x[1])];}),value:tab,attr:"ptab",row:true,
    tabs:true,cls:"pgtabs2 psecs uline",label:t("Progress views"),key:"pgtabs"});
  var r=range();
  /* The range drives every chart and every figure that says "past …" on every view;
     a card about this week or all time says so in its own heading. */
  var rg=seg({items:RANGES.map(function(x){return [x[0],t(x[1]),t(PAST[x[0]])];}),value:r,attr:"range",
    cls:"pgrange",label:t("Time range"),key:"pgrange"});
  /* The same row under the views on every tab (owner, 19 Dec: the bar "jumps up and down
     between the swipe of these four buttons and their sub buttons"): the range alone;
     Strength's halves are its own first row, inside the view. */
  h+=rg+'</div>';
  h+='<div class="psec" data-pswipe="ptab" data-k="psec-'+tab+'">'+ptabBody(tab,r)+'</div>';
  return h;}
function ptabNow(){return ["strength","body","habits"].indexOf(V.ptab)>=0?V.ptab:"overview";}
function ptabBody(tab,r){
  return tab==="strength"?vStrength(r):tab==="body"?vBody(r):tab==="habits"?vHabits(r):vOverview(r);}

/* ---- shared drawing --------------------------------------------------------------- */
/* Small inline icons, on the dock's 24 grid and stroke. */
var KI={
  weight:'<path d="M5 20h14a1 1 0 0 0 1-1.1l-1.4-10A2 2 0 0 0 16.6 7H7.4a2 2 0 0 0-2 1.9L4 18.9A1 1 0 0 0 5 20z"/><path d="M12 7V4.5M9.5 12.5 12 10"/>',
  strength:'<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  cons:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/>',
  ruler:'<path d="M3.5 16.5 16.5 3.5l4 4-13 13z"/><path d="M7 13l1.5 1.5M9.5 10.5l2 2M12 8l1.5 1.5M14.5 5.5l2 2"/>',
  medal:'<path d="M8 3h8l-2 6h-4z"/><circle cx="12" cy="15" r="5.5"/><path d="M12 12.5l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"/>',
  sets:'<path d="M4 6h16M4 12h16M4 18h10"/>',
  flame:'<path d="M12 21a6 6 0 0 0 6-6c0-3.8-2.6-5.6-4-9.5-1.9 1.6-2.4 3.5-2.2 5.3C10.6 9.8 9.6 8.6 9.3 7 7.3 8.8 6 11.4 6 15a6 6 0 0 0 6 6z"/>'};
function kicon(k){return '<span class="pgki" aria-hidden="true"><svg viewBox="0 0 24 24">'+KI[k]+'</svg></span>';}
/* A sparkline for a row: no axes, no dots, just the shape. Coloured when the shape is
   progress, plain when it is not, as the deltas are. */
function spark(vals,good){
  if(vals.length<2)return '';
  var W=100,H=28,mn=Math.min.apply(null,vals),mx=Math.max.apply(null,vals);
  if(mx===mn){mx+=1;mn-=1;}
  var d=vals.map(function(v,i){return (i?"L":"M")+r1(i*W/(vals.length-1))+" "+r1(3+(H-6)*(1-(v-mn)/(mx-mn)));}).join(" ");
  return '<svg class="pgspark'+(good?' ok':'')+'" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true">'
   +'<path d="'+d+'"/></svg>';}
/* A figure that counts to its value as it appears or changes (render.js, data-count-to);
   dp: its decimals. */
function cnt(v,dp){return '<b class="num pgcnt" data-count-to="'+v+'"'+(dp?' data-count-dp="'+dp+'"':'')+'>'+(dp?Number(v).toFixed(dp):fmtN(v))+'</b>';}
/* An estimated max as the method can stand behind it: to the half kilo (or pound), and
   called an estimate. Epley's spread at 5–12 reps is several per cent. */
function est(kg){return Math.round(toDisp(kg)*2)/2;}
/* The scale's weekly rate, signed. */
function sgn(kg){return (kg>0.004?"+":kg<-0.004?"−":"±")+toDisp(Math.abs(kg));}
function perWk(){return wUnit()+" / "+t("week");}


/* ---- 3.64 Overview (owner, 22 Dec: the reference app's "You", in Bunyan's own way) ---- */
/* Activity by week, over the range: minutes trained, volume (Σ weight × reps of each
   working set, CLAUDE.md) or workouts, one bar a week, this week's figure on top. */
var PMET=[["dur","Duration","clock"],["vol","Volume","bars"],["n","Workouts","dumbbell"]];
function weekVal(ss,m){
  if(m==="n")return ss.length;
  if(m==="dur")return ss.reduce(function(a,s){return a+(num(s.activeMs)>0?num(s.activeMs)/60000:0);},0);
  return ss.reduce(function(a,s){return a+s.entries.reduce(function(b,e){return b+(e.sets||[]).reduce(function(c,x){return c+(x.wu?0:num(x.w)*num(x.r));},0);},0);},0);}
function metFmt(v,m){
  if(m==="n")return {v:fmtN(Math.round(v)),u:t(Math.round(v)===1?"workout":"workouts")};
  if(m==="dur"){var mn=Math.round(v);return mn>=60?{v:Math.floor(mn/60)+":"+String(mn%60).padStart(2,"0"),u:t("h")}:{v:String(mn),u:t("min")};}
  return {v:fmtN(Math.round(toDisp(v))),u:wUnit()};}
function activityCard(r){
  var m=V.pmet||"dur",n=Math.max(4,Math.min(52,Math.round(r/7))),ws=weekStartOf(today()),weeks=[];
  for(var i=n-1;i>=0;i--)weeks.push(addDays(ws,-7*i));
  var vals=weeks.map(function(w0){var w1=addDays(w0,7);return weekVal(S.sessions.filter(function(s){return s.date>=w0&&s.date<w1;}),m);});
  var mx=Math.max.apply(null,vals.concat([m==="n"?3:1])),W=320,H=110,bw=W/n,cur=metFmt(vals[n-1],m);
  var bars=vals.map(function(v,i){var hh=v>0?Math.max(3,Math.round(v/mx*(H-8))):2;
    return '<rect x="'+r1(i*bw+bw*.18)+'" y="'+(H-hh)+'" width="'+r1(bw*.64)+'" height="'+hh+'" rx="'+Math.min(4,r1(bw*.3))+'"'+(i===n-1?' class="now"':v>0?'':' class="z"')+'/>';}).join("");
  var top=metFmt(mx,m);
  return lbl(t("Activity"),'<span class="pgaside">'+esc(t(PAST[r]))+'</span>')
   +'<div class="pgcard pgact" data-k="act:'+m+r+'"><div class="pgact-h"><span class="pgstat-k">'+esc(t("This week"))+'</span>'
   +'<div class="pgbig"><b class="num">'+esc(cur.v)+'</b><span>'+esc(cur.u)+'</span></div></div>'
   +'<figure class="pgact-c" dir="ltr" role="img" aria-label="'+esc(t("Activity")+": "+t(PMET.filter(function(x){return x[0]===m;})[0][1]))+'">'
   +'<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true">'+bars+'</svg>'
   +'<span class="pgact-y num">'+esc(top.v+" "+top.u)+'</span>'
   +'<figcaption class="pgaxis"><span>'+esc(shortd(weeks[0]))+'</span><span>'+esc(t("This week"))+'</span></figcaption></figure>'
   +'<div class="pgact-m" role="group" aria-label="'+esc(t("Show"))+'">'+PMET.map(function(x){var on=x[0]===m;
      return '<button class="pgact-b'+(on?' on':'')+'" data-pmet="'+x[0]+'" aria-pressed="'+on+'">'+glyph(x[2])+'<span>'+esc(t(x[1]))+'</span></button>';}).join("")+'</div></div>';}

/* Muscle recovery, from the coach's own model (engine/recovery.js, coach/recovery.js):
   the sets logged and a day of rest between sessions on the same muscles, in steps of
   25%; the same numbers Training's "too soon" and the coach's day swaps use. */
var RGROUP=[["Push",["Chest","Shoulders","Triceps"]],["Pull",["Back","Biceps","Forearms"]],["Legs",["Quads","Hamstrings","Glutes","Calves"]],["Core",["Core"]]];
var RFRAME={Chest:["f","upper"],Back:["b","upper"],Shoulders:["f","upper"],Biceps:["f","upper"],Triceps:["b","upper"],Forearms:["f","upper"],
  Core:["f","upper"],Quads:["f","legs"],Hamstrings:["b","legs"],Glutes:["b","legs"],Calves:["b","legs"],Adductors:["f","legs"]};
function mfig(m,cls){var f=RFRAME[m]||["f","upper"],lit={};lit[m]="p";return bodyView(lit,f[0],f[1],"",cls||"pgrc-f");}
/* Muscle recovery (3.64; 3.70, owner, 23 Dec: "make sure it's useful, accurate … actually
   change based on the load"). It answers what the page is opened for: is my body ready
   for my next workout, and what is holding it back. The figure is always lit: ready
   muscles in green, recovering ones in the warning colour by how much is left, and one
   not trained for two weeks left grey, since "100% recovered" there means it is waiting
   for work, not that all is well. One model throughout (js/engine/recovery.js): the same
   percentages the week rail, Change workout and Quick workout go by. */
var IDLE=14;
function agoDays(iso){return Math.round((Date.parse(today()+"T00:00:00Z")-Date.parse(iso+"T00:00:00Z"))/864e5);}
function recov(){
  var st={list:[]},map={},lw={},nx=null;try{st=muscleStatus(split(),today());lw=lastWork();nx=nextWorkout(split());}catch(e){}
  st.list.forEach(function(x){map[x.m]=x;});
  var all=[];RGROUP.forEach(function(g){g[1].forEach(function(m){var w=lw[m]||null,x=map[m];
    all.push({m:m,pct:x?x.pct:100,ready:x?x.ready:null,w:w,st:x?"rec":w&&agoDays(w.d)<IDLE?"ok":"idle"});});});
  return {all:all,next:nx};}
function recMap(all){
  var lit={};all.forEach(function(x){if(x.st==="rec")lit[x.m]=Math.max(.2,(100-x.pct)/100);else if(x.st==="ok")lit[x.m]="p";});
  return '<div class="pgrc-map" aria-hidden="true">'+bodyView(lit,"f","","","pgrc-mb")+bodyView(lit,"b","","","pgrc-mb")+'</div>';}
function rtone(x){return x.st==="ok"?"ok":x.st==="idle"?"idle":x.pct>=65?"mid":"low";}
function pill(x){return '<span class="pgrc-p num '+rtone(x)+'">'+(x.st==="idle"?esc(t("Rested")):(x.st==="rec"?"≈":"")+x.pct+"%")+'</span>';}
function dayWord(iso){var n=-agoDays(iso);return n===0?t("today"):n===1?t("tomorrow"):dfmt(new Date(iso+"T00:00:00"),{weekday:"long"});}
function mList(ms){var a=ms.map(function(m){return tm(m).trim().toLowerCase();}),ar=S.prefs.lang==="ar",
  x=a.length<2?a.join(""):a.slice(0,-1).join(ar?"، ":", ")+(ar?" و":" "+t("and")+" ")+a[a.length-1];return x.charAt(0).toUpperCase()+x.slice(1);}
/* What each muscle did last and when it is back: the reason behind its percentage. */
function recWhy(x){
  if(!x.w)return t("Not trained yet");
  var n=agoDays(x.w.d),k=r1(x.w.sets),d=n===0?t("today"):n===1?t("yesterday"):ago(x.w.d);
  var did=x.w.act?t("{x}, {n} min, {d}").replace("{x}",exName(x.w.act)).replace("{n}",x.w.min).replace("{d}",d):x.w.helped?t("Helped with other lifts {d}").replace("{d}",d):t(k===1?"1 hard set {d}":"{n} hard sets {d}").replace("{n}",k).replace("{d}",d);
  return x.st==="rec"&&x.ready?did+" · "+t("fully back {d}").replace("{d}",dayWord(x.ready)):n>=IDLE?t("Last trained {d}").replace("{d}",d):did;}
function recoveryCard(){
  var R=recov(),open=!!(V.fold&&V.fold.pgrc),C=2*Math.PI*26,nx=R.next;
  var rec=R.all.filter(function(x){return x.st==="rec";}).sort(function(a,b){return a.pct-b.pct;}),idle=R.all.filter(function(x){return x.st==="idle";});
  var last=R.all.reduce(function(a,x){return x.w&&x.w.d>a?x.w.d:a;},""),off=last?agoDays(last):null,h1,sub="";
  var nm=nx?planName(nx.day.name):"";
  if(off==null){h1=t("Nothing logged yet");sub=t("Log a workout and each muscle's recovery shows here.");}
  else if(nx&&nx.soon){h1=t("{d} is too soon for {w}").replace("{d}",dayWord(nx.date)).replace("{w}",nm);h1=h1.charAt(0).toUpperCase()+h1.slice(1);
    sub=t("{m}: still recovering.").replace("{m}",mList(nx.tired.slice(0,4)));}
  else if(off>=IDLE){h1=t("Rested, and ready to go again");sub=t("{n} days since your last workout.").replace("{n}",off)+(nx?" "+t("{w} is next, {d}.").replace("{w}",nm).replace("{d}",dayWord(nx.date)):"");}
  else if(nx){h1=t("Ready for {w}").replace("{w}",nm);var w=dayWord(nx.date);sub=w.charAt(0).toUpperCase()+w.slice(1)+(nx.tired.length||nx.ready<100?" · "+t("not every muscle is fully back, but it has had its day of rest"):"");}
  else h1=t(rec.length?"{n} muscles recovering":"Every muscle is ready").replace("{n}",rec.length);
  var h=lbl(t("Muscle recovery"))
   +'<div class="pgcard pgrc"><div class="pgrc-h"><div><b class="pgrc-t1">'+esc(h1)+'</b>'+(sub?'<p class="pgnote">'+esc(sub)+'</p>':'')+'</div>'
   +(nx&&off!=null?'<span class="pgrc-ring" role="img" aria-label="'+esc(nm+" "+nx.ready+"%")+'"><svg viewBox="0 0 60 60" aria-hidden="true"><circle class="t" cx="30" cy="30" r="26"/>'
    +'<circle class="a '+(nx.soon?'low':nx.ready<100?'mid':'ok')+'" cx="30" cy="30" r="26" stroke-dasharray="'+(C*nx.ready/100).toFixed(1)+' '+C.toFixed(1)+'" transform="rotate(-90 30 30)"/></svg><b class="num">'+nx.ready+'%</b></span>':'')+'</div>'
   +(nx&&nx.soon?'<button class="btn g" data-swapday="'+nx.date+'">'+esc(t("See a better day"))+'</button>':'')
   +recMap(R.all)
   +'<ul class="pgrc-key">'+[["rec","Recovering"],["ok","Ready"],["idle","Not trained for 2 weeks"]].map(function(k){var n=R.all.filter(function(x){return x.st===k[0];}).length;
      return n?'<li class="'+k[0]+'"><i aria-hidden="true"></i>'+esc(t(k[1]))+' <b class="num">'+n+'</b></li>':'';}).join("")+'</ul>'
   +(rec.length?'<div class="pgrc-row">'+rec.slice(0,5).map(function(x){return '<span class="pgrc-m '+rtone(x)+'" aria-label="'+esc(tm(x.m).trim()+" "+x.pct+"%")+'">'+mfig(x.m)+'<small>'+esc(tm(x.m).trim())+'</small>'+pill(x)+'<small class="pgrc-by">'+esc(x.ready?dfmt(new Date(x.ready+"T00:00:00"),{weekday:"short"}):"")+'</small></span>';}).join("")+'</div>':'')
   +'<div class="pgrc-all fold'+(open?' open':'')+'"><button class="pgrc-s" data-fold="pgrc" aria-expanded="'+open+'"><span>'+esc(t("Every muscle"))+'</span>'+glyph("chev","fold-chev")+'</button><div class="fold-body">'
   +RGROUP.map(function(g){return '<h4>'+esc(t(g[0]))+'</h4><ul>'+g[1].map(function(m){var x=R.all.filter(function(y){return y.m===m;})[0];
      return '<li class="'+rtone(x)+'">'+mfig(m,"pgrc-f2")+'<span class="pgrc-t"><b>'+esc(tm(m).trim())+'</b><small>'+esc(recWhy(x))+'</small></span>'+pill(x)+'</li>';}).join("")+'</ul>';}).join("")
   +'<p class="pgnote">'+esc(t("An estimate, rounded to tens: more hard sets, and sets to failure, take longer to come back from. Easy sets count half, and soreness you log holds a muscle back. Hard runs, rides and matches count for the muscles they use, by minutes and effort; easy ones don't. It doesn't know your sleep."))+'</p></div></div></div>';
  return h;}

/* The week's muscles on the body, lit by this week's working sets. */
function weekBodyCard(){
  var ws=weekStartOf(today()),c={},mx=0;
  S.sessions.forEach(function(s){if(s.date<ws)return;s.entries.forEach(function(e){var k=(e.sets||[]).filter(function(x){return !x.wu;}).length;if(k&&e.muscle){c[e.muscle]=(c[e.muscle]||0)+k;}});});
  Object.keys(c).forEach(function(m){mx=Math.max(mx,c[m]);});
  var lit={};Object.keys(c).forEach(function(m){lit[m]=Math.max(.2,c[m]/mx);});
  /* What it says in figures: the muscles worked, most sets first, each bar its share. */
  var rank=Object.keys(c).sort(function(a,b){return c[b]-c[a];}).slice(0,6);
  return lbl(t("This week's muscles"))+'<div class="pgcard pgwb"><div class="pgwb-f" aria-hidden="true">'+bodyView(lit,"f","","","pgwb-b")+bodyView(lit,"b","","","pgwb-b")+'</div>'
   +(rank.length?'<ul class="pgwb-l">'+rank.map(function(m){return '<li><span>'+esc(tm(m).trim())+'</span><i aria-hidden="true"><b style="width:'+Math.round(c[m]/mx*100)+'%"></b></i><b class="num">'+c[m]+'</b></li>';}).join("")+'</ul>':'')
   +'<p class="pgnote">'+esc(mx?t("Working sets this week. Lit fuller: more sets."):t("Nothing trained yet this week."))+'</p></div>';}

/* Where the sets went over the range, muscle by muscle, as a web: a balanced program is round. */
function splitCard(r){
  var w=win(r),c={},ms=["Chest","Shoulders","Triceps","Back","Biceps","Forearms","Core","Quads","Hamstrings","Glutes","Calves"],mx=0;
  S.sessions.forEach(function(s){if(s.date<w.from)return;s.entries.forEach(function(e){var k=(e.sets||[]).filter(function(x){return !x.wu;}).length;if(k&&e.muscle)c[e.muscle]=(c[e.muscle]||0)+k;});});
  ms.forEach(function(m){mx=Math.max(mx,c[m]||0);});
  if(!mx)return "";
  var n=ms.length,R=78,cx=130,cy=120,pt=function(i,f){var a=-Math.PI/2+i*2*Math.PI/n;return [r1(cx+Math.cos(a)*R*f),r1(cy+Math.sin(a)*R*f)];};
  var grid=[.25,.5,.75,1].map(function(f){return '<polygon class="g" points="'+ms.map(function(m,i){return pt(i,f).join(",");}).join(" ")+'"/>';}).join("")
   +ms.map(function(m,i){var p=pt(i,1);return '<line class="g" x1="'+cx+'" y1="'+cy+'" x2="'+p[0]+'" y2="'+p[1]+'"/>';}).join("");
  var poly='<polygon class="v" points="'+ms.map(function(m,i){return pt(i,Math.max(.04,(c[m]||0)/mx)).join(",");}).join(" ")+'"/>';
  /* At each corner the muscle itself, lit by its share of the sets, and its count. */
  var figs=ms.map(function(m,i){var p=pt(i,1.28),lit={};lit[m]=Math.max(.15,(c[m]||0)/mx);var f=RFRAME[m]||["f","upper"];
    return '<span class="pgsp-v" style="left:'+r1(p[0]/260*100)+'%;top:'+r1(p[1]/240*100)+'%" aria-label="'+esc(tm(m).trim()+": "+(c[m]||0))+'">'
     +bodyView(lit,f[0],f[1],"","pgsp-f")+'<b class="num">'+(c[m]||0)+'</b></span>';}).join("");
  return lbl(t("Muscle split"),'<span class="pgaside">'+esc(t(PAST[r]))+'</span>')
   +'<div class="pgcard pgsp"><div class="pgsp-w"><svg viewBox="0 0 260 240" role="img" aria-label="'+esc(t("Working sets by muscle"))+'">'+grid+poly+'</svg>'+figs+'</div>'
   +'<p class="pgnote">'+esc(t("Working sets by muscle. A balanced program is round."))+'</p></div>';}

/* ---- Overview: is the goal moving, this week, the range's highlights ------------- */
var STATUS={ok:"On track",slow:"Slower than planned",fast:"Faster than planned",wrong:"Going the other way",down:"Drifting down",up:"Drifting up"};
function heroCard(r){
  var tr=weightTrend(),wc=weightChange(),sw=smoothWeights(r);
  var h='<div class="pghero'+(tr?' '+tr.status:'')+'"><div class="pghero-h"><span class="pghero-k">'+esc(t("Is it working?"))+'</span>'
   +(tr?'<span class="pgchip '+tr.status+'">'+esc(t(STATUS[tr.status]||""))+'</span>':'')+'</div>';
  if(!tr){
    /* Until there is a trend, the change since a weigh-in a week or more before, said as Body says it. */
    h+=(wc?'<div class="pgbig w">'+cnt(toDisp(wc.cur.weight),1)+'<span>'+esc(wUnit())+'</span></div>'
      +(wc.ref?'<div class="pgsub"><span class="pgd">'+esc(sgn(wc.cur.weight-wc.ref.weight)+" "+wUnit()+" "+inDays(wc.days))+'</span></div>':''):'')
     +weighRoad()
     +'<button class="btn g" data-sheet="weigh">'+esc(t("Log weight"))+'</button></div>';
    return h;}
  var key=tr.kind;
  h+='<div class="pghero-r"><div><div class="pgbig">'+esc(sgn(tr.perWk))+'<span>'+esc(perWk())+'</span></div>'
   +'<div class="pgsub">'+esc(t("Trend over the last {n} weeks").replace("{n}",tr.weeks))+'</div></div>'
   +'<div class="pgtrend-g"><div class="pgstat-k">'+esc(t("Goal"))+'</div><b>'
   +esc(key==="hold"?"±"+toDisp(Math.abs(tr.hi)):sgn(key==="lose"?tr.hi:tr.lo)+" "+t("to")+" "+sgn(key==="lose"?tr.lo:tr.hi))+'</b><small>'+esc(perWk())+'</small></div></div>';
  /* The goal's lane (3.60, owner 22 Dec: the redesign): from where the trend is measured
     (its last four weeks), the pace the goal asks for, so the line is seen inside it,
     above it or below it, the same verdict as the chip. */
  var bf=-1,last=sw.length?sw[sw.length-1].d:"";
  for(var bi=0;bi<sw.length;bi++)if((Date.parse(last)-Date.parse(sw[bi].d))/864e5<=tr.weeks*7){bf=bi;break;}
  var lane=bf>=0&&bf<sw.length-1?{from:bf,lo:toDisp(key==="hold"?-Math.abs(tr.hi):tr.lo),hi:toDisp(key==="hold"?Math.abs(tr.hi):tr.hi)}:null;
  if(lane&&lane.lo>lane.hi){var sw2=lane.lo;lane.lo=lane.hi;lane.hi=sw2;}
  if(sw.length>=2)h+=lineChart(sw.map(function(p){return {d:p.d,v:toDisp(p.v)};}),{key:"hero"+r,band:lane,raw:sw.map(function(p){return toDisp(p.raw);}),
    fmt:function(v){return t("Trend")+" "+v+" "+wUnit();},rawFmt:function(v){return t("Weighed")+" "+v;},
    aria:t("Body weight trend")+", "+toDisp(sw[0].v)+" → "+toDisp(sw[sw.length-1].v)+" "+wUnit()});
  if(lane)h+='<p class="pglane"><i aria-hidden="true"></i>'+esc(t("The lane: your goal's pace"))+'</p>';
  h+='<p class="pgnote">'+esc(t(trendSays(tr)))+'</p>'+adjustBtn(tr)
   +'<button class="pglink pghero-go" data-ptab="body">'+esc(t("Body details"))+' <span class="ico ico-chev" aria-hidden="true"></span></button></div>';
  return h;}
/* The road to an answer (owner, 21 Dec: the redesign): the trend needs four weigh-ins over
   at least two weeks (engine/body.js weightTrendOf), so the last fourteen days are drawn
   as dots, filled on a day weighed, with how many of the four there are. */
function weighRoad(){
  var now=today(),seen={};(S.body||[]).forEach(function(b){if(num(b.weight)>0)seen[b.date]=1;});
  var d0=Date.parse(now+"T00:00:00Z"),dots="",n=0;
  for(var i=13;i>=0;i--){var iso=new Date(d0-i*864e5).toISOString().slice(0,10),on=!!seen[iso];if(on)n++;
    dots+='<i class="'+(on?'on':'')+(i===0?' now':'')+'"></i>';}
  var k=Math.min(4,n);
  return '<div class="pgroad"><div class="pgroad-d" role="img" aria-label="'+esc(t("Weigh-ins in the last two weeks")+": "+n)+'">'+dots+'</div>'
   +'<p class="pgroad-t"><b class="num">'+k+'</b> '+esc(t("of 4 weigh-ins: the answer comes once there are four, over two weeks."))+'</p></div>';}
/* This week against the plan's training days, and how many weeks in a row were kept. */
function weekCard(){
  var wr=weekRun(),now=today(),days={};S.sessions.forEach(function(s){days[s.date]=1;});
  var cells=weekDates(now).map(function(iso){
    var on=!!days[iso],cls=on?' on':iso===now?' now':iso>now?' ahead':'';
    return '<span class="pgwk-d'+cls+'"><i>'+(on?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':'')+'</i>'
     /* Arabic day names start with the article ("الجمعة"), so a cut of them reads "الج";
        the narrow form is the day's own letter, as Training's week shows it. */
     +'<small>'+esc(S.prefs&&S.prefs.lang==="ar"?dfmt(new Date(iso+"T00:00:00"),{weekday:"narrow"}):wdName(isoWeekday(iso)).slice(0,2))+'</small></span>';}).join("");
  return '<div class="pgcard pgwk"><div class="pgcard-h"><h3 class="pgcard-i">'+kicon("cons")+esc(t("This week"))+'</h3>'
   +'<span class="pgcard-r"><b class="num">'+wr.now+'/'+wr.need+'</b><small>'+esc(t("workouts"))+'</small></span></div>'
   +'<div class="pgwk-r" aria-label="'+esc(t("{n} of {m} workouts this week").replace("{n}",wr.now).replace("{m}",wr.need))+'">'+cells+'</div>'
   +'<div class="pgwk-s'+(wr.weeks?' ok':'')+'">'+kicon("flame")+'<span>'
   +esc(wr.weeks?t(wr.weeks===1?"1 week kept":"{n} weeks in a row kept").replace("{n}",wr.weeks)
     :t("Keep {n} workouts this week to start a streak.").replace("{n}",wr.need))+'</span></div></div>';}
/* What moved in the range, said in words, one line each, only where there is a figure. */
/* Each highlight drawn as what it counts, over the range (3.60): the week-by-week bars
   behind a count, the line behind a lift's change. Weeks end today, oldest first. */
function weekly(r,fn){
  var n=Math.max(1,Math.min(26,Math.round(r/7))),out=[],now=Date.parse(today()+"T00:00:00Z");
  for(var i=n-1;i>=0;i--)out.push(0);
  S.sessions.forEach(function(s){var a=Math.floor((now-Date.parse(s.date+"T00:00:00Z"))/(7*864e5));if(a>=0&&a<n)out[n-1-a]+=fn(s);});
  return out;}
function bars(vals){
  if(vals.length<2)return "";
  var mx=Math.max.apply(null,vals.concat([1])),W=vals.length*6-2;
  return '<svg class="pghl-b" viewBox="0 0 '+W+' 24" width="'+W+'" height="24" aria-hidden="true" focusable="false">'+vals.map(function(v,i){
    var hh=v?Math.max(2,Math.round(22*v/mx)):1;return '<rect x="'+i*6+'" y="'+(24-hh)+'" width="4" height="'+hh+'" rx="1"'+(i===vals.length-1?' class="now"':'')+'/>';}).join("")+'</svg>';}
function hardSets(s){var n=0;s.entries.forEach(function(e){(e.sets||[]).forEach(function(x){if(!x.wu&&(num(x.r)>0||num(x.w)>0))n++;});});return n;}
function highlights(r){
  var o=overview(r),rows=[];
  rows.push({i:"cons",k:t("Workouts"),v:'<b class="num">'+o.n+'</b>',d:o.compare?delta(o.n-o.pn,false,1,"",t(VS[r])):"",f:bars(weekly(r,function(){return 1;}))});
  /* The lift that moved most, by its estimate; or the most reps gained on one scored by reps. */
  var bp=null,br=null;
  topLifts().slice(0,6).forEach(function(L){
    if(repsOnly(L.name,r)){var rs=repsSeries(L.name,r);if(rs.length>=2){var dr=rs[rs.length-1].v-rs[0].v;if(!br||dr>br.reps)br={name:L.name,reps:dr};}return;}
    var lp=liftProgress(L.name,r);if(lp.pct!=null&&(!bp||lp.pct>bp.pct))bp={name:L.name,pct:lp.pct};});
  var best=bp||br;
  if(best)rows.push({i:"strength",k:exName(best.name),
    v:best.pct!=null?'<b class="num">'+(best.pct>0?"+":best.pct<0?"−":"±")+Math.abs(Math.round(best.pct))+'%</b>':'<b class="num">'+(best.reps>0?"+":"")+best.reps+'</b>',
    d:'<span class="pgd">'+esc(best.pct!=null?t("estimated max"):t("reps"))+'</span>',
    f:(function(){var se=best.pct!=null?liftProgress(best.name,r).series:repsSeries(best.name,r);
      return se&&se.length>=2?spark(se.map(function(p){return p.v;}),true).replace('class="pgspark','class="pghl-s pgspark'):"";})()});
  var w=win(r),recs=topLifts().filter(function(L){return L.date&&L.date>=w.from;}).length;
  if(recs)rows.push({i:"medal",k:t("Records"),v:'<b class="num">'+recs+'</b>',d:'<span class="pgd">'+esc(t(recs===1?"lift at its best":"lifts at their best"))+'</span>'});
  var ws=(S.body||[]).filter(function(b){return num(b.waist)>0&&b.date>=w.from;});
  if(ws.length>=2){var dw=r1(num(ws[ws.length-1].waist)-num(ws[0].waist));
    rows.push({i:"ruler",k:t("Waist"),v:'<b class="num">'+(dw>0?"+":dw<0?"−":"±")+Math.abs(dw)+'</b><small>'+esc(t("cm"))+'</small>',d:""});}
  var sets=0;S.sessions.forEach(function(s){if(s.date>=w.from)s.entries.forEach(function(e){(e.sets||[]).forEach(function(x){if(!x.wu&&(num(x.r)>0||num(x.w)>0))sets++;});});});
  if(sets)rows.push({i:"sets",k:t("Hard sets a week"),v:'<b class="num">'+Math.round(sets/Math.max(1,r/7))+'</b>',d:'<span class="pgd">'+esc(t("on average"))+'</span>',
    f:bars(weekly(r,hardSets))});
  return lbl(t("Highlights"),'<span class="pgaside">'+esc(t(PAST[r]))+'</span>')
   +'<div class="pgcard pghl">'+rows.map(function(x){
     return '<div class="pghl-r">'+kicon(x.i)+'<span class="pghl-k">'+esc(x.k)+'</span>'+(x.f?'<span class="pghl-f">'+x.f+'</span>':'')
      +'<span class="pghl-v">'+x.v+'</span>'+(x.d?'<span class="pghl-d">'+x.d+'</span>':'')+'</div>';}).join("")+'</div>';}
function win(r){var n=today(),f=new Date(n+"T00:00:00Z");f.setUTCDate(f.getUTCDate()-(r-1));return {from:f.toISOString().slice(0,10),to:n};}

/* Milestones, drawn as eight-pointed stars (the khatam of the old geometric patterns),
   the newest earned and the next one to reach. */
function star8(cls,label,sub){
  var pts=[],R=27,ri=20.5;
  for(var i=0;i<16;i++){var a=Math.PI/8*i-Math.PI/2,rr=i%2?ri:R;pts.push(r1(30+rr*Math.cos(a))+","+r1(30+rr*Math.sin(a)));}
  return '<svg class="pgms-s '+cls+'" viewBox="0 0 60 60" aria-hidden="true"><polygon points="'+pts.join(" ")+'"/>'
   +'<circle cx="30" cy="30" r="15.5"/><text x="30" y="'+(sub?29:34)+'" text-anchor="middle">'+esc(label)+'</text>'
   +(sub?'<text class="pgms-u" x="30" y="39" text-anchor="middle">'+esc(sub)+'</text>':'')+'</svg>';}
function msWords(m){
  return m.kind==="work"?t(m.n===1?"First workout":"{n} workouts").replace("{n}",m.n)
    :m.kind==="load"?t("First {w} set").replace("{w}",fmtW(m.n))
    :t("{w} toward your goal").replace("{w}",fmtW(m.n));}
function milestoneCard(){
  var lean={lose:-1,gain:1}[rateOf((S.profile||{}).goal)[0]]||0,ms=milestones(lean);
  if(!ms.earned.length&&!ms.next)return "";
  var seen=(S.prefs||{}).msSeen||0,got=ms.earned.slice(-3).reverse();
  var h=lbl(t("Milestones"));
  h+='<div class="pgcard pgms">'+got.map(function(m,i){
    var fresh=ms.earned.length>seen&&i===0;
    return '<div class="pgms-c'+(fresh?' fresh':'')+'">'+star8("on",m.kind==="work"?String(m.n):String(Math.round(toDisp(m.n))),m.kind==="work"?"":wUnit())
     +'<b>'+esc(msWords(m))+'</b><small>'+esc(dateStr(m.d))+'</small></div>';}).join("")
   +(ms.next?'<div class="pgms-c next">'+star8("off",String(ms.next.n),"")
     +'<b>'+esc(msWords(ms.next))+'</b><small>'+esc(t("{n} to go").replace("{n}",ms.next.left))+'</small></div>':'')
   +'</div>';
  /* Seen once it has been shown, so a new one shines the first time only. */
  if(ms.earned.length>seen&&S.prefs){S.prefs.msSeen=ms.earned.length;}
  return h;}
/* The month in one card: this month so far, or last month in its first week. */
function recapMonth(){var n=today(),d=new Date(n+"T00:00:00");if(d.getDate()<=7){d.setDate(0);}return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");}
function monthName(mo){return dfmt(new Date(mo+"-01T00:00:00"),{month:"long"});}
function recapCard(){
  var mo=recapMonth(),rc=monthRecap(mo);
  if(!rc.workouts&&!rc.weight)return "";
  return '<button class="pgrecap" data-recap="'+mo+'">'+art("star",{cls:"pgrecap-art",still:true})
   +'<span class="pgrecap-t"><b>'+esc(t("Your {m}").replace("{m}",monthName(mo)))+'</b>'
   +'<span>'+esc(t("{n} workouts").replace("{n}",rc.workouts)+(rc.prs?" · "+t(rc.prs===1?"1 record":"{n} records").replace("{n}",rc.prs):"")+" · "+t("See your month"))+'</span></span>'
   +'<span class="ico ico-chev" aria-hidden="true"></span></button>';}

/* The month as a calendar (owner, 19 Dec, from the screens of another app he showed):
   the days trained filled, today ringed, and beside each week whether it was kept (as
   many workouts as the plan has days), the run of weeks kept below. ‹ › step back
   through the months trained and forward to this one; the card alone changes. */
var WK_ICON={kept:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'};
function moShift(mo,k){var y=+mo.slice(0,4),m=+mo.slice(5,7)-1+k;y+=Math.floor(m/12);m=(m%12+12)%12;return y+"-"+String(m+1).padStart(2,"0");}
function calCard(){
  var now=today(),cur=now.slice(0,7),mo=V.calMo&&V.calMo<=cur?V.calMo:cur,mc=monthCal(mo),wr=weekRun();
  var first=(S.sessions||[]).reduce(function(a,s){return !a||s.date<a?s.date:a;},null),oldest=first?first.slice(0,7):cur;
  var ttl=dfmt(new Date(mo+"-01T00:00:00"),{month:"long",year:"numeric"});
  var nav=function(k,dis,lab,ch){return '<button class="pgcal-nav" data-calmo="'+(dis?"":moShift(mo,k))+'"'+(dis?' disabled':'')+' aria-label="'+esc(lab)+'">'+ch+'</button>';};
  var h='<div class="pgcard pgcal" data-k="pgcal"><div class="pgcal-h"><h3 class="pgcard-i">'+kicon("cons")+'<span>'+esc(ttl)+'</span></h3>'
   +'<span class="pgcal-navs">'+nav(-1,mo<=oldest,t("Previous month"),'<span class="ico ico-chev pgcal-l" aria-hidden="true"></span>')
   +nav(1,mo>=cur,t("Next month"),'<span class="ico ico-chev" aria-hidden="true"></span>')+'</span></div>';
  var heads=mc.weeks[0].days.map(function(x){return '<span class="pgcal-wd">'+esc(dfmt(new Date(x.d+"T00:00:00"),{weekday:"narrow"}))+'</span>';}).join("");
  h+='<div class="pgcal-g" role="grid" aria-label="'+esc(ttl)+'"><div class="pgcal-r pgcal-hr" role="row">'+heads+'<span class="pgcal-wd pgcal-wk" aria-hidden="true"></span></div>';
  mc.weeks.forEach(function(w){
    h+='<div class="pgcal-r" role="row">'+w.days.map(function(x){
      var cls=(x.in?'':' out')+(x.on?' on':'')+(x.now?' now':'')+(x.ahead?' ahead':'');
      return '<span class="pgcal-d'+cls+'" role="gridcell"'+(x.on?' aria-label="'+esc(dateStr(x.d)+": "+t("trained"))+'"':'')+'><b class="num">'+(+x.d.slice(8))+'</b></span>';}).join("")
     +'<span class="pgcal-k '+(w.kept?'kept':w.open?'open':w.ahead?'ahead':'miss')+'" role="gridcell" aria-label="'
     +esc(t(w.kept?"Week kept":w.open?"This week, so far":w.ahead?"Week ahead":"Week not kept")+": "+w.n+"/"+mc.need)+'">'+(w.kept?WK_ICON.kept:'')+'</span></div>';});
  h+='</div><div class="pgcal-f"><span><small>'+esc(t("Your streak"))+'</small><b>'+esc(t(wr.weeks===1?"1 week":"{n} weeks").replace("{n}",wr.weeks))+'</b></span>'
   +'<span><small>'+esc(t("Days trained"))+'</small><b class="num">'+mc.days+'</b></span></div></div>';
  return h;}

/* The month's lifting challenges: targets to aim at, from the volume logged (Σ weight ×
   reps) in the month and in its best workout. Round targets in the unit read, never a
   figure about anyone else. */
function shortN(v){return v>=1000?fmtN(Math.round(v/100)/10)+"k":fmtN(v);}
function challengeCard(){
  var mo=today().slice(0,7),lb=inLb(),kg=lb?0.45359237:1,ch=challenges(mo,kg),u=wUnit(),mname=monthName(mo);
  var row=function(ic,c,title,sub){
    var v=Math.round(toDisp(c.v)),nx=c.next,pct=nx?Math.min(100,Math.round(100*v/nx)):100;
    return '<div class="pgch-r">'+kicon(ic)+'<div class="pgch-t"><b>'+esc(nx?title.replace("{n}",fmtN(nx)+" "+u):t("Every target this month met"))+'</b>'
     +'<small>'+esc(sub)+'</small>'
     +'<div class="pgtrack sm" role="img" aria-label="'+esc(fmtN(v)+" / "+(nx?fmtN(nx):fmtN(v))+" "+u)+'"><i style="width:'+pct+'%"></i></div>'
     +'<span class="pgch-v"><b class="num">'+fmtN(v)+'</b> '+(nx?esc(t("of"))+' <span class="num">'+fmtN(nx)+'</span> ':'')+esc(u)+'</span>'
     +(c.done.length?'<span class="pgch-got">'+c.done.map(function(x){return '<i class="num">'+shortN(x)+'</i>';}).join("")+'</span>':'')+'</div></div>';};
  return lbl(t("This month's challenges"),'<span class="pgaside">'+esc(mname)+'</span>')
   +'<div class="pgcard pgch" data-k="pgch">'
   +row("strength",ch.month,t("Lift {n} in {m}").replace("{m}",mname),t("Weight × reps, every working set this month"))
   +row("flame",ch.session,t("Lift {n} in one workout"),ch.session.date?t("Your best this month: {d}").replace("{d}",dateStr(ch.session.date)):t("Your best single workout this month"))
   +'</div>';}

/* The scale over set spans: 3, 7, 14, 30 and 90 days, and since the first weigh-in. A
   span with no weigh-in that far back says so instead of showing a 0. */
var SPAN={3:"3 days",7:"7 days",14:"14 days",30:"30 days",90:"90 days",0:"All time"};
function changesCard(){
  var rows=weightChanges();
  if(rows.filter(function(x){return x.d!=null;}).length<1)return "";
  var lean={lose:-1,gain:1}[rateOf((S.profile||{}).goal)[0]]||0;
  return lbl(t("Weight changes"))+'<div class="pgcard pgrows pgwc" data-k="pgwc">'+rows.map(function(x){
    var v=x.d==null?null:toDisp(Math.abs(x.d))*(x.d<0?-1:1);
    return '<div class="pgm"><span>'+esc(t(SPAN[x.n]))+'</span>'
     +(v==null?'<b class="dim">—</b><span class="pgm-d"><span class="pgd">'+esc(t("Not enough weigh-ins"))+'</span></span>'
       :'<b class="num">'+(v>0?"+":v<0?"−":"±")+Math.abs(v).toFixed(1)+' '+esc(wUnit())+'</b>'
        +'<span class="pgm-d">'+(v===0?'<span class="pgd">→ '+esc(t("No change"))+'</span>'
          :'<span class="pgd'+((lean>0&&v>0)||(lean<0&&v<0)?' ok':'')+'">'+(v>0?"↑ "+esc(t("Up")):"↓ "+esc(t("Down")))+'</span>')+'</span>')+'</div>';}).join("")+'</div>';}

function vOverview(r){
  var h=heroCard(r)+activityCard(r)+recoveryCard()+weekBodyCard()+splitCard(r)+highlights(r)+calCard()+milestoneCard()+recapCard();
  ensureSessionIds();
  var recent=S.sessions.slice(0,3);
  if(recent.length){
    h+=lbl(t("Recent workouts"),'<button class="pglink" data-phist="1">'+esc(t("See all"))+'</button>');
    recent.forEach(function(s){
      var n=s.entries.filter(function(e){return (e.sets||[]).length;}).length;
      var mins=s.activeMs>0?Math.round(s.activeMs/60000):null;
      /* What it trained, front and back (3.60): each muscle by its sets in the workout,
         the most worked lit fullest. */
      var lit={},mx=0;s.entries.forEach(function(e){var k=(e.sets||[]).filter(function(x){return !x.wu;}).length;if(k&&e.muscle){lit[e.muscle]=(lit[e.muscle]||0)+k;mx=Math.max(mx,lit[e.muscle]);}});
      Object.keys(lit).forEach(function(m){lit[m]=lit[m]>=mx*.6?"p":"s";});
      var fig=mx?'<span class="pgrow-f" aria-hidden="true">'+bodyView(lit,"f","","","pgrow-b")+bodyView(lit,"b","","","pgrow-b")+'</span>':'';
      h+='<button class="pgrow pgrow2" data-sessview="'+esc(s.id)+'" aria-label="'+esc(t("View workout")+": "+(planName(s.dayName)||t("Workout")))+'">'+fig+'<span class="pgrow-t">'
       +'<span class="pgrow-n"><span>'+esc(planName(s.dayName)||t("Workout"))+'</span></span>'
       +'<span class="pgrow-s">'+(mins!=null?mins+' '+esc(t("min"))+' · ':'')
       +n+' '+esc(t(n===1?"exercise":"exercises"))+'</span></span>'
       +'<span class="pgrow-e">'+esc(ago(s.date))+'</span>'
       +'<span class="ico ico-chev" aria-hidden="true"></span></button>';});}
  return h;}

/* ---- Strength: the lifts, each opening its own page; the muscles this week -------- */
function oplCard(){
  var st=standingNow(),ok=(st.lifts||[]).filter(function(x){return x.kind==="ok";});
  /* All three judged lifts, trained lately: otherwise a percentile of one lift reads as a verdict on the person. */
  if(ok.length<3)return "";
  var h=lbl(t("Among powerlifters"),'<span class="pgaside">'+esc(t("raw · {c} kg class").replace("{c}",ok[0].cls))+'</span>');
  h+='<div class="pgcard pgshare pgopl">'+ok.map(function(x){
    var name=t(OPL_NAME[x.lift]),shown=x.edge==="below"?"<10":x.edge==="above"?">90":String(x.pct);
    var say=x.edge==="below"?t("{lift}: ahead of fewer than 10 in 100"):x.edge==="above"?t("{lift}: ahead of more than 90 in 100")
      :t("{lift}: ahead of about {n} in 100");
    return '<div class="pgshare-r" aria-label="'+esc(say.replace("{lift}",name).replace("{n}",x.pct))+'">'
     +'<span>'+esc(name)+'</span>'
     +'<div class="bar" aria-hidden="true"><i style="width:'+Math.max(2,Math.min(100,x.pct))+'%"></i></div>'
     +'<b class="num"><bdi dir="ltr">'+esc(shown)+'</bdi></b></div>';}).join("")
   +'<p class="pgnote">'+esc(t("How many in 100 raw powerlifting competitors in your class you are ahead of: people who train for these three lifts and enter meets. Anywhere on this scale is strong."))+'</p>'
   +'<p class="pgnote">'+esc(t("From your best estimated max in the last 12 weeks: {list}. A meet lift is a judged single, so take this as a rough guide.")
      .replace("{list}",ok.map(function(x){return t(OPL_NAME[x.lift])+" "+fmtW(x.kg);}).join(S.prefs.lang==="ar"?"، ":", ")))
   +' '+esc(t("Data: OpenPowerlifting."))+'</p></div>';
  return h;}
/* All / Upper / Lower, the frame's filter (drawn beside the range by vProgress). */
function halfSeg(){
  return seg({items:[["all",t("All"),t("Whole body"),SEGI.all],["upper",t("Upper"),t("Upper body"),SEGI.upper],
    ["lower",t("Lower"),t("Lower body"),SEGI.lower]],value:V.phalf||"all",attr:"phalf",bare:true,
    cls:"pghalf",label:t("Body part"),key:"pghalf"});}
/* A lift's figure for the range: its estimated max, or its best reps where it moves the
   body unloaded. {now, unit, pct or reps change, series} */
function liftFig(name,r){
  if(repsOnly(name,r)){var rs=repsSeries(name,r),all=repsSeries(name,0);
    return {reps:true,now:all.length?all[all.length-1].v:0,dv:rs.length>=2?rs[rs.length-1].v-rs[0].v:null,series:rs};}
  var lp=liftProgress(name,r),full=e1rmSeries(name,0);
  return {reps:false,now:full.length?full[full.length-1].v:0,pct:lp.pct,series:lp.series};}
function vStrength(r){
  var all=topLifts();
  if(all.length)return '<div class="pgfilt">'+halfSeg()+'</div>'+vStrength2(r,all);
  return vStrength2(r,all);}
function vStrength2(r,all){
  if(!all.length)return artEmpty("barbell",t("No strength history"),
    t("Log the same lift twice and Bunyan starts plotting your estimated one-rep max."),
    '<button class="btn" data-go="train">'+t("Start a workout")+'</button>');
  var half=V.phalf||"all";
  var lifts=half==="all"?all:all.filter(function(L){return liftHalf(L.name)===half;});
  var h="";
  if(!lifts.length)return h+noneCard(t("Nothing logged for this half of the body yet."));
  /* One line on the whole: the most-trained lifts' estimates across the range. */
  var si=strengthIndex(r);
  if(si.pct!=null){var up=si.pct>=0.5,down=si.pct<=-0.5;
    h+='<p class="pgsay'+(up?' ok':'')+'">'+esc(up?t("Your top lifts are up {n}% across this range.").replace("{n}",Math.round(si.pct))
      :down?t("Your top lifts are down {n}% across this range. A lighter week can be the point.").replace("{n}",Math.abs(Math.round(si.pct)))
      :t("Your top lifts are holding steady across this range."))+'</p>';}
  /* ---- every lift once: its figure, its shape, how far it moved; a tap opens its page */
  var shown=V.pall?lifts:lifts.slice(0,6);
  h+=lbl(t("Your lifts"),'<span class="pgaside">'+esc(t(PAST[r]))+'</span>');
  h+='<div class="pglifts">'+shown.map(function(L){
    var f=liftFig(L.name,r),pr=L.date&&L.date>=win(r).from;
    var val=f.reps?f.now+'<small>'+esc(t("reps"))+'</small>':(f.now?'≈'+est(f.now)+'<small>'+esc(wUnit())+'</small>':'—');
    var chg=f.reps?(f.dv!=null?(f.dv>0?"+":f.dv<0?"\u2212":"\u00b1")+Math.abs(f.dv):"—"):(f.pct!=null?(f.pct>0?"+":f.pct<0?"−":"±")+Math.abs(Math.round(f.pct))+"%":"—");
    var good=f.reps?f.dv>0:f.pct>0;
    return '<button class="pgex" data-lift="'+esc(L.name)+'" aria-label="'+esc(exName(L.name)+", "+(f.reps?f.now+" "+t("reps"):t("estimated max")+" "+est(f.now)+" "+wUnit())+", "+chg)+'">'
     +thumb(L.name,52)
     +'<span class="pgex-t"><span class="pgex-n">'+esc(exName(L.name))+'</span>'
     +'<span class="pgex-s">'+val+' <i>'+esc(f.reps?t("best"):t("estimated max"))+'</i>'+(pr?' <b class="pgbadge">'+esc(t("PR"))+'</b>':'')+'</span></span>'
     +spark(f.series.map(function(p){return p.v;}),good)
     +'<span class="pgex-p'+(good?' ok':'')+'">'+esc(chg)+'</span>'
     +'<span class="ico ico-chev" aria-hidden="true"></span></button>';}).join("")+'</div>';
  if(lifts.length>6)h+='<button class="btn g" data-pall="1">'+esc(V.pall?t("Show fewer"):t("Show all")+" "+lifts.length)+'</button>';

  /* ---- the muscles: this week on the body and in numbers, beside the range's weekly average */
  var wv=weeklyVolume(),avg=weeklySetsAvg(r);
  h+=lbl(t("Sets per muscle"),'<span class="pgaside">'+esc(t("this week · target"))+' '+wv.target+'</span>');
  var wlit={};wv.rows.forEach(function(x){wlit[x.g]=Math.min(1,x.sets/wv.target);});
  h+='<div class="pgcard pgshare">'
   +'<div class="pgbody">'+bodySvg(wlit,"","wkmap")
   +'<div class="pgbody-k" aria-hidden="true"><span>0</span><i></i><span>'+wv.target+' '+esc(t("sets"))+'</span></div></div>'
   +'<div class="pgshare-h" aria-hidden="true"><span></span><span>'+esc(t("Now"))+'</span><span>'+esc(t("Avg"))+'</span></div>'
   +wv.rows.map(function(x){
    var pct=Math.min(100,x.sets/wv.target*100),cls=x.sets>=wv.target?' ok':x.sets>=wv.target/2?'':' low',a=avg[x.g]||0;
    return '<div class="pgshare-r wv'+cls+'" aria-label="'+esc(tm(x.g).trim()+": "+x.sets+" "+t("of")+" "+wv.target+" "+t("sets")+", "+a+" "+t("a week, avg"))+'">'
     +'<span>'+esc(tm(x.g).trim())+'</span>'
     +'<div class="bar" aria-hidden="true"><i style="width:'+Math.max(2,pct)+'%"></i></div>'
     +'<b>'+x.sets+'</b><em class="num">'+a+'</em></div>';}).join("")
   +'</div>';
  if(half==="all")h+=oplCard();
  return h;}

/* ---- the weight trend against the goal ------------------------------------------ */
/* The step the trend's advice names, ready to apply: the middle of the book's 100–200
   kcal, on or off carbohydrate, protein and fat unchanged (as the weekly check-in does). */
var ADJ={lose:{slow:-150,fast:150},gain:{slow:150,fast:-150,wrong:200},hold:{down:100,up:-100}};
function adjustBy(tr){return tr&&(ADJ[tr.kind]||{})[tr.status]||0;}
function adjustBtn(tr){
  var by=adjustBy(tr),k=num((S.goals||{}).kcal);
  if(!by||!k)return "";
  return '<button class="btn g pgadj" data-tradj="'+by+'">'+esc(t("Apply: {k} kcal a day").replace("{k}",fmtN(k+by)))+'</button>';}
/* bare: without its own heading, for a screen that heads it in its own style. */
function trendCard(bare){
  var tr=weightTrend();
  if(!tr)return "";
  var key=tr.kind,msg=trendSays(tr);
  var good=tr.status==="ok";
  return (bare?'':lbl(t("Trend against your goal")))
   +'<div class="pgcard pgtrend'+(good?' ok':'')+'"><div class="pgtrend-r"><div><div class="pgstat-k">'
   +esc(t("Last"))+' '+tr.weeks+' '+esc(t(tr.weeks===1?"week":"weeks"))+'</div>'
   +'<div class="pgbig">'+esc(sgn(tr.perWk))+'<span>'+esc(perWk())+'</span></div></div>'
   +'<div class="pgtrend-g"><div class="pgstat-k">'+esc(t("Goal"))+'</div><b>'
   +esc(key==="hold"?"±"+toDisp(Math.abs(tr.hi))
      :sgn(key==="lose"?tr.hi:tr.lo)+" "+t("to")+" "+sgn(key==="lose"?tr.lo:tr.hi))+'</b><small>'+esc(perWk())+'</small></div></div>'
   +'<p class="pgnote">'+esc(t(msg))+'</p>'+adjustBtn(tr)+'</div>';}

/* ---- Body ---------------------------------------------------------------------- */
/* The goal weight (3.65; the reference's "Set goal"): the user's own figure, never one
   the app picks. Kept with the weight it was set at (goalW0), so the bar shows the way
   from there; the date is the trend's pace carried forward, at a month's precision,
   and only while the trend is heading to it. */
function goalRow(wc,tr){
  var p=S.profile||{},g=num(p.goalW);
  if(!(g>0))return wc?'<button class="pggoal-set" data-sheet="wgoal"><svg viewBox="0 0 24 24" aria-hidden="true">'+tabler("target")+'</svg>'
    +'<span>'+esc(t("Set a goal weight"))+'</span></button>':'';
  var cur=wc?wc.cur.weight:num(p.weight),left=r1(cur-g),g0=num(p.goalW0)||cur;
  var span=g0-g,done=span?Math.max(0,Math.min(1,(g0-cur)/span)):(Math.abs(left)<0.05?1:0);
  var reached=Math.abs(left)<0.25||(span>0&&cur<=g)||(span<0&&cur>=g);
  var eta="";
  if(!reached&&tr&&Math.abs(tr.perWk)>=0.05){
    var toward=(left>0&&tr.perWk<0)||(left<0&&tr.perWk>0);
    if(!toward)eta=t("The trend is moving away from it.");
    else{var wk=Math.abs(left)/Math.abs(tr.perWk);
      if(wk<=104)eta=t("At this pace, around {m}.").replace("{m}",dfmt(new Date(addDays(today(),Math.round(wk*7))+"T00:00:00"),{month:"long",year:"numeric"}));}}
  return '<button class="pggoal" data-sheet="wgoal" aria-label="'+esc(t("Goal weight")+" "+toDisp(g)+" "+wUnit())+'">'
   +'<span class="pggoal-h"><span>'+esc(t("Goal"))+' <b class="num">'+toDisp(g)+'</b> '+esc(wUnit())+'</span>'
   +'<span class="pggoal-l">'+(reached?esc(t("Reached")):'<b class="num">'+toDisp(Math.abs(left)).toFixed(1)+'</b> '+esc(wUnit()+" "+t("to go")))+'</span></span>'
   +'<span class="pgtrack pggoal-t" aria-hidden="true"><i style="width:'+Math.round((reached?1:done)*100)+'%"></i></span>'
   +(eta?'<span class="pggoal-e">'+esc(eta)+'</span>':'')+'</button>';}
/* The goal as the chart's level line, only when it sits near the line's own range: one
   far off would flatten the weeks into a stroke. */
function goalRef(sw){
  var g=num((S.profile||{}).goalW);if(!(g>0)||!sw.length)return null;
  var vs=sw.map(function(p){return p.v;}),mn=Math.min.apply(null,vs),mx=Math.max.apply(null,vs),pad=Math.max(2,(mx-mn));
  return g>=mn-pad&&g<=mx+pad?toDisp(g):null;}
/* The month's weigh-ins (3.65; the reference's 30-day grid, Bunyan's way): five weeks as
   a calendar, each day weighed filled, each week ticked once it holds the two weigh-ins
   the coach asks for (js/ui/checkin.js). Under it, what the trend still needs: one is
   read from four weigh-ins spanning two weeks of the last 28 days (js/engine/body.js). */
function weighCal(tr){
  var now=today(),on={},list=weighIns();
  if(!list.length)return "";
  list.forEach(function(b){on[b.date]=b.weight;});
  var from=addDays(now,-29),n30=0,n28=0,first28=null;
  list.forEach(function(b){if(b.date>=from&&b.date<=now)n30++;if(b.date>addDays(now,-28)&&b.date<=now){n28++;if(!first28)first28=b.date;}});
  var ws=weekStartOf(addDays(now,-28)),rows="";
  for(var w=0;w<5;w++){var cnt0=0,cells="",wend=addDays(ws,w*7+6);
    for(var d=0;d<7;d++){var iso=addDays(ws,w*7+d),x=on[iso];if(x)cnt0++;
      cells+='<span class="pgwg-c'+(x?' on':'')+(iso===now?' now':'')+(iso>now?' fut':'')+'"><span class="num">'+(+iso.slice(8,10))+'</span></span>';}
    var ok=cnt0>=2;
    rows+=cells+'<span class="pgwg-k'+(ok?' on':'')+(wend>now&&!ok?' fut':'')+'">'+(ok?'<svg viewBox="0 0 24 24">'+tabler("check")+'</svg>':'')+'</span>';}
  var need=tr?"":n28<4?fill2(t(4-n28===1?"One more weigh-in to read your trend.":"{n} more weigh-ins to read your trend."),4-n28)
    :t("Your trend reads once your weigh-ins span two weeks.");
  var hd=weekOrder().map(function(k){return '<span class="pgwg-d">'+esc(wdName(k))+'</span>';}).join("")+'<span class="pgwg-d"></span>';
  return lbl(t("Weigh-ins"),'<span class="pgwg-n"><b class="num">'+n30+'</b> '+esc(t("of the last 30 days"))+'</span>')
   +'<button class="pgcard pgwg" data-sheet="weigh" aria-label="'+esc(n30+" "+t("weigh-ins in the last 30 days")+(need?". "+need:""))+'">'
   +'<span class="pgwg-g" aria-hidden="true">'+hd+rows+'</span>'
   +'<span class="pgwg-s">'+(tr?'<svg viewBox="0 0 24 24" aria-hidden="true">'+tabler("check")+'</svg>'+esc(t("Enough weigh-ins to read your trend.")):esc(need))+'</span></button>';}
function fill2(s,n){return s.replace("{n}",n);}

function vBody(r){
  var h="",wc=weightChange(),tr=weightTrend();
  var tc=trendCard(true);
  h+='<div class="pgcard">';
  if(!wc)h+='<div class="pgstat-k">'+esc(t("Body weight"))+'</div>'+art("body",{cls:"pgbody-art"})
    +tooFew(t("No weigh-ins yet."));
  else{
    /* One rate everywhere (owner, 5 Nov: three different changes on one screen): the
       trend's, per week; until there is one, the change since the weigh-in a week or more before. */
    h+='<div class="pgwhead"><div><div class="pgstat-k">'+esc(t("Body weight"))+'</div>'
     +'<div class="pgbig w">'+cnt(toDisp(wc.cur.weight),1)+'<span>'+esc(wUnit())+'</span></div></div>'
     +'<div class="pgwd">'+(tr?'<span class="pgd">'+esc(sgn(tr.perWk)+" "+perWk())+'</span>'
       :wc.ref?'<span class="pgd">'+esc(sgn(wc.cur.weight-wc.ref.weight)+" "+wUnit()+" "+inDays(wc.days))+'</span>':'')+'</div></div>';
    var sw=smoothWeights(r);
    if(sw.length>=2){
      h+=lineChart(sw.map(function(p){return {d:p.d,v:toDisp(p.v)};}),{key:"body"+r,raw:sw.map(function(p){return toDisp(p.raw);}),
        ref:goalRef(sw),
        fmt:function(v){return t("Trend")+" "+v+" "+wUnit();},rawFmt:function(v){return t("Weighed")+" "+v;},
        aria:t("Body weight trend")+", "+toDisp(sw[0].v)+" → "+toDisp(sw[sw.length-1].v)+" "+wUnit()})
       +'<p class="pgnote pglegend"><span class="pglg-l" aria-hidden="true"></span>'+esc(t("Trend"))
       +' <span class="pglg-d" aria-hidden="true"></span>'+esc(t("Weigh-ins"))+'</p>';}
    else h+=tooFew(t("Not enough weigh-ins yet."));}
  h+=goalRow(wc,tr);
  h+='<button class="btn g" data-sheet="weigh">'+esc(t("Log weight"))+'</button></div>';
  h+=weighCal(tr);
  h+=changesCard();
  h+=lbl(t("Is it working?"))+(tc||noneCard(t("Needs two weeks of weigh-ins.")));

  var ms=measurements();
  h+=lbl(t("Measurements"),'<button class="pglink" data-sheet="measure">'+esc(t(ms.length?"Update":"Add"))+'</button>');
  h+=measFig(ms);

  var bf=bodyFat(),ibE=bf.src==="entered"?(S.body||[]).filter(function(b){return b.date===bf.date&&b.src==="inbody";})[0]:null;
  h+=lbl(t("Body composition"));
  h+='<div class="pgcard">';
  if(bf.bf==null){
    var need=bf.need.map(function(k){return t({height:"height",waist:"waist",neck:"neck",hips:"hips"}[k]);});
    /* What is missing, each a tap to where it is entered (owner, 21 Dec: no paragraphs). */
    h+='<p class="pgbf-k">'+esc(t("To estimate body fat, add"))+'</p><div class="pgbf-need">'
     +bf.need.map(function(k,i){return '<button class="btn d sm" data-sheet="'+(k==="height"?"set_you":"measure")+'"><span aria-hidden="true">+</span> '+esc(need[i])+'</button>';}).join("")+'</div>';
    void need;}
  else{
    var lean=bf.lean!=null?100-bf.bf:null;
    h+='<div class="pgcomp"><div><div class="pgstat-k">'+esc(t("Body fat"))+'</div>'
     +'<div class="pgcomp-v">'+bf.bf+'%</div></div>'
     +(bf.lean!=null?'<div class="pgcomp-e"><div class="pgstat-k">'+esc(t("Lean mass"))+'</div>'
       +'<div class="pgcomp-v">'+toDisp(bf.lean)+'<span>'+esc(wUnit())+'</span></div></div>':'')+'</div>'
     +(lean!=null?'<div class="pgtrack" role="img" aria-label="'+esc(t("Lean mass")+" "+r1(lean)+"%")+'"><i style="width:'+lean+'%"></i></div>':'')
     +'<p class="pgnote">'+esc(ibE?t("From your InBody test")+", "+dateStr(bf.date)+"."
       :bf.src==="entered"?t("The figure you entered")+", "+dateStr(bf.date)+"."
       :t("Estimated from your waist, neck and height (US Navy method), usually within 3–4 points of a lab measurement."))+'</p>';
    if(ibE)h+=[["smm","Skeletal muscle mass",1],["vfl","Visceral fat level"],["ibscore","InBody score"]].filter(function(f){return ibE[f[0]]!=null;})
      .map(function(f){return '<div class="pgm"><span>'+esc(t(f[1]))+'</span><b class="num">'+(f[2]?toDisp(ibE[f[0]])+' '+esc(wUnit()):ibE[f[0]])+'</b><span></span></div>';}).join("");}
  h+='<button class="btn g" data-sheet="inbody">'+esc(t("Add an InBody result"))+'</button></div>';

  var ph=photoList(function(){if(V.tab==="progress"&&V.ptab==="body")render();});
  h+=lbl(t("Progress photos"),ph&&ph.length>=2?'<button class="pglink" data-phcmp="1">'+esc(t("Compare"))+'</button>':'');
  if(ph===false)h+=noneCard(t("This browser will not store photos. Open Bunyan from the home screen or in Safari or Chrome."));
  else if(ph===null)h+='<div class="pgphotos"><div class="skel pgph-sk"></div></div>';
  else{
    var add='<label class="pgaddph'+(ph.length?' sm':'')+'">'
     +'<input type="file" accept="image/*" id="pg_photo" class="pgfile">'
     +'<span class="ico ico-camera" aria-hidden="true"></span><span>'+esc(t("Add photo"))+'</span></label>';
    if(!ph.length)h+=add;
    else h+='<div class="pgphotos">'+add+ph.map(function(p){
      return '<button class="pgph" data-photo="'+esc(p.id)+'" aria-label="'+esc(t("Progress photo")+", "+dateStr(p.d))+'">'
       +'<img src="'+p.url+'" alt="" width="'+(p.w||300)+'" height="'+(p.h||400)+'" decoding="async">'
       +'<span>'+esc(dateStr(p.d))+'</span></button>';}).join("")+'</div>';
    h+='<p class="pgnote">'+esc(t("Kept on this phone only. Backups do not include photos."))+'</p>';}
  return h;}

/* ---- Habits: eating, steps and cardio, which feed the rest ------------------------ */
function pace(minPerKm){var m=Math.floor(minPerKm),s=Math.round((minPerKm-m)*60);if(s===60){m++;s=0;}return m+":"+String(s).padStart(2,"0");}
/* A habit with nothing logged yet (owner, 21 Dec: the redesign): what it is, drawn, one
   line, and the way to start, in place of a dashed box or a lone button. */
function habitEmpty(ico,title,cta){
  return '<div class="pgcard pgnone2"><svg class="pgnone2-i" viewBox="0 0 24 24" aria-hidden="true">'+tabler(ico)+'</svg>'
   +'<p>'+esc(title)+'</p>'+(cta||'')+'</div>';}
function vHabits(r){
  /* Commitment, and the way to the board, first (owner, 17 Dec): js/ui/cloudsheets.js. */
  var h=habitsCommit()+challengeCard()+vNutrition(r,t("How you have been eating"));
  /* Steps, on the days they were logged, against the goal. */
  var g=S.goals||{},st=steps(r);
  h+=lbl(t("Steps"),'<span class="pgaside">'+esc(t(PAST[r]))+'</span>');
  if(!st.days.length)h+=habitEmpty("footsteps",t("No steps logged yet."),'<button class="btn g sm" data-sheet="steps">'+esc(t("Log steps"))+'</button>');
  else h+='<div class="pgcard"><div class="pgcard-h"><h3>'+esc(t("Daily average"))+'</h3>'
   +'<span class="pgcard-r"><b class="num">'+(st.days.length?fmtN(st.avg):"—")+'</b>'+(g.steps?'<small>'+esc(t("of"))+' '+fmtN(g.steps)+'</small>':'')+'</span></div>'
   +(st.days.length>=2?lineChart(st.days,{key:"steps"+r,ref:g.steps||null,fmt:function(v){return fmtN(v)+" "+t("steps");},
       aria:t("Steps")+", "+t("Daily average")+" "+fmtN(st.avg)})
     :tooFew(t("No steps logged yet.")))+'</div>';
  /* Cardio and sport: minutes a week against the 150 most guidance names, the distance,
     and the best running pace. */
  var cd=cardio(r);
  h+=lbl(t("Cardio & Sports"),'<span class="pgaside">'+esc(t(PAST[r]))+'</span>');
  if(!cd.min)h+=habitEmpty("run",t("No cardio or sport in this range."),'<button class="btn g sm" data-actsheet="1">'+esc(t("Log cardio or a sport"))+'</button>');
  else{h+='<div class="pgcard">';
    h+='<div class="pgstats3"><div><b class="num">'+fmtN(cd.min)+'</b><small>'+esc(t("min"))+'</small></div>'
     +(cd.km?'<div><b class="num">'+cd.km+'</b><small>km</small></div>':'')
     +(cd.best?'<div><b class="num">'+pace(cd.best.pace)+'</b><small>'+esc(t("best pace /km"))+'</small></div>':'')+'</div>';
    if(cd.weeks.length>=2)h+=capsChart(cd.weeks,{fmt:function(v){return fmtN(v)+" "+t("min");},aria:t("Cardio minutes a week")});
    h+='<p class="pgnote">'+esc(t("Minutes a week. 150 minutes of moderate activity a week is the common health guideline."))+'</p></div>';}
  return h;}

/* ---- sheets opened from Progress ------------------------------------------------- */
/* One lift's page: its figure, its trend to read with a finger, its records, its sessions. */
function vLiftSheet(name){
  var r=range(),f=liftFig(name,r),L=topLifts().filter(function(x){return x.name===name;})[0]||{};
  var h='<div class="se-top"><span class="se-k">'+esc(t(PAST[r]))+'</span><h2>'+esc(exName(name))+'</h2></div>';
  h+='<div class="pgcard"><div class="pgstat-k">'+esc(f.reps?t("Best reps"):t("Estimated 1RM"))+'</div>'
   +'<div class="pgbig">'+(f.reps?cnt(f.now):'≈'+cnt(est(f.now),est(f.now)%1?1:0))+'<span>'+esc(f.reps?t("reps"):wUnit())+'</span></div>';
  if(f.series.length>=2)h+=lineChart(f.series.map(function(p){return {d:p.d,v:f.reps?p.v:est(p.v)};}),{fill:true,key:"lift"+r+name,
    fmt:function(v){return f.reps?v+" "+t("reps"):"≈"+v+" "+wUnit();},aria:exName(name)});
  else h+=tooFew(t("Log this lift on two days in this range to see the trend."));
  h+=f.reps?'':'<p class="pgnote">'+esc(t("An estimate (Epley), from working sets of 12 reps or fewer."))+'</p>';
  h+='</div>';
  var recs=[];
  if(L.w)recs.push([t("Heaviest set"),fmtW(L.w)+" × "+L.reps,L.date]);
  if(L.br)recs.push([t("Most reps"),L.br+" "+t("reps"),L.bdate]);
  var full=f.reps?[]:e1rmSeries(name,0),bi=null;full.forEach(function(p){if(!bi||p.v>bi.v)bi=p;});
  if(bi)recs.push([t("Best estimate"),"≈"+est(bi.v)+" "+wUnit(),bi.d]);
  if(recs.length)h+=lbl(t("Records"))+'<div class="pgcard">'+recs.map(function(x){
    return '<div class="pgm"><span>'+esc(x[0])+'</span><b class="num">'+esc(x[1])+'</b><span class="pgm-d">'+esc(x[2]?dateStr(x[2]):"")+'</span></div>';}).join("")+'</div>';
  var hist=liftHistory(name,12);
  if(hist.length)h+=lbl(t("Sessions"))+'<div class="pgcard pghist">'+hist.map(function(x){
    return '<div class="pgm"><span>'+esc(dateStr(x.d))+'</span><b class="num">'+esc(x.sets.map(function(s){return (s.w?toDisp(s.w)+"×":"")+s.r;}).join("  "))+'</b><span></span></div>';}).join("")+'</div>';
  return h;}
/* The month, as a card to keep or send. */
function vRecapSheet(mo){
  var rc=monthRecap(mo),h='<div class="se-top"><span class="se-k">'+esc(t("Month in review"))+'</span><h2>'+esc(t("Your {m}").replace("{m}",monthName(mo)))+'</h2></div>';
  h+='<div class="pgrc" id="pgrc">'+art("mane",{cls:"pgrc-art",still:true})
   +'<div class="pgstats3"><div><b class="num">'+rc.workouts+'</b><small>'+esc(t("workouts"))+'</small></div>'
   +'<div><b class="num">'+fmtN(rc.sets)+'</b><small>'+esc(t("hard sets"))+'</small></div>'
   +'<div><b class="num">'+rc.prs+'</b><small>'+esc(t("records"))+'</small></div></div>';
  if(rc.lifts.length)h+='<div class="pgrc-l">'+rc.lifts.map(function(L){
    return '<div class="pgm"><span>'+esc(exName(L.name))+'</span><b class="num">≈'+est(L.from)+' → '+est(L.to)+' '+esc(wUnit())+'</b>'
     +'<span class="pgm-d"><span class="pgd'+(L.pct>0?' ok':'')+'">'+(L.pct>0?"+":L.pct<0?"−":"±")+Math.abs(Math.round(L.pct))+'%</span></span></div>';}).join("")+'</div>';
  var bw=[];
  if(rc.weight)bw.push([t("Weight trend"),toDisp(rc.weight.from)+" → "+toDisp(rc.weight.to)+" "+wUnit()]);
  if(rc.waist)bw.push([t("Waist"),r1(rc.waist.from)+" → "+r1(rc.waist.to)+" "+t("cm")]);
  if(rc.cardio)bw.push([t("Cardio & Sports"),fmtN(rc.cardio)+" "+t("min")+(rc.km?" · "+rc.km+" km":"")]);
  if(bw.length)h+='<div class="pgrc-l">'+bw.map(function(x){return '<div class="pgm"><span>'+esc(x[0])+'</span><b class="num">'+esc(x[1])+'</b><span></span></div>';}).join("")+'</div>';
  h+='</div><div class="cf-acts se-acts"><button class="btn" data-recapsave="'+mo+'">'+esc(t("Save as image"))+'</button></div>';
  return h;}
/* Two photos, one over the other, the slider showing more of one or the other; each
   with its date and the weight on the scale nearest it. */
function nearW(d){var b=null;(S.body||[]).forEach(function(x){if(num(x.weight)>0&&(!b||Math.abs(Date.parse(x.date)-Date.parse(d))<Math.abs(Date.parse(b.date)-Date.parse(d))))b=x;});return b;}
function vPhotoCompare(sd){
  var ph=photoList(function(){if(V.sheet==="phcmp")render();})||[];
  if(ph.length<2)return '<h2>'+esc(t("Compare"))+'</h2>'+tooFew(t("Add two photos to compare them."));
  var byD=ph.slice().sort(function(a,b){return a.d<b.d?-1:1;});
  var a=byD.filter(function(p){return p.id===sd.a;})[0]||byD[0],b=byD.filter(function(p){return p.id===sd.b;})[0]||byD[byD.length-1];
  var opt=function(sel,attr){return '<select class="pgcmp-s" data-'+attr+'="1" aria-label="'+esc(attr==="pca"?t("Before"):t("After"))+'">'+byD.map(function(p){
    return '<option value="'+esc(p.id)+'"'+(p.id===sel.id?' selected':'')+'>'+esc(dateStr(p.d))+'</option>';}).join("")+'</select>';};
  var cap=function(p){var w=nearW(p.d);return esc(dateStr(p.d))+(w?' · '+toDisp(w.weight)+' '+esc(wUnit()):'');};
  return '<div class="se-top"><span class="se-k">'+esc(t("Progress photos"))+'</span><h2>'+esc(t("Compare"))+'</h2></div>'
   +'<div class="pgcmp" id="pgcmp"><img src="'+a.url+'" alt="'+esc(t("Before"))+'"><img class="pgcmp-b" id="pgcmpb" src="'+b.url+'" alt="'+esc(t("After"))+'" style="clip-path:inset(0 0 0 50%)">'
   +'<i class="pgcmp-line" id="pgcmpl" style="left:50%" aria-hidden="true"></i></div>'
   +'<input type="range" id="pgcmpr" class="pgcmp-r" min="0" max="100" value="50" aria-label="'+esc(t("Before and after"))+'">'
   +'<div class="pgcmp-c"><div>'+opt(a,"pca")+'<small>'+cap(a)+'</small></div><div>'+opt(b,"pcb")+'<small>'+cap(b)+'</small></div></div>';}

/* ---- Nutrition ----------------------------------------------------------------- */
function macroTile(name,avg,goal,cls){
  var p=goal?Math.min(100,avg/goal*100):0;
  return '<div class="pgmac"><div class="pgmac-k">'+esc(name)+'</div>'
   +'<div class="pgmac-v">'+fmtN(avg)+tu("g")+'</div>'
   +'<div class="pgmac-s">'+esc(t("of"))+' '+fmtN(goal)+tu("g")+'</div>'
   +'<div class="pgtrack sm '+cls+'" aria-hidden="true"><i style="width:'+p+'%"></i></div></div>';}
function ringSvg(pct){
  var R=20,C=2*Math.PI*R,f=Math.max(0,Math.min(1,pct/100));
  return '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="'+R+'" class="pgring-t"/>'
   +'<circle cx="24" cy="24" r="'+R+'" class="pgring-v" stroke-dasharray="'+(f*C).toFixed(1)+' '+C.toFixed(1)+'"'
   +' transform="rotate(-90 24 24)"/></svg>';}

/* head: the section's own name, in place of "Calorie trend", where it opens a section. */
function vNutrition(r,head){
  var g=S.goals||{},n=nutrition(r),h="";
  var tol=Math.round(TOL*100);
  h+=lbl(head||t("Calorie trend"),'<span class="pgaside">'+esc(t("today not counted"))+'</span>');
  if(!n.count){
    h+=habitEmpty("tools-kitchen-2",t("No finished days logged in this range"),'<button class="btn g sm" data-tab="food">'+esc(t("Log food"))+'</button>');
  }else{
    var pts=n.days.map(function(x){return {d:x.d,v:x.kcal};});
    h+='<div class="pgcard"><div class="pgcard-h"><h3>'+esc(t("Daily calories"))+'</h3>'
     +'<span>'+esc(t("Target"))+': '+fmtN(g.kcal)+tu(" kcal")+'</span></div>'
     +(pts.length>=2?lineChart(pts,{ref:g.kcal,aria:t("Daily calories")+", "+t("Target")+" "+g.kcal})
       :tooFew(t("One day logged so far")+": "+fmtN(pts[0].v)+tu(" kcal")+"."))
     +'<p class="pgnote">'+esc(t("Average"))+' '+fmtN(n.avg.kcal)+tu(" kcal")+' · '+n.count+' '
       +esc(t(n.count===1?"day logged":"days logged"))+'</p></div>';

    h+=lbl(t("Macro averages"));
    h+='<div class="pgmacs">'+macroTile(t("Protein"),n.avg.p,g.p,"p")
     +macroTile(t("Carbs"),n.avg.c,g.c,"c")+macroTile(t("Fat"),n.avg.f,g.f,"f")+'</div>';

    h+=lbl(t("Adherence"));
    h+='<div class="pgcard pgadh"><div><div class="pgbig a">'+n.adherence+'%</div>'
     +'<div class="pgsub">'+esc(t("Days within {n}% of all three macro targets").replace("{n}",tol))+'</div>'
     +'<div class="pgnote">'+n.met+' '+esc(t("of"))+' '+n.count+' '+esc(t(n.count===1?"day logged":"days logged"))+'</div></div>'
     +'<div class="pgring">'+ringSvg(n.adherence)+'</div></div>';}

  var sk=streaks();
  h+=lbl(t("Consistency streaks"));
  h+='<div class="pgcard pgrows"><div class="pgm tall"><span>'+esc(t("Protein target met"))
   +'<small>'+esc(t("at least")+" "+(100-tol)+"% "+t("of")+" "+fmtN(g.p)+tu("g")+"")+'</small></span>'
   +'<b class="acc">'+sk.protein+' '+esc(t(sk.protein===1?"day":"days"))+'</b></div>'
   +'<div class="pgm tall"><span>'+esc(t("Calorie goal adhered"))
   +'<small>'+esc(t("within")+" "+tol+"% "+t("of")+" "+fmtN(g.kcal)+tu(" kcal")+"")+'</small></span>'
   +'<b class="acc">'+sk.kcal+' '+esc(t(sk.kcal===1?"day":"days"))+'</b></div></div>';
  return h;}

export {adjustBy, est, lineChart, ptabBody, ptabNow, trendCard, vLiftSheet, vNutrition, vPhotoCompare, vProgress, vRecapSheet};
