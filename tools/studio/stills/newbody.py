import bpy,numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
f='../hbm/x/human-base-meshes-bundle-v1.4.1/human_base_meshes_bundle.blend'
with bpy.data.libraries.load(f) as (a,b):b.objects=['GEO-body_male_realistic','GEO-body_male_realistic.eye.L','GEO-body_male_realistic.eye.R']
sc=bpy.context.scene;out={}
for o in b.objects:
    sc.collection.objects.link(o)
    for m in o.modifiers:
        if m.type=='MULTIRES':m.levels=m.render_levels=3
bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
for k,o in zip(('b','el','er'),b.objects):
    e=o.evaluated_get(dg);me=e.to_mesh();v=np.zeros(len(me.vertices)*3,'f');me.vertices.foreach_get('co',v);v=v.reshape(-1,3)
    M=np.array(o.matrix_world);v=v@M[:3,:3].T+M[:3,3]
    n=np.zeros(len(me.vertices)*3,'f');me.vertices.foreach_get('normal',n);n=n.reshape(-1,3)
    me.calc_loop_triangles();t=np.zeros(len(me.loop_triangles)*3,'i');me.loop_triangles.foreach_get('vertices',t)
    A=lambda q:np.stack([-q[:,1],q[:,2],q[:,0]],1)
    out[k+'v']=A(v);out[k+'n']=A(n);out[k+'t']=t.reshape(-1,3);print(k,v.shape,out[k+'v'].min(0),out[k+'v'].max(0))
np.savez('new.npz',**out)
