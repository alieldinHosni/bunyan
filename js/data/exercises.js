/* Bunyan — exercises
   The exercise library and its lookups, loaded from exercises.json. */
import {esc} from "../util.js";
import {hasPose, poseSvg} from "./poses.js";
import {FIGS} from "./figures.js";
import {approved as isChecked} from "./mannequin/approved.js";
import {ACTS, actIcon, actInfo, actMuscle, isActivity} from "./activities.js";
import {EXTRA} from "./extra.js";
import {movementOf} from "./movement.js";

/* The person's own data the library needs: exercises they added (myEx), their
   equipment (gear) and favourites (favs). Handed in by app.js at boot, so this data
   module never imports state: the dependency points down, not round in a circle. */
var user=function(){return {};};
function useUserData(get){user=get;}
function myEx(){return user().myEx||[];}

/* ============================================================ exercise library */
/* n=name m=muscle e=equipment c=compound */
var LIB=[];            /* built from exercises.json: every entry has illustrations */
function buildLIB(){
  LIB.length=0;MOVE={};
  if(!EXDB)return;
  Object.keys(EXDB).sort().forEach(function(n){
    var v=EXDB[n];
    LIB.push([n,actMuscle(n)||v.m,v.e,v.c,v.d,v.p,v.x||[]]);
  });
  /* Cardio, sports and classes: logged as time and effort. No photographs. */
  ACTS.forEach(function(a){if(!EXDB[a[0]])LIB.push([a[0],actMuscle(a[0]),"Other",0,"","Conditioning",[]]);});
  /* LIB is rebuilt from exercises.json on every load, so anything the user added
     has to be folded back in or it disappears on the next open. */
  MINE={};
  myEx().forEach(function(m){
    if(EXDB[m.n])return;
    addMine(m);});
  buildIds();
}
/* The person's own exercises, by name (3.67): how each is logged (k: strength, bw,
   side, timed), its kit (e), main muscle (m) and the others it works (x). Read by the
   lookups below, so one behaves like a library exercise everywhere it is counted. */
var MINE={};
/* What the library says of an exercise, for one of theirs too (3.77): its muscle (m),
   kit (e), whether it is a compound lift (c: a big muscle with another helping, or two
   helping) and the picture they took of it (ph). The engine reads exRec, so a lift they
   made is dosed, swapped, rested and planned by the same rules as the library's. */
var BIGM={Chest:1,Back:1,Quads:1,Hamstrings:1,Glutes:1,Shoulders:1};
var PH_RE=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/;
function mineRec(m){var x=(m.x||[]).length;
  return {m:m.m||"Other",e:m.k==="bw"?"Bodyweight":(m.e||"Other"),c:m.k==="timed"?0:x>1||(x&&BIGM[m.m])?1:0,d:"",p:"",x:m.x||[],mine:1};}
function exRec(n){return EXDB&&EXDB[n]||(MINE[n]?mineRec(MINE[n]):undefined);}
function minePhoto(n){var ph=MINE[n]&&MINE[n].ph;return ph&&PH_RE.test(ph)?ph:null;}
function addMine(m){
  delete MOVE[m.n];
  MINE[m.n]=m;
  LIB.push([m.n,m.m||"Other",m.k==="bw"?"Bodyweight":(m.e||"Other"),mineRec(m).c,"","",m.x||[]]);}
/* Another profile on this phone (or a workspace: js/ui/studio.js) has its own (owner, 30 Dec: a photo for an exercise that
   was another profile's was dropped): theirs go out of the library, and these come in. */
function syncMine(){
  if(!EXDB)return;
  for(var i=LIB.length-1;i>=0;i--)if(!EXDB[LIB[i][0]]&&!isActivity(LIB[i][0]))LIB.splice(i,1);
  MINE={};myEx().forEach(function(m){if(!EXDB[m.n])addMine(m);});
  buildIds();}
function customOf(n){return MINE[n]||null;}
/* Browse categories only: never change logging, muscle data, coaching or exercise IDs.
   Activities are authoritative; explicit library patterns beat name heuristics.
   Conditioning's jumps and hops were formerly discoverable only via search. */
var LIB_KINDS=["Strength","Mobility","Isometric","Plyometric","Conditioning","Cardio","Sports","Classes","Other"];
var PLYO_NAME=/\b(jumps?|hops?|bounds?|plyo|leaps?)\b/i;
function libraryKind(l){
  var n=l[0],a=actInfo(n),p=l[5];
  if(n==="Stretching")return "Mobility";
  if(a)return a.grp;
  if(p==="Mobility"||p==="Isometric"||p==="Plyometric")return p;
  if(/\bisometric\b/i.test(n))return "Isometric";
  if(PLYO_NAME.test(n)&&!/jumping jacks/i.test(n))return "Plyometric";
  if(p==="Conditioning")return "Conditioning";
  if(MINE[n]&&MINE[n].k==="timed")return "Other";
  return "Strength";
}
/* Browse only: the catalogue's listed roles, not secondaryOf's inferred coaching
   helpers. An absent secondary list is unknown/not listed, never a positive match. */
