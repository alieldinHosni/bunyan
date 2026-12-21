/* Bunyan — glyphs
   The line icons the Coach chat, Profile and the top of Training use, drawn for them on the 24px grid the
   rest of the icon set uses: a 1.75 stroke in the current text colour, square caps and
   mitred joins, nothing filled. Inline SVG rather than the CSS-mask icons in
   index.html, because these sit inside tinted tiles and take their colour from them.

   glyph(name) is the markup, aria-hidden: every one sits next to words that say what
   it means. An unknown name draws nothing. */
var P={
  dumbbell:"M3 9v6M6.5 6v12M17.5 6v12M21 9v6M6.5 12h11",
  pen:"M4 20h4L19.5 8.5a2.1 2.1 0 0 0-4-4L4 16zM13.5 6.5l4 4",
  bowl:"M3 11h18a9 9 0 0 1-18 0zM9.5 3.5c-1 1.2-1 2.3 0 3.5M14.5 3.5c-1 1.2-1 2.3 0 3.5",
  bars:"M3 20h18M5 20v-6h3.5v6M10.25 20V9h3.5v11M15.5 20V4H19v16",
  scale:"M5 4h14l1.5 16h-17zM8.5 10a3.5 3.5 0 0 1 7 0M12 10l1.8-1.8",
  shaker:"M9 3h6v3.5H9zM7.5 6.5h9l-1 14.5h-7zM8.2 11.5h7.6",
  flame:"M12 21a6 6 0 0 0 6-6c0-3.8-2.6-5.6-4-9.5-1.9 1.6-3 3.6-3 5.8-1-.6-1.7-1.6-2-2.8C7.4 10 6 12.2 6 15a6 6 0 0 0 6 6z",
  moon:"M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z",
  clock:"M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7.5V12l3 2",
  balance:"M12 4v16M7.5 20h9M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z",
  medal:"M12 3a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11zM9 13.2 8 21l4-2.2 4 2.2-1-7.8",
  target:"M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM12 11.25v1.5",
  clipboard:"M8.5 3.5h7v3h-7zM8.5 5H5v16h14V5h-3.5M8.5 11h7M8.5 15h4.5",
  drop:"M12 3.5l5.6 8.2a6.6 6.6 0 1 1-11.2 0z",
  route:"M6 19.5h4a3.25 3.25 0 0 0 0-6.5H8a3.25 3.25 0 0 1 0-6.5h10M4 19.5h1M19 6.5h1",
  question:"M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.7.4-1.2.9-1.2 1.8v.6M12 16.6v.9",
  home:"M4 11.5 12 5l8 6.5M6.5 10v9.5h11V10M10 19.5v-5h4v5",
  person:"M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4.5 21c.9-4.4 3.9-6.5 7.5-6.5s6.6 2.1 7.5 6.5",
  people:"M9 5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM2.5 20c.8-3.8 3.3-5.5 6.5-5.5s5.7 1.7 6.5 5.5M15.5 5.3a3.5 3.5 0 0 1 0 6.4M17.5 14.8c2.1.6 3.5 2.3 4 5.2",
  sliders:"M4 7h9M18 7h2M4 17h2M11 17h9M15.5 4.5v5M8.5 14.5v5",
  gear:"M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
  share:"M12 3v12M7.5 7.5 12 3l4.5 4.5M5 13v8h14v-8",
  download:"M12 3v11M7.5 9.5 12 14l4.5-4.5M5 13v8h14v-8",
  eye:"M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z",
  archive:"M3 4h18v5H3zM5 9v11h14V9M9.5 13h5",
  info:"M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 10.5v6M12 7v1",
  send:"M12 20V5M5.5 11.5 12 5l6.5 6.5",
  trash:"M4 6.5h16M9.5 3.5h5v3h-5zM6 6.5l1 14.5h10l1-14.5M10 10.5v7M14 10.5v7",
  check:"M5 12.5l4.5 4.5L19 7.5",
  camera:"M3 8h4l1.8-3h6.4L17 8h4v12H3zM12 10.5a3.75 3.75 0 1 1 0 7.5 3.75 3.75 0 0 1 0-7.5z",
  letter:"M6 20 12 4l6 16M8.4 14h7.2",
  lock:"M5 10.5h14V21H5zM8 10.5V7a4 4 0 0 1 8 0v3.5",
  restore:"M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5",
  sound:"M4 9h4l5-4v14l-5-4H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11",
  bell:"M6 16.5V10.5a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21.5h4",
  molecule:"M12 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM6 15.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM18 15.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM10.8 8.2 7.2 15.6M13.2 8.2l3.6 7.4M8.5 18h7",
  grain:"M12 21.5V7M12 7C10 6 9 4.2 9.3 2.5 11.3 3 12.2 4.8 12 7zm0 0c2-1 3-2.8 2.7-4.5C12.7 3 11.8 4.8 12 7zM12 12.5c-2.2-.6-3.6-2.4-3.6-4.6 2.3.3 3.7 2.2 3.6 4.6zm0 0c2.2-.6 3.6-2.4 3.6-4.6-2.3.3-3.7 2.2-3.6 4.6zM12 18c-2.2-.6-3.6-2.4-3.6-4.6 2.3.3 3.7 2.2 3.6 4.6zm0 0c2.2-.6 3.6-2.4 3.6-4.6-2.3.3-3.7 2.2-3.6 4.6z",
  avocado:"M12 2.5C8.5 2.5 7.5 7 6.5 10 5 14.5 7 21 12 21s7-6.5 5.5-11c-1-3-2-7.5-5.5-7.5zM12 11.5a3.25 3.25 0 1 1 0 6.5 3.25 3.25 0 0 1 0-6.5z",
  spark:"M11 4l1.8 5.2L18 11l-5.2 1.8L11 18l-1.8-5.2L4 11l5.2-1.8zM18.5 3v4M16.5 5h4",
  arrow:"M4.5 12h14.5M13 6l6 6-6 6",
  /* The workout screen's controls. */
  swap:"M4 8h14.5l-3.5-3.5M20 16H5.5L9 19.5",
  chev:"M9.5 5.5 16 12l-6.5 6.5",
  skip:"M5.5 5.5 15 12l-9.5 6.5zM18.5 5.5v13",
  plus:"M12 5v14M5 12h14",
  star:"M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z",
  minus:"M5 12h14",
  close:"M6 6l12 12M18 6 6 18",
  more:"M5 12h.01M12 12h.01M19 12h.01",
  pause:"M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z",
  play:"M7.5 5v14l11-7z",
  /* a sticking plaster, for "Something hurts?" (it was a water drop) */
  plaster:"M4.6 14.8l10.2-10.2a3 3 0 0 1 4.2 0l.4.4a3 3 0 0 1 0 4.2L9.2 19.4a3 3 0 0 1-4.2 0l-.4-.4a3 3 0 0 1 0-4.2zM9.6 9.8l4.6 4.6M11 11.8h.01M12.4 10.4h.01M11.6 13.2h.01M13 11.8h.01",
  caret:"M7 10l5 5 5-5",
  whistle:"M9 7h12.5v4.75h-6.9A6.25 6.25 0 1 1 9 7zM10.9 13.25a1.9 1.9 0 1 1-3.8 0 1.9 1.9 0 0 1 3.8 0z"};

