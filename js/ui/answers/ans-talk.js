/* Bunyan — the coach's answers: what is not a question about training or food, or only half of one
   Found by other models talking to the chat as people do (26 Dec): "this workout is killing me" was logged as
   soreness 8 of 10, "never mind" and "make it harder" were not understood, and a question about the weather got
   the same words as one it had misread. Each is answered for what it is, in a line or two.
   talkOf(f, ctx) → {k, …} or null; aTalk answers it. */
import {t} from "../../i18n/dict.js";
import {act, fill, l, n, p} from "./kit.js";
import {S, split} from "../../state.js";
import {fmtN, num, today} from "../../util.js";
import {addDaysISO} from "../../engine/dayplan.js";
import {birthDays, isPreg} from "../../data/goals.js";
import {bodyFat, weightTrend} from "../../engine/stats.js";
import {inDeload} from "../../engine/formulas.js";
import {usesFood} from "../../engine/feat.js";

/* General facts the books it was built on do not cover, asked often: what is agreed, in plain words. */
var FACTS=[
  ["squatknee",/(squats?|lunges?|leg press|سكوات|السكوات).*(bad|safe|hurt|ruin|damage|good|بيضر|بيأذي|بياذي|مضر|خطر).*(knees?|ركب|الركبه)|(knees?|الركبه|ركبتي).*(squats? (bad|safe)|السكوات)/],
  ["spot",/spot[- ]?(reduc\w+|training)|(target|burn|lose|reduce)( \S+){0,3} (belly|stomach|arm|thigh|love handle\w*|chest) fat.*(exercise|crunch|sit ?ups?|thing|possible|work)|(كارديو|تمارين).*(بيحرق|هيحرق|تحرق).*(البطن|الكرش)/],
  ["sweat",/(sweat\w*|عرق|العرق|بعرق).*(burn|fat|calories|lose|more|حرق|دهون|سعرات|تخسيس)/],
  ["bulky",/(bulky|too (big|muscular|manly)|look like a (man|bodybuilder))|(حديد|الاوزان|التمرين).*(ضخمه|زي الرجاله|هتخن|يتخن)/],
  ["detox",/detox|cleanse|fat ?burn(er|ing) (pills?|tea)|skinny tea|slimming tea|ديتوكس|شاي التخسيس/],
  ["soy",/(^| )(soy|soya|tofu|صويا|الصويا)( |$).*(bad|men|estrogen|testosterone|safe|hormon\w*|مضر|رجاله|هرمون\w*)/],
  ["restdays",/(how many|how much|do i need|need) (\S+ )?(rest|off|recovery) ?days?|rest days? (do i need|a week|per week|needed)|(كام يوم|محتاج|لازم) (راحه|اجازه)/],
  ["rpe",/(what|whats|what does|explain|meaning|mean).*(^| )(rpe|rir|reps in reserve)( |$)|(rpe|rir) (mean\w*|is what)|(يعني ايه|ايه هو|ايه معني) (ال)?(rpe|rir)/],
  ["warm",/(what|whats|how).*(good )?(warm ?ups?)( |$)|how (do|should) i warm ?up|(ازاي|ايه) .*(اسخن|التسخين|احماء)/],
  ["window",/protein.*(within|straight after|right after|minutes? (after|of)|window)|(within|have) \d+ min\w* .*(protein|eat)/],
  ["short",/(ok|okay|fine|safe|good|should i|can i|bad).*(train|work ?out|lift|gym).*(\d|no|little|bad|barely|without|short)( \S+){0,3} (sleep|hours|night)|(slept|sleep) (\S+ ){0,3}(\d|bad\w*).*(should|can|still) (i )?(train|go|work ?out|lift)|(نمت|نوم) .*(اتمرن|انزل|اروح)|(اروح|انزل|اتمرن) .*(ولا انام|من غير نوم)/],
  ["coffee",/(coffee|caffeine|espresso|قهوه|القهوه|كافيين|نسكافيه).*(how (much|many)|limit|safe|ok|too much|before|pregnan\w*|breast\w*|كام|قد ايه|ينفع|مسموح)|(how (much|many)|كام|قد ايه|ينفع).*(coffees?|caffeine|قهوه|كافيين)/]];
