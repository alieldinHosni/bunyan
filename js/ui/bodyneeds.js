/* Bunyan — what the body needs, on the Food page
   Today's log read as a body, after the reference the owner chose: a headline that says
   what the body needs now, a figure with the four things it runs on around it (protein,
   carbs, fat, water), each at its share of the day's target, the one furthest behind
   lit; what is left of it and three everyday foods that bring it, one tap each to log;
   what the coach noticed over the last week; and a way to build the rest of the day.

   The numbers are js/engine/needs.js's. Nothing here is a judgement the log cannot
   support: behind means behind for the time of day, and the week's pattern needs three
   logged days before it says anything. */
import {ledBy} from "../engine/role.js";
import {hb} from "./haptic.js";
import {t} from "../i18n/dict.js";
import {suggestFor} from "../engine/needs.js";
import {fuelLine, headOn, todayPlan} from "../engine/head.js";
import {HEAD} from "../engine/dayfuel.js";
import {S} from "../state.js";
import {usesFood} from "../engine/feat.js";
import {esc, fmtN} from "../util.js";
import {foodPic} from "../data/foodicons.js";
import {glyph} from "./glyphs.js";

var GL={p:"molecule",c:"grain",f:"avocado",w:"drop"};
var NEED={p:"About {n} g more protein today brings you to your target.",c:"About {n} g more carbs today brings you to your target.",
  f:"About {n} g more fat today brings you to your target.",w:"About {n} ml more water today brings you to your target."};
var BRINGS={p:"+{n} g protein",c:"+{n} g carbs",f:"+{n} g fat"};
var FOOD={yogurt:"Greek yogurt",eggs:"Eggs",chicken:"Chicken breast",tuna:"Tuna",cottage:"Cottage cheese",ful:"Ful medames",
  lentils:"Lentils",oats:"Oats",banana:"Banana",rice:"Rice",bread:"Baladi bread",dates:"Dates",potato:"Sweet potato",
  almonds:"Almonds",avocado:"Avocado",pb:"Peanut butter",labneh:"Labneh"};

/* The section, for today. eaten is the day's totals, water the ml drunk.
   Owner, 3 Nov: the figure with its four rings repeated the summary card's numbers (the
   same protein, carbs and fat, as shares) and took a screen of its own. What it said that
   the summary does not is kept, in one slim card under the summary: what is behind for
   the time of day and how much to go, and three everyday foods that bring it, one tap
   each to log (or a glass, for water). Nothing behind: no card. The week's pattern
   (noticed) stays. Each of the two is drawn when the head (js/engine/head.js) keeps it:
   needs-today (what is behind now) and needs-week (the week's pattern). */
/* The day's fuel card (WP-5): the timed note (before or after training) or the rest day
   leads it, then what is behind for the hour, both read from the head's
   todayPlan().food, the sentence the Today card and the finish page say too. */
var FGL={before:"clock",after:"clock",rest:"moon"};
function fuelLead(n){
  if(!n)return "";
  /* Where it comes from stays on the card for checking (data-src), unsaid (owner, 22 Dec:
     "no need for from the textbook"). */
  return '<div class="ffuel-l" data-k="fuel:'+n.kind+'" data-src="'+esc(n.source)+'"><span class="fneed-i ffuel-i" aria-hidden="true">'+glyph(FGL[n.kind]||"bowl")+'</span>'
   +'<div class="fneed-t"><h2 class="ffuel-h">'+nums(fuelLine(n))+'</h2>'
   +(n.more||[]).map(function(k){return '<p class="ffuel-p">'+nums(t(k))+'</p>';}).join("")
   +'</div>'
   /* Hide it for today (owner, 24 Nov), with Undo; back tomorrow. */
   +'<button class="ffuel-x" data-fuelhide="1" aria-label="'+esc(t("Hide for today"))+'"><span aria-hidden="true">\u00d7</span></button></div>';}
