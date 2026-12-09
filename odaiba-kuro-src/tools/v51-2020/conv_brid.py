import numpy as np,math,pickle,sys
from lxml import etree
lat0,lon0=35.63,139.776;KX=111320*math.cos(math.radians(lat0))/10;KY=111320/10
G='{http://www.opengis.net/gml}'
IDS=set(sys.argv[1].split(','));BID=int(sys.argv[2])
polys=[]
for _,b in etree.iterparse('/home/claude/data25/gml/53393652_brid_6697_op.gml',tag='{*}Bridge'):
    if b.get(G+'id') in IDS:
        geoms=[g for tag in ('lod2MultiSurface','lod2Geometry') for g in b.iter('{*}'+tag)]
        for g in geoms:
            for p in g.iter(G+'Polygon'):
                rings=[]
                for r in p.iter(G+'LinearRing'):
                    a=np.array(r.find(G+'posList').text.split(),float).reshape(-1,3)
                    rings.append(np.c_[(a[:,1]-lon0)*KX,a[:,2]/10,-(a[:,0]-lat0)*KY][:-1])
                polys.append((BID,None,rings,[None]*len(rings),2))
    b.clear()
print('polys',len(polys));pickle.dump(polys,open('polys.pkl','wb'))
A=np.vstack([r for p in polys for r in p[2]]);print(A.min(0),A.max(0))
