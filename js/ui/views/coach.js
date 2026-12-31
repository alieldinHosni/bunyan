/* Bunyan — the coach's page, behind the bell (5.08; owner, 28 Dec: "the bell should be for all the communications from
   the coach to the user", "the cards that needs action and the history")
     · Now: everything that wants an answer, the most important first; dealt with, it goes
     · Earlier: what the coach changed and what came of it, the newest first
     · advice turned down, a week kept light, and how the coach works
   It is not a tab: the bell at the top of Training and Food opens it and back returns. Asking the coach is the chat
   button beside the dock; the week, the road to the goal and the assessment are on Training, Food and Profile. */
import {ledBy} from "../../engine/role.js";
import {coachAsks} from "../../engine/head.js";
import {backArrow} from "../nav.js";
import {dayNotes, putAway} from "../bodyneeds.js";
import {stressCard, stressKept, askCard, teamCard, teamWaits} from "./pcheck.js";
import {turnedDown} from "../../engine/plancheck.js";
import {usesTrain} from "../../engine/feat.js";
import {t} from "../../i18n/dict.js";
import {S, split} from "../../state.js";
import {esc, num, pretty} from "../../util.js";
import {V} from "../view.js";
import {art} from "../art.js";
import {glyph} from "../glyphs.js";
import {changeSays, coachLog} from "../../engine/drift.js";
import {chat, wanted} from "../chatload.js";
import {followOn, lightOnPurpose} from "../../engine/conditions.js";

function vCoach(){
  /* The conversation, under anything an answer opened over it. */
  /* The chat loads on demand (js/ui/chatload.js): until it is in, nothing, then it. */
  if(V.chat){var c=chat();if(!c){wanted();return '';}return c.vChat();}
  var p=S.profile||{},sp=split(),h='';
  if(!S.onboarded){
    h+=head();
    h+='<div class="coachhero">'+art("wall",{cls:"coachhero-art"})
     +'<span class="shk">'+t("Coach")+'</span>'
     +'<h2>'+t("Your plan, built for you")+'</h2>'
     +'<p>'+esc(t("Answer a short assessment: your goal, body, week, equipment, sore spots and how you eat. The coach builds your training and your meals, and puts them on the Training and Food pages. Nothing changes until you say so."))+'</p>'
     +'<button class="btn" data-setup="1">'+t("Start the assessment")+'</button></div>';
    return h;}
  h+=head()+'<div class="calm cch">'+now()+daily()+earlier()+coachList();
  return h+'</div>';}
function head(){return '<div class="phead mid" data-k="phead-coach">'+(backArrow()||'<span></span>')+'<h1 class="phead-t">'+esc(t("Notifications"))+'</h1><span class="phead-acts"></span></div>';}
/* ---- today: what the coach says about the day that asks for no decision; a tap goes to where it is about ---- */
function daily(){
  var l=dayNotes();if(!l.length)return "";
  /* Something to do on Food opens Food; a heads-up opens nothing, and goes with its × (owner, 31 Dec). */
  var tile=function(n){return '<span class="gtile">'+glyph(n.g)+'</span><span class="srow-t"><span class="srow-n">'+esc(n.h)+'</span>'+(n.s?'<span class="srow-s">'+esc(n.s)+'</span>':'')+'</span>';};
  return '<div class="tsec"><h2 class="tsec-h">'+esc(t("Today"))+'</h2></div><section class="sg cmore ctoday"><div class="sg-list">'+l.map(function(n){
    return /^b:/.test(n.id)?'<button class="srow" data-k="cd:'+esc(n.id)+'" data-tab="food">'+tile(n)+'<span class="ico ico-chev" aria-hidden="true"></span></button>'
      :'<div class="srow srow-note" data-k="cd:'+esc(n.id)+'">'+tile(n)+putAway(n.id)+'</div>';}).join("")+'</div></section>';}
/* ---- earlier: the last few changes, each with what the log says since; the whole list a tap away ---- */
function earlier(){
  var l=coachLog().reverse();if(!l.length)return "";
  return '<div class="tsec"><h2 class="tsec-h">'+esc(t("Earlier"))+'</h2></div><section class="sg cmore"><div class="sg-list">'+l.slice(0,4).map(function(e,i){
    return '<button class="srow" data-k="ce:'+esc(e.at+"|"+e.id+"|"+i)+'" data-sheet="coachlog"><span class="gtile">'+glyph("check")+'</span><span class="srow-t"><span class="srow-n">'+esc(changeSays(e).head)+'</span><span class="srow-s">'+esc(pretty(e.at))+'</span></span><span class="ico ico-chev" aria-hidden="true"></span></button>';}).join("")
   +(l.length>4?'<button class="srow" data-sheet="coachlog"><span class="gtile">'+glyph("clipboard")+'</span><span class="srow-t"><span class="srow-n">'+esc(t("All of it"))+'</span></span><span class="srow-v num">'+l.length+'</span><span class="ico ico-chev" aria-hidden="true"></span></button>':'')+'</div></section>';}

