/* Bunyan — coach: is each muscle ready, and is the next day the right one
   Owner, 2 Nov: "I have push today, but I decided to train pull, and tomorrow was
   planned to be pull: the app should understand that the muscles trained today need
   time to recover … and suggest or change the next day to the appropriate training
   day based on my split … based on the overall load on the majority of the muscles
   that day compared to the rest taken."

   The textbook's rule (js/knowledge/acute-variables.js, variables · frequency): at least
   one day of rest between sessions that stress the same muscles. So a muscle trained
   hard on a day is ready two days later, and not the day after: that day is the rest
   the rule asks for (owner, 2 Nov: Full A the day after Full A was let through when the
   day after counted as half-way there). How tired it is depends on how much it did, and it comes back over the days (3.70;
   owner, 23 Dec: "dynamic and actually change based on the load"). Before, four sets
   counted the same as fourteen, and a muscle sat at one number for two days and then
   jumped to ready.

   What each part rests on:
   - the dose: a hard set counts one for its main muscle and half for those it helps, as
     everywhere in the app; an easy set (RPE 6 or less) half, a set to failure (RPE 10)
     one and a half: training to failure slowed recovery by 24–48 h against the same work
     short of it (Morán-Navarro et al. 2017, Eur J Appl Physiol, 10 trained men);
   - the length: the book's day of rest (ready on the second day) up to about five sets,
     rising to a third day at eight: eight sets of ten still held strength down at 72 h
     (Bartolomei et al. 2017, Eur J Appl Physiol, 12 trained men);
   - the shape between those points (how deep a dose goes, and that most of the coming
     back is late, so the day after is still a rest day) is the app's modelling choice.
   Cardio and sport (3.74): a hard one tires the muscles that did it, and it used to count
   for nothing. Its load is minutes × effort out of 10, the session-RPE method (Foster et
   al. 2001; validated across sports, Haddad et al. 2017, Front Neurosci), set against
   lifting by one known point: a football match, 90 minutes at 8, leaves the legs about
   three days short (Silva et al. 2018, Sports Med, a meta-analysis), which is what eight
   hard sets do here. So 90 units count as one hard set; that rate is the app's modelling
   choice. An effort of 4 or less counts nothing: easy cardio is what the book puts between
   hard sessions.
   So the figure is an estimate and is shown as one, in tens. Sessions add up.
   Soreness the person logged on the recovery sheet (7 or more out of 10, in the last
   two days) holds back every muscle they trained in that time.

   readiness(sessions, today, info, sore) → {muscle: 0..1}
   dayReady(dayEx, ready, info)           → 0..1, weighted by the day's planned sets
   suggest(days, plannedIdx, ready, info)  → {from, to, ready, toReady, tired[]} or null

   Pure, like the rest of js/coach/: sessions, dates and the library's answers come in
   as arguments. */
import {dayNo, infoOf, num, workSets} from "./util.js";

var REST_DAYS=2,SORE=7,SORE_HOLD=0.5;
/* How tired a dose leaves a muscle the day it is done (0..1): two sets half, four three
   quarters, eight nearly all. */
function depth(sets){return 1-Math.pow(2,-sets/2);}
/* Days until it is ready again: two by the rule, three from eight hard sets. */
function daysFor(sets){return REST_DAYS+Math.max(0,Math.min(1,(sets-5)/3));}
/* What is left of it after so many days. Past the book's day of rest a muscle may be
   trained again however heavy the session was: what remains is shown, but never tips
   a muscle into too soon (LOW; readiness), or the coach would argue with the rule its own
   plans are built on. Jumps are the exception the book makes (min: LONG_DAYS). */
function left(sets,ago,min){var D=Math.max(daysFor(sets),min||0);if(ago>=D)return 0;
  return depth(sets)*(1-Math.pow(ago/D,2));}
/* A day is worth swapping when most of its planned work lands on muscles still tired,
   and another day of the program would be clearly fresher. */
var LOW=0.65,BETTER=0.25;

/* A bout's load: minutes × effort, for efforts over an easy one. */
var PER_SET=90,EASY=4,HARD=7;
/* What is gentle by nature (a walk, yoga) only from a hard effort. */
function actUnits(e,gentle){
  return ((e&&e.sets)||[]).reduce(function(a,x){var r=num(x&&x.rpe);return a+(r>EASY&&(!gentle||r>=HARD)?num(x.min)*r:0);},0);}

/* Hard sets per muscle in one session: a working set counts in full for its main muscle
   and half for those it also works; a set logged at RPE 6 or easier counts half,
   one at RPE 10 one and a half. */
function loadOf(s,I){
  var m={};
  (s.entries||[]).forEach(function(e){
    if(I.activity(e.name)){var w=I.works(e.name),u=w?actUnits(e,I.gentle&&I.gentle(e.name)):0;
      if(u)Object.keys(w).forEach(function(x){m[x]=(m[x]||0)+u/PER_SET*w[x];});
      return;}
    var n=0;workSets(e).forEach(function(x){var r=num(x.rpe);n+=!r?1:r<=6?0.5:r>=10?1.5:1;});
    if(!n)return;
    var main=e.muscle||I.muscle(e.name);
    m[main]=(m[main]||0)+n;
    (I.secondary(e.name)||[]).forEach(function(x){if(x!==main)m[x]=(m[x]||0)+n/2;});});
  return m;}

