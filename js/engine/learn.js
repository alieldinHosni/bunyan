/* Bunyan — what it has learned about this person
   Owner, 26 Dec: "the more the user use Bunyan the more stronger the apps gets and be more specific and
   customized … it always learn from your choices, from your training, from your food … start analyze the
   pattern and expect the right decision more and more."

   A pattern is only here if it passes three tests:
     it is seen     enough times, over enough weeks, to be a habit and not a coincidence (each below
                    says how many; the counts are ours);
     it is used     something in the app decides differently because of it, and the line says what. A
                    pattern nothing acts on is trivia, and is not listed;
     it is theirs   every one is shown in "What the coach remembers", with where it was seen, and "Not
                    true" turns it off everywhere at once.
   Nothing learned is stored. It is read again from the log each time, so a habit that ends stops being
   one, and deleting the log deletes what was learned. Only the person's own "not true" is kept
   (S.unlearn, ninety days), and how often each kind of advice was taken or put off (S.advice).

   learned() → [{id, area, say, seen, use, …what the decision needs}]. Reads the state; no DOM. */
import {t} from "../i18n/dict.js";
import {dataRev, S} from "../state.js";
import {fmtN, num, today} from "../util.js";
import {exName} from "../i18n/exnames.js";
import {isActivity} from "../data/activities.js";
import {addDays, wdName} from "./schedule.js";
import {e1rm} from "../coach/util.js";

