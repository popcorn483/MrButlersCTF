# v191 (airtight rooms, 3): the way into the multi-purpose hall from the north corridor, and the chair store's corner.
#   - the double door ID00-0024 (x -58.8..-57.08) had been placed out in its leaves' swing, 0.85 m inside the hall, with the
#     corner of hatched wall east of it (x -57.08..-56.34) never built: the hall was open to the corridor round the door's end.
#     The door put back in the wall line (z -65.84..-65.53), the corner built, the west jamb closed.
#   - Chair Store L00_012: a 0.2 m slot at its north-east corner, between its north wall and its east wall by the bifold door.
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
L = [l for l in [p for p in S['parts'] if p['id'] == 'nb0'][0]['levels'] if abs(l['y']) < 0.01][0]
if any(len(w) > 5 and w[5] == 'v191r' for w in L['walls']): print('already applied'); raise SystemExit
n = 0
for d in L['doors']:
    if abs(d[0] + 58.8) < 0.01 and abs(d[2] + 57.082) < 0.01 and abs(d[1] + 64.973) < 0.01: d[1], d[3] = -65.84, -65.53; n += 1
print('door moved', n)
L['walls'] += [[-59.14, -65.84, -58.8, -65.53, 0, 'v191r'], [-57.08, -65.84, -56.34, -64.66, 0, 'v191r'], [-42.418, -46.8, -42.113, -46.58, 0, 'v191r']]
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
print('ok')
