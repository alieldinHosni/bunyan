/* Bunyan — the exercise search (5.21)
   Owner, 29 Dec: "sometime I search and I don't find the exercise but sometimes that because the name is different …
   make the search engine smarter, see how whatever famous search engine operates and replicate that".
   As those work, in five steps:
   1 what was typed is cleaned: joined words ("push ups"), short forms ("db rdl"), small words ("how to do");
   2 each word is looked for in every name an exercise has (its own, the one on the screen, the ones people use:
     data/exalso.js), in English, Arabic and Arabic in Latin letters: as it is, its plural, the same thing said
     another way (SAME), a word it begins, and, when it is none of these, one a letter or two away or that sounds it;
   3 words that name a muscle, a part of one, a gear or a place are read as that, not as letters (AREA, GEAR);
   4 the best are first: how much of a name was said, then how famous the exercise is (TOP), then the person's own;
   5 nothing with all the words: the ones with the most of them, said to be near (near).
   Loaded a moment after the start, or when the search is opened. */
import {alsoNames, LIB, shownAs} from "../data/exercises.js";
import {ear, edits, fold} from "./text.js";

/* Two words written as one, both ways, before anything else. */
var JOIN=[[/\bjack ?kni(fe|ves)\b/g,"jackknife"],[/\bgood ?morn[a-z]*/g,"goodmorning"],[/\bpul+ ?(ups?|u$)/g,"pullup"],[/\bpush u$/g,"pushup"],[/\b(push|pull|chin|sit|step|press|muscle|get|roll|clean|warm|cool|crunch) (ups?)\b/g,"$1$2"],[/\bv (ups?|sits?)\b/g,"v$1"],[/\b(pull|push|press) (downs?|dwon|donw|dow|dowm)\b/g,"$1down"],[/\bdead ?(lifts?|lifting)\b/g,"deadlift"],[/\bskull ?crush(ers?|ing)\b/g,"skullcrusher"],
  [/\bkick ?(backs?)\b/g,"kickback"],[/\bt ?bar\b/g,"tbar"],[/\bez ?bar\b|\be z bar\b/g,"ez bar"],[/\bpull ?overs?\b/g,"pullover"],[/\bcross ?(overs?)\b/g,"crossover"],[/\bbench ?press(es)?\b/g,"bench press"],[/\bwood ?chop(s|pers?)?\b/g,"woodchop"],[/\bbody ?weight\b/g,"bodyweight"],
  [/\bbar ?bells?\b/g,"barbell"],[/\bdumb ?bells?\b/g,"dumbbell"],[/\bkettle ?bells?\b/g,"kettlebell"],[/\bland ?mines?\b/g,"landmine"],[/\bface ?pulls?\b/g,"face pull"],[/\bstair ?master\b/g,"stairmaster"],[/\btread ?mills?\b/g,"treadmill"],[/\bsuper ?mans?\b/g,"superman"],[/\bhamstring ?curls?\b/g,"hamstring curl"],
  [/\bfly(e?s)\b|\bflyes?\b|\bflies\b/g,"fly"],[/\bone (arm|armed|hand|handed)\b|\b1 (arm|hand)\b|\bunilateral\b/g,"single arm"],[/\b(one|1) (leg|legged)\b/g,"single leg"],[/\bsingle armed\b/g,"single arm"],[/\bsingle legged\b/g,"single leg"],[/\b(two|2|both) (arms?|hands?)\b/g,"two arm"],[/\bup ?right\b/g,"upright"],
  [/\bbent ?over\b/g,"bentover"],[/\bstep ?mill\b/g,"stepmill"],[/\bgood ?mornings?\b/g,"goodmorning"],[/\bjump ?rop(e|ing)\b/g,"jumprope"],[/\bab ?wheel\b/g,"ab wheel"],[/\bcal(fs|ves?|vs)\b/g,"calf"],[/\bsix ?packs?\b/g,"sixpack"],[/\bflys\b/g,"fly"],[/\bstiff leg(ged)?\b/g,"stiffleg"],[/\bstraight leg(ged)?\b/g,"straightleg"],
  [/هيب ?ثرا?ست|هيب ?تراست/g,"هيب ثرست"],[/مايل ل(ل)?اسفل/g,"واطي"],[/سك[ا]?ل ?كراشر/g,"سكالكراشر"],[/بيك ?ديك/g,"بيك ديك"],[/بدون (اجهزه|معدات|ادوات)|من غير (اجهزه|معدات|ادوات)/g,"بيت"],[/\b(no|without) (equipment|gear|weights?|machines?)\b/g,"home"],[/ديد ?ليفت|ديد ?لفت|ديدليف[تط]|دد ?ليفت|ديدلفت/g,"ديدليفت"],[/بوش ?اب(س)?|بوش ?ابز/g,"بوشاب"],[/بول ?اب(س)?/g,"بولاب"],[/سيت ?اب(س)?/g,"سيتاب"],[/بول ?داون/g,"بولداون"],[/بوش ?داون/g,"بوشداون"],[/بول ?اوفر/g,"بولاوفر"],[/كيك ?باك/g,"كيكباك"],[/ستيب ?اب/g,"ستيباب"],[/كروس ?اوفر/g,"كروساوفر"],[/كيتل ?بيل|كيتل ?بل|كيتلبيل/g,"كيتلبل"],[/سوبر ?مان/g,"سوبرمان"],[/تي ?بار/g,"تيبار"],[/ليج ?بر[يـ]?س/g,"ليج بريس"]];
