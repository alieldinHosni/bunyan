/* Bunyan — training plans
   Planning training: the week and its days on Train, lighter weeks, programs and
   templates, the builder and its days, the exercise library and its sheets, a coach's
   program brought in, supersets, favourites and equipment. */
import {foldBox, heartPop} from "../motion.js";
import {noteSetup} from "../../engine/solve.js";
import * as W from "../workout.js";
import {ITEMS, kindsOf, kitFrom} from "../../data/gearart.js";
import {EQUIP, exIdOf, LIB, exerciseLibraryReady, loadExDB} from "../../data/exercises.js";
import {day, ex} from "../../data/splits.js";
import {addDaysISO} from "../../engine/dayplan.js";
import {spreadWd, suggestWd, weekDates, weekOrder, weekStartOf} from "../../engine/schedule.js";
import {missedNow} from "../../engine/missed.js";
import {dayOptions} from "../../engine/recovery.js";
import {placeCardio, avoids, conformProgram, doseFor, generatePlan, limitsOf, rebalance} from "../../engine/plan.js";
import {cardioDraft} from "../cardioplan.js";
import {restartAfter, restartBlock} from "../../engine/blocks.js";
import {t, tm} from "../../i18n/dict.js";
import {exName, planName} from "../../i18n/exnames.js";
import {addProgram, allSplits, CUR, dayOf, editSplit, makeProgram, S, saveDB, split} from "../../state.js";
import {COVER_SHAPE, coverOk, DAY_SHAPE} from "../../data/gearart.js";
import {coverPid, delPhoto, putPhoto} from "../../photostore.js";
import {clearCrop, cropTo} from "../avcrop.js";
import {setOwnCover} from "../views/train.js";
import {toKg} from "../../units.js";
import {dfmt, num, r1, today, uid} from "../../util.js";
import {ACT, addExercise, askConfirm, askText, closeSheet, openSheet, startGenerated, val} from "../actions.js";
import {genNow, genStart} from "../gen.js";
import {kitNow} from "../../engine/generate.js";
import {evenSays, rebase} from "../../engine/drift.js";
import {grow} from "../more.js";
import {goBack, pushNav} from "../nav.js";
import {setPeek} from "../datebar.js";
import {render} from "../render.js";
import {tap, toast, V} from "../view.js";
import {groupRun} from "../views/session.js";
import {newNames, programFromDraft} from "../views/timport.js";
import {applyExReconcile, builderId, editedEx, fixLogsNow, isShared, pcAfter, readPlan, readTraining, requestCloseSheet, setDbLoad, setExField, tidyGroups, toPlan, topOfResults} from "./common.js";
import {has, key, NEXT, on} from "./registry.js";

/* Moving a program to weekdays: the empty "Rest" days that spaced out a rotation
   mean nothing once any unpinned weekday is a rest day, so they go, and each training
   day is pinned to the weekday it is usually trained on. */
function toWeekdays(sp){
  if(sp.days.some(function(d){return d.ex.length;}))sp.days=sp.days.filter(function(d){return d.ex.length;});
  if(!sp.days.some(function(d){return (d.wd||[]).length;})){
    var sg=suggestWd(sp);sp.days.forEach(function(d){d.wd=sg[d.id]||[];});}}
function removeDayEx(id){
  var d=dayOf(V.dayId);if(!d)return;
  var i=d.ex.findIndex(function(x){return x.id===id;});if(i<0)return;
  var before=d.ex.map(function(x){return Object.assign({},x);});
  var gone=d.ex.splice(i,1)[0];tidyGroups(d.ex);saveDB();render();
  toast(exName(gone.name)+" "+t("removed."),function(){
    var d2=dayOf(d.id);if(!d2)return;d2.ex=before;saveDB();render();});}
/* The open exercise editor's fields into its working copy (V.sd.e). */
function tieRead(){
  var e=V.sd&&V.sd.e;if(!e)return;
  var g=function(k){var el=document.getElementById("tie_"+k);return el?String(el.value).trim():null;};
  var n=function(k){var v=g(k);return v===null||v===""?null:num(v);};
  if(n("sets")!=null)e.sets=Math.max(1,Math.min(12,Math.round(n("sets"))));
  if(n("rest")!=null)e.rest=Math.max(0,Math.min(900,Math.round(n("rest"))));
  if(n("lo")!=null)e.lo=Math.max(0,Math.round(n("lo")));
  if(n("hi")!=null)e.hi=Math.max(e.lo||0,Math.round(n("hi")));
  if(n("min")!=null)e.min=Math.max(1,Math.round(n("min")));
  var w=g("w0");
  if(w!==null){if(w===""||!(num(w)>0))delete e.w0;else e.w0=r1(toKg(num(w)));}
  if(g("wk0")!==null){var a=n("wk0"),b=n("wk1");
    if(a>0)e.wk=[Math.round(a),b>=a?Math.round(b):99];else delete e.wk;}
  var nt=g("note");if(nt!==null)e.note=nt;
  e.check=false;}
/* The draft becomes a program, the active one, with Undo. Names the library does not
   know join it as the lifter's own exercises, as the plan wrote them. */
function useDraft(){
  var tp=V.tp;if(!tp||!tp.days.length)return;
  var added=newNames(tp);
  added.forEach(function(x){LIB.push([x.n,x.m,"Other",0]);(S.myEx=S.myEx||[]).push({id:"u_"+uid(),n:x.n,m:x.m});});
  var p=makeProgram(programFromDraft(tp,today())),before=S.activeProgram;
  addProgram(p,true);saveDB();
  V.tp=null;V.titext="";
  toPlan("train","program");
  toast(t("{name} is your program now.").replace("{name}",p.name),function(){
    S.programs=(S.programs||[]).filter(function(q){return q.id!==p.id;});
    if(before)S.activeProgram=before;saveDB();render();});
  pcAfter();}

/* Missed days dealt with, and carried lifts, kept only while they mean anything: from the
   start of this week on. */
function missMark(date){
  var ws=weekDates(today())[0],keep=function(o){Object.keys(o).forEach(function(k){if(k<ws)delete o[k];});return o;};
  S.missedDone=keep(S.missedDone||{});S.missedDone[date]=1;
  if(S.dayAdd){S.dayAdd=keep(S.dayAdd);Object.keys(S.dayAdd).forEach(function(k){if(k<today())delete S.dayAdd[k];});}}
