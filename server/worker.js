/* Bunyan server — a Cloudflare Worker, with a D1 database (server/schema.sql).
   The app stays offline-first: everything still lives on the phone. This server is
   only for what the owner asked for on 17 and 29 Dec:
     1. signing in, with a passkey (Face ID, a fingerprint or the phone's code), so a
        person is the same person on the board from any of their devices;
     2. the commitment board: groups joined by an invite code, and a public board people
        choose to appear on, comparing how well each person keeps their OWN plan.
     3. the automatic backup (29 Dec): a locked copy of the log, left by a phone that turned it on. It is
        locked before it is sent, with a key made from a code only the person has: nothing here can open it.
     4. following along (29 Dec): a person who trains and someone who helps them each leave the other a locked
        note, invitations opened once, and a word to a phone that asked for one (push.js).
   It never receives a workout, a weight, a meal or a photo it could read. What it keeps is listed at
   the top of schema.sql.

   Settings (wrangler.toml [vars], or the dashboard):
     RP_ID     the app's host name, e.g. yourname.github.io. A passkey is made for this
               name and works only there: moving the app to another address means
               making new passkeys.
     ORIGINS   the app's full origin(s), comma-separated, e.g. https://yourname.github.io
     DB        the D1 binding

   Every answer is JSON. A failure is {error: "<code>"} with a 4xx status; the app turns
   the code into words in the person's language (js/engine/cloud.js). */
import {b64u, randomB64u, sha256, verifyAssertion, verifyRegistration} from "./webauthn.js";
import {goodEndpoint, sendPush, vapid} from "./push.js";

var DAY=864e5, SESSION_DAYS=180, CHALLENGE_MS=5*60e3;
var MAX_GROUPS=20, MAX_MEMBERS=100, PUBLIC_TOP=100;

/* ---- small helpers ---------------------------------------------------------------- */
function origins(env){return String(env.ORIGINS||"").split(",").map(function(s){return s.trim();}).filter(Boolean);}
function cors(req,env){
  var o=req.headers.get("Origin")||"",h={"Vary":"Origin"};
  if(origins(env).indexOf(o)>=0){
    h["Access-Control-Allow-Origin"]=o;
    h["Access-Control-Allow-Headers"]="Authorization, Content-Type";
    h["Access-Control-Allow-Methods"]="GET, POST, PATCH, PUT, DELETE, OPTIONS";
    h["Access-Control-Max-Age"]="86400";}
  return h;}
function json(req,env,body,status){
  return new Response(JSON.stringify(body),{status:status||200,
    headers:Object.assign({"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"},cors(req,env))});}
function Fail(code,status){this.code=code;this.status=status||400;}
function fail(code,status){throw new Fail(code,status);}
async function body(req){try{var o=await req.json();return o&&typeof o==="object"?o:{};}catch(e){return {};}}
async function hashToken(t){return b64u(await sha256(new TextEncoder().encode(t)));}

/* A display name: trimmed, spaces collapsed, no control or direction-override characters
   (they could flip how the board reads), 1 to 24 characters. */
function cleanName(s){
  var n=String(s==null?"":s).replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,"").replace(/\s+/g," ").trim();
  if(!n)fail("name_empty");
  if(Array.from(n).length>24)fail("name_long");
  return n;}
/* An invite code: eight letters and digits, none that read alike (0/O, 1/I/L). */
var ALPH="ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function inviteCode(){var b=new Uint8Array(8);crypto.getRandomValues(b);var s="";for(var i=0;i<8;i++)s+=ALPH[b[i]%ALPH.length];return s;}
function codeOf(s){return String(s||"").toUpperCase().replace(/[^A-Z0-9]/g,"");}

/* ---- sessions --------------------------------------------------------------------- */
async function newSession(env,uid){
  var token=randomB64u(32);
  await env.DB.prepare("INSERT INTO sessions(hash,user_id,expires) VALUES(?,?,?)")
    .bind(await hashToken(token),uid,Date.now()+SESSION_DAYS*DAY).run();
  return token;}
async function who(req,env){
  var m=/^Bearer\s+(\S+)$/.exec(req.headers.get("Authorization")||"");
  if(!m)fail("signed_out",401);
  var h=await hashToken(m[1]);
  var r=await env.DB.prepare("SELECT s.user_id AS id, s.expires AS expires, u.name AS name, u.public AS public FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.hash=?").bind(h).first();
  if(!r||r.expires<Date.now())fail("signed_out",401);
  return {id:r.id,name:r.name,public:!!r.public,hash:h};}

