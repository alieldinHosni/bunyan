/* Bunyan — activities
   Cardio, sports and classes: things logged as time and effort, not sets and reps.
   Pure data, importing only its icons (js/data/acticons.js), so the library, the
   logger and the formulas can all read it without a cycle.

   Each entry: name, group, MET (the Compendium of Physical Activities' figure for a
   moderate effort), whether distance means anything for it, its kind (what the
   warm-up reads to know what it asks of the body), its Arabic name. The icon is
   its own (ICON below). Calories are MET × body weight × hours, scaled by how hard
   it was. */
import {ACT_ICONS} from "./acticons.js";

var ACTS=[
  /* Cardio the library has no photographed entry for. Treadmill running, the bikes,
     the rower, the stair machines and rope jumping already exist there and are
     picked up by LIB_ACTS below instead of being listed twice. */
  ["Running","Cardio",9.8,1,"run","الجري"],
  ["Walking","Cardio",3.5,1,"walk","المشي"],
  ["Swimming","Cardio",7,1,"swim","السباحة"],
  ["Hiking","Cardio",6,1,"hike","هايكنج"],
  ["Cycling","Cardio",7.5,1,"bike","ركوب الدراجة"],
  ["Air Bike","Cardio",8,0,"bike","إير بايك"],
  ["HIIT","Classes",8,0,"pulse","هيت (HIIT)"],
  ["Spinning Class","Classes",8.5,0,"bike","سبينينج"],
  ["CrossFit","Classes",8,0,"pulse","كروس فت"],
  ["Yoga","Classes",2.5,0,"flex","يوغا"],
  ["Pilates","Classes",3,0,"flex","بيلاتس"],
  ["Dance","Classes",5,0,"flex","الرقص"],
  ["Stretching","Classes",2.3,0,"flex","إطالة"],
  ["Football","Sports",7,0,"ball","كرة القدم"],
  ["Basketball","Sports",6.5,0,"ball","كرة السلة"],
  ["Tennis","Sports",7.3,0,"racket","التنس"],
  ["Padel","Sports",6,0,"racket","البادل"],
  ["Squash","Sports",7.3,0,"racket","الإسكواش"],
  ["Badminton","Sports",5.5,0,"racket","الريشة الطائرة"],
  ["Table Tennis","Sports",4,0,"racket","تنس الطاولة"],
  ["Volleyball","Sports",4,0,"ball","الكرة الطائرة"],
  ["Handball","Sports",8,0,"ball","كرة اليد"],
  ["Rugby","Sports",8.3,0,"ball","الرجبي"],
  ["Hockey","Sports",8,0,"ball","الهوكي"],
  ["Cricket","Sports",4.8,0,"ball","الكريكيت"],
  ["Baseball","Sports",5,0,"ball","البيسبول"],
  ["Golf","Sports",4.8,0,"ball","الجولف"],
  ["Boxing","Sports",7.8,0,"fight","الملاكمة"],
  ["Martial Arts","Sports",10,0,"fight","الفنون القتالية"],
  ["Climbing","Sports",8,0,"hike","التسلق"],
  ["Skiing","Sports",7,1,"hike","التزلج"]
];
/* Library exercises that are really cardio: logged the same way, and filed under
   Cardio instead of Quads. [MET, has distance] */
var LIB_ACTS={
  "Bicycling":[7.5,1,"دراجة"],"Bicycling, Stationary":[7,0,"دراجة ثابتة"],
  "Elliptical Trainer":[5,0,"جهاز الإليبتيكال"],"Jogging, Treadmill":[7,1,"هرولة على المشاية"],
  "Recumbent Bike":[5.5,0,"دراجة بمسند ظهر"],"Rope Jumping":[11,0,"نط الحبل"],"Rowing, Stationary":[7,1,"جهاز التجديف"],
  "Running, Treadmill":[9.8,1,"جري على المشاية"],"Skating":[7,0,"التزلج على العجلات"],"Stairmaster":[9,0,"جهاز الدرج"],
  "Step Mill":[9,0,"جهاز الدرج المتحرك"],"Trail Running/Walking":[6,1,"جري أو مشي في المسارات"],"Walking, Treadmill":[3.5,1,"مشي على المشاية"]
};
/* Each activity's own icon, so the grid is found by shape (js/data/acticons.js). */
var ICON={Running:"run",Walking:"walk",Swimming:"swimming",Hiking:"trekking",Cycling:"bike",HIIT:"flame",
  "Spinning Class":"stationary-bike",CrossFit:"barbell",Yoga:"yoga",Pilates:"stretching-2",Dance:"music",
  Stretching:"stretching",Football:"ball-football",Basketball:"ball-basketball",Tennis:"ball-tennis",Padel:"padel",
  Squash:"squash",Badminton:"shuttlecock","Table Tennis":"ping-pong",Volleyball:"ball-volleyball",Handball:"play-handball",
  Rugby:"ball-american-football",Hockey:"hockey",Cricket:"cricket",Baseball:"ball-baseball",Golf:"golf",Boxing:"boxing",
  "Martial Arts":"karate",Climbing:"mountain",Skiing:"ski-jumping",
  "Air Bike":"air-bike",Bicycling:"bike","Bicycling, Stationary":"stationary-bike","Elliptical Trainer":"elliptical",
  "Jogging, Treadmill":"treadmill","Recumbent Bike":"recumbent-bike","Rope Jumping":"jump-rope","Rowing, Stationary":"rowing",
  "Running, Treadmill":"treadmill",Skating:"ice-skating",Stairmaster:"stairs-up","Step Mill":"stairs",
  "Trail Running/Walking":"run-sprint","Walking, Treadmill":"treadmill"};
