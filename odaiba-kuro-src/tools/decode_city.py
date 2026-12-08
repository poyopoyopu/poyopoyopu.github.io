import gzip, json, numpy as np, sys
d='/home/claude/site/odaiba-kuro/'
m=json.load(open(d+'city.json'))['h']
b=gzip.open(d+'city.bin.gz').read()
nv,ni,nb=m['nv'],m['ni'],m['nb']
o=0;P=np.frombuffer(b,np.int16,nv*3,o).reshape(-1,3)*0.02;o+=nv*6
B=np.frombuffer(b,np.uint16,nv,o);o+=nv*2
o+=ni*4;BI=np.frombuffer(b,np.float32,nb*4,o).reshape(-1,4)
print('bbox',P.min(0),P.max(0))
cent=np.zeros((nb,4))
for i in range(nb):
    s=P[B==i]
    if len(s): cent[i]=[s[:,0].mean(),s[:,2].mean(),s[:,1].max(),len(s)]
np.save('scene_cent.npy',cent)
print(cent[np.argsort(-cent[:,2])[:10]])
