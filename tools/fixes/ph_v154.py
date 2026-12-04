# Portora House, Dec 2026 (v154): the stairs as the Portora House sheets draw them. Run after wall_audit_v153.py on replica/data/school.js.
#  - the central stair, ground floor to first floor: a U round a narrow well with a half turn at its north end, as drawn - up the west
#    leg from the hall at z -15.0, round the turn, back down... up the east leg to arrive on the first floor's landing at z -17.2
#    (it had been a square-ended dog-leg filling the whole outline, its flights starting and ending at the wrong places)
#  - the stair from the lower ground floor in the east that had not been built (x 4.0..5.1, up north from z -17.4 to -21.0)
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
n0 = len(S['stairs'])
S['stairs'] = [st for st in S['stairs'] if not (st['part'] == 'ph' and st.get('type') == 'switch' and st.get('r') == [-8.1, -20.1, -4.6, -14.8])]
S['stairs'].append({'part': 'ph', 'type': 'ucurve', 'c': [-6.35, -18.3], 'ri': 0.43, 'ro': 1.75, 'x0': -9.65, 'xb': -7.45, 'q': 3, 'm': 1, 'walled': 1, 'y0': 2.81, 'y1': 7.58})
S['stairs'].append({'part': 'ph', 'type': 'straight', 'r': [4.0, -21.0, 5.1, -17.4], 'side': 'S', 'y0': 0.0, 'y1': 2.81})
# the first floor's landing at the head of the central stair (and the floor over its long first leg, which is still low there) -
#  lost with the old dog-leg's stairwell
ph = [p for p in S['parts'] if p['id'] == 'ph'][0]; FF = [L for L in ph['levels'] if abs(L['y'] - 7.58) < 0.01][0]
FF['floor'] += [[-8.1, -18.3, -6.78, -14.8], [-6.78, -17.2, -4.6, -14.8]]
print('stairs', n0, '->', len(S['stairs']))
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
