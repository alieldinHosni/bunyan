/* Bunyan — the same question, asked in the words that have an answer.
   From the check-up of 31 December: 461 messages typed by models playing two people. The app's own words were taken
   for a food or an exercise ("add a trainee" offered an elliptical trainer), and plain questions fell between two
   answers. Each line is the way it was said, and what it is: f, a written answer (js/data/faq.js); s, the question
   said as the readers know it; d, the day asked about. Whole messages only, so a longer sentence is read as before. */
import {fold} from "./intent.js";

var P="^(?:please |hey |ok |so |and |طب |طيب |لو سمحت )*",E="(?: please| pls| now| ?لو سمحت| من فضلك)?$";
function R(x){return new RegExp(P+"(?:"+x+")"+E);}
var HOW="(?:how (?:do|can|to|would) ?(?:i |you )?|where (?:do|can) i |can i |i want to |id like to )?",
  AHOW="(?:ازاي |كيف |عايز |عاوز |ينفع |ممكن |فين )?";
var WD={sunday:7,monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6,"الاحد":7,"الحد":7,"الاتنين":1,"الاثنين":1,"التلات":2,"الثلاثاء":2,"الاربع":3,"الاربعاء":3,"الخميس":4,"الجمعه":5,"السبت":6},
  DN="("+Object.keys(WD).join("|")+")";
var LINES=[
  [R(HOW+"(?:delete|erase|remove|clear|wipe|reset|close) (?:all |all of |all my |my |the |everything)+(?:account|data|everything|info|information|app data|history|profile)?(?: and start (?:again|over))?|"+AHOW+"(?:امسح|احذف|الغي) (?:كل )?(?:حسابي|الحساب|بياناتي|البيانات|كل حاجه|حاجه)"),{f:"app-erase"}],
  [R("(?:the |my )?(?:screen|phone|display) (?:keeps? |is |always )*(?:turning off|turns off|going off|goes off|sleeping|locks?|locking|dimming|dims)(?: .{1,30})?|"+HOW+"(?:keep|stop) (?:the |my )?(?:screen|phone) (?:on|awake|from turning off|turning off|from locking)(?: .{1,30})?|(?:الشاشه|شاشه الموبايل|الموبايل) (?:بتقفل|بتطفي|بيقفل|بيطفي|بتنام)(?: .{1,30})?"),{f:"app-awake"}],
  [R(HOW+"(?:edit|change|fix|correct|delete|remove|undo|take out) (?:a |the |my |an )?(?:meal|food|foods|item|breakfast|lunch|dinner|snack)(?: (?:that )?(?:i|ive|i have))? ?(?:logged|ate|added|already logged|from (?:yesterday|today)|yesterday)|"+AHOW+"(?:امسح|احذف|شيل|اشيل|عدل|اعدل|اغير) (?:ال)?(?:فطار|غدا|عشا|سناك|وجبه|اكل|اكله) (?:من |بتاع |بتاعه )?(?:امبارح|النهارده|انهارده|اللي سجلت\\S*|سجلت\\S*)"),{f:"app-foodfix"}],
  [R(HOW+"(?:add|invite|remove|delete|follow|get|drop) (?:a |my |the |an |another |new )*(?:trainee|trainees|client|clients)|"+AHOW+"(?:اضيف|ضيف|احذف|امسح|شيل|اشيل|ازيل|ادعو) (?:ال)?(?:متدرب|متدربين|عميل)(?: جديد)?"),{f:"app-trainer"}],
  [R(HOW+"(?:log|enter|record|update|add|put in|change) (?:my |a |the |todays )?(?:body ?)?weigh(?:t|in|t in)(?: today)?|"+AHOW+"(?:اسجل|سجل|ادخل|احط) وزني(?: فين| ازاي)?"),{f:"app-weighin"}],
  [R("(?:what (?:does|is|do) )?\\d (?:reps? )?(?:in reserve|left in the tank)(?: means?| meaning)?|(?:يعني ايه |ايه )?(?:باقي|باقيلك) (?:\\d|[٠-٩]|عدتين|عده|واحده|اتنين)(?: عدات)?(?: يعني ايه| ايه ده| ايه)?"),{f:"failure"}],
  [R("(?:i |ive |i have )?(?:just )?(?:did|done|finished|hit|made|got) (?:bench(?: press)?|squats?|deadlifts?|rows?|curls?|leg press|overhead press) (?:at |with |for )?\\d+(?:\\.\\d+)? ?(?:kgs?|kilos?|lbs?)?(?: ?(?:for|x|×|\\*|by) ?| )\\d+(?: reps?)?"),{f:"app-logset"}],
  [R("(?:change|set|move|make|switch) (?:my )?(?:training|workout|gym) days (?:to|on) .+|(?:غير|خلي) ايام (?:ال)?(?:تمرين|تمريني) .+"),{f:"app-program"}],
  [R("(?:change|set|raise|increase|put|make) (?:the |my )?(bench(?: press)?|squats?|deadlifts?|rows?|curls?|leg press|overhead press) (?:weight )?(?:to|by|at) (?:\\d+(?:\\.\\d+)?) ?(?:kgs?|kilos?|lbs?)"),{s:"how much should i lift on $1"}],
  [R("(?:زود|ازود|ارفع|زودلي|علي)(?: لي)? (?:ال)?وزن (?:في |بتاع |علي )(.+)"),{s:"كام كيلو اشيل في $1"}],
  [R("(?:add |do |i want )?more (?:abs|core)(?: (?:work|exercises?))?|(?:زود|ضيف) (?:تمارين )?بطن"),{f:"core"}],
  [R("(?:my weight |i )?(?:suddenly )?(?:went up|jumped|gained|jumped up|is up)(?: \\d+(?:\\.\\d+)? ?(?:kgs?|kilos?|lbs?))? (?:overnight|suddenly|in (?:a|one) (?:day|night)|since yesterday)|(?:زدت|وزني زاد|تخنت) (?:\\S+ (?:كيلو|كجم) )?(?:فجاه|مره واحده|في يوم|في ليله|بين يوم وليله)"),{f:"weigh-fluct"}],
  [R("(?:why )?(?:does |is |do )?(?:my )?weight (?:goes?|keeps? going|going)? ?up and down(?: .{1,20})?|ليه وزني بيطلع وينزل(?: .{1,12})?"),{f:"weigh-fluct"}],
  [R("(?:my|his) (?:wife|sister|friend|girlfriend|partner|daughter|cousin) (?:is |just got |got )(?:\\S+ (?:weeks|months) )?pregnant(?: now| again)?"),{f:"pregnanttrain"}],
  [R("(?:i |ive |i just )?(?:drank|drunk|had|have) (?:a |one )(glass|cup|mug|can|bottle) of (?!water)(.+)"),{s:"log a $1 of $2"}],
  [R("(?:انا )?شربت (كوبايه|كبايه|كاس|علبه|ازازه) (?!مايه|ميه|مياه)(.+)"),{s:"سجل $1 $2"}],
  [R("(?:add|log) (?:a|one|another) (?:glass|cup)"),{s:"add a glass of water"}],
  [R("(?:light|day|white|bright) mode"),{s:"switch to light mode"}],[R("(?:ال)?(?:وضع|مود) (?:ال)?فاتح|خلي (?:التطبيق|الشاشه) فاتح\\S*"),{s:"switch to light mode"}],
  [R("(?:im|i am|we are|were) (?:in|at|staying (?:in|at)) (?:a |the |my )?hotel(?: .{1,24})?|(?:انا )?(?:في|قاعد في|نازل في) (?:ال)?فندق(?: .{1,24})?"),{s:"im travelling",a:"انا مسافر"}],
  [R("(?:i have |there is |theres |got )?no gym(?: (?:this|for (?:a|the)) week| today)? ?(?:just|only|i have only|but i have|i have) (?:dumbells|dumbbells|dumbell|dumbbell)s?"),{s:"i only have dumbbells"}],
  [R("(?:should|can) i skip(?: (?:it|today|the gym|todays?(?: workout)?|my workout))?|اسيب (?:تمرين )?(?:ال)?(?:نهارده|انهارده)"),{s:"should i train today",a:"اتمرن النهارده ولا لا"}],
  [R("(?:how (?:do|can|to|should) ?i? ?)?(?:get|grow|build|make|have) (?:my )?(?:bigger |big |huge |stronger )?arms?(?: bigger| grow| big)?|bigger arms|(?:what )?(?:best )?(?:exercises?|workouts?) (?:for|to grow) (?:my )?arms|(?:ازاي )?(?:اكبر|اضخم) دراعي|(?:احسن )?تمارين (?:لل|ل)?(?:ال)?دراع"),{s:"exercises for biceps",a:"تمارين للباي"}],
  [R("(?:بتعرف|تعرف|تقدر|بتقدر) (?:تعمل|تساعدني في|تقول) ?ايه|انت بتعمل ايه"),{s:"what can i ask you",a:"تقدر تعمل ايه"}],
  [R("(?:ا?عمل ايه|ازاي)(?: عشان| علشان)? (?:اطلع|ابني|اجيب|ازود|اكبر) (?:ال)?عضل(?:ات|ي|اتي)?"),{s:"ازاي ازود عضل"}],
  [R("(?:whats|what is|what do i (?:have|train|do)|what am i (?:training|doing)|which workout(?: is)?|my workout|do i train|workout)(?: is)?(?: planned)?(?: workout)? (?:on |for |this |next )+"+DN+"|(?:تمرين|تمريني|عندي ايه|هتمرن ايه|العب ايه|اتمرن ايه|هلعب ايه) (?:يوم |ل|في )?"+DN+"(?: ايه)?"),{d:1}]];

