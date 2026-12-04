# The science wing's north stair core (nb1, Dec 2026). The stair runs had been read off the Level B1 walls, which sit 2 m north of
# where all three sheets (B1, 00, 01) draw the core, so the stair's top came out beyond the building: the core's own north and west
# walls were cut away by its stairwell, "corr" walls and "env" glass had been put round the gap, and a pocket of missing floor was
# left inside them (you could fall through it). Here:
#  1. the stair is laid where the Level 00/01 sheets draw it - three flights round a well west of the lobby - from B1 and from 00;
#  2. the walls and glass that had been added round the old position are taken out (the drawn core walls stand again);
#  3. the doorway from the lobby to the top of the corridor, drawn on Level 00 and filled in by the door symbol's lines, is opened.
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
part = [p for p in S['parts'] if p['id'] == 'nb1'][0]
# 1. the stairs
S['stairs'] = [st for st in S['stairs'] if not (st['part'] == 'nb1' and st.get('r') and -71.5 < st['r'][0] < -64 and -132 < st['r'][1] < -123)]
# (as the Level 00 and 01 sheets draw it: three flights round a well in the west half of the core, the lobby in its east half -
#  up west along the north side from the lobby, a landing in the north-west corner, down the west side, a landing in the south-west
#  corner, back east along the south side to arrive in the lobby: 20 risers of 0.2075 m, 7 + 6 + 7. The flights from B1 stand under
#  these, the same, and reach Level 00 at the same place; Level B1's core takes in the strip under the south-west landing and the
#  south flight, so that they do not run into its south wall)
def core(yb):
    h1, h2 = round(yb + 1.4525, 4), round(yb + 2.6975, 4)
    return [{'part': 'nb1', 'type': 'straight', 'r': [-68.8, -129.0, -67.0, -127.25], 'side': 'E', 'y0': yb, 'y1': h1},
            {'part': 'nb1', 'type': 'flat', 'r': [-70.4, -129.0, -68.8, -127.25], 'y0': round(h1 - 0.3, 4), 'y1': h1},
            {'part': 'nb1', 'type': 'straight', 'r': [-70.4, -127.25, -68.8, -125.6], 'side': 'N', 'y0': h1, 'y1': h2},
            {'part': 'nb1', 'type': 'flat', 'r': [-70.4, -125.6, -68.8, -124.1], 'y0': round(h2 - 0.3, 4), 'y1': h2},
            {'part': 'nb1', 'type': 'straight', 'r': [-68.8, -125.6, -67.0, -124.1], 'side': 'W', 'y0': h2, 'y1': round(yb + 4.15, 4)}]
for yb in (-4.15, 0.0): S['stairs'] += core(yb)
def cut(rects, h):   # rectangles minus a rectangle
    out = []
    for f in rects:
        if f[2] <= h[0] or f[0] >= h[2] or f[3] <= h[1] or f[1] >= h[3]: out.append(f); continue
        if f[1] < h[1]: out.append([f[0], f[1], f[2], h[1]] + f[4:])
        if f[3] > h[3]: out.append([f[0], h[3], f[2], f[3]] + f[4:])
        z0, z1 = max(f[1], h[1]), min(f[3], h[3])
        if f[0] < h[0]: out.append([f[0], z0, h[0], z1] + f[4:])
        if f[2] > h[2]: out.append([h[2], z0, f[2], z1] + f[4:])
    return [q for q in out if q[2] - q[0] > 0.01 and q[3] - q[1] > 0.01]
def inside(w, b): return min(w[0], w[2]) >= b[0] and max(w[0], w[2]) <= b[2] and min(w[1], w[3]) >= b[1] and max(w[1], w[3]) <= b[3]
# (the lines the sheets draw inside the stair - its treads, the well's edge - had been read as walls; and Level B1's own core
#  interior walls round its Stage 4 flights stood across these: inside the flights' footprint, nothing but the stair)
FOOT = {0.0: [-70.38, -128.98, -67.0, -124.12], 4.15: [-70.38, -128.98, -67.0, -124.12], -4.15: [-70.9, -131.15, -66.95, -124.15]}
nf = 0
for L in part['levels']:
    for yv, fb in FOOT.items():
        if abs(L['y'] - yv) > 0.01: continue
        for k in ('walls', 'glass'):
            n0 = len(L[k]); L[k] = [w for w in L[k] if not inside(w, fb)]; nf += n0 - len(L[k])
print('pieces inside the flights removed', nf)
WELL = [-70.4, -127.25, -67.0, -124.1]   # (the well, the west flight, the south-west landing and the south flight: open on 00 and 01)
for L in part['levels']:
    if abs(L['y']) < 0.01 or abs(L['y'] - 4.15) < 0.01: L['floor'] = cut(L['floor'], WELL)
    if abs(L['y'] + 4.15) < 0.01:
        L['walls'] = cut(L['walls'], [-70.95, -125.8, -67.0, -125.2])   # (its old south wall, where the flights now pass over)
        L['walls'] += [[-71.2, -125.6, -70.95, -123.85, 1, 'core'], [-70.95, -124.1, -67.0, -123.85, 1, 'core'], [-67.25, -125.6, -67.0, -124.1, 1, 'core']]
        L['floor'].append([-70.95, -125.6, -67.25, -124.1])
n2 = n3 = 0
for L in part['levels']:
    # 2. the walls and glass added round the old stair
    keep = []
    for w in L['walls']:
        tag = w[5] if len(w) > 5 else ''
        if tag == 'corr' and -72 < w[0] < -64.8 and -132 < w[1] < -128.9: n2 += 1; continue
        keep.append(w)
    L['walls'] = keep
    keep = []
    for g in L['glass']:
        tag = g[5] if len(g) > 5 else ''
        if tag == 'env' and -73 < g[0] < -71.3 and -130 < g[1] < -124: n2 += 1; continue
        keep.append(g)
    L['glass'] = keep
    # 3. the lobby's upper doorway to the corridor (Level 00)
    if abs(L['y']) < 0.01:
        keep = []
        for w in L['walls']:
            if -65.4 < w[0] < -64.1 and -65.4 < w[2] < -64.1 and w[1] >= -129.0 and w[3] <= -127.35: n3 += 1; continue
            keep.append(w)
        L['walls'] = keep
        if not any(abs(d[0] + 64.75) < 0.3 and abs(d[1] + 128.9) < 0.3 for d in L['doors']):
            L['doors'].append([-64.75, -128.9, -64.45, -127.4])
# 4. the core's north and west walls as the Level 00 and 01 sheets draw them (they had been lost under the old stairwell)
for L in part['levels']:
    if not any(abs(L['y'] - v) < 0.01 for v in (0.0, 4.15)): continue   # (Level B1 keeps its own Stage 4 core walls)
    for r in ([-70.7, -129.4, -64.95, -129.1, 1], [-70.7, -129.1, -70.4, -124.3, 1]):
        if not any(abs(w[0] - r[0]) < 0.05 and abs(w[1] - r[1]) < 0.05 and abs(w[2] - r[2]) < 0.05 for w in L['walls']): L['walls'].append(r + ['corr'])
print('walls/glass removed', n2, 'doorway pieces', n3)
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
