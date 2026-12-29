/* Bunyan — following along (5.29)
   Owner, 29 Dec: "super easy and effective so I can track my trainee live"; "I don't want my data to be used or taken".

   A person who trains and someone who helps them share a key (js/engine/team.js newPair). From it come, one way, the
   place on the server where they leave each other a note, the word that lets it be written or read, and the lock. The
   server (server/worker.js /r/…) is given the first two and never the third: it holds nothing it can read.
     t   what the one who trains shows: the same update a message would carry, and what they are training now
     c   what the coach suggests, until it is answered
   An invitation is a short link, …/#j=<token>. The token stands after the #, which a browser never sends; from it come
   the place and the lock of the invitation, which holds the key of the pair. The first phone to open it has it, and it
   is gone from the server, so a link passed on afterwards opens nothing.
   No state here, and no page: js/ui/live.js says when. */
import {CLOUD} from "../data/cloud.js";
import {rd, wr} from "../util.js";
import {b64, squeeze, unb64} from "./backup.js";

var enc=new TextEncoder(),dec=new TextDecoder(),KEYS={};
function canLive(){return !!CLOUD.url&&typeof crypto!=="undefined"&&!!crypto.subtle;}
function rnd(n){var b=new Uint8Array(n);crypto.getRandomValues(b);return b64(b);}
/* what: "room" or "invite". → {id, word, lock} */
function keysOf(secret,what){
  var m=what+":"+secret;if(KEYS[m])return KEYS[m];
  var p=crypto.subtle.importKey("raw",unb64(secret),"HKDF",false,["deriveBits"]).then(function(k){
    var bits=function(w,n){return crypto.subtle.deriveBits({name:"HKDF",hash:"SHA-256",salt:enc.encode("bunyan-"+what),info:enc.encode(w)},k,n);};
    return Promise.all([bits("place",128),bits("word",256),bits("lock",256)]);}).then(function(r){
    return crypto.subtle.importKey("raw",r[2],"AES-GCM",false,["encrypt","decrypt"]).then(function(k){return {id:b64(r[0]),word:b64(r[1]),lock:k};});});
  KEYS[m]=p;p.catch(function(){delete KEYS[m];});return p;}
/* where: the place and the side, so that a note moved elsewhere does not open. */
function lockUp(o,k,where){
  var raw=enc.encode(JSON.stringify(o));
  return squeeze(raw,true).then(function(z){return [1,z];},function(){return [0,raw];}).then(function(r){
    var b=new Uint8Array(r[1].length+1),iv=crypto.getRandomValues(new Uint8Array(12));b[0]=r[0];b.set(r[1],1);
    return crypto.subtle.encrypt({name:"AES-GCM",iv:iv,additionalData:enc.encode(where)},k.lock,b).then(function(c){
      var x=new Uint8Array(12+c.byteLength);x.set(iv);x.set(new Uint8Array(c),12);return b64(x);});});}
function openUp(t,k,where){
  var b=unb64(t);
  return crypto.subtle.decrypt({name:"AES-GCM",iv:b.slice(0,12),additionalData:enc.encode(where)},k.lock,b.slice(12)).then(function(p){
    p=new Uint8Array(p);return p[0]===1?squeeze(p.slice(1),false):p.slice(1);}).then(function(u){if(u.length>3e6)throw new Err("bad_data");return JSON.parse(dec.decode(u));});}

function Err(code){this.code=code;}
function call(method,path,word,body,json){
  var h={};if(word)h.Authorization="Bearer "+word;if(body!=null)h["Content-Type"]=json?"application/json":"text/plain";
  var c=typeof AbortController==="function"?new AbortController():null,tm=c&&setTimeout(function(){c.abort();},15000);
  return fetch(CLOUD.url.replace(/\/+$/,"")+path,{method:method,headers:h,body:body!=null&&json?JSON.stringify(body):body,cache:"no-store",signal:c?c.signal:undefined})
    .catch(function(){throw new Err("offline");}).then(function(r){
      return r.json().catch(function(){return {};}).then(function(o){clearTimeout(tm);if(r.ok)return o;throw new Err(o.error||"server");});},function(e){clearTimeout(tm);throw e;});}

/* say: what the other phone is told, when it asked to be ("sug", "msg", "ans", "need", "join"). → its time there */
function leave(key,slot,o,say){
  return keysOf(key,"room").then(function(k){return lockUp(o,k,k.id+"/"+slot).then(function(d){return call("PUT","/r/"+k.id+"/"+slot+(say?"?say="+say:""),k.word,d);});}).then(function(r){return r.at;});}
