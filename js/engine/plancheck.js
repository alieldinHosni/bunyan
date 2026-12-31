/* Bunyan — the plan check
   Reads the daily targets, the meal plan and the training program side by side
   against the goal, and says where they pull in different directions: a fat-loss
   goal on a maintenance target, a meal plan 400 kcal off its targets, a muscle the
   program barely trains, a steep deficit under a heavy week of volume, a lot of
   running on few carbs. A plan imported from a coach's PDF and one built here are
   checked the same way.

   Each finding says what, why, and one fix the app can make (with Undo), or where
   to go to make it. None is an order: "Keep it as it is" hides a finding until the
   numbers behind it change (its sig), so a choice made on purpose is not nagged
   about. The most important one shows on Home; the rest wait on the Plan check
   screen. Severity: 3 works against the goal, 2 holds it back, 1 worth knowing.

   Pure: it reads the state and returns findings; acting on them is the app's. */
import {statusOf} from "../coach/landmarks.js";
import {isActivity} from "../data/activities.js";
import {lately} from "./cardio.js";
import {exRec, EXDB, isCompound, muscleOf} from "../data/exercises.js";
import {usesFood, usesTrain} from "./feat.js";
import {eatGoalOf, kidneys, noCut, noScale, whyNoCut, goalOf, goalsOf} from "../data/goals.js";
import {kitName} from "../data/gearart.js";
import {gentle, leaveOut, WHOCUT} from "./conditions.js";
import {focusParts, partLabel, works} from "../data/parts.js";
import {hasPlan, mealSlots, plansOf} from "./meals.js";
import {allowed} from "./mealplan.js";
import {foodById, foodName} from "./nutrition.js";
import {learnedGoal, lastWeight, macroTargets, tdee, who} from "./formulas.js";
import {learnedDiffers} from "./energy.js";
import {fmtW} from "../units.js";
import {perWeek, RANGE, volumeCheck} from "./volume.js";
import {barless, HOW, LEVELS, needsBar, rebalance} from "./plan.js";
import {aboutWeight, forecast, roadDue, roadOptions, when} from "./forecast.js";
import {bigSwap, causeSays, homeSays, lossOf, newUse, optionSays, setupChange, solve} from "./solve.js";
import {S, split} from "../state.js";
import {wdName} from "./schedule.js";
import {fmtN, num, today} from "../util.js";
import {t, tm} from "../i18n/dict.js";
import {smallOnPurpose} from "./conditions.js";
import {watch} from "./watch.js";
import {foodDrift, trainDrift, workoutDrift} from "./drift.js";
import {exName} from "../i18n/exnames.js";

function r50(v){return Math.round(v/50)*50;}
/* Shown with thousands separators: 2,800 kcal. */
function k50(v){return fmtN(r50(v));}
/* Opens a sentence, so the first name keeps its capital: "Biceps, calves: fewer than…". */
function list(ms){var s=ms.map(function(m){return tm(m).trim().toLowerCase();}).join(S.prefs.lang==="ar"?"، ":", ");
  return s.charAt(0).toUpperCase()+s.slice(1);}
function fill(s,o){Object.keys(o).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}

/* What a day of the meal plan adds up to, across every meal that has one: over a week of different days, the
   average, and the most protein any of them has. */
function planTotals(){
  var days=[0,1,2,3,4,5,6].map(function(){return {kcal:0,p:0,c:0,f:0};});
  mealSlots().forEach(function(s){var l=plansOf(s);days.forEach(function(d,n){(l[n]||l[0]).forEach(function(i){
    d.kcal+=num(i.kcal);d.p+=num(i.p);d.c+=num(i.c);d.f+=num(i.f);});});});
  var t0={kcal:0,p:0,c:0,f:0};days.forEach(function(d){Object.keys(t0).forEach(function(k){t0[k]+=d[k]/7;});});
  t0.pMax=Math.max.apply(null,days.map(function(d){return d.p;}));
  return t0;}

/* The active program's lifting, as the checks need it. */
function programFacts(prog){
  var mains=[],rests=[],sport=0,lifts=0,mob=0;
  (prog.days||[]).forEach(function(d){
    var k=perWeek(prog,d),first=true;
    (d.ex||[]).forEach(function(e){
      if(isActivity(e.name)){sport+=(num(e.min)||30)*k;return;}
      lifts++;
      if(/Stretch|Mobili|Rotation|Swings|Pass-Through/i.test(e.name))mob++;
      if(first&&isCompound(e.name)){mains.push(e);first=false;}
      if(num(e.rest))rests.push(num(e.rest));});});
  return {mains:mains,sport:Math.round(sport),lifts:lifts,mob:mob,
    rest:rests.length?rests.reduce(function(a,b){return a+b;},0)/rests.length:0};}

/* Whether Balance the volume would change anything, tried on a copy. */
function canBalance(prog,p){
  var c=JSON.parse(JSON.stringify(prog)),r={sets:0,added:0};
  try{r=rebalance(c,p,S.gear);}catch(e){return true;}
  return r.sets>0||r.added>0;}

/* Every finding, before the ones kept as they are are left out and before sorting: the
   head (js/engine/head.js) reads these, so it can say why one is not shown. */
