/* Bunyan — Progress's figures, as pure functions
   Every figure on the Progress tab, computed from what was logged and nothing else.
   Handed the log ({sessions, body, weight}, as lifts.js takes it) and today's date;
   never reaches state.js, so tests/engine.mjs runs it in Node. stats.js keeps the old
   names, passes this profile's log in and keeps each answer until the data changes.

   Two rules run through all of it:
     - A window is the last N days including today, and "previous" is the N days
       before that. Comparisons are only made when there is history before the
       window; "+4 vs previous 7 days" for someone on their first week is a number
       that means nothing.
     - A food day counts once it is over (intake.js holds that rule). */
import {muscleOfEntry} from "../data/exercises.js";
import {isActivity} from "../data/activities.js";
import {bwShare, e1RM, loadIn, sessionVolumeIn} from "./lifts.js";
import {weighInsOf} from "./body.js";
import {num} from "../util.js";

/* ---- dates ---------------------------------------------------------------- */
/* n calendar days before an ISO date. Counted in UTC on the date alone, so no
   timezone or clock change moves it. */
function isoBack(now,n){return new Date(Date.parse(now+"T00:00:00Z")-n*864e5).toISOString().slice(0,10);}
function win(n,now){return {from:isoBack(now,n-1),to:now,pfrom:isoBack(now,2*n-1),pto:isoBack(now,n)};}
function inWin(d,a,b){return d>=a&&d<=b;}

/* Percentages that add up to exactly 100: floor each, then hand the leftover points
   to the largest remainders. Rounding each alone gives 99 or 101. */
function pct100(vals){
  var tot=vals.reduce(function(a,b){return a+b;},0);
  if(!tot)return vals.map(function(){return 0;});
  var raw=vals.map(function(v){return v/tot*100;}),out=raw.map(Math.floor);
  var left=100-out.reduce(function(a,b){return a+b;},0);
  raw.map(function(v,i){return {i:i,r:v-Math.floor(v)};})
    .sort(function(a,b){return b.r-a.r;})
    .slice(0,left).forEach(function(x){out[x.i]++;});
  return out;}

/* A set that counts: not a warm-up, and something was done. */
function working(e){
  return (e.sets||[]).filter(function(x){return !x.wu&&(num(x.r)>0||num(x.w)>0);});}
function sessionsOf(log){return log.sessions||[];}

/* ---- overview --------------------------------------------------------------- */
function overviewIn(log,n,now){
  var w=win(n,now),cur=[],prev=[],earlier=false;
  sessionsOf(log).forEach(function(s){
    if(inWin(s.date,w.from,w.to))cur.push(s);
    else if(inWin(s.date,w.pfrom,w.pto))prev.push(s);
    if(s.date<w.from)earlier=true;});
  var vol=0,pvol=0;
  cur.forEach(function(s){vol+=sessionVolumeIn(log,s);});
  prev.forEach(function(s){pvol+=sessionVolumeIn(log,s);});
  /* Active minutes, recorded from the session clock. Sessions logged before the
     clock existed have none and are left out of the average rather than counted
     as zero. */
  var timed=cur.filter(function(s){return num(s.activeMs)>0;});
  var mins=timed.length?Math.round(timed.reduce(function(a,s){return a+num(s.activeMs);},0)/timed.length/60000):null;
  return {n:cur.length,pn:prev.length,vol:Math.round(vol),pvol:Math.round(pvol),
    vpct:earlier&&pvol>0?(vol-pvol)/pvol*100:null,
    compare:earlier,mins:mins,timed:timed.length};}

/* Volume across the window. Up to a month, one point per training day; longer, one
   per week, weeks without training included as zero — a gap is part of the trend.
   Weeks before the first session ever logged are not a gap and are left off. */
function volumeSeriesIn(log,n,now){
  var w=win(n,now),out=[],ss=sessionsOf(log);
  if(n<=31){
    var by={};
    ss.forEach(function(s){
      if(inWin(s.date,w.from,w.to))by[s.date]=(by[s.date]||0)+sessionVolumeIn(log,s);});
    Object.keys(by).sort().forEach(function(d){out.push({d:d,v:Math.round(by[d])});});
    return out;}
  var first=null;
  ss.forEach(function(s){if(!first||s.date<first)first=s.date;});
  if(!first)return out;
  for(var b=Math.ceil(n/7)-1;b>=0;b--){
    var to=isoBack(now,b*7),from=isoBack(now,b*7+6),v=0;
    if(to<first)continue;
    ss.forEach(function(s){if(inWin(s.date,from,to))v+=sessionVolumeIn(log,s);});
    out.push({d:to,v:Math.round(v)});}
  return out;}