function libraryMuscleRole(l,m){
  if(l[1]===m)return "primary";
  return Array.isArray(l[6])&&l[6].indexOf(m)>=0?"secondary":null;
}
function libraryMatchesMuscle(l,m,role){
  if(m==="All")return true;
  var r=libraryMuscleRole(l,m);
  return role==="either"?r!==null:r===(role==="secondary"?"secondary":"primary");
}
/* Stable identity: an entry is known by its slug (v.i), not its name (docs/EXERCISES.md). */
var ID2NAME={};
function buildIds(){
  ID2NAME={};
  if(EXDB)Object.keys(EXDB).forEach(function(n){if(EXDB[n].i)ID2NAME[EXDB[n].i]=n;});
  myEx().forEach(function(m){if(m.id)ID2NAME[m.id]=m.n;});
}
function exIdOf(name){
  if(!name)return null;
  var v=EXDB&&EXDB[name];
  if(v&&v.i)return v.i;
  var mine=myEx().filter(function(m){return m.n===name;})[0];
  if(mine&&mine.id)return mine.id;
  if(isActivity(name))return "act:"+name;
  return null;
}
function nameOfExId(id){
  if(!id)return null;
  if(id.indexOf("act:")===0)return id.slice(4);
  return ID2NAME[id]||null;
}
/* Fill missing ids and heal renamed names, in memory. Returns the sessions whose
   names actually changed, so the caller can persist just those; filled-in ids ride
   along on each record's next ordinary save. */
function reconcileExercises(state){
  if(!exerciseLibraryReady()||!state)return {changedSessions:[],plansChanged:false};
  buildIds();
  var changed=[],plans=false;
  function fix(e,onRename){
    if(!e||!e.name)return;
    if(e.exId){
      var real=nameOfExId(e.exId);
      if(real&&real!==e.name){e.name=real;onRename();}
    }else{
      var id=exIdOf(e.name);
      if(id)e.exId=id;
    }
  }
  var pools=(state.programs||[]).concat(state.myPlan?[state.myPlan]:[],state.userSplits||[]);
  pools.forEach(function(sp){if(!sp)return;
    (sp.days||[]).forEach(function(d){(d.ex||[]).forEach(function(e){fix(e,function(){plans=true;});});});});
  if(state.active)(state.active.entries||[]).forEach(function(e){fix(e,function(){plans=true;});});
  (state.sessions||[]).forEach(function(s){
    var hit=false;
    (s.entries||[]).forEach(function(e){fix(e,function(){hit=true;});});
    if(hit)changed.push(s);});
  return {changedSessions:changed,plansChanged:plans};
}
var EQUIP=["Bodyweight","Barbell","Dumbbell","Cable","Machine","Kettlebell","Band","Other"];
var MUSCLES=["Chest","Back","Shoulders","Biceps","Triceps","Forearms","Quads",
             "Hamstrings","Glutes","Adductors","Calves","Core","Neck","Cardio","Sports"];
