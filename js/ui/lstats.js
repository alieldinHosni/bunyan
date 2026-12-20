/* Bunyan — the workout so far, and an exercise's rest (3.36)
   The owner's screens of the other app (19 Dec): the workout's figures open a page of
   live stats, the body with what today works, and the sets per muscle as a chart; an
   exercise's rest is a tap on it and a wheel. Both are drawn here from the workout
   itself: nothing is estimated.

   liveStats(a): the sheet "lstats". The sets logged of those the workout holds, and the
   exercises begun of those in it, as rings; the volume so far (Σ weight × reps of working
   sets, js/engine/lifts.js); the body, the primary muscle of each lift in the workout
   lit full and its secondary ones lighter (js/data/bodymap.js); and the sets per muscle
   group as a radar, what the workout holds behind what is done (js/engine/figures.js
   sessionMusclesIn).

   restSheet(a): the sheet "rest". The current exercise's rest between sets, on a wheel
   from Off to five minutes in 15-second steps (js/ui/ruler.js), for this workout. Done
   keeps it (handlers/session.js restset); the rest that starts after the next set is
   the one picked. */
import {t, tm} from "../i18n/dict.js";
import {bodySvg, onMap} from "../data/bodymap.js";
import {muscleOf, secondaryOf} from "../data/exercises.js";
import {isActivity} from "../data/activities.js";
import {sessionMusclesIn} from "../engine/figures.js";
import {sessionVolume} from "../engine/formulas.js";
import {exName} from "../i18n/exnames.js";
import {toDisp, wUnit} from "../units.js";
import {esc, fmtN, num} from "../util.js";
import {V} from "./view.js";

/* A ring: done of total, the arc the share done. */
function ring(done,total,label){
  var r=26,c=2*Math.PI*r,share=total>0?Math.min(1,done/total):0;
  return '<div class="ls-ring" role="img" aria-label="'+esc(label+": "+done+" "+t("of")+" "+total)+'">'
   +'<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="ls-rt" cx="32" cy="32" r="'+r+'"/>'
   +'<circle class="ls-rv" cx="32" cy="32" r="'+r+'" stroke-dasharray="'+(c*share).toFixed(1)+' '+c.toFixed(1)+'" transform="rotate(-90 32 32)"/></svg>'
   +'<b class="num" dir="ltr">'+done+' / '+total+'</b><small>'+esc(label)+'</small></div>';}

/* The radar: one spoke a muscle group; what the workout holds in grey, what is done in
   the theme's colour, on rings at each whole set. */
function radar(rows){
  var n=rows.length,cx=150,cy=150,R=82,max=1;
  rows.forEach(function(x){max=Math.max(max,x.planned,x.done);});
  var at=function(i,v){var a=-Math.PI/2+i*2*Math.PI/n,rr=R*v/max;return [cx+rr*Math.cos(a),cy+rr*Math.sin(a)];};
  var poly=function(key){return rows.map(function(x,i){return at(i,x[key]).map(function(z){return z.toFixed(1);}).join(",");}).join(" ");};
  var h='<svg class="ls-radar" viewBox="0 0 300 300" dir="ltr" aria-hidden="true">';
  var steps=Math.min(max,5);
  for(var k=1;k<=steps;k++){var v=max*k/steps;
    h+='<polygon class="ls-grid" points="'+rows.map(function(x,i){return at(i,v).map(function(z){return z.toFixed(1);}).join(",");}).join(" ")+'"/>';}
  rows.forEach(function(x,i){var p=at(i,max);h+='<line class="ls-grid" x1="'+cx+'" y1="'+cy+'" x2="'+p[0].toFixed(1)+'" y2="'+p[1].toFixed(1)+'"/>';});
  h+='<polygon class="ls-plan" points="'+poly("planned")+'"/><polygon class="ls-done" points="'+poly("done")+'"/>';
  rows.forEach(function(x,i){var p=at(i,max*1.2),a=Math.abs(p[0]-cx)<8?"middle":p[0]<cx?"end":"start";
    h+='<text x="'+p[0].toFixed(1)+'" y="'+(p[1]+4).toFixed(1)+'" text-anchor="'+a+'">'+esc(tm(x.g).trim())+'</text>';});
  return h+'</svg>';}

