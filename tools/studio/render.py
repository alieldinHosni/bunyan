# render.py ID W H SAMPLES frames(comma|all) OUTDIR
import sys,os,json,pickle,time;sys.path.insert(0,'.')
import numpy as np,bpy,bmesh,scene as sc,math
ID,Wd,Hd,SP,FR,OUT=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5],sys.argv[6]
X=json.load(open('j/'+ID+'.json'));fr=X['frames'];os.makedirs(OUT,exist_ok=True)
fi=range(len(fr)) if FR=='all' else [int(i) for i in FR.split(',')]
B=lambda a:np.stack([np.asarray(a)[...,0],-np.asarray(a)[...,2],np.asarray(a)[...,1]],-1)
d=pickle.load(open('body.pkl','rb'));KEEP=d['KEEP'];J=d['J'];par={}
z=np.load('body_hd.npz');V=z['V'].astype(float);V0=z['V0'].astype(float);F=z['F'];W=z['W'].astype(float);G=z['G'];names=list(z['names'])
E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]);E=np.vstack([E,E[:,::-1]]);dg=np.bincount(E[:,0],minlength=len(V))
def sm(x,k):
    for _ in range(k):x=.4*x+.6*np.bincount(E[:,0],x[E[:,1]],len(x))/dg
    return x
s01=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ---- what lights: the app's muscle tags on the carved muscles
MAP={'chest':['chest','upperchest'],'frontdelt':['frontdelt'],'sidedelt':['sidedelt'],'reardelt':['reardelt'],'lats':['lats'],'traps':['traps','midtraps','lowtraps'],'lowerback':['lowerback'],
 'biceps':['biceps','brachialis'],'triceps':['triceps'],'forearms':['forearms'],'rf':['rf','hipflex'],'quads':['quads'],'hams':['hams'],'glutes':['glutes'],'gmed':['gmed'],'calves':['calves','soleus'],
 'abs':['abs'],'obliques':['obliques','serratus'],'soleus':['soleus'],'adductors':['adductors'],'neck':['neck']}
P1=np.zeros(len(V));P2=np.zeros(len(V))
for t,v in X['hl'].items():
    for q in MAP.get(t,[]):
        a=G[:,names.index(q)];(P1 if v>=.9 else P2)[:]=np.maximum(P1 if v>=.9 else P2,a)
# ---- the shorts are a tint over the muscles, the feet are bare
w=lambda *n:sum(W[:,KEEP.index(k)] for k in n)
hip=J['upperleg01.L'][0];kn=J['lowerleg01.L'][0];ax=(kn-hip)/np.linalg.norm(kn-hip);A=V0.copy();A[:,2]=abs(A[:,2])
al=(A-hip)@ax/np.linalg.norm(kn-hip)
armw=sum(W[:,i] for i,k in enumerate(KEEP) if k.startswith(('upperarm','lowerarm','wrist','finger','metac','shoulder')))
front=s01(-.02,.09,V0[:,0]);dW=(hip[1]+.075-.03*front)-V0[:,1];inS=np.minimum(dW,(.30-al)*np.linalg.norm(kn-hip));inS[armw>.1]=-1
def nrm(V,F):
    a=V[F[:,2]]-V[F[:,0]];b=V[F[:,3]]-V[F[:,1]];f=np.cross(a,b);n=np.stack([np.bincount(F.ravel('F'),np.tile(f[:,k],4),len(V)) for k in range(3)],1);return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
