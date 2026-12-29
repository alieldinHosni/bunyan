/* Bunyan — the server (server/worker.js), tested without Cloudflare.
   D1 is stood in for by SQLite (node:sqlite) with the real schema; a passkey by a key
   pair made here, signing exactly as a phone does (WebAuthn's byte layout, CBOR, DER).
   So what is tested is the Worker's own code: the ceremonies, every refusal, the board.
     node tests/server.mjs */
import {d1} from "./fixtures/d1.mjs";
import worker, {asToday} from "../server/worker.js";
import {b64u, unb64u} from "../server/webauthn.js";

let pass=0,fail=0;
function eq(a,b,msg){const x=JSON.stringify(a),y=JSON.stringify(b);if(x===y){pass++;}else{fail++;console.log("FAIL "+msg+"\n  got      "+x+"\n  expected "+y);}}

const ORIGIN="https://app.example",RP="app.example";
const env={DB:d1(),RP_ID:RP,ORIGINS:ORIGIN};
async function call(method,path,body,token,origin=ORIGIN){
  const h={"Content-Type":"application/json"};if(origin)h.Origin=origin;if(token)h.Authorization="Bearer "+token;
  const res=await worker.fetch(new Request("https://api.example"+path,{method,headers:h,body:body?JSON.stringify(body):undefined}),env);
  return {status:res.status,body:await res.json().catch(()=>null),headers:res.headers};}

/* ---- a phone's passkey ------------------------------------------------------------ */
function enc(v){
  const head=(mt,n)=>n<24?[mt<<5|n]:n<256?[mt<<5|24,n]:[mt<<5|25,n>>8,n&255];
  if(typeof v==="number")return v>=0?head(0,v):head(1,-1-v);
  if(typeof v==="string"){const b=[...new TextEncoder().encode(v)];return [...head(3,b.length),...b];}
  if(v instanceof Uint8Array)return [...head(2,v.length),...v];
  if(v instanceof Map){let o=head(5,v.size);for(const [k,x] of v)o=o.concat(enc(k),enc(x));return o;}
  throw new Error("enc");}
const cat=(...a)=>{const o=new Uint8Array(a.reduce((n,x)=>n+x.length,0));let p=0;for(const x of a){o.set(x,p);p+=x.length;}return o;};
const sha=async b=>new Uint8Array(await crypto.subtle.digest("SHA-256",b));
const u32=n=>new Uint8Array([n>>>24&255,n>>>16&255,n>>>8&255,n&255]);
function der(raw){const i=b=>{let v=[...b];while(v.length>1&&v[0]===0&&!(v[1]&128))v.shift();if(v[0]&128)v.unshift(0);return [2,v.length,...v];};
  const r=i(raw.slice(0,32)),s=i(raw.slice(32));return new Uint8Array([0x30,r.length+s.length,...r,...s]);}
async function phone(rp=RP){
  const kp=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},true,["sign","verify"]);
  const jwk=await crypto.subtle.exportKey("jwk",kp.publicKey),id=crypto.getRandomValues(new Uint8Array(16));
  let count=0;
  return {id:b64u(id),
    async create(pk,origin=ORIGIN,flags=0x45){
      const cd=new TextEncoder().encode(JSON.stringify({type:"webauthn.create",challenge:pk.challenge,origin}));
      const cose=new Uint8Array(enc(new Map([[1,2],[3,-7],[-1,1],[-2,unb64u(jwk.x)],[-3,unb64u(jwk.y)]])));
      const ad=cat(await sha(new TextEncoder().encode(rp)),new Uint8Array([flags]),u32(count),new Uint8Array(16),new Uint8Array([0,16]),id,cose);
      const att=new Uint8Array(enc(new Map([["fmt","none"],["attStmt",new Map()],["authData",ad]])));
      return {id:b64u(id),rawId:b64u(id),type:"public-key",response:{clientDataJSON:b64u(cd),attestationObject:b64u(att)}};},
    async get(pk,origin=ORIGIN,opt={}){
      count+=opt.step==null?1:opt.step;
      const cd=new TextEncoder().encode(JSON.stringify({type:"webauthn.get",challenge:pk.challenge,origin}));
      const ad=cat(await sha(new TextEncoder().encode(rp)),new Uint8Array([0x05]),u32(count));
      let sig=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},kp.privateKey,cat(ad,await sha(cd))));
      if(opt.tamper)sig[5]^=1;
      return {id:b64u(id),rawId:b64u(id),type:"public-key",response:{clientDataJSON:b64u(cd),authenticatorData:b64u(ad),signature:b64u(der(sig))}};}};}
