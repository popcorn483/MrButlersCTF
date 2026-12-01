# Portora House from the architects' drawings: Level -01 (true position, L00 sheet), PH_GA_Level_00 and _01 (L01 sheet, registered
# on the shared outside walls). Masonry walls are solid grey on these drawings; rooms are the white spaces between them, named after
# the existing game rooms they overlap. Output game/js/ph_plan.js.
import json, math, re, subprocess, numpy as np, cv2
from scipy import ndimage as ndi
from skimage.segmentation import watershed
from skimage.feature import peak_local_max
RES=0.0254; G=0.5
X0,X1,Z0,Z1=-38.0,23.0,-37.5,-4.5
W=int((X1-X0)/RES); H=int((Z1-Z0)/RES)
L00=cv2.imread('L00_200-1.png',cv2.IMREAD_GRAYSCALE); L01=cv2.imread('L01_200-1.png',cv2.IMREAD_GRAYSCALE); REG=json.load(open('ph_reg.json'))
def grab(img,ox,oz): return cv2.warpAffine(img,np.float32([[1,0,ox],[0,1,oz]]),(W,H),flags=cv2.WARP_INVERSE_MAP|cv2.INTER_LINEAR,borderValue=255)
IMGS={-5.4:grab(L00,(X0+133.99)/RES,(Z0+167.96)/RES)}
for y,k in ((0.0,'PH00'),(5.4,'PH01')):
    r=REG[k]; IMGS[y]=grab(L01,r['x0px']+(X0-r['xw'])/RES,r['z0px']+(Z0-r['zw'])/RES)
