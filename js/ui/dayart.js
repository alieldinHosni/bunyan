/* Artwork is decoration. Match the actual exercises, never a translated title,
   program position, goal or assumed gym. Unknown gear keeps the live figure. */
import {exRec} from "../data/exercises.js";
import {isActivity} from "../data/activities.js";

const objects=new Map([
  ["Barbell Bench Press - Medium Grip","bench"],["Barbell Bench Press","bench"],
  ["Hack Squat","hack-squat"],["Romanian Deadlift","barbell"],
  ["Barbell Deadlift","barbell"],["Barbell Squat","barbell"],
  ["Pullups","pull-up"],["Chin-Up","pull-up"],
  ["Running, Treadmill","treadmill"],["Walking, Treadmill","treadmill"],
  ["Jogging, Treadmill","treadmill"],["Running","shoes"],["Walking","shoes"]
]);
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

/* Stable during a visit. Only an earlier logged occurrence of this day
   advances the cover. A different profile cannot affect the choice. */
function trainingPhoto(day,sessions,date){
  if(!day||!day.ex.length)return "";
  const first=day.ex[0].name,key=equipment(first);
  if(isActivity(first))return key==="shoes"?"track":"";
  let pool=["focus","gym","wrap"];
  if(key==="dumbbells")pool=["free-weights","focus","wrap"];
  if(first==="Barbell Squat")pool=["rack","wrap","gym"];
  else if(key==="barbell")pool=["wrap","gym","focus"];
  if(key==="hack-squat")pool=["gym","focus","wrap"];
  let count=0;
  // Distribute other openers across the pool without storing a random pick.
  if(!objects.has(first))for(const c of first)count=(count*31+c.charCodeAt(0))%pool.length;
  if(day.id)for(const s of sessions)if(s.dayId===day.id&&s.date<date)count++;
  return pool[count%pool.length];
}
export {dayObjects,trainingPhoto};