/* ---- passkey ceremonies ---------------------------------------------------------- */
async function challenge(env,kind,extra){
  var now=Date.now();
  await env.DB.prepare("DELETE FROM challenges WHERE expires<?").bind(now).run();
  var id=randomB64u(16),ch=randomB64u(32);
  await env.DB.prepare("INSERT INTO challenges(id,challenge,kind,user_id,name,expires) VALUES(?,?,?,?,?,?)")
    .bind(id,ch,kind,extra&&extra.uid||null,extra&&extra.name||null,now+CHALLENGE_MS).run();
  return {id:id,challenge:ch};}
/* A challenge is good once: taken out as it is checked. */
async function takeChallenge(env,id,kind){
  var r=await env.DB.prepare("SELECT * FROM challenges WHERE id=? AND kind=?").bind(String(id||""),kind).first();
  if(!r)fail("challenge_unknown");
  await env.DB.prepare("DELETE FROM challenges WHERE id=?").bind(r.id).run();
  if(r.expires<Date.now())fail("challenge_expired");
  return r;}

async function registerStart(req,env){
  var b=await body(req),name=cleanName(b.name),uid=randomB64u(16);
  var c=await challenge(env,"reg",{uid:uid,name:name});
  return {challengeId:c.id,publicKey:{
    challenge:c.challenge,
    rp:{id:env.RP_ID,name:env.RP_NAME||"Bunyan"},
    user:{id:uid,name:name,displayName:name},
    pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],
    authenticatorSelection:{residentKey:"required",requireResidentKey:true,userVerification:"preferred"},
    attestation:"none",timeout:CHALLENGE_MS}};}
async function registerFinish(req,env){
  var b=await body(req),c=await takeChallenge(env,b.challengeId,"reg"),r=(b.credential||{}).response||{};
  var v;try{v=await verifyRegistration({clientDataJSON:r.clientDataJSON,attestationObject:r.attestationObject,
    challenge:c.challenge,origins:origins(env),rpId:env.RP_ID});}catch(e){fail("passkey_bad");}
  var now=Date.now();
  if(await env.DB.prepare("SELECT id FROM creds WHERE id=?").bind(v.credId).first())fail("passkey_taken");
  await env.DB.batch([
    env.DB.prepare("INSERT INTO users(id,name,public,created) VALUES(?,?,0,?)").bind(c.user_id,c.name,now),
    env.DB.prepare("INSERT INTO creds(id,user_id,alg,jwk,count,created) VALUES(?,?,?,?,?,?)")
      .bind(v.credId,c.user_id,v.alg,JSON.stringify(v.jwk),v.count,now)]);
  return {token:await newSession(env,c.user_id),user:{id:c.user_id,name:c.name,public:false}};}
/* Sign-in asks for any passkey this phone holds for the app: no name to type. */
async function loginStart(req,env){
  var c=await challenge(env,"login");
  return {challengeId:c.id,publicKey:{challenge:c.challenge,rpId:env.RP_ID,userVerification:"preferred",timeout:CHALLENGE_MS}};}
async function loginFinish(req,env){
  var b=await body(req),c=await takeChallenge(env,b.challengeId,"login"),cr=b.credential||{},r=cr.response||{};
  var k=await env.DB.prepare("SELECT c.*, u.name AS name, u.public AS public FROM creds c JOIN users u ON u.id=c.user_id WHERE c.id=?").bind(String(cr.id||"")).first();
  if(!k)fail("passkey_unknown",401);
  var v;try{v=await verifyAssertion({clientDataJSON:r.clientDataJSON,authenticatorData:r.authenticatorData,signature:r.signature,
    challenge:c.challenge,origins:origins(env),rpId:env.RP_ID,alg:k.alg,jwk:JSON.parse(k.jwk),count:k.count});}
  catch(e){fail("passkey_bad",401);}
  await env.DB.prepare("UPDATE creds SET count=? WHERE id=?").bind(v.count,k.id).run();
  return {token:await newSession(env,k.user_id),user:{id:k.user_id,name:k.name,public:!!k.public}};}

