# Portora House furniture exactly as its sheets draw it (the blue proposed-furniture lines on the Ground and First Floor plans):
# every closed blue outline is a piece - a table, a desk, a chair, a shelf, a worktop - measured (centre, size, turn) in the house's
# frame (= world: Portora House is square to the world). The two halves of each hexagonal table (drawn split down the middle) are put
# back together as one hexagon; round tables are circles. Output: replica/data/ph_furn.js
import cv2, numpy as np, json, math, sys
OUT = '/home/claude/mrbutlersctf/replica/data/ph_furn.js'
SHEETS = {'7.58': 'ph_5.4', '2.81': 'ph_0.0'}
res = {}; dbg = '--dbg' in sys.argv
for Y, sk in SHEETS.items():
    d = np.load('/home/claude/plans/out/%s.npz' % sk); r = float(d['res']); X0, Z0 = float(d['X0']), float(d['Z0'])
    im = cv2.imread('/home/claude/plans/out/%s.jpg' % sk).astype(np.int32); B, G, R = im[:, :, 0], im[:, :, 1], im[:, :, 2]
    blue = ((B > 170) & (B - R > 60) & (B - G > 15)).astype(np.uint8)
    walls = (d['wall'] | d['colm']).astype(np.uint8)
    foot = (d['foot'] if 'foot' in d.files else d['mine']).astype(np.uint8)
    bl = cv2.dilate(blue, np.ones((3, 3), np.uint8))
    free = ((bl == 0) & (walls == 0)).astype(np.uint8)
    n, lab, st, cen = cv2.connectedComponentsWithStats(free, connectivity=4)
    A1 = r * r; pieces = []
    for k in range(1, n):
        x, y, w, h, a = st[k]
        area = a * A1
        if area < 0.035 or area > 7.0 or x == 0 or y == 0 or x + w >= free.shape[1] or y + h >= free.shape[0]: continue
        x, y, w, h = x - 3, y - 3, w + 6, h + 6       # (a margin, for the ring round it)
        m = (lab[y:y + h, x:x + w] == k).astype(np.uint8)
        ring = cv2.dilate(m, np.ones((5, 5), np.uint8)) - m
        bb = bl[y:y + h, x:x + w][ring > 0]
        if bb.size == 0 or bb.mean() < 0.7: continue     # (enclosed by blue lines - not a corner of a room)
        if not foot[int(cen[k][1]), int(cen[k][0])]: continue
        cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); c = max(cs, key=cv2.contourArea) + [x, y]
        per = cv2.arcLength(c, True); circ = 4 * math.pi * cv2.contourArea(c) / max(1, per * per)
        (cx, cy), (rw, rh), ang = cv2.minAreaRect(c)
        ap = cv2.approxPolyDP(c, 0.06 / r, True)
        pieces.append(dict(k=k, cx=cx, cy=cy, w=rw * r, h=rh * r, ang=ang, area=area, circ=circ, nv=len(ap), c=c))
    # hexagonal tables: two trapezoids sharing their long side - join pieces whose union (closed over the dividing line) is a hexagon
    used = set(); out = []
    by = sorted(range(len(pieces)), key=lambda i: -pieces[i]['area'])
    for i in by:
        if i in used: continue
        p = pieces[i]
        if 0.25 < p['area'] < 1.3 and p['nv'] in (4, 5):
            for j in by:
                if j == i or j in used: continue
                q = pieces[j]
                if abs(q['area'] - p['area']) > 0.35 * p['area'] or math.hypot(q['cx'] - p['cx'], q['cy'] - p['cy']) * r > 1.0: continue
                mm = np.zeros(free.shape, np.uint8); cv2.drawContours(mm, [p['c'], q['c']], -1, 1, -1)
                x0, y0, ww, hh = cv2.boundingRect(np.vstack([p['c'], q['c']])); sub = cv2.morphologyEx(mm[y0 - 6:y0 + hh + 6, x0 - 6:x0 + ww + 6], cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
                cs2, _ = cv2.findContours(sub, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
                if len(cs2) != 1: continue
                cu = cs2[0] + [x0 - 6, y0 - 6]; au = cv2.contourArea(cu) * A1; pu = cv2.arcLength(cu, True); ci = 4 * math.pi * cv2.contourArea(cu) / (pu * pu)
                apu = cv2.approxPolyDP(cu, 0.08 / r, True)
                if len(apu) == 6 and ci > 0.75:
                    (ux, uy), rad = cv2.minEnclosingCircle(cu)
                    # the hexagon's turn: from its longest side
                    pts = apu.reshape(-1, 2); L = [(np.linalg.norm(pts[(t + 1) % 6] - pts[t]), t) for t in range(6)]; t0 = max(L)[1]
                    dv = pts[(t0 + 1) % 6] - pts[t0]; turn = math.atan2(dv[1], dv[0])
                    out.append(['h', round(X0 + ux * r, 3), round(Z0 + uy * r, 3), round(rad * r, 3), 0, round(turn, 3)]); used.add(i); used.add(j); break
    for i, p in enumerate(pieces):
        if i in used: continue
        X = round(X0 + p['cx'] * r, 3); Z = round(Z0 + p['cy'] * r, 3)
        L, S = max(p['w'], p['h']), min(p['w'], p['h']); a = math.radians(p['ang'] + (90 if p['h'] > p['w'] else 0))
        if p['circ'] > 0.8 and S / max(L, 1e-6) > 0.82 and L > 0.35: out.append(['r', X, Z, round((L + S) / 4, 3), 0, 0]); continue
        if p['area'] < 0.06: continue                     # (slivers between lines: chair backs, arcs)
        kind = 'c' if p['area'] < 0.3 and L < 0.75 else 't'
        out.append([kind, X, Z, round(L, 3), round(S, 3), round(a, 3)])
    res[Y] = out
    from collections import Counter
    print(Y, len(pieces), 'pieces ->', len(out), Counter(o[0] for o in out))
    if dbg:
        v = cv2.imread('/home/claude/plans/out/%s.jpg' % sk)
        for o in out:
            u, w0 = int((o[1] - X0) / r), int((o[2] - Z0) / r)
            if o[0] in 'hr': cv2.circle(v, (u, w0), int(o[3] / r), (0, 0, 255) if o[0] == 'h' else (0, 160, 0), 2)
            else:
                box = cv2.boxPoints(((u, w0), (o[3] / r, o[4] / r), math.degrees(o[5]))); cv2.polylines(v, [box.astype(np.int32)], True, (0, 0, 255) if o[0] == 't' else (255, 0, 255), 2)
        cv2.imwrite('/tmp/wa/phf_%s.png' % Y, v)
open(OUT, 'w').write('/* Portora House furniture as its Ground and First Floor sheets draw it (tools/eis/ph_furn_extract.py): per storey\n   [kind (h hexagonal table: radius; r round table: radius; t table/desk/shelf/worktop: length, depth, turn; c chair: size, turn), x, z, a, b, turn] */\n(function (BC) { BC.PH_FURN = ' + json.dumps(res, separators=(',', ':')) + '; })(window.BC = window.BC || {});\n')
