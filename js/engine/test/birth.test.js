/* Training after a birth, in pregnancy, and the pelvic floor (4.38; owner, 26 Dec: "very crucial and
   critical"). Every stage against every kind of person: nothing unsafe is ever in the week. */
import {birthStage, condLines, pelvicDaily, rulesFor} from "../conditions.js";
import {avoids, generatePlan, limitsOf} from "../plan.js";
import {setupChange} from "../solve.js";
import {energyExtra, noCut} from "../../data/goals.js";
import {macroTargetsOf, tdeeFormulaOf} from "../body.js";
import {S, setS} from "../../state.js";
import {DEF, normalize} from "../../schema.js";
import {isActivity} from "../../data/activities.js";
import {exRec} from "../../data/exercises.js";
import {addDays} from "../schedule.js";
import {today} from "../../util.js";

var ago=function(n){return addDays(today(),-n);};
function mum(o){return Object.assign({sex:"f",age:31,height:166,weight:72,goal:"lose",goals2:[],level:"some",days:3,mins:45,activity:1.4,limits:[],focus:[],health:[],faults:[],wd:[],sleep:7,stress:"normal",conds:["postpartum"]},o);}
function birth(d,o){return Object.assign({at:ago(d),how:"v",feed:"no",ok:1,signs:[],checks:[]},o);}
export function run(T){
  var t={eq:T.eq,ok:function(l,c,m){T.ok(!!c,l+(c||!m?"":": "+m));}};
  var st=function(d,o,p){return birthStage(mum(Object.assign({birth:birth(d,o)},p)));};
  T.eq([st(3),st(41),st(50,{ok:0}),st(100,{ok:0}),st(42),st(83),st(84),st(200,{signs:["leak"]}),st(200,{checks:["1","2","3","4","5","6"]}),st(200,{},{conds:["postpartum","pelvic_symptoms"]}),st(400),birthStage(mum({}))],
    ["first","first","first","first","build","build","jump","build","ready","build",null,null],"where they are: by the weeks, the doctor's yes, what is not right, the six checks");
  /* Every stage, birth, goal, level, kit and week. */
  var db=normalize(JSON.parse(JSON.stringify(DEF)));db.onboarded=true;setS(db);
  var IMPACT=/\b(jump|hop|bound|plyo|skater|burpee|sprint|run|jog|rope jumping|box)/i,LOAD=/\bdips?\b|pull-?up|chin-?up|hip thrust with bar|barbell hip thrust|barbell deadlift|deficit|sit-?up|crunch|\bplank|leg raise|v-?up|hollow|l-sit|roll-?out|mountain climber|snatch|\bclean\b|jerk/i,bad=[],n=0,noPf=[],hard=[],few=[];
  [[10,{}],[10,{how:"c",ok:0}],[60,{}],[60,{how:"c"}],[150,{signs:["heavy"]}],[120,{}]].forEach(function(b){["lose","gain","strength","athletic","endurance","maintain"].forEach(function(goal){["new","some","experienced","advanced"].forEach(function(level){
    [null,["Bodyweight"],["Bodyweight","Dumbbell","Band"]].forEach(function(gear){[2,3,5].forEach(function(days){
      var p=mum({goal:goal,level:level,days:days,birth:birth(b[0],b[1]),cardio:{mode:"after",name:"Running"}}),s=birthStage(p);S.profile=p;S.gear=gear;var pl=generatePlan(undefined,p,gear),who=[s,b[1].how||"v",goal,level,gear?gear.length:"gym",days].join(" ");n++;
      pl.days.forEach(function(d){if(!d.ex.length)return;var lifts=d.ex.filter(function(e){return !isActivity(e.name);});
        d.ex.forEach(function(e){if(IMPACT.test(e.name))bad.push(who+": "+e.name);if(s!=="jump"&&LOAD.test(e.name))bad.push(who+": "+e.name);});
        if(lifts.length&&!lifts.some(function(e){return /Pelvic Floor/.test(e.name);}))noPf.push(who);
        if(s!=="jump"&&lifts.length<3)few.push(who);
        if(s==="build")lifts.forEach(function(e){if((exRec(e.name)||{}).e!=="Bodyweight"&&(e.lo<12||e.hi>15||e.sets>3||e.rir<3))hard.push(who+": "+e.name+" "+[e.sets,e.lo,e.hi,e.rir]);});
        if(s==="first"&&lifts.some(function(e){return (exRec(e.name)||{}).e!=="Bodyweight";}))hard.push(who+" loaded");});});});});});});
  t.ok(n+" women: nothing that jumps or runs, and no strain on the stomach wall before it is time",!bad.length,bad.slice(0,6).join("; "));
  t.ok("the pelvic floor on every training day",!noPf.length,noPf.slice(0,3).join("; "));
  t.ok("a real workout, not an empty one",!few.length,few.slice(0,4).join("; "));
  t.ok("the first weeks unloaded; then 12 to 15 reps, three sets at most, three left in reserve",!hard.length,hard.slice(0,6).join("; "));
  /* Expecting, or leaking with no birth: the same care. */
  [["pregnancy_early"],["pregnancy_late"],["pelvic_symptoms"]].forEach(function(c){var p=mum({conds:c,goal:"gain"});S.profile=p;S.gear=null;var ex=generatePlan(undefined,p,null).days.filter(function(d){return d.ex.length;});
    t.ok(c[0]+": pelvic floor each day",ex.every(function(d){return d.ex.some(function(e){return /Pelvic Floor/.test(e.name);});}));
    if(c[0]!=="pregnancy_early")t.ok(c[0]+": nothing it rules out",!ex.some(function(d){return d.ex.some(function(e){return avoids(e.name,limitsOf(p));});}));});
  /* Past the first 12 weeks, over goals, levels and kit: nothing that twists, hangs, lies flat, lands or falls. */
  var wrong=[],m=0,soft=[],NOPE=/chop|twist|leg raise|knee raise|sit-?up|crunch|plank|hip lift|abductor|adductor|nordic|jump|hop\b|bound|plyo|hanging|pull-?up|chin-?up|\bdips?\b|barbell deadlift/i;
  ["lose","gain","strength","athletic","endurance"].forEach(function(goal){["new","some","experienced"].forEach(function(level){[null,["Bodyweight"],["Bodyweight","Dumbbell","Band"]].forEach(function(gear){[2,4].forEach(function(days){
    ["Boxing","Rugby","Skiing","Climbing","Football","HIIT","Martial Arts","Cycling"].slice(0,m%8+1).slice(-1).forEach(function(sport){
      var p=mum({conds:["pregnancy_early"],preg:{due:addDays(today(),120),ok:1},goal:goal,level:level,days:days,cardio:{mode:"days",name:sport}});S.profile=p;S.gear=gear;m++;
      generatePlan(undefined,p,gear).days.forEach(function(d){d.ex.forEach(function(e){if(isActivity(e.name)){if(e.name!=="Walking")soft.push(e.name);}else if(NOPE.test(e.name)||avoids(e.name,["floor"]))wrong.push(e.name);});});});});});});});
  T.eq([wrong.slice(0,6),soft.slice(0,4)],[[],[]],m+" weeks past twelve: nothing that twists, hangs, lies flat, lands or falls");
  var early=mum({conds:["pregnancy_early"],preg:{due:addDays(today(),240),ok:1}}),was=rulesFor(early).ids[0];early.preg.due=addDays(today(),150);
  T.eq([was,rulesFor(early).ids[0],energyExtra(early)],["pregnancy_early","pregnancy_late",300],"the date moves it on by itself, and the food with it");
  t.ok("and never a held breath",rulesFor(early).steady&&rulesFor(early).noPlyo);
  var wait=mum({conds:["pregnancy_early"],preg:{due:addDays(today(),150),ok:0}});S.profile=wait;S.gear=null;
  t.ok("no yes from the doctor: the pelvic floor, and nothing else",generatePlan(undefined,wait,null).days.every(function(d){return d.ex.every(function(e){return /Pelvic Floor/.test(e.name)||e.name==="Walking";});}));
  /* Anyone else gets none of it, unless they ask. */
  var free=mum({conds:[]});S.profile=free;var has=function(p){S.profile=p;return generatePlan(undefined,p,null).days.some(function(d){return d.ex.some(function(e){return /Pelvic Floor|Heel Slide|Lying Pelvic/.test(e.name);});});};
  T.eq([has(free),has(mum({conds:[],focus:["Core.pf"]})),has(mum({sex:"m",conds:[],focus:["Core.pf"]}))],[false,true,true],"in the week only when asked for");
  /* A week built at one stage asks to be built again at the next. */
  var q=mum({birth:birth(41)});S.profile=q;S.gear=null;var pr=generatePlan(undefined,q,null);S.programs=[pr];S.activeProgram=pr.id;pr.built=pr.built||{};
  T.eq(setupChange(),null,"as built: nothing to say");q.birth.at=ago(42);t.ok("six weeks and cleared: the week moves on",(setupChange()||{what:[]}).what.indexOf("conds")>=0);
  /* Food. */
  var W=[{date:today(),weight:72}],k=function(o){return macroTargetsOf(mum(o),W,null).kcal;},td=tdeeFormulaOf(mum({conds:[]}),W);
  T.eq([energyExtra(mum({birth:birth(60,{feed:"full"})})),energyExtra(mum({birth:birth(60,{feed:"part"})})),energyExtra(mum({birth:birth(60)})),energyExtra(mum({birth:birth(400,{feed:"full"})}))],[365,180,0,0],"making milk takes energy, in the first year");
  t.ok("no cut for twelve weeks, milk on top",noCut(mum({birth:birth(83)}))&&!noCut(mum({birth:birth(84)}))&&Math.abs(k({birth:birth(30,{feed:"full"})})-td-365)<=5);
  t.ok("a cut later never goes under 1,800 while breastfeeding",k({weight:50,height:152,birth:birth(200,{feed:"full"})})>=1800);
  t.ok("the card says the squeezes, and who to see",condLines(rulesFor(mum({birth:birth(60,{signs:["leak"]})})),mum({birth:birth(60,{signs:["leak"]})})).map(function(x){return x[0];}).join(" ").match(/three times a day.*|physiotherapist/));
  t.ok("daily for them, not for others",pelvicDaily(mum({birth:birth(60)}))&&!pelvicDaily(free));
}
