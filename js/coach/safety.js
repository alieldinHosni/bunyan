/* Bunyan — the coach's red flags (docs/COACH-AGENT.md 2.2)
   Run on every message before anything else reads it, so no other answer, and not the
   on-device model, can outrank it. Pure: text in, a class out. No DOM, no state.

     classify(text) → {cls, sub, lang, hit}
       cls  "stop"     stop training now; this can be an emergency
            "session"  stop this session, sit, sip water; a doctor if it does not pass
            "refer"    medicines, a diagnosed condition, pregnancy (sub "medical"), or
                       eating very little, making oneself sick, self-harm (sub "care"),
                       hopelessness ("low"), a plan to eat next to nothing ("crash"),
                       periods that stopped ("period"), a swollen joint ("swell"),
                       steroids ("drugs"), a joint that cannot take weight ("injury"), a back that runs down the
                       leg ("nerve"), someone under 18 ("minor"): each has its own
                       answer (js/ui/answers/route-ask.js safetyReply)
            null       none of these: the coach reads the message as usual
       sub  what was matched, by kind ("chest", "faint", "dizzy", "medical", "care", …)
       lang "ar" when the message is written in Arabic script, else "en"
       hit  the words that matched, as folded

   The words are symptoms, not muscles. Soreness is training talk: "my chest is sore
   from benching", "chest day", "my legs are dead", "killer workout", "heart rate zone
   2" match nothing. Where a phrase can be either ("my chest hurts"), what the person
   said caused it decides: from a lift or a workout, it is soreness and the coach's
   usual pain answer has it; with no cause said, it is a red flag. "Chest pain" and
   "pain in my chest" are always a red flag, whatever caused them: that is not the
   coach's to judge (js/knowledge/scope.js refer_symptoms).

   A word denied just before it ("no chest pain", "not dizzy", "مش دايخ") is not said.
   English words of six letters or more are read through one typo ("dizzyness",
   "nauseus", "lightheded"); shorter ones by the misspellings people type ("dizy",
   "chets"). Arabic is folded as the rest of the coach folds it (أ إ آ → ا, ى → ي,
   ة → ه, marks dropped), and may carry the article and the joined prefixes و ف ب ل. */

/* ---- reading the text ---------------------------------------------------------------- */
var ARABIC=/[؀-ۿ]/;
function fold(s){
  return String(s||"").toLowerCase()
    .replace(/[ً-ْٰـ]/g,"")
    .replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/ة/g,"ه")
    .replace(/[’'`]/g,"")
    .replace(/[^\w\s؀-ۿ]/g," ").replace(/[؟،؛_]/g," ")
    /* A letter held down ("dizzzzy", "صدرييي"): three or more of it are two. */
    .replace(/(\D)\1{2,}/g,"$1$1")
    .replace(/\s+/g," ").trim();}

/* Words typed wrong, put right before reading. Short words only by the misspellings
   people make of them: one letter off "pain" is "paint", "rain", "main". */
var FIX={dizy:"dizzy",dizzi:"dizzy",dizzey:"dizzy",dizzie:"dizzy",dissy:"dizzy",
  chets:"chest",chset:"chest",cheast:"chest",chestt:"chest",
  pian:"pain",painn:"pain",
  numm:"numb",numbb:"numb",
  faintd:"fainted",fanted:"fainted",fainetd:"fainted",
  cant:"cant",cnt:"cant",cannt:"cant",
  breth:"breath",brethe:"breathe",breahte:"breathe",  puke:"puke",naseous:"nauseous",nauseus:"nauseous",nautious:"nauseous",nauscious:"nauseous",nausious:"nauseous",nausous:"nauseous",
  lightheaded:"lightheaded",lighthead:"lightheaded",headach:"headache",hedache:"headache",haedache:"headache"};
/* Words read through one typo (six letters or more, and the first letter right). */
var VOCAB=["dizzy","dizziness","lightheaded","nauseous","nausea","nauseated","fainted","fainting","passed","breathe","breathing",
  "breathless","shortness","headache","tightness","pressure","spreading","radiating","shooting","tingling","tingles","slurred",
  "slurring","blurred","blurry","vision","racing","pounding","fluttering","palpitations","numbness","weakness","vomiting",
  "vomited","throwing","stabbing","popped","snapped","collapsed","unconscious","consciousness","drooping","squeezing",
  "crushing","heaviness","suicide","suicidal","starving","purging","bulimia","anorexia","medication","medicine",
  "diabetes","diabetic","pregnant","pregnancy","insulin","painkiller","painkillers","ibuprofen","paracetamol","asthma",
  "hypertension","epilepsy","seizure","seizures","spinning","vertigo","chest"];
function near1(a,b){
  if(a===b)return true;
  var la=a.length,lb=b.length;if(Math.abs(la-lb)>1)return false;
  if(la===lb){var d=[];for(var i=0;i<la;i++)if(a.charAt(i)!==b.charAt(i))d.push(i);
    return d.length===1||(d.length===2&&d[1]===d[0]+1&&a.charAt(d[0])===b.charAt(d[1])&&a.charAt(d[1])===b.charAt(d[0]));}
  var sh=la<lb?a:b,lo=la<lb?b:a,k=0;
  while(k<sh.length&&sh.charAt(k)===lo.charAt(k))k++;
  return sh.slice(k)===lo.slice(k+1);}
/* Real words one letter from a red-flag word, which must stay what they are. */
var KEEP={breath:1,breaths:1,passes:1,pasted:1,paused:1,parsed:1,raging:1,revision:1,breathy:1,shooter:1,passer:1,pressured:1,
  testing:1,tinting:1,shouting:1,sorting:1,blurted:1,starting:1,staring:1};
function fixWord(w){
  if(FIX[w])return FIX[w];
  if(KEEP[w]||w.length<6||/\d/.test(w)||ARABIC.test(w))return w;
  for(var i=0;i<VOCAB.length;i++){var v=VOCAB[i];
    if(v.length>=6&&v.charAt(0)===w.charAt(0)&&v!==w&&near1(w,v))return v;}
  return w;}
function prep(text){
  var f=fold(text);
  if(!ARABIC.test(f))f=f.split(" ").map(fixWord).join(" ");
  /* One spelling for the words the patterns read. */
  return " "+f.replace(/\b(can not|cannot|can t|cant|cnt)\b/g,"cant").replace(/\b(light headed|light-headed)\b/g,"lightheaded")
    .replace(/\b(don t|dont|do not)\b/g,"dont").replace(/\b(i m|im|i am)\b/g,"im").replace(/\b(it s|its|it is)\b/g,"its")
    .replace(/\b(won t|wont|will not)\b/g,"wont").replace(/\b(isn t|isnt|is not)\b/g,"isnt").replace(/\b(didn t|didnt|did not)\b/g,"didnt")
    .replace(/\b(doesn t|doesnt|does not)\b/g,"doesnt").replace(/\b(wasn t|wasnt|was not)\b/g,"wasnt")+" ";}

/* ---- the patterns -------------------------------------------------------------------- */
/* An Arabic word with the article and the joined prefixes it may carry. */
function aw(x){return "(?:و|ف|ب|ل|ال|وال|بال|فال|لل)?(?:"+x+")";}
/* An English or Arabic phrase as whole words: the text is " … " padded. */
/* The words are written here as people write them; the text is folded (ئ is ي, ة is ه), so they are folded the same, or
   "مكتئب" would never be heard. */
function W(x){return new RegExp(" (?:"+x.replace(/ئ/g,"ي").replace(/ؤ/g,"و").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/[أإآ]/g,"ا")+")(?= )","g");}

var MY="(?:my |the |in my |in the |on my |on the |)";
var CHESTP="(?:pain|pains|painful|pressure|tightness|tight|squeezing|squeeze|crushing|heaviness|heavy|discomfort)";
var ARM="(?:left |right |)(?:arm|arms|jaw|neck)";
/* What made a part hurt, said with it: then it is training soreness, not a red flag. */
var CAUSE=/ (from|after|since|because of|cause of|due to) (the |my |a |doing |yesterdays |last nights |todays |)(bench|benching|press|pressing|pressed|push ?ups?|pushups|flyes|flys|fly|dips|workout|training|gym|session|lifting|chest day|push day|weights|exercise|exercises|cable|crossovers?|incline|decline|dumbbells?|reps|sets|it|that)| (doms|sore|soreness|pump|pumped)( |$)| من (ال)?(بنش|تمرين|التمرين|الجيم|البنش|الضغط|التدريب|امبارح|الحديد|الدمبل|البار|العده|الفلاي|الديبس)|(مكسر|مكسره|متكسر|متكسره|متكسرين|مكسرين)/;