/* ---- lifts ------------------------------------------------------------------ */
/* One pass over history, oldest first, so a record's date is the day it was first
   set, not the latest day it was equalled. The heaviest set is the record, as
   prFor() has it, with reps breaking a tie; a lift never loaded is scored by reps. */
function liftsIn(log){
  var m={},order=[],ss=sessionsOf(log);
  for(var i=ss.length-1;i>=0;i--){
    var s=ss[i];
    s.entries.forEach(function(e){
      var work=working(e);if(!work.length)return;
      var L=m[e.name];
      if(!L){L=m[e.name]={name:e.name,sets:0,w:0,reps:0,date:null,br:0,bdate:null,last:null};order.push(e.name);}
      L.sets+=work.length;L.last=s.date;
      work.forEach(function(x){
        var wt=num(x.w),r=num(x.r);
        if(wt>L.w||(wt===L.w&&wt>0&&r>L.reps)){L.w=wt;L.reps=r;L.rpe=num(x.rpe);L.date=s.date;}
        if(r>L.br){L.br=r;L.bdate=s.date;}});});}
  return order.map(function(k){
    var L=m[k];
    /* Unloaded: the record is the most reps. */
    if(!L.w){L.reps=L.br;L.date=L.bdate;}
    return L;});}
/* The lifts trained most, by working sets, the latest first on a tie. */
function byUse(lifts){
  return lifts.slice().sort(function(a,b){return b.sets-a.sets||(b.last>a.last?1:-1);});}
function topLiftsIn(log){return byUse(liftsIn(log));}
/* The newest records, heaviest first on the same day. */
function newest(lifts,k){
  return lifts.filter(function(L){return L.date&&(L.w>0||L.reps>0);})
    .sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:b.w-a.w;}).slice(0,k||3);}
function recentRecordsIn(log,k){return newest(liftsIn(log),k);}

/* Estimated one-rep max per session for one lift, oldest first. Epley, working
   sets of twelve reps or fewer, counting reps in reserve from RPE — e1RM() returns 0
   past that, and those are skipped rather than plotted as a collapse to zero.
   n: the window in days, or 0 for all of history. */
function e1rmSeriesIn(log,name,n,now){
  var w=n?win(n,now):null,out=[],ss=sessionsOf(log);
  for(var i=ss.length-1;i>=0;i--){
    var s=ss[i];
    if(w&&!inWin(s.date,w.from,w.to))continue;
    var best=0;
    s.entries.forEach(function(e){
      if(e.name!==name)return;
      working(e).forEach(function(x){var v=e1RM(loadIn(log,name,x.w,s.date),num(x.r),x.rpe);if(v>best)best=v;});});
    if(best)out.push({d:s.date,v:best});}
  return out;}

/* The frame's six groups. Sets, not kilograms: a set of curls and a set of squats
   are the same unit of training, where their tonnage differs tenfold. */
var GROUP={Chest:"Chest",Back:"Back",Shoulders:"Shoulders",Biceps:"Arms",Triceps:"Arms",
  Forearms:"Arms",Quads:"Legs",Hamstrings:"Legs",Glutes:"Legs",Adductors:"Legs",Calves:"Legs",
  Core:"Core"};
var GORDER=["Chest","Back","Legs","Shoulders","Arms","Core","Other"];
function muscleShareIn(log,n,now){
  var w=win(n,now),c={},tot=0;
  sessionsOf(log).forEach(function(s){
    if(!inWin(s.date,w.from,w.to))return;
    s.entries.forEach(function(e){
      if(isActivity(e.name))return;          /* cardio and sports are not muscle sets */
      var k=working(e).length;if(!k)return;
      var g=GROUP[muscleOfEntry(e)]||"Other";
      c[g]=(c[g]||0)+k;tot+=k;});});
  var rows=Object.keys(c).map(function(g){return {g:g,sets:c[g]};})
    .sort(function(a,b){return b.sets-a.sets||GORDER.indexOf(a.g)-GORDER.indexOf(b.g);});
  var p=pct100(rows.map(function(r){return r.sets;}));
  rows.forEach(function(r,i){r.pct=p[i];});
  return {tot:tot,rows:rows};}

