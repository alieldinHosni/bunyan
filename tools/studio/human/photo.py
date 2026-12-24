import sys,os,json,math,time
import numpy as np,bpy,scene as sc,hand
from scipy.spatial import cKDTree
from mathutils import Matrix,Vector
"""One finished exercise picture. photo.py NAME SIZE SAMPLES OUT"""
N,SZ,SP,OUT=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4];t0=time.time()
z=np.load('dump/%s.npz'%N);c=np.load('dump/%s_cloth.npz'%N) if os.path.exists('dump/%s_cloth.npz'%N) else None;m=np.load('mus.npz');X=json.load(open('js/%s.json'%N));sol=json.loads(str(z['solids']));cam=X['cam'];V0,P,F=z['V0'],z['P'],z['F']
B=lambda a:np.stack([np.asarray(a)[...,0],-np.asarray(a)[...,2],np.asarray(a)[...,1]],-1);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
OUTSZ=SZ;SZ=int(SZ*1.5);s=sc.reset(SZ,SZ,SP);s.render.film_transparent=True;s.view_settings.view_transform,s.view_settings.look=('Standard','None') if 'PAPER' in os.environ else ('AgX','AgX - Medium High Contrast');s.render.image_settings.file_format='PNG';s.cycles.max_bounces=5;s.cycles.use_adaptive_sampling=False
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
DU=np.zeros((len(P),3));DW=np.zeros(len(P))
for t,v in hl.items():
    if t=='abs':
        Ab_=np.where((V0[:,0]>-.01)&(abs(V0[:,2])<.09)&(V0[:,1]>1.0)&(V0[:,1]<1.40)&(z['armw']<.05),1.,0.)
        y,zz=V0[:,1],abs(V0[:,2]);seg=np.min([abs(y-(q-.12*zz)) for q in(1.280,1.210,1.128)],0);f=np.minimum.reduce([.5+(.064+.012*ss(1.05,1.25,y)-.010*ss(1.30,1.37,y)+.009*ss(.002,.026,seg)-zz)/.045,.5+(y-1.035)/.02,.5+(1.372-.55*np.clip(zz-.02,0,1)-y)/.02]);f=np.where(V0[:,0]>-.01,np.clip(f,0,1),0);f1=np.maximum(f1,f);seg=np.min([abs(y-(q-.12*zz)) for q in(1.280,1.210,1.128)],0);cut=np.maximum(cut,(f>.5)*np.maximum(ss(.0062,.0015,seg)*ss(.004,.012,zz),ss(.0050,.0015,zz)));continue
    if t not in TAG or t=='glutes':continue   # under the shorts: never drawn
    a=Fd[:,pick(t)].sum(1)
    if t=='quads':a=a+.9*Fd[:,[i for i,k in enumerate(pc) if 'iliotibial' in k]].sum(1)*ss(.60,.69,V0[:,1])*(V0[:,0]>-.075)*(V0[:,1]<.90)   # the outer head lies right under this thin sheet
    if t in('frontdelt','sidedelt','reardelt'):
        _JD=json.loads(str(z['joints']));a=np.zeros(len(P))
        for s_,g_ in(('.L',1),('.R',-1)):
            j_,e_=np.array(_JD['upperarm01'+s_][0]),np.array(_JD['lowerarm01'+s_][0]);d_=(e_-j_)/np.linalg.norm(e_-j_);t_=(V0-j_)@d_;l_=np.array([0,1,0])-d_*d_[1];l_/=np.linalg.norm(l_);w_=np.cross(l_,d_);w_*=np.sign(w_[0]);r_=V0-j_;an_=np.degrees(np.arctan2(r_@w_,r_@l_));wd_=np.interp(t_,[-.07,-.02,.03,.07,.105,.132,.156],[92,106,98,78,52,28,6])
            lo_,hi_=dict(frontdelt=(16,180),sidedelt=(-36,16),reardelt=(-180,-36))[t];b_=ss(-13,13,wd_-abs(an_))*ss(-.080,-.062,t_)*ss(.160,.148,t_)*ss(lo_-3,lo_+3,an_)*ss(hi_+3,hi_-3,an_)*(V0[:,2]*g_>.10)*(1-ss(.0,.4,z['hw']));a=np.maximum(a,b_);m_=(V0[:,2]*g_>.10)&(t_>-.09)&(t_<.21)&(abs(an_)<150);DU[m_]=np.c_[t_[m_]*.055,(an_/np.maximum(wd_,14))[m_]*.062+g_*.3,0*t_[m_]];DW=np.maximum(DW,b_)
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
f2=np.maximum(f2,calf_) if 'calves' in hl else f2;_dn={'frontdelt','sidedelt','reardelt'};f1=close(f1) if not _dn&set(hl) else sm(f1,3);f2=close(f2)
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
ch_=((V0[:,1]>1.315)&(V0[:,1]<1.462)&(V0[:,0]>.03)&(abs(V0[:,2])>.035)&(abs(V0[:,2])<.165)&(z['armw']<.05)).astype(float);ch_=sm(ch_,12)*.97
ba_=((V0[:,1]>1.375)&(V0[:,1]<1.465)&(abs(V0[:,2])>.205)).astype(float)*.9;al_=((V0[:,1]>1.13)&(V0[:,1]<1.33)&(V0[:,0]>.03)&(abs(V0[:,2])<.013)).astype(float)*.75
sc_=((V0[:,0]<-.03)&(V0[:,1]>1.27)&(V0[:,1]<1.41)&(abs(V0[:,2])<.175)&(abs(V0[:,2])>.03)&(z['armw']<.05)).astype(float)*.75
for w_,k_ in((ch_,60),(ba_,50),(al_,16),(sc_,45),(eb_*np.clip((1.0-sm(sq,8))/.10,0,1),75)):w_=np.clip(sm(w_,6),0,1)[:,None];P=P*(1-w_)+sm(P,k_)*w_
Nn=nrm(P,F);Nn*=np.sign((nrm(V0,F)*(V0-V0.mean(0))).sum());cv=np.clip(sm(((sm(P,14)-P)*Nn).sum(1),2)*260,0,1) ;cv=cv*(1-.55*np.exp(-(V0[:,2]/.022)**2)*(1-z['hw']))  # the hollows between forms
J=json.loads(str(z['joints']));armw=z['armw'];foot=(V0[:,1]<.098);HC,_=hand.coords(V0,J,armw);P=P+Nn*sm(HC['rel'],2)[:,None]
PAPR='PAPER' in os.environ;INK='PHOTO' not in os.environ   # the drawn anatomical look; PHOTO=1 is the old skin
if INK:
    bod_=(1-np.clip(z['hw']*2.5,0,1))*(1-np.clip(sm(foot.astype(float),4),0,1))*(1-hnd)*ss(.25,.29,V0[:,1])
    y_,zz_=V0[:,1],abs(V0[:,2]);rl_=.0655+.010*ss(1.05,1.25,y_)-.010*ss(1.30,1.37,y_);trunk=(V0[:,0]>-.01)&(armw<.05)&(y_>1.0)&(y_<1.375)
    rect=sm(np.where(trunk,ss(rl_+.004,rl_-.004,zz_)*ss(1.372,1.362,y_+.55*np.clip(zz_-.02,0,1)),0.),1)
    lnA=np.zeros(len(P))
    for q_,o_ in((1.283,.0),(1.207,.0),(1.140,.0)):lnA=np.maximum(lnA,np.exp(-((y_-(q_-.10*zz_+.004*np.sign(V0[:,2])))/.0042)**2)*ss(.003,.010,zz_))
    lnA=np.maximum(lnA,np.exp(-(zz_/.0042)**2)*ss(1.02,1.10,y_))*rect;lnE=np.where(trunk,np.exp(-((zz_-rl_)/.0042)**2)*ss(1.05,1.10,y_)*ss(1.35,1.31,y_),0)
    Fs=sm(Fd.astype('f4'),5);idm=np.argmax(Fs,1);_dl=[i for i,k in enumerate(pc) if 'deltoid' in k.lower() or 'Acromial part of' in k or 'Spinal part of' in k];idm=np.where(np.isin(idm,_dl),_dl[0],idm);_oth=np.setdiff1d(np.arange(len(pc)),_dl);_F2=sm(Fd[:,_oth].astype('f4'),5);_nx=_oth[np.argmax(_F2,1)];_all=np.zeros(len(P))
    for g_,s_ in((1,'.L'),(-1,'.R')):
        j_,e_=np.array(J['upperarm01'+s_][0]),np.array(J['lowerarm01'+s_][0]);d_=(e_-j_)/np.linalg.norm(e_-j_);t_=(V0-j_)@d_;l_=np.array([0,1,0])-d_*d_[1];l_/=np.linalg.norm(l_);w_=np.cross(l_,d_);w_*=np.sign(w_[0]);r_=V0-j_;an_=np.degrees(np.arctan2(r_@w_,r_@l_));_all=np.maximum(_all,((np.interp(t_,[-.07,-.02,.03,.07,.105,.132,.156],[92,106,98,78,52,28,6])>abs(an_))&(t_>-.07)&(t_<.156)&(V0[:,2]*g_>.10)).astype(float))
    idm=np.where(_all>.5,_dl[0],np.where(idm==_dl[0],_nx,idm));Fs.sort(1);dif=(idm[E_[:,0]]!=idm[E_[:,1]]).astype(float);edg=np.clip(np.bincount(E_[:,0],dif,len(P)),0,1)*ss(.12,.30,Fs[:,-2]);edg=edg*(1-(V0[:,0]<0)*(armw<.05)*np.maximum(ss(.022,.012,zz_),ss(.058,.044,zz_)*ss(1.17,1.20,y_)*ss(1.335,1.305,y_)));edg=np.clip(sm(edg,1)*1.35,0,1);edw=np.clip(sm(edg,7)*1.5,0,1)
    fl_=ss(.006,.014,zz_-rl_)*(armw<.05)*ss(-.055,-.010,V0[:,0])*(y_>1.10)*(y_<1.335);lnR=np.zeros(len(P))
    for k_,q_ in enumerate((1.300,1.268,1.235,1.200,1.163)):
        u_=V0[:,0]-.045;lnR=np.maximum(lnR,np.exp(-((y_-(q_-.50*u_-3.2*u_**2))/.0042)**2)*(1-.12*k_))
    lnR*=fl_
    lnM=np.maximum(edg*(1-rect),lnR*.85);edw=np.maximum(edw,np.clip(sm(lnR,4)*1.6,0,1))*(1-np.where(trunk&(zz_<rl_+.012),1.,0.));lines=np.clip(np.maximum.reduce([lnM,.0*lnA,.0*lnE]),0,1)*bod_;white=np.clip(np.maximum(lnA,lnE),0,1)*bod_;shade=np.clip(np.clip(sm(np.maximum(lnA,lnE),5)*2.2,0,1)+.8*np.clip(sm(edg*(1-rect),9)*2.0,0,1),0,1)*bod_;deep=np.maximum(lines,white)
    belly=np.clip(sm(((1-edw)*(1-rect)+rect*(1-np.clip(sm(lnA,5)*2.6,0,1)))*bod_,4),0,1)
    _jm=cKDTree(V0).query(V0*[1,1,-1])[1];belly,deep,lines,shade,white=[.5*(q_+q_[_jm]) for q_ in(belly,deep,lines,shade,white)]
    _Jf=np.array(J['lowerarm01.L'][0]);_wf=np.array(J['wrist.L'][0]);_uf=(_wf-_Jf)/np.linalg.norm(_wf-_Jf);_tf=(np.c_[V0[:,:2],abs(V0[:,2])]-_Jf)@_uf;fa_=np.clip(sm((armw>.5)*ss(-.02,.02,_tf)*ss(.20,.12,_tf),5),0,1);fl2=np.clip(sm(((armw<.05)&(V0[:,1]<.70)).astype(float)*.75+((V0[:,0]<-.02)&(armw<.05)&(V0[:,1]>1.10)&(V0[:,1]<1.50)).astype(float)*.55,5),0,1);fa_=np.maximum(fa_,fl2)
    P=P+Nn*(((sm(belly,7)-.5)*(1-fa_)+(sm(belly,2)-.5)*1.25*fa_)*bod_*.0062-(sm(deep,5)*(1-fa_)+sm(deep,2)*1.2*fa_)*.0016)[:,None];Nn=nrm(P,F);Nn*=np.sign((nrm(V0,F)*(V0-V0.mean(0))).sum())
