# v170: doors the sheets draw as one leaf (or a pair) with a fixed panel beside them, read as one wide opening - so the game hung a
#  pair of leaves across door and panel together (the user's "surely these are single doors", Level 01 at (16.98, -99.04)). Every
#  door 1.7 m or wider was checked against its sheet (tools/plans: plans/out/*.jpg):
#   - a glazed side panel (a framed pane beside the leaf): the door cut back to the leaf, the panel glazed
#   - a nib of hatched wall beside the leaf: the door cut back, the nib built
#   - "doors" where the sheet has none (a dining room floor, a corridor, an alcove, the back of a cupboard, a solid wall): taken out
#     and, where the sheet's wall runs on through, the wall built
#   - two internal windows of the B1 PE Office read as doors: glazed
#   - a store's bi-fold doors read as wall (the leaves' strokes), its back wall read as a door into the room behind: put right
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
PART = {p['id']: p for p in S['parts']}
def lev(part, y): return [L for L in PART[part]['levels'] if abs(L['y'] - y) < 0.01][0]
def near(a, b, t=0.02): return all(abs(a[k] - b[k]) < t for k in range(4))
def face(L, r):   # (the face code of the walls the new piece meets)
    for w in L['walls']:
        if len(w) > 4 and isinstance(w[4], int) and w[0] <= r[2] + 0.05 and r[0] <= w[2] + 0.05 and w[1] <= r[3] + 0.05 and r[1] <= w[3] + 0.05: return w[4]
    return 0
def door_to(part, y, old, new, walls=(), glass=()):
    L = lev(part, y); n0 = len(L['doors']); L['doors'] = [d for d in L['doors'] if not near(d, old)]
    assert n0 - len(L['doors']) >= 1, ('door not found', part, y, old)
    if new: L['doors'].append(list(new))
    for w in walls: L['walls'].append(list(w) + [face(L, w)])
    for g in glass:   # (a pane down the middle of the wall's thickness)
        if g[2] - g[0] >= g[3] - g[1]: c = (g[1] + g[3]) / 2; L['glass'].append([g[0], round(c - 0.04, 3), g[2], round(c + 0.04, 3), 0])
        else: c = (g[0] + g[2]) / 2; L['glass'].append([round(c - 0.04, 3), g[1], round(c + 0.04, 3), g[3], 0])
    print('door', part, y, old, '->', new, len(walls), 'wall', len(glass), 'glass')
def zdoor(part, y, d, segs):   # segs along the door's length: ('d'|'w'|'g', from, to)
    alx = (d[2] - d[0]) >= (d[3] - d[1]); new = None; W = []; G = []
    for k, a, b in segs:
        r = [a, d[1], b, d[3]] if alx else [d[0], a, d[2], b]
        if k == 'd': new = r
        elif k == 'w': W.append(r)
        else: G.append(r)
    door_to(part, y, d, new, W, G)
