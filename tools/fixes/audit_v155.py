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
#  - Steele Hall, lower floor: a 1.9 m gap in its west wall near the south-west corner
#    (withdrawn: that 'gap' is Steele Hall's lower entrance from its ramp - a 2 m door stands in it - so it stays open, as drawn)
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
def cut_x(part, y, x0, x1, z0, z1):   # take out every wall piece inside x0..x1 that crosses z0..z1 (what lies beyond x0, x1 is kept)
    L = lev(part, y); out = []; n = 0
    for w in L['walls']:
        if w[2] > x0 and w[0] < x1 and w[3] > z0 and w[1] < z1:
            n += 1
            if w[0] < x0 - 0.01: out.append([w[0], w[1], x0, w[3]] + w[4:])
            if w[2] > x1 + 0.01: out.append([x1, w[1], w[2], w[3]] + w[4:])
        else: out.append(w)
    L['walls'] = out; print('cut', part, y, [x0, z0, x1, z1], n, 'pieces')
#  - Level 01, the double doors between the lobby west of the stair and the corridor south of it (x 16.2..18.0, z -68.9): the lines
#    the sheet draws for the door leaves and the threshold had been built as a thin wall right across the doorway - taken out,
#    the doorway open between its jambs as drawn (reported in the game at 17.30, 4.15, -69.61)
cut_x('nb0', 4.15, 16.205, 17.983, -69.0, -68.6)
#  - the same fault elsewhere (every storey scanned for a line one strip thick spanning 0.7-2.6 m between two wall ends):
#    B1, the 'WALL OPENING' the sheet labels between the corridor and the stores north of the sports hall - open, as labelled
cut_x('nb0', -4.15, -75.489, -73.609, -113.3, -113.2)
#    Portora House lower ground floor: two old doorways in the wall south of the corridor (x -10.9..-10.2 and -1.2..-0.4) the sheet
#    hatches as blocked up - built full thickness, not as the hairlines across them; and the three tread lines of the old stair under
#    the hatched infill east of them, which stood as thin walls on the floor - taken out
add_wall('ph', 0.0, [-10.924, -20.228, -10.162, -19.314]); add_wall('ph', 0.0, [-1.17, -20.228, -0.408, -19.314])
cut_x('ph', 0.0, 16.45, 17.25, -24.235, -23.28)
def add_floor(part, y, r): lev(part, y)['floor'].append(list(r)); print('floor +', part, y, r)
#  - Level 01, the art department's corridor (between the 2D Classroom's stores and the Special Materials Store): 7 m of it had no floor
#    drawn, so the roof of the storey below showed through 35 cm proud - a step up and down along the corridor. Its floor, as drawn
add_floor('nb1', 4.15, [-10.45, -120.85, -2.95, -118.62])
def drop_rect(part, y, key, r):
    L = lev(part, y); m = [w for w in L[key] if all(abs(a - b) < 0.01 for a, b in zip(w[:4], r))]
    assert len(m) == 1, (part, y, key, r, len(m)); L[key].remove(m[0]); print(key, '-', part, y, r)
def cut_rects(part, y, key, x0, x1, z0, z1):   # take x0..x1 out of every rect of L[key] crossing z0..z1
    L = lev(part, y); out = []; n = 0
    for w in L[key]:
        if w[2] > x0 and w[0] < x1 and w[3] > z0 and w[1] < z1:
            n += 1
            if w[0] < x0 - 0.01: out.append([w[0], w[1], x0, w[3]] + w[4:])
            if w[2] > x1 + 0.01: out.append([x1, w[1], w[2], w[3]] + w[4:])
        else: out.append(w)
    L[key] = out; print('cut', key, part, y, [x0, z0, x1, z1], n)
#  - floor ridges: scraps of the storey below's roof standing 35 cm proud of the floor above, inside its rooms (every storey flooded
#    from its rooms' tags; these were the walkable ones): the Home Economics Classroom's and Resource Room's (Level 01)
drop_rect('nb1', 0.0, 'roof', [-48.289, -129.561, -47.689, -128.761])
cut_rects('nb1', 4.15, 'roof', -54.2, -50.3, -111.32, -111.1)
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
