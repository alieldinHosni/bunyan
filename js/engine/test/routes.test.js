/* The assessment's paths (4.77). Owner, 27 Dec: "it should have all the possible probability, please do
   the math right … create them all and train the coach … this might cause safety issues". Every way
   through the questions that branch is walked (js/engine/conditions.js WHEN), and for each kind of
   person at the end of one, the targets, the week and what the coach then says are checked together. */
import {asked, BIRTH_AGE, birthStage, forFood, forTrain, goalOpen, rulesFor, STEPS, tidy, WHOCUT} from "../conditions.js";
import {avoids, buildPlan, dayMinutes, limitsOf} from "../plan.js";
import {checkPlansAll} from "../plancheck.js";
import {checkinNow} from "../checkin.js";
import {macroTargets, tdee, leastKcal, who} from "../formulas.js";
import {whyNoCut} from "../../data/goals.js";
import {isActivity} from "../../data/activities.js";
import {S, saveDB, setS, split} from "../../state.js";
import {DEF, normalize} from "../../schema.js";
import {today} from "../../util.js";

var back=function(n){return new Date(Date.parse(today())-n*864e5).toISOString().slice(0,10);};
/* The answers that branch, in the order they are asked. */
var USE=["both","train","food"],AGES=[13,17,18,40,55,56,59,60,64,65,69,70,85],
  WOMAN=[[],["pregnancy_early"],["pregnancy_late"],["postpartum"],["pelvic_symptoms"]],LEVELS=["new","some","advanced"],GEAR=["gym","home","bw","custom"],
  MED=[[],["diabetes"],["kidney_disease"],["diabetes","kidney_disease"]],BORN=[20,60,100,300];
function drafts(f){
  USE.concat(["+train","+food"]).forEach(function(u){["m","f"].forEach(function(sex){AGES.forEach(function(age){(sex==="f"?WOMAN:[[]]).forEach(function(w){
    (w[0]==="postpartum"?BORN:[0]).forEach(function(b){LEVELS.forEach(function(level){GEAR.forEach(function(gear){MED.forEach(function(med){
      var add=u.charAt(0)==="+"?u.slice(1):null;
      f(tidy({use:add?"both":u,add:add,sex:sex,age:age,conds:w.concat(med),level:level,lapse:"steady",gear:gear,gx:gear==="custom",goal:"lose",height:165,weight:70,steady:{},medi:{},
        birth:b?{at:back(b),ok:1,signs:[],checks:[],how:"v",feed:"no"}:null}));});});});});});});});});}