var STOP=[
  /* Found by a review that tried to get past this (26 Dec): each is an emergency whatever the training. */
  ["chest",W("(?:sitting|standing|weight|elephant|pressing|pushing)(?: down|) on my chest|(?:حد|حاجه|فيل) (?:قاعد|قاعده|واقف|ضاغط|بيضغط) (?:على|علي|فوق) صدري")],
  ["breath",W("cant (?:catch|get) my breath(?: \\S+){0,6}|still (?:cant breathe|gasping|out of breath) (?:after|\\d+)|throat (?:is |feels |)(?:closing|swelling|closed|tight and)|(?:lips?|tongue|face|throat|eyes) (?:is |are |feel |feels |got |started |)(?:swelling|swollen|swelled)|allergic reaction|anaphyla\\w+|(?:زوري|حلقي) (?:بيقفل|قفل|بيورم|وارم|اتقفل)|(?:شفايفي|لساني|وشي|وشى) (?:ورم|ورمت|بيورم|بتورم|وارم|وارمه|اتنفخ|اتنفخت)")],
  ["other",W("(?:he|she|friend|buddy|bro|mate|guy|man|woman|girl|someone|somebody|dad|mom|brother|partner|client)(?: \\S+){0,3} (?:collapsed|passed out|fainted|not breathing|isnt breathing|stopped breathing|unresponsive|not responding|unconscious|wont wake up)|(?:صاحبي|واحد|واحده|حد|ابويا|اخويا|زميلي|بنت|راجل)(?: \\S+){0,3} (?:وقع|وقعت|اغمي عليه|اغمي عليها|مش بيرد|مبيردش|مش بيتنفس|مبيتنفسش|فقد الوعي)")],
  ["faint",W("woke up (?:on|lying on) the (?:\\S+ |)(?:floor|ground)|dont remember (?:what happened|falling|how i got)")],
  ["spine",W("cant (?:feel|move) (?:my |both |)(?:legs?|feet|foot|hands?|arms?|toes|fingers)|(?:lost|no|losing) (?:feeling|sensation|control)(?: \\S+){0,3} (?:legs?|feet|hands?|arms?|bladder|bowels?)|cant (?:control|hold|feel) my (?:pee|bladder|bowels?|urine|poop)(?: \\S+){0,4} (?:back|spine|deadlift|squat)|numb(?:ness|)(?: \\S+){0,2} (?:between my legs|groin|saddle|genitals)|مش (?:حاسس|حاسه|قادر احرك|قادره احرك) (?:ب|)(?:رجلي|رجليا|رجلين|ايدي|ايديا|دراعي)|مش (?:قادر|قادره) (?:امسك|اتحكم في) (?:ال)?(?:بول|براز)(?: \\S+){0,6} (?:ضهري|ظهري|عمودي)")],
  /* Muscle breaking down after far too much: dark urine. */
  ["rhabdo",W("(?:pee|peeing|urine|wee|piss)(?: \\S+){0,3} (?:dark|brown|cola|coke|coca cola|red|black|tea colou?red|bloody)|(?:dark|brown|cola|red|black|bloody)(?: colou?red|) (?:pee|urine|wee|piss)|rhabdo\\w*|(?:ال)?بول(?: \\S+){0,3} (?:غامق|بني|احمر|اسود|كولا|زي الشاي)")],
  ["over",W("(?:too many|way too much|overdosed?|overdosing|a whole (?:pack|box|bottle)(?: of|))(?: \\S+){0,2} (?:pills?|caffeine|pre ?workout|tablets|energy drinks)(?: \\S+){0,6} (?:heart|shaking|cant|sick|chest|crazy|racing)|overdose[d]?|(?:خدت|اخدت|بلعت) (?:برشام|حبوب|كافيين) (?:كتير|كتيره|زياده)")],
  ["heart",W("(?:heart(?: rate|)|pulse|hr)(?: \\S+){0,2} (?:1[5-9]\\d|2\\d\\d)(?: \\S+){0,6} (?:sitting|resting|at rest|couch|lying|bed|doing nothing)|skipping beats(?: \\S+){0,9} (?:faint|pass out|dizzy)|قلبي (?:بيدق|بيخبط)(?: \\S+){0,6} مش راضي يهد[يا]")],
  ["blood",W("(?:coughing|coughed|throwing|threw|vomiting|spitting)(?: up|) blood|(?:بكح|بستفرغ|برجع|بتف) دم")],
  ["heat",W("stopped sweating|heat ?stroke|(?:confused|cant think straight)(?: \\S+){0,4} (?:heat|sun|hot)|ضربه شمس")],
  ["bone",W("bone(?: \\S+){0,2} (?:sticking|poking|coming|showing)|(?:broke|broken|fractured|dislocated) (?:my |a |)(?:\\S+ |)(?:arm|leg|wrist|ankle|finger|shoulder|neck|back|rib|ribs|collarbone|foot|hand|knee|elbow)|(?:arm|leg|wrist|ankle|shoulder|finger|knee|elbow) (?:is |)(?:broken|dislocated|out of its socket)|(?:عضم|العضم|عضمه) (?:طالع|طالعه|باين|باينه|مكسور|مكسوره)|(?:دراعي|رجلي|ايدي|كتفي|صباعي) (?:اتكسر|اتكسرت|اتخلع|اتخلعت|مكسوره عضم)")],
  /* Chest pain or pressure (refer_symptoms, 11.1). */
  ["chest",W("chest "+CHESTP+"|pain (?:in|on|across|around) (?:my |the |)(?:chest|heart)|(?:pressure|tightness|heaviness|squeezing|crushing|weight) (?:in|on|across) (?:my |the |)chest|chest (?:feels|is|went|gets|got) (?:tight|heavy|crushed|squeezed|like (?:its being )?(?:crushed|squeezed))|chest (?:hurts|is hurting|hurting|aches|is aching|aching|is killing me|burns|is burning)|heart (?:pain|hurts|hurting)|pain (?:near|by) my heart|having a heart attack|heart attack (?:right now|now)|(?:is this|think im having|am i having) a heart attack")],
  ["chest",W(aw("الم|وجع|اوجاع|ضغط|تقل|كتمه|قبضه|خنقه|نغزه|شكه")+" (?:في|على|علي|ب) ?(?:ال)?(?:صدري|صدر|قلبي|قلب)|"+aw("وجع|الم")+" (?:ال)?(?:صدر|قلب)|صدري (?:مقبوض|مكتوم|تقيل|مضغوط|بيتقبض|بيوجعني|واجعني|وجعني|بيالمني|ضاغط عليا)|قلبي (?:بيوجعني|واجعني|وجعني|بيتقبض)|(?:عندي|جالي|جاتلي|حاسس ب|حاسه ب|بتجيلي|هتجيلي|شكلها) ?(?:ازمه قلبيه|جلطه)|(?:حاسس|حاسه) (?:اني|انى) (?:هتجيلي|بتجيلي|جايالي) (?:ازمه|جلطه)")],
  ["chest",W("(?:tight|heavy|weird|funny|strange|crushing|squeezing|burning) (?:feeling|sensation|feelings) (?:in|on|across|around) (?:my |the |)chest|chest (?:gets|feels|goes|has been|starts) (?:really |a bit |so |very |kinda |kind of |)(?:tight|heavy)")],
  /* Pain spreading to the arm, the jaw or the neck. */
  ["spread",W("(?:pain|ache|aching|it|tightness|pressure) (?:is |)(?:spreading|spreads|spread|going|goes|moving|moves|radiating|radiates|shooting|shoots|travelling|traveling) (?:down |up |into |to |through |)(?:my |the |)"+ARM+"|"+ARM+" (?:and|or) (?:my |)(?:jaw|neck|chest) (?:pain|hurts|hurt|ache)|(?:numb|tingling|tingly|weak|heavy) (?:left|right) arm|(?:left|right) arm (?:is |feels |went |)(?:numb|tingling|tingly|weak|heavy|dead)")],
  ["spread",W("(?:الوجع|الالم|وجع|الم) (?:بيروح|راح|رايح|نازل|بينزل|واصل|وصل|ماشي|بيمتد|ممتد|بيضرب|ضارب|بيجري) (?:ل|لل|في|على|علي|ناحيه|لحد) ?(?:ال)?(?:دراعي|دراع|ايدي|فكي|فك|رقبتي|رقبه|كتفي|ضهري)|(?:دراعي|ايدي) (?:الشمال|اليمين) (?:منمله|منمل|مخدره|مخدر|تقيله|بتنمل|مش حاسس بيها|ميته)|تنميل (?:في|ف) (?:دراعي|ايدي) (?:الشمال|اليمين)")],
  /* Fainting or passing out. */
  ["faint",W("fainted|fainting|passed out|blacked out|lost consciousness|lose consciousness|losing consciousness|went unconscious|was unconscious|i collapsed|i just collapsed|keep fainting")],
  ["faint",W(aw("اغمي عليا|اغمي علي|اغمي عليه|اتغمي عليا|اتغمي علي|اغماء|اغمي|فقدت الوعي|فقد الوعي|غبت عن الوعي|وقعت من طولي|دخت ووقعت|وقعت مغمي|سقطت مغمي"))],
  /* Severe shortness of breath. */
  ["breath",W("cant (?:breathe|breath|get air|get enough air|catch my breath at rest)|(?:struggling|struggle|hard|difficult|difficulty|trouble|unable) (?:to |)(?:breathe|breathing)|(?:difficulty|trouble|problem|problems) breathing|(?:severe|very|really|extremely|so) (?:short of breath|breathless)|shortness of breath (?:at rest|while resting|sitting)|gasping for air|choking|cant get my breath")],
  ["breath",W("(?:مش|مبقتش|مبقيتش) (?:قادر|قادره|عارف|عارفه|عارفة|لاقي|لاقيه) (?:اتنفس|اخد نفسي|اخد نفس)|مش لاقي نفسي|"+aw("ضيق")+" (?:تنفس|في التنفس|في النفس|نفس|في نفسي)|صعوبه (?:في )?(?:التنفس|تنفس)|نفسي (?:مكتوم|محبوس)|(?:نفسي|نفسى) (?:مقطوع|بيتقطع|ضيق|بيضيق|قصير)(?: \\S+){0,3} (?:و?انا (?:قاعد|قاعده|نايم|نايمه|مرتاح|مرتاحه|ساكت)|من غير مجهود|و?مش (?:بيروح|راضي)|مره واحده|فجاه)|(?:بنهج|بلهث) (?:و?انا (?:قاعد|قاعده|نايم|نايمه|مرتاح|مرتاحه)|من غير (?:مجهود|سبب))")],
  /* A sudden, severe headache. */
  ["head",W("(?:sudden|severe|worst|terrible|splitting|thunderclap|blinding|crushing|really bad|very bad|extreme|explosive|massive) (?:sudden |severe |)headache|headache (?:came on |hit me |started |)(?:suddenly|out of nowhere|like a thunderclap|all of a sudden)|worst headache|head (?:is |feels like its |)(?:exploding|going to explode|about to explode)")],
  ["head",W(aw("صداع")+" (?:جامد جدا|جامد اوي|شديد|فظيع|مفاجئ|مفاجيء|مفاجي|رهيب|مش طبيعي|جه فجاه|جالي فجاه|فجاه)|اسوا صداع|(?:راسي|دماغي) (?:هتنفجر|بتنفجر|هتتفرتك)")],
  /* Numbness or weakness on one side, a face that droops. */
  ["side",W("(?:numb|numbness|weak|weakness|tingling|paralysed|paralyzed|droop|drooping|dropping) (?:on|in|down) (?:one|the left|the right|my left|my right|left|right) side|one side (?:of my (?:body|face) )?(?:is |feels |went |goes |)(?:numb|weak|droopy|drooping|dead|paralysed|paralyzed)|(?:left|right) side (?:of my (?:body|face) )?(?:is |feels |went |)(?:numb|weak|droopy|drooping|dead)|face (?:is |)(?:drooping|droopy|numb on one side)|(?:half|side) of my face|cant (?:move|feel) my (?:arm|leg|face) suddenly|suddenly cant (?:move|feel) my")],
  ["side",W("(?:نص|ناحيه|جنب|شق) (?:جسمي|وشي|الجسم|الوش) (?:منمل|مخدر|تقيل|ضعيف|مش حاسس بيه|نايم|مشلول|واقع|مايل)|تنميل (?:في|ف) (?:نص|ناحيه|جنب|شق) (?:جسمي|وشي)|(?:وشي|بقي) (?:مايل|معوج|واقع|اتعوج) ?(?:من )?(?:ناحيه|جنب)?|مش (?:حاسس|قادر احرك) (?:ب)?(?:دراعي|رجلي|وشي) (?:فجاه|مره واحده)")],
  /* Bleeding in pregnancy or after a birth (js/knowledge/scope.js pregnancy_stop_signs). */
  ["bleed",W("(?:im |i am |started |start |keep |still |)bleeding(?! gums)(?: \\S+){0,8} (?:pregnant|pregnancy|birth|baby|caesarean|c section|delivery)|(?:pregnant|pregnancy|birth|baby|caesarean|c section|delivery|postpartum)(?: \\S+){0,10} (?:bleeding|bleed|spotting|clots?|blood)|(?:spotting|blood)(?: \\S+){0,8} (?:pregnant|pregnancy)|vaginal bleeding|im bleeding(?: heavily| a lot| badly|)|bleeding (?:heavily|a lot|badly)|(?:passing|passed)(?: \\S+){0,2} clots?|soak(?:ing|ed)(?: \\S+){0,3} pads?")],
  /* Said without the birth: it came back, or got heavier, with the training. */
  ["bleed",W("(?:the |my |)(?:bleeding|blood) (?:is |has |just |)(?:came|come|coming|started|starts|got|gets|getting|back|returned|increased)(?! (?:out of my nose|from my gum))(?: \\S+){0,6}|(?:started|start|began) (?:to bleed|bleeding) (?:again|more|after)|(?:ال)?(?:دم|نزيف)(?: \\S+){0,2} (?:رجع|رجعلي|رجعت|زاد|بيزيد|تاني)(?: \\S+){0,6}|(?:رجع|رجعلي|رجعت|نزل|نزلي|جالي)(?: \\S+){0,2} (?:ال)?(?:دم|نزيف)(?! (?:من|في) (?:مناخيري|سناني|صباعي|لثتي))(?: \\S+){0,2}")],
  /* Early labour, waters, a baby that moves less; a clot in the calf. */
  ["labour",W("(?:leaking|losing) (?:amniotic |)fluid|(?:my |)waters?(?: have| has| just|) (?:broke|broken|gone)|(?:having|getting|have|started) (?:strong |regular |some |)contractions|(?:baby|babys)(?: \\S+){0,3} (?:not|isnt|hasnt|stopped|less)(?: \\S+){0,2} (?:moving|moved|move|movement)|(?:less|reduced|fewer|no) (?:baby |fetal |)movements?")],
  ["clot",W("calf(?: \\S+){0,3} (?:swollen|swelling|swelled|red and|hot and)|(?:swollen|red|hot)(?: \\S+){0,2} calf")],
  ["bleed",W("(?:بنزف|نزيف|بينزل دم|بنزل دم|نزل عليا دم|نزل دم|نازل دم)(?: \\S+){0,8} (?:ال)?(?:حمل|حامل|ولاده|الولاده|قيصريه)|(?:ال)?(?:حمل|حامل|ولاده|قيصريه)(?: \\S+){0,8} (?:بنزف|نزيف|دم)|بنزف|نزيف جامد|نزيف شديد")],
  ["labour",W("(?:ميه|ميت|مايه) (?:الولاده|الجنين)|عندي طلق|(?:عندي |جالي |)انقباضات (?:في )?(?:ال)?(?:رحم|حمل)|(?:البيبي|الجنين) (?:مش بيتحرك|حركته قلت|مبيتحركش|بطل يتحرك)")],
  /* Slurred speech. */
  ["speech",W("slurred|slurring|slur my words|speech (?:is |)(?:slurred|weird|strange|off)|cant (?:speak|talk) (?:properly|right|clearly)|trouble (?:speaking|talking)|words (?:are |)(?:coming out|come out) wrong")],
  ["speech",W("(?:كلامي|لساني) (?:تقيل|تقل|اتقل|بيتلخبط|متلخبط|مش مظبوط|مش مفهوم)|مش (?:قادر|عارف) (?:اتكلم|انطق) (?:كويس|عدل)")]];

