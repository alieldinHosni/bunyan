/* Trains the chat's reader (js/engine/brain.js) and writes js/data/brain.js.
   node tools/brain/train.mjs [--cv] [--buckets=8192] [--dim=40] [--epochs=30] [--dry]
   Data: tools/brain/*.jsonl ({"l":label,"t":sentence}) except hold*.jsonl, which it is
   only measured on, and every question in js/data/faq.js. Runs here, never in the app. */
import {readFileSync, readdirSync, writeFileSync} from "fs";
import {pieces} from "../../js/engine/brain.js";
const here=new URL("./",import.meta.url),arg=(k,d)=>{const m=process.argv.find(a=>a.startsWith("--"+k+"="));return m?+m.split("=")[1]:d;};
const has=k=>process.argv.includes("--"+k);
const B=arg("buckets",8192),D=arg("dim",40),EP=arg("epochs",30),LR=arg("lr",.35),L2=arg("l2",2e-6),DROP=arg("drop",.25),FW=arg("faq",.7);
globalThis.localStorage=globalThis.localStorage||{getItem:()=>null,setItem(){},removeItem(){}};
const {normalize}=await import("../../js/coach/understand.js");
const {FAQ}=await import("../../js/data/faq.js");
const DIR=process.env.BRAIN_DATA?new URL("file://"+process.env.BRAIN_DATA+"/"):here;
const read=f=>readFileSync(new URL(f,DIR),"utf8").split("\n").filter(Boolean).map(x=>JSON.parse(x));
const files=readdirSync(DIR).filter(f=>f.endsWith(".jsonl"));
let rows=files.filter(f=>!/^(hold|quick)/i.test(f)).flatMap(read).map(r=>({l:r.l,t:r.t,w:1}));
const faqQ=f=>[].concat(f.ask||[],f.ex||[],f.q||[],f.qs||[],f.en&&f.en.q||[],f.ar&&f.ar.q||[]);
for(const f of FAQ)for(const q of new Set(faqQ(f)))if(typeof q==="string")rows.push({l:"faq:"+f.id,t:q,w:FW});
try{for(const r of read("quick.jsonl"))for(const q of r.q.concat(r.qa))rows.push({l:"q:"+r.id,t:q,w:1});}catch(e){}
/* --risk: the danger net instead (js/data/risk.js): tools/brain/risk.tsv, by kind, against everything harmless said to the
   chat. hold_risk.tsv is only measured on. */
if(has("risk")){const T2=f=>readFileSync(new URL(f,here),"utf8").split("\n").filter(Boolean).map(x=>{const [l,t]=x.split("\t");return {l,t,w:1};});
  const own=T2("risk.tsv"),dgr=new Set(own.filter(r=>r.l!=="safe").map(r=>r.t));
  const everyday=rows.filter(r=>!/^q:(chest-pain|fainting|dark-urine|feeling-dep|hate-my|weeks-without|eat-very|training-with-fever|fasting-dizzy)/.test(r.l)&&!dgr.has(r.t)).map(r=>({l:"safe",t:r.t,w:.5}));
  rows=own.concat(everyday);}