var PATTERNS=[
 [/Deadlift|Romanian|RDL|Good Morning|Hip Thrust|Pull Through|Swing|Back Extension|Hyperext/i,"Hinge"],
 [/Squat|Leg Press|Lunge|Step[- ]?Up|Split Squat|Hack|Pistol|Sissy/i,"Squat"],
 [/Row|Pulldown|Pull-Up|Chin-Up|Pullover|Shrug|Pull-Apart|Face Pull/i,"Pull"],
 [/Bench|Press|Push-Up|Dip|Push Press/i,"Push"],
 [/Curl/i,"Elbow flexion"],
 [/Extension|Pushdown|Skull|Kickback/i,"Elbow extension"],
 [/Raise|Fly|Flyes|Delt|Lateral/i,"Isolation"],
 [/Carry|Hold|Plank|Sit|Balance|Hang/i,"Isometric"],
 [/Stretch|Mobil|Rotation|Cat Cow|90\/90|Dislocate/i,"Mobility"],
 [/Crunch|Raise \(|Twist|Woodchop|Dead Bug|Bird Dog|Hollow|Toes to Bar/i,"Core"],
 [/Run|Bike|Row Machine|Jump|Burpee|Sled|Rope|Walk|Swim|Elliptical|Stair/i,"Conditioning"]
];
function patternOf(n){
  if(isActivity(n))return "Conditioning";
  var v=EXDB&&EXDB[n];
  if(v&&v.p)return v.p;
  for(var i=0;i<PATTERNS.length;i++)if(PATTERNS[i][0].test(n))return PATTERNS[i][1];
  return "Isolation";}
var SECONDARY={
  Chest:{Push:["Triceps","Front delts"]},
  Back:{Pull:["Biceps","Rear delts"],Hinge:["Hamstrings","Glutes","Forearms"]},
  Shoulders:{Push:["Triceps","Upper chest"],Isolation:["Traps"],Pull:["Traps"]},
  Quads:{Squat:["Glutes","Hamstrings"],Isolation:[]},
  Hamstrings:{Hinge:["Glutes","Lower back"],Isolation:["Calves"]},
  Glutes:{Hinge:["Hamstrings","Lower back"],Squat:["Quads"]},
  Biceps:{"Elbow flexion":["Forearms"]},
  Triceps:{"Elbow extension":["Front delts"],Push:["Chest","Front delts"]},
  Core:{Core:["Hip flexors"],Isometric:["Shoulders","Glutes"]},
  Calves:{Isolation:[]}
};
var MV=Object.create(null);
function secondaryOf(n){
  if(MINE[n])return (MINE[n].x||[]).slice();
  var v=EXDB&&EXDB[n];
  if(v&&v.x&&v.x.length)return v.x;
  /* The pelvic floor and the deep stomach muscles (data/extra.js): the squeeze is nothing else. */
  if(/pelvic floor/i.test(n))return [];
  if(n==="Lying Pelvic Tilt")return ["Glutes"];
  if(n==="Heel Slide")return ["Hip flexors"];
  var m=muscleOf(n),p=patternOf(n);
  /* A raise is filed as a push, but it is not a press: the arm swings up on its own,
     with the traps, not the triceps and chest. */
  /* What a name and muscle move like never changes: the rules are read once each (3.82). */
  var mk=n+"|"+m,mv=MV[mk];if(mv===undefined)mv=MV[mk]=movementOf(n,m);
  if(m==="Shoulders"&&mv==="raise")p="Isolation";
  /* a shrug only lifts the shoulders: the grip holds, nothing else pulls */
  if(mv==="shrug")return ["Forearms"];
  var byM=SECONDARY[m];
  if(byM&&byM[p])return byM[p];
  if(byM){var k=Object.keys(byM)[0];return byM[k]||[];}
  return [];}
var HARD=/Pistol|Handstand|Nordic|Muscle-Up|Snatch|Deficit|Sissy|L-Sit|Ab Wheel|Archer|Zercher|Wall Walk|Glute Ham/i;
var EASY=/Machine|Cable|Assisted|Seated|Smith|Band|Stretch|Walk|Plank|Bodyweight Squat|Push-Ups/i;
function difficultyOf(n){
  if(isActivity(n))return "";
  var v=EXDB&&EXDB[n];
  if(v&&v.d)return v.d;
  if(HARD.test(n))return "Advanced";
  if(isCompound(n)&&/Barbell|Deadlift|Squat|Bench|Overhead Press|Row|Clean/i.test(n))return "Intermediate";
  if(EASY.test(n))return "Beginner";
  return "Intermediate";}
var EXDB=null, EXDB_READY=false, EXDB_PENDING=null;
/* One fixed commit of the photo library, not its latest: a change there cannot alter or
   remove a picture here. All 1,756 photos the app uses were checked to exist at it. */
var IMG_BASE="https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@a304abf2afcf2d2e89db658431f2a1ae52b5ebf1/exercises/";
/* Whether setup.json has come. */
var EXINS=null;
/* exercises.json leaves out what follows from the name or is usual, so the first download stays small: the id, no helping
   muscles, not a compound, Beginner. n: the name shown, where the library's own is one nobody says ("Side Bridge"). */
/* And how a muscle is usually trained (5.36): only another movement is written. tools/exercise-photos.py reads this line. */
var USUAL={Core:"Pull",Back:"Pull",Hamstrings:"Hinge",Quads:"Squat",Biceps:"Elbow flexion",Forearms:"Elbow flexion",Triceps:"Elbow extension",Shoulders:"Push",Chest:"Push",Glutes:"Mobility",Calves:"Mobility",Adductors:"Mobility",Neck:"Mobility"};
function fillLib(j){
  Object.keys(j).forEach(function(k){var v=j[k];if(!v||typeof v!=="object")return;
    if(!v.i)v.i=k.replace(/ /g,"_").replace(/[^\w-]/g,"");if(!v.x)v.x=[];if(!v.c)v.c=0;if(!v.d)v.d="Beginner";if(!v.p&&USUAL[v.m])v.p=USUAL[v.m];});
  return j;}
function exerciseLibraryReady(){return EXDB_READY;}
function loadExDB(cb){
  if(EXDB_READY){cb&&cb();return;}
  /* Imports, an interrupted workout and boot-time log reconciliation all need the
     same catalogue. Wait for one request rather than handing early callers no data.
     A later request may retry a failed download, including after coming back online. */
  if(!EXDB_PENDING){
    EXDB_PENDING=Promise.resolve().then(function(){return fetch("exercises.json");})
      .then(function(r){if(r.ok===false)throw Error("Exercise library unavailable");return r.json();})
      .then(function(j){
        if(!j||Array.isArray(j)||typeof j!=="object"||!Object.keys(j).length||
          Object.keys(j).some(function(n){var v=j[n];return !v||typeof v.m!=="string"||typeof v.e!=="string";}))
          throw Error("Invalid exercise library");
        EXDB=fillLib(j);Object.keys(EXTRA).forEach(function(n){if(!EXDB[n])EXDB[n]=EXTRA[n];});
        buildLIB();EXDB_READY=true;loadAlso();
      }).catch(function(){EXDB=Object.assign({},EXTRA);buildLIB();})
      .finally(function(){EXDB_PENDING=null;});
  }
  /* Consumer failures are separate from fetch failures: never discard a successfully
     loaded catalogue or invoke a callback twice because the callback itself threw. */
  return EXDB_PENDING.then(function(){if(cb)cb();});
}
/* Asked for once however many ask; a failure is not kept, so the next exercise opened tries again. */
var EXINS_P=null,EXSET={};
function loadInstructions(cb){
  if(EXINS){cb();return;}
  var get=function(f){return fetch(f).then(function(r){if(!r.ok)throw r.status;return r.json();});};
  /* Bunyan's own words for every exercise, both languages (5.16: the library's long English text is gone). The number
     goes up when many change at once: the copy a phone keeps across releases is shown first (sw.js). */
  var p=EXINS_P=EXINS_P||get("setup.json?6").then(function(j){EXSET=j;EXINS=true;}).catch(function(){}).then(function(){EXINS_P=null;});
  p.then(cb);
}
/* The steps are still to come: the page opens at once and holds their place (js/ui/sheets.js). */
function stepsToCome(n){return !EXINS&&!isActivity(n)&&!MINE[n]&&!(EXDB&&EXDB[n]&&EXDB[n].s);}
/* Fetched quietly while training pages are looked at, after the page itself; kept across releases (sw.js). */
var WARMED=false;
function warmSteps(){if(WARMED||typeof window==="undefined")return;WARMED=true;setTimeout(function(){loadInstructions(function(){});},2500);}
function exMedia(n){return (EXDB&&EXDB[n])||null;}
/* The phrases that say nothing, cut from the library's steps (docs/EXERCISES.md). */
var FILLER=[
  /repeat for the recommended amount/i,
  /return to the starting position/i,
  /^\s*repeat\.?\s*$/i,
  /for the desired (number|amount) of repet/i,
  /^\s*(and )?repeat (the movement|this)\b/i
];
var PAD=[
  /* Unsafe advice in the library's text (27 Dec). */
  [/(?:Tip:\s*)?Allow the weight to hyperextend the lower back[^.]*\.\s*/gi,""],
  [/\bslowly and (?:carefully|under control)\b/gi,"slowly"],
  [/\b(?:make|be) sure (?:that )?(?:you|to)\b/gi,""],
  [/\bas you (?:breathe|exhale|inhale)[^,.]*/gi,""],
  [/\bat this point,?\s*/gi,""],
  [/\bin order to\b/gi,"to"],
  [/\bTip:\s*/gi,""],
  [/\s{2,}/g," "],
  [/\s+([,.])/g,"$1"]
];
/* "This will be your starting position" is dropped, not the step it ends: that step is the setup (27 Dec: 449
   exercises had lost theirs, an incline press began with the bar on its way down). */
var STARTS=/(^|[.!?)]\s*)(?:this|that|it) (?:will be|is) (?:your|the) starting position(?: (?:of|for) (?:the|this) (?:exercise|movement))?\.?/gi;
function trimStep(s){
  s=String(s||"").replace(STARTS,"$1");
  for(var i=0;i<PAD.length;i++)s=s.replace(PAD[i][0],PAD[i][1]);
  s=s.replace(/^[\s,;.]+/,"").trim();
  /* What was cut out ("Tip:") leaves sentences that begin small. */
  if(s)s=(s.charAt(0).toUpperCase()+s.slice(1)).replace(/([.!?]\s+)([a-z])/g,function(m,a,b){return a+b.toUpperCase();});
  return s;
}
/* How it is set up: the bench's angle, the pulley's height, the grip, what stays still. [[label, words]…] or null.
   Written for the exercises the programs use, English and Arabic side by side in setup.json. */