function glyph(name,cls){
  var d=P[name];if(!d)return "";
  return '<svg class="gl'+(cls?' '+cls:'')+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
   +'<path d="'+d+'"/></svg>';}

/* The workout's choices, each drawn as what it asks (3.48, owner: one drawing reused for
   everything reads poor). How you feel is a face, how hard is a gauge, how much work is a
   loaded bar. Stroke in currentColor; class "f" is filled. */
var SVG='<svg class="lv" aria-hidden="true" focusable="false" viewBox=';
var FACE=[
  /* Drained: eyes half shut, a wavering mouth, a drop of sweat */
  '<path d="M9.8 13.6h4.4M17.8 13.6h4.4M10.5 15.8c1 .7 2.6.7 3.6 0M17.9 15.8c1 .7 2.6.7 3.6 0M12 22.6c1-1.2 2-1.2 3 0s2 1.2 3 0 1.5-1 2 0"/><path class="f" d="M25.6 6.2c1.3 1.8 2 2.8 2 3.7a2 2 0 0 1-4 0c0-.9.7-1.9 2-3.7z"/>',
  /* Low */
  '<circle class="f" cx="12" cy="14" r="1.5"/><circle class="f" cx="20" cy="14" r="1.5"/><path d="M12 22.2c1.6-1.3 6.4-1.3 8 0"/>',
  /* OK */
  '<circle class="f" cx="12" cy="14" r="1.5"/><circle class="f" cx="20" cy="14" r="1.5"/><path d="M12 21h8"/>',
  /* Good */
  '<circle class="f" cx="12" cy="14" r="1.5"/><circle class="f" cx="20" cy="14" r="1.5"/><path d="M11.5 19.5c1.8 2.6 7.2 2.6 9 0"/>',
  /* Great: eyes closed with joy, an open smile, a spark */
  '<path d="M9.8 14.6c1-1.7 3.2-1.7 4.2 0M18 14.6c1-1.7 3.2-1.7 4.2 0"/><path class="f" d="M10.5 18.5h11c0 3.5-2.5 5.6-5.5 5.6s-5.5-2.1-5.5-5.6z"/><path d="M28 2.5v4M26 4.5h4"/>'];
