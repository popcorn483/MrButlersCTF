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
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