function inAr(){return ((user().prefs||{}).lang)==="ar";}
function exSetup(n){var v=EXSET[n];return v&&v.u?(inAr()?v.U:v.u):null;}
function exSteps(n){
  var own=EXSET[n]&&(inAr()?EXSET[n].H:EXSET[n].h);if(own&&own.length)return own;
  var raw=(EXDB&&EXDB[n]&&EXDB[n].s)||null;
  if(!raw)return null;
  var out=[];
  for(var i=0;i<raw.length;i++){
    var s=String(raw[i]||""),junk=false;
    for(var j=0;j<FILLER.length;j++)if(FILLER[j].test(s)){junk=true;break;}
    if(junk)continue;
    s=trimStep(s);
    if(s.length>3)out.push(s);
  }
  return out.length?out:null;
}
/* How many drawn frames stand in for photographs (docs/EXERCISES.md). */
/* Two keep their stills while their figure is unreviewed; nothing else may be added (docs/EXERCISES.md). */
var STILLS_KEPT={"Machine Chest Press":1,"Seated Machine Row":1};
function exFigs(n){
  var m=exMedia(n); return (m&&m.own&&!m.ph&&m.i&&(isChecked(n)||STILLS_KEPT[n]===1)&&FIGS[m.i])||0;}
/* Bunyan's own photographs (owner, 26 Dec: one man, start and finish, in place of the library's), put in by
   tools/exercise-photos.py once each has been looked at: by exercise id, img/exp/<id>-0.webp, -1.webp and -s.webp. */
