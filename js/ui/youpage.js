/* Bunyan — the person's own figures on Profile (3.75; owner, 22 Dec: the other app's profile)
   setupLeft()   what is still missing for the app to know them, each with where to give it:
                 only things the app uses. Null when nothing is.
   weeksCard()   twelve weeks of training as bars, by time, volume or workouts; a tap on a
                 week says its figure. The current week is the one said until then.
   remindSheet() the training days, each with a time, put in the phone's own calendar with an
                 alert (js/ui/handlers/settings.js makes the file): a web app cannot wake
                 itself to remind, and the phone's calendar can. */
import {usesFood, usesTrain} from "../engine/feat.js";
import {t} from "../i18n/dict.js";
import {lastWeight, sessionVolume} from "../engine/formulas.js";
import {addDays, pinnedAllOn, wdName, weekOrder, weekStartOf} from "../engine/schedule.js";
import {planName} from "../i18n/exnames.js";
import {curProfile, S, split} from "../state.js";
import {toDisp, wUnit} from "../units.js";
import {esc, fmtN, num, shortd, today} from "../util.js";
import {glyph} from "./glyphs.js";
import {hb} from "./haptic.js";
import {V} from "./view.js";

function setupLeft(){
  var p=S.profile||{},n=(curProfile()||{}).name,l=[
    [!!n&&n!=="Me","Add your name","So the app, and what you share, can say who you are.",'data-renameprofile="1"',"Add name"],
    [num(p.age)>0&&num(p.height)>0&&(lastWeight()||num(p.weight))>0,"Add your age, height and weight",usesFood()?"Your calories and protein are worked out from them.":"Your plan is built from them.",'data-sheet="set_you"',"Add details"],
    [!!p.assessedAt,"Build your plan",!usesFood()?"A short assessment sets your training for your goal.":!usesTrain()?"A short assessment sets your calories and meals for your goal.":"A short assessment sets your training and food for your goal.",'data-setup="1"',"Start"],
    [!!p.photo,"Add a picture","It stays on this phone.",'data-sheet="set_avatar"',"Add picture"],
    [num(S.lastBackup)>0,"Save your first backup","Your log is only on this phone until you do.",'data-export="1"',"Back up"]];
  var left=l.filter(function(x){return !x[0];});
  return left.length?{pct:Math.round((l.length-left.length)/l.length*100),next:left[0]}:null;}
/* The one next step, by its name: "0% complete" on a first day read as a failing mark (owner agreed, 29 Dec). */
function setupCard(){
  var s=setupLeft();if(!s)return "";
  var C=2*Math.PI*22,n=s.next;
  return '<section class="pnl ypc" data-k="ypc"><svg class="ypc-r" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="22"/><circle class="v" cx="26" cy="26" r="22" stroke-dasharray="'+(C*s.pct/100).toFixed(1)+' '+C.toFixed(1)+'" transform="rotate(-90 26 26)"/></svg>'
   +'<div><b>'+esc(t(n[1]))+'</b><p>'+esc(t(n[2]))+'</p><button class="btn sm" '+n[3]+'>'+esc(t(n[4]))+'</button></div></section>';}

/* ---- twelve weeks ------------------------------------------------------------------- */
var KINDS=[["mins","Duration","clock"],["vol","Volume","dumbbell"],["n","Workouts","bars"]];
function weeks(){
  var ws=weekStartOf(today()),o=[];
  for(var i=11;i>=0;i--)o.push({d:addDays(ws,-7*i),mins:0,vol:0,n:0});
  (S.sessions||[]).forEach(function(s){if(s.date<o[0].d)return;
    for(var i=11;i>=0;i--)if(s.date>=o[i].d){o[i].n++;o[i].mins+=num(s.activeMs)/6e4;o[i].vol+=sessionVolume(s);break;}});
  return o;}
function says(k,v){
  if(k==="mins"){var m=Math.round(v),h=Math.floor(m/60);return (h?'<b class="num">'+h+'</b><i>'+esc(t("h"))+'</i> ':'')+'<b class="num">'+(h?m%60:m)+'</b><i>'+esc(t("min"))+'</i>';}
  if(k==="vol")return '<b class="num">'+fmtN(Math.round(toDisp(v)))+'</b><i>'+esc(wUnit())+'</i>';
  return '<b class="num">'+v+'</b><i>'+esc(t(v===1?"workout":"workouts"))+'</i>';}
