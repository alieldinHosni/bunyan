/* Bunyan — plan
   Split recommendation and plan generation. */
import {exRec, EXDB, isCompound, LIB, movementOfEx, muscleOf, patternOf, secondaryOf} from "../data/exercises.js";
import {cardioOn, condOn, meets, needsOf} from "../data/gearart.js";
import {isActivity} from "../data/activities.js";
import {place, stepMin} from "./cardio.js";
import {lastWeightOf} from "./body.js";
import {day as dayOfList, ex as exOfList, PRESETS} from "../data/splits.js";
import {buildWeek, candidates, paceOf, partCandidates, whyFor} from "./build.js";
import {focusMuscles, focusParts, works, partOf} from "../data/parts.js";
import {spreadWd} from "./schedule.js";
import {usesFood} from "./feat.js";
import {addProgram, makeProgram, S, saveDB, split} from "../state.js";
import {num, uid} from "../util.js";
import {t} from "../i18n/dict.js";
import {dayGoals, goalOf, GOALS, goalsOf, trainOf, isPreg, pregLate} from "../data/goals.js";
import {JUDGED, RANGE, rangeFor, weeklySets} from "./volume.js";
import {ceilingFor, liftMins, recoverOf, statusOf} from "../coach/landmarks.js";
import {rebase} from "./drift.js";
import {BY_ADAPTATION} from "../knowledge/acute-variables.js";
import {learned, trait} from "./learn.js";
import {birthStage, easyStart, ownHard, fitDose, gentle, pelvicDaily, rulesFor} from "./conditions.js";

/* ============================================================ plan engine */
/* sets and rest are [compound, isolation]. Compounds always get more of both. */
var LEVELS={
  new:        {label:"Just starting",    sets:[3,2], reps:[8,12], rest:[120,75], weekly:10},
  some:       {label:"Six months in",    sets:[3,3], reps:[6,12], rest:[150,90], weekly:14},
  experienced:{label:"A couple of years",sets:[4,3], reps:[6,12], rest:[150,90], weekly:17},
  advanced:   {label:"Long term lifter", sets:[4,3], reps:[5,12], rest:[180,90], weekly:20}
};
/* What each goal changes lives in js/data/goals.js, with the list itself. */
/* Days used to decide this almost alone: experience split one branch, goal was barely
   consulted, and equipment was ignored entirely — which could hand someone training at
   home a barbell split. The answer looked arbitrary because it so rarely changed.

   It also returned "pro" for five days, and that preset had been deleted, so five days
   resolved to nothing and fell through to the default. That is the real reason it
   seemed to always say Anterior/Posterior. Every id below is checked against PRESETS()
   before it can be returned. */
var SPLIT_FIT={            /* how well each split suits a number of training days */
  fb:    {2:9,3:9,4:5,5:2,6:1},
  ul:    {2:8,3:6,4:9,5:5,6:6},
  ap:    {2:5,3:8,4:8,5:5,6:4},
  ppl:   {2:2,3:7,4:6,5:7,6:9},
  bro:   {2:1,3:2,4:4,5:9,6:6},
  arnold:{2:1,3:2,4:3,5:7,6:9},
  bw:    {2:7,3:7,4:7,5:5,6:4}
};
/* Goal genuinely moves the result: fat loss wants frequency and compound work, size
   wants volume per muscle, strength wants the big lifts often. Weighted to compete
   with frequency: at plus-or-minus three against a days term of up to eighteen, goal
   could never move the answer. Each goal's weights are in js/data/goals.js. */
var SPLIT_LEVEL={
  new:        {fb:4,ul:3,ap:1,ppl:-1,bro:-3,arnold:-4,bw:3,sl5:2,db:3,glute:0,ppl3:1,foot:1,fl:3},
  some:       {fb:1,ul:2,ap:2,ppl:1,bro:0,arnold:-1,bw:0,sl5:3,db:1,glute:2,ppl3:3,foot:2,fl:2},
  experienced:{fb:0,ul:1,ap:2,ppl:2,bro:1,arnold:1,bw:-1,sl5:1,db:0,glute:3,ppl3:1,foot:3,fl:0},
  advanced:   {fb:-1,ul:1,ap:1,ppl:2,bro:2,arnold:2,bw:-1,sl5:0,db:-1,glute:1,ppl3:0,foot:1,fl:-1}
};
/* Measured, not assumed. Guessing which split "shapes" need a barbell is wrong —
   Upper/Lower is perfectly good with dumbbells; what matters is how much of a given
   preset's actual exercise list the user can perform with what they own. This reads
   the equipment off the exercises themselves. */
function coverage(preset,gear){
  if(!gear||!gear.length)return 1;          /* nothing chosen means no restriction */
  var ok=0,n=0;
  (preset.days||[]).forEach(function(d){
    (d.ex||[]).forEach(function(e){
      n++;
      var v=exRec(e.name), eq=v&&v.e;
      /* Something that can stand in for it counts nearly as well as the thing. */
      if(!eq||eq==="Bodyweight"||gear.indexOf(eq)>=0)ok++;
      else if(standIn(e.name,gear,[],null))ok+=0.8;
    });
  });
  return n?ok/n:1;
}

function splitScores(days,level,goal,gear){
  var d=Math.max(2,Math.min(6,num(days,3)));
  var lv=SPLIT_LEVEL[level]||SPLIT_LEVEL.some;
  var gl=goalOf(goal).split||{};
  var byId={};PRESETS().forEach(function(p){byId[p.id]=p;});
  var out=[],id;
  for(id in SPLIT_FIT){
    if(!Object.prototype.hasOwnProperty.call(SPLIT_FIT,id))continue;
    var s=(SPLIT_FIT[id][d]||0)*2+(lv[id]||0)+(gl[id]||0);
    /* A split half of which you cannot perform is the wrong answer however well it
       scores on frequency. Up to twenty points, proportional to what is missing. */
    var cov=byId[id]?coverage(byId[id],gear):1;
    s+=(cov-1)*20;
    out.push({id:id,score:s,cov:cov});
  }
  out.sort(function(a,b){return b.score-a.score;});
  return out;
}
/* Two or three real options with the recommended one marked, rather than one silent
   answer. Anything missing from PRESETS() is dropped here, so a stale id can never
   reach the caller — and if nothing survives, that is a bug worth hearing about
   rather than a quiet fallback. */
/* wd: the weekdays fixed, when they are. A split those days cannot hold (a big muscle left
   out, or trained two days running all week) is not offered while another is. */
function splitCandidates(days,level,goal,gear,wd){
  var real={};PRESETS().forEach(function(p){real[p.id]=p;});
  var ranked=splitScores(days,level,goal,gear).filter(function(x){return real[x.id];});
  if(EXDB){var wds=weekdaysOf({days:days,wd:wd||[]}),fit=ranked.filter(function(x){var l=layOut(real[x.id].days,wds);return !l.miss&&l.run<=wds.length;});if(fit.length)ranked=fit;}
  if(!ranked.length)throw new Error("recommendSplit: no candidate exists in PRESETS()");
  return ranked.slice(0,3).map(function(x){
    return {id:x.id,score:x.score,name:real[x.id].name,tag:real[x.id].tag,
            cov:x.cov,why:whyThisSplit(days,level,goal,x.id)};});
}
function recommendSplit(days,level,goal,gear){
  return splitCandidates(days,level,goal,gear)[0].id;
}
/* Said out loud with the result. A choice the user cannot see the reasoning for reads
   as arbitrary even when it is sound. */
function whyThisSplit(days,level,goal,id){
  var d=Math.max(2,Math.min(6,num(days,3)));
  var byId={
    fb:"Every session covers the whole body, so each muscle is trained as often as "
      +"the week allows. Hard to beat on few days.",
    ul:"Upper and lower alternating: everything twice a week with a day of recovery "
      +"between the halves.",
    ap:"Front of the body one day, back the next. Every muscle twice a week without "
      +"two heavy pushing days in a row.",
    ppl:"Push, pull and legs run twice. A lot of volume per muscle, and it needs the "
      +"days to recover from it.",
    bro:"One muscle a day with real volume behind it. It wants five or six days to "
      +"work at all.",
    arnold:"Chest with back, shoulders with arms, legs on their own. High volume for "
      +"someone who has been lifting a while.",
    bw:"Nothing but the floor, so it fits whatever you have to hand."
  };
  var goalNote=goal==="lose"
      ?"Frequency and compound work hold onto muscle while you are eating less."
    :goal==="recomp"?"Every muscle trained often, so the muscle you build outpaces the fat you lose."
    :goal==="gain"?"Volume per muscle is what drives size."
    :goal==="strength"?"The big lifts come round often enough to practise them."
    :goal==="athletic"?"Jumps first while you are fresh, then the strength that powers them."
    :goal==="endurance"?"Whole-body sessions with short rests, and conditioning to finish."
    :goal==="mobility"?"Whole-body strength through full ranges, with mobility work every session."
    :"";
  /* Shown as it is, so it is said in the app's language. */
  return [byId[id]?t(byId[id]):"",t("{d} days a week.").replace("{d}",d),goalNote?t(goalNote):""].filter(Boolean).join(" ");
}
var TIMED=/Hold|Plank|Wall Sit|Balance|Isometric|Stretch|Dead Hang|L-Sit|Carry|Farmer|Bridge/i;
/* Named like a hold and done for reps. */
var TIMED_NOT=/Bridge|Carry|Farmer|Balance|Tap|Up-Down|Push[- ]?Up|Rotation|Jack/i;
var JUMPY=/\b(jumps?|hops?|bounds?|plyo|climbers?)\b/i;
function round30(v){return Math.max(30,Math.round(v/30)*30);}

/* ---- working around: equipment and sore spots ------------------------------------
   Exercises that load a sore area are swapped for one that trains the same muscle
   the same way without it. These are cautious defaults, not a diagnosis: anything
   that hurts should be seen by a physio, and the swap can always be undone. */
var AVOID={
  /* Lunges and split squats too (4.98): the front knee takes most of it, and the squat and the press stay. */
  knee:/Jump|Hop|Bound|Pistol|Sissy|Lunge(?!.*Stretch)|Split Squat|Step[- ]?ups?\b|Plyo|Lunge Sprint|Skater|Mountain Climber/i,
  /* Every heavy pull off the floor, by any name: the plain deadlift's own stand-in was the one done from a step, which bends
     the back further (26 Dec). */
  back:/Barbell Deadlift|^Deadlift|(Deficit|Sumo|Axle|Car|Band|Chains?) Deadlift|Deadlift with (Bands|Chains)|Rack Pull|\bCleans?\b|Snatch|Good Morning|Bent Over|Stiff[- ]Leg|^Barbell (Full |Back )?Squat|Hyperextension/i,
  wrist:/Front Squat|Plyo Push|Handstand|Barbell Curl|Clean/i,
  ankle:/Jump|Hop|Bound|Pogo|Skater|Sprint|Rope Jumping/i
};
/* A sore shoulder (owner, 24 Dec: the bench press stayed in a plan made for one). Kept off:
   every press overhead, by its movement and not by a list of names (the dumbbell, Arnold and
   machine presses had been let through), what goes overhead or behind the head in one pull,
   dips, upright rows; flyes and pullovers, which load the arm at its widest; and on the chest
   the presses that hold the hands wide or the elbows out: a straight bar, a Smith machine,
   dumbbells with the palms forward, wide, one-arm, raised-foot and jumping push-ups.
   What stays trains the chest with the elbows nearer the sides or a shorter path: dumbbells
   with the palms facing, floor presses (the floor stops the elbow), the close grip, machine
   and cable chest presses, the plain and the incline push-up. Cautious defaults, like the
   rest of the table, and no promise that these do not hurt. */
