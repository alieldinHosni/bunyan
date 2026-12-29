/* Bunyan — the coach's answers: the thread of a conversation
   Owner, 26 Dec: "the same upgrades that we did for the coach engine could be done for the chat bot".
   "Are you sure?", "why?", "what do I do about it?", "since when?", "no, I sleep fine" mean nothing alone:
   they are about the answer before. Each answer keeps what it was about (m.rz a cause worked out,
   m.lq a question of the log, else its id), and these are answered from that, worked out again from the
   log, never from the words of the last reply.

   threadOf(f, prev) → {k, on} what a short message asks of the last answer, or null; aThread answers it. */
import {noCut} from "../../data/goals.js";
import {t} from "../../i18n/dict.js";
import {act, fill, l, n, p} from "./kit.js";
import {S} from "../../state.js";
import {num, pretty, today} from "../../util.js";
import {exName, planName} from "../../i18n/exnames.js";
import {causeDo, causeName, causeTest, ruledOut, sureSay, whyLifts, whyScale} from "../../engine/reason.js";
import {trait} from "../../engine/learn.js";
import {bestE1RM, inDeload} from "../../engine/formulas.js";
import {weighIns} from "../../engine/stats.js";
import {work} from "../../engine/logq.js";
import {dayMins} from "../../engine/blocks.js";
import {wdName} from "../../engine/schedule.js";
import {planOn} from "../../engine/dayplan.js";
import {split} from "../../state.js";
import {tell} from "../../engine/reason.js";
import {aFocus, val} from "./ans-log.js";
import {aReason, askBack, bigDaySay} from "./ans-training.js";

/* ---- what it asks of the last answer -------------------------------------------------------- */
var LEAD="(?:(?:ok|okay|so|and|but|well|hmm|hm|um|lol|yeah|yes|no|nah|wait|ya|then|coach|man|bro|طب|طيب|بس|يعني|و|لا|اه|ماشي|يا كوتش) )*";
function T(x){return new RegExp("^"+LEAD+"(?:"+x+")"+"(?: (?:coach|man|bro|though|tho|then|pls|please|exactly|now|right now|about (?:it|that|this)|يا كوتش|كده|بقي|بالظبط))*$");}
var ASKS=[
  ["sure",T("(?:is (?:that|it|this) |are you |r you |r u |you |u |are u )?(?:sure|certain|positive|serious|for real|true|right|correct)|how (?:do|can|did) you know(?: that| this|)|how sure(?: are you|)|really|(?:is|are) you guessing|says who|where (?:did|do) you get (?:that|this)(?: from|)|based on what|(?:مت|م)(?:اكد|اكده|اكدين)|انت متاكد|بجد|اكيد|عرفت (?:منين|ازاي|كده منين)|علي اي اساس|ايه الدليل")],
  ["why",T("why(?: is (?:that|it|this)| so| that| not| would (?:that|it) be| do you (?:say|think) (?:that|so)|)|how come|whys that|what makes you (?:say|think) (?:that|so)|for what reason|why (?:that|this|so (?:much|many|little|few|long)|\\d+)(?: one|)|ليه|ليه (?:كده|بقي)|اشمعنا|ايه السبب|السبب ايه")],
  ["todo",T("(?:so |)what (?:should|do|can|could|would|must|shall|now)(?: i| we| you)?(?: do| change| try| suggest| recommend)?(?: about (?:it|this|that)| (?:to|and) fix (?:it|this|that)| first| next| instead| differently|)|what now|now what|how (?:do|can|should|would) i (?:fix|solve|change|improve|sort|deal with)(?: it| this| that|)|whats the (?:fix|solution|plan|next step|move)|(?:any|whats your) (?:advice|tips|suggestions?|ideas?)|what do you (?:suggest|recommend|advise)|(?:how|what) (?:do|can) (?:i|we) (?:do|improve)|(?:اعمل|نعمل) ايه|المفروض اعمل ايه|والحل|الحل ايه|ايه الحل|(?:اصلح|احل|احسن|اظبط)(?:ه|ها|) ازاي|تنصحني ب?ايه|نصيحتك(?: ايه|)|واعمل ايه|ازاي احلها|ازاي اصلحه")],
  ["since",T("since when(?: \\S+){0,6}|from when|when did (?:it|this|that) (?:start|happen|stop|begin)|how long (?:has|have) (?:it|this|that|they)(?: been(?: like (?:this|that)| going on| stuck| happening|)|)|how long(?: ago|)|من امتي|من امتي كده|بقاله قد ايه|بدا(?:ت|) امتي")],
  ["long",T("how long (?:will|does|would|should|until|till|before|to)(?: \\S+){0,6}|when will (?:it|i|that|this)(?: \\S+){0,5}|how (?:much|many) (?:longer|weeks|days)(?: \\S+){0,4}|هياخد (?:وقت |)(?:قد ايه|كام)(?: \\S+){0,3}|امتي (?:هشوف|هيبان|هتتحسن|هيتحسن)(?: \\S+){0,3}|محتاج وقت قد ايه")],
  ["else",T("(?:what|anything|something) else(?: could (?:it|that) be| is there| can i do| should i do|)|(?:any |)other (?:reasons?|causes?|options?)|(?:could|can|might) it be (?:something|anything) else|what if (?:its|it is|that is|thats) not (?:it|that)|غير كده|ايه تاني|(?:في |فيه |)(?:سبب|حاجه|حل) تاني(?:ه|)|ولو مش كده")],
  ["more",T("tell me more|explain(?: (?:it|that|this|more|please|better|simpler|simply)|)|more(?: details?| info|)|details|elaborate|go on|(?:i |)(?:dont|didnt|do not) (?:get|understand|follow|follow)(?: (?:it|that|this|you)|)|what do you mean|meaning|huh|in simple words|simpler|(?:مش فاهم|مش فاهمه|مفهمتش|وضح|اشرح|فهمني|يعني ايه|اكتر|كمل|تفاصيل|بالراحه)(?: \\S+){0,2}")],
  ["good",T("(?:and |)(?:is|are|was|were) (?:that|it|this|they|these|those)(?: \\S+){0,2} (?:good|bad|ok|okay|normal|enough|fine|low|high|healthy|a lot|too (?:much|little|low|high)|much|alright)(?: or (?:not|bad|good)|)|(?:good|bad|normal|enough) or (?:not|bad|good)|(?:ده|دي|كده) (?:كويس|وحش|كفايه|قليل|كتير|طبيعي|عادي|تمام)(?: ولا (?:لا|وحش|كويس|كتير|قليل)|)|كويس ولا (?:لا|وحش)|كفايه ولا لا")],
  ["ok",T("(?:thats|that is|sounds|looks|seems|makes) (?:good|great|fair|sense|right|fine)|got it|understood|i see|makes sense|cool|nice|perfect|noted|will do|فهمت|تمام كده|منطقي|حلو|كويس كده|هعمل كده")]];
