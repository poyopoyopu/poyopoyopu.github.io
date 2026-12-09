# 公園ポリゴン(東京都「緑のオープンデータ」)の中で、航空写真が「木の茂み」に見える場所に木を置く
# 出力: trees.bin (Int16 x,z を0.05単位 + Uint8 大きさ) と件数
import json, math, sys, random
import numpy as np
from PIL import Image
from matplotlib.path import Path

SITE = sys.argv[1]          # odaiba-kuro フォルダ
PARKS = sys.argv[2]         # parks.geojson
STEP = float(sys.argv[3]) if len(sys.argv) > 3 else 0.7   # 候補の間隔(1単位≒10m)
CAP = int(sys.argv[4]) if len(sys.argv) > 4 else 9000

def merc(lat): return math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
IM = {
    'z16': (np.asarray(Image.open(f'{SITE}/aerial.jpg').convert('RGB')).astype(np.float32), 139.740601, 139.817505, 35.657296, 35.603719),
    'z17': (np.asarray(Image.open(f'{SITE}/aerial-z17.jpg').convert('RGB')).astype(np.float32), 139.762573, 139.801025, 35.641673, 35.614884),
}
def sample(lon, lat):
    for k in ('z17', 'z16'):
        a, w, e, n, s = IM[k]
        u = (lon - w) / (e - w); v = (merc(n) - merc(lat)) / (merc(n) - merc(s))
        if .002 < u < .998 and .002 < v < .998:
            H, W, _ = a.shape
            x, y = int(u * W), int(v * H)
            return a[max(0, y - 1):y + 2, max(0, x - 1):x + 2].reshape(-1, 3).mean(0)
    return None

lonx = lambda x: 139.776 + x / 9048.0434
latz = lambda z: 35.63 - z / 11132.
toX = lambda lon: (lon - 139.776) * 9048.0434
toZ = lambda lat: (35.63 - lat) * 11132.

d = json.load(open(PARKS))
EXTRA = [(-94.60,-37.60),(-94.55,-35.75),(-85.60,-32.60),(-79.30,-35.65),(-77.65,-41.00),(-76.65,-41.75),(-77.00,-43.10),(-76.60,-44.35),(-76.85,-45.10),(-77.45,-45.95),(-78.55,-46.50),(-83.00,-47.30),(-87.75,-49.10),(-88.95,-49.10),(-90.25,-48.55),(-92.00,-45.80),(-92.45,-43.20),(-93.75,-40.35)]  # 第六台場(公園データに無い。PLATEAU土地利用の輪郭、ページ座標)
d['features'].append({'geometry':{'type':'Polygon','coordinates':[[[lonx(x),latz(z)] for x,z in EXTRA]]}})
rnd = random.Random(7)
pts = []
for f in d['features']:
    g = f['geometry']
    polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
    for poly in polys:
        outer = np.array([[toX(lo), toZ(la)] for lo, la in poly[0]])
        holes = [Path(np.array([[toX(lo), toZ(la)] for lo, la in h])) for h in poly[1:]]
        P = Path(outer)
        x0, z0 = outer.min(0); x1, z1 = outer.max(0)
        xs = np.arange(x0, x1, STEP); zs = np.arange(z0, z1, STEP)
        if not len(xs) or not len(zs): continue
        gx, gz = np.meshgrid(xs, zs)
        c = np.c_[gx.ravel(), gz.ravel()] + (np.random.default_rng(len(pts)).random((gx.size, 2)) - .5) * STEP * .8
        m = P.contains_points(c)
        for h in holes: m &= ~h.contains_points(c)
        for x, z in c[m]:
            px = sample(lonx(x), latz(z))
            if px is None: continue
            r, gg, b = px
            lum = .3 * r + .59 * gg + .11 * b
            # 木の茂み: 緑が勝っていて、芝生より暗い
            if gg > r * 1.02 and gg > b * 0.98 and 25 < lum < 105 and (2 * gg - r - b) > 8:
                pts.append((x, z, lum))
# 陸の上だけ残す(PLATEAU土地利用の三角形 ground.bin の中にある点)
import gzip
gm=json.load(open(f'{SITE}/ground.json'));gb=gzip.decompress(open(f'{SITE}/ground.bin.gz','rb').read())
o=0;LV=np.frombuffer(gb,np.int16,gm['lv']*2,o).reshape(-1,2)*.05;o+=gm['lv']*4+gm['lv'];o+=(4-o%4)%4
LI=np.frombuffer(gb,np.uint32,gm['li'],o).reshape(-1,3)
T=LV[LI];B=2.0;grid={}
for t,tri in enumerate(T):
    (a0,b0),(a1,b1)=tri.min(0),tri.max(0)
    for gx in range(int(a0//B),int(a1//B)+1):
        for gz in range(int(b0//B),int(b1//B)+1): grid.setdefault((gx,gz),[]).append(t)
def onland(x,z):
    for t in grid.get((int(x//B),int(z//B)),()):
        (ax,az),(bx,bz),(cx,cz)=T[t]
        d1=(x-bx)*(az-bz)-(ax-bx)*(z-bz);d2=(x-cx)*(bz-cz)-(bx-cx)*(z-cz);d3=(x-ax)*(cz-az)-(cx-ax)*(z-az)
        if not ((d1<0 or d2<0 or d3<0) and (d1>0 or d2>0 or d3>0)): return True
    return False
n0=len(pts);pts=[p for p in pts if onland(p[0],p[1])];print('on land',len(pts),'of',n0)
rnd.shuffle(pts)
pts = pts[:CAP]
print('trees', len(pts))
xs = np.array([p[0] for p in pts]); zs = np.array([p[1] for p in pts])
lum = np.array([p[2] for p in pts])
sc = np.clip(150 + (60 - lum) * 1.2 + np.array([rnd.uniform(-35, 35) for _ in pts]), 70, 255).astype(np.uint8)
xy = np.empty(len(pts) * 2, np.int16); xy[0::2] = np.round(xs / .05); xy[1::2] = np.round(zs / .05)
with open(f'{SITE}/trees.bin', 'wb') as fo:
    fo.write(xy.tobytes()); fo.write(sc.tobytes())
print('bytes', len(xy.tobytes()) + len(sc))
