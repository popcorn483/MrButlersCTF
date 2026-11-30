# drawing + traced walls (red) + game space rects (blue) + plan doors (green) for a part/level and local window
import json, math, sys, numpy as np, cv2
RES=0.0254
pid=sys.argv[1]; y=float(sys.argv[2]); x0,z0,x1,z1=map(float,sys.argv[3:7]); out=sys.argv[7]
IMG={-5.4:'L00_200-1.png',0.0:'L01_200-1.png'}; OFF={-5.4:(0,0),0.0:(384,206)}
import subprocess
src=open('/home/claude/mrbutlersctf/game/js/plan.js').read(); PL=json.loads(src[src.index('BC.PLAN = ')+10:src.rindex('; })')])
p=[q for q in PL['parts'] if q['id']==pid][0]; a=p['frame'][2]; ca,sa=math.cos(a),math.sin(a)
L=[l for l in p['levels'] if abs(l['y']-y)<0.01][0]
g0=cv2.imread(IMG[y],cv2.IMREAD_GRAYSCALE); ox,oy=OFF[y]
def S(lx,lz): wx=lx*ca+lz*sa; wz=-lx*sa+lz*ca; return ((wx+133.99)/RES-ox,(wz+167.96)/RES-oy)
W=int((x1-x0)/RES); H=int((z1-z0)/RES)
s00=np.array(S(x0,z0)); su=np.array(S(x0+RES,z0))-s00; sv=np.array(S(x0,z0+RES))-s00
M=np.array([[su[0],sv[0],s00[0]],[su[1],sv[1],s00[1]]])
g=cv2.warpAffine(g0,M,(W,H),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderValue=255)
im=cv2.cvtColor(g,cv2.COLOR_GRAY2BGR)
P=lambda X,Z:(int((X-x0)/RES),int((Z-z0)/RES))
for r in L['rects']: cv2.rectangle(im,P(r[0],r[1]),P(r[2],r[3]),(255,120,0),2); cv2.putText(im,(r[5] if len(r)>5 else '') or r[4],P(r[0]+0.3,r[1]+0.8),cv2.FONT_HERSHEY_SIMPLEX,0.6,(255,0,0),1)
ov=im.copy()
for w in L.get('walls',[]): cv2.rectangle(ov,P(w[0],w[1]),P(w[2],w[3]),(0,0,255),-1)
im=cv2.addWeighted(ov,0.6,im,0.4,0)
for d in L.get('doors',[]): cv2.circle(im,P(d[0],d[1]),12,(0,200,0),3)
cv2.imwrite(out,cv2.resize(im,(min(W,1400),int(H*min(W,1400)/W))))
