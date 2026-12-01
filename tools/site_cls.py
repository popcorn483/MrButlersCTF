# Site surfaces from the architects' Proposed Site Plan 04, registered to the world (osm2world affine): 1 m world raster of classes
import json, numpy as np, cv2
T=json.load(open('osm2world.json')); Ai=np.array(T['Ai']); b=np.array(T['b']); A=np.linalg.inv(Ai); K=1/0.4997
im=cv2.imread('site04.png').astype(np.int16)
X0,X1,Z0,Z1=-420,520,-640,420; RES=1.0
W=int((X1-X0)/RES); H=int((Z1-Z0)/RES)
# world -> site px: px*K = A@w + b  => px = (A@w+b)/K
M=np.zeros((2,3)); M[:, :2]=A*RES; M[:,2]=A@np.array([X0,Z0])+b
sm=cv2.warpAffine(im.astype(np.float32),M,(W,H),flags=cv2.WARP_INVERSE_MAP|cv2.INTER_LINEAR,borderValue=(255,255,255))
cv2.imwrite('out/site_world.png',np.clip(sm,0,255).astype(np.uint8))
json.dump({'X0':X0,'Z0':Z0,'res':RES},open('out/site_world.json','w'))
print(W,H)
