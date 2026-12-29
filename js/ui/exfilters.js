/* Bunyan — the exercise filters, shared by the library (Training → Exercises) and the
   picker that adds or swaps an exercise (3.66; owner, 22 Dec: the reference's library).

   In place of two rows of word pills:
   - a rail of muscles, each drawn: Bunyan's own figure with that muscle lit, and, where
     the coach's recovery model (js/engine/recovery.js) says it is still recovering, how
     far along it is. A tap filters to it; a second tap clears it. The library's rail
     starts with Favourites.
   - one Equipment button with the kit drawn (js/data/gearart.js), opening a tray of the
     kinds of kit in place, not another sheet over the picker.
   - in the library, Done before and the grid or list view beside it. */
import {t, tm} from "../i18n/dict.js";
import {EQUIP, exRec, HEART, LIB, LIB_KINDS, MUSCLES} from "../data/exercises.js";
import {bodyView} from "../data/bodymap.js";
import {tabler} from "../data/tabler.js";
import {gearArt, itemArt, ITEMS, KITGROUPS, needsOf} from "../data/gearart.js";
import {glyph} from "./glyphs.js";
import {muscleStatus} from "../engine/recovery.js";
import {S, split} from "../state.js";
import {esc, today} from "../util.js";
import {seg, V} from "./view.js";

/* Which figure, and which half of it, shows a muscle best. */
var MFRAME={Chest:["f","upper"],Back:["b","upper"],Shoulders:["f","upper"],Biceps:["f","upper"],Triceps:["b","upper"],
  Forearms:["f","upper"],Core:["f","upper"],Neck:["f","upper"],Quads:["f","legs"],Hamstrings:["b","legs"],Glutes:["b","legs"],
  Calves:["b","legs"],Adductors:["f","legs"]};
var MICON={Cardio:"heartbeat",Sports:"run"};
function muscleFig(m,cls){
  if(MICON[m])return '<svg class="mfig-i'+(cls?" "+cls:"")+'" viewBox="0 0 24 24" aria-hidden="true">'+tabler(MICON[m])+'</svg>';
  var f=MFRAME[m]||["f","upper"],lit={};lit[m]="p";return bodyView(lit,f[0],f[1],"",cls||"");}
/* Each muscle's readiness today, as a percentage in the model's quarter steps; a muscle
   the model has nothing against is ready (100). */
function readyMap(){
  var r={};try{muscleStatus(split(),today()).list.forEach(function(x){r[x.m]=x.pct;});}catch(e){}
  return r;}
function tone(p){return p>=70?"mid":"low";}

function muscleRail(withFav){
  var rd=readyMap(),h='<div class="mrail" role="group" aria-label="'+esc(t("Muscle"))+'" data-k="mrail">';
  if(withFav){var fo=V.exw==="favs";
    h+='<button class="mtile mtile-fav'+(fo?" a":"")+'" data-exw="'+(fo?"all":"favs")+'" aria-pressed="'+fo+'">'
     +'<span class="mtile-f">'+HEART.replace('class="heart"','class="heart mfig-i"')+'</span>'
     +'<span class="mtile-n">'+esc(t("Favourites"))+(S.favs&&S.favs.length?' <b class="num">'+S.favs.length+'</b>':'')+'</span></button>';}
  MUSCLES.forEach(function(m){
    var on=V.exm===m,p=rd[m];
    h+='<button class="mtile'+(on?" a":"")+'" data-exm="'+(on?"All":m)+'" aria-pressed="'+on+'"'
     +' aria-label="'+esc(tm(m)+(p!=null?", "+t("{n}% recovered").replace("{n}",p):""))+'">'
     +'<span class="mtile-f">'+muscleFig(m,"mtile-b")+(p!=null?'<span class="mtile-r num '+tone(p)+'">'+p+'%</span>':'')+'</span>'
     +'<span class="mtile-n">'+esc(tm(m))+'</span></button>';});
  return h+'</div>';}

