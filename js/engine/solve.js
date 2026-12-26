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

   setupChange() is the other half: the week was built for a goal, days, time, equipment and
   sore spots (plan.js setupOf, kept in meta.setup); when those move on, the coach says so
   and offers the week for how things are now.

   Nothing here writes to S except applySolution and adaptWeek. */
import {statusOf} from "../coach/landmarks.js";
import {t, tm} from "../i18n/dict.js";
import {isActivity} from "../data/activities.js";
import {goalOf} from "../data/goals.js";
import {focusMuscles} from "../data/parts.js";
import {addProgram, S, split} from "../state.js";
import {num, today} from "../util.js";
import {addDays} from "./schedule.js";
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
function tryOut(prog,p,gear,c){
  var w=withChange(p,gear,c),best=null;
  if(!c.days&&!c.focus){var a=copy(prog);
    try{rebalance(a,w.p,w.gear);best={prog:a,how:"balance",r:measure(a,w.p)};}catch(e){}}
  if(ownWeek(prog)){try{var b=generatePlan(BUILT,w.p,w.gear),r=measure(b,w.p);
    if(!best||better(r,best.r))best={prog:b,how:"build",r:r};}catch(e){}}
  return best&&Object.assign(best,{p:w.p,gear:w.gear});}

/* Things a person buys for home; machines and cables are "train in a gym". */
var KITS=["Band","Dumbbell","Kettlebell","Barbell"],MINS=[45,60,75,90];
/* What each change asks of the person, least first: nothing, a few minutes, a thing to
   have, a day, somewhere else to train. */
function cost(c){return (c.focus?1:0)+(c.mins?2+c.more/30:0)+(c.kit?3+KITS.indexOf(c.kit)/10:0)+(c.days?3.5*c.moreD:0)+(c.gym?6:0);}
var MEMO={k:null,v:null};
/* → null when nothing is short, else {low, cause, options:[…]}; an option is {id, change,
   low (what is still short), gain:[{m,a,b}], all}. The first is the recommended one.
   cause: arrange (the same time and kit can do it) | time | kit | any | none. */
function solve(prog,p,gear){
  if(!prog||!(prog.days||[]).length)return null;
  var k=JSON.stringify([prog.id,prog.schedule,prog.days.map(function(d){return [d.wd,d.ex.map(function(e){return [e.name,e.sets,e.rest];})];}),p.goal,p.goals2,p.level,p.days,p.mins,p.wd,p.focus,p.limits,p.health,p.conds,p.sleep,p.stress,p.cardio,gear,S.skip,S.favs]);
  if(MEMO.k===k)return MEMO.v;
  var v=work(prog,p,gear);MEMO={k:k,v:v};return v;}
