# Site surfaces for the replica: classes from the architects' Proposed Site Plan 04 (registered to the world), the lough from the
# satellite water map, trees from the site plan. Output replica/data/site.js
import json, base64, numpy as np, cv2, subprocess
from scipy import ndimage as ndi
im=cv2.imread('out/site_world.png')[:,:,::-1].astype(np.int16); meta=json.load(open('out/site_world.json'))
X0,Z0=meta['X0'],meta['Z0']   # 1 m raster
PAL=[  # class, rgb
 (0,(211,234,185)),(6,(223,241,222)),(0,(197,218,200)),
 (1,(168,188,159)),(1,(160,182,152)),
 (2,(184,205,146)),(2,(190,202,164)),
 (3,(197,185,166)),(3,(205,197,184)),(3,(189,178,160)),
 (4,(178,178,178)),(4,(165,165,165)),
 (5,(232,232,232)),(5,(225,225,225)),
 (6,(216,210,178)),(6,(241,238,225)),(6,(224,220,206)),
 (7,(147,188,84)),(7,(160,195,110)),
 (9,(225,200,225)),(9,(240,215,240)),
 (10,(254,254,254))]
cls=np.full(im.shape[:2],255,np.uint8); best=np.full(im.shape[:2],1e9)
for c,rgb in PAL:
    d=np.sqrt(((im-np.array(rgb))**2).sum(axis=2)); m=(d<best)&(d<20); cls[m]=c; best=np.where(m,d,best)
# unknown (line-work, text, symbols): take the most common class round about
unk=cls==255
for it in range(6):
    if not unk.any(): break
    out=cls.copy()
    for c in np.unique(cls[~unk]):
        pass
    k=np.ones((5,5),np.uint8)
    # nearest known pixel
    idx=ndi.distance_transform_edt(unk,return_distances=False,return_indices=True)
    cls=cls[idx[0],idx[1]]; unk=cls==255
# clean speckle: mode filter via per-class box counts
counts=np.stack([cv2.boxFilter((cls==c).astype(np.float32),-1,(5,5)) for c in range(11)]); cls=counts.argmax(0).astype(np.uint8)
# pitches and courts (synthetic surfaces read as the bank colour): tennis courts and the three grass pitches NW from the plan
def orect(cx,cz,w,d,a,val):
    c,s=np.cos(a),np.sin(a); pts=[]
    for u,v in ((-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)): pts.append((cx+u*c+v*s-X0, cz-u*s+v*c-Z0))
    cv2.fillPoly(cls,[np.int32(pts)],val)
orect(43,-163.9,44,24.3,-0.411,8)
# outside the site boundary the plan is white (unknown land): grass
site=cv2.morphologyEx(((cls!=10)&(cls!=5)).astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(41,41)))
lab,n=ndi.label(site); sizes=ndi.sum(site,lab,range(1,n+1)); keep=1+int(np.argmax(sizes)); site=ndi.binary_fill_holes(lab==keep)
cls[~site]=0
cls[(cls==10)&site]=6
H,W=cls.shape
enc=base64.b64encode(cls.tobytes()).decode()
src=open('/home/claude/mrbutlersctf/game/js/site.js').read(); SITE=json.loads(src[src.index('BC.SITE = ')+10:src.rindex('; })')])
src=open('/home/claude/mrbutlersctf/game/js/trees.js').read(); TREES=json.loads(src[src.index('BC.TREES = ')+11:src.rindex('; })')])
js="/* The grounds (tools/replica/site_build.py): surfaces from the architects' Proposed Site Plan 04 (1 m), the lough from the satellite map, trees from the plan. */\n"
HG_=json.load(open('out/hgt.json'))
js+="(function (BC) { BC.GROUNDS = "+json.dumps({'x0':X0,'z0':Z0,'w':W,'h':H,'cls':enc,'hgt':HG_,'water':{'ext':SITE['ext'],'cell':SITE['cell'],'n':SITE['n'],'d':SITE['water']},'trees':TREES},separators=(',',':'))+"; })(window.BC = window.BC || {});\n"
open('/home/claude/mrbutlersctf/replica/data/site.js','w').write(js); print(len(js), np.bincount(cls.ravel(),minlength=11))
v=np.array([[120,170,90],[95,130,85],[60,100,50],[90,90,95],[130,130,135],[200,200,200],[220,200,160],[60,160,40],[40,110,140],[200,100,200],[255,255,255]],np.uint8)
cv2.imwrite('/tmp/cls.png',v[cls][::,:,::-1])
