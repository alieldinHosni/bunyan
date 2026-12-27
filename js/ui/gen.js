/* Bunyan — a workout made for you (3.68; 3.69: into a program's day as well).
   The rules are js/engine/generate.js. The sheet asks as the reference does, each choice
   with the app's own answer already in it: how long, what to train, with what. The
   muscles are drawn with how recovered each is; a tap takes one off, the + adds one. The
   exercises come with this week's sets and reps, and each can be changed for another
   without touching the rest.

   Two uses, one sheet: from Training it starts now, from what is recovered, outside the
   plan's rotation. From a day of a program (V.sd.day) it fills that day, first with what
   the rest of the program is missing, and is added to it.
   V.sd: {day, mins, focus, ms, gear, seed, skip, list, addm, kit}. */
import {t, tm} from "../i18n/dict.js";
import {exName, planName} from "../i18n/exnames.js";
import {EQUIP, MUSCLES, thumb} from "../data/exercises.js";
import {coverOk, COVERS, dayPicsOf, DAYPICS, gearArt} from "../data/gearart.js";
import {generateWorkout, kitNow, readiness} from "../engine/generate.js";
import {dayLift} from "../engine/blocks.js";
import {allSplits, dayOf, editSplit, ownerOf, S} from "../state.js";
import {cropHtml, cropping} from "./avcrop.js";
import {dayPicSrc, libCover, programCover} from "./views/train.js";
import {esc} from "../util.js";
import {glyph} from "./glyphs.js";
import {hb} from "./haptic.js";
import {muscleFig} from "./exfilters.js";
import {V} from "./view.js";

var MINS=[20,30,45,60,75];
var NOW=[["ready","Recovered"],["full","Full body"],["push","Push"],["pull","Pull"],["legs","Legs"]];
var FILL=[["missing","What's missing"]].concat(NOW.slice(1));
var OWN=MUSCLES.filter(function(m){return m!=="Cardio"&&m!=="Sports"&&m!=="Neck";});
function genNow(swap){
  var d=V.sd||{},day=d.day&&dayOf(d.day);
  return generateWorkout({mins:d.mins,focus:d.focus==="ready"?null:d.focus,ms:d.ms,gear:d.gear,seed:d.seed,skip:d.skip,list:d.list,swap:swap,
    sp:day?ownerOf(day.id):null,day:day?day.id:null});}
/* Why these: the muscles the program trains least, unless they chose; and what a tap leaves alone. */
function genWhy(d,g,hand){
  var ms=g.ex.map(function(e){return e.muscle;}).filter(function(m,i,a){return a.indexOf(m)===i;}).map(function(m){return tm(m).trim().toLowerCase();}).join(S.prefs.lang==="ar"?"، ":", ");
  return (ms?t(!hand&&d.focus==="missing"?"Your program trains these the least: {m}.":"For {m}.").replace("{m}",ms)+" ":"")+(g.had?t("What is already in the day stays."):"");}
/* What a fresh sheet starts from: the session length they gave, or 45 minutes. */
function genStart(day){
  var m=+((S.profile||{}).mins)||45,near=MINS.slice().sort(function(a,b){return Math.abs(a-m)-Math.abs(b-m)||a-b;})[0];
  /* A day with exercises in it already: the first length with room for another. */
  var dy=day&&dayOf(day),used=dy&&dy.ex.length?dayLift(dy):0;
  if(used)near=MINS.filter(function(x){return x>=used+8;})[0]||MINS[MINS.length-1];
  return {day:day||null,mins:near,focus:day?"missing":"ready",ms:null,gear:null,seed:1,skip:{},list:null};}
