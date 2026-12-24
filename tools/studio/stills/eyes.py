src=open('reg.py').read();exec(src[:src.index("x=np.zeros(len(LAB))")])
x=np.load('reg.npz')['x'];A,t,P=fk(x);h=I('head');o={}
raw=q['bv'].astype(float);cz=(raw[:,2].min()+raw[:,2].max())/2;R0=raw.copy();R0[:,2]-=cz;R0*=S0;dx=np.median(V[:,0])-np.median(R0[:,0])
for k in('el','er'):
    e=q[k+'v'].astype(float);e[:,2]-=cz;e=e*S0;e[:,0]+=dx;o[k]=np.linalg.solve(A[h],(e-t[h]).T).T;o[k+'t']=q[k+'t'];print(k,o[k].mean(0),np.ptp(o[k],0))
np.savez('eyes.npz',**o)