/* "That's not it", "no, I sleep fine": a cause turned down, and which. */
var DENY=/^(?:(?:no|nah|nope|but|bs|come on|لا|بس|لأ) )*(?:(?:thats|that is|its|it is|this is|youre|you are) (?:not (?:it|true|right|the (?:reason|problem|issue|cause))|wrong|incorrect|bs|bullshit|nonsense)|not true|wrong|i (?:dont|do not) (?:think so|agree|believe (?:it|that|you))|i disagree|doubt it|مش صح|غلط|مش كده|مش ده السبب|مش مقتنع|مش مقتنعه)( .*)?$/;
var FINE=[["sleep",/(sleep|slept|rest)( \S+){0,3} (fine|well|good|ok|okay|enough|great|a lot|plenty)|(7|8|9) hours|بنام (كويس|كفايه|تمام|حلو)|نومي (كويس|تمام|مظبوط)/],
  ["underfed",/(eat|eating)( \S+){0,3} (enough|a lot|plenty|fine|well|good|clean|right)|باكل (كويس|كفايه|كتير|تمام)|اكلي (كويس|تمام|مظبوط)/],
  ["easy",/(train|push|go|work)( \S+){0,3} (hard|enough|to failure)|بتمرن (جامد|كويس)/],["protein",/(enough|plenty|a lot|lots)( \S+){0,2} protein|بروتين (كفايه|كتير|كويس)/],
  ["missed",/(never|dont|didnt|havent) (miss|skip)|every (workout|session)|مبفوتش|ملتزم/],["unlogged",/log (everything|every bite|it all)|بسجل كل/]];
