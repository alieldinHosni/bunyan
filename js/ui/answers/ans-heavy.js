/* Bunyan — the coach, for someone carrying a lot of weight (4.97)
   Owner, 28 Dec: "if someone is excessive over weight would the app be able to help him? The app need to be very helpful
   for different people". Asked in 17 ways before this, it read weigh-ins, said it did not know, and took "عندي سمنة مفرطة"
   (severe obesity) for ghee and planned a lunch with it. Where to start, whether it is safe, being looked at, a machine that
   does not fit, and the operations, which are a doctor's. Kind and short: no figure of theirs is read back to them.
   Walking, the bike and water, comfort, and a private place: js/knowledge/conditions.js obesity. That 5% off already helps:
   the AHA/ACC/TOS guideline for overweight and obesity, 2013 (3 to 5% held off lowers blood sugar and fats). */
import {bmiOf, eatGoalOf, goalOf, noCut} from "../../data/goals.js";
import {ownHard} from "../../engine/conditions.js";
import {fold} from "../../coach/intent.js";
import {t} from "../../i18n/dict.js";
import {S} from "../../state.js";
import {fmtN, num} from "../../util.js";
import {act, fill, l, n, p} from "./kit.js";

var BIG=/(^| )(obese|obesity|(im|i am|am|being|how) ((a bit|very|really|extremely|severely|morbidly|super|too|so|quite) )?(fat|heavy|big)(?! on)|too fat|over ?weight|plus ?size)( |$)|(^| )(ال)?سمنه (ال)?(مفرطه|شديده|زايده|زائده)|سمنه من الدرجه|(اعاني|بعاني|مريض|مصاب|مصابه|اتخلص|مشكله|علاج|بسبب|مع مرض).{0,8} (ال|بال|لل|من )?سمنه( |$)|(^| )(ال)?بدانه( |$)|(انا|اني|جسمي) (\S+ )?(تخين|تخينه|سمين|سمينه|بدين|بدينه|مليانه شويه|مليان شويه)( |$)|(^| )(تخين|تخينه|سمين|سمينه) (اوي|جدا|قوي|كتير|وايد|مره)|وزني (\S+ )?(زايد|زائد|زياده|كبير|تقيل|ثقيل)( |$)|(ال)?وزن (ال)?(زائد|زايد)( |$)/,
  SHY=/embarrass|ashamed|shy|self ?conscious|judg|stare|staring|laugh|make fun|people look|look at me|مكسوف|مكسوفه|محرج|محرجه|بتكسف|اتكسف|بخجل|اخجل|خجلان|خجلانه|يضحكو|بيبصو|يتريق/,
  BODY=/weight|\bfat\b|heavy|\bbig\b|body|obes|وزني|جسمي|تخين|سمين|سمنه/,
  FIT=/(machines?|seats?|bench|equipment)( \w+)? (doesnt|dont|does not|do not|didnt|wont|cant) (fit|hold)( me|$)|(dont|doesnt|cant|do not) fit (in|on|into)( the| any| a)?( \w+)? (machines?|seat)|too (big|fat|heavy) for the (machine|seat|bench)|(الجهاز|الاجهزه|الكرسي|المقعد|البنش) (\S+ )?(ضيق|ضيقه|صغير|صغيره|مش قدي|مش مقاسي|مش بيكفيني|لا يناسبني|لا يتسع)|مش (بدخل|داخل|عارف ادخل) في الجهاز/,
  OPS=/bariatric|gastric (sleeve|bypass|balloon|band)|(sleeve|weight ?loss|obesity|stomach) (surgery|operation)|(^| )(ال|لل|بال)?تكميم( |$)|تحويل (ال)?مسار|بالون (ال)?معده|(كبسوله|عمليه|جراحه) (ال)?(سمنه|معده|تخسيس)/,
  SAFE=/safe|danger|risk|allowed|can i (train|exercise|work ?out|lift|run)|ينفع|امان|امن|خطر|مسموح/,
  START=/where (do|should|can|to) (i )?(start|begin)|where to (start|begin)|how (do|should|can) i (start|begin)|what (do|should) i do|ابدا|ابتدي|منين|اعمل ايه|ماذا افعل|من اين/,
  /* A pace, a figure, a definition, somebody's body mass index, or their knees: answered elsewhere. */
  NOT=/(^| )(reps?|sets?|push ?ups?|squats?|lunges?|pull ?ups?|adjust|swap|easier|ضغط|عده|عدات|مجموعات|بدل|عدل)( |$)|how (fast|quick|quickly|much|many|long)|bmi|calori|kcal|protein|body ?fat|بسرعه|كام|كم |سعر|بروتين|knee|back pain|hurt|pain|ركب|بيوجع|توجع|الم |lift(s|ed)? too heavy|too heavy (for me|to lift)|heavy (weights?|lifting|sets?|days?)|تنفع في الاكل|بالسمنه البلدي/,
  /* Someone else, something else, or not so: "my dog is overweight", "I'm not overweight". */
  OTHER=/^(am i|هل انا)(?!.*(train|work ?out|gym|exercise|اتمرن))|(^| )my (?!weight|body|bmi|doctor)\S+ (is|are|was)( |$)|(^| )(not|isnt|never|مش|مو|لست) (\S+ )?(over ?weight|obese|fat|heavy|big|تخين|تخينه|سمين|سمينه)|baggage|luggage|big into|(^| )(ابني|بنتي|جوزي|مراتي|اخويا|اختي|صاحبي|صاحبتي)( |$)/;
