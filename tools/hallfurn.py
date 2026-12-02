# furniture standing in the corridors: the drawings colour circulation a flat grey (209,209,209). An item with that grey all round it
# (half or more of a ring just outside its footprint) stands in a corridor - a stair flight or a corridor bench read as a desk - and
# is taken out: nothing is left in the way along the corridors.
import json, math, numpy as np, cv2
IMG = {-4.15: '-10.8', 0.0: '-5.4', 4.15: '0.0'}
def run(OUT, fix=True):
    cache = {}; removed = {}
    for P in OUT['parts']:
        if P['id'] not in ('nb0', 'nb1'): continue
        for L in P['levels']:
            k = IMG.get(round(L['y'], 2))
            if k is None or not L.get('furn'): continue
            key = (P['id'], k)
            if key not in cache:
                d = np.load('/home/claude/plans/out/%s_%s.npz' % key); cache[key] = (cv2.imread('/home/claude/plans/out/%s_%s.jpg' % key), float(d['X0']), float(d['Z0']), float(d['res']))
            im, X0, Z0, R = cache[key]; keep = []
            for f in L['furn']:
                a = f[4]; ca, sa = math.cos(a), math.sin(a); n = g = 0
                for t in np.linspace(0, 2 * math.pi, 48, endpoint=False):
                    for e in (0.3, 0.6):
                        u = math.cos(t) * (f[2] / 2 + e); v = math.sin(t) * (f[3] / 2 + e)
                        x = f[0] + u * ca + v * sa; z = f[1] - u * sa + v * ca; i = int((x - X0) / R); j = int((z - Z0) / R)
                        if not (0 <= i < im.shape[1] and 0 <= j < im.shape[0]): continue
                        c = im[j, i].astype(int)
                        if c.max() >= 250 or c.min() <= 90: continue   # (lines, text, white)
                        n += 1
                        if (abs(c - 209) < 10).all(): g += 1
                if n >= 10 and g >= 0.5 * n: removed[(P['id'], L['y'])] = removed.get((P['id'], L['y']), 0) + 1; continue
                keep.append(f)
            if fix: L['furn'] = keep
    print('furniture taken out of corridors:', removed)
    return removed

# small pieces of 'wall' standing loose in a corridor (a symbol on the drawing - an extinguisher, a sign, a bin - read as wall)
def scraps(OUT, fix=True):
    cache = {}; removed = {}
    for P in OUT['parts']:
        if P['id'] not in ('nb0', 'nb1'): continue
        for L in P['levels']:
            k = IMG.get(round(L['y'], 2))
            if k is None: continue
            key = (P['id'], k)
            if key not in cache:
                d = np.load('/home/claude/plans/out/%s_%s.npz' % key); cache[key] = (cv2.imread('/home/claude/plans/out/%s_%s.jpg' % key), float(d['X0']), float(d['Z0']), float(d['res']))
            im, X0, Z0, R = cache[key]
            def grey_round(w):
                n = g = 0; cx, cz = (w[0] + w[2]) / 2, (w[1] + w[3]) / 2; hx, hz = (w[2] - w[0]) / 2, (w[3] - w[1]) / 2
                for t in np.linspace(0, 2 * math.pi, 40, endpoint=False):
                    for e in (0.25, 0.5):
                        x = cx + math.cos(t) * (hx + e); z = cz + math.sin(t) * (hz + e); i = int((x - X0) / R); j = int((z - Z0) / R)
                        if not (0 <= i < im.shape[1] and 0 <= j < im.shape[0]): continue
                        c = im[j, i].astype(int)
                        if c.max() >= 250 or c.min() <= 90: continue
                        n += 1; g += (abs(c - 209) < 10).all()
                return n >= 10 and g >= 0.6 * n
            # (pieces touching each other count as one: a symbol is drawn as a cluster of strokes)
            W = L['walls']; small = [i for i, w in enumerate(W) if max(w[2] - w[0], w[3] - w[1]) < 0.9]
            par = {i: i for i in small}
            def f(i):
                while par[i] != i: par[i] = par[par[i]]; i = par[i]
                return i
            for a in small:
                for b in small:
                    if a < b:
                        p, q = W[a], W[b]
                        if p[0] < q[2] + 0.05 and q[0] < p[2] + 0.05 and p[1] < q[3] + 0.05 and q[1] < p[3] + 0.05: par[f(a)] = f(b)
            groups = {}
            for i in small: groups.setdefault(f(i), []).append(i)
            drop = set()
            for gi in groups.values():
                x0 = min(W[i][0] for i in gi); z0 = min(W[i][1] for i in gi); x1 = max(W[i][2] for i in gi); z1 = max(W[i][3] for i in gi)
                if max(x1 - x0, z1 - z0) > 0.9: continue
                # (touching a bigger wall: part of that wall's end, kept)
                if any(max(w[2] - w[0], w[3] - w[1]) >= 0.9 and w[0] < x1 + 0.05 and x0 < w[2] + 0.05 and w[1] < z1 + 0.05 and z0 < w[3] + 0.05 for w in W): continue
                if grey_round([x0, z0, x1, z1]): drop |= set(gi)
            if drop:
                removed[(P['id'], L['y'])] = len(drop)
                if fix: L['walls'] = [w for i, w in enumerate(W) if i not in drop]
    print('loose scraps taken out of corridors:', removed)
    return removed

