s=open('render.py').read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:70];s=s.replace(a,b,n)
r("V=z['V'].astype(float);V0=z['V0'].astype(float);","V0=np.load('fit.npz')['V0'].astype(float);V=V0.copy();")
r("fN=None\n","")
# muscle definition: the body's own forms, a step stronger
i=s.index("sv=np.stack([sm(V0")
s=s[:i]+'''_k=lambda p:sum(W[:,i] for i,k in enumerate(KEEP) if k.startswith(p))
soft=np.clip(1-_k(('head','neck02','neck03','wrist','finger','metac','foot'))*1.4,0,1)
def det(k):
    S=np.stack([sm(V0[:,j],k) for j in range(3)],1);return ((V0-S)*N0).sum(1)
d1,d2=det(8),det(60)
BO=float(os.environ.get('BOOST','1'))
add=BO*soft*(np.clip(d1,-.004,.004)*1.1+np.clip(d2,-.012,.012)*.55);V0=V0+N0*add[:,None]
groove=np.clip(-(d1*220+d2*38),0,1)*soft+np.clip(-det(5)*420,0,1)*(1-soft)*.5
'''+s[i:]
r("DD=z['D'].astype(float)+hair**2*.006","DD=hair**2*.004")
i=s.index("hc=V0-np.array");j=s.index("hair=sm(hair,2)")
s=s[:i]+'''HD=J['head'][0];hc=V0-np.array([HD[0]+.012,HD[1]+.050,0]);hw=W[:,KEEP.index('head')]
lim=np.interp(hc[:,0],[-.12,-.06,-.02,.02,.045,.075,.1],[-.066,-.046,.004,.012,.046,.060,.064])
fd=np.interp(hc[:,0],[-.12,.02,.055,.08],[.060,.050,.018,.012]);hair=np.clip((hc[:,1]-lim+.012)/fd,0,1)*hw;ear=(abs(V0[:,2])>.074)&(hc[:,1]<.02)&(abs(hc[:,0]+.02)<.045);hair[ear]=0;'''+s[j:]
i=s.index("SKIN=(");j=s.index("\nbm=sc.mat('body'")
s=s[:i]+"SKIN=(.62,.66,.72);LINE=(.10,.15,.26);RED=(.012,.115,.62);RED2=(.17,.34,.66);HAIR=(.018,.032,.075)"+s[j:]
r(",(.12,.0,.0))",",(.0,.02,.16))")
r("cm=sc.mat('cloth',(.022,.024,.028)","cm=sc.mat('cloth',(.016,.030,.070)");r("(.022,.024,.028),(.26,.05,.04))","(.016,.030,.070),(.05,.12,.30))");r("(.40,.012,.012))","(.012,.09,.48))")
r("line=s01(.08,.8,z['cav'])","line=np.clip(groove,0,1)")
r("'iron',(.055,.058,.064)","'iron',(.035,.050,.090)");r("'plate',(.030,.031,.034)","'plate',(.020,.034,.075)");r("'line',(.62,.022,.018)","'line',(.02,.16,.75)")
r("'pad',(.028,.029,.032)","'pad',(.022,.038,.085)");r("'shoe',(.05,.053,.06)","'shoe',(.05,.07,.12)");r("(.035,.037,.042),(.72,.72,.72)","(.020,.036,.085),(.80,.84,.90)")
r("s.view_settings.look='AgX - High Contrast'","s.view_settings.view_transform='Standard'") if "look='AgX - High Contrast'" in s else None
# ink: a second pass of normals and depth, its edges drawn as the app's line
i=s.index("from PIL import Image")
s=s[:i]+'''from PIL import Image
ink=bpy.data.materials.new('ink');ink.use_nodes=True;t_=ink.node_tree;t_.nodes.clear();ge=t_.nodes.new('ShaderNodeNewGeometry');vt=t_.nodes.new('ShaderNodeVectorTransform');vt.vector_type='NORMAL';vt.convert_from='WORLD';vt.convert_to='CAMERA';t_.links.new(ge.outputs['Normal'],vt.inputs[0])
cd=t_.nodes.new('ShaderNodeCameraData');sx=t_.nodes.new('ShaderNodeSeparateXYZ');t_.links.new(vt.outputs[0],sx.inputs[0]);cx=t_.nodes.new('ShaderNodeCombineXYZ')
def mm_(o,a,b):
    q=t_.nodes.new('ShaderNodeMath');q.operation=o;t_.links.new(a,q.inputs[0]);q.inputs[1].default_value=b;return q.outputs[0]
t_.links.new(mm_('ADD',mm_('MULTIPLY',sx.outputs[0],.5),.5),cx.inputs[0]);t_.links.new(mm_('ADD',mm_('MULTIPLY',sx.outputs[1],.5),.5),cx.inputs[1]);t_.links.new(mm_('DIVIDE',cd.outputs['View Z Depth'],12.),cx.inputs[2])
em=t_.nodes.new('ShaderNodeEmission');t_.links.new(cx.outputs[0],em.inputs[0]);ou=t_.nodes.new('ShaderNodeOutputMaterial');t_.links.new(em.outputs[0],ou.inputs[0])
from scipy.ndimage import gaussian_filter as gf,maximum_filter
def lines(p):
    sr=s.render;q=p[:-4]+'_n.exr';old_=(s.cycles.samples,s.cycles.use_denoising);s.cycles.samples=6;s.cycles.use_denoising=False;vl=bpy.context.view_layer;vl.material_override=ink;FLOOR.hide_render=True;sr.image_settings.file_format='OPEN_EXR';sr.image_settings.color_depth='32';vt0=s.view_settings.view_transform;s.view_settings.view_transform='Raw'
    sc.shot(os.path.abspath(q));vl.material_override=None;FLOOR.hide_render=False;s.cycles.samples,s.cycles.use_denoising=old_;sr.image_settings.file_format='PNG';sr.image_settings.color_depth='8';s.view_settings.view_transform=vt0
    im=bpy.data.images.load(os.path.abspath(q));w_,h_=im.size;a=np.array(im.pixels[:],'f').reshape(h_,w_,4)[::-1];os.remove(q)
    al=a[...,3];u=np.where(al[...,None]>.01,a[...,:3]/np.maximum(al[...,None],.01),0);dep=np.where(al>.5,u[...,2]*12,20.);G_=lambda x:np.hypot(*np.gradient(gf(x,.7)))
    e=np.clip((np.minimum(G_(dep),.5)-.012)*30,0,1);e2=np.clip((G_(u[...,0])+G_(u[...,1])-.085)*7,0,1)*(al>.5);sil=np.clip(G_(al)*3,0,1)
    return np.clip(np.maximum.reduce([e*.9,e2*.55,sil]),0,1),al
'''+s[i+len("from PIL import Image"):]
i=s.index("def comp(p):");j=s.index("old=[]\nfor i in fi:")
s=s[:i]+'''INK=np.array([24,44,92.])
def comp(p):
    a=np.asarray(Image.open(p).convert('RGBA')).astype(float);al=a[...,3:]/255;L_,sa=lines(p);L_=gf(L_,.5)[...,None]*.9
    o=a[...,:3]*(1-L_)+INK*L_;A_=np.maximum(al,L_*(np.maximum(sa[...,None],al)>.02));out=np.concatenate([o,A_*255],-1)
    Image.fromarray(np.clip(out+.5,0,255).astype('u1'),'RGBA').save(p)
'''+s[j:]
open('art.py','w').write(s)
s=open('art.py').read()
r("return s01(.36,.56,x)","return s01(.20,.46,x)")
r("L(-2.1,2.4,1.7,1.0,125);L(2.6,1.1,1.9,1.8,22,(.93,.96,1))","L(-2.3,2.2,1.1,.8,92);L(2.6,1.1,1.9,1.8,9,(.80,.88,1))")
s=s.replace("sc.world((.93,.95,1),.38)","sc.world((.86,.92,1),.30)")
# the second pass at twice the size: a clean, even line
r("s.cycles.samples=6;","s.cycles.samples=8;sr.resolution_percentage=200;")
r("s.cycles.samples,s.cycles.use_denoising=old_;","s.cycles.samples,s.cycles.use_denoising=old_;sr.resolution_percentage=100;")
i=s.index("    al=a[...,3];u=");j=s.index("def comp(p):")
s=s[:i]+'''    al=a[...,3];u=np.where(al[...,None]>.01,a[...,:3]/np.maximum(al[...,None],.01),0);G_=lambda x,k:np.hypot(*np.gradient(gf(x,k)))
    m=al>.5;dep=np.where(m,u[...,2]*12,0.);far=dep.max()+.25;dep=np.where(m,dep,far)
    sil=np.clip(G_(gf(al,1.2),1.0)*9-.25,0,1);oc=np.clip((G_(dep,1.1)-.016)*26,0,1)*m;cr=np.clip((G_(u[...,0],1.3)+G_(u[...,1],1.3)-.060)*9,0,1)*m
    e=np.maximum.reduce([sil,oc*.85,cr*.45]);e=gf(e,.8);e=e.reshape(h_//2,2,w_//2,2).mean((1,3));return np.clip(e*1.25,0,1),al.reshape(h_//2,2,w_//2,2).mean((1,3))
'''+s[j:]
i=s.index("def comp(p):");j=s.index("old=[]\nfor i in fi:")
s=s[:i]+'''INK=np.array([20,40,92.])
from PIL import ImageDraw
def star():
    k=3;im=Image.new('L',(Wd*k,Hd*k),0);dr=ImageDraw.Draw(im);cx_,cy_=Wd*k/2,Hd*k*.47;R_=min(Wd,Hd)*k*.455
    def poly(R,ri,rot,w,v):
        q=[(cx_+(R if t%2==0 else R*ri)*math.cos(math.pi/8*t+rot),cy_+(R if t%2==0 else R*ri)*math.sin(math.pi/8*t+rot)) for t in range(16)];dr.line(q+[q[0],q[1]],fill=v,width=w,joint='curve')
    def ring(R,w,v):dr.ellipse([cx_-R,cy_-R,cx_+R,cy_+R],outline=v,width=w)
    for sq in (0,math.pi/4):
        q=[(cx_+R_*math.cos(sq+math.pi/2*t+math.pi/4),cy_+R_*math.sin(sq+math.pi/2*t+math.pi/4)) for t in range(4)];dr.line(q+q[:2],fill=120,width=int(1.6*k),joint='curve')
    ring(R_,int(1.2*k),90);ring(R_*.62,int(1*k),60)
    return np.asarray(im.resize((Wd,Hd),Image.LANCZOS)).astype(float)/255
STAR=star();YY,XX=np.mgrid[0:Hd,0:Wd];HALO=np.exp(-(((XX/Wd-.5)/.36)**2+((YY/Hd-.47)/.36)**2)**1.4)
def comp(p):
    a=np.asarray(Image.open(p).convert('RGBA')).astype(float);al=a[...,3:]/255;L_,sa=lines(p);L_=L_[...,None]*.92;sa=np.clip(sa,0,1)[...,None]
    # the shadow only: near the figure, in ink, never a grey sweep
    sh_=np.clip(al-sa,0,1)*(1-a[...,:3].mean(-1,keepdims=True)/255);feet=np.where(sa[...,0].max(1)>.5)[0].max();xs=np.where(sa[...,0].max(0)>.5)[0];cx_=(xs.min()+xs.max())/2;wd_=max(60,(xs.max()-xs.min())/2)
    fall=np.exp(-(((XX-cx_)/(wd_*1.15))**2+((YY-feet)/(Hd*.10))**2))[...,None];sh_=gf(sh_[...,0],3)[...,None]*fall*1.3
    base=np.clip(np.maximum(sh_*.8,np.maximum(HALO*.07,STAR*.42)[...,None]*(1-sa)),0,1)
    fig=a[...,:3]*(1-L_)+INK*L_;fa=np.maximum(sa,L_);out=fa+base*(1-fa);col=(fig*fa+np.array([38,92,214.])*np.where(sh_>base*.7,.35,1)*base*(1-fa))/np.maximum(out,1e-4)
    Image.fromarray(np.clip(np.concatenate([col,out*255],-1)+.5,0,255).astype('u1'),'RGBA').save(p)
'''+s[j:]
open('art.py','w').write(s)
s=open('art.py').read()
r("P1=sm(P1,8);P2=sm(P2,8)","P1=sm(P1,70);P2=sm(P2,70)")
r("return s01(.20,.46,x)","return s01(.30,.44,x)")
open('art.py','w').write(s)
s=open('art.py').read()
# ---- shorts to just above the knee, loose, with folds, a waistband and a stripe
s=s.replace("(.40-al)*np.linalg.norm(kn-hip)","(.84-al)*np.linalg.norm(kn-hip)")
r(",14) for k in range(3)],1)\nkeepS",",70) for k in range(3)],1)\nkeepS")
i=s.index("SV=(sv+N0*");j=s.index(";SW=W[uS]")
s=s[:i]+'''lg=s01(.10,.84,al);from mathutils import noise as _no,Vector as _V
sn=nrm(sv,F);sn*=np.sign((sn*N0).sum());ang_=np.arctan2(sv[:,0]-hip[0],abs(sv[:,2])-hip[2]*.9)
fo=np.array([_no.noise(_V((3.2*a_,9*b_,c_*7)))+.5*_no.noise(_V((7*a_,17*b_+4,c_*13))) for a_,b_,c_ in zip(ang_[uS],sv[uS,1]+.35*np.cos(ang_[uS]*2)*lg[uS]*.2,np.sign(sv[uS,2])*3+abs(sv[uS,2]))])
band=s01(.034,.028,dW_:=((hip[1]+.085-.03*front)-V0[:,1]))
off_=.0075+.021*lg[uS]*(1-band[uS])+fo*(.0015+.0065*lg[uS]+.004*s01(.0,.12,dW_[uS]))*(1-band[uS])
SV=sv[uS]+sn[uS]*off_[:,None]'''+s[j:]
r("S1=sm(P1,4)[uS]","Sb=band[uS];Ss=(np.exp(-((ang_-.12)/.115)**2)*(1-band)*(abs(sv[:,2])>.06))[uS];Sh=s01(.016,.011,inS)[uS];S1=sm(P1,4)[uS]")
# ---- the face, and the skin itself
i=s.index("hair=sm(hair,2)")
s=s[:i]+'''Ey=np.load('eyes.npz');ec=Ey['el'].mean(0);A_=V0.copy();A_[:,2]=abs(A_[:,2]);q=A_-ec
brow=np.exp(-((q[:,1]-(.0225-.10*np.clip(q[:,2]-.006,0,1)+.10*np.clip(-q[:,2],0,1)))/.0040)**2)*s01(-.024,-.014,q[:,2])*(1-s01(.018,.032,q[:,2]))*(V0[:,0]>ec[0]-.02)*hw
lips=np.exp(-((V0[:,1]-(ec[1]-.0690))/.0068)**2)*(1-s01(.015,.027,A_[:,2]))*(V0[:,0]>ec[0]+.002)*hw
beard=s01(.0,.02,(ec[1]-.040)-V0[:,1])*s01(-.055,-.03,q[:,0])*hw*(1-lips)*s01(ec[1]-.150,ec[1]-.125,V0[:,1])
sock=s01(.150,.146,V0[:,1])*(1-armw>0)
'''+s[i:]
r("hide=(inS>.012)|(V0[:,1]<.085)","hide=(inS>.030)|(V0[:,1]<.070)")
i=s.index("SKIN=(");j=s.index("\nMT={2:")
s=s[:i]+'''SKIN=(.50,.275,.175);LINE=(.17,.060,.030);RED=(.010,.105,.70);RED2=(.115,.27,.66);HAIR=(.014,.010,.009)
bm=sc.mat('body',SKIN,.46,0,.42);n=NT(bm)
def noise_(sc_,det_=3):
    q=n.t.nodes.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=sc_;q.inputs['Detail'].default_value=det_;return q.outputs[0]
def rng_(v,a,b):
    q=n.t.nodes.new('ShaderNodeMapRange');n.t.links.new(v,q.inputs[0]);q.inputs[1].default_value=a;q.inputs[2].default_value=b;return q.outputs[0]
c=n.mix(rng_(noise_(9),.35,.70),(.455,.235,.145),(.56,.325,.215));c=n.mix(n.math('MULTIPLY',rng_(noise_(60,2),.45,.75),.35),c,(.44,.185,.12))
c=n.mix(n.math('MULTIPLY',n.at('cav'),.62),c,LINE);c=n.mix(n.math('MULTIPLY',n.at('lips'),.62),c,(.36,.105,.085));c=n.mix(n.math('MULTIPLY',n.at('beard'),.20),c,(.10,.075,.07))
c=n.mix(n.math('MULTIPLY',n.at('p2'),.82),c,RED2);c=n.mix(n.math('MULTIPLY',n.at('p1'),.90),c,RED);c=n.mix(n.math('MULTIPLY',n.math('MULTIPLY',n.at('cav'),n.at('p1')),.75),c,(.0,.015,.15))
c=n.mix(n.math('MULTIPLY',n.at('brow'),.85),c,HAIR);c=n.mix(n.at('hair'),c,HAIR);c=n.mix(n.at('sock'),c,(.82,.84,.88));n.put('Base Color',c)
n.put('Roughness',n.math('ADD',n.math('MULTIPLY',n.at('hair'),.30),n.math('ADD',n.math('MULTIPLY',noise_(30),.14),.40)))
n.b.inputs['Subsurface Weight'].default_value=.10;n.b.inputs['Subsurface Radius'].default_value=(.9,.32,.16);n.b.inputs['Subsurface Scale'].default_value=.012
wn=n.t.nodes.new('ShaderNodeTexNoise');wn.inputs['Scale'].default_value=38;wn.inputs['Detail'].default_value=3;wob=wn.outputs[0]
f=n.math('SINE',n.math('ADD',n.math('MULTIPLY',n.at('lat'),2*math.pi/.0042),n.math('MULTIPLY',wob,9)),None)
f=n.math('MULTIPLY',f,n.math('MULTIPLY',n.at('fib'),n.math('ADD',n.math('MULTIPLY',n.at('p1'),.8),.10)));bp=n.t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.30;bp.inputs['Distance'].default_value=.0010;n.t.links.new(f,bp.inputs['Height'])
po=n.t.nodes.new('ShaderNodeBump');po.inputs['Strength'].default_value=.16;po.inputs['Distance'].default_value=.0006;n.t.links.new(noise_(650,2),po.inputs['Height']);n.t.links.new(bp.outputs[0],po.inputs['Normal'])
b2=n.t.nodes.new('ShaderNodeBump');b2.inputs['Distance'].default_value=.0016;n.t.links.new(noise_(480),b2.inputs['Height']);n.t.links.new(n.at('hair'),b2.inputs['Strength']);n.t.links.new(po.outputs[0],b2.inputs['Normal']);n.t.links.new(b2.outputs[0],n.b.inputs['Normal'])
CL=(.018,.030,.066);cm=sc.mat('cloth',CL,.80,0,.25);n=NT(cm);c=n.mix(n.at('st'),CL,(.030,.17,.72));c=n.mix(n.at('bd'),c,(.010,.016,.036));c=n.mix(n.at('hm'),c,(.010,.018,.042));c=n.mix(n.math('MULTIPLY',n.at('p2'),.55),c,(.07,.18,.46));c=n.mix(n.math('MULTIPLY',n.at('p1'),.80),c,(.010,.10,.60));n.put('Base Color',c);n.b.inputs['Sheen Weight'].default_value=.35
wv=n.t.nodes.new('ShaderNodeTexNoise');wv.inputs['Scale'].default_value=520;b3=n.t.nodes.new('ShaderNodeBump');b3.inputs['Strength'].default_value=.25;b3.inputs['Distance'].default_value=.0008;n.t.links.new(wv.outputs[0],b3.inputs['Height']);n.t.links.new(b3.outputs[0],n.b.inputs['Normal'])'''+s[j:]
r("dict(cav=line*.75,","dict(brow=brow,lips=lips,beard=beard,sock=sock,cav=line*.75,")
r("attr(so,'p1',sharp(S1))","attr(so,'st',Ss);attr(so,'bd',Sb);attr(so,'hm',Sh);attr(so,'p1',sharp(S1))")
# the eyes: the body's own, white, iris and pupil
i=s.index("ey=np.unique(np.array(d['eyes']))");j=s.index("SHW=np.zeros(")
s=s[:i]+'''EV=np.vstack([Ey['el'],Ey['er']]);ET=np.vstack([Ey['elt'],Ey['ert']+len(Ey['el'])]);eo=sc.mesh('eyes',B(EV),ET,MT['eye']);EW=np.zeros((len(EV),len(KEEP)));EW[:,KEEP.index('head')]=1
_c=np.vstack([np.tile(Ey['el'].mean(0),(len(Ey['el']),1)),np.tile(Ey['er'].mean(0),(len(Ey['er']),1))]);_v=EV-_c;_v/=np.linalg.norm(_v,axis=1,keepdims=True);attr(eo,'look',np.degrees(np.arccos(np.clip(_v[:,0],-1,1))))
n=NT(MT['eye']);_l=n.at('look')
def step_(a,b):
    q=n.t.nodes.new('ShaderNodeMapRange');n.t.links.new(_l,q.inputs[0]);q.inputs[1].default_value=a;q.inputs[2].default_value=b;return q.outputs[0]
c=n.mix(step_(11,14),(.004,.004,.005),(.11,.050,.022));c=n.mix(step_(25,28),c,(.66,.64,.62));n.put('Base Color',c);n.b.inputs['Roughness'].default_value=.12
'''+s[j:]
s=s.replace("setv(eo,skin(d['P'][ey],EW,Q))","setv(eo,skin(EV,EW,Q))")
# light for skin: warmer key, softer ink
r("L(-2.3,2.2,1.1,.8,92);L(2.6,1.1,1.9,1.8,9,(.80,.88,1))","L(-2.2,2.3,1.5,1.1,118,(1,.965,.92));L(2.6,1.1,1.9,1.8,20,(.86,.92,1))")
s=s.replace("sc.world((.86,.92,1),.30)","sc.world((.92,.95,1),.42)")
r("L_=L_[...,None]*.92","L_=L_[...,None]*float(os.environ.get('INK','.55'))")
open('art.py','w').write(s)
s=open('art.py').read()
r("\nkeepS=","\nsv14=np.stack([sm(V0[:,k],10) for k in range(3)],1);_dw=(hip[1]+.085-.03*front)-V0[:,1];_t=s01(.05,.20,_dw)[:,None];sv=sv14*(1-_t)+sv*_t;_g=((sv-V0)*N0).sum(1);sv=sv+N0*np.maximum(.0015-_g,0)[:,None]\nkeepS=")
r("fo*(.0015+.0065*lg[uS]+.004*s01(.0,.12,dW_[uS]))","fo*(.004+.013*lg[uS]+.004*s01(.03,.12,dW_[uS]))")
r("+.021*lg[uS]*","+.020*lg[uS]*")
# folds that hang from the hip and gather at the crotch
r("fo=np.array([","fo=.55*np.sin(ang_[uS]*7+3*np.sin(sv[uS,1]*9))*s01(.02,.3,lg[uS])+np.array([")
r("'.55'","'.42'");r("sil=np.clip(G_(gf(al,1.2),1.0)*9-.25,0,1)","sil=np.clip(G_(gf(al,2.4),1.6)*9-.25,0,1)");r("cr*.45","cr*.18")
open('art.py','w').write(s)
s=open('art.py').read()
# shorts: matte black, straight, to the knee, gathered under the band, a drawstring
s=s.replace("(.84-al)*np.linalg.norm(kn-hip)","(.95-al)*np.linalg.norm(kn-hip)")
r("fo*(.004+.013*lg[uS]+.004*s01(.03,.12,dW_[uS]))","(fo*(.003+.0065*lg[uS]*(1-.75*s01(.60,.95,al[uS])))+.0032*np.sin(ang_[uS]*46+4*_no.noise(_V((1,2,3))))*s01(.034,.045,dW_[uS])*(1-s01(.06,.12,dW_[uS])))")
r("+.020*lg[uS]*","+.026*s01(.05,.60,al[uS])*")
r("Sb=band[uS];","Sb=band[uS];Dz=np.maximum(np.exp(-((V0[:,2]-(.010+.05*np.clip(dW_-.02,0,1)))/.0028)**2),np.exp(-((V0[:,2]+(.012+.02*np.clip(dW_-.02,0,1)))/.0028)**2))*(V0[:,0]>.03)*s01(.012,.016,dW_)*(1-s01(.150,.153,dW_));Dz=Dz[uS];")
r("attr(so,'st',Ss);","attr(so,'st',Ss*0);attr(so,'dz',Dz);")
r("CL=(.018,.030,.066)","CL=(.013,.014,.018)");r("(.010,.016,.036));c=n.mix(n.at('hm'),c,(.010,.018,.042))","(.008,.009,.012));c=n.mix(n.at('hm'),c,(.008,.009,.012));c=n.mix(n.at('dz'),c,(.55,.57,.62))")
# socks and trainers
r("sock=s01(.150,.146,V0[:,1])","sock=s01(.236,.232,V0[:,1])")
r("(.020,.036,.085),(.80,.84,.90)","(.74,.75,.77),(.60,.61,.63)")
# hair with body, a short beard
r("DD=hair**2*.004","_hn=np.zeros(len(V0));_hi=np.where((hair>.02)|(beard>.02))[0];_hn[_hi]=[_no2.noise(_V2((a_*95,b_*95,c_*95)))+.6*_no2.noise(_V2((a_*210,b_*210,c_*210))) for a_,b_,c_ in V0[_hi]];DD=hair**1.4*(.013+.0055*_hn)+beard*(.0035+.0022*_hn)")
r("Ey=np.load('eyes.npz')","from mathutils import noise as _no2,Vector as _V2;Ey=np.load('eyes.npz')")
i=s.index("beard=s01(");j=s.index("\nsock=")
s=s[:i]+'''_mu=np.exp(-((V0[:,1]-(ec[1]-.0585))/.0050)**2)*(1-s01(.022,.030,A_[:,2]))*(q[:,0]>-.004)
_jw=s01(.0,.012,(ec[1]-.052-.30*np.clip(-.012-q[:,0],0,1)*-1)-V0[:,1])*s01(-.066,-.056,q[:,0])*s01(ec[1]-.140,ec[1]-.122,V0[:,1])
beard=sm(np.clip(np.maximum(_mu,_jw)*(1-np.clip(lips*1.6,0,1)),0,1)*hw,3)'''+s[j:]
r("n.at('beard'),.20),c,(.10,.075,.07)","n.at('beard'),.93),c,HAIR")
r(".14),.40)",".12),.52)")
r("'.42'","'.16'")
r("L(-2.2,2.3,1.5,1.1,118,(1,.965,.92))","L(-2.2,2.3,1.2,1.3,112,(1,.965,.92))")
open('art.py','w').write(s)
s=open('art.py').read()
r("attr(so,'dz',Dz)","attr(so,'dz',Dz*0)")
r("sv14=np.stack(","_g3=np.exp(-(V0[:,2]/.085)**4)*s01(-.02,.03,V0[:,0]);_s3=np.stack([sm(V0[:,k],420) for k in range(3)],1);_w3=(_g3*s01(.03,.07,(hip[1]+.085-.03*front)-V0[:,1]))[:,None];sv=sv*(1-_w3)+(_s3+np.array([.012,0,0]))*_w3\nsv14=np.stack(")
r("_g=((sv-V0)*N0).sum(1);sv=sv+N0*np.maximum(.0015-_g,0)[:,None]","_g=((sv-V0)*N0).sum(1);sv=sv+N0*(np.maximum(.0015-_g,0)*(1-_w3[:,0]))[:,None]")
r("(.74,.75,.77),(.60,.61,.63)","(.030,.032,.038),(.70,.71,.73)")
s=s.replace("(.455,.235,.145),(.56,.325,.215)","(.49,.27,.165),(.60,.365,.24)")
r("(.82,.84,.88))","(.62,.63,.66))")
open('art.py','w').write(s)
s=open('art.py').read()
r("Q=dq(f_['M'])","Q=dq(__import__('grip').fix(f_['M'],f_['s'],J,KEEP))")
# the shoulder: the arm turns the arm, the chest and the back stay with the trunk
i=s.index("s01=lambda a,b,x:")
s=s[:i]+'''_ch=np.maximum.reduce([G[:,names.index(k)] for k in('chest','upperchest','lats','serratus')]);_ch=np.clip(sm(np.clip(_ch,0,1),25)*1.35,0,1)
for _s,_z in(('.L',1),('.R',-1)):
    _a=[i for i,k in enumerate(KEEP) if k.endswith(_s) and k.startswith(('upperarm','lowerarm','wrist','finger','metac'))];wa_=W[:,_a].sum(1);_j=np.array(J['upperarm01'+_s][0]);_e=np.array(J['lowerarm01'+_s][0]);_d=(_e-_j)/np.linalg.norm(_e-_j);_t=(V0-_j)@_d
    _lim=(lambda t:t*t*(3-2*t))(np.clip((_t+.035)/(.085),0,1));k_=np.where(wa_>1e-4,np.minimum(1,(1-.88*_ch*(1-(lambda t:t*t*(3-2*t))(np.clip((_t-.04)/.07,0,1))))),1.);k_=sm(k_,14);cut=wa_*(1-k_)
    W[:,_a]*=k_[:,None];W[:,KEEP.index('spine01')]+=cut*.62;W[:,KEEP.index('shoulder01'+_s)]+=cut*.38
'''+s[i:]
# the deltoid rounds up as the arm lifts, the biceps as the elbow bends
r("def pose(Q):","""DEL=np.clip(sm(np.maximum.reduce([G[:,names.index(k)] for k in('sidedelt','frontdelt','reardelt')]),18),0,1);BIC=np.clip(sm(G[:,names.index('biceps')],14),0,1);AB=[0,0,0,0]
def pose(Q):""")
r("return P+n_*DD[:,None]","zz=V0[:,2]>0;return P+n_*(DD+DEL*np.where(zz,AB[0],AB[1])*.013+BIC*np.where(zz,AB[2],AB[3])*.008)[:,None]")
r("P1=sm(P1,70);P2=sm(P2,70)","""if 'sidedelt' in X['hl'] and X['hl']['sidedelt']>=.9:
    for k,v in(('frontdelt',.62),('reardelt',.62)):P1=np.maximum(P1,G[:,names.index(k)]*v)
P1=sm(P1,34);P2=sm(P2,34)""")
r("setv(bo,pose(Q))","""_M=np.array(f_['M']).reshape(-1,4,4).transpose(0,2,1);_p=lambda k:(_M[KEEP.index(k)]@np.r_[J[k][0],1])[:3]
    for _n,_s in enumerate(('.L','.R')):
        _u=_p('lowerarm01'+_s)-_p('upperarm01'+_s);_f=_p('wrist'+_s)-_p('lowerarm01'+_s);_dn=_p('spine05')-_p('spine01');_an=lambda a,b:math.degrees(math.acos(np.clip(a@b/np.linalg.norm(a)/np.linalg.norm(b),-1,1)))
        AB[_n]=float(np.clip((_an(_u,_dn)-35)/55,0,1));AB[2+_n]=float(np.clip((_an(_u,_f)-30)/80,0,1))
    setv(bo,pose(Q))""")