var SHOTS="45_Degree_Glute_Hyperextension Alternating_Floor_Press Ankle_Circles Archer_Pull_Up Archer_Push_Up Arm_Circles B_Stance_Hip_Thrust B_Stance_Romanian_Deadlift Band_Chest_Press Band_Curl Band_Face_Pull Band_Good_Morning Band_Lat_Pulldown Band_Pull_Apart Band_Push_Up Band_Seated_Row Band_Standing_Row Band_Triceps_Pushdown Banded_Clamshell Banded_Glute_Bridge Banded_Hip_Thrust Banded_Lateral_Walk Barbell_Bench_Press_-_Medium_Grip Barbell_Curl Barbell_Curl_21s Barbell_Deadlift Barbell_Hip_Thrust Barbell_Incline_Bench_Press_-_Medium_Grip Barbell_Pullover_and_Press Barbell_Reverse_Lunge Barbell_Squat Barbell_Thruster Barbell_Walking_Lunge Bear_Crawl Bear_Plank Behind_the_Back_Cable_Lateral_Raise Bench_Dips Bent_Over_Barbell_Row Bent_Press Bodyweight_Bulgarian_Split_Squat Bodyweight_Calf_Raise Bodyweight_Good_Morning Bodyweight_Reverse_Lunge Bodyweight_Squat Bodyweight_Step_Up Bodyweight_Walking_Lunge Box_Pistol_Squat Butt-Ups Butt_Lift_Bridge Butterfly Cable_Chest_Press Cable_Crossover Cable_Hip_Abduction Cable_Iron_Cross Cable_Reverse_Lunge Cable_Romanian_Deadlift Cable_Rope_Overhead_Triceps_Extension Cable_Seated_Lateral_Raise Cable_Squat Cable_Triceps_Kickback Calf_Stretch_Hands_Against_Wall Carioca_Quick_Step Cat_Stretch Chest_Push_from_3_point_stance Chest_Push_multiple_response Chest_Push_single_response Chest_Push_with_Run_Release Chest_to_Bar_Pull_Up Childs_Pose Chin-Up Clamshell Commando_Pull_Up Crab_Walk Cross_Body_Cable_Triceps_Extension Dead_Bug Decline_Dumbbell_Bench_Press Decline_Dumbbell_Flyes Decline_Push-Up Decline_Smith_Press Deep_Squat_Hold Deficit_Push_Up Devil_s_Press Dips_-_Chest_Version Dragon_Flag Dumbbell_Bench_Press Dumbbell_Bench_Press_with_Neutral_Grip Dumbbell_Clean_and_Press Dumbbell_Curtsy_Lunge Dumbbell_Deadlift Dumbbell_Floor_Flye Dumbbell_Flyes Dumbbell_Front_Squat Dumbbell_Glute_Bridge Dumbbell_Hang_High_Pull Dumbbell_Lateral_Lunge Dumbbell_Push_Press Dumbbell_Seal_Row Dumbbell_Shrug Dumbbell_Snatch Dumbbell_Sumo_Deadlift Dumbbell_Thruster Dumbbell_Z_Press Dynamic_Back_Stretch Dynamic_Chest_Stretch EZ-Bar_Curl Elbow_Circles Elbows_Back External_Rotation_with_Band Face_Pull Farmer_s_Hold Fast_Skipping Fire_Hydrant Freehand_Jump_Squat Frog_Pump Front_Box_Jump Front_Cable_Raise Front_Foot_Elevated_Split_Squat Front_Raise_And_Pullover Glute_Bridge_Walkout Glute_Kickback_Machine Goblet_Carry Goblet_Squat Hack_Squat Half_Kneeling_Landmine_Press Hammer_Curls Hamstring_Stretch Hand_Gripper Hanging_Leg_Raise Hanging_Oblique_Knee_Raise Hanging_Windshield_Wiper Heel_Elevated_Goblet_Squat Heel_to_Toe_Walk Heels_Elevated_Barbell_Squat High_Foot_Leg_Press Hindu_Push_Up Hindu_Squat Hise_Shrug Incline_Dumbbell_Press Incline_Push-Up Incline_Push-Up_Close-Grip Incline_Y_Raise Indian_Club_Swing Inverted_Row Kettlebell_Bottoms_Up_Press Kettlebell_Clean_and_Press Kettlebell_Front_Rack_Carry Kettlebell_Goblet_Reverse_Lunge Kettlebell_Gorilla_Row Knee_Push_Up Kneeling_Hip_Flexor Kneeling_Side_Plank Kroc_Row L_Sit_Pull_Up Landmine_Chest_Press Landmine_Shoulder_Press Landmine_Squat Lateral_Step_Up Lean_Away_Cable_Lateral_Raise Leg_Extensions Leg_Press Linear_Acceleration_Wall_Drill Lu_Raise Lying_Leg_Curls Lying_Leg_Raise Lying_T-Bar_Row Lying_Triceps_Press Lying_Windshield_Wiper Machine_Back_Extension Machine_Bench_Press Machine_Lat_Pulldown Machine_Low_Row Machine_Pullover Machine_Shoulder_Military_Press Man_Maker March_in_Place Marching_Glute_Bridge Middle_Back_Stretch Monster_Walk Mountain_Climbers Neck_Machine Negative_Pull_Up One-Arm_Dumbbell_Row One_Arm_Against_Wall One_Knee_To_Chest Overhead_Carry Pallof_Hold Pallof_Press Paused_Deadlift Paused_Squat Pike_Push_Up Pistol_Squat Plank Plank_Shoulder_Tap Plank_Up_Down Preacher_Curl Prisoner_Squat Prone_Y_T_W_Raise Pullups Pushups Quad_Set Rack_Chins Reeves_Deadlift Reverse_Flyes Reverse_Nordic_Curl Reverse_Plank Reverse_Snow_Angel Roman_Chair_Sit_Up Romanian_Deadlift Safety_Bar_Squat Scapular_Pull-Up Seated_Cable_Fly Seated_Cable_Rows Seated_Calf_Raise Seated_Dumbbell_Calf_Raise Seated_Dumbbell_Press Seated_Floor_Hamstring_Stretch Seated_Incline_Cable_Curl Seated_Knee_Extension Seated_Leg_Curl Seated_March Seated_Wrist_Flexor_Stretch Shadow_Boxing Shoulder_Circles Shoulder_Stretch Shrimp_Squat Side_Bridge Side_Lateral_Raise Side_Lying_Hip_Abduction Single_Arm_Machine_Chest_Press Single_Arm_Straight_Arm_Pulldown Single_Leg_Calf_Press Single_Leg_Dumbbell_Romanian_Deadlift Single_Leg_Hip_Thrust Single_Leg_Leg_Press Single_Leg_Lying_Leg_Curl Single_Leg_Standing_Calf_Machine_Raise Sissy_Squat Sit_to_Stand Smith_Machine_Front_Squat Smith_Machine_Good_Morning Smith_Machine_Reverse_Lunge Smith_Machine_Romanian_Deadlift Smith_Machine_Shrug Smith_Machine_Sumo_Squat Snatch_Grip_Romanian_Deadlift Spiderman_Push_Up Split_Squat_with_Dumbbells Split_Squats Squat_Thrust Standing_Banded_Hip_Abduction Standing_Biceps_Cable_Curl Standing_Biceps_Stretch Standing_Calf_Raises Standing_Hip_Abduction_Machine Standing_Hip_Circles Standing_Hip_Flexors Standing_Lateral_Stretch Standing_Military_Press Standing_Pelvic_Tilt Standing_Soleus_And_Achilles_Stretch Step_Down Step_Jack Stir_the_Pot Straight-Arm_Pulldown Straight_Leg_Raise Suitcase_Carry Superman Tandem_Stance Terminal_Knee_Extension Thigh_Abductor Tibialis_Raise Torso_Rotation_Machine Trap_Bar_Deadlift Trap_Bar_Romanian_Deadlift Tricep_Dumbbell_Kickback Tricep_Side_Stretch Triceps_Pushdown_-_Rope_Attachment Triceps_Stretch Tuck_L_Sit Upper_Back_Stretch V-Bar_Pulldown V_Squat_Machine Vertical_Leg_Press Waiter_Curl Wall_Ball Wall_Handstand_Hold Wall_Push_Up Wall_Slide Weighted_Push_Up Weighted_Sissy_Squat Wide-Grip_Lat_Pulldown Wide_Grip_Barbell_Shrug Wide_Stance_Leg_Press Worlds_Greatest_Stretch Wrist_Circles Z_Press bn_arm_swings bn_bird_dog bn_bulgarian_split_squat bn_burpee bn_butterfly_stretch bn_cable_lateral_raise bn_cable_woodchopper bn_chest_supported_dumbbell_row bn_copenhagen_plank bn_doorway_chest_stretch bn_dumbbell_arnold_press bn_dumbbell_hip_thrust bn_dumbbell_reverse_lunge bn_dumbbell_romanian_deadlift bn_dumbbell_walking_lunge bn_figure_four_stretch bn_front_to_back_leg_swings bn_glute_bridge_hold bn_hanging_knee_raise bn_high_knees bn_hip_thrust_machine bn_kettlebell_swing bn_knee_to_wall_ankle_mobilisation bn_lateral_lunge bn_machine_chest_press bn_nordic_hamstring_curl bn_overhead_lat_stretch bn_pigeon_stretch bn_pogo_hops bn_scapular_push_up bn_seated_machine_row bn_shoulder_pass_through bn_side_to_side_leg_swings bn_single_leg_balance bn_spiderman_lunge bn_standing_quad_stretch bn_thoracic_rotation bn_walking_knee_hug bn_walking_quad_pull";
var SHOTSET={};SHOTS.split(" ").forEach(function(i){if(i)SHOTSET[i]=1;});
function ownShots(n){var i=MINE[n]?null:exIdOf(n);return i&&SHOTSET[i]?i:"";}
/* For the browser tests of the live figure only: an exercise as it is before its photographs are made. */
function noShotsForTest(n){delete SHOTSET[exIdOf(n)];}
function exImg(n,idx){
  if(MINE[n])return minePhoto(n);
  var o=ownShots(n);if(o)return "img/exp/"+o+"-"+(idx?1:0)+".webp";
  var m=exMedia(n); if(!m)return null;
  var f=exFigs(n); if(f)return "img/fig/"+m.i+"-"+Math.min(idx||0,f-1)+".webp";
  if(m.own&&!m.ph)return null;
  return IMG_BASE+(m.own?m.ph:m.i)+"/"+(idx||0)+".jpg";}
