import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi

def load(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(int)
    return im, im.mean(axis=2), im.max(axis=2) - im.min(axis=2)

def wall_mask(L, sat, erase=()):
    W = (L < 75) & (sat < 45)
    for (x0, y0, x1, y1) in erase: W[y0:y1, x0:x1] = False
    lab, n = ndi.label(W, structure=np.ones((3, 3)))
    sizes = ndi.sum(W, lab, range(1, n + 1)); keep = np.zeros(n + 1, bool); keep[1:] = sizes >= 14
    W = keep[lab]
    fill = (L <= 238) & ~W & ~((L < 120) & (sat < 30))
    return W & ndi.binary_dilation(fill, iterations=3), fill

def orientation(W):
    f = ndi.gaussian_filter(W.astype(float), 1.0)
    gx = ndi.sobel(f, 1); gy = ndi.sobel(f, 0)
    jxx = ndi.gaussian_filter(gx * gx, 2.5); jyy = ndi.gaussian_filter(gy * gy, 2.5); jxy = ndi.gaussian_filter(gx * gy, 2.5)
    ang = 0.5 * np.degrees(np.arctan2(2 * jxy, jxx - jyy))   # gradient direction
    return np.mod(ang, 90.0)

def families(W, ang, extra=()):
    a = ang[W]; h, e = np.histogram(a, bins=180, range=(0, 90)); h = ndi.gaussian_filter1d(h.astype(float), 1.5, mode='wrap')
    peaks = []
    for i in np.argsort(-h):
        c = (e[i] + e[i + 1]) / 2
        if h[i] < 0.04 * h.max(): break
        if all(min(abs(c - p), 90 - abs(c - p)) > 4 for p in peaks): peaks.append(c)
        if len(peaks) >= 5: break
    return [round(p, 2) for p in peaks]

def rect_cover(G):
    """greedy cover of a boolean grid by rectangles: rows runs merged downwards"""
    G = G.copy(); H, Wd = G.shape; out = []
    for y in range(H):
        x = 0
        while x < Wd:
            if not G[y, x]: x += 1; continue
            x1 = x
            while x1 < Wd and G[y, x1]: x1 += 1
            y1 = y + 1
            while y1 < H and G[y1, x:x1].all(): y1 += 1
            G[y:y1, x:x1] = False; out.append((x, y, x1, y1)); x = x1
    return out

def wall_rects(W, ang, fams, tol=6.0):
    ys, xs = np.nonzero(W); a = ang[ys, xs]
    d = np.array([[min(abs(ai - f), 90 - abs(ai - f)) for f in fams] for ai in a]) if len(fams) > 1 else np.zeros((len(a), 1))
    fam = d.argmin(axis=1)
    rects = []
    for k, th in enumerate(fams):
        sel = fam == k
        if not sel.any(): continue
        t = np.radians(th); c, s = np.cos(t), np.sin(t)
        px, py = xs[sel] + 0.5, ys[sel] + 0.5
        u = px * c + py * s; v = -px * s + py * c
        R = 2  # sub-pixel grid (2 cells per plan pixel)
        u0, v0 = np.floor(u.min()) - 2, np.floor(v.min()) - 2
        gu = ((u - u0) * R).astype(int); gv = ((v - v0) * R).astype(int)
        G = np.zeros((gv.max() + 3, gu.max() + 3), bool)
        for du in (0, 1):
            for dv in (0, 1): G[np.clip(gv + dv - 1, 0, None), np.clip(gu + du - 1, 0, None)] = True
        G = ndi.binary_closing(G, structure=np.ones((3, 3)))
        for (x0, y0, x1, y1) in rect_cover(G):
            rects.append((th, u0 + x0 / R, v0 + y0 / R, u0 + x1 / R, v0 + y1 / R))
    return rects

def draw(im, rects, S, path, crop=None):
    vis = cv2.resize(np.uint8(im * 0.35 + 165), None, fx=S, fy=S, interpolation=cv2.INTER_NEAREST)
    for (th, a0, b0, a1, b1) in rects:
        t = np.radians(th); c, s = np.cos(t), np.sin(t)
        pts = [(a0, b0), (a1, b0), (a1, b1), (a0, b1)]
        P = np.array([[(u * c - v * s) * S, (u * s + v * c) * S] for u, v in pts], np.int32)
        cv2.fillPoly(vis, [P], (190, 20, 20))
    if crop: x0, y0, x1, y1 = crop; vis = vis[y0 * S:y1 * S, x0 * S:x1 * S]
    Image.fromarray(vis).save(path)

if __name__ == '__main__':
    import sys
    im, L, sat = load(sys.argv[1]); W, fill = wall_mask(L, sat); ang = orientation(W)
    fams = families(W, ang); print('angle families', fams)
    rects = wall_rects(W, ang, fams); print(len(rects), 'rects')
    draw(im, rects, 3, '/tmp/plans/raw/w0_0.png', (200, 60, 440, 320))
    draw(im, rects, 3, '/tmp/plans/raw/w0_1.png', (400, 40, 640, 300))
