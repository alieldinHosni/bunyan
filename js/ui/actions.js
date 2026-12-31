/* Bunyan — actions
   Sheet plumbing and the ACT registry: things that change state. */
import {t} from "../i18n/dict.js";
import {clearCrop} from "./avcrop.js";
import {featOn} from "../engine/feat.js";
import {addMine, exIdOf, isBarbell, kindOf, LIB, muscleOf, muscleOfEntry, pickable} from "../data/exercises.js";
import {avoids, doseFor, standIn, usable, limitsOf} from "../engine/plan.js";
import {actInfo, actMuscle, isActivity} from "../data/activities.js";
import {exName} from "../i18n/exnames.js";
import {barKg, deloadSets, inDeload, recordsIn, avgRPE, nextTime, prevPerf, recommend, sessionVolume} from "../engine/formulas.js";
import {asStarted, blockDay, blockNow, ensureBlock, phaseNow} from "../engine/blocks.js";
import {supersetsFor} from "../engine/phase.js";
import {noteSet, sessionClock, sessionWall} from "./views/session.js";
import {coolFor} from "./views/warmup.js";
import {noteTicks} from "../engine/warmup.js";
import {stopHold} from "./hold.js";
import {leave} from "./motion.js";
import {FOODDB, nutritionFor, recalcItem, toLogItem} from "../engine/nutrition.js";
import {render} from "./render.js";
import {pushNav, resetNav} from "./nav.js";
import {spreadWd} from "../engine/schedule.js";
import {addsOn} from "../engine/missed.js";
import {day, ex} from "../data/splits.js";
import {autoSave, turnOff} from "../engine/backup.js";
import {CLOUD} from "../data/cloud.js";
import {addProgram, trainOn, makeProgram, editSplit, ownerOf, allSplits, CUR, curProfile, dayOf, dayRec, dropProfileData, freshDB, migrate, PROFILES, recordSession, S, saveDB, setProfiles, setS, split, switchProfile, travelGear} from "../state.js";
import {MEM, num, PERSIST, r1, today, uid, wr} from "../util.js";
import {audioOn, endRest, ex_isTimed, keepAwake, play, tap, toast, V} from "./view.js";

/* ============================================================ actions */
function openSheet(name,data){V.sheet=name;V.sd=data||null;render();}
/* A photo being placed (js/ui/avcrop.js) is let go with its sheet. */
function closeSheet(){if(V.sheet==="set_avatar"||V.sheet==="covpick")clearCrop();
  /* The picker opened while making a program goes back to it, its name and days as they were. */
  if(V.sheet==="covpick"&&V.sd&&V.sd.np){V.sheet="newprog";V.sd=V.sd.np;render();return;}
  /* A weight or steps typed and left with the X was not saved: the sheet opens next time from
     what is, not from what was let go. */
  V.draft.bw=V.draft.st=V.draft.gw=null;
  V.sheet=null;V.sd=null;V.exq="";V.kitq="";V.kitmine=null;V.kitopen=null;render();}
function val(id){var el=document.getElementById(id);return el?el.value:"";}

/* Named actions for the ask/confirm sheets. Nothing is eval'd: the sheet carries
   an action name, and the registry below owns the behaviour. */
/* Whoever follows this profile, or is followed by it, live: what is kept for them on the server goes with it (js/engine/room.js). */
function stopPairs(){
  if(!CLOUD.url)return;var l=(S.helpers||[]).concat(S.people||[]).filter(function(x){return x.lv||x.lk;}).map(function(x){return {key:x.key,lv:x.lv,lk:x.lk,met:x.met,see:!!x.see,up:!!x.up};}),k=CUR;
  try{localStorage.removeItem("bunyan:tell:"+k);localStorage.removeItem("bunyan:claim");}catch(e){}
  if(l.length)import("../engine/room.js").then(function(m){m.toStop(l);}).catch(function(){});}
var ACT={};
function askText(o){openSheet("ask",o);}
function askConfirm(o){openSheet("confirm",o);}
function runAct(name,value){
  var f=ACT[name],d=V.sd&&V.sd.data;
  closeSheet();
  if(f)f(value,d);}

/* A new program opens straight in its builder: three days, by weekday, spread over
   the week. It is not made active until you say so — the builder's button does that. */
ACT.newsplit=function(name,n,cover){
  n=n||3;var wd=spreadWd(n),ns=[];for(var i=1;i<=n;i++)ns.push(i);
  var sp={id:uid(),name:String(name).trim(),from:null,schedule:"week",
    days:ns.map(function(n,i){var d=day(t("Day")+" "+n,[]);d.wd=[wd[i]];return d;})};
  if(cover)sp.cover=cover;
  (S.programs=S.programs||[]).push(sp);
  saveDB();pushNav();V.tab="train";V.previewId=sp.id;V.train="builder";render();window.scrollTo(0,0);};
ACT.renamesplit=function(name,id){
  var sp=editSplit(id);if(!sp)return;sp.name=String(name).trim();saveDB();render();};
/* A saved meal is made the way a program is: named first, then filled in its own
   screen from the same search as logging. */
ACT.newmeal=function(name){
  var m={id:uid(),name:String(name).trim(),items:[]};
  (S.savedMeals=S.savedMeals||[]).push(m);
  saveDB();pushNav();V.tab="food";V.meal=null;V.smeal=m.id;render();window.scrollTo(0,0);};
ACT.renamemeal=function(name,id){
  var m=(S.savedMeals||[]).filter(function(x){return x.id===id;})[0];if(!m)return;
  m.name=String(name).trim();saveDB();render();};
