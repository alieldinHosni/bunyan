import {allowed, AVOID_OPTS, similarFoods} from "../mealplan.js";
import {avoids, BUILT, generatePlan, limitsOf, standIn, usable} from "../plan.js";
import {isActivity} from "../../data/activities.js";
import {EXDB, isCompound, LIB, libFind, movementOfEx} from "../../data/exercises.js";
import {recoverOf, statusOf} from "../../coach/landmarks.js";
import {S} from "../../state.js";
import {macroTargetsOf} from "../body.js";

/* The assessment's answers, followed (3.88, owner 22 Dec: "whatever info is in the assessment
   is accurately executed"). */
function run(t){
  /* A food of their own, named in Arabic (4.76): read for what it says, and not put forward for what it does not. */
  t.eq([["عجة بالبيض","eggs"],["مكرونة بالبشاميل","dairy"],["مكرونة بالبشاميل","gluten"],["سمك مشوي","fish"],["جمبري","shellfish"],["رز بالمكسرات","nuts"],["حلاوة طحينية","sesame"]].filter(function(x){return allowed({id:"my_"+x[0],n:x[0],cat:"My Foods"},{avoid:[x[1]]});}),[],"an allergy is read in Arabic too");
  t.ok(allowed({id:"my_r",n:"موز",cat:"My Foods"},{avoid:["nuts","eggs"]}),"a banana is not a nut");
  var mine=[{id:"my_x",n:"أكلة ماما",cat:"My Foods",per:100,kcal:154,p:11,c:1,f:12}],it={fid:"omelette",kcal:300,p:22,c:1,f:24};
  t.eq([similarFoods(it,{avoid:["eggs"],mine:mine},3).length,similarFoods(it,{avoid:[],mine:mine},3).filter(function(x){return x.food.id==="my_x";}).length],[0,1],"what is in it is not known: not offered to someone who leaves something out");
  /* What a dish holds, for an allergy or a diet: by the dish, not its id. */
  var no=function(id,k){return !allowed({id:id,cat:""},{avoid:[k]});},diet=function(id,d){return allowed({id:id,cat:""},{diet:d});};
  t.eq([["shakshuka","eggs"],["mayonnaise","eggs"],["ayran","dairy"],["butter","dairy"],["harees","gluten"],["fattoush","gluten"],["tabbouleh","gluten"],["hummus_dip","sesame"],["baba_ganoush","sesame"],["tameya","sesame"],["tempeh","soy"],["granola","nuts"],["kabsa","poultry"],["mince_cooked","redmeat"],["calamari","fish"]]
    .filter(function(x){return !no(x[0],x[1]);}),[],"an allergy or a food left out catches the dishes that hold it");
  t.eq(["ayran","harees","maqluba","grilled_platter","shakshuka","honey","butter"].filter(function(id){return diet(id,"vegan");}),[],"none of these for a vegan");
  t.eq(["soy_milk","almond_milk","tofu_firm","lentils","salata_baladi"].filter(function(id){return !diet(id,"vegan");}),[],"and these are");
  t.eq([no("salata_baladi","gluten"),no("mandi","redmeat"),no("duck_egg","poultry")],[false,false,false],"nothing ruled out by the accident of its name");
  t.eq(AVOID_OPTS[0][1].concat(AVOID_OPTS[1][1]).length,14,"fourteen kinds to leave out");

  /* Lifts left out: never in a plan, whichever split; the days given are the days had. */
  var keep={profile:S.profile,gear:S.gear,skip:S.skip},bad=[],days=[],over=[];
  var sq=LIB.filter(function(l){return /squat/i.test(l[0]);}).map(function(l){return l[0];}),fam=["Barbell Bench Press - Medium Grip","Dumbbell Flyes","Cable Crossover","Dumbbell Bench Press","Pushups","Seated Cable Rows","Side Lateral Raise","Romanian Deadlift","Leg Extensions","Seated Leg Curl","Freehand Jump Squat","Plyo Push-up"];
  [[sq,null],[fam,null],[sq.concat(fam),["Bodyweight","Dumbbell"]]].forEach(function(c){["gain","athletic","mobility","lose"].forEach(function(goal){[[3,[]],[4,[]],[3,[3,4,5]],[2,[1,4]]].forEach(function(w){
    S.skip=c[0];S.gear=c[1];S.profile=Object.assign({},keep.profile,{goal:goal,goals2:[],level:"some",days:w[0],wd:w[1],mins:60,limits:[],focus:[],health:[],conds:[],sleep:7.5,stress:"normal",cardio:{mode:"none"}});
    [BUILT,"ul","fb","ppl"].forEach(function(id){var pl=generatePlan(id),L=pl.days.filter(function(d){return d.ex.some(function(e){return !isActivity(e.name);});});
      pl.days.forEach(function(d){d.ex.forEach(function(e){if(c[0].indexOf(e.name)>=0)bad.push(id+" "+goal+" "+e.name);});});
      var got=[].concat.apply([],L.map(function(d){return d.wd||[];})).map(Number).sort();
      if(got.length!==w[0]||(w[1].length&&got.join()!==w[1].join()))days.push(id+" "+goal+" "+w[0]+"/"+w[1].join("")+" got "+got.join(""));});});});});
  t.eq(bad.slice(0,5),[],"a lift left out is in no plan: built, or any ready-made split");
  t.eq(days.slice(0,5),[],"the number of days, and the days fixed, in every split");
  S.skip=["Dumbbell Bench Press"];S.gear=null;S.profile=Object.assign({},keep.profile,{limits:[]});
  var to=standIn("Barbell Bench Press - Medium Grip",null,limitsOf(S.profile),{});
  t.eq([to!=="Dumbbell Bench Press",!!libFind(to),avoids("Dumbbell Bench Press",limitsOf(S.profile)),usable(to,null)],[true,true,true,true],"nor offered as a stand-in");
  /* A health question ticked: no jumps, from a template either. */
  S.skip=[];S.profile=Object.assign({},keep.profile,{goal:"lose",goals2:[],level:"some",days:3,wd:[],mins:60,limits:[],focus:[],health:["heart"]});
  t.eq(generatePlan("bw").days.some(function(d){return d.ex.some(function(e){return /jump|plyo|hop/i.test(e.name);});}),false,"a health question ticked: no jumps from a ready-made split");
  /* Every answer moves the week it is asked for: none is asked for nothing. */
  var base={goal:"gain",goals2:[],level:"experienced",days:4,wd:[],mins:60,limits:[],focus:[],health:[],conds:[],sleep:8,stress:"normal",lapse:"steady",back:0,cardio:{mode:"none"}};
  var week=function(o){S.profile=Object.assign({},keep.profile,base,o);return JSON.stringify(generatePlan(BUILT).days.map(function(d){return [d.wd,d.ex.map(function(e){return [e.name,e.sets,e.lo,e.hi,e.rest,e.rir];})];}));},w0=week({});
  t.eq([["goal",{goal:"strength"}],["second goal",{goals2:["mobility"]}],["level",{level:"new"}],["off for months",{lapse:"off",back:1}],["on and off",{lapse:"patchy",back:1}],["days",{days:3}],["fixed days",{wd:[1,2,5,6]}],["minutes",{mins:30}],["cardio",{cardio:{mode:"after",name:"Walking"}}],["bring up",{focus:["Shoulders"]}],["a sore back",{limits:["back"]}],["health",{health:["heart"]}],["condition",{conds:["osteoporosis"]}],["short sleep",{sleep:5}],["six to seven hours",{sleep:6.5}],["high stress",{stress:"high"}],["low stress",{stress:"low"}]]
    .filter(function(x){return week(x[1])===w0;}).map(function(x){return x[0];}),[],"every training answer changes the week");
  t.eq(JSON.parse(week({health:["heart"],goal:"strength"})).every(function(d){return d[1].every(function(e){return isActivity(e[0])||e[5]==null||e[5]>=4&&e[2]>=8;});}),true,"a health question ticked: every set stops four reps short, nothing heavy, whatever the goal");
  t.eq([statusOf({level:"advanced",lapse:"off",back:1}),statusOf({level:"advanced",lapse:"off",back:0}),recoverOf({sleep:6.5}),recoverOf({stress:"high",sleep:8})],["experienced","advanced",-0.5,-1],"the status they train at: lower while coming back, their own again after");
  /* A sore shoulder (owner, 24 Dec): by what the lift asks of it, not by a few names. */
  var sore=["shoulder"],off=function(n){return avoids(n,sore);};
  t.eq(["Barbell Bench Press - Medium Grip","Wide-Grip Barbell Bench Press","Barbell Incline Bench Press - Medium Grip","Smith Machine Bench Press","Dumbbell Bench Press","Incline Dumbbell Press","Dumbbell Flyes","Butterfly","Cable Crossover","Pec Deck Fly","Straight-Arm Dumbbell Pullover",
    "Dumbbell Shoulder Press","Arnold Dumbbell Press","Machine Shoulder (Military) Press","Seated Dumbbell Press","Standing Palms-In Dumbbell Press","Parallel Bar Dip","Machine Triceps Dip","Upright Barbell Row","Decline Push-Up","Plyo Push-up","Push Up to Side Plank","Clean and Jerk"].filter(function(n){return !libFind(n)||!off(n);}),[],"a sore shoulder: no overhead press, dip, flye or wide press");
  t.eq(["Dumbbell Bench Press with Neutral Grip","Hammer Grip Incline DB Bench Press","Dumbbell Floor Press","Machine Chest Press","Cable Chest Press","Close-Grip Barbell Bench Press","Pushups","Incline Push-Up","Reverse Flyes","Face Pull","Side Lateral Raise","External Rotation","Seated Cable Rows","Wide-Grip Lat Pulldown","Barbell Squat","Leg Press"].filter(off),[],"and what is easier on it stays");
  var hurt=[],empty=[];[null,["Bodyweight","Dumbbell"],["Bodyweight"]].forEach(function(g){[30,45,60].forEach(function(m){[3,4,5].forEach(function(n){["gain","strength","lose"].forEach(function(goal){
    S.gear=g;S.skip=[];S.profile=Object.assign({},keep.profile,base,{level:"some",limits:sore,days:n,mins:m,goal:goal});
    [BUILT,"ul","fb","ppl"].forEach(function(id){var ch=0;generatePlan(id).days.forEach(function(d){d.ex.forEach(function(e){if(off(e.name))hurt.push(id+" "+e.name);
      if(id===BUILT&&movementOfEx(e.name)==="hpush"&&e.sets>3+(goal==="strength"?2:0))hurt.push(id+" "+goal+" "+m+" "+e.name+" "+e.sets+" sets");if((libFind(e.name)||[])[1]==="Chest")ch++;});});if(!ch)empty.push([id,m,n,goal,g&&g.length].join(" "));});});});});});
  t.eq(hurt.slice(0,5),[],"a sore shoulder's plan, any split, kit and time: none of them, and no press topped up past its sets");
  t.eq(empty.slice(0,5),[],"and the chest is still trained");
  /* The exercises are chosen for the person (owner, 26 Dec: "different exercises might be added for
     different people"), each rule from the knowledge base (engine/build.js suit). */
  S.gear=null;S.skip=[];
  var B2=Object.assign({},base,{sex:"m",age:28,level:"some",faults:[],job:"some"}),
    list=function(o,g){S.gear=g||null;S.profile=Object.assign({},keep.profile,B2,o);return generatePlan(BUILT);},
    names=function(pl){var o={};pl.days.forEach(function(d){d.ex.forEach(function(e){if(!isActivity(e.name))o[e.name]=1;});});return Object.keys(o);},
    kit=function(n){return (EXDB[n]||{}).e;},ref=names(list({})),
    fresh=function(o,g){return names(list(o,g)).filter(function(n){return ref.indexOf(n)<0;}).length;},
    heavyBar=function(n){return kit(n)==="Barbell"&&isCompound(n);},onOne=function(n){return /lunge|split squat|step-?up/i.test(n);};
  t.eq([["fat loss",{goal:"lose"}],["strength",{goal:"strength"}],["endurance",{goal:"endurance"}],["mobility",{goal:"mobility"}],["first year",{level:"new"}],["70",{age:70}],["16",{age:16}],["higher body weight",{conds:["obesity"]}]]
    .filter(function(x){return fresh(x[1])<2;}).map(function(x){return x[0];}),[],"each of these gets exercises of its own, not the same list with other sets");
  t.eq([names(list({level:"new"})).filter(heavyBar),names(list({age:70})).filter(function(n){return heavyBar(n)||onOne(n);})],[[],[]],"no barbell lift to learn in the first year; at 70 neither that nor a lift balanced on one leg");
  t.ok(names(list({age:70})).filter(function(n){return kit(n)==="Machine"||/seated/i.test(n);}).length>=6,"at 70, seated and machine work first (guard against falls)");
  var st=list({goal:"strength",level:"experienced"}),lead=st.days.map(function(d){return d.ex[0].name;});
  t.ok(names(st).indexOf("Barbell Deadlift")>=0&&names(st).indexOf("Barbell Squat")>=0&&names(st).indexOf("Barbell Bench Press - Medium Grip")>=0,"a strength plan squats, benches and deadlifts");
  t.ok(lead.every(function(n){return kit(n)==="Barbell";}),"and each of its days leads with a barbell lift: "+lead.join(", "));
  t.ok(names(list({faults:["ohsa_knees_in"]})).some(function(n){return movementOfEx(n)==="hip";}),"knees that cave in: the outer hip is trained");
  t.eq(JSON.stringify(list({sex:"f"}).days.map(function(d){return d.ex.map(function(e){return e.name;});})),JSON.stringify(list({}).days.map(function(d){return d.ex.map(function(e){return e.name;});})),"sex alone changes no exercise (the book finds the same methods work for both)");
  /* Supersets where time is short: opposing muscles, the main lift never, equal rounds. */
  var OPP={Chest:"Back",Back:"Chest",Quads:"Hamstrings",Hamstrings:"Quads",Biceps:"Triceps",Triceps:"Biceps"},wrong=[],pairs=0;
  [30,45].forEach(function(m){["gain","lose","recomp","maintain"].forEach(function(goal){[3,4,5].forEach(function(n){[null,["Bodyweight","Dumbbell"]].forEach(function(g){
    list({mins:m,goal:goal,days:n},g).days.forEach(function(d){
      if(d.ex[0]&&d.ex[0].grp)wrong.push("main "+d.ex[0].name);
      d.ex.forEach(function(e,i){if(!e.grp)return;var G=d.ex.filter(function(x){return x.grp===e.grp;}),nx=d.ex[i+1];
        if(G.length!==2)wrong.push("not two "+e.name);
        if(G[0]!==e)return;pairs++;
        if(nx!==G[1]||G[0].sets!==G[1].sets)wrong.push("apart or uneven "+e.name);
        var a=(libFind(G[0].name)||[])[1],b=(libFind(G[1].name)||[])[1];
        if(m>30&&OPP[a]!==b)wrong.push(a+"/"+b);});});});});});});
  t.ok(pairs>10,"short sessions pair lifts: "+pairs);t.eq(wrong.slice(0,5),[],"opposite muscles, next to each other, as many sets of both, never the main lift");
  t.eq([{mins:45,level:"new"},{mins:45,age:70},{mins:45,conds:["hypertension"]},{mins:60},{mins:45,goal:"strength"}].filter(function(o){return list(o).days.some(function(d){return d.ex.some(function(e){return e.grp;});});}).length,0,"none in the first year, with a health condition, at 65 and over, for strength, or with time enough");
  /* Nobody pregnant or still growing is put on a cut. */
  var W=[{date:"2026-12-01",weight:70}],eat=function(o){var q=Object.assign({sex:"f",age:28,height:168,weight:70,activity:1.4,conds:[]},o);return macroTargetsOf(q,W,null);};
  t.eq([eat({goal:"lose",conds:["pregnancy_late"]}).kcal,eat({goal:"recomp",conds:["pregnancy_early"]}).kcal,eat({goal:"lose",age:16}).kcal],[eat({goal:"maintain"}).kcal+300,eat({goal:"maintain"}).kcal,eat({goal:"maintain",age:16}).kcal],"pregnant or under 18: what they burn, whatever the goal; past the first months the book's 300 a day on top");
  t.ok(eat({goal:"lose"}).kcal<eat({goal:"maintain"}).kcal-300,"anyone else's cut is as it was");
  S.profile=keep.profile;S.gear=keep.gear;S.skip=keep.skip;
}
export {run};
