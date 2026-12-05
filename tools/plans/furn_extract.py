# the furniture exactly as drawn: every white piece inside a room on the Level 00 and 01 colour plans (300 dpi, text stripped) -
# tables, chairs, teachers' L-shaped desks, lab benches, wall units - found as white shapes ringed by the room's colour, measured
# (centre, size, turn) and carried into world co-ordinates with the same registration as the walls (exact_walls_lib.py)
import cv2, numpy as np, json, math
RES3 = 0.0254 / 1.5
SHEETS = {'L00': ('/home/claude/plans/L00i-1.png', (0, 0)), 'L01': ('/home/claude/plans/L01i-1.png', (576, 309))}
out = {}
def classify(cx, cy, Lp, Sp, angd, apx, off, sub=False):
    L, S = Lp * RES3, Sp * RES3; area = apx * RES3 * RES3; fr = area / max(1e-6, L * S)
    wx = (cx + off[0]) * RES3 - 133.99; wz = (cy + off[1]) * RES3 - 167.96
    if L < 0.22 or S < 0.18: return None
    if area < 0.3 and L < 0.7: kind = 'chair'
    elif L >= 2.2 and S <= 0.95: kind = 'unit'
    elif L <= 2.0 and S <= 1.0: kind = 'table'
    elif L <= 3.4 and S <= 1.9: kind = 'bigtable'
    else: return None
    return [kind, round(wx, 2), round(wz, 2), round(L, 2), round(S, 2), round(math.radians(angd), 3)] + (['part'] if sub else [])
def split_rects(m, c, angd):
    # turn the shape square to its own frame, then take out its largest rectangles one by one
    h, w = m.shape; R = cv2.getRotationMatrix2D(c, angd, 1.0)
    big = max(h, w) * 2; R[0, 2] += big / 2 - c[0]; R[1, 2] += big / 2 - c[1]
    q = cv2.warpAffine(m, R, (big, big), flags=cv2.INTER_NEAREST); Ri = cv2.invertAffineTransform(R); res = []
    for _ in range(6):
        if q.sum() < 0.12 / (RES3 * RES3): break
        best = None; hist = np.zeros(big, np.int32)
        for yy in range(big):
            hist = np.where(q[yy] > 0, hist + 1, 0); st = []
            for xx in range(big + 1):
                hh = hist[xx] if xx < big else 0; start = xx
                while st and st[-1][1] >= hh:
                    s0, sh = st.pop(); ar = sh * (xx - s0)
                    if best is None or ar > best[0]: best = (ar, s0, yy - sh + 1, xx - s0, sh)
                    start = s0
                st.append((start, hh))
        if best is None or best[0] < 0.12 / (RES3 * RES3): break
        ar, x0, y0, ww, hh = best; q[y0:y0 + hh, x0:x0 + ww] = 0
        ccx, ccy = x0 + ww / 2.0, y0 + hh / 2.0
        ox = Ri[0, 0] * ccx + Ri[0, 1] * ccy + Ri[0, 2]; oy = Ri[1, 0] * ccx + Ri[1, 1] * ccy + Ri[1, 2]
        res.append((ox, oy, max(ww, hh), min(ww, hh), angd + (90.0 if hh > ww else 0.0)))
    return res
for lev, (f, off) in SHEETS.items():
    im = cv2.imread(f); H, W = im.shape[:2]
    b, g, r = [im[:, :, k].astype(np.int16) for k in range(3)]
    white = ((b > 226) & (g > 226) & (r > 226)).astype(np.uint8)
    mx = np.maximum(np.maximum(b, g), r); mn = np.minimum(np.minimum(b, g), r)
    fill = ((mx - mn > 12) & (mx > 110) & (mx < 251)).astype(np.uint8)          # a room's colour fill (any hue, not grey, not black)
    # (inside a room: the room colour's regions with their holes filled - the furniture drawn in them is just such a hole)
    fc = cv2.morphologyEx(fill, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    cs, _ = cv2.findContours(fc, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    inside = np.zeros_like(fill); cv2.drawContours(inside, [c for c in cs if cv2.contourArea(c) > 6000], -1, 1, -1)
    n, lab, st, cen = cv2.connectedComponentsWithStats(white, 8)
    items = []
    k5 = np.ones((5, 5), np.uint8)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if a < 110 or a > 60000 or x < 5 or y < 5 or x + w > W - 5 or y + h > H - 5: continue   # (0.09 m2 .. 11 m2)
        m = (lab[y - 4:y + h + 4, x - 4:x + w + 4] == i).astype(np.uint8)
        mp = np.pad(m, 6); fp = np.pad(fill[y - 4:y + h + 4, x - 4:x + w + 4], 6) if y >= 4 and x >= 4 else None
        if fp is None or fp.shape != mp.shape: continue
        ring = (cv2.dilate(mp, k5, iterations=3) > 0) & ~(cv2.dilate(mp, k5, iterations=1) > 0)
        fr = fp[ring].mean() if ring.any() else 0
        longp = max(w, h) * RES3 >= 2.2 and min(w, h) * RES3 <= 0.95   # (a worktop or counter run: often drawn against a wall, so less of its ring is the room's colour)
        if fr < (0.06 if longp else 0.15) and inside[y - 4:y + h + 4, x - 4:x + w + 4][m > 0].mean() < 0.95: continue   # (ringed by a room's colour - inside a room, not open paper)
        pts = cv2.findNonZero(m); (cx, cy), (rw_, rh_), ang = cv2.minAreaRect(pts)
        lp2 = max(rw_, rh_) * RES3 >= 2.2 and min(rw_, rh_) * RES3 <= 0.95 and a * 1.0 / max(1.0, rw_ * rh_) >= 0.55   # (a counter with computers drawn on it: one worktop)
        if a * 1.0 / max(1.0, rw_ * rh_) < 0.78 and a * RES3 * RES3 > 0.6 and not lp2:   # (an L-shaped desk, or a desk run into a wall unit: split into its rectangles)
            for (qx, qy, qL, qS, qa) in split_rects(m, (cx, cy), ang):
                items.append(classify(qx + x - 4, qy + y - 4, qL, qS, qa, qL * qS / (RES3 * RES3), off, sub=True))
            continue
        cx += x - 4; cy += y - 4
        it = classify(cx, cy, max(rw_, rh_), min(rw_, rh_), ang + (90.0 if rw_ < rh_ else 0.0), a, off)
        if it: items.append(it)
    items = [t for t in items if t]
    # (a small white square inside a bench or table outline is its sink, not a chair)
    big = [t for t in items if t[0] in ('table', 'bigtable', 'unit')]
    def within(t, q):
        ca, sa = math.cos(q[5]), math.sin(q[5]); dx, dz = t[1] - q[1], t[2] - q[2]
        return abs(dx * ca + dz * sa) < q[3] / 2 + 0.05 and abs(-dx * sa + dz * ca) < q[4] / 2 + 0.05
    for t in items:
        if t[0] == 'chair' and any(within(t, q) for q in big): t[0] = 'sink'
    out[lev] = items
    from collections import Counter
    print(lev, len(items), Counter(t[0] for t in items))
json.dump(out, open('/tmp/wa/furn_all.json', 'w'))