/* Offered once: the library's "Bicycling" is the same thing as Cycling, so the grid
   shows Cycling only. Rides logged under either name still read as cardio. */
var HIDDEN={"Bicycling":1};
var BY={};
ACTS.forEach(function(a){BY[a[0]]={n:a[0],grp:a[1],met:a[2],dist:!!a[3],ico:a[4],ar:a[5]};});
Object.keys(LIB_ACTS).forEach(function(n){
  BY[n]={n:n,grp:"Cardio",met:LIB_ACTS[n][0],dist:!!LIB_ACTS[n][1],ico:"pulse",ar:LIB_ACTS[n][2],lib:true};});

/* Done outside, and tracked live with the phone's GPS when picked from Log cardio
   (js/ui/run.js). For each: how it is read (pace in min/km, or speed in km/h for a
   ride), the fastest it goes (two fixes further apart than that in the time between
   them are a GPS leap, not movement; m/s), what the screen and the picker call it, and the word for one,
   for "Last run" and the like. */
var OUTDOOR={
  "Running":{read:"pace",top:9,title:"Running",pick:"Running, outdoor",last:"Last run"},
  "Walking":{read:"pace",top:4,title:"Walking",pick:"Walking, outdoor",last:"Last walk"},
  "Cycling":{read:"speed",top:20,title:"Cycling",pick:"Cycling, outdoor",last:"Last ride"},
  "Hiking":{read:"pace",top:4,title:"Hiking",pick:"Hiking",last:"Last hike"},
  "Trail Running/Walking":{read:"pace",top:8,title:"Trail run",pick:"Trail Running/Walking",last:"Last trail run"}};
function outdoorOf(n){return Object.prototype.hasOwnProperty.call(OUTDOOR,n)?OUTDOOR[n]:null;}

function actInfo(n){return BY[n]||null;}
function isActivity(n){return !!BY[n];}
/* The muscles an activity works, and how much of its load each takes (3.74): what recovery
   counts a hard one against (js/coach/recovery.js). By what the movement is; what is gentle
   by nature (under 4 METs: walking, yoga, Pilates) counts only when it was rated hard
   (actGentle; owner, 26 Dec: "understand the recovered muscle after each activity logged"),
   and stretching never. Every activity in the list has a line here or is left out on
   purpose (js/data/test/activities.test.js): dance had none and tired nothing, and
   volleyball, rugby and hockey counted the legs only.
   Racket sports work the forearm (3.84; owner: "I played padel, how there is no effect on
   the forearms?"): it was missing. The wrist extensors work in every tennis stroke, and
   long play tires the wrist flexors (EMG studies of tennis); the elbow, where those
   muscles attach, is the most injured place in padel (a systematic review, BMJ Open Sport
   Exerc Med 2023). Half and not whole: grip strength did not fall over padel matches
   (Sensors 2025). Handball counts the shoulder: its rotators were weaker after a simulated
   game (BMC Sports Sci Med Rehabil 2016). The weights are the app's modelling choice. A
   bat is held for a few minutes of a game, so cricket and baseball stay as they were. */