/* ---- this week's hard sets per muscle ---------------------------------------
   The one volume figure with solid evidence behind it for muscle growth: working
   sets per muscle per week, with roughly ten as a sensible floor and twenty as a
   practical ceiling for most people. The target comes from the plan's level. From
   the first day of the week (from) to today; warm-ups and cardio do not count.
   planned: the plan's sets per muscle a week, or nothing for 12. */
var WGROUP={Chest:"Chest",Back:"Back",Shoulders:"Shoulders",Quads:"Quads",Hamstrings:"Hams & glutes",
  Glutes:"Hams & glutes",Biceps:"Biceps",Triceps:"Triceps"};
var WORDER=["Chest","Back","Shoulders","Quads","Hams & glutes","Biceps","Triceps"];
function weeklyVolumeIn(log,from,planned){
  var c={};
  WORDER.forEach(function(g){c[g]=0;});
  sessionsOf(log).forEach(function(s){
    if(s.date<from)return;
    s.entries.forEach(function(e){
      if(isActivity(e.name))return;
      var g=WGROUP[muscleOfEntry(e)];if(!g)return;
      c[g]+=working(e).length;});});
  var target=Math.max(8,Math.min(20,num(planned,12)));
  return {from:from,target:target,rows:WORDER.map(function(g){return {g:g,sets:c[g]};})};}

/* One workout, muscle by muscle (3.36, the live stats): the working sets logged and the
   sets the workout holds for each group of the weekly counts, by each exercise's primary
   muscle, as the weekly counts are. Cardio and sport are not counted. planned is never
   fewer than done (a set added past the plan). */
function sessionMusclesIn(s){
  var c={};WORDER.forEach(function(g){c[g]={g:g,done:0,planned:0};});
  ((s&&s.entries)||[]).forEach(function(e){
    if(isActivity(e.name))return;
    var g=WGROUP[muscleOfEntry(e)];if(!g)return;
    var d=working(e).length,pl=Math.max(d,num((e.planned||{}).sets,3)+num(e.extra,0));
    c[g].done+=d;c[g].planned+=pl;});
  return WORDER.map(function(g){return c[g];});}

/* Cardio and sport this week, in minutes, against the widely used guideline of 150
   minutes of moderate activity a week. Counted from the first day of the week, as the
   sets above are; recent says whether any was done in the last four weeks. */
function weeklyCardioIn(log,from,now){
  var min=0,recent=false,cut=isoBack(now,28);
  sessionsOf(log).forEach(function(s){
    s.entries.forEach(function(e){
      if(!isActivity(e.name))return;
      if(s.date>=cut)recent=true;
      if(s.date<from)return;
      (e.sets||[]).forEach(function(x){min+=num(x.min);});});});
  return {min:Math.round(min),target:150,recent:recent};}

/* ---- body ------------------------------------------------------------------- */
/* Weigh-ins in the window, or all of them for n = 0 (body.js has the rules). */
function weighInsIn(body,n,now){
  var list=weighInsOf(body);
  if(!n)return list;
  var w=win(n,now);
  return list.filter(function(b){return inWin(b.date,w.from,w.to);});}
/* Body-fat figures the user entered, in the window, oldest first. */
function bodyFatSeriesIn(body,n,now){
  var w=n?win(n,now):null;
  return (body||[]).filter(function(b){return num(b.bf)>0&&(!w||inWin(b.date,w.from,w.to));})
    .map(function(b){return {d:b.date,v:num(b.bf)};});}

/* ---- the redesign's summary cards ------------------------------------------ */
/* Upper or lower body, for the Strength filter. Core and anything unclassified is
   neither and shows only under All. */
var UPPER={Chest:1,Back:1,Shoulders:1,Biceps:1,Triceps:1,Forearms:1,Neck:1};
var LOWER={Quads:1,Hamstrings:1,Glutes:1,Adductors:1,Calves:1};
function liftHalf(entryOrName){
  var m=typeof entryOrName==="string"?muscleOfEntry({name:entryOrName}):muscleOfEntry(entryOrName);
  return UPPER[m]?"upper":LOWER[m]?"lower":"";}

/* One lift over the window: its e1RM trend, the change from the first estimate to the
   last, and what the latest session did (sets × typical reps · top weight). */
