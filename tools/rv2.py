# reachability overlay: drawing in the wing frame + game colliders (red) + cells the walk test reached (green dots) at this floor
import cv2, numpy as np, json, math, sys
from exact_walls_lib import local_img, PARTS, SHEETS, RES3
pid=sys.argv[1]; y=float(sys.argv[2]); PARTS.setdefault('w0',{'frame':[0,0,0]}); x0,z0,x1,z1=map(float,sys.argv[3:7]); out=sys.argv[7]; wpx=int(sys.argv[8]) if len(sys.argv)>8 else 1400
X0,Z0,G=-190,-270,0.25; NZ=round((45+270)/G)
cells=json.load(open('/tmp/reach.json')); bit=1 if y<-1 else (2 if y<1 else 4)
C=json.load(open('/tmp/cols.json'))
sheet,off=SHEETS[y]; im=cv2.imread(sheet); ang=PARTS[pid]['frame'][2]; ca,sa=math.cos(ang),math.sin(ang)
Wp=int((x1-x0)/RES3); Hp=int((z1-z0)/RES3); c=local_img(im,ang,x0,z0,Wp,Hp,off); ov=c.copy()
def P(wx,wz): lx=wx*ca-wz*sa; lz=wx*sa+wz*ca; return ((lx-x0)/RES3,(lz-z0)/RES3)
for k in C:
    b,t=k[7],k[8]
    if not (b<y+1<t): continue
    if k[0]: _,cx,cz,hw,hd,cca,csa=k[:7]; pts=[P(cx+lx*cca+lz*csa,cz-lx*csa+lz*cca) for lx,lz in ((-hw,-hd),(hw,-hd),(hw,hd),(-hw,hd))]
    else: _,a0,b0,a1,b1=k[:5]; pts=[P(a0,b0),P(a1,b0),P(a1,b1),P(a0,b1)]
    cv2.fillPoly(ov,[np.int32(pts)],(0,0,255))
c=cv2.addWeighted(ov,0.5,c,0.5,0)
for v in cells:
    if not (v&bit): continue
    q=v//8; i=q//NZ; j=q%NZ; px,pz=P(X0+i*G,Z0+j*G)
    if 0<=px<Wp and 0<=pz<Hp: cv2.circle(c,(int(px),int(pz)),3,(0,170,0),-1)
for gx in range(math.ceil(x0),int(x1)+1):
    X=int((gx-x0)/RES3); cv2.line(c,(X,0),(X,14 if gx%5 else 34),(255,0,0),3)
    if gx%5==0: cv2.putText(c,str(gx),(X+4,52),cv2.FONT_HERSHEY_SIMPLEX,1.5,(255,0,0),3)
for gz in range(math.ceil(z0),int(z1)+1):
    Z=int((gz-z0)/RES3); cv2.line(c,(0,Z),(14 if gz%5 else 34,Z),(255,0,0),3)
    if gz%5==0: cv2.putText(c,str(gz),(40,Z+12),cv2.FONT_HERSHEY_SIMPLEX,1.5,(255,0,0),3)
s=wpx/c.shape[1]; cv2.imwrite(out,cv2.resize(c,(wpx,int(c.shape[0]*s)),interpolation=cv2.INTER_AREA))
