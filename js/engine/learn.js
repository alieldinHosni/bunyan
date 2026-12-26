/* Bunyan — what it has learned about this person
   Owner, 26 Dec: "the more the user use Bunyan the more stronger the apps gets and be more specific and
   customized … it always learn from your choices, from your training, from your food … start analyze the
   pattern and expect the right decision more and more."

   A pattern is only here if it passes three tests:
     it is seen     enough times, over enough weeks, to be a habit and not a coincidence (each below
                    says how many; the counts are ours);
     it is used     something in the app decides differently because of it, and the line says what. A
                    pattern nothing acts on is trivia, and is not listed;
     it is theirs   nothing is used until they have said it is right (owner: "the option to accept and
                    deny"). Each is asked once on the Coach page, one at a time, and all of them are in
                    Settings, "What I have learned about you", where a yes or a no can be changed.
   Nothing learned is stored. It is read again from the log each time, so a habit that ends stops being
   one, and deleting the log deletes what was learned. Only the person's own answers are kept
   (S.learnOk a yes, to that very thing; S.unlearn a no, half a year), and how often each kind of advice was taken or put off (S.advice).

   learned() → [{id, area, say, seen, use, …what the decision needs}]. Reads the state; no DOM. */
import {t} from "../i18n/dict.js";
import {dataRev, S} from "../state.js";
import {fmtN, num, today} from "../util.js";
import {exName} from "../i18n/exnames.js";
import {isActivity} from "../data/activities.js";
import {exRec} from "../data/exercises.js";
import {addDays, wdName} from "./schedule.js";
import {e1rm} from "../coach/util.js";

