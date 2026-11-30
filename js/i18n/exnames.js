/* Bunyan — exnames
   Compositional Arabic exercise names, plus applyLang(). */
import {actInfo, outdoorOf} from "../data/activities.js";
import {t} from "./dict.js";
import {S} from "../state.js";
import {EXDB, exShort} from "../data/exercises.js";
import {setLang} from "../util.js";

/* ============================================================ exercise names
   873 names built from roughly 300 terms, so the terms are translated and the name
   is composed rather than translating every phrase by hand. That keeps terminology
   consistent, and it covers exercises the user adds later. Word order follows how
   these are said in standard Arabic: movement first, equipment last behind "بالـ".
   Anything unknown stays in Latin script, which is what a bilingual lifter expects
   for a niche movement. Display only — the English name stays the data key. */
var EX_EQUIP={
  "barbell":"بالبار","dumbbell":"بالدمبل","dumbbells":"بالدمبل","cable":"بالكابل",
  "cables":"بالكابل","machine":"بالجهاز","lever":"بالجهاز","smith machine":"بجهاز سميث","smith":"بجهاز سميث",
  "kettlebell":"بالكيتلبل","kettlebells":"بالكيتلبل","band":"بحزام المقاومة","bands":"بحزام المقاومة",
  "ez bar":"بالبار المتعرج","medicine ball":"بالكرة الطبية","exercise ball":"بكرة التوازن",
  "stability ball":"بكرة التوازن","bosu ball":"بكرة البوسو","rope":"بالحبل","sled":"بالزحافة",
  "landmine":"باللاندماين","trap bar":"بالبار السداسي","weighted":"بوزن إضافي",
  "plate":"بالقرص","roller":"بالأسطوانة","foam roll":"بأسطوانة الفوم"
};
var EX_TERMS={
/* movements */
"bench press":"ضغط بنش","incline bench press":"ضغط بنش مائل","press":"ضغط",
"overhead press":"ضغط فوق الرأس","military press":"ضغط عسكري","shoulder press":"ضغط كتف",
"chest press":"ضغط صدر","leg press":"ضغط ساقين","push press":"ضغط دفعي",
"floor press":"ضغط أرضي","squat":"قرفصاء","front squat":"قرفصاء أمامية",
"back squat":"قرفصاء خلفية","split squat":"قرفصاء منقسمة","hack squat":"قرفصاء هاك",
"sissy squat":"قرفصاء سيسي","pistol squat":"قرفصاء بساق واحدة","goblet squat":"قرفصاء الكأس",
"deadlift":"رفعة ميتة","romanian deadlift":"رفعة رومانية","stiff leg deadlift":"رفعة ميتة بساقين ممدودتين",
"sumo deadlift":"رفعة ميتة سومو","rack pull":"سحب من الحامل","row":"تجديف","upright row":"تجديف عمودي",
"bent over row":"تجديف منحني","seated row":"تجديف جالس","t bar row":"تجديف تي بار",
"inverted row":"تجديف مقلوب","curl":"ثني الذراعين","hammer curl":"ثني المطرقة",
"preacher curl":"ثني على المسند","concentration curl":"ثني التركيز","spider curl":"ثني سبايدر",
"drag curl":"ثني بالسحب","extension":"مد","leg extension":"مد ساقين",
"triceps extension":"مد ترايسبس","back extension":"تمديد الظهر","raise":"رفع",
"lateral raise":"رفع جانبي","front raise":"رفع أمامي","rear delt raise":"رفع خلفي",
"calf raise":"رفع سمانة","leg raise":"رفع الساقين","hip raise":"رفع الورك",
"fly":"تفتيح","flyes":"تفتيح","reverse fly":"تفتيح عكسي","pulldown":"سحب علوي",
"lat pulldown":"سحب علوي","pullover":"سحب فوق الرأس","pull up":"عقلة","chin up":"عقلة بقبضة سفلية",
"push up":"ضغط","dip":"متوازي","dips":"متوازي","lunge":"طعن","walking lunge":"طعن بالمشي",
"step up":"صعود على درجة","crunch":"كرنش","sit up":"جلوس البطن","plank":"بلانك",
"side plank":"بلانك جانبي","shrug":"رفع الكتفين","hip thrust":"دفع الورك","glute bridge":"جسر الألوية",
"good morning":"صباح الخير","skullcrusher":"كسارة الجمجمة","skull crusher":"كسارة الجمجمة",
"kickback":"ركلة خلفية","pushdown":"دفع للأسفل","face pull":"سحب للوجه","clean":"كلين",
"power clean":"باور كلين","hang clean":"هانج كلين","clean and jerk":"كلين ونتر",
"snatch":"خطف","jerk":"نتر","thruster":"ثراستر","swing":"أرجحة","burpee":"بيربي",
"mountain climber":"متسلق الجبل","jump":"قفز","box jump":"قفز على الصندوق",
"jumping jack":"قفز فتح وإغلاق","farmers walk":"مشية المزارع","carry":"حمل","hold":"ثبات",
"twist":"دوران","russian twist":"دوران روسي","woodchop":"تقطيع الخشب","stretch":"إطالة",
"smr":"تدليك ذاتي","rotation":"دوران","external rotation":"دوران خارجي",
"internal rotation":"دوران داخلي","pull through":"سحب بين الساقين","pull":"سحب","press up":"ضغط",
"windmill":"طاحونة","halo":"هالو","halo with overhead extension":"هالو مع مد فوق الرأس","turkish get up":"النهوض التركي","hyperextension":"تمديد الظهر",
"reverse crunch":"كرنش عكسي","flutter kick":"ركلات رفرفة","scissor kick":"ركلات مقصية",
"leg curl":"ثني ساقين","wrist curl":"ثني رسغ","shoulder raise":"رفع الكتف",
"bridge":"جسر","superman":"سوبرمان","bird dog":"الطائر والكلب","dead bug":"الحشرة الميتة",
"hollow hold":"ثبات الجسم المجوف","sprint":"عدو سريع","run":"جري","walk":"مشي","bike":"دراجة",
"row machine":"جهاز التجديف","battle rope":"حبال المعركة","wall sit":"جلوس على الحائط",
"calf press":"ضغط سمانة","shoulder shrug":"رفع الكتفين","toe raise":"رفع أصابع القدم",
"neck flexion":"ثني الرقبة","neck extension":"مد الرقبة",
"bench":"بنش","bar":"بار","pulley":"بكرة","knee":"ركبة","knees":"ركبتين","from":"من",
"up":"للأعلى","down":"للأسفل","circle":"دائرة","arm":"ذراع","arms":"ذراعين","box":"صندوق",
"over":"فوق","leverage":"جهاز","throw":"رمي","stance":"وقفة","split":"مقسم",
"straight":"مستقيم","head":"رأس","crossover":"كروس أوفر","double":"مزدوج","power":"قوة",
"balance":"توازن","behind":"خلف","long":"طويل","hang":"معلق","hanging":"معلقًا","lift":"رفع",
"hop":"قفزة","one":"واحد","legged":"ساق","linear":"خطي","stiff":"ممدود","suspended":"معلق",
"ball":"كرة","against":"على","step":"خطوة","two":"اثنين","three":"ثلاثة","four":"أربعة",
"body":"جسم","bodyweight":"وزن الجسم","butt":"ألوية","hammer":"هامر","elbow":"مرفق",
"prone":"منبطح","supine":"مستلقي","weight":"وزن","cross":"متقاطع","scapular":"لوح الكتف",
"lockout":"قفل","static":"ثابت","dynamic":"ديناميكي","tuck":"ضم","pike":"بايك",
"frog":"ضفدع","spider":"سبايدر","zercher":"زيرشر","jefferson":"جيفرسون","zottman":"زوتمان",
"arnold":"أرنولد","cuban":"كوبي","scott":"سكوت","bulgarian":"بلغاري","nordic":"نوردك",
"sumo":"سومو","conventional":"تقليدي","olympic":"أولمبي","atlas":"أطلس","stone":"حجر",
"tire":"إطار","sledgehammer":"مطرقة","battle":"قتال","agility":"رشاقة","ladder":"سلم",
"cone":"مخروط","hurdle":"حاجز","resistance":"مقاومة","warm":"إحماء","mobility":"مرونة",
"foam":"فوم","massage":"تدليك","release":"إطلاق","myofascial":"عضلي","trigger":"نقطة",
"point":"نقطة","rolling":"تدليك","roll":"تدليك","kick":"ركلة","drive":"دفع","hold":"ثبات",
"iso":"ثبات","tempo":"إيقاع","band":"حزام مقاومة","chain":"سلسلة","chains":"سلاسل","rack":"حامل",
"pin":"بن","deficit":"عجز","paused":"بتوقف","pause":"توقف","touch":"لمس","toe":"أصابع",
"toes":"أصابع","heel":"كعب","heels":"كعوب","finger":"إصبع","thumb":"إبهام","chin":"ذقن",
"face":"وجه","seat":"مقعد","incline bench":"بنش مائل","decline bench":"بنش منحدر",
"flat bench":"بنش مسطح","wall":"حائط","floor":"أرض","air":"هواء","jumping":"قفز",
"squatting":"قرفصاء","running":"جري","walking":"مشي","climbing":"تسلق","rowing":"تجديف",
"cycling":"دراجة","swimming":"سباحة","stretching":"إطالة","curling":"ثني",
"push":"دفع","chair":"كرسي","block":"بلوك","elevated":"مرتفع","palm":"كف","palms":"كف",
"deltoid":"دالية","backward":"للخلف","forward":"للأمام","drag":"سحب","rollout":"دحرجة",
"medium":"متوسط","bend":"ثني","response":"استجابة","attachment":"وصلة","iron":"حديد",
"off":"من","depth":"عمق","ham":"فخذ خلفي","flye":"تفتيح","inner":"داخلي","outer":"خارجي",
"treadmill":"مشاية","pass":"تمرير","muscle":"عضلة","drill":"تدريب","speed":"سرعة",
"toucher":"لمس","bound":"وثب","tibialis":"الظنبوبية","trainer":"جهاز","board":"لوح",
"an":"","crawl":"زحف","bicycling":"دراجة","stationary":"ثابت","plyo":"بليومتري",
"plyometric":"بليومتري","rotator":"مدور","cuff":"كفة","serratus":"منشاري","erector":"ناصب",
"spinae":"الفقري","psoas":"القطنية","gluteus":"ألوية","medius":"أوسط","maximus":"كبير",
"minimus":"صغير","tensor":"موتر","fascia":"لفافة","latae":"عريضة","piriformis":"كمثرية",
"pectoralis":"صدرية","deltoids":"دالية","rhomboid":"معينية","teres":"مدورة",
"infraspinatus":"تحت الشوكة","supraspinatus":"فوق الشوكة","brachialis":"عضدية",
"brachioradialis":"عضدية كعبرية","soleus":"نعلية","gastrocnemius":"توأمية",
"lunges":"طعن","situp":"جلوس البطن","pushup":"ضغط","pullup":"عقلة","chinup":"عقلة بقبضة سفلية",
"crunches":"كرنش","bends":"ثني","raises":"رفع","curls":"ثني الذراعين","rows":"تجديف",
"presses":"ضغط","squats":"قرفصاء","jumps":"قفز","kicks":"ركلات","swings":"أرجحة",
"twists":"دوران","circles":"دوائر","holds":"ثبات","walks":"مشي","climbers":"تسلق",
"rope":"حبل","v":"V","bottom":"أسفل","position":"وضع","multiple":"متعدد",
"bradford":"برادفورد","rocky":"روكي","flip":"قلب","hand":"يد","hands":"يدين","car":"سيارة",
"handle":"مقبض","leap":"وثبة","version":"نسخة","range":"مدى","hug":"ضم","exercise":"تمرين",
"jackknife":"جاك نايف","load":"حمل","style":"أسلوب","pronated":"قبضة علوية",
"supinated":"قبضة سفلية","around":"حول","world":"العالم","the world":"العالم",
"lever":"جهاز","standing":"واقفًا","dumbell":"بالدمبل","barbel":"بالبار","cheat":"بالغش",
"strict":"صارم","tempo":"إيقاع","superset":"سوبرست","drop":"متناقص","rest":"راحة",
"good":"صباح","morning":"الخير","clam":"محارة","shell":"صدفة","monster":"وحش",
"lateral walk":"مشي جانبي","banded":"بحزام المقاومة","mini":"صغير","giant":"عملاق",
"single":"مفرد","quick":"سريع","extended":"ممدود","facing":"مواجه","below":"تحت",
"parallel":"متوازي","jammer":"جامر","middle":"أوسط","your":"","slam":"سلام",
"open":"مفتوح","pallof":"بالوف","pelvic":"حوض","tilt":"إمالة","peroneal":"الشظوية",
"feet":"قدمين","foot":"قدم","rickshaw":"ريكشو","harness":"حزام","stride":"خطوة",
"thigh":"فخذ","thighs":"فخذين","all":"كل","diagonal":"قطري","renegade":"رينيجيد",
"anterior":"أمامي","posterior":"خلفي","anti":"مضاد","gravity":"جاذبية","axle":"أكسل",
"adduction":"تقريب","abduction":"إبعاد","apart":"متباعد","guillotine":"جيوتين",
"battling":"قتال","bear":"دب","powerlifting":"باور ليفتنج","skip":"وثب",
"butterfly":"فراشة","judo":"جودو","driver":"سائق","fours":"أربع","four":"أربع",
"triceps pushdown":"دفع الترايسبس للأسفل","tricep pushdown":"دفع الترايسبس للأسفل","bulgarian split squat":"قرفصاء بلغارية","pull apart":"فتح",
"climb":"تسلق","farmer's walk":"مشية المزارع","farmers":"المزارع","box squat":"قرفصاء على صندوق",
/* modifiers */
"incline":"مائل","decline":"منحدر","flat":"مسطح","seated":"جالسًا","standing":"واقفًا",
"lying":"مستلقيًا","kneeling":"جاثيًا","bent over":"منحنيًا","bent":"منحنيًا","close grip":"قبضة ضيقة","medium grip":"قبضة متوسطة","standard grip":"قبضة عادية",
"wide grip":"قبضة واسعة","reverse grip":"قبضة عكسية","neutral grip":"قبضة محايدة",
"underhand":"قبضة سفلية","overhand":"قبضة علوية","mixed grip":"قبضة مختلطة",
"grip":"قبضة","reverse":"عكسي","alternating":"بالتبادل","alternate":"بالتبادل",
"one arm":"بذراع واحدة","single arm":"بذراع واحدة","one leg":"بساق واحدة",
"single leg":"بساق واحدة","two arm":"بذراعين","front":"أمامي","side":"جانبي",
"lateral":"جانبي","rear":"خلفي","overhead":"علوي","behind the neck":"خلف الرقبة",
"behind neck":"خلف الرقبة","assisted":"بمساعدة","wide":"واسع","narrow":"ضيق",
"close":"ضيق","high":"عالٍ","low":"منخفض","half":"نصف","full":"كامل","partial":"جزئي",
"explosive":"انفجاري","slow":"بطيء","isometric":"ثبات","negative":"سلبي",
"palms up":"الكفان للأعلى","palms down":"الكفان للأسفل","cross body":"عبر الجسم",
"on knees":"على الركبتين","on bench":"على البنش","to chest":"للصدر","to floor":"للأرض",
"with bands":"بحزام المقاومة","with chains":"بالسلاسل","bosu":"بوسو","stability":"توازن",
"advanced":"متقدم","beginner":"مبتدئ","intermediate":"متوسط",
/* body parts */
"chest":"صدر","shoulder":"كتف","shoulders":"كتفين","biceps":"بايسبس","bicep":"بايسبس",
"triceps":"ترايسبس","tricep":"ترايسبس","forearm":"ساعد","forearms":"ساعدين","lat":"ظهرية",
"lats":"ظهرية","back":"ظهر","leg":"ساق","legs":"ساقين","calf":"سمانة","calves":"سمانة",
"glute":"ألوية","glutes":"ألوية","hamstring":"فخذ خلفي","hamstrings":"فخذ خلفي",
"quad":"فخذ أمامي","quads":"فخذ أمامي","quadriceps":"فخذ أمامي","ab":"بطن",
"abs":"بطن","abdominal":"بطن","oblique":"مائلة","obliques":"مائلة",
"hip":"ورك","hips":"ورك","hip flexor":"ثاني الورك","neck":"رقبة","wrist":"رسغ",
"ankle":"كاحل","adductor":"مقرّبة","abductor":"مبعِّدة","trap":"ترابيس","traps":"ترابيس",
"delt":"دالية","delts":"دالية","rear delt":"دالية خلفية","spine":"عمود فقري",
"groin":"أربية","chest and back":"صدر وظهر","upper":"علوي","lower":"سفلي","mid":"أوسط",
/* fillers */
"with":"بـ","and":"و","the":"","to":"","on":"على","in":"في","of":"","a":"","or":"أو",
/* whole names the warm-up and cool-down use, which word order alone gets wrong */
"world's greatest stretch":"أعظم إطالة","arm circles":"دوائر بالذراعين","scapular pull up":"عقلة لوح الكتف",
"bodyweight squat":"قرفصاء بوزن الجسم","inchworm":"مشية الدودة","triceps stretch":"إطالة الترايسبس",
"child's pose":"وضعية الطفل","hip flexor":"ثاني الورك","kneeling hip flexor":"إطالة ثني الورك على ركبة",
"hamstring stretch":"إطالة الخلفية","gastrocnemius calf stretch":"إطالة السمانة","calf stretch":"إطالة السمانة",
"ankle circle":"دوائر بالكاحل","shoulder circle":"دوائر بالكتف","elbow circle":"دوائر بالمرفق",
"wrist circle":"دوائر بالمعصم","hip circle":"دوائر بالورك","cat stretch":"إطالة القطة","groiner":"إطالة الحوض الديناميكية",
"dynamic chest stretch":"إطالة صدر ديناميكية","dynamic back stretch":"إطالة ظهر ديناميكية",
"front deltoid":"إطالة الكتف الأمامي",
"overhead triceps":"إطالة الترايسبس فوق الرأس","middle back stretch":"إطالة وسط الظهر","biceps stretch":"إطالة البايسبس",
"forearm stretch":"إطالة الساعد","floor hamstring stretch":"إطالة الخلفية على الأرض",
"soleus and achilles stretch":"إطالة السمانة السفلية ووتر أكيليس","lateral stretch":"إطالة جانبية"
};
/* The names as they are said in a gym, where that is not the standard term ("سكوات" for
   القرفصاء, "بنش بريس" for ضغط البنش). Never shown: exSpoken() composes a name from them,
   so what people type still finds the exercise the screen names in standard Arabic. */
