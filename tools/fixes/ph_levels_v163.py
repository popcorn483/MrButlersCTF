# Portora House first floor levels (Dec 2026, v163). The sheet re-levels the west rooms to 74.70 m (the classroom and its corridor
# lowered from 74.96 m, the big west room raised from 74.21 m): two zones either side of the wall between them, with the doorway
# through that wall (x -28.7..-27.7) left at the storey's own 74.96 m - a 26 cm hump in the doorway between two floors at 74.70 m.
# The doorway's strip is at 74.70 m too, as the rooms either side.
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
S['zones'].append(['ph', 2.81, -28.7, -22.6, -27.7, -20.3, 2.55, 'Doorway between the re-levelled rooms, at their level (74.70 m)'])
print('zones', len(S['zones']))
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
