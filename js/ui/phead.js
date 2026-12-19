/* Bunyan — a page's header (owner, 19 Dec, from the other app's pages: "combine the good
   things that we have with the good things in the screenshots")
   The person at the start (it opens Profile, as the greeting's does), the page's name
   large and bold, and at the end a few line icons for what the page does most (a month,
   the settings). No subtitle: the page says what it is by what it shows.

   phead(title, icons, o): icons [[attrs, label, path on the 24 grid], …]; o.cls, o.k, and
   o.art: the page's own drawing, kept small beside the name (Food's loaf). */
import {t} from "../i18n/dict.js";
import {curProfile, S} from "../state.js";
import {esc} from "../util.js";
import {glyph} from "./glyphs.js";
import {avatar} from "./settings.js";

var PI={
  calendar:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"/>',
  gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8l1.6 2.3 2.7-.6.6 2.7 2.3 1.6-1.3 2.4 1.3 2.4-2.3 1.6-.6 2.7-2.7-.6L12 21.2l-1.6-2.3-2.7.6-.6-2.7-2.3-1.6 1.3-2.4-1.3-2.4 2.3-1.6.6-2.7 2.7.6z"/>',
  share:'<path d="M14 5l6 6-6 6M20 11h-7a8 8 0 0 0-8 8"/>',
  list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'};

function ownName(){var n=(curProfile().name||"").trim();return n&&n!=="Me"?n:"";}
function phead(title,icons,o){
  o=o||{};var name=ownName();
  return '<div class="phead'+(o.cls?' '+o.cls:'')+'" data-k="'+esc(o.k||"phead")+'">'
   +'<button class="phead-av" data-prof="1" aria-label="'+esc(t("Profile"))+'">'+(S.profile&&(S.profile.photo||name)?avatar(name,"",true):glyph("person"))+'</button>'
   +'<h1 class="phead-t">'+esc(title)+'</h1>'
   +(o.art||'')+'<span class="phead-acts">'+(icons||[]).map(function(ic){
     return '<button class="phead-ic" '+ic[0]+' aria-label="'+esc(ic[1])+'"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+(PI[ic[2]]||ic[2])+'</svg></button>';}).join("")
   +'</span></div>';}

export {phead};
