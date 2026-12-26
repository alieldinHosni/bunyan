/* Bunyan — the simple ones (27 Dec; owner: "The chat need to be smart and understand the dumb and stupid question,
   every easy and might be not expected question")
   Three other models wrote 610 of them as beginners, lazy users and testers would. Here: sums, units and dates
   (js/coach/sums.js), what the app knows of them (name, age, height), and the small things people say to
   anyone they talk to: ok, hmm, lol, an emoji, a word alone, "say it again", "explain it simply".
   simpleOf(raw, f, log) → {k, …} or null; aSimple answers. Common knowledge has its own bank: js/data/quick.js. */
import {t} from "../../i18n/dict.js";
import {act, fill, l, n, p, uiLang} from "./kit.js";
import {S, split} from "../../state.js";
import {fmtN, num, pretty, today} from "../../util.js";
import {fmtW, wUnit} from "../../units.js";
import {isoWeekday, wdName} from "../../engine/schedule.js";
import {planOn} from "../../engine/dayplan.js";
import {planName} from "../../i18n/exnames.js";
import {eatenToday, lastWeight} from "../../engine/formulas.js";
import {usesFood, usesTrain} from "../../engine/feat.js";
import {goalOf} from "../../data/goals.js";
import {sumOf} from "../../coach/sums.js";

function R(s){return new RegExp("^(?:"+s+")$");}
var SAY=[
  ["name",R("(?:whats|what is|do you know|do u know|you know|tell me|say) my name|my name|who am i|(?:انا )?اسمي ايه|انا مين")],
  ["age",R("how old am i|(?:whats|what is) my age|my age|(?:انا )?(?:عندي|عمري|سني) (?:كام|ايه)(?: سنه)?|انا كام سنه")],
  ["height",R("how tall am i(?: again)?|(?:whats|what is) my height|my height|(?:انا )?طولي (?:كام|ايه)|طولي")],
  ["mygoal",R("(?:whats|what is) my goal(?: again)?|my goal|(?:ايه )?هدفي(?: ايه)?")],
  ["target",R("(?:whats|what is|what are|show me|tell me) my (?:targets?|daily targets?|macros|numbers)|my (?:targets?|macros)|(?:ايه )?(?:اهدافي|ارقامي)(?: ايه)?")],
  ["whoyou",R("(?:whats|what is) your name|who are you|what are you|do you have a name|your name|(?:انت |انتي )?(?:اسمك ايه|مين انت|انت مين)")],
  ["there",R("(?:are )?(?:you|u) (?:there|here|awake|alive|listening)|anyone there|hello there|(?:انت )?(?:معايا|هنا|سامعني|موجود)")],
  ["laugh",R("(?:l+o+l+|lmao|rofl|haha\\S*|hehe\\S*|ه{3,}\\S*|(?:thats |ur |youre )?(?:so |very )?funny)(?: (?:good one|nice|bro))?")],
  ["love",R("i (?:love|like) (?:you|u|this app|this|it|bunyan)(?: (?:so much|bro|coach))?|(?:youre|you are|ur) (?:the best|great|amazing|awesome|cool|smart|good|so good|so smart)|good (?:bot|job|coach)|(?:بحبك|انت (?:جامد|ممتاز|شاطر|حلو)|تسلم ايدك|عاش(?: يا كوتش)?)")],
  ["bye",R("(?:good ?night|gn|bye|goodbye|see (?:you|ya|u)(?: (?:later|tomorrow))?|gotta go|im off|later|تصبح علي خير|سلام|باي|مع السلامه)(?: (?:coach|bro))?")],
  ["bored",R("(?:im |i am )?(?:so |really )?bored|nothing to do|(?:انا )?(?:زهقان|زهقانه|زهقت)")],
  ["idk",R("i ?d ?k|i dont know|dont know|not sure|whatever|up to you|you (?:decide|choose|pick)|just tell me (?:what to do|something)|tell me what to do|decide for me|surprise me|مش عارف|مش عارفه|معرفش|اي حاجه|انت (?:قرر|اختار)|قولي (?:اعمل ايه|حاجه)(?: وخلاص)?|زي ما تحب")],
  ["hmm",R("h+m+|hm|uh|um+|erm|oh|ah+|k|kk|huh|well|so|and|اها|امم+|اه+")],
  ["again",R("(?:say|tell me|repeat) (?:it|that|this)(?: again)?|repeat|again|come again|what did you say|pardon|sorry what|(?:قول|قولها|عيد|كرر|اعد)(?: تاني| ده| كلامك|)|تاني")],
  ["simpler",R("(?:whats that|what is that|what does that mean|huh what|meaning)(?: mean)?|(?:يعني ايه )(?:ده|دي|الكلام ده|كده)|(?:can you |please |)(?:explain (?:it )?(?:like im (?:5|five|stupid|dumb|a kid)|simply|easier|better|simpler)|simpler(?: please)?|in (?:simple|easy|plain) (?:words|english)|too (?:complicated|long|many words)|i (?:dont|didnt|do not) (?:get|understand)(?: (?:it|that|this|anything|a word))?|what does that (?:even )?mean|what do you mean|make it (?:short|simple)|short(?:er)? (?:answer|version)|tldr)|(?:مش فاهم|مش فاهمه|مفهمتش|مافهمتش)(?: حاجه| ده| اوي)?|(?:اشرح|اشرحلي|فهمني)(?: ببساطه| اسهل| بالراحه|)|بسطها|باختصار|يعني ايه ده|تقصد ايه")],
  ["wrongtap",R("(?:oops |sorry |i think )?i (?:pressed|clicked|touched|tapped|did|hit) (?:something|sth|the) ?(?:wrong|by mistake|wrong (?:button|thing))?|wrong button|by mistake|(?:دوست|ضغطت|عملت) (?:علي )?(?:حاجه )?(?:غلط|بالغلط)|بالغلط")],
  ["timer",/^(?:(?:set |start |put )?(?:a |the )?(?:rest )?timer(?: (?:for |of )?\d+(?: ?(?:s|sec\w*|m|min\w*))?)?|(?:شغل |حط )?(?:ال)?تايمر(?: \S+){0,2})$/],
  ["stop",R("stop|pause|wait|hold on|وقف|استني|ثانيه")],
  ["next",R("next|(?:whats|what) next|and now|back|اللي بعده|بعده|ارجع|بعدين")]];
