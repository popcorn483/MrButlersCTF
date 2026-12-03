# Plan-vs-model audit (run after any change): flags, per storey, (A) space the plan draws open and connected to walkable space but the
# model gives no floor at that storey - a filled undercroft, a missing floor, ground at the wrong level; (B) walkable model space where
# the plan draws solid wall; (C) model walls standing in space the plan draws open. Needs /tmp/audit_model.json (sampler.py).
import json, math, numpy as np, cv2, sys
from scipy import ndimage as ndi
M = json.load(open('/tmp/audit_model.json')); W, H, S, X0, Z0 = M['w'], M['h'], M['n'], M['x0'], M['z0']
LV = M['lv']; s = np.array(M['s'], np.float32).reshape(H, W, 3); wl = np.array(M['wall'], np.uint8).reshape(H, W); g = np.array(M['g'], np.float32).reshape(H, W)
xs = X0 + (np.arange(W) + 0.5) * S; zs = Z0 + (np.arange(H) + 0.5) * S; XX, ZZ = np.meshgrid(xs, zs)
SHEET = {0: '-10.8', 1: '-5.4', 2: '0.0'}
stairs = json.load(open('/tmp/audit/stairs.json')) if len(sys.argv) < 2 else []
def plan(k):
    drawn = np.zeros((H, W), bool); solid = np.zeros((H, W), bool); solid_core = np.zeros((H, W), bool); clear = np.zeros((H, W), bool)
    for pid in ('nb0', 'nb1'):
        d = np.load('/home/claude/plans/out/%s_%s.npz' % (pid, SHEET[k])); a = float(d['ang']); ca, sa = math.cos(a), math.sin(a)
        res, px0, pz0 = float(d['res']), float(d['X0']), float(d['Z0'])
        LX = XX * ca - ZZ * sa; LZ = XX * sa + ZZ * ca; I = np.round((LX - px0) / res).astype(int); J = np.round((LZ - pz0) / res).astype(int)
        ok = (I >= 0) & (J >= 0) & (I < d['mine'].shape[1]) & (J < d['mine'].shape[0]); Ic = np.clip(I, 0, d['mine'].shape[1] - 1); Jc = np.clip(J, 0, d['mine'].shape[0] - 1)
        mine = d['mine'][Jc, Ic] & ok
        sol = (d['wall'] | d['glass']).astype(np.uint8)
        dil = cv2.dilate(sol, np.ones((15, 15), np.uint8)); ero = cv2.erode(sol, np.ones((9, 9), np.uint8))   # (0.25 m; walls over 0.15 m thick)
        far = cv2.dilate(sol, np.ones((47, 47), np.uint8))                                                     # (0.8 m)
        drawn |= mine; solid |= mine & (dil[Jc, Ic] > 0); solid_core |= mine & (ero[Jc, Ic] > 0); clear |= mine & (far[Jc, Ic] == 0)
    return drawn, solid, solid_core, clear
out = []
for k, y in enumerate(LV):
    drawn, solid, core, clear = plan(k)
    walk = np.abs(s[:, :, k] - y) < 0.45; mwall = (wl >> k) & 1 > 0
    instair = np.zeros((H, W), bool)
    for st in stairs:
        if st['y0'] - 0.2 <= y <= st['y1'] + 0.2 or abs(st['y0'] - y) < 0.3 or abs(st['y1'] - y) < 0.3:
            P = np.array(st['poly']); m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round(((P - [X0, Z0]) / S)).astype(np.int32)], 1); instair |= cv2.dilate(m, np.ones((3, 3), np.uint8)) > 0
    open_ = drawn & ~solid
    lab, n = ndi.label(open_)
    seeded = np.unique(lab[open_ & walk]); reach = np.isin(lab, seeded[seeded > 0])
    A0 = reach & ~walk & ~mwall & ~instair
    sk = s[:, :, k]
    A = A0 & (sk > y + 0.45)                                   # filled: ground or a surface standing above this storey where the plan has open space
    if k > 0:   # below this storey: legitimate where the storey below is walkable there (a double-height space, the lower courtyard)
        below = np.abs(sk - LV[k - 1]) < 0.45
        for kk in range(k - 1): below |= np.abs(sk - LV[kk]) < 0.45   # (or any storey further down: a void over the lower courtyard)
        H2 = A0 & (sk < y - 0.45) & ~below
    else: H2 = A0 & (sk < y - 0.45)
    A = A | H2
    B = walk & core & drawn & ~instair
    C = mwall & clear & ~instair
    for name, F in (('A', A), ('B', B), ('C', C)):
        L2, n2 = ndi.label(F, structure=np.ones((3, 3)))
        for c in range(1, n2 + 1):
            jj, ii = np.where(L2 == c)
            if len(jj) < (6 if name == 'A' else 4): continue
            out.append(dict(kind=name, lv=y, cells=int(len(jj)), area=round(len(jj) * S * S, 1), x=round(float(xs[ii].mean()), 1), z=round(float(zs[jj].mean()), 1),
                            box=[round(float(xs[ii].min()), 1), round(float(zs[jj].min()), 1), round(float(xs[ii].max()), 1), round(float(zs[jj].max()), 1)],
                            ground=round(float(np.median(g[jj, ii])), 2), surf=round(float(np.median(s[jj, ii, k])), 2)))
# (D) doors: each side either walkable at the door's storey or behind a wall - a door onto raised ground or a drop is flagged
for d in M.get('doors', []):
    for side, sv, gv, wv in (('a', d['a'], d['ga'], d['wa']), ('b', d['b'], d['gb'], d['wb'])):
        if wv: continue
        if abs(sv - d['y']) > 0.45: out.append(dict(kind='D', lv=d['y'], part=d['part'], x=d['at'][0], z=d['at'][1], side=side, surf=sv, ground=gv, area=1.0, cells=1)); break
out.sort(key=lambda r: (-r['area']))
json.dump(out, open('/tmp/audit/flags.json', 'w'), indent=0)
from collections import Counter
print(len(out), Counter((r['kind'], r['lv']) for r in out))
for r in out[:60]: print(r)
