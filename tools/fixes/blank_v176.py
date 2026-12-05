# v176: walls and panes standing where the sheets draw nothing at all (the wall check's "phantoms" on blank paper, checked on the
#  sheets one by one - tools/fixes/blank_v176.json lists them): most are pieces of the envelope pass (tools/vec/envelope.py) glazing
#  a floor's edge in the open - in mid-room, across a doorway on Level 01 by the hall, outside the east facade - and a few raster
#  crumbs; and, in the Level 00 and 01 classrooms along the corridors, the deep storage units the sheets draw along the walls (white
#  strips on little feet) read as full-height walls standing a few centimetres off the real wall. Taken out. The external Bin Store on Level B1 (-83.7, -102.4) had been closed in a glass box: it is a walled yard.
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
PART = {p['id']: p for p in S['parts']}
BL = json.load(open('/home/claude/mrbutlersctf/tools/fixes/blank_v176.json'))
def inside(r, b, m=0.06): return r[0] >= b[0] - m and r[2] <= b[2] + m and r[1] >= b[1] - m and r[3] <= b[3] + m
n = 0
for pid, y, b, wl in BL:
    L = [L for L in PART[pid]['levels'] if abs(L['y'] - y) < 0.01][0]
    if pid == 'nb0' and abs(y + 4.15) < 0.01 and abs(wl[0] + 83.69) < 0.5:   # (the Bin Store: its glass becomes wall)
        g = [x for x in L['glass'] if inside(x, b)]; L['glass'] = [x for x in L['glass'] if not inside(x, b)]
        for x in g: L['walls'].append(x[:4] + [0])
        print('bin store: panes to walls', len(g)); continue
    for key in ('walls', 'glass'):
        k0 = len(L[key]); L[key] = [x for x in L[key] if not inside(x, b)]; n += k0 - len(L[key])
print('pieces on blank paper taken out:', n)
# (Level 01 (-39.5, -36.5), the ICT room by the hall: a hole in its floor between the two rows of desks - the reading missed the slab -
#  had been boxed in with glass. The slab laid)
L1 = [L for L in PART['nb0']['levels'] if abs(L['y'] - 4.15) < 0.01][0]; L1['floor'].append([-40.894, -37.49, -38.1, -34.544]); L1['glass'].append([-40.894, -35.0, -38.1, -34.85, 0]); print('floor + L01 hole, and its stretch of the window wall')
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
