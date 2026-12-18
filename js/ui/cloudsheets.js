/* Bunyan — the account and the commitment board, as screens (owner, 17 Dec).
   Nothing here shows until the server's address is set (js/data/cloud.js) and the
   browser can make passkeys (js/engine/cloud.js cloudOn): no button that cannot work.

   - Progress → Habits, at the top: your own commitment, and a way to the board.
   - The board (sheet "board"): one tab per group and one for everyone. Each row: the
     place, the name, weeks kept in a row, the share of the last four weeks' planned
     days kept, and this week so far. Ranked by weeks kept, then by that share: how well
     each person keeps their OWN plan, so three days a week ranks with six.
   - The account (sheet "account", from Profile): make one with a passkey, or sign in;
     signed in, the name, the public board, signing out and deleting.

   What leaves the phone is said where the choice is made, in the person's words. The
   board's last answer is kept, so offline it still shows, with when it was read. */
import {boardOf, cloudOn, me, myGroups, signedIn} from "../engine/cloud.js";
import {commitNow} from "../engine/stats.js";
import {t} from "../i18n/dict.js";
import {esc} from "../util.js";
import {glyph} from "./glyphs.js";
import {V} from "./view.js";

var num=function(x){return '<b class="num">'+esc(String(x))+'</b>';};
var pct=function(x){return '<b class="num">'+esc(String(x))+'%</b>';};
/* "2 weeks kept" and the share, as the board and Profile both say it. */
function weeksWord(n){return t(n===1?"week kept":"weeks kept");}
function ago(ms){
  var m=Math.round((Date.now()-ms)/60e3);
  if(m<2)return t("just now");
  if(m<60)return t("{n} min ago").replace("{n}",m);
  var h=Math.round(m/60);if(h<24)return t("{n} h ago").replace("{n}",h);
  return t("{n} days ago").replace("{n}",Math.round(h/24));}

/* The key of the board on show: a group the person is in, else the public one. */
function boardKey(){
  var gs=myGroups(),k=V.cbk;
  if(k==="public"||gs.some(function(g){return g.id===k;}))return k;
  return gs.length?gs[0].id:"public";}

/* ---- Progress → Habits ------------------------------------------------------------ */
function habitsCommit(){
  if(!cloudOn())return "";
  var c=commitNow(),h='<div class="pglbl"><h2>'+esc(t("Commitment"))+'</h2></div><div class="pgcard cbcard">';
  h+='<div class="pgstats3">'
   +'<div>'+num(c.streak)+'<small>'+esc(weeksWord(c.streak))+'</small></div>'
   +'<div>'+pct(c.rate4)+'<small>'+esc(t("kept, last 4 weeks"))+'</small></div>'
   +'<div>'+num(c.done+"/"+c.need)+'<small>'+esc(t("this week"))+'</small></div></div>';
  if(!signedIn())
    h+='<p class="pgnote">'+esc(t("Compare how well you keep your plan with friends, or with everyone who chooses to."))+'</p>'
     +'<button class="btn" data-sheet="account">'+esc(t("Sign in to compare"))+'</button>';
  else{
    var k=boardKey(),b=boardOf(k),place=null;
    if(b&&b.rows){b.rows.forEach(function(r,i){if(r.me)place=i+1;});}
    if(place)h+='<p class="pgnote">'+esc(t("You are {n} of {m} on {b}.")).replace("{n}",num(place)).replace("{m}",num(b.rows.length))
      .replace("{b}",esc(k==="public"?t("the public board"):(myGroups().filter(function(g){return g.id===k;})[0]||{}).name||""))+'</p>';
    h+='<button class="btn" data-cboard="1">'+esc(t("Open the commitment board"))+'</button>';}
  return h+'</div>';}

/* ---- the board ---------------------------------------------------------------------- */
function rowHtml(r,i){
  if(r.none)return '<li class="cbrow'+(r.me?' me':'')+'"><span class="cbrank" aria-hidden="true">–</span>'
    +'<span class="cbname"><span class="cbn">'+esc(r.name)+'</span><small>'+esc(t("No figures yet"))+'</small></span></li>';
  return '<li class="cbrow'+(r.me?' me':'')+'">'
   +'<span class="cbrank num">'+(i+1)+'</span>'
   +'<span class="cbname"><span class="cbn">'+esc(r.name)+(r.me?' <small class="cbyou">'+esc(t("you"))+'</small>':'')+'</span>'
   +'<small>'+esc(t("This week"))+' '+num(r.done+"/"+r.need)+'</small></span>'
   +'<span class="cbfig" aria-label="'+esc(r.streak+" "+weeksWord(r.streak))+'">'+glyph("flame")+num(r.streak)+'</span>'
   +'<span class="cbfig" aria-label="'+esc(r.rate4+"% "+t("of planned days, last 4 weeks"))+'">'+pct(r.rate4)+'</span></li>';}
/* The columns' names: without them a 9 and a 100% say nothing. */
function HEAD(){return '<li class="cbrow cbhead" aria-hidden="true"><span></span><span></span>'
  +'<span class="cbfig">'+esc(t("Weeks"))+'</span><span class="cbfig">'+esc(t("4 weeks"))+'</span></li>';}