N0=nrm(V0,F);sg=np.sign((N0*(V0-V0.mean(0))).sum());N0*=sg
HD=J['head'][0];hc=V0-np.array([HD[0]+.019,HD[1]+.045,0]);hw=W[:,KEEP.index('head')]
lim=np.interp(hc[:,0],[-.12,-.06,-.02,.02,.045,.075,.1],[-.070,-.050,.004,.012,.046,.060,.064])
fd=np.interp(hc[:,0],[-.12,.02,.055,.08],[.075,.065,.022,.014]);hair=np.clip((hc[:,1]-lim+.012)/fd,0,1)**1.25*hw;ear=(abs(V0[:,2])>.071)&(hc[:,1]<.02)&(abs(hc[:,0]+.02)<.04);hair[ear]=0;hair=sm(hair,2)
E0=np.array(d['P'][np.unique(np.array(d['eyes']))]);ec=E0[E0[:,2]>0].mean(0);print('eye',ec,'head',HD)
q=A-ec;brow=np.exp(-((q[:,1]-(.0215-.18*np.clip(q[:,2]-.004,0,1)+.10*np.clip(-q[:,2],0,1)))/.0042)**2)*s01(-.024,-.014,q[:,2])*(1-s01(.018,.030,q[:,2]))*(V0[:,0]>ec[0]-.02)*hw
lips=np.exp(-((V0[:,1]-(ec[1]-.0685))/.0062)**2)*(1-s01(.014,.026,A[:,2]))*(V0[:,0]>ec[0]+.0)*hw
bodyF=F
# ---- skinning by dual quaternions: joints keep their volume
par=[-1]*len(KEEP)
import re
js=open('m/js/data/mannequin/body.js').read();bs=json.loads(js[js.index('{'):js.rindex(';\nexport')])['bones'];par=[b['parent'] for b in bs]
def dq(M):
    M=np.array(M).reshape(-1,4,4).transpose(0,2,1);q=np.zeros((len(M),4))
    from mathutils import Matrix
    for i,m in enumerate(M):
        q[i]=Matrix(m[:3,:3].tolist()).to_quaternion()
        if par[i]>=0 and q[i]@q[par[i]]<0:q[i]*=-1
    t=M[:,:3,3];w0,x0,y0,z0=q.T;tx,ty,tz=t.T
    e=.5*np.stack([-tx*x0-ty*y0-tz*z0,tx*w0+ty*z0-tz*y0,-tx*z0+ty*w0+tz*x0,tx*y0-ty*x0+tz*w0],1);return q,e
def skin(P,W,Q):
    q=W@Q[0];e=W@Q[1];l=np.linalg.norm(q,axis=1,keepdims=True);q=q/l;e=e/l
    u=q[:,1:];w0=q[:,:1];c=np.cross(u,P)+w0*P;r=P+2*np.cross(u,c)
    t=2*(w0*e[:,1:]-e[:,:1]*u+np.cross(u,e[:,1:]));return r+t
DD=z['D'].astype(float)+hair**2*.004+brow*.0006
own=np.clip(sum(W[:,KEEP.index(k)] for k in KEEP if k.startswith(('clavicle','shoulder','upperarm01','spine01','spine02','pelvis','upperleg01','root')))*1.2-.15,0,1)
own*=1-np.clip(W[:,KEEP.index('head')]*3,0,1);REST=np.stack([sm(V0[:,k],10) for k in range(3)],1);SH0=((V0-REST)*N0).sum(1)
QM=np.maximum.reduce([G[:,names.index(k)] for k in('quads','rf')])*np.clip(1-z['edge'],0,1);GM=G[:,names.index('glutes')]*np.clip(1-z['edge'],0,1)
hz=np.clip(sum(W[:,KEEP.index(k)] for k in('pelvis.L','pelvis.R','root','upperleg01.L','upperleg01.R'))*1.3-.2,0,1)*(1-s01(.05,.30,al))*s01(.06,-.03,V0[:,0]);hz=sm(hz,12)
RW=np.stack([sm(V0[:,k],45) for k in range(3)],1);SW0=((V0-RW)*N0).sum(1)
def pose(Q,f=0):
    P=skin(V0,W,Q);R=np.stack([sm(P[:,k],10) for k in range(3)],1);n_=nrm(R,F)*sg;R=R+n_*SH0[:,None];P=P+(R-P)*own[:,None];ff=f*1.0;R=np.stack([sm(P[:,k],45) for k in range(3)],1);n_=nrm(R,F)*sg;R=R+n_*(SW0*.9)[:,None];P=P+(R-P)*(hz*ff)[:,None]
    n_=nrm(P,F)*sg;return P+n_*(DD*(1-.55*hz*f)+f*(.007*QM+.006*GM))[:,None]