async function signUp(name,ph){
  const s=await call("POST","/auth/register/start",{name});
  const f=await call("POST","/auth/register/finish",{challengeId:s.body.challengeId,credential:await ph.create(s.body.publicKey)});
  return f.body;}

/* ---- sign-up ---------------------------------------------------------------------- */
const pa=await phone();
let s=await call("POST","/auth/register/start",{name:"  Ali   H\u202e "});
eq([s.status,s.body.publicKey.rp.id,s.body.publicKey.user.name,s.body.publicKey.attestation,s.body.publicKey.authenticatorSelection.residentKey],
  [200,RP,"Ali H","none","required"],"sign-up starts: for the app's host, the name cleaned of direction overrides, a passkey kept on the phone");
eq(s.headers.get("Access-Control-Allow-Origin"),ORIGIN,"the app may read the answer");
let f=await call("POST","/auth/register/finish",{challengeId:s.body.challengeId,credential:await pa.create(s.body.publicKey)});
eq([f.status,typeof f.body.token,f.body.user.name,f.body.user.public],[200,"string","Ali H",false],"a passkey made: signed in, not on the public board");
const tokA=f.body.token;
eq((await call("POST","/auth/register/finish",{challengeId:s.body.challengeId,credential:await pa.create(s.body.publicKey)})).body,{error:"challenge_unknown"},"a challenge is good once");
eq(env.DB.raw.prepare("SELECT COUNT(*) AS n FROM sessions WHERE hash=?").get(tokA).n,0,"the token itself is never stored");

/* What a sign-up must not accept. */
const bad=async(fn,code,msg)=>{const st=await call("POST","/auth/register/start",{name:"X"});const r=await call("POST","/auth/register/finish",{challengeId:st.body.challengeId,credential:await fn(st.body.publicKey)});eq(r.body.error,code,msg);};
await bad(pk=>pa.create(pk,"https://evil.example"),"passkey_bad","made on another page: refused");
await bad(async pk=>(await phone("evil.example")).create(pk),"passkey_bad","a passkey for another site: refused");
await bad(pk=>pa.create(Object.assign({},pk,{challenge:"x"+pk.challenge})),"passkey_bad","the wrong challenge: refused");
await bad(async pk=>(await phone()).create(pk,ORIGIN,0x44),"passkey_bad","nobody present: refused");
eq((await call("POST","/auth/register/start",{name:"   "})).body.error,"name_empty","an empty name");
eq((await call("POST","/auth/register/start",{name:"x".repeat(25)})).body.error,"name_long","a name past 24 characters");
eq((await call("POST","/auth/register/start",{name:"بنيان"})).status,200,"an Arabic name");
eq((await call("POST","/auth/register/start",{name:"X"},null,"https://evil.example")).status,403,"another site's page cannot call it");

/* ---- sign-in ---------------------------------------------------------------------- */
let ls=await call("POST","/auth/login/start");
eq([ls.body.publicKey.rpId,ls.body.publicKey.allowCredentials],[RP,undefined],"sign-in asks for any passkey the phone holds: no name to type");
let lf=await call("POST","/auth/login/finish",{challengeId:ls.body.challengeId,credential:await pa.get(ls.body.publicKey)});
eq([lf.status,lf.body.user.name],[200,"Ali H"],"signed in with the passkey");
ls=await call("POST","/auth/login/start");
eq((await call("POST","/auth/login/finish",{challengeId:ls.body.challengeId,credential:await pa.get(ls.body.publicKey,ORIGIN,{tamper:true})})).body.error,"passkey_bad","a signature that does not match: refused");
ls=await call("POST","/auth/login/start");
eq((await call("POST","/auth/login/finish",{challengeId:ls.body.challengeId,credential:await pa.get(ls.body.publicKey,ORIGIN,{step:-1})})).body.error,"passkey_bad","a counter that goes back (a cloned key): refused");
ls=await call("POST","/auth/login/start");
eq((await call("POST","/auth/login/finish",{challengeId:ls.body.challengeId,credential:await (await phone()).get(ls.body.publicKey)})).body.error,"passkey_unknown","a passkey this server never saw");
eq((await call("GET","/me",null,"nonsense")).status,401,"a made-up token is signed out");
env.DB.raw.prepare("INSERT INTO challenges(id,challenge,kind,expires) VALUES('old','c','login',1)").run();
eq((await call("POST","/auth/login/finish",{challengeId:"old",credential:{}})).body.error,"challenge_expired","an expired challenge");

