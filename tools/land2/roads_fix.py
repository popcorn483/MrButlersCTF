# Roads that lead somewhere (Dec 2026): a pass over replica/data/fine.js after land_build2.py -
#  1. the school's main drive (the site plan's gate drive, 6 m) put back where the landscape plan's raster lost it to the grass, so
#     it runs unbroken from the Lough Shore Road gate to the car parks;
#  2. stray "road" the raster read from fences, hatching and boundary line-work - pieces of asphalt cut off from every road - given
#     back to whatever surrounds them. Real stand-alone hard standings (a house's drive, the boathouse apron, a service yard, the
#     lower car park's loop) are kept.
import json, base64, numpy as np
from scipy import ndimage as ndi
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
REP = '/home/claude/mrbutlersctf/replica/data/'
s = open(REP + 'fine.js').read(); i = s.index('BC.FINE = ') + 10; FN, end = json.JSONDecoder().raw_decode(s[i:])
rb = base64.b64decode(FN['rle']); fc = np.zeros(FN['w'] * FN['h'], np.uint8); p = 0
for k in range(0, len(rb), 2): fc[p:p + rb[k + 1]] = rb[k]; p += rb[k + 1]
F = fc.reshape(FN['h'], FN['w']); X0, Z0, RES = FN['x0'], FN['z0'], FN['res']; H, W = F.shape
xs = X0 + (np.arange(W) + 0.5) * RES; zs = Z0 + (np.arange(H) + 0.5) * RES; XX, ZZ = np.meshgrid(xs, zs)
site = open('/home/claude/mrbutlersctf/game/js/site.js').read()
def arr(key): j = site.index('"%s":' % key) + len(key) + 3; return np.array(json.JSONDecoder().raw_decode(site[j:])[0])
def seg_dist(P, X, Z):
    d = np.full(X.shape, 1e9)
    for a, b in zip(P[:-1], P[1:]):
        dx, dz = b - a; l2 = dx * dx + dz * dz or 1; t = np.clip(((X - a[0]) * dx + (Z - a[1]) * dz) / l2, 0, 1)
        d = np.minimum(d, np.hypot(X - a[0] - dx * t, Z - a[1] - dz * t))
    return d
