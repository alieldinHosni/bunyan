/* Bunyan — the launch list. The app is native modules with no build step, so a phone finds
   each file only after reading the one that imports it: a chain a dozen links long at every
   launch. This writes every module the first screen needs into index.html as
   <link rel="modulepreload">, so they are all asked for at once.
     node tools/preload.mjs         write the list
     node tools/preload.mjs check   say whether it is up to date (tests/architecture.mjs) */
import fs from "node:fs";import path from "node:path";
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),".."),A="<!-- preload: tools/preload.mjs -->",Z="<!-- /preload -->";
export function launchList(){
  const seen=[],q=["js/app.js"],has=new Set(q);
  while(q.length){const f=q.shift();seen.push(f);
    /* Comments are left in: stripping them by pattern is fooled by "image/*" in a string. */
    const s=fs.readFileSync(path.join(ROOT,f),"utf8");
    for(const m of s.matchAll(/^(?:import|export)\b[^;"']*?from\s*["'](\.[^"']+)["']|^import\s*["'](\.[^"']+)["']/gm)){
      const d=path.normalize(path.join(path.dirname(f),m[1]||m[2]));if(!has.has(d)){has.add(d);q.push(d);}}}
  return seen;}
export function block(){return A+"\n"+launchList().map(f=>'<link rel="modulepreload" href="./'+f+'">').join("\n")+"\n"+Z;}
export function current(){const h=fs.readFileSync(path.join(ROOT,"index.html"),"utf8"),i=h.indexOf(A),j=h.indexOf(Z);return i<0?"":h.slice(i,j+Z.length);}
if(process.argv[1]&&path.resolve(process.argv[1])===new URL(import.meta.url).pathname){
  if(process.argv[2]==="check"){const ok=current()===block();console.log(ok?"up to date":"stale: run node tools/preload.mjs");process.exit(ok?0:1);}
  const p=path.join(ROOT,"index.html");let h=fs.readFileSync(p,"utf8");const c=current();
  h=c?h.replace(c,()=>block()):h.replace('<link rel="manifest"',()=>block()+'\n<link rel="manifest"');
  fs.writeFileSync(p,h);console.log(launchList().length+" modules");}
