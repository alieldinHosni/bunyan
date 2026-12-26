/* Bunyan — the design system's guard (WP-7). Runs in node, no browser.
   docs/DESIGN-SYSTEM.md names the set of components, radii and motion speeds that pages
   are built from. Until every page is moved onto it (one page per pull request), this
   test is a ratchet: it counts the one-off values in the stylesheet and fails if any count
   rises above its ceiling. A migration lowers the ceiling in the same pull request, so
   the number only ever goes down. When a count reaches its target the ceiling becomes
   the target and stays there.

   Counted, comments removed, across every <style> in index.html:
   - radius:   a border-radius written in px/em/rem instead of a radius token
   - duration: a transition or animation whose time is written in ms/s instead of a --m-*
               token (the sky's 60 s drift and the like are in the allow-list below)
   - hex:      a raw #colour (the theme blocks set colour tokens this way; everything else
               should read a token)
   - unused:   class names the stylesheet styles that nothing in js/ or the page's markup names
               (a page redrawn leaves its old rules behind, and every start reads them; owner,
               26 Dec: "if there are any dead codes ... make sure it doesn't affect the app
               performance"). A few are built from parts ("sev"+n), so it is not zero
   - motion:   the number of distinct --m-* duration tokens defined at :root */
import {readdirSync, readFileSync} from "fs";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const css=[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join("\n").replace(/\/\*[\s\S]*?\*\//g,"");
const decls=[...css.matchAll(/([a-z-]+)\s*:\s*([^;{}]+)/g)].map(m=>[m[1],m[2].trim()]);

/* Long, deliberate times that are not interface motion: the sky's drift, a pulsing dot,
   the tour's looping ping, the profile picture's slow orbit. */
const ALLOW=[/\b60s linear/, /wbPulse/, /tourPing/, /pidTurn/];

const named=new Set();
const names=s=>{for(const m of s.matchAll(/[A-Za-z_$][\w$-]*/g))named.add(m[0]);};
names(html.replace(/<style[^>]*>[\s\S]*?<\/style>/g,""));
(function walk(d){for(const e of readdirSync(new URL(d,import.meta.url),{withFileTypes:true})){
  if(e.isDirectory()){if(e.name!=="vendor"&&e.name!=="test")walk(d+e.name+"/");}
  else if(e.name.endsWith(".js"))names(readFileSync(new URL(d+e.name,import.meta.url),"utf8"));}})("../js/");
const styled=new Set([...css.replace(/\{[^{}]*\}/g,"{}").matchAll(/\.([A-Za-z_][\w-]*)/g)].map(m=>m[1]));
const unused=[...styled].filter(c=>!named.has(c));

const count={
  unused:unused.length,
  radius:decls.filter(([p,v])=>p==="border-radius"&&/\d(px|em|rem)\b/.test(v)&&!/var\(/.test(v)).length,
  duration:decls.filter(([p,v])=>/^(transition|animation)(-duration)?$/.test(p)&&/(?<![\w-])\d*\.?\d+m?s\b/.test(v)&&!ALLOW.some(r=>r.test(v))).length,
  hex:(css.match(/#[0-9a-fA-F]{3,8}\b/g)||[]).length,
  motion:new Set([...css.matchAll(/(--m-[a-z]+)\s*:\s*\d+ms/g)].map(m=>m[1])).size};

/* Ceilings: today's counts (17 Nov, v275). Lower them as pages move; never raise them. */
const CEIL={radius:33,duration:42,hex:272,motion:18,unused: 78};
/* Where each count is headed (docs/DESIGN-SYSTEM.md). */
const TARGET={radius:0,duration:0,hex:null,motion:4,unused:null};

/* The four speeds and two curves the set is built on must exist. */
const need=["--m-press","--m-quick","--m-move","--m-page","--e-standard","--e-decel"];
let bad=0;
for(const t of need)if(!new RegExp(t+"\\s*:").test(css)){console.log("FAIL missing token",t);bad++;}
const page=(css.match(/--m-page\s*:\s*(\d+)ms/)||[])[1],transit=readFileSync(new URL("../js/ui/transit.js",import.meta.url),"utf8");
const pageMs=(transit.match(/PAGE=\{ms:(\d+)/)||[])[1];
if(page!==pageMs){console.log("FAIL --m-page ("+page+") is not transit.js PAGE.ms ("+pageMs+")");bad++;}
for(const k in CEIL){
  const ok=count[k]<=CEIL[k];
  console.log((ok?"ok  ":"FAIL")+" "+k.padEnd(8)+" "+String(count[k]).padStart(4)+" (ceiling "+CEIL[k]+(TARGET[k]!=null?", target "+TARGET[k]:"")+")");
  if(!ok){bad++;console.log("     "+(k==="unused"?"rules left behind by a page that no longer draws them: remove them ("+unused.join(" ")+")":"a one-off was added: use a token from docs/DESIGN-SYSTEM.md"));}
  else if(count[k]<CEIL[k])console.log("     below the ceiling: lower CEIL."+k+" to "+count[k]+" in tests/design.mjs");}
/* The page photographs (img/page-*.jpg): a ground under a veil, at most 800 px wide (two
   pixels to a point on a phone; WP-9 measured no visible difference) and 200 KB, so one
   costs about 4 MB decoded on the phone rather than 6, and the first screen less to fetch. */
for(const f of readdirSync(new URL("../img/",import.meta.url)).filter(n=>/^page-.*\.jpg$/.test(n))){
  const b=readFileSync(new URL("../img/"+f,import.meta.url));let w=0;
  for(let i=2;i<b.length-9;){if(b[i]!==0xFF){i++;continue;}const m=b[i+1],len=b.readUInt16BE(i+2);
    if(m>=0xC0&&m<=0xC2){w=b.readUInt16BE(i+7);break;}i+=2+len;}
  const kb=Math.round(b.length/1024),ok=w>0&&w<=800&&kb<=200;
  if(!ok){bad++;console.log("FAIL img/"+f+": "+w+" px wide, "+kb+" KB (at most 800 px and 200 KB)");}}
console.log(bad?bad+" failed":"design system: no new one-offs");
process.exit(bad?1:0);
