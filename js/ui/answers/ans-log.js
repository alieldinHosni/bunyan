/* Bunyan — the coach's answers: any question about their own log, in words (js/engine/logq.js reads and
   looks it up), what it knows and has learned about them, and the one thing to do first.
   An answer says the figure, what it is against (their target, or the days before), and how many days it
   rests on; a comparison under one part in twenty is called the same. */
import {t, tm} from "../../i18n/dict.js";
import {act, fill, l, list, n, p, uiLang} from "./kit.js";
import {S} from "../../state.js";
import {fmtW} from "../../units.js";
import {fmtN, num, pretty, today} from "../../util.js";
import {wdName} from "../../engine/schedule.js";
import {work} from "../../engine/logq.js";
import {allLearned} from "../../engine/learn.js";
import {listFacts} from "../../coach/context.js";
import {goalOf, noCut} from "../../data/goals.js";
import {lastWeight} from "../../engine/formulas.js";
import {headOn} from "../../engine/head.js";
import {checkPlansAll} from "../../engine/plancheck.js";

function r1(x){return Math.round(x*10)/10;}
/* A figure of each kind, as it is said. */
function val(m,v){
  return m==="sleep"?fill(t("{n} hours"),{n:r1(v)}):m==="kcal"?fill(t("{n} kcal"),{n:fmtN(Math.round(v/10)*10)}):m==="protein"||m==="carbs"||m==="fat"?fill(t("{n} g"),{n:Math.round(v)})
    :m==="water"?fill(t("{n} litres"),{n:r1(v/1000)}):m==="steps"?fill(t("{n} steps"),{n:fmtN(v>=1000?Math.round(v/100)*100:Math.round(v))}):m==="weight"?fmtW(r1(v)):m==="mins"?fill(t("{n} minutes"),{n:Math.round(v)})
    :m==="volume"?fmtW(Math.round(v)):m==="sets"?fill(t(Math.round(v)===1?"1 set":"{n} sets"),{n:fmtN(Math.round(v))}):fill(t(v===1?"1 workout":"{n} workouts"),{n:fmtN(v)});}
/* "You sleep {v} a night on average." */
var AVG={sleep:"You sleep {v} a night on average.",kcal:"You eat {v} a day on average.",protein:"You eat {v} of protein a day on average.",carbs:"You eat {v} of carbs a day on average.",fat:"You eat {v} of fat a day on average.",
  water:"You drink {v} a day on average.",steps:"You take {v} a day on average.",mins:"Your workouts take {v} on average.",weight:"Your weight averaged {v}."};
var WHAT={sleep:"Sleep",kcal:"Calories",protein:"Protein",carbs:"Carbs",fat:"Fat",water:"Water",steps:"Steps",mins:"Workout length",weight:"Weight",workouts:"Workouts",volume:"Volume",sets:"Sets"};
var SPAN={today:"today",yesterday:"yesterday",week:"this week",lastweek:"last week",month:"this month",lastmonth:"last month",monthbefore:"the month before",weekbefore:"the week before",all:"your whole log"};
function spanName(o){var s=o.span;if(!s){var w=Math.round((Date.parse(o.to)-Date.parse(o.from))/6048e5);return fill(t(w<=1?"the last week":"the last {n} weeks"),{n:w});}
  return s.key==="n"?fill(t(s.n===1?"yesterday":"the last {n} days"),{n:s.n}):t(SPAN[s.key]);}
/* What it rests on, last and small. */
function cm(){return uiLang()==="ar"?"، ":", ";}
function rests(a,o){
  var s=o.kind==="day"?"":fill(t(o.n===1?"From 1 day in your log":"From {n} days in your log"),{n:o.n})+cm()+spanName(o)+(o.wd?cm()+fill(t("{d} only"),{d:wdName(o.wd,true)}):"")+"."+(o.part?" "+fill(t(o.part===1?"1 day with only part of its food logged is left out.":"{n} days with only part of their food logged are left out."),{n:o.part}):"");
  if(s)n(a,s);return a;}
var OPEN={sleep:["Log sleep",{"data-sheet":"sleep"}],kcal:["Open Food",{"data-tab":"food"}],protein:["Open Food",{"data-tab":"food"}],carbs:["Open Food",{"data-tab":"food"}],fat:["Open Food",{"data-tab":"food"}],water:["Open Food",{"data-tab":"food"}],steps:["Log steps",{"data-sheet":"steps"}],weight:["Log weight",{"data-sheet":"weigh"}]};
function open(a,m){var x=OPEN[m]||["Open Training",{"data-tab":"train"}];return act(a,t(x[0]),x[1]);}
/* Against what is wanted of it: how often it was met. */
function against(a,o){
  var m=o.q.m,g=o.goal;if(!g||o.hit==null||o.n<3)return;
  var near=m==="kcal"||m==="carbs"||m==="fat";
  p(a,m==="sleep"?fill(t("Seven hours or more on {k} of {n} nights. Adults need seven to nine."),{k:o.hit,n:o.n})
    :fill(t(near?"Your target is {g}: you were close to it on {k} of {n} days.":"Your target is {g}: you reached it on {k} of {n} days."),{g:val(m,g),k:o.hit,n:o.n}));}