# thin stubs standing free anywhere (a door stop, the end of a drawn line, a symbol's stroke - under 0.9 m long, under 0.2 m thick,
# touching no wall): built full height they looked like random pillars. Pieces in a regular row (fins, a colonnade) are kept.
def stubs(OUT, fix=True):
    removed = {}
    for P in OUT['parts']:
        for L in P['levels']:
            for key in ('walls', 'glass'):
                W = L[key]; ALL = L['walls'] + L['glass']
                small = [i for i, w in enumerate(W) if max(w[2] - w[0], w[3] - w[1]) < 0.9]
                par = {i: i for i in small}
                def f(i):
                    while par[i] != i: par[i] = par[par[i]]; i = par[i]
                    return i
                for a in small:
                    for b in small:
                        if a < b:
                            p, q = W[a], W[b]
                            if p[0] < q[2] + 0.05 and q[0] < p[2] + 0.05 and p[1] < q[3] + 0.05 and q[1] < p[3] + 0.05: par[f(a)] = f(b)
                groups = {}
                for i in small: groups.setdefault(f(i), []).append(i)
                boxes = []
                for gi in groups.values():
                    x0 = min(W[i][0] for i in gi); z0 = min(W[i][1] for i in gi); x1 = max(W[i][2] for i in gi); z1 = max(W[i][3] for i in gi)
                    boxes.append((gi, [x0, z0, x1, z1]))
                drop = set()
                for gi, b in boxes:
                    wd, dp = b[2] - b[0], b[3] - b[1]
                    if max(wd, dp) > 0.9 or min(wd, dp) >= 0.2: continue
                    if any(max(w[2] - w[0], w[3] - w[1]) >= 0.9 and w[0] < b[2] + 0.05 and b[0] < w[2] + 0.05 and w[1] < b[3] + 0.05 and b[1] < w[3] + 0.05 for w in ALL): continue
                    row = sum(1 for _, c in boxes if c is not b and abs((c[2] - c[0]) - wd) < 0.06 and abs((c[3] - c[1]) - dp) < 0.06 and (abs(c[0] - b[0]) < 0.1 or abs(c[1] - b[1]) < 0.1))
                    if row >= 2: continue
                    drop |= set(gi)
                if drop:
                    removed[(P['id'], L['y'], key)] = len(drop)
                    if fix: L[key] = [w for i, w in enumerate(W) if i not in drop]
    print('free-standing stubs removed:', removed)
    return removed
