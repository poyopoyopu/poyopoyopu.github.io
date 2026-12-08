import numpy as np, glob, json, gzip, os, sys, math
from lxml import etree
import mapbox_earcut as earcut
from scipy.spatial import cKDTree
MESHES=sys.argv[1].split(',')
GML='{http://www.opengis.net/gml}'
lat0,lon0=35.63,139.776;KX=111320*math.cos(math.radians(lat0))/10;KY=111320/10
def proj(a): # a: N x3 lat lon h -> scene x,y,z
    return np.c_[(a[:,1]-lon0)*KX, a[:,2]/10, -(a[:,0]-lat0)*KY]
# scene building centroids for bid matching
S=np.load('scene_cent.npy');sidx=np.where(S[:,3]>0)[0];stree=cKDTree(S[sidx,:2])
tex={}   # ring id -> (image, uv)
polys=[] # (bid, image or None, [rings xyz], [rings uv], kind)
for m in MESHES:
    f=f'/home/claude/data/gml/{m}_bldg_6697_op.gml'
    root=etree.parse(f).getroot()
    for pt in root.iter('{*}ParameterizedTexture'):
        img=os.path.basename(pt.find('{*}imageURI').text)
        for tg in pt.iter('{*}target'):
            for tc in tg.iter('{*}textureCoordinates'):
                tex[tc.get('ring').lstrip('#')]=(img,np.array(tc.text.split(),float).reshape(-1,2))
    for b in root.iter('{*}Building'):
        if etree.QName(b.getparent()).localname!='cityObjectMember': continue
        geoms=[g for tag in ('lod2MultiSurface','lod2Geometry','lod3MultiSurface') for g in b.iter('{*}'+tag)]
        lod=2
        if not geoms: geoms=list(b.iter('{*}lod1Solid'));lod=1
        allp=[]
        items=[]
        for g in geoms:
            for p in g.iter(GML+'Polygon'):
                rings=[];uvs=[];img=None
                for i,r in enumerate(p.iter(GML+'LinearRing')):
                    a=np.array(r.find(GML+'posList').text.split(),float).reshape(-1,3)
                    rings.append(proj(a)[:-1])
                    t=tex.get(r.get(GML+'id'))
                    if i==0 and t: img=t[0]
                    uvs.append(t[1][:-1] if (t and len(t[1])==len(a)) else None)
                if img and any(u is None for u in uvs): img=None
                items.append((img,rings,uvs));allp.append(rings[0])
        if not items: continue
        c=np.vstack(allp);d,k=stree.query([c[:,0].mean(),c[:,2].mean()])
        bid=int(sidx[k]) if d<4 else -1
        par=b.getparent().getparent()  # nothing
        for img,rings,uvs in items: polys.append((bid,img,rings,uvs,lod))
print('polys',len(polys),'textured',sum(1 for p in polys if p[1]),'tex rings',len(tex))
import pickle;pickle.dump(polys,open('polys.pkl','wb'))
