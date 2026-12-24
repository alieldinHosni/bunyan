import sys,os,json,math,time
import numpy as np,bpy,scene as sc,hand
from scipy.spatial import cKDTree
from mathutils import Matrix,Vector
"""One finished exercise picture. photo.py NAME SIZE SAMPLES OUT"""
N,SZ,SP,OUT=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4];t0=time.time()
z=np.load('dump/%s.npz'%N);c=np.load('dump/%s_cloth.npz'%N) if os.path.exists('dump/%s_cloth.npz'%N) else None;m=np.load('mus.npz');X=json.load(open('js/%s.json'%N));sol=json.loads(str(z['solids']));cam=X['cam'];V0,P,F=z['V0'],z['P'],z['F']
B=lambda a:np.stack([np.asarray(a)[...,0],-np.asarray(a)[...,2],np.asarray(a)[...,1]],-1);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
OUTSZ=SZ;SZ=int(SZ*1.5);s=sc.reset(SZ,SZ,SP);s.render.film_transparent=True;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.render.image_settings.file_format='PNG';s.cycles.max_bounces=5;s.cycles.use_adaptive_sampling=False
def attr(ob,n,x,k='FLOAT'):
    a=ob.data.attributes.new(n,k,'POINT');a.data.foreach_set('value' if k=='FLOAT' else 'vector',np.asarray(x,'f').ravel())
class NT:
    def __init__(s,m):s.t=m.node_tree;s.b=s.t.nodes['Principled BSDF'];s.bump_=None
    def at(s,n,o='Fac'):a=s.t.nodes.new('ShaderNodeAttribute');a.attribute_name=n;return a.outputs[o]
    def m(s,op,a,b=None):
        n=s.t.nodes.new('ShaderNodeMath');n.operation=op
        for i,v in enumerate((a,b)):
            if v is None:continue
            if isinstance(v,(int,float)):n.inputs[i].default_value=v
            else:s.t.links.new(v,n.inputs[i])
        return n.outputs[0]
    def r(s,v,a,b,lo=0,hi=1,sm=True):
        q=s.t.nodes.new('ShaderNodeMapRange');q.interpolation_type='SMOOTHSTEP' if sm else 'LINEAR';s.t.links.new(v,q.inputs[0])
        for i,x in enumerate((a,b,lo,hi)):q.inputs[i+1].default_value=x
        return q.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        n=s.t.nodes.new('ShaderNodeMix');n.data_type='RGBA';n.blend_type=mode
        if isinstance(f,(int,float)):n.inputs[0].default_value=f
        else:s.t.links.new(f,n.inputs[0])
        for i,v in((6,a),(7,b)):
            if isinstance(v,tuple):n.inputs[i].default_value=(*v,1)
            else:s.t.links.new(v,n.inputs[i])
        return n.outputs[2]
    def noise(s,sc_,d=2,vec=None):
        q=s.t.nodes.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=sc_;q.inputs['Detail'].default_value=d
        if vec is not None:s.t.links.new(vec,q.inputs['Vector'])
        return q.outputs[0]
    def put(s,k,v):
        if isinstance(v,(int,float)):s.b.inputs[k].default_value=v
        else:s.t.links.new(v,s.b.inputs[k])
    def bump(s,h,st,ds):
        q=s.t.nodes.new('ShaderNodeBump');q.inputs['Distance'].default_value=ds
        if isinstance(st,(int,float)):q.inputs['Strength'].default_value=st
        else:s.t.links.new(st,q.inputs['Strength'])
        s.t.links.new(h,q.inputs['Height'])
        if s.bump_:s.t.links.new(s.bump_,q.inputs['Normal'])
        s.bump_=q.outputs[0];s.t.links.new(s.bump_,s.b.inputs['Normal'])
hx=lambda h:tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in(0,2,4))
E_=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]);E_=np.vstack([E_,E_[:,::-1]]);from scipy.sparse import coo_matrix;AD=coo_matrix((np.ones(len(E_)),(E_[:,0],E_[:,1])),shape=(len(P),len(P))).tocsr();AD.data[:]=1;dg=np.asarray(AD.sum(1)).ravel()
def sm(x,k):
    for _ in range(k):x=.4*x+.6*(AD@x)/(dg if x.ndim==1 else dg[:,None])
    return x
# ---- the working muscles, each cut on its own edge
TAG={'chest':['pectoralis major'],'frontdelt':['Clavicular part of left deltoid','Clavicular part of right deltoid'],'sidedelt':['Acromial part of'],'reardelt':['Spinal part of'],'lats':['latissimus','teres major'],'traps':['trapezius'],'biceps':['biceps brachii','brachialis'],'triceps':['triceps brachii'],
 'quads':['vastus','rectus femoris'],'hams':['biceps femoris','semitendinosus','semimembranosus'],'glutes':['gluteus maximus'],'calves':['gastrocnemius'],'soleus':['soleus'],'adductors':['adductor','gracilis'],'lowerback':['longissimus','iliocostalis'],'obliques':['oblique'],'midback':['Ascending part of','Transverse part of']}
pc=[str(k) for k in m['pc']];Fd=m['Fd'].astype('f');hl=X['hl'];f1=np.zeros(len(P));f2=np.zeros(len(P));calf_=np.zeros(len(P));cut=np.zeros(len(P));Ab_=np.zeros(len(P))
def pick(t):return [i for i,k in enumerate(pc) if any(q in k for q in TAG[t]) and not(t=='forearms')]
srt=np.sort(Fd,1);marg=srt[:,-1]-srt[:,-2];mx=srt[:,-1]
for t,v in hl.items():
    if t=='abs':
        Ab_=np.where((V0[:,0]>-.01)&(abs(V0[:,2])<.09)&(V0[:,1]>1.0)&(V0[:,1]<1.40)&(z['armw']<.05),1.,0.)
        y,zz=V0[:,1],abs(V0[:,2]);seg=np.min([abs(y-(q-.12*zz)) for q in(1.280,1.210,1.128)],0);f=np.minimum.reduce([.5+(.064+.012*ss(1.05,1.25,y)-.010*ss(1.30,1.37,y)+.009*ss(.002,.026,seg)-zz)/.045,.5+(y-1.035)/.02,.5+(1.372-.55*np.clip(zz-.02,0,1)-y)/.02]);f=np.where(V0[:,0]>-.01,np.clip(f,0,1),0);f1=np.maximum(f1,f);seg=np.min([abs(y-(q-.12*zz)) for q in(1.280,1.210,1.128)],0);cut=np.maximum(cut,(f>.5)*np.maximum(ss(.0062,.0015,seg)*ss(.004,.012,zz),ss(.0050,.0015,zz)));continue
    if t not in TAG or t=='glutes':continue   # under the shorts: never drawn
    a=Fd[:,pick(t)].sum(1)
    if t=='quads':a=a+.9*Fd[:,[i for i,k in enumerate(pc) if 'iliotibial' in k]].sum(1)*ss(.60,.69,V0[:,1])*(V0[:,0]>-.075)*(V0[:,1]<.90)   # the outer head lies right under this thin sheet
    if t=='lats':a=sm((sm(a,6)>.38).astype(float),34)*1.08
    if t=='chest':a=a*ss(.0055,.0125,abs(V0[:,2])-.10*np.clip(V0[:,1]-1.44,0,1))
    if t=='lats':a=a*ss(.010,.022,abs(V0[:,2])-.45*np.clip(1.17-V0[:,1],0,1))
    if t=='quads':a=a*ss(.535,.590,V0[:,1]-.25*np.clip(.02-V0[:,0],0,.1))   # ends in the tendon above the kneecap
    if t in('calves','chest'):   # the line where its two heads meet
        A_,B_=[sm(Fd[:,[i for i in pick(t) if q in pc[i]]].sum(1).astype(float),5) for q in(('Medial','Lateral') if t=='calves' else ('Clavicular','Stern'))];h_=A_/(A_+B_+1e-6);w=.16 if t=='calves' else .12;cut=np.maximum(cut,np.exp(-((h_-.5)/w)**2)*ss(.5,.9,A_+B_)*(.95 if t=='calves' else .55))
    if t=='lats':   # flesh gives way to the sheet of the lower back along one slanting line
        a=a*ss(-.004,.004,abs(V0[:,2])-np.interp(V0[:,1],[1.11,1.13,1.16,1.19,1.22,1.255],[.122,.106,.084,.058,.034,.014]))
    if t=='midback':a=np.maximum(a,ss(.004,-.004,abs(V0[:,2])-np.interp(V0[:,1],[1.255,1.31,1.37,1.40],[.004,.034,.080,.112]))*(V0[:,0]<0)*(V0[:,1]>1.255)*(V0[:,1]<1.41)*(z['armw']<.05))
    if t=='calves':   # the seam runs down the middle of the back of the leg, the inner head the larger and the lower
        y_=V0[:,1];gy=np.linspace(.26,.54,29);bk_=(armw<.05) if 'armw' in dir() else (z['armw']<.05);cz_=np.array([np.mean([V0[k_,2][V0[k_,0]<np.percentile(V0[k_,0],12)].mean() for k_ in [bk_&(abs(y_-q)<.006)&(V0[:,2]>.02)]]) for q in gy]);ce_=np.interp(y_,gy,np.convolve(np.r_[[cz_[0]]*3,cz_,[cz_[-1]]*3],np.ones(7)/7,'valid'))+.014
        dz_=abs(V0[:,2])-ce_;h_=np.clip(.5-dz_/.030,0,1);sm_l=np.exp(-(dz_/.0032)**2)*(V0[:,0]<0)*ss(.50,.46,y_)*a;cut=np.maximum(cut*(1-ss(.0,.5,a)),sm_l)
    if t=='calves':   # two rounded heads that end half way down the shin; the deep muscle shows beside and below, lighter
        yb=np.where(dz_<0,.288+1.3*np.clip(abs(dz_+.026)-.008,0,1),.310+1.3*np.clip(abs(dz_-.024)-.008,0,1));b_=ss(-.005,.005,V0[:,1]-yb);calf_=a*0;a=a*b_
    if t=='obliques':   # its free back edge, and the saw-tooth line where it meets the ribs
        y_=V0[:,1];a=a*ss(-.004,.004,V0[:,0]-(-.012+.10*np.clip(y_-1.16,0,1)+.9*np.clip(y_-1.16,0,1)**2))*ss(.004,-.004,y_-(1.262+.55*np.clip(V0[:,0]-.02,0,.12)+.020*np.abs(np.sin((V0[:,0]-.02)*88))**.8))
    if v>=.9:f1=np.maximum(f1,a)
    else:f2=np.maximum(f2,a)
