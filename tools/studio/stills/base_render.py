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
 'abs':['abs'],'obliques':['obliques','serratus'],'adductors':['adductors'],'neck':['neck']}
P1=np.zeros(len(V));P2=np.zeros(len(V))
for t,v in X['hl'].items():
    for q in MAP.get(t,[]):
        a=G[:,names.index(q)];(P1 if v>=.9 else P2)[:]=np.maximum(P1 if v>=.9 else P2,a)
# ---- the clothes, cut from the body as it was before carving
P1=sm(P1,8);P2=sm(P2,8)
y=V0[:,1];w=lambda *n:sum(W[:,KEEP.index(k)] for k in n)
hip=J['upperleg01.L'][0];kn=J['lowerleg01.L'][0];ax=(kn-hip)/np.linalg.norm(kn-hip);A=V0.copy();A[:,2]=abs(A[:,2])
al=(A-hip)@ax/np.linalg.norm(kn-hip)
armw=sum(W[:,i] for i,k in enumerate(KEEP) if k.startswith(('upperarm','lowerarm','wrist','finger','metac','shoulder')))
front=s01(-.02,.09,V0[:,0]);inS=np.minimum((hip[1]+.085-.03*front)-y,(.40-al)*np.linalg.norm(kn-hip));inS[armw>.1]=-1
fN=None
def nrm(V,F):
    a=V[F[:,2]]-V[F[:,0]];b=V[F[:,3]]-V[F[:,1]];f=np.cross(a,b);n=np.stack([np.bincount(F.ravel('F'),np.tile(f[:,k],4),len(V)) for k in range(3)],1);return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
N0=nrm(V0,F);sg=np.sign((N0*(V0-V0.mean(0))).sum());N0*=sg
sv=np.stack([sm(V0[:,k]*.5+V[:,k]*.5,14) for k in range(3)],1)
keepS=(inS>-.004);fS=F[keepS[F].all(1)]
uS=np.unique(fS);rS=np.full(len(V),-1);rS[uS]=np.arange(len(uS))
ed=keepS&(inS<.0045);wst=((hip[1]+.085-.03*front)-y)<((.40-al)*np.linalg.norm(kn-hip))
ax2=np.tile(ax,(len(V),1));ax2[:,2]*=np.where(V0[:,2]<0,-1,1)
sv[ed&wst]+=np.outer(inS[ed&wst],[0,1,0]);sv[ed&~wst]+=ax2[ed&~wst]*inS[ed&~wst][:,None]
SV=(sv+N0*(.0085+.004*s01(.05,.0,inS)[:,None]))[uS];SW=W[uS];SF=rS[fS];S1=sm(P1,4)[uS];S2=sm(P2,4)[uS];Sin=inS[uS]
hide=(inS>.012)|(V0[:,1]<.085)
# hair: a close cut, raised off the scalp
hc=V0-np.array([.075,1.735,0]);lim=np.interp(hc[:,0],[-.12,-.06,-.02,.02,.045,.075,.1],[-.075,-.055,.005,.012,.045,.058,.062])
hair=s01(-.004,.022,hc[:,1]-lim)*W[:,KEEP.index('head')]
hair=sm(hair,2);DD=z['D'].astype(float)+hair**2*.006
bodyF=F[~hide[F].all(1)]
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
own=np.clip(sum(W[:,KEEP.index(k)] for k in KEEP if k.startswith(('clavicle','shoulder','upperarm01','spine01','spine02','pelvis','upperleg01','root')))*1.2-.15,0,1)
own*=1-np.clip(W[:,KEEP.index('head')]*3,0,1);REST=np.stack([sm(V0[:,k],10) for k in range(3)],1);SH0=((V0-REST)*N0).sum(1)
def pose(Q):
    P=skin(V0,W,Q);R=np.stack([sm(P[:,k],10) for k in range(3)],1);n_=nrm(R,F)*sg;R=R+n_*SH0[:,None];P=P+(R-P)*own[:,None]
    n_=nrm(P,F)*sg;return P+n_*DD[:,None]