function checkPlansAll(){
  var out=[],p=S.profile||{},G=goalOf(p.goal),GE=goalOf(eatGoalOf(who())),w=lastWeight()||num(p.weight);
  var known=num(p.age)>0&&num(p.height)>0&&w>0;
  var g=S.goals||{},cur=num(g.kcal);
  var sug=known?macroTargets():null,td=known?tdee():0;

  /* ---- what the log says the body uses, against what the targets are built on ---- */
  var ld=known?learnedDiffers():null;
  if(ld){
    var L=ld.learned,pw=L.perWeek,rate=(pw>0.004?"+":pw<-0.004?"−":"±")+fmtW(Math.abs(pw));
    out.push({id:"maint-learned",area:"food",sev:2,title:fill(t("Your body uses about {k} kcal a day"),{k:fmtN(L.kcal)}),
      why:fill(t(ld.use.source==="learned"
          ?"Over the last four weeks you logged about {i} kcal on {d} full days, and your weight moved {r} a week. That means your body now uses about {k} kcal a day ({lo}–{hi}), not the {f} your targets are built on."
          :"Over the last four weeks you logged about {i} kcal on {d} full days, and your weight moved {r} a week. That means your body uses about {k} kcal a day ({lo}–{hi}), not the {f} the formula estimated."),
        {i:fmtN(L.intake),d:L.foodDays,r:rate,k:fmtN(L.kcal),lo:fmtN(L.low),hi:fmtN(L.high),f:fmtN(ld.use.kcal)}),
      fix:{label:fill(t("Set my target to {k} kcal"),{k:fmtN(learnedGoal(L.kcal))}),act:"learned",kcal:L.kcal},sig:[r50(L.kcal),r50(ld.use.kcal)]});}

  /* ---- weight gone without trying, from sixty: a doctor's question, not a success (4.77). Said by
     them, it holds their food; seen on the scale alone it is asked, since it may be what they wanted:
     "No" counts from the day it was said (steady.at). */
  var sy=p.steady||{};
  if(known&&num(p.age)>=60){
    var since=String(sy.lost)==="0"&&sy.at?sy.at:"",lw=(S.body||[]).filter(function(b){return num(b.weight)>0&&(!since||b.date>=since)&&(Date.parse(today())-Date.parse(b.date))/864e5<=183;}).map(function(b){return num(b.weight);}),top6=lw.length>2?Math.max.apply(null,lw):0;
    if(String(sy.lost)==="1")
      out.push({id:"weight-lost",area:"food",sev:3,title:t("You have lost weight without trying"),
        why:t("At your age that is worth a doctor's look, even if you feel well. Until then your food holds your weight: nothing is taken off."),
        fix:{label:t("Answer the questions again"),act:"step",step:"older"},sig:[Math.round(w/3),"1"]});
    else if(GE.kcal>=0&&top6&&w<=top6*.95)
      out.push({id:"weight-lost",area:"food",sev:3,title:fill(t("Your weight went down {w} in six months"),{w:fmtW(top6-w)}),
        why:t("If you meant it to, answer No and I leave it. If you did not, see your doctor about it, even if you feel well."),
        fix:{label:t("Answer the question"),act:"step",step:"older"},sig:[Math.round(w/3),String(sy.lost)]});}

  /* ---- what a safe target hangs on, never asked of someone who took the assessment before 4.77 ---- */
  if(known&&usesFood()&&(p.conds||[]).indexOf("diabetes")>=0&&(p.medi||{}).sugar==null)
    out.push({id:"ask-medicine",area:"food",sev:3,title:t("Do you take insulin or tablets that lower your sugar?"),
      why:t("With them, eating less can take your sugar too low. One question, and your food is set to be safe."),
      fix:{label:t("Answer the question"),act:"step",step:"medicine"},sig:[1]});
  if(known&&num(p.age)>=60&&(usesFood()&&sy.lost==null||usesTrain()&&(sy.chair==null||sy.fall==null)))
    out.push({id:"ask-older",area:usesTrain()?"train":"food",sev:2,title:t("A few questions to keep your plan safe"),
      why:t("About getting up from a chair, falls and weight lost without trying. Your exercises and food are set by the answers."),
      fix:{label:t("Answer them"),act:"step",step:"older"},sig:[1]});

  /* ---- an operation, three months on (5.15): the light start does not end by itself, nor without their doctor ---- */
  if(known&&(p.health||[]).indexOf("surgery")>=0&&p.surgAt&&(Date.parse(today())-Date.parse(p.surgAt))/864e5>=84)
    out.push({id:"ask-surgery",area:usesTrain()?"train":"food",sev:2,title:t("Has your surgeon cleared you to train?"),
      why:t("It is about three months since your operation. If they said yes, take it off your health answers and your plan grows again. If you have not asked yet, ask first."),
      fix:{label:t("Update my answer"),act:"step",step:"health"},sig:[p.surgAt,Math.floor((Date.parse(today())-Date.parse(p.surgAt))/2419200000)]});

  /* ---- the targets against the goal ---- */
  if(known&&cur){
    if(noCut(who())&&cur<td*0.95)
      out.push({id:"no-cut",area:"food",sev:3,title:t("No calorie cut for now"),
        why:fill(t("Your target is {cur} kcal and you burn about {td}. {who} Eat what you burn: {sug} kcal. Talk to your doctor before trying to lose weight."),{who:t(WHOCUT[whyNoCut(who())]||""),cur:k50(cur),td:k50(td),sug:fmtN(sug.kcal)}),
        fix:{label:fill(t("Use {sug} kcal"),{sug:fmtN(sug.kcal)}),act:"targets"},sig:[r50(cur),r50(td)]});
    else if(GE.kcal<0&&cur>=td-50)
      out.push({id:"kcal-up",area:"food",sev:3,title:t("Your calorie target is too high to lose fat"),
        why:fill(t("Your target is {cur} kcal and you burn about {td}. To lose fat you need less than you burn: {sug} kcal fits your goal."),{cur:k50(cur),td:k50(td),sug:fmtN(sug.kcal)}),
        fix:{label:fill(t("Use {sug} kcal"),{sug:fmtN(sug.kcal)}),act:"targets"},sig:[r50(cur),r50(td),p.goal]});
    /* Only building muscle needs a surplus. Strength, sport and the rest grow on
       maintenance, so they get the "far from maintenance" check below instead. */
    else if(GE.kcal>=0.08&&cur<=td)
      out.push({id:"kcal-down",area:"food",sev:3,title:t("Your calorie target is too low to build muscle"),
        why:fill(t("Your target is {cur} kcal and you burn about {td}. To build muscle you need a little more than you burn: {sug} kcal fits your goal."),{cur:k50(cur),td:k50(td),sug:fmtN(sug.kcal)}),
        fix:{label:fill(t("Use {sug} kcal"),{sug:fmtN(sug.kcal)}),act:"targets"},sig:[r50(cur),r50(td),p.goal]});
    else if(cur<td*0.7)
      out.push({id:"kcal-steep",area:"food",sev:3,title:t("Your calorie target is too low"),
        why:fill(t("{cur} kcal is far under the {td} or so you burn. Eating that little costs you muscle and energy too. {sug} kcal still loses fat."),{cur:k50(cur),td:k50(td),sug:fmtN(sug.kcal)}),
        fix:{label:fill(t("Use {sug} kcal"),{sug:fmtN(sug.kcal)}),act:"targets"},sig:[r50(cur),r50(td)]});
    else if(GE.kcal>-0.08&&GE.kcal<0.08&&Math.abs(cur-td)>td*0.15)
      out.push({id:"kcal-off",area:"food",sev:2,title:t("Your calories do not fit your goal"),
        why:fill(t("You want to keep your weight, but {cur} kcal is {d} kcal away from the {td} or so you burn."),{cur:k50(cur),td:k50(td),d:k50(Math.abs(cur-td))}),
        fix:{label:fill(t("Use {sug} kcal"),{sug:fmtN(sug.kcal)}),act:"targets"},sig:[r50(cur),r50(td),p.goal]});
    if(num(g.p)&&num(g.p)<sug.p*0.85&&!kidneys(p))
      out.push({id:"protein",area:"food",sev:2,title:t("You need more protein"),
        why:fill(t(usesTrain()?"Your target is {p} g a day. For your goal, about {s} g a day keeps and builds muscle.":"{p} g a day is low for your weight. About {s} g a day keeps you strong."),{p:g.p,k:(g.p/w).toFixed(1),s:sug.p,gk:(sug.p/w).toFixed(1)}),
        fix:{label:fill(t("Use {s} g"),{s:sug.p}),act:"protein"},sig:[g.p,sug.p]});}

  /* ---- the road to the goal weight (engine/forecast.js, 3.81) ---- */
  var fr=known&&cur&&num(p.goalW)&&!noScale(p)?forecast():null;
  if(fr&&fr.kind==="reached"&&aboutWeight()&&Math.abs(cur-td)>=150)
    out.push({id:"goal-reached",area:"food",sev:2,up:cur>td,title:fill(t("You reached {w}"),{w:fmtW(num(p.goalW))}),
      why:t("Your weight's trend is there. Eating at maintenance holds it; the training that built it keeps it. Set a new goal weight any time."),
      fix:{label:t("Hold it here"),act:"phasegoal",goal:"maintain"},sig:[p.goalW]});
  /* An old goal weight under today's is nothing to act on while no weight is to be lost. */
  if(fr&&fr.kind==="against"&&!(fr.down&&noCut(who()))){
    var wayG=fr.down?"lose":"gain";
    out.push({id:"goal-way",area:"food",sev:2,title:t("Your food does not match your goal weight"),
      why:fill(t("{w} is {way} where you are now, but {k} kcal a day does not take you there. Either the goal or the goal weight has to give."),{w:fmtW(num(p.goalW)),way:t(fr.down?"below":"above"),k:fmtN(cur)}),
      fix:{label:fill(t("Set my goal to {g}"),{g:t(goalOf(wayG).label).toLowerCase()}),act:"phasegoal",goal:wayG},sig:[p.goalW,p.goal]});}
  if(fr&&fr.kind==="road"&&fr.behind&&roadDue()&&fr.levers.length){
    var ro=roadOptions(fr),nw=fr.now,late=nw.days!=null?Math.round(fr.slip/7):0;
    out.push({id:"road",area:"food",sev:2,title:nw.away?t("Your weight is moving away from your goal"):nw.days==null?t("You will not reach your goal at this pace"):fill(t("About {n} weeks behind your plan"),{n:late}),
      why:(nw.level!=null?fill(t("On what you eat now your weight levels off near {w}: a lighter body uses less."),{w:fmtW(nw.level)})+" ":"")
        +t(fr.why==="floor"?"Your target is already as low as is safe and sensible, so the date moves, not the food.":fr.why==="target"?"You eat close to your target, so the target is what has to move.":fr.why==="eat"?"You eat well off your target, so the target can stay: the eating is what is off.":"Too few days are logged to tell whether the target or the eating is off."),
      options:ro,head:t(fr.why==="target"?"What brings it closer":"Start here"),
      fix:{label:ro[0].say,act:"road",opt:ro[0].id},sig:[p.goalW,Math.round((fr.slip||0)/21),fr.why]});}

  /* ---- the meal plan against what they don't eat (3.88): a plan made before an answer
     changed, or before the food list knew what a dish holds. ---- */
  var pfx=S.prefs||{},rule={diet:pfx.diet,avoid:leaveOut(pfx,who())},wrong=[];
  if(hasPlan()&&(rule.avoid.length||(rule.diet&&rule.diet!=="any")))mealSlots().forEach(function(s){[].concat.apply([],plansOf(s)).forEach(function(i){
    var fd=i.fid&&foodById(i.fid);if(fd&&!allowed(fd,rule)&&wrong.indexOf(foodName(fd))<0)wrong.push(foodName(fd));});});
  if(wrong.length)out.push({id:"meals-not",area:"food",sev:3,title:t("Your meal plan has food you leave out"),
    why:fill(t("{x}: outside your diet, the foods you leave out, or what is safe in pregnancy. Rebuild the plan and it is gone."),{x:wrong.slice(0,4).join(S.prefs.lang==="ar"?"، ":", ")+(wrong.length>4?" …":"")}),
    fix:{label:t("Rebuild my meals"),act:"meals"},sig:[wrong.slice().sort(),rule.diet,rule.avoid.slice().sort()]});
  /* ---- the meal plan against the targets ---- */
  if(hasPlan()&&cur){
    var pt=planTotals(),off=pt.kcal-cur,poff=num(g.p)?pt.p-num(g.p):0;
    /* Kidney disease: protein far over the target is the thing to say, first (4.84: plans built before it
       came to about twice what was asked). */
    if(kidneys(who())&&num(g.p)&&pt.pMax-num(g.p)>Math.max(15,num(g.p)*0.5))
      out.push({id:"meals-protein",area:"food",sev:3,title:t("Your meal plan has too much protein for you"),
        why:fill(t("The plan comes to about {p} g of protein a day and your target is {g} g. With kidney disease that matters. Rebuild it now, and check the amount with your doctor or dietitian."),{p:Math.round(pt.pMax),g:g.p}),
        fix:{label:t("Rebuild my meals"),act:"meals"},sig:[Math.round(pt.pMax),g.p]});
    else if(Math.abs(off)>cur*0.1||(num(g.p)&&poff<-num(g.p)*0.15))
      out.push({id:"meals-off",area:"food",sev:2,title:t("Your meal plan does not match your targets"),
        why:fill(t("The plan adds up to {k} kcal and {p} g of protein a day; your targets are {ck} kcal and {cp} g. Eat the plan and you {dir}."),
          {k:k50(pt.kcal),p:Math.round(pt.p),ck:k50(cur),cp:g.p,dir:t(off>cur*0.1?"eat more than your target":off<-cur*0.1?"eat less than your target":"come up short on protein")}),
        fix:{label:t("Rebuild the plan from my targets"),act:"meals"},sig:[r50(pt.kcal),Math.round(pt.p),r50(cur),g.p]});}

  /* ---- what was changed by hand since the coach built the plan (engine/drift.js) ----
     Each change named, then what it causes for this goal; "Put it back" returns the
     coach's version, "Keep it as it is" takes the change as the plan. */
  var td0=trainDrift();
  if(td0){var hurtT=td0.hurt.length;
    out.push({id:"drift-train",area:"train",sev:hurtT?2:1,title:t(hurtT?"A change to your training works against your goal":"You changed your training"),
      why:td0.lines.slice(0,4).join(". ")+(td0.lines.length>4?" …":"")+". "+(hurtT?td0.hurt.join(". ")+".":(td0.note.length?td0.note.slice(0,3).join(". ")+". ":"")+t("Nothing your goal needs is lost.")),
      fix:{label:t("Put it back"),act:"restore-train"},sig:td0.sig});}
  var fd0=foodDrift();
  if(fd0){var hurtF=fd0.hurt.length;
    out.push({id:"drift-food",area:"food",sev:hurtF?2:1,title:t(hurtF?"A change to your targets works against your goal":"You changed your targets"),
      why:fd0.lines.join(". ")+". "+(hurtF?fd0.hurt.join(" "):t("Still in line with your goal.")),
      fix:{label:t("Put it back"),act:"restore-food"},sig:fd0.sig});}

  /* ---- a change inside workouts that repeats (engine/drift.js workoutDrift) ---- */
  var wd0=workoutDrift();
  if(wd0&&wd0.kind==="skip")
    out.push({id:"drift-workout",area:"train",sev:wd0.cost?2:1,title:fill(t("{x} keeps being skipped"),{x:exName(wd0.name)}),
      why:fill(t("Left out of {n} of your last {of} {d} workouts."),{n:wd0.n,of:wd0.of,d:wd0.day})+" "+(wd0.cost||t("Taking it out costs your goal nothing.")),
      fix:{label:t("Take it out of the plan"),act:"wo-drop",day:wd0.day,name:wd0.name},sig:["skip",wd0.name,wd0.n]});
  if(wd0&&wd0.kind==="swap")
    out.push({id:"drift-workout",area:"train",sev:1,title:fill(t("You keep doing {y} instead of {x}"),{x:exName(wd0.name),y:exName(wd0.with)}),
      why:fill(t("In {n} of your last {of} {d} workouts. Make it the plan, with the same sets, reps and rest."),{n:wd0.n,of:wd0.of,d:wd0.day}),
      fix:{label:fill(t("Make {y} the plan"),{y:exName(wd0.with)}),act:"wo-swap",day:wd0.day,name:wd0.name,with:wd0.with},sig:["swap",wd0.name,wd0.with]});

  /* ---- the training against the goal and the level ---- */
  var prog=split(),f=prog&&prog.days&&prog.days.length?programFacts(prog):null;
  if(f&&f.lifts){
    var level=statusOf(p),vc=volumeCheck(prog,level,G.train),r=RANGE[level];
    var low=vc.filter(function(v){return v.status==="low";}).map(function(v){return v.m;});
    /* What the plan builder already did all it could for is not a finding: if
       Balance the volume would move nothing (the sessions are full), offering it is a
       button that does nothing, and the app arguing with its own plan. */
    var tight=low.length&&!canBalance(prog,p)&&!smallOnPurpose(p)?low:[];if(tight.length)low=[];
    /* Kept light on purpose while stress is high or sleep short (js/engine/stress.js):
       asking for more would argue with the plan built for it. */
    if(smallOnPurpose(p))low=[];
    var high=vc.filter(function(v){return v.status==="high";}).map(function(v){return v.m;});
    if(low.length)
      out.push({id:"vol-low",area:"train",sev:G.train==="hyp"?2:1,title:t("Some muscles get little training"),
        why:fill(t("{m}: fewer than {lo} sets a week. For your experience, {lo} to {hi} is usual. A guide, not a rule."),{m:list(low),lo:r[0],hi:r[1]}),
        fix:{label:t("Even out my week"),act:"balance"},sig:low});
    /* The sessions are full: no button moves sets into them, so the person decides, more
       days or longer ones, or keep it (3.77, owner 22 Dec: "action is needed here"). */
    /* Since 3.80 every fix offered has been tried on the week first (engine/solve.js), and
       says what it gives; when nothing would help there is nothing to ask. */
    var sol=tight.length?solve(prog,p,S.gear):null;
    /* Where only equipment would add more there is nothing to decide, and nothing is said here:
       the program's own page has the line (ui/planfig.js; owner, 27 Dec, solve.js). */
    if(sol&&sol.options.length)
      out.push({id:"vol-fit",area:"train",sev:2,home:sol.cause==="home",title:sol.cause==="home"?homeSays(sol).title:t({time:"Your week is too short for it all",arrange:"Your week can do more",closer:"Your week can do more"}[sol.cause]||"Some muscles come up short"),
        why:(sol.cause==="home"?"":causeSays(sol,p)+" ")+fill(t("Sets a week. The mark is where the usual range for you starts, {a} to {b}: a guide, not a rule."),{a:r[0],b:r[1]}),
        options:sol.options,
        fix:{label:optionSays(sol.options[0]),act:"solve",opt:sol.options[0].id},sig:tight.concat(sol.options.map(function(o){return o.id;}))});
    if(high.length)
      out.push({id:"vol-high",area:"train",sev:1,title:t("Too much work for some muscles"),
        why:fill(t("{m}: well over {hi} sets a week. Past what you can recover from, more does not help."),{m:list(high),hi:r[1]}),
        fix:{label:t("Even out my week"),act:"balance"},sig:high});
    /* With more than one goal, each check reads the days of its own goal (js/engine/plan.js
       d.goal): a size day's 8 reps are not a strength day that is too light. */
    var GS=goalsOf(p),multi=prog.days.some(function(d){return d.goal;});
    var mainsOn=function(k){var out=[];prog.days.forEach(function(d){if(multi&&d.goal!==k)return;var first=true;
      (d.ex||[]).forEach(function(e){if(first&&!isActivity(e.name)&&isCompound(e.name)){out.push(e);first=false;}});});return out;};
    var restOn=function(k){var rs=[];prog.days.forEach(function(d){if(multi&&d.goal!==k)return;
      (d.ex||[]).forEach(function(e){if(!isActivity(e.name)&&num(e.rest))rs.push(num(e.rest));});});return rs.length?rs.reduce(function(a,b){return a+b;},0)/rs.length:0;};
    /* A lift at body weight keeps its reps open in the plan (the load cannot be set), so
       only loaded mains are judged: the coach does not ask for 3–6 reps the plan it built
       could not give (owner, 21 Dec: one source of truth). */
    var sm=mainsOn("strength").filter(function(e){return (exRec(e.name)||{}).e!=="Bodyweight";}),lo=sm.length?sm.reduce(function(a,e){return a+num(e.lo);},0)/sm.length:0;
    if(GS.indexOf("strength")>=0&&lo>6)
      out.push({id:"int-str",area:"train",sev:2,title:t("Heavy enough for strength?"),
        why:fill(t("Your main lifts start at about {lo} reps. Strength comes fastest from heavier sets of 3 to 6, with longer rests."),{lo:Math.round(lo)}),
        fix:{label:t("Make the main lifts 3–6 reps"),act:"heavy"},sig:[Math.round(lo)]});
    var er=restOn("endurance");
    if(GS.indexOf("endurance")>=0&&er>150)
      out.push({id:"int-end",area:"train",sev:1,title:t("Long rests for endurance"),
        why:fill(t("Rests average {s} seconds. For endurance, 30 to 90 seconds keeps your heart rate up between sets."),{s:Math.round(er)}),
        fix:{label:t("Shorten rests to 60 s"),act:"shortrest"},sig:[Math.round(er/15)]});
    if(GS.indexOf("mobility")>=0&&!f.mob)
      out.push({id:"mob-none",area:"train",sev:2,title:t("No mobility work in your program"),
        why:t("Your goal is mobility, but the program has no stretches or mobility drills. The warm-up and cool-down help; a few minutes at the end of each session helps more."),
        fix:{label:t("Rebuild my plan"),act:"assess"},sig:[f.mob]});
    /* A part of a muscle they asked to bring up (js/data/parts.js) that the program no
       longer works, after an edit or a swap: the assessment's priority and the week
       have drifted apart. The fix adds an exercise for it, first in its day. */
    focusParts(p.focus).forEach(function(pid){
      var has=prog.days.some(function(d){return (d.ex||[]).some(function(e){return works(e.name,pid);});});
      if(!has)out.push({id:"part:"+pid,area:"train",sev:2,title:fill(t("Nothing in your week works your {x}"),{x:t(partLabel(pid)).toLowerCase()}),
        why:fill(t("You asked to bring up your {x}, but no exercise in your program trains it. One that does, first in its day while you are fresh, puts the priority back."),{x:t(partLabel(pid)).toLowerCase()}),
        fix:{label:t("Add one for it"),act:"addpart",part:pid},sig:[pid]});});
    /* A coach's PDF names its phase; it may not be the goal set here. */
    var ph=prog.meta&&prog.meta.phase||"";
    var cutPh=/fat|cut|shred|loss|lean/i.test(ph),bulkPh=/bulk|mass|gain|size/i.test(ph);
    if(ph&&(cutPh&&G.kcal>0&&!noCut(who())||bulkPh&&G.kcal<0)){
      /* The coach's program is the plan being followed, so the fix is the goal (and the
         targets with it), not a new program. */
      var pg=cutPh?"lose":"gain";
      out.push({id:"phase",area:"both",sev:2,title:t("Your program does not match your goal"),
        why:fill(t("The program says “{ph}”; your goal is {g}. Training like that while eating for the other works against both."),{ph:ph,g:t(G.label).toLowerCase()}),
        fix:{label:fill(t("Set my goal to {g}"),{g:t(goalOf(pg).label).toLowerCase()}),act:"phasegoal",goal:pg},sig:[ph,p.goal]});}

    /* ---- the two together ---- */
    if(known&&cur){
      var sets=vc.reduce(function(a,v){return a+v.sets;},0);
      /* Under what the coach itself would set, and more sets than the range asks for: its own fat-loss
         target is 500 under, which is past a fifth for someone who burns under 2,500 (owner, 27 Dec:
         told "a big deficit", with a button for the figure they already had). */
      if(cur<td*0.8&&sug.kcal-cur>=75&&sets>r[1]*vc.length*0.9)
        out.push({id:"deficit-volume",area:"both",sev:2,title:t("Eat a little more for this much training"),
          why:fill(t("{cur} kcal is {d}% under what you burn, and you train a lot: about {n} sets a week. {sug} kcal fits both."),{cur:fmtN(cur),sug:fmtN(sug.kcal),d:Math.round((1-cur/td)*100),n:Math.round(sets)}),
          fix:{label:fill(t("Use {sug} kcal"),{sug:fmtN(sug.kcal)}),act:"targets"},sig:[r50(cur),Math.round(sets/5)]});
      if(G.kcal>0&&low.length>=vc.length/2)
        out.push({id:"surplus-low",area:"both",sev:2,title:t("Train a little more to use what you eat"),
          why:t("Extra food builds muscle only when you train enough. With this little training, more of it is stored as fat."),
          fix:{label:t("Even out my week"),act:"balance"},sig:low});
      /* The minutes planned, or done a week lately where that is more (engine/cardio.js). */
      var ck=num(g.c)/w;f.sport=Math.max(f.sport,lately().raw);
      if(f.sport>=150&&ck<3)
        out.push({id:"carbs-sport",area:"both",sev:1,title:t("Carbs for your running and sport"),
          why:fill(t("{m} minutes of cardio and sport a week on {c} g of carbs ({k} g per kg) can leave you flat. Around 3 to 5 g per kg fuels that much."),{m:f.sport,c:g.c,k:ck.toFixed(1)}),
          fix:{label:fill(t("Use {c} g of carbs"),{c:Math.round(w*3/5)*5}),act:"carbs"},sig:[g.c,f.sport]});}}

  /* ---- the week was built for other answers (engine/solve.js): one card, and the counts
     of a week about to be adapted wait for it. ---- */
  /* A training day with nothing in it, in a week that has the others: filled in one tap, and what is
     light waits for it. */
  var bare=f&&prog.schedule==="week"?(prog.days||[]).filter(function(d){return !(d.ex||[]).length&&(d.wd||[]).length;})[0]:null;
  if(bare){
    out=out.filter(function(x){return !/^(vol-low|vol-fit|surplus-low)$/.test(x.id);});
    out.push({id:"empty-day",area:"train",sev:2,title:fill(t("{d} has no exercises yet"),{d:bare.wd.map(function(n){return wdName(+n,true);}).join(S.prefs.lang==="ar"?"، ":", ")}),
      why:t("I'll choose what the rest of your week leaves short, with the equipment you have."),
      fix:{label:t("Fill it for me"),act:"fillday",day:bare.id},sig:[bare.id]});}

  var sc=f&&setupChange();
  /* Asked once, where the answer changes the week (engine/plan.js needsBar): no equipment may or may
     not mean nothing to hang from. The week follows the answer, and any other change to it. */
  if(f&&barless(S.gear)&&!p.bar&&((sc&&sc.what[0]==="gear")||prog.days.some(function(d){return d.ex.some(function(e){return needsBar(e.name);});}))){
    sc=null;out=out.filter(function(x){return !/^(vol-|surplus-low$|empty-day$)/.test(x.id);});
    out.push({id:"bar",area:"train",sev:3,title:t("Do you have a bar to hang from?"),head:t("Chin-ups and hanging raises need one. I'll fit your week to your answer."),later:1,
      options:[["yes",t("Yes, I have one")],["no",t("No bar")]].map(function(o){return {id:o[0],say:o[1]};}),fix:{label:t("Yes, I have one"),act:"bar",opt:"yes"},sig:["bar"]});}
  if(sc&&sc.what[0]==="back0")
    out.push({id:"setup",area:"train",sev:3,title:t("Your equipment is back"),
      why:t("You can do your earlier week again: same exercises, and your weights where you left them. If it has been three weeks or more, it starts with the easier weeks."),
      fix:{label:t("Bring my week back"),act:"adapt"},sig:["back0",S.gear]});
  else if(sc&&sc.what[0]==="kit")
    out.push({id:"setup",area:"train",sev:2,title:t("You have more to train with"),
      why:newSays(newUse(prog,p)),
      fix:{label:t("Build it in"),act:"adapt"},sig:["kit",S.gear,p.bar,S.kit]});
  else if(sc&&sc.what[0]==="method")
    out.push({id:"setup",area:"train",sev:2,title:t("Your week can fit you better"),
      why:t("The coach now chooses each exercise for your goal, experience, age and equipment, and pairs lifts when time is short. Building it again replaces this week's exercises; everything you logged stays."),
      fix:{label:t("Build it again"),act:"adapt"},sig:["method",HOW]});
  else if(sc){
    var w0=sc.what[0],names=sc.out.slice(0,3).map(exName).join(S.prefs.lang==="ar"?"، ":", ")+(sc.out.length>3?" …":"");
    out=out.filter(function(x){return !/^vol-|^surplus-low$/.test(x.id);});
    out.push({id:"setup",area:"train",sev:3,title:t({gear:"Your equipment changed, your week hasn't",limits:"Your week loads a sore spot",easy:"Your week can start easier",skip:"Your week has a lift you left out",goal:"Your goal changed, your week hasn't",
        level:"Your experience changed, your week hasn't",back:"You're back: your week can grow again",focus:"What you want to bring up changed, your week hasn't",wd:"Your training days changed, your week hasn't",health:"Your health answers changed, your week hasn't",conds:"Your health answers changed, your week hasn't"}[w0]||"Your time changed, your week hasn't"),
      why:w0==="gear"&&bigSwap(prog,sc)?lossSays(lossOf(prog,sc))
        :sc.out.length?fill(t("{x}: no longer for you. Each is swapped for its closest match you can do, and the sets are evened out."),{x:names})
        :t("It was built for your answers as they were. Adapting it builds the sets, reps and rest for how things are now."),
      fix:{label:t(w0==="gear"&&bigSwap(prog,sc)?"Build my week":"Adapt my week"),act:"adapt"},sig:[sc.what,sc.out,p.goal,p.level,p.days,p.mins]});}

  /* A button that would change nothing is not shown, whatever the reason for the card (4.64): the
     targets it sets are the ones in place. */
  if(sug)out=out.filter(function(x){return !(x.fix&&x.fix.act==="targets"&&Math.abs(num(g.kcal)-sug.kcal)<25&&num(g.p)===sug.p);});

  /* One card a change: a change made by hand is told as that, with what it causes and
     "Put it back"; the plain findings it stands in for are left out. */
  var hasDF=out.some(function(x){return x.id==="drift-food";}),hasDT=out.some(function(x){return x.id==="drift-train"&&x.sev>=2;});
  if(hasDF||hasDT)out=out.filter(function(x){
    if(hasDF&&/^(kcal-up|kcal-down|kcal-steep|kcal-off|protein|meals-off)$/.test(x.id))return false;
    if(hasDT&&/^(vol-low|vol-fit|vol-high|empty-day)$/.test(x.id))return false;
    return true;});
  /* And the week as it goes (engine/watch.js). */
  return out.concat(watch());}
