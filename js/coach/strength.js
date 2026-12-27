/* Bunyan — coach: estimated max over time
   Per exercise, the best estimated one-rep max of each week (Epley, sets of 12 reps or
   fewer, warm-ups left out), and where it is heading.

     rising        the latest week is more than 1% over the last such step
     flat          for `flatWeeks` weeks in a row, none was more than 1% over the best
                   those weeks began with (3 or more is a stall on a main lift)
     falling       down by more than 1% week on week, `fallingWeeks` times running
                   (2 or more is worth a warning); or both of the last two weeks more
                   than LOST under the best: plates round a slow fall into steps, and it
                   went unseen (tests/coach-sim.mjs, "getting weaker")
     insufficient  fewer than three weeks with the lift in them

   The 12-rep cap stays: above it Epley degrades, and more data points from it would
   be worse data, not more. A lift always done for 12 or more has no estimate, so nothing was
   ever said of it: opts.work asks for its best set as weight x reps instead, a figure to
   compare a lift with itself by and never shown as a max. */
import {byDate, dayNo, e1rm, infoOf, r1, weekOf, workSets} from "./util.js";

var RESTART=21,LOST=0.05;
function e1rmTrend(sessions,name,info,opts){
  var I=infoOf(info);opts=opts||{};
  var today=opts.today||new Date().toISOString().slice(0,10),weeks=opts.weeks||10;
  /* A lighter week is lighter on purpose and a break is a break: neither is a stall. Weeks of a
     block's lighter week are left out, and after RESTART days without the lift the count of
     weeks starts again from there (the app's own thresholds). */
  var best={},lastAt=null;
  byDate(sessions).forEach(function(s){
    if(s.block&&s.block.light)return;
    if((s.entries||[]).some(function(e){return e&&e.name===name&&(e.sets||[]).length;})){var n0=dayNo(s.date);if(lastAt!=null&&n0-lastAt>=RESTART&&n0<=dayNo(today))best={};lastAt=n0;}
    var age=dayNo(today)-dayNo(s.date);if(age<0||age>weeks*7)return;
    (s.entries||[]).forEach(function(e){
      if(!e||e.name!==name)return;
      workSets(e).forEach(function(x){
        var v=opts.work?I.load(name,x.w,s.date)*x.r:e1rm(I.load(name,x.w,s.date),x.r,x.rpe),k=weekOf(s.date);
        if(v>(best[k]||0))best[k]=v;});});});
  var ws=Object.keys(best).sort().map(function(k){return {start:k,best:r1(best[k])};}).filter(function(w){return w.best>0;});
  var out={weeks:ws,direction:"insufficient",flatWeeks:0,fallingWeeks:0,latest:ws.length?ws[ws.length-1].best:0,peak:0};
  if(ws.length<3)return out;
  /* How many of the most recent weeks failed to set a new best. Each is held against the best the stretch
     began with, not the week before it: half a kilo a week is under 1% every time and still going up. */
  var peak=0,from=0,flat=0;
  ws.forEach(function(w){peak=Math.max(peak,w.best);if(w.best>from*1.01){from=w.best;flat=0;}else flat++;});
  var fall=0;
  for(var i=ws.length-1;i>0;i--){if(ws[i].best<ws[i-1].best*0.99)fall++;else break;}
  var under=0;for(var j=ws.length-1;j>0&&ws[j].best<peak*(1-LOST);j--)under++;
  if(under>=2)fall=Math.max(fall,under);
  out.peak=r1(peak);out.flatWeeks=flat;out.fallingWeeks=fall;
  out.direction=fall>=1&&fall>=flat||under>=2?"falling":flat>=1?"flat":"rising";
  return out;}

export {e1rmTrend};
