/* Bunyan — the equipment, drawn (3.66; owner, 22 Dec: the reference's equipment list
   with a picture of each, in Bunyan's own line style rather than borrowed art).
   One drawing per kind of kit the library files exercises under (js/data/exercises.js
   EQUIP), on a 48 grid, stroked in currentColor so a theme colours them. */
var GEAR={
  Bodyweight:'<circle class="f" cx="24" cy="8" r="4.500"/><path d="M24 16v13M11 19l13 -1l13 1M24 29l-7 13M24 29l7 13" stroke-width="3.200"/>',
  Barbell:"bb",Dumbbell:"db",Cable:"cable",Machine:"chestm",Kettlebell:"kb",Band:"band",Other:"ball"};
function gearArt(k,cls){
  return '<svg class="gart'+(cls?" "+cls:"")+'" viewBox="0 0 48 48" aria-hidden="true" focusable="false">'+(ITEMART[GEAR[k]||GEAR.Other]||GEAR[k])+'</svg>';}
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
/* Drawn again in 4.66 (owner, 27 Dec): the frame in line, what the body or the hand touches and the
   weight in solid, all standing on one floor (y 42) of the 48 grid. Q a pad (its box, turned by r about
   its middle), O a solid disc, C a ring, L line, F a solid shape, W a machine's weight tower at x. The squat rack, lat pulldown and pec deck are after ChatGPT's (PR #370). */
