/* Bunyan — the equipment, drawn (3.66; owner, 22 Dec: the reference's equipment list
   with a picture of each, in Bunyan's own line style rather than borrowed art).
   One drawing per kind of kit the library files exercises under (js/data/exercises.js
   EQUIP), on a 48 grid, stroked in currentColor so a theme colours them. */
var GEAR={
  Bodyweight:'<circle cx="24" cy="9" r="4"/><path d="M24 14v14M12 19l12 3l12 -3M24 28l-7 13M24 28l7 13"/>',
  Barbell:'<path d="M5 24h38"/><rect x="9" y="14" width="4" height="20" rx="1.5"/><rect x="35" y="14" width="4" height="20" rx="1.5"/><rect x="14" y="18" width="3" height="12" rx="1"/><rect x="31" y="18" width="3" height="12" rx="1"/>',
  Dumbbell:'<path d="M17 24h14"/><path d="M15 15h-4l-5 4.5v9l5 4.5h4z"/><path d="M33 15h4l5 4.5v9l-5 4.5h-4z"/>',
  Cable:'<path d="M10 6v36M5 42h12M10 8h24"/><circle cx="34" cy="11" r="3"/><path d="M34 14v15M29 29h10"/><rect x="13" y="30" width="9" height="10" rx="1"/><path d="M13 35h9"/>',
  Machine:'<path d="M8 42h30"/><path d="M14 42v-11h16"/><path d="M14 31v-17h-3"/><path d="M30 31l7 -15h4"/><path d="M20 26h6"/>',
  Kettlebell:'<path d="M17 23v-6a7 7 0 0 1 14 0v6"/><circle cx="24" cy="31" r="11"/>',
  Band:'<path d="M15 10c-5 10 -5 19 0 28M33 10c5 10 5 19 0 28"/><path d="M15 38c5 4 13 4 18 0"/><path d="M10 6h10M28 6h10M15 6v4M33 6v4"/>',
  Other:'<circle cx="24" cy="24" r="15"/><path d="M9 24h30M24 9c-6 8 -6 22 0 30M24 9c6 8 6 22 0 30"/>'
};
function gearArt(k,cls){
  return '<svg class="gart'+(cls?" "+cls:"")+'" viewBox="0 0 48 48" aria-hidden="true" focusable="false">'+(GEAR[k]||GEAR.Other)+'</svg>';}
export {gearArt};

/* Artwork is decoration. Match the actual exercises, never a translated title,
   program position, goal or assumed gym. Unknown gear keeps the live figure. */
import {exRec, muscleOf} from "./exercises.js";
import {isActivity} from "./activities.js";


const objects=new Map([
  ["Barbell Bench Press - Medium Grip","bench"],["Barbell Bench Press","bench"],
  ["Hack Squat","hack-squat"],["Romanian Deadlift","barbell"],
  ["Barbell Deadlift","barbell"],["Barbell Squat","barbell"],
  ["Pullups","pull-up"],["Chin-Up","pull-up"],
  ["Running, Treadmill","treadmill"],["Walking, Treadmill","treadmill"],
  ["Jogging, Treadmill","treadmill"]
]);
/* The drawing of exactly this exercise's equipment, or "" (the workout, one at a time). */
function visualOf(name){return objects.get(name)||"";}
function equipment(name){
  const exact=objects.get(name);
  if(exact)return exact;
  const rec=exRec(name);
  if(rec&&rec.e==="Dumbbell")return "dumbbells";
  if(rec&&rec.e==="Barbell")return "barbell";
  return "";
}

/* Give a day's opening lift first choice. Reserve the other opening lifts
   before looking further down a repeated day's exercise list. No persistence. */
function dayObjects(days){
  const used=new Set(),result=new Map();
  function take(day,ex){
    const key=equipment(ex.name);
    if(!key||used.has(key))return false;
    result.set(day,key);used.add(key);return true;
  }
  for(const day of days)if(day.ex.length)take(day,day.ex[0]);
  for(const day of days)if(!result.has(day))day.ex.slice(1).some(ex=>take(day,ex));
  return result;
}

export {dayObjects, visualOf};

/* The picture a program wears (owner, 25 Dec: "each program has its own picture,
   when the user or the app choose the user program it shows on the training page"; and for
   a customised one, a picture from the library or the person's own).

   program.cover (js/schema.js) is what the person chose, and only that:
     "lib:<template id>"   one of the app's pictures
     "own:<photo id>"      their photo, in js/photostore.js, on this phone only
   Missing means Automatic: the template it came from; else the picture of the template it
   is shaped like, read from its exercises and never from its name, so a week the app built
   has a picture too. Nothing is stored for Automatic: change the program and it follows.

   The view decides how a picture looks. This only says which. */

/* One picture for each template (js/data/splits.js PRESETS). */
var COVERS=["ap","arnold","ppl","ul","fb","bw","bro","sl5","db","glute","ppl3","foot","fl"];
var LOWER={Quads:1,Hamstrings:1,Glutes:1,Calves:1,Adductors:1};
var PUSH={Chest:1,Shoulders:1,Triceps:1},PULL={Back:1,Biceps:1};

/* A photo for each workout day (owner, 25 Dec: "different pictures for the different
   workout days … each one is relevant to the day title"), by ChatGPT for the owner:
   img/days/<id>.webp, 3:2. The id is the template's day it was made for; then the exercise
   it shows, its half of the body, and "x" when it needs a gym. A new photo is one line here
   and one in sw.js. */
/* The last five are bare-chested ("bare"): offered to be chosen, never put on a day by the app
   (owner, 26 Dec, of Training's card: "the ones here at the very front need to be not
   revealing"). Long trousers and sleeves lead, taken first where several fit a day equally. */