/* Short forms, as written on a program. */
var SHORT={db:"dumbbell",dbs:"dumbbell",dbell:"dumbbell",bb:"barbell",bbell:"barbell",kb:"kettlebell",kbs:"kettlebell",bw:"bodyweight",sm:"smith",mb:"medicine ball",rdl:"romanian deadlift",rdls:"romanian deadlift",sldl:"stiffleg deadlift",dl:"deadlift",dls:"deadlift",sldls:"stiffleg deadlift",bss:"bulgarian split squat",rfess:"bulgarian split squat",
  ohp:"overhead press",oh:"overhead",chins:"chinup",goblin:"goblet",crusher:"skullcrusher",crushers:"skullcrusher",morning:"goodmorning",mornings:"goodmorning",chop:"woodchop",chops:"woodchop",sixpack:"ab",cgbp:"closegrip bench press",cgp:"closegrip press",bp:"bench press",ghr:"glute ham raise",ghd:"glute ham raise",tgu:"turkish getup",hspu:"handstand pushup",ttb:"toes to bar",t2b:"toes to bar",inc:"incline",incl:"incline",dec:"decline",decl:"decline",ext:"extension",exts:"extension",lat:"lat",lats:"lat",ug:"underhand",sa:"single arm",sl:"single leg",alt:"alternating",mil:"military",tri:"triceps",tris:"triceps",tricep:"triceps",bi:"biceps",bis:"biceps",bicep:"biceps",delts:"shoulder",delt:"shoulder",pecs:"chest",pec:"pec",
  quad:"quads",ham:"hamstring",hams:"hamstring",hammy:"hamstring",hammies:"hamstring",glut:"glute",gluts:"glute",abs:"ab",add:"adduction",abd:"abduction",obl:"oblique",trx:"suspended trx",farmer:"farmer",farmers:"farmer"};
