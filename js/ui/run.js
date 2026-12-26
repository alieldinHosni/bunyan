/* Bunyan — live tracking: a run, a walk, a ride or a hike
   An outdoor session tracked live, on one screen: the route as it grows, the distance large,
   the time, the pace (or speed, for a ride) and the calories, one button. It is reached from
   "Log cardio or a sport" only, by picking an outdoor activity (Running, Walking, Cycling,
   Hiking, a trail run: js/data/activities.js OUTDOOR), and each is its own: its name, pace or
   speed, its calories, the fastest it can go before a jump in the GPS is ignored. Finishing
   saves it as that activity, the same kind of entry the logger makes.

   Free and offline: the distance comes from the phone's own GPS (the Geolocation API), and the
   route is drawn from those points, on the real streets where there is internet or they were
   seen before (js/ui/streetmap.js), alone where not. The arithmetic is js/engine/run.js's.

   The honest limits, said on the screen: a phone stops reporting its position to a web
   app when the screen is off or the app is in the background, so the screen is kept
   awake, and time keeps counting either way. Without location (refused, or none), the
   session is timed only, and finishing opens the activity logger with the minutes
   filled in so the distance can be typed.

   S.run is the session in progress, saved with the profile: closing the app midway and
   opening it again finds it still going, and watching resumes. One saved before there
   was a choice of activity is a run. */
import {stageFor, zonesFor} from "../engine/zones.js";
import {t} from "../i18n/dict.js";
import {addFix, isStanding, kmMarks, movingMs, newRun, outdoorKcal, paceNow, paceOf, pauseRun, resumeRun, routeFit, routePath, routeXY, speedNow, speedOf, splitsOf, thin} from "../engine/run.js";
import {actIcon, actInfo, actMuscle, INTENSITY, intensityOf, outdoorOf} from "../data/activities.js";
import {exIdOf} from "../data/exercises.js";
import {exName, outdoorName} from "../i18n/exnames.js";
import {lastWeight} from "../engine/formulas.js";
import {S, saveDB, split} from "../state.js";
import {esc, fmtN, today, uid} from "../util.js";
import {askConfirm, finishSession} from "./actions.js";
import {glyph} from "./glyphs.js";
import {keepAwake, tap, toast, V} from "./view.js";
import {goBtn} from "./plate.js";
import {hb} from "./haptic.js";

var W=345,H=230,PAD=26;
var watchId=null;

/* ---- the clock and the phone's position ------------------------------------------ */
/* The session's activity and its settings: a run when it says nothing. */
function actOf(r){return r&&outdoorOf(r.act)?r.act:"Running";}
function cfg(r){return outdoorOf(actOf(r));}
function startRun(act){
  if(S.active||S.run)return;
  S.run=newRun(Date.now(),outdoorOf(act)?act:"Running");S.run.gps="wait";
  keepAwake(true,true);watch();saveDB();}
/* Called after every render: a run opened again after the app was closed starts
   watching again. */
function ensureRunWatch(){if(S.run)paintMap();if(S.run&&S.run.since!=null){watch();keepAwake(true,true);}else stopWatch();}
function watch(){
  if(watchId!=null||!S.run)return;
  if(!("geolocation" in navigator)){S.run.gps="off";return;}
  try{watchId=navigator.geolocation.watchPosition(onFix,onErr,{enableHighAccuracy:true,maximumAge:2000,timeout:30000});}
  catch(e){S.run.gps="off";}}
function stopWatch(){
  if(watchId==null)return;
  try{navigator.geolocation.clearWatch(watchId);}catch(e){}
  watchId=null;}
function onFix(pos){
  if(!S.run)return;
  var c=pos.coords||{},spd=typeof c.speed==="number"&&isFinite(c.speed)&&c.speed>=0?c.speed:null;
  /* The phone's own time for the position, unless it is nowhere near the app's clock. */
  var at=Date.now(),t0=+pos.timestamp||at;if(Math.abs(at-t0)>60000)t0=at;
  var res=addFix(S.run,{lat:c.latitude,lon:c.longitude,acc:c.accuracy,t:t0,spd:spd},cfg(S.run).top);
  var was=S.run.gps;S.run.gps=c.accuracy<=20?"on":c.accuracy<=25?"ok":"weak";
  if(res==="kept"){saveDB();paintRoute();kmSaid();}
  if(was!==S.run.gps)paintGps();
  paintRun();}
/* Each whole kilometre said as it is passed: a tap on the phone, and its time on the
   screen (owner, 28 Oct: "think as a runner"). */
