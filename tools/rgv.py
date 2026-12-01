# replica check: the replica's walls (red), glazing (blue) and stairs (green) over the colour drawing, world frame
import cv2, numpy as np, json, sys, math
y=float(sys.argv[1]); x0,z0,x1,z1=map(float,sys.argv[2:6]); out=sys.argv[6]; wpx=int(sys.argv[7]) if len(sys.argv)>7 else 1400
RES=0.0254/1.5
sheet,off=('L00i-1.png',(0,0)) if y<1 else ('L01i-1.png',(576,309))
im=cv2.imread(sheet)
M=np.float32([[1,0,(x0+133.99)/RES-off[0]],[0,1,(z0+167.96)/RES-off[1]]])
Wp=int((x1-x0)/RES); Hp=int((z1-z0)/RES)
c=cv2.warpAffine(im,M,(Wp,Hp),flags=cv2.WARP_INVERSE_MAP|cv2.INTER_LINEAR,borderValue=(255,255,255)); ov=c.copy()
P=lambda wx,wz:((wx-x0)/RES,(wz-z0)/RES)
COLS={1:(0,0,255),2:(255,0,0),5:(0,170,0)}
for k in json.load(open('/tmp/rcols.json')):
    kind,cx,cz,hw,hd,ca,sa,b,t=k
    if not (b<y+1<t): continue
    pts=[P(cx+lx*ca+lz*sa,cz-lx*sa+lz*ca) for lx,lz in ((-hw,-hd),(hw,-hd),(hw,hd),(-hw,hd))]
    cv2.fillPoly(ov,[np.int32(pts)],COLS.get(kind,(0,0,0)))
c=cv2.addWeighted(ov,0.5,c,0.5,0)
import os
if os.path.exists('/tmp/rreach.json'):
    bit=1 if y<1 else (2 if y<6 else 4)
    for x,z,f in json.load(open('/tmp/rreach.json')):
        if f&bit and x0<=x<=x1 and z0<=z<=z1: cv2.circle(c,(int((x-x0)/RES),int((z-z0)/RES)),4,(0,170,0),-1)
for gx in range(math.ceil(x0/5)*5,int(x1)+1,5):
    X=int((gx-x0)/RES); cv2.line(c,(X,0),(X,30),(255,0,0),3); cv2.putText(c,str(gx),(X+4,55),0,1.6,(255,0,0),3)
for gz in range(math.ceil(z0/5)*5,int(z1)+1,5):
    Z=int((gz-z0)/RES); cv2.line(c,(0,Z),(30,Z),(255,0,0),3); cv2.putText(c,str(gz),(40,Z+12),0,1.6,(255,0,0),3)
s=wpx/c.shape[1]; cv2.imwrite(out,cv2.resize(c,(wpx,int(c.shape[0]*s)),interpolation=cv2.INTER_AREA))