/* ---- the account ------------------------------------------------------------------ */
async function me(req,env){
  var u=await who(req,env);
  var g=await env.DB.prepare("SELECT g.id, g.name, g.code, (SELECT COUNT(*) FROM members m2 WHERE m2.group_id=g.id) AS n FROM groups_ g JOIN members m ON m.group_id=g.id WHERE m.user_id=? ORDER BY m.joined").bind(u.id).all();
  return {user:{id:u.id,name:u.name,public:u.public},groups:(g.results||[]).map(function(x){return {id:x.id,name:x.name,code:x.code,n:x.n};})};}
async function patchMe(req,env){
  var u=await who(req,env),b=await body(req);
  if(b.name!==undefined)await env.DB.prepare("UPDATE users SET name=? WHERE id=?").bind(cleanName(b.name),u.id).run();
  if(b.public!==undefined)await env.DB.prepare("UPDATE users SET public=? WHERE id=?").bind(b.public?1:0,u.id).run();
  return me(req,env);}
async function logout(req,env){
  var u=await who(req,env);
  await env.DB.prepare("DELETE FROM sessions WHERE hash=?").bind(u.hash).run();
  return {ok:true};}
/* Everything about the person, gone: nothing is kept "just in case". A group they leave
   empty goes with them. */
async function deleteMe(req,env){
  var u=await who(req,env),D=env.DB;
  var gs=(await D.prepare("SELECT group_id FROM members WHERE user_id=?").bind(u.id).all()).results||[];
  await D.batch([
    D.prepare("DELETE FROM members WHERE user_id=?").bind(u.id),
    D.prepare("DELETE FROM commits WHERE user_id=?").bind(u.id),
    D.prepare("DELETE FROM sessions WHERE user_id=?").bind(u.id),
    D.prepare("DELETE FROM creds WHERE user_id=?").bind(u.id),
    D.prepare("DELETE FROM users WHERE id=?").bind(u.id)]);
  for(var i=0;i<gs.length;i++)await dropIfEmpty(env,gs[i].group_id);
  return {ok:true};}

/* ---- commitment -------------------------------------------------------------------
   The app works the figures out (js/engine/figures.js commitIn, the same count as
   Profile's "weeks kept") and sends the summary; the server keeps the latest. */
function int(v,lo,hi){var n=Math.round(Number(v));if(!isFinite(n))fail("commit_bad");return Math.max(lo,Math.min(hi,n));}
async function putCommit(req,env){
  var u=await who(req,env),b=await body(req);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(b.week||"")))fail("commit_bad");
  var need=int(b.need,1,7),done=int(b.done,0,7),streak=int(b.streak,0,520),rate4=int(b.rate4,0,100);
  await env.DB.prepare("INSERT INTO commits(user_id,week,done,need,streak,rate4,updated) VALUES(?,?,?,?,?,?,?) "
    +"ON CONFLICT(user_id) DO UPDATE SET week=excluded.week,done=excluded.done,need=excluded.need,streak=excluded.streak,rate4=excluded.rate4,updated=excluded.updated")
    .bind(u.id,b.week,done,need,streak,rate4,Date.now()).run();
  return {ok:true};}
/* What a row shows today. A summary is as of the week it was sent for: a week later its
   "this week" is a new week not yet reported (0 so far), and once a whole week has gone
   by unreported that week was not kept (no workout reached the app), so the run is over. */
function asToday(r,now){
  var behind=Math.floor((now-Date.parse(r.week+"T00:00:00Z"))/DAY);
  var row={name:r.name,need:r.need,done:r.done,streak:r.streak,rate4:r.rate4,updated:r.updated,me:!!r.me};
  if(behind>=14){row.streak=0;row.done=0;row.stale=true;}
  else if(behind>=7){row.done=0;}
  return row;}
function rank(rows){
  return rows.sort(function(a,b){
    return (b.streak-a.streak)||(b.rate4-a.rate4)||(Math.min(1,b.done/b.need)-Math.min(1,a.done/a.need))||a.name.localeCompare(b.name);});}
