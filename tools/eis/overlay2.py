import json, math, subprocess
from PIL import Image, ImageDraw
from geo import *
S = json.loads(subprocess.check_output(['node', '-e', "global.window={};require('/home/claude/mrbutlersctf/replica/js/estate.js');require('/home/claude/mrbutlersctf/replica/data/lane_trees.js');var B=window.BC;console.log(JSON.stringify({s:B.ESTATE_SITES,pads:B.ESTATE_PADS,lt:B.LANE_TREES}))"]))
def rect(cx, cz, hw, hd, a):
    c, s = math.cos(a), math.sin(a); return [[cx + p[0]*c + p[1]*s, cz - p[0]*s + p[1]*c] for p in [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]]]
ims = []
for fr in ['bing18n', 'bing18', 'bing18s']:
    im = Image.open('/home/claude/sat/eis/%s.jpg' % fr).convert('RGB'); d = ImageDraw.Draw(im); P = lambda w: tuple(w2px(fr, w))
    d.line([P(w) for w in LANE], fill=(255, 0, 0), width=1)
    for p in S['s']['pitches']:
        d.polygon([P(q) for q in rect(p['x'], p['z'], p['X'], p['Z'], p['a'])], outline=(255, 0, 255))
        d.polygon([P(q) for q in rect(p['x'], p['z'], p['s'][0], p['s'][1], p['a'])], outline=(160, 0, 160))
    for pad in S['pads'][5:]: d.polygon([P(q) for q in pad[0]], outline=(0, 160, 255))
    for t in S['lt']['trees']:
        q = P(t[:2]); r = t[2] * 2.0 / 0.4264; d.ellipse([q[0]-r, q[1]-r, q[0]+r, q[1]+r], outline=(255, 255, 0))
    d.polygon([P(q) for q in S['lt']['region']], outline=(255, 128, 0))
    ims.append(im.crop((380, 66, 1180, 744)))
W = Image.new('RGB', (800 * 3 + 20, 678), 'white')
for i, im in enumerate(ims): W.paste(im, (i * 810, 0))
W.save('/home/claude/sat/eis/ov_new.png')