/* l: [{key, slot, since}] → the ones with something new: {key, at, o}, {key, gone:true}, or {key, at, bad:true} for one that does not open. */
function look(l){
  if(!l.length)return Promise.resolve([]);
  return Promise.all(l.map(function(x){return keysOf(x.key,"room").then(function(k){return {x:x,k:k};});})).then(function(q){
    var ask=function(part){return call("POST","/r/poll","",{l:part.map(function(y){return {id:y.k.id,word:y.k.word,slot:y.x.slot,since:y.x.since||0};})},true);},parts=[];
    for(var i=0;i<q.length;i+=50)parts.push(q.slice(i,i+50));
    return Promise.all(parts.map(ask)).then(function(rs){
      return Promise.all([].concat.apply([],rs.map(function(r){return r.l||[];})).map(function(r){
        var y=q.filter(function(z){return z.k.id===r.id;})[0];if(!y)return null;
        if(r.gone)return {key:y.x.key,gone:true};
        return openUp(r.data,y.k,y.k.id+"/"+y.x.slot).then(function(o){return {key:y.x.key,at:r.at,o:o};},function(){return {key:y.x.key,at:r.at,bad:true};});}));}).then(function(a){return a.filter(Boolean);});});}
/* by: which of the two stopped, so the other is told. */
function stop(key,by){return keysOf(key,"room").then(function(k){return call("DELETE","/r/"+k.id+(by?"?by="+by:""),k.word);});}
/* sub: the phone's own {endpoint, p256dh, auth, lang}; off: no more. */
function tellMe(key,slot,sub,off){return keysOf(key,"room").then(function(k){return call(off?"DELETE":"PUT","/r/"+k.id+"/"+slot+"/sub",k.word,sub,true);});}
function pushKey(){return call("GET","/push/key").then(function(r){return r.key;});}

/* ---- the invitation ---------------------------------------------------------------------------- */
var LINK=/[#&]j=([A-Za-z0-9_-]{22})(?![A-Za-z0-9_-])/;
function linkOf(token){return location.origin+location.pathname.replace(/index\.html$/,"")+"#j="+token;}
function tokenIn(text){var m=LINK.exec(String(text||""));return m?m[1]:"";}
/* → the link */
function invite(o){
  var tk=rnd(16);return keysOf(tk,"invite").then(function(k){return lockUp(o,k,k.id).then(function(d){return call("PUT","/i/"+k.id,k.word,d);});}).then(function(){return linkOf(tk);});}
/* claim: made and kept by the phone that opens it, so a connection lost on the way does not lose the invitation. */
function openInvite(tk,claim){return keysOf(tk,"invite").then(function(k){return call("POST","/i/"+k.id,k.word,{claim:claim},true).then(function(r){return openUp(r.data,k,k.id);});});}
function doneInvite(tk){return keysOf(tk,"invite").then(function(k){return call("DELETE","/i/"+k.id,k.word);});}

/* ---- stopped ------------------------------------------------------------------------------------
   What has to be emptied on the server, kept for the whole phone and not in a profile, so that a profile deleted, or
   everything, without a connection is still emptied there when there is one. */
var STOPS="bunyan:stops",GOING={};
function toStop(l){
  var s=rd(STOPS,null)||[];l.forEach(function(x){if(x.lv)s.push({k:x.key,by:x.see?"t":"c",at:Date.now()});var tk=x.lk&&tokenIn(x.lk.l);if(tk&&!x.met&&!x.up)s.push({i:tk,at:Date.now()});});
  if(s.length)wr(STOPS,s.slice(-300));return flushStops();}
function flushStops(){
  var s=rd(STOPS,null);if(!canLive()||!s||!s.length)return Promise.resolve();
  return Promise.all(s.map(function(x){
    var n=x.k||x.i;if(GOING[n])return;GOING[n]=1;
    return (x.k?stop(x.k,x.by):doneInvite(x.i)).then(function(){return true;},function(){return Date.now()-x.at>200*864e5;}).then(function(ok){
      delete GOING[n];if(!ok)return;var l=(rd(STOPS,null)||[]).filter(function(y){return (y.k||y.i)!==n;});if(l.length)wr(STOPS,l);else try{localStorage.removeItem(STOPS);}catch(e){}});}));}

export {flushStops, toStop, canLive, doneInvite, invite, leave, look, openInvite, pushKey, rnd, stop, tellMe, tokenIn};
