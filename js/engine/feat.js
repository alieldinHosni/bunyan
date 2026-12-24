/* Bunyan — which features are on, one answer for the whole app (owner, 25 Nov: "the
   settings synchronized everywhere in the app").
   Outside Simple mode a feature follows its own setting (warm-up, cool-down, training
   blocks) or is simply on (the next weight worked out, the question before a workout).
   In Simple mode (S.prefs.simple) each is off, unless turned on for Simple mode in
   Settings (S.prefs.simpleOn[k]): the person's own settings are left as they were and
   come back when Simple mode is turned off. Pure: reads S, changes nothing. */
import {S} from "../state.js";
/* the features Simple mode turns off that a person can turn back on in it, and each
   one's own setting outside it */
var FEATS={
  warm:function(p){return !p.nowarm;},
  cool:function(p){return !p.nocool;},
  blocks:function(p){return !p.noblocks;},
  suggest:function(){return true;},
  ready:function(){return true;},
  /* Coach (its tab, its floating button, Ask Coach) and Progress: always there outside
     Simple mode; in it, each can be turned back on alone (owner, 25 Nov road map). */
  coach:function(){return true;},
  progress:function(){return true;}};
function featOn(k){
  var p=S.prefs||{};
  if(!Object.prototype.hasOwnProperty.call(FEATS,k))return true;
  if(!p.simple)return FEATS[k](p);
  return !!(p.simpleOn&&p.simpleOn[k]);}
/* What the person uses Bunyan for (3.92; owner, 24 Dec: "for either just a logging workout
   only, or nutrition only"): S.prefs.use is "train" (training only) or "food" (food only);
   absent, both, as everyone had it before. One answer for the whole app: the dock's tabs,
   what the head says, the coach, the settings, the assessment. Turning a side off deletes
   nothing: what was logged is there when it is turned on again. Body weight, steps and the
   health questions belong to both. */
function useOf(){var u=(S.prefs||{}).use;return u==="train"||u==="food"?u:"both";}
function usesTrain(){return useOf()!=="food";}
function usesFood(){return useOf()!=="train";}
/* The dock's tabs that are on, and the one the app opens on. */
function tabOn(id){return id==="train"?usesTrain():id==="food"?usesFood():id==="coach"||id==="progress"?featOn(id):true;}
function homeTab(){return usesTrain()?"train":"food";}
/* Progress's views: with training off, eating and the body are the whole of it. */
function progTabs(){return usesTrain()?["overview","strength","body","habits"]:["habits","body"];}
export {FEATS, featOn, homeTab, progTabs, tabOn, useOf, usesFood, usesTrain};
