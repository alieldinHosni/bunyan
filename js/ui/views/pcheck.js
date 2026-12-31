/* Bunyan — the plan check and the coach, on screen
   Two sources of advice share one place, Coach → Coach AI:
     the plan check (js/engine/plancheck.js): targets, meal plan and program against
       the goal — "your plan will not get you there";
     the coach (js/coach/, through js/engine/coachinfo.js): what the training log shows
       — fatigue, a stalled or falling lift, volume well off, a lift out of proportion.
   Each says what it saw and why it matters, offers one thing to do, and can be set
   aside; nothing changes without a tap. Which of them show, and in what order, is the
   head's (js/engine/head.js); this file only draws them. */
import {glyph} from "../glyphs.js";
import {addDaysISO} from "../../engine/dayplan.js";
import {V} from "../view.js";
import {featOn, usesTrain} from "../../engine/feat.js";
import {coachAsks, urgent} from "../../engine/head.js";
import {followDue, lightOnPurpose, followOn} from "../../engine/conditions.js";
import {planName, exName} from "../../i18n/exnames.js";
import {t, tm} from "../../i18n/dict.js";
import {esc, num, today, dfmt, pretty} from "../../util.js";
import {words} from "../coachwords.js";
import {ckCard, moCard} from "../checkin.js";
import {dayNotes} from "../bodyneeds.js";
import {covBody, covLine} from "../planfig.js";
import {split, S} from "../../state.js";
import {solutions} from "../solutions.js";

var FEATHER='<svg viewBox="0 0 24 24"><path d="M20 4c-7 0-13 5-13 12v4M7 16c3 0 8-1 11-6M4 20l3-4"/></svg>';
var AREA={food:"Nutrition",train:"Training",both:"Nutrition and training"};

/* The reasoning folded under its title (3.46, owner 21 Dec: no paragraphs that read like a
   form): the title, the one thing to do, and Why? a tap away. */
function why(text,label){return text?'<details class="pcf-why"><summary>'+esc(t(label||"Why?"))+'</summary>'+String(text).split("\n").map(function(l){return '<p>'+esc(l)+'</p>';}).join("")+'</details>':'';}
function findingCard(f,cls){
  /* About the week's sets: they are shown, muscle by muscle (3.77). */
  var cov=/^vol-(fit|low)$/.test(f.id)&&split();
  return '<div class="pcf sev'+f.sev+(cls?' '+cls:'')+'" data-k="pc:'+f.id+'">'
   +'<div class="pcf-k">'+esc(t(AREA[f.area]||"Plan check"))+'</div>'
   +'<h3>'+esc(f.title)+'</h3>'+(cov?'<p class="pcf-l">'+esc(covLine(cov))+'</p><div class="bcov pcf-cov">'+covBody(cov)+'</div>':'')
   /* What it reasoned from (engine/reason.js): the facts it put together, before what they mean. */
   +(f.chain?'<p class="pcf-l">'+esc(f.lead)+'</p><ul class="pcf-ch">'+f.chain.map(function(x){return '<li>'+esc(x)+'</li>';}).join("")+'</ul><p class="pcf-mine">'+esc(t("My own reasoning from your log, not a rule from the book."))+'</p>':'')
   +why(f.why,f.chain?"What to do, and how sure I am":"")
   /* What the coach tried and what each gives (engine/solve.js); one tap does it. */
   +(f.options?solutions(f.options,function(o){return 'data-pcfix="'+f.id+'" data-opt="'+esc(o.id)+'"';},f.head,/^(reason|learn|bar)$/.test(f.fix.act)):'')
   +'<div class="pcf-acts">'+(f.options?'':'<button class="btn sm" data-pcfix="'+f.id+'">'+esc(f.fix.label)+'</button>')
   +'<button class="btn d sm" data-pckeep="'+f.id+'">'+esc(t(f.later?"Not now":"Keep it as it is"))+'</button>'+(f.cause?'<button class="btn d sm" data-notit="'+f.cause+'">'+esc(t("That's not it"))+'</button>':'')+'</div></div>';}

