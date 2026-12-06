# v191 (airtight rooms, 2): holes in the floors where the drawings' white furniture was read as no floor, and the multi-purpose
#  hall's folding partition.
#   - Chemistry Classroom (wing, Level 00): the white bench along its south wall had left a 2.1 m x 0.6 m hole in the floor - and in the
#     roof over it, with a parapet round it - which the player fell through. Floor and roof made whole, the parapet taken away.
#   - the corridor's foot by the Female WC (main block, Level 00, x 16.2..19.6, to the lobby's bifold door): the white corridor's last metres before its outside
#     doors had no floor. Floor laid to the screen.
#   - Multi-Purpose Hall: its east side is a folding partition (ID00-0045, drawn closed: a pair of dashed lines with the panels'
#     double line between, x -42.45..-42.27, z -65.84..-47.02). Only its tag had been read, as a 1 m door, so the hall stood open
#     to the corridor along 19 m. Built as the partition, closed; the "door" taken out.
import json, math
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
def lev(pid, y): return [L for L in [p for p in S['parts'] if p['id'] == pid][0]['levels'] if abs(L['y'] - y) < 0.01][0]
RES = 0.025
def patch(rects, box):
    # the parts of box no rect covers, as a few rects (rows of runs merged down)
    x0, z0, x1, z1 = box; nx, nz = int(round((x1 - x0) / RES)), int(round((z1 - z0) / RES))
    cov = [[False] * nx for _ in range(nz)]
    for r in rects:
        a, b = max(0, int(math.floor((r[0] - x0) / RES + 1e-6))), max(0, int(math.floor((r[1] - z0) / RES + 1e-6)))
        c, d = min(nx, int(math.ceil((r[2] - x0) / RES - 1e-6))), min(nz, int(math.ceil((r[3] - z0) / RES - 1e-6)))
        for jj in range(b, d):
            for ii in range(a, c): cov[jj][ii] = True
    out, open_ = [], {}
    for jj in range(nz + 1):
        runs = set()
        if jj < nz:
            ii = 0
            while ii < nx:
                if cov[jj][ii]: ii += 1; continue
                k = ii
                while k < nx and not cov[jj][k]: k += 1
                runs.add((ii, k)); ii = k
        for rn in list(open_):
            if rn not in runs: out.append([round(x0 + rn[0] * RES, 3), round(z0 + open_[rn] * RES, 3), round(x0 + rn[1] * RES, 3), round(z0 + jj * RES, 3)]); del open_[rn]
        for rn in runs:
            if rn not in open_: open_[rn] = jj
    return out
done = any('v191' in str(r[4:]) for r in lev('nb0', 0.0)['walls'] if len(r) > 5 and r[5] == 'fold')
if done: print('already applied'); raise SystemExit
# the chemistry bench
L1 = lev('nb1', 0.0)
f = patch(L1['floor'], [-59.5, -83.5, -57.25, -82.87]); L1['floor'] += f; print('chemistry floor +', f)
r = patch(L1['roof'], [-59.55, -83.5, -57.15, -82.42]); L1['roof'] += r; print('chemistry roof +', r)
n0 = len(L1['parapet'])
L1['parapet'] = [q for q in L1['parapet'] if not (-59.9 < (q[0] + q[2]) / 2 < -56.1 and -83.75 < (q[1] + q[3]) / 2 < -82.85)]
print('parapets -', n0 - len(L1['parapet']))
# the corridor's foot
L0 = lev('nb0', 0.0)
f = patch(L0['floor'], [16.2, -36.6, 19.6, -33.92]); L0['floor'] += f; print('corridor floor +', f)
# the hall's folding partition
n0 = len(L0['doors'])
L0['doors'] = [d for d in L0['doors'] if not (abs(d[0] + 42.418) < 0.01 and abs(d[1] + 56.117) < 0.01)]
print('doors -', n0 - len(L0['doors']))
L0['walls'].append([-42.45, -65.84, -42.27, -47.02, 0, 'fold', 'v191'])
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
print('ok')