function run(t){
  var n=0,routes={},bad=[],most=0,least=99,by={};
  drafts(function(a){
    n++;var st=birthStage(Object.assign({},a)),r=STEPS.filter(function(s){return asked(s,a,st);}),on=function(s){return r.indexOf(s)>=0;},say=function(x){bad.push(x+" · "+[a.use,a.add,a.sex,a.age,a.conds.join("+"),a.level,a.gear].join(" "));};
    routes[(a.add||"")+r.join()]=1;most=Math.max(most,r.length-2);if(!a.add){least=Math.min(least,r.length-2);(by[a.use]=by[a.use]||[]).push(r.length-2);}
    if(r[0]!=="intro"||r[r.length-1]!=="result")say("no way in or out");
    if(!a.add&&["use","sex","height","weight","goal","health"].some(function(s){return !on(s);}))say("the person is not asked about");
    if((a.sex==="m"||a.age>BIRTH_AGE)&&(on("preg")||on("birth")||a.conds.some(function(c){return /preg|postpartum/.test(c);})))say("asked about a pregnancy or a birth");
    if(a.sex==="m"&&on("women"))say("a man is asked the women's questions");
    if(!forTrain(a)&&["goal2","level","week","mins","gear","bar","focus","nolift","limits","sleep","stress","cardio"].some(on))say("training questions for food alone");
    if(forFood(a)&&!on("mweek"))say("not asked how their meals go through the week");
    if(!forFood(a)&&["meals","diet","avoid","style","likes","mweek","life"].some(on))say("food questions for training alone");
    if(a.age>=60!==on("older"))say("the questions from sixty");
    if(!a.add&&(a.conds.indexOf("diabetes")>=0||a.conds.indexOf("kidney_disease")>=0)!==on("medicine"))say("the medicine question");
    if(a.level==="new"&&(on("nolift")||on("lapse")))say("someone new is asked what they cannot know");
    if((a.age<18||a.conds.some(function(c){return /^preg/.test(c);}))&&!a.add&&(goalOpen("lose",a)||a.goal==="lose"))say("offered to eat less");
    if(new Set(r).size!==r.length)say("asked twice");});
  t.eq(bad.slice(0,6),[],"every path: only what is theirs, nothing missing, once each ("+n+" combinations, "+Object.keys(routes).length+" different paths)");
  t.ok(Object.keys(routes).length>=100&&most<=33&&least>=12,"the paths are many, and none is without its questions: "+least+" to "+most);
  t.eq(STEPS.filter(function(s){return !Object.keys(routes).some(function(r){return r.split(",").indexOf(s)>=0||s==="intro";});}),[],"no question is on no path");
  /* A question stands only on answers before it: the table read in order gives the same path as read at once. */
  var late=[];drafts(function(a){if(a.gear!=="custom"||a.level!=="some")return;var blind={use:a.use,add:a.add,conds:[]},pos=function(s){return STEPS.indexOf(s);};
    if(asked("preg",a)&&pos("preg")<pos("women")||asked("older",a)&&pos("older")<pos("sex")||asked("medicine",a)&&pos("medicine")<pos("health")||asked("gearx",a)&&pos("gearx")<pos("gear"))late.push(a.age);if(asked("preg",blind))late.push("blind");});
  t.eq(late,[],"nothing is asked before the answer it stands on");
  /* Walked back and changed: what stood on the old answer goes. */
  var w=tidy({use:"both",sex:"f",age:30,conds:["pregnancy_late"],goal:"gain",level:"some",lapse:"off",steady:{},medi:{}});w.sex="m";w.level="new";w.goal="lose";tidy(w);
  t.eq([w.conds,w.lapse,w.goal],[[],"steady","lose"],"a woman's answers do not stay on a man, nor time off on someone new");
  w=tidy({use:"both",sex:"m",age:64,conds:["diabetes"],goal:"lose",level:"new",steady:{fall:"1"},medi:{sugar:"1"}});w.age=30;w.conds=[];tidy(w);t.eq([w.steady,w.medi],[{},{}],"nor a fall or a medicine");

  /* ---- the end of each path: food, week and coach, together ---- */
  /* ---- one plan does not fit all (4.97, owner: "understand different types of bodies, people, special cases") ---- */
  var keepP=S,fault=[],plans=0;
  [["new to it",{}],["thin",{weight:52}],["15",{age:15,weight:85}],["72",{age:72}],["a fall at 82",{age:82,weight:62,steady:{chair:"0",fall:"1"}}],["very heavy",{weight:160}],["very heavy, trained",{weight:150,level:"some"}],
   ["heavy, ticked",{weight:120,conds:["obesity"]}],["heavy, blood pressure and sugar, sore knee",{weight:150,conds:["obesity","hypertension","diabetes"],limits:["knee"]}],["blood pressure",{conds:["hypertension"]}],["heart",{age:58,conds:["coronary_heart_disease"]}],
   ["thin bones",{sex:"f",age:64,weight:55,conds:["osteoporosis"]}],["lung",{conds:["chronic_lung_disease"]}],["cancer",{conds:["cancer"]}],["pregnant",{sex:"f",age:30,weight:70,conds:["pregnancy_late"],preg:{ok:1}}],
   ["pregnant and heavy, blood pressure",{sex:"f",age:35,height:165,weight:100,conds:["pregnancy_late","hypertension"],preg:{ok:1}}],["82, a fall, thin bones, blood pressure",{sex:"f",age:82,height:155,weight:58,steady:{chair:"0",fall:"1"},conds:["osteoporosis","hypertension"]}],
   ["chest pain, trained",{age:50,level:"experienced",health:["chest"]}],["thin bones, trained",{sex:"f",age:58,weight:62,level:"experienced",conds:["osteoporosis"]}],["a very heavy boy",{age:13,height:160,weight:95}],["very light",{sex:"f",age:20,height:170,weight:38}],
   ["knees, wrists, shoulders",{limits:["knee","wrist","shoulder"]}],
   ["one arm",{limits:["arm1"],level:"some"}],["one leg",{limits:["leg1"],level:"some"}],["no legs",{limits:["legs0"],level:"some"}],["seizures",{level:"experienced",conds:["epilepsy"]}],["an operation",{level:"some",health:["surgery"]}],["an eating disorder",{sex:"f",age:24,height:165,weight:75,level:"some",conds:["eating_disorder"]}]].forEach(function(w){
    [null,["Bodyweight"],["Bodyweight","Dumbbell","Band"]].forEach(function(g){[2,3,4].forEach(function(days){["lose","gain","strength"].forEach(function(goal){
      setS(normalize(JSON.parse(JSON.stringify(DEF))));S.onboarded=true;Object.assign(S.profile,{sex:"m",age:35,height:174,weight:75,level:"new",asked:"both",mins:45,activity:1.4,wd:[],limits:[],focus:[],health:[],conds:[],faults:[],assessedAt:today()},JSON.parse(JSON.stringify(w[1])),{goal:goal,days:days});
      S.gear=g;S.body=[{date:today(),weight:S.profile.weight}];var p=S.profile,has=function(c){return p.conds.indexOf(c)>=0;},pl=buildPlan(),m=macroTargets(),bmi=p.weight/(p.height*p.height/1e4);plans++;
      var say=function(x){fault.push(w[0]+", "+(g||"gym")+", "+days+" days, "+goal+": "+x);};
      pl.days.forEach(function(d){if(p.health.indexOf("surgery")>=0&&d.ex.length&&d.ex.some(function(e){return !/^walk/i.test(e.name);}))say("more than a walk after an operation");
        if(d.ex.length<2&&!(p.limits.indexOf("legs0")>=0&&String(g)==="Bodyweight")&&p.health.indexOf("surgery")<0)say("a day of "+d.ex.length);d.ex.forEach(function(e){var n=e.name;
        if((p.level==="new"||p.age>=65)&&/pull-?up|chin-?up|^dips/i.test(n)&&!/assisted|scapular/i.test(n))say(n+" for someone new");
        if((bmi>=40||has("obesity"))&&/pull-?up|chin-?up|inverted row|hanging|split squat|lunge|step-up|jump|single-leg/i.test(n))say(n+" is their whole weight");
        if((has("hypertension")||has("obesity"))&&/cocoons|elbow to knee|leg pull-in|air bike|sit-?up|dead bug|^plank|butt lift|lying (leg|t-bar)/i.test(n))say(n+" is on the floor");
        if(has("osteoporosis")&&/crunch|sit-?up|russian|cocoons|elbow to knee|toe touch/i.test(n))say(n+" curls the spine");
        if(p.age>=65&&/jump|lunge|split squat/i.test(n))say(n);
        if(p.steady&&p.steady.fall==="1"&&/hanging|inverted row|nordic/i.test(n))say(n+" after a fall");
        if(has("pregnancy_late")&&/reverse fly|chest-supported|side bend|lying|russian/i.test(n))say(n+" while pregnant");
        if(has("osteoporosis")&&/^barbell.*(squat|deadlift)|bent over|nordic|hanging/i.test(n))say(n+" loads the spine");
        if(p.health.length&&/barbell|pull-?up|chin-?up/i.test(n))say(n+" before a doctor has said yes");
        if(p.limits.indexOf("arm1")>=0&&/barbell|push-?up|pull-?up|chin-?up|plank|alternat|(^| )seated cable rows$|lat pulldown/i.test(n)&&!/one[- ]arm|single[- ]arm/i.test(n))say(n+" takes two arms");
        if(p.limits.indexOf("legs0")>=0&&/squat|lunge|leg|deadlift|calf|standing|bent over|bridge|thrust/i.test(n))say(n+" takes the legs");
        if(p.limits.indexOf("leg1")>=0&&/squat|lunge|deadlift|standing|bent over/i.test(n)||p.limits.indexOf("leg1")>=0&&/leg press|leg curl|extensions$/i.test(n)&&!/single|one/i.test(n))say(n+" takes both legs");
        if(has("epilepsy")&&(/bench press|incline.*press|floor press|skull|flye|overhead|military|shoulder press/i.test(n)&&!/machine|cable|push/i.test(n)||/pull-?up|chin-?up|hanging|^dips|barbell (full |back )?squat|box jump/i.test(n)&&!/assisted/i.test(n)))say(n+" with seizures");
        if(p.limits.indexOf("knee")>=0&&/lunge|split squat|jump/i.test(n))say(n+" on a sore knee");});});
      if((p.health.length||bmi<16&&p.age>17)&&pl.days.some(function(d){return d.ex.some(function(e){return e.sets>2;});}))say("more than two sets");
      if((has("coronary_heart_disease")||has("chronic_lung_disease")||has("cancer"))&&m.steps>6000)say("steps "+m.steps);
      if((has("cancer")||has("eating_disorder")||p.health.indexOf("surgery")>=0)&&m.kcal<Math.round(tdee()/10)*10-10)say("a cut");
      if(m.water>4000||bmi>=35&&m.steps>6000)say("water "+m.water+", steps "+m.steps);
      if(m.kcal<(p.sex==="f"?1200:1500))say(m.kcal+" kcal");});});});});
  setS(keepP);t.eq(fault.slice(0,8),[],plans+" plans for twenty-eight kinds of people: nothing in them that is not for that person ("+fault.length+" wrong)");
  var keep=S,wrong=[],seen=0,cuts={};
  [["f",15,50],["m",16,75],["f",28,46],["f",30,62],["f",34,95],["m",40,85],["f",57,70],["m",62,82],["f",66,60],["f",68,78],["m",74,92],["f",83,52]].forEach(function(P){
    [["both","new"],["both","some"],["food","some"]].forEach(function(u){["lose","gain","maintain"].forEach(function(goal){
      var extra=[{}];if(P[0]==="f"&&P[1]<=BIRTH_AGE)extra.push({conds:["pregnancy_late"],preg:{ok:1}},{conds:["postpartum"],birth:{at:back(30),ok:1,signs:[],checks:[],how:"v",feed:"full"}});
      extra.push({conds:["diabetes"],medi:{sugar:"1",ok:"0"}},{conds:["kidney_disease"]},{conds:["kidney_disease"],medi:{protein:55}});
      if(P[1]>=60)extra.push({steady:{chair:"0"}},{steady:{fall:"1"}},{steady:{lost:"1"}});
      extra.forEach(function(x){
        seen++;var db=normalize(JSON.parse(JSON.stringify(DEF)));db.onboarded=true;setS(db);
        Object.assign(S.profile,{sex:P[0],age:P[1],height:P[0]==="f"?160:174,weight:P[2],goal:goal,level:u[1],asked:u[0],days:3,mins:45,activity:1.4,wd:[],limits:[],focus:[],health:[],conds:[],faults:[],sleep:7.5,stress:"normal",assessedAt:today()},JSON.parse(JSON.stringify(x)));
        if(u[0]==="food")S.prefs.use="food";S.gear=["Bodyweight","Dumbbell"];S.body=[{date:today(),weight:P[2]}];
        var m=macroTargets(),p=S.profile,who=[P.join("/"),u.join("/"),goal,JSON.stringify(x)].join(" "),say=function(w){wrong.push(w+" · "+who);},hold=whyNoCut(p);
        Object.assign(S.goals,m);if(u[0]!=="food")buildPlan();saveDB();cuts[hold||"free"]=(cuts[hold||"free"]||0)+1;
        if(hold&&m.kcal<Math.round(tdee()/10)*10-10)say("a cut for whoever is to have none ("+hold+")");
        if(hold&&!WHOCUT[hold])say("no words for why: "+hold);
        if(m.kcal<(P[0]==="f"?1200:1500))say("under the floor");
        if(p.age>=65&&tdee()-m.kcal>260)say("a hard cut at "+p.age);
        if(p.conds.indexOf("kidney_disease")>=0&&(p.medi&&p.medi.protein?m.p!==55:m.p>P[2]*.85))say("protein with kidney disease "+m.p);
        if(m.p*4>m.kcal*.42||m.c<100)say("protein "+m.p+", carbs "+m.c+" of "+m.kcal);
        if(p.age>=60&&m.steps>6000)say("steps "+m.steps);
        var fs=checkPlansAll(),ids=fs.map(function(f){return f.id;});
        /* The coach has nothing against what it has just built, and never the wrong way. */
        var odd=ids.filter(function(i){return /^(kcal|protein|no-cut|vol-low|vol-high|setup|empty|limits)/.test(i);});if(odd.length)say("the coach argues with its own plan: "+odd);
        if(String((p.steady||{}).lost)==="1"&&ids.indexOf("weight-lost")<0)say("weight lost without trying, and the coach says nothing");
        if(checkinNow().changes.some(function(c){return c.kind==="kcal"&&c.by<0;}))say("less food on day one");
        if(u[0]!=="food"){var L=limitsOf(p),R=rulesFor(p);
          split().days.forEach(function(d){if(!d.ex.length)say("a day with nothing");
            d.ex.forEach(function(e){if(!isActivity(e.name)&&avoids(e.name,L))say("a move to keep off: "+e.name);
              if(R&&R.noPlyo&&/\bjump|plyo|\bhop/i.test(e.name))say("a jump: "+e.name);});});
          if(p.age>=60&&(p.level==="new"||x.steady&&(x.steady.chair==="0"||x.steady.fall==="1"))&&L.indexOf("easy")<0)say("no easy start");}});});});});
  t.eq(wrong.slice(0,8),[],"the end of "+seen+" paths: the food, the week and the coach agree, and are safe ("+wrong.length+" wrong)");
  t.ok(["age","preg","birth","lost","light","sugar","older","free"].every(function(k){return cuts[k]>0;}),"every reason to hold the food was met: "+JSON.stringify(cuts));
  /* ---- later on: what changes after the assessment, and must not open a cut (4.77) ---- */
  var one=function(o,body,more){var db=normalize(JSON.parse(JSON.stringify(DEF)));db.onboarded=true;setS(db);
    Object.assign(S.profile,{sex:"f",age:30,height:165,weight:60,goal:"lose",level:"some",asked:"both",days:3,mins:45,activity:1.4,limits:[],focus:[],health:[],conds:[],assessedAt:today()},o);
    S.body=body||[{date:today(),weight:S.profile.weight}];Object.assign(S,more||{});Object.assign(S.goals,macroTargets());buildPlan();return checkPlansAll().map(function(x){return x.id;});};
  one({goal:"maintain",conds:["pregnancy_late"],preg:{ok:1},weight:72});var need=tdee();
  one({goal:"maintain",conds:["pregnancy_late"],preg:{ok:1},weight:72},null,{energy:{kcal:1800,at:today()}});
  t.eq([tdee(),leastKcal()>=need],[need,true],"pregnant, and the log 'measured' less because she is gaining: her food stays");
  one({age:30,weight:72,goal:"maintain"},null,{energy:{kcal:1700,at:today()}});t.eq(tdee(),1700,"anyone else: what the log measured is used");
  var ids=one({weight:55},[{date:back(60),weight:55},{date:today(),weight:49}]);
  t.eq([S.profile.weight,whyNoCut(who())],[55,"light"],"light by today's weight, not the assessment's");
  t.ok(ids.indexOf("no-cut")<0&&Math.abs(S.goals.kcal-tdee())<11,"and her food holds");
  ids=one({goal:"maintain",conds:["pregnancy_late"],preg:{ok:1},weight:70,goalW:62});t.ok(ids.indexOf("goal-way")<0,"pregnant with an old goal weight: never told to set a goal to lose");
  ids=one({sex:"m",age:50,height:175,weight:95,conds:["diabetes"]});t.ok(ids.indexOf("ask-medicine")>=0,"diabetes ticked before the question was there: asked now");
  ids=one({sex:"m",age:50,height:175,weight:95,conds:["diabetes"],medi:{sugar:"0"}});t.ok(ids.indexOf("ask-medicine")<0,"answered: not asked again");
  ids=one({age:64,weight:70});t.ok(ids.indexOf("ask-older")>=0,"over sixty from before: asked too");
  var fell=[{date:back(150),weight:90},{date:back(80),weight:85},{date:today(),weight:80}],sy={chair:"1",fall:"0",lost:"0"};
  ids=one({sex:"m",age:62,height:175,weight:80,goal:"maintain",steady:Object.assign({at:back(170)},sy)},fell);t.ok(ids.indexOf("weight-lost")>=0,"weight down since the answer: asked about");
  ids=one({sex:"m",age:62,height:175,weight:80,goal:"maintain",steady:Object.assign({at:today()},sy)},fell);t.ok(ids.indexOf("weight-lost")<0,"it was meant, they said: left alone");
  setS(keep);}

export {run};
