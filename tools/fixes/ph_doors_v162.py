# Portora House doors, Dec 2026 (v162). Each storey's doors were missing or wrong: of the door rects read from the sheets, most were
# slivers of the swing arcs stacked one on another (a 'door' for each, floating across the rooms), and the rest were wider than a
# wall so the build skipped them - only 19 doors stood in the whole house, and its rooms ran into one another.
# Rebuilt from the sheets (tools/plans/ph_swings.py finds every swing drawn - a quarter circle about a jamb with its open leaf drawn
# and its sweep clear; tools/plans/ph_gaps.py lists every gap in the built walls a body could pass), each gap and each swing checked
# against the sheet by eye (/tmp/wa/gaps_*.png, swonly.png):
#  - a gap with a swing drawn in it: a door, the swing's width, hung flush with the face it swings from; the rest of the gap walled as drawn
#  - a swing with no gap listed (its jambs unlike, or its wall missing): a door from the swing, across to the walls either side
#  - a gap the sheet draws as wall (an outline partition, a blocked opening, a new partition across an old opening): walled
#  - a window the build had glazed only in part: glazed
#  - a gap the sheet leaves open (archways, corridors, the loggia, stair wells): left open
#  - the second floor's diagonal wall (by the rooms over the main stair): its lower half had not been built - stepped in
#  - the second floor's door south of the rooms west of the main stair: 1 m between its two stubs, as drawn (the gap was 1.76 m)
#  - the second floor's library: no doorway in its south partition (the sheet's line runs through) - the old 'door' there walled
#  - two old 'doors' standing loose (one in open floor north of the first floor corridor, one inside the ground floor link's wall): gone
#  - over every door, the wall above its head (lintels): the doorways had stood open to the ceiling
#  - the first floor's stair hall (west of the WC block): its south and east walls (a double line on the sheet) built
# and every built line across a doorway (threshold and leaf lines read as wall) taken out, so each door stands in an open doorway.
import json
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s = open(P).read(); i = s.index('BC.SCHOOL = ') + 12; j = s.rindex('; })'); S = json.loads(s[i:j])
PH = [p for p in S['parts'] if p['id'] == 'ph'][0]
E = {"0.0": {"doors": [[-20.862, -27.853, -20.052, -27.733], [11.898, -23.013, 12.858, -22.513], [-20.302, -22.013, -19.262, -21.893], [-9.382, -21.753, -8.402, -21.533], [-21.982, -20.013, -20.882, -19.513], [13.578, -17.793, 14.678, -17.573], [8.898, -17.633, 9.758, -17.313], [6.978, -15.753, 7.878, -15.373], [9.218, -15.753, 10.058, -15.373], [-26.262, -29.353, -25.782, -28.453], [-12.102, -26.973, -11.882, -25.593], [3.258, -21.993, 3.758, -20.993], [14.478, -20.613, 14.698, -19.772], [-20.882, -19.293, -20.382, -18.453], [13.258, -18.976, 13.578, -18.053], [3.038, -16.753, 3.538, -15.753], [0.598, -16.693, 1.098, -15.813], [6.598, -15.373, 6.978, -14.493], [7.019, -13.166, 7.928, -12.566], [-23.046, -21.911, -22.846, -20.99], [-24.318, -21.152, -23.718, -20.22], [-6.701, -20.039, -5.791, -19.439], [5.984, -17.375, 6.384, -16.377], [1.163, -17.232, 2.18, -17.032], [-3.732, -16.688, -3.532, -15.845], [3.21, -9.118, 3.81, -8.187], [11.986, -15.394, 12.902, -14.794], [1.6, -14.598, 2.354, -14.398], [-10.087, -12.383, -9.196, -12.183], [-5.944, -14.54, -4.946, -13.98], [-11.387, -13.261, -10.619, -13.061], [-14.952, -28.153, -14.002, -27.053], [-8.602, -17.803, -7.602, -16.703], [15.248, -23.703, 16.348, -22.003]], "walls": [[-20.052, -27.853, -19.862, -27.733], [14.478, -19.772, 14.698, -19.613], [13.258, -19.133, 13.578, -18.976], [11.658, -19.613, 13.318, -18.993], [3.978, -22.333, 4.078, -20.233], [17.318, -19.133, 17.438, -17.693]], "glass": []}, "2.81": {"doors": [[-23.096, -22.512, -22.196, -22.292], [11.972, -19.572, 12.844, -19.072], [6.756, -17.892, 7.664, -17.672], [4.644, -15.652, 5.684, -15.272], [6.924, -15.652, 7.872, -15.272], [-10.736, -14.952, -9.756, -14.832], [-5.69, -13.932, -4.676, -13.452], [6.664, -9.852, 8.224, -9.352], [-25.016, -9.852, -23.476, -9.352], [13.364, -19.032, 13.684, -17.892], [-4.196, -18.892, -3.696, -17.892], [3.524, -17.312, 4.024, -16.312], [-20.776, -12.952, -20.276, -11.992], [-6.476, -11.772, -5.976, -10.832], [3.104, -11.112, 3.604, -10.112], [11.952, -14.994, 13.02, -14.654], [-11.703, -12.783, -10.715, -12.183], [-7.63, -12.559, -6.611, -12.359], [5.047, -21.843, 6.079, -21.243], [-28.008, -22.011, -27.688, -21.086], [-17.05, -20.3, -15.6, -19.2], [-17.274, -29.931, -17.121, -28.458], [11.886, -23.073, 13.257, -22.666], [-17.629, -22.311, -17.121, -20.838], [11.124, -11.084, 11.632, -10.17], [-10.226, -21.652, -9.426, -20.552], [-8.876, -21.652, -8.076, -20.552], [-14.826, -28.202, -13.876, -27.102], [13.5, -25.6, 14.05, -24.3], [-29.77, -9.966, -28.551, -9.56], [-6.95, -20.1, -6.0, -19.77]], "walls": [[11.704, -19.572, 11.972, -18.932], [12.844, -19.572, 13.404, -18.932], [6.424, -17.892, 6.756, -17.672], [7.872, -15.652, 8.024, -15.272], [-5.976, -13.932, -5.69, -13.452], [-8.176, -20.132, -6.956, -19.812], [-14.5, -21.45, -14.4, -21.05], [-17.12, -21.15, -14.4, -21.05]], "glass": []}, "7.58": {"doors": [[-27.264, -20.172, -26.264, -19.672], [17.296, -19.572, 18.04, -19.072], [1.6, -17.632, 2.6, -17.272], [6.772, -17.632, 7.616, -17.412], [-10.644, -17.202, -9.604, -17.082], [4.42, -15.772, 5.486, -15.272], [-1.704, -15.712, -0.863, -15.592], [9.256, -15.652, 10.256, -15.272], [-5.749, -13.892, -4.724, -13.392], [-19.558, -12.092, -18.704, -11.932], [-14.204, -12.092, -13.304, -11.932], [-28.164, -27.965, -27.664, -27.255], [13.256, -19.032, 13.636, -17.832], [3.476, -17.312, 3.976, -16.412], [-9.604, -16.958, -9.484, -16.172], [5.996, -16.952, 6.416, -16.17], [-8.184, -14.538, -7.904, -13.741], [-12.824, -14.512, -12.324, -13.744], [-28.164, -13.452, -27.664, -12.512], [-20.404, -13.052, -19.904, -12.052], [-0.264, -12.992, -0.144, -12.067], [-16.664, -10.412, -16.544, -9.512], [-0.234, -8.072, -0.114, -7.072], [-7.596, -12.214, -6.694, -12.014], [-11.922, -12.656, -11.077, -12.056], [1.786, -13.995, 2.602, -13.395], [-4.079, -15.479, -3.879, -14.525], [-17.966, -22.308, -17.766, -21.274], [-9.5, -17.334, -8.724, -17.134], [-11.35, -19.7, -10.45, -19.3], [-17.05, -20.4, -15.67, -19.3], [-17.68, -29.423, -17.172, -28.0], [-17.68, -27.238, -17.172, -25.765], [-17.68, -24.749, -17.324, -23.428], [13.613, -24.698, 13.816, -23.428], [12.444, -23.124, 13.562, -22.92], [-17.68, -22.311, -17.172, -21.295], [-7.9, -17.5, -7.2, -17.3]], "walls": [[-33.424, -14.183, -32.324, -13.929], [1.336, -17.632, 1.6, -17.272], [2.6, -17.632, 3.05, -17.272], [18.04, -19.572, 18.236, -19.032], [6.416, -17.632, 6.772, -17.412], [3.976, -16.012, 4.42, -15.272], [5.486, -16.012, 6.096, -15.272], [-0.863, -15.712, -0.704, -15.592], [-6.084, -13.932, -5.749, -13.392], [-19.904, -12.092, -19.558, -11.932], [-28.604, -28.392, -27.664, -27.965], [-28.604, -27.255, -27.664, -26.892], [-9.604, -17.112, -9.484, -16.958], [5.996, -16.17, 6.416, -15.652], [-8.184, -15.232, -7.904, -14.538], [-8.184, -13.741, -7.904, -13.472], [-13.304, -13.744, -12.324, -13.572], [-0.204, -12.067, -0.144, -11.892], [-28.544, -24.332, -27.724, -22.812], [-27.85, -22.5, -27.75, -20.2], [0.427, -18.6, 0.667, -18.45], [0.533, -18.45, 0.773, -18.3], [0.639, -18.3, 0.879, -18.15], [0.745, -18.15, 0.985, -18.0], [0.851, -18.0, 1.091, -17.85], [0.956, -17.85, 1.196, -17.7], [1.062, -17.7, 1.302, -17.55], [1.168, -17.55, 1.408, -17.4]], "glass": [[-36.244, -28.592, -35.484, -26.792], [-36.244, -24.372, -35.484, -22.892], [-36.244, -20.432, -35.484, -19.012]]}}
CUTLOG = []
def cut(L, key, d):
    if min(d[2] - d[0], d[3] - d[1]) > 0.8: return 0   # (an opening the build leaves open, not a door)
    horiz = (d[2] - d[0]) >= (d[3] - d[1]); a0, a1 = (d[0], d[2]) if horiz else (d[1], d[3]); a0 += 0.03; a1 -= 0.03
    c0, c1 = (d[1], d[3]) if horiz else (d[0], d[2]); out = []; n = 0
    for w in L[key]:
        w0, w1 = (w[0], w[2]) if horiz else (w[1], w[3]); v0, v1 = (w[1], w[3]) if horiz else (w[0], w[2])
        if w1 > a0 and w0 < a1 and v1 > c0 + 0.005 and v0 < c1 - 0.005:
            n += 1; CUTLOG.append((L['y'], key, [round(v, 2) for v in w[:4]], d))
            if w0 < a0 - 0.01: out.append(([w0, w[1], a0, w[3]] if horiz else [w[0], w0, w[2], a0]) + w[4:])
            if w1 > a1 + 0.01: out.append(([a1, w[1], w1, w[3]] if horiz else [w[0], a1, w[2], w1]) + w[4:])
        else: out.append(w)
    L[key] = out; return n