/* "can" on its own is no amount: one of it. Arabic says it with the word alone. */
function oneOf(l){return (S.prefs.lang!=="ar"&&/^(pot|can|plate|cup|bowl|medium|handful|portion)$/.test(l)?"1 ":"")+t(l);}
function nums(x){return esc(x).replace(/&#?\w+;|[0-9][0-9.,:]*/g,function(m){return m.charAt(0)==="&"?m:'<span class="num">'+m+'</span>';});}
function bodyNeeds(eaten){
  var g=S.goals||{},sigs=headOn("food"),of=function(id){return (sigs.filter(function(s){return s.id===id;})[0]||{}).src||null;};
  var week=of("needs-week"),f=todayPlan().food,notes=f&&f.notes||[];
  var lead=notes[0]&&notes[0].kind!=="behind"?notes[0]:null,bn=notes.filter(function(n){return n.kind==="behind";})[0],b=bn?bn.needs:null;
  /* Just trained with protein behind: the behind section says it, so the after note's
     "N g of protein left" is not said twice (review of #158). */
  if(lead&&lead.kind==="after"&&b&&b.focus==="p")lead=null;
  if(!b||!b.node)return (lead?'<section class="fbody ffuel glass" data-k="fuel">'+fuelLead(lead)+'</section>':'')+noticed(week);
  var focus=b.focus;
  var trained=b.trained;
  /* How much, and why now, in one line under the headline (4.66): the amount had a pill of its own that
     squeezed the words into a narrow column, and the share is already on the page above. */
  var left=b.left,unit=focus==="w"?"ml":"g";
  var sub=t(trained?"You trained today. {n} "+unit+" to go.":"{n} "+unit+" to go, behind for the time of day.");
  var h='<section class="fbody fneed ffuel glass" data-k="fuel" aria-labelledby="fbody-h">'+fuelLead(lead)
   +'<div class="fneed-h"><span class="fneed-i f-'+focus+'" aria-hidden="true">'+glyph(GL[focus])+'</span>'
   +'<div class="fneed-t"><h2 class="fbody-h" id="fbody-h">'+esc(t(HEAD[focus]))+'</h2><p class="fbody-s">'+esc(sub).replace("{n}",'<b class="num">'+fmtN(left)+'</b>')+'</p></div></div>';
  if(focus==="w")
    h+=hb('<button class="btn g fbody-glass" data-water="250">'+glyph("drop")+esc(t("Add a glass (250 ml)"))+'</button>');
  else{
    var kl=(g.kcal||0)-(eaten.kcal||0);
    h+='<div class="fsug">'+suggestFor(focus,kl).map(function(x){
       return '<button class="fsug-t" data-fsug="'+esc(x.id+"|"+x.grams+"|"+x.label)+'" aria-label="'
        +esc(t("Log")+" "+t(FOOD[x.art])+", "+t(x.label)+", "+t(BRINGS[focus]).replace("{n}",Math.round(x.amount)))+'">'
        +foodPic({id:x.id,n:FOOD[x.art]},"fsug-pic",true)
        +'<span class="fsug-n">'+esc(t(FOOD[x.art]))+'</span>'
        +'<span class="fsug-s">'+nums(oneOf(x.label))+'</span>'
        /* Of what is needed, which the headline names; in full in the button's label. */
        +'<span class="fsug-v">'+nums("+"+Math.round(x.amount)+" "+t("g"))+'</span>'
        +'<span class="fsug-s">'+nums(t("{n} kcal").replace("{n}",fmtN(x.kcal)))+'</span></button>';}).join("")
     +'</div>';}
  h+='</section>';
  return h+noticed(week);}

/* What the last week shows about protein, in one card, or nothing. */
function noticed(w){
  if(!w)return "";
  return '<section class="fnoticed" data-k="needs-week"><span class="fnoticed-i" aria-hidden="true">'+glyph("spark")+'</span>'
   +'<div><b>'+esc(t(ledBy()?"Good to know":"Coach noticed"))+'</b><p>'+esc(weekSays(w))+'</p></div>'+putAway("w:"+w.kind)+'</section>';}
/* The × of a note that asks for nothing, on Food and behind the bell: gone from both. */
function putAway(id){return '<button class="ffuel-x" data-noteoff="'+esc(id)+'" aria-label="'+esc(t("Dismiss"))+'"><span aria-hidden="true">\u00d7</span></button>';}
function weekSays(w){
  return w.kind==="train"?t(w.shortTrain===w.trainDays?"On each of your last {m} training days, protein stayed under target. Those are the days it matters most."
      :"On {n} of your last {m} training days, protein stayed under target. Those are the days it matters most.").replace("{n}",w.shortTrain).replace("{m}",w.trainDays)
    :w.kind==="short"?t("Protein was under target on {n} of the last {m} days you logged.").replace("{n}",w.short).replace("{m}",w.days)
    :t("Protein reached its target on {n} of the last {m} days you logged. Keep it there.").replace("{n}",w.met).replace("{m}",w.days);}
/* What the coach says about today that asks for no decision, for the page behind the bell (owner, 29 Dec: "I am now not
   getting any message from the coach to the bell page"): the same words as on Food, each with its id for the day. */
function dayNotes(){
  if(!usesFood()||!S.onboarded)return [];
  var f=todayPlan().food,out=[],week=(headOn("food").filter(function(s){return s.id==="needs-week";})[0]||{}).src;
  (f&&f.notes||[]).forEach(function(n){
    var b=n.kind==="behind"&&n.needs;if(b&&!b.focus)return;
    out.push(b?{id:"b:"+b.focus,g:GL[b.focus],h:t(HEAD[b.focus]),s:t("{n} "+(b.focus==="w"?"ml":"g")+" to go today.").replace("{n}",fmtN(b.left))}
      :{id:n.kind,g:FGL[n.kind]||"bowl",h:fuelLine(n),s:""});});
  if(week)out.push({id:"w:"+week.kind,g:"spark",h:t(ledBy()?"Good to know":"Coach noticed"),s:weekSays(week)});
  return out;}

export {bodyNeeds, dayNotes, putAway};
