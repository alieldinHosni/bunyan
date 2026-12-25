/* Bunyan — the equipment, drawn (3.66; owner, 22 Dec: the reference's equipment list
   with a picture of each, in Bunyan's own line style rather than borrowed art).
   One drawing per kind of kit the library files exercises under (js/data/exercises.js
   EQUIP), on a 48 grid, stroked in currentColor so a theme colours them. */
var GEAR={
  Bodyweight:'<circle cx="24" cy="9" r="4"/><path d="M24 14v14M12 19l12 3l12 -3M24 28l-7 13M24 28l7 13"/>',
  Barbell:'<path d="M5 24h38"/><rect x="9" y="14" width="4" height="20" rx="1.5"/><rect x="35" y="14" width="4" height="20" rx="1.5"/><rect x="14" y="18" width="3" height="12" rx="1"/><rect x="31" y="18" width="3" height="12" rx="1"/>',
  Dumbbell:'<path d="M17 24h14"/><path d="M15 15h-4l-5 4.5v9l5 4.5h4z"/><path d="M33 15h4l5 4.5v9l-5 4.5h-4z"/>',
  Cable:'<path d="M10 6v36M5 42h12M10 8h24"/><circle cx="34" cy="11" r="3"/><path d="M34 14v15M29 29h10"/><rect x="13" y="30" width="9" height="10" rx="1"/><path d="M13 35h9"/>',
  Machine:'<path d="M8 42h30"/><path d="M14 42v-11h16"/><path d="M14 31v-17h-3"/><path d="M30 31l7 -15h4"/><path d="M20 26h6"/>',
  Kettlebell:'<path d="M17 23v-6a7 7 0 0 1 14 0v6"/><circle cx="24" cy="31" r="11"/>',
  Band:'<path d="M15 10c-5 10 -5 19 0 28M33 10c5 10 5 19 0 28"/><path d="M15 38c5 4 13 4 18 0"/><path d="M10 6h10M28 6h10M15 6v4M33 6v4"/>',
  Other:'<circle cx="24" cy="24" r="15"/><path d="M9 24h30M24 9c-6 8 -6 22 0 30M24 9c6 8 6 22 0 30"/>'
};
function gearArt(k,cls){
  return '<svg class="gart'+(cls?" "+cls:"")+'" viewBox="0 0 48 48" aria-hidden="true" focusable="false">'+(GEAR[k]||GEAR.Other)+'</svg>';}
export {gearArt};

/* Artwork is decoration. Match the actual exercises, never a translated title,
   program position, goal or assumed gym. Unknown gear keeps the live figure. */
import {exRec, muscleOf} from "./exercises.js";
import {isActivity} from "./activities.js";


const objects=new Map([
  ["Barbell Bench Press - Medium Grip","bench"],["Barbell Bench Press","bench"],
  ["Hack Squat","hack-squat"],["Romanian Deadlift","barbell"],
  ["Barbell Deadlift","barbell"],["Barbell Squat","barbell"],
  ["Pullups","pull-up"],["Chin-Up","pull-up"],
  ["Running, Treadmill","treadmill"],["Walking, Treadmill","treadmill"],
  ["Jogging, Treadmill","treadmill"]
]);
/* The drawing of exactly this exercise's equipment, or "" (the workout, one at a time). */
function visualOf(name){return objects.get(name)||"";}
function equipment(name){
  const exact=objects.get(name);
  if(exact)return exact;
  const rec=exRec(name);
  if(rec&&rec.e==="Dumbbell")return "dumbbells";
  if(rec&&rec.e==="Barbell")return "barbell";
  return "";
}

/* Give a day's opening lift first choice. Reserve the other opening lifts
   before looking further down a repeated day's exercise list. No persistence. */
function dayObjects(days){
  const used=new Set(),result=new Map();
  function take(day,ex){
    const key=equipment(ex.name);
    if(!key||used.has(key))return false;
    result.set(day,key);used.add(key);return true;
  }
  for(const day of days)if(day.ex.length)take(day,day.ex[0]);
  for(const day of days)if(!result.has(day))day.ex.slice(1).some(ex=>take(day,ex));
  return result;
}

export {dayObjects, visualOf};

/* The picture a program wears (owner, 25 Dec: "each program has its own picture,
   when the user or the app choose the user program it shows on the training page"; and for
   a customised one, a picture from the library or the person's own).

   program.cover (js/schema.js) is what the person chose, and only that:
     "lib:<template id>"   one of the app's pictures
     "own:<photo id>"      their photo, in js/photostore.js, on this phone only
   Missing means Automatic: the template it came from; else the picture of the template it
   is shaped like, read from its exercises and never from its name, so a week the app built
   has a picture too. Nothing is stored for Automatic: change the program and it follows.

   The view decides how a picture looks. This only says which. */

