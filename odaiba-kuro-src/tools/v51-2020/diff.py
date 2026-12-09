import pickle,math
from shapely.strtree import STRtree
from shapely.ops import unary_union
A=pickle.load(open('f20.pkl','rb'));B=pickle.load(open('f25.pkl','rb'))
tree=STRtree([b['hull'] for b in B])
only=[]
for a in A:
    hu=a['hull']
    if hu.area<1e-6: continue
    idx=tree.query(hu)
    inter=sum(hu.intersection(B[i]['hull']).area for i in idx)
    # also height similarity of best overlap
    frac=min(1,inter/hu.area)
    a['frac']=frac
    if frac<0.3: only.append(a)
print('2020 bldgs',len(A),'only',len(only),'lod2 only',sum(o['lod2'] for o in only))
import collections
print(collections.Counter(o['mesh'] for o in only))
big=sorted(only,key=lambda o:-o['hull'].area*o['h'])
for o in big[:40]:
    print(o['mesh'],round(o['lat'],5),round(o['lon'],5),'area m2',round(o['hull'].area*100),'h',round(o['h'],1),'lod2',o['lod2'],'z',round(o['zmin'],1),round(o['zmax'],1))
pickle.dump(only,open('only.pkl','wb'))
# z datum check: matched pairs
