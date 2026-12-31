/* Bunyan — what a request to the coach names
   The chat's other half: a question asks, a request changes something. When the
   matcher (js/coach/intent.js) says a message is a request, this finds what it names —
   an exercise in the library, a day of the program, a food in the database — with the
   matchers the app already uses (the picker's token match and near-miss ranking, the
   program import's name match, the food search), and builds what the chat shows:

     confirm   one change, said in full, waiting for a tap (Add it / Not now);
     pick      one missing piece, its real choices as buttons: which day, which
               exercise, which food;
     matches   nothing matched well: "No exercise called “…”. Closest:" and the
               closest real entries, then None of these.

   It never makes anything up. An exercise is one the library has, a day is one the
   program has, a food is one the database (or My Foods) has; when none is close, the
   answer says so and points to where it can be found. The change itself is run by
   js/ui/handlers/actions.js, the same way the screens' own buttons run it. */
import {mealChosen} from "./answers/ans-meal.js";
import {busyHere} from "./sheets.js";
import {actKcal, actRate, isActivity} from "../data/activities.js";
import {exRec, difficultyOf, exSteps, EXDB, isCompound as isCompoundName, isFav, LIB, movementOfEx, muscleOf as muscleOfName, MUSCLES, patternOf, pickable} from "../data/exercises.js";
import {planOn} from "../engine/dayplan.js";
import {avoids, doseFor, standIn, usable, limitsOf} from "../engine/plan.js";
import {goalOf, whyNoCut} from "../data/goals.js";
import {FOODDB, foodName, fuzzyFoods, findFoods, gramsFor, nutritionFor, parseFoodInput, searchFoods, western} from "../engine/nutrition.js";
import {mealName} from "../engine/meals.js";
import {matchExercise} from "../engine/exmatch.js";
import {findEx} from "./exfind.js";
import {editDist, fuzzTol, fuzzyRank, matchScore, norm, tokenMatch} from "../engine/text.js";
import {fold, spell} from "../coach/intent.js";
import {t, tl, tu} from "../i18n/dict.js";
import {shownLabel} from "./answers/kitfood.js";
import {exName, exSaid, exSpoken, planName} from "../i18n/exnames.js";
import {barKg, deloadDue, incrementFor, inDeload, kcalFloor, lastWeight, leastKcal, who} from "../engine/formulas.js";
import {macroTargetsOf} from "../engine/body.js";
import {addDays, isoWeekday, weekStartOf} from "../engine/schedule.js";
import {S, split} from "../state.js";
import {fmtW, toDisp, wUnit} from "../units.js";
import {fmtN, num, pretty, today} from "../util.js";
import {doseText} from "./dose.js";
import {holdFood, rulesFor, WHOCUT} from "../engine/conditions.js";
import {mealNow, V} from "./view.js";
import {exHay} from "./views/train.js";
import {platePlan} from "./views/session.js";

function fill(s,o){Object.keys(o).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}

/* ---- the words around the names --------------------------------------------------- */
/* What a request says besides what it names: the verbs, the little words, and the
   words for a workout or a program. Taken out before the rest is looked up. */
