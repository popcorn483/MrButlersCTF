import json, math, subprocess, sys, base64, numpy as np, geo
from PIL import Image, ImageDraw
S = json.loads(subprocess.check_output(['node', '-e', "global.window={};require('/home/claude/mrbutlersctf/replica/js/estate.js');var B=window.BC;console.log(JSON.stringify({s:B.ESTATE_SITES,pads:B.ESTATE_PADS}))"]))
src = open('/home/claude/mrbutlersctf/game/js/site.js').read(); SITE = json.loads(src[src.index('BC.SITE = ') + 10:src.rindex('; })')])
def rect(cx, cz, hw, hd, a):
    c, s = math.cos(a), math.sin(a); return [[cx + p[0]*c + p[1]*s, cz - p[0]*s + p[1]*c] for p in [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]]]
q = np.frombuffer(base64.b64decode(SITE['water']), np.uint8).reshape(SITE['n'], SITE['n']).astype(float); D = (q - 128) * 2
extra = json.loads(sys.argv[2]) if len(sys.argv) > 2 else []
for fr in sys.argv[1].split(','):
    im = Image.open('/home/claude/sat/eis/%s.jpg' % fr).convert('RGB'); d = ImageDraw.Draw(im); P = lambda w: tuple(geo.w2px(fr, w))
    c, cx, cy, m = geo.FR[fr]
    # water edge
    for py in range(70, 744, 3):
        for px in range(0, 1568, 3):
            lat = c[0] - (py - cy) * m / 111132; lon = c[1] + (px - cx) * m / (111320 * math.cos(math.radians(c[0])))
            w = geo.ll2w(lat, lon); i = (w[0] + 720) / 5 - 0.5; j = (w[1] + 720) / 5 - 0.5
            i0, j0 = int(i), int(j)
            if 0 <= i0 < 287 and 0 <= j0 < 287:
                tx, tz = i - i0, j - j0; v = (D[j0, i0] * (1 - tx) + D[j0, i0 + 1] * tx) * (1 - tz) + (D[j0 + 1, i0] * (1 - tx) + D[j0 + 1, i0 + 1] * tx) * tz
                if abs(v) < 1.2: d.point((px, py), fill=(0, 200, 255))
    for key, col in [('towpath', (255, 128, 0)), ('castleLane', (255, 0, 0)), ('a46', (255, 0, 0)), ('gateDrive', (255, 0, 255))]:
        d.line([P(p) for p in SITE[key] if key != 'towpath'] if key != 'towpath' else [P(p) for p in SITE['feat']['towpath']], fill=col, width=2)
    for pad in S['pads']: d.polygon([P(q) for q in pad[0]], outline=(255, 255, 0))
    for b in S['s']['boat']: d.polygon([P(q) for q in rect(b['x'], b['z'], b['w'] / 2, b['l'] / 2, b['a'])], outline=(255, 255, 255))
    for pl in extra: d.line([P(p) for p in pl], fill=(0, 255, 0), width=2)
    im.save('/home/claude/sat/eis/ove_%s.png' % fr)
