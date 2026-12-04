# Stray walls, Dec 2026 (v154): pieces of wall and glazing in the level data that stand where the sheets draw no wall, column or
# glazing at all - the outlines of machines, worktops, sinks, signs and hatching read as walls ("slivers"). A piece goes when it is
# under 2 m long and under 0.25 m thick and less than a fifth of it lies on the plan's wall, column or glazing (within 5 cm); pieces
# the drawings mark as outside walls, and the fixes' own pieces ('corr', 'core'), are kept. Run after slivers_v154.py.
import json, math, numpy as np, cv2
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
SK = {('nb0', -4.15): '-10.8', ('nb0', 0.0): '-5.4', ('nb0', 4.15): '0.0', ('nb1', -4.15): '-10.8', ('nb1', 0.0): '-5.4', ('nb1', 4.15): '0.0',
      ('ph', 0.0): '-5.4', ('ph', 2.81): '0.0', ('ph', 7.58): '5.4', ('sh', 0.0): '-5.4', ('sh', 4.15): '0.0'}
tot = {}
ANG = {p['id']: p.get('ang', 0) for p in S['parts']}
def floored(pid, y, lx, lz):   # a floor at this storey here, in any part (lx, lz in pid's frame)
    a = ANG[pid]; X, Z = lx * math.cos(a) + lz * math.sin(a), -lx * math.sin(a) + lz * math.cos(a)
    for q in S['parts']:
        b = ANG[q['id']]; qx, qz = X * math.cos(b) - Z * math.sin(b), X * math.sin(b) + Z * math.cos(b)
        for M in q['levels']:
            if abs(M['y'] - y) < 0.1 and any(qx > f[0] and qx < f[2] and qz > f[1] and qz < f[3] for f in M['floor']): return True
    return False
PRIV = [r for r in S.get('rooms', []) if r[4] and any(k in r[3].lower() for k in ('wc', 'toilet', 'shower', 'changing', 'hygiene', 'cubicle', 'acc'))]
def in_priv(pid, y, w):   # in a toilet or a changing room: its cubicles' thin partitions are drawn as thin lines - kept
    a = ANG[pid]; cx, cz = (w[0] + w[2]) / 2, (w[1] + w[3]) / 2; X, Z = cx * math.cos(a) + cz * math.sin(a), -cx * math.sin(a) + cz * math.cos(a)
    return any(abs(r[2] - y) < 0.6 and r[4][0] - 0.3 < X < r[4][2] + 0.3 and r[4][1] - 0.3 < Z < r[4][3] + 0.3 for r in PRIV)
def outside_line(pid, y, w):   # on the building's edge: floor on one side of it and not the other
    cx, cz = (w[0] + w[2]) / 2, (w[1] + w[3]) / 2; al = (w[2] - w[0]) >= (w[3] - w[1]); ht = (w[3] - w[1] if al else w[2] - w[0]) / 2
    for o in (ht + 0.12, ht + 0.25, ht + 0.4):   # (the floor's edge right at the piece: floor hard by one face, none by the other)
        a1 = floored(pid, y, cx, cz + o) if al else floored(pid, y, cx + o, cz); a2 = floored(pid, y, cx, cz - o) if al else floored(pid, y, cx - o, cz)
        if a1 != a2: return True
    return False
for p in S['parts']:
    for L in p['levels']:
        k = (p['id'], round(L['y'], 2))
        if k not in SK: continue
        d = np.load('/home/claude/plans/out/%s_%s.npz' % (p['id'], SK[k])); r = float(d['res']); X0, Z0 = float(d['X0']), float(d['Z0'])
        ok = cv2.dilate((d['wall'] | d['colm'] | d['glass']).astype(np.uint8), np.ones((2 * int(0.05 / r) + 1,) * 2, np.uint8))
        H, W = ok.shape
        def cover(w):
            i0, i1 = int((w[0] - X0) / r), int(math.ceil((w[2] - X0) / r)); j0, j1 = int((w[1] - Z0) / r), int(math.ceil((w[3] - Z0) / r))
            if i1 <= 0 or j1 <= 0 or i0 >= W or j0 >= H: return None
            sub = ok[max(j0, 0):max(j1, j0 + 1), max(i0, 0):max(i1, i0 + 1)]
            return float(sub.mean()) if sub.size else None
        for key in ('walls', 'glass'):
            keep = []; n = 0
            for w in L.get(key, []):
                a, b = w[2] - w[0], w[3] - w[1]
                tag = w[5] if len(w) > 5 else None
                if max(a, b) < 2.0 and min(a, b) < 0.25 and not (key == 'walls' and len(w) > 4 and w[4]) and tag not in ('corr', 'core', 'env', 'gapfill'):
                    c = cover(w)
                    def jamb(dd):   # in line with a door - its jambs and frame - not out where its swing is drawn
                        if max(0, max(w[0], dd[0]) - min(w[2], dd[2]), max(w[1], dd[1]) - min(w[3], dd[3])) >= 0.35: return False
                        alD = (dd[2] - dd[0]) >= (dd[3] - dd[1]); return abs(((w[1] + w[3]) - (dd[1] + dd[3])) / 2 if alD else ((w[0] + w[2]) - (dd[0] + dd[2])) / 2) < 0.25
                    nearDoor = any(jamb(dd) for dd in L.get('doors', []))
                    if c is not None and c < 0.2 and not nearDoor and not outside_line(p['id'], L['y'], w) and not in_priv(p['id'], L['y'], w): n += 1; continue
                keep.append(w)
            L[key] = keep; tot['%s %g %s' % (p['id'], L['y'], key)] = n
print(tot, sum(tot.values()))
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
