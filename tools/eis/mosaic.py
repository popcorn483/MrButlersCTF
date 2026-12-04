# Orthomosaic of the estate from Bing/Maxar aerial frames (lvl 18, 0.4264 m/px, north-up), resampled to the world grid at 0.5 m:
# up = +x? no - stored as an array [z][x] like the other world rasters: row j = z, column i = x. Each frame's UI areas masked;
# where frames overlap, the one whose centre is nearest wins (no seams through the middle of things).
import numpy as np, math, json, geo
from PIL import Image
LA = [54.34727, 54.349468, 54.351666, 54.353864, 54.356063, 54.358261, 54.360459]; LO = [-7.660823, -7.653403, -7.645983]
X0, X1, Z0, Z1, R = -420, 520, -720, 420, 0.5
xs = X0 + (np.arange(int((X1 - X0) / R)) + 0.5) * R; zs = Z0 + (np.arange(int((Z1 - Z0) / R)) + 0.5) * R
XX, ZZ = np.meshgrid(xs, zs)
s = (geo.A @ np.vstack([XX.ravel(), ZZ.ravel()])) + geo.b[:, None]
ox = (s[0] - 1042) * 0.648; oz = (s[1] - 1437) * 0.648
lat = geo.G[0] - oz / 111132; lon = geo.G[1] + ox / (111320 * np.cos(np.radians(lat)))
out = np.zeros((XX.size, 3), np.uint8); best = np.full(XX.size, 1e9)
m = 0.4264
for r, la in enumerate(LA):
    for c, lo in enumerate(LO):
        a = np.asarray(Image.open('/home/claude/sat/mosaic/r%dc%d.jpg' % (r, c)).convert('RGB'))
        px = 784 + (lon - lo) * 111320 * math.cos(math.radians(la)) / m; py = 405 - (lat - la) * 111132 / m
        ok = (px >= 2) & (px < 1566) & (py >= 70) & (py < 742)
        ok &= ~((px > 1160) & (py > 150) & (py < 202)); ok &= ~((px > 1500) & (py < 340)); ok &= ~((px > 1385) & (py > 670))
        d = np.hypot(px - 784, (py - 405) * 2.2)
        upd = ok & (d < best)
        out[upd] = a[py[upd].astype(int), px[upd].astype(int)]; best[upd] = d[upd]
img = out.reshape(XX.shape + (3,))
np.save('/home/claude/sat/mosaic/world.npy', img)
Image.fromarray(np.flipud(img.transpose(1, 0, 2))).save('/home/claude/sat/mosaic/world_planview.jpg', quality=88)   # (up = +x, right = +z: the plan's way)
print(img.shape, 'uncovered', int((best > 1e8).sum()))