var DAYPICS=[["fb-1","Wide-Grip Lat Pulldown","pull","x"],["fb-2","Romanian Deadlift","lower","x"],["fb-3","Hack Squat","lower","x"],
  ["bw-1","Pushups","push"],["bw-2","Pullups","pull"],["bw-3","Bodyweight Squat","lower"],
  ["bw-4","Plank","core"],["bro-2","Barbell Deadlift","pull","x"],["bro-3","Standing Military Press","push","x"],
  ["bro-4","Barbell Curl","arms","x"],["sl5-1","Barbell Squat","lower","x"],["sl5-2","Standing Military Press","push","x"],
  ["ppl3-2","Pullups","pull"],["db-1","Goblet Squat","lower"],["db-2","Bulgarian Split Squat","lower"],
  ["db-3","Dumbbell Reverse Lunge","lower"],["foot-1","Trap Bar Deadlift","lower","x"],["foot-2","Front Box Jump","lower"],
  ["foot-3","Running","cardio"],["fl-2","Walking, Treadmill","cardio"],["fl-4","Jogging, Treadmill","cardio"],
  ["bro-1","Barbell Bench Press - Medium Grip","push","x"],["bro-5","Leg Press","lower","x"],["ppl3-1","Seated Dumbbell Press","push"],
  ["ppl3-3","Romanian Deadlift","lower","x"],["glute-1","Barbell Hip Thrust","lower","x"],["glute-2","Seated Machine Row","pull","x"],
  ["glute-3","Hack Squat","lower","x"],["glute-4","Wide-Grip Lat Pulldown","pull","x"],["fl-1","Machine Chest Press","push","x"],
  ["fl-3","Incline Dumbbell Press","push"],["arnold-1","Bent Over Barbell Row","pull","x"],
  ["ap-1","Barbell Incline Bench Press - Medium Grip","push","x"],["ap-2","Romanian Deadlift","lower","x"],["ap-3","Machine Bench Press","push","x"],
  ["ppl-1","Barbell Bench Press - Medium Grip","push","x"],["ppl-2","Barbell Deadlift","pull","x"],["ppl-3","Barbell Squat","lower","x"],
  ["ppl-4","Barbell Incline Bench Press - Medium Grip","push","x"],["ppl-5","Bent Over Barbell Row","pull","x"],["ppl-6","Hack Squat","lower","x"],
  ["ul-1","Barbell Bench Press - Medium Grip","push","x"],["ul-2","Barbell Squat","lower","x"],["ul-3","Incline Dumbbell Press","push"],
  ["ul-4","Hack Squat","lower","x"],
  ["arnold-2","Standing Military Press","push","x","bare"],["arnold-3","Barbell Squat","lower","x","bare"],["arnold-4","Machine Bench Press","push","x","bare"],
  ["arnold-5","Seated Dumbbell Press","push","","bare"],["arnold-6","Hack Squat","lower","x","bare"]];
var AUTO=DAYPICS.filter(function(p){return !p[4];});
function dayPicOk(id){return DAYPICS.some(function(p){return p[0]===id;});}

/* What a chosen cover may be, or null: what arrives from a backup or another phone is checked. */
function coverOk(c){
  var m=typeof c==="string"&&/^(lib|own|day):([A-Za-z0-9_-]{1,60})$/.exec(c);
  return m&&(m[1]==="own"||m[1]==="lib"&&COVERS.indexOf(m[2])>=0||m[1]==="day"&&dayPicOk(m[2]))?c:null;}

/* The template a program is shaped like, from its exercises; null with none. */
function likeTemplate(sp){
  var days=(sp.days||[]).map(function(d){return (d.ex||[]).filter(function(e){return e&&e.name;});}).filter(function(x){return x.length;});
  if(!days.length)return null;
  var lifts=[].concat.apply([],days).filter(function(e){return !isActivity(e.name);});
  if(!lifts.length)return "fl";
  var kit=lifts.map(function(e){var r=exRec(e.name);return r?r.e:"";});
  if(kit.every(function(k){return k==="Bodyweight";}))return "bw";
  if(kit.every(function(k){return k==="Dumbbell"||k==="Bodyweight";}))return "db";
  var push=0,pull=0,lower=0,upper=0;
  days.forEach(function(x){
    var n={push:0,pull:0,lower:0};
    x.forEach(function(e){if(isActivity(e.name))return;var m=muscleOf(e.name);
      if(LOWER[m])n.lower++;else if(PUSH[m])n.push++;else if(PULL[m])n.pull++;});
    var up=n.push+n.pull,all=up+n.lower;if(!all)return;
    /* A day belongs to a half when four in five of its lifts do: one stray lift does not
       make a leg day a full-body one. */
    if(n.lower>=all*.8)lower++;
    else if(up>=all*.8){if(n.push>=up*.65)push++;else if(n.pull>=up*.65)pull++;else upper++;}});
  if(push&&pull)return "ppl";
  if(lower&&(upper||push||pull))return "ul";
  return "fb";}

/* → {kind:"lib",id} · {kind:"own",id} · null when the program has no exercises.
   noOwn: their photo could not be read (another phone, a restored backup): Automatic. */
function coverOf(sp,noOwn){
  if(!sp)return null;
  var c=coverOk(sp.cover),k=c&&c.slice(0,3),id=c&&c.slice(4);
  if(k==="lib"||k==="day"||k==="own"&&!noOwn)return {kind:k,id:id};
  if(!(sp.days||[]).some(function(d){return (d.ex||[]).length;}))return null;
  var from=sp.from||sp.id;
  return {kind:"lib",id:COVERS.indexOf(from)>=0?from:likeTemplate(sp)};}