function work(prog,p,gear){
  var now=measure(prog,p);if(!now.low.length)return null;
  var has=function(e){return !gear||!gear.length||gear.indexOf(e)>=0;},mins=num(p.mins)||60,days=num(p.days)||3,out=[];
  var add=function(c){var x=tryOut(prog,p,gear,c);
    if(!x||!better(x.r,now))return null;
    var o={id:[c.focus?"focus":"",c.mins?"m"+c.mins:"",c.days?"d"+c.days:"",c.kit||"",c.gym?"gym":""].filter(Boolean).join("+")||"again",change:c,low:x.r.low,all:!x.r.low.length,r:x.r,cost:cost(c),
      gain:now.low.map(function(m){return {m:m,a:now.by[m]||0,b:x.r.by[m]||0};}),prog:x.prog,how:x.how,p:x.p,gear:x.gear};
    out.push(o);return o;};
  /* No more days than the book asks of this much experience (acute-variables). */
  var fr=frequency(levelOf(p)),pw=fr&&fr.per||{},top=pw.max!=null?pw.max:Math.max(num(pw.totalBody),num(pw.split))||6;
  /* The first that covers it all, or failing that the one that does the most. */
  var firstOf=function(cs){var best=null,at=out.length;
    for(var i=0;i<cs.length;i++){var o=add(cs[i]);if(!o)continue;
      if(!best||o.all||better(o.r,best.r))best=o;if(o.all)break;}
    out.length=at;if(best)out.push(best);return best;};
  var timeC=MINS.filter(function(m){return m>mins;}).map(function(m){return {mins:m,more:m-mins};}),
      dayC=ownWeek(prog)?[2,3,4,5,6].filter(function(d){return d>days&&d<=top;}).map(function(d){return {days:d,moreD:d-days};}):[],
      kitC=KITS.filter(function(e){return !has(e);}).map(function(e){return {kit:e};});
  var again=add({}),focus=ownWeek(prog)?add({focus:now.low.slice()}):null;
  if(again&&focus&&!better(focus.r,again.r))out.splice(out.indexOf(focus),1);
  var byTime=firstOf(timeC),byDay=firstOf(dayC),byKit=firstOf(kitC);
  if(!(byKit&&byKit.all)&&!(has("Machine")&&has("Barbell")&&has("Cable"))){var g=add({gym:1});if(g&&byKit&&!better(g.r,byKit.r))out.pop();}
  if(!out.some(function(o){return o.all;})){
    var two=[];timeC.slice(0,2).forEach(function(a){dayC.slice(0,1).forEach(function(b){two.push(Object.assign({},a,b));});
      kitC.slice(0,2).forEach(function(b){two.push(Object.assign({},a,b));});});
    dayC.slice(0,1).forEach(function(a){kitC.slice(0,2).forEach(function(b){two.push(Object.assign({},a,b));});});
    var single=out.slice(),b2=firstOf(two);
    if(b2&&single.some(function(o){return !better(b2.r,o.r);}))out.pop();}
  out.sort(function(a,b){return (b.all?1:0)-(a.all?1:0)||(a.all?a.cost-b.cost:a.low.length-b.low.length||a.r.gap-b.r.gap||a.cost-b.cost);});
  /* Where something covers it all, only what does is offered. */
  if(out.length&&out[0].all)out=out.filter(function(o){return o.all;});
  var time=out.some(function(o){return o.change.mins||o.change.days;}),kit=out.some(function(o){return o.change.kit||o.change.gym;}),
    free=out.some(function(o){return o.all&&!o.change.mins&&!o.change.days&&!o.change.kit&&!o.change.gym;});
  return {low:now.low,now:now,cause:!out.length?"none":free?"arrange":time&&kit?"any":time?"time":kit?"kit":"none",
    options:out.slice(0,3)};}

