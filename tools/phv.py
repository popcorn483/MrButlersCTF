import json, numpy as np, cv2, sys
RES=0.0254; X0,X1,Z0,Z1=-38.0,23.0,-37.5,-4.5
W=int((X1-X0)/RES); H=int((Z1-Z0)/RES)
L00=cv2.imread('L00_200-1.png'); L01=cv2.imread('L01_200-1.png'); REG=json.load(open('ph_reg.json'))
def grab(img,ox,oz): return cv2.warpAffine(img,np.float32([[1,0,ox],[0,1,oz]]),(W,H),flags=cv2.WARP_INVERSE_MAP|cv2.INTER_LINEAR,borderValue=(255,255,255))
IM={-5.4:grab(L00,(X0+133.99)/RES,(Z0+167.96)/RES)}
for y,k in ((0.0,'PH00'),(5.4,'PH01')):
    r=REG[k]; IM[y]=grab(L01,r['x0px']+(X0-r['xw'])/RES,r['z0px']+(Z0-r['zw'])/RES)
C=json.load(open('/tmp/cols.json'))
reach=json.load(open('/tmp/reach.json')) if len(sys.argv)>1 else []
GR,RX0,RZ0=0.25,-190,-270; RNZ=round((45+270)/GR)
out=[]
for y,c in IM.items():
    ov=c.copy()
    P=lambda x,z:((x-X0)/RES,(z-Z0)/RES)
    for k in C:
        b,t=k[7],k[8]
        if not (b<y+1<t): continue
        if k[0]: _,cx,cz,hw,hd,cca,csa=k[:7]; pts=[P(cx+lx*cca+lz*csa,cz-lx*csa+lz*cca) for lx,lz in ((-hw,-hd),(hw,-hd),(hw,hd),(-hw,hd))]
        else: _,a0,b0,a1,b1=k[:5]; pts=[P(a0,b0),P(a1,b0),P(a1,b1),P(a0,b1)]
        cv2.fillPoly(ov,[np.int32(pts)],(0,0,255))
    c=cv2.addWeighted(ov,0.5,c,0.5,0)
    bit=1 if y<-1 else (2 if y<1 else 4)
    for v in reach:
        if not (v&bit): continue
        q=v//8; i=q//RNZ; j=q%RNZ; px,pz=P(RX0+i*GR,RZ0+j*GR)
        if 0<=px<W and 0<=pz<H: cv2.circle(c,(int(px),int(pz)),3,(0,170,0),-1)
    for gx in range(int(X0),int(X1)+1):
        X=int((gx-X0)/RES); cv2.line(c,(X,0),(X,10 if gx%5 else 25),(255,0,0),2)
        if gx%5==0: cv2.putText(c,str(gx),(X+3,40),0,1.0,(255,0,0),2)
    for gz in range(int(Z0),int(Z1)+1):
        Z=int((gz-Z0)/RES); cv2.line(c,(0,Z),(10 if gz%5 else 25,Z),(255,0,0),2)
        if gz%5==0: cv2.putText(c,str(gz),(30,Z+8),0,1.0,(255,0,0),2)
    cv2.putText(c,'y=%s'%y,(W-200,60),0,1.5,(0,0,0),3)
    out.append(cv2.resize(c,(1200,int(1200*H/W))))
cv2.imwrite('/tmp/phv.png',np.vstack(out))
