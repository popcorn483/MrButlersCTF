"""Trace the Isherwood + Ellis ERGS floor plans into Byte City geometry (game/js/plan.js).

Every wall, door gap, room and stair core comes from the plan images in the
Design Concept PDF (pages 24-25): 8 drawings across two sheets.
Site coords = sheet-1 raw pixels.  World: x = (sx - 446) * K, z = (sy - 553.5) * K.
"""
import json, numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
from walls import load, orientation, families, rect_cover

K = 0.482           # world units per plan pixel (1 m = 1.6 units, 3.32 px per m)
FH = 5.4            # storey height (units)
S0, S1 = '/tmp/plans/raw/p-000.png', '/tmp/plans/raw/p-001.png'

def W2(sx, sy): return ((sx - 446) * K, (sy - 553.5) * K)

# drawing -> (sheet, crop rect in sheet px, offset sheet px -> site px, floor y)
PARTS = [
    dict(id='nb0', sheet=S0, rect=(150, 30, 660, 446), off=(0, 0), y=0, erase=[(505, 30, 660, 113), (378, 313, 452, 332), (538, 170, 570, 181)]),
    dict(id='link0', sheet=S0, rect=(298, 440, 342, 492), off=(0, 0), y=0, erase=[]),
    dict(id='sh0', sheet=S0, rect=(252, 438, 300, 588), off=(0, 0), y=0, erase=[]),
    dict(id='shm1', sheet=S0, rect=(135, 438, 225, 588), off=(119, 0), y=-FH, erase=[]),
    dict(id='phm1', sheet=S0, rect=(338, 476, 532, 602), off=(0, 0), y=-FH, erase=[]),
    dict(id='nb1', sheet=S1, rect=(120, 20, 640, 428), off=(24, 17), y=FH, erase=[(540, 20, 760, 115), (354, 296, 428, 315), (514, 153, 546, 164)]),
    dict(id='sh1', sheet=S1, rect=(226, 432, 302, 580), off=(24, 17), y=FH, erase=[]),
    dict(id='ph0', sheet=S1, rect=(306, 462, 527, 596), off=(24, 17), y=0, erase=[]),
    dict(id='ph1', sheet=S1, rect=(527, 462, 722, 596), off=(24 - 210, 17), y=FH, erase=[]),
]
# taller single-storey spaces (site px rects): height in units
TALL = [((184, 186, 303, 257), 11.0, 'sports hall'), ((273, 343, 322, 409), 8.6, 'multi-purpose hall'),
        ((252, 438, 300, 588), 9.6, 'Steele Hall'), ((515, 110, 660, 262), 7.0, 'T&D')]
# stair cores (site px): centre, length (px, along the flight), width (px), angle (deg, image frame), floors joined
STAIRS = [
    dict(c=(325.5, 276), L=40, w=9, ang=90, y0=0, note='spine stair'),
    dict(c=(369, 92), L=16, w=7, ang=17.25 + 90, y0=0, note='north wing (west) core'),
    dict(c=(500, 186), L=16, w=6, ang=17.25 + 90, y0=0, note='hub core'),
    dict(c=(536, 358), L=16, w=7, ang=90, y0=0, note='east range core'),
    dict(c=(329, 392), L=38, w=9, ang=90, y0=0, note='stair up to the rooms over the south foyer'),
    dict(c=(512, 479), L=14, w=6, ang=0, y0=-FH, note='Portora House stair'),
]
BLOCKS = [   # name, drawing, site rect, angle family (None = any), roof kind, eaves height — the pitched roofs in the architects' render
    ('north wing (west arm)', 'nb0', (326, 112, 398, 248), 1, 'gable', 5.4),
    ('north wing (long arm)', 'nb1', (330, 60, 640, 215), 1, 'gable', 10.8),
    ('east range', 'nb1', (455, 200, 575, 450), 0, 'gable', 10.8),
    ('technology & design', 'nb0', (560, 110, 665, 265), 1, 'gable', 7.0),
    ('multi-purpose hall', 'nb1', (268, 340, 326, 412), 0, 'gable', 10.8),
    ('school meals', 'nb0', (198, 305, 272, 412), 0, 'gable', 5.4),
    ('rooms over the south foyer', 'nb1', (262, 404, 345, 450), 0, 'gable', 10.8),
    ('Steele Hall', 'sh0', (250, 436, 302, 590), 0, 'gable', 9.6),
    ('Portora House', 'ph0', (330, 470, 560, 610), 0, 'hip', 10.8),
]
VOIDS = [(272, 343, 323, 410)]   # upper part of the double-height multi-purpose hall (no floor on L01)
def in_void(sx, sy): return any(x0 <= sx <= x1 and y0 <= sy <= y1 for (x0, y0, x1, y1) in VOIDS)
def tall_h(sx, sy):
    for (x0, y0, x1, y1), h, _ in TALL:
        if x0 <= sx <= x1 and y0 <= sy <= y1: return h
    return FH