hidden=np.zeros(len(P),bool)
if c is not None:   # skin under the cloth is not drawn
    ytop=1.05;d,j=cKDTree(c['P']).query(P);_fr=np.clip((V0[:,0]+.10)/.22,0,1);inside=(V0[:,1]<1.098-.053*_fr)&(V0[:,1]>.60)&(armw<.05)&(d<.05);hemy=c['V'][c['legL'][-1]][:,1].mean();hidden=inside&(V0[:,1]>hemy+.045)
sock=ss(.262,.258,V0[:,1]);cuff=ss(.2305,.2325,V0[:,1])*ss(.263,.261,V0[:,1]);P=P+Nn*(sm(sock,2)*.0024+cuff*.0014)[:,None];bf=F[~(hidden|foot)[F].any(1)];bo=sc.mesh('skin',B(P),bf,None);sk=sc.mat('skin',(.4,.4,.4),.45,0,.45);bo.data.materials.append(sk)
sock=ss(.262,.258,V0[:,1])
amp=np.ones(len(P))
if X.get('upper'):amp=.86+.14*sm(np.clip(Fd[:,[i for i,k in enumerate(pc) if 'Clavicular part' in k and 'pectoralis' in k]].sum(1),0,1),10)
_h=z['hw'];ga_=lambda c,r_:np.exp(-((V0[:,0]-c[0])**2+(V0[:,1]-c[1])**2+(abs(V0[:,2])-c[2])**2)/r_**2);_e=z['eyeR'][z['eyeR'][:,2]>0].mean(0);warm=np.clip(ga_((_e[0]+.030,_e[1]-.038,0),.018)+.75*ga_((_e[0]-.004,_e[1]-.034,_e[2]+.012),.021)+.8*ga_((_e[0]-.105,_e[1]-.012,.080),.024),0,1)*_h;orb=np.clip(np.exp(-(np.linalg.norm(np.c_[V0[:,0]-_e[0]-.008,(V0[:,1]-_e[1]+.004)*1.3,abs(V0[:,2])-_e[2]],axis=1)/.017)**2),0,1)*_h
_ft=(V0[:,0]>.02)&(armw<.2);for_n=np.where(_ft,np.hypot(V0[:,1]-1.349,abs(V0[:,2])-.114),9.)*1000;for_v=np.where(_ft,np.hypot((V0[:,1]-1.112)*.8,V0[:,2]*1.25),9.)*1000
_lz=V0[:,1]<.32;_sg=np.sign(V0[:,2]);_lc=np.array([[V0[_lz&(_sg>0)&(abs(V0[:,1]-q)<.006)][:,k_].mean() for k_ in(0,2)] for q in np.linspace(.09,.29,21)]);_ly=np.linspace(.09,.29,21);_cx=np.polyval(np.polyfit(_ly[4:],_lc[4:,0],1),V0[:,1]);_cz=np.polyval(np.polyfit(_ly[4:],_lc[4:,1],1),V0[:,1]);sth=np.arctan2(abs(V0[:,2])-_cz,V0[:,0]-_cx+0)*1.;sth=np.where(_lz,np.arctan2(-(V0[:,0]-_cx)*0+(abs(V0[:,2])-_cz),(V0[:,0]-_cx)),0)
LIP=np.load('face_%s.npz'%os.environ.get('FACE','H'))['lip'].astype(float);LIP=np.clip(sm(LIP,2),0,1);_lp=LIP>.62;_ly=V0[_lp][:,1].max();_lx=V0[_lp][:,0].max();_mw=np.abs(V0[_lp][:,2]).max()
mou_=np.clip(sm(((V0[:,1]>_ly-.0060-.010*(np.abs(V0[:,2])>_mw+.001))&(V0[:,1]<_ly+.0120-.22*np.abs(V0[:,2]))&(np.abs(V0[:,2])<_mw+.010)&(V0[:,0]>_lx-.040)&(LIP<.74)).astype(float),16),0,1)
sth=np.abs(sth)
for k,v in dict(ink=(lines if INK else 0*sth),wht=(white if INK else 0*sth),shd=(shade if INK else 0*sth),tnn=(np.clip(sm(m['ten'].astype(float),6),0,1)*(bod_) if INK else 0*sth),bodm=(bod_ if INK else 0*sth),mou=mou_,hwa=np.clip(sm(z['hw'],25),0,1),sth=sth,nip=np.minimum(for_n,99),nav=np.minimum(for_v,99),htip=HC['tip'],hlat=HC['lat']/HC['nw'],hdor=HC['dor'],hdip=HC['dip'],hpip=HC['pip'],hfin=HC['fin'],warm=warm,orb=orb,fade=fade,alld=alld,amp=amp,f1=f1,f2=f2,cut=cut,core=core,ten=m['ten'],cv=cv,hair=z['hair'],beard=z['beard'],brow=z['brow'],lips=LIP,sock=sock,sy=V0[:,1]).items():attr(bo,k,sm(np.asarray(v,float),5) if k=='sock' else v)
NAT_=not INK;_ul=sm(m['uvw'].astype(float),46)*np.array([.010,1,1]);_ul[DW>.02]=DU[DW>.02];attr(bo,'uvl',_ul,'FLOAT_VECTOR');attr(bo,'uvw',sm(m['uvw'].astype(float),30)*np.array([.040,1,1]),'FLOAT_VECTOR');attr(bo,'rest',B(V0),'FLOAT_VECTOR')
NAT='GREY' not in os.environ;n=NT(sk);R=n.at('rest','Vector')
A1,A2=((hx('B58262'),hx('CFA083')) if NAT else (hx('8E8D8D'),hx('B4B2B1')));base=n.mix(n.r(n.noise(5,5,R),.30,.72),A1,A2)
base=n.mix(n.m('MULTIPLY',n.r(n.noise(55,3,R),.52,.74),.17),base,hx('A86A52') if NAT else hx('7A7877'))           # blood under the skin
base=n.mix(n.m('MULTIPLY',n.r(n.noise(420,2,R),.58,.70),.11),base,hx('8A5A42') if NAT else hx('6A6867'))            # freckle and pore
base=n.mix(n.m('MULTIPLY',n.at('cv'),.0 if INK else .36),base,hx('74402C') if NAT else hx('454444'));base=n.mix(n.m('MULTIPLY',n.at('warm'),.40),base,hx('B0604A'));base=n.mix(n.m('MULTIPLY',n.at('orb'),.30),base,hx('7E5240'));base=n.mix(n.m('MULTIPLY',n.r(n.at('lips'),.52,.86),.25),base,hx('8E4A40') if NAT else hx('5F5A5A'))
# muscle: fibres along their own run, deep at the edges, lit at the belly, pale where it turns to tendon
uv=n.at('uvw','Vector');uv=uv if NAT_ else n.at('uvl','Vector');fb=n.m('ADD',n.m('MULTIPLY',n.r(n.noise(520,1,uv),.40,.60),.55),n.m('MULTIPLY',n.r(n.noise(210,1,uv),.38,.62),.45))
lo,md,hi=hx('8E0F20'),hx('C8152F'),hx('EE3F48');red=n.mix(n.m('MULTIPLY',fb,.46),md,hi);red=n.mix(n.m('MULTIPLY',n.m('SUBTRACT',1,fb),.30),red,lo);red=n.mix(n.m('MULTIPLY',n.at('cv'),.34),red,hx('5A0814'))
fib2=n.mix(n.m('MULTIPLY',n.m('SUBTRACT',1,fb),.75),red,hx('7A1420'));two=n.mix(.42,fib2,base);on1=n.r(n.at('f1'),.36,.64);on2=n.r(n.at('f2'),.36,.64)
base=n.mix(n.m('MULTIPLY',n.at('alld'),.24),base,hx('6E3E2A'));fd_=n.at('fade');col=n.mix(n.m('MULTIPLY',on2,fd_),base,two);col=n.mix(n.m('MULTIPLY',n.m('MULTIPLY',on1,n.at('amp')),fd_),col,red);col=n.mix(n.m('MULTIPLY',n.at('cut'),n.m('MULTIPLY',n.m('MAXIMUM',on1,n.m('MULTIPLY',on2,.6)),.60 if 'abs' in hl else .85)),col,hx('4A0510'))
rim=n.m('MULTIPLY',n.r(n.at('f1'),.40,.485),n.r(n.at('f1'),.56,.50));col=n.mix(n.m('MULTIPLY',rim,.0),col,hx('5A2018'))
HAIR=hx('14100E');col=n.mix(n.m('MULTIPLY',n.at('hwa'),.30),col,hx('9C6A4C'));col=n.mix(n.m('MULTIPLY',n.r(n.at('lips'),.50,.84),.62),col,hx('8F4A40'));col=n.mix(n.m('MULTIPLY',n.at('brow'),.34),col,hx('3A2419'));col=n.mix(n.m('MAXIMUM',n.m('MULTIPLY',n.at('beard'),.66),n.m('MULTIPLY',n.at('mou'),.50)),col,hx('1E1511'));col=n.mix(n.m('MULTIPLY',n.r(n.at('hair'),.45,1.0),.93),col,HAIR)
sk_=n.r(n.at('sy'),.2606,.2598);rib=n.m('COSINE',n.m('MULTIPLY',n.at('sth'),54.));col=n.mix(sk_,col,hx('F1F1EF'));cl_=n.m('MULTIPLY',n.r(n.m('ABSOLUTE',n.m('SUBTRACT',n.at('sy'),.2312)),.0016,.0004),sk_);col=n.mix(n.m('MULTIPLY',cl_,.45),col,hx('77787C'));ce=n.m('MULTIPLY',n.r(n.m('ABSOLUTE',n.m('SUBTRACT',n.at('sy'),.2612)),.0012,.0002),.30);col=n.mix(ce,col,hx('6E4A38'));are=n.r(n.at('nip'),12.5,8.5);col=n.mix(n.m('MULTIPLY',are,.62),col,hx('8A4E40'));col=n.mix(n.m('MULTIPLY',n.r(n.at('nip'),4.6,3.2),.35),col,hx('6E382E'));col=n.mix(n.m('MULTIPLY',n.r(n.at('nav'),6.5,1.5),.75),col,hx('4A281C'))
if INK and not PAPR:   # his own skin, drawn with the structure of an anatomy plate: every muscle parted, fibres faint, the working muscle in colour
    sk1=n.mix(n.m('MULTIPLY',n.at('tnn'),.30),base,hx('DDB596'));fbk=n.m('MULTIPLY',n.m('SUBTRACT',1,fb),n.at('bodm'));von=n.m('MAXIMUM',on1,on2)
    wk=n.mix(n.m('MULTIPLY',fbk,.46),hx('E23C20'),hx('9C2212'));wk2=n.mix(n.m('MULTIPLY',fbk,.5),hx('E08A66'),hx('B45A3C'));sk1=n.mix(on2,sk1,wk2);sk1=n.mix(on1,sk1,wk);dk_=n.mix(on1,hx('6E3B27'),hx('5E1006'))
    sk1=n.mix(n.m('MULTIPLY',n.m('MULTIPLY',n.at('shd'),von),.26),sk1,dk_);sk1=n.mix(n.m('MULTIPLY',n.m('MULTIPLY',n.at('ink'),von),.26),sk1,n.mix(on1,hx('57301F'),hx('4A0C04')));sk1=sk1
    sk1=n.mix(n.m('MULTIPLY',n.at('hwa'),.16),sk1,hx('A87353'));sk1=n.mix(n.m('MULTIPLY',n.r(n.at('lips'),.45,.85),.55),sk1,hx('A8564C'));sk1=n.mix(n.m('MULTIPLY',n.m('MULTIPLY',n.at('beard'),n.r(n.at('lips'),.30,.05)),.88),sk1,hx('15110F'));sk1=n.mix(n.m('MULTIPLY',n.at('brow'),.62),sk1,hx('3A2419'));sk1=n.mix(n.m('MULTIPLY',n.r(n.at('hair'),.35,.95),.94),sk1,hx('15110F'))
    sk1=n.mix(n.m('MULTIPLY',n.m('SUBTRACT',1,n.m('MAXIMUM',on1,n.m('MAXIMUM',n.at('hair'),n.at('beard')))),.20),sk1,hx('C98B58'));are=n.r(n.at('nip'),11.,8.);sk1=n.mix(n.m('MULTIPLY',are,.45),sk1,hx('8A4E40'));sk1=n.mix(n.m('MULTIPLY',n.r(n.at('nav'),6.5,1.5),.7),sk1,hx('4A281C'))
    col=n.mix(sk_,sk1,hx('F1F1EF'));col=n.mix(n.m('MULTIPLY',cl_,.45),col,hx('77787C'))