var SH_ON=/High Pull|Behind|Upright (Barbell |Cable |Dumbbell )?Row|\bDips?\b(?! Squat)|Military|Snatch|Handstand|Jerk|Overhead|(Over|Above) Head|Thruster|Turkish|Cuban|Clean and Press|Bent Press|Muscle Up|Halo|Bradford|Around The Worlds|Iron Cross|Crucifix|Pullover|Neck Press|Guillotine|Board Press|Pin Press/i,
    SH_FLY=/Fl(y|ye|yes|ies)\b|Butterfly|Pec Deck|Cross ?-?Over/i,SH_REAR=/Reverse|Rear|Back Fly/i,
    SH_PUSH=/Push[- ]?Ups?\b/i,SH_HARD=/Wide|Decline|Feet|Single-Arm|One-Arm|Plyo|Depth|Clock|Side Plank|Suspended|Reverse Grip/i,
    SH_BENCH=/Bench Press|Decline (Smith |Dumbbell )?Press|Incline Dumbbell (Press|Bench)|Smith Machine .*Press|Chain Press|Drop Push/i,
    SH_KIND=/Neutral|Palms[- ](Facing )?In|Hammer Grip|Close-Grip|^Machine Bench|Triceps Bench|Leg Press/i;
AVOID.shoulder={test:function(n){
  if(/Stretch|-SMR/i.test(n))return /Behind/i.test(n);
  if(SH_ON.test(n)||movementOfEx(n)==="vpush")return true;
  if(SH_FLY.test(n))return !SH_REAR.test(n);
  if(SH_PUSH.test(n))return SH_HARD.test(n);
  return SH_BENCH.test(n)&&!SH_KIND.test(n);}};
/* Lying on the back or front, for a health condition that rules it out (engine/
   conditions.js noFloor: high blood pressure, pregnancy past 12 weeks). An incline
   bench, a seat, standing or kneeling keeps the head above the heart; a decline or a
   handstand puts it below, which the book singles out. Rolling on the floor too (high
   blood pressure: "floor foam rolling may be contraindicated"). */
var FLOOR_ON=/-SMR|Child's Pose|Ball Leg Curl|Bench Press|Lying|Floor Press|Crunch|Sit-Up|Leg Raise|Bridge|Hip Thrust|Skull|Pullover|Dead Bug|Hollow|Flye|Decline|Prone|Plank|Push-?Up|Superman|Hyperextension|Back Extension|Mountain Climber|Supine|Handstand|Bottoms Up|Hip Raise/i,
    FLOOR_OFF=/Incline|Seated|Standing|Hanging|Kneeling|Cable|Machine|Captain|Vertical|Wall|Back Flyes - With Bands|Reverse Flyes|Front Leg Raises|Rear Leg Raises|Side Leg Raises|Gorilla|Sled/i;
/* On the floor by what they are, though no word in the name says it (4.97). */
var FLOOR_BY=/^(Cocoons|Bicycle Crunch|Alternate Heel Touchers|Butt-Ups|Elbow to Knee|(Seated )?(Flat Bench )?Leg Pull-In|Seated Leg Tucks|Exercise Ball Pull-In|Lower Back Curl|Scissor Kick|Side Jackknife|Spider Crawl|Toe Touchers|Cable Reverse Crunch|Floor Glute-Ham Raise|Nordic Hamstring Curl|Flutter Kicks|One Half Locust|90\/90 Hamstring|Ankle On The Knee|Knee Across The Body|One Knee To Chest|Hug Knees To Chest|Russian Twist|Cable Russian Twists|Board Press|Cable Lying Triceps Extension|Close-Grip (Dumbbell|EZ-Bar) Press|Dumbbell Tricep Extension -Pronated Grip|Flat Bench Cable Flyes|Hip Lift with Band|JM Press|Kettlebell Turkish Get-Up.*|Low Cable Triceps Extension|Lying Cable Curl|Neck Press|Pin Presses|One Arm (Pronated|Supinated) Dumbbell Triceps Extension|Otis-Up|Plate Twist|Platform Hamstring Slides|Smith Machine (Close-Grip )?Bench Press|Smith Machine Hip Raise|Tate Press|Windmills|Around The Worlds|Weighted Ball Side Bend|Bosu Ball Cable Crunch.*|(Hamstring|Leg-Up Hamstring|Quad|On-Your-Back Quad|On Your Side Quad|Intermediate Groin|Intermediate Hip Flexor and Quad) Stretch|Iron Crosses \(stretch\)|Adductor(\/Groin)?)$/;
AVOID.floor={test:function(n){return FLOOR_BY.test(n)||FLOOR_ON.test(n)&&(!FLOOR_OFF.test(n)||/Decline|Handstand/i.test(n));}};
/* What pushes on the stomach wall and the pelvic floor in the first months after a birth
   (js/knowledge/conditions.js POSTPARTUM.firstWeeks: sit-ups, planks, straining). A press-up
   against a wall or a bench is not held on the stomach the way one on the floor is. */
AVOID.strain={test:function(n){return /windmill|glute[- ]ham raise|wood ?chop|\bdips?\b|pull-?ups?\b|chin-?ups?\b|muscle.?up|hanging|hip lift|barbell (hip thrust|glute bridge)|nordic|twist|rotation(?!al)|sit-?up|crunch|plank|bridge.*side|side bridge|leg raise|knee raise|v-?up|jack ?knife|roll-?out|ab (wheel|roll)|hollow|l-sit|russian|bicycle|flutter|scissor|windshield|toe ?touch|heel touch|mountain climber|burpee|copenhagen|snatch|jerk|\bclean\b|good morning|atlas|tire|barbell (full |back |hack )?squat|barbell deadlift/i.test(n)
  ||/deadlift/i.test(n)&&!/romanian|dumbbell|kettlebell|cable/i.test(n)
  ||/push[- ]?up/i.test(n)&&!/incline|wall/i.test(n);}};
/* Thin bones (4.97; js/knowledge/conditions.js osteoporosis: "avoid dynamic spinal flexion", crunches a caution): nothing that
   curls the back, bends it over a load or folds it to the floor. Turning while standing stays: the book has it. */
AVOID.bones={test:function(n){return /glute[- ]ham raise|nordic|crunch|sit-?up|v-?up|jack ?knife|cocoon|elbow to knee|toe touch|roll-?up|russian|air bike|butt-ups|knees? to chest|heel touch|otis|good morning|side bend|windmill|roll-?out|ab roller|leg tuck|leg pull-in|pull-in|hanging (leg|pike)|l-sit|spider crawl|bent press|judo|hanging|bottoms up|lower back curl|(barbell|plate|full|torso) (twist|rotation)|landmine 180|spell caster|bent over|nordic/i.test(n)
  ||/^(barbell|smith machine|trap bar|sumo|deficit).*(squat|deadlift)|^barbell (full |back )?squat|^deadlift|rack pull/i.test(n);}};
/* Past the first 12 weeks of a pregnancy (js/knowledge/conditions.js after12Weeks): what the strain and
   the floor lists leave, the machines that push the hips apart or together under load. */
AVOID.preg={test:function(n){return /reverse fly|chest-supported|incline bench pull|anti-gravity|raises on incline|prone|side bend/i.test(n)||/abductor|adductor|(ab|ad)duction/i.test(n)&&!/band|stretch/i.test(n)||/ball leg curl|slide curl/i.test(n);}};
/* The lifts they said they won't do (S.skip: the assessment, the coach's "never suggest").
   A limit like the others (3.88, owner 22 Dec: "highly accurate … if the user doesn't want
   to do one of the exercises"), so whatever keeps off a sore spot keeps off these too:
   stand-ins, the volume's top-ups, templates, the warm-up, the picker's best matches. */
AVOID.skip={test:function(n){return (S.skip||[]).indexOf(n)>=0;}};
/* New to it, from 60 (4.76): the moves that ask for a strength or a balance not built yet, each with an
   easier one in the library: a push-up with the hands raised, a squat, a bridge. Theirs again once
   they have trained half a year. A list of ours, from the regressions the book starts older adults on. */
AVOID.easy={test:function(n){return /push[- ]?ups?\b/i.test(n)&&!/^incline push-up( medium)?$|wall/i.test(n)||/superman|lunge|split squat|step[- ]?up|\bdips?\b|single-leg (calf|squat|high|deadlift|glute|hip)|single leg|one-leg|pull-?ups?\b|chin-?ups?\b|jump|hop\b|body-up|handstand|pistol|hanging|nordic/i.test(n)&&!/assisted|machine|band/i.test(n);}};
/* After a fall, or when rising from a chair takes the hands: nothing hung from or pulled up under a bar either (4.98). */
AVOID.fell={test:function(n){return /inverted row|hang\b|body tricep/i.test(n);}};
/* Chest pain, fainting, or told to train only supervised, and no doctor's word yet (4.98): nothing with a bar on the back or
   over the face, nothing of the whole body. */
AVOID.wait={test:function(n){return AVOID.own.test(n)||/barbell|deadlift|military|smith|clean|snatch|jerk|kettlebell|sled|burpee/i.test(n);}};
/* Their own weight as the load (4.97, conditions.js ownHard): hung, on one leg, jumped, pushed up from the floor. */
AVOID.own={test:function(n){return /pull-?ups?\b|chin-?ups?\b|\bdips?\b|inverted row|hanging|dead hang|body[- ]?(up|tricep)|handstand|push[- ]?ups?\b|lunge|split squat|step[- ]?ups?\b|pistol|sissy|(single|one)[- ]leg|jump|\bhops?\b|bound|skater|burpee|mountain climber|sprint|muscle.?up|rope climb|l-sit|toes to bar|captain|gorilla|superman|nordic|glute.?ham/i.test(n)
  &&!/assisted|machine|stretch|seated|(^| )cable|balance|leg (press|curl|extension)|incline push-?up|wall push|push-?up.*wall|pulldown/i.test(n);}};
/* Epilepsy or seizures (5.15, conditions.js): no free weight over the face, the head or the back, nothing hung from,
   climbed or stood upside down on, no jumping onto things. A machine's weight stays on its rails and a cable's in its stack. */
