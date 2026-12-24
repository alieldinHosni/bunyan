import sys;sys.path.insert(0,'/tmp/claude-0/s/778878865129/scratchpad/mhr')
import numpy as np,body as b
from scipy.spatial import cKDTree
"""Anything drawn on the athletic body (skin, eyes, cloth, shoes) rides the human rig: its joints, its limits, and its
own corrections of the flesh round each joint."""
S=lambda v:np.asarray(v,float)[...,[2,1,0]]*100;U=lambda v:np.asarray(v,float)[...,[2,1,0]]/100
fz=np.load('../mhr/fit0.npz');th0=fz['th'];V=b.rest(fz['idc']);P0,s0=b.pose(V,th0);_,jp0=b.skel(th0);C0=b.correct(jp0);NJ=len(b.JN)
WF=np.zeros((len(V),NJ));np.put_along_axis(WF,np.asarray(b.si),0,1)
for k in range(8):np.add.at(WF,(np.arange(len(V)),b.si[:,k]),b.sw[:,k])
f=b.F;a=np.cross(P0[f[:,1]]-P0[f[:,0]],P0[f[:,2]]-P0[f[:,0]]);N=np.stack([np.bincount(f.ravel('F'),np.tile(a[:,k],3),len(V)) for k in range(3)],1);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;N*=np.sign((N*(P0-P0.mean(0))).sum())
KT=cKDTree(P0);JS0=b.sm(s0,b.ibp);CA={}
def mats(js):
    q=b.nq(js[:,3:7]);x,y,z,w=q.T;R=np.stack([np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],-1),np.stack([2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],-1),np.stack([2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1)],1);A=np.zeros((len(q),3,4));A[:,:,:3]=R*js[:,7:,None];A[:,:,3]=js[:,:3];return A
A0=mats(JS0)
def bind(key,Pst,smooth=None,rigid=None):
    if key in CA:return CA[key]
    p=S(Pst)
    if rigid is not None:W=np.zeros((len(p),NJ));W[np.arange(len(p)),rigid]=1;c=(np.zeros((len(p),1),int),np.zeros((len(p),1)))
    else:
        d,j=KT.query(p,k=14,workers=-1);dv=p[:,None]-P0[j];side=(dv*N[j]).sum(-1);d2=d+np.where(side<-2.5,3,0);w=1/(d2+.35)**3;w/=w.sum(1,keepdims=True);W=np.zeros((len(p),NJ))
        for k in range(14):W+=w[:,k,None]*WF[j[:,k]]
        if smooth is not None:
            for k in np.where(W.max(0)>1e-3)[0]:W[:,k]=smooth(W[:,k])
            W/=W.sum(1,keepdims=True)
        c=(j[:,:6],w[:,:6]/w[:,:6].sum(1,keepdims=True))
    M=np.einsum('vk,kij->vij',W,A0);r=np.einsum('vij,vj->vi',np.linalg.inv(M[:,:,:3]),p-M[:,:,3]);use=np.where(W.max(0)>1e-6)[0];CA[key]=(r,W[:,use],use,c);return CA[key]
PIV=6.8;HEAD=[b.JN.index('c_head')]
for _i,_p in enumerate(b.par):
    if int(_p) in HEAD:HEAD.append(_i)
def state(th):
    s,jp=b.skel(np.array(th));A=mats(b.sm(s,b.ibp))
    # a skull turns on the top of the spine, at ear height; the rig's own pivot is a hand's breadth lower
    h,n=b.JN.index('c_head'),b.JN.index('c_neck');q=lambda S_,i,v:S_[i,:3]+b.rv(S_[i:i+1,3:7],v[None])[0]
    piv=s0[h,:3]+np.array([0,PIV,0]);inv=lambda S_,i,p:b.rv(S_[i:i+1,3:7]*np.array([-1,-1,-1,1]),(p-S_[i,:3])[None])[0]
    A[HEAD,:,3]+=q(s,n,inv(s0,n,piv))-q(s,h,inv(s0,h,piv));return A,b.correct(jp)-C0
def headpoint(th):   # where the skull turns, carried by the neck
    s,_=b.skel(np.array(th));h,n=b.JN.index('c_head'),b.JN.index('c_neck');v=b.rv(s0[n:n+1,3:7]*np.array([-1,-1,-1,1]),(s0[h,:3]+np.array([0,PIV,0])-s0[n,:3])[None]);return U(s[n,:3]+b.rv(s[n:n+1,3:7],v)[0])
def at(B,st):
    r,W,use,(j,w)=B;A,C=st;q=r+(C[j]*w[...,None]).sum(1);M=np.einsum('vk,kij->vij',W,A[use]);return U(np.einsum('vij,vj->vi',M[:,:,:3],q)+M[:,:,3])
