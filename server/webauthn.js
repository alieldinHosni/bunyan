/* Bunyan server — passkeys (WebAuthn), checked with nothing but the platform.
   No packages: a Cloudflare Worker has WebCrypto, and that is all a passkey needs.
   The app asks for attestation "none", so a new passkey is trusted for what it is (a key
   the person's own phone made and guards with Face ID or a fingerprint), not for which
   maker built the phone. What is checked, at sign-up and at every sign-in:
     - the challenge is the one this server issued, unused and not expired;
     - the page that asked is the app (origin) and the passkey is for the app (rpIdHash);
     - the person was present (UP flag);
     - at sign-in, the signature over the authenticator data and the client data, by the
       public key kept at sign-up;
     - the counter, where the authenticator keeps one, only ever goes up (a cloned key
       would repeat or lag it).
   Public keys are kept as JWK, ES256 (-7) or RS256 (-257): every phone and laptop
   passkey uses one of the two. */

/* ---- base64url ------------------------------------------------------------------ */
export function b64u(bytes){
  var s="",b=new Uint8Array(bytes);for(var i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
export function unb64u(str){
  var s=String(str||"").replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";
  var bin=atob(s),out=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);
  return out;}
export function randomB64u(n){var b=new Uint8Array(n);crypto.getRandomValues(b);return b64u(b);}
export async function sha256(bytes){return new Uint8Array(await crypto.subtle.digest("SHA-256",bytes));}
function eq(a,b){if(a.length!==b.length)return false;var d=0;for(var i=0;i<a.length;i++)d|=a[i]^b[i];return d===0;}
function concat(a,b){var o=new Uint8Array(a.length+b.length);o.set(a,0);o.set(b,a.length);return o;}

/* ---- CBOR: the subset WebAuthn uses (RFC 8949) ----------------------------------
   Unsigned and negative integers, byte and text strings, arrays, maps, and the simple
   values. Returns [value, next offset]. Lengths past 2^32 are refused. */
export function cbor(buf,at){
  var b=buf,p=at||0;
  function len(ai){
    if(ai<24)return ai;
    if(ai===24)return b[p++];
    if(ai===25){var v=(b[p]<<8)|b[p+1];p+=2;return v;}
    if(ai===26){var w=((b[p]<<24)>>>0)+(b[p+1]<<16)+(b[p+2]<<8)+b[p+3];p+=4;return w;}
    throw new Error("cbor: length too long");}
  function item(){
    if(p>=b.length)throw new Error("cbor: short");
    var ib=b[p++],mt=ib>>5,ai=ib&31;
    if(mt===7){if(ai===20)return false;if(ai===21)return true;if(ai===22)return null;if(ai===23)return undefined;throw new Error("cbor: float");}
    var n=len(ai);
    if(mt===0)return n;
    if(mt===1)return -1-n;
    if(mt===2){if(p+n>b.length)throw new Error("cbor: short");var by=b.slice(p,p+n);p+=n;return by;}
    if(mt===3){if(p+n>b.length)throw new Error("cbor: short");var tx=new TextDecoder().decode(b.slice(p,p+n));p+=n;return tx;}
    if(mt===4){var arr=[];for(var i=0;i<n;i++)arr.push(item());return arr;}
    if(mt===5){var m=new Map();for(var j=0;j<n;j++){var k=item();m.set(k,item());}return m;}
    throw new Error("cbor: tag");}
  var v=item();return [v,p];}

/* ---- authenticator data ----------------------------------------------------------
   rpIdHash (32) · flags (1) · signCount (4) · [aaguid (16) · idLen (2) · credId · COSE key] */
export function parseAuthData(ad){
  if(ad.length<37)throw new Error("authData: short");
  var flags=ad[32],out={rpIdHash:ad.slice(0,32),flags:flags,up:!!(flags&1),uv:!!(flags&4),
    count:((ad[33]<<24)>>>0)+(ad[34]<<16)+(ad[35]<<8)+ad[36]};
  if(flags&0x40){
    var l=(ad[53]<<8)|ad[54];
    out.credId=ad.slice(55,55+l);
    out.cose=cbor(ad,55+l)[0];}
  return out;}

/* COSE key → JWK. -7: EC2 P-256. -257: RSA. */
export function coseToJwk(m){
  var kty=m.get(1),alg=m.get(3);
  if(kty===2&&alg===-7&&m.get(-1)===1)
    return {alg:-7,jwk:{kty:"EC",crv:"P-256",x:b64u(m.get(-2)),y:b64u(m.get(-3)),ext:true}};
  if(kty===3&&alg===-257)
    return {alg:-257,jwk:{kty:"RSA",n:b64u(m.get(-1)),e:b64u(m.get(-2)),alg:"RS256",ext:true}};
  throw new Error("passkey: unsupported key type");}

/* An ECDSA signature arrives DER-encoded; WebCrypto wants r and s side by side. */
export function derToRaw(der){
  var p=2;if(der[0]!==0x30)throw new Error("sig: not DER");if(der[1]&0x80)p+=der[1]&0x7f;
  function int(){if(der[p++]!==2)throw new Error("sig: not INTEGER");var l=der[p++],v=der.slice(p,p+l);p+=l;
    while(v.length>32&&v[0]===0)v=v.slice(1);
    if(v.length>32)throw new Error("sig: too long");
    var o=new Uint8Array(32);o.set(v,32-v.length);return o;}
  var r=int(),s=int();return concat(r,s);}

/* The client data: the ceremony type, the challenge and the page that asked. */
function clientData(json,type,challenge,origins){
  var cd;try{cd=JSON.parse(new TextDecoder().decode(json));}catch(e){throw new Error("clientData: unreadable");}
  if(cd.type!==type)throw new Error("clientData: wrong type");
  if(cd.challenge!==challenge)throw new Error("clientData: wrong challenge");
  if(origins.indexOf(cd.origin)<0)throw new Error("clientData: wrong origin");
  return cd;}

/* Sign-up: the new passkey's id and public key, once everything holds. */
export async function verifyRegistration(o){
  var cdj=unb64u(o.clientDataJSON),att=unb64u(o.attestationObject);
  clientData(cdj,"webauthn.create",o.challenge,o.origins);
  var a=cbor(att,0)[0];
  if(!(a instanceof Map)||!(a.get("authData") instanceof Uint8Array))throw new Error("attestation: unreadable");
  var ad=parseAuthData(a.get("authData"));
  if(!eq(ad.rpIdHash,await sha256(new TextEncoder().encode(o.rpId))))throw new Error("passkey: for another site");
  if(!ad.up)throw new Error("passkey: nobody present");
  if(!ad.credId||!ad.cose)throw new Error("passkey: no key");
  var k=coseToJwk(ad.cose);
  /* The key must load, or every sign-in with it would fail later instead of now. */
  await importKey(k.alg,k.jwk);
  return {credId:b64u(ad.credId),alg:k.alg,jwk:k.jwk,count:ad.count};}

function importKey(alg,jwk){
  return alg===-7
    ?crypto.subtle.importKey("jwk",jwk,{name:"ECDSA",namedCurve:"P-256"},false,["verify"])
    :crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);}

/* Sign-in: true when the signature is the stored key's; the new counter with it. */
export async function verifyAssertion(o){
  var cdj=unb64u(o.clientDataJSON),ad=unb64u(o.authenticatorData),sig=unb64u(o.signature);
  clientData(cdj,"webauthn.get",o.challenge,o.origins);
  var a=parseAuthData(ad);
  if(!eq(a.rpIdHash,await sha256(new TextEncoder().encode(o.rpId))))throw new Error("passkey: for another site");
  if(!a.up)throw new Error("passkey: nobody present");
  var key=await importKey(o.alg,o.jwk),data=concat(ad,await sha256(cdj)),ok;
  if(o.alg===-7)ok=await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},key,derToRaw(sig),data);
  else ok=await crypto.subtle.verify({name:"RSASSA-PKCS1-v1_5"},key,sig,data);
  if(!ok)throw new Error("passkey: signature does not match");
  if(a.count>0||o.count>0){if(a.count<=o.count)throw new Error("passkey: counter went back");}
  return {count:a.count};}
