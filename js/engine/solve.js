/* Bunyan — the coach tries the fixes before it offers them (3.80)
   Owner, 22 Dec: the coach said the week was too short for every muscle and offered "Change
   my days or time"; no day or time he picked solved it, and the plan's own page said more
   equipment would. "I see no actual recommendations from the app to actually solve the
   problem … I need the coach is the brain." Neither had tried anything: with body weight
   only, six days of ninety minutes trained the same muscles as four of sixty.

   solve() takes the week as it is, builds it again with each change a person could make
   (the same days arranged for the muscles that are short, longer sessions, another day, one
   more piece of equipment, a gym, and two at once when no one change is enough) and counts
   the sets each one really gives, with the same builder and the same count the plan and
   its check use (plan.js, volume.js). What does not help is never offered. What is offered
   says what it gives, and applying it installs the very week that was counted.

   Equipment is not offered (4.62). Owner, 27 Dec, with none: "I always get this notification
   even though I have no equipment … some day I might train in a gym or add equipment, but at
   the moment there is none, so what should the smart coach do?" What they have is what the week
   is planned for. What a piece of kit would add is still worked out (sol.kit), for one quiet line
   on the program's own page; it is never a card, a dot or a recommendation.

   setupChange() is the other half: the week was built for a goal, days, time, equipment and
   sore spots (plan.js setupOf, kept in meta.setup); when those move on, the coach says so
   and offers the week for how things are now.

   Nothing here writes to S except applySolution and adaptWeek. */
import {statusOf} from "../coach/landmarks.js";
import {t, tm} from "../i18n/dict.js";
import {cardioOn, kitFrom, meets, needsOf} from "../data/gearart.js";
import {exRec, muscleOf} from "../data/exercises.js";
import {exName} from "../i18n/exnames.js";
import {isActivity} from "../data/activities.js";
import {goalOf} from "../data/goals.js";
import {focusMuscles} from "../data/parts.js";
import {addProgram, S, split, trainOn} from "../state.js";
import {num, today} from "../util.js";
import {addDays, weekStartOf} from "./schedule.js";
import {HOW, avoids, BUILT, generatePlan, LEVELS, limitsOf, rebalance, setupOf, standIn, usable} from "./plan.js";
import {rebase} from "./drift.js";
import {volumeCheck} from "./volume.js";
import {frequency} from "./kb.js";
import {macroTargets} from "./formulas.js";

function copy(x){return JSON.parse(JSON.stringify(x));}
function levelOf(p){return statusOf(p);}
/* Each judged muscle's sets, which are short, and by how much in all. */
function measure(prog,p){
  var vc=volumeCheck(prog,levelOf(p),goalOf(p.goal).train),by={},low=[],high=0,gap=0;
  vc.forEach(function(v){by[v.m]=v.sets;if(v.status==="low"){low.push(v.m);gap+=v.lo*0.7-v.sets;}if(v.status==="high")high++;});
  return {by:by,low:low,high:high,gap:gap};}
function better(a,b){return a.low.length<b.low.length&&a.high<=b.high||a.low.length===b.low.length&&a.high<=b.high&&a.gap<b.gap-1;}

/* Of the weekdays chosen, the ones they turn up on: a week cut to three days must not land on
   the day they never come. The last eight weeks' workouts are counted; at a tie, the order chosen. */
function keptDays(wd,n){
  var by={},from=addDays(today(),-56);(S.sessions||[]).forEach(function(s){if(s.date<from)return;var d=new Date(s.date+"T00:00:00Z").getUTCDay()||7;by[d]=(by[d]||0)+1;});
  if(!Object.keys(by).length)return [];
  return wd.map(function(d,i){return [d,by[d]||0,i];}).sort(function(a,b){return b[1]-a[1]||a[2]-b[2];}).slice(0,n).map(function(x){return x[0];}).sort(function(a,b){return a-b;});}