/* Each day's photo: {day id: {kind,id}}. What the person chose for the day (day.pic) first.
   Then, read from the day's exercises so that it follows a change, a rename or a new order:
   the photo made for that day of its template; a photo of one of its exercises; a photo of
   the same kind of work, with a barbell or a machine only where the day has one. The same
   photo is used twice in a program only when nothing else fits. A day with none (cycling,
   swimming) is not in the answer: the program's picture stands for it. */
var HALF={Chest:"push",Shoulders:"push",Triceps:"push",Back:"pull",Biceps:"arms",Quads:"lower",Hamstrings:"lower",Glutes:"lower",Calves:"lower",Adductors:"lower",Abdominals:"core",Core:"core",Abs:"core"};
function dayPicsOf(sp,noOwn){
  var out={},used={},from=sp&&(sp.from||sp.id),slot=0;
  var days=((sp||{}).days||[]).filter(function(d){return (d.ex||[]).length;});
  days.forEach(function(d){var c=coverOk(d.pic),k=c&&c.slice(0,3);
    if(c&&!(k==="own"&&noOwn)){out[d.id]={kind:k,id:c.slice(4)};if(k==="day")used[c.slice(4)]=1;}});
  days.forEach(function(d){
    slot++;if(out[d.id])return;
    var names=d.ex.map(function(e){return e.name;}),lifts=names.filter(function(n){return !isActivity(n);});
    /* A day of walking or running alone: the photo of that, else of another run or walk. */
    if(!lifts.length){
      var run=AUTO.filter(function(p){return p[2]==="cardio";}),is=run.filter(function(p){return names.indexOf(p[1])>=0;});
      var way=names.filter(function(n){return /\b(walk|run|jog)/i.test(n);})[0],walk=/^walk/i.test(way||""),mill=/treadmill/i;
      var c=is.concat(way?run.filter(function(p){return /^Walk/.test(p[1])===walk;})
        .sort(function(a,b){return (mill.test(b[1])===mill.test(way))-(mill.test(a[1])===mill.test(way));}):[]),go=c.filter(function(p){return !used[p[0]];})[0]||c[0];
      if(go){used[go[0]]=1;out[d.id]={kind:"day",id:go[0]};}
      return;}
    var gym=lifts.some(function(n){var r=exRec(n);return r&&(r.e==="Barbell"||r.e==="Machine"||r.e==="Cable");});
    var count={},best=null;lifts.forEach(function(n){var h=HALF[muscleOf(n)];if(h){count[h]=(count[h]||0)+1;if(!best)best=h;}});
    /* The half most of the day trains leads; level, the first exercise's. */
    Object.keys(count).forEach(function(h){if(count[h]>count[best])best=h;});
    var own=AUTO.filter(function(p){return p[0].replace(/-\d+$/,"")===from&&names.indexOf(p[1])>=0;})
      .sort(function(a,b){return (b[0]===from+"-"+slot)-(a[0]===from+"-"+slot);});
    var shows=[];lifts.forEach(function(n){AUTO.forEach(function(p){if(p[1]===n)shows.push(p);});});
    var like=AUTO.filter(function(p){return p[2]===best&&(gym||!p[3]);});
    /* A photo of an exercise in the day, first of the half the day is about; a plank or a curl
       at the end of a day does not stand for it. */
    var lead=shows.filter(function(p){return p[2]===best;}),all=own.concat(lead,shows.filter(function(p){return p[2]!=="core"&&p[2]!=="arms";}),like,shows);
    var got=all.filter(function(p){return !used[p[0]];})[0]||all[0];
    if(got){used[got[0]]=1;out[d.id]={kind:"day",id:got[0]};}});
  return out;}

/* The picture on Training's card for its day: the day's photo or, over one the app picked,
   the program cover the person chose. A day with no photo wears the program's own picture
   there only if it is a clothed one, else rowing for cardio and a deadlift for the rest. */
var CLOTHED={fl:1,foot:1,glute:1,ul:1};
function frontPic(sp,d,noOwn){
  var c=coverOk(sp.cover);
  if(c&&!d.pic&&!(noOwn&&c.slice(0,3)==="own"))return coverOf(sp);
  var p=dayPicsOf(sp,noOwn)[d.id];if(p)return p;
  p=coverOf(sp,noOwn);if(!p||p.kind!=="lib"||CLOTHED[p.id])return p;
  return {kind:"lib",id:d.ex.length&&d.ex.every(function(e){return isActivity(e.name);})?"fl":"ul"};}

/* A cover's width over its height, and a day photo's. */
var DAY_SHAPE=3/2;
var COVER_SHAPE=360/184;
export {COVERS, COVER_SHAPE, coverOf, coverOk, DAY_SHAPE, dayPicsOf, DAYPICS, frontPic};

/* ---- the equipment library (4.63) ----
   Owner, 27 Dec: "what if someday I bought equipment, shall I retake the assessment? … the app can
   give me the option to search for different types of equipment and make a library of that."
   S.gear keeps the broad kinds the library files exercises under (Dumbbell, Machine…); S.kit, when
   a person has chosen from this list, is exactly what they have, and S.gear follows it (setKit).
   What each exercise needs is its "k" in exercises.json, written by tools/kit (reviewed one by one;
   EXTRAK below for the app's own additions): ids with a space between when all are needed, "/"
   where either will do, "-" for nothing. A sturdy chair, a wall, a step or a partner is nothing.
   No list chosen: the broad kinds alone decide, as before. */