/* ---- commitment, groups and the boards -------------------------------------------- */
const tokB=(await signUp("Sara",await phone())).token,tokC=(await signUp("Omar",await phone())).token;
const monday=d=>{const x=new Date(Date.now()-d*864e5);x.setUTCDate(x.getUTCDate()-((x.getUTCDay()+6)%7));return x.toISOString().slice(0,10);};
eq((await call("PUT","/me/commit",{week:monday(0),done:2,need:3,streak:5,rate4:92},tokA)).status,200,"figures sent");
await call("PUT","/me/commit",{week:monday(0),done:4,need:4,streak:8,rate4:100},tokB);
eq((await call("PUT","/me/commit",{week:"soon",done:1,need:3,streak:0,rate4:0},tokA)).body.error,"commit_bad","a week that is not a date");
await call("PUT","/me/commit",{week:monday(0),done:99,need:0,streak:-4,rate4:400},tokC);
eq(env.DB.raw.prepare("SELECT done,need,streak,rate4 FROM commits c JOIN users u ON u.id=c.user_id WHERE u.name='Omar'").get(),{done:7,need:1,streak:0,rate4:100},"figures out of range are held to it");
await call("PUT","/me/commit",{week:monday(0),done:1,need:3,streak:2,rate4:70},tokC);

const g=(await call("POST","/groups",{name:"Gym crew"},tokA)).body.group;
eq([g.name,/^[A-HJ-NP-Z2-9]{8}$/.test(g.code),g.n],["Gym crew",true,1],"a group, with an eight-character code none of whose letters read alike");
eq((await call("POST","/groups/join",{code:g.code.toLowerCase().slice(0,4)+"-"+g.code.slice(4)},tokB)).body.group.id,g.id,"joined by its code, typed in any case, with a dash");
eq((await call("POST","/groups/join",{code:"ZZZZZZZZ"},tokC)).body.error,"code_unknown","a code that is no group");
let bd=(await call("GET","/board?group="+g.id,null,tokA)).body.rows;
eq(bd.map(r=>[r.name,r.streak,r.rate4,r.done,r.need,r.me]),[["Sara",8,100,4,4,false],["Ali H",5,92,2,3,true]],"the group's board: weeks kept first, then the share of the plan kept");
eq((await call("GET","/board?group="+g.id,null,tokC)).status,403,"only members see a group's board");
await call("POST","/groups/join",{code:g.code},tokC);
env.DB.raw.prepare("DELETE FROM commits WHERE user_id=(SELECT id FROM users WHERE name='Omar')").run();
bd=(await call("GET","/board?group="+g.id,null,tokC)).body.rows;
eq(bd[2],{name:"Omar",me:true,none:true},"a member with no figures yet shows last, as no figures yet");
await call("PUT","/me/commit",{week:monday(0),done:1,need:3,streak:2,rate4:70},tokC);
eq((await call("GET","/me",null,tokA)).body.groups,[{id:g.id,name:"Gym crew",code:g.code,n:3}],"my groups, with how many are in each");

let pb=(await call("GET","/board",null,tokA)).body;
eq([pb.rows.length,pb.place],[0,null],"the public board is empty until people choose to be on it");
await call("PATCH","/me",{public:true},tokA);await call("PATCH","/me",{public:true},tokC);
pb=(await call("GET","/board",null,tokA)).body;
eq([pb.rows.map(r=>r.name),pb.place,pb.of],[["Ali H","Omar"],1,2],"on the public board by choice only (Sara is not)");

