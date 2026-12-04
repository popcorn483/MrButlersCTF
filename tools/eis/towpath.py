# The towpath from the Portora boathouse to Portora Castle: OpenStreetMap's line (re-aligned) snapped to the path where the aerial
# photographs show it (a pale strip through the trees along the south bank), kept on the land at least 2 m from the water's edge.
import json, math, numpy as np, geo
from PIL import Image
from scipy import ndimage as ndi
src = open('/home/claude/mrbutlersctf/game/js/site.js').read(); SITE = json.loads(src[src.index('BC.SITE = ') + 10:src.rindex('; })')])
tp = SITE['feat']['towpath']
SD = np.load('river_sdf.npy'); M = json.load(open('river_sdf.json'))
def sdf(x, z):
    i, j = int(x - M['x0']), int(z - M['z0'])
    if 0 <= i < M['w'] and 0 <= j < M['h']: return SD[j, i]
    return np.nan
# resample every 3 m
P = []
for a, b in zip(tp, tp[1:]):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(L / 3))
    for k in range(n): P.append([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n])
P.append(tp[-1]); P = np.array(P)
FR = ['riv0', 'riv1', 'riv2', 'riv3', 'bing18n']
IM = {}
for fr in FR:
    a = np.asarray(Image.open('/home/claude/sat/eis/%s.jpg' % fr).convert('RGB')).astype(float)
    L = a.mean(2); sat = a.max(2) - a.min(2)
    pale = np.clip((L - 70) / 60, 0, 1) * np.clip((45 - sat) / 30, 0, 1)           # bright and grey
    IM[fr] = ndi.uniform_filter(pale, 5)
def pathness(x, z):
    v, n = 0, 0
    for fr in FR:
        u, w_ = geo.w2px(fr, (x, z)); u, w_ = int(round(u)), int(round(w_))
        if 0 <= u < 1568 and 75 <= w_ < 740 and not (u > 1380 and w_ > 660) and not (u > 1160 and 150 < w_ < 200): v += IM[fr][w_, u]; n += 1
    return v / n if n else np.nan
off = np.zeros(len(P))
for k in range(len(P)):
    a = P[max(0, k - 1)]; b = P[min(len(P) - 1, k + 1)]; t = (b - a) / (np.linalg.norm(b - a) + 1e-9); nrm = np.array([-t[1], t[0]])
    best, bo = -1, 0
    for o in np.arange(-10, 10.1, 0.5):
        q = P[k] + nrm * o; s = sdf(*q)
        if not np.isnan(s) and s < 2.5: continue
        pv = pathness(*q)
        if np.isnan(pv): continue
        pv -= 0.004 * abs(o)                        # (a little preference for OSM's line)
        if pv > best: best, bo = pv, o
    off[k] = bo if best > 0.12 else np.nan
# where unseen: interpolate; smooth
idx = np.arange(len(P)); good = ~np.isnan(off)
off = np.interp(idx, idx[good], off[good]) if good.any() else np.zeros(len(P))
off = ndi.median_filter(off, 7); off = ndi.gaussian_filter1d(off, 2.5)
Q = []
for k in range(len(P)):
    a = P[max(0, k - 1)]; b = P[min(len(P) - 1, k + 1)]; t = (b - a) / (np.linalg.norm(b - a) + 1e-9); nrm = np.array([-t[1], t[0]])
    q = P[k] + nrm * off[k]
    # keep it at least 2 m on the land: step inland until so
    for _ in range(20):
        s = sdf(*q)
        if np.isnan(s) or s >= 2.0: break
        q = q - nrm * np.sign(off[k] or 1) * 0.5 if False else q + (q - P[k] if np.linalg.norm(q - P[k]) > 0 else nrm) * 0
        # move away from the water along the normal (whichever side is drier)
        s1 = sdf(*(q + nrm * 0.5)); s2 = sdf(*(q - nrm * 0.5)); q = q + nrm * 0.5 if (np.nan_to_num(s1, nan=99) > np.nan_to_num(s2, nan=99)) else q - nrm * 0.5
    Q.append([round(float(q[0]), 2), round(float(q[1]), 2)])
print('points', len(Q), 'offsets m: median', float(np.median(off)), 'range', float(off.min()), float(off.max()))
json.dump(Q, open('towpath.json', 'w'))