# the existing game rooms (names, uses, stairs, doors) from school.js
src=subprocess.run(['node','-e',"global.window=global;require('/home/claude/mrbutlersctf/game/js/plan.js');require('/home/claude/mrbutlersctf/game/js/school.js');var p=BC.SCHOOL.parts.find(q=>q.id==='ph');console.log(JSON.stringify(p))"],capture_output=True,text=True).stdout
OLDPH=json.loads(src)
OLD={L['y']:L for L in OLDPH['levels']}
U=lambda x:int(round((x-X0)/RES)); V=lambda z:int(round((z-Z0)/RES))
# the stairs as drawn: the service stair by the WCs runs through all three floors; the main (curved) staircase and the south-west
# stair go from the ground floor to the first floor   [x0,z0,x1,z1, side the flights start from, floors with flights]
STAIRS=[[-17.4,-24.6,-15.0,-20.8,'S',(-5.4,0.0)],[-9.0,-21.0,-4.5,-16.0,'S',(0.0,)],[-35.5,-9.5,-31.0,-5.8,'N',(0.0,)]]
levels=[]
for y in (-5.4,0.0,5.4):
    g=IMGS[y]
    wallm=((g>95)&(g<215)).astype(np.uint8); wallm=cv2.morphologyEx(wallm,cv2.MORPH_OPEN,np.ones((7,7),np.uint8))
    wl,wn=ndi.label(wallm); ws=ndi.sum(wallm,wl,range(1,wn+1))*RES*RES   # masonry is one connected network; chairs and tables are small blobs
    wallm=np.isin(wl,[i+1 for i,a in enumerate(ws) if a>=1.5]).astype(np.uint8)
    ink=(g<235).astype(np.uint8)
    fpB=ndi.binary_fill_holes(cv2.morphologyEx(wallm,cv2.MORPH_CLOSE,np.ones((71,71),np.uint8)))   # inside the masonry (door gaps bridged)
    fp=ndi.binary_fill_holes(cv2.morphologyEx(np.maximum(ink,wallm),cv2.MORPH_CLOSE,np.ones((31,31),np.uint8)))
    fp=cv2.morphologyEx(fp.astype(np.uint8),cv2.MORPH_OPEN,np.ones((61,61),np.uint8))>0
    # keep the house itself: the component(s) overlapping the old Portora House footprint (or, below ground, its walls)
    oldm=np.zeros((H,W),np.uint8)
    for r in OLD[0]['rects']: oldm[max(0,V(r[1])):V(r[3]),max(0,U(r[0])):U(r[2])]=1
    lab,n=ndi.label(fp); keep=[k for k in range(1,n+1) if (oldm[lab==k]).mean()>0.5 and (lab==k).sum()*RES*RES>20]
    fp=np.isin(lab,keep)
    lvm=np.zeros((H,W),np.uint8)
    for r in OLD.get(y,OLD[0])['rects']: lvm[max(0,V(r[1])):V(r[3]),max(0,U(r[0])):U(r[2])]=1
    fp&=cv2.dilate(lvm,np.ones((31,31),np.uint8))>0                 # the house as the game has it (its outline is right to a metre)
    fp&=cv2.dilate(fpB.astype(np.uint8),np.ones((25,25) if y>=0 else (61,61),np.uint8))>0   # only within the masonry (not the courtyard behind; below ground not 'Portora House above')
    if y>=0:   # the two front porticos (between the pavilions and the centre block) are open, columns only: the doors are at their backs
        for px0,px1 in ((-26.5,-19.2),(5.8,12.9)): fp[V(-9.95):,U(px0):U(px1)]=False
    bd=ndi.distance_transform_edt(fp)*RES
    free=fp&~(cv2.dilate(wallm,np.ones((5,5),np.uint8))>0)
    dist=ndi.distance_transform_edt(free)
    pk=peak_local_max(dist,min_distance=110,threshold_abs=28,labels=free.astype(np.uint8))
    markers=np.zeros((H,W),np.int32)
    for i,(v,u) in enumerate(pk): markers[v,u]=i+1
    regs=watershed(-dist,markers,mask=free)
    _,(iy,ix)=ndi.distance_transform_edt(regs==0,return_indices=True); full=np.where(fp,regs[iy,ix],0)
    # name each space after the old room it overlaps most (same floor; below ground: plain storerooms / passages)
    ref=OLD.get(y) or None; info={}
    for k in range(1,len(pk)+1):
        m=full==k; area=m.sum()*RES*RES
        if area<1.0: continue
        best=None; bo=0
        if ref:
            for r in ref['rects']:
                o=m[max(0,V(r[1])):V(r[3]),max(0,U(r[0])):U(r[2])].sum()
                if o>bo: bo=o; best=r
        if best and best[4] not in ('stair','void'):
            info[k]=[best[4]]+([best[5]] if len(best)>5 else [])+([best[6]] if len(best)>6 else [])
        else:
            vs,us=np.nonzero(m); w=(us.max()-us.min())*RES; h=(vs.max()-vs.min())*RES
            info[k]=['corr'] if min(w,h)<2.6 or max(w,h)/max(min(w,h),0.1)>3 else ['room','rm_phb%d'%k]
    # rectangles on the 0.5 m grid
    nx=int((X1-X0)/G); nz=int((Z1-Z0)/G); cell=np.zeros((nz,nx),np.int32)
    for j in range(nz):
        for i in range(nx):
            v,u=V(Z0+(j+0.5)*G),U(X0+(i+0.5)*G); k=full[min(v,H-1),min(u,W-1)]
            if k in info: cell[j,i]=k
    used=np.zeros_like(cell,bool); rects=[]
    for j in range(nz):
        for i in range(nx):
            k=cell[j,i]
            if k==0 or used[j,i]: continue
            i1=i
            while i1<nx and cell[j,i1]==k and not used[j,i1]: i1+=1
            j1=j+1
            while j1<nz and all(cell[j1,q]==k and not used[j1,q] for q in range(i,i1)): j1+=1
            used[j:j1,i:i1]=True; rects.append([X0+i*G,Z0+j*G,X0+i1*G,Z0+j1*G]+info[k])
    # the house's stair cores run through all three floors (flights from this floor up; open well on the top floor)
    def sub(r,c):
        x0,z0,x1,z1=r[:4]; a0,b0,a1,b1=c[:4]
        if a0>=x1 or a1<=x0 or b0>=z1 or b1<=z0: return [r]
        out=[]
        if b0>z0: out.append([x0,z0,x1,b0]+r[4:])
        if b1<z1: out.append([x0,b1,x1,z1]+r[4:])
        if a0>x0: out.append([x0,max(z0,b0),a0,min(z1,b1)]+r[4:])
        if a1<x1: out.append([a1,max(z0,b0),x1,min(z1,b1)]+r[4:])
        return [q for q in out if q[2]-q[0]>=0.5 and q[3]-q[1]>=0.5]
    sdoors=[]
    for s in STAIRS:
        if y not in s[5] and (y-5.4) not in s[5]: continue
        rects=[q for r in rects for q in sub(r,s)]
        rects.append(list(s[:4])+(['stair',s[4]] if y in s[5] else ['void']))
        cx=(s[0]+s[2])/2; cz=(s[1]+s[3])/2
        d={'N':[cx,s[1],s[2]-s[0]-0.3],'S':[cx,s[3],s[2]-s[0]-0.3],'W':[s[0],cz,s[3]-s[1]-0.3],'E':[s[2],cz,s[3]-s[1]-0.3]}[s[4]]
        o={'N':[0,-0.7],'S':[0,0.7],'W':[-0.7,0],'E':[0.7,0]}[s[4]]
        sdoors+= [d,[d[0]+o[0],d[1]+o[1],d[2]]]
    # walls: the grey masonry, as rectangles on a 0.1 m grid, except the outside walls (built with the facades, windows and doors)
    inner=(bd>0.9)
    wm=(wallm>0)&inner
    for s in STAIRS: wm[max(0,V(s[1])+6):V(s[3])-6,max(0,U(s[0])+6):U(s[2])-6]=False
    wm=cv2.erode(wm.astype(np.uint8),np.ones((9,9),np.uint8))>0   # 0.1 m off each face: doorways in the old masonry wide enough to walk through
    q=4; cw=cv2.resize(wm.astype(np.uint8),(W//q,H//q),interpolation=cv2.INTER_AREA)>0.45
    used=np.zeros_like(cw,bool); walls=[]
    for j in range(cw.shape[0]):
        for i in range(cw.shape[1]):
            if not cw[j,i] or used[j,i]: continue
            i1=i
            while i1<cw.shape[1] and cw[j,i1] and not used[j,i1]: i1+=1
            j1=j+1
            while j1<cw.shape[0] and cw[j1,i:i1].all() and not used[j1,i:i1].any(): j1+=1
            used[j:j1,i:i1]=True
            w=[X0+i*q*RES,Z0+j*q*RES,X0+i1*q*RES,Z0+j1*q*RES]
            if (w[2]-w[0])*(w[3]-w[1])>=0.05: walls.append([round(v,2) for v in w])
    doors=(OLD[y]['doors'] if y in OLD else [[8.5,-34.7,2.4]])+sdoors
    levels.append({'y':y,'h':5.4,'rects':rects,'doors':doors,'walls':walls,'gaps':[]})
    print('PH',y,'spaces',len(info),'rects',len(rects),'walls',len(walls),flush=True)
    dbg=cv2.cvtColor(g,cv2.COLOR_GRAY2BGR); rng=np.random.RandomState(2); cols=rng.randint(60,255,(len(pk)+2,3))
    dbg[full>0]=(dbg[full>0]*0.5+cols[full[full>0]]*0.5).astype(np.uint8)
    for w in walls: cv2.rectangle(dbg,(U(w[0]),V(w[1])),(U(w[2]),V(w[3])),(0,0,255),-1)
    cv2.imwrite('ph_%g.png'%y,cv2.resize(dbg,(W//3,H//3)))
js="/* Portora House floor plans from the architects' drawings (Level -01, PH_GA_Level_00, PH_GA_Level_01), traced by tools/gen_ph.py. */\n(function (BC) { BC.PH_PLAN = "+json.dumps({'levels':levels},separators=(',',':'))+"; })(window.BC = window.BC || {});\n"
open('/home/claude/mrbutlersctf/game/js/ph_plan.js','w').write(js); print(len(js),'bytes')
