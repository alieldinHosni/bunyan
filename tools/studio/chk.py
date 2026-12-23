import json,pickle,numpy as np
X=json.load(open('j/SQ.json'));d=pickle.load(open('body.pkl','rb'));K=d['KEEP'];J=d['J']
def seg(a,b,c,e):
    t=np.linspace(0,1,40);p=a+(b-a)*t[:,None];q=c+(e-c)*t[:,None];return np.linalg.norm(p[:,None]-q[None],axis=2).min()
m={'forearm-thigh':9,'elbow-floor':9,'bar-neck':9,'head-bar':9};depth=None;sp=[]
prev=None
for i,f in enumerate(X['frames']):
    M=np.array(f['M']).reshape(-1,4,4).transpose(0,2,1)
    at=lambda b,k=0:(M[K.index(b)]@np.append(J[b][k],1))[:3]
    el,wr,hp,kn,an,nk,hd=[at(b) for b in('lowerarm01.L','wrist.L','upperleg01.L','lowerleg01.L','foot.L','neck01','head')]
    m['forearm-thigh']=min(m['forearm-thigh'],seg(el,wr,hp,kn));bar=np.array(f['s'][0]['bar'])
    m['bar-neck']=min(m['bar-neck'],np.linalg.norm((nk-bar)[:2]));m['head-bar']=min(m['head-bar'],np.linalg.norm((hd-bar)[:2]))
    q=np.array([hp,kn,el,wr,bar]);
    if prev is not None:sp.append(np.linalg.norm(q-prev,axis=1).max())
    prev=q
    if i in(0,20,40):print(i,'hip-knee height',round(hp[1]-kn[1],3),'knee x past ankle',round(kn[0]-an[0],3),'bar x',bar[0].round(4),'bar y',bar[1].round(3))
print({k:round(float(v),3) for k,v in m.items()});print('largest/smallest step (m, uniform poses)',max(sp),min(sp))