function mood(n){return SVG+'"0 0 32 32"><circle cx="16" cy="16" r="13"/>'+FACE[n-1]+'</svg>';}
var GAUGE=[["M4 20A14 14 0 0 1 6.7 11.8","M18 20L9.9 14.1"],["M4 20A14 14 0 0 1 13.7 6.7","M18 20L14.9 10.5"],["M4 20A14 14 0 0 1 22.3 6.7","M18 20L21.1 10.5"],["M4 20A14 14 0 0 1 29.3 11.8","M18 20L26.1 14.1"],["M4 20A14 14 0 0 1 32.0 20.0","M18 20L28.0 20.0"]];
/* How hard: a dial, its needle and its filled arc further round at each step. */
function gauge(n){var g=GAUGE[n-1];
  return SVG+'"0 0 36 24"><path class="tr" d="M4 20A14 14 0 0 1 32 20"/><path class="ar" d="'+g[0]+'"/>'
   +'<path d="'+g[1]+'"/><circle class="f" cx="18" cy="20" r="2.2"/></svg>';}
/* How much work: a bar with one plate a side, a fair load, and too much, bending it. */
var LOAD=[
  '<path d="M2 12h36"/><rect class="f" x="9" y="7.5" width="3" height="9" rx="1"/><rect class="f" x="28" y="7.5" width="3" height="9" rx="1"/>',
  '<path d="M2 12h36"/><rect class="f" x="6" y="4" width="3.2" height="16" rx="1"/><rect class="f" x="10.2" y="6.5" width="2.8" height="11" rx="1"/><rect class="f" x="30.8" y="4" width="3.2" height="16" rx="1"/><rect class="f" x="27" y="6.5" width="2.8" height="11" rx="1"/>',
  '<path d="M2 16Q20 6 38 16"/><g transform="rotate(-24 9 13)"><rect class="f" x="4" y="4" width="3" height="18" rx="1"/><rect class="f" x="8" y="4" width="3" height="18" rx="1"/><rect class="f" x="12" y="6.5" width="2.6" height="13" rx="1"/></g><g transform="rotate(24 31 13)"><rect class="f" x="33" y="4" width="3" height="18" rx="1"/><rect class="f" x="29" y="4" width="3" height="18" rx="1"/><rect class="f" x="25.4" y="6.5" width="2.6" height="13" rx="1"/></g><path d="M18 3.5l.8 2M22 3.5l-.8 2"/>'];
function load(n){return SVG+'"0 0 40 24">'+LOAD[n-1]+'</svg>';}
/* How active a week is, drawn as the week itself (owner, 21 Dec: bars said nothing of
   a desk or a run). Sitting, walking, a desk and three lifts, a run, a heavy press. */
var ACT=[
  '<circle cx="11" cy="7.5" r="2.6"/><path d="M11 10.8l-1 8.2h6v7.5M11 13l4 3 4.5-1M7 13.5V20h4M8 20v7M17 15h12M27.5 15v12M20.5 15l2.2-6"/>',
  '<circle cx="17.4" cy="5" r="2.6"/><path d="M16.9 8.3l-1.4 8.5M16.5 10.4l3 3 1 2.8M16.5 10.4l-2.8 2.8-1 2.6M15.5 16.8l3.6 4.6 2.4 5.2M15.5 16.8l-1.8 5.2-3.8 4.6M5 29h22"/>',
  '<rect x="3.5" y="6" width="14" height="10" rx="1.6"/><path d="M10.5 16v4.5M7 20.5h7M20.5 21.5h9"/><rect class="f" x="19.8" y="18.6" width="2.4" height="5.8" rx="1"/><rect class="f" x="27.8" y="18.6" width="2.4" height="5.8" rx="1"/><circle class="f" cx="21.5" cy="28" r="1"/><circle class="f" cx="25" cy="28" r="1"/><circle class="f" cx="28.5" cy="28" r="1"/>',
  '<circle cx="20" cy="5.5" r="2.6"/><path d="M19 8.8l-3.6 8M18.4 10.2l3.6 2.4 2.4-2.8M18.4 10.2l-4.2 2-2 3.2M15.4 16.8l5 3.4-1 6.3M15.4 16.8l-3.2 4.6-4.6 1.4M2.5 9.5h4.5M2 14h3.5"/>',
  '<circle cx="16" cy="10" r="2.4"/><path d="M2.5 4.5h27M12.5 14l-3-4.2.2-5.3M19.5 14l3-4.2-.2-5.3M12.5 14h7M16 14v7.5M16 21.5l-4.2 6.5M16 21.5l4.2 6.5M9 29h14"/><rect class="f" x="3" y="1" width="2.6" height="7" rx="1"/><rect class="f" x="26.4" y="1" width="2.6" height="7" rx="1"/>'];
