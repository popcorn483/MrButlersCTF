# v214: the Multi-Purpose Hall's folding partition is operable (js/partition.js: open by default, E / the button on its stack to close).
# v191 had drawn it as a fixed, closed 'fold' wall to seal the hall for the airtightness check - which shut the opening for good.
# Remove that wall; the opening is the partition's (data/school.js partitions), and the airtightness check must treat it as a door.
import json, re
p = 'replica/data/school.js'; s = open(p).read()
a = s.index('{', s.index('BC.SCHOOL')); S, end = json.JSONDecoder().raw_decode(s[a:])
n = 0
for part in S['parts']:
    for L in part['levels']:
        W = L.get('walls', []); keep = [w for w in W if not (len(w) > 5 and w[5] == 'fold')]; n += len(W) - len(keep); L['walls'] = keep
s = s[:a] + json.dumps(S, separators=(',', ':')) + s[a + end:]
open(p, 'w').write(s); print('removed', n)