/* A part of the body they cannot use (5.15): the plan can be made of what the rest does, so that is the answer, not
   "arms: what would you like to know?". Said of themselves; an exercise done one side at a time is another question. */
var LIMB=/(^| )(i (only )?(have|got)|ive (only )?got|with|with (only|just)|born with)( only| just)? (one|1|no) (arms?|hands?|legs?|foot|feet)( |$)|(^| )(im missing|missing|lost|no use of|cant use|cannot use|born without)( \S+){0,2} (arms?|hands?|legs?|foot|feet)( |$)|(^| )(amput\w*|paraly[sz]ed|paraplegic|wheel ?chair|one (armed|handed|legged) (man|woman|person|guy))( |$)|كرسي متحرك|(^| )(مبتور\S*|بتر|مشلول\S*|شلل)( |$)|(عندي|معايا|معي|ب) ?(دراع|ذراع|ايد|يد|رجل|ساق) واحده( |$)|(^| )(فقدت|بدون|من غير|خسرت) (دراع|ذراع|ايد|يد|رجل|ساق)(ي)?( |$)/,
  NOLIMB=/(^| )(rows?|curls?|press\w*|raises?|pull ?downs?|flyes?|extensions?|carry|dead ?lifts?|squats?|push ?ups?|pull ?ups?|plank|day|days|size|bigger|stronger|weaker|sore|hurts?|pain|sleeve|tattoo|balance|muscles?|تمرين رجل|يوم|بيوجع\S*|بتوجع\S*|وجع|الم)( |$)/;
function limbOf(f){if(!LIMB.test(f)||NOLIMB.test(f))return "";
  return /wheel ?chair|paraplegic|both legs|my legs|no legs|متحرك|شلل|مشلول|رجلي الاتنين/.test(f)?"legs0":/legs?|foot|feet|legged|رجل|ساق/.test(f)?"leg1":"arm1";}
function heavyAsk(q){
  var f=fold(q),lb0=limbOf(f);
  if(lb0&&!/(^| )(his|her|father|mother|brother|sister|friend|son|daughter|husband|wife|ابويا|والدي|امي|اخويا|اختي|صاحبي|ابني|بنتي|جوزي|مراتي)( |$)/.test(f))return {k:"limb",part:lb0};
  if(OPS.test(f))return {k:"ops"};
  if(FIT.test(f))return {k:"fit"};
  if(SHY.test(f)&&BODY.test(f))return {k:"shy"};
  if(OTHER.test(f))return null;
  /* Where to start is asked, a sore knee and all; a sore knee alone is answered elsewhere. */
  if(NOT.test(f)&&!(START.test(f)&&BIG.test(f)&&!/how (fast|much|many|long)|كام|كم /.test(f)))return null;
  f=f.replace(/[٠-٩]/g,function(d){return "٠١٢٣٤٥٦٧٨٩".indexOf(d);});var lb=/(\d{3}) ?(lbs?|pounds?)( |$)/.exec(f);if(lb)f=f.replace(lb[0],Math.round(lb[1]*.4536)+" kg ").trim();
  var kg=/(^| )(?:i weigh|my weight is|im|i am|وزني)( about| حوالي)? (\d{2,3})( ?(kg|kilos?|كيلو|كجم))?( |$)/.exec(f),h=num((S.profile||{}).height);
  /* Their weight said with "where do I start": more than a weigh-in, for whom it is a lot. */
  if(kg&&(START.test(f)||SAFE.test(f))&&(h?bmiOf({height:h,weight:+kg[3]})>=35:+kg[3]>=130)&&(/kg|kilo|كيلو|كجم|وزني/.test(f)))return {k:START.test(f)?"start":"safe"};
  if(!BIG.test(f))return null;
  return {k:SAFE.test(f)||/breathless|out of breath|cant breathe|نفسي|بنهج/.test(f)?"safe":"start"};}
