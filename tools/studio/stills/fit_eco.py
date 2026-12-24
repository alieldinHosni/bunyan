import pickle,numpy as np,time,poser as P
from scipy.spatial import cKDTree
from scipy.interpolate import RBFInterpolator
t0=time.time();D=pickle.load(open('../eco/eco.pkl','rb'));C=lambda v:np.stack([-v[:,1],v[:,2],v[:,0]],1).astype(float)
K,J,I=P.K,P.J,P.I
bone=lambda n:C(D[n][0])
hu=bone('Left humerus');ra=np.vstack([bone('Left radius'),bone('Left ulna')]);fe=bone('Left femur');ti=bone('Left tibia')
top=lambda v,h:v[v[:,1]>v[:,1].max()-h];bot=lambda v,h:v[v[:,1]<v[:,1].min()+h];mid=lambda v:(v.min(0)+v.max(0))/2
h=top(hu,.045);sh=mid(h);el=mid(bot(hu,.025));wr=mid(bot(ra,.02));f=top(fe,.06);hp=mid(f[f[:,2]<f[:,2].min()+.045]);kn=mid(bot(fe,.03));an=mid(bot(ti,.02))
print('eco joints',dict(sh=sh.round(3),el=el.round(3),wr=wr.round(3),hip=hp.round(3),knee=kn.round(3),ankle=an.round(3)))
# the body stands as the anatomical figure stands
u=P.nz(el-sh);fo=P.nz(wr-el);L1=np.linalg.norm(J['lowerarm01.L'][0]-J['upperarm01.L'][0]);L2=np.linalg.norm(J['wrist.L'][0]-J['lowerarm01.L'][0])
S0=np.array([.02,1.475,.23]);g=S0+u*L1+fo*(L2+.085)
pole=el-(sh+wr)/2;ank=.13
M,dn=P.build(dict(P.STAND,leg=dict(foot=(0,ank),yaw=10),arm=dict(at=g,ax=P.nz(np.array([.25,0,1])),pole=pole if np.linalg.norm(pole)>.004 else (-1,0,.3),r=.0,ext=0)))
z=np.load('body_hd.npz');W=z['W'].astype(float);F=z['F'];V0=np.load('fit.npz')['V0'].astype(float)
def lbs(V,W,M):
    A=np.einsum('vk,kij->vij',W,M);return np.einsum('vij,vj->vi',A,np.c_[V,np.ones(len(V))])[:,:3],A
B,_=lbs(V0,W,M);pj=lambda k,e=0:(M[I(k)]@np.r_[J[k][e],1])[:3]
tri=np.vstack([F[:,[0,1,2]],F[:,[0,2,3]]])
def nrm(V,T):
    a=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);n=np.stack([np.bincount(T.ravel('F'),np.tile(a[:,k],3),len(V)) for k in range(3)],1);return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
BN=nrm(B,tri);BN*=np.sign((BN*(B-B.mean(0))).sum())
# joints first
src=[];dst=[]
def pair(a,b):src.append(a);dst.append(b)
sk=bone([k for k in D if 'skull' in k.lower() or 'frontal bone' in k.lower() or 'parietal' in k.lower()][0]);allb=np.vstack([C(d[0]) for d in D.values() if d[3]=='skeleton'])
for s in(1,-1):
    m=np.array([1,1,s]);
    for a,b in((sh,pj('upperarm01.L')),(el,pj('lowerarm01.L')),(wr,pj('wrist.L')),(hp,pj('upperleg01.L')),(kn,pj('lowerleg01.L')),(an,pj('foot.L'))):
        pair(a*m,b*m)
        for o in np.eye(3)*.05:pair((a+o)*m,(b+o*1.06)*m);pair((a-o)*m,(b-o*1.06)*m)
th=allb[abs(allb[:,2])<.02]
# the trunk by its height: matched at the crown, chin, collar bones, crotch
Bh=B[W[:,I('head')]>.8];pair([mid(allb[allb[:,1]>allb[:,1].max()-.12])[0],allb[:,1].max()+.006,0],[mid(Bh[Bh[:,1]>Bh[:,1].max()-.12])[0],Bh[:,1].max(),0])
R=RBFInterpolator(np.array(src),np.array(dst),kernel='linear',smoothing=1e-4,degree=1)
names=[k for k,d in D.items() if d[3]!='skeleton' or d[6]!='eye'];off=[0];Vs=[];Fs=[];Cs=[]
for k in names:
    v=C(D[k][0]);Fs.append(D[k][1]+off[-1]);Vs.append(v);off.append(off[-1]+len(v));Cs.append(D[k][2] if D[k][2] is not None else np.ones((len(v),3)))
E0=np.vstack(Vs);T=np.vstack(Fs);col=np.vstack(Cs);E=R(E0);print('rbf',round(time.time()-t0,1),E.min(0).round(3),E.max(0).round(3),B.min(0).round(3),B.max(0).round(3))
# then the outer muscles are laid just under the skin, softly, three times
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
mus=np.zeros(len(E),bool)
for i,k in enumerate(names):
    if D[k][3]=='superficial muscles':mus[off[i]:off[i+1]]=True
kb=cKDTree(B);rng=np.random.default_rng(1)
lim=(W[:,I('head')])
for it,(sg,dep) in enumerate(((.05,.004),(.034,.0035),(.024,.003),(.017,.003))):
    bv=BVHTree.FromPolygons(E.tolist(),T.tolist());ix=rng.permutation(np.where(mus)[0])[:42000];d_,j=kb.query(E[ix],k=1);n=BN[j];out=np.zeros(len(ix),bool)
    for a,(q,m_) in enumerate(zip(E[ix],n)):
        h_=bv.ray_cast(Vector(q+m_*.0015),Vector(m_),.12);out[a]=h_[0] is None
    q=E[ix][out];j=j[out];n=n[out];sd=((q-B[j])*n).sum(1);dv=n*(-dep-sd)[:,None];bad=abs(sd)>.09;q,dv=q[~bad],dv[~bad];print(it,'outer',out.sum(),'depth mm',np.round(np.percentile(sd*1000,[5,50,95]),1))
    kq=cKDTree(q);dd,jj=kq.query(E,k=48,workers=-1);w=np.exp(-.5*(dd/sg)**2)+1e-9;E=E+(dv[jj]*w[...,None]).sum(1)/w.sum(1,keepdims=True)*np.exp(-np.clip(dd[:,0]-.03,0,1)/.05)[:,None]
print('fit',round(time.time()-t0,1))
dd,jj=kb.query(E,k=6,workers=-1);w=1/(dd+.004)**2;w/=w.sum(1,keepdims=True)
Wk=np.einsum('vk,vkb->vb',w,W[jj]) if len(E)*6*W.shape[1]<4e8 else sum(w[:,a,None]*W[jj[:,a]] for a in range(6))
A=np.einsum('vk,kij->vij',Wk,M);E1=np.einsum('vij,vj->vi',np.linalg.inv(A),np.c_[E,np.ones(len(E))])[:,:3]
np.savez('eco_rest.npz',V=E1.astype('f'),F=T.astype('i'),W=Wk.astype('f2'),col=col.astype('f'),off=np.array(off),names=np.array(names),layer=np.array([D[k][3] for k in names]),tissue=np.array([str(D[k][6]) for k in names]),A=E.astype('f'),B=B.astype('f'),M=M)
print('saved',round(time.time()-t0,1))