/* A summary sent weeks ago does not stand as today's. */
const r0={name:"x",week:monday(0),done:3,need:3,streak:6,rate4:90,updated:0};
eq([asToday(r0,Date.now()).done,asToday(Object.assign({},r0,{week:monday(7)}),Date.now()).done,asToday(Object.assign({},r0,{week:monday(7)}),Date.now()).streak],[3,0,6],"last week's figures: this week starts at 0, the run stands");
eq([asToday(Object.assign({},r0,{week:monday(14)}),Date.now()).streak,asToday(Object.assign({},r0,{week:monday(14)}),Date.now()).stale],[0,true],"a whole week unreported: the run is over, and the public board leaves it out");

/* ---- leaving, signing out, deleting ------------------------------------------------ */
await call("DELETE","/groups/"+g.id+"/me",null,tokB);
eq((await call("GET","/board?group="+g.id,null,tokB)).status,403,"left the group");
eq((await call("PATCH","/me",{name:"Ali"},tokA)).body.user.name,"Ali","renamed");
eq((await call("POST","/auth/logout",null,tokA)).status,200,"signed out");
eq((await call("GET","/me",null,tokA)).status,401,"the old token no longer works");
ls=await call("POST","/auth/login/start");
const tokA2=(await call("POST","/auth/login/finish",{challengeId:ls.body.challengeId,credential:await pa.get(ls.body.publicKey)})).body.token;
const g2=(await call("POST","/groups",{name:"Just me"},tokA2)).body.group;
eq((await call("DELETE","/me",null,tokA2)).status,200,"account deleted");
const left=t=>env.DB.raw.prepare("SELECT COUNT(*) AS n FROM "+t+" WHERE user_id=(SELECT id FROM users WHERE name='Ali')").get().n;
eq([env.DB.raw.prepare("SELECT COUNT(*) AS n FROM users WHERE name='Ali'").get().n,env.DB.raw.prepare("SELECT COUNT(*) AS n FROM groups_ WHERE id=?").get(g2.id).n,
  env.DB.raw.prepare("SELECT COUNT(*) AS n FROM members WHERE group_id=?").get(g.id).n],[0,0,1],"nothing of the account is left; the group only they were in went with it; the other stays");
ls=await call("POST","/auth/login/start");
eq((await call("POST","/auth/login/finish",{challengeId:ls.body.challengeId,credential:await pa.get(ls.body.publicKey)})).body.error,"passkey_unknown","the deleted account's passkey signs nobody in");
eq((await call("GET","/nowhere",null,tokB)).status,404,"an unknown route");