# ---- scene
s=sc.reset(Wd,Hd,SP);s.cycles.use_denoising='ND' not in os.environ;s.cycles.use_adaptive_sampling=False;sc.world((.93,.95,1),.38);s.render.film_transparent=True;s.view_settings.look='AgX - High Contrast'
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
SKIN=(.43,.415,.405);LINE=(.085,.078,.075);RED=(.50,.008,.010);RED2=(.56,.105,.080);HAIR=(.030,.026,.024)
bm=sc.mat('body',SKIN,.46,0,.4);n=NT(bm);c=n.mix(n.at('cav'),SKIN,LINE);c=n.mix(n.at('p2'),c,RED2);c=n.mix(n.at('p1'),c,RED);c=n.mix(n.math('MULTIPLY',n.math('MULTIPLY',n.at('cav'),n.at('p1')),.8),c,(.12,.0,.0));c=n.mix(n.at('hair'),c,HAIR);n.put('Base Color',c)
n.put('Roughness',n.math('ADD',n.math('MULTIPLY',n.at('hair'),.35),.44))
# the fibres: fine lines along each muscle
wn=n.t.nodes.new('ShaderNodeTexNoise');wn.inputs['Scale'].default_value=38;wn.inputs['Detail'].default_value=3;wob=wn.outputs[0]
f=n.math('SINE',n.math('ADD',n.math('MULTIPLY',n.at('lat'),2*math.pi/.0034),n.math('MULTIPLY',wob,9)),None)
f=n.math('MULTIPLY',f,n.at('fib'));bp=n.t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.27;bp.inputs['Distance'].default_value=.0009;n.t.links.new(f,bp.inputs['Height'])
nz=n.t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=420;b2=n.t.nodes.new('ShaderNodeBump');b2.inputs['Distance'].default_value=.0012;n.t.links.new(nz.outputs[0],b2.inputs['Height']);n.t.links.new(n.at('hair'),b2.inputs['Strength']);n.t.links.new(bp.outputs[0],b2.inputs['Normal']);n.t.links.new(b2.outputs[0],n.b.inputs['Normal'])
cm=sc.mat('cloth',(.022,.024,.028),.82,0,.25);n=NT(cm);c=n.mix(n.at('p2'),(.022,.024,.028),(.26,.05,.04));c=n.mix(n.at('p1'),c,(.40,.012,.012));n.put('Base Color',c);n.b.inputs['Sheen Weight'].default_value=.25
MT={2:sc.mat('iron',(.055,.058,.064),.42,.55),3:sc.mat('pad',(.028,.029,.032),.55,0,.45),4:sc.mat('steel',(.74,.75,.77),.22,1),5:sc.mat('wall',(.62,.62,.63),.8),6:sc.mat('mat',(.10,.13,.18),.8),7:sc.mat('line',(.62,.022,.018),.4),
    'shoe':sc.mat('shoe',(.05,.053,.06),.6),'sole':sc.mat('sole',(.82,.82,.82),.6),'eye':sc.mat('eye',(.16,.15,.15),.15),'plate':sc.mat('plate',(.030,.031,.034),.5,0,.5)}
