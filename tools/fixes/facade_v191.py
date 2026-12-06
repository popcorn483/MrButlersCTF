# v191 (airtight rooms, 4): outside walls rebuilt from the sheets where their tracing had broken into crumbs with gaps the player
#  could walk out of, and the floor laid under the worktops along them (the sheets draw the fitted units white, and white had been
#  read as no floor - a slot of open air between the units and the wall).
#   Each run: the crumbs in the wall's band taken out, then the wall laid again piece by piece as the sheet draws it - solid panels
#   (hatched) and windows (the openings between them) - and the floor and roof made whole behind it.
import json, sys
sys.path.insert(0, '/home/claude/mrbutlersctf/tools/fixes')
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
def lev(pid, y): return [L for L in [p for p in S['parts'] if p['id'] == pid][0]['levels'] if abs(L['y'] - y) < 0.01][0]
src = open('/home/claude/mrbutlersctf/tools/fixes/holes_v191.py').read(); ns = {'math': __import__('math')}; exec(src[src.index('RES = '):src.index('done = any(')], ns); patch = ns['patch']
RUNS = [
    # Level 01, the wing's north side: HE Multipurpose L01_007 and Resource 01/Home Economics (Level 01 sheet, wing frame): the wall's
    #  band z -129.55..-129.2; hatched panels at x -58.6..-55.9, -53.1..-51.4, -47.1..-44.3; windows between
    dict(part='nb1', y=4.15, axis='x', band=(-129.55, -129.2), span=(-64.47, -41.81), inside=+1,
         pieces=[('g', -64.47, -58.6), ('w', -58.6, -55.9), ('g', -55.9, -53.1), ('w', -53.1, -51.4), ('g', -51.4, -47.1), ('w', -47.1, -44.3), ('g', -44.3, -41.81)],
         floor=(-129.2, -128.4)),
    # Level 01, the wing's south side: the home economics rooms (Level 01 sheet, wing frame): band z -110.56..-110.26; hatched from
    #  x -60.1 to -57.45 and -55.0 to -51.0, windows between and beyond; the fitted units along it white on the sheet
    dict(part='nb1', y=4.15, axis='x', band=(-110.56, -110.26), span=(-59.4, -50.3), inside=-1,
         pieces=[('w', -59.4, -57.45), ('g', -57.45, -55.0), ('w', -55.0, -51.0), ('g', -51.0, -50.3)],
         floor=(-111.4, -110.56)),
]
# single closures (part, storey, rect in the part's frame, glazed, face): small gaps where two runs meet
ADD = [
    ('nb1', 4.15, [-16.26, -129.55, -16.15, -129.2], 0, 3),   # the north side, between two panels by the stair (x -16.2)
    ('nb1', 4.15, [-14.7, -129.55, -12.95, -129.2], 1, 0),    # the north side's window into the stair core (x -14.65..-13.0)
    ('nb0', 4.15, [-35.46, -35.6, -35.0, -35.0], 0, 2),       # Staff Room: its south-east corner post (glazing either side)
    ('nb0', 4.15, [-35.97, -35.1, -35.46, -35.0], 1, 0),      # Staff Room: the south glazing on to the corner post
    ('nb0', 4.15, [24.0, -62.12, 24.5, -61.55], 0, 2),        # the east stair's wall between its glazing and its outside door
    ('nb0', 4.15, [26.4, -107.45, 26.8, -104.5], 0, 2),       # Business Studies: its east wall, hatched on the sheet
]
for R in RUNS:
    L = lev(R['part'], R['y']); b0, b1 = R['band']; a0, a1 = R['span']
    def mine(w):
        if len(w) < 6 or w[5] != 'v191f': return False
        c_al = (w[0] + w[2]) / 2 if R['axis'] == 'x' else (w[1] + w[3]) / 2; c_lat = (w[1] + w[3]) / 2 if R['axis'] == 'x' else (w[0] + w[2]) / 2
        return a0 - 0.01 <= c_al <= a1 + 0.01 and b0 - 0.01 <= c_lat <= b1 + 0.01
    if any(mine(w) for w in L['walls'] + L['glass']): print(R['part'], R['y'], R['span'], 'already done'); continue
    def inrun(r):
        c_al, c_lat = ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2) if R['axis'] == 'x' else ((r[1] + r[3]) / 2, (r[0] + r[2]) / 2)
        e_al, e_lat = (r[2] - r[0], r[3] - r[1]) if R['axis'] == 'x' else (r[3] - r[1], r[2] - r[0])
        if e_lat > e_al and max(e_al, e_lat) >= 0.25: return False   # (a wall meeting the run end-on - a partition - stays)
        return a0 - 0.05 < c_al < a1 + 0.05 and b0 - 0.35 < c_lat < b1 + 0.35
    n0 = len(L['walls']) + len(L['glass'])
    L['walls'] = [w for w in L['walls'] if not inrun(w)]; L['glass'] = [g for g in L['glass'] if not inrun(g)]
    print(R['part'], R['y'], 'crumbs -', n0 - len(L['walls']) - len(L['glass']))
    face = (3 if R['inside'] > 0 else 4) if R['axis'] == 'x' else (1 if R['inside'] > 0 else 2)
    for kind, p0, p1 in R['pieces']:
        r = [p0, b0, p1, b1] if R['axis'] == 'x' else [b0, p0, b1, p1]
        if kind == 'w': L['walls'].append(r + [face, 'v191f'])
        else: L['glass'].append(r + [1, 'v191f'])
    f0, f1 = R['floor']; box = [a0, f0, a1, f1] if R['axis'] == 'x' else [f0, a0, f1, a1]
    fp = patch(L['floor'], box); L['floor'] += fp
    rb = [a0, min(b0, f0), a1, max(b1, f1)] if R['axis'] == 'x' else [min(b0, f0), a0, max(b1, f1), a1]
    rp = patch(L['roof'], rb) if L.get('roof') else []; L['roof'] = L.get('roof', []) + rp
    print('  floor +', len(fp), 'roof +', len(rp))
for pid, y, r, g, face in ADD:
    L = lev(pid, y)
    if any(len(w) > 5 and w[5] == 'v191a' and w[:4] == r for w in L['walls'] + L['glass']): continue
    (L['glass'] if g else L['walls']).append(r + ([1] if g else [face]) + ['v191a'])
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
print('ok')
