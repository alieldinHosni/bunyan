/* Bunyan — the automatic backup's switch, its code and the way back (5.16; js/engine/backup.js does the work).
   Shown only where there is a server for it (data/cloud.js url). */
import {autoOn, autoSave, autoState, canAuto, fetchBack, goOn, keptCode, saveNow, showCode, turnOff, turnOn} from "../engine/backup.js";
import {checkBackup} from "../schema.js";
import {S} from "../state.js";
import {t} from "../i18n/dict.js";
import {esc} from "../util.js";
import {ACT, askConfirm, closeSheet, openSheet, val} from "./actions.js";
import {shareText} from "./handlers/common.js";
import {key} from "./handlers/registry.js";
import {render} from "./render.js";
import {toast} from "./view.js";

/* How it stands, in a line. */
function said(){
  var s=autoState();
  if(s.clash)return t("Paused: another phone saved to it.");
  if(s.err==="offline")return t("Waiting for a connection.");
  if(s.err)return t("It could not save. It tries again by itself.");
  if(!s.at)return t("Saving the first copy…");
  var m=Math.floor((Date.now()-s.at)/6e4);
  return m<60?t("Saved just now."):m<1440?t("Saved today."):t("Saved {n} days ago.").replace("{n}",Math.floor(m/1440));}
/* The rows on Backup and reset. row: settings.js sw, nav and group. */
function autoRows(row){
  if(!canAuto())return "";
  var on=autoOn(),s=autoState();
  return row.group("",row.sw('data-bkauto="1"',t("Automatic backup"),on?said():t("Kept online, locked with your code"),on)
    +(on?row.nav('data-sheet="bkcode"',t("My backup code"),s.kept?"":t("Save it now: you need it on a new phone."),"","lock"):"")
    +(s.clash?row.nav('data-bkmine="1"',t("Keep this phone's log"),"","","archive")+row.nav('data-import="1"',t("Bring back the other one"),"","","restore"):""));}
function codeSheet(){
  var c=autoState().code;if(!c)return '<h2>'+esc(t("My backup code"))+'</h2>';
  return '<h2>'+esc(t("My backup code"))+'</h2><p class="tiny">'+esc(t("Keep it somewhere outside this phone. On a new phone it brings everything back."))+'</p>'
   +'<div class="bk-card"><p class="bk-code num" dir="ltr">'+showCode(c)+'</p>'
   +'<p class="sg-f">'+esc(t("Nobody else can open your backup, not even us. If you lose this phone and the code, it cannot be brought back."))+'</p></div>'
   +'<button class="btn" data-bkkeep="share">'+esc(t("Save my code"))+'</button>'
   +'<button class="btn g" data-bkkeep="done">'+esc(t("I wrote it down"))+'</button>';}
/* On the Restore sheet, first: the code is the usual way back. */
function codeField(){
  if(!canAuto())return "";
  return '<div><label class="sg-h" for="rscode">'+esc(t("Backup code"))+'</label><input id="rscode" class="dlg-in num" dir="ltr" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></div>'
   +'<button class="btn" data-bkback="1">'+esc(t("Bring everything back"))+'</button>'
   +'<p class="tiny bk-or">'+esc(t("Or use a backup file:"))+'</p>';}
var WHY={code:"That code is not right. Check each letter and figure.",not_found:"There is no backup for that code.",offline:"No connection. Try again when you are online.",
  damaged:"This backup is damaged and can't be restored.",newer:"This backup is from a newer version of Bunyan. Update the app, then restore it.",server:"Something went wrong. Try again in a minute."};
function sayWhy(c){toast(t(WHY[c]||WHY.server));}

function register(){
  key("bkauto",function(){
    if(!autoOn()){turnOn();openSheet("bkcode");saveNow(true).then(function(){render();},function(){render();});return;}
    askConfirm({title:t("Turn off automatic backup?"),icon:"trash",danger:true,body:t("The copy online is deleted. Your log stays on this phone."),cta:t("Turn off"),act:"bkoff"});return;});
  ACT.bkoff=function(){
    turnOff().then(function(){toast(t("Off. The copy online is deleted."));},function(){toast(t("Off. The copy online could not be deleted now: there is no connection."));});
    openSheet("set_data");};
  key("bkkeep",function(D){
    if(D.bkkeep==="share"){var c=showCode(autoState().code),done=function(){keptCode();render();};
      shareText(t("My Bunyan backup code")+": "+c,done);return;}
    keptCode();openSheet("set_data");return;});
  key("bkmine",function(){saveNow(true,true).then(function(){render();toast(t("Backup saved."));},function(e){render();sayWhy(e.code);});return;});
  /* Back: fetched and opened here, said what is in it, and only then put in place. */
  key("bkback",function(D,el){
    var code=val("rscode");if(el)el.disabled=true;
    fetchBack(code).then(function(r){
      var ck=checkBackup(r.o);if(!ck||!ck.ok){sayWhy(ck&&ck.why==="newer"?"newer":"damaged");return;}
      if(!S.onboarded){ACT.bkin("",r);return;}
      askConfirm({title:t("Replace everything with this backup?"),icon:"leave",danger:true,
        body:ck.sessions+" "+t("workouts")+", "+ck.days+" "+t("food days")+". "+t("Everything currently on this profile is replaced."),cta:t("Restore"),act:"bkin",data:r,hard:true});
    },function(e){sayWhy(e&&e.code);}).then(function(){if(el&&el.isConnected)el.disabled=false;});return;});
  ACT.bkin=function(_,r){closeSheet();ACT.restore(_,r.o);goOn(r);};}

export {autoRows, autoSave, codeField, codeSheet, register};
