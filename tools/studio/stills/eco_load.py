import bpy,sys,math,time,json
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True);t=time.time()
bpy.ops.import_scene.gltf(filepath='/home/user/charleeh/ecorche/model/ecorche.glb');print('import',time.time()-t)
s=bpy.context.scene
obs=[o for o in s.objects if o.type=='MESH'];print(len(obs));data={}
for o in obs:
    e=dict(o.items());me=o.data;v=np.zeros(len(me.vertices)*3,'f');me.vertices.foreach_get('co',v);v=v.reshape(-1,3)@np.array(o.matrix_world)[:3,:3].T+np.array(o.matrix_world)[:3,3]
    me.calc_loop_triangles();f=np.zeros(len(me.loop_triangles)*3,'i');me.loop_triangles.foreach_get('vertices',f)
    c=None
    if me.color_attributes:
        a=me.color_attributes[0];q=np.zeros(len(a.data)*4,'f');a.data.foreach_get('color',q);q=q.reshape(-1,4)[:,:3]
        if a.domain=='CORNER':
            l=np.zeros(len(me.loops),'i');me.loops.foreach_get('vertex_index',l);c=np.zeros((len(v),3),'f');c[l]=q
        else:c=q
    data[e.get('name',o.name)]=(v.astype('f'),f.reshape(-1,3),c,e.get('layer'),e.get('source'),e.get('group'),e.get('tissue'))
import pickle;pickle.dump(data,open('eco/eco.pkl','wb'));A=np.vstack([d[0] for d in data.values()]);print(A.min(0),A.max(0),time.time()-t)
from collections import Counter
print(Counter((d[3],d[4]) for d in data.values()))
print([k for k,d in data.items() if d[3]=='superficial muscles' and not k.startswith('Right')])
print('ZA:',[k for k,d in data.items() if d[4]!='BodyParts3D' and not k.startswith('Right')])
