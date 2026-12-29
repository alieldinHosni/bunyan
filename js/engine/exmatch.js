/* Bunyan — an exercise named as people write it, found in the library.
   Its own file (4.87) because the log and the chat need it from the start, and the rest of
   reading a program (splitparse.js) only when one is copied in. */
import {alsoNames, EXDB, LIB, shownAs} from "../data/exercises.js";
import {norm} from "./text.js";

/* ---- names ----------------------------------------------------------------------
   What coaches call a movement, and what the library calls it. Tried before any
   scoring, so the common ones land exactly. Keys are normalised (lower case, plural
   s and punctuation gone). */
var KNOWN={
  "incline bench press":"Barbell Incline Bench Press - Medium Grip",
  "incline barbell bench press":"Barbell Incline Bench Press - Medium Grip",
  "bench press":"Barbell Bench Press - Medium Grip",
  "flat bench press":"Barbell Bench Press - Medium Grip",
  "barbell bench press":"Barbell Bench Press - Medium Grip",
  "incline dumbbell press":"Incline Dumbbell Press",
  "shoulder press machine":"Machine Shoulder (Military) Press",
  "machine shoulder press":"Machine Shoulder (Military) Press",
  "overhead press":"Standing Military Press","ohp":"Standing Military Press",
  "military press":"Standing Military Press",
  "dumbbell shoulder press":"Dumbbell Shoulder Press",
  "machine fly":"Pec Deck Fly","machine flye":"Pec Deck Fly","pec deck":"Pec Deck Fly",
  "cable fly":"Flat Bench Cable Flyes","cable crossover":"Flat Bench Cable Flyes",
  "lateral raise":"Side Lateral Raise","dumbbell lateral raise":"Side Lateral Raise",
  "rope tricep pushdown":"Triceps Pushdown - Rope Attachment",
  "rope pushdown":"Triceps Pushdown - Rope Attachment",
  "tricep pushdown":"Triceps Pushdown","triceps pushdown":"Triceps Pushdown",
  "overhead tricep extension":"Cable Rope Overhead Triceps Extension",
  "skull crusher":"EZ-Bar Skullcrusher",
  "lat pulldown":"Wide-Grip Lat Pulldown","wide grip lat pulldown":"Wide-Grip Lat Pulldown",
  "v grip lat pulldown":"V-Bar Pulldown","v bar lat pulldown":"V-Bar Pulldown","close grip lat pulldown":"Close-Grip Front Lat Pulldown",
  "t bar row chest supported":"Lying T-Bar Row","chest supported t bar row":"Lying T-Bar Row",
  "t bar row":"T-Bar Row with Handle",
  "seated row":"Seated Cable Rows","seated cable row":"Seated Cable Rows","cable row":"Seated Cable Rows",
  "barbell row":"Bent Over Barbell Row","bent over row":"Bent Over Barbell Row",
  "dumbbell row":"One-Arm Dumbbell Row","one arm dumbbell row":"One-Arm Dumbbell Row",
  "rear delt cable cross":"Cable Rear Delt Fly","rear delt fly":"Reverse Flyes","reverse fly":"Reverse Flyes",
  "rear delt cable fly":"Cable Rear Delt Fly","face pull":"Face Pull",
  "cable curl":"Standing Biceps Cable Curl","bicep curl":"Dumbbell Bicep Curl","biceps curl":"Dumbbell Bicep Curl",
  "dumbbell curl":"Dumbbell Bicep Curl","hammer curl":"Hammer Curls","preacher curl":"Preacher Curl",
  "ez bar curl":"EZ-Bar Curl","barbell curl":"Barbell Curl",
  /* The grip turned over (owner, 27 Oct: these came in as exercises of their own). */
  "reverse curl":"Reverse Barbell Curl","reverse barbell curl":"Reverse Barbell Curl","reverse grip curl":"Reverse Barbell Curl",
  "reverse grip barbell curl":"Reverse Barbell Curl","overhand curl":"Reverse Barbell Curl","overhand grip curl":"Reverse Barbell Curl",
  "overhand barbell curl":"Reverse Barbell Curl","overhand grip barbell curl":"Reverse Barbell Curl","pronated curl":"Reverse Barbell Curl",
  "pronated barbell curl":"Reverse Barbell Curl","pronated grip barbell curl":"Reverse Barbell Curl",
  "reverse dumbbell curl":"Standing Dumbbell Reverse Curl","reverse cable curl":"Reverse Cable Curl",
  "wrist curl":"Palms-Up Barbell Wrist Curl Over A Bench","barbell wrist curl":"Palms-Up Barbell Wrist Curl Over A Bench",
  "palms up wrist curl":"Palms-Up Barbell Wrist Curl Over A Bench","seated wrist curl":"Seated Palm-Up Barbell Wrist Curl",
  "seated barbell wrist curl":"Seated Palm-Up Barbell Wrist Curl","dumbbell wrist curl":"Palms-Up Dumbbell Wrist Curl Over A Bench",
  "reverse wrist curl":"Palms-Down Wrist Curl Over A Bench","reverse barbell wrist curl":"Palms-Down Wrist Curl Over A Bench",
  "palms down wrist curl":"Palms-Down Wrist Curl Over A Bench","overhand wrist curl":"Palms-Down Wrist Curl Over A Bench",
  "reverse dumbbell wrist curl":"Palms-Down Dumbbell Wrist Curl Over A Bench","cable wrist curl":"Cable Wrist Curl",
  "seated triceps extension":"Seated Triceps Press","seated tricep extension":"Seated Triceps Press",
  "seated overhead triceps extension":"Seated Triceps Press","seated overhead tricep extension":"Seated Triceps Press",
  "seated dumbbell triceps extension":"Seated Triceps Press","seated dumbbell tricep extension":"Seated Triceps Press",
  "single arm rear delt fly":"Reverse Flyes","one arm rear delt fly":"Reverse Flyes","rear delt raise":"Reverse Flyes",
  "romanian deadlift":"Romanian Deadlift","rdl":"Romanian Deadlift","deadlift":"Barbell Deadlift",
  "squat":"Barbell Squat","back squat":"Barbell Squat","barbell squat":"Barbell Squat","front squat":"Front Barbell Squat",
  "hack squat":"Hack Squat","leg press":"Leg Press","leg extension":"Leg Extensions",
  "seated leg curl":"Seated Leg Curl","lying leg curl":"Lying Leg Curls","leg curl":"Seated Leg Curl",
  "hip thrust":"Barbell Hip Thrust","glute bridge":"Butt Lift (Bridge)",
  "bulgarian split squat":"Bulgarian Split Squat","split squat":"Split Squat with Dumbbells",
  "walking lunge":"Dumbbell Walking Lunge","lunge":"Dumbbell Walking Lunge",
  "calf raise":"Standing Calf Raises","standing calf raise":"Standing Calf Raises","seated calf raise":"Seated Calf Raise",
  "flat press machine":"Machine Bench Press","chest press machine":"Machine Chest Press","machine chest press":"Machine Chest Press",
  "machine bench press":"Machine Bench Press",
  "pull up":"Pullups","pullup":"Pullups","chin up":"Chin-Up","dip":"Dips - Triceps Version","push up":"Pushups",
  "plank":"Plank","side plank":"Side Bridge","farmer carry":"Farmer's Walk","farmer walk":"Farmer's Walk",
  "hanging leg raise":"Hanging Leg Raise","cable crunch":"Cable Crunch",
  "wall sit":"Wall Sit","glute bridge hold":"Glute Bridge Hold",
  "single leg calf raise":"Single-Leg Calf Raise",
  "knee to wall mobilisation":"Knee-to-Wall Ankle Mobilisation","knee to wall mobilization":"Knee-to-Wall Ankle Mobilisation",
  "knee to wall":"Knee-to-Wall Ankle Mobilisation",
  "single leg balance":"Single-Leg Balance",
  "isometric eversion":"Isometric Ankle Eversion","isometric inversion":"Isometric Ankle Inversion",
  "calf raise straight and bent knee":"Standing Calf Raises",
  "single leg rdl reach":"Single-Leg RDL Reach","single leg rdl":"Single-Leg RDL Reach",
  "mini hop":"Mini Hops","calf stretch":"Standing Gastrocnemius Calf Stretch",
  "nordic curl":"Nordic Hamstring Curl","nordic hamstring curl":"Nordic Hamstring Curl",
  "broad jump":"Standing Long Jump","skater jump":"Lateral Bound","skater":"Lateral Bound",
  "squat jump":"Freehand Jump Squat","jump squat":"Freehand Jump Squat",
  "lateral hurdle hop":"Lateral Cone Hops","pogo":"Pogo Hops","pogo jump":"Pogo Hops",
  "jump rope":"Rope Jumping","skipping":"Rope Jumping",
  "leg swing":"Front-to-Back Leg Swings","lateral leg swing":"Side-to-Side Leg Swings",
  "side leg swing":"Side-to-Side Leg Swings","band pass through":"Shoulder Pass-Through",
  "scap push up":"Scapular Push-Up","spiderman stretch":"Spiderman Lunge"
};
/* Words that describe how, not what: kept in the note, left out of the match. */
var NOISE=/\b(isometric|slow|paused?|tempo|light|heavy|controlled|eyes (?:open|closed)|barefoot|forward and lateral|into a wall|with a pause)\b/gi;
function key(s){
  /* Plural to singular for the match only — flyes, raises, curls, hops — by the
     trailing s alone, so "raises" and "raise" meet. Words that only look plural
     (press, cross, biceps, abs) are left as they are. */
  return norm(String(s||"").replace(/[-–—]/g," ")).split(" ").map(function(w){
      if(w==="tricep")return "triceps";if(w==="bicep")return "biceps";
      return w.length>=3&&/s$/.test(w)&&!/(ss|us|is|ceps|abs)$/.test(w)?w.slice(0,-1):w;})
    .join(" ").replace(/\s+/g," ").trim();}