/* ---- the automatic backup (29 Dec) ------------------------------------------------ */
{
  const id="A".repeat(22),w="w".repeat(43),w2="x".repeat(43),raw=async(m,p,b,k,o=ORIGIN)=>{const h={Origin:o};if(k)h.Authorization="Bearer "+k;const r=await worker.fetch(new Request("https://api.example"+p,{method:m,headers:h,body:b}),env);return [r.status,await r.json()];};
  const A="a".repeat(2.2e6),B="b".repeat(300);
  eq((await raw("GET","/b/"+id,undefined,w))[0],404,"no copy yet");
  eq((await raw("PUT","/b/"+id,A))[0],401,"not without the word");
  const p1=await raw("PUT","/b/"+id+"?base=0",A,w);eq(p1[0],200,"a copy left, in three parts");
  eq(env.DB.raw.prepare("SELECT COUNT(*) AS n FROM backup_parts").get().n,3,"three rows");
  const g=await raw("GET","/b/"+id,undefined,w);eq([g[0],g[1].data===A,g[1].at===p1[1].at],[200,true,true],"and read back whole");
  eq([(await raw("GET","/b/"+id,undefined,w2))[0],(await raw("PUT","/b/"+id+"?over=1",B,w2))[0],(await raw("DELETE","/b/"+id,undefined,w2))[0]],[404,404,200],"the wrong word: the same as none, and it changes nothing");
  eq((await raw("GET","/b/"+id,undefined,w))[1].data===A,true,"still there");
  eq((await raw("PUT","/b/"+id+"?base=5",B,w)),[409,{error:"newer"}],"another phone saved since: not written over");
  const p2=await raw("PUT","/b/"+id+"?base="+p1[1].at,B,w);eq([p2[0],p2[1].at>p1[1].at,(await raw("GET","/b/"+id,undefined,w))[1].data],[200,true,B],"from the copy it knows: saved, the old parts gone");
  eq((await raw("GET","/b/"+id+"?old=1",undefined,w))[0],404,"no older one yet");
  env.DB.raw.prepare("UPDATE backups SET made=made-?").run(8*864e5);
  await raw("PUT","/b/"+id+"?over=1",A,w);eq([(await raw("GET","/b/"+id+"?old=1",undefined,w))[1].data,(await raw("GET","/b/"+id,undefined,w))[1].data===A],[B,true],"after a week the one before is kept too");
  await raw("PUT","/b/"+id+"?over=1","c".repeat(300),w);eq((await raw("GET","/b/"+id+"?old=1",undefined,w))[1].data,B,"and not replaced until another week has gone");
  eq([(await raw("PUT","/b/"+id+"?over=1","a".repeat(8.1e6),w))[0],(await raw("PUT","/b/"+id+"?over=1","short",w))[0],(await raw("PUT","/b/"+id+"?over=1","{".repeat(99),w))[0]],[413,400,400],"too big, or not a locked copy");
  eq((await raw("GET","/b/"+id,undefined,w,"https://evil.example"))[0],403,"only the app may ask");
  await raw("DELETE","/b/"+id,undefined,w);eq([(await raw("GET","/b/"+id,undefined,w))[0],env.DB.raw.prepare("SELECT COUNT(*) AS n FROM backup_parts").get().n],[404,0],"turned off: nothing is left");
  env.DB.raw.prepare("DELETE FROM backups").run();const ins=env.DB.raw.prepare("INSERT INTO backups(id,word,made,at) VALUES(?,?,?,?)");for(let i=0;i<500;i++)ins.run("n"+i,"",Date.now(),1);
  eq((await raw("PUT","/b/"+"B".repeat(22),B,w))[0],429,"a flood of new ones is stopped for the day");env.DB.raw.prepare("DELETE FROM backups").run();
}