/* One picture for each template (js/data/splits.js PRESETS). */
var COVERS=["ap","arnold","ppl","ul","fb","bw","bro","sl5","db","glute","ppl3","foot","fl"];
var LOWER={Quads:1,Hamstrings:1,Glutes:1,Calves:1,Adductors:1};
var PUSH={Chest:1,Shoulders:1,Triceps:1},PULL={Back:1,Biceps:1};

/* A photo for each workout day (owner, 25 Dec: "different pictures for the different
   workout days … each one is relevant to the day title"), by ChatGPT for the owner:
   img/days/<id>.webp, 3:2. The id is the template's day it was made for; then the exercise
   it shows, its half of the body, and "x" when it needs a gym. A new photo is one line here
   and one in sw.js. */
/* The last five are bare-chested ("bare"): offered to be chosen, never put on a day by the app
   (owner, 26 Dec, of Training's card: "the ones here at the very front need to be not
   revealing"). Long trousers and sleeves lead, taken first where several fit a day equally. */
var DAYPICS=[["fb-1","Wide-Grip Lat Pulldown","pull","x"],["fb-2","Romanian Deadlift","lower","x"],["fb-3","Hack Squat","lower","x"],
  ["bw-1","Pushups","push"],["bw-2","Pullups","pull"],["bw-3","Bodyweight Squat","lower"],
  ["bw-4","Plank","core"],["bro-2","Barbell Deadlift","pull","x"],["bro-3","Standing Military Press","push","x"],
  ["bro-4","Barbell Curl","arms","x"],["sl5-1","Barbell Squat","lower","x"],["sl5-2","Standing Military Press","push","x"],
  ["ppl3-2","Pullups","pull"],["db-1","Goblet Squat","lower"],["db-2","Bulgarian Split Squat","lower"],
  ["db-3","Dumbbell Reverse Lunge","lower"],["foot-1","Trap Bar Deadlift","lower","x"],["foot-2","Front Box Jump","lower"],
  ["foot-3","Running","cardio"],["fl-2","Walking, Treadmill","cardio"],["fl-4","Jogging, Treadmill","cardio"],
  ["bro-1","Barbell Bench Press - Medium Grip","push","x"],["bro-5","Leg Press","lower","x"],["ppl3-1","Seated Dumbbell Press","push"],
  ["ppl3-3","Romanian Deadlift","lower","x"],["glute-1","Barbell Hip Thrust","lower","x"],["glute-2","Seated Machine Row","pull","x"],
  ["glute-3","Hack Squat","lower","x"],["glute-4","Wide-Grip Lat Pulldown","pull","x"],["fl-1","Machine Chest Press","push","x"],
  ["fl-3","Incline Dumbbell Press","push"],["arnold-1","Bent Over Barbell Row","pull","x"],
  ["ap-1","Barbell Incline Bench Press - Medium Grip","push","x"],["ap-2","Romanian Deadlift","lower","x"],["ap-3","Machine Bench Press","push","x"],
  ["ppl-1","Barbell Bench Press - Medium Grip","push","x"],["ppl-2","Barbell Deadlift","pull","x"],["ppl-3","Barbell Squat","lower","x"],
  ["ppl-4","Barbell Incline Bench Press - Medium Grip","push","x"],["ppl-5","Bent Over Barbell Row","pull","x"],["ppl-6","Hack Squat","lower","x"],
  ["ul-1","Barbell Bench Press - Medium Grip","push","x"],["ul-2","Barbell Squat","lower","x"],["ul-3","Incline Dumbbell Press","push"],
  ["ul-4","Hack Squat","lower","x"],
  ["arnold-2","Standing Military Press","push","x","bare"],["arnold-3","Barbell Squat","lower","x","bare"],["arnold-4","Machine Bench Press","push","x","bare"],
  ["arnold-5","Seated Dumbbell Press","push","","bare"],["arnold-6","Hack Squat","lower","x","bare"]];
var AUTO=DAYPICS.filter(function(p){return !p[4];});
function dayPicOk(id){return DAYPICS.some(function(p){return p[0]===id;});}

/* What a chosen cover may be, or null: what arrives from a backup or another phone is checked. */
function coverOk(c){
  var m=typeof c==="string"&&/^(lib|own|day):([A-Za-z0-9_-]{1,60})$/.exec(c);
  return m&&(m[1]==="own"||m[1]==="lib"&&COVERS.indexOf(m[2])>=0||m[1]==="day"&&dayPicOk(m[2]))?c:null;}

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
  if(k==="lib"||k==="day"||k==="own"&&!noOwn)return {kind:k,id:id};
  if(!(sp.days||[]).some(function(d){return (d.ex||[]).length;}))return null;
  var from=sp.from||sp.id;
  return {kind:"lib",id:COVERS.indexOf(from)>=0?from:likeTemplate(sp)};}

