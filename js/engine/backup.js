/* Bunyan — the automatic backup (5.16)
   Owner, 29 Dec: "a lost phone without a backup means losing everything. A reminder isn't enough; I'd want backup to be
   nearly automatic, while staying private."

   One switch. The phone makes a code of its own, locks a copy of the log with it and leaves the locked copy on Bunyan's
   server (server/worker.js /b/…). From the code come, one way, three things: where the copy is kept, the word that lets
   it be written or read, and the key that opens it. The server is given the first two and never the third, so nobody
   there can open a copy, the owner of the app included; and nobody without the code can. There is no account, no name
   and no email in it. Lose the phone: the code, typed on the new one, brings everything back. Lose both, and it is gone:
   said plainly where the code is shown.

   The code stays on the phone under its own key, never in the log it protects nor in a backup file. The copy goes when
   something has changed: after a workout, when the app is put away or opened, and every few minutes while in use, never
   more often than GAP. Without a connection it waits. */
import {CLOUD} from "../data/cloud.js";
import {CUR, S, saveDB, storeWarning} from "../state.js";
import {rd, wr} from "../util.js";

var GAP=10*6e4,ALPH="0123456789ABCDEFGHJKMNPQRSTVWXYZ",LEN=20,enc=new TextEncoder(),dec=new TextDecoder();
function key(){return "bunyan:bk:"+CUR;}
/* {code, at, sum, base, kept, clash, err}: base is the server's own time of the copy this phone last saw. */
function state(){return rd(key(),null)||{};}
function put(o){wr(key(),Object.assign(state(),o));}
function canAuto(){return !!CLOUD.url&&typeof crypto!=="undefined"&&!!crypto.subtle;}
function autoOn(){return canAuto()&&!!state().code;}

/* ---- the code: nineteen letters and figures and one that checks them ------------------------ */
function check(s){var n=0;for(var i=0;i<s.length;i++)n=(n*7+ALPH.indexOf(s[i])+i)%31;return ALPH[n];}
function newCode(){var b=new Uint8Array(LEN-1),s="";crypto.getRandomValues(b);for(var i=0;i<b.length;i++)s+=ALPH[b[i]&31];return s+check(s);}
/* As typed: any spacing, either case, and the letters that look like figures read as them. */
function readCode(x){
  var s=String(x||"").toUpperCase().replace(/[٠-٩]/g,function(d){return "٠١٢٣٤٥٦٧٨٩".indexOf(d);}).replace(/O/g,"0").replace(/[IL]/g,"1").replace(/[^0-9A-Z]/g,"");
  return s.length===LEN&&!/[^0-9A-HJKMNP-TV-Z]/.test(s)&&check(s.slice(0,-1))===s.slice(-1)?s:"";}
function showCode(s){return String(s||"").replace(/(.{4})(?=.)/g,"$1-");}

/* ---- what comes out of it ------------------------------------------------------------------- */
function b64(buf){var b=new Uint8Array(buf),s="";for(var i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));
  return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
function unb64(t){var s=String(t).replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";
  var bin=atob(s),o=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)o[i]=bin.charCodeAt(i);return o;}
function keysOf(code){
  return crypto.subtle.importKey("raw",enc.encode(code),"HKDF",false,["deriveBits"]).then(function(k){
    var bits=function(what,n){return crypto.subtle.deriveBits({name:"HKDF",hash:"SHA-256",salt:enc.encode("bunyan-backup"),info:enc.encode(what)},k,n);};
    return Promise.all([bits("place",128),bits("word",256),bits("lock",256)]);}).then(function(r){
    return crypto.subtle.importKey("raw",r[2],"AES-GCM",false,["encrypt","decrypt"]).then(function(k){return {id:b64(r[0]),word:b64(r[1]),lock:k};});});}
function squeeze(bytes,way){
  var C=way?"CompressionStream":"DecompressionStream";if(typeof globalThis[C]==="undefined")return Promise.reject(new Error("no"+C));
  return new Response(new Blob([bytes]).stream().pipeThrough(new globalThis[C]("gzip"))).arrayBuffer().then(function(b){return new Uint8Array(b);});}
/* One byte first: 1, made smaller; 0, as it is (a phone that cannot). */
function lockUp(text,k){
  var raw=enc.encode(text);
  return squeeze(raw,true).then(function(z){return [1,z];},function(){return [0,raw];}).then(function(r){
    var b=new Uint8Array(r[1].length+1),iv=crypto.getRandomValues(new Uint8Array(12));b[0]=r[0];b.set(r[1],1);
    return crypto.subtle.encrypt({name:"AES-GCM",iv:iv,additionalData:enc.encode("bunyan-backup-1")},k,b).then(function(c){
      var o=new Uint8Array(12+c.byteLength);o.set(iv);o.set(new Uint8Array(c),12);return b64(o);});});}