async function board(req,env,url){
  var u=await who(req,env),now=Date.now(),gid=url.searchParams.get("group"),rows;
  if(gid){
    if(!await env.DB.prepare("SELECT 1 AS x FROM members WHERE group_id=? AND user_id=?").bind(gid,u.id).first())fail("not_member",403);
    rows=(await env.DB.prepare("SELECT u.name, u.id=? AS me, c.* FROM members m JOIN users u ON u.id=m.user_id LEFT JOIN commits c ON c.user_id=u.id WHERE m.group_id=?").bind(u.id,gid).all()).results||[];
    /* A member who has not sent figures yet still shows, as "no figures yet". */
    var out=rows.map(function(r){return r.week?asToday(r,now):{name:r.name,me:!!r.me,none:true};});
    var have=rank(out.filter(function(r){return !r.none;}));
    return {rows:have.concat(out.filter(function(r){return r.none;}))};}
  rows=(await env.DB.prepare("SELECT u.name, u.id=? AS me, c.* FROM users u JOIN commits c ON c.user_id=u.id WHERE u.public=1").bind(u.id).all()).results||[];
  var all=rank(rows.map(function(r){return asToday(r,now);}).filter(function(r){return !r.stale;}));
  var top=all.slice(0,PUBLIC_TOP),mine=all.findIndex(function(r){return r.me;});
  return {rows:top,place:mine>=0?mine+1:null,of:all.length,meRow:mine>=PUBLIC_TOP?all[mine]:null};}

/* ---- groups ----------------------------------------------------------------------- */
async function countGroups(env,uid){return (await env.DB.prepare("SELECT COUNT(*) AS n FROM members WHERE user_id=?").bind(uid).first()).n;}
async function createGroup(req,env){
  var u=await who(req,env),b=await body(req),name=cleanName(b.name);
  if(await countGroups(env,u.id)>=MAX_GROUPS)fail("too_many_groups");
  var id=randomB64u(12),code=inviteCode(),now=Date.now();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO groups_(id,name,code,owner,created) VALUES(?,?,?,?,?)").bind(id,name,code,u.id,now),
    env.DB.prepare("INSERT INTO members(group_id,user_id,joined) VALUES(?,?,?)").bind(id,u.id,now)]);
  return {group:{id:id,name:name,code:code,n:1}};}
async function joinGroup(req,env){
  var u=await who(req,env),b=await body(req),code=codeOf(b.code);
  var g=await env.DB.prepare("SELECT * FROM groups_ WHERE code=?").bind(code).first();
  if(!g)fail("code_unknown",404);
  if(await env.DB.prepare("SELECT 1 AS x FROM members WHERE group_id=? AND user_id=?").bind(g.id,u.id).first())
    return {group:{id:g.id,name:g.name,code:g.code},already:true};
  if(await countGroups(env,u.id)>=MAX_GROUPS)fail("too_many_groups");
  if((await env.DB.prepare("SELECT COUNT(*) AS n FROM members WHERE group_id=?").bind(g.id).first()).n>=MAX_MEMBERS)fail("group_full");
  await env.DB.prepare("INSERT INTO members(group_id,user_id,joined) VALUES(?,?,?)").bind(g.id,u.id,Date.now()).run();
  return {group:{id:g.id,name:g.name,code:g.code}};}
async function dropIfEmpty(env,gid){
  var n=(await env.DB.prepare("SELECT COUNT(*) AS n FROM members WHERE group_id=?").bind(gid).first()).n;
  if(!n)await env.DB.prepare("DELETE FROM groups_ WHERE id=?").bind(gid).run();}
async function leaveGroup(req,env,gid){
  var u=await who(req,env);
  await env.DB.prepare("DELETE FROM members WHERE group_id=? AND user_id=?").bind(gid,u.id).run();
  await dropIfEmpty(env,gid);
  return {ok:true};}

/* ---- the automatic backup (js/engine/backup.js) -------------------------------------
   /b/<id>: id and the word that goes with it both come from the person's code, which never leaves the
   phone. Kept: the newest copy, and one from about a week before it, in case the newest was saved from
   a phone that had lost something. A copy is text (base64) in parts small enough for one row. */
var B_MAX=8e6,B_PART=9e5,B_NEW_A_DAY=500;
async function wordOf(req){var m=/^Bearer\s+([A-Za-z0-9_-]{43})$/.exec(req.headers.get("Authorization")||"");if(!m)fail("signed_out",401);return hashToken(m[1]);}
async function bRow(req,env,id){
  var h=await wordOf(req),r=await env.DB.prepare("SELECT * FROM backups WHERE id=?").bind(id).first();
  /* The same answer for no copy and the wrong word: which of the two is nobody's to learn. */
  return r&&r.word===h?{r:r,h:h}:{r:null,h:h,other:!!r};}