ACT.delsaved=function(_,id){
  var m=(S.savedMeals||[]).filter(function(x){return x.id===id;})[0];
  S.savedMeals=(S.savedMeals||[]).filter(function(x){return x.id!==id;});
  if(V.smeal===id){resetNav();V.smeal=null;V.tab="food";pushNav();V.fplan="foods";}
  saveDB();render();if(m)toast(m.name+" "+t("deleted."));};
ACT.addday=function(name){var d=day(name,[]);d.wd=[];split().days.push(d);saveDB();render();};
ACT.renameday=function(name,id){
  var d=dayOf(id);if(!d)return;d.name=name;saveDB();render();};
/* A template becomes your own program; one of yours becomes the active one. */
function useTemplate(id,activate){
  var tp=allSplits().filter(function(x){return x.id===id&&!editSplit(x.id);})[0];
  if(!tp)return null;
  return addProgram(makeProgram(tp),activate);}
ACT.adopt=function(_,id){
  var own=editSplit(id);
  if(own)trainOn(own.id);else own=useTemplate(id,true);
  if(!own)return;
  /* Back to the program, now the active one, where it was chosen. */
  resetNav();V.tab="train";V.train="days";V.tdate=null;pushNav();V.train="plan";V.tplan="program";
  saveDB();render();window.scrollTo(0,0);
  toast(own.name+" "+t("is now your training."));};
ACT.addprog=function(_,id){
  var own=useTemplate(id,false);if(!own)return;
  saveDB();V.tab="train";V.previewId=own.id;V.train="builder";render();window.scrollTo(0,0);
  toast(own.name+" "+t("is in My programs."));};
ACT.delday=function(_,id){
  var sp=ownerOf(id)||split();sp.days=sp.days.filter(function(x){return x.id!==id;});
  /* Back to where the day was opened from: the program's builder or the plan page. */
  if(V.previewId&&editSplit(V.previewId)===sp)V.train="builder";else{V.train="plan";V.tplan="program";}
  saveDB();render();};
ACT.delsplit=function(_,id){
  if(id===S.activeProgram){toast(t("Switch to another program first."));return;}
  var gone=editSplit(id);
  S.programs=(S.programs||[]).filter(function(x){return x.id!==id;});
  if(V.train==="builder"&&V.previewId===id){resetNav();V.tab="train";V.train="days";pushNav();V.train="plan";V.tplan="programs";V.previewId=null;}
  saveDB();render();if(gone)toast(gone.name+" "+t("deleted."));};
/* An amount set in grams: recompute from the source food where we still have it,
   scale what was stored where we do not. js/ui/handlers/food.js uses it for a food
   it cannot open on the servings screen. */
function scaleItem(it,g){
  var f=((S.myFoods||[]).concat(FOODDB||[])).filter(function(x){return x.id===it.fid;})[0];
  if(f){var n=nutritionFor(f,g);
    it.kcal=n.kcal;it.p=n.p;it.c=n.c;it.f=n.f;it.fib=n.fib;}
  else{var k=it.grams?g/it.grams:1;
    it.kcal=Math.round(it.kcal*k);it.p=r1(it.p*k);it.c=r1(it.c*k);
    it.f=r1(it.f*k);it.fib=r1((it.fib||0)*k);}
  it.grams=g;it.label=g+" g";}
/* The person's own exercise (3.67, js/ui/newex.js): its name, how it is logged, its
   kit and its muscles. d.from: the picker's context it was opened from. */
ACT.customex=function(o,d){
  if(typeof o==="string")o={n:o,m:V.exm&&V.exm!=="All"?V.exm:"Other"};
  var name=String(o.n||"").trim();if(!name)return;
  if(LIB.some(function(l){return l[0].toLowerCase()===name.toLowerCase();})){
    toast(t("That exercise is already in your library."));return;}
  var rec={id:"u_"+uid(),n:name,m:o.m||"Other"};
  if(o.ph)rec.ph=o.ph;if(o.k)rec.k=o.k;if(o.e)rec.e=o.e;if(o.x&&o.x.length)rec.x=o.x.slice();
  (S.myEx=S.myEx||[]).push(rec);addMine(rec);
  saveDB();
  /* Put the picker's context back so a custom exercise can still land in the day or
     replace the live one, exactly like a library pick. */
  V.sd=(d&&d.from)||null;
  /* Adding to a workout: it joins the ones ticked (3.72). */
  if(V.sd&&V.sd.addlive&&S.active){var sdA=V.sd;sdA.pick=(sdA.pick||[]).concat(name);V.exq="";openSheet("exercise",sdA);return;}
  var landed=!!dayOf(V.dayId)||(V.sd&&(V.sd.swaplive||V.sd.addlive)&&S.active)||!!(V.sd&&V.sd.timp&&V.tp);
  addExercise(name);
  if(!landed){V.sd=null;render();toast(name+" "+t("is in your library."));}};
ACT.delset=function(_,i){
  var e=S.active&&S.active.entries[V.logIdx];if(!e)return;
  /* Play the row out before the state change removes it. Splicing first would leave
     nothing on screen to animate, and the list would appear to jump. */
  leave(document.querySelector('#app .wsr[data-k="set:'+i+'"]'),function(){
    e.sets.splice(i,1);V.fresh=-1;saveDB();syncDraft();render();});};
ACT.discard=function(){
  S.active=null;endRest();V.fresh=-1;
  keepAwake(false);saveDB();V.tab="train";V.train="days";render();window.scrollTo(0,0);};
ACT.newprofile=function(name){
  var np={id:uid(),name:name,owner:false};
  PROFILES.push(np);wr("bunyan:profiles",PROFILES);switchProfile(np.id,render);render();};
ACT.renameprofile=function(name){
  curProfile().name=name;wr("bunyan:profiles",PROFILES);render();};