/* The bar under the rail. lib: the library's own controls as well. */
function exBar(lib){
  var h='<div class="exbar" data-k="exbar">';
  if(lib){var dn=V.exw==="done";
    h+='<button class="pill'+(dn?" a":"")+'" data-exw="'+(dn?"all":"done")+'" aria-pressed="'+dn+'">'+esc(t("Done before"))+'</button>';}
  var any=V.exe==="All";
  h+='<button class="pill exbar-g'+(any?"":" a")+'" data-exeopen="1" aria-expanded="'+!!V.exeOpen+'">'
   +gearArt(any?"Barbell":V.exe,"exbar-i")+'<span>'+esc(any?t("Equipment"):t(V.exe))+'</span><svg class="exbar-c" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(V.exeOpen?"M6 15l6 -6l6 6":"M6 9l6 6l6 -6")+'"/></svg></button>';
  if(lib){var grid=!(S.prefs&&S.prefs.exgrid===false);
    h+='<button class="icobtn exbar-n" data-customex="1" aria-label="'+esc(t("Create an exercise"))+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>';
    h+='<button class="icobtn exbar-v" data-exgrid="1" aria-pressed="'+grid+'" aria-label="'+esc(t(grid?"Show as a list":"Show as a grid"))+'">'
     +'<svg viewBox="0 0 24 24" aria-hidden="true">'+(grid
       ?'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'
       :'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>')+'</svg></button>';}
  h+='</div>';
  if(V.exeOpen)h+='<div class="extray" role="group" aria-label="'+esc(t("Equipment"))+'" data-k="extray">'
    +["All"].concat(EQUIP).map(function(q){var on=V.exe===q;
      return '<button class="extray-t'+(on?" a":"")+'" data-exe="'+q+'" aria-pressed="'+on+'">'
       +(q==="All"?'<svg class="gart" viewBox="0 0 48 48" aria-hidden="true"><circle cx="16" cy="16" r="6"/><circle cx="32" cy="16" r="6"/><circle cx="16" cy="32" r="6"/><circle cx="32" cy="32" r="6"/></svg>':gearArt(q))
       +'<span>'+esc(q==="All"?t("Any"):t(q))+'</span></button>';}).join("")+'</div>';
  return h;}

/* A separate browse filter, not shared with the add/swap picker. */
function kindRail(){
  return '<div class="libfilters" role="group" aria-label="'+esc(t("Training"))+'" data-k="exkindrail">'
    +["All"].concat(LIB_KINDS).map(function(k){var on=V.exkind===k;
      return '<button class="pill'+(on?" a":"")+'" data-exkind="'+k+'" aria-pressed="'+on+'">'+esc(t(k))+'</button>';
    }).join("")+'</div>';
}
/* Only a selected muscle has a role; the add/swap picker retains its primary-only
   matching and never shows this control. */
function muscleRoleRail(){
  if(V.exm==="All")return "";
  return seg({items:[["primary",t("Primary")],["secondary",t("Secondary")],["either",t("Either")]],
    value:V.exrole,attr:"exrole",label:t("Muscle role"),soft:true,cls:"exrole"});
}
export {exBar, kindRail, muscleFig, muscleRail, muscleRoleRail, readyMap, MFRAME};

/* ---- the equipment library, to choose from (4.63; js/data/gearart.js) ----
   One list for My equipment and for the assessment: a search field, then the items by group, each a
   tile with its drawing. A tap turns it on or off where it is, so nothing moves under the finger.
   Searching shows what matches, by its name or by what else people call it, in English or Arabic. */
