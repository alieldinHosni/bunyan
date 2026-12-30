/* Bunyan — trainer or trainee, and who guides the plan (5.32)
   Owner, 30 Dec: "the app should have two options, to be a trainer, be a trainee. If you are a trainer you could still use
   the app normally, but still have that extra part to track your trainee … The trainee could use the app with either the app
   coach, or the trainer guide; they still get some automation normally, but the options that contradict with the trainer job
   should be automatically turned off."

   S.prefs.trainer: 1 yes, 0 no; absent, yes for someone who already follows people. On the one who helps (S.helpers): dir,
   their changes go straight in; app, the trainee chose Bunyan's coach as the guide, so theirs wait for a yes. */
import {S} from "../state.js";
function isTrainer(){var p=S.prefs||{};return p.trainer!=null?!!p.trainer:(S.people||[]).length>0;}
/* The trainer whose plan it is, or null while Bunyan's own coach guides it. */
function ledBy(){return (S.helpers||[]).filter(function(h){return h.may&&h.dir&&!h.app&&!h.gone;})[0]||null;}

/* Someone trains them, whoever guides the plan today. */
function trainedBy(){return isTrainer()?null:ledBy()||(S.helpers||[]).filter(function(h){return h.may&&h.dir&&!h.gone;})[0]||null;}

/* The trainees' page, or the trainer's, is the last row on Profile; in the dock too for who wants it there (5.38, owner, 30 Dec:
   "I just want the flexibility from the settings to add the button to the dock or not … the default for both should be in the
   profile as usual"). Settings, App: S.prefs.teamdock. */
function hasTeam(){return isTrainer()||!!trainedBy();}
function teamInDock(){return !!(S.prefs||{}).teamdock&&hasTeam();}
/* Whoever has something there not seen yet; a message from who guides the plan is on the round button instead (js/ui/coachfab.js). */
function teamNews(){return (isTrainer()?S.people||[]:S.helpers||[]).filter(function(h){return h.wait||h.did&&!h.did.ok||h!==ledBy()&&(h.log||[]).some(function(y){return !y.m&&!y.n&&y.a>(h.rdTo||0);});})[0]||null;}

/* What changes the plan itself, by the name of the tap (js/ui/handlers): with a trainer, theirs to do. What a day needs stays:
   logging, swapping an exercise that is taken or hurts, a food for one like it, moving a day, the answers about health. */
var LOCK={adopt:1,bday:1,bdays:1,newsplit:1,sched:1,wdoffer:1,addday:1,renameday:1,delday:1,rmday:1,addex:1,editex:1,saveex:1,delex:1,rmex:1,delsplit:1,editsplit:1,renamesplit:1,ckdo:1,modo:1,puse:1,timport:1,tiuse:1,
  pgen:1,pimport:1,pfind:1,paddslot:1,rmslot:1,padd:1,pdrop:1,savegoals:1,usesug:1,fitmacros:1,pcfix:1,cofix:1,rplanadd:1,rplanmeals:1,welimport:1},
  /* The same, asked of the coach in words (js/ui/handlers/actions.js). */
  ACTS=/^plan\.(calories|goal|gear|days)$/;
function locked(D){
  if(!ledBy())return false;
  for(var k in D)if(LOCK[k]===1&&D[k]!==undefined)return true;
  /* A first assessment is theirs to answer, and what the trainer waits for. */
  if(D.setup!==undefined&&(S.profile||{}).assessedAt)return true;
  return D.deload==="start"||D.gendo!==undefined&&D.gendo!=="start"||D.sheet==="planschedule"||D.sheet==="planmore"||D.tgedit==="1"||D.tplan==="programs";}
export {ACTS, hasTeam, isTrainer, ledBy, locked, teamInDock, teamNews, trainedBy};
