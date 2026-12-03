# review tiles for the audit flags: the plan sheet at the flag's storey, the model's walkable cells (green) and walls (blue), the flag (red ring)
import json, math, numpy as np, cv2
M = json.load(open('/tmp/audit_model.json')); W, H, S, X0, Z0 = M['w'], M['h'], M['n'], M['x0'], M['z0']; LV = M['lv']
s = np.array(M['s'], np.float32).reshape(H, W, 3); wl = np.array(M['wall'], np.uint8).reshape(H, W)
R = json.load(open('/tmp/audit/review.json')); SHEET = {-4.15: '-10.8', 0: '-5.4', 4.15: '0.0'}
SH = {}
def sheet(pid, lv):
    k = (pid, lv)
    if k not in SH: d = np.load('/home/claude/plans/out/%s_%s.npz' % k); SH[k] = (cv2.imread('/home/claude/plans/out/%s_%s.jpg' % k), float(d['ang']), float(d['res']), float(d['X0']), float(d['Z0']), d['mine'])
    return SH[k]
T = 360; RAD = 9.0; K = T / (2 * RAD)
tiles = []
for f in R:
    lv = f['lv'];
    if lv not in SHEET: img = np.full((T, T, 3), 200, np.uint8); cv2.putText(img, '%d %s %s %.1f,%.1f' % (f['id'], f['kind'], f.get('part', ''), f['x'], f['z']), (5, 20), 0, 0.5, (0, 0, 255), 1); tiles.append(img); continue
    lvs = SHEET[lv]; best = None
    for pid in ('nb0', 'nb1'):
        img, a, res, px0, pz0, mine = sheet(pid, lvs); lx = f['x'] * math.cos(a) - f['z'] * math.sin(a); lz = f['x'] * math.sin(a) + f['z'] * math.cos(a)
        i, j = int((lx - px0) / res), int((lz - pz0) / res)
        inside = 0 <= i < mine.shape[1] and 0 <= j < mine.shape[0]
        if (inside and mine[j, i]) or best is None: best = (pid, a, res, px0, pz0, img) if (inside and mine[j, i]) or best is None else best
        if inside and mine[j, i]: break
    pid, a, res, px0, pz0, img = best; ca, sa = math.cos(a), math.sin(a)
    # world tile -> sheet pixels: affine
    src = []; dst = []
    for (u, v) in ((0, 0), (T, 0), (0, T)):
        wx = f['x'] - RAD + u / K; wz = f['z'] - RAD + v / K; lx = wx * ca - wz * sa; lz = wx * sa + wz * ca
        src.append([(lx - px0) / res, (lz - pz0) / res]); dst.append([u, v])
    Mx = cv2.getAffineTransform(np.float32(src), np.float32(dst)); tile = cv2.warpAffine(img, Mx, (T, T), flags=cv2.INTER_AREA, borderValue=(255, 255, 255))
    k = LV.index(lv); ov = tile.copy()
    for jj in range(H):
        z = Z0 + (jj + 0.5) * S
        if abs(z - f['z']) > RAD: continue
        for ii in range(W):
            x = X0 + (ii + 0.5) * S
            if abs(x - f['x']) > RAD: continue
            u, v = int((x - f['x'] + RAD) * K), int((z - f['z'] + RAD) * K); r = int(S * K / 2)
            if (wl[jj, ii] >> k) & 1: cv2.rectangle(ov, (u - r, v - r), (u + r, v + r), (200, 120, 0), -1)
            elif abs(s[jj, ii, k] - lv) < 0.45: cv2.rectangle(ov, (u - r, v - r), (u + r, v + r), (120, 220, 120), -1)
    tile = cv2.addWeighted(tile, 0.55, ov, 0.45, 0)
    if 'box' in f:
        b = f['box']; cv2.rectangle(tile, (int((b[0] - f['x'] + RAD) * K) - 3, int((b[1] - f['z'] + RAD) * K) - 3), (int((b[2] - f['x'] + RAD) * K) + 3, int((b[3] - f['z'] + RAD) * K) + 3), (0, 0, 255), 2)
    else: cv2.circle(tile, (T // 2, T // 2), 14, (0, 0, 255), 2)
    cv2.rectangle(tile, (0, 0), (T, 18), (255, 255, 255), -1); cv2.putText(tile, '#%d %s L%s %s (%.1f,%.1f) %s' % (f['id'], f['kind'], lv, pid, f['x'], f['z'], f.get('surf', '')), (3, 13), 0, 0.42, (0, 0, 200), 1)
    tiles.append(tile)
for m in range(0, len(tiles), 12):
    g = tiles[m:m + 12]
    while len(g) % 4: g.append(np.full((T, T, 3), 255, np.uint8))
    rows = [np.hstack(g[i:i + 4]) for i in range(0, len(g), 4)]; cv2.imwrite('/tmp/audit/rev%02d.jpg' % (m // 12), np.vstack(rows))
print(len(tiles))