/* What hangs on the answer above it: [the answers, the words, what is meant]. */
var AFTER=[
  [/^(protein|calories|eat|goal)$/,R("(?:what about |how about |و|وال)?(?:my )?(?:carbs?|carbohydrates|fats?|نشويات|كارب|دهون|الدهون|النشويات)(?: then)?"),{f:"carbs",mac:1}],
  [/^(weight|plateau|scale)$/,R("(?:but )?why (?:not|isnt it|is it not) (?:faster|quicker)|why so slow|ليه (?:مش اسرع|بطيء|ببطء)"),{s:"how fast should i lose weight",a:"انزل وزن بسرعه قد ايه"}]];
/* {f}, {s}, {d: 1–7, Monday first} or null. after: the id of the answer above. */
function saidAs(q,after){
  var raw=String(q||""),ar=/[\u0600-\u06FF]/.test(raw),f=fold(raw).replace(/[’'?؟.,!،]/g,"").replace(/\s+/g," ").trim();
  if(!f||f.length>90)return null;
  if(after)for(var j=0;j<AFTER.length;j++)if(AFTER[j][0].test(after)&&AFTER[j][1].test(f)){var y=AFTER[j][2];return y.mac?/fat|دهون/.test(f)?{f:"fats",mac:"f"}:{f:"carbs",mac:"c"}:{s:ar?y.a:y.s};}
  for(var i=0;i<LINES.length;i++){var m=LINES[i][0].exec(f);if(!m)continue;var x=LINES[i][1];
    if(x.d){var w=m.slice(1).filter(Boolean)[0];return {d:WD[w]};}
    return x.f?{f:x.f}:{s:(ar&&x.a||x.s).replace("$1",m[1]||"").replace("$2",m[2]||"")};}
  return null;}

export {saidAs};
