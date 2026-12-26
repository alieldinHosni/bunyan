/* Bunyan — your own exercise (3.67; owner, 22 Dec: the reference's Create Exercise).

   One sheet, in the order a person thinks of it: what it is called, how it is logged,
   what it is done with, and what it works, drawn as it is chosen (the figure, front and
   back, lights the main muscle and shades the others). Saved, it is in the library
   under that muscle and behaves as one: a timed hold logs seconds, one side at a time
   logs reps per side, and the weekly sets, recovery and the plan count it where its
   muscles say (js/data/exercises.js reads the custom entry for these).

   Only what Bunyan can log honestly is offered. Distance and time belong to an activity
   (Log an activity); an assisted lift would need a negative load the set card does not
   keep; a body-weight share is the library's researched figure (js/engine/lifts.js) and
   is not guessed for one the person invents, so body weight + added weight logs the
   added weight. V.sd: {ph photo, n name, k kind, e equipment, m main muscle, x other muscles}. */
import {t, tm} from "../i18n/dict.js";
import {EQUIP, MUSCLES} from "../data/exercises.js";
import {bodyView} from "../data/bodymap.js";
import {gearArt} from "../data/gearart.js";
import {wUnit} from "../units.js";
import {esc} from "../util.js";
import {glyph} from "./glyphs.js";
import {hb} from "./haptic.js";
import {muscleFig} from "./exfilters.js";
import {V} from "./view.js";

/* How it is logged. [key, name, examples, what each set holds] */
var KINDS=[
  ["strength","Weight & reps","Bench press, rows, curls",["W","Reps"]],
  ["bw","Body weight & reps","Push-ups, dips · add weight if you use it",["+W","Reps"]],
  ["side","One side at a time","One-arm row, lunges · reps for each side",["W","Reps","Each side"]],
  ["timed","Timed hold","Plank, wall sit, dead hang",["Seconds"]]];
var OWN=MUSCLES.filter(function(m){return m!=="Cardio"&&m!=="Sports";});
function chips(a){return a.map(function(c){
  return '<span class="nwx-chip">'+esc(c==="W"?wUnit():c==="+W"?"+"+wUnit():t(c))+'</span>';}).join("");}
/* The camera beside the name (owner, 22 Dec): a photo of the machine, so it is found again.
   The phone offers its camera or its photos. */
function camBtn(id,ph,name){
  return '<label class="nwx-cam'+(ph?' has':'')+'">'+(ph?'<img src="'+esc(ph)+'" alt="">':glyph("camera"))
   +'<input type="file" accept="image/*" id="'+id+'" class="pgfile"'+(name?' data-ex="'+esc(name)+'"':'')+' aria-label="'+esc(t(ph?"Change the photo":"Add a photo"))+'"></label>';}
/* The same camera for a food of their own: in the form beside its name, with a way to take the
   photo out, and on the food's page (id fd_ph; data-ex says which food, empty in a form). */
function foodCam(ph){return camBtn("fd_ph",ph)+(ph?'<button class="nwx-phx" data-fdphx="1">'+esc(t("Remove the photo"))+'</button>':'');}
function foodName1(ph,val){
  return '<div class="nwx-top fdname"><input id="mf_n" class="affield" value="'+esc(val||"")+'" placeholder="'+esc(t("Food name"))+'" autocomplete="off">'
   +'<span class="fdcam">'+foodCam(ph)+'</span></div>';}
function vNewEx(){
  var d=V.sd||{},ok=!!(String(d.n||"").trim()&&d.m);
  var h='<div class="nwx"><h2>'+esc(t("New exercise"))+'</h2>'
   +'<div class="nwx-top"><input id="nx_n" class="nwx-name" type="text" maxlength="60" placeholder="'+esc(t("Exercise name"))+'" value="'+esc(d.n||"")+'"'
   +' autocomplete="off" autocapitalize="words" enterkeyhint="done" aria-label="'+esc(t("Exercise name"))+'">'+camBtn("nx_ph",d.ph)+'</div>'
   +(d.ph?'<button class="nwx-phx" data-nxph="0">'+esc(t("Remove the photo"))+'</button>':'');
  h+='<h3 class="nwx-h">'+esc(t("How it's logged"))+'</h3><div class="nwx-kinds" role="radiogroup" aria-label="'+esc(t("How it's logged"))+'">';
  KINDS.forEach(function(k){var on=d.k===k[0];
    h+='<button class="nwx-kind'+(on?" a":"")+'" role="radio" aria-checked="'+on+'" data-nxk="'+k[0]+'">'
     +'<span class="nwx-kind-t"><b>'+esc(t(k[1]))+'</b><small>'+esc(t(k[2]))+'</small><span class="nwx-chips">'+chips(k[3])+'</span></span>'
     +'<span class="nwx-dot" aria-hidden="true"></span></button>';});
  h+='</div>';
  if(d.k!=="bw"){
    h+='<h3 class="nwx-h">'+esc(t("Equipment"))+'</h3><div class="extray nwx-gear" role="radiogroup" aria-label="'+esc(t("Equipment"))+'">';
    EQUIP.filter(function(q){return q!=="Bodyweight";}).forEach(function(q){var on=d.e===q;
      h+='<button class="extray-t'+(on?" a":"")+'" role="radio" aria-checked="'+on+'" data-nxe="'+q+'">'+gearArt(q)+'<span>'+esc(t(q))+'</span></button>';});
    h+='</div>';}
  /* The figure, lit as it is chosen: what the person is telling the app it works. */
  var lit={};(d.x||[]).forEach(function(m){lit[m]="s";});if(d.m)lit[d.m]="p";
  h+='<h3 class="nwx-h">'+esc(t("Main muscle"))+'</h3>'
   +'<div class="nwx-body" aria-hidden="true">'+bodyView(lit,"f","","","nwx-fig")+bodyView(lit,"b","","","nwx-fig")+'</div>'
   +'<div class="nwx-ms" role="radiogroup" aria-label="'+esc(t("Main muscle"))+'">';
  OWN.forEach(function(m){var on=d.m===m;
    h+='<button class="mtile'+(on?" a":"")+'" role="radio" aria-checked="'+on+'" data-nxm="'+m+'">'
     +'<span class="mtile-f">'+muscleFig(m,"mtile-b")+'</span><span class="mtile-n">'+esc(tm(m))+'</span></button>';});
  h+='</div>';
  if(d.m){
    h+='<h3 class="nwx-h">'+esc(t("Also works"))+' <small>'+esc(t("optional"))+'</small></h3><div class="nwx-xs">';
    OWN.filter(function(m){return m!==d.m;}).forEach(function(m){var on=(d.x||[]).indexOf(m)>=0;
      h+='<button class="pill'+(on?" a":"")+'" aria-pressed="'+on+'" data-nxx="'+m+'">'+esc(tm(m))+'</button>';});
    h+='</div>';}
  h+='</div>'+hb('<button class="btn" id="nxSave" data-nxsave="1"'+(ok?'':' disabled')+'>'+esc(t("Add to my library"))+'</button>');
  return h;}

export {camBtn, foodCam, foodName1, vNewEx};