ACT.delprofile=function(){
  var gone=CUR;turnOff().catch(function(){});stopPairs();
  /* The workspaces of the people this profile helped go with it (js/ui/studio.js). */
  PROFILES.forEach(function(p){if(p.work&&p.work.by===gone){try{localStorage.removeItem("bunyan:db:"+p.id);}catch(e){}dropProfileData(p.id);}});
  setProfiles(PROFILES.filter(function(p){return p.id!==gone&&!(p.work&&p.work.by===gone);}));
  wr("bunyan:profiles",PROFILES);
  try{PERSIST?localStorage.removeItem("bunyan:db:"+gone):delete MEM["bunyan:db:"+gone];}catch(e){}
  dropProfileData(gone);        /* its history and food log outlive the blob otherwise */
  switchProfile(PROFILES[0].id,render);render();};
ACT.wipe=function(word){
  if(String(word).trim().toUpperCase()!=="DELETE"){
    toast(t("Nothing was deleted."));return;}
  /* The plans of the people they help are on this phone too (js/ui/studio.js). */
  var by=CUR;PROFILES.forEach(function(p){if(p.work&&p.work.by===by){try{localStorage.removeItem("bunyan:db:"+p.id);}catch(e){}dropProfileData(p.id);}});
  setProfiles(PROFILES.filter(function(p){return !(p.work&&p.work.by===by);}));wr("bunyan:profiles",PROFILES);
  /* Everything is everything: the locked copy online too (engine/backup.js). */
  turnOff().catch(function(){});stopPairs();
  dropProfileData(CUR);
  setS(freshDB());migrate();saveDB();switchProfile(CUR,render);render();
  toast(t("Everything was deleted."));};
/* Both of these are reached from inside the food sheet, so they hand control back
   to it rather than dropping the user on the screen behind. */
ACT.grams=function(v,d){
  var g=num(v,0),it=V.food&&V.food.items[d.idx];
  openSheet("addfood",{meal:d.meal});
  if(g<=0){toast(t(d.unit?"Enter an amount first.":"Enter a number of grams."));return;}
  if(!it)return;
  /* An amount in the item's own measure keeps that measure; grams become grams. */
  it.parsed.unit=d.unit||"g";it.parsed.qty=g;
  recalcItem(it);render();};
ACT.savemeal=function(name,d){
  /* A pending "Did you mean" has no food yet; toLogItem would throw on it. */
  var good=V.food.items.filter(function(i){return i.status!=="unknown"&&i.status!=="suggest";}).map(toLogItem);
  openSheet("addfood",{meal:d.meal});
  if(!good.length){toast(t("Nothing to save."));return;}
  S.savedMeals.push({id:uid(),name:name,items:good});saveDB();
  render();toast(t("Saved as")+" “"+name+"”.");};

/* Which week of its program today falls in, from the day it was imported or built
   with a start: 1 for the first seven days. 0 when the program has no start. */
function programWeek(sp){
  if(!sp||!sp.start)return 0;
  /* Counted in days, not hours: the week the clocks go forward is an hour short. */
  var ms=Date.parse(today())-Date.parse(sp.start);
  return ms>=0?Math.floor(ms/6048e5)+1:0;}
/* An exercise kept for some weeks of a program — balance work in weeks 1–4, hops from
   week 9 — joins a workout only in those weeks. */
function inWeek(e,wk){return !(e.wk&&wk&&(wk<e.wk[0]||wk>e.wk[1]));}
/* The kit at hand while travel mode is on (S.travel, from its start if it has one, until
   its date), else null. */
/* past: a date before today (owner, 4 Nov: "sometimes I train but forget to use the
   app"). The same workout screen, saved under that day: no clock, no rest timer, no
   warm-up or how-do-you-feel question, and no time recorded, since none was. */