/* The list thumbnail: the same first photograph, made small and kept with the app
   (img/ex/, by tools/images.py), so a list of forty rows no longer downloads forty
   full-size photos from the CDN, and works offline once seen. The detail screens
   still show the full photographs (exImg). */
function exThumb(n){
  if(MINE[n])return minePhoto(n);
  var o=ownShots(n);if(o)return "img/exp/"+o+"-s.webp";
  var m=exMedia(n); if(!m)return null;
  if(exFigs(n))return "img/ex/"+m.i+".webp";
  if(m.own&&!m.ph)return null;
  return "img/ex/"+(m.own?m.ph:m.i)+".webp";}
/* One shape for every empty state: an icon, what is missing, and the action that
   fixes it. cta is raw markup so callers can pass whatever button they need. */
var EI={
  dumbbell:'<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/>',
  chart:'<path d="M3 17l5-6 4 4 5-7 4 5"/><path d="M3 21h18"/>',
  plate:'<path d="M6 3v8a3 3 0 003 3v7M6 3v5M9 3v5M18 3c-1.5 2-2 4-2 7h4V3z"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  cloud:'<path d="M6 18h11a4 4 0 000-8 6 6 0 00-11.5 2A3.5 3.5 0 006 18z"/><path d="M2 2l20 20"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'
};
function empty(icon,title,line,cta){
  return '<div class="empty"><div class="empty-i" aria-hidden="true">'
   +'<svg viewBox="0 0 24 24">'+(EI[icon]||EI.dumbbell)+'</svg></div>'
   +'<h3>'+esc(title)+'</h3>'
   +(line?'<p class="tiny">'+esc(line)+'</p>':'')
   +(cta?'<div class="empty-a">'+cta+'</div>':'')
   +'</div>';}
