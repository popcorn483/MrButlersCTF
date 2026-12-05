# Outdoor fixes, Dec 2026 (v168).
#  - Two existing buildings below the school were missing: the landscape drawing draws them as grey footprints (existing buildings,
#    outside the works' red line), which the surfaces' reading took for tarmac paths - so the game laid a paved slab where each
#    stands, and the map's buildings (from OpenStreetMap, which has both) left them out as lying under the works. Each built on its
#    footprint as the drawing gives it, the ground under it given back to lawn, any tree inside it taken out:
#      the two-storey house south of the school, below Portora Hill (x -119, z 97: the 'odd object', a paved slab in the trees), and
#      the single-storey shed west of the West Car Park (x -137, z -9)
import json, base64, math, numpy as np, cv2
REP = '/home/claude/mrbutlersctf/replica/data/'
s = open(REP + 'fine.js').read(); i = s.index('BC.FINE = ') + 10; FN, end = json.JSONDecoder().raw_decode(s[i:])
rb = base64.b64decode(FN['rle']); fc = np.zeros(FN['w'] * FN['h'], np.uint8); p = 0
for k in range(0, len(rb), 2): fc[p:p + rb[k + 1]] = rb[k]; p += rb[k + 1]
F = fc.reshape(FN['h'], FN['w']); X0, Z0, RES = FN['x0'], FN['z0'], FN['res']
o = open(REP + 'outskirts.js').read(); j = o.index('BC.OUTSKIRTS = ') + 15; O, oend = json.JSONDecoder().raw_decode(o[j:])
def inside(P, x, z):
    ins = False; jj = len(P) - 1
    for ii in range(len(P)):
        if (P[ii][1] > z) != (P[jj][1] > z) and x < (P[jj][0] - P[ii][0]) * (z - P[ii][1]) / (P[jj][1] - P[ii][1]) + P[ii][0]: ins = not ins
        jj = ii
    return ins
added = []
for cx, cz, kind, nm, roof in ((-118.7, 96.8, 'y2', 'house below Portora Hill', '#8f968b'), (-136.9, -9.3, 'y1', 'shed west of the West Car Park', '#77797a')):
    m = (F == 4).astype(np.uint8)
    op = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    n, lab, st, cen = cv2.connectedComponentsWithStats(op, 8)
    ci, cj = int((cx - X0) / RES), int((cz - Z0) / RES); L = lab[cj, ci]
    if L == 0:   # (already done: the slab is lawn)
        print('no slab at', nm); continue
    blob = (lab == L).astype(np.uint8)
    blob = cv2.dilate(blob, np.ones((3, 3), np.uint8)) & m   # (back out to the drawn edge)
    cs, _ = cv2.findContours(blob, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); c = max(cs, key=cv2.contourArea)
    ap = cv2.approxPolyDP(c, 1.4, True)[:, 0, :]   # (0.7 m)
    P = [[round(X0 + (u + 0.5) * RES, 2), round(Z0 + (v + 0.5) * RES, 2)] for u, v in ap]
    A = cv2.contourArea(ap.astype(np.float32)) * RES * RES
    F[blob > 0] = 0
    O['blds'].append({'k': kind, 'p': P, 'r': None, 'rc': roof, 's': 'plan'})   # (the roofs: pale grey on the aerial, between the trees' shade)
    nT = len(O['trees']); O['trees'] = [t for t in O['trees'] if not any(inside(P, t[0] + dx, t[1] + dz) for dx, dz in ((0, 0), (1.2, 0), (-1.2, 0), (0, 1.2), (0, -1.2)))]
    added.append(P); print('built', nm, kind, len(P), 'corners', round(A), 'm2, roof', O['blds'][-1]['rc'], '-', nT - len(O['trees']), 'trees out')
open(REP + 'outskirts.js', 'w').write(o[:j] + json.dumps(O, separators=(',', ':')) + o[j + oend:])
#  - the lower car park (x 15-90, z 115-190): its surface re-read from the landscape drawing. The first reading had flooded its white
#    out over the blank paper beyond its north-west kerb and lost its own north-east end and its access road along the north-west
#    side to the grass - the car park sat several metres off its drawn place, cut off from the road to the Boat Club. Read again as the
#    drawing has it: the bays, aisles, access road and turning loop (white, across the bays' thin lines, inside the kerbs and the
#    planting) are road; what the old reading had made road outside them is lawn again
from PIL import Image
from scipy import ndimage as ndi
Image.MAX_IMAGE_PIXELS = None
K = 5.906; IMG = np.array(Image.open('/home/claude/land/landhi.png').convert('RGB')).astype(np.int16)
def UV(x, z): return 4550 + K * (z + 5.85), 1632.5 - K * (x + 8.39)
WX0, WX1, WZ0, WZ1 = 10, 95, 115, 190
us = [UV(x, z)[0] for x in (WX0, WX1) for z in (WZ0, WZ1)]; vs = [UV(x, z)[1] for x in (WX0, WX1) for z in (WZ0, WZ1)]
u0, u1, v0, v1 = int(min(us)), int(max(us)) + 1, int(min(vs)), int(max(vs)) + 1
sub = IMG[v0:v1, u0:u1]; mn = sub.min(2); mx = sub.max(2)
white = mn >= 236; dark = (mn < 205) & ((mx - mn) < 40)
thick = cv2.morphologyEx(dark.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)).astype(bool)
lab, n = ndi.label(white | (dark & ~thick))
su, sv = UV(60, 150); M = lab == lab[int(sv) - v0, int(su) - u0]
nR = nG = 0
for z in np.arange(WZ0, WZ1, 0.5):
    for x in np.arange(WX0, WX1, 0.5):
        U = int(round(UV(x + 0.25, z + 0.25)[0])) - u0; V = int(round(UV(x + 0.25, z + 0.25)[1])) - v0
        if not (0 <= V < M.shape[0] and 0 <= U < M.shape[1]): continue
        jj, ii = int((z - Z0) / RES), int((x - X0) / RES)
        if M[V, U]:
            if F[jj, ii] != 3: F[jj, ii] = 3; nR += 1
        elif F[jj, ii] == 3: F[jj, ii] = 0; nG += 1
print('lower car park re-read:', round(nR * RES * RES), 'm2 made road,', round(nG * RES * RES), 'm2 back to lawn')
flat = F.ravel(); runs = []; cur = int(flat[0]); cnt = 0
for v in flat:
    v = int(v)
    if v == cur and cnt < 255: cnt += 1
    else: runs += [cur, cnt]; cur = v; cnt = 1
runs += [cur, cnt]
FN['rle'] = base64.b64encode(bytes(runs)).decode()
open(REP + 'fine.js', 'w').write(s[:i] + json.dumps(FN) + s[i + end:])
# the site plan's trees inside them (data/site.js)
g = open(REP + 'site.js').read(); k = g.index('BC.GROUNDS = ') + 13; GR, gend = json.JSONDecoder().raw_decode(g[k:])
nT = len(GR['trees']); GR['trees'] = [t for t in GR['trees'] if not any(inside(P, t[0], t[1]) for P in added)]
if nT != len(GR['trees']): open(REP + 'site.js', 'w').write(g[:k] + json.dumps(GR, separators=(',', ':')) + g[k + gend:]); print('site trees out', nT - len(GR['trees']))
