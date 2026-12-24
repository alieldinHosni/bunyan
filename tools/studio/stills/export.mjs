// node export.mjs OUT N "name|name" : every frame of each exercise, solved by the app's own figure code
import fs from 'fs';import path from 'path';
const D=path.resolve('m/js/data/mannequin')+'/';
const R=await import(D+'records.js'),mo=await import(D+'motion.js'),rig=await import(D+'rig.js');
const LIB=JSON.parse(fs.readFileSync('/home/user/bunyan/exercises.json'));
const [,,OUT,N_,names]=process.argv,N=+N_;
const r5=x=>Math.round(x*1e5)/1e5;
for(const n of names.split('|')){
  let rec=R.RECORDS[n];
  if(!rec){try{const mv=await import(D+'moves.js');rec=mv.moveFor(n)}catch(e){console.log(n,e.message)}}
  if(!rec){console.log('no record',n);continue}
  const L=LIB[n]||{m:'Chest',x:[]},fr=[];
  for(let i=0;i<N;i++){const s=mo.sceneAt(rec,.5-.5*Math.cos(Math.PI*i/(N-1)));
    fr.push({M:Array.from(s.M,r5),s:s.solids.map(q=>{const o={k:q.k,m:q.m,tag:q.tag,bg:q.bg?1:0};for(const k of ['c0','r0','a','b','ra','rb','ex','ey','ez','rad','hs','rr','r'])if(q[k]!=null&&!(k==='r'&&q.k!==4))o[k]=q[k];return o}),
      b:mo.bodySpheres(s.J).map(b=>[...b[0],b[1]])});}
  const id=(L.i||rec.id||n).replace(/[^\w-]/g,'_');
  fs.writeFileSync(OUT+'/'+id+'.json',JSON.stringify({name:n,id,hl:rig.highlight(L.m,L.x,rec.refine),lib:[L.m,L.x],cam:rec.cam,tempo:rec.tempo,frames:fr}));console.log(id,L.m,L.x,JSON.stringify(rec.cam),JSON.stringify(rec.tempo));}
