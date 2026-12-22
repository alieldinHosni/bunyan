/* Bunyan — a logged workout, looked back at (3.73)
   Owner, 22 Dec: "when I get back by time to check a specific day in the past from the
   calendar I will be able to see the card of the old logged training, and I should have a
   couple of options". One reading of a past session, wherever it is opened from: the day's
   card on Training, the calendar, History, a day's details.

   sessFacts(s)   its figures, worked out from the session itself: minutes (none for one
                  logged afterwards), volume (Σ weight × reps of working sets), sets,
                  records it earned then (formulas.js recordsOfSession), and for a run or a
                  sport its minutes, distance and calories
   sessStrip(s)   its exercises as pictures, "3 × Bench Press", scrolling sideways
   vSess(s)       the sheet "sessview": everything in it, to read; nothing here edits
   vSessMenu(s)   the sheet "sessmenu": what can be done with it */
import {t, tm, tu} from "../i18n/dict.js";
import {muscleOfEntry, secondaryOf, thumb} from "../data/exercises.js";
import {bodySvg, onMap} from "../data/bodymap.js";
import {actRate, isActivity} from "../data/activities.js";
import {bwShare, recordsOfSession, recordText, sessionVolume} from "../engine/formulas.js";
import {exName, planName} from "../i18n/exnames.js";
import {S} from "../state.js";
import {toDisp, wUnit} from "../units.js";
import {dfmt, esc, fmtN, num} from "../util.js";
import {ex_isTimed} from "./view.js";
import {glyph} from "./glyphs.js";

function done(s){return (s.entries||[]).filter(function(e){return (e.sets||[]).length;});}
function work(e){return (e.sets||[]).filter(function(x){return !x.wu;});}
function sessFacts(s){
  var f={mins:0,vol:Math.round(sessionVolume(s)),sets:0,km:0,kcal:0,ex:done(s).length,recs:[],act:0};
  done(s).forEach(function(e){
    if(isActivity(e.name)){(e.sets||[]).forEach(function(x){f.act+=num(x.min);f.km+=num(x.km);f.kcal+=num(x.kcal);});return;}
    f.sets+=work(e).length;});
  f.mins=s.past?Math.round(f.act):Math.max(Math.round(num(s.activeMs)/60000),Math.round(f.act));
  f.km=Math.round(f.km*10)/10;f.kcal=Math.round(f.kcal);
  try{f.recs=recordsOfSession(s);}catch(e){}
  return f;}
function nm(s){return planName(s.dayName)||t("Workout");}
function saved(s){return (S.savedW||[]).filter(function(x){return x.from===s.id;})[0]||null;}

/* The figures that mean something for this one: no volume for a run, no minutes for a
   workout logged afterwards, records only when there are any. */
function figs(s,f){
  var c=[];
  if(f.mins)c.push([t("Duration"),fmtN(f.mins),t("min")]);
  if(f.vol)c.push([t("Volume"),fmtN(Math.round(toDisp(f.vol))),wUnit()]);
  if(f.km)c.push([t("Distance"),f.km,t("km")]);
  if(f.sets)c.push([t("Sets"),fmtN(f.sets),""]);
  if(f.recs.length)c.push([t("Records"),fmtN(f.recs.length),"",1]);
  if(f.kcal&&c.length<4)c.push([t("Burned"),"≈"+fmtN(f.kcal),tu(" kcal").trim()]);
  return '<div class="dl-figs" data-k="dlf">'+c.slice(0,4).map(function(x){return '<span><small>'+esc(x[0])+'</small><b>'+(x[3]?glyph("medal"):'')+'<span class="num">'+esc(x[1])+'</span>'+(x[2]?' <i>'+esc(x[2])+'</i>':'')+'</b></span>';}).join("")+'</div>';}
function sessStrip(s){
  return '<div class="dl-strip" data-k="dls" role="list">'+done(s).map(function(e){
    var a=isActivity(e.name),n=a?(e.sets||[]).reduce(function(k,x){return k+num(x.min);},0):work(e).length||e.sets.length;
    return '<span class="dl-x" role="listitem">'+thumb(e.name,72,true)+'<small><span class="num">'+n+'</span>'+(a?' '+esc(t("min"))+' · ':' × ')+esc(exName(e.name))+'</small></span>';}).join("")+'</div>';}
/* The rest of a day that held more than one: a line each, opening that one. */
function sessRow(s){
  var f=sessFacts(s);
  return '<button class="dl-row" data-k="dlr:'+esc(s.id)+'" data-sessview="'+esc(s.id)+'"><i class="dl-dot" aria-hidden="true"></i><b>'+esc(nm(s))+'</b><span>'
   +(f.mins?'<span class="num">'+f.mins+'</span> '+esc(t("min"))+' · ':'')+'<span class="num">'+f.ex+'</span> '+esc(t(f.ex===1?"exercise":"exercises"))+'</span>'+glyph("chev","flip")+'</button>';}

function setLine(e,x,timed){
  if(timed&&!num(x.w))return '<span class="num">'+num(x.r)+'</span> '+esc(t("s"));
  var bw=bwShare(e.name)>0;
  return (num(x.w)?'<span class="num" dir="ltr">'+(bw?'+':'')+toDisp(x.w)+'</span> '+esc(wUnit())+' × ':bw?esc(t("BW"))+' × ':'')+'<span class="num">'+num(x.r)+'</span>'+(timed?' '+esc(t("s")):!num(x.w)&&!bw?' '+esc(t("reps")):'');}
