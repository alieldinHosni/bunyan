import numpy as np,bpy,math,scene as sc
from mathutils.bvhtree import BVHTree
from mathutils import Vector
"""A court sneaker in the left foot's own frame: x heel to toe, y up, w outward. Returned as meshes with attributes."""
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def frame(sr):
    L=sr[sr[:,2]>0];lo=L[L[:,1]<.03];q=lo[:,[0,2]];c=q.mean(0);w,e=np.linalg.eigh(np.cov((q-c).T));a=e[:,1]*np.sign(e[0,1]);A=np.array([[a[0],0,a[1]],[0,1,0],[-a[1],0,a[0]]]);o=np.array([c[0],0,c[1]]);p=(L-o)@A.T;o=o+A.T@np.array([p[:,0].min(),0,0]);return A,o
def build(sr,st):
    A,o=frame(sr);il=np.where(sr[:,2]>0)[0];r=np.full(len(sr),-1);r[il]=np.arange(len(il));T=r[st];T=T[(T>=0).all(1)];P=(sr[il]-o)@A.T;LN=P[:,0].max()
    ob=sc.mesh('t',P,T,None);m=ob.modifiers.new('s','SUBSURF');m.levels=2;ev=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data;v=np.zeros(len(ev.vertices)*3,'f');ev.vertices.foreach_get('co',v);V=v.reshape(-1,3).astype(float);f=np.zeros(len(ev.loops),'i');ev.loops.foreach_get('vertex_index',f);F=f.reshape(-1,4);bpy.data.objects.remove(ob)
    n=np.zeros_like(V);a=np.cross(V[F[:,2]]-V[F[:,0]],V[F[:,3]]-V[F[:,1]])
    for k in range(4):np.add.at(n,F[:,k],a)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;n*=np.sign((n*(V-V.mean(0))).sum());x=V[:,0]/LN;V[:,1]+=.0105*ss(.80,.93,x)*ss(.016,.032,V[:,1]);y=V[:,1];top=V[:,1].max()
    # outline of the sole
    lo=V[y<.034];xs=np.linspace(.004,LN-.004,60);hi_=np.array([lo[abs(lo[:,0]-q)<.006][:,2].max() for q in xs]);lo_=np.array([lo[abs(lo[:,0]-q)<.006][:,2].min() for q in xs]);k=np.ones(5)/5
    hi_=np.convolve(np.pad(hi_,2,'edge'),k,'valid');lo_=np.convolve(np.pad(lo_,2,'edge'),k,'valid');c=np.vstack([np.c_[xs,hi_],np.c_[xs[::-1],lo_[::-1]]]);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.vstack([c,c[:1]]),axis=0),axis=1))];M=220;t=np.linspace(0,d[-1],M,endpoint=False);cl=np.vstack([c,c[:1]]);O=np.c_[np.interp(t,d,cl[:,0]),np.interp(t,d,cl[:,1])]
    for _ in range(5):O=.5*O+.25*(np.roll(O,1,0)+np.roll(O,-1,0))
    tn=np.roll(O,-1,0)-np.roll(O,1,0);no=np.c_[tn[:,1],-tn[:,0]];no/=np.linalg.norm(no,axis=1,keepdims=True);no*=np.sign((no*(O-O.mean(0))).sum())
    ht=lambda q:.0305-.0035*ss(.15,.55,q)-.0055*ss(.80,1.0,q)                      # cupsole: higher at heel and toe
    sp=.007*ss(.78,1.04,O[:,0]/LN)                                                   # toe spring
    rows=[(0,-.0045),(.0012,-.0012),(.004,.0016),(.0052,.0016),(.0060,.0008),(.0075,.0024),(.5,.0034),(.86,.0030),(.96,.0020),(1.,-.0004),(1.,-.0040),(.90,-.0060)];SV=[];SH=[]
    for h,off in rows:
        H=ht(O[:,0]/LN);yy=(h*H if h>.02 else np.full(M,h))+sp*(1 if h<=1 else 1)*.8;q=O+no*off;SV.append(np.c_[q[:,0],yy,q[:,1]]);SH.append(np.full(M,h if h>.02 else h/.0305))
    SV.append(np.tile([[LN/2,.001,O[:,1].mean()]],(1,1)));nv=len(rows)*M;SF=[[i*M+j,i*M+(j+1)%M,(i+1)*M+(j+1)%M,(i+1)*M+j] for i in range(len(rows)-1) for j in range(M)]+[[nv,(j+1)%M,j,j] for j in range(M)]
    S=dict(V=np.vstack(SV),F=np.array(SF),h=np.r_[np.concatenate(SH),0],arc=np.r_[np.tile(t,len(rows)),0])
    # panels laid over the upper
    w=V[:,2];cx=np.interp(V[:,0],xs,(hi_+lo_)/2);ww=w-cx;aw=abs(ww);edge=ht(x);up=ss(.0,.004,y-edge+.004)
    mud=ss(0,.0022,(edge+.017+.020*ss(.60,.98,x))-y)*ss(.44,.47,x)                    # guard round the toe
    eye_=ss(0,.002,x-.36+.0*y)*ss(0,.012,.70-x)*ss(0,.0022,.0365-aw+.10*np.clip(.50-x,0,1)*.1)*ss(0,.002,aw-.0175)*ss(.056,.062,y)
    hc=ss(0,.008,.17+.9*(y-.03)*.6-x)*ss(0,.0022,.083-y);tab=ss(0,.008,.105-x)*ss(0,.002,y-.083);col=ss(0,.003,y-(.092+.018*ss(.30,.05,x)))*ss(.42,.36,x)
    band=ss(0,.007,.045-abs(x-(.285+1.55*(y-.055))))*ss(.032,.036,y)*ss(.090,.084,y)*ss(.02,.024,aw)      # a plain midfoot strap panel, no mark
    tong=ss(.0175,.0160,aw)*ss(.30,.34,x)*ss(.72,.68,x)*ss(.052,.058,y);toe=ss(.70,.715,x)*(1-mud)*ss(.0,.003,y-edge-.012)
    band=band*0;V=V+n*(np.maximum.reduce([eye_,hc,tab])*.0019+col*.0030-tong*.0016)[:,None]*up[:,None]
    U=dict(V=V,F=F[(y>.018)[F].any(1)],mud=mud,eye=eye_,heel=hc,tab=tab,col=col,band=band,tong=tong,toe=toe,px=V[:,0],py=y,pw=ww)
    # laces: over the tongue from eye to eye
    bv=BVHTree.FromPolygons(V.tolist(),F.tolist());lac=[];eyl=[]
    def topy(a,b):
        h=bv.ray_cast(Vector((a,.3,b)),Vector((0,-1,0)));return h[0][1] if h[0] is not None else .06
    X_=np.linspace(.385,.665,7)*LN
    for i,q in enumerate(X_):
        c0=np.interp(q,xs,(hi_+lo_)/2);W=np.linspace(-.0262,.0262,11);lac.append(np.array([[q+.0035*np.sin(np.pi*(u+1)/2)*(1 if i%2 else -1)*0,topy(q,c0+b)+.0024+.0022*(1-(b/.0262)**2)-(.003 if abs(b)>.025 else 0),c0+b] for u,b in zip(W/.0262,W)]))
        if i<6:
            q2=X_[i+1]
            for sg in(1,-1):lac.append(np.array([[q+(q2-q)*u,topy(q+(q2-q)*u,c0+sg*.0235*(1-2*u))+.0016,c0+sg*.0235*(1-2*u)] for u in np.linspace(.04,.96,9)]))
        for sg in(1,-1):eyl.append([q,topy(q,c0+sg*.0268),c0+sg*.0268])
    # the bow
    q=X_[0]-.004;c0=np.interp(q,xs,(hi_+lo_)/2);y0=topy(q,c0)+.006
    for sg in(1,-1):
        lac.append(np.array([[q-.002+.016*np.sin(np.pi*u)*(1 if u<.5 else .55),y0+.007*np.sin(np.pi*u)-.010*u*(1-u)*2,c0+sg*(.036*np.sin(np.pi*u/1.0)**.8 if u<1 else 0)] for u in np.linspace(0,1,13)]))
        lac.append(np.array([[q+.030*u,topy(q+.030*u,c0+sg*(.004+.030*u))+.0030+.004*(1-u),c0+sg*(.004+.030*u)] for u in np.linspace(0,1,8)]))
    return dict(A=A,o=o,LN=LN,sole=S,upper=U,laces=lac,eyelets=np.array(eyl))
