# The whole map beyond the estate, filled from real data: buildings from OpenStreetMap (4 Dec 2026, /home/claude/sat/osm_dec4.txt)
# plus tile roofs the aerial photograph shows that OSM lacks; the residential streets and service roads from OSM; a tree for every
# crown of canopy on the aerial mosaic (where the estate has none of its own); and the ground's colour, from the aerial itself
# with the trees and roofs taken out of it (they are modelled), graded to the game's palette.
#   in : sat/mosaic/world.npy + cls.npy (0.5 m, [z][x], x -420..520, z -720..420), /tmp/osk/occ.json (the game's colliders, trees,
#        ground), /tmp/osk/osm_world.json, /tmp/osk/js_site.json, replica/data/fine.js
#   out: replica/data/outskirts.js, replica/data/land.jpg
import json, math, sys, base64, re, numpy as np, cv2
from scipy import ndimage as ndi
from PIL import Image
sys.path.insert(0, '/home/claude/tools_eis')
X0, Z0, RS = -420.0, -720.0, 0.5
img = np.load('/home/claude/sat/mosaic/world.npy').astype(np.float32); cls = np.load('/home/claude/sat/mosaic/cls.npy')
H, W = cls.shape
occ = json.load(open('/tmp/osk/occ.json')); osm = json.load(open('/tmp/osk/osm_world.json')); site = json.load(open('/tmp/osk/js_site.json'))
def px(x, z): return (x - X0) / RS, (z - Z0) / RS
def poly_mask(P, dil=0.0):
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array([px(*p) for p in P], np.float32).round().astype(np.int32)], 1)
    if dil > 0: m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(dil / RS) * 2 + 1,) * 2))
    return m.astype(bool)
def line_mask(P, hw):
    m = np.zeros((H, W), np.uint8)
    cv2.polylines(m, [np.array([px(*p) for p in P], np.float32).round().astype(np.int32)], False, 1, thickness=max(1, int(round(hw * 2 / RS))))
    return m.astype(bool)
def inpoly(x, z, P):
    ins = False; j = len(P) - 1
    for i in range(len(P)):
        if (P[i][1] > z) != (P[j][1] > z) and x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]: ins = not ins
        j = i
    return ins
# ---- what the estate already holds ----
OCC = np.zeros((H, W), np.uint8)
for cx, cz, hw, hd, a, kind, y0, y1 in occ['cols']:
    if kind == 6: continue   # (tree trunks: the trees are checked separately)
    box = cv2.boxPoints(((px(cx, cz)), (hw * 2 / RS, hd * 2 / RS), -math.degrees(a)))
    cv2.fillPoly(OCC, [box.round().astype(np.int32)], 1)
OCC = OCC.astype(bool)
# the works (the landscape drawing's own surfaces) and the regions the estate dresses itself
src = open('/home/claude/mrbutlersctf/replica/data/fine.js').read(); _a = src.index('{', src.index('BC.FINE')); FN = json.JSONDecoder().raw_decode(src[_a:])[0]
rb = base64.b64decode(FN['rle']); FC = np.zeros(FN['w'] * FN['h'], np.uint8); p0 = 0
for i in range(0, len(rb), 2): FC[p0:p0 + rb[i + 1]] = rb[i]; p0 += rb[i + 1]
FC = FC.reshape(FN['h'], FN['w'])
WORKS = np.zeros((H, W), bool)
j0, i0 = int((FN['z0'] - Z0) / RS), int((FN['x0'] - X0) / RS)
WORKS[j0:j0 + FN['h'], i0:i0 + FN['w']] = FC != 255
FINE_RECT = np.zeros((H, W), bool); FINE_RECT[j0:j0 + FN['h'], i0:i0 + FN['w']] = True
LT = poly_mask(site['LT'])
PADS = np.zeros((H, W), bool)
for P in site['pads']: PADS |= poly_mask(P, 3.0)
TOW = json.load(open('/tmp/osk/towpath.json')); TOW = TOW if isinstance(TOW[0][0], (int, float)) else TOW[0]
ROADS0 = line_mask(site['a46'], 3.7 + 2.5) | line_mask(site['lane'], 2.3 + 1.0) | line_mask(TOW, 1.15 + 1.2)
A46C = line_mask(site['a46'], 3.7 + 0.8)   # (the carriageway itself: nothing stands on it)
ESTATE = WORKS | LT | PADS
WATER = cls == 2
# ---- roads from OSM, beyond the estate ----
HW = {'sec': 3.5, 'res': 2.8, 'unc': 2.8, 'liv': 2.8, 'ter': 3.2, 'ser': 2.0, 'tra': 1.5}
def free_pt(x, z, hw):
    i, j = px(x, z); i, j = int(i), int(j)
    if i < 0 or j < 0 or i >= W or j >= H: return False
    r = int((hw + 1.0) / RS)
    sl = (slice(max(0, j - r), j + r + 1), slice(max(0, i - r), i + r + 1))
    return not (ESTATE[sl].any() or ROADS0[sl].any() or OCC[sl].any())
