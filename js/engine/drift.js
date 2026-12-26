/* Bunyan — what changed since the coach built the plan
   (owner, 21 Dec: "any later change by the user, in the food or the training, done by
   hand, the coach should spot it and act upon it … maybe an honest mistake, or a one
   time change: let him know what it should cause based on his preference and goals, and
   what the next steps are.")
   When a plan is built (engine/plan.js buildPlan, from the assessment or a rebuild) the
   coach keeps a copy of what it built: each day's exercises and sets, and the calorie
   and protein targets (S.coachBase). Whatever the coach itself changes afterwards (the
   plan check's fixes, the weekly check-in, Balance the volume) moves the copy with it
   (rebase), so only a change made by hand is ever a difference.
   driftOf() compares the plan in use with the copy and says, for this person, what the
   change causes: each muscle's weekly sets against the range for their goal and
   experience (the same volume.js count and landmarks.js range the builder and the plan
   check use), and the targets against what the goal needs (maintenance, the floor, the
   goal's protein). The plan check turns it into a finding with "Put it back"; "Keep it
   as it is" takes the change as the plan. Pure apart from reading and writing S. */
import {isActivity} from "../data/activities.js";
import {eatGoalOf, goalOf} from "../data/goals.js";
import {exName} from "../i18n/exnames.js";
import {t, tm} from "../i18n/dict.js";
import {S, split} from "../state.js";
import {num, today} from "../util.js";
import {rangeFor, JUDGED, weeklySets} from "./volume.js";
import {ceilingFor, statusOf} from "../coach/landmarks.js";
import {kcalFloor, lastWeight, proteinTarget, tdee} from "./formulas.js";

function copyDays(prog){return JSON.parse(JSON.stringify((prog&&prog.days)||[]));}
/* The coach's copy of what it built, or of what it has just changed. */
/* create: only building the plan makes a copy; the coach's later changes move one that
   is there, and leave a plan it never built alone. */
function rebase(area,create){
  var prog=split();if(!prog)return;
  if(!create&&!(S.coachBase&&S.coachBase.prog===prog.id))return;
  var b=S.coachBase&&S.coachBase.prog===prog.id?S.coachBase:{prog:prog.id};
  if(!area||area==="train"){b.days=copyDays(prog);b.schedule=prog.schedule||"";}
  if(!area||area==="food"){b.kcal=num(S.goals&&S.goals.kcal);b.p=num(S.goals&&S.goals.p);}
  b.at=new Date().toISOString().slice(0,10);
  S.coachBase=b;}

function names(days){var o={};days.forEach(function(d){(d.ex||[]).forEach(function(e){if(!isActivity(e.name))o[e.name]=(o[e.name]||0)+(num(e.sets)||0);});});return o;}
function dayOfEx(days,n){for(var i=0;i<days.length;i++)if((days[i].ex||[]).some(function(e){return e.name===n;}))return days[i].name;return "";}
function fill(s,o){Object.keys(o).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}

/* The training's changes and what they cause. null when there is no copy, the program in
   use is not the one built, or nothing differs. */
function trainDrift(){
  var b=S.coachBase,prog=split();
  if(!b||!b.days||!prog||b.prog!==prog.id)return null;
  var was=names(b.days),now=names(prog.days||[]),lines=[],key=[];
  Object.keys(was).forEach(function(n){
    if(!(n in now)){lines.push(fill(t("{x} taken out of {d}"),{x:exName(n),d:dayOfEx(b.days,n)}));key.push("-"+n);}
    else if(now[n]!==was[n]){lines.push(fill(t("{x}: {a} → {b} sets a week"),{x:exName(n),a:was[n],b:now[n]}));key.push("~"+n+now[n]);}});
  Object.keys(now).forEach(function(n){if(!(n in was)){lines.push(fill(t("{x} added to {d}"),{x:exName(n),d:dayOfEx(prog.days,n)}));key.push("+"+n);}});
  var bd=b.days.filter(function(d){return (d.ex||[]).length;}).length,nd=(prog.days||[]).filter(function(d){return (d.ex||[]).length;}).length;
  if(bd!==nd){lines.push(fill(t("Training days: {a} → {b}"),{a:bd,b:nd}));key.push("d"+nd);}
  if(!lines.length)return null;
  /* What it causes: each judged muscle's weekly sets, the copy against now, read against
     the range for their goal (or what most people recover from, for a goal without one). */
  var p=S.profile||{},G=goalOf(p.goal),lv=statusOf(p),r=rangeFor(lv,G.train),top=ceilingFor(lv);
  var w0=weeklySets({days:b.days,schedule:b.schedule}),w1=weeklySets(prog),hurt=[],note=[];
  JUDGED.forEach(function(m){var a=w0[m]||0,c=w1[m]||0;if(a===c)return;
    if(r&&c<r[0]&&c<a)hurt.push(fill(t("{m}: {a} → {b} sets a week, under the {lo}–{hi} your goal needs"),{m:tm(m).trim(),a:a,b:c,lo:r[0],hi:r[1]}));
    else if(c>top*1.3&&c>a)hurt.push(fill(t("{m}: {a} → {b} sets a week, past what most people recover from ({t})"),{m:tm(m).trim(),a:a,b:c,t:top}));
    else note.push(fill(t("{m}: {a} → {b} sets a week"),{m:tm(m).trim(),a:a,b:c}));});
  return {lines:lines,hurt:hurt,note:note,sig:key.sort()};}