async function putBackup(req,env,id,url){
  var x=await bRow(req,env,id);if(x.other)fail("not_found",404);
  if(+(req.headers.get("Content-Length")||0)>B_MAX)fail("too_big",413);
  var data=await req.text(),now=Date.now(),r=x.r;
  if(data.length>B_MAX)fail("too_big",413);
  if(data.length<40||/[^A-Za-z0-9_-]/.test(data.slice(0,200)))fail("bad_data");
  if(!r){if((await env.DB.prepare("SELECT COUNT(*) AS n FROM backups WHERE made>?").bind(now-DAY).first()).n>=B_NEW_A_DAY)fail("busy",429);}
  /* Saved since by another phone with the same code: not written over unless it is asked for. */
  else if(!url.searchParams.get("over")&&+(url.searchParams.get("base")||0)!==r.at)fail("newer",409);
  if(r&&now<=r.at)now=r.at+1;
  var q=[],turn=r&&now-(r.old_at||r.made)>=7*DAY;
  if(turn)q.push(env.DB.prepare("DELETE FROM backup_parts WHERE id=? AND slot='old'").bind(id),env.DB.prepare("UPDATE backup_parts SET slot='old' WHERE id=? AND slot='now'").bind(id));
  else if(r)q.push(env.DB.prepare("DELETE FROM backup_parts WHERE id=? AND slot='now'").bind(id));
  for(var i=0,n=0;i<data.length;i+=B_PART,n++)q.push(env.DB.prepare("INSERT INTO backup_parts(id,slot,n,data) VALUES(?,'now',?,?)").bind(id,n,data.slice(i,i+B_PART)));
  q.unshift(r?env.DB.prepare("UPDATE backups SET at=?,old_at=? WHERE id=?").bind(now,turn?r.at:r.old_at,id)
    :env.DB.prepare("INSERT INTO backups(id,word,made,at,old_at) VALUES(?,?,?,?,NULL)").bind(id,x.h,now,now));
  await env.DB.batch(q);
  return {at:now};}
async function getBackup(req,env,id,url){
  var x=await bRow(req,env,id),old=!!url.searchParams.get("old");if(!x.r||old&&!x.r.old_at)fail("not_found",404);
  var l=(await env.DB.prepare("SELECT data FROM backup_parts WHERE id=? AND slot=? ORDER BY n").bind(id,old?"old":"now").all()).results;
  if(!l.length)fail("not_found",404);
  return {at:old?x.r.old_at:x.r.at,base:x.r.at,data:l.map(function(p){return p.data;}).join("")};}
async function deleteBackup(req,env,id){
  var x=await bRow(req,env,id);if(!x.r)return {ok:true};
  await env.DB.batch([env.DB.prepare("DELETE FROM backup_parts WHERE id=?").bind(id),env.DB.prepare("DELETE FROM backups WHERE id=?").bind(id)]);
  return {ok:true};}

/* ---- following along (js/engine/room.js) -----------------------------------------------
   /r/<id>/<slot>: id and word come from the key the two phones share, which is never sent here. */
var R_MAX=4e5,R_NEW_A_DAY=2000,R_KEEP=200*DAY,R_GONE=60*DAY,SAY=/^(sug|chg|msg|ans|need|join|say|done)$/,SUBS=4,SAY_GAP=20e3,SAY_DAY=30;
function locked(data,max){if(data.length>max)fail("too_big",413);if(data.length<30||/[^A-Za-z0-9_-]/.test(data))fail("bad_data");return data;}
async function roomOf(req,env,id){
  var h=await wordOf(req),r=await env.DB.prepare("SELECT * FROM rooms WHERE id=?").bind(id).first();
  if(r&&r.word!==h)fail("not_found",404);
  if(r&&r.gone)fail("gone",410);
  return {r:r,h:h};}
/* How many new places one address may ask for in a day: many people can share one, so it is generous. The address is
   kept only as a hash of it with the day, and goes the next day. */
var FROM_A_DAY=150;
async function notTooMany(req,env){
  var ip=req.headers.get("CF-Connecting-IP")||req.headers.get("X-Bunyan-From");if(!ip)return;
  var D=env.DB,day=Math.floor(Date.now()/DAY),k=await hashToken(day+"|"+ip+"|"+(await vapid(env)).jwk.d);
  await D.prepare("DELETE FROM asks WHERE day<?").bind(day).run();
  await D.prepare("INSERT INTO asks(k,day,n) VALUES(?,?,1) ON CONFLICT(k) DO UPDATE SET n=n+1").bind(k,day).run();
  if((await D.prepare("SELECT n FROM asks WHERE k=?").bind(k).first()).n>FROM_A_DAY)fail("busy",429);}