def classify(im, L, sat, W):
    white = L > 238
    grey = (np.abs(im[..., 0] - 192) < 14) & (np.abs(im[..., 1] - 192) < 14) & (np.abs(im[..., 2] - 192) < 14)
    fill = ~white & ~W & ~((L < 120) & (sat < 30))
    fill = ndi.binary_opening(fill, structure=np.ones((2, 2)))
    return fill, grey & fill

def part_masks(p):
    im, L, sat = load(p['sheet'])
    x0, y0, x1, y1 = p['rect']
    im, L, sat = im[y0:y1, x0:x1], L[y0:y1, x0:x1], sat[y0:y1, x0:x1]
    W = (L < 75) & (sat < 45)
    for (a, b, c, d) in p['erase']: W[max(0, b - y0):max(0, d - y0), max(0, a - x0):max(0, c - x0)] = False
    lab, n = ndi.label(W, structure=np.ones((3, 3)))
    if n:
        sizes = ndi.sum(W, lab, range(1, n + 1)); keep = np.zeros(n + 1, bool); keep[1:] = sizes >= 14; W = keep[lab]
    fill, corr = classify(im, L, sat, W)
    W = W & ndi.binary_dilation(fill, iterations=3)
    return im, W, fill, corr

def to_site(p, px, py):
    return px + p['rect'][0] + p['off'][0], py + p['rect'][1] + p['off'][1]

def in_stair(sx, sy, pad=0.0):
    for s in STAIRS:
        t = np.radians(s['ang']); c, si = np.cos(t), np.sin(t)
        dx, dy = sx - s['c'][0], sy - s['c'][1]
        u, v = dx * c + dy * si, -dx * si + dy * c
        if abs(u) < s['L'] / 2 - pad and abs(v) < s['w'] / 2 - pad: return s
    return None

PARTFOOT = {}
PARTS_MASKS = {}
def oriented_rects(M, famid, fams, k):
    # cover mask pixels belonging to angle family k with rectangles aligned to that family
    th = fams[k]; t = np.radians(th); c, s_ = np.cos(t), np.sin(t)
    ys, xs = np.nonzero(M & (famid == k))
    if len(xs) == 0: return []
    px, py = xs + 0.5, ys + 0.5; u = px * c + py * s_; v = -px * s_ + py * c
    R = 1; u0, v0 = np.floor(u.min()) - 1, np.floor(v.min()) - 1
    nu, nv = int((u.max() - u0) * R) + 3, int((v.max() - v0) * R) + 3
    gu, gv = np.meshgrid(np.arange(nu), np.arange(nv)); uu = u0 + (gu + 0.5) / R; vv = v0 + (gv + 0.5) / R
    xx = (uu * c - vv * s_).astype(int); yy = (uu * s_ + vv * c).astype(int)
    ok = (xx >= 0) & (yy >= 0) & (xx < M.shape[1]) & (yy < M.shape[0])
    G = np.zeros((nv, nu), bool); G[ok] = M[yy[ok], xx[ok]] & (famid[yy[ok], xx[ok]] == k)
    res = []
    for (gx0, gy0, gx1, gy1) in rect_cover(G):
        ua, va, ub, vb = u0 + gx0 / R, v0 + gy0 / R, u0 + gx1 / R, v0 + gy1 / R
        cu, cv = (ua + ub) / 2, (va + vb) / 2
        res.append((cu * c - cv * s_, cu * s_ + cv * c, (ub - ua) / 2, (vb - va) / 2, -t))
    return res
