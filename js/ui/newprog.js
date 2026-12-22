/* Bunyan — a new program (3.69; owner, 22 Dec: the reference's Create Program).
   One sheet: its name, how many days a week, and whether Bunyan fills it. Filled, it is
   built by the plan builder itself (engine/plan.js generatePlan) for that many days, with
   the person's goal, experience, time, equipment and limits; empty, each day waits with
   its own ways to fill it. Either way it opens in the builder, and nothing is trained
   from it until it is made active. V.sd: {n name, days}. */
import {t} from "../i18n/dict.js";
import {esc} from "../util.js";
import {hb} from "./haptic.js";
import {V} from "./view.js";
function vNewProg(){
  var d=V.sd||{},n=d.days||3;
  return '<div class="npg"><h2>'+esc(t("New program"))+'</h2>'
   +'<input id="np_n" class="nwx-name" type="text" maxlength="40" placeholder="'+esc(t("Give it a name"))+'" value="'+esc(d.n||"")+'" autocomplete="off" autocapitalize="words" enterkeyhint="done" aria-label="'+esc(t("Program name"))+'">'
   +'<h3 class="nwx-h">'+esc(t("Days a week"))+'</h3><div class="bcount-c npg-d" role="radiogroup" aria-label="'+esc(t("Days a week"))+'">'
   +[2,3,4,5,6].map(function(x){return '<button class="'+(x===n?'on':'')+'" role="radio" aria-checked="'+(x===n)+'" data-npdays="'+x+'"><span class="num">'+x+'</span></button>';}).join("")+'</div></div>'
   +hb('<div class="npg-a"><button class="btn" data-npgo="fill">'+esc(t("Fill it for me"))+'</button>'
   +'<p class="tiny">'+esc(t("Built for your goal, time and equipment. You can change anything."))+'</p>'
   +'<button class="btn g" data-npgo="empty">'+esc(t("Start empty"))+'</button></div>');}
export {vNewProg};