function startDay(dayId,past){
  var d=dayOf(dayId);if(!d||!d.ex.length)return;
  if(past&&!(/^\d{4}-\d{2}-\d{2}$/.test(past)&&past<today()))past=null;
  var sp=ownerOf(d.id)||split(),wk=programWeek(sp);
  var list=d.ex.filter(function(e){return inWeek(e,wk);});
  if(!list.length)list=d.ex;
  /* This week of the block: how many reps to leave, and sets moved by the answers
     after earlier workouts. The plan itself is not changed. */
  ensureBlock();
  var blk=blockNow();
  list=blockDay(list);
  /* Phase 2 runs in supersets (engine/phase.js supersetsFor): the stable lift, then the
     less stable one of the same movement, slow, then the rest. Only pairs the library has
     both halves of, with the kit at hand and nothing a limit rules out. */
  var ph2=phaseNow();
  if(ph2&&ph2.n===2&&!(blk&&blk.light)){
    var lim2=limitsOf(S.profile),pv=ph2.reps||{min:8,max:12},tg2=travelGear()||S.gear;
    var prs=supersetsFor(list,function(n){return LIB.some(function(l){return l[0]===n;})&&usable(n,tg2)&&!avoids(n,lim2);});
    prs.slice().reverse().forEach(function(x){var e0=list[x.after],g="p2"+x.after;
      list=list.slice();list[x.after]=Object.assign({},e0,{grp:g});
      list.splice(x.after+1,0,{id:uid(),name:x.name,sets:e0.sets,lo:pv.min,hi:pv.max,rest:e0.rest,rir:e0.rir,grp:g,tempo:"slow (4-2-1-1)",phase:2});});}
  /* Lifts carried onto today from a missed day (js/engine/missed.js), after the day's own. */
  var carried=past?[]:addsOn(today(),d.id).filter(function(a){return !list.some(function(e){return e.name===a.name;});});
  if(carried.length)list=list.concat(carried.map(function(a){return {name:a.name,sets:a.sets,lo:a.lo,hi:a.hi,rest:a.rest,rir:a.rir};}));
  /* Created on the tap that starts the workout (a user gesture, which iOS requires),
     so logging the first set does not pay for it. */
  audioOn();
  S.active={id:uid(),date:past||today(),started:Date.now(),lastSet:Date.now(),activeMs:0,idx:0,
    past:past?true:undefined,ready:past?0:undefined,warm:past?"done":undefined,
    splitId:split().id,dayId:d.id,dayName:d.name,dayNotes:(d.notes||[]).slice(),
    block:blk?{n:blk.block,week:blk.week,light:blk.light}:undefined,light:inDeload()?true:undefined,
    entries:list.map(function(e){
      /* Resolved from the library as the session is created, so the record this
         workout leaves behind is right even if the plan's cached muscle is not. What
         the plan says about doing it — the cue, the starting weight, seconds or reps,
         one side at a time, as many as you can — travels with it. */
      var pl={sets:isActivity(e.name)||!inDeload()?e.sets:deloadSets(e.sets),lo:e.lo,hi:e.hi,min:e.min||0,rpe:e.rpe||0,km:e.km||0};
      if(e.note)pl.note=e.note;
      if(e.w0!=null)pl.w0=e.w0;
      if(e.timed)pl.timed=true;
      if(e.tempo)pl.tempo=e.tempo;if(e.phase)pl.phase=e.phase;
      if(e.side)pl.side=true;
      if(e.amrap)pl.amrap=true;
      if(e.rir!=null)pl.rir=e.rir;
      if(e.plan!=null)pl.plan=e.plan;
      /* Kit you do not have: the same movement on what you do, offered beside it
         (the plan's own other choice wins where it gave one). */
      var alt=e.alt||null,altWhy=null,nm=e.name;
      /* Travel mode: what needs kit left at home is swapped for the closest stand-in with
         the kit at hand, for this workout; the original stays a tap away (alt). */
      var tg=travelGear();
      if(tg&&!isActivity(e.name)&&!usable(e.name,tg)){var ts=standIn(e.name,tg,limitsOf(S.profile));if(ts){alt=e.name;altWhy="travel";nm=ts;}}
      else if(!alt&&!isActivity(e.name)&&!pickable(e.name)){alt=standIn(e.name,S.gear,limitsOf(S.profile))||null;if(alt)altWhy="gear";}
      if(nm!==e.name)return {name:nm,exId:exIdOf(nm),kind:kindOf(nm),muscle:muscleOf(nm),planned:pl,rest:e.rest,grp:e.grp||null,alt:alt,altWhy:altWhy,sets:[]};
      return {name:e.name,exId:e.exId||exIdOf(e.name),kind:e.timed&&!isActivity(e.name)?"timed":kindOf(e.name),muscle:muscleOfEntry(e),planned:pl,
              rest:e.rest,grp:e.grp||null,alt:alt,altWhy:altWhy||undefined,sets:[]};})};
  V.logIdx=0;V.tab="train";V.train="days";endRest();stopHold();V.fresh=-1;
  keepAwake(true);syncDraft();saveDB();render();}

/* A run, a match, a class — logged on its own, outside the plan. It carries no day
   id, so the rotation carries on from the last planned day as if it had not happened. */
/* A day gone by, or null: what is started for it is logged afterwards, under its date and
   with no time (a run, a match, a workout made up or done again, 3.78). */
function gone(d){return /^\d{4}-\d{2}-\d{2}$/.test(d||"")&&d<today()?d:null;}
function asPast(d){if(!gone(d))return;Object.assign(S.active,{date:d,past:true,ready:0,warm:"done"});keepAwake(false);}
function startActivity(name,day){
  if(S.active)return;
  S.active={id:uid(),date:today(),started:Date.now(),lastSet:Date.now(),activeMs:0,idx:0,
    splitId:split().id,dayId:null,dayName:exName(name),
    entries:[{name:name,exId:exIdOf(name),kind:"activity",muscle:actMuscle(name)||"Cardio",planned:{sets:1,lo:0,hi:0},rest:0,grp:null,sets:[]}],
    /* Picked to be written down, a run or a match is over: no warm-up opens it (owner, 26 Dec:
       "I get the warm up page for the running after I finish the run?"). A planned cardio day
       is started, not written down, and keeps its own. */
    warm:"over"};
  V.logIdx=0;V.tab="train";V.train="days";endRest();stopHold();V.fresh=-1;
  keepAwake(true);asPast(day);syncDraft();saveDB();render();}

/* A quick workout (3.68, js/engine/generate.js): its exercises as made, already shaped
   to this week of the block. Like an activity it carries no day id, so the plan's
   rotation carries on from the last planned day. */
function madeEntry(e){
  var pl={sets:inDeload()?deloadSets(e.sets):e.sets,lo:e.lo,hi:e.hi,min:0,rpe:0,km:0};
  if(e.rir!=null)pl.rir=e.rir;if(e.tempo)pl.tempo=e.tempo;if(e.phase)pl.phase=e.phase;
  return {name:e.name,exId:exIdOf(e.name),kind:kindOf(e.name),muscle:muscleOf(e.name),planned:pl,rest:e.rest,grp:null,alt:null,sets:[]};}
function startGenerated(list,name){
  if(!list||!list.length)return;
  /* Made inside a workout started empty: it fills that one. */
  if(S.active){if(S.active.entries.length)return;
    S.active.entries=list.map(madeEntry);V.logIdx=0;V.lvShut=false;S.active.idx=0;V.fresh=-1;syncDraft();saveDB();render();return;}
  audioOn();
  S.active={id:uid(),date:today(),started:Date.now(),lastSet:Date.now(),activeMs:0,idx:0,
    splitId:split().id,dayId:null,dayName:name,gen:true,
    entries:list.map(madeEntry)};
  V.logIdx=0;V.tab="train";V.train="days";endRest();stopHold();V.fresh=-1;
  keepAwake(true);syncDraft();saveDB();render();}

