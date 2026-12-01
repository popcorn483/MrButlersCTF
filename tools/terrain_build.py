# Ground levels from the civil engineers' drainage layout (OCSC 0502, 1:500): the topographic survey spot levels, registered to the
# world (civ_reg.json). Height grid in cm above +71.20 (new build Level 00), 2 m cells; -32768 where the survey has no points.
import json, math, base64, numpy as np, cv2
from scipy.spatial import cKDTree
L=json.load(open('civ_levels.json'))
s=open('/home/claude/mrbutlersctf/replica/data/school.js').read(); D=json.loads(s[s.index('BC.SCHOOL = ')+12:s.rindex('; })')])
# building footprints (+1.5 m): survey points there are roofs and floors, not ground
K=2; O=np.array([-220.,-360.]); m=np.zeros((900,800),np.uint8)
for p in D['parts']:
    a=p['ang']; ca,sa=math.cos(a),math.sin(a)
    for Lv in p['levels']:
        for r in Lv['floor']+Lv['walls']:
            q=np.array([(x*ca+z*sa,-x*sa+z*ca) for x,z in ((r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3]))])
            cv2.fillPoly(m,[np.int32((q-O)*K)],1)
m=cv2.dilate(m,np.ones((7,7),np.uint8))
pts=[]
for x,z,v,lab,sz in L:
    if 'IL' in lab or 'CL' in lab or sz>7 or v>76.5 or v<42: continue
    if len(str(v).split('.')[1])>2: continue
    i=int((x-O[0])*K); j=int((z-O[1])*K)
    if 0<=i<m.shape[1] and 0<=j<m.shape[0] and m[j,i]: continue
    pts.append((x,z,v))
P=np.array(pts); print('survey points used',len(P))
X0,Z0,ST,W,H=-220,-360,2.0,200,240
gx,gz=np.meshgrid(X0+np.arange(W)*ST,Z0+np.arange(H)*ST)
T=cKDTree(P[:,:2]); d,ix=T.query(np.c_[gx.ravel(),gz.ravel()],k=8)
w=1/np.maximum(d,0.5)**2; hv=(P[ix,2]*w).sum(1)/w.sum(1)
hv=(hv-71.2)*100
sm=lambda e0,e1,x:np.clip((x-e0)/(e1-e0),0,1)**2*(3-2*np.clip((x-e0)/(e1-e0),0,1))
conf=((1-sm(8,26,d[:,0]))*255).astype(np.uint8).reshape(240,200)
# the new build's ground storey (Level 00): the ground is made up to it round the building (1 m full, fading out by 8 m)
nb=np.zeros((900,800),np.uint8)
for p in D['parts']:
    if p['kind']!='nb': continue
    a=p['ang']; ca,sa=math.cos(a),math.sin(a); Lv=p['levels'][0]
    for r in Lv['floor']+Lv['walls']:
        q=np.array([(x*ca+z*sa,-x*sa+z*ca) for x,z in ((r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3]))])
        cv2.fillPoly(nb,[np.int32((q-O)*K)],1)
dist=cv2.distanceTransform((1-nb).astype(np.uint8),cv2.DIST_L2,5)/K
pad=np.zeros((240,200),np.uint8)
for j in range(240):
    for i in range(200):
        x=X0+i*ST; z=Z0+j*ST; ii=int((x-O[0])*K); jj=int((z-O[1])*K)
        dd=dist[jj,ii] if 0<=ii<800 and 0<=jj<900 else 99
        pad[j,i]=int(255*(1-sm(1,8,dd)))
hv=hv.reshape(H,W).astype(np.int16)
print('confident cells',(conf>128).mean(),'pad cells',(pad>0).mean())
json.dump({'x0':X0,'z0':Z0,'step':ST,'w':W,'h':H,'d':base64.b64encode(hv.tobytes()).decode(),'c':base64.b64encode(conf.tobytes()).decode(),'p':base64.b64encode(pad.tobytes()).decode()},open('out/hgt.json','w'))
