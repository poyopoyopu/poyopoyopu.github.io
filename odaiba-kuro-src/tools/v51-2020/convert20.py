import numpy as np, json, os, sys, math, pickle
from lxml import etree
lat0,lon0=35.63,139.776;KX=111320*math.cos(math.radians(lat0))/10;KY=111320/10
G='{http://www.opengis.net/gml}'
sel=pickle.load(open('sel.pkl','rb'));B25=pickle.load(open('f25.pkl','rb'))
NEWBID=1506  # 大江戸温泉物語(city.binのnb=1506の次の枠)
want={i:NEWBID for i in sel['onsen']};want.update(sel['palette'])
S=np.load('scene_cent.npy');BI=np.load('BI.npy')
def ground(lat,lon):
    x=(lon-lon0)*KX;z=-(lat-lat0)*KY
    d=np.hypot(S[:,0]-x,S[:,1]-z);k=np.where((d<20)&(S[:,3]>0)&(BI[:,1]>3000))[0]
    return float(np.median(BI[k,2]))*10
polys=[];info={}
for m in ['53393632','53393652']:
    root=etree.parse(f'/home/claude/data20/p20/{m}_bldg_6697_op2.gml').getroot()
    tex={}
    for pt in root.iter('{*}ParameterizedTexture'):
        img=pt.find('{*}imageURI').text
        for tg in pt.iter('{*}target'):
            for tc in tg.iter('{*}textureCoordinates'):
                tex[tc.get('ring').lstrip('#')]=(img,np.array(tc.text.split(),float).reshape(-1,2))
    for b in root.iter('{*}Building'):
        gid=b.get(G+'id')
        if gid not in want: continue
        geoms=[g for tag in ('lod2MultiSurface','lod2Solid','lod2Geometry') for g in b.iter('{*}'+tag)]
        allz=np.vstack([np.array(p.text.split(),float).reshape(-1,3) for g in geoms for p in g.iter(G+'posList')])
        g0=ground(allz[:,0].mean(),allz[:,1].mean());dz=0.0  # 標高はそのまま(2025年度版・周りの建物と同じ基準で、差は±2m以内)
        info[gid]=dict(bid=want[gid],zmin=allz[:,2].min(),ground=g0,shift=dz)
        seen=set()
        for g in geoms:
            for p in g.iter(G+'Polygon'):
                pid=id(p)
                rings=[];uvs=[];img=None
                for i,r in enumerate(p.iter(G+'LinearRing')):
                    a=np.array(r.find(G+'posList').text.split(),float).reshape(-1,3)
                    a[:,2]-=dz
                    rings.append(np.c_[(a[:,1]-lon0)*KX, a[:,2]/10, -(a[:,0]-lat0)*KY][:-1])
                    t=tex.get(r.get(G+'id'))
                    if i==0 and t: img=f'{m}/'+t[0]
                    uvs.append(t[1][:-1] if (t and len(t[1])==len(a)) else None)
                if img and any(u is None for u in uvs): img=None
                polys.append((want[gid],img,rings,uvs,2))
print('polys',len(polys),'textured',sum(1 for p in polys if p[1]))
for k,v in info.items(): print(k[:12],v)
pickle.dump(polys,open('polys.pkl','wb'))
imgs=sorted({p[1] for p in polys if p[1]});print('imgs',len(imgs),imgs[:3])
json.dump(imgs,open('imgs.json','w'))