if 'quads' in hl:   # the three heads that show, each parted from the next by one fine line
    g_=[sm(Fd[:,[i for i,k in enumerate(pc) if q in k]].sum(1).astype(float),9) for q in('rectus femoris','vastus lateralis','vastus medialis')]
    for a_,b_ in((g_[0],g_[1]),(g_[0],g_[2])):cut=np.maximum(cut,.42*np.exp(-(((a_/(a_+b_+1e-6))-.5)/.10)**2)*ss(.45,.85,a_+b_))
def close(f):   # one clean outline: small gaps filled, small islands dropped, the edge drawn as a curve
    if f.max()<.5:return f
    g=sm((f>.45).astype(float),30 if 'quads' in hl else 11);g=sm((g>.43).astype(float),6);g=sm((g>.55).astype(float),5)
    from scipy.sparse.csgraph import connected_components as cc
    on=np.where(g>.5)[0];k,l=cc(AD[on][:,on],directed=False);sz=np.bincount(l);bad=on[sz[l]<max(260,sz.max()*.10)];g[bad]=np.minimum(g[bad],.2);return g
if X.get('side'):f1=np.where(V0[:,2]*(1 if X['side']=='L' else -1)>0,f1,0);f2=np.where(V0[:,2]*(1 if X['side']=='L' else -1)>0,f2,0)
f2=np.maximum(f2,calf_) if 'calves' in hl else f2;f1=close(f1);f2=close(f2)
inn=(f1>.5)|(f2>.5);lit=np.zeros(len(pc),bool)
for t in hl:
    if t in TAG:lit[pick(t)]=True
o2=np.argsort(Fd,1)[:,-2:];both=lit[o2].all(1);cut=np.maximum(cut,sm(np.where(inn&both,ss(.40,.05,marg),0),1)*(.0 if 'quads' in hl else .35 if 'lats' in hl else 1))   # a line only between two heads that are both at work
core=sm((np.maximum(f1,f2)>.5).astype(float),45)
# strong in the belly, thinning where the muscle becomes tendon
tn_=sm(m['ten'].astype(float),26);fade=ss(1.0,.52,tn_)*(.62+.38*ss(.45,.95,core));fade=np.where(sm(Ab_,6)>.02,np.maximum(fade,.96*np.clip(sm(Ab_,6)*1.6,0,1)),fade);fade=np.where((f1>.3)&('lats' in hl or 'calves' in hl),np.maximum(fade,.94),fade);fade=np.where((f2>.3)&bool({'calves','lats','obliques'}&set(hl)),np.maximum(fade,.90),fade);alld=ss(.30,.02,sm(marg,2))*(1+.7*np.exp(-((V0[:,1]-1.2)/.12)**2))*(1-np.clip(z['hw']*3,0,1))*(V0[:,1]>.27)*ss(.60,.52,abs(V0[:,2]))
def nrm(V,T):
    a=np.cross(V[T[:,2]]-V[T[:,0]],V[T[:,3]]-V[T[:,1]]);n=np.stack([np.bincount(T.ravel('F'),np.tile(a[:,k],4),len(V)) for k in range(3)],1);return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
e0=np.linalg.norm(V0[E_[:,0]]-V0[E_[:,1]],axis=1);e1=np.linalg.norm(P[E_[:,0]]-P[E_[:,1]],axis=1);sq=np.bincount(E_[:,0],e1,len(P))/np.bincount(E_[:,0],e0,len(P));wq=np.clip(sm(np.clip((.86-sq)/.25,0,1),16)*3.0,0,1)*np.clip(1-z['hw']*3,0,1);_Jh=json.loads(str(z['joints']));_w=np.array(_Jh['wrist.L'][0]);_f=_w-np.array(_Jh['lowerarm01.L'][0]);_f/=np.linalg.norm(_f);hnd=sm((((np.c_[V0[:,:2],abs(V0[:,2])]-_w)@_f>-.01)&(z['armw']>.5)).astype(float),6);wq*=1-np.clip(hnd*2,0,1);wq=np.maximum(wq,.85*sm(((V0[:,1]>1.335)&(V0[:,1]<1.405)&(V0[:,0]>.03)&(abs(V0[:,2])<.17)&(z['armw']<.05)).astype(float),10)*np.clip((.97-sq)/.06,0,1));P=P*(1-wq[:,None])+sm(P,34)*wq[:,None]
J=json.loads(str(z['joints']));az_=np.c_[V0[:,0],V0[:,1],abs(V0[:,2])];eb_=np.exp(-(np.linalg.norm(az_-np.array(J['lowerarm01.L'][0]),axis=1)/.070)**2)*.97
ch_=((V0[:,1]>1.315)&(V0[:,1]<1.415)&(V0[:,0]>.03)&(abs(V0[:,2])>.035)&(abs(V0[:,2])<.165)&(z['armw']<.05)).astype(float);ch_=sm(ch_,12)*.97
for w_,k_ in((ch_,60),(eb_*np.clip((1.0-sm(sq,8))/.10,0,1),75)):w_=np.clip(sm(w_,6),0,1)[:,None];P=P*(1-w_)+sm(P,k_)*w_
Nn=nrm(P,F);Nn*=np.sign((nrm(V0,F)*(V0-V0.mean(0))).sum());cv=np.clip(sm(((sm(P,14)-P)*Nn).sum(1),2)*260,0,1) ;cv=cv*(1-.55*np.exp(-(V0[:,2]/.022)**2)*(V0[:,0]<0)*(1-z['hw']))  # the hollows between forms
J=json.loads(str(z['joints']));armw=z['armw'];foot=(V0[:,1]<.098);HC,_=hand.coords(V0,J,armw);P=P+Nn*sm(HC['rel'],2)[:,None]
hidden=np.zeros(len(P),bool)
if c is not None:   # skin under the cloth is not drawn
    ytop=1.05;d,j=cKDTree(c['P']).query(P);inside=(V0[:,1]<1.045)&(V0[:,1]>.60)&(armw<.05)&(d<.05);hemy=c['V'][c['legL'][-1]][:,1].mean();hidden=inside&(V0[:,1]>hemy+.045)
