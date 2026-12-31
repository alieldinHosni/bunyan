/* Bunyan — the pages behind Profile's round buttons (5.08; it was the Progress tab)
   Owner, 28 Dec: "not everything in progress pages is actually useful, so this part needs a restructure, not just redesign".
   Four tabs of some twenty cards became three pages, each one question, and the awards:
     Strength  are my lifts going up, and where does my training go
     Body      the weight against the goal, photos, measurements, body fat
     Eating    what I eat on average, and how often I reach my protein
     Awards    stars, this month's challenges, the months
   Training and Food show today and this week, these the long run: nothing here is said there too. The muscles' recovery
   and this week's sets went to My program (musclesCard), cardio and past workouts to History, steps to their own sheet.
   Every figure is computed in js/engine/stats.js from what was logged. Where one has no source, it is left out or says what
   is missing. */
import {simple, usesFood, usesTrain} from "../../engine/feat.js";
import {roadLine} from "../road.js";
import {habitsCommit} from "../cloudsheets.js";
import {t, tm, tu} from "../../i18n/dict.js";
import {empty, muscleOf, thumb} from "../../data/exercises.js";
import {exName, planName} from "../../i18n/exnames.js";
import {cardioWeek} from "../../engine/cardio.js";
import {rateOf, weeklyVolume, bodyFat, daysBetween, e1rmSeries, liftHalf, liftProgress, measurements, nutrition, overview, strengthIndex, TOL, topLifts, weighIns, weightChange, cardio, challenges, liftHistory, milestones, monthRecap, repsOnly, repsSeries, smoothWeights, steps, weeklySetsAvg} from "../../engine/stats.js";
import {goalTrend} from "../../engine/forecast.js";
import {foodName} from "../../engine/nutrition.js";
import {CUR, ensureSessionIds, S} from "../../state.js";
import {fmtW, inLb, toDisp, wUnit} from "../../units.js";
import {dfmt, esc, fmtN, num, pretty, r1, shortd, today} from "../../util.js";
import {inDays, seg, V} from "../view.js";
import {art} from "../art.js";
import {glyph} from "../glyphs.js";
import {tabler} from "../../data/tabler.js";
import {bodySvg, bodyView, figureIs} from "../../data/bodymap.js";
import {backArrow} from "../nav.js";
import {weekOrder, weekStart} from "../../engine/schedule.js";
import {lastWork, muscleStatus, nextWorkout} from "../../engine/recovery.js";
import {split} from "../../state.js";
import {trendSays, trendWord} from "../facts.js";
import {photoList} from "../photos.js";
import {render} from "../render.js";
import {goBtn, macros} from "../plate.js";
import {actIcon, isActivity} from "../../data/activities.js";

/* ---- shared pieces ----------------------------------------------------------- */
var RANGES=[[30,"1 month"],[90,"3 months"],[365,"1 year"]];
var PAST={7:"Past 7 days",30:"Past 30 days",90:"Past 90 days",180:"Past 6 months",365:"Past year"};
function range(){var r=+V.range;return r===30||r===365?r:90;}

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
/* The same on the female figure (js/data/bodyfemale.js). */
var MEAS_F={neck:[282,"e",346,384,262],chest:[380,"e",266,464,470],arms:[430,"s",208,258,404],waist:[545,"s",290,440,600],
  hips:[640,"e",252,478,680],thighs:[775,"s",246,342,830],calves:[1125,"s",276,352,1090]};
var MEAS_VB=[60,40,604,1380];
function measFig(ms){
  var by={};ms.forEach(function(m){by[m.k]=m;});
  var lines="",labs="";
  var AT=figureIs()==="f"?MEAS_F:MEAS_AT;
  Object.keys(AT).forEach(function(k){var a=AT[k],m=by[k],y=a[0];
    lines+='<path class="'+(m?'on':'')+'" d="M'+a[2]+' '+y+'Q'+((a[2]+a[3])/2)+' '+(y+18)+' '+a[3]+' '+y+'"/>';
    var nm=({neck:"Neck",chest:"Chest",arms:"Arms",waist:"Waist",hips:"Hips",thighs:"Thighs",calves:"Calves"})[k];
    labs+='<span class="pgmf-l '+a[1]+(m?' on':'')+'" style="top:'+((a[4]-MEAS_VB[1])/MEAS_VB[3]*100).toFixed(1)+'%"><i>'+esc(t(nm))+'</i>'
     +'<b class="num">'+(m?r1(m.v).toFixed(1):'\u2014')+'</b>'
     +(m&&m.delta?'<small dir="ltr">'+delta(m.delta,true,m.good,"")+'</small>':'')+'</span>';});
  var fig=bodyView({},"f","","","pgmf-b").replace('viewBox="0 0 724 1448"','viewBox="'+MEAS_VB.join(" ")+'"')
    .replace(/<\/svg>$/,'<g class="pgmf-t">'+lines+'</g></svg>');
  return '<button class="pgmf" data-sheet="measure" aria-label="'+esc(t(ms.length?"Update":"Add")+" · "+t("Measurements"))+'">'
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
  var h='<div class="phead mid" data-k="phead-history">'+(backArrow()||'<span></span>')+'<h1 class="phead-t">'+esc(t("History"))+'</h1><span class="phead-acts"></span></div>'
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
  if(!list.length)return h+artEmpty("calendar",t("No workouts this month"),t("Train and each session lands on its day here."),"")+cardioPast();
  h+=lbl(t("Workouts"),'<span class="pgaside">'+list.length+'</span>');
  list.forEach(function(s){
    var n=s.entries.filter(function(e){return (e.sets||[]).length;}).length;
    var mins=s.activeMs>0?Math.round(s.activeMs/60000):null;
    h+='<button class="pgrow pgrow2" data-sessview="'+esc(s.id)+'" aria-label="'+esc(t("View workout")+": "+(planName(s.dayName)||t("Workout")))+'">'+sessFig(s)+'<span class="pgrow-t">'
     +'<span class="pgrow-n"><span>'+esc(planName(s.dayName)||t("Workout"))+'</span></span>'
     +'<span class="pgrow-s">'+(mins!=null?mins+' '+esc(t("min"))+' · ':'')+n+' '+esc(t(n===1?"exercise":"exercises"))+'</span></span>'
     +'<span class="pgrow-e">'+esc(shortd(s.date))+'</span>'
     +'<span class="ico ico-chev" aria-hidden="true"></span></button>';});
  return h+cardioPast();}