# ---- scene
s=sc.reset(Wd,Hd,SP);s.cycles.use_denoising='ND' not in os.environ;s.cycles.use_adaptive_sampling=False;sc.world((1,1,1),.42);s.render.film_transparent=True;s.view_settings.view_transform='Standard'
s.render.image_settings.file_format='PNG'
def attr(ob,n,x):
    a=ob.data.attributes.new(n,'FLOAT','POINT');a.data.foreach_set('value',np.asarray(x,'f'))
class NT:
    def __init__(s,m):s.t=m.node_tree;s.b=s.t.nodes['Principled BSDF']
    def at(s,n):a=s.t.nodes.new('ShaderNodeAttribute');a.attribute_name=n;return a.outputs['Fac']
    def math(s,op,a,b):
        n=s.t.nodes.new('ShaderNodeMath');n.operation=op
        for i,v in enumerate((a,b)):
            if v is None:continue
            if isinstance(v,(int,float)):n.inputs[i].default_value=v
            else:s.t.links.new(v,n.inputs[i])
        return n.outputs[0]
    def mix(s,f,a,b):
        n=s.t.nodes.new('ShaderNodeMix');n.data_type='RGBA';s.t.links.new(f,n.inputs[0])
        for i,v in ((6,a),(7,b)):
            if isinstance(v,tuple):n.inputs[i].default_value=(*v,1)
            else:s.t.links.new(v,n.inputs[i])
        return n.outputs[2]
    def put(s,k,v):s.t.links.new(v,s.b.inputs[k])
bm=sc.mat('body',(.8,.8,.8),.40,0,.35);n=NT(bm)
def ramp(f,pts):
    r_=n.t.nodes.new('ShaderNodeValToRGB');cr=r_.color_ramp;cr.interpolation='B_SPLINE' if len(pts)>3 else 'LINEAR'
    while len(cr.elements)<len(pts):cr.elements.new(.5)
    for e,(p_,c_) in zip(cr.elements,pts):e.position=p_;e.color=(*c_,1)
    n.t.links.new(f,r_.inputs[0]);return r_.outputs[0]