function fill(s,o){Object.keys(o).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
function gap(a,b){return Math.round((Date.parse(b)-Date.parse(a))/864e5);}
function mean(l){return l.length?l.reduce(function(a,b){return a+b;},0)/l.length:0;}
function wdOf(iso){return new Date(iso+"T00:00:00Z").getUTCDay()||7;}
function lifted(n){var now=today();return (S.sessions||[]).filter(function(s){var g=gap(s.date,now);return g>=0&&g<=n&&(s.entries||[]).some(function(e){return !isActivity(e.name)&&(e.sets||[]).length;});});}

/* The weekdays they really train on: eight weeks, five of them trained at least, and a clear line
   between the days that happen (six weeks in ten) and those that do not (three in ten). */
function daysTrait(){
  var ss=lifted(56),first=ss.reduce(function(a,s){return !a||s.date<a?s.date:a;},""),wk=first?Math.floor(gap(first,today())/7)+1:0;
  if(wk<5||ss.length<10)return null;
  var c={},seen={};ss.forEach(function(s){var k=s.date;if(seen[k])return;seen[k]=1;var w=wdOf(k);c[w]=(c[w]||0)+1;});
  var on=[],mid=0;for(var w=1;w<=7;w++){var r=(c[w]||0)/wk;if(r>=.6)on.push(w);else if(r>.3)mid++;}
  if(on.length<2||on.length>6||mid)return null;
  return {id:"days",area:"train",days:on,say:fill(t("You train on {d}."),{d:on.map(function(w){return wdName(w,true);}).join(t(", "))}),
    seen:fill(t("{n} workouts in the last {w} weeks."),{n:ss.length,w:wk}),use:t("Plans I build use these days, unless you pick others.")};}
/* The same lift traded for the same other one, three times in twelve weeks, and never done itself since. */
function swapTraits(){
  var by={},last={};lifted(84).sort(function(a,b){return a.date<b.date?-1:1;}).forEach(function(s){(s.entries||[]).forEach(function(e){
    if(!(e.sets||[]).length)return;if(e.swapFor&&e.swapFor!==e.name){var k=e.swapFor+"|"+e.name;by[k]=(by[k]||0)+1;last[e.swapFor]=s.date+"s";}else last[e.name]=s.date+"d";});});
  return Object.keys(by).filter(function(k){return by[k]>=3&&/s$/.test(last[k.split("|")[0]]||"");}).slice(0,3).map(function(k){var p=k.split("|");
    return {id:"swap:"+p[0],area:"train",from:p[0],to:p[1],say:fill(t("You choose {y} over {x}."),{y:exName(p[1]),x:exName(p[0])}),seen:fill(t("{n} times in the last twelve weeks."),{n:by[k]}),
      use:t("Plans I build start from the one you choose.")};});}
/* Whole days of food in six weeks, by weekday. */
function eaten(r){var k=0,p=0,m={};Object.keys(r.meals||{}).forEach(function(q){((r.meals[q]&&r.meals[q].items)||[]).forEach(function(i){k+=num(i.kcal);p+=num(i.p);m[q]=(m[q]||0)+num(i.p);});});return {k:k,p:p,m:m,n:Object.keys(m).length};}
function foodDays(n){var out=[];for(var i=1;i<=n;i++){var d=addDays(today(),-i),e=eaten((S.days||{})[d]||{});if(e.n>=2&&e.k>=900){e.d=d;out.push(e);}}return out;}
/* One or two weekdays that eat well over the others: four of each at least, 18% and 300 kcal more. */
function bigDayTrait(l){
  var g=num((S.goals||{}).kcal);if(l.length<20||!g)return null;
  var by={};l.forEach(function(x){var w=wdOf(x.d);(by[w]=by[w]||[]).push(x.k);});
  var big=Object.keys(by).filter(function(w){if(by[w].length<4)return false;var rest=[];l.forEach(function(x){if(wdOf(x.d)!==+w)rest.push(x.k);});var a=mean(by[w]),b=mean(rest);
    return a>=b*1.18&&a-b>=300&&by[w].filter(function(k){return k>b*1.05;}).length>=by[w].length*.75;}).map(Number);
  if(!big.length||big.length>2)return null;
  var up=mean(l.filter(function(x){return big.indexOf(wdOf(x.d))>=0;}).map(function(x){return x.k;})),lo=mean(l.filter(function(x){return big.indexOf(wdOf(x.d))<0;}).map(function(x){return x.k;}));
  return {id:"bigday",area:"food",days:big,up:Math.round(up),lo:Math.round(lo),say:fill(t("You eat about {k} kcal more on {d}."),{k:fmtN(Math.round((up-lo)/50)*50),d:big.map(function(w){return wdName(w,true);}).join(t(" and "))}),
    seen:fill(t("Over {n} days of food in the last six weeks."),{n:l.length}),use:t("When your weight does not move, I look there first.")};}
/* The meal that brings the least protein, when the day comes up short of it. */
function thinMealTrait(l){
  var g=num((S.goals||{}).p),x=l.slice(0,28);if(x.length<10||!g||mean(x.map(function(d){return d.p;}))>=g*.85)return null;
  var by={};x.forEach(function(d){Object.keys(d.m).forEach(function(q){(by[q]=by[q]||[]).push(d.m[q]);});});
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
  if(Math.abs(df)<.01&&sd<.01)return {id:"sleepfx",area:"train",pct:0,say:t("One short night does not change what you lift."),
    seen:fill(t("{a} workouts after short nights, against {b} after good ones."),{a:A.length,b:B.length}),use:t("I count your sleep for less when I look for a reason.")};
  return null;}
/* Advice always put off: three times or more, never once taken. Said later, and never when it is
   about their safety (js/engine/head.js). */
var KIND={food:"what to eat",train:"changing your training",cardio:"cardio",log:"logging more"};
function adviceTraits(){
  var a=S.advice||{};return Object.keys(a).filter(function(k){return a[k].n>=3&&!a[k].y&&KIND[k];}).map(function(k){
    return {id:"advice:"+k,area:"coach",kind:k,say:fill(t("You usually pass on advice about {k}."),{k:t(KIND[k])}),seen:fill(t("Put off {n} times, never taken."),{n:a[k].n}),use:t("I say it less often, and never leave out what matters for your safety.")};});}
/* Counted as it happens (js/ui/handlers/coach.js): y taken, n put off. */
function kindOfAdvice(id,area){return /^cardio/.test(id)?"cardio":/gap$|^weigh|^food-gap/.test(id)?"log":area==="food"?"food":"train";}
function heard(id,area,yes){var k=kindOfAdvice(id,area),o=S.advice=S.advice||{},x=o[k]=o[k]||{y:0,n:0};if(yes)x.y++;else x.n++;}

function off(id){var d=(S.unlearn||{})[id];return !!d&&gap(d,today())<=90;}
function unlearn(id){S.unlearn=Object.assign({},S.unlearn);S.unlearn[id]=today();}
var M={k:null,v:[]};
function learned(){
  var k=[dataRev(),today(),S.prefs&&S.prefs.lang,(S.sessions||[]).length,JSON.stringify([S.unlearn,S.advice,S.goals])].join("|");if(M.k===k&&M.s===S)return M.v;
  var l=foodDays(42),out=[];
  [daysTrait,function(){return bigDayTrait(l);},function(){return thinMealTrait(l);},sleepTrait].forEach(function(f){try{var x=f();if(x)out.push(x);}catch(e){}});
  try{out=out.concat(swapTraits(),adviceTraits());}catch(e){}
  M={k:k,s:S,v:out.filter(function(x){return !off(x.id);})};return M.v;}
function trait(id){return learned().filter(function(x){return x.id===id;})[0]||null;}

export {heard, kindOfAdvice, learned, trait, unlearn};