function kitNorm(x){return String(x||"").toLowerCase().replace(/[\u064B-\u0652\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/-/g," ").replace(/\s+/g," ").trim();}
/* Every word typed is in its name or its other names. */
function kitFind(q){
  var ws=kitNorm(q).split(" ").filter(Boolean).map(function(w){return w.length>3?w.replace(/s$/,""):w;});
  return ITEMS.filter(function(x){var h=kitNorm([x[1],t(x[1]),x[4],x[2]].join(" "));return ws.every(function(w){return h.indexOf(w)>=0;});});}
function kitTile(x,have,sub){
  var on=have.indexOf(x[0])>=0;
  return '<button class="extray-t kit-t'+(on?" a":"")+'" data-k="kit:'+x[0]+'" data-kit="'+x[0]+'" aria-pressed="'+on+'">'+itemArt(x[0])+'<span>'+esc(t(x[1]))+'</span>'
   +(sub?'<small>'+esc(t(sub===1?"1 exercise":"{n} exercises").replace("{n}",sub))+'</small>':'')
   +(on?'<i class="kit-on" aria-hidden="true">'+glyph("check")+'</i>':'')+'</button>';}
function kitGrid(l,have,count){return '<div class="extray">'+l.map(function(x){return kitTile(x,have,count&&count[x[0]]);}).join("")+'</div>';}
/* How many exercises of the library each item is part of. */
var USES={k:null,v:null};
function kitUses(){
  if(USES.k===LIB)return USES.v;
  var c={};LIB.forEach(function(l){var k=needsOf(l[0],exRec(l[0]));if(k)k.split(/[ \/]/).forEach(function(id){c[id]=(c[id]||0)+1;});});
  USES={k:LIB,v:c};return c;}
/* Three ways to look at it, in the phone's own menu. */
function kitSort(){
  var v=V.kitsort||"type";
  var by=[["type","By type"],["az","A to Z"],["uses","Most exercises"]];
  return '<label class="kit-s"><b>'+esc(t(by.filter(function(o){return o[0]===v;})[0][1]))+'</b><span class="ico ico-chev" aria-hidden="true"></span><select id="kitsort" aria-label="'+esc(t("Sort"))+'">'+by.map(function(o){return '<option value="'+o[0]+'"'+(v===o[0]?' selected':'')+'>'+esc(t(o[1]))+'</option>';}).join("")+'</select></label>';}
/* A gym's own things are closed until asked for: a page for a home stays short. */
var SHUT={"Machines":1,"Cardio":1,"Strength and conditioning":1};
function kitField(q,id){
  return '<div class="libq kit-q"><span class="ico ico-search" aria-hidden="true"></span><input id="'+id+'" type="search" value="'+esc(q||"")+'" placeholder="'+esc(t("Search equipment"))+'" aria-label="'+esc(t("Search equipment"))+'" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="search"></div>';}
/* mine: what they had when the page opened, first; it stays there while the page is open, so a tap
   moves nothing. */
function kitList(have,q,mine){
  if(kitNorm(q)){var f=kitFind(q);
    return f.length?kitGrid(f,have):'<p class="tiny">'+esc(t("Nothing by that name. Try another word, or the closest thing to it."))+'</p>';}
  var own=ITEMS.filter(function(x){return mine&&mine.indexOf(x[0])>=0;}),rest=ITEMS.filter(function(x){return own.indexOf(x)<0;}),
    h=own.length?'<h3 class="kit-g">'+esc(t("You have"))+'</h3>'+kitGrid(own,have):"",by=V.kitsort;
  if(by==="az"||by==="uses"){
    var u=kitUses(),lang=S.prefs&&S.prefs.lang==="ar"?"ar":"en";
    rest=rest.slice().sort(function(a,b){return (by==="uses"?(u[b[0]]||0)-(u[a[0]]||0):0)||t(a[1]).localeCompare(t(b[1]),lang);});
    return h+(own.length?'<h3 class="kit-g">'+esc(t(by==="az"?"A to Z":"Most exercises"))+'</h3>':'')+kitGrid(rest,have,by==="uses"?u:null);}
  return h+KITGROUPS.map(function(g){
    var l=rest.filter(function(x){return x[2]===g;});if(!l.length)return "";
    if(!SHUT[g])return '<h3 class="kit-g">'+esc(t(g))+'</h3>'+kitGrid(l,have);
    var open=!!(V.kitopen||{})[g],on=l.filter(function(x){return have.indexOf(x[0])>=0;}).length;
    return '<section class="kit-s'+(open?' open':'')+'" data-k="ks:'+esc(g)+'"><h3 class="kit-g"><button class="kit-o" data-kitg="'+esc(g)+'" aria-expanded="'+open+'"><span>'+esc(t(g))+'</span><small class="num">'+(on?on+"/":"")+l.length+'</small><span class="ico ico-chev" aria-hidden="true"></span></button></h3>'+(open?kitGrid(l,have):"")+'</section>';}).join("");}
/* have: the ids chosen; q: what is typed in the field, whose id is given. */
function kitPicker(have,q,id){return kitField(q,id)+'<div class="kit-l" data-k="kitl">'+kitList(have,q)+'</div>';}
/* Typed: only the list is drawn again (CLAUDE.md, no whole screen for a small change). */
function kitFilter(root,have,q,mine){var l=root&&root.querySelector(".kit-l");if(l)l.innerHTML=kitList(have,q,mine);}
export {kitSort, kitField, kitFilter, kitFind, kitList, kitPicker};