if INK and PAPR:   # paper and pencil: light grey flesh, fibres drawn along their run, tendon left white, the working muscle in colour
    g1=n.mix(n.at('tnn'),hx('E4E5E6'),hx('FAFAFA'));fbk=n.m('MULTIPLY',n.m('MULTIPLY',n.m('SUBTRACT',1,fb),n.at('bodm')),n.m('SUBTRACT',1,n.m('MULTIPLY',n.at('tnn'),.7)));g1=n.mix(n.m('MULTIPLY',fbk,.30),g1,hx('8E9094'))
    wk=n.mix(n.m('MULTIPLY',fbk,.55),hx('F4692F'),hx('B5310F'));wk2=n.mix(n.m('MULTIPLY',fbk,.5),hx('F7B79A'),hx('D98560'));g1=n.mix(on2,g1,wk2);g1=n.mix(on1,g1,wk)
    dk_=n.mix(on1,hx('55575B'),hx('7E1E08'));g1=n.mix(n.m('MULTIPLY',n.at('shd'),.42),g1,dk_);g1=n.mix(n.m('MULTIPLY',n.at('cv'),.30),g1,dk_)
    g1=n.mix(n.m('MULTIPLY',n.at('ink'),.66),g1,n.mix(on1,hx('3A3C40'),hx('6A1606')));g1=n.mix(n.m('MULTIPLY',n.at('wht'),.92),g1,hx('F6F6F6'))
    lw=n.t.nodes.new('ShaderNodeLayerWeight');lw.inputs['Blend'].default_value=.5;rimk=n.r(lw.outputs['Facing'],.45,.98);g1=n.mix(n.m('MULTIPLY',rimk,.72),g1,n.mix(on1,hx('3E4044'),hx('8A2408')))
    g1=n.mix(n.m('MULTIPLY',n.r(n.at('lips'),.55,.95),.0),g1,hx('7E7F83'));g1=n.mix(n.m('MULTIPLY',n.at('orb'),.35),g1,hx('6A6B70'));g1=n.mix(n.m('MULTIPLY',n.at('brow'),.55),g1,hx('2A2B2E'));g1=n.mix(n.m('MULTIPLY',n.r(n.at('hair'),.35,.9),.95),g1,hx('17181A'))
    col=n.mix(sk_,g1,hx('F1F1EF'));col=n.mix(n.m('MULTIPLY',cl_,.45),col,hx('77787C'))