g_=lambda v:(v,v*.995,v*.985)
# fibres: noise drawn out along each muscle
cx=n.t.nodes.new('ShaderNodeCombineXYZ');n.t.links.new(n.math('MULTIPLY',n.at('lat'),400),cx.inputs[0]);n.t.links.new(n.math('MULTIPLY',n.at('lon'),4.5),cx.inputs[1]);n.t.links.new(n.math('MULTIPLY',n.at('mid'),7.3),cx.inputs[2])
nf=n.t.nodes.new('ShaderNodeTexNoise');nf.inputs['Scale'].default_value=1;nf.inputs['Detail'].default_value=4;nf.inputs['Roughness'].default_value=.62;n.t.links.new(cx.outputs[0],nf.inputs['Vector'])
streak=n.math('MULTIPLY',n.math('SUBTRACT',nf.outputs[0],.5),n.math('MULTIPLY',n.at('fib'),1.75))
# airbrushed: pale over the belly, dark into the line between two muscles
tone=n.math('ADD',n.at('edge'),n.math('MULTIPLY',streak,1.05))
base=ramp(tone,[(0,g_(.80)),(.34,g_(.55)),(.66,g_(.27)),(1,g_(.035))])
base=n.mix(n.at('ten'),base,g_(.66))
red=ramp(tone,[(0,(.98,.42,.20)),(.30,(.83,.135,.038)),(.66,(.44,.025,.009)),(1,(.07,.004,.002))])
red2=ramp(tone,[(0,(.95,.55,.40)),(.35,(.82,.28,.16)),(.70,(.46,.09,.045)),(1,(.10,.013,.008))])
cut=lambda f:ramp(f,[(.42,(0,0,0)),(.58,(1,1,1))])
c=n.mix(cut(n.at('p2')),base,red2);c=n.mix(cut(n.at('p1')),c,red)
c=n.mix(n.at('cavl'),c,g_(.03))
sh_=n.t.nodes.new('ShaderNodeMix');sh_.data_type='RGBA';sh_.blend_type='MULTIPLY';n.t.links.new(n.at('sho'),sh_.inputs[0]);n.t.links.new(c,sh_.inputs[6]);sh_.inputs[7].default_value=(.23,.235,.25,1);c=sh_.outputs[2]
c=n.mix(n.at('band'),c,g_(.80))
ht=n.t.nodes.new('ShaderNodeTexNoise');ht.inputs['Scale'].default_value=520;ht.inputs['Detail'].default_value=2
c=n.mix(n.math('MINIMUM',n.math('MULTIPLY',n.at('hair'),n.math('ADD',ht.outputs[0],.55)),1),c,g_(.012));c=n.mix(n.at('brow'),c,g_(.03));c=n.mix(n.at('lips'),c,g_(.42))
# the outline: surfaces turning away go dark, as a pencil edge does
lw=n.t.nodes.new('ShaderNodeLayerWeight');lw.inputs['Blend'].default_value=.5;rimd=n.math('MULTIPLY',n.math('POWER',lw.outputs['Facing'],2.6),.93);c=n.mix(rimd,c,g_(.02))
n.put('Base Color',c);n.put('Roughness',n.math('ADD',n.math('MULTIPLY',n.at('hair'),.35),.54))
bp=n.t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.22;bp.inputs['Distance'].default_value=.0014;n.t.links.new(streak,bp.inputs['Height']);n.t.links.new(bp.outputs[0],n.b.inputs['Normal'])
MT={2:sc.mat('iron',(.055,.058,.064),.42,.55),3:sc.mat('pad',(.028,.029,.032),.55,0,.45),4:sc.mat('steel',(.74,.75,.77),.22,1),5:sc.mat('wall',(.62,.62,.63),.8),6:sc.mat('mat',(.10,.13,.18),.8),7:sc.mat('line',(.62,.022,.018),.4),
    'dark':sc.mat('dark',(.045,.047,.05),.35,.3),'eye':sc.mat('eye',(.70,.70,.70),.12),'iris':sc.mat('iris',(.03,.03,.03),.1),'plate':sc.mat('plate',(.018,.019,.021),.42,0,.5),'txt':sc.mat('txt',(.16,.165,.17),.6)}
line=s01(.45,1.,z['cav'])
def sharp(x):return x
own_=np.argmax(np.concatenate([G,np.full((len(V),1),.02)],1),1);tend=1-z['ins']
for k_ in('knee','ptendon','itb'):tend=np.maximum(tend,G[:,names.index(k_)]*.85)
tend*=1-np.clip(hair*2,0,1)
bo=sc.mesh('body',B(V0),bodyF,bm)
s1=sharp(P1);s2=np.maximum(P1,P2);on=np.maximum(s1,s2)
for k,v in dict(cavl=line*.62,p1=s1,p2=s2,hair=hair,brow=brow*.85,lips=lips*.5,edge=np.clip(z['edge'],0,1),ten=tend,mid=own_.astype(float),sho=s01(-.0012,.0012,inS)*.93,band=s01(-.0012,.0008,dW)*(1-s01(.007,.0095,dW))*(inS>-.01),lat=z['lat'],lon=z['lon'],fib=z['fib']*(1-np.clip(hair*3,0,1))).items():attr(bo,k,v)
ey=np.unique(np.array(d['eyes']));re_=np.full(len(d['P']),-1);re_[ey]=np.arange(len(ey));eF=re_[np.array(d['eyes'])];eo=sc.mesh('eyes',B(d['P'][ey]),eF,MT['eye']);eo.data.materials.append(MT['iris'])
EP=d['P'][ey];ei=[]
for t_ in eF:
    p_=EP[t_].mean(0);c_=EP[(EP[:,2]>0)==(p_[2]>0)].mean(0);ei.append(1 if np.hypot(p_[1]-c_[1],p_[2]-c_[2])<.0056 and p_[0]>c_[0] else 0)