out = dict(walls=[], floors=[], slabs=[], roofs=[], rooms=[], stairs=[], K=K, FH=FH)
foot = {}   # level y -> site-grid footprint (for roofs)
GW, GH = 900, 700
def grid(): return np.zeros((GH, GW), bool)

for p in PARTS:
    im, W, fill, corr = part_masks(p)
    ang = orientation(W); fams = [0.0, 17.25] if p['id'] in ('nb0', 'nb1') else [0.0]
    # walls, traced in their own angle frames
    ys, xs = np.nonzero(W); a = ang[ys, xs]
    d = np.array([[min(abs(ai - f), 90 - abs(ai - f)) for f in fams] for ai in a]); fam = d.argmin(axis=1)
    FW = np.full(W.shape, -1, int); FW[ys, xs] = fam
    # each pixel takes the family of the walls around it (majority in a 25 px window)
    votes = [ndi.uniform_filter((FW == k).astype(float), 25) for k in range(len(fams))]
    famid = np.argmax(np.stack(votes), axis=0)
    for k, th in enumerate(fams):
        sel = fam == k
        if sel.sum() < 3: continue
        t = np.radians(th); c, s = np.cos(t), np.sin(t)
        px, py = xs[sel] + 0.5, ys[sel] + 0.5
        u = px * c + py * s; v = -px * s + py * c
        R = 2; u0, v0 = np.floor(u.min()) - 2, np.floor(v.min()) - 2
        gu = ((u - u0) * R).astype(int); gv = ((v - v0) * R).astype(int)
        G = np.zeros((gv.max() + 3, gu.max() + 3), bool)
        for du in (0, 1):
            for dv in (0, 1): G[np.clip(gv + dv - 1, 0, None), np.clip(gu + du - 1, 0, None)] = True
        G = ndi.binary_closing(G, structure=np.ones((3, 3)))
        for (gx0, gy0, gx1, gy1) in rect_cover(G):
            ua, va, ub, vb = u0 + gx0 / R, v0 + gy0 / R, u0 + gx1 / R, v0 + gy1 / R
            cu, cv = (ua + ub) / 2, (va + vb) / 2
            cx, cy = cu * c - cv * s, cu * s + cv * c       # back to crop px
            sx, sy = to_site(p, cx, cy)
            if in_stair(sx, sy, pad=1.2): continue           # stairs replace the drawn treads
            wx, wz = W2(sx, sy)
            h = tall_h(sx, sy) if p['y'] <= 0 and p['id'] in ('nb0', 'sh0') else FH
            out['walls'].append([round(wx, 3), round(wz, 3), round((ub - ua) * K / 2, 3), round((vb - va) * K / 2, 3), round(-t, 4), p['y'], h, p['id'], (cu, cv, (ub - ua) / 2, (vb - va) / 2, th)])
    # floors: one colour per room (median of its plan colour), corridors grey
    F = ndi.binary_fill_holes(ndi.binary_closing(fill | W, iterations=1)) & (fill | W)
    Rg = fill & ~corr & ~ndi.binary_dilation(W, iterations=1)
    lab, n = ndi.label(Rg); lab[corr & (lab == 0)] = n + 1
    seed = lab > 0
    idx = ndi.distance_transform_edt(~seed, return_distances=False, return_indices=True)
    lab = lab[idx[0], idx[1]]
    cols = {}
    for i, sl in enumerate(ndi.find_objects(lab)):
        if sl is None: continue
        if i + 1 == n + 1: cols[i + 1] = '#bfc3c7'; continue
        m = lab[sl] == i + 1; c = np.median(im[sl][m], axis=0).astype(int)
        c = (c * 0.45 + np.array([217, 210, 195]) * 0.55).astype(int)
        cols[i + 1] = '#%02x%02x%02x' % tuple(c)
    lev = foot.setdefault(p['y'], grid())
    ys, xs = np.nonzero(F)
    for y_, x_ in zip(ys, xs):
        sx, sy = to_site(p, x_, y_)
        if 0 <= sy < GH and 0 <= sx < GW: lev[sy, sx] = True
    keep = F.copy()
    for y_, x_ in zip(ys, xs):
        sx, sy = to_site(p, x_, y_)
        st = in_stair(sx, sy, pad=-0.5)
        if (st and abs(p['y'] - (st['y0'] + FH)) < 0.1) or (p['y'] > 0 and in_void(sx, sy)): keep[y_, x_] = False   # stairwell holes, hall void
    for lb, hexc in cols.items():
        M = keep & (lab == lb)
        for k in range(len(fams)):
            for (cx, cy, hu, hv, ang_) in oriented_rects(M, famid, fams, k):
                sx, sy = to_site(p, cx, cy); wx, wz = W2(sx, sy)
                out['floors'].append([round(wx, 2), round(wz, 2), round(hu * K, 2), round(hv * K, 2), round(ang_, 4), p['y'], hexc, p['id']])
    PARTS_MASKS[p['id']] = (F, famid, fams)
    PARTFOOT[p['id']] = (p, F)
    # rooms: coloured regions bounded by walls (not corridors)
    R = fill & ~corr & ~ndi.binary_dilation(W, iterations=1)
    lab, n = ndi.label(R)
    for i, sl in enumerate(ndi.find_objects(lab)):
        m = lab[sl] == i + 1; area = int(m.sum())
        if area < 30: continue
        yy, xx = np.nonzero(m); yy = yy + sl[0].start; xx = xx + sl[1].start
        (rcx, rcy), (rw, rh), ra = cv2.minAreaRect(np.stack([xx, yy], 1).astype(np.float32))
        sx, sy = to_site(p, rcx, rcy); wx, wz = W2(sx, sy)
        if p['y'] > 0 and in_void(sx, sy): continue
        cc = np.median(im[yy, xx], axis=0).astype(int)
        out['rooms'].append(dict(x=round(wx, 2), z=round(wz, 2), y=p['y'], w=round(rw * K, 2), d=round(rh * K, 2), ang=round(-np.radians(ra), 4), area=round(area * K * K, 1),
                                 col='#%02x%02x%02x' % tuple(cc), part=p['id']))
    print(p['id'], 'fams', [round(f, 1) for f in fams], 'walls so far', len(out['walls']), 'rooms', len(out['rooms']))