# hands: nails in their folds, creases over the joints, colour in the knuckles and the ends of the fingers
M_=n.m;ht,hl_,hd,hf=n.at('htip'),n.at('hlat'),n.at('hdor'),n.at('hfin');tt=M_('ABSOLUTE',M_('SUBTRACT',M_('DIVIDE',M_('SUBTRACT',ht,1.0),7.0),1));ee=M_('ADD',M_('POWER',M_('ABSOLUTE',hl_),3.2),M_('POWER',tt,3.6))
back=M_('MULTIPLY',n.r(hd,.02,.22),hf);plate=M_('MULTIPLY',n.r(ee,1.02,.90),back);fold=M_('MULTIPLY',M_('MULTIPLY',M_('MULTIPLY',n.r(ee,.88,1.05),n.r(ee,1.55,1.12)),n.r(ht,1.6,3.2)),back)
wob=M_('MULTIPLY',M_('SUBTRACT',n.noise(260,2,R),.5),3.4)
def crease(v,c_,w_):return n.r(M_('ABSOLUTE',M_('SUBTRACT',M_('ADD',v,wob),c_)),w_,w_*.15)
pi_,di_=n.at('hpip'),n.at('hdip');GR=.45;dl_=0
for v,c_,w_,a_ in((pi_,-3.4,.55,.7),(pi_,-.9,.65,1.),(pi_,1.5,.6,.9),(pi_,3.8,.5,.5),(di_,-1.2,.5,.8),(di_,1.0,.5,.7)):dl_=M_('MAXIMUM',dl_,M_('MULTIPLY',crease(v,c_,w_),a_*GR)) if dl_ else M_('MULTIPLY',crease(v,c_,w_),a_*GR)
dl_=M_('MULTIPLY',dl_,n.r(hd,.25,.70));pl_=M_('MULTIPLY',M_('MAXIMUM',crease(pi_,0,.8),crease(di_,0,.7)),n.r(hd,-.05,-.45));cz=M_('MULTIPLY',M_('MAXIMUM',dl_,pl_),hf)
glow=M_('MULTIPLY',hf,M_('MAXIMUM',M_('MULTIPLY',n.r(M_('ABSOLUTE',pi_),8,1),n.r(hd,.1,.7)),M_('MULTIPLY',n.r(ht,15,3),.9)))
col=n.mix(M_('MULTIPLY',glow,.26),col,(hx('8E9094') if PAPR else hx('B4604C')));col=n.mix(M_('MULTIPLY',cz,.42),col,(hx('4A4C50') if PAPR else hx('6E3B2A')));nail=n.mix(n.r(ht,2.3,1.7),n.mix(M_('MULTIPLY',n.r(ht,11.6,13.8),.7),(hx('D8D9DB') if PAPR else hx('CE9686')),(hx('ECECEE') if PAPR else hx('E2BFB2'))),hx('E8DACB'));col=n.mix(M_('MULTIPLY',fold,.50),col,(hx('5A5C60') if PAPR else hx('7E4334')));col=n.mix(M_('MULTIPLY',plate,.86),col,nail);n.put('Base Color',col)
mus=n.m('MAXIMUM',on1,on2);n.put('Roughness',n.m('ADD',n.m('ADD',n.m('ADD',.41,n.m('MULTIPLY',n.at('hwa'),.09)),n.m('MULTIPLY',n.noise(160,3,R),.22)),n.m('ADD',n.m('MULTIPLY',n.at('hair'),.2),n.m('ADD',n.m('MULTIPLY',sk_,.35),n.m('ADD',n.m('MULTIPLY',mus,.02),n.m('ADD',n.m('MULTIPLY',plate,-.30),n.m('MULTIPLY',n.at('lips'),.14)))))))
n.b.inputs['Subsurface Weight'].default_value=.0 if PAPR else .10;INK and n.put('Roughness',.58 if PAPR else .50);n.b.inputs['Subsurface Radius'].default_value=(1,.35,.2);n.b.inputs['Subsurface Scale'].default_value=.009
if not INK:n.bump(n.noise(1350,3,R),.42,.0007);n.bump(n.noise(230,4,R),.36,.0013);n.bump(n.noise(90,3,R),.22,.0016);n.bump(fb,n.m('MULTIPLY',mus,.16),.0009);n.bump(n.m('MULTIPLY',n.at('alld'),-1),.35,.0018);n.bump(n.m('MULTIPLY',n.at('cut'),-1),n.m('MULTIPLY',mus,.7),.0022);n.bump(n.noise(520,3,R),n.m('MAXIMUM',n.at('hair'),n.m('MULTIPLY',n.at('beard'),.25)),.0022);n.bump(rib,n.m('MULTIPLY',sk_,.8),.0012)
else:n.bump(rib,n.m('MULTIPLY',sk_,.8),.0012);n.bump(n.m('MULTIPLY',n.at('ink'),-1),n.m('MULTIPLY',mus,.5),.0010);n.bump(n.noise(1350,3,R),.38,.0007);n.bump(n.noise(230,4,R),.24,.0011)
n.bump(n.m('MULTIPLY',cz,-1),.8,.0011);n.bump(n.m('MULTIPLY',fold,-1),.9,.0010)
er=z['eyeR']
# ---- hair, beard and brows, strand by strand
def strands(mask,count,ln,rad,curl,down,seed,lay=None,th=.35,thin=False,off=1.):
    rg=np.random.default_rng(seed);ff=F[(mask[F]>th).all(1)];A_=.5*np.linalg.norm(np.cross(P[ff[:,2]]-P[ff[:,0]],P[ff[:,3]]-P[ff[:,1]]),axis=1);A_=A_*(np.clip(mask[ff].mean(1),0,1)**1.7 if thin else 1);fi=rg.choice(len(ff),count,p=A_/A_.sum());u,v=rg.random((2,count,1));q=P[ff[fi]];p=(q[:,0]*(1-u)+q[:,1]*u)*(1-v)+(q[:,3]*(1-u)+q[:,2]*u)*v;nn=Nn[ff[fi,0]];t=rg.normal(size=(count,3));t-=nn*(t*nn).sum(1,keepdims=True);t/=np.linalg.norm(t,axis=1,keepdims=True);b_=np.cross(nn,t)
    lay=lay if lay is None or off>=1 else (lambda q_:q_/np.linalg.norm(q_,axis=1,keepdims=True))(lay-nn*(nn@lay)[:,None])*np.linalg.norm(lay);K=7;L_=ln*(.65+.7*rg.random((count,1)))*(np.clip(.35+.75*mask[ff[fi]].mean(1),0,1)[:,None] if thin else 1);out=np.zeros((count,K,3));ph=rg.random((count,1))*6.28;cen=p.mean(0)
    for k in range(K):
        a=k/(K-1);w=ph+a*curl;lift=nn*(L_*a*(1-down*a*.6)*off);bend=(t*np.cos(w)+b_*np.sin(w))*(L_*.32*a**.7 if curl else 0)+(lay*L_*a*down if lay is not None else 0);out[:,k]=p+lift+bend-nn*(.0008 if off>=1 else .00015)
    hc=bpy.data.hair_curves.new('h');hc.add_curves([K]*count);hc.attributes['position'].data.foreach_set('vector',B(out).astype('f').ravel());ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT');ra.data.foreach_set('value',np.tile(rad*np.linspace(1,.35,K),count).astype('f'));ob=bpy.data.objects.new('h',hc);s.collection.objects.link(ob);return ob