function liftProgressIn(log,name,n,now){
  var ser=e1rmSeriesIn(log,name,n,now),pct=null,ss=sessionsOf(log);
  if(ser.length>=2&&ser[0].v>0)pct=(ser[ser.length-1].v-ser[0].v)/ser[0].v*100;
  var last=null;
  for(var i=0;i<ss.length&&!last;i++){
    ss[i].entries.forEach(function(e){
      if(last||e.name!==name)return;
      var work=working(e);if(!work.length)return;
      var top=0,reps={};
      work.forEach(function(x){var w=num(x.w);if(w>top)top=w;reps[num(x.r)]=(reps[num(x.r)]||0)+1;});
      var common=+Object.keys(reps).sort(function(a,b){return reps[b]-reps[a]||b-a;})[0];
      last={sets:work.length,reps:common,w:top,date:ss[i].date};});}
  return {series:ser,pct:pct,last:last};}

/* The frame's "Strength +12% since start": how far the estimated maxes of the lifts
   trained most have moved across the window, averaged so one lift cannot carry it.
   Only lifts with two estimates in the window count. The series is the same figure
   session by session, 100 at the start, for the card's sparkline. */
function strengthIndexIn(log,n,k,now){
  var names=topLiftsIn(log).slice(0,k||5).map(function(L){return L.name;});
  var base={},pcts=[],byDate={};
  names.forEach(function(nm){
    var ser=e1rmSeriesIn(log,nm,n,now);
    if(ser.length<2)return;
    base[nm]=ser[0].v;
    pcts.push((ser[ser.length-1].v-ser[0].v)/ser[0].v*100);
    ser.forEach(function(p){(byDate[p.d]=byDate[p.d]||[]).push(p.v/base[nm]*100);});});
  var series=Object.keys(byDate).sort().map(function(d){
    var a=byDate[d];return {d:d,v:a.reduce(function(x,y){return x+y;},0)/a.length};});
  return {pct:pcts.length?pcts.reduce(function(a,b){return a+b;},0)/pcts.length:null,
    lifts:pcts.length,series:series};}

/* Days trained this calendar month, and sessions per week for the last six weeks
   (oldest first) for the card's bars. */
function consistencyMonthIn(log,now){
  var mo=now.slice(0,7),days={},ss=sessionsOf(log);
  ss.forEach(function(s){if(s.date.slice(0,7)===mo)days[s.date]=1;});
  var weeks=[];
  for(var b=5;b>=0;b--){
    var to=isoBack(now,b*7),from=isoBack(now,b*7+6),c=0;
    ss.forEach(function(s){if(inWin(s.date,from,to))c++;});
    weeks.push(c);}
  return {days:Object.keys(days).length,weeks:weeks};}

/* ---- the second redesign (owner, 5 Nov) ---------------------------------------- */
/* Weeks kept: someone training three days a week has no "days in a row", so the streak
   is weeks. ws: the first day of this week. need: the plan's sessions a week (at least 1).
   A week counts when it held that many training days. This week counts once it has;
   until then the run is the weeks before it, and this week is not yet a break. */
function weekRunIn(log,ws,need){
  need=Math.max(1,Math.round(num(need,3)));
  var days={};sessionsOf(log).forEach(function(s){days[s.date]=1;});
  var count=function(from){var c=0;for(var i=0;i<7;i++)if(days[isoBack(from,-i)])c++;return c;};
  var now=count(ws),run=0;
  for(var k=1;k<=260;k++){var c=count(isoBack(ws,7*k));if(c>=need)run++;else break;}
  if(now>=need)run++;
  return {now:now,need:need,weeks:run};}

/* The commitment board (owner, 17 Dec): how well a person keeps their OWN plan, so a
   three-day beginner and a six-day lifter compare fairly. Counted as weekRunIn counts,
   so the board and Profile's "weeks kept" never disagree.
   week: this week's first day. done/need: training days this week, and planned.
   streak: weeks kept in a row. rate4: of the last four full weeks, the share of planned
   days trained (a week's extra days do not make up for another's missing ones), as a
   whole percent. */
function commitIn(log,ws,need){
  var r=weekRunIn(log,ws,need),days={},kept=0;
  sessionsOf(log).forEach(function(s){days[s.date]=1;});
  for(var k=1;k<=4;k++){var from=isoBack(ws,7*k),c=0;for(var i=0;i<7;i++)if(days[isoBack(from,-i)])c++;kept+=Math.min(c,r.need);}
  return {week:ws,need:r.need,done:Math.min(7,r.now),streak:r.weeks,rate4:Math.round(100*kept/(4*r.need))};}

