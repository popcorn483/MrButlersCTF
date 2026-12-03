# Fine ground surfaces for the replica from the landscape architects' 'Overall Landscape Proposals' (David Clarke Associates,
# ERGS-DCL-ZZ-ZZ-DR-L-00001, 1:1000 @ A0, rendered at 150 dpi), registered to the world by the buildings' walls
# (U = 4550 + 5.906 (z + 5.85), V = 1632.5 - 5.906 (x + 8.39); the plan's north is world -x). 0.5 m cells over the school grounds.
# Classes: 0 lawn, 1 rough grass / meadow, 2 planting beds (shrubs), 3 road / car park (asphalt), 4 paving, 5 courts (grey),
#          6 pitch (synthetic), 7 dark block paving, 8 buff paving / resin gravel.  Writes replica/data/fine.js
import json, numpy as np, cv2, base64, re
from scipy import ndimage as ndi
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
im = np.asarray(Image.open('/home/claude/land/landhi.png').convert('RGB')).astype(np.int16)
K = 5.906
X0, Z0, RES, W, H = -160.0, -320.0, 0.5, 580, 880           # world cells (x along W, z along H)
PAL = [(0, [(184,216,136),(200,248,136),(232,248,200),(216,248,184),(216,232,216),(216,232,168),(232,248,216),(200,232,152),(136,248,136),(216,232,184),(232,88,72),(248,88,88),(216,56,40)]),
       (1, [(152,184,88),(104,200,88),(104,184,88),(104,216,8),(88,184,8),(232,232,120)]),
       (2, [(24,152,56),(24,104,56),(8,152,40)]),
       (3, [(248,248,248)]),
       (4, [(232,232,232),(222,222,222)]),
       (5, [(200,200,200),(184,184,184),(208,208,208)]),
       (6, [(168,184,168)]),
       (7, [(152,152,152),(120,120,120),(104,104,104)]),
       (8, [(216,200,168),(248,216,184)])]
xs = X0 + (np.arange(W) + 0.5) * RES; zs = Z0 + (np.arange(H) + 0.5) * RES
XX, ZZ = np.meshgrid(xs, zs)
U = np.clip(np.round(4550 + K * (ZZ + 5.85)).astype(int), 0, im.shape[1] - 1); V = np.clip(np.round(1632.5 - K * (XX + 8.39)).astype(int), 0, im.shape[0] - 1)
px = im[V, U]
cls = np.full((H, W), 255, np.uint8); best = np.full((H, W), 1e9)
for c, cols in PAL:
    for rgb in cols:
        d = np.sqrt(((px - np.array(rgb)) ** 2).sum(axis=2)); m = (d < best) & (d < 26); cls[m] = c; best = np.where(m, d, best)
# white: a road or car park where it is a strip (or bays between lines); where it opens out wider than 14 m it is the drawing's
# blank paper beyond the works
white = cls == 3
core = cv2.erode(white.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (29, 29)))
paper = cv2.dilate(core, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (33, 33))).astype(bool)
unk = cls == 255
idx = ndi.distance_transform_edt(unk, return_distances=False, return_indices=True)
cls = cls[idx[0], idx[1]]
# (west of the school the drawing is hatched over blank paper: there, white is a road only where the site plan has one)
s = open('/home/claude/mrbutlersctf/replica/data/site.js').read(); i = s.index('BC.GROUNDS = ') + 13
G, _ = json.JSONDecoder().raw_decode(s[i:])
old = np.frombuffer(base64.b64decode(G['cls']), dtype=np.uint8).reshape(G['h'], G['w'])
oi = np.clip(np.floor(XX - G['x0']).astype(int), 0, G['w'] - 1); oj = np.clip(np.floor(ZZ - G['z0']).astype(int), 0, G['h'] - 1)
hard = ndi.binary_dilation(old[oj, oi] >= 3, iterations=3)
# (a wide white area is blank paper - unless the site plan draws a road, car park, yard or hard play surface there: the service
#  yards, the car parks and the hard playground north of the school are white on the landscape drawing too)
siteHard = ndi.binary_dilation(np.isin(old[oj, oi], [3, 4, 9]), iterations=2)
cls[(cls == 3) & paper & ~siteHard] = 0
cls[(cls == 3) & (XX < -122) & ~hard] = 0
# tidy: a majority filter over 2.5 m, twice (line-work, text and hatching gone; edges kept)
def majority(a, r):
    best = np.zeros(a.shape, np.float32); out = a.copy()
    for c in range(9):
        f = cv2.boxFilter((a == c).astype(np.float32), -1, (2 * r + 1, 2 * r + 1), normalize=True)
        m = f > best; out[m] = c; best[m] = f[m]
    return out
cls = majority(cls, 2); cls = majority(cls, 2)
# road fragments smaller than a parking bay are paper showing through: lawn
lab, n = ndi.label(cls == 3); sz = ndi.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1))
small = np.isin(lab, np.where(sz < 160)[0] + 1); cls[small] = 0
# run-length code, row by row
flat = cls.ravel(); runs = []; cur = flat[0]; n = 0
for v in flat:
    if v == cur and n < 255: n += 1
    else: runs += [int(cur), n]; cur = v; n = 1
runs += [int(cur), n]
b64 = base64.b64encode(bytes(runs)).decode()
open('/home/claude/mrbutlersctf/replica/data/fine.js', 'w').write("/* The school grounds' surfaces at 0.5 m from the landscape architects' Overall Landscape Proposals (tools/land_build.py). */\n(function (BC) { BC.FINE = " + json.dumps({'x0': X0, 'z0': Z0, 'res': RES, 'w': W, 'h': H, 'rle': b64}) + "; })(window.BC = window.BC || {});\n")
print('runs', len(runs) // 2, 'bytes', len(b64), np.bincount(cls.ravel(), minlength=9))
pal = np.array([[150,200,110],[120,160,80],[30,110,50],[70,72,76],[190,186,178],[160,160,160],[90,130,90],[110,110,110],[210,190,160]], np.uint8)
Image.fromarray(pal[cls]).save('/tmp/s/fine.png')
