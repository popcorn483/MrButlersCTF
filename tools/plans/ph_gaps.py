# Portora House (Dec 2026): every gap in the built walls a body could pass through - 0.5 to 2.15 m wide, through a wall's thickness,
# with floor space either side - listed with the door swing (if any) the sheet draws in it (from ph_swings.py), and drawn on contact
# sheets for checking against the plans one by one. Writes /tmp/wa/ph_gaps.json.
import json, math, sys, numpy as np, cv2
P = '/home/claude/mrbutlersctf/replica/data/school.js'; PLANS = '/home/claude/plans/out'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
PH = [p for p in S['parts'] if p['id'] == 'ph'][0]
SW = json.load(open('/tmp/wa/ph_swings.json'))
G = 0.02; OUT = {}
for key, y in (('ph_-5.4', 0.0), ('ph_0.0', 2.81), ('ph_5.4', 7.58)):
    L = [M for M in PH['levels'] if abs(M['y'] - y) < 0.01][0]
    rects = [w[:4] for w in L['walls']] + [g[:4] for g in L['glass']]
    bx0 = min(r[0] for r in rects) - 2; bz0 = min(r[1] for r in rects) - 2; bx1 = max(r[2] for r in rects) + 2; bz1 = max(r[3] for r in rects) + 2
    NX, NZ = int((bx1 - bx0) / G) + 1, int((bz1 - bz0) / G) + 1
    B = np.zeros((NZ, NX), np.uint8)
    for r in rects: B[int(round((r[1] - bz0) / G)):int(round((r[3] - bz0) / G)) + 1, int(round((r[0] - bx0) / G)):int(round((r[2] - bx0) / G)) + 1] = 1
    FL = np.zeros((NZ, NX), np.uint8)
    for f in L['floor']: FL[int((f[1] - bz0) / G):int((f[3] - bz0) / G) + 1, int((f[0] - bx0) / G):int((f[2] - bx0) / G) + 1] = 1
    def free(x, z):
        u, v = int((x - bx0) / G), int((z - bz0) / G)
        return 0 <= v < NZ and 0 <= u < NX and not B[max(0, v - 3):v + 4, max(0, u - 3):u + 4].any()
    gaps = []
    for horiz in (True, False):
        k = int(2.15 / G); K = np.ones((1, k), np.uint8) if horiz else np.ones((k, 1), np.uint8)
        O = cv2.morphologyEx(B, cv2.MORPH_CLOSE, K) & (1 - B)
        n, lab, st, _ = cv2.connectedComponentsWithStats(O, 4)
        for c in range(1, n):
            x, z, w, h, a = st[c]
            along, thk = (w * G, h * G) if horiz else (h * G, w * G)
            if not (0.5 <= along <= 2.16 and 0.04 <= thk <= 1.0) or a < 0.6 * w * h: continue
            r = [bx0 + x * G, bz0 + z * G, bx0 + (x + w) * G, bz0 + (z + h) * G]
            # floor space either side (two of three points across the gap)
            ts = [0.25, 0.5, 0.75]
            if horiz: sa = sum(free(r[0] + t * (r[2] - r[0]), r[1] - 0.2) for t in ts); sb = sum(free(r[0] + t * (r[2] - r[0]), r[3] + 0.2) for t in ts)
            else: sa = sum(free(r[0] - 0.2, r[1] + t * (r[3] - r[1])) for t in ts); sb = sum(free(r[2] + 0.2, r[1] + t * (r[3] - r[1])) for t in ts)
            if sa < 2 or sb < 2: continue
            if any(max(0, min(r[2], g['r'][2]) - max(r[0], g['r'][0])) * max(0, min(r[3], g['r'][3]) - max(r[1], g['r'][1])) > 0.3 * (r[2] - r[0]) * (r[3] - r[1]) for g in gaps): continue
            # a swing the sheet draws in it: its closed leaf (hinge to hinge + R along shut) lies along the gap
            sw = []
            for o in SW.get(str(y), SW.get(y, [])):
                hx, hz = o['hinge']; ex, ez = hx + o['shut'][0] * o['R'], hz + o['shut'][1] * o['R']
                if (abs(o['shut'][0]) > 0.5) != horiz: continue
                mx, mz = (hx + ex) / 2, (hz + ez) / 2
                if r[0] - 0.4 < mx < r[2] + 0.4 and r[1] - 0.4 < mz < r[3] + 0.4: sw.append(o)
            gaps.append({'r': [round(v, 3) for v in r], 'horiz': horiz, 'along': round(along, 2), 'thk': round(thk, 2), 'swing': len(sw)})
    OUT[y] = gaps
    print(key, y, len(gaps), 'gaps;', sum(1 for g in gaps if g['swing']), 'with a detected swing')
