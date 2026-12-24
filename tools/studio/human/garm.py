import sys,os,time,json,math
import numpy as np,bpy,scene as sc
from scipy.spatial import cKDTree,ConvexHull
B=lambda a:np.stack([np.asarray(a)[...,0],-np.asarray(a)[...,2],np.asarray(a)[...,1]],-1);iB=lambda a:np.stack([a[...,0],a[...,2],-a[...,1]],-1)
EASE=float(json.load(open('js/%s.json'%sys.argv[1])).get('ease',1))
HEM=float(json.load(open('js/%s.json'%sys.argv[1])).get('hem',.53))
def ring(P2,c,ang,ease):   # the hull of a slice, let out by the ease, met along each direction
    h=ConvexHull(P2);n,o=h.equations[:,:2],h.equations[:,2];r=[]
    for a in ang:
        d=np.array([math.cos(a),math.sin(a)]);k=n@d;m=k>1e-6;r.append(((-(n[m]@c+o[m])+ease)/k[m]).min())
    return c+np.array(r)[:,None]*np.stack([np.cos(ang),np.sin(ang)],1)
def pattern(K0,armw,al):
    N,G=96,15;P=K0;ok=armw<.05;yc=P[ok&(abs(P[:,2])<.012)&(P[:,1]>.6)&(P[:,1]<1.0)][:,1].min()-.008;yc=max(yc,.838);top=1.122
    hs=np.r_[top-np.array([0,.012,.024,.036]),np.linspace(top-.05,yc+.004,18)];V=[];rows=[];S=[]
    ang=np.linspace(0,2*np.pi,N,endpoint=False)
    for i,y in enumerate(hs):
        s=ok&(abs(P[:,1]-y)<.007);q=P[s][:,[0,2]];c=np.array([q[:,0].mean(),0]);e=.0035 if i<4 else .006+.013*EASE*min(1,(i-3)/7);R=ring(q,c,ang,e);tilt=-.046*(np.cos(ang)*.5+.5)*max(0,1-i/8);rows.append(np.arange(N)+len(V)*1);V+=[[x,y+t,z] for (x,z),t in zip(R,tilt)]
    V=np.array(V);last=rows[-1];f0,b0=V[last[0]],V[last[N//2]];gs=np.arange(G)+len(V);tt=(np.arange(G)+1)/(G+1);g=b0+(f0-b0)*tt[:,None];g[:,1]-=.012*np.sin(np.pi*tt);g[:,2]=0;V=np.vstack([V,g])
    F=[]
    for a,b in zip(rows[:-1],rows[1:]):F+=[[a[i],a[(i+1)%N],b[(i+1)%N],b[i]] for i in range(N)]
    legs={}
    for sd in(1,-1):
        first=np.r_[last[np.arange(0,N//2+1)] if sd>0 else last[(-np.arange(0,N//2+1))%N],gs];n=len(first)
        lk=ok&(P[:,2]*sd>0);ylo=np.interp(HEM,[0,1],[P[lk][:,1].max(),0]);kn=.50;hem=yc-(yc-kn)*HEM;ys=np.linspace(yc-.012,hem,max(8,int((yc-hem)/.0115)));prev=first
        q=P[lk&(abs(P[:,1]-ys[0])<.007)][:,[0,2]];c0=(q.min(0)+q.max(0))/2;phi=np.unwrap(np.arctan2(V[first][:,2]-c0[1],V[first][:,0]-c0[0]));un=np.linspace(phi[0],phi[0]+sd*2*np.pi,n,endpoint=False);legs[sd]=[first]
        rp_=None
        for j,y in enumerate(ys):
            u=(j+1)/len(ys);q=P[lk&(abs(P[:,1]-y)<.007)][:,[0,2]];c=(q.min(0)+q.max(0))/2;m=min(1,u*1.6);R=ring(q,c,phi*(1-m)+un*m,(.014+.017*u)*(.35+.65*EASE))
            rd_=np.linalg.norm(R-c,axis=1);rd_=np.maximum(rd_,rp_*1.003) if j>0 and m>=1 and rp_ is not None else rd_;rp_=rd_ if m>=1 else None;R=c+(R-c)/np.linalg.norm(R-c,axis=1,keepdims=True)*rd_[:,None]   # the leg falls straight, it never narrows to the hem
            R[:,1]=np.where(R[:,1]*sd<.0035,.0035*sd,R[:,1]);row=np.arange(n)+len(V);V=np.vstack([V,np.c_[R[:,0],np.full(n,y),R[:,1]]])
            F+=[[prev[i],prev[(i+1)%n],row[(i+1)%n],row[i]][::sd] for i in range(n)];prev=row;legs[sd].append(row)
    return V,np.array(F),rows,legs
def drape(z,log=print):
    t0=time.time();K=z['keys'].astype(float);K0=K[0];V,F,rows,legs=pattern(K0,z['armw'],z['al'])
    # the body the cloth meets: waist to knee, thinned
    y=K0[:,1];sel=(y>.40)&(y<1.24)&(z['armw']<.3);FF=z['F'];ff=FF[sel[FF].all(1)];u=np.unique(ff);r=np.full(len(K0),-1);r[u]=np.arange(len(u))
    s=sc.reset(64,64,1);bt=sc.mesh('tmp',B(K0[u]),r[ff],None);dm=bt.modifiers.new('d','DECIMATE');dm.ratio=.22;me=bt.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();lv=np.zeros(len(me.vertices)*3,'f');me.vertices.foreach_get('co',lv);me.calc_loop_triangles();lt=np.zeros(len(me.loop_triangles)*3,'i');me.loop_triangles.foreach_get('vertices',lt);lt=lt.reshape(-1,3);near=cKDTree(K0[u]).query(iB(lv.reshape(-1,3).astype(float)))[1];bpy.data.objects.remove(bt);full=u;u=u[near]
    Kf=K[-1];_a=np.cross(K0[u][lt[:,1]]-K0[u][lt[:,0]],K0[u][lt[:,2]]-K0[u][lt[:,0]]);inw=(_a*(K0[u][lt].mean(1)-[0,K0[u][:,1].mean(),0])*[1,0,1]).sum()<0;log('flip',inw);lt=lt[:,::-1] if inw else lt;bo=sc.mesh('col',B(Kf[u]),lt,None)
    # the cloth is dressed on him in the pose itself: each point keeps its place over the skin, then is let go
    def nrm(V_,T):
        a=np.cross(V_[T[:,2]]-V_[T[:,0]],V_[T[:,3]]-V_[T[:,1]]);n=np.stack([np.bincount(T.ravel('F'),np.tile(a[:,k],4),len(V_)) for k in range(3)],1);return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
    N0,Nf=nrm(K0,FF),nrm(Kf,FF);sg=np.sign((N0*(K0-K0.mean(0))).sum());N0*=sg;Nf*=sg;leg=np.zeros(len(V),int);leg[np.concatenate(legs[1][1:])]=1;leg[np.concatenate(legs[-1][1:])]=-1;S0=np.zeros((len(V),3))
    for side in(0,1,-1):
        v=np.where(leg==side)[0];cand=full if side==0 else full[K0[full][:,2]*side>-.004];kt=cKDTree(K0[cand]);d,j=kt.query(V[v],k=40);j=cand[j];w=np.exp(-((d-d[:,:1])/.016)**2);w/=w.sum(1,keepdims=True)
        # carry each offset with the turn of the skin beneath it
        A0=np.zeros((len(v),3))
        for i in range(len(v)):
            a_,b_=K0[j[i]],Kf[j[i]];wa=w[i][:,None];ca,cb=(a_*wa).sum(0),(b_*wa).sum(0);H=((a_-ca)*wa).T@(b_-cb)+((N0[j[i]]*wa).T@Nf[j[i]])*3e-4;U,_,Vt=np.linalg.svd(H);R=Vt.T@np.diag([1,1,np.sign(np.linalg.det(Vt.T@U.T))])@U.T;A0[i]=cb+R@(V[v[i]]-ca)
        S0[v]=A0
    e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]);e=np.vstack([e,e[:,::-1]]);dg=np.bincount(e[:,0],minlength=len(V))[:,None];pinv=np.concatenate(rows[:3]+legs[1][-3:]+legs[-1][-3:]);kb=cKDTree(Kf[full])
    for it in range(14):
        q=np.stack([np.bincount(e[:,0],S0[e[:,1],k],len(V)) for k in range(3)],1)/dg;keepp=S0[pinv].copy();S0=S0*.5+q*.5;S0[pinv]=keepp;_,j=kb.query(S0);j=full[j];o=((S0-Kf[j])*Nf[j]).sum(1);S0+=Nf[j]*np.clip(.0065-o,0,.03)[:,None]
    chk=lambda S,t:(lambda dj:log(t,'outside mm',np.percentile(((S-Kf[full[dj[1]]])*Nf[full[dj[1]]]).sum(1)*1000,[0,5,25,50,95]).round(1),'edge stretch',np.percentile(np.linalg.norm(S[e[:,0]]-S[e[:,1]],axis=1)/np.linalg.norm(V[e[:,0]]-V[e[:,1]],axis=1),[1,50,99]).round(2)))(kb.query(S));chk(S0,'worn')
    go=sc.mesh('sh',B(S0),F,None);go.shape_key_add(name='worn');rk=go.shape_key_add(name='cut');rk.data.foreach_set('co',B(V).astype('f').ravel());rk.value=0
    cm=bo.modifiers.new('c','COLLISION');bo.collision.thickness_outer=.003;bo.collision.thickness_inner=.03;bo.collision.cloth_friction=12;bo.collision.damping=.6;bo.collision.use_culling=False
    vg=go.vertex_groups.new(name='pin')
    for i,row in enumerate(rows[:5]):vg.add([int(q) for q in row],[1,1,1,.85,.35][i],'REPLACE')
    cl=go.modifiers.new('cloth','CLOTH');c=cl.settings;c.quality=8;c.mass=.24;c.tension_stiffness=c.compression_stiffness=18;c.shear_stiffness=6;c.bending_stiffness=.07;c.tension_damping=c.compression_damping=c.shear_damping=8;c.bending_damping=.6;c.air_damping=1.2;c.vertex_group_mass='pin';c.pin_stiffness=1;c.rest_shape_key=rk
    q=cl.collision_settings;q.collision_quality=3;q.distance_min=.0035;q.use_self_collision=True;q.self_distance_min=.003;q.self_friction=4
    END=int(os.environ.get('SETTLE','42'));cl.point_cache.frame_start=1;cl.point_cache.frame_end=END;sn=bpy.context.scene;sn.frame_start=1;sn.frame_end=END
    for f in range(1,END+1):sn.frame_set(f)
    ev=go.evaluated_get(bpy.context.evaluated_depsgraph_get());o=np.zeros(len(V)*3,'f');ev.data.vertices.foreach_get('co',o);P=iB(o.reshape(-1,3).astype(float));chk(P,'settled');np.save('dump/s0.npy',S0);log('cloth',len(V),'verts',round(time.time()-t0,1),'s')
    return V,F,rows,legs,P
if __name__=='__main__':
    n=sys.argv[1];z=np.load('dump/%s.npz'%n);V,F,rows,legs,P=drape(z);np.savez('dump/%s_cloth.npz'%n,V=V,F=F,P=P,rows=np.array(rows),legL=np.array(legs[1]),legR=np.array(legs[-1]))
    print('rest',V.min(0).round(3),V.max(0).round(3),'posed',P.min(0).round(3),P.max(0).round(3))
