# Trees for Portora Hill from the architects' Proposed Site Plan 04: 'Existing Woodland' (light green, traced by colour), the dotted
# grass-green banks (hand-traced polygons), and the retained/proposed parkland trees on the lawns (scattered)
import json, numpy as np, random
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
T=json.load(open('osm2world.json')); Ai=np.array(T['Ai']); b=np.array(T['b']); A=np.linalg.inv(Ai)
K=1/0.4997
def s2w(px,py): w=Ai@(np.array([px*K,py*K])-b); return float(w[0]),float(w[1])
im=np.array(Image.open('site04.png').convert('RGB')).astype(float); H,Wd=im.shape[:2]
sm=ndi.uniform_filter(im,(7,7,1)); wood=np.linalg.norm(sm-np.array([183,208,140]),axis=2)<28
wood[:, :int(390*K)]=False; wood=ndi.binary_closing(wood,iterations=6)
def poly_mask(P):
    m=Image.new('L',(Wd,H),0); ImageDraw.Draw(m).polygon([(x*K,y*K) for x,y in P],fill=1); return np.array(m).astype(bool)
DENSE=[  # dotted bank woodland (small-plan px)
 [(162,170),(196,166),(300,247),(376,305),(300,372),(230,290),(215,300),(232,375),(212,388),(198,330)],
 [(250,428),(268,428),(318,500),(340,600),(372,640),(360,655),(330,640),(300,560),(272,500),(250,460)],
 [(495,445),(507,445),(527,535),(512,545)],
 [(470,560),(510,540),(545,540),(560,580),(555,640),(545,680),(505,690),(470,640),(455,610)]]
SCAT=[  # parkland lawns with retained and new trees
 [(300,600),(460,575),(470,640),(500,690),(560,700),(560,725),(470,725),(400,700),(330,660)],   # front lawns / teardrop
 [(215,300),(235,290),(300,372),(330,440),(320,470),(250,420),(225,380)],                        # beside the hairpin drive
 [(160,400),(250,420),(262,450),(230,455),(180,420)]]                                            # by Lough Shore Road
dense=wood.copy(); dense|=poly_mask(DENSE[1])          # existing woodland + the wooded bank down to Lough Shore Road
meadow=np.zeros_like(dense)
for P in (DENSE[0],DENSE[2],DENSE[3]): meadow|=poly_mask(P)   # dotted meadow banks: grass with scattered trees (as in the video)
meadow&=~dense
scat=np.zeros_like(dense)
for P in SCAT: scat|=poly_mask(P)
scat&=~dense; scat&=~meadow
random.seed(7); out=[]
def sample(mask,step,keep,sc=(2.0,3.0)):
    for py in range(0,H,step):
        for px in range(0,Wd,step):
            jx=px+random.uniform(0,step); jy=py+random.uniform(0,step); ix,iy=int(jx),int(jy)
            if ix<Wd and iy<H and mask[iy,ix] and random.random()<keep:
                w=Ai@(np.array([jx,jy])-b); out.append([round(float(w[0]),1),round(float(w[1]),1),round(random.uniform(*sc),2)])
# site px is 0.648 m: woodland every ~7.5 m, parkland every ~22 m
sample(dense,12,0.92); n1=len(out); sample(meadow,40,0.45,(1.8,2.8)); sample(scat,30,0.6,(1.8,2.8))
# the teardrop front lawn (inside the drive's ring): a dozen big parkland trees, clear of the road
from matplotlib.path import Path
RING=[[-67.5,88],[-72.3,55.3],[-77.1,36.1],[-78.7,19.2],[-78.7,11.3],[-37.3,8.6],[-0.2,5.4],[30.1,8.5],[17.3,25.5],[-1.7,41.5],[-29.3,61.7],[-53.2,76.6]]
pth=Path(RING); tr=[]
def segd(p,a,b):
    a=np.array(a);b=np.array(b);p=np.array(p);t=np.clip(np.dot(p-a,b-a)/np.dot(b-a,b-a),0,1); return np.linalg.norm(p-a-(b-a)*t)
tries=0
while len(tr)<13 and tries<5000:
    tries+=1; p=(random.uniform(-80,32),random.uniform(5,90))
    if not pth.contains_point(p): continue
    if min(segd(p,RING[i],RING[(i+1)%len(RING)]) for i in range(len(RING)))<9: continue
    if any(np.hypot(p[0]-q[0],p[1]-q[1])<14 for q in tr): continue
    if np.hypot(p[0]+22,p[1]-22)<8: continue   # the flagpole
    tr.append(p)
for p in tr: out.append([round(p[0],1),round(p[1],1),round(random.uniform(2.2,3.0),2)])
# and nothing else on the teardrop lawn
out=[t for t in out if not (pth.contains_point((t[0],t[1])) and [t[0],t[1]] not in [[round(p[0],1),round(p[1],1)] for p in tr])]
print('woods',n1,'parkland',len(out)-n1)
js="/* Trees on Portora Hill from the architects' Proposed Site Plan 04 (existing woodland, the wooded banks and the parkland trees). [x,z,scale] in world metres. */\n(function (BC) { BC.TREES = "+json.dumps(out,separators=(',',':'))+"; })(window.BC = window.BC || {});\n"
open('/home/claude/mrbutlersctf/game/js/trees.js','w').write(js)
ov=Image.open('site04.png').convert('RGB'); d=ImageDraw.Draw(ov)
for x,z,s in out:
    p=A@np.array([x,z])+b; d.ellipse([p[0]-2,p[1]-2,p[0]+2,p[1]+2],fill=(255,0,0))
ov.crop((250,300,1200,1500)).resize((475,600)).save('/home/claude/trees_ov.png')