function coachCard(c,cls){
  var w=words(c);if(!w)return "";
  return '<div class="pcf sev'+c.pri+' coach'+(cls?' '+cls:'')+'" data-k="co:'+esc(c.id)+'">'
   +'<div class="pcf-k">'+esc(t("From your training"))+'</div>'
   +'<h3>'+esc(w[0])+'</h3>'+why(w[1])
   +'<div class="pcf-acts"><button class="btn sm" data-cofix="'+esc(c.id)+'">'+esc(w[2])+'</button>'
   +(w[3]!=="ok"?'<button class="btn d sm" data-cokeep="'+esc(c.id)+'">'+esc(t("Not now"))+'</button>':'')+'</div></div>';}
function coachAct(c){var w=words(c);return w?w[3]:"ok";}

/* A signal from the head (js/engine/head.js), as its card: a plan check finding, a coach
   insight, the weekly check-in, the monthly review. Which ones, and in what order, is the
   head's to say; the card is the source's own. A check-in's or a review's changes are
   the ones the head kept (its parts); a balance change goes with either of its halves,
   because its one button moves sets both ways. */
function standing(s){
  var r=s.src,parts=s.parts||[],has=function(k){return parts.indexOf(s.id+":"+k)>=0;};
  return Object.assign({},r,{changes:(r.changes||[]).filter(function(x){
    if(x.kind!=="balance")return has(x.kind);
    return !(x.low&&x.low.length&&!has("balance-low"))&&!(x.high&&x.high.length&&!has("balance-high"));})});}
function signalCard(s){
  if(s.source==="plancheck")return findingCard(s.src);
  if(s.source==="coach")return coachCard(s.src);
  if(s.source==="checkin")return ckCard(standing(s));
  if(s.source==="monthly")return moCard(standing(s));
  return "";}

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
    body=t(r.to===iso?"Today is free, with a rest day either side for those muscles: train it today.":"{d} is free, with a rest day either side for those muscles: train it then.").replace("{d}",ar?wd(r.to):wd(r.to).replace(/^./,function(c){return c.toUpperCase();}));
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
/* A lighter week due, as its own card: drawn only when something else leads the day (the
   head's lead is the Today card's line). It is the one card that offers a lighter week,
   whichever source saw the need first. */
function deloadCard(due){
  if(!due)return "";
  return '<div class="dlcard" data-k="deload-due"><div class="dlcard-h"><span class="dlcard-i" aria-hidden="true">'+FEATHER+'</span>'
   +'<b>'+t("Time for a lighter week")+'</b></div>'
   +'<p>'+t(due.why==="plateau"?"Several of your exercises have not improved for three sessions in a row."
      :"Your sets have been close to failure for two weeks running.")+' '
   +t("One lighter week — fewer sets, about 10% less weight — usually brings progress back.")+'</p>'
   +'<div class="dlcard-a"><button class="btn" data-deload="start">'+t("Start a lighter week")+'</button>'
   +'<button class="dlcard-later" data-deload="later">'+t("Not now")+'</button></div></div>';}
/* ---- a week kept light on purpose (js/engine/stress.js) ------------------------------
   While stress is high or sleep short, a line says so and when the coach will ask again;
   on that day, or when the person says it is better, the question itself: stress now
   (and sleep, if that was the reason), one tap each. */
/* Owner, 3 Nov: "The only option here is It's better now? What if I am still stressed?"
   Both answers are here. Still stressed keeps the week light and takes the card out of
   the list; a line under it says so, until when, and keeps "Better now?" one tap away.
   On the follow-up day the question comes back whatever was answered. */