var EMOJI=/\p{Extended_Pictographic}/u;
var FOODE=/[\u{1F32D}-\u{1F32F}\u{1F345}-\u{1F37F}\u{1F950}-\u{1F96F}\u{1F9C0}-\u{1F9CB}\u{1FAD0}-\u{1FADB}]/u,SADE=/[\u{1F622}\u{1F62D}\u{1F614}\u{1F61E}\u{1F613}\u{1F629}\u{1F62B}\u{1F641}\u{1F97A}\u{2639}]/u,GOODE=/[\u{1F4AA}\u{1F44D}\u{1F525}\u{1F44F}\u{1F64C}\u{1F389}\u{2764}\u{1F970}\u{1F60D}\u{1F929}]/u;
/* Letters hit at random: no vowel in a long run, or a row of the keyboard. */
function mash(f){var w=f.replace(/\s/g,"");if(!w||/[\u0600-\u06FF]/.test(w)&&!/(.)\1{4,}/.test(w))return false;
  return /^(?:asdf|qwer|zxcv|sdfg|dfgh|hjkl|jkjk|fghj)/.test(w)||/^[a-z]{6,}$/.test(w)&&!/[aeiouy]/.test(w)||/(.)\1{4,}/.test(w)||/^(..)\1{2,}$/.test(w)&&!/haha|hehe/.test(w);}
function simpleOf(raw,f,log){
  raw=String(raw||"").trim();
  var bare=raw.replace(/[\s\p{P}\p{S}\u200d\ufe0f]/gu,"");
  if(!bare)return EMOJI.test(raw)?{k:"emoji",e:FOODE.test(raw)?"food":SADE.test(raw)?"sad":GOODE.test(raw)?"good":""}:raw?{k:"marks"}:null;
  var last=log&&log[log.length-1],s=sumOf(raw,new Date());
  /* "Times 2", after a sum: of what it came to. */
  if(!s&&last&&last.nm!=null&&/^ *(times|plus|minus|divided by|x|\*|\+|-|\/|÷|×|ضرب|زائد|ناقص|علي) *\d+(\.\d+)? *$/i.test(raw))s=sumOf(last.nm+" "+raw.trim(),new Date());
  if(s)return {k:"sum",s:s};
  f=String(f||"").replace(/[?؟.!,]/g," ").replace(/\s+/g," ").trim();if(!f||f.split(" ").length>9)return null;
  for(var i=0;i<SAY.length;i++)if(SAY[i][1].test(f)){var k=SAY[i][0];
    if(/^(again|simpler)$/.test(k)&&!last||k==="next"&&S.active||k==="stop"&&S.active||k==="timer"&&S.active)continue;
    if(k==="simpler"&&last.rz)continue;
    return {k:k,last:last};}
  /* A number alone: what it is, is asked. */
  if(/^\d{1,4}(?:\.\d+)?$/.test(f)&&!S.active)return {k:"number",v:+f};
  return mash(f)?{k:"mash"}:null;}

