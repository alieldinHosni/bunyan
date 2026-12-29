/* Bunyan — the coach's insights, in words
   What each insight from js/coach/ says and offers: a title, the reason in the person's
   own numbers, the action's label and what it does. Shared by Coach AI's cards and the
   coach chat, and kept out of both views. */
import {t, tm} from "../i18n/dict.js";
import {exName} from "../i18n/exnames.js";
import {S} from "../state.js";
import {fmtW} from "../units.js";

var LIFT={squat:"squat",bench:"bench press",deadlift:"deadlift",press:"overhead press",row:"row"};
function fill(s,o){Object.keys(o).forEach(function(k){s=s.split("{"+k+"}").join(o[k]);});return s;}
function muscleList(ms,key){
  return ms.map(function(x){return tm(x.m)+" "+x[key];}).join(S.prefs.lang==="ar"?"، ":", ");}
/* What an insight says and what it offers: [title, why, action label, action]. */
function words(c){
  var ex=c.name?exName(c.name):"";
  if(c.kind==="fatigue")return [fill(t("{ex} is feeling harder"),{ex:ex}),
    fill(t("The same {w} × {r} went from {a} to {b} out of 10 in effort over your last {n} workouts. You are probably tired, not weaker. A lighter week usually clears it."),
      {w:fmtW(c.w),r:c.r,a:c.from,b:c.to,n:c.points}),t("Take a lighter week"),"deload"];
  if(c.kind==="falling")return [fill(t("{ex} is going backwards"),{ex:ex}),
    c.work?fill(t("Your best set on it has been about {p}% lower for {n} weeks. That usually means you need rest, not that you lost strength. A lighter week usually brings it back."),{p:c.work,n:c.weeks}):
    fill(t("The most you could lift once, by our estimate, went from {a} to {b} over {n} weeks. That usually means you need rest, not that you lost strength. A lighter week usually brings it back."),
      {n:c.weeks,a:fmtW(c.peak),b:fmtW(c.latest)}),t("Take a lighter week"),"deload"];
  if(c.kind==="stall")return [fill(t("{ex} has stopped improving"),{ex:ex}),
    fill(t("No new best for {n} weeks, around {b}. A lighter week usually gets it moving again."),{n:c.weeks,b:fmtW(c.best)}),
    t("Take a lighter week"),"deload"];
  if(c.kind==="deload")return [fill(t("{ex}: the weight is too heavy for now"),{ex:ex}),
    fill(t("Three workouts in a row you did fewer than {lo} reps at {w}. Next time I suggest about 10% less for a week, then we build back up."),{lo:c.lo,w:fmtW(c.w)}),
    t("Got it"),"ok"];
  if(c.kind==="over")return [t("You may be training too much"),
    fill(t("Sets a week over the last {n} weeks: {list}. That is more than most people recover from. If you feel run down, do a little less here first."),
      {n:c.weeks,list:muscleList(c.muscles,"avg")}),t("Even out my week"),"balance"];
  if(c.kind==="under")return [t("You trained less than your plan"),
    fill(t("Sets you logged a week, over the last {n} weeks: {list}. Muscle usually needs more than that to grow, and your plan has more. Skipped sets or exercises are the usual reason."),
      {n:c.weeks,list:muscleList(c.muscles,"avg")}),t("Open my program"),"program"];
  if(c.kind==="weak"){var a=t(LIFT[c.a]),b=t(LIFT[c.b]);
    return [fill(t(c.side==="low"?"Your {a} is behind your {b}":"Your {a} is ahead of your {b}"),{a:a,b:b}),
      fill(t("Your {a} is about {p}% of your {b}; most lifters' sit between {lo}% and {hi}%. Leverages differ, so this may simply be how you are built. If it matters to you, more {a} practice closes the gap."),
        {a:a,b:b,p:Math.round(c.ratio*100),lo:Math.round(c.lo*100),hi:Math.round(c.hi*100)}),t("Got it"),"ok"];}
  return null;}
export {words};