function later(ctx,p){p=p.catch(function(){});return ctx&&ctx.waitUntil?(ctx.waitUntil(p),null):p;}
async function putSlot(req,env,ctx,id,slot,url){
  if(+(req.headers.get("Content-Length")||0)>R_MAX)fail("too_big",413);
  var x=await roomOf(req,env,id),D=env.DB,now=Date.now(),data=locked(await req.text(),R_MAX),say=url.searchParams.get("say");
  if(!x.r){
    await notTooMany(req,env);
    if((await D.prepare("SELECT COUNT(*) AS n FROM rooms WHERE made>?").bind(now-DAY).first()).n>=R_NEW_A_DAY)fail("busy",429);
    /* Those nobody has written to for a long time go as new ones come. */
    await D.batch([D.prepare("DELETE FROM slots WHERE id IN (SELECT id FROM rooms WHERE seen<?)").bind(now-R_KEEP),D.prepare("DELETE FROM subs WHERE id IN (SELECT id FROM rooms WHERE seen<?)").bind(now-R_KEEP),
      D.prepare("DELETE FROM rooms WHERE seen<? OR gone=1 AND seen<?").bind(now-R_KEEP,now-R_GONE),
      D.prepare("INSERT INTO rooms(id,word,made,seen) VALUES(?,?,?,?) ON CONFLICT(id) DO NOTHING").bind(id,x.h,now,now)]);
    x=await roomOf(req,env,id);}
  await D.batch([D.prepare("INSERT INTO slots(id,slot,at,data) VALUES(?,?,?,?) ON CONFLICT(id,slot) DO UPDATE SET at=MAX(excluded.at,slots.at+1),data=excluded.data").bind(id,slot,now,data),
    D.prepare("UPDATE rooms SET seen=? WHERE id=?").bind(now,id)]);
  var at=(await D.prepare("SELECT at FROM slots WHERE id=? AND slot=?").bind(id,slot).first()).at;
  if(say&&SAY.test(say))await later(ctx,tell(env,id,slot==="t"?"c":"t",say));
  return {at:at};}
/* The phones on the other side that asked to be told: not twice in a breath, nor all day long. */
async function tell(env,id,slot,say){
  var D=env.DB,now=Date.now(),day=Math.floor(now/DAY),l=(await D.prepare("SELECT * FROM subs WHERE id=? AND slot=?").bind(id,slot).all()).results||[];
  await Promise.all(l.map(async function(s){
    var n=s.day===day?s.n:0;if(now-s.last<SAY_GAP||n>=SAY_DAY)return;
    var w=await D.prepare("UPDATE subs SET last=?,day=?,n=? WHERE id=? AND slot=? AND endpoint=? AND last=?").bind(now,day,n+1,id,slot,s.endpoint,s.last).run();
    /* Two at the same moment: the first tells. */
    if(!(w.meta&&w.meta.changes))return;
    var st=await sendPush(env,s,{k:say,l:s.lang});
    if(st===404||st===410)await D.prepare("DELETE FROM subs WHERE endpoint=?").bind(s.endpoint).run();}));}
/* What changed in any of them since each was last read: one question for a coach with many people. */
async function poll(req,env){
  var b=await body(req),l=Array.isArray(b.l)?b.l.slice(0,60):[],D=env.DB,out=[];
  l=l.filter(function(x){return x&&/^[A-Za-z0-9_-]{22}$/.test(x.id)&&/^[A-Za-z0-9_-]{43}$/.test(x.word)&&/^[tc]$/.test(x.slot);});
  if(!l.length)return {l:[]};
  var q=l.map(function(){return "?";}).join(),ids=l.map(function(x){return x.id;}),
    rs=(await D.prepare("SELECT id,word,gone FROM rooms WHERE id IN ("+q+")").bind(...ids).all()).results||[],
    ss=(await D.prepare("SELECT id,slot,at FROM slots WHERE id IN ("+q+")").bind(...ids).all()).results||[];
  var want=[];
  for(var i=0;i<l.length;i++){
    var x=l[i],r=rs.filter(function(y){return y.id===x.id;})[0],s=ss.filter(function(y){return y.id===x.id&&y.slot===x.slot;})[0];
    if(!r||r.word!==await hashToken(x.word))continue;
    if(r.gone)out.push({id:x.id,gone:1});else if(s&&s.at>(+x.since||0))want.push(x);}
  /* A few big ones at a time; the rest at the next look. */
  want=want.slice(0,20);
  if(want.length){
    var ds=(await D.prepare("SELECT id,slot,at,data FROM slots WHERE id IN ("+want.map(function(){return "?";}).join()+")").bind(...want.map(function(x){return x.id;})).all()).results||[];
    ds.forEach(function(d){if(want.some(function(x){return x.id===d.id&&x.slot===d.slot;}))out.push({id:d.id,at:d.at,data:d.data});});}
  return {l:out};}