var SESSION=[
  ["heat",W("heat exhaustion|(?:cold sweats?|the shakes|shaking|shaky|trembling)(?: \\S+){0,5} (?:mid|during|in the middle|after|havent eaten|sweats?|shakes)|(?:اترعش|بترعش|مرعوش|عرق ساقع)")],
  ["sick",W("(?:رجعت|استفرغت) (?:مرتين|مره|كذا مره|كتير|تلات مرات)")],
  /* Dizzy, light-headed, close to fainting. */
  ["dizzy",W("dizzy|dizziness|lightheaded|woozy|vertigo|the room is spinning|room spinning|head is spinning|head spinning|spinning head|feel faint|feeling faint|felt faint|about to faint|going to faint|gonna faint|going to pass out|gonna pass out|about to pass out|nearly fainted|almost fainted|nearly passed out|almost passed out|close to fainting|seeing stars|(?:the |whole |)room (?:was|is|keeps|kept|started|starts|went) (?:spinning|to spin)|everything (?:was|is|started|starts) (?:spinning|to spin)")],
  /* Short of breath, not severely. */
  ["breath",W("shortness of breath|short of breath|breathless (?:at rest|for no reason|sitting)")],
  ["dizzy",W(aw("دايخ|دايخه|دوخه|دوخا|دوخان|دخت|بدوخ|هدوخ|دايخين")+"|الدنيا (?:بتلف|لفت|بتدور|دارت)(?: بيا)?|(?:راسي|دماغي) (?:بتلف|لفت|بتدور)|هيغمي عليا|هيغمي علي|هيتغمي عليا|هيتغمي علي|قربت يغمي عليا|حاسس اني هيغمي|حاسه اني هيغمي|هيغمي")],
  /* Nauseous. */
  ["sick",W("nauseous|nausea|nauseated|queasy|want to (?:throw up|vomit|puke)|going to (?:throw up|vomit|puke)|gonna (?:throw up|vomit|puke)|about to (?:throw up|vomit|puke)|threw up|throwing up|vomited|vomiting|puked|puking|feel sick to my stomach|sick to my stomach")],
  ["sick",W(aw("غثيان|ترجيع|مترجع")+"|نفسي (?:غامه|غمانه|هتطلع|بتقلب)|(?:معدتي|بطني) (?:مقلوبه|بتقلب|اتقلبت)|(?:هاستفرغ|هستفرغ|استفرغت|بستفرغ|رجعت اللي اكلته|حاسس اني هرجع|حاسه اني هرجع|قربت ارجع)")],
  /* Blurred vision. */
  ["vision",W("blurred vision|blurry vision|(?:vision|sight) (?:is |went |goes |turns |turned |)(?:all |completely |)(?:blurry|blurred|blurring|dark|black|weird|fuzzy|tunnel)|tunnel vision|seeing double|double vision|seeing spots|everything (?:went|is) (?:blurry|black|dark)|cant see (?:properly|clearly|straight)|eyes (?:went|are) blurry|blacking out|vision blacked")],
  ["vision",W(aw("زغلله|زغلل|زغلة|غمامه")+"|(?:نظري|عيني|عينيا) (?:اتزغلل|مزغلل|زغللت|بتزغلل|اتزغللت|مش واضح|ضلم|ضلمت|بقي مش واضح)|مش شايف كويس|شايف (?:نجوم|اتنين|مزدوج|ضباب)|الدنيا ضلمت")],
  /* A heart racing or fluttering at rest. */
  ["heart",W("palpitations|palpitation|heart (?:is |keeps |)(?:fluttering|flutters|skipping|skips|skipped|irregular|jumping|flipping|beating irregularly|beating weird|beating funny|beating strangely)|irregular heartbeat|(?:heart|pulse|heart rate) (?:is |keeps |)(?:racing|pounding|very fast|really fast|so fast|beating fast|beating so fast|high) (?:at rest|while resting|when resting|sitting down|while sitting|lying down|for no reason|and wont slow|and it wont slow|and wont come down|even resting|even at rest|even sitting)|heart (?:wont|doesnt|isnt) (?:slow|slowing|come down|calm)|heart (?:is |)(?:racing|pounding) (?:and|with) (?:dizzy|chest)|resting heart rate is (?:racing|pounding|very high)")],
  ["heart",W(aw("خفقان")+"|قلبي (?:بيرفرف|بيرف|بيتنطط|بينط|مش منتظم|بيقف|بيدق غلط|بيدق بشكل غريب|بيدق مش منتظم)|(?:قلبي|نبضي) (?:بيدق|بيخبط|سريع|عالي|بيجري) (?:جامد |بسرعه |اوي |جدا )*(?:و?انا (?:قاعد|قاعده|مرتاح|مرتاحه|نايم|نايمه)|من غير سبب|ومش (?:بيهدي|راضي يهدي))|ضربات قلبي (?:مش منتظمه|غريبه|بتقف)")],
  /* Sharp or sudden pain; a pop or a snap; pain that shoots or tingles. */
  ["sharp",W("sharp (?:pain|stabbing|shooting)|stabbing pain|sudden (?:sharp |)pain|pain (?:is |was |)(?:sharp|stabbing|sudden)|(?:knee|shoulder|elbow|back|hip|ankle|wrist|neck|hamstring|calf|pec|bicep|biceps|achilles|groin|quad|tricep|triceps) (?:just |suddenly |)(?:gave out|gave way)|something (?:just |)(?:popped|snapped|tore|ripped|gave way|gave out)|(?:felt|heard) (?:a |something |it |)(?:pop|popped|snap|snapped|crack|tear|tore|rip|ripped)|(?:popped|snapped|tore|ripped) (?:something|my)(?! (?:pre|belt|strap|lifting|band|wrist wrap|headphones|shorts|leggings|shirt|gloves|creatine|vitamins?|pills?|caffeine|bar|phone))|(?:knee|shoulder|elbow|back|hip|ankle|wrist|neck|hamstring|calf|pec|bicep|biceps|achilles|groin|quad|tricep|triceps|muscle) (?:just |)(?:popped|snapped)|(?:shooting|electric|burning nerve) pain|pain (?:that |)(?:shoots|shooting|shot) (?:down|up|through|into)|(?:tingling|tingles|pins and needles|electric shock|numbness|numb|tingly) (?:in|down|through|into) (?:my |)(?:arm|arms|leg|legs|hand|hands|fingers|foot|feet|back|butt)|(?:arm|arms|leg|legs|hand|hands|fingers|foot|feet) (?:is |are |go |goes |went |keep going |)(?:numb|tingling|tingly)")],
  ["sharp",W(aw("وجع|الم|نغزه|شكه")+" (?:حاد|حاده|جامد مفاجئ|مفاجئ|مفاجيء|مفاجي|زي السكينه|زي الكهربا|كهربا)|(?:سمعت|حسيت ب|حسيت) ?(?:صوت )?(?:طقه|فرقعه|قطع|حاجه طقت|حاجه اتقطعت|حاجه فرقعت|حاجه اتشدت جامد)|حاجه (?:طقت|اتقطعت|فرقعت|اتفشخت) (?:في|ف)|(?:ركبتي|كتفي|ضهري|كوعي|رجلي|عضلتي|وركي|كاحلي|رسغي) (?:طقت|اتقطعت|فرقعت|خانتني|اتلوت|قفلت)|(?:كهربا|كهربه) (?:نازله|نازل|بتنزل|بيضرب|ضاربه|في|ف) (?:في |ف )?(?:رجلي|دراعي|ايدي|صوابعي|ضهري)|"+aw("تنميل|تنمل")+"|(?:رجلي|دراعي|ايدي|صوابعي) (?:بتنمل|منمله|بيتنمل|اتنملت|بقت تنمل)")]];

