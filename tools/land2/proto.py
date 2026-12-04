import numpy as np, cv2, json
from PIL import Image
from scipy import ndimage as ndi
Image.MAX_IMAGE_PIXELS = None
a = np.asarray(Image.open('/home/claude/land/landhi.png').convert('RGB')).astype(np.int16)
U0, V0, U1, V1 = 1300, 300, 6300, 2800
a = a[V0:V1, U0:U1]
L = a.mean(2); mn = a.min(2); mx = a.max(2); sat = mx - mn
white = (mn >= 236)
dark = (L < 205) & (sat < 40)          # line-work: black lines, grey kerbs
op = cv2.morphologyEx(dark.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)).astype(bool)
barrier = op | (~white & ~dark)          # thick lines and any colour
fill = ~barrier
np.save('fill.npy', fill); np.save('white.npy', white)
lab, n = ndi.label(fill)
np.save('lab.npy', lab); print(n)