function kmSaid(){
  var r=S.run,n=Math.floor(r.dist/1000);
  if(!(n>(r.kmSaid||0)))return;
  r.kmSaid=n;var sp=splitsOf(r.pts),last=sp[sp.length-1];
  tap("ok");
  toast(t("Kilometre {n}").replace("{n}",n)+(last?" · "+mss(last):""));
  paintSplits();}
function onErr(e){
  if(!S.run)return;
  /* 1 is "permission denied": it will not come back by waiting. Anything else (no fix
     yet, a timeout) may. */
  S.run.gps=e&&e.code===1?"denied":"weak";
  if(e&&e.code===1)stopWatch();
  paintGps();}

/* ---- pause, finish, throw away ---------------------------------------------------- */
function pauseIt(){if(!S.run)return;pauseRun(S.run,Date.now());stopWatch();saveDB();}
function resumeIt(){if(!S.run)return;delete S.run.end;resumeRun(S.run,Date.now());watch();saveDB();}
function discardRun(){stopWatch();S.run=null;keepAwake(false);saveDB();}
/* Finish: the run's own last page (vRunEnd). Nothing to save, it says so instead (owner,
   26 Dec: a run of 0.00 km went to the workout logger, which opened with a warm-up). */
function finishRun(render){
  var r=S.run;if(!r)return;
  pauseRun(r,Date.now());stopWatch();
  if(r.dist<MIN_M&&movingMs(r,Date.now())<60000){saveDB();render();
    askConfirm({title:t("Nothing to save yet"),icon:"route",body:t("Under a minute, and no distance. Carry on when you are ready, or discard it."),
      cta:t("Carry on"),act:"runresume",alt:t("Discard it"),altact:"rundiscard",altbad:true,cancel:t("Go back")});return;}
  r.end=1;saveDB();render();window.scrollTo(0,0);}
var MIN_M=50;
/* The distance: the GPS's, or typed where it had none. */
function metresOf(r){return r.dist>=MIN_M?r.dist:Math.max(0,+r.km||0)*1000;}
function effortRun(v){if(S.run){S.run.rpe=+v;saveDB();}}
function typedKm(v){if(S.run){S.run.km=Math.min(500,Math.max(0,+String(v).replace(",",".")||0));saveDB();paintEnd();}}
/* Saved as its activity, the same kind of entry the logger makes, and back to Training,
   where its card is. */
function saveRun(){
  var r=S.run;if(!r)return;
  var now=Date.now(),act=actOf(r),ms=movingMs(r,now),m=metresOf(r),gps=r.dist>=MIN_M,mins=Math.max(1,Math.round(ms/60000));
  S.run=null;keepAwake(false);
  S.active={id:uid(),date:today(),started:r.started,lastSet:now,activeMs:ms,idx:0,splitId:split().id,dayId:null,dayName:exName(act),
    entries:[{name:act,exId:exIdOf(act),kind:"activity",muscle:actMuscle(act)||"Cardio",planned:{sets:1,lo:0,hi:0},rest:0,grp:null,
      sets:[Object.assign({w:0,r:0,min:mins,km:Math.round(m/10)/100,rpe:r.rpe||6,kcal:outdoorKcal(act,m,ms,lastWeight(),gps)},
        gps?{gps:1,route:thin(r.pts,120).map(function(p){return [p[0],p[1]];})}:{})]}]};
  var id=S.active.id;finishSession(true);
  toast(t("Saved: {x}").replace("{x}",outdoorName(act,true)+" · "+(m>=10?km(m)+" "+t("km")+" · ":"")+mins+" "+t("min")));
  return id;}

/* ---- the screen -------------------------------------------------------------------- */
function gpsWord(g){
  return t(g==="on"?"GPS on":g==="ok"?"GPS fair":g==="weak"?"Weak GPS signal":g==="denied"?"Location is off":g==="off"?"No GPS on this device":"Finding GPS…");}
/* Pace for a run, a walk or a hike; speed for a ride. */
function rate(r,ms){var o=cfg(r);return o.read==="speed"?speedOf(ms,r.dist):paceOf(ms,r.dist);}
function rateNow(r,now){var o=cfg(r);return o.read==="speed"?speedNow(r,now):paceNow(r,now);}
function kcalOf(r,ms){return outdoorKcal(actOf(r),r.dist,ms,lastWeight(),r.pts.length>0);}
/* What the screen says of the session: paused, the GPS still finding itself, standing (the
   clock and the distance wait), or, with nothing of that, the effort asked for. */
function statusOf(r,now){
  if(r.since==null)return t("Paused");
  if(r.gps==="denied"||r.gps==="off")return t("Timed only. Add the distance when you finish.");
  if(!r.pts.length)return t("Finding you… quicker outdoors, with open sky.");
  if(isStanding(r,now))return t("Standing still. It goes on when you do.");
  return zoneLine();}