/* id, name, group, kind, other words it is found by (English and Arabic). */
var ITEMS=[
  ["db","Dumbbells","Weights","Dumbbell","dumbell weights adjustable دمبل دمبلز دامبل"],
  ["bb","Barbell and plates","Weights","Barbell","olympic bar بار حديد باربل اوزان"],
  ["ez","EZ bar","Weights","Barbell","curl bar w bar بار متعرج زجزاج"],
  ["trap","Trap bar","Weights","Other","hex bar بار سداسي"],
  ["kb","Kettlebell","Weights","Kettlebell","كيتل بل كتل بيل"],
  ["plate","Weight plates","Weights","Other","disc طارة اقراص طارات"],
  ["med","Medicine ball","Weights","Other","slam ball wall ball كرة طبية"],
  ["belt","Weight belt","Weights","Other","dip belt chain حزام"],
  ["vest","Weighted vest","Weights","Other","فيست سترة"],
  /* Everyday things that do a dumbbell's work (owner, 27 Dec: "does that mean there are no
     alternatives or workarounds? This is the problem Bunyan should solve"): pulls, curls, squats and
     lunges with the arms down. Nothing overhead or above the face. */
  ["bags","Bags or jugs to fill","At home","","backpack water bottle bucket home شنطة ظهر زجاجة مياه جركن جردل"],
  ["bench","Flat bench","Benches and racks","","بنش مستوي مقعد"],
  ["inc","Adjustable bench","Benches and racks","","incline seated بنش مايل متحرك"],
  ["dec","Decline bench","Benches and racks","","sit-up bench بنش منحدر"],
  ["preach","Preacher bench","Benches and racks","","scott curl بنش ارتكاز سكوت"],
  ["rack","Squat rack","Benches and racks","","power rack cage stands حامل سكوات راك قفص"],
  ["bar","Pull-up bar","To hang from","","chin-up doorway عقلة بار"],
  ["dip","Dip bars","To hang from","Other","parallel bars متوازي"],
  ["rings","Rings","To hang from","Other","gymnastic حلقات"],
  ["capt","Captain's chair","To hang from","Other","knee raise tower power tower كرسي رفع الرجل"],
  ["trx","Suspension straps","To hang from","Other","trx احبال تعليق"],
  ["band","Resistance bands","Small kit","Band","loop tube elastic استك مطاط حبل مقاومة"],
  ["loop","Mini loop bands","Small kit","Band","booty hip glute band resistance استك صغير"],
  ["ball","Stability ball","Small kit","Other","swiss exercise ball gym ball كرة سويسرية"],
  ["abw","Ab wheel","Small kit","Other","roller عجلة بطن"],
  ["roller","Foam roller","Small kit","Other","massage فوم رولر اسطوانة"],
  ["jrope","Jump rope","Small kit","Other","skipping حبل نط"],
  ["box","Plyo box","Small kit","Other","step صندوق قفز"],
  ["bal","Balance board","Small kit","Other","لوح توازن"],
  ["bosu","BOSU ball","Small kit","Other","half ball balance بوسو"],
  ["cable","Cable machine","Machines","Cable","pulley crossover functional trainer كيبل كابل بكرة"],
  ["lat","Lat pulldown","Machines","Cable","سحب ظهر لات"],
  ["crow","Seated cable row","Machines","Cable","low row تجديف كيبل"],
  ["smith","Smith machine","Machines","Machine","سميث"],
  ["legpress","Leg press","Machines","Machine","ليج بريس مكبس رجل"],
  ["legext","Leg extension","Machines","Machine","quads فرد رجل امامي"],
  ["seatcurl","Seated leg curl","Machines","Machine","hamstring ثني رجل جالس خلفي"],
  ["legcurl","Leg curl","Machines","Machine","hamstring ثني رجل خلفي"],
  ["hack","Hack squat","Machines","Machine","هاك سكوات"],
  ["pend","Pendulum squat","Machines","Machine","بندول سكوات"],
  ["beltsq","Belt squat","Machines","Machine","سكوات بالحزام"],
  ["seatcalf","Seated calf raise","Machines","Machine","سمانة جالس"],
  ["calfm","Standing calf machine","Machines","Machine","سمانة"],
  ["hipm","Inner and outer thigh machine","Machines","Machine","adductor abductor ضامة مبعدة"],
  ["glutem","Hip thrust machine","Machines","Machine","glute مؤخرة"],
  ["chestm","Chest press machine","Machines","Machine","صدر جهاز"],
  ["shoulderm","Shoulder press machine","Machines","Machine","كتف جهاز"],
  ["latm","Lateral raise machine","Machines","Machine","side delt shoulder رفرفة جانبي كتف"],
  ["pec","Pec deck","Machines","Machine","butterfly fly فراشة تفتيح"],
  ["rowm","Row machine","Machines","Machine","back high low تجديف ظهر جهاز"],
  ["tbar","T-bar row","Machines","Machine","chest supported back تي بار ظهر"],
  ["armm","Biceps curl machine","Machines","Machine","arm preacher باي ذراع"],
  ["trim","Triceps machine","Machines","Machine","arm extension تراي ذراع"],
  ["dipm","Dip machine","Machines","Machine","متوازي جهاز"],
  ["assist","Assisted pull-up machine","Machines","Machine","gravitron عقلة بمساعدة"],
  ["abm","Ab machine","Machines","Machine","crunch بطن جهاز"],
  ["ghd","Back extension bench","Machines","Machine","roman chair ghd glute ham hyperextension اسفل الظهر رومان"],
  ["revhyp","Reverse hyper","Machines","Machine","lower back glutes ريفرس هايبر"],
  ["otherm","Other gym machine","Machines","Machine","lever deadlift shrug جهاز اخر"],
  ["tread","Treadmill","Cardio","Machine","run walk مشاية جري"],
  ["recb","Recumbent bike","Cardio","Machine","cycle seat عجلة بظهر دراجة"],
  ["bike","Exercise bike","Cardio","Machine","spin cycle عجلة دراجة"],
  ["ellip","Elliptical","Cardio","Machine","cross trainer اوربتراك"],
  ["rower","Rowing machine","Cardio","Machine","erg concept2 جهاز تجديف"],
  ["stair","Stair climber","Cardio","Machine","stepper stairmaster سلم"],
  ["sled","Sled","Strength and conditioning","Other","prowler push pull زلاجة"],
  ["ropes","Battle ropes","Strength and conditioning","Other","احبال معركة"],
  ["sandbag","Sandbag","Strength and conditioning","Other","كيس رمل"],
  ["tire","Tyre","Strength and conditioning","Other","tire flip كاوتش اطار"],
  ["hammer","Sledgehammer","Strength and conditioning","Other","mace مرزبة مطرقة"],
  ["farmh","Farmer's walk handles","Strength and conditioning","Other","carry frame rickshaw مقابض حمل"],
  ["climb","Climbing rope","Strength and conditioning","Other","rope climb حبل تسلق"],
  ["bag","Heavy bag","Strength and conditioning","Other","boxing punching كيس ملاكمة"],
  ["chain","Chains","Strength and conditioning","Other","سلاسل"],
  ["axle","Axle bar","Strength and conditioning","Other","thick fat bar بار سميك"],
  ["log","Strongman log","Strength and conditioning","Other","press جذع"],
  ["yoke","Yoke","Strength and conditioning","Other","strongman walk نير"],
  ["stones","Atlas stones","Strength and conditioning","Other","strongman stone احجار"],
  ["keg","Keg","Strength and conditioning","Other","strongman barrel برميل"],
  ["wristr","Wrist roller","Strength and conditioning","Other","forearm ساعد معصم"],
  ["neckh","Neck harness","Strength and conditioning","Other","رقبة"],
  ["strong","Other strongman kit","Strength and conditioning","Other","circus bell conan wheel سترونج مان"]
];
var KITGROUPS=ITEMS.reduce(function(a,x){if(a.indexOf(x[2])<0)a.push(x[2]);return a;},[]);
var KIND={};ITEMS.forEach(function(x){KIND[x[0]]=x[3];});
/* What stands in for another: an adjustable bench lies flat, a barbell's plates are plates. */
var ALSO={bench:["inc"],plate:["bb"]};
/*EXTRAK*/var EXTRAK={"Arm Swings":"-","Assisted Pull-Up Machine":"assist","Bayesian Cable Curl":"cable","Belt Squat":"beltsq","Bird Dog":"-","Bulgarian Split Squat":"db/bags","Burpee":"-","Butterfly Stretch":"-","Cable Lateral Raise":"cable","Cable Woodchopper":"cable","Cable Y-Raise":"cable","Calf Raise Hold":"-","Chest-Supported Dumbbell Row":"db inc","Cobra Stretch":"-","Copenhagen Plank":"-","Cossack Squat":"-","Couch Stretch":"-","Cross-Body Shoulder Stretch":"-","Dead Hang":"bar","Doorway Chest Stretch":"-","Dumbbell Arnold Press":"db","Dumbbell Hip Thrust":"db/bags","Dumbbell Reverse Lunge":"db/bags","Dumbbell Romanian Deadlift":"db/bags","Dumbbell Skull Crusher":"db bench","Dumbbell Spider Curl":"db inc","Dumbbell Walking Lunge":"db/bags","Figure-Four Stretch":"-","Front-to-Back Leg Swings":"-","Glute Bridge Hold":"-","Hanging Knee Raise":"bar","Heel Slide":"-","High Knees":"-","Hip Adduction Machine":"hipm","Hip Thrust Machine":"glutem","Hollow Body Hold":"-","Incline Machine Chest Press":"chestm","Isometric Ankle Eversion":"-","Isometric Ankle Inversion":"-","Jumping Jacks":"-","Kettlebell Swing":"kb","Knee-to-Wall Ankle Mobilisation":"-","L-Sit Hold":"-","Lateral Lunge":"-","Lying Pelvic Tilt":"-","Machine Chest Press":"chestm","Machine Lateral Raise":"latm","Machine Triceps Dip":"dipm","Meadows Row":"bb","Mini Hops":"-","Nordic Hamstring Curl":"-","Overhead Lat Stretch":"-","Pec Deck Fly":"pec","Pendlay Row":"bb","Pendulum Squat":"pend","Pigeon Stretch":"-","Pogo Hops":"-","Push-Up Hold":"-","Quick Pelvic Floor Squeeze":"-","Scapular Push-Up":"-","Seated Machine Row":"rowm","Shoulder Pass-Through":"band","Side-to-Side Leg Swings":"-","Single-Arm Cable Row":"cable","Single-Leg Balance":"-","Single-Leg Calf Raise":"-","Single-Leg RDL Reach":"-","Slow Pelvic Floor Squeeze":"-","Smith Machine Hip Thrust":"smith bench","Spanish Squat Hold":"band","Spiderman Lunge":"-","Split Squat Hold":"-","Standing Quad Stretch":"-","Thoracic Rotation":"-","Walking Knee Hug":"-","Walking Quad Pull":"-","Wall Sit":"-"};/*END*/
function needsOf(name,rec){return rec&&typeof rec.k==="string"?rec.k:EXTRAK[name];}
/* kit: the ids they have. alike: gear is their own list, not another one being tried (a trip, what
   dumbbells would add): of a kind that is only being tried, any item of it will do. */