var FILLER=/(^| )(please|pls|can|could|would|you|u|i|id|want|wanna|like|to|the|a|an|my|me|some|in|into|on|onto|from|of|for|with|at|this|that|it|day|days|workout|workouts|session|program|programme|routine|plan|exercise|exercises|movement|lift|add|put|include|remove|delete|drop|take|out|off|get|rid|no|more|swap|replace|switch|change|substitute|instead|log|record|ate|eaten|had|have|just|ive|i've|and|then|also|current|week|weeks|weekly|this|next|routine|schedule|الاسبوع|اسبوع|ده|الحالي|انا|لسه|ممكن|عايز|عاوز|عايزه|لو|سمحت|ضيف|اضيف|ضيفلي|زود|حط|حطلي|شيل|امسح|احذف|الغي|بدل|غير|استبدل|سجل|سجلي|اكلت|كلت|تمرين|التمرين|يوم|اليوم|برنامج|البرنامج|في|من|على|علي|ل|لـ|مكان)(?= |$)/g;
function rest(text){
  var s=" "+spell(fold(text))+" ",prev;
  do{prev=s;s=s.replace(FILLER," ");}while(s!==prev);
  /* The Arabic article and the prepositions written onto a word: "السكوات" is "سكوات". */
  return s.replace(/\s+/g," ").trim().split(" ").map(function(w){return w.replace(/^(وال|بال|فال|لل|ال)(?=[\u0600-\u06FF]{3})/,"");}).join(" ");}

/* ---- days -------------------------------------------------------------------------- */
var DAYWORD=/^(day|a|b|c|d|\d+|يوم)$/;
function dayWords(d){return [d.name,planName(d.name)].map(function(n){return spell(fold(n)).split(" ").filter(function(w){return w&&!DAYWORD.test(w);});});}
/* The days the text names, and the text without them. "today" is the day on today's
   plan, when there is one. */
var BEFOREDAY="(to|from|in|into|on|for|of|ل|لـ|من|في|يوم|ليوم)",AFTERDAY="(day|days|workout|session|يوم)";
function dayRes(name){
  var n=name.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  return [new RegExp(" "+BEFOREDAY+" (my |the |ال)?"+n+" "),new RegExp(" (ال)?"+n+" "+AFTERDAY+" "),new RegExp(" (ل|لل|بال)"+n+" ")];}
function asDay(fq,name){return !!name&&dayRes(name).some(function(re){return re.test(fq);});}
/* Takes out the day as it was said, and only there: the same word elsewhere ("push"
   in "push ups") stays. */
function dropDay(left,name){
  var res=dayRes(name);
  for(var i=0;i<res.length;i++)if(res[i].test(left))return left.replace(res[i]," ");
  return left;}
function daysIn(text){
  var sp=split(),fq=" "+spell(fold(text))+" ",hit=[],left=fq;
  if(/ (today|tonight|النهارده|انهارده|اليوم) /.test(fq)){
    var pl=planOn(sp,today());
    if(pl.day&&!pl.rest)hit.push(pl.day);
    left=left.replace(/ (today|tonight|النهارده|انهارده|اليوم)(?= )/g," ");}
  /* The whole name ("Push A"), or every word of it that names something ("push") —
     only where it is said as a day: after to, from, in, on or for (or the Arabic for
     them), or before day or workout. "add push ups" names Push-Ups, not the Push day.
     A whole name said wins over the words it shares with other days ("Full Body A" is
     not also Full Body B and C). */
  sp.days.forEach(function(d){
    if(hit.indexOf(d)>=0)return;
    var full=spell(fold(d.name));
    if(asDay(fq,full)){hit.push(d);left=dropDay(left,full);}});
  if(!hit.length)sp.days.forEach(function(d){
    dayWords(d).some(function(ws){
      if(!ws.length||!asDay(fq,ws.join(" ")))return false;
      hit.push(d);left=dropDay(left,ws.join(" "));return true;});});
  /* "push day" when the program has no such day: said back, never matched to another. */
  var miss="";
  if(!hit.length){var mm=/ (?!(?:a|the|my|this|that|rest|leg|arm|one|every|each|a)\b)([^ ]+) day /.exec(left)||/ ل?ل?يوم (?!ال?راحه)([^ ]+) /.exec(left);
    if(mm){miss=mm[1];left=left.replace(mm[0]," ");}}
  /* "Push" names Push A and Push B: both stay, and the person picks. */
  return {days:hit,left:left.replace(/\s+/g," ").trim(),miss:miss};}
function dayOpt(d){
  var pl=planOn(split(),today()),when=pl.day&&pl.day.id===d.id?t("Today"):"";
  return {v:d.id,l:planName(d.name),sub:when||fill(t("{n} exercises"),{n:d.ex.length})};}

/* ---- exercises ---------------------------------------------------------------------- */
function hay(name){var l=LIB.filter(function(x){return x[0]===name;})[0];return l?exHay(l):name+" "+exSaid(name);}
function scoreOf(q,name){var g=exSpoken(name);return Math.max(matchScore(q,name),matchScore(q,exName(name)),g?matchScore(q,g):0);}
/* Words of the query, each landing near a word of the name: how many land. */
function nearWords(q,name){
  var bare=function(w){return w.replace(/^(وال|بال|فال|لل|ال)(?=[\u0600-\u06FF]{3})/,"");};
  var qt=norm(q).split(" ").filter(function(w){return w.length>=3;}).map(bare),nw=norm(name+" "+exSaid(name)).split(" ").map(bare),n=0;
  qt.forEach(function(w){
    var w1=w==="tricep"?"triceps":w==="bicep"?"biceps":w,tol=fuzzTol(w1.length);
    /* A word cut short ("تراي" for "ترايسبس") is the word. */
    if(nw.some(function(x){return (w1.length>=4&&x.indexOf(w1)===0)||(Math.abs(x.length-w1.length)<=tol&&editDist(w1,x,tol)<=tol);}))n++;});
  return n;}
/* What an exercise phrase names, among the names in pool (the library, or the
   program's own): {kind:"one", name} | {kind:"some", names} | {kind:"close", names} |
   {kind:"none"}. "some" is more than one good match: the person picks. "close" is
   only near misses: they are offered, never chosen. */
function findExercise(q,pool){
  q=String(q||"").trim();if(!q)return {kind:"empty"};
  var inPool=function(n){return pool.indexOf(n)>=0;};
  var m=matchExercise(q);
  if(m.conf==="exact"&&inPool(m.name))return {kind:"one",name:m.name};
  /* The name run together or split ("push ups", "pushups", "push-ups"), singular or
     plural: the same exercise. */
  var sq=function(x){return norm(x).replace(/[\s-]+/g,"").replace(/s$/,"");},qs=sq(q);
  var same=qs.length>=4?pool.filter(function(n){return sq(n)===qs||sq(exName(n))===qs||sq(exSpoken(n)||n)===qs;}):[];
  if(same.length===1)return {kind:"one",name:same[0]};
  /* Among equal matches, the ones already in the program come first. */
  var mine={};inProgram().forEach(function(x){mine[x.e.name]=1;});
  var hits=pool.filter(function(n){return tokenMatch(q,hay(n));})
    .map(function(n){return {n:n,s:scoreOf(q,n),m:mine[n]?1:0};}).sort(function(a,b){return b.s-a.s||b.m-a.m||a.n.length-b.n.length;});
  if(hits.length===1)return {kind:"one",name:hits[0].n};
  if(hits.length&&hits[0].s>=85&&(!hits[1]||hits[1].s<hits[0].s))return {kind:"one",name:hits[0].n};
  if(hits.length)return {kind:"some",names:hits.slice(0,4).map(function(h){return h.n;})};
  /* By another name or with a letter wrong, as the search finds it (js/engine/exsearch.js): offered, not chosen. */
  var F=findEx(q,{}),fl=F.score&&!F.near?F.list.map(function(l){return l[0];}).filter(inPool):[];
  if(fl.length)return {kind:"close",names:fl.slice(0,4)};
  /* Near misses: the picker's own ranking first, then the names sharing the most
     words with it, a typo apart at most. */
  var near=fuzzyRank(q,pool,function(n){var g=exSpoken(n);return g?[n,exName(n),g]:[n,exName(n)];},4).map(function(r){return r.item;});
  if(near.length<3){
    var scored=pool.map(function(n){return {n:n,k:nearWords(q,n)};}).filter(function(x){return x.k>0&&near.indexOf(x.n)<0;})
      .sort(function(a,b){return b.k-a.k||a.n.length-b.n.length;});
    near=near.concat(scored.slice(0,4-near.length).map(function(x){return x.n;}));}
  return near.length?{kind:"close",names:near.slice(0,4)}:{kind:"none"};}
function libPool(){return LIB.filter(function(l){return pickable(l[0]);}).map(function(l){return l[0];});}
/* The program's exercises: [{day, e}]. */
function inProgram(){var out=[];split().days.forEach(function(d){d.ex.forEach(function(e){out.push({day:d,e:e});});});return out;}
function exOpt(n,sub){return {v:n,l:exName(n),sub:sub||""};}
/* exName() gives some library names the same Arabic ("بنش بريس" for two benches): the
   library's own name tells them apart, under the row. */
function exOpts(names){
  var o=names.map(function(n){return exOpt(n);});
  o.forEach(function(x){if(o.filter(function(y){return y.l===x.l;}).length>1)x.sub=x.v;});
  return o;}

/* ---- the shapes the chat shows ------------------------------------------------------- */
function pick(what,lead,opts,act,p,slot,none){return {s:"pick",what:what,lead:lead,opts:opts,act:act,p:p,slot:slot,none:!!none};}
/* From → to, pointing the way the line reads: in Arabic it reads right to left, so the
   arrow does too (as the Arabic strings write it, "{a} ← {b}"). */
function ARROW(){return S.prefs&&S.prefs.lang==="ar"?" ← ":" → ";}
function confirm(act,p,o){return Object.assign({s:"confirm",act:act,p:p},o);}
function say(lead,acts){return {s:"say",lead:lead,acts:acts||[]};}
function closeOf(q,names,act,p,slot){
  /* A sentence, not a name (owner, 27 Oct): six words or more that match no exercise
     are not looked up as one; the closest names to a sentence are noise. */
  if(q.split(" ").length>=6)return say(t("I couldn't tell which exercise you mean. Say just its name, or pick it in Training."),[{l:t("Open Training"),a:{"data-tab":"train"}}]);
  /* For an add, the words asked for go with the pick: "None of these" makes them an
     exercise of the person's own (createAsk). */
  if(act==="exercise.add")p=Object.assign({q:q},p);
  return pick("exercise",fill(t("No exercise called “{q}”. Closest:"),{q:q}),exOpts(names),act,p,slot,true);}

/* ---- each request ---------------------------------------------------------------------- */
/* Add: an exercise from the library, to a day of the program. */
/* "a new exercise called …", "my own move …": the words around a name that are not it. */
var NEWEX=/^((create|make|add|put|please|can you|could you) )*((a|an|my|me) )*((new|custom|own) )*((exercise|move|movement|lift) )?((called|named|that s called) )?|^((اعمل|اعملي|ضيف|ضيفلي) )?((تمرين|حركه) )?((جديد|جديده) )?((اسمه|اسمها) )?/;
function planAdd(text,p){
  p=p||{};
  var dd=daysIn(text),q=rest(dd.left).replace(NEWEX,"").trim();
  if(!p.name){
    var r=findExercise(q,libPool());
    if(r.kind==="empty")return say(t("Which exercise? Say its name, like “add Leg Press to Legs”."));
    if(r.kind==="none")return createAsk(q,{day:p.day||(dd.days.length===1?dd.days[0].id:"")});
    if(r.kind==="close")return closeOf(q,r.names,"exercise.add",{day:p.day||(dd.days.length===1?dd.days[0].id:"")},"name");
    if(r.kind==="some")return pick("exercise",t("Which exercise?"),exOpts(r.names),"exercise.add",{day:p.day||(dd.days.length===1?dd.days[0].id:"")},"name");
    p.name=r.name;}
  return addNext(p,dd.days,dd.miss);}
function addNext(p,days,miss){
  var sp=split();
  if(!p.day){
    var ds=(days&&days.length?days:sp.days).filter(function(d){return d.ex.length;});
    if(ds.length===1)p.day=ds[0].id;
    else if(!ds.length)return say(t("Your program has no days yet."),[{l:t("Plan my training"),a:{"data-csec":"train","data-ctsub":"program"}}]);
    else return pick("day",(miss?fill(t("Your program has no “{d}” day."),{d:miss})+" ":"")+fill(t("Add {ex} to which day?"),{ex:exName(p.name)}),ds.map(dayOpt),"exercise.add",{name:p.name},"day");}
  var d=sp.days.filter(function(x){return x.id===p.day;})[0];
  if(!d)return say(t("That day isn't in your program any more."));
  if(d.ex.some(function(e){return e.name===p.name;}))
    return say(fill(t("{ex} is already in {day}."),{ex:exName(p.name),day:planName(d.name)}));
  var act=isActivity(p.name);
  return confirm("exercise.add",{name:p.name,day:d.id},{
    lead:fill(t("Add {ex} to {day}?"),{ex:exName(p.name),day:planName(d.name)}),
    item:exName(p.name),detail:fill(t("{d} · last in the day"),{d:act?fill(t("{n} min"),{n:30}):doseLine(doseFor(p.name))}),
    cta:t("Add it"),done:fill(t("Added {ex} to {day}."),{ex:exName(p.name),day:planName(d.name)}),
    undone:fill(t("Undone. {day} is as it was."),{day:planName(d.name)})});}

/* ---- an exercise of the person's own ---------------------------------------------------
   Asked for by a name the library doesn't have ("add Turkish get-ups to Monday", or
   "None of these" under the closest): made the way the picker makes one (a name and
   the muscle it works, no picture or guide), saved to the library and added to a day,
   with Undo. The muscle is asked, never guessed: it decides the volume counts. */
var OWN_MUSCLES=MUSCLES.filter(function(m){return m!=="Cardio"&&m!=="Sports";});
function ownName(q){
  var s=String(q||"").replace(/[^\w\u0600-\u06FF' -]/g," ").replace(/\s+/g," ").trim().slice(0,48);
  return s.replace(/(^|[ -])([a-z])/g,function(m,a,b){return a+b.toUpperCase();});}
function createAsk(q,p){
  var name=ownName(q);
  if(name.replace(/[^A-Za-z\u0600-\u06FF]/g,"").length<3)return say(t("Which exercise? Say its name, like “add Leg Press to Legs”."));
  return pick("muscle",fill(t("“{n}” isn't in the library. I can add it as an exercise of your own. Which muscle does it work most?"),{n:name}),
    OWN_MUSCLES.map(function(m){return {v:m,l:t(m)};}),"exercise.create",Object.assign({},p,{name:name}),"m",false);}
function createNext(p){
  var sp=split();
  if(!p.m)return createAsk(p.name,p);
  if(LIB.some(function(l){return l[0].toLowerCase()===String(p.name).toLowerCase();}))return addNext({name:p.name,day:p.day},null);
  if(!p.day){
    var ds=sp.days.filter(function(d){return d.ex.length;});
    if(ds.length===1)p.day=ds[0].id;
    else if(!ds.length)return say(t("Your program has no days yet."),[{l:t("Plan my training"),a:{"data-csec":"train","data-ctsub":"program"}}]);
    else return pick("day",fill(t("Add {ex} to which day?"),{ex:p.name}),ds.map(dayOpt),"exercise.create",{name:p.name,m:p.m},"day");}
  var d=sp.days.filter(function(x){return x.id===p.day;})[0];
  if(!d)return say(t("That day isn't in your program any more."));
  return confirm("exercise.create",{name:p.name,m:p.m,day:d.id},{
    lead:fill(t("Add {ex}, your own exercise for {m}, to {day}?"),{ex:p.name,m:t(p.m).toLowerCase(),day:planName(d.name)}),
    item:p.name,detail:fill(t("{d} · last in the day"),{d:doseLine(doseFor(p.name))})+" · "+t("no picture or guide"),
    cta:t("Add it"),done:fill(t("Added {ex} to {day}. It's in your library too."),{ex:p.name,day:planName(d.name)}),
    undone:fill(t("Undone. {day} is as it was, and {ex} is out of your library."),{day:planName(d.name),ex:p.name})});}

/* Sets × reps, and the rest, as a line. */
function doseLine(z){return z.sets+" × "+(z.lo===z.hi?z.lo:z.lo+"–"+z.hi)+" · "+fill(t("{s} s rest"),{s:z.rest});}
/* Exercises for a muscle, chosen for this person: from the library, what their kit
   allows (usable), nothing that loads a sore spot they named (avoids), no skill moves
   for someone new, the big compound lifts first and what is already in the program
   marked; each with the goal's own prescription (doseFor). A pick: tapping one adds it
   to a day, asking which, the same as "add … to …". */
var SKILL=/Nordic|Pistol|Muscle[- ]Up|Handstand|One[- ]Arm Push|Planche|Dragon|Human Flag|Front Lever|Back Lever/i;
function suggestExercises(muscle){
  var p=S.profile||{},limits=limitsOf(p),gear=S.gear,mine={};
  split().days.forEach(function(d){d.ex.forEach(function(e){mine[e.name]=1;});});
  var pool=LIB.filter(function(l){var n=l[0];
    return pickable(n)&&!isActivity(n)&&muscleOfName(n)===muscle&&usable(n,gear)&&!avoids(n,limits)&&!(p.level==="new"&&(SKILL.test(n)||/Advanced|Expert/.test(difficultyOf(n)||"")));})
    .map(function(l){return l[0];});
  if(!pool.length)return say(fill(t("Nothing in the library trains {m} with your equipment and around what you've said hurts."),{m:t(muscle).toLowerCase()}),
    [{l:t("Open Training"),a:{"data-tab":"train"}}]);
  /* For size and strength a move that takes a load comes before the same move with
     none, when there is something to load it with. */
  var loadGoal=/^(hyp|str|pow)$/.test(goalOf(p.goal).train)&&gear&&gear.some(function(g){return g!=="Bodyweight";});
  function score(n){var e=(exRec(n)||{}).e||"";
    return (isCompoundName(n)?4:0)+(loadGoal&&e&&e!=="Bodyweight"?2:0)+(mine[n]?1:0)
      +(p.level==="new"&&difficultyOf(n)==="Beginner"?3:0);}
  pool.sort(function(a,b){return score(b)-score(a);});
  /* Stretches, holds and cardio drills are not what "exercises for legs" means, unless
     the goal is mobility or endurance. A spread, not five versions of one move: at most
     two of each movement, by the move its name says. */
  var tr=goalOf(p.goal).train,side=tr==="mob"?/Conditioning|Isometric/:tr==="end"?/Mobility|Isometric/:/Mobility|Conditioning|Isometric/;
  var noJumps=(p.level==="new"&&tr!=="pow")||(p.health||[]).length>0;
  var main=pool.filter(function(n){return !side.test(patternOf(n)||"")&&!(noJumps&&/jump|bound|hop|plyo|burpee|skater/i.test(n))
    &&!(tr!=="pow"&&/atlas|drag|yoke|log lift|tire|sled|keg|farmer/i.test(n));});
  if(main.length)pool=main;
  var MOVE=/squat|lunge|step|deadlift|thrust|bridge|press|push|fly|row|pull|chin|curl|raise|extension|kickback|dip|crunch|plank/i;
  var seen={},top=[];
  pool.forEach(function(n){var m=n.match(MOVE),k=m?m[0].toLowerCase():n;if(top.length<5&&(seen[k]||0)<2){seen[k]=(seen[k]||0)+1;top.push(n);}});
  var G=goalOf(p.goal);
  var lead=fill(t("For {m}, for {g}, with what you train with:"),{m:t(muscle).toLowerCase(),g:t(G.label).toLowerCase()})
    +((p.health||[]).length?" "+t("Keep the effort moderate until a professional has cleared you."):"")
    +(limits.length?" "+t("Moves the app keeps away from what you said hurts are left out; stop anything that brings it on."):"")+" "+t("Tap one to add it to a day.");
  return pick("exercise",lead,top.map(function(n){var o=exOpt(n,doseLine(doseFor(n))+(mine[n]?" · "+t("in your program"):""));return o;}),
    "exercise.add",{},"name",false);}

/* Remove: an exercise that is in the program, from the day it is in. */
function planRemove(text,p){
  p=p||{};
  var dd=daysIn(text),q=rest(dd.left),all=inProgram();
  var scope=dd.days.length?all.filter(function(x){return dd.days.indexOf(x.day)>=0;}):all;
  if(!p.name){
    var names=[];scope.forEach(function(x){if(names.indexOf(x.e.name)<0)names.push(x.e.name);});
    var r=findExercise(q,names);
    if(r.kind==="empty")return say(t("Which exercise? Say its name, like “remove Leg Press from Legs”."));
    if(r.kind==="none"||r.kind==="close"){
      var lib=findExercise(q,libPool());
      if(lib.kind==="one")return say(fill(t("{ex} isn't in your program, so there's nothing to take out."),{ex:exName(lib.name)}));
      if(r.kind==="close")return closeOf(q,r.names,"exercise.remove",{day:p.day||""},"name");
      return say(fill(t("No exercise called “{q}” in your program."),{q:q}),[{l:t("Open Training"),a:{"data-tab":"train"}}]);}
    if(r.kind==="some")return pick("exercise",t("Which exercise?"),exOpts(r.names),"exercise.remove",{day:p.day||""},"name");
    p.name=r.name;}
  var where=scope.filter(function(x){return x.e.name===p.name&&(!p.day||x.day.id===p.day);});
  if(!where.length)return say(fill(t("{ex} isn't in your program, so there's nothing to take out."),{ex:exName(p.name)}));
  if(where.length>1)return pick("day",fill(t(where.length===2?"{ex} is in two workouts this week. Which one?":"{ex} is in {n} workouts. Which one?"),{ex:exName(p.name),n:where.length}),
    where.map(function(x){return dayOpt(x.day);}),"exercise.remove",{name:p.name},"day");
  var w=where[0];
  return confirm("exercise.remove",{id:w.e.id,day:w.day.id,name:p.name},{
    lead:fill(t("Take {ex} out of {day}?"),{ex:exName(p.name),day:planName(w.day.name)}),
    item:exName(p.name),detail:isActivity(p.name)?"":doseText(w.e),
    cta:t("Remove it"),done:fill(t("Removed {ex} from {day}."),{ex:exName(p.name),day:planName(w.day.name)}),
    undone:fill(t("Undone. {day} is as it was."),{day:planName(w.day.name)})});}

/* Swap: an exercise in the program for one in the library. "for", "with", "to" and
   Arabic "بـ" split the two; "instead of" names them the other way round. */
var SWAPSPLIT=/ (?:for|with|to|by|into|ب|بـ|بال) /,INSTEAD=/ (?:instead of|in place of|مكان|بدل) /;
function swapParts(text){
  var fq=" "+spell(fold(text))+" ";
  /* "Y instead of X"; an Arabic بدل at the start is the verb ("بدل X بـY"), not "instead". */
  if(INSTEAD.test(fq)){var a=fq.split(INSTEAD);if(rest(a[0]))return {from:a.slice(1).join(" "),to:a[0]};}
  var b=fq.split(SWAPSPLIT);
  if(b.length<2){var m=/^(.*?) بال(\S.*)$/.exec(fq.trim());if(m)return {from:m[1],to:m[2]};}
  return {from:b[0]||"",to:b.slice(1).join(" ")};}
function planSwap(text,p){
  p=p||{};
  var dd=daysIn(text),parts=swapParts(dd.left),all=inProgram();
  var scope=dd.days.length?all.filter(function(x){return dd.days.indexOf(x.day)>=0;}):all;
  var fq=rest(parts.from),tq=rest(parts.to);
  if(!p.from){
    var names=[];scope.forEach(function(x){if(names.indexOf(x.e.name)<0)names.push(x.e.name);});
    var r=findExercise(fq,names);
    if(r.kind==="empty")return say(t("Which exercise? Say both, like “swap Squat for Leg Press”."));
    if(r.kind==="none"||r.kind==="close"){
      if(r.kind==="close")return Object.assign(closeOf(fq,r.names,"exercise.swap",{day:p.day||"",tq:tq},"from"),{});
      return say(fill(t("No exercise called “{q}” in your program."),{q:fq}),[{l:t("Open Training"),a:{"data-tab":"train"}}]);}
    if(r.kind==="some")return pick("exercise",t("Which exercise?"),exOpts(r.names),"exercise.swap",{day:p.day||"",tq:tq},"from");
    p.from=r.name;}
  if(!p.name){
    var q2=p.tq!=null?p.tq:tq;
    /* No name given: the closest ones, for the same muscles, with their kit and away from what is sore. */
    if(!q2){var tk0={},op0=[],lm0=limitsOf(S.profile),hurts=[];all.forEach(function(x){tk0[x.e.name]=1;});
      [["knee",/knee|ركب/],["shoulder",/shoulder|كتف/],["back",/back hurts|back pain|sore back|ضهر/]].forEach(function(z){if(z[1].test(fold(text)))hurts.push(z[0]);});
      hurts=hurts.concat((S.profile.limits||[]).filter(function(k){return hurts.indexOf(k)<0;}));
      var LOADS={knee:/squat|lunge|jump|split|step|pistol|leg extension/i,back:/deadlift|good morning|bent over|barbell squat|clean|snatch|swing|hyperext/i,shoulder:/overhead|military|shoulder press|upright|behind|dips|arnold|pushups?/i};
      for(var s0=0;s0<40&&op0.length<4;s0++){var nx0=null;try{nx0=standIn(p.from,S.gear,lm0,tk0);}catch(e){}if(!nx0||tk0[nx0])break;tk0[nx0]=1;if(!/neck|behind/i.test(nx0)&&!hurts.some(function(k){return LOADS[k]&&LOADS[k].test(nx0);}))op0.push(nx0);}
      if(op0.length)return pick("exercise",fill(t("Instead of {ex}, for the same muscles. Pick one:"),{ex:exName(p.from)}),exOpts(op0),"exercise.swap",{day:p.day||"",from:p.from},"name");}
    if(!q2)return say(fill(t("Swap {ex} for what? Say the exercise, like “swap {ex} for Leg Press”."),{ex:exName(p.from)}));
    var r2=findExercise(q2,libPool().filter(function(n){return n!==p.from;}));
    if(r2.kind==="none")return say(fill(t("No exercise called “{q}” in the library."),{q:q2})+" "+t("The picker on any day lists all of them."));
    if(r2.kind==="close")return closeOf(q2,r2.names,"exercise.swap",{day:p.day||"",from:p.from},"name");
    if(r2.kind==="some")return pick("exercise",t("Which exercise?"),exOpts(r2.names),"exercise.swap",{day:p.day||"",from:p.from},"name");
    p.name=r2.name;}
  /* In the workout under way and not started yet: for today, or the program. */
  var live=S.active?S.active.entries.findIndex(function(e){return e.name===p.from&&!e.sets.length;}):-1;
  if(live>=0&&!p.scope)return pick("scope",fill(t("Swap {old} for {new}: for today, or in your program?"),{old:exName(p.from),new:exName(p.name)}),
    [{v:"today",l:t("Swap for today"),sub:t("Your program stays as it is.")},{v:"program",l:t("Change your program"),sub:""}],
    "exercise.swap",{from:p.from,name:p.name,day:p.day||""},"scope");
  if(p.scope==="today"&&live>=0)return confirm("exercise.swapToday",{i:live,name:p.name},{
    lead:fill(t("Swap {old} for {new} for today?"),{old:exName(p.from),new:exName(p.name)}),
    item:exName(p.name),detail:t("Your program stays as it is."),cta:t("Swap it"),
    done:fill(t("Swapped {old} for {new} for today."),{old:exName(p.from),new:exName(p.name)}),
    undone:t("Undone. Today's workout is as it was.")});
  var where=scope.filter(function(x){return x.e.name===p.from&&(!p.day||x.day.id===p.day);});
  if(!where.length)return say(fill(t("{ex} isn't in your program, so there's nothing to swap."),{ex:exName(p.from)}));
  if(where.length>1)return pick("day",fill(t(where.length===2?"{ex} is in two workouts this week. Which one?":"{ex} is in {n} workouts. Which one?"),{ex:exName(p.from),n:where.length}),
    where.map(function(x){return dayOpt(x.day);}),"exercise.swap",{from:p.from,name:p.name,scope:p.scope||""},"day");
  var w=where[0];
  return confirm("exercise.swap",{id:w.e.id,day:w.day.id,name:p.name,from:p.from},{
    lead:fill(t("Swap {old} for {new} in {day}?"),{old:exName(p.from),new:exName(p.name),day:planName(w.day.name)}),
    item:exName(p.name),detail:isActivity(p.name)||isActivity(p.from)?"":fill(t("Same sets, reps and rest: {d}"),{d:doseText(w.e)}),
    cta:t("Swap it"),done:fill(t("Swapped {old} for {new} in {day}."),{old:exName(p.from),new:exName(p.name),day:planName(w.day.name)}),
    undone:fill(t("Undone. {day} is as it was."),{day:planName(w.day.name)})});}

/* Log: a food from the database, in the amount said or one serving, to the meal said
   or the time of day's. */
var MEALS=[["Breakfast",/(^| )(breakfast|فطار|فطور|الفطار|الفطور|للفطار|للفطور|عالفطار)( |$)/],["Lunch",/(^| )(lunch|غدا|غداء|الغدا|الغداء|للغدا|للغداء|عالغدا)( |$)/],
  ["Dinner",/(^| )(dinner|supper|عشا|عشاء|العشا|العشاء|للعشا|للعشاء|عالعشا)( |$)/],["Snack",/(^| )(snack|snacks|سناك)( |$)/]];
function mealIn(fq){for(var i=0;i<MEALS.length;i++)if(MEALS[i][1].test(fq))return MEALS[i][0];return "";}
var INGREDIENT=/raw|powder|dry|dried|flour|starch|uncooked/i;
function foodById(id){return (S.myFoods||[]).concat(FOODDB||[]).filter(function(f){return f.id===id;})[0]||null;}
function foodShown(f){return foodName(f);}
/* A food said, against the food list: one clear match, a few close ones to choose
   from, or none (with the nearest names, if any). */
function foodFor(query){
  var hits=searchFoods(query,6).filter(function(h){return h.score>=60;});
  if(!hits.length){var nr=findFoods(query,4);return {kind:"none",opts:(nr.length?nr:fuzzyFoods(query,4)).map(function(x){return x.f;})};}
  /* As people eat it, as the food answers read it: "chicken breast" is the cooked
     entry, not the raw one, when both match about as well. */
  var eaten=hits.filter(function(h){return h.score>=hits[0].score-12&&!INGREDIENT.test(h.f.n);});
  var pool=eaten.length?eaten:hits,top=pool[0],close=pool.filter(function(h){return h.score>=top.score-6;});
  if(top.score<100&&close.length>1)return {kind:"some",opts:close.slice(0,4).map(function(h){return h.f;})};
  return {kind:"one",f:top.f};}
function foodOpt(f){return {v:f.id,l:foodShown(f),sub:fill(t("{n} kcal"),{n:fmtN(nutritionFor(f,f.per||100).kcal)})+" / "+fill(t("{n} g"),{n:f.per||100})};}
function planLog(text,p,it){
  p=p||{};
  /* A comma between foods is a separator, and fold() would drop it. */
  /* A point between two figures is kept: fold() would make "0.5 cup" five cups (31 Dec). */
  var pt=function(x){return x.replace(/(\d)p(\d)/g,"$1.$2");};
  var fq=" "+fold(western(text||"").replace(/(\d)\.(\d)/g,"$1p$2").replace(/[,،]/g," and "))+" ",meal=p.meal!=null?p.meal:mealIn(fq);
  var s=fq;MEALS.forEach(function(m){s=s.replace(m[1]," ");});
  /* The foods are told apart before the filler words go ("and", "with" are filler to
     rest(), and separators to parseFoodInput): each piece is cleaned on its own. */
  var parts=s.replace(/(^| )(and|with|plus|on)(?= |$)|\+|،/g,",").replace(/\s+و\s+/g,",").replace(/\s+و(?=[ء-ي\d])/g,",").replace(/\s+مع\s+/g,",").split(","),dish=[" with "," and "," مع "," و"].map(function(j){return parts.map(function(x){return rest(x).trim();}).filter(Boolean).join(j);}).filter(function(d){return parts.length>1&&FOODDB&&(searchFoods(d,1)[0]||{}).score===100;})[0];
  var q=parts.map(function(x){return rest(x.replace(/(^| )(\d+(?:\.\d+)?) ?(g|gm|gr|grams?|جرام|جم)(?= |$)/g,"$1$2g"));}).filter(Boolean).join(", ");
  /* "Ful with oil" is on the list as itself. */
  if(dish)q=dish;q=pt(q);
  if(!p.fid){
    if(!FOODDB)return say(t("The food list is still loading. Ask again in a moment."));
    var parsed=parseFoodInput(q),c=parsed[0];
    if(!c)return say(t("Which food? Say it with how much, like “log 200 g chicken breast for lunch”."));
    /* Several foods in one message ("2 eggs and toast", «بيض وعيش»): every one of them,
       each matched on its own; one that is not clear is asked about, never dropped. */
    if(parsed.length>1)return planMany({meal:meal,done:[],miss:[],todo:parsed.map(function(x){return {q:x.query,raw:x.raw,qty:x.qty,unit:x.unit};})});
    var r=foodFor(c.query);
    if(r.kind==="none"){
      if(!r.opts.length)return say(fill(t("No food called “{q}” in the food list."),{q:c.query}),[{l:t("Open Food"),a:{"data-tab":"food"}}]);
      return pick("food",fill(t("No food called “{q}”. Closest:"),{q:c.query}),r.opts.map(foodOpt),
        "food.log",{meal:meal,qty:c.qty,unit:c.unit},"fid",true);}
    if(r.kind==="some")
      return pick("food",c.qty&&(c.qty!==1||c.unit)?fill(t("{n}: which food?"),{n:c.unit?c.qty+" "+t(c.unit):"× "+c.qty}):t("Which food?"),r.opts.map(function(f){return {v:f.id,l:foodShown(f),sub:""};}),"food.log",{meal:meal,qty:c.qty,unit:c.unit},"fid",true);
    p.fid=r.f.id;p.qty=c.qty;p.unit=c.unit;p.meal=meal;}
  var f=foodById(p.fid);if(!f)return say(t("That food isn't in the food list any more."));
  var gq=gramsFor(f,p.qty==null?1:p.qty,p.unit||null),n=nutritionFor(f,gq.g),m=p.meal||mealNow();
  return confirm("food.log",{fid:f.id,g:gq.g,label:gq.label,meal:p.meal||""},{
    lead:fill(t("Log {food}, {amount}, to {meal}?"),{food:foodShown(f),amount:shownLabel(gq.label),meal:mealName(m)}),
    item:foodShown(f),detail:fill(t("{k} kcal · {p} g protein"),{k:fmtN(n.kcal),p:Math.round(n.p)}),
    cta:t("Log it"),done:fill(t("Logged {food} to {meal}."),{food:foodShown(f),meal:mealName(m)}),
    undone:fill(t("Undone. {meal} is as it was."),{meal:mealName(m)})});}
/* The foods of one message, in order: p.todo still to match, p.done matched ({fid,
   qty, unit}), p.miss said but not in the food list (named in the confirmation). The
   first one that is not clear is asked about, with what was read so far; then the
   rest go on (proceed). All of them, with their amounts, are shown before anything is
   logged, and logged with one tap (food.logMany), with Undo. */
function planMany(p){
  p={meal:p.meal||"",done:(p.done||[]).slice(),miss:(p.miss||[]).slice(),todo:(p.todo||[]).slice()};
  var sep=S.prefs&&S.prefs.lang==="ar"?"، ":", ";
  while(p.todo.length){
    var c=p.todo[0],r=foodFor(c.q);
    if(r.kind==="one"){p.done.push({fid:r.f.id,qty:c.qty,unit:c.unit});p.todo.shift();continue;}
    if(!r.opts.length){p.miss.push(c.raw||c.q);p.todo.shift();continue;}
    var got=p.done.map(function(d){var f=foodById(d.fid);return f?foodShown(f)+" "+shownLabel(gramsFor(f,d.qty==null?1:d.qty,d.unit||null).label):"";}).filter(Boolean);
    var lead=(got.length?fill(t("So far: {list}."),{list:got.join(" + ")})+" ":"")
      +fill(t(r.kind==="some"?"Which food is “{q}”?":"No food called “{q}”. Closest:"),{q:c.raw||c.q});
    return pick("food",lead,r.opts.map(foodOpt),"food.logMany",p,"fid",true);}
  if(!p.done.length)return say(fill(t("No food called “{q}” in the food list."),{q:p.miss.join(sep)}),[{l:t("Open Food"),a:{"data-tab":"food"}}]);
  var m=p.meal||mealNow(),one=false,rows=[],items=[];
  p.done.forEach(function(d){var f=foodById(d.fid);if(!f)return;
    if(d.qty==null)one=true;
    var gq=gramsFor(f,d.qty==null?1:d.qty,d.unit||null),n=nutritionFor(f,gq.g);
    items.push({fid:f.id,g:gq.g,label:gq.label,meal:m});
    rows.push({item:foodShown(f),detail:shownLabel(gq.label)+" · "+fill(t("{k} kcal · {p} g protein"),{k:fmtN(n.kcal),p:Math.round(n.p)})});});
  var notes=[];
  if(p.miss.length)notes.push(fill(t("“{q}” isn't in the food list, so it isn't in this. Add it on Food as one of your own foods."),{q:p.miss.join(sep)}));
  if(one)notes.push(t("Where no amount was said, it is one serving: change it on Food if you had more or less."));
  return confirm("food.logMany",{items:items},{
    lead:fill(t("Log these to {meal}?"),{meal:mealName(m)}),items:rows,notes:notes,
    cta:t("Log them"),done:fill(t("Logged {n} foods to {meal}."),{n:items.length,meal:mealName(m)}),
    undone:fill(t("Undone. {meal} is as it was."),{meal:mealName(m)})});}

/* Weigh-in: a body weight the message names, saved as today's. */
function planWeigh(text,p,it){
  var kg=p&&p.kg||it&&it.kg||0;
  if(!kg)return say(t("What did you weigh? Say it with the number, like “I weigh 82.5 kg”."),[{l:t("Log weight"),a:{"data-sheet":"weigh"}}]);
  /* A bare number in a pounds app is pounds. */
  if(it&&!it.unit&&S.prefs.unit==="lb")kg=Math.round(kg/2.2046*10)/10;
  if(kg<30||kg>300)return say(fill(t("{w} doesn't look like a body weight. Say it again with kg or lb."),{w:fmtW(kg)}));
  var last=(S.body||[]).filter(function(b){return b.date!==today();}).slice(-1)[0];
  return confirm("progress.weighIn",{kg:kg},{
    lead:fill(t("Save {w} as today's weight?"),{w:fmtW(kg)}),item:fmtW(kg),
    detail:last?fill(t("Your last weigh-in: {w}, {d}."),{w:fmtW(last.weight),d:pretty(last.date)}):t("Your first weigh-in."),
    cta:t("Save it"),done:fill(t("Saved {w} as today's weight."),{w:fmtW(kg)}),undone:t("Undone. Today's weight is as it was.")});}

/* A request, from its intent and words: what the chat shows for it. */
function plan(id,text,it){
  /* it.p: what the sentence's reading already resolved (js/coach/understand.js): the
     exercise names, so they are not looked up again from the words. */
  var rp=it&&it.p?Object.assign({},it.p):null;
  if(id==="exadd")return planAdd(text,rp);
  if(id==="exremove")return planRemove(text,rp);
  if(id==="exswap")return planSwap(text,rp);
  if(id==="foodlog")return planLog(text,null,it);
  if(id==="weighlog")return planWeigh(text,null,it);
  return null;}
/* ---- doing things in the app ------------------------------------------------------
   A command (js/coach/commands.js) as what the chat shows. Going somewhere, a setting,
   and the workout's own buttons run at once (run:true): the chat says what was done,
   and a setting can be undone. Anything that writes to the log waits for a tap. */
var PLACENAME={food:"Food",train:"Training",progress:"Profile",strength:"Strength",body:"Body",eating:"Eating",awards:"your awards",coach:"Notifications",profile:"Profile",mealplan:"your meal plan",
  targets:"your targets",program:"your program",programs:"the programs",history:"your workout history",weigh:"the weigh-in",
  steps:"steps",recovery:"sleep and recovery",activities:"the activities",assessment:"the assessment",settings:"settings",
  you:"your details",backup:"backup",newmeals:"a new meal plan"};
function now(act,p,lead,done,o){return Object.assign({s:"confirm",act:act,p:p,lead:"",done:done,run:true},o||{});}
/* ---- the week's schedule ------------------------------------------------------------
   A said day as a date: today, tomorrow, or the next such weekday (today included). */
function whenIso(w){
  var n=today();if(!w||w==="today")return n;if(w==="tomorrow")return addDays(n,1);
  for(var i=0;i<7;i++){var d=addDays(n,i);if(isoWeekday(d)===+w)return d;}return "";}
function dayWord(iso){var n=today();return iso===n?t("today"):iso===addDays(n,1)?t("tomorrow"):pretty(iso);}
/* Skip: the day's workout off, the day a rest day; the plan carries on. */
function planSkip(c){
  var iso=whenIso(c.on),pl=planOn(split(),iso);
  if(pl.kind==="done")return say(fill(t("You've already trained {d}."),{d:dayWord(iso)}));
  if(!pl.day||pl.rest)return say(fill(t("{D} is already a rest day."),{D:cap(dayWord(iso))}));
  return confirm("sched.skip",{date:iso},{lead:fill(t("Skip {w} {d}? It becomes a rest day, and the plan carries on from what you train."),{w:planName(pl.day.name),d:dayWord(iso)}),
    item:planName(pl.day.name),detail:pretty(iso),cta:t("Skip it"),done:fill(t("{D} is a rest day now."),{D:cap(dayWord(iso))}),
    undone:t("Undone. Your week is as it was.")});}
/* Move: the workout on one day to another; what was there goes back the other way (a
   rest day if nothing was). */
function planMove(c){
  var from=whenIso(c.from||"today"),to=whenIso(c.to),sp=split();
  if(!to)return say(t("To which day? Say it like “move today's workout to Friday”."));
  if(from===to)return say(t("That's the same day."));
  var a=planOn(sp,from),b=planOn(sp,to);
  if(a.kind==="done")return say(fill(t("You've already trained {d}."),{d:dayWord(from)}));
  if(!a.day||a.rest)return say(fill(t("There's no workout {d} to move."),{d:dayWord(from)}));
  if(b.kind==="done")return say(fill(t("You've already trained {d}."),{d:dayWord(to)}));
  var back=b.day&&!b.rest?b.day:null;
  return confirm("sched.move",{from:from,to:to,day:a.day.id,back:back?back.id:"rest"},{
    lead:fill(t("Move {w} from {a} to {b}?"),{w:planName(a.day.name),a:dayWord(from),b:dayWord(to)}),item:planName(a.day.name),
    detail:back?fill(t("{w} moves to {a} in its place."),{w:planName(back.name),a:dayWord(from)}):fill(t("{A} becomes a rest day."),{A:cap(dayWord(from))}),
    cta:t("Move it"),done:fill(t("{w} is on {b} now."),{w:planName(a.day.name),b:dayWord(to)}),undone:t("Undone. Your week is as it was.")});}
function cap(s){s=String(s||"");return s.charAt(0).toUpperCase()+s.slice(1);}

/* ---- the lighter week: the card's own button, said in the chat ---------------------- */
function planDeload(c){
  if(c.cmd==="deload.end"){
    if(!inDeload())return say(t("There's no lighter week on."));
    return confirm("deload.end",{},{lead:t("End the lighter week now?"),item:t("Lighter week"),detail:t("Your next workouts go back to the full plan."),
      cta:t("End it"),done:t("The lighter week is over."),undone:t("Undone. The lighter week is back on.")});}
  if(inDeload())return say(fill(t("Your lighter week is already on, until {d}."),{d:pretty(S.deload.until)}));
  var due=deloadDue();
  return confirm("deload.start",{},{lead:t("Start a lighter week? For the next seven days, fewer sets and about 10% lighter suggestions."),
    item:t("Lighter week"),detail:due?t(due.why==="plateau"?"Several of your exercises have not improved for three sessions in a row."
      :"Your sets have been close to failure for two weeks running."):t("Nothing in your log calls for one yet; it's yours to take."),
    cta:t("Start it"),done:fill(t("Lighter week on, until {d}."),{d:pretty(addDays(today(),6))}),undone:t("Undone. Your weeks are as they were.")});}

/* ---- logged in a sentence: cardio, a lift done without the app, sleep and soreness ---- */
function ago(iso){var n=today();return iso===n?t("today"):iso===addDays(n,-1)?t("yesterday"):pretty(iso);}
/* "Ran 5 km in 28 min": a finished bout, as the workout screen saves one. Calories
   only where the activity has a measured MET and the person's weight is known, and
   said as an estimate; they never touch the food target. */
function planAct(c){
  if(!c.min)return say(fill(t("How long did it take? Say it like “ran {k} km in 28 minutes”."),{k:c.km||5}));
  var date=c.when==="yesterday"?addDays(today(),-1):today(),kg=lastWeight()||num(S.profile.weight);
  var kcal=kg?actKcal(c.act,c.min,6,kg):0,nm=exName(c.act),pace=c.km?actRate(c.act,c.min,c.km):"";
  var parts=[fill(t("{n} min"),{n:c.min})];if(c.km)parts.push(c.km+" "+t("km"));if(pace)parts.push(pace);
  if(kcal)parts.push(fill(t("about {k} kcal (an estimate)"),{k:fmtN(kcal)}));
  return confirm("act.log",{act:c.act,min:c.min,km:c.km||0,date:date,kcal:kcal},{
    lead:fill(t("Log {a}, {d}?"),{a:nm,d:ago(date)}),item:nm,detail:parts.join(" · ")+". "+t("Cardio doesn't change your food target."),
    cta:t("Log it"),done:fill(t("Logged {a}."),{a:nm}),undone:t("Undone. Nothing was logged.")});}
/* "Yesterday I did bench 3x8 at 80": into the history on that date. */
var PASTW=/(^| )(\d+(\.\d+)?|x|×|by|sets?|reps?|of|at|with|kg|kgs|lb|lbs|yesterday|today|did|done|trained|hit|i|on|last|امبارح|امس|عملت|لعبت|اتمرنت|كيلو|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|wed|thu|fri|sat|sun|الاتنين|التلات|الاربع|الخميس|الجمعه|السبت|الحد|الاحد)(?= |$)/g;
function pastIso(w){var n=today();if(w==="yesterday")return addDays(n,-1);if(w==="today")return n;
  for(var i=0;i<7;i++){var d=addDays(n,-i);if(isoWeekday(d)===+w)return d;}return "";}
function planPast(c,p){
  p=p||{};
  if(!p.name){
    var q=rest(c.text||"").replace(/[٠-٩]/g," ").replace(PASTW," ").replace(/\s+/g," ").trim();
    var r=findExercise(q,libPool().filter(function(n){return !isActivity(n);}));
    if(r.kind==="empty"||r.kind==="none")return say(t("Which exercise? Say it like “yesterday I did Bench Press 3x8 at 80 kg”."));
    var pp={date:pastIso(c.when),sets:c.sets,reps:c.reps,w:c.unit==="lb"||(!c.unit&&S.prefs.unit==="lb")?Math.round(c.w/2.2046*100)/100:c.w};
    if(r.kind!=="one")return pick("exercise",t("Which exercise?"),exOpts(r.names),"past.log",pp,"name");
    p=Object.assign(pp,{name:r.name});}
  if(!p.date)return say(t("Which day? Say it like “yesterday” or “on Monday”."));
  var line=p.sets+" × "+p.reps+(p.w?" · "+fmtW(p.w):"");
  return confirm("past.log",{name:p.name,date:p.date,sets:p.sets,reps:p.reps,w:p.w},{
    lead:fill(t("Add {ex}, {s}, to {d}?"),{ex:exName(p.name),s:line,d:ago(p.date)}),item:exName(p.name),
    detail:t("It goes into your history for that day; records and progress count it."),cta:t("Add it"),
    done:fill(t("Added {ex} to {d}."),{ex:exName(p.name),d:ago(p.date)}),undone:t("Undone. Your history is as it was.")});}
/* "Slept 5 hours", "legs are very sore": the recovery log's two numbers, and what they
   mean for today. */
function planRecovery(c){
  var bits=[];if(c.sleep)bits.push(fill(t("{h} h of sleep"),{h:c.sleep}));if(c.sore)bits.push(fill(t("soreness {n}/10"),{n:c.sore}));
  var tip=c.sore>=7?t("Very sore: train it lighter today, or take the rest day (say “skip today”)."):
    c.sleep&&c.sleep<6?t("A short night: keep today's effort moderate and stop a rep or two earlier. The plan itself stays."):
    t("Noted. Today's plan stays as it is.");
  return confirm("recovery.log",{sleep:c.sleep||0,sore:c.sore||0},{lead:fill(t("Log {x} for today?"),{x:bits.join(t(" and "))}),
    item:bits.join(" · "),detail:tip,cta:t("Log it"),done:t("Logged.")+" "+tip,undone:t("Undone. Today's log is as it was.")});}

/* ---- a sore spot, across the program ----------------------------------------------------
   Every exercise in the program that loads it (the plan's own avoid lists) for its closest
   stand-in that doesn't (standIn); one with none is left in and said so. The area joins
   the profile's limits, so new plans and suggestions keep away from it too. Not advice
   about the pain itself: that is a professional's (js/knowledge/scope.js). */
var AREANAME={knee:"knees",back:"lower back",shoulder:"shoulders",wrist:"wrists",ankle:"ankles",arm1:"one arm you can't use",leg1:"one leg you can't use",legs0:"your legs"};
function planLimit(c){
  var lim=((S.profile||{}).limits||[]).slice();if(lim.indexOf(c.area)<0)lim.push(c.area);
  var sw=[],kept=[],taken={};
  split().days.forEach(function(d){d.ex.forEach(function(e){taken[e.name]=1;});});
  split().days.forEach(function(d){d.ex.forEach(function(e){
    if(isActivity(e.name)||!avoids(e.name,[c.area]))return;
    var to=standIn(e.name,S.gear,lim,taken);
    if(to){taken[to]=1;sw.push({day:d.id,id:e.id,from:e.name,to:to});}else kept.push(e.name);});});
  var area=t(AREANAME[c.area]);
  /* Nothing in the program is on the list kept away from that area (plan.js AVOID: for
     knees, jumps, hops and other plyometrics). Said as that, not as "nothing loads it":
     a squat loads a knee, and the person may have just said so (owner's question, 20 Nov).
     The books do not take squats or lunges away for a sore knee; they ask for good
     technique and a change when it hurts (js/knowledge/injuries.js 1.4), which is said. */
  if(!sw.length&&!kept.length){var sy=say(fill(t("Nothing in your program is on the list the app keeps away from sore {a}, so nothing needs swapping. I'll keep new suggestions away from it too."),{a:area}));
    if(c.area==="knee")sy.notes=[t("For knees the training notes say: good technique, and change an exercise when it hurts. Strength and flexibility work with a thorough warm-up helps prevent knee injuries.")];
    return sy;}
  if(!sw.length)return say(fill(t("What loads your {a} has no close stand-in with your kit: {list}. Go lighter on it, or ask me to remove it."),{a:area,list:kept.map(exName).join(", ")}));
  return confirm("plan.avoid",{area:c.area,sw:sw},{lead:fill(t(sw.length===1?"Swap the exercise that loads your {a}?":"Swap the {n} exercises that load your {a}?"),{n:sw.length,a:area}),
    item:sw.slice(0,4).map(function(x){return exName(x.from)+ARROW()+exName(x.to);}).join(" · ")+(sw.length>4?" …":""),
    detail:(kept.length?fill(t("No close stand-in for {list}: it stays."),{list:kept.map(exName).join(", ")})+" ":"")
      +t("Sets, reps and rest stay. If the pain is sharp, swollen or lasting, have it seen by a professional."),
    cta:t("Swap them"),done:fill(t("Swapped. New plans keep away from your {a} too."),{a:area}),undone:t("Undone. Your program is as it was.")});}

/* ---- an exercise left out for good ("I don't like lunges", C-5a) -------------------------
   Said as a family ("lunges": the reading's key), every library exercise of it; said by
   name, that one. They go on the leave-out list (S.skip), which new plans keep away from
   and Training's Favourites page shows, each with Put back. Each one in the program is
   swapped for its closest stand-in outside them (standIn); one with none stays, said so.
   A family with more than one exercise is asked first: all of them, or only the one meant
   (the program's own, else the plain lift: the reading's name). */
function stem(w){return w.replace(/s$/,"").replace(/e$/,"");}
function stems(s){return String(s||"").toLowerCase().replace(/[^a-z ]+/g," ").split(" ").filter(Boolean).map(stem);}
function familyOf(key,name){
  var out=[];
  if(key){var kw=stems(key),joined=kw.join("");
    LIB.forEach(function(l){var n=l[0];if(isActivity(n))return;var nw=stems(n);
      if(kw.every(function(w){return nw.indexOf(w)>=0;})||nw.indexOf(joined)>=0)out.push(n);});}
  if(name&&out.indexOf(name)<0&&LIB.some(function(l){return l[0]===name;}))out.unshift(name);
  return out;}
function planLeave(c){
  var fam=c.only==="one"&&c.name?[c.name]:familyOf(c.key,c.name);
  if(!fam.length)return say(c.said?fill(t("I couldn't find {x} in the exercise library."),{x:c.said}):t("Which exercise? Say its name."));
  var skip=S.skip||[],add=fam.filter(function(n){return skip.indexOf(n)<0;});
  var what=fam.length>1?c.said:exName(fam[0]);
  var where={l:t("Open Favourites"),a:{"data-train":"favs"}};
  if(!add.length)return say(fill(t("{x} is already left out of your plans. To put it back, open Favourites under Training's exercises."),{x:what}),[where]);
  if(fam.length>1&&c.name&&c.only!=="all")
    return pick("leave",fill(t("All {n} {x}, or only {ex}?"),{n:fam.length,x:c.said,ex:exName(c.name)}),
      [{l:fill(t("All {n} {x}"),{n:fam.length,x:c.said}),v:"all"},{l:exName(c.name),sub:t("Only this one"),v:"one"}],
      "exercise.avoid",{key:c.key,name:c.name,said:c.said},"only");
  var lim=limitsOf(S.profile),taken={},sw=[],kept=[];
  skip.concat(fam).forEach(function(n){taken[n]=1;});
  split().days.forEach(function(d){d.ex.forEach(function(e){taken[e.name]=1;});});
  split().days.forEach(function(d){d.ex.forEach(function(e){
    if(fam.indexOf(e.name)<0)return;
    var to=standIn(e.name,S.gear,lim,taken);
    if(to){taken[to]=1;sw.push({day:d.id,id:e.id,from:e.name,to:to});}else kept.push(e.name);});});
  var one=add.length===1;
  return confirm("exercise.avoid",{names:add,sw:sw},{
    lead:fill(t("Leave {x} out of your plans for good?"),{x:what}),
    item:sw.length?sw.slice(0,4).map(function(x){return exName(x.from)+ARROW()+exName(x.to);}).join(" · ")+(sw.length>4?" …":""):t("Not in your program now"),
    detail:fill(t(one?"It goes on your Left out list, and new plans skip it.":"{n} exercises go on your Left out list, and new plans skip them."),{n:add.length})
      +(sw.length?" "+t("In your program, each is swapped for the closest one that works the same muscles; sets, reps and rest stay."):"")
      +(kept.length?" "+fill(t("No close stand-in for {list}: it stays in your program."),{list:kept.map(exName).join(", ")}):""),
    cta:t(one?"Leave it out":"Leave them out"),
    done:t("Done. Put any back from Favourites, under Training's exercises."),
    undone:t("Undone. Your program and your Left out list are as they were.")});}

/* ---- travel mode: other kit for a few days ------------------------------------------------
   Until the date, each workout swaps what needs kit you don't have with you for its closest
   stand-in that you do (actions.js startDay); the program itself stays as it is. */
var KITNAME={Dumbbell:"dumbbells",Band:"bands",Kettlebell:"kettlebells",Machine:"machines",Cable:"cables"};
function planTravel(c){
  if(c.cmd==="travel.end"){
    if(!S.travel||!S.travel.until||S.travel.until<today())return say(t("Travel mode isn't on."));
    return confirm("travel.end",{},{lead:t("End travel mode now?"),item:t("Travel mode"),detail:t("Your workouts go back to your own kit."),
      cta:t("End it"),done:t("Travel mode is off. Welcome back."),undone:t("Undone. Travel mode is back on.")});}
  /* Next week: from its first day (the week's start, as Training's week shows it), for
     the days said, else the whole week. */
  if(c.next&&!c.until){var from=weekStartOf(addDays(today(),7)),to=addDays(from,(c.days>0?c.days:7)-1);
    var kit0=c.gear.filter(function(g){return g!=="Bodyweight";}).map(function(g){return t(KITNAME[g]||g);});
    var kitTxt0=kit0.length?kit0.join(t(" and ")):t("your bodyweight");
    var change0=0;split().days.forEach(function(d){d.ex.forEach(function(e){if(!isActivity(e.name)&&!usable(e.name,c.gear))change0++;});});
    return confirm("travel.set",{gear:c.gear,from:from,until:to},{lead:fill(t("Train with {k} from {a} to {b}?"),{k:kitTxt0,a:pretty(from),b:pretty(to)}),
      item:t("Travel mode"),detail:(change0?fill(t(change0===1?"1 exercise in your program needs other kit: each workout swaps it for the closest one with what you have.":"{n} exercises in your program need other kit: each workout swaps them for the closest ones with what you have."),{n:change0})+" ":"")
        +t("Until then your workouts are as usual, and after it your program is back as it is."),
      cta:t("Set travel mode"),done:fill(t("Travel mode set, from {a} to {b}."),{a:pretty(from),b:pretty(to)}),undone:t("Undone. Your kit is as it was.")});}
  var n=today(),until=c.until?whenIso(c.until):c.days>0?addDays(n,c.days-1):c.days<0?(function(){for(var i=0;i<7;i++){var d=addDays(n,i);if(isoWeekday(d)===7)return d;}return addDays(n,6);})():addDays(n,6);
  var kit=c.gear.filter(function(g){return g!=="Bodyweight";}).map(function(g){return t(KITNAME[g]||g);});
  var kitTxt=kit.length?kit.join(t(" and ")):t("your bodyweight");
  var change=0;split().days.forEach(function(d){d.ex.forEach(function(e){if(!isActivity(e.name)&&!usable(e.name,c.gear))change++;});});
  return confirm("travel.set",{gear:c.gear,until:until},{lead:fill(t("Train with {k} until {d}?"),{k:kitTxt,d:pretty(until)}),
    item:t("Travel mode"),detail:(change?fill(t(change===1?"1 exercise in your program needs other kit: each workout swaps it for the closest one with what you have.":"{n} exercises in your program need other kit: each workout swaps them for the closest ones with what you have."),{n:change}):t("Everything in your program works with that."))
      +" "+t("Your program itself stays as it is."),
    cta:t("Start travel mode"),done:fill(t("Travel mode on, until {d}."),{d:pretty(until)}),undone:t("Undone. Your kit is as it was.")});}

/* ---- in the gym: how the last set felt, the form, the plates ----------------------- */
/* "Too easy" / "too heavy": the next set's numbers moved a step, the way the logger's
   own suggestion moves them (incrementFor). Only the next set changes; nothing logged
   is touched. Without a load, reps move instead. */
function planFeel(dir){
  var a=S.active;
  if(!a)return say(t("Tell me during a workout, after a set, and I'll move the next one."));
  var e=a.entries[a.idx||0],ls=e&&e.sets[e.sets.length-1];
  if(!e||isActivity(e.name))return say(t("Nothing to move on this one."));
  if(!ls)return say(fill(t("Log a set of {ex} first, then tell me how it felt."),{ex:exName(e.name)}));
  var w=num(ls.w),r=num(ls.r),inc=incrementFor(e.name,w),nw=w,nr=r;
  if(w>0&&inc>0){
    if(dir>0)nw=w+inc;
    else{var cut=Math.max(inc,w*0.1);nw=Math.max(0,Math.round((w-cut)/inc)*inc);}}
  else nr=Math.max(1,r+(dir>0?2:-2));
  nw=Math.round(nw*100)/100;
  var line=(nw?fmtW(nw)+" × ":"")+nr+(nw?"":" "+t("reps"));
  return confirm("set.next",{w:nw,r:nr},{lead:fill(t(dir>0?"Then go up a step. Next set: {s}?":"Then ease off. Next set: {s}?"),{s:line}),
    item:line,detail:fill(t("{ex}, last set {w} × {r}. Only the next set changes."),{ex:exName(e.name),w:w?fmtW(w):"",r:r}).replace(" ×  "," × ").replace(",  ×",","),
    cta:t("Use it"),done:fill(t("Next set: {s}."),{s:line}),undone:t("Undone. The next set is as it was.")});}
/* "I'm not sure I can do 20 push-ups", "change the reps to something reasonable": for the
   exercise on screen (or the one named), today only. The range: from the best set the
   person has logged on it (a few under it to a couple over), else the health condition's
   range (engine/conditions.js), else 8–12 (the plan's own accessory range for building
   muscle, data/goals.js), never above what was planned. For a body-weight exercise, an
   easier version of the same movement, where the library has one (an incline or knee
   version). Said as a choice; the program is not changed. */
/* Easier: the hands higher or the knees down; never feet up, which is harder. */
var EASIER=/Incline|Knee|Wall|Assisted|Modified/i;
function planFit(c){
  var a=S.active;
  if(!a)return say(t("During a workout, tell me and I'll fit today's reps to you. To change your program for good, say it with numbers, like “make Push-Ups 3 sets of 10”."));
  var names=a.entries.map(function(e){return e.name;}),q=String(c.text||""),i=a.idx||0,r=findExercise(q,names);
  if(r.kind==="one")i=names.indexOf(r.name);
  var e=a.entries[i];if(!e||isActivity(e.name))return say(t("Nothing to fit on this one."));
  var best=0;(S.sessions||[]).forEach(function(s){(s.entries||[]).forEach(function(x){if(x.name===e.name)(x.sets||[]).forEach(function(y){if(!y.wu&&num(y.r)>best)best=num(y.r);});});});
  var R=rulesFor(S.profile),hi0=num(e.planned.hi)||20,lo,hi,why;
  /* A number they asked for ("to 10"): that, two either side of it at most. */
  var asked=/(?:^| )(?:to|into|الى|ل) ?(\d{1,2})(?: reps?| عده| عدات|)( |$)/.exec(fold(q));
  if(asked&&+asked[1]>=1&&+asked[1]<=50){lo=+asked[1];hi=+asked[1];why=t("The number you asked for.");}
  else if(best){lo=Math.max(3,best-3);hi=Math.min(hi0,best+2);if(hi<=lo)hi=lo+2;why=fill(t("Your best set on it so far is {n} reps."),{n:best});}
  else if(R&&R.reps){lo=R.reps.min;hi=Math.min(R.reps.max,hi0);why=t("The range your health guidelines give.");}
  else{lo=8;hi=Math.min(12,hi0);why=t("A range you can finish with good form, then build from.");}
  if(hi<lo)hi=lo;
  var opts=[{v:"reps:"+lo+"-"+hi,l:fill(t("Today: {a}–{b} reps"),{a:lo,b:hi}),sub:why}];
  var bw=(exRec(e.name)||{}).e==="Bodyweight";
  if(bw&&!e.sets.length){var mv=movementOfEx(e.name),mus=muscleOfName(e.name);
    var ez=LIB.filter(function(l){return l[0]!==e.name&&!/Feet Elevated|Decline/i.test(l[0])&&l[1]===mus&&EASIER.test(l[0])&&movementOfEx(l[0])===mv&&pickable(l[0])&&!avoids(l[0],limitsOf(S.profile));})
      .sort(function(x,y){return (/Incline/.test(y[0])?1:0)-(/Incline/.test(x[0])?1:0)||x[0].length-y[0].length;})[0];
    if(ez)opts.push({v:"swap:"+ez[0],l:fill(t("Switch to {ex}"),{ex:exName(ez[0])}),
      sub:t(c.heavy?"Less of your body weight on the hands: the same movement, easier. Build back to the floor version.":"The same movement with less of your body weight: build back to the floor version.")});}
  return pick("fit",fill(t("{ex} is planned at {d} today. Pick what fits you; only today changes:"),{ex:exName(e.name),d:(e.planned.lo&&e.planned.hi?e.planned.lo+"–"+e.planned.hi:e.planned.hi||"")+" "+t("reps")}),
    opts,"live.fit",{i:i},"v",false);}
/* ---- an easier version ("switch one of today's exercises to a simpler one", owner,
   19 Nov) ------------------------------------------------------------------------------
   The same muscle and movement, a lower difficulty (or, at the same level, a machine or
   cable for a free weight), with the person's kit, nothing that loads a sore spot and
   nothing they left out. In a workout: that exercise, for today (exercise.swapToday). Before
   it: today's workout started with it in place (session.fit), the program unchanged. */
var DIFF={Beginner:1,Intermediate:2,Advanced:3},GUIDED=/^(Machine|Cable)$/;
function easierOf(name,taken){
  var m=muscleOfName(name),mv=movementOfEx(name),v0=exRec(name)||{},d0=DIFF[v0.d]||2,lim=limitsOf(S.profile),skip=S.skip||[];
  var c=LIB.filter(function(l){var n=l[0],v=exRec(n)||{},d=DIFF[v.d]||2;
    if(n===name||(taken&&taken[n])||isActivity(n)||l[1]!==m||movementOfEx(n)!==mv||!pickable(n)||!usable(n,S.gear)||avoids(n,lim)||skip.indexOf(n)>=0)return false;
    return d<d0||(d===d0&&GUIDED.test(v.e||"")&&!GUIDED.test(v0.e||""));});
  c.sort(function(x,y){var dx=DIFF[(exRec(x[0])||{}).d]||2,dy=DIFF[(exRec(y[0])||{}).d]||2;
    return (isCompoundName(y[0])===isCompoundName(name))-(isCompoundName(x[0])===isCompoundName(name))||dy-dx||x[0].length-y[0].length;});
  return c[0]?c[0][0]:"";}
function noEasier(n){return say(fill(t("{ex} has no easier version for the same muscles with your kit. Go lighter on it, or stop a couple of reps short."),{ex:exName(n)}));}
function planEasier(c){
  var a=S.active,q=String(c.text||"");
  if(a){
    var names=a.entries.map(function(e){return e.name;}),i=c.name?names.indexOf(c.name):-1;
    if(i<0){var r=findExercise(q,names);i=r.kind==="one"?names.indexOf(r.name):(a.idx||0);}
    var e=a.entries[i];if(!e||isActivity(e.name))return say(t("Nothing to make easier on this one."));
    if(e.sets.length)return say(fill(t("{ex} already has sets logged, so it stays. Tell me another of today's exercises to make easier."),{ex:exName(e.name)}));
    var tk={};names.forEach(function(n){tk[n]=1;});
    var ez=easierOf(e.name,tk);if(!ez)return noEasier(e.name);
    return confirm("exercise.swapToday",{i:i,name:ez},{lead:fill(t("Swap {old} for {new} for today?"),{old:exName(e.name),new:exName(ez)}),
      item:exName(e.name)+ARROW()+exName(ez),detail:t("The same muscles, easier to do. Your program stays as it is."),cta:t("Swap it"),
      done:fill(t("Swapped {old} for {new} for today."),{old:exName(e.name),new:exName(ez)}),undone:t("Undone. Today's workout is as it was.")});}
  var pl=planOn(split(),today());
  if(pl.kind==="done")return say(t("You've trained today already. Ask me again before your next workout."));
  if(!pl.day||pl.rest)return say(t("Today is a rest day, so there's nothing to swap."));
  var d=pl.day,all=d.ex.map(function(x){return x.name;}),own=all.filter(function(n){return !isActivity(n);}),taken={};
  all.forEach(function(n){taken[n]=1;});
  var nm=c.name&&own.indexOf(c.name)>=0?c.name:"";
  if(!nm){var r2=findExercise(q,own);if(r2.kind==="one")nm=r2.name;}
  if(!nm){
    var opts=own.map(function(n){var ez=easierOf(n,taken);return ez?{v:n,l:exName(n),sub:"→ "+exName(ez)}:null;}).filter(Boolean);
    if(!opts.length)return say(t("Nothing in today's workout has an easier version for the same muscles with your kit."));
    return pick("exercise",t("Which of today's exercises?"),opts,"ex.easier",{},"name");}
  var ez2=easierOf(nm,taken);if(!ez2)return noEasier(nm);
  var sw={};sw[nm]=ez2;
  return confirm("session.fit",{day:d.id,keep:all,swap:sw},{lead:fill(t("Start today's workout with {new} instead of {old}?"),{old:exName(nm),new:exName(ez2)}),
    item:exName(nm)+ARROW()+exName(ez2),detail:t("The same muscles, easier to do; sets and reps stay. Today only: your program stays as it is."),
    cta:t("Start it like this"),done:t("Started. Your program is as it was."),undone:t("Undone. No workout was started.")});}
/* "How do I do this?": the steps for the exercise on screen, and its full guide. */
function planHow(){
  var a=S.active,e=a&&a.entries[a.idx||0];
  if(!e)return say(t("During a workout I'll show the exercise on screen. Or ask how to do one by name."),[{l:t("Open Training"),a:{"data-tab":"train"}}]);
  var st=exSteps(e.name)||[];
  var lead=st.length?st.slice(0,4).map(function(s,i){return (i+1)+". "+s;}).join(" "):fill(t("The guide for {ex} has the steps and the common mistakes."),{ex:exName(e.name)});
  return say(fill(t("{ex}:"),{ex:exName(e.name)})+" "+lead,[{l:t("How to do it"),a:{"data-exdetail":e.name}}]);}
/* "Plates for 87.5": per side, heaviest first, on the bar the plates sheet uses. */
function planPlates(c){
  var kg=c.unit==="lb"||(!c.unit&&S.prefs.unit==="lb")?c.w/2.2046:c.w,bar=barKg();
  var pp=platePlan(kg,bar),u=wUnit();
  if(pp.under)return say(fill(t("{w} is less than the bar, {b}."),{w:fmtW(kg),b:fmtW(bar)}));
  var list=pp.plates.map(function(x){return (x.n>1?x.n+" × ":"")+x.w;}).join(" + ");
  return say(fill(t("For {w} on a {b} bar: {list} {u} on each side."),{w:fmtW(kg),b:fmtW(bar),list:list||"0",u:u})
    +(pp.left>0?" "+fill(t("{l} {u} a side can't be made with standard plates."),{l:pp.left,u:u}):""));}

/* ---- the machine is taken: the same three the workout's own Busy? offers (sheets.js busyHere). ---- */
function planBusy(){
  var a=S.active;
  if(!a)return say(t("That's for a workout in progress. Start it and tell me when a machine is taken."));
  var i=a.idx||0,e=a.entries[i];
  if(!e||isActivity(e.name))return say(t("Nothing to swap on this one."));
  if(e.sets.length)return say(fill(t("You've logged sets on {ex}. Tap Busy? on its page: your sets are kept, and another exercise takes the rest."),{ex:exName(e.name)}));
  var mus=muscleOfName(e.name),alts=busyHere(e).map(function(x){return {n:x.name,eq:x.e};});
  if(!alts.length)return say(fill(t("Nothing else in the library trains {m} with what you have. Wait it out, or skip {ex} today."),{m:t(mus).toLowerCase(),ex:exName(e.name)}));
  return pick("exercise",fill(t("{ex} taken? These work the same muscles another way. Tap one to swap it in for today:"),{ex:exName(e.name)}),
    alts.map(function(x){return exOpt(x.n,t(x.eq||""));}),"exercise.swapToday",{i:i,from:e.name},"name",false);}

/* ---- sets, reps and rest ---------------------------------------------------------------
   "make bench 4 sets of 6", "rest 2 min on squats", "shorter rests on Legs": the
   exercise (or a whole day, for rests) from the words, changed wherever it is in the
   program unless a day is said, the way the exercise sheet's steppers change it. */
var DOSEW=/(^| )(\d+|x|×|by|sets?|reps?|rests?|seconds?|secs?|s|mins?|minutes?|shorter|longer|less|more|cut|reduce|increase|make|set|update|use|do|lets|let|s|mine|each|all|every|time|times|مجموعات|مجموعه|سيت|سيتات|عدات|عده|راحه|الراحه|ثانيه|ثواني|دقيقه|دقايق|قلل|اقل|اقصر|اطول|اكتر|خلي|اعمل)(?= |$)/g;
function planDose(c){
  var dd=daysIn(c.text||""),q=rest(dd.left).replace(/[٠-٩]/g,"").replace(DOSEW," ").replace(/\s+/g," ").trim(),all=inProgram();
  var scope=dd.days.length?all.filter(function(x){return dd.days.indexOf(x.day)>=0;}):all;
  var bad=(c.sets&&(c.sets<1||c.sets>10))||(c.lo&&(c.lo<1||c.lo>50||c.hi>50))||(c.rest&&(c.rest<15||c.rest>600));
  if(bad)return say(t("That's outside what a plan uses: 1 to 10 sets, 1 to 50 reps, and 15 seconds to 10 minutes of rest."));
  var targets;
  if(!q){
    if(c.restBy&&dd.days.length===1)targets=scope.filter(function(x){return !isActivity(x.e.name);});
    else return say(t("Which exercise? Say it like “make Bench Press 4 sets of 6” or “rest 2 minutes on Squats”."));}
  else{
    var names=[];scope.forEach(function(x){if(names.indexOf(x.e.name)<0)names.push(x.e.name);});
    var r=findExercise(q,names);
    if(r.kind==="some")return say(fill(t("Which one? {list}. Say it with the name."),{list:r.names.map(exName).join(", ")}));
    if(r.kind!=="one")return say(fill(t("No exercise called “{q}” in your program."),{q:q}),[{l:t("Open Training"),a:{"data-tab":"train"}}]);
    targets=scope.filter(function(x){return x.e.name===r.name;});}
  if(!targets.length)return say(t("Nothing there to change."));
  var ch=targets.map(function(x){var e=x.e,o={day:x.day.id,id:e.id};
    if(c.sets&&!isActivity(e.name))o.sets=c.sets;
    if(c.lo&&!isActivity(e.name)){o.lo=c.lo;o.hi=c.hi||c.lo;}
    if(c.rest)o.rest=c.rest;
    if(c.restBy)o.rest=Math.max(30,Math.min(600,num(e.rest,90)+c.restBy));
    return o;});
  var e0=targets[0].e,after=Object.assign({},e0,ch[0]);
  var dayList=targets.map(function(x){return planName(x.day.name);}).filter(function(n,i,a){return a.indexOf(n)===i;});
  var restTxt=function(s){return s>=60&&s%60===0?fill(t("{n} min rest"),{n:s/60}):fill(t("{s} s rest"),{s:s});};
  var whole=!q;
  var lead=whole?fill(t(c.restBy<0?"Shorter rests on {day}: 30 seconds less on each exercise?":"Longer rests on {day}: 30 seconds more on each exercise?"),{day:dayList[0]})
    :fill(t("Change {ex} to {d}?"),{ex:exName(e0.name),d:(c.sets||c.lo?doseText(after):"")+(c.sets||c.lo?(ch[0].rest?" · ":""):"")+(ch[0].rest?restTxt(ch[0].rest):"")});
  var detail=whole?targets.map(function(x,i){return exName(x.e.name)+" "+restTxt(ch[i].rest);}).slice(0,4).join(" · ")+(targets.length>4?" …":"")
    :fill(t("Now: {d}"),{d:doseText(e0)+" · "+restTxt(num(e0.rest,90))})+(dayList.length>1?" · "+fill(t("in {days}"),{days:dayList.join(", ")}):"");
  return confirm("exercise.dose",{ch:ch},{lead:lead,item:whole?dayList[0]:exName(e0.name),detail:detail,cta:t("Change it"),
    done:whole?fill(t("Rests changed on {day}."),{day:dayList[0]}):fill(t("{ex} changed."),{ex:exName(e0.name)}),undone:t("Undone. Your program is as it was.")});}

var GOALNAME={lose:"Lose fat",recomp:"Lose fat and build muscle",gain:"Build muscle",strength:"Get stronger",athletic:"Athletic performance",endurance:"Endurance",mobility:"Mobility"};
/* What was logged to eat today, taken back: the last thing, a meal, or one food by its name. With Undo. */
function planUnlog(c){
  var ms=(S.days[today()]||{}).meals||{},all=[],sep=S.prefs&&S.prefs.lang==="ar"?"، ":", ";
  Object.keys(ms).forEach(function(m){((ms[m]&&ms[m].items)||[]).forEach(function(i,k){all.push({m:m,k:k,i:i});});});
  var open=[{l:t("Open Food"),a:{"data-tab":"food"}}];
  if(!all.length)return say(t("Nothing is logged to eat today, so there is nothing to take out."),open);
  var hit=[],nm=function(x){var f=x.i.fid&&foodById(x.i.fid);return f?foodShown(f):x.i.n||x.i.label||"";};
  if(c.meal)hit=all.filter(function(x){return x.m===c.meal;});
  else if(c.food){var w=fold(c.food).replace(/^(the|my|a|an|ال)\s*/,"").replace(/s$/,"");hit=all.filter(function(x){return w.length>2&&fold(nm(x)+" "+(x.i.n||"")).indexOf(w)>=0;}).slice(-1);}
  else{/* The last one logged: the newest time kept with it, else the last item of the latest meal eaten. */
    var ord=["Breakfast","Lunch","Snack","Dinner"];hit=[all.slice().sort(function(x,y){return num(x.i.at)-num(y.i.at)||ord.indexOf(x.m)-ord.indexOf(y.m)||x.k-y.k;}).pop()];}
  if(!hit.length)return say(c.meal?fill(t("Nothing is logged in {meal} today."),{meal:mealName(c.meal)}):fill(t("I don't see “{q}” in today's food."),{q:c.food}),open);
  var kc=hit.reduce(function(s,x){return s+num(x.i.kcal);},0),pr=hit.reduce(function(s,x){return s+num(x.i.p);},0),names=hit.map(nm).join(sep);
  return confirm("food.unlog",{items:hit.map(function(x){return {meal:x.m,i:x.k,n:x.i.n||""};})},{
    lead:c.meal?fill(t("Take everything out of {meal}?"),{meal:mealName(c.meal)}):fill(t("Take {food} out of {meal}?"),{food:names,meal:mealName(hit[0].m)}),
    item:names,detail:fill(t("{k} kcal · {p} g protein"),{k:fmtN(kc),p:Math.round(pr)}),cta:t("Take it out"),
    done:t("Taken out of today."),undone:t("Undone. Today is as it was.")});}
function planCommand(c){
  if(!c)return null;
  if(c.cmd==="ex.busy")return planBusy();
  if(c.cmd==="set.feel")return planFeel(c.dir);
  if(c.cmd==="ex.fit")return planFit(c);
  if(c.cmd==="ex.easier")return planEasier(c);
  if(c.cmd==="act.log")return planAct(c);
  if(c.cmd==="limit.add")return planLimit(c);
  if(c.cmd==="exercise.avoid")return planLeave(c);
  if(c.cmd==="travel.set"||c.cmd==="travel.end")return planTravel(c);
  if(c.cmd==="past.log")return planPast(c);
  if(c.cmd==="recovery.log")return planRecovery(c);
  if(c.cmd==="ex.how")return planHow();
  if(c.cmd==="plates")return planPlates(c);
  if(c.cmd==="ex.dose")return planDose(c);
  if(c.cmd==="deload.start"||c.cmd==="deload.end")return planDeload(c);
  if(c.cmd==="sched.skip")return planSkip(c);
  if(c.cmd==="sched.move")return planMove(c);
  if(c.cmd==="go"){
    if(!c.to)return say(t("Where to? I can open Food, Training, Profile, your program, meal plan, targets, history, settings, or the weigh-in, steps and sleep logs."));
    var nm=t(PLACENAME[c.to]||c.to);
    return now("app.go",{to:c.to},fill(t("Opening {p}."),{p:nm}),fill(t("Opened {p}."),{p:nm}));}
  /* Rebuilding the program is a big step: said first, shown on a tap. */
  if(c.cmd==="plan.gear"){
    var KIT={bw:"no equipment",home:"home equipment",gym:"a full gym"};
    return confirm("plan.gear",{gear:c.gear},{
      lead:fill(t("Yes. I can rebuild your program for {k}, keeping your goal, training days and session length. You'll see the whole plan first: nothing changes until you tap Use this plan."),{k:t(KIT[c.gear])}),
      item:fill(t("Your program, for {k}"),{k:t(KIT[c.gear])}),detail:t("Exercises swapped for ones that work the same muscles with what you have."),
      cta:t("Show me"),done:t("Opened your rebuilt plan. Tap Use this plan to keep it, or Back to leave everything as it is.")});}
  if(c.cmd==="water.add"){
    if(!c.ml)return say(t("How much? Say it like “add 500 ml of water” or “two glasses”."),[{l:t("Open Food"),a:{"data-tab":"food"}}]);
    var r=S.days[today()]||{},w=(r.water||0)+c.ml;
    return confirm("water.add",{ml:c.ml},{lead:fill(t("Add {n} ml of water to today?"),{n:fmtN(c.ml)}),item:fmtN(c.ml)+" "+t("ml"),
      detail:fill(t("Today goes to {d} of {g} ml."),{d:fmtN(w),g:fmtN((S.goals||{}).water||0)}),cta:t("Add it"),
      done:fill(t("Added {n} ml. Today: {d} ml."),{n:fmtN(c.ml),d:fmtN(w)}),undone:t("Undone. Today's water is as it was.")});}
  if(c.cmd==="steps.log"){
    if(!c.n)return say(t("How many steps? Say it with the number, like “log 8000 steps”."),[{l:t("Log steps"),a:{"data-sheet":"steps"}}]);
    var cur=(S.days[today()]||{}).steps||0,n=c.add?cur+c.n:c.n;
    return confirm("steps.log",{n:n},{lead:fill(t("Save {n} steps for today?"),{n:fmtN(n)}),item:fmtN(n),
      detail:cur?fill(t("Logged so far today: {n}."),{n:fmtN(cur)}):"",cta:t("Save it"),
      done:fill(t("Saved {n} steps for today."),{n:fmtN(n)}),undone:t("Undone. Today's steps are as they were.")});}
  if(c.cmd==="app.unit"){if(S.prefs.unit===c.unit)return say(fill(t("Weights are already in {u}."),{u:c.unit==="lb"?"lb":"kg"}));
    return now("app.unit",{unit:c.unit},"",fill(t("Weights now show in {u}."),{u:c.unit==="lb"?"lb":"kg"}),{undone:t("Undone. Units are as they were.")});}
  if(c.cmd==="app.lang"){if(S.prefs.lang===c.lang)return say(t(c.lang==="ar"?"The app is already in Arabic.":"The app is already in English."));
    return now("app.lang",{lang:c.lang},"",t(c.lang==="ar"?"The app is now in Arabic.":"The app is now in English."),{undone:t("Undone. The language is as it was.")});}
  if(c.cmd==="app.look"){if(S.theme===c.look)return say(t(c.look==="dark"?"Dark mode is already on.":"Light mode is already on."));
    return now("app.look",{look:c.look},"",t(c.look==="dark"?"Dark mode is on.":"Light mode is on."),{undone:t("Undone. The look is as it was.")});}
  if(c.cmd==="app.palette")
    return now("app.palette",{palette:c.palette},"",fill(t("The theme is now {p}."),{p:t(c.palette==="mono"?"Black":"Blue")}),{undone:t("Undone. The look is as it was.")});
  if(c.cmd==="workout.start"){
    if(S.active)return say(fill(t("You have a workout in progress: {d}. Pick it up where you left off."),{d:planName(S.active.dayName||"")}),[{l:t("Resume workout"),a:{"data-tab":"train"}}]);
    var pl=planOn(split(),today()),d=pl&&pl.day&&!pl.rest&&pl.kind!=="done"?pl.day:null;
    if(!d)return say(pl&&pl.rest?t("Today is a rest day. Pick a day to train anyway on Training."):t("There's no workout planned for today."),[{l:t("Open Training"),a:{"data-tab":"train"}}]);
    return now("workout.start",{day:d.id},fill(t("Starting {d}."),{d:planName(d.name)}),fill(t("Started {d}."),{d:planName(d.name)}));}
  if(/^(workout|rest)\./.test(c.cmd)&&!S.active)return say(t("There's no workout in progress. Say “start my workout” to begin today's."));
  if(c.cmd==="workout.next"){
    if(!S.active)return say(t("There's no workout under way. Start one, then I can move it along."));
    var cur=S.active.entries[S.active.idx||0],done=cur?cur.sets.filter(function(x){return !x.wu;}).length:0;
    var last=(S.active.idx||0)>=S.active.entries.length-1;
    if(last)return now("workout.finish",{},"",t("That was the last exercise: finishing the workout, confirm on the screen."));
    return now("workout.next",{},"",c.done&&cur?fill(t(done===1?"Done with {ex}: 1 set logged. On to the next.":"Done with {ex}: {n} sets logged. On to the next."),{ex:exName(cur.name),n:done})
      :t("On to the next exercise."));}
  if(c.cmd==="workout.finish")return now("workout.finish",{},"",t("Finishing: confirm on the workout screen."));
  if(c.cmd==="rest.skip")return now("rest.skip",{},"",t("Rest ended."));
  if(c.cmd==="rest.extend")return now("rest.extend",{},"",t("Thirty more seconds of rest."));
  if(c.cmd==="set.log"){
    if(!S.active)return say(t("There's no workout in progress. Say “start my workout” to begin today's."));
    var e=S.active.entries&&S.active.entries[S.active.idx||0],kg=c.unit==="lb"||(!c.unit&&S.prefs.unit==="lb")?Math.round(c.w/2.2046*10)/10:c.w;
    if(!e||!c.r)return say(t("Say it like “80 kg for 8”."));
    var nm2=exName(e.name);
    return confirm("set.log",{w:kg,r:c.r},{lead:fill(t("Log {w} × {r} on {ex}?"),{w:fmtW(kg),r:c.r,ex:nm2}),item:fmtW(kg)+" × "+c.r,detail:nm2,
      cta:t("Log it"),done:fill(t("Logged {w} × {r} on {ex}."),{w:fmtW(kg),r:c.r,ex:nm2}),undone:t("Undone. The set is taken back.")});}
  if(c.cmd==="food.unlog")return planUnlog(c);
  if(c.cmd==="plan.calories"&&c.to){
    var kn=num((S.goals||{}).kcal),fl=0;try{fl=leastKcal()||kcalFloor();}catch(e){}
    if(!kn)return say(t("Your targets aren't set yet. The assessment works them out."),[{l:t("Start the assessment"),a:{"data-setup":"1"}}]);
    if(fl&&c.to<Math.floor(fl/10)*10&&whyNoCut(who()))return say(holdSay(fl),holdActs());
    if(fl&&c.to<Math.floor(fl/10)*10)return say(fill(t("I won't set {n}: the least I set for you is {k} kcal a day. Below that you lose muscle, sleep and strength first, and the weight comes back."),{n:fmtN(c.to),k:fmtN(Math.round(fl/10)*10)}),[{l:t("Targets"),a:{"data-csec":"food","data-cfsub":"targets"}}]);
    if(c.to>6000)return say(t("That is more than anyone needs in a day. Check the number and tell me again."));
    if(c.to===kn)return say(fill(t("Your target is already {n} kcal."),{n:fmtN(kn)}));
    c={cmd:c.cmd,kcal:c.to-kn};}
  if(c.cmd==="plan.calories"){
    if(!c.kcal)return say(t("By how much? Say it like “raise my calories by 200”."),[{l:t("Targets"),a:{"data-csec":"food","data-cfsub":"targets"}}]);
    var k0=num((S.goals||{}).kcal);
    /* A step down stops at the same least as a number said outright. */
    if(c.kcal<0){var f2=0;try{f2=leastKcal()||kcalFloor();}catch(e){}
      if(f2&&k0+c.kcal<Math.floor(f2/10)*10)return say(whyNoCut(who())?holdSay(f2):fill(t("I won't set {n}: the least I set for you is {k} kcal a day. Below that you lose muscle, sleep and strength first, and the weight comes back."),{n:fmtN(k0+c.kcal),k:fmtN(Math.round(f2/10)*10)}),holdActs());}
    return confirm("plan.calories",{kcal:c.kcal},{lead:fill(t(c.kcal>0?"Raise your calorie target by {n} kcal?":"Lower your calorie target by {n} kcal?"),{n:fmtN(Math.abs(c.kcal))}),
      item:fmtN(k0)+ARROW()+fmtN(k0+c.kcal)+" "+t("kcal"),detail:t("Carbs move with it; protein and fat stay."),cta:t("Change it"),
      done:t("Target changed; carbs moved with it."),undone:t("Undone. Your targets are as they were.")});}
  if(c.cmd==="plan.goal"){
    if(!c.goal)return say(t("To which goal? Lose fat, build muscle, get stronger, endurance, athletic performance or mobility."));
    if(goalOf(c.goal).kcal<0&&whyNoCut(who()))return say(holdSay(0),holdActs());
    if(S.profile.goal===c.goal)return say(fill(t("Your goal is already {g}."),{g:t(GOALNAME[c.goal])}));
    /* What changes, in numbers, and what stays (docs/COACH-AGENT.md 2.4): the targets the
       new goal gives, worked out as the change itself will (handlers/coach.js chatgoal),
       beside today's; the training is not touched. */
    var g0=S.goals||{},m1=null;try{m1=macroTargetsOf(Object.assign({},S.profile,{goal:c.goal}),S.body,S.energy);}catch(e){m1=null;}
    var arrow=function(a,b,u){return fmtN(num(a))+ARROW()+fmtN(num(b))+" "+u;};
    var gi=m1&&num(g0.kcal)?arrow(g0.kcal,m1.kcal,t("kcal"))+" · "+arrow(g0.p,m1.p,t("g protein")):t(GOALNAME[c.goal]);
    var gd=(m1&&num(g0.kcal)?fill(t("Carbs {c}, fat {f}."),{c:arrow(g0.c,m1.c,t("g")),f:arrow(g0.f,m1.f,t("g"))})+" "
      :m1?fill(t("Your day becomes about {k} kcal and {p} g of protein."),{k:fmtN(m1.kcal),p:fmtN(m1.p)})+" "
      :t("Its targets need your weight, which I won't guess.")+" ")
      +t("Your training stays as it is; retake the assessment to rebuild it for the new goal.");
    return confirm("plan.goal",{goal:c.goal},{lead:fill(t("Change your goal to {g}?"),{g:t(GOALNAME[c.goal])}),item:gi,
      detail:gd,cta:t("Change it"),
      done:fill(t("Goal changed to {g}, with its targets."),{g:t(GOALNAME[c.goal])}),undone:t("Undone. Your goal and targets are as they were.")});}
  return null;}
/* No cut for this person now (js/data/goals.js whyNoCut): the reason, and the least that holds them. */
function holdSay(k){var w=whyNoCut(who());return t(WHOCUT[w])+" "+t(holdFood(w))+(k?" "+fill(t("That is about {k} kcal a day."),{k:fmtN(Math.round(k/10)*10)}):"");}
function holdActs(){return [{l:t("Targets"),a:{"data-csec":"food","data-cfsub":"targets"}}];}
/* A planned meal's item swapped for one of the foods offered (js/ui/views/chat.js
   aSwap): a pick, then a confirmation, then the plan changes, with Undo. */
function swapPick(meal,idx,it,name,opts){
  return pick("food",fill(t("Instead of {f} in {m}, the same calories with protein, carbs and fat close to it. Tap one to have it today:"),
    {f:name+(it.grams?" "+Math.round(it.grams)+tu(" g")+"":""),m:mealName(meal)}),opts,"meal.swap",{meal:meal,idx:idx,from:it.fid||"",name:name},"pick",false);}
function swapNext(p){
  var pr=String(p.pick||"").split("|"),f=foodById(pr[0]),g=+pr[1];
  if(!f||!g)return say(t("That food isn't in the database any more."));
  var lbl=foodShown(f)+" "+g+tu(" g")+"";
  return confirm("meal.swap",{meal:p.meal,idx:p.idx,from:p.from,fid:f.id,g:g},{
    lead:fill(t("Swap {a} for {b} in {m}?"),{a:p.name,b:lbl,m:mealName(p.meal)}),item:lbl,
    detail:t("Today only: your plan stays as it is."),cta:t("Swap it"),
    done:fill(t("{b} is in {m} today."),{b:lbl,m:mealName(p.meal)}),undone:fill(t("Undone. {m} is as it was."),{m:mealName(p.meal)})});}
/* A choice made from a pick: the same request, with that piece filled in. */
function proceed(ag,v){
  var p=Object.assign({},ag.p);p[ag.slot]=v;
  if(ag.act==="exercise.add")return addNext(p,null);
  if(ag.act==="exercise.create")return createNext(p);
  if(ag.act==="past.log")return planPast({},p);
  /* The machine was taken: the swap for today, said before it is made. */
  if(ag.act==="exercise.swapToday")return confirm("exercise.swapToday",{i:p.i,name:p.name},{
    lead:fill(t("Swap {old} for {new} for today?"),{old:exName(p.from),new:exName(p.name)}),
    item:exName(p.name),detail:t("Your program stays as it is."),cta:t("Swap it"),
    done:fill(t("Swapped {old} for {new} for today."),{old:exName(p.from),new:exName(p.name)}),
    undone:t("Undone. Today's workout is as it was.")});
  /* Today's reps or an easier version (planFit): said before it is made. */
  if(ag.act==="live.fit"){var e=S.active&&S.active.entries[p.i];if(!e)return null;
    var sw=/^swap:(.+)$/.exec(p.v||""),rp=/^reps:(\d+)-(\d+)$/.exec(p.v||"");
    var line=sw?exName(sw[1]):rp?(rp[1]===rp[2]?rp[1]:rp[1]+"–"+rp[2])+" "+t("reps"):"";
    return confirm("live.fit",{i:p.i,v:p.v},{lead:sw?fill(t("Swap {old} for {new} for today?"),{old:exName(e.name),new:line})
        :fill(t("{ex} at {r} today?"),{ex:exName(e.name),r:line}),
      item:sw?line:exName(e.name),detail:t("Your program stays as it is."),cta:t(sw?"Swap it":"Use it"),
      done:sw?fill(t("Swapped {old} for {new} for today."),{old:exName(e.name),new:line}):fill(t("{ex}: {r} today."),{ex:exName(e.name),r:line}),
      undone:t("Undone. Today's workout is as it was.")});}
  if(ag.act==="exercise.avoid")return planLeave(p);
  if(ag.act==="ex.easier")return planEasier({name:v});
  if(ag.act==="exercise.remove")return planRemove("",p);
  if(ag.act==="exercise.swap")return planSwap("",p);
  if(ag.act==="food.log")return planLog("",p);
  /* One of several foods chosen (or none of these: "" names it as not in the list),
     and the rest go on. */
  if(ag.act==="food.logMany"){var c=(p.todo||[])[0];if(!c)return planMany(p);
    var v2=p.fid;delete p.fid;
    if(v2)p.done=(p.done||[]).concat([{fid:v2,qty:c.qty,unit:c.unit}]);else p.miss=(p.miss||[]).concat([c.raw||c.q]);
    p.todo=p.todo.slice(1);return planMany(p);}
  if(ag.act==="meal.swap")return swapNext(p);
  if(ag.act==="meal.set")return mealChosen(p);
  return null;}


/* ---- a follow-up to the last question --------------------------------------------------
   A typed answer to a pick ("Is it pull ups?", "the second one", "Push") is that pick
   answered, the same as tapping the row. Only what the pick asked for is looked for;
   nothing is invented, and near misses are offered again rather than chosen. */
var ORD=[/^(1|first|the first|1st|الاول|اول|اولي|الاولي)$/,/^(2|second|the second|2nd|التاني|تاني|التانيه|تانيه)$/,
  /^(3|third|the third|3rd|التالت|تالت|التالته)$/,/^(4|fourth|the fourth|4th|الرابع|رابع)$/];
var ASKY=/(^| )(is|it|its|that|this|one|mean|meant|maybe|about|how|what|which|hmm|ok|oh|يعني|قصدي|هو|هي|ده|دي|اللي|طيب)(?= |$)/g;
function answerPick(ag,text){
  if(!ag||ag.s!=="pick")return null;
  var q=rest(String(text||"")).replace(ASKY," ").replace(/\s+/g," ").trim(),opts=ag.opts||[];
  if(!q)return null;
  var pick=function(v){return proceed(ag,v);};
  for(var i=0;i<ORD.length;i++)if(ORD[i].test(q)&&opts[i])return pick(opts[i].v);
  var fq=fold(q),hit=opts.filter(function(o){return fold(o.l)===fq||fold(String(o.v))===fq;})[0];
  if(hit)return pick(hit.v);
  if(ag.what==="exercise"){
    var pool=ag.act==="exercise.remove"||(ag.act==="exercise.swap"&&ag.slot==="from")
      ?inProgram().map(function(x){return x.e.name;}).filter(function(n,j,a){return a.indexOf(n)===j;}):libPool();
    var r=findExercise(q,pool);
    if(r.kind==="one")return pick(r.name);
    if(r.kind==="some")return Object.assign({},ag,{lead:t("Which exercise?"),opts:exOpts(r.names),none:false});
    return null;}
  if(ag.what==="day"){
    var ds=split().days.filter(function(d){return d.ex.length&&opts.some(function(o){return o.v===d.id;});});
    var d=ds.filter(function(x){return dayWords(x).some(function(ws){return ws.length&&ws.every(function(w){return (" "+fq+" ").indexOf(" "+w+" ")>=0;});});});
    return d.length===1?pick(d[0].id):null;}
  if(ag.what==="food"&&FOODDB){
    var h=searchFoods(q,1)[0];return h&&h.score>=72?pick(h.f.id):null;}
  if(ag.what==="scope"){
    if(/(today|النهارده|انهارده)/.test(fq))return pick("today");
    if(/(program|plan|برنامج|البرنامج)/.test(fq))return pick("program");}
  return null;}

/* Whether a request names an exercise (the library's or the program's), so "swap" and
   "add" go to training rather than food; and whether it names a food or a meal. */
/* Word by word: "rice" is not in "triceps", though the picker's search finds it there. */
function namesExercise(text){
  var parts=swapParts(daysIn(text).left),q=rest(parts.from)||rest(text);
  if(!q)return daysIn(text).days.length>0;
  var r=findExercise(q,libPool()),qt=norm(q).split(" ").filter(Boolean);
  if(r.kind!=="one"&&r.kind!=="some")return false;
  return (r.name?[r.name]:r.names).some(function(n){
    var w=" "+norm(hay(n))+" ";return qt.every(function(x){return w.indexOf(" "+x)>=0||(x.length>4&&w.indexOf(" "+x.replace(/s$/,""))>=0);});});}
function namesFood(text){
  var fq=" "+fold(text)+" ";
  if(mealIn(fq))return true;
  if(!FOODDB)return false;
  return [rest(swapParts(fq).from),rest(fq)].some(function(q){
    var c=parseFoodInput(q)[0];return !!c&&searchFoods(c.query,1).some(function(h){return h.score>=72;});});}

export {answerPick, createAsk, daysIn, foodById, namesExercise, namesFood, plan, planCommand, proceed, suggestExercises, swapPick};