/* One thing, a line each, the first word its key. "_" holds two words together. Weaker cousins are not here. */
var SAME=("press بريس برس دفع بريسس بريص press presses pressing|bench بنش بينش بانش bench bensh bnsh banch|squat سكوات سكوت اسكوات سكواد قرفصاء سكواتس squat squatting sqwat skwat|deadlift ديدليفت رفعه_ميته رفعه_مميته deadlift|row رو رووينج تجديف row rowing rows|pull سحب شد pull sa7b sahb|saw منشار monshar monshaar|lowerback قطنيه 2atanya atania katanya|"
+"curl كيرل كورل ثني كير curl curls curling|raise رفرفه رايز رفرفة raise raises lateralraise rafrafa refrafa rfrfa rafrafah|fly فلاي فلايز تفتيح فراشه fly butterfly farasha faracha tafte7 tafteh|pulldown بولداون سحب_عالي سحب_امامي pulldown|pullup بولاب عقله pullup 3o2la o2la oqla 3okla 3oqla okla ogla|chinup تشيناب شيناب chinup|pushup بوشاب ضغط_ارضي pushup pressup|"
+"dip ديب ديبس متوازي dip dips dipping motawazi mtwazy|lunge لانجز لانج لنجز لانجيز طعن اندفاع lunge lunges|crunch كرانش كرنش كرانشز طحن crunch crunches|situp سيتاب situp|plank بلانك بلنك plank planks|extension اكستنشن اكستينشن اكستنشين تمديد extension extensions|pushdown بوشداون pushdown pressdown|kickback كيكباك رفس kickback|"
+"shrug شراج شرج شراجز هز shrug shrugs|thrust ثرست ثراست تراست thrust|bridge بريدج جسر bridge|pullover بولاوفر pullover|crossover كروساوفر كروس crossover cross|carry حمل كاري carry walk|swing سوينج مرجحه swing swings|clean كلين clean|snatch سناتش خطف snatch|jerk جيرك نتر jerk|stretch استريتش سترتش اطاله اطالات مط تمدد stretch stretches stretching etala itala|"
+"stairs سلم سلالم درج stairs stair staircase|stationary ثابته ثابت sabta stationary|stepup ستيباب صعود_الدرجه stepup|goodmorning جودمورنينج جود_مورنينج صباح_الخير goodmorning|jump قفز نط جامب jump jumps jumping hop leap|run جري ركض مشايه السير سير mashaya running run jogging jog treadmill garey gary|walk مشي مشايه mashaya walking walk|bike عجله دراجه بسكلته سبينينج bike agala 3agala bicycle bicycling cycling cycle spinning|elliptical اليبتيكال اوربتراك elliptical crosstrainer orbitrek orbitrac|jumprope نط_الحبل حبل_نط نط_حبل jumprope skipping|"
+"barbell بار باربل بالبار barbell bar baar|dumbbell دمبل دامبل دمبلز دمبلين دمبلات دنبل دامبلز dumbbell dumbell dumbel dumble dambel dembel dombel|cable كيبل كابل كابلات سلك cable cables kebl kabel|machine جهاز ماكينه مكنه اجهزه ماشين machine machines gehaz jehaz|kettlebell كيتلبل كتلبل kettlebell|bodyweight وزن_الجسم بوزن_الجسم bodyweight calisthenics|band استك استيك باند شريط_مقاومه مطاط band bands banded resistanceband astek|"
+"smith سميث سمث smith|ez زجزاج زجزاجي ازد ez zigzag|rope حبل روب rope 7abl habl|plate طاره طارات plate|ball كوره كره ball|trx تراكس trx|landmine لاندماين landmine|vbar مثلث vbar|incline انكلاين انكلين عالي مائل علوي incline inclined 3aly 3ali 3alwy aly|decline ديكلاين ديكلين واطي منحدر سفلي سفليه decline declined sofly sefly|flat مستوي فلات flat|seated جالس قاعد سيتد seated sitting|"
+"standing واقف ستاندنج standing|lying نايم مستلقي نائم لاينج lying supine laying|kneeling راكع ركوع نص_ركبه kneeling|front امامي قدام فرونت front amami|rear خلفي ورا rear back khalfy khalfi 5alfy|side جانبي جنب جمبي سايد لاترال side lateral ganby ganbi gamby|reverse عكسي ريفيرس ريفرس reverse|wide واسع وايد wide wasea3|close ضيق كلوز close narrow closegrip|neutral متقابله محايد neutral|underhand معكوس underhand supinated|overhand overhand pronated|"
+"single واحده فردي سنجل single|two مزدوج double two|alternating تبادل بالتبادل alternating alternate|overhead فوق_الراس اوفرهيد overhead|hammer هامر شاكوش hammer hummer shakoosh shakosh|romanian روماني رومانيان romanian romania rumanian|bulgarian بلغاري بلجاري بلغارى bulgarian|sumo سومو sumo|goblet جوبلت جوبليت كاس goblet|hack هاك hack|front_ فرونت|preacher ارتكاز لاري بريتشر preacher scott larry|concentration تركيز concentration|"
+"arnold ارنولد arnold|military ميليتري عسكري military|zottman زوتمان zottman|spider سبايدر عنكبوت spider|skullcrusher فرنسي سكالكراشر skullcrusher|face فيس وجه face|upright ابرايت مستقيم upright|leg ليج سيقان رجل ارجل رجول رجلين ساق legs leg degl regl rgl reglen|arm دراع ذراع دراعات ذراعين arm arms dera3 dra3|hip هيب ورك hip|knee ركبه knee knees|wall حيطه حائط جدار wall|farmer مزارع فارمر farmer|mountain متسلق ماونتن mountain|climber كلايمبر climber|"
+"burpee بيربي بيربيز burpee|jack جاكس jack|donkey دونكي حمار donkey|walking مشي walking|"
+"chest صدر صدور تشيست chest pectoral pecs seder sedr sadr|back ضهر ظهر باك back dahr dhahr zahr daher|lat لات مجنص مجانص جناح lat latissimus magnas|shoulder كتف كتاف اكتاف كتفين شولدر shoulder deltoid ketf ktaf aktaf katef|biceps باي بايسبس بايسيبس بيسبس بايسبز biceps bay baysebs|triceps تراي ترايبس ترايسبس ترايسيبس تراي_سبس تريسبس triceps tray|forearm سواعد ساعد forearm sa3ed|wrist رسغ معصم wrist|grip قبضه قبضة grip|"
+"quads رجل_امامي فخذ_امامي كوادز quads quadriceps|hamstring رجل_خلفي فخذ_خلفي هامسترنج hamstring|glute الاليه اليه مؤخره موخره جلوتس جلوت ارداف طيز glute gluteus gluteal butt booty bum mo2akhera moakhera|calf سمانه سمانة بطه بطات batta batat calf gastrocnemius soleus semana samana smana|adduction ضم_الرجل ضم اداكشن adductor adduction adductors|abduction فتح_الرجل فتح ابداكشن abductor abduction abductors|"
+"ab بطن بطون كرش معده ab abdominal abdominals core belly stomach baten batn botn|oblique جوانب خواصر خاصره oblique obliques waist|trap ترابيس ترابس تراب trap traps trapezius tarabees tarabis trabes|neck رقبه neck ra2aba|pelvic حوض pelvic|floor ارض floor|machinefly ").split("|");
/* Parts of a muscle, and wider words: what an exercise has to be. m muscle, n its name says, x its name says not; w how sure. */
var AREA=[
  {q:"rear shoulder|rear delt|posterior delt|back shoulder|shoulder rear|كتف خلفي|خلفي كتف|كتف ورا|ketf khalfy|ketf 5alfy",m:"Shoulders",n:/rear|reverse (machine |cable )?fl|face pull|pull apart|bent.?over.*(lateral|raise)|back fly|y-t-w|sled reverse/i,x:/press|calf/i},
  {q:"side shoulder|side delt|lateral delt|middle delt|medial delt|lateral shoulder|كتف جانبي|جانبي كتف|كتف جنب",m:"Shoulders",n:/lateral|side.*(raise|lateral)|upright|lu raise|y-raise|scaption/i,x:/rear|bent.?over|reverse|stretch/i},
  {q:"front shoulder|front delt|anterior delt|كتف امامي|كتف قدام",m:"Shoulders",n:/front|press|scaption/i,x:/rear|lateral|stretch|leg|squat/i},
  {q:"upper chest|chest upper|upper pec|صدر علوي|صدر عالي|علوي صدر|seder 3alwy|seder 3aly|sedr 3ali",m:"Chest",n:/incline|low.*crossover|low cable|landmine|reverse triceps bench/i,x:/push-up|decline|stretch/i},
  {q:"lower chest|chest lower|lower pec|صدر سفلي|صدر واطي|صدر تحت|سفلي صدر",m:"Chest",n:/decline|dip|^cable crossover/i,x:/push-up|stretch/i},
  {q:"inner chest|middle chest|صدر داخلي",m:"Chest",n:/fly|crossover|pec deck|butterfly|svend|squeeze|close/i},
  {q:"lower back|erector|erectors|spinal erectors|قطنيه|2atanya|اسفل الضهر|اسفل الظهر|ضهر تحت|ضهر سفلي|ظهر سفلي",m:"Back Hamstrings Glutes",n:/hyperext|back extension|good morning|deadlift|superman|bird dog|lower back|rack pull|locust|reverse hyper|cat stretch|pelvic tilt/i,x:/single|side deadlift/i},
  {q:"upper back|mid back|middle back|rhomboid|rhomboids|اعلي الضهر|اعلي الظهر|ضهر علوي|ظهر علوي",m:"Back Shoulders",n:/row|face pull|pull apart|shrug|reverse fl|upper back|middle back|rhomboid|t-bar/i,x:/upright/i},
  {q:"lat|lats|latissimus|مجنص|مجانص|لات|جناح|magnas|back width|عرض الضهر",m:"Back",n:/pulldown|pull-?up|chin|pullover|lat\b|latissimus/i,w:.5},
  {q:"trap|traps|trapezius|ترابيس|ترابس|tarabees",m:"Back Shoulders Neck",n:/shrug|upright row|farmer|rack pull/i,w:.8},
  {q:"inner thigh|inner thighs|adductor|adductors|groin|فخذ داخلي|داخل الفخذ|الفخذ الداخلي|ضم",m:"Adductors",n:/adduct|groin|copenhagen|cossack|plie|butterfly stretch|side lunge|lateral lunge/i,or:1},
  {q:"outer thigh|outer thighs|abductor|abductors|hip abductor|side glute|glute med|glute medius|فخذ خارجي|جانب المؤخره",m:"",n:/abduct|clamshell|fire hydrant|lateral walk|monster walk|side leg raise/i,or:1},
  {q:"hip flexor|hip flexors|iliopsoas|psoas",m:"",n:/hip flex|couch stretch|knee raise|leg raise|kneeling hip|straight-leg raise/i,or:1},
  {q:"lower ab|lower abs|abs lower|lower stomach|lower belly|بطن سفلي|بطن سفليه|معده سفليه|بطن تحت|batn sofly|baten sofly|اسفل البطن|كرش",m:"Core",n:/leg raise|knee raise|reverse crunch|leg pull|flutter|scissor kick|hip raise|leg tuck|hanging/i,x:/stretch/i},
  {q:"upper ab|upper abs|بطن علوي",m:"Core",n:/crunch|sit-?up/i,x:/reverse|oblique/i},
  {q:"side ab|side abs|oblique|obliques|love handles|waist|بطن جانبي|جوانب|الجوانب|خواصر|الجنب",m:"Core",n:/oblique|side|twist|wood|windmill|windshield|pallof|rotation|cross-body|suitcase|elbow to knee|heel touch|landmine 180/i,x:/stretch|leg raises/i},
  {q:"rotator cuff|cuff|external rotator",m:"",n:/external rotation|internal rotation|cuban|dumbbell lying (pron|supin)|pass-through|wall slide|face pull/i,or:1},
  {q:"serratus",m:"",n:/scapular push|pullover|wall slide|serratus/i,or:1},
  {q:"brachialis",m:"",n:/hammer|brachialis|reverse.*curl|zottman/i,or:1},
  {q:"shin|shins|tibialis|tibia|قصبه",m:"",n:/tibialis|dorsiflex/i,or:1},
  {q:"ankle|ankles|كاحل",m:"",n:/ankle|balance|heel-to-toe/i,or:1},
  {q:"leg|legs|leg day|lower body|رجل|ارجل|رجول|regl|legs day|رجلين",m:"Quads Hamstrings Glutes Adductors Calves",w:.62},
  {q:"arm|arms|bigger arm|دراع|ذراع|دراعات|ذراعين|dera3",m:"Biceps Triceps Forearms",w:.62},
  {q:"thigh|thighs|فخذ|فخاد|افخاذ|الفخذ",m:"Quads Hamstrings Adductors",w:.7},{q:"front thigh|front leg|رجل امامي|فخذ امامي",m:"Quads",n:/extension|squat|press|lunge|quad/i,x:/calf/i},{q:"back thigh|back leg|رجل خلفي|فخذ خلفي|خلفيه",m:"Hamstrings",n:/curl|deadlift|hamstring|good|glute.?ham/i},
  {q:"upper body",m:"Chest Back Shoulders Biceps Triceps",w:.6},{q:"full body|whole body",m:"",n:/burpee|thruster|clean|snatch|turkish|bear crawl|mountain climber|swing|rowing|renegade/i,or:1},
  {q:"posterior chain",m:"Hamstrings Glutes Back",n:/deadlift|good morning|hyperext|thrust|swing|bridge|glute.?ham/i},
  {q:"posture",m:"",n:/face pull|pull apart|wall slide|chin tuck|y-t-w|reverse fl|thoracic|pass-through/i,or:1},
  {q:"grip strength|grip training|hand grip|hand strength|stronger grip|قبضه اليد|قوه القبضه|تقويه القبضه",m:"",n:/dead hang|farmer|plate pinch|wrist roller|gripper|hand squeeze|finger curl|one handed hang|rope climb/i,or:1},
  {q:"balance|توازن|اتزان|التوازن|balance training",m:"",n:/balance|heel-to-toe|single-leg rdl|tandem/i,x:/snatch|jerk|downward/i,or:1},
  {q:"knee|knees|knee strength|stronger knees|ركبه|ركب|للركبه|الركبه",m:"",n:/terminal knee|quad set|straight-leg raise|leg extension|seated knee ext|wall sit|step-down|spanish squat|heel slide|sit-to-stand/i,or:1,w:.8},
  {q:"kegel|kegels|pelvic floor|كيجل|قاع الحوض",m:"",n:/pelvic floor/i,or:1},
  {q:"cardio|كارديو|حرق|لياقه",m:"Cardio",w:.8},{q:"sport|sports|رياضه|رياضات",m:"Sports",w:.8},
  {q:"stretch|stretching|mobility|flexibility|اطاله|اطالات|مرونه|سترتش|etala",m:"",n:/stretch|pose|greatest|cat stretch|circles|leg swings|thoracic|smr|mobilisation|hug|pass-through/i,or:1,w:.75},
  {q:"foam roll|foam roller|foam rolling|فوم رولر|فوم|رولر|massage|smr|myofascial",m:"",n:/-SMR$/,or:1},
  {q:"plyometric|plyometrics|plyo|explosive|بلايومتركس",m:"",n:/jump|hop|bound|plyo|leap|slam|throw/i,or:1},{q:"isometric|isometrics|static hold|ثبات",m:"",n:/hold|plank|isometric|wall sit|hang\b|l-sit|quad set/i,or:1,w:.8}];
