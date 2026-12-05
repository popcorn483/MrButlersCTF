# Room-by-room audit against the plans, Dec 2026 (v155+). Run after stairs_v155.py on replica/data/school.js.
#  - Level 00, the toilets by the Dining Room: the line between the Male and the Female WC is the cubicles' back panels and the duct
#    between them (a double line on the sheet), not glazing - built as wall
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
PART = {p['id']: p for p in S['parts']}
def lev(part, y): return [L for L in PART[part]['levels'] if abs(L['y'] - y) < 0.01][0]
def glass_to_wall(part, y, r):
    L = lev(part, y); m = [g for g in L['glass'] if all(abs(a - b) < 0.01 for a, b in zip(g[:4], r))]
    assert len(m) == 1, (part, y, r, len(m)); L['glass'].remove(m[0]); L['walls'].append(m[0][:4] + [0]); print('glass -> wall', part, y, r)
glass_to_wall('nb0', 0.0, [-55.27, -72.288, -46.126, -71.933])
def find_wall(part, y, r):
    L = lev(part, y); m = [w for w in L['walls'] if all(abs(a - b) < 0.01 for a, b in zip(w[:4], r))]
    assert len(m) == 1, (part, y, r, len(m)); return L, m[0]
def add_wall(part, y, r): lev(part, y)['walls'].append(list(r) + [0]); print('wall +', part, y, r)
def set_wall(part, y, r, new):
    L, w = find_wall(part, y, r); w[:4] = new; print('wall', part, y, r, '->', new)
#  - the two stores between the WC lobbies and the corridor east of them (by the Dining Room): their side walls had been read as
#    doorways - both stores stood open from the toilets to the corridor. Closed as drawn, each store's own door kept where the sheet
#    has it: from the WC lobby, at the west end of its lobby-side wall
add_wall('nb0', 0.0, [-46.126, -75.45, -45.872, -74.3]); add_wall('nb0', 0.0, [-42.367, -75.45, -42.113, -74.0])
set_wall('nb0', 0.0, [-46.126, -73.965, -42.113, -73.711], [-45.21, -73.965, -42.113, -73.711])
add_wall('nb0', 0.0, [-46.126, -70.03, -45.872, -68.75]); add_wall('nb0', 0.0, [-42.367, -70.256, -42.113, -68.75])
set_wall('nb0', 0.0, [-46.279, -70.51, -42.367, -70.256], [-45.27, -70.51, -42.367, -70.256])
set_wall('nb0', 0.0, [-45.75, -70.25, -42.5, -70.206], [-45.27, -70.25, -42.5, -70.206])
def add_glass(part, y, r): lev(part, y)['glass'].append(list(r) + [1]); print('glass +', part, y, r)
#  - Steele Hall, lower floor: its west wall had a 1.9 m gap near the south-west corner (open to the outside) - the wall and its
#    window built as the sheet draws them
add_wall('sh', 0.0, [-60.548, -34.7, -59.939, -33.12]); add_glass('sh', 0.0, [-60.548, -33.12, -59.939, -32.76])
#  - Portora House, first floor: the wall between the rooms west of the central stair and its stairwell (drawn as hairline pieces that
#    the build's sliver filter took out) - built full thickness from the landing's opening to the stair's foot, as drawn
add_wall('ph', 7.58, [-8.18, -17.67, -7.93, -15.25])
#  - Portora House, lower ground floor: two gaps the sheet draws as solid wall - in the wall south of the General Office (with the
#    old doorway beside it hatched as blocked up, so closed too) and beside the curved alcove by the central stair
add_wall('ph', 0.0, [-15.9, -20.2, -15.27, -19.3]); add_wall('ph', 0.0, [-15.038, -20.076, -14.276, -19.364])
add_wall('ph', 0.0, [-8.231, -17.65, -7.926, -16.703])
#  - the science wing, Level 00: the double doorway between the Fitness Room and the room north of it stood open to the ceiling -
#    the wall over it built (the doors stay; the build leaves the doorway under its head)
add_wall('nb1', 0.0, [-69.268, -95.91, -67.113, -95.555])
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
