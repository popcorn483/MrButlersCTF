# The visitors' entrance court between Steele Hall and Portora House, as drawn at 1:50 on the Stage 4 non-material change drawings
# ERGS-IEA-G-(92)-ZZ-9201 (Visitors Entrance Approach GA Plan) and -9202 (Entrance Pavilion Detail Plan + Sections), PDF vector.
# Registered on the faces of the two listed buildings: drawing point (px, py) -> world x = (px+259.7)*0.017639-50.03,
# z = (py-2884.1)*0.017639-5.80 (Steele Hall east face, Portora House west face and both south fronts).
# Coordinates below are first written in the drawing frame read off the PDF (xo, zo = 1:50 metres, shifted) and moved by
# (+1.37, -0.55) into the replica's world.  Heights: the street at the pavilion +74.15 (y 2.0); four switch-back ramps at 1:21
# (with a three-riser stair beside each) drop 4 x 0.5 m to the new build's Level 00 (+72.15, y 0) at the covered entrance;
# Stair 1 (five risers) climbs 0.81 m to Portora House's new west entrance at its ground floor (+74.96, y 2.81); Stair 6 (five
# risers) goes down 0.83 m to Steele Hall's basement door.
import json
DX, DZ = 1.37, -0.55
def X(v): return round(v + DX, 3)
def Z(v): return round(v + DZ, 3)
B = []      # boxes: [x0,z0,x1,z1,y0,y1,material,colour,collider kind (0 none, 1 wall, 3 floor, 5 step, 7 low)]
SL = []     # slopes: [x0,z0,x1,z1,'x'|'z',y at min coord,y at max coord,material,colour]
PAVE, PCOL = 'paving', '#bdb2a0'
CONC, CCOL = 'concrete', '#b9b5ac'      # board-marked concrete walls and kerbs
RAIL = '#4c5257'
BASE = -0.95                            # the made ground under the court
def box(xo0, zo0, xo1, zo1, y0, y1, m, c, k):
    B.append([X(min(xo0, xo1)), Z(min(zo0, zo1)), X(max(xo0, xo1)), Z(max(zo0, zo1)), round(y0, 3), round(y1, 3), m, c, k])
def pad(xo0, zo0, xo1, zo1, y, m=PAVE, c=PCOL): box(xo0, zo0, xo1, zo1, BASE, y, m, c, 3)
def wall(xo0, zo0, xo1, zo1, y1, y0=BASE, c=CCOL): box(xo0, zo0, xo1, zo1, y0, y1, CONC, c, 1)
def rail(xo0, zo0, xo1, zo1, y0, y1):   # a guard rail: posts and top rail, one solid collider
    box(xo0, zo0, xo1, zo1, y1 - 0.05, y1, 'metal', RAIL, 1)
    B[-1][8] = 0
    alongx = abs(xo1 - xo0) > abs(zo1 - zo0); L = abs(xo1 - xo0) if alongx else abs(zo1 - zo0); n = max(1, int(L / 1.2))
    for i in range(n + 1):
        t = i / n
        if alongx: px = xo0 + (xo1 - xo0) * t; box(px - 0.025, zo0, px + 0.025, zo1, y0, y1, 'metal', RAIL, 0)
        else: pz = zo0 + (zo1 - zo0) * t; box(xo0, pz - 0.025, xo1, pz + 0.025, y0, y1, 'metal', RAIL, 0)
    box(xo0, zo0, xo1, zo1, y0, y1, 'metal', RAIL, 1); B[-1].append('invisible')
def slope(xo0, zo0, xo1, zo1, ax, ya, yb):   # ya at the west/north end (smaller coordinate), yb at the other
    SL.append([X(min(xo0, xo1)), Z(min(zo0, zo1)), X(max(xo0, xo1)), Z(max(zo0, zo1)), ax, round(ya, 3), round(yb, 3), PAVE, PCOL])

