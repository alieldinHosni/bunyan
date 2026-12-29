/* Bunyan server — a word to a phone that asked for it (Web Push: RFC 8030, 8188, 8291, 8292), with nothing but the
   platform's own crypto. What is said is one of a few kinds and a language; the phone has the words (sw.js). No name,
   no figure and nothing of anyone's log is in it. */
import {b64u, unb64u} from "./webauthn.js";
var enc=new TextEncoder();
function cat(){var l=[].slice.call(arguments),n=0,o;l.forEach(function(x){n+=x.length;});o=new Uint8Array(n);n=0;l.forEach(function(x){o.set(x,n);n+=x.length;});return o;}
async function hkdf(ikm,salt,info,len){
  var k=await crypto.subtle.importKey("raw",ikm,"HKDF",false,["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({name:"HKDF",hash:"SHA-256",salt:salt,info:info},k,len*8));}

/* Only the phones' own services are ever called: an address made up by someone is not. */
var HOSTS=/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
function goodEndpoint(u){try{var x=new URL(u);return x.protocol==="https:"&&!x.port&&!x.username&&HOSTS.test(x.hostname)&&u.length<1200;}catch(e){return false;}}

/* text for one phone's {p256dh, auth}: aes128gcm, one record. */
async function lockFor(text,p256dh,auth){
  var ua=unb64u(p256dh),salt=crypto.getRandomValues(new Uint8Array(16)),
    me=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]),
    mine=new Uint8Array(await crypto.subtle.exportKey("raw",me.publicKey)),
    theirs=await crypto.subtle.importKey("raw",ua,{name:"ECDH",namedCurve:"P-256"},false,[]),
    shared=new Uint8Array(await crypto.subtle.deriveBits({name:"ECDH",public:theirs},me.privateKey,256)),
    ikm=await hkdf(shared,unb64u(auth),cat(enc.encode("WebPush: info\0"),ua,mine),32),
    key=await crypto.subtle.importKey("raw",await hkdf(ikm,salt,enc.encode("Content-Encoding: aes128gcm\0"),16),"AES-GCM",false,["encrypt"]),
    nonce=await hkdf(ikm,salt,enc.encode("Content-Encoding: nonce\0"),12),
    body=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:nonce},key,cat(enc.encode(text),new Uint8Array([2]))));
  return cat(salt,new Uint8Array([0,0,16,0,mine.length]),mine,body);}

/* The server's own name to those services, made once and kept in its database. */
async function vapid(env){
  var r=await env.DB.prepare("SELECT v FROM settings WHERE k='vapid'").first();
  if(!r){
    var k=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},true,["sign","verify"]),v={pub:b64u(new Uint8Array(await crypto.subtle.exportKey("raw",k.publicKey))),jwk:await crypto.subtle.exportKey("jwk",k.privateKey)};
    /* Two asked at once: the first one kept is everybody's. */
    await env.DB.prepare("INSERT INTO settings(k,v) VALUES('vapid',?) ON CONFLICT(k) DO NOTHING").bind(JSON.stringify(v)).run();
    r=await env.DB.prepare("SELECT v FROM settings WHERE k='vapid'").first();}
  return JSON.parse(r.v);}
async function token(v,aud,sub){
  var j=function(o){return b64u(enc.encode(JSON.stringify(o)));},h=j({typ:"JWT",alg:"ES256"})+"."+j({aud:aud,exp:Math.floor(Date.now()/1000)+12*3600,sub:sub}),
    k=await crypto.subtle.importKey("jwk",v.jwk,{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
  return h+"."+b64u(new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},k,enc.encode(h))));}
/* → the service's status; 404 and 410 say the phone no longer listens there. */
async function sendPush(env,sub,msg){
  var v=await vapid(env),u=new URL(sub.endpoint),c=new AbortController(),tm=setTimeout(function(){c.abort();},8000);
  try{
    var r=await (env.PUSH_FETCH||fetch)(sub.endpoint,{method:"POST",redirect:"manual",signal:c.signal,body:await lockFor(JSON.stringify(msg),sub.p256dh,sub.auth),
      headers:{"Content-Type":"application/octet-stream","Content-Encoding":"aes128gcm",TTL:"86400",Urgency:"normal",Authorization:"vapid t="+await token(v,u.origin,String(env.ORIGINS||"").split(",")[0].trim()||"https://bunyan.invalid")+", k="+v.pub}});
    return r.status;}
  catch(e){return 0;}finally{clearTimeout(tm);}}
export {goodEndpoint, lockFor, sendPush, vapid};
