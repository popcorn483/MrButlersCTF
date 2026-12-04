import numpy as np, json, re
from scipy import ndimage as ndi
from PIL import Image
X0, Z0, G = -135, -215, 0.25
LB = json.load(open('/tmp/corr/labels.json')); pts = LB['labels'] + LB['rooms']
CIRC = re.compile(r'circ|corr|lobby|foyer|hub|entrance|concourse|link|stair|landing|lift|void|atrium|street|mall|reception area|waiting', re.I)
def lvl(y): return 4.15 if 3 < y < 5 else -4.15 if y < -3 else 0 if abs(y) < 0.5 else y
res = []
for Y in [-4.15, 0, 4.15, 2.81, 7.58]:
    A = np.load('/tmp/corr/st_%s.npy' % Y); WF = (A == 2) | (A == 3); FR = A == 3
    st = ndi.generate_binary_structure(2, 1)
    disk = np.hypot(*np.mgrid[-2:3, -2:3]) <= 1.6   # (r 0.4 m: closes off doorways, keeps corridors)
    OP = ndi.binary_opening(WF, structure=disk)
    lab, n = ndi.label(OP, structure=st)
    roomc = set()
    for x, z, y, name in pts:
        if abs(lvl(y) - Y) > 0.3 or not name: continue
        i, j = int((x - X0) / G), int((z - Z0) / G)
        if not (0 <= i < A.shape[1] and 0 <= j < A.shape[0]): continue
        win = lab[max(0, j - 4):j + 5, max(0, i - 4):i + 5]; ids = set(win[win > 0].tolist())
        if not CIRC.search(name): roomc |= ids
    corr = OP & (lab > 0) & ~np.isin(lab, list(roomc))
    corr = ndi.binary_dilation(corr, iterations=2) & WF       # (back out to the walls)
    # obstructions: furniture inside the corridor's walls
    blk = corr & (A == 2)
    bl, nb = ndi.label(ndi.binary_dilation(blk, iterations=1) & corr & ~FR)
    dtw = ndi.distance_transform_edt(WF) * G; dtf = ndi.distance_transform_edt(FR) * G
    for k, sl in enumerate(ndi.find_objects(bl)):
        m = bl[sl] == k + 1
        if m.sum() < 2: continue
        sl2 = (slice(max(0, sl[0].start - 6), sl[0].stop + 6), slice(max(0, sl[1].start - 6), sl[1].stop + 6))
        ww = dtw[sl2][corr[sl2]].max() * 2 + 0.6; fw = dtf[sl2][corr[sl2] & FR[sl2]].max() * 2 + 0.6 if (corr[sl2] & FR[sl2]).any() else 0
        ys, xs = np.nonzero(m); cx = X0 + (xs.mean() + sl[1].start + 0.5) * G; cz = Z0 + (ys.mean() + sl[0].start + 0.5) * G
        res.append(dict(Y=Y, x=round(float(cx), 2), z=round(float(cz), 2), cells=int(m.sum()), wall_w=round(float(ww), 2), free_w=round(float(fw), 2)))
    im = np.zeros(A.shape + (3,), np.uint8); im[A == 3] = [210, 210, 210]; im[A == 1] = [50, 50, 50]; im[A == 2] = [230, 150, 60]; im[corr & FR] = [140, 190, 255]; im[blk] = [255, 0, 0]
    Image.fromarray(np.flipud(np.swapaxes(im, 0, 1))).save('/tmp/corr/cmap_%s.png' % Y)
