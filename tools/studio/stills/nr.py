import re,time,numpy as np
src=open('reg.py').read();exec(src[:src.index("x=np.zeros(len(LAB))")])
x=np.load('reg.npz')['x'];Y,M,P=lbs(x,V,W);Yp=Y.copy()
E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]);E=np.vstack([E,E[:,::-1]]);dg=np.bincount(E[:,0],minlength=len(V))
from scipy.sparse import csr_matrix
AD=csr_matrix((np.ones(len(E))/dg[E[:,0]],(E[:,0],E[:,1])),shape=(len(V),len(V)))
def sm(D,w,k):
    # confidence-weighted smoothing of the displacement
    a=D*w[:,None];b=w.copy()+1e-4
    for _ in range(k):a=AD@a;b=AD@b
    return a/b[:,None]
inside=np.zeros(len(V),bool)
t0=time.time()
fingw=np.clip(sum(W[:,i] for i,k in enumerate(KEEP) if k.startswith('finger')),0,1)
for it,(k,thr) in enumerate([(160,.06),(120,.05),(90,.04),(60,.035),(45,.03),(30,.025),(20,.02),(14,.02),(10,.015),(7,.012),(5,.01),(3,.008)]):
    n=nrm(Y)*sg;kk=8;D,q_=T.query(Y,k=kk);nd=(Nn[q_]*n[:,None]).sum(2);c=D+np.where(nd<.4,1,0);b=c.argmin(1);r=np.arange(len(V));t=q_[r,b];dd=D[r,b]
    v=N[t]-Y;pl=(v*Nn[t]).sum(1)[:,None]*Nn[t];v=pl+.25*(v-pl)
    w=np.where((nd[r,b]>=.4)&(dd<thr),1.,0.);w*=1-.85*fingw*(it<6)
    Y=Y+sm(v,w,k);print(it,'covered',w.mean().round(3),'med',np.median(dd[w>0]).round(5),round(time.time()-t0,1),flush=True)
# back to the skeleton's own rest pose
A=M;t_=np.einsum('vij,vj->vi',A,V);off=lbs(x,V,W)[0]-t_
R0=np.linalg.solve(A,(Y-off)[...,None])[...,0]
np.savez('fit.npz',V0=R0.astype('f'),Y=Y.astype('f'));print(R0.min(0),R0.max(0),'moved',np.quantile(np.linalg.norm(R0-V,axis=1),[.5,.9,.99]).round(3))
