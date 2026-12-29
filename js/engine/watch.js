/* Bunyan — the coach's eye on the week as it goes
   Owner, 26 Dec: "I need the coach to be literally tracking the user in each and everything
   and always think to step in if there is something to be amended or to make sure we are on
   track to reach the goal". The plan check (plancheck.js) reads the plan against the goal and
   the weekly check-in reads the week that ended; this reads what is happening now, and speaks
   while there is still time:

     away         no session of any kind for a week, from someone who trains
     food-gap     food was being logged and stopped three days ago
     weigh-gap    a goal that is a weight, and no weigh-in for ten days: nothing to judge by
     cardio-left  the week is nearly over and what is left of the plan cannot reach its aim
     cardio-up    held for two weeks: ready for a tenth more (engine/cardio.js)
     pain         one lift flagged as hurting in two of its last three workouts
     fast-loss    losing more than 1% of the body a week, whatever the goal
     weight-way   the scale going against the goal for weeks, with nothing logged to say why
     overrun      workouts that keep running past the time they said they have
     miss-day     the same weekday missed three weeks in four, the rest of the week done
     sleep-short  four nights or more under six hours in the last seven, from the recovery log
     level-up     months of steady training, still set as someone just starting
     fibre        two weeks of logged food with well under the book's fibre
     why-lifts, why-scale  what several facts say together (engine/reason.js)
     cardio-none  losing fat or building endurance, and no cardio planned or done

   Each is a finding of the plan check's shape (one reason, one thing to do), so the head
   (head.js) ranks it with everything else, keeps the page to one voice, and "Not now" puts
   it away until the thing itself changes. Nothing is said of a person without the log to
   say it from. Reads the state; no DOM. */
import {birthDays, goalOf, goalsOf, isPreg, noScale, pregWeeks} from "../data/goals.js";
import {birthStage} from "./conditions.js";
import {S, split} from "../state.js";
import {fmtN, num, today} from "../util.js";
import {liftMins, warmMins} from "../coach/landmarks.js";
import {t} from "../i18n/dict.js";
import {cardioWeek, coveredOn, eqMin} from "./cardio.js";
import {planOn} from "./dayplan.js";
import {usesFood, usesTrain} from "./feat.js";
import {addDays, wdName, weekStartOf} from "./schedule.js";
import {isActivity} from "../data/activities.js";
import {CARBOHYDRATE} from "../knowledge/nutrition-principles.js";
import {exName} from "../i18n/exnames.js";
import {fmtW} from "../units.js";
import {BUILT, dayMinutes, HOW, limitsOf, standIn} from "./plan.js";
import {paceOf} from "./build.js";
import {lastWeight} from "./formulas.js";
import {weightTrend} from "./stats.js";
import {lightOnPurpose} from "./conditions.js";
import {reasons} from "./reason.js";
import {toAsk} from "./learn.js";

