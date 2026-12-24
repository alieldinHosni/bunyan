"""The end of each little finger was folded up in the base skin. The ring finger has the very same weave and is clean:
its shape is carried over point for point, sized and turned to the little finger. Writes handfix.npz."""
import numpy as np,json,os
from scipy.sparse import coo_matrix
z=np.load('dump/Bodyweight_Squat.npz');V=z['V0'].copy();F=z['F'];J=json.loads(str(z['joints']));n=len(V)
D=np.vstack([F[:,[a,b]] for a,b in((0,1),(1,2),(2,3),(3,0),(0,2),(1,3))]);A8=coo_matrix((np.ones(2*len(D)),(np.r_[D[:,0],D[:,1]],np.r_[D[:,1],D[:,0]])),shape=(n,n)).tocsr()
ed={}
near=np.zeros(n,bool)
for s in('.L','.R'):
    for f in(4,5):near|=np.linalg.norm(V-np.array(J['finger%d-2'%f+s][0]),axis=1)<.09
FI=np.where(near[F].all(1))[0]
for i in FI:
    q=F[i]
    for k in range(4):ed[(int(q[k]),int(q[(k+1)%4]))]=(int(q[(k+2)%4]),int(q[(k+3)%4]))
def bfs(src,mx):
    r=np.full(n,-1);r[src]=0;c=np.asarray(src);d=0
    while len(c) and d<mx:
        d+=1;x=np.unique(A8[c].indices);x=x[r[x]<0];r[x]=d;c=x
    return r
def walk(a,b,h,mx):   # carry the match across the weave, face by face
    m={a[0]:b[0],a[1]:b[1]};st=[(a,b)];seen={a}
    while st:
        (p,q),(u,v)=st.pop()
        if (p,q) not in ed or (u,v) not in ed:continue
        c,d=ed[(p,q)];e,g=ed[(u,v)]
        for x,y in((c,e),(d,g)):
            if m.setdefault(x,y)!=y:return None
        for pa,pb in(((q,c),(v,e)),((c,d),(e,g)),((d,p),(g,u))):
            pa,pb=pa[::-1],pb[::-1]
            if pa not in seen and max(h[pa[0]],h[pa[1]])<=mx:seen.add(pa);st.append((pa,pb))
    return m
ids=[];pos=[]
for s in('.L','.R'):
    g=bfs(np.where(np.linalg.norm(V-np.array(J['wrist'+s][0]),axis=1)<.03)[0],200);tips=[]
    for f in(4,5):
        nr=np.where(np.linalg.norm(V-np.array(J['finger%d-3'%f+s][1]),axis=1)<.03)[0];tips.append(nr[np.argmax(g[nr])])
    h4,h5=bfs([tips[0]],82),bfs([tips[1]],82);print(s,'tips',tips,'rings',np.bincount(h4[h4>=0])[20:24],np.bincount(h5[h5>=0])[20:24]);best=None
    a=next(k for k in ed if k[0]==tips[0]);C=[k for k in ed if k[0]==tips[1]]
    for b in C:
        m=walk(a,b,h4,78)
        if m is None:continue
        i4=np.array(list(m.keys()));i5=np.array(list(m.values()));k=(h4[i4]>=62)&(h4[i4]<=76);X,Y=V[i4[k]],V[i5[k]];cx,cy=X.mean(0),Y.mean(0);U,S,Vt=np.linalg.svd((X-cx).T@(Y-cy));R=Vt.T@np.diag([1,1,np.sign(np.linalg.det(Vt.T@U.T))])@U.T;sc=S.sum()/((X-cx)**2).sum();er=np.linalg.norm((X-cx)@R.T*sc+cy-Y,axis=1).mean()*1000;print('  match',len(m),'scale',sc.round(3),'error mm',er.round(2))
        if best is None or er<best[0]:best=(er,i4,i5,R,sc,cx,cy)
    er,i4,i5,R,sc,cx,cy=best;pr=(V[i4]-cx)@R.T*sc+cy;h=h4[i4];w=np.clip((74-h)/16,0,1);w=w*w*(3-2*w);k=h<=74
    print('  new tip',pr[h==0][0].round(4),'joint tip',np.array(J['finger5-3'+s][1]).round(4),'length mm',np.linalg.norm(pr[h==0][0]-np.array(J['finger5-1'+s][0]))*1000)
    ids.append(i5[k]);pos.append((V[i5]*(1-w[:,None])+pr*w[:,None])[k])
i=np.concatenate(ids);p=np.concatenate(pos);np.savez('handfix.npz',i=i,p=p.astype('f'));V[i]=p;np.save('../vfix.npy',V)
