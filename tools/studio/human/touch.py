import numpy as np,json,sys
from scipy.spatial import cKDTree
for n in sys.argv[1:]:
    z=np.load('dump/%s.npz'%n);V,P,F=z['V0'],z['P'],z['F'];J=json.loads(str(z['joints']));a=np.cross(P[F[:,2]]-P[F[:,0]],P[F[:,3]]-P[F[:,1]]);N=np.stack([np.bincount(F.ravel('F'),np.tile(a[:,k],4),len(P)) for k in range(3)],1);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;hd=np.where((z['hw']>.6)&(V[:,1]>1.56))[0];c=P[hd].mean(0);N*=np.sign(((P[hd]-c)*N[hd]).sum());T=cKDTree(P[hd]);o=[]
    for s,g in(('.L',1),('.R',-1)):
        w,e=np.array(J['wrist'+s][0]),np.array(J['lowerarm01'+s][0]);h=(z['armw']>.5)&(V[:,2]*g>0)&(((V-w)@(w-e))>0);d,j=T.query(P[h]);q=((P[h]-P[hd][j])*N[hd][j]).sum(1);o.append('%s nearest %.0f mm, inside %.0f%%, within 8 mm %.0f%%'%(s,q.min()*1000,(q<-.002).mean()*100,((q>-.002)&(q<.008)&(d<.012)).mean()*100))
    print(n,' | '.join(o))