n=NT(MT['shoe']);c=n.mix(n.at('so'),(.035,.037,.042),(.72,.72,.72));n.put('Base Color',c)
cv=sm(np.clip(-z['cav'],-1,1).astype(float),0);cv=np.clip(-z['cav'],0,1)  # above the lines
line=s01(.08,.8,z['cav'])
def sharp(x):return s01(.36,.56,x)
bo=sc.mesh('body',B(V),bodyF,bm)
for k,v in dict(cav=line*.75,p1=sharp(P1),p2=sharp(P2)*(1-sharp(P1)),hair=hair,lat=z['lat'],lon=z['lon'],fib=z['fib']*(1-np.clip(hair*3,0,1))).items():attr(bo,k,v)
so=sc.mesh('shorts',B(SV),SF,cm);attr(so,'p1',sharp(S1));attr(so,'p2',sharp(S2)*(1-sharp(S1)))
md=so.modifiers.new('t','SOLIDIFY');md.thickness=.003;md.offset=1
sh=d['shoe_v'];st=np.array(d['shoe_t']);sb=np.array(d['shoe_bone']);ho=sc.mesh('shoes',B(sh),st,MT['shoe']);attr(ho,'so',s01(.0265,.0225,sh[:,1]))
mm=ho.modifiers.new('s','SUBSURF');mm.levels=mm.render_levels=1
ey=np.unique(np.array(d['eyes']));re_=np.full(len(d['P']),-1);re_[ey]=np.arange(len(ey));eo=sc.mesh('eyes',B(d['P'][ey]),re_[np.array(d['eyes'])],MT['eye']);EW=np.zeros((len(ey),len(KEEP)));EW[:,KEEP.index('head')]=1
SHW=np.zeros((len(sh),len(KEEP)));SHW[np.arange(len(sh)),sb]=1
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
def solid(q):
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
fl=sc.mat('floor',(.80,.81,.83),.62,0,.3);bpy.ops.mesh.primitive_plane_add(size=60);bpy.context.object.data.materials.append(fl);FLOOR=bpy.context.object;FLOOR.is_shadow_catcher=True
pts=np.array([b for f_ in fr for b in f_['b']]);yaw=math.radians((float(os.environ['YAW']) if 'YAW' in os.environ else X['cam']['yaw']));pit=math.radians(X['cam'].get('pitch',8))
dirn=np.array([math.cos(pit)*math.cos(yaw),math.sin(pit),math.cos(pit)*math.sin(yaw)]);rt=np.cross(-dirn,[0,1,0]);rt/=np.linalg.norm(rt);up=np.cross(rt,-dirn)
fov=26;tn=math.tan(math.radians(fov/2));asp=Wd/Hd;tx=tn*min(1,asp);ty=tn*min(1,1/asp)
held=[]
for f_ in fr[::max(1,len(fr)//4)]:
    for q in f_['s']:
        if not q['bg'] and q.get('tag') in('barbell','dumbbell','kettlebell','bench','adjBench','bar'):
            for k in('a','b','c0'):
                if k in q:held.append([*q[k],.08])
pt=np.vstack([pts,np.array(held)]) if held else pts
u=pt[:,:3]@rt;v=pt[:,:3]@up;w_=pt[:,:3]@dirn
lo=(u-pt[:,3]).min();hi=(u+pt[:,3]).max();lv=(v-pt[:,3]).min();hv=(v+pt[:,3]).max()
if held:   # a long bar may run out of the picture; the body may not
    bu=pts[:,:3]@rt;blo=(bu-pts[:,3]).min();bhi=(bu+pts[:,3]).max();lo=max(lo,blo-.28);hi=min(hi,bhi+.28)
D=max((hi-lo)/2/tx,(hv-lv)/2/ty)*1.09+w_.max()*.6;tg=rt*(lo+hi)/2+up*(lv+hv)/2;loc=tg+dirn*D
if 'ZOOM' in os.environ:
    a_=[float(t) for t in os.environ['ZOOM'].split(',')];tg=np.array(a_[:3]);loc=tg+dirn*a_[3]
sc.camera(tuple(B(loc)),tuple(B(tg)),fov)
def L(side,h,back,size,p,col=(1,1,1)):
    q=tg+rt*side+np.array([0,h,0])+np.array([dirn[0],0,dirn[2]])*back;sc.area(tuple(B(q)),tuple(B(tg)),size,p,col)
L(-2.1,2.4,1.7,1.0,125);L(2.6,1.1,1.9,1.8,22,(.93,.96,1));rim=bpy.data.collections.new('rim');rim.objects.link(FLOOR)
for a_ in((1.9,2.3,-2.1,.9,150),(-2.2,1.6,-1.9,.8,70)):
    L(*a_);q=bpy.context.scene.collection.objects[-1];q.light_linking.receiver_collection=rim
    for c_ in rim.collection_objects:c_.light_linking.link_state='EXCLUDE'
from PIL import Image
yy,xx=np.mgrid[0:Hd,0:Wd];rad=np.hypot((xx/Wd-.5)*1.0,(yy/Hd-.46)*1.05);bgc=np.array([246,247,249.])-(np.clip(rad,0,.75)**2*52)[...,None]*np.array([1,.97,.92])
def comp(p):
    a=np.asarray(Image.open(p).convert('RGBA')).astype(float);al=a[...,3:]/255;o=a[...,:3]*al+bgc*(1-al);Image.fromarray(np.clip(o+.5,0,255).astype('u1')).save(p)
old=[]
for i in fi:
    t0=time.time();f_=fr[i];Q=dq(f_['M']);setv(bo,pose(Q));setv(so,skin(SV,SW,Q));setv(ho,skin(sh,SHW,Q));setv(eo,skin(d['P'][ey],EW,Q))
    for o in old:me=o.data;bpy.data.objects.remove(o);bpy.data.meshes.remove(me)
    old=[solid(q) for q in f_['s']]
    print('prep',round(time.time()-t0,2));t=time.time();sc.shot(os.path.abspath('%s/%s_%03d.png'%(OUT,ID,i)));comp('%s/%s_%03d.png'%(OUT,ID,i));print('frame',i,round(time.time()-t,2),flush=True)
