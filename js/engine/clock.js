/* Bunyan — the time a session has (4.74)
   The assessment asks "How long is each session?" and says "Warm-up included." It did not hold:
   the lifting was never given less than 25 minutes, and then five more, with the warm-up on
   top, so 30 minutes came to 35–38 and twenty was the same workout as thirty (owner, 27 Dec).
   One place says what is left for lifting, for the builder, the trimming, the balance, the
   phases and the days moved after a miss, and it is a ceiling, not a target to go past.

   The warm-up's own minutes are the warm-up engine's (js/engine/warmup.js): a short one of
   about five where there are thirty or less, about eight otherwise, and three more from 65 or
   with a heart to look after. */
import {num} from "../util.js";

function carefulStart(p){
  var h=p.health||[],c=p.conds||[];
  return num(p.age)>=65||["heart","chest","dizzy"].some(function(k){return h.indexOf(k)>=0;})||c.some(function(x){return /hypertension|heart/.test(typeof x==="string"?x:(x&&x.id)||"");});}
/* Minutes of warm-up inside a session of this length, for this person. */
function warmMins(p){var m=num(p.mins)||60;return (m<=30?5:8)+(carefulStart(p)?3:0);}
/* Minutes left for the lifting. Never under twelve: less than that is not a workout. */
function liftMins(p){return Math.max(12,(num(p.mins)||60)-warmMins(p));}
export {liftMins, warmMins};
