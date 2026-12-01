import cv2,numpy as np,sys
im=cv2.imread('L00_300-1.png')
x0,y0,w,h=[int(v) for v in sys.argv[1:5]]; out=sys.argv[5]
c=im[y0:y0+h,x0:x0+w]
b,g,r=[c[...,i].astype(int) for i in range(3)]
mx=np.maximum(np.maximum(r,g),b); mn=np.minimum(np.minimum(r,g),b)
W=((mn>=246)&(mx-mn<10)).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(W,4)
dt=cv2.distanceTransform(W,cv2.DIST_L2,3)
mxd=np.zeros(n); 
import scipy.ndimage as ndi
mxd=ndi.maximum(dt,lab,index=np.arange(n))
cls=np.zeros(n,np.uint8)  # 0 bg,1 wall,2 furn,3 big
for i in range(1,n):
    a=st[i,4]
    if a>200000: cls[i]=3
    elif mxd[i]<=9.5 and mxd[i]>=2.0: cls[i]=1
    else: cls[i]=2
vis=c.copy()
m=cls[lab]
vis[m==1]=(0,0,255); vis[m==2]=(0,200,0); vis[m==3]=(255,200,150)
cv2.imwrite(out,vis)