var LIBKEYS=null,KN=null,BYKEY=null,SEEN=null;
function libKeys(){
  if(LIBKEYS&&SEEN===alsoNames())return LIBKEYS;
  LIBKEYS=[];BYKEY={};KN={};
  (LIB||[]).forEach(function(l){var k=key(l[0]);LIBKEYS.push({n:l[0],k:k.split(" ")});if(!BYKEY[k])BYKEY[k]=l[0];});
  Object.keys(KNOWN).forEach(function(k){KN[key(k)]=KNOWN[k];});
  /* The famous names the search knows, whole: the library's own names and the list above come first. */
  (LIB||[]).forEach(function(l){var s=shownAs(l[0]),k=s&&key(s);if(k&&!KN[k]&&!BYKEY[k])KN[k]=l[0];});
  var also=SEEN=alsoNames();
  Object.keys(also).forEach(function(n){also[n].split(";").forEach(function(a){var k=key(a);if(k.indexOf(" ")>0&&!KN[k]&&!BYKEY[k])KN[k]=n;});});
  return LIBKEYS;}
/* The longest run of words, from either end, that is a name we know. */
function knownIn(k){
  if(KN[k])return KN[k];
  var w=k.split(" "),n,hit;
  for(n=w.length-1;n>=2;n--){
    hit=KN[w.slice(0,n).join(" ")]||KN[w.slice(w.length-n).join(" ")];
    if(hit)return hit;}
  return null;}