sock=ss(.262,.258,V0[:,1]);cuff=ss(.2305,.2325,V0[:,1])*ss(.263,.261,V0[:,1]);P=P+Nn*(sm(sock,2)*.0016+cuff*.0016)[:,None];bf=F[~(hidden|foot)[F].any(1)];bo=sc.mesh('skin',B(P),bf,None);sk=sc.mat('skin',(.4,.4,.4),.45,0,.45);bo.data.materials.append(sk)
sock=ss(.262,.258,V0[:,1])
amp=np.ones(len(P))
if X.get('upper'):amp=.86+.14*sm(np.clip(Fd[:,[i for i,k in enumerate(pc) if 'Clavicular part' in k and 'pectoralis' in k]].sum(1),0,1),10)
_h=z['hw'];ga_=lambda c,r_:np.exp(-((V0[:,0]-c[0])**2+(V0[:,1]-c[1])**2+(abs(V0[:,2])-c[2])**2)/r_**2);_e=z['eyeR'][z['eyeR'][:,2]>0].mean(0);warm=np.clip(ga_((_e[0]+.030,_e[1]-.038,0),.018)+.75*ga_((_e[0]-.004,_e[1]-.034,_e[2]+.012),.021)+.8*ga_((_e[0]-.105,_e[1]-.012,.080),.024),0,1)*_h;orb=np.clip(np.exp(-(np.linalg.norm(np.c_[V0[:,0]-_e[0]-.008,(V0[:,1]-_e[1]+.004)*1.3,abs(V0[:,2])-_e[2]],axis=1)/.017)**2),0,1)*_h
_ft=(V0[:,0]>.02)&(armw<.2);for_n=np.where(_ft,np.hypot(V0[:,1]-1.349,abs(V0[:,2])-.114),9.)*1000;for_v=np.where(_ft,np.hypot((V0[:,1]-1.112)*.8,V0[:,2]*1.25),9.)*1000
for k,v in dict(nip=np.minimum(for_n,99),nav=np.minimum(for_v,99),htip=HC['tip'],hlat=HC['lat']/HC['nw'],hdor=HC['dor'],hdip=HC['dip'],hpip=HC['pip'],hfin=HC['fin'],warm=warm,orb=orb,fade=fade,alld=alld,amp=amp,f1=f1,f2=f2,cut=cut,core=core,ten=m['ten'],cv=cv,hair=z['hair'],beard=z['beard'],brow=z['brow'],lips=z['lips'],sock=sock,sy=V0[:,1]).items():attr(bo,k,sm(np.asarray(v,float),5) if k=='sock' else v)
attr(bo,'uvw',sm(m['uvw'].astype(float),30)*np.array([.040,1,1]),'FLOAT_VECTOR');attr(bo,'rest',B(V0),'FLOAT_VECTOR')
NAT='GREY' not in os.environ;n=NT(sk);R=n.at('rest','Vector')
A1,A2=((hx('B58262'),hx('CFA083')) if NAT else (hx('8E8D8D'),hx('B4B2B1')));base=n.mix(n.r(n.noise(5,5,R),.30,.72),A1,A2)
base=n.mix(n.m('MULTIPLY',n.r(n.noise(55,3,R),.52,.74),.30),base,hx('A86A52') if NAT else hx('7A7877'))           # blood under the skin
base=n.mix(n.m('MULTIPLY',n.r(n.noise(420,2,R),.58,.70),.15),base,hx('8A5A42') if NAT else hx('6A6867'))            # freckle and pore
base=n.mix(n.m('MULTIPLY',n.at('cv'),.62),base,hx('74402C') if NAT else hx('454444'));base=n.mix(n.m('MULTIPLY',n.at('warm'),.26),base,hx('B0604A'));base=n.mix(n.m('MULTIPLY',n.at('orb'),.30),base,hx('7E5240'));base=n.mix(n.m('MULTIPLY',n.at('lips'),.48),base,hx('8E4A40') if NAT else hx('5F5A5A'))
# muscle: fibres along their own run, deep at the edges, lit at the belly, pale where it turns to tendon
uv=n.at('uvw','Vector');fb=n.m('ADD',n.m('MULTIPLY',n.r(n.noise(620,2,uv),.38,.62),.6),n.m('MULTIPLY',n.r(n.noise(230,2,uv),.36,.64),.4))
lo,md,hi=hx('8E0F20'),hx('C8152F'),hx('EE3F48');red=n.mix(n.m('MULTIPLY',fb,.46),md,hi);red=n.mix(n.m('MULTIPLY',n.m('SUBTRACT',1,fb),.30),red,lo);red=n.mix(n.m('MULTIPLY',n.at('cv'),.34),red,hx('5A0814'))
fib2=n.mix(n.m('MULTIPLY',n.m('SUBTRACT',1,fb),.75),red,hx('7A1420'));two=n.mix(.42,fib2,base);on1=n.r(n.at('f1'),.41,.59);on2=n.r(n.at('f2'),.38,.62)
base=n.mix(n.m('MULTIPLY',n.at('alld'),.34),base,hx('6E3E2A'));fd_=n.at('fade');col=n.mix(n.m('MULTIPLY',on2,fd_),base,two);col=n.mix(n.m('MULTIPLY',n.m('MULTIPLY',on1,n.at('amp')),fd_),col,red);col=n.mix(n.m('MULTIPLY',n.at('cut'),n.m('MULTIPLY',n.m('MAXIMUM',on1,n.m('MULTIPLY',on2,.6)),.60 if 'abs' in hl else .85)),col,hx('4A0510'))
rim=n.m('MULTIPLY',n.r(n.at('f1'),.40,.485),n.r(n.at('f1'),.56,.50));col=n.mix(n.m('MULTIPLY',rim,.0),col,hx('5A2018'))
HAIR=hx('14100E');col=n.mix(n.m('MULTIPLY',n.at('brow'),.16),col,HAIR);col=n.mix(n.m('MULTIPLY',n.at('beard'),.62),col,HAIR);col=n.mix(n.m('MULTIPLY',n.r(n.at('hair'),.30,.95),.96),col,HAIR)
sk_=n.r(n.at('sock'),.4,.6);rib=n.m('SINE',n.m('MULTIPLY',n.at('sy'),2*math.pi/.0052));col=n.mix(sk_,col,hx('F1F1EF'));cl_=n.m('MULTIPLY',n.r(n.m('ABSOLUTE',n.m('SUBTRACT',n.at('sy'),.2312)),.0016,.0004),sk_);col=n.mix(n.m('MULTIPLY',cl_,.45),col,hx('77787C'));ce=n.m('MULTIPLY',n.r(n.m('ABSOLUTE',n.m('SUBTRACT',n.at('sock'),.42)),.16,.02),.45);col=n.mix(ce,col,hx('6E4A38'));are=n.r(n.at('nip'),12.5,8.5);col=n.mix(n.m('MULTIPLY',are,.62),col,hx('8A4E40'));col=n.mix(n.m('MULTIPLY',n.r(n.at('nip'),4.6,3.2),.35),col,hx('6E382E'));col=n.mix(n.m('MULTIPLY',n.r(n.at('nav'),6.5,1.5),.75),col,hx('4A281C'))
# hands: nails in their folds, creases over the joints, colour in the knuckles and the ends of the fingers
M_=n.m;ht,hl_,hd,hf=n.at('htip'),n.at('hlat'),n.at('hdor'),n.at('hfin');tt=M_('ABSOLUTE',M_('SUBTRACT',M_('DIVIDE',M_('SUBTRACT',ht,1.0),7.0),1));ee=M_('ADD',M_('POWER',M_('ABSOLUTE',hl_),3.2),M_('POWER',tt,3.6))
back=M_('MULTIPLY',n.r(hd,.02,.22),hf);plate=M_('MULTIPLY',n.r(ee,1.02,.90),back);fold=M_('MULTIPLY',M_('MULTIPLY',M_('MULTIPLY',n.r(ee,.88,1.05),n.r(ee,1.55,1.12)),n.r(ht,1.6,3.2)),back)
wob=M_('MULTIPLY',M_('SUBTRACT',n.noise(260,2,R),.5),3.4)
def crease(v,c_,w_):return n.r(M_('ABSOLUTE',M_('SUBTRACT',M_('ADD',v,wob),c_)),w_,w_*.15)
pi_,di_=n.at('hpip'),n.at('hdip');GR=.45 if any(q.get('tag') in('dumbbell','grip','post') for q in sol) else 1.;dl_=0
for v,c_,w_,a_ in((pi_,-3.4,.55,.7),(pi_,-.9,.65,1.),(pi_,1.5,.6,.9),(pi_,3.8,.5,.5),(di_,-1.2,.5,.8),(di_,1.0,.5,.7)):dl_=M_('MAXIMUM',dl_,M_('MULTIPLY',crease(v,c_,w_),a_*GR)) if dl_ else M_('MULTIPLY',crease(v,c_,w_),a_*GR)
dl_=M_('MULTIPLY',dl_,n.r(hd,.25,.70));pl_=M_('MULTIPLY',M_('MAXIMUM',crease(pi_,0,.8),crease(di_,0,.7)),n.r(hd,-.05,-.45));cz=M_('MULTIPLY',M_('MAXIMUM',dl_,pl_),hf)
glow=M_('MULTIPLY',hf,M_('MAXIMUM',M_('MULTIPLY',n.r(M_('ABSOLUTE',pi_),8,1),n.r(hd,.1,.7)),M_('MULTIPLY',n.r(ht,15,3),.9)))
col=n.mix(M_('MULTIPLY',glow,.26),col,hx('B4604C'));col=n.mix(M_('MULTIPLY',cz,.42),col,hx('6E3B2A'));nail=n.mix(n.r(ht,2.3,1.7),n.mix(M_('MULTIPLY',n.r(ht,11.6,13.8),.7),hx('CE9686'),hx('E2BFB2')),hx('E8DACB'));col=n.mix(M_('MULTIPLY',fold,.50),col,hx('7E4334'));col=n.mix(M_('MULTIPLY',plate,.86),col,nail);n.put('Base Color',col)
mus=n.m('MAXIMUM',on1,on2);n.put('Roughness',n.m('ADD',n.m('ADD',.40,n.m('MULTIPLY',n.noise(160,3,R),.22)),n.m('ADD',n.m('MULTIPLY',n.at('hair'),.2),n.m('ADD',n.m('MULTIPLY',sk_,.35),n.m('ADD',n.m('MULTIPLY',mus,.02),n.m('MULTIPLY',plate,-.30))))))
n.b.inputs['Subsurface Weight'].default_value=.075 if NAT else .06;n.b.inputs['Subsurface Radius'].default_value=(1,.35,.2);n.b.inputs['Subsurface Scale'].default_value=.009
n.bump(n.noise(1350,3,R),.42,.0007);n.bump(n.noise(230,4,R),.36,.0013);n.bump(n.noise(90,3,R),.22,.0016);n.bump(fb,n.m('MULTIPLY',mus,.16),.0009);n.bump(n.m('MULTIPLY',n.at('alld'),-1),.35,.0018);n.bump(n.m('MULTIPLY',n.at('cut'),-1),n.m('MULTIPLY',mus,.7),.0022);n.bump(n.noise(520,3,R),n.m('MAXIMUM',n.at('hair'),n.at('beard')),.0022);n.bump(rib,n.m('MULTIPLY',sk_,.8),.0012)
n.bump(n.m('MULTIPLY',cz,-1),.8,.0011);n.bump(n.m('MULTIPLY',fold,-1),.9,.0010)
er=z['eyeR']
# ---- hair, beard and brows, strand by strand
def strands(mask,count,ln,rad,curl,down,seed,lay=None,th=.35,thin=False):
    rg=np.random.default_rng(seed);ff=F[(mask[F]>th).all(1)];A_=.5*np.linalg.norm(np.cross(P[ff[:,2]]-P[ff[:,0]],P[ff[:,3]]-P[ff[:,1]]),axis=1);A_=A_*(np.clip(mask[ff].mean(1),0,1)**1.7 if thin else 1);fi=rg.choice(len(ff),count,p=A_/A_.sum());u,v=rg.random((2,count,1));q=P[ff[fi]];p=(q[:,0]*(1-u)+q[:,1]*u)*(1-v)+(q[:,3]*(1-u)+q[:,2]*u)*v;nn=Nn[ff[fi,0]];t=rg.normal(size=(count,3));t-=nn*(t*nn).sum(1,keepdims=True);t/=np.linalg.norm(t,axis=1,keepdims=True);b_=np.cross(nn,t)
    K=7;L_=ln*(.65+.7*rg.random((count,1)))*(np.clip(.35+.75*mask[ff[fi]].mean(1),0,1)[:,None] if thin else 1);out=np.zeros((count,K,3));ph=rg.random((count,1))*6.28;cen=p.mean(0)
    for k in range(K):
        a=k/(K-1);w=ph+a*curl;lift=nn*(L_*a*(1-down*a*.6));bend=(t*np.cos(w)+b_*np.sin(w))*(L_*.32*a**.7 if curl else 0)+(lay*L_*a*down if lay is not None else 0);out[:,k]=p+lift+bend-nn*.0008
    hc=bpy.data.hair_curves.new('h');hc.add_curves([K]*count);hc.attributes['position'].data.foreach_set('vector',B(out).astype('f').ravel());ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT');ra.data.foreach_set('value',np.tile(rad*np.linspace(1,.35,K),count).astype('f'));ob=bpy.data.objects.new('h',hc);s.collection.objects.link(ob);return ob
