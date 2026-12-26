/* Bunyan — the ideas behind the words (27 Dec): "slept", "sleeping", "nemt" and "نومي"
   are one idea. js/engine/brain.js learns from these beside the words themselves, so what
   it learned from an English sentence helps it with an Arabic one, and a sentence is read
   by the ideas it joins ("sleep" + "effect" + "lift"), not by one keyword.

   Each line: the idea, then its English and Franco words, then its Arabic ones. A word
   ending in * matches its endings; an Arabic one also matches with the usual letters
   joined in front (و ف ب ل ال ي ت ا ن ه). Spelt as js/coach/understand.js normalises. */
var LIST=[
["sleep","sleep* slept asleep nap* bed insomnia nemt anam banam noum nom","نوم* نمت* نام* نايم* سهر* نومه*"],
["bad","bad* badly awful terrible horrible rough poor* worst worse worry shit crap lousy","وحش* سيء* سيي* زفت* زباله اسوا اوحش مقرف* تعبان*"],
["good","good great nice best better well fine perfect solid","كويس* حلو* جيد* تمام احسن افضل زين مظبوط ممتاز*"],
["kcal","kcal* calorie* cals cal energy surplus deficit soarat so3rat maintenance","سعر سعره سعرات* كالوري* عجز طاقه"],
["protein","protein* prot","بروتين*"],
["carbfat","carb* macro* fats sugar* fiber fibre","كارب* نشويات ماكروز سكر* سكريات الياف كربوهيدرات*"],
["water","water hydrat* thirst* sip* bottle* liter* litre* mayya mayah","مايه مياه الماء ماء ميه مويه مي لتر* كوبايه كوبايات عطش* ازازه"],
["drink","drink* drank drunk bashrab sherebt","شرب*"],
["steps","step* walk* pacing sedentary 10k","خطو* مشي* خطاوي امشي*"],
["weigh","weigh* weight scale scales heavy wazn wazny mizan","وزن* ميزان* الميزان"],
["bodyw","kilos kg kgs pounds lbs lb stone","كيلو* كجم كيلوغرام* كيلوجرام*"],
["lose","lose losing lost loss drop* dropped cut cutting shed lean slim* khaset akhes","خس* نزل* تخسيس تنشيف* انشف* خساره فقد* انحف* نحاف*"],
["gain","gain* gained bulk* bigger mass grow* zedt","زاد* زياد* زدت* تضخيم* ضخم* كتله اكبر"],
["change","change* chang* adjust* modify edit update gheyar ghayar","غير* تغيير* اعدل* تعديل* عدل*"],
["goal","goal* target* aim","هدف* اهداف* مستهدف* المطلوب"],
["when","when date eta long until till emta","امتي متي موعد"],
["why","why reason how come cause leh leih","ليه ليش لماذا سبب* لييه"],
["howmany","many count times total number often kam","كام كم عدد مره مرات قديش"],
["howmuch","much amount quantity adeh ad","قد مقدار كميه الكميه"],
["avg","average* avg averaging typical* mean usually normally general","متوسط* معدل* عاده غالبا بالعاده المعتاد"],
["sess","workout* session* gym train training trained trains exercise* sesh tamreen tamrin","تمرين* تمرن* تمارين* جيم الجيم حصه حصص* سيشن* تدريب* تدرب* النادي لعبت بلعب العب هلعب"],
["today","today todays tonight now rn enaharda elnaharda nharda","النهارده اليوم دلوقتي الان الحين هلا للنهارده انهارده"],
["yest","yesterday last night embare7 imbare7 embareh","امبارح البارحه امس مبارح"],
["tomor","tomorrow tomorrows tmrw tmr tomoz bokra bukra","بكره بكرا غدا باكر الغد"],
["next","next upcoming following coming gay","الجاي الجايه القادم القادمه بعد"],
["week","week weeks weekly esboo3 osboo3","اسبوع* اسابيع* هالاسبوع الويك"],
["month","month* monthly shahr","شهر* شهور* هالشهر"],
["wkend","weekend* saturdays sundays fridays","ويكند الويكند عطله العطله نهايه"],
["wday","monday* tuesday* wednesday* thursday* friday* saturday* sunday* mon tue tues wed thu thurs fri sat sun","الاحد الاتنين الاثنين التلات الثلاثاء الاربع الاربعاء الخميس الجمعه السبت حد اتنين"],
["whichday","which day days weekday* yom ayam","انهي اي يوم ايام الايام"],
["miss","miss* skip* skipped bailed ditched fawett","فات* فوت* غبت* مرحتش ماروحتش تغيب* ضاع* ضيع*"],
["consist","consisten* regular* commit* disciplin* adher* habit* steady","ملتزم* التزام* منتظم* انتظام* بانتظام مواظب* مقصر*"],
["streak","streak* row consecutive nonstop straight","ستريك* الستريك سلسله* متتالي* ورا متواصل*"],
["strong","strong* strength stronger power","قوي* قوه* اقوي* قوتي"],
["best","best max record* pr prs pb heaviest highest most top peak 1rm","اعلي اقصي رقم ارقام* ماكس قياسي اكبر"],
["least","least lowest weakest less worst behind lagging neglect* weak* fewest","اقل اضعف ضعيف* مهمل* اهمل* متاخر*"],
["most","most more favorite favourite mostly highest","اكتر اكثر اغلب"],
["stuck","stuck plateau* stall* glued budge budging stagnant same frozen wall moving stopped nothing","ثابت* واقف* ثبات* معلق* متغير اتغير وقف* بيتحرك محلك نفس"],
["progress","progress* improv* improve advanc* result*","تقدم* تحسن* اتحسن* نتيج* نتايج* تطور*"],
["trend","trend* direction way going","ماشي* اتجاه* طريق* رايح"],
["compare","compare* compared comparison versus vs difference different than","قارن* مقارن* مقابل فرق الفرق عن"],
["summary","summary summarize recap review report breakdown wrap overview rundown","ملخص* لخص* تقرير* راجع* مراجعه حصيله"],
["learn","learn* learned notice* noticed pattern* figured observe* picked spotted","لاحظ* اتعلمت* تعلمت* عرفت* اكتشف* استنتج* عادات* عاداتي نمط*"],
["knowme","know remember profile details info store saved have about teraf","تعرف* فاكر* معلومات* بيانات* عارف* بتعرف"],
["muscle","muscle* body part group adala","عضله* عضلات* عضل عضليه عضلاتي"],
["bodyp","chest back legs leg arms shoulders shoulder biceps triceps glutes calves quads hamstrings abs core delts traps lats","صدر* ضهر* رجل* كتف* كتاف* باي تراي بطن* ارداف* سمانه* ساق* فخد* ذراع* الدراع الترابيس الباي"],
["exercise","bench squat* deadlift* press curl* pulldown row rows pullup* pull ups dips lunge* plank* thrust* raise* fly flyes extension* ohp rdl burpee* cable machine dumbbell* barbell","بنش* سكوات* ديدلفت* برس بريس كيرل* عقله* ضغط* لانج* بلانك* ثرست* رفرفه تفتيح* دمبل* بار* هيب جهاز* سمث* سحب*"],
["lift","lift* lifts weights bar plates load","رفع* ارفع* شيل* بشيل* اوزان* حديد"],
["swap","swap* replace* instead substitute switch alternative* rather badel","بدل* بديل* بداي* استبدل* مكان عوض*"],
["remove","remove* delete* drop take out rid ditch sheel","امسح* احذف* شيل* الغ* حذف*"],
["add","add adding include throw include extra deef","ضيف* اضف* اضيف* حط* زود*"],
["howto","how form technique properly correctly setup grip ezay","ازاي كيف شلون طريقه الطريقه اداء تكنيك اعمله"],
["suggest","suggest* recommend* ideas idea options give advice top","اقترح* رشح* انصح* تنصح* نصيحه اقتراح* فكره افكار"],
["pain","pain* hurt* hurts ache* aching sharp injur* twinge sore* pinch* clicking","وجع* الم* بيوجع* بتوجع* توجع* تعب* مجروح شد مشدود اصاب* حرقان* تكتك"],
["joint","knee* elbow* wrist* ankle* hip hips neck lower","ركب* كوع* رسغ معصم* كاحل* رقب* مفصل*"],
["sore","sore* doms tired exhaust* wiped fatigue* recover* drained dead stiff","مكسر* تعبان* مرهق* ارهاق* هلكان* متكسر* استشفاء خلصان*"],
["rest","rest off break pause relax","راح* اريح* ارتاح* اجازه* استراحه"],
["easy","easy easier too light breeze boring effortless","سهل* خفيف* هين* ساهل*"],
["hard","hard harder tough brutal difficult challenging intense push","صعب* تقيل* اتقل* شديد* قاسي* اصعب* جامد*"],
["deload","deload* lighter reduce backoff dial","ديلود* تخفيف* خفف* اخفف*"],
["short","short shorter quick quickly rush rushed hurry squeeze min mins minutes minute hour time busy","قصير* اقصر* قصر* بسرعه سريع* دقيقه دقايق ساعه وقت* مستعجل* مشغول* مزنوق*"],
["duration","long longer duration last length spend","مده مدته بتاخد طول* اطول"],
["travel","travel* trip flight vacation holiday abroad hotel away safar","سفر* مسافر* اسافر* رحله فندق* مصيف* اجازه"],
["kit","home equipment bands band dumbbells only without hotel park machine* kettlebell","بيت البيت معدات* ادوات* معايا استك* عندي"],
["food","eat* food foods diet snack* meal* ate hungry hunger dish cook* akl akalt bakol","اكل* كل اكلت* طعام* وجب* جعان* جوع* سناك* طبخ* باكل اتناول* تناول* دايت*"],
["mealname","breakfast lunch dinner supper snack fetar ghada 3asha","فطار* فطور* غدا* غداء* عشا* عشاء* سحور افطر* اتغدي* اتعشي*"],
["foodname","chicken rice egg eggs oats bread milk yogurt yoghurt cheese beef fish tuna salmon pizza burger banana apple potato* pasta beans foul koshari lentils shawarma chocolate almonds peanut dates koshary","فراخ* دجاج* رز* ارز* بيض* عيش خبز شوفان* لبن حليب زبادي* جبن* لحم* سمك* تونه* بيتزا* برجر* موز* تفاح* بطاط* مكرون* فول* كشري* عدس* شاورم* شوكولات* لوز تمر* بلح طعميه*"],
["log","log logged record* track* enter* put write sagel","سجل* تسجيل* سجلت* اكتب* دون* دخل*"],
["fix","wrong mistake* oops fix correct* undo accident* meant","غلط* صلح* خطا* بالغلط صحح* نسيت* رجع*"],
["left","left remaining still room remain leftover","فاضل* باقي* الباقي لسه متبقي* تبقي"],
["over","overate over binge* binged cheat* blew pigged stuffed exceeded party","زودت* عكيت* بالغت* افترس* عزومه خربت* بوظت* دمرت*"],
["enough","enough hitting hit reach* meet short under","كفايه كافي* بكفي* يكفي* وصل* اوصل* بوصل* بحقق*"],
["should","should shud need ought supposed must","لازم المفروض ينبغي محتاج* احتاج* يجب احتياج* ممكن ينفع"],
["fat","fat percentage percent bf bodyfat composition","دهون* نسبه* الدهن دهن"],
["bmi","bmi mass index","موشر* bmi بي"],
["plan","plan program programme routine split schedule template","برنامج* خطه* جدول* خطط الخطه"],
["new","new fresh scratch start over restart build create","جديد* ابدا ابني* بناء* اول الصفر"],
["move","move shift push reschedule postpone bring","انقل* نقل* اجل* قدم* حول* ارحل*"],
["effect","affect* effect* impact* influence* connection link matter correlat* depend* because relation","تاثير* ياثر* بياثر* بتاثر* يوثر* بيوثر* علاقه* مرتبط* بيفرق*"],
["mood","motivation* lazy unmotivated feel quit quitting give up bother sad discouraged frustrated","نفسي زهقت* زهق* مليت* محبط* كسل* ماليش مكتيب* طاقتي عايز ازهق* استسلم*"],
["useless","useless stupid dumb trash garbage suck* idiot rubbish hate","غبي* فاشل* حمار* متفهمش مبتفهمش فايده تافه* مالكش ملكش"],
["bot","bot robot ai human real person computer","روبوت* بوت* بشر* انسان* حقيقي* الي ذكاء"],
["thanks","thanks thank thx ty cheers appreciate legend awesome shokran","شكر* تسلم* يعطيك متشكر* مشكور* حبيبي"],
["hello","hello hi hey yo morning evening salam sup","اهلا* سلام* هاي هلا مرحبا* ازيك صباح مساء ازيكم الو"],
["help","help can do able features feature capabilities","ساعد* مساعد* تقدر* بتعمل قدرات* تفيد*"],
["keep","keep leave never mind nevermind nvm forget cancel nah stay","سيب* خلي* خلاص بلاش انسي* زي ماهو كنسل* متغيرش"],
["world","weather football match news politics movie code capital song joke president stock* bitcoin homework","طقس الجو* ماتش* كوره اخبار فيلم* نكته عاصمه رييس اغنيه سعر الدولار"],
["neg","not no dont cant didnt doesnt havent isnt wont never nothing without mesh msh","مش لا ما ليس لم مفيش ولا غير مبقاش مفيهاش"],
["past","did was were had been went got ago since last","كان* كنت* من فات قبل اخر الماضي* منذ بقالي بقاله"],
["mine","my mine im ive i me","انا عندي بتاعي بتاعتي لدي ليا معايا"],
["will","will gonna going ill plan expect","ه* هيبقي هوصل هكون راح"]
];
var PRE="(?:[وف])?(?:ال|لل|بال|[بلكهح])?(?:[ايتن])?";
var CON=LIST.map(function(r){
  function en(w){return w.slice(-1)==="*"?w.slice(0,-1)+"[a-z]*":w;}
  function ar(w){return PRE+(w.slice(-1)==="*"?w.slice(0,-1)+"\\S*":w+"(?:ي|ك|نا|ها|ه)?");}
  return [r[0],new RegExp("^(?:"+r[1].split(" ").map(en).join("|")+"|"+r[2].split(" ").filter(function(w){return w.length>2;}).map(ar).join("|")+"|"+r[2].split(" ").filter(function(w){return w.length<=2;}).join("|")+"|\u0000)$")];});
var memo={},size=0;
/* The ideas in one word. */
function ideas(w){
  if(memo[w])return memo[w];
  if(size>4000){memo={};size=0;}size++;
  return memo[w]=CON.filter(function(c){return c[1].test(w);}).map(function(c){return c[0];});}
export {ideas};