/* Muscles as the library files them; gear as well. */
var MUS={chest:"Chest",back:"Back",shoulder:"Shoulders",biceps:"Biceps",triceps:"Triceps",forearm:"Forearms",quads:"Quads",hamstring:"Hamstrings",glute:"Glutes",calf:"Calves",ab:"Core",neck:"Neck"};
var GEAR={barbell:"Barbell",dumbbell:"Dumbbell",cable:"Cable",machine:"Machine",kettlebell:"Kettlebell",bodyweight:"Bodyweight",band:"Band"};
var PLACE=/^(home|بيت|منزل|منزلي|البيت|bait|house|hotel|travel|nogear)$/;
/* Said without naming an exercise. */
var SMALL={};("a an the and or of for to on in at with my me i do does how what is are best good great some any exercise exercises workout workouts movement training train day build bigger grow machine_ using use from by your that top gym lift get old older elderly senior seniors people person where you your builder one that "
 +"و او في من علي عن مع ل ب ال تمرين تمارين تمرينه تمرينات حركه حركات احسن افضل ازاي كيف عايز عاوز ابغي ابي اعمل العب لعب لعبه يوم للجيم جيم اقوي تكبير تقويه تقوية شد لل بال على tamrin tamreen tamareen el al ال كبار لكبار السن سن للسن اللي ده دي").split(" ").forEach(function(w){SMALL[fold(w)]=1;});