/* ---- in words ------------------------------------------------------------------------- */
function fill(s,o){Object.keys(o).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
var KITSAY={Band:"Add resistance bands",Dumbbell:"Add dumbbells",Kettlebell:"Add a kettlebell",Barbell:"Add a barbell",Cable:"Add a cable machine"};
function optionSays(o){
  var c=o.change,l=[];
  if(c.focus)l.push(t("Same days and time, short muscles first"));
  if(c.mins)l.push(fill(t("{n}-minute sessions"),{n:c.mins}));
  if(c.days)l.push(fill(t("Train {n} days a week"),{n:c.days}));
  if(c.kit)l.push(t(KITSAY[c.kit]));
  if(c.gym)l.push(t("Train in a gym"));
  return l.length?l.join(" + "):t("Rearrange the week you have");}
function optionGives(o){
  return (o.all?t("Every muscle covered"):t("Closer"))+": "+o.gain.filter(function(g){return g.b>g.a;}).slice(0,3).map(function(g){return tm(g.m).trim()+" "+fill(t("{a} → {b}"),{a:g.a,b:g.b});}).join(S.prefs&&S.prefs.lang==="ar"?"، ":", ");}
/* Why, in one line, from what was tried. */
function causeSays(sol,p){
  if(sol.cause==="kit")return t("More days or longer sessions change nothing here: your equipment is the limit.");
  if(sol.cause==="time")return fill(t("{d} days of {n} minutes can't hold it all."),{d:num(p.days)||3,n:num(p.mins)||60});
  if(sol.cause==="arrange")return t("Your days and equipment can cover it, arranged differently.");
  if(sol.cause==="any")return t("More time or more equipment would cover it.");
  return t("This is as far as your time and equipment go.");}

/* The change made: the answers, and the very week that was counted. */
function install(prog,how,p,gear){
  S.profile=p;S.gear=gear;
  prog.meta=Object.assign({},prog.meta,{setup:setupOf(p,gear)});
  if(how==="build"){addProgram(prog,true);rebase("train",true);S.plannedWeekly=(LEVELS[statusOf(p)]).weekly;}
  else{var cur=split();cur.days=prog.days;cur.meta=prog.meta;rebase("train");}}
function applySolution(id){
  var sol=solve(split(),S.profile||{},S.gear),o=sol&&(sol.options.filter(function(x){return x.id===id;})[0]||(!id&&sol.options[0]));
  if(!o)return null;
  targetsFollow(function(){install(copy(o.prog),o.how,copy(o.p),o.gear?o.gear.slice():null);});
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
/* → null, or {what:[…], out:[names]}. what: goal | level | days | mins | gear | limits.
   gear and limits count only when something in the week cannot be done; more equipment than
   before is the volume finding's to use. A week with no record of what it was built for (a
   template, a coach's PDF, one made by hand) is not judged: absent data is no history. */
function setupChange(){
  var prog=split(),p=S.profile||{};if(!prog||!(prog.days||[]).some(function(d){return d.ex.length;}))return null;
  var was=prog.meta&&prog.meta.setup,now=setupOf(p,S.gear),what=[],bad=was?misfits(prog,p,S.gear):[];
  if(bad.length)what.push(bad.some(function(n){return !usable(n,S.gear);})?"gear":bad.every(function(n){return avoids(n,["skip"]);})?"skip":"limits");
  if(was&&ownWeek(prog)){
    if(was.train!==now.train)what.push("goal");
    ["level","days","mins"].forEach(function(k){if(was[k]&&now[k]&&was[k]!==now[k])what.push(k);});
    /* The rest of the answers a week is built on (3.88: only these six were watched): back
       from time off, what to bring up, the days fixed, health. A week that kept no record
       of them is not judged. */
    if(was.status&&was.status!==now.status&&what.indexOf("level")<0)what.push(was.level===now.level&&now.status===now.level?"back":"level");
    ["focus","wd","health","conds"].forEach(function(k){if(was[k]&&String(was[k])!==String(now[k]))what.push(k);});
    /* Nothing changed but how the coach chooses: offered once (engine/plancheck.js). */
    if(!what.length&&(was.how||1)<HOW)what.push("method");}
  return what.length?{what:what,out:bad}:null;}
/* The week for how things are now. Only exercises that no longer fit: each swapped for its
   closest that does (the rest of the week, and its history, stays). Else, built again. */
function adaptWeek(){
  var ch=setupChange(),prog=split(),p=S.profile;if(!ch)return null;
  if(ch.what.every(function(w){return w==="gear"||w==="limits"||w==="skip";})){
    var l=limitsOf(p),n=0;
    prog.days.forEach(function(d){var taken={};d.ex.forEach(function(e){taken[e.name]=1;});
      d.ex=d.ex.filter(function(e){
        if(ch.out.indexOf(e.name)<0)return true;
        var to=standIn(e.name,S.gear,l,taken);n++;if(!to)return false;
        taken[to]=1;e.name=to;delete e.exId;delete e.muscle;return true;});});
    rebalance(prog,p,S.gear);
    prog.meta=Object.assign({},prog.meta,{setup:setupOf(p,S.gear)});rebase("train");return {swapped:n};}
  install(generatePlan(BUILT),"build",p,S.gear);return {built:1};}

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
export {noteSetup, setDays, targetsFollow, adaptWeek, applySolution, causeSays, measure, misfits, optionGives, optionSays, setupChange, solve, tryOut};