print(len(res))
for r in sorted(res, key=lambda r: -r['cells']): print(r)
json.dump(res, open('/tmp/corr/obs2.json', 'w'))
# ---- blockages: a corridor the walls leave open, cut in two by something solid in it ----
print('--- cuts')
cuts = []
for Y in [-4.15, 0, 4.15, 2.81, 7.58]:
    A = np.load('/tmp/corr/st_%s.npy' % Y); WF = (A == 2) | (A == 3); FR = A == 3
    DR = np.zeros_like(WF)
    for dx, dz, dy, dl in json.load(open('/tmp/corr/doors.json')):
        if abs(dy - Y) > 0.4: continue
        i, j = int((dx - X0) / G), int((dz - Z0) / G); r = int((dl / 2 + 0.35) / G)
        jj, ii = np.ogrid[-r:r + 1, -r:r + 1]; dm = ii * ii + jj * jj <= r * r
        j0, i0 = max(0, j - r), max(0, i - r); DR[j0:j + r + 1, i0:i + r + 1] |= dm[j0 - (j - r):, i0 - (i - r):][:DR[j0:j + r + 1, i0:i + r + 1].shape[0], :DR[j0:j + r + 1, i0:i + r + 1].shape[1]]
    OP = WF & ~DR
    lab, n = ndi.label(OP); roomc = set()
    for x, z, y, name in pts:
        if abs(lvl(y) - Y) > 0.3 or not name or CIRC.search(name): continue
        i, j = int((x - X0) / G), int((z - Z0) / G)
        if 0 <= i < A.shape[1] and 0 <= j < A.shape[0]: win = lab[max(0, j - 4):j + 5, max(0, i - 4):i + 5]; roomc |= set(win[win > 0].tolist())
    corr = ndi.binary_dilation(OP & (lab > 0) & ~np.isin(lab, list(roomc)), iterations=2) & WF
    im = np.zeros(A.shape + (3,), np.uint8); im[A == 3] = [210, 210, 210]; im[A == 1] = [50, 50, 50]; im[A == 2] = [230, 150, 60]; im[corr & FR] = [140, 190, 255]; im[corr & (A == 2)] = [255, 0, 0]; im[DR & WF] = [0, 160, 0]
    Image.fromarray(np.flipud(np.swapaxes(im, 0, 1))).save('/tmp/corr/dmap_%s.png' % Y)
    lw, nw = ndi.label(corr); lf, nf = ndi.label(corr & FR); szf = ndi.sum(np.ones_like(lf), lf, range(1, nf + 1))
    big = np.zeros(nf + 1, bool); big[1:] = szf >= 24
    blocked = corr & (A == 2)
    # blocked cells touching two different big free regions of the same corridor
    bl, nb = ndi.label(blocked)
    for k, sl in enumerate(ndi.find_objects(bl)):
        m = np.zeros_like(blocked); m[sl] = bl[sl] == k + 1
        ring = ndi.binary_dilation(m, iterations=2) & corr & FR
        ids = set(lf[ring].tolist()) - {0}; ids = {i for i in ids if big[i]}
        if len(ids) > 1:
            ys, xs = np.nonzero(m); cuts.append((Y, round(X0 + (xs.mean() + 0.5) * G, 2), round(Z0 + (ys.mean() + 0.5) * G, 2), int(m.sum())))
for c in cuts: print(c)
json.dump(cuts, open('/tmp/corr/cuts.json', 'w'))
# ---- pinches: a corridor narrowed by something wall-like (a stub of wall, a door leaf, a pane) to less than a walker's width ----
print('--- pinches')
from skimage.morphology import skeletonize
pin = []
for Y in [-4.15, 0, 4.15]:
    A = np.load('/tmp/corr/st_%s.npy' % Y); WF = (A == 2) | (A == 3)
    DR = np.zeros_like(WF)
    for dx, dz, dy, dl in json.load(open('/tmp/corr/doors.json')):
        if abs(dy - Y) > 0.4: continue
        i, j = int((dx - X0) / G), int((dz - Z0) / G); r = int((dl / 2 + 0.6) / G); DR[max(0, j - r):j + r + 1, max(0, i - r):i + r + 1] = True
    OP = WF & ~DR; lab, n = ndi.label(OP); roomc = set()
    for x, z, y, name in pts:
        if abs(lvl(y) - Y) > 0.3 or not name or CIRC.search(name): continue
        i, j = int((x - X0) / G), int((z - Z0) / G)
        if 0 <= i < A.shape[1] and 0 <= j < A.shape[0]: win = lab[max(0, j - 4):j + 5, max(0, i - 4):i + 5]; roomc |= set(win[win > 0].tolist())
    corr = OP & (lab > 0) & ~np.isin(lab, list(roomc))
    sk = skeletonize(corr); dtw = ndi.distance_transform_edt(WF) * G
    wide = ndi.maximum_filter(dtw, size=17)   # (the corridor's width within 2 m)
    bad = sk & ~DR & (dtw < 0.2) & (wide > 0.6)
    bl, nb = ndi.label(ndi.binary_dilation(bad, iterations=2))
    for k, sl in enumerate(ndi.find_objects(bl)):
        ys, xs = np.nonzero(bl[sl] == k + 1); pin.append((Y, round(X0 + (xs.mean() + sl[1].start + 0.5) * G, 2), round(Z0 + (ys.mean() + sl[0].start + 0.5) * G, 2), int(len(xs))))
for p in pin: print(p)
json.dump(pin, open('/tmp/corr/pins.json', 'w'))