AVOID.seize={test:function(n){return FREE_OVER(n)||/pull[- ]?ups?\b|\bchins?\b|chin[- ]?ups?\b|\bdips?\b|hanging|\bhang\b|muscle.?up|climb|yoke|handstand|(box|depth|step) jump|jump.*box|(barbell|seated|stiff.leg).*good morning|^good morning|turkish|snatch|jerk|clean|thruster/i.test(n)
  &&!/assisted|machine|bench dip/i.test(n);}};
function FREE_OVER(n){var e=(exRec(n)||{}).e;if(!/^(Barbell|Dumbbell|Kettlebell|E-Z Curl Bar|Other)$/.test(e||""))return false;
  return /bench press|incline.*press|decline.*press|floor press|chest press|board press|pin press|neck press|skull|lying.*(extension|press)|pullover|fly(e|es)?\b|svend|jm press|tate|close-grip.*press|throw|face up|cuban|triceps? (extension|press)|triceps press/i.test(n)||movementOfEx(n)==="vpush"||/overhead|over ?head|above head|military/i.test(n)
    ||e==="Barbell"&&/squat|lunge|split|step[- ]?up|calf raise/i.test(n)&&!/hack|landmine|zercher/i.test(n);}
/* One arm, one leg or both legs they cannot use (5.15). By what is left in, not by what goes: a move that no word here
   knows is not offered. One arm: the moves made for one, whatever the legs do with no hands needed, the trunk on its
   back. One leg: the arms and back seated, lying or in a machine, the leg moves made for one that do not balance on it. Both: seated or lying, arms, back and chest. */
var ONE_ARM=/(single|one)[- ]arm|^(standing )?concentration curls?$/i,ONE_ARM_NO=/barbell|smith|jammer|push-?up|chin-?up|snatch|clean|jerk|against wall|side plank|floor press|dead ?lift|swing|plank|landmine/i,
    CORE_FREE=/crunch|sit-?up|reverse crunch|dead ?bug|leg raise|bicycle|air bike|heel touch|glute bridge|pelvic tilt|flutter|scissor|knee (raise|tuck)/i,CORE_NO=/hanging|cable|weighted|barbell|plate|ball|machine|captain|decline|plank|rope|press|suspended|gorilla|smith|band|dumbbell|kettlebell|medicine/i,
    LEGS=/^(Quads|Hamstrings|Glutes|Calves|Adductors)$/,SAT=/seated|sitting|lying|machine|bench press|incline|preacher|pulldown|chest-supported|pec deck|butterfly|concentration/i,SAT_NO=/stand|bent.?over|squat|dead ?lift|kneeling|clean|snatch|smith.*(row|upright)|leg|good morning|stairs|lunge|carry|push-?up|decline/i;
function trunk(n){return CORE_FREE.test(n)&&!CORE_NO.test(n);}
AVOID.arm1={test:function(n){var r=exRec(n)||{},m=r.m;if(isActivity(n))return /row|rope|climb|swim|ski ?erg|hiit|box|tennis|golf|crossfit|circuit/i.test(n)&&!/walk/i.test(n);if(/stretch|-smr|circles?$/i.test(n))return false;
  if(m==="Core")return !trunk(n);
  if(LEGS.test(m))return !(r.e==="Machine"||r.e==="Bodyweight")||/smith|barbell|push-?up|bear|mountain|burpee|plank|crawl|inchworm|hyperextension|nordic|glute[- ]ham/i.test(n);
  return !ONE_ARM.test(n)||ONE_ARM_NO.test(n);}};
AVOID.legs0={test:function(n){var r=exRec(n)||{},m=r.m;if(/^(arm circles|(small )?arm|shoulder circles|wrist circles|elbow circles|thoracic|neck)/i.test(n))return false;if(/stretch|-smr/i.test(n))return LEGS.test(m);if(isActivity(n))return !/hand ?bike|arm (bike|ergometer|crank)|swim|ski ?erg/i.test(n);
  if(LEGS.test(m))return true;if(m==="Core")return !/crunch|russian twist/i.test(n)||CORE_NO.test(n)&&!/cable/i.test(n)||/bicycle|reverse|leg|ball/i.test(n);
  return !SAT.test(n)||SAT_NO.test(n);}};
AVOID.leg1={test:function(n){var r=exRec(n)||{},m=r.m;if(/stretch|-smr|circles?$/i.test(n))return false;if(isActivity(n))return !/hand ?bike|arm (bike|ergometer|crank)|swim|ski ?erg|cycl|bike/i.test(n);
  if(LEGS.test(m))return !(/(single|one)[- ]leg/i.test(n)&&/press|extension|curl|bridge|thrust|seated/i.test(n));
  if(m==="Core")return !trunk(n);
  return !SAT.test(n)||SAT_NO.test(n);}};
/* At the latest weigh-in, as the food targets are. */
function carries(p){return ownHard(p===S.profile?Object.assign({},p,{weight:lastWeightOf(S.body)||p.weight}):p);}
function startsEasy(p){return easyStart(p);}
/* What the plan works around: the sore spots they named, what a condition rules out, and
   the lifts they left out. */
function limitsOf(p){var l=((p&&p.limits)||[]).slice(),R=rulesFor(p);if(R&&R.noFloor)l.push("floor");if(R&&R.strain)l.push("strain");if(R&&R.preg&&R.strain)l.push("preg");if((S.skip||[]).length)l.push("skip");if(startsEasy(p))l.push("easy");if(carries(p))l.push("own");if(R&&R.wait)l.push("wait");if(R&&R.seize)l.push("seize");if(num((p||{}).age)>=60&&(String(((p||{}).steady||{}).fall)==="1"||String(((p||{}).steady||{}).chair)==="0"))l.push("fell");if(((p&&p.conds)||[]).indexOf("osteoporosis")>=0)l.push("bones");return l;}
/* What an exercise says of itself comes before what its name says (28 Dec): "no" the limits that keep it
   away ("bar" 1: no weights, but a bar, a rack or a plate a home may not have), "ok" those a word in its name would wrongly set (a towel scrunch is no crunch). tools/exercises-waiting.json. */
function avoids(name,limits){var r=exRec(name)||{};
  return (limits||[]).some(function(k){return r.no&&r.no.indexOf(k)>=0||AVOID[k]&&AVOID[k].test(name)&&!(r.ok&&r.ok.indexOf(k)>=0);});}
/* "Bodyweight" in the library, yet hung from or pulled on a bar (4.62, owner 27 Dec: "I have no
   equipment"). Asked once (S.profile.bar "yes" | "no", engine/plancheck.js); not asked yet is not
   a no. Where they train with machines or a barbell there is one. */
var BARRED=/^(Chin-Up|Pullups|V-Bar Pullup|Wide-Grip Rear Pull-Up|Scapular Pull-Up|Dead Hang|Hanging (Knee Raise|Leg Raise|Pike)|Gorilla Chin\/Crunch|Wind Sprints|Inverted Row|Body Tricep Press|Dips - Triceps Version)$/;
function needsBar(name){return BARRED.test(name)||!!(exRec(name)||{}).bar;}
function barless(gear){return !S.kit&&!!(gear&&gear.length)&&gear.indexOf("Machine")<0&&gear.indexOf("Barbell")<0;}
function usable(name,gear){
  var v=exRec(name);if(!v)return true;
  /* Exactly what they have (js/data/gearart.js), when they have chosen it from the list. */
  if(S.kit&&gear&&gear.length&&!v.mine){var k=needsOf(name,v),own=S.gear||[];
    if(k!==undefined)return meets(k,S.kit,gear,gear.length===own.length&&gear.every(function(g){return own.indexOf(g)>=0;}));}
  if(barless(gear)&&(S.profile||{}).bar==="no"&&needsBar(name))return false;
  if(!gear||!gear.length||!v.e||v.e==="Bodyweight"||v.mine&&v.e==="Other")return true;
  return gear.indexOf(v.e)>=0;}
/* The closest stand-in: same muscle, same movement pattern (js/data/movement.js: a
   hinge for a hinge, a horizontal pull for a horizontal pull), compound for compound,
   something you own and nothing that loads a sore spot. Within that, the same word
   in the name scores (a row for a row, a press for a press), exercises the built-in
   programs use come first, being the familiar ones, then the same equipment, then
   the library's own over ones the app added. No match is better than a strange one:
   the exercise is then left out. */
var MOVE=/face pull|pull apart|press|row|curl|squat|lunge|raise|extension|fly|flye|pulldown|pull-?up|chin|deadlift|bridge|thrust|dip|push-?up|pushdown|shrug|crunch|kickback|pullover|good morning|swing|step/i;
function moveOf(n){var m=String(n).match(MOVE);return m?m[0].toLowerCase().replace(/-/g,"").replace(/flye/,"fly"):"";}
var FAMILIAR=null,SUBS={},SKILLED=true;
function familiar(){
  if(!FAMILIAR){FAMILIAR={};PRESETS().forEach(function(p){p.days.forEach(function(d){d.ex.forEach(function(e){FAMILIAR[e.name]=(FAMILIAR[e.name]||0)+1;});});});}
  return FAMILIAR;}
