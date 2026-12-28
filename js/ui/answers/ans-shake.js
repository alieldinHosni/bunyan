/* Bunyan — the coach's answer about a shake (4.94)
   "Suggest a protein shake", "how do I make one", "a shake for weight loss", "شيك للتضخيم": three that suit them, the
   first one's page (ui/howto.js) a tap away. "I had a protein shake" is a log. Before this they were read as a question
   about protein, about weight, or about shaking. */
import {kidneys, noCut} from "../../data/goals.js";
import {offerTo} from "../../engine/conditions.js";
import {allowed} from "../../engine/mealplan.js";
import {FOODDB, foodName, nutritionFor} from "../../engine/nutrition.js";
import {fold} from "../../coach/intent.js";
import {t} from "../../i18n/dict.js";
import {act, fill, l, n, p} from "./kit.js";
import {S} from "../../state.js";
import {fmtN} from "../../util.js";

var SAYS=/(^| )(protein |whey |bulking |cutting |mass |)(shakes?|smoothies?)( |$)|(^| )(ال|)(بروتين|تضخيم|تنشيف|تخسيس|واي) شيك( |$)|(^| )(ال|)شيك (ال|لل|ب|بال|)(بروتين|تضخيم|تنشيف|تخسيس|واي)/,
  /* Trembling, a milkshake, its figures, or whether it is good for them: answered elsewhere. */
  NOT=/the shakes|shaky|shaking|shakes? (it|my|me|off|when|during|hands?)|(hands?|legs?|arms?|body|muscles?) shakes?|milk ?shake|ميلك|calori|kcal|macro|how much|how many|protein in|سعر|كام|كم |(^| )(delete|remove|undo|swap|replace|بدل|امسح|شيل)( |$)/,
  HAD=/^(i (just |have |ve |already |)(had|drank|drunk|finished|took)|(just |)(had|drank)|شربت|خدت|اخدت|لسه شارب)( a| an| my| the| one|)( |$)/;
var COMMON=/^(protein|shake|with|and|whey|bulking|cutting|بروتين|تضخيم|تنشيف|شيك|لبن|milk)$/;
/* Whether what was said names this one's own words: "banana", "بالموز". */
function bare(w){return COMMON.test(w)?"":w.replace(/^(بال|ال|ب(?=.{4}))/,"");}
function names(f,q){
  var said=String(q||"").split(" ").map(bare);
  return (f.n+" "+(f.a||[]).join(" ")+" "+foodName(f)).toLowerCase().split(/[^a-z\u0600-\u06ff]+/).some(function(w){w=bare(fold(w));return w.length>2&&!COMMON.test(w)&&said.indexOf(w)>=0;});}
/* → null, {log:"what they had"} or {bulk, cut, w:[flavours]} */
function shakeAsk(q){
  var f=fold(q);if(!SAYS.test(f)||NOT.test(f))return null;
  var asks=/^(is|are|does|do|did|هل|should|need) /.test(f),good=/good|useful|healthy|worth|need|necessary|help|مفيد|كويس|لازم|محتاج|ضروري/.test(f);if(asks&&!good)return null;
  if(HAD.test(f)){var one=(FOODDB||[]).filter(function(x){return /^(pshake|bulk|gain|cut)_/.test(x.id)&&names(x,f);})[0];
    return {log:"log 1 "+(one&&!/ with /i.test(one.n)?one.n:"protein shake")};}
  return {good:good&&asks,bulk:/bulk|gain|mass|تضخيم|زياده|اتخن|ازود/.test(f),cut:/cut|los(e|ing|s)|slim|lean|تنشيف|تخسيس|اخس|انزل|دايت/.test(f),protein:/protein|whey|بروتين|واي/.test(f),q:" "+f+" "};}
function aShake(a,q,it){
  var k=it.sk||{},pr=S.prefs||{},who=S.profile||{},o=offerTo(pr,who);
  /* Asked for by name, powder is wanted; not where the kidneys say otherwise. */
  if(kidneys(who)){p(a,t("With kidney disease, how much protein you have is your doctor's or dietitian's decision, so I don't suggest protein shakes."));return act(a,t("Open Food"),{"data-tab":"food"});}
  if(k.protein)o=Object.assign({},o,{powder:true});
  var kind=function(f){return /^(bulk|gain)_/.test(f.id)?"bulk":/^cut_/.test(f.id)?"cut":"any";},want=k.bulk?"bulk":k.cut?noCut(who)?"any":"cut":who.goal==="gain"?"bulk":/^(lose|recomp)$/.test(who.goal)&&!noCut(who)?"cut":"any",
    likes=pr.likes||[],fits=function(o){return (FOODDB||[]).filter(function(f){return f.r&&/^(pshake|bulk|gain|cut|yogurt_shake)/.test(f.id)&&allowed(f,o);});},all=fits(o),pool=(all.length?all:fits(Object.assign({},o,{powder:true}))).map(function(f){
      var nu=nutritionFor(f,f.s[0][1]),named=names(f,k.q);
      return {f:f,nu:nu,s:(named?9:0)+(kind(f)===want?4:kind(f)==="any"?2:0)+(f.r.some(function(x){return likes.indexOf(x[0])>=0;})?1:0)+(want==="bulk"?nu.kcal/900:nu.p*4/Math.max(1,nu.kcal))};})
      .sort(function(x,y){return y.s-x.s;}).slice(0,3);
  if(!pool.length){p(a,t("I have no shake that keeps to what you leave out. Search for a drink in Food, or tell me what you have at home."));return act(a,t("Open Food"),{"data-tab":"food"});}
  var handy=t("A shake is a handy way to reach your protein, not a must: food does the same.");if(k.good)p(a,handy);
  p(a,t(want==="bulk"?"To gain, have one beside your meals, not in place of one:":want==="cut"?"These have a lot of protein for few calories:":"Any of these is a good one:"));
  l(a,pool.map(function(x){return foodName(x.f)+": "+fill(t("{n} kcal"),{n:fmtN(Math.round(x.nu.kcal/10)*10)})+" · "+fill(t("{n} g protein"),{n:Math.round(x.nu.p)});}));
  if(!all.length)n(a,t("These use protein powder."));
  if(!k.good)n(a,handy);
  act(a,fill(t("Make {x}"),{x:foodName(pool[0].f)}),{"data-makeit":pool[0].f.id});
  return act(a,fill(t("Log {m}"),{m:foodName(pool[0].f)}),{"data-chatsay":fill(t("log {n} {f}"),{n:1,f:foodName(pool[0].f)})});}
export {aShake, shakeAsk};