# -- a glazed side panel beside a single leaf
zdoor('nb0', 4.15, [18.136, -100.703, 18.44, -98.62], [('g', -100.703, -99.65), ('d', -99.65, -98.62)])      # Level 01 (16.98, -99.04): the user's
zdoor('nb0', 0.0, [15.9, -49.09, 16.205, -46.821], [('w', -49.09, -48.86), ('d', -48.86, -47.87), ('g', -47.87, -46.821)])
zdoor('nb0', 0.0, [-77.741, -50.817, -75.624, -50.529], [('g', -77.741, -76.58), ('d', -76.58, -75.624)])
zdoor('nb0', 0.0, [-77.826, -72.593, -75.54, -72.305], [('g', -77.826, -76.58), ('d', -76.58, -75.54)])
zdoor('nb1', 0.0, [-9.178, -124.443, -7.197, -124.155], [('d', -9.178, -8.19), ('g', -8.19, -7.197)])
# -- a nib of wall beside the leaf (or leaves)
zdoor('nb0', 0.0, [7.857, -53.323, 9.923, -53.035], [('w', 7.857, 8.87), ('d', 8.87, 9.923)])
zdoor('nb0', 0.0, [-59.114, -64.973, -57.082, -64.685], [('w', -59.114, -58.8), ('d', -58.8, -57.082)])
zdoor('nb0', 0.0, [-42.35, -78.875, -42.096, -76.335], [('d', -78.875, -76.94), ('w', -76.94, -76.335)])
zdoor('nb1', 0.0, [-44.348, -129.083, -44.061, -127.203], [('w', -129.083, -128.19), ('d', -128.19, -127.203)])
zdoor('nb1', 0.0, [17.577, -124.714, 17.865, -122.123], [('w', -124.714, -124.03), ('d', -124.03, -122.123)])
zdoor('nb1', 4.15, [-58.691, -129.218, -58.403, -127.254], [('w', -129.218, -128.34), ('d', -128.34, -127.254)])
zdoor('nb1', 4.15, [-38.76, -129.167, -38.473, -127.085], [('w', -129.167, -128.32), ('d', -128.32, -127.38), ('w', -127.38, -127.085)])
zdoor('nb1', 4.15, [-29.108, -112.522, -28.821, -110.473], [('d', -112.522, -111.38), ('w', -111.38, -110.473)])
# -- the B1 PE Office's two internal windows
door_to('nb0', -4.15, [-50.19, -116.671, -48.209, -116.569], None, glass=[[-50.19, -116.671, -48.209, -116.569]])
door_to('nb0', -4.15, [-50.444, -113.555, -48.463, -113.081], None, glass=[[-50.444, -113.555, -48.463, -113.081]])
# -- no door on the sheet
door_to('nb0', 0.0, [-57.692, -81.009, -54.187, -80.62], None)                                   # the dining room floor
door_to('nb0', 0.0, [14.139, -79.858, 15.9, -79.417], None)                                      # an alcove (the room's door is the one beside it)
door_to('nb0', 0.0, [-57.082, -67.75, -56.693, -64.939], None)                                   # the corridor (a leaf of the pair beside it)
door_to('nb1', 4.15, [-67.191, -120.87, -66.565, -118.906], None)                                # the corridor's open end
door_to('nb1', 0.0, [-69.308, -95.623, -67.073, -95.555], None, walls=[[-69.308, -95.707, -67.073, -95.555]])   # a solid wall
L = lev('nb1', 0.0); L['lintels'] = [l for l in L.get('lintels', []) if not near(l, [-69.308, -95.623, -67.073, -95.555])]
door_to('nb1', 0.0, [-44.094, -123.004, -43.654, -121.006], None, walls=[[-44.34, -123.04, -44.12, -120.95]])   # beside the wall that runs on
# -- Level 01 store (-52.1, -118.6): its bi-fold doors open onto the corridor; its back wall closes it from the room behind
L = lev('nb1', 4.15)
door_to('nb1', 4.15, [-53.069, -118.279, -51.173, -117.991], None, walls=[[-53.09, -118.28, -51.15, -118.06]])
L['lintels'] = [l for l in L['lintels'] if not near(l, [-53.069, -118.618, -51.173, -118.008])]
A, B = -52.69, -51.52; keep = []
for w in L['walls']:
    if w[1] >= -119.2 and w[3] <= -118.6 and w[0] < B and w[2] > A:
        if w[3] <= -118.871: continue                                       # (the leaves' strokes)
        if w[0] < A: keep.append([w[0], w[1], A, w[3]] + w[4:])
        if w[2] > B: keep.append([B, w[1], w[2], w[3]] + w[4:])
    else: keep.append(w)
L['walls'] = keep; L['doors'].append([A, -118.872, B, -118.629]); L['lintels'].append([A, -118.872, B, -118.629])
# -- the same door twice
n = 0
for p in S['parts']:
    for Lv in p['levels']:
        out = []
        for d in Lv['doors']:
            if any(near(d, e, 0.005) for e in out): n += 1; continue
            out.append(d)
        Lv['doors'] = out
print('doors listed twice:', n)
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
