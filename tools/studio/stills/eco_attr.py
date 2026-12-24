import numpy as np
Z=dict(np.load('eco_rest.npz'));V=Z['V'].astype(float);off=Z['off'];n=len(V);uvw=np.zeros((n,3),'f')
A=Z['A'].astype(float)
for i in range(len(Z['names'])):
    s=slice(off[i],off[i+1]);v=A[s];c=v.mean(0);q=v-c;w,e=np.linalg.eigh(q.T@q);ax=e[:,2];u=q@ax;lo,hi=np.quantile(u,[.12,.88]);r=q-np.outer(u,ax);rad=np.linalg.norm(r,axis=1)
    a,b=rad[u<lo].mean() if (u<lo).any() else 1,rad[u>hi].mean() if (u>hi).any() else 1
    if b<a:a,b,u,ax=b,a,-u,-ax
    L=u.max()-u.min();ratio=b/max(a,1e-4)
    if ratio>1.25:   # a fan: the fibres run out from the narrow end
        ap=c+ax*(u.min()-L*min(.9,.55/(ratio-.95)));d=v-ap;R=np.linalg.norm(d,axis=1);d/=R[:,None];Rm=R.mean();uvw[s]=np.c_[R,d@e[:,1]*Rm,d@e[:,0]*Rm]
    else:uvw[s]=np.c_[u,q@e[:,1],q@e[:,0]]
col=Z['col'];br=col.max(1);sat=(col[:,0]-col[:,1])/np.maximum(col[:,0],1e-4)
print(np.percentile(br,[2,25,50,90]),np.percentile(sat,[2,25,50,75,95]))
Z['uvw']=uvw;np.savez('eco_rest.npz',**Z)