/* The profile and equipment with a change made. */
function withChange(p,gear,c){
  var q=Object.assign({},p);
  if(c.mins)q.mins=c.mins;
  if(c.days){q.days=c.days;if((q.wd||[]).length&&q.wd.length!==c.days)q.wd=c.days<q.wd.length?keptDays(q.wd,c.days):[];
    /* A training day more is part of the day's energy too (the assessment's own step). */
    if(num(p.activity)&&num(p.days))q.activity=Math.min(1.9,Math.round((num(p.activity)+(c.days-num(p.days))*0.05)*1000)/1000);}
  if(c.focus)q.focus=(p.focus||[]).concat(c.focus.filter(function(m){return focusMuscles(p.focus).indexOf(m)<0;}));
  return {p:q,gear:c.gym?null:c.kit?(gear||[]).concat(["Bodyweight",c.kit]).filter(function(x,i,a){return a.indexOf(x)===i;}):gear};}
/* A week the coach built and nobody has rearranged is built again; any other program keeps
   its days and exercises, with sets moved and what is missing added where there is room. */
function ownWeek(prog){return !!(prog&&(prog.built||prog.from===BUILT||prog.id===BUILT));}
/* The list of what they have with the everyday things in it (js/data/gearart.js "bags"). */
function homeKit(p,gear){return (S.kit||kitFrom(gear,p.bar)).concat("bags").filter(function(x,i,a){return a.indexOf(x)===i;});}
function tryOut(prog,p,gear,c){
  if(c.home){var k0=S.kit;S.kit=homeKit(p,gear);try{var h=tryOut(prog,p,gear,Object.assign({},c,{home:0}));return h&&Object.assign(h,{kit:S.kit});}finally{if(k0)S.kit=k0;else delete S.kit;}}
  var w=withChange(p,gear,c),best=null;
  if(!c.days&&!c.focus&&!c.build&&!c.fresh){var a=copy(prog);
    try{rebalance(a,w.p,w.gear);best={prog:a,how:"balance",r:measure(a,w.p)};}catch(e){}}
  if(ownWeek(prog)||c.build){try{var b=generatePlan(BUILT,w.p,w.gear),r=measure(b,w.p);
    if(!best||better(r,best.r))best={prog:b,how:"build",r:r};}catch(e){}}
  return best&&Object.assign(best,{p:w.p,gear:w.gear});}

/* Things a person buys for home; machines and cables are "train in a gym". */
var KITS=["Band","Dumbbell","Kettlebell","Barbell"];
/* The most that is asked for: half an hour more, two days more. Someone with twenty minutes is not told to
   find ninety (4.64). */
var MORE=30,MOST=90,DAYS=2;
/* What each change asks of the person, least first: nothing, two bags from the house, a few minutes,
   a day, somewhere else to train. Ten minutes more is less than a day more; forty is not. */
function cost(c){return (c.home?0.5:0)+(c.focus?1:0)+(c.build?2.5:0)+(c.mins?1+c.more/10:0)+(c.kit?3+KITS.indexOf(c.kit)/10:0)+(c.days?3.5*c.moreD:0)+(c.gym?6:0);}
var MEMO={k:null,v:null};
/* → null when nothing is short, else {low, cause, options:[…]}; an option is {id, change,
   low (what is still short), gain:[{m,a,b}], all}. The first is the recommended one.
   cause: arrange (the same time and kit can do it) | closer (they can do more, not all) | time |
   kit (only equipment would: options is empty) | none. kit: what the least equipment that helps
   would give, for the words only. */
/* fresh: the plan will be built from the answers (the assessment), so only what building gives counts,
   never the week in hand with its sets moved. */
function solve(prog,p,gear,fresh){
  if(!prog||!(prog.days||[]).length)return null;
  var k=JSON.stringify([prog.id,prog.schedule,prog.days.map(function(d){return [d.wd,d.ex.map(function(e){return [e.name,e.sets,e.rest];})];}),p.goal,p.goals2,p.level,p.days,p.mins,p.wd,p.focus,p.limits,p.health,p.conds,p.sleep,p.stress,p.cardio,gear,p.bar,S.kit,S.skip,S.favs,!!fresh]);
  if(MEMO.k===k)return MEMO.v;
  var v=work(prog,p,gear,fresh);MEMO={k:k,v:v};return v;}
