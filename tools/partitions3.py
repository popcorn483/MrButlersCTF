# the thin blockwork partitions the wall masks missed: two drawn lines 70-360 mm apart with the light cross-hatch of blockwork
# between them, standing between two filled spaces (rooms are filled with their department's colour, the corridors grey) - found
# within 0.6 m either side, past any counter or shelving against the wall. Long runs only (0.8 m+); doorways stay open.
import numpy as np, cv2
from partitions2 import classes, big_fills
def find(img, res, known, doors_px, minlen=0.8):
    g = img.min(axis=2).astype(np.int16)
    q = big_fills(classes(img), res)
    GREY = (209 // 24) * 121 + (209 // 24) * 11 + (209 // 24)   # (the corridors' flat grey)
    dark = (g < 150).astype(np.uint8)
    dmin, dmax = max(3, int(0.07 / res)), int(0.36 / res)
    Lk = int(0.3 / res); reach = int(0.6 / res)
    out = np.zeros(g.shape, bool)
    for vert in (True, False):
        G = g if vert else g.T; D = dark if vert else dark.T; Q = q if vert else q.T
        Dc = cv2.morphologyEx(D, cv2.MORPH_CLOSE, np.ones((7, 1), np.uint8))
        ln = cv2.morphologyEx(Dc, cv2.MORPH_OPEN, np.ones((Lk, 1), np.uint8)) > 0
        white = (G >= 243); grey = (G >= 140) & (G <= 236)
        cw = np.cumsum(white, axis=1); cg = np.cumsum(grey, axis=1); cL = np.cumsum(G >= 140, axis=1)
        # nearest big fill to the left / right of every pixel (its class), within reach
        Wd = G.shape[1]; isf = Q >= 0
        idx = np.where(isf, np.arange(Wd)[None, :], -1); lastL = np.maximum.accumulate(idx, axis=1)
        idx2 = np.where(isf, np.arange(Wd)[None, :], Wd + 10); firstR = np.minimum.accumulate(idx2[:, ::-1], axis=1)[:, ::-1]
        band = np.zeros(G.shape, bool)
        jj, ii = np.nonzero(ln)
        keep = (ii + 1 < Wd) & ~ln[jj, np.minimum(ii + 1, Wd - 1)]
        jj, ii = jj[keep], ii[keep]
        for d in range(dmin, dmax + 1):
            k = ii + d; ok = k < Wd
            j2, i2, k2 = jj[ok], ii[ok], k[ok]
            hit = ln[j2, k2] & ~ln[j2, k2 - 1]
            j2, i2, k2 = j2[hit], i2[hit], k2[hit]
            if not len(j2): continue
            n = (k2 - i2 - 1).astype(np.float32)
            fw = (cw[j2, k2 - 1] - cw[j2, i2]) / np.maximum(n, 1); fg = (cg[j2, k2 - 1] - cg[j2, i2]) / np.maximum(n, 1); fl = (cL[j2, k2 - 1] - cL[j2, i2]) / np.maximum(n, 1)
            sel = (fl >= 0.85) & (((fw >= 0.2) & (fg >= 0.05)) | (fw >= 0.75))   # (blockwork hatched, or a plain stud partition)
            j2, i2, k2 = j2[sel], i2[sel], k2[sel]
            a0 = np.maximum(i2 - 4, 0); b0 = np.minimum(k2 + 4, Wd - 1)
            la = lastL[j2, a0]; rb = firstR[j2, b0]
            # (between two filled spaces; or on the edge of a corridor - the grey right against one face - whatever stands the far side,
            # a counter, a store)
            cg_l = (la >= 0) & (i2 - la <= 4) & (Q[j2, np.maximum(la, 0)] == GREY)
            cg_r = (rb < Wd) & (rb - k2 <= 4) & (Q[j2, np.minimum(rb, Wd - 1)] == GREY)
            sel = ((la >= 0) & (i2 - la <= reach) & (rb < Wd) & (rb - k2 <= reach)) | cg_l | cg_r
            for j, a, b in zip(j2[sel], i2[sel], k2[sel]): band[j, max(0, a - 1):b + 2] = True
        band = cv2.morphologyEx(band.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((int(0.15 / res), 1), np.uint8))
        band = cv2.morphologyEx(band, cv2.MORPH_OPEN, np.ones((int(minlen / res), 1), np.uint8)) > 0
        out |= band if vert else band.T
    kd = cv2.dilate((known > 0).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    out &= ~kd & ~doors_px
    # a run with the same space on both sides, joined round its end within a couple of metres, is furniture standing in a room
    # (a counter, a bench of computers), not a wall: tested with the doorways closed
    passable = (q >= 0) & ~doors_px & ~out & ~kd
    n_, lab, st, _ = cv2.connectedComponentsWithStats(out.astype(np.uint8), 8)
    e = int(2.0 / res); H, Wd = out.shape
    for c in range(1, n_):
        x0, y0, w0, h0 = st[c, 0], st[c, 1], st[c, 2], st[c, 3]
        vert = h0 >= w0; o = int(0.5 / res)
        xa, ya, xb, yb = max(0, x0 - e), max(0, y0 - e), min(Wd, x0 + w0 + e), min(H, y0 + h0 + e)
        win = passable[ya:yb, xa:xb].astype(np.uint8)
        m = (lab[ya:yb, xa:xb] == c)
        win[m] = 0
        nn, lb = cv2.connectedComponents(win, 4)
        cy, cx = y0 + h0 // 2, x0 + w0 // 2
        if vert: p1, p2 = (cy, x0 - 1), (cy, x0 + w0)
        else: p1, p2 = (y0 - 1, cx), (y0 + h0, cx)
        def lbl(p):   # the label of the nearest passable pixel within 0.5 m out from the run
            dy, dx = (0, -1) if (vert and p is p1) else (0, 1) if vert else ((-1, 0) if p is p1 else (1, 0))
            for t in range(o):
                yy, xx = p[0] + dy * t - ya, p[1] + dx * t - xa
                if 0 <= yy < lb.shape[0] and 0 <= xx < lb.shape[1] and lb[yy, xx] > 0: return lb[yy, xx]
            return 0
        a, b = lbl(p1), lbl(p2)
        if a and b and a == b: out[lab == c] = False; continue
        # a run beside a wall already there, alongside it for most of its length, is a counter or lining against that wall
        p5 = int(0.55 / res)
        if vert:
            strip = np.concatenate([known[y0:y0 + h0, max(0, x0 - p5):x0], known[y0:y0 + h0, x0 + w0:x0 + w0 + p5]], axis=1)
            cov = strip.mean(axis=0) if strip.size else np.zeros(1)
        else:
            strip = np.concatenate([known[max(0, y0 - p5):y0, x0:x0 + w0], known[y0 + h0:y0 + h0 + p5, x0:x0 + w0]], axis=0)
            cov = strip.mean(axis=1) if strip.size else np.zeros(1)
        if cov.max() >= 0.6: out[lab == c] = False; continue
        # and a wall meets another at one end at least: a run standing free of every wall is a piece of furniture
        r3 = int(0.6 / res)
        ends = [(y0, x0 + w0 // 2), (y0 + h0 - 1, x0 + w0 // 2)] if vert else [(y0 + h0 // 2, x0), (y0 + h0 // 2, x0 + w0 - 1)]
        if not any(known[max(0, yy - r3):yy + r3 + 1, max(0, xx - r3):xx + r3 + 1].any() for yy, xx in ends): out[lab == c] = False
    
    o2 = np.zeros_like(out)
    for vert in (True, False):
        A = out if vert else out.T
        A = cv2.morphologyEx(A.astype(np.uint8), cv2.MORPH_OPEN, np.ones((int(0.4 / res), 1), np.uint8)) > 0
        o2 |= A if vert else A.T
    return o2