function stressKept(p){return !!p.stressOk&&!followDue(p)&&!V.stressAsk;}
function stressCard(){
  var p=S.profile||{};if(!lightOnPurpose(p)||stressKept(p))return "";
  var why=p.stress==="high"&&num(p.sleep)>0&&num(p.sleep)<6?t("stress was high and sleep short"):p.stress==="high"?t("stress was high"):t("sleep was short");
  var due=followDue(p)||V.stressAsk,h='<section class="ckcard stresscard" data-k="stresscard">'
   +'<div class="ckcard-h"><span class="ckcard-i" aria-hidden="true">'+glyph("whistle")+'</span><div><span class="shk">'+esc(t("Your coach"))+'</span>'
   +'<h2>'+esc(t(due?"How are you now?":"Kept light on purpose"))+'</h2></div></div>';
  if(!due){
    var on=followOn(p);
    h+='<p class="ckcard-ok">'+esc(t("You said {w}, so your week is built to the bottom of the range while you recover. I'll ask again on {d}.").replace("{w}",why).replace("{d}",on?pretty(on):""))+'</p>'
     +'<div class="ckcard-acts"><button class="btn g sm ckcard-done" data-stresskeep="1">'+esc(t("Still stressed"))+'</button>'
     +'<button class="btn g sm ckcard-done" data-stressask="1">'+esc(t("It's better now"))+'</button></div>';
    return h+'</section>';}
  h+='<p class="ckcard-ok">'+esc(t(V.stressAsk?"Glad to hear it. Where are things now?":"A while ago you said {w}. Where are things now?").replace("{w}",why))+'</p>';
  var chips=function(f,list,cur){return '<div class="aschips">'+list.map(function(x){var on=String(cur)===String(x[0]);
    return '<button class="aschip'+(on?' on':'')+'" data-stressnow="'+f+'|'+x[0]+'" aria-pressed="'+on+'">'+esc(x[1])+'</button>';}).join("")+'</div>';};
  h+='<div class="as-l">'+esc(t("Stress from work and life, lately"))+'</div>'+chips("stress",[["low",t("Low")],["normal",t("Normal")],["high",t("High")]],p.stress||"normal");
  if(num(p.sleep)>0&&num(p.sleep)<6)h+='<div class="as-l">'+esc(t("How do you sleep?"))+'</div>'
    +chips("sleep",[[5,t("Under 6 hours")],[6.5,t("6 to 7 hours")],[8,t("7 to 9 hours")],[9.5,t("More than 9")]],p.sleep);
  return h+'</section>';}

/* Any one thing the coach asks, as its card. */
function askCard(s){
  return s.source==="missed"?missedCard(today(),s):s.source==="deload"?deloadCard(s.src):s.source==="stress"?stressCard():signalCard(s);}
/* The coach's part of a page (5.08): what it asks about food under Add food, about training under Training's round
   buttons, off the first screen and there when scrolled to. One at a time, the most important (owner, 29 Dec: say less,
   more clearly): dealt with, the next takes its place; the rest are in the bell, and so are the
   week's and the month's review, which are about both. not: ids the page
   says itself. */
var PART=1;
function coachPart(side,not){
  if(!featOn("coach"))return "";
  var l=coachAsks(side).filter(function(s){return !urgent(s)&&!/^(checkin|monthly)$/.test(s.source)&&(not||[]).indexOf(s.id)<0;})
    .map(function(s){return [s,askCard(s)];}).filter(function(x){return x[1];}),h=l.slice(0,PART).map(function(x){return '<li data-k="cp:'+esc(x[0].id)+'">'+x[1]+'</li>';}).join("");
  return h?'<section class="calm cch cpart" data-k="cpart" aria-label="'+esc(t("From your coach"))+'"><ol class="cfor">'+h+'</ol>'
    +(l.length>PART?'<button class="btn g pcmore" data-bell="1">'+esc(t(l.length-PART===1?"1 more":"{n} more").replace("{n}",l.length-PART))+'</button>':'')+'</section>':"";}
/* What is about their health, at the top of the page it belongs to; not: what the page's own card already says. */
function urgentPart(side,not){
  /* What a trainer did or said is in the bell, with a dot on their tab, and not here too (owner, 30 Dec: "should not this be
     at the notifications bell?"). */
  if(!featOn("coach")){var tw=side===(usesTrain()?"train":"food")?teamWaits():[];
    return tw.length?'<section class="calm cch cpart" data-k="ctm" aria-label="'+esc(t("Personal trainer"))+'">'+tw.map(teamCard).join("")+'</section>':"";}
  var l=coachAsks(side).filter(function(s){return urgent(s)&&(not||[]).indexOf(s.id)<0;});
  return (l.length?'<section class="calm cch cpart curg" data-k="curg" aria-label="'+esc(t("From your coach"))+'"><ol class="cfor">'+l.map(function(s){return '<li data-k="cu:'+esc(s.id)+'">'+askCard(s)+'</li>';}).join("")+'</ol></section>':"");}
