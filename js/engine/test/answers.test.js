import {allowed, AVOID_OPTS} from "../mealplan.js";
import {avoids, BUILT, generatePlan, limitsOf, standIn, usable} from "../plan.js";
import {isActivity} from "../../data/activities.js";
import {LIB, libFind} from "../../data/exercises.js";
import {recoverOf, statusOf} from "../../coach/landmarks.js";
import {S} from "../../state.js";

/* The assessment's answers, followed (3.88, owner 22 Dec: "whatever info is in the assessment
   is accurately executed"). */
function run(t){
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
  S.profile=keep.profile;S.gear=keep.gear;S.skip=keep.skip;
}
export {run};
