/* Bunyan — the coach reasons
   Owner, 26 Dec: "there might be option to combine multiple data or info together to conclude a new
   fact, this is art of thinking … the case could be not crystal clear by the book … give it as much
   probability as possible, and train it how to take the right and accurate decision."

   Every other reading in the app is one measure against one line in the book. This one asks why. A
   lift that has stopped, or a scale that will not move, has many possible causes, and each leaves
   traces in different places: a short night, a set that felt harder, a day not logged. So:

     1. Facts are gathered from the log, each from its own place, each true or not said at all.
        A thing that was never logged is not a fact either way.
     2. Each fact makes some causes likelier and others less (the weights below), and they add up,
        as odds do (Bayes' rule, the weights being the log of how much likelier). "Something else"
        is always one of the causes, so a thin case stays a thin case.
     3. A conclusion needs a cause well ahead of the rest AND either two facts that point to it from
        different places, or one strong fact with at least three of the other causes ruled out by facts
        of their own (what is left when the rest is checked). One fact alone is never a conclusion.
     4. Short of that, the one question that would settle most is asked (the answer that leaves the
        least doubt on average), or nothing is said.
     5. What it concludes is shown with every fact it came from, how sure it is, and what would
        change its mind; and it is called the coach's own reasoning, not the book's.
     6. Safety is not weighed. Pain, a birth, a pregnancy, a health answer: those rules speak first
        (engine/watch.js, conditions.js), and nothing here ever tells such a person to do more or
        eat less.

   THE WEIGHTS ARE OURS. The directions are the book's and plain arithmetic (short sleep slows
   recovery; energy in and out must balance); how much each counts is judgement, tried on made-up
   people whose cause is known (engine/test/reason.test.js) and on whole lives (tests/coach-sim.mjs).

   The person's own answers are kept a month (S.reason), and "That's not it" counts against that
   cause for six weeks. Reads the state; no DOM. */
import {t} from "../i18n/dict.js";
import {S, split} from "../state.js";
import {fmtN, num, today} from "../util.js";
import {exName} from "../i18n/exnames.js";
import {fmtW} from "../units.js";
import {addDays} from "./schedule.js";
import {isActivity} from "../data/activities.js";
import {muscleOf} from "../data/exercises.js";
import {tm} from "../i18n/dict.js";
import {goalOf, goalsOf, noCut} from "../data/goals.js";
import {fatigued, fatigueTrend} from "../coach/fatigue.js";
import {e1rmTrend} from "../coach/strength.js";
import {coachAll, INFO, programFacts} from "./coachinfo.js";
import {weightTrend} from "./stats.js";
import {lastWeight, proteinTarget, tdee, who} from "./formulas.js";
import {rangeFor, weeklySets} from "./volume.js";
import {statusOf} from "../coach/landmarks.js";
import {birthStage, ispreg} from "./conditions.js";
import {usesFood} from "./feat.js";
import {trait} from "./learn.js";