/* The trend of the scale, not its noise: each weigh-in moves the trend a tenth of the
   way to it per day since the last (an exponentially weighted average, as the Hacker's
   Diet draws it). For the chart only: the rate against the goal stays the regression in
   body.js. Oldest first: {d, v: the trend, raw: the weigh-in}. */
function smoothWeightsIn(body,n,now){
  var list=weighInsOf(body),out=[],tr=null,prev=null;
  list.forEach(function(b){
    var w=num(b.weight);
    if(tr==null)tr=w;
    else{var gap=Math.max(1,Math.round((Date.parse(b.date)-Date.parse(prev))/864e5));tr+=(w-tr)*(1-Math.pow(0.9,gap));}
    prev=b.date;out.push({d:b.date,v:Math.round(tr*100)/100,raw:w});});
  if(!n)return out;
  var w0=win(n,now);
  return out.filter(function(p){return inWin(p.d,w0.from,w0.to);});}

/* Hard sets per muscle, averaged per week over the window: the same muscles as this
   week's, so the two can sit side by side. */
function weeklySetsAvgIn(log,n,now){
  var w=win(n,now),c={},wk=Math.max(1,n/7);
  WORDER.forEach(function(g){c[g]=0;});
  sessionsOf(log).forEach(function(s){
    if(!inWin(s.date,w.from,w.to))return;
    s.entries.forEach(function(e){
      if(isActivity(e.name))return;
      var g=WGROUP[muscleOfEntry(e)];if(!g)return;
      c[g]+=working(e).length;});});
  var out={};WORDER.forEach(function(g){out[g]=Math.round(c[g]/wk*10)/10;});
  return out;}

/* A lift scored by its reps: one that moves the body and was never loaded in the window.
   An e1RM of the body plus nothing says little to anyone; the reps say what changed. */
function repsOnlyIn(log,name,n,now){
  if(!bwShare(name))return false;
  var w=n?win(n,now):null,loaded=false;
  sessionsOf(log).forEach(function(s){
    if(w&&!inWin(s.date,w.from,w.to))return;
    s.entries.forEach(function(e){if(e.name===name&&working(e).some(function(x){return num(x.w)>0;}))loaded=true;});});
  return !loaded;}
/* Best reps per session for one lift, oldest first. */
function repsSeriesIn(log,name,n,now){
  var w=n?win(n,now):null,out=[],ss=sessionsOf(log);
  for(var i=ss.length-1;i>=0;i--){
    var s=ss[i];if(w&&!inWin(s.date,w.from,w.to))continue;
    var best=0;
    s.entries.forEach(function(e){if(e.name!==name)return;working(e).forEach(function(x){if(num(x.r)>best)best=num(x.r);});});
    if(best)out.push({d:s.date,v:best});}
  return out;}
/* One lift, every session of it, newest first: the date and its working sets. */
function liftHistoryIn(log,name,k){
  var out=[];
  sessionsOf(log).forEach(function(s){
    if(out.length>=(k||20))return;
    s.entries.forEach(function(e){if(e.name!==name)return;var w=working(e);if(w.length)out.push({d:s.date,sets:w.map(function(x){return {w:num(x.w),r:num(x.r)};})});});});
  return out;}

/* Milestones, each with the day it was reached. Counts of workouts, weeks kept, the
   heaviest set ever, and how far the scale has moved the way the goal wants. Only what
   the log shows; nothing is predicted. lean: -1 losing, +1 gaining, 0 neither. */