/* A workout done before, or one saved, done again today (3.73): the same exercises and as
   many sets, in the same order and pairs; the weights are today's suggestions, not that
   day's. Outside the plan, as any extra session: the plan's own day stays where it is. */
function againOf(s){
  return {name:s.dayName,entries:(s.entries||[]).filter(function(e){return (e.sets||[]).length;}).map(function(e){
    var act=isActivity(e.name),p=JSON.parse(JSON.stringify(e.planned||{})),n=e.sets.filter(function(x){return !x.wu;}).length||1;
    delete p.plan;
    if(act)p={sets:1,lo:0,hi:0,min:num(e.sets[0].min)||30,km:num(e.sets[0].km)||0,rpe:num(e.sets[0].rpe)||6};
    else{p.sets=n;if(!p.amrap&&!(num(p.lo)&&num(p.hi))){var held=ex_isTimed(e),d=doseFor(e.name);p.lo=held?40:d.lo;p.hi=held?40:d.hi;if(held)p.timed=true;}}
    return {name:e.name,planned:p,rest:act?0:num(e.rest)||doseFor(e.name).rest,grp:e.grp||null};})};}
function startAgain(o,day){
  if(S.active||S.run||!o||!(o.entries||[]).length)return false;
  audioOn();
  S.active={id:uid(),date:today(),started:Date.now(),lastSet:Date.now(),activeMs:0,idx:0,splitId:split().id,dayId:null,dayName:o.name,gen:true,
    entries:o.entries.map(function(e){var act=isActivity(e.name);
      return {name:e.name,exId:exIdOf(e.name),kind:kindOf(e.name),muscle:act?actMuscle(e.name)||"Cardio":muscleOf(e.name),planned:JSON.parse(JSON.stringify(e.planned)),rest:e.rest,grp:e.grp||null,alt:null,sets:[]};})};
  V.logIdx=0;V.lvShut=false;V.tab="train";V.train="days";endRest();stopHold();V.fresh=-1;
  keepAwake(true);asPast(day);syncDraft();saveDB();render();window.scrollTo(0,0);return true;}
/* A workout started with nothing in it (3.72): a list to fill as you go. Outside the plan,
   like the one above, so the rotation is where it was. */
function startEmpty(day){
  if(S.active||S.run)return;
  audioOn();
  S.active={id:uid(),date:today(),started:Date.now(),lastSet:Date.now(),activeMs:0,idx:0,
    splitId:split().id,dayId:null,dayName:t("My workout"),free:true,view:"list",warm:"done",entries:[]};
  V.logIdx=0;V.lvShut=false;V.tab="train";V.train="days";endRest();stopHold();V.fresh=-1;
  keepAwake(true);asPast(day);saveDB();render();}
/* Exercises added to the workout under way: this workout only, at the end, the plan left
   as it was. Each comes with the goal's own dose shaped to this week of the block, as the
   plan's own exercises do (it was 3 × 8–12 whatever the goal). One toast, with Undo. */
function addLive(names){
  var a=S.active;if(!a||!names.length)return;
  var stamp=a.started,was=a.entries.length,lifts=names.filter(function(n){return !isActivity(n);});
  var dosed={};asStarted(function(){return blockDay(lifts.map(function(n){var d=doseFor(n),e=ex(n,d.sets,d.lo,d.hi);e.rest=d.rest;e.rir=d.rir;return e;}));})
    .forEach(function(e){dosed[e.name]=e;});
  var fresh=names.map(function(n){
    var held=!isActivity(n)&&ex_isTimed({name:n,planned:{}});
    var e=dosed[n]&&!held?madeEntry(dosed[n]):liveEntry(n,null);e.live=true;
    /* Held or carried: seconds, as the built-in programs plan a plank (js/data/splits.js),
       not 8 to 12 of them; done before, the fields start from last time's. */
    if(held){e.planned={sets:3,lo:40,hi:40,timed:true};e.rest=45;}
    return e;});
  a.entries=a.entries.concat(fresh);
  if(!was){V.logIdx=0;a.idx=0;V.lvShut=false;}
  saveDB();closeSheet();syncDraft();render();
  toast(fresh.length===1?t("{ex} added as exercise {n}.").replace("{ex}",exName(names[0])).replace("{n}",a.entries.length)
    :t("{n} exercises added to this workout.").replace("{n}",fresh.length),function(){
    var b=S.active;if(!b||b.started!==stamp)return;
    var cur=b.entries[V.logIdx];
    b.entries=b.entries.filter(function(e){return fresh.indexOf(e)<0||e.sets.length;});
    if(!b.entries.length&&!b.free)return;
    var at=b.entries.indexOf(cur);V.logIdx=at>=0?at:Math.max(0,Math.min(V.logIdx,b.entries.length-1));b.idx=V.logIdx;
    saveDB();syncDraft();render();});}

/* What the next set reads before the user touches anything. Once a set is logged in
   this session the next one inherits it, so straight sets cost one tap. The
   recommendation engine drives only the opening set. */
/* The last warm-up logged on an exercise: this workout's, else the latest session's. */
function lastWarmup(e){
  var i,w=e.sets.filter(function(x){return x.wu;});
  if(w.length)return w[w.length-1];
  for(i=0;i<S.sessions.length;i++){
    var pe=S.sessions[i].entries.filter(function(x){return x.name===e.name&&(x.sets||[]).some(function(y){return y.wu;});})[0];
    if(pe){w=pe.sets.filter(function(y){return y.wu;});return w[w.length-1];}}
  return null;}
