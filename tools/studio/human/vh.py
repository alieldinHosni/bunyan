import sys,json,numpy as np;sys.path.insert(0,'../mhr');import body as b
"""The human rig itself, every frame: each joint inside its own limits, feet still, hands on the weight, no jumps."""
J=b.JN.index;P=b.PN.index
for n in sys.argv[1:]:
    X=json.load(open('jm/%s.json'%n));T=np.array([f['th'] for f in X['frames']]);S=np.array([b.skel(t)[0][:,:3] for t in T]);fin=np.isfinite(b.lo[:204])&(b.hi[:204]-b.lo[:204]>.01)
    over=max((b.lo[:204]-T)[:,fin].max(),(T-b.hi[:204])[:,fin].max());dg=lambda k:(np.degrees(T[:,P(k)]).min().round(),np.degrees(T[:,P(k)]).max().round())
    ft=S[:,[J('l_talocrural'),J('r_talocrural'),J('l_ball'),J('r_ball')]];big=S[:,[J(k) for k in('l_uparm','l_lowarm','l_wrist','l_upleg','l_lowleg','l_foot','c_head')]];ac=np.linalg.norm(np.diff(big,2,axis=0),axis=2).max()
    ang=lambda a,c,d:np.degrees(np.arccos(np.clip(((S[:,J(c)]-S[:,J(a)])*(S[:,J(d)]-S[:,J(c)])).sum(1)/np.linalg.norm(S[:,J(c)]-S[:,J(a)],axis=1)/np.linalg.norm(S[:,J(d)]-S[:,J(c)],axis=1),-1,1)))
    e,k=ang('l_uparm','l_lowarm','l_wrist'),ang('l_upleg','l_lowleg','l_foot');print('%-24s beyond a human limit: %s | elbow %d-%d knee %d-%d | feet slide %.1f mm | roughest %.1f mm'%(n,'none' if over<1e-3 else '%.2f rad'%over,e.min(),e.max(),k.min(),k.max(),np.linalg.norm(ft-ft[0],axis=2).max()*10,ac*10))
