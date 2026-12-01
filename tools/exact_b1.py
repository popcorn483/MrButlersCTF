# walls exactly as drawn: the hatched wall bodies of the architects' colour plans (300 dpi, text and vector overlays stripped),
# found in each wing's own frame, turned into wall rectangles (5 cm grid) - door openings are simply where the drawing has no wall
import cv2, numpy as np, json, math, sys, os
from wall300d import classify
RES3=0.0254/1.5; G=3*RES3
src=open('/home/claude/mrbutlersctf/game/js/plan.js').read(); PL=json.loads(src[src.index('BC.PLAN = ')+10:src.rindex('; })')])
PARTS={p['id']:p for p in PL['parts']}
SHEETS={-10.8:('/home/claude/b1/b1i-1.png',(0,0))}   # Level B1 (+68.00): same sheet frame as Level 00
B1EXT={'nb0':[[-87,-133,-29,-54]],'nb1':[[-74.91, -137.33, -44.07, -102.65], [-32.64, -123.42, -7.7, -104.26]]}   # where Level B1 is (read off the B1 sheet; wing frames)
OUT={}
def local_img(im, ang, X0, Z0, Wp, Hp, off):
    ca,sa=math.cos(ang),math.sin(ang)
    # sheet px of local (X0+u*R, Z0+v*R)
    def S(lx,lz): wx=lx*ca+lz*sa; wz=-lx*sa+lz*ca; return ((wx+133.99)/RES3-off[0],(wz+167.96)/RES3-off[1])
    s00=np.array(S(X0,Z0)); su=np.array(S(X0+RES3,Z0))-s00; sv=np.array(S(X0,Z0+RES3))-s00
    M=np.array([[su[0],sv[0],s00[0]],[su[1],sv[1],s00[1]]])
    return cv2.warpAffine(im,M,(Wp,Hp),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderValue=(255,255,255))
def rect_raster(rects, X0, Z0, Wp, Hp, ang_from=None, ang_to=None):
    m=np.zeros((Hp,Wp),np.uint8)
    for r in rects:
        pts=[(r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3])]
        if ang_from is not None:   # rect in another frame: to world, then into this frame
            ca,sa=math.cos(ang_from),math.sin(ang_from); cb,sb=math.cos(ang_to),math.sin(ang_to)
            pts=[(lx*ca+lz*sa,-lx*sa+lz*ca) for lx,lz in pts]; pts=[(wx*cb-wz*sb, wx*sb+wz*cb) for wx,wz in pts]
        cv2.fillPoly(m,[np.int32([((x-X0)/RES3,(z-Z0)/RES3) for x,z in pts])],1)
    return m
def merge_rects(cells, X0, Z0):
    H,W=cells.shape; out=[]; active={}
    for j in range(H+1):
        runs=set()
        if j<H:
            row=cells[j]; d=np.diff(np.concatenate(([0],row.astype(np.int8),[0])))
            runs=set(zip(np.flatnonzero(d==1).tolist(),np.flatnonzero(d==-1).tolist()))
        for k in list(active):
            if k not in runs: a,b=k; out.append([round(X0+a*G,3),round(Z0+active[k]*G,3),round(X0+b*G,3),round(Z0+j*G,3)]); del active[k]
        for k in runs:
            if k not in active: active[k]=j
    return out
def merge2(R):   # join side-by-side pieces with the same z-span
    R=sorted(R,key=lambda r:(r[1],r[3],r[0])); out=[]
    for r in R:
        if out and abs(out[-1][1]-r[1])<1e-6 and abs(out[-1][3]-r[3])<1e-6 and abs(out[-1][2]-r[0])<1e-6: out[-1][2]=r[2]
        else: out.append(list(r))
    return out
