# Portora House walls exactly as drawn (PH Level -01 on the L00 sheet, PH_GA_Level_00/01 on the L01 sheet, 300 dpi colour):
# masonry = the solid grey fill, partitions = outlined white bands, windows = openings in the outside walls (doors where the
# plan has a door), columns from corrections. Writes xw/xg into game/js/ph_plan.js.
import json, numpy as np, cv2, os, math
from ph300 import images, X0, Z0, RES, W, H
from wall300d import scan
G=3*RES
IM=images()
s=open('/home/claude/mrbutlersctf/game/js/ph_plan.js').read(); i=s.index('BC.PH_PLAN = ')+13; j=s.rindex('; })')
PP=json.loads(s[i:j])
CR=json.load(open('corrections_ph.json')) if os.path.exists('corrections_ph.json') else {}
X1_=23.0; Z1_=-4.5
def cover_cells(m):
    m=m.copy(); out=[]
    for j in range(m.shape[0]):
        for i in range(m.shape[1]):
            if not m[j,i]: continue
            i1=i
            while i1<m.shape[1] and m[j,i1]: i1+=1
            j1=j+1
            while j1<m.shape[0] and m[j1,i:i1].all(): j1+=1
            m[j:j1,i:i1]=False; out.append((j,i,j1,i1))
    return out
def merge_rects(cells):
    Hc,Wc=cells.shape; out=[]; active={}
    for jj in range(Hc+1):
        runs=set()
        if jj<Hc:
            d=np.diff(np.concatenate(([0],cells[jj].astype(np.int8),[0])))
            runs=set(zip(np.flatnonzero(d==1).tolist(),np.flatnonzero(d==-1).tolist()))
        for k in list(active):
            if k not in runs: a,b=k; out.append([X0+a*G,Z0+active[k]*G,X0+b*G,Z0+jj*G]); del active[k]
        for k in runs:
            if k not in active: active[k]=jj
    R=sorted(out,key=lambda r:(r[1],r[3],r[0])); o2=[]
    for r in R:
        if o2 and abs(o2[-1][1]-r[1])<1e-6 and abs(o2[-1][3]-r[3])<1e-6 and abs(o2[-1][2]-r[0])<1e-6: o2[-1][2]=r[2]
        else: o2.append(list(r))
    return o2
def sub(r,c):
    x0,z0,x1,z1=r[:4]; a0,b0,a1,b1=c[:4]
    if a0>=x1 or a1<=x0 or b0>=z1 or b1<=z0: return [r]
    out=[]
    if b0>z0: out.append([x0,z0,x1,b0]+r[4:])
    if b1<z1: out.append([x0,b1,x1,z1]+r[4:])
    if a0>x0: out.append([x0,max(z0,b0),a0,min(z1,b1)]+r[4:])
    if a1<x1: out.append([a1,max(z0,b0),x1,min(z1,b1)]+r[4:])
    return [q for q in out if q[2]-q[0]>=0.25 and q[3]-q[1]>=0.25]
# stairs where the drawings have them (main curved stair; the north-east stair tower, ground to first floor)
STAIRX={-5.4:[[-17.1,-25.3,-14.2,-20.7,'stair','S']],0.0:[[-17.1,-25.3,-14.2,-20.7,'stair','S'],[-8.1,-20.1,-4.6,-14.8,'stair','S'],[13.7,-26.1,18.2,-23.4,'stair','W']],5.4:[[-17.1,-25.3,-14.2,-20.7,'void'],[-8.1,-20.1,-4.6,-14.8,'void'],[13.7,-26.1,18.2,-23.4,'void']]}
for L in PP['levels']:
    if L['y']<-1: L['rects']=[r for r in L['rects'] if not (len(r)>5 and r[5] in ('rm_phb3','rm_phb13'))]
for L in PP['levels']:
    L['rects']=[r for r in L['rects'] if not (r[4] in ('stair','void') and ((abs(r[0]+9.0)<0.01 and abs(r[1]+21.0)<0.01) or (abs(r[0]+17.4)<0.01 and abs(r[1]+24.6)<0.01)))]
    for st_ in STAIRX.get(L['y'],[]):
        if st_ in L['rects']: continue
        L['rects']=[q for r in L['rects'] for q in (sub(r,st_) if r[4] not in ('stair','void') else [r])]+[st_]