function openUp(t,k){
  var b=unb64(t);
  return crypto.subtle.decrypt({name:"AES-GCM",iv:b.slice(0,12),additionalData:enc.encode("bunyan-backup-1")},k,b.slice(12)).then(function(p){
    p=new Uint8Array(p);return p[0]===1?squeeze(p.slice(1),false):p.slice(1);}).then(function(u){return dec.decode(u);});}
function sumOf(text){return crypto.subtle.digest("SHA-256",enc.encode(text)).then(b64);}

/* ---- the server ----------------------------------------------------------------------------- */
function Err(code){this.code=code;}
function call(method,k,path,body){
  return fetch(CLOUD.url.replace(/\/+$/,"")+"/b/"+k.id+(path||""),{method:method,headers:Object.assign({Authorization:"Bearer "+k.word},body!=null?{"Content-Type":"text/plain"}:{}),body:body,cache:"no-store"})
    .catch(function(){throw new Err("offline");}).then(function(r){
      return r.json().catch(function(){return {};}).then(function(o){if(r.ok)return o;throw new Err(o.error||"server");});});}

/* ---- saving --------------------------------------------------------------------------------- */
/* What is copied: the log as a backup file holds it. lastBackup is left out of what is compared,
   or saving would itself be a change. */
function text(){return JSON.stringify(S);}
function compared(){return JSON.stringify(Object.assign({},S,{lastBackup:0,backupSnooze:0}));}
var busy=null,again=false;
/* → a promise of "saved", "same", "wait" or "off"; refused with {code}. force: now, whatever the last time was;
   over: this phone's copy in place of a newer one from another. */
function saveNow(force,over){
  if(!autoOn())return Promise.resolve("off");
  if(busy){again=again||!!force;return busy;}
  var st=state();
  /* A history that could not be read on this launch is not an empty history: nothing is written over the good copy. */
  if(!S.onboarded||storeWarning()||st.clash&&!over)return Promise.resolve("wait");
  if(!force&&Date.now()-(st.at||0)<GAP)return Promise.resolve("wait");
  var who=CUR,out=text();
  busy=sumOf(compared()).then(function(sum){
    if(sum===st.sum&&!over)return "same";
    return keysOf(st.code).then(function(k){return lockUp(out,k.lock).then(function(c){return call("PUT",k,over?"?over=1":"?base="+(st.base||0),c);});}).then(function(r){
      if(CUR!==who)return "saved";
      put({at:Date.now(),sum:sum,base:r.at,clash:false,err:""});S.lastBackup=Date.now();saveDB();return "saved";});})
    .catch(function(e){var c=e&&e.code||"server";if(CUR===who)put(c==="newer"?{clash:true}:{err:c});throw e instanceof Err?e:new Err("server");});
  var done=function(){busy=null;if(again){again=false;saveNow(true).catch(function(){});}};
  busy.then(done,done);
  return busy;}
/* Quietly: what goes wrong is kept in the state and shown in Settings, never as a message in the middle of something. */
function autoSave(force){return saveNow(force).catch(function(){return "failed";});}

function turnOn(){put({code:newCode(),at:0,sum:"",base:0,kept:false,clash:false,err:""});return state().code;}
function keptCode(){put({kept:true});}
/* Off, and the copy deleted with it. Off here even where the server cannot be reached: said so. */
function turnOff(){
  var c=state().code;try{localStorage.removeItem(key());}catch(e){}
  return c?keysOf(c).then(function(k){return call("DELETE",k);}):Promise.resolve();}

/* ---- bringing it back ------------------------------------------------------------------------ */
/* → {o: the log, at, code}. old: the copy from about a week before. */
function fetchBack(typed,old){
  var code=readCode(typed);if(!code)return Promise.reject(new Err("code"));
  return keysOf(code).then(function(k){return call("GET",k,old?"?old=1":"").then(function(r){
    return openUp(r.data,k.lock).then(function(t){return {o:JSON.parse(t),at:r.at,base:r.base,code:code};},function(){throw new Err("damaged");});});});}
/* This phone goes on from it: the same code, the same copy. */
function goOn(r){put({code:r.code,at:Date.now(),sum:"",base:r.base,kept:true,clash:false,err:""});}

/* When: the app opened or put away, and while it is in use. */
function initAutoBackup(){
  if(!canAuto())return;
  document.addEventListener("visibilitychange",function(){autoSave();});
  window.addEventListener("online",function(){autoSave();});
  setTimeout(function(){autoSave();},12000);
  setInterval(function(){if(!document.hidden)autoSave();},5*6e4);}

export {b64, squeeze, unb64, autoOn, autoSave, canAuto, fetchBack, goOn, initAutoBackup, keptCode, newCode, readCode, saveNow, showCode, state as autoState, turnOff, turnOn};
