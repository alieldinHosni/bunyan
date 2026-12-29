/* Bunyan — the account and the commitment board, on the server (server/worker.js).
   Owner, 17 Dec: sign-in with a passkey, and a board comparing how well people keep
   their own plans, in groups joined by a code and on a public board people choose.

   The app stays offline-first. Nothing here is needed to log, plan or read anything:
   only signing in and the board use the network, and the board's last answer is kept
   (per profile) so it still shows, with its time, when the phone is offline.

   What is sent: the display name the person typed, and the commitment summary
   (figures.js commitIn: this week's days done and planned, weeks kept, the last four
   weeks' share). Nothing else of the log ever leaves the phone.

   Per profile, under bunyan:cloud:<profile>: {token, user, groups, boards, sent}. Each
   profile on the phone signs in on its own, so one person's account never shows in
   another's profile. */
import {CLOUD} from "../data/cloud.js";
import {t} from "../i18n/dict.js";
import {CUR} from "../state.js";
import {rd, wr} from "../util.js";
import {commitNow} from "./stats.js";

function key(){return "bunyan:cloud:"+CUR;}
function acct(){return rd(key(),null)||{};}
function save(a){wr(key(),a);}
function forget(){try{localStorage.removeItem(key());}catch(e){}}
/* There is a server to talk to, and this browser can make passkeys. */
function cloudOn(){return !!CLOUD.url&&CLOUD.board!==false&&typeof window!=="undefined"&&!!window.PublicKeyCredential&&!!(navigator.credentials&&navigator.credentials.create);}
function signedIn(){return !!acct().token;}
function me(){return acct().user||null;}
function myGroups(){return acct().groups||[];}
function boardOf(k){return (acct().boards||{})[k]||null;}

