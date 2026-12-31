/* Bunyan — a serving as stored ("1 × can", "100 g"), said in the reader's language. */
import {t} from "../../i18n/dict.js";
function shownLabel(l){return String(l||"").replace(/^(\S+ × )(.+)$/,function(_,a,u){return a+t(u);}).replace(/^(\d+(?:\.\d+)?) (cups?|tbsp|tsp|olives|dates|fruits|figs)$/,function(_,n,u){return n+" "+t(u==="cups"?"cup":u);}).replace(/(\d) g$/,function(_,d){return d+" "+t("g");});}
export {shownLabel};