/* Longer for jumps (js/knowledge/plyometrics.js recovery; acute-variables.js, the
   complex system): a muscle that jumped after a heavy lift for it in the same session
   (a complex: squat then squat jump) needs 72 hours, and so does one a beginner jumped
   with (novices 48–72 h: the top of it). Three days, where everything else needs two. */
var LONG_DAYS=3;
function longOf(s,I,novice){
  var jumped={},heavy={};
  (s.entries||[]).forEach(function(e){
    if(I.activity(e.name)||!workSets(e).length)return;
    var m=e.muscle||I.muscle(e.name);
    if(I.plyo(e.name)){jumped[m]=1;(I.secondary(e.name)||[]).forEach(function(x){jumped[x]=1;});}
    else if(I.compound(e.name))heavy[m]=1;});
  var out={};Object.keys(jumped).forEach(function(m){if(novice||heavy[m])out[m]=1;});
  return out;}
function readiness(sessions,today,info,sore,o){
  var I=infoOf(info),t=dayNo(today),tired={},older={},novice=!!(o&&o.novice);
  (sessions||[]).forEach(function(s){
    var ago=t-dayNo(s.date);
    if(ago<0||ago>=LONG_DAYS)return;
    var long=longOf(s,I,novice),load=loadOf(s,I);
    Object.keys(load).forEach(function(mu){
      var f=left(load[mu],ago,long[mu]?LONG_DAYS:0);
      var to=ago>=REST_DAYS&&!long[mu]?older:tired;
      if(f>0)to[mu]=1-(1-(to[mu]||0))*(1-f);});});
  /* o.rule: only what the rest rule holds back, for deciding whether a day is too soon. */
  if(!(o&&o.rule))Object.keys(older).forEach(function(mu){var now=tired[mu]||0,all=1-(1-now)*(1-older[mu]);
    tired[mu]=Math.max(now,Math.min(all,1-LOW));});
  var out={};
  Object.keys(tired).forEach(function(mu){out[mu]=1-tired[mu];});
  /* Sore, and said so: what was trained in the last two days is not ready yet. */
  if(num(sore)>=SORE)Object.keys(out).forEach(function(mu){out[mu]=Math.min(out[mu],SORE_HOLD);});
  return out;}

/* How ready a planned day is: its planned sets per muscle, weighted by each muscle's
   readiness. A muscle not trained lately is fully ready. */
function plannedLoad(dayEx,I){
  var m={},tot=0;
  (dayEx||[]).forEach(function(e){
    if(I.activity(e.name)){var w=I.works(e.name),u=w&&num(e.rpe)>EASY&&(!I.gentle(e.name)||num(e.rpe)>=HARD)?num(e.min)*num(e.rpe)/PER_SET:0;
      if(u)Object.keys(w).forEach(function(x){m[x]=(m[x]||0)+u*w[x];tot+=u*w[x];});
      return;}
    var n=Math.max(1,num(e.sets)||num(e.planned&&e.planned.sets)||3),main=e.muscle||I.muscle(e.name);
    m[main]=(m[main]||0)+n;tot+=n;
    (I.secondary(e.name)||[]).forEach(function(x){if(x!==main){m[x]=(m[x]||0)+n/2;tot+=n/2;}});});
  return {m:m,tot:tot};}
function dayReady(dayEx,ready,info){
  var I=infoOf(info),pl=plannedLoad(dayEx,I);
  if(!pl.tot)return 1;
  var s=0;Object.keys(pl.m).forEach(function(mu){s+=pl.m[mu]*(ready[mu]==null?1:ready[mu]);});
  return s/pl.tot;}

/* The muscles that make a day not ready: those carrying a real share of its work and
   still tired, most work first. */
function tiredOn(dayEx,ready,info){
  var I=infoOf(info),pl=plannedLoad(dayEx,I);
  /* A real share: two sets or more of it, or a sixth of the day. A full-body day gives
     each muscle a small share, and every one still tired is worth naming. */
  return Object.keys(pl.m).filter(function(mu){return ready[mu]!=null&&ready[mu]<0.75&&(pl.m[mu]>=2||pl.m[mu]>=pl.tot*0.15);})
    .sort(function(a,b){return pl.m[b]-pl.m[a];});}

/* days: the program's days in order ({id, name, ex}); plannedIdx: the one due. When it
   is not ready and another training day is clearly fresher, that one, preferring the
   nearest after the planned one in the program's order (the split stays in its order
   as far as it can). Rest days are never suggested: resting is always open. */
function suggest(days,plannedIdx,ready,info){
  var d=days&&days[plannedIdx];
  if(!d||!(d.ex||[]).length)return null;
  var r0=dayReady(d.ex,ready,info);
  if(r0>=LOW)return null;
  var best=null;
  for(var k=1;k<days.length;k++){
    var j=(plannedIdx+k)%days.length,c=days[j];
    if(!c||!(c.ex||[]).length||c.id===d.id)continue;
    var r=dayReady(c.ex,ready,info);
    if(r>=r0+BETTER&&(!best||r>best.r+0.05))best={i:j,r:r};}
  if(!best)return null;
  return {from:d.id,to:days[best.i].id,ready:r0,toReady:best.r,tired:tiredOn(d.ex,ready,info)};}

export {loadOf, dayReady, LONG_DAYS, readiness, suggest, tiredOn, LOW, REST_DAYS};