open('art.py','w').write(s)
s=open('art.py').read()
# the front of the shorts: cloth laid flat across the thighs
i=s.index("_g3=np.exp(");j=s.index("sv14=np.stack(",i)
s=s[:i]+'''_w3=np.zeros((len(V0),1))
'''+s[j:]
r("lg=s01(.10,.84,al)","""_dw2=(hip[1]+.085-.03*front)-V0[:,1];_yb=np.round(sv[:,1]/.012).astype(int);_sel=(abs(sv[:,2])>.075)&(abs(sv[:,2])<.125)&keepS;_tab={b:np.quantile(sv[_sel&(_yb==b),0],.97) for b in np.unique(_yb[_sel])}
_xr=np.array([_tab.get(b,np.nan) for b in _yb]);_wf=np.nan_to_num((1-s01(.060,.088,abs(sv[:,2])))*s01(-.01,.03,sv[:,0])*s01(.015,.05,_dw2)*(1-s01(.30,.42,_dw2)));_wf[np.isnan(_xr)]=0;_xr=np.nan_to_num(_xr);sv[:,0]+=(_xr+.002-sv[:,0])*_wf;_wf=_wf
for _ in range(1):
    _q=np.stack([sm(sv[:,k],30) for k in range(3)],1);_m3=np.clip(_wf*1.2,0,1)[:,None];sv=sv*(1-_m3)+_q*_m3
lg=s01(.10,.84,al)""")
r("sn=nrm(sv,F);","sn=np.stack([sm(nrm(sv,F)[:,k],20) for k in range(3)],1);sn/=np.linalg.norm(sn,axis=1,keepdims=True)+1e-9;")
r("return s01(.30,.44,x)","return s01(.36,.50,x)")
open('art.py','w').write(s)
s=open('art.py').read()
r("open('j/'+ID+'.json')","open(os.environ.get('JD','jp')+'/'+ID+'.json')")
# the waistband sits at the waist, and moves with the trunk, not the thigh
s=s.replace("hip[1]+.085-.03*front","hip[1]+.128-.028*front")
r("def pose(Q):","""_top=s01(-.01,.07,V0[uS,1]-hip[1]);_leg=[i for i,k in enumerate(KEEP) if k.startswith('upperleg')];SW=SW.copy();_c=SW[:,_leg].sum(1)*_top;SW[:,_leg]*=(1-_top)[:,None];SW[:,KEEP.index('root')]+=_c
def pose(Q):""")
open('art.py','w').write(s)
s=open('art.py').read()
# thresholds follow the raised waist
s=s.replace("s01(.015,.05,_dw2)*(1-s01(.30,.42,_dw2))","s01(.03,.09,_dw2)*(1-s01(.36,.46,_dw2))")
# cloth spans the centre at the back as it does at the front, and moves as one sheet there
r("lg=s01(.10,.84,al)","""_tb={b:np.quantile(sv[_sel&(_yb==b),0],.04) for b in np.unique(_yb[_sel])};_xb=np.array([_tb.get(b,np.nan) for b in _yb]);_wb=(1-s01(.050,.080,abs(sv[:,2])))*s01(.01,-.02,sv[:,0])*s01(.05,.11,_dw2)*(1-s01(.36,.46,_dw2));_wb=np.where(np.isnan(_xb),0,_wb);_xb=np.nan_to_num(_xb);sv[:,0]+=np.minimum(_xb-sv[:,0],0)*_wb
_q=np.stack([sm(sv[:,k],30) for k in range(3)],1);_m3=np.clip(_wb*1.2,0,1)[:,None];sv=sv*(1-_m3)+_q*_m3
lg=s01(.10,.84,al)""")
r("def pose(Q):","""_mid=((1-s01(.035,.095,abs(V0[:,2])))*s01(hip[1]-.20,hip[1]-.08,V0[:,1]))[uS,None];_WS=np.stack([sm(np.pad(np.zeros(0),(0,0)) if 0 else W[:,i],60) if W[:,i].any() else W[:,i] for i in range(W.shape[1])],1)[uS]
SW=SW*(1-_mid)+_WS*_mid;SW/=SW.sum(1,keepdims=True)
_ole=np.zeros((len(V0),2));_oD=np.zeros((len(V0),3))
for _n,_s in enumerate(('.L','.R')):
    _a,_b,_c=[np.array(J[k+_s][0]) for k in('upperarm01','lowerarm01','wrist')];_o=(_b-_a)/np.linalg.norm(_b-_a)-(_c-_b)/np.linalg.norm(_c-_b);_o/=np.linalg.norm(_o)
    _pt=_b+_o*.038;_ole[:,_n]=np.exp(-(((V0-_pt)**2).sum(1)/.024**2))*np.clip(N0@_o+.2,0,1)
OL=[0,0]
def pose(Q):""")
r("+BIC*np.where(zz,AB[2],AB[3])*.008)","+BIC*np.where(zz,AB[2],AB[3])*.008+(_ole[:,0]*AB[2]+_ole[:,1]*AB[3])*.013)")
open('art.py','w').write(s)
s=open('art.py').read()
# smoothing remembered on disk: the same body is prepared once, not on every render
r("def sm(x,k):\n","import hashlib\ndef sm(x,k):\n    if k<8:return sm_(x,k)\n    x=np.asarray(x,float);p='cache/%s.npy'%hashlib.sha1(x.tobytes()+b'%d'%k).hexdigest()\n    try:return np.load(p)\n    except Exception:pass\n    y=sm_(x,k);t='%s.%d.npy'%(p,os.getpid());np.save(t,y);os.replace(t,p);return y\ndef sm_(x,k):\n")
r("if W[:,i].any() else W[:,i] for i in","if W[uS,i].max()>.02 else W[:,i] for i in")
# in pose() the shapes change every frame: do not store those
i=s.index("def pose(Q):");s=s[:i]+s[i:].replace("sm(P[:,k],10)","sm_(P[:,k],10)")
open('art.py','w').write(s)
s=open('art.py').read()
r("+.10*np.clip(-q[:,2],0,1)))/.0040)","-.12*np.clip(-q[:,2],0,1)-.0015))/.0046)")
r("beard*(.0035+.0022*_hn)","beard*(1-np.clip(sm(_mu.astype(float),6)*2,0,1))*(.0000+.0000*_hn)")
r("(1-s01(.050,.080,abs(sv[:,2])))*s01(.01,-.02,sv[:,0])","(1-s01(.080,.115,abs(sv[:,2])))*s01(.01,-.02,sv[:,0])")
r("n.math('MULTIPLY',n.at('p1'),.80),c,(.010,.10,.60)","n.math('MULTIPLY',n.at('p1'),.62),c,(.018,.085,.42)")
r("bp.inputs['Strength'].default_value=.30","bp.inputs['Strength'].default_value=.14")
# the band lies on the skin: no flare at its corners
r("SV=sv[uS]+sn[uS]*off_[:,None]","""_bt=s01(.055,.0,dW_[uS])[:,None];_VS=np.stack([sm(V0[:,k],9) for k in range(3)],1)[uS];_nh=N0[uS]*[1,0,1];_nh/=np.linalg.norm(_nh,axis=1,keepdims=True)+1e-9
SV=sv[uS]+sn[uS]*off_[:,None];_y=SV[:,1].copy();SV=SV*(1-_bt)+(_VS+_nh*.0045)*_bt;SV[:,1]=_y""")
r("pts=np.array([b for f_ in fr for b","_ff=[fr[i] for i in fi] if 'FIT' in os.environ else fr\npts=np.array([b for f_ in _ff for b")
r("for f_ in fr[::max(1,len(fr)//4)]:","for f_ in _ff[::max(1,len(_ff)//4)]:")
open('art.py','w').write(s)
s=open('art.py').read()
# across the seat the two legs share the cloth, and the posed cloth is drawn tight
r("_ole=np.zeros((len(V0),2))","""for _k in('upperleg01','upperleg02'):
    _l,_r=KEEP.index(_k+'.L'),KEEP.index(_k+'.R');_t=SW[:,_l]+SW[:,_r];_zz=V0[uS,2];_g=.5+.5*np.clip(_zz/.085,-1,1)*(1.5-.5*np.clip(_zz/.085,-1,1)**2);_m1=_mid[:,0]
    SW[:,_l]=SW[:,_l]*(1-_m1)+_t*_g*_m1;SW[:,_r]=SW[:,_r]*(1-_m1)+_t*(1-_g)*_m1
_E=np.vstack([SF[:,[0,1]],SF[:,[1,2]],SF[:,[2,3]],SF[:,[3,0]]]);_E=np.vstack([_E,_E[:,::-1]]);_dg=np.maximum(np.bincount(_E[:,0],minlength=len(uS)),1)
_rx=np.clip((1-s01(.09,.13,abs(V0[uS,2])))*s01(.02,.07,dW_[uS])*s01(hip[1]-.30,hip[1]-.20,V0[uS,1]),0,1)
def tight(P):
    q=P.copy()
    for _ in range(90):
        a=np.stack([np.bincount(_E[:,0],q[_E[:,1],k],len(q)) for k in range(3)],1)/_dg[:,None];q=q+(a-q)*(.8*_rx)[:,None]
    return q
_ole=np.zeros((len(V0),2))""")
r("setv(so,skin(SV,SW,Q))","setv(so,tight(skin(SV,SW,Q)))")
open('art.py','w').write(s)
s=open('art.py').read()
r("hide=(inS>.030)","hide=(inS>.020)")
# in motion: the camera drifts, the muscle brightens as the weight moves, the hands draw their path
i=s.index("old=[]\nfor i in fi:")
s=s[:i]+'''MOV='MOVE' in os.environ;bpy.context.view_layer.update();CAM=bpy.context.scene.camera;CM0=CAM.matrix_world.copy();CUR=[0]
def path2d(im_):
    from mathutils import Matrix,Vector
    from bpy_extras.object_utils import world_to_camera_view as w2c
    k=3;L1_=Image.new('L',(Wd*k,Hd*k),0);d1=ImageDraw.Draw(L1_);bpy.context.view_layer.update()
    for h_ in(0,1):
        q=[w2c(bpy.context.scene,CAM,Vector(B(np.array(p_[h_])).tolist())) for p_ in X['path']];q=[(v.x*Wd*k,(1-v.y)*Hd*k) for v in q]
        d1.line(q,fill=70,width=int(2.2*k),joint='curve');n_=CUR[0]+1
        if n_>1:d1.line(q[:n_],fill=235,width=int(2.8*k),joint='curve')
        for e_,v_ in((q[0],150),(q[-1],150)):d1.ellipse([e_[0]-4*k,e_[1]-4*k,e_[0]+4*k,e_[1]+4*k],fill=v_)
    return np.asarray(L1_.resize((Wd,Hd),Image.LANCZOS)).astype(float)/255
def drift(i):
    from mathutils import Matrix,Vector
    if not MOV:return
    t_=i/(len(fr)-1);CUR[0]=i;p_=Matrix.Translation(Vector(B(tg).tolist()));CAM.matrix_world=p_@Matrix.Rotation(math.radians(12*(t_-.5)),4,'Z')@p_.inverted()@CM0
    e_=t_*t_*(3-2*t_)
    for o_,v_ in((bo,sharp(P1)),(so,sharp(S1))):o_.data.attributes['p1'].data.foreach_set('value',(v_*(.74+.26*e_)).astype('f'))
'''+s[i:]
r("f_=fr[i];Q=","drift(i);f_=fr[i];Q=")
r("    fig=a[...,:3]*(1-L_)","    PT=(path2d(None)*.8 if MOV else 0*al[...,0])[...,None]*(1-sa);base=np.maximum(base,PT)\n    fig=a[...,:3]*(1-L_)")
open('art.py','w').write(s)
s=open('art.py').read()
# ======== one quiet figure, one colour ========
# muscles drawn whole, from origin to insertion
r("P1=np.zeros(len(V));P2=np.zeros(len(V))","""_ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
for _s,_z in(('.L',1),('.R',-1)):
    _j,_e=np.array(J['upperarm01'+_s][0]),np.array(J['lowerarm01'+_s][0]);_d=(_e-_j)/np.linalg.norm(_e-_j);_t=(V0-_j)@_d;_l=np.array([0,1,0])-_d*_d[1];_l=_l/np.linalg.norm(_l);_fw=np.cross(_l,_d)*1.;_fw*=np.sign(_fw[0]);_r=V0-_j;_an=np.degrees(np.arctan2(_r@_fw,_r@_l))
    _side=V0[:,2]*_z>.10;_arm=W[:,[i for i,k in enumerate(KEEP) if k.startswith(('upperarm','shoulder01','clavicle')) and k.endswith(_s)]].sum(1);_wd=np.interp(_t,[-.07,-.02,.03,.08,.125,.150],[88,112,108,80,36,0]);_de=_ss(-9,9,_wd-abs(_an))*_ss(-.075,-.06,_t)*_ss(.150,.140,_t)*_side*np.clip(_arm*3,0,1)
    for _n,_m in(('frontdelt',_ss(18,34,_an)),('sidedelt',_ss(-34,-22,_an)*_ss(34,22,_an)),('reardelt',_ss(-18,-34,_an))):
        _c=names.index(_n);G[:,_c]=np.where(_side,_de*_m,G[:,_c])
_zz=abs(V0[:,2]);_y=V0[:,1];_top=np.interp(_zz,[0,.06,.12,.17,.2],[1.285,1.300,1.330,1.375,1.39]);_in=np.interp(_y,[1.06,1.10,1.18,1.26,1.30],[.105,.080,.045,.014,.006]);_ff=np.interp(_y,[1.06,1.15,1.30,1.40],[-.01,.010,.022,.025])
_armw=W[:,[i for i,k in enumerate(KEEP) if k.startswith(('upperarm','lowerarm','wrist','finger','metac'))]].sum(1)
G[:,names.index('lats')]=_ss(-.006,.006,_top-_y)*_ss(-.006,.006,_zz-_in)*_ss(-.008,.008,_ff-V0[:,0])*_ss(1.075,1.10,_y)*np.clip(1-_armw*1.6,0,1)
P1=np.zeros(len(V));P2=np.zeros(len(V))""")
r("P1=sm(P1,34);P2=sm(P2,34)","P1=sm(P1,8);P2=sm(P2,8)")
s=s.replace("return s01(.36,.50,x)","return s01(.40,.54,x)")
r("os.environ.get('BOOST','1')","os.environ.get('BOOST','1.7')")
i=s.index("c=n.mix(rng_(noise_(9)");j=s.index("n.put('Roughness'",i)
s=s[:i]+'''CP=dict(red=((.62,.050,.018),(.20,.008,.006),(.60,.20,.13)),blue=((.030,.13,.70),(.006,.022,.20),(.20,.32,.62)))[os.environ.get('HUE','red')]
c=n.mix(rng_(noise_(9),.3,.75),(.47,.455,.445),(.53,.515,.505))
c=n.mix(n.math('MULTIPLY',n.at('cav'),.90),c,(.075,.070,.070));c=n.mix(n.math('MULTIPLY',n.at('lips'),.45),c,(.24,.19,.18));c=n.mix(n.math('MULTIPLY',n.at('beard'),.93),c,HAIR)
_fb=n.t.nodes.new('ShaderNodeTexNoise');_fb.inputs['Scale'].default_value=38;_st=n.math('SINE',n.math('ADD',n.math('MULTIPLY',n.at('lat'),2*math.pi/.0060),n.math('MULTIPLY',_fb.outputs[0],7)),None);_st=n.math('MULTIPLY',n.math('ADD',n.math('MULTIPLY',_st,.5),.5),n.at('fib'))
def tint(core,edge):
    q=n.mix(rng_(n.at('core'),.10,.80),edge,core);q=n.mix(n.math('MULTIPLY',_st,.30),q,edge);return n.mix(n.math('MULTIPLY',n.at('cav'),.85),q,edge)
c=n.mix(n.math('MULTIPLY',n.at('p2'),.80),c,tint(CP[2],tuple(v*.55 for v in CP[2])));c=n.mix(n.math('MULTIPLY',n.at('p1'),.97),c,tint(CP[0],CP[1]))
c=n.mix(n.math('MULTIPLY',n.at('brow'),.85),c,HAIR);c=n.mix(n.at('hair'),c,HAIR);c=n.mix(n.at('sock'),c,(.70,.70,.70));n.put('Base Color',c)
'''+s[j:]
r("dict(brow=brow,","dict(core=np.clip(sm(np.maximum(sharp(P1),sharp(P2)),40)*1.5-.55,0,1),brow=brow,")
s=s.replace("cav=line*.75,","cav=np.clip(line*1.15,0,1),")
r("n.b.inputs['Subsurface Weight'].default_value=.10","n.b.inputs['Subsurface Weight'].default_value=.0")
r("CL=(.013,.014,.018)","CL=(.016,.016,.017)")
s=s.replace("c,(.018,.085,.42)","c,CP[0]").replace("c,(.07,.18,.46)","c,CP[2]")
import re
for k,v in dict(iron="(.045,.046,.049)",plate="(.022,.022,.024)",pad="(.020,.020,.022)",line="(.045,.046,.049)").items():s=re.sub(r"sc\.mat\('%s',\([^)]*\)"%k,"sc.mat('%s',%s"%(k,v),s)
# no pattern behind: a clean cut-out and its own shadow
r("np.maximum(HALO*.07,STAR*.42)[...,None]*(1-sa)","0*sa")
s=s.replace("np.array([38,92,214.])*np.where(sh_>base*.7,.35,1)","np.array([20,22,28.])")
s=s.replace("INK=np.array([20,40,92.])","INK=np.array([26,26,28.])").replace("'.16'","'.55'")
s=s.replace("(1,.965,.92)","(1,.99,.97)")
open('art.py','w').write(s)
s=open('art.py').read()
r("core=np.clip(sm(np.maximum(sharp(P1),sharp(P2)),40)*1.5-.55,0,1)","core=np.clip(sm(np.maximum(sharp(P1),sharp(P2)),90)*1.35-.25,0,1)")
r("rng_(n.at('core'),.10,.80),edge,core)","rng_(n.at('core'),.0,.95),edge,core)");r("n.math('MULTIPLY',_st,.30)","n.math('MULTIPLY',_st,.20)");r("2*math.pi/.0060","2*math.pi/.0085")
r("(.60,.20,.13)","(.50,.135,.085)");r("(.20,.32,.62)","(.12,.24,.58)")
r("sil=np.clip(G_(gf(al,2.4),1.6)*9-.25,0,1)","sil=np.clip(G_(gf(al,.9),.9)*4.2-.30,0,1)*np.clip(gf(al,1)*2.2-.35,0,1)")
r("s.view_settings.view_transform='Raw'\n","s.view_settings.view_transform='Raw'\n") if 0 else None
# trunk and arm muscles never colour the shorts
r("S1=sm(P1,4)[uS]","_lk=np.maximum.reduce([G[:,names.index(k)] for k in('glutes','gmed','hams','quads','rf','adductors')]);_lk=_lk*any(k in X['hl'] for k in('glutes','gmed','hams','quads','rf','adductors'));S1=(sm(P1,4)*np.clip(_lk*4,0,1))[uS]")
r("S2=sm(P2,4)[uS]","S2=(sm(P2,4)*np.clip(_lk*4,0,1))[uS]")
# the cuts between muscles: local contrast, as an illustrator would press them
r("    fig=a[...,:3]*(1-L_)","""    rgb_=a[...,:3]/255;lum_=rgb_.mean(-1);wt_=np.clip(sa[...,0],.0,1);bl_=lambda k:gf(lum_*wt_,k*Wd/640)/np.maximum(gf(wt_,k*Wd/640),1e-3)
    det_=(lum_-bl_(5))*.60+(lum_-bl_(18))*.38;new_=np.clip(lum_+det_,0.01,1);new_=np.clip(new_+.045*np.sin((new_-.5)*math.pi*2*.5)*1.0-.0,0.01,1);a[...,:3]=np.clip(rgb_*(new_/np.maximum(lum_,.02))[...,None],0,1)*255
    fig=a[...,:3]*(1-L_)""")