function threadOf(f,prev){
  f=String(f||"").replace(/[?؟.!,]/g," ").replace(/\bwhat is\b/g,"whats").replace(/\bthat is\b/g,"thats").replace(/\bdo not\b/g,"dont").replace(/\bdid not\b/g,"didnt").replace(/\bi am\b/g,"im").replace(/\s+/g," ").trim();
  if(!prev||!f||f.split(" ").length>14)return null;
  if(DENY.test(f))return {k:"deny",on:(FINE.filter(function(x){return x[1].test(f);})[0]||[""])[0]};
  if(prev.rz||/^(weight|week|month|weekfood)$/.test(prev.id||"")){var fn=FINE.filter(function(x){return x[1].test(f);})[0];if(fn&&f.split(" ").length<=9)return {k:"deny",on:fn[0]};}
  if(f.split(" ").length>10)return null;
  for(var i=0;i<ASKS.length;i++)if(ASKS[i][1].test(f))return {k:ASKS[i][0]};
  return null;}
/* The answer to a question the coach asked back (ans-training.js askBack), said in words. */
var REPLY={alllog:[["no",/^(no|nope|nah|not (always|really|everything|all)|sometimes|mostly|usually|i (forget|skip|dont)|probably not|most of it|almost|لا|مش (دايما|كله|كل)|احيانا|ساعات|غالبا|بنسي)/],["yes",/^(yes|yeah|yep|yup|always|everything|all of it|ofc|of course|i do|100|ايوه|اه|نعم|كله|كل حاجه|دايما|طبعا)/]],
  sleep:[["short",/(bad|badly|short|little|not (well|much|good|enough)|poor|terrible|awful|[3-6](\.5)? ?(h|hours|ساعات)|وحش|قليل|مش كويس|سهر)/],["ok",/(well|good|fine|ok|great|[7-9](\.5)? ?(h|hours|ساعات)|كويس|تمام|حلو)/]],
  food:[["less",/(less|under|not (enough|much|really)|skip|bad|little|اقل|قليل|مش كفايه|بفوت)/],["ok",/(as planned|on target|yes|well|good|fine|ok|enough|normal|زي الخطه|كويس|تمام|كفايه)/]],
  effort:[["limit",/(limit|failure|max|cant do (another|more)|all out|dead|الاخر|الفشل|اقصي)/],["easy",/(easy|light|a lot (left|more)|could do (more|5|lots)|سهل|خفيف)/],["ok",/(hard|two|2|ok|fine|challenging|صعب|تقيل|عدتين)/]]};
function answerOf(f,rq){
  f=String(f||"").replace(/[?؟.!,]/g," ").replace(/\s+/g," ").trim();if(f.split(" ").length>9)return "";
  return ((REPLY[rq.id]||[]).filter(function(x){return x[1].test(f);})[0]||[""])[0];}
function aReply(a,q,it){
  tell(it.rq.id,it.an);var r=again(it.rq);if(!r)return null;
  p(a,t("Thanks, that helps."));
  if(r.top)return aReason(a,r);if(r.ask)return askBack(a,r);
  p(a,t("It still does not point one way clearly enough for me to name a cause, so I won't. I'll keep it in mind and look again as you log."));return aFocus(a);}
/* The answer a thread hangs on: the last one, or the one before when the last was itself lost. */
function anchorOf(log){
  for(var i=log.length-1,k=0;i>=0&&k<3;i--,k++){var m=log[i];if(!m)continue;if(m.rz||m.lq||!/^(unknown|clarify|thanks|hello|thread|app)$/.test(m.id||""))return m;}
  return null;}

/* ---- the answers ---------------------------------------------------------------------------- */
function again(rz){try{return rz.about==="scale"?whyScale():whyLifts(rz.name||undefined);}catch(e){return null;}}
function keep(a,rz){a.rz=rz;return a;}
var WEEKS={few:3,missed:3,water:2,local:4};
/* When it stopped: the day of its last new best, or where the scale's flat stretch began. */
function stoppedAt(rz){
  if(rz.about==="scale"){var w=weighIns();if(w.length<4)return null;var v=num(w[w.length-1].weight),from=null;
    for(var i=w.length-1;i>=0;i--){if(Math.abs(num(w[i].weight)-v)>v*.007)break;from=w[i].date;}return from;}
  var name=rz.name,best=0,at=null;(S.sessions||[]).slice().sort(function(a,b){return a.date<b.date?-1:1;}).forEach(function(s){(s.entries||[]).forEach(function(e){if(e.name!==name)return;var b=bestE1RM(e.sets||[],name,s.date);if(b>best*1.005){best=b;at=s.date;}});});
  return at;}
