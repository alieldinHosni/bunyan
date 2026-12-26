/* Bunyan — a serving as stored ("1 × can", "100 g"), said in the reader's language. */
import {t} from "../../i18n/dict.js";
function shownLabel(l){return String(l||"").replace(/^(\S+ × )(.+)$/,function(_,a,u){return a+t(u);}).replace(/(\d) g$/,function(_,d){return d+" "+t("g");});}
export {shownLabel};
