# なくなった建物の跡を、航空写真(z17)から周りの地面で埋めた画像を作る(v52)。RGB=埋めた写真、A=建物の足元(縁は6mでぼかす)
import pickle,math,numpy as np,cv2,json
from shapely.ops import unary_union
O=pickle.load(open('only2.pkl','rb'));sel=pickle.load(open('sel.pkl','rb'));d={o['id']:o for o in O}
im=cv2.imread('/home/claude/src/odaiba-kuro/aerial-z17.jpg')[:,:,::-1];H,W,_=im.shape
RES=.1;meta={}
im6=cv2.imread('/home/claude/src/odaiba-kuro/aerial.jpg')[:,:,::-1];H6,W6,_=im6.shape
def uv(x,z):
    dl=x/9048.0434;r=-z/11132.*.01745329252;yy=r*1.2303212+.4408991*r*r
    return (dl+.013427)/.038452*W,(.00025067446-yy)/(.00025067446+.00032455755)*H
for name,ids in [('oedo',sel['onsen']),('pal',list(sel['palette']))]:
    u=unary_union([d[i]['hull'].buffer(.45) for i in ids])
    x0,z0,x1,z1=u.bounds;x0-=2;z0-=2;x1+=2;z1+=2
    nx,nz=int((x1-x0)/RES),int((z1-z0)/RES)
    X,Z=np.meshgrid(x0+(np.arange(nx)+.5)*RES,z0+(np.arange(nz)+.5)*RES)
    U,V=uv(X,Z);ph=cv2.remap(im,U.astype(np.float32),V.astype(np.float32),cv2.INTER_LINEAR)
    # z17の範囲外(南の端)はz16の写真で補う
    dl=X/9048.0434;r=-Z/11132.*.01745329252;yy=r*1.2303212+.4408991*r*r
    U6=((dl+.035399)/.076904*W6).astype(np.float32);V6=((.00058623139-yy)/(.00058623139+.00056424330)*H6).astype(np.float32)
    ph6=cv2.remap(im6,U6,V6,cv2.INTER_CUBIC);out=(U<0)|(U>W-1)|(V<0)|(V>H-1);ph[out]=ph6[out]
    mask=np.zeros((nz,nx),np.uint8)
    for g in (u.geoms if u.geom_type=='MultiPolygon' else [u]):
        pts=np.array([((x-x0)/RES,(z-z0)/RES) for x,z in g.exterior.coords],np.int32);cv2.fillPoly(mask,[pts],255)
    fill=cv2.inpaint(np.ascontiguousarray(ph),mask,12,cv2.INPAINT_TELEA)
    # 埋めた所は平らになりすぎるので、細かいざらつきを少し足す
    rng=np.random.default_rng(1);n=cv2.GaussianBlur(rng.normal(0,1,(nz,nx)).astype(np.float32),(0,0),1.2)*9
    fill=np.clip(fill.astype(np.float32)+n[...,None]*(mask[...,None]/255.),0,255).astype(np.uint8)
    dist=cv2.distanceTransform(mask,cv2.DIST_L2,5)
    a=np.clip(dist/6.,0,1);a=(a*a*(3-2*a)*255).astype(np.uint8)
    rgba=np.dstack([fill,a]);cv2.imwrite(f'lot-{name}.png',cv2.cvtColor(rgba,cv2.COLOR_RGBA2BGRA))
    prev=ph.copy();prev[mask>0]=(prev[mask>0]*.5+np.array([255,0,0])*.5).astype(np.uint8)
    cv2.imwrite(f'lotprev-{name}.png',np.hstack([prev,(fill*(a[...,None]/255.)+ph*(1-a[...,None]/255.)).astype(np.uint8)])[:,:,::-1])
    meta[name]=[round(x0,3),round(z0,3),round(x1-x0,3),round(z1-z0,3)];print(name,nx,nz,meta[name])
json.dump(meta,open('lotmeta.json','w'))
