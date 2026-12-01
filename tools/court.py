# The main/visitors' entrance between Steele Hall and Portora House, as the architects' design concept shows it (Isherwood + Ellis,
# Design Concept, March 2023: 'Main entrance between Portora House & Steele Hall', 'Primary entrance between Portora & Steele Hall',
# the labelled aerial with 'Visitor entrance'): one paved path falling gently, without steps, from the street in front of the
# houses (+74.15) to the entrance at the new build's Level 00 (+72.15); a raised planter with three trees along Steele Hall; Portora
# House's west wall on the other side (a ramp along it to the house's west door); a flat canopy over the entrance at the end.
# Extents and levels from the plans (court between the two houses' faces: Steele Hall x -50.03, Portora House x -36.32; Staircore 1
# and the covered walk to the main doors from the Stage 4 drawings 9201/9202). World metres; y above Level 00.
import json
B = []      # boxes: [x0,z0,x1,z1,y0,y1,material,colour,collider kind (0 none, 1 wall, 3 floor, 5 step, 7 low)(,'invisible')]
SL = []     # slopes: [x0,z0,x1,z1,'x'|'z',y at min coord,y at max coord,material,colour]
PAVE, PCOL = 'paving', '#bdb2a0'
CONC, CCOL = 'concrete', '#b9b5ac'
GRASS = '#5d7f43'; RAIL = '#4c5257'; BASE = -0.95
XS, XP = -50.03, -36.32          # Steele Hall's east face, Portora House's west face
ZS, ZN = -6.3, -26.0             # the path: from the street (south) to the level area under the canopy (north)
YS, YN = 2.0, 0.0
def box(x0, z0, x1, z1, y0, y1, m, c, k, inv=False):
    B.append([round(min(x0, x1), 3), round(min(z0, z1), 3), round(max(x0, x1), 3), round(max(z0, z1), 3), round(y0, 3), round(y1, 3), m, c, k] + (['invisible'] if inv else []))
def pad(x0, z0, x1, z1, y, m=PAVE, c=PCOL): box(x0, z0, x1, z1, BASE, y, m, c, 3)
def slope(x0, z0, x1, z1, ax, ya, yb, m=PAVE, c=PCOL): SL.append([round(x0, 3), round(z0, 3), round(x1, 3), round(z1, 3), ax, round(ya, 3), round(yb, 3), m, c])
def ypath(z): return YN + (YS - YN) * (z - ZN) / (ZS - ZN)
def rail(x0, z0, x1, z1, y0, y1):
    box(x0, z0, x1, z1, y1 - 0.05, y1, 'metal', RAIL, 0)
    alongx = abs(x1 - x0) > abs(z1 - z0); L = abs(x1 - x0) if alongx else abs(z1 - z0); n = max(1, int(L / 1.2))
    for i in range(n + 1):
        t = i / n
        if alongx: px = x0 + (x1 - x0) * t; box(px - 0.025, z0, px + 0.025, z1, y0, y1, 'metal', RAIL, 0)
        else: pz = z0 + (z1 - z0) * t; box(x0, pz - 0.025, x1, pz + 0.025, y0, y1, 'metal', RAIL, 0)
    box(x0, z0, x1, z1, y0, y1, 'metal', RAIL, 1, True)

