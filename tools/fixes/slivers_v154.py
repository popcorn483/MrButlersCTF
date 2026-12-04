# Slivers, Dec 2026 (v154): small islands of wall and glazing in the level data - stray marks off the sheets, standing on their own
# in rooms, corridors and outside (under 0.5 m2 and 1.5 m across, each found where the built model had a scrap of wall or glass) -
# taken out. (Scraps left by cutting openings are dropped as the model is built: js/world.js, "slivers".)
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
ROUNDS = [{"nb1|0": [["glass", -59.741, -129.083, -59.69, -129.032], ["glass", -59.741, -129.032, -59.639, -128.981], ["glass", -49.987, -129.794, -49.682, -129.743], ["glass", -49.682, -129.54, -49.632, -129.489], ["glass", -6.841, -109.661, -6.741, -109.611], ["glass", -6.841, -109.611, -6.691, -109.511], ["glass", -6.791, -109.511, -6.641, -109.461], ["glass", 13.259, -111.912, 13.29, -111.862], ["glass", 13.259, -111.862, 13.29, -111.811], ["glass", 15.697, -101.244, 15.799, -101.194], ["walls", 11.481, -101.194, 11.633, -101.092], ["walls", 11.481, -101.092, 11.582, -101.041], ["walls", 12.446, -101.956, 12.852, -101.905], ["walls", 15.392, -101.346, 15.748, -101.295]], "nb0|0": [["glass", -78.868, -113.75, -78.618, -113.65], ["glass", -78.334, -112.878, -78.283, -112.827], ["glass", 18.745, -110.134, 18.898, -110.084]], "nb1|4.15": [["glass", -62.789, -128.321, -62.738, -128.219], ["glass", -62.332, -128.321, -62.281, -128.27], ["glass", -61.671, -128.321, -61.62, -128.27], ["glass", -61.163, -128.321, -61.112, -128.27], ["glass", -61.112, -128.372, -61.062, -128.321], ["glass", -61.011, -128.575, -60.96, -128.524], ["glass", -59.588, -111.252, -59.487, -111.201], ["glass", -41.859, -128.524, -41.808, -128.473], ["glass", -41.707, -128.524, -41.656, -128.473], ["glass", -14.681, -129.083, -14.63, -129.032], ["walls", -14.478, -129.946, -14.326, -129.845], ["walls", -14.478, -129.845, -14.376, -129.794], ["walls", -14.478, -129.794, -14.427, -129.54]]}, {}]
n = 0
for k, lst in [kv for RM in ROUNDS for kv in RM.items()]:
    pid, y = k.split('|'); y = float(y)
    L = [l for p in S['parts'] if p['id'] == pid for l in p['levels'] if abs(l['y'] - y) < 0.01][0]
    for key in ('walls', 'glass'):
        gone = [r[1:5] for r in lst if r[0] == key]
        n0 = len(L[key]); L[key] = [w for w in L[key] if not any(all(abs(w[q] - g[q]) < 1e-4 for q in range(4)) for g in gone)]; n += n0 - len(L[key])
print('sliver islands removed', n)
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
