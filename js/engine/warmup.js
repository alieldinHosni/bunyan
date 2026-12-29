/* Bunyan — the warm-up before a session and the cool-down after it
   Both are built from what the day trains: the movements its lifts make (a press
   to the front or overhead, a row or a pull-down, a squat, a lunge, a hinge) and
   the muscles they work. Each exercise counts its sets toward its movement and its
   main muscle, and half of them toward the muscles it also works; the first lifts
   of the day count for more, since they are done fresh and heaviest. A bench day
   and an overhead day are both "upper body", but they do not warm up the same way
   (owner, 28 Oct: "the same warm-up in every session").

   The textbook (js/knowledge/phases.js, 21): a dynamic warm-up of 3 to 10 moving
   stretches specific to the session; at the end, static stretches of the muscles
   worked, 30 s each.

   Before:  raise the pulse for a few minutes, take the joints the session will
            load through their range with moving drills, then ramp up to the first
            heavy lift in a few lighter sets.
   After:   hold a stretch for each of the muscles worked.
   Static holds come at the end, not the start: a long hold just before lifting
   can take a little off strength for a while, and moving drills warm up as well
   without that cost.

   A gentle day (a walk, yoga) needs neither. A day whose plan already opens with
   its own mobility work keeps it, and is only given the pulse raiser and the
   ramp-up sets. Nothing here is logged, and all of it can be skipped. */
import {EXDB, exRec, isCompound, loadable, muscleOf, patternOf, secondaryOf} from "../data/exercises.js";
import {actInfo, isActivity} from "../data/activities.js";
import {meets, needsOf} from "../data/gearart.js";
import {S, travelGear} from "../state.js";
import {num, today} from "../util.js";
import {birthDays} from "../data/goals.js";
import {addDaysISO} from "./dayplan.js";
import {barKg, inDeload, recommend} from "./formulas.js";
import {avoids, limitsOf} from "./plan.js";
import {birthStage, rulesFor} from "./conditions.js";
import {correctiveFor} from "./corrective.js";

/* name, stage, dose. Stages run in order: open up the joints, wake the muscles
   that steady them, move through the patterns, then a few quick contacts on a day
   that will jump or sprint. Doses are reps (n), each side (side) or seconds (sec). */
var DRILL={
  wgs:   ["World's Greatest Stretch",1,{n:4,side:1}],
  thor:  ["Thoracic Rotation",1,{n:8,side:1}],
  ankle: ["Knee-to-Wall Ankle Mobilisation",1,{n:10,side:1}],
  ankC:  ["Ankle Circles",1,{n:10,side:1}],
  upB:   ["Upper Back Stretch",1,{n:8}],
  pelT:  ["Standing Pelvic Tilt",1,{n:10}],
  circ:  ["Arm Circles",1,{n:10}],
  shC:   ["Shoulder Circles",1,{n:10}],
  elbC:  ["Elbow Circles",1,{n:10}],
  wrist: ["Wrist Circles",1,{n:10}],
  hipC:  ["Standing Hip Circles",1,{n:8,side:1}],
  cat:   ["Cat Stretch",1,{n:8}],
  pass:  ["Shoulder Pass-Through",1,{n:10}],
  spider:["Spiderman Lunge",1,{n:5,side:1}],
  scapPU:["Scapular Push-Up",2,{n:10}],
  scapPL:["Scapular Pull-Up",2,{n:8}],
  apart: ["Band Pull Apart",2,{n:15}],
  bridge:["Glute Bridge Hold",2,{sec:20}],
  bug:   ["Dead Bug",2,{n:6,side:1}],
  bird:  ["Bird Dog",2,{n:6,side:1}],
  extR:  ["External Rotation with Band",2,{n:12,side:1}],
  monst: ["Monster Walk",2,{n:10,side:1}],
  slBal: ["Single-Leg Balance",2,{sec:20,side:1}],
  incPU: ["Incline Push-Up",3,{n:8}],
  carioca:["Carioca Quick Step",4,{sec:20}],
  skip:  ["Fast Skipping",4,{sec:20}],
  accel: ["Linear Acceleration Wall Drill",4,{n:10}],
  sman:  ["Superman",2,{n:10}],
  dynCh: ["Dynamic Chest Stretch",3,{n:10}],
  dynBk: ["Dynamic Back Stretch",3,{n:10}],
  swingF:["Front-to-Back Leg Swings",3,{n:10,side:1}],
  swingS:["Side-to-Side Leg Swings",3,{n:10,side:1}],
  hug:   ["Walking Knee Hug",3,{n:6,side:1}],
  quad:  ["Walking Quad Pull",3,{n:6,side:1}],
  lat:   ["Lateral Lunge",3,{n:6,side:1}],
  groin: ["Groiners",3,{n:6,side:1}],
  squat: ["Bodyweight Squat",3,{n:10}],
  bandGM:["Band Good Morning",3,{n:10}],
  swing: ["Arm Swings",3,{n:15}],
  inch:  ["Inchworm",3,{n:5}],
  knees: ["High Knees",4,{sec:20}],
  pogo:  ["Pogo Hops",4,{n:15}]
};
/* The drills for each movement, the most specific first. The first two are the movement's own; the ones after
   stand in for them when a sore joint, the kit or a move they always skip rules one out, and take turns with each
   other from one session to the next. */