/* The pages, and what each says large at its top. */
/* Said after the rate, so in its own words. */
var PACE={ok:"right on pace",slow:"slower than your goal asks",fast:"faster than your goal asks",ahead:"ahead of your goal"};
var DOORS={strength:"Strength",body:"Body",eating:"Eating",awards:"Awards"};
function doorOf(){var d=V.ptab==="habits"?"eating":V.ptab;return DOORS[d]&&(d!=="strength"||usesTrain())&&(d!=="eating"||usesFood())?d:null;}
function big(v,unit,sub,cls){return '<div class="pv-big'+(cls?' '+cls:'')+'"><b class="num" dir="ltr">'+v+'</b>'+(unit?'<span>'+esc(unit)+'</span>':'')+'</div><p class="pv-sub">'+sub+'</p>';}
function rangeSeg(){return seg({items:RANGES.map(function(x){return [x[0],t(x[1]),t(PAST[x[0]])];}),value:range(),attr:"range",cls:"pgrange",label:t("Time range"),key:"pgrange"});}
function vDoor(){
  var d=doorOf(),r=range(),b=d==="strength"?vStrength(r):d==="body"?vBody(r):d==="eating"?vEating(r):vAwards();
  return '<div class="phead mid" data-k="phead-'+d+'">'+(backArrow()||'<span></span>')+'<h1 class="phead-t">'+esc(t(DOORS[d]))+'</h1><span class="phead-acts"></span></div>'
   +b.top+(b.range?rangeSeg():'')+'<div class="calm pv-door" data-k="door-'+d+'">'+panels(b.h)+'</div>';}
/* Each subject on a panel of its own, its name at the top (owner, 26 Dec: "I see all parts
   mixed together, I can't seem to understand the page easily"). A subject begins at its
   heading (lbl), or where SEC marks one that has none. */
