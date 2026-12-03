# Parts of the new build the wing outlines (game/js/plan.js, used by exact_walls.py) leave out, read with the same classifier and
# spliced into the wing's masks (out/nb0_*.npz/jpg) - nothing else in them changes:
#   Level 01: the west half of the Staff Room (L01_066, 264 m2 by its label - it spans x -63.7..-35.5), over the open undercroft
#   Level 00: the undercroft's south wall (hatched on the Level 00 plan)
# python3 extend_nb0.py   (then: rm out/ht*_nb0_0.0.npy; python3 extract.py)
import cv2, numpy as np, json, math, sys, os
sys.path.insert(0, '/home/claude/plans')
from wall300d import classify
RES3 = 0.0254 / 1.5; G = 3 * RES3
SHEETS = {'-5.4': ('L00i-1.png', (0, 0)), '0.0': ('L01i-1.png', (576, 309))}
# (world = nb0's frame) the regions added, and how far beyond them the wing's ground reaches
# (the boxes reach a little past the walls' outer faces - but not west of the Staff Room's west wall (x -63.2), where the drawing
#  shows the box with a door (a lift?) beside the external steps, which these plans do not settle)
EXTRA = {'0.0': [[-63.25, -47.9, -49.7, -37.6]],
         '-5.4': [[-63.25, -39.6, -49.7, -37.8]]}
MARGIN = 0.0
def local_img(im, X0, Z0, Wp, Hp, off):
    M = np.array([[1, 0, (X0 + 133.99) / RES3 - off[0]], [0, 1, (Z0 + 167.96) / RES3 - off[1]]], np.float64)
    return cv2.warpAffine(im, M, (Wp, Hp), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderValue=(255, 255, 255))
for lv, (sheet, off) in SHEETS.items():
    src = 'out/nb0_%s.npz' % lv
    keep = 'out/nb0_%s.orig.npz' % lv   # (the wing's masks as exact_walls.py made them: re-runs start from these)
    if not os.path.exists(keep): os.system('cp %s %s; cp out/nb0_%s.jpg out/nb0_%s.orig.jpg' % (src, keep, lv, lv))
    d = dict(np.load(keep)); X0 = float(d['X0']); Z0 = float(d['Z0']); Hp, Wp = d['wall'].shape
    assert abs(float(d['ang'])) < 1e-9
    xs = [r[0] - 4.6 for r in EXTRA[lv]]; X0n = min(X0, math.floor(min(xs) / G) * G)
    sh = int(round((X0 - X0n) / RES3)); assert sh % 3 == 0
    Wn = Wp + sh
    im = cv2.imread(sheet); HT = cv2.imread(sheet + '.hatch.png', 0)
    c = local_img(im, X0n, Z0, Wn, Hp, off)
    ht = local_img(cv2.cvtColor(HT, cv2.COLOR_GRAY2BGR), X0n, Z0, Wn, Hp, off)[..., 0]
    ht = cv2.dilate((ht > 60).astype(np.uint8), np.ones((2, 2), np.uint8))
    old = cv2.imread('out/nb0_%s.orig.jpg' % lv)
    print(lv, 'shift', sh, 'px; old image vs re-rendered, mean abs diff', round(float(np.abs(old.astype(int) - c[:, sh:].astype(int)).mean()), 2))
    N = {}
    for k in ('wall', 'glass', 'colm', 'mine'):
        a = np.zeros((Hp, Wn), bool); a[:, sh:] = d[k]; N[k] = a
    ext = np.zeros((Hp, Wn), bool)
    for r in EXTRA[lv]:
        i0 = int((r[0] - MARGIN - X0n) / RES3); i1 = int((r[2] + MARGIN - X0n) / RES3); j0 = int((r[1] - MARGIN - Z0) / RES3); j1 = int((r[3] + MARGIN - Z0) / RES3)
        ext[max(0, j0):j1, max(0, i0):i1] = True
    ys, xs_ = np.nonzero(ext); MG = 150
    va, vb, ua, ub = max(0, ys.min() - MG), min(Hp, ys.max() + MG), max(0, xs_.min() - MG), min(Wn, xs_.max() + MG)
    w, gl, cm = classify(c[va:vb, ua:ub], True, ht[va:vb, ua:ub])
    W_ = np.zeros((Hp, Wn), bool); Gl = np.zeros((Hp, Wn), bool); Cm = np.zeros((Hp, Wn), bool)
    W_[va:vb, ua:ub] = w; Gl[va:vb, ua:ub] = gl; Cm[va:vb, ua:ub] = cm
    add = ext & ~N['mine']
    N['wall'] |= W_ & add; N['glass'] |= Gl & add & ~N['wall']; N['colm'] |= Cm & add; N['mine'] |= ext
    # (hatched zones on the floor are not walls: nothing thicker than 0.65 m - as exact_walls.py)
    wu = N['wall'].astype(np.uint8); core = cv2.morphologyEx(wu, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (39, 39)))
    X = core.copy(); K = cv2.getStructuringElement(cv2.MORPH_CROSS, (3, 3))
    for _ in range(22): X = cv2.dilate(X, K) & wu
    N['wall'] &= ~((X > 0) & add)
    print(lv, 'added wall px', int((N['wall'] & add).sum()), 'glass px', int((N['glass'] & add).sum()))
    np.savez_compressed(src, wall=N['wall'], glass=N['glass'], colm=N['colm'], mine=N['mine'], X0=X0n, Z0=Z0, res=RES3, ang=d['ang'])
    if sh: cv2.imwrite('out/nb0_%s.jpg' % lv, c, [cv2.IMWRITE_JPEG_QUALITY, 90])   # (the picture grew; otherwise it stays exactly as it was)
    else: os.system('cp out/nb0_%s.orig.jpg out/nb0_%s.jpg' % (lv, lv))
    if sh:
        for p in ('out/htw_nb0_%s.npy' % lv, 'out/ht_nb0_%s.npy' % lv):
            if os.path.exists(p): os.remove(p); print('  removed', p, '(the picture grew)')