function missApply(kind,adj){
  var r=missedNow();if(!r)return;
  /* From Adjust the week: the same two moves, built with the rules bent. */
  if(adj){var A=r.adjust;if(!A||!A[kind])return;
    r=Object.assign({},r,kind==="move"?{to:A.move.to}:{adds:A.fold.adds});closeSheet();}
  else if(r.kind!==kind)return;
  var snap=JSON.parse(JSON.stringify({sw:S.daySwap||{},add:S.dayAdd||{},done:S.missedDone||{}})),p=S.profile||{},msg="";
  if(kind==="move"){S.daySwap=S.daySwap||{};S.daySwap[r.to]=r.missed.dayId;
    msg=t("{a} moved to {d}.").replace("{a}",planName(r.missed.name)).replace("{d}",dfmt(new Date(r.to+"T00:00:00"),{weekday:"long"}));}
  else if(kind==="fold"){S.dayAdd=S.dayAdd||{};
    r.adds.forEach(function(a){var e=doseFor(a.name,p);
      (S.dayAdd[a.date]=S.dayAdd[a.date]||[]).push({dayId:a.dayId,name:a.name,sets:a.sets,lo:e.lo,hi:e.hi,rest:e.rest,rir:e.rir,from:r.missed.date});});
    msg=t(r.adds.length===1?"Added to the day left.":"Added to the days left.");}
  missMark(r.missed.date);saveDB();tap("ok");render();
  toast(msg,function(){S.daySwap=snap.sw;S.dayAdd=snap.add;S.missedDone=snap.done;saveDB();render();});}

/* What this module answers. app.js calls register() once, at boot, in the order
   the branches are tried in (see registry.js). */
/* The copy-in sheet over My program. From the draft's own page, back to the plan page
   first: Back goes through the browser's history (nav.js), so the sheet opens once it
   has landed, or it would be closed by the landing. */
function copyInSheet(){
  if(!(V.tab==="train"&&V.train==="import")){openSheet("timport");return;}
  var done=false,on2=function(){go();},go=function(){if(done)return;done=true;window.removeEventListener("popstate",on2);setTimeout(function(){openSheet("timport");},0);};
  window.addEventListener("popstate",on2);
  goBack();setTimeout(go,700);}
/* A lighter week ended today; a block's ending starts the next block. */
function endDeload(){
  var dl=S.deload=S.deload||{};
  if(dl.until&&today()<=dl.until)dl.until=addDaysISO(today(),-1);
  if(S.block){restartBlock(today());toast(t("A new training block starts today."));}}