var MS_WORK=[1,10,25,50,100,200,300,500],MS_LOAD=[60,100,140,180,220],MS_MOVE=[2,5,10,15,20];
function milestonesIn(log,lean){
  var ss=sessionsOf(log).slice().sort(function(a,b){return a.date<b.date?-1:a.date>b.date?1:0;}),out=[];
  var seen={};ss.forEach(function(s){seen[s.date]=1;});
  var dates=Object.keys(seen).sort();
  MS_WORK.forEach(function(k){if(dates.length>=k)out.push({kind:"work",n:k,d:dates[k-1]});});
  var top=0,hit={};
  ss.forEach(function(s){s.entries.forEach(function(e){if(isActivity(e.name))return;
    working(e).forEach(function(x){var w=num(x.w);if(w>top){top=w;MS_LOAD.forEach(function(k){if(w>=k&&!hit[k]){hit[k]=1;out.push({kind:"load",n:k,d:s.date});}});}});});});
  var list=weighInsOf(log.body);
  if(lean&&list.length>=2){
    var start=num(list[0].weight),done={};
    list.forEach(function(b){var moved=(num(b.weight)-start)*lean;
      MS_MOVE.forEach(function(k){if(moved>=k&&!done[k]){done[k]=1;out.push({kind:"move",n:k,d:b.date});}});});}
  out.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0;});
  var next=null,nw=MS_WORK.filter(function(k){return k>dates.length;})[0];
  if(nw)next={kind:"work",n:nw,left:nw-dates.length};
  return {earned:out,next:next,workouts:dates.length};}

/* A month in figures ("YYYY-MM"): workouts, sets, the lifts that moved most (first and
   last estimate in the month, two sessions at least), records set, the scale's trend and
   the waist from first to last, cardio minutes and distance. */
function monthRecapIn(log,mo){
  var ss=sessionsOf(log).filter(function(s){return s.date.slice(0,7)===mo;}),days={},sets=0,cmin=0,km=0;
  ss.forEach(function(s){days[s.date]=1;s.entries.forEach(function(e){
    if(isActivity(e.name)){(e.sets||[]).forEach(function(x){cmin+=num(x.min);km+=num(x.km);});return;}
    sets+=working(e).length;});});
  var names={};ss.forEach(function(s){s.entries.forEach(function(e){if(!isActivity(e.name)&&working(e).length)names[e.name]=1;});});
  var lifts=[];
  Object.keys(names).forEach(function(nm){
    var ser=e1rmSeriesIn({sessions:ss,body:log.body,weight:log.weight},nm,0);
    if(ser.length<2||!(ser[0].v>0))return;
    lifts.push({name:nm,from:ser[0].v,to:ser[ser.length-1].v,pct:(ser[ser.length-1].v-ser[0].v)/ser[0].v*100});});
  lifts.sort(function(a,b){return b.pct-a.pct;});
  /* Records: a lift's heaviest set first reached this month, over everything before it. */
  var before={},prs=0,all=sessionsOf(log).slice().sort(function(a,b){return a.date<b.date?-1:1;});
  all.forEach(function(s){s.entries.forEach(function(e){if(isActivity(e.name))return;
    var top=0;working(e).forEach(function(x){if(num(x.w)>top)top=num(x.w);});
    if(!top)return;
    if(s.date.slice(0,7)===mo&&before[e.name]!=null&&top>before[e.name])prs++;
    if(before[e.name]==null||top>before[e.name])before[e.name]=top;});});
  var tr=smoothWeightsIn(log.body,0).filter(function(p){return p.d.slice(0,7)===mo;});
  var wm=(log.body||[]).filter(function(b){return b.date.slice(0,7)===mo&&num(b.waist)>0;});
  return {mo:mo,workouts:Object.keys(days).length,sets:sets,lifts:lifts.slice(0,3),prs:prs,
    weight:tr.length>=2?{from:tr[0].v,to:tr[tr.length-1].v}:null,
    waist:wm.length>=2?{from:num(wm[0].waist),to:num(wm[wm.length-1].waist)}:null,
    cardio:Math.round(cmin),km:Math.round(km*10)/10};}

/* Cardio and sport over the window: minutes a week (weeks with none as zero), the
   distance, and the best running pace, from bouts of a kilometre or more. */
function cardioIn(log,n,now){
  var w=win(n,now),weeks=[],tot=0,km=0,best=null;
  for(var b=Math.ceil(n/7)-1;b>=0;b--)weeks.push({d:isoBack(now,b*7),from:isoBack(now,b*7+6),v:0});
  sessionsOf(log).forEach(function(s){
    if(!inWin(s.date,w.from,w.to))return;
    s.entries.forEach(function(e){if(!isActivity(e.name))return;
      (e.sets||[]).forEach(function(x){var m=num(x.min),k=num(x.km);tot+=m;km+=k;
        weeks.forEach(function(wk){if(inWin(s.date,wk.from,wk.d))wk.v+=m;});
        if(/^Running|Trail Running/.test(e.name)&&k>=1&&m>0){var pace=m/k;if(!best||pace<best.pace)best={pace:pace,d:s.date,km:k};}});});});
  return {weeks:weeks.map(function(x){return {d:x.d,v:Math.round(x.v)};}),min:Math.round(tot),km:Math.round(km*10)/10,best:best};}