roads = []
for k, P in osm['r']:
    if k not in HW: continue
    hw = HW[k]; dense = []
    for a, b in zip(P, P[1:]):   # (resampled every 2 m, so a road leaving the estate is cut where it leaves)
        n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 2))
        for t in range(n): dense.append([a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n])
    dense.append(P[-1]); run = []
    for q in dense:
        ok = free_pt(q[0], q[1], hw) and -430 < q[0] < 530 and -730 < q[1] < 430
        if ok: run.append(q)
        else:
            if len(run) > 3: roads.append((k, run))
            run = []
    if len(run) > 3: roads.append((k, run))
def simplify(run):
    a = np.array(run, np.float32).reshape(-1, 1, 2); s = cv2.approxPolyDP(a, 0.35, False).reshape(-1, 2)
    return [[round(float(x), 2), round(float(z), 2)] for x, z in s]
roads = [(k, simplify(r)) for k, r in roads]
RD = np.zeros((H, W), bool)
for k, r in roads: RD |= line_mask(r, HW[k] + 0.6)
print('roads', len(roads), 'km', round(sum(sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(r, r[1:])) for k, r in roads) / 1000, 2))
# ---- buildings ----
def area(P): return 0.5 * abs(sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P))))
blds = []; BM = np.zeros((H, W), bool)
for k, P in osm['b']:
    if not any(-420 <= p[0] <= 520 and -720 <= p[1] <= 420 for p in P): continue
    m = poly_mask(P); n = m.sum()
    if n == 0: continue
    if (m & (OCC | WORKS | LT | PADS | ROADS0)).sum() > 0.08 * n or (m & A46C).any(): continue   # (the estate's own, or under its works, or on the road)
    blds.append({'k': k, 'p': [[round(x, 2), round(z, 2)] for x, z in P], 'src': 'osm'}); BM |= m
n_osm = len(blds)
# tile roofs on the aerial that OSM has not got (houses in estates are mostly brown concrete tile); a house sits by a street
R_, G_, B_ = img[..., 0], img[..., 1], img[..., 2]; L = img.mean(2)
green = (G_ > R_ + 4) & (G_ > B_)
brown = (R_ - B_ > 16) & (R_ >= G_ - 2) & (L > 55) & (L < 200) & ~green
m = ndi.binary_fill_holes(ndi.binary_closing(ndi.binary_opening(brown, iterations=1), iterations=1))
m = ndi.binary_opening(m, structure=np.ones((3, 3)), iterations=2)   # (thin drives, paths and garden edges off the roofs)
near_st = ndi.distance_transform_edt(~(RD | ROADS0)) * RS < 40
lab, n = ndi.label(m)
for i, sl in enumerate(ndi.find_objects(lab)):
    sub = lab[sl] == i + 1; A = sub.sum() * RS * RS
    if A < 30 or A > 650: continue
    ys, xs = np.nonzero(sub); ys = ys + sl[0].start; xs = xs + sl[1].start
    if (BM[ys, xs].any()) or ESTATE[ys, xs].any() or OCC[ys, xs].any() or ROADS0[ys, xs].any() or RD[ys, xs].any() or not near_st[ys, xs].mean() > 0.5: continue
    if np.median(L[ys, xs]) > 150 or np.median(R_[ys, xs] - B_[ys, xs]) < 22: continue   # (pale gravel yards and bare earth are not roofs)
    (cx, cy), (w, h), ang = cv2.minAreaRect(np.column_stack([xs, ys]).astype(np.float32)); w *= RS; h *= RS
    if w < 4 or h < 4 or A / (w * h) < 0.55 or max(w, h) / min(w, h) > 3.4: continue
    if w * h > 170: w, h = min(w, 13.5 if h < 2.2 * w else 30), min(h, 13.5 if w < 2.2 * h else 30)   # (a house, not its drive and patio)
    box = cv2.boxPoints(((cx, cy), (w / RS, h / RS), ang))
    P = [[round(float(X0 + (bx + 0.5) * RS), 2), round(float(Z0 + (by + 0.5) * RS), 2)] for bx, by in box]
    pm = poly_mask(P)
    if (pm & (ROADS0 | RD | OCC | ESTATE)).any(): continue
    blds.append({'k': 'h', 'p': P, 'src': 'air'}); BM |= pm