hmat=sc.mat('hair',(.026,.018,.013),.40,0,.42);n=NT(hmat);hi_=n.t.nodes.new('ShaderNodeHairInfo');n.put('Base Color',n.mix(hi_.outputs['Random'],(.0085,.0062,.0052),(.105,.068,.046)));n.put('Roughness',.30);n.b.inputs['Specular IOR Level'].default_value=.45
hp=hmat.node_tree;hb=hp.nodes.new('ShaderNodeBsdfHairPrincipled');hb.parametrization='MELANIN'
for k_,v_ in {'Melanin':.985 if INK else .965,'Melanin Redness':0. if PAPR else .28,'Roughness':.62 if PAPR else .36,'Radial Roughness':.45,'Random Color':.22,'Random Roughness':.25,'Coat':.0}.items():
    if k_ in hb.inputs:hb.inputs[k_].default_value=v_
hp.links.new(hi_.outputs['Random'],hb.inputs['Random']);hp.links.new(hb.outputs[0],[q for q in hp.nodes if q.type=='OUTPUT_MATERIAL'][0].inputs['Surface'])
bmat=hmat.copy();[setattr(q.inputs['Roughness'],'default_value',.24) for q in bmat.node_tree.nodes if q.type=='BSDF_HAIR_PRINCIPLED'];[setattr(q.inputs['Melanin'],'default_value',1. if PAPR else .962) for q in bmat.node_tree.nodes if q.type=='BSDF_HAIR_PRINCIPLED']
Rh=None;hd_=V0[:,1]>1.6
q0=V0[hd_&(z['hair']>.3)];p0=P[hd_&(z['hair']>.3)];U_,_,Vt=np.linalg.svd((q0-q0.mean(0)).T@(p0-p0.mean(0)));Rh=(Vt.T@np.diag([1,1,np.sign(np.linalg.det(Vt.T@U_.T))])@U_.T)   # how the head is turned
def crop(mask,count,seed=7):
    """A short natural cut: the top brushed forward and across, a finger's width long; the sides shorter, falling back and down."""
    rg=np.random.default_rng(seed);hd=np.where((V0[:,1]>1.52)&(armw<.05))[0];HV=V0[hd];NR=nrm(V0,F);NR*=np.sign((NR*(V0-V0.mean(0))).sum());HN=np.stack([sm(NR[:,k],20) for k in range(3)],1)[hd];HN/=np.linalg.norm(HN,axis=1,keepdims=True);kt=cKDTree(HV);mh=mask[hd]
    ff=F[(mask[F]>.20).all(1)];A_=.5*np.linalg.norm(np.cross(V0[ff[:,2]]-V0[ff[:,0]],V0[ff[:,3]]-V0[ff[:,1]]),axis=1)*np.clip(mask[ff].mean(1)*1.12,0,1)**1.6*np.clip(.75+.35*np.sin(V0[ff[:,0]][:,2]*410+V0[ff[:,0]][:,1]*160)+.25*np.sin(V0[ff[:,0]][:,2]*930),.25,1)**(np.clip(6*(1-mask[ff].mean(1)),0,1)*(V0[ff[:,0]][:,0]>V0[mask>.5][:,0].mean()));A_=A_*np.where((V0[ff[:,0]][:,0]<V0[mask>.5][:,0].mean())&(mask[ff].mean(1)<.60),np.clip(mask[ff].mean(1)/.60,0,1)**2,1)
    def roots(k):
        fi=rg.choice(len(ff),k,p=A_/A_.sum());u,v=rg.random((2,k,1));q=V0[ff[fi]];return (q[:,0]*(1-u)+q[:,1]*u)*(1-v)+(q[:,3]*(1-u)+q[:,2]*u)*v
    ytop=HV[:,1].max();x0=np.array(J['head'][0])[0]
    def flow(p):
        up=ss(ytop-.095,ytop-.012,p[:,1]);bk=ss(x0-.02,x0-.075,p[:,0]);sd=np.sign(p[:,2]);w=np.sin(p[:,0]*61+p[:,2]*47)*.35+np.sin(p[:,0]*23-p[:,2]*71+1.3)*.3
        fr=ss(x0+.035,x0+.075,p[:,0]);d=np.stack([-1.0*up-.60*(1-up),up*(.55*fr-.15)-1.*(1-up)-.8*bk,up*(.42+w)+(1-up)*.10*sd+w*.25],1);return d,up
    def run(p,ph,am,L_,lift):
        K=11;_,j=kt.query(p);nn=HN[j];q=p.copy();o=[p-nn*.0012]
        for k in range(1,K):
            a=k/(K-1);d,up=flow(q);_,j=kt.query(q);nn=HN[j];d-=nn*(d*nn).sum(1,keepdims=True);d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9;q=q+d*(L_/(K-1))[:,None];_,j=kt.query(q);nn=HN[j];q=q-nn*((q-HV[j])*nn).sum(1,keepdims=True);lat=np.cross(nn,d)
            o.append(q+nn*(lift*np.sin(np.pi*min(1,.12+.66*a))**.75)[:,None]+lat*(am*np.sin(ph+a*L_/.0165*6.28)*a)[:,None])
        return np.stack(o,1)
    def dress(p):
        _,up=flow(p);_,j=kt.query(p);e=np.clip(sm_h[hd][j],0,1);bk_=ss(x0-.005,x0-.070,p[:,0])
        return (.0100+.0210*up)*(.62+.38*e),(.0040+.0135*up*(1-.55*bk_))*(.06+.94*e)
    sm_h=np.clip((sm(np.asarray(mask,float),45)-.42)/.56,0,1)
    G=820;gr=roots(G);gl,gh=dress(gr);gp=rg.random(G)*6.28;ga=(.0052+.0046*rg.random(G))*(.55+.9*flow(gr)[1]);gl*=.8+.45*rg.random(G);gh*=.62+.75*rg.random(G);GC=run(gr,gp,ga,gl,gh)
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
    G=900 if INK else 430;gr=roots(G);gp=rg.random(G)*6.28;ga=.6+.8*rg.random(G);gl=.85+.35*rg.random(G);p0=roots(count);_,gi=cKDTree(gr).query(p0)
    def run(p0,ph,am,lk,jit):
        K=15;pt=[p0-0*p0];_,j=kt.query(p0);nn=HN[j];d,side,back=flow(p0,nn);up=np.clip((p0[:,1]-(cr[1]-.075))/.05,0,1);L_=(.024+.034*up)*(1-.35*side)*lk;top=(.0040+.0165*up*(1-.5*side)) if INK else .0045+.0125*up*(1-.4*side);edge=np.clip((front-p0[:,0])/.03,.25,1);q=p0.copy();o=[p0-nn*.001]
        for k in range(1,K):
            a=k/(K-1);q=q+d*(L_/(K-1))[:,None];_,j=kt.query(q);nn=HN[j];base_=HV[j]+(q-HV[j])-nn*((q-HV[j])*nn).sum(1,keepdims=True);d,_,_=flow(base_,nn);lat=np.cross(nn,d);w=np.sin(ph+a*L_/.027*6.28);h=top*edge*np.sin(np.pi*min(1,.12+a*.80))**.8*(1+.10*jit)+(.0007 if INK else .0026)*np.cos(ph+a*L_/.027*6.28)*min(1,a*2);o.append(base_+nn*h[:,None]+lat*(am*(.0016 if INK else .0062)*w*min(1,a*2.0))[:,None]);q=base_
        return np.stack(o,1)
    gc=run(gr,gp,ga,gl,0*gp);jt=rg.normal(size=count);S=run(p0,gp[gi]+.10*rg.normal(size=count),ga[gi],gl[gi]*(.82+.3*rg.random(count)),jt);cl=np.linspace(0,1,15)[None,:,None]**.9*(.62 if INK else .80);S=S*(1-cl)+(gc[gi]+rg.normal(size=(count,1,3))*.0017)*cl
    S=(S.reshape(-1,3)-q0.mean(0))@Rh.T+p0_m;K=15;hc=bpy.data.hair_curves.new('w');hc.add_curves([K]*count);hc.attributes['position'].data.foreach_set('vector',B(S).astype('f').ravel());ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT');ra.data.foreach_set('value',np.tile(.000075*np.linspace(1,.45,K),count).astype('f'));ob=bpy.data.objects.new('w',hc);s.collection.objects.link(ob);return ob
