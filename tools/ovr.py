# replica vs drawing, in a part's own frame: python3 ovr.py ph 0.0 out.png [x0 z0 x1 z1]
import cv2, numpy as np, json, sys, math
pid=sys.argv[1]; lv=sys.argv[2]; out=sys.argv[3]
LV={'nb':{'-5.4':0.0,'0.0':3.76},'ph':{'-5.4':0.0,'0.0':3.76,'5.4':8.53},'sh':{'-5.4':0.0,'0.0':3.76}}
y=LV[pid[:2]][lv]
c=cv2.imread('out/%s_%s.jpg'%(pid,lv)); d=np.load('out/%s_%s.npz'%(pid,lv)); X0=float(d['X0']); Z0=float(d['Z0']); R=float(d['res']); ang=float(d['ang'])
ca,sa=math.cos(ang),math.sin(ang)
def P(wx,wz): lx=wx*ca-wz*sa; lz=wx*sa+wz*ca; return ((lx-X0)/R,(lz-Z0)/R)
ov=c.copy(); COLS={1:(0,0,255),2:(255,0,0),5:(0,170,0),7:(0,200,255)}
for k in json.load(open('/tmp/rcols.json')):
    kind,cx,cz,hw,hd,cca,csa,b,t=k
    if not (b<y+1<t): continue
    pts=[P(cx+lx*cca+lz*csa,cz-lx*csa+lz*cca) for lx,lz in ((-hw,-hd),(hw,-hd),(hw,hd),(-hw,hd))]
    cv2.fillPoly(ov,[np.int32(pts)],COLS[kind])
c=cv2.addWeighted(ov,0.5,c,0.5,0)
bit=1 if y<1 else (2 if y<6 else 4)
for x,z,f in json.load(open('/tmp/rreach.json')):
    if f&bit:
        px,pz=P(x,z)
        if 0<=px<c.shape[1] and 0<=pz<c.shape[0]: cv2.circle(c,(int(px),int(pz)),4,(0,170,0),-1)
if len(sys.argv)>4:
    x0,z0,x1,z1=map(float,sys.argv[4:8]); c=c[int((z0-Z0)/R):int((z1-Z0)/R),int((x0-X0)/R):int((x1-X0)/R)]
s=1400/c.shape[1]; cv2.imwrite(out,cv2.resize(c,(1400,int(c.shape[0]*s)),interpolation=cv2.INTER_AREA))