function musName(o){return o.q.mus?tm(o.q.mus).trim().toLowerCase():"";}

function aLog(a,q,it){
  var o=work(it.lq),m=o.q.m,mus=musName(o),nm=t(WHAT[m]);a.lq=it.lq;a.lk=o.kind;
  if(o.kind==="none"){
    p(a,mus?fill(t("There is no {m} work in your log yet."),{m:mus}):fill(t("{w}: nothing logged yet, so there is nothing for me to count. Log it for a week or two and ask me again."),{w:nm}));return open(a,m);}
  if(o.kind==="partial"){
    p(a,fill(t(o.part===1?"{w}: 1 day logged in {s}, but only part of what was eaten: under 60% of your calories. Counted, it would look like you eat far less than you do.":"{w}: {n} days logged in {s}, but each only in part: one meal, or under 60% of your calories. Counted, they would look like you eat far less than you do."),{w:nm,n:o.part,s:spanName(o)}));
    p(a,t("Log a day whole, every meal, and I count it. Ask me about one day and I tell you what is on it."));return open(a,m);}
  if(o.kind==="few"){
    p(a,o.have>=1&&!o.n?fill(t("{w}: nothing logged for {s}."),{w:nm,s:spanName(o)}):fill(t("{w}: only {n} days to go by, too few to say. A couple more weeks of logging and I can."),{w:nm,n:o.n}));return open(a,m);}
  if(o.kind==="last"){
    var ago=o.ago===0?t("today"):o.ago===1?t("yesterday"):fill(t("{n} days ago"),{n:o.ago});
    p(a,mus?fill(t("You last trained {m} on {d}, {a}."),{m:mus,d:pretty(o.latest.d),a:ago}):m==="workouts"||m==="mins"||m==="volume"||m==="sets"?fill(t("Your last workout was on {d}, {a}."),{d:pretty(o.latest.d),a:ago})
      :fill(t("{w}: last logged on {d}, {a}: {v}."),{w:nm,d:pretty(o.latest.d),a:ago,v:val(m,o.latest.v)}));return a;}
  if(o.kind==="count"){
    if(!o.total&&/^(workouts|sets)$/.test(m)){p(a,mus?fill(t("{m}: not once in that time, by your log."),{m:tm(o.q.mus).trim()}):t("Not once in that time, by your log."));return open(a,m);}
    if(m==="sets")p(a,mus?fill(t("{n} sets for {m} in {s}, about {k} a week."),{n:o.total,m:mus,s:spanName(o),k:o.perWk}):fill(t("{n} sets in {s}, about {k} a week."),{n:fmtN(o.total),s:spanName(o),k:o.perWk}));
    else{p(a,mus?fill(t(o.total===1?"You trained {m} once in {s}.":"You trained {m} {n} times in {s}."),{m:mus,n:o.total,s:spanName(o)}):fill(t(o.total===1?"You trained once in {s}.":"You trained {n} times in {s}."),{n:o.total,s:spanName(o)}));
      if(o.weeks>=2)p(a,fill(t(!mus&&o.goal?"That is {k} a week, against the {g} you planned.":"That is {k} a week."),{k:o.perWk,g:o.goal}));
      if(o.was)p(a,Math.abs(o.was[1]-o.was[0])<=1?t("As steady in the second half as in the first."):t(o.was[1]>o.was[0]?"More often lately than at the start of it.":"Less often lately than at the start of it."));}
    return a;}
  if(o.kind==="days"){p(a,fill(t(o.n===1?"{w}: logged on 1 day in {s}.":"{w}: logged on {n} days in {s}."),{w:nm,n:o.n,s:spanName(o)}));return a;}
  if(o.kind==="perweek"){p(a,m==="volume"?fill(t("You lift about {v} a week in total, over {s}."),{v:val(m,o.perWk),s:spanName(o)}):mus?fill(t("About {k} sets a week for {m}, over {s}."),{k:r1(o.perWk),m:mus,s:spanName(o)}):fill(t("About {k} sets a week, over {s}."),{k:r1(o.perWk),s:spanName(o)}));return a;}
  if(o.kind==="sum"){p(a,fill(t("{w}: {v} in {s}."),{w:nm,v:val(m,o.total),s:spanName(o)}));return rests(a,o);}
  if(o.kind==="day"){var x=o.at||o.list[o.list.length-1];p(a,fill(t("{w} on {d}: {v}."),{w:nm,d:pretty(x.d),v:val(m,x.v)}));if(o.goal&&m!=="workouts")p(a,m==="sleep"?t(x.v>=7?"That is a full night.":"That is short: adults need seven to nine hours."):fill(t("Your target is {g}."),{g:val(m,o.goal)}));return a;}
  if(o.kind==="avg"||o.kind==="hit"){
    if(o.wd&&AVG[m])p(a,fill(t("On {d}: {v} on average."),{d:wdName(o.wd,true),v:val(m,o.avg)}));else p(a,fill(t(AVG[m]||"{v} on average."),{v:val(m,o.avg)}));
    against(a,o);return rests(a,o);}
  if(o.kind==="max"||o.kind==="min"){
    if(o.flat)p(a,fill(t("{w}: the same every time, {v}."),{w:nm,v:val(m,o.avg)}));
    else p(a,fill(t(o.kind==="max"?"{w}, the most: {v} on {d}.":"{w}, the least: {v} on {d}."),{w:nm,v:val(m,o.at.v),d:pretty(o.at.d)})+" "+fill(t("Your average is {v}."),{v:val(m,o.avg)}));
    return rests(a,o);}
  if(o.kind==="whichday"){
    var ds=o.days,hi=ds[0],lo=ds[ds.length-1],least=/(^| )(least|lowest|worst|fewest|less|skip|miss)( |$)|اقل|اسوا/.test(String(q||"").toLowerCase());
    if(o.counted){p(a,fill(t("You train most on {d}."),{d:list(ds.filter(function(x){return x.v>=hi.v*.8;}).map(function(x){return wdName(x.w,true);}))}));l(a,ds.map(function(x){return wdName(x.w,true)+": "+fill(t(x.v===1?"once":"{n} times"),{n:x.v});}));return rests(a,o);}
    if(o.flat){p(a,fill(t("{w}: much the same every day of the week, about {v}."),{w:nm,v:val(m,o.avg)}));return rests(a,o);}
    var pk=least?lo:hi,rest=ds.filter(function(x){return x!==pk;}),mr=rest.reduce(function(s,x){return s+x.v;},0)/rest.length;
    p(a,fill(t(least?"{w}: the least on {d}, {v}. Your other days average {o}.":"{w}: the most on {d}, {v}. Your other days average {o}."),{w:nm,d:wdName(pk.w,true),v:val(m,pk.v),o:val(m,mr)}));
    if(m==="kcal"&&!least&&o.goal&&hi.v>o.goal*1.15&&!noCut(S.profile))p(a,fill(t("That is {k} over your target for the day, enough to undo {n}% of a week's cut of 500 a day."),{k:val(m,hi.v-o.goal),n:Math.min(100,Math.round((hi.v-o.goal)/35))}));
    return rests(a,o);}
  if(o.kind==="weekend"){
    var wn=o.we.map(function(w){return wdName(w,true);}).join(t(" and "));
    if(o.counted){p(a,fill(t("{a} of your workouts were on {d}, {b} on the other days."),{a:o.a,b:o.b,d:wn}));return rests(a,o);}
    var df=o.a-o.b,same=Math.abs(df)<o.b*.05;
    p(a,same?fill(t("{w}: the same on {d} as on the other days, about {v}."),{w:nm,d:wn,v:val(m,o.b)}):fill(t(df>0?"{w}: more on {d}. {x} a day, against {y} on the other days.":"{w}: less on {d}. {x} a day, against {y} on the other days."),{w:nm,d:wn,x:val(m,o.a),y:val(m,o.b)}));return rests(a,o);}
  if(o.kind==="trend"||o.kind==="compare"){
    var A=o.names?t(SPAN[o.names[0]]):fill(t("the {n} days before"),{n:o.each}),B=o.names?t(SPAN[o.names[1]]):fill(t("the last {n} days"),{n:o.each}),d2=o.b-o.a;
    p(a,o.flat?fill(t("{w}: about the same. {y} in {b}, {x} in {a}."),{w:nm,y:val(m,o.b),b:B,x:val(m,o.a),a:A}):fill(t(d2>0?"{w}: up. {y} in {b}, from {x} in {a}.":"{w}: down. {y} in {b}, from {x} in {a}."),{w:nm,y:val(m,o.b),b:B,x:val(m,o.a),a:A}));
    if(o.names&&o.na!==o.nb&&m!=="weight")n(a,fill(t("Over {a} days logged and {b} days."),{a:o.na,b:o.nb}));else rests(a,o);return a;}
  if(o.kind==="effect")return aEffect(a,o);
  return null;}