/* What people come to a gym knowing, the most famous first: first among equals. */
var TOP=("Barbell Bench Press - Medium Grip;Barbell Squat;Barbell Deadlift;Pullups;Pushups;Wide-Grip Lat Pulldown;Standing Military Press;Romanian Deadlift;Barbell Hip Thrust;Leg Press;Dumbbell Shoulder Press;Side Lateral Raise;Incline Dumbbell Press;Dumbbell Bench Press;Barbell Incline Bench Press - Medium Grip;Bent Over Barbell Row;Seated Cable Rows;One-Arm Dumbbell Row;Dumbbell Bicep Curl;Barbell Curl;Hammer Curls;Triceps Pushdown;Plank;"
 +"Bulgarian Split Squat;Leg Extensions;Seated Leg Curl;Lying Leg Curls;Standing Calf Raises;Face Pull;Pec Deck Fly;Cable Crossover;Triceps Pushdown - Rope Attachment;EZ-Bar Skullcrusher;Dips - Chest Version;Dips - Triceps Version;Goblet Squat;Hack Squat;Machine Chest Press;Dumbbell Flyes;Crunches;Dumbbell Lunges;Dumbbell Walking Lunge;Butt Lift (Bridge);Chin-Up;Preacher Curl;Cable Lateral Raise;Reverse Flyes;Hanging Leg Raise;Sumo Deadlift;Front Barbell Squat;"
 +"T-Bar Row with Handle;Dumbbell Romanian Deadlift;Barbell Shrug;Dumbbell Shrug;Cable Crunch;Russian Twist;Arnold Dumbbell Press;Machine Shoulder (Military) Press;Incline Dumbbell Curl;Standing Biceps Cable Curl;Close-Grip Barbell Bench Press;Hyperextensions (Back Extensions);Seated Calf Raise;Thigh Adductor;Thigh Abductor;Kettlebell Swing;Farmer's Walk;Cable Rope Overhead Triceps Extension;Reverse Machine Flyes;Smith Machine Squat;Straight-Arm Pulldown;Front Dumbbell Raise;Machine Lateral Raise;"
 +"EZ-Bar Curl;Concentration Curls;Tricep Dumbbell Kickback;Upright Barbell Row;Bodyweight Squat;Glute Kickback;One-Legged Cable Kickback;Mountain Climbers;Side Bridge;Burpee;Jumping Jacks;Rope Jumping;Dead Bug;Bird Dog;Superman;Ab Roller;Sit-Up;Bench Dips;Push-Ups - Close Triceps Position;Good Morning;Trap Bar Deadlift;Rack Pulls;Nordic Hamstring Curl;Inverted Row;Decline Barbell Bench Press;Smith Machine Bench Press;Lying T-Bar Row;Cat Stretch;Child's Pose;Reverse Barbell Curl;Pallof Press;Landmine Linear Jammer;Dumbbell Step Ups;Wall Sit;Running, Treadmill;Reverse Crunch;Donkey Calf Raises;Palms-Up Barbell Wrist Curl Over A Bench;Wall Push-Up;Hamstring Stretch").split(";");
var FAME=null;
function fame(n){if(!FAME){FAME=Object.create(null);TOP.forEach(function(x,i){FAME[x]=9-6*i/TOP.length;});}return FAME[n]||0;}