function gap(a,b){return Math.round((Date.parse(b)-Date.parse(a))/864e5);}
function doIt(a,c){
  if(/^(fatigue|sleep|stress)$/.test(c)&&!inDeload())return act(a,t("Start a lighter week"),{"data-deload":"start"});
  if(/^(underfed|protein|unlogged|over|burn)$/.test(c))return act(a,t("Open Food"),{"data-tab":"food"});
  if(/^(few|local|missed|sport)$/.test(c))return act(a,t("Open my program"),{"data-tab":"train"});
  return a;}
var OWN=/^(today|tomorrow|week|month|weights|eat|weight|protein|calories|strong|stronger|plateau|track|balance|volume|record|last|missed|water|steps|weekfood|weektrain|log|know|eta|cando|goal|foodday|day|did)$/;
function aThread(a,q,it){
  var k=it.th.k,m=it.th.prev,rz=m.rz,r=rz?again(rz):null,c=r&&r.top;
  if(rz&&c){
    keep(a,rz);
    if(k==="sure"){
      p(a,sureSay(c));p(a,t("What points to it:"));l(a,c.facts.slice(0,4).map(function(f){return f.say;}).filter(Boolean));
      var nx=(r.all||[]).filter(function(x){return x.id!==c.id&&x.id!=="other"&&x.p>.04;})[0];
      p(a,(c.out.length?ruledOut(c)+" ":"")+(nx?fill(t("Next in line would be {c}, well behind."),{c:causeName(nx.id)})+" ":"")+causeTest(c.id));return a;}
    if(k==="why"||k==="more"){
      p(a,fill(t("Because these facts point the same way, to {c}:"),{c:causeName(c.id)}));l(a,c.facts.slice(0,5).map(function(f){return f.say;}).filter(Boolean).concat(c.out.length?[ruledOut(c)]:[]));
      if(CAUSEWHY[c.id])p(a,t(CAUSEWHY[c.id]));return a;}
    if(k==="todo"){
      p(a,causeDo(c.id));
      var bd=rz.about==="scale"&&trait("bigday"),th=c.id==="protein"&&trait("thinmeal");
      if(bd&&!noCut(S.profile))p(a,bd.say+" "+t("Keep the meal you enjoy, and make the rest of that day light and high in protein: that alone can start the scale again."));
      if(th)p(a,th.say+" "+t("Start there."));
      if(r.also)p(a,fill(t("Then {c}: it plays a part too."),{c:causeName(r.also.id)}));
      n(a,causeTest(c.id));return doIt(a,c.id);}
    if(k==="since"){
      var d=stoppedAt(rz);
      if(d)p(a,fill(t(rz.about==="scale"?"Since about {d}: the scale has stayed within a few hundred grams for {n} weeks.":"Your last new best on {x} was {d}, {n} weeks ago."),{x:rz.name?exName(rz.name):"",d:pretty(d),n:Math.max(1,Math.round(gap(d,today())/7))}));
      return a;}
    if(k==="long"){p(a,fill(t("Give it {n} weeks. That is long enough to show in your log, and short enough not to waste time if I am wrong."),{n:WEEKS[c.id]||2}));p(a,causeTest(c.id));return a;}
    if(k==="else"){
      var o=(r.all||[]).filter(function(x){return x.id!==c.id&&x.id!=="other"&&!(c.out||[]).some(function(z){return z===x.id;});}).slice(0,2);
      if(o.length)p(a,fill(t("If it is not {c}, I would look at {o} next."),{c:causeName(c.id),o:o.map(function(x){return causeName(x.id);}).join(t(", then "))}));
      if(c.out.length)p(a,ruledOut(c));act(a,t("That's not it"),{"data-notit":c.id});return a;}
    if(k==="deny"){
      var on=it.th.on&&it.th.on!==c.id?it.th.on:"",ev=c.facts.filter(function(f){return f.src!=="said"&&f.say;});
      if(on)p(a,fill(t("Good, and I am not blaming that. I think it is {c}."),{c:causeName(c.id)}));
      else{p(a,t("You know yourself best. Here is why I said it:"));l(a,ev.slice(0,2).map(function(f){return f.say;}));p(a,t("If the log is wrong there, correct it and I will look again. If it is right but not the cause, tell me and I count it out for six weeks."));act(a,t("That's not it"),{"data-notit":c.id});}
      return a;}
    if(k==="good"){p(a,t(rz.about==="scale"?"It is not harmful, but it is not the plan either. It can be put right.":"It happens to everyone who trains, and it can be put right. It is not a step back."));p(a,causeDo(c.id));return a;}
    if(k==="ok")return done(a,c.id);}
  /* Its own question still open: kept, so an answer to it is read whenever it comes. */
  if(m.rq&&k!=="deny")a.rq=m.rq;
  if(rz&&!c&&r&&(k==="todo"||k==="why"||k==="more")){
    keep(a,rz);var b8=rz.about==="scale"&&trait("bigday");
    if(b8&&!noCut(S.profile))p(a,b8.say+" "+t("Keep the meal you enjoy, and make the rest of that day light and high in protein: that alone can start the scale again."));
    if(r.ask)return askBack(a,r);if(b8)return a;}
  if(rz&&!c&&k==="since"){var d9=stoppedAt(rz);if(d9){keep(a,rz);p(a,fill(t(rz.about==="scale"?"Since about {d}: the scale has stayed within a few hundred grams for {n} weeks.":"Your last new best on {x} was {d}, {n} weeks ago."),{x:rz.name?exName(rz.name):"",d:pretty(d9),n:Math.max(1,Math.round(gap(d9,today())/7))}));return a;}}
  if(k==="deny"&&(!rz||!c)&&(rz&&rz.about==="scale"||/^(weight|week|month|weekfood)$/.test(m.id||""))&&(it.th.on==="underfed"||it.th.on==="unlogged"||!it.th.on)){
    var o9=work({m:"kcal",stat:"avg"}),b9=bigDaySay();if(rz)keep(a,rz);
    if(o9.kind==="avg"&&o9.goal){p(a,fill(t("On most days, yes: you were close to your {g} on {k} of the last {n} logged days."),{g:val("kcal",o9.goal),k:o9.hit,n:o9.n}));if(b9)p(a,t("But not every day.")+" "+b9);
      var r9=null;try{r9=whyScale();}catch(e){}return r9&&r9.ask&&!r9.top?askBack(a,r9):a;}}
  if(m.lq){var w=aboutLog(a,k,m);if(w)return w;}
  if(k==="ok")return done(a,"");
  if(k==="long"&&/^(today|tomorrow|fit|day)$/.test(m.id||"")){var pl=planOn(split(),today());if(pl.day&&!pl.rest){p(a,fill(t("About {m} minutes for {d}, warm-up and rests included."),{m:dayMins(pl.day),d:planName(pl.day.name)}));return a;}}
  if(k==="sure"){
    if(m.id==="faq"||m.id==="know"||/^k/.test(m.id||""))p(a,t("Yes, as a general rule: it comes from the training and nutrition guides I was built on. People differ, so where your own log says otherwise, trust your log."));
    else if(m.id==="scope"||m.id==="safety")p(a,t("Yes. That one is for a person who can see you, not for me."));
    else if(OWN.test(m.id||""))p(a,t("Yes: it is read straight from your own log and plan, on this phone. If something in it looks wrong, a wrong entry is the likeliest reason."));
    else return null;
    return a;}
  if(k==="todo"&&m.id!=="faq"&&m.id!=="safety"){
    if(m.id==="weight"||m.id==="week"||m.id==="month"){var s2=null;try{s2=whyScale();}catch(e){}if(s2&&s2.top){it.th={k:"todo",prev:{rz:{about:"scale"}}};return aThread(a,q,it);}}
    if(OWN.test(m.id||""))return aFocus(a);}
  if((k==="why"||k==="since")&&/^(weight|week|month|eta)$/.test(m.id||"")){var s3=null;try{s3=whyScale();}catch(e){}if(s3&&s3.top){it.th={k:k,prev:{rz:{about:"scale"}}};return aThread(a,q,it);}}
  if((k==="why"||k==="since"||k==="todo")&&/^(strong|stronger|record|plateau)$/.test(m.id||"")){var s4=null;try{s4=whyLifts();}catch(e){}if(s4&&s4.top){it.th={k:k,prev:{rz:{about:"lifts",name:s4.main}}};return aThread(a,q,it);}}
  return null;}
