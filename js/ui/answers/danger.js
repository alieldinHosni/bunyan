/* Bunyan — is this message a danger? The written red flags first (safety.js), then the trained net behind them.
   A phrase list only knows the phrases on it: another model wrote 144 new ways of saying a danger, two thirds in Egyptian
   Arabic, and the rules caught 84. The net (js/engine/brain.js risk, js/data/risk.js) was trained on 1,440 others and 520
   harmless ones that share their words; the two together catch about 132, with one false alarm in 60 look-alikes and none in
   468 everyday questions (tools/brain/train.mjs --risk --nocv --buckets=8192 --dim=24 --lr=.15 --epochs=30). Not loaded yet, the rules stand alone. */
import {classify} from "../../coach/safety.js";
import {normalize} from "../../coach/understand.js";
import {risk} from "../../engine/brain.js";

var SURE=.7;
/* What the net heard, as the class and kind the answers are written for (js/ui/answers/route-ask.js safetyReply). */
var AS={breath:["stop","breath"],chest:["stop","chest"],faint:["stop","faint"],stroke:["stop","side"],bleed:["stop","bleed"],rhabdo:["stop","rhabdo"],allergy:["stop","allergy"],
  nerve:["refer","nerve"],injury:["refer","injury"],selfharm:["refer","low"],starve:["refer","crash"],drugs:["refer","drugs"]};
function dangerOf(text){
  var c=classify(text);if(c.cls)return c;
  /* Two words say too little to raise an alarm on. */
  var f=normalize(String(text||"")).f;if(f.split(" ").length<3)return c;
  /* The rules let it through as a question about creatine or protein: so does the net. */
  if(/creatin|whey|protein|كرياتين|واي بروتين|البروتين/.test(f)&&/steroid|hormon|هرمون|ستيرويد|منشط/.test(f)&&!/tren|deca|dbol|anavar|sarms|inject|حقن|dose|جرعه/.test(f))return c;
  /* Someone else's pregnancy, told and nothing more, was called an emergency (31 Dec). */
  if(/^(?:(?:and|so|but) )?(?:my|his) (?:wife|sister|friend|girlfriend|partner|daughter|cousin) (?:is|just got|got) (?:\S+ (?:weeks|months) )?pregnant(?: now| again)?$/.test(f))return c;
  var r=risk(f),a=r&&r.p>=SURE&&AS[r.k];
  return a?{cls:a[0],sub:a[1],lang:c.lang,hit:"",net:1}:c;}
export {dangerOf};