function active(i){return SVG+'"0 0 32 32">'+ACT[i]+'</svg>';}
/* How long someone has lifted, as something growing (owner, 21 Dec: the same bars for
   every question said nothing): a sprout, a young plant, a tree, an old broad tree. */
var GROW=[
  '<path d="M7 28h18M16 28v-7"/><path d="M16 22.5c-3.4 0-5.6-2-5.6-4.6 3.4 0 5.6 2 5.6 4.6zM16 21.5c3.4 0 5.6-2 5.6-4.6-3.4 0-5.6 2-5.6 4.6z"/>',
  '<path d="M7 28h18M16 28V10"/><path d="M16 23c-3.8 0-6.2-2.2-6.2-5 3.8 0 6.2 2.2 6.2 5zM16 19c3.8 0 6.2-2.2 6.2-5-3.8 0-6.2 2.2-6.2 5zM16 14c-3 0-5-1.8-5-4.2 3 0 5 1.8 5 4.2zM16 10.5c1.6-1.2 2.4-3 2.2-5-1.6 1.2-2.4 3-2.2 5z"/>',
  '<path d="M7 28h18M16 28v-9.5M16 23.5l-2.8-2.4M16 22l2.8-2.2"/><path d="M12 19a4.6 4.6 0 0 1-2-8.6 6.2 6.2 0 0 1 12 0 4.6 4.6 0 0 1-2 8.6z"/>',
  '<path d="M5 28h22M14.5 28l.8-8.5M17.5 28l-.8-8.5M15.3 21.5l-4-2.5M16.7 21l4.5-3"/><path d="M9.5 19.5a5.5 5.5 0 0 1-1-10.4 7.5 7.5 0 0 1 14.6-1.6 5.6 5.6 0 0 1 .4 11.4c-1 .8-2.4 1-3.6.6M12.5 19.8c-1 .3-2.1.2-3-.3"/>'];
function grow(i){return SVG+'"0 0 32 32">'+GROW[i]+'</svg>';}
/* Training lately, as a month's calendar: every week ticked, some, hardly any. */
function cal(i){var on=[[1,1,1,1,1,1,1,1,1],[1,0,1,1,0,0,0,1,0],[1,0,0,0,0,0,0,0,0]][i],h='';
  on.forEach(function(v,k){var x=10+(k%3)*6,y=15.6+Math.floor(k/3)*4.8;
    h+=v?'<circle class="f" cx="'+x+'" cy="'+y+'" r="2"/>':'<circle cx="'+x+'" cy="'+y+'" r="1.4" stroke-width="1"/>';});
  return SVG+'"0 0 32 32"><rect x="4" y="5.5" width="24" height="23" rx="3.5"/><path d="M4 11.2h24M10 3.5v4M22 3.5v4"/>'+h+'</svg>';}
/* Stress, as a head and what runs through it: still, a swell, a jagged line. */
var MIND=['M9 15.5h11','M8.5 15.5c1.6-2.4 3.2-2.4 4.4 0s2.8 2.4 4.2 0 2.6-2.4 3.6-.6','M8.5 16.5l2-4 2.2 7 2.2-8.6 2.2 8.2 2-5 1.4 2'];
function mind(i){return SVG+'"0 0 32 32"><path d="M19.5 29v-3.6h3a2.2 2.2 0 0 0 2.2-2.2v-3.4l2.6-1.2-2.6-4.6C24.7 8 20.4 3.5 15 3.5 9.2 3.5 5 7.9 5 13.6c0 3.8 1.6 6.3 4 8.4V29"/><path d="'+MIND[i]+'"/></svg>';}
/* The rest of the day: sitting, walking (as in activity), standing at a counter all day,
   carrying a load. */
var JOB=[null,null,
  '<circle cx="10" cy="5.5" r="2.6"/><path d="M10 8.8v9.4M10 18.2l-1.8 9.8M10 18.2l1.8 9.8M10 11l4.4 3.6 2.6-.6M10 11l-2.6 4.4M17 14h12v14M17 14v14M17 18.5h12"/>',
  '<circle cx="12" cy="5.5" r="2.6"/><path d="M12.2 8.8l1.2 9.6M13.4 18.4l-3.6 4.2.6 5.4M13.4 18.4l3.4 4-1.2 5.6M12.5 11.2l5 1.8M12.5 12.4l4.6 3.8"/><rect x="17" y="8.5" width="11" height="9" rx="1"/><path d="M17 12h11M22.5 8.5V12"/>'];
function job(i){return JOB[i]?SVG+'"0 0 32 32">'+JOB[i]+'</svg>':active(i);}
export {mood, gauge, load, active, grow, cal, mind, job, glyph};