/* Numbers typed ahead in the list view (entry.pre, by working set): the lifter's own, so they are
   what the row starts from when its turn comes, and are not marked as a suggestion. */
function syncDraft(){
  draftFor();
  var e=S.active&&S.active.entries[V.logIdx],p=e&&e.pre&&e.pre[e.sets.filter(function(x){return !x.wu;}).length+1];
  if(!p||num(e.wuq)>0)return;
  if(p.w!=null)V.draft.w=p.w;
  if(p.r!=null)V.draft.r=p.r;
  V.draftSg=false;}
function draftFor(){
  if(!S.active)return;
  var e=S.active.entries[V.logIdx];if(!e)return;
  var last=e.sets.length?e.sets[e.sets.length-1]:null;
  if(isActivity(e.name)){
    /* The plan's target first, then the last time, then a sensible default. */
    var pl=e.planned||{},pa=last||(pl.min?null:(prevPerf(e.name)||{sets:[]}).sets[0]);
    V.draft.min=pa&&pa.min?num(pa.min):pl.min||(actInfo(e.name).grp==="Sports"?60:30);
    V.draft.km=pa&&pa.km?num(pa.km):pl.km||0;V.draft.rpe=pa&&pa.rpe?pa.rpe:pl.rpe||6;
    /* The last activity's heart rate and intervals are not this one's: they are in a sheet
       now, so nothing on the page would say they were carried over. */
    V.draft.hr=0;V.draft.ivn=V.draft.ivon=V.draft.ivoff=0;V.actIv=false;return;}
  /* RPE starts empty on every set. It is how that set felt, which nothing can know
     in advance; a pre-filled 8 was being saved as if the lifter had said it, and the
     progression rule then trusted it. */
  /* Whatever goes in the fields here is a suggestion, and is shown as one until the
     lifter touches it; a set logged untouched is marked as such. */
  V.draftSg=true;
  /* A warm-up being done (queued with + Warm-up) starts from the last warm-up on this
     exercise, today or before; with none, from the working set below, to step down
     from. A working set never starts from a warm-up's numbers. */
  if(num(e.wuq)>0&&e.wuRamp){var rk=e.sets.filter(function(x){return x.wu;}).length,rs=e.wuRamp[rk];
    if(rs){V.draft.w=num(rs.w);V.draft.r=num(rs.r);V.draft.rpe=null;return;}}
  if(num(e.wuq)>0){var lw=lastWarmup(e);
    if(lw){V.draft.w=num(lw.w);V.draft.r=num(lw.r);V.draft.rpe=null;return;}}
  last=null;
  for(var li=e.sets.length-1;li>=0;li--)if(!e.sets[li].wu){last=e.sets[li];break;}
  if(last){V.draft.w=num(last.w);V.draft.r=num(last.r);V.draft.rpe=null;return;}
  var p=prevPerf(e.name);
  var src=p?p.sets[0]:null;
  /* Simple mode: last time's numbers as they were, no worked-out next step. */
  var rec=featOn("suggest")?recommend(e):null;
  /* Never done before: the plan's own starting weight, if it gave one. */
  V.draft.w=rec&&rec.w?rec.w:(src?num(src.w):num(e.planned&&e.planned.w0));
  V.draft.r=src?num(src.r):e.planned.hi||8;
  /* Inside today's range: last time's reps from an old range (8 when today asks 12–20)
     contradicted the target and the recommendation on the same card (owner, 6 Nov). */
  var plo=num(e.planned&&e.planned.lo),phi=num(e.planned&&e.planned.hi);
  if(src&&plo&&phi>=plo&&!(e.planned&&e.planned.timed))V.draft.r=Math.max(plo,Math.min(phi,num(V.draft.r)));
  V.draft.rpe=null;
  /* A barbell is never lighter than its bar (owner, 27 Oct): a first time starts there. */
  if(isBarbell(e.name)&&num(V.draft.w)<barKg())V.draft.w=barKg();
  if(!p)V.draftSg=false;}

/* home: land on Training with a word, not on the finish page (a tracked run has its own,
   js/ui/run.js vRunEnd). */