# ---- the path: one paved fall, street to entrance ----
XPL = -45.6                                  # the planter's edge (planter 4.4 m wide against Steele Hall)
XR = -38.1                                   # Portora House's ramp strip beyond this, along its wall (to its west door)
slope(XPL, ZN, XR, ZS, 'z', YN, YS)
slope(XR, ZN, XP, -14.4, 'z', YN, ypath(-14.4))
# ---- the raised planter with three trees along Steele Hall: its kerb a metre over the path all the way down ----
slope(XS, ZN, XPL - 0.3, ZS, 'z', YN + 0.9, YS + 0.9, 'grass', GRASS)          # planting
slope(XPL - 0.3, ZN, XPL, ZS, 'z', YN + 1.0, YS + 1.0, CONC, CCOL)               # its kerb wall
box(XS, ZS - 0.3, XPL, ZS, BASE, YS + 1.0, CONC, CCOL, 1)                        # its south end on the street
box(XS, ZN - 0.3, XPL, ZN, BASE, YN + 1.0, CONC, CCOL, 1)                        # its north end at the entrance
TREES = [[-47.8, z, ypath(z) + 0.9] for z in (-10.5, -16.0, -21.5)]
# ---- Portora House's west door: a ramp along its wall, up from the street to the door's landing (+74.70, the room's level) ----
slope(XR, -11.8, XP, ZS, 'z', 2.55, YS)                                          # rising north from the street
pad(XR, -14.1, XP, -11.8, 2.55)                                                  # the landing at the door
pad(XP, -12.86, -35.95, -11.8, 2.55)                                             # across the wall's thickness, in the doorway
rail(XR - 0.05, -14.1, XR, ZS, 2.55, 3.55)                                       # guard on the path side
box(XR - 0.3, -14.4, XP, -14.1, BASE, 3.55, CONC, CCOL, 1)                       # end of the landing (path falls away beyond)
box(XR - 0.3, -11.8, XR, ZS, BASE, 2.3, CONC, CCOL, 1)                           # the ramp's side wall, path side
# ---- the level area at the entrance, under the canopy; Staircore 1's door and the covered walk to the main doors ----
pad(XS, -29.2, XP, ZN, YN)
pad(XS, -32.45, -45.92, -29.2, YN)                                               # west of the core
pad(-41.44, -34.55, -38.39, -29.2, YN)                                           # the covered walk to the main doors
pad(-38.39, -34.55, -32.1, -29.2, YN)                                            # paving round to Portora House's north side
box(-38.39, -32.37, -32.11, -32.07, BASE, 0.45, CONC, CCOL, 1)                   # planting strip along the house's north side
box(-38.09, -32.07, -32.11, -31.35, BASE, 0.4, 'grass', GRASS, 1)
# the entrance canopy: a flat slab across the end of the path, posts at its front
CAN0, CAN1 = 3.3, 3.62
for x in (-48.4, -43.6, -38.9):
    box(x - 0.1, -25.0, x + 0.1, -24.8, BASE, CAN0, 'metal', '#3b3f44', 1)
box(XS + 0.05, -29.2, XP - 0.2, -24.6, CAN0, CAN1 - 0.06, 'metal', '#dcdcd8', 4)
box(XS + 0.05, -29.2, XP - 0.2, -24.6, CAN1 - 0.06, CAN1, 'roof', '#45464a', 4)
box(-42.2, -34.55, -38.1, -29.2, CAN0, CAN1 - 0.06, 'metal', '#dcdcd8', 4)       # on over the walk to the main doors
box(-42.2, -34.55, -38.1, -29.2, CAN1 - 0.06, CAN1, 'roof', '#45464a', 4)
# the street in front: the path meets it level (the ground is made up to +74.15 there: world.js)
pad(-45.6, ZS - 0.05, XP, -5.15, YS)
OUT = {'boxes': B, 'slopes': SL, 'trees': [[round(v, 3) for v in t] for t in TREES],
       'flat': [[XS, -34.45], [XP, -34.45], [XP, ZS], [XS, ZS]]}
js = "/* The main/visitors' entrance between Steele Hall and Portora House (tools/court.py, from the architects' design concept\n   renders and the plans). */\n(function (BC) { BC.COURT = " + json.dumps(OUT, separators=(',', ':')) + "; })(window.BC = window.BC || {});\n"
open('/home/claude/mrbutlersctf/replica/data/court.js', 'w').write(js)
print(len(B), 'boxes', len(SL), 'slopes', len(TREES), 'trees')