ACT.deloadend=function(){endDeload();saveDB();render();};
function register(){
  /* A lighter week: started, put off for a week, or ended early. With training blocks
     running, the next block starts after it: the day after an unplanned one ends, or
     today when either kind is ended early. */
  key("travel",function(D){if(D.travel==="end"){delete S.travel;saveDB();render();toast(t("Travel mode is off. Welcome back."));}return;});
  key("deload",function(D){
    var dl=S.deload=S.deload||{};
    if(D.deload==="start"){dl.until=addDaysISO(today(),6);dl.last=today();delete dl.snooze;
      if(S.block)restartAfter(dl.until);
      toast(t("Lighter week on. Your next workouts have fewer sets and lighter suggestions."));}
    else if(D.deload==="later"){dl.snooze=addDaysISO(today(),7);}
    /* The Today card's End it asks first: a lighter week ended by a stray tap cannot be had back. */
    else if(D.deload==="endask"){askConfirm({title:t("End the lighter week?"),body:t("Your next workouts go back to the full plan."),
      cta:t("End it"),act:"deloadend",cancel:t("Keep it")});return;}
    else if(D.deload==="end")endDeload();
    saveDB();render();return;});
  key("clearexq",function(){V.exq="";render();topOfResults();var qq=document.getElementById("exq");if(qq)qq.focus();return;});
  /* My program brought into line with a health condition (views/train.js builderBody). */
  key("condfix",function(D){var sp=editSplit(D.condfix);if(!sp)return;
    var before=JSON.parse(JSON.stringify(sp.days)),ch=conformProgram(sp,S.profile,S.gear,false);
    saveDB();render();
    toast(t("Fitted to your health: {n} changes.").replace("{n}",ch.length),function(){sp.days=before;saveDB();render();});return;});
  /* Cardio zones (sheets.js zones): the heart rates from the talk test, per profile. */
  key("zones",function(){openSheet("zones");return;});
  has("cardio3",function(D){S.profile.cardio3=D.cardio3==="1";saveDB();render();return;});
  has("cardio4",function(D){S.profile.cardio4=D.cardio4==="1";saveDB();render();return;});
  key("zsave",function(D){var p=S.profile;
    if(D.zsave==="clear"){delete p.vt1;delete p.vt2;}
    else{var a=Math.round(num(val("z_vt1"))),b=Math.round(num(val("z_vt2")));
      if(a&&(a<60||a>230)){toast(t("A heart rate between 60 and 230, please."));return;}
      if(b&&a&&b<=a){toast(t("VT2 is higher than VT1."));return;}
      if(a)p.vt1=a;else delete p.vt1;if(b)p.vt2=b;else delete p.vt2;}
    saveDB();openSheet("acts");return;});
  /* Stabilisation skipped, or the book's order back (views/train.js blockCard). */
  has("skipstab",function(D){var was=!!S.profile.skipStab;S.profile.skipStab=D.skipstab==="1";saveDB();render();
    toast(t(S.profile.skipStab?"Stabilisation skipped: the next phases follow your goal.":"Stabilisation is back in your blocks."),function(){S.profile.skipStab=was;saveDB();render();});return;});
  /* A folding card's arrow (views/train.js blockCard, sheets.js recoveryList): only that
     card opens or closes, and the choice is kept while the app is open (V.fold). */
  key("fold",function(D,el){var box=el.closest(".fold");if(!box)return;
    var open=!box.classList.contains("open");
    foldBox(box,function(){return box.querySelector(":scope>.fold-body");},function(){box.classList.toggle("open",open);});el.setAttribute("aria-expanded",String(open));
    V.fold=V.fold||{};V.fold[D.fold]=open;tap("light");return;});
  /* My program's phase note put away until the next phase (views/train.js). */
  key("phaseseen",function(D,el){S.phaseSeen=+D.phaseseen;saveDB();var n=el.closest(".bphase");if(n)n.remove();return;});
  key("swapday",function(D){openSheet("swapday",{date:D.swapday});return;});
  /* The coach's offer on a day due (views/train.js recoCard): the fresher day, or the
     planned one kept. Either is a decision, kept as the day's swap so it is not asked again. */
  key("recoswap",function(D){var dt=D.recodate;if(!dt)return;S.daySwap=S.daySwap||{};
    Object.keys(S.daySwap).forEach(function(k){if(k<today())delete S.daySwap[k];});
    S.daySwap[dt]=D.recoswap;saveDB();tap("ok");render();return;});
  /* A missed day (views/train.js missedCard): moved to the free day, its key lifts carried
     onto the days left, or let go; each marks it dealt with, and has Undo. */
  /* The week rail (views/train.js weekRail): a day shown below, a week either side, back
     to today, the month opened inside the card and folded back. */
  key("wkday",function(D,el){
    /* The chosen day tapped again: its details unfold in the card, or fold away. Only
       classes change; nothing is drawn again. */
    if(D.wkday===(V.tdate||today())&&el.classList.contains("sel")){setPeek(!V.wkPeek);return;}
    V.tdate=D.wkday===today()?null:D.wkday;V.twkBase=null;V.wkDir=0;render();return;});
  key("wkpage",function(D){var n=+D.wkpage,ws=V.twkBase||weekStartOf(V.tdate||today());
    V.twkBase=addDaysISO(ws,7*n);if(V.twkBase===weekStartOf(today())&&!V.tdate)V.twkBase=null;V.wkDir=n;render();return;});
  key("wktoday",function(){V.tdate=null;V.twkBase=null;V.tcal=false;V.wkDir=0;V.wkPeek=false;render();return;});
  key("wkopen",function(){V.tcal=!V.tcal;
    /* The month of the day chosen, or of the middle of the week shown when paged away. */
    var sel=V.tdate||today(),ws=V.twkBase||weekStartOf(sel),on=sel>=ws&&sel<=addDaysISO(ws,6)?sel:addDaysISO(ws,3),
      a=new Date(on+"T00:00:00"),b=new Date();
    V.cal=(a.getFullYear()-b.getFullYear())*12+a.getMonth()-b.getMonth();render();return;});
  key("missdo",function(D){missApply(D.missdo);return;});
  key("missadj",function(D){if(D.missadj==="open"){if(missedNow())openSheet("missadj");return;}missApply(D.missadj,true);return;});
  key("missok",function(){var r=missedNow();if(!r)return;
    var before=JSON.parse(JSON.stringify(S.missedDone||{}));missMark(r.missed.date);saveDB();render();
    toast(t("Skipped. The plan carries on."),function(){S.missedDone=before;saveDB();render();});return;});
  on(function(D){return D.swapto!==undefined&&V.sheet==="swapday";},function(D){
    var swd=V.sd.date;
    /* A day that comes too soon for the muscles it trains asks first, and says why. */
    if(D.swapto&&D.swapto!=="rest"){var opt=null;try{opt=dayOptions(split(),swd);}catch(e){opt=null;}
      var o=opt&&opt.days.filter(function(x){return x.id===D.swapto;})[0];
      if(o&&!o.ok){
        var why=o.tired.length?t("{m} still need rest: give the same muscles at least a day between sessions, and up to 72 hours after jumps.").replace("{m}",o.tired.slice(0,3).map(function(m){return tm(m).trim();}).join(", "))
          :t("It trains the same muscles as {x} the day after, so that one would come too soon.").replace("{x}",planName(o.next.name));
        askConfirm({title:t("Train {x} anyway?").replace("{x}",planName(o.name)),body:why,cta:t("Train it anyway"),act:"swapforce",data:{date:swd,id:D.swapto},
          mid:t("Pick another"),midact:"swappick"});
        return;}}
    setSwap(swd,D.swapto);return;});
  ACT.swapforce=function(v,d){if(d)setSwap(d.date,d.id);};
  ACT.swappick=function(v,d){if(d)openSheet("swapday",{date:d.date});};
  function setSwap(swd,to){S.daySwap=S.daySwap||{};
    /* Old swaps are dropped as they pass; only dates still ahead mean anything. */
    Object.keys(S.daySwap).forEach(function(k){if(k<today())delete S.daySwap[k];});
    if(to)S.daySwap[swd]=to;else delete S.daySwap[swd];
    saveDB();closeSheet();toast(t("Workout changed"));}
  /* From the My Training sheet, a day or the programs list replaces the sheet. */
  on(function(D){return (D.train||D.day)&&V.sheet;},function(){V.sheet=null;V.sd=null;return NEXT;});
  /* Put back, on Favourites' Left out list: off the list, and only its row goes. */
  key("unskip",function(D,el){
    var k=S.skip||[],i=k.indexOf(D.unskip);if(i<0)return;
    k.splice(i,1);saveDB();
    var row=el&&el.closest&&el.closest("[data-skiprow]");if(row)row.remove();
    if(!k.length&&typeof document!=="undefined"){var sec=document.getElementById("leftout"),nx=sec&&sec.nextElementSibling,ls=nx&&nx.nextElementSibling;
      if(ls&&ls.matches("[data-leftout]"))ls.remove();if(nx&&nx.matches("p.sub"))nx.remove();if(sec)sec.remove();}
    toast(t("{ex} put back. New plans can choose it again.").replace("{ex}",exName(D.unskip)));return;});
  /* The Today card's food line: Food, and that line not shown on Training again today. */
  key("train",function(D){if(V.sheet)closeSheet();pushNav();V.tab="train";V.train=D.train;render();window.scrollTo(0,0);return;});
  key("day",function(D){if(V.sheet==="planschedule")closeSheet();pushNav();V.dayId=D.day;V.train="day";render();return;});
  /* A template asks whether to start on it now (the default) or only add your copy
     to My programs; one of yours asks only whether to switch. */
  key("adopt",function(D){
    var own=editSplit(D.adopt),pre=own||allSplits().filter(function(x){return x.id===D.adopt;})[0];
    if(!pre)return;
    if(own)askConfirm({title:t("Switch to")+" "+pre.name+"?",
      body:t("It becomes the program you train on. Your other programs and every logged session are kept."),
      cta:t("Make it active"),act:"adopt",data:D.adopt});
    else askConfirm({title:t("Use")+" "+pre.name+"?",
      body:t("You get your own copy to change as you like. Every session you have already logged is kept."),
      cta:t("Use it now"),act:"adopt",data:D.adopt,alt:t("Just add it to My programs"),altact:"addprog"});
    return;});
  key("preview",function(D){pushNav();V.tab="train";V.previewId=D.preview;V.train="preview";render();window.scrollTo(0,0);return;});
  key("editsplit",function(D){pushNav();V.tab="train";V.previewId=D.editsplit;V.train="builder";render();window.scrollTo(0,0);return;});
  key("renamesplit",function(D){var rs=editSplit(D.renamesplit);if(!rs)return;
    askText({title:t("Rename program"),value:planName(rs.name),act:"renamesplit",data:D.renamesplit});return;});
  has("bday",function(){var bs=editSplit(builderId());if(!bs)return;
    var nd0=day(t("Day")+" "+(bs.days.length+1),[]);nd0.wd=[];
    /* By weekday, a new day takes the first weekday no other day has. */
    if(bs.schedule==="week"){var used={};bs.days.forEach(function(d){(d.wd||[]).forEach(function(w){used[w]=1;});});
      var fw=spreadWd(bs.days.length+1).concat(weekOrder()).filter(function(w){return !used[w];})[0];if(fw)nd0.wd=[fw];}
    bs.days.push(nd0);saveDB();
    /* Straight into the new day, to fill it: a blank row at the foot of the list said nothing. */
    pushNav();V.dayId=nd0.id;V.train="day";render();window.scrollTo(0,0);return;});
  key("bdays",function(D){var bn=editSplit(builderId());if(!bn)return;var want=+D.bdays;
    while(bn.days.length<want){var nd1=day(t("Day")+" "+(bn.days.length+1),[]);nd1.wd=[];bn.days.push(nd1);}
    while(bn.days.length>want&&!bn.days[bn.days.length-1].ex.length)bn.days.pop();
    if(bn.schedule==="week"){var sp1=spreadWd(bn.days.length);bn.days.forEach(function(d,i){d.wd=sp1[i]?[sp1[i]]:[];});}
    saveDB();render();return;});
  /* Weekdays or rotation. Moving to weekdays pins each training day to the weekday it
     is usually trained on (or an even spread); moving back keeps the order. */
  key("sched",function(D){var sc=editSplit(builderId());if(!sc||sc.schedule===D.sched)return;
    V.wdPick=null;sc.schedule=D.sched==="week"?"week":"cycle";
    if(sc.schedule==="week"){toWeekdays(sc);}
    saveDB();render();
    toast(t(sc.schedule==="week"?"Scheduled by weekday.":"Scheduled in rotation: the next day comes up whenever you train."));return;});
  /* A weekday is one day's at a time: pinning it here takes it from any other day. */
  key("wd",function(D){var pw=D.wd.split("|"),ws=editSplit(builderId()),wday=ws&&ws.days.filter(function(d){return d.id===pw[0];})[0];
    if(!wday)return;var wn=+pw[1];
    /* A weekday another day has is shared, not taken from it (owner, 27 Oct): two days on
       one weekday are two sessions that day, in the program's order. */
    if((wday.wd||[]).indexOf(wn)>=0)wday.wd=wday.wd.filter(function(x){return x!==wn;});
    else wday.wd=(wday.wd||[]).concat(wn).sort();
    saveDB();render();return;});
  key("wdoffer",function(D){var wo=split();S.wdOffered=true;
    if(D.wdoffer==="yes"){wo.schedule="week";toWeekdays(wo);
      toast(t("Now by weekday. Change the days any time in the program."));}
    saveDB();render();return;});
  /* A day's ✕ in the builder: gone at once, with Undo, like an exercise's. */
  key("rmday",function(D){var rd=editSplit(builderId());if(!rd)return;
    var ri=rd.days.findIndex(function(x){return x.id===D.rmday;});if(ri<0)return;
    var rgone=rd.days.splice(ri,1)[0];saveDB();render();
    toast(rgone.name+" "+t("removed."),function(){var r2=editSplit(builderId())||rd;r2.days.splice(Math.min(ri,r2.days.length),0,rgone);saveDB();render();});
    return;});
  key("newsplit",function(){openSheet("newprog",{n:"",days:Math.max(2,Math.min(6,+((S.profile||{}).days)||3))});return;});
  /* A program's cover (gen.js vCoverPick): for the one being made, or one of theirs. */
  function setCover(c){var d=V.sd||{};
    if(d.np){clearCrop();if(c)d.np.cover=c;else delete d.np.cover;openSheet("newprog",d.np);return;}
    var sp=editSplit(d.id);if(!sp)return;
    /* A day's photo, or the program's cover: the same choice on another thing. */
    var on=d.day?sp.days.filter(function(x){return x.id===d.day;})[0]:sp,k=d.day?"pic":"cover";if(!on)return;
    var was=on[k];if(c)on[k]=c;else delete on[k];
    /* Their last photo goes with it, unless another program or day wears it. */
    if(/^own:/.test(was||"")&&was!==c&&!S.programs.some(function(p){return p.cover===was||p.days.some(function(x){return x.pic===was;});}))delPhoto(coverPid(CUR),was.slice(4),function(){});
    saveDB();closeSheet();toast(t(d.day?"Photo changed.":"Program cover changed."));}
  key("covpick",function(D){
    if(D.covpick.indexOf("day|")===0){var a=D.covpick.split("|");openSheet("covpick",{id:a[1],day:a[2]});return;}
    if(D.covpick!=="new"){openSheet("covpick",{id:D.covpick});return;}
    var f=document.getElementById("np_n");if(f&&V.sd)V.sd.n=f.value;openSheet("covpick",{np:V.sd});return;});
  key("cover",function(D){setCover(D.cover==="auto"?null:coverOk(D.cover.indexOf(":")>0?D.cover:"lib:"+D.cover));return;});
  key("cvcancel",function(){clearCrop();render();return;});
  key("cvsave",function(){var u=cropTo(1080),b=null;
    if(u)try{var bin=atob(u.split(",")[1]),a=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);b=new Blob([a],{type:"image/jpeg"});}catch(e){}
    var no=function(){toast(t("That photo could not be used. Try another."));};
    if(!b)return no();
    var id=uid();putPhoto(coverPid(CUR),{id:id,t:Date.now(),w:1080,h:Math.round(1080/((V.sd||{}).day?DAY_SHAPE:COVER_SHAPE)),b:b},function(ok){
      if(!ok)return no();
      setOwnCover(id,b);setCover("own:"+id);});return;});
  key("npdays",function(D){if(!V.sd)return;var f=document.getElementById("np_n");if(f)V.sd.n=f.value;V.sd.days=+D.npdays;render();return;});
  key("npgo",function(D){var d=V.sd;if(!d)return;var f=document.getElementById("np_n"),n=String(f?f.value:d.n||"").trim();
    if(!n)n=t(D.npgo==="fill"?"{n}-day program":"My program").replace("{n}",d.days);
    if(D.npgo==="empty"){closeSheet();ACT.newsplit(n,d.days,d.cover);return;}
    /* Built by the plan builder for that many days. Their usual weekdays are kept when they
       are as many; otherwise the days are spread through the week. */
    var p=Object.assign({},S.profile,{days:d.days}),w=(S.profile||{}).wd||[];if(w.length!==d.days)p.wd=[];
    var sp=generatePlan(null,p);sp.name=n;sp.from=null;if(d.cover)sp.cover=d.cover;
    (S.programs=S.programs||[]).push(sp);saveDB();closeSheet();
    pushNav();V.tab="train";V.previewId=sp.id;V.train="builder";render();window.scrollTo(0,0);return;});
  key("addday",function(){
    askText({title:t("Add a day"),ph:t("For example, Chest & Triceps"),
      cta:t("Add"),act:"addday"});return;});
  key("renameday",function(D){
    var d0=dayOf(D.renameday);if(!d0)return;
    askText({title:t("Rename day"),value:planName(d0.name),
      act:"renameday",data:D.renameday});return;});
  key("delday",function(D){
    var dD=dayOf(D.delday);
    askConfirm({title:t("Delete")+" "+(dD?dD.name:t("this day"))+"?",icon:"trash",
      body:t("The day is removed from your program. Sessions you already logged are kept."),
      cta:t("Delete the day"),act:"delday",data:D.delday});return;});
  /* Opening to add starts from the whole library. The two replace entries below set
     the filters to the exercise being replaced, and without this reset the next add
     inherited them — it always had, but it used to inherit "All", so it never showed. */
  key("addex",function(D){V.dayId=D.addex;V.exm="All";V.exe="All";V.exq="";openSheet("exercise",{});return;});
  key("editex",function(D){openSheet("editex",{id:D.editex});return;});
  /* The marker at the end of a long list, if it is ever tapped before it is seen. */
  key("more",function(D){grow(D.more,+D.step||40);render();return;});
  key("exkind",function(D){V.exkind=D.exkind;render();topOfResults();return;});
  key("exrole",function(D){V.exrole=D.exrole;render();topOfResults();return;});
  key("exretry",function(){var state=S;loadExDB(function(){if(S===state&&exerciseLibraryReady()){applyExReconcile();fixLogsNow(true);}render();});return;});
  key("clearexfilters",function(){V.exrole="primary";V.exkind="All";V.exm="All";V.exe="All";V.exd=null;V.exw="all";V.exq="";V.exeOpen=false;render();topOfResults();return;});
  /* What was typed, in the whole library. */
  key("exall",function(){V.exrole="primary";V.exkind="All";V.exm="All";V.exe="All";V.exd=null;V.exw="all";V.exeOpen=false;render();topOfResults();return;});
  key("exw",function(D){V.exw=D.exw;render();topOfResults();return;});
  key("exm",function(D){V.exm=D.exm;if(!V.sheet&&V.exm==="All")V.exrole="primary";render();topOfResults();return;});
  key("exe",function(D){V.exe=D.exe;V.exeOpen=false;render();topOfResults();return;});
  /* The equipment tray opens in place under its button; the grid or list view is kept
     with the profile's settings (3.66). */
  key("exeopen",function(){V.exeOpen=!V.exeOpen;render();return;});
  key("exgrid",function(){S.prefs.exgrid=S.prefs.exgrid===false;saveDB();render();return;});
  key("cleardiff",function(){V.exd=null;render();return;});
  /* Their panel opens and closes over them, as every other fold does (5.18). */
  function howFold(el,k,sel){var box=el.closest(".exd-how");
    if(box)foldBox(box,function(){return box.querySelector(sel);},function(){V[k]=!V[k];render();});else{V[k]=!V[k];render();}}
  key("exsteps",function(D,el){howFold(el,"exsteps",".exd-steps");return;});
  key("exmiss",function(D,el){howFold(el,"exmiss",".exd-miss");return;});
  key("showall",function(){V.showAll=!V.showAll;render();return;});
  /* The exercise's YouTube link is a plain link; offline it says so rather than opening an error. */
  document.addEventListener("click",function(ev){var a=ev.target&&ev.target.closest&&ev.target.closest("a[data-yt]");
    if(a&&navigator.onLine===false){ev.preventDefault();toast(t("You're offline. YouTube needs the internet."));}},true);
  key("bwsplit",function(){pushNav();V.tab="train";V.train="bodyweight";render();return;});
  /* Bodyweight shortcuts start a fresh browse, not a hidden intersection with the previous library visit. */
  key("bwcat",function(D){pushNav();V.tab="train";V.exm=D.bwcat==="All"?"All":D.bwcat;V.exe="Bodyweight";V.exkind="All";V.exrole="primary";V.exq="";V.exd=null;V.exw="all";V.exeOpen=false;
    V.train="library";window.scrollTo(0,0);render();return;});
  key("bwdiff",function(D){pushNav();V.tab="train";V.exd=D.bwdiff;V.exe="Bodyweight";V.exkind="All";V.exrole="primary";V.exm="All";V.exq="";V.exw="all";V.exeOpen=false;V.train="library";window.scrollTo(0,0);render();return;});
  /* The exercise page's tabs: About, History, Progress. */
  key("exdtab",function(D){V.exdTab=D.exdtab;render();return;});
  key("exdetail",function(D){var nm5=D.exdetail;V.exsteps=false;V.exmiss=false;V.exdTab="about";
    /* Opened from inside the sheet (a similar exercise): remember the trail, so back
       returns to the exercise this one was reached from instead of closing. */
    var trail=(V.sheet==="exdetail"&&V.sd&&V.sd.name&&V.sd.name!==nm5)
      ?((V.sd.prev||[]).concat(V.sd.name)).slice(-8):null;
    /* From the finish page's cool-down (a stretch's how-to, WP-4), back closes the sheet
       and the finish page is underneath again. */
    var ret5=!V.sheet&&V.tab==="train"&&V.train==="finish"?{close:true}:V.sheet==="gen"?{s:"gen",d:V.sd}:V.sheet==="exdetail"&&V.sd&&V.sd.ret||null;
    var o={name:nm5};if(trail)o.prev=trail;if(ret5)o.ret=ret5;if(D.tempo)o.tempo=D.tempo;openSheet("exdetail",o);return;});
  has("exback",function(){
    var tr=(V.sd&&V.sd.prev||[]).slice(),rt=V.sd&&V.sd.ret;
    if(!tr.length){if(rt&&!rt.close){openSheet(rt.s,rt.d);var lb=document.querySelector("#sheet .srch-body");if(lb&&rt.y)lb.scrollTop=rt.y;return;}requestCloseSheet();return;}
    var back5=tr.pop();V.exsteps=false;V.exmiss=false;
    var o5={name:back5};if(tr.length)o5.prev=tr;if(rt)o5.ret=rt;
    openSheet("exdetail",o5);return;});
  /* Reachable again, from the picker's empty state. It was orphaned when the picker
     was rewritten to read exercises.json: the handler survived, the button did not.
     Custom entries have no illustration, which thumb() already renders gracefully. */
  /* Your own exercise (3.67): one sheet, js/ui/newex.js. Starts from what was searched
     for and the muscle filtered to. Each choice redraws the sheet, which is patched in
     place; the name field is read as it is typed and never redrawn. */
  var OWNM=/^(Chest|Back|Shoulders|Biceps|Triceps|Forearms|Quads|Hamstrings|Glutes|Adductors|Calves|Core|Neck)$/;
  key("customex",function(){
    openSheet("newex",{n:V.exq||"",k:"strength",e:"",m:OWNM.test(V.exm)?V.exm:"",x:[],from:V.sd});return;});
  /* A quick workout (3.68, js/ui/gen.js): its choices redraw the sheet in place. */
  key("gen",function(){openSheet("gen",genStart());return;});
  key("genday",function(D){V.dayId=D.genday;openSheet("gen",genStart(D.genday));return;});
  function gen(f){return function(D){if(!V.sd||V.sheet!=="gen")return;f(V.sd,D);render();};}
  key("genmins",gen(function(d,D){d.mins=+D.genmins;d.list=null;}));
  key("genfocus",gen(function(d,D){d.focus=D.genfocus;d.ms=null;d.addm=false;d.list=null;}));
  key("genagain",gen(function(d){d.seed=(d.seed||1)+1;d.skip={};d.list=null;}));
  key("genswap",gen(function(d,D){d.skip=d.skip||{};if(!d.list)d.list=genNow().plan.map(function(x){return x.name;});
    d.list=genNow(D.genswap).plan.map(function(x){return x.name;});}));
  key("genopts",gen(function(d){d.opts=!d.opts;}));
  key("genkit",gen(function(d){d.kit=!d.kit;}));
  /* A kind of kit on or off for this workout only; the profile's equipment is left alone. */
  key("gengear",gen(function(d,D){var g=(kitNow(d)||[]).slice();if(!g.length)g=EQUIP.slice();
    var i=g.indexOf(D.gengear);if(i>=0)g.splice(i,1);else g.push(D.gengear);if(g.indexOf("Bodyweight")<0)g.unshift("Bodyweight");d.gear=g;d.list=null;}));
  key("genaddm",gen(function(d){d.addm=!d.addm;}));
  key("genput",gen(function(d,D){d.ms=genNow().targets.map(function(x){return x.m;}).concat(D.genput);d.list=null;}));
  key("genrm",gen(function(d,D){var l=genNow().targets.map(function(x){return x.m;}).filter(function(m){return m!==D.genrm;});if(l.length){d.ms=l;d.list=null;}}));
  key("genreset",gen(function(d){var f=genStart(d.day);f.mins=d.mins;f.seed=d.seed;Object.keys(d).forEach(function(k){delete d[k];});Object.assign(d,f);}));
  key("gendo",function(D){if(!V.sd)return;var g=genNow();if(!g.ex.length)return;
    if(D.gendo==="start"){if(S.active&&S.active.entries.length)return;V.sheet=null;V.sd=null;startGenerated(g.ex,t("Quick workout"));return;}
    /* Into the day as the program keeps it: its own sets and reps, which each week's phase
       then shapes, as for every other day. */
    var dy=dayOf(V.sd.day);if(!dy)return;var ids=[];
    g.plan.forEach(function(x){var e=ex(x.name,x.sets,x.lo,x.hi,x.rest);e.rir=x.rir;e.exId=exIdOf(x.name);dy.ex.push(e);ids.push(e.id);});
    saveDB();closeSheet();
    toast(t("{n} exercises added to {d}.").replace("{n}",ids.length).replace("{d}",planName(dy.name)),function(){
      dy.ex=dy.ex.filter(function(e){return ids.indexOf(e.id)<0;});saveDB();render();});return;});
  /* Cardio in the program (js/ui/cardioplan.js, js/engine/cardio.js). */
  key("cardioset",function(){openSheet("cardio",cardioDraft(split()));return;});
  key("cpmode",function(D){if(!V.sd)return;V.sd.mode=D.cpmode;render();return;});
  key("cpname",function(D){if(!V.sd)return;V.sd.name=D.cpname;render();return;});
  key("cpmin",function(D){if(!V.sd)return;V.sd.min=Math.max(15,Math.min(300,num(V.sd.min)+ +D.cpmin));render();return;});
  function setCardio(c,msg){var sp=split(),was=JSON.stringify(sp.days),wc=S.profile.cardio;
    placeCardio(sp,c);S.profile.cardio=c;rebase("train");saveDB();if(V.sheet)closeSheet();else render();
    toast(msg,function(){sp.days=JSON.parse(was);if(wc)S.profile.cardio=wc;else delete S.profile.cardio;rebase("train");saveDB();render();});}
  key("cpsave",function(D){var d=V.sd;if(!d)return;
    if(D.cpsave==="none")setCardio({mode:"none",name:d.name},t("Cardio taken out of your plan."));
    else setCardio({mode:d.mode,name:d.name,min:d.min},t("Cardio is in your plan, and on your calendar."));return;});
  key("cardioup",function(D){var c=S.profile.cardio;if(!c)return;setCardio(Object.assign({},c,{min:+D.cardioup}),t("Stepped up to {n} minutes a week.").replace("{n}",D.cardioup));return;});
  /* The week board: a weekday opened, to change what trains on it. */
  key("wdpick",function(D){V.wdPick=+V.wdPick===+D.wdpick?0:+D.wdpick;render();return;});
  key("tpd",function(D){V.tpd=+D.tpd;render();return;});
  /* Balance it, from the coverage card: the plan check's own balancing (engine/plan.js
     rebalance) on whichever program is open, with Undo. */
  key("covfix",function(D){var sp=editSplit(D.covfix);if(!sp)return;var was=JSON.stringify(sp.days),r=rebalance(sp,S.profile,S.gear);
    if(sp.id===S.activeProgram)rebase("train");saveDB();render();
    toast(r.sets||r.added?evenSays(r.sets,r.added):t("Nothing could be moved without making sessions longer."),
      function(){sp.days=JSON.parse(was);if(sp.id===S.activeProgram)rebase("train");saveDB();render();});return;});
  /* An exercise into the program from its own page: the days, the one it belongs on first. */
  key("addto",function(D){openSheet("addto",{name:D.addto});return;});
  key("addtoday",function(D){var n=V.sd&&V.sd.name;if(!n||!dayOf(D.addtoday))return;V.dayId=D.addtoday;V.sd={};addExercise(n);return;});
  key("nxk",function(D){if(!V.sd)return;V.sd.k=D.nxk;render();return;});
  key("nxe",function(D){if(!V.sd)return;V.sd.e=V.sd.e===D.nxe?"":D.nxe;render();return;});
  key("nxm",function(D){if(!V.sd)return;V.sd.m=D.nxm;V.sd.x=(V.sd.x||[]).filter(function(m){return m!==D.nxm;});render();return;});
  key("nxx",function(D){if(!V.sd)return;var x=V.sd.x=V.sd.x||[],i=x.indexOf(D.nxx);if(i>=0)x.splice(i,1);else x.push(D.nxx);render();return;});
  key("nxph",function(){if(!V.sd)return;delete V.sd.ph;render();return;});
  key("exphx",function(D){var m=(S.myEx||[]).filter(function(x){return x.n===D.exphx;})[0];if(!m||!m.ph)return;var was=m.ph;delete m.ph;saveDB();render();
    toast(t("Photo deleted."),function(){m.ph=was;saveDB();render();});return;});
  key("nxsave",function(){var d=V.sd;if(!d)return;
    var nf=document.getElementById("nx_n");if(nf)d.n=nf.value;
    if(!String(d.n||"").trim()){if(nf)nf.focus();return;}
    if(!d.m){toast(t("Pick the main muscle it works."));return;}
    ACT.customex({ph:d.ph,n:d.n,k:d.k,e:d.k==="bw"?"Bodyweight":d.e,m:d.m,x:d.x},{from:d.from});return;});
  /* One the person's limits or a condition rule out asks first (sheets.js marks it). */
  /* A pick from the picker (its row, or the Add in the sheet its ⓘ opened). */
  function pickEx(name){
    if(V.sd&&V.sd.pick&&V.sd.pick.indexOf(name)>=0){put(name);return;}
    if(avoids(name,limitsOf(S.profile))&&!(V.sd&&V.sd.pkok)){var keep=V.sd;
      askConfirm({title:t("Add {x} anyway?").replace("{x}",exName(name)),
        body:avoids(name,["skip"])?t("You left it out of your plans. Adding it to your program puts it back."):t("It goes against what your plan works around: a health condition or a sore spot you named. The plan's other exercises keep away from it."),
        cta:t("Add it anyway"),act:"pickforce",data:{name:name,sd:keep},mid:t("Pick another"),midact:"pickback"});return;}
    put(name);}
  /* Into a workout under way, a pick is a tick: several go in together (3.72). */
  function put(name){var d=V.sd;
    if(!(d&&d.addlive&&d.pick&&S.active)){addExercise(name);return;}
    var i=d.pick.indexOf(name);if(i>=0)d.pick.splice(i,1);else d.pick.push(name);render();}
  key("pickex",function(D){pickEx(D.pickex);return;});
  ACT.pickforce=function(v,d){if(!d)return;
    /* Into the program by their own hand: no longer a lift they won't do. Into today's
       workout only, the list stays as it is. */
    if((S.skip||[]).indexOf(d.name)>=0&&!(d.sd&&(d.sd.addlive||d.sd.swaplive)))S.skip=S.skip.filter(function(n){return n!==d.name;});
    openSheet("exercise",Object.assign({},d.sd||{},d.sd&&d.sd.pick?{}:{pkok:true}));put(d.name);};
  ACT.pickback=function(v,d){if(d)openSheet("exercise",d.sd||{});};
  /* Backlog item 5: the picker's ⓘ opens the exercise and adds nothing; the picker as it
     was is kept for Back and for the sheet's own Add or Swap. */
  key("pkinfo",function(D){var keep=V.sd||{},nm=D.pkinfo;V.exsteps=false;V.exmiss=false;
    var lb0=document.querySelector("#sheet .srch-body");openSheet("exdetail",{name:nm,ret:{s:"exercise",d:keep,y:lb0?lb0.scrollTop:0}});return;});
  key("pkadd",function(D){var rt=V.sd&&V.sd.ret;if(!rt||rt.s!=="exercise")return;
    openSheet("exercise",rt.d||{});pickEx(D.pkadd);return;});
  key("replaceex",function(D){
    var dR=dayOf(V.dayId),eR2=dR?dR.ex.filter(function(x){return x.id===D.replaceex;})[0]:null;
    /* The frame opens a replacement with the current exercise's muscle already
       selected — "Chest Selected". Ranking alone put like-for-like first but left the
       whole library under it; this starts where the answer almost certainly is, and
       "All" is one tap away. Only a muscle the filter row actually has. */
    V.exm=W.pickMuscle(eR2&&eR2.name);V.exe="All";V.exq="";
    openSheet("exercise",{replace:D.replaceex,like:eR2?eR2.name:null});return;});
  key("exint",function(D){var ei=editedEx();if(!ei)return;ei.rpe=+D.exint;saveDB();render();return;});
  key("exstp",function(D){
    var es=editedEx();if(!es)return;
    var stepBy={sets:1,lo:1,hi:1,rest:15,min:5}[D.exstp]||1;
    setExField(es,D.exstp,num(es[D.exstp],0)+stepBy*(+D.d));
    saveDB();render();return;});
  key("exincr",function(D){
    var ec=editedEx();if(!ec)return;
    var lbU=S.prefs.unit==="lb";
    var steps=lbU?[0,1,2.5,5,10,20].map(function(x){return x/2.2046;}):[0,0.5,1,1.25,2,2.5,4,5,10];
    var cur=num(S.incr[ec.name],0),at=0;
    steps.forEach(function(x,i){if(Math.abs(x-cur)<Math.abs(steps[at]-cur))at=i;});
    at=Math.max(0,Math.min(steps.length-1,at+(+D.exincr)));
    if(steps[at])S.incr[ec.name]=Math.round(steps[at]*1000)/1000;else delete S.incr[ec.name];
    saveDB();render();return;});
  key("dbload",function(){setDbLoad(S.prefs.dbLoad==="total"?"hand":"total");return;});
  key("saveex",function(){
    var e2=editedEx();
    if(e2)["sets","rest","lo","hi","min","km"].forEach(function(k){
      var f=document.getElementById("e_"+k);if(f)setExField(e2,k,f.value);});
    saveDB();closeSheet();return;});
  key("delex",function(D){if(V.sheet)closeSheet();removeDayEx(D.delex);return;});
  /* The ✕ on the row: gone at once, with Undo rather than a question. */
  key("rmex",function(D){removeDayEx(D.rmex);return;});
  key("grip",function(){return;});
  /* Copy in a program: a sheet (views/timport.js vTImportSheet); read, the draft opens as
     a page (common.js readTraining). From the draft's own page it goes back first. */
  key("timport",function(){V.tp=null;V.tierr="";V.tibusy=false;copyInSheet();return;});
  key("tiread",function(){var tt=val("ti_text");V.titext=tt;
    if(!tt.trim()){toast(t("Paste your program first."));return;}
    if(isShared(tt)){readPlan(tt);return;}
    readTraining(tt);return;});
  key("tirestart",function(){V.tp=null;V.tierr="";copyInSheet();return;});
  key("tiex",function(D){var tx=D.tiex.split("|"),tdy=V.tp&&V.tp.days[+tx[0]],te=tdy&&tdy.ex[+tx[1]];if(!te)return;
    openSheet("tiex",{d:+tx[0],j:+tx[1],e:JSON.parse(JSON.stringify(te))});return;});
  key("titgl",function(D){tieRead();var tg2=V.sd&&V.sd.e;if(!tg2)return;
    tg2[D.titgl]=!tg2[D.titgl];
    /* Switching between reps and seconds carries a sensible figure across. */
    if(D.titgl==="timed"){if(tg2.timed&&tg2.lo<15){tg2.lo=30;tg2.hi=45;}else if(!tg2.timed&&tg2.lo>=20){tg2.lo=8;tg2.hi=12;}}
    if(D.titgl==="amrap"&&!tg2.amrap&&!tg2.lo){tg2.lo=8;tg2.hi=12;}
    render();return;});
  key("tiswap",function(){tieRead();var sw0=V.sd;if(!sw0||!sw0.e)return;
    V.exm=sw0.e.name?W.pickMuscle(sw0.e.name):"All";V.exe="All";V.exq=sw0.e.name?"":(sw0.e.raw||"");
    openSheet("exercise",{timp:{d:sw0.d,j:sw0.j,e:sw0.e}});return;});
  key("tiexsave",function(){tieRead();var sv0=V.sd,dS=sv0&&V.tp&&V.tp.days[sv0.d];
    if(dS&&dS.ex[sv0.j])dS.ex[sv0.j]=sv0.e;
    closeSheet();return;});
  key("tiexrm",function(){var sr0=V.sd,dR0=sr0&&V.tp&&V.tp.days[sr0.d];if(!dR0)return;
    var goneE=dR0.ex.splice(sr0.j,1)[0];closeSheet();
    toast(t("Removed from the day."),function(){dR0.ex.splice(Math.min(sr0.j,dR0.ex.length),0,goneE);render();});return;});
  on(function(D){return D.tiadd!==undefined&&V.tp;},function(D){V.exm="All";V.exe="All";V.exq="";openSheet("exercise",{timp:{d:+D.tiadd}});return;});
  on(function(D){return D.tirmday!==undefined&&V.tp;},function(D){var rdi=+D.tirmday,gd=V.tp.days.splice(rdi,1)[0];if(!gd)return;render();
    toast(gd.name+" "+t("removed."),function(){V.tp.days.splice(Math.min(rdi,V.tp.days.length),0,gd);render();});return;});
  on(function(D){return D.tirmact!==undefined&&V.tp;},function(D){var rai=+D.tirmact,ga=(V.tp.acts||[]).splice(rai,1)[0];if(!ga)return;render();
    toast(exName(ga.name)+" "+t("removed."),function(){V.tp.acts.splice(Math.min(rai,V.tp.acts.length),0,ga);render();});return;});
  key("tiuse",function(){useDraft();return;});
  key("fav",function(D){var i5=S.favs.indexOf(D.fav);
    if(i5>=0)S.favs.splice(i5,1);else S.favs.push(D.fav);saveDB();render();
    /* The tapped heart springs, or lets go (3.93): once, on the tap, never on a redraw. */
    document.querySelectorAll("[data-fav]").forEach(function(b){if(b.dataset.fav===D.fav)heartPop(b,i5<0);});
    return;});
  /* The equipment library (js/ui/exfilters.js), in My equipment or in the assessment. What a week is
     built from (S.gear, profile.bar) follows the list; everything in it is a full gym. */
  function setKit(ids){
    noteSetup();
    if(ids.length>=ITEMS.length){delete S.kit;S.gear=null;}
    else{S.kit=ids;S.kitV=2;S.gear=kindsOf(ids);S.profile.bar=ids.indexOf("bar")>=0?"yes":"no";}
    saveDB();render();}
  key("kit",function(D){
    var asd=V.sheet!=="gear"&&V.asd,l=(asd?V.asd.kit||[]:S.kit||kitFrom(S.gear,(S.profile||{}).bar)).slice(),i=l.indexOf(D.kit);
    if(i>=0)l.splice(i,1);else l.push(D.kit);
    if(asd){V.asd.gear="custom";V.asd.kit=l;V.asd.split=null;render();return;}
    setKit(l);return;});
  key("kitg",function(D,el){var o=V.kitopen=V.kitopen||{},go=function(){o[D.kitg]=!o[D.kitg];render();},box=el.closest(".kit-s");
    if(box)foldBox(box,function(){return box.querySelector(":scope>:not(.kit-g)");},go);else go();return;});
  key("kitset",function(D){setKit(D.kitset==="full"?ITEMS.map(function(x){return x[0];}):[]);return;});
  key("exhist",function(D){openSheet("exhist",{name:D.exhist});return;});
  key("delsplit",function(D){
    if(D.delsplit===S.activeProgram){toast(t("This is the program you train on. Switch to another one first."));return;}
    var spD=editSplit(D.delsplit);
    askConfirm({title:t("Delete")+" "+(spD?spD.name:t("this program"))+"?",icon:"trash",
      body:t("The program is removed. Every session you logged with it is kept."),
      cta:t("Delete the program"),act:"delsplit",data:D.delsplit});return;});
  /* Pair with the exercise below. If that one is already in a group, join it, so
     tapping down the list chains A1 → A2 → A3. */
  key("group",function(D){
    var dg=dayOf(V.dayId);if(!dg)return;
    var gi=dg.ex.findIndex(function(x){return x.id===D.group;});
    if(gi<0||gi>=dg.ex.length-1)return;
    /* Absorb both sides into one id. Taking the current exercise's group first is what
       lets a pair grow into a triset, instead of minting a new id and orphaning the
       exercise above it. */
    var gid=dg.ex[gi].grp||dg.ex[gi+1].grp||("g"+uid());
    groupRun(dg.ex,gi).concat(groupRun(dg.ex,gi+1))
      .forEach(function(k){dg.ex[k].grp=gid;});
    saveDB();render();toast(t("Superset created."));return;});
  key("ungroup",function(D){
    var du=dayOf(V.dayId);if(!du)return;
    var ui=du.ex.findIndex(function(x){return x.id===D.ungroup;});
    if(ui<0)return;
    groupRun(du.ex,ui).forEach(function(k){du.ex[k].grp=null;});
    saveDB();render();toast(t("Superset broken."));return;});}

export {register};