eo.data.polygons.foreach_set('material_index',np.array(ei,'i'));EW=np.zeros((len(ey),len(KEEP)));EW[:,KEEP.index('head')]=1
def setv(ob,P):ob.data.vertices.foreach_set('co',B(P).astype('f').ravel());ob.data.update()
# ---- equipment
def basis(a,b,c):
    from mathutils import Matrix
    a,b,c=[B(np.array(v)) for v in(a,b,c)];return Matrix([[a[i],b[i],c[i]] for i in range(3)])
def lathe(prof,seg=64):
    v=[];f=[];k=len(prof)
    for i in range(seg):
        t=2*math.pi*i/seg
        for h,r in prof:v.append((h,r*math.cos(t),r*math.sin(t)))
    for i in range(seg):
        for j in range(k-1):f.append((i*k+j,i*k+j+1,((i+1)%seg)*k+j+1,((i+1)%seg)*k+j))
    return np.array(v),np.array(f)
def frameOf(ax):
    ax=np.array(ax)/np.linalg.norm(ax);u=np.array([0,1,0]) if abs(ax[1])<.9 else np.array([1,0,0]);u=u-ax*(u@ax);u/=np.linalg.norm(u);return ax,u,np.cross(ax,u)
def barbell(c):
    c=np.array(c);o=[];Z=np.array([0,0,1.]);dk=MT['dark']
    def tube(z0,z1,r,m,e=.002):
        h=(z1-z0)/2;v,f=lathe([(-h,1e-5),(-h,r-e),(-h+e,r),(h-e,r),(h,r-e),(h,1e-5)]);ax,u,w_=frameOf(Z);P=c+Z*(z0+z1)/2+v[:,:1]*ax+v[:,1:2]*u+v[:,2:]*w_;q=sc.mesh('x',B(P),f,m);q.data.set_sharp_from_angle(angle=.6);o.append(q)
    tube(-.66,.66,.0142,dk)
    for sd in(-1,1):
        a,b=sorted((sd*.655,sd*1.0));tube(a,b,.025,dk);a,b=sorted((sd*.655,sd*.672));tube(a,b,.038,dk)
        x=sd*.692;r=.225;h=.019
        pr=[(-h,.026),(-h,.047),(-h*.35,.052),(-h*.35,r-.027),(-h,r-.022),(-h,r-.004),(-h+.004,r),(h-.004,r),(h,r-.004),(h,r-.022),(h*.35,r-.027),(h*.35,.052),(h,.047),(h,.026)]
        v,f=lathe(pr,96);ax,u,w_=frameOf(Z);P=c+Z*x+v[:,:1]*ax+v[:,1:2]*u+v[:,2:]*w_;q=sc.mesh('x',B(P),f,MT['plate']);q.data.set_sharp_from_angle(angle=.6);o.append(q)
        for k in range(3):
            t=math.radians(30+120*k);e=np.array([math.cos(t),math.sin(t),0]);pp=np.array([-math.sin(t),math.cos(t),0])
            o.append(solid(dict(k=3,m='plate',c0=list(c+Z*x+e*.123),ex=list(e),ey=list(pp),ez=[0,0,1],hs=[.077,.006,h*.75],rr=.003)))
    return o
