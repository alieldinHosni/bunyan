"""sym.py NAME : for a pose that is the same on both sides, makes left the exact mirror of right (skin, eyes, shoes)"""
import sys,numpy as np
from scipy.spatial import cKDTree
f='dump/%s.npz'%sys.argv[1];z=dict(np.load(f,allow_pickle=True));M=np.array([1,1,-1])
for rest,posed in(('V0',('P','keys')),('eyeR',('eye',)),('shoeR',('shoe',))):
    d,j=cKDTree(z[rest]).query(z[rest]*M);ok=(d<.0015)[:,None]
    for k in posed:q=z[k];z[k]=np.where(ok,.5*(q+q[...,j,:]*M),q).astype(q.dtype)
    print(rest,'matched',ok.mean().round(3))
np.savez(f,**z)