# which walls face the outside? sample just beyond each long face of the wall
def outside_at(p, F, cx, cy):
    x, y = int(round(cx)), int(round(cy))
    return not (0 <= y < F.shape[0] and 0 <= x < F.shape[1]) or not F[y, x]
walls2 = []
for w in out['walls']:
    p, F = PARTFOOT[w[7]]
    cu, cv, hu, hv, th = w[8]; t = np.radians(th); c, s_ = np.cos(t), np.sin(t)
    ext = 0
    if max(hu, hv) > 2.5:
        long_u = hu >= hv; n = (hv if long_u else hu) + 1.6
        best = 0
        for sgn in (-1, 1):
            hits = 0
            for f in (-0.6, -0.3, 0, 0.3, 0.6):
                du, dv = (f * hu, sgn * n) if long_u else (sgn * n, f * hv)
                px, py = (cu + du) * c - (cv + dv) * s_, (cu + du) * s_ + (cv + dv) * c
                hits += outside_at(p, F, px, py)
            if hits >= 4: best = sgn
        ext = (best * (2 if long_u else 1)) if best else 0     # +-2: outside across local z, +-1: across local x
    walls2.append(w[:8] + [ext])
out['walls'] = walls2
# roofs: over each part wherever no higher drawing covers it
ORDER = {p['id']: p for p in PARTS}
for p in PARTS:
    F, famid, fams = PARTS_MASKS[p['id']]
    R = F.copy(); ys, xs = np.nonzero(F)
    higher = [y for y in foot if y > p['y'] + 0.1]
    for y_, x_ in zip(ys, xs):
        sx, sy = to_site(p, x_, y_)
        if any(0 <= sy < GH and 0 <= sx < GW and foot[h][sy, sx] for h in higher): R[y_, x_] = False
    R = ndi.binary_opening(R, iterations=1)
    if p['y'] < 0: continue          # basements are covered by the floor above
    Hm = np.full(F.shape, FH)
    if p['id'] in ('nb0', 'sh0'):
        for y_, x_ in zip(*np.nonzero(R)): Hm[y_, x_] = tall_h(*to_site(p, x_, y_))
    for (bname, bpart, (bx0, by0, bx1, by1), bfam, kind, top) in BLOCKS:
        if bpart != p['id']: continue
        sel = np.zeros_like(R)
        for y_, x_ in zip(*np.nonzero(F)):
            sx, sy = to_site(p, x_, y_)
            if bx0 <= sx <= bx1 and by0 <= sy <= by1 and (bfam is None or famid[y_, x_] == bfam): sel[y_, x_] = True
        sel = ndi.binary_opening(sel, iterations=3)
        yy, xx = np.nonzero(sel)
        if len(xx) < 50: print('  no roof for', bname); continue
        th = fams[bfam] if bfam is not None else 0.0
        t = np.radians(th); c, s_ = np.cos(t), np.sin(t)
        u = xx * c + yy * s_; v = -xx * s_ + yy * c
        ua, ub = np.percentile(u, [2, 98]); va, vb = np.percentile(v, [2, 98])
        cu, cv = (ua + ub) / 2, (va + vb) / 2
        rcx, rcy = cu * c - cv * s_, cu * s_ + cv * c; rw, rh, ra = ub - ua + 1, vb - va + 1, th
        sx, sy = to_site(p, rcx, rcy); wx, wz = W2(sx, sy)
        out.setdefault('gables', []).append([round(wx, 2), round(wz, 2), round(rw * K / 2, 2), round(rh * K / 2, 2), round(-np.radians(ra), 4), top, kind, bname])
        print('  roof', bname, round(rw), round(rh), round(ra), 'fill', round(len(xx) / max(1, rw * rh), 2))
    for h in sorted(set(Hm[R].tolist())):
        M = R & (Hm == h)
        for k in range(len(fams)):
            for (cx, cy, hu, hv, ang_) in oriented_rects(M, famid, fams, k):
                sx, sy = to_site(p, cx, cy); wx, wz = W2(sx, sy)
                out['roofs'].append([round(wx, 2), round(wz, 2), round(hu * K, 2), round(hv * K, 2), round(ang_, 4), round(p['y'] + h, 2), p['id']])