/* ---- base64url, for the passkey's bytes ------------------------------------------ */
function b64u(buf){var b=new Uint8Array(buf),s="";for(var i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
function unb64u(str){var s=String(str).replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";
  var bin=atob(s),o=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)o[i]=bin.charCodeAt(i);return o.buffer;}

/* ---- the server ------------------------------------------------------------------- */
function Err(code){this.code=code;}
function api(method,path,body){
  var a=acct(),h={"Content-Type":"application/json"};
  if(a.token)h.Authorization="Bearer "+a.token;
  return fetch(CLOUD.url.replace(/\/+$/,"")+path,{method:method,headers:h,body:body?JSON.stringify(body):undefined,cache:"no-store"})
    .catch(function(){throw new Err("offline");})
    .then(function(res){return res.json().catch(function(){return {};}).then(function(o){
      if(res.ok)return o;
      /* The session ended (signed out elsewhere, deleted, expired): this phone signs out too. */
      if(res.status===401&&a.token&&path.indexOf("/auth/")!==0){var x=acct();delete x.token;save(x);}
      throw new Err(o.error||"server");});});}

/* A passkey ceremony refused or cancelled by the person is not an error to explain. */
function ceremony(p){return p.catch(function(e){
  throw new Err(e&&(e.name==="NotAllowedError"||e.name==="AbortError")?"cancelled":e&&e.name==="InvalidStateError"?"passkey_exists":"passkey_failed");});}
function signedInAs(r){var a=acct();a.token=r.token;a.user=r.user;save(a);
  return refresh().then(function(){return pushCommit(true).catch(function(){});}).then(function(){return r.user;});}

/* Make an account: a new passkey on this phone, under the name given. */
function signUp(name){
  return api("POST","/auth/register/start",{name:name}).then(function(s){
    var pk=s.publicKey;
    pk.challenge=unb64u(pk.challenge);pk.user.id=unb64u(pk.user.id);
    return ceremony(navigator.credentials.create({publicKey:pk})).then(function(c){
      return api("POST","/auth/register/finish",{challengeId:s.challengeId,credential:{id:c.id,rawId:b64u(c.rawId),type:c.type,
        response:{clientDataJSON:b64u(c.response.clientDataJSON),attestationObject:b64u(c.response.attestationObject)}}});});})
    .then(signedInAs);}
/* Sign in with a passkey this phone (or the person's other devices, through their
   password manager) already holds. */
function signIn(){
  return api("POST","/auth/login/start").then(function(s){
    var pk=s.publicKey;pk.challenge=unb64u(pk.challenge);
    return ceremony(navigator.credentials.get({publicKey:pk})).then(function(c){
      return api("POST","/auth/login/finish",{challengeId:s.challengeId,credential:{id:c.id,rawId:b64u(c.rawId),type:c.type,
        response:{clientDataJSON:b64u(c.response.clientDataJSON),authenticatorData:b64u(c.response.authenticatorData),
          signature:b64u(c.response.signature),userHandle:c.response.userHandle?b64u(c.response.userHandle):null}}});});})
    .then(signedInAs);}
/* Signed out on this phone whatever the server says: being offline must not keep
   someone signed in who asked to leave. */
function signOut(){var p=signedIn()?api("POST","/auth/logout").catch(function(){}):Promise.resolve();return p.then(forget);}
function deleteAccount(){return api("DELETE","/me").then(forget);}

function refresh(){return api("GET","/me").then(function(r){var a=acct();a.user=r.user;a.groups=r.groups;save(a);return r;});}
function setName(n){return api("PATCH","/me",{name:n}).then(function(r){var a=acct();a.user=r.user;a.groups=r.groups;save(a);});}
function setPublic(on){return api("PATCH","/me",{public:!!on}).then(function(r){var a=acct();a.user=r.user;save(a);});}
function createGroup(n){return api("POST","/groups",{name:n}).then(function(r){return refresh().then(function(){return r.group;});});}
function joinGroup(code){return api("POST","/groups/join",{code:code}).then(function(r){return refresh().then(function(){return r;});});}
function leaveGroup(id){return api("DELETE","/groups/"+encodeURIComponent(id)+"/me").then(function(){
  var a=acct();if(a.boards)delete a.boards[id];save(a);return refresh();});}

/* A board: "public", or a group's id. Kept with the time it was read. */
function loadBoard(k){
  return api("GET","/board"+(k==="public"?"":"?group="+encodeURIComponent(k))).then(function(r){
    var a=acct();a.boards=a.boards||{};a.boards[k]=Object.assign({at:Date.now()},r);save(a);return a.boards[k];});}

/* The summary, sent when it has changed, or every six hours at most when it has not
   (so the server knows it is current). */
var SENT_EVERY=6*3600e3;
function pushCommit(force){
  if(!cloudOn()||!signedIn())return Promise.resolve(false);
  var c=commitNow(),js=JSON.stringify(c),a=acct();
  if(!force&&a.sent&&a.sent.js===js&&Date.now()-a.sent.at<SENT_EVERY)return Promise.resolve(false);
  return api("PUT","/me/commit",c).then(function(){var x=acct();x.sent={js:js,at:Date.now()};save(x);return true;});}

/* The server's refusal, in the person's words. */
var WORDS={offline:"You are offline. Try again when you have a connection.",
  cancelled:"",
  passkey_exists:"This phone already has a Bunyan passkey. Sign in with it instead.",
  passkey_failed:"This browser could not make or use a passkey.",
  passkey_bad:"That passkey could not be checked. Try again.",
  passkey_unknown:"That passkey has no account. It may have been deleted.",
  name_empty:"Enter a name first.",name_long:"Names are 24 characters at most.",
  code_unknown:"No group has that code. Check it with whoever sent it.",
  group_full:"That group is full.",too_many_groups:"You are in as many groups as one account can be.",
  signed_out:"You were signed out. Sign in again.",
  not_member:"You are not in that group any more."};
function cloudError(e){var c=e&&e.code||"server";return WORDS[c]===""?"":t(WORDS[c]||"Something went wrong on the server. Try again later.");}

export {acct, boardOf, cloudError, cloudOn, createGroup, deleteAccount, joinGroup, leaveGroup, loadBoard, me, myGroups,
  pushCommit, refresh, setName, setPublic, signedIn, signIn, signOut, signUp};
