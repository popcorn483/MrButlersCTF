# Room audit follow-ups, Dec 2026 (v164). Each room flooded as a body walks it, doors shut; where the flood left a room other than
# through a door or a drawn opening, the gap against the sheet:
#  - Level 00, the Maths Classroom (LB1_139): its north wall stopped 0.6 m short of the east wall - a gap into the atrium at the
#    room's north-east corner (the sheet's hatched wall runs into the corner). Built to the corner
#  - Level 01, Computer Graphics (L01_013): beside its opening to the corridor the sheet draws a 1 m panel of wall (in outline, not
#    cross-hatched like the rest) - it had not been built, so the opening stood 2.1 m wide instead of 0.93 m. Built
#  (and below: the doors and walls of four more gaps the flood found)
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
PART = {p['id']: p for p in S['parts']}
def lev(part, y): return [L for L in PART[part]['levels'] if abs(L['y'] - y) < 0.01][0]
def add_wall(part, y, r): lev(part, y)['walls'].append(list(r) + [0]); print('wall +', part, y, r)
add_wall('nb0', 0.0, [25.7, -107.29, 26.6, -107.036])
add_wall('nb1', 4.15, [-25.07, -121.06, -24.05, -120.8])
def add_door(part, y, r): lev(part, y)['doors'].append(list(r)); lev(part, y).setdefault('lintels', []).append(list(r)); print('door +', part, y, r)   # (with the wall over its head)
#  - Level 00, the sound lobby between the stage's stair and the corridor (beside the Desk Store): a door at each end and its east
#    wall, as drawn - none had been built, so the stage stood open to the corridor through it
add_door('nb0', 0.0, [-59.1, -62.36, -58.15, -62.22]); add_door('nb0', 0.0, [-59.1, -61.02, -58.15, -60.88])
add_wall('nb0', 0.0, [-58.2, -62.3, -58.1, -60.95])
#  - Level 00, the Male WC off the Music corridor: its west wall (drawn in outline, x 20.8-21.0) had not been built for 1.5 m
add_wall('nb0', 0.0, [20.777, -58.65, 20.96, -57.1])
#  - Level 01, the cloaks cupboard by Home Economics: 0.8 m of its east wall (hatched on the sheet) missing
add_wall('nb1', 4.15, [-45.73, -123.24, -45.466, -122.43])
#  - Level 01, the double doors (drawn dashed, held open) between the corridor and the WC lobby south of the stair: hung
add_door('nb0', 4.15, [16.32, -107.42, 18.1, -107.22])
#  - doors the build had to leave out for want of a wall over their heads (their jambs on one side only - a wall end, glazing):
#    the wall over each, as over every other door (the WC lobby's doors by the east entrance, the Planning room's, two in the
#    science wing, one by the Level 00 south-west corner)
def add_lintel(part, y, r):
    L = lev(part, y); L.setdefault('lintels', [])
    if not any(abs(l[0] - r[0]) < 0.01 and abs(l[1] - r[1]) < 0.01 for l in L['lintels']): L['lintels'].append(list(r)); print('lintel +', part, y, r)
#  (the Planning room's door had been read 0.2 m off its wall's line - set in the wall, beside its jamb)
Lp = lev('nb1', 0.0); dp = [d for d in Lp['doors'] if abs(d[0] - 4.33) < 0.01 and abs(d[1] + 124.12) < 0.01]
if dp: dp[0][:4] = [4.33, -124.409, 5.232, -124.104]; print('door moved', dp[0])
for part, r in (('nb0', [18.15, -36.75, 18.42, -35.55]), ('nb1', [4.33, -124.409, 5.232, -124.104]), ('nb1', [-66.35, -107.12, -65.15, -106.85]), ('nb1', [-64.75, -128.9, -64.45, -127.4])):
    add_lintel(part, 0.0, r)
#  - Staircore 6, Level B1: the curved stair from the floors above is carried down to B1 (kept so that it joins up), but its foot
#    came down against the B1 Circulation's west wall, its first leg walled from the room by its balustrade - B1 could not reach it.
#    Its first two treads stand open to the Circulation beside them (the balustrade starts above them), so B1 walks onto the stair
st6 = [st for st in S['stairs'] if st['type'] == 'ucurve' and st['part'] == 'nb1' and abs(st['y0'] + 4.15) < 0.01][0]; st6['openFoot'] = 2; print('Staircore 6 B1: foot open')
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