# ---- the four bands, south (A, under the pavilion) to north (D) ----
# per band: north wall z, north leg, planter kerb, south leg (drawing frame), the three risers of its stair, levels high/low
BANDS = [
    ('A', (-10.555, -10.256), (-10.256, -8.759), (-8.759, -7.256), (-7.256, -5.756), (-7.686, -7.966, -8.246), 2.0),
    ('B', (-15.357, -15.057), (-15.057, -13.556), (-13.556, -12.056), (-12.056, -10.555), (-12.526, -12.806, -13.086), 1.5),
    ('C', (-20.157, -19.857), (-19.857, -18.357), (-18.357, -16.857), (-16.857, -15.357), (-17.332, -17.612, -17.892), 1.0),
    ('D', (-24.958, -24.658), (-24.658, -23.157), (-23.157, -21.657), (-21.657, -20.157), (-22.143, -22.423, -22.703), 0.5),
]
XW0, XW1 = -50.383, -50.083            # the court's west wall
XL1 = -48.583                          # west landings x -50.083..-48.583 (where the ramps turn)
XK1 = -42.812                          # planter kerbs and ramp legs end here; the stair zone runs to the east wall
XS1 = -43.113                          # south leg: 5470 long from the west landing
XN1 = -43.815                          # north leg: 4768 long
XE0, XE1 = -39.762, -39.462            # the east wall (planting bank and Portora House landing beyond)
XP1 = -37.687                          # Portora House west face
DROP = 0.5; GRAD = DROP / (5.470 + 4.768)
for name, nw, nleg, kerb, sleg, ris, hi in BANDS:
    lo = hi - DROP; mid = hi - GRAD * 5.470
    # south leg: level at its east end, falling west; flat 0.3 m at the east end
    slope(XL1, sleg[0], XS1, sleg[1], 'x', mid, hi); pad(XS1, sleg[0], XK1, sleg[1], hi)
    # the west landing where the ramp turns
    pad(XW1, nleg[0], XL1, sleg[1], mid)
    # north leg: from the landing east, falling to the band's low level; flat 1.0 m at its east end
    slope(XL1, nleg[0], XN1, nleg[1], 'x', mid, lo); pad(XN1, nleg[0], XK1, nleg[1], lo)
    # the planter between the legs: kerb ring and planting
    kt = hi + 0.45
    wall(XL1, kerb[0], XK1, kerb[0] + 0.3, kt); wall(XL1, kerb[1] - 0.3, XK1, kerb[1], kt)
    wall(XL1, kerb[0], XL1 + 0.3, kerb[1], kt); wall(XK1 - 0.3, kerb[0], XK1, kerb[1], kt)
    box(XL1 + 0.3, kerb[0] + 0.3, XK1 - 0.3, kerb[1] - 0.3, BASE, kt - 0.08, 'grass', '#5d7f43', 1)
    # the wall between this band and the next one north (band D: the wall to the covered entrance)
    wall(XW0, nw[0], XK1, nw[1], mid + 1.1)
    # the court's west wall beside this band (Steele Hall path below, at Level 00)
    wall(XW0, nw[0], XW1, sleg[1] if name != 'A' else -5.456, mid + 1.1)
    # the stair beside the planter: three risers, the band's high level south of them, low level north
    r1, r2, r3 = ris; s = DROP / 3
    box(XK1, r2, XE0, r1, BASE, hi - s, PAVE, PCOL, 5)
    box(XK1, r3, XE0, r2, BASE, hi - 2 * s, PAVE, PCOL, 5)
    for hx in (XK1, -41.287, XE0 - 0.03):   # handrails: both sides and down the middle
        rail(hx - 0.02, r3 - 0.3, hx + 0.03, r1 + 0.3, hi - DROP, hi - DROP + 1.0)
# the stair zone's landings between the stairs (high level of the band to the north = low level of the band to the south)
pad(XK1, -7.686, XE0, -5.456, 2.0)                     # from the street to stair 2
pad(XK1, -12.526, XE0, -8.246, 1.5)
pad(XK1, -17.332, XE0, -13.086, 1.0)
pad(XK1, -22.143, XE0, -17.892, 0.5)
# ---- the covered entrance at the north end: Level 00 (+72.15) ----
pad(-51.4, -27.312, XK1, -24.958, 0.0)                 # in front of Staircore 1, south of Stair 6
pad(-48.583, -28.735, XK1, -27.312, 0.0)               # in front of Staircore 1, east of Stair 6
pad(-51.4, -28.432, -49.983, -27.312, 0.0)             # between Steele Hall and Stair 6
pad(-48.583, -31.9, -47.29, -28.735, 0.0)              # west of the core, to the gate
pad(-51.4, -31.9, -48.583, -29.94, 0.0)                # north of the sunken landing, to the gate
pad(XK1, -34.0, XE0, -22.703, 0.0)                     # the walkway north to the new build's main doors
pad(XE0, -34.0, -33.479, -31.815, 0.0)                 # paving north of the planting bank, to Portora House's north side
# the path along Steele Hall's east face (Level 00), from the covered entrance south to the end wall by the pavilion
pad(-51.4, -24.958, XW0, -8.759, 0.0); wall(-51.4, -8.759, XW0, -8.459, 1.1)
# Stair 6 down to Steele Hall's basement door: five risers of 0.1665 from Level 00, north to a sunken landing
S6 = (-49.983, -48.583); SR = (-27.312, -27.592, -27.872, -28.152, -28.432)
for i in range(4):
    box(S6[0], SR[i + 1], S6[1], SR[i], BASE, -0.1665 * (i + 1), PAVE, PCOL, 5)
