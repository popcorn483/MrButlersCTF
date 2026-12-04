import numpy as np, cv2, json
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
U0, V0 = 1300, 300; K = 5.906
fill = np.load('fill.npy'); white = np.load('white.npy'); H, W = fill.shape
# building footprints (game) into plan pixels, grown 0.6 m
foot = np.load('foot.npy')               # rows z (-470 + 0.5 j), cols x (-170 + 0.5 i)
vv, uu = np.mgrid[0:H, 0:W]
zz = (uu + U0 - 4550) / K - 5.85; xx = (1632.5 - (vv + V0)) / K - 8.39
ci = np.floor((xx + 170) / 0.5).astype(int); cj = np.floor((zz + 470) / 0.5).astype(int)
ok = (ci >= 0) & (ci < 670) & (cj >= 0) & (cj < 1420)
fp = np.zeros((H, W), bool); fp[ok] = foot[cj[ok], ci[ok]] > 0
fp = cv2.dilate(fp.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))).astype(bool)
# paper: open white more than 8 m from any mark (line-work counts as a mark)
dt = ndi.distance_transform_edt(white)
core = dt > 8 * K
paper = ndi.distance_transform_edt(~core) < 8 * K
works = np.load('works.npy')
cand = fill & ~paper & ~fp & works
lab, n = ndi.label(cand)
seeds = json.load(open('seeds.json')); keep = set()
def px(x, z): return (int(4550 + K * (z + 5.85)) - U0, int(1632.5 - K * (x + 8.39)) - V0)
for name, x, z in seeds:
    u, v = px(x, z); win = lab[v-8:v+9, u-8:u+9]; ls = win[win > 0]
    if len(ls): l = np.bincount(ls).argmax(); keep.add(int(l)); print(name, l, (lab == l).sum())
    else: print(name, 'MISS')
road = np.isin(lab, list(keep))
road = cv2.morphologyEx(road.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)).astype(bool)
np.save('road.npy', road)
img = np.asarray(Image.open('/home/claude/land/landhi.png').convert('RGB'))[V0:V0+H, U0:U0+W].copy()
img[road] = (img[road] * 0.3 + np.array([255, 0, 255]) * 0.7).astype(np.uint8)
img[paper & ~road] = (img[paper & ~road] * 0.7 + np.array([0, 200, 255]) * 0.3).astype(np.uint8)
im = Image.fromarray(img); s = 0.3; im = im.resize((int(W * s), int(H * s))); d = ImageDraw.Draw(im)
for name, x, z in seeds: u, v = px(x, z); d.ellipse([u*s-4, v*s-4, u*s+4, v*s+4], outline=(0, 0, 255), width=2); d.text((u*s+5, v*s-5), name, fill=(0, 0, 200))
im.save('road_view.png')
