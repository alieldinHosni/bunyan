/* Bunyan — the picture a program wears (owner, 25 Dec: "each program has its own picture,
   when the user or the app choose the user program it shows on the training page"; and for
   a customised one, a picture from the library or the person's own).

   program.cover (js/schema.js) is what the person chose, and only that:
     "lib:<template id>"   one of the app's pictures
     "own:<photo id>"      their photo, in js/photostore.js, on this phone only
   Missing means Automatic: the template it came from; else the picture of the template it
   is shaped like, read from its exercises and never from its name, so a week the app built
   has a picture too. Nothing is stored for Automatic: change the program and it follows.

   The view decides how a picture looks. This only says which. */
import {exRec, muscleOf} from "../data/exercises.js";
import {isActivity} from "../data/activities.js";

/* One picture for each template (js/data/splits.js PRESETS). */
var COVERS=["ap","arnold","ppl","ul","fb","bw","bro","sl5","db","glute","ppl3","foot","fl"];
var LOWER={Quads:1,Hamstrings:1,Glutes:1,Calves:1,Adductors:1};
var PUSH={Chest:1,Shoulders:1,Triceps:1},PULL={Back:1,Biceps:1};

/* What a chosen cover may be, or null: what arrives from a backup or another phone is checked. */
function coverOk(c){
  var m=typeof c==="string"&&/^(lib|own):([A-Za-z0-9_-]{1,60})$/.exec(c);
  return m&&(m[1]==="own"||COVERS.indexOf(m[2])>=0)?c:null;}

/* The template a program is shaped like, from its exercises; null with none. */
function likeTemplate(sp){
  var days=(sp.days||[]).map(function(d){return (d.ex||[]).filter(function(e){return e&&e.name;});}).filter(function(x){return x.length;});
  if(!days.length)return null;
  var lifts=[].concat.apply([],days).filter(function(e){return !isActivity(e.name);});
  if(!lifts.length)return "fl";
  var kit=lifts.map(function(e){var r=exRec(e.name);return r?r.e:"";});
  if(kit.every(function(k){return k==="Bodyweight";}))return "bw";
  if(kit.every(function(k){return k==="Dumbbell"||k==="Bodyweight";}))return "db";
  var push=0,pull=0,lower=0,upper=0;
  days.forEach(function(x){
    var n={push:0,pull:0,lower:0};
    x.forEach(function(e){if(isActivity(e.name))return;var m=muscleOf(e.name);
      if(LOWER[m])n.lower++;else if(PUSH[m])n.push++;else if(PULL[m])n.pull++;});
    var up=n.push+n.pull,all=up+n.lower;if(!all)return;
    /* A day belongs to a half when four in five of its lifts do: one stray lift does not
       make a leg day a full-body one. */
    if(n.lower>=all*.8)lower++;
    else if(up>=all*.8){if(n.push>=up*.65)push++;else if(n.pull>=up*.65)pull++;else upper++;}});
  if(push&&pull)return "ppl";
  if(lower&&(upper||push||pull))return "ul";
  return "fb";}

/* → {kind:"lib",id} · {kind:"own",id} · null when the program has no exercises.
   noOwn: their photo could not be read (another phone, a restored backup): Automatic. */
function coverOf(sp,noOwn){
  if(!sp)return null;
  var c=coverOk(sp.cover),k=c&&c.slice(0,3),id=c&&c.slice(4);
  if(k==="lib"||k==="own"&&!noOwn)return {kind:k,id:id};
  if(!(sp.days||[]).some(function(d){return (d.ex||[]).length;}))return null;
  var from=sp.from||sp.id;
  return {kind:"lib",id:COVERS.indexOf(from)>=0?from:likeTemplate(sp)};}

export {COVERS, coverOf, coverOk};
