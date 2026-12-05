# Portora House: every door swing the sheets draw (Dec 2026). A swing is a quarter circle of about the leaf's width about the hinge,
# the open leaf drawn as a straight line from the hinge, and nothing else inside it (the floor the door sweeps is kept clear); the
# hinge stands at a jamb, and the closed leaf spans the doorway to the other jamb (or to the other leaf of a pair). Found by matching
# quarter rings over the sheet's line-work (black and blue: the new partitions and their doors are drawn in blue), refined at full
# resolution, and kept only with a drawn leaf, a clear sweep, a jamb behind the hinge, an open doorway and a jamb (or a second leaf)
# at its far end - stair treads, window frames, furniture and hatching fail one or more of these.
# Writes /tmp/wa/ph_swings.json {y: [{hinge, R, leaf: unit vector, shut: unit vector}]}.
import json, math, sys, numpy as np, cv2
PLANS = '/home/claude/plans/out'; DS = 2; OUT = {}; DBG = '--dbg' in sys.argv; MINR = 0.58
AT = [float(v) for v in sys.argv[sys.argv.index('--at') + 1:]] if '--at' in sys.argv else None
P = '/home/claude/mrbutlersctf/replica/data/school.js'
s_ = open(P).read(); i_ = s_.index('BC.SCHOOL = ') + 12; j_ = s_.rindex('; })'); S = json.loads(s_[i_:j_])
LV = {L['y']: L for L in [p for p in S['parts'] if p['id'] == 'ph'][0]['levels']}
for key, y in (('ph_-5.4', 0.0), ('ph_0.0', 2.81), ('ph_5.4', 7.58)):
    if AT and abs(AT[0] - y) > 0.01: continue
    d = np.load('%s/%s.npz' % (PLANS, key)); X0, Z0, R0 = float(d['X0']), float(d['Z0']), float(d['res'])
    im = cv2.imread('%s/%s.jpg' % (PLANS, key)); H, Wd = im.shape[:2]
    mn = im.min(axis=2)
    ink = (mn < 176).astype(np.uint8)   # (the swings are drawn in a light grey line: wall fill is 192)
    thick = cv2.morphologyEx(ink, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    thin = ink & (1 - cv2.dilate(thick, np.ones((3, 3), np.uint8)))
    inkD = cv2.dilate(ink, np.ones((5, 5), np.uint8)); inkD2 = cv2.dilate(ink, np.ones((7, 7), np.uint8)); ink3 = cv2.dilate(ink, np.ones((3, 3), np.uint8))
    # the walls as built (every wall and screen of this storey, drawn on the sheet's grid) and as drawn (the sheet's filled walls)
    BW = np.zeros((H, Wd), np.uint8)
    for w in LV[y]['walls'] + LV[y]['glass']:
        cv2.rectangle(BW, (int((w[0] - X0) / R0), int((w[1] - Z0) / R0)), (int(math.ceil((w[2] - X0) / R0)), int(math.ceil((w[3] - Z0) / R0))), 1, -1)
    WALL = d['wall'].astype(np.uint8) | BW
    WM = WALL | cv2.dilate(thick, np.ones((3, 3), np.uint8))   # (a jamb: wall, or a heavy line)
    WMs = WALL | thick
    t2 = cv2.resize(thin.astype(np.float32), (Wd // DS, H // DS), interpolation=cv2.INTER_AREA); t2 = (t2 > 0.05).astype(np.float32)
    t2D = cv2.dilate(t2, np.ones((5, 5), np.uint8))
    foot = cv2.dilate(cv2.resize(d['foot'].astype(np.uint8), (Wd // DS, H // DS), interpolation=cv2.INTER_NEAREST), np.ones((41, 41), np.uint8))
    R = R0 * DS; best = np.zeros(t2.shape, np.float32); arg = np.zeros(t2.shape + (2,), np.int16)
    for rp in ([] if AT else range(int(MINR / R) - 1, int(1.2 / R) + 1)):
        for q in range(4):
            K = np.zeros((2 * rp + 3, 2 * rp + 3), np.float32)
            for t in np.radians(np.linspace(q * 90 + 10, q * 90 + 80, 80)):
                K[int(round(rp + 1 + rp * math.sin(t))), int(round(rp + 1 + rp * math.cos(t)))] = 1
            sc = cv2.filter2D(t2D, -1, K, borderType=cv2.BORDER_CONSTANT) / K.sum()
            m = sc > best; best[m] = sc[m]; arg[m, 0] = rp; arg[m, 1] = q
    cand = (best >= 0.75) & (foot > 0) & (best == cv2.dilate(best, np.ones((5, 5), np.uint8)))
    ys, xs = np.nonzero(cand); order = np.argsort(-best[ys, xs])
    def fr(arr, pts):
        n = k = 0
        for u, v in pts:
            u, v = int(round(u)), int(round(v))
            if 0 <= v < arr.shape[0] and 0 <= u < arr.shape[1]: n += 1; k += arr[v, u] > 0
        return k / max(1, n)
    m5 = 0.05 / R0; res = []
    def evalc(xx, yy, rp, q, why=None):
        a0 = math.radians(q * 90); e0 = (math.cos(a0), math.sin(a0)); e1 = (math.cos(a0 + math.pi / 2), math.sin(a0 + math.pi / 2))
        # refine: hinge within 10 cm, radius within 10 cm, at full resolution (vectorised)
        TT = np.linspace(a0 + 0.17, a0 + math.pi / 2 - 0.17, 40); g = np.arange(-0.1, 0.101, 0.025) / R0
        DU, DV, RR = np.meshgrid(g, g, np.arange(rp * R - 0.1, rp * R + 0.101, 0.025) / R0, indexing='ij')
        HU = (xx + 0.5) * DS + DU; HV = (yy + 0.5) * DS + DV
        PU = np.rint(HU[..., None] + RR[..., None] * np.cos(TT)).astype(int); PV = np.rint(HV[..., None] + RR[..., None] * np.sin(TT)).astype(int)
        ok = (PU >= 0) & (PU < Wd) & (PV >= 0) & (PV < H)
        PVc, PUc = np.clip(PV, 0, H - 1), np.clip(PU, 0, Wd - 1)
        SC = (inkD[PVc, PUc] * ok).sum(-1) / np.maximum(1, ok.sum(-1))
        SC3 = (ink3[PVc, PUc] * ok).sum(-1) / np.maximum(1, ok.sum(-1))
        # (the drawn leaf: a straight line from the hinge along one edge - scored with the arc, so the hinge lands on the leaf's line)
        SS = np.linspace(0.15, 0.9, 16); LF = []
        for e in (e0, e1):
            QU = np.clip(np.rint(HU[..., None] + RR[..., None] * SS * e[0]).astype(int), 0, Wd - 1); QV = np.clip(np.rint(HV[..., None] + RR[..., None] * SS * e[1]).astype(int), 0, H - 1)
            LF.append(ink3[QV, QU].mean(-1))
        OBJ = SC + SC3 + 0.75 * np.maximum(LF[0], LF[1])
        k = np.unravel_index(np.argmax(OBJ), OBJ.shape); ac, hu, hv, Rf = float(SC[k]), float(HU[k]), float(HV[k]), float(RR[k])
        M = {'arc': round(ac, 2), 'R': round(Rf * R0, 2), 'h': (round(X0 + hu * R0, 2), round(Z0 + hv * R0, 2))}
        if ac < 0.85 or Rf * R0 < MINR: return None, M, hu, hv
        sw = [(hu + Rf * rr * math.cos(t), hv + Rf * rr * math.sin(t)) for rr in np.linspace(0.25, 0.85, 7) for t in np.linspace(a0 + 0.3, a0 + math.pi / 2 - 0.3, 9)]
        M['ink'] = round(fr(inkD, sw), 2); M['wall'] = round(fr(WALL, sw), 2)
        clear = 1 - max(M['ink'], M['wall'])
        if clear < 0.88: return None, M, hu, hv
        l0 = fr(inkD2, [(hu + e0[0] * Rf * s, hv + e0[1] * Rf * s) for s in np.linspace(0.15, 0.9, 25)])
        l1 = fr(inkD2, [(hu + e1[0] * Rf * s, hv + e1[1] * Rf * s) for s in np.linspace(0.15, 0.9, 25)])
        M['l'] = (round(l0, 2), round(l1, 2)); oks = []
        for leaf, shut, lf, sh in ((e0, e1, l0, l1), (e1, e0, l1, l0)):   # (which edge is the open leaf: the one that passes)
            if lf < 0.8: continue
            jamb = fr(WM, [(hu - shut[0] * m5 * a_ - leaf[0] * m5 * b_, hv - shut[1] * m5 * a_ - leaf[1] * m5 * b_) for a_ in (0.6, 1.2, 2.0, 3.0) for b_ in (0.6, 1.5, 3.0, 4.5)])
            dwc = 1 - fr(WMs, [(hu + shut[0] * Rf * a_ - leaf[0] * m5 * b_, hv + shut[1] * Rf * a_ - leaf[1] * m5 * b_) for a_ in np.linspace(0.25, 0.75, 6) for b_ in (1.5, 3.0)])
            far = max(fr(WM, [(hu + shut[0] * Rf * a_ - leaf[0] * m5 * b_, hv + shut[1] * Rf * a_ - leaf[1] * m5 * b_) for b_ in (0.6, 1.5, 3.0)]) for a_ in list(np.arange(0.95, 1.3, 0.04)) + list(np.arange(1.9, 2.3, 0.04)))
            M.setdefault('t', []).append((shut, round(jamb, 2), round(dwc, 2), round(far, 2)))
            if jamb >= 0.5 and dwc >= 0.7 and far >= 0.66: oks.append((sh, leaf, shut, lf, jamb, dwc, far))
        if not oks: return None, M, hu, hv
        oks.sort(key=lambda o: o[0]); sh, leaf, shut, lf, jamb, dwc, far = oks[0]
        return {'_u': hu, '_v': hv, 'hinge': [round(X0 + hu * R0, 3), round(Z0 + hv * R0, 3)], 'R': round(Rf * R0, 3), 'leaf': [round(leaf[0]), round(leaf[1])], 'shut': [round(shut[0]), round(shut[1])],
                'arc': round(ac, 2), 'clear': round(clear, 2), 'lf': round(lf, 2), 'sh': round(sh, 2), 'jamb': round(jamb, 2), 'dw': round(dwc, 2), 'far': round(far, 2)}, M, hu, hv
    if AT and abs(AT[0] - y) < 0.01:   # (debug: every quadrant and radius about a point)
        ax, az = AT[1], AT[2]; xx0, yy0 = int((ax - X0) / R), int((az - Z0) / R)
        if len(AT) > 3:   # (a given radius and quadrant)
            print(evalc(xx0, yy0, int(round(AT[3] / R)), int(AT[4]))[:2]); sys.exit()
        for q in range(4):
            bestm = None
            for dx in range(-3, 4, 3):
                for dy in range(-3, 4, 3):
                    for rp in range(int(MINR / R), int(1.2 / R) + 1, 2):
                        rec, M, _, _ = evalc(xx0 + dx, yy0 + dy, rp, q)
                        sc_ = M['arc'] + (1 if rec else 0) + (0.5 if 'l' in M else 0)
                        if bestm is None or sc_ > bestm[0]: bestm = (sc_, M, rec is not None)
            print('q', q, bestm)
        sys.exit()
    for idx in order:
        yy, xx = ys[idx], xs[idx]; rp, q = int(arg[yy, xx, 0]), int(arg[yy, xx, 1])
        hu0, hv0 = (xx + 0.5) * DS, (yy + 0.5) * DS
        if any(math.hypot(hu0 - r['_u'], hv0 - r['_v']) * R0 < 0.3 for r in res): continue
        rec, M, hu, hv = evalc(xx, yy, rp, q)
        if rec is None: continue
        if any(math.hypot(hu - r['_u'], hv - r['_v']) * R0 < 0.35 for r in res): continue
        res.append(rec)
    OUT[y] = res; print(key, y, len(res), 'swings', flush=True)
    if DBG:
        ov = im.copy()
        for r in res:
            hu, hv = r['_u'], r['_v']; Rf = r['R'] / R0
            cv2.circle(ov, (int(hu), int(hv)), 12, (0, 170, 0), -1)
            cv2.line(ov, (int(hu), int(hv)), (int(hu + r['shut'][0] * Rf), int(hv + r['shut'][1] * Rf)), (0, 0, 255), 10)
        f = d['foot']; yy, xx = np.nonzero(f[::10, ::10]); x0, x1, y0, y1 = xx.min() * 10, xx.max() * 10, yy.min() * 10, yy.max() * 10
        c = ov[max(0, y0 - 60):y1 + 60, max(0, x0 - 60):x1 + 60]; hw = c.shape[1] // 3; hh = c.shape[0] // 2
        for nm, cc in (('A', c[:hh + 100, :hw + 100]), ('B', c[:hh + 100, hw - 100:2 * hw + 100]), ('C', c[:hh + 100, 2 * hw - 100:]), ('D', c[hh - 100:, :hw + 100]), ('E', c[hh - 100:, hw - 100:2 * hw + 100]), ('F', c[hh - 100:, 2 * hw - 100:])):
            cv2.imwrite('/tmp/wa/phs_%s_%s.png' % (y, nm), cv2.resize(cc, None, fx=1800 / cc.shape[1], fy=1800 / cc.shape[1]))
    for r in res: r.pop('_u'); r.pop('_v')
json.dump(OUT, open('/tmp/wa/ph_swings.json', 'w'))
