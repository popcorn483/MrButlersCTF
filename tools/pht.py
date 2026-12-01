import json, numpy as np, cv2, math, sys
from ph300 import images,X0,Z0,RES
IM=images(); C=json.load(open('/tmp/cols.json')); reach=json.load(open('/tmp/reach.json'))
GR,RX0,RZ0=0.25,-190,-270; RNZ=round((45+270)/GR)
def tile(y,x0,x1,z0,z1,out):
    c=IM[y][int((z0-Z0)/RES):int((z1-Z0)/RES),int((x0-X0)/RES):int((x1-X0)/RES)].copy(); ov=c.copy()
    P=lambda x,z:((x-x0)/RES,(z-z0)/RES)
    for k in C:
        if not (k[7]<y+1<k[8]): continue
        if k[0]: _,cx,cz,hw,hd,cca,csa=k[:7]; pts=[P(cx+lx*cca+lz*csa,cz-lx*csa+lz*cca) for lx,lz in ((-hw,-hd),(hw,-hd),(hw,hd),(-hw,hd))]
        else: _,a0,b0,a1,b1=k[:5]; pts=[P(a0,b0),P(a1,b0),P(a1,b1),P(a0,b1)]
        cv2.fillPoly(ov,[np.int32(pts)],(0,0,255))
    c=cv2.addWeighted(ov,0.45,c,0.55,0)
    bit=1 if y<-1 else (2 if y<1 else 4)
    for v in reach:
        if v&bit:
            q=v//8; i=q//RNZ; j=q%RNZ; px,pz=P(RX0+i*GR,RZ0+j*GR)
            if 0<=px<c.shape[1] and 0<=pz<c.shape[0]: cv2.circle(c,(int(px),int(pz)),3,(0,170,0),-1)
    for gx in range(math.ceil(x0),int(x1)+1):
        X=int((gx-x0)/RES); cv2.line(c,(X,0),(X,c.shape[0]),(255,0,0),1); cv2.putText(c,str(gx),(X+2,12),0,0.4,(255,0,0),1)
    for gz in range(math.ceil(z0),int(z1)+1):
        Z=int((gz-z0)/RES); cv2.line(c,(0,Z),(c.shape[1],Z),(255,0,0),1); cv2.putText(c,str(gz),(2,Z-2),0,0.4,(255,0,0),1)
    cv2.imwrite(out,c)
a=sys.argv[1:]; tile(float(a[0]),*map(float,a[1:5]),a[5])
