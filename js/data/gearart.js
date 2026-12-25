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
import {exRec} from "./exercises.js";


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

/* First exposure follows the lead lift. Rotate only after completing this
   day, never on refresh, a language change or a trip to another tab. */
export function trainingCover(day,sessions,iso){
  const pool=[];
  function add(id){if(!pool.includes(id))pool.push(id);}
  for(const lift of day.ex){
    const key=equipment(lift.name);
    if(key==="bench")add("focus");
    if(key==="barbell"||key==="bench")add("bar");
    if(key==="dumbbells")add("bells");
  }
  add("focus");
  const count=sessions.filter(s=>s.dayId===day.id&&s.date<iso).length;
  return pool[count%pool.length];
}