function finishSession(home){
  var a=S.active;
  /* Counted before the filter below drops untouched exercises, because "6 of 6" and
     "every planned set logged" are about what the day asked for, not about what
     survived. */
  var exsPlanned=a.entries.length;
  var setsPlanned=a.entries.reduce(function(n,e){
    return n+((e.planned&&e.planned.sets)||0);},0);
  /* Untouched exercises are dropped — except one flagged as painful: that flag is
     history worth keeping, so a pattern can be noticed next time. */
  /* What the plan asked for and was left untouched, kept with the session so a skip that
     repeats is noticed (engine/drift.js workoutDrift). An exercise added during the
     workout was never asked for. */
  var skipped=a.entries.filter(function(e){return !e.sets.length&&!e.live&&!isActivity(e.name);}).map(function(e){return e.name;});
  a.entries=a.entries.filter(function(e){return e.sets.length||e.pain;});
  if(skipped.length)a.skipped=skipped;
  a.entries.forEach(function(e){delete e.pre;});
  if(!a.entries.some(function(e){return e.sets.length;})){S.active=null;endRest();keepAwake(false);saveDB();render();return;}

  /* A record by weight, by estimated max, or by reps at a weight — the best one per
     exercise. Measured against history, which this session has not joined yet. */
  var prs=[];
  a.entries.forEach(function(e){var rec=recordsIn(e);if(rec)prs.push(rec);});

  var prev=null;
  for(var i=0;i<S.sessions.length;i++)
    if(S.sessions[i].dayId===a.dayId){prev=S.sessions[i];break;}

  /* A match logged after the fact lasted as long as it says, not as long as the
     screen was open. */
  var actMin=0,actKcalT=0,actKm=0;
  a.entries.forEach(function(e){if(!isActivity(e.name))return;
    e.sets.forEach(function(x){actMin+=num(x.min);actKcalT+=num(x.kcal);actKm+=num(x.km);});});
  if(actMin*60000>(sessionClock(a).ms||0)){a.activeMs=actMin*60000;a.lastSet=Date.now();}
  /* Logged afterwards: how long it took is not known, so none is kept (the averages
     count timed sessions only), and it is put in its place among the days. */
  var past=!!a.past;
  if(past){a.activeMs=0;a.started=a.lastSet=Date.parse(a.date+"T12:00:00");}
  /* The stretch from the last set to Finish is part of it: the page said 17 minutes and the history 12. */
  else{a.activeMs=sessionClock(a).ms;a.lastSet=Date.now();}
  var vol=Math.round(sessionVolume(a));
  var allSets=[];a.entries.forEach(function(e){allSets=allSets.concat(e.sets);});
  if(!a.id)a.id="s"+Date.now().toString(36);
  var summary={id:a.id,actKcal:actKcalT,actKm:Math.round(actKm*10)/10,dayName:a.dayName,date:a.date,vol:vol,
    /* Active time, not wall clock: that is what was trained, and it keeps sessions
       comparable. The wall clock is stored too, since it cannot be recovered later. */
    mins:past?null:Math.max(1,Math.round(sessionClock(a).ms/60000)),past:past||undefined,
    /* The complete screen prints mm:ss. Deriving that from the rounded minutes would
       have put :00 after every workout ever logged — the format promising a precision
       the figure did not have. */
    secs:past?null:Math.max(1,Math.round(sessionClock(a).ms/1000)),
    wallMins:past?null:Math.max(1,Math.round(sessionWall(a)/60000)),
    sets:allSets.length,
    /* Lifting was done, so "how was the amount" means something. */
    lift:a.entries.some(function(e){return !isActivity(e.name)&&(e.sets||[]).some(function(x){return !x.wu;});}),
    exs:a.entries.filter(function(e){return e.sets.length;}).length,rpe:avgRPE(allSets),prs:prs,
    notes:a.notes||"",
    /* What the complete screen needs to state an achievement rather than a number:
       the plan it is being measured against, and the session it is being compared to. */
    exsPlanned:exsPlanned,setsPlanned:setsPlanned,
    prevVol:prev?Math.round(sessionVolume(prev)):null,
    delta:prev?vol-Math.round(sessionVolume(prev)):null,
    /* The cool-down for what was actually trained, shown on the complete sheet. */
    cool:coolFor(a.entries,a)};
  noteTicks(a);

  /* The plan's words for the day and each exercise were for doing it, not for the
     record: history keeps what describes the sets, not the cues. */
  delete a.dayNotes;delete a.warm;delete a.wuDone;
  a.entries.forEach(function(e){delete e.alt;delete e.altWhy;delete e.wuq;delete e.wuRamp;if(e.planned){delete e.planned.note;delete e.planned.w0;}});
  delete a.past;
  recordSession(a);setTimeout(function(){autoSave(true);},4000);if(past)S.sessions.sort(function(x,y){return x.date<y.date?1:x.date>y.date?-1:0;});
  /* Next time, per lift that changes: the next session's suggestion, read now from the
     log with this session in it (lifts.js nextTimeIn), so the two cannot differ. It used
     to be the strict every-set rule with its own step, which the suggestion could beat. */
  summary.next=nextTime(a);
  S.active=null;endRest();keepAwake(false);stopHold();V.cdDone={};
  saveDB();
  /* The finish page (js/ui/views/finish.js), at the root of Training: back, a tab tap or
     Done all land on Training. */
  resetNav();V.sheet=null;V.sd=null;V.fin=home?null:summary;V.tab="train";V.train=home?"days":"finish";
  /* The Records row says it now: a record toast from the last set does not sit over the
     page it lands on (WP-4 review). */
  var tq=document.querySelector(".toast");if(tq)tq.remove();
  play(prs.length?"pr":"complete");tap("ok");
  render();window.scrollTo(0,0);}


/* ---- changing the live workout --------------------------------------------------
   On the day, the plan is a starting point: an exercise can be swapped, dropped or
   added. Every one of these changes this session only; the program is untouched. */
/* A session entry for an exercise that was not in the plan. A replacement inherits the
   sets, reps and rest it replaces; anything else starts from 3 × 8–12. */
function liveEntry(name,like){
  var e=ex(name,3,8,12),act=isActivity(name);
  var planned=act?{sets:1,lo:0,hi:0,min:actInfo(name).grp==="Sports"?60:30,rpe:6}
    :(like&&!isActivity(like.name)?{sets:like.planned.sets,lo:like.planned.lo,hi:like.planned.hi}:{sets:3,lo:8,hi:12});
  return {name:name,exId:exIdOf(name),kind:kindOf(name),muscle:muscleOf(name),planned:planned,
    rest:act?0:(like&&!isActivity(like.name)?like.rest:e.rest),grp:null,sets:[]};}
/* The plan's other choice for a slot ("Pull-Ups or Seated Row"), swapped in before a
   set is logged. It keeps the slot's prescription and its grouping, and the first
   choice becomes its alternative, so the swap can be taken back. */
function swapAlt(alt,i,was){
  var a=S.active,cur=a&&a.entries[i];if(!cur||cur.sets.length)return;
  var fresh=liveEntry(alt,cur);
  if(!isActivity(alt))fresh.planned=JSON.parse(JSON.stringify(cur.planned));
  fresh.grp=cur.grp;fresh.alt=was;
  a.entries[i]=fresh;saveDB();syncDraft();render();
  toast(t("Swapped for {ex}.").replace("{ex}",exName(alt)));}
