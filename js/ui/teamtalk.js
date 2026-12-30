/* Bunyan — the chat between a trainee and their trainer, and what the trainee answered (5.32)
   Owner, 30 Dec: "this could be an actual chat between the trainee and the coach, and the same for the trainee". And: "the
   trainer should not fill the info for the trainee, he sends the assessment to the trainee and gets the notification when
   he fills it up, then he can review and see what could be adjusted".

   Kept on the pair, on each phone: log [{a: when, m: 1 mine, n: 1 it came with a change, x: the words}], rdTo (read here
   up to), rdBy (read there up to). Where there is a server the words go by themselves (js/ui/live.js); where there is
   none, each goes on WhatsApp, and what a trainee wrote comes in with their next update too. */
import {t} from "../i18n/dict.js";
import {S, saveDB} from "../state.js";
import {esc, pretty, today} from "../util.js";
import {addLog, freshOf} from "../engine/team.js";
import {canLive} from "../engine/room.js";
import {foodName, leftName} from "../engine/nutrition.js";
import {AVOID_OPTS} from "../engine/mealplan.js";
import {LEVELS} from "../engine/plan.js";
import {GOALS} from "../data/goals.js";
import {kitName} from "../data/gearart.js";
import {wdName} from "../engine/schedule.js";
import {fmtW} from "../units.js";
import {glyph} from "./glyphs.js";
import {V} from "./view.js";

function fill(s,o){Object.keys(o||{}).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
function n(x){return '<span class="num">'+esc(x)+'</span>';}
function dayOf(at){var d=new Date(at);return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2);}
function clock(at){return new Date(at).toLocaleTimeString(S.prefs.lang==="ar"?"ar-EG-u-nu-latn":"en-GB",{hour:"numeric",minute:"2-digit"});}
/* The pair whose chat is open: one of the people I train, or the one who trains me. */
function pairOf(id){return (S.people||[]).concat(S.helpers||[]).filter(function(x){return x.id===id;})[0]||null;}
function nameOf(x){return x.see?x.to||t("Your trainer"):x.name||t("Someone");}

/* ---- the chat ------------------------------------------------------------------------------------ */
function lines(x){
  var l=(x.log||[]).slice(-200),d="",last=l.filter(function(y){return y.m;}).pop();
  if(!l.length)return '<p class="tc-hi">'+esc(fill(t(x.lv&&canLive()?"Say hello to {x}. Only the two of you can read this.":"What you write to {x} is kept here. For now each message goes on WhatsApp."),{x:nameOf(x)}))+'</p>';
  return l.map(function(y){
    var k=dayOf(y.a),h=k===d?"":'<p class="tc-d" data-k="d'+k+'">'+esc(k===today()?t("Today"):pretty(k))+'</p>';d=k;
    return h+'<div class="tc-m'+(y.m?' me':'')+'" data-k="m'+y.a+(y.m?'m':'')+'"><p dir="auto">'+esc(y.x)+'</p><small>'+n(clock(y.a))+(y===last&&(x.rdBy||0)>=y.a?' · '+esc(t("Seen")):'')+'</small></div>';}).join("");}
function vChat(top){
  var x=pairOf(V.team.id);if(!x)return "";
  /* Opened, whichever way: read, and at its last words. */
  if(!V.team.on){V.team.on=1;setTimeout(function(){var e=document.getElementById("tm_say");if(e)grow(e);if(seen(x))saveDB();toEnd();},60);}
  var o=document.getElementById("tm_say"),v=o?o.value:V.team.txt||"";
  return '<div class="fs tm tc" data-k="tc:'+esc(x.id)+'">'+top(nameOf(x),x.gone?t("They stopped sharing."):x.lv&&canLive()?"":t("Goes on WhatsApp"))
    +'<div class="tc-l" id="tc_l" role="log" aria-live="polite">'+lines(x)+'</div>'
    +(x.gone?'':'<div class="chat-form tc-f"><textarea id="tm_say" rows="1" maxlength="400" dir="auto" placeholder="'+esc(t("Write a message"))+'" aria-label="'+esc(fill(t("Message to {x}"),{x:nameOf(x)}))+'">'+esc(v)+'</textarea><button class="chat-send" data-tcsend="'+esc(x.id)+'" aria-label="'+esc(t("Send"))+'">'+glyph("send")+'</button></div>')+'</div>';}
