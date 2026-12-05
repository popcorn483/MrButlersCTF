# v169: spots the user reported walking round (5 Dec 2026)
#  - Level B1 (-64.25, -115.02), the double door into the Sports Hall's south corridor: read as two narrow doors with a 0.6 m sliver of
#    wall between them (the sheet's meeting stiles) and no wall over them - one double door, its head built
#  - Level 01 (20.22, -60.90), the double doors between the corridor and the east stair's lobby: taken out at the user's request (the
#    lobby opens straight off the corridor; the wall over the opening stays)
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
PART = {p['id']: p for p in S['parts']}
def lev(part, y): return [L for L in PART[part]['levels'] if abs(L['y'] - y) < 0.01][0]
def near(a, b, t=0.02): return all(abs(a[k] - b[k]) < t for k in range(4))
def drop(part, y, key, r):
    L = lev(part, y); n0 = len(L[key]); L[key] = [w for w in L[key] if not near(w, r)]; print(key, '-', part, y, r, n0 - len(L[key]))
def add_door(part, y, r): L = lev(part, y); L['doors'].append(list(r)); L.setdefault('lintels', []).append(list(r)); print('door +', part, y, r)
def add_lintel(part, y, r):
    L = lev(part, y); L.setdefault('lintels', [])
    if not any(near(l, r) for l in L['lintels']): L['lintels'].append(list(r)); print('lintel +', part, y, r)
drop('nb0', -4.15, 'walls', [-64.406, -113.335, -63.806, -113.284]); drop('nb0', -4.15, 'walls', [-64.406, -113.284, -63.806, -113.233])
drop('nb0', -4.15, 'doors', [-65.079, -113.505, -64.406, -113.105]); drop('nb0', -4.15, 'doors', [-63.806, -113.505, -63.133, -113.105])
add_door('nb0', -4.15, [-65.079, -113.505, -63.133, -113.105])
drop('nb0', 4.15, 'doors', [18.153, -61.519, 18.44, -59.741]); add_lintel('nb0', 4.15, [18.153, -61.519, 18.44, -59.741])
#  - Level 01 (23.93, -60.61), the east stair lobby's outer wall: the sheet draws a pair of doors in it, opening out (as on Level 00
#    below), but it had been read as a scatter of glass slivers - the pair of doors hung, the slivers cleared, the wall over them built
L1 = lev('nb0', 4.15); box = [24.05, -62.1, 25.3, -59.66]
n0 = len(L1['glass']); L1['glass'] = [g for g in L1['glass'] if not (g[0] >= box[0] and g[2] <= box[2] and g[1] >= box[1] and g[3] <= box[3])]; print('glass slivers -', n0 - len(L1['glass']))
add_door('nb0', 4.15, [24.079, -61.52, 24.536, -59.69])
def inside(r, b): return r[0] >= b[0] - 1e-6 and r[2] <= b[2] + 1e-6 and r[1] >= b[1] - 1e-6 and r[3] <= b[3] + 1e-6
def rebuild(part, y, key, box, rects, why):   # every piece wholly inside box taken out, the given rects put in
    L = lev(part, y); n0 = len(L[key]); gone = [w for w in L[key] if inside(w, box)]; L[key] = [w for w in L[key] if not inside(w, box)]
    fs = sorted(w[4] for w in gone if len(w) > 4 and isinstance(w[4], int)); f = fs[len(fs) // 2] if fs else 0   # (the face code most of them had)
    for r in rects: L[key].append(list(r) + ([f] if key == 'walls' else []))
    print(why, key, '-', n0 - len(L[key]) + len(rects), '+', len(rects))
#  - Level B1, outside the Sports Hall's west side (-79.27, -109.74): the External Equipment Store's walls were raster rows with
#    ragged, stepped ends (the "broken wall pillar") - built as the plain walls the sheet draws; its west double doors (ED-B1-012)
#    hung; and the corner by the corridor's double exit door squared off
rebuild('nb0', -4.15, 'walls', [-83.45, -112.2, -77.6, -111.6], [[-83.414, -112.166, -77.673, -111.658]], 'store south wall')
rebuild('nb0', -4.15, 'walls', [-83.0, -116.7, -77.45, -116.17], [[-83.16, -116.688, -77.673, -116.18]], 'store north wall')
rebuild('nb0', -4.15, 'walls', [-78.2, -113.6, -77.6, -111.65], [[-78.13, -113.589, -77.673, -111.658]], 'store east corner')
L0 = lev('nb0', -4.15); L0['walls'] = [w for w in L0['walls'] if not near(w, [-77.927, -112.166, -77.876, -112.116])]
add_door('nb0', -4.15, [-83.414, -115.13, -82.906, -113.081])
#  - Level B1 (-79.94, -82.06): Staircore 2's exit to the outside - the sheet's double doors (ED-B1-016) had been read as a pane of
#    glass: the doors hung
drop('nb0', -4.15, 'glass', [-77.906, -81.926, -77.806, -80.326])
add_door('nb0', -4.15, [-78.13, -81.93, -77.806, -80.112])
#  - Steele Hall (-50.86, 0, -30.39 "is this meant to be open?"; -57.17, 0, -25.78 its arches): the hall is double height - the
#    upper sheet draws only the gallery at its north end (tiered seating, z -35.5 .. -27.4) and the hall's open void south of it -
#    but a floor had been laid right across the void at Level 01, and nothing showed overhead but the sky through the roof. The
#    floor over the void taken out (the gallery kept); js/steele.js builds the hall's timber wagon roof on its arched braces
L4 = lev('sh', 4.15); n0 = len(L4['floor'])
L4['floor'] = [f for f in L4['floor'] if not (f[1] >= -27.6 and f[3] <= -8.6 and f[0] >= -60.8 and f[2] <= -49.9 and not (f[0] < -59.2 and f[2] < -59.0))]
print('Steele Hall void: floor pieces -', n0 - len(L4['floor']))
nR = len(L4['roof']); L4['roof'] = []; print('Steele Hall: flat roof slabs under its pitched roof -', nR, '(they ceiled the hall flat at the wall tops, hiding the vault)')
#  - Level B1 (-76.10, -50.43), the Grounds Maintenance room: its two wide openings on the west side are roller-shutter doors on the
#    sheet (ED-B1-020, ED-B1-021: the shutters' guides drawn dashed inside), not glazing - the panes taken out, the shutters hung
#    (js/steele.js builds them, closed and solid)
LB = lev('nb0', -4.15)
for g in ([-77.606, -58.376, -77.506, -55.476], [-77.606, -52.076, -77.506, -49.226]): drop('nb0', -4.15, 'glass', g)
LB['shutters'] = [[-77.65, -58.623, -77.5, -55.27], [-77.65, -52.324, -77.5, -48.971]]
#  - Level 01, the lift by the east stair: the sheet's lift door had been hung as an ordinary (glazed) door across the lift's opening -
#    the lift's own landing doors (js/lifts.js) close it; with that door gone the lift opens on the same side on both floors
drop('nb0', 4.15, 'doors', [18.169, -63.635, 18.22, -62.213])
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
