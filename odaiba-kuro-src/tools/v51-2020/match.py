import pickle,numpy as np,math
from scipy.spatial import cKDTree
from shapely.geometry import Point
S=np.load('scene_cent.npy');BI=np.load('BI.npy')
only=pickle.load(open('only.pkl','rb'))
idx=np.where(S[:,3]>0)[0];T=cKDTree(S[idx,:2])
lat0,lon0=35.63,139.776;KX=111320*math.cos(math.radians(lat0))/10;KY=111320/10
def sc(lat,lon):return (lon-lon0)*KX,-(lat-lat0)*KY
# for each only-bldg: city bids whose centroid lies inside hull
for o in only:
    c=o['hull'].centroid;o['cx'],o['cz']=c.x,c.y
    ins=[int(i) for i in idx if o['hull'].buffer(0.3).contains(Point(S[i,0],S[i,1]))] if o['hull'].area>0.5 else []
    d,k=T.query([c.x,c.y]);o['near']=(int(idx[k]),d)
    o['ins']=ins
m=[o for o in only if o['ins']]
print('only with city bids inside',len(m))
for o in sorted(m,key=lambda o:-o['hull'].area)[:60]:
    print(o['mesh'],round(o['lat'],5),round(o['lon'],5),round(o['hull'].area*100),'h',round(o['h'],1),o['lod2'],[(i,tuple(np.round(BI[i],2))) for i in o['ins'][:4]])
# onsen
on=[o for o in only if o['mesh']=='53393632']
for o in sorted(on,key=lambda o:-o['hull'].area)[:30]:
    print('ONSEN?',round(o['lat'],5),round(o['lon'],5),round(o['hull'].area*100),'h',round(o['h'],1),o['lod2'],o['near'])
pickle.dump(only,open('only2.pkl','wb'))
