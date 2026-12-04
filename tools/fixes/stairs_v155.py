# Stairwells, Dec 2026 (v155): every flight runs to the stairwell's walls. Run after slivers_v154.py on replica/data/school.js.
# Several stairs had been traced a little inside their stairwells, leaving a slot of 8-23 cm between the treads (and the landings)
# and the walls beside them, so the flights read as free-standing. Each edge listed below is moved out to the face of the wall the
# sheets draw beside it, measured from that storey's walls along the whole edge:
#   'near' - the nearest wall face along the edge (where a window reveal or a recess stands further back in the middle);
#   'main' - the face that runs along most of the edge (where short jamb pieces stand a little proud at the ends).
# Edges with no wall beside them (open to a hall or a landing, as drawn) are left as they are and keep their balustrades.
import json
from collections import Counter
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
PART = {p['id']: p for p in S['parts']}

def level(part, y):
    return [L for L in PART[part]['levels'] if L['y'] - 0.01 <= y < L['y'] + L['h'] - 0.01][0]

def gaps(st, edge, y):   # distance from the edge of st.r to the nearest wall face beyond it, every 0.2 m along the edge
    r = st['r']; L = level(st['part'], y); rects = L['walls'] + L.get('glass', [])
    alongx = edge in ('N', 'S'); a0, a1 = (r[0], r[2]) if alongx else (r[1], r[3]); out = []; k = a0 + 0.1
    while k < a1:
        best = None
        for w in rects:
            if alongx:
                if not (w[0] <= k <= w[2]): continue
                if edge == 'N': d = r[1] - w[3]; ok = w[1] <= r[1] + 0.05
                else: d = w[1] - r[3]; ok = w[3] >= r[3] - 0.05
            else:
                if not (w[1] <= k <= w[3]): continue
                if edge == 'W': d = r[0] - w[2]; ok = w[0] <= r[0] + 0.05
                else: d = w[0] - r[2]; ok = w[2] >= r[2] - 0.05
            if ok and -0.3 < d < 1.0 and (best is None or d < best): best = d
        if best is not None: out.append(round(best, 3))
        k += 0.2
    return out

def find(part, typ, y0, r):
    m = [st for st in S['stairs'] if st['part'] == part and st['type'] == typ and abs(st['y0'] - y0) < 0.01 and st.get('r') and all(abs(a - b) < 0.01 for a, b in zip(st['r'], r))]
    assert len(m) == 1, (part, typ, y0, r, len(m)); return m[0]

IDX = {'W': 0, 'N': 1, 'E': 2, 'S': 3}
def widen(st, edge, how, also=()):
    g = [d for d in gaps(st, edge, st['y0']) if d > 0.02]
    assert g, ('no wall beside', st['part'], st['r'], edge)
    d = min(g) if how == 'near' else Counter(g).most_common(1)[0][0]
    assert 0.05 <= d <= 0.6, (st['part'], st['r'], edge, d)
    k = IDX[edge]; old = st['r'][k]; new = round(old - d if edge in ('W', 'N') else old + d, 3)
    for o in (st,) + tuple(also):
        assert abs(o['r'][k] - old) < 0.01; o['r'][k] = new
    print('%s %s y0 %s: %s edge %s -> %s (%.2f m)%s' % (st['part'], st['type'], st['y0'], edge, old, new, d, ' + %d more' % len(also) if also else ''))

# Lumen block, south-east stair: its half landing to the north wall
widen(find('nb0', 'switch', 0, [20.65, -66.2, 24.1, -62.9]), 'N', 'near')
# the west dog-leg by the lift: the first flight and its landing to the south wall
widen(find('nb0', 'straight', 0, [-46.53, -28.74, -44.0, -27.3]), 'S', 'near', also=(find('nb0', 'flat', 1.775, [-44.0, -30.78, -42.6, -27.3]),))
# the east stair by the 2D classroom: to its south wall
widen(find('nb0', 'switch', 0, [20.9, -37.0, 26.5, -34.1]), 'S', 'near')
# Portora House, east stair: to its south wall and its landing to the east wall
st = find('ph', 'switch', 2.81, [13.7, -26.1, 18.2, -23.4]); widen(st, 'S', 'main'); widen(st, 'E', 'near')
# Portora House, west stair: to its north and south walls (the window reveal in the south wall stays a reveal) and its landing to the west wall
st = find('ph', 'switch', 2.81, [-35.25, -9.4, -29.95, -6.9]); widen(st, 'N', 'near'); widen(st, 'S', 'near'); widen(st, 'W', 'near')
# the north core's scissor stair: its first flight and landing on each storey to the core's south wall (Level 00's wall - Level B1's
#  was opened up to the corridor, and the flights stack)
a = find('nb1', 'straight', 0.0, [-68.8, -129.0, -67.0, -127.25])
widen(a, 'N', 'near', also=(find('nb1', 'flat', 1.1525, [-70.4, -129.0, -68.8, -127.25]), find('nb1', 'straight', -4.15, [-68.8, -129.0, -67.0, -127.25]), find('nb1', 'flat', -2.9975, [-70.4, -129.0, -68.8, -127.25])))
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
