import numpy as np, json, sys
from PIL import Image, ImageDraw
U0, V0 = 1300, 300; K = 5.906
lab = np.load('lab.npy')
def px(x, z): return (int(4550 + K * (z + 5.85)) - U0, int(1632.5 - K * (x + 8.39)) - V0)
seeds = json.load(open('seeds.json'))
keep = set()
for name, x, z in seeds:
    u, v = px(x, z); l = lab[v, u]
    if l == 0:   # nudge to the nearest fill pixel
        ys, xs = np.nonzero(lab[v-6:v+7, u-6:u+7]); 
        if len(ys): l = lab[v-6+ys[0], u-6+xs[0]]
    print(name, (x, z), 'label', l, 'size', (lab == l).sum() if l else 0); keep.add(int(l))
keep.discard(0)
road = np.isin(lab, list(keep)); np.save('road.npy', road)
img = np.asarray(Image.open('/home/claude/land/landhi.png').convert('RGB'))[V0:V0+lab.shape[0], U0:U0+lab.shape[1]].copy()
img[road] = (img[road] * 0.3 + np.array([255, 0, 255]) * 0.7).astype(np.uint8)
im = Image.fromarray(img); s = 0.3; im = im.resize((int(im.size[0] * s), int(im.size[1] * s))); d = ImageDraw.Draw(im)
for name, x, z in seeds: u, v = px(x, z); d.ellipse([u*s-4, v*s-4, u*s+4, v*s+4], outline=(0, 0, 255), width=2); d.text((u*s+5, v*s-5), name, fill=(0, 0, 200))
im.save('road_view.png')
