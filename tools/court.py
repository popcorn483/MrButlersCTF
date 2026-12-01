# The main/visitors' entrance between Steele Hall and Portora House, as the architects' public consultation walkthrough video shows it
# (Isherwood + Ellis / EA, 'ERGS New Build Public Consultation Video', Feb 2023, 0:59-1:14) and their Design Concept (March 2023):
#  - one paved path the width of the entrance, falling gently without steps from the street in front of the houses (+74.15) to the
#    entrance doors at the new build's Level 00 (+72.15), Portora House's west wall on its right;
#  - on its left a long raised planter, white-walled, grassed, with three trees in a row, its wall about half a metre over the
#    ground at the street end and a metre over the path at the far end;
#  - between the planter and Steele Hall a narrow sunken area at Level 00 along the hall's east wall (its ground-floor windows);
#  - at the end, the dark block of Staircore 1 faced in vertical timber fins, and beside it the entrance porch: black soffit,
#    a black fascia carrying the school's name, the glazed screen and doors at the back with a buff brick pier, black fins on the
#    right, the staircase seen through glazing over a dark brick wall on the left, and a glazed link at Level 01 over the porch.
# Extents and levels from the plans (Steele Hall x -50.03, Portora House x -36.32; Staircore 1 and the entrance screen from the Stage 4
# drawings). World metres; y above Level 00.
import json
B = []      # boxes: [x0,z0,x1,z1,y0,y1,material,colour,collider kind (0 none, 1 wall, 2 glass, 3 floor, 4 roof)(,'invisible')]
SL = []     # slopes: [x0,z0,x1,z1,'x'|'z',y at min coord,y at max coord,material,colour]
PAVE, PCOL = 'paving', '#a9a8a4'
WHITE = '#e6e3dc'; GRASS = '#5d7f43'; BASE = -0.95
BLACK = '#1d1e20'; FRAME = '#26292d'; TIMBER = '#8a5d3b'; BUFF = '#cbbd9d'; DBRICK = '#3e3631'
XS, XP = -50.03, -36.32          # Steele Hall's east face, Portora House's west face
ZS = -6.3                        # the street's edge (+74.15)
ZF = -29.17                      # the face of the fin block (Staircore 1's south wall)
ZE = -34.5                       # the entrance screen at the back of the porch
XC = -41.44                      # Staircore 1's east face: the path, porch and link run from here to Portora House
YS = 2.0
XK = -47.73                      # the planter's west wall; the sunken area beyond, along Steele Hall
ZPS = -9.3                       # the planter's south wall (just north of Steele Hall's south gable)
def box(x0, z0, x1, z1, y0, y1, m, c, k, inv=False):
    B.append([round(min(x0, x1), 3), round(min(z0, z1), 3), round(max(x0, x1), 3), round(max(z0, z1), 3), round(y0, 3), round(y1, 3), m, c, k] + (['invisible'] if inv else []))
def pad(x0, z0, x1, z1, y, m=PAVE, c=PCOL): box(x0, z0, x1, z1, BASE, y, m, c, 3)
def slope(x0, z0, x1, z1, ax, ya, yb, m=PAVE, c=PCOL): SL.append([round(x0, 3), round(z0, 3), round(x1, 3), round(z1, 3), ax, round(ya, 3), round(yb, 3), m, c])
def ypath(z): return max(0.0, min(YS, YS * (z - ZF) / (ZS - ZF)))
XL0 = -56.0
def ylawn(x): return -0.85 + 1.8 * (x - XL0) / 12.0 if x <= -44.0 else 0.95 + 0.9 * (x + 44.0) / (XC + 44.0)
def ytop(z): return 1.1 + (ypath(ZPS) + 0.5 - 1.1) * (z - ZF) / (ZPS - ZF)   # the planter's soil: a metre over the path at the far end