/* Each day's photo: {day id: {kind,id}}. What the person chose for the day (day.pic) first.
   Then, read from the day's exercises so that it follows a change, a rename or a new order:
   the photo made for that day of its template; a photo of one of its exercises; a photo of
   the same kind of work, with a barbell or a machine only where the day has one. The same
   photo is used twice in a program only when nothing else fits. A day with none (cycling,
   swimming) is not in the answer: the program's picture stands for it. */
var HALF={Chest:"push",Shoulders:"push",Triceps:"push",Back:"pull",Biceps:"arms",Quads:"lower",Hamstrings:"lower",Glutes:"lower",Calves:"lower",Adductors:"lower",Abdominals:"core",Core:"core",Abs:"core"};
function dayPicsOf(sp,noOwn){
  var out={},used={},from=sp&&(sp.from||sp.id),slot=0;
  var days=((sp||{}).days||[]).filter(function(d){return (d.ex||[]).length;});
  days.forEach(function(d){var c=coverOk(d.pic),k=c&&c.slice(0,3);
    if(c&&!(k==="own"&&noOwn)){out[d.id]={kind:k,id:c.slice(4)};if(k==="day")used[c.slice(4)]=1;}});
  days.forEach(function(d){
    slot++;if(out[d.id])return;
    var names=d.ex.map(function(e){return e.name;}),lifts=names.filter(function(n){return !isActivity(n);});
    /* A day of walking or running alone: the photo of that, else of another run or walk. */
    if(!lifts.length){
      var run=AUTO.filter(function(p){return p[2]==="cardio";}),is=run.filter(function(p){return names.indexOf(p[1])>=0;});
      var way=names.filter(function(n){return /\b(walk|run|jog)/i.test(n);})[0],walk=/^walk/i.test(way||""),mill=/treadmill/i;
      var c=is.concat(way?run.filter(function(p){return /^Walk/.test(p[1])===walk;})
        .sort(function(a,b){return (mill.test(b[1])===mill.test(way))-(mill.test(a[1])===mill.test(way));}):[]),go=c.filter(function(p){return !used[p[0]];})[0]||c[0];
      if(go){used[go[0]]=1;out[d.id]={kind:"day",id:go[0]};}
      return;}
    var gym=lifts.some(function(n){var r=exRec(n);return r&&(r.e==="Barbell"||r.e==="Machine"||r.e==="Cable");});
    var count={},best=null;lifts.forEach(function(n){var h=HALF[muscleOf(n)];if(h){count[h]=(count[h]||0)+1;if(!best)best=h;}});
    /* The half most of the day trains leads; level, the first exercise's. */
    Object.keys(count).forEach(function(h){if(count[h]>count[best])best=h;});
    var own=AUTO.filter(function(p){return p[0].replace(/-\d+$/,"")===from&&names.indexOf(p[1])>=0;})
      .sort(function(a,b){return (b[0]===from+"-"+slot)-(a[0]===from+"-"+slot);});
    var shows=[];lifts.forEach(function(n){AUTO.forEach(function(p){if(p[1]===n)shows.push(p);});});
    var like=AUTO.filter(function(p){return p[2]===best&&(gym||!p[3]);});
    /* A photo of an exercise in the day, first of the half the day is about; a plank or a curl
       at the end of a day does not stand for it. */
    var lead=shows.filter(function(p){return p[2]===best;}),all=own.concat(lead,shows.filter(function(p){return p[2]!=="core"&&p[2]!=="arms";}),like,shows);
    var got=all.filter(function(p){return !used[p[0]];})[0]||all[0];
    if(got){used[got[0]]=1;out[d.id]={kind:"day",id:got[0]};}});
  return out;}

/* The picture on Training's card for its day: the day's photo or, over one the app picked,
   the program cover the person chose. A day with no photo wears the program's own picture
   there only if it is a clothed one, else rowing for cardio and a deadlift for the rest. */
var CLOTHED={fl:1,foot:1,glute:1,ul:1};
function frontPic(sp,d,noOwn){
  var c=coverOk(sp.cover);
  if(c&&!d.pic&&!(noOwn&&c.slice(0,3)==="own"))return coverOf(sp);
  var p=dayPicsOf(sp,noOwn)[d.id];if(p)return p;
  p=coverOf(sp,noOwn);if(!p||p.kind!=="lib"||CLOTHED[p.id])return p;
  return {kind:"lib",id:d.ex.length&&d.ex.every(function(e){return isActivity(e.name);})?"fl":"ul"};}

/* A cover's width over its height, and a day photo's. */
var DAY_SHAPE=3/2;
var COVER_SHAPE=360/184;
export {COVERS, COVER_SHAPE, coverOf, coverOk, DAY_SHAPE, dayPicsOf, DAYPICS, frontPic};