r("'BOOST','1.7'","'BOOST','2.2'")
s=s.replace("1.5,1.1,118,","1.2,.8,112,").replace("1.2,1.3,112,","1.2,.8,118,").replace("20,(.86,.92,1)","14,(.95,.97,1)")
open('art.py','w').write(s)
s=open('art.py').read()
# ======== the anatomical body: real muscles, a human head and hands ========
r("bo=sc.mesh('body',B(V),bodyF,bm)","""ECO=os.environ.get('ECO','');TIGHT=float(os.environ.get('TIGHT','0'))
seam=np.zeros(len(V0))
if ECO:
    _h=W[:,KEEP.index('head')]+W[:,KEEP.index('neck03')]+W[:,KEEP.index('neck02')]+W[:,KEEP.index('neck01')];_hy=J['head'][0][1];_cut=_hy-.052-.55*np.clip(V0[:,0]-.03,-.2,.045)+.0*V0[:,0]
    _hd=(V0[:,1]-_cut)*(_h>.5)-(_h<=.5)*1.
    _hn=np.full(len(V0),-1.)
    for _s in('.L','.R'):
        _a,_b=np.array(J['lowerarm01'+_s][0]),np.array(J['wrist'+_s][0]);_d=(_b-_a)/np.linalg.norm(_b-_a);_w=W[:,[i for i,k in enumerate(KEEP) if k.endswith(_s) and k.startswith(('lowerarm','wrist','metac','finger'))]].sum(1);_t=(V0-_b)@_d;_hn=np.where(_w>.5,np.maximum(_hn,_t+.012),_hn)
    _ft=.150-V0[:,1]
    KP=np.maximum.reduce([_hd,_hn] if 'BARE' in os.environ else [_hd,_hn,_ft]);seam=s01(.016,.0,KP);bodyF=F[(KP[F]>0).all(1)&~hide[F].all(1)]
bo=sc.mesh('body',B(V),bodyF,bm)
if ECO:
    Z=np.load('eco_rest.npz',allow_pickle=False);EK=Z['V'].astype(float);_off=Z['off'];_id=np.repeat(np.arange(len(Z['names'])),np.diff(_off));_nm=[str(k) for k in Z['names']];_ly=Z['layer'];EWt=Z['W'].astype(float);EWt/=EWt.sum(1,keepdims=True)
    from scipy.spatial import cKDTree as _KD
    _kd=_KD(V0);_dd,_jj=_kd.query(EK,workers=-1);_kp=(KP if ECO else 0)[_jj];_drop=_kp>.020
    if 'BARE' in os.environ:pass
    _hy2=J['head'][0][1];_face=np.array([k.split(' (')[0].replace('Left ','').replace('Right ','') in('depressor anguli oris','depressor labii inferioris','frontalis','levator labii superioris','mentalis','nasalis','orbicularis oris','orbital part of orbicularis oculi','palpebral part of orbicularis oculi','procerus','risorius','superficial part of masseter','temporalis','zygomaticus major','zygomaticus minor','deep part of masseter') for k in _nm])
    _drop|=_face[_id]|((_ly[_id]=='skeleton')&(EK[:,1]>_hy2-.03))
    _F=Z['F'];_F=_F[~_drop[_F].any(1)];_u=np.unique(_F);_r=np.full(len(EK),-1);_r[_u]=np.arange(len(_u));_F=_r[_F]
    TAG={'chest':['pectoralis major'],'frontdelt':['Clavicular part of left deltoid','Clavicular part of right deltoid'],'sidedelt':['Acromial part of'],'reardelt':['Spinal part of'],'lats':['latissimus','teres major'],'traps':['trapezius'],'lowerback':['thoracolumbar','iliocostalis','longissimus','spinalis','multifidus'],'biceps':['biceps brachii','brachialis'],'triceps':['triceps brachii','anconeus'],
     'forearms':['carpi','digitorum superficialis','brachioradialis','palmaris','extensor digitorum','extensor digiti minimi','pollicis longus','pronator'],'rf':['rectus femoris'],'quads':['vastus','rectus femoris'],'hams':['biceps femoris','semitendinosus','semimembranosus'],'glutes':['gluteus maximus'],'gmed':['gluteus medius','tensor fasciae'],'calves':['gastrocnemius','soleus'],'abs':['rectus abdominis'],'obliques':['external oblique'],'adductors':['adductor longus','adductor magnus','gracilis','pectineus']}
    _leg=('longus of','digitorum longus','hallucis')
    _v1=np.zeros(len(_nm));_v2=np.zeros(len(_nm))
    for t_,v_ in X['hl'].items():
        for p_ in TAG.get(t_,[]):
            for i_,k in enumerate(_nm):
                if p_ in k and _ly[i_]!='skeleton':(_v1 if v_>=.9 else _v2)[i_]=1
    _c=Z['col'][_u];_sat=np.clip((_c[:,0]-_c[:,1])/np.maximum(_c[:,0],1e-4)/.88,0,1);_bone=(_ly[_id[_u]]=='skeleton')
    em_=sc.mat('eco',(.4,.4,.41),.44,0,.42);eb=sc.mesh('eco',B(EK[_u]),_F,em_);EW2=EWt[_u];EK2=EK[_u]
    for k_,v_ in dict(ten=np.where(_bone,1,1-_sat),e1=_v1[_id[_u]],e2=_v2[_id[_u]],bone=_bone*1.).items():attr(eb,k_,v_)
    _a=eb.data.attributes.new('uvw','FLOAT_VECTOR','POINT');_rn=np.random.default_rng(3).random((len(_nm),3))*9;_a.data.foreach_set('vector',(Z['uvw'][_u]*[7,1,1]*1.+_rn[_id[_u]]).astype('f').ravel()) if 0 else _a.data.foreach_set('vector',(Z['uvw'][_u]*np.array([.07,1,1])+_rn[_id[_u]]).astype('f').ravel())
    n=NT(em_);_at=n.t.nodes.new('ShaderNodeAttribute');_at.attribute_name='uvw'
    def fibre(sc_,d_):
        q=n.t.nodes.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=sc_;q.inputs['Detail'].default_value=d_;n.t.links.new(_at.outputs['Vector'],q.inputs['Vector']);return q.outputs[0]
    def rg(v,a,b):
        q=n.t.nodes.new('ShaderNodeMapRange');n.t.links.new(v,q.inputs[0]);q.inputs[1].default_value=a;q.inputs[2].default_value=b;return q.outputs[0]
    fb=fibre(420,3);f2=fibre(140,2);st_=n.math('ADD',n.math('MULTIPLY',rg(fb,.36,.64),.6),n.math('MULTIPLY',rg(f2,.36,.64),.4))
    _RED=tuple(((int(h_,16)/255+.055)/1.055)**2.4 for h_ in('ED','17','35'));AOn=n.t.nodes.new('ShaderNodeAmbientOcclusion');AOn.inputs['Distance'].default_value=.028;AOn.samples=4;ao=rg(AOn.outputs['AO'],.25,.95)
    base=n.mix(st_,(.27,.27,.28),(.47,.47,.48));base=n.mix(n.math('MULTIPLY',n.at('ten'),.72),base,(.62,.62,.625))
    hot=n.mix(st_,tuple(v*.50 for v in _RED),tuple(min(1,v*.98+.01) for v in _RED));warm=n.mix(st_,(.34,.13,.13),(.56,.27,.27))
    lit=n.math('SUBTRACT',1,n.math('MULTIPLY',n.at('ten'),.70))
    c=n.mix(n.math('MULTIPLY',n.at('e2'),lit),base,warm);c=n.mix(n.math('MULTIPLY',n.at('e1'),lit),c,hot);dk=n.mix(ao,(.10,.10,.105),(1,1,1));mu=n.t.nodes.new('ShaderNodeMix');mu.data_type='RGBA';mu.blend_type='MULTIPLY';mu.inputs[0].default_value=1;n.t.links.new(c,mu.inputs[6]);n.t.links.new(dk,mu.inputs[7]);n.put('Base Color',mu.outputs[2])
    bpp=n.t.nodes.new('ShaderNodeBump');bpp.inputs['Strength'].default_value=.35;bpp.inputs['Distance'].default_value=.0012;n.t.links.new(st_,bpp.inputs['Height']);n.t.links.new(bpp.outputs[0],n.b.inputs['Normal'])
def setskin(Q):
    P=pose(Q)
    if ECO:P=P-nrm(P,F)*sg*(seam*.007)[:,None];setv(eb,skin(EK2,EW2,Q))
    setv(bo,P)
""")
r("setv(bo,pose(Q));setv(so,tight(skin(SV,SW,Q)))","setskin(Q);setv(so,skin(SV,SW,Q) if TIGHT else tight(skin(SV,SW,Q)))")
# fitted training shorts, to the length asked for
r("so=sc.mesh('shorts',B(SV),SF,cm)","""if TIGHT:
    _in=np.minimum((hip[1]+.095-.02*front)-y,(TIGHT-al)*np.linalg.norm(kn-hip));_in[armw>.1]=-1;_ks=_in>0;SF=F[_ks[F].all(1)];uS=np.unique(SF);_r=np.full(len(V),-1);_r[uS]=np.arange(len(uS));SF=_r[SF]
    _sb=np.stack([sm(V0[:,k],22) for k in range(3)],1);_ga=((V0-_sb)*N0).sum(1);SV=(_sb+N0*(np.maximum(_ga,0)+.0050+.0022*s01(.014,.006,_in))[:,None])[uS];SW=W[uS];Ss=Dz=np.zeros(len(uS));Sb=s01(.034,.030,(hip[1]+.095-.02*front)-y)[uS];Sh=s01(.016,.012,(TIGHT-al)*np.linalg.norm(kn-hip))[uS];S1=(sm(P1,4))[uS]*0;S2=S1
so=sc.mesh('shorts',B(SV),SF,cm)""")
open('art.py','w').write(s)
s=open('art.py').read()
# softer grade for the anatomical body, as graphite rather than ink
r("det_=(lum_-bl_(5))*.60+(lum_-bl_(18))*.38","_g1,_g2=((.16,.22) if ECO else (.60,.38));det_=(lum_-bl_(5))*_g1+(lum_-bl_(18))*_g2");r("new_+.045*np.sin","new_+(.02 if ECO else .045)*np.sin")
# the neck is whole under the jaw
r("_cut=_hy-.052-.55*np.clip(V0[:,0]-.03,-.2,.045)+.0*V0[:,0]","_cut=_hy-.108-.10*np.clip(V0[:,0]-.03,-.2,.05)")
r("rg(AOn.outputs['AO'],.25,.95)","rg(AOn.outputs['AO'],.05,.90)");r("dk=n.mix(ao,(.10,.10,.105)","dk=n.mix(ao,(.30,.30,.31)")
# fascia: a quiet inner body, so no gap between muscles is hollow
r("def setskin(Q):","""if ECO:
    fa=sc.mat('fascia',(.24,.24,.245),.7,0,.2);IN=np.stack([sm(V0[:,k],12) for k in range(3)],1)-N0*(.0085+.0035*np.clip(1-(W[:,[i for i,k in enumerate(KEEP) if k.startswith(('wrist','finger','metac','foot','toe'))]].sum(1))*3,0,1)-.004)[:,None]
    _fk=(KP<.012)&(V0[:,1]>.10);ib=sc.mesh('inner',B(IN),F[_fk[F].all(1)],fa)
def setskin(Q):""")
r("setv(eb,skin(EK2,EW2,Q))","setv(eb,skin(EK2,EW2,Q));setv(ib,skin(IN,W,Q))")
i=s.index("    _in=np.minimum((hip[1]+.095");j=s.index("Ss=Dz=np.zeros(len(uS))",i)
s=s[:i]+'''    _wl=(hip[1]+.100-.022*front)-V0[:,1];_hl=(TIGHT-al)*np.linalg.norm(kn-hip);_in=np.minimum(_wl,_hl);_in[armw>.1]=-1;_ks=_in>-.0045;SF=F[_ks[F].all(1)];uS=np.unique(SF);_r=np.full(len(V),-1);_r[uS]=np.arange(len(uS));SF=_r[SF]
    _bs=np.stack([sm(V0[:,k],70) for k in range(3)],1);_mx=s01(.0,.05,_wl)[:,None]*(1-s01(.05,.10,abs(V0[:,2]))[:,None]);_bs=_bs*(1-_mx)+sv*_mx;_sn=np.stack([sm(N0[:,k],24) for k in range(3)],1);_sn/=np.linalg.norm(_sn,axis=1,keepdims=True)
    _ga=((V0-_bs)*_sn).sum(1);_ga=sm(np.where(_mx[:,0]>.4,np.clip(_ga,0,.004),np.clip(_ga,0,.03)),14);SV=_bs+_sn*(_ga+.0062)[:,None]
    _ed=abs(_in)<.0055;_w1=_wl<_hl;SV[_ed&_w1,1]+=_in[_ed&_w1];SV[_ed&~_w1]+=ax2[_ed&~_w1]*_in[_ed&~_w1][:,None];SV=SV[uS];SW=W[uS];'''+s[j:]