function meets(k,kit,gear,alike){
  if(k==="-"||!k)return true;
  var has=function(id){return kit.indexOf(id)>=0||(ALSO[id]||[]).some(function(o){return kit.indexOf(o)>=0;});};
  return k.split(" ").every(function(part){return part.split("/").some(function(id){
    var kd=KIND[id];return alike||!kd?has(id):gear.indexOf(kd)>=0;});});}
/* A thing of one use, bought or found on purpose: whoever has it wants it in the week (4.65, owner 27 Dec:
   "the more you add, the more the coach shows flexibility"). A pair of dumbbells or a bench is everywhere
   anyway; a belt squat or an ab wheel was never chosen by anyone's plan. */
var OWNED=/^(ez|trap|vest|belt|dec|preach|dip|rings|capt|trx|loop|ball|abw|smith|legpress|legext|seatcurl|legcurl|hack|pend|beltsq|seatcalf|calfm|hipm|glutem|chestm|shoulderm|latm|pec|rowm|tbar|armm|trim|dipm|assist|abm|ghd|revhyp|otherm|lat|crow)$/;
/* Whether an exercise is done on something of theirs of that sort: every way to do it is one of those. */
function onOwn(k,kit){return !!k&&k!=="-"&&k.split(" ").some(function(p){var w=p.split("/");return w.every(function(id){return OWNED.test(id);})&&w.some(function(id){return kit.indexOf(id)>=0;});});}
/* The cardio they can do on what they have, the easiest on the joints first; null with none. */
var CARDIO=[["bike","Bicycling, Stationary"],["recb","Recumbent Bike"],["ellip","Elliptical Trainer"],["rower","Rowing, Stationary"],["tread","Walking, Treadmill"],["stair","Stairmaster"]];
function cardioOn(kit){var l=CARDIO.filter(function(x){return (kit||[]).indexOf(x[0])>=0;});return l.length?l.map(function(x){return x[1];}):null;}
/* What a hard finisher can be done with, for how long or how many, sets and rest: ours, not the book's. */
var COND=[["ropes","Battling Ropes",5,30,1],["sled","Sled Push",5,20,1],["jrope","Rope Jumping",5,45,1],["bag","Heavy Bag Thrust",5,30,1],["med","Overhead Slam",4,10,0],["hammer","Sledgehammer Swings",4,10,0]];
function condOn(kit){return COND.filter(function(x){return (kit||[]).indexOf(x[0])>=0;}).map(function(x){return {name:x[1],sets:x[2],n:x[3],timed:!!x[4]};});}
/* One item became several (4.65): a list chosen before that has all of them. */
var SPLIT={belt:["vest"],band:["loop"],bal:["bosu"],dip:["capt"],legcurl:["seatcurl"],hack:["pend"],calfm:["seatcalf"],shoulderm:["latm"],rowm:["tbar"],armm:["trim"],ghd:["revhyp"],otherm:["beltsq"],bike:["recb"],
  strong:["sandbag","tire","hammer","farmh","climb","axle","log","yoke","stones","keg"]};
