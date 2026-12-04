# The Erne's banks from the aerial photographs (Bing / Maxar, Dec 2026): water classified in each frame (very dark, smooth),
# mapped to a 1 m world grid; output a signed distance field (m, + land / - water) where the frames cover, NaN elsewhere.
import numpy as np, json, math, geo
from PIL import Image
from scipy import ndimage as ndi
FR = ['riv0', 'riv1', 'riv2', 'riv3', 'bing18n', 'school18']
X0, X1, Z0, Z1 = -80, 280, -720, 160
xs = np.arange(X0, X1) + 0.5; zs = np.arange(Z0, Z1) + 0.5; XX, ZZ = np.meshgrid(xs, zs)
votes = np.zeros(XX.shape); cover = np.zeros(XX.shape)
# world -> lat/lon for the whole grid (vectorised: the frame transform is affine in world)
s = (geo.A @ np.vstack([XX.ravel(), ZZ.ravel()])) + geo.b[:, None]
ox = (s[0] - 1042) * 0.648; oz = (s[1] - 1437) * 0.648
lat = geo.G[0] - oz / 111132; lon = geo.G[1] + ox / (111320 * np.cos(np.radians(lat)))
for fr in FR:
    a = np.asarray(Image.open('/home/claude/sat/eis/%s.jpg' % fr).convert('RGB')).astype(float)
    L = a.mean(2); sd = np.sqrt(np.maximum(ndi.uniform_filter(L * L, 7) - ndi.uniform_filter(L, 7) ** 2, 0))
    w = (L < 40) & (sd < 6)
    w = ndi.binary_opening(ndi.binary_closing(w, iterations=3), iterations=3)
    lab, n = ndi.label(w); sz = ndi.sum(w, lab, range(1, n + 1)); keep = np.zeros(n + 1, bool); keep[1:] = sz > 6000; w = keep[lab]
    ui = np.zeros(L.shape, bool); ui[:70, :] = True; ui[80:340, 1490:] = True; ui[150:200, 1160:] = True; ui[670:, 1380:] = True
    c, cx, cy, m = geo.FR[fr]
    px = cx + (lon - c[1]) * 111320 * math.cos(math.radians(c[0])) / m; py = cy - (lat - c[0]) * 111132 / m
    pi_ = np.round(px).astype(int); pj = np.round(py).astype(int)
    ok = (pi_ >= 0) & (pi_ < L.shape[1]) & (pj >= 0) & (pj < L.shape[0])
    ok2 = ok.copy(); ok2[ok] = ~ui[pj[ok], pi_[ok]]
    v = np.zeros(XX.size); v[ok2] = w[pj[ok2], pi_[ok2]]
    votes += v.reshape(XX.shape); cover += ok2.reshape(XX.shape)
water = (votes / np.maximum(cover, 1)) > 0.5
water = ndi.binary_closing(ndi.binary_opening(water, iterations=2), iterations=2)
cov = cover > 0
dl = ndi.distance_transform_edt(~water); dw = ndi.distance_transform_edt(water)
sdf = np.where(water, -dw, dl).astype(np.float32); sdf[~cov] = np.nan
np.save('/home/claude/tools_eis/river_sdf.npy', sdf); json.dump({'x0': X0, 'z0': Z0, 'w': int(X1 - X0), 'h': int(Z1 - Z0)}, open('/home/claude/tools_eis/river_sdf.json', 'w'))
img = np.zeros(XX.shape + (3,), np.uint8); img[cov] = (90, 140, 70); img[water & cov] = (40, 90, 200)
Image.fromarray(np.flipud(img.transpose(1, 0, 2))).save('/home/claude/sat/eis/river_world.png')
print('water cells', int((water & cov).sum()), 'covered', int(cov.sum()))
