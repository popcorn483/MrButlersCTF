# the teaching walls exactly as drawn: in each classroom on the Level 00 and 01 colour plans the teacher's wall is a long,
# shallow white unit run along one wall (the interactive board hangs above it, the teacher's L-desk stands in front of it).
# Found as white rectangles 2.2-7 m long and 0.25-0.75 m deep with the room's colour along one long side and the wall along the
# other; written as [x, z, nx, nz, length] - the unit's wall-side edge centre and the way into the room, in world co-ordinates.
import cv2, numpy as np, json, math, sys
RES3 = 0.0254 / 1.5
SHEETS = {'L00': ('L00i-1.png', (0, 0)), 'L01': ('L01i-1.png', (576, 309))}
out = {}; dbg = len(sys.argv) > 1
for lev, (f, off) in SHEETS.items():
    im = cv2.imread(f); H, W = im.shape[:2]
    b, g, r = [im[:, :, k].astype(np.int16) for k in range(3)]
    white = ((b > 226) & (g > 226) & (r > 226)).astype(np.uint8)
    mx = np.maximum(np.maximum(b, g), r); mn = np.minimum(np.minimum(b, g), r)
    fill = ((mx - mn > 22) & (mx > 110)).astype(np.uint8)
    n, lab, st, cen = cv2.connectedComponentsWithStats(white, 4)
    res = []
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if a < 0.5 / RES3 ** 2 or a > 5.5 / RES3 ** 2 or x < 10 or y < 10 or x + w > W - 10 or y + h > H - 10: continue
        m = (lab[y:y + h, x:x + w] == i).astype(np.uint8)
        pts = cv2.findNonZero(m); (cx, cy), (rw, rh), ang = cv2.minAreaRect(pts)
        L, S = max(rw, rh) * RES3, min(rw, rh) * RES3
        if not (2.2 <= L <= 7.5 and 0.25 <= S <= 0.8): continue
        if a / max(1.0, rw * rh) < 0.8: continue
        cx += x; cy += y
        th = math.radians(ang) + (0 if rw >= rh else math.pi / 2)
        ux, uy = math.cos(th), math.sin(th); nx, ny = -uy, ux        # along the unit, and across it
        Sp = min(rw, rh); Lp = max(rw, rh)
        def frac(sgn, mask):
            k = 0; t = 0
            for s_ in np.linspace(-0.4, 0.4, 17):
                px = cx + ux * s_ * Lp + nx * sgn * (Sp / 2 + 6); py = cy + uy * s_ * Lp + ny * sgn * (Sp / 2 + 6)
                ix, iy = int(round(px)), int(round(py))
                if 0 <= ix < W and 0 <= iy < H: t += 1; k += mask[iy, ix]
            return k / max(1, t)
        f1, f2 = frac(1, fill), frac(-1, fill)
        # (room colour along one long side, none along the other - the wall)
        if f1 >= 0.7 and f2 <= 0.25: sg = 1
        elif f2 >= 0.7 and f1 <= 0.25: sg = -1
        else: continue
        # (and the short ends: a teaching wall runs along a wall, it is not a corridor strip - the ends meet room colour or a wall)
        ex, ey = cx - nx * sg * Sp / 2, cy - ny * sg * Sp / 2      # the wall-side edge centre
        wx = (ex + off[0]) * RES3 - 133.99; wz = (ey + off[1]) * RES3 - 167.96
        res.append([round(wx, 2), round(wz, 2), round(nx * sg, 3), round(ny * sg, 3), round(L, 2), round(S, 2)])
    out[lev] = res
    print(lev, len(res))
json.dump(out, open('teachwalls.json', 'w'))
