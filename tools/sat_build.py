"""Portora surroundings from Google Maps satellite (zoom 17, two tiles) -> game/js/site.js

Geo-referencing: tile s1 centred 54.3515,-7.6555; tile s2 centred 54.3548,-7.6590 (offset -264,-427 px in s1 frame).
Scale 0.86 m/px from four Google place markers (ERGS Portora site, Royal Boat Club, Portora Gates, Castle Lane House).
The ERGS marker is Portora House (world -6,-20). The floor plans' "up" (-z) is true bearing 310 deg (from the parking plan
vs the A46 bearing), so world +x is bearing 40 deg. 1 m = 1.6 units; beyond 380 units from the school the land is
compressed radially (x0.45) so Portora Castle and the lock fit in the world.
"""
import numpy as np, json, base64
from PIL import Image
from scipy import ndimage as ndi

MPP = 0.86; ORIG = (868, 399); S2OFF = (-264, -427)
B = np.radians(40.0); ca, sa = np.sin(B), np.cos(B)       # world +x = bearing 40: (E,N) components
CX, CZ, R0, KC = -10.0, -100.0, 380.0, 0.45
def px2en(px, py): return ((px - ORIG[0]) * MPP, -(py - ORIG[1]) * MPP)
def en2w(E, N):
    x = -6 + 1.6 * (E * ca + N * sa)          # (E,N).(sin40, cos40)
    z = -20 + 1.6 * (E * sa - N * ca)         # minus (E,N).(sin310, cos310) = (E cos40 - N sin40)... see note
    return x, z
# note: world up (-z) is bearing 310 -> unit (sin310, cos310) = (-0.766, 0.643); z = -(E*-0.766 + N*0.643)*1.6
def en2w(E, N):
    x = -6 + 1.6 * (E * 0.6428 + N * 0.7660)
    z = -20 + 1.6 * (E * 0.7660 - N * 0.6428)
    return x, z
def comp(x, z):
    dx, dz = x - CX, z - CZ; d = np.hypot(dx, dz)
    f = np.where(d > R0, (R0 + (d - R0) * KC) / np.maximum(d, 1e-6), 1.0)
    return CX + dx * f, CZ + dz * f
def P(px, py, tile=1):
    if tile == 2: px, py = px + S2OFF[0], py + S2OFF[1]
    E, N = px2en(px, py); x, z = en2w(E, N); x, z = comp(np.array(x), np.array(z)); return [round(float(x), 1), round(float(z), 1)]

# ---------- classify both tiles ----------
def classify(f):
    a = np.asarray(Image.open(f).convert('RGB')).astype(float); G, Bc = a[..., 1], a[..., 2]; L = a.mean(2)
    gb = ndi.uniform_filter(G / np.maximum(Bc, 1), 9)
    sd = np.sqrt(np.maximum(ndi.uniform_filter(L * L, 7) - ndi.uniform_filter(L, 7) ** 2, 0))
    water = (gb < 0.745) & (sd < 9)
    water = ndi.binary_closing(ndi.binary_opening(water, iterations=2), iterations=3)
    lab, n = ndi.label(water); sz = ndi.sum(water, lab, range(1, n + 1)); keep = np.zeros(n + 1, bool); keep[1:] = sz > 30000; water = keep[lab]
    bright = ndi.binary_dilation(L > 190, iterations=3)          # map labels / UI text
    trees = (sd > 13) & ~water & (L < 150) & ~bright
    ui = np.zeros(L.shape, bool); ui[:500, :400] = True; ui[:52, 400:1060] = True; ui[630:, 1420:] = True; ui[650:, 60:150] = True; ui[735:, :] = True
    return water & ~ui, ndi.binary_opening(trees, iterations=1) & ~ui, ~ui
w1, t1, v1 = classify('s1.jpg'); w2, t2, v2 = classify('s2.jpg')

# ---------- world grids (5 units) ----------
EXT, CELL = 720, 5
NG = int(2 * EXT / CELL)
water = np.zeros((NG, NG), np.int8)        # 1 water, 0 land, -1 unknown
seen = np.zeros((NG, NG), bool)
treed = np.zeros((NG, NG), float); tcount = np.zeros((NG, NG), float)
for tile, (W, T, V) in ((2, (w2, t2, v2)), (1, (w1, t1, v1))):
    ys, xs = np.nonzero(V[::2, ::2]); ys *= 2; xs *= 2
    ox, oy = (S2OFF if tile == 2 else (0, 0))
    E, N = px2en(xs + ox, ys + oy); x, z = en2w(E, N); x, z = comp(x, z)
    gi = ((x + EXT) / CELL).astype(int); gj = ((z + EXT) / CELL).astype(int)
    ok = (gi >= 0) & (gj >= 0) & (gi < NG) & (gj < NG)
    gi, gj, ys2, xs2 = gi[ok], gj[ok], ys[ok], xs[ok]
    water[gj, gi] = W[ys2, xs2].astype(np.int8); seen[gj, gi] = True
    np.add.at(treed, (gj, gi), T[ys2, xs2].astype(float)); np.add.at(tcount, (gj, gi), 1)