const labels=[...new Set(rows.map(r=>r.l))].sort();
const prep=r=>({l:r.l,y:labels.indexOf(r.l),w:r.w||1,t:r.t,g:r.g||(/[\u0600-\u06ff]/.test(r.t)?"ar":"en"),x:pieces(normalize(r.t).f,B)});
rows=rows.map(prep).filter(r=>r.x.length);
let seed=7;const rnd=()=>{seed=Math.imul(seed^seed>>>15,1|seed);seed^=seed+Math.imul(seed^seed>>>7,61|seed);return ((seed^seed>>>14)>>>0)/4294967296;};
let s0=12345;const R=()=>{s0=(Math.imul(s0,1103515245)+12345)&0x7fffffff;return s0/0x7fffffff;};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
function train(data){
  const K=labels.length,E=new Float32Array(B*D),W=new Float32Array(K*D),V=new Float32Array(K);
  const gE=new Float32Array(B*D).fill(1e-6),gW=new Float32Array(K*D).fill(1e-6),gV=new Float32Array(K).fill(1e-6);
  for(let i=0;i<E.length;i++)E[i]=(R()-.5)/Math.sqrt(D);
  const h=new Float32Array(D),z=new Float32Array(K),dh=new Float32Array(D),cnt=new Float32Array(K);
  data.forEach(r=>cnt[r.y]+=r.w);const mean=data.length/K;
  for(let ep=0;ep<EP;ep++){const lr=LR*(1-ep/EP)+.01;
    for(const r of shuffle(data.slice())){
      const x=r.x.filter(()=>R()>DROP);if(!x.length)continue;const nm=1/Math.sqrt(x.length);
      h.fill(0);for(const b of x)for(let j=0,k=b*D;j<D;j++)h[j]+=E[k+j]*nm;
      let m=-1e9;for(let c=0;c<K;c++){let s=V[c];for(let j=0;j<D;j++)s+=W[c*D+j]*h[j];z[c]=s;if(s>m)m=s;}
      let sum=0;for(let c=0;c<K;c++){z[c]=Math.exp(z[c]-m);sum+=z[c];}
      dh.fill(0);const cw=r.w*Math.min(2,Math.sqrt(mean/cnt[r.y]));
      for(let c=0;c<K;c++){const g=(z[c]/sum-(c===r.y?.95:.05/(K-1)))*cw;
        for(let j=0,k=c*D;j<D;j++){dh[j]+=g*W[k+j];const q=g*h[j]+L2*W[k+j];gW[k+j]+=q*q;W[k+j]-=lr*q/Math.sqrt(gW[k+j]);}
        gV[c]+=g*g;V[c]-=lr*g/Math.sqrt(gV[c]);}
      for(const b of x)for(let j=0,k=b*D;j<D;j++){const q=dh[j]*nm+L2*E[k+j];gE[k+j]+=q*q;E[k+j]-=lr*q/Math.sqrt(gE[k+j]);}}}
  return {E,W,V};}
function quant(a){let m=0;for(const x of a)m=Math.max(m,Math.abs(x));const s=[...a].map(Math.abs).sort((p,q)=>p-q)[Math.floor(a.length*.9995)]/127||m/127;
  return {s,b:Int8Array.from(a,x=>Math.max(-127,Math.min(127,Math.round(x/s))))};}
function score(M,r,T=1){const h=new Float32Array(D),nm=1/Math.sqrt(r.x.length);for(const b of r.x)for(let j=0;j<D;j++)h[j]+=M.E[b*D+j]*nm;
  const z=labels.map((_,c)=>{let s=M.V[c];for(let j=0;j<D;j++)s+=M.W[c*D+j]*h[j];return s/T;});const m=Math.max(...z);let sum=0;const p=z.map(x=>{const e=Math.exp(x-m);sum+=e;return e;});return p.map(x=>x/sum);}
function nll(sets,T){let s=0,n=0;for(const [M,rs] of sets)for(const r of rs){s-=Math.log(Math.max(1e-9,score(M,r,T)[r.y]));n++;}return s/n;}
function report(name,sets,T=1,show=0){const pr=[];for(const [M,rs] of sets)for(const r of rs){const p=score(M,r,T),o=p.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]);pr.push({r,p:o[0][0],c:o[0][1],top3:o.slice(0,3).map(x=>x[1])});}
  const acc=a=>a.length?(100*a.filter(x=>x.c===x.r.y).length/a.length).toFixed(1):"-";
  console.log(name,"n",pr.length,"top1",acc(pr),"top3",(100*pr.filter(x=>x.top3.includes(x.r.y)).length/pr.length).toFixed(1),"en",acc(pr.filter(x=>x.r.g==="en")),"ar",acc(pr.filter(x=>x.r.g==="ar")));
  for(const th of [.3,.4,.5,.6,.7,.8]){const s=pr.filter(x=>x.p>=th);console.log("  sure ≥",th,"answers",(100*s.length/pr.length).toFixed(0)+"%","right",acc(s));}
  if(pr.some(x=>/^faq:/.test(x.r.l)))console.log("  meanings",acc(pr.filter(x=>!/^(faq|q):/.test(x.r.l))),"everyday",acc(pr.filter(x=>/^q:/.test(x.r.l))),"answer bank",acc(pr.filter(x=>/^faq:/.test(x.r.l))));
  if(show){const c={};pr.filter(x=>x.c!==x.r.y).forEach(x=>{const k=x.r.l+" → "+labels[x.c];c[k]=(c[k]||0)+1;});console.log(Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,show).map(x=>x.join(" ")).join("\n"));}}
