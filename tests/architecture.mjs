/* Bunyan — the layer rules, enforced.
   Reads every module's imports and fails when one crosses a line it shouldn't. Each rule
   is a bug that already happened here, or a door it would open:

     coach   js/coach/           pure coaching: imports only itself and the pure body maths
                                 (js/engine/body.js); no DOM, storage or network
     core    util, db, photostore, scan, state, units, schema (what S holds: pure, imports nothing), version
     data    js/data/            the libraries: imports only data and util
     i18n    js/i18n/            words: data, state and util at most
     engine  js/engine/          the app's logic: never the UI or app.js
     ui      js/ui/ and js/ui/views/
     app     js/app.js           boot and wiring: nothing imports it, and it answers no tap itself
             (taps are answered in js/ui/handlers/, one module per domain)
     vendor  js/vendor/          third-party code as shipped (pdf.js), for the engine only
     knowledge js/knowledge/     leaf data from the textbooks: imports nothing (the spec's rule); i18n reads its cue
                                 words, and the engine reads it for the coach's technical answers (js/engine/kb.js)

   A view may use another view only to show it (Coach shows the planning screens,
   Training shows the logger): the list below. Logic two views need lives in the
   engine, or in a shared ui module (facts.js, coachwords.js), never in a view.
   No import cycles outside the UI. Every import names a file that exists. Every module
   the app loads is precached for offline. The pure engine modules (PURE below) never
   reach state.js, however indirectly.

     node tests/architecture.mjs */
import fs from "fs";
import path from "path";

const ROOT = new URL("..", import.meta.url).pathname;
const rel = f => path.relative(ROOT, f).split(path.sep).join("/");

function walk(d){
  return fs.readdirSync(d, {withFileTypes: true}).flatMap(e => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) return /^(vendor|test)$/.test(e.name) ? [] : walk(p);
    return p.endsWith(".js") ? [p] : [];});}

const files = walk(path.join(ROOT, "js")).map(rel);
const CORE = new Set(["js/util.js", "js/db.js", "js/photostore.js", "js/scan.js", "js/state.js", "js/units.js", "js/schema.js", "js/version.js"]);
function layer(f){
  if (f === "js/app.js") return "app";
  if (CORE.has(f)) return "core";
  if (f.startsWith("js/coach/")) return "coach";
  if (f.startsWith("js/data/")) return "data";
  if (f.startsWith("js/i18n/")) return "i18n";
  if (f.startsWith("js/engine/")) return "engine";
  if (f.startsWith("js/ui/views/")) return "view";
  if (f.startsWith("js/ui/")) return "ui";
  if (f.startsWith("js/vendor/")) return "vendor";
  if (f.startsWith("js/knowledge/")) return "knowledge";
  return "other";}

/* Who may import whom. A layer not listed for an importer is a violation. */
const MAY = {
  coach:  ["coach", "engine:body"],
  knowledge: [],
  data:   ["data", "core:util"],
  i18n:   ["i18n", "data", "core", "knowledge"],
  core:   ["core", "data", "i18n"],
  engine: ["engine", "coach", "data", "i18n", "core", "vendor", "knowledge"],
  ui:     ["ui", "view", "engine", "coach", "data", "i18n", "core"],
  view:   ["ui", "view", "engine", "coach", "data", "i18n", "core"],
  app:    ["ui", "view", "engine", "coach", "data", "i18n", "core"]};
/* Core modules, one by one: state may read the libraries (for templates) but nothing
   above them; units and words read state. */
const CORE_MAY = {
  "js/util.js": [], "js/db.js": [], "js/photostore.js": [], "js/scan.js": [], "js/schema.js": [],
  "js/state.js": ["js/util.js", "js/db.js", "js/photostore.js", "js/schema.js", "data"],
  "js/units.js": ["js/util.js", "js/state.js", "i18n"]};
/* A view showing another view: the whole list. */
const EMBEDS = {
  "coach.js":   ["pcheck.js"],
  "train.js":   ["session.js", "finish.js", "timport.js", "home.js", "progress.js", "pcheck.js"],
  "food.js":    ["addfood.js", "home.js", "pcheck.js"],
  "profile.js": ["progress.js"],
  "session.js": ["warmup.js"],
  "finish.js":  ["warmup.js"]};

