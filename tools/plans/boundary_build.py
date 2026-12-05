# The playable boundary of the Portora grounds (v169): a line on the school side of Lough Shore Road (A46) from the north edge of the
#  map to the Portora Gates, east of the drive mouth along the bottom of the Lower Car Park to the river, and across north of Portora
#  Castle (just beyond Castle Lane's turning loop and the gardens of the houses by the lock) to the river. The river and the lough
#  themselves are kept by js/app.js (no wading in). Writes replica/data/boundary.js: segments [x0, z0, x1, z1, kind], kind:
#  'wall' rubble wall + railings, 'mesh' green weld-mesh fence, 'hedge', 'post' post-and-wire, 'lock' a lockdown barrier where a
#  drive, lane or path crosses the line (THE GLITCH's firewall in the game).
import json, math, base64, numpy as np, re, sys
ROOT = '/home/claude/mrbutlersctf/'
src = open(ROOT + 'replica/data/fine.js').read(); a0 = src.index('{', src.index('BC.FINE')); FN = json.JSONDecoder().raw_decode(src[a0:])[0]
rb = base64.b64decode(FN['rle']); FC = np.zeros(FN['w'] * FN['h'], np.uint8); p0 = 0
for i in range(0, len(rb), 2): FC[p0:p0 + rb[i + 1]] = rb[i]; p0 += rb[i + 1]
FC = FC.reshape(FN['h'], FN['w'])
def fine(x, z):
    i = int(math.floor((x - FN['x0']) / 0.5)); j = int(math.floor((z - FN['z0']) / 0.5))
    return int(FC[j, i]) if 0 <= i < FN['w'] and 0 <= j < FN['h'] else 255
R = json.load(open('/tmp/wa/bnd/roads.json'))
A46, LANE, TOW = R['a46'], R['lane'], R['tow'] or []
def segdist(x, z, P):
    best = 1e9
    for a, b in zip(P, P[1:]):
        dx, dz = b[0] - a[0], b[1] - a[1]; l2 = dx * dx + dz * dz or 1; t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2))
        best = min(best, math.hypot(x - a[0] - dx * t, z - a[1] - dz * t))
    return best
# 1. the A46 offset line, school (east) side, 5.2 m from the centreline (the carriageway 3.7 m, a verge, then the boundary)
OFF = 5.2
pts = []
for i in range(len(A46)):
    a = A46[max(0, i - 1)]; b = A46[min(len(A46) - 1, i + 1)]; dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz)
    pts.append([A46[i][0] + dz / l * OFF, A46[i][1] - dx / l * OFF])
# resample to 1 m, keep z between the north line and the gates
res = []
for a, b in zip(pts, pts[1:]):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(math.ceil(L)))
    for k in range(n): res.append([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n])
ZN = -683.0
west = [p for p in res if p[1] >= ZN - 0.5]
# end at the drive mouth's south-east corner (where the south line starts)
END = (-19.35, 226.3)
k_end = min(range(len(west)), key=lambda i: math.hypot(west[i][0] - END[0], west[i][1] - END[1]))
west = west[:k_end + 1]
# start exactly on the north line
w0 = west[0]
south = [[-19.35, 226.3], [-5.0, 213.0], [5.0, 207.0], [20.0, 201.0], [40.0, 189.0], [60.0, 178.0], [80.0, 166.0], [92.0, 160.0], [110.0, 152.0], [135.0, 150.0], [152.0, 150.0]]
north = [[75.0, -664.0], [66.0, -664.0], [30.0, -664.0], [28.0, -683.0], [0.0, -683.0], [w0[0], ZN]]   # from the river westwards to the road
line = north + west[1:] + south[1:]
# 2. split into 1 m pieces and classify each piece
def kind_at(x, z, s):
    c = fine(x, z)
    if c in (3, 4, 7, 8): return 'lock'
    if segdist(x, z, LANE) < 2.3 + 0.8: return 'lock'
    if TOW and segdist(x, z, TOW) < 1.15 + 0.6: return 'lock'
    return None
pieces = []
for a, b in zip(line, line[1:]):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(math.ceil(L)))
    for k in range(n):
        x0, z0 = a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n; x1, z1 = a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n
        pieces.append([x0, z0, x1, z1, kind_at((x0 + x1) / 2, (z0 + z1) / 2, None)])
# widen each lock run by 1 m both sides (a barrier closes the whole width of the drive, kerb to kerb)
lk = [p[4] == 'lock' for p in pieces]
for i in range(len(pieces)):
    if not lk[i] and ((i > 0 and lk[i - 1]) or (i + 1 < len(lk) and lk[i + 1])): pieces[i][4] = 'lock'
# 3. the fence kinds elsewhere: along the road by the gates the rubble wall with railings (Street View: from the gate screen's
#    end pier north-west along the road), by the playing fields green weld mesh, through the woods north of the castle post-and-wire,
#    elsewhere along the road a hedge
def fence_kind(x, z):
    if z > 150 and z < 232 and x < -10: return 'wall'                 # Lough Shore Road by the Portora Gates
    if z <= -682: return 'post'                                        # the north line through the woods and fields
    if z < -660 and x > 0: return 'post'
    if x > -20 and z > 140: return 'hedge'                             # along the bottom of the Lower Car Park
    if z < -380: return 'mesh'                                         # the Eisenhower fields' side of the road
    return 'hedge'
for p in pieces:
    if p[4] is None: p[4] = fence_kind((p[0] + p[2]) / 2, (p[1] + p[3]) / 2)
# merge runs of the same kind on the same straight-ish run
segs = []
for p in pieces:
    if segs and segs[-1][4] == p[4] and abs(segs[-1][2] - p[0]) < 1e-6 and abs(segs[-1][3] - p[1]) < 1e-6:
        q = segs[-1]; d1 = (q[2] - q[0], q[3] - q[1]); d2 = (p[2] - p[0], p[3] - p[1])
        l1 = math.hypot(*d1); l2 = math.hypot(*d2); cosang = (d1[0] * d2[0] + d1[1] * d2[1]) / (l1 * l2)
        if cosang > 0.9995 and l1 < 24: q[2], q[3] = p[2], p[3]; continue
    segs.append(list(p))
segs = [[round(v, 2) for v in s[:4]] + [s[4]] for s in segs]
# the sluice deck across the Erne (js/estate.js, A (81.5, -597.6) to B (146.2, -605.0), 4.6 m wide): barred 3 m out from the lock wall
segs.append([84.21, -600.52, 84.79, -595.36, 'lock'])
cnt = {}
for s in segs: cnt[s[4]] = cnt.get(s[4], 0) + math.hypot(s[2] - s[0], s[3] - s[1])
print({k: round(v) for k, v in cnt.items()}, len(segs))
locks = []; cur = None
for s in segs:
    if s[4] == 'lock':
        if cur and abs(cur[-1][2] - s[0]) < 0.01 and abs(cur[-1][3] - s[1]) < 0.01: cur.append(s)
        else: cur = [s]; locks.append(cur)
    else: cur = None
for L in locks: print('lock', L[0][:2], L[-1][2:4], round(sum(math.hypot(s[2] - s[0], s[3] - s[1]) for s in L), 1))
open(ROOT + 'replica/data/boundary.js', 'w').write('/* The playable boundary round the Portora grounds (tools/plans/boundary_build.py): [x0, z0, x1, z1, kind] */\n(function (BC) { BC.BOUNDARY = ' + json.dumps(segs, separators=(',', ':')) + '; })(window.BC = window.BC || {});\n')