function listOf(l){var ar=S.prefs.lang==="ar";return l.length<2?l.join(""):l.slice(0,-1).join(ar?"، ":", ")+t(" and ")+l[l.length-1];}
function lossSays(x){
  var ar=S.prefs.lang==="ar",miss=listOf(x.miss.map(function(id){var n=t(kitName(id));return ar||/^[A-Z]{2}/.test(n)?n:n.charAt(0).toLowerCase()+n.slice(1);}));
  return fill(t(x.n===x.of?"None of your {of} exercises can be done now.":x.n===1?"1 of your {of} exercises can't be done now: {ex}.":"{n} of your {of} exercises can't be done now, like {ex}."),{n:x.n,of:x.of,ex:listOf(x.ex.map(exName))})
    +(miss?"\n"+fill(t("Missing: {m}."),{m:miss}):"")
    +(x.now.length?"\n"+fill(t("Instead: {x}."),{x:listOf(x.now.map(exName))}):"")
    +"\n"+t("This week stays saved for when the equipment is back.");}
/* The exercises the new things bring, by name: this person's, from the week that would be built. */
function newSays(u){
  var l=u?u.ex.slice(0,3).map(exName):[],and=listOf(l);
  return (l.length?fill(t("Your week could have {x}."),{x:and})+" ":"")+(u&&u.cardio?fill(t("Your cardio can move to {x}."),{x:exName(u.cardio)})+" ":"")+t("Everything you logged stays.");}