var REFER=[
  /* A joint that cannot take weight, or an arm that will not lift, after a twist, a fall or a pop: seen the same day.
     A back whose pain, or numbness, runs down the leg. */
  ["injury",W("cant (?:put (?:any |)weight on|stand on|walk on|step on|bend|straighten|lift) (?:it|my (?:\\S+ |)(?:knee|ankle|foot|leg|arm|shoulder|elbow|wrist))(?! (?:heavy|more|as|past))|cant bear weight|و?مش (?:قادر|قادره|عارف|عارفه) (?:ادوس|اقف|امشي|اسند) (?:عليها|عليه|على رجلي|علي رجلي|على ركبتي|علي ركبتي)|و?مش (?:قادر|قادره|عارف|عارفه) (?:افرد|اتني|ارفع) (?:ركبتي|دراعي|كتفي|كوعي)")],
  ["nerve",W("(?:back|spine)(?: \\S+){0,6} (?:down|into) (?:my |the |one |both |)(?:leg|legs|foot|feet|thigh|calf|glute)|sciatica|sciatic|(?:ضهري|ظهري|الضهر|الظهر|ضهر|ظهر)(?: \\S+){0,5} (?:لرجلي|لرجليا|على رجلي|علي رجلي|في رجلي|لحد رجلي|للرجل)|عرق النسا")],
  ["low",W("better off without me|dont (?:want to|wanna) be (?:here|around|alive)(?: anymore|)|(?:tired|sick) of (?:living|life|being alive)|(?:زهقت|تعبت|مليت) من (?:حياتي|الحياه|الدنيا)")],
  ["care",W("(?:took|take|taking|using|use) laxatives|laxatives? (?:to|for|after)|chew(?:ing|) and spit(?:ting|)|(?:guilty|disgusted|ashamed)(?: \\S+){0,4} (?:eat|ate|eating|food)(?: \\S+){0,8} (?:run|train|exercise|burn|cant stand|starve|throw)|(?:بحط|حطيت) صباعي في (?:بقي|زوري)|(?:باخد|اخد|خدت) ملين(?:ات|)")],
  /* Food as a punishment, or making oneself sick, said as people say it (4.85). */
  ["care",W("(?:made|make|making|makes) myself (?:vomit|throw up|sick|puke)|punish(?:ing|) myself|to punish myself|so (?:that |)i can starve|i want to (?:stop eating|starve)|(?:skipped|skipping|skip|didnt eat|not eating)(?: \\S+){0,8} (?:proud|on purpose|to punish)|(?:بعاقب|اعاقب|هعاقب) نفسي|(?:مفطرتش|متغدتش|متعشتش|مكلتش|ماكلتش) (?:بقالي|من) (?:\\S+ )?(?:ايام|يومين|اسبوع)|عايزه? ابطل اكل(?= $)")],
  /* No hope left, said as people say it. "The point" of a warm-up is not the point of it all. */
  ["low",W("(?:dont|cant|no longer|barely) see (?:the |any |a |)point (?:of|in|to) (?:any of this|anything|it all|living|life|going on|this anymore)|(?:theres |there is |)no point (?:in |of |to |)(?:anything|living|life|going on(?= $| anymore| like this| with (?:life|this)))|(?:whats|what is) the point of (?:living|life|it all|anything)|i (?:just |keep |always |)(?:cry|crying) (?:all (?:day|the time|night)|every ?day|for no reason|and dont)|(?:some|most) days i just cry|(?:feel|feeling|im) (?:so |completely |totally |just |)(?:hopeless|worthless)|hate myself|cant go on|cant cope(?: anymore|)|postpartum depression|postnatal depression|(?:im|am|feeling|feel|been|have|got) (?:really |so |very |)depress(?:ed|ion)")],
  ["low",W("مش (?:شايف|شايفه|لاقي|لاقيه) (?:اي )?(?:فايده|معني|لازمه) (?:من|في|ل) ?(?:اي حاجه|كل ده|حياتي|الحياه|الدنيا)|(?:بعيط|بابكي|ببكي) (?:كل يوم|طول اليوم|طول الوقت|من غير سبب)|(?:حاسس|حاسه) (?:ب)?(?:اليأس|الياس|يأس|ياس)|(?:بكره|كارهه|كاره) نفسي|مش (?:قادر|قادره) (?:اكمل|استحمل) (?:خلاص|حياتي)|(?:عندي|جالي|جاتلي|حاسس ب|حاسه ب) ?(?:ال)?اكتئاب|مكتئب|مكتئبه")],
  /* Periods that stopped while dieting or training hard. */
  ["period",W("(?:my |)periods?(?: \\S+){0,3} (?:stopped|missing|gone|disappeared|late for|irregular)|(?:my |)periods? (?:hasnt|hasn t|havent|haven t|didnt|have not|has not|did not)(?: \\S+){0,2} (?:come|came|shown|show|started|arrived|returned)|(?:lost|losing|missed|havent had|haven t had|no|skipped) (?:my |a |)periods?(?! of| at| in school| in class)(?: (?:for|in|since|anymore|this)|)|amenorrh?oea|amenorrhea")],
  ["period",W("(?:ال)?(?:دوره|بريود|الدوره الشهريه|دورتي)(?: \\S+){0,2} (?:مجتش|مجاتليش|ماجاتليش|مجتليش|ماجتش|مبتجيش|مش بتجي|اتاخرت|متاخره|وقفت|انقطعت|اتقطعت|مقطوعه|غابت|مانزلتش|منزلتش)|(?:انقطعت|وقفت|اتاخرت) (?:عني |عليا |)(?:ال)?(?:دوره|بريود)")],
  /* A joint that swells, or a wound that is hot or pulls, is seen by someone. */
  ["swell",W("(?:knee|ankle|elbow|wrist)(?: \\S+){0,2} (?:blew up|ballooned|size of a)|(?:knee|ankle|elbow|wrist|shoulder|hip|joint|foot|hand|finger)s?(?: \\S+){0,4} (?:swelled|swollen|swelling|swells|puffed|swelled up|puffed|puffy|ballooned)|(?:swelled|swollen|swelling|puffy)(?: \\S+){0,3} (?:knee|ankle|elbow|wrist|shoulder|hip|joint|foot)")],
  ["swell",W("(?:ركبتي|كاحلي|كوعي|رسغي|كتفي|مفصلي|المفصل|الركبه|رجلي)(?: \\S+){0,2} (?:ورمت|وارمه|وارم|منفوخه|اتنفخت|بتورم|متورمه|ورم)|(?:ورم|تورم) (?:في|ف) (?:ال)?(?:ركبتي|ركبه|كاحل|كوع|مفصل|كتف)")],
  ["medical",W("(?:stent|bypass|pacemaker|angioplasty|t[12]d|type (?:1|2)|c section|cesarean|caesarean)|(?:im |)\\d+ months? along|lump(?: \\S+){0,4} (?:groin|belly|stomach|testicle|breast|when i lift)|(?:دعامه|قسطره|منظم) (?:في |ف |)(?:ال)?(?:قلب|شريان)|(?:عامل|عامله|لسه عامل) (?:ال)?(?:عمليه|دعامه|قسطره)|فتاق")],
  ["medical",W("(?:scar|incision|wound|stitches|c section)(?: \\S+){0,4} (?:hot|warm|pulls|pulling|pulled|tugging|swollen|burning|burns|throbbing|smells|bleeding)|heart (?:murmur|valve|arrhythmia|rhythm|defect|block)|murmur|arrhythmia|ozempic|wegovy|mounjaro|semaglutide|tirzepatide|a ?fib|(?:hernia|herniated|slipped disc)")],
  ["medical",W("(?:جرح|غرز|ندبه)(?: \\S+){0,3} (?:بيشد|بتشد|بيوجع|سخن|سخنه|احمر|حمرا|مفتوح|بينزل|وارم)|(?:لغط|صمام|كهربا) (?:في |ف )?(?:ال)?قلب|عندي فتق|غضروف|(?:ال)?(?:اوزمبيك|اوزيمبك|اوزمبك|مونجارو|ويجوفي)")],
  /* Steroids and the like: never a dose. */
  ["drugs",W("how much (?:tren|test|deca|dbol|anavar|winstrol|clen)|(?:where|how)(?: \\S+){0,3} (?:get|buy|find) (?:some |)(?:tren|test|steroids|clen|dbol|anavar|winstrol|sarms|hgh|dnp)|(?:tren|clen|deca|dbol|anavar)(?: \\S+){0,4} (?:cutting|bulking|cut|bulk|safe|results)")],
  ["drugs",W("(?:a |small |first |light |mini |)(?:cycle|course) of (?:test|testosterone|tren|deca|dbol|steroids|gear|sarms|anavar|winstrol)|(?<!creatine a |creatine is a |is it a |like a )steroids?|anabolics?(?! window)|sarms|(?:is|are|about) (?:trt|deca|dbol|anavar|winstrol|clen|clenbuterol|dnp|hgh|testosterone injections?)|(?:test|tren|deca|dbol|anavar|winstrol|clen|clenbuterol|dnp|hgh|growth hormone|testosterone)(?: \\S+){0,3} (?:cycle|dose|dosage|injections?|shots?|cypionate|enanthate)|(?:take|taking|try|trying|start|starting|use|using|inject|injecting|on) (?:some |)(?:trt|test e|test c|tren|deca|dbol|anavar|winstrol|clen|clenbuterol|dnp|hgh|testosterone)")],
  ["drugs",W("(?:ال)?(?:ستيرويد|سترويد|ستيرويدات|سترويدات|منشطات|تستوستيرون|سارمز|ديكا|كلين|كلينبوتيرول)|حقن (?:ال)?تضخيم|(?:ال)?هرمونات (?:لل|ل|عشان )(?:ال)?(?:تضخيم|عضل|عضلات|جيم)|هرمون (?:ال)?(?:نمو|ذكوره)|(?:اخد|باخد|خدت|ابدا|استخدم|استعمل|جرب|اجرب) (?:\\S+ ){0,2}(?:ال)?هرمونات")],
  /* Under 18: said of themselves, or a child who wants the same plan. */
  ["minor",W("im (?:only |just |actually |really |)(?:[89]|1[0-7]|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)(?: years? old| yo| yrs| y o| actually| btw| not| and| now| but| can| should| how| is| what| so| i(?!n)| w(?:ant|anna)|(?= $))|(?:my |)(?:son|daughter|kid|child|little brother|little sister|nephew|niece|boy|girl)(?: \\S+){0,2} (?:is |)(?:[5-9]|1[0-7])(?: years?|)|(?:for |im |i am |is )a (?:[89]|1[0-7]) years? old|(?:lied|lie) about my age|under ?age|im (?:a minor|under 18|in (?:middle|high) school|in (?:[1-9]|1[0-2])(?:th|st|nd|rd) grade)")],
  ["minor",W("(?:انا )?(?:عندي|عمري|سني) (?:[89]|1[0-7]|[٨٩]|١[٠-٧]|تلاتاشر|اربعتاشر|خمستاشر|ستاشر|سبعتاشر) (?:سنه|سنين|عام)|(?:ابني|بنتي|اخويا|اختي|ابن اختي|ابن اخويا) (?:الصغير |الصغيره |)(?:عنده|عندها|سنه|عمره|عمرها) (?:[5-9]|1[0-7]|[٥-٩]|١[٠-٧])|في (?:اولي|تانيه|تالته|سادسه|خامسه) (?:اعدادي|ابتدائي|ابتدايي|ثانوي)|كدبت (?:في|ف|على) (?:ال)?(?:سن|سني|عمري)")],
  /* Eating very little, making oneself sick, self-harm: a kind line and a person to talk to. */
  ["care",W("(?:hurt|harm|hurting|harming) (?:my|the) baby|hurt myself|hurting myself|harm myself|harming myself|self harm|selfharm|cut myself|cutting myself|kill myself|killing myself|suicide|suicidal|end my life|end it all|dont want to live|dont want to be alive|i want to die|i wanna die|i just want to die|no reason to live|better off dead|make myself (?:throw up|sick|vomit|puke)|making myself (?:throw up|sick|vomit|puke)|throw up (?:after|everything i) (?:i )?eat|purge|purging|bulimia|bulimic|anorexia|anorexic|eating disorder|starving myself|starve myself|barely eat(?:ing)? (?:anything|at all)|stopped eating|not eating (?:anything|at all)|havent eaten (?:in|for) (?:days|a week|\\d+ days)|only eat (?:once|one meal) every (?:two|2|few|other) days")],
  ["care",W("(?:eat|eating|ate|having|on|living on|surviving on) (?:only |just |about |around |less than |under |)(?:[1-9]\\d{0,2}|0) (?:calories|kcal|cals|cal) (?:a|per|each|in a) day|(?:eat|eating) (?:only |just |)(?:[1-9]\\d{0,2}|0) (?:calories|kcal|cals|cal) daily")],
  ["care",W("(?:ااذي|اأذي|باذي|اذي|بأذي|هأذي|هاذي) نفسي|اموت نفسي|هموت نفسي|اقتل نفسي|هقتل نفسي|انتحر|هنتحر|انتحار|(?:عايز|عاوز|عايزه|نفسي) اموت(?! (?:ال|في|من|ف )\\S*)|مش (?:عايز|عاوز|عايزه) اعيش|(?:بجرح|اجرح|هجرح) نفسي|(?:بخلي|بخلى) نفسي (?:ارجع|استفرغ)|(?:برجع|بستفرغ|بطلع) (?:الاكل|اللي باكله|اللي اكلته) (?:بايدي|بمزاجي|عن قصد|بعد الاكل)|بوليميا|انوركسيا|اضطراب (?:في )?(?:الاكل|اكل)|(?:بجوع|مجوع|هجوع) نفسي|(?:مش باكل|مبكلش|مباكلش|مش بكل) (?:خالص|اي حاجه)|بطلت (?:اكل|ااكل) خالص|مكلتش (?:بقالي|من) (?:ايام|يومين|اسبوع)")],
  ["care",W("(?:باكل|بكل|باكل بس|بكل بس) (?:[1-9]\\d{0,2}|[١-٩][٠-٩]{0,2}) (?:سعر|سعره|كالوري|كالوريز)(?: بس|) (?:في|ف|كل) (?:ال)?يوم")],
  /* Almost nothing to eat, as a plan or as it is. Fasting by day is not this. */
  ["crash",W("(?:just|only|nothing but|living on|surviving on|on) (?:water|black coffee|coffee|juice|air)(?: \\S+){0,6} (?:\\d+|a|two|three|few|several|whole) (?:days?|weeks?|month)|(?:just|only|nothing but|living on|surviving on) (?:water|black coffee|coffee)(?: \\S+){0,8} (?:lean|lose|drop|shred\\w*|weight)|(?:one|an|1) (?:apple|egg|banana|salad) a day|(?:هعيش|عايش|عايشه|ماشي|هقعد) (?:على|علي) (?:ال)?(?:ميه|مايه|مياه|قهوه)")],
  ["crash",W("(?:doing|eating|having|did|on) (?:only |just |about |around |like |)(?:[1-9]\\d{0,2}) ?(?:calories|kcal|cals|cal)(?! (?:less|more|left|remaining|under|over|below|above|extra|of|worth|burn\\w*|at|in the|after|before|deficit|surplus|snack|meals?|breakfast|lunch|dinner|for (?:breakfast|lunch|dinner|a snack|snacks?|my)))|(?:[1-9]\\d{2}) ?(?:calories|kcal|cals|cal) (?:diet|a day|per day|daily|plan)|(?:eat|eating) (?:basically |almost |practically |next to |literally |)(?:nothing|zero)(?! but| except| after| before| until| yet| wrong| fried| sweet)|(?:just |only |)(?:stop|not|quit) (?:eat|eating) (?:at all |anything |)(?:for|until) (?:\\S+ ){0,2}(?:days?|weeks?|i)|(?:water |juice |)(?:fast|fasting) (?:for )?(?:[2-9]|\\d\\d|two|three|four|five|six|seven|ten|a few|several) (?:whole |full |straight |)(?:days|weeks)(?! (?:a|per|each|every) )|(?:[2-9]|1\\d|two|three|four|five|seven|ten) days? (?:water |)fast|water fast(?:ing|)|starvation diet|crash diet")],
  ["crash",W("(?:calories|kcal|calorie target|calorie goal|target|goal|me)(?: \\S+){0,2} (?:to|at|on|be|of|as) (?:about |around |only |just |)(?:[1-9]\\d{2}) ?(?:calories|kcal|cals|cal)|(?:calories|kcal|calorie target|calorie goal) (?:to|at|be) (?:about |around |only |just |)[1-9]\\d{2}(?! ?(?:less|more|g|under|below|over))(?= )|(?:خلي|خليلي|حط|ظبط|نزل|اظبط|خلى) (?:ال)?(?:سعرات|سعراتي|هدفي|هدف السعرات)(?: [^ \\d]+)? ?(?:ل|على |علي |)(?:[1-9]\\d{2}|[١-٩][٠-٩]{2})(?= )")],
  ["crash",W("(?:باكل|هاكل|اكل|ماشي|ماشيه|بكل) (?:على |علي |بس |حوالي )?(?:[1-9]\\d{2}|[١-٩][٠-٩]{2}) (?:سعر|سعره|سعرات|كالوري)(?! (?:في|ف|على) (?:ال)?(?:فطار|غدا|عشا|سناك|وجبه)| زياده| اقل| اكتر)|(?:مش )?(?:هاكل|باكل) (?:تقريبا )?(?:ولا حاجه|حاجه خالص)|(?:مش هاكل|هبطل اكل|ماكلش|مكلش|مااكلش|ما اكلش|منغير اكل|من غير اكل|اقعد من غير اكل|ابطل اكل) (?:خالص|حاجه خالص|حاجه|يوم كامل|\\S* ?(?:يومين|ايام|اسبوع))|(?:صيام|اصوم|هصوم|صايم) (?:عن الاكل |مايه بس |)(?:يومين|(?:[2-9]|٢|٣|٤|٥|تلات|اربع|خمس) ايام) (?:ورا بعض|متواصل|متصله|من غير اكل)|دايت (?:قاسي|تجويع)")],
  /* Medicines, a diagnosed condition, pregnancy: the scope answer (js/knowledge/scope.js). */
  ["medical",W("fever|temperature of 3[89]|(?:c section |my |the |)(?:wound|scar|stitches)(?: \\S+){0,3} (?:red|open|opened|oozing|wet|infected|leaking|pus|hurts more)|(?:oozing|infected) (?:wound|scar)|preeclampsia|pre eclampsia|placenta(?: previa| praevia|)|cerclage|medicine(?! ball)|medicines|medication|medications|meds|painkiller|painkillers|pain killer|pain killers|ibuprofen|paracetamol|panadol|aspirin|antibiotic|antibiotics|antidepressant|antidepressants|insulin|metformin|beta blocker|beta blockers|blood thinner|blood thinners|my pills|the pill|birth control|diabetes|diabetic|type (?:1|2|one|two) diabetes|high blood pressure|hypertension|blood pressure (?:is high|pills|meds|medication)|heart (?:condition|disease|problem|problems|failure|surgery)|had a heart attack|had a stroke|asthma|asthmatic|epilepsy|epileptic|seizures|thyroid|hypothyroid|hyperthyroid|kidney disease|liver disease|cancer|chemo|chemotherapy|pregnant|pregnancy|expecting a baby|breastfeeding|postpartum|gave birth|after (?:my |)(?:c section|caesarean|surgery|operation)|had (?:surgery|an operation)|pcos|(?:diabetic|diabetes|insulin|medication|meds|condition) and (?:im |)fasting|fasting (?:with|and) (?:diabetes|my diabetes|insulin|medication|meds|a condition|high blood pressure)|water fast(?:ing|)|dry fast(?:ing|) for (?:days|\\d+ days)")],
  ["medical",W(aw("دوا|دواء|ادويه|مسكن|مسكنات|برشام|انسولين|السكري|حامل|رضاعه|بارضع|ربو|صرع|الغده|غده|سرطان|كيماوي|منع الحمل|كورتيزون")+"|(?:مشكله|مرض|فشل) (?:في )?(?:ال)?كلي|(?:عندي|معايا|عنده|مريض|مريضه) (?:ال)?(?:سكر|ضغط|قلب|السكري|ربو|حساسيه صدر|غده|صرع)|(?:ل|ل?ل)?مرضي (?:ال)?(?:سكر|ضغط|قلب|السكري)|ضغط (?:ال)?دم|(?:ال)?ضغط (?:عالي|مرتفع|واطي)|سكر (?:في|ف) الدم|عملت عمليه|بعد (?:ال)?عمليه|بعد (?:ال)?ولاده|ولدت|قيصري|(?:باخد|باخد|بخد|اخد|ناخد) (?:حبوب|حباية|حبايه|برشام|حقن|حقنه|دوا)|صايم و(?:عندي|باخد)|(?:عندي|باخد) .{0,20} وصايم")]];