var GYM_EQUIP={
  "smith machine":"بالسميث","smith":"بالسميث","kettlebell":"بالكتل بيل","kettlebells":"بالكتل بيل",
  "band":"بالأستك","bands":"بالأستك","bosu ball":"بالبوسو","landmine":"باللاند ماين","trap bar":"بالتراب بار",
  "plate":"بالوزن","roller":"بالرولر","foam roll":"بالفوم رول"};
var GYM_TERMS={
  "bench press":"بنش بريس","incline bench press":"بنش بريس مائل","press":"بريس","overhead press":"بريس علوي",
  "military press":"بريس عسكري","shoulder press":"بريس كتف","chest press":"بريس صدر","leg press":"ليج بريس",
  "push press":"بوش بريس","floor press":"بريس أرضي","squat":"سكوات","front squat":"سكوات أمامي",
  "back squat":"سكوات خلفي","split squat":"سكوات مقسم","hack squat":"هاك سكوات","sissy squat":"سيسي سكوات",
  "pistol squat":"سكوات برجل واحدة","goblet squat":"جوبلت سكوات","deadlift":"ديدليفت",
  "romanian deadlift":"ديدليفت روماني","stiff leg deadlift":"ديدليفت برجل مفرودة","sumo deadlift":"ديدليفت سومو",
  "rack pull":"راك بول","upright row":"تجديف عالي","curl":"كيرل","hammer curl":"هامر كيرل",
  "preacher curl":"بريتشر كيرل","concentration curl":"كيرل تركيز","spider curl":"سبايدر كيرل",
  "drag curl":"دراج كيرل","extension":"إكستينشن","leg extension":"ليج إكستينشن",
  "triceps extension":"ترايسبس إكستينشن","back extension":"فرد الظهر","lateral raise":"رفرفة جانبي",
  "front raise":"رفرفة أمامي","rear delt raise":"رفرفة خلفي","leg raise":"رفع رجل","fly":"فلاي","flyes":"فلاي",
  "reverse fly":"فلاي عكسي","pulldown":"بول داون","lat pulldown":"سحب أمامي","pullover":"بول أوفر",
  "chin up":"عقلة عكسية","lunge":"لانج","walking lunge":"لانج مشي","step up":"صعود درجة","crunch":"كرانش",
  "sit up":"تمرين بطن","shrug":"شراج","hip thrust":"هيب ثراست","glute bridge":"جسر المؤخرة",
  "good morning":"جود مورنينج","skullcrusher":"سكال كراشر","skull crusher":"سكال كراشر","kickback":"كيك باك",
  "pushdown":"بوش داون","face pull":"فيس بول","clean and jerk":"كلين آند جيرك","snatch":"سناتش","jerk":"جيرك",
  "swing":"سوينج","mountain climber":"ماونتن كلايمر","jumping jack":"جامبينج جاك","farmers walk":"مشية الفلاح",
  "twist":"لف","russian twist":"لف روسي","woodchop":"وود تشوب","smr":"تدليك عضلي","pull through":"بول ثرو",
  "halo with overhead extension":"هالو مع إكستينشن علوي","turkish get up":"توركيش جيت أب",
  "hyperextension":"فرد الظهر","reverse crunch":"كرانش عكسي","flutter kick":"رفرفة الرجلين","scissor kick":"مقص",
  "leg curl":"ليج كيرل","wrist curl":"كيرل معصم","bird dog":"بيرد دوج","dead bug":"ديد باج",
  "hollow hold":"هولو هولد","sprint":"عدو","bike":"عجلة","battle rope":"حبل القتال","calf press":"بريس سمانة",
  "shoulder shrug":"شراج كتف","toe raise":"رفع الأصابع","neck extension":"فرد الرقبة","up":"لأعلى",
  "down":"لأسفل","straight":"مفرود","hanging":"معلق","legged":"رجل","stiff":"مفرود","butt":"مؤخرة","elbow":"كوع",
  "band":"أستك","rack":"راك","squatting":"سكوات","curling":"كيرل","rollout":"رول أوت","ham":"خلفية الفخذ",
  "flye":"فلاي","plyo":"بليومترك","plyometric":"بليومترك","gluteus":"مؤخرة","lunges":"لانج","situp":"تمرين بطن",
  "chinup":"عقلة عكسية","crunches":"كرانش","curls":"كيرل","presses":"بريس","squats":"سكوات","swings":"سوينج",
  "twists":"لف","car":"عربية","standing":"واقف","cheat":"غش","superset":"سوبرسِت","drop":"دروب","good":"جود",
  "morning":"مورنينج","banded":"بالأستك","skip":"نط","seated":"جالس","lying":"راقد","kneeling":"راكع",
  "bent over":"منحني","bent":"منحني","one leg":"برجل واحدة","single leg":"برجل واحدة","high":"عالي",
  "palms up":"الكف لأعلى","palms down":"الكف لأسفل","with bands":"بالأستك","shoulders":"أكتاف",
  "forearms":"سواعد","lat":"ظهر","lats":"ظهر","leg":"رجل","legs":"رجلين","glute":"مؤخرة","glutes":"مؤخرة",
  "hamstring":"خلفية الفخذ","hamstrings":"خلفية الفخذ","quad":"أمامية الفخذ","quads":"أمامية الفخذ",
  "quadriceps":"أمامية الفخذ","oblique":"جانبية البطن","obliques":"جانبية البطن","hip flexor":"إطالة ثني الورك",
  "wrist":"معصم","adductor":"ضامة","abductor":"مبعدة","arm circles":"دوائر بالدراع",
  "bodyweight squat":"سكوات بوزن الجسم","elbow circle":"دوائر بالكوع",
  "overhead triceps":"إطالة ترايسبس فوق الراس","middle back stretch":"إطالة نص الظهر"};
