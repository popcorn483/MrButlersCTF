# v191: Level B1 - the sports hall's double door from its lobby (by the disabled WC) had never been read: the hall's doorway
#  (x -75.49..-73.61 in its north wall) stood open. The pair put in the doorway.
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
L = [l for l in [p for p in S['parts'] if p['id'] == 'nb0'][0]['levels'] if abs(l['y'] + 4.15) < 0.01][0]
n = 0
for d in L['doors']:   # (undo a first attempt that took the disabled WC's door for it)
    if abs(d[0] + 75.49) < 0.01 and abs(d[1] + 113.54) < 0.01: d[:4] = [-72.622, -114.727, -72.477, -113.712]; n += 1
L['doors'].append([-75.49, -113.54, -73.61, -113.08])
print('door', n)
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