/* Stopped by either: emptied at once. */
async function dropRoom(req,env,ctx,id,url){
  var h=await wordOf(req),D=env.DB,r=await D.prepare("SELECT word,gone FROM rooms WHERE id=?").bind(id).first(),by=url.searchParams.get("by");
  if(!r||r.word!==h||r.gone)return {ok:true};
  /* The other one is told, as well as seeing it in the app: "t" stopped sharing, or "c" stopped following. */
  var l=/^[tc]$/.test(by||"")?(await D.prepare("SELECT * FROM subs WHERE id=? AND slot=?").bind(id,by==="t"?"c":"t").all()).results||[]:[];
  await D.batch([D.prepare("DELETE FROM slots WHERE id=?").bind(id),D.prepare("DELETE FROM subs WHERE id=?").bind(id),D.prepare("UPDATE rooms SET gone=1,seen=? WHERE id=?").bind(Date.now(),id)]);
  if(l.length)await later(ctx,Promise.all(l.map(function(s){return sendPush(env,s,{k:by==="t"?"end":"left",l:s.lang});})));
  return {ok:true};}
async function putSub(req,env,id,slot){
  var x=await roomOf(req,env,id),b=await body(req),D=env.DB;if(!x.r)fail("not_found",404);
  if(!goodEndpoint(String(b.endpoint||""))||!/^[A-Za-z0-9_-]{87}$/.test(b.p256dh)||!/^[A-Za-z0-9_-]{22}$/.test(b.auth))fail("bad_data");
  await D.prepare("INSERT INTO subs(id,slot,endpoint,p256dh,auth,lang) VALUES(?,?,?,?,?,?) ON CONFLICT(id,slot,endpoint) DO UPDATE SET p256dh=excluded.p256dh,auth=excluded.auth,lang=excluded.lang")
    .bind(id,slot,b.endpoint,b.p256dh,b.auth,b.lang==="ar"?"ar":"en").run();
  /* The newest few phones. */
  await D.prepare("DELETE FROM subs WHERE id=? AND slot=? AND rowid NOT IN (SELECT rowid FROM subs WHERE id=? AND slot=? ORDER BY rowid DESC LIMIT "+SUBS+")").bind(id,slot,id,slot).run();
  return {ok:true};}
async function dropSub(req,env,id,slot){
  var x=await roomOf(req,env,id),b=await body(req);if(x.r)await env.DB.prepare("DELETE FROM subs WHERE id=? AND slot=? AND endpoint=?").bind(id,slot,String(b.endpoint||"")).run();
  return {ok:true};}

/* ---- an invitation: a short link, opened by one phone ----------------------------------- */
var I_MAX=15e4,I_DAYS=14,I_NEW_A_DAY=2000;
async function putInvite(req,env,id){
  if(+(req.headers.get("Content-Length")||0)>I_MAX)fail("too_big",413);
  var h=await wordOf(req),D=env.DB,now=Date.now(),data=locked(await req.text(),I_MAX);
  await notTooMany(req,env);
  await D.prepare("DELETE FROM invites WHERE until<?").bind(now-30*DAY).run();
  await D.prepare("UPDATE invites SET data='' WHERE data<>'' AND (until<? OR claimed<?)").bind(now,now-DAY).run();
  if((await D.prepare("SELECT COUNT(*) AS n FROM invites WHERE made>?").bind(now-DAY).first()).n>=I_NEW_A_DAY)fail("busy",429);
  if(await D.prepare("SELECT 1 AS x FROM invites WHERE id=?").bind(id).first())fail("used",410);
  await D.prepare("INSERT INTO invites(id,word,made,until,data) VALUES(?,?,?,?,?)").bind(id,h,now,now+I_DAYS*DAY,data).run();
  return {until:now+I_DAYS*DAY};}