function boardSheet(){
  var gs=myGroups(),k=boardKey(),b=boardOf(k),u=me()||{},h='<h2>'+esc(t("Commitment board"))+'</h2>'
   +'<p class="tiny cbsub">'+esc(t("Ranked by weeks kept in a row, then by the share of planned days kept over the last four weeks. Everyone is measured against their own plan."))+'</p>';
  h+='<div class="aschips cbtabs" role="tablist">'
   +gs.map(function(g){return '<button class="aschip'+(g.id===k?' on':'')+'" role="tab" aria-selected="'+(g.id===k)+'" data-cbk="'+esc(g.id)+'">'+esc(g.name)+'</button>';}).join("")
   +'<button class="aschip'+(k==="public"?' on':'')+'" role="tab" aria-selected="'+(k==="public")+'" data-cbk="public">'+esc(t("Everyone"))+'</button></div>';
  if(k==="public"&&!u.public)
    h+='<div class="pgcard cbopt"><p class="pgnote">'+esc(t("You are not on the public board. Your name and your commitment figures would show to everyone who signs in."))+'</p>'
     +'<button class="btn g" data-cbpublic="1">'+esc(t("Show me on the public board"))+'</button></div>';
  if(V.cberr)h+='<p class="pgnote cberr" role="status">'+esc(V.cberr)+'</p>';
  if(!b)h+='<p class="pgnote" role="status">'+esc(t(V.cbload?"Loading…":"Not loaded yet."))+'</p>';
  else{
    var rows=b.rows||[];
    if(!rows.length)h+='<p class="pgnote">'+esc(t(k==="public"?"Nobody is on the public board yet.":"Nobody in this group has figures yet."))+'</p>';
    else h+='<ol class="cblist">'+HEAD()+rows.map(rowHtml).join("")+'</ol>';
    if(k==="public"&&b.meRow)h+='<ol class="cblist cbme" start="'+b.place+'">'+rowHtml(b.meRow,b.place-1)+'</ol>';
    if(k==="public"&&b.of)h+='<p class="tiny">'+esc(t("{n} people on the public board.")).replace("{n}",num(b.of))+'</p>';
    h+='<p class="tiny cbat">'+esc(t("Updated {t}")).replace("{t}",esc(ago(b.at)))+'</p>';}
  if(k!=="public"){
    var g=gs.filter(function(x){return x.id===k;})[0];
    if(g)h+='<div class="pgcard cbinv"><div class="cbinv-h"><span>'+esc(t("Invite code"))+'</span><b class="num cbcode" dir="ltr">'+esc(g.code.slice(0,4)+"-"+g.code.slice(4))+'</b></div>'
      +'<button class="btn g" data-cbshare="'+esc(g.id)+'">'+esc(t("Send the invite"))+'</button>'
      +'<button class="btn d sm" data-cbleave="'+esc(g.id)+'">'+esc(t("Leave this group"))+'</button></div>';}
  else if(u.public)h+='<button class="btn d sm" data-cbpublic="0">'+esc(t("Take me off the public board"))+'</button>';
  h+='<div class="cbacts"><button class="btn g" data-cbnew="1">'+esc(t("New group"))+'</button>'
   +'<button class="btn g" data-cbjoin="1">'+esc(t("Join with a code"))+'</button></div>';
  return h;}

/* ---- the account -------------------------------------------------------------------- */
var SHARED="Only your name and your commitment figures are shared: weeks kept, the share of planned days kept, and this week's count. Your workouts, weights, food and photos stay on this phone.";
function accountSheet(){
  var h='<h2>'+esc(t("Account"))+'</h2>',busy=!!V.cbbusy;
  if(!signedIn()){
    h+='<p class="tiny cbsub">'+esc(t("An account lets you compare your commitment with friends. There is no password: a passkey on this phone signs you in with Face ID, a fingerprint or the phone's code."))+'</p>'
     +'<p class="pgnote">'+esc(t(SHARED))+'</p>'
     +'<label class="aflbl" for="cbname">'+esc(t("Your name on the board"))+'</label>'
     +'<input id="cbname" class="dlg-in" maxlength="24" autocomplete="nickname" enterkeyhint="done" value="'+esc(V.cbname||"")+'">'
     +'<button class="btn" data-cbsignup="1"'+(busy?' disabled':'')+'>'+esc(t("Create account"))+'</button>'
     +'<button class="btn g" data-cbsignin="1"'+(busy?' disabled':'')+'>'+esc(t("I have an account: sign in"))+'</button>';
    if(V.cberr)h+='<p class="pgnote cberr" role="status">'+esc(V.cberr)+'</p>';
    return h;}
  var u=me()||{};
  h+='<div class="sg-list">'
   +'<button class="srow" data-cbrename="1"><span class="gtile">'+glyph("person")+'</span><span class="srow-t"><span class="srow-n">'+esc(u.name||"")+'</span><span class="srow-s">'+esc(t("Your name on the board"))+'</span></span><span class="ico ico-chev" aria-hidden="true"></span></button>'
   +'<button class="srow" data-cbpublic="'+(u.public?0:1)+'" role="switch" aria-checked="'+(u.public?"true":"false")+'"><span class="gtile">'+glyph("people")+'</span><span class="srow-t"><span class="srow-n">'+esc(t("On the public board"))+'</span><span class="srow-s">'+esc(t("Everyone who signs in can see your name and figures"))+'</span></span><span class="tgl'+(u.public?' on':'')+'" aria-hidden="true"><i></i></span></button>'
   +'</div>'
   +'<p class="pgnote">'+esc(t(SHARED))+'</p>';
  if(V.cberr)h+='<p class="pgnote cberr" role="status">'+esc(V.cberr)+'</p>';
  h+='<button class="btn g" data-cbout="1">'+esc(t("Sign out on this phone"))+'</button>'
   +'<button class="btn d sm" data-cbdelete="1">'+esc(t("Delete account"))+'</button>';
  return h;}

/* The sheets this module writes, or null for any other. */
function cloudSheet(name){
  if(name==="board")return boardSheet();
  if(name==="account")return accountSheet();
  return null;}

export {boardKey, cloudSheet, habitsCommit};