s=s.replace("Sb=s01(.034,.030,(hip[1]+.095-.02*front)-y)[uS]","Sb=s01(.034,.030,_wl)[uS]").replace("Sh=s01(.016,.012,(TIGHT-al)*np.linalg.norm(kn-hip))[uS]","Sh=s01(.016,.012,_hl)[uS]")
open('art.py','w').write(s)
s=open('art.py').read()
r("N0*(.0085+.0035*np.clip(","N0*(.0230-.0040*np.clip(")
r("sm(V0[:,k],12) for k in range(3)],1)-N0","sm(V0[:,k],30) for k in range(3)],1)-N0")
r("(.47,.455,.445),(.53,.515,.505))","*(((.30,.30,.31),(.36,.36,.37)) if os.environ.get('ECO') else ((.47,.455,.445),(.53,.515,.505))))")
r("c=n.mix(n.at('sock'),c,(.70,.70,.70))","c=n.mix(n.at('sock'),c,(.10,.10,.105) if os.environ.get('ECO') else (.70,.70,.70))")
r("_ft=.150-V0[:,1]","_ft=.215-V0[:,1]")
open('art.py','w').write(s)
s=open('art.py').read()
r("_ed=abs(_in)<.0055;","_mm=(1-s01(.018,.045,abs(V0[:,2])))*s01(.012,.03,_wl);_mm=_mm[:,None];SV=SV*(1-_mm)+np.stack([sm(SV[:,k],60) for k in range(3)],1)*_mm;SV[:,2]=np.where(abs(V0[:,2])<.03,SV[:,2],SV[:,2]);_ed=abs(_in)<.0055;")
r("sm(V0[:,k],30) for k in range(3)],1)-N0*(.0230","sm(V0[:,k],30) for k in range(3)],1)-N0*(.0230+.016*np.clip(sm(4*np.clip(armw,0,1)*(1-np.clip(armw,0,1)),20)*1.5,0,1)")
open('art.py','w').write(s)
s=open('art.py').read()
r("def setskin(Q):","""if ECO:
    # muscles that span the shoulder are cords under load: they pull straight, they do not bow
    _tn=np.array([any(q in k.lower() for q in('latissimus','teres','pectoralis','trapezius','serratus','infraspinatus','coracobrachialis','subscapularis')) for k in _nm])[_id[_u]]
    def cord(P,Wt,Q):
        o=np.zeros_like(P)
        for b_ in np.where(Wt.max(0)>1e-3)[0]:
            q0,e0=Q[0][b_],Q[1][b_];w_,u_=q0[0],q0[1:];rot_=lambda x:x+2*np.cross(u_,np.cross(u_,x)+w_*x);t_=2*(w_*e0[1:]-e0[0]*u_+np.cross(u_,e0[1:]));o+=Wt[:,b_,None]*(rot_(P)+t_)
        return o/Wt.sum(1,keepdims=True)
    def ecop(Q):
        P=skin(EK2,EW2,Q);P[_tn]=cord(EK2[_tn],EW2[_tn],Q);return P
    # scraps left where a mesh was cut away
    from scipy.sparse import coo_matrix as _cm
    from scipy.sparse.csgraph import connected_components as _cc
    _n=len(_u);_g=_cm((np.ones(len(_F)*2),(np.r_[_F[:,0],_F[:,1]],np.r_[_F[:,1],_F[:,2]])),shape=(_n,_n));_nc,_lb=_cc(_g,directed=False);_sz=np.bincount(_lb);_ln0=np.linalg.norm(EK2[_F[:,0]]-EK2[_F[:,1]],axis=1);print('pieces',_nc,'long edges',(_ln0>.05).sum())
def setskin(Q):""")
r("setv(eb,skin(EK2,EW2,Q))","setv(eb,ecop(Q))")
open('art.py','w').write(s)
s=open('art.py').read()
r(";fr=X['frames']",";X['hl']=json.loads(os.environ['HL']) if 'HL' in os.environ else X['hl'];fr=X['frames']")
# concept C: gunmetal under a blue edge light
r("base=n.mix(st_,(.27,.27,.28),(.47,.47,.48))","NIGHT='NIGHT' in os.environ;base=n.mix(st_,(.055,.062,.078),(.13,.145,.175)) if NIGHT else n.mix(st_,(.27,.27,.28),(.47,.47,.48))")
r("base,(.62,.62,.625))","base,(.24,.27,.32) if NIGHT else (.62,.62,.625))")
r("from PIL import Image\nink=","""if 'NIGHT' in os.environ:
    for o_ in bpy.context.scene.objects:
        if o_.type=='LIGHT' and o_.data.energy in(150.,70.):o_.data.color=(.22,.50,1);o_.data.energy*=3.2
from PIL import Image
ink=""")
r("*(((.30,.30,.31),(.36,.36,.37)) if","*(((.075,.083,.10),(.10,.11,.135)) if 'NIGHT' in os.environ else ((.30,.30,.31),(.36,.36,.37)) if")
open('art.py','w').write(s)
s=open('art.py').read()
# ======== the human rig (MHR) moves the body, in place of the old joints ========
r("def pose(Q):","""HUM='HUM' in os.environ
if HUM:
    sys.path.insert(0,'../mhr');import bind as _bd
    own[:]=0;_skin0=skin
    def skin(P,W_,Q):
        key=(len(P),round(float(P.sum()),4));sm_f=(lambda x:sm(x,12)) if len(P)==len(V0) else None;rg=None
        if len(P)==len(sh_v):rg=np.where(P[:,2]>0,_bd.b.JN.index('l_transversetarsal'),_bd.b.JN.index('r_transversetarsal'))
        elif len(P)==len(EV):rg=np.full(len(P),_bd.b.JN.index('c_head'))
        return _bd.at(_bd.bind(key,P,sm_f,rg),Q)
sh_v=d['shoe_v']
def pose(Q):""")
r("Q=dq(__import__('grip').fix(f_['M'],f_['s'],J,KEEP))","Q=_bd.state(f_['th']) if HUM else dq(__import__('grip').fix(f_['M'],f_['s'],J,KEEP))")
open('art.py','w').write(s)
s=open('art.py').read()
# the muscle's outline comes from the real muscle under the skin
r("P1=np.zeros(len(V));P2=np.zeros(len(V))","""if 'HUM' in os.environ:
    from scipy.spatial import cKDTree as _K3
    _Z=np.load('eco_rest.npz');_ok=_Z['layer']!='skeleton';_of=_Z['off'];_ii=np.repeat(np.arange(len(_ok)),np.diff(_of));_sel=np.where((_Z['layer']=='superficial muscles')[_ii])[0];_dd,_jq=_K3(_Z['V'][_sel]).query(V0,k=5,workers=-1);_near=_ii[_sel][_jq];_nn=[str(k) for k in _Z['names']]
    _TG={'chest':['pectoralis major'],'upperchest':['Clavicular part of left pec','Clavicular part of right pec'],'frontdelt':['Clavicular part of left deltoid','Clavicular part of right deltoid'],'sidedelt':['Acromial part of'],'reardelt':['Spinal part of'],'lats':['latissimus','teres major'],'traps':['trapezius'],'biceps':['biceps brachii'],'brachialis':['brachialis'],'triceps':['triceps brachii','anconeus'],
     'forearms':['carpi','digitorum superficialis','brachioradialis','palmaris','extensor digitorum of','left extensor digitorum','right extensor digitorum','pronator'],'rf':['rectus femoris'],'quads':['vastus','rectus femoris'],'hams':['biceps femoris','semitendinosus','semimembranosus'],'glutes':['gluteus maximus'],'gmed':['gluteus medius','tensor fasciae'],'calves':['gastrocnemius'],'soleus':['soleus'],'abs':['rectus abdominis'],'obliques':['external oblique'],'serratus':['serratus anterior'],'adductors':['adductor longus','adductor magnus','gracilis','pectineus']}
    for _t,_ps in _TG.items():
        if _t not in names:continue
        _hit=np.array([any(p in k for p in _ps) and not('longus of' in k) for k in _nn]);G[:,names.index(_t)]=sm(_hit[_near].mean(1),6)
P1=np.zeros(len(V));P2=np.zeros(len(V))""")
# skin: grey, matt, with the small irregular grain skin has; no pressed contrast
r("_g1,_g2=((.16,.22) if ECO else (.60,.38))","_g1,_g2=((.16,.22) if ECO else (.10,.16) if HUM else (.60,.38))");r("(.02 if ECO else .045)*np.sin","(.02 if ECO else .0 if HUM else .045)*np.sin")
r("*(((.075,.083,.10)","*(((.30,.295,.29),(.37,.365,.36)) if 'HUM' in os.environ else ((.075,.083,.10)")
r("'BOOST','2.2'","'BOOST','1.25' if 'HUM' in os.environ else '2.2'")
open('art.py','w').write(s)
s=open('art.py').read()
r("sm(_hit[_near].mean(1),6)","np.clip(sm(sm(_hit[_near].mean(1),26)*1.0,1)*1.35-.10,0,1)")
r("return s01(.40,.54,x)","return s01(.34,.62,x) if 'HUM' in os.environ else s01(.40,.54,x)")
r("CP=dict(red=((.62,.050,.018),(.20,.008,.006),(.50,.135,.085))","CP=dict(red=(((.60,.028,.036),(.30,.018,.022),(.46,.17,.16)) if 'HUM' in os.environ else ((.62,.050,.018),(.20,.008,.006),(.50,.135,.085)))")
r("f=n.math('MULTIPLY',f,n.math('MULTIPLY',n.at('fib')","f=n.math('MULTIPLY',f,n.math('MULTIPLY',n.at('fib') if 'HUM' not in os.environ else 0.0")
r("q=n.mix(n.math('MULTIPLY',_st,.20),q,edge)","q=n.mix(n.math('MULTIPLY',_st,.0 if 'HUM' in os.environ else .20),q,edge)")
open('art.py','w').write(s)
s=open('art.py').read()
# with fitted shorts the skin shows down from their hem
r("ECO=os.environ.get('ECO','');TIGHT=float(os.environ.get('TIGHT','0'))","""ECO=os.environ.get('ECO','');TIGHT=float(os.environ.get('TIGHT','0'))
if TIGHT:
    _q=np.minimum((hip[1]+.100-.022*front)-V0[:,1],(TIGHT-al)*np.linalg.norm(kn-hip));_q[armw>.1]=-1;hide=(_q>.016)|(V0[:,1]<.070);bodyF=F[~hide[F].all(1)]""")
