import numpy as np,pickle
d=pickle.load(open('body.pkl','rb'));J=d['J'];KEEP=d['KEEP']
z=np.load('hd.npz');V=z['V'].astype(float);F=z['F'];W=z['W']
def normals(V):
    a=V[F[:,2]]-V[F[:,0]];b=V[F[:,3]]-V[F[:,1]];f=np.cross(a,b);n=np.zeros_like(V)
    for k in range(4):np.add.at(n,F[:,k],f)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;return n
N=normals(V)
if (N*(V-V.mean(0))).sum()<0:N=-N
S=np.sign(V[:,2]);S[S==0]=1
A=V.copy();A[:,2]=abs(A[:,2]);NA=N.copy();NA[:,2]*=S      # one half; the other mirrors it
g=lambda n,k=0:np.array([J[n][k][0],J[n][k][1],abs(J[n][k][2])])
wt=lambda *ns:sum(W[:,KEEP.index(n+s)] if (n+s) in KEEP else 0 for n in ns for s in ('','.L','.R'))
arm=wt('upperarm01','upperarm02','shoulder01');fore=wt('lowerarm01','lowerarm02');hand=wt('wrist','metacarpal1','metacarpal2','metacarpal3','metacarpal4',*['finger%d-%d'%(f,k) for f in range(1,6) for k in (1,2,3)])
leg=wt('upperleg01','upperleg02');shin=wt('lowerleg01','lowerleg02');foot=wt('foot');head=wt('head');neck=wt('neck01','neck02','neck03')
trunk=1-np.clip(fore+hand+shin+foot+head,0,1)
def limb(a,b,fwd,out,mask):
    u=(b-a)/np.linalg.norm(b-a);f=np.array(fwd,float);f-=u*f@u;f/=np.linalg.norm(f)
    o=np.cross(u,f);o*=np.sign(o@np.array(out,float));L=np.linalg.norm(b-a)
    r=A-a;t=r@u/L;r=r-np.outer(r@u,u);th=np.degrees(np.arctan2(r@o,r@f))
    idx=np.where(mask>.35)[0]
    def at(tt,ang):
        da=(th[idx]-ang+180)%360-180
        return idx[np.argmin(((t[idx]-tt)*L)**2+(np.radians(da)*.055)**2)]
    return at
