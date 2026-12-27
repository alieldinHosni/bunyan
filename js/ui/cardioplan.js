/* Bunyan — cardio in the plan, drawn (3.74; the figures are js/engine/cardio.js's)
   cardioPlanCard(sp)  under what the week trains, on My program: this week's minutes done
                       against its aim, what the program holds, and the way to change it; a
                       week done in full offers the next one up
   vCardio(d)          the sheet "cardio": where it goes, what kind, how many minutes a week,
                       and what that puts in the week before it is saved */
import {t} from "../i18n/dict.js";
import {actIcon} from "../data/activities.js";
import {cardioWeek, goalMin, planned, stepMin} from "../engine/cardio.js";
import {avoids, limitsOf, placeCardio} from "../engine/plan.js";
import {wdName, weekOrder} from "../engine/schedule.js";
import {exName} from "../i18n/exnames.js";
import {cardioOn} from "../data/gearart.js";
import {S} from "../state.js";
import {esc, num} from "../util.js";
import {hb} from "./haptic.js";

var KINDS=["Walking","Running","Cycling","Bicycling, Stationary","Swimming","Elliptical Trainer","Rowing, Stationary","Stairmaster"];
function n(x){return '<span class="num">'+x+'</span>';}
function fill(s,o){s=esc(t(s));Object.keys(o).forEach(function(k){s=s.replace("{"+k+"}",o[k]);});return s;}
function wdays(wd){var o=weekOrder();return wd.slice().sort(function(a,b){return o.indexOf(a)-o.indexOf(b);}).map(function(w){return wdName(w);}).join(S.prefs&&S.prefs.lang==="ar"?"، ":", ");}
function bar(w){
  var top=Math.max(w.aim,w.plan,w.done,1),p=function(x){return Math.min(100,Math.round(x/top*100));};
  return '<div class="cpl-bar" role="img" aria-label="'+esc(t("{d} of {s} minutes done").replace("{d}",w.done).replace("{s}",w.aim))+'"><i class="pl" style="width:'+p(w.plan)+'%"></i><i class="dn" style="width:'+p(w.done)+'%"></i><b style="inset-inline-start:'+p(w.aim)+'%"></b></div>';}
function cardioPlanCard(sp){
  var w=cardioWeek(),pl=planned(sp),d=sp.days.filter(function(x){return x.cardio;})[0],line;
  if(!pl.eq)line=fill("None in your program yet. {n} easy minutes this week is a good start.",{n:n(w.step)});
  else if(d&&d.wd&&d.wd.length){var m=num(d.ex[0]&&d.ex[0].min),more=pl.raw-m*d.wd.length;
    line=esc(wdays(d.wd))+' · '+n(m)+' '+esc(t(d.wd.length>1?"min each":"min"))+' · '+esc(exName(d.ex[0]?d.ex[0].name:"Walking"))
     /* What the goal's own finishers add, or the day looked like all there is. */
     +(more>=5?' · '+fill("{n} min after lifting",{n:n(more)}):'');}
  else line=fill("{n} minutes a week, after your lifting",{n:n(pl.raw)});
  /* Ready for more than the program holds: offered where there is room for it, and to
     someone who set the minutes themselves only once they have been doing them. */
  var c=(S.profile||{}).cardio,up=c&&c.mode&&c.mode!=="none"&&pl.eq&&w.step>pl.eq&&(!w.own||w.lately.eq>=pl.eq*.9)
    &&planned(placedOn(sp,Object.assign({},c,{min:w.step}))).eq>pl.eq?w.step:0;
  return '<section class="cpl" data-k="cpl" aria-label="'+esc(t("Cardio"))+'"><div class="cpl-h"><span class="cpl-i" aria-hidden="true">'+actIcon(c&&c.name||"Walking",22)+'</span><div><h2 class="tsec-h">'+esc(t("Cardio"))+'</h2><p>'+line+'</p></div>'
   +'<b class="cpl-n" dir="ltr">'+n(w.done)+'<small>/'+w.aim+' '+esc(t("min"))+'</small></b></div>'+bar(w)
   +'<p class="cpl-s">'+(w.plan&&w.done>=w.plan?'<b>'+esc(t("This week's cardio is done."))+'</b> ':'')+fill(w.aim<w.goal?"This week, on the way to {g} minutes a week. A hard minute counts for two.":"This week. {g} minutes a week is the full amount for your goal. A hard minute counts for two.",{g:n(w.goal)})+'</p>'
   +(up?'<button class="btn" data-cardioup="'+up+'">'+fill("Step up to {n} minutes a week",{n:n(up)})+'</button>':'')
   +'<button class="btn g" data-cardioset="1">'+esc(t(pl.eq?"Change cardio":"Add cardio to my plan"))+'</button></section>';}

