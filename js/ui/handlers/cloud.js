/* Bunyan — taps on the account and the commitment board (js/ui/cloudsheets.js).
   Every server call ends in render(): the open sheet is patched, not rebuilt. A passkey
   the person cancels is quiet (cloudError gives no words for it); anything else is said
   on the sheet, where they are looking, not in a toast that leaves. */
import {boardOf, cloudError, createGroup, deleteAccount, joinGroup, leaveGroup, loadBoard, me, myGroups, pushCommit, refresh,
  setName, setPublic, signIn, signOut, signUp} from "../../engine/cloud.js";
import {t} from "../../i18n/dict.js";
import {ACT, askConfirm, askText, openSheet, val} from "../actions.js";
import {boardKey} from "../cloudsheets.js";
import {render} from "../render.js";
import {toast, V} from "../view.js";
import {key} from "./registry.js";

function oops(e){V.cbbusy=false;V.cberr=cloudError(e);render();}
/* The board on show, read again: figures first, so the person's own row is current. */
function load(k){
  V.cbk=k;V.cberr="";V.cbload=k;render();
  return pushCommit().catch(function(){}).then(function(){return loadBoard(k);})
    .then(function(){if(V.cbload===k)V.cbload=null;render();},function(e){V.cbload=null;oops(e);});}
function openBoard(){
  V.cberr="";openSheet("board");
  refresh().catch(function(){}).then(function(){load(boardKey());});}

function register(){
  key("cboard",function(){openBoard();return;});
  key("cbk",function(D){if(D.cbk!==boardKey()||!boardOf(D.cbk))load(D.cbk);return;});
  key("cbsignup",function(){
    var n=val("cbname").trim();V.cbname=n;
    if(!n){V.cberr=t("Enter a name first.");render();return;}
    V.cbbusy=true;V.cberr="";render();
    signUp(n).then(function(){V.cbbusy=false;V.cbname="";toast(t("Signed in. Welcome to the board."));openBoard();},oops);
    return;});
  key("cbsignin",function(){
    V.cbname=val("cbname");V.cbbusy=true;V.cberr="";render();
    signIn().then(function(u){V.cbbusy=false;toast(t("Signed in as {n}.").replace("{n}",u.name));openBoard();},oops);
    return;});
  key("cbrename",function(){askText({title:t("Your name on the board"),value:(me()||{}).name||"",cta:t("Save"),act:"cbrename"});return;});
  ACT.cbrename=function(v){var n=String(v||"").trim();if(!n)return;
    openSheet("account");setName(n).then(function(){V.cberr="";render();},oops);};
  key("cbpublic",function(D){
    var on=D.cbpublic==="1";
    setPublic(on).then(function(){V.cberr="";render();if(V.sheet==="board")load("public");},oops);
    return;});
  key("cbout",function(){signOut().then(function(){V.cberr="";V.cbk=null;render();toast(t("Signed out on this phone."));});return;});
  key("cbdelete",function(){askConfirm({title:t("Delete your account?"),
    body:t("Your name, your groups and your figures are removed from the server for good. Your log on this phone is not touched."),
    cta:t("Delete account"),icon:"trash",act:"cbdelete"});return;});
  ACT.cbdelete=function(){
    openSheet("account");
    deleteAccount().then(function(){V.cberr="";V.cbk=null;render();toast(t("Account deleted."));},oops);};
  key("cbnew",function(){askText({title:t("New group"),body:t("A name the people you invite will recognise."),ph:t("Gym friends"),cta:t("Create"),act:"cbnew"});return;});
  ACT.cbnew=function(v){var n=String(v||"").trim();if(!n)return;
    openSheet("board");
    createGroup(n).then(function(g){load(g.id);},oops);};
  key("cbjoin",function(){askText({title:t("Join a group"),body:t("Enter the code you were sent."),ph:"ABCD-2345",cta:t("Join"),act:"cbjoin"});return;});
  ACT.cbjoin=function(v){if(!String(v||"").trim())return;
    openSheet("board");
    joinGroup(v).then(function(r){toast(r.already?t("You are already in {g}.").replace("{g}",r.group.name):t("You joined {g}.").replace("{g}",r.group.name));load(r.group.id);},oops);};
  key("cbshare",function(D){sendInvite(D.cbshare);return;});
  key("cbleave",function(D){askConfirm({title:t("Leave this group?"),body:t("You can join again later with its code."),cta:t("Leave"),act:"cbleave",data:{id:D.cbleave}});return;});
  ACT.cbleave=function(_,d){
    openSheet("board");
    leaveGroup(d.id).then(function(){V.cbk=null;load(boardKey());},oops);};
}
/* The invite as a message: the share sheet where there is one, else the clipboard. */
function sendInvite(id){
  var g=myGroups().filter(function(x){return x.id===id;})[0];if(!g)return;
  var code=g.code.slice(0,4)+"-"+g.code.slice(4);
  var msg=t("Join my group \u201c{g}\u201d on Bunyan's commitment board. Code: {c}").replace("{g}",g.name).replace("{c}",code);
  if(navigator.share){navigator.share({text:msg}).catch(function(){});return;}
  var ok=function(){toast(t("Invite copied. Paste it in a message."));};
  try{navigator.clipboard.writeText(msg).then(ok,function(){toast(code);});}catch(e){toast(code);}}
export {register};
