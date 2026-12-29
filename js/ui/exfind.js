/* Bunyan — the exercise search on the screens (5.21): the library page, the sheet that adds or swaps one, the
   assessment and the chat all ask here. The search itself (js/engine/exsearch.js) comes with the famous names a
   moment after the start; until it is in, the plain one answers (engine/exmatch.js found). */
import {alsoNames, EXDB, LIB, setAlso} from "../data/exercises.js";
import {exArabic, exName} from "../i18n/exnames.js";
import {loadWhole} from "../i18n/dict.js";
import {found, nameFit} from "../engine/exmatch.js";

var X=null,P=null,O={key:"ar",ar:exArabic};
function load(){return P=P||Promise.all([import("../engine/exsearch.js"),import("../data/exalso.js"),loadWhole()]).then(function(m){
  if(!Object.keys(alsoNames()).length)setAlso(m[1].ALSO);X=m[0];ready();}).catch(function(){P=null;});}
/* Its index is made in short slices, so nothing on the screen waits for it. */
function ready(){if(!X||!EXDB)return;(function go(){if(!X.warm(O,5))setTimeout(go,24);})();}
/* → {list, by, near, score}: js/engine/exsearch.js. mine(name) → how much it is this person's, 0 to 3. hay(l): what
   the plain one reads. */
function findEx(q,o){
  o=o||{};
  if(X&&EXDB)return X.searchEx(q,{key:O.key,ar:O.ar,mine:o.mine});
  load();
  return {list:LIB.filter(function(l){return found(q,o.hay?o.hay(l):l[0]+" "+exName(l[0]));}).map(function(l,i){return [l,nameFit(q,l[0],exName(l[0])),i];})
    .sort(function(a,b){return b[1]-a[1]||a[2]-b[2];}).map(function(x){return x[0];}),by:{},near:false,score:null};}
/* The other name it was found by, when the card does not say it already: "donkey kick" under Glute Kickback. */
function foundBy(R,n){
  var a=R&&R.by&&R.by[n];if(!a)return "";
  var bare=function(s){return String(s).toLowerCase().replace(/[^a-z\u0621-\u064a]/g,"").replace(/s$/,"");},h=bare(exName(n)),b=bare(a);
  return !b||h.indexOf(b)>=0?"":a;}
if(typeof window!=="undefined")setTimeout(load,2600);
function finderIn(){return !!X;}
export {finderIn, findEx, foundBy, load as loadFinder};
