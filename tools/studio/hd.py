# the body at high resolution: Catmull-Clark twice, weights carried along
import bpy,pickle,numpy as np
d=pickle.load(open('body.pkl','rb'));P=d['P'];KEEP=d['KEEP'];nb=len(KEEP)
B=lambda a:np.stack([a[...,0],-a[...,2],a[...,1]],-1)   # app frame -> Blender (z up)
def sub(P,faces,W,levels):
    used=sorted({i for f in faces for i in f});rm={o:n for n,o in enumerate(used)}
    me=bpy.data.meshes.new('b');me.from_pydata([tuple(p) for p in P[used]],[],[[rm[i] for i in f] for f in faces]);ob=bpy.data.objects.new('b',me);bpy.context.scene.collection.objects.link(ob)
    K=W.shape[1]
    ats=[]
    for k in range(0,K,3):
        a=me.attributes.new('w%d'%k,'FLOAT_VECTOR','POINT');x=np.zeros((len(used),3));y=W[used][:,k:k+3];x[:,:y.shape[1]]=y;a.data.foreach_set('vector',x.ravel().astype('f'))
    m=ob.modifiers.new('s','SUBSURF');m.levels=levels;m.render_levels=levels
    dg=bpy.context.evaluated_depsgraph_get();e=ob.evaluated_get(dg).to_mesh()
    n=len(e.vertices);V=np.zeros(n*3,'f');e.vertices.foreach_get('co',V)
    WW=np.zeros((n,((K+2)//3)*3),'f')
    for k in range(0,K,3):
        t=np.zeros(n*3,'f');e.attributes['w%d'%k].data.foreach_get('vector',t);WW[:,k:k+3]=t.reshape(-1,3)
    F=np.zeros(len(e.polygons)*4,'i');e.polygons.foreach_get('vertices',F)
    bpy.data.objects.remove(ob)
    return V.reshape(-1,3),F.reshape(-1,4),WW[:,:K]
W=np.zeros((len(P),nb))
for i,a in enumerate(d['acc']):
    for b,w in a.items():W[i,KEEP.index(b)]=w
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
V,F,WW=sub(P,d['faces'],W,2)
WW=np.clip(WW,0,None);WW/=WW.sum(1,keepdims=True)
np.savez('hd.npz',V=V,F=F,W=WW.astype('f'));print(V.shape,F.shape)
