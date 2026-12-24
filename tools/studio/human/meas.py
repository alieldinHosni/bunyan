import numpy as np,json,sys
z=np.load('dump/Master.npz');P,a=z['P'],z['armw'];c=np.load('dump/Master_cloth.npz')
w=lambda y,m,ax=2:(lambda q:q.max()-q.min())(P[m&(abs(P[:,1]-y)<.006)][:,ax]);al=np.ones(len(P),bool);tr=a<.05
sh=max(w(y,al) for y in np.arange(1.42,1.50,.01));ws=min(w(y,tr) for y in np.arange(1.12,1.24,.01));hd=z['hw']>.7;hh=np.ptp(P[hd][:,1]);hw_=np.ptp(P[hd][:,2]);H=P[:,1].max()
print('height %.3f shoulders %.3f waist %.3f head %.3f x %.3f'%(H,sh,ws,hw_,hh));print('shoulder/waist %.2f (photo 1.69)  shoulder/head %.2f (photo 2.64)  waist/head %.2f (photo 1.56)'%(sh/ws,sh/hw_,ws/hw_))
per=lambda p:np.linalg.norm(p-np.roll(p,-1,0),axis=1).sum()
print('leg rings cut/worn',[(round(per(c['V'][r]),3),round(per(c['P'][r]),3),round(c['P'][r][:,1].mean(),3)) for r in c['legL'][1::3]])