function done(a,c){p(a,t("Good. I'll keep an eye on it in your log, and tell you if it changes."));return c?doIt(a,c):a;}
/* Why each cause does what it does, in one line: general knowledge, not a figure. */
var CAUSEWHY={sleep:"Muscle is repaired and strength is learned mostly while you sleep, so short nights hold every lift back at once.",
  underfed:"With less fuel than the work needs, the body repairs less and lifts less.",protein:"Protein is what new muscle is made of: without enough, the work has nothing to build with.",
  fatigue:"Tiredness hides strength you already have. A lighter week lets it show.",over:"The body keeps count over the week, not the day.",unlogged:"Oil, drinks and bites add up fast, and the log cannot see them.",
  few:"A muscle grows from enough hard sets a week, whatever the exercise.",easy:"Sets far from the limit do not ask the muscle to change."};
/* A figure from the log, and what is asked of it. */
var LOW={sleep:"Go to bed half an hour earlier this week, at the same time every night. Then half an hour more.",protein:"Put a palm of chicken, fish, meat or eggs, or a cup of Greek yogurt, in the meal that has the least.",
  water:"A glass when you wake up, one with each meal and one at each workout gets you most of the way.",steps:"A ten-minute walk after each meal adds about 3,000 steps a day.",kcal:"Add to the meals you already eat: a little more rice, bread, oil or nuts.",workouts:"Fewer days you keep beat more you miss: move them to the days you really go."};
