/* Bunyan — the coach's suggested questions (WP-9). Plain data, apart from js/ui/views/chat.js
   so the Coach page can show its question chips without loading the chat: chat.js loads
   on demand (js/ui/chatload.js). Each is what the chip asks, as the person would ask it. */
import {usesFood, usesTrain} from "../engine/feat.js";
var ASK={
  today:"What do I train today?",weights:"How much should I lift?",eat:"What should I eat now?",
  plateau:"Why isn't my lift going up?",inbody:"What does my InBody say?",twice:"Can I train twice in a day?",warmplan:"Is my warm-up made for each session?",loadlog:"How are weights logged?",week:"How was my week?",busy:"This machine is taken",track:"How am I doing?",weight:"Is my weight on track?",protein:"How much protein do I need?",
  calories:"Why are my calories set like this?",sore:"I'm sore or tired",missed:"I'm short on time today",
  balance:"Is my program balanced?",strong:"How strong am I?",goal:"Should I change my goal?",
  plan:"Build me a new plan",water:"How much water should I drink?",steps:"How are my steps and cardio?",
  help:"What can you answer?",tomorrow:"What do I train tomorrow?",last:"How did my last workout go?",
  rest:"What's left to eat today?",swap:"Other foods with the same macros",
  weekfood:"Work out what's left in the week",logfood:"Just log it and move on",weektrain:"Work out the rest of the week",
  letgo:"Just move on",lowday:"Adjust today for a low day",facts:"What have I told you?"};
/* Which side of the app a question, or an answer, belongs to; not here: both. One turned off
   (js/engine/feat.js) is not suggested, and asked anyway, the coach says it is off
   (js/ui/answers/route-ask.js). */
var SIDE={food:"eat rest swap foodinfo shake water protein calories weekfood logfood foodday foodlog crave".split(" "),
  train:("today tomorrow weights sore missed balance strong plateau twice warmplan loadlog last weektrain letgo lowday tired lighter record technique day volume fit days avoid away "
    +"exadd exremove exswap exsuggest busy live phase zones kreps ksets krest kfreq kvolume ktempo kwarm kdur k1rm").split(" ")};
function sideOf(id){return SIDE.food.indexOf(id)>=0?"food":SIDE.train.indexOf(id)>=0?"train":null;}
function offSide(id){var s=sideOf(id);return s==="food"&&!usesFood()||s==="train"&&!usesTrain()?s:null;}
/* The suggestions that can be answered, made up to as many from the ones that always can. */
var MORE={food:["eat","protein","weight","calories","water","track"],train:["today","weights","strong","track","balance","weight"]};
function askable(ids){
  var ok=ids.filter(function(x){return !offSide(x);});if(ok.length===ids.length)return ids;
  MORE[usesTrain()?"train":"food"].forEach(function(x){if(ok.length<ids.length&&ok.indexOf(x)<0)ok.push(x);});return ok;}
/* A button that opens the side that is off, left out of an answer. */
function offAct(b){
  var a=b&&b.a||{},f=!usesFood()&&(a["data-tab"]==="food"||a["data-fplan"]||a["data-pgen"]||a["data-chatkcal"]),
    r=!usesTrain()&&(a["data-tab"]==="train"||a["data-csec"]==="train"||a["data-tplan"]||a["data-deload"]||a["data-actsheet"]||a["data-sheet"]==="recovery");
  return !!(f||r||a["data-chatq"]&&offSide(a["data-chatq"]));}
export {ASK, askable, offAct, offSide, sideOf};
