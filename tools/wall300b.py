import cv2, numpy as np
DMAX=18   # half the thickest wall (0.6 m external) at 300 dpi
def masks(c):
    b,g,r=[c[...,i].astype(np.int16) for i in range(3)]
    mx=np.maximum(np.maximum(r,g),b); mn=np.minimum(np.minimum(r,g),b)
    col=((mx-mn>=18)&(mx>=150)) | ((mx-mn>=7)&(mn>=150)&(mx<=240)) | ((mx-mn<8)&(mn>=198)&(mx<=222))   # department fills, incl. the pale beige/sage ones
    col=cv2.morphologyEx(col.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))>0
    W=((mn>=244)&(mx-mn<12)).astype(np.uint8)
    core=cv2.morphologyEx(W,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(21,21)))
    X=core.copy(); K=cv2.getStructuringElement(cv2.MORPH_CROSS,(3,3))
    for _ in range(13): X=cv2.dilate(X,K)&W
    BW=X>0
    return col,BW,mn
def classify(c):
    col,BW,mn=masks(c)
    bnd=col|BW; cand=(~bnd).astype(np.uint8)
    D=cv2.distanceTransform(cand,cv2.DIST_L2,5)
    thick=cv2.dilate((D>DMAX).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*DMAX+3,2*DMAX+3)))>0
    corem=((D>=2.6)&~thick).astype(np.uint8)
    wall=(cv2.dilate(corem,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))>0)&(cand>0)&~thick
    light=(mn>=200)
    n,lab,st,_=cv2.connectedComponentsWithStats(wall.astype(np.uint8),8)
    lf=np.bincount(lab.ravel(),weights=light.ravel(),minlength=n)/np.maximum(1,st[:,4])
    keep=np.zeros(n,bool)
    for i in range(1,n):
        x,y,w,h,a=st[i]; lo,sh=max(w,h),max(1,min(w,h))
        shape_ok= a>=1500 or lo>=60 or (lo>=3*sh and a>=120)
        keep[i]=shape_ok and lf[i]>=0.25
    return keep[lab], bnd
if __name__=='__main__':
    import sys
    im=cv2.imread(sys.argv[1]); x0,y0,w,h=[int(v) for v in sys.argv[2:6]]
    c=im[y0:y0+h,x0:x0+w]; wall,bnd=classify(c)
    vis=c.copy(); vis[wall]=(0,0,255)
    cv2.imwrite(sys.argv[6],vis)