hmat=sc.mat('hair',(.026,.018,.013),.40,0,.42);n=NT(hmat);hi_=n.t.nodes.new('ShaderNodeHairInfo');n.put('Base Color',n.mix(hi_.outputs['Random'],(.0085,.0062,.0052),(.105,.068,.046)));n.put('Roughness',.30);n.b.inputs['Specular IOR Level'].default_value=.45
Rh=None;hd_=V0[:,1]>1.6
q0=V0[hd_&(z['hair']>.3)];p0=P[hd_&(z['hair']>.3)];U_,_,Vt=np.linalg.svd((q0-q0.mean(0)).T@(p0-p0.mean(0)));Rh=(Vt.T@np.diag([1,1,np.sign(np.linalg.det(Vt.T@U_.T))])@U_.T)   # how the head is turned
def crop(mask,count,seed=7):
    """A short natural cut: the top brushed forward and across, a finger's width long; the sides shorter, falling back and down."""
    rg=np.random.default_rng(seed);hd=np.where((V0[:,1]>1.52)&(armw<.05))[0];HV=V0[hd];NR=nrm(V0,F);NR*=np.sign((NR*(V0-V0.mean(0))).sum());HN=np.stack([sm(NR[:,k],20) for k in range(3)],1)[hd];HN/=np.linalg.norm(HN,axis=1,keepdims=True);kt=cKDTree(HV);mh=mask[hd]
    ff=F[(mask[F]>.12).all(1)];A_=.5*np.linalg.norm(np.cross(V0[ff[:,2]]-V0[ff[:,0]],V0[ff[:,3]]-V0[ff[:,1]]),axis=1)*np.clip(mask[ff].mean(1)*1.25,0,1)
    def roots(k):
        fi=rg.choice(len(ff),k,p=A_/A_.sum());u,v=rg.random((2,k,1));q=V0[ff[fi]];return (q[:,0]*(1-u)+q[:,1]*u)*(1-v)+(q[:,3]*(1-u)+q[:,2]*u)*v
    ytop=HV[:,1].max();x0=np.array(J['head'][0])[0]
    def flow(p):
        up=ss(ytop-.062,ytop-.022,p[:,1]);bk=ss(x0-.02,x0-.075,p[:,0]);sd=np.sign(p[:,2]);w=np.sin(p[:,0]*61+p[:,2]*47)*.35+np.sin(p[:,0]*23-p[:,2]*71+1.3)*.3
        fr=ss(x0+.035,x0+.075,p[:,0]);d=np.stack([-1.0*up-.60*(1-up),up*(.55*fr-.15)-1.*(1-up)-.8*bk,up*(.42+w)+(1-up)*.10*sd+w*.25],1);return d,up
    def run(p,ph,am,L_,lift):
        K=11;_,j=kt.query(p);nn=HN[j];q=p.copy();o=[p-nn*.0012]
        for k in range(1,K):
            a=k/(K-1);d,up=flow(q);_,j=kt.query(q);nn=HN[j];d-=nn*(d*nn).sum(1,keepdims=True);d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9;q=q+d*(L_/(K-1))[:,None];_,j=kt.query(q);nn=HN[j];q=q-nn*((q-HV[j])*nn).sum(1,keepdims=True);lat=np.cross(nn,d)
            o.append(q+nn*(lift*np.sin(np.pi*min(1,.12+.66*a))**.75)[:,None]+lat*(am*np.sin(ph+a*L_/.0165*6.28)*a)[:,None])
        return np.stack(o,1)
    def dress(p):
        _,up=flow(p);_,j=kt.query(p);e=np.clip(sm_h[hd][j],0,1);return (.0100+.0210*up)*(.62+.38*e),(.0042+.0150*up)*(.10+.90*e)
    sm_h=np.clip((sm(np.asarray(mask,float),25)-.45)/.5,0,1)
    G=420;gr=roots(G);gl,gh=dress(gr);gp=rg.random(G)*6.28;ga=(.0034+.0036*rg.random(G))*(.55+.9*flow(gr)[1]);gl*=.8+.45*rg.random(G);gh*=.45+1.05*rg.random(G);GC=run(gr,gp,ga,gl,gh)
    p=roots(count);dd,gi=cKDTree(gr).query(p,k=2);pick2=rg.random(count)<np.clip(dd[:,0]/(dd.sum(1)+1e-9),0,.5)*.7;gi=np.where(pick2,gi[:,1],gi[:,0]);L_,h_=dress(p);S=run(p,gp[gi]+.8*rg.normal(size=count),ga[gi],L_*(.62+.6*rg.random(count)),h_*(.65+.7*rg.random(count)));cl=(np.linspace(0,1,11)[None,:,None]**1.2)*(.44+.44*rg.random((count,1,1)));S=S*(1-cl)+(GC[gi]+rg.normal(size=(count,1,3))*.0012)*cl
    S=(S.reshape(-1,3)-q0.mean(0))@Rh.T+p0.mean(0);K=11;hc=bpy.data.hair_curves.new('w');hc.add_curves([K]*count);hc.attributes['position'].data.foreach_set('vector',B(S).astype('f').ravel());ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT');ra.data.foreach_set('value',np.tile(.000095*np.linspace(1,.35,K),count).astype('f'));ob=bpy.data.objects.new('w',hc);s.collection.objects.link(ob);return ob
