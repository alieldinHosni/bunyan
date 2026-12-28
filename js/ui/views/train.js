/* Bunyan — train
   The Training page is for doing: what is on today, start it, change the day, log a
   run or a match, weigh in. Everything that is planning (the program's days, other
   programs, templates, imports, the library) is drawn here too but shown in Coach →
   Training (js/ui/views/coach.js), which calls the pieces exported at the foot. */
import {usesFood} from "../../engine/feat.js";
import {cardioPlanCard} from "../cardioplan.js";
import {figs, sessFacts, sessRow, sessStrip} from "../daylog.js";
import {exBar, kindRail, muscleRail, muscleRoleRail} from "../exfilters.js";
import {covAlert, covCard, dayFig, dayWords} from "../planfig.js";
import {coverOf, dayPicsOf, frontPic} from "../../data/gearart.js";
import {coverPid, getPhoto} from "../../photostore.js";
import {hb} from "../haptic.js";
import {simple} from "../../engine/feat.js";
import {t, tm} from "../../i18n/dict.js";
import {HEART, warmSteps, alsoKnown, empty, EQUIP, LIB, libraryKind, libraryMatchesMuscle, libraryMuscleRole, EXDB, exerciseLibraryReady, muscleOf, muscleOfEntry, MUSCLES, secondaryOf, thumb} from "../../data/exercises.js";
import {bodySvg, bodyView, onMap} from "../../data/bodymap.js";
import {GOALS} from "../../data/goals.js";
import {exName, exSaid, planName} from "../../i18n/exnames.js";
import {groupLabel, vLogger} from "./session.js";
import {vFinish} from "./finish.js";
import {CUR, programSince, allSplits, dayOf, dayRec, editSplit, ownerOf, S, sessionById, split} from "../../state.js";
import {conformProgram, familiar, SPLIT_LEVEL, splitCandidates} from "../../engine/plan.js";
import {rulesFor} from "../../engine/conditions.js";
import {gaps} from "../../engine/coverage.js";
import {canSkipStab} from "../../engine/phase.js";
import {headOn, fuelLine, todayPlan} from "../../engine/head.js";
import {words} from "../coachwords.js";
import {asStarted, blockDay, blockNow, dayMins, offPlanLight, phaseNow, shiftNow} from "../../engine/blocks.js";
import {addDays, isoWeekday, nextPinned, pinnedOn, suggestWd, wdName, weekDates, weekOrder, weekStartOf} from "../../engine/schedule.js";
import {dfmt, esc, fmtN, pretty, shortd, today} from "../../util.js";
import {found, nameFit} from "../../engine/exmatch.js";
import {actIcon, actInfo, intensityOf, isActivity, outdoorOf} from "../../data/activities.js";
import {head, reorderBtn, seg, V} from "../view.js";
import {backArrow, backBar} from "../nav.js";
import {art, markArt} from "../art.js";
import {glyph} from "../glyphs.js";
import {shown} from "../more.js";
import {vTImport} from "./timport.js";
import {condCard, doseText, heldFor, weeksText} from "../dose.js";
import {goBtn} from "../plate.js";
import {addDaysISO, planOn} from "../../engine/dayplan.js";
import {tooSoon} from "../../engine/recovery.js";
import {owed, addsOn} from "../../engine/missed.js";
import {monthGrid} from "../datebar.js";
import {paceOf, routePath, speedOf} from "../../engine/run.js";
import {bodyTiles, houseCard, setupCard, topAvatar, topSky, trainTop} from "./home.js";

/* ============================================================ TRAIN */

/* The picture a program wears (js/data/gearart.js coverOf says which): one of the thirteen,
   each made for all six looks (img/covers, ChatGPT's artwork for the owner, 25 Dec), or the
   person's own photo, read from the phone once and kept while the app is open. Nothing here
   is lazy (owner, 4 Nov: pictures that "flash" as a page opens). */
var OWN={};
/* The photo is read once; what is already drawn waiting for it takes it in place, or the
   picture Automatic gives when the photo is not on this phone. */
function ownCover(id){
  var k=CUR+"|"+id;
  if(!(k in OWN)){OWN[k]="";
    getPhoto(coverPid(CUR),id,function(rec){var u=null;
      if(rec&&rec.b)try{u=URL.createObjectURL(rec.b);}catch(e){}
      OWN[k]=u;
      [].forEach.call(document.querySelectorAll('.pcv[data-own="'+id+'"]'),function(e){
        var s=u||e.getAttribute("data-alt");if(s&&!e.firstChild)e.innerHTML=coverImg(s);});});}
  return OWN[k];}
/* Known at once when it was just chosen. */
function setOwnCover(id,blob){try{OWN[CUR+"|"+id]=URL.createObjectURL(blob);}catch(e){}}
function libCover(id){var pal=(S.prefs&&S.prefs.palette)||"blue";
  return "img/covers/"+id+"-"+(pal==="red"||pal==="mono"?pal:"blue")+"-"+(S.theme==="light"?"light":"dark")+".webp";}
/* A workout day's photo (img/days, 3:2): one for every look, toned to it in index.html. */
function dayPicSrc(id){return "img/days/"+id+".webp";}
function picSrc(c){return c.kind==="day"?dayPicSrc(c.id):libCover(c.id);}
function coverImg(c){
  return /^img\/days\//.test(c)?'<img class="ph" src="'+esc(c)+'" alt="" width="720" height="480" decoding="async">'
    :'<img src="'+esc(c)+'" alt="" width="360" height="184" decoding="async">';}
/* cls: where it is. A program with nothing in it yet is a calendar to fill. */
function programCover(sp,cls,first){return picSpan(coverOf(sp),function(){return coverOf(sp,true);},cls,first);}
/* A day's own photo, or its program's picture while there is none for it. pics: dayPicsOf(sp)
   when it is already worked out for the page. */
function dayCover(sp,d,cls,first,pics){
  var c=(pics||dayPicsOf(sp))[d.id];
  return c?picSpan(c,function(){return dayPicsOf(sp,true)[d.id]||coverOf(sp,true);},cls,first):programCover(sp,cls,first);}
function picSpan(c,auto,cls,first){
  var src="",own="",alt;
  if(c&&c.kind==="own"){src=ownCover(c.id);
    if(!src){alt=auto();if(src===null)c=alt;else own=' data-own="'+esc(c.id)+'" data-alt="'+(alt?picSrc(alt):"")+'"';}}
  if(c&&c.kind!=="own")src=picSrc(c);
  var im=c?(src?coverImg(src):""):'<img class="pcv-0" src="'+visualSrc("calendar")+'" alt="" width="780" height="520">';
  if(first)im=im.replace("<img ",'<img fetchpriority="high" ');
  return '<span class="pcv'+(cls?" "+cls:"")+'"'+own+'>'+im+'</span>';}

var ACTIVITY='<svg viewBox="0 0 24 24"><path d="M3 12h4l2-6 4 12 2-6h6"/></svg>';
var DUMBBELL='<svg viewBox="0 0 24 24"><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/></svg>';
var MOON='<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
/* Another session today, for this day only (owner, 28 Oct: "from the training home
   page, as a one-time added session"): offered on today's card whatever today holds. */
function ANOTHER(){return '<button class="thero2-add" data-another="1"><span aria-hidden="true">+</span> '+t("Add another session today")+'</button>';}
/* The selected day's card. What it offers depends on when the day is: today can be
   started, a future day previewed, a finished one opened. */
/* The coach, on the day due (owner, 2 Nov): when most of it lands on muscles trained
   the day before, and another day of the program is fresh, it says so and offers that
   day instead; keeping the plan is one tap too (js/engine/recovery.js). */
/* ahead: the card for tomorrow, shown on today: its muscles are today's, trained or
   planned (js/engine/recovery.js readyOn counts today's plan for a day ahead). */
function recoCard(s,iso,ahead){
  if(!s)return "";
  var names=s.tired.slice(0,3).map(function(m){return tm(m).trim().toLowerCase();}),ar=S.prefs&&S.prefs.lang==="ar";
  var list=names.length>1?names.slice(0,-1).join(ar?"، ":", ")+(ar?" و":" and ")+names[names.length-1]:names[0]||"";
  var when=ahead?t("today"):iso===today()?t("yesterday"):t("the day before");
  return '<div class="reco" data-k="reco'+iso+'"><div class="reco-h">'+glyph("whistle")+'<b>'+esc(t(ahead?"Coach · tomorrow":"Coach"))+'</b></div>'
   +'<p>'+esc(t(ahead?"Tomorrow's {a} lands mostly on {m}, trained {w}. They need a rest day between hard sessions; {b} is fresh.":"Most of {a} lands on {m}, trained {w}. They need a rest day between hard sessions; {b} is fresh.")
       .replace("{a}",planName(s.fromDay.name)).replace("{m}",list).replace("{w}",when).replace("{b}",planName(s.toDay.name)))+'</p>'
   +'<div class="reco-a"><button class="btn" data-recoswap="'+esc(s.to)+'" data-recodate="'+iso+'">'
   +esc(t(ahead?"Train {b} tomorrow instead":"Train {b} instead").replace("{b}",planName(s.toDay.name)))+'</button>'
   +'<button class="btn g" data-recoswap="'+esc(s.from)+'" data-recodate="'+iso+'">'+esc(t("Keep {a}").replace("{a}",planName(s.fromDay.name)))+'</button></div></div>';}
/* Today, what today's workout means for tomorrow, live: on weekdays, tomorrow's day
   checked against today's muscles (a fresher one offered); in a rotation, tomorrow follows
   on from today's day, so a day changed by hand is said with what comes after it. */
function aheadNote(a,iso){
  return '<div class="reco" data-k="ahead'+iso+'"><div class="reco-h">'+glyph("whistle")+'<b>'+esc(t("Coach · tomorrow"))+'</b></div>'
   +'<p>'+esc(t("Your rotation follows on from {a}: tomorrow is {b}.").replace("{a}",planName(a.from)).replace("{b}",planName(a.to)))+'</p></div>';}
/* A day missed this week (js/engine/missed.js): moved to a free day, its key lifts carried
   into the days left, or let go, said plainly. Shown on today only, once, until dealt with,
   and while the head (js/engine/head.js) keeps it. */
