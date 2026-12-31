/* Bunyan — a sore body, said the way people say it.
   "Bad knees", "my shoulder keeps pulling", "ركبتي مزعلاني": pain without the word pain. Read as strength or
   weight questions they were answered with lifting numbers (the check-up, 31 Dec). plain() says them again in the
   words the pain answers know; carry() keeps what was said a message or two ago (pregnant, a birth, a condition a
   doctor treats, a sore joint) beside "can I still squat?". Pure: text in, text out. */
import {fold} from "./intent.js";

var EN="knee|shoulder|back|elbow|wrist|hip|ankle|neck|hamstring|calf|groin|quad|achilles",
  AR="ركبتي|ركبي|ركبتيا|كتفي|كتافي|ضهري|ظهري|كوعي|رسغي|معصمي|كاحلي|رقبتي|رقبه|وركي|رجلي|فخدي|سمانتي|دراعي";
var ONE={knee:"knee",calf:"calf"};
var HOW="(?:really |so |very |a bit |kinda |quite |always |pretty )*",
  RE=[
    [new RegExp("(?:^| )(?:my |both |both my )?("+EN+")(?:s|es)? (?:is|are|feels?|has been|have been|been|keeps?|gets?) "+HOW+"(?:bad|dodgy|killing me|acting up|messed up|shot|giving me trouble|bothering me|annoying me|not good|not great|wrecked|busted|cranky)(?= |$)")," my $1 hurts"],
    [new RegExp("(?:^| )(?:i have |ive got |i got |with |have |got )?(?:a |my |)(?:bad|dodgy|busted|messed up|wrecked|cranky) ("+EN+")(?:s|es)?(?= |$)(?! (?:day|days|workout|session|pump|form))")," my $1 hurts"],
    [new RegExp("(?:^| )(?:i |ive |i have )?(?:just |think i |may have |might have |probably )*(?:pulled|strained|tweaked|sprained) (?:a |my |the )(?:muscle in my |something in my )?("+EN+"|leg|arm|thigh|glute|chest|ab|abs|bicep|biceps)(?= |$)")," my $1 hurts"]],
  RB=[/ had (?:a|my|the|our) baby(?= |$)/," gave birth"],
  RA=[
    [new RegExp("(?:^| )("+AR+") (?:(?:جامد|اوي|جدا|كده|دايما) )*(?:بيشد|بتشد|شادد|شاده|مزعلاني|مزعلني|بتزعلني|تاعباني|تعباني|تاعبني|بتتعبني|بتنقح|بينقح|بتنغز|بينغز|بايظه|بايظ|مش مظبوطه|مش مظبوط)(?: (?:عليا|علي|جامد|اوي|جدا))*(?= |$)")," $1 بيوجعني"],
    [new RegExp("(?:^| )(?:شديت|شديت لي|اتشدت|اتشد|اتمزع|اتمزعت|لويت) (?:عندي )?(?:(?:ال)?عضله )?(?:في |ف )?("+AR+")(?= |$)")," $1 بيوجعني"],
    [/(?:^| )(?:ضغطي|الضغط عندي) (?:دايما )?(?:عالي|مرتفع|بيعلي)(?= |$)/," عندي ضغط عالي"]];

/* The message in plain words, or "" when there is nothing to change. */
function plain(q){
  var raw=String(q||""),ar=/[\u0600-\u06FF]/.test(raw),f=" "+fold(raw).replace(/[’'?؟.,!،]/g,"").replace(/\s+/g," ").trim(),o=f;
  if(f.length>200)return "";
  (ar?RA:RE.concat([RB])).forEach(function(x){f=f.replace(x[0],x[1]);});
  return f===o?"":f.trim();}

var CARRY=[
  ["preg",/(^| )(i am|im|i m|i think im) (\S+ ){0,3}pregnan|(^| )(انا |و)?حامل( |$)/,"im pregnant ","انا حامل "],
  ["birth",/(^| )(i |ive |i have |just |we )+(just )?(had (a|my|the|our) (baby|c section|cesarean|caesarean)|gave birth|given birth|delivered)|(^| )(انا )?(لسه )?(ولدت|والده)( |$)/,"i gave birth recently ","ولدت من قريب "]];
var OTHER=/(^| )(my|his|her) (wife|sister|friend|girlfriend|partner)|(^| )(مراتي|اختي|صاحبتي)( |$)/;
/* What an earlier message said that the next question must not forget: {k, en, ar} or null. */
function told(q){var f=" "+fold(String(q||"")).replace(/[’'?؟.,!،]/g,"").replace(/\s+/g," ").trim();
  if(OTHER.test(f))return null;
  var m=CARRY.filter(function(x){return x[1].test(f);})[0];return m?{k:m[0],en:m[2],ar:m[3]}:null;}

export {plain, told};