/* What the sheet starts from: the choice saved, else this week's aim on its own days. */
function cardioDraft(sp){var c=(S.profile||{}).cardio||{},held=planned(sp).eq;
  return {mode:c.mode&&c.mode!=="none"?c.mode:sp.schedule==="week"?"days":"after",name:c.name||"Walking",min:num(c.min)||held||stepMin(),was:!!(c.mode&&c.mode!=="none")};}
/* The week as it would be, tried on a copy. */
function tryIt(sp,d){return placeCardio(JSON.parse(JSON.stringify(sp)),{mode:d.mode,name:d.name,min:d.min});}
function placedOn(sp,c){var x=JSON.parse(JSON.stringify(sp));placeCardio(x,c);return x;}
function vCardio(d,sp){
  var lim=limitsOf(S.profile),w=cardioWeek(),r=tryIt(sp,d),week=sp.schedule==="week",goal=goalMin();
  var kinds=KINDS.filter(function(k){return !avoids(k,lim);});
  var says;
  if(!r.n)says=t(d.mode==="after"?"Your sessions have no time left for it. Put it on its own days, or make your sessions longer.":r.short?"Every day of your week is a training day. Put it after your lifting.":"What your program already holds covers this.");
  var h='<h2>'+esc(t("Cardio in your plan"))+'</h2><p class="sub cpl-sub">'+fill("This week: {d} of {s} minutes. Building up to {g} a week.",{d:n(w.done),s:n(w.aim),g:n(goal)})+'</p>'
   +'<div class="cpl-seg" role="radiogroup" aria-label="'+esc(t("Where it goes"))+'">'+[["days","On its own days"],["after","After lifting"]].map(function(x){var on=d.mode===x[0];
     return '<button role="radio" aria-checked="'+on+'" class="'+(on?'on':'')+'" data-cpmode="'+x[0]+'"'+(x[0]==="days"&&!week?' disabled':'')+'>'+esc(t(x[1]))+'</button>';}).join("")+'</div>'
   +'<div class="cpl-ks" role="radiogroup" aria-label="'+esc(t("What kind"))+'">'+kinds.map(function(k){var on=d.name===k;
     return '<button role="radio" aria-checked="'+on+'" class="'+(on?'on':'')+'" data-cpname="'+esc(k)+'">'+actIcon(k,24)+'<span>'+esc(exName(k))+'</span></button>';}).join("")+'</div>'
   +'<div class="cpl-min"><span>'+esc(t("Minutes a week"))+'</span>'+hb('<button data-cpmin="-5" aria-label="'+esc(t("Less"))+'">−</button>')+'<b class="num" aria-live="polite">'+d.min+'</b>'+hb('<button data-cpmin="5" aria-label="'+esc(t("More"))+'">+</button>')+'</div>'
   +(d.min>w.step?'<p class="cpl-warn">'+fill("More than your last weeks lead up to. {n} is the most to add safely now: a tenth more a week.",{n:n(w.step)})+'</p>':'')
   +'<div class="cpl-out" data-k="cplout">'+(r.n?'<b>'+(r.wd?esc(wdays(r.wd))+' · '+n(r.per[0])+' '+esc(t("min each")):fill("{n} minutes across {k} sessions",{n:n(r.raw),k:n(r.n)}))+'</b><p>'
      +esc(t("Easy: you can talk the whole way. Easy work doesn't hold your muscles back; a hard run or match does, and Bunyan counts it."))+(r.short?' '+esc(t("Your sessions have room for only part of it.")):'')+'</p>':'<p>'+esc(says)+'</p>')+'</div>'
   +'<button class="btn" data-cpsave="1"'+(r.n?'':' disabled')+'>'+esc(t(d.was?"Update my plan":"Put it in my plan"))+'</button>'
   +(d.was?'<button class="btn d" data-cpsave="none">'+esc(t("Take cardio out"))+'</button>':'');
  return h;}

export {cardioDraft, cardioPlanCard, vCardio};