function dumbbellIcon(px){
  return '<svg viewBox="0 0 24 24" width="'+px+'" height="'+px+'" aria-hidden="true">'
    +'<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12" stroke="currentColor" fill="none" '
    +'stroke-width="1.8" stroke-linecap="round"/></svg>';}
/* Placeholder until the picture is in, or for good when it cannot be had (docs/EXERCISES.md, Thumbnails). */
var IMG={};
/* The small picture kept with the app, for a large photo's address; null for any other. */
function smallOf(u){if(/^img\/exp\/.*-[01]\.webp$/.test(u||""))return u.replace(/-[01]\.webp$/,"-s.webp");
  return u&&u.indexOf(IMG_BASE)===0?"img/ex/"+u.slice(IMG_BASE.length).split("/")[0]+".webp":null;}
/* A large picture to show (the exercise's page): its photo, or, once that has failed, the
   small one in the same place; null when neither came. */
function exShot(n,idx){
  var u=exImg(n,idx);
  if(u&&IMG[u]==="x")u=smallOf(u);
  return u&&IMG[u]!=="x"?u:null;}
function shotHtml(n,idx){
  var u=exShot(n,idx);
  return u?'<img class="exshot" src="'+u+'" alt="" decoding="async">':SHOTFALL;}
var SHOTFALL='<i class="shotfall">'+dumbbellIcon(48)+'</i>';
/* A large photo that did not come (no internet, and never seen): the small one takes its
   place at once, never the browser's broken-picture mark. */
function onShot(im,ok){
  var u=im.getAttribute("src"),s=smallOf(u);
  if(ok||!(s||im.classList.contains("exshot")))return;
  IMG[u]="x";
  if(s&&IMG[s]!=="x")im.setAttribute("src",s);
  else if(im.classList.contains("exshot"))im.outerHTML=SHOTFALL;}
function onImg(ev){
  var im=ev.target;
  if(!im||im.tagName!=="IMG"||ev.shown)return;
  ev.shown=true;
  if(!im.classList.contains("thumb")){onShot(im,ev.type==="load");return;}
  var ok=ev.type==="load",w=im.parentNode;
  IMG[im.getAttribute("src")]=ok?"ok":"x";
  /* It can finish after its row has gone. */
  if(!w||!w.classList)return;
  w.classList.remove("skel");w.classList.toggle("failed",!ok);
  if(ok)return;
  /* On a weak connection it is asked for again, three times, further apart; the icon stands in meanwhile (27 Dec). */
  var k=+im.getAttribute("data-try")||0,u=im.getAttribute("src");
  if(k>=3){im.remove();return;}
  im.setAttribute("data-try",k+1);
  setTimeout(function(){if(im.isConnected){im.loading="eager";im.setAttribute("src",u);}},[2000,6000,15000][k]);}
if(typeof document!=="undefined"){
  /* load and error do not bubble, but they can be caught on the way down. */
  document.addEventListener("load",onImg,true);
  document.addEventListener("error",onImg,true);
  window.addEventListener("online",function(){
    for(var k in IMG)if(IMG[k]==="x")delete IMG[k];});}
/* eager: a picture on the first screen of a list, asked for at once (the library's first rows). */
function thumb(n,size,eager){
  size=size||44;
  var box='width:'+size+'px;height:'+size+'px';
  /* An activity reads better as its own glyph than as a treadmill photograph. */
  if(isActivity(n))return '<span class="thumb ph act" style="'+box+'">'
    +actIcon(n,Math.round(size*0.5))+'</span>';
  var u=exThumb(n);
  /* A drill with no photographs but a drawn figure (js/data/poses.js). */
  if(!u&&hasPose(n))return '<div class="thumb ph posed" style="'+box+'">'+poseSvg(n)+'</div>';
  if(!u)return '<div class="thumb ph" style="'+box+'">'
    +dumbbellIcon(Math.round(size*0.5))+'</div>';
  var st=IMG[u],fall='<i class="thumbfall">'+dumbbellIcon(Math.round(size*0.5))+'</i>';
  /* A figure has no ground of its own: it sits on the surface, not on white. */
  var fig=exFigs(n)&&!ownShots(n)?' fig':'';
  if(st==="x"&&typeof navigator!=="undefined"&&navigator.onLine===false)return '<span class="thumbwrap failed" style="'+box+'">'+fall+'</span>';
  return '<span class="thumbwrap'+fig+(st==="ok"?'':st==="x"?' failed':' skel')+'" style="'+box+'">'+fall
    +'<img class="thumb'+fig+'" loading="'+(eager?"eager":"lazy")+'" src="'+u+'" alt="" style="'+box+'"></span>';}
function libFind(n){var v=exRec(n);return v?[n,v.m,v.e,v.c]:null;}
function hasGear(n){
  var gear=user().gear;
  if(!gear||!gear.length)return true;
  var v=exRec(n); if(!v||v.e==="Other"&&v.mine)return true;
  if(v.e==="Bodyweight")return true;
  return gear.indexOf(v.e)>=0;}
/* The favourites' heart (owner, 23 Dec), the same everywhere an exercise is kept. */
var HEART='<svg class="heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572"/></svg>';
function isFav(n){return (user().favs||[]).indexOf(n)>=0;}

/* Exclusions are gone; gear is the only filter left. */
function pickable(n){return hasGear(n);}
/* What kind of record an exercise produces, stored on every new workout entry so
   later readers do not have to infer it from the name: sets of load × reps, timed
   holds (seconds), or an activity (minutes, distance, effort). An exercise can say it itself: l "timed" or
   "strength", u 1 or 0 (one side at a time), one 1 (one dumbbell, held in both hands). */