def solid(q):
    if q.get('k')==9:return barbell(q['bar'])
    m=MT.get(q['m'],MT[2]);k=q['k']
    if k==0 or k==2:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=1);o=bpy.context.object;o.data.materials.append(m);bpy.ops.object.shade_smooth()
        o.location=B(np.array(q['c0']));
        if k==0:o.scale=[q['r0']]*3
        else:
            from mathutils import Matrix
            M=basis(q['ex'],q['ey'],q['ez']).to_4x4();o.matrix_world=Matrix.Translation(B(np.array(q['c0'])))@M@Matrix.Diagonal((*q['rad'],1))
        return o
    if k==3:
        hs=q['hs'];rr=min(q.get('rr') or .004,min(hs)*.95);bme=bmesh.new();bmesh.ops.create_cube(bme,size=2)
        for v in bme.verts:v.co=(v.co.x*hs[0],v.co.y*hs[1],v.co.z*hs[2])
        bmesh.ops.bevel(bme,geom=bme.edges[:],offset=rr,segments=5,profile=.5,affect='EDGES');me=bpy.data.meshes.new('x');bme.to_mesh(me);o=bpy.data.objects.new('x',me);bpy.context.scene.collection.objects.link(o)
        for p in me.polygons:p.use_smooth=True
        o.modifiers.new('w','WEIGHTED_NORMAL');me.materials.append(m);from mathutils import Matrix
        o.matrix_world=Matrix.Translation(B(np.array(q['c0'])))@basis(q['ex'],q['ey'],q['ez']).to_4x4();return o
    a,b=np.array(q['a']),np.array(q['b']);L=np.linalg.norm(b-a);ax,u,v=frameOf(b-a);c=(a+b)/2
    if k==1:
        n=8;pr=[(-L/2-q['ra']*math.cos(t),max(q['ra']*math.sin(t),1e-5)) for t in np.linspace(0,math.pi/2,n)]+[(L/2+q['rb']*math.sin(t),max(q['rb']*math.cos(t),1e-5)) for t in np.linspace(0,math.pi/2,n)]
    else:
        r=q['r'];h=L/2;e=min(.006,h*.4)
        if q['m']==2 and r>.12 and q.get('tag') in('barbell','smith'):
            m=MT['plate'];pr=[(-h*.55,.026),(-h*.55,.05),(-h,.058),(-h,r*.42),(-h*.45,r*.47),(-h*.45,r*.80),(-h,r*.85),(-h,r-.008),(-h+.008,r),(h-.008,r),(h,r-.008),(h,r*.85),(h*.45,r*.80),(h*.45,r*.47),(h,r*.42),(h,.058),(h*.55,.05),(h*.55,.026)]
        else:pr=[(-h,1e-5),(-h,r-e),(-h+e*.3,r-e*.3),(-h+e,r),(h-e,r),(h-e*.3,r-e*.3),(h,r-e),(h,1e-5)]
    vv,ff=lathe(pr);P=c+vv[:,:1]*ax+vv[:,1:2]*u+vv[:,2:]*v;o=sc.mesh('x',B(P),ff,m);o.data.set_sharp_from_angle(angle=math.radians(38));return o