/* Read, once it is on the screen. → whether anything was new */
function seen(x){var f=freshOf(x);if(!f)return false;x.rdTo=f.a;if(!x.see&&x.lv)x.qs=x.qs||"-";return true;}
function toEnd(){window.scrollTo(0,document.documentElement.scrollHeight);}
/* New words while the chat is open: only the list is drawn again, so what is being typed stays as it is. */
function freshen(){
  if(!V.team||V.team.p!=="chat")return false;
  var x=pairOf(V.team.id),e=document.getElementById("tc_l");if(!x||!e)return false;
  var low=window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-160,h=lines(x);
  if(seen(x))saveDB();
  if(e.__h!==h){e.__h=h;e.innerHTML=h;if(low)toEnd();}
  return true;}
/* As long as what is typed, up to six lines. */
function grow(e){e.style.height="auto";e.style.height=Math.min(e.scrollHeight,150)+"px";}
/* What was written, into the chat. → it, or null when there is nothing */
function wrote(x){
  var e=document.getElementById("tm_say"),v=String(e&&e.value||"").trim().slice(0,400);if(!v)return null;
  return v;}
function put(x,v,at,note){addLog(x,[{at:at||Date.now(),x:v}],1,note);saveDB();}
function clearBox(){var e=document.getElementById("tm_say");if(e){e.value="";grow(e);}if(V.team)V.team.txt="";freshen();toEnd();}

/* ---- what they answered -------------------------------------------------------------------------- */
var JOBS={desk:"Mostly sitting",some:"Some walking",feet:"On my feet most of the day",physical:"Physical work"},GEAR={gym:"A full gym",home:"At home, with dumbbells",bw:"No equipment"},
  DIET={veg:"Vegetarian",pesc:"Pescatarian",vegan:"Vegan"},STRESS={low:"Low stress",normal:"Normal stress",high:"High stress"};
function avoidName(v){if(v.charAt(1)===":")return leftName(v);var r=v;AVOID_OPTS.forEach(function(g){g[1].forEach(function(o){if(o[0]===v)r=t(o[1]);});});return r;}
function vAnswers(u,sore){
  var a=u.asm;if(!a)return '<p class="tm-n">'+esc(t("Their answers come with their next update."))+'</p>';
  var com=S.prefs.lang==="ar"?"، ":", ",row=function(l,v){return v?'<div class="tm-ln"><span>'+esc(t(l))+'</span><span>'+v+'</span></div>':"";},
    card=function(h,b){return b?'<h2 class="fs-ih">'+esc(t(h))+'</h2><section class="tm-k tc-a">'+b+'</section>':"";};
  var kit=(a.kit||[]).map(function(k){return t(kitName(k));}).join(com);
  return card("About them",row("Goal",GOALS[a.goal]?esc(t(GOALS[a.goal].label)):"")+row("Goal weight",u.goalW?esc(fmtW(u.goalW)):"")+row("Muscles to bring up",esc((a.focus||[]).map(function(m){return t(m);}).join(com)))
     +row("Sex",a.sex?esc(t(a.sex==="f"?"Woman":"Man")):"")+row("Age",a.age?n(a.age)+" "+esc(t("yrs")):"")+row("Height",a.height?n(a.height)+" "+esc(t("cm")):"")+row("Weight",a.weight?esc(fmtW(a.weight)):""))
   +card("Training",row("Experience",LEVELS[a.level]?esc(t(LEVELS[a.level].label)):"")+row("Days a week",a.days?n(a.days):"")+row("Which days",esc((a.wd||[]).map(function(d){return wdName(d);}).join(com)))+row("Time for a workout",a.mins?n(a.mins)+" "+esc(t("min")):"")
     +row("Equipment",esc(kit||(GEAR[a.gear]?t(GEAR[a.gear]):"")))+row("Left out",esc((a.skip||[]).slice(0,6).join(com)))+row("Take care with",sore))
   +card("Daily life",row("Daily activity",JOBS[a.job]?esc(t(JOBS[a.job])):"")+row("Sleep",a.sleep?n(a.sleep)+" "+esc(t("hours")):"")+row("Stress",STRESS[a.stress]?esc(t(STRESS[a.stress])):""))
   +card("Food",row("Meals a day",a.meals?n(a.meals):"")+row("Diet",DIET[a.diet]?esc(t(DIET[a.diet])):"")+row("Does not eat",esc((a.avoid||[]).map(avoidName).join(com)))+row("Likes",esc((a.likes||[]).slice(0,12).map(function(i){return foodName({fid:i});}).filter(Boolean).join(com))))
   +'<p class="tm-n">'+esc(t("Illnesses and medicines stay on their phone. Bunyan keeps the plan safe for them there."))+'</p>';}

export {clearBox, freshen, grow, nameOf, pairOf, put, seen, toEnd, vAnswers, vChat, wrote};