function plain(h){return h.replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();}
function weeksCard(){
  var w=weeks(),k=KINDS.filter(function(x){return x[0]===V.ypk;})[0]?V.ypk:"mins",at=V.ypw!=null&&V.ypw>=0&&V.ypw<12?V.ypw:11,mx=Math.max.apply(null,w.map(function(x){return x[k];}))||1;
  var nm=function(i){return i===11?t("This week"):i===10?t("Last week"):t("Week of {d}").replace("{d}",shortd(w[i].d));};
  return '<section class="pnl ypw" data-k="ypw"><h2>'+esc(nm(at))+'</h2><p class="ypw-v" aria-live="polite">'+says(k,w[at][k])+'</p>'
   +'<div class="ypw-b" dir="ltr">'+w.map(function(x,i){return '<button class="'+(i===at?'on':'')+(x[k]?'':' z')+'" data-ypw="'+i+'" aria-pressed="'+(i===at)+'" aria-label="'+esc(nm(i)+": "+plain(says(k,x[k])))+'"><span style="height:'+(x[k]?Math.max(6,Math.round(x[k]/mx*100)):0)+'%"></span></button>';}).join("")+'</div>'
   +'<div class="ypw-k" role="group">'+KINDS.map(function(x){return '<button class="pill'+(x[0]===k?' a':'')+'" data-ypk="'+x[0]+'" aria-pressed="'+(x[0]===k)+'">'+glyph(x[2])+'<span>'+esc(t(x[1]))+'</span></button>';}).join("")+'</div></section>';}

/* ---- reminders ------------------------------------------------------------------------ */
/* The weekdays offered: the program's own when it is pinned to the week, on; the others off. */
function remindDays(){
  var r=(S.prefs||{}).remind||{},sp=split(),week=sp&&sp.schedule==="week",ws=weekStartOf(today());
  return weekOrder().map(function(w,i){
    var d=week?pinnedAllOn(sp,addDays(ws,i))[0]:null,x=r[w];
    return {wd:w,name:d?planName(d.name):"",on:x?!!x.on:!!d,at:x&&/^\d\d:\d\d$/.test(x.at)?x.at:"18:30"};});}
/* The days they are set for, by name; "" until they have been handed to the calendar, which
   keeps all seven (handlers/profile.js remgo): a page that said so before would be guessing. */
function remindSet(){
  var r=(S.prefs||{}).remind||{},l=remindDays();
  if(Object.keys(r).length<7)return "";
  return l.filter(function(x){return x.on;}).map(function(x){return wdName(x.wd);}).join(S.prefs.lang==="ar"?"، ":", ");}
function remindSheet(){
  var l=remindDays(),n=l.filter(function(x){return x.on;}).length;
  return '<h2>'+esc(t("Workout reminders"))+'</h2><p class="sub rem-s">'+esc(t("Pick the days and times. They go into your phone's calendar, which reminds you even when Bunyan is closed."))+'</p>'
   +'<div class="sg-list">'+l.map(function(x){
     return '<div class="srow rem" data-k="rem:'+x.wd+'"><span class="srow-t"><span class="srow-n">'+esc(wdName(x.wd,true))+'</span>'+(x.name?'<span class="srow-s">'+esc(x.name)+'</span>':'')+'</span>'
      +'<input type="time" data-remat="'+x.wd+'" value="'+x.at+'"'+(x.on?'':' disabled')+' aria-label="'+esc(t("Time")+", "+wdName(x.wd,true))+'">'
      +hb('<button class="rem-t" data-remon="'+x.wd+'" role="switch" aria-checked="'+x.on+'" aria-label="'+esc(wdName(x.wd,true))+'"><span class="tgl'+(x.on?' on':'')+'" aria-hidden="true"><i></i></span></button>')+'</div>';}).join("")+'</div>'
   +'<button class="btn" data-remgo="1"'+(n?'':' disabled')+'>'+esc(t("Add to my calendar"))+'</button>'
   +'<p class="sg-f">'+esc(t("Changed your days? Add them again, and delete the old ones in your calendar app."))+'</p>';}
/* The file: one weekly event a day, at the phone's own local time, with an alert as it starts. */
function remindFile(mins){
  var l=remindDays().filter(function(x){return x.on;}),e=function(s){return String(s).replace(/([\\,;])/g,"\\$1").replace(/\n/g,"\\n");};
  var BY=["","MO","TU","WE","TH","FR","SA","SU"],now=new Date(),z=function(n){return String(n).padStart(2,"0");};
  var stamp=now.getUTCFullYear()+z(now.getUTCMonth()+1)+z(now.getUTCDate())+"T"+z(now.getUTCHours())+z(now.getUTCMinutes())+"00Z";
  var out=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Bunyan//Workout reminders//EN","CALSCALE:GREGORIAN"];
  l.forEach(function(x){
    var d=today();for(var i=0;i<7;i++){var c=addDays(today(),i),w=new Date(c+"T00:00:00").getDay()||7;if(w===x.wd){d=c;break;}}
    out.push("BEGIN:VEVENT","UID:bunyan-workout-"+x.wd+"@bunyan","DTSTAMP:"+stamp,"DTSTART:"+d.replace(/-/g,"")+"T"+x.at.replace(":","")+"00","DURATION:PT"+Math.max(15,Math.round(num(mins)||60))+"M","RRULE:FREQ=WEEKLY;BYDAY="+BY[x.wd],
      "SUMMARY:"+e(x.name||t("Workout")),"BEGIN:VALARM","ACTION:DISPLAY","TRIGGER:PT0M","DESCRIPTION:"+e(t("Time for your workout")),"END:VALARM","END:VEVENT");});
  out.push("END:VCALENDAR");return out.join("\r\n")+"\r\n";}

export {remindDays, remindFile, remindSet, remindSheet, setupCard, setupLeft, weeksCard};