for L in PH['levels']:
    e = E['%g' % L['y'] if L['y'] != 0 else '0.0']
    L['walls'] += [w + [0] for w in e['walls']]; L['glass'] += [g + [1] for g in e['glass']]
    L['doors'] = e['doors']; n = 0
    for d in L['doors']: n += cut(L, 'walls', d) + cut(L, 'glass', d)
    # the wall over each door, from the head up (the house's doorways stood open to the ceiling above their doors): across the
    #  wall's whole thickness at the jambs
    L['lintels'] = []
    for d in L['doors']:
        if min(d[2] - d[0], d[3] - d[1]) > 0.8: continue
        # (none over a door that stands over a stair's first treads - the east stair's foot: it would take the stair's headroom)
        if any(st['part'] == 'ph' and st.get('r') and abs(st['y0'] - L['y']) < 0.05 and d[0] < st['r'][2] and d[2] > st['r'][0] and d[1] < st['r'][3] and d[3] > st['r'][1] for st in S['stairs']): continue
        horiz = (d[2] - d[0]) >= (d[3] - d[1]); c0, c1 = (d[1], d[3]) if horiz else (d[0], d[2]); a0, a1 = (d[0], d[2]) if horiz else (d[1], d[3])
        for w in L['walls']:
            w0, w1 = (w[0], w[2]) if horiz else (w[1], w[3]); v0, v1 = (w[1], w[3]) if horiz else (w[0], w[2])
            if v1 > d[1 if horiz else 0] - 0.01 and v0 < d[3 if horiz else 2] + 0.01 and ((abs(w1 - a0) < 0.1 or abs(w0 - a1) < 0.1) or (w0 < a0 + 0.05 and w1 > a0 - 0.05) or (w0 < a1 + 0.05 and w1 > a1 - 0.05)):
                c0, c1 = min(c0, max(v0, d[1 if horiz else 0] - 0.6)), max(c1, min(v1, d[3 if horiz else 2] + 0.6))
        L['lintels'].append([round(v, 3) for v in ([a0, c0, a1, c1] if horiz else [c0, a0, c1, a1])])
    print('ph', L['y'], len(L['doors']), 'doors,', len(e['walls']), 'walls and', len(e['glass']), 'windows added,', n, 'pieces cut from doorways')
import sys
if '-v' in sys.argv:
    for c in CUTLOG: print(c)
open(P, 'w').write(s[:i] + json.dumps(S, separators=(',', ':')) + s[j:])
