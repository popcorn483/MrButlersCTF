# v171: the user's "very broken area, with random windows" - Level 00 (-33.10, -92.88), where the turned wing (nb1) meets the main
#  block (nb0) beside the stepped terrace. The wing's east wall here - a glazed screen down the side of the two small rooms and the
#  lift lobby, drawn on both sheets as a thin double line - was missing from the wing's own data, and the main block's sheet (which
#  draws the wing turned) had filled it with a staircase of glass and wall crumbs (its "envelope" tracing) plus one of the terrace's
#  step lines read as a glass wall sticking out across the terrace. On the wing's sheet a row of things at the terrace's top edge
#  had been read as glass too.
#   - the glazed screen built straight, in the wing's own frame (local x -59.75..-59.55, from the room's south wall at z -82.05 to
#     -71.8, where the main block's own wall takes over)
#   - the main block's crumbs along that line and across the terrace taken out
#   - the terrace's "windows" taken out
import json, math
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
PART = {p['id']: p for p in S['parts']}
def lev(part, y): return [L for L in PART[part]['levels'] if abs(L['y'] - y) < 0.01][0]
a1 = PART['nb1']['ang']; c1, s1 = math.cos(a1), math.sin(a1)
def w2l(X, Z): return (X * c1 - Z * s1, X * s1 + Z * c1)   # world (= nb0's frame) -> the wing's frame
def inb(p, b): return b[0] <= p[0] <= b[2] and b[1] <= p[1] <= b[3]
# the wing: its east screen; the terrace's "windows"
L1 = lev('nb1', 0.0)
L1['glass'].append([-59.75, -82.05, -59.55, -71.8, 1, 'v171'])
n0 = len(L1['glass']); TB = [-57.6, -82.45, -52.9, -80.9]
L1['glass'] = [g for g in L1['glass'] if 'corr' in g[4:] or not inb(((g[0] + g[2]) / 2, (g[1] + g[3]) / 2), TB)]
print('wing: screen +1, terrace glass -', n0 - len(L1['glass']))
# the main block: what it traced along the screen's line and across the terrace (in the wing's frame)
L0 = lev('nb0', 0.0); BAND = [-60.4, -83.8, -58.9, -71.8]; TER = [-58.9, -84.0, -50.0, -71.8]
for key in ('walls', 'glass'):
    n0 = len(L0[key])
    L0[key] = [w for w in L0[key] if not (inb(w2l((w[0] + w[2]) / 2, (w[1] + w[3]) / 2), BAND) or (inb(w2l((w[0] + w[2]) / 2, (w[1] + w[3]) / 2), TER) and (key == 'glass' or max(w[2] - w[0], w[3] - w[1]) < 1.0)))]
    print('main block', key, '-', n0 - len(L0[key]))
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
