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
r("beard*(.0035+.0022*_hn)","beard*(1-np.clip(sm(_mu.astype(float),6)*2,0,1))*(.0035+.0022*_hn)")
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