function vSess(s){
  var f=sessFacts(s),lit={},rec={};
  f.recs.forEach(function(r){rec[r.n]=recordText(r);});
  done(s).forEach(function(e){if(!isActivity(e.name))(secondaryOf(e.name)||[]).forEach(function(m){if(onMap(m)&&!lit[m])lit[m]="s";});});
  done(s).forEach(function(e){var m=muscleOfEntry(e);if(!isActivity(e.name)&&onMap(m))lit[m]="p";});
  var h='<div class="dl-top"><div><span class="se-k">'+esc(dfmt(new Date(s.date+"T00:00:00"),{weekday:"long",day:"numeric",month:"long",year:"numeric"}))+'</span><h2>'+esc(nm(s))+'</h2></div>'
   +'<button class="dl-more" data-sessmenu="'+esc(s.id)+'" aria-label="'+esc(t("More"))+'">'+glyph("more")+'</button></div>'+figs(s,f);
  var prim=Object.keys(lit).filter(function(m){return lit[m]==="p";});
  if(prim.length)h+='<div class="dl-body">'+bodySvg(lit)+'<p>'+esc(prim.map(function(m){return tm(m).trim();}).join(" · "))+'</p></div>';
  done(s).forEach(function(e,i){
    var a=isActivity(e.name),timed=!a&&ex_isTimed(e),k=0;
    h+='<section class="dl-ex" data-k="dle:'+i+'"><button class="dl-exh" data-exdetail="'+esc(e.name)+'">'+thumb(e.name,48,true)+'<span><b>'+esc(exName(e.name))+'</b>'
     +(rec[e.name]?'<small class="dl-rec">'+glyph("medal")+esc(rec[e.name])+'</small>':'<small>'+esc(tm(muscleOfEntry(e)).trim())+'</small>')+'</span></button><ol class="dl-sets">'
     +e.sets.map(function(x){
       if(a)return '<li><span class="num">'+num(x.min)+'</span> '+esc(t("min"))+(num(x.km)?' · <span class="num">'+x.km+'</span> '+esc(t("km")):'')+(actRate(e.name,num(x.min),num(x.km))?' · '+esc(actRate(e.name,num(x.min),num(x.km))):'')+(num(x.rpe)?'<i>'+esc(t("Effort"))+' <span class="num">'+x.rpe+'</span></i>':'')+'</li>';
       if(!x.wu)k++;
       return '<li class="'+(x.wu?'wu':'')+'"><em class="num">'+(x.wu?'W':k)+'</em><span>'+setLine(e,x,timed)+'</span>'+(num(x.rpe)?'<i>RPE <span class="num">'+x.rpe+'</span></i>':'')+'</li>';}).join("")+'</ol></section>';});
  var said=[];if(s.srpe)said.push(t("Effort")+" "+s.srpe+"/10");
  if(s.entries.some(function(e){return e.pain;}))said.push(t("pain noted"));
  if(said.length)h+='<p class="dl-said">'+esc(said.join(" · "))+'</p>';
  if(s.notes)h+='<p class="dl-note">'+esc(s.notes)+'</p>';
  return h+'<div class="dl-acts"><button class="btn" data-sessagain="'+esc(s.id)+'">'+esc(t("Do it again"))+'</button>'
   +'<button class="btn g" data-sessedit="'+esc(s.id)+'">'+esc(t("Edit"))+'</button></div>';}

function item(attr,ico,label,sub,cls){
  return '<button class="item'+(cls?' '+cls:'')+'" '+attr+'><span class="ici" aria-hidden="true">'+glyph(ico)+'</span><span>'+esc(t(label))+(sub?'<small class="dl-sub">'+esc(t(sub))+'</small>':'')+'</span></button>';}
function vSessMenu(s){
  var id=esc(s.id),k=saved(s);
  return '<h2>'+esc(nm(s))+'</h2><p class="sub dl-when">'+esc(dfmt(new Date(s.date+"T00:00:00"),{weekday:"long",day:"numeric",month:"long"}))+'</p><div class="list icl">'
   +item('data-sessagain="'+id+'"',"play","Do it again","The same exercises, today, at the weights you are up to now")
   +item('data-sesskeep="'+id+'" aria-pressed="'+!!k+'"',"star",k?"Saved: take it off":"Save this workout",k?"":"To start any day, from Add another session",k?"on":"")
   +item('data-sessedit="'+id+'"',"pen","Edit workout","The date, any set, any exercise")
   +item('data-sessname="'+id+'"',"clipboard","Rename")
   +item('data-sessshare="'+id+'"',"share","Share")
   +item('data-sessdrop="'+id+'"',"trash","Delete workout","","d")+'</div>';}
/* The workout in words, for the phone's share sheet. */
function sessWords(s){
  var f=sessFacts(s),l=[nm(s)+" · "+dfmt(new Date(s.date+"T00:00:00"),{day:"numeric",month:"long",year:"numeric"})],a=[];
  if(f.mins)a.push(f.mins+" "+t("min"));if(f.vol)a.push(fmtN(Math.round(toDisp(f.vol)))+" "+wUnit());if(f.km)a.push(f.km+" "+t("km"));if(f.sets)a.push(f.sets+" "+t("sets"));
  if(f.recs.length)a.push(f.recs.length+" "+t(f.recs.length>1?"new records":"new record"));
  if(a.length)l.push(a.join(" · "));
  done(s).forEach(function(e){l.push("• "+exName(e.name)+": "+(isActivity(e.name)?e.sets.map(function(x){return num(x.min)+" "+t("min")+(num(x.km)?" "+x.km+" "+t("km"):"");}).join(", ")
    :work(e).map(function(x){return num(x.w)?toDisp(x.w)+"×"+num(x.r):num(x.r);}).join(", ")+(work(e).some(function(x){return num(x.w);})?" "+wUnit():"")));});
  return l.join("\n")+"\nBUNYAN";}

export {figs, nm as sessName, sessFacts, sessRow, sessStrip, sessWords, vSess, vSessMenu};