/* ---- following along: rooms, invitations, a word to a phone (5.29) ------------------------------ */
{const W="A".repeat(43),X="B".repeat(43),R="r".repeat(22),D=(n=60,c="Q")=>c.repeat(n);
  const raw=async(m,p,b,w,type="text/plain")=>{const r=await worker.fetch(new Request("https://api.example"+p,{method:m,headers:{Origin:ORIGIN,Authorization:"Bearer "+w,"Content-Type":type},body:b}),env);return [r.status,await r.json()];};
  const poll=l=>call("POST","/r/poll",{l}).then(r=>r.body.l);
  const [s1,a1]=await raw("PUT","/r/"+R+"/t",D(),W);eq([s1,a1.at>0],[200,true],"a room is made by the first note left in it");
  eq((await raw("PUT","/r/"+R+"/t",D(),X))[0],404,"another word cannot write in it");
  eq(await poll([{id:R,word:X,slot:"t",since:0}]),[],"nor read, nor learn that it is there");
  eq(await poll([{id:R,word:W,slot:"t",since:0}]),[{id:R,at:a1.at,data:D()}],"the other phone reads it");
  eq(await poll([{id:R,word:W,slot:"t",since:a1.at},{id:R,word:W,slot:"c",since:0}]),[],"nothing new is nothing sent");
  const [,a2]=await raw("PUT","/r/"+R+"/t",D(70),W);eq(a2.at>a1.at,true,"each note is later than the one before");
  eq(env.DB.raw.prepare("SELECT word FROM rooms").get().word===W,false,"the word itself is not kept");
  eq([(await raw("PUT","/r/"+R+"/t","short",W))[0],(await raw("PUT","/r/"+R+"/t","{not: 'locked'}".repeat(5),W))[0],(await raw("PUT","/r/"+R+"/t",D(400001),W))[0]],[400,400,413],"only something locked, and not without end");
  /* told */
  const kp=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]),pub=new Uint8Array(await crypto.subtle.exportKey("raw",kp.publicKey)),auth=crypto.getRandomValues(new Uint8Array(16)),sent=[];
  env.PUSH_FETCH=async(u,o)=>{sent.push([u,o]);return {status:u.includes("dead")?410:201};};
  const sub=(e,slot="c")=>raw("PUT","/r/"+R+"/"+slot+"/sub",JSON.stringify({endpoint:e,p256dh:b64u(pub),auth:b64u(auth),lang:"ar"}),W,"application/json");
  eq([(await sub("https://evil.example/x"))[0],(await sub("http://fcm.googleapis.com/x"))[0],(await sub("https://fcm.googleapis.com.evil.example/x"))[0],(await sub("https://fcm.googleapis.com@evil.example/x"))[0]],[400,400,400,400],"only the phones' own services are ever called");
  eq((await sub("https://fcm.googleapis.com/fcm/send/one"))[0],200,"a phone asks to be told");await sub("https://web.push.apple.com/dead");
  await raw("PUT","/r/"+R+"/t",D(),W);eq(sent.length,0,"a note alone tells nobody");
  await raw("PUT","/r/"+R+"/t?say=nonsense",D(),W);eq(sent.length,0,"nor does a kind that does not exist");
  await raw("PUT","/r/"+R+"/t?say=ans",D(),W);eq(sent.length,2,"one that says so does");
  eq(env.DB.raw.prepare("SELECT COUNT(*) AS n FROM subs").get().n,1,"a phone no longer there is forgotten");
  await raw("PUT","/r/"+R+"/t?say=ans",D(),W);eq(sent.length,2,"not twice in a breath");
  await raw("PUT","/r/"+R+"/c?say=sug",D(),W);eq(sent.length,2,"and never the side that wrote it");
  /* opened as a phone does (RFC 8291) */
  {const [u,o]=sent.find(x=>x[0].includes("fcm")),b=o.body,te=new TextEncoder(),hk=async(ikm,salt,info,n)=>new Uint8Array(await crypto.subtle.deriveBits({name:"HKDF",hash:"SHA-256",salt,info},await crypto.subtle.importKey("raw",ikm,"HKDF",false,["deriveBits"]),n*8));
    const salt=b.slice(0,16),as=b.slice(21,21+b[20]),sh=new Uint8Array(await crypto.subtle.deriveBits({name:"ECDH",public:await crypto.subtle.importKey("raw",as,{name:"ECDH",namedCurve:"P-256"},false,[])},kp.privateKey,256));
    const ikm=await hk(sh,auth,new Uint8Array([...te.encode("WebPush: info\0"),...pub,...as]),32),key=await crypto.subtle.importKey("raw",await hk(ikm,salt,te.encode("Content-Encoding: aes128gcm\0"),16),"AES-GCM",false,["decrypt"]);
    const pt=new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv:await hk(ikm,salt,te.encode("Content-Encoding: nonce\0"),12)},key,b.slice(21+b[20])));
    eq([new TextDecoder().decode(pt.slice(0,-1)),pt[pt.length-1]],['{"k":"ans","l":"ar"}',2],"the phone opens it: a kind and a language, nothing else");
    const m=/^vapid t=([^.]+\.([^.]+))\.([^,]+), k=(.+)$/.exec(o.headers.Authorization),vk=await crypto.subtle.importKey("raw",unb64u(m[4]),{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
    eq([await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},vk,unb64u(m[3]),te.encode(m[1])),JSON.parse(new TextDecoder().decode(unb64u(m[2]))).aud,(await call("GET","/push/key")).body.key===m[4]],[true,"https://fcm.googleapis.com",true],"signed with the key the phones were given");}
  await raw("DELETE","/r/"+R+"/c/sub",JSON.stringify({endpoint:"https://fcm.googleapis.com/fcm/send/one"}),W);eq(env.DB.raw.prepare("SELECT COUNT(*) AS n FROM subs").get().n,0,"asked to stop: forgotten");
  /* stopped */
  await raw("DELETE","/r/"+R,undefined,X);eq((await poll([{id:R,word:W,slot:"t",since:0}])).length,1,"only one of the two can stop it");
  await raw("DELETE","/r/"+R,undefined,W);
  eq([await poll([{id:R,word:W,slot:"t",since:0}]),env.DB.raw.prepare("SELECT COUNT(*) AS n FROM slots").get().n,(await raw("PUT","/r/"+R+"/c",D(),W))[0]],[[{id:R,gone:1}],0,410],"emptied at once, the other told, and nothing more goes in");
  /* an invitation */
  const I="i".repeat(22),c1="c".repeat(22),c2="d".repeat(22),take=(c,w=W)=>raw("POST","/i/"+I,JSON.stringify({claim:c}),w,"application/json");
  eq((await raw("PUT","/i/"+I,D(),W))[0],200,"an invitation left");eq((await raw("PUT","/i/"+I,D(80),X))[0],410,"never written over");
  eq((await take(c1,X))[0],404,"the wrong word is no invitation");
  eq([await take(c1),(await take(c2))[0],(await take(c1))[0]],[[200,{data:D()}],410,200],"the first phone has it, again if its connection dropped; no other does");
  await raw("DELETE","/i/"+I,undefined,W);eq([(await take(c1))[0],env.DB.raw.prepare("SELECT data FROM invites").get().data],[410,""],"kept by that phone: nothing of it is left here");
  const J="j".repeat(22);await raw("PUT","/i/"+J,D(),W);env.DB.raw.prepare("UPDATE invites SET until=1 WHERE id=?").run(J);
  eq((await raw("POST","/i/"+J,JSON.stringify({claim:c1}),W,"application/json"))[1].error,"expired","not for ever");}

