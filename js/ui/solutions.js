/* Bunyan — the coach's tried fixes, drawn (3.80)
   Each is a row: what to change, what it gives (each short muscle's sets, before and
   after), the least it asks of the person first and marked. Used on the coach's card and on
   the assessment's plan. attr(o): the button's own attributes. */
import {t} from "../i18n/dict.js";
import {optionGives, optionSays} from "../engine/solve.js";
import {esc} from "../util.js";

function nums(s){return esc(s).replace(/&#?\w+;|[\d.]*\d( → [\d.]*\d)?/g,function(m){return m.charAt(0)==="&"?m:'<span class="num" dir="ltr">'+m+'</span>';});}
/* head: another heading; an option may bring its own words (say, give). */
function solutions(list,attr,head,plain){
  return '<div class="solv" data-k="solv"><p class="solv-h">'+esc(head||t(list.length>1?"What I tried, and what works":"What I tried, and what works best"))+'</p>'
   +list.map(function(o,i){
      return '<button class="solv-r'+(i||plain?'':' on')+'" data-k="so:'+esc(o.id)+'" '+attr(o)+'><span class="solv-t"><b>'+nums(o.say||optionSays(o))+'</b>'+(plain?'':'<small>'+nums(o.give||optionGives(o))+'</small>')+'</span>'
       +(i||plain?'':'<em class="asrec">'+esc(t("Recommended"))+'</em>')+'<span class="ico ico-chev" aria-hidden="true"></span></button>';}).join("")+'</div>';}

export {solutions};