print('buildings', len(blds), '(osm', n_osm, ', aerial', len(blds) - n_osm, ')')
# roof colour: the aerial's own, in the middle of the roof (its edges are shadow and gutter)
for b in blds:
    mm = poly_mask(b['p']); er = ndi.binary_erosion(mm, iterations=2)
    if er.sum() > 6: mm = er
    c = np.median(img[mm], axis=0) if mm.sum() else np.array([110, 100, 95])
    b['rc'] = '#%02x%02x%02x' % tuple(int(max(0, min(255, v))) for v in c)
    b['a'] = round(area(b['p']), 1)
    (cx, cz), (w, h), ang = cv2.minAreaRect(np.array(b['p'], np.float32))
    th = math.radians(ang) if w >= h else math.radians(ang + 90); L_, D_ = max(w, h), min(w, h)
    b['r'] = [round(cx, 2), round(cz, 2), round(L_, 2), round(D_, 2), round(th, 4)] if b['a'] / max(1e-6, w * h) > 0.9 else None
# ---- trees: a crown for every blob of canopy the estate has not planted itself ----
ex_tr = np.array([[t[0], t[1], t[2] * 0.8] for t in occ['trees']]) if occ['trees'] else np.zeros((0, 3))
can = (cls == 1) & ~WATER & ~ESTATE & ~ndi.binary_dilation(BM | OCC, iterations=2) & ~RD & ~ROADS0
can = ndi.binary_opening(can, iterations=1)
dt = ndi.distance_transform_edt(can) * RS
used = np.zeros((H, W), bool); trees = []
ys, xs = np.nonzero(can & (dt >= 1.2)); order = np.argsort(-np.minimum(dt[ys, xs], 5.5) - 0.01 * ((ys * 7919 + xs * 104729) % 97) / 97)
from scipy.spatial import cKDTree
KD = cKDTree(ex_tr[:, :2]) if len(ex_tr) else None
for k in order:
    y, x = ys[k], xs[k]
    if used[y, x]: continue
    r = min(dt[y, x] * 1.1, 5.5)   # (crown radius, m: the woods are big trees close together, not one huge one)
    rr = max(r * 1.45, 3.4) / RS
    y0, y1, x0, x1 = int(max(0, y - rr)), int(min(H, y + rr + 1)), int(max(0, x - rr)), int(min(W, x + rr + 1))
    yy, xx = np.mgrid[y0:y1, x0:x1]; used[y0:y1, x0:x1] |= (yy - y) ** 2 + (xx - x) ** 2 <= rr * rr
    wx, wz = X0 + (x + 0.5) * RS, Z0 + (y + 0.5) * RS
    if KD is not None and KD.query_ball_point([wx, wz], r + 3.5): continue
    trees.append([round(float(wx), 1), round(float(wz), 1), round(float(max(1.0, r / 2.0)), 2)])