for L in PP['levels']:
    y=L['y']; c=IM[y]
    b,g,r=[c[...,k].astype(np.int16) for k in range(3)]
    mx=np.maximum(np.maximum(r,g),b); mn=np.minimum(np.minimum(r,g),b); neu=(mx-mn<12)
    mas=(neu&(mn>=180)&(mx<=200)).astype(np.uint8)   # PH masonry is drawn solid grey 192 (corridors are 209)
    mas=cv2.morphologyEx(mas,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(mas,8); keep=st[:,4]*RES*RES>=0.12; keep[0]=False; mas=keep[lab]
    # the building: rooms are inside the masonry ring
    rm=np.zeros((H,W),np.uint8)
    for r_ in L['rects']:
        if r_[4] in ('room','corr','wc','open','stair','void') and not (len(r_)>5 and r_[5]=='_fill'):
            rm[max(0,int((r_[1]-Z0)/RES)):int((r_[3]-Z0)/RES),max(0,int((r_[0]-X0)/RES)):int((r_[2]-X0)/RES)]=1
    rm&=cv2.dilate(mas.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(301,301)))   # (only near the drawn house)
    mu=mas.astype(np.uint8)
    foot=(cv2.morphologyEx(mu,cv2.MORPH_CLOSE,np.ones((1,151),np.uint8))|cv2.morphologyEx(mu,cv2.MORPH_CLOSE,np.ones((151,1),np.uint8))|mu|(rm&cv2.erode(cv2.morphologyEx(mu,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(151,151))),np.ones((3,3),np.uint8))))
    ff=foot.copy(); m2=np.zeros((H+2,W+2),np.uint8); cv2.floodFill(ff,m2,(0,0),1); foot=(foot|(1-ff))>0
    # partitions: outlined white bands (both faces white room / masonry), 0.07-0.25 m, running 0.9 m+
    wv,_,_=scan(c,1); wh,_,_=scan(c,0)
    part=np.zeros((H,W),bool)
    from wall300b import masks
    col,BW,_=masks(c)
    dark=(mx<140)
    bnd=np.zeros((H,W),np.uint8); bnd[BW]=2; bnd[mas]=1; bnd[col]=1
    for ax in (1,0):
        A=bnd if ax==1 else bnd.T; D=dark if ax==1 else dark.T; P=np.zeros(A.shape,bool)
        for rr in range(A.shape[0]):
            row=A[rr]; free=row==0
            if not free.any(): continue
            d=np.diff(np.concatenate(([0],free.view(np.int8),[0]))); s0=np.flatnonzero(d==1); e0=np.flatnonzero(d==-1)
            for a,e in zip(s0,e0):
                Lr=e-a
                if Lr<4 or Lr>15 or a==0 or e>=A.shape[1] or row[a-1]==0 or row[e]==0: continue
                dk=D[rr,a:e]
                if int(np.count_nonzero(np.diff(np.concatenate(([0],dk.view(np.int8),[0])))==1))<2: continue
                P[rr,a:e]=True
        P=P if ax==1 else P.T
        k=np.ones((71,1),np.uint8) if ax==1 else np.ones((1,71),np.uint8)   # 1.2 m+: door leaves (0.9 m) are not partitions
        part|=cv2.morphologyEx(P.astype(np.uint8),cv2.MORPH_OPEN,k)>0
    part&=foot
    # new-build style walls inside the house (the link block, lift and stair: hatched partitions)
    import wall300c
    nb,_=wall300c.classify(c,white_bands=False)   # (hatched partitions only: shelves and fittings are not walls)
    nbu=nb.astype(np.uint8); nb=(cv2.morphologyEx(nbu,cv2.MORPH_OPEN,np.ones((1,71),np.uint8))|cv2.morphologyEx(nbu,cv2.MORPH_OPEN,np.ones((71,1),np.uint8)))>0   # straight runs only (not door leaves)
    # new partitions drawn in blue (proposed works): solid blue bands 0.06 m+ thick running 0.9 m+ (furniture is thin blue line-work)
    blue=((b>=180)&(r<=80)&(g>=70)&(g<=170)).astype(np.uint8)
    blue=cv2.morphologyEx(blue,cv2.MORPH_OPEN,np.ones((4,4),np.uint8))
    blue=(cv2.morphologyEx(blue,cv2.MORPH_OPEN,np.ones((1,77),np.uint8))|cv2.morphologyEx(blue,cv2.MORPH_OPEN,np.ones((77,1),np.uint8)))>0   # (1.3 m+: not the frames of new doors)
    blue&=cv2.dilate(foot.astype(np.uint8),np.ones((31,31),np.uint8)).astype(bool)
    wall=(mas|part|blue|(nb&cv2.dilate(foot.astype(np.uint8),np.ones((31,31),np.uint8)).astype(bool)))
    # openings in the outside walls: glazing unless the plan has a door there
    ring=foot&~(cv2.erode(foot.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61)))>0)
    wu=wall.astype(np.uint8)
    cl=cv2.morphologyEx(wu,cv2.MORPH_CLOSE,np.ones((1,151),np.uint8))|cv2.morphologyEx(wu,cv2.MORPH_CLOSE,np.ones((151,1),np.uint8))
    opn=((cl>0)&~wall&ring).astype(np.uint8)
    n,lab,st,cen=cv2.connectedComponentsWithStats(opn,8)
    glass=np.zeros((H,W),bool)
    DO=[d for d in L['doors']]
    for k in range(1,n):
        cx=X0+cen[k][0]*RES; cz=Z0+cen[k][1]*RES
        if st[k,4]*RES*RES<0.03: continue
        if any(math.hypot(cx-d[0],cz-d[1])<1.4 for d in DO): continue
        comp=(lab==k).astype(np.uint8)
        if not (cv2.dilate(comp,np.ones((9,9),np.uint8)).astype(bool)&~foot).any(): continue   # an inside doorway, not a window
        glass|=comp>0
    CRL=CR.get(str(y),{})
    def box(rr):
        u0=max(0,int((rr[0]-X0)/RES)); u1=min(W,int(math.ceil((rr[2]-X0)/RES))); v0=max(0,int((rr[1]-Z0)/RES)); v1=min(H,int(math.ceil((rr[3]-Z0)/RES))); return slice(v0,v1),slice(u0,u1)
    for rr in CRL.get('erase',[]): sl=box(rr); wall[sl]=False; glass[sl]=False
    for rr in CRL.get('solid',[]): sl=box(rr); wall[sl]=True; glass[sl]=False
    for rr in CRL.get('glass',[]): sl=box(rr); glass[sl]=True; wall[sl]=False
    for rr in CRL.get('open',[]): sl=box(rr); glass[sl]=False
    for cc in CRL.get('columns',[]):   # round columns: [x, z, diameter]
        cv2.circle(wu:=wall.view(np.uint8), (int((cc[0]-X0)/RES),int((cc[1]-Z0)/RES)), int(cc[2]/2/RES), 1, -1)
    cv2.imwrite('/tmp/phmask_%s.png'%y,(wall*255+glass*120).astype(np.uint8))
    def cellify(m): return m[:H//3*3,:W//3*3].reshape(H//3,3,W//3,3).mean(axis=(1,3))>=0.45
    cw=cellify(wall); cg=cellify(glass)&~cw; outc=~cellify(foot)
    xw=merge_rects(cw); xg=merge_rects(cg)
    def outfrac(xa,za,xb,zb):
        ia=max(0,int(round((xa-X0)/G))); ib=min(outc.shape[1],int(round((xb-X0)/G))); ja=max(0,int(round((za-Z0)/G))); jb=min(outc.shape[0],int(round((zb-Z0)/G)))
        return outc[ja:jb,ia:ib].mean() if ib>ia and jb>ja else 1.0
    for rr in xw:
        vert=(rr[3]-rr[1])>=(rr[2]-rr[0]); f=0; best=0.5; dd=0.2
        for k,(xa,za,xb,zb) in enumerate(((rr[0]-dd,rr[1],rr[0],rr[3]),(rr[2],rr[1],rr[2]+dd,rr[3]),(rr[0],rr[1]-dd,rr[2],rr[1]),(rr[0],rr[3],rr[2],rr[3]+dd))):
            if (k<2)!=vert: continue
            o=outfrac(xa,za,xb,zb)
            if o>best: best=o; f=k+1
        rr.append(f)
    # floors: wherever the drawn house is, a floor (the old room shapes keep their names; any gap in them becomes plain floor)
    L['rects']=[r for r in L['rects'] if r[4]!='corr' or len(r)>5 and r[5]!='_fill']
    cov=np.zeros((int(math.ceil((Z1_-Z0)/0.5)),int(math.ceil((X1_-X0)/0.5))),bool)
    for r in L['rects']:
        cov[max(0,int(round((r[1]-Z0)/0.5))):int(round((r[3]-Z0)/0.5)),max(0,int(round((r[0]-X0)/0.5))):int(round((r[2]-X0)/0.5))]=True
    k_=int(round(0.5/RES)); fh,fw=foot.shape[0]//k_,foot.shape[1]//k_
    fc=foot[:fh*k_,:fw*k_].reshape(fh,k_,fw,k_).mean(axis=(1,3))>=0.5
    need=np.zeros_like(cov); need[:fh,:fw]=fc[:cov.shape[0],:cov.shape[1]]; need&=~cov
    wc_=wall[:fh*k_,:fw*k_].reshape(fh,k_,fw,k_).mean(axis=(1,3))>=0.5; wcc=np.zeros_like(cov); wcc[:fh,:fw]=wc_[:cov.shape[0],:cov.shape[1]]; need&=~wcc   # (not under solid wall)
    for (j0,i0,j1,i1) in cover_cells(need): L['rects'].append([X0+i0*0.5,Z0+j0*0.5,X0+i1*0.5,Z0+j1*0.5,'corr','_fill'])
    ST=[q for q in L['rects'] if q[4] in ('stair','void')]
    ins=lambda w,q:q[0]+0.12<(w[0]+w[2])/2<q[2]-0.12 and q[1]+0.12<(w[1]+w[3])/2<q[3]-0.12
    L['xw']=[[round(v,3) for v in w[:4]]+[w[4]] for w in xw if not any(ins(w,q) for q in ST)]
    L['xg']=[[round(v,3) for v in w[:4]] for w in xg if not any(ins(w,q) for q in ST)]
    L.pop('walls',None); L['gaps']=[]
    print(y,'walls',len(L['xw']),'glass',len(L['xg']))
open('/home/claude/mrbutlersctf/game/js/ph_plan.js','w').write(s[:i]+json.dumps(PP,separators=(',',':'))+s[j:])