const graph = {}, bad = [];
for (const f of files){
  const src = fs.readFileSync(path.join(ROOT, f), "utf8");
  graph[f] = [];
  for (const m of src.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|^\s*import\s*)["']([^"']+)["']/gm)){
    const spec = m[1];
    if (!spec.startsWith(".")) continue;
    const to = rel(path.resolve(path.dirname(path.join(ROOT, f)), spec));
    graph[f].push(to);
    /* A path is relative to the module that names it: code moved to another folder
       keeps working only if its imports move with it, dynamic ones included. */
    if (!fs.existsSync(path.join(ROOT, to))){bad.push(`${f} imports ${spec}, which is not a file (${to})`); continue;}
    const A = layer(f), B = layer(to);
    if (to === "js/app.js"){bad.push(`${f} imports app.js: nothing may`); continue;}
    if (A === "core"){
      const ok = (CORE_MAY[f] || []).some(x => x === to || x === B);
      if (!ok) bad.push(`${f} (core) imports ${to} (${B})`);
      continue;}
    const allowed = MAY[A] || [];
    const ok = allowed.includes(B) || allowed.includes(B + ":" + path.basename(to, ".js"));
    if (!ok) bad.push(`${f} (${A}) imports ${to} (${B})`);
    if (A === "view" && B === "view"){
      const from = path.basename(f), into = path.basename(to);
      if (!(EMBEDS[from] || []).includes(into))
        bad.push(`${f} takes from the view ${into}: move what it needs to engine/ or a shared ui module, or list it in EMBEDS if it shows that screen`);}}
  if (layer(f) === "coach" && /\b(document|window|localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|navigator)\b\s*[.(]/.test(src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")))
    bad.push(`${f} (coach) touches the DOM, storage or the network`);}

/* app.js is boot and wiring. Taps are answered in js/ui/handlers/, one module per
   domain, registered by app.js at boot; those modules do not import each other (only
   the registry, the helpers they share, and the coach's named actions, which register
   no branch of their own), so the order their branches are tried in
   is written in one place, app.js. */
{
  const app = fs.readFileSync(path.join(ROOT, "js/app.js"), "utf8");
  if (/\bif\s*\(\s*D\.[A-Za-z]/.test(app)) bad.push("js/app.js answers a tap itself: tap branches belong in js/ui/handlers/");
  for (const f of files.filter(f => f.startsWith("js/ui/handlers/")))
    for (const to of graph[f])
      if (to.startsWith("js/ui/handlers/") && !/\/(registry|common|actions)\.js$/.test(to))
        bad.push(`${f} imports ${to}: handler modules share code through common.js only`);
}

/* The pure engine: handed what it needs, it reads no state, so tests/engine.mjs can run
   it in Node with plain data. Nothing these modules import, directly or through
   another module, may be state.js (units.js and the words read it too). The coach is
   held to the same, through its own rule above. */
const PURE = ["js/engine/body.js", "js/engine/retarget.js", "js/engine/figures.js", "js/engine/intake.js", "js/engine/lifts.js", "js/engine/needs.js", "js/engine/dayfuel.js", "js/engine/run.js", "js/engine/tiles.js", "js/engine/build.js", "js/engine/habits.js", "js/schema.js"];
for (const f of PURE){
  const seen = new Set(), todo = [f];
  while (todo.length){
    const g = todo.pop(); if (seen.has(g)) continue; seen.add(g);
    if (g === "js/state.js"){bad.push(`${f} reaches js/state.js: a pure module is handed what it needs`); break;}
    todo.push(...(graph[g] || []));}}

/* Cycles: strongly connected groups of more than one module, unless all of it is UI. */
let n = 0; const st = [], on = new Set(), ix = {}, low = {}, cycles = [];
function visit(v){
  ix[v] = low[v] = n++; st.push(v); on.add(v);
  for (const w of graph[v] || []){
    if (!(w in graph)) continue;
    if (!(w in ix)){visit(w); low[v] = Math.min(low[v], low[w]);}
    else if (on.has(w)) low[v] = Math.min(low[v], ix[w]);}
  if (low[v] === ix[v]){
    const c = []; let w;
    do {w = st.pop(); on.delete(w); c.push(w);} while (w !== v);
    if (c.length > 1) cycles.push(c);}}
for (const f of files) if (!(f in ix)) visit(f);
for (const c of cycles)
  if (!c.every(f => ["ui", "view"].includes(layer(f))))
    bad.push("import cycle below the UI: " + c.sort().join(" → "));

/* Offline: every module the app can load is in the service worker's precache, or the
   installed app cannot start without the network. */
const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
const cached = new Set([...sw.matchAll(/"\.\/([^"]+)"/g)].map(m => m[1]));
const reach = new Set(), todo = ["js/app.js"];
while (todo.length){const f = todo.pop(); if (reach.has(f) || !(f in graph)) continue; reach.add(f); todo.push(...graph[f]);}
for (const f of [...reach].sort()) if (!cached.has(f)) bad.push(`${f} is loaded by the app but not precached in sw.js: the app would not start offline`);

/* GitHub's page builder reads every document outside a dot folder, and takes "{{" and "{%" for code: one of them in a
   document stopped 4.98 from being published (28 Dec 2026). */
const docs = (d) => fs.readdirSync(path.join(ROOT, d), {withFileTypes: true}).flatMap(e => /^(\.|node_modules$|source$)/.test(e.name) ? [] : e.isDirectory() ? docs(path.join(d, e.name)) : /\.(md|markdown)$/i.test(e.name) ? [path.join(d, e.name)] : []);
for (const f of docs(".")) if (/\{\{|\{%/.test(fs.readFileSync(path.join(ROOT, f), "utf8"))) bad.push(`${f} has "{{" or "{%" in it: GitHub Pages would not publish the app`);

/* The version shown in the app is the cache's (js/version.js): bumped together. */
{const cv=(/bunyan-v(\d+)/.exec(sw)||[])[1],vv=(/VERSION=(\d+)/.exec(fs.readFileSync(path.join(ROOT,"js/version.js"),"utf8"))||[])[1];
  if(cv!==vv)bad.push(`js/version.js says ${vv} but sw.js caches bunyan-v${cv}: bump both together`);}
/* The 3D figure's safety gate (docs/FIGURE-V3.md 2.6): the app shows a figure only
   through records.js recordFor, which gives checked records alone. The way round it
   (recordForUnchecked, and fig3dHtml's unchecked option that uses it) is for the
   offline tools and the tests: in the app only the renderer may name it, to draw what
   a tool asked for, and nothing in the app may ask. The safety checks (collide.js)
   are for tests and tools and are not loaded by the app. */
for (const f of files){
  if (/\/test\//.test(f) || f === "js/data/mannequin/records.js" || f === "js/ui/mannequin.js") continue;
  const src = fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  if (/recordForUnchecked|markCheckedForTest/.test(src)) bad.push(`${f} reaches past the figure's safety gate (recordForUnchecked): the app may show checked figures only`);
  if (/fig3dHtml\([^)]*unchecked/.test(src)) bad.push(`${f} asks fig3dHtml for an unchecked figure: only the offline tools may`);}
if (reach.has("js/data/mannequin/collide.js")) bad.push("js/data/mannequin/collide.js is loaded by the app: it is for the tests and tools");
/* The coach keeps up with the app (4.77, owner 27 Dec: "whenever we update anything in the app to
   update the coach ... this might cause safety issues"). Every question of the assessment names what
   it saves, and the coach's side (js/engine, js/coach) must read it: a question nobody reads (the days they exercise reach it as activity, the kitchen as style), or a
   new one not listed here, fails. Every finding of the plan check is one the coach can weigh and
   say, and every reason not to cut food has its words, in the assessment and in the chat. */
{const rd=f=>fs.readFileSync(path.join(ROOT,f),"utf8"),brain=files.filter(f=>/^js\/(engine|coach|data)\//.test(f)&&!/\/test\//.test(f)).map(rd).join("\n").replace(/\/\*[\s\S]*?\*\//g,"");
  const SAVES={intro:[],result:[],use:["use"],sex:["sex"],women:["conds"],preg:["preg"],birth:["birth"],birthfeed:["feed"],birthnow:["signs"],birthrun:["run"],
    height:["height"],weight:["weight","age"],older:["steady","chair","fall","lost"],medicine:["medi","sugar","ok","protein"],goal:["goal"],goal2:["goals2"],level:["level"],lapse:["lapse"],
    week:["days","wd"],xweek:["activity"],mins:["mins"],cardio:["cardio"],gear:["gear"],gearx:["kit"],bar:["bar"],focus:["focus"],nolift:["skip"],life:["job","activity"],limits:["limits"],
    health:["health","conds"],meals:["meals"],diet:["diet"],avoid:["avoid"],style:["style"],likes:["likes"],mweek:["mweek"],sleep:["sleep"],stress:["stress"]};
  const cond=rd("js/engine/conditions.js"),steps=(/var STEPS=\[([\s\S]*?)\]/.exec(cond)||[,""])[1].match(/\w+/g)||[];
  if(steps.length<20)bad.push("the assessment's steps could not be read from js/engine/conditions.js");
  for(const s of steps){if(!SAVES[s]){bad.push(`the assessment asks "${s}" but tests/architecture.mjs does not say what the coach reads of it`);continue;}
    for(const k of SAVES[s])if(!new RegExp("[.\"']"+k+"\\b").test(brain))bad.push(`the assessment's "${s}" saves ${k}, which the coach never reads`);}
  const head=rd("js/engine/head.js"),pc=rd("js/engine/plancheck.js").replace(/\/\*[\s\S]*?\*\//g,"");
  for(const m of pc.matchAll(/push\(\{id:"([\w-]+)"(?!\+)/g))if(!new RegExp('["{,\\s]'+m[1]+'["\']?\\s*:').test(head))bad.push(`plan check "${m[1]}" is not one the coach weighs (js/engine/head.js)`);
  const why=[...(/function whyNoCut[\s\S]*?\n\/\*/.exec(rd("js/data/goals.js").replace(/\/\*[^]*?\*\//g,x=>x.startsWith("/* A number")?x:""))||[""])[0].matchAll(/\?"(\w+)"/g)].map(x=>x[1]);
  if(why.length<7)bad.push("whyNoCut's reasons could not be read from js/data/goals.js");
  const says=(/var WHOCUT=\{[\s\S]*?\};/.exec(cond)||[""])[0],next=(/var HOLDNEXT=\{[\s\S]*?\};/.exec(rd("js/ui/answers/ans-training.js"))||[""])[0];
  for(const w of why)for(const [n,x] of [["WHOCUT",says],["HOLDNEXT",next]])if(!new RegExp("[{,\\s]"+w+":").test(x))bad.push(`no words in ${n} for the reason "${w}"`);}
/* A name called where it is neither made nor brought in stops the page the moment that line runs, and nothing says so
   until then (28 Dec 2026: three of them, two already published). Every function another module gives, called here,
   must be imported or made here. Read without a parser: comments and strings out, "(?" is a pattern's, not a call's. */
{const src=new Map(files.map(f=>[f,fs.readFileSync(path.join(ROOT,f),"utf8")])),given=new Set();
  for(const s of src.values())for(const m of s.matchAll(/^export \{([^}]*)\}/gm))for(const x of m[1].split(","))given.add(x.trim().split(" as ").pop().trim());
  for(const [f,s] of src){
    const body=s.replace(/\/\*[\s\S]*?\*\//g," ").replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g,'""').replace(/(^|[^:"\\])\/\/.*$/gm,"$1"),seen=new Set();
    if(/(?<![.\w$ ])t\((?!\?)/.test(body)&&!/import \{[^}]*\bt\b[^}]*\}|function t\(/.test(body))bad.push(`${f} calls t(), which it neither imports nor makes`);seen.add("t");
    for(const [,n] of body.matchAll(/(?<![.\w$'"\u0600-\u06ff ])([A-Za-z_$][\w$]*)(?=\((?!\?))|(?<=\b(?:return|case|else|typeof|in|of) )([A-Za-z_$][\w$]*)(?=\((?!\?))/g)){
      if(!n||!given.has(n)||seen.has(n))continue;seen.add(n);const e=n.replace(/\$/g,"\\$");
      const made=new RegExp("(?:\\b(?:function|var|let|const|class)\\s+"+e+"\\b)|import[^;]*[{,\\s]"+e+"\\s*[},]|[(,;\\s{]"+e+"\\s*(?:=(?!=)|,[^;(){}]*\\)\\s*(?:=>|\\{)|\\)\\s*(?:=>|\\{))");
      if(!made.test(body)&&!made.test(s))bad.push(`${f} calls ${n}(), which it neither imports nor makes`);}}}
const edges = Object.values(graph).reduce((a, x) => a + x.length, 0);
for (const b of bad) console.log("FAIL " + b);
/* The launch list in index.html (tools/preload.mjs) names exactly the modules the first
   screen needs: one missing is found late, one too many is fetched for nothing. */
const {block, current} = await import("../tools/preload.mjs");
if (block() !== current()) bad.push("index.html's launch list is stale: run node tools/preload.mjs");
console.log(`\n${files.length} modules, ${edges} imports: ${bad.length ? bad.length + " broken rules" : "every layer rule holds"}`);
process.exit(bad.length ? 1 : 0);