var TALK=[
  ["fat",/^(?:do i look (?:fat|big|skinny|ok|good)|am i fat|انا تخين(?:ه)?|شكلي تخين)$|^(?:(?:im|i am|i|am) )?(?:just |still |so |always )*(?:feeling|feel|felt|look|looking) (?:so |really |very |a bit |super |like im )*(?:fat|bloated|huge|big|chubby|gross|disgusting|ugly)(?: (?:today|now|lately|again|rn))*$|^(?:حاسس|حاسه|حاسة) (?:اني |ان انا |نفسي )?(?:تخين|تخنت|تخينه|منفوخ|منفوخه|شكلي وحش)(?: \S+)?$/],
  ["fail",/(feel|feeling|felt|am|im|such) (like )?(a |an |such a )*(failure|loser|failing|useless)( |$)|i (keep|always) (failing|quitting|giving up)|(حاسس|حاسه) (اني |ب)?(فاشل|فاشله|فشل)|انا (فاشل|فاشله)|(skipped|missed|didnt (go|train)).*(feel|feeling) (like )?(crap|shit|terrible|bad|guilty|awful|horrible)/],
  ["lazy",/^(?:(?:man|ugh|honestly|ok|coach) )*(?:i (?:really |just )?)?(?:cant be (?:bothered|arsed|assed)|dont feel like (?:it|training|going|working out)|not feeling it|have no energy|dont wanna (?:go|train))(?: (?:to (?:go|train)|today|rn|right now|lol|at all))*$|^(?:انا )?(?:مليش|ماليش|معنديش|مش عندي) (?:نفس|مزاج|طاقه|خلق)(?: (?:اتمرن|اروح|انزل|للجيم|للتمرين|الجيم|النهارده|خالص|لحاجه))*$|^(?:انا )?(?:مكسل|مكسله|كسلان|كسلانه|تعبان ومكسل|تعبانه ومكسله)(?: (?:اوي|جدا|النهارده|اتمرن|انزل))*$/],
  ["down",/(whats|what is) (even )?the point.*(chang|progress|result|work|gym|train)|(im|i am) not (changing|seeing (any )?(change|results|progress))|nothing (is )?(changing|working|happening)( |$)|(no|dont see|not seeing) (any )?(results|change)( |$)|(انا )?(محبط|محبطه)( |$)|مفيش (نتيجه|تغيير|تقدم)|مش شايف (نتيجه|تغيير|فرق)|مش شايفه (نتيجه|تغيير|فرق)/],
  ["diettired",/(sick|tired|bored|fed up|done) (of|with) (this |the |my )?(diet\w*|eating (healthy|clean|like this))|(this|the|my) diet (sucks|is (boring|killing me|too hard|hard))|(زهقت|مليت|تعبت) من (ال)?(دايت|الدايت|رجيم|الرجيم|الاكل الصحي)/],
  ["hategym",/^(?:(?:man|ugh|god|honestly) )*i (?:really |just |kinda )*(?:hate|cant stand|dont like) (?:the |this |my |going to the )?(?:gym|training|working out|workouts?|exercis\w*|lifting)(?: (?:rn|right now|today|so much|lately|man|sometimes|ngl|lol|tbh|honestly))*$|^(?:انا )?(?:بكره|كرهت|مش طايق|زهقت من) (?:ال)?(?:جيم|تمرين|رياضه|الجيم|التمرين)(?: \S+){0,2}$/],
  ["vent",/(workout|program|plan|leg day|session|this|training|squats|cardio|you) (is|are|was|has been|just|really|almost)?( \S+){0,2} ?(kill\w*|destroy\w*|murder\w*|wreck\w*|kicking my)|(legs?|arms?|body|abs|back) (is|are|feels?|r) (\S+ )?(dead|jelly|toast|cooked|done|destroyed|on fire)|^(im|i am|ugh im|man im) (so |absolutely |totally )?(dead|wrecked|toast|cooked|destroyed|exhausted from (training|the gym))|(get|be) (absolutely |totally )?(destroyed|wrecked)|(عضلاتي|جسمي|رجلي) (مكسره?|متكسره?|ماتت|ميته|بتموت)|(التمرين|الجيم) (موتني|كسرني|قتلني|هيموتني)/],
  ["insult",/(youre|you are|ur|you r|this (app|bot|thing|chat) is|u r|u are) (\S+ )?(useless|stupid|dumb|trash|garbage|rubbish|bad|terrible|not helpful|annoying|wrong all)|you (keep|always) (say\w*|repeat\w*|tell\w*) (the )?same|you (dont|never) (help|understand|listen|get it)|(انت|انتي) (مش فاهم|مش فاهمه|مبتفهمش|مبتفهميش|بتكرر|بتقول نفس)|(انت|الابلكيشن|التطبيق) (غبي|فاشل|وحش|زباله|مالكش لازمه|مش فاهم حاجه|مش بتفهم)/],
  ["keep",/^(?:(?:actually|nvm|nah|no|ok|oh|hmm|wait|لا|خلاص|طيب|بلاش) )*(?:nvm|never ?mind(?: (?:just |)keep .+|)|leave it(?: as it is| alone| like that|)|(?:just |)keep (?:it|that|them|everything|\S+)(?: as (?:it is|is)| the same| like that|)|dont (?:change|touch|do) (?:it|that|anything)|forget (?:it|that|about it)|cancel(?: that| it|)|scrap that|سيبه?ا?(?: زي ما هو| كده|)|متغير(?:هوش|هاش|ش)(?: حاجه|)|خلاص|انسي)$/],
  ["robot",/(are|r) (you|u) (a |an )?(\S+ )?(bot|robot|ai|real|human|person|chatgpt|gpt|claude|machine)|who (made|built) you|(are )?(you|u) (a )?(boy|girl|man|woman|male|female)|(انت|انتي) (ولد|بنت|راجل|ست|روبوت|انسان|بوت|بني ادم|حقيقي|ذكاء اصطناعي)/],
  ["harder",/^(?:can (?:you |we |)|please |)(?:make (?:it|this|my workout|todays workout|the plan) (?:harder|tougher|more (?:challenging|intense))|harder(?: please|)|(?:its|this is|it feels|the workout is|and if its) (?:way |much |)too easy|if (?:its|it is) too easy|صعبه?ا?(?: شويه|)|(?:التمرين|ده) سهل(?: اوي| جدا|)|خليه (?:اصعب|اتقل))$/],
  ["numb",/(scar|incision|جرح|الجرح) .*(numb|itch\w*|tingl\w*|منمل|تنميل|مش حاسه|بياكلني)/],
  ["pull",/^(and |so )?what if (it|the scar|something) (pulls|hurts|feels tight)|^(طب )?(لو|ولو) (شد|شدت|وجعني|وجعتني)/],
  ["milk",/(milk|supply|اللبن|لبني) (will |gonna |going to |هيقل|يقل|بيقل|قل)|(will|does|would) (this|it|that|dieting|training|exercise) (\S+ )?(affect|reduce|lower|hurt) (my )?(milk|supply)/],
  ["heavy",/^(?:so |ok |and )*(?:can|should|may) i (?:lift|go|train|start lifting) (?:heavy|heavier)(?: now| yet| today| again|)$|^(?:طب |هو )*(?:ينفع|ممكن|اقدر) (?:ارفع|اشيل|العب|اتمرن) تقيل(?: دلوقتي| النهارده| تاني|)$/],
  ["shorter",/^(?:can (?:you |we |i )|please |i want (?:to )?|)(?:(?:make |have |get |do |)(?:my |the |our |)(?:workouts?|sessions?|training|program) (?:to be |a bit |much |)(?:shorter|quicker|less time)|(?:do |have |)shorter (?:workouts?|sessions?)|(?:my |the )?(?:workouts?|sessions?) (?:are|is|take) too (?:long|much time)|(?:قصر|قصرلي|اقصر) (?:لي )?(?:التمرين|التمارين|مده التمرين)|(?:التمرين|التمارين) (?:طويل|طويله)(?: اوي| جدا|))(?: please|)$/],
  ["easier",/^(?:can (?:you |we |)|please |)(?:(?:its|this is|it feels|the workout is) (?:way |just |)(?:too (?:much|hard|heavy|difficult|long)|exhausting)|i cant (?:keep up|do this)|make (?:it|this|my workout|the plan) (?:easier|simpler)|easier(?: please|)|(?:التمرين|ده) (?:صعب|تقيل|كتير)(?: اوي| جدا| عليا|))$/],
  ["foodfix",/^i (?:logged|added|entered|put in) (?:the |a |)wrong (?:food|meal|amount|thing|one)|(?:logged|added) (?:it|that|this) (?:twice|wrong|by mistake)|^(?:actually |no |oops |sorry |wait )*(?:scratch|remove|delete|take (?:out|off)|undo) (?:the |that |this |my |)(?:last (?:one|food|meal|thing|item)|\S+(?: \S+)?),? ?(?:i didnt (?:eat|have) (?:it|that)|from (?:breakfast|lunch|dinner|my log|the log))|^(?:remove|delete|scratch) (?:that |the )?last (?:one|food|item)$|^(?:actually |no |sorry |oops )*(?:it was|i meant|that was) .+ not .+$|i didnt (?:actually )?eat (?:it|that|the)|(امسح|شيل) (اخر حاجه|اللي سجلته)|(مكنش|مش) .+ (كان|كانت) /],
  ["bodyfat",/(guess|estimate|whats|what is|calculate|tell me|know).*(body ?fat|fat percent\w*)|my body ?fat( percent\w*| %|)$|نسبه (ال)?دهون( عندي|)/],
  ["cleared",/(doctor|physio|midwife|gp) (already |has |just |)(cleared|said (its |it is |)(ok|okay|fine|yes)|gave me the (ok|all clear))|(الدكتور|الدكتوره) (وافق|وافقت|سمح|سمحت|قال ينفع|قالت ينفع|قالي عادي)/],
  ["outside",/(order|buy|bring|get) me (a|an|some) |(^| )(weather|forecast|stocks?|crypto|bitcoin|shares|cover letter|essay|homework|resume|cv|joke|riddle|movie|song|lyrics|poem|politic\w*|news|recipe for disaster|horoscope|lottery|flight|hotel|visa|taxi|uber)( |$)|(book|make|schedule|get) (me )?(an? |the )?(\S+ )?appointment|how much (did|does|will|is) (my |the |a )?(\S+ )?(surgery|operation|gym membership|membership|trainer) (cost|be)|(solve|calculate|whats|what is) \d+ (times|x|plus|minus|divided by) \d+|(who won|match|game) (yesterday|last night|today)|(^| )(الماتش|الطقس|الجو عامل|نكته|البورصه|اغنيه|فيلم)( |$)|احجزلي/]];
