/* Bunyan — a plan a trainer looks after, on the trainee's phone (5.32, js/engine/role.js)
   What would change it is not offered (index.html body.led); where a tap still asks for it, this says whose it is and how to
   ask them, and nothing changes. */
import {t} from "../i18n/dict.js";
import {S, saveDB} from "../state.js";
import {esc} from "../util.js";
import {ledBy, locked} from "../engine/role.js";
import {glyph} from "./glyphs.js";
import {SHEETS, toast, V} from "./view.js";
import {render} from "./render.js";
import {closeSheet, openSheet} from "./actions.js";
import {guard, key} from "./handlers/registry.js";
function nm(h){return h.to||t("Your trainer");}
/* At the head of My program and of the meal plan. */
function ledNote(){
  var h=ledBy();if(!h)return "";
  return '<button class="tm-nw led-n" data-k="led" data-team="chat:'+esc(h.id)+'"><span class="gtile">'+glyph("people")+'</span><span class="srow-t"><span class="srow-n">'+esc(t("{x} looks after your plan").replace("{x}",nm(h)))+'</span><span class="srow-s">'+esc(t("Ask for a change"))+'</span></span><span class="ico ico-chev" aria-hidden="true"></span></button>';}
SHEETS.led=function(){
  var h=ledBy();if(!h)return "";
  return '<h2>'+esc(t("{x} looks after your plan").replace("{x}",nm(h)))+'</h2><p class="tm-n">'+esc(t("Ask for the change, and it comes to your phone. You can still swap an exercise that is taken or hurts, and a food for one like it."))+'</p>'
    +'<button class="btn" data-team="chat:'+esc(h.id)+'">'+esc(t("Write to {x}").replace("{x}",nm(h)))+'</button><button class="tlink fs-alt" data-guide="'+esc(h.id)+'|app">'+esc(t("Let Bunyan's coach guide me instead"))+'</button>';};
function toGuide(id,app){
  var h=(S.helpers||[]).filter(function(x){return x.id===id;})[0];if(!h)return;
  if(app)h.app=1;else{delete h.app;h.dir=1;h.may=true;}
  saveDB();if(V.sheet)closeSheet();render();toast(t(app?"Bunyan's coach guides your plan. What {x} changes waits for your yes.":"{x} guides your plan now.").replace("{x}",nm(h)));}
function register(){
  /* The plan of every day, not today's: a food added, changed or taken out there changes the plan. */
  var inPlan=function(D){return V.tab==="food"&&V.fplan==="plan"&&V.pslot&&!!ledBy()&&["addfood","pstep","pinst","pskip","dropitem"].some(function(k){return D[k]!==undefined;});};
  guard(function(D){if(!locked(D)&&!inPlan(D))return false;openSheet("led",{});return true;});
  key("guide",function(D){var a=D.guide.split("|");toGuide(a[0],a[1]==="app");return;});}
export {ledNote, register};