var SEC="<!--sec-->";
function panels(h){
  return h.split(/(?=<div class="pglbl">|<!--sec-->)/).map(function(x){x=x.replace(SEC,"");
    return x?/^<div class="empty/.test(x)?x:'<section class="pnl">'+x+'</section>':"";}).join("");}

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
  var R=recov(),open=!!(V.fold&&V.fold.pgrc),nx=R.next;
  var rec=R.all.filter(function(x){return x.st==="rec";}).sort(function(a,b){return a.pct-b.pct;}),idle=R.all.filter(function(x){return x.st==="idle";});
  var last=R.all.reduce(function(a,x){return x.w&&x.w.d>a?x.w.d:a;},""),off=last?agoDays(last):null,h1,sub="";
  var nm=nx?planName(nx.day.name):"";
  if(off==null){h1=t("Nothing logged yet");sub=t("Log a workout and each muscle's recovery shows here.");}
  else if(nx&&nx.soon){h1=t("{d} is too soon for {w}").replace("{d}",dayWord(nx.date)).replace("{w}",nm);h1=h1.charAt(0).toUpperCase()+h1.slice(1);
    sub=t("{m}: still recovering.").replace("{m}",mList(nx.tired.slice(0,4)));}
  else if(off>=IDLE){h1=t("Rested, and ready to go again");sub=t("{n} days since your last workout.").replace("{n}",off)+(nx?" "+t("{w} is next, {d}.").replace("{w}",nm).replace("{d}",dayWord(nx.date)):"");}
  else if(nx){h1=t("Ready for {w}").replace("{w}",nm);var w=dayWord(nx.date);sub=w.charAt(0).toUpperCase()+w.slice(1)+(nx.ready<100?" · "+t("≈{p}% ready").replace("{p}",nx.ready):"")+(nx.tired.length||nx.ready<100?" · "+t("not every muscle is fully back, but it has had its day of rest"):"");}
  else h1=t(rec.length?"{n} muscles recovering":"Every muscle is ready").replace("{n}",rec.length);
  var h='<div class="pgrc"><div class="pgrc-h"><b class="pgrc-t1">'+esc(h1)+'</b>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div>'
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

/* Where the sets went over the range, muscle by muscle, as a web: a balanced program is round. */

/* ---- Overview: is the goal moving, this week, the range's highlights ------------- */
/* The road to an answer (owner, 21 Dec: the redesign): the trend needs four weigh-ins over
   at least two weeks (engine/body.js weightTrendOf), so the last fourteen days are drawn
   as dots, filled on a day weighed, with how many of the four there are. */
function weighRoad(){
  var now=today(),seen={};(S.body||[]).forEach(function(b){if(num(b.weight)>0)seen[b.date]=1;});
  var d0=Date.parse(now+"T00:00:00Z"),dots="",n=0;
  for(var i=13;i>=0;i--){var iso=new Date(d0-i*864e5).toISOString().slice(0,10),on=!!seen[iso];if(on)n++;
    dots+='<i class="'+(on?'on':'')+(i===0?' now':'')+'"></i>';}
  /* Four, but not two weeks apart yet (weightTrendOf: within 28 days of the last): the day that will do, not "4 of 4"
     beside "once there are four" (owner's phone, 29 Dec). */
  var l=weighIns().map(function(b){return b.date;}).sort(),end=l[l.length-1],near=l.filter(function(d){return (Date.parse(end)-Date.parse(d))/864e5<=28;}),k=Math.min(4,near.length),
    day=k>=4?new Date(Date.parse(near[0]+"T00:00:00Z")+14*864e5).toISOString().slice(0,10):"";if(day&&day<now)day=now;
  return '<div class="pgroad"><div class="pgroad-d" role="img" aria-label="'+esc(t("Weigh-ins in the last two weeks")+": "+n)+'">'+dots+'</div>'
   +'<p class="pgroad-t">'+(day?esc(t("Weigh in on {d} or later and your trend shows.")).replace("{d}",esc(dateStr(day))):'<b class="num">'+k+'</b> '+esc(t("of 4 weigh-ins: the answer comes once there are four, over two weeks.")))+'</p></div>';}
/* What moved in the range, said in words, one line each, only where there is a figure. */
/* Each highlight drawn as what it counts, over the range (3.60): the week-by-week bars
   behind a count, the line behind a lift's change. Weeks end today, oldest first. */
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
  h+='<div class="pgms">'+got.map(function(m,i){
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

/* The month as a calendar (owner, 19 Dec, from the screens of another app he showed):
   the days trained filled, today ringed, and beside each week whether it was kept (as
   many workouts as the plan has days), the run of weeks kept below. ‹ › step back
   through the months trained and forward to this one; the card alone changes. */
function moShift(mo,k){var y=+mo.slice(0,4),m=+mo.slice(5,7)-1+k;y+=Math.floor(m/12);m=(m%12+12)%12;return y+"-"+String(m+1).padStart(2,"0");}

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
   +'<div class="pgch" data-k="pgch">'
   +row("strength",ch.month,t("Lift {n} in {m}").replace("{m}",mname),t("Weight × reps, every working set this month"))
   +row("flame",ch.session,t("Lift {n} in one workout"),ch.session.date?t("Your best this month: {d}").replace("{d}",dateStr(ch.session.date)):t("Your best single workout this month"))
   +'</div>';}

/* The scale over set spans: 3, 7, 14, 30 and 90 days, and since the first weigh-in. A
   span with no weigh-in that far back says so instead of showing a 0. */

/* What a workout was, in a circle: the sport's own mark, or the muscles it worked, on the
   side and the half of the body where most of them are. */
function sport(s){return s.entries.length>0&&s.entries.every(function(e){return isActivity(e.name);});}
function sessFig(s){
  if(sport(s))return '<span class="pgrow-f" aria-hidden="true">'+actIcon(s.entries[0].name,26)+'</span>';
  var c={},mx=0,by={};s.entries.forEach(function(e){var k=(e.sets||[]).filter(function(x){return !x.wu;}).length;if(k&&RFRAME[e.muscle])mx=Math.max(mx,c[e.muscle]=(c[e.muscle]||0)+k);});
  if(!mx)return '<span class="pgrow-f" aria-hidden="true">'+actIcon("",26)+'</span>';
  Object.keys(c).forEach(function(m){var k=RFRAME[m].join();by[k]=(by[k]||0)+c[m];c[m]=c[m]>=mx*.6?"p":"s";});
  var f=Object.keys(by).sort(function(a,b){return by[b]-by[a];})[0].split(",");
  return '<span class="pgrow-f" aria-hidden="true">'+bodyView(c,f[0],f[1],"","pgrow-b")+'</span>';}

/* ---- Strength: the lifts, each opening its own page; the muscles this week -------- */
/* All / Upper / Lower, the frame's filter (drawn beside the range by vProgress). */
function halfSeg(){
  return seg({items:[["all",t("All"),t("Whole body"),SEGI.all],["upper",t("Upper"),t("Upper body"),SEGI.upper],
    ["lower",t("Lower"),t("Lower body"),SEGI.lower]],value:V.phalf||"all",attr:"phalf",row:true,
    cls:"pghalf",label:t("Body part"),key:"pghalf"});}
/* A lift's figure for the range: its estimated max, or its best reps where it moves the
   body unloaded. {now, unit, pct or reps change, series} */
function liftFig(name,r){
  if(repsOnly(name,r)){var rs=repsSeries(name,r),all=repsSeries(name,0);
    return {reps:true,now:all.length?all[all.length-1].v:0,dv:rs.length>=2?rs[rs.length-1].v-rs[0].v:null,series:rs};}
  var lp=liftProgress(name,r),full=e1rmSeries(name,0);
  return {reps:false,now:full.length?full[full.length-1].v:0,pct:lp.pct,series:lp.series};}
/* ---- Strength -------------------------------------------------------------------- */
function vStrength(r){
  var all=topLifts();
  if(!all.length)return {top:"",h:artEmpty("barbell",t("No strength history"),
    t("Log the same lift twice and Bunyan starts plotting your estimated one-rep max."),
    '<button class="btn" data-go="train">'+t("Start a workout")+'</button>')};
  var half=V.phalf||"all",lifts=half==="all"?all:all.filter(function(L){return liftHalf(L.name)===half;});
  /* One line on the whole: the most-trained lifts' estimates across the range. */
  var si=strengthIndex(r),top="";
  if(si.pct!=null){var up=si.pct>=0.5,down=si.pct<=-0.5,pc=Math.abs(Math.round(si.pct));
    top=big((up?"+":down?"\u2212":"\u00b1")+pc+"%","",esc(t(down?"your main lifts: a lighter stretch can be the point":"your main lifts, by estimated max")),up?"ok":"");}
  var h=lbl(t("Your lifts"),'<span class="pgaside">'+esc(t("Estimated max"))+'</span>')+(all.length>4?'<div class="pgfilt">'+halfSeg()+'</div>':'');
  if(!lifts.length)h+=noneCard(t("Nothing logged for this half of the body yet."));
  var shown=V.pall?lifts:lifts.slice(0,5);
  h+='<div class="pglifts">'+shown.map(function(L){
    var f=liftFig(L.name,r),pr=L.date&&L.date>=win(r).from;
    var val=f.reps?f.now+'<small>'+esc(t("reps"))+'</small>':(f.now?'≈'+est(f.now)+'<small>'+esc(wUnit())+'</small>':esc(tm(muscleOf(L.name)||"")));
    var chg=f.reps?(f.dv!=null?(f.dv>0?"+":f.dv<0?"\u2212":"\u00b1")+Math.abs(f.dv):"—"):(f.pct!=null?(f.pct>0?"+":f.pct<0?"−":"±")+Math.abs(Math.round(f.pct))+"%":"—");
    var good=f.reps?f.dv>0:f.pct>0;
    return '<button class="pgex" data-lift="'+esc(L.name)+'" aria-label="'+esc(exName(L.name)+", "+(f.reps?f.now+" "+t("reps"):t("estimated max")+" "+est(f.now)+" "+wUnit())+", "+chg)+'">'
     +thumb(L.name,56)
     +'<span class="pgex-t"><span class="pgex-n">'+esc(exName(L.name))+'</span>'
     +'<span class="pgex-s">'+val+(pr?' <b class="pgbadge">'+esc(t("PR"))+'</b>':'')+'</span></span>'
     +spark(f.series.map(function(p){return p.v;}),good)
     +(chg==="—"?'':'<span class="pgex-p'+(good?' ok':'')+'">'+esc(chg)+'</span>')+'</button>';}).join("")+'</div>';
  if(lifts.length>5)h+='<button class="btn g" data-pall="1">'+esc(V.pall?t("Show fewer"):t("Show all")+" "+lifts.length)+'</button>';
  /* Where the training goes over the range: hard sets a week, muscle by muscle, the most first. */
  var avg=weeklySetsAvg(r),rows=weeklyVolume().rows.map(function(x){return {g:x.g,n:avg[x.g]||0};}).sort(function(a,b){return b.n-a.n;}),mx=rows.length?rows[0].n:0;
  if(mx>0){var lit={};rows.forEach(function(x){lit[x.g]=x.n/mx;});
    h+=lbl(t("Where your training goes"),'<span class="pgaside">'+esc(t("sets a week"))+'</span>')
     +'<div class="pgbody">'+bodySvg(lit,"","wkmap")+'</div><div class="pv-bars">'+rows.map(function(x){
       return '<div class="pv-bar" aria-label="'+esc(tm(x.g).trim()+": "+t("{n} sets a week").replace("{n}",x.n))+'"><span>'+esc(tm(x.g).trim())+'</span><div class="bar" aria-hidden="true"><i style="width:'+Math.round(x.n/mx*100)+'%"></i></div><b class="num">'+x.n+'</b></div>';}).join("")+'</div>';}
  return {top:top,range:true,h:h};}
/* This week's sets against the plan's target, for My program (musclesCard). */
function setsWeek(){
  var wv=weeklyVolume(),lit={};wv.rows.forEach(function(x){lit[x.g]=Math.min(1,x.sets/wv.target);});
  return '<div class="pgbody">'+bodySvg(lit,"","wkmap")+'</div><div class="pv-bars">'+wv.rows.map(function(x){
    return '<div class="pv-bar'+(x.sets>=wv.target?' ok':'')+'" aria-label="'+esc(tm(x.g).trim()+": "+x.sets+" "+t("of")+" "+wv.target+" "+t("sets"))+'"><span>'+esc(tm(x.g).trim())+'</span><div class="bar" aria-hidden="true"><i style="width:'+Math.min(100,x.sets/wv.target*100)+'%"></i></div><b class="num">'+x.sets+'/'+wv.target+'</b></div>';}).join("")+'</div>';}
/* The muscles, on Training's My program (5.08): which are back, and what they have had this week. */
function musclesCard(){
  /* Simple mode: what was done, not what the coach's model makes of it. */
  var plain=simple(),w=plain||V.pmus==="sets";
  return '<section class="pnl" data-k="pmus">'+lbl(t("Your muscles"),plain?'<span class="pgaside">'+esc(t("Sets this week"))+'</span>':"")
   +(plain?"":seg({items:[["rec",t("Ready to train")],["sets",t("Sets this week")]],value:w?"sets":"rec",attr:"pmus",cls:"pv-mus",label:t("Your muscles"),key:"pmus"}))
   +(w?setsWeek():recoveryCard())+'</section>';}

/* ---- Body ------------------------------------------------------------------------ */
/* The step the trend's advice names, ready to apply: the middle of the book's 100–200 kcal, on or off carbohydrate,
   protein and fat unchanged (as the weekly check-in does). */
var ADJ={lose:{slow:-150,fast:150},gain:{slow:150,fast:-150,wrong:200},hold:{down:100,up:-100}};
/* Behind on the road, Coach's card offers the changes it has worked out: one place, one answer. */
function adjustBy(tr){return tr&&!(tr.road&&tr.status!=="fast")&&(ADJ[tr.kind]||{})[tr.status]||0;}
function adjustBtn(tr){
  var by=adjustBy(tr),k=num((S.goals||{}).kcal);
  if(!by||!k||!usesFood()||simple())return "";
  return '<button class="btn g pgadj" data-tradj="'+by+'">'+esc(t("Apply: {k} kcal a day").replace("{k}",fmtN(k+by)))+'</button>';}
/* bare: without its own heading, for a screen that heads it in its own style. */
function trendCard(bare){
  var tr=goalTrend();
  if(!tr)return "";
  var key=tr.kind,msg=trendSays(tr);
  var good=tr.status==="ok"||tr.status==="ahead";
  return (bare?'':lbl(t("Trend against your goal")))
   +'<div class="pgtrend'+(good?' ok':'')+'"><div class="pgtrend-r"><div><div class="pgstat-k">'
   +esc(t("Last"))+' '+tr.weeks+' '+esc(t(tr.weeks===1?"week":"weeks"))+'</div>'
   +'<div class="pgbig">'+esc(sgn(tr.perWk))+'<span>'+esc(perWk())+'</span></div></div>'
   +'<div class="pgtrend-g"><div class="pgstat-k">'+esc(t("Goal"))+'</div><b>'
   +esc(tr.road?sgn(tr.plan):key==="hold"?"±"+toDisp(Math.abs(tr.hi))
      :sgn(key==="lose"?tr.hi:tr.lo)+" "+t("to")+" "+sgn(key==="lose"?tr.lo:tr.hi))+'</b><small>'+esc(perWk())+'</small></div></div>'
   +(usesFood()?'<p class="pgnote">'+esc(t(msg))+'</p>':'')+adjustBtn(tr)+'</div>';}

/* ---- Body ---------------------------------------------------------------------- */
/* The goal weight (3.65; the reference's "Set goal"): the user's own figure, never one
   the app picks. Kept with the weight it was set at (goalW0), so the bar shows the way
   from there; the date under it is the coach's road (js/engine/forecast.js). */
function goalRow(wc,tr){
  var p=S.profile||{},g=num(p.goalW);
  if(!(g>0))return wc?'<button class="pggoal-set" data-sheet="wgoal"><svg viewBox="0 0 24 24" aria-hidden="true">'+tabler("target")+'</svg>'
    +'<span>'+esc(t("Set a goal weight"))+'</span></button>':'';
  var cur=wc?wc.cur.weight:num(p.weight),left=r1(cur-g),g0=num(p.goalW0)||cur;
  var span=g0-g,done=span?Math.max(0,Math.min(1,(g0-cur)/span)):(Math.abs(left)<0.05?1:0);
  var reached=Math.abs(left)<0.25||(span>0&&cur<=g)||(span<0&&cur>=g);
  var eta="";
  /* The one forecast the coach's road is drawn from (ui/road.js, 3.81). */
  if(!reached&&usesFood())eta=roadLine();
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
function fill2(s,n){return s.replace("{n}",n);}

/* One line until it is opened; which are open is kept while the app is (V.pgo, set as they toggle). */
function fold(id,name,val,body){
  return '<details class="pgfold" data-k="pgf:'+id+'" data-pgf="'+id+'"'+((V.pgo||{})[CUR+id]?' open':'')+'><summary><span class="pgfold-n">'+esc(name)+'</span>'+(val?'<span class="pgfold-v">'+val+'</span>':'')
   +'<span class="ico ico-chev" aria-hidden="true"></span></summary><div class="pgfold-b">'+body+'</div></details>';}
if(typeof document!=="undefined"&&document.addEventListener)document.addEventListener("toggle",function(e){var i=e.target&&e.target.dataset&&e.target.dataset.pgf;if(i&&e.target.closest("#app"))(V.pgo=V.pgo||{})[CUR+i]=e.target.open;},true);
function vBody(r){
  var wc=weightChange(),tr=goalTrend(),top="",h='<!--sec--><div class="pghero'+(tr?' '+tr.status:'')+'">';
  if(!wc)h+=art("body",{cls:"pgbody-art"})+tooFew(t("No weigh-ins yet."));
  else{
    /* One rate everywhere (owner, 5 Nov): the trend's, a week; until there is one, the change since a week or more before. */
    top=big(cnt(toDisp(wc.cur.weight),1),wUnit(),tr?'<b><bdi class="num" dir="ltr">'+esc(sgn(tr.perWk))+'</bdi> '+esc(perWk())+'</b> · '+esc(t(simple()?"in the last weeks":PACE[tr.status]||trendWord(tr)))
      :wc.ref?'<b><bdi class="num" dir="ltr">'+esc(sgn(wc.cur.weight-wc.ref.weight))+'</bdi> '+esc(wUnit())+'</b> '+esc(inDays(wc.days)):esc(dateStr(wc.cur.date)));
    var sw=smoothWeights(r);
    if(sw.length>=2){
      /* The goal's lane (3.60): the pace the goal asks for, from where the trend is measured, so the line is seen in it or out of it. */
      var lane=null;
      if(tr){var bf=-1,last=sw[sw.length-1].d,key=tr.kind;
        for(var bi=0;bi<sw.length;bi++)if((Date.parse(last)-Date.parse(sw[bi].d))/864e5<=tr.weeks*7){bf=bi;break;}
        lane=bf>=0&&bf<sw.length-1?{from:bf,lo:toDisp(key==="hold"?-Math.abs(tr.hi):tr.lo),hi:toDisp(key==="hold"?Math.abs(tr.hi):tr.hi)}:null;
        if(lane&&lane.lo>lane.hi){var sw2=lane.lo;lane.lo=lane.hi;lane.hi=sw2;}}
      h+=lineChart(sw.map(function(p){return {d:p.d,v:toDisp(p.v)};}),{key:"body"+r,band:lane,raw:sw.map(function(p){return toDisp(p.raw);}),ref:goalRef(sw),
        fmt:function(v){return t("Trend")+" "+v+" "+wUnit();},rawFmt:function(v){return t("Weighed")+" "+v;},
        aria:t("Body weight trend")+", "+toDisp(sw[0].v)+" → "+toDisp(sw[sw.length-1].v)+" "+wUnit()});
      if(lane)h+='<p class="pglane"><i aria-hidden="true"></i>'+esc(t("The lane: your goal's pace"))+'</p>';}
    if(!tr)h+=weighRoad();
    else if(!simple()&&usesFood()&&tr.status!=="ok"&&tr.status!=="ahead")h+='<p class="pgnote">'+esc(t(trendSays(tr)))+'</p>'+adjustBtn(tr);}
  h+=goalRow(wc,tr)+goBtn('data-sheet="weigh"',esc(t("Log weight")),"plus")+'</div>';
  if(wc)h+='<button class="pv-more" data-sheet="weighins"><span>'+esc(t("All weigh-ins"))+'</span><b class="num">'+weighIns().length+'</b><span class="ico ico-chev" aria-hidden="true"></span></button>';

  var ms=measurements();
  /* The three lesser parts are a line each, with its figure, opened in place (owner's yes, 29 Dec: the page was two and a half screens). */
  var ws=ms.filter(function(m){return m.k==="waist";})[0]||ms[0];
  h+='<!--sec--><div class="pgfolds">'+fold("meas",t("Measurements"),ws?t({neck:"Neck",chest:"Chest",arms:"Arms",waist:"Waist",hips:"Hips",thighs:"Thighs",calves:"Calves"}[ws.k])+' <span class="num">'+r1(ws.v)+'</span> '+esc(t("cm")):esc(t("Add")),
    measFig(ms)+'<button class="btn g" data-sheet="measure">'+esc(t(ms.length?"Update":"Add"))+'</button>');

  var bf=bodyFat(),ibE=bf.src==="entered"?(S.body||[]).filter(function(b){return b.date===bf.date&&b.src==="inbody";})[0]:null;
  var bc=h;h='<div class="pgbc">';
  if(bf.bf==null){
    var need=bf.need.map(function(k){return t({height:"height",waist:"waist",neck:"neck",hips:"hips"}[k]);});
    /* What is missing, each a tap to where it is entered (owner, 21 Dec: no paragraphs). */
    h+='<p class="pgbf-k">'+esc(t("To estimate body fat, add"))+'</p><div class="pgbf-need">'
     +bf.need.map(function(k,i){return '<button class="btn d sm" data-sheet="'+(k==="height"?"set_you":"measure")+'"><span aria-hidden="true">+</span> '+esc(need[i])+'</button>';}).join("")+'</div>';
    void need;}
  else{
    var lean=bf.lean!=null?100-bf.bf:null;
    h+='<div class="pgcomp"><div><div class="pgcomp-v num">'+bf.bf+'%</div><div class="pgstat-k">'+esc(t("Body fat"))+'</div></div>'
     +(bf.lean!=null?'<div class="pgcomp-e"><div class="pgcomp-v"><b class="num">'+toDisp(bf.lean)+'</b><span>'+esc(wUnit())+'</span></div><div class="pgstat-k">'+esc(t("Lean mass"))+'</div></div>':'')+'</div>'
     +(lean!=null?'<div class="pgtrack" role="img" aria-label="'+esc(t("Lean mass")+" "+r1(lean)+"%")+'"><i style="width:'+lean+'%"></i></div>':'')
     +'<p class="pgnote">'+esc(ibE?t("From your InBody test")+", "+dateStr(bf.date)+"."
       :bf.src==="entered"?t("The figure you entered")+", "+dateStr(bf.date)+"."
       :t("Estimated from your waist, neck and height (US Navy method), usually within 3–4 points of a lab measurement."))+'</p>';
    if(ibE)h+=[["smm","Skeletal muscle mass",1],["vfl","Visceral fat level"],["ibscore","InBody score"]].filter(function(f){return ibE[f[0]]!=null;})
      .map(function(f){return '<div class="pgm"><span>'+esc(t(f[1]))+'</span><b class="num">'+(f[2]?toDisp(ibE[f[0]])+' '+esc(wUnit()):ibE[f[0]])+'</b><span></span></div>';}).join("");}
  h+='<button class="btn g" data-sheet="inbody">'+esc(t("Add an InBody result"))+'</button></div>';
  h=bc+fold("comp",t("Body composition"),bf.bf!=null?esc(t("{n}% fat")).replace("{n}%",'<span class="num">'+bf.bf+'%</span>'):"",h);

  var ph=photoList(function(){if(V.tab==="profile"&&V.ptab==="body")render();});
  bc=h;h=ph&&ph.length>=2?'<button class="btn g" data-phcmp="1">'+esc(t("Compare"))+'</button>':'';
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
  h=bc+fold("photos",t("Progress photos"),ph&&ph.length?'<span class="num">'+ph.length+'</span>':"",h)+'</div>';
  return {top:top,range:!!wc,h:h};}

/* ---- Habits: eating, steps and cardio, which feed the rest ------------------------ */
function pace(minPerKm){var m=Math.floor(minPerKm),s=Math.round((minPerKm-m)*60);if(s===60){m++;s=0;}return m+":"+String(s).padStart(2,"0");}
/* A habit with nothing logged yet (owner, 21 Dec: the redesign): what it is, drawn, one
   line, and the way to start, in place of a dashed box or a lone button. */
function habitEmpty(ico,title,cta){
  return '<div class="pgnone2"><svg class="pgnone2-i" viewBox="0 0 24 24" aria-hidden="true">'+tabler(ico)+'</svg>'
   +'<p>'+esc(title)+'</p>'+(cta||'')+'</div>';}
/* ---- Eating: the average, how often the protein is reached, and what is eaten most --------- */
function vEating(r){
  var g=S.goals||{},n=nutrition(r),top="",h="";
  if(!n.count)return {top:"",range:true,h:lbl(t("Calories"))+habitEmpty("tools-kitchen-2",t("No finished days logged in this range"),'<button class="btn g sm" data-tab="food">'+esc(t("Log food"))+'</button>')};
  top=big(fmtN(n.avg.kcal),"",nw(t("kcal a day · target {n}").replace("{n}",fmtN(g.kcal))));
  var pts=n.days.map(function(x){return {d:x.d,v:x.kcal};});
  h+=lbl(t("Day by day"),'<span class="pgaside">'+nw(t(n.count===1?"1 day logged":"{n} days logged").replace("{n}",n.count))+'</span>')
   +(pts.length>=2?lineChart(pts,{ref:g.kcal,key:"kcal"+r,aria:t("Daily calories")+", "+t("Target")+" "+g.kcal}):tooFew(t("One day logged so far")+"."))
   +lbl(t("On average"))+macros({p:fmtN(n.avg.p),c:fmtN(n.avg.c),f:fmtN(n.avg.f)},{p:g.p,c:g.c,f:g.f},{p:esc(t("Protein")),c:esc(t("Carbs")),f:esc(t("Fat")),g:esc(tu("g")),of:function(n){return nw(t("of {n} g").replace("{n}",n));}});
  var hit=n.days.filter(function(x){return num(g.p)>0&&num(x.p)>=num(g.p)*.9;}).length,most=eatenMost(r),row=function(k,sub,v){return '<div class="pv-row"><span><b>'+esc(k)+'</b><small>'+sub+'</small></span>'+(v?'<b class="num">'+v+'</b>':'')+'</div>';};
  h+='<!--sec-->'+(num(g.p)>0?row(t("Protein reached"),nw(t("{a} of {b} days").replace("{a}",hit).replace("{b}",n.count)),Math.round(hit/n.count*100)+"%"):'')
   +row(t("On target"),nw(t("{a} of {b} days, all three within {n}%").replace("{a}",n.met).replace("{b}",n.count).replace("{n}",Math.round(TOL*100))),"")
   +(most?row(t("What you eat most"),esc(most),""):'');
  return {top:top,range:true,h:h};}
/* The foods on the most days of the range, three of them, in the language read now. */
function eatenMost(r){
  var w=win(r),c={};
  Object.keys(S.days||{}).forEach(function(d){if(d<w.from||d>w.to)return;var seen={},m=(S.days[d]||{}).meals||{};
    Object.keys(m).forEach(function(k){((m[k]||{}).items||[]).forEach(function(it){var id=it.fid||it.n;if(!id||seen[id])return;seen[id]=1;(c[id]=c[id]||{n:0,it:it}).n++;});});});
  var l=Object.keys(c).filter(function(k){return c[k].n>1;}).sort(function(a,b){return c[b].n-c[a].n;}).slice(0,3);
  return l.map(function(k){return foodName(c[k].it);}).join(S.prefs.lang==="ar"?"، ":", ");}

/* ---- Awards: the stars, this month's challenges, the board, and each month to look back on --- */
function vAwards(){
  var h=milestoneCard()+(usesTrain()?habitsCommit()+challengeCard():''),mo=today().slice(0,7),rows="";
  for(var i=0;i<12;i++){var m=moShift(mo,-i),rc=monthRecap(m);if(!rc.workouts&&!rc.weight)continue;
    rows+='<button class="pv-more" data-recap="'+m+'"><span>'+esc(dfmt(new Date(m+"-01T00:00:00"),{month:"long",year:m.slice(0,4)===mo.slice(0,4)?undefined:"numeric"}))+'<small>'
     +esc(t(rc.workouts===1?"1 workout":"{n} workouts").replace("{n}",rc.workouts)+(rc.prs?" · "+t(rc.prs===1?"1 record":"{n} records").replace("{n}",rc.prs):""))+'</small></span><span class="ico ico-chev" aria-hidden="true"></span></button>';}
  if(rows)h+=lbl(t("Your months"))+'<div class="pv-months">'+rows+'</div>';
  return {top:"",h:h||artEmpty("star",t("Your first star is close"),t("Finish a workout, or log your weight as you near your goal, and it shows here."),"")};}
/* Every weigh-in, the newest first: any one changed where it stands, or taken off with Undo (5.08). */
function vWeighIns(){
  var l=weighIns().slice().sort(function(a,b){return a.date<b.date?1:-1;});
  return '<h2>'+esc(t("All weigh-ins"))+'</h2>'+(l.length?'<div class="pv-wl">'+l.map(function(b){var d=dateStr(b.date);
    return '<div class="pv-w" data-k="w'+b.date+'"><span>'+esc(d)+'</span><label><input class="num" type="number" inputmode="decimal" step="any" data-wat="'+b.date+'" value="'+toDisp(b.weight)+'" aria-label="'+esc(t("Weight")+", "+d)+'"><small>'+esc(wUnit())+'</small></label>'
     +'<button class="icobtn" data-wdel="'+b.date+'" aria-label="'+esc(t("Delete")+": "+d)+'">'+glyph("trash")+'</button></div>';}).join("")+'</div>':'<p class="tiny">'+esc(t("No weigh-ins yet."))+'</p>');}
/* Steps over the last month, under the count typed in (sheets.js "steps"). */
function stepsPast(){
  var h="",r=30;
  /* Steps, on the days they were logged, against the goal. */
  var g=S.goals||{},st=steps(r);
  if(st.days.length)h+='<div class="pghero"><div class="pgbig"><b class="num">'+fmtN(st.avg)+'</b></div><p class="pgsub">'+nw(g.steps?t("of {n} a day, on average").replace("{n}",fmtN(g.steps)):t("a day, on average"))+'</p>'
   +(st.days.length>=2?lineChart(st.days,{key:"steps"+r,ref:g.steps||null,fmt:function(v){return fmtN(v)+" "+t("steps");},
       aria:t("Steps")+", "+t("Daily average")+" "+fmtN(st.avg)}):'')+'</div>';
  return h;}
/* Cardio and sport over three months, on History. */
function cardioPast(){
  var h="",r=90;
  /* Cardio and sport: minutes a week, this week's against the plan's own aim
     (js/engine/cardio.js, as My program and Coach say it), the distance,
     and the best running pace. */
  var cd=cardio(r),cw=cardioWeek();
  h+=lbl(t("Cardio & Sports"),'<span class="pgaside">'+esc(t(PAST[r]))+'</span>');
  if(!cd.min)return "";
  {h+='<div class="pgcd">';
    h+='<div class="pgstats3"><div><b class="num">'+fmtN(cd.min)+'</b><small>'+esc(t("min"))+'</small></div>'
     +(cd.km?'<div><b class="num">'+cd.km+'</b><small>km</small></div>':'')
     +(cd.best?'<div><b class="num">'+pace(cd.best.pace)+'</b><small>'+esc(t("best pace /km"))+'</small></div>':'')+'</div>';
    if(cd.weeks.length>=2)h+=capsChart(cd.weeks,{fmt:function(v){return fmtN(v)+" "+t("min");},aria:t("Cardio minutes a week")});
    h+='<p class="pgnote">'+[["d",cw.done],["s",cw.aim],["g",cw.goal]].reduce(function(s,x){return s.replace("{"+x[0]+"}",'<span class="num">'+x[1]+'</span>');},esc(t("This week: {d} of {s} minutes. Building up to {g} a week.")+" "+t("A hard minute counts for two.")))+'</p></div>';}
  return h;}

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
    return '<div class="pgm"><span>'+esc(x[0])+'</span><b>'+esc(x[1]).replace(/[0-9][0-9.,]*/g,'<span class="num">$&</span>')+'</b><span class="pgm-d">'+esc(x[2]?dateStr(x[2]):"")+'</span></div>';}).join("")+'</div>';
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
  if(rc.cardio)bw.push([t("Cardio & Sports"),fmtN(rc.cardio)+" "+t("min")+(rc.km?" · "+rc.km+" "+t("km"):"")]);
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
/* head: the section's own name, in place of "Calorie trend", where it opens a section. */
/* Words with their figures kept whole beside Arabic. */
function nw(x){return esc(x).replace(/&#?\w+;|[0-9][0-9.,]*%?/g,function(m){return m.charAt(0)==="&"?m:'<span class="num">'+m+'</span>';});}

export {adjustBy, doorOf, est, lineChart, musclesCard, range, recapMonth, stepsPast, vDoor, vHistory, vLiftSheet, vPhotoCompare, vRecapSheet, vWeighIns};