var RUN={Quads:1,Hamstrings:1,Calves:1,Glutes:.5},RIDE={Quads:1,Glutes:.5,Hamstrings:.5,Calves:.5};
var MOVES={run:RUN,ball:RUN,hike:RUN,racket:{Quads:1,Calves:1,Hamstrings:.5,Glutes:.5,Shoulders:.5,Forearms:.5},
  bat:{Quads:1,Calves:1,Hamstrings:.5,Glutes:.5,Shoulders:.5},handball:{Quads:1,Hamstrings:1,Calves:1,Glutes:.5,Shoulders:.5},bike:RIDE,
  swim:{Back:1,Shoulders:1,Triceps:.5},row:{Back:1,Quads:.5,Hamstrings:.5,Biceps:.5},fight:{Shoulders:1,Quads:.5,Calves:.5,Core:.5},
  climb:{Back:1,Forearms:1,Biceps:1},stairs:{Quads:1,Glutes:1,Calves:.5},rope:{Calves:1,Quads:.5},pulse:{Quads:1,Glutes:.5,Shoulders:.5,Core:.5},
  volley:{Quads:1,Calves:1,Hamstrings:.5,Glutes:.5,Shoulders:.5},rugby:{Quads:1,Hamstrings:1,Calves:1,Glutes:.5,Shoulders:.5,Core:.5},
  stick:{Quads:1,Hamstrings:1,Calves:1,Glutes:.5,Shoulders:.5,Forearms:.5},dance:{Quads:1,Calves:1,Glutes:.5},
  walk:{Calves:.5,Quads:.5,Glutes:.5},core:{Core:1},yoga:{Core:.5,Shoulders:.5}};
var MOVE_OF={Climbing:"climb",Skiing:"stairs","Rowing, Stationary":"row",Stairmaster:"stairs","Step Mill":"stairs","Rope Jumping":"rope",Golf:"",Cricket:"bat",Baseball:"bat",Handball:"handball",
  Volleyball:"volley",Rugby:"rugby",Hockey:"stick",Dance:"dance",Pilates:"core",Yoga:"yoga",Walking:"walk","Walking, Treadmill":"walk",Stretching:"",
  "Air Bike":"bike",Bicycling:"bike","Bicycling, Stationary":"bike","Recumbent Bike":"bike","Elliptical Trainer":"bike","Jogging, Treadmill":"run","Running, Treadmill":"run",
  Skating:"stairs","Trail Running/Walking":"run"};
function actWorks(n){
  var a=BY[n];if(!a)return null;
  return MOVES[MOVE_OF[n]!=null?MOVE_OF[n]:a.ico]||null;}
/* Gentle by nature: it tires something only when it was hard. */
function actGentle(n){var a=BY[n];return !!a&&a.met<4;}
/* The library's muscle filter: sports under Sports, everything else under Cardio. */
function actMuscle(n){var a=BY[n];return a?(a.grp==="Sports"?"Sports":"Cardio"):null;}
var ACT_GROUPS=["Cardio","Sports","Classes"];
function actsIn(grp){
  var out=ACTS.filter(function(a){return a[1]===grp;}).map(function(a){return a[0];});
  if(grp==="Cardio")out=out.concat(Object.keys(LIB_ACTS).filter(function(n){return !HIDDEN[n];}));
  return out;}

/* How hard it was, as the four choices the logger offers, stored as an RPE so the
   rest of the app (averages, the edit sheet) reads it like any other effort. */
var INTENSITY=[[4,"Easy",0.8],[6,"Moderate",1],[8,"Hard",1.2],[10,"All-out",1.4]];
function intensityOf(rpe){
  var best=INTENSITY[1];
  INTENSITY.forEach(function(x){if(Math.abs(x[0]-rpe)<Math.abs(best[0]-rpe))best=x;});
  return best;}
/* Pace as runners read it: minutes per kilometre, from what was logged. Nothing is
   asked for that a watch would have measured — it falls out of duration and distance. */
function actPace(min,km){
  if(!(min>0&&km>0))return "";
  var s=Math.round(min*60/km);
  return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")+" /km";}
/* A ride is read as speed, everything else as pace: "24.3 km/h" or "5:30 /km". */
function rides(n){var o=outdoorOf(n);return o?o.read==="speed":/cycl|bicycl/i.test(n||"");}
function actRate(n,min,km){
  if(!rides(n))return actPace(min,km);
  if(!(min>0&&km>0))return "";
  return (Math.round(km/(min/60)*10)/10).toFixed(1)+" km/h";}
function actKcal(n,mins,rpe,kg){
  var a=BY[n];if(!a||!mins)return 0;
  return Math.round(a.met*(kg||70)*(mins/60)*intensityOf(rpe||6)[2]);}


function actIcon(n,size){
  var k=ACT_ICONS[ICON[n]]?ICON[n]:"heartbeat";
  return '<svg viewBox="0 0 24 24" width="'+(size||22)+'" height="'+(size||22)+'" aria-hidden="true" class="acticon">'+ACT_ICONS[k]+'</svg>';}

export {actGentle, actPace, actRate, ACT_GROUPS, ACTS, actIcon, actInfo, actKcal, actMuscle, actWorks, actsIn, INTENSITY, intensityOf, isActivity, OUTDOOR, outdoorOf};
