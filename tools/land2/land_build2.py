# Ground surfaces v2 (Dec 2026) from the landscape architects' Overall Landscape Proposals (DCL ERGS-DCL-ZZ-ZZ-DR-L-00001, 150 dpi,
# 5.906 px/m; U = 4550 + 5.906 (z + 5.85), V = 1632.5 - 5.906 (x + 8.39), the drawing's axes the world's), over the whole of the works:
#  - vehicular areas (the drawing leaves them white, 'to engineer's detail'): white flooded from seed points on every road and car park
#    across thin markings (bays, centre lines, arrows), held inside the works (the drawn area), off the buildings, and off blank paper
#    (white more than 8 m from any mark);
#  - every other fill by the legend's colours; outside the works: no class (the estate's own surfaces apply).
# Classes: 0 lawn, 1 meadow / bank / woodland floor, 2 planting, 3 road & car park, 4 tarmac path, 5 courts, 6 synthetic pitch,
#          7 bitmac (dark), 8 buff paving; 255 none.   Writes replica/data/fine.js
import json, base64, numpy as np, cv2
from scipy import ndimage as ndi
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
K = 5.906; U0, V0, U1, V1 = 1300, 300, 6300, 2800
a = np.asarray(Image.open('/home/claude/land/landhi.png').convert('RGB')).astype(np.int16)[V0:V1, U0:U1]
H0, W0 = a.shape[:2]
mn = a.min(2); mx = a.max(2); sat = mx - mn; L = a.mean(2)
PAL = [(0, [(184,216,136),(200,248,136),(192,248,136),(216,248,184),(216,232,168),(200,232,152),(136,248,136),(216,232,184),(208,232,208)]),
       (1, [(224,248,200),(232,248,216),(232,248,200),(152,184,88),(104,200,88),(104,184,88),(232,232,120),(224,232,120),(232,80,72),(240,80,88),(248,88,88),(216,56,40),(176,208,136),(168,200,128)]),
       (2, [(24,152,56),(24,104,56),(8,152,40),(16,96,48),(0,144,32),(96,192,80),(144,184,80),(104,216,0),(88,184,0),(72,144,0)]),
       (4, [(224,224,224),(216,216,216),(232,232,232),(222,222,222),(208,208,208),(200,200,200),(192,192,192)]),
       (5, [(184,184,184)]),
       (6, [(168,184,168),(168,184,160)]),
       (7, [(96,96,96),(112,112,112),(104,104,104),(120,120,120),(128,128,128)]),
       (8, [(216,200,168),(248,216,184),(208,200,168)])]
cls = np.full((H0, W0), 254, np.uint8); best = np.full((H0, W0), 1e9, np.float32)
for c, cols in PAL:
    for rgb in cols:
        d = np.sqrt(((a.astype(np.int32) - np.array(rgb, np.int32)) ** 2).sum(axis=2).astype(np.float32)); m = (d < best) & (d < 24); cls[m] = c; best[m] = d[m]
white = mn >= 236
dark = (L < 205) & (sat < 40)
cls[white] = 253                                  # (decided below)
# --- vehicular areas ---
op = cv2.morphologyEx(dark.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)).astype(bool)
fill = ~(op | (~white & ~dark))
works = np.load('works.npy')
foot = np.load('foot.npy')                        # the game's building footprints, 0.5 m from (-170, -470)
vv, uu = np.mgrid[0:H0, 0:W0]
zz = (uu + U0 - 4550) / K - 5.85; xx = (1632.5 - (vv + V0)) / K - 8.39
ci = np.floor((xx + 170) / 0.5).astype(int); cj = np.floor((zz + 470) / 0.5).astype(int)
ok = (ci >= 0) & (ci < 670) & (cj >= 0) & (cj < 1420)
fp = np.zeros((H0, W0), bool); fp[ok] = foot[cj[ok], ci[ok]] > 0
fp = cv2.dilate(fp.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))).astype(bool)
dt = ndi.distance_transform_edt(white); core = dt > 8 * K
paper = ndi.distance_transform_edt(~core) < 8 * K
# held off by hand: Castle Lane in front of its houses (the lane itself is the estate's road) and the houses' plots
EXCL = [[(-28, -420), (-28, -345), (-82, -345), (-82, -420)]]
from matplotlib.path import Path
ex = np.zeros((H0, W0), bool)
for P in EXCL:
    pts = np.column_stack([xx.ravel(), zz.ravel()]); ex |= Path(P).contains_points(pts).reshape(H0, W0)