def curls(mask,count,seed=5):
    # a short natural crop: each strand turns into the small lock it belongs to, so the surface has form and not fuzz
    rg=np.random.default_rng(seed);ff=F[(mask[F]>.30).all(1)];A_=.5*np.linalg.norm(np.cross(P[ff[:,2]]-P[ff[:,0]],P[ff[:,3]]-P[ff[:,1]]),axis=1);ns=np.stack([sm(Nn[:,k],14) for k in range(3)],1)
    def roots(k):
        fi=rg.choice(len(ff),k,p=A_/A_.sum());u,v=rg.random((2,k,1));q=P[ff[fi]];n_=ns[ff[fi,0]];return (q[:,0]*(1-u)+q[:,1]*u)*(1-v)+(q[:,3]*(1-u)+q[:,2]*u)*v,n_/np.linalg.norm(n_,axis=1,keepdims=True)
    G=1700;gr,gn=roots(G);t=rg.normal(size=(G,3))*.45+Rh@np.array([.55,-.25,.25]);t-=gn*(t*gn).sum(1,keepdims=True);t/=np.linalg.norm(t,axis=1,keepdims=True);b2=np.cross(gn,t);gl=.0075*(.75+.5*rg.random((G,1)));p,n_=roots(count);d,gi=cKDTree(gr).query(p);K=9;o=np.zeros((count,K,3));hw_=np.clip(sm(np.asarray(mask,float),0),0,1)
    for k in range(K):
        a=k/(K-1);an=a*1.5;tip=gr[gi]+gn[gi]*gl[gi]*(np.sin(a*2.2)/.95)+(t[gi]*np.sin(an)+b2[gi]*(1-np.cos(an)))*.0052*a**.9;own_=p+n_*gl[gi]*a*.8;c_=.74*a**.7;o[:,k]=own_*(1-c_)+(tip+(p-gr[gi])*.46)*c_-n_*.0008
    hc=bpy.data.hair_curves.new('c');hc.add_curves([K]*count);hc.attributes['position'].data.foreach_set('vector',B(o).astype('f').ravel());ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT');ra.data.foreach_set('value',np.tile(.000085*np.linspace(1,.4,K),count).astype('f'));ob=bpy.data.objects.new('c',hc);s.collection.objects.link(ob);return ob
def wavy(mask,count,seed=5):
    """Hair a few centimetres long that lies along the head: back from the brow, down at the sides, in locks that wave together."""
    rg=np.random.default_rng(seed);hd=np.where((V0[:,1]>1.52)&(armw<.05))[0];HV=V0[hd];NR=nrm(V0,F);NR*=np.sign((NR*(V0-V0.mean(0))).sum());HN=sm(NR,14)[hd];HN/=np.linalg.norm(HN,axis=1,keepdims=True);kt=cKDTree(HV)
    ff=F[(mask[F]>.30).all(1)];A_=.5*np.linalg.norm(np.cross(V0[ff[:,2]]-V0[ff[:,0]],V0[ff[:,3]]-V0[ff[:,1]]),axis=1)
    def roots(k):
        fi=rg.choice(len(ff),k,p=A_/A_.sum());u,v=rg.random((2,k,1));q=V0[ff[fi]];return (q[:,0]*(1-u)+q[:,1]*u)*(1-v)+(q[:,3]*(1-u)+q[:,2]*u)*v
    cr=np.array([HV[:,0].mean()*0+J['head'][0][0]-.02,HV[:,1].max(),0]);front=V0[mask>.5][:,0].max()
    def flow(p,nn):
        side=np.clip((np.abs(p[:,2])-.045)/.030,0,1)*np.clip((cr[1]-.028-p[:,1])/.045,0,1);back=np.clip((cr[0]-.035-p[:,0])/.05,0,1);sd=np.sign(p[:,2])
        d=np.stack([-1+.55*side+.75*back,.10-1.0*side-1.0*back,.42*np.where(p[:,2]>-.028,1,-1)*(1-side)*(1-back)+0*sd],1);d=d-nn*(d*nn).sum(1,keepdims=True);return d/(np.linalg.norm(d,axis=1,keepdims=True)+1e-9),side,back
    G=430;gr=roots(G);gp=rg.random(G)*6.28;ga=.6+.8*rg.random(G);gl=.85+.35*rg.random(G);p0=roots(count);_,gi=cKDTree(gr).query(p0)
    def run(p0,ph,am,lk,jit):
        K=15;pt=[p0-0*p0];_,j=kt.query(p0);nn=HN[j];d,side,back=flow(p0,nn);up=np.clip((p0[:,1]-(cr[1]-.075))/.05,0,1);L_=(.024+.034*up)*(1-.35*side)*lk;top=.0045+.0125*up*(1-.4*side);edge=np.clip((front-p0[:,0])/.03,.25,1);q=p0.copy();o=[p0-nn*.001]
        for k in range(1,K):
            a=k/(K-1);q=q+d*(L_/(K-1))[:,None];_,j=kt.query(q);nn=HN[j];base_=HV[j]+(q-HV[j])-nn*((q-HV[j])*nn).sum(1,keepdims=True);d,_,_=flow(base_,nn);lat=np.cross(nn,d);w=np.sin(ph+a*L_/.027*6.28);h=top*edge*np.sin(np.pi*min(1,.12+a*.80))**.8*(1+.10*jit)+.0026*np.cos(ph+a*L_/.027*6.28)*min(1,a*2);o.append(base_+nn*h[:,None]+lat*(am*.0062*w*min(1,a*2.0))[:,None]);q=base_
        return np.stack(o,1)
    gc=run(gr,gp,ga,gl,0*gp);jt=rg.normal(size=count);S=run(p0,gp[gi]+.10*rg.normal(size=count),ga[gi],gl[gi]*(.82+.3*rg.random(count)),jt);cl=np.linspace(0,1,15)[None,:,None]**.9*.80;S=S*(1-cl)+(gc[gi]+rg.normal(size=(count,1,3))*.0017)*cl
    S=(S.reshape(-1,3)-q0.mean(0))@Rh.T+p0_m;K=15;hc=bpy.data.hair_curves.new('w');hc.add_curves([K]*count);hc.attributes['position'].data.foreach_set('vector',B(S).astype('f').ravel());ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT');ra.data.foreach_set('value',np.tile(.000075*np.linspace(1,.45,K),count).astype('f'));ob=bpy.data.objects.new('w',hc);s.collection.objects.link(ob);return ob
p0_m=p0.mean(0);(wavy(z['hair'],64000) if 'WAVY' in os.environ else crop(z['hair'],70000)).data.materials.append(hmat)
strands(z['beard'],30000,.0050,.000070,1.9,.80,2,Rh@np.array([.25,-1,0]),.10,True).data.materials.append(hmat)
for sg in(1,-1):
    strands(np.where(V0[:,2]*sg>0,z['brow'],0),1500,.0072,.000058,0,1.05,3,Rh@np.array([-.35,.30,sg*1.]),.22,True).data.materials.append(hmat)
    # lashes, from the rim of the upper lid
    c_=er[er[:,2]*sg>0].mean(0);q_=V0-c_;rr=np.linalg.norm(q_,axis=1);ls=np.where((q_[:,1]>.0005)&(q_[:,1]<.0062)&(q_[:,0]>.004)&(abs(q_[:,2])<.0125)&(rr<.0133+.0006))[0]
    if len(ls)>20:
        zc=np.round(q_[ls,2]/.0006);rim=np.array([ls[zc==k][np.argmin(q_[ls[zc==k],1])] for k in np.unique(zc)]);rg=np.random.default_rng(9);ro=np.repeat(P[rim],5,0)+rg.normal(size=(len(rim)*5,3))*.0002;zz=np.repeat(q_[rim,2],5);ct=len(ro);K=6;o=np.zeros((ct,K,3));LL_=.0055*(.7+.5*rg.random(ct))
        for k in range(K):a=k/(K-1);v_=np.stack([np.full(ct,1.),np.full(ct,-.12+.95*a),zz*38+rg.normal(size=ct)*.05],1);v_/=np.linalg.norm(v_,axis=1,keepdims=True);o[:,k]=ro+(v_*(LL_*a)[:,None])@Rh.T
        hc=bpy.data.hair_curves.new('l');hc.add_curves([K]*ct);hc.attributes['position'].data.foreach_set('vector',B(o).astype('f').ravel());ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT');ra.data.foreach_set('value',np.tile(.00005*np.linspace(1,.3,K),ct).astype('f'));ob=bpy.data.objects.new('l',hc);s.collection.objects.link(ob);ob.data.materials.append(hmat)