/* The best library name for what a coach wrote, and how sure that is: "exact" for a
   known name or the library's own, "close" for a strong word match, "" when nothing
   is close enough to offer. */
/* o.lib: the shipped library only, never an exercise of the person's own (whose own
   name would otherwise match itself). */
function matchExercise(raw,o){
  var s=String(raw||"").replace(/\(.*?\)/g," ").replace(/\s[—–-]\s.*$/,"");
  if(EXDB&&EXDB[raw])return {name:raw,conf:"exact"};
  libKeys();
  var lib=!!(o&&o.lib),ok=function(n){return !lib||!!(EXDB&&EXDB[n]);};
  var kFull=key(s),k=key(s.replace(NOISE," ")),k2=key(s.replace(/,.*$/,"").replace(NOISE," "));
  /* The library's own name, however it was capitalised or punctuated. */
  if(BYKEY[kFull]&&ok(BYKEY[kFull]))return {name:BYKEY[kFull],conf:"exact"};
  if(BYKEY[k]&&ok(BYKEY[k]))return {name:BYKEY[k],conf:"exact"};
  /* A name coaches use for it. "T-Bar Row, chest supported" is a T-bar row first and
     a variant second, so the words before the comma are tried as well. */
  var hit=knownIn(kFull)||knownIn(k)||knownIn(k2);
  if(hit&&(EXDB&&EXDB[hit]))return {name:hit,conf:"exact"};
  var qt=k.split(" ").filter(Boolean);if(!qt.length)return {name:"",conf:""};
  var best=null,bs=0;
  libKeys().forEach(function(c){
    if(!ok(c.n))return;
    var hitN=0;qt.forEach(function(q){if(c.k.indexOf(q)>=0)hitN++;});
    if(!hitN)return;
    /* Every word the coach wrote should be there; extra words in the library name
       cost a little, so "Hack Squat" beats "Barbell Hack Squat" for "hack squat". */
    var sc=hitN/qt.length-0.08*(c.k.length-hitN);
    if(sc>bs){bs=sc;best=c.n;}});
  if(best&&bs>=0.75)return {name:best,conf:bs>=0.95?"exact":"close"};
  if(best&&bs>=0.5)return {name:best,conf:"close"};
  return {name:"",conf:""};}