/* "Does my sleep affect my lifts?": theirs, if the log has shown it (engine/learn.js); else why it cannot. */
function aEffect(a,o){
  var m=o.q.m,fx=m==="sleep"&&o.q.x==="lifts"?allLearned().filter(function(x){return x.id==="sleepfx";})[0]:null;
  if(fx){p(a,fx.say);n(a,fx.seen);return a;}
  if(o.same)p(a,fill(t("Your log can't show it: {w} is nearly the same every day, about {v}, so there is nothing to compare."),{w:t(WHAT[m]).toLowerCase(),v:val(m,o.avg||o.list.reduce(function(s,x){return s+x.v;},0)/o.n)}));
  else p(a,t(o.enough?"I looked, and your log shows no clear link either way.":"Too early to tell from your log. I need a few weeks with both good days and bad ones."));
  if(m==="sleep"&&o.q.x==="lifts")p(a,t("In general, yes: strength, effort and recovery all drop after short nights, and seven to nine hours is what most adults need."));
  else if(m==="protein"&&o.q.x==="lifts")p(a,t("In general, yes: muscle is built from it, so a long time under your target slows your lifts."));
  else if(m==="kcal"&&o.q.x==="weight")p(a,t("In general, it is what moves it: what you eat over weeks, against what you burn."));
  else if(m==="water"&&o.q.x==="lifts")p(a,t("In general, yes: being short of water makes the same weight feel heavier."));
  return a;}