print('trees', len(trees))
# ---- the ground's colour: the aerial, with the modelled things lifted out of it ----
R1 = 1.0   # (metres per pixel of the working image; the texture is 1024 x 1024 over the map)
small = cv2.resize(img, (int(W * RS / R1), int(H * RS / R1)), interpolation=cv2.INTER_AREA)
def down(mk): return cv2.resize(mk.astype(np.uint8), (small.shape[1], small.shape[0]), interpolation=cv2.INTER_NEAREST).astype(bool)
canS, bmS, watS = down(cls == 1), down(ndi.binary_dilation(BM | OCC | (m & near_st), iterations=2)), down(WATER)
shS = down(ndi.binary_dilation((L < 52) & ~WATER, iterations=1))   # (shadows of trees and houses: the game casts its own)
fill = canS | bmS | shS | watS   # (the water too: where the game's own banks differ a little from the photograph's, the land is land-coloured)
s8 = np.clip(small, 0, 255).astype(np.uint8)
inp = cv2.inpaint(s8, fill.astype(np.uint8), 5, cv2.INPAINT_TELEA).astype(np.float32)
# deep in the woods: leaf litter and moss rather than smeared field colour
dIn = ndi.distance_transform_edt(fill) * R1
floor = np.array([70, 82, 48], np.float32)
inp = np.where((dIn > 2)[..., None], inp + (floor - inp) * np.clip((dIn - 2) / 6, 0, 1)[..., None] * 0.85, inp)
# grade to the game's palette: grass to the lawns' green, hard ground to its asphalt and paving greys
r, g, b = inp[..., 0], inp[..., 1], inp[..., 2]
gr = np.clip((g - np.maximum(r, b) + 2) / 10, 0, 1)
gpx = gr > 0.8; med_g = np.median(inp[gpx], axis=0); tgt_g = np.array([111, 154, 76], np.float32)
gain_g = tgt_g / med_g
hard = gr < 0.1; med_h = np.median(inp[hard], axis=0); tgt_h = np.array([118, 117, 116], np.float32)
gain_h = tgt_h / np.maximum(med_h, 1)
graded = inp * (gr[..., None] * gain_g + (1 - gr[..., None]) * gain_h)
# fields vary, but within the painted look's range: the greens pulled in towards the lawns' green (no neon pasture)
graded = graded * (1 - 0.4 * gr[..., None]) + tgt_g * 0.4 * gr[..., None]
lum = graded.mean(2, keepdims=True); graded = lum + (graded - lum) * (1.0 - 0.12 * gr[..., None])
graded = cv2.bilateralFilter(np.clip(graded, 0, 255).astype(np.uint8), 5, 18, 3).astype(np.float32)
# the estate's pitches and the castle's green: plain lawn (their own markings are drawn on them)
EGm = np.zeros((H, W), bool)
for P in site['grass']: EGm |= poly_mask(P, 2.0)
eg = cv2.GaussianBlur(down(EGm).astype(np.float32), (9, 9), 3)[..., None]
graded = graded * (1 - eg) + np.array([111, 154, 76], np.float32) * eg
# no glare: the palest things on the photograph (boats, white vans, a new roof) toned down to pale paving
lumG = graded.mean(2, keepdims=True); graded = np.where(lumG > 178, graded * (178 / np.maximum(lumG, 1)), graded)
# the estate's tile ring: fade to its lawn green over the last 12 m before the finely drawn grounds
fr = down(FINE_RECT); dF = ndi.distance_transform_edt(~fr) * R1
lawn = np.array([111, 154, 76], np.float32); wF = np.clip(1 - dF / 12, 0, 1)[..., None] * 0.85
graded = graded * (1 - wF) + lawn * wF
# the map's edge: into the far country's plain fields over the last 30 m
hh_, ww_ = graded.shape[:2]; jj_, ii_ = np.mgrid[0:hh_, 0:ww_]; dE = np.minimum(np.minimum(jj_, hh_ - 1 - jj_), np.minimum(ii_, ww_ - 1 - ii_)) * R1
wE = np.clip(1 - dE / 30, 0, 1)[..., None]; graded = graded * (1 - wE) + lawn * 0.92 * wE
tex = cv2.resize(np.clip(graded, 0, 255).astype(np.uint8), (1024, 1024), interpolation=cv2.INTER_AREA)
Image.fromarray(tex).save('/home/claude/mrbutlersctf/replica/data/land.jpg', quality=86)
print('gains grass', gain_g.round(2), 'hard', gain_h.round(2))
# ---- out ----
out = {'note': 'Generated by tools/eis/outskirts.py from OpenStreetMap (4 Dec 2026) and the aerial mosaic', 'land': {'x0': X0, 'z0': Z0, 'w': 940, 'h': 1140},
       'roads': [[k, r] for k, r in roads], 'blds': [{'k': b['k'], 'p': b['p'], 'rc': b['rc'], 's': b['src'], 'r': b['r']} for b in blds], 'trees': trees}
open('/home/claude/mrbutlersctf/replica/data/outskirts.js', 'w').write(
    "/* The map beyond the estate: buildings and roads from OpenStreetMap (ODbL, 4 Dec 2026) and the aerial photograph, a tree for every crown of\n"
    "   canopy on the aerial; land.jpg is the ground's colour. World metres. Generated by tools/eis/outskirts.py */\n"
    "(function (BC) { BC.OUTSKIRTS = " + json.dumps(out, separators=(',', ':')) + "; })(window.BC = window.BC || {});\n")
json.dump(out, open('/tmp/osk/outskirts.json', 'w'))
# review sheet
ov = np.ascontiguousarray(np.load('/home/claude/sat/mosaic/world.npy').copy())
for b in blds: cv2.polylines(ov, [np.array([px(*p) for p in b['p']], np.float32).round().astype(np.int32)], True, (255, 0, 0) if b['src'] == 'osm' else (255, 0, 255), 2)
for k, r in roads: cv2.polylines(ov, [np.array([px(*p) for p in r], np.float32).round().astype(np.int32)], False, (255, 255, 0), 2)
for x, z, s in trees: cv2.circle(ov, tuple(int(v) for v in px(x, z)), max(2, int(s * 2 / RS)), (0, 255, 0), 1)
Image.fromarray(np.flipud(np.swapaxes(ov, 0, 1))).resize((1520, 1254)).save('/tmp/osk/review.jpg', quality=85)
Image.fromarray(np.flipud(np.swapaxes(tex, 0, 1))).save('/tmp/osk/land_pv.jpg', quality=85)
