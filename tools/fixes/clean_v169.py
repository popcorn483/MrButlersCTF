# v169: the "broken walls" the user found all over - specks of wall and glass read off the plans' raster (door-swing arcs, text,
#  dimension ticks, hatch ends, the corners of glazing frames): little pieces standing on their own in rooms and corridors, or
#  floating as slivers by doors. A piece (or a cluster of touching pieces) under 0.35 m across and 0.06 m2 in all, touching no wall
#  or glazing of any size, is taken out. Real posts, mullions and jambs touch the walls or glazing they belong to and are kept.
import json, math
# (the scraps js/world.js keeps on purpose - KEEPSL: the containment test found that they seal the T&D block's glazing - stay here too)
KEEP = [[37.1, -101.37, 0], [36.91, -100.69, 0], [42.09, -92.64, 0], [41.53, -92.24, 0], [42.04, -92.07, 0], [41.47, -93.94, 0], [40.92, -93.54, 0], [45.88, -91.63, 0], [46.25, -90.71, 0], [46.73, -90.55, 0]]
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
def touch(a, b, e=0.03): return a[0] <= b[2] + e and b[0] <= a[2] + e and a[1] <= b[3] + e and b[1] <= a[3] + e
def big(r): return max(r[2] - r[0], r[3] - r[1]) >= 0.35
gone = 0
for p in S['parts']:
    a = p.get('ang', 0) or 0; ca, sa = math.cos(a), math.sin(a)
    for L in p['levels']:
        items = [('walls', k, r) for k, r in enumerate(L['walls'])] + [('glass', k, r) for k, r in enumerate(L['glass'])]
        smallI = [t for t in items if not big(t[2])]
        seen = set(); drop = {'walls': set(), 'glass': set()}
        for t in smallI:
            key = (t[0], t[1])
            if key in seen: continue
            # the cluster of small pieces touching this one
            cl = [t]; seen.add(key); q = [t]
            while q:
                a = q.pop()
                for u in smallI:
                    ku = (u[0], u[1])
                    if ku not in seen and touch(a[2], u[2]): seen.add(ku); cl.append(u); q.append(u)
            x0 = min(c[2][0] for c in cl); z0 = min(c[2][1] for c in cl); x1 = max(c[2][2] for c in cl); z1 = max(c[2][3] for c in cl)
            area = sum((c[2][2] - c[2][0]) * (c[2][3] - c[2][1]) for c in cl)
            if max(x1 - x0, z1 - z0) >= 0.35 or area >= 0.06: continue
            if any(big(o[2]) and touch([x0, z0, x1, z1], o[2]) for o in items): continue
            cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; WX, WZ = cx * ca + cz * sa, -cx * sa + cz * ca
            if any(abs(k[2] - L['y']) < 0.5 and math.hypot(WX - k[0], WZ - k[1]) < 1.0 for k in KEEP): continue
            # (the T&D block's ground-floor curtain wall is drawn on the plan as a dotted line of specks - js/world.js decides which seal it)
            if abs(L['y']) < 0.5 and 33 < WX < 49 and -106 < WZ < -86: continue
            for c in cl: drop[c[0]].add(c[1])
        for key in ('walls', 'glass'):
            if drop[key]: L[key] = [r for k, r in enumerate(L[key]) if k not in drop[key]]; gone += len(drop[key])
print('wall and glass specks taken out:', gone)
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
