"""girth.py [NAME] : how even the two sides are, and the girth of each part against the others"""
import numpy as np,json,sys
from scipy.spatial import cKDTree,ConvexHull
z=np.load('dump/%s.npz'%(sys.argv[1] if len(sys.argv)>1 else 'Master'));V=z['V0'];J=json.loads(str(z['joints']));aw=z['armw']
d,j=cKDTree(V).query(V*[1,1,-1]);print('rest shape, left against right mm: mean %.2f  95%% %.2f  worst %.2f  one-to-one %s'%(d.mean()*1e3,np.percentile(d,95)*1e3,d.max()*1e3,(j[j]==np.arange(len(V))).mean().round(3)))
P=z['P'];dp=cKDTree(P).query(P*[1,1,-1])[0];print('posed mm: mean %.2f worst %.2f'%(dp.mean()*1e3,dp.max()*1e3))
def g(a,b,t,arm,R=.13):
    a,b=np.array(J[a][0]),np.array(J[b][0]);u=(b-a)/np.linalg.norm(b-a);c=a+(b-a)*t;q=V[((aw>.5) if arm else (aw<.05))&(np.sign(V[:,2])==np.sign(c[2]))];h=(q-c)@u;q=q[(abs(h)<.004)];q=q[np.linalg.norm(q-c,axis=1)<R];e1=np.cross(u,[1,0,0.]);e1/=np.linalg.norm(e1);e2=np.cross(u,e1);Q=np.c_[(q-c)@e1,(q-c)@e2];return ConvexHull(Q).area*100
for s in 'LR':
    U,F,W='upperarm01.','lowerarm01.','wrist.';r={'upper arm':max(g(U+s,F+s,t,1) for t in(.45,.55,.65)),'forearm':max(g(F+s,W+s,t,1) for t in(.12,.2,.28)),'wrist':min(g(F+s,W+s,t,1) for t in(.88,.94)),'thigh':g('upperleg01.'+s,'lowerleg01.'+s,.35,0,.16),'above knee':g('upperleg01.'+s,'lowerleg01.'+s,.85,0),'calf':max(g('lowerleg01.'+s,'foot.'+s,t,0) for t in(.2,.28,.36)),'ankle':min(g('lowerleg01.'+s,'foot.'+s,t,0) for t in(.8,.88))};print(s,{k:round(float(v),1) for k,v in r.items()},'forearm/arm %.2f calf/arm %.2f'%(r['forearm']/r['upper arm'],r['calf']/r['upper arm']))