/* A figure as worked out: a decimal is kept (45 ÷ 2 is 22.5). */
function nf(v){return v===Math.round(v)?fmtN(v):String(v);}
var UN={kg:"kg",lb:"lb",cm:"cm",ft:"ft",km:"km",mi:"miles",l:"litres",cup:"glasses",ml:"ml",oz:"oz",g:"g",inch:"inches"};
/* What they would most likely want next, from the day itself. */
function onward(a){
  if(usesTrain()){var pl=null;try{pl=planOn(split(),today());}catch(e){}act(a,t(pl&&pl.rest?"What do I train tomorrow?":"What do I train today?"),{"data-chatq":pl&&pl.rest?"tomorrow":"today"});}
  if(usesFood())act(a,t("What should I eat now?"),{"data-chatq":"eat"});
  return act(a,t("How am I doing?"),{"data-chatq":"track"});}
/* One true thing about today, to say instead of nothing. */
function todayLine(){
  var out=[],g=S.goals||{};try{
    var pl=usesTrain()?planOn(split(),today()):null;
    if(pl&&pl.kind==="done")out.push(t("Today's workout is done."));else if(pl&&pl.rest)out.push(t("Today is a rest day."));else if(pl&&pl.day)out.push(fill(t("Today is {d}."),{d:planName(pl.day.name)}));
    if(usesFood()&&num(g.p)){var left=Math.round(num(g.p)-eatenToday(today()).p);if(left>10)out.push(fill(t("You have {n} g of protein to go."),{n:left}));}}catch(e){}
  return out.join(" ");}
function sum(a,s){
  if(s.k==="sum"){a.nm=s.r;return p(a,s.e+" = "+nf(s.r));}
  if(s.r!=null)a.nm=s.r;
  if(s.k==="unit")return p(a,(s.v2!=null?s.v+" "+t("ft")+" "+s.v2+" "+t("inches"):nf(s.v)+" "+t(UN[s.a]))+" = "+nf(s.r)+" "+t(UN[s.b])+".");
  if(s.k==="time")return p(a,fill(t("It is {h}."),{h:(uiLang()==="ar"?String(s.h).padStart(2,"0"):String((s.h+11)%12+1))+":"+String(s.m).padStart(2,"0")+(uiLang()==="ar"?"":s.h<12?" am":" pm")}));
  if(s.k==="date"){p(a,fill(t(s.at===1?"Tomorrow is {w}, {d}.":s.at===2?"That is {w}, {d}.":"Today is {w}, {d}."),{w:wdName(isoWeekday(s.d),true),d:pretty(s.d).replace(/^[^,،]+[,،] ?/,"")}));
    var pl=null;try{pl=usesTrain()&&planOn(split(),s.d);}catch(e){}if(pl&&(pl.rest||pl.day)&&pl.kind!=="done")p(a,pl.rest?t("A rest day in your plan."):fill(t("In your plan: {d}."),{d:planName(pl.day.name)}));return a;}
  if(s.k==="until")return p(a,s.n===0?t("That is today."):fill(t(s.n===1?"One day: it is tomorrow.":"{n} days: {d}."),{n:s.n,d:wdName(isoWeekday(s.d),true)+(uiLang()==="ar"?"، ":", ")+pretty(s.d).replace(/^[^,،]+[,،] ?/,"")}));
  if(s.k==="max"){p(a,fill(t("About {m} for one rep."),{m:nf(s.r)+" "+wUnit()}));return n(a,t("An estimate from your set (the Epley formula). The fewer the reps, the closer it is."));}
  if(s.k==="maxno")return p(a,t("Too many reps to tell: past 12, a set says more about stamina than about your max. Try it with a weight you can lift 3 to 8 times."));
  if(s.k==="volume")return p(a,fill(t("{s} sets of {n} at {w} is {r} in all."),{s:s.s,n:s.n,w:nf(s.w)+" "+wUnit(),r:nf(s.r)+" "+wUnit()}));
  if(s.k==="macros"){p(a,fill(t("{r} kcal: 4 for each gram of protein and carbs, 9 for each gram of fat."),{r:nf(s.r)}));return a;}
  if(s.k==="setsreps")return p(a,fill(t("{s} sets of {n} reps: lift it {n} times, rest, and do that {s} times."),{s:s.s,n:s.n}));
  return null;}