function vGen(){
  var d=V.sd||{},g=genNow(),fill=!!d.day,dy=fill&&dayOf(d.day),rd=readiness(),kit=kitNow(d);
  var hand=!!(d.ms&&d.ms.length),touched=hand||d.gear||d.focus!==(fill?"missing":"ready")||Object.keys(d.skip||{}).length;
  /* For a day: what is suggested and why comes first, and how to change it waits under it (4.77,
     owner: "I am not sure what this button does differently", nor did the page explain it). */
  var h="",top='<div class="gen"><div class="gen-top"><div><h2>'+esc(fill?t("Suggested for {d}").replace("{d}",planName(dy?dy.name:"")):t("Quick workout"))+'</h2>'
   +'<p class="gen-sub">'+esc(fill?genWhy(d,g,hand):t("For right now, from what's recovered."))+'</p></div></div>';
  if(fill)h+='<h3 class="gen-h">'+esc(t("Time for the whole day"))+'</h3>';
  h+='<div class="gen-row" role="radiogroup" aria-label="'+esc(t("Duration"))+'">'+MINS.map(function(m){var on=d.mins===m;
    return '<button class="pill'+(on?" a":"")+'" role="radio" aria-checked="'+on+'" data-genmins="'+m+'"><span class="num">'+m+'</span> '+esc(t("min"))+'</button>';}).join("")+'</div>';
  if(fill)h+='<h3 class="gen-h">'+esc(t("What to train"))+'</h3>';
  h+='<div class="gen-row" role="radiogroup" aria-label="'+esc(t("Focus"))+'">'+(fill?FILL:NOW).map(function(f){var on=!hand&&d.focus===f[0];
    return '<button class="pill'+(on?" a":"")+'" role="radio" aria-checked="'+on+'" data-genfocus="'+f[0]+'">'+esc(t(f[1]))+'</button>';}).join("")+'</div>';
  /* The kit, as one line that opens: what is ticked is what the workout may use. */
  h+='<button class="gen-kit" data-genkit="1" aria-expanded="'+!!d.kit+'">'+gearArt(kit&&kit.filter(function(k){return k!=="Bodyweight";})[0]||"Barbell","gen-kit-i")
   +'<span>'+esc(!kit||!kit.length?t("All equipment"):kit.filter(function(k){return k!=="Bodyweight";}).map(function(k){return t(k);}).join(S.prefs.lang==="ar"?"، ":", ")||t("Bodyweight"))+'</span>'
   +'<svg class="exbar-c" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(d.kit?"M6 15l6 -6l6 6":"M6 9l6 6l6 -6")+'"/></svg></button>';
  if(d.kit)h+='<div class="extray" role="group" aria-label="'+esc(t("Equipment"))+'" data-k="genkit">'+EQUIP.map(function(q){
    var on=q==="Bodyweight"||!kit||!kit.length||kit.indexOf(q)>=0;
    return '<button class="extray-t'+(on?" a":"")+'" data-gengear="'+q+'" aria-pressed="'+on+'"'+(q==="Bodyweight"?' disabled':'')+'>'+gearArt(q)+'<span>'+esc(t(q))+'</span></button>';}).join("")+'</div>';
  var on={};g.targets.forEach(function(x){on[x.m]=1;});
  h+='<div class="gen-hd"><h3 class="gen-h">'+esc(t("Target muscles"))+'</h3>'+(touched?'<button class="tlink" data-genreset="1">'+esc(t("Reset"))+'</button>':'')+'</div>'
   +'<div class="gen-ms">'+g.targets.map(function(x){
    return '<button class="mtile gen-m" data-k="gm:'+x.m+'" data-genrm="'+x.m+'"'+(g.targets.length<2?' disabled':'')+' aria-label="'+esc(t("Take off {m}").replace("{m}",tm(x.m)))+'"><span class="mtile-f">'+muscleFig(x.m,"mtile-b")
     +'<i class="gen-x" aria-hidden="true">×</i>'+(fill?'':'<span class="mtile-r num '+(x.pct>=100?"ok":x.pct>=70?"mid":"low")+'">'+x.pct+'%</span>')+'</span><span class="mtile-n">'+esc(tm(x.m))+'</span></button>';}).join("")
   +'<button class="mtile gen-add" data-k="gm:+" data-genaddm="1" aria-expanded="'+!!d.addm+'"><span class="mtile-f"><svg class="mfig-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><span class="mtile-n">'+esc(t("Add"))+'</span></button></div>';
  if(d.addm)h+='<div class="gen-pick" data-k="genpick">'+OWN.filter(function(m){return !on[m];}).map(function(m){
    return '<button class="pill" data-genput="'+m+'">'+esc(tm(m))+(fill||rd(m)>=100?'':' <small class="num">'+rd(m)+'%</small>')+'</button>';}).join("")+'</div>';
  if(g.tired)h+='<p class="gen-note">'+esc(t("Nothing here is fully recovered yet: these are the most recovered. Keep it light, or rest."))+'</p>';
  if(hand&&g.left.length)h+='<p class="gen-note">'+esc(t("No room for {m} in {n} min.").replace("{m}",g.left.map(function(m){return tm(m).trim().toLowerCase();}).join(S.prefs.lang==="ar"?"، ":", ")).replace("{n}",d.mins))+'</p>';
  var opts=h;h=top+(fill?"":opts);
  if(!g.ex.length)
    return h+(fill?opts:"")+'<p class="gen-none">'+esc(g.had?t("This day already fills {n} min. Pick a longer time to add more.").replace("{n}",d.mins):t("Nothing in the library fits that with your equipment and what you're working around. Try another focus."))+'</p></div>';
  h+='<h3 class="gen-h"><span class="num">'+g.ex.length+'</span> '+esc(t(g.ex.length===1?"exercise":"exercises"))+(g.had?' · '+esc(t("the day comes to")):' ·')+' <span class="num">'+g.mins+'</span> '+esc(t("min"))+'</h3><div class="card tdays gen-list">';
  g.ex.forEach(function(e){
    h+='<div class="gen-l" data-k="gen:'+esc(e.name)+'"><button class="trow libtrow" data-exdetail="'+esc(e.name)+'">'+thumb(e.name,52,true)
     +'<span><span class="trow-n">'+esc(exName(e.name))+'</span><span class="trow-s"><span class="num">'+e.sets+' × '+e.lo+(e.hi&&e.hi!==e.lo?'–'+e.hi:'')+'</span> · '+esc(tm(e.muscle))+'</span></span></button>'
     +'<button class="gen-sw" data-genswap="'+esc(e.name)+'" aria-label="'+esc(t("Swap {x} for another").replace("{x}",exName(e.name)))+'">'+glyph("swap")+'</button></div>';});
  h+='</div>'+(fill?'<button class="gen-kit gen-more" data-genopts="1" aria-expanded="'+!!d.opts+'"><span>'+esc(t("Change time, muscles or equipment"))+'</span>'
    +'<svg class="exbar-c" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(d.opts?"M6 15l6 -6l6 6":"M6 9l6 6l6 -6")+'"/></svg></button>'+(d.opts?opts:""):"")+'</div>'+hb('<div class="gen-act"><button class="btn g" data-genagain="1">'+esc(t(fill?"Show others":"Another one"))+'</button>'
   +(fill?'<button class="btn" data-gendo="day">'+esc(t(g.ex.length===1?"Add it":"Add these {n}").replace("{n}",g.ex.length))+'</button>'
     :'<button class="btn" data-gendo="start"'+(S.active&&S.active.entries.length?' disabled':'')+'>'+esc(t(S.active?"Add to this workout":"Start workout"))+'</button>')+'</div>');
  return h;}