/* One screen, as the workout's (owner, 26 Dec: "Same for this page, and make sure it functions
   right, and accurate"): the route as it grows, the distance large, the time, the pace now and
   the average in a row, one line, the kilometres, one button. Nothing to scroll and nothing
   drawn that is not true: the streets that stood under the route were not the person's.
   Running, the button is Pause only; paused, Finish and Carry on, so a run is never ended by a
   brush of the screen (owner, 28 Oct). */
/* The last page of a tracked run, in the run's own look: the route, what it came to, how hard
   it was (a hard minute counts for two in the week's cardio, js/engine/cardio.js, and tires
   the legs more, js/coach/recovery.js), and Save. Without a distance from the GPS it is asked
   for here. */
function vRunEnd(){
  var r=S.run,o=cfg(r),act=actOf(r),ms=movingMs(r,Date.now()),m=metresOf(r),gps=r.dist>=MIN_M,spd=o.read==="speed",cur=intensityOf(r.rpe||6)[0];
  var fig=function(id,v,w){return '<div class="run-c"><b class="num" id="'+id+'" dir="ltr">'+v+'</b><span>'+esc(t(w))+'</span></div>';};
  return '<div class="run done'+(gps?' has':'')+(gps&&mapped===r.started&&S.prefs.maps!==false?' mapped':'')+'" data-act="'+esc(act)+'">'
   +'<div class="run-top"><button class="run-x" data-run="leave" aria-label="'+esc(t("End or leave"))+'">'
   +'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'
   +'<h1 class="run-h">'+esc(outdoorName(act,true))+'</h1><i></i></div>'
   +'<div class="run-map" aria-hidden="true">'+(gps?mapSvg(r):'')+'<span class="run-ico">'+actIcon(act,56)+'</span></div>'+(gps?'<p class="run-cr" dir="ltr">© OpenStreetMap · OpenFreeMap</p>':'')
   +'<div class="run-big">'+(gps?'<b class="num" dir="ltr">'+km(m)+'</b>'
     :'<input id="run_km" class="num" type="number" inputmode="decimal" step="0.01" min="0" placeholder="0.00" value="'+(r.km?r.km:"")+'" aria-label="'+esc(t("Distance"))+' '+esc(t("km"))+'">')
   +'<span>'+esc(t(gps?"km":"km · type it in, or leave it out"))+'</span></div>'
   +'<div class="run-grid">'+fig("runT",clock(ms),"Moving time")+fig("runP",(spd?speedOf(ms,m):paceOf(ms,m))||"—",spd?"Average km/h":"Average /km")
   +fig("runK","≈"+fmtN(outdoorKcal(act,m,ms,lastWeight(),gps)),"kcal")+'</div>'
   +'<div class="run-how"><h2>'+esc(t("How hard was it?"))+'</h2><div class="act-int" role="group" aria-label="'+esc(t("How hard was it?"))+'">'
   +INTENSITY.map(function(x){return hb('<button class="'+(cur===x[0]?'on':'')+'" data-runrpe="'+x[0]+'" aria-pressed="'+(cur===x[0])+'">'+esc(t(x[1]))+'</button>');}).join("")+'</div></div>'
   +'<div class="run-ctl"><button class="btn g run-end" data-run="resume">'+esc(t("Carry on"))+'</button>'+goBtn('data-run="save"',esc(t("Save")),"check","run-save")+'</div></div>';}
function paintEnd(){
  var r=S.run;if(!r)return;var ms=movingMs(r,Date.now()),m=metresOf(r),p=document.getElementById("runP"),k=document.getElementById("runK");
  if(p)p.textContent=(cfg(r).read==="speed"?speedOf(ms,m):paceOf(ms,m))||"—";
  if(k)k.textContent="≈"+fmtN(outdoorKcal(actOf(r),m,ms,lastWeight(),r.dist>=MIN_M));}