json.dump(OUT, open('/tmp/wa/ph_gaps.json', 'w'))
# contact sheets: each gap with 1.6 m about it, the built walls tinted
for key, y in (('ph_-5.4', 0.0), ('ph_0.0', 2.81), ('ph_5.4', 7.58)):
    L = [M for M in PH['levels'] if abs(M['y'] - y) < 0.01][0]
    d = np.load('%s/%s.npz' % (PLANS, key)); X0, Z0, R0 = float(d['X0']), float(d['Z0']), float(d['res'])
    im = cv2.imread('%s/%s.jpg' % (PLANS, key)); ov = im.copy()
    def px(x, z): return int(round((x - X0) / R0)), int(round((z - Z0) / R0))
    for w in L['walls']: cv2.rectangle(ov, px(w[0], w[1]), px(w[2], w[3]), (0, 0, 255), -1)
    for g in L['glass']: cv2.rectangle(ov, px(g[0], g[1]), px(g[2], g[3]), (255, 0, 0), -1)
    for dd in L['doors']: cv2.rectangle(ov, px(dd[0], dd[1]), px(dd[2], dd[3]), (0, 200, 0), -1)
    im = cv2.addWeighted(im, 0.6, ov, 0.4, 0)
    T = []
    for k, g in enumerate(OUT[y]):
        r = g['r']; cx, cz = (r[0] + r[2]) / 2, (r[1] + r[3]) / 2
        a = px(cx - 1.7, cz - 1.7); b = px(cx + 1.7, cz + 1.7)
        c = np.full((b[1] - a[1], b[0] - a[0], 3), 255, np.uint8)
        sa0, sb0 = max(0, a[1]), max(0, a[0]); sub = im[sa0:b[1], sb0:b[0]]; c[sa0 - a[1]:sa0 - a[1] + sub.shape[0], sb0 - a[0]:sb0 - a[0] + sub.shape[1]] = sub
        p0 = (px(r[0], r[1])[0] - a[0], px(r[0], r[1])[1] - a[1]); p1 = (px(r[2], r[3])[0] - a[0], px(r[2], r[3])[1] - a[1])
        cv2.rectangle(c, p0, p1, (255, 0, 255), 3)
        c = cv2.resize(c, (300, 300), interpolation=cv2.INTER_AREA)
        cv2.putText(c, '%d%s' % (k, '*' if g['swing'] else ''), (4, 26), 0, 0.9, (0, 0, 0), 2)
        cv2.putText(c, '%.1f,%.1f' % (cx, cz), (4, 292), 0, 0.5, (0, 0, 0), 1)
        T.append(c)
    for sh in range(0, len(T), 24):
        t = T[sh:sh + 24]
        while len(t) % 6: t.append(np.full((300, 300, 3), 255, np.uint8))
        rows = [np.concatenate(t[i:i + 6], 1) for i in range(0, len(t), 6)]
        cv2.imwrite('/tmp/wa/gaps_%s_%d.png' % (y, sh // 24), np.concatenate(rows, 0))