/* What it knows: what they told the assessment and the chat, and what the log has shown. */
function aKnow(a,q,it){
  var P=S.profile||{},L=allLearned(),f=listFacts(S.context),only=it&&it.only;
  if(!only){
    var w=lastWeight()||num(P.weight),ag=num(P.age),li=[];
    li.push(fill(t("Your goal: {g}."),{g:t(goalOf(P.goal).label)}));
    if(ag||P.height||w)li.push([ag?fill(t("{n} years old"),{n:ag}):"",P.height?P.height+" "+t("cm"):"",w?fmtW(w):""].filter(Boolean).join(", ")+".");
    if(P.days)li.push(fill(t("You train {d} days a week, about {m} minutes."),{d:P.days,m:P.mins||60}));
    if(P.birth&&P.birth.at)li.push(fill(t("You had a baby {n} weeks ago."),{n:Math.floor((Date.parse(today())-Date.parse(P.birth.at))/6048e5)}));
    if((P.limits||[]).length)li.push(fill(t("I work around: {l}."),{l:list((P.limits||[]).map(function(x){return ({arm1:t("one arm you can't use"),leg1:t("one leg you can't use"),legs0:t("your legs")})[x]||t(x.charAt(0).toUpperCase()+x.slice(1)).toLowerCase();}))}));
    p(a,t("What you told me:"));l(a,li.concat(f.map(function(x){return "“"+x.text+"”";})));}
  var on=L.filter(function(x){return x.state==="yes";}),ask=L.filter(function(x){return x.state==="ask";});
  if(on.length){p(a,t("What I learned from your log, and use:"));l(a,on.map(function(x){return x.say;}));}
  if(ask.length){p(a,t("What I noticed, and will not use until you say it is right:"));l(a,ask.map(function(x){return x.say;}));}
  if(!on.length&&!ask.length)p(a,t(only?"Nothing yet. The more you log, the more I learn: your real training days, the lifts you prefer, how you eat over the week.":"From your log I have not learned a habit yet. It takes a few weeks."));
  else act(a,t("Review what I learned"),{"data-sheet":"set_learned"});
  if(!only&&f.length)act(a,t("What the coach remembers"),{"data-sheet":"coachmem"});
  return a;}

/* "What should I do?", with nothing said before it: the first thing on the coach's own list. */
function aFocus(a){
  var ids=headOn("coach").map(function(x){return x.id;}),f=checkPlansAll().filter(function(x){return x.id!=="learn-ask"&&ids.indexOf(x.id)>=0;}).sort(function(x,y){return ids.indexOf(x.id)-ids.indexOf(y.id);})[0];
  if(!f){p(a,t("Nothing needs changing right now: keep your workouts, your protein and your sleep where they are."));return a;}
  if(f.options&&f.head){p(a,t("I need one thing from you first:")+" "+f.head);return act(a,t("See it on Coach"),{"data-tab":"coach"});}
  p(a,fill(t("One thing first: {x}."),{x:String(f.head||f.title).replace(/[.!]$/,"")}));if(f.why)p(a,f.why);
  return act(a,t("See it on Coach"),{"data-tab":"coach"});}

export {aFocus, aKnow, aLog, val};