p0_m=p0.mean(0);crop(z['hair'],85000).data.materials.append(hmat)
def longbeard(count=62000,seed=21):
    """A long, heavy, silky beard: every hair leaves the jaw outward, falls with its weight, and the whole tapers to a round point."""
    rg=np.random.default_rng(seed);NR=nrm(V0,F);NR*=np.sign((NR*(V0-V0.mean(0))).sum());NR=np.stack([sm(NR[:,k],12) for k in range(3)],1);NR/=np.linalg.norm(NR,axis=1,keepdims=True)+1e-9
    hs=np.where((V0[:,1]>1.45)&(armw<.05))[0];kt=cKDTree(V0[hs]);BM=np.clip(z['beard'],0,1)*np.clip((.62-LIP)/.2,0,1);by=V0[(BM>.5)&(abs(V0[:,2])<.02)][:,1].min();bx=V0[(BM>.5)&(abs(V0[:,2])<.012)][:,0].max();print('chin at',by.round(4),bx.round(4))
    def grow(rt,nr,L,first,later,puff,wa,ph,own):
        K=16;q=rt-nr*.0008;o=[q.copy()]
        for k in range(1,K):
            a=k/(K-1);t=np.clip(a*1.9,0,1)[None] if np.isscalar(a) else a;d=first*(1-t)+later(q)*t;d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9;q=q+d*(L/(K-1))[:,None]
            _,j=kt.query(q);nn=NR[hs][j];g=((q-V0[hs][j])*nn).sum(1);near=np.linalg.norm(q-V0[hs][j],axis=1)<.03;q=q+nn*(np.clip(puff*min(1,a*4)-g,0,.012)*near)[:,None]
            side=np.stack([0*ph,0*ph,1+0*ph],1);o.append(q+side*(wa*np.sin(ph+a*L/.021*6.28)*a)[:,None]+own*a)
        return np.stack(o,1)
    def roots(mask,k,th):
        ff=F[(mask[F]>th).all(1)];A_=.5*np.linalg.norm(np.cross(V0[ff[:,2]]-V0[ff[:,0]],V0[ff[:,3]]-V0[ff[:,1]]),axis=1)*np.clip(mask[ff].mean(1),0,1);fi=rg.choice(len(ff),k,p=A_/A_.sum());u,v=rg.random((2,k,1));q=V0[ff[fi]];return (q[:,0]*(1-u)+q[:,1]*u)*(1-v)+(q[:,3]*(1-u)+q[:,2]*u)*v,NR[ff[fi,0]]
    def locks(mask,G,count,th,length,first,later,puff,wa,clump):
        gr,gn=roots(mask,G,th);gp=rg.random(G)*6.28;gl=.86+.26*rg.random(G);GC=grow(gr,gn,length(gr)*gl,first(gr,gn),later,puff*(.8+.5*rg.random(G)),wa*(.6+.8*rg.random(G)),gp,np.zeros((G,3)))
        r_,n_=roots(mask,count,th);_,gi=cKDTree(gr).query(r_);S=grow(r_,n_,length(r_)*gl[gi]*(.80+.24*rg.random(count)),first(r_,n_),later,puff*(.45+.95*rg.random(count)),wa*(.6+.6*rg.random(count)),gp[gi]+.25*rg.normal(size=count),rg.normal(size=(count,3))*.0011)
        cl=(np.linspace(0,1,S.shape[1])[None,:,None]**1.3)*(clump*(.55+.45*rg.random((count,1,1))));return S*(1-cl)+(GC[gi]+rg.normal(size=(count,1,3))*.0011)*cl
    tipy=lambda z_,x_:by-.043+.036*np.clip(np.abs(z_)/.060,0,1.25)**2.2+.046*np.clip(np.abs(x_-(bx-.030))/.052,0,1.3)**1.8
    ln=lambda r_:np.clip((r_[:,1]-tipy(r_[:,2],r_[:,0]))*1.03,.012,.030+.034*ss(by+.055,by+.012,r_[:,1])+.012*ss(bx-.07,bx-.01,r_[:,0]))
    fst=lambda r_,n_:n_*.95+np.array([.12,-.70,0]);lat=lambda q:np.stack([.10-1.4*np.clip(q[:,0]-(bx+.004),-.02,.05),-np.ones(len(q)),-np.clip(q[:,2]*8.,-.50,.50)*ss(by+.004,by-.036,q[:,1])],1)
    S1=locks(BM,900,count,.08,ln,fst,lat,.0085,.0024,.50)
    out=[S1]
    for sg in(1,-1):   # the moustache: from under the nose out and down past the corners of the mouth
        mm=np.where(V0[:,2]*sg>-.0015,mou_,0);lm=lambda r_:.0215-.12*np.clip(np.abs(r_[:,2])-.004,0,.12)
        f1_=lambda r_,n_:n_*.55+np.array([.05,-.22,sg*1.05]);l1_=lambda q:np.stack([-.30*ss(.018,.036,abs(q[:,2])),-.55-.85*ss(.016,.034,abs(q[:,2])),sg*1.05*ss(.042,.018,abs(q[:,2]))],1)
        out.append(locks(mm,46,7000,.12,lm,f1_,l1_,.0045,.0005,.60))
    _lq=V0[LIP>.62];_l0,_l1=_lq[:,1].min(),_lq[:,1].max();_wz=np.abs(_lq[:,2]).max()
    cm_=np.where(np.abs(V0[:,2])<.0085,mou_,0);out.append(locks(cm_,20,2200,.12,lambda r_:np.full(len(r_),.0085),lambda r_,n_:n_*.45+np.array([.02,-.9,0])+np.c_[0*r_[:,2],0*r_[:,2],r_[:,2]*40],lambda q:np.stack([0*q[:,2],-np.ones(len(q)),q[:,2]*45],1),.0035,.0003,.5))
    for S in out:
        zz_=np.abs(S[:,:,2])/_wz;hit=(zz_<.92)&(S[:,:,1]<_l1-.0022-.004*zz_**2)&(S[:,:,1]>_l0+.0015+.006*zz_**2)&(S[:,:,0]>bx-.030);S=S[(hit.sum(1)==0)|(rg.random(len(S))<.0)]
        n_=len(S);K=S.shape[1];Q=(S.reshape(-1,3)-q0.mean(0))@Rh.T+p0.mean(0);hc=bpy.data.hair_curves.new('lb');hc.add_curves([K]*n_);hc.attributes['position'].data.foreach_set('vector',B(Q).astype('f').ravel());ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT');ra.data.foreach_set('value',np.tile(.000074*np.r_[np.linspace(1,.9,K-5),np.linspace(.85,.18,5)],n_).astype('f'));ob=bpy.data.objects.new('lb',hc);s.collection.objects.link(ob);ob.data.materials.append(bmat)
if INK:longbeard()
if not INK:
    strands(z['beard']*np.clip((.62-LIP)/.2,0,1),44000,.0030,.000060,1.9,.80,2,Rh@np.array([.25,-1,0]),.06,True).data.materials.append(bmat)
    for sg in(1,-1):strands(np.where(V0[:,2]*sg>-.003,mou_,0),1700,.0056,.000060,.9,.92,12+sg,Rh@np.array([.05,-.75,sg*.65]),.12,True,.55).data.materials.append(bmat)