r("S1=(sm(P1,4))[uS]*0;S2=S1","S1=(sm(P1,20))[uS]*(.75 if HUM_ else 0);S2=(sm(P2,20))[uS]*(.0)")
r("ECO=os.environ.get('ECO','')","HUM_='HUM' in os.environ;ECO=os.environ.get('ECO','')")
r("n.math('MULTIPLY',n.at('p1'),.62),c,CP[0]","n.math('MULTIPLY',n.at('p1'),.34 if 'HUM' in os.environ else .62),c,CP[0]")
r("setv(so,skin(SV,SW,Q) if TIGHT else tight(skin(SV,SW,Q)))","setv(so,(tight(skin(SV,SW,Q)) if not TIGHT else skin(SV,SW,Q)))")
open('art.py','w').write(s)
s=open('art.py').read()
r("*(((.30,.295,.29),(.37,.365,.36)) if 'HUM' in os.environ else","*(((.42,.235,.150),(.52,.315,.215)) if 'NATURAL' in os.environ else ((.075,.083,.10),(.115,.125,.15)) if 'NIGHT' in os.environ else ((.30,.295,.29),(.37,.365,.36)) if 'HUM' in os.environ else")
open('art.py','w').write(s)
s=open('art.py').read()
# the abdominals lie under the oblique's sheet: drawn by their own bounds
r("P1=np.zeros(len(V));P2=np.zeros(len(V))","""if 'HUM' in os.environ:
    _s2=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));_yy=V0[:,1]
    G[:,names.index('abs')]=_s2(.082,.072,abs(V0[:,2]))*_s2(-.005,.02,V0[:,0]+.02)*_s2(1.0,1.03,_yy)*_s2(1.375,1.345,_yy+.35*np.clip(abs(V0[:,2])-.03,0,1))
P1=np.zeros(len(V));P2=np.zeros(len(V))""")
# an athlete's build: the trained muscles fuller, the waist drawn in
r("if HUM:\n    sys.path.insert(0,'../mhr')","""if HUM:
    _gr=np.zeros(len(V0))
    for _k,_mm in dict(frontdelt=.0040,sidedelt=.0030,reardelt=.0040,chest=.0062,lats=.0022,biceps=.0030,triceps=.0030,forearms=.0010,traps=.0020,quads=.0098,hams=.0070,calves=.0078,glutes=.004).items():
        _mm*=1+.70*(dict(chest=1.7,lats=6.5,quads=2.1,sidedelt=2.4,frontdelt=1.6,reardelt=1.8,biceps=2.2,triceps=2.2,calves=1.7,hams=1.8,traps=1.6).get(_k,1)-1)
        _gr+=sm(np.clip(G[:,names.index(_k)],0,1),55)*_mm
    _wst=np.exp(-((V0[:,1]-1.14)/.075)**2)*np.clip(1-armw*4,0,1);_gr-=sm(_wst,20)*.006
    V0=V0+N0*_gr[:,None]
    sys.path.insert(0,'../mhr')""")
