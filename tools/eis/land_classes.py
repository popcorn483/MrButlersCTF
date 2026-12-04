# Classes over the whole map from the aerial mosaic (0.5 m, world grid [z][x]): water, tree canopy, roofs (buildings), hard
# (roads, yards), field grass - and from them: the river/lough signed distance, tree crowns, building footprints.
import numpy as np, json, math, cv2
from scipy import ndimage as ndi
from PIL import Image
img = np.load('/home/claude/sat/mosaic/world.npy').astype(np.float32)
H, W = img.shape[:2]; X0, Z0, R = -420, -720, 0.5
Rr, G, B = img[..., 0], img[..., 1], img[..., 2]; L = img.mean(2); mx = img.max(2); mn = img.min(2); sat = mx - mn
sd = np.sqrt(np.maximum(ndi.uniform_filter(L * L, 9) - ndi.uniform_filter(L, 9) ** 2, 0))
green = (G > Rr + 4) & (G > B)
water = (L < 40) & (sd < 7) & (sat < 32)
water = ndi.binary_opening(ndi.binary_closing(water, iterations=4), iterations=4)
lab, n = ndi.label(water); sz = ndi.sum(water, lab, range(1, n + 1)); keep = np.zeros(n + 1, bool); keep[1:] = sz > 8000; water = keep[lab]
canopy = green & ~water & (((sd > 9) & (L < 95)) | (L < 42))
canopy = ndi.binary_opening(ndi.binary_closing(canopy, iterations=2), iterations=2)
lab, n = ndi.label(canopy); sz = ndi.sum(canopy, lab, range(1, n + 1)); keep = np.zeros(n + 1, bool); keep[1:] = sz > 40; canopy = keep[lab]
# roofs: not green, not water, mid-tones with some colour or structure, compact
notg = ~green & ~water & (L > 45)
cls = np.zeros((H, W), np.uint8)          # 0 grass, 1 canopy, 2 water, 3 hard/roof candidate
cls[notg] = 3; cls[canopy] = 1; cls[water] = 2
np.save('/home/claude/sat/mosaic/cls.npy', cls)
# water: signed distance (m), + land / - water
dl = ndi.distance_transform_edt(~water) * R; dw = ndi.distance_transform_edt(water) * R
np.save('/home/claude/sat/mosaic/water_sdf.npy', np.where(water, -dw, dl).astype(np.float32))
pal = np.array([[110, 170, 90], [30, 90, 40], [40, 80, 180], [170, 160, 150]], np.uint8)
Image.fromarray(np.flipud(pal[cls].transpose(1, 0, 2))).resize((W // 2, H // 2)).save('/home/claude/sat/mosaic/cls_view.png')
print({k: int((cls == k).sum()) for k in range(4)})
