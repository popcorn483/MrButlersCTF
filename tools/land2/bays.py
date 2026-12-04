# parking bays and road markings from the landscape plan, inside the road mask
import numpy as np, cv2, json
from scipy import ndimage as ndi
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS = None
K = 5.906; U0, V0 = 1300, 300
a = np.asarray(Image.open('/home/claude/land/landhi.png').convert('RGB')).astype(np.int16)[V0:2800, U0:6300]
road = np.load('road.npy')
mn = a.min(2); L = a.mean(2); sat = a.max(2) - a.min(2)
white = mn >= 236; dark = (L < 170) & (sat < 40)
roadD = cv2.dilate(road.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
# bays: white cells bounded by dark lines, inside the road
cells = white & roadD
lab, n = ndi.label(cells)
objs = ndi.find_objects(lab)
bays = []
def XZ(u, v): return ((1632.5 - (v + V0)) / K - 8.39, ((u + U0) - 4550) / K - 5.85)
for k, sl in enumerate(objs, 1):
    if sl is None: continue
    m = lab[sl] == k; area = m.sum() / K / K
    if area < 7 or area > 16: continue
    vs, us = np.nonzero(m); pts = np.column_stack([us + sl[1].start, vs + sl[0].start]).astype(np.float32)
    (cu, cv), (w, h), ang = cv2.minAreaRect(pts)
    w, h = w / K, h / K
    lo, hi = min(w, h), max(w, h)
    if not (1.9 <= lo <= 3.1 and 3.9 <= hi <= 6.0): continue
    if area < 0.8 * lo * hi: continue
    # long axis direction in plan px, then in world (plan u -> +z, plan v -> -x)
    t = np.radians(ang) if w >= h else np.radians(ang + 90)
    du, dv = np.cos(t), np.sin(t)
    dx, dz = -dv, du                                   # world vector of the long axis
    ry = float(np.arctan2(dx, dz))                     # car length along local z
    x, z = XZ(cu, cv)
    bays.append([round(x, 2), round(z, 2), round(ry, 4), round(lo, 2), round(hi, 2)])
print('bays', len(bays))
json.dump(bays, open('bays.json', 'w'))
# markings: dark lines inside the road, away from its edge (kerbs) - as line segments
inner = cv2.erode(road.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool) | cells
mk = (dark & cv2.dilate(inner.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)).astype(np.uint8) * 255
segs = cv2.HoughLinesP(mk, 1, np.pi / 360, 12, minLineLength=10, maxLineGap=2)
S = []
if segs is not None:
    for l in segs.reshape(-1, 4):
        p = XZ(l[0], l[1]); q = XZ(l[2], l[3]); S.append([round(p[0], 2), round(p[1], 2), round(q[0], 2), round(q[1], 2)])
print('marking segments', len(S)); json.dump(S, open('marks.json', 'w'))
img = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(img)
def P(x, z): return (4550 + K * (z + 5.85) - U0, 1632.5 - K * (x + 8.39) - V0)
for b in bays:
    x, z, ry, w, l = b; ux, uz = np.sin(ry), np.cos(ry); vx, vz = uz, -ux
    c = [(x + ux * l / 2 * sa + vx * w / 2 * sb, z + uz * l / 2 * sa + vz * w / 2 * sb) for sa, sb in [(1, 1), (1, -1), (-1, -1), (-1, 1)]]
    d.polygon([P(*q) for q in c], outline=(255, 0, 255))
for s in S: d.line([P(s[0], s[1]), P(s[2], s[3])], fill=(0, 160, 255), width=2)
img.crop((2800, 700, 4300, 1500)).save('bays_n.png'); img.crop((3300, 1500, 4700, 2100)).save('bays_s.png'); img.crop((1400, 1500, 2200, 2300)).save('bays_w.png'); img.crop((4100, 600, 4800, 1400)).save('bays_e.png')
# open-ended bays (lines on one side only, e.g. the angled bays by the pitches): between neighbouring parallel marking lines
import math
segs = [s for s in S if 3.6 <= math.hypot(s[2] - s[0], s[3] - s[1]) <= 6.8]
extra = []
for i, s in enumerate(segs):
    ax, az = (s[0] + s[2]) / 2, (s[1] + s[3]) / 2; dx, dz = s[2] - s[0], s[3] - s[1]; L = math.hypot(dx, dz); ux, uz = dx / L, dz / L
    best = None
    for j, t in enumerate(segs):
        if j == i: continue
        ex, ez = t[2] - t[0], t[3] - t[1]; Lt = math.hypot(ex, ez)
        if abs(ux * ez / Lt - uz * ex / Lt) > 0.12: continue           # parallel
        bx, bz = (t[0] + t[2]) / 2, (t[1] + t[3]) / 2; px, pz = bx - ax, bz - az
        along = px * ux + pz * uz; perp = abs(px * uz - pz * ux)
        if abs(along) < 1.5 and 2.1 <= perp <= 3.0 and (best is None or perp < best[0]): best = (perp, bx, bz)
    if best:
        cx, cz = (ax + best[1]) / 2, (az + best[2]) / 2
        if any(math.hypot(cx - b[0], cz - b[1]) < 1.6 for b in bays + extra): continue
        extra.append([round(cx, 2), round(cz, 2), round(math.atan2(ux, uz), 4), round(best[0], 2), round(min(L, 5.2), 2)])
print('open bays', len(extra))
json.dump(bays + extra, open('bays.json', 'w'))
# the angled bays by the pitches: their lines run from the car park's kerbs; read them without the kerb margin
x0w, x1w, z0w, z1w = -135, -90, -380, -330
uA = int(4550 + K * (z0w + 5.85)) - U0; uB = int(4550 + K * (z1w + 5.85)) - U0; vA = int(1632.5 - K * (x1w + 8.39)) - V0; vB = int(1632.5 - K * (x0w + 8.39)) - V0
sub = (dark[vA:vB, uA:uB] & cv2.dilate(road.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)[vA:vB, uA:uB]).astype(np.uint8) * 255
hs = cv2.HoughLinesP(sub, 1, np.pi / 360, 10, minLineLength=14, maxLineGap=2)
W2 = []
for l in (hs.reshape(-1, 4) if hs is not None else []):
    p = XZ(l[0] + uA, l[1] + vA); q = XZ(l[2] + uA, l[3] + vA); Lm = math.hypot(q[0] - p[0], q[1] - p[1])
    if 3.0 <= Lm <= 6.5 and abs((q[0] - p[0]) / Lm) < 0.75: W2.append([p[0], p[1], q[0], q[1]])   # (across the car park, not along it)
# merge near-duplicates (Hough returns several per line)
M = []
for s in W2:
    mx, mz = (s[0] + s[2]) / 2, (s[1] + s[3]) / 2
    if any(math.hypot(mx - (t[0] + t[2]) / 2, mz - (t[1] + t[3]) / 2) < 0.7 for t in M): continue
    M.append(s)
ex2 = []
for i, s in enumerate(M):
    ax, az = (s[0] + s[2]) / 2, (s[1] + s[3]) / 2; dx, dz = s[2] - s[0], s[3] - s[1]; L = math.hypot(dx, dz); ux, uz = dx / L, dz / L
    best = None
    for j, t in enumerate(M):
        if j == i: continue
        bx, bz = (t[0] + t[2]) / 2, (t[1] + t[3]) / 2; px, pz = bx - ax, bz - az
        along = px * ux + pz * uz; perp = px * uz - pz * ux
        if abs(along) < 1.6 and 1.8 <= perp <= 3.0 and (best is None or perp < best[0]): best = (perp, bx, bz)
    if best:
        cx, cz = (ax + best[1]) / 2, (az + best[2]) / 2
        if any(math.hypot(cx - b[0], cz - b[1]) < 1.5 for b in bays + extra + ex2): continue
        ex2.append([round(cx, 2), round(cz, 2), round(math.atan2(ux, uz), 4), round(best[0], 2), 4.8])
print('pitch-side bays', len(ex2), 'lines', len(M))
json.dump(bays + extra + ex2, open('bays.json', 'w'))
json.dump(S + [[round(v, 2) for v in s] for s in M], open('marks.json', 'w'))
# fill gaps along each row of bays (a missed line leaves a gap a whole number of bay widths long)
AB = bays + extra + ex2
rows = []
for b in AB:
    placed = False
    for r in rows:
        a0 = r[0]; da = abs(((b[2] - a0[2] + math.pi / 2) % math.pi) - math.pi / 2)
        if da > 0.1: continue
        ux, uz = math.sin(a0[2]), math.cos(a0[2])                      # bay length direction; rows run across it
        off = (b[0] - a0[0]) * ux + (b[1] - a0[1]) * uz
        if abs(off) < 0.8: r.append(b); placed = True; break
    if not placed: rows.append([b])
added = []
for r in rows:
    if len(r) < 2: continue
    a0 = r[0]; vx, vz = math.cos(a0[2]), -math.sin(a0[2])            # along the row
    r.sort(key=lambda b: (b[0] - a0[0]) * vx + (b[1] - a0[1]) * vz)
    t = [(b[0] - a0[0]) * vx + (b[1] - a0[1]) * vz for b in r]
    gaps = [t[i + 1] - t[i] for i in range(len(t) - 1)]; w = float(np.median([g for g in gaps if g < 3.2] or [2.5]))
    for i, g in enumerate(gaps):
        n = int(round(g / w))
        if n >= 2 and abs(g - n * w) < 0.5 * w and g < 30:
            for k in range(1, n):
                tt = t[i] + g * k / n; cx = a0[0] + vx * tt; cz = a0[1] + vz * tt
                # only where the plan has the bay's line-work or white (not a planter in the row)
                u = int(4550 + K * (cz + 5.85)) - U0; v = int(1632.5 - K * (cx + 8.39)) - V0
                if road[v, u] or white[v, u]: added.append([round(cx, 2), round(cz, 2), r[i][2], round(w, 2), r[i][4]])
print('gap bays', len(added))
json.dump(AB + added, open('bays.json', 'w'))
