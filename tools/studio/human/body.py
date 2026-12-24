"""MHR body (Meta, Apache-2.0) evaluated in numpy."""
import numpy as np,os
D=os.path.dirname(os.path.abspath(__file__))+'/'
R=np.load(D+'assets/rig.npz')
def _npy(k):
    p=D+k+'.npy'
    if not os.path.exists(p):np.save(p,np.load(D+'assets/lod1.npz')[k])
    return np.load(p,mmap_mode='r')
base,shapes,corr,F,si,sw,uv,uvF=[_npy(k) for k in('base_shape','shape_vectors','corrective_blendshapes','faces','skin_indices','skin_weights','texcoords','texcoord_faces')]
JN=[str(x) for x in R['joint_names']];PN=[str(x) for x in R['parameter_names']];PT=R['parameter_transform'];off,pre,par=R['joint_offsets'],R['joint_prerotations'],R['joint_parents'];ibp=R['inverse_bind_pose'];fi,fs=R['fk_indices'],R['fk_sizes'];SI,SW_=R['0.sparse_indices'],R['0.sparse_weight']
lo=np.full(len(PN),-np.inf);hi=np.full(len(PN),np.inf)
lo[R['limit_parameter_index']]=R['limit_min'];hi[R['limit_parameter_index']]=R['limit_max']
nq=lambda q:q/np.linalg.norm(q,axis=-1,keepdims=True)
def qm(a,b):
    x1,y1,z1,w1=np.moveaxis(a,-1,0);x2,y2,z2,w2=np.moveaxis(b,-1,0)
    return np.stack([w1*x2+x1*w2+y1*z2-z1*y2,w1*y2-x1*z2+y1*w2+z1*x2,w1*z2+x1*y2-y1*x2+z1*w2,w1*w2-x1*x2-y1*y2-z1*z2],-1)
def rv(q,v):
    q=nq(q);a,s=q[...,:3],q[...,3:];c=np.cross(a,v);return v+2*(s*c+np.cross(a,c))
def eq(e):
    r,p,y=np.moveaxis(e,-1,0)*.5;cy,sy,cp,sp,cr,sr=np.cos(y),np.sin(y),np.cos(p),np.sin(p),np.cos(r),np.sin(r)
    return np.stack([sr*cp*cy-cr*sp*sy,cr*sp*cy+sr*cp*sy,cr*cp*sy-sr*sp*cy,cr*cp*cy+sr*sp*sy],-1)
def sm(a,b):return np.concatenate([a[...,:3]+a[...,7:]*rv(a[...,3:7],b[...,:3]),qm(nq(a[...,3:7]),nq(b[...,3:7])),a[...,7:]*b[...,7:]],-1)
def skel(theta):
    p=np.zeros(PT.shape[1]);p[:len(theta)]=theta;jp=(PT@p).reshape(-1,7);s=np.concatenate([jp[:,:3]+off,qm(pre,eq(jp[:,3:6])),2.0**jp[:,6:]],-1);k=0
    for n in fs:
        c,q=fi[0,k:k+n],fi[1,k:k+n];s[c]=sm(s[q],s[c]);k+=n
    return s,jp
def rest(idc,face=None):
    c=np.zeros(shapes.shape[0]);c[:len(idc)]=idc
    if face is not None:
        for i,v in face.items():c[45+i]=v
    return base+np.einsum('nvd,n->vd',shapes,c)
def correct(jp):
    e=jp[2:,3:6];c,s=np.cos(e),np.sin(e);cx,cy,cz=c.T;sx,sy,sz=s.T
    f=np.stack([cy*cz-1,cy*sz,-sy,-cx*sz+sx*sy*cz,cx*cz+sx*sy*sz-1,sx*cy],-1).ravel()   # first two columns
    h=np.zeros(3000);np.add.at(h,SI[0],SW_*f[SI[1]]);h=np.maximum(h,0);a=np.where(h>1e-6)[0];return np.einsum('nvd,n->vd',np.asarray(corr[a]),h[a]) if len(a) else 0
def pose(V,theta,corrective=True):
    s,jp=skel(theta);js=sm(s,ibp);P=V+(correct(jp) if corrective else 0);o=np.zeros_like(P)
    for k in range(si.shape[1]):
        w=np.asarray(sw[:,k])[:,None]
        t=js[si[:,k]];o+=w*(t[:,:3]+rv(t[:,3:7],t[:,7:]*P))
    return o,s
def th(**k):
    t=np.zeros(204)
    for a,v in k.items():t[PN.index(a)]=v
    return t