/* In Arabic the modifier follows the noun, so these are collected and appended rather
   than left where English put them: "Standing Calf Raise" is "رفع سمانة واقف", not
   "واقف رفع سمانة". Listed as whole keys — splitting them on spaces would lose the
   two-word ones like "close grip". */
var EX_MODS={};
["incline","decline","flat","seated","standing","lying","kneeling","bent over","bent",
 "close grip","medium grip","standard grip","wide grip","reverse grip","neutral grip","mixed grip","grip","underhand",
 "overhand","reverse","alternating","alternate","one arm","single arm","one leg",
 "single leg","two arm","front","side","lateral","rear","overhead","behind the neck",
 "behind neck","assisted","wide","narrow","close","high","low","half","full","partial",
 "explosive","slow","isometric","negative","palms up","palms down","cross body",
 "on knees","on bench","to chest","to floor","with bands","with chains","advanced",
 "beginner","intermediate","elevated","medium","inner","outer","static","dynamic",
 "prone","supine","paused","stationary","backward","forward","single","double","long",
 "straight","stiff","suspended","hanging","weighted","pronated","supinated","extended",
 "quick","facing","below"].forEach(function(k){EX_MODS[k]=1;});
var EX_EQ_ORDER=Object.keys(EX_EQUIP).sort(function(a,b){return b.length-a.length;});
var GYM_ALL=null;
function exAr(name,gym){
  if(!name)return name;
  if(gym&&!GYM_ALL)GYM_ALL={eq:Object.assign({},EX_EQUIP,GYM_EQUIP),tm:Object.assign({},EX_TERMS,GYM_TERMS)};
  var EQ=gym?GYM_ALL.eq:EX_EQUIP,TM=gym?GYM_ALL.tm:EX_TERMS;
  /* A fraction (3/4, 90/90) is one figure, not two words: it rides through the split
     on a division slash and comes back as "/". Any other "/" or "-" separates words. */
  var s=" "+String(name).replace(/(\d)\s*\/\s*(\d)/g,"$1\u2215$2").replace(/[\-\/]/g," ").replace(/\s+/g," ").trim()+" ";
  /* equipment moves to the end as a prepositional phrase */
  var equip="";
  for(var i=0;i<EX_EQ_ORDER.length;i++){
    var k=EX_EQ_ORDER[i],at=s.toLowerCase().indexOf(" "+k+" ");
    if(at>-1){equip=EQ[k];s=s.slice(0,at+1)+s.slice(at+2+k.length);break;}
  }
  var tok=s.trim().split(" ").filter(Boolean),core=[],mods=[],i2=0;
  while(i2<tok.length){
    var hit=false;
    for(var len=Math.min(4,tok.length-i2);len>=1;len--){
      var key=tok.slice(i2,i2+len).join(" ").toLowerCase().replace(/[^a-z0-9 ']/g,"").trim();
      if(!Object.prototype.hasOwnProperty.call(TM,key)&&/s$/.test(key))
        key=key.replace(/s$/,"");
      if(Object.prototype.hasOwnProperty.call(TM,key)){
        if(TM[key])(EX_MODS[key]?mods:core).push(TM[key]);
        i2+=len;hit=true;break;}
    }
    if(!hit){core.push(tok[i2]);i2++;}
  }
  var body=(core.length?core:mods).concat(core.length?mods:[]).join(" ").replace(/\s+/g," ").trim();
  return ((body?body:name)+(equip?" "+equip:"")).replace(/\u2215/g,"/");
}
/* Display only. Every lookup, favourite and session entry still keys off the English. */
/* Display only: the qualifier is shown separately, never glued back onto the name.
   The full English name remains the key everywhere it is stored. */
/* The library's foam-rolling entries ("Iliotibial Tract-SMR") read as what they are:
   "Foam roll · IT band". Display only, like the rest. */
var ROLL={"Iliotibial Tract":["IT band","جانب الفخذ الخارجي"],"Quadriceps":["quads","الفخذ الأمامي"],"Latissimus Dorsi":["lats","جانب الظهر"],
  "Calves":["calves","السمانة"],"Hamstring":["hamstrings","الفخذ الخلفي"],"Anterior Tibialis":["shins","قصبة الساق"],"Brachialis":["upper arm","العضد"],
  "Foot":["foot","باطن القدم"],"Lower Back":["lower back","أسفل الظهر"],"Neck":["neck","الرقبة"],"Peroneals":["outer shin","جنب الساق"],
  "Piriformis":["deep glute","الألوية العميقة"],"Rhomboids":["upper back","أعلى الظهر"]};
function exName(n){
  var ar=S.prefs&&S.prefs.lang==="ar",a=actInfo(n);
  var rm=/^(.+)-SMR$/.exec(String(n||""));
  if(rm&&ROLL[rm[1]])return ar?"أسطوانة الفوم · "+ROLL[rm[1]][1]:"Foam roll · "+ROLL[rm[1]][0];
  if(a)return ar&&a.ar?a.ar:(a.lib?exShort(n):n);
  if(ar&&EXDB&&EXDB[n]&&EXDB[n].ar)return EXDB[n].ar;
  var s=exShort(n);return ar?exAr(s):s;}
/* The name as a gym says it (GYM_TERMS), for matching what is typed: "سكوات" finds
   "قرفصاء هاك". Arabic only; "" where it is the shown name already. Never displayed. */
function exSpoken(n){
  if(!(S.prefs&&S.prefs.lang==="ar")||!n||actInfo(n))return "";
  var s=exAr(exShort(n),true);return s===exName(n)?"":s;}
/* What a typed name is matched against: the shown name and, in Arabic, the gym's. */
function exSaid(n){var g=exSpoken(n);return exName(n)+(g?" "+g:"");}
/* ---- program and day names -------------------------------------------------
   The template programs and their days are named in English, and a copy of the
   template keeps those names, so "Full Body A" and "Rest" showed in English inside the
   Arabic interface. Like exName, this is display only: the stored name never changes,
   and a name the user typed — in either language — passes through as it is.

   An exact template name first; then "Base A" (a lettered day: A–C become أ–ج); then
   the two halves of "Day A — Anterior". Anything else is the user's own name. */
var PLAN_AR={
  "Upper / Lower":"علوي / سفلي","Strength 5×5":"قوة 5×5","Push / Pull / Legs":"دفع / سحب / ساقان",
  "Push / Pull / Legs × 3":"دفع / سحب / ساقان × 3","Home Dumbbells":"دمبل في المنزل",
  "Glutes & Legs Focus":"تركيز على الألوية والساقين","Full Body":"الجسم كاملًا",
  "Footballer: Strength & Conditioning":"لاعب كرة القدم: قوة ولياقة","Fat Loss: Lift + Cardio":"خسارة الدهون: أثقال + كارديو",
  "Bro Split":"عضلة واحدة يوميًا","Bodyweight":"وزن الجسم","Arnold Split":"تقسيم أرنولد","Anterior / Posterior":"أمامي / خلفي",
  "Rest":"راحة","Legs":"ساقان","Push":"دفع","Pull":"سحب","Upper":"علوي","Lower":"سفلي",
  "Shoulders & Arms":"الكتفان والذراعان","Chest & Back":"الصدر والظهر","Cardio":"كارديو","Workout":"تمرين",
  "Strength":"قوة","Shoulders":"الكتفان","Power & Upper":"القدرة الانفجارية والجزء العلوي","Glutes":"الألوية",
  "Anterior":"أمامي","Posterior":"خلفي","Core & Conditioning":"الجذع واللياقة","Conditioning":"لياقة",
  "Chest":"الصدر","Back":"الظهر","Arms":"الذراعان","Day":"يوم","Built for you":"مصمَّم لك"};
var LETTER_AR={A:"أ",B:"ب",C:"ج",D:"د",E:"هـ",F:"و"};
function planPart(n){
  if(PLAN_AR[n])return PLAN_AR[n];
  var m=/^(.+) ([A-F])$/.exec(n);
  if(m&&PLAN_AR[m[1]])return PLAN_AR[m[1]]+" "+LETTER_AR[m[2]];
  return null;}
function planName(n){
  if(!n||!(S.prefs&&S.prefs.lang==="ar"))return n;
  var whole=planPart(n);if(whole)return whole;
  var parts=String(n).split(" — ");
  if(parts.length>1){
    var tr=parts.map(planPart);
    if(tr.every(function(x){return x;}))return tr.join(" — ");}
  return n;}
function applyLang(){
  var ar=S.prefs&&S.prefs.lang==="ar";
  setLang(ar?"ar":"en");
  document.documentElement.setAttribute("lang",ar?"ar":"en");
  document.documentElement.setAttribute("dir",ar?"rtl":"ltr");
}


/* An outdoor activity as its button in Log cardio and its question name it ("Running,
   outdoor", where an indoor one sits beside it in the list), or as the live screen's
   title (title true: "Trail run" for the library's long name); its own name otherwise. */
function outdoorName(n,title){
  var o=outdoorOf(n),k=o&&(title?o.title:o.pick);
  return k&&k!==n?t(k):exName(n);}

export {applyLang, exName, exSaid, exSpoken, outdoorName, planName};
