/* Bunyan — the road to the goal weight, in words (3.81; its card went with the Coach tab, 5.08)
   roadLine(): the plan's date and the pace the scale shows, in
   one sentence, for Body's goal row; paceSays(): the pace alone, for the line under the person on
   Profile. Both read js/engine/forecast.js, so
   the date is one date everywhere. */
import {t} from "../i18n/dict.js";
import {forecast, monthOf, when} from "../engine/forecast.js";
import {toDisp, wUnit} from "../units.js";
import {r1} from "../util.js";

function kg(w){return r1(toDisp(w))+" "+wUnit();}
function up1(s){return s.charAt(0).toUpperCase()+s.slice(1);}
/* The pace, as a date or a span of months when its ends differ. */
function paceSays(f,mid){
  var n=f.now,cap1=mid?function(s){return s;}:up1;if(!n)return "";
  if(n.away)return t(mid?"moving away from it":"Moving away from it");
  if(n.flat)return t(mid?"not moving yet":"Not moving yet");
  if(n.level!=null)return t(mid?"levels off near {w}":"Levels off near {w}").replace("{w}",kg(n.level));
  if(n.days==null)return t(mid?"more than two years":"More than two years");
  var a=n.early!=null?monthOf(f.date(n.early)):null,b=n.late!=null?monthOf(f.date(n.late)):null;
  if(n.late==null)return t("{d}, or later").replace("{d}",cap1(when(f.date(n.days))));
  return a&&b&&a!==b&&n.days>45?t("{a} to {b}").replace("{a}",a).replace("{b}",b):cap1(when(f.date(n.days)));}
function roadLine(){
  var f=forecast();
  if(f.kind==="low")return t("Under the healthy range for your height, which starts at {w}.").replace("{w}",kg(f.minW));
  if(f.kind==="against")return t("Your food target does not lead there.");
  if(f.kind!=="road")return "";
  var pl=f.plan.days!=null?when(f.date(f.plan.days)):"";
  if(!f.now)return pl?t("On your plan: {w}.").replace("{w}",pl):"";
  return t("At your pace: {w}.").replace("{w}",paceSays(f,1))+(pl?" "+t("On your plan: {w}.").replace("{w}",pl):"");}

export {roadLine, paceSays};