GRASS = (F <= 2) | (F == 255)   # (grass, or past the plan's edge where the site plan's 1 m classes are used)
# 1. the gate drive (its last stretch, north of z -20, is the car park's own road)
GD = arr('gateDrive'); k = next(i for i, q in enumerate(GD) if q[1] < -20); gd = seg_dist(GD[:k + 1], XX, ZZ) <= 3.0
n1 = int((gd & GRASS).sum()); F[gd & GRASS] = 3
# 2. stray asphalt: road pieces joined to no road - over the ground as the game reads it (this raster, else the site plan's 1 m classes)
gr = open(REP + 'site.js').read(); j = gr.index('BC.GROUNDS = ') + 13; GRD = json.JSONDecoder().raw_decode(gr[j:])[0]
SC = np.frombuffer(base64.b64decode(GRD['cls']), np.uint8).reshape(GRD['h'], GRD['w'])
W2F = {0: 0, 1: 1, 2: 2, 3: 3, 4: 3, 5: 3, 6: 4, 7: 6, 8: 5, 9: 7, 10: 8}
si = np.clip(np.floor(XX - GRD['x0']).astype(int), 0, GRD['w'] - 1); sj = np.clip(np.floor(ZZ - GRD['z0']).astype(int), 0, GRD['h'] - 1)
SITEF = np.vectorize(lambda v: W2F.get(int(v), 0))(SC)[sj, si].astype(np.uint8)
EFF = np.where(F == 255, SITEF, F)
lt = open(REP + 'lane_trees.js').read(); j = lt.index('BC.LANE_TREES = ') + 16; LANE = np.array(json.JSONDecoder().raw_decode(lt[j:])[0]['region'])
from matplotlib.path import Path
inl = (ZZ < -330) & Path(LANE).contains_points(np.c_[XX.ravel(), ZZ.ravel()]).reshape(XX.shape); EFF[inl] = 0   # (the aerial's ground there: js/world.js)
ROAD = (EFF == 3) | (EFF == 7); lab, n = ndi.label(ROAD, np.ones((3, 3))); area = ndi.sum(ROAD, lab, range(1, n + 1)) * RES * RES
near = np.zeros_like(ROAD)
for key, hw in (('a46', 3.7), ('castleLane', 2.3)): near |= seg_dist(arr(key), XX, ZZ) <= hw + 6
gs = open(REP + 'grounds2.js').read(); j = gs.index('BC.GROUNDS2 = ') + 14; G2 = json.JSONDecoder().raw_decode(gs[j:])[0]
near |= seg_dist(np.array(G2['towpath']), XX, ZZ) <= 6
KEEP = [(-110.5, 84.5), (155.5, 26.5), (8.0, 161.0), (24.5, -135.5), (100.0, 142.0)]
cen = ndi.center_of_mass(ROAD, lab, range(1, n + 1)); touch = ndi.maximum(near, lab, range(1, n + 1))
gone = []; n3 = 0
for k in range(n):
    if area[k] >= 1000 or touch[k]: continue
    cz, cx = Z0 + (cen[k][0] + 0.5) * RES, X0 + (cen[k][1] + 0.5) * RES
    if any(abs(cx - a) < 12 and abs(cz - b) < 12 for a, b in KEEP): continue
    m = lab == k + 1; ring = ndi.binary_dilation(m, np.ones((5, 5))) & ~m & ~ROAD
    v = np.bincount(EFF[ring], minlength=256); F[m] = int(v.argmax()) if v.sum() else 0; gone.append((round(cx, 1), round(cz, 1), round(area[k], 1))); n3 += int(m.sum())
# 3. kept pieces that stop just short of the network (a kerb or verge line read as a gap): joined to it, 4 m wide
EFF = np.where(F == 255, SITEF, F); EFF[inl] = 0
ROAD = (EFF == 3) | (EFF == 7); lab, n = ndi.label(ROAD, np.ones((3, 3))); area = ndi.sum(ROAD, lab, range(1, n + 1)); main = int(np.argmax(area)) + 1
from scipy.spatial import cKDTree
mj, mi = np.nonzero(lab == main); TM = cKDTree(np.c_[mi, mj]); n4 = 0
for k in range(1, n + 1):
    if k == main or area[k - 1] * RES * RES < 100: continue
    cj, ci = np.nonzero(lab == k); d, ix = TM.query(np.c_[ci, cj]); q = int(np.argmin(d))
    if d[q] * RES > 4.5: continue
    a0 = np.array([ci[q], cj[q]], float); b0 = TM.data[ix[q]]
    for t in np.linspace(0, 1, 40):
        c0 = a0 + (b0 - a0) * t; jj, ii = np.ogrid[:H, :W]
        y0, y1, x0, x1 = int(c0[1]) - 5, int(c0[1]) + 6, int(c0[0]) - 5, int(c0[0]) + 6
        win = (np.hypot(np.arange(x0, x1)[None, :] - c0[0], np.arange(y0, y1)[:, None] - c0[1]) <= 4)
        blk = F[y0:y1, x0:x1]; sel = win & ((blk <= 2) | (blk == 255)); n4 += int(sel.sum()); blk[sel] = 3
print('joined cells', n4)
print('drive cells', n1, 'stray pieces', len(gone), 'cells', n3)
flat = F.ravel(); runs = []; cur = int(flat[0]); cnt = 0
for v in flat:
    v = int(v)
    if v == cur and cnt < 255: cnt += 1
    else: runs += [cur, cnt]; cur = v; cnt = 1
runs += [cur, cnt]
FN['rle'] = base64.b64encode(bytes(runs)).decode()
open(REP + 'fine.js', 'w').write(s[:i] + json.dumps(FN, separators=(',', ':')) + s[i + end:])
