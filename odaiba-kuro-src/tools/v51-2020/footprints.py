import sys,glob,math,pickle,numpy as np
from lxml import etree
from shapely.geometry import MultiPoint
lat0,lon0=35.63,139.776;KX=111320*math.cos(math.radians(lat0))/10;KY=111320/10
G='{http://www.opengis.net/gml}'
def run(pattern,out):
    res=[]
    for f in sorted(glob.glob(pattern)):
        mesh=f.split('/')[-1][:8]
        for _,b in etree.iterparse(f,tag='{*}Building'):
            if etree.QName(b.getparent()).localname!='cityObjectMember': continue
            pts=[]
            for pl in b.iter(G+'posList'):
                a=np.array(pl.text.split(),float).reshape(-1,3);pts.append(a)
            if not pts: b.clear();continue
            a=np.vstack(pts);x=(a[:,1]-lon0)*KX;z=-(a[:,0]-lat0)*KY
            hull=MultiPoint(np.c_[x,z]).convex_hull
            mh=b.find('{*}measuredHeight');h=float(mh.text) if mh is not None else a[:,2].max()-a[:,2].min()
            lod2=any(True for _ in b.iter('{*}lod2Solid')) or any(True for _ in b.iter('{*}lod2MultiSurface'))
            res.append(dict(id=b.get(G+'id'),mesh=mesh,hull=hull,h=h,zmin=a[:,2].min(),zmax=a[:,2].max(),lod2=lod2,lat=a[:,0].mean(),lon=a[:,1].mean()))
            b.clear()
    pickle.dump(res,open(out,'wb'));print(out,len(res))
run('/home/claude/data20/p20/*_bldg_6697_op2.gml','/home/claude/work/f20.pkl')
run('/home/claude/data25/gml/*_bldg_6697_op.gml','/home/claude/work/f25.pkl')