# ---- eyes
ey=sc.mesh('eyes',B(z['eye']),z['eyeT'],None);em=sc.mat('eye',(.7,.7,.7),.08);ey.data.materials.append(em);er=z['eyeR'];cc=np.where(er[:,2:]>0,er[er[:,2]>0].mean(0),er[er[:,2]<0].mean(0));v=er-cc;v/=np.linalg.norm(v,axis=1,keepdims=True);attr(ey,'look',np.degrees(np.arccos(np.clip(v@(np.array([1,X.get('gaze',-.10),0])/np.hypot(1,X.get('gaze',-.10))),-1,1))));n=NT(em);l=n.at('look');ir=n.mix(n.r(n.noise(900,2),.35,.65),hx('22130B'),hx('4F3019'));ir=n.mix(n.r(l,14,21),ir,hx('4A2C1A'));ir=n.mix(n.r(l,24,29),ir,hx('140C08'));q=n.mix(n.r(l,11,13),(.003,.003,.004),ir);sc_=n.mix(n.r(l,38,75),hx('C9C2BC'),hx('A8867C'));n.put('Base Color',n.mix(n.r(l,28.5,31),q,sc_));n.b.inputs['Roughness'].default_value=.22;n.b.inputs['Coat Weight'].default_value=1;n.b.inputs['Coat Roughness'].default_value=.02
# ---- the shorts: cloth, its band, its seams, the mark
if c is not None:
    LG_=X.get('logo',.075);V,CP=c['V'],c['P'].copy();rows,LL,LR=c['rows'],c['legL'],c['legR'];nv=len(V);du=np.full(nv,9.);dv=np.full(nv,9.);d2=np.full(nv,9.);e2=np.full(nv,9.);hem=np.full(nv,9.);band=np.full(nv,9.);seam=np.full(nv,9.);arc=np.zeros(nv)
    for r in rows:
        p=V[r];ln=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.vstack([p,p[:1]]),axis=0),axis=1))];arc[r]=ln[:-1];band[r]=V[rows[0]][:,1].mean()-p[:,1].mean()
        d2[r]=-(ln[:-1]-ln[57]);e2[r]=.092-band[r]
        for sd in(24,72):seam[r]=np.minimum(seam[r],abs(ln[:-1]-ln[sd]))
    for L,sg in((LL,1),(LR,-1)):
        yh=V[L[-1]][:,1].mean()
        for r in L[1:]:
            p=V[r];ln=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];arc[r]=ln;hem[r]=p[:,1].mean()-yh;seam[r]=np.minimum(seam[r],abs(ln-ln[24]))
            if sg>0:du[r]=ln-ln[17];dv[r]=p[:,1].mean()-(yh+LG_)
        r=L[0];seam[r]=np.minimum(seam[r],abs(np.arange(len(r))-24)*.011)
    yh=V[LL[-1]][:,1].mean();mid_=(V[LL[1]][:,1].mean()+V[rows[-1]][:,1].mean())/2
    for r in rows[4:]:
        p=V[r[:49]];ln=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];du[r[:49]]=ln-ln[17];dv[r[:49]]=p[:,1].mean()-(yh+LG_)
    # the print is laid flat on the cut cloth, so it keeps its drawing
    def flat(C,n_):
        n_=np.array([n_[0],0,n_[2]]);n_/=np.linalg.norm(n_);t_=np.cross([0,1,0],n_);d_=V-C;f_=(d_@n_)>-.045;return np.where(f_,d_@t_,9.),np.where(f_,d_[:,1],9.)
    d2[:]=9;e2[:]=9;yc_=yh+LG_;k_=int(np.argmin([abs(V[r][:,1].mean()-yc_) for r in LL[1:]]))+1;C_=V[LL[k_]][X.get('at',19)].copy();C_[1]=yc_;cn=V[LL[k_]].mean(0);du,dv=flat(C_,C_-cn);
    for L in(LL,LR):
        for q_ in(L[-1],L[-2]):
            for _ in range(3):CP[q_]=.5*CP[q_]+.25*(np.roll(CP[q_],1,0)+np.roll(CP[q_],-1,0))
    # the seat hangs as one calm surface
    cf_=c['F'];ce_=np.vstack([cf_[:,[0,1]],cf_[:,[1,2]],cf_[:,[2,3]],cf_[:,[3,0]]]);ce_=np.vstack([ce_,ce_[:,::-1]]);cd_=np.maximum(np.bincount(ce_[:,0],minlength=nv),1)[:,None];cs_=lambda q_:np.stack([np.bincount(ce_[:,0],q_[ce_[:,1],k_],nv) for k_ in range(3)],1)/cd_
    bw_=(ss(.0,-.045,V[:,0])*ss(.042,.075,band)*ss(.03,.07,np.where(hem>5,1,hem)))[:,None];q_=CP.copy()
    for _ in range(60):q_=q_*(1-.6*bw_)+cs_(q_)*.6*bw_
    CP=q_+0;CP[:,0]-=.004*bw_[:,0]*0
    # keep the cloth outside the skin
    kd=cKDTree(P);d,j=kd.query(CP);out=((CP-P[j])*Nn[j]).sum(1);CP+=Nn[j]*np.clip(.0035-out,0,.03)[:,None]*(d<.05)[:,None]
    for _ in range(25):CP=CP*(1-.6*bw_)+cs_(CP)*.6*bw_
    CP[:,0]-=.0065*bw_[:,0]
    nb_=Nn[j].copy();w_b=ss(.075,.035,band)*(d<.09);CP-=nb_*(np.clip(out-.0045,0,.08)*w_b)[:,None]   # the elastic band hugs the waist
    for q_,g_ in((rows[0],.0030),(rows[1],.0032),(rows[2],.0034),(rows[3],.0040)):d,j=kd.query(CP[q_]);o_=((CP[q_]-P[j])*Nn[j]).sum(1);CP[q_]-=Nn[j]*np.clip(o_-g_,0,.03)[:,None]
    cm=sc.mat('cloth',(.02,.02,.022),.78,0,.25);co=sc.mesh('shorts',B(CP),c['F'],cm)
    for k,v in dict(du=du,dv=dv,d2=d2,e2=e2,hem=hem,band=band,seam=seam,arc=arc).items():attr(co,k,v)
    su=co.modifiers.new('s','SUBSURF');su.levels=su.render_levels=3;so=co.modifiers.new('t','SOLIDIFY');so.thickness=.0016;so.offset=1
    n=NT(cm);D1=hx('2B2D32');D2=hx('303237');g=n.mix(n.r(n.noise(9,3),.35,.7),D1,D2);bd=n.r(n.at('band'),.0365,.0355);g=n.mix(bd,g,hx('0F1012'))
    line=lambda a,x,w:n.m('MULTIPLY',n.r(a,x-w,x-w*.4),n.r(a,x+w,x+w*.4))
    st=n.m('MAXIMUM',line(n.at('hem'),.0150,.0011),line(n.at('hem'),.0200,.0011));dash=n.r(n.m('SINE',n.m('MULTIPLY',n.at('arc'),2*math.pi/.0045)),-.35,.1);g=n.mix(n.m('MULTIPLY',n.m('MULTIPLY',st,dash),.75),g,hx('6A6D75'));sl=n.r(n.at('seam'),.0016,.0006);g=n.mix(n.m('MULTIPLY',sl,.7),g,hx('050506'))
    # the mark, printed
    im=bpy.data.images.load(os.path.abspath('logo.png'));tx=n.t.nodes.new('ShaderNodeTexImage');tx.image=im;tx.extension='CLIP';cb=n.t.nodes.new('ShaderNodeCombineXYZ');S=.092;n.t.links.new(n.m('ADD',n.m('DIVIDE',n.at('du'),S),.5),cb.inputs[0]);n.t.links.new(n.m('ADD',n.m('DIVIDE',n.at('dv'),S),.5),cb.inputs[1]);n.t.links.new(cb.outputs[0],tx.inputs[0]);lg=n.r(tx.outputs['Alpha'],.45,.55)
    t2=n.t.nodes.new('ShaderNodeTexImage');t2.image=im;t2.extension='CLIP';c2=n.t.nodes.new('ShaderNodeCombineXYZ');S2=.060;n.t.links.new(n.m('ADD',n.m('DIVIDE',n.at('d2'),S2),.5),c2.inputs[0]);n.t.links.new(n.m('ADD',n.m('DIVIDE',n.at('e2'),S2),.5),c2.inputs[1]);n.t.links.new(c2.outputs[0],t2.inputs[0]);lg=n.m('MAXIMUM',lg,n.r(t2.outputs['Alpha'],.45,.55));g=n.mix(lg,g,hx('F4F4F2'));n.put('Base Color',g)
    n.put('Roughness',n.m('SUBTRACT',.80,n.m('MULTIPLY',lg,.32)));n.b.inputs['Sheen Weight'].default_value=.22;n.b.inputs['Sheen Roughness'].default_value=.4
    wv=n.t.nodes.new('ShaderNodeTexNoise');wv.inputs['Scale'].default_value=900;n.t.links.new(wv.outputs[0],wv.inputs[0]) if 0 else None;n.bump(wv.outputs[0],.30,.0006);n.bump(n.m('SINE',n.m('MULTIPLY',n.at('arc'),2*math.pi/.0060)),n.m('MULTIPLY',bd,.75),.0014);n.bump(n.m('MULTIPLY',n.m('MAXIMUM',st,sl),-1),.6,.0012)
    # the drawstring
    for a,sg in((2,1),(94,-1)):
        pts=[CP[rows[2][a%96]]]+[CP[rows[k][(a+sg*(k-2)//3)%96]] for k in range(3,9)];nn=np.array([.004,0,0]);fw=[]
        for q_ in pts:_,jj=kd.query(q_);fw.append(q_+Nn[jj]*.0075)
        cu=bpy.data.curves.new('d','CURVE');cu.dimensions='3D';cu.bevel_depth=.0019;cu.bevel_resolution=4;sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(fw)-1)
        for bp,q_ in zip(sp.bezier_points,B(np.array(fw))):bp.co=q_;bp.handle_left_type=bp.handle_right_type='AUTO'
        ob=bpy.data.objects.new('d',cu);s.collection.objects.link(ob);cu.materials.append(sc.mat('cord',hx('E9E9E6'),.8))
# ---- court sneakers: no maker's mark
import sneaker
sr,sp_=z['shoeR'],z['shoe'];SD=sneaker.build(sr,z['shoeT']);A_,o_=SD['A'],SD['o']
def cm_(name,col,ro,sp=.45):return sc.mat(name,hx(col),ro,0,sp)
mu=sc.mat('upper',(.8,.8,.8),.45,0,.5);n=NT(mu);x,y,w=[n.at(k) for k in('px','py','pw')]
WH,BK,RD=hx('EDEBE6'),hx('17181B'),hx('B80F28');g=WH
heelp=n.r(n.m('SUBTRACT',n.m('ADD',.026,n.m('MULTIPLY',n.m('SUBTRACT',y,.035),.42)),x),0.,.0012);tabp=n.m('MULTIPLY',n.r(x,.034,.0328),n.r(y,.0838,.0850));g=n.mix(n.m('MULTIPLY',tabp,1.),g if not isinstance(g,tuple) else n.mix(0.,WH,WH),BK);g=n.mix(n.r(n.at('col'),.4,.6),g,hx('26272B'))
holes=n.t.nodes.new('ShaderNodeTexVoronoi');holes.feature='F1';holes.inputs['Scale'].default_value=118;holes.inputs['Randomness'].default_value=0;cb=n.t.nodes.new('ShaderNodeCombineXYZ');n.t.links.new(x,cb.inputs[0]);n.t.links.new(w,cb.inputs[1]);n.t.links.new(cb.outputs[0],holes.inputs['Vector'])
ho=n.m('MULTIPLY',n.m('MULTIPLY',n.r(holes.outputs[0],.17,.11),n.r(n.at('toe'),.8,1.)),n.m('MULTIPLY',n.r(n.m('ABSOLUTE',w),.026,.024),n.r(x,.285,.280)));g=n.mix(ho,g,hx('6A6966'))
def edge(k):return n.m('MULTIPLY',n.r(n.at(k),.55,.80),n.r(n.at(k),.995,.86))
E1=None
for k in('eye','heel'):E1=edge(k) if E1 is None else n.m('MAXIMUM',E1,edge(k))
sti=n.m('MULTIPLY',E1,n.r(n.m('SINE',n.m('MULTIPLY',n.m('ADD',x,n.m('ADD',y,w)),2*math.pi/.0034)),-.3,.2));pan=n.r(n.at('eye'),.4,.6);g=n.mix(pan,g,hx('CFCBC2'));g=n.mix(n.m('MULTIPLY',sti,.85),g,hx('77756F'));xr=n.m('SUBTRACT',x,n.m('ADD',.138,n.m('MULTIPLY',n.m('SUBTRACT',y,.034),.62)));side_=n.m('MULTIPLY',n.r(y,.032,.034),n.r(n.m('ABSOLUTE',w),.026,.030));s1=n.m('MULTIPLY',n.r(n.m('ABSOLUTE',xr),.0011,.0004),side_)
xt=n.m('SUBTRACT',x,n.m('SUBTRACT',.236,n.m('MULTIPLY',n.m('MULTIPLY',w,w),9.)));s2=n.m('MULTIPLY',n.r(n.m('ABSOLUTE',xt),.0010,.0004),n.r(y,.030,.033));seam_=n.m('MAXIMUM',s1,s2);fox=n.m('MULTIPLY',n.r(n.m('ABSOLUTE',n.m('SUBTRACT',y,.0405)),.0010,.0003),n.r(x,.040,.046));seam_=n.m('MAXIMUM',seam_,fox);g=n.mix(n.m('MULTIPLY',seam_,.62),g,hx('7E7B74'))
vx=n.m('SINE',n.m('MULTIPLY',xr,2*math.pi/.0062));vy=n.m('SINE',n.m('MULTIPLY',y,2*math.pi/.0062));vent=n.m('MULTIPLY',n.m('MULTIPLY',n.r(n.m('MULTIPLY',vx,vy),.62,.76),side_),n.m('MULTIPLY',n.m('MULTIPLY',n.r(xr,-.046,-.043),n.r(xr,-.010,-.013)),n.m('MULTIPLY',n.r(y,.046,.048),n.r(y,.068,.066))));g=n.mix(vent,g,hx('55544F'));n.put('Base Color',g);n.bump(seam_,.7,-.0012)
lea=n.t.nodes.new('ShaderNodeTexVoronoi');lea.inputs['Scale'].default_value=620;n.bump(lea.outputs[0],.22,.0005);n.bump(ho,-.9 if 0 else .9,-.0012);n.bump(n.noise(900,2),n.m('MULTIPLY',n.at('col'),.8),.0010);n.put('Roughness',n.m('ADD',.40,n.m('MULTIPLY',n.at('col'),.45)))
ms_=sc.mat('sole',(.8,.8,.8),.55,0,.4);n=NT(ms_);h=n.at('h');g=n.mix(n.r(h,.215,.235),hx('C9C7C1'),hx('F0EEE9'));g=n.mix(n.m('MULTIPLY',n.r(h,.60,.61),n.r(h,.68,.67)),g,BK);sl=n.m('MULTIPLY',n.r(n.m('ABSOLUTE',n.m('SUBTRACT',h,.80)),.035,.012),n.r(n.m('SINE',n.m('MULTIPLY',n.at('arc'),2*math.pi/.0052)),-.4,.1));g=n.mix(n.m('MULTIPLY',sl,.6),g,hx('8D8C88'));n.put('Base Color',g);trd=n.m('MULTIPLY',n.r(h,.20,.12),n.r(n.m('SINE',n.m('MULTIPLY',n.at('arc'),2*math.pi/.008)),-.2,.2));n.bump(trd,.6,.0015);n.bump(sl,.6,-.0010);n.bump(n.noise(800,2),.12,.0005)
ml=sc.mat('lace',hx('F4F3EF'),.75,0,.2);n=NT(ml);n.bump(n.noise(1500,1),.6,.0008);me_=sc.mat('eyelet',(.55,.55,.57),.3,1)
for sg in(1,-1):
    k=np.where(sr[:,2]*sg>0)[0];a0=sr[k];b0=sp_[k];U_,_,Vt=np.linalg.svd((a0-a0.mean(0)).T@(b0-b0.mean(0)));Rm=Vt.T@np.diag([1,1,np.sign(np.linalg.det(Vt.T@U_.T))])@U_.T
    bend=math.radians(X.get('toe',{}).get('L' if sg>0 else 'R',0))
    def put(v):
        # the sole bends as a curve under the ball of the foot, never at one line
        v=np.array(v,float);xa,xb=.55*SD['LN'],.85*SD['LN'];gx=np.linspace(xa,SD['LN']*1.06,400);w__=np.clip((gx-xa)/(xb-xa),0,1);ga=bend*w__*w__*(3-2*w__);st__=gx[1]-gx[0];gX=xa+np.r_[0,np.cumsum(np.cos(ga[:-1])*st__)];gY=.006+np.r_[0,np.cumsum(np.sin(ga[:-1])*st__)]
        m__=v[:,0]>xa;an=np.interp(v[:,0],gx,ga);h__=v[:,1]-.006;X0,Y0=np.interp(v[:,0],gx,gX),np.interp(v[:,0],gx,gY);v[:,0]=np.where(m__,X0-h__*np.sin(an),v[:,0]);v[:,1]=np.where(m__,Y0+h__*np.cos(an),v[:,1])
        q=v@A_+o_;q=q*np.array([1,1,sg]);return (q-a0.mean(0))@Rm.T+b0.mean(0)
    fl_=lambda f:f if sg>0 else f[:,::-1]
    U=SD['upper'];ob=sc.mesh('up',B(put(U['V'])),fl_(U['F']),mu)
    for q in('mud','eye','heel','tab','col','band','tong','toe','px','py','pw'):attr(ob,q,U[q])
    S_=SD['sole'];ob=sc.mesh('so',B(put(S_['V'])),fl_(S_['F']),ms_);attr(ob,'h',S_['h']);attr(ob,'arc',S_['arc'])
    for ln in SD['laces']:
        cu=bpy.data.curves.new('l','CURVE');cu.dimensions='3D';cu.bevel_depth=.0021;cu.bevel_resolution=3;sp=cu.splines.new('NURBS');sp.points.add(len(ln)-1);q=B(put(ln))
        for i_,w_ in enumerate(q):sp.points[i_].co=(*w_,1)
        sp.use_endpoint_u=True;ob=bpy.data.objects.new('l',cu);s.collection.objects.link(ob);cu.materials.append(ml)
    for e_ in SD['eyelets']:
        bpy.ops.mesh.primitive_torus_add(major_radius=.0030,minor_radius=.0008,location=tuple(B(put(np.array([e_])))[0]));ob=bpy.context.object;ob.data.materials.append(me_);nv_=B((np.array([0,1,.55*np.sign(e_[2]-SD['eyelets'][:,2].mean())])@A_*np.array([1,1,sg]))@Rm.T);ob.rotation_euler=Vector(nv_).to_track_quat('Z','Y').to_euler()
# ---- equipment
MT={2:sc.mat('iron',hx('32353B'),.55,0),3:sc.mat('pad',hx('2B2E34'),.55,0,.5),4:sc.mat('steel',(.50,.51,.53),.40,1),5:sc.mat('w',(.6,.6,.62),.8),6:sc.mat('mt',(.1,.1,.11),.8),7:sc.mat('ln',hx('C8102E'),.4)}
n=NT(MT[3]);n.bump(n.noise(330,3),.35,.0010);n=NT(MT[2]);n.bump(n.noise(500,2),.18,.0006)
import re
src=open('art.py').read();a=src.index("def basis(a,b,c):");b=src.index("# ---- floor, light and the camera");import bmesh;exec(src[a:b])
for q in sol:
    o=solid(q)
    if q.get('tag')=='dumbbell' and q['k']==4:   # the weight's face carries the mark
        pass
bpy.ops.mesh.primitive_plane_add(size=60);fl=bpy.context.object;fl.data.materials.append(sc.mat('floor',(.8,.8,.82),.6));fl.is_shadow_catcher=True
# ---- camera: the whole body with even air round it
yaw=math.radians(float(os.environ.get('YAW',cam['yaw'])));pit=math.radians(cam['pitch']);dr=np.array([math.cos(pit)*math.cos(yaw),math.sin(pit),math.cos(pit)*math.sin(yaw)]);rt=np.cross(-dr,[0,1,0]);rt/=np.linalg.norm(rt);up_=np.cross(rt,-dr)
fov=24;tn=math.tan(math.radians(fov/2));pt=[P[::40],z['shoe']]
for q in sol:
    for k in('a','b'):
        if k in q and q.get('tag') in('dumbbell','barbell'):pt.append(np.array(q[k])[None]+np.array([[0,.08,0],[0,-.08,0],[0,0,.08],[0,0,-.08]]))
    if q.get('tag') in('step','base'):pt.append(np.array(q['c0'])[None])
pt=np.vstack(pt);D=3.
for _ in range(12):
    tg=np.zeros(3) if _==0 else tg;loc=tg+dr*D;v=pt-loc;dz=-(v@dr);u=(v@rt)/dz/tn;w_=(v@up_)/dz/tn;D*=max(u.max()-u.min(),w_.max()-w_.min())/2/X.get('fill',.86) if _>0 else 1;tg=tg+rt*(u.max()+u.min())/2*D*tn*.9+up_*(w_.max()+w_.min())/2*D*tn*.9
loc=tg+dr*D
if 'ZOOM' in os.environ:
    q=[float(k) for k in os.environ['ZOOM'].split(',')];tg=np.array(q[:3]);loc=tg+dr*q[3]
sc.camera(tuple(B(loc)),tuple(B(tg)),fov)
def L(side,h,back,size,p,col=(1,1,1),body_only=False):
    q=tg+rt*side+np.array([0,h,0])+np.array([dr[0],0,dr[2]])*back;o=sc.area(tuple(B(q)),tuple(B(tg)),size,p,col)
    if body_only:
        o.light_linking.receiver_collection=RIM
        for cc_ in RIM.collection_objects:cc_.light_linking.link_state='EXCLUDE'
RIM=bpy.data.collections.new('rim');RIM.objects.link(fl);sc.world((.93,.95,1),.30)
L(*X.get('key',(-1.7,2.7,1.6)),1.7,125,(1,.975,.95));L(2.4,1.1,1.6,1.6,17,(.90,.94,1));L(1.7,2.2,-2.0,.9,80,(1,1,1),True);L(-2.0,1.6,-1.9,.9,45,(.93,.96,1),True)
if 'SKEL' in os.environ:   # only the bones of the rig, where they sit in this pose
    sys.path[:0]=['../mhr'];import body as mb
    st_,_=mb.skel(np.array(X['frames'][0]['th']));jp_=st_[:,[2,1,0]]/100;ix_={k:i for i,k in enumerate(mb.JN)}
    for o_ in list(s.objects):
        if o_.type in('MESH','CURVES','CURVE') and o_!=fl:o_.hide_render=True
    bm_=sc.mat('bone',hx('F2F0EA'),.5);jm_=sc.mat('joint',hx('C8102E'),.4)
    CH_=[['root','c_spine0','c_spine1','c_spine2','c_spine3','c_neck','c_head']]
    for q_ in 'lr':
        CH_+=[['c_spine3',q_+'_clavicle',q_+'_uparm',q_+'_lowarm',q_+'_wrist'],['root',q_+'_upleg',q_+'_lowleg',q_+'_foot',q_+'_transversetarsal',q_+'_ball']]+[[q_+'_wrist']+['%s_%s%d'%(q_,f_,i_) for i_ in(1,2,3)]+['%s_%s_null'%(q_,f_)] for f_ in('thumb','index','middle','ring','pinky')]
    for ch_ in CH_:
        ch_=[k for k in ch_ if k in ix_]
        for a_,b_ in zip(ch_[:-1],ch_[1:]):
            A_,C_=jp_[ix_[a_]],jp_[ix_[b_]];L_=np.linalg.norm(C_-A_)
            if L_<.004:continue
            r_=.0035 if any(k in b_ for k in('thumb','index','middle','ring','pinky')) else .011
            bpy.ops.mesh.primitive_cone_add(vertices=20,radius1=r_*1.25,radius2=r_*.7,depth=L_,location=tuple(B((A_+C_)/2)));o_=bpy.context.object;o_.rotation_euler=Vector(B(C_-A_)).to_track_quat('Z','Y').to_euler();o_.data.materials.append(bm_)
            bpy.ops.mesh.primitive_uv_sphere_add(radius=r_*1.5,location=tuple(B(C_)));bpy.context.object.data.materials.append(jm_)
p=os.path.abspath('%s/%s.png'%(OUT,N));os.makedirs(OUT,exist_ok=True)
from PIL import Image as I_
from scipy.ndimage import gaussian_filter as gf
lowest=min(float(np.array([B(np.zeros((1,3)))]).min()),0);print('sole lowest mm',round(min((o.matrix_world@v.co).z for o in s.objects if o.name.startswith('so') and o.type=='MESH' and 'h' in o.data.attributes for v in o.data.vertices)*1000,1))
# two passes: the man and his gear, cut clean; then the shadow he throws
fl.hide_render=True;sc.shot(p);fg=np.asarray(I_.open(p).convert('RGBA')).astype(float)/255
fl.hide_render=False;s.cycles.samples=max(8,SP//2);s.render.resolution_percentage=50;q=p[:-4]+'_s.png';sc.shot(q);sh_=np.asarray(I_.open(q).convert('RGBA')).astype(float)/255;os.remove(q)
fs=np.asarray(I_.fromarray((fg[...,3]*255).astype('u1')).resize(sh_.shape[1::-1],I_.LANCZOS)).astype(float)/255;ok=(fs<.02).astype(float);al=sh_[...,3]*ok
def fill(k):return gf(al,k)/np.maximum(gf(ok,k),1e-3)
S_=np.where(ok>0,fill(1.2),fill(6));S_=np.minimum(1,gf(S_,.8)*(1+2.4*gf(fs,3.6)));H_,W_=S_.shape;yy,xx=np.mgrid[0:H_,0:W_];cols=np.where((fs>.5).any(0))[0];S_=S_*np.clip(1-np.maximum(np.maximum(cols[0]-xx,xx-cols[-1]),0)/(W_*.18),0,1)*np.clip(np.minimum(np.minimum(xx,W_-1-xx),H_-1-yy)/(W_*.05),0,1)*.50
S_=np.asarray(I_.fromarray((np.clip(S_,0,1)*255).astype('u1')).resize((SZ,SZ),I_.BICUBIC)).astype(float)/255
a_=fg[...,3];oa=a_+S_*(1-a_);rgb=(fg[...,:3]*a_[...,None]+np.array([.07,.08,.11])*(S_*(1-a_))[...,None])/np.maximum(oa,1e-4)[...,None]
# brought to size on premultiplied light with a filter that never undershoots: no pale ring round the figure
dn=lambda ch:np.asarray(I_.fromarray(ch.astype('f'),'F').resize((OUTSZ,OUTSZ),I_.HAMMING));A2_=dn(oa);C2_=np.dstack([dn(rgb[...,k]*oa) for k in range(3)])/np.maximum(A2_,1e-4)[...,None]
I_.fromarray((np.clip(np.dstack([C2_,A2_]),0,1)*255+.5).astype('u1'),'RGBA').save(p);print('done',round(time.time()-t0,1))
