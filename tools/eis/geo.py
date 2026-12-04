import json, math, numpy as np
T = json.load(open('/home/claude/plans/osm2world.json')); Ai = np.array(T['Ai']); b = np.array(T['b']); A = np.linalg.inv(Ai)
G = (54.34964, -7.65273)
def W(p): s = np.array([p[0] / 0.648 + 1042, p[1] / 0.648 + 1437]); w = Ai @ (s - b); return [float(w[0]), float(w[1])]
def ll2w(lat, lon): return W(((lon - G[1]) * 111320 * math.cos(math.radians(lat)), -(lat - G[0]) * 111132))
FR = {'bing20': ((54.35428, -7.65918), 784, 405, 0.1066), 'houses20': ((54.35365, -7.65815), 784, 405, 0.1066),
      'bing18': ((54.354, -7.6595), 784, 405, 0.4264), 'bing18s': ((54.3528, -7.6582), 784, 405, 0.4264), 'bing18n': ((54.3552, -7.6599), 784, 405, 0.4264),
      'riv0': ((54.3509, -7.6515), 784, 405, 0.4264), 'riv1': ((54.3526, -7.6525), 784, 405, 0.4264), 'riv2': ((54.3545, -7.6552), 784, 405, 0.4264),
      'riv3': ((54.3556, -7.6585), 784, 405, 0.4264), 'school18': ((54.35151, -7.65458), 784, 405, 0.4264)}
def px2w(fr, px, py):
    c, cx, cy, m = FR[fr]
    return ll2w(c[0] - (py - cy) * m / 111132, c[1] + (px - cx) * m / (111320 * math.cos(math.radians(c[0]))))
def w2px(fr, w):
    c, cx, cy, m = FR[fr]; s = A @ np.array(w) + b; x = (s[0] - 1042) * 0.648; z = (s[1] - 1437) * 0.648
    lat = G[0] - z / 111132; lon = G[1] + x / (111320 * math.cos(math.radians(lat)))
    return (cx + (lon - c[1]) * 111320 * math.cos(math.radians(c[0])) / m, cy - (lat - c[0]) * 111132 / m)
LANE = [[-24.5,-600.7],[-28.8,-584.1],[-48.6,-521.1],[-83.4,-356.2],[-105.8,-263.3],[-115.1,-218.5],[-122.6,-207.9],[-127.7,-204.1],[-130.4,-203.6]]
