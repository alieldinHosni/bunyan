/* Bunyan — bidi
   Keeps figures readable inside Arabic.

   In a right-to-left paragraph the browser reorders the neutral characters around a
   number: "+1.1" comes out as "1.1+", "47 g / 150 g" as "g / 150 g 47", and "6 / 12"
   as "12 / 6". Every figure in the app is written with Latin digits and, mostly, Latin
   units, so the fix is the same everywhere: a figure — its sign, digits, unit, and any
   "/ ×  –  :" joining it to the next figure — is one left-to-right run, isolated from
   the Arabic around it.

   isolateNums() does that to a view's HTML on its way into the DOM, in Arabic only,
   with <bdi dir="ltr"> — not a span, which rules such as ".fmac2-v span" would style. It
   touches text between tags and never markup, attributes or entities, and it skips
   <svg> (its <text> cannot hold a span), <option>, <textarea>, <script> and <style>.
   A figure followed by an Arabic unit ("83.9 كجم") isolates the digits only, so the
   unit stays where Arabic puts it.

   Figures split across elements (<b>6</b><small>/ 12</small>) cannot be seen from
   here; the views wrap those in .num, which the stylesheet isolates the same way.
   Imports nothing. */

var UNIT = "(?:kcal|cal|kg|lb|ml|km|cm|min|sec|reps?|g|L|l|m|s|h|%)";
var FIG = "(?:[+\\-−±~↑↓≈]\\s?){0,2}\\d+(?:[.,]\\d+)*(?:\\s?" + UNIT + "(?![A-Za-z]))?";
var JOIN = "\\s?[/×x–\\-:]\\s?";
var RUN = new RegExp(FIG + "(?:" + JOIN + FIG + ")*", "g");
var VOID = /^(br|img|input|hr|meta|link|source|path|circle|rect|line|use|wbr)$/i;
var SKIP = /^<(\/?)(svg|option|textarea|script|style)\b/i;

function wrapText(txt){
  /* Entities stay whole: "&#39;" has digits in it. */
  return txt.split(/(&#?\w+;)/).map(function(part, i){
    if (i % 2) return part;
    return part.replace(RUN, function(m){
      /* A bare one- or two-digit number with nothing round it cannot be reordered. */
      if (/^\d{1,2}$/.test(m)) return m;
      return '<bdi dir="ltr">' + m + '</bdi>';
    });
  }).join("");
}

/* Counted things say their number the way Arabic does: تمرين واحد, تمرينين, 3 to 10
   the plural, 11 to 99 the singular in the accusative (يومًا), a whole hundred the plain
   singular. The dictionary writes "{n} أيام" once and this puts the figure right, wherever
   it is drawn. Listed as [one, two, few, many]; only words that are always a count here.
   The figure may sit in its own element ("<b>12</b> أيام"). */
var COUNT = [
  ["يوم", "يومين", "أيام", "يومًا"], ["أسبوع", "أسبوعين", "أسابيع", "أسبوعًا"], ["تمرين", "تمرينين", "تمارين", "تمرينًا"],
  ["مجموعة", "مجموعتين", "مجموعات", "مجموعة"], ["عدّة", "عدّتين", "عدّات", "عدّة"], ["حصة", "حصتين", "حصص", "حصة"],
  ["وجبة", "وجبتين", "وجبات", "وجبة"], ["عضلة", "عضلتين", "عضلات", "عضلة"], ["ساعة", "ساعتين", "ساعات", "ساعة"],
  ["دقيقة", "دقيقتين", "دقائق", "دقيقة"], ["ثانية", "ثانيتين", "ثوانٍ", "ثانية"], ["خطوة", "خطوتين", "خطوات", "خطوة"],
  ["سعرة", "سعرتين", "سعرات", "سعرة"], ["مرة", "مرتين", "مرات", "مرة"], ["صورة", "صورتين", "صور", "صورة"], ["قرص", "قرصين", "أقراص", "قرصًا"]
];
var FORM = {};
COUNT.forEach(function(c){c.forEach(function(w){if(!FORM[w])FORM[w] = c;});});
var AL = "\u0621-\u064a\u064b-\u0652";
var CNT = new RegExp("(^|[^\\d.,:/×x–\\-" + AL + "])(\\d[\\d,]*)((?:</(?:b|span|bdi|strong|i|em)>)?[ \u00a0](?:<small[^>]*>|<span[^>]*>)?)("
  + Object.keys(FORM).sort(function(a, b){return b.length - a.length;}).join("|") + ")(?![" + AL + "])", "g");
var FEM = /ة$/;
function countForms(html){
  return html.replace(CNT, function(m, pre, num, gap, w, at, all){
    var n = +num.replace(/,/g, ""), c = FORM[w], r = n % 100;
    /* One and two on their own are said, not counted: "تمرين واحد", "يومين". A figure
       drawn apart from its word, or in "3 × 2", stays a figure. */
    if (gap === " " && (n === 1 || n === 2) && !/[×x/–]\s?$/.test(all.slice(Math.max(0, at - 2), at + pre.length)))
      return pre + (n === 2 ? c[1] : c[0] + (FEM.test(c[0]) ? " واحدة" : " واحد"));
    return pre + num + gap + (n < 2 || (n >= 100 && r < 3) ? c[0] : n < 3 || (r >= 3 && r <= 10) ? c[2] : c[3]);});}

function isolateNums(html){
  html = countForms(String(html));
  var out = "", depth = 0, open = [], parts = String(html).split(/(<[^>]*>)/);
  for (var i = 0; i < parts.length; i++){
    var p = parts[i];
    if (i % 2){
      var m = SKIP.exec(p);
      if (m && !/\/>$/.test(p)) depth += m[1] ? -1 : 1;
      if (depth < 0) depth = 0;
      var tag = /^<(\/?)(\w+)/.exec(p);
      if (tag && !VOID.test(tag[2]) && !/\/>$/.test(p)){if (tag[1]) open.pop(); else open.push(tag[2].toLowerCase());}
      out += p;
    } else if (depth) out += p;
    else {
      /* A button lays its parts out in a row, with a gap: a figure set apart in it was pushed away from its
         words, "( 250 مل)" (owner, 28 Dec). The sentence stays one part. */
      var w = wrapText(p);
      out += w !== p && /^(button|label)$/.test(open[open.length - 1]) && /[\u0621-\u064a]/.test(p) ? '<bdi dir="rtl">' + w + "</bdi>" : w;
    }
  }
  return out;
}

export {countForms, isolateNums};