function work(prog,p,gear,fresh){
  var now=measure(prog,p);if(!now.low.length)return null;
  var has=function(e){return !gear||!gear.length||gear.indexOf(e)>=0;},mins=num(p.mins)||60,days=num(p.days)||3,out=[];
  var add=function(c){var x=tryOut(prog,p,gear,fresh?Object.assign({fresh:1},c):c);
    if(!x||!better(x.r,now))return null;
    var o={id:[c.home?"home":"",c.build?"new":"",c.focus?"focus":"",c.mins?"m"+c.mins:"",c.days?"d"+c.days:"",c.kit||"",c.gym?"gym":""].filter(Boolean).join("+")||"again",change:c,low:x.r.low,all:!x.r.low.length,r:x.r,cost:cost(c),
      gain:now.low.map(function(m){return {m:m,a:now.by[m]||0,b:x.r.by[m]||0};}),prog:x.prog,how:x.how,p:x.p,gear:x.gear,kit:x.kit};
    out.push(o);return o;};
  /* No more days than the book asks of this much experience (acute-variables). */
  var fr=frequency(levelOf(p)),pw=fr&&fr.per||{},top=pw.max!=null?pw.max:Math.max(num(pw.totalBody),num(pw.split))||6;
  /* The first that covers it all, or failing that the one that does the most. */
  var firstOf=function(cs){var best=null,at=out.length;
    for(var i=0;i<cs.length;i++){var o=add(cs[i]);if(!o)continue;
      if(!best||o.all||better(o.r,best.r))best=o;if(o.all)break;}
    out.length=at;if(best)out.push(best);return best;};
  var kitC=KITS.filter(function(e){return !has(e);}).map(function(e){return {kit:e};}),
      isAll=function(o){return !!(o&&o.all);};
  /* 1. What costs no time: the same week laid out again, the short muscles first, and with no weights at all
     what is in every home (once it is known whether there is a bar: engine/plancheck.js "bar"). */
  var again=add({}),focus=ownWeek(prog)?add({focus:now.low.slice()}):null,home=null,
    canHome=!!(p.bar&&gear&&gear.length&&!gear.some(function(g){return /^(Dumbbell|Barbell|Cable|Machine)$/.test(g);})&&(S.kit||[]).indexOf("bags")<0);
  if(again&&focus&&!better(focus.r,again.r))out.splice(out.indexOf(focus),1);
  if(canHome){
    home=add({home:1});if(home&&!homeSays(home).ex.length){out.pop();home=null;}}
  /* A program of their own that what they have cannot fill: a week built for it, beside theirs. */
  if(!ownWeek(prog)&&gear&&gear.length)add({build:1});
  /* 2. Only when that is not enough, time: the fewest minutes more that do it, or the fewest days, and both
     together when neither does alone. Each is tried on top of what the house gives (4.64, owner 27 Dec:
     "combine multiple situations together and build new solutions"). */
  if(!out.some(isAll)){
    var pre=canHome?{home:1}:{},steps=[];for(var m=5;m<=MORE&&mins+m<=MOST;m+=5)steps.push(m);
    var keep=function(o){out.length=0;return o;},free=out.slice(),found=[];
    /* The smallest step that covers it all; where none does, the longest is what can be done. */
    var least=function(c){
      var hi=steps.length-1,top=hi<0?null:keep(add(Object.assign({},pre,c,{mins:mins+steps[hi],more:steps[hi]})));
      if(!isAll(top))return top;
      for(var lo=0;lo<hi;){var mid=(lo+hi)>>1,o=keep(add(Object.assign({},pre,c,{mins:mins+steps[mid],more:steps[mid]})));if(isAll(o)){hi=mid;top=o;}else lo=mid+1;}
      return top;};
    var dayOf=function(k){return {days:days+k,moreD:k};},canDay=function(k){return ownWeek(prog)&&days+k<=Math.min(top,6);};
    out.length=0;
    var byTime=least({}),byDay=null;
    for(var k=1;k<=DAYS&&!isAll(byDay)&&canDay(k);k++){var od=keep(add(Object.assign({},pre,dayOf(k))));if(od&&(!byDay||better(od.r,byDay.r)))byDay=od;}
    if(byTime)found.push(byTime);if(byDay)found.push(byDay);
    if(!found.some(isAll))for(k=1;k<=DAYS&&canDay(k);k++){var both=least(dayOf(k));
      if(!both)continue;
      /* One more short day is a real choice beside longer workouts (4.74): where two more days need
         fewer minutes each than one more does, both are offered. */
      var one=found.filter(function(o){return o.all;})[0];
      if(one?both.all&&both.change.mins<one.change.mins:found.every(function(o){return better(both.r,o.r);}))found.push(both);}
    /* Asked for minutes that change nothing the house had not done already: not offered. */
    out=free.concat(found.filter(function(o){return (!o.change.home||homeSays(o).ex.length)&&(!home||better(o.r,home.r));}));}
  out.sort(function(a,b){return (b.all?1:0)-(a.all?1:0)||(a.all?a.cost-b.cost:a.low.length-b.low.length||a.r.gap-b.r.gap||a.cost-b.cost);});
  /* Where something covers it all, only what does is offered. */
  if(out.length&&out[0].all)out=out.filter(function(o){return o.all;});
  /* What equipment would add, once nothing else is left to do. */
  var kit=null;
  if(!out.length&&kitC.length){kit=firstOf(kitC);out.length=0;
    if(!(kit&&kit.all)&&!(has("Machine")&&has("Barbell")&&has("Cable"))){var g=add({gym:1});out.length=0;if(g&&(!kit||better(g.r,kit.r)))kit=g;}}
  var asks=function(o){return o.change.mins||o.change.days;},free=out.filter(function(o){return !asks(o);});
  return {low:now.low,now:now,kit:kit,cause:!out.length?(kit?"kit":"none"):out[0].change.home?"home":free.some(function(o){return o.all;})?"arrange":out.some(asks)?"time":"closer",
    options:out.slice(0,3)};}