/* ---- words ---- */
function latin(w){return w.charCodeAt(0)<128;}
function stem(w){
  if(latin(w)){if(w.length>5&&/(oes|shes|ches|xes|sses)$/.test(w))return w.slice(0,-2);if(w.length>4&&/ies$/.test(w))return w.slice(0,-3)+"y";return w.length>3&&/[^su]s$/.test(w)&&!/(ceps|quads)$/.test(w)?w.slice(0,-1):w;}
  w=w.replace(/^[وف]?(بال|كال|لل|ال)(?=..)/,"");
  return w.length>4&&/ات$/.test(w)?w.slice(0,-2):w.length>3&&/ه$/.test(w)?w.slice(0,-1):w;}
function clean(s){
  s=fold(String(s||"").toLowerCase()).replace(/[٠-٩]/g,function(d){return "٠١٢٣٤٥٦٧٨٩".indexOf(d);}).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/['’`´]s\b/g,"").replace(/['’`´]/g,"").replace(/ء/g,"").replace(/[^a-z0-9\u0621-\u064a]+/g," ").trim();
  JOIN.forEach(function(j){s=s.replace(j[0],j[1]);});
  return s.replace(/\bclose grip\b/g,"closegrip").replace(/\s+/g," ").trim();}
function words(s){var o=[];clean(s).split(" ").forEach(function(w){if(!w)return;(SHORT[w]||w).split(" ").forEach(function(x){o.push(x);});});return o;}
var CON=null,PHR=null;
function setup(){
  CON=Object.create(null);PHR=[];
  SAME.forEach(function(l){var ws=l.trim().split(" "),k=ws[0].replace(/_/g,"");ws.forEach(function(x,i){
    if(i===0&&/_$/.test(x))return;
    if(x.indexOf("_")>0){PHR.push([fold(x.replace(/_/g," ")),k]);return;}
    x=fold(x);[x,stem(x)].forEach(function(y){var a=CON[y]=CON[y]||[];if(a.indexOf(k)<0)a.push(k);});});});
  AREA.forEach(function(a){a.l=a.q.split("|").map(function(x){return " "+words(x).map(stem).join(" ")+" ";});a.mm=a.m?a.m.split(" "):null;});}
var SEEN=Object.create(null);
function look(w){
  if(SEEN[w])return SEEN[w];
  var s=stem(w),c=CON[w]||CON[s];
  if(!c&&!latin(w)){var m=/^[وبلفك](.{2,})$/.exec(w),r=m&&(CON[m[1]]?m[1]:CON[stem(m[1])]?stem(m[1]):null);if(r){s=stem(r);c=CON[r]||CON[s];}}
  if(!c&&/\d/.test(w)&&/[a-z]/.test(w)){var f=w.replace(/3/g,"a").replace(/7/g,"h").replace(/2/g,"a").replace(/5/g,"kh").replace(/8/g,"gh");c=CON[f]||CON[stem(f)];}
  return SEEN[w]={w:w,s:s,c:c||[]};}

/* ---- the index ---- */
var IX=null,PART=null;
/* The names an exercise has: its own, the screen's, both Arabic ones (o.ar), and what people call it. */
function namesOf(n,ar){
  var p=n.replace(/\([^)]*\)/g," "),o=[[n,0],[p,0],[shownAs(n),0]];
  (ar?ar(n)||[]:[]).forEach(function(x){o.push([x,0]);});
  (alsoNames()[n]||"").split(";").forEach(function(x){o.push([x,1]);});
  return o;}
function fresh(o){return IX&&IX.lib===LIB&&IX.n===LIB.length&&IX.also===alsoNames()&&IX.key===(o&&o.key||"");}
/* Built in slices of ms while the phone has nothing to do, or, asked for before that, the rest at once. */
function warm(o,ms){
  if(fresh(o))return true;
  if(!CON)setup();
  if(!PART||PART.lib!==LIB||PART.n!==LIB.length||PART.also!==alsoNames()||PART.key!==(o&&o.key||""))PART={lib:LIB,n:LIB.length,also:alsoNames(),key:o&&o.key||"",voc:Object.create(null),list:[],i:0};
  var P=PART,t0=Date.now();
  while(P.i<P.n){
    if(ms&&P.i%8===0&&Date.now()-t0>=ms)return false;
    var l=P.lib[P.i],n=l[0],d={n:n,l:l,names:[],i:P.i},seen={};
    namesOf(n,o&&o.ar).forEach(function(x){var ws=words(x[0]);if(!ws.length)return;var t=ws.join(" ");if(seen[t])return;seen[t]=1;
      d.names.push({t:t,s:ws.map(stem).join(" "),raw:x[0],al:x[1],ws:ws.map(function(w){return (P.voc[w]=P.voc[w]||{x:look(w)}).x;})});});
    P.list.push(d);P.i++;}
  IX={lib:P.lib,n:P.n,also:P.also,key:P.key,docs:P.list,voc:Object.keys(P.voc).map(function(k){return P.voc[k].x;}),has:P.voc};
  IX.pre=function(w){return IX.voc.some(function(x){return x.w.indexOf(w)===0;});};PART=null;
  return true;}

/* How well a word of a name answers one typed. last: still being typed. */
function meets(q,x,last){
  if(x.w===q.w)return 1;
  if(x.s===q.s)return .98;
  for(var i=0;i<q.c.length;i++){var at=x.c.indexOf(q.c[i]);if(at>=0)return (i?.8:.93)-(at?.1:0);}
  var n=q.w.length;
  if(n>=2&&(last||n>=4)&&x.w.indexOf(q.w)===0&&!(q.c.length&&x.c.length&&!last))return (last?.7:.58)+.2*n/x.w.length;
  if(n>=2&&last&&!latin(q.w)&&x.s.indexOf(q.s)===0&&q.s.length>=2)return .68;
  return 0;}
function near(q,w,tol,last){
  if(latin(q.w)!==latin(w)||w.length<3)return 0;
  var n=q.w.length,d=edits(q.w,w,tol);
  if(d<=tol&&(w[0]===q.w[0]||d===1&&n>=5))return .62-.08*d;
  if(last&&n>=5&&w.length>n&&edits(q.w,w.slice(0,n),1)<=1)return .52;
  if(latin(w)&&n>=4&&q.w[0]===w[0]||/^[sckq]/.test(q.w)&&/^[sckq]/.test(w)){var e=ear(q.w);if(e.length>=3&&ear(w)===e&&Math.abs(w.length-n)<=3)return .5;}
  return 0;}
function reach(q,last){
  var out=new Map(),best=0,V=IX.voc,i,m;
  for(i=0;i<V.length;i++){m=meets(q,V[i],last);if(m){out.set(V[i].w,m);if(m>best)best=m;}}
  var n=q.w.length;
  /* The start of another word for it: "سما" of سمانة where the name has another. */
  if(!q.c.length&&n>=3){var ks={};for(var w in CON)if(w.indexOf(q.w)===0)CON[w].slice(0,1).forEach(function(k){ks[k]=Math.max(ks[k]||0,.6+.2*n/w.length);});
    V.forEach(function(x){x.c.slice(0,1).forEach(function(k){if(ks[k]>(out.get(x.w)||0)){out.set(x.w,ks[k]);best=Math.max(best,ks[k]);}});});}
  var fixed="";
  if(best<.6&&(n>=4||n===3&&!best&&!latin(q.w))){
    var tol=n>=7?2:1,ks2={},top=0;
    for(var c in CON){var h=near(q,c,tol,last);if(h)CON[c].slice(0,1).forEach(function(k){ks2[k]=Math.max(ks2[k]||0,h);});}
    var got=[];V.forEach(function(x){var h=near(q,x.w,tol,last);x.c.slice(0,1).forEach(function(k){h=Math.max(h,(ks2[k]||0)-.02);});if(h){got.push([x.w,h]);if(h>top)top=h;}});
    /* The closest reading only. */
    if(top>=best){out=new Map();got.forEach(function(g){if(g[1]>=top-.05)out.set(g[0],g[1]);});fixed=1;}}
  return {m:out,fixed:fixed};}

function known(w){return SMALL[w]||PLACE.test(w)||CON[w]||CON[stem(w)]||IX.has[w]||IX.has[stem(w)];}
function halves(w){
  if(w.length<6||IX.pre(w))return "";
  for(var i=3;i<=w.length-3;i++){var a=w.slice(0,i),b=w.slice(i);if((IX.has[a]||CON[a])&&(IX.has[b]||CON[b]||IX.has[stem(b)]))return a+" "+b;}
  return "";}
/* → {list:[LIB row…] the best first, by:{name: the other name it was found by}, near: only close, not all that was typed}.
   o: {key, ar(n) → its Arabic names, mine(n) → 0…3 how much it is this person's} */
function searchEx(text,o){
  o=o||{};if(!CON)setup();warm(o,0);
  var none={list:[],by:{},near:false,score:{}},full=clean(text),ws=words(text);if(!ws.length)return none;
  var ph=" "+ws.join(" ")+" ",asked=ws.join(" ");
  /* "ليج بريس" is a name; a part of a muscle, a gear or a place is a wish. */
  var wants=[];
  AREA.forEach(function(a){if(a.off)return;var s=" "+ws.map(stem).join(" ")+" ";a.l.forEach(function(l){if(s.indexOf(l)>=0&&!wants.some(function(w){return w.a===a;})&&!wants.some(function(w){return w.l.indexOf(l)>=0&&w.l!==l;}))wants.push({a:a,l:l});});});
  /* The longest reading of a word is the one meant: "rear delt", not also "delt". */
  wants=wants.filter(function(w){return !wants.some(function(v){return v!==w&&v.l.length>w.l.length&&v.l.indexOf(w.l)>=0;});});
  PHR.forEach(function(p){if(ph.indexOf(" "+p[0]+" ")>=0)ph=ph.replace(" "+p[0]+" "," "+p[1]+" ");});
  /* Two words run together: "legpress", "hipthrust". */
  ph=ph.trim().split(" ").map(function(w){return known(w)?w:halves(w)||w;}).join(" ");ph=" "+ph+" ";ws=ph.trim().split(" ");
  var home=false,hard=ph.trim().split(" ").filter(function(w){if(PLACE.test(w)||PLACE.test(stem(w))){home=true;return false;}return !SMALL[w]&&!SMALL[stem(w)];});
  if(!hard.length&&!home)hard=ph.trim().split(" ");
  var qs=hard.map(look),R=qs.map(function(q,i){return reach(q,i===qs.length-1&&!/\s$/.test(text));}),key=ws.join(" "),keyS=ws.map(stem).join(" "),hardS=" "+hard.map(stem).join(" ")+" ";
  /* Which of the words each wish speaks for. */
  wants.forEach(function(w){w.at=qs.map(function(q){return w.l.indexOf(" "+q.s+" ")>=0||w.l.indexOf(" "+q.w+" ")>=0;});if(!w.at.some(Boolean))w.at=qs.map(function(q){return q.c.some(function(c){return w.l.indexOf(" "+c+" ")>=0;});});});
  var alive=qs.map(function(q,i){return R[i].m.size>0||wants.some(function(w){return w.at[i];})||q.c.some(function(c){return MUS[c]||GEAR[c];});}),need=alive.filter(Boolean).length;
  if(!need&&!home)return none;
  /* Only a muscle and a gear ("back machine"): what works it, not what has the word in its name. */
  var pure=qs.length>0&&qs.every(function(q,i){return wants.some(function(w){return w.at[i];})||q.c.some(function(c){return MUS[c]||GEAR[c];});})&&(wants.length>0||qs.some(function(q){return q.c.some(function(c){return MUS[c];});})),one=qs.length===1;
  var out=[];
  IX.docs.forEach(function(d){
    var l=d.l,any=qs.map(function(){return 0;}),best=0,byName="",i,all=false,whole=false,own=false;
    if(home&&!/^(Bodyweight|Band|Dumbbell)$/.test(l[2]))return;
    var gear=qs.map(function(q){return q.c.some(function(c){return GEAR[c]&&GEAR[c]===l[2];});});
    d.names.forEach(function(nm){
      var hit=0,sum=0,used={},first=9,last=-1,order=0;
      for(i=0;i<qs.length;i++){var m=0,at=-1;
        for(var p=0;p<nm.ws.length;p++){var v=R[i].m.get(nm.ws[p].w)||0;if(v){if(v>m&&!(used[p]&&v<1)){m=v;at=p;}}}
        if(!m&&gear[i]){hit++;sum+=.9;order++;continue;}
        if(m){hit++;sum+=m;used[at]=1;if(at<first)first=at;if(at>last)order++;last=at;if(m>any[i])any[i]=m;}}
      if(nm.t===asked){hit=qs.length;sum=hit;for(i=0;i<qs.length;i++)any[i]=1;}
      if(!hit)return;
      var rest=0;for(p=0;p<nm.ws.length;p++)if(!used[p]&&!SMALL[nm.ws[p].w])rest++;
      var same=nm.t===key||nm.t===asked||nm.s===keyS||nm.s===hardS.trim(),s=sum/qs.length*10+(hit===qs.length?8:0)+10/(1+rest)+(first===0?2:0)+order/qs.length*9+(same?(nm.al?14:16):nm.s.indexOf(keyS)===0?4:0)-(nm.al?3:0);
      if(same)whole=true;if(!nm.al&&hit===qs.length)own=true;
      if(s>best){best=s;byName=nm.al&&hit===qs.length&&(" "+nm.s+" ").indexOf(" "+keyS+" ")>=0?nm.raw:"";all=hit===qs.length;}});
    /* What it is, for a word its names do not say. */
    var area=0;
    wants.forEach(function(w){var a=w.a,mus=a.mm?a.mm.indexOf(l[1])>=0:!a.n,nm=a.n?a.n.test(l[0]):true,x=a.x&&a.x.test(l[0]);
      var v=a.or?(nm||a.mm&&mus):(mus&&nm);if(!v||x)return;v=(a.w||.95)*(a.or&&!nm?.8:1);
      area=Math.max(area,v);for(i=0;i<qs.length;i++)if(w.at[i]&&v>any[i])any[i]=v;});
    for(i=0;i<qs.length;i++)qs[i].c.forEach(function(c){var v=MUS[c]&&MUS[c]===l[1]?.86:GEAR[c]&&GEAR[c]===l[2]?.86:0;if(MUS[c]&&v&&!wants.length)area=Math.max(area,.9);if(v>any[i])any[i]=v;});
    if(home)area=Math.max(area,.5);
    var have=0,m2=0;for(i=0;i<qs.length;i++)if(any[i]){have++;m2+=any[i];}
    if(!have&&!home)return;
    out.push({d:d,have:have,all:all,whole:whole,by:own?"":byName,score:(need?m2/qs.length*42:20)+(pure?area*30+(whole?best:Math.min(best,6)):best+area*8)+fame(d.n)*(pure?1.6:one?2.2:all&&best>30?.45:.8)+(home&&l[2]==="Bodyweight"?14:0)+(o.mine?Math.min(3,o.mine(d.n)):0)-d.names[0].ws.length*.15});});
  /* Asked for a muscle, its stretches come after what trains it. */
  if(pure&&!wants.some(function(w){return /stretch|roll/.test(w.a.q);}))out.forEach(function(x){if(/stretch|-SMR$|pose/i.test(x.d.n)||x.d.l[2]==="Other"&&/^(Lying|Seated) (Glute|Hamstring)$|^Overhead/.test(x.d.n))x.score-=14;});
  var most=out.reduce(function(a,x){return Math.max(a,x.have);},0),by1=function(a,b){return b.score-a.score||a.d.i-b.d.i;},rest1=out;
  out=out.filter(function(x){return x.have===most;}).sort(by1);
  /* One or two with every word: those with one word fewer come after them ("face pull rope"). */
  if(out.length<3&&most>=2&&!out[0].whole)out=out.concat(rest1.filter(function(x){return x.have===most-1;}).sort(by1).slice(0,10));
  /* Words put right by a letter: what is far below the best is chance. */
  if(R.some(function(r){return r.fixed;})&&out.length>12){var lead=out[0].score;out=out.filter(function(x){return x.score>=lead-16;});}
  var by={},score={};out.forEach(function(x){score[x.d.n]=x.score;if(x.by)by[x.d.n]=x.by;});
  return {list:out.map(function(x){return x.d.l;}),by:by,score:score,near:!!qs.length&&most<qs.length};}

export {searchEx, warm};
