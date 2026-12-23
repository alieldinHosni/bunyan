// the back squat, solved: bar plumb over the middle of the foot, soles fixed, spine and neck in line
import fs from 'fs';
const D=process.cwd()+'/m/js/data/mannequin/';
const sk=await import(D+'skin.js'),kit=await import(D+'kit.js'),mv=await import(D+'moves.js'),{joints,DIM}=await import(D+'rig.js'),{V}=await import(D+'geom.js'),mo=await import(D+'motion.js');
const R=Math.PI/180,N=+process.argv[2]||41,add=V.add,sub=V.sub,mul=V.mul,ang=(a,b)=>Math.acos(Math.max(-1,Math.min(1,V.dot(V.norm(a),V.norm(b)))))/R;
const w=.20,toe=20,ay=DIM.ankleUp,fd=s=>[Math.cos(toe*R),0,s*Math.sin(toe*R)];
const lerp=(a,b,t)=>a+(b-a)*t;
const feet={l:[0,ay,w],r:[0,ay,-w]};
const MID=.052;  // middle of the foot, ahead of the ankle
function pose(d){ // d: 0 standing, 1 the bottom
  const p={spine:'neutral',pitch:lerp(4,37,Math.pow(d,.92)),pelvis:[0,lerp(TOP,BOT,d),0],feet,footDir:{l:fd(1),r:fd(-1)},sole:{l:[0,1,0],r:[0,1,0]},knees:{l:[1,.15,.42],r:[1,.15,-.42]},head:lerp(-1,-8,d),grip:'grip'};
  const barAt=J=>add(add(J.neck,mul(J.cf.u,-.080)),mul(J.cf.f,-(+process.env.BF||.098)));
  for(let i=0;i<6;i++){const J=joints(p),b=barAt(J);p.pelvis=[p.pelvis[0]+MID-b[0],p.pelvis[1],0];}
  const J=joints(p),b=barAt(J);
  mv.onBar(p,[b[0],b[1],0],.40,[1,.25,0],[.25,1,0],8);p.elbows={l:[-.55,-1,.35],r:[-.55,-1,-.35]};
  return {p,b:[b[0],b[1],0]};}
let TOP=1.0,BOT=.5;
// standing: the knees soft, not locked; the bottom: thighs parallel to the floor
const thigh=q=>{const J=joints(pose(q).p);return {knee:ang(sub(J.kn.l,J.hip.l),sub(J.an.l,J.kn.l)),level:Math.asin((J.hip.l[1]-J.kn.l[1])/V.len(sub(J.hip.l,J.kn.l)))/R,J};};
{let a=.85,b=1.12;for(let i=0;i<40;i++){TOP=(a+b)/2;thigh(0).knee>9?a=TOP:b=TOP}}
{let a=.3,b=.9;for(let i=0;i<40;i++){BOT=(a+b)/2;thigh(1).level>0?b=BOT:a=BOT}}
const fr=[];let rep={bar:[9,-9],foot:0,knee:0,neck:0,elbow:0};
for(let i=0;i<N;i++){const t=i/(N-1),d=.5+.5*Math.cos(Math.PI*t);const {p,b}=pose(d),r=sk.solve(p),J=r.J;
  rep.bar=[Math.min(rep.bar[0],J.grip.l[0]),Math.max(rep.bar[1],J.grip.l[0])];rep.foot=Math.max(rep.foot,V.len(sub(J.an.l,feet.l)));
  const kv=sub(J.kn.l,J.hip.l),kn=Math.atan2(J.kn.l[2]-J.an.l[2],J.kn.l[0]-J.an.l[0])/R;if(d>.3)rep.knee=Math.max(rep.knee,Math.abs(kn-toe));
  rep.neck=Math.max(rep.neck,ang(J.hu,J.cf.u));if(r.faults.length)rep.faults=(rep.faults||[]).concat(r.faults.map(f=>f.joint+' '+f.what+' '+(f.value||f.miss||'')));
  if(i==0)console.log('bottom: knee ahead of toe-base',(J.kn.l[0]-.15).toFixed(3),'trunk',p.pitch.toFixed(0),'knee bend',ang(sub(J.kn.l,J.hip.l),sub(J.an.l,J.kn.l)).toFixed(0),'shin lean',ang(sub(J.kn.l,J.an.l),[0,1,0]).toFixed(0),'P',p.pelvis.map(x=>x.toFixed(2)));
  const sol=kit.props([['barbell',b,{}]]);
  fr.push({d,M:Array.from(r.M,x=>Math.round(x*1e5)/1e5),s:[{bar:b,k:9}],b:mo.bodySpheres(J).map(q=>[...q[0],q[1]]),j:{knee:ang(sub(J.kn.l,J.hip.l),sub(J.an.l,J.kn.l)),elbow:0,wr:J.grip.l}});}
rep.faults=[...new Set((rep.faults||[]).map(x=>x.replace(/[\d.]+$/,'')))];console.log(JSON.stringify(rep));
fs.writeFileSync('j/SQ.json',JSON.stringify({name:'Barbell Squat',id:'SQ',hl:{rf:1,quads:1,glutes:.5,hams:.5,soleus:.5},cam:{yaw:52,pitch:6},frames:fr}));