r("old=[]\nfor i in fi:","""if 'DUMP' in os.environ:
    f_=fr[0];_th=np.array(f_['th']);_t0=np.array(json.load(open('js/Master.json'))['frames'][0]['th']);Q=_bd.state(_th);_K=lambda q:np.stack([skin(V0,W,_bd.state(_t0*(1-a)+_th*a)) for a in q])
    np.savez(os.environ['DUMP'],P=pose(Q),keys=_K(np.linspace(0,1,9)).astype('f'),V0=V0,F=F,p1=P1,p2=P2,hair=hair,beard=beard,brow=brow,lips=lips,line=np.clip(line,0,1),armw=armw,hw=hw,al=al,eye=skin(EV,EW,Q),eyeT=ET,eyeR=EV,shoe=skin(sh,SHW,Q),shoeR=sh,shoeT=st,solids=json.dumps(f_['s']),cam=json.dumps(X['cam']),joints=json.dumps({k:[list(map(float,v[0])),list(map(float,v[1]))] for k,v in J.items()}));print('dumped');sys.exit(0)
old=[]
for i in fi:""")
open('art.py','w').write(s)
s=open('art.py').read()
r("    V0=V0+N0*_gr[:,None]\n","""    _trk=np.clip(1-armw*4,0,1);_rel=sm(np.load('relief.npy').astype(float),9);_tor=sm(((V0[:,1]>1.0)&(V0[:,1]<1.42)).astype(float)*_trk,12)
    _hand=sm(np.clip(sum(W[:,i] for i,k in enumerate(KEEP) if k.startswith(('wrist','finger','metac','head','neck03','foot')))*1.5,0,1),6);_gr+=_rel*(.55+1.25*_tor)*(1-_hand)                                   # the true relief of the muscles, strongest on the trunk
    _nz=abs(N0[:,2]);_gr-=sm(np.exp(-((V0[:,1]-1.135)/.062)**2)*_trk,16)*(.0024+.0105*_nz)   # a drawn-in waist, from the sides
    _y,_z=V0[:,1],abs(V0[:,2]);_fr=s01(.0,.04,V0[:,0]-.02)*_trk;_c1=s01(.004,.014,_z)*s01(.076,.056,_z);_row=np.zeros(len(V0))
    for _a,_b in((1.283,1.346),(1.213,1.277),(1.134,1.207),(1.020,1.086)):_q=_y+.12*_z;_row=np.maximum(_row,s01(_a,_a+.014,_q)*s01(_b,_b-.014,_q))
    _gr+=sm(_c1*_row*_fr,5)*.0074-sm(s01(.012,.003,_z)*_fr*s01(1.00,1.03,_y)*s01(1.37,1.33,_y),4)*.0042-sm(np.exp(-((_z-(.083-.10*np.clip(1.16-_y,0,1)))/.008)**2)*_fr*s01(1.03,1.07,_y)*s01(1.36,1.30,_y),4)*.0050
    V0=V0+N0*_gr[:,None]
""")
open('art.py','w').write(s)