BASE = grid()
for pid in ('phm1', 'shm1'): 
    p, F = PARTFOOT[pid]; ys, xs = np.nonzero(F)
    for y_, x_ in zip(ys, xs):
        sx, sy = to_site(p, x_, y_); BASE[sy, sx] = True
COVER = grid()
for pid in ('ph0', 'sh0'):
    p, F = PARTFOOT[pid]; ys, xs = np.nonzero(F)
    for y_, x_ in zip(ys, xs):
        sx, sy = to_site(p, x_, y_); COVER[sy, sx] = True
BASE &= COVER
out['basement'] = []
for (x0, y0, x1, y1) in rect_cover(ndi.binary_erosion(BASE, iterations=1)):
    a0, b0 = W2(x0, y0); a1, b1 = W2(x1, y1); out['basement'].append([round(a0, 2), round(b0, 2), round(a1, 2), round(b1, 2)])
for s in STAIRS:
    wx, wz = W2(*s['c']); out['stairs'].append(dict(x=round(wx, 2), z=round(wz, 2), L=round(s['L'] * K, 2), w=round(s['w'] * K, 2), ang=round(-np.radians(s['ang']), 4), y0=s['y0'], note=s['note']))
print('walls', len(out['walls']), 'floors', len(out['floors']), 'roofs', len(out['roofs']), 'rooms', len(out['rooms']))
js = '/* Generated by tools/build_plan.py from the Isherwood + Ellis ERGS floor plans — do not edit by hand. */\n(function (BC) { BC.PLAN = ' + json.dumps(out, separators=(',', ':')) + '; })(window.BC = window.BC || {});\n'
open('/home/claude/mrbutlersctf/game/js/plan.js', 'w').write(js)
print('plan.js', len(js) // 1024, 'KB')
