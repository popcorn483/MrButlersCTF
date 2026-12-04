# Wall and window audit, Dec 2026 (v153): corrections where the model's walls, glazing and doorways differ from the sheets.
# Found by overlaying every wall/glass collider of the running game on the plan sheets storey by storey (stray pieces with no ink
# under them, drawn walls with no model wall, doorways the sheets do not draw) and checking each against the drawing.
# Run after nb1_north_stair.py, on replica/data/school.js. Coordinates are part-local metres (nb1: the wing frame).
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
part = {p['id']: p for p in S['parts']}
def lev(pid, y): return [L for L in part[pid]['levels'] if abs(L['y'] - y) < 0.01][0]
def same(a, b, tol=0.002): return all(abs(a[k] - b[k]) < tol for k in range(4))
log = []
def drop(pid, y, key, r):
    L = lev(pid, y); n0 = len(L[key]); L[key] = [w for w in L[key] if not same(w, r)]
    log.append('%s %g %s -%d %s' % (pid, y, key, n0 - len(L[key]), r[:4]))
def add(pid, y, key, r):
    L = lev(pid, y)
    if not any(same(w, r) for w in L[key]): L[key].append(r); log.append('%s %g %s +%s' % (pid, y, key, r[:4]))

# --- Level 00, science wing: the prep room beside the lab (x -64.5 in the wing frame). Its wall to the lab had been opened up as one
#     3.5 m doorway; the sheet draws the wall with a single door in it.
drop('nb1', 0, 'doors', [-64.922, -110.812, -64.482, -107.323])
add('nb1', 0, 'walls', [-64.499, -110.795, -64.177, -109.135, 0])
add('nb1', 0, 'walls', [-64.499, -108.187, -64.194, -107.34, 0])
add('nb1', 0, 'doors', [-64.5, -109.135, -64.2, -108.187])
#     The prep room itself (x -64.2..-62.2) is shut off from the corridor south of it by the pair of doors the sheet draws at
#     z -109.4 - there had been nothing across it, so the room lay open to the corridor
add('nb1', 0, 'walls', [-64.177, -109.5, -62.23, -109.3, 0])
add('nb1', 0, 'doors', [-64.12, -109.5, -62.29, -109.3])
# --- Level 00, science wing: the wall between the two labs at z -94.2 is unbroken on the sheet (each lab has its own door on the
#     west side); a 2.1 m doorway had been made in it
drop('nb1', 0, 'doors', [-61.976, -94.014, -59.859, -93.607])
add('nb1', 0, 'walls', [-61.976, -94.285, -59.899, -94.031, 0])
# --- Level 01, technology wing: a pane of glass across the corridor at the atrium's corner (the sheet draws nothing there)
drop('nb1', 4.15, 'glass', [-10.617, -120.752, -10.566, -118.872])
# --- Level 01, east range: second walls standing just inside two classrooms, parallel to their real walls (no ink under them)
drop('nb0', 4.15, 'walls', [20.472, -59.182, 24.079, -58.826])
drop('nb0', 4.15, 'walls', [20.574, -87.833, 24.486, -87.427])
# --- Level 00, east range: two wall pieces standing in a classroom under the line of sinks (no ink under them)
drop('nb0', 0, 'walls', [22.606, -51.054, 24.232, -50.648])
drop('nb0', 0, 'walls', [21.488, -51.003, 22.149, -50.648])
# --- Level 00, outside the technology wing: glazing standing out on the paving (an outline traced off the landscape lines)
L = lev('nb0', 0); n0 = len(L['glass'])
L['glass'] = [g for g in L['glass'] if not (len(g) > 5 and g[5] == 'env' and ((11.3 < g[0] < 13.5 and -110.6 < g[1] < -110.3) or (14.2 < g[0] < 14.8 and -109.3 < g[1] < -107.5)))]
log.append('nb0 0 glass env strays -%d' % (n0 - len(L['glass'])))
# --- Level 00, the covered way under the Computer Graphics room: the sheet draws its north side as the slab edge over three
#     columns (x -29.0, -25.55, -21.95 in the wing frame), open to the north - the columns, nothing between them (world.js stops the
#     Level 01 wall above at its floor there)
for cx in (-29.0, -25.55, -21.95): add('nb1', 0, 'walls', [round(cx - 0.07, 3), -129.0, round(cx + 0.07, 3), -128.6, 0])
# --- Level B1, the corridor by the PE office: the pair of doors out to the east yard (Stage 4 sheet: two leaves at x -44.3,
#     z -118.2..-116.2) had been sealed with a pane of glass - the doorway as drawn, its door back in
drop('nb0', -4.15, 'glass', [-44.256, -117.776, -44.156, -116.376])
add('nb0', -4.15, 'doors', [-44.4, -118.16, -44.15, -116.13])
for l in log: print(l)
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
