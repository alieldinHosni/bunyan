/* The famous names (js/data/exercises.js ALSO) and the exercises waiting for their photos
   (tools/exercises-waiting.json), 28 Dec: as good as those already in, before they are. */
import {EXDB, LIB, alsoNames, exShort, fillLib, setAlso, shownAs, isUnilateral, kindOf} from "../../data/exercises.js";
import {ALSO} from "../../data/exalso.js";
import {ITEMS} from "../../data/gearart.js";
import {movementOf} from "../../data/movement.js";
import {avoids, needsBar} from "../plan.js";
import {found, matchExercise, nameFit} from "../exmatch.js";
function run(t){
  setAlso(ALSO);var also=alsoNames(),stray=Object.keys(also).filter(function(n){return !EXDB[n]&&!LIB.some(function(l){return l[0]===n;});});
  t.eq(stray,[],"every famous name leads to an exercise there is");
  var first=function(q){return LIB.map(function(l){return [l[0],nameFit(q,l[0],l[0])];}).filter(function(x){return found(q,x[0]+" "+(also[x[0]]||"").replace(/;/g,", "));}).sort(function(a,b){return b[1]-a[1];}).map(function(x){return x[0];})[0];};
  [["diamond pushups","Push-Ups - Close Triceps Position"],["Donkey Kicks","Glute Kickback"],["yates row","Reverse Grip Bent-Over Rows"],["skull crushers","EZ-Bar Skullcrusher"],["squat","Barbell Squat"],
    ["pull ups","Pullups"],["toes to bar","Hanging Pike"],["ab wheel","Ab Roller"],["منشار","One-Arm Dumbbell Row"],["شاكوش","Hammer Curls"],["قطنية","Hyperextensions (Back Extensions)"]].forEach(function(x){t.eq(first(x[0]),x[1],"searched by its famous name: "+x[0]);});
  t.eq([found("rdl","Front Cone Hops (or hurdle hops)"),found("push-ups","Pushups"),found("الصدر","تجميع صدر")],[false,true,true],"rdl is not in hurdle; one word however written; with ال or without");
  t.eq(["seal row","v-ups","sumo squat"].map(function(q){return matchExercise(q).name;}),["Lying Cambered Barbell Row","Jackknife Sit-Up","Plie Dumbbell Squat"],"the chat and a pasted program know them too");

  /* On a card (5.03): no two the same, and what an entry leaves out is put back. */
  var card={};Object.keys(EXDB).forEach(function(n){var k=(shownAs(n)||exShort(n)).toLowerCase().replace(/s$/,"");(card[k]=card[k]||[]).push(n);});
  t.eq(Object.keys(card).filter(function(k){return card[k].length>1;}),[],"no two cards say the same name");
  t.eq(fillLib({"Knee/Hip Raise (Bent)":{m:"Core",e:"Machine"}})["Knee/Hip Raise (Bent)"],{m:"Core",e:"Machine",i:"KneeHip_Raise_Bent",x:[],c:0,d:"Beginner",p:"Pull"},"what is left out of exercises.json");
  t.eq([matchExercise("side plank").name,matchExercise("plate-loaded row").name,matchExercise("captain's chair knee raise").name],["Side Bridge","Leverage Iso Row","Knee/Hip Raise On Parallel Bars"],"a shown name is understood");
  var W=globalThis.EXERCISES_WAITING||{},N=Object.keys(W),kit=ITEMS.map(function(x){return x[0];}),bad=[],ar={},ids={};
  var MUS="Chest Back Shoulders Biceps Triceps Forearms Quads Hamstrings Glutes Adductors Calves Core Neck".split(" ");
  Object.keys(EXDB).forEach(function(n){ids[EXDB[n].i.toLowerCase()]=1;});
  N.forEach(function(n){var v=W[n],no=function(w){bad.push(n+": "+w);};
    if(EXDB[n]||ids[v.i.toLowerCase()])no("there already");ids[v.i.toLowerCase()]=1;
    if(matchExercise(n).name&&also[matchExercise(n).name]&&also[matchExercise(n).name].toLowerCase().split(";").indexOf(n.toLowerCase())>=0&&n!=="Lying Leg Raise"&&n!=="Sissy Squat")no("another name for "+matchExercise(n).name);
    if(MUS.indexOf(v.m)<0||v.x.some(function(m){return MUS.indexOf(m)<0||m===v.m;}))no("muscles");
    if(v.k!=="-"&&v.k.split(/[ /]/).some(function(k){return kit.indexOf(k)<0;}))no("kit "+v.k);
    if(v.e==="Bodyweight"&&v.k!=="-"&&!v.bar)no("needs "+v.k+" and does not say so");
    if(v.h.length!==3||v.H.length!==3||v.H.some(function(s){return /[A-Za-z]{2}/.test(s)||!/[.؟]$/.test(s);}))no("steps");
    if(!v.ar||/[A-Za-z]/.test(v.ar)||ar[v.ar])no("Arabic name");ar[v.ar]=1;
    if(!movementOf(n,v.m,v.p))no("no movement");if(card[n.toLowerCase().replace(/s$/,"")])no("a card says that already");});
  t.eq(bad,[],N.length+" waiting: names, muscles, kit, steps and Arabic");
  /* Let in for a moment, as their photo will: who is kept from what does not hang on a word in the name. */
  var had=N.filter(function(n){if(EXDB[n])return false;EXDB[n]=W[n];return true;}),is=function(lim,l){return l.filter(function(n){return W[n]&&!avoids(n,[lim]);});};
  t.eq([is("knee",["Shrimp Squat","Duck Walk","Hindu Squat"]),is("shoulder",["Larsen Press","Lu Raise","Crow Pose"]),is("back",["Reeves Deadlift","Pin Squat"]),is("bones",["Dragon Flag","Devil's Press"]),
    is("floor",["Clamshell","Happy Baby Stretch"]),is("strain",["Man Maker","Front Lever"]),is("easy",["Shrimp Squat","Human Flag"]),is("own",["Rack Chins","Bear Crawl"])],[[],[],[],[],[],[],[],[]],"kept from those it does not suit");
  if(W["Towel Scrunch"])t.eq([avoids("Towel Scrunch",["bones","strain","floor"]),avoids("Sit-to-Stand",["knee","easy","fell","own"]),avoids("Wall Push-Up",["easy","own","strain"])],[false,false,false],"a toe curl is no crunch; standing up from a chair and a push-up on a wall are for everyone");
  if(W["Front Lever"])t.eq([kindOf("Front Lever"),kindOf("Side Plank Hip Dip"),isUnilateral("Clamshell"),needsBar("Rack Chins"),needsBar("Clamshell")],["timed","strength",true,true,false],"timed or counted, a side at a time, a bar needed");
  had.forEach(function(n){delete EXDB[n];});}
export {run};