s=open('art.py').read()
# a full head of hair, even to its edge: no fade
import re
i=s.index("fd=np.interp(hc[:,0],[-.12,.02,.055,.08],");j=s.index("hair=np.clip((hc[:,1]-lim+.012)/fd",i)
s=s[:i]+"fd=(.012 if 'HUM' in os.environ else np.interp(hc[:,0],[-.12,.02,.055,.08],[.060,.050,.018,.012]));"+s[j:]
open('art.py','w').write(s)

s=open('art.py').read()
r("lim=np.interp(hc[:,0],[-.12,-.06,-.02,.02,.045,.075,.1],[-.066,-.046,.004,.012,.046,.060,.064])","lim=np.interp(hc[:,0],[-.12,-.060,-.046,-.034,-.004,.002,.015,.026,.044,.078,.1],[-.070,-.056,-.048,-.004,-.004,-.028,-.028,.020,.049,.064,.067]) if 'HUM' in os.environ else np.interp(hc[:,0],[-.12,-.06,-.02,.02,.045,.075,.1],[-.066,-.046,.004,.012,.046,.060,.064])")
r("DD=hair**1.4*(.013+.0055*_hn)","DD=hair**1.4*((.0045+.001*_hn) if 'HUM' in os.environ else (.013+.0055*_hn))")
r("/.0050)**2)*(1-s01(.022,.030,A_[:,2]))","/.0066)**2)*(1-s01(.026,.036,A_[:,2]))")
open('art.py','w').write(s)

s=open('art.py').read()
r("ear=(abs(V0[:,2])>.074)&(hc[:,1]<.02)&(abs(hc[:,0]+.02)<.045)","ear=((abs(V0[:,2])>.0735)&(hc[:,1]<.010)&(hc[:,0]>-.058)&(hc[:,0]<.004)) if 'HUM' in os.environ else (abs(V0[:,2])>.074)&(hc[:,1]<.02)&(abs(hc[:,0]+.02)<.045)")
open('art.py','w').write(s)

s=open('art.py').read()
r("beard=sm(np.clip(np.maximum(_mu,_jw)","_sb=s01(.0,.006,hc[:,0]+.002)*s01(.024,.018,hc[:,0])*s01(-.100,-.092,hc[:,1])*s01(-.012,-.020,hc[:,1])*(A_[:,2]>.050);beard=sm(np.clip(np.maximum(np.maximum(_mu,_jw),_sb if 'HUM' in os.environ else 0)")
open('art.py','w').write(s)

s=open('art.py').read()
r("hair=np.clip((hc[:,1]-lim","_nl=np.zeros(len(V0));_hh=np.where(hw>.5)[0];from mathutils import noise as _no3,Vector as _V3;_nl[_hh]=[_no3.noise(_V3((a_*70,b_*70,c_*70))) for a_,b_,c_ in V0[_hh]];lim=lim+_nl*(.0045 if 'HUM' in os.environ else 0);hair=np.clip((hc[:,1]-lim")
r("(hc[:,0]>-.058)&(hc[:,0]<.004))","(hc[:,0]>-.058)&(hc[:,0]<.012)&((abs(V0[:,2])-sm(abs(V0[:,2]),160))>.0042))")
open('art.py','w').write(s)

s=open('art.py').read()
r("lim=lim+_nl*(.0045 if 'HUM' in os.environ else 0)","lim=lim+(_nl*.0095+.013*np.exp(-((abs(V0[:,2])-.052)/.013)**2)*(hc[:,0]>.035) if 'HUM' in os.environ else 0)")
r("beard=sm(np.clip(np.maximum(np.maximum(_mu,_jw)","beard=sm(np.clip(np.maximum(np.maximum(_mu*1.9,_jw)")
i=s.index("beard=sm(");j=s.index("\n",i);ln=s[i:j];assert ln.rstrip().endswith(",3)"),ln[-60:];s=s[:i]+ln.rstrip()[:-3]+",20 if 'HUM' in os.environ else 3)"+s[j:]
r("/.0046)**2)*s01(-.024,-.014,q[:,2])","/(.0036 if 'HUM' in os.environ else .0046))**2)*s01(-.024,-.014,q[:,2])")
r("DD=hair**1.4*((.0045+.001*_hn) if","DD=hair**1.4*((.0022) if")
# lids: the upper one rests on the iris, the lower one lifts a little
r("    V0=V0+N0*_gr[:,None]\n","""    V0=V0+N0*_gr[:,None]
    for _sg in(1,-1):
        _c=ec*np.array([1,1,_sg]);_q=V0-_c;_f=s01(.002,.007,_q[:,0])*np.exp(-(_q[:,2]/.0125)**4);V0[:,1]-=_f*(.0029*np.exp(-((_q[:,1]-.0052)/.0030)**2));V0[:,1]+=_f*(.0008*np.exp(-((_q[:,1]+.0062)/.0028)**2))
""")
open('art.py','w').write(s)

s=open('art.py').read()
r("+.12*np.clip(-q[:,2],0,1)" if "+.12*np.clip(-q[:,2],0,1)" in s else "-.12*np.clip(-q[:,2],0,1)-.0015)","-.015*np.clip(-q[:,2],0,1)-.0034)")
r("/(.0036 if 'HUM' in os.environ else .0046))","/(.0047 if 'HUM' in os.environ else .0046))")
open('art.py','w').write(s)

s=open('art.py').read()
# the seat is one smooth closed form: nothing shows over the waistband or prints through the shorts
r("    for _sg in(1,-1):\n        _c=ec*np.array([1,1,_sg])","""    _bk=(V0[:,0]<-.02)&(armw<.05)&(V0[:,1]>.88)&(V0[:,1]<1.21);_yb=np.linspace(.88,1.21,34);_ref=np.array([np.min(V0[_bk&(abs(V0[:,1]-_v)<.008)&(abs(V0[:,2])>.030)&(abs(V0[:,2])<.060)][:,0]) for _v in _yb]);_ref=np.convolve(np.r_[[_ref[0]]*3,_ref,[_ref[-1]]*3],np.ones(7)/7,'valid')
    _wz=s01(.050,.026,abs(V0[:,2]))*s01(.89,.925,V0[:,1])*s01(1.195,1.125,V0[:,1])*_bk;_tx=np.interp(V0[:,1],_yb,_ref)+.004;_d=np.minimum(_tx-V0[:,0],0)*_wz;V0[:,0]+=_d;_ws=np.clip(sm(_wz.astype(float),6)*1.2,0,1)[:,None];_S=np.stack([sm(V0[:,_k],22) for _k in range(3)],1);V0=V0*(1-_ws)+_S*_ws
    for _sg in(1,-1):
        _c=ec*np.array([1,1,_sg])""")
open('art.py','w').write(s)

s=open('art.py').read()
# the little fingers, laid out whole (handfix.py)
r("    sys.path.insert(0,'../mhr');import bind as _bd","    if os.path.exists('handfix.npz'):_hf=np.load('handfix.npz');V0[_hf['i']]=_hf['p']\n    sys.path.insert(0,'../mhr');import bind as _bd")
open('art.py','w').write(s)

s=open('art.py').read()
# the face: bone under it. A high straight bridge, a brow that stands over set-back eyes, a leaner cheek, a mouth at rest
r("V0[:,1]-=_f*(.0029*","V0[:,1]-=_f*(.0018*")
r("    if os.path.exists('handfix.npz')","""    _fc=np.load('face_%s.npz'%os.environ.get('FACE','H'))['d'].astype(float);V0=V0+np.stack([sm(_fc[:,_k],6) for _k in range(3)],1)*np.clip(hw,0,1)[:,None]
    _lf=np.load('face_%s.npz'%os.environ.get('FACE','H'))['lip'].astype(float);_lr=np.clip(sm(s01(.08,.40,_lf)*s01(.98,.80,_lf),3)*1.4,0,1)[:,None]*.25;V0=V0*(1-_lr)+np.stack([sm(V0[:,_k],16) for _k in range(3)],1)*_lr   # no ridge round the lips
    _q=V0-ec*np.array([1,1,0]);_az=abs(V0[:,2]);_hd=hw*s01(ec[0]-.075,ec[0]-.030,V0[:,0]);_ly=(V0[:,1]*lips).sum()/lips.sum();_g=lambda a,m_,s_:np.exp(-((a-m_)/s_)**2);_ez=ec[2];_sd=np.sign(V0[:,2]);_y=_q[:,1].copy()
    _br=s01(-.034,-.020,_y)*s01(.030,.012,_y);V0[:,0]+=_hd*.0070*_br*_g(_az,0,.0062)                               # bridge of the nose
    V0[:,0]+=_hd*(.0030*_g(_y,.0165,.0065)*s01(.003,.012,_az)*s01(.052,.036,_az)+.0018*_g(_y,.0200,.0070)*_g(_az,0,.010))   # brow
    V0[:,0]-=_hd*.0030*np.exp(-(((_az-_ez)/.0185)**2+((_y-.001)/.0115)**2))*(1-np.exp(-(((_az-_ez)/.0125)**2+((_y)/.0058)**2)))-_hd*0          # the socket round the eye
    V0[:,2]-=_sd*_hd*.0034*_g(_y,-.036,.012)*_g(_az,.014,.007)                                                     # nostrils drawn in
    V0[:,2]-=_sd*_hd*.0016*_g(_y,-.052,.020)*s01(.030,.052,_az);V0[:,0]-=_hd*.0008*_g(_y,-.047,.013)*_g(_az,.043,.013)          # leaner under the cheekbone
    V0[:,0]+=_hd*.0020*_g(_y,-.021,.010)*_g(_az,.046,.013)
    _m=_hd*_g(V0[:,1],_ly,.008)*_g(_az,.024,.009);V0[:,1]+=_m*.0036;V0[:,0]-=_m*.0012
    _nw=np.clip(sm(_hd*s01(-.050,-.042,_y)*s01(-.012,-.022,_y)*s01(.019,.014,_az)*(V0[:,0]>V0[_hd>.5][:,0].max()-.030),3),0,1)[:,None]*.75;V0=V0*(1-_nw)+np.stack([sm(V0[:,_k],7) for _k in range(3)],1)*_nw   # a softer nose
    if os.path.exists('handfix.npz')""")
r("/(.0047 if 'HUM' in os.environ else .0046))","/(.0043 if 'HUM' in os.environ else .0046))")
open('art.py','w').write(s)

s=open('art.py').read()
# the head a little larger: a man of about seven and a half heads
r("    sys.path.insert(0,'../mhr');import bind as _bd","""    # lips of a natural height, with a proper space under the nose
    _md=(hw>.5)&(abs(V0[:,2])<.006)&(V0[:,0]>ec[0]);_lm=np.load('face_%s.npz'%os.environ.get('FACE','H'))['lip'].astype(float);_yy=np.linspace(-.080,-.060,41)+ec[1];_xx=np.array([V0[_md&(abs(V0[:,1]-_v)<.0009)][:,0].max() if (_md&(abs(V0[:,1]-_v)<.0009)).any() else 9 for _v in _yy]);_bx=np.convolve(np.r_[[_xx[0]]*8,_xx,[_xx[-1]]*8],np.ones(17)/17,'valid')
    _c=(_xx-_bx)[8:-8].argmin()+8;_yc=_yy[_c];_nb2=_md&(V0[:,1]>_yc+.010)&(V0[:,1]<_yc+.032);_yn=_yc+.0225;print('mouth line',round(_yc,4),'below the eye',round(ec[1]-_yc,4))
    _sw=np.clip(sm(hw*(V0[:,0]>ec[0]-.02)*s01(.040,.024,abs(V0[:,2])),6),0,1);_y0=V0[:,1].copy();_tu=np.clip((_y0-_yc)/(_yn-_yc),0,1);_tl=np.clip((_yc-_y0)/.016,0,1)
    V0[:,1]+=_sw*((_tu**1.42-_tu)*(_yn-_yc)-(_tl**1.0-_tl)*.016);V0[:,0]-=_sw*(.0005*np.exp(-((_tu-.30)/.22)**2)*(_tu>0)+.0002*np.exp(-((_tl-.35)/.25)**2)*(_tl>0))
    _bw2=np.clip(sm(_sw*np.exp(-((_tu-.62)/.22)**2)*(_tu>0),2),0,1)[:,None]*.4;V0=V0*(1-_bw2)+np.stack([sm(V0[:,_k],14) for _k in range(3)],1)*_bw2
    _nb=np.array([ec[0]-.075,ec[1]-.135,0]);_hsc=lambda Q_:Q_+(Q_-_nb)*(.045*s01(-.020,.045,Q_[:,1]-_nb[1]))[:,None]*((Q_[:,1]>_nb[1]-.03)&(abs(Q_[:,2])<.14))[:,None]
    V0=_hsc(V0)
    sys.path.insert(0,'../mhr');import bind as _bd""")
