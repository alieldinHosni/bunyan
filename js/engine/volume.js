/* Bunyan — weekly volume
   How many hard sets a program gives each muscle in a week, and how that compares
   with a range for the lifter's experience.

   A set counts in full for the exercise's main muscle and half for each muscle it
   also works: a bench press is a chest set and half a triceps and shoulder set. A
   day in a cycling program comes round once per cycle, so a seven-entry cycle (rest
   days included) runs each day once a week, a four-entry one 1.75 times; a program
   on weekdays counts the weekdays each day is on.

   The ranges are a heuristic, not a measurement. Research on volume puts most
   people's productive range for a muscle at roughly 10–20 hard sets a week, lower for
   a beginner, who grows from less, and higher for someone years in. The
   "landmarks" some coaches publish are useful starting points with wide individual
   differences, and the app says so where it shows them. */
import {isActivity} from "../data/activities.js";
import {S} from "../state.js";
import {muscleOf, secondaryOf} from "../data/exercises.js";
import {ceilingFor, RANGE, rangeFor} from "../coach/landmarks.js";

/* The ranges themselves live with the landmarks, in js/coach/landmarks.js. */
/* The muscles a program is judged on. Forearms, neck and calves are trained by
   plenty of people on purpose and left alone by plenty of others; they are counted,
   not judged. */
var JUDGED=["Chest","Back","Shoulders","Quads","Hamstrings","Glutes","Biceps","Triceps"];

/* How often each day of a program comes round in a week. */
function perWeek(prog,d){
  if(prog.schedule==="week")return (d.wd||[]).length||0;
  var n=(prog.days||[]).length;
  return n?7/n:0;}

function weeklySets(prog){
  var out={};
  (prog&&prog.days||[]).forEach(function(d){
    var k=perWeek(prog,d);if(!k)return;
    (d.ex||[]).forEach(function(e){
      if(!e||isActivity(e.name))return;
      var s=(+e.sets||0)*k,m=muscleOf(e.name);
      if(!s)return;
      out[m]=(out[m]||0)+s;
      (secondaryOf(e.name)||[]).forEach(function(x){if(x!==m)out[x]=(out[x]||0)+s/2;});});});
  Object.keys(out).forEach(function(m){out[m]=Math.round(out[m]*2)/2;});
  return out;}

/* The muscles nobody can ask them for: legs they cannot use (5.15). Judged as they are, never short. */
var LEG_M=["Quads","Hamstrings","Glutes","Calves","Adductors"];
function cannotTrain(m){return LEG_M.indexOf(m)>=0&&((S.profile||{}).limits||[]).indexOf("legs0")>=0;}
/* Each judged muscle against the range for the goal's training style (train, from
   js/data/goals.js): low, ok or high. A goal with no weekly floor is never "low";
   lo and hi are then null, and only well past the ceiling is "high". */
function volumeCheck(prog,level,train){
  var r=rangeFor(level,train||"hyp"),top=ceilingFor(level),w=weeklySets(prog);
  return JUDGED.map(function(m){
    var s=w[m]||0;
    return {m:m,sets:s,lo:r?r[0]:null,hi:r?r[1]:null,
      status:r&&s<r[0]*0.7&&!cannotTrain(m)?"low":s>top*1.3?"high":"ok"};});}

export {cannotTrain, JUDGED, perWeek, RANGE, rangeFor, volumeCheck, weeklySets};