var REDF="Sharp pain, swelling, a joint that locks or gives way, or pain that is still there in two weeks: show it to a physio or a doctor.";
function talkOf(f){
  var gym=/ (gym|workouts?|train\w*|exercises?|session|تمرين|الجيم|اتمرن) /.test(" "+f+" ");
  f=" "+String(f||"").replace(/[?؟.!,]/g," ").replace(/ what is /g," whats ").replace(/ do not /g," dont ").replace(/ did not /g," didnt ").replace(/ i am /g," im ").replace(/ cannot /g," cant ").replace(/ you are /g," youre ").replace(/ it is /g," its ").replace(/\s+/g," ").trim()+" ";
  var g=f.trim(),i;
  for(i=0;i<TALK.length;i++)if(TALK[i][1].test(TALK[i][1].source.charAt(0)==="^"?g:f)){if(TALK[i][0]==="vent"&&/(knee|shoulder|wrist|elbow|ankle|hip|pain|hurts?|ركبتي|كتفي)/.test(f))continue;if(TALK[i][0]==="outside"&&gym&&/hotel|flight/.test(f)||TALK[i][0]==="foodfix"&&/(yesterday|today|tomorrow|day|امبارح|النهارده|بكره)/.test(f))continue;return {k:TALK[i][0]};}
  for(i=0;i<FACTS.length;i++)if(FACTS[i][1].test(f)&&!(FACTS[i][0]==="squatknee"&&/ (my knees? (hurts?|aches?|is|are)|ركبتي (بتوجعني|واجعاني|وجعتني|بتالمني|تعبانه)|ركبي (بتوجعني|واجعاني))( |$)/.test(f))&&!(FACTS[i][0]==="rpe"&&/ (my|average|avg) |بتاعي|متوسط/.test(f)))return {k:"fact",id:FACTS[i][0]};
  return null;}

