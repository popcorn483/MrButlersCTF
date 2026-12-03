# Level B1's doors as the drawing marks them: every doorway on ERGS-IEA-G-(00)-B1-1400 has its threshold drawn as a blue line
# (0,0,1), jamb to jamb. Each becomes a door through the wall's whole thickness (measured on the wall mask at its jambs), except
# where the drawing writes WALL OPENING beside the line (an opening with no door).  -> vec/b1_doors_blue.json
import os as _os, sys as _sys; _sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
import pickle, json, math, numpy as np
d = pickle.load(open('/home/claude/vecr/b1.pkl', 'rb')); OX, OY = 1685.16, -1192.08
SX, SY = -3.854, 105.546; K = 0.0508 * 100 / 72; REGION = (650, 120, 2350, 1650)
def W(X, Y): return ((X + SX) * K - 133.99, (Y + SY) * K - 167.96)
def inreg(o): return o['x0'] + OX >= REGION[0] and o['x1'] + OX <= REGION[2] and o['top'] + OY >= REGION[1] and o['bottom'] + OY <= REGION[3]
OPEN = [(-76.06, -92.72), (-74.54, -113.36)]   # the drawing's 'WALL OPENING' notes (world)
FR = {'nb0': 0.0, 'nb1': -0.3141592653589793}
M = {pid: np.load('/home/claude/plans/out/%s_-10.8.npz' % pid) for pid in FR}
def toL(a, x, z): ca, sa = math.cos(a), math.sin(a); return (x * ca - z * sa, x * sa + z * ca)
out = []; skipped = []
for o in d['line']:
    if not o['stroke'] or not inreg(o) or o['stroking_color'] != (0.0, 0.0, 1.0): continue
    P = [W(x + OX, y + OY) for x, y in o['pts']]; p, q = P[0], P[-1]; L = math.hypot(q[0] - p[0], q[1] - p[1])
    if L < 0.3: continue
    mx, mz = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2
    if any(math.hypot(mx - a, mz - b) < 1.6 for a, b in OPEN): skipped.append([round(mx, 2), round(mz, 2), 'wall opening']); continue
    if mx < -77.0 and -60 < mz < -47: skipped.append([round(mx, 2), round(mz, 2), 'roller shutter guide (ED-B1-020/021)']); continue
    best = None
    for pid, ang in FR.items():
        a_, b_ = toL(ang, *p), toL(ang, *q); dx, dz = abs(b_[0] - a_[0]), abs(b_[1] - a_[1])
        if min(dx, dz) > 0.03 * L: continue
        m = M[pid]; RES = float(m['res']); X0 = float(m['X0']); Z0 = float(m['Z0']); mine = m['mine']
        i = int(((a_[0] + b_[0]) / 2 - X0) / RES); j = int(((a_[1] + b_[1]) / 2 - Z0) / RES)
        inside = 0 <= j < mine.shape[0] and 0 <= i < mine.shape[1] and mine[j, i]
        if best is None or inside: best = (pid, a_, b_, dx >= dz, m)
        if inside: break
    if best is None: skipped.append([round(mx, 2), round(mz, 2), 'not square to either wing']); continue
    pid, a_, b_, alongx, m = best; RES = float(m['res']); X0 = float(m['X0']); Z0 = float(m['Z0']); wall = m['wall'] | m['glass']
    if alongx: u0, u1 = sorted([a_[0], b_[0]]); v = (a_[1] + b_[1]) / 2
    else: u0, u1 = sorted([a_[1], b_[1]]); v = (a_[0] + b_[0]) / 2
    # the wall's thickness at the jambs: the wall pixels just beyond each end of the threshold, within 0.4 m of its line
    lo, hi = [], []
    for u in (u0 - 0.08, u1 + 0.08):
        col = []
        for t in np.arange(v - 0.4, v + 0.4, RES):
            x, z = (u, t) if alongx else (t, u)
            ii = int((x - X0) / RES); jj = int((z - Z0) / RES)
            if 0 <= jj < wall.shape[0] and 0 <= ii < wall.shape[1] and wall[jj, ii]: col.append(t)
        if col:
            # the run of wall pixels nearest the line
            col = np.array(col); k = np.argmin(abs(col - v)); s = e = k
            while s > 0 and col[s] - col[s - 1] < 1.5 * RES: s -= 1
            while e < len(col) - 1 and col[e + 1] - col[e] < 1.5 * RES: e += 1
            lo.append(col[s]); hi.append(col[e] + RES)
    if lo: v0, v1 = min(lo + [v - 0.02]), max(hi + [v + 0.02])
    else: v0, v1 = v - 0.1, v + 0.1
    if v1 - v0 > 0.45: vc = (v0 + v1) / 2; v0, v1 = vc - 0.2, vc + 0.2   # (a thick outside wall: the door's frame, not the whole wall - the fit-out leaves no leaf in a 'door' thicker than 0.8 m)
    box = [u0, v0, u1, v1] if alongx else [v0, u0, v1, u1]
    out.append({'tag': 'B1-blue-%d' % len(out), 'part': pid, 'level': -1, 'y': -4.15, 'box': [round(c, 3) for c in box], 'along': 'x' if alongx else 'z',
                'w': round(u1 - u0, 2), 'gap': False, 'src': 'vector B1-1400 threshold line'})
# a pair of doors is drawn as two thresholds, one per leaf, in line with a gap at the meeting stiles: one door, jamb to jamb
merged = True
while merged:
    merged = False
    for i in range(len(out)):
        for j in range(i + 1, len(out)):
            a, b = out[i], out[j]
            if a['part'] != b['part'] or a['along'] != b['along']: continue
            A, B = a['box'], b['box']; ax = a['along'] == 'x'
            va = (A[1] + A[3]) / 2 if ax else (A[0] + A[2]) / 2; vb = (B[1] + B[3]) / 2 if ax else (B[0] + B[2]) / 2
            ua, ub = (A[0], A[2]) if ax else (A[1], A[3]), (B[0], B[2]) if ax else (B[1], B[3])
            gap = max(ua[0], ub[0]) - min(ua[1], ub[1])
            # (not two doors side by side with a wall between them - into two rooms - only the two leaves of one door)
            m = M[a['part']]; RES_ = float(m['res']); X0_ = float(m['X0']); Z0_ = float(m['Z0']); um = (min(ua[1], ub[1]) + max(ua[0], ub[0])) / 2
            gx, gz = (um, (va + vb) / 2) if ax else ((va + vb) / 2, um)
            gi, gj = int((gx - X0_) / RES_), int((gz - Z0_) / RES_)
            walled = gap > 0.05 and bool(m['wall'][max(0, gj - 2):gj + 3, max(0, gi - 2):gi + 3].any())
            if abs(va - vb) < 0.12 and gap < 0.75 and not walled:
                nb = [min(A[0], B[0]), min(A[1], B[1]), max(A[2], B[2]), max(A[3], B[3])]
                a['box'] = [round(c, 3) for c in nb]; a['w'] = round((nb[2] - nb[0]) if ax else (nb[3] - nb[1]), 2); a['pair'] = True
                out.pop(j); merged = True; break
        if merged: break
json.dump(out, open('/home/claude/plans/vec/b1_doors_blue.json', 'w'))
print('B1 thresholds', len(out), 'skipped', skipped)