# ---- the path: street to entrance, one gentle fall (1:11) ----
slope(XC, ZF, XP, ZS, 'z', 0.0, YS)
pad(XC, ZE, XP, ZF, 0.0)                                                         # the porch floor
# ---- the planter: white walls, grass, three trees ----
slope(XK + 0.3, ZF, XC - 0.3, ZPS, 'z', ytop(ZF), ytop(ZPS), 'grass', GRASS)
slope(XC - 0.3, ZF, XC, ZPS, 'z', ytop(ZF) + 0.1, ytop(ZPS) + 0.1, 'render', WHITE)        # its wall on the path side
slope(XK, ZF, XK + 0.3, ZPS, 'z', ytop(ZF) + 0.1, ytop(ZPS) + 0.1, 'render', WHITE)        # and on the sunken side
box(XK, ZF, XK + 0.3, ZPS, 0.0, ytop(ZF) + 1.2, 'render', WHITE, 1, True)                # (guard: no falling into the area)
box(XK, ZPS - 0.3, XC, ZPS, BASE, ytop(ZPS) + 0.1, 'render', WHITE, 1)                    # the planter's south end wall
box(XS, ZPS - 0.3, XK, ZPS, 0.0, ytop(ZPS) + 1.2, 'render', WHITE, 1, True)
box(XS, ZPS - 0.3, XK, ZPS, BASE, ylawn(XK) + 0.6, 'render', WHITE, 1)           # (lower over the sunken area)
TREES = [[-44.6, z, ytop(z)] for z in (-12.6, -18.6, -24.6)]
# ---- the sunken area along Steele Hall's east wall (Level 00, its ground-floor windows) ----
pad(XS, ZF, XK, ZPS - 0.3, 0.0, PAVE, '#8b8a86')
# ---- the lawn between the planter's end and the street ----
# the lawn falls west to Steele Hall's front (meeting the ground there), and rises steeper at the path
slope(-44.0, ZPS, XC, 0.5, 'x', ylawn(-44.0), ylawn(XC), 'grass', GRASS)
slope(XS, ZPS, -44.0, 0.5, 'x', ylawn(XS), ylawn(-44.0), 'grass', GRASS)
slope(XL0, -8.7, XS, 0.5, 'x', ylawn(XL0), ylawn(XS), 'grass', GRASS)
pad(XC, ZS - 0.05, XP, 0.5, YS)                                                  # the path meets the street level

# ---- the fin block: Staircore 1 and the bay between it and Steele Hall, dark, faced in vertical timber fins ----
YT = 9.0
box(XS, -32.47, -45.92, ZF, BASE, YT, 'paint', BLACK, 1)                          # the bay west of the core, closed (Level 00 to roof)
box(XS, -34.45, -45.92, -32.47, 4.15, YT, 'paint', BLACK, 1)                      # over the single-storey room behind it
box(-45.92, -34.45, XC, ZF, 8.15, YT, 'paint', BLACK, 4)                          # the core carried up to the same height
box(XS, -34.45, XC, ZF + 0.18, YT - 0.06, YT, 'roof', '#3a3b3f', 4)               # its roof
box(XS, ZF, XC, ZF + 0.03, 0.0, YT, 'paint', BLACK, 0)                            # dark face behind the fins
x = XS + 0.12
while x < XC - 0.05:
    yb = 0.0 if x < XK else ytop(ZF) - 0.05
    box(x, ZF + 0.03, x + 0.07, ZF + 0.2, yb, YT - 0.3, 'paint', TIMBER, 0)
    x += 0.22
box(XS, ZF, XC, ZF + 0.18, BASE, YT, 'paint', BLACK, 1, True)

# ---- the porch ----
box(XC, ZE, XP, ZF - 0.2, 3.4, 4.15, 'paint', BLACK, 3)                           # black soffit (the link's floor over it)
box(-36.32, ZE, -36.12, -31.65, 3.4, 4.15, 'paint', BLACK, 3)
box(XC - 0.15, ZF - 0.2, XP, ZF + 0.1, 3.3, 4.08, 'paint', BLACK, 1)              # the fascia
box(XC - 0.25, ZE, XC, ZF, BASE, 0.9, 'brick', DBRICK, 1)                         # left: dark brick wall, glazing over (the stair)
z = ZE
while z <= ZF + 0.01:
    box(XC - 0.2, z - 0.04, XC - 0.04, z + 0.04, 0.9, 3.4, 'metal', FRAME, 0); z += 1.15
box(XC - 0.2, ZE, XC - 0.04, ZF, 0.86, 0.94, 'metal', FRAME, 0)
box(XC - 0.28, ZE, XC + 0.03, ZF, 2.98, 4.15, 'paint', BLACK, 1)
box(-36.32, ZE, -36.12, -31.65, BASE, 3.4, 'paint', BLACK, 1)                    # right, beyond the house's corner: black fins
z = ZE + 0.08
while z < -31.7:
    box(-36.4, z, -36.32, z + 0.06, 0.0, 3.4, 'paint', '#111214', 0); z += 0.16