for sg in(1,-1):
    strands(np.where(V0[:,2]*sg>0,z['brow'],0),3400 if INK else 1500,.0074,.000050,0,1.05,3,Rh@np.array([-.35,.22,sg*1.]),.10,True,.38).data.materials.append(bmat)
    # lashes, from the rim of the upper lid
    c_=er[er[:,2]*sg>0].mean(0);q_=V0-c_;rr=np.linalg.norm(q_,axis=1);ls=np.where((q_[:,1]>.0005)&(q_[:,1]<.0062)&(q_[:,0]>.004)&(abs(q_[:,2])<.0125)&(rr<.0133+.0006))[0]
    if len(ls)>20:
        zc=np.round(q_[ls,2]/.0006);rim=np.array([ls[zc==k][np.argmin(q_[ls[zc==k],1])] for k in np.unique(zc)]);rg=np.random.default_rng(9);ro=np.repeat(P[rim],5,0)+rg.normal(size=(len(rim)*5,3))*.0002;zz=np.repeat(q_[rim,2],5);ct=len(ro);K=6;o=np.zeros((ct,K,3));LL_=.0055*(.7+.5*rg.random(ct))
        for k in range(K):a=k/(K-1);v_=np.stack([np.full(ct,1.),np.full(ct,-.12+.95*a),zz*38+rg.normal(size=ct)*.05],1);v_/=np.linalg.norm(v_,axis=1,keepdims=True);o[:,k]=ro+(v_*(LL_*a)[:,None])@Rh.T
        hc=bpy.data.hair_curves.new('l');hc.add_curves([K]*ct);hc.attributes['position'].data.foreach_set('vector',B(o).astype('f').ravel());ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT');ra.data.foreach_set('value',np.tile(.00005*np.linspace(1,.3,K),ct).astype('f'));ob=bpy.data.objects.new('l',hc);s.collection.objects.link(ob);ob.data.materials.append(hmat)
# ---- eyes
ey=sc.mesh('eyes',B(z['eye']),z['eyeT'],None);em=sc.mat('eye',(.7,.7,.7),.08);ey.data.materials.append(em);er=z['eyeR'];cc=np.where(er[:,2:]>0,er[er[:,2]>0].mean(0),er[er[:,2]<0].mean(0));v=er-cc;v/=np.linalg.norm(v,axis=1,keepdims=True);attr(ey,'look',np.degrees(np.arccos(np.clip(v@(np.array([1,X.get('gaze',-.10),0])/np.hypot(1,X.get('gaze',-.10))),-1,1))));_cz=np.sign(cc[:,2]);_gd=np.array([1,.34,.30]);_gd=_gd/np.linalg.norm(_gd);attr(ey,'glint',np.degrees(np.arccos(np.clip(v@_gd,-1,1))));n=NT(em);l=n.at('look');_gl=n.r(n.at('glint'),7.,4.5);n.t.links.new(_gl,n.b.inputs['Emission Strength']);n.b.inputs['Emission Color'].default_value=(.85,.88,.92,1);ir=n.mix(n.r(n.noise(900,2),.35,.65),(hx('3C3F44') if PAPR else hx('3A2010')),(hx('74787E') if PAPR else hx('7A4A26')));ir=n.mix(n.r(l,14,21),ir,(hx('4A4D52') if PAPR else hx('4A2C1A')));ir=n.mix(n.r(l,24,29),ir,hx('140C08'));q=n.mix(n.r(l,11,13),(.003,.003,.004),ir);sc_=n.mix(n.r(l,38,75),(hx('D6D7D9') if PAPR else hx('C9C2BC')),(hx('9FA1A5') if PAPR else hx('A8867C')));n.put('Base Color',n.mix(n.r(l,28.5,31),q,sc_));n.b.inputs['Roughness'].default_value=.35;n.b.inputs['Specular IOR Level'].default_value=.25;n.b.inputs['Coat Weight'].default_value=.42;n.b.inputs['Coat Roughness'].default_value=.03
# ---- glasses: a slim dark frame with clear lenses, carried by the head
if not os.environ.get('NOGLASS'):
    _E=er[er[:,2]>0].mean(0);_hv=V0[hd_&(armw<.05)];_z0=np.abs(_hv[:,2]);_m=(_z0>.018)&(_z0<.052)&(abs(_hv[:,1]-_E[1]-.004)<.022);_xl=_hv[_m][:,0].max()+.0035
    _eq=_hv[(_z0>.080)&(abs(_hv[:,1]-_E[1])<.05)&(_hv[:,0]<_E[0]-.05)];_et=_eq[:,1].max();_ex=_eq[_eq[:,1]>_et-.012][:,0].mean();_et=_E[1]+.0075;_ex=_E[0]-.082;print('glasses: lens plane',_xl.round(4),'eye',_E.round(4),'ear top',_et.round(4),_ex.round(4))
    _wd=lambda p_:(np.asarray(p_)-q0.mean(0))@Rh.T+p0.mean(0);_cx=lambda z_:_xl-.95*np.asarray(z_)**2
    fr_=sc.mat('frame',hx('8A878C'),.12,0,.6);_ft=fr_.node_tree;_tb=_ft.nodes.new('ShaderNodeBsdfTransparent');_tb.inputs[0].default_value=(.80,.78,.80,1);_mx=_ft.nodes.new('ShaderNodeMixShader');_mx.inputs[0].default_value=.52;_ft.links.new(_ft.nodes['Principled BSDF'].outputs[0],_mx.inputs[1]);_ft.links.new(_tb.outputs[0],_mx.inputs[2]);_ft.links.new(_mx.outputs[0],[q for q in _ft.nodes if q.type=='OUTPUT_MATERIAL'][0].inputs['Surface']);mt_=sc.mat('hinge',hx('B9B4A8'),.28,1.,.5)
    def tube(pp,r_,mat_,cyc=False):
        cu=bpy.data.curves.new('g','CURVE');cu.dimensions='3D';cu.bevel_depth=1.;cu.bevel_resolution=5;cu.use_fill_caps=True;sp=cu.splines.new('POLY');sp.points.add(len(pp)-1);sp.use_cyclic_u=cyc;rr=np.broadcast_to(r_,(len(pp),))
        for bp,q_,k_ in zip(sp.points,B(_wd(pp)),rr):bp.co=(*q_,1);bp.radius=float(k_)
        ob=bpy.data.objects.new('g',cu);s.collection.objects.link(ob);cu.materials.append(mat_)
    lm_=bpy.data.materials.new('lens');lm_.use_nodes=True;lt_=lm_.node_tree;lt_.nodes.clear();_o=lt_.nodes.new('ShaderNodeOutputMaterial');_t=lt_.nodes.new('ShaderNodeBsdfTransparent');_t.inputs[0].default_value=(1,1,1,1);_g=lt_.nodes.new('ShaderNodeBsdfGlossy');_g.inputs['Roughness'].default_value=.03;_x=lt_.nodes.new('ShaderNodeMixShader');_x.inputs[0].default_value=0.;lt_.links.new(_t.outputs[0],_x.inputs[1]);lt_.links.new(_g.outputs[0],_x.inputs[2]);lt_.links.new(_x.outputs[0],_o.inputs[0])
    _ta=np.linspace(0,2*np.pi,96,endpoint=False);_cy=_E[1]-.0084;_cz=_E[2]+.0014
    for sg in(1,-1):
        c_,s_=np.cos(_ta),np.sin(_ta);_dz=.0256*np.sign(c_)*abs(c_)**.90;_dy=.0232*np.sign(s_)*abs(s_)**.90*(1-.06*np.sign(-s_));_dz=_dz*(1+.055*s_)
        zz_=_cz+_dz;rim_=np.stack([_cx(zz_),_cy+_dy,sg*zz_],1);tube(rim_,.0015+.0007*np.clip(s_*1.3,0,1),fr_,True)
        lv_=np.vstack([rim_.mean(0),rim_]);lens_=sc.mesh('lens',B(_wd(lv_)),np.array([[0,i+1,(i+1)%96+1] for i in range(96)]),None);lens_.data.materials.append(lm_);lens_.visible_shadow=False
        # the arm: from the hinge along the temple, resting on the ear, turning down behind it
        zh_=_cz+.0262;yh_=_cy+.0105;hx_=float(_cx(zh_));xs_=np.linspace(hx_-.004,_ex-.004,16);ys_=np.linspace(yh_,_et+.0015,16);zs_=[]
        for x_,y_ in zip(xs_,ys_):
            m_=(abs(_hv[:,0]-x_)<.006)&(abs(_hv[:,1]-y_)<.007)&(_z0<.084);zs_.append(_z0[m_].max()+.0032 if m_.any() else zh_)
        zs_=np.maximum(zs_,np.linspace(zh_+.002,0,16));zs_=np.convolve(np.r_[[zs_[0]]*2,zs_,[zs_[-1]]*2],np.ones(5)/5,'valid');zs_[0]=zh_+.0018
        arm_=np.stack([xs_,ys_,sg*zs_],1);tip_=np.array([arm_[-1]+np.array([-.003*k_,-.0004*k_,-sg*.0030*k_]) for k_ in(1,2,3,4)]);tube(np.vstack([[hx_,yh_,sg*(zh_-.001)],arm_,tip_]),np.r_[.0021,.0021,np.linspace(.0020,.0014,19)],fr_)
        tube(np.array([[hx_+.0016,yh_+.0002,sg*(zh_-.0052)],[hx_+.0014,yh_+.0002,sg*(zh_-.0016)]]),.0007,mt_)
    _bz=np.linspace(-1,1,17);_iz=_cz-.0246;_nm=(_z0<.006)&(abs(_hv[:,1]-(_cy+.0085))<.004);_nx=_hv[_nm][:,0].max()+.0028
    tube(np.stack([np.maximum(_cx(_iz)+.0,_nx)*(1-_bz**2)+_cx(_iz)*_bz**2,_cy+.0070+.0032*(1-_bz**2),_bz*_iz],1),.0022,fr_)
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
    for q_,g_ in((rows[0],.0030),(rows[1],.0032),(rows[2],.0034),(rows[3],.0040)):d,j=kd.query(CP[q_]);o_=((CP[q_]-P[j])*Nn[j]).sum(1);CP[q_]-=Nn[j]*np.clip(o_-g_,0,.03)[:,None];CP[q_]=.5*CP[q_]+.25*(np.roll(CP[q_],1,0)+np.roll(CP[q_],-1,0));d,j=kd.query(CP[q_]);o_=((CP[q_]-P[j])*Nn[j]).sum(1);CP[q_]+=Nn[j]*(g_*.6-o_)[:,None]
    # the cloth is alive: gathered under the elastic, creased from the crotch, fluted at the hem, the hem level
    d,j=kd.query(CP);nb_=Nn[j].copy();nb_=np.stack([np.bincount(ce_[:,0],nb_[ce_[:,1],k_],nv) for k_ in range(3)],1)/cd_;nb_/=np.linalg.norm(nb_,axis=1,keepdims=True)+1e-9
    an_=np.arctan2(V[:,2],V[:,0]);dy_=-band;ga_=(np.sin(an_*17+.8*np.sin(an_*5))*.6+np.sin(an_*29+1.1)*.4)*ss(.038,.052,band)*ss(.125,.060,band)*.0019
    r_=np.hypot(CP[:,1]-V[c['rows'][-1]][:,1].mean(),V[:,2]);th_=np.arctan2(abs(V[:,2]),CP[:,1]-V[c['rows'][-1]][:,1].mean());cr_=np.clip(np.sin(th_*8.5+.6+np.sign(V[:,2])*.5),0,1)**1.5*ss(.02,.05,r_)*ss(.175,.08,r_)*ss(.0,.04,V[:,0])*.0048
    hf_=np.where(hem>5,9,hem);fl_=(np.sin(an_*9+.7*np.sign(V[:,2]))*.6+np.sin(an_*15+2.)*.4)*np.exp(-(hf_/.075)**2)*.0042
    CP+=nb_*(ga_+cr_+fl_+.0015*np.exp(-(hf_/.075)**2))[:,None]
    for L in(LL,LR):
        dh_=(CP[L[-1]][:,1].mean()-CP[L[-1]][:,1])*.8
        for q_ in L[1:]:CP[q_,1]+=dh_*np.exp(-(hem[q_]/.05)**2)
    _lg=np.zeros(nv);_lg[np.concatenate(LL[1:])]=1;_lg[np.concatenate(LR[1:])]=-1;_cl=(_lg!=0)&(np.abs(CP[:,2])<.020)&(np.abs(V[:,2])<.022);CP[_cl,2]=np.where(_lg[_cl]>0,1,-1)*np.maximum(.0006,(np.abs(CP[_cl,2])-.012)*2.5)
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
    wv=n.t.nodes.new('ShaderNodeTexNoise');wv.inputs['Scale'].default_value=900;n.t.links.new(wv.outputs[0],wv.inputs[0]) if 0 else None;n.bump(wv.outputs[0],.30,.0006);n.bump(n.m('SINE',n.m('MULTIPLY',n.at('band'),2*math.pi/.0088)),n.m('MULTIPLY',bd,.8),.0012);n.bump(n.m('MULTIPLY',n.m('MAXIMUM',st,sl),-1),.6,.0012)
    # the drawstring
    cmt=sc.mat('cord',hx('CFCFCB'),.95);kn=CP[rows[3][0]];_,jj=kd.query(kn);kn=kn+Nn[jj]*.0085;nf=np.array([1.,0,0])
    def cord(pp,r_=.0021):
        cu=bpy.data.curves.new('d','CURVE');cu.dimensions='3D';cu.bevel_depth=r_;cu.bevel_resolution=4;cu.resolution_u=16;sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pp)-1)
        for bp,q_ in zip(sp.bezier_points,B(np.array(pp))):bp.co=q_;bp.handle_left_type=bp.handle_right_type='AUTO'
        ob=bpy.data.objects.new('d',cu);s.collection.objects.link(ob);cu.materials.append(cmt)
    for sg in(1,-1):
        def on(z_,y_,o_):   # a point lying on the cloth in front
            q_=kn+np.array([0,y_,z_*sg]);m_=(CP[:,0]>0)&(abs(CP[:,1]-q_[1])<.02)&(abs(CP[:,2]-q_[2])<.02);q_[0]=(CP[m_][:,0].max() if m_.any() else kn[0])+o_;return q_
        cord([CP[rows[2][(3*-sg)%96]]+nf*.001,on(.012,.004,.004),kn])                                   # out of its eyelet to the knot
        cord([kn,on(.013,.004,.006),on(.027,-.006,.006),on(.022,-.018,.005),on(.008,-.008,.007),kn])   # the loop
        cord([kn,on(.006,-.018,.006),on(.010+.003*sg,-.042,.005),on(.008+.004*sg,-.066-.006*sg,.0045)]) # the tail
    cord([kn+np.array([.002,.005,0]),kn+np.array([.0055,0,0]),kn+np.array([.002,-.005,0])],.0030)