function aHeavy(a,q,it){
  var k=(it.hv||{}).k,who=S.profile||{},on=!!S.onboarded,ticked=(who.conds||[]).indexOf("obesity")>=0;
  var gentler=function(){return on&&!ticked?act(a,t("Make my plan gentler on my body"),{"data-setupstep":"health"}):act(a,t("What do I train today?"),{"data-chatsay":t("What do I train today?")});};
  var doc=t("See your doctor first if you have a heart, sugar or blood pressure problem, or get chest pain, dizzy or breathless at rest.");
  if(k==="limb"){var on1=(who.limits||[]).indexOf(it.hv.part)>=0;
    p(a,t(on1?"Yes, and your plan already works around it. If an exercise in it does not suit you, tell me and I swap it.":"Yes. Tell me which part you can't use, and I build your plan from what the rest of you can do."));
    n(a,t("If it is recent, or you are not sure what is safe, ask your doctor or physiotherapist first."));
    return on&&!on1?act(a,t("Tell my plan"),{"data-setupstep":"limits"}):act(a,t("What do I train today?"),{"data-chatsay":t("What do I train today?")});}
  if(k==="ops"){
    p(a,t("Whether to have it is for you and your doctor to decide. What I can do is help you before it and after it."));
    n(a,t("After an operation, eat as your team tells you, not by the targets here, and train when they say you can."));
    return act(a,t("Open Profile"),{"data-prof":"1"});}
  if(k==="fit"){
    p(a,t("Then the machine is the wrong one, not you. Cables, dumbbells and bands train the same muscles, standing or on a bench."));
    n(a,t("Tell me its name, like “swap leg press”, and I'll put something else in its place."));
    return gentler();}
  if(k==="shy"){
    p(a,t("Many people feel that, and it gets easier after the first few visits. The gym is yours as much as anyone's."));
    n(a,t("Go at a quiet hour, or start at home: tell me what you have and the plan is made for it."));
    if(on)act(a,t("Train at home"),{"data-setupstep":"gear"});
    return a;}
  if(k==="safe"){
    p(a,t("Yes, for most people. See your doctor first if you have a heart, sugar or blood pressure problem, chest pain or dizziness."));
    n(a,t("Moving more helps your heart and joints even before your weight changes."));
    n(a,t("Start so gently that you can talk the whole time."));return gentler();}
  p(a,t("Yes, I can help. Start with walks of five or ten minutes, and light weights two or three days a week, sitting or standing."));
  var h=[t("Walk a little more each week. A bike or a pool is kinder to the knees.")];
  if(on&&ownHard(who))h.push(t("Your plan leaves out what hangs from a bar, stands on one leg or jumps."));
  h.push(on&&!noCut(who)&&goalOf(eatGoalOf(who)).kcal<0&&num((S.goals||{}).kcal)?fill(t("Eat a little less, never a crash diet: {k} kcal a day is your target."),{k:fmtN(S.goals.kcal)}):t("Eat regular meals with protein in each. No crash diets."));
  if(on&&ownHard(who)&&S.gear&&S.gear.length&&S.gear.every(function(g){return g==="Bodyweight";}))h.push(t("With no equipment, a resistance band adds the pulling your plan is missing."));
  l(a,h);
  if(!noCut(who))n(a,t("Losing 5% of your weight and keeping it off already helps your blood sugar."));
  n(a,doc);
  return gentler();}
export {aHeavy, heavyAsk};