function liveStats(a){
  if(!a)return '<h2>'+esc(t("Live stats"))+'</h2>';
  var lifts=a.entries.filter(function(e){return !isActivity(e.name);});
  var rows=sessionMusclesIn(a),done=0,held=0;
  rows.forEach(function(x){done+=x.done;held+=x.planned;});
  var begun=lifts.filter(function(e){return (e.sets||[]).some(function(x){return !x.wu;});}).length;
  /* The body: each lift's primary muscle full, its secondary ones lighter; a muscle that is
     primary for one lift and secondary for another is drawn as primary. */
  var lit={},prim=[],sec=[];
  lifts.forEach(function(e){var m=e.muscle||muscleOf(e.name);if(m&&onMap(m)){lit[m]="p";if(prim.indexOf(m)<0)prim.push(m);}});
  lifts.forEach(function(e){(secondaryOf(e.name)||[]).forEach(function(s){if(onMap(s)&&lit[s]!=="p"){lit[s]="s";if(sec.indexOf(s)<0)sec.push(s);}});});
  var names=function(l){return l.length?l.map(function(m){return tm(m).trim();}).join(" · "):"—";};
  var h='<h2>'+esc(t("Live stats"))+'</h2>'
   +'<div class="ls-rings">'+ring(done,held,t("Sets"))+ring(begun,lifts.length,t("Exercises"))+'</div>'
   +'<p class="ls-vol"><small>'+esc(t("Volume"))+'</small><b class="num">'+fmtN(toDisp(Math.round(sessionVolume(a))))+' <i>'+esc(wUnit())+'</i></b></p>';
  if(prim.length)h+='<div class="ls-body">'+bodySvg(lit,t("Primary")+": "+names(prim)+". "+t("Secondary")+": "+names(sec)+".")
   +'<div class="ls-key"><span><i class="bmk p" aria-hidden="true"></i>'+esc(t("Primary"))+'</span><span><i class="bmk s" aria-hidden="true"></i>'+esc(t("Secondary"))+'</span></div></div>';
  if(held)h+='<h3 class="ls-h">'+esc(t("Sets per muscle"))+'</h3>'
   +'<div class="ls-chart">'+radar(rows)
   +'<div class="ls-key"><span><i class="ls-k done" aria-hidden="true"></i>'+esc(t("Done"))+'</span><span><i class="ls-k held" aria-hidden="true"></i>'+esc(t("In this workout"))+'</span></div>'
   /* The same figures in words, for a screen reader and for reading exactly. */
   +'<ul class="ls-list">'+rows.filter(function(x){return x.planned;}).map(function(x){
      return '<li><span>'+esc(tm(x.g).trim())+'</span><b class="num" dir="ltr">'+x.done+' / '+x.planned+'</b></li>';}).join("")+'</ul></div>';
  return h;}

/* ---- an exercise's rest ------------------------------------------------------------ */
var STEPS=[0];for(var s=15;s<=300;s+=15)STEPS.push(s);
function restLabel(sec){sec=num(sec);if(!sec)return t("Off");var m=Math.floor(sec/60),x=sec%60;return m?m+":"+(x<10?"0":"")+x:x+t("s");}
/* What an entry rests: the one picked for this workout, else its plan's. */
function restOf(e){return e&&e.restSet!=null?num(e.restSet):num(e&&e.rest)||75;}
function restSheet(a){
  var e=a&&a.entries[V.logIdx];if(!e)return "";
  var cur=restOf(e),at=STEPS.indexOf(cur);if(at<0){at=0;STEPS.forEach(function(v,i){if(Math.abs(v-cur)<Math.abs(STEPS[at]-cur))at=i;});}
  return '<h2>'+esc(t("Rest timer"))+'</h2><p class="sub" style="margin:2px 0 12px">'+esc(exName(e.name))+'</p>'
   +'<div class="whl-w"><div class="whl" data-whl="rest" data-at="'+at+'" role="listbox" aria-label="'+esc(t("Rest between sets"))+'" tabindex="0">'
   +STEPS.map(function(v,i){return '<div class="whl-i'+(i===at?' on':'')+'" role="option" aria-selected="'+(i===at)+'" data-v="'+v+'"><span class="num">'+esc(restLabel(v))+'</span></div>';}).join("")
   +'</div></div>'
   +'<button class="btn" data-restset="1">'+esc(t("Done"))+'</button>';}

/* ---- a finished workout's length, on two wheels (3.37, the other app's Duration) ---- */
function wheel(name,n,at,label){
  var h='<div class="whl" data-whl="'+name+'" data-at="'+at+'" role="listbox" aria-label="'+esc(label)+'" tabindex="0">';
  for(var i=0;i<n;i++)h+='<div class="whl-i'+(i===at?' on':'')+'" role="option" aria-selected="'+(i===at)+'" data-v="'+i+'"><span class="num">'+i+'</span></div>';
  return h+'</div>';}
function durSheet(mins){
  mins=Math.max(0,Math.round(num(mins)));var hh=Math.min(5,Math.floor(mins/60)),mm=mins%60;
  return '<h2>'+esc(t("Duration"))+'</h2>'
   +'<div class="whl-w whl-2"><div class="whl-c">'+wheel("h",6,hh,t("Hours"))+'<span class="whl-u">'+esc(t("h"))+'</span></div>'
   +'<div class="whl-c">'+wheel("m",60,mm,t("Minutes"))+'<span class="whl-u">'+esc(t("min"))+'</span></div></div>'
   +'<button class="btn" data-findurok="1">'+esc(t("Done"))+'</button>';}

export {durSheet, liveStats, restLabel, restOf, restSheet, STEPS as REST_STEPS};