EAST = [(79.2, 138.1), (83.5, 151.3), (74.2, 156.7), (45.4, 174.5), (36.1, 161.8), (39.4, 158.1), (59.8, 138.1)]   # (the bays of the car park inside the Reay Memorial Gates)
from matplotlib.path import Path as _P
eastp = _P(EAST).contains_points(np.column_stack([xx.ravel(), zz.ravel()])).reshape(H0, W0)
works = works | eastp
cand = fill & ~paper & ~fp & works & ~ex
lab, n = ndi.label(cand)
seeds = json.load(open('seeds.json')); keep = set()
for name, x, z in seeds:
    u = int(4550 + K * (z + 5.85)) - U0; v = int(1632.5 - K * (x + 8.39)) - V0
    win = lab[v-8:v+9, u-8:u+9]; ls = win[win > 0]
    if len(ls): keep.add(int(np.bincount(ls).argmax()))
    else: print('seed missed', name)
road = np.isin(lab, list(keep))
road = cv2.morphologyEx(road.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)).astype(bool) & ~fp
cls[road] = 3
cls[(cls == 253) & ~road] = 0                      # other white inside the works: lawn (blank ground) - outside it: none
# the bays of the east car park by the gates: white between lines in a tarmac surround (no white link to the drive)
cls[eastp & (white | dark)] = 3
# the mouth of the drive at the Reay Memorial Gates, out to Lough Shore Road (the plan stops at its site boundary there)
APRON = [(-22.7, 202.8), (-15.9, 216.0), (-21.4, 229.7), (-39.1, 213.9)]
apr = _P(APRON).contains_points(np.column_stack([xx.ravel(), zz.ravel()])).reshape(H0, W0)
cls[apr] = 3; works = works | apr
cls[~works | ex] = 255
np.save('road.npy', cls == 3)
# line-work (254: lines, text) takes the majority of its neighbours
def majority(arr, r, classes):
    bestf = np.zeros(arr.shape, np.float32); out = arr.copy()
    for c in classes:
        f = cv2.boxFilter((arr == c).astype(np.float32), -1, (2 * r + 1, 2 * r + 1), normalize=True)
        m = f > bestf; out[m] = c; bestf[m] = f[m]
    return out
CL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 255]
lines = cls == 254
m1 = majority(np.where(lines, 250, cls).astype(np.uint8), 3, CL); cls[lines] = m1[lines]
cls[cls == 254] = 0
# --- to the world grid, 0.5 m ---
X0, X1, Z0, Z1, RES = -176, 168, -464, 248, 0.5
W, H = int((X1 - X0) / RES), int((Z1 - Z0) / RES)
xs = X0 + (np.arange(W) + 0.5) * RES; zs = Z0 + (np.arange(H) + 0.5) * RES
XX, ZZ = np.meshgrid(xs, zs)
votes = np.zeros((10, H, W), np.uint8)
for dx in (-0.17, 0.0, 0.17):
    for dz in (-0.17, 0.0, 0.17):
        U = np.round(4550 + K * (ZZ + dz + 5.85)).astype(int) - U0; V = np.round(1632.5 - K * (XX + dx + 8.39)).astype(int) - V0
        inside = (U >= 0) & (U < W0) & (V >= 0) & (V < H0)
        s = np.full((H, W), 255, np.uint8); s[inside] = cls[V[inside], U[inside]]
        for k, c in enumerate(CL): votes[k] += (s == c)
out = np.array(CL, np.uint8)[votes.argmax(0)]
# tidy: a majority filter over 1.5 m (text and hatching gone, edges kept); road crumbs smaller than a bay: lawn
out = majority(out, 1, CL)
lab, n = ndi.label(out == 3); sz = ndi.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1))
out[np.isin(lab, np.where(sz < 40)[0] + 1)] = 0
np.save('fine_out.npy', out)
flat = out.ravel(); runs = []; cur = int(flat[0]); cnt = 0
for v in flat:
    v = int(v)
    if v == cur and cnt < 255: cnt += 1
    else: runs += [cur, cnt]; cur = v; cnt = 1
runs += [cur, cnt]
b64 = base64.b64encode(bytes(runs)).decode()
open('/home/claude/mrbutlersctf/replica/data/fine.js', 'w').write("/* The grounds' surfaces at 0.5 m over the whole of the works, from the landscape architects' Overall Landscape Proposals (tools/land2/land_build2.py); 255 = beyond the works. */\n(function (BC) { BC.FINE = " + json.dumps({'x0': X0, 'z0': Z0, 'res': RES, 'w': W, 'h': H, 'rle': b64}) + "; })(window.BC = window.BC || {});\n")
print('cells', W, H, 'runs', len(runs) // 2, 'bytes', len(b64), {c: int((out == c).sum()) for c in CL})
pal = np.zeros((256, 3), np.uint8); pal[[0,1,2,3,4,5,6,7,8,255]] = [[150,200,110],[120,160,80],[30,110,50],[60,60,66],[190,186,178],[160,160,160],[90,130,90],[110,110,110],[210,190,160],[255,255,255]]
img = pal[out]; img = np.flipud(img.transpose(1, 0, 2)); Image.fromarray(img).save('fine2.png')
