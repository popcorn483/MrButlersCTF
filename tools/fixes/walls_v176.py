# v176: every wall against the plans (tools: /tmp/wa/v174/wallcheck.py - the sheets' wall and glazing masks against the game's
#  walls, glazing and doors on the same grid). Gaps where a sheet draws a wall between two of the game's walls, checked one by one
#  against the drawings:
#   - Level 00 (15.0, -80.0): the alcove's back wall (the "door" taken out in v170 had stood in its place)
#   - Level 00 (18.2, -57.8): the corridor wall between the store and the door below it
#   - Level 00, the Multi-Purpose Hall's east wall (x -42.25, from the south-east corner to the Chair Store) - 17 m of it missing,
#     the hall open to the corridor; its one door kept
#   - Level 01 (13.4, -105.9) and (13.4, -100.6): the WC block's corridor wall
#   - Level 01 (-43.3, -34.7): a window in the wall (the sheet's framed pane)
#   - Level B1 (-26.9, -140.7): the staircore's south wall
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
PART = {p['id']: p for p in S['parts']}
def lev(part, y): return [L for L in PART[part]['levels'] if abs(L['y'] - y) < 0.01][0]
def wall(part, y, r, why): lev(part, y)['walls'].append(list(r) + [0]); print('wall +', part, y, r, why)
def glass(part, y, r, why): lev(part, y)['glass'].append(list(r) + [0]); print('glass +', part, y, r, why)
wall('nb0', 0.0, [14.179, -80.162, 15.86, -79.858], 'alcove back wall')
wall('nb0', 0.0, [18.15, -58.4, 18.37, -57.25], 'corridor wall')
wall('nb0', 0.0, [-42.418, -65.532, -42.113, -56.117], 'Multi-Purpose Hall east wall (south)')
wall('nb0', 0.0, [-42.418, -55.135, -42.113, -47.04], 'Multi-Purpose Hall east wall (north)')
wall('nb0', 4.15, [13.34, -106.53, 13.56, -105.31], 'WC block wall')
wall('nb0', 4.15, [13.34, -101.18, 13.56, -100.06], 'WC block wall')
glass('nb0', 4.15, [-43.87, -34.77, -42.72, -34.68], 'window')
wall('nb1', -4.15, [-70.83, -125.75, -67.26, -125.26], 'staircore south wall')
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