box(-38.2, ZE, -36.95, ZE + 0.06, 0.0, 3.4, 'brick', BUFF, 0)                     # back: buff brick pier beside the glazed screen
x = -36.9
while x < -36.33:
    box(x, ZE, x + 0.06, ZE + 0.09, 0.0, 3.4, 'paint', '#111214', 0); x += 0.15
box(XC, ZE - 0.02, -38.2, ZE + 0.02, 2.55, 3.4, 'glass', '#203040', 0)            # fanlight over the doors and side panes
box(XC, ZE - 0.05, -38.2, ZE + 0.05, 2.5, 2.58, 'metal', FRAME, 0)
# the school's name on the fascia, white letters
FONT = {'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], 'N': ['10001', '11001', '11001', '10101', '10011', '10011', '10001'],
        'I': ['111', '010', '010', '010', '010', '010', '111'], 'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
        'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'], 'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
        'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'], 'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
        'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'], 'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
        'G': ['01110', '10001', '10000', '10111', '10001', '10001', '01111'], 'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001']}
TEXT, PX, PY, GAP, SP = 'ENNISKILLEN ROYAL GRAMMAR', 0.034, 0.046, 0.05, 0.15
W = sum(SP if ch == ' ' else len(FONT[ch][0]) * PX + GAP for ch in TEXT) - GAP
x0 = (XC + XP) / 2 - W / 2; yb = 3.69 - 3.5 * PY
for ch in TEXT:
    if ch == ' ': x0 += SP; continue
    g = FONT[ch]
    for r, row in enumerate(g):
        c = 0
        while c < len(row):
            if row[c] == '1':
                e = c
                while e < len(row) and row[e] == '1': e += 1
                box(x0 + c * PX, ZF + 0.1, x0 + e * PX, ZF + 0.125, yb + (6 - r) * PY, yb + (7 - r) * PY, 'paint', '#f1f1ee', 0)
                c = e
            else: c += 1
    x0 += len(g[0]) * PX + GAP

# ---- the glazed link at Level 01 over the porch, from the core to Portora House ----
ZG = ZF - 0.45
box(XC, ZG - 0.06, XP, ZG + 0.04, 4.15, 7.8, 'glass', '#203040', 2)
x = XC
while x <= XP + 0.01:
    box(x - 0.04, ZG - 0.1, x + 0.04, ZG + 0.06, 4.15, 7.8, 'metal', FRAME, 0); x += (XP - XC) / 4
box(XC, ZG - 0.1, XP, ZG + 0.06, 4.15, 4.3, 'metal', FRAME, 0)
box(XC, ZG - 0.1, XP, ZG + 0.06, 7.66, 7.8, 'metal', FRAME, 0)
box(-36.32, ZE, -36.22, -31.65, 4.15, 7.8, 'glass', '#203040', 2)                 # beyond the house's corner
box(XC, ZE, -36.12, ZG + 0.06, 7.8, 8.2, 'roof', '#3a3b3f', 4)
box(XC, ZG - 0.12, -36.12, ZG + 0.06, 7.8, 8.25, 'paint', BLACK, 0)

# ---- round the corner: paving along Portora House's north side (closed off from the porch by the black fins) ----
pad(-36.12, ZE, -32.1, -31.65, 0.0)
box(-32.4, ZE, -32.1, -31.65, BASE, 1.0, 'concrete', '#b9b5ac', 1)

OUT = {'boxes': B, 'slopes': SL, 'trees': [[round(v, 3) for v in t] for t in TREES],
       'flat': [[XS, -34.45], [XP, -34.45], [XP, 0.5], [XL0, 0.5], [XL0, -8.7], [XS, -8.7]]}
js = "/* The main/visitors' entrance between Steele Hall and Portora House (tools/court.py, from the architects' public consultation\n   walkthrough video, design concept and plans). */\n(function (BC) { BC.COURT = " + json.dumps(OUT, separators=(',', ':')) + "; })(window.BC = window.BC || {});\n"
open('/home/claude/mrbutlersctf/replica/data/court.js', 'w').write(js)
print(len(B), 'boxes', len(SL), 'slopes', len(TREES), 'trees')