/* ---- your coach: the rest, as one list ---------------------------------------------
   Owner, 3 Nov: "random sentences everywhere … not a PDF". What used to trail under the
   list as loose lines (a week kept light, advice set aside, the small print) and the
   assessment are rows of one list, each with its mark, its name, one line and what a tap
   does. The small print is a page of its own, How the coach works. */
function coachList(){
  var p=S.profile||{},rows='',down=turnedDown(),kept=down.length+Object.keys(S.coachDismiss||{}).length;
  var row=function(gl,name,sub){return '<span class="gtile">'+glyph(gl)+'</span><span class="srow-t"><span class="srow-n">'+esc(name)+'</span>'+(sub?'<span class="srow-s">'+esc(sub)+'</span>':'')+'</span>';};
  if(usesTrain()&&lightOnPurpose(p)&&stressKept(p)){var on=followOn(p);
    rows+='<div class="srow stressline">'+row("moon",t("Your week is kept light"),t("I'll ask again on {d}").replace("{d}",on?pretty(on):""))
     +'<button class="btn g sm" data-stressask="1">'+esc(t("Better now?"))+'</button></div>';}
  if(kept)rows+='<div class="srow pcagain">'+row("archive",t("Advice you turned down"),down.length?down[0].title+(kept>1?" · "+t("{n} more").replace("{n}",kept-1):""):t(kept===1?"1 card":"{n} cards").replace("{n}",kept))
     +'<button class="btn g sm" data-pcreset="1">'+esc(t("Bring back"))+'</button></div>';
  /* What the person said or set aside stays theirs to take back; what the coach is, only while it guides. */
  if(!ledBy())rows+='<button class="srow" data-sheet="coachinfo">'+row("info",t("How the coach works"),"")+'<span class="ico ico-chev" aria-hidden="true"></span></button>';
  return !rows?"":'<section class="sg cmore clast"><div class="sg-list">'+rows+'</div></section>';}

/* ---- now ----
   Everything that wants a decision, in one list, in the order the head (js/engine/head.js) puts it, whichever page it is
   also shown on. The count is what is listed, and what the bell says. Each row is keyed by its signal (js/ui/patch.js),
   so one dealt with takes only its row. "Better now?" below asks for the stress card itself: it opens at the top. */
function now(){
  var items=[],sigs=coachAsks(),st=sigs.some(function(s){return s.source==="stress";});
  var row=function(k,h){return '<li data-k="fy:'+esc(k)+'">'+h+'</li>';};
  teamWaits().forEach(function(w){items.push(row("team:"+w.id,teamCard(w)));});
  if(!st&&V.stressAsk&&usesTrain()){var sc=stressCard();if(sc)items.push(row("stress",sc));}
  sigs.forEach(function(s){var h=askCard(s);if(h)items.push(row(s.source==="stress"?"stress":s.id,h));});
  /* Nothing to decide: one card that says so, where the list would be. */
  if(!items.length&&dayNotes().length)return "";
  if(!items.length)return '<div class="tsec"><h2 class="tsec-h">'+t("Now")+'</h2></div>'
    +'<div class="pcquiet glass"><span class="pcquiet-i" aria-hidden="true">'+glyph("check")+'</span><span><b>'+esc(t(ledBy()?"Nothing new":"You're on track"))+'</b>'
    +'<span>'+esc(t(ledBy()?"Messages and changes from your trainer come here.":usesTrain()&&(S.sessions||[]).length<3?"Nothing to change. After a few weeks of workouts the coach reads your training too.":"Nothing needs a decision this week."))+'</span></span></div>';
  var open=V.advall||items.length<=3;
  var h='<div class="tsec"><h2 class="tsec-h">'+t("Now")+'</h2><span class="libn num">'+items.length+'</span></div>'
   +'<ol class="cfor">'+(open?items:items.slice(0,3)).join("")+'</ol>';
  if(items.length>3)h+=open
    ?'<button class="btn g sm pcmore" data-advall="0">'+esc(t("Show fewer"))+'</button>'
    :'<button class="btn g pcmore" data-advall="1">'+esc(t(items.length===4?"1 more":"{n} more").replace("{n}",items.length-3))+'</button>';
  return h;}

export {vCoach};