pad(-51.4, -29.64, S6[1], SR[4], -0.8325)
wall(-51.4, -29.94, S6[1] + 0.05, -29.64, 0.0 + 1.1)                  # retaining wall north of the landing
rail(S6[1], -29.64, S6[1] + 0.05, -27.312, 0.0, 1.1)                 # guards round the open sides
rail(S6[0] - 0.05, -28.432, S6[0], -27.312, 0.0, 1.1)
box(-51.43, -29.45, -51.36, -28.6, -0.8325, 1.3, 'metal', '#3b3f44', 1)   # the basement door (closed)
# the external door barrier/guard across the path at the north end
rail(-51.35, -31.985, -47.344, -31.885, 0.0, 1.1)
# ---- planting bank between the court and Portora House, Portora House's new west entrance landing, Stair 1 ----
box(XE1, -31.515, XP1, -18.057, BASE, 2.55, 'grass', '#5d7f43', 1)      # planting bank
box(XE1, -18.057, XP1, -13.556, BASE, 2.55, 'grass', '#5d7f43', 1)      # planter by the landing
box(XP1, -31.515, -33.479, -30.75, BASE, 2.55, 'grass', '#5d7f43', 1)   # strip along Portora House's north side
wall(XE0, -31.815, XE1, -13.556, 2.75)                                  # retaining wall, court side
wall(XE0, -31.815, -33.479, -31.515, 2.75)                              # north end of the bank
wall(XE0, -13.556, XP1, -13.256, 3.3)                                   # landing / planter edge
pad(XE1, -13.256, XP1, -8.808, 2.81)                                    # the landing at the west entrance (+74.96)
pad(XP1, -12.26, -37.27, -11.30, 2.81)                                  # across the thickness of the house wall, in the doorway
wall(XE0, -13.256, XE1, -8.759, 2.91); rail(XE0, -13.256, XE1, -8.759, 2.91, 3.91)
ST1 = (-7.688, -7.968, -8.248, -8.528, -8.808)
for i in range(4):
    box(XE1, ST1[i + 1], XP1, ST1[i], BASE, 2.0 + 0.162 * (i + 1), PAVE, PCOL, 5)
pad(XE1, -7.688, XP1, -5.456, 2.0)
wall(XE0, -8.759, XE1, -7.026, 2.3); rail(XE0, -8.759, XE1, -7.026, 2.3, 3.4)
rail(XE0, -7.026, XE1, -5.773, 2.0, 3.1)
# the approach from the street (+74.15)
pad(-45.443, -5.456, XP1, -4.6, 2.0)   # (the street itself is the ground, made up to +74.15 in front of the pavilion: world.js)
# ---- the entrance pavilion (9202): flat roof 11.345 x 4.047 m on columns, board-marked concrete wall and timber fins along
#      the street, the court's entrance through the open bay at the east ----
ROOF0, ROOF1 = 5.4, 6.08
for c in ((-50.383, -5.756, -50.083, -5.456), (-50.383, -8.759, -50.083, -8.106), (-39.762, -5.756, -39.462, -5.456),
          (-39.762, -8.759, -39.462, -7.026), (-43.096, -5.756, -42.812, -5.456), (-43.096, -8.759, -42.844, -8.459),
          (-48.535, -8.759, -48.283, -8.459)):
    box(c[0], c[1], c[2], c[3], BASE, ROOF0, CONC, '#d8d6d0', 1)
box(-48.583, -5.756, -45.443, -5.456, BASE, 7.2, CONC, '#a9a69e', 1)   # the board-marked concrete wall (crest side to the street)
box(-50.083, -5.756, -48.583, -5.456, BASE, 1.733, CONC, CCOL, 1); rail(-50.083, -5.756, -48.583, -5.456, 1.733, 2.83)
for i in range(11):   # timber fins, floor to soffit
    x = -45.39 + i * 0.2235
    box(x, -5.73, x + 0.06, -5.48, 1.75, ROOF0, 'wood', '#a07b55', 0)
box(-45.443, -5.756, -43.096, -5.456, 1.7, ROOF0, 'wood', '#a07b55', 1); B[-1].append('invisible')
box(-50.62, -9.30, -39.23, -5.25, ROOF0, ROOF1 - 0.08, 'metal', '#dcdcd8', 4)   # soffit and fascia
box(-50.62, -9.30, -39.23, -5.25, ROOF1 - 0.08, ROOF1, 'roof', '#45464a', 4)
# ---- the covered entrance roof over the walkway to the main doors ----
CAN0, CAN1 = 3.3, 3.62
for p in ((-43.19, -25.15), (-39.66, -25.15), (-39.66, -29.0)):
    box(p[0] - 0.15, p[1] - 0.15, p[0] + 0.15, p[1] + 0.15, BASE, CAN0, CONC, '#d8d6d0', 1)
box(-43.57, -34.0, -39.47, -24.68, CAN0, CAN1 - 0.06, 'metal', '#dcdcd8', 4)
box(-43.57, -34.0, -39.47, -24.68, CAN1 - 0.06, CAN1, 'roof', '#45464a', 4)
OUT = {'boxes': B, 'slopes': SL, 'flat': [[-50.03, -34.45], [-36.32, -34.45], [-36.32, -6.3], [-50.03, -6.3]]}
js = "/* The visitors' entrance court between Steele Hall and Portora House (tools/court.py, from the Stage 4 entrance drawings\n   ERGS-IEA-G-(92)-ZZ-9201 and -9202). */\n(function (BC) { BC.COURT = " + json.dumps(OUT, separators=(',', ':')) + "; })(window.BC = window.BC || {});\n"
open('/home/claude/mrbutlersctf/replica/data/court.js', 'w').write(js)
print(len(B), 'boxes', len(SL), 'slopes')