/* The targets' changes and what they cause for the goal. */
function foodDrift(){
  var b=S.coachBase,g=S.goals||{};
  if(!b||!b.kcal)return null;
  var k0=b.kcal,k1=num(g.kcal),p0=b.p,p1=num(g.p),lines=[],hurt=[];
  if(Math.abs(k1-k0)>=50)lines.push(fill(t("Calories: {a} → {b} kcal a day"),{a:k0,b:k1}));
  if(Math.abs(p1-p0)>=10)lines.push(fill(t("Protein: {a} → {b} g a day"),{a:p0,b:p1}));
  if(!lines.length)return null;
  var goal=(S.profile||{}).goal,G=goalOf(eatGoalOf(S.profile)),td=tdee(),fl=kcalFloor(),w=lastWeight()||num((S.profile||{}).weight);
  if(td){
    if(G.kcal<0&&k1>=td-100)hurt.push(fill(t("At {k} kcal you eat about what you burn ({m}): your weight will hold, not fall."),{k:k1,m:Math.round(td/10)*10}));
    else if(G.kcal>0&&k1<=td+100)hurt.push(fill(t("At {k} kcal there is no surplus over what you burn ({m}) to build on."),{k:k1,m:Math.round(td/10)*10}));
    else if(G.kcal===0&&Math.abs(k1-td)>300)hurt.push(fill(t(k1<td?"At {k} kcal you eat well under what you burn ({m}): you will lose weight.":"At {k} kcal you eat well over what you burn ({m}): you will gain weight."),{k:k1,m:Math.round(td/10)*10}));}
  if(fl&&k1<fl)hurt.push(fill(t("Under {f} kcal, below what your body uses at rest: muscle is lost with the fat."),{f:Math.round(fl)}));
  var pt=w?proteinTarget(w):0;
  if(pt&&p1<pt*0.85)hurt.push(fill(t("{p} g of protein is under the {n} g your goal needs to keep and build muscle."),{p:p1,n:pt}));
  return {lines:lines,hurt:hurt,sig:[k1,p1]};}

/* Inside a workout a change is for that day only; a change that repeats is worth a word
   (owner, 21 Dec). For each day of the plan in use, its last three workouts: an exercise
   of the plan left untouched in two of them, or replaced by the same one in two of them.
   For a skip, what dropping it would cost: its muscle's weekly sets without it, against
   the goal's range. The newest is returned; null when nothing repeats. */
function workoutDrift(){
  var prog=split();if(!prog||!prog.days)return null;
  var p=S.profile||{},G=goalOf(p.goal),r=rangeFor(statusOf(p),G.train),found=null;
  prog.days.forEach(function(d){
    if(found||!(d.ex||[]).length)return;
    var ss=(S.sessions||[]).filter(function(x){return x.dayId===d.id;}).sort(function(a,b){return a.date<b.date?-1:1;}).slice(-3);
    if(ss.length<2)return;
    d.ex.forEach(function(e){
      if(found||isActivity(e.name))return;
      var sk=ss.filter(function(x){return (x.skipped||[]).indexOf(e.name)>=0;}).length;
      var by={};ss.forEach(function(x){(x.entries||[]).forEach(function(y){if(y.swapFor===e.name)by[y.name]=(by[y.name]||0)+1;});});
      var w=Object.keys(by).sort(function(a,b){return by[b]-by[a];})[0];
      if(w&&by[w]>=2){found={kind:"swap",day:d.name,name:e.name,with:w,n:by[w],of:ss.length};return;}
      if(sk>=2){
        var m=e.muscle||"",cost="";
        var copy={days:prog.days.map(function(x){return {wd:x.wd,ex:x===d?x.ex.filter(function(y){return y!==e;}):x.ex};}),schedule:prog.schedule};
        var mm=Object.keys(weeklySets(prog)).filter(function(k){return JUDGED.indexOf(k)>=0;}),w0=weeklySets(prog),w1=weeklySets(copy);
        mm.forEach(function(k){if(!cost&&w1[k]<w0[k]&&r&&w1[k]<r[0])cost=fill(t("Without it, {m} get {b} sets a week, under the {lo}–{hi} your goal needs."),{m:tm(k).trim(),b:w1[k],lo:r[0],hi:r[1]});});
        found={kind:"skip",day:d.name,name:e.name,n:sk,of:ss.length,cost:cost};}});});
  return found;}