# ---- floor, light and the camera: one framing for the whole repetition
fl=sc.mat('floor',(.80,.81,.83),.62,0,.3);bpy.ops.mesh.primitive_plane_add(size=60);bpy.context.object.data.materials.append(fl);FLOOR=bpy.context.object;FLOOR.is_shadow_catcher=True;FLOOR.hide_render=True
pts=np.array([b for f_ in fr for b in f_['b']]);yaw=math.radians((float(os.environ['YAW']) if 'YAW' in os.environ else X['cam']['yaw']));pit=math.radians(X['cam'].get('pitch',8))
dirn=np.array([math.cos(pit)*math.cos(yaw),math.sin(pit),math.cos(pit)*math.sin(yaw)]);rt=np.cross(-dirn,[0,1,0]);rt/=np.linalg.norm(rt);up=np.cross(rt,-dirn)
fov=26;tn=math.tan(math.radians(fov/2));asp=Wd/Hd;tx=tn*min(1,asp);ty=tn*min(1,1/asp)
held=[]
for f_ in fr[::max(1,len(fr)//4)]:
    for q in f_['s']:
        if not q.get('bg') and q.get('tag') in('barbell','dumbbell','kettlebell','bench','adjBench','bar'):
            for k in('a','b','c0'):
                if k in q:held.append([*q[k],.08])
pt=np.vstack([pts,np.array(held)]) if held else pts
u=pt[:,:3]@rt;v=pt[:,:3]@up;w_=pt[:,:3]@dirn
lo=(u-pt[:,3]).min();hi=(u+pt[:,3]).max();lv=(v-pt[:,3]).min();hv=(v+pt[:,3]).max()
if held:   # a long bar may run out of the picture; the body may not
    bu=pts[:,:3]@rt;blo=(bu-pts[:,3]).min();bhi=(bu+pts[:,3]).max();lo=max(lo,blo-.2);hi=min(hi,bhi+.2)
D=max((hi-lo)/2/tx,(hv-lv)/2/ty)*1.09+w_.max()*.6;tg=rt*(lo+hi)/2+up*(lv+hv)/2;loc=tg+dirn*D
if 'ZOOM' in os.environ:
    a_=[float(t) for t in os.environ['ZOOM'].split(',')];tg=np.array(a_[:3]);loc=tg+dirn*a_[3]
sc.camera(tuple(B(loc)),tuple(B(tg)),fov)
def L(side,h,back,size,p,col=(1,1,1)):
    q=tg+rt*side+np.array([0,h,0])+np.array([dirn[0],0,dirn[2]])*back;sc.area(tuple(B(q)),tuple(B(tg)),size,p,col)
L(-1.7,2.6,2.3,1.2,100);L(2.7,1.2,1.6,2.2,16)
rim=bpy.data.collections.new('rim');rim.objects.link(FLOOR)
for a_ in((2.2,1.9,-1.7,.9,75),(-2.3,1.5,-1.5,.9,50)):
    L(*a_);q=bpy.context.scene.collection.objects[-1];q.light_linking.receiver_collection=rim
    for c_ in rim.collection_objects:c_.light_linking.link_state='EXCLUDE'
from PIL import Image
yy,xx=np.mgrid[0:Hd,0:Wd];rad=np.hypot((xx/Wd-.5)*1.0,(yy/Hd-.46)*1.05);bgc=np.full((Hd,Wd,3),253.)
def comp(p):
    a=np.asarray(Image.open(p).convert('RGBA')).astype(float);al=a[...,3:]/255;dark=a[...,:3].max(-1,keepdims=True)<9;o=255*(a[...,:3]/255)**1.18*al+bgc*(1-al);Image.fromarray(np.clip(o+.5,0,255).astype('u1')).save(p)
old=[]
for i in fi:
    t0=time.time();f_=fr[i];Q=dq(f_['M']);PV=pose(Q,s01(0,1,f_.get('d',0)));setv(bo,PV);bc=np.array(f_['s'][0]['bar']);mk=(abs(PV[:,2])<.2)&(armw<.3);print('bar to back mm',round(1000*(np.hypot(PV[mk,0]-bc[0],PV[mk,1]-bc[1]).min()-.0142),1));setv(eo,skin(d['P'][ey],EW,Q))
    for o in old:me=o.data;bpy.data.objects.remove(o);bpy.data.meshes.remove(me)
    old=[]
    for q in f_['s']:
        r_=solid(q);old+=r_ if isinstance(r_,list) else [r_]
    print('prep',round(time.time()-t0,2));t=time.time();sc.shot(os.path.abspath('%s/%s_%03d.png'%(OUT,ID,i)));comp('%s/%s_%03d.png'%(OUT,ID,i));print('frame',i,round(time.time()-t,2),flush=True)