/* What a person who helps them suggests, until it is answered (5.26, js/ui/team.js): in the bell, and at the top of the
   first page. Said without what it is: that is on its own page. */
/* And who stopped (5.29, owner, 29 Dec: "if they stopped sharing the coach gets a notification"), until the page of it is opened. */
function unread(x){return (x.log||[]).some(function(y){return !y.m&&!y.n&&y.a>(x.rdTo||0);});}
/* → [{k, h, id}]: for the trainee, what their trainer did; for the trainer, an assessment that is ready; for both, words not read. */
/* The assessment is answered and has not gone to them: without it there is nothing for them to look at. */
function unsent(h){return !h.sentAt&&!h.lv&&!h.gone&&h.may&&h.dir&&!!(S.profile||{}).assessedAt;}
function teamWaits(){
  var l=[],add=function(k,h){l.push({k:k,h:h,id:h.id+k});};
  (S.helpers||[]).forEach(function(h){if(h.wait)add("wait",h);else if(h.did&&!h.did.ok)add("did",h);else if(h.gone===1)add("left",h);else if(unsent(h))add("send",h);if(unread(h))add("talk",h);});
  (S.people||[]).forEach(function(x){if(x.gone===1)add("end",x);else if(x.up&&x.up.asm&&x.up.asm.at>(x.asmOk||0))add("asm",x);if(unread(x))add("talk",x);});
  return l;}
function teamCard(w){
  var h=w.h,c=h.wait,k=w.k,mine=!!h.see,nm=h.name||h.to||c&&c.from||t(mine?"Your trainer":"Someone"),last=k==="talk"?h.log.filter(function(y){return !y.m;}).pop():null;
  var L={left:["{x} stopped following you",""],end:["{x} stopped sharing with you",""],did:[k==="did"&&h.did.l.length?"{x} changed your plan":"{x} wanted to change your plan","See what is new"],send:["Send {x} your answers","So they can look at your plan"],asm:["{x} finished the assessment","Review the answers and the plan"],
    talk:["{x} sent you a message",""],wait:[k==="wait"&&h.first&&c.ch.length?"{x} has your plan ready":k==="wait"&&!c.ch.length?"{x} sent you a message":"{x} suggests a change",k==="wait"&&!c.ch.length?"Read it":"See it, then accept or not"]}[k];
  var to=k==="talk"?"chat:"+h.id:k==="asm"?"asm:"+h.id:mine?"mine:"+h.id:"people",sub=last?String(last.x).slice(0,80):L[1]?t(L[1]):"";
  return '<button class="tm-nw" data-team="'+esc(to)+'"><span class="gtile">'+glyph(k==="talk"?"msg":k==="asm"?"clipboard":"people")+'</span><span class="srow-t"><span class="srow-n">'+esc(t(L[0]).replace("{x}",nm))+'</span>'+(sub?'<span class="srow-s" dir="auto">'+esc(sub)+'</span>':'')+'</span><span class="ico ico-chev" aria-hidden="true"></span></button>';}
/* The number on the bell. */
function adviceCount(){return teamWaits().length+coachAsks().filter(function(s){return askCard(s);}).length;}

/* Said today and not seen yet: the bell has a dot, no number, as nothing waits for an answer. */
function noteSig(n){return today()+"|"+n.id;}
function notesNew(){var s=S.bellSeen||[];return dayNotes().filter(function(n){return s.indexOf(noteSig(n))<0;}).length;}
function seeNotes(){var l=dayNotes().map(noteSig),s=(S.bellSeen||[]).filter(function(x){return x.indexOf(today())===0;}),n=l.filter(function(x){return s.indexOf(x)<0;});
  if(n.length)S.bellSeen=s.concat(n);return n.length;}

export {notesNew, seeNotes, teamCard, teamWaits, FEATHER, adviceCount, askCard, coachAct, coachPart, signalCard, stressCard, stressKept, urgentPart};