/* Kept as it is ("Keep it as it is"), until its numbers change. */
/* Or taken, and what is left of it is known (S.pcTook): taken is not turned down (4.64, owner 27 Dec:
   advice they had said yes to was counted as "set aside"). */
function pcKept(f){var s=JSON.stringify(f.sig);return (S.pcDismiss||{})[f.id]===s||(S.pcTook||{})[f.id]===s;}
/* What was turned down and is still so. */
function turnedDown(){return checkPlansAll().filter(function(f){return (S.pcDismiss||{})[f.id]===JSON.stringify(f.sig);});}
function checkPlans(){
  var out=checkPlansAll().filter(function(x){return !pcKept(x);});
  out.sort(function(a,b){return b.sev-a.sev;});
  /* The gentle weeks after a birth are not a plan short of sets, load or cardio. */
  if(gentle(S.profile))out=out.filter(function(f){return !/^(vol-|empty-day|int-|part:|surplus-low|deficit-volume|mob-none|cardio-|level-up)/.test(f.id);});
  return out;}

/* The two training findings fixed in place (owner, 3 Nov: a button does what it says,
   rather than opening the program to do it by hand). Both change the program passed in
   and return how many exercises changed.
   heavyMains  each day's first multi-joint lift (the "main lift" the check reads) to
               3–6 reps, rest at least 3 minutes: the finding's own range for strength.
   shortRests  every lift's rest over 90 s down to 60 s: inside the finding's 30–90 s. */
function heavyMains(prog){
  var n=0,multi=(prog.days||[]).some(function(d){return d.goal;});
  (prog.days||[]).forEach(function(d){var first=true;
    if(multi&&d.goal!=="strength")return;
    (d.ex||[]).forEach(function(e){
      if(isActivity(e.name)||!first||!isCompound(e.name))return;
      first=false;
      if(num(e.lo)>6||num(e.hi)>6){e.lo=3;e.hi=6;n++;}
      if(num(e.rest)<180)e.rest=180;});});
  return n;}
function shortRests(prog){
  var n=0,multi=(prog.days||[]).some(function(d){return d.goal;});
  (prog.days||[]).forEach(function(d){if(multi&&d.goal!=="endurance")return;(d.ex||[]).forEach(function(e){
    if(isActivity(e.name)||num(e.rest)<=90)return;e.rest=60;n++;});});
  return n;}
export {turnedDown, canBalance, checkPlans, checkPlansAll, heavyMains, pcKept, planTotals, shortRests};