var DRILLS_FOR={
  hpush:["scapPU","dynCh","incPU","apart","swing"],
  vpush:["circ","pass","shC","extR"],
  raise:["shC","circ","apart"],
  hpull:["apart","thor","dynBk","cat"],
  vpull:["scapPL","swing","dynBk","thor"],
  arms: ["wrist","elbC","swing"],
  squat:["squat","ankle","hipC","quad","spider"],
  lunge:["hug","lat","hipC","spider"],
  hinge:["swingF","bridge","bandGM","inch","bird"],
  glute:["bridge","hipC","monst"],
  hams: ["swingF","bridge","inch"],
  adduct:["swingS","lat","hipC"],
  calves:["ankle","hug","ankC"],
  core: ["bug","bird","cat","pelT"]
};
/* What must not be given to whom. "jump" leaves the ground; "floor" lies down; then the sore joints. Named by drill or by
   stretch, since the plan's own list (plan.js AVOID) knows lifts, not these. Our judgement, on the cautious side; the
   conditions are the book's (js/knowledge/conditions.js). */
var NOT={
  jump:/^(High Knees|Pogo Hops|Fast Skipping|Carioca Quick Step|Groiners|Linear Acceleration Wall Drill)$/,
  floor:/^(Figure-Four Stretch|Cobra Stretch|Hamstring Stretch|Thoracic Rotation|Glute Bridge Hold|Dead Bug|Superman|Pigeon Stretch|One Knee To Chest|Child's Pose|Bird Dog|Inchworm)$/,
  knee:/^(High Knees|Pogo Hops|Fast Skipping|Carioca Quick Step|Groiners|Spiderman Lunge|Walking Quad Pull|Lateral Lunge|World's Greatest Stretch|Kneeling Hip Flexor|Pigeon Stretch|Standing Quad Stretch|Child's Pose)$/,
  shoulder:/^(Shoulder Pass-Through|Arm Swings|Dynamic Chest Stretch|Scapular Pull-Up|Overhead Lat Stretch|Triceps Stretch|Overhead Triceps|Seated Front Deltoid|Inchworm|World's Greatest Stretch|Child's Pose|Upward Stretch)$/,
  back:/^(Inchworm|Superman|Cobra Stretch|Standing Toe Touches|Band Good Morning|Dynamic Back Stretch|Seated Floor Hamstring Stretch|World's Greatest Stretch|Groiners|Middle Back Stretch)$/,
  wrist:/^(Scapular Push-Up|Incline Push-Up|Inchworm|Bird Dog|Cat Stretch|World's Greatest Stretch|Spiderman Lunge|Groiners|Cobra Stretch|Kneeling Forearm Stretch)$/,
  ankle:/^(High Knees|Pogo Hops|Fast Skipping|Carioca Quick Step|Groiners|Linear Acceleration Wall Drill|Single-Leg Balance)$/,
  hip:/^(Pigeon Stretch|World's Greatest Stretch|Lateral Lunge|Spiderman Lunge|Groiners|Carioca Quick Step|Side-to-Side Leg Swings|Butterfly Stretch)$/,
  neck:/^(Chin To Chest Stretch|Side Neck Stretch|Behind Head Chest Stretch)$/,
  elbow:/^(Kneeling Forearm Stretch|Triceps Stretch|Tricep Side Stretch|Elbow Circles|Incline Push-Up)$/,
  /* Bending or twisting the spine to its end, with thin bones. */
  spine:/^(Standing Toe Touches|Middle Back Stretch|Cat Stretch|Dynamic Back Stretch|Cobra Stretch|Superman|Inchworm|Thoracic Rotation|Seated Floor Hamstring Stretch)$/,
  /* The head below the heart, or a floor to get up from quickly, with high blood pressure. */
  headlow:/^(Inchworm|Standing Toe Touches|Child's Pose|Cobra Stretch|Superman)$/,
  roll:/-SMR$/};
/* A joint that is sore and used today is prepared first, by what is kind to it. */
var CARE={knee:["bridge","ankC","hipC"],shoulder:["extR","shC"],back:["bird","hipC","pelT"],wrist:["wrist"],ankle:["ankC","ankle"],hip:["hipC"],elbow:["wrist"],neck:["shC"]};
var JOINT_IN={knee:["squat","lunge","calves","run"],shoulder:["hpush","vpush","raise","vpull","hpull"],back:["hinge","squat","hpull","run"],wrist:["hpush","vpush","arms"],ankle:["squat","lunge","calves","run"],hip:["squat","lunge","hinge","glute","adduct","run"],elbow:["arms","hpush","vpush"],neck:["vpush","raise"]};

/* ---- activities, each by what it is (owner, 26 Dec: "different for different types of training and activities") ----
   pulse: how it is raised (views/warmup.js PULSE); min: for how long; drills in order; build: the activity itself, easy
   first, which is what the lighter sets are to a lift; down: minutes of slowing down; after: what is held. */
var ACT_PLAN={
  run:   {pulse:"run",min:6,drills:["ankC","swingF","hug"],build:["Easy first kilometre",3,"Start slower than you want to. Speed up only when your breathing has settled."],down:5,after:["Calves","Soleus","HipFlexor"]},
  sprint:{pulse:"jog",min:8,drills:["swingF","hug","accel","knees"],build:["Building strides",4,"Three or four runs of 60 to 80 metres, each faster than the last, walking back between them."],down:6,after:["Calves","Hamstrings","HipFlexor","Quads"]},
  bike:  {pulse:"spin",min:6,drills:["hipC","hug"],build:["Short pick-ups",2,"Two or three times 20 seconds faster, with a minute easy after each."],down:5,after:["HipFlexor","Quads","Glutes","Chest"]},
  swim:  {pulse:"swim",min:5,drills:["circ","swing","extR","scapPU"],build:["Building lengths",3,"Four short lengths, each a little faster, resting at the wall."],down:5,after:["Lats","Chest","Shoulders"]},
  row:   {pulse:"rowEasy",min:5,drills:["hipC","squat","dynBk"],build:["Firm strokes",2,"Three times ten firm strokes, rowing easy in between."],down:5,after:["UpperBack","Lats","Hamstrings","Glutes"]},
  field: {pulse:"field",min:5,drills:["hug","swingS","lat","slBal","carioca","skip"],build:["Runs, then the ball",5,"Three or four runs that build up, two of them with a sharp turn. Then passes and touches, easy to full."],down:5,after:["Adductors","Calves","Hamstrings","Quads"]},
  jumpball:{pulse:"field",min:5,drills:["circ","extR","lat","slBal","pogo"],build:["Rising jumps",3,"Three to five jumps, each a little higher. Then easy hits, the arm loose."],down:4,after:["Calves","Quads","Shoulders"]},
  swingball:{pulse:"brisk",min:4,drills:["hipC","dynBk","circ","wrist"],build:["Easy swings",3,"Five to ten swings or throws, from half effort to full."],down:3,after:["Shoulders","UpperBack","HipFlexor"]},
  racket:{pulse:"court",min:5,drills:["circ","wrist","lat","ankle","extR","carioca"],build:["Easy rallies",4,"Soft rallies first, then volleys. Then five to eight serves or overheads, each a little harder."],down:4,after:["Calves","Forearms","Shoulders","Adductors"]},
  table: {pulse:"court",min:3,drills:["circ","wrist","hipC"],build:["Easy rallies",3,"Slow and long first, then faster."],down:0,after:["Forearms","Shoulders"]},
  fight: {pulse:"feet",min:5,drills:["shC","wrist","hipC","swingS"],build:["Shadow rounds",4,"One or two rounds on your own, from half speed to nearly full."],down:5,after:["Chest","Shoulders","HipFlexor","Adductors"]},
  hike:  {pulse:"flat",min:6,drills:["ankC","hug","squat"],build:["Easy climb",3,"Take the first slope slower than you could."],down:5,after:["Calves","Soleus","Quads"]},
  glide: {pulse:"brisk",min:5,drills:["swingS","squat","lat","slBal"],build:["One easy round",4,"The first run or lap well below your best."],down:4,after:["Quads","Adductors","Calves"]},
  climb: {pulse:"brisk",min:5,drills:["shC","wrist","scapPL","hipC","lat"],build:["Easy climbs",5,"Two or three routes far below your grade before your fingers work hard."],down:3,after:["Forearms","Lats","Chest"]},
  circuit:{pulse:"gym",min:5,drills:["squat","lat","circ","scapPU"],build:["One slow round",3,"The whole circuit once at half pace, learning the order."],down:6,after:["Quads","HipFlexor","Chest","Lats"]},
  dance: {pulse:"song",min:4,drills:["ankC","hipC","swingS"],build:["Small, then full",3,"The first moves small, then to their full size."],down:4,after:["Calves","HipFlexor","Adductors"]},
  rope:  {pulse:"march",min:4,drills:["ankC","ankle","pogo"],build:["Easy turns",2,"Three times 20 seconds of slow turns, resting between."],down:4,after:["Calves","Soleus"]}
};
/* By its name, not its icon: volleyball is a jump and an arm, golf is a swing, and neither is football. */
function actType(n){
  if(/sprint|interval/i.test(n))return "sprint";if(/rope|skipping/i.test(n))return "rope";
  if(/jog|^running|trail run/i.test(n))return "run";
  if(/elliptical|cycl|bik|spin/i.test(n))return "bike";if(/\brow/i.test(n))return "row";if(/swim/i.test(n))return "swim";
  if(/climb(?!er)/i.test(n)&&!/stair/i.test(n))return "climb";if(/hik|stair|step ?mill|climber/i.test(n))return "hike";
  if(/ski|skat|snowboard/i.test(n))return "glide";if(/volleyball/i.test(n))return "jumpball";if(/cricket|baseball|golf/i.test(n))return "swingball";
  if(/table tennis/i.test(n))return "table";if(/box|martial|judo|karate|mma|wrestl/i.test(n))return "fight";if(/hiit|crossfit|circuit/i.test(n))return "circuit";
  if(/dance|aerobic|zumba/i.test(n))return "dance";
  var a=actInfo(n)||{};if(a.ico==="ball")return "field";if(a.ico==="racket")return "racket";if(a.ico==="run")return "run";
  return a.met>=GENTLE_MET?"circuit":"";}
/* What a muscle's own work is, when the exercise does not say more. */
var MOVE_OF={Chest:"hpush",Shoulders:"raise",Triceps:"arms",Biceps:"arms",Forearms:"arms",Back:"hpull",
  Quads:"squat",Hamstrings:"hams",Glutes:"glute",Adductors:"adduct",Calves:"calves",Core:"core"};
var LOWER_MOVE={squat:1,lunge:1,hinge:1,glute:1,hams:1,adduct:1,calves:1};
var UPPER_MOVE={hpush:1,vpush:1,raise:1,hpull:1,vpull:1,arms:1};

/* Stretches for each muscle, held at the end. Where the day's movement says which
   part of a muscle took the work, that one comes first: a row ends on the middle
   back, a pull-down on the lats; a squat on the quads, a lunge on the hip flexor. */
/* The first one that suits them is used; none needs a partner. The last few keys are parts of a muscle an activity asks for. */
var STRETCH={
  Chest:["Doorway Chest Stretch","Elbows Back"],
  Shoulders:["Cross-Body Shoulder Stretch","Shoulder Stretch"],
  Triceps:["Triceps Stretch","Tricep Side Stretch"],
  Back:["Overhead Lat Stretch","Upper Back Stretch","One Arm Against Wall","Child's Pose"],
  Biceps:["Standing Biceps Stretch"],
  Forearms:["Kneeling Forearm Stretch"],
  Quads:["Standing Quad Stretch","Standing Hip Flexors"],
  Hamstrings:["Hamstring Stretch","Seated Floor Hamstring Stretch"],
  Glutes:["Figure-Four Stretch","Pigeon Stretch","One Knee To Chest"],
  Adductors:["Butterfly Stretch"],
  Calves:["Calf Stretch Hands Against Wall","Standing Soleus And Achilles Stretch"],
  Core:["Standing Lateral Stretch"],
  HipFlexor:["Kneeling Hip Flexor","Standing Hip Flexors"],Soleus:["Standing Soleus And Achilles Stretch"],
  Lats:["Overhead Lat Stretch","One Arm Against Wall"],UpperBack:["Upper Back Stretch","Middle Back Stretch"]
};
var STRETCH_FIRST={hpull:{Back:"Upper Back Stretch"},vpull:{Back:"Overhead Lat Stretch"},
  lunge:{Quads:"Kneeling Hip Flexor"},hinge:{Hamstrings:"Hamstring Stretch",Back:"Child's Pose"}};
var ONE_SIDE=/Cross-Body|Triceps? .*Stretch|Standing Quad|Hip Flexor|^Hamstring Stretch|Pigeon|Figure-Four|Calf Stretch|Soleus|Overhead Lat|One Arm|One Knee|Standing Lateral|Doorway|Middle Back/;
var LOWER={Quads:1,Hamstrings:1,Glutes:1,Adductors:1,Calves:1};

/* What a sport or a run asks of the body, by the kind of activity it is. */
var ACT_MUSCLES={
  run:["Calves","Hamstrings","Quads","Glutes"],
  bike:["Quads","Glutes","Calves"],
  hike:["Calves","Quads","Glutes"],
  ball:["Hamstrings","Adductors","Calves","Quads","Glutes"],
  racket:["Shoulders","Calves","Adductors","Core","Hamstrings"],
  fight:["Shoulders","Core","Calves","Back"],
  swim:["Shoulders","Back","Core","Chest"],
  row:["Back","Quads","Glutes","Hamstrings","Core"],
  pulse:["Quads","Glutes","Shoulders","Core","Hamstrings"]
};
/* Below this effort (a walk, yoga, golf) the activity is its own warm-up. */
var GENTLE_MET=5;
var JUMPY=/\b(jumps?|hops?|bounds?|plyo|sprints?)\b/i;

/* The gym machines come from the library under one icon; their names say more. */
function icoOf(n,a){
  if(/run|jog|treadmill|stair|step mill/i.test(n))return "run";
  if(/bik|cycl|spin/i.test(n))return "bike";
  if(/\brow/i.test(n))return "row";
  return a.ico;}
function setsOf(e){return Math.max(1,+((e.planned&&e.planned.sets)||e.sets)||3);}

/* The movement an exercise makes, from its pattern, its muscle and its name. */
function moveOf(n){
  var p=patternOf(n),m=muscleOf(n);
  if(p==="Hinge")return "hinge";
  if(p==="Squat")return /lunge|split|step|bulgarian/i.test(n)?"lunge":(m==="Glutes"?"glute":"squat");
  /* The library calls a leg curl elbow flexion too: arms only when it is an arm. */
  if(m==="Biceps"||m==="Triceps"||m==="Forearms")return "arms";
  if(m==="Chest")return "hpush";
  if(m==="Shoulders"&&p==="Push")return /raise|fly|flye/i.test(n)?"raise":"vpush";
  if(m==="Back")return /pull-?ups?|pulldown|chin|pullover|straight-arm|muscle.?up/i.test(n)?"vpull":"hpull";
  if(m==="Glutes")return /thrust|bridge|kickback|abduct/i.test(n)?"glute":"hinge";
  return MOVE_OF[m]||null;}

/* Movements and muscles in order of how much the day works them. The first lift
   counts twice, the second one and a half times. */
function workload(entries){
  var score={},moves={},jumpy=false,moving=false,k=0;
  entries.forEach(function(e){
    var n=e.name,s=setsOf(e);
    if(isActivity(n)){
      var a=actInfo(n)||{},ico=icoOf(n,a);
      if(!actType(n))return;
      moving=true;
      if(ico==="run"||ico==="ball"||ico==="racket"||ico==="pulse")jumpy=true;
      (ACT_MUSCLES[ico]||ACT_MUSCLES.pulse).forEach(function(m,i){
        var v=4-i*0.5;score[m]=(score[m]||0)+v;var mv=MOVE_OF[m];if(mv)moves[mv]=(moves[mv]||0)+v;});
      return;}
    if(patternOf(n)==="Mobility")return;
    moving=true;
    var wt=k===0?2:k===1?1.5:1;k++;
    if(JUMPY.test(n)||patternOf(n)==="Plyometric")jumpy=true;
    var m=muscleOf(n),mv=moveOf(n);
    score[m]=(score[m]||0)+s*wt;
    if(mv)moves[mv]=(moves[mv]||0)+s*wt;
    (secondaryOf(n)||[]).forEach(function(x){score[x]=(score[x]||0)+s*wt/2;});});
  var rank=function(o,keep){
    var r=Object.keys(o).filter(keep).sort(function(a,b){return o[b]-o[a];});
    /* A fifth of the top one's work is part of the day; less is a passenger. */
    var top=r.length?o[r[0]]:0;
    return r.filter(function(x){return o[x]>=top*0.2;});};
  return {ranked:rank(score,function(m){return STRETCH[m];}),moves:rank(moves,function(x){return DRILLS_FOR[x];}),
          jumpy:jumpy,moving:moving};}

function have(name,gear,kit){
  var v=EXDB&&EXDB[name];if(!v)return false;
  /* The list they chose (js/data/gearart.js): a foam roller only where there is one. */
  if(kit){var k=needsOf(name,v);if(k!==undefined)return meets(k,kit,gear,true);}
  if(!gear||!v.e||v.e==="Bodyweight"||v.e==="Other")return true;
  return gear.indexOf(v.e)>=0;}

/* Working weight → the lighter sets that lead up to it. A barbell starts with the
   empty bar; nothing is repeated, and every step is a weight that can be loaded. */
/* kind: "heavy" climbs further and ends on a single close to the weight; "light" takes one step. gentle: one easy step
   more at the bottom, for whoever is new, coming back, low today or has a sore elbow. The percentages are ours. */
function rampFor(w,barbell,bar,kind,gentle){
  var steps=kind==="heavy"&&w>=60?[[0.4,5],[0.6,3],[0.75,2],[0.88,1]]:kind==="light"?[[0.5,8]]:w>=100?[[0.4,5],[0.6,3],[0.8,2]]
           :w>=40?[[0.5,5],[0.75,3]]
           :[[0.5,8],[0.75,4]];
  if(gentle&&kind!=="heavy")steps=[[0.35,10]].concat(steps);
  var out=[],last=0;
  if(barbell&&w>bar+5){out.push({w:bar,r:10});last=bar;}
  steps.forEach(function(s){
    var x=Math.round(w*s[0]/2.5)*2.5;
    if(x<=last+2||x>=w)return;
    out.push({w:x,r:s[1]});last=x;});
  return out;}

/* entries: the session's exercises (name, planned.sets).
   ctx.work(entry): the working weight in kg for an entry, 0 when unknown.
   ctx.gear: the equipment owned, or null for a full gym.
   ctx.hold: seconds per stretch (default 30).
   ctx.limits: the limits from the assessment (plan.js limitsOf); ctx.avoid(name): true
   when a limit rules the exercise out. Where you train and what hurts pick the pulse
   raiser the same way the plan picks its conditioning (plan.js condFor): a recumbent
   bike for a back, nothing that lands hard for a knee or an ankle, the spot at home. */
function pulseHow(gear,limits,kit){
  var l=limits||[],impact=l.indexOf("knee")>=0||l.indexOf("ankle")>=0;
  var gym=!gear||!gear.length||gear.indexOf("Machine")>=0;
  /* A leg press is not a treadmill: with a list, a cardio machine is on it, and one that suits. */
  if(kit){var on=function(r){return kit.some(function(x){return r.test(x);});};gym=on(l.indexOf("back")>=0?/^(bike|recb)$/:impact?/^(bike|recb|ellip|rower)$/:/^(tread|bike|recb|ellip|rower|stair)$/);}
  /* Legs that cannot be used, or one: warmed up sitting (5.15). */
  if(l.indexOf("legs0")>=0||l.indexOf("leg1")>=0)return "sit";
  if(gym)return l.indexOf("back")>=0?"gymBack":impact?"gymLow":"gym";
  return impact?"homeLow":"home";}
/* ---- the person ------------------------------------------------------------------------------------------------
   ctx.who (js/engine/warmup.js reads it from the assessment and the day), every part optional:
     age, level, idle (a sitting day), back (returning after a break), mins (the time they have), mobility, athletic,
     light (a lighter week), ready (1 to 5, asked at Start), sore (0 to 10), short (slept badly or stressed),
     heart (heart or blood pressure), nojump, noroll, bones, sits, sorejoints [], skipped {name:1}, turn (how often this day was done).
   Without it, the warm-up is the day's alone. */
function barred(name,who,hurts){
  if(who.nojump&&NOT.jump.test(name)||who.sits&&NOT.floor.test(name)||who.heart&&NOT.headlow.test(name)||who.bones&&(NOT.spine.test(name)||NOT.roll.test(name))||who.noroll&&NOT.roll.test(name))return true;
  return hurts.some(function(k){return NOT[k]&&NOT[k].test(name);});}
/* Whether the plan's list, the person and the kit all let a move through. */
function allowIn(ctx){
  var who=ctx.who||{},hurts=(ctx.limits||[]).filter(function(k){return NOT[k];}),av=typeof ctx.avoid==="function"?ctx.avoid:function(){return false;};
    /* Hung from a bar: only where there is one. */
  var g=ctx.gear,bar=!g||!g.length||(ctx.kit?ctx.kit.indexOf("bar")>=0:g.indexOf("Machine")>=0||g.indexOf("Barbell")>=0);
  return function(n){return (bar||n!=="Scapular Pull-Up")&&have(n,g||null,ctx.kit)&&!av(n)&&!barred(n,who,hurts);};}
/* How a lifting day is trained: the first big lift's reps, and whether it is a light week. */
function kindOfDay(entries,w,who){
  if(who.light)return "light";
  var f=(entries||[]).filter(function(e){return !isActivity(e.name)&&patternOf(e.name)!=="Mobility";})[0];if(!f)return "build";
  if(JUMPY.test(f.name)||patternOf(f.name)==="Plyometric")return "power";
  var hi=+((f.planned||f).hi)||0;return hi&&hi<=6&&isCompound(f.name)?"heavy":"build";}
var DAYN={heavy:3,light:3,power:4,build:4};

function warmupFor(entries,ctx){
  ctx=ctx||{};entries=entries||[];
  var who=ctx.who||{},w=workload(entries),why=[];
  if(!w.moving)return null;
  /* The minutes they have are for lifting: a match is as long as it is. */
  if(who.mins&&entries.every(function(e){return isActivity(e.name);}))who=Object.assign({},who,{mins:0});
  var gear=ctx.gear||null,ok=allowIn(ctx),names={};entries.forEach(function(e){names[e.name]=1;});
  var hurts=(ctx.limits||[]).filter(function(k){return CARE[k];});
  var first=entries.filter(function(e){return isActivity(e.name)?actType(e.name):patternOf(e.name)!=="Mobility";})[0]||entries[0];
  var acts=entries.filter(function(e){return isActivity(e.name);}),lifts=entries.length-acts.length;
  /* What comes first is what is warmed up for. An activity before the weights is their pulse. */
  var type=isActivity(first.name)?actType(first.name):"",act=type&&!lifts?ACT_PLAN[type]:null,day=act?type:kindOfDay(entries,w,who);
  var lower=w.moves.some(function(m){return LOWER_MOVE[m];}),runs=!!act&&/^(run|sprint|field|jumpball|racket|hike|glide|rope|dance|circuit)$/.test(type);
  why.push({k:act?"act":"lift",n:first.name});

  /* The pulse. The book: longer, at first, for whoever sits a lot, is new or has a medical limit; easy, never tiring. */
  var mins=act?act.min:type?5:4,how=act?act.pulse:type?"self":pulseHow(gear,ctx.limits,ctx.kit);
  var knee=hurts.indexOf("knee")>=0||hurts.indexOf("ankle")>=0;
  if(act&&(who.nojump||knee)&&/^(run|jog|field|court|feet|march|song)$/.test(how))how="walk";
  if(!act&&who.nojump&&(how==="home"||how==="gym"))how=how==="home"?"homeLow":"gymLow";
  if(who.age>=65){mins+=3;why.push({k:"age"});}
  else if(who.heart){mins+=3;why.push({k:"heart"});}
  else if(who.back){mins+=2;why.push({k:"back"});}
  else if(who.level==="new"||who.idle){mins+=2;why.push({k:who.level==="new"?"new":"idle"});}
  if(who.ready&&who.ready<=2){mins+=2;why.push({k:"low"});}

  /* The squat check's corrective work (engine/corrective.js), in the book's order: roll, stretch, wake up; only the
     part this day loads (ctx.fix is given that way), one of each, two where there is time. */
  var fix=[],each=who.mins&&who.mins<60?1:2;
  if(ctx.fix&&!act)[["roll",ctx.fix.inhibit],["stretch",ctx.fix.lengthen],["wake",ctx.fix.activate]].forEach(function(g){var n=0;
    (g[1]||[]).forEach(function(x){if(n>=each||!ok(x.name)||names[x.name])return;names[x.name]=1;n++;
      fix.push({name:x.name,kind:g[0],n:x.n||0,sec:x.sec||0,side:!!x.side});});});
  if(fix.length)why.push({k:"check"});

  /* The plan's own warm-up: two or more mobility drills before the first lift. */
  var own=0;for(var i=0;i<entries.length&&patternOf(entries[i].name)==="Mobility";i++)own++;

  /* How many moves: by the day, the time they have, and what they are after. */
  var room=who.mins?(who.mins<=30?5:who.mins<=60?8:10):10;if(who.age>=65||who.heart)room+=3;
  var want=act?act.drills.length:ctx.who?DAYN[day]:Math.max(4,Math.min(6,w.moves.length+2));
  if(who.mobility)want++;if(!act&&who.mins>60&&w.moves.length>2&&day==="build"&&who.level!=="new")want++;
  if(who.mins&&who.mins<=30){want=Math.min(want,2);mins=Math.min(mins,who.age>=65||who.heart?6:3);why.push({k:"time",v:who.mins});}
  else if(ctx.who&&!act)want=Math.max(2,Math.min(want,Math.floor((room+1-mins)/.75)));
  want=Math.min(want,6);

  var drills=[];
  if(own<2){
    var picked={},skip=who.skipped||{},cared="";
    var take=function(k){
      var d=DRILL[k];if(!d||picked[k]||names[d[0]]||!ok(d[0]))return false;
      picked[k]=1;drills.push({key:k,name:d[0],stage:d[1],n:d[2].n||0,side:!!d[2].side,sec:d[2].sec||0});return true;};
    /* A list as it is offered today: what they always pass over goes last; past the first two, the stand-ins take turns
       (someone new keeps the same ones, to learn them). */
    var turned=function(list){
      var keep=list.filter(function(k){return !skip[(DRILL[k]||[])[0]];}),last=list.filter(function(k){return skip[(DRILL[k]||[])[0]];});
      if(last.length&&!swapped){swapped=1;why.push({k:"skipped"});}
      var a=keep.slice(0,2),b=keep.slice(2),t=who.level==="new"||!b.length?0:(who.turn||0)%b.length;
      return a.concat(b.slice(t),b.slice(0,t)).concat(keep.length?[]:last);},swapped=0;
    /* A sore joint this day uses is seen to first. */
    hurts.forEach(function(k){if(cared||!(JOINT_IN[k]||[]).some(function(m){return w.moves.indexOf(m)>=0||m==="run"&&runs;}))return;
      if((CARE[k]||[]).some(take)){cared=k;why.push({k:"joint",v:k});}});
    if(act){
      act.drills.forEach(function(k){if(drills.length<want+(cared?1:0))take(k);});
      if(runs&&who.age>=65)take("slBal");}
    else{
      /* Two for what the day opens with, then one for each of the other movements, round again while there is room. */
      var opener=moveOf(first.name),mv=(opener?[opener]:[]).concat(w.moves.filter(function(m){return m!==opener;}));
      if(day==="power")["hug","swingF","squat","skip","pogo"].forEach(function(k){if(drills.length<want)take(k);});
      for(var round=0;round<4&&drills.length<want;round++)mv.forEach(function(m,mi){
        var list=turned(DRILLS_FOR[m]||[]),n=round===0&&mi===0&&!cared?2:1;
        for(var j=0;j<list.length&&n>0&&drills.length<want;j++)if(take(list[j]))n--;});
      if(who.idle&&drills.length<want)take(lower?"hipC":"thor");
      if(who.age>=65&&lower)take("slBal");
      if((who.athletic||w.jumpy)&&lower&&day!=="light"&&day!=="power"&&!(who.mins<=30))take(w.jumpy?"pogo":"skip");}
    drills.sort(function(a,b){return a.stage-b.stage;});}

  /* Ramp-up sets on the first heavy lift: a compound with a weight to it. */
  var ramp=null,more=0;
  for(var k=0;k<entries.length;k++){
    var e=entries[k],n=e.name;
    /* Body weight is not ramped: there is no lighter bar to work up from. */
    if(isActivity(n)||!isCompound(n)||(e.planned&&e.planned.timed)||((exRec(n)||{}).e==="Bodyweight"))continue;
    if(!ramp){
      var kg=ctx.work?+ctx.work(e)||0:0,bb=loadable(n);
      if(!kg&&!bb&&!(/Dumbbell|Machine|Cable|Kettlebell/.test((exRec(n)||{}).e)))continue;
      var gentle=who.level==="new"||who.back||who.ready&&who.ready<=2||hurts.indexOf("elbow")>=0;
      ramp={name:n,work:kg,sets:kg?rampFor(kg,bb,ctx.bar||20,day==="heavy"?"heavy":day==="light"?"light":"",gentle):[]};}
    else if(muscleOf(n)!==muscleOf(ramp.name))more++;}
  if(!act&&day==="heavy")why.push({k:"heavy"});if(!act&&day==="light")why.push({k:"light"});

  /* The ramp-up sets happen at the bar, as part of the first lift: not counted here. */
  var fixS=fix.reduce(function(n,x){return n+(x.sec||x.n*3)*(x.side?2:1)+10;},0),build=act&&act.build?{name:act.build[0],min:act.build[1],say:act.build[2]}:null;
  var total=mins+Math.round(drills.length*0.75)+Math.round(fixS/60)+(build?build.min:0);
  return {type:day,focus:w.ranked.slice(0,4),pulse:{min:mins,how:how},fix:fix,drills:drills,build:build,own:own>=2,ramp:ramp,moreLifts:more,why:why,min:total};}

/* After: slow down, then hold a stretch for what was really trained. entries carry the sets done; a set counts for what it
   cost (its effort, where rated). */
function cooldownFor(entries,ctx){
  ctx=ctx||{};entries=entries||[];
  var who=ctx.who||{},ok=allowIn(ctx),any=entries.some(function(e){return (e.sets||[]).length;}),why=[];
  /* Only what was done, once anything was: a lift left out is not stretched for. */
  var did=any?entries.filter(function(e){return (e.sets||[]).some(function(s){return !s.wu;});}).map(function(e){
    var ws=(e.sets||[]).filter(function(s){return !s.wu;}),r=ws.reduce(function(n,s){return n+(+s.rpe||7)/7;},0);
    return isActivity(e.name)?e:Object.assign({},e,{sets:[],planned:Object.assign({},e.planned,{sets:Math.max(1,r)})});}):entries;
  var w=workload(did);if(!w.moving)return null;
  var acts=did.filter(function(e){return isActivity(e.name);}),lifts=did.length-acts.length,last=did[did.length-1],type=acts.length?actType((acts[acts.length-1]||{}).name):"",act=type&&!lifts?ACT_PLAN[type]:null;
  if(act)who=Object.assign({},who,{mins:0});
  why.push({k:act?"act":"did",n:act?acts[acts.length-1].name:""});
  var older=who.age>=65,hold=ctx.hold||(older?45:30),n0=any&&!act?entries.reduce(function(n,e){return n+(e.sets||[]).filter(function(s){return !s.wu;}).length;},0):99;
  var most=act?act.after.length:!who.mins?5:who.mins<=45?3:4;if(who.mins&&who.mins<=30)most=Math.min(most,2);
  if(who.mobility){most=5;why.push({k:"mobility"});}
  if(who.sore>=7){most=Math.min(most,2);hold=20;why.push({k:"sore"});}
  if(!act&&n0<=3)most=1;
  var out=[],used={},turn=who.turn||0;
  var add=function(name){if(!name||used[name]||out.length>=most||!(EXDB&&EXDB[name]))return false;used[name]=1;out.push({name:name,sec:hold,side:ONE_SIDE.test(name)});return true;};
  /* Each muscle's stretches, the one its movement today calls for first. */
  var list=function(m){
    var l=(STRETCH[m]||[]).slice();
    if(!act)for(var i=w.moves.length-1;i>=0;i--){
      var f=STRETCH_FIRST[w.moves[i]]&&STRETCH_FIRST[w.moves[i]][m];
      if(f){l=l.filter(function(x){return x!==f;});l.unshift(f);}}
    return l.filter(ok);};
  /* What the squat check found tight, when this day loaded it: the book stretches it after as well. */
  if(ctx.fix&&!act)(ctx.fix.lengthen||[]).slice(0,1).forEach(function(x){if(ok(x.name)&&add(x.name))why.push({k:"check"});});
  /* Every muscle once before any gets a second one. The small ones wait for the big ones. */
  var small={Forearms:1,Biceps:1,Triceps:1,Calves:1},ms=act?act.after:w.ranked.filter(function(m){return !small[m];}).concat(w.ranked.filter(function(m){return small[m];}));
  for(var round=0;round<2&&out.length<most;round++){if(round&&!who.mobility&&ctx.who)break;
    ms.forEach(function(m){var l=list(m);add(round?l[1+turn%Math.max(1,l.length-1)]:l[0]);});}
  /* Slowing down first: after hard cardio, and always where the heart or the years ask for it. */
  var hard=any&&did.some(function(e){return (e.sets||[]).some(function(s){return +s.rpe>=9;});})||entries.some(function(e){return (e.sets||[]).some(function(s){return +s.rpe>=9;});});
  var down=ctx.who?(act?act.down:type?4:hard?4:3):0;if(older||who.heart){down=Math.max(down,5)+0;why.push({k:who.heart?"heart":"age"});}
  if(who.short&&down){down+=1;why.push({k:"short"});}
  if(who.mins&&who.mins<=30&&!older&&!who.heart)down=Math.min(down,2);
  if(!out.length&&!down)return null;
  var secs=out.reduce(function(n,s){return n+s.sec*(s.side?2:1)+10;},0);
  return {stretches:out,down:down?{min:down,how:act&&/^(swim|row|bike)$/.test(type)?"self":"walk"}:null,why:why,min:Math.max(2,Math.round(secs/60))+down};}

/* ---- for this person, today ------------------------------------------------------------
   Who they are and how today is, read from the state, so the workout's page, the finish page and the chat give one answer
   (in this file, not its own: the first launch has a budget of files).
     warmFor(session)  before        coolOf(entries)  after        noteTicks(session)  what they tick and pass over */

/* The weight the first set of an exercise will be done at: the recommendation
   from last time, or the plan's starting weight. 0 when neither is known. */
function workKg(e){
  var r=null;try{r=recommend(e);}catch(err){}
  return (r&&num(r.w))||num(e.planned&&e.planned.w0)||0;}
/* Passed over twice while others were ticked, and not ticked since. */
function skipped(){var k=S.prep||{},o={};Object.keys(k).forEach(function(n){if(num(k[n].s)>=2)o[n]=1;});return o;}
function whoNow(a){
  var p=S.profile||{},R=rulesFor(p)||{},now=today(),d=(S.days||{})[now]||{},ids=R.ids||[],h=p.health||[],g=[p.goal].concat(p.goals2||[]),bs=birthStage(p);
  var has=function(re){return ids.some(function(i){return re.test(i);});};
  var lastS=(S.sessions||[]).filter(function(s){return s.date<now&&(s.entries||[]).length;})[0],away=lastS?Math.round((Date.parse(now)-Date.parse(lastS.date))/864e5):0;
  return {age:num(p.age),level:p.level||"",idle:p.job==="desk"&&(p.level==="new"||p.level==="some"),back:!!p.back&&(S.sessions||[]).filter(function(s){return !p.lapseAt||s.date>=p.lapseAt;}).length<6||away>=28,
    mins:num(p.mins),mobility:g.indexOf("mobility")>=0,athletic:g.indexOf("athletic")>=0,light:inDeload(),ready:a&&num(a.ready),sore:num(d.sore),
    short:p.stress==="high"||num(d.sleep)>0&&num(d.sleep)<6||!num(d.sleep)&&num(p.sleep)>0&&num(p.sleep)<6,
    heart:h.indexOf("heart")>=0||h.indexOf("chest")>=0||h.indexOf("dizzy")>=0||has(/hypertension|heart/),
    nojump:!!R.noPlyo||!!R.screen||num(p.age)>=65||has(/arthrit|obes/)||bs==="first"||bs==="build",noroll:has(/diabet|osteo|vascular|varicose|pregnan|obes/),bones:has(/osteoporosis/),sits:!!R.noFloor,
    skipped:skipped(),turn:a&&a.dayId?(S.sessions||[]).filter(function(s){return s.dayId===a.dayId;}).length:(S.sessions||[]).length};}

/* Which half of the body each thing seen in the squat check belongs to: worked on only when the day loads it. */
var LOWF=/feet_turn|knees_in|low_back|forward_lean/,LEGS=/Quads|Hamstrings|Glutes|Adductors|Calves/;
function fixFor(entries,avoid){
  var f=(S.profile||{}).faults||[];if(!f.length)return null;
  var lo=false,up=false;entries.forEach(function(e){if(isActivity(e.name))return;var m=muscleOf(e.name);if(LEGS.test(m))lo=true;else if(m!=="Core")up=true;});
  var on=f.filter(function(x){return LOWF.test(x)?lo:x==="ohsa_arms_forward"?up||lo:up;});
  return on.length?correctiveFor(on,{avoid:avoid}):null;}
function ctxFor(entries,a){
  var lim=limitsOf(S.profile),av=function(n){return avoids(n,lim);};
  return {work:workKg,gear:travelGear()||S.gear||null,kit:travelGear()?null:S.kit||null,bar:barKg(),limits:lim,avoid:av,fix:fixFor(entries,av),who:whoNow(a)};}
/* The first six weeks after a birth have their own start (js/engine/conditions.js): no warm-up is laid over it. */
function warmFor(a){if(!a||!a.entries||birthDays(S.profile||{})!=null&&birthStage(S.profile)==="first")return null;return warmupFor(a.entries,ctxFor(a.entries,a));}
function coolOf(entries,a){if(birthStage(S.profile||{})==="first")return null;return cooldownFor(entries,ctxFor(entries,a));}

/* At the end: which of the moves shown they did. Only a warm-up they used says anything: with none ticked, nothing is
   learned. A tick wipes the count; two passed over in a row and the coach offers another in its place. */
function noteTicks(a){
  var done=a&&a.wuDone||{};if(!a||a.past||!Object.keys(done).some(function(n){return n!=="wp";}))return;
  var w=null;try{w=warmFor(a);}catch(e){}if(!w)return;
  var k=S.prep=S.prep||{};w.drills.forEach(function(d){if(done[d.name])delete k[d.name];else k[d.name]={s:Math.min(9,num((k[d.name]||{}).s)+1),d:today()};});
  /* A month later it may be offered again. */
  Object.keys(k).forEach(function(n){if(k[n].d&&k[n].d<addDaysISO(today(),-28))delete k[n];});}
export {actType, coolOf, cooldownFor, noteTicks, rampFor, warmFor, warmupFor, whoNow};