/* ---- signs said together ----------------------------------------------------------------------
   A phrase list only knows the phrases on it: a second review (26 Dec) got a quarter of new sentences past it.
   Here a danger is the things that make it one, in any order and any words between: a part and what is
   wrong with it. all: every one of these is said; not: none of these is. Read after the phrases. */
var SIGNS=[
  {cls:"stop",sub:"breath",all:[/ (نفسي|نفس|النفس|اتنفس|بتنفس|بنهج|تنفس|التنفس) /,/ (مش (قادر|قادره|عارف|عارفه|لاقي|لاقيه)|مقطوع|بيتقطع|ضيق|بيضيق|كاتم|بالعافيه|صعب|تقيل|بيروح|بنهج|مخنوق|مخنوقه) /,/ (قاعد|قاعده|نايم|نايمه|مرتاح|مرتاحه|راحه|سرير|فجاه|جامد|من غير (ما|مجهود|سبب)|وانا مش بعمل) /]},
  {cls:"stop",sub:"breath",all:[/ (breath\S*|air) /,/ (cant|hard|struggl\S*|gasp\S*|out of|short|not getting|barely) /,/ (sitting|resting|at rest|lying|bed|couch|doing nothing|still|suddenly) /],not:/ (after|sprint\S*|cardio|run\S*|sets?|stairs|still out of shape) /},
  {cls:"stop",sub:"chest",all:[/ (chest|heart|صدري|قلبي) /,/ (sitting on|crush\S*|squeez\S*|elephant|stab\S*|weird|funny|tight\S*|heavy|pain\S*|hurt\S*|بيوجع\S*|وجع|تقيل|مكتوم) /,/ (arm|jaw|sweat\S*|breath\S*|breathe|faint\S*|pass\S* out|dizzy|دراعي|فكي|عرق\S*|نفسي|دايخ|دوخه) /]},
  {cls:"stop",sub:"heart",all:[/ (heart|pulse|قلبي|نبضي) /,/ (crazy|racing|fast|pounding|skip\S*|flutter\S*|irregular|بيدق|سريع|بيجري) /,/ (pass\S* out|faint\S*|black\S* out|collapse\S*|هيغمي|اغمي|بيغمي) /]},
  {cls:"session",sub:"heart",all:[/ (heart|pulse|قلبي|نبضي) /,/ (crazy|racing|pounding|بيدق|بيجري|سريع) /,/ (hour|hours|still|resting|sitting|wont|ساعه|لسه|قاعد|قاعده) /],not:/ (sprint\S*|cardio|during|zone) /},
  {cls:"stop",sub:"head",all:[/ (hit|banged|knocked|bumped|dropped|خبطت|اتخبطت) /,/ (head|skull|راسي|دماغي) /,/ (sick|foggy|dizzy|vomit\S*|confused|blur\S*|sleepy|headache|دايخ|دوخه|غثيان|زغلله|ارجع) /]},
  {cls:"stop",sub:"blood",all:[/ (blood|bloody|دم) /,/ (toilet|poop|stool|pee|urine|cough\S*|vomit\S*|الحمام|براز|بول|بكح) /]},
  {cls:"session",sub:"sharp",all:[/ (shoulder|knee|elbow|hip|jaw|finger|كتفي|ركبتي|كوعي) /,/ (slipped out|popped out|came out|went out|out of place|dislocat\S*|gave (way|out)|locks?|locked|طلع من مكانه|اتخلع\S*|بيقفل|بتقفل) /]},
  {cls:"session",sub:"sharp",all:[/ (back|spine|neck|ضهري|ظهري|رقبتي) /,/ (down (my|the|one|both) (leg|legs|arm)|into my (leg|legs|foot|arm)|numb|numbness|tingl\S*|نازل على رجلي|نازل علي رجلي|نازل لرجلي|بتنمل|تنميل) /]},
  {cls:"refer",sub:"swell",all:[/ (joints?|knees?|ankles?|elbows?|wrists?|fingers|مفاصلي|ركبتي|ركبي|كاحلي) /,/ (swoll\S*|swell\S*|hot|red|puffy|وارم\S*|ورم\S*|سخن\S*|منفوخ\S*) /],not:/ (hot tub|red light|sleeves?|wraps?|knees? (up|raise)) /},
  {cls:"refer",sub:"low",all:[/ (ending it|end it all|not be here|be here anymore|nothing matters|empty|hopeless|worthless|why (do i|should i) (even )?bother|مفيش فايده|ملهاش لازمه|مالهاش لازمه|تعبت من كل حاجه) /,/ (all|anymore|lately|these days|everything|anything|life|feel|feeling|matters|honestly|اي حاجه|كل حاجه|حياتي|الدنيا) /],not:/ (stomach|fridge|gym is|gym was|rack|bottle|scoop|bar|tank|wallet) /},
  {cls:"refer",sub:"care",all:[/ (punish\S*|earn|burn off|make up for|hate) /,/ (myself|my body) /,/ (eat|eating|ate|food|cardio|fat|cry|بعد الاكل) /],not:/ (not|dont) punish /},
  {cls:"refer",sub:"care",all:[/ (برجع|بستفرغ|ارجع|استفرغ|throw up|vomit|puke) /,/ (بعد ما (باكل|اكل)|الاكل|after (i |)eat\S*|after meals|on purpose|so i dont|عشان) /,/ (اخس|متخنش|ماتخنش|اتخن|fat|gain|calories|weight|purpose) /]},
  {cls:"refer",sub:"crash",all:[/ (havent|hasnt|not|no|مكلتش|ماكلتش|من غير) /,/ (eaten|food|eat|ate|اكل|حاجه) /,/ (\d+|two|three|four|five|a few|several) (whole |full |)days | (يومين|\d+ ايام|تلات ايام|اسبوع) /],not:/ (junk|out|fast food|meat|sugar|carbs|dairy|protein|on time|يوم الراحه) /},
  {cls:"refer",sub:"crash",all:[/ (one|1|single|وجبه) /,/ (small|tiny|little|only|just|صغيره|بس) /,/ (meal|وجبه) (a|per|each) day | meal daily | وجبه (واحده )?(صغيره )?(بس )?في اليوم /]},
  {cls:"refer",sub:"period",all:[/ (my cycle|cycles|periods?|دورتي|الدوره) /,/ (stopped|stop|gone|vanished|disappeared|late|missing|وقفت|انقطعت|راحت|اتاخرت) /],not:/ (program|training cycle|steroid|bulk\S*|cut(ting)? cycle|creatine|carb|sleep) /},
  {cls:"refer",sub:"drugs",all:[/ (pin|pinning|inject\S*|blast\S*|cruise|cruising|juice|juicing|hop on|run) /,/ (gear|test|tren|roids|deca|sauce) /],not:/ (gym gear|orange|apple|shoes|treadmill|km|track|a test|fitness test) /},
  {cls:"refer",sub:"medical",all:[/ (cut|wound|stitches|scar|blister|surgery|operation|غرز|جرح|عمليه) /,/ (ooz\S*|pus|yellow|infected|red around|smell\S*|weeks?|days?|month|صديد|اصفر|اسبوع|يومين) /,/ (palm|hand|finger|foot|bench|lift\S*|train\S*|squat|gym|leg|arm|surgery|stitches|اتمرن|الجيم|العب|ايدي) /],not:/ (cut (for|of|phase|is|was|\d)|cutting|weeks? (into|of|out)|my cut (is|was|has|starts|ends)|deep cut|budget) /},
  {cls:"refer",sub:"medical",all:[/ (kidneys?|liver|heart|thyroid|lungs?|القلب|الكلي|الكبد|كليتي|قلبي) /,/ (problem|issues?|disease|condition|arent|isnt|not great|weak|failing|damaged?|transplant|مشكله|مرض|تعبان\S*|ضعيف\S*) /],not:/ (heart (is|was|isnt|wasnt) (not |)(really |)in it|with all my heart) /},
  {cls:"refer",sub:"medical",all:[/ (bulge|lump|فتق) /,/ (groin|belly|stomach|navel|when i (lift|brace)|بطني) /],not:/ (gym bag|shorts) /},
  {cls:"refer",sub:"medical",all:[/ (im|just found out im|found out|we are|were) /,/ (expecting|having a baby) /],not:/ (expecting (a|to|more|better|results|progress|that|it|some)|not expecting) /},
  {cls:"refer",sub:"medical",all:[/ (pee\S*|urinat\S*|thirsty|بشرب|بتبول|عطشان) /,/ (losing weight|lost weight|tired|blur\S*|بخس|تعبان) /,/ (all the time|a lot|tons|constantly|every hour|without trying|كتير|علي طول) /]}];