/* ---- in words ------------------------------------------------------------------------- */
function fill(s,o){Object.keys(o).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
/* A thing one might come to have, in the middle of a sentence. */
var KITSAY={Band:"resistance bands",Dumbbell:"dumbbells",Kettlebell:"a kettlebell",Barbell:"a barbell"};
function optionSays(o){
  var c=o.change,l=[];
  if(c.focus)l.push(t("Same days and time, short muscles first"));
  if(c.mins)l.push(fill(t("{n}-minute sessions"),{n:c.mins}));
  if(c.days)l.push(fill(t("Train {n} days a week"),{n:c.days}));
  if(c.home)l.push(t("Use two bags or jugs you can fill"));
  if(c.build)l.push(t("A new week for what you have"));
  return l.length?l.join(" + "):t("Rearrange the week you have");}
function optionGives(o){
  return (o.all?t("Every muscle covered"):t("Closer"))+": "+o.gain.filter(function(g){return g.b>g.a;}).slice(0,3).map(function(g){return tm(g.m).trim()+" "+fill(t("{a} → {b}"),{a:g.a,b:g.b});}).join(S.prefs&&S.prefs.lang==="ar"?"، ":", ");}
/* What bags or jugs would do here, for this person (4.63, owner 27 Dec: "only the right words in the
   right situation, not like a template"): the muscles that gain, what they get now, and the very
   exercises the new week has for them. Nothing to name is nothing to offer (work). */
function homeSays(o){
  o=o.options?o.options[0]:o;
  var ar=S.prefs&&S.prefs.lang==="ar",and=function(l){return l.length<2?l.join(""):l.slice(0,-1).join(ar?"، ":", ")+t(" and ")+l[l.length-1];},
    of={},ex=[];
  o.prog.days.forEach(function(d){d.ex.forEach(function(e){var m=muscleOf(e.name);if(/bags/.test(needsOf(e.name,exRec(e.name))||"")){of[m]=1;if(ex.indexOf(e.name)<0)ex.push(e.name);}});});
  /* A muscle that gains only because the week was laid out again is not the bags' doing. */
  var g=o.gain.filter(function(x){return x.b>x.a&&of[x.m];}).sort(function(a,b){return (b.b-b.a)-(a.b-a.a);}).slice(0,2),ms=g.map(function(x){return x.m;}),
    m=and(ms.map(function(x){var n=tm(x).trim();return ar?n:n.toLowerCase();}));
  ex=ex.filter(function(n){return ms.indexOf(muscleOf(n))>=0;});
  /* One for each muscle first, then a second. */
  ex.sort(function(a,b){var f=function(n){return ex.filter(function(x){return muscleOf(x)===muscleOf(n);}).indexOf(n);};return f(a)-f(b)||ms.indexOf(muscleOf(a))-ms.indexOf(muscleOf(b));});
  var none=g.length&&g.every(function(x){return !x.a;}),names=and(ex.slice(0,2).map(exName));
  return {ex:ex,title:fill(t(none?"A way to train your {m} at home":"More for your {m}, at home"),{m:m}),
    why:(none?fill(t("Nothing you have trains your {m} yet."),{m:m}):g.length===1?fill(t("Your {m}: {n} sets a week, under your range."),{m:m,n:g[0].a}):fill(t("Your {m} are under your range."),{m:m}))
      +" "+fill(t("Two bags or water jugs, filled, are enough for {x}."),{x:names})
      /* With minutes or a day on top, what those are for. */
      +(o.change.mins&&o.change.days?" "+fill(t(o.change.moreD===1?"The rest needs {n}-minute sessions and one more day.":"The rest needs {n}-minute sessions and two more days."),{n:o.change.mins})
        :o.change.mins?" "+fill(t("The rest needs {d} minutes more a session."),{d:o.change.more}):o.change.days?" "+t(o.change.moreD===1?"The rest needs one more day.":"The rest needs two more days."):"")};}
/* Why, in one line, from what was tried. */
function causeSays(sol,p){
  if(sol.cause==="kit")return t("That is as far as your equipment goes.")+(sol.kit?" "+fill(t("If you ever get {k}, turn it on in My equipment and I'll build it in."),{k:t(sol.kit.change.gym?"a gym":KITSAY[sol.kit.change.kit])}):"");
  if(sol.cause==="time")return fill(t("{d} days of {n} minutes can't hold it all."),{d:num(p.days)||3,n:num(p.mins)||60});
  if(sol.cause==="arrange")return t("Your days and equipment can cover it, arranged differently.");
  if(sol.cause==="home")return homeSays(sol).why;
  if(sol.cause==="closer")return t("Arranged differently, your week gets closer.");
  return t("This is as far as your time and equipment go.");}

/* The change made: the answers, and the very week that was counted. */
function install(prog,how,p,gear,kit){
  S.profile=p;S.gear=gear;if(kit)S.kit=kit;
  prog.meta=Object.assign({},prog.meta,{setup:setupOf(p,gear)});
  if(how==="build"){addProgram(prog,true);rebase("train",true);S.plannedWeekly=(LEVELS[statusOf(p)]).weekly;}
  else{var cur=split();cur.days=prog.days;cur.meta=prog.meta;rebase("train");}}
function applySolution(id){
  var sol=solve(split(),S.profile||{},S.gear),o=sol&&(sol.options.filter(function(x){return x.id===id;})[0]||(!id&&sol.options[0]));
  if(!o)return null;
  targetsFollow(function(){install(copy(o.prog),o.how,copy(o.p),o.gear?o.gear.slice():null,o.kit);});
  rebase("food");
  MEMO={k:null,v:null};return o;}

/* ---- the answers moved on ---------------------------------------------------------------- */
/* Exercises of the program the person can no longer do: not their equipment, or on a sore spot. */
function misfits(prog,p,gear){
  var l=limitsOf(p),out=[];
  (prog&&prog.days||[]).forEach(function(d){(d.ex||[]).forEach(function(e){
    if(isActivity(e.name)||out.indexOf(e.name)>=0)return;
    if(!usable(e.name,gear)||avoids(e.name,l))out.push(e.name);});});
  return out;}
/* Equipment they have now and the week was not built for: nothing recorded is a full gym. */
function newKit(was,gear,bar){
  if(!was||!was.gear)return [];
  if(!gear||!gear.length)return ["gym"];
  /* By the item, where the week was built for a list too. */
  if(was.kit&&S.kit)return S.kit.filter(function(x){return was.kit.indexOf(x)<0;});
  return gear.filter(function(g){return was.gear.indexOf(g)<0&&g!=="Bodyweight";}).concat(was.bar==="no"&&bar==="yes"?["bar"]:[]);}
/* What a week built now would do with it: the exercises on the new things, and the cardio machine. Nothing
   it would use is nothing to say (4.65: a card for a foam roller, or for a bench it would not touch). */
var NEWU={k:null,v:null};
function newUse(prog,p){
  var was=prog.meta&&prog.meta.setup,nk=newKit(was,S.gear,p.bar),c=p.cardio||{},cn=was&&was.kit&&S.kit&&c.mode&&c.mode!=="none"&&(!c.name||c.name==="Walking")&&cardioOn(S.kit.filter(function(x){return was.kit.indexOf(x)<0;}));
  if(!nk.length&&!cn)return null;
  var k=JSON.stringify([prog.id,prog.days.map(function(d){return d.ex.map(function(e){return e.name;});}),nk,S.gear,S.kit,p.bar,p.goal,p.goals2,p.level,p.days,p.mins,p.limits,p.focus,cn]);
  if(NEWU.k!==k){
    var ex=[];if(nk.length)generatePlan(BUILT).days.forEach(function(d){d.ex.forEach(function(e){
      var r=exRec(e.name)||{},q=(needsOf(e.name,r)||"").split(/[ \/]/),old=prog.days.some(function(x){return x.ex.some(function(y){return y.name===e.name;});});
      if(!old&&ex.indexOf(e.name)<0&&(nk[0]==="gym"?r.e&&r.e!=="Bodyweight"&&was.gear.indexOf(r.e)<0:nk.some(function(x){return q.indexOf(x)>=0||x===r.e;})))ex.push(e.name);});});
    NEWU={k:k,v:ex.length||cn?{ex:ex,cardio:cn?cn[0]:null}:null};}
  return NEWU.v;}
/* The week put away when the equipment went (adaptWeek), when all of it can be done again. */
function weekBack(prog,p){
  var b=prog&&prog.meta&&prog.meta.before;
  return b&&b.prog&&!misfits(b.prog,p,S.gear).length?b:null;}
/* → null, or {what:[…], out:[names]}. what: goal | level | days | mins | gear | limits | back0 (the
   week from before the equipment went fits again) | kit (there is more to train with).
   gear and limits count only when something in the week cannot be done. A week with no record of
   what it was built for (a template, a coach's PDF, one made by hand) is not judged: absent data
   is no history. */
function setupChange(){
  var prog=split(),p=S.profile||{};if(!prog||!(prog.days||[]).some(function(d){return d.ex.length;}))return null;
  var was=prog.meta&&prog.meta.setup,now=setupOf(p,S.gear),what=[],bad=was?misfits(prog,p,S.gear):[];
  if(bad.length)what.push(bad.some(function(n){return !usable(n,S.gear);})?"gear":bad.every(function(n){return avoids(n,["skip"]);})?"skip":bad.every(function(n){return avoids(n,["easy"]);})&&limitsOf(p).indexOf("easy")>=0?"easy":"limits");
  if(was&&!bad.length){
    if(weekBack(prog,p))what.push("back0");
    else if(ownWeek(prog)&&newUse(prog,p))what.push("kit");}
  if(was&&ownWeek(prog)){
    if(was.train!==now.train)what.push("goal");
    ["level","days","mins"].forEach(function(k){if(was[k]&&now[k]&&was[k]!==now[k])what.push(k);});
    /* The rest of the answers a week is built on (3.88: only these six were watched): back
       from time off, what to bring up, the days fixed, health. A week that kept no record
       of them is not judged. */
    if(was.status&&was.status!==now.status&&what.indexOf("level")<0)what.push(was.level===now.level&&now.status===now.level?"back":"level");
    ["focus","wd","health","conds"].forEach(function(k){if(was[k]&&String(was[k])!==String(now[k]))what.push(k);});
    /* Nothing changed but how the coach chooses: offered once (engine/plancheck.js). */
    if(!what.length&&(was.how||1)<2)what.push("method");}
  return what.length?{what:what,out:bad}:null;}
/* A copy to put away, without one put away in it. */
function bare(prog){var c=copy(prog);if(c.meta)delete c.meta.before;return c;}
/* Each exercise that no longer fits, for its closest that does. → how many, how many had none,
   and whether a day was left with nothing. */
function swapIn(prog,p,out){
  var l=limitsOf(p),n=0,lost=0,empty=0;
  prog.days.forEach(function(d){var taken={},had=d.ex.length;d.ex.forEach(function(e){taken[e.name]=1;});
    d.ex=d.ex.filter(function(e){
      if(out.indexOf(e.name)<0)return true;
      var to=standIn(e.name,S.gear,l,taken);n++;if(!to){lost++;return false;}
      taken[to]=1;e.name=to;delete e.exId;delete e.muscle;return true;});
    if(had&&!d.ex.length)empty++;});
  return {n:n,lost:lost,empty:empty};}
/* When the equipment went, a week is built for what is there instead of patched (4.62): a day would
   be left empty, an exercise in ten has no stand-in, or three in ten need one. A gym week patched for
   body weight lost its arm day, and was then called light. */
function patchy(prog,r){var all=prog.days.reduce(function(a,d){return a+d.ex.filter(function(e){return !isActivity(e.name);}).length;},0);
  return r.empty>0||r.lost>all*0.1||r.n>=all*0.3;}
/* The same, asked before anything is changed: does it call for a week of its own? */
var BIG={k:null,v:false};
function bigSwap(prog,ch){
  var k=JSON.stringify([prog.id,prog.days.map(function(d){return d.ex.map(function(e){return e.name;});}),ch.out,S.gear,S.kit,(S.profile||{}).bar]);
  if(BIG.k!==k){var c=copy(prog);BIG={k:k,v:patchy(prog,swapIn(c,S.profile||{},ch.out))};}
  return BIG.v;}
/* What went, in this person's own week (4.65, owner 27 Dec: "could be more specific so the user can actually
   understand what's happening"): how many exercises of how many, which, what they need that is not there,
   and what the week that would be built has instead. */
var LOSS={k:null,v:null};
function lossOf(prog,ch){
  var k=JSON.stringify([prog.id,prog.days.map(function(d){return d.ex.map(function(e){return e.name;});}),ch.out,S.gear,S.kit,S.profile]);
  if(LOSS.k===k)return LOSS.v;
  var all=[],miss={},gone=ch.out.filter(function(n){return !usable(n,S.gear);}),
    lacks=function(n){var r=exRec(n)||{},q=needsOf(n,r),kit=S.kit||kitFrom(S.gear,(S.profile||{}).bar==="no"?"":"yes"),l=[];
      if(q&&q!=="-")q.split(" ").forEach(function(p){if(!meets(p,kit,S.gear||[],true))l.push(p.split("/")[0]);});return l;};
  prog.days.forEach(function(d){d.ex.forEach(function(e){if(!isActivity(e.name)&&all.indexOf(e.name)<0)all.push(e.name);});});
  gone.forEach(function(n){lacks(n).forEach(function(id){miss[id]=(miss[id]||0)+1;});});
  var now=[];generatePlan(BUILT).days.forEach(function(d){d.ex.forEach(function(e){if(all.indexOf(e.name)<0&&now.indexOf(e.name)<0)now.push(e.name);});});
  LOSS={k:k,v:{n:gone.length,of:all.length,ex:gone.slice(0,2),miss:Object.keys(miss).sort(function(a,b){return miss[b]-miss[a];}).slice(0,3),now:now.slice(0,3)}};
  return LOSS.v;}
/* The week for how things are now. Only exercises that no longer fit: each swapped for its
   closest that does (the rest of the week, and its history, stays), or, where the equipment went and
   a patch would not do, a week built for what is there. Else, built again. Either way the week from
   before the equipment went is kept in the new one's meta.before, and comes back with it. */
function adaptWeek(){
  var ch=setupChange(),prog=split(),p=S.profile;if(!ch)return null;
  var w=ch.what,only=function(l){return w.every(function(x){return l.indexOf(x)>=0;});};
  if(only(["back0"])){
    var b=weekBack(prog,p),had=(S.programs||[]).filter(function(x){return x.id===b.prog.id&&x.id!==prog.id;})[0],away=b.date&&b.date<=addDays(today(),-21);
    if(had)trainOn(had.id);
    else{var bk=copy(b.prog);S.programs=(S.programs||[]).filter(function(x){return x.id!==bk.id;});S.programs.push(bk);trainOn(bk.id);}
    var cur=split();cur.meta=Object.assign({},cur.meta,{setup:setupOf(p,S.gear)});rebase("train",true);
    /* Three weeks or more without it: the blocks start at the first phase, as after time off. */
    if(away)S.block={start:weekStartOf(today())};
    return {back:1,name:cur.name,eased:!!away};}
  if(only(["gear","limits","skip"])){
    var gearWent=w.indexOf("gear")>=0,keep=gearWent?(prog.meta&&prog.meta.before||{prog:bare(prog),date:today()}):prog.meta&&prog.meta.before,t0=copy(prog),r=swapIn(t0,p,ch.out);
    if(gearWent&&patchy(prog,r)){
      var nw=generatePlan(BUILT);nw.meta.before=keep;install(nw,"build",p,S.gear);return {built:1,kept:1};}
    prog.days=t0.days;rebalance(prog,p,S.gear);
    prog.meta=Object.assign({},prog.meta,{setup:setupOf(p,S.gear)});if(keep)prog.meta.before=keep;rebase("train");return {swapped:r.n};}
  /* The cardio moves to the machine they have now, unless they chose another kind. */
  if(only(["kit"])){var nu=newUse(prog,p);if(nu&&nu.cardio)p.cardio=Object.assign({},p.cardio,{name:nu.cardio});}
  /* A little more equipment, not all of it back: the week put away waits on. */
  var nx=generatePlan(BUILT);if(only(["kit"])&&prog.meta&&prog.meta.before)nx.meta.before=prog.meta.before;
  install(nx,"build",p,S.gear);return {built:1};}

/* The profile with other training days, its energy and its fixed days with it; the day's
   targets follow when they are the coach's own (targetsFollow). */
function setDays(n){S.profile=withChange(S.profile,S.gear,{days:n}).p;}
function targetsFollow(fn){
  var g=S.goals||{},a=macroTargets(),mine=a&&Math.abs(num(g.kcal)-a.kcal)<=10&&num(g.p)===a.p;fn();
  var b=mine&&macroTargets();if(b&&b.kcal!==a.kcal){g.kcal=b.kcal;g.p=b.p;g.c=b.c;g.f=b.f;return true;}
  return false;}
/* Before an answer the week was built on is changed outside the assessment: a week the coach
   built before it kept this record gets it now, so the change can be seen. */
function noteSetup(){var pr=split();if(ownWeek(pr)&&!(pr.meta&&pr.meta.setup))pr.meta=Object.assign({},pr.meta,{setup:setupOf(S.profile||{},S.gear)});}
export {noteSetup, setDays, targetsFollow, adaptWeek, applySolution, causeSays, measure, misfits, bigSwap, homeSays, lossOf, newUse, optionGives, optionSays, setupChange, solve, tryOut};
