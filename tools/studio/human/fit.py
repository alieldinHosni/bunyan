import sys,time;sys.path[:0]=['.','../studio']
import numpy as np,body as b,pickle
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
t0=time.time();S=lambda v:np.asarray(v,float)[...,[2,1,0]]*100
d=pickle.load(open('../studio/body.pkl','rb'));J=d['J'];z=np.load('../studio/body_hd.npz');FQ=z['F'];V0=S(np.load('../studio/fit.npz')['V0']);V0[:,1]-=V0[:,1].min()*0
tri=np.vstack([FQ[:,[0,1,2]],FQ[:,[0,2,3]]])
def nrm(V,T):
    a=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);n=np.stack([np.bincount(T.ravel('F'),np.tile(a[:,k],3),len(V)) for k in range(3)],1);return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
N0=nrm(V0,tri);N0*=np.sign((N0*(V0-V0.mean(0))).sum());kd=cKDTree(V0)
JT={'uparm':'upperarm01','lowarm':'lowerarm01','wrist':'wrist','upleg':'upperleg01','lowleg':'lowerleg01','foot':'foot'};jt=[];tg=[]
for a,c in JT.items():
    for s in('l','r'):jt.append(b.JN.index(s+'_'+a));tg.append(S(J[c+'.'+s.upper()][0]))
for f,n in((2,'index'),(3,'middle'),(5,'pinky'),(4,'ring')):
    for q in(1,2,3):
        for s in('l','r'):jt.append(b.JN.index('%s_%s%d'%(s,n,q)));tg.append(S(J['finger%d-%d.%s'%(f,q,s.upper())][0]))
for q in(1,2,3):
    for s in('l','r'):jt.append(b.JN.index('%s_thumb%d'%(s,q)));tg.append(S(J['finger1-%d.%s'%(q,s.upper())][0]))
jt=np.array(jt);tg=np.array(tg);wj=np.r_[np.full(12,1.),np.full(len(jt)-12,.8)]
PI=[i for i,n in enumerate(b.PN[:204]) if not n.startswith(('scale_eye','scale_r_','scale_l_index_','scale_l_middle_n','scale_l_ring_n','scale_l_pinky_n','scale_l_thumb_n')) and 'flexible' not in n or n in('spine2_rz_flexible','spine2_rx_flexible')]
PI=[i for i in PI if not(b.PN[i].startswith('scale_l_')) or b.PN[i] in('scale_l_hands',)]+[b.PN.index('scale_r_hands')]
rng=np.random.default_rng(0);ix=rng.choice(len(b.base),2600,replace=False);w8=np.asarray(b.sw)[ix];i8=np.asarray(b.si)[ix];bs=np.asarray(b.base)[ix];sh=np.asarray(b.shapes[:45])[:,ix]
def ev(x):
    th=np.zeros(204);th[PI]=x[:len(PI)];s,_=b.skel(th);js=b.sm(s,b.ibp);P=bs+np.einsum('nvd,n->vd',sh,x[len(PI):]);T=js[i8];o=(w8[...,None]*(T[...,:3]+b.rv(T[...,3:7],T[...,7:]*P[:,None]))).sum(1);return o,s
lo=np.r_[np.where(np.isfinite(b.lo[PI]),b.lo[PI],-60)-1e-3,np.full(45,-3.)];hi=np.r_[np.where(np.isfinite(b.hi[PI]),b.hi[PI],60)+1e-3,np.full(45,3.)];x=np.clip(np.zeros(len(lo)),lo,hi)
sc=np.array([.02 if 'scale' in b.PN[i] or i<3 and 0 else .0 for i in PI])
def res(x,wv,q=None,n=None):
    o,s=ev(x);r=[(s[jt,:3]-tg).ravel()*np.repeat(wj,3)*(1 if wv<.5 else .35),x[len(PI):]*.6,x[:len(PI)]*np.where(np.array(PI)<6,0,.8)]
    if wv:r.append(((o-q)*n).sum(1)*wv*.12);r.append((o-q).ravel()*wv*.02)
    return np.concatenate(r)
free=np.arange(len(x));
r=least_squares(lambda y:res(np.r_[y,np.zeros(45)],0),x[:len(PI)],bounds=(lo[:len(PI)],hi[:len(PI)]),max_nfev=14,x_scale=np.where(np.array(PI)<3,20,1.));x[:len(PI)]=r.x;print('joints',round(time.time()-t0,1),np.abs(ev(x)[1][jt,:3]-tg)[:12].max(1).round(1))
for it in range(5):
    o,_=ev(x);_,j=kd.query(o);q,n=V0[j],N0[j];r=least_squares(lambda y:res(y,1,q,n),x,bounds=(lo,hi),max_nfev=4,x_scale=np.r_[np.where(np.array(PI)<3,20,1.),np.ones(45)]);x=r.x;print(it,round(time.time()-t0,1),'mean mm',round(np.linalg.norm(ev(x)[0]-V0[kd.query(ev(x)[0])[1]],axis=1).mean()*10,1))
    if time.time()-t0>85:break
th=np.zeros(204);th[PI]=x[:len(PI)];np.savez('fit0.npz',th=th,idc=x[len(PI):]);print({b.PN[i]:round(v,2) for i,v in zip(PI,x) if abs(v)>.25})