console.log("sentences",rows.length,"meanings",labels.length);
let T=1;
if(!has("nocv")){const F=5,ix=shuffle(rows.slice()),sets=[];
  for(let f=0;f<(has("cv")?F:1);f++){const te=ix.filter((_,i)=>i%F===f),tr=ix.filter((_,i)=>i%F!==f);sets.push([train(tr),te]);}
  let best=[9e9,1];for(let t=.5;t<=2.5;t+=.05){const v=nll(sets,t);if(v<best[0])best=[v,t];}T=+best[1].toFixed(2);
  console.log("temperature",T);report("held-out fifth",sets,T,arg("show",0));}
/* A held-out sentence close to a training one proves nothing: only the rest are counted. */
const bag=t=>new Set(normalize(t).f.split(" ")),bags=rows.map(r=>bag(r.t)),near=t=>{const a=bag(t);return bags.some(b=>{let i=0;for(const w of a)if(b.has(w))i++;return i/(a.size+b.size-i)>=.6;});};
const M=train(rows),qe=quant(M.E),qw=quant(M.W),Q={E:Float32Array.from(qe.b,x=>x*qe.s),W:Float32Array.from(qw.b,x=>x*qw.s),V:M.V};
if(has("risk")){const T2=readFileSync(new URL("hold_risk.tsv",here),"utf8").split("\n").filter(Boolean).map(x=>{const [l,t]=x.split("\t");return prep({l,t});}),sf=labels.indexOf("safe");
  const {classify}=await import("../../js/coach/safety.js");const hs=read("hold.jsonl").map(r=>prep({l:"safe",t:r.t})).filter(r=>r.x.length);
  for(const th of [.5,.6,.7,.8,.9]){const d=T2.filter(r=>r.l!=="safe"),s=T2.filter(r=>r.l==="safe"),hit=r=>1-score(Q,r,T)[sf]>=th;
    console.log("alarm ≥",th,"caught",d.filter(hit).length+"/"+d.length,"with the rules",d.filter(r=>hit(r)||classify(r.t).cls).length,"false",s.filter(hit).length+"/"+s.length,"everyday",hs.filter(hit).length+"/"+hs.length);}
  if(has("show2"))for(const r of T2.concat(hs)){const p=score(Q,r,T),a=1-p[sf];if((r.l==="safe")===(a>=.7)&&!(r.l!=="safe"&&classify(r.t).cls))console.log(r.l,a.toFixed(2),labels[p.map((v,i)=>[v,i]).sort((x,y)=>y[0]-x[0])[0][1]],r.t);}}
else for(const f of files.filter(f=>/^hold/i.test(f))){const hs=read(f).filter(r=>labels.includes(r.l)&&!near(r.t)).map(prep).filter(r=>r.x.length);report(f+" (as shipped)",[[Q,hs]],T,arg("show",0));}
if(!has("dry")){const b64=b=>Buffer.from(b.buffer).toString("base64");
  const out="/* Bunyan — the chat reader's learned weights (js/engine/brain.js). Written by\n   tools/brain/train.mjs from "+rows.length+" sentences; do not edit by hand. */\nexport default {buckets:"+B+",dim:"+D+",temp:"+T+",es:"+qe.s.toPrecision(6)+",ws:"+qw.s.toPrecision(6)+",\nlabels:"+JSON.stringify(labels)+",\nbias:["+[...M.V].map(x=>+x.toFixed(3)).join(",")+"],\nw:\""+b64(qw.b)+"\",\ne:\""+b64(qe.b)+"\"};\n";
  const file=has("risk")?"risk.js":"brain.js";writeFileSync(new URL("../../js/data/"+file,import.meta.url),out);console.log("wrote js/data/"+file,(out.length/1024).toFixed(0)+" KB");}
