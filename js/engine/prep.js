/* Bunyan — the coach's warm-up and cool-down for this person, today (owner, 26 Dec: "the one who should decide the warm
   up or the static stretches and cool down is the coach … not like standard templates … different for different types of
   training and activities")
   js/engine/warmup.js holds the rules; this reads who they are and how today is from the state, so the workout's own page,
   the finish page and the chat all give the same answer. Two other models, one as a strength coach and physiotherapist,
   set the rules with us; what is the book's and what is our judgement is said there.
     warmFor(session)  before        coolOf(entries)  after        noteTicks(session)  what they tick and pass over */
import {S, travelGear} from "../state.js";
import {num, today} from "../util.js";
import {birthDays} from "../data/goals.js";
import {addDaysISO} from "./dayplan.js";
import {barKg, inDeload, recommend} from "./formulas.js";
import {avoids, limitsOf} from "./plan.js";
import {birthStage, rulesFor} from "./conditions.js";
import {correctiveFor} from "./corrective.js";
import {cooldownFor, warmupFor} from "./warmup.js";
import {isActivity} from "../data/activities.js";
import {muscleOf} from "../data/exercises.js";

/* The weight the first set of an exercise will be done at: the recommendation
   from last time, or the plan's starting weight. 0 when neither is known. */
function workKg(e){
  var r=null;try{r=recommend(e);}catch(err){}
  return (r&&num(r.w))||num(e.planned&&e.planned.w0)||0;}
/* Passed over twice while others were ticked, and not ticked since. */
function skipped(){var k=S.prep||{},o={};Object.keys(k).forEach(function(n){if(num(k[n].s)>=2)o[n]=1;});return o;}
function whoNow(a){
  var p=S.profile||{},R=rulesFor(p)||{},now=today(),d=(S.days||{})[now]||{},ids=R.ids||[],h=p.health||[],g=[p.goal].concat(p.goals2||[]),bs=birthStage(p);
  var has=function(re){return ids.some(function(i){return re.test(i);});};
  var lastS=(S.sessions||[]).filter(function(s){return s.date<now&&(s.entries||[]).length;})[0],away=lastS?Math.round((Date.parse(now)-Date.parse(lastS.date))/864e5):0;
  return {age:num(p.age),level:p.level||"",idle:p.job==="desk"&&(p.level==="new"||p.level==="some"),back:!!p.back&&(S.sessions||[]).filter(function(s){return !p.lapseAt||s.date>=p.lapseAt;}).length<6||away>=28,
    mins:num(p.mins),mobility:g.indexOf("mobility")>=0,athletic:g.indexOf("athletic")>=0,light:inDeload(),ready:a&&num(a.ready),sore:num(d.sore),
    short:p.stress==="high"||num(d.sleep)>0&&num(d.sleep)<6||!num(d.sleep)&&num(p.sleep)>0&&num(p.sleep)<6,
    heart:h.indexOf("heart")>=0||h.indexOf("chest")>=0||h.indexOf("dizzy")>=0||has(/hypertension|heart/),
    nojump:!!R.noPlyo||!!R.screen||num(p.age)>=65||has(/arthrit|obes/)||bs==="first"||bs==="build",noroll:has(/diabet|osteo|vascular|varicose|pregnan|obes/),bones:has(/osteoporosis/),sits:!!R.noFloor,
    skipped:skipped(),turn:a&&a.dayId?(S.sessions||[]).filter(function(s){return s.dayId===a.dayId;}).length:(S.sessions||[]).length};}

/* Which half of the body each thing seen in the squat check belongs to: worked on only when the day loads it. */
var LOWF=/feet_turn|knees_in|low_back|forward_lean/,LEGS=/Quads|Hamstrings|Glutes|Adductors|Calves/;
function fixFor(entries,avoid){
  var f=(S.profile||{}).faults||[];if(!f.length)return null;
  var lo=false,up=false;entries.forEach(function(e){if(isActivity(e.name))return;var m=muscleOf(e.name);if(LEGS.test(m))lo=true;else if(m!=="Core")up=true;});
  var on=f.filter(function(x){return LOWF.test(x)?lo:x==="ohsa_arms_forward"?up||lo:up;});
  return on.length?correctiveFor(on,{avoid:avoid}):null;}
function ctxFor(entries,a){
  var lim=limitsOf(S.profile),av=function(n){return avoids(n,lim);};
  return {work:workKg,gear:travelGear()||S.gear||null,bar:barKg(),limits:lim,avoid:av,fix:fixFor(entries,av),who:whoNow(a)};}
/* The first six weeks after a birth have their own start (js/engine/conditions.js): no warm-up is laid over it. */
function warmFor(a){if(!a||!a.entries||birthDays(S.profile||{})!=null&&birthStage(S.profile)==="first")return null;return warmupFor(a.entries,ctxFor(a.entries,a));}
function coolOf(entries,a){if(birthStage(S.profile||{})==="first")return null;return cooldownFor(entries,ctxFor(entries,a));}

/* At the end: which of the moves shown they did. Only a warm-up they used says anything: with none ticked, nothing is
   learned. A tick wipes the count; two passed over in a row and the coach offers another in its place. */
function noteTicks(a){
  var done=a&&a.wuDone||{};if(!a||a.past||!Object.keys(done).some(function(n){return n!=="wp";}))return;
  var w=null;try{w=warmFor(a);}catch(e){}if(!w)return;
  var k=S.prep=S.prep||{};w.drills.forEach(function(d){if(done[d.name])delete k[d.name];else k[d.name]={s:Math.min(9,num((k[d.name]||{}).s)+1),d:today()};});
  /* A month later it may be offered again. */
  Object.keys(k).forEach(function(n){if(k[n].d&&k[n].d<addDaysISO(today(),-28))delete k[n];});}
export {coolOf, noteTicks, warmFor, whoNow};
