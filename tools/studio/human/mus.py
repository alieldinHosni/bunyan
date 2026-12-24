import numpy as np,hashlib,time
"""Each superficial muscle as its own field on the skin: a smooth number that crosses one half exactly at the muscle's
edge, so the renderer can cut it sharp at any size; and the direction its fibres run."""
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
t=time.time();Z=np.load('eco_rest.npz');z=np.load('body_hd.npz');F=z['F'];V0=np.load('fit.npz')['V0'].astype(float);off=Z['off'];nm=[str(k) for k in Z['names']];lay=Z['layer'];idx=np.repeat(np.arange(len(nm)),np.diff(off))
E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]);E=np.vstack([E,E[:,::-1]]);n=len(V0);A=coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(n,n)).tocsr();A.data[:]=1;dg=np.asarray(A.sum(1)).ravel()
def sm(x,k):
    for _ in range(k):x=.4*x+.6*(A@x)/(dg if x.ndim==1 else dg[:,None])
    return x
keep=np.where((lay=='superficial muscles')&np.array(['fascia' not in k and 'retinac' not in k and 'Linea' not in k for k in nm]))[0];sel=np.where(np.isin(idx,keep)|((lay=='skeleton')[idx]&(Z['V'][:,1]<1.6)))[0]
kd=cKDTree(Z['V'][sel]);d,j=kd.query(V0,k=9,workers=-1);who=idx[sel][j];w=np.exp(-(d/.006)**2)+1e-6;w/=w.sum(1,keepdims=True)
pc=np.unique(who[:,0]);pc=pc[np.isin(pc,keep)];Fd=np.zeros((n,len(pc)),'f')
for a,p in enumerate(pc):Fd[:,a]=((who==p)*w).sum(1)
Fd=sm(Fd,9).astype('f');sat=1-np.clip((Z['col'][:,0]-Z['col'][:,1])/np.maximum(Z['col'][:,0],1e-4)/.88,0,1)
# fibre space: read from the nearest point of the winning muscle
top=pc[Fd.argmax(1)];uvw=np.zeros((n,3),'f');ten=np.zeros(n,'f')
for p in pc:
    v=np.where(top==p)[0];s=slice(off[p],off[p+1]);dd,jj=cKDTree(Z['V'][s]).query(V0[v],k=6);ww=1/(dd+.002)**2;ww/=ww.sum(1,keepdims=True);uvw[v]=(Z['uvw'][s][jj]*ww[...,None]).sum(1);ten[v]=(sat[s][jj]*ww).sum(1)
np.savez('mus.npz',Fd=Fd.astype('f2'),pc=np.array([nm[p] for p in pc]),uvw=uvw,ten=sm(ten,6));print(len(pc),round(time.time()-t,1),'s')
# the relief of the muscles themselves: how far each stands out under the skin
a=np.cross(V0[F[:,2]]-V0[F[:,0]],V0[F[:,3]]-V0[F[:,1]]);N=np.stack([np.bincount(F.ravel('F'),np.tile(a[:,k],4),n) for k in range(3)],1);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;N*=np.sign((N*(V0-V0.mean(0))).sum())
q=np.where((lay=='superficial muscles')[idx])[0];d,j=cKDTree(Z['V'][q]).query(V0-N*.003,k=16,workers=-1);e=Z['V'][q][j]-V0[:,None];h=(e*N[:,None]).sum(-1);la=np.sqrt(np.maximum((e**2).sum(-1)-h*h,0));w=np.exp(-(la/.0045)**2)*np.exp(-np.clip(-h-.012,0,1)/.004)+1e-9;H=(h*w).sum(1)/w.sum(1);H=np.clip(H,-.018,.006);rel=sm(H,3)-sm(H,70);np.save('relief.npy',np.clip(rel,-.006,.005));print('relief mm',np.percentile(rel*1000,[1,10,50,90,99]).round(1))