function aSimple(a,q,it){
  a.src=[t("From your log and plan")];
  var x=it.sm,P=S.profile||{},m=x.last;
  switch(x.k){
    case "sum":return sum(a,x.s);
    case "name":var nm=(P.name||"").trim();return nm&&nm!=="Me"?p(a,fill(t("{n}. I remember."),{n:nm})):act(p(a,t("You haven't told me yet. Add it in Profile and I'll use it.")),t("Open your details"),{"data-sheet":"set_you"});
    case "age":return num(P.age)?p(a,fill(t("{n}, from what you told me."),{n:num(P.age)})):act(p(a,t("You haven't told me yet. Add it in Profile and I'll use it.")),t("Open your details"),{"data-sheet":"set_you"});
    case "height":return num(P.height)?p(a,fill(t("{n} cm, from what you told me."),{n:num(P.height)})):act(p(a,t("You haven't told me yet. Add it in Profile and I'll use it.")),t("Open your details"),{"data-sheet":"set_you"});
    case "mygoal":p(a,fill(t("Your goal: {g}."),{g:t(goalOf(P.goal).label)}));return act(a,t("How am I doing?"),{"data-chatq":"track"});
    case "target":var g=S.goals||{};if(!num(g.kcal))return null;p(a,t("Each day:"));l(a,[fmtN(num(g.kcal))+" "+t("kcal"),fill(t("{n} g of protein"),{n:Math.round(num(g.p))}),fill(t("{n} g of carbs, {f} g of fat"),{n:Math.round(num(g.c)),f:Math.round(num(g.f))})]);
      p(a,todayLine());return act(a,t("Why are my calories set like this?"),{"data-chatq":"calories"});
    case "whoyou":p(a,t("I'm your coach in Bunyan. I live on this phone, know your plan and your log, and nothing you tell me leaves it."));return onward(a);
    case "there":p(a,t("Right here.")+" "+todayLine());return onward(a);
    case "laugh":return p(a,t("Good. Laughing between sets is allowed."));
    case "love":return p(a,t("Thank you. You do the hard part."));
    case "bye":p(a,t("See you. Sleep well: that is when the training pays off."));return a;
    case "bored":p(a,t("Then let's use it.")+" "+todayLine());return onward(a);
    case "idk":return null;
    case "hmm":case "marks":p(a,t("Take your time. Ask me anything, or tap one:"));return onward(a);
    case "emoji":p(a,t(x.e==="food"?"Hungry? Tell me what you ate and I'll log it.":x.e==="sad"?"Rough day? Tell me what is wrong: tired, sore, no time, or just not feeling it.":x.e==="good"?"That's the spirit.":"Got it. What can I do for you?")+(x.e==="good"?" "+todayLine():""));return onward(a);
    case "mash":p(a,t("That one lost me. Try “what's today?” or tap one:"));return onward(a);
    case "again":a.b=(m.b||[]).slice();a.acts=(m.acts||[]).slice();if(!a.b.length)return m.ag&&m.ag.lead?p(a,m.ag.lead):null;return a;
    case "simpler":var b0=(m.b||[]).filter(function(z){return z&&z.p&&!/[:：]\s*$/.test(z.p);})[0],tx=b0?String(b0.p).split(/(?<=[.!؟?])\s+/)[0]:m.ag&&m.ag.lead;if(!tx)return null;
      p(a,t("In short:")+" "+tx);a.acts=(m.acts||[]).slice(0,2);p(a,t("If one word in there is new, ask me that word."));return a;
    case "wrongtap":p(a,t("No harm done: anything you change can be put back. Say “undo”, or tell me what changed."));return act(a,t("Undo the last change"),{"data-chatsay":t("undo")});
    case "timer":p(a,t("The rest timer runs inside a workout: finish a set and it starts by itself."));return act(a,t("Start my workout"),{"data-chatsay":t("start my workout")});
    case "stop":p(a,t("Stopped. Nothing is running, and nothing was changed."));return onward(a);
    case "next":p(a,todayLine()||t("Take your time. Ask me anything, or tap one:"));return onward(a);
    case "number":p(a,fill(t("{n}: is that your weight, or something you ate or lifted?"),{n:fmtN(x.v)}));
      if(x.v>=30&&x.v<=300)act(a,fill(t("Log {w} as my weight"),{w:fmtN(x.v)+" "+wUnit()}),{"data-chatsay":fill(t("I weigh {w}"),{w:x.v+" "+wUnit()})});
      return act(a,t("What can you answer?"),{"data-chatq":"help"});}
  return null;}
export {aSimple, onward, simpleOf, todayLine};
