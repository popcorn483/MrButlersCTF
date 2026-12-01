import cv2, numpy as np, sys
from wall300b import classify
src,out=sys.argv[1],sys.argv[2]
im=cv2.imread(src); H,W=im.shape[:2]
M=np.zeros((H,W),np.uint8); T=2000; MG=200
for y in range(0,H,T):
    for x in range(0,W,T):
        ya,yb=max(0,y-MG),min(H,y+T+MG); xa,xb=max(0,x-MG),min(W,x+T+MG)
        c=im[ya:yb,xa:xb]
        if (c.min(axis=2)<200).mean()<0.002: continue
        w,_=classify(c)
        M[y:min(H,y+T),x:min(W,x+T)]=w[y-ya:y-ya+min(T,H-y),x-xa:x-xa+min(T,W-x)]*255
cv2.imwrite(out,M); print(out,(M>0).sum())