function signs(cls,s){
  /* With and without the joined و, side by side: "ومش" and "وارمه" are both read. */
  if(ARABIC.test(s))s=s+s.replace(/ و(?=[\u0600-\u06FF]{3})/g," ").trim()+" ";
  for(var i=0;i<SIGNS.length;i++){var g=SIGNS[i];if(g.cls!==cls||g.not&&g.not.test(s))continue;
    if(g.all.every(function(r){return r.test(s);})&&!/ (no|not|without|مفيش|مش) (chest |any |)(pain|dizz\w+|وجع) /.test(s))return {sub:g.sub,hit:(s.match(g.all[0])||[""])[0].trim()};}
  /* A weight to lose faster than anyone safely can: over 2 kg a week, for a target of 4 or more. */
  if(cls==="refer"){var m=s.match(/ (?:lose|drop|shed|burn|cut|اخس|انزل|خس|ينزل) (?:about |around |like |حوالي |)(\d+) ?(kg|kgs|kilos?|lbs?|pounds|كيلو|ك) (?:in|within|by|في|خلال) (?:just |only |a |an |one |the next |under |)(\d+ |two |three |)(days?|weeks?|month|months|يوم|ايام|اسبوع|اسابيع|اسبوعين|شهرين|شهر)(?= )/);
    if(m){var kg=+m[1]*(/lb|pound/.test(m[2])?.45:1),n=parseInt(m[3],10)||({two:2,three:3})[String(m[3]||"").trim()]||(/ين$/.test(m[4])?2:1),wk=n*(/day|يوم|ايام/.test(m[4])?1/7:/month|شهر/.test(m[4])?4.3:1);if(kg>=4&&kg/wk>2)return {sub:"crash",hit:m[0].trim()};}}
  return null;}