sh,el,wr,hp,kn,an=[g(n) for n in('upperarm01.L','lowerarm01.L','wrist.L','upperleg01.L','lowerleg01.L','foot.L')]
UA=limb(sh,el,[1,0,0],[0,1,1],arm)         # 0 front, 90 outer, 180 back, -90 inner
FA=limb(el,wr,[0,1,.0],[-.3,0,1],fore+hand*.5)   # 0 top (back of forearm), 90 outer, 180 under
UL=limb(hp,kn,[1,0,0],[0,0,1],leg);LL=limb(kn,an,[1,0,0],[0,0,1],shin)
fr=np.where((NA[:,0]>.05)&(trunk>.5))[0];bk=np.where((NA[:,0]<-.05)&(trunk>.5))[0];sd=np.where((NA[:,2]>.5)&(trunk>.5)&(arm+leg<.5))[0]
FR=lambda zz,y:fr[np.argmin((A[fr,2]-zz)**2+(A[fr,1]-y)**2)]
BK=lambda zz,y:bk[np.argmin((A[bk,2]-zz)**2+(A[bk,1]-y)**2)]
SD=lambda x,y:sd[np.argmin((A[sd,0]-x)**2+(A[sd,1]-y)**2)]
M=[]   # (muscle, points, half widths (m), height (m), separation)
def m(n,pts,w,h=.007):M.append((n,pts,w,h))
# shoulder
m('frontdelt',[FR(.125,1.505),UA(.0,28),UA(.28,45),UA(.56,72)],[.022,.034,.028,.008],.008)
m('sidedelt',[UA(-.22,92),UA(.02,92),UA(.3,92),UA(.6,88)],[.018,.034,.027,.008],.009)
m('reardelt',[BK(.15,1.47),UA(.0,150),UA(.28,132),UA(.56,104)],[.018,.034,.027,.008],.008)
# upper arm
m('biceps',[UA(.3,-2),UA(.6,8),UA(.8,8),UA(1.0,5)],[.012,.024,.023,.009],.009)
m('biceps',[UA(.3,-28),UA(.6,-32),UA(.8,-28),UA(1.0,-10)],[.012,.022,.021,.009],.0085)
m('brachialis',[UA(.55,62),UA(.75,58),UA(1.0,48)],[.007,.013,.010],.005)
m('triceps',[UA(.2,130),UA(.5,122),UA(.72,125),UA(.88,140)],[.012,.026,.021,.007],.009)
m('triceps',[UA(.15,-150),UA(.45,-158),UA(.72,-160),UA(.88,-172)],[.014,.029,.022,.007],.009)
m('triceps',[UA(.7,-108),UA(.85,-112),UA(.98,-130)],[.010,.015,.008],.005)
# forearm
m('forearms',[UA(.82,75),FA(.12,30),FA(.4,18),FA(.7,-10)],[.010,.021,.017,.007],.007)
m('forearms',[FA(.02,75),FA(.25,65),FA(.5,50),FA(.85,20)],[.010,.017,.014,.007],.006)
m('forearms',[FA(.02,115),FA(.25,108),FA(.5,95),FA(.85,60)],[.010,.017,.014,.007],.006)
m('forearms',[FA(.0,-50),FA(.25,-50),FA(.5,-45),FA(.85,-40)],[.012,.020,.015,.006],.006)
m('forearms',[FA(.0,-100),FA(.25,-95),FA(.5,-85),FA(.85,-75)],[.012,.020,.015,.006],.006)
m('forearms',[FA(.02,-150),FA(.25,-145),FA(.5,-140),FA(.85,-130)],[.012,.020,.015,.006],.006)
# chest: the clavicular head and the sternal fibres, drawn together to the arm
pin=UA(.16,-8)
m('upperchest',[FR(.03,1.478),FR(.09,1.465),FR(.15,1.445),pin],[.016,.025,.026,.012],.010)
for k,(y0,y1,y2) in enumerate([(1.445,1.43,1.42),(1.405,1.392,1.392),(1.365,1.352,1.36),(1.328,1.315,1.328)]):
    m('chest',[FR(.013,y0),FR(.07,y1),FR(.135,y2),pin],[.021,.025,.026,.012],.0125)
# abdomen
for y,h_ in((1.262,.021),(1.215,.022),(1.166,.022)):
    m('abs',[FR(.016,y),FR(.050,y+.004)],[h_,h_*.92],.008)
m('abs',[FR(.022,1.125),FR(.026,1.06),FR(.016,.985)],[.024,.024,.012],.006)
for y in(1.29,1.262,1.234,1.206):
    m('serratus',[SD(-.005,y+.022),SD(.035,y),SD(.066,y-.014)],[.007,.011,.006],.006)
for k,(y0,y1) in enumerate([(1.19,1.135),(1.155,1.10),(1.12,1.065)]):
    m('obliques',[SD(-.04,y0+.01),SD(.02,y0-.01),FR(.118,y1+.012),FR(.082,y1-.025)],[.013,.019,.018,.008],.005)
m('obliques',[SD(-.02,1.075),FR(.13,1.055),FR(.085,1.015)],[.013,.017,.008],.006)
# neck
m('neck',[FR(.018,1.50),(lambda i:i)(np.argmin(((A-[.045,1.57,.048])**2).sum(1))),np.argmin(((A-[.02,1.655,.068])**2).sum(1))],[.008,.012,.011],.006)
# back
m('traps',[BK(.012,1.605),BK(.055,1.555),BK(.11,1.527),BK(.175,1.512)],[.018,.024,.022,.012],.009)
m('midtraps',[BK(.012,1.50),BK(.07,1.485),BK(.15,1.475)],[.024,.024,.012],.008)
m('midtraps',[BK(.012,1.455),BK(.06,1.45),BK(.12,1.46)],[.022,.020,.010],.008)
m('midtraps',[BK(.012,1.405),BK(.05,1.42),BK(.10,1.445)],[.024,.019,.008],.008)
m('lowtraps',[BK(.010,1.27),BK(.022,1.345),BK(.045,1.40)],[.008,.018,.012],.007)
m('rotator',[BK(.095,1.425),BK(.14,1.435),UA(.0,172)],[.018,.022,.010],.007)
m('rotator',[BK(.105,1.385),BK(.15,1.395),UA(.08,-176)],[.013,.018,.010],.008)
lin=BK(.186,1.375)
for p0,p1 in(((.06,1.365),(.12,1.365)),((.055,1.31),(.12,1.33)),((.05,1.25),(.115,1.29)),((.048,1.19),(.10,1.245)),((.06,1.135),(.105,1.20))):
    m('lats',[BK(*p0),BK(*p1),lin],[.018,.026,.016],.009)