/* One address asking for places without end. */
{let st=0,n=0;for(let i=0;i<170&&st!==429;i++){const r=await worker.fetch(new Request("https://api.example/i/"+("x"+i).padEnd(22,"z"),{method:"PUT",headers:{Origin:ORIGIN,Authorization:"Bearer "+"A".repeat(43),"CF-Connecting-IP":"192.0.2.7"},body:"Q".repeat(60)}),env);st=r.status;n=i;}
  const o=await worker.fetch(new Request("https://api.example/i/"+"o".repeat(22),{method:"PUT",headers:{Origin:ORIGIN,Authorization:"Bearer "+"A".repeat(43),"CF-Connecting-IP":"192.0.2.8"},body:"Q".repeat(60)}),env);
  eq([st,n,o.status,JSON.stringify(env.DB.raw.prepare("SELECT * FROM asks").all()).includes("192.0.2")],[429,150,200,false],"stopped after a while; another address is not; and neither is kept");}

/* ---- on a server of one's own (server/host.mjs) ------------------------------------------- */
{const {start}=await import("../server/host.mjs"),h=await start({url:"http://localhost:8797",port:8797,data:""}),U="http://localhost:8797",st=p=>fetch(U+p).then(r=>r.status);
  eq([await st("/"),await st("/js/app.js"),await st("/sw.js"),await st("/foods.json")],[200,200,200,200],"the app is served");
  eq([await st("/server/worker.js"),await st("/tests/server.mjs"),await st("/CLAUDE.md"),await st("/.git/config"),await st("/js/%2e%2e/CLAUDE.md"),await st("/js/..%2f..%2fetc/passwd"),await st("/js/engine/test/team.test.js"),await st("/source/x.pdf")],[404,404,404,404,404,404,404,404],"and nothing else");
  eq(await fetch(U+"/js/data/cloud.js").then(r=>r.text()).then(t=>/url:"http:\/\/localhost:8797\/api"/.test(t)),true,"and it knows its server by itself");
  eq(await fetch(U+"/api/push/key").then(r=>r.json()).then(o=>o.key.length),87,"which answers beside it");h.srv.close();h.srv.closeAllConnections();}

console.log(pass+" passed, "+fail+" failed");
process.exit(fail?1:0);