function kitGrown(kit){return kit.concat.apply(kit,kit.map(function(x){return SPLIT[x]||[];})).filter(function(x,i,a){return a.indexOf(x)===i;});}
/* The broad kinds a list of items comes to, for everything that asks by kind. */
function kindsOf(kit){
  var o=["Bodyweight"];ITEMS.forEach(function(x){if(x[3]&&kit.indexOf(x[0])>=0&&o.indexOf(x[3])<0)o.push(x[3]);});return o;}
/* Where the list starts for someone who had only said the kinds. */
var FROM={Dumbbell:["db","inc"],Barbell:["bb","rack","bench"],Kettlebell:["kb"],Band:["band"],Cable:["cable","lat","crow"]};
function kitFrom(gear,bar){
  if(!gear||!gear.length)return ITEMS.map(function(x){return x[0];});
  var o={};gear.forEach(function(g){(FROM[g]||ITEMS.filter(function(x){return x[3]===g;}).map(function(x){return x[0];})).forEach(function(id){o[id]=1;});});
  if(bar==="yes")o.bar=1;
  return ITEMS.map(function(x){return x[0];}).filter(function(id){return o[id];});}
function kitName(id){for(var i=0;i<ITEMS.length;i++)if(ITEMS[i][0]===id)return ITEMS[i][1];return id;}
/* Line drawings on the 48 grid, as js/data/gearart.js. */
var ITEMART={
  db:'<path d="M17 24h14M15 15h-4l-5 4.5v9l5 4.5h4zM33 15h4l5 4.5v9l-5 4.5h-4z"/>',
  bb:'<path d="M4 24h40M12 13v22M17 17v14M36 13v22M31 17v14"/>',
  ez:'<path d="M4 24h9l4 -5l4 5h6l4 -5l4 5h9M9 16v16M39 16v16"/>',
  trap:'<path d="M4 24h8l6 -10h12l6 10l-6 10h-12l-6 -10M36 24h8"/>',
  kb:'<path d="M17 23v-6a7 7 0 0 1 14 0v6"/><circle cx="24" cy="31" r="11"/>',
  plate:'<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="4"/><circle cx="24" cy="24" r="11"/>',
  med:'<circle cx="24" cy="24" r="16"/><path d="M13 13c6 6 6 16 0 22M35 13c-6 6 -6 16 0 22"/>',
  belt:'<path d="M6 18c12 5 24 5 36 0v8c-12 5 -24 5 -36 0zM24 30v5"/><circle cx="24" cy="39" r="4"/>',
  bags:'<path d="M10 18h12v22h-12zM12 18v-5a4 4 0 0 1 8 0v5M28 16h12v24h-12zM31 16v-6h6v6M28 26h12"/>',
  bench:'<path d="M6 20h36v5h-36zM12 25v14M36 25v14M8 39h8M32 39h8"/>',
  inc:'<path d="M8 38h32M14 30h18v4h-18zM30 30l10 -19M20 34v4M33 34l3 4"/>',
  dec:'<path d="M6 16l32 12v5l-32 -12zM12 23v16M34 31v8M38 28v-8h4"/>',
  preach:'<path d="M12 40h24M24 40v-14M14 14l18 12M14 14l-2 4l18 12l2 -4M34 34h6"/>',
  rack:'<path d="M12 6v36M36 6v36M12 8h24M8 42h8M32 42h8M6 20h36M8 16v8M40 16v8"/>',
  bar:'<path d="M6 14h36M10 14v-6M38 14v-6M20 14v10M28 14v10"/><circle cx="24" cy="29" r="4"/><path d="M24 33v7"/>',
  dip:'<path d="M8 18h14M26 18h14M12 18v22M18 18v22M30 18v22M36 18v22M8 40h12M28 40h12"/>',
  rings:'<path d="M16 6v18M32 6v18"/><circle cx="16" cy="31" r="7"/><circle cx="32" cy="31" r="7"/>',
  trx:'<path d="M24 6v8M24 14l-10 18M24 14l10 18M9 32h10l-2 6h-6zM29 32h10l-2 6h-6z"/>',
  band:'<path d="M24 8c14 0 14 32 0 32s-14 -32 0 -32zM24 14c7 0 7 20 0 20s-7 -20 0 -20z"/>',
  ball:'<circle cx="24" cy="24" r="17"/><path d="M8 19c10 5 22 5 32 0M8 29c10 -5 22 -5 32 0"/>',
  abw:'<circle cx="24" cy="24" r="13"/><circle cx="24" cy="24" r="3"/><path d="M4 24h17M27 24h17"/>',
  roller:'<path d="M12 15h24M12 33h24"/><ellipse cx="12" cy="24" rx="5" ry="9"/><path d="M36 15c7 0 7 18 0 18"/><circle cx="12" cy="24" r="2"/>',
  jrope:'<path d="M12 8v10M36 8v10M12 18c-6 28 30 28 24 0"/>',
  box:'<path d="M8 16l16 -8l16 8v18l-16 8l-16 -8zM8 16l16 8l16 -8M24 24v18"/>',
  bal:'<path d="M5 22h38M14 22c0 14 20 14 20 0M10 38h28"/>',
  cable:'<path d="M10 6v36M5 42h12M10 8h24M34 14v15M29 29h10"/><circle cx="34" cy="11" r="3"/><path d="M13 30h9v10h-9"/>',
  lat:'<path d="M24 5v8M8 17l8 -4h16l8 4M8 42v-30M8 42h32M22 30h14v4h-14zM29 34v8"/>',
  crow:'<path d="M6 8v34h36M6 30h14M20 26v8M26 32h14v4h-14zM12 42v-6"/>',
  smith:'<path d="M10 6v36M38 6v36M10 6h28M5 22h38M10 18v8M38 18v8M6 42h8M34 42h8"/>',
  legpress:'<path d="M6 40h36M8 34l10 -12l5 4l-9 12M26 12l14 14M30 28l6 -7"/>',
  legext:'<path d="M10 8v18h16M26 26v12M26 38h10M10 26v16M6 42h16"/><circle cx="38" cy="38" r="3"/>',
  legcurl:'<path d="M5 24h26v5h-26zM10 29v12M26 29v12M31 26c7 0 9 -5 9 -11"/><circle cx="40" cy="12" r="3"/>',
  hack:'<path d="M10 42l22 -34M6 42h34M20 27l8 5M26 17l9 5M32 42v-7h8"/>',
  calfm:'<path d="M12 6v36M8 42h28M12 12h16v5h-16M22 36h14v6"/>',
  hipm:'<path d="M24 8v18M18 26h12M18 26l-9 12M30 26l9 12M24 26v16"/>',
  glutem:'<path d="M6 40h36M8 40v-16h9v16M18 24h20M30 17v14M38 24v16"/>',
  chestm:'<path d="M14 6v22h12M14 28v14M8 42h26M14 16h18M32 11v10"/>',
  shoulderm:'<path d="M14 16v14h12M14 30v12M8 42h26M14 16l6 -8h14M34 4v8"/>',
  pec:'<path d="M24 8v26M16 34h16M24 34v8M24 12h-14v14M24 12h14v14"/>',
  rowm:'<path d="M8 42h32M12 42v-16M20 30h14v12M12 26l16 -10M28 11v10"/>',
  armm:'<path d="M8 42h30M14 42v-16l14 -6v6l-10 5M28 22l8 -12"/><circle cx="37" cy="8" r="3"/>',
  dipm:'<path d="M10 6v36M6 42h34M10 20h20M30 16v8M18 32h14v4h-14zM25 36v6"/>',
  assist:'<path d="M10 6v36M38 6v36M10 8h28M18 8v6M30 8v6M14 30h20v5h-20zM24 35v7"/>',
  abm:'<path d="M10 42h28M14 42v-14h14v14M14 28v-16M14 12h12M26 8v8"/>',
  ghd:'<path d="M6 40h36M14 40l6 -18M34 40v-12M16 20h12v5h-12M30 28h9M33 22v6"/>',
  otherm:'<path d="M8 42h30M14 42v-11h16M14 31v-17h-3M30 31l7 -15h4M20 26h6"/>',
  tread:'<path d="M6 40h34l-4 -5h-26zM36 35l4 -25h-8"/>',
  bike:'<circle cx="14" cy="32" r="8"/><path d="M14 32l8 -14h12M22 18l8 18M34 18l-3 -9h-5M18 14h8M26 40h14M30 36v4"/>',
  vest:'<path d="M16 8c0 8 16 8 16 0l7 5v25h-30v-25zM24 16v22M13 26h6M29 26h6"/>',
  loop:'<ellipse cx="24" cy="24" rx="16" ry="9"/><ellipse cx="24" cy="24" rx="11" ry="5"/>',
  bosu:'<path d="M8 32c0 -22 32 -22 32 0zM5 32h38v5h-38z"/>',
  capt:'<path d="M12 6v36M12 14h10v12h-10M22 20h16M38 20v-5M6 42h22M12 32h8"/>',
  seatcurl:'<path d="M10 8v18h16M10 26v16M6 42h16M26 26c9 0 10 6 8 12"/><circle cx="33" cy="40" r="3"/><path d="M18 20h9"/>',
  pend:'<path d="M8 42h32M12 42v-34h14M26 8l8 24M28 34h12M16 24l10 -4"/><circle cx="26" cy="8" r="3"/>',
  beltsq:'<path d="M6 42h36M10 42v-26M10 24h28M24 24v10M18 14c0 5 12 5 12 0"/><circle cx="24" cy="37" r="3"/>',
  seatcalf:'<path d="M8 26h16v5h-16M12 31v11M8 42h30M24 20h12v5h-12M36 25v12M30 37h10"/>',
  latm:'<path d="M24 8v30M16 38h16M18 26h12M14 22l-7 -8M34 22l7 -8M10 11l-6 5M38 11l6 5"/>',
  tbar:'<path d="M6 40l30 -20M32 14l8 12M6 40h10M22 22l8 10"/><circle cx="38" cy="19" r="6"/>',
  trim:'<path d="M8 42h30M14 42v-18h12M14 24v-14M26 24l10 -10M36 14v14h-6"/><circle cx="36" cy="12" r="3"/>',
  revhyp:'<path d="M8 18h26v5h-26M14 23v19M28 23v19M34 21c6 2 6 12 0 18M8 42h26"/>',
  recb:'<circle cx="36" cy="32" r="7"/><path d="M8 14v18h12l9 -2M8 32v8h28M20 32l8 -10h6"/>',
  sandbag:'<path d="M10 16h28c5 6 5 14 0 20h-28c-5 -6 -5 -14 0 -20zM18 16c0 -6 12 -6 12 0M10 26h28"/>',
  tire:'<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="8"/><path d="M24 6v5M24 37v5M6 24h5M37 24h5M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/>',
  hammer:'<path d="M10 40l20 -22M24 10l14 12l-6 7l-14 -12z"/>',
  farmh:'<path d="M8 32h32M14 26v12M34 26v12M18 32v-10h12v10"/>',
  climb:'<path d="M24 4v36M20 10l8 4M20 17l8 4M20 24l8 4M20 31l8 4"/><circle cx="24" cy="42" r="2"/>',
  axle:'<path d="M4 21h40v6h-40zM12 13v22M36 13v22"/>',
  log:'<rect x="12" y="15" width="24" height="18" rx="9"/><path d="M4 24h8M36 24h8M20 21v6M28 21v6"/>',
  yoke:'<path d="M10 6v36M38 6v36M10 16h28M6 42h8M34 42h8M18 16v4h12v-4"/>',
  stones:'<circle cx="18" cy="28" r="12"/><circle cx="35" cy="33" r="7"/>',
  keg:'<path d="M14 8h20c4 10 4 22 0 32h-20c-4 -10 -4 -22 0 -32zM12 18h24M12 30h24"/>',
  ellip:'<circle cx="14" cy="32" r="8"/><path d="M14 32l22 5M32 38l-4 -28M22 34l-2 -22M8 42h32"/>',
  rower:'<path d="M4 36h40M10 36v5M38 36v5M20 31h8v5M12 30l20 -9"/><circle cx="10" cy="26" r="6"/>',
  stair:'<path d="M6 42h8v-8h8v-8h8v-8h8M38 18v24M12 24l18 -18h6"/>',
  ropes:'<path d="M6 12c6 0 6 8 12 8s6 -8 12 -8s6 8 12 8M6 28c6 0 6 8 12 8s6 -8 12 -8s6 8 12 8"/>',
  sled:'<path d="M6 40h34c3 0 4 -2 4 -4M12 40v-26M30 40v-26M20 40v-10M16 30h9"/>',
  bag:'<path d="M24 4v6M16 10h16v28a8 4 0 0 1 -16 0zM16 18h16"/>',
  chain:'<rect x="17" y="4" width="14" height="16" rx="7"/><rect x="17" y="28" width="14" height="16" rx="7"/><path d="M24 14v20"/>',
  neckh:'<path d="M12 22a12 12 0 0 1 24 0v3h-24zM14 25l10 12l10 -12M24 37v3"/><circle cx="24" cy="42" r="2"/>',
  wristr:'<path d="M6 12h36M24 12v18M18 8v8M30 8v8"/><circle cx="24" cy="36" r="6"/>',
  strong:'<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="9"/><path d="M24 6v5M24 37v5M6 24h5M37 24h5M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/>'
};
function itemArt(id){return '<svg class="gart" viewBox="0 0 48 48" aria-hidden="true" focusable="false">'+(ITEMART[id]||ITEMART.otherm)+'</svg>';}
export {cardioOn, condOn, onOwn, kitGrown, ITEMS, itemArt, KITGROUPS, kindsOf, kitFrom, kitName, meets, needsOf};