from wall300c import hatch
for y,(sheet,off) in SHEETS.items():
    im=cv2.imread(sheet)
    if os.path.exists(sheet+'.hatch.png'): HT=cv2.imread(sheet+'.hatch.png',0)
    else:
        H_,W_=im.shape[:2]; HT=np.zeros((H_,W_),np.uint8); T_=2000; M_=40
        for yy in range(0,H_,T_):
            for xx in range(0,W_,T_):
                ya,yb=max(0,yy-M_),min(H_,yy+T_+M_); xa,xb=max(0,xx-M_),min(W_,xx+T_+M_)
                h_=hatch(im[ya:yb,xa:xb]); HT[yy:min(H_,yy+T_),xx:min(W_,xx+T_)]=h_[yy-ya:yy-ya+min(T_,H_-yy),xx-xa:xx-xa+min(T_,W_-xx)]*255
        cv2.imwrite(sheet+'.hatch.png',HT)
    for pid in ('nb0','nb1'):
        p=PARTS[pid]; ang=p['frame'][2]; L={'rects':B1EXT[pid]}
        R=L['rects']; X0=min(min(r[0],r[2]) for r in R)-3; X1=max(max(r[0],r[2]) for r in R)+3; Z0=min(min(r[1],r[3]) for r in R)-3; Z1=max(max(r[1],r[3]) for r in R)+3
        X0=math.floor(X0/G)*G; Z0=math.floor(Z0/G)*G
        Wp=int((X1-X0)/RES3)//3*3; Hp=int((Z1-Z0)/RES3)//3*3
        c=local_img(im,ang,X0,Z0,Wp,Hp,off)
        ht=local_img(cv2.cvtColor(HT,cv2.COLOR_GRAY2BGR),ang,X0,Z0,Wp,Hp,off)[...,0]
        ht=cv2.dilate((ht>60).astype(np.uint8),np.ones((2,2),np.uint8))
        wall=np.zeros((Hp,Wp),bool); glass=np.zeros((Hp,Wp),bool); colm=np.zeros((Hp,Wp),bool); T=1800; MG=150
        for v0 in range(0,Hp,T):
            for u0 in range(0,Wp,T):
                va,vb=max(0,v0-MG),min(Hp,v0+T+MG); ua,ub=max(0,u0-MG),min(Wp,u0+T+MG)
                w,gl,cm=classify(c[va:vb,ua:ub],True,ht[va:vb,ua:ub]); sl=(slice(v0,min(Hp,v0+T)),slice(u0,min(Wp,u0+T))); ss=(slice(v0-va,v0-va+min(T,Hp-v0)),slice(u0-ua,u0-ua+min(T,Wp-u0)))
                wall[sl]=w[ss]; glass[sl]=gl[ss]; colm[sl]=cm[ss]
        # this wing only: within 1.5 m of its spaces and nearer them than the other wing's
        own=rect_raster(R,X0,Z0,Wp,Hp); oid='nb1' if pid=='nb0' else 'nb0'; op=PARTS[oid]; OL={'rects':B1EXT[oid]}
        oth=rect_raster(OL['rects'],X0,Z0,Wp,Hp,op['frame'][2],ang)
        d_own=cv2.distanceTransform(1-own,cv2.DIST_L2,5); d_oth=cv2.distanceTransform(1-oth,cv2.DIST_L2,5)
        mine=(d_own<=1.5/RES3)&(d_own<=d_oth); wall&=mine; glass&=mine
        # corrections read off the drawing tile by tile (corrections.json, this wing's metres): 'add' = the drawn band inside the box is
        # wall (snaps to the drawing: every non-colour pixel in it), 'solid' = the whole box is wall (columns), 'glass', 'erase'
        CR=json.load(open('corrections.json')).get(pid,{}).get(str(y),{}) if os.path.exists('corrections.json') else {}
        def box(r):
            u0=max(0,int((min(r[0],r[2])-X0)/RES3)); u1=min(Wp,int(math.ceil((max(r[0],r[2])-X0)/RES3)))
            v0=max(0,int((min(r[1],r[3])-Z0)/RES3)); v1=min(Hp,int(math.ceil((max(r[1],r[3])-Z0)/RES3))); return slice(v0,v1),slice(u0,u1)
        cc=c[...,:].astype(np.int16); mnn=cc.min(axis=2)
        whiteC=cv2.morphologyEx(((mnn>=244)&~colm).astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))>0
        thinw=~colm&~whiteC   # drawn lines and thin bands only (not open white ground, not furniture tops)
        for r in CR.get('erase',[]): sl=box(r); wall[sl]=False; glass[sl]=False
        for r in CR.get('add',[]): sl=box(r); wall[sl]|=thinw[sl]; glass[sl]&=~wall[sl]
        for r in CR.get('solid',[]): sl=box(r); wall[sl]=True; glass[sl]=False
        for r in CR.get('glass',[]): sl=box(r); glass[sl]|=thinw[sl]&~wall[sl]
        # hatched zones on the floor (machine guards, plant) are not walls: nothing thicker than 0.65 m
        wu=wall.astype(np.uint8); core=cv2.morphologyEx(wu,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(39,39)))
        X=core.copy(); K=cv2.getStructuringElement(cv2.MORPH_CROSS,(3,3))
        for _ in range(22): X=cv2.dilate(X,K)&wu
        wall&=~(X>0)
        cv2.imwrite('mask_b1_%s_%s.png'%(pid,y),wall.astype(np.uint8)*255+glass.astype(np.uint8)*120)
        np.savez_compressed('out/%s_%s.npz'%(pid,y),wall=wall,glass=glass,colm=colm,mine=mine,X0=X0,Z0=Z0,res=RES3,ang=ang)
        cv2.imwrite('out/%s_%s.jpg'%(pid,y),c,[cv2.IMWRITE_JPEG_QUALITY,90])
        # the building's inside (rooms, walls, glazing) - everything else is out of doors
        Fm=(colm|wall|glass).astype(np.uint8)
        Fm=cv2.morphologyEx(Fm,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(31,31)))
        ff=Fm.copy(); hmask=np.zeros((Hp+2,Wp+2),np.uint8); cv2.floodFill(ff,hmask,(0,0),1); Fm=Fm|(1-ff)   # fill holes
        Fm=Fm|cv2.erode(own,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(37,37)))   # ...and the game's own spaces (unshaded corridors)
        def cellify(m,th): return m[:Hp//3*3,:Wp//3*3].reshape(Hp//3,3,Wp//3,3).mean(axis=(1,3))>=th
        cw=cellify(wall,0.45); cg=cellify(glass,0.45)&~cw; out_=cellify(Fm,0.5)==0
        rects=merge2(merge_rects(cw,X0,Z0)); grs=merge2(merge_rects(cg,X0,Z0))
        # which face of each wall is out of doors (for the brick/cladding outside and plaster inside)
        def outfrac(xa,za,xb,zb):
            ia=int(round((xa-X0)/G)); ib=int(round((xb-X0)/G)); ja=int(round((za-Z0)/G)); jb=int(round((zb-Z0)/G))
            ia=max(0,ia); ja=max(0,ja); ib=min(out_.shape[1],ib); jb=min(out_.shape[0],jb)
            if ib<=ia or jb<=ja: return 1.0
            return out_[ja:jb,ia:ib].mean()
        for r in rects:
            d=0.2; f=0; best=0.5
            vert=(r[3]-r[1])>=(r[2]-r[0])   # only the long faces can be out of doors
            for k,(xa,za,xb,zb) in enumerate(((r[0]-d,r[1],r[0],r[3]),(r[2],r[1],r[2]+d,r[3]),(r[0],r[1]-d,r[2],r[1]),(r[0],r[3],r[2],r[3]+d))):
                if (k<2)!=vert: continue
                o=outfrac(xa,za,xb,zb)
                if o>best: best=o; f=k+1
            r.append(f)
        OUT.setdefault(pid,{})[str(y)]={'rects':rects,'glass':grs}
        print(pid,y,'walls',len(rects),'ext',sum(1 for r in rects if r[4]),'glass',len(grs))
json.dump(OUT,open('walls_b1.json','w'))
