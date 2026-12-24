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
import {EQUIP, HEART, LIB_KINDS, MUSCLES} from "../data/exercises.js";
import {bodyView} from "../data/bodymap.js";
import {tabler} from "../data/tabler.js";
import {gearArt} from "../data/gearart.js";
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