/* ---- a new program (3.69; owner, 22 Dec: the reference's Create Program).
   One sheet: its name, how many days a week, and whether Bunyan fills it. Filled, it is
   built by the plan builder itself (engine/plan.js generatePlan) for that many days, with
   the person's goal, experience, time, equipment and limits; empty, each day waits with
   its own ways to fill it. Either way it opens in the builder, and nothing is trained
   from it until it is made active. V.sd: {n name, days}. */
function vNewProg(){
  var d=V.sd||{},n=d.days||3;
  return '<div class="npg"><h2>'+esc(t("New program"))+'</h2>'
   +'<input id="np_n" class="nwx-name" type="text" maxlength="40" placeholder="'+esc(t("Give it a name"))+'" value="'+esc(d.n||"")+'" autocomplete="off" autocapitalize="words" enterkeyhint="done" aria-label="'+esc(t("Program name"))+'">'
   +'<h3 class="nwx-h">'+esc(t("Days a week"))+'</h3><div class="bcount-c npg-d" role="radiogroup" aria-label="'+esc(t("Days a week"))+'">'
   +[2,3,4,5,6].map(function(x){return '<button class="'+(x===n?'on':'')+'" role="radio" aria-checked="'+(x===n)+'" data-npdays="'+x+'"><span class="num">'+x+'</span></button>';}).join("")+'</div>'
   /* Its picture (owner, 25 Dec): Automatic unless they want another; one of the app's or their own. */
   +'<h3 class="nwx-h">'+esc(t("Program cover"))+'</h3><button class="cvrow" data-covpick="new">'+programCover({cover:d.cover||null,days:[]},"")
   +'<span><b>'+esc(coverName(d.cover))+'</b><small>'+esc(t("Change cover"))+'</small></span><span class="ico ico-chev" aria-hidden="true"></span></button></div>'
   +hb('<div class="npg-a"><button class="btn" data-npgo="fill">'+esc(t("Fill it for me"))+'</button>'
   +'<p class="tiny">'+esc(t("Built for your goal, time and equipment. You can change anything."))+'</p>'
   +'<button class="btn g" data-npgo="empty">'+esc(t("Start empty"))+'</button></div>');}

