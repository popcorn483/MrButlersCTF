# v169: footpaths the user asked for - from the Main Car Park's footway across the lawn to the paved area east of the school, and on
#  from it to the east door of the stair lobby (Level 00 door at x 24.1-24.35, z -61.49..-59.56). Edits replica/data/fine.js
#  (class 4, tarmac footpath); idempotent. The trees standing in them (data/site.js) are taken out.
import json, base64, numpy as np
REP = '/home/claude/mrbutlersctf/replica/data/'
s = open(REP + 'fine.js').read(); i = s.index('{', s.index('BC.FINE')); FN, end = json.JSONDecoder().raw_decode(s[i:])
rb = base64.b64decode(FN['rle']); fc = np.zeros(FN['w'] * FN['h'], np.uint8); p = 0
for k in range(0, len(rb), 2): fc[p:p + rb[k + 1]] = rb[k]; p += rb[k + 1]
F = fc.reshape(FN['h'], FN['w']); RES = FN['res']
RECTS = [(24.3, -61.4, 28.2, -59.6), (34.8, -57.2, 43.0, -55.2)]   # (door to the paved strip; paved area to the car park footway)
n = 0
for x0, z0, x1, z1 in RECTS:
    for jj in range(int((z0 - FN['z0']) / RES), int((z1 - FN['z0']) / RES)):
        for ii in range(int((x0 - FN['x0']) / RES), int((x1 - FN['x0']) / RES)):
            if F[jj, ii] in (0, 1, 2): F[jj, ii] = 4; n += 1
print('path cells', n)
flat = F.ravel(); runs = []; cur = int(flat[0]); cnt = 0
for v in flat:
    v = int(v)
    if v == cur and cnt < 255: cnt += 1
    else: runs += [cur, cnt]; cur = v; cnt = 1
runs += [cur, cnt]
FN['rle'] = base64.b64encode(bytes(runs)).decode()
open(REP + 'fine.js', 'w').write(s[:i] + json.dumps(FN) + s[i + end:])
g = open(REP + 'site.js').read(); k = g.index('BC.GROUNDS = ') + 13; GR, gend = json.JSONDecoder().raw_decode(g[k:])
nT = len(GR['trees']); GR['trees'] = [t for t in GR['trees'] if not any(x0 - 1 < t[0] < x1 + 1 and z0 - 1 < t[1] < z1 + 1 for x0, z0, x1, z1 in RECTS)]
if nT != len(GR['trees']): open(REP + 'site.js', 'w').write(g[:k] + json.dumps(GR, separators=(',', ':')) + g[k + gend:]); print('trees out', nT - len(GR['trees']))
