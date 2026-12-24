import numpy as np,pickle,json,time
from scipy.spatial import cKDTree
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
js=open('m/js/data/mannequin/body.js').read();bs=json.loads(js[js.index('{'):js.rindex(';\nexport')])['bones']
z=np.load('body_hd.npz');V=z['V0'].astype(float);F=z['F'];W=z['W'].astype(float);d=pickle.load(open('body.pkl','rb'));KEEP=d['KEEP'];Jd=d['J']
par=[b['parent'] for b in bs];J=np.array([Jd[k][0] for k in KEEP],float);I=KEEP.index
q=np.load('new.npz');N=q['bv'].astype(float);Nn=q['bn'].astype(float);N[:,2]-=(N[:,2].min()+N[:,2].max())/2;S0=V[:,1].max()/N[:,1].max()*1.0
N*=S0;N[:,0]+=np.median(V[:,0])-np.median(N[:,0])
def nrm(V):
    a=V[F[:,2]]-V[F[:,0]];b=V[F[:,3]]-V[F[:,1]];f=np.cross(a,b);n=np.stack([np.bincount(F.ravel('F'),np.tile(f[:,k],4),len(V)) for k in range(3)],1);return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
n0=nrm(V);sg=np.sign((n0*(V-V.mean(0))).sum());n0*=sg
T=cKDTree(N)
DIR=lambda a,b:(lambda v:v/np.linalg.norm(v))(J[I(b)]-J[I(a)])
# name: (bones it moves, stretch bones, direction)
ROT=['upperarm01','lowerarm01','wrist','upperleg01','lowerleg01','foot']
ST={'clav':(['clavicle','shoulder01'],('clavicle.L','upperarm01.L')),'uarm':(['upperarm01','upperarm02'],('upperarm01.L','lowerarm01.L')),'farm':(['lowerarm01','lowerarm02'],('lowerarm01.L','wrist.L')),
 'thigh':(['upperleg01','upperleg02'],('upperleg01.L','lowerleg01.L')),'shin':(['lowerleg01','lowerleg02'],('lowerleg01.L','foot.L'))}
LAB=[r+str(i) for r in ROT for i in range(3)]+list(ST)+['spineS','neckS','neckP','spineP','headS','handS','tx','ty','tz_pelvis']
def fk(x):
    p=dict(zip(LAB,x));A=[None]*len(KEEP);Rw=[None]*len(KEEP);P=[None]*len(KEEP)
    for i,k in enumerate(KEEP):
        b,_,s=k.partition('.');m=-1 if s=='R' else 1;R=np.eye(3);S=np.eye(3)
        if b in ROT:
            v=np.array([p[b+'0'],p[b+'1'],p[b+'2']]);v=v*np.array([m,m,1]);R=Ro.from_rotvec(v).as_matrix()
        if b=='neck01':R=Ro.from_rotvec([0,0,p['neckP']]).as_matrix()
        if b=='spine03':R=Ro.from_rotvec([0,0,p['spineP']]).as_matrix()
        for n,(bb,(a,c)) in ST.items():
            if b in bb:
                u=DIR(a,c)*np.array([1,1,m]);S=np.eye(3)+(np.exp(p[n])-1)*np.outer(u,u)
        if b.startswith('spine'):S=np.diag([1,np.exp(p['spineS']),1])
        if b.startswith('neck'):S=np.diag([1,np.exp(p['neckS']),1])
        if b=='head':S=np.eye(3)*np.exp(p['headS'])
        if b=='pelvis':S=np.diag([1,1,np.exp(p['tz_pelvis'])])
        if b=='wrist' or b.startswith(('metac','finger')):S=np.eye(3)*np.exp(p['handS'])
        j=par[i]
        if j<0:Rw[i]=R;P[i]=J[i]+[p['tx'],p['ty'],0]
        else:Rw[i]=Rw[j]@R;P[i]=P[j]+A[j]@(J[i]-J[j])
        A[i]=Rw[i]@S
    A=np.array(A);P=np.array(P);return A,P-np.einsum('nij,nj->ni',A,J),P
def lbs(x,X,W):
    A,t,P=fk(x);M=np.einsum('vb,bij->vij',W,A);return np.einsum('vij,vj->vi',M,X)+W@t,M,P
rng=np.random.default_rng(1);L=np.where(V[:,2]>=-.01)[0]
bad=W[:,I('head')]>.8;fing=sum(W[:,i] for i,k in enumerate(KEEP) if k.startswith(('finger','metac')))>.5
idx=rng.choice(L[~bad[L]&~fing[L]],2200,False);idx=np.r_[idx,rng.choice(L[bad[L]],150,False),rng.choice(L[fing[L]],250,False)]
Vi,Wi=V[idx],W[idx]
NL=N[N[:,2]>=0];nl=NL[rng.choice(len(NL),1500,False)]
def res(x):
    Y,M,P=lbs(x,Vi,Wi);D,k=T.query(Y);v=Y-N[k];r=(v*Nn[k]).sum(1)  # point to plane
    a=np.r_[r,.3*D];b,_=cKDTree(Y).query(nl);return np.r_[a,.35*np.clip(b,0,.15),.01*np.array(x)]
x=np.zeros(len(LAB));t0=time.time()
for sc in(.05,.02,.008):
    o=least_squares(res,x,loss='soft_l1',f_scale=sc,max_nfev=14,x_scale=.1);x=o.x;Y,_,_=lbs(x,Vi,Wi);D,_=T.query(Y);print(sc,round(o.cost,4),'med',np.median(D).round(4),'p90',np.quantile(D,.9).round(4),round(time.time()-t0,1),flush=True)
print({k:round(float(v),3) for k,v in zip(LAB,x)});np.savez('reg.npz',x=x,N=N,Nn=Nn)