/* keep: the sets logged on the old exercise stay with it, and the replacement comes
   in as the next exercise. Otherwise the replacement takes its place, and anything
   logged on it goes with it. */
function swapLive(name,i,keep){
  var a=S.active,cur=a&&a.entries[i];if(!cur){closeSheet();return;}
  var fresh=liveEntry(name,cur);
  /* What it stands in for, so a swap that repeats is noticed (engine/drift.js). */
  if(!keep){fresh.swapFor=cur.swapFor||cur.name;
    /* A swap with a reason is not a preference (engine/learn.js): it hurt, or it was away from the usual kit. */
    var why=cur.pain||cur.swapWhy==="pain"||V.sd&&V.sd.pain?"pain":S.travel&&S.travel.until>=today()?"away":cur.swapWhy;if(why)fresh.swapWhy=why;}
  if(keep){
    a.entries.splice(i+1,0,fresh);
    V.logIdx=i+1;
    toast(t("Your logged sets were kept. Next up:")+" "+exName(name));
  }else{
    /* The group stays: a replacement in a superset is still in the superset. */
    fresh.grp=cur.grp||null;
    a.entries[i]=fresh;V.logIdx=i;}
  a.idx=V.logIdx;
  endRest();V.fresh=-1;saveDB();closeSheet();syncDraft();render();}
ACT.swapkeep=function(_,d){if(d)swapLive(d.name,d.i,true);};
ACT.swapdrop=function(_,d){if(d)swapLive(d.name,d.i,false);};

/* Adding an exercise mutates the plan or the live session, so it belongs with the
   other state-changing actions rather than in the entry point. */
function addExercise(name){
  /* Picked for a program still being imported (js/ui/views/timport.js): it goes into
     the draft, never into a saved day. */
  if(V.sd&&V.sd.timp&&V.tp){
    var ti=V.sd.timp,td=V.tp.days[ti.d],act=isActivity(name);
    if(!td){closeSheet();return;}
    if(ti.j!=null){
      var ce=ti.e||td.ex[ti.j];if(!ce){closeSheet();return;}
      ce.name=name;ce.conf="exact";if(!ce.raw)ce.raw=name;
      if(act){ce.min=ce.min||30;ce.sets=1;ce.lo=0;ce.hi=0;ce.rest=0;}
      openSheet("tiex",{d:ti.d,j:ti.j,e:ce});return;}
    td.ex.push({id:uid(),raw:name,name:name,conf:"exact",sets:act?1:3,lo:act?0:8,hi:act?0:12,rest:act?0:90,note:"",min:act?30:undefined});
    closeSheet();
    toast(t("{ex} added to {day}.").replace("{ex}",exName(name)).replace("{day}",td.name));
    return;}
  /* The goal's own prescription, as the plan builder gives it (js/engine/plan.js doseFor). */
  var dz=doseFor(name),e=ex(name,dz.sets,dz.lo,dz.hi);
  e.rest=dz.rest;e.rir=dz.rir;
  e.exId=exIdOf(name);
  /* A match or a run is planned as time and effort, not sets and reps. */
  if(isActivity(name)){e.sets=1;e.lo=0;e.hi=0;e.rest=0;
    e.min=actInfo(name).grp==="Sports"?60:30;e.rpe=6;}
  if(V.sd&&V.sd.swaplive&&S.active){
    var cur=S.active.entries[V.logIdx];if(!cur){closeSheet();return;}
    if(cur.sets.length){
      /* Sets already done on it: the lifter says what happens to them, rather than
         the app quietly keeping the old exercise in the workout. */
      var nS=cur.sets.length;
      askConfirm({title:t("Replace {ex}?").replace("{ex}",exName(cur.name)),icon:"swap",
        body:t(nS===1?"You logged 1 set on it. Keep it, with {new} next, or replace the exercise and delete the set."
                     :"You logged {n} sets on it. Keep them, with {new} next, or replace the exercise and delete the sets.")
             .replace("{n}",nS).replace("{new}",exName(name)),
        cta:t(nS===1?"Keep my set":"Keep my sets"),act:"swapkeep",
        alt:t(nS===1?"Replace it and delete the set":"Replace it and delete the sets"),altact:"swapdrop",altbad:true,
        data:{name:name,i:V.logIdx}});
      return;}
    swapLive(name,V.logIdx,false);return;}
  /* Added during a workout: it joins this session only, at the end, and the plan is
     left as it was. */
  if(V.sd&&V.sd.addlive&&S.active){
    addLive([name]);return;}
  var d=dayOf(V.dayId);if(!d){closeSheet();return;}
  if(V.sd&&V.sd.replace){
    var i=d.ex.findIndex(function(x){return x.id===V.sd.replace;});
    if(i>=0){if(!isActivity(name)&&!isActivity(d.ex[i].name)){e.sets=d.ex[i].sets;e.lo=d.ex[i].lo;e.hi=d.ex[i].hi;e.rest=d.ex[i].rest;}d.ex[i]=e;}
  }else{
    d.ex.push(e);
    /* Added from the picker itself: it stays open so the next one can go straight in,
       and remembers what it added so a second tap can take it back out. */
    saveDB();closeSheet();toast(exName(name)+" "+t("added to")+" "+d.name+".");return;
  }
  saveDB();closeSheet();}
export {addLive, againOf, startAgain, startEmpty, liveEntry, startActivity, startGenerated, swapAlt, scaleItem, ACT, addExercise, askConfirm, askText, closeSheet, finishSession, openSheet, runAct, startDay, syncDraft, val};