/* Steps on the days they were logged, oldest first, and their average. */
function stepsIn(days,n,now){
  var w=win(n,now),out=[];
  Object.keys(days||{}).sort().forEach(function(d){var v=num((days[d]||{}).steps);if(v>0&&inWin(d,w.from,w.to)&&d<now)out.push({d:d,v:v});});
  return {days:out,avg:out.length?Math.round(out.reduce(function(a,p){return a+p.v;},0)/out.length):0};}

/* ---- the month as a calendar, and the month's lifting challenges (owner, 19 Dec) ---- */
/* A month as weeks, each starting on the person's first day of the week (ws: 1 Monday …
   7 Sunday, as schedule.js counts). Every row is seven days, the days of the months
   either side included and marked out. A week is kept when it holds need training days,
   as weekRunIn counts; one still running is kept once it has, and is "open" until then. */
function monthCalIn(log,mo,ws,need,now){
  need=Math.max(1,Math.round(num(need,3)));ws=Math.max(1,Math.min(7,Math.round(num(ws,1))));
  var days={};sessionsOf(log).forEach(function(s){if(s.date&&(s.entries||[]).length)days[s.date]=1;});
  var first=mo+"-01",wd=new Date(first+"T00:00:00Z").getUTCDay()||7;
  var start=isoBack(first,(wd-ws+7)%7),weeks=[];
  for(var w=0;w<6;w++){
    var from=isoBack(start,-7*w);if(w&&from.slice(0,7)!==mo)break;
    var row=[],c=0;
    for(var i=0;i<7;i++){var d=isoBack(from,-i);if(days[d])c++;
      row.push({d:d,in:d.slice(0,7)===mo,on:!!days[d],now:d===now,ahead:d>now});}
    var end=isoBack(from,-6);
    weeks.push({days:row,n:c,kept:c>=need,open:c<need&&end>=now&&from<=now,ahead:from>now});}
  return {mo:mo,need:need,weeks:weeks,days:Object.keys(days).filter(function(d){return d.slice(0,7)===mo;}).length};}

/* The month's lifting challenges: the volume of the whole month, and of the best single
   workout in it, each against the next of a ladder of round targets. Volume is
   Σ(weight × reps), as everywhere. The targets are goals to aim at, not figures about
   anyone: the ladder is in the unit the person reads (tiers in kg or in lb), and kg
   converts each to kilograms to compare (1 where the ladder is in kg).
   → {month:{v, done:[tier…], next}, session:{v, date, done, next}} */
var MONTH_TIERS=[25000,50000,100000,150000,200000,300000,500000],SESSION_TIERS=[2500,5000,10000,15000,20000,30000,50000];
function challengesIn(log,mo,kg){
  kg=num(kg,1)||1;
  var tot=0,best=0,bestD=null;
  sessionsOf(log).forEach(function(s){if(!s.date||s.date.slice(0,7)!==mo)return;
    var v=sessionVolumeIn(log,s);tot+=v;if(v>best){best=v;bestD=s.date;}});
  var ladder=function(v,tiers){var done=[],next=null;
    tiers.forEach(function(x){if(v>=x*kg)done.push(x);else if(next==null)next=x;});return {done:done,next:next};};
  var m=ladder(tot,MONTH_TIERS),s=ladder(best,SESSION_TIERS);
  return {month:{v:Math.round(tot),done:m.done,next:m.next},session:{v:Math.round(best),date:bestD,done:s.done,next:s.next}};}

export {sessionMusclesIn, bodyFatSeriesIn, challengesIn, MONTH_TIERS, SESSION_TIERS, monthCalIn, byUse, cardioIn, commitIn, consistencyMonthIn, e1rmSeriesIn, isoBack, liftHalf, liftHistoryIn, liftProgressIn, liftsIn, milestonesIn,
        monthRecapIn, muscleShareIn, newest, overviewIn, pct100, recentRecordsIn, repsOnlyIn, repsSeriesIn, smoothWeightsIn, stepsIn,
        strengthIndexIn, topLiftsIn, volumeSeriesIn, weekRunIn, weeklyCardioIn, weeklySetsAvgIn, weeklyVolumeIn, weighInsIn, win, working};