m('lowerback',[BK(.024,1.02),BK(.030,1.10),BK(.030,1.18),BK(.030,1.27)],[.012,.021,.019,.010],.008)
# hips
for k,(a,b,c) in enumerate([((.03,1.03),(.085,1.005),(.135,.955)),((.022,.985),(.085,.955),(.135,.905)),((.022,.94),(.08,.905),(.125,.865))]):
    m('glutes',[BK(*a),BK(*b),BK(*c)],[.022,.034,.020],.010)
m('gmed',[BK(.085,1.075),SD(-.03,1.03),SD(.0,.975)],[.018,.030,.014],.008)
# thigh
m('hipflex',[SD(.035,1.02),UL(.06,48),UL(.24,38)],[.008,.016,.006],.006)
m('rf',[UL(.06,22),UL(.32,10),UL(.58,4),UL(.82,2)],[.013,.034,.032,.010],.013)
m('quads',[UL(.10,68),UL(.38,62),UL(.66,52),UL(.89,36)],[.018,.041,.038,.012],.014)
m('quads',[UL(.46,-38),UL(.68,-46),UL(.84,-46),UL(.97,-34)],[.012,.030,.032,.012],.015)
m('sart',[UL(.05,28),UL(.24,-22),UL(.46,-62),UL(.72,-88),UL(1.0,-100)],[.009,.010,.010,.010,.007],.005)
m('adductors',[UL(.02,-48),UL(.18,-62),UL(.36,-78)],[.018,.027,.010],.008)
m('adductors',[UL(.06,-100),UL(.26,-104),UL(.55,-104)],[.020,.030,.010],.008)
m('knee',[UL(.95,2),UL(1.02,2),LL(.045,4)],[.020,.026,.018],.009)
m('ptendon',[LL(.05,4),LL(.12,6)],[.013,.009],.006)
m('itb',[UL(.12,92),UL(.5,92),UL(.95,85)],[.016,.012,.007],.004)
m('hams',[UL(.14,158),UL(.45,150),UL(.72,140),UL(1.0,118)],[.020,.034,.028,.010],.012)
m('hams',[UL(.14,-168),UL(.45,-166),UL(.72,-158),UL(1.0,-128)],[.020,.030,.025,.009],.010)
# lower leg
m('calves',[LL(-.02,-160),LL(.16,-142),LL(.32,-138),LL(.47,-152)],[.013,.030,.030,.010],.011)
m('calves',[LL(-.02,160),LL(.15,146),LL(.28,144),LL(.42,154)],[.013,.028,.027,.010],.010)
m('soleus',[LL(.22,108),LL(.45,118),LL(.7,150)],[.010,.016,.008],.006)
m('soleus',[LL(.3,-92),LL(.48,-104),LL(.7,-145)],[.010,.016,.008],.006)
m('shins',[LL(.04,28),LL(.25,24),LL(.5,18),LL(.8,-5)],[.012,.018,.014,.007],.007)
m('shins',[LL(.06,68),LL(.3,66),LL(.6,68),LL(.85,85)],[.010,.014,.012,.006],.006)
names=[];
for q in M:
    if q[0] not in names:names.append(q[0])
def spline(P,k=14):
    P=np.asarray(P,float);n=len(P);Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);o=[]
    for i in range(1,n):
        for u in np.arange(k)/k:
            a,b,c,e=Q[i-1:i+3];o.append(.5*(2*b+(c-a)*u+(2*a-5*b+4*c-e)*u*u+(3*b-a-3*c+e)*u**3))
    o.append(P[-1]);return np.array(o)