function standIn(name,gear,limits,taken){
  var key=name+"|"+(gear||[]).join(",")+"|"+(limits||[]).join(",")+"|"+((S.profile||{}).bar||"")+"|"+(S.kit||[]).join(",");
  if(!taken&&SUBS[key]!==undefined)return SUBS[key];
  var m=muscleOf(name),pt=patternOf(name),c=isCompound(name),e0=(exRec(name)||{}).e,mv=moveOf(name),mo=movementOfEx(name),
      fam=familiar(),best=null,bs=-1,tk=taken||{};
  LIB.forEach(function(l){
    var n=l[0];
    if(n===name||tk[n]||isActivity(n)||l[1]!==m||!usable(n,gear)||avoids(n,limits))return;
    if(isCompound(n)!==c||TIMED.test(n)!==TIMED.test(name))return;
    if(movementOfEx(n)!==mo)return;
    var v=exRec(n)||{},sc=0;
    if(mv&&moveOf(n)===mv)sc+=2;
    if(fam[n]||v.mine)sc+=3;
    /* A loaded exercise is replaced by a loaded one where there is the kit for it:
       a squat with dumbbells, not with nothing. */
    if(e0&&e0!=="Bodyweight"&&v.e&&v.e!=="Bodyweight")sc+=3;
    if(gear&&gear.length&&gear.indexOf(v.e)>=0)sc+=2;
    if(!v.own)sc+=1;
    if(v.e===e0)sc+=2;
    if(patternOf(n)===pt)sc+=1;
    if(v.d==="Beginner"||v.d==="Intermediate")sc+=1;
    if(v.d==="Advanced"){if(!SKILLED)return;sc-=2;}
    if(/ - |\(/.test(n))sc-=1;
    if(sc>bs){bs=sc;best=n;}});
  if(!taken)SUBS[key]=best;
  return best;}

/* ---- the machine is taken (4.79; owner, 27 Dec: "if I am at the gym, and the device is busy ... choose
   another similar one that almost does the same") ------------------------------------------------
   The same main muscle and the same movement, on something else: another kind of kit first, since the
   one that is taken is a rack as often as a bar; another machine is another machine. Then the same part
   of the muscle, what they have done before (its weight is known), what the programs use. Never what
   they left out, what loads a sore spot, or what the workout has already. The reason is given.
   o: {gear, limits, skip:[names], taken:{name:1}, done:{name:1}, fav:fn, n}. → [{name, e, same, done}] */
function busyAlts(name,o){
  o=o||{};
  var m=muscleOf(name),mo=movementOfEx(name),c=isCompound(name),e0=(exRec(name)||{}).e,pt0=partOf(name,m),d0=RANKD[(exRec(name)||{}).d]||2,mv=moveOf(name),fam=familiar(),skip=o.skip||[],tk=o.taken||{},dn=o.done||{},timed=TIMED.test(name),out=[];
  LIB.forEach(function(l){
    var n=l[0],v=exRec(n)||{};
    if(n===name||tk[n]||isActivity(n)||l[1]!==m||skip.indexOf(n)>=0||!usable(n,o.gear)||avoids(n,o.limits)||TIMED.test(n)!==timed)return;
    var same=movementOfEx(n)===mo,own=/^(Machine|Cable)$/.test(v.e||"")&&v.e===e0;
    if(!same&&isCompound(n)!==c)return;
    var sc=(same?5:0)+(mv&&moveOf(n)===mv?2:0)+(v.e!==e0?3:own?1.5:0)+(partOf(n,m)===pt0?2:0)+(isCompound(n)===c?1.5:0)+(dn[n]?2.5:0)+(fam[n]?1.5:0)+(o.fav&&o.fav(n)?1.5:0)
      -Math.abs((RANKD[v.d]||2)-d0)*1.5-(v.e==="Bodyweight"&&e0!=="Bodyweight"?2.5:0)-(/^(Bands?|Other|Kettlebells?|Medicine Ball|Exercise Ball)$/.test(v.e||"Other")?3:0)-(/ - |\(/.test(n)?1.5:0)-(v.own?.5:0);
    out.push({name:n,e:v.e||"",same:same,done:!!dn[n],s:sc});});
  out.sort(function(a,b){return b.s-a.s||a.name.length-b.name.length;});
  /* Three places to go, not one rack three times. */
  var by={},res=[],n=o.n||3;
  out.forEach(function(x){if(res.length<n&&!by[x.e]){by[x.e]=1;res.push(x);}});
  if(out[0]&&res.length)out.forEach(function(x){if(res.length<n&&res.indexOf(x)<0)res.push(x);});
  /* A different kit that is a poor match does not come before a good one. */
  res=out.filter(function(x){return res.indexOf(x)>=0;});
  return res.filter(function(x){return x.s>=res[0].s-6;});}
var RANKD={Beginner:1,Intermediate:2,Advanced:3};

/* ---- what a goal adds to a day ------------------------------------------------------ */
var LOWERM={Quads:1,Hamstrings:1,Glutes:1,Calves:1,Adductors:1};
function lowerDay(d){
  var lo=0,up=0;
  d.ex.forEach(function(e){if(isActivity(e.name))return;if(LOWERM[muscleOf(e.name)])lo+=e.sets;else up+=e.sets;});
  return lo>=up;}
/* Which half of the body a day trains: one, if it has three quarters of the sets. */
function halfOf(d){
  var lo=0,up=0;
  d.ex.forEach(function(e){if(isActivity(e.name))return;var m=muscleOf(e.name);
    if(LOWERM[m])lo+=e.sets;else if(m!=="Core")up+=e.sets;});
  return lo>=(lo+up)*0.75?"lower":up>=(lo+up)*0.75?"upper":"both";}
function liftEx(n,sets,lo,hi,rest,extra){
  var e={name:n,muscle:muscleOf(n),sets:sets,lo:lo,hi:hi,rest:rest};
  if(extra)Object.keys(extra).forEach(function(k){e[k]=extra[k];});
  return e;}
/* Jumps go first in a session, while fresh: few, quick and fully rested. */
function plyoFor(d,limits,gear){
  var can=function(e){return !avoids(e.name,limits);};
  if(lowerDay(d)){
    if(avoids("Jump",limits))return [];
    return [liftEx("Freehand Jump Squat",3,5,5,90),liftEx(S.kit&&S.kit.indexOf("box")>=0?"Front Box Jump":"Standing Long Jump",3,3,3,90)].filter(can);}
  /* The ball only for someone who has one (the assessment's audit, 21 Dec). */
  if(avoids("Plyo Push-up",limits))return usable("Medicine Ball Chest Pass",gear)&&!avoids("Medicine Ball Chest Pass",limits)?[liftEx("Medicine Ball Chest Pass",3,6,6,60)]:[];
  return [liftEx("Plyo Push-up",3,5,5,90)];}
/* Conditioning to finish: intervals on whatever there is, kind to a sore spot. A rope
   is not something the app knows they own (the assessment's audit, 21 Dec: rope jumping
   went to people with no rope, and to sore ankles): at home it is bodyweight intervals,
   or brisk walking where jumping would load a sore knee or ankle. In a gym, the rower,
   or for a sore back the recumbent bike, for a sore knee or ankle the elliptical. */
function isActivityEx(e){return isActivity(e.name);}
function condFor(gear,limits){
  /* With a list of what they have (js/data/gearart.js): their own machine, one that suits the sore spot;
     else their rope, ropes, sled, bag or ball; else as at home. A leg press is not a rower (4.65). */
  if(S.kit&&gear&&gear.length){
    var sore=limits||[],on=(cardioOn(S.kit)||[]).filter(function(n){return !avoids(n,limits)&&!(sore.indexOf("back")>=0&&/Rowing/.test(n))&&!((sore.indexOf("knee")>=0||sore.indexOf("ankle")>=0)&&/Stair|Treadmill/.test(n));});
    if(on.length)return [{name:on[0],muscle:"Cardio",sets:1,lo:0,hi:0,rest:0,min:12,rpe:7}];
    var c=condOn(S.kit).filter(function(x){return !avoids(x.name,limits);})[0];
    if(c)return [liftEx(c.name,c.sets,c.n,c.n,45,c.timed?{timed:true}:null)];
    gear=["Bodyweight"];}
  var gym=!gear||!gear.length||gear.indexOf("Machine")>=0,l=limits||[],impact=l.indexOf("knee")>=0||l.indexOf("ankle")>=0;
  var name=gym?(l.indexOf("back")>=0?"Recumbent Bike":impact?"Elliptical Trainer":"Rowing, Stationary"):(impact?"Walking":"HIIT");
  /* None of the usual ones for who cannot do it (5.15): one they can, or nothing. */
  if(avoids(name,limits))name=(gym?["Recumbent Bike","Walking"]:["Walking"]).filter(function(n){return !avoids(n,limits);})[0];
  return name?[{name:name,muscle:"Cardio",sets:1,lo:0,hi:0,rest:0,min:12,rpe:7}]:[];}
/* Mobility to finish: one moving drill and one hold, for the half of the body the
   day worked. Timed holds are seconds, per side where one-sided. */
function mobFor(d,limits){
  return (lowerDay(d)
    ?[liftEx("World's Greatest Stretch",2,5,5,30,{side:true}),liftEx("Pigeon Stretch",2,45,45,30,{timed:true,side:true})]
    :[liftEx("Thoracic Rotation",2,8,8,30,{side:true}),liftEx("Overhead Lat Stretch",2,45,45,30,{timed:true,side:true})])
    .filter(function(e){return !avoids(e.name,limits);});}

/* Minutes a day takes: each set and its rest, cardio by its minutes. */
function dayMinutes(d){
  var s=0;
  d.ex.forEach(function(e,i){
    /* In a superset the rest comes after the pair: ten seconds to change over, then on. */
    var nx=d.ex[i+1],rest=e.grp&&nx&&nx.grp===e.grp?10:e.rest||75;
    s+=isActivity(e.name)?(e.min||30)*60:e.sets*(rest+(e.timed?(e.hi||30)*(e.side?2:1):35));});
  return s/60;}

/* ---- supersets for a short session --------------------------------------------------
   Owner, 26 Dec: "I really hope you are adding the supersets in the right and scientific
   methods". The book has two kinds (js/knowledge/acute-variables.js, superset):
   - the same muscle, a stable lift then a less stable one: phase 2's method, put together as
     the workout starts (engine/phase.js supersetsFor);
   - opposing muscles, "one recovers while the other works", which keeps a heavy load on each.
     That is this one: with 45 minutes or less it holds more work in the same time. In the
     shortest sessions, where the whole body leaves no opposite pair, an upper and a lower
     lift take turns (peripheral_heart_action: "alternating upper- and lower-body exercises",
     for limited time and body composition). Never two that both need a barbell.
   Never the day's main lift, nor the goal's additions, nor a first year of training or a
   health condition or age that has its own rules (conditions.js: rest between exercises). */
var OPPOSE={Chest:"Back",Back:"Chest",Quads:"Hamstrings",Hamstrings:"Quads",Biceps:"Triceps",Triceps:"Biceps"},PAIR_MINS=45;
function pairsFor(p){return num(p.mins)>0&&num(p.mins)<=PAIR_MINS&&statusOf(p)!=="new"&&!rulesFor(p)&&!/^(strength|athletic|mobility)$/.test(p.goal);}
function isBar(n){return (exRec(n)||{}).e==="Barbell";}
function pairUp(plan,short){
  plan.days.forEach(function(d){
    var free=function(e){return lifts(e)&&!e.grp&&KEEP.indexOf(e)<0&&MAINS.indexOf(e)<0;};
    for(var i=0;i<d.ex.length;i++){
      var a=d.ex[i];if(!free(a))continue;
      var b=d.ex.filter(function(e,j){return j>i&&free(e)&&muscleOf(e.name)===OPPOSE[muscleOf(a.name)]&&!(isBar(a.name)&&isBar(e.name));})[0]
        ||(short?d.ex.filter(function(e,j){return j>i&&free(e)&&!LOWERM[muscleOf(e.name)]!==!LOWERM[muscleOf(a.name)]&&!(isBar(a.name)&&isBar(e.name));})[0]:null);if(!b)continue;
      a.grp=b.grp="o"+uid();
      /* One round is one set of each: as many of both, and the longer of the two rests after. */
      a.sets=b.sets=Math.max(a.sets,b.sets);a.rest=b.rest=Math.max(num(a.rest),num(b.rest));
      d.ex.splice(d.ex.indexOf(b),1);d.ex.splice(d.ex.indexOf(a)+1,0,b);i++;}});}
/* A pair that lost its other half to the clock is an exercise again. */
function unpair(plan){plan.days.forEach(function(d){d.ex.forEach(function(e){
  if(!e.grp)return;var g=d.ex.filter(function(x){return x.grp===e.grp;});
  if(g.length<2)delete e.grp;
  else if(g[0]===e&&!/^p/.test(e.grp)&&plan.from===BUILT){var n=Math.min.apply(null,g.map(function(x){return x.sets;}));g.forEach(function(x){x.sets=n;});}});});}

/* A short session rests less before it does less (4.74): the book gives 30 to 90 seconds as a
   range of its own for muscle, "faster metabolic and hypertrophy adaptations"
   (js/knowledge/acute-variables.js), so the accessories go to the lower part of it and the
   main lift to two minutes. A lift trained for strength or power keeps the book's three. */
function shortRest(rest,main,comp,p,train){
  /* Heavy sets of a few reps keep their rest; with a health rule on, or none of those reps, no. */
  var R=rulesFor(p),careful=!!R||num(p.age)>=65,m=num(p.whole)||num(p.mins);if(R&&main)train="";if(!m||m>45||/^(str|pow)$/.test(train)&&main)return rest;
  /* A strength goal's other big lifts are practised too: two minutes for them. */
  if(comp&&/^(str|pow)$/.test(train))return Math.min(rest,120);
  /* Older, or with a condition: ninety seconds at least after a big lift. */
  if(careful&&comp&&!main)return Math.min(rest,90);
  return Math.min(rest,main?120:m<=30?(comp?75:60):(comp?90:75));}
/* The parts of the body a day has to keep: legs, a push, a pull. The only lift of its kind in a
   day is not dropped while another can go: strictly timed, twenty minutes had no legs all week. */
function sideOf(e){var m=muscleOf(e.name);return LOWERM[m]?"legs":/^(Chest|Shoulders|Triceps)$/.test(m)?"push":/^(Back|Biceps)$/.test(m)?"pull":"";}
function onlyOne(d,e){var k=sideOf(e);return !!k&&!d.ex.some(function(x){return x!==e&&lifts(x)&&sideOf(x)===k;});}
/* Each day into its time. KEEP and MAINS say what goes last. */
function trimDays(plan,budget){
  /* Over time: drop the last accessory, then a set from each, never a main lift
     or the goal's additions. */
  plan.days.forEach(function(d){
    var guard=0;
    while(d.ex.length&&dayMinutes(d)>budget&&guard++<30){
      var acc=d.ex.filter(function(e){return KEEP.indexOf(e)<0&&!e.bring&&!isActivity(e.name)&&!isCompound(e.name)&&!e.timed&&!TIMED.test(e.name)&&!onlyOne(d,e);});
      if(acc.length>2){d.ex.splice(d.ex.lastIndexOf(acc[acc.length-1]),1);continue;}
      var cut=false;
      for(var k=d.ex.length-1;k>=0&&!cut;k--){var e=d.ex[k];
        if(KEEP.indexOf(e)<0&&!isActivity(e.name)&&e.sets>2){e.sets--;cut=true;}}
      if(!cut)break;}
    /* Still over (owner, 21 Dec: a 30-minute session planned at 40–55): accessories down
       to one, then every set down to two, the main lift included, then the goal's
       additions (jumps, intervals, mobility) last. The time they gave is the time. */
    guard=0;
    while(d.ex.length>1&&dayMinutes(d)>budget&&guard++<40){
      var lifts=d.ex.filter(function(e){return !isActivity(e.name)&&!e.timed&&!TIMED.test(e.name);}),
          acc2=lifts.filter(function(e){return MAINS.indexOf(e)<0&&KEEP.indexOf(e)<0&&!e.bring;});
      var go=acc2.filter(function(e){return !onlyOne(d,e);});
      if(go.length&&acc2.length>1){d.ex.splice(d.ex.lastIndexOf(go[go.length-1]),1);continue;}
      var big=lifts.filter(function(e){return e.sets>2;}).sort(function(a,b){return (MAINS.indexOf(a)>=0)-(MAINS.indexOf(b)>=0);})[0];
      if(big){big.sets--;continue;}
      var ext=d.ex.filter(function(e){return lifts.indexOf(e)<0;});
      if(ext.length){d.ex.splice(d.ex.lastIndexOf(ext[ext.length-1]),1);continue;}
      if(acc2.length&&lifts.length>2){
        /* Two of a kind first (the push-up beside the press), then what is left. */
        var twin=lifts.filter(function(e){return MAINS.indexOf(e)<0&&!e.bring&&!onlyOne(d,e);}),last=twin[twin.length-1]||acc2[0];
        d.ex.splice(d.ex.lastIndexOf(last),1);continue;}
      break;}});}
/* A program in use, fitted to the time they have at the pace they train (engine/watch.js
   overrun): lifts paired where that is allowed, then the least important work goes. → what went. */
function fitToTime(prog,p){
  var sum=function(){var n=0,s=0;prog.days.forEach(function(d){d.ex.forEach(function(e){if(!isActivity(e.name)){n++;s+=num(e.sets);}});});return [n,s];},a=sum();
  KEEP=[];MAINS=[];prog.days.forEach(function(d){var first=true;d.ex.forEach(function(e){if(first&&!isActivity(e.name)&&isCompound(e.name)){MAINS.push(e);KEEP.push(e);first=false;}});});
  if(statusOf(p)!=="new"&&!rulesFor(p)&&!/^(strength|athletic|mobility)$/.test(p.goal))pairUp(prog,false);
  /* Short sessions rest less before they do less, as a new week does. */
  prog.days.forEach(function(d){d.ex.forEach(function(e){if(lifts(e)&&num(e.rest))e.rest=shortRest(num(e.rest),MAINS.indexOf(e)>=0,isCompound(e.name),p,goalOf(p.goal).train);});});
  trimDays(prog,liftMins(p)/paceOf(p));
  prog.days.forEach(function(d){d.ex.forEach(function(e){if(e.grp&&d.ex.filter(function(x){return x.grp===e.grp;}).length<2)delete e.grp;});});
  KEEP=[];MAINS=[];var b=sum();return {ex:a[0]-b[0],sets:a[1]-b[1],paired:prog.days.some(function(d){return d.ex.some(function(e){return e.grp;});})};}

/* ---- the generator ----------------------------------------------------------------
   The chosen split is shaped to the person. In order:
   1. exercises they cannot do with what they own, or that load a sore spot, are
      swapped for the closest stand-in;
   2. sets come from experience, reps, rest and effort from the goal: the first
      compound of a day is its main lift; rir is how many reps to leave in reserve;
   3. the goal's additions go on: jumps first, conditioning or mobility last;
   4. the day is trimmed to the time there is, accessories first, main lifts never.
   Timed holds, core, calves, mobility and cardio keep the preset's own prescription. */
/* The textbook's sets and rest for the goal's adaptation (Table 20-3,
   js/knowledge/acute-variables.js BY_ADAPTATION; owner, 26 Oct: the plan follows the
   knowledge base). Mobility and general fitness have no row of their own and keep the
   level's sets and rest. */
var ADAPT={hyp:"hypertrophy",str:"maximal_strength",pow:"power",end:"stabilization_endurance"};
function adaptOf(goal){var id=ADAPT[goalOf(goal).train];
  return id?BY_ADAPTATION.filter(function(r){return r.adaptation===id;})[0]||null:null;}
function within(v,r){return r?Math.max(num(r.min),Math.min(num(r.max)||v,v)):v;}
function shapePlan(plan,p,gear){
  var AD=adaptOf(p.goal);
  var L=LEVELS[statusOf(p)],T=trainOf(p.goal),limits=limitsOf(p),R=rulesFor(p);
  /* The daily pelvic floor work goes on after this, and has its two minutes. */
  var budget=(liftMins(p)-(pelvicDaily(p)&&!gentle(p)?2:0))/paceOf(p);
  var tired=recoverOf(p)===-1;
  /* A health question ticked in the assessment, or a condition: no jumps, no intervals
     (engine/conditions.js, which holds the effort and the reps too). */
  var screened=!!(R&&R.noPlyo);
  /* From 65 (31 Dec), whatever the goal: no jumps, and a brisk walk or a machine to finish, not intervals (js/knowledge:
     guard against falls, start low). A caution of ours, as the ages above are. */
  var older=num(p.age)>=65;
  var swaps=[];KEEP=[];MAINS=[];
  /* Nordic curls and pistols are not a stand-in for someone in their first years. */
  SKILLED=p.level==="experienced"||p.level==="advanced";SUBS={};
  /* With more than one goal, each training day serves one of them in turn, in week order
     (js/data/goals.js dayGoals, the textbook's undulating plan): it is dosed by that
     goal's style and gets that goal's addition, and says which it is (d.goal). */
  var multi=goalsOf(p).length>1,tds=plan.days.filter(function(d){return d.ex.length;});
  var byWeek=tds.slice().sort(function(a,b){return num((a.wd||[])[0])-num((b.wd||[])[0]);});
  var DG=dayGoals(p,byWeek.length),goalFor=function(d){var i=byWeek.indexOf(d);return i>=0?DG[i]:p.goal;};
  var T0=T,AD0=AD;
  plan.days.forEach(function(d){
    if(!d.ex.length)return;
    var gk=multi?goalFor(d):p.goal,T=multi?trainOf(gk):T0,AD=multi?adaptOf(gk):AD0;
    if(multi)d.goal=gk;else delete d.goal;
    var taken={};d.ex.forEach(function(e){taken[e.name]=1;});
    d.ex=d.ex.map(function(e){
      /* A template's own jumps go the same way: the squat without the jump. */
      if((screened||older)&&JUMPY.test(e.name)){
        var calm=["Bodyweight Squat","Butt Lift (Bridge)"].filter(function(n){return LOWERM[muscleOf(e.name)]&&!taken[n]&&!avoids(n,limits);})[0];
        if(!calm)return null;
        swaps.push([e.name,calm]);taken[calm]=1;var q=JSON.parse(JSON.stringify(e));q.name=calm;q.muscle=muscleOf(calm);delete q.exId;q.lo=10;q.hi=15;return q;}
      if(isActivity(e.name)||(usable(e.name,gear)&&!avoids(e.name,limits)))return e;
      var n=standIn(e.name,gear,limits,taken);
      if(!n)return null;
      swaps.push([e.name,n]);taken[n]=1;
      var c=JSON.parse(JSON.stringify(e));c.name=n;c.muscle=muscleOf(n);delete c.exId;
      /* Your own weight in place of a load: more reps to make it the same work. */
      if((exRec(n)||{}).e==="Bodyweight"&&(exRec(e.name)||{}).e!=="Bodyweight"){c.lo=Math.max(c.lo,8);c.hi=Math.max(c.hi,15);}
      return c;})
      .filter(Boolean);
    var mainDone=false,keep=[];
    d.ex.forEach(function(e){
      var mu=muscleOf(e.name);if(!mu||mu==="Other")mu=e.muscle||"";
      if(isActivity(e.name)||/^(Ankle|Mobility|Cardio|Sports|Core|Calves|Neck)$/.test(mu)||
         TIMED.test(e.name)||patternOf(e.name)==="Conditioning"||JUMPY.test(e.name))return;
      var comp=isCompound(e.name),main=comp&&!mainDone,bw=(exRec(e.name)||{}).e==="Bodyweight";
      if(main){mainDone=true;keep.push(e);MAINS.push(e);}
      e.sets=Math.max(2,(comp?L.sets[0]:L.sets[1])+(main?0:T.sets)-(tired&&!main?1:0));
      /* A beginner starts the main lift a couple of reps lighter than the goal's range. */
      var r=main?T.main:T.acc,nb=p.level==="new"&&T!==trainOf("endurance")?2:0;
      /* Your own body weight is not a load you can set, so its reps stay open. */
      if(!bw){e.lo=r[0]+(main?nb:0);e.hi=r[1]+(main?nb:0);}
      e.rir=main?T.rir[0]:T.rir[1];
      e.rest=round30((main?L.rest[0]:comp?Math.max(90,L.rest[0]-30):L.rest[1])*T.rest);
      /* Into the book's range for the adaptation: sets for every lift; rest in full for
         the main lift, and no longer than the range for the rest. */
      if(AD){e.sets=within(e.sets,AD.sets);
        e.rest=main?within(e.rest,AD.restS):Math.min(e.rest,num(AD.restS&&AD.restS.max)||e.rest);
        if(AD.restS&&e.rest<num(AD.restS.min)&&ADAPT[goalOf(gk).train]==="stabilization_endurance")e.rest=num(AD.restS.min);}
      e.rest=shortRest(e.rest,main,comp,p,goalOf(gk).train);
      });
    var extra=T.add==="plyo"&&!screened&&!older?plyoFor(d,limits,gear):T.add==="cond"&&!screened?older?condFor(gear,limits.concat("knee","ankle")).filter(isActivityEx).map(function(e){e.rpe=5;return e;}):condFor(gear,limits):T.add==="mob"?mobFor(d,limits):[];
    keep=keep.concat(extra);
    d.ex=T.add==="plyo"?extra.concat(d.ex):d.ex.concat(extra);
    KEEP=KEEP.concat(keep);});
  if(pairsFor(p)&&plan.from===BUILT)pairUp(plan,num(p.mins)<=30);
  balance(plan,p,gear,budget,T);
  /* The half steps of recovery (landmarks.js recoverOf): one set less on each day's last
     accessory for six to seven hours of sleep, one more on its first for low stress and
     full nights, where the day has the time (3.88: neither answer moved anything). */
  var rec=recoverOf(p);
  if(rec===-0.5||rec===1)plan.days.forEach(function(d){
    var ac=d.ex.filter(function(e){return MAINS.indexOf(e)<0&&KEEP.indexOf(e)<0&&!isActivity(e.name)&&!e.timed&&!TIMED.test(e.name)&&(rec===1?e.sets<4:e.sets>2);});
    if(!ac.length)return;var x=rec===1?ac[0]:ac[ac.length-1];
    x.sets+=rec===1?1:-1;if(rec===1&&dayMinutes(d)>budget)x.sets--;});
  trimDays(plan,budget);
  /* No muscle over what most people at this experience recover from in a week (owner,
     21 Dec: the audit found a beginner on six days of mobility given 26 sets for the
     back, against 12): the goals that build to a range already stay in it; for the
     others, sets come off the lifts that train it most, never under two, then a lift
     goes. The ceiling is the landmarks' (js/coach/landmarks.js). */
  /* What the trims freed, balanced again within the same time: the week ends where the
     coach's Balance the volume would leave it, so the coach never offers to improve the
     week it just built (owner, 21 Dec: one source of truth). */
  balance(plan,p,gear,budget,T0);
  /* A goal that builds to a range is held under the line the plan check calls too much
     (volume.js: over 1.3 × the ceiling), so the coach never flags the week it built. */
  capWeek(plan,statusOf(p),rangeFor(statusOf(p),goalOf(p.goal).train)?1.3:1);
  /* Last, over everything the week holds now: a health condition's range from the book
     wins over the goal's (engine/conditions.js). */
  if(R)plan.days.forEach(function(d){d.ex.forEach(function(e){
    if(isActivity(e.name))return;
    if((exRec(e.name)||{}).e!=="Bodyweight"&&!TIMED.test(e.name))fitDose(e,R);else if(R.sets&&e.sets>R.sets.max)e.sets=R.sets.max;});});
  /* New from 60: two sets, three reps left; the third comes with the first months. */
  if(startsEasy(p))plan.days.forEach(function(d){d.ex.forEach(function(e){if(isActivity(e.name))return;if(e.sets>2)e.sets=2;if(e.rir!=null)e.rir=Math.max(3,e.rir);});});
  plan.days.forEach(function(d){d.ex.forEach(function(e){delete e.bring;});});
  unpair(plan);
  KEEP=[];MAINS=[];SKILLED=true;SUBS={};
  return swaps;}

function capWeek(plan,level,k){
  var top=Math.floor(ceilingFor(level)*(k||1));
  for(var g=0;g<200;g++){
    var w=weeklySets(plan),over=JUDGED.filter(function(m){return (w[m]||0)>top;})[0];
    if(!over)return;
    /* What they asked to bring up stays while something else can give. */
    var cand=[],held=[];plan.days.forEach(function(d){d.ex.forEach(function(e){
      if(!isActivity(e.name)&&muscleOf(e.name)===over)(e.bring&&e.sets<=2?held:cand).push({d:d,e:e});});});
    /* Over only from the lifts that work it on the side (glutes from squats and hinges). */
    if(!cand.length)plan.days.forEach(function(d){d.ex.forEach(function(e){
      if(!isActivity(e.name)&&!e.bring&&(secondaryOf(e.name)||[]).indexOf(over)>=0)cand.push({d:d,e:e});});});
    if(!cand.length)cand=held;
    if(!cand.length)return;
    cand.sort(function(a,b){return (a.e.bring?1:0)-(b.e.bring?1:0)||b.e.sets-a.e.sets;});
    /* A set off the biggest; else a lift off a day that keeps at least one; else stop. */
    var c=cand.filter(function(x){return x.e.sets>2;})[0];
    if(c){c.e.sets--;continue;}
    var liftsOn=function(x){return x.d.ex.filter(function(e){return !isActivity(e.name);}).length;};
    c=cand.filter(function(x){return liftsOn(x)>2;})[0]||cand.filter(function(x){return liftsOn(x)>1;})[0];
    if(c){c.d.ex.splice(c.d.ex.indexOf(c.e),1);continue;}
    return;}}
/* A program the builder did not make (a template, an import, one built by hand) brought
   into line with a health condition: what it rules out swapped for the closest that fits,
   and every loaded lift into the book's range. dry: count only. → [{from, to}|{name, dose}] */
function conformProgram(sp,p,gear,dry){
  p=p||S.profile||{};var R=rulesFor(p);if(!R||!sp)return [];
  var limits=limitsOf(p),out=[];
  SKILLED=p.level==="experienced"||p.level==="advanced";SUBS={};
  sp.days.forEach(function(d){
    var taken={};d.ex.forEach(function(e){taken[e.name]=1;});
    d.ex=d.ex.map(function(e){
      if(isActivity(e.name))return e;
      var x=e;
      if(avoids(e.name,limits)){var n=standIn(e.name,gear,limits,taken);
        out.push({from:e.name,to:n||null});
        if(dry)return e;
        if(!n)return null;
        taken[n]=1;x=JSON.parse(JSON.stringify(e));x.name=n;x.muscle=muscleOf(n);delete x.exId;}
      var bw=(exRec(x.name)||{}).e==="Bodyweight",was=[x.sets,x.lo,x.hi].join(),c=dry?JSON.parse(JSON.stringify(x)):x;
      if(!bw&&!TIMED.test(x.name))fitDose(c,R);else if(R.sets&&c.sets>R.sets.max)c.sets=R.sets.max;
      if([c.sets,c.lo,c.hi].join()!==was)out.push({name:x.name,dose:true});
      return x;}).filter(Boolean);});
  SKILLED=true;SUBS={};
  return out;}

/* What one more exercise gets, for this person: the same rules as the builder's
   accessories (sets from experience, reps, effort and rest from the goal, then into
   the textbook's range for the goal's adaptation). Used when an exercise is added by
   hand or by the coach, and for the coach's suggestions, so all three agree with the
   plan. {sets, lo, hi, rest, rir} */
function doseFor(name,p){
  p=p||S.profile||{};
  var L=LEVELS[statusOf(p)],T=trainOf(p.goal),AD=adaptOf(p.goal),comp=isCompound(name);
  var e={sets:Math.max(2,(comp?L.sets[0]:L.sets[1])+T.sets),lo:T.acc[0],hi:T.acc[1],rir:T.rir[1],
    rest:round30((comp?Math.max(90,L.rest[0]-30):L.rest[1])*T.rest)};
  if(AD){e.sets=within(e.sets,AD.sets);e.rest=Math.min(e.rest,num(AD.restS&&AD.restS.max)||e.rest);
    if(ADAPT[goalOf(p.goal).train]==="stabilization_endurance")e.rest=Math.max(e.rest,num(AD.restS.min));}
  e.rest=shortRest(e.rest,false,comp,p,goalOf(p.goal).train);
  fitDose(e,rulesFor(p));
  if(startsEasy(p)){e.sets=Math.min(2,e.sets);e.rir=Math.max(3,num(e.rir));}
  return e;}

/* ---- volume per muscle -------------------------------------------------------------
   After shaping, each muscle's weekly sets are brought into the range for the
   lifter's experience (js/engine/volume.js). Short: a set is added to that
   muscle's exercise with the fewest, on a day with time to spare, or, if there is
   none, a familiar accessory is added to the shortest day that suits it. Long: a
   set comes off its accessory with the most. Main lifts and the goal's additions
   are never cut. A few rounds, since a press adds to shoulders as well as chest. */
var KEEP=[],MAINS=[];
var ACC={
  Chest:["Dumbbell Flyes","Cable Crossover","Dumbbell Bench Press","Pushups"],
  Back:["Seated Cable Rows","One-Arm Dumbbell Row","Inverted Row"],
  Shoulders:["Side Lateral Raise","Lateral Raise - With Bands"],
  Biceps:["Dumbbell Bicep Curl","Hammer Curls","Barbell Curl"],
  Triceps:["Triceps Pushdown - Rope Attachment","Dumbbell One-Arm Triceps Extension","Band Skull Crusher","Bench Dips"],
  Quads:["Leg Extensions","Goblet Squat","Dumbbell Squat","Bodyweight Squat"],
  Hamstrings:["Seated Leg Curl","Lying Leg Curls","Stiff-Legged Dumbbell Deadlift"],
  Glutes:["Barbell Hip Thrust","Butt Lift (Bridge)","Glute Kickback"]
};
function lifts(e){return !isActivity(e.name)&&!TIMED.test(e.name)&&!e.timed;}
function balance(plan,p,gear,budget,T){
  /* Only a goal trained for muscle has a floor to build up to (js/coach/landmarks.js
     rangeFor); every goal is kept under the ceiling. */
  var r=rangeFor(statusOf(p),goalOf(p.goal).train)||[0,(RANGE[statusOf(p)])[1]],limits=limitsOf(p);
  /* A muscle asked for is built above the middle of its range in a template too (the
     builder already builds to the top of it). */
  var bring=plan.from&&plan.from!==BUILT?focusMuscles(p.focus):[];
  for(var it=0;it<30;it++){
    var w=weeklySets(plan),changed=false;
    /* A press is never topped up past three sets on a sore shoulder (owner, 24 Dec): the
       missing sets go to other work, or stay missing. */
    var top=function(e,n){return limits.indexOf("shoulder")>=0&&movementOfEx(e.name)==="hpush"?Math.min(n,3):n;};
    for(var q=0;q<JUDGED.length&&!changed;q++){
      var m=JUDGED[q],s=w[m]||0,lo=bring.indexOf(m)>=0?Math.max(r[0],Math.round((r[0]+r[1])/2)+1):r[0];
      if(s<lo){
        /* A main lift can take a fifth set, an accessory a fourth; the goal's
           additions are left as they are. */
        var cand=[];
        plan.days.forEach(function(d){
          if(!d.ex.length||dayMinutes(d)+3>budget)return;
          d.ex.forEach(function(e){
            var isMain=MAINS.indexOf(e)>=0;
            if(lifts(e)&&muscleOf(e.name)===m&&e.sets<top(e,isMain?5:4)&&(isMain||KEEP.indexOf(e)<0))cand.push(e);});});
        cand.sort(function(a,b){return a.sets-b.sets;});
        if(cand.length){cand[0].sets++;changed=true;break;}
        /* The best for this person that the week does not hold yet, a single-joint one first (a
           top-up, not another heavy lift); else the short list. */
        var inWk={};plan.days.forEach(function(d){d.ex.forEach(function(e){inWk[e.name]=1;});});
        var cs=candidates(m,gear,p,helpersFor(p)).filter(function(c){return !inWk[c.n];});
        var n=(cs.filter(function(c){return c.i;})[0]||cs[0]||{}).n
          ||(ACC[m]||[]).filter(function(x){return EXDB&&EXDB[x]&&usable(x,gear)&&!avoids(x,limits);})[0];
        if(!n){
          /* Nothing they own trains it by itself (the biceps with no weights): more of the
             lifts that work it on the side (chin-ups), while their own muscle stays inside
             its range. Only for a muscle the plan check would call short (volume.js). */
          if(s>=lo*0.7)continue;
          var via=[];
          plan.days.forEach(function(d){
            if(!d.ex.length||dayMinutes(d)+3>budget)return;
            d.ex.forEach(function(e){var mu=muscleOf(e.name);
              if(lifts(e)&&(secondaryOf(e.name)||[]).indexOf(m)>=0&&e.sets<top(e,5)&&(MAINS.indexOf(e)>=0||KEEP.indexOf(e)<0)&&(w[mu]||0)+1<=r[1])via.push(e);});});
          via.sort(function(a,b){return a.sets-b.sets;});
          if(via.length){via[0].sets++;changed=true;break;}
          continue;}
        /* Only onto a day that trains that half of the body, or the whole of it:
           no chest flyes on leg day. */
        var half=LOWERM[m]?"lower":"upper";
        var days=plan.days.filter(function(d){
          var h=halfOf(d);
          return d.ex.length&&(h===half||h==="both")&&!d.ex.some(function(e){return e.name===n;})&&dayMinutes(d)+7<=budget;});
        days.sort(function(a,b){return dayMinutes(a)-dayMinutes(b);});
        if(!days.length)continue;
        var d=days[0],at=d.ex.length;
        /* In before the goal's closing additions, conditioning or mobility. */
        while(at>0&&KEEP.indexOf(d.ex[at-1])>=0&&(isActivity(d.ex[at-1].name)||TIMED.test(d.ex[at-1].name)||d.ex[at-1].side))at--;
        d.ex.splice(at,0,liftEx(n,3,T.acc[0],T.acc[1],shortRest(round30((LEVELS[statusOf(p)]).rest[1]*T.rest),false,isCompound(n),p,goalOf(p.goal).train),{rir:T.rir[1]}));
        changed=true;}
      else if(s>r[1]*1.15){
        var cut=[];
        plan.days.forEach(function(d){d.ex.forEach(function(e){
          if(lifts(e)&&muscleOf(e.name)===m&&e.sets>2&&KEEP.indexOf(e)<0)cut.push(e);});});
        cut.sort(function(a,b){return b.sets-a.sets;});
        if(cut.length){cut[0].sets--;changed=true;}}}
    if(!changed)break;}}

/* The plan check's "Even out my week", on any program, a coach's included: the
   first compound of each day is its main lift and is left alone; sets go where
   there is time; nothing makes a day longer than the longest one already is, or
   the session length, whichever is more. Returns how many sets and exercises moved. */
function rebalance(prog,p,gear){
  p=p||S.profile;
  var T=trainOf(p.goal),before={};
  KEEP=[];MAINS=[];SKILLED=p.level==="experienced"||p.level==="advanced";SUBS={};
  prog.days.forEach(function(d){var first=true;
    d.ex.forEach(function(e){before[e.id||e.name]=e.sets;
      if(first&&!isActivity(e.name)&&isCompound(e.name)){MAINS.push(e);KEEP.push(e);first=false;}});});
  var longest=Math.max.apply(null,prog.days.map(dayMinutes).concat([0]));
  /* Within the time they said they have, as the builder works (owner, 21 Dec: one source
     of truth): a session is never balanced past it. With no time given, an hour less the
     warm-up, or its longest day if longer, as before. */
  balance(prog,p,gear,num(p.mins)?liftMins(p):Math.max(longest-5,52),T);
  KEEP=[];MAINS=[];SKILLED=true;SUBS={};
  var sets=0,added=0;
  prog.days.forEach(function(d){d.ex.forEach(function(e){
    if(!e.id){e.id=uid();added++;return;}
    sets+=Math.abs(e.sets-(before[e.id]||0));});});
  return {sets:sets,added:added};}

/* The plan for the profile as it stands, not yet saved: what the assessment shows
   before anything is used. id picks a split other than the recommended one. */
/* A week built for the person (js/engine/build.js), from nothing: the default. A
   template is still there for anyone who picks one (the assessment's choices, Coach →
   Training → Programs). */
var BUILT="built";
/* What the person has logged: the exercises they know. */
function logged(){
  var o={},hurt={};(S.sessions||[]).forEach(function(s){(s.entries||[]).forEach(function(e){if(e&&e.name){o[e.name]=1;if(e.pain)hurt[e.name]=(hurt[e.name]||0)+1;}});});
  /* Known, but it hurt twice or more: not reached for on that account. */
  Object.keys(hurt).forEach(function(n){if(hurt[n]>=2)delete o[n];});
  return o;}
/* What they chose for themselves: the starred ones and the ones they made (3.77), which
   a new week, a generated workout and a swap reach for first. */
function liked(){return (S.favs||[]).concat((S.myEx||[]).filter(function(m){return m.m&&m.m!=="Other";}).map(function(m){return m.n;}));}
/* What the week builder needs to know about this person (js/engine/build.js h). */
/* A lift always traded for another (engine/learn.js): the week starts from the one they choose. */
function chosen(k){return learned().filter(function(x){return x.from;}).map(function(x){return x[k];});}
function helpersFor(p){
  return {usable:usable,avoids:avoids,limits:limitsOf(p),kit:S.kit||null,familiar:logged,
    train:function(g){return goalsOf(p).some(function(k){return goalOf(k).train==="hyp";})?"hyp":goalOf(g).train;},
    pool:familiar(),dose:function(n){return doseFor(n,p);},
    favs:liked().concat(chosen("to")),skip:(S.skip||[]).concat(chosen("from")),skilled:p.level==="experienced"||p.level==="advanced",weekdays:function(n){return habitWd(n)||spreadWd(n);},
    /* A desk job counts only where it was asked (the assessment asks it for food). */
    pairs:pairsFor(p),
    sits:p.job==="desk"&&usesFood()};}
/* Why an exercise is in the week the coach built, in its own rules' words (build.js whyFor):
   ["sentence", {…}], or null when it is there only for its muscle, or the week is not the coach's. */
function whyIn(name){
  var pr=split(),p=S.profile||{};if(!pr||!(pr.built||pr.from===BUILT||pr.id===BUILT)||!pr.days.some(function(d){return d.ex.some(function(e){return e.name===name;});}))return null;
  return whyFor(name,p,helpersFor(p));}
/* An exercise for one part of a muscle (js/data/parts.js) into the program: on the day
   that trains its muscle with the fewest minutes, else the lightest day, first in it,
   dosed by that day's goal. The plan check's fix when the week no longer works a part
   they asked for. Returns its name, or null when nothing they can do works it. */
function addPartExercise(sp,pid){
  var p=S.profile,pick=partCandidates(pid,S.gear,p,helpersFor(p)).filter(function(c){
    return !sp.days.some(function(d){return (d.ex||[]).some(function(e){return e.name===c.n;});});})[0];
  if(!pick)return null;
  var m=pid.split(".")[0],tds=sp.days.filter(function(d){return d.ex.length;});
  var withM=tds.filter(function(d){return d.ex.some(function(e){return muscleOf(e.name)===m;});});
  var d=(withM.length?withM:tds).slice().sort(function(a,b){return dayMinutes(a)-dayMinutes(b);})[0];
  if(!d)return null;
  var T=trainOf(d.goal||p.goal),ds=doseFor(pick.n,p),e=exOfList(pick.n,ds.sets||3,T.acc[0],T.acc[1]);
  e.id=uid();e.rir=T.rir[1];
  var firstLift=d.ex.findIndex(function(x){return !isActivity(x.name);});
  d.ex.splice(firstLift<0?0:firstLift,0,e);
  return pick.n;}
function builtProgram(p,gear){
  /* Built to the volume of size training when any of the goals is that (helpersFor train):
     its days need the sets, the other goals' days dose the same skeleton. */
  var w=buildWeek(p,gear,helpersFor(p));
  var plan=makeProgram({id:BUILT,from:BUILT,name:w.name,days:w.days.map(function(d){
    return dayOfList(d.name,d.ex.map(function(e){var hold=TIMED.test(e.name)&&!TIMED_NOT.test(e.name);
      var x=exOfList(e.name,e.sets,hold?20:8,hold?40:12);if(hold)x.timed=true;return x;}));})});
  /* On the weekdays it was built for (the ones they gave, or spread through the week):
     the rest days between a muscle's sessions are where the week puts them. */
  plan.schedule="week";plan.days.forEach(function(d,i){d.wd=[w.days[i].wd];});
  plan.built={targets:w.targets,freq:w.freq};
  return plan;}
/* ---- a ready-made split on the days they gave (3.88) ----------------------------------
   A template rotates (upper, lower, rest, upper …) and took no notice of the days asked
   for: four sessions a week for someone who said two, and never on the weekdays fixed. Its
   training days are laid on those weekdays instead, in its order, starting again when
   there are more weekdays than days. How many of its days are used: as many as there are
   weekdays, or the longest run that leaves the fewest muscles trained two days running.
   → {ds: which training day each weekday gets, miss: big muscles left out, run: muscles
   trained on days next to each other} */
var BIGM=["Chest","Back","Quads","Shoulders","Hamstrings","Glutes"];
/* The days they fixed; else the ones they really train on, when that is as many (engine/learn.js); else
   spread over the week. */
function habitWd(n){var d=trait("days");return d&&d.days.length===n?d.days:null;}
function weekdaysOf(p){return ((p.wd||[]).length>=2?p.wd.slice(0,6).map(Number):habitWd(num(p.days)||3)||spreadWd(Math.max(1,Math.min(6,num(p.days)||3)))).slice().sort(function(a,b){return a-b;});}
function layOut(days,wds){
  var T=days.filter(function(d){return (d.ex||[]).length;}),n=wds.length,best=null;
  var mus=T.map(function(d){var m={};d.ex.forEach(function(e){m[muscleOf(e.name)]=1;});return m;});
  var side=T.map(function(d){var m={};d.ex.forEach(function(e){m[muscleOf(e.name)]=1;(secondaryOf(e.name)||[]).forEach(function(x){m[x]=1;});});return m;});
  for(var k=Math.min(n,T.length);k>=1;k--){
    var ds=wds.map(function(_,i){return i%k;}),miss=0,run=0;
    BIGM.forEach(function(m){if(side.some(function(x){return x[m];})&&!ds.some(function(i){return side[i][m];}))miss++;});
    ds.forEach(function(a,i){var j=(i+1)%n;if(j===i)return;var g=(wds[j]-wds[i]+7)%7;if(g!==1&&g!==6&&g!==0)return;
      BIGM.forEach(function(m){if(mus[a][m]&&mus[ds[j]][m])run++;});});
    var sc=miss*10+run;
    if(!best||sc<best.sc)best={sc:sc,ds:ds,miss:miss,run:run};}
  return best||{ds:[],miss:0,run:0,sc:0};}
function onWeek(plan,p){
  var wds=weekdaysOf(p),T=plan.days.filter(function(d){return d.ex.length;}),lay=layOut(T,wds);
  T.forEach(function(d){d.wd=[];});
  lay.ds.forEach(function(i,j){T[i].wd.push(wds[j]);});
  plan.days=T.filter(function(d){return d.wd.length;});plan.schedule="week";}
/* What they asked to bring up is in the week whichever split it is: a part with nothing
   that works it gets an exercise, on the day that trains its muscle, and one for it is
   the last thing a short session drops (e.bring, taken off again by shapePlan). */
function bringUp(plan,p,gear){
  var h=helpersFor(p),has=function(n){return plan.days.some(function(d){return d.ex.some(function(e){return e.name===n;});});};
  var put=function(m,n,mark){
    var tds=plan.days.filter(function(d){return d.ex.length;}),wm=tds.filter(function(d){return d.ex.some(function(e){return muscleOf(e.name)===m;});});
    if(!tds.length)return;
    var half=LOWERM[m]?"lower":"upper",hd=tds.filter(function(d){var x=halfOf(d);return x===half||x==="both";});
    var d=(wm.length?wm:hd.length?hd:tds).slice().sort(function(a,b){return dayMinutes(a)-dayMinutes(b);})[0];
    var e=exOfList(n,3,8,12);e.bring=mark;d.ex.splice(Math.min(1,d.ex.length),0,e);};
  focusParts(p.focus).forEach(function(pid){
    var hit=null;plan.days.forEach(function(d){d.ex.forEach(function(e){if(!hit&&works(e.name,pid)&&usable(e.name,gear)&&!avoids(e.name,h.limits))hit=e;});});
    if(hit){hit.bring=1;return;}
    var c=partCandidates(pid,gear,p,h).filter(function(x){return !has(x.n);})[0];if(c)put(pid.split(".")[0],c.n,1);});
  focusMuscles(p.focus).forEach(function(m){
    var hit=null;plan.days.forEach(function(d){d.ex.forEach(function(e){if(!hit&&muscleOf(e.name)===m&&usable(e.name,gear)&&!avoids(e.name,h.limits))hit=e;});});
    if(hit){hit.bring=1;return;}
    var c=candidates(m,gear,p,h).filter(function(x){return !has(x.n);})[0];if(c)put(m,c.n,1);});}
/* p0: a profile to build for other than the saved one (a new program of so many days). */
/* What a week was built for, kept with it (meta.setup), so the coach sees when the person's
   answers move on and the week has not (engine/solve.js setupChange). */
/* Which way of choosing the exercises built it: 2 since they are chosen for the person (engine/
   build.js suit, 4.31). A week with no such note was built the old way. */
var HOW=3;
function setupOf(p,gear){var srt=function(l){return (l||[]).slice().sort();};return {how:HOW,status:statusOf(p),focus:srt(p.focus),wd:srt(p.wd),health:srt(p.health),conds:srt(p.conds).concat(birthStage(p)?["birth:"+birthStage(p)]:[]).concat(isPreg(p)?["preg:"+(gentle(p)?"wait":pregLate(p)?"late":"early")]:[]),goal:p.goal||"",train:goalsOf(p).map(function(k){return goalOf(k).train;}).join("+"),level:p.level||"",days:num(p.days)||0,mins:num(p.mins)||0,
  limits:(p.limits||[]).slice().sort(),gear:gear&&gear.length?gear.slice().sort():null,bar:p.bar||null,kit:S.kit?S.kit.slice().sort():null};}
/* gear: the equipment to build for, when not the saved one (engine/solve.js tries others). */
function generatePlan(id,p0,gear){
  gear=gear===undefined?S.gear:gear;
  var p=p0||S.profile, L=LEVELS[statusOf(p)], G=goalOf(p.goal);
  id=id||BUILT;
  var base=id===BUILT?null:PRESETS().filter(function(x){return x.id===id;})[0];
  var plan=base?makeProgram(base):builtProgram(p,gear);
  if(base)onWeek(plan,p);
  if((p.focus||[]).length)bringUp(plan,p,gear);
  plan.tag=L.label.toLowerCase()+" · "+goalsOf(p).map(function(k){return GOALS[k].label.toLowerCase();}).join(" + ")+" · "+p.days+" days";
  /* Cardio asked for after lifting gets its time from the session, not on top of it (3.74,
     js/engine/cardio.js): the lifting is shaped to what is left. */
  var c=p.cardio,room=c&&c.mode==="after"?(num(p.mins)>=60?15:num(p.mins)>=45?10:0):0;
  plan.meta={goal:p.goal,goals2:goalsOf(p).slice(1),phase:G.label,swaps:shapePlan(plan,room?Object.assign({},p,{mins:num(p.mins)-room,whole:num(p.mins)}):p,gear),setup:setupOf(p,gear)};
  /* After a birth and in pregnancy: the pelvic floor on every training day; the first weeks are
     that and little else, whatever program was picked. */
  var bs=gentle(p);
  /* An operation their surgeon has not cleared them from: walking, on the days they chose. */
  if(bs==="surg")plan.days.forEach(function(d){if(d.ex.length){d.name=t("Easy walk");delete d.goal;d.ex=[{name:"Walking",muscle:"Cardio",sets:1,lo:0,hi:0,rest:0,min:15,rpe:3}];}});
  else if(bs)plan.days.forEach(function(d,i){if(d.ex.length){d.name=t("Gentle start");delete d.goal;
    d.ex=[["Slow Pelvic Floor Squeeze",1,10,10,30],["Quick Pelvic Floor Squeeze",1,10,10,30]].concat(bs==="preg"?[]:[["Lying Pelvic Tilt",2,10,10,45],["Heel Slide",2,8,10,45],["Butt Lift (Bridge)",2,8,10,60]])
      .map(function(x){var e=exOfList(x[0],x[1],x[2],x[3]);e.rest=x[4];e.rir=4;return e;});}});
  else if(pelvicDaily(p))plan.days.forEach(function(d){if(d.ex.length&&!d.ex.some(function(e){return /Pelvic Floor/.test(e.name);}))
    d.ex.push.apply(d.ex,["Slow Pelvic Floor Squeeze","Quick Pelvic Floor Squeeze"].map(function(n){var e=exOfList(n,1,10,10);e.rest=30;e.rir=4;return e;}));});
  if(c&&c.mode&&c.mode!=="none")plan.meta.cardio=place(plan,Object.assign({},c,{min:num(c.min)||stepMin(p)},softCardio(p,c)),cardioRoom(p));
  plan.days.forEach(function(d){d.ex.forEach(function(e){if(!e.id)e.id=uid();});});
  return plan;}
/* The room a session has for cardio after its lifting, as the plan is trimmed to it. */
function cardioRoom(p){return {mins:dayMinutes,budget:liftMins(p),top:num(p.mins)||0};}
/* Cardio put into a program already in use, or taken out, by the choice in the profile. */
/* What is left for the heart while a birth, a pregnancy or a symptom rules the rest out: walking, unless
   what they chose is itself safe for them. A list of what is allowed, not of what is not, so a sport
   nobody thought of is never let through: contact, falls and landing are out in any pregnancy, and
   the pool waits until the bleeding has stopped and the wound has closed. */
function softCardio(p,c){var R=rulesFor(p),n=String((c||{}).name||"");if(!n||!R||!(R.surgery||R.birth&&R.noPlyo||pelvicDaily(p)&&R.noPlyo))return {};
  var ok=gentle(p)?/^walk|treadmill walk/i:R.preg?/walk|swim|water|ellip|stationary|recumbent|yoga|stretch|pilates/i:/walk|swim|water|ellip|cycl|bike|spin|yoga|stretch|pilates|row/i;
  return ok.test(n)?{}:{name:"Walking"};}
function placeCardio(sp,c){return place(sp,Object.assign({},c,{min:num(c&&c.min)||stepMin()},softCardio(S.profile,c)),cardioRoom(S.profile));}
function buildPlan(id){
  var plan=generatePlan(id);
  addProgram(plan,true);
  /* The coach's copy of what it built: a change made by hand later is told apart from its
     own (engine/drift.js). */
  rebase(null,true);
  S.plannedWeekly=(LEVELS[statusOf(S.profile)]).weekly;
  saveDB();
  return plan;
}


export {busyAlts, barless, needsBar, weekdaysOf, whyIn, fitToTime, HOW, setupOf, liked, placeCardio, familiar, adaptOf, addPartExercise, helpersFor, AVOID, avoids, conformProgram, limitsOf, BUILT, buildPlan, dayMinutes, doseFor, generatePlan, GOALS, LEVELS, rebalance, shapePlan, splitCandidates, SPLIT_LEVEL, standIn, usable};