/* The first phone to ask has it, and may ask again for a day (a connection lost on the way); no other can. */
async function takeInvite(req,env,id){
  var h=await wordOf(req),b=await body(req),D=env.DB,now=Date.now();if(!/^[A-Za-z0-9_-]{22}$/.test(b.claim||""))fail("bad_data");
  var c=await hashToken(b.claim);
  await D.prepare("UPDATE invites SET claim=?,claimed=? WHERE id=? AND word=? AND claim IS NULL AND until>?").bind(c,now,id,h,now).run();
  var r=await D.prepare("SELECT * FROM invites WHERE id=? AND word=?").bind(id,h).first();
  if(!r)fail("not_found",404);
  if(!r.claim)fail("expired",410);
  if(r.claim!==c||!r.data||r.claimed<now-DAY)fail("used",410);
  return {data:r.data};}
/* Taken in and kept by that phone, or called back by whoever sent it. */
async function dropInvite(req,env,id){
  var h=await wordOf(req);await env.DB.prepare("UPDATE invites SET data='',until=? WHERE id=? AND word=?").bind(Date.now(),id,h).run();
  return {ok:true};}

/* ---- the routes ------------------------------------------------------------------- */
async function route(req,env,ctx){
  var url=new URL(req.url),p=url.pathname.replace(/\/+$/,"").replace(/^\/api(?=\/)/,""),m=req.method;
  if(!env.RP_ID||!origins(env).length)fail("not_configured",500);
  if(m==="POST"&&p==="/auth/register/start")return registerStart(req,env);
  if(m==="POST"&&p==="/auth/register/finish")return registerFinish(req,env);
  if(m==="POST"&&p==="/auth/login/start")return loginStart(req,env);
  if(m==="POST"&&p==="/auth/login/finish")return loginFinish(req,env);
  if(m==="POST"&&p==="/auth/logout")return logout(req,env);
  if(m==="GET"&&p==="/me")return me(req,env);
  if(m==="PATCH"&&p==="/me")return patchMe(req,env);
  if(m==="DELETE"&&p==="/me")return deleteMe(req,env);
  if(m==="PUT"&&p==="/me/commit")return putCommit(req,env);
  if(m==="GET"&&p==="/board")return board(req,env,url);
  if(m==="POST"&&p==="/groups")return createGroup(req,env);
  if(m==="POST"&&p==="/groups/join")return joinGroup(req,env);
  var lg=/^\/groups\/([A-Za-z0-9_-]+)\/me$/.exec(p);
  if(m==="DELETE"&&lg)return leaveGroup(req,env,lg[1]);
  var bk=/^\/b\/([A-Za-z0-9_-]{22})$/.exec(p);
  if(bk&&m==="PUT")return putBackup(req,env,bk[1],url);
  if(bk&&m==="GET")return getBackup(req,env,bk[1],url);
  if(bk&&m==="DELETE")return deleteBackup(req,env,bk[1]);
  if(m==="POST"&&p==="/r/poll")return poll(req,env);
  if(m==="GET"&&p==="/push/key")return {key:(await vapid(env)).pub};
  var rm=/^\/r\/([A-Za-z0-9_-]{22})(?:\/([tc])(\/sub)?)?$/.exec(p);
  if(rm&&m==="PUT"&&rm[3])return putSub(req,env,rm[1],rm[2]);
  if(rm&&m==="DELETE"&&rm[3])return dropSub(req,env,rm[1],rm[2]);
  if(rm&&m==="PUT"&&rm[2])return putSlot(req,env,ctx,rm[1],rm[2],url);
  if(rm&&m==="DELETE"&&!rm[2])return dropRoom(req,env,ctx,rm[1],url);
  var iv=/^\/i\/([A-Za-z0-9_-]{22})$/.exec(p);
  if(iv&&m==="PUT")return putInvite(req,env,iv[1]);
  if(iv&&m==="POST")return takeInvite(req,env,iv[1]);
  if(iv&&m==="DELETE")return dropInvite(req,env,iv[1]);
  fail("not_found",404);}

export default {
  async fetch(req,env,ctx){
    if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors(req,env)});
    /* Only the app may call it from a browser. */
    var o=req.headers.get("Origin");
    if(o&&origins(env).indexOf(o)<0)return json(req,env,{error:"origin"},403);
    try{return json(req,env,await route(req,env,ctx));}
    catch(e){
      if(e instanceof Fail)return json(req,env,{error:e.code},e.status);
      return json(req,env,{error:"server"},500);}}};
export {asToday, cleanName, rank};
