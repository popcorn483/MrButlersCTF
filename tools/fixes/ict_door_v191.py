# v191: ICT Hub L00_099 (wing, Level 00) - its bifold door ID00-0066 had been read 2.5 m long, from the hub's north wall to its south
#  wall, so the hub had no east wall either side of it. As drawn (wing frame): door z -117.27..-115.5 in the wall line x -25.41..-25.23,
#  jambs either side to the hub's corners.
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
L = [l for l in [p for p in S['parts'] if p['id'] == 'nb1'][0]['levels'] if abs(l['y']) < 0.01][0]
n = 0
for d in L['doors']:
    if abs(d[0] + 25.502) < 0.01 and abs(d[1] + 117.551) < 0.01: d[:4] = [-25.41, -117.27, -25.23, -115.5]; n += 1
if n: L['walls'] += [[-25.41, -117.75, -25.23, -117.27, 0, 'v191'], [-25.41, -115.5, -25.23, -115.0, 0, 'v191']]
print('door', n)
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
