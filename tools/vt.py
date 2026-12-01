# verification tile: the colour drawing in the wing's frame, the game's exact wall rectangles in translucent red
import cv2, numpy as np, json, math, sys
from exact_walls_lib import local_img, PARTS, SHEETS, RES3
pid=sys.argv[1]; y=float(sys.argv[2]); x0,z0,x1,z1=map(float,sys.argv[3:7]); out=sys.argv[7]; wpx=int(sys.argv[8]) if len(sys.argv)>8 else 1400
WE=json.load(open(sys.argv[9] if len(sys.argv)>9 else 'walls_exact.json'))
sheet,off=SHEETS[y]; im=cv2.imread(sheet)
Wp=int((x1-x0)/RES3); Hp=int((z1-z0)/RES3)
c=local_img(im,PARTS[pid]['frame'][2],x0,z0,Wp,Hp,off)
ov=c.copy()
for key,colr in (('rects',(0,0,255)),('glass',(255,0,0))):
    for r in WE[pid][str(y)].get(key,[]):
        cc=colr if key=='glass' or not r[4] else (0,120,255)
        cv2.rectangle(ov,(int((r[0]-x0)/RES3),int((r[1]-z0)/RES3)),(int((r[2]-x0)/RES3)-1,int((r[3]-z0)/RES3)-1),cc,-1)
c=cv2.addWeighted(ov,0.55,c,0.45,0)
g=c.copy()
for gx in range(math.ceil(x0),int(x1)+1):
    X=int((gx-x0)/RES3); cv2.line(g,(X,0),(X,c.shape[0]),(255,160,0) if gx%5 else (255,0,0),2)
for gz in range(math.ceil(z0),int(z1)+1):
    Z=int((gz-z0)/RES3); cv2.line(g,(0,Z),(c.shape[1],Z),(255,160,0) if gz%5 else (255,0,0),2)
c=cv2.addWeighted(g,0.25,c,0.75,0)
# 1 m grid ticks for reading coordinates
for gx in range(math.ceil(x0),int(x1)+1):
    X=int((gx-x0)/RES3); cv2.line(c,(X,0),(X,12 if gx%5 else 30),(255,0,0),2)
    if gx%5==0: cv2.putText(c,str(gx),(X+3,45),cv2.FONT_HERSHEY_SIMPLEX,1.2,(255,0,0),2)
for gz in range(math.ceil(z0),int(z1)+1):
    Z=int((gz-z0)/RES3); cv2.line(c,(0,Z),(12 if gz%5 else 30,Z),(255,0,0),2)
    if gz%5==0: cv2.putText(c,str(gz),(35,Z+10),cv2.FONT_HERSHEY_SIMPLEX,1.2,(255,0,0),2)
s=wpx/c.shape[1]; cv2.imwrite(out,cv2.resize(c,(wpx,int(c.shape[0]*s)),interpolation=cv2.INTER_AREA))