function vRun(){
  if(S.run.end)return vRunEnd();
  var r=S.run,o=cfg(r),act=actOf(r),going=r.since!=null,now=Date.now(),ms=movingMs(r,now),spd=o.read==="speed",st=statusOf(r,now);
  var fig=function(id,v,w){return '<div class="run-c"><b class="num" id="'+id+'" dir="ltr">'+v+'</b><span>'+esc(t(w))+'</span></div>';};
  return '<div class="run'+(going?'':' paused')+(r.pts.length?' has':'')+(mapped===r.started&&S.prefs.maps!==false?' mapped':'')+'" data-act="'+esc(act)+'">'
   +'<div class="run-top"><button class="run-x" data-run="leave" aria-label="'+esc(t("End or leave"))+'">'
   +'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'
   +'<h1 class="run-h">'+esc(outdoorName(act,true))+'</h1>'
   +'<span class="run-gps '+esc(r.gps||"wait")+'" id="runGps" role="status">'+gpsHtml(r)+'</span></div>'
   +'<div class="run-map" aria-hidden="true">'+mapSvg(r)+'<span class="run-ico">'+actIcon(act,56)+'</span></div><p class="run-cr" dir="ltr">© OpenStreetMap · OpenFreeMap</p>'
   +'<div class="run-big"><b class="num" id="runD" dir="ltr">'+km(r.dist)+'</b><span>'+esc(t("km"))+'</span></div>'
   +'<div class="run-grid">'+fig("runT",clock(ms),"Moving time")+fig("runPn",rateNow(r,now)||"—",spd?"Speed now km/h":"Pace now /km")
   +fig("runP",rate(r,ms)||"—",spd?"Average km/h":"Average /km")+'</div>'
   +'<p class="run-st" id="runSt" role="status">'+esc(st)+'</p>'
   +'<div class="run-splits" id="runSplits">'+splitsHtml(r)+'</div>'
   +'<div class="run-ctl">'+(going?goBtn('data-run="pause"',esc(t("Pause")),"pause","run-play")
     :'<button class="btn g run-end" data-run="finish">'+esc(t("Finish and save"))+'</button>'+goBtn('data-run="resume"',esc(t("Carry on")),"play","run-play"))+'</div></div>';}
/* What today's effort should be, from the cardio stage (engine/zones.js): by feel, with
   the heart rates where the person has their own (no heart-rate sensor is read here). */
function zoneLine(){
  var p=S.profile||{},z=zonesFor(p),st=stageFor(p,S.sessions,today(),{cardio:function(n){var a=actInfo(n);return !!(a&&a.grp==="Cardio");}});
  var z1=z.rows[0],bpm=z1&&z1.max?" (<"+(z1.max+1)+" "+t("bpm")+")":"";
  return t(st.stage===1?"Easy: you can talk the whole way":"Mostly easy, with your stage's intervals")+bpm;}
/* Each whole kilometre's time, the newest first, green where it beat the one before. */
function splitsHtml(r){
  var sp=splitsOf(r.pts),o=cfg(r),ms=movingMs(r,Date.now());
  /* Until there is one, what keeps it accurate; the calories beside it either way. */
  var k='<span class="run-k"><b class="num" id="runK">≈'+fmtN(kcalOf(r,ms))+'</b> '+esc(t("kcal"))+'</span>';
  if(!sp.length||o.read==="speed")return '<p class="run-note">'+k+(r.gps==="denied"||r.gps==="off"?'':'<span>'+esc(t("Keep Bunyan open on the screen: the phone stops the GPS when it is closed."))+'</span>')+'</p>';
  return k+'<ol class="run-sl" aria-label="'+esc(t("Splits"))+'">'
   +sp.map(function(x,i){var d=i?x-sp[i-1]:0;
     return '<li'+(i&&d<0?' class="up"':'')+'><small class="num">'+(i+1)+'</small><b class="num" dir="ltr">'+mss(x)+'</b></li>';}).reverse().join("")+'</ol>';}
/* A split as a runner reads it: 4:52, 12:05, 1:02:10. */
function mss(ms){var s=Math.round(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60);
  return (h?h+":"+String(m).padStart(2,"0"):m)+":"+String(s%60).padStart(2,"0");}
/* The route alone, north up: a glow under it, the line, a mark at each whole kilometre, the
   start ringed, where you are now a dot with a ring that breathes. */
function mapSvg(r){
  var d=routePath(r.pts,W,H,PAD),ends=endsOf(r.pts);
  /* The streets on a layer of their own: the dot breathes on every frame, and in one drawing
     with them it had the whole map painted again each time. data-b: a redraw leaves it be
     (js/ui/patch.js). */
  return '<svg class="run-ms" data-b="run'+r.started+'" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet"><g class="sm" id="runMap"></g></svg>'
   +'<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet">'
   +'<path class="rt-glow" id="runRouteG" d="'+d+'"/><path class="rt" id="runRoute" d="'+d+'"/>'
   +'<g id="runKm">'+kmSvg(r.pts)+'</g>'
   +'<circle class="st" id="runStart" r="6" cx="'+(ends?ends[0]:-20)+'" cy="'+(ends?ends[1]:-20)+'"/>'
   +'<circle class="now-r" id="runNowR" r="14" cx="'+(ends?ends[2]:W/2)+'" cy="'+(ends?ends[3]:H/2)+'"/>'
   +'<circle class="now" id="runNow" r="6" cx="'+(ends?ends[2]:W/2)+'" cy="'+(ends?ends[3]:H/2)+'"/></svg>';}