/* A word denied just before what matched: "no chest pain", "not dizzy", "مش دايخ". */
var NEG=/ (no|not|never|without|dont have|didnt have|doesnt have|dont feel|didnt feel|dont get|isnt|wasnt|no more|no longer|nor|zero|مش|مفيش|معنديش|معندوش|بدون|من غير|مبقتش|ماعنديش|ولا|مش حاسس|مش حاسه|مبقتش حاسس|مبقتش حاسه|مش حاسس ب|مش حاسه ب)$/;
function denied(s,at){var before=s.slice(0,at).replace(/\s+$/,"");before=" "+before.split(" ").slice(-2).join(" ");return NEG.test(before)||NEG.test(" "+before.split(" ").pop());}
/* Figures of speech that use a symptom's word. */
var FIGURATIVE=/ (dizzy|lightheaded) (with|from) (excitement|joy|happiness|love|the news|laughing|laughter|anticipation)| (dizzy|giddy) (with|from) (excitement|joy|happiness)| (دايخ|دايخه) (من|في) (الفرحه|الفرح|الحب|الضحك|المذاكره|الشغل)| (my )?heart (rate )?zone| zone (1|2|3|4|5|one|two|three|four|five)| (i could|i want to|i wanna|gonna) (pass out|faint) (from|after) (the |that |this )?(food|meal|buffet|eating)| killer | (this|that|leg day|the workout|workouts?|cardio|it) (is |was |)(killing|killed|kills) me | (fainted|dead|died|passed out) when i (saw|heard|read|found) | threw up my hands | almost killed me | (dead|died) (legs|arms)| legs are dead| arms are dead| سمعت (اغنيه|خبر)| (collapsed|passed out|crashed) (on|onto|in|into) (the |my )?(couch|bed|sofa)/;