function fill(s,o){Object.keys(o).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
function gap(from,to){return Math.round((Date.parse(to)-Date.parse(from))/864e5);}
function ate(iso){var m=((S.days||{})[iso]||{}).meals||{};return Object.keys(m).some(function(k){return ((m[k]&&m[k].items)||[]).length>0;});}

/* The finished days with food on them in the last n: how many, their average energy, and the
   average fibre over the days whose foods carry it. */
function loggedDays(now,n){
  var k=0,e=0,fn=0,f=0;
  for(var i=1;i<=n;i++){var m=((S.days||{})[addDays(now,-i)]||{}).meals||{},x=0,fb=0,has=0,all=0;
    Object.keys(m).forEach(function(q){((m[q]&&m[q].items)||[]).forEach(function(it){x+=num(it.kcal);all++;if(it.fib!=null){has++;fb+=num(it.fib);}});});
    if(x>0){k++;e+=x;if(has>=all*.7){fn++;f+=fb;}}}
  return {n:k,avg:k?Math.round(e/k/10)*10:0,fibN:fn,fib:fn?f/fn:0};}
function median(l){l=l.slice().sort(function(a,b){return a-b;});return l.length?l[Math.floor((l.length-1)/2)]:0;}
function lifted(s){return (s.entries||[]).some(function(e){return !isActivity(e.name)&&(e.sets||[]).length;});}
/* How long a logged workout should have taken: its sets and their rests, as the plan counts them,
   and the warm-up. */
function reckoned(s){var m=warmMins(S.profile||{});(s.entries||[]).forEach(function(e,i){var nx=s.entries[i+1],pair=e.grp&&nx&&nx.grp===e.grp;
  m+=isActivity(e.name)?(e.sets||[]).reduce(function(a,x){return a+num(x.min);},0):(e.sets||[]).length*((pair?10:num(e.rest)||75)+35)/60;});return m;}

/* What the workouts themselves say. */
function training(add,p,ss,now,ws){
  var sp=null;try{sp=split();}catch(e){}
  if(!sp||!(sp.days||[]).length)return;
  var lifts=ss.filter(function(s){return s.date<=now&&lifted(s);}).sort(function(a,b){return a.date<b.date?1:-1;}),recent=lifts.filter(function(s){return gap(s.date,now)<=28;});
  /* ---- it hurts, and it keeps hurting (our rule: two of its last three workouts, inside six weeks) ---- */
  var inPlan={};sp.days.forEach(function(d){(d.ex||[]).forEach(function(e){if(!isActivity(e.name))inPlan[e.name]=1;});});
  var sore=Object.keys(inPlan).map(function(n){
    var l=[];lifts.forEach(function(s){if(l.length>=3||gap(s.date,now)>42)return;(s.entries||[]).forEach(function(e){if(e.name===n&&((e.sets||[]).length||e.pain))l.push(e.pain?1:0);else if(e.swapFor===n&&e.swapWhy==="pain")l.push(1);});});
    return {n:n,k:l.filter(Boolean).length,of:l.length};}).filter(function(x){return x.k>=2;}).sort(function(a,b){return b.k-a.k;})[0];
  if(sore){var to=standIn(sore.n,S.gear,limitsOf(p),inPlan);
    add({id:"pain",area:"train",sev:3,title:fill(t("{x} keeps hurting"),{x:exName(sore.n)}),
      why:fill(t("You flagged pain on it in {k} of its last {n} workouts."),{k:sore.k,n:sore.of})+" "+(to?fill(t("{y} trains the same muscle another way."),{y:exName(to)})+" ":"")
        +t("If it still hurts, or hurts away from training, see a physiotherapist or your doctor."),
      fix:to?{label:fill(t("Use {y} instead"),{y:exName(to)}),act:"painswap",name:sore.n,with:to}:{label:t("Leave it out for now"),act:"painswap",name:sore.n},sig:[sore.n,sore.k]});}
  /* ---- short nights ---- */
  var nights=0,few=0;for(var i=0;i<7;i++){var z=num(((S.days||{})[addDays(now,-i)]||{}).sleep);if(z>0){nights++;if(z<6)few++;}}
  if(few>=4&&!lightOnPurpose(p))
    add({id:"sleep-short",area:"train",sev:2,title:fill(t("{n} short nights this week"),{n:few}),
      why:t("Under six hours, you recover more slowly from the same work. A lighter week now costs nothing; seven to nine hours a night is worth more than another set."),
      fix:{label:t("Take a lighter week"),act:"lighter"},sig:[ws]});
  /* ---- longer than they have ---- */
  /* Workouts of this plan only: the one before it says nothing of this one. */
  var from=S.progSince&&S.progSince.id===S.activeProgram?S.progSince.date:"";
  var full=recent.filter(function(s){return s.date>=from&&num(s.activeMs)>0&&!s.past&&!(s.block&&s.block.light);}).slice(0,5),have=num(p.mins),overs=false;
  if(have&&full.length>=4){var took=median(full.map(function(s){return num(s.activeMs)/6e4;})),pace=median(full.map(function(s){return num(s.activeMs)/6e4/reckoned(s);}));
    /* The next of the assessment's own answers (30 to 90) that holds it. */
    var room=Math.min(90,Math.ceil(took/15)*15);
    /* Only what this pace explains: a day made longer by hand is their choice. */
    if(took>have*1.15&&took-have>=8&&pace>=1.12&&pace>paceOf(p)*1.08&&(overs=true))
      add({id:"overrun",area:"train",sev:2,title:fill(t("Your workouts take about {a} minutes"),{a:Math.round(took/5)*5}),
        why:fill(t("You said you have {b}. Either is fine: the week can fit that, or your plan can count on the time you really take."),{b:have}),
        /* The time they take may be time they have: asked, not assumed. */
        head:t("Which one is it?"),options:[
          {id:"fit",say:fill(t("I only have {b} minutes"),{b:have}),give:t("Some lifts done in pairs, and the least important sets go first. Your main lifts stay.")},
          {id:"more",say:fill(t("I can take up to {a} minutes"),{a:room}),give:t("Your plan stays as it is.")}],
        fix:{label:fill(t("Fit it into {b} minutes"),{b:have}),act:"pace",mins:room,pace:Math.round(Math.min(1.6,pace)*100)/100},sig:[Math.round(pace*10),have]});}
  /* ---- built longer than they asked ----
     Weeks the coach built before 4.74 left the warm-up out of the time (js/coach/landmarks.js). Offered,
     never done by itself, and only for those: a day made longer by hand is their choice. */
  var ms=sp.meta&&sp.meta.setup;
  if(have&&!overs&&ms&&sp.from===BUILT&&(ms.how||1)<HOW){
    var lens=sp.days.map(dayMinutes),longD=lens.filter(function(m){return m>liftMins(p)/paceOf(p)+2;});
    if(longD.length)add({id:"timefit",area:"train",sev:2,title:fill(t("Some workouts are planned longer than {b} minutes"),{b:have}),
      why:fill(t("With the warm-up, the longest takes about {a}. Fitting them shortens the rests, then takes off the least important sets. Your main lifts stay."),{a:Math.round((Math.max.apply(null,longD)+warmMins(p))/5)*5}),
      fix:{label:fill(t("Fit it into {b} minutes"),{b:have}),act:"pace",pace:paceOf(p)},sig:[have]});}
  /* ---- the same weekday, again and again ---- */
  if(sp.schedule==="week"){
    var since=S.progSince&&S.progSince.id===S.activeProgram?S.progSince.date:"",by={},did={};lifts.forEach(function(s){did[s.date]=1;});
    for(var k=1;k<=28;k++){var d=addDays(now,-k),wd=new Date(d+"T00:00:00Z").getUTCDay()||7;if(since&&d<since)break;
      if(sp.days.some(function(x){return !x.cardio&&(x.ex||[]).some(function(e){return !isActivity(e.name);})&&(x.wd||[]).map(Number).indexOf(wd)>=0;})){by[wd]=by[wd]||[0,0];by[wd][0]++;if(did[d])by[wd][1]++;}}
    var w=Object.keys(by),off=w.filter(function(x){return by[x][0]>=4&&by[x][0]-by[x][1]>=3;}),kept=w.filter(function(x){return off.indexOf(x)<0;});
    if(off.length===1&&kept.length>=2&&kept.every(function(x){return by[x][1]>=by[x][0]*.7;}))
      add({id:"miss-day",area:"train",sev:2,title:fill(t("{d} is the day that gets missed"),{d:wdName(+off[0],true)}),
        why:fill(t("{k} of the last {n}, while the rest of your week gets done. The day is the problem, not you: move it to one that works."),{k:by[off[0]][0]-by[off[0]][1],n:by[off[0]][0]}),
        fix:{label:t("Move that day"),act:"moveday"},sig:[off[0]]});}
  /* ---- past the first months ---- (the levels' own words: "six months in", "a couple of years") */
  var first=lifts.length?lifts[lifts.length-1].date:now,months=gap(first,now)/30.4,next={new:["some",6,40],some:["experienced",24,160]}[p.level];
  if(next&&!p.back&&months>=next[1]&&lifts.length>=next[2]&&recent.length>=6)
    add({id:"level-up",area:"train",sev:1,title:t(next[0]==="some"?"You are not a beginner any more":"You train like an experienced lifter now"),
      why:fill(t("{n} workouts over {m} months. Your body needs a little more work now to keep growing: more sets, and lifts you have earned."),{n:lifts.length,m:Math.round(months)}),
      fix:{label:t("Move my plan up a step"),act:"levelup",level:next[0]},sig:[next[0]]});}

function watch(){
  var out=[],p=S.profile||{},now=today(),ws=weekStartOf(now),goals=goalsOf(p),ss=S.sessions||[];
  var add=function(o){o.later=1;out.push(o);};
  /* ---- training stopped ---- */
  if(usesTrain()&&ss.length&&!S.active){
    var last=ss.reduce(function(a,s){return s.date>a&&s.date<=now?s.date:a;},""),n=last?gap(last,now):0;
    var before=ss.filter(function(s){return s.date>addDays(last,-28);}).length;
    if(n>=7&&n<=365&&before>=4&&!S.travel)
      add({id:"away",area:"train",sev:2,title:fill(t("{n} days since your last session"),{n:n}),
        why:t(n<21?"Strength holds for two or three weeks without training, so nothing is lost yet. One session, lighter if you like, starts the week again."
          :"What you built comes back faster than it was built. Your first sessions start from last time's weights or less, and climb again from there."),
        fix:{label:t("See today's workout"),act:"totrain"},sig:[last,n<60?Math.floor(n/7):"m"+Math.floor(n/30)]});}
  /* ---- food logging stopped ---- */
  if(usesFood()&&!noScale(S.profile)&&!ate(now)&&!ate(addDays(now,-1))&&!ate(addDays(now,-2))&&!ate(addDays(now,-3))){
    var k=0,l="";for(var i=4;i<=17;i++){var d=addDays(now,-i);if(ate(d)){k++;if(!l)l=d;}}
    if(k>=5)add({id:"food-gap",area:"food",sev:2,title:fill(t("Nothing eaten is logged since {d} days ago"),{d:gap(l,now)}),
      why:t("Your calories and protein are judged from what you log. Even one meal a day keeps the picture true, and your usual foods are one tap."),
      fix:{label:t("Log food"),act:"tofood"},sig:[l]});}
  /* ---- a weight goal with nothing to judge it by ---- */
  var b=(S.body||[]).filter(function(x){return num(x.weight)>0;}).map(function(x){return x.date;}).sort(),lw=b[b.length-1];
  if(!noScale(S.profile)&&/^(lose|gain|recomp)$/.test(goals[0])&&lw&&gap(lw,now)>=10&&gap(lw,now)<=90)
    add({id:"weigh-gap",area:"food",sev:2,title:fill(t("{n} days without a weigh-in"),{n:gap(lw,now)}),
      why:t("Your goal is read from your weight. Four weigh-ins over two weeks show the real trend, and whether your calories are right."),
      fix:{label:t("Log weight"),act:"toweigh"},sig:[lw,Math.floor(gap(lw,now)/7)]});
  /* ---- the weight itself: too fast, or the wrong way ---- */
  var tr=weightTrend(),eat=loggedDays(now,7),mean=lastWeight()||num(p.weight);
  if(tr&&mean&&tr.perWk<-0.01*mean)
    add({id:"fast-loss",area:"food",sev:3,title:fill(t("You are losing {k} a week"),{k:fmtW(Math.round(-tr.perWk*10)/10)}),
      why:t(goalOf(goals[0]).kcal<0?"That is more than 1% of your body a week. Past that, muscle goes with the fat.":"That is more than 1% of your body a week, and your goal is not to lose weight. If you cannot say why, see your doctor.")
        +" "+(eat.n<4?t("Log what you eat for a few days, so I can tell how far under you are."):fill(t("You logged about {a} kcal a day, and your target is {b}. Eat up to it."),{a:fmtN(eat.avg),b:fmtN(num((S.goals||{}).kcal))})),
      fix:{label:t("Log food"),act:"tofood"},sig:[Math.round(tr.perWk*5)]});
  else if(tr&&tr.status==="wrong"&&tr.weeks>=2&&eat.n<4&&usesFood())
    add({id:"weight-way",area:"food",sev:2,title:t(tr.perWk>0?"Your weight is going up":"Your weight is going down"),
      why:fill(t("About {k} a week over the last {n} weeks, and your goal is the other way. A week of logged food shows whether it is the target or the eating."),{k:fmtW(Math.abs(Math.round(tr.perWk*10)/10)),n:tr.weeks}),
      fix:{label:t("Log food"),act:"tofood"},sig:[tr.perWk>0,Math.floor(tr.weeks/2)]});
  if(usesFood()){var fb=loggedDays(now,14),need=CARBOHYDRATE.fibre.targets[p.sex==="f"?0:1].gPerDay.min;
    if(fb.n>=6&&fb.fibN>=6&&fb.fib<need*.6)
      add({id:"fibre",area:"food",sev:1,title:t("Your food is short of fibre"),
        why:fill(t("About {a} g a day over the days you logged. {b} g is the usual aim: beans and lentils, whole-grain bread, vegetables and fruit bring it up without many calories."),{a:Math.round(fb.fib),b:need}),
        fix:{label:t("See foods"),act:"tofood"},sig:[Math.round(fb.fib/5)]});}
  if(usesTrain())training(add,p,ss,now,ws);
  /* ---- after a birth: the date moves on by itself, the answers do not ---- */
  var bd=birthDays(p),bs=birthStage(p);
  if(bd!=null){var asked=gap(p.birth.asked||p.birth.at,now);
    if(bs==="first"&&bd>=42&&asked>=7)
      add({id:"birth-six",area:"train",sev:2,title:t("Six weeks since the birth"),why:t("About now is the check with your doctor or midwife. If they said yes, your plan can move on from the gentle start."),
        fix:{label:t("Update my answers"),act:"birth"},sig:[1]});
    else if(bs==="build"&&(p.birth.signs||[]).length&&asked>=28)
      add({id:"birth-signs",area:"train",sev:3,title:t("Is it better now?"),why:t("You told me something was not right after the birth. If it is still there, see a pelvic health physiotherapist or your doctor: it is common, and it can be treated. If it is gone, your plan can move on."),
        fix:{label:t("Update my answers"),act:"birth"},sig:[Math.floor(bd/28)]});
    else if(bs==="jump"&&bd>=84&&asked>=14)
      add({id:"birth-twelve",area:"train",sev:1,title:t("Ready to run or jump again?"),why:t("Twelve weeks have passed. Try the six checks: with no leaking, heaviness or pain, running and jumping can come back a little at a time."),
        fix:{label:t("See the checks"),act:"birth"},sig:[1]});}
  /* ---- a pregnancy moves on too ---- */
  if(isPreg(p)){var pw=pregWeeks(p),pa=(p.preg||{}).asked;
    if(pw==null)add({id:"preg-date",area:"train",sev:3,title:t("When is your baby due?"),why:t("What is safe changes with the weeks. With the date, your plan and your food follow them by themselves."),
      fix:{label:t("Add the date"),act:"preg"},sig:[1]});
    else if(pw>=41)add({id:"preg-over",area:"train",sev:3,title:t("Has your baby arrived?"),why:t("Your due date has passed. Tell me when it happens, and your plan starts again gently from there."),
      fix:{label:t("Update my answers"),act:"women"},sig:[Math.floor(pw)]});
    else if((p.preg||{}).ok===0&&pa&&gap(pa,now)>=14)add({id:"preg-ok",area:"train",sev:2,title:t("Has your doctor or midwife said yes?"),why:t("Until they do, your plan stays with the pelvic floor and walking."),
      fix:{label:t("Update my answers"),act:"preg"},sig:[Math.floor(gap(pa,now)/14)]});}
  /* ---- cardio ---- */
  if(usesTrain()){
    var w=cardioWeek(),sp=null;try{sp=split();}catch(e){}
    var c=p.cardio,on=c&&c.mode&&c.mode!=="none",left=gap(now,addDays(ws,6)),coming=0;
    if(sp&&w.plan)for(var j=0;j<=left;j++){var pl=planOn(sp,addDays(now,j));
      if(pl.day&&!pl.rest&&pl.kind!=="done")(pl.day.ex||[]).forEach(function(e){if(isActivity(e.name))coming+=eqMin(e.name,num(e.min)||30,e.rpe);});}
    var short=w.aim-w.done-coming;
    if(on&&w.plan&&left<=2&&short>=15)
      add({id:"cardio-left",area:"train",sev:1,title:fill(t("{n} minutes of cardio left this week"),{n:Math.round((w.aim-w.done)/5)*5}),
        why:t("Walking counts, and so does a match or a ride: log whatever you did. A hard minute counts for two."),
        fix:{label:t("Log cardio or a sport"),act:"tocardio"},sig:[ws]});
    else if(on&&w.plan&&w.step>w.plan&&w.lately.eq>=w.plan*.9)
      add({id:"cardio-up",area:"train",sev:1,title:fill(t("Ready for {n} minutes of cardio a week"),{n:w.step}),
        why:fill(t("You have held {a} minutes a week. About a tenth more is the safe step on the way to {g}."),{a:w.lately.eq,g:w.goal}),
        fix:{label:fill(t("Step up to {n} minutes a week"),{n:w.step}),act:"cardioup",min:w.step},sig:[w.step]});
    else if(!c&&!w.plan&&!w.done&&!w.lately.eq&&ss.length>=4&&(goals.indexOf("lose")>=0||goals.indexOf("endurance")>=0))
      add({id:"cardio-none",area:"train",sev:1,title:t("No cardio in your plan yet"),
        why:fill(t("Your food does most of the work. Easy cardio helps keep the result and your heart fit: {n} minutes this week is a good start."),{n:w.step}),
        fix:{label:t("Add cardio to my plan"),act:"cardioset"},sig:[goals]});}
  /* ---- something learned, to be told it is right (engine/learn.js) ---- */
  var la=S.active?null:toAsk();
  if(la)add({id:"learn-ask",area:la.area==="food"?"food":"train",sev:1,title:t("I noticed something. Is it right?"),why:la.seen+" "+la.use,head:la.say,
    options:[{id:"yes",say:t("Yes, use it"),give:""},{id:"no",say:t("No, that's not me"),give:""}],fix:{label:"",act:"learn",q:la.id},sig:[la.id,la.say]});
  /* ---- the facts put together (engine/reason.js) ---- */
  if(!S.active)reasons().forEach(function(f){if(f.area==="food"?usesFood():usesTrain())out.push(f);});
  return out;}

export {watch};
