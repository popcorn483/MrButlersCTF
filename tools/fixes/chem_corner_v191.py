# v191: the user "fell out of the music room" and asked for every room to be airtight. On Level 00 the Cleaners' Store still let the
#  player out: by the Chemistry Classroom's south-east corner, over the head of the courtyard steps, the wing (nb1) had
#   - the classroom's south wall as a long "windowed" pane (an early by-eye correction) set 0.3 m outside the wall's real line and running
#     on 1.4 m into the Cleaners' Store, so the store's north wall stopped short and a slot ran between the two out to the steps;
#   - the east side of the Cleaners' Store, ICT Hub and Lift as one glazed screen (v171), where the Level 00 sheet draws their own hatched
#     walls with the outside wall's band and thick outer line beyond, and glass (the grey panes) only along the lift lobby.
#  On the sheet the classroom's south wall and the foot of its east wall are the same build as the solid stretches of its east wall (inner
#  line, middle line, thick outer line, 0.45 m) - its windows are drawn as grey panes, and there are none on the south side.
#  So, in the wing's frame (Level 00 sheet):
#   - the classroom's south wall solid, x -59.9..-53.5, z -82.87..-82.42, and the foot of its east wall solid, z -84.73..-82.87
#   - the Cleaners' Store's north wall carried on to its east wall (x -61.0..-59.9)
#   - the store's, hub's and lift's east wall solid, x -59.9..-59.45, z -82.87..-74.5; the glazed screen kept only along the lobby
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
L = [l for l in [p for p in S['parts'] if p['id'] == 'nb1'][0]['levels'] if abs(l['y']) < 0.01][0]
if any('v191' in w[4:] for w in L['walls']): print('already applied'); raise SystemExit
def inb(r, b): x, z = (r[0] + r[2]) / 2, (r[1] + r[3]) / 2; return b[0] <= x <= b[2] and b[1] <= z <= b[3]
n0 = len(L['glass'])
L['glass'] = [g for g in L['glass'] if 'corr' not in g[4:] or not (abs(g[0] + 61.0) < 0.01 and abs(g[2] + 53.3) < 0.01)]   # the south "window"
L['glass'] = [g for g in L['glass'] if not inb(g, [-54.06, -84.74, -53.5, -83.6])]    # the corner's panes (the window ends at -84.73)
L['glass'] = [g for g in L['glass'] if not (inb(g, [-59.95, -82.9, -59.3, -74.5]) and 'v171' not in g[4:])]   # crumbs along the east wall
for g in L['glass']:
    if 'v171' in g[4:]: g[1] = -74.5   # the screen: only along the lift lobby
print('glass -', n0 - len(L['glass']))
n0 = len(L['walls'])
L['walls'] = [w for w in L['walls'] if not inb(w, [-54.06, -84.7, -53.8, -83.6])]
print('walls -', n0 - len(L['walls']))
L['walls'] += [[-59.9, -82.87, -53.5, -82.42, 4, 'v191'],    # the classroom's south wall (outside; lined on its -z face)
               [-54.05, -84.734, -53.5, -82.87, 2, 'v191'],  # the foot of its east wall (lined on its -x face)
               [-61.0, -82.906, -59.9, -82.601, 0, 'v191'],  # the store's north wall, on to its east wall
               [-59.9, -82.87, -59.45, -74.5, 2, 'v191']]    # the store's, hub's and lift's east wall (outside; lined on its -x face)
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
print('ok')