# ---- court sneakers: no maker's mark
import sneaker
sr,sp_=z['shoeR'],z['shoe'];SD=sneaker.build(sr,z['shoeT']);A_,o_=SD['A'],SD['o']
def cm_(name,col,ro,sp=.45):return sc.mat(name,hx(col),ro,0,sp)
mu=sc.mat('upper',(.8,.8,.8),.45,0,.5);n=NT(mu);x,y,w=[n.at(k) for k in('px','py','pw')]
WH,BK,RD=hx('EDEBE6'),hx('D5D4D0'),hx('B80F28');g=WH
heelp=n.r(n.m('SUBTRACT',n.m('ADD',.026,n.m('MULTIPLY',n.m('SUBTRACT',y,.035),.42)),x),0.,.0012);tabp=n.m('MULTIPLY',n.r(x,.034,.0328),n.r(y,.0838,.0850));g=n.mix(n.m('MULTIPLY',tabp,1.),g if not isinstance(g,tuple) else n.mix(0.,WH,WH),BK);g=n.mix(n.r(n.at('col'),.4,.6),g,hx('C9CACC'))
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
    import bind as hb_;jp_[ix_['c_head']]=hb_.headpoint(X['frames'][0]['th'])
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
S_=np.where(ok>0,fill(2.4),fill(6));S_=np.minimum(1,gf(S_,.8)*(1+2.4*gf(fs,3.6)));H_,W_=S_.shape;yy,xx=np.mgrid[0:H_,0:W_];cols=np.where((fs>.5).any(0))[0];S_=S_*np.clip(1-np.maximum(np.maximum(cols[0]-xx,xx-cols[-1]),0)/(W_*.18),0,1)*np.clip(np.minimum(np.minimum(xx,W_-1-xx),H_-1-yy)/(W_*.05),0,1)*.50
S_=np.asarray(I_.fromarray((np.clip(S_,0,1)*255).astype('u1')).resize((SZ,SZ),I_.BICUBIC)).astype(float)/255
a_=fg[...,3];oa=a_+S_*(1-a_);rgb=(fg[...,:3]*a_[...,None]+np.array([.07,.08,.11])*(S_*(1-a_))[...,None])/np.maximum(oa,1e-4)[...,None]
# brought to size on premultiplied light with a filter that never undershoots: no pale ring round the figure
dn=lambda ch:np.asarray(I_.fromarray(ch.astype('f'),'F').resize((OUTSZ,OUTSZ),I_.HAMMING));A2_=dn(oa);C2_=np.dstack([dn(rgb[...,k]*oa) for k in range(3)])/np.maximum(A2_,1e-4)[...,None]
I_.fromarray((np.clip(np.dstack([C2_,A2_]),0,1)*255+.5).astype('u1'),'RGBA').save(p);print('done',round(time.time()-t0,1))