/* ---- what the coach changed, and what came of it ----------------------------------------
   Owner, 26 Dec: "traceability after creation, throughout the user's present and any future
   interaction". Every change made from the coach's advice is written down as it is made: the day,
   what it said, and where the thing it was meant to move stood then. Two weeks on, the record says
   where it stands now, from the log alone; it claims no more than that ("since then", never
   "because"). S.coachLog [{at, id, say, was:{…}, h}], the newest last, KEEP_LOG at most. */
var KEEP_LOG=80,LOOK=14;
function state(){return JSON.stringify([S.goals,(S.programs||[]).map(function(p){return [p.id,p.days];}),S.activeProgram,(S.deload||{}).until||"",(S.profile||{}).days||0,(S.profile||{}).goalEta||"",(S.profile||{}).goal,(S.profile||{}).level,(S.profile||{}).pace||0,(S.profile||{}).mins||0,(S.profile||{}).cardio||0]);}
function hash(x){var h=7;for(var i=0;i<x.length;i++)h=(h*31+x.charCodeAt(i))%2147483647;return h;}
function sinceDay(iso,n){var d=new Date(iso+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
/* Kilograms a week over the weigh-ins between two days; null under four of them or ten days. */
function rateIn(a,b){
  var l=(S.body||[]).filter(function(x){return num(x.weight)>0&&x.date>=a&&x.date<=b;});if(l.length<4)return null;
  var X=l.map(function(x){return Date.parse(x.date)/864e5;}),n=l.length,mx=X.reduce(function(p,c){return p+c;},0)/n,my=l.reduce(function(p,c){return p+num(c.weight);},0)/n,u=0,d=0;
  if(Math.max.apply(null,X)-Math.min.apply(null,X)<10)return null;
  l.forEach(function(x,i){u+=(X[i]-mx)*(num(x.weight)-my);d+=(X[i]-mx)*(X[i]-mx);});return Math.round(u/d*70)/10;}
/* fn makes the change; if it made one, it is kept with what it was for, and handed back. did()
   is what was done, in the words the person was shown. */
function traced(id,say,fn,did){
  var h0=hash(state()),k0=num((S.goals||{}).kcal),now=today();fn();
  var h1=hash(state());if(h0===h1)return null;
  var e={at:now,id:String(id),say:String(say||"").slice(0,160),did:String(did&&did()||"").slice(0,200),h:h0,
    was:{rate:rateIn(sinceDay(now,-21),now),kcal:k0,to:num((S.goals||{}).kcal)}};
  S.coachLog=coachLog().concat([e]).slice(-KEEP_LOG);return e;}
function untrace(e){S.coachLog=(S.coachLog||[]).filter(function(x){return !(x===e||x.at===e.at&&x.id===e.id&&x.h===e.h);});if(!S.coachLog.length)delete S.coachLog;}
/* The newest one taken back (its Undo): everything stands as it did before it. */
function coachLog(){
  var l=(S.coachLog||[]).slice(),z=l[l.length-1];if(z&&z.h===hash(state()))l.pop();
  return l;}
/* What the log says since: null while it is too soon. */
function outcomeOf(e){
  var now=today(),day=sinceDay(e.at,LOOK);if(now<day)return {wait:day};
  var end=sinceDay(e.at,42)<now?sinceDay(e.at,42):now,out={},w=e.was||{};
  if(w.to&&w.kcal!==w.to||/kcal|loss|road|learned|goal/.test(e.id)){var r=rateIn(sinceDay(e.at,3),end);if(r!=null){out.rate=r;out.rate0=w.rate;}}
  var ss=(S.sessions||[]).filter(function(s){return s.date>e.at&&s.date<=end&&(s.entries||[]).some(function(x){return !isActivity(x.name)&&(x.sets||[]).length;});});
  if(!out.rate&&out.rate!==0||/^(pain|overrun|miss-day|level|setup|vol|checkin:(days|balance|deload))/.test(e.id)){
    out.done=ss.length;out.weeks=Math.max(1,Math.round((Date.parse(end)-Date.parse(e.at))/6048e5));
    if(/^pain/.test(e.id))out.pain=ss.filter(function(s){return s.entries.some(function(x){return x.pain;});}).length;
    if(/^overrun/.test(e.id)){var m=ss.map(function(s){return num(s.activeMs)/6e4;}).filter(Boolean);if(m.length)out.mins=Math.round(m.reduce(function(a,b){return a+b;},0)/m.length);}}
  return out;}

export {coachLog, outcomeOf, traced, untrace, foodDrift, rebase, trainDrift, workoutDrift};