FAN={'chest','upperchest','lats','glutes','midtraps'}
nV=len(V);LIM=1.5
b1=np.full(nV,9.);b2=np.full(nV,9.);u1=np.full(nV,-1);id1=np.full(nV,-1);h1=np.zeros(nV);LAT=np.zeros(nV);LON=np.zeros(nV)
s1_=np.full(nV,9.);s2_=np.full(nV,9.)      # the two nearest strips, for the soft lines inside a fan
for iu,(n,pts,w,h) in enumerate(M):
    unit=1000+sorted(FAN).index(n if n!='upperchest' else 'upperchest') if n in FAN else iu
    C=spline(A[pts]);NC=spline(NA[pts]);NC/=np.linalg.norm(NC,axis=1,keepdims=True);w=np.interp(np.linspace(0,1,len(C)),np.linspace(0,1,len(w)),w)
    lo=C.min(0)-.075;hi=C.max(0)+.075;ix=np.where(((A>lo)&(A<hi)).all(1))[0]
    best=np.full(len(ix),9.);bi=np.zeros(len(ix),int);bd=np.zeros(len(ix))
    for k in range(len(C)):
        r=A[ix]-C[k];r=r-NA[ix]*(r*NA[ix]).sum(1,keepdims=True)*.8;q=np.linalg.norm(r,axis=1);x=q/w[k]
        u=x<best;best[u]=x[u];bi[u]=k;bd[u]=q[u]
    T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)
    r=A[ix]-C[bi];side=np.sign((r*np.cross(T[bi],NC[bi])).sum(1))
    face=np.clip(((NA[ix]*NC[bi]).sum(1)+.05)/.45,0,1);best=np.where(face>.02,best/np.maximum(face,.02)**.5,9.)
    hh=h*np.clip(w[bi]/w.max(),.35,1)**.6
    a=s1_[ix];s2_[ix]=np.where(best<a,a,np.minimum(s2_[ix],best));s1_[ix]=np.minimum(a,best)
    win=best<b1[ix];same=u1[ix]==unit
    b2[ix]=np.where(win&~same,b1[ix],np.where(~win&~same,np.minimum(b2[ix],best),b2[ix]))
    g_=ix[win];b1[g_]=best[win];u1[g_]=unit;id1[g_]=names.index(n);h1[g_]=hh[win];LAT[g_]=(side*bd)[win];LON[g_]=(bi/len(C))[win]
# smoothing along the mesh
E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]);E=np.vstack([E,E[:,::-1]]);dg=np.bincount(E[:,0],minlength=len(V))
def sm(x,k):
    for _ in range(k):
        x=.4*x+.6*(np.bincount(E[:,0],x[E[:,1]],len(V))/dg)
    return x
b1=np.minimum(b1,3);b2=np.minimum(b2,3);B1=sm(b1,2);B2=sm(np.minimum(b2,np.maximum(2*LIM-b1,b1)),2)
dn=np.clip((B2-B1)/(B1+B2+1e-6),0,1);inside=(b1<LIM).astype(float);INS=sm(inside,3)
dn=np.where(inside>0,dn,0);prof=np.clip(dn/.62,0,1)**.55
sd=np.clip((sm(s2_.clip(0,3),1)-sm(s1_.clip(0,3),1))/(s1_.clip(0,3)+s2_.clip(0,3)+1e-6),0,1);fan=np.isin(u1,range(1000,1010))
hs=sm(h1*inside,6)
H=prof*hs*np.where(fan,.90+.10*np.clip(sd/.4,0,1),1);raw=H.copy();H=sm(H,2);base=sm(raw,60)
D=(H-base)*1.5+base*.5
EDGE=1-np.clip(dn/.66,0,1)**.60
EDGE=np.maximum(EDGE,np.where(fan,.50*(1-np.clip(sd/.12,0,1)),0))
G=np.zeros((nV,len(names)));ok=inside>0;G[np.where(ok)[0],id1[ok]]=1
G=np.stack([sm(G[:,j],3) for j in range(G.shape[1])],1)
V2=V+N*D[:,None]
np.savez('body_hd.npz',V=V2,F=F,W=W,G=G.astype('f'),names=names,edge=sm(np.clip(EDGE,0,1),1).astype('f'),ins=INS.astype('f'),lat=LAT.astype('f'),lon=LON.astype('f'),fib=INS.astype('f'),V0=V.astype('f'),D=D.astype('f'),cav=np.clip((base-H)/.004,-1,1).astype('f'))