function fill(s,o){Object.keys(o).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
function gap(a,b){return Math.round((Date.parse(b)-Date.parse(a))/864e5);}
function mean(l){return l.length?l.reduce(function(a,b){return a+b;},0)/l.length:0;}
function wdOf(iso){return new Date(iso+"T00:00:00Z").getUTCDay()||7;}
function lifted(n){var now=today();return (S.sessions||[]).filter(function(s){var g=gap(s.date,now);return g>=0&&g<=n&&(s.entries||[]).some(function(e){return !isActivity(e.name)&&(e.sets||[]).length;});});}

/* The weekdays they really train on, over the finished days of the last eight weeks: five weeks and ten
   workouts at least, and a clear line between the days that happen (six in ten of the times that day
   came round) and those that do not (three in ten). */
function daysTrait(){
  var now=today(),ss=lifted(55).filter(function(s){return s.date<now;}),first=ss.reduce(function(a,s){return !a||s.date<a?s.date:a;},"");
  if(!first||gap(first,now)<35||ss.length<10)return null;
  var c={},of={},seen={};for(var i=1;i<=gap(first,now);i++){var w0=wdOf(addDays(now,-i));of[w0]=(of[w0]||0)+1;}
  ss.forEach(function(s){var k=s.date;if(seen[k])return;seen[k]=1;var w=wdOf(k);c[w]=(c[w]||0)+1;});
  var on=[],mid=0;for(var w=1;w<=7;w++){var r=(c[w]||0)/(of[w]||1);if(r>=.6)on.push(w);else if(r>.3)mid++;}
  if(on.length<2||on.length>6||mid)return null;
  return {id:"days",area:"train",days:on,say:fill(t("You train on {d}."),{d:on.map(function(w){return wdName(w,true);}).join(t(", "))}),
    seen:fill(t("{n} workouts in the last {w} weeks."),{n:Object.keys(seen).length,w:Math.ceil(gap(first,now)/7)}),use:t("Plans I build use these days, unless you pick others.")};}
/* The same lift traded for the same other one, three times in twelve weeks, for no reason given (it did
   not hurt, they were not away), and never done again since. One choice for a lift: the usual one. */
function swapTraits(){
  var by={},done={},sw={};lifted(84).sort(function(a,b){return a.date<b.date?-1:1;}).forEach(function(s,i){(s.entries||[]).forEach(function(e){
    if(!(e.sets||[]).length)return;done[e.name]=i;if(!e.swapFor||e.swapFor===e.name||e.swapWhy)return;
    var o=by[e.swapFor]=by[e.swapFor]||{};o[e.name]=(o[e.name]||0)+1;sw[e.swapFor]=i;});});
  return Object.keys(by).map(function(x){var y=Object.keys(by[x]).sort(function(a,b){return by[x][b]-by[x][a];})[0];return {x:x,y:y,n:by[x][y]};})
    .filter(function(o){return o.n>=3&&!(done[o.x]>=sw[o.x])&&usableNow(o.y);}).slice(0,3).map(function(o){
    return {id:"swap:"+o.x,area:"train",from:o.x,to:o.y,say:fill(t("You choose {y} over {x}."),{y:exName(o.y),x:exName(o.x)}),seen:fill(t("{n} times in the last twelve weeks."),{n:o.n}),
      use:t("Plans I build start from the one you choose.")};});}
function usableNow(n){return !S.gear||!(exRec(n)||{}).e||(exRec(n)||{}).e==="Bodyweight"||S.gear.indexOf(exRec(n).e)>=0;}
/* Whole days of food in six weeks, by weekday. */
function eaten(r){var k=0,p=0,m={};Object.keys(r.meals||{}).forEach(function(q){((r.meals[q]&&r.meals[q].items)||[]).forEach(function(i){k+=num(i.kcal);p+=num(i.p);m[q]=(m[q]||0)+num(i.p);});});return {k:k,p:p,m:m,n:Object.keys(m).length};}
/* A day with a meal missing says nothing of how much they eat: two meals, and three fifths of the target. */
function foodDays(n){var out=[],lo=Math.max(900,num((S.goals||{}).kcal)*.6);for(var i=1;i<=n;i++){var d=addDays(today(),-i),e=eaten((S.days||{})[d]||{});if(e.n>=2&&e.k>=lo){e.d=d;out.push(e);}}return out;}
/* One or two weekdays that eat well over the others: four of each at least, 18% and 300 kcal more. */
function bigDayTrait(l){
  var g=num((S.goals||{}).kcal);if(l.length<20||!g)return null;
  var by={};l.forEach(function(x){var w=wdOf(x.d);(by[w]=by[w]||[]).push(x.k);});
  var big=Object.keys(by).filter(function(w){if(by[w].length<4)return false;var rest=[];l.forEach(function(x){if(wdOf(x.d)!==+w)rest.push(x.k);});var a=mean(by[w]),b=mean(rest);
    /* As many meals logged on it as on the others, or it is the log that is bigger, not the day. */
    var mc=function(on){return mean(l.filter(function(x){return (wdOf(x.d)===+w)===on;}).map(function(x){return x.n;}));};if(mc(true)>mc(false)+.4)return false;
    return a>=b*1.18&&a-b>=300&&by[w].filter(function(k){return k>b*1.05;}).length>=by[w].length*.75;}).map(Number);
  if(!big.length||big.length>2)return null;
  var up=mean(l.filter(function(x){return big.indexOf(wdOf(x.d))>=0;}).map(function(x){return x.k;})),lo=mean(l.filter(function(x){return big.indexOf(wdOf(x.d))<0;}).map(function(x){return x.k;}));
  return {id:"bigday",area:"food",days:big,up:Math.round(up),lo:Math.round(lo),say:fill(t("You eat about {k} kcal more on {d}."),{k:fmtN(Math.round((up-lo)/50)*50),d:big.map(function(w){return wdName(w,true);}).join(t(" and "))}),
    seen:fill(t("Over {n} days of food in the last six weeks."),{n:l.length}),use:t("When your weight does not move, I look there first.")};}
/* The meal that brings the least protein, when the day comes up short of it. */
function thinMealTrait(l){
  var g=num((S.goals||{}).p),x=l.slice(0,28);if(x.length<10||!g||mean(x.map(function(d){return d.p;}))>=g*.85)return null;
  var by={};x=x.filter(function(d){return d.p<g*.85;});x.forEach(function(d){Object.keys(d.m).forEach(function(q){(by[q]=by[q]||[]).push(d.m[q]);});});
  var q=Object.keys(by).filter(function(k){return !/snack/i.test(k)&&by[k].length>=8&&mean(by[k])<15;}).sort(function(a,b){return mean(by[a])-mean(by[b]);})[0];
  return q?{id:"thinmeal",area:"food",meal:q,p:Math.round(mean(by[q])),say:fill(t("Your {m} has little protein: about {p} g."),{m:t(q).toLowerCase(),p:Math.round(mean(by[q]))}),
    seen:fill(t("{n} of them in the last four weeks, on days that ended under your protein."),{n:by[q].length}),use:t("When you are short of protein, that is the meal I start with.")}:null;}
/* What a short night does to them: the best set of each lift against its own usual, after nights
   under six hours and after nights of seven or more. Six of each at least, twelve weeks. */
function sleepTrait(){
  var ss=lifted(84),base={},A=[],B=[];
  ss.forEach(function(s){s.entries.forEach(function(e){if(isActivity(e.name))return;var b=0;(e.sets||[]).forEach(function(x){if(!x.wu)b=Math.max(b,e1rm(num(x.w),num(x.r))||0);});if(b)(base[e.name]=base[e.name]||[]).push({d:s.date,b:b});});});
  /* Each against the two sessions either side of it, so getting stronger over the weeks is not read as sleep. */
  var day={};Object.keys(base).forEach(function(n){var l=base[n].sort(function(a,b){return a.d<b.d?-1:1;});l.forEach(function(x,i){var o=l.slice(Math.max(0,i-2),i).concat(l.slice(i+1,i+3));if(o.length<3)return;(day[x.d]=day[x.d]||[]).push(x.b/mean(o.map(function(y){return y.b;}))-1);});});
  Object.keys(day).forEach(function(d){var z=num(((S.days||{})[d]||{}).sleep);if(!z)return;if(z<6)A.push(mean(day[d]));else if(z>=7)B.push(mean(day[d]));});
  if(A.length<6||B.length<6)return null;
  var df=mean(A)-mean(B),sd=Math.sqrt(mean(A.map(function(x){return Math.pow(x-mean(A),2);}))/A.length+mean(B.map(function(x){return Math.pow(x-mean(B),2);}))/B.length);
  if(df<=-.02&&df<=-2*sd)return {id:"sleepfx",area:"train",pct:Math.round(-df*100),say:fill(t("After a short night you lift about {n}% less."),{n:Math.round(-df*100)}),
    seen:fill(t("{a} workouts after short nights, against {b} after good ones."),{a:A.length,b:B.length}),use:t("I count your sleep for more when I look for a reason.")};
  return null;}
/* Advice always put off: three times or more in ninety days, and not once taken. Said later in the
   queue; what is about their safety is neither counted nor moved (SAFE, js/engine/head.js later). */
var KIND={food:"what to eat",train:"changing your training",cardio:"cardio",log:"logging more"},SAFE=/^(learn-|fast-loss|kcal-steep|no-cut|goal-reached|deficit-volume|meals-not|pain|sleep-short|preg-|birth-|why-)/;
function fresh(l){var now=today();return (l||[]).filter(function(d){return gap(d,now)<=90;});}
function adviceTraits(){
  var a=S.advice||{};return Object.keys(a).filter(function(k){return KIND[k]&&fresh(a[k].n).length>=3&&!fresh(a[k].y).length;}).map(function(k){
    return {id:"advice:"+k,area:"coach",kind:k,say:fill(t("You usually pass on advice about {k}."),{k:t(KIND[k])}),seen:fill(t("Put off {n} times, never taken."),{n:fresh(a[k].n).length}),use:t("I say it less often, and never leave out what matters for your safety.")};});}
function kindOfAdvice(id,area){return SAFE.test(id)?"":/^cardio/.test(id)?"cardio":/^(food|weigh)-gap$/.test(id)?"log":area==="food"?"food":"train";}
/* Counted as it happens (js/ui/handlers/coach.js): the days it was taken (y) and put off (n). Gives back
   what takes it out again, for an Undo. */
function heard(id,area,yes){var k=kindOfAdvice(id,area);if(!k)return function(){};
  var o=S.advice=S.advice||{},x=o[k]=o[k]||{y:[],n:[]},f=yes?"y":"n";x[f]=fresh(x[f]).concat([today()]).slice(-20);
  return function(){var z=((S.advice||{})[k]||{})[f];if(z)z.pop();};}

/* Half a year: longer than any pattern looks back, so one that returns was seen again since. */
function off(id){var d=(S.unlearn||{})[id];return !!d&&gap(d,today())<=180;}
function unlearn(id){S.unlearn=Object.assign({},S.unlearn);S.unlearn[id]=today();}
/* What a yes was said to: the days themselves, that lift, that meal. If it becomes something else, it is
   asked again. */
function what(x){return [x.days,x.to,x.meal,x.kind,x.pct!=null?"pct":""].map(function(v){return v==null?"":String(v);}).join("/");}
function accept(id){var x=all().filter(function(q){return q.id===id;})[0];if(!x)return;
  S.learnOk=Object.assign({},S.learnOk);S.learnOk[id]=what(x);S.learnAt=today();if(S.unlearn)delete S.unlearn[id];}
function deny(id){unlearn(id);S.learnAt=today();if(S.learnOk)delete S.learnOk[id];}
var M={k:null,v:[]};
/* Everything seen, each with where it stands: state "ask", "yes" or "no". */
function all(){
  var k=[dataRev(),today(),S.prefs&&S.prefs.lang,(S.sessions||[]).length,JSON.stringify([S.unlearn,S.learnOk,S.advice,S.goals])].join("|");if(M.k===k&&M.s===S)return M.v;
  var l=foodDays(42),out=[];
  [daysTrait,function(){return bigDayTrait(l);},function(){return thinMealTrait(l);},sleepTrait].forEach(function(f){try{var x=f();if(x)out.push(x);}catch(e){}});
  try{out=out.concat(swapTraits(),adviceTraits());}catch(e){}
  out.forEach(function(x){x.state=off(x.id)?"no":(S.learnOk||{})[x.id]===what(x)?"yes":"ask";});
  M={k:k,s:S,v:out};return out;}
/* What decisions may use: only what they said yes to. */
function learned(){return all().filter(function(x){return x.state==="yes";});}
function trait(id){return learned().filter(function(x){return x.id===id;})[0]||null;}
/* The one to ask about on the Coach page: one at a time, three days apart. */
function toAsk(){if(S.learnAt&&gap(S.learnAt,today())<3)return null;return all().filter(function(x){return x.state==="ask";})[0]||null;}

export {accept, all as allLearned, deny, heard, kindOfAdvice, learned, toAsk, trait, unlearn};