var TIMED_RE=/Hold|Plank|Wall Sit|Balance|Isometric|Stretch|Dead Hang|L-Sit|Carry|Farmer/i;
/* One side at a time: the reps logged are per side, and a dumbbell's weight is the one
   in that hand. Read from the name, which is where the library says it. */
var UNI_RE=/\b(single|one)[- ]?(arm|leg|hand|legged|armed)\b|\balternat|\bunilateral|split squat|bulgarian|lunge|step[- ]?up|pistol|kickback|concentration curl|side plank|suitcase/i;
function isUnilateral(n){if(MINE[n]&&MINE[n].k)return MINE[n].k==="side";var r=EXDB&&EXDB[n];if(r&&r.u!==undefined)return !!r.u;return !isActivity(n)&&UNI_RE.test(String(n||""));}
/* Two dumbbells at once: a dumbbell exercise that is not one side at a time. Logged
   per hand, its weight is one of the two it moves. */
/* A barbell exercise: its weight is the total, the bar in it (the plates sheet's bar). */
function isBarbell(n){var v=exRec(n);return !!(v&&v.e==="Barbell");}
function pairOfDumbbells(n){var v=exRec(n);return !!(v&&v.e==="Dumbbell")&&!v.one&&!isUnilateral(n);}
function kindOf(n){if(MINE[n]&&MINE[n].k)return MINE[n].k==="timed"?"timed":"strength";var r=EXDB&&EXDB[n];return isActivity(n)?"activity":r&&r.l?r.l:TIMED_RE.test(n||"")?"timed":"strength";}
function muscleOf(n){var a=actMuscle(n);if(a)return a;var v=EXDB&&EXDB[n];return v?v.m:MINE[n]&&MINE[n].m||"Other";}
/* The library first: the copy a plan stored can be wrong ("Other"), and weekly sets group on it (docs/EXERCISES.md). */
function muscleOfEntry(e){
  if(!e)return "Other";
  var m=muscleOf(e.name);
  return (m&&m!=="Other")?m:(e.muscle||"Other");
}
function isCompound(n){var v=exRec(n);return v?!!v.c:/Press|Squat|Deadlift|Row|Pull|Lunge|Dip/i.test(n);}
/* What an exercise does, as a coach says it (js/data/movement.js): "hinge",
   "hpush", "vpull" … Two exercises with the same movement and main muscle train the
   same thing, which is what a swap has to keep. Read once per name, cleared when the
   library reloads. */
var MOVE={};
function movementOfEx(n){
  if(!(n in MOVE))MOVE[n]=movementOf(n,muscleOf(n),(EXDB&&EXDB[n]||{}).p);
  return MOVE[n];}


export {syncMine, alsoNames, fillLib, shownAs, setAlso, exSetup, stepsToCome, warmSteps, onImg, HEART, ownShots, noShotsForTest, addMine, exRec, customOf, exFigs, exThumb, useUserData, alsoKnown, isBarbell, isUnilateral, pairOfDumbbells, exIdOf, nameOfExId, reconcileExercises, kindOf, exAlias, exShort, exVariant, loadable, difficultyOf, empty, EQUIP, EXDB, LIB_KINDS, libraryKind, libraryMatchesMuscle, libraryMuscleRole, exerciseLibraryReady, exImg, exShot, shotHtml, exMedia, exSteps, isCompound, isFav, LIB, libFind, loadExDB, loadInstructions, movementOfEx, muscleOf, muscleOfEntry, MUSCLES, patternOf, pickable, secondaryOf, thumb};

/* Plate maths only means something on a loaded bar. On a machine, a cable or your
   own bodyweight the button was there on every exercise and useful on a handful.
   EZ-bar movements come through exercises.json as Barbell, and the name carries the
   distinction, so both are caught here. */
function loadable(n){
  var v=EXDB&&EXDB[n];
  if(v&&v.e)return v.e==="Barbell";
  return /barbell|\bez\b|e-?z bar|smith/i.test(String(n));
}

/* ---- names: a dash is a variant, brackets another name; display only, the full name stays the key (docs/EXERCISES.md) ---- */
var NPARTS={};
function nameParts(full){
  var k=String(full);
  if(NPARTS[k])return NPARTS[k];
  var alias="",variant="",n=k;
  n=n.replace(/\s*\(([^)]+)\)\s*/g,function(_,inner){alias=inner.trim();return " ";});
  var d=n.split(/\s[-–]\s+/);
  if(d.length>1){n=d[0];variant=d.slice(1).join(" – ").trim();}
  n=n.replace(/\s+/g," ").trim();
  return (NPARTS[k]={name:n||k,variant:variant,alias:alias});
}
/* What else people call a library exercise (js/data/exalso.js): handed in a moment after the start. */
var ALSO={};
function setAlso(a){ALSO=a;}
function loadAlso(){if(typeof window!=="undefined")setTimeout(function(){import("./exalso.js").then(function(m){setAlso(m.ALSO);}).catch(function(){});},1500);}
function shownAs(n){return EXDB&&EXDB[n]&&EXDB[n].n||"";}
function alsoKnown(n){return (shownAs(n)+";"+(ALSO[n]||"")).replace(/;/g,", ");}
function alsoNames(){return ALSO;}
function exShort(n){return nameParts(n).name;}
function exVariant(n){return shownAs(n)?"":nameParts(n).variant;}
function exAlias(n){return nameParts(n).alias;}
