/* Bunyan — dict
   t() and the Arabic dictionary's loader. The table itself is js/i18n/ar.js (WP-9): an
   English start never fetches it. loadArabic() brings it in; render() waits for it when
   the language is Arabic (js/ui/render.js), so no screen is ever drawn in English for an
   Arabic user. t() stays synchronous: until the table is in, a key is its own English. */
import {S} from "../state.js";

var AR={},arIn=false,arWait=null;
/* The whole Arabic exercise names (exwhole.js) come with it: nothing else needs them, but the exercise search. */
export var WHOLE={};var whole=null;
function loadWhole(){return whole=whole||import("./exwhole.js").then(function(m){WHOLE=m.WHOLE;});}
function loadArabic(){
  if(!arWait)arWait=Promise.all([import("./ar.js"),loadWhole()]).then(function(m){AR=m[0].AR;arIn=true;});
  return arWait;}
function arabicReady(){return arIn;}
function t(k){
  if(!S.prefs||S.prefs.lang!=="ar")return k;
  return AR[k]||k;}
/* A muscle's name. "Back" is also the back button, and they are different words in
   Arabic, so the muscle is kept under "Back " (with the space). */
function tm(m){return m==="Back"?t("Back "):t(m);}

/* A unit written after a figure ("12g", " kcal"): as written in English; in Arabic the
   word, after a space ("12 جم", "300 سعرة"). */
function tu(u){
  if(!S.prefs||S.prefs.lang!=="ar")return u;
  var k=String(u).trim();return " "+(AR[k]||k);}
/* A serving as a food and the log store it ("2 × large egg", "150 g", "1.5 cups"): its
   units and serving words said in Arabic. Display only: the log keeps the English. */
function tl(l){
  l=String(l==null?"":l);
  if(!S.prefs||S.prefs.lang!=="ar"||!l)return l;
  if(AR[l])return AR[l];
  var m=/^([\d.,]+½?|½)\s*×\s*(.+)$/.exec(l);if(m)return m[1]+" × "+(AR[m[2]]||m[2]);
  m=/^([\d.,]+½?)\s*(.+)$/.exec(l);if(m)return m[1]+" "+(AR[m[2]]||AR[m[2].replace(/s$/,"")]||m[2]);
  return l;}

export {arabicReady, loadArabic, loadWhole, t, tl, tm, tu};