function fill(s,o){Object.keys(o).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
function gap(a,b){return Math.round((Date.parse(b)-Date.parse(a))/864e5);}
function mean(l){return l.length?l.reduce(function(a,b){return a+b;},0)/l.length:0;}
function r1(x){return Math.round(x*10)/10;}

/* ---- the arithmetic --------------------------------------------------------------------- */
var SURE=.6,VERY=.82,LEAD=1.8,STRONG=1.2,COUNTS=.5,RULED=1.4,OTHER="other";
/* facts [{id, src, w:{cause: weight}}], priors {cause: weight}. The causes with their share of the
   likelihood, the likeliest first, each with the facts for and against it. */
function weigh(facts,priors){
  var ids=Object.keys(priors),s={},tot=0;
  ids.forEach(function(c){s[c]=priors[c];facts.forEach(function(f){s[c]+=(f.w[c]||0);});s[c]=Math.exp(s[c]);tot+=s[c];});
  return ids.map(function(c){return {id:c,p:s[c]/tot,
    pro:facts.filter(function(f){return (f.w[c]||0)>=COUNTS;}).sort(function(a,b){return b.w[c]-a.w[c];}),
    con:facts.filter(function(f){return (f.w[c]||0)<=-COUNTS;})};}).sort(function(a,b){return b.p-a.p;});}
/* The conclusion, or null: well ahead, on two facts at least from two places, one of them strong. */
function conclude(l){
  var a=l[0],b=l[1];if(!a||a.id===OTHER||a.p<SURE||b&&a.p<b.p*LEAD)return null;
  /* That several lifts stopped is what is being explained, not a sign of why: it does not count here. */
  var pro=a.pro.filter(function(f){return f.src!=="symptom";}),src={},top=pro.length?pro[0].w[a.id]:0;pro.forEach(function(f){src[f.src]=1;});
  if(top<STRONG)return null;
  /* What else it could have been, and a fact of its own says it is not. */
  var out=l.filter(function(x){return x!==a&&x.id!==OTHER&&x.con.some(function(f){return f.w[x.id]<=-RULED&&!src[f.src];});});
  var two=pro.length>=2&&Object.keys(src).length>=2;
  if(!two&&!(top>=2.2&&out.length>=3))return null;
  return {id:a.id,p:a.p,very:a.p>=VERY&&pro.length+Math.min(out.length,2)>=3,facts:a.pro,con:a.con,out:out.map(function(x){return x.id;})};}
function doubt(l){return -l.reduce(function(a,x){return a+(x.p>0?x.p*Math.log(x.p):0);},0);}
/* The question that leaves the least doubt on average over its answers, if it is worth asking: it
   must take a fifth of the doubt away. qs [{id, ans:[{id, w}]}]. */
function bestAsk(facts,priors,qs){
  var d0=doubt(weigh(facts,priors)),best=null;
  qs.forEach(function(q){var d=mean(q.ans.map(function(a){return doubt(weigh(facts.concat([{id:q.id,src:"said",w:a.w}]),priors));}));
    if(d<d0*.8&&(!best||d<best.d))best={q:q,d:d};});
  return best?best.q:null;}

/* ---- what they told it ------------------------------------------------------------------- */
var KEEP=28,NOT=42;
function said(k){var x=(S.reason||{})[k];return x&&gap(x.at,today())<=KEEP?x.a:null;}
function denied(c){var x=(S.reason||{})["no:"+c];return !!(x&&gap(x.at,today())<=NOT);}
/* Keeps an answer, or that a cause is not it. */
function tell(k,a){S.reason=Object.assign({},S.reason);S.reason[k]={at:today(),a:a||1};}

/* ---- facts that both questions share ------------------------------------------------------ */
function days(n){var out=[];for(var i=1;i<=n;i++){var d=addDays(today(),-i);out.push([d,(S.days||{})[d]||{}]);}return out;}
function eaten(r){var k=0,p=0,m=0;Object.keys(r.meals||{}).forEach(function(q){var l=(r.meals[q]&&r.meals[q].items)||[];if(l.length)m++;l.forEach(function(i){k+=num(i.kcal);p+=num(i.p);});});return {k:k,p:p,m:m};}
/* The finished days that look whole: two meals and three fifths of what they burn, or most of it. A
   breakfast on its own is a day not logged, not a day of hunger. */
function foodDays(n){var td=tdee()||2000;return days(n).map(function(x){var e=eaten(x[1]);return {d:x[0],k:e.k,p:e.p,m:e.m};}).filter(function(x){return x.m>=2&&x.k>=td*.6||x.k>=td*.75;});}

function sleepFacts(out){
  var z=days(14).map(function(x){return num(x[1].sleep);}).filter(function(x){return x>0;}),av=mean(z);
  if(z.length>=4){
    if(av<6.4)out.push({id:"sleep-low",src:"sleep",say:fill(t("You slept {h} hours a night over the {n} nights you logged."),{h:r1(av),n:z.length}),w:{sleep:av<5.8?3:2.4,fatigue:.6}});
    else if(av>=7)out.push({id:"sleep-ok",src:"sleep",say:fill(t("You sleep {h} hours a night."),{h:r1(av)}),w:{sleep:-2.6}});}
  else{var a=said("sleep"),p=num((S.profile||{}).sleep);
    if(a==="short"||!a&&p>0&&p<6)out.push({id:"sleep-said",src:"sleep",say:t("You told me your nights are short."),w:{sleep:a?2.2:1.4,fatigue:.4}});
    else if(a==="ok")out.push({id:"sleep-fine",src:"sleep",say:t("You told me you sleep well."),w:{sleep:-2.4}});}
  /* What a short night does to this person, not to people (engine/learn.js). */
  var fx=trait("sleepfx"),low=out.filter(function(f){return /^sleep-(low|said)$/.test(f.id);})[0];
  if(fx&&low&&fx.pct>0)out.push({id:"sleep-you",src:"pattern",say:fx.say,w:{sleep:1.2}});
  if((S.profile||{}).stress==="high"&&S.profile.stressAt&&gap(S.profile.stressAt,today())<=KEEP)out.push({id:"stress",src:"stress",say:t("You said this is a stressful time."),w:{stress:2.2,sleep:.4,fatigue:.5}});}
/* Eating against what is burned: from the log, and apart from it, from the scale. */
function fuelFacts(out){
  var f=foodDays(14),td=tdee(),tr=weightTrend(),w=lastWeight()||num((S.profile||{}).weight);
  /* Eating under on purpose, and keeping to it, is the plan; and a log that says "far under" while the
     scale stands still is a log with holes, which says nothing of hunger. */
  var cut=goalOf(goalsOf(S.profile)[0]).kcal<0,tg=num((S.goals||{}).kcal),still=!!tr&&tr.perWk>-.001*w;
  if(f.length>=6&&td){var av=mean(f.map(function(x){return x.k;})),g=av-td;
    if(g<=-250&&still){}
    else if(g<=-250&&cut&&tg&&av>=tg*.9)out.push({id:"cut",src:"food",say:t("You are eating under what you burn on purpose, and keeping to it."),w:{deficit:2.4,underfed:-1.6}});
    else if(g<=-250)out.push({id:"under",src:"food",say:fill(t("You eat about {k} kcal a day less than you burn."),{k:fmtN(Math.round(-g/50)*50)}),w:{underfed:g<=-500?2.4:1.8}});
    else if(g>=-100)out.push({id:"fed",src:"food",say:t("You eat about what you burn, or more."),w:{underfed:-2.6}});
    var pt=proteinTarget(w),pr=mean(f.map(function(x){return x.p;}));
    /* Low by the body and by the target: a heavy person's target is already set for the muscle, not the weight. */
    if(pt&&w&&pr<Math.min(1.3*w,pt*.8)&&!(g<=-250&&still)){var thin=trait("thinmeal");
      out.push({id:"protein-low",src:"protein",say:fill(t("Your protein is {a} g a day; your goal needs about {b}."),{a:Math.round(pr),b:pt}),w:{protein:2.6,underfed:.5}});
      if(thin)out.push({id:"protein-meal",src:"pattern",say:thin.say,w:{protein:.8}});}
    else if(pt&&pr>=pt*.88)out.push({id:"protein-ok",src:"protein",say:t("Your protein is where it should be."),w:{protein:-3}});}
  else{var a=said("food");
    if(a==="less")out.push({id:"under-said",src:"food",say:t("You told me you have been eating less than planned."),w:{underfed:2}});
    else if(a==="ok")out.push({id:"fed-said",src:"food",say:t("You told me you eat as planned."),w:{underfed:-1.6,protein:-1}});}
  if(tr&&w){if(tr.perWk<=-.004*w)out.push({id:"dropping",src:"scale",say:fill(t("The scale goes down {k} a week."),{k:fmtW(r1(-tr.perWk))}),w:cut&&tr.perWk>-.01*w?{deficit:1.4}:{underfed:cut?2.2:1.5}});
    else if(tr.perWk>=.001*w)out.push({id:"rising-w",src:"scale",say:t("Your weight is going up, so you eat enough."),w:{underfed:-2.2}});}}
/* Sore a lot: the recovery log's own 0 to 10. */
function soreFacts(out){var z=days(10).map(function(x){return num(x[1].sore);}).filter(function(x){return x>0;});
  if(z.length>=3&&mean(z)>=6)out.push({id:"sore",src:"sore",say:fill(t("You marked yourself sore on {n} of the last 10 days."),{n:z.length}),w:{fatigue:1.6,sleep:.3}});}

/* ---- why the lifts have stopped ------------------------------------------------------------ */
var LIFTS={deficit:-.4,sport:-.4,fatigue:.3,sleep:0,underfed:0,protein:-.5,missed:-.1,few:-.3,easy:-.4,stress:-.7,local:-.3,other:1};
function lifted(){return (S.sessions||[]).filter(function(s){return (s.entries||[]).some(function(e){return !isActivity(e.name)&&(e.sets||[]).length;});});}
/* What is stuck: the coach's own readings of the main lifts (coach/insights.js), and one asked about. */
function stuckLifts(name){
  var l={};coachAll().forEach(function(x){if(x.name&&/^(stall|falling|fatigue|deload)$/.test(x.kind))l[x.name]=x.kind;});
  if(name)l[name]=l[name]||"asked";return l;}
/* Going up, stopped (the app's own measure: three weeks flat, or two down), or too soon to say. */
function trendOf(n){var x=e1rmTrend(lifted(),n,INFO,{today:today()});return x.direction==="insufficient"?"":x.flatWeeks>=3?"flat":x.fallingWeeks>=2?"falling":"rising";}
function liftFacts(name){
  var out=[],now=today(),p=S.profile||{},ss=lifted(),stuck=stuckLifts(name),bad=Object.keys(stuck),pf=programFacts();
  var from28=addDays(now,-28),rec=ss.filter(function(s){return s.date>from28&&s.date<=now;});
  /* One lift or all of them: a cause of the whole body shows everywhere. */
  var up=pf.mains.filter(function(n){return bad.indexOf(n)<0&&e1rmTrend(ss,n,INFO,{today:now}).direction==="rising";});
  if(bad.length>=2&&!up.length)out.push({id:"all",src:"symptom",say:fill(t("It is not one lift: {n} of them have stopped at the same time."),{n:bad.length}),w:{fatigue:.7,sleep:.7,underfed:.7,protein:.6,missed:.5,stress:.5,few:.3,easy:.3,local:-2.8}});
  else if(bad.length===1&&up.length>=(pf.mains.length>2?2:1))out.push({id:"one",src:"others",say:fill(t("Only {x} has stopped; {n} other lifts are still going up."),{x:exName(bad[0]),n:up.length}),w:{local:2.6,sleep:-1.1,underfed:-1.1,fatigue:-.8,missed:-1,protein:-.9,stress:-.9}});
  /* The same weight, harder. */
  var ft=fatigued(ss,INFO,{today:now}).filter(function(f){return !isActivity(f.name);});
  if(ft.length)out.push({id:"harder",src:"effort",say:fill(t("The same weight on {x} feels harder than it did (RPE {a}, now {b})."),{x:exName(ft[0].name),a:ft[0].from,b:ft[0].to}),w:{fatigue:1.6,sleep:.8,underfed:.5,easy:-2}});
  else if(bad.concat(pf.mains).some(function(n){var z=fatigueTrend(ss,n,INFO,{today:now});return /^(steady|falling)$/.test(z.status)&&z.points>=4;}))
    out.push({id:"same-feel",src:"feel",say:t("The same weights feel no harder than they did."),w:{fatigue:-1.8}});
  var rp=[];rec.slice(0).forEach(function(s){s.entries.forEach(function(e){if(!isActivity(e.name)&&(!name||e.name===name||bad.indexOf(e.name)>=0))(e.sets||[]).forEach(function(x){if(!x.wu&&num(x.rpe))rp.push(num(x.rpe));});});});
  if(rp.length>=6){var ar=mean(rp);
    if(ar<=6.8)out.push({id:"easy",src:"effort",say:fill(t("Your sets average RPE {r}: three reps or more were left in them."),{r:r1(ar)}),w:{easy:3.2,fatigue:-2}});
    else if(ar>=9.2)out.push({id:"hard",src:"effort2",say:fill(t("Your sets average RPE {r}: to the limit almost every time."),{r:r1(ar)}),w:{fatigue:1.7,easy:-3.5}});
    else out.push({id:"effort-ok",src:"effort2",say:t("You push your sets about as hard as you should."),w:{easy:-2.6}});}
  else{var ea=said("effort");if(ea==="easy")out.push({id:"easy-said",src:"effort",say:t("You told me your last sets still feel easy."),w:{easy:2.6,fatigue:-1.4}});
    else if(ea==="limit")out.push({id:"hard-said",src:"effort",say:t("You told me you go to the limit almost every set."),w:{fatigue:1.6,easy:-3}});
    else if(ea==="ok")out.push({id:"effort-said",src:"effort",say:t("You told me your sets are hard but not to the limit."),w:{easy:-2.4}});}
  /* The workouts themselves, over the weeks this plan has run. */
  var first=ss.map(function(s){return s.date;}).sort()[0],since=S.progSince&&S.progSince.id===S.activeProgram?S.progSince.date:first,
    wk=Math.min(4,Math.floor(gap(since>first?since:first,now)/7)),sp=null;try{sp=split();}catch(e){}
  var plan=sp?(sp.days||[]).filter(function(d){return !d.cardio&&(d.ex||[]).some(function(e){return !isActivity(e.name);});}).length:0,wkly=!sp||sp.schedule==="week";
  /* A program that rotates is trained as many days as they said, not once a day. */
  if(!wkly)plan=Math.min(plan,num(p.days)||plan);
  if(wk>=3&&plan){var did=ss.filter(function(s){return s.date>addDays(now,-7*wk);}).length,need=plan*wk;
    if(did<need*.7)out.push({id:"missed",src:"log",say:fill(t("You did {a} of the {b} workouts planned in the last {n} weeks."),{a:did,b:need,n:wk}),w:{missed:did<need*.5?3.2:2,fatigue:-1.2}});
    else if(did>=need*.88)out.push({id:"kept",src:"log",say:t("You did nearly every workout planned."),w:{missed:-3.2,fatigue:.4}});}
  /* The work the muscle gets, against the range for the goal. */
  var main=name||bad[0],rg=rangeFor(statusOf(p),goalOf(p.goal).train),W=sp?weeklySets(sp):{};
  var m=(name?[name]:bad).map(muscleOf).filter(Boolean).sort(function(a,b){return num(W[a])-num(W[b]);})[0]||"",ws=num(W[m])*(wkly?1:(num(p.days)||3)/7);
  if(m&&rg&&sp){
    if(ws<rg[0]*.8)out.push({id:"sets-low",src:"plan",say:fill(t("Your plan gives {m} {n} sets a week; your goal needs {lo} to {hi}."),{m:tm(m).trim(),n:Math.round(ws),lo:rg[0],hi:rg[1]}),w:{few:2.8,fatigue:-.6}});
    else if(ws>rg[1]*1.25)out.push({id:"sets-high",src:"plan",say:fill(t("Your plan gives {m} {n} sets a week, more than most people recover from."),{m:tm(m).trim(),n:Math.round(ws)}),w:{fatigue:1.3,few:-3}});
    else out.push({id:"sets-ok",src:"plan",say:fill(t("{m} gets enough sets a week."),{m:tm(m).trim()}),w:{few:-2.8}});}
  /* More running, matches or cardio than they are used to. */
  var act=function(a,b){return (S.sessions||[]).filter(function(s){var g=gap(s.date,now);return g>=a&&g<b;}).reduce(function(m,s){return m+(s.entries||[]).reduce(function(q,e){return q+(isActivity(e.name)?(e.sets||[]).reduce(function(z,x){return z+num(x.min)*(num(x.rpe)||6)/6;},0):0);},0);},0);},c1=act(0,14)/2,c0=act(14,42)/4;
  if(c1>=90&&c1>=c0*1.5&&c1-c0>=60)out.push({id:"sport",src:"cardio",say:fill(t("About {a} minutes of cardio and sport a week lately, up from {b}."),{a:Math.round(c1/5)*5,b:Math.round(c0/5)*5}),w:{sport:3.7,fatigue:.2,underfed:.3}});
  else if(c1<60)out.push({id:"sport-low",src:"cardio",say:t("You do little cardio or sport."),w:{sport:-2.5}});
  /* No lighter week for a long time, with every week trained. */
  var easyWk=ss.filter(function(s){return s.block&&s.block.light;}).map(function(s){return s.date;}).concat(S.deload&&S.deload.last?[S.deload.last]:[]).sort().pop()||first,
    run=0;for(var i=0;i<16;i++){var a=addDays(now,-7*(i+1)),b=addDays(now,-7*i);if(ss.some(function(s){return s.date>a&&s.date<=b;}))run++;else break;}
  if(first&&run>=8&&gap(easyWk,now)>=56)out.push({id:"no-rest",src:"rest",say:fill(t("You have trained {n} weeks in a row without a lighter one."),{n:run}),w:{fatigue:.9}});
  /* The same lift, done the same way, for months. */
  if(main){var d=ss.filter(function(s){return s.entries.some(function(e){return e.name===main&&(e.sets||[]).length;});}).map(function(s){return s.date;}).sort();
    if(d.length>=12&&gap(d[0],now)>=84)out.push({id:"same",src:"variety",say:fill(t("You have done {x} the same way for {n} weeks."),{x:exName(main),n:Math.round(gap(d[0],now)/7)}),w:{local:1.2}});}
  sleepFacts(out);if(usesFood())fuelFacts(out);else out.push({id:"nofood",src:"none",say:"",w:{deficit:-3}});if(goalOf(goalsOf(p)[0]).kcal>=0)out.push({id:"nocut",src:"none",say:"",w:{deficit:-4}});soreFacts(out);
  return {facts:out,stuck:bad,main:main};}

/* ---- why the scale does not move ------------------------------------------------------------ */
var SCALE={unlogged:0,over:-.2,burn:-.2,water:0,recomp:-.8,other:.9};
function waists(){return (S.body||[]).filter(function(x){return num(x.waist)>0&&gap(x.date,today())<=35;}).sort(function(a,b){return a.date<b.date?-1:1;});}
function scaleFacts(){
  var out=[],now=today(),tr=weightTrend(),td=tdee(),g=S.goals||{};if(!tr||!td)return {facts:out,tr:tr};
  var f=foodDays(14),n=f.length,av=n?mean(f.map(function(x){return x.k;})):0;
  if(n>=3&&n<=10)out.push({id:"holes",src:"log",say:fill(t("You logged food on {n} of the last 14 days."),{n:n}),w:{unlogged:2.3,over:.3}});
  else if(n>=13)out.push({id:"whole",src:"log",say:t("You logged food nearly every day."),w:{unlogged:-1,over:.6}});
  if(n>=6){
    var tg=num(g.kcal);
    if(tg&&av>tg*1.08)out.push({id:"above",src:"food",say:fill(t("On the days you log, you eat about {a} kcal; your target is {b}."),{a:fmtN(Math.round(av/10)*10),b:fmtN(tg)}),w:{over:3.4,unlogged:-.4}});
    else if(tg)out.push({id:"on",src:"food",say:t("On the days you log, you keep to your target."),w:{over:-3}});
    /* Two things that cannot both be true: what was eaten against what the scale did. */
    var should=(av-td)*7/7700;
    if(should<=-.25&&tr.perWk>should+.25)out.push({id:"clash",src:"arithmetic",say:fill(t("What you logged should take off about {a} a week. The scale says {b}. Both cannot be right."),{a:fmtW(r1(-should)),b:(tr.perWk>.04?"+":tr.perWk<-.04?"\u2212":"")+fmtW(r1(Math.abs(tr.perWk)))}),w:{unlogged:1.3,burn:1.3,water:.6,recomp:.4,over:-1}});}
  var a1=said("alllog");if(a1==="no")out.push({id:"not-all",src:"said",say:t("You told me some things are not logged: oil, drinks, bites."),w:{unlogged:2.6}});
  else if(a1==="yes")out.push({id:"all-logged",src:"said",say:t("You told me everything is logged, oils and drinks too."),w:{unlogged:-1.2,burn:.2}});
  var st=function(a,b){return days(b).slice(a).map(function(x){return num(x[1].steps);}).filter(function(x){return x>0;});},s1=st(0,14),s0=st(14,42);
  if(s1.length>=6&&s0.length>=8&&mean(s1)<mean(s0)*.75)out.push({id:"steps",src:"steps",say:fill(t("You walk {a} steps a day, down from {b}."),{a:fmtN(Math.round(mean(s1)/100)*100),b:fmtN(Math.round(mean(s0)/100)*100)}),w:{burn:2.2}});
  var bd=trait("bigday");if(bd)out.push({id:"bigday",src:"pattern",say:bd.say,w:{over:bd.up>num(g.kcal)*1.08?1.8:.4,unlogged:-.2}});
  var ws=waists(),dw=ws.length>=2?num(ws[ws.length-1].waist)-num(ws[0].waist):null;
  /* Two centimetres and training behind it: one is the tape. */
  var tr28=lifted().filter(function(s){return gap(s.date,now)<=28;}).length;
  if(dw!=null&&gap(ws[0].date,ws[ws.length-1].date)>=14){
    if(dw<=-2&&tr28>=6)out.push({id:"waist-down",src:"tape",say:fill(t("Your waist is {n} cm smaller, and you train."),{n:r1(-dw)}),w:{recomp:3.6,unlogged:-1.8,over:-1.8,burn:-1.6,water:.2}},{id:"trains",src:"training",say:fill(t("You trained {n} times in four weeks."),{n:tr28}),w:{recomp:1}});
    else if(dw>=1)out.push({id:"waist-up",src:"tape",say:fill(t("Your waist is {n} cm bigger."),{n:r1(dw)}),w:{recomp:-4,over:1.3,unlogged:1.2,water:-.5}});
    else if(dw>-1)out.push({id:"waist-same",src:"tape",say:t("Your waist has not changed either."),w:{recomp:-3,water:-.8}});}
  var ss=lifted().map(function(s){return s.date;}).sort(),back=ss.filter(function(d,i){return !i||gap(ss[i-1],d)>=28;}).pop();
  if(back&&gap(back,now)<=28&&gap(back,now)>=5)out.push({id:"new",src:"training",say:fill(t("You started training {n} days ago: sore muscles hold water for a few weeks."),{n:gap(back,now)}),w:{water:2.4,recomp:.9}});
  if(tr.weeks<=2)out.push({id:"short",src:"scale",say:fill(t("It has been only {n} weeks: day to day, water hides more than fat shows."),{n:tr.weeks}),w:{water:1.4}});
  else if(tr.weeks>=4)out.push({id:"long",src:"scale",say:t("It has been four weeks: water does not hide it that long."),w:{water:-2}});
  return {facts:out,tr:tr};}

/* ---- the questions it can ask --------------------------------------------------------------- */
function askFor(about,facts){
  var has=function(re){return facts.some(function(f){return re.test(f.id);});},q=[];
  if(about==="scale"){
    if(!said("alllog"))q.push({id:"alllog",say:t("Is everything you eat logged: oil, drinks, bites too?"),ans:[{id:"yes",say:t("Yes, everything"),w:{unlogged:-1.2,burn:.2}},{id:"no",say:t("Not always"),w:{unlogged:2.6}}]});
    return q;}
  if(!has(/^sleep-/))q.push({id:"sleep",say:t("How have you slept these two weeks?"),ans:[{id:"ok",say:t("Well, seven hours or more"),w:{sleep:-2.4}},{id:"short",say:t("Short nights"),w:{sleep:2.2,fatigue:.4}}]});
  if(usesFood()&&!has(/^(under|fed)/))q.push({id:"food",say:t("How have you been eating?"),ans:[{id:"ok",say:t("As planned"),w:{underfed:-1.6,protein:-1}},{id:"less",say:t("Less than planned"),w:{underfed:2}}]});
  if(!has(/^(easy|hard-|hard$|effort)/))q.push({id:"effort",say:t("How do your last sets feel?"),ans:[{id:"easy",say:t("Easy"),w:{easy:2.6,fatigue:-1.4}},{id:"ok",say:t("Hard, but I could do two more"),w:{easy:-2.4}},{id:"limit",say:t("At my limit"),w:{fatigue:1.6,easy:-3}}]});
  return q;}

/* ---- the answer ------------------------------------------------------------------------------ */
/* Whoever the safety rules hold back is never told to do more or eat less by this. */
function held(){var p=S.profile||{};return !!((p.health||[]).length||birthStage(p)==="first"||birthStage(p)==="build"||ispreg(p)||(p.conds||[]).indexOf("pelvic_symptoms")>=0);}
var MORE={few:1,easy:1};
function answer(about,facts,priors){
  var pr=Object.assign({},priors);Object.keys(pr).forEach(function(c){if(denied(c))pr[c]-=3.5;if(MORE[c]&&held())delete pr[c];});
  var l=weigh(facts,pr),c=conclude(l),q=c?null:bestAsk(facts,pr,askFor(about,facts));
  /* A second cause that is real too: said beside the first, never instead of it. */
  var also=c?l.filter(function(x){return x.id!==c.id&&x.id!==OTHER&&x.pro.some(function(f){return f.w[x.id]>=2;})&&!x.con.some(function(f){return f.w[x.id]<=-2;});})[0]:null;
  return {about:about,all:l,top:c,also:also||null,ask:q,facts:facts};}
/* name: one lift asked about. null when nothing is stuck and nothing was asked. */
function whyLifts(name){
  if(name&&!stuckLifts()[name]&&!/^(flat|falling)$/.test(trendOf(name)))return {about:"lifts",main:name,rising:trendOf(name)==="rising",none:true,top:null,ask:null,also:null,facts:[],all:[],stuck:[]};
  var F=liftFacts(name);if(!F.stuck.length)return null;
  /* It hurts: engine/watch.js has that, and nothing is reasoned over it. */
  var pain=lifted().slice(-8).some(function(s){return s.entries.some(function(e){return e.pain&&F.stuck.indexOf(e.name)>=0;});});
  var r=answer("lifts",F.facts,LIFTS);r.main=F.main;r.stuck=F.stuck;r.pain=pain;if(pain)r.top=r.ask=r.also=null;return r;}
/* Only for a goal of losing that is not going down, and never where weight is not to be lost. */
function whyScale(){
  var p=S.profile||{};if(goalOf(goalsOf(p)[0]).kcal>=0||noCut(who())||!usesFood())return null;
  var F=scaleFacts();if(!F.tr||!/^(slow|wrong)$/.test(F.tr.status)||F.tr.perWk<-.002*(lastWeight()||num(p.weight)||80))return null;
  var r=answer("scale",F.facts,SCALE);r.tr=F.tr;return r;}

/* ---- in words --------------------------------------------------------------------------------- */
/* Each cause: what it is called, what to do about it, and what would show it wrong. */
var WORDS={
  deficit:["the cut you chose","Holding your weights on a cut is a win. Keep them heavy, keep your protein up, and slow the loss a little if they keep falling.","If they stay down two weeks after you eat to maintenance again, it was not that."],
  sport:["the extra cardio and sport","Your legs and your recovery are shared. Put hard cardio on other days than hard lifting, or bring it back a little.","If two weeks with less of it change nothing, it was not that."],
  fatigue:["tiredness that has built up","Take a lighter week, then build back up.","If a lighter week changes nothing, it was not that."],
  sleep:["your sleep","Seven to nine hours comes before any change in training. A lighter week until then costs nothing.","If you sleep well for two weeks and it stays stuck, it was not that."],
  underfed:["too little food for the work","Eat up to your target, most of all around your workouts.","If you eat to your target for two weeks and it stays stuck, it was not that."],
  protein:["too little protein","Bring your protein up to your target, spread over your meals.","If two weeks at your protein target change nothing, it was not that."],
  missed:["the workouts that were missed","The plan is fine: it needs to be done. Fewer days you keep beat more you miss.","If you keep every workout for three weeks and it stays stuck, it was not that."],
  few:["too few sets for that muscle","Add a set or two a week for it.","If three weeks of more sets change nothing, it was not that."],
  easy:["sets that stop too early","Take each last set to about two reps from your limit, and add weight when you reach the top of the range.","If harder sets for two weeks change nothing, it was not that."],
  stress:["the stress you are under","Keep the plan light until it passes; what you have built stays.","If it stays stuck once things are calmer, it was not that."],
  local:["that one lift, not you","Change how you do it for a month: another grip, other reps, or a close cousin of it.","If the other lifts stop too, it is something wider."],
  unlogged:["food that is not in the log","Log everything for one full week: oil, sauces, drinks and bites too.","If a week with everything in it still says the scale should fall, you burn less than I reckon."],
  over:["eating over your target","Get closer to your target before we change it.","If two weeks on target change nothing, it was not that."],
  burn:["burning less than I reckoned","Keep logging everything; I will work out what you really burn from it, and your target with it.","If logging every bite changes the picture, it was the log."],
  water:["water hiding the fat you lose","Change nothing yet. Weigh in most mornings and look again in two weeks.","If the scale has not moved in two more weeks, it is not water."],
  recomp:["muscle coming in as fat goes","Change nothing: this is the best thing a scale can hide. Go by your waist.","If your waist stops shrinking, look at your food again."]};
function causeName(c){return t(WORDS[c][0]);}
function causeDo(c){return t(WORDS[c][1]);}
function causeTest(c){return t(WORDS[c][2]);}
/* "And I checked: not your food, not your effort." */
var NAMES={deficit:"your cut",sport:"cardio and sport",fatigue:"tiredness",sleep:"sleep",underfed:"how much you eat",protein:"protein",missed:"missed workouts",few:"the number of sets",easy:"how hard you push",stress:"stress",local:"that lift itself",
  unlogged:"the log",over:"eating over the target",burn:"what you burn",water:"water",recomp:"new muscle"};
function ruledOut(c){return fill(t("I checked the rest, and it is not {l}."),{l:c.out.filter(function(x){return x!=="deficit"&&x!=="sport";}).slice(0,3).map(function(x){return t(NAMES[x]);}).join(t(", not "))});}
function sureSay(c){return t(c.very?"I am quite sure of this.":"This is the likeliest, not certain.");}

/* ---- on the coach's page ------------------------------------------------------------------------ */
var FIX={deficit:["Log weight","toweigh"],sport:["Move my days","moveday"],fatigue:["Take a lighter week","lighter"],sleep:["Take a lighter week","lighter"],underfed:["Log food","tofood"],protein:["Log food","tofood"],missed:["Move my days","moveday"],
  few:["See my program","program"],easy:["See today's workout","totrain"],stress:["Take a lighter week","lighter"],local:["See my program","program"],
  unlogged:["Log food","tofood"],over:["Log food","tofood"],burn:["Log food","tofood"],water:["Log weight","toweigh"],recomp:["Log weight","toweigh"]};
/* The finding of one answer (the shape of engine/plancheck.js), or null. */
function finding(r,id,area,sev){
  if(!r)return null;var c=r.top;
  if(c)return {id:id,area:area,sev:sev,later:1,title:fill(t("I think it is {c}"),{c:causeName(c.id)}),
    lead:id==="why-lifts"?(r.stuck.length>1?t("Your lifts have stopped going up."):fill(t("{x} has stopped going up."),{x:exName(r.main)})):t("The scale is not going down."),
    chain:c.facts.slice(0,4).map(function(f){return f.say;}).concat(c.out.length?[ruledOut(c)]:[]).filter(Boolean),why:[causeDo(c.id),r.also?fill(t("It may not be the only thing: {c} plays a part too."),{c:causeName(r.also.id)}):"",sureSay(c)+" "+causeTest(c.id)].filter(Boolean).join(" "),
    cause:c.id,fix:{label:t(FIX[c.id][0]),act:FIX[c.id][1]},sig:[c.id].concat(r.stuck||[])};
  /* Not clear yet: one question, only when more than one lift or a month of scale is at stake. */
  if(r.ask&&(id==="why-scale"||r.stuck.length>=2))return {id:id,area:area,sev:1,later:1,title:id==="why-lifts"?t("Your lifts have stopped, and I want to know why"):t("The scale has stopped, and I want to know why"),
    why:t("What I can see points more than one way. One answer would tell me most."),head:r.ask.say,
    options:r.ask.ans.map(function(a){return {id:a.id,say:a.say,give:""};}),fix:{label:"",act:"reason",q:r.ask.id},sig:["ask",r.ask.id]};
  return null;}
function reasons(){
  var out=[],new2=S.progSince&&S.progSince.id===S.activeProgram&&gap(S.progSince.date,today())<14;
  /* A plan two weeks old or less has not had its say: what stopped, stopped on the one before it. */
  if(!new2)try{out.push(finding(whyLifts(),"why-lifts","train",2));}catch(e){}
  try{out.push(finding(whyScale(),"why-scale","food",2));}catch(e){}
  return out.filter(Boolean);}

export {ruledOut, bestAsk, causeDo, causeName, causeTest, conclude, LIFTS, reasons, SCALE, sureSay, tell, weigh, whyLifts, whyScale};