r("EV=np.vstack([Ey['el'],Ey['er']]);","EV=np.vstack([Ey['el'],Ey['er']]);EV=_hsc(EV) if HUM else EV;")
open('art.py','w').write(s)

s=open('art.py').read()
# arms brought in toward the bone: a trained man's arm, not a comic-book one
r("    _nb=np.array([ec[0]-.075","""    for _s,_z in(('.L',1),('.R',-1)):
        _a,_e,_w=[np.array(J[k+_s][0]) for k in('upperarm01','lowerarm01','wrist')];_side=np.clip(armw,0,1)*(V0[:,2]*_z>0);_mv=np.zeros_like(V0);_ww=np.zeros(len(V0))
        for _p,_q,_k in((_a,_e,.105*.30),(_e,_w,.060*.30)):
            _d=(_q-_p)/np.linalg.norm(_q-_p);_L=np.linalg.norm(_q-_p);_t=(V0-_p)@_d;_o=V0-_p-_t[:,None]*_d;_f=s01(-.075,-.01,_t)*s01(_L+.03,_L-.03,_t);_mv-=_o*(_k*_f)[:,None]
        V0=V0+_mv*sm(_side,14)[:,None]
    _nb=np.array([ec[0]-.075""")
open('art.py','w').write(s)

s=open('art.py').read()
# the marks a chest and a belly have: the fold under the chest, the nipple, the navel
r("    for _s,_z in(('.L',1),('.R',-1)):\n        _a,_e,_w=","""    _y,_z=V0[:,1],abs(V0[:,2]);_ft=(V0[:,0]>.02)*np.clip(1-armw*4,0,1);_gg=lambda a,m_,s_:np.exp(-((a-m_)/s_)**2)
    _fl=1.311+.22*np.clip(_z-.085,0,.1)+.10*np.clip(.05-_z,0,.05);_dd=-sm(_ft*_gg(_y,_fl,.0065)*s01(.016,.034,_z)*s01(.155,.125,_z),2)*.0042
    _rn=np.hypot(_y-1.349,_z-.114);_dd+=_ft*(.0032*np.exp(-(_rn/.0042)**2)+.0010*np.exp(-(_rn/.0105)**2));_nv=np.hypot((_y-1.112)*.8,_z*1.25);_dd+=_ft*(-.0085*np.exp(-(_nv/.0058)**2)+.0012*np.exp(-((_nv-.0125)/.005)**2))
    _fw=np.clip(sm(_ft*s01(.034,.018,_z)*s01(1.128,1.142,_y)*s01(1.200,1.182,_y),6),0,1)[:,None];V0=V0*(1-_fw)+np.stack([sm(V0[:,_k],70) for _k in range(3)],1)*_fw;_dd-=_ft*_fw[:,0]*.0022*np.exp(-(_z/.007)**2)
    _cw=np.clip(sm(_ft*s01(1.372,1.392,_y)*s01(1.448,1.428,_y)*s01(.010,.024,_z)*s01(.150,.128,_z),10),0,1)[:,None];V0=V0*(1-_cw)+np.stack([sm(V0[:,_k],45) for _k in range(3)],1)*_cw
    # the straps of the belly, cleanly cut, and the edge where the rectus ends
    for _yg,_dg in((1.283,.0020),(1.206,.0026),(1.150,.0018)):_dd-=_ft*_dg*_gg(_y,_yg+.10*np.clip(_z-.02,0,.05)-.0035*(V0[:,2]>0),.0062)*s01(.006,.018,_z)*s01(.074,.056,_z)
    _dd-=_ft*.0022*_gg(_z,.071-.07*np.clip(1.20-_y,0,.09),.0085)*s01(1.095,1.13,_y)*s01(1.30,1.27,_y)
    # the knee: its cap, the hollows beside it, the tendon below, the teardrop of the inner thigh above
    for _s,_sg in(('.L',1),('.R',-1)):
        _kn=np.array(J['lowerleg01'+_s][0]);_lg=(V0[:,2]*_sg>0)&(abs(_y-_kn[1])<.16)&(V0[:,0]>_kn[0]);_rz=(V0[:,2]-_kn[2])*_sg;_ry=_y-_kn[1];_fr=_lg*s01(.005,.035,V0[:,0]-_kn[0])
        _dd+=2.3*_fr*(.0042*np.exp(-((_rz/.021)**2+((_ry-.012)/.025)**2)**1.6)-.0030*(np.exp(-(((_rz-.034)/.011)**2+((_ry-.006)/.030)**2))+np.exp(-(((_rz+.034)/.011)**2+((_ry-.006)/.030)**2)))+.0022*np.exp(-((_rz/.011)**2+((_ry+.052)/.022)**2))+.0055*np.exp(-(((_rz+.036)/.020)**2+((_ry-.075)/.032)**2))+.0035*np.exp(-(((_rz-.038)/.020)**2+((_ry-.105)/.040)**2))-.0022*np.exp(-((_rz/.024)**2+((_ry-.052)/.010)**2)))
    V0=V0+N0*_dd[:,None]
    for _s,_z in(('.L',1),('.R',-1)):
        _a,_e,_w=""")
open('art.py','w').write(s)

s=open('art.py').read()
# the shoulder runs into the arm in one line
r("    _nb=np.array([ec[0]-.075","""    for _s,_z in(('.L',1),('.R',-1)):
        _a,_e=[np.array(J[k+_s][0]) for k in('upperarm01','lowerarm01')];_d=(_e-_a)/np.linalg.norm(_e-_a);_t=(V0-_a)@_d;_o=V0-_a-_t[:,None]*_d;_up=np.array([0,1.,0])-_d*_d[1];_up/=np.linalg.norm(_up)
        _w1=np.clip(sm(s01(.045,.085,_t)*s01(.190,.145,_t)*s01(-.2,.45,(_o@_up)/(np.linalg.norm(_o,axis=1)+1e-6))*np.clip(armw,0,1)*(V0[:,2]*_z>0),8),0,1)[:,None]*.85;V0=V0*(1-_w1)+np.stack([sm(V0[:,_k],70) for _k in range(3)],1)*_w1
    # eyes a little larger
    _eyc=lambda Q_:Q_+sum((Q_-ec*np.array([1,1,_g2]))*(.075*np.exp(-(np.linalg.norm(Q_-ec*np.array([1,1,_g2]),axis=1)/.021)**4))[:,None] for _g2 in(1,-1));V0=_eyc(V0)
    _nb=np.array([ec[0]-.075""")
r("EV=_hsc(EV) if HUM else EV;","EV=_hsc(_eyc(EV)) if HUM else EV;")
open('art.py','w').write(s)

s=open('art.py').read()
i=s.index("\nbrow=")+1;j=s.index("\n",i)
s=s[:i]+"""_bz=q[:,2];_bt=np.clip((_bz+.021)/.050,0,1);_by=.0176+.0034*np.sin(np.pi*np.clip(_bt*1.02,0,1)**1.25)-.0030*_bt**3;_bw=.0070*(1-.55*_bt**1.6)*(.72+.28*s01(0,.18,_bt));brow=np.exp(-np.abs((q[:,1]-_by)/_bw)**2.2)*s01(-.0330,-.0225,_bz)*(1-s01(.0235,.0310,_bz))*(V0[:,0]>ec[0]-.02)*hw"""+s[j:]
open('art.py','w').write(s)

s=open('art.py').read()
r("    sys.path.insert(0,'../mhr');import bind as _bd","""    # neck to shoulder in one slope, without the double ridge
    _tw=np.clip(sm(s01(1.455,1.480,V0[:,1])*s01(1.585,1.555,V0[:,1])*s01(.075,.105,abs(V0[:,2]))*s01(.215,.185,abs(V0[:,2]))*(1-hw),10),0,1)[:,None]*.75;V0=V0*(1-_tw)+np.stack([sm(V0[:,_k],80) for _k in range(3)],1)*_tw
    sys.path.insert(0,'../mhr');import bind as _bd
    # the flesh of the arm lies round its bones, not beside them
    for _s,_z in(('l',1),('r',-1)):
        _jw=lambda n_:_bd.U(_bd.s0[_bd.b.JN.index(_s+'_'+n_),:3]);_A,_E,_W,_K=[_jw(n_) for n_ in('uparm','lowarm','wrist','middle1')];_sl=(armw>.5)&(V0[:,2]*_z>0)
        def _off(c_,d_,r_):
            d_=d_/np.linalg.norm(d_);q_=V0[_sl&(abs((V0-c_)@d_)<.004)];q_=q_[np.linalg.norm(q_-c_,axis=1)<r_];m_=(q_.max(0)+q_.min(0))/2-c_;return m_-(m_@d_)*d_
        _oe,_ow=_off(_E,_W-_E,.09),_off(_W,_K-_W,.06);print('arm flesh off its bones by mm: elbow',(_oe*1000).round(0),'wrist',(_ow*1000).round(0))
        _dA=(_E-_A)/np.linalg.norm(_E-_A);_dF=(_W-_E)/np.linalg.norm(_W-_E);_dH=(_K-_W)/np.linalg.norm(_K-_W);_tu=(V0-_E)@_dA;_tf=((V0-_E)@_dF)/np.linalg.norm(_W-_E);_th=((V0-_W)@_dH)/np.linalg.norm(_K-_W)
        _we=s01(-.17,-.01,_tu)*(1-s01(.0,1.,_tf));_wk=s01(0.,1.,_tf)*(1-s01(.1,1.0,_th));_sd=np.clip(sm(np.clip(armw,0,1)*(V0[:,2]*_z>0),8),0,1);V0=V0-((_we*_sd)[:,None]*_oe+(_wk*_sd)[:,None]*_ow*.35)
    # hand and forearm run into each other without a step
    for _s,_z in(('l',1),('r',-1)):
        _jw=lambda n_:_bd.U(_bd.s0[_bd.b.JN.index(_s+'_'+n_),:3]);_W,_K,_E=_jw('wrist'),_jw('middle1'),_jw('lowarm');_dh=(_K-_W)/np.linalg.norm(_K-_W);_t=(V0-_W)@_dh
        _wr=np.clip(sm(s01(-.050,-.012,_t)*s01(.052,.018,_t)*(armw>.5)*(V0[:,2]*_z>0),6),0,1)[:,None]*.8;V0=V0*(1-_wr)+np.stack([sm(V0[:,_k],55) for _k in range(3)],1)*_wr
    # the parts in balance: a forearm that swells below the elbow and runs fine to the wrist, a thigh that tapers to the knee, a high calf
    def _turn(_a,_b,_side,_f,_ang=None):
        _u=(_b-_a)/np.linalg.norm(_b-_a);_L=np.linalg.norm(_b-_a);_t=((V0-_a)@_u)/_L;_o=V0-_a-((V0-_a)@_u)[:,None]*_u;_k=_f(_t)
        if _ang is not None:_n=_o/(np.linalg.norm(_o,axis=1,keepdims=True)+1e-9);_k=_k*_ang(_n)
        return _o*(_k*_side)[:,None]
    _bp=lambda t,c,l,r:np.exp(-((t-c)/np.where(t<c,l,r))**2)
    for _s,_sg in(('.L',1),('.R',-1)):
        _j=lambda n_:np.array(J[n_+_s][0]);_as=np.clip(sm(((armw>.5)&(V0[:,2]*_sg>0)).astype(float),8),0,1);_ls=np.clip(sm(((armw<.05)&(V0[:,2]*_sg>0)).astype(float),6),0,1)
        V0=V0+_turn(_j('lowerarm01'),_j('wrist'),_as,lambda t:.125*_bp(t,.22,.17,.27)-.050*_bp(t,.74,.14,.16),lambda n_:1+.35*n_[:,0])                       # forearm, fullest on the thumb side
        V0=V0+_turn(_j('upperleg01'),_j('lowerleg01'),_ls,lambda t:.045*_bp(t,.52,.20,.14)-.115*_bp(t,.92,.15,.10),lambda n_:1+.30*n_[:,2]*_sg)   # thigh: sweep outside, taper to the knee
        V0=V0+_turn(_j('lowerleg01'),_j('foot'),_ls,lambda t:-.085*_bp(t,.05,.10,.10)-.055*_bp(t,.60,.16,.25)*(t<1.05),None)
    # left is the mirror of right
    from scipy.spatial import cKDTree as _KT;_vb=np.load('body_hd.npz')['V'].astype(float);_jm=_KT(_vb).query(_vb*[1,1,-1])[1];V0=.5*(V0+V0[_jm]*[1,1,-1])""")
open('art.py','w').write(s)