/* The plan's own words say more than the library's name when they hold a word the
   name does not: "eyes closed", "machine", "isometric". "Incline Bench Press" says
   nothing "Barbell Incline Bench Press - Medium Grip" does not. */
function saysMore(raw,name){
  if(!raw||!name)return false;
  var have={};key(name).split(" ").forEach(function(w){have[w]=1;});
  return key(raw).split(" ").some(function(w){return w&&!have[w]&&!/^(and|or|the|a|with|of)$/.test(w);});}

/* ---- the search box ---------------------------------------------------------------
   Every word typed is in what is known of the exercise, in any order; "push-ups", "pushups" and
   "push up" are one word, a plural finds the singular, and "الصدر" finds "صدر". */
function said(s){
  return norm(String(s||"").replace(/[-–—]/g," ")).replace(/\b(push|pull|chin|sit|step|v|get|press) (ups?)\b/g,"$1$2").replace(/\b(pull|push) (downs?)\b/g,"$1$2")
    .replace(/\bdead lift/g,"deadlift").replace(/\bskull crusher/g,"skullcrusher").replace(/\bkick back/g,"kickback").replace(/\bt bar\b/g,"tbar")
    .split(" ").map(function(w){return w.length>=4&&/[^s]s$/.test(w)&&!/(us|is|ceps)$/.test(w)?w.slice(0,-1):w;}).join(" ");}
/* What each exercise is known by, and what was typed last: read once, not for each of a thousand names. */
var SAID=new Map(),ASKED={q:null,w:[]};
function found(q,hay){
  var h=SAID.get(hay);if(h===undefined){if(SAID.size>4000)SAID.clear();SAID.set(hay,h=said(hay));}
  /* Two or three letters only where a word starts: "rdl" is not in "hurdle". */
  if(q!==ASKED.q)ASKED={q:q,w:said(q).split(" ")};
  return ASKED.w.every(function(w){return !w||(w.length<4?(" "+h).indexOf(" "+w)>=0:h.indexOf(w)>=0)||(w.length>4&&/^ال/.test(w)&&h.indexOf(w.slice(2))>=0);});}
/* How well the name itself answers: the one people mean by it, then its own name or another name for it
   whole, then the words side by side. shown: the name on the screen (Arabic, or shortened). */
function nameFit(q,n,shown){
  var k=said(q);if(!k)return 0;
  libKeys();if(KNOWN[k]===n||KN[key(q)]===n)return 4;
  var names=[n,shown,shownAs(n)].concat((alsoNames()[n]||"").split(";")).map(said).filter(Boolean);
  return names.indexOf(k)>=0?3:names.some(function(x){return x.indexOf(k)===0;})?2:names.some(function(x){return (" "+x+" ").indexOf(" "+k+" ")>=0;})?1:0;}

export {found, matchExercise, nameFit, saysMore};
