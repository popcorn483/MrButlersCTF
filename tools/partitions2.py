# walls between differently filled spaces: the drawings fill each room with its colour and the corridors grey; wherever two different
# fills face each other across a narrow band (60-450 mm) of no fill - lines, hatching, white - there is a wall, whether or not the
# wall masks (made from the walls' own fills) caught it. Only long runs (0.6 m+) count; doorways (the door tags) stay open.
import numpy as np, cv2
def classes(img):
    b, g, r = [img[:, :, k].astype(np.int16) for k in range(3)]
    mn = img.min(axis=2).astype(np.int16); mx = img.max(axis=2).astype(np.int16)
    fill = (mn > 150) & (mn < 240) & ~((mx - mn < 6) & (mn > 228))   # (pale fills and the corridor grey; not white, not lines)
    q = ((b // 24) * 121 + (g // 24) * 11 + (r // 24)).astype(np.int32)
    q[~fill] = -1
    return q
def big_fills(q, res, amin=0.6):
    # only large regions of one fill count: the grey of a monitor, the hatching of a void, a coloured symbol are not rooms
    keep = np.zeros(q.shape, bool); px = amin / (res * res)
    vals, cnt = np.unique(q[q >= 0], return_counts=True)
    for v, c in zip(vals, cnt):
        if c < px: continue
        m = (q == v).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
        n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
        good = np.flatnonzero(st[:, 4] >= px); good = good[good > 0]
        if len(good): keep |= np.isin(lab, good) & (q == v)
    q = q.copy(); q[~keep] = -1
    return q
def find(img, res, known, doors_px, minlen=0.6):
    q = big_fills(classes(img), res); H, Wd = q.shape
    gmin, gmax = max(3, int(0.06 / res)), int(0.45 / res)
    out = np.zeros((H, Wd), bool)
    for vert in (True, False):   # vert: a vertical wall, crossed along rows
        Q = q if vert else q.T
        band = np.zeros(Q.shape, bool)
        isf = Q >= 0
        # for each row: runs of non-fill between two fill pixels
        for j in range(Q.shape[0]):
            row = isf[j]; idx = np.flatnonzero(np.diff(row.astype(np.int8)) != 0)
            # starts of non-fill runs: positions where row goes fill->nonfill
            starts = idx[row[idx]] + 1; ends = idx[~row[idx]] + 1
            if not len(starts) or not len(ends): continue
            k = np.searchsorted(ends, starts)
            ok = k < len(ends); s0 = starts[ok]; e0 = ends[k[ok]]
            gap = e0 - s0; sel = (gap >= gmin) & (gap <= gmax)
            s0, e0 = s0[sel], e0[sel]
            if not len(s0): continue
            cl = Q[j, s0 - 1]; cr = Q[j, e0]
            # different fills either side (a colour step of more than one quantum in some channel)
            d = np.abs((cl // 121) - (cr // 121)) + np.abs(((cl // 11) % 11) - ((cr // 11) % 11)) + np.abs((cl % 11) - (cr % 11))
            for a, bb in zip(s0[d >= 2], e0[d >= 2]): band[j, a:bb] = True
        band = cv2.morphologyEx(band.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((int(0.12 / res), 1), np.uint8))
        band = cv2.morphologyEx(band, cv2.MORPH_OPEN, np.ones((int(minlen / res), 1), np.uint8)) > 0
        out |= band if vert else band.T
    kd = cv2.dilate((known > 0).astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
    out &= ~kd & ~doors_px
    # only bands that run on for the minimum length after removing what is known
    o2 = np.zeros_like(out)
    for vert in (True, False):
        A = out if vert else out.T
        A = cv2.morphologyEx(A.astype(np.uint8), cv2.MORPH_OPEN, np.ones((int(0.4 / res), 1), np.uint8)) > 0
        o2 |= A if vert else A.T
    return o2