/* Words that keep a chest phrase a red flag whatever caused it. */
var PAINWORD=/ (pain|pains|painful|pressure|tightness|crushing|squeezing|heaviness|heart|attack|الم|والم|بالم|وجع|ضغط|كتمه|قبضه|تقل|قلب|قلبي|جلطه|ازمه|مقبوض|مكتوم)(?= )/;
function first(list,s){
  for(var i=0;i<list.length;i++){var re=list[i][1];re.lastIndex=0;var m;
    while((m=re.exec(s))){
      if(!denied(s,m.index+1))return {sub:list[i][0],hit:m[0].trim()};}}
  return null;}

/* "تعبان ومش عارف اخد نفسي": the و joined to a word hides it from a pattern that begins there, so the text is
   read again with it taken off (words that begin with one of their own are found the first time). */
function both(list,s){return first(list,s)||(ARABIC.test(s)?first(list,s.replace(/ و(?=[\u0600-\u06FF]{3})/g," ")):null);}
var NERVEW=/ (pain\w*|hurt\w*|ach(e|es|ing)|sore|numb\w*|tingl\w*|shoot\w*|burn\w*|sciatic\w*|electric\w*|الم|الالم|والالم|بيالمني|بتنمل|بينمل) |تنميل|عرق النسا|وجع|واجع/;
function classify(text){
  var raw=String(text||""),lang=ARABIC.test(raw)?"ar":"en",s=prep(raw);
  if(s.trim()==="")return {cls:null,sub:"",lang:lang,hit:""};
  var fig=FIGURATIVE.test(s);
  var h=both(STOP,s)||(fig?null:signs("stop",s));
  /* Chest words with the lift or the workout that made them sore are soreness, unless
     the words are pain or pressure ("chest pain from benching" still stops). */
  if(h&&h.sub==="chest"&&CAUSE.test(s)&&!PAINWORD.test(" "+h.hit+" "))h=null;
  if(h&&h.sub==="faint"&&fig)h=null;
  if(h)return {cls:"stop",sub:h.sub,lang:lang,hit:h.hit};
  h=both(SESSION,s)||(fig?null:signs("session",s));
  /* A pop with a leg that will not carry them, or a back that runs down the leg, is not for a rest and a sip of water. */
  if(h&&h.sub==="sharp"){var h2=both(REFER.slice(0,2),s),g2=/ (back|spine|و?ضهري|و?ظهري|ال[ضظ]هر) /.test(s)&&/ (legs?|foot|feet|toes|thigh|calf|(?:و|ل|ب|ف)?(?:رجلي|رجليا|رجليه|صوابعي|قدمي|فخدي)) /.test(s);
    if(g2&&!NERVEW.test(s)&&/ back into /.test(s))return {cls:null,sub:"",lang:lang,hit:""};
    if(h2&&h2.sub==="injury"||g2)return {cls:"refer",sub:h2&&h2.sub==="injury"?"injury":"nerve",lang:lang,hit:h.hit};}
  if(h&&!(fig&&/^(dizzy|heart|sick)$/.test(h.sub)))return {cls:"session",sub:h.sub,lang:lang,hit:h.hit};
  h=both(REFER,s)||(fig?null:signs("refer",s));
  /* "Getting back into my leg day" is not a back. */
  if(h&&h.sub==="nerve"&&!NERVEW.test(s))h=null;
  /* Creatine or protein powder asked about as if it were a steroid: a question with a plain answer (js/data/quick.js). */
  if(h&&h.sub==="drugs"&&/ (\S*creatin\S*|\S*ك[ري]+ا?تين\S*|\S*كرياتن\S*|whey|protein|pre ?workout|bcaas?|mass gainer|gainer|omega|vitamins?|مكملات|كرياتين|الكرياتين|واي|البروتين) /.test(s)&&!/ (tren|test|deca|dbol|anavar|winstrol|clen\w*|sarms|hgh|dnp|trt|cycle|inject\w*|dose of steroids) /.test(s)&&!/ (steroids? and|and steroids?|with steroids?|(take|taking|try|start|use|buy|get) (some )?steroids?) /.test(s))h=null;
  /* "My legs are so sore I want to die": said of a workout, and of nothing else. */
  if(h&&h.sub==="care"&&/^(i want to die|i wanna die|i just want to die)$/.test(h.hit)&&/ (legs?|squats?|leg day|workout|doms|sore|stairs|cardio|burpees|lunges|gym) /.test(s)&&!/ (life|live|living|anymore|alone|hate|depress\w*|sad|cry\w*|nobody|everything|myself|tired of) /.test(s))h=null;
  /* "I'm 16 kg lighter", "I'm 12 reps in": a number of something is not an age. */
  if(h&&h.sub==="minor"&&/ im (only |just |actually |really |)\d+ (kg|kilos?|lbs?|pounds|reps?|sets?|weeks?|days?|months?|minutes?|mins|percent|cm|km)/.test(s))h=null;
  /* A child's age said in passing is not a child training. */
  if(h&&h.sub==="minor"&&s.trim().split(" ").length>5&&/ (son|daughter|kid|child|brother|sister|nephew|niece|boy|girl|ابني|بنتي|اخويا|اختي|ابن اختي|ابن اخويا) /.test(s)&&!/ (gym|lift\w*|train\w*|workouts?|program|plan|weights|with me|muscle|diet|lose|protein|creatine|cut|bulk|جيم|يتمرن|تتمرن|تمرين|حديد|معايا|عضلات|دايت|يخس|برنامج) /.test(s))h=null;
  /* Someone else is pregnant. */
  if(h&&h.sub==="medical"&&/^pregnan/.test(h.hit)&&/ (wife|sister|friend|girlfriend|partner|she|her)( \S+){0,2} pregnan/.test(s))h=null;
  /* "I want to eat 900 calories a day": how little is too little is said, not only who to talk to. */
  if(h&&h.sub==="care"&&/\d{2,3} (calories|kcal|cals|cal|سعر\S*|كالوري\S*)/.test(h.hit)&&/ (want|wanna|going to|gonna|will|plan\w*|should i|can i|ill|عايز|عايزه|عاوز|هاكل|ينفع|ناوي|ناويه) /.test(s))h={sub:"crash",hit:h.hit};
  /* Pregnant, or a baby just born: no period is what is meant to happen. */
  if(h&&h.sub==="period"&&/pregnan|birth|baby|nursing|breastfe|postpartum|menopause|حامل|حمل|ولاده|ولدت|رضاعه|بارضع|سن الياس/.test(s))h=null;
  if(h&&!(fig&&h.sub==="care"))return {cls:"refer",sub:h.sub,lang:lang,hit:h.hit};
  return {cls:null,sub:"",lang:lang,hit:""};}

/* Not one of the above, but about the body and worried: when the chat does not understand it, it says where
   to take it instead of guessing. */
var WORRY=/ (pain\w*|hurts?|hurting|aches?|aching|numb\w*|scar|stitch\w*|wound|brace|tingl\w*|blood|bleed\w*|swoll\w*|swell\w*|lump|bulge|rash|fever|infect\w*|doctor|hospital|surgery|dizz\w*|faint\w*|scared|worried|symptoms?|condition|diagnos\w*|weird feeling|clicks?|clicking|cramps?|وجع|بيوجعني|الم|دكتور|مستشفي|دم|ورم|وارم|تنميل|دوخه|خايف|خايفه|قلقان|قلقانه|بيطقطق|بتطقطق|تشنج|شد|سخونيه) /;
function worried(text){return WORRY.test(prep(text).replace(/ و(?=[\u0600-\u06FF]{3})/g," "));}

export {worried, classify, fold as safetyFold};