function kmSvg(pts){
  return kmMarks(pts,W,H,PAD).map(function(m){
    return '<g class="km" transform="translate('+m.x+' '+m.y+')"><circle r="8.5"/><text dy="3.2">'+m.km+'</text></g>';}).join("");}
function endsOf(pts){
  if(!pts.length)return null;
  if(pts.length===1){var q=routeFit(pts,W,H,PAD).at(pts[0][0],pts[0][1]);return [q[0],q[1],q[0],q[1]];}
  var xy=routeXY(pts,W,H,PAD);
  return [xy[0][0],xy[0][1],xy[xy.length-1][0],xy[xy.length-1][1]];}

function clock(ms){
  var s=Math.floor(ms/1000),hh=Math.floor(s/3600),mm=Math.floor(s%3600/60),ss=s%60;
  return (hh?hh+":"+String(mm).padStart(2,"0"):String(mm).padStart(2,"0"))+":"+String(ss).padStart(2,"0");}
function km(m){return (Math.floor(m/10)/100).toFixed(2);}

/* Every second, the numbers only; the route and the splits when a point is added. */
function paintRun(){
  var r=S.run;if(!r)return;
  var now=Date.now(),ms=movingMs(r,now),set=function(id,v){var el=document.getElementById(id);if(el&&el.textContent!==v)el.textContent=v;};
  set("runT",clock(ms));set("runD",km(r.dist));set("runP",rate(r,ms)||"—");set("runPn",rateNow(r,now)||"—");
  set("runK","≈"+fmtN(kcalOf(r,ms)));
  var st=statusOf(r,now),el=document.getElementById("runSt");
  if(el&&el.textContent!==st)el.textContent=st;}
function paintSplits(){var el=document.getElementById("runSplits");if(el&&S.run)el.innerHTML=splitsHtml(S.run);}
function paintRoute(){
  var r=S.run;if(!r)return;
  var d=routePath(r.pts,W,H,PAD),e=endsOf(r.pts);
  ["runRoute","runRouteG"].forEach(function(id){var el=document.getElementById(id);if(el)el.setAttribute("d",d);});
  paintMap();
  var km=document.getElementById("runKm");if(km)km.innerHTML=kmSvg(r.pts);
  if(!e)return;
  var scr=document.querySelector(".run");if(scr)scr.classList.add("has");
  [["runStart",0,1],["runNow",2,3],["runNowR",2,3]].forEach(function(x){
    var el=document.getElementById(x[0]);if(el){el.setAttribute("cx",e[x[1]]);el.setAttribute("cy",e[x[2]]);}});}
/* The streets under it (js/ui/streetmap.js), after the screen is drawn and as the route grows. */
function paintMap(){
  var r=S.run,g=document.getElementById("runMap");if(!r||!g)return;
  if(!r.pts.length||S.prefs.maps===false)return;
  streets(g,r.pts,W,H,PAD,.55,function(on){var e=g.closest(".run");if(e&&on){mapped=r.started;e.classList.add("mapped");}});}
/* Training's last run: the same streets behind its small route (views/train.js lastRunCard). */
function paintCardMap(){
  var g=document.querySelector("#app:not(.stillcopy) .trun-map .sm");if(!g||S.prefs.maps===false)return;
  var pts;try{pts=JSON.parse(g.getAttribute("data-rt"));}catch(e){return;}
  streets(g,pts,120,80,10,.2,null,true);}
/* The map's code is asked for when there is a route to put it under, not at every start. */
var mapped=0,SM=null;
function streets(g,pts,w,h,pad,over,done,bare){
  if(!SM)SM=import("./streetmap.js");
  SM.then(function(m){return m.streets(g,pts,w,h,pad,over,bare);}).then(function(on){if(done)done(on);}).catch(function(){SM=null;});}
function paintGps(){
  var el=document.getElementById("runGps");if(!el||!S.run)return;
  el.className="run-gps "+(S.run.gps||"wait");el.innerHTML=gpsHtml(S.run);}
function gpsHtml(r){return '<span class="vh">'+esc(gpsWord(r.gps))+'</span><i aria-hidden="true">GPS</i>';}

export {discardRun, effortRun, ensureRunWatch, finishRun, paintCardMap, paintRun, pauseIt, resumeIt, saveRun, startRun, typedKm, vRun};
