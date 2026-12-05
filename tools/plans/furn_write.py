# furn_all.json (furn_extract.py) -> replica/data/furn_plan.js: chairs kept singly; a cluster of small boxes (a copier, a printer) -> one machine
import json, math, sys
from collections import Counter
F = json.load(open(sys.argv[1] if len(sys.argv) > 1 else '/tmp/wa/furn_all.json'))
K = {'table': 't', 'bigtable': 'b', 'unit': 'u', 'chair': 'c', 'sink': 's'}
out = {}
for lev, items in F.items():
    ch = [t for t in items if t[0] == 'chair']
    big = [t for t in ch if t[3] > 0.58 or any(math.hypot(t[1] - b[1], t[2] - b[2]) < 0.4 for b in ch if b is not t)]
    groups = []
    for t in big:
        for g in groups:
            if any(math.hypot(t[1] - b[1], t[2] - b[2]) < 0.55 for b in g): g.append(t); break
        else: groups.append([t])
    res = [[K[t[0]]] + [round(v, 3) for v in t[1:6]] for t in items if t not in big]
    for g in groups:
        pts = []
        for t in g:
            ca, sa = math.cos(t[5]), math.sin(t[5])
            for u, v in ((-t[3] / 2, -t[4] / 2), (t[3] / 2, -t[4] / 2), (t[3] / 2, t[4] / 2), (-t[3] / 2, t[4] / 2)): pts.append((t[1] + u * ca - v * sa, t[2] + u * sa + v * ca))
        a = g[0][5]; ca, sa = math.cos(a), math.sin(a); us = [p[0] * ca + p[1] * sa for p in pts]; vs = [-p[0] * sa + p[1] * ca for p in pts]
        um, vm = (min(us) + max(us)) / 2, (min(vs) + max(vs)) / 2
        res.append(['m', round(um * ca - vm * sa, 3), round(um * sa + vm * ca, 3), round(max(us) - min(us), 3), round(max(vs) - min(vs), 3), round(a, 3)])
    out[lev] = res; print(lev, Counter(r[0] for r in res))
hdr = '''/* The furniture exactly as the Level 00 and 01 plans draw it (tools/plans/furn_extract.py + furn_write.py): every white piece inside a
   room - [kind (t table, b big table, u wall unit / worktop / bench / counter, c chair, s sink let into a bench or worktop, m a machine -
   a copier, a printer - drawn as a cluster of small boxes), x, z, length, depth, turn of the long side (radians, plan = world axes)] */
'''
open('/home/claude/mrbutlersctf/replica/data/furn_plan.js', 'w').write(hdr + '(function (BC) { BC.FURN_PLAN = ' + json.dumps(out, separators=(',', ':')) + '; })(window.BC = window.BC || {});\n')
