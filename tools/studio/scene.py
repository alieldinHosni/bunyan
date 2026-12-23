import bpy,numpy as np,math
from mathutils import Vector
def reset(w,h,samples=32):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=samples
    s.cycles.use_denoising=True
    s.cycles.max_bounces=4;s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=2;s.cycles.transmission_bounces=0
    s.render.resolution_x=w;s.render.resolution_y=h;s.render.film_transparent=False
    s.view_settings.view_transform='AgX' ;s.render.use_persistent_data=True
    return s
def mesh(name,V,F,mat,smooth=True):
    me=bpy.data.meshes.new(name);V=np.asarray(V,'f');F=np.asarray(F)
    me.vertices.add(len(V));me.vertices.foreach_set('co',V.ravel())
    k=F.shape[1];me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.ravel().astype('i'))
    me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(0,F.size,k).astype('i'))
    me.update(calc_edges=True)
    if smooth:me.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
    if mat:me.materials.append(mat)
    ob=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(ob);return ob
def mat(name,col,rough=.5,metal=0,spec=.5):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;b.inputs['Specular IOR Level'].default_value=spec
    return m
def area(loc,target,size,power,col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=power;l.color=col
    o=bpy.data.objects.new('a',l);bpy.context.scene.collection.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def world(col,s):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(*col,1);bg.inputs[1].default_value=s
def camera(loc,target,fov):
    c=bpy.data.cameras.new('c');c.angle=math.radians(fov);o=bpy.data.objects.new('c',c);bpy.context.scene.collection.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.camera=o;return o
def shot(path):
    bpy.context.scene.render.filepath=path;bpy.ops.render.render(write_still=True)
