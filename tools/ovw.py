import cv2,numpy as np,sys
im=cv2.imread(sys.argv[1]); M=cv2.imread(sys.argv[2],0)
x0,y0,x1,y1=[int(v) for v in sys.argv[3:7]]; out=sys.argv[7]; wpx=int(sys.argv[8]) if len(sys.argv)>8 else 1400
c=im[y0:y1,x0:x1].copy(); m=M[y0:y1,x0:x1]>0
ov=c.copy(); ov[m]=(0,0,255); c=cv2.addWeighted(ov,0.6,c,0.4,0)
s=wpx/c.shape[1]; cv2.imwrite(out,cv2.resize(c,(wpx,int(c.shape[0]*s)),interpolation=cv2.INTER_AREA))
