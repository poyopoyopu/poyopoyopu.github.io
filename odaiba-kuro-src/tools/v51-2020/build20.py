import pickle,numpy as np,os,json,struct,math,sys
import mapbox_earcut as earcut
from PIL import Image
P=pickle.load(open('polys.pkl','rb'))
TEXD='/home/claude/work/tex20/';have={k for k in __import__('json').load(open('imgs.json'))}
PAGE=int(sys.argv[1]) if len(sys.argv)>1 else 2048
BUDGET=float(sys.argv[2]) if len(sys.argv)>2 else 13e6
def tri(rings):
    pts=np.vstack(rings)
    # Newell normal
    n=np.zeros(3);r=rings[0]
    for i in range(len(r)):
        a,b=r[i],r[(i+1)%len(r)];n+=[(a[1]-b[1])*(a[2]+b[2]),(a[2]-b[2])*(a[0]+b[0]),(a[0]-b[0])*(a[1]+b[1])]
    L=np.linalg.norm(n)
    if L<1e-9: return None,0,n
    n/=L;ax=np.argmax(np.abs(n));keep=[i for i in range(3) if i!=ax]
    p2=pts[:,keep];ends=np.cumsum([len(x) for x in rings]).astype(np.uint32)
    try: t=earcut.triangulate_float64(p2,ends)
    except Exception: return None,0,n
    return t.reshape(-1,3),L/2,n
tris=[];area={}
for bid,img,rings,uvs,lod in P:
    if img and img not in have: img=None
    t,A,n=tri(rings)
    if t is None or len(t)==0: continue
    tris.append((bid,img,np.vstack(rings),np.vstack(uvs) if img else None,t,n))
    if img: area[img]=area.get(img,0)+A
print('tris polys',len(tris),'imgs',len(area))
# texel density: pixels per m^2 scene unit area (scene units=10m)
sizes={}
for k in area: sizes[k]=Image.open(TEXD+k.replace('/','_')).size
dens_lo,dens_hi=1e-3,1e6
def total(d): return sum(min(w*h,area[k]*d) for k,(w,h) in sizes.items())
for _ in range(60):
    d=math.sqrt(dens_lo*dens_hi)
    if total(d)>BUDGET: dens_hi=d
    else: dens_lo=d
d=dens_lo;print('density px per unit^2',d,'=> px/m',math.sqrt(d)/10)
alloc={}
for k,(w,h) in sizes.items():
    s=min(1,math.sqrt(area[k]*d/(w*h)));alloc[k]=(max(4,int(w*s)),max(4,int(h*s)))
# shelf pack, pad 2
PAD=2;pages=[];place={}
order=sorted(alloc,key=lambda k:-alloc[k][1])
cur=None
def newpage():
    pages.append(Image.new('RGB',(PAGE,PAGE),(90,90,95)));return [0,0,0] # x,y,shelfh
st=newpage()
# reserve solid patches at top-left of page0: wall, roof
SOLID={'wall':(78,82,90),'roof':(52,56,62)}
for i,(k,c) in enumerate(SOLID.items()):
    pages[0].paste(Image.new('RGB',(16,16),c),(i*16,0))
st=[32,0,16]
for k in order:
    w,h=alloc[k];W,H=w+2*PAD,h+2*PAD
    if W>PAGE or H>PAGE: raise SystemExit('too big '+k)
    if st[0]+W>PAGE: st=[0,st[1]+st[2],0]
    if st[1]+H>PAGE: st=newpage()
    pg=len(pages)-1;x,y=st[0],st[1]
    im=Image.open(TEXD+k.replace('/','_')).convert('RGB').resize((w,h),Image.LANCZOS)
    big=Image.new('RGB',(W,H));big.paste(im.resize((W,H)),(0,0));big.paste(im,(PAD,PAD))
    pages[pg].paste(big,(x,y));place[k]=(pg,x+PAD,y+PAD,w,h)
    st[0]+=W;st[2]=max(st[2],H)
print('pages',len(pages))
os.makedirs('out',exist_ok=True)
for i,p in enumerate(pages): p.save(f'out/atlas{i}.jpg',quality=82)
# geometry per page
G=[{'pos':[],'uv':[],'bid':[],'idx':[],'n':0} for _ in pages]
for bid,img,pts,uv,t,n in tris:
    if img:
        pg,x,y,w,h=place[img]
        U=(x+uv[:,0]*w)/PAGE;V=(y+(1-uv[:,1])*h)/PAGE
    else:
        pg=0;cx=8 if abs(n[1])<0.7 else 24
        U=np.full(len(pts),cx/PAGE);V=np.full(len(pts),8/PAGE)
    g=G[pg];g['pos'].append(pts);g['uv'].append(np.c_[U,V]);g['bid'].append(np.full(len(pts),bid));g['idx'].append(t.astype(np.uint32)+g['n']);g['n']+=len(pts)
# write glb
bufs=[];views=[];acc=[];meshes=[];mats=[];texs=[];imgs=[];off=0
def add(data,target=None):
    global off
    b=data.tobytes();pad=(-len(b))%4;bufs.append(b+b'\0'*pad)
    v={'buffer':0,'byteOffset':off,'byteLength':len(b)}
    if target: v['target']=target
    views.append(v);off+=len(b)+pad;return len(views)-1
for i,g in enumerate(G):
    if not g['pos']: continue
    pos=np.vstack(g['pos']).astype(np.float32);uv=np.vstack(g['uv']).astype(np.float32)
    bid=np.concatenate(g['bid']).astype(np.float32);idx=np.vstack(g['idx']).ravel().astype(np.uint32)
    a0=len(acc);acc.append({'bufferView':add(pos,34962),'componentType':5126,'count':len(pos),'type':'VEC3','min':pos.min(0).tolist(),'max':pos.max(0).tolist()})
    acc.append({'bufferView':add(uv,34962),'componentType':5126,'count':len(uv),'type':'VEC2'})
    acc.append({'bufferView':add(bid,34962),'componentType':5126,'count':len(bid),'type':'SCALAR'})
    acc.append({'bufferView':add(idx,34963),'componentType':5125,'count':len(idx),'type':'SCALAR'})
    jb=open(f'out/atlas{i}.jpg','rb').read();iv=add(np.frombuffer(jb,np.uint8))
    imgs.append({'bufferView':iv,'mimeType':'image/jpeg'});texs.append({'source':len(imgs)-1})
    mats.append({'pbrMetallicRoughness':{'baseColorTexture':{'index':len(texs)-1},'metallicFactor':0,'roughnessFactor':1},'doubleSided':True})
    meshes.append({'primitives':[{'attributes':{'POSITION':a0,'TEXCOORD_0':a0+1,'_BID':a0+2},'indices':a0+3,'material':len(mats)-1}]})
    print('page',i,'verts',len(pos),'tris',len(idx)//3)
gl={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':list(range(len(meshes)))}],'nodes':[{'mesh':i} for i in range(len(meshes))],
    'meshes':meshes,'materials':mats,'textures':texs,'images':imgs,'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':off}]}
js=json.dumps(gl).encode();js+=b' '*((-len(js))%4);bin_=b''.join(bufs)
with open('out/lod2_raw.glb','wb') as f:
    f.write(struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(bin_)));f.write(struct.pack('<II',len(js),0x4E4F534A));f.write(js);f.write(struct.pack('<II',len(bin_),0x004E4942));f.write(bin_)
print('glb MB',os.path.getsize('out/lod2_raw.glb')/1e6)
