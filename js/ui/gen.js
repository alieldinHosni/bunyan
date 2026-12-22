/* Bunyan — a quick workout, made now (3.68; js/engine/generate.js has the rules).

   The sheet: how long and what to train as two rows of choices, the muscles it targets
   drawn with how recovered each is (the coach's own figures), the exercises with their
   pictures and this week's sets and reps, and the time it takes. "Another one" draws a
   different set of the best picks; Start begins it as a workout outside the plan, which
   leaves the plan's rotation where it was. V.sd: {mins, focus, seed}. */
import {t, tm} from "../i18n/dict.js";
import {exName} from "../i18n/exnames.js";
import {thumb} from "../data/exercises.js";
import {generateWorkout} from "../engine/generate.js";
import {S, travelGear} from "../state.js";
import {esc} from "../util.js";
import {hb} from "./haptic.js";
import {muscleFig} from "./exfilters.js";
import {V} from "./view.js";

var MINS=[30,45,60,75];
var FOCI=[["ready","Most recovered"],["push","Push"],["pull","Pull"],["legs","Legs"],["full","Full body"]];
function genNow(){var d=V.sd||{};return generateWorkout({mins:d.mins||45,focus:d.focus==="ready"?null:d.focus,seed:d.seed||1});}
function vGen(){
  var d=V.sd||{},g=genNow(),gear=travelGear()||S.gear;
  var h='<div class="gen"><h2>'+esc(t("Quick workout"))+'</h2>'
   +'<p class="gen-sub">'+esc(t("Made now from what's recovered, your equipment and this week's phase."))+'</p>';
  h+='<div class="gen-row" role="radiogroup" aria-label="'+esc(t("Duration"))+'">'+MINS.map(function(m){var on=(d.mins||45)===m;
    return '<button class="pill'+(on?" a":"")+'" role="radio" aria-checked="'+on+'" data-genmins="'+m+'"><span class="num">'+m+'</span> '+esc(t("min"))+'</button>';}).join("")+'</div>';
  h+='<div class="gen-row" role="radiogroup" aria-label="'+esc(t("Focus"))+'">'+FOCI.map(function(f){var on=(d.focus||"ready")===f[0];
    return '<button class="pill'+(on?" a":"")+'" role="radio" aria-checked="'+on+'" data-genfocus="'+f[0]+'">'+esc(t(f[1]))+'</button>';}).join("")+'</div>';
  h+='<h3 class="gen-h">'+esc(t("Target muscles"))+'</h3><div class="gen-ms">'+g.targets.map(function(x){
    return '<div class="gen-m"><span class="mtile-f">'+muscleFig(x.m,"mtile-b")+'</span>'
     +'<span class="gen-p num'+(x.pct>=100?" ok":"")+'">'+x.pct+'%</span><span class="mtile-n">'+esc(tm(x.m))+'</span></div>';}).join("")+'</div>'
   +(g.tired?'<p class="gen-note">'+esc(t("Nothing here is fully recovered yet: these are the most recovered. Keep it light, or rest."))+'</p>':'');
  if(!g.ex.length){
    h+='<p class="gen-none">'+esc(t("Nothing in the library fits that with your equipment and what you're working around. Try another focus."))+'</p></div>';
    return h;}
  h+='<h3 class="gen-h"><span class="num">'+g.ex.length+'</span> '+esc(t("exercises"))+' · <span class="num">'+Math.round(g.mins)+'</span> '+esc(t("min"))
   +(gear&&gear.length?' <small>· '+esc(t("matched to your equipment"))+'</small>':'')+'</h3><div class="card tdays gen-list">';
  g.ex.forEach(function(e){
    h+='<button class="trow libtrow" data-k="gen:'+esc(e.name)+'" data-exdetail="'+esc(e.name)+'">'+thumb(e.name,52,true)
     +'<span><span class="trow-n">'+esc(exName(e.name))+'</span><span class="trow-s"><span class="num">'+e.sets+' × '+e.lo+(e.hi&&e.hi!==e.lo?'–'+e.hi:'')+'</span> · '+esc(tm(e.muscle))+'</span></span>'
     +'<span class="ico ico-chev" aria-hidden="true"></span></button>';});
  h+='</div></div>'+hb('<div class="gen-act"><button class="btn g" data-genagain="1">'+esc(t("Another one"))+'</button>'
   +'<button class="btn" data-genstart="1"'+(S.active?' disabled':'')+'>'+esc(t("Start workout"))+'</button></div>');
  return h;}

export {genNow, vGen};