/* What a cover is called: the template it belongs to, their photo, or Automatic. */
function coverName(c){
  if(/^own:/.test(c||""))return t("My photo");
  if(/^day:/.test(c||"")){var dp=DAYPICS.filter(function(x){return x[0]===c.slice(4);})[0];return dp?exName(dp[1]):t("Automatic");}
  var id=(c||"").slice(4),p=id&&allSplits().filter(function(x){return x.id===id;})[0];
  return p?planName(p.name):t("Automatic");}
/* The picker ("covpick"): for a program being made (V.sd.np) or one of theirs (V.sd.id). A
   tap on a picture is the choice; there is nothing to confirm. */
function vCoverPick(){
  if(cropping())return '<h2>'+esc(t("Place your photo"))+'</h2><p class="tiny">'+esc(t("Drag to move it, pinch to zoom."))+'</p>'+cropHtml().replace("data-avcancel","data-cvcancel").replace("data-avsave","data-cvsave");
  var d=V.sd||{},sp=d.id&&editSplit(d.id),day=sp&&d.day?sp.days.filter(function(x){return x.id===d.day;})[0]:null;
  var cur=coverOk(day?day.pic:sp?sp.cover:d.np&&d.np.cover)||"",auto=day&&!cur?dayPicsOf(sp)[day.id]:null;
  /* The workout photos: for a day, and for a program too. The one Automatic gives is framed. */
  var seen={},photos='<div class="cvgrid ph">'+DAYPICS.map(function(p){var on=cur==="day:"+p[0],is=auto&&auto.id===p[0],n=exName(p[1]);seen[n]=(seen[n]||0)+1;
     return hb('<button class="cv'+(on?' on':is?' is':'')+'" data-cover="day:'+p[0]+'" aria-pressed="'+on+'" aria-label="'+esc(n+(seen[n]>1?" "+seen[n]:""))+'"><img class="ph" src="'+dayPicSrc(p[0])+'" alt="" width="720" height="480" decoding="async">'+(on?'<i>'+glyph("check")+'</i>':'')+'</button>');}).join("")+'</div>';
  return '<h2>'+esc(day?planName(day.name):t("Program cover"))+'</h2><div class="avopts">'
   +'<label class="avopt'+(/^own:/.test(cur)?' on':'')+'"><input type="file" accept="image/*" id="cv_file" class="pgfile" aria-label="'+esc(t("Choose my own photo"))+'"><span class="avopt-i">'+glyph("camera")+'</span>'
   +'<span class="avopt-t"><b>'+esc(t("Choose my own photo"))+'</b><small>'+esc(t("It stays on this phone: not in a backup, not shared."))+'</small></span></label>'
   +'<button class="avopt'+(cur?'':' on')+'" data-cover="auto" aria-pressed="'+!cur+'"><span class="avopt-i">'+glyph("spark")+'</span>'
   +'<span class="avopt-t"><b>'+esc(t("Automatic"))+'</b><small>'+esc(t(day?"From what the day trains":"From what the program trains"))+'</small></span></button></div>'
   +(day?'<h3 class="nwx-h">'+esc(t("Workout photos"))+'</h3>'+photos:'<h3 class="nwx-h">'+esc(t("Bunyan covers"))+'</h3><div class="cvgrid">'+COVERS.map(function(id){var on=cur==="lib:"+id;
     return hb('<button class="cv'+(on?' on':'')+'" data-cover="'+id+'" aria-pressed="'+on+'" aria-label="'+esc(coverName("lib:"+id))+'"><img src="'+libCover(id)+'" alt="" width="360" height="184" decoding="async">'+(on?'<i>'+glyph("check")+'</i>':'')+'</button>');}).join("")+'</div><h3 class="nwx-h">'+esc(t("Workout photos"))+'</h3>'+photos);}

export {vCoverPick, genNow, genStart, vGen, vNewProg};