function Q(x,y,w,h,r){return '<rect class="f" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+Math.min(2,w/2,h/2)+'"'+(r?' transform="rotate('+r+' '+(x+w/2)+' '+(y+h/2)+')"':'')+'/>';}
function O(x,y,r){return '<circle class="f" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';}
function C(x,y,r){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';}
function L(d,w){return '<path d="'+d+'"'+(w?' stroke-width="'+w+'"':'')+'/>';}
function F(d){return '<path class="f" d="'+d+'"/>';}
function W(x){return '<rect x="'+x+'" y="6" width="10" height="36" rx="2"/>'+Q(x+3,25,4,3.4)+Q(x+3,29.8,4,3.4)+Q(x+3,34.6,4,3.4);}
var ITEMART={
  db:L("M15 24h18")+Q(10,13,6,22)+Q(4.5,17,4,14)+Q(32,13,6,22)+Q(39.5,17,4,14),
  bb:L("M3 24h42")+Q(8,10,4.5,28)+Q(14,15,3.5,18)+Q(35.5,10,4.5,28)+Q(30.5,15,3.5,18),
  ez:L("M3 24h11l3.5-5 4 10h5l4-10 3.5 5h11")+Q(6,12,4.5,24)+Q(37.5,12,4.5,24),
  trap:L("M3 24h10l6-10h10l6 10h10M13 24l6 10h10l6-10")+Q(5,13,4.5,22)+Q(38.5,13,4.5,22),
  kb:L("M17.5 24l1.5-10a5 5 0 0 1 10 0l1.5 10",3.6)+O(24,31.5,11),
  plate:C(24,24,18)+O(24,24,4)+L("M13.5 19a11.6 11.6 0 0 1 8-6.300M34.5 29a11.6 11.6 0 0 1-8 6.3"),
  med:C(24,24,17)+L("M12 12c7 7 7 17 0 24M36 12c-7 7-7 17 0 24M7 24h34"),
  belt:F("M4 13c12 6 28 6 40 0v9c-12 6-28 6-40 0z")+L("M14 26l10 8 10-8")+C(24,38,4.5),
  bags:L("M6 19h16v22H6zM10 19v-4a4 4 0 0 1 8 0v4M32 7h6v6c0 3 4 3 4 7v21H28V20c0-4 4-4 4-7z")+Q(31,27,8,11),
  bench:Q(4,18,40,6.5)+L("M12 25v16M36 25v16M7 41.5h10M31 41.5h10"),
  inc:Q(17,12.5,27,6,-58)+Q(6,28,17,6,8)+L("M14 34v8M28 24l7 18M7 42h34"),
  dec:Q(5,18,39,6.5,18)+L("M11 18v24M36 28v14M6 42h10M31 42h10M6 14v-4h7")+O(14,10,3.2),
  preach:Q(18,17,23,7,38)+L("M27 25v17M12 36v6M7 42h28")+Q(5,30.5,14,5.5),
  rack:L("M12 42V9a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v33M7 42h10M31 42h10M12 32h7M36 32h-7M12 27h5v-3M36 27h-5v-3M3 21h42")+Q(4,14,4.5,14)+Q(39.5,14,4.5,14),
  bar:L("M8 42V9h32v33M4 42h8M36 42h8")+Q(13,6,8.5,6)+Q(26.5,6,8.5,6),
  dip:Q(4,14,17,5.5)+Q(27,14,17,5.5)+L("M8 20v22M17 20v22M31 20v22M40 20v22M5 42h15M28 42h15"),
  rings:L("M14 4v18M34 4v18")+'<circle cx="14" cy="31" r="7.5" stroke-width="3.4"/><circle cx="34" cy="31" r="7.5" stroke-width="3.4"/>',
  trx:L("M24 4v8M12 30l12-18 12 18M12 30l-5 9M12 30l5 9M36 30l-5 9M36 30l5 9")+Q(5,37,14,5)+Q(29,37,14,5),
  band:L("M12 12l-5-4M12 12l5-4M36 12l-5-4M36 12l5-4M12 12v9c0 27 24 27 24 0v-9")+Q(5,4,14,5)+Q(29,4,14,5),
  ball:C(24,24,18)+L("M7.5 18c10 5.5 23 5.5 33 0M7.5 30c10-5.5 23-5.5 33 0"),
  abw:C(24,24,14)+O(24,24,4)+L("M10 24H4M38 24h6")+Q(2,20.5,8,7)+Q(38,20.5,8,7),
  roller:'<ellipse cx="11" cy="24" rx="6" ry="10"/><ellipse class="f" cx="11" cy="24" rx="2.4" ry="4.2"/>'+L("M11 14h26c8 0 8 20 0 20H11M23 20h14M23 28h14"),
  jrope:L("M11 19c-7 29 33 29 26 0")+Q(8,5,6,15)+Q(34,5,6,15),
  box:L("M7 15l17-8 17 8v19l-17 8-17-8zM7 15l17 8 17-8M24 23v19")+Q(12,24.5,7,3.2,25),
  bal:Q(3,17,42,6)+L("M13 23.500a11 11 0 0 0 22 0M9 37h30"),
  cable:W(4)+L("M14 9h17M34 12v13")+C(34,9,3)+Q(27,25,14,5)+L("M4 42h20"),
  lat:L("M5 42V8a2 2 0 0 1 2-2h22a3 3 0 0 1 3 3v7M15 42V6M5 42h38M34 38v4M20 21l5-5h14l5 5")+Q(8,25,4,3.4)+Q(8,29.8,4,3.4)+Q(8,34.6,4,3.4)+Q(18,20,6,4.5,-45)+Q(40,20,6,4.5,45)+Q(20,26.5,10,4.5)+Q(26,33,17,5.5),
  crow:W(4)+L("M14 29h2M21 29h8M37 38v4M4 42h40")+C(18.5,29,2.5)+Q(28,23,4,12)+Q(32,33,13,5.5)+Q(20,33,4,9,14),
  smith:L("M10 5v37M38 5v37M10 7h28M5 42h10M33 42h10M4 21h40M17 7v35M31 7v35",2)+Q(2.5,12,4.5,18)+Q(41,12,4.5,18),
  legpress:L("M5 42h38M24 38L40 12M41 13v29")+Q(1.5,24,20,6,62)+Q(13,34,13,5.5,-14)+Q(22,13,22,5.5,36)+C(41,9,4.5),
  legext:Q(8,8,6,20,-8)+Q(10,28,20,6)+L("M17 34v8M8 42h22M30 32l8 5")+O(39.5,37.5,3.8),
  seatcurl:Q(6,8,6,20,-8)+Q(8,28,19,6)+Q(20,18,13,5)+L("M15 34v8M6 42h22M27 31h10M26 23v5")+O(40,31,3.8),
  legcurl:Q(4,24,28,6.5)+L("M10 31v11M27 31v11M6 42h26M32 28c6 0 8-4 8-10")+O(40,14,3.8),
  hack:L("M5 42h38M40 42L22 5M34 30h9")+Q(20,10,6.5,24,-26)+Q(12,8,11,5,-26)+Q(4,33,20,5,18)+C(42,26,4),
  pend:L("M5 42h38M40 42V9H27M23 11l-6 13M33 9v33")+C(25,8,3.2)+Q(12,14,6.5,21,22)+Q(5,36,18,4.5),
  beltsq:Q(5,36,38,6)+L("M10 36V9h9M29 25v4")+F("M18 15c0 7 22 7 22 0v6c0 8-22 8-22 0z")+C(29,32,3),
  seatcalf:Q(4,27,17,6)+Q(23,17,15,6.5)+L("M12 33v9M37 23v19M38 20h5M6 42h37M43 14v12")+Q(22,36,10,4),
  calfm:L("M10 5v37M10 12h13M5 42h38")+Q(20,9,16,6)+Q(19,35,19,7)+Q(7,21,6,12),
  hipm:Q(18.5,6,11,18)+Q(16,26,16,6)+L("M17 30l-9 5M31 30l9 5M24 32v10M15 42h18")+Q(4,27,6,13,16)+Q(38,27,6,13,-16),
  glutem:L("M4 42h40M9 31v11M33 24h8v18")+Q(6,16,7,17,-24)+Q(20,20,15,7)+Q(21,36,13,4),
  chestm:Q(9,11,6,20,-6)+Q(11,31,18,6)+L("M20 37v5M10 42h22M12 11V7h14l8 9")+Q(32,15,5,12),
  shoulderm:Q(9,15,6,17,-6)+Q(11,32,18,6)+L("M20 38v4M10 42h22M10 15l3-9h12")+Q(24,3.5,15,5),
  latm:Q(18.5,12,11,17)+Q(16,31,16,6)+L("M24 37v5M15 42h18M18 20l-5-2M30 20l5-2")+Q(2,13,14,6,18)+Q(32,13,14,6,-18),
  pec:L("M15 42h18M24 37v5M24 6v7M10 12V6h28v6M10 12l-3 6v3M38 12l3 6v3")+Q(18.5,12,11,17)+Q(16,31,16,6)+Q(3.5,20,7,13)+Q(37.5,20,7,13),
  rowm:W(35)+Q(5,31,17,6)+Q(24,15,6,16)+L("M13 37v5M5 42h40M30 23h5M35 11H17")+Q(13,7,5,10),
  tbar:L("M5 41l37-19M3 42h40")+Q(30,14,5,25,-27)+Q(36.5,15,4,17,-27)+Q(13,21,15,5,-27)+L("M20 24l3 7"),
  armm:Q(4,31,15,6)+Q(18,22,20,7,30)+L("M11 37v5M26 29v13M6 42h28M33 30l7-15")+O(40.5,13,3.8),
  trim:Q(5,10,6,20,-6)+Q(7,31,17,6)+Q(20,20,14,6)+L("M15 37v5M7 42h22M25 26v5M34 24l6 10")+O(41,36,3.8),
  dipm:W(4)+Q(23,31,17,6)+L("M31 37v5M4 42h38M14 13h9l5 7")+Q(26,18,17,5),
  assist:L("M8 42V7h32v35M4 42h40M24 34v8M16 42v-3h16v3")+Q(12,4,9,6)+Q(27,4,9,6)+Q(14,28,20,6.5),
  abm:Q(9,13,6,18,-4)+Q(11,31,18,6)+L("M20 37v5M10 42h22M11 13V6h18v7")+Q(25,13,7,12),
  ghd:Q(22,14,19,9)+L("M33 23v19M33 35H9M9 42h30M9 42V22")+O(13,25,3.6)+O(13,16,3.6),
  revhyp:Q(4,12,28,7)+L("M9 19v23M26 19v23M5 42h26M28 21l10 12")+O(39.5,35.5,4.2),
  otherm:W(4)+Q(21,31,17,6)+L("M29 37v5M4 42h38M14 12h19v6")+Q(30,17,6,10),
  tread:Q(3,35,36,7)+L("M36 35l4-23M38 22h-9")+Q(29,7,15,5.5,-8),
  bike:C(12,31,9)+O(12,31,2.6)+L("M14 28l4-17h-7M12 31h14M34 17l-8 14 4 11M5 42h34")+Q(28,12,14,5.5)+O(26,32,3),
  recb:C(36,30,8)+O(36,30,2.6)+Q(5,12,6,20,-12)+Q(8,30,18,6)+L("M16 36v6M5 42h38M34 22l-3-12h6"),
  ellip:C(12,30,9)+O(12,30,2.6)+Q(18,33,25,4.5,6)+L("M5 42h38M36 36l-6-28M26 34l-7-26",2.6)+O(29.5,7,2.8)+O(18.5,7,2.8),
  rower:C(11,27,9)+O(11,27,2.6)+L("M20 37h25M20 26h8M43 37v5M11 36v6M6 42h10M39 42h7")+Q(28,19,4,13)+Q(33,30,12,5),
  stair:F("M4 42v-7h10v-7h10v-7h11v21z")+L("M9 23L27 6h8M35 6v15"),
  sled:L("M4 41h34c4 0 6-2 6-6M12 41V18M34 41V18",2.6)+Q(9,7,6,15)+Q(31,7,6,15)+Q(17,33,12,4)+Q(17,28,12,4),
  ropes:L("M12 14c6 0 5 8 11 8s5-8 11-8 5 6 11 6M12 33c6 0 5 8 11 8s5-8 11-8 5 6 11 6",3.2)+Q(2,11,12,6)+Q(2,30,12,6),
  sandbag:L("M9 17h30c6 7 6 16 0 23H9c-6-7-6-16 0-23zM17 17c0-9 14-9 14 0")+Q(13,17,5,23)+Q(30,17,5,23),
  tire:'<circle cx="24" cy="24" r="15" stroke-width="7"/>'+C(24,24,6),
  hammer:L("M8 41l22-24",4)+Q(20.5,8,24,12,43),
  farmh:L("M4 33h40M16 33V20M32 33V20")+Q(14,16,20,6)+Q(7,23,5,19)+Q(36,23,5,19),
  climb:L("M19.5 4v28M28.5 4v28M19.5 13l9-6M19.5 20l9-6M19.5 27l9-6")+Q(17,31,14,12),
  axle:'<rect x="3" y="20" width="42" height="8" rx="3"/>'+Q(9,8,5,32)+Q(34,8,5,32),
  log:'<rect x="9" y="13" width="30" height="22" rx="9"/>'+L("M3 24h6M39 24h6")+Q(17,18,4,12)+Q(27,18,4,12),
  yoke:L("M10 5v37M38 5v37M4 42h12M32 42h12M10 30h-5M38 30h5")+Q(8,13,32,7),
  stones:O(17,29,13)+C(37,34.5,7),
  keg:L("M13 7h22c5 11 5 23 0 34H13c-5-11-5-23 0-34z")+Q(10,15,28,4)+Q(10,29,28,4),
  bag:L("M24 3v4M15 12l9-5 9 5")+'<rect x="14" y="12" width="20" height="31" rx="5"/>'+Q(14,19,20,5),
  chain:'<rect x="17.5" y="3" width="13" height="17" rx="6.5"/><rect x="17.5" y="28" width="13" height="17" rx="6.5"/>'+Q(21.5,14,5,20),
  vest:L("M16 6c0 9 16 9 16 0l8 5v30H8V11zM24 13v28")+Q(12,20,8,5)+Q(28,20,8,5)+Q(12,29,8,5)+Q(28,29,8,5),
  loop:'<ellipse cx="24" cy="24" rx="19" ry="12"/><ellipse cx="24" cy="22" rx="14" ry="7"/>',
  bosu:L("M7 30a17 17 0 0 1 34 0M13 20c6 3 16 3 22 0")+Q(3,30,42,7),
  capt:L("M10 5v37M5 42h26M31 24v-7")+Q(10,9,7,18)+Q(14,24,22,5.5)+Q(28,12,6,7)+Q(10,35,12,4),
  neckh:F("M9 14h30v7H9z")+L("M12 14a12 10 0 0 1 24 0M12 21l12 13 12-13M24 5v9")+O(24,38,5),
  wristr:L("M3 12h42M24 12v16",2.4)+Q(5,8.5,13,7)+Q(30,8.5,13,7)+O(24,35,7.5),
  strong:Q(18,20.5,12,7)+O(11,24,8.5)+O(37,24,8.5)
};
function itemArt(id){return '<svg class="gart" viewBox="0 0 48 48" aria-hidden="true" focusable="false">'+(ITEMART[id]||ITEMART.otherm)+'</svg>';}
/* Whether someone else can be on it (owner, 28 Dec: "right exercises that could be busy at the gym … if I am training at
   home, why would it be busy?"). Only at a gym: everything there, or a list with machines in it. And only what there is
   one or two of: a machine, a cable, a rack, a bench, a bar, a pull-up or dip station. Dumbbells come in many pairs. */
var ONEOF=/^(bb|ez|trap|bench|inc|dec|preach|rack|bar|dip|capt)$/;
function atGym(gear,kit){return !gear||!gear.length||gear.indexOf("Machine")>=0||ITEMS.filter(function(x){return x[2]==="Machines"&&(kit||[]).indexOf(x[0])>=0;}).length>1;}
function isShared(name,rec){
  var k=needsOf(name,rec);if(!k)return /^(Machine|Cable|Barbell)$/.test((rec||{}).e||"");
  return k!=="-"&&k.split(" ").some(function(p){return p.split("/").every(function(id){return ONEOF.test(id)||ITEMS.some(function(x){return x[0]===id&&x[2]==="Machines";});});});}
export {atGym, isShared, cardioOn, condOn, onOwn, kitGrown, ITEMS, itemArt, KITGROUPS, kindsOf, kitFrom, kitName, meets, needsOf};