var HIGH={kcal:"Take it from drinks, oil and snacks first, and keep the protein."};
function verdict(m){var o=work(Object.assign({},m.lq,{stat:"avg"})),x=o.q&&o.q.m,g=o.goal,v=o.avg!=null?o.avg:o.perWk;if(!g||v==null)return null;
  return {o:o,m:x,v:v,g:g,s:x==="kcal"?v>g*1.08?"high":v<g*.92?"low":"ok":x==="carbs"||x==="fat"?"ok":v<g*(x==="sleep"?1:.9)?"low":"ok"};}
function aboutLog(a,k,m){
  a.lq=m.lq;a.lk=m.lk;var v=null;
  /* A day of the week that stands out: that day is what is asked about, not the average. */
  if(m.lk==="whichday"&&m.lq.m==="kcal"&&/^(good|why|todo|more)$/.test(k)){var w0=work(m.lq),hi=w0.days&&w0.days[0];
    if(hi&&w0.goal&&!w0.flat){var ov=hi.v-w0.goal;
      if(k!=="todo")p(a,ov>w0.goal*.15?fill(t("One big day is no disaster, but every week it counts: {k} over your target on {d}."),{k:val("kcal",ov),d:wdName(hi.w,true)}):t("No: it is close enough to your target."));
      if(ov>w0.goal*.15&&!noCut(S.profile))p(a,t("Keep the meal you enjoy, and make the rest of that day light and high in protein: that alone can start the scale again."));return a;}}
try{v=verdict(m);}catch(e){}
  if(k==="sure"){p(a,t("Yes: it is counted from what you logged, nothing else. Days you did not log are not in it."));return a;}
  if(k==="good"||k==="why"||k==="todo"||k==="more"){
    if(!v)return null;
    if(k!=="todo")p(a,v.s==="ok"?fill(t("It is where it should be: {v} against {g}."),{v:val(v.m,v.v),g:val(v.m,v.g)}):fill(t(v.s==="low"?"It is low: {v}, and you need about {g}.":"It is high: {v}, against a target of {g}."),{v:val(v.m,v.v),g:val(v.m,v.g)}));
    if(v.s==="ok"&&k==="todo"){p(a,t("Nothing to change there: it is where it should be."));return a;}
    if(v.s!=="ok"){if(v.m==="protein"&&trait("thinmeal"))p(a,trait("thinmeal").say);if(v.m==="kcal"&&trait("bigday"))p(a,trait("bigday").say);
      var h=(v.s==="low"?LOW:HIGH)[v.m];if(h&&k!=="why")p(a,t(h));else if(k==="why"&&!trait("thinmeal")&&!trait("bigday"))p(a,t("Why, the log can't say. You can: tell me what gets in the way."));}
    return a;}
  if(k==="ok")return done(a,"");
  return null;}

export {aReply, aThread, anchorOf, answerOf, threadOf};
