# Walls, Dec 2026 (v154). Run after ph_v154.py, before stray_walls_v154.py.
#  - Level 01, the corridor past the 2D Classroom: its glazed screen along the edge of the drop over Systems and Design ran out
#    5 m short (x -8.13..-3.0 in the wing's frame), leaving the corridor open to the drop - the screen as the sheet draws it
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
L = [l for p in S['parts'] if p['id'] == 'nb1' for l in p['levels'] if abs(l['y'] - 4.15) < 0.01][0]
L['glass'].append([-8.128, -118.669, -2.997, -118.567, 1])
print('walls_v154: screen added')
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