seen = ndi.binary_closing(seen, iterations=2)
wm = ndi.binary_closing(water == 1, iterations=2) & seen
# outside the imagery: carry the river on along its last direction (simple nearest fill)
idx = ndi.distance_transform_edt(~seen, return_distances=False, return_indices=True)
wm = wm[idx[0], idx[1]]
dl = ndi.distance_transform_edt(~wm) * CELL; dw = ndi.distance_transform_edt(wm) * CELL
signed = np.clip(np.where(wm, -dw, dl) / 2, -127, 127).astype(int) + 128
WB64 = base64.b64encode(signed.astype(np.uint8).tobytes()).decode()

# ---------- features traced on the tiles (pixel coords) ----------
A46 = [P(400, 425, 2), P(540, 470, 2), P(628, 512, 2), P(700, 560, 2), P(800, 625, 2), P(600, 292), P(640, 360), P(690, 450), P(740, 520), P(800, 580), P(900, 632), P(1000, 668), P(1100, 735)]
CASTLE_LANE = [P(600, 300), P(611, 273), P(560, 120), P(536, 23), P(800, 450, 2), P(790, 400, 2), P(760, 300, 2), P(775, 215, 2)]
GATE_DRIVE = [P(998, 606), P(965, 560), P(935, 515), P(905, 470), P(880, 432)]
RIVER = [P(800, 160, 2), P(960, 260, 2), P(1130, 380, 2), P(1300, 520, 2), P(1130, 200), P(1250, 380), P(1400, 560), P(1560, 700)]
FEAT = dict(
    gates=P(998, 606), boat=P(1056, 371), castle=P(773, 205, 2), lock=P(723, 147, 2), castleLaneHouse=P(585, 104),
    hockey=P(805, 195), willowbridge=P(700, 380),
    field=[P(548, 250, 2), P(700, 225, 2), P(790, 600, 2), P(615, 620, 2)],
)
# trees: sample the canopy density on a 7-unit grid
trees = []
rng = np.random.default_rng(7)
dens = np.where(tcount > 0, treed / np.maximum(tcount, 1), 0)
for j in range(NG):
    for i in range(NG):
        if dens[j, i] > 0.42 and not wm[j, i] and rng.random() < 0.55:
            x = -EXT + (i + rng.random()) * CELL; z = -EXT + (j + rng.random()) * CELL
            trees.append([round(x, 1), round(z, 1), round(0.8 + dens[j, i] * 0.9 + rng.random() * 0.3, 2)])
out = dict(ext=EXT, cell=CELL, n=NG, water=WB64, a46=A46, castleLane=CASTLE_LANE, gateDrive=GATE_DRIVE, river=RIVER, feat=FEAT, trees=trees,
           note='Traced from Google Maps satellite imagery (zoom 17), geo-referenced to Google place markers.')
js = '/* Generated by tools/sat_build.py from Google Maps satellite imagery of Portora Hill — do not edit by hand. */\n(function (BC) { BC.SITE = ' + json.dumps(out, separators=(',', ':')) + '; })(window.BC = window.BC || {});\n'
open('/home/claude/mrbutlersctf/game/js/site.js', 'w').write(js)
print('trees', len(trees), 'site.js', len(js) // 1024, 'KB'); print(json.dumps(FEAT)); print('A46', A46[:3], '... gates drive', GATE_DRIVE)
# preview
img = np.zeros((NG, NG, 3), np.uint8); img[...] = (90, 150, 80); img[wm] = (40, 90, 200)
for t in trees: img[int((t[1] + EXT) / CELL), int((t[0] + EXT) / CELL)] = (20, 70, 20)
for poly, c in ((A46, (60, 60, 60)), (CASTLE_LANE, (120, 100, 80)), (GATE_DRIVE, (200, 200, 200)), (RIVER, (255, 255, 255))):
    for (x, z) in poly: img[max(0, min(NG - 1, int((z + EXT) / CELL))), max(0, min(NG - 1, int((x + EXT) / CELL)))] = c
for k in ('gates', 'boat', 'castle', 'hockey'):
    x, z = FEAT[k]; img[int((z + EXT) / CELL) - 1:int((z + EXT) / CELL) + 2, int((x + EXT) / CELL) - 1:int((x + EXT) / CELL) + 2] = (255, 0, 0)
sx0 = int((-130 + EXT) / CELL); sx1 = int((105 + EXT) / CELL); sz0 = int((-235 + EXT) / CELL); sz1 = int((15 + EXT) / CELL)
img[sz0:sz1, sx0:sx1] = (230, 230, 230)
Image.fromarray(img).resize((NG * 3, NG * 3), Image.NEAREST).save('preview.png')