function say(a){for(var i=1;i<arguments.length;i++)p(a,t(arguments[i]));return a;}
function aTalk(a,q,it){
  var x=it.talk,P=S.profile||{};
  if(x.k==="vent"){say(a,"That is hard training talking, and it passes in a day or two. Eat, sleep, and it comes back stronger.","If one spot hurts rather than the whole muscle aching, tell me where: that is different.");return act(a,t("Make today lighter"),{"data-chatsay":t("make it lighter")});}
  if(x.k==="fat"){
    var wt=null;try{wt=weightTrend();}catch(e){}
    say(a,"A feeling, and a common one: salt, a big meal, or a bad night can do that in a day, and none of it is fat.");
    if(wt&&Math.abs(wt.perWk)<.15)p(a,t("Your weight over the last weeks says nothing has changed."));else if(wt&&wt.perWk<0)p(a,t("Your weight over the last weeks is going down, whatever today feels like."));
    return act(a,t("How am I doing?"),{"data-chatq":"track"});}
  if(x.k==="fail"){
    var wk=(S.sessions||[]).filter(function(s){return s.date>=addDaysISO(today(),-28);}).length;
    say(a,"You are not. A few missed days change nothing you have built.");if(wk>=3)p(a,fill(t("{n} workouts in the last four weeks: that is someone who shows up."),{n:wk}));
    say(a,"The next one is all that counts, and a short one counts too.");return act(a,t("Start my workout"),{"data-chatsay":t("start my workout")});}
  if(x.k==="lazy"){say(a,"Then make it small. Go for ten minutes and do the first exercise. If you still want to leave after that, leave, and it still counts.","Slept badly or worn out? Rest today and mean it. One day costs you nothing.");
    act(a,t("I only have 25 minutes"),{"data-chatsay":t("i only have 25 minutes today")});return act(a,t("Skip today"),{"data-chatsay":t("skip today")});}
  if(x.k==="down"){
    var wk2=(S.sessions||[]).filter(function(s){return s.date>=addDaysISO(today(),-28);}).length;
    say(a,"It feels like that from the inside, because you see yourself every day. Your log is a fairer witness.");
    if(wk2>=3)p(a,fill(t("{n} workouts in the last four weeks: that is someone who shows up."),{n:wk2}));
    say(a,"Let me show you what has moved, and the one thing that would move the rest.");act(a,t("Am I getting stronger?"),{"data-chatsay":t("am i getting stronger")});return act(a,t("What should I work on first?"),{"data-chatsay":t("what should i work on")});}
  if(x.k==="diettired"){say(a,"That happens to everyone who diets for weeks. Two things help: food you like inside your calories, and a break before you snap.","Eat at the calories that hold your weight for a week or two. You keep what you lost, and the next stretch gets easier. Any food fits if it is counted.");
    act(a,t("Other foods with the same macros"),{"data-chatq":"swap"});return act(a,t("What should I eat now?"),{"data-chatq":"eat"});}
  if(x.k==="hategym"){say(a,"Fair. Nobody loves it every day, and you don't have to today.","Two honest choices: take the day off without guilt, or do only the first three exercises and go home. That is most of the benefit in half the time.");
    act(a,t("I only have 25 minutes"),{"data-chatsay":t("i only have 25 minutes today")});return act(a,t("Skip today"),{"data-chatsay":t("skip today")});}
  if(x.k==="insult"){say(a,"Fair enough. Tell me again in other words and I'll try harder.","I'm at my best with your training, your food and what is in your log.");return act(a,t("What can you answer?"),{"data-chatq":"help"});}
  if(x.k==="keep")return say(a,"All right: nothing was changed.");
  if(x.k==="robot")return say(a,"I'm Bunyan's coach: a program on this phone, not a person. I work from your own log and from training and nutrition books, and nothing you type leaves the phone.");
  if(x.k==="harder"){say(a,"I raise the weight for you when every set reaches the top of its reps. If it feels easy today, two honest ways: add the smallest step to the weight, or stop one rep closer to your limit.","Rate the last set as easy when you log it, and next time starts heavier.");return act(a,t("How much should I lift?"),{"data-chatq":"weights"});}
  if(x.k==="easier"){say(a,"Then we make it fit you, not the other way round.");act(a,t("Easier exercises today"),{"data-chatsay":t("make one of today's exercises easier")});if(!inDeload())act(a,t("Start a lighter week"),{"data-chatsay":t("start a lighter week")});return act(a,t("Fewer training days"),{"data-chatsay":fill(t("change my training to {n} days a week"),{n:Math.max(2,(num(P.days)||3)-1)})});}
  if(x.k==="shorter"){p(a,fill(t("Your program is built for about {m} minutes a workout. Pick a shorter time there and I rebuild it around that, the important lifts first."),{m:num(P.mins)||60}));act(a,t("Plan my training"),{"data-csec":"train","data-ctsub":"program"});return act(a,t("Only today"),{"data-chatq":"missed"});}
  if(x.k==="numb")return n(say(a,"Numbness or itching around a scar is common for months: the small nerves in the skin take their time."),t("Red, hot, open, leaking, or more painful than before: see a doctor today."));
  if(x.k==="pull")return n(say(a,"Stop that one and go back to the easier version. A light pull that passes is all right; a sharp one, or one that stays, is not."),t(REDF));
  if(x.k==="milk")return n(say(a,"Not from training, and not from losing weight slowly, up to half a kilo a week. Eating too little can lower it."),t("If it drops, eat more for a few days and tell your doctor or midwife."));
  if(x.k==="heavy"){var bd=P.birth&&P.birth.at?Math.floor((Date.parse(today())-Date.parse(P.birth.at))/864e5):birthDays(P);
    if(bd!=null&&bd<=365)return say(a,bd<84?"Not yet: give it 12 weeks and your doctor's yes first. Until then, light and slow.":"Yes, built up over weeks: add the smallest step only when a weight feels easy to breathe through.","Drop back a step at any leaking, heaviness below, pain at a scar, or a ridge down the middle of your stomach.");
    if((P.limits||[]).length)return say(a,"Yes, on everything that does not touch the sore spot. There, stay light until two workouts in a row leave it quiet.");
    return say(a,"Yes, when every set reaches the top of its reps with one or two left in you. Then add the smallest step. Heavy is the last few kilos, not a jump.");}
  if(x.k==="foodfix"){say(a,"I add food from here, but changing what is logged is done in Food: tap the item, then change or delete it.");return act(a,t("Open Food"),{"data-tab":"food"});}
  if(x.k==="bodyfat"){var b=null;try{b=bodyFat();}catch(e){}if(b&&num(b.bf)){p(a,fill(t("About {n}%, from your own measurements. An estimate, good to a few points either way."),{n:Math.round(num(b.bf))}));return a;}
    say(a,"I won't guess it. With your waist and neck (and hips, for women) I can estimate it; an InBody sheet works too.");return act(a,t("Add measurements"),{"data-sheet":"weigh"});}
  if(x.k==="cleared")return say(a,"Good, that is what I need. Start well under what you could do, and build up over weeks.","If your details still say otherwise, change it there and the plan opens up with it."),act(a,t("Open your details"),{"data-sheet":"set_you"});
  if(x.k==="outside")return say(a,"That is outside what I do. I know your training, your food and what is in your log, and I'd rather say so than make something up."),act(a,t("What can you answer?"),{"data-chatq":"help"});
  if(x.k==="fact"){
    switch(x.id){
      case "squatknee":say(a,(P.limits||[]).indexOf("knee")>=0?"For healthy knees, no: done well, squats make them stronger. Yours are sore, so I plan around deep knee bends for now.":"For healthy knees, no: done well, squats make them stronger. Knees over the toes, a depth you control, and weight that goes up slowly.","Pain in the joint itself is the sign to stop, not the exercise's name.");break;
      case "spot":say(a,"No. An exercise builds the muscle under the fat, but the fat comes off from the whole body, in an order your body chooses.","Eating a little under what you burn, week after week, is what takes it off, the stomach included.");break;
      case "sweat":say(a,"No. Sweat is water leaving to cool you. The scale drops for a few hours and comes back when you drink.","Calories burned depend on how much you move and how hard, not on how wet your shirt is.");break;
      case "bulky":say(a,"No. Muscle comes slowly, over years, and only with a lot of food and hard training aimed at it. Nobody gets big by accident.","What most people call toned is exactly this: some muscle, with less fat over it.");break;
      case "detox":say(a,"No. Your liver and kidneys do that job all day, for free. Those teas mostly make you lose water, and some are strong laxatives.","If the aim is losing fat, your meals this week will do more than any tea.");break;
      case "soy":say(a,"For healthy men, normal amounts of soy food have not been shown to lower testosterone. It is a good protein.","If you have a thyroid condition or take medicine for it, ask your doctor.");break;
      case "restdays":p(a,fill(t("At least one day between hard sessions for the same muscle. Your week has {a} training days and {b} rest days."),{a:num(P.days)||3,b:7-(num(P.days)||3)}));say(a,"If you sleep badly or stay sore for days, take one more.");break;
      case "rpe":say(a,"RPE is how hard a set was, from 1 to 10. 10 is nothing left, 9 is one more rep in you, 8 is two more.","Most of your sets should end around 7 to 9. I use it to choose your next weight.");break;
      case "warm":say(a,"A few minutes of easy movement, then one or two light sets of the first exercise, 10 to 15 reps, without tiring yourself.");p(a,t("Your workout opens with a warm-up made for that day's muscles."));break;
      case "window":say(a,"There is no 30-minute door that closes. What counts is your protein over the whole day; a meal within a few hours of training is plenty.");break;
      case "short":say(a,"One short night: yes, train, but lighter. Same exercises, a little less weight, and stop two or three reps early.","If it is most nights, sleep is what to fix first: it is holding your training back more than a missed workout would.");act(a,t("Make today lighter"),{"data-chatsay":t("make it lighter")});break;
      case "coffee":if(P.sex==="f"&&(isPreg(P)||(P.birth||{}).feed)||/pregnan|breastf|حامل|برضع|بارضع/.test(String(q)+(S.chat||[]).slice(-6).map(function(z){return z&&Date.now()-num(z.at)<36e5?z.q:"";}).join(" ")))say(a,"Pregnant or breastfeeding, the usual advice is to stay under 200 mg of caffeine a day: about two small cups of coffee. Tea, cola and chocolate count too. Ask your doctor what is right for you.");
        else say(a,"For most healthy adults, up to about 400 mg of caffeine a day is fine: around four small cups of coffee. Before training, one cup 30 to 60 minutes ahead is enough.","Stop by early afternoon if you sleep badly.");break;
      default:return null;}
    n(a,t("General knowledge, not from your log."));return a;}
  return null;}

export {aTalk, talkOf};