function missedCard(iso,m){
  var r=m&&m.src;if(!r)return "";
  var ar=S.prefs&&S.prefs.lang==="ar",tm1=addDaysISO(iso,1),name=function(d){return dfmt(new Date(d+"T00:00:00"),{weekday:"long"});};
  /* Today and tomorrow by those words; another day by its name. */
  var wd=function(d){return d===iso?t("today"):d===tm1?t("tomorrow"):name(d);};
  var when=function(d){return d===iso?t("today"):d===tm1?t("tomorrow"):t("on {d}").replace("{d}",name(d));};
  var head=t("You missed {a} on {d}.").replace("{a}",planName(r.missed.name)).replace("{d}",name(r.missed.date)),body="",acts="";
  if(r.kind==="move"){
    body=t(r.to===iso?"Today is free, with a rest day either side for those muscles: train it today.":"{d} is free, with a rest day either side for those muscles: train it then.").replace("{d}",wd(r.to));
    acts='<button class="btn" data-missdo="move">'+esc(t("Move it to {d}").replace("{d}",wd(r.to)))+'</button>';}
  else if(r.kind==="fold"){
    var L=r.adds.map(function(a){return t("{x}, {n} sets, {w}").replace("{x}",exName(a.name)).replace("{n}",a.sets).replace("{w}",when(a.date));});
    body=t("No free day keeps a rest day either side, so its key lifts go into the days left:")+" "+L.join(ar?"؛ ":"; ")+".";
    if(r.left.length)body+=" "+t("{m} can't fit without breaking a rest day.").replace("{m}",r.left.map(function(m){return tm(m).trim();}).join(ar?"، ":", "));
    acts='<button class="btn" data-missdo="fold">'+esc(t(r.adds.length===1?"Add it":"Add them"))+'</button>';}
  else if(r.kind==="covered")body=t("The days left train the same muscles, so nothing needs carrying.");
  else body=r.adjust?t("Nothing fits this week without breaking a rest day or making a session too long. You can still make it up, or skip it.")
    :t("Nothing fits this week without breaking a rest day or making a session too long. Let it go: the plan carries on.");
  /* Make it up anyway, the cost said (owner, 9 Nov): the main choice when nothing fits. */
  if(r.adjust)acts+='<button class="btn'+(acts?' g':'')+'" data-missadj="open">'+esc(t("Adjust the week"))+'</button>';
  /* Trained, just not logged (owner, 5 Nov: "I trained it but forgot to log it"): the
     workout screen for that day, saved under its date. */
  acts+='<button class="btn g" data-pastday="'+esc(r.missed.date)+'|'+esc(r.missed.dayId)+'">'+esc(t("I trained it: log it"))+'</button>';
  acts+='<button class="btn g" data-missok="1">'+esc(t("Skip"))+'</button>';
  return '<div class="reco" data-k="miss'+r.missed.date+'"><div class="reco-h">'+glyph("whistle")+'<b>'+esc(t("Coach"))+'</b></div>'
   +'<p>'+esc(head+" "+body).replace(/&#?\w+;|\d+/g,function(m){return m.charAt(0)==="&"?m:'<span class="num">'+m+'</span>';})+'</p><div class="reco-a">'+acts+'</div></div>';}
/* ---- the Today card (docs/NEXT-PHASE.md WP-2) ------------------------------------
   The top of Training answers "what do I do now?" in one card, from the head and the
   day's plan (js/engine/head.js todayPlan): the session, its exercises and minutes and
   Start workout; or Resume, Done with the next session, a rest day with what recovery
   wants (rest, and when the plan picks up). The one thing worth leading the day with is one line inside it, with its one
   button, not a card of its own. Another day picked on the week below is drawn in the
   same card, without the line. */
var CROSS='<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>';
var CHECK='<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
/* Figures in a line of text, each in .num, so bidi leaves them where they are. */
function nums(x){return esc(x).replace(/&#?\w+;|[0-9٠-٩][0-9٠-٩.,:]*/g,function(m){return m.charAt(0)==="&"?m:'<span class="num">'+m+'</span>';});}
/* When the next session is: tomorrow by that word, another day by its name. */
function whenNext(d,iso){return d===addDaysISO(iso,1)?t("tomorrow"):dfmt(new Date(d+"T00:00:00"),{weekday:"long"});}
/* How many exercises, as the headline says it. Arabic counts: one and two have their own
   words, three to ten take the plural, eleven and up the singular. */
function exCount(n){
  var ar=S.prefs&&S.prefs.lang==="ar";
  if(n===1)return nums(t("1 exercise"));
  if(n===2)return nums(t("2 exercises"));
  return nums(t(ar&&n>10?"{n} exercises, eleven and up":"{n} exercises").replace("{n}",n));}
function nextLine(n,iso){
  if(!n)return "";
  return '<p class="tdc-next" data-k="next">'+esc(t("Next up"))+' · <b>'+esc(planName(n.name))+'</b> · '+esc(whenNext(n.date,iso))+'</p>';}
/* What the day holds, by name: the first three, and how many more. */
function exLine(ex){
  var names=ex.map(function(e){return exName(e.name);}).filter(Boolean);if(!names.length)return "";
  return '<p class="tdc-ex"><span class="tdc-exn">'+esc(names.slice(0,3).join(" · "))+'</span>'+(names.length>3?'<span class="num">+'+(names.length-3)+'</span>':'')+'</p>';}
/* A lighter week or travel mode running: what the day is, said in the card, with the way
   to end it. A block's planned lighter week is ended from the block's own card. */
function statusLines(tp){
  var h="";
  if(tp.light)h+='<div class="tdc-st" data-k="st:light"><span class="dlcard-i" aria-hidden="true">'+FEATHER+'</span>'
    +'<span class="dlcard-t"><b>'+esc(t("Lighter week"))+'</b><span>'+(tp.light.until?esc(t("Until"))+' '+nums(shortd(tp.light.until))+' · ':'')+nums(t("fewer sets, about 10% lighter"))+'</span></span>'
    +(tp.light.planned?'':'<button class="dlcard-x" data-deload="endask">'+esc(t("End it"))+'</button>')+'</div>';
  if(tp.travel)h+='<div class="tdc-st" data-k="st:travel"><span class="dlcard-t"><b>'+esc(t("Travel mode"))+'</b><span>'+esc(t("Until"))+' '+nums(shortd(tp.travel.until))
    +' · '+esc(t("exercises swapped for your kit at hand"))+'</span></span><button class="dlcard-x" data-travel="end">'+esc(t("End it"))+'</button></div>';
  return h;}
/* The line in the card: what leads the day, with its one button and, where the source has
   one, its quiet "not now". A missed day or the coach's word on today's session keeps its
   own wording and choices, drawn flat inside the card. */
function compact(id,text,btn,later){
  return '<div class="tdc-lead" data-k="lead:'+esc(id)+'"><p class="tdc-lt">'+text+'</p><div class="tdc-la">'+btn
   +(later||'')+'</div></div>';}
function leadLine(c,iso){
  if(!c)return "";
  var flat=function(h){return h?'<div class="tdc-lead in" data-k="lead:'+esc(c.id)+'">'+h+'</div>':"";};
  if(c.kind==="swap")return flat(recoCard(c.swap,c.date,c.ahead));
  if(c.kind==="note")return flat(aheadNote(c,iso));
  if(c.kind==="setup")return compact("setup",'<b>'+esc(t("Build my plan"))+'</b> '+esc(t(usesFood()?"A short assessment, and the coach builds your daily targets, your training and a meal plan, and puts them here and on Food.":"A short assessment, and the coach builds your training week.")),
    '<button class="btn sm" data-setup="1">'+esc(t("Start the assessment"))+'</button>',
    '<button class="tdc-later" data-setuplater="1">'+esc(t("Not now"))+'</button>');
  var s=c.sig;
  if(s.id==="deload-due"){var due=s.src||{};
    return compact(s.id,'<b>'+esc(t("Time for a lighter week"))+'</b> '+esc(t(due.why==="plateau"?"Several of your lifts have stalled for three sessions in a row."
      :"Your sets have been close to failure for two weeks running.")),
      '<button class="btn sm" data-deload="start">'+esc(t("Start a lighter week"))+'</button>',
      '<button class="tdc-later" data-deload="later">'+esc(t("Not now"))+'</button>');}
  if(s.source==="missed")return flat(missedCard(iso,s));
  if(s.source==="plancheck"){var f=s.src;
    return compact(s.id,'<b>'+nums(f.title)+'</b>','<button class="btn sm" data-pcfix="'+esc(f.id)+'">'+nums(f.fix.label)+'</button>',
      '<button class="tdc-later" data-pckeep="'+esc(f.id)+'">'+esc(t(f.later?"Not now":"Keep it as it is"))+'</button>');}
  if(s.source==="coach"){var w=words(s.src);if(!w)return "";
    return compact(s.id,'<b>'+nums(w[0])+'</b>','<button class="btn sm" data-cofix="'+esc(s.src.id)+'">'+nums(w[2])+'</button>',
      w[3]!=="ok"?'<button class="tdc-later" data-cokeep="'+esc(s.src.id)+'">'+esc(t("Not now"))+'</button>':'');}
  /* The rest are drawn on Coach in full (the stress card): the line names it and goes there. */
  var title=s.source==="stress"?t(s.id==="stress-follow"?"How are you now?":"Kept light on purpose"):s.title;
  if(!title)return "";
  return compact(s.id,'<b>'+nums(title)+'</b>','<button class="btn sm" data-tab="coach">'+esc(t("Open in Coach"))+'</button>');}
/* The one other prompt the page may draw, below the day: the next thing the head or the
   day's plan has, in its own card. */
function prompt(h){return h?h.replace(/^<(\w+)/,'<$1 data-prompt="1"'):"";}
function otherCard(c,iso){
  if(!c)return "";
  if(c.kind==="swap")return prompt(recoCard(c.swap,c.date,c.ahead));
  if(c.kind==="note")return prompt(aheadNote(c,iso));
  if(c.sig.id==="deload-due")return prompt(deloadCard(c.sig.src));
  if(c.sig.source==="missed")return prompt(missedCard(iso,c.sig));
  return "";}
/* The workout the plan had on a day only a sport was logged for (engine/missed.js owed):
   said, with the way to log it, or the sport would hide that it was missed (3.78). */
function unlogged(sp,iso){
  var d=owed(sp,iso);if(!d)return "";
  return '<div class="dl-left"><span>'+esc(t("Planned too, not logged: {d}").replace("{d}",planName(d.name)))+'</span><button class="btn g sm" data-pastday="'+iso+'|'+esc(d.id)+'">'+esc(t("I trained it: log it"))+'</button></div>';}
/* Dark gym and daylight studio are different exposures. Keep the day choice
   independent of appearance, including when switching profiles offline. */
function visualSrc(key){return "img/visuals/"+key+(S.theme==="light"?"-light":"")+".webp";}
/* Six quiet photos, one a day in turn, so two rest days in a row never look the same. */
function restPic(iso){return "rest-"+(Math.floor(Date.parse(iso+"T12:00:00Z")/864e5)%6+1);}
function todayCard(sp,tp){
  if(tp.state==="setup")return setupCard();
  var p=tp.plan,iso=tp.date,now=iso===today(),label,cta="",more="",meta="",ex="",fig="",name,badge=DUMBBELL,rest=false,live=false,body="",menu="";
  if(tp.state==="resume"){
    var a=S.active,pos=Math.min(+a.idx||0,a.entries.length-1)+1;
    label=t("Workout in progress");name=planName(a.dayName);live=true;
    meta=a.entries.length?nums(t("Exercise")+" "+pos+" "+t("of")+" "+a.entries.length):t("No exercises yet");
    cta=hb('<button class="btn" data-continue="1"><span class="ico ico-play" aria-hidden="true"></span>'+esc(t("Resume workout"))+'</button>');}
  else if(tp.state==="done"){
    var sv=p.session;badge=CHECK;
    label=now?t("Done today"):t("Completed");name=planName(p.name);
    var sf=sessFacts(sv),also=S.sessions.filter(function(x){return x.date===iso&&x!==sv;});
    meta=exCount(sf.ex)+(sv.past?' · '+esc(t("logged afterwards")):'');
    /* The workout itself, as it was (3.73, js/ui/daylog.js): its figures, its exercises in
       pictures, and ⋯ for what can be done with it. */
    body=figs(sv,sf)+sessStrip(sv);
    menu='<button class="dl-more" data-sessmenu="'+esc(sv.id)+'" aria-label="'+esc(t("Workout options"))+'">'+glyph("more")+'</button>';
    /* Quiet: the next session is the message (WP-2 review). */
    cta='<button class="btn g" data-sessview="'+esc(sv.id)+'">'+esc(t("View workout"))+'</button>'+(also.length?'<div class="dl-also">'+also.map(sessRow).join("")+'</div>':'')+unlogged(sp,iso);
    /* Another session the same day, on the go (owner, 27 Oct): any day of the program,
       or a run, a class, a sport. */
    if(now)more='<button class="thero2-add" data-another="1"><span aria-hidden="true">+</span> '+esc(t("Start another session"))+'</button>';
    /* A day gone by can hold more too: the run that was forgotten (3.78). */
    else more='<button class="thero2-add" data-logpast="'+iso+'"><span aria-hidden="true">+</span> '+esc(t("Add another to this day"))+'</button>';}
  /* A workout the plan had there and nothing was logged for: said as the ✕ above it says. */
  else if(tp.state==="past"&&missedOn(sp,iso)){
    var md=missedOn(sp,iso);badge=CROSS;label=t("Missed");name=planName(md.name);
    meta=esc(t("Planned, and nothing was logged."));ex=exLine(md.ex);
    cta='<button class="btn g" data-pastday="'+iso+'|'+esc(md.id)+'">'+esc(t("I trained it: log it"))+'</button>';
    more='<button class="thero2-add" data-logpast="'+iso+'"><span aria-hidden="true">+</span> '+esc(t("Log a different workout"))+'</button>';}
  else if(tp.state==="past"||tp.state==="none"){
    rest=tp.state==="past";badge=rest?MOON:DUMBBELL;
    label=rest?t("No session"):t("Nothing planned");
    name=rest?t("Rest or unlogged"):t(planName(sp?sp.name:""));
    meta=esc(rest?t("Nothing was logged on this day."):t("Your program has no training days yet. Plan them in Coach."));
    if(!rest)cta='<button class="btn" data-csec="train">'+esc(t("Plan your training"))+'</button>';
    /* Trained without the app: log it now, under this day (owner, 4 Nov). */
    else cta='<button class="btn g" data-logpast="'+iso+'"><span aria-hidden="true">+</span> '+esc(t("Log what you did"))+'</button>';}
  else if(tp.state==="rest"){
    rest=true;badge=MOON;
    /* One line under the name, what is next, and no sentence (owner, 21 Dec: the card was
       "scattered … AI text"): "Next Full Body A · tomorrow". No label over a rest day. */
    label=now?"":t("Planned");name=t("Rest day");
    meta=tp.next?esc(t("Next"))+' <b>'+esc(planName(tp.next.name))+'</b> · '+esc(whenNext(tp.next.date,iso)):"";
    /* The cardio planned here was already given by something else (engine/cardio.js coveredOn). */
    if(p&&p.covered)meta=esc(t("Cardio covered: {x}, {n} min this week").replace("{x}",p.covered.by.map(function(x){return exName(x);}).join(S.prefs.lang==="ar"?"، ":", ")).replace("{n}",p.covered.done))+(meta?'<br>'+meta:'');
    /* A rest day is advice, not a lock: someone who feels good can train anyway. Not while
       the line offers a missed day for today: two different workouts offered at once. */
    var missing=now&&tp.line&&tp.line.kind==="sig"&&tp.line.sig.source==="missed";
    if(now&&p.next&&!missing)cta=hb('<button class="btn g" data-startday="'+p.next.id+'" aria-label="'+esc(t("Train anyway")+" · "+planName(p.next.name))+'">'+esc(t("Train today"))+'</button>');
    /* Another session is offered only where Train anyway is not (it would be the same thing). */
    else if(now&&!missing)more=ANOTHER();}
  else{
    live=now;name=planName(p.name);
    label=now?(p.again?t("Session {n} today").replace("{n}",p.again):t("Today")):t("Planned");
    /* Lifts carried here from a missed day count in, and are named. */
    var add=addsOn(iso,p.day.id),all={ex:p.day.ex.concat(add)};
    meta=exCount(all.ex.length)+' · '+nums('~'+dayMins(all)+' '+t("min"))
      +(add.length?' · '+esc(t("plus {x} from a missed day").replace("{x}",add.map(function(x){return exName(x.name);}).join(", "))):'');
    var cover=true;
    if(now){cta=hb('<button class="btn" data-startday="'+p.day.id+'"><span class="ico ico-play" aria-hidden="true"></span>'+esc(t("Start workout"))+'</button>');}
    else cta='<button class="btn g" data-day="'+p.day.id+'">'+esc(t("Preview the day"))+'</button>';}
  /* Any day still ahead can be switched to another day of the plan. */
  var swap=(p&&(p.kind==="today"||p.kind==="plan"))&&tp.state!=="resume"&&sp&&sp.days.length>1
    ?'<button class="thero2-swap" data-swapday="'+iso+'" aria-label="'+esc(t("Change this day's workout"))+'">'
      +'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg><span>'+esc(t(cover?"Change workout":"Change"))+'</span></button>':'';
  if(cover){
    /* The day under its own photo (owner, 25 Dec: "different pictures for the different
       workout days"), or the picture the person chose for the program or for this day. The program's name leads; "Today" is said only when it says
       something: a second session, a day still ahead. */
    var own=ownerOf(p.day.id)||sp,k=[esc(planName(own.name))];
    if(!now||p.again)k.push(esc(label));
    var preview=now?'<button data-day="'+esc(p.day.id)+'">'+esc(t("Preview workout"))+'</button>':'';
    return '<div class="tdc pday'+(live?' live':'')+'" data-k="today" data-state="'+tp.state+'">'
      +'<button class="pday-c" data-day="'+esc(p.day.id)+'" aria-label="'+esc(t(now?"Preview workout":"Preview the day")+": "+name)+'">'+picSpan(frontPic(own,p.day),function(){return frontPic(own,p.day,true);},"",true)+'</button>'
      +'<div class="pday-b"><span class="pday-k">'+k.join(" · ")+'</span><h2 class="pday-n thero2-n">'+esc(name)+'</h2><p class="thero2-m">'+meta+'</p>'
      +cta+((preview||swap)?'<div class="training-tools">'+preview+swap+'</div>':'')
      +(now&&!simple()?statusLines(tp)+(foodSig(tp.line)?'':leadLine(tp.line,iso)):'')+'</div></div>';
  }
  /* A rest day wears the same card as a day to train (owner, 26 Dec): its photo, its name, what is next. */
  if(rest)return '<div class="tdc pday prest" data-k="today" data-state="'+tp.state+'"><span class="pcv"><img class="ph" src="'+dayPicSrc(restPic(iso))+'" alt="" width="720" height="480" fetchpriority="high" decoding="async"></span>'
    +'<div class="pday-b">'+(label?'<span class="pday-k">'+esc(label)+'</span>':'')+'<h2 class="pday-n thero2-n">'+esc(name)+'</h2><p class="thero2-m">'+meta+'</p>'
    +cta+((swap||more)?'<div class="training-tools">'+swap+more+'</div>':'')
    +(now&&!simple()?statusLines(tp)+(foodSig(tp.line)?'':leadLine(tp.line,iso))+foodNote(tp):'')+'</div></div>';
  return '<div class="thero2 tdc'+(live?' live':'')+(tp.state==="done"?' done':'')+'" data-k="today" data-state="'+tp.state+'">'
   +'<img class="thero2-art" src="intro.jpg" alt="" aria-hidden="true" width="902" height="897" decoding="async">'
   /* On a day to train, the body it trains stands where the dumbbell was. */
   +'<div class="thero2-top">'+(fig||'<span class="tbadge'+(rest?' rest':'')+(tp.state==="done"?' done':'')+'" aria-hidden="true">'+badge+'</span>')
   /* Change sits beside the day's label, in the text, not over the rider (owner, 3 Nov:
      "the change button is hiding the cool figure"). */
   +'<div class="thero2-t"><div class="thero2-k">'+(label?'<span class="klabel">'+esc(label)+'</span>':'')+swap+menu+'</div>'
   +'<div class="thero2-n">'+esc(name)+'</div>'
   +'<div class="thero2-m">'+meta+'</div>'+ex+'</div></div>'+body
   +(now&&!simple()?statusLines(tp):'')
   +(tp.state==="done"?nextLine(tp.next,iso):'')
   +cta+more+(now&&!simple()?(foodSig(tp.line)?'':leadLine(tp.line,iso))+foodNote(tp):'')+'</div>';}
/* Food on Training is one line that opens Food (owner, 21 Dec: "a simple notification that
   directs me to food, then disappears from the training page"): the head's food finding
   (the calories, with its fix, are on Food's ring), else what is behind or a timed note.
   Opened once, it is not shown again that day (S.prefs.foodSeen, handlers/train.js). */
function foodSig(c){return c&&c.kind!=="setup"&&c.sig&&c.sig.source==="plancheck"&&c.sig.src&&c.sig.src.area==="food"?c.sig:null;}
function foodNote(tp){
  var seen=S.prefs.foodSeen&&S.prefs.foodSeen.d===today()?S.prefs.foodSeen.k||[]:[];
  /* What is for now (a timed note, what is behind) first; the calorie finding, which Food's
     ring says too, when there is nothing for now. */
  var fr=fuelRow(tp,seen);if(fr)return fr;
  var sig=foodSig(tp.line);
  if(sig&&seen.indexOf("pc:"+sig.id)<0)
    return '<div class="tdc-fuelw" data-k="fuel:pc"><button class="tdc-fuel" data-foodnote="pc:'+esc(sig.id)+'"><span class="tdc-fuel-i" aria-hidden="true">'+glyph("bowl")+'</span>'
     +'<span class="tdc-fuel-t">'+nums(sig.title||sig.src.title)+'</span><span class="ico ico-chev" aria-hidden="true"></span></button></div>';
  return "";}
/* The day's food, in one line at the foot of the card (WP-5): the head's sentence for it
   (todayPlan().food.line), the one Food leads with; a tap opens Food. Not while a workout
   is open, nor on a day with nothing planned. */
var FUELGL={before:"clock",after:"clock",rest:"moon",behind:"bowl"};
function fuelRow(tp,seen){
  /* The rest note stays on Food: the card already says "Rest day" (review of #158). */
  var f=tp.food,n=f&&(f.notes||[]).filter(function(x){return x.kind!=="rest";})[0];
  if(!n||!/^(train|light|done|rest)$/.test(tp.state))return "";
  if((seen||[]).indexOf("fuel:"+n.kind)>=0)return "";
  var pill=n.kind==="behind"?'<span class="tdc-fuel-p">'+nums(t("+{n} "+n.unit+" to go").replace("{n}",fmtN(n.left)).replace(/^\+/,""))+'</span>':'';
  /* What is behind is named in a word, the figure beside it (owner, 21 Dec: no sentence). */
  var FUELW={p:"Protein",c:"Carbs",f:"Fat",w:"Water"};
  /* The line opens Food; its × (a button of its own, beside it) hides the timed note for
     today (owner, 24 Nov). Not for what is behind: that is today's food, not a note. */
  var x=n.kind==="behind"?'':'<button class="tdc-fuel-x" data-fuelhide="1" aria-label="'+esc(t("Hide for today"))+'"><span aria-hidden="true">\u00d7</span></button>';
  return '<div class="tdc-fuelw" data-k="fuel:'+n.kind+'"><button class="tdc-fuel" data-foodnote="fuel:'+n.kind+'"><span class="tdc-fuel-i" aria-hidden="true">'+glyph(FUELGL[n.kind]||"bowl")+'</span>'
   +'<span class="tdc-fuel-t">'+(n.kind==="behind"&&FUELW[n.focus]?esc(t(FUELW[n.focus])):nums(fuelLine(n)))+'</span>'+pill+'<span class="ico ico-chev" aria-hidden="true"></span></button>'+x+'</div>';}
function vTrain(){
  /* "hub": a workout left for later, seen from its Resume card. */
  if(S.active&&V.train!=="hub")return vLogger();
  /* The page a workout ends on (WP-4). Its summary lives in memory: after a reload there is
     none, and Training is drawn (the session was saved before the page opened). */
  if(V.train==="finish"){if(V.fin&&!S.active&&sessionById(V.fin.id))return vFinish();V.train="days";V.fin=null;}
  /* A day of the plan, opened from the week: what it holds, before you start it. */
  if(V.train==="day")return vDay();
  /* Planning, one step in from here (owner, 3 Nov): the plan page, and the builders,
     library and import it opens. */
  if(V.train==="plan")return vTrainPlan();
  var sub=trainSub();if(sub!=null)return sub;
  return vTrainHome();}

/* ---- Training's plan page -------------------------------------------------------------
   Where the training is planned: your program (its block and days, inline), and the other
   programs, templates and the exercise library on one page (owner, 3 Nov: "the exercise
   page could be inside Programs"). Two tabs, swiped between (js/ui/exswipe.js); back
   returns to Training. An old route to "exercises" lands on Programs at the library. */
/* Three tabs (owner, 19 Dec, the other app's Library): your program, the programs to pick
   from, and every exercise, swiped between. */
var TPLAN=[["program","My program"],["programs","Programs"],["exercises","Exercises"]];
function vTrainPlan(){
  warmSteps();
  var ts=TPLAN.some(function(x){return x[0]===V.tplan;})?V.tplan:"program",sp=split();
  var mine=ts==="program";
  var h='<div class="dhead mid">'+backArrow()+'<h1 class="dhead-t">'+esc(t("Training plan"))+'</h1>'
   /* The same button on all three: it changed under a swipe as the tab landed (owner, 26 Dec). */
   +'<button class="icobtn dhead-a" data-sheet="planmore" aria-label="'+esc(t("Program options"))+'">•••</button></div>';
  if(ts!=="exercises")V.libFav=null;
  h+=seg({items:TPLAN.map(function(x){return [x[0],t(x[1])];}),value:ts,attr:"tplan",tabs:true,cls:"psecs tplanseg",label:t("Training plan"),key:"tplan"});
  h+='<div class="psec'+(mine?' calm':' pnls')+'" data-pswipe="tplan" data-k="psec-'+ts+'">'
   +(ts==="programs"?programsPage():ts==="exercises"?'<div class="libtab">'+libSearch()+'</div>'+libBody():builderBody(sp,S.activeProgram,true))+'</div>';
  return h;}
/* The week as seven circles, the days trained filled: what the schedule is at a glance. */
function wdNames(d){return (d.wd||[]).map(function(n){return wdName(n);}).join(", ");}
function weekDots(sp){
  var on={};sp.days.forEach(function(d){if(d.ex.length)(d.wd||[]).forEach(function(w){on[w]=1;});});
  return '<span class="wkdots" aria-hidden="true">'+weekOrder().map(function(n){
    return '<i class="'+(on[n]?'on':'')+'">'+esc(dfmt(new Date(2024,0,n),{weekday:"narrow"}))+'</i>';}).join("")+'</span>';}
/* How the program falls in a week, in words: its weekdays, or "in rotation". */
function schedLine(sp){
  var n=sp.days.filter(function(d){return d.ex.length;}).length;
  var days=t(n===1?"{n} training day":"{n} training days").replace("{n}",n);
  if(sp.schedule!=="week")return days+" · "+t("in rotation");
  var wd={};sp.days.forEach(function(d){if(d.ex.length&&!d.cardio)(d.wd||[]).forEach(function(w){wd[w]=1;});});
  var ws=Object.keys(wd).map(Number).sort();
  return ws.length?ws.map(function(n){return wdName(n,true);}).join(", "):days;}

/* ---- the Training page ------------------------------------------------------------
   One question: what do I do now? In this order, with nothing above it: the greeting and
   the date; the week with today ringed (owner, 16 Nov: above the card, where it was); the
   Today card (js/engine/head.js todayPlan: the day, and the one line that leads it); weigh-in and steps; at most one other prompt;
   cardio and your program; and at the foot the one housekeeping card of the day (a backup,
   a weigh-in). Never more than two prompt cards. */
function vTrainHome(){
  var sp=split(),sel=S.active?today():V.tdate||today(),tp=todayPlan(sel),h="";
  if(V.train!=="days"&&V.train!=="hub")V.train="days";
  /* Owner, 16 Nov: the week back in its place, above the Today card. 3.63: the week is the
     top of the page, one row with the person and the date, no greeting (owner, 22 Dec). */
  if(!S.active)h+=weekRail(sp,sel);else h+=trainTop();
  h+=todayCard(sp,tp);
  if(!S.active)h+=programCard();
  var extra=!S.active&&tp.state!=="done"&&tp.state!=="rest";
  h+='<div data-k="training-actions" class="training-actions'+(extra?'':' three')+'">'+bodyTiles()
    +shortcut('data-actsheet="1"',ACTIVITY,t("Cardio"),t("Log cardio or a sport"))
    +(extra?shortcut('data-another="1"','<svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg>',t("Add session"),t("Add another session today")):'')+'</div>';
  if((tp.state==="train"||tp.state==="light")&&sel===today()&&!simple()&&usesFood())h+=foodNote(tp);
  /* Simple mode: no prompts, no reminders, nothing the app brings up on its own. */
  var plain=simple();
  if(!plain)h+=otherCard(tp.other,sel);
  /* The last outdoor session of the fortnight (a run, a walk, a ride, a hike), as the
     reference's run card: its route, how far, how fast. Opens that day. */
  if(!plain)h+=lastRunCard();
  /* Housekeeping never leads (WP-1 rule 5): the one reminder of the day, at the foot. */
  if(!plain)h+=houseCard(tp.house);
  return h;}

/* The most recent outdoor session of the last 14 days with a distance (Running,
   Walking, Cycling, Hiking, a trail run), as a card: the route drawn from its saved
   points on its real streets (js/ui/run.js paintCardMap; none for one logged by hand), the kilometres large,
   the pace (a ride: the speed) and the time, and an arrow to the day. "" when there is
   none. */
function lastRunCard(){
  var now=today(),cut=new Date(Date.now()-14*864e5).toISOString().slice(0,10),run=null,date=null,act="";
  (S.sessions||[]).some(function(ss){
    if(!ss||!ss.date||ss.date<cut)return false;
    (ss.entries||[]).some(function(e){
      if(!outdoorOf(e.name))return false;
      var x=(e.sets||[]).filter(function(b){return +b.km>0;})[0];
      if(x){run=x;date=ss.date;act=e.name;}
      return !!x;});
    return !!run;});
  if(!run)return "";
  var o=outdoorOf(act),d=run.route&&run.route.length>1?routePath(run.route,120,80,10):"";
  var ms=(+run.min||0)*60000,m=(+run.km||0)*1000,spd=o.read==="speed";
  var rate=spd?speedOf(ms,m):paceOf(ms,m),unit=spd?" "+t("km/h"):" /"+t("km");
  var when=date===now?t("Today"):pretty(date);
  return '<button class="trun-last" data-openday="'+esc(date)+'" data-act="'+esc(act)+'" aria-label="'+esc(t(o.last)+", "+run.km+" "+t("km")
     +(rate?", "+rate+(spd?" "+t("km/h"):" "+t("per km")):"")+", "+when)+'">'
   +'<span class="trun-map" aria-hidden="true">'+(d?'<svg data-b="'+esc(date+"|"+run.km+"|"+(run.min||0)+"|"+(S.prefs.maps!==false))+'" viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice">'
     +'<g class="sm" data-rt="'+esc(JSON.stringify(run.route))+'"></g><path class="rt-glow" d="'+d+'"/><path class="rt" d="'+d+'"/></svg>':actIcon(act,26))+'</span>'
   +'<span class="trun-t" aria-hidden="true"><span class="trun-k">'+esc(t(o.last))+' · '+esc(when)+'</span>'
   +'<b><span class="num">'+(+run.km).toFixed(2)+'</span><small> '+esc(t("km"))+'</small></b>'
   +'<span class="trun-s">'+esc([rate?rate+unit:"",run.min?run.min+" "+t("min"):""].filter(Boolean).join(" · "))+'</span></span>'
   +'<span class="trun-go" aria-hidden="true">'+glyph("arrow")+'</span></button>';}

/* The planning screens, for Coach: null when none is open. */
function trainSub(){
  /* Old routes land on the plan page: the program list, or the active program inline. */
  if(V.train==="splits"){V.train="plan";V.tplan="programs";return vTrainPlan();}
  if(V.train==="builder"&&V.previewId===S.activeProgram){V.train="plan";V.tplan="program";return vTrainPlan();}
  if(V.train==="builder")return vBuilder();
  if(V.train==="preview")return vPreview();
  if(V.train==="library")return vLibrary();
  if(V.train==="bodyweight")return vBodyweight();
  if(V.train==="day")return vDay();
  if(V.train==="favs")return vFavs();
  if(V.train==="import")return vTImport();
  return null;}

/* Seven days: done (a tick), planned (a dot), rest or missed (quiet), today ringed. A
   tap shows that day in the card below; tapping today again goes back to it. */
/* attr: what a day's tap does — "tweek" shows it here; Home passes "openday" for the
   day's details. */
/* One day's state, for the week and the month alike. */
function dayState(sp,iso){
  var p=planOn(sp,iso),st=p.kind==="done"?"done":p.kind==="past"?"past":(p.rest||p.kind==="none")?"rest":"plan";
  return {p:p,st:st,lbl:pretty(iso)+", "+t({done:"Done",past:"Nothing logged",rest:"Rest day",plan:"Planned"}[st])+(p.name&&st!=="rest"&&st!=="past"?", "+planName(p.name):"")};}
/* The day navigator, Food's own (js/ui/datebar.js; owner, 2 Nov: "I meant all the
   calendar to look like this one, and when it expands, it expands from the calendar bar
   body"): the arrows, the day, what it holds, and the month unfolding inside the bar,
   with a filled dot for a day trained and a ring for one planned. Train looks ahead, so
   the days after today are open. */
/* ---- the week rail ---------------------------------------------------------------------
   Owner, 2 Nov: Training's calendar should answer the week, not one date ("words under each
   day, Saturday weeks; smart, not taking too much space, modern and premium, with an option
   to expand"). One card: "This week · 2 of 4 done" with its bar, then the seven days, each
   its initial, its date, a mark and the one word of what it holds:
     green dot   trained            ring          planned
     faint ring  a rotation's day ahead, which moves with what is trained
     red ✕       a weekday's workout that went by without a session
     ⇄           a day the coach or the person moved
   The selected day sits on an accent pill that glides between days (one shape, its place a
   CSS variable, so the move is the compositor's). A tap shows the day below, and a second
   tap unfolds what it holds in the card (railPeek); a swipe goes a week either side, the
   row following the finger (owner, 2 Nov: "remove the arrows … gesture-first"); "Today"
   brings it back; the calendar icon opens the month inside the same card (Food's month,
   js/ui/datebar.js, the same marks) and folds it back. */
function shortWord(name){
  var w=String(name||"").replace(/\s+/g," ").trim().split(" ");
  /* "Full Body A" → "Full A", "Upper B" stays: the letter tells the sessions apart. */
  if(w.length>2&&/^([A-F]|[أبجدهـو])$/.test(w[w.length-1]))return w[0]+" "+w[w.length-1];
  return w.length>2?w.slice(0,2).join(" "):w.join(" ");}
/* The weekday's workout that went by without a session, once the program was being trained
   (state.js programSince): what the week, the month and the day's card all call missed. */
function missedOn(sp,iso){return sp.schedule==="week"&&iso<today()&&iso>=programSince()?pinnedOn(sp,iso):null;}
function railDay(sp,iso,now){
  var d=dayState(sp,iso),p=d.p,x={st:d.st,lbl:d.lbl,word:"",mark:""};
  if(d.st==="done"){x.mark="done";x.word=planName(p.name||(p.session&&p.session.dayName)||t("Workout"));}
  else if(d.st==="plan"){x.mark=sp.schedule!=="week"&&iso>now?"proj":"plan";x.word=planName(p.name);}
  else if(d.st==="past"){var pd=missedOn(sp,iso);
    if(pd&&pd.ex.length){x.mark="miss";x.word=planName(pd.name);x.lbl+=", "+t("missed");}else x.word="—";}
  else x.word="—";
  x.swap=!!(S.daySwap&&S.daySwap[iso]&&iso>=now);
  /* Planned, still ahead, and too soon for the muscles it trains (engine/recovery.js). */
  if(x.mark==="plan"||x.mark==="proj"){var ts=null;try{ts=tooSoon(sp,iso);}catch(e){ts=null;}
    if(ts&&ts.length){x.soon=ts;x.lbl+=", "+t("too soon for {m}").replace("{m}",ts.slice(0,3).map(function(m){return tm(m).trim().toLowerCase();}).join(", "));}}
  x.word=shortWord(x.word);
  return x;}
/* What the chosen day holds, unfolded in the card by tapping it again (owner, 2 Nov:
   "tap the selected day again to expand its details … tap again or outside to collapse"):
   its whole name, where it stands, and its size. The time is the plan's estimate
   (dayplan estMinutes), shown as one; a session done shows the minutes it took. */
function railPeek(sp,iso,now){
  var x=railDay(sp,iso,now),d=dayState(sp,iso),p=d.p,ex=[],name,st,stc="",meta=[],mins=0,est=false;
  if(x.mark==="done"){var sv=p.session;
    name=planName(p.name||sv.dayName||t("Workout"));st=t("Done");stc=" ok";
    ex=(sv.entries||[]).filter(function(e){return (e.sets||[]).length;}).map(function(e){return {name:e.name,sets:e.sets.length};});
    mins=+sv.mins||0;}
  else if(x.mark==="miss"){var pd=pinnedOn(sp,iso);name=planName(pd.name);st=t("Missed");stc=" bad";ex=pd.ex;}
  else if(x.mark==="plan"||x.mark==="proj"){
    if(p.rest||!p.day){name=t("Rest day");st=t("Rest day");}
    else{var add=addsOn(iso,p.day.id),all={ex:p.day.ex.concat(add)};name=planName(p.name);ex=all.ex;
      st=iso===now?t("Today"):x.mark==="proj"?t("In your rotation"):t("Planned");mins=dayMins(all);est=true;}}
  else{name=x.st==="past"?t("Rest or unlogged"):t("Rest day");st=x.st==="past"?t("Nothing logged"):t("Rest day");}
  var sets=0,mus={};ex.forEach(function(e){var n=Math.max(1,+e.sets||0);sets+=n;var m=muscleOf(e.name);if(m&&m!=="Other")mus[m]=(mus[m]||0)+n;});
  if(ex.length){meta.push('<span class="num">'+ex.length+'</span> '+esc(t("exercises")));meta.push('<span class="num">'+sets+'</span> '+esc(t("sets")));}
  if(mins)meta.push((est?'~':'')+'<span class="num">'+mins+'</span> '+esc(t("min"))+(est?' <i>'+esc(t("Estimated"))+'</i>':''));
  var top=Object.keys(mus).sort(function(a,b){return mus[b]-mus[a];}).slice(0,4);
  return '<div class="wkr-pk-c" data-k="pk'+iso+'">'
   +'<div class="wkr-pk-h"><b>'+esc(name)+'</b><span class="wkr-chip'+stc+'">'+esc(st)+'</span>'
   +(x.swap?'<span class="wkr-chip">'+esc(t("Moved"))+'</span>':'')+'</div>'
   +(meta.length?'<div class="wkr-pk-m">'+meta.join('<span class="wkr-dot" aria-hidden="true">·</span>')+'</div>':'')
   +(top.length?'<div class="wkr-pk-mu">'+top.map(function(m){return '<span>'+esc(tm(m).trim())+'</span>';}).join("")+'</div>':'')
   +(x.soon?'<p class="wkr-pk-soon">'+esc(t("Too soon for {m}: they are still recovering from the day before.").replace("{m}",x.soon.slice(0,3).map(function(m){return tm(m).trim().toLowerCase();}).join(", ")))
      +' <button class="wkr-pk-ch" data-swapday="'+iso+'">'+esc(t("Change"))+'</button></p>':'')
   +(x.mark==="proj"?'<p class="wkr-pk-n">'+esc(t("A rotation moves with what you train, so this day may shift."))+'</p>':'')
   +'</div>';}
function weekRail(sp,sel){
  var now=today(),ws=V.twkBase||weekStartOf(sel),days=weekDates(ws),done=0,plan=0,cells="",idx=-1;
  var nowWs=weekStartOf(now),off=Math.round((Date.parse(ws)-Date.parse(nowWs))/6048e5),open=!!V.tcal;
  var peek=!!V.wkPeek&&!open&&days.indexOf(sel)>=0;
  days.forEach(function(iso,i){
    var x=railDay(sp,iso,now);
    if(x.mark==="done"&&!owed(sp,iso))done++;if(x.mark==="done"||x.mark==="plan"||x.mark==="proj"||x.mark==="miss")plan++;
    if(iso===sel)idx=i;
    var dt=new Date(iso+"T00:00:00");
    cells+=hb('<button class="wkr-d '+x.mark+(x.soon?' soon':'')+(iso===now?' today':'')+(iso===sel?' sel':'')+(x.word==="—"?' rest':'')+'" data-wkday="'+iso+'"'
     +' aria-pressed="'+(iso===sel)+'"'+(iso===sel?' aria-expanded="'+peek+'" aria-controls="wkr-pk"':'')
     +' aria-label="'+esc(x.lbl+(x.swap?", "+t("moved"):""))+'">'
     +'<span class="wkr-w" aria-hidden="true">'+esc(dfmt(dt,{weekday:"narrow"}))+'</span>'
     +'<span class="wkr-n num" aria-hidden="true">'+dt.getDate()+'</span>'
     +'<i class="wkr-m" aria-hidden="true"></i>'
     +'<span class="wkr-t" aria-hidden="true">'+esc(x.word)+'</span>'+(x.swap?'<b class="wkr-sw" aria-hidden="true">⇄</b>':'')+'</button>');});
  var title=off===0?t("This week"):off===1?t("Next week"):off===-1?t("Last week")
    :off<0?t("{n} weeks ago").replace("{n}",-off):t("In {n} weeks").replace("{n}",off);
  var range=dfmt(new Date(days[0]+"T00:00:00"),{day:"numeric",month:"short"})+" – "+dfmt(new Date(days[6]+"T00:00:00"),{day:"numeric",month:"short"});
  var away=sel!==now||off!==0,dir=V.wkDir>0?' fwd':V.wkDir<0?' back':'';
  /* This week, today chosen: the date is the title; another week says which, with its dates. */
  var dateT=!open&&off===0,ttl=open?t("Training calendar"):dateT?dfmt(new Date(sel+"T00:00:00"),{weekday:"long",day:"numeric",month:"short"}):title;
  return '<section class="wkr wkr2'+(open?' open':'')+(peek?' peek':'')+'" data-k="wkr">'+topSky()
   +'<div class="wkr-h"><span class="hacts">'+topAvatar()+'</span><div class="wkr-ti'+dir+'" data-k="wkt'+(open?'cal':ws)+'" aria-live="polite"><b'+(dateT?' class="hdate"':'')+'>'+esc(ttl)+'</b>'
   +(open?'':'<span class="wkr-p">'+(dateT?'':esc(range)+' · ')+'<span class="num">'+done+'</span> '+esc(t("of"))+' <span class="num">'+plan+'</span> '+esc(t("done"))+'</span>')+'</div>'
   +'<div class="wkr-ha">'
   /* Each keyed (owner, 3 Nov: the calendar flashed on Today): without a key the patcher
      matches by position, so Today going made the hidden week button turn into the
      calendar one, replaying its colour transition. */
   +(away?'<button class="wkr-today" data-k="wkr-today" data-wktoday="1">'+esc(t("Today"))+'</button>':'')
   /* No arrows on screen: the row swipes. These two are for a keyboard or a screen reader. */
   +(open?'':'<button class="vh" data-k="wkr-prev" data-wkpage="-1">'+esc(t("Previous week"))+'</button><button class="vh" data-k="wkr-next" data-wkpage="1">'+esc(t("Next week"))+'</button>')
 +'<button class="wkr-cal" data-k="wkr-cal" data-wkopen="1" aria-expanded="'+open+'" aria-label="'+esc(t(open?"Back to the week":"See the whole month"))+'">'+CAL+'</button>'
   +'</div></div>'
   +'<div class="wkr-fold"'+(open?' inert aria-hidden="true"':'')+'><div class="wkr-in">'
   +'<div class="wkr-r" data-swipe="week" role="group" aria-label="'+esc(title+", "+range)+'" style="--i:'+(idx<0?0:idx)+'">'
   +'<span class="wkr-hl'+(idx<0?' off':'')+'" aria-hidden="true"></span>'
   +'<div class="wkr-days'+dir+'" data-k="wkd'+ws+'">'+cells+'</div></div>'
   +'<div class="wkr-pk" id="wkr-pk"'+(peek?'':' inert aria-hidden="true"')+'><div class="wkr-pk-in">'+(idx<0?'':railPeek(sp,sel,now))+'</div></div>'
   +'</div></div>'
   +'<div class="dbfold'+(open?' open':'')+'"'+(open?'':' inert aria-hidden="true"')+'><div class="dbfold-in">'
   +monthGrid(sel,V.cal,true,function(iso){var x=railDay(sp,iso,now);return {t:x.mark==="done",p:x.mark==="plan"||x.mark==="proj",m:x.mark==="miss",lbl:x.lbl};})
   +calFoot()+'</div></div></section>';}
/* Under the month: what the marks say, what this month holds, and the way to every
   workout logged (Progress → History). */
function calFoot(){
  var b=new Date();b.setDate(1);b.setMonth(b.getMonth()+(+V.cal||0));
  var mo=b.getFullYear()+"-"+String(b.getMonth()+1).padStart(2,"0"),n=(S.sessions||[]).filter(function(s){return s.date.slice(0,7)===mo;}).length,all=(S.sessions||[]).length;
  return '<div class="cal-foot"><p class="cal-key"><span><i class="dbdot t"></i>'+esc(t("Done"))+'</span><span><i class="dbdot p"></i>'+esc(t("Planned"))+'</span><span><i class="dbdot x"></i>'+esc(t("Missed"))+'</span></p>'
   +(all?'<button class="cal-hist" data-phist="1"><span>'+esc(t("Past workouts"))+'<small>'+esc(t("{n} this month · {m} in all")).replace("{n}",'<span class="num">'+n+'</span>').replace("{m}",'<span class="num">'+all+'</span>')+'</small></span>'+glyph("chev","flip")+'</button>':'')+'</div>';}


/* Coach → Training → Programs: a new one from scratch, one brought in from a coach's
   PDF, every program you own, and the templates. (Letting Bunyan build it is Coach AI's
   job, so it is not offered twice.) */
function programsPage(){
  /* A new program from scratch is Create, by the heading of the programs (owner, 4 Nov: "very
     simple, just Create"); copying one in is the icon by My program's name. */
  var h="";
  h+=programsList();
  var tpls=allSplits().filter(function(o){return !editSplit(o.id);});
  var nd=function(o){return o.days.filter(function(d){return d.ex.length;}).length;};
  /* The one that suits this person (3.69, engine/plan.js splitCandidates) comes first, marked;
     its reason is in its preview (owner's design, 25 Dec). */
  var bid=(bestTemplate()||{}).id;
  if(!tpls.some(function(o){return o.id===bid;})||(S.programs||[]).some(function(q){return q.from===bid;}))bid=null;
  tpls.sort(function(a,b){return (b.id===bid?1:0)-(a.id===bid?1:0);});
  var ds={};tpls.forEach(function(o){ds[nd(o)]=1;});
  h+='<div class="tsec pgs-h"><h2 class="tsec-h">'+t("Templates")+'</h2><span>'+esc(t("Days a week"))+'</span></div>'
   +'<div class="pgs-f" role="group" aria-label="'+esc(t("Days a week"))+'">'+[0].concat(Object.keys(ds).map(Number).sort()).map(function(n){var on=(+V.tpd||0)===n;
     return '<button'+(on?' class="on"':'')+' data-tpd="'+n+'" aria-pressed="'+on+'"'+(n?' aria-label="'+esc(n+" "+t("days"))+'"':'')+'>'+(n?'<span class="num">'+n+'</span>':esc(t("All")))+'</button>';}).join("")+'</div>'
   +'<div class="pgs">';
  tpls.filter(function(o){return !V.tpd||nd(o)===+V.tpd;}).forEach(function(o){
    h+='<button class="pgs-c" data-k="tp:'+esc(o.id)+'" data-preview="'+o.id+'">'+programCover(o)
     +'<span class="pgs-b">'+(o.id===bid?'<em>'+esc(t("Recommended"))+'</em>':'')+'<b>'+esc(planName(o.name))+'</b><small>'+programFacts(o)+'</small></span></button>';});
  return h+'</div>';}
/* "4 days · Beginner". */
function programFacts(o){
  var n=o.days.filter(function(d){return d.ex.length;}).length,lvl=levelOf(o.id);
  return '<span class="num">'+n+'</span> '+esc(t("days"))+(lvl?' · '+esc(t(lvl)):'');}
function bestTemplate(){var p=S.profile||{};
  try{return splitCandidates(+p.days||3,p.level,p.goal,S.gear)[0]||null;}catch(e){return null;}}
/* Every program you own, the active one first, each with its picture; the muscles its week
   trains are one tap in, on the program itself. Edit shows the ✕s (3.69: one beside every
   program was a slip away from deleting it). */
function programsList(){
  var mine=S.activeProgram,us=(S.programs||[]).slice().sort(function(a,b){return (b.id===mine?1:0)-(a.id===mine?1:0);});
  var ro=us.length>1&&V.reorder==="mine";
  var h='<section class="pnl"><div class="tsec bphead"><div><h2 class="tsec-h">'+t("My programs")+'</h2></div><div class="bphead-a">'
   +(us.length>1?reorderBtn("mine",ro,true):'')
   +'<button class="btn sm bcreate" data-newsplit="1">'+PLUS+'<span>'+esc(t("Create"))+'</span></button></div></div><div class="drows pgs-m'+(ro?' ro ed':'')+'">';
  us.forEach(function(sp){
    var tr=sp.days.filter(function(d){return d.ex.length;}).length,on=mine===sp.id;
    h+='<div class="drow bsp'+(on?' on':'')+'" data-k="us:'+sp.id+'">'
     /* The active program cannot be deleted from here: switch away from it first. */
     +(ro&&!on?'<button class="drm" data-delsplit="'+sp.id+'" aria-label="'+esc(t("Delete")+" "+planName(sp.name))+'"><i>'+XSVG+'</i></button>':'')
     +'<button class="dmain" '+(on?'data-tplan="program"':'data-editsplit="'+sp.id+'"')+'>'
     +programCover(sp)
     +'<span class="dtext"><span class="drow-n">'+esc(planName(sp.name))+'</span>'
     +'<span class="drow-s"><span class="num">'+tr+'</span> '+t(tr===1?"day":"days")+' · '
     +t(sp.schedule==="week"?"Fixed days":"In rotation")+'</span></span>'+(on?'<span class="bpill">'+t("Active")+'</span>':'')
     +'<span class="ico ico-chev" aria-hidden="true"></span></button></div>';});
  return h+'</div></section>';}

/* A suggestion with its reason and two answers, or — during the week — a quiet line
   saying it is on and until when, with a way out. Never shown mid-workout. */
/* Travel mode on: a quiet line saying so, until when, and a way out (the coach turns it on). */
/* A lighter week due, as its own card: drawn only when something else leads the day (the
   head's lead is the Today card's line). It is the one card that offers a lighter week,
   whichever source saw the need first. */
function deloadCard(due){
  if(!due)return "";
  return '<div class="dlcard" data-k="deload-due"><div class="dlcard-h"><span class="dlcard-i" aria-hidden="true">'+FEATHER+'</span>'
   +'<b>'+t("Time for a lighter week")+'</b></div>'
   +'<p>'+t(due.why==="plateau"?"Several of your lifts have stalled for three sessions in a row."
      :"Your sets have been close to failure for two weeks running.")+' '
   +t("One lighter week — fewer sets, about 10% less weight — usually brings progress back.")+'</p>'
   +'<div class="dlcard-a"><button class="btn" data-deload="start">'+t("Start a lighter week")+'</button>'
   +'<button class="dlcard-later" data-deload="later">'+t("Not now")+'</button></div></div>';}
/* What each phase is for, in a line (js/knowledge/phases.js PHASES, paraphrased). */
var PHASE_NAME={1:"Stabilisation endurance",2:"Strength endurance",3:"Muscular development",4:"Maximal strength",5:"Power"};
var PHASE_WHY={1:"Lighter loads, slow and controlled: movement quality, joint stability and endurance first. Progress by control, not weight.",
  2:"More strength in the main movers while keeping the stability you built.",
  3:"More sets in the growth range: building muscle.",
  4:"Heavy, low-rep work on the big lifts: the most force you can make.",
  5:"Heavy lifts paired with fast, light ones: strength turned into speed."};
/* Where the training block stands: four segments for its weeks, this one lit, and
   what this week asks — reps to leave in reserve, or the lighter week with a way to
   end it early. Then what the answers after earlier workouts have moved, if anything.
   Quiet: a line and a bar, not a card asking for anything. */
/* Your program, on Training: its name and how it falls in the week, the way into the
   plan page (one tap on the top row), and under it the training block, folded. */
function homeRow(cls,action,title,path){
  return '<button class="training-row '+cls+'" '+action+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
    +esc(title)+'<span class="ico ico-chev" aria-hidden="true"></span></button>';}
function programCard(){
  return '<section data-k="training-program" class="pgc training-program">'+homeRow("pgc-h",'data-tplan="program"',t("My program"),"M3 6h1m4 0h13M3 12h1m4 0h13M3 18h1m4 0h13")+'</section>';}
function shortcut(action,icon,title,aria){
  return '<button class="ttile tquick" '+action+' aria-label="'+esc(aria)+'"><span aria-hidden="true">'+icon+'</span>'+esc(title)+'</button>';}
function blockCard(){
  var b=blockNow();if(!b||offPlanLight())return "";
  var segs="";
  for(var i=1;i<=b.of;i++)segs+='<i class="'+(i<b.week?'done':i===b.week?'on':'')+(i===b.of?' lt':'')+'"></i>';
  var line=b.light
    ?t("Lighter week: fewer sets, about 10% lighter.")+" "+t("Block {n} starts {d}.").replace("{n}",b.block+1).replace("{d}",shortd(b.next))
    :t(b.rir===1?"Stop each set with 1 rep in reserve.":"Stop each set with {n} reps in reserve.").replace("{n}",b.rir);
  var sh=b.light?{}:shiftNow().shift,moved=Object.keys(sh).sort().map(function(m){
    return tm(m)+" "+(sh[m]>0?"+":"\u2212")+Math.abs(sh[m]);});
  /* The phase this block runs (engine/phase.js). Folded by default (owner, 3 Nov: "taking
     all the screen"): the header says the block, the week, the phase, its reps and the
     reserve; the arrow opens why, what comes next, the tempo and the choices. */
  var ph=phaseNow(),sum="",more="";
  var fig=function(x){return '<span class="num" dir="ltr">'+x+'</span>';};
  if(ph){var tmp=(ph.tempo.match(/[\dX]-[\dX]-[\dX]-[\dX]/)||[""])[0];
    sum=esc(t(ph.name))+' · '+esc(t("{a}–{b} reps")).replace("{a}–{b}",fig(ph.reps.min+"–"+ph.reps.max));
    more+='<p class="blk-l">'+esc(t(PHASE_WHY[ph.n]||""))
     +(ph.seq.length>1?' '+esc(t("Next block: {p}.").replace("{p}",t(PHASE_NAME[ph.seq[b.block%ph.seq.length]]))):'')+'</p>'
     +(tmp?'<p class="blk-l">'+esc(t("tempo {t}")).replace("{t}",fig(tmp))+'</p>':'');
    /* Most people start at stabilisation; an experienced lifter may skip it, as a choice
       they make here, and take it back (engine/phase.js canSkipStab). */
    if(canSkipStab(S.profile)){
      if(!S.profile.skipStab&&ph.n===1)more+='<p class="blk-opt">'+esc(t("Most people start here. With your experience it's optional: you can skip stabilisation and go straight to the heavier phases."))
        +' <button class="blk-optb" data-skipstab="1">'+esc(t("Skip it"))+'</button></p>';
      else if(S.profile.skipStab)more+='<p class="blk-opt">'+esc(t("You chose to skip stabilisation."))+' <button class="blk-optb" data-skipstab="0">'+esc(t("Add it back"))+'</button></p>';}}
  if(!b.light)sum+=(sum?' · ':'')+esc(t("{n} in reserve")).replace("{n}",fig(b.rir));
  if(moved.length)more+='<p class="blk-m">'+esc(t("Sets per workout, from your answers:"))+' '+esc(moved.join(", "))+'</p>';
  var open=!!(more&&V.fold&&V.fold.blk);
  return '<div class="blk fold'+(b.light?' light':'')+(open?' open':'')+'" role="group" aria-label="'+esc(t("Training block"))+'">'
   +(more?'<button class="blk-h" data-fold="blk" aria-expanded="'+open+'">':'<div class="blk-h">')
   +'<span class="blk-t"><b>'+esc(t("Block {b} · Week {w} of {n}").replace("{b}",b.block).replace("{w}",b.week).replace("{n}",b.of))+'</b>'
   +(sum?'<span class="blk-s">'+sum+'</span>':'')+'</span>'+(more?glyph("chev","fold-chev")+'</button>':'</div>')
   +'<div class="blk-bar" aria-hidden="true">'+segs+'</div>'
   +(b.light?'<div class="blk-lt"><p class="blk-l">'+esc(line)+'</p><button class="dlcard-x" data-deload="end">'+t("End it")+'</button></div>':'')
   +(more?'<div class="fold-body">'+more+'</div>':'')
   +'</div>';}
/* The week as the program makes it, and where it is set (3.69; owner, 23 Dec: "everything
   is exactly placed where it should be"). It was asked twice, as seven chips under every
   day and again in a card at the foot; now it is once, at the top: each weekday with the
   workout on it drawn, today marked. A tap on a weekday opens what trains there, to put
   a day on it, take one off, or have two (two sessions that day). In rotation, the days
   in their order, coming round again. */
var LOOPI='<path d="M4 12a8 8 0 0 1 14-5.6M20 12a8 8 0 0 1-14 5.6"/><path d="M18 2.5v4h-4M6 21.5v-4h4"/>';
var CALI='<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>';
function schedCard(sp,week,inline){
  var h='<section class="bsched" aria-label="'+esc(t("Schedule"))+'">'
   +'<div class="bsch-h"><h2 class="tsec-h">'+t(week?"Your week":"Your rotation")+'</h2>'
   +seg({items:[["week",t("Fixed days"),"",CALI],["cycle",t("In rotation"),"",LOOPI]],value:week?"week":"cycle",attr:"sched",label:t("Schedule"),key:"sched",cls:"bsch-seg",row:true})+'</div>';
  var num=function(i){return '<i class="num">'+(i+1)+'</i>';},now=isoWeekday(today()),pk=week?+V.wdPick||0:0;
  if(week){
    h+='<ol class="bsch-wk" data-k="schv-week">'+weekOrder().map(function(n){
      var on=[];sp.days.forEach(function(d,i){if((d.wd||[]).indexOf(n)>=0)on.push(i);});
      var full=on.filter(function(i){return sp.days[i].ex.length;})[0],what=on.length?on.map(function(i){return planName(sp.days[i].name);}).join(" + "):t("Rest day");
      /* Arabic weekdays without their article, so seven fit across a phone. */
      return '<li class="'+(on.length?'on':'')+(on.length>1?' two':'')+(n===now?' now':'')+(pk===n?' pk':'')+'"><button class="bsch-t" data-wdpick="'+n+'" aria-expanded="'+(pk===n)+'" aria-label="'+esc(wdName(n,true)+": "+what)+'">'
        +'<span>'+esc(wdName(n).replace(/^ال/,""))+'</span>'
        +'<u aria-hidden="true">'+(full!=null?dayFig(sp.days[full],true):'')+'</u>'
        +(on.length?'<b>'+on.map(num).join("")+'</b>':'<b class="rest" aria-hidden="true"></b>')+'</button></li>';}).join("")+'</ol>';
    if(pk){var any=sp.days.some(function(d){return (d.wd||[]).indexOf(pk)>=0;});
      h+='<div class="bsch-pk" data-k="schpk'+pk+'"><p><b>'+esc(wdName(pk,true))+'</b> · '+esc(any?t("tap a day to add it or take it off"):t("a rest day: tap a day to train here"))+'</p><div class="bsch-ds">'
       +sp.days.map(function(d,i){var mine=(d.wd||[]).indexOf(pk)>=0;
         return '<button class="pill'+(mine?' a':'')+'" data-wd="'+d.id+'|'+pk+'" aria-pressed="'+mine+'"><span class="num">'+(i+1)+'</span> '+esc(planName(d.name))+'</button>';}).join("")+'</div>'
       +'<p class="bsch-n">'+esc(t("Two on one day are two sessions, the upper one first."))+'</p></div>';}
    else h+='<p class="bsch-n">'+esc(t("Tap a weekday to change what's on it."))+'</p>';}
  else{
    h+='<ol class="bsch-cy" data-k="schv-cycle" style="--n:'+(sp.days.length+1)+'">'+sp.days.map(function(d,i){
      var rest=!d.ex.length;
      return '<li class="'+(rest?'rest':'on')+'"><u aria-hidden="true">'+(rest?'':dayFig(d,true))+'</u><b>'+(rest?'':num(i))+'</b><span>'+esc(rest?t("Rest"):t("Day")+" "+(i+1))+'</span></li>';}).join("")
     +'<li class="again" aria-label="'+esc(t("Then again from day 1"))+'"><u></u><b><svg viewBox="0 0 24 24" aria-hidden="true">'+LOOPI+'</svg></b><span>'+esc(t("Again"))+'</span></li></ol>'
     +'<p class="bsch-n">'+esc(t("The next day comes up whenever you train."))+'</p>';}
  h+='</section>';
  /* In rotation, offered once: the weekdays it would fall on, from when you train. */
  if(inline)h+=weekOffer(sp);
  return h;}
/* Offered once, for a program running in rotation: fixed weekdays, suggested from
   when each day has actually been trained. */
function weekOffer(sp){
  /* Simple mode: nothing offered on the app's own initiative. */
  if(sp.schedule==="week"||S.wdOffered||simple())return "";
  var train=sp.days.filter(function(d){return d.ex.length;});
  if(train.length<2)return "";
  var sug=suggestWd(sp);
  var line=train.map(function(d){return esc(planName(d.name))+' · '+(sug[d.id]||[]).map(function(n){return wdName(n);}).join(", ");}).join('<br>');
  return '<div class="dlcard wkoffer"><div class="dlcard-h"><span class="dlcard-i" aria-hidden="true">'+CAL+'</span>'
   +'<b>'+t("Train on fixed weekdays?")+'</b></div>'
   +'<p class="wkoffer-l">'+line+'</p>'
   +'<div class="dlcard-a"><button class="btn" data-wdoffer="yes">'+t("Switch to weekdays")+'</button>'
   +'<button class="dlcard-later" data-wdoffer="no">'+t("Keep rotation")+'</button></div></div>';}
var CAL='<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
var FEATHER='<svg viewBox="0 0 24 24"><path d="M20 4c-7 0-13 5-13 12v4M7 16c3 0 8-1 11-6M4 20l3-4"/></svg>';

/* Every day of the plan, for the My Training sheet. The only way to open, edit or
   reorder any day but today's. */
/* The experience level a preset scores best for, from the plan recommender's own
   table rather than a label invented for the card. Ties go to the lower level, so a
   split that suits two levels is shown to the less experienced of them. That lands on
   every preset's own tag: PPL intermediate, Arnold advanced, Full Body beginner. */

var LEVEL_LABEL={new:"Beginner",some:"Intermediate",experienced:"Intermediate",advanced:"Advanced"};

function levelOf(id){
  var best=null,score=-1e9;
  ["new","some","experienced","advanced"].forEach(function(l){
    var s=(SPLIT_LEVEL[l]||{})[id];
    if(typeof s==="number"&&s>score){score=s;best=l;}});
  return best?LEVEL_LABEL[best]:"";
}
/* A preset's tag reads "6 days · advanced"; the day count is shown separately, from
   the plan itself, so only the descriptive half goes under the name. */

function tagNote(tag){
  var p=String(tag||"").split("·");
  return (p[1]||p[0]||"").trim();
}

/* ---- favourites ---------------------------------------------------------- */

function vFavs(){
  var h=backBar();
  h+=head(t("Favourites"),t("Suggested first when you add an exercise"));
  if(!S.favs.length)
    h+=empty("heart",t("No favourites yet"),
      t("Open any exercise and tap the star at the top of the sheet. Starred lifts come first in the picker."),
      '<button class="btn" data-train="library">'+t("Exercise library")+'</button>');
  else{
    h+='<div class="list">';
    S.favs.forEach(function(n){
      h+='<button class="item" data-exdetail="'+esc(n)+'">'+thumb(n,36)
       +'<div style="flex:1;min-width:0"><div style="font-weight:600">'+esc(exName(n))+'</div>'
       +'<div class="tiny">'+tm(muscleOf(n))+'</div></div>'
       +'<span class="chev">\u203a</span></button>';});
    h+='</div>';}
  return h+leftOut();}
/* The exercises left out of plans: the assessment's "Lifts you won't do" and the coach's
   "I don't like lunges" (S.skip). New plans skip them; each has Put back, which takes
   its row out in place (handlers/train.js unskip). */
function leftOut(){
  var k=S.skip||[];if(!k.length)return "";
  var h='<div class="tsec" id="leftout"><h2 class="tsec-h">'+t("Left out")+'</h2></div>'
   +'<p class="sub">'+t("New plans skip these. You can still add one to a day yourself.")+'</p><div class="list" data-leftout="1">';
  k.forEach(function(n){
    h+='<div class="item" data-skiprow="'+esc(n)+'">'+thumb(n,36)
     +'<div style="flex:1;min-width:0"><div style="font-weight:600">'+esc(exName(n))+'</div>'
     +'<div class="tiny">'+tm(muscleOf(n))+'</div></div>'
     +'<button class="btn sm g" data-unskip="'+esc(n)+'">'+t("Put back")+'</button></div>';});
  return h+'</div>';}


function vPreview(){
  var sp=allSplits().filter(function(x){return x.id===V.previewId;})[0];
  if(!sp){V.train="plan";V.tplan="programs";return "";}
  var h=backBar();
  /* The template as the program it would be (3.69): its cover, what its week covers for this
     person, its days drawn; then the one button that takes it. */
  var bt=bestTemplate(),tag=tagNote(sp.tag);
  h+='<div class="pday ppv">'+programCover(sp,"",true)+'<div class="pday-b"><h1 class="pday-n">'+esc(planName(sp.name))+'</h1><p class="ppv-s">'+programFacts(sp)+'</p>'
   +'<p class="ppv-w">'+esc(bt&&bt.id===sp.id?bt.why:tag?t(tag):"")+'</p>'
   +'<button class="btn" data-adopt="'+sp.id+'">'+t("Use this program")+'</button>'
   +'<p class="bnote">'+t("You get your own copy to change as you like.")+'</p></div></div>'+covCard(sp);
  var pics=dayPicsOf(sp);
  sp.days.forEach(function(d){
    if(!d.ex.length){h+='<div class="card"><div class="row"><h3 class="dim">'+esc(planName(d.name))
      +'</h3></div></div>';return;}
    h+='<div class="card tpv-d"><div class="row"><div><h3>'+esc(planName(d.name))+'</h3>'
     +'<span class="tiny">'+esc(dayWords(d,3))+' · ~<span class="num">'+dayMins(d)+'</span> '+t("min")+'</span></div>'+(pics[d.id]?dayCover(sp,d,"dayph",false,pics):dayFig(d))+'</div>';
    d.ex.forEach(function(e,i){
      h+='<button class="trow libtrow" data-exdetail="'+esc(e.name)+'">'+thumb(e.name,44)+'<span><span class="trow-n">'
       +esc(exName(e.name))+'</span><span class="trow-s num">'+e.sets+' \u00d7 '+e.lo
       +(e.hi!==e.lo?"\u2013"+e.hi:"")+'</span></span></button>';});
    h+='</div>';});
  return h;}

function vBodyweight(){
  var bw=LIB.filter(function(l){return l[2]==="Bodyweight";});
  var h=backBar();
  h+=head(t("Bodyweight"),t("Nothing but the floor"));
  h+='<button class="card tap" data-preview="bw" style="border-color:var(--accent)">'
   +'<div class="row"><h3>'+t("Bodyweight program")+'</h3><span class="pill a">4 days</span></div>'
   +'<p class="tiny" style="margin:5px 0 0">'+t("Push, pull, legs and a conditioning day. No equipment at all.")+'</p>'
   +'</button>';
  h+='<div class="sec">'+t("Browse by area")+'</div><div class="list">';
  [["Core","Core and abs"],["Chest","Push"],["Back","Pull"],["Quads","Legs"],
   ["Hamstrings","Hamstrings and glutes"],["Shoulders","Shoulders"],["Calves","Calves"]]
   .forEach(function(c){
    var n=bw.filter(function(l){return l[1]===c[0];}).length;
    if(!n)return;
    h+='<button class="item" data-bwcat="'+c[0]+'"><div><div style="font-weight:600">'+c[1]+'</div>'
     +'<div class="tiny">'+n+' exercises</div></div><span class="chev">\u203a</span></button>';});
  h+='</div>';
  h+='<div class="sec">'+t("By difficulty")+'</div><div class="list">';
  ["Beginner","Intermediate","Advanced"].forEach(function(d){
    var n=bw.filter(function(l){return l[4]===d;}).length;
    if(!n)return;
    h+='<button class="item" data-bwdiff="'+d+'"><div><div style="font-weight:600">'+d+'</div>'
     +'<div class="tiny">'+n+' exercises</div></div><span class="chev">\u203a</span></button>';});
  h+='</div>';
  h+='<button class="btn g" data-bwcat="All">See all '+bw.length+' bodyweight exercises</button>';
  return h;}

/* What a search matches an exercise on: its name in English and in the language on
   screen, its muscle and its equipment, so "incline db", "صدر" and "cable" all work. */
/* The kinds of training a library has no muscle or gear filter for are found by
   their word: "plyometric", "isometric", "mobility", in either language. Jumps and
   hops from free-exercise-db are filed as conditioning, so their names place them. */
/* Not "strength" and the rest: a word most of the library answers to finds nothing. */
var KINDWORD={Mobility:1,Isometric:1,Plyometric:1};
function kindWords(l){
  var k=libraryKind(l);
  return KINDWORD[k]?" "+k+" "+t(k):"";}
function exHay(l){return l[0]+" "+exSaid(l[0])+" "+l[1]+" "+tm(l[1])+" "+l[2]+" "+t(l[2])+kindWords(l)+" "+alsoKnown(l[0]);}
/* The library's search, filters and list (owner, 19 Dec: one Library, as the other app's):
   on its own page (vLibrary, from a link) and as Training plan's Exercises tab. */
function libSearch(){
  return '<div class="libq"><span class="ico ico-search" aria-hidden="true"></span>'
   /* Short enough to show whole on a phone (owner, 21 Dec: it was cut at "gea…"); the full
      wording stays the field's name for a screen reader. */
   +'<input id="exq" type="search" placeholder="'+t("Search exercises")+'" '
   +'value="'+esc(V.exq)+'" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="search"'
   +' aria-label="'+t("Search exercises, muscles, gear")+'">'
   +(V.exq?'<button class="libq-x" data-clearexq="1" aria-label="'+t("Clear")+'">✕</button>':'')+'</div>';}
/* Secondary-only results show the actual primary target as well as why they matched. */
function libraryRoleLabel(l){
  if(V.exm==="All"||V.exrole==="primary")return esc(tm(l[1]));
  var r=libraryMuscleRole(l,V.exm);
  return r==="secondary"?esc(tm(l[1]).trim()+" · "+t("Secondary")+": "+tm(V.exm).trim()):esc(t("Primary")+": "+tm(l[1]).trim());
}
function libBody(){
  if(!EXDB)return '<p class="sub" role="status">'+esc(t("Loading…"))+'</p>';
  var q=V.exq.trim().toLowerCase();
  /* Which exercises (owner, 19 Dec): all of them, the ones done before, or the favourites. */
  var exw=V.exw==="done"||V.exw==="favs"?V.exw:"all",done=Object.create(null),favs=new Set(S.favs);
  if(exw==="done")(S.sessions||[]).forEach(function(s){(s.entries||[]).forEach(function(e){if((e.sets||[]).length)done[e.name]=1;});});
  /* Token matching, as the picker sheet and the food search do: "incline db" finds
     "Dumbbell Incline Bench Press" in any word order. */
  var list=LIB.filter(function(l){
    return (exw==="all"||(exw==="done"?done[l[0]]:favs.has(l[0])))
        && libraryMatchesMuscle(l,V.exm,V.exrole)
        && (V.exe==="All"||l[2]===V.exe)
        && (V.exkind==="All"||libraryKind(l)===V.exkind)
        && (!V.exd||l[4]===V.exd)
        && (!q||found(q,exHay(l)));});
  /* Not the alphabet's order (3.69: the page opened on "3/4 Sit-Up"): the favourites, then
     what the person has done, then the lifts the built-in programs use, then the rest. */
  var plain=exw==="all"&&V.exm==="All"&&V.exe==="All"&&V.exkind==="All"&&!V.exd&&!q,fam=familiar(),did={},inP=[],SP=split();
  (S.sessions||[]).slice(0,60).forEach(function(s){(s.entries||[]).forEach(function(e){if((e.sets||[]).length)did[e.name]=1;});});
  (SP&&SP.days||[]).forEach(function(d){d.ex.forEach(function(e){if(!isActivity(e.name)&&inP.indexOf(e.name)<0)inP.push(e.name);});});
  /* The starred come first as they were when this list was opened: starring one leaves it
     where it is, under the finger (3.79). */
  var lk=[exw,V.exm,V.exrole,V.exe,V.exkind,V.exd||"",V.exq||""].join("|");if(!V.libFav||V.libFav.k!==lk)V.libFav={k:lk,f:S.favs.slice()};var fav0=V.libFav.f;
  var starred=new Set(fav0),planned=new Set(inP);
  var rk=function(n){return (starred.has(n)?8:0)+(did[n]?4:0)+(planned.has(n)?3:0)+(fam[n]?2:0);};
  /* Asked for by name, the name comes first (28 Dec): "squat" opened on whatever was starred. */
  list=list.map(function(l,i){return [l,rk(l[0])+(q?nameFit(q,l[0],exName(l[0]))*20:0),i];}).sort(function(a,b){return b[1]-a[1]||a[2]-b[2];}).map(function(x){return x[0];});
  var h='';
  if(V.exd)h+='<button class="btn d sm" data-cleardiff="1" style="width:auto">'
   +t("Clear difficulty filter")+' \u00b7 '+t(V.exd)+'</button>';
  /* The rail of drawn muscles and the equipment tray (js/ui/exfilters.js, 3.66). */
  if(EXDB&&!exerciseLibraryReady())h+='<div class="card" data-k="libpartial"><p class="sub">'+esc(t("Only part of the exercise library is available."))+'</p><button class="btn g sm" data-exretry="1">'+esc(t("Try again"))+'</button></div>';
  /* On its own page (V.train "library") there is no panel: its heading only pushed the first
     exercise down. */
  var pan=V.train!=="library",find=muscleRail(true)+muscleRoleRail()+exBar(true);
  h+=kindRail()+(pan?'<section class="pnl pnl-r" data-k="exfind"><div class="pglbl"><h2>'+esc(t("Muscles"))+'</h2></div>'+find+'</section>':find);
  /* Beside the heading, where there is room for it: a row of its own pushed the list down. */
  var reset=plain?'':'<button class="libreset" data-clearexfilters="1" aria-label="'+esc(t("Reset filters"))+'">'+esc(t("Reset"))+'</button>';
  if(plain&&inP.length)h+=(pan?'<section class="pnl pnl-r" data-k="exminep">':'')+'<div class="tsec" data-k="exmineh"><h2 class="tsec-h">'+esc(t("In your program"))+'</h2><span class="libn">'+inP.length+'</span></div>'
    +'<div class="exmine" data-k="exmine">'+inP.map(function(n){return '<button class="exmine-c" data-k="mine:'+esc(n)+'" data-exdetail="'+esc(n)+'">'+thumb(n,96,true)+'<span>'+esc(exName(n))+'</span></button>';}).join("")+'</div>'+(pan?'</section>':'');
  if(list.length){
    h+='<div class="tsec" data-k="exlisth"><h2 class="tsec-h">'
     +(V.exw==="favs"?t("Favourites"):V.exm==="All"?(V.exkind==="All"?t("All Exercises"):t(V.exkind)):esc(t("{m} Exercises").replace("{m}",tm(V.exm).trim())))+'</h2>'
     +reset+'<span class="libn">'+fmtN(list.length)+'</span></div><div class="card tdays" data-k="exrows">';
    /* Forty rows, and forty more each time the end comes into view (js/ui/more.js).
       Keyed, so a filter change swaps whole rows rather than rewriting each one in
       place — which showed the last exercise's photo under the new name until the
       new one arrived. */
    var n=shown("lib",[exw,V.exm,V.exrole,V.exe,V.exkind,V.exd||"",q].join("|"),40);
    /* As a grid (3.66, the reference's cards): the picture large, the name and muscle
       under it, a heart of its own. The choice is kept with the profile's settings. */
    if(!(S.prefs&&S.prefs.exgrid===false)){
      h=h.replace(/<div class="card tdays" data-k="exrows">$/,'<div class="exgrid" data-k="exgrid">');
      list.slice(0,n).forEach(function(l,li){var fv=favs.has(l[0]);
        h+='<div class="excard" data-k="lg:'+esc(l[0])+'"><button class="excard-m" data-exdetail="'+esc(l[0])+'">'
         +'<span class="excard-p">'+thumb(l[0],150,li<8)+'</span>'
         +'<span class="excard-n">'+esc(exName(l[0]))+'</span><span class="excard-s">'+libraryRoleLabel(l)+'</span></button>'
         +'<button class="excard-f'+(fv?" a":"")+'" data-fav="'+esc(l[0])+'" aria-pressed="'+fv+'" aria-label="'+esc(t(fv?"Remove from favourites":"Add to favourites"))+'">'
         +HEART+'</button></div>';});
    }
    else list.slice(0,n).forEach(function(l,li){
      /* The first rows' pictures come with the page (a phone shows about ten). */
      h+='<button class="trow libtrow" data-k="lib:'+esc(l[0])+'" data-exdetail="'+esc(l[0])+'">'+thumb(l[0],52,li<12)
       +'<span><span class="trow-n">'+esc(exName(l[0]))+'</span>'
       +'<span class="trow-s">'+libraryRoleLabel(l)+(l[2]==="Other"&&(l[1]==="Cardio"||l[1]==="Sports")?'':' \u00b7 <b>'+t(l[2])+'</b>')+'</span></span>'
       +'<span class="ico ico-chev" aria-hidden="true"></span></button>';});
    h+='</div>';
    if(list.length>n)h+='<button class="btn d sm libmore" data-more="lib" data-step="40">'+t("Show more")+'</button>';}
  if(!list.length&&reset)h+='<div class="tsec" data-k="exlisth"><h2 class="tsec-h"></h2>'+reset+'</div>';
  if(!list.length)h+=empty("search",
    q?t("Nothing matches")+" “"+esc(V.exq)+"”":t("Nothing matches those filters"),
    V.exm!=="All"&&V.exrole!=="primary"?t("Try another muscle role or clear a filter."):t("Your gym may call it something else, or it may not be in the library at all."),
    '<button class="btn" data-customex="1">'+t("Add it yourself")+'</button>');
  return h;}

function vLibrary(){
  warmSteps();
  var h=backBar();
  h+='<div class="libhero">'+markArt("libhero-art")
   +'<div class="libhead"><div><span class="shk">'+t("Training")+'</span><h1>'+t("Exercise Library")+'</h1>'
   +'<p class="sub">'+(EXDB?fmtN(LIB.length)+' '+t("exercises"):t("Loading…"))+'</p></div>'
   +'<button class="icobtn" data-train="favs" aria-label="'+t("Favourites")
   +(S.favs.length?' ('+S.favs.length+')':'')+'">'
   +'<span class="ico ico-heart" aria-hidden="true"></span></button></div>'
   +libSearch()+'</div>';
  return h+libBody();}

/* ---- programs: the ready-made splits (fixed) and yours (editable) -------------
   Ready-made splits cannot be changed or deleted, only previewed and adopted. Yours
   open in the builder, and each has an ✕ that deletes it after one question. */
var HERO_ART=markArt("libhero-art");
var PLUS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
var SPARK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg>';
/* ---- the split builder ------------------------------------------------------------
   One screen per split you made: how many days, each day with an ✕ and a grip, a +
   for another, and a tap into any day to fill it from the library. */
function vBuilder(){
  var sp=editSplit(V.previewId);if(!sp){V.train="plan";V.tplan="programs";return "";}
  return backBar()+builderBody(sp,V.previewId,false);}
/* One program, laid out for building: its name, its schedule, its days. Inline it is
   My Program (the active one, with Switch program); on its own it is the builder for
   any other program, with Make it active and Delete. */
function programOptions(){
  var sp=split();
  function option(action,label){return '<button class="item" '+action+'>'+esc(t(label))+'<span class="ico ico-chev" aria-hidden="true"></span></button>';}
  return '<h2>'+esc(t("Program options"))+'</h2><div class="list plan-options">'
    +option('data-tplan="programs"',"Switch program")+option('data-timport="1"',"Copy in a program")
    +option('data-covpick="'+esc(sp.id)+'"',"Program cover")
    +(sp.days.some(d=>d.ex.length)?option('data-shareplan="p:'+esc(sp.id)+'"',"Share my program"):"")
    +option('data-sheet="set_training"',"Workout settings")+'</div>';}
function scheduleEditor(){
  var sp=split(),week=sp.schedule==="week";
  var h='<h2>'+esc(t("Edit schedule"))+'</h2>';
  h+=week?schedCard(sp,true,false):seg({items:[["week",t("Fixed days"),"",CALI],["cycle",t("In rotation"),"",LOOPI]],value:"cycle",attr:"sched",label:t("Schedule"),key:"sched",cls:"bsch-seg",row:true});
  h+='<p class="tiny">'+esc(t("Drag the handles to reorder days."))+'</p><div class="drows program-slots">';
  sp.days.forEach(function(d,i){
    var name=d.ex.length?planName(d.name):t("Rest"),key=esc(d.id);
    h+='<div class="drow" data-rowid="'+key+'" data-k="slot:'+key+'">'
      +'<button class="dmain" data-day="'+key+'"><span class="slot-index">'+esc(t("Day"))+' '+(i+1)+'</span><span class="dtext">'+esc(name)+'</span>'
      +(d.ex.length?'<span class="ico ico-edit" aria-hidden="true"></span>':'<span aria-hidden="true">+</span>')+'</button>'
      +'<button class="dgrip" data-grip="'+key+'" aria-label="'+esc(t("Move")+" "+name+" "+(i+1))+'">'+GRIPSVG+'</button></div>';});
  h+='</div>';
  if(!sp.days.some(d=>d.ex.length))h+='<div class="bcount"><span class="bcount-l">'+esc(t("How many days in the cycle?"))+'</span><div class="bcount-c">'+[2,3,4,5,6,7].map(n=>'<button data-bdays="'+n+'" aria-pressed="'+(sp.days.length===n)+'">'+n+'</button>').join("")+'</div></div>';
  return h+'<button class="btn" data-close="1">'+esc(t("Done"))+'</button>';}
function emptyProgram(sp){
  var first=sp.days[0],action=first?'data-day="'+esc(first.id)+'"':'data-bday="1"';
  return '<div class="plan-empty"><button '+action+' aria-label="'+esc(t("Add a training day"))+'"><img alt="" width="780" height="520" src="'+visualSrc("calendar")+'"></button>'
    +'<h2>'+esc(t("Plan your training"))+'</h2><p>'+esc(t("Choose a program or build your own."))+'</p>'
    +'<button class="btn" data-tplan="programs">'+esc(t("Browse programs"))+'</button>'
    +'<button '+action+'>'+esc(t("Add a training day"))+'</button><button data-timport="1">'+esc(t("Copy in a program"))+'</button></div>';}
/* A subject's panel, where there is one. */
function pnl(x){return x?'<section class="pnl">'+x+'</section>':"";}
function builderBody(sp,id,inline){
  var active=S.activeProgram===id,week=sp.schedule=="week";
  var tr=sp.days.filter(function(d){return d.ex.length;}).length;
  var nEx=sp.days.reduce(function(n,d){return n+d.ex.length;},0);
  var h='';
  /* On the plan page the page's own title and line say what the program is: here only its
     name, to rename, and what it holds. */
  /* The name, to rename, with what it holds under it; beside it, as icons (owner, 3 Nov),
     switching to another program (the Programs tab) and sharing this one. */
  if(inline){
    if(!tr)h+=emptyProgram(sp);
    /* Each subject on its own panel, as Progress's (owner, 26 Dec: "Do the same enhancement
       as the progress page here"): the program and its week, its days, what they cover. */
    h+='<section class="pnl"><div class="bname program-title"><button class="dname" data-renamesplit="'+esc(id)+'" aria-label="'+esc(t("Rename program")+": "+planName(sp.name))+'">'
      +'<h2 class="bname-t">'+esc(planName(sp.name))+'</h2><span class="ico ico-edit" aria-hidden="true"></span></button>'
      +'<span class="bname-s">'+esc(t(tr===1?"{n} training day":"{n} training days").replace("{n}",tr))+' · '+exCount(nEx)+'</span></div>';}
  else h+='<div class="libhero bhero">'+HERO_ART
   +'<span class="shk">'+t(active?"Your training":"Program builder")+'</span>'
   +'<button class="dname" data-renamesplit="'+id+'" aria-label="'+esc(t("Rename program"))+': '+esc(planName(sp.name))+'">'
   +'<h1 class="dhead-t">'+esc(planName(sp.name))+'</h1><span class="ico ico-edit" aria-hidden="true"></span></button>'
   /* What the program holds (owner, 3 Nov: "7 days" beside "3 training days" read as a
      contradiction): its training days and exercises; a rotation says its cycle once. */
   +'<div class="bstats"><span><b>'+tr+'</b>'+t(tr===1?"training day":"training days")+'</span>'
   +'<span><b>'+nEx+'</b>'+t(nEx===1?"exercise":"exercises")+'</span>'
   +(!week&&sp.days.length>tr?'<span><b>'+sp.days.length+'</b>'+t("day cycle")+'</span>':'')+'</div>';
  /* Until anything is in it, the number of days is one tap. */
  if(!tr&&!inline)
    h+='<div class="bcount"><span class="bcount-l">'+t("How many days in the cycle?")+'</span><div class="bcount-c">'
     +[2,3,4,5,6,7].map(function(n){return '<button class="'+(sp.days.length===n?'on':'')+'" data-bdays="'+n+'" aria-pressed="'+(sp.days.length===n)+'">'+n+'</button>';}).join("")
     +'</div></div>';
  /* Making it the one you train on is the point of a program that is ready: up here, not
     under everything it holds. */
  if(!inline&&!active&&tr)h+='<button class="btn dbegin" data-adopt="'+id+'">'+t("Make it active")+'</button>';
  if(!inline)h+='</div>';
  /* A health condition: what the book says for it, and anything in this program that
     does not fit yet, with one tap to make it fit (engine/plan.js conformProgram). */
  if(active&&rulesFor(S.profile)){
    var iss=conformProgram(JSON.parse(JSON.stringify(sp)),S.profile,S.gear,true),fx="";
    if(iss.length){var sw=iss.filter(function(x){return x.from;}),ds=iss.filter(function(x){return x.dose;});
      fx='<div class="cond-fix"><p>'+esc(t("{n} things in this program don't fit yet.").replace("{n}",iss.length))
       +(sw.length?' '+esc(t("To swap:"))+' '+esc(sw.slice(0,3).map(function(x){return exName(x.from);}).join(S.prefs&&S.prefs.lang==="ar"?"، ":", "))+(sw.length>3?'…':'.'):'')
       +(ds.length?' '+esc(t("Sets or reps to adjust: {n}.").replace("{n}",ds.length)):'')+'</p>'
       +'<button class="btn" data-condfix="'+esc(id)+'">'+esc(t("Make it fit"))+'</button></div>';}
    h+=condCard(S.profile,fx);}
  /* The block's phase sets the reps in the workout, not the numbers below (owner, 3 Nov:
     the program showed 8–12 while the workout asked 12–20). Said where the numbers are. */
  var phb=active?phaseNow():null;
  /* Said once a phase (owner, 3 Nov: "I should be able to acknowledge it"): Got it puts
     it away until the next phase (S.phaseSeen, per profile). */
  /* On the plan page it goes to the foot with the block it is about (owner, 3 Nov), so
     the program's reps are then above it. */
  var phNote=phb&&phb.reps&&S.phaseSeen!==phb.n?'<div class="bphase"><p>'+esc(t(inline?"This block is {p}: your workouts use {a}–{b} reps on the lifts, as each phase sets its own. The reps above are the program's, used when training blocks are off in Settings.":"This block is {p}: your workouts use {a}–{b} reps on the lifts, as each phase sets its own. The reps below are the program's, used when training blocks are off in Settings.")
      .replace("{p}",t(phb.name)).replace("{a}",phb.reps.min).replace("{b}",phb.reps.max)).replace(/(\d+)–(\d+)/,'<span class="num" dir="ltr">$1–$2</span>')+'</p><button class="bphase-ok" data-phaseseen="'+phb.n+'">'+esc(t("Got it"))+'</button></div>':'';
  if(!inline)h+=phNote;
  /* The week first, then what it covers, then the days that make it (3.69). A program
     with nothing in it yet starts from its days. */
  var board=inline?'<button class="program-schedule'+(week?' wk':'')+'" data-sheet="planschedule" aria-label="'+esc(t("Edit schedule")+": "+(week?schedLine(sp):t("In rotation")))+'">'+(week?weekDots(sp):'<span class="dsub">'+esc(t("In rotation"))+'</span>')+'<b>'+esc(t("Edit schedule"))+'</b></button>':sp.days.length?schedCard(sp,week,false):"";
  if(inline)h+=board+'</section>';
  var covOn=active&&headOn("coach").filter(function(s){return /^(setup|vol-fit|vol-low)$/.test(s.id);})[0];
  if(tr&&!inline)h+=board+(active&&covOn?covAlert(sp,covOn):covCard(sp,{fix:true}))+(active?cardioPlanCard(sp):'');
  /* Edit (owner, 3 Nov: a ✕ on every row was always one slip away): the same place the
     Reorder link was, now showing both the ✕ that removes a day (with Undo) and the
     grips that move it. Out of it, the list is the plan and nothing else. */
  var pics=dayPicsOf(sp);
  var roD=sp.days.length>0&&V.reorder==="bd:"+sp.id;
  if(!inline)h+='<div class="tsec droutine"><h2 class="tsec-h">'+t("Days")+'</h2>'
   +(sp.days.length?reorderBtn("bd:"+sp.id,roD,true):'')+'</div>';
  if(inline)h+='<section class="pnl"><div class="pglbl"><h2>'+esc(t("Days"))+'</h2></div>';
  h+='<div class="drows'+(inline?" program-days":"")+(roD?' ro ed':'')+'">';
  sp.days.forEach(function(d,i){
    var full=d.ex.length>0;
    if(inline&&!full)return;
    /* A day with nothing in it is a rest day in the cycle: a thin row, not a card. */
    h+='<div class="drow bkday'+(full?'':' blank')+'" data-k="bd:'+d.id+'" data-rowid="'+d.id+'">'
     +(roD?'<button class="drm" data-rmday="'+d.id+'" aria-label="'+esc(t("Remove")+" "+planName(d.name))+'"><i>'+XSVG+'</i></button>':'')
     +'<button class="dmain" data-day="'+d.id+'">'+(inline?"":'<span class="bnum">'+(i+1)+'</span>')
     /* When it is first (its weekday, or its place in the rotation), then its name. */
     +'<span class="dtext">'+(inline?'<span class="day-label">'+esc(week&&(d.wd||[]).length?wdNames(d):t("Day")+' '+(i+1))+(full&&d.goal&&GOALS[d.goal]?' · <span class="dgoal">'+esc(t(GOALS[d.goal].label))+'</span>':'')+'</span>':'')+'<span class="drow-n">'+esc(planName(d.name))+'</span>'
     /* With more than one goal, the goal this day serves (js/engine/plan.js d.goal). */
     +(!inline&&full&&d.goal&&GOALS[d.goal]?'<span class="dgoal">'+esc(t(GOALS[d.goal].label))+'</span>':'')
     /* What it trains, in words beside the figure, then when and how long. */
     +(full&&dayWords(d)?'<span class="drow-m">'+esc(dayWords(d,3))+'</span>':'')
     +'<span class="drow-s">'+(full?(!inline&&week&&(d.wd||[]).length?'<b>'+esc(wdNames(d))+'</b><i class="ddot"></i>':'')
        +'<span><span class="num">'+d.ex.length+'</span> '+t(d.ex.length===1?"exercise":"exercises")+'</span><i class="ddot"></i><span>~<span class="num">'+dayMins(d)+'</span> '+t("min")+'</span>'
        :esc(t("Empty: tap to fill it")))+'</span></span>'
     /* The day's own photo (owner, 25 Dec); the muscles it trains where there is none. */
     +(full?pics[d.id]?dayCover(sp,d,"dayph",false,pics):dayFig(d):'')
     +'<span class="ico ico-chev" aria-hidden="true"></span></button>'
     +(roD?'<button class="dgrip" data-grip="'+d.id+'" aria-label="'+esc(t("Move")+" "+planName(d.name))+'">'+GRIPSVG+'</button>':'')
     +'</div>';});
  h+='</div>';
  if(!inline||tr)h+='<button class="dadd" data-bday="1"><span aria-hidden="true">+</span>'+t("Add day")+'</button>';
  if(inline)h+='</section>';
  if(!tr&&!inline)h+=board;
  if(inline&&tr){
    h+=(covOn?pnl(covAlert(sp,covOn)):'')+'<section class="pnl pnl-l">'+(covOn?'':'<details class="program-detail"><summary>'+esc(t("Muscle coverage"))+'</summary>'+covCard(sp,{fix:true})+'</details>')
     +'<details class="program-detail"><summary>'+esc(t("Cardio"))+'</summary>'+cardioPlanCard(sp)+'</details></section>'+pnl(weekOffer(sp));}
  /* What an imported program came with: its phase and length, and the coach's notes —
     the rules, the reasons, the warnings — kept with it rather than thrown away. */
  /* The goal a program was built for is not a phase: it stood alone at the foot, untranslated. */
  if(sp.meta&&(sp.meta.weeks||sp.meta.phase&&!sp.meta.goal))
    h+='<p class="bmeta">'+esc([sp.meta.phase,sp.meta.weeks?sp.meta.weeks+" "+t("weeks"):""].filter(Boolean).join(" · "))
     +(sp.start&&sp.meta.weeks?' · '+t("week")+' '+Math.min(sp.meta.weeks,Math.max(1,Math.floor((Date.parse(today()+"T00:00:00")-Date.parse(sp.start+"T00:00:00"))/6048e5)+1)):'')+'</p>';
  if(sp.notes&&sp.notes.length)
    h+='<details class="tinotes bnotes"><summary>'+t("Coach's notes")+' <span class="num">'+sp.notes.length+'</span></summary>'
     +sp.notes.map(function(n){return (n.h?'<h3>'+esc(n.h)+'</h3>':'')+(n.t||[]).map(function(l){return '<p>'+esc(l)+'</p>';}).join("");}).join("")
     +'</details>';
  /* On the plan page nothing trails the program but where it is in its training block,
     folded, at the foot (owner, 3 Nov). Switch and share are icons by the name, Workout
     settings the gear at the top, Copy in a program on the Programs tab. */
  if(active&&inline)return h+pnl(phNote+blockCard());
  h+='<div class="dcta">'
   +'<button class="ddel dset" data-covpick="'+esc(id)+'">'+t("Program cover")+'</button>'
   /* To another Bunyan user, as it is (owner, 27 Oct): js/engine/planshare.js. */
   +(sp.days.some(function(d){return d.ex.length;})?'<button class="ddel dset" data-shareplan="p:'+esc(id)+'">'+t("Share my program")+'</button>':'')
   +(active?(inline?'<button class="ddel dset" data-tplan="programs">'+t("Switch program")+'</button>'
             +'<button class="ddel dset" data-sheet="set_training">'+t("Workout settings")+'</button>'
             :'<p class="bactive">✓ '+t("This is your training")+'</p>')
      :(tr?'':'<p class="bnote">'+t("Add exercises to at least one day first.")+'</p>')
       +'<button class="ddel" data-delsplit="'+id+'">'+t("Delete this program")+'</button>')
   +'</div>';
  return h;}

/* ---- a day: the routine, built in place --------------------------------------
   Everything that shapes the day is on this screen: Edit (where Reorder was) shows the
   ✕ that removes a row (with Undo) and the grips that move it; the dashed + under the
   list adds; the title renames. Tapping an exercise opens its sets, reps and rest. Out of
   Edit the list is the workout and nothing else (owner, 3 Nov: no ✕ one slip away). */
var SPARK='<svg class="spark" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm0 -12a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm-7 12a6 6 0 0 1 6 -6a6 6 0 0 1 -6 -6a6 6 0 0 1 -6 6a6 6 0 0 1 6 6z"/></svg>';
var XSVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
var GRIPSVG='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/>'
  +'<circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
function vDay(){
  var d=dayOf(V.dayId);if(!d){V.train="days";return vTrain();}
  var sp=ownerOf(d.id)||split(),live=sp===split();
  var pos=sp.days.indexOf(d)+1;
  var lvl=levelOf(sp.from);
  var h='<div class="dhead mid">'+backArrow()
   +'<button class="dname" data-renameday="'+d.id+'" aria-label="'+esc(t("Rename day"))+': '+esc(planName(d.name))+'">'
   +'<h1 class="dhead-t">'+esc(planName(d.name))+'</h1><span class="ico ico-edit" aria-hidden="true"></span></button><i></i></div>'
   +'<div class="calm cday"><section class="pnl dtop">'
   /* The day's photo, changed with a tap on it (gen.js vCoverPick). */
   +(d.ex.length?'<button class="dayhero" data-covpick="day|'+esc(sp.id)+'|'+esc(d.id)+'" aria-label="'+esc(t("Change the photo"))+'">'+dayCover(sp,d,"",true)+'<i aria-hidden="true">'+glyph("camera")+'</i></button>':'')
   +'<p class="dsub dwords">'+esc(d.ex.length&&dayWords(d)?dayWords(d,4):planName(sp.name)+(pos?' · '+t("Day")+' '+pos:''))+'</p>';
  /* Every figure measured from the day itself. */
  h+='<div class="dstrip">'
   +'<div><b class="num">'+d.ex.length+'</b><small>'+esc(t(d.ex.length===1?"exercise":"exercises"))+'</small></div>'
   +'<div><b class="num">~'+dayMins(d)+'</b><small>'+esc(t("min"))+'</small></div>'
   +(lvl&&!d.ex.every(function(e){return isActivity(e.name);})?'<div><b>'+esc(t(lvl))+'</b><small>'+esc(t("Level"))+'</small></div>':'')
   +'</div>';
  /* Starting it is what the page is opened for: with the figures, not under every exercise.
     A day of a program you are not training on is built here but not started: the workout
     would be filed against the wrong plan. */
  if(d.ex.length&&live)h+=goBtn('data-startday="'+d.id+'"',esc(t("Begin Workout")),"play","dbegin");
  h+='</section><section class="pnl">';
  /* Edit shows each exercise's ✕ and grip; out of it, the list is the workout. */
  var roX=d.ex.length>0&&V.reorder==="dx:"+d.id;
  h+='<div class="tsec droutine"><h2 class="tsec-h">'+t("Exercises")+'</h2>'
   +(d.ex.length?reorderBtn("dx:"+d.id,roX,true):'')+'</div>';
  /* An empty day offers its two ways in (3.69, the reference's Create Routine): the app
     fills it with what the rest of the program is missing, or the person picks. */
  if(!d.ex.length){
    var gp=sp.days.some(function(o){return o.ex.length;})?gaps(sp,d.id).filter(function(x){return x.need>0;}).slice(0,3).map(function(x){return x.m;}):[],gl={};gp.forEach(function(m){gl[m]="p";});
    return h.replace(/<div class="dstrip">[\s\S]*$/,"")+'</section><section class="pnl dfill">'
     +'<span class="pfig" aria-hidden="true">'+bodyView(gl,"f","","","pfig-b")+bodyView(gl,"b","","","pfig-b")+'</span>'
     +'<h2>'+esc(gp.length?t("Your program is short on {m}").replace("{m}",gp.map(function(m){return tm(m).trim().toLowerCase();}).join(S.prefs.lang==="ar"?"، ":", ")):t("What goes in this day?"))+'</h2>'
     +'<button class="btn" data-genday="'+d.id+'">'+SPARK+'<span>'+esc(t("Fill it for me"))+'</span></button>'
     +'<button class="btn g dadd2" data-addex="'+d.id+'">'+esc(t("Pick exercises"))+'</button></section>'
     +'<div class="dcta"><button class="ddel" data-delday="'+d.id+'">'+t("Delete this day")+'</button></div></div>';}
  /* What the workout will ask this week (owner, 21 Dec: the day said 3 × 6–10 and the
     workout 12–20 at tempo 4-2-1-1): the training block's phase sets the reps, sets, rest
     and tempo (engine/blocks.js blockDay, the same call that starts the workout). The
     program's own numbers are what Edit changes and what is used with blocks off. */
  var ahead=live?asStarted(function(){var k=blockNow();return k?{bk:k,bd:blockDay(d.ex),ph:phaseNow()}:null;}):null,
    bk=ahead&&ahead.bk,bd=ahead?ahead.bd:d.ex,phD=ahead&&ahead.ph;
  /* The reps in reserve, said once where every exercise has the same. */
  var rirs=d.ex.map(function(e,i){return isActivity(e.name)||heldFor(e)||e.amrap?null:(bd[i]&&bd[i].name===e.name?bd[i]:e).rir;}).filter(function(x){return x!==null;}),
    rir1=rirs.length&&rirs[0]!=null&&rirs.every(function(x){return x===rirs[0];})?rirs[0]:null;
  if(bk&&d.ex.length){var tmpD=phD&&phD.tempo?(String(phD.tempo).match(/[\dX]-[\dX]-[\dX]-[\dX]/)||[""])[0]:"";
    h+='<p class="dweek">'+esc(t("Block {b} · Week {w} of {n}").replace("{b}",bk.block).replace("{w}",bk.week).replace("{n}",bk.of))
     +(phD?' · '+esc(t(phD.name)):'')+(rir1!=null?' · <span class="nb">'+esc(t("{n} in reserve")).replace("{n}",'<span class="num">'+rir1+'</span>')+'</span>':'')+(tmpD?' · <span class="nb">'+esc(t("tempo {t}")).replace("{t}",'<span class="num" dir="ltr">'+tmpD+'</span>')+'</span>':'')+'</p>';}
  h+='<div class="drows'+(roX?' ro ed':'')+'">';
  d.ex.forEach(function(e,i){
    var gl=groupLabel(d.ex,i),nm=exName(e.name),w=bd[i]&&bd[i].name===e.name?bd[i]:e;
    h+='<div class="drow" data-k="dx:'+e.id+'" data-rowid="'+e.id+'">'
     +(roX?'<button class="drm" data-k="rm" data-rmex="'+e.id+'" aria-label="'+esc(t("Remove")+" "+nm)+'"><i>'+XSVG+'</i></button>':'')
     +'<button class="dmain" data-k="dm" data-editex="'+e.id+'">'
     /* Its picture, as a library row has it, its place in the day on the corner. */
     +'<span class="dpic">'+thumb(e.name,60)+'</span>'
     +'<span class="dtext"><span class="drow-n">'
     +(gl?'<span class="glabel'+(gl==="+"?'':' w')+'">'+esc(gl)+'</span> ':'')+esc(nm)+'</span>'
     +'<span class="drow-s">'+(isActivity(e.name)
        ?(e.min||(actInfo(e.name).grp==="Sports"?60:30))+' '+t("min")+(e.km?' · '+e.km+' km':'')+'<i class="ddot"></i>'+esc(t(intensityOf(e.rpe||6)[1]))
        :'<span class="num">'+esc(doseText(bk&&rir1!=null?Object.assign({},w,{rir:null}):w))+'</span><i class="ddot"></i><span class="num">'+(w.rest||0)+'</span>'+(t("s")==="s"?"s":" "+esc(t("s"))))
     +'<i class="ddot"></i>'+esc(tm(muscleOfEntry(e)))+'</span>'
     /* What the plan says about it, and the weeks it belongs to. */
     +(e.note?'<small class="drow-note">'+esc(e.note)+'</small>':'')
     +(e.wk?'<small class="drow-wk">'+esc(weeksText(e.wk))+'</small>':'')
     +'</span></button>'
     +(roX?'<button class="dgrip" data-k="gr" data-grip="'+e.id+'" aria-label="'+esc(t("Move")+" "+nm)
       +'" aria-describedby="dgriphelp">'+GRIPSVG+'</button>':'')
     +'</div>';});
  h+='</div>';
  if(roX)h+='<span id="dgriphelp" class="sr">'+t("Drag, or use the arrow keys, to move it up or down.")+'</span>';
  if(d.notes&&d.notes.length)
    h+='<details class="daynotes"><summary>'+t("Session notes")+'</summary>'
     +d.notes.map(function(l){return '<p>'+esc(l)+'</p>';}).join("")+'</details>';
  h+='<div class="dadd-r"><button class="dadd" data-addex="'+d.id+'"><span aria-hidden="true">+</span>'+t("Add exercise")+'</button>'
   +'<button class="dadd dadd-g" data-genday="'+d.id+'" aria-label="'+esc(t("Suggest exercises for this day"))+'">'+SPARK+'<span>'+esc(t("Suggest"))+'</span></button></div></section>';
  h+='<div class="dcta"><button class="ddel" data-delday="'+d.id+'">'+t("Delete this day")+'</button></div>';
  return h+'</div>';}

export {dayCover, dayPicSrc, restPic, libCover, programCover, setOwnCover, programOptions, scheduleEditor, builderBody, exHay, programsPage, trainSub, vTrain, wdName, weekOffer};
