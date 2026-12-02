import math
# clean-up of the traced geometry against the drawings themselves:
#  - every part kept within its own roof on the Stage 4 roof plan (new build: grey roofs; Portora House / Steele Hall: the pink
#    listed-building roofs): lines of the yards, ramps, steps and planters drawn beside the buildings are not walls
#  - the movable partition between the Multi Purpose Hall and the circulation (dashed on the Level 00 plan) left open
#  - no floor over the double-height halls
#  - specks of wall too small to be walls (traced dots and text strokes) dropped
import os, json, math, numpy as np, cv2
F=np.load('/home/claude/plans/out/nb_footprint.npz'); FPN=F['fp']; FPO=F['old']; FX0,FZ0,FG=float(F['X0']),float(F['Z0']),float(F['G'])
# the roof plan's registration (fitted on the new build) leaves the two listed buildings 1.4 m west and 0.7 m south of where the
# Level 00/01 sheets (and the Stage 4 entrance drawings, which show both buildings and the court between them) put them: move the
# pink roofs onto the buildings before using them (best overlap with Portora House's own walls: +1.4 m, -0.8 m)
FPO=np.roll(np.roll(FPO,int(round(-0.7/FG)),0),int(round(1.4/FG)),1)
FPNS=np.roll(np.roll(FPN,int(round(-0.7/FG)),0),int(round(1.4/FG)),1)
AX=(-18.5,-32.0,-2.5,-19.0); aj0,aj1=int((AX[1]-FZ0)/FG),int((AX[3]-FZ0)/FG); ai0,ai1=int((AX[0]-FX0)/FG),int((AX[2]-FX0)/FG)
FPO=FPO.copy(); FPO[aj0:aj1,ai0:ai1]|=FPNS[aj0:aj1,ai0:ai1]   # Portora House's new stair/lift and toilet extension on its north side (roofed grey, as new build)
K=lambda m: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*int(m/FG)+1,2*int(m/FG)+1))
FPN_D=cv2.dilate(FPN.astype(np.uint8),K(0.45))>0; FPO_D=cv2.dilate(FPO.astype(np.uint8),K(1.0))>0
NE=(24.0,-200,200,-86.0)   # the north-east block was re-planned at Stage 4: its Stage 3 plans are kept whole
def inmask(M,wx,wz):
    i=int((wx-FX0)/FG); j=int((wz-FZ0)/FG); return 0<=i<M.shape[1] and 0<=j<M.shape[0] and bool(M[j,i])
def frac_in(M,r,ca,sa):
    n=0; k=0
    for t in np.linspace(0.05,0.95,7):
        for u in np.linspace(0.05,0.95,3):
            x=r[0]+(r[2]-r[0])*t; z=r[1]+(r[3]-r[1])*u
            if (r[2]-r[0])<(r[3]-r[1]): x=r[0]+(r[2]-r[0])*u; z=r[1]+(r[3]-r[1])*t
            wx,wz=x*ca+z*sa,-x*sa+z*ca; n+=1
            if NE[0]<wx<NE[2] and NE[1]<wz<NE[3] and M is FPN_D: k+=1; continue
            k+=inmask(M,wx,wz)
    return k/n
def specks(W):
    out=[]
    for i,r in enumerate(W):
        a=(r[2]-r[0])*(r[3]-r[1])
        if a<0.012:
            touch=any(j!=i and q[0]<=r[2]+0.03 and q[2]>=r[0]-0.03 and q[1]<=r[3]+0.03 and q[3]>=r[1]-0.03 for j,q in enumerate(W) if (q[2]-q[0])*(q[3]-q[1])>=0.012)
            if not touch: continue
        out.append(r)
    return out
def run(OUT):
    stat={}
    TALL=OUT.get('tall',[])
    for P in OUT['parts']:
        a=P['ang']; ca,sa=math.cos(a),math.sin(a); M=FPN_D if P['kind']=='nb' else FPO_D
        for li,L in enumerate(P['levels']):
            n0=len(L['walls'])+len(L['glass'])
            L['walls']=[r for r in L['walls'] if frac_in(M,r,ca,sa)>=0.5]
            L['glass']=[r for r in L['glass'] if frac_in(M,r,ca,sa)>=0.5]
            L['floor']=[r for r in L['floor'] if frac_in(M,r,ca,sa)>=0.5]
            L['furn']=[f for f in L.get('furn',[]) if inmask(M,f[0]*ca+f[1]*sa,-f[0]*sa+f[1]*ca) or (NE[0]<f[0]*ca+f[1]*sa<NE[2] and NE[1]<-f[0]*sa+f[1]*ca<NE[3] and M is FPN_D)]
            if P['id']=='nb0' and li==0:   # the movable partition, Multi Purpose Hall | circulation (x -42.2, z -65.8..-47.2)
                isp=lambda r: -42.75<(r[0]+r[2])/2<-41.65 and r[3]>-66.0 and r[1]<-47.0 and (r[2]-r[0])<0.6
                L['walls']=[r for r in L['walls'] if not isp(r)]; L['glass']=[r for r in L['glass'] if not isp(r)]
            L['walls']=specks(L['walls'])
            # no slab over a double-height hall of the storey below
            if li>0:
                prev=P['levels'][li-1]['y']
                for t in TALL:
                    if t[0]!=P['id'] or abs(t[1]-prev)>0.01: continue
                    hole=[t[2],t[3],t[4],t[5]]
                    L['floor']=[r for r in L['floor'] if not (r[0]>=hole[0]-0.1 and r[2]<=hole[2]+0.1 and r[1]>=hole[1]-0.1 and r[3]<=hole[3]+0.1)]
            stat[(P['id'],L['y'])]=n0-len(L['walls'])-len(L['glass'])
    print('postfix removed walls/glass:',stat)

# ---- the envelope: nowhere to walk out of a storey except through its doors -------------------------------------------------------
GL=0.05
def raster(rects, X0, Z0, NX, NZ, tf=None):
    m=np.zeros((NZ,NX),np.uint8)
    for r in rects:
        q=[(r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3])]
        if tf: q=[tf(x,z) for x,z in q]
        cv2.fillPoly(m,[np.int32([((x-X0)/GL,(z-Z0)/GL) for x,z in q])],1)
    return m
def merge_cells(c, X0, Z0):
    H,W=c.shape; out=[]; active={}
    for j in range(H+1):
        runs=set()
        if j<H:
            d=np.diff(np.concatenate(([0],c[j].astype(np.int8),[0]))); runs=set(zip(np.flatnonzero(d==1).tolist(),np.flatnonzero(d==-1).tolist()))
        for k in list(active):
            if k not in runs: a,b=k; out.append([round(X0+a*GL,3),round(Z0+active[k]*GL,3),round(X0+b*GL,3),round(Z0+j*GL,3),0,'seal']); del active[k]
        for k in runs:
            if k not in active: active[k]=j
    return out
TAGS=json.load(open('/home/claude/plans/door_tags.json')); DONE=set(d['tag'] for d in json.load(open('/home/claude/doors/doors.json')))
MISSED=[[t[0],t[1],t[2],0 if sh=='L00' else 1] for sh,v in TAGS.items() for t in v if t[0][:2] in ('ED','ID') and t[0] not in DONE]
def seal(OUT):
    PART={p['id']:p for p in OUT['parts']}; added={}
    for P in OUT['parts']:
        if P['kind']!='nb': continue   # Portora House and Steele Hall: solid masonry as drawn, their doors untagged
        a=P['ang']; ca,sa=math.cos(a),math.sin(a)
        for li,L in enumerate(P['levels']):
            R_=L['floor']+L['walls']
            if not R_: continue
            X0=min(r[0] for r in R_)-3; Z0=min(r[1] for r in R_)-3; X1=max(r[2] for r in R_)+3; Z1=max(r[3] for r in R_)+3
            NX=int((X1-X0)/GL)+1; NZ=int((Z1-Z0)/GL)+1
            # a stair standing on this floor (or rising through it) takes its footprint: what is only reached up or down its
            # flights is a room of its own here, and needs a doorway of its own
            SR=[]
            for st in OUT.get('stairs',[]):
                if st['part']!=P['id'] or st['type']=='flat': continue
                if abs(st['y0']-L['y'])>0.3 and abs(st['y1']-L['y'])>0.3: continue
                SR.append(st['cut'] if st['type']=='ucurve' else st['r'])
            Fm=raster(L['floor'],X0,Z0,NX,NZ); Wm=raster(L['walls']+L['glass']+SR,X0,Z0,NX,NZ)
            Dm=raster(L.get('doors',[]),X0,Z0,NX,NZ)
            # the other parts' storeys at this height count as inside (the wings meet; the link to Portora House)
            for Q in OUT['parts']:
                if Q is P: continue
                b=Q['ang']; cb,sb=math.cos(b),math.sin(b)
                tf=lambda x,z,cb=cb,sb=sb: ((x*cb+z*sb)*ca-(-x*sb+z*cb)*sa, (x*cb+z*sb)*sa+(-x*sb+z*cb)*ca)
                for M in Q['levels']:
                    if abs(M['y']-L['y'])<0.45:
                        Fm|=raster(M['floor'],X0,Z0,NX,NZ,tf); Wm|=raster(M['walls']+M['glass'],X0,Z0,NX,NZ,tf)
            # stair wells and voids over halls are inside too: the storey's extent
            k=int(0.28/GL); body=cv2.dilate(Wm|Dm,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*k+1,2*k+1)))
            free=(1-body).astype(np.uint8)
            # outside = open ground joined to the edge of the map; holes in the floor (stair wells, voids) are inside
            nf,labf=cv2.connectedComponents((Fm==0).astype(np.uint8),connectivity=4)
            border=np.unique(np.concatenate([labf[0],labf[-1],labf[:,0],labf[:,-1]]))
            OT=np.isin(labf,border[border>0])
            inside=free&(~OT).astype(np.uint8); outside=free&OT.astype(np.uint8)
            n,lab=cv2.connectedComponents(free,connectivity=4)
            # components holding both a real piece of inside and of outside leak
            ins=np.bincount(lab[inside>0].ravel(),minlength=n); outs=np.bincount(lab[outside>0].ravel(),minlength=n)
            leak=np.flatnonzero((ins>int(1.0/GL/GL))&(outs>int(1.0/GL/GL))); leak=leak[leak>0]
            if not len(leak): continue
            lm=np.isin(lab,leak)
            # the crossing: inside cells of a leaking component next to its outside cells; wall them off along the floor's edge
            edge=(Fm>0)&lm&(cv2.dilate(((Fm==0)&lm).astype(np.uint8),np.ones((3,3),np.uint8))>0)
            edge=cv2.dilate(edge.astype(np.uint8),np.ones((5,5),np.uint8))&Fm   # 0.25 m thick, on the inside of the floor's edge
            edge&=(1-cv2.dilate(Dm,np.ones((13,13),np.uint8)))   # never across a door
            for t in MISSED:   # exterior door tags with no traced opening: leave 2.4 m open round the tag
                if t[3]!=li: continue
                lx,lz=t[1]*ca-t[2]*sa, t[1]*sa+t[2]*ca; i=int((lx-X0)/GL); j=int((lz-Z0)/GL); rr=int(1.2/GL)
                edge[max(0,j-rr):j+rr,max(0,i-rr):i+rr]=0
            new=merge_cells(edge>0,X0,Z0)
            L['walls']+=new; added[(P['id'],L['y'])]=len(new)
    print('sealed (wall pieces added):',added)
def tidy(OUT):
    # walls of an upper storey standing on nothing (no floor of their own, no wall below), and lintels without two jambs
    rm={}
    for P in OUT['parts']:
        for li,L in enumerate(P['levels']):
            if li>0 and P['kind']=='nb':   # (Portora House and Steele Hall: solid masonry as drawn, kept; their floors are filled below)
                B=P['levels'][li-1]; keep=[]
                for r in L['walls']:
                    cx,cz=(r[0]+r[2])/2,(r[1]+r[3])/2
                    near=lambda R,m: any(q[0]-m<cx<q[2]+m and q[1]-m<cz<q[3]+m for q in R)
                    if near(L['floor'],0.45) or near(B['walls'],0.25): keep.append(r)
                rm[(P['id'],L['y'])]=len(L['walls'])-len(keep); L['walls']=keep
            ds=[]
            for d in L.get('doors',[]):
                alongx=(d[2]-d[0])>(d[3]-d[1])
                if alongx: j1=[d[0]-0.12,d[1]+0.1,d[0]+0.02,d[3]-0.1]; j2=[d[2]-0.02,d[1]+0.1,d[2]+0.12,d[3]-0.1]
                else: j1=[d[0]+0.1,d[1]-0.12,d[2]-0.1,d[1]+0.02]; j2=[d[0]+0.1,d[3]-0.02,d[2]-0.1,d[3]+0.12]
                hit=lambda j: any(q[0]<j[2] and q[2]>j[0] and q[1]<j[3] and q[3]>j[1] for q in L['walls'])
                if hit(j1) and hit(j2): ds.append(d)
            L['lintels']=ds
    print('floating upper walls removed:',rm)
# ---- the visitors' entrance court (built from the Stage 4 entrance drawings, court.py / data/court.js): nothing of the traced
#      Stage 3 plans stays inside it; Staircore 1 as re-planned at Stage 4, its south wall facing the court with the door ----------
CLEAR=[-50.0,-34.45,-36.5,-5.3]
def cut(rects,b):
    out=[]
    for r in rects:
        if b[0]>=r[2] or b[2]<=r[0] or b[1]>=r[3] or b[3]<=r[1]: out.append(r); continue
        ex=r[4:]
        for q in ([r[0],r[1],r[2],b[1]],[r[0],b[3],r[2],r[3]],[r[0],max(r[1],b[1]),b[0],min(r[3],b[3])],[b[2],max(r[1],b[1]),r[2],min(r[3],b[3])]):
            if q[2]-q[0]>0.02 and q[3]-q[1]>0.02: out.append([round(v,3) for v in q]+ex)
    return out
CORE=dict(x0=-45.92,x1=-41.44,zs=-29.17,zn=-34.45,t=0.25,door=(-45.06,-43.22))
def court(OUT):
    n={}
    for P in OUT['parts']:
        if P['ang']!=0: continue
        for L in P['levels']:
            k0=sum(len(L.get(k,[])) for k in ('walls','glass','floor','roof','parapet','doors'))
            for k in ('walls','glass','floor','roof','parapet','doors','lintels'): L[k]=cut(L.get(k,[]),CLEAR)
            if P['id']=='nb0':   # the end of the Stage 3 core's east wall, where Staircore 1 now opens into the main street
                for k in ('walls','glass'): L[k]=cut(L[k],[-43.42,-35.0,-41.95,-34.45])
                for k in ('walls','glass','furn'): L[k]=cut(L[k],[-50.0,-34.95,-45.92,-34.45]) if k!='furn' else L[k]
            L['furn']=[f for f in L.get('furn',[]) if not (CLEAR[0]<f[0]<CLEAR[2] and CLEAR[1]<f[1]<CLEAR[3])]
            n[(P['id'],L['y'])]=k0-sum(len(L.get(k,[])) for k in ('walls','glass','floor','roof','parapet','doors'))
    c=CORE; t=c['t']; nb=[P for P in OUT['parts'] if P['id']=='nb0'][0]
    for li,L in enumerate(nb['levels']):
        L['walls']+=[[c['x0'],c['zn'],c['x0']+t,c['zs'],1],[c['x0'],c['zn']-0.3,-43.42,c['zn'],0]]
        # (east side: at Level 00 the glazed wall over dark brick on the entrance porch, built with the porch in court.js; at Level 01
        #  a door into the glazed link over the porch; south side: the fin wall, no door, the planter against it outside)
        if li==0:
            L['walls']+=[[c['x0'],c['zs']-t,c['x1'],c['zs'],4]]; L['glass']+=[[c['x1']-t,c['zn'],c['x1'],c['zs'],1]]
        else:
            L['walls']+=[[c['x1']-t,c['zn'],c['x1'],-32.6,2],[c['x1']-t,-31.4,c['x1'],c['zs'],2]]
            L['doors']=L.get('doors',[])+[[c['x1']-t,-32.6,c['x1'],-31.4]]; L['floor']+=[[c['x1']-t,-32.6,c['x1'],-31.4]]
            L['walls']+=[[c['x0'],c['zs']-t,c['x1'],c['zs'],4]]
            L['roof']=L.get('roof',[])+[[c['x0'],c['zn'],c['x1'],c['zs']]]
            L['parapet']=L.get('parapet',[])+[[c['x0'],c['zs']-0.3,c['x1'],c['zs']],[c['x0'],c['zn'],c['x0']+0.3,c['zs']],[c['x1']-0.3,c['zn'],c['x1'],c['zs']]]
        L['floor']+=[[c['x0']+t,c['zn'],c['x1']-t,c['zs']-t]]
        if li==0:   # between Steele Hall and the core the new build comes forward to a wall facing the court (Stage 4, 9201)
            L['walls']+=[[-50.0,-32.73,c['x0'],-32.47,4]]; L['floor']+=[[-50.0,-34.45,c['x0'],-32.73],[-50.0,-35.3,c['x1'],-34.45]]
            L['roof']=L.get('roof',[])+[[-50.0,-34.45,c['x0'],-32.47]]
        # the core's landing strip runs on north into the main street (Level 00) and the lobby over it (Level 01)
        L['walls']=cut(L['walls'],[-45.06,-35.3,-41.69,-34.45]); L['glass']=cut(L['glass'],[-45.06,-35.3,-41.69,-34.45])   # (and its door, over the stair's foot)
        L['floor']+=[[-45.06,-35.3,-41.69,-34.45]]; L.setdefault('doors',[]).append([-45.06,-35.3,-41.69,-34.45])
    print('court cleared:',n)
# ---- Portora House and Steele Hall: a floor in every room, wall to wall (the traced floors miss rooms whose fill is drawn) --------
def fill_floors(OUT):
    for P in OUT['parts']:
        if P['kind']=='nb': continue
        for li,L in enumerate(P['levels']):
            R_=L['walls']+L['glass']
            if not R_: continue
            X0=min(r[0] for r in R_)-4; Z0=min(r[1] for r in R_)-4; X1=max(r[2] for r in R_)+4; Z1=max(r[3] for r in R_)+4   # (margin wider than the 3 m closing)
            NX=int((X1-X0)/GL)+1; NZ=int((Z1-Z0)/GL)+1
            Wm=raster(R_,X0,Z0,NX,NZ); Fm=raster(L['floor'],X0,Z0,NX,NZ)
            k=int(0.7/GL); closed=cv2.morphologyEx(Wm,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*k+1,2*k+1)))
            n,lab=cv2.connectedComponents((1-closed).astype(np.uint8),connectivity=4)
            border=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]]))
            inside=(~np.isin(lab,border)).astype(np.uint8)|closed
            if P['id']=='ph' and L['y']>2:   # the house's own outline (its roof on the roof plan): floored throughout, upstairs
                xs=X0+(np.arange(NX)+0.5)*GL; zs=Z0+(np.arange(NZ)+0.5)*GL
                ii=((xs-FX0)/FG).astype(int).clip(0,FPO.shape[1]-1); jj=((zs-FZ0)/FG).astype(int).clip(0,FPO.shape[0]-1)
                o=cv2.erode(FPO.astype(np.uint8),np.ones((5,5),np.uint8))[np.ix_(jj,ii)]
                kb=int(3.0/GL); hull=cv2.morphologyEx(Wm,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*kb+1,2*kb+1)))
                nh,lh=cv2.connectedComponents((1-hull).astype(np.uint8),connectivity=4); bh=np.unique(np.concatenate([lh[0],lh[-1],lh[:,0],lh[:,-1]]))
                hull=(hull>0)|~np.isin(lh,bh)   # within the house's outside walls (never the eaves beyond them)
                porch=np.zeros_like(hull)
                for px0,px1 in ((-27.69,-20.83),(4.27,10.51)): porch[np.ix_(zs>-9.45,(xs>px0)&(xs<px1))]=True   # the porticoes: open, roofed only over the columns
                inside=inside|(o.astype(bool)&hull&~porch&~(cv2.dilate(Wm,np.ones((3,3),np.uint8))>0)).astype(np.uint8)
            add=inside&(1-Fm)&(1-Wm)
            add=cv2.morphologyEx(add,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
            new=[r[:4] for r in merge_cells(add>0,X0,Z0)]
            L['floor']+=new
            print('floors filled',P['id'],L['y'],len(new),'pieces',round(float(add.sum())*GL*GL,1),'m2')
def strays(OUT):
    """Free-standing scraps of wall under 0.9 m that are not drawn as solid on the plans (seal pieces and jamb stubs left in
    doorways, slivers): gone. Real columns are drawn solid and stay."""
    LVI={-4.15:'-10.8',0.0:'-5.4',4.15:'0.0'}; n=0
    for P in OUT['parts']:
        if P['kind']!='nb': continue
        for L in P['levels']:
            key=LVI.get(round(L['y'],2))
            if key is None or not os.path.exists('out/%s_%s.npz'%(P['id'],key)): continue
            d=np.load('out/%s_%s.npz'%(P['id'],key)); X0,Z0,R=float(d['X0']),float(d['Z0']),float(d['res']); img=cv2.imread('out/%s_%s.jpg'%(P['id'],key),0)
            W=L['walls']; keep=[]
            for w in W:
                if max(w[2]-w[0],w[3]-w[1])<=0.9 and not any(v is not w and v[0]<=w[2]+0.06 and v[2]>=w[0]-0.06 and v[1]<=w[3]+0.06 and v[3]>=w[1]-0.06 for v in W):
                    u0,u1,v0,v1=int((w[0]-X0)/R),int((w[2]-X0)/R),int((w[1]-Z0)/R),int((w[3]-Z0)/R)
                    pt=img[max(0,v0):max(0,v1),max(0,u0):max(0,u1)]
                    if pt.size==0 or float((pt<150).mean())<0.35: n+=1; continue
                keep.append(w)
            L['walls']=keep
    print('stray scraps removed:',n)
def fill_corridors_nb(OUT):
    """New build: corridors and passages (drawn white, so left unfloored by the tracing) are floored: within the storey's extent,
    every unfloored strip narrower than 4.5 m; wider open areas (the voids over double-height halls) stay open."""
    for P in OUT['parts']:
        if P['kind']!='nb': continue
        for L in P['levels']:
            E=L.get('extent') or []
            if not E: continue
            X0=min(r[0] for r in E)-2; Z0=min(r[1] for r in E)-2; X1=max(r[2] for r in E)+2; Z1=max(r[3] for r in E)+2
            NX=int((X1-X0)/GL)+1; NZ=int((Z1-Z0)/GL)+1
            Em=raster(E,X0,Z0,NX,NZ); Fm=raster(L['floor'],X0,Z0,NX,NZ); Wm=raster(L['walls']+L['glass'],X0,Z0,NX,NZ)
            add=(Em>0)&(Fm==0)&(Wm==0)
            k=int(2.25/GL); wide=cv2.morphologyEx(add.astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*k+1,2*k+1)))>0
            nar=(add&~wide).astype(np.uint8); nar=cv2.morphologyEx(nar,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
            new=[r[:4] for r in merge_cells(nar>0,X0,Z0)]
            L['floor']+=new
            print('nb corridors floored',P['id'],L['y'],len(new),'pieces',round(float(nar.sum())*GL*GL,1),'m2')
def fill_floors_nb(OUT):
    """New build: a space enclosed by walls that is partly floored is floored throughout (gaps the tracing left in corridors and
    rooms); spaces with no floor at all (voids over double-height halls, atria) and big open areas are left as they are."""
    for P in OUT['parts']:
        if P['kind']!='nb': continue
        for L in P['levels']:
            R_=L['walls']+L['glass']
            if not R_: continue
            X0=min(r[0] for r in R_)-4; Z0=min(r[1] for r in R_)-4; X1=max(r[2] for r in R_)+4; Z1=max(r[3] for r in R_)+4
            NX=int((X1-X0)/GL)+1; NZ=int((Z1-Z0)/GL)+1
            Wm=raster(R_,X0,Z0,NX,NZ); Fm=raster(L['floor'],X0,Z0,NX,NZ)
            k=int(0.7/GL); closed=cv2.morphologyEx(Wm,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*k+1,2*k+1)))
            n,lab=cv2.connectedComponents((1-closed).astype(np.uint8),connectivity=4)
            border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])).tolist())
            area=np.bincount(lab.ravel(),minlength=n); fl=np.bincount(lab.ravel(),weights=Fm.ravel().astype(float),minlength=n)
            ok=np.zeros(n,bool)
            for c in range(1,n):
                if c in border: continue
                a=area[c]*GL*GL
                if a<300 and fl[c]>=0.35*area[c]: ok[c]=True
            add=(ok[lab]&(Fm==0)&(Wm==0)).astype(np.uint8)
            add=cv2.morphologyEx(add,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
            new=[r[:4] for r in merge_cells(add>0,X0,Z0)]
            L['floor']+=new
            print('nb floor gaps filled',P['id'],L['y'],len(new),'pieces',round(float(add.sum())*GL*GL,1),'m2')
# ---- Portora House and Steele Hall: every piece of solid grey masonry on their plans is a wall (the tracing missed a few: the
#      west wing's north-west corner, stretches of the west wall upstairs) --------------------------------------------------------
IMG_LV={'ph':{0.0:'-5.4',2.81:'0.0',7.58:'5.4'},'sh':{0.0:'-5.4',4.15:'0.0'}}
def grey_walls(OUT):
    for P in OUT['parts']:
        if P['kind']=='nb': continue
        for L in P['levels']:
            lv=IMG_LV[P['id']].get(L['y'])
            if lv is None: continue
            d=np.load('/home/claude/plans/out/%s_%s.npz'%(P['id'],lv)); X0,Z0,R=float(d['X0']),float(d['Z0']),float(d['res'])
            im=cv2.imread('/home/claude/plans/out/%s_%s.jpg'%(P['id'],lv)).astype(np.int16)
            g=(np.abs(im-192).max(2)<12).astype(np.uint8); g=cv2.morphologyEx(g,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
            H,Wd=g.shape; NX=int(Wd*R/GL); NZ=int(H*R/GL)
            gc=cv2.resize(g.astype(np.float32),(NX,NZ),interpolation=cv2.INTER_AREA)>=0.5
            xs=X0+(np.arange(NX)+0.5)*GL; zs=Z0+(np.arange(NZ)+0.5)*GL
            ii=((xs-FX0)/FG).astype(int); jj=((zs-FZ0)/FG).astype(int)
            ok=(ii>=0)&(ii<FPO_D.shape[1]); okz=(jj>=0)&(jj<FPO_D.shape[0])
            inb=np.zeros((NZ,NX),bool); inb[np.ix_(okz,ok)]=FPO_D[np.ix_(jj[okz],ii[ok])]
            have=raster(L['walls']+L['glass']+L.get('doors',[]),X0,Z0,NX,NZ)>0
            have=cv2.dilate(have.astype(np.uint8),np.ones((5,5),np.uint8))>0
            incourt=np.zeros((NZ,NX),bool); incourt[np.ix_((zs>CLEAR[1])&(zs<CLEAR[3]),(xs>CLEAR[0])&(xs<CLEAR[2]))]=True
            add=(gc&inb&~have&~incourt).astype(np.uint8)
            n,lab,st,_=cv2.connectedComponentsWithStats(add,8)
            keep=np.zeros(n,bool); keep[1:]=st[1:,cv2.CC_STAT_AREA]*GL*GL>=0.1
            add=keep[lab]
            new=[r[:4]+[0] for r in merge_cells(add,X0,Z0)]
            # (facing: a piece on the building's outside edge takes the outside material via the neighbouring wall; plain is fine)
            L['walls']+=new
            print('grey masonry added',P['id'],L['y'],len(new),'pieces',round(float(add.sum())*GL*GL,2),'m2')
# ---- Portora House's north extension (the Zone A2 stair and lift tower, the toilet block on the ground floor, the undercroft
#      below it), drawn as new work in outline on the Portora House plans (Level -01 on the Level 00 sheet, PH_GA_Level_00 and
#      _01 on the Level 01 sheet), measured off them; [x0, z0, x1, z1, facing] in the Portora House frame ------------------------
ANNEX={0.0:dict(walls=[[-17.2,-30.15,-14.35,-29.9,3],[-14.6,-29.9,-14.35,-21.5,0],[-14.35,-30.15,-12.1,-29.9,3],
                       [-12.1,-30.15,-5.7,-29.9,3],[-5.9,-29.9,-5.7,-21.55,2],
                       [-12.1,-29.9,-11.9,-27.0,0],[-12.1,-25.6,-11.9,-21.55,0],
                       [-12.1,-21.75,-9.4,-21.55,0],[-8.4,-21.75,-5.7,-21.55,0]],
                floor=[[-17.2,-29.9,-5.7,-20.3]]),
       2.81:dict(walls=[[-17.1,-30.25,-4.95,-30.0,3],[-14.45,-30.0,-14.2,-21.5,0],[-5.3,-30.0,-4.95,-20.3,2],
                        [-12.0,-30.0,-11.85,-22.1,0],[-12.0,-22.3,-9.85,-22.1,0],[-8.4,-22.3,-5.3,-22.1,0],
                        [-9.85,-22.1,-9.75,-20.3,0],[-8.5,-22.1,-8.4,-20.3,0],[-9.1,-26.3,-5.3,-25.9,0]],
                 floor=[[-17.1,-30.0,-4.95,-20.3]], roof=[[-14.2,-30.25,-4.95,-20.3]]),
       7.58:dict(walls=[[-17.2,-30.2,-14.0,-29.9,3],[-14.3,-29.9,-14.0,-20.3,2]],
                 floor=[[-17.1,-29.9,-14.3,-20.3]], roof=[[-17.2,-30.2,-14.0,-20.3]])}
PH_OPEN={0.0:[[-16.08,-20.5,-15.27,-19.2]],2.81:[[-17.05,-20.3,-15.6,-19.2]],7.58:[[-17.05,-20.4,-15.67,-19.3]]}   # the opening formed in the old north wall at the foot of the new stair (hatched, door drawn)
def annex(OUT):
    P=[q for q in OUT['parts'] if q['id']=='ph'][0]
    for L in P['levels']:
        if L['y']==2.81:   # the pavilions' tripartite ground-floor windows (an opening in the front on the plans)
            L['glass']+=[[-33.4,-6.46,-30.5,-5.95,1],[13.8,-6.46,16.6,-5.95,1]]
        for b in PH_OPEN.get(L['y'],[]):
            L['walls']=cut(L['walls'],b); L['glass']=cut(L['glass'],b); L['floor'].append(list(b)); L.setdefault('doors',[]).append(list(b))
        A=ANNEX.get(L['y'])
        if not A: continue
        L['walls']+=[list(w) for w in A['walls']]; L['floor']+=[list(f) for f in A['floor']]
        L['roof']=L.get('roof',[])+[list(r) for r in A.get('roof',[])]
        L['parapet']=L.get('parapet',[])+[[r[0],r[1],r[2],r[1]+0.3] for r in A.get('roof',[])]+[[r[2]-0.3,r[1],r[2],r[3]] for r in A.get('roof',[])]
# ---- Portora House and Steele Hall: 'glazing' traced across an inside wall (rooms on both sides) is a doorway formed in the old
#      wall (drawn as an outlined opening on the plans), not a window: open it, floor it, carry the wall over it ----------------------
def inner_openings(OUT):
    for P in OUT['parts']:
        if P['kind']=='nb': continue
        for L in P['levels']:
            def onfloor(x,z): return any(f[0]<=x<=f[2] and f[1]<=z<=f[3] for f in L['floor'])
            keep=[]; opened=0
            for g in L['glass']:
                cx,cz=(g[0]+g[2])/2,(g[1]+g[3])/2; vert=(g[3]-g[1])>(g[2]-g[0]); t=(g[2]-g[0]) if vert else (g[3]-g[1])
                a=(cx-t/2-0.5,cz) if vert else (cx,cz-t/2-0.5); b=(cx+t/2+0.5,cz) if vert else (cx,cz+t/2+0.5)
                if onfloor(*a) and onfloor(*b) and max(g[2]-g[0],g[3]-g[1])>=0.7:
                    L['floor'].append([g[0],g[1],g[2],g[3]]); L.setdefault('doors',[]).append([g[0],g[1],g[2],g[3]]); opened+=1
                else: keep.append(g)
            L['glass']=keep
            # doorways in the outside walls of the house onto the court: floor across the wall's thickness
            print('inner openings',P['id'],L['y'],opened)
    # nothing drawn standing in a doorway (desk symbols drawn up to a wall the tracing opened)
    for P in OUT['parts']:
        a=P['ang']; ca,sa=math.cos(a),math.sin(a)
        for L in P['levels']:
            D=[[d[0]-0.35,d[1]-0.35,d[2]+0.35,d[3]+0.35] for d in L.get('doors',[])]
            L['furn']=[f for f in L.get('furn',[]) if not any(d[0]<f[0]<d[2] and d[1]<f[1]<d[3] for d in D)]
# ---- new build corridors (the plans' circulation fill, light grey): no stray wall pieces standing in them (door leaves and swing
#      lines the tracing took for wall), and a floor under every part of them inside the storey --------------------------------------
NB_LV={0.0:'-5.4',4.15:'0.0'}
def corridors(OUT):
    for P in OUT['parts']:
        if P['kind']!='nb': continue
        for L in P['levels']:
            lv=NB_LV[L['y']]; d=np.load('/home/claude/plans/out/%s_%s.npz'%(P['id'],lv)); X0,Z0,R=float(d['X0']),float(d['Z0']),float(d['res'])
            im=cv2.imread('/home/claude/plans/out/%s_%s.jpg'%(P['id'],lv)).astype(np.int16)
            C=(np.abs(im-208).max(2)<7).astype(np.uint8); C=cv2.morphologyEx(C,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))
            n,lab,st,_=cv2.connectedComponentsWithStats(C,4); keep=np.zeros(n,bool); keep[1:]=st[1:,cv2.CC_STAT_AREA]*R*R>4; C=keep[lab].astype(np.uint8)
            H,Wd=C.shape; NX=int(Wd*R/GL); NZ=int(H*R/GL)
            Cg=cv2.resize(C.astype(np.float32),(NX,NZ),interpolation=cv2.INTER_AREA)>=0.5
            k=int(0.3/GL); Ce=cv2.erode(Cg.astype(np.uint8),np.ones((2*k+1,2*k+1),np.uint8))>0
            # stray walls: mostly inside the corridor, away from its edges
            dropped=0; keepw=[]
            for r in L['walls']+L['glass']:
                i0,i1=int((r[0]-X0)/GL),int(np.ceil((r[2]-X0)/GL)); j0,j1=int((r[1]-Z0)/GL),int(np.ceil((r[3]-Z0)/GL))
                sub=Ce[max(0,j0):max(0,j1),max(0,i0):max(0,i1)]
                if sub.size and sub.mean()>0.3 and (r[2]-r[0])*(r[3]-r[1])<1.5 and not (len(r)>5 and r[5]=='seal'): dropped+=1; continue
                keepw.append(r)
            gl=set(map(id,L['glass'])); L['walls']=[r for r in keepw if id(r) not in gl]; L['glass']=[r for r in keepw if id(r) in gl]
            # nothing traced as furniture stands in a corridor (it reads as a table across the way)
            kf=[]
            for q in L.get('furn',[]):
                i=int((q[0]-X0)/GL); j=int((q[1]-Z0)/GL)
                if 0<=j<Ce.shape[0] and 0<=i<Ce.shape[1] and Ce[j,i]: continue
                kf.append(q)
            if 'furn' in L: print('corridor furniture removed',P['id'],L['y'],len(L['furn'])-len(kf)); L['furn']=kf
            # floor: corridor inside the storey's own floor area, not over a stair, not in the court or Portora House's extension
            F=raster(L['floor'],X0,Z0,NX,NZ); kk=int(1.5/GL)
            inside=cv2.morphologyEx(F,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*kk+1,2*kk+1)))
            nn,lb=cv2.connectedComponents((1-inside).astype(np.uint8),connectivity=4); bd=np.unique(np.concatenate([lb[0],lb[-1],lb[:,0],lb[:,-1]]))
            inside=(inside>0)|~np.isin(lb,bd)
            if P['id']=='nb0' and L['y']>4:   # the landing round the top of the curved stair in the north-east foyer (Level 01)
                bx_=[12.5,-115.5,26.5,-107.5]; m_=np.zeros_like(inside); m_[int((bx_[1]-Z0)/GL):int((bx_[3]-Z0)/GL),int((bx_[0]-X0)/GL):int((bx_[2]-X0)/GL)]=True; inside=inside|m_
            add=Cg&inside&(F==0)
            for st_ in OUT['stairs']:
                if st_['part']!=P['id']: continue
                b=st_.get('r') or st_.get('cut'); add[max(0,int((b[1]-Z0)/GL)-2):int((b[3]-Z0)/GL)+2,max(0,int((b[0]-X0)/GL)-2):int((b[2]-X0)/GL)+2]=False
            for b in ([CLEAR[0],CLEAR[1]-0.6,CLEAR[2],CLEAR[3]],[-18.5,-32.0,-2.5,-19.0]):
                if P['ang']==0: add[max(0,int((b[1]-Z0)/GL)):max(0,int((b[3]-Z0)/GL)),max(0,int((b[0]-X0)/GL)):max(0,int((b[2]-X0)/GL))]=False
            add=cv2.morphologyEx(add.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
            n2,lb2,st2,_=cv2.connectedComponentsWithStats(add,4); kp=np.zeros(n2,bool); kp[1:]=st2[1:,cv2.CC_STAT_AREA]*GL*GL>=0.8; add=kp[lb2]
            new=[r[:4] for r in merge_cells(add,X0,Z0)]; L['floor']+=new
            print('corridors',P['id'],L['y'],'stray walls dropped',dropped,'floor added',round(float(add.sum())*GL*GL,1),'m2')
# ---- doorways, last: each drawn door cut clean through its wall (both leaves of a double wall, door-leaf strokes left in the
#      opening), with floor across it ------------------------------------------------------------------------------------------------
def doors_final(OUT):
    n=0
    for P in OUT['parts']:
        if P['kind']!='nb': continue
        for L in P['levels']:
            for d in L.get('doors',[]):
                alx=(d[2]-d[0])>=(d[3]-d[1])
                if alx: b=[d[0],d[1]-0.7,d[2],d[3]+0.7]; par=lambda r:(r[2]-r[0])>=(r[3]-r[1])
                else:   b=[d[0]-0.7,d[1],d[2]+0.7,d[3]]; par=lambda r:(r[3]-r[1])>=(r[2]-r[0])
                for k in ('walls','glass'):
                    keep=[]
                    for r in L[k]:
                        hit=not (b[0]>=r[2] or b[2]<=r[0] or b[1]>=r[3] or b[3]<=r[1])
                        inside_core=not (d[0]>=r[2] or d[2]<=r[0] or d[1]>=r[3] or d[3]<=r[1])
                        if hit and (par(r) or inside_core or (r[2]-r[0])*(r[3]-r[1])<0.06): keep+=cut([r],b); n+=1
                        else: keep.append(r)
                    L[k]=keep
                L['floor'].append([d[0],d[1],d[2],d[3]])
    print('doorways cut clean:',n)
# ---- no roof slab where the storey above has its floor (they stood 0.35 m proud of that floor) --------------------------------------
def roofs_under_floors(OUT):
    for P in OUT['parts']:
        for i,L in enumerate(P['levels'][:-1]):
            N=P['levels'][i+1]; keep=[]
            for r in L.get('roof',[]):
                a=(r[2]-r[0])*(r[3]-r[1]); ov=sum(max(0,min(r[2],f[2])-max(r[0],f[0]))*max(0,min(r[3],f[3])-max(r[1],f[1])) for f in N['floor'])
                if a>0 and ov/a>0.3: continue
                cx,cz=(r[0]+r[2])/2,(r[1]+r[3])/2
                if any(q[0]-0.3<cx<q[2]+0.3 and q[1]-0.3<cz<q[3]+0.3 for q in N['walls']+N['floor']): continue
                keep.append(r)
            L['roof']=keep
# ---- Portora House: every gap left in its outside walls is a window (sash), except its doors: the new west entrance from the court,
#      the doors in the porticoes' recesses and the openings to its north extension ----------------------------------------------
PH_DOORWAYS={2.81:[[-27.69,-10.4,-20.83,-5.0],[4.27,-10.4,10.51,-5.0]]}   # (the west door of the Stage 4 drawings is not in the walkthrough: a window)
def glaze_old(OUT):
    P=[q for q in OUT['parts'] if q['id']=='ph'][0]
    for L in P['levels']:
        R_=L['walls']+L['glass']
        X0=min(r[0] for r in R_)-4; Z0=min(r[1] for r in R_)-4; X1=max(r[2] for r in R_)+4; Z1=max(r[3] for r in R_)+4   # (margin wider than the 3 m closing)
        NX=int((X1-X0)/GL)+1; NZ=int((Z1-Z0)/GL)+1
        Wm=raster(R_+L.get('doors',[]),X0,Z0,NX,NZ)
        k=int(1.0/GL); closed=cv2.morphologyEx(Wm,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*k+1,2*k+1)))
        n,lab=cv2.connectedComponents((1-closed).astype(np.uint8),connectivity=4); bd=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]]))
        kb=int(3.0/GL); hull=cv2.morphologyEx(Wm,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*kb+1,2*kb+1)))
        nh,lh=cv2.connectedComponents((1-hull).astype(np.uint8),connectivity=4); bh=np.unique(np.concatenate([lh[0],lh[-1],lh[:,0],lh[:,-1]]))
        outside=np.isin(lh,bh)&(hull==0)   # beyond the house's outside walls
        gap=(closed>0)&(Wm==0)&(cv2.dilate(outside.astype(np.uint8),np.ones((9,9),np.uint8))>0)
        xs=X0+(np.arange(NX)+0.5)*GL; zs=Z0+(np.arange(NZ)+0.5)*GL
        for b in PH_DOORWAYS.get(L['y'],[])+PH_OPEN.get(L['y'],[])+[[-18.5,-31.5,-4.5,-19.6]]:
            gap[np.ix_((zs>b[1])&(zs<b[3]),(xs>b[0])&(xs<b[2]))]=False
        n2,lb2,st2,_=cv2.connectedComponentsWithStats(gap.astype(np.uint8),8); new=[]
        for i in range(1,n2):
            x,y,w,h,a=st2[i]
            if a<6: continue
            bw,bh=w*GL,h*GL
            if min(bw,bh)>1.0 or max(bw,bh)<0.35 or max(bw,bh)>3.6: continue
            new.append([round(X0+x*GL,3),round(Z0+y*GL,3),round(X0+(x+w)*GL,3),round(Z0+(y+h)*GL,3),1])   # one pane across the gap
        L['glass']+=new
        print('glazed gaps',P['id'],L['y'],len(new))
_run0=run
# doorways read off the drawings where the traced walls closed a room off (door swing drawn; wing frame, storey y)
DOORCUTS={('nb0',-4.15):[[-78.5,-69.7,-77.4,-67.8],[-78.5,-64.7,-77.4,-62.8]],('nb0',0.0):[[14.15,-90.95,14.85,-89.8],[15.55,-101.35,16.65,-100.15],[-38.45,-41.35,-37.7,-40.3],[-37.75,-40.65,-35.45,-40.22],[-35.45,-40.65,-34.4,-40.15]]}
def unblock(OUT):
    """No stub of wall left standing in a doorway (seal pieces, slivers from the tracing)."""
    for P in OUT['parts']:
        for L in P['levels']:
            for b in DOORCUTS.get((P['id'],round(L['y'],2)),[]):
                L['walls']=cut(L['walls'],b); L['glass']=cut(L['glass'],b)
                if b not in L.setdefault('doors',[]): L['doors'].append(b); L['floor'].append(b)
    n=0
    for P in OUT['parts']:
        for L in P['levels']:
            D=L.get('doors',[])
            if not D: continue
            keep=[]
            for w in L['walls']:
                a=max(1e-6,(w[2]-w[0])*(w[3]-w[1])); small=max(w[2]-w[0],w[3]-w[1])<0.6 or (len(w)>5 and w[5]=='seal')
                hit=False
                for d in D:
                    ox=min(w[2],d[2]+0.05)-max(w[0],d[0]-0.05); oz=min(w[3],d[3]+0.05)-max(w[1],d[1]-0.05)
                    if ox>0 and oz>0 and small and ox*oz>0.4*a: hit=True; break
                if hit: n+=1
                else: keep.append(w)
            L['walls']=keep
    # seal pieces that close an inner doorway (floor on both sides): the doorway is real, open it again
    m=0
    for P in OUT['parts']:
        for L in P['levels']:
            F=L['floor']
            def onf(x,z): return any(f[0]-0.02<=x<=f[2]+0.02 and f[1]-0.02<=z<=f[3]+0.02 for f in F)
            keep=[]
            for w in L['walls']:
                if len(w)>5 and w[5]=='seal' and max(w[2]-w[0],w[3]-w[1])<=1.3:
                    cx=(w[0]+w[2])/2; cz=(w[1]+w[3])/2
                    if (w[2]-w[0])<(w[3]-w[1]): a,b=(cx-0.6,cz),(cx+0.6,cz)
                    else: a,b=(cx,cz-0.6),(cx,cz+0.6)
                    if onf(*a) and onf(*b): m+=1; L.setdefault('doors',[]).append(w[:4]); continue
                keep.append(w)
            L['walls']=keep
    # the way through every doorway: nothing small standing in the 0.7 m either side of it (frames and leaves traced as wall),
    # and no furniture in the 1.2 m either side
    s=f=0
    def tf(Q,P,r):   # a rectangle in wing Q's frame, as the box round it in wing P's frame
        a=Q.get('ang',0); b=P.get('ang',0); out=[]
        for x,z in ((r[0],r[1]),(r[2],r[1]),(r[0],r[3]),(r[2],r[3])):
            X=x*math.cos(a)+z*math.sin(a); Zw=-x*math.sin(a)+z*math.cos(a)
            out.append((X*math.cos(b)-Zw*math.sin(b), X*math.sin(b)+Zw*math.cos(b)))
        return [min(o[0] for o in out),min(o[1] for o in out),max(o[0] for o in out),max(o[1] for o in out)]
    for P in OUT['parts']:
        for L in P['levels']:
            Z=[]
            for Q in OUT['parts']:   # (the wings overlap where they meet: the other wing's doorways count too)
                for M in Q['levels']:
                    if abs(M['y']-L['y'])>0.3: continue
                    for d in M.get('doors',[]):
                        if (d[2]-d[0])>=(d[3]-d[1]): z0,z1=[d[0]+0.05,d[1]-0.7,d[2]-0.05,d[3]+0.7],[d[0]-0.15,d[1]-1.2,d[2]+0.15,d[3]+1.2]
                        else: z0,z1=[d[0]-0.7,d[1]+0.05,d[2]+0.7,d[3]-0.05],[d[0]-1.2,d[1]-0.15,d[2]+1.2,d[3]+0.15]
                        Z.append((z0,z1) if Q is P else (tf(Q,P,z0),tf(Q,P,z1)))
            def ov(w,z): return max(0,min(w[2],z[2])-max(w[0],z[0]))*max(0,min(w[3],z[3])-max(w[1],z[1]))
            keep=[]
            for w in L['walls']:
                a=max(1e-6,(w[2]-w[0])*(w[3]-w[1]))
                if max(w[2]-w[0],w[3]-w[1])<0.6 and any(ov(w,z[0])>0.3*a for z in Z): s+=1; continue
                keep.append(w)
            L['walls']=keep
            kf=[]
            for q in L.get('furn',[]):
                fr=[q[0]-q[2]/2,q[1]-q[3]/2,q[0]+q[2]/2,q[1]+q[3]/2]
                if any(ov(fr,z[1])>0.05 for z in Z): f+=1; continue
                kf.append(q)
            if 'furn' in L: L['furn']=kf
    print('stubs cleared from doorways:',n,'inner doorways reopened:',m,'passage stubs:',s,'furniture moved out of doorways:',f)
def run(OUT):
    _run0(OUT); court(OUT); tidy(OUT); corridors(OUT); grey_walls(OUT); annex(OUT); fill_floors(OUT); inner_openings(OUT); glaze_old(OUT); doors_final(OUT); roofs_under_floors(OUT); seal(OUT); unblock(OUT)

# ---- floors the tracing missed where the two wings meet (the lift foyer at the west end of the north range: the stair and lift stand
#      in it; at Level 00 its floor was in neither wing's sheet) ----------------------------------------------------------------------
FLOORADD={('nb0',0.0):[[11.4,-117.2,18.2,-110.4]]}
def add_floors(OUT):
    for P in OUT['parts']:
        for L in P['levels']:
            for r in FLOORADD.get((P['id'],round(L['y'],2)),[]): L['floor'].append(list(r))

# ---- every room reachable: where a storey's rooms are shut off from one another (Portora House and Steele Hall carry no door
#      tags; Level B1's openings are where the drawing has none), a doorway is opened through the thinnest stretch of wall between
#      two rooms, one per pair, until the storey is one connected place -----------------------------------------------------------
def connect_rooms(OUT, parts=('ph','sh','nb0','nb1'), only_b1_for_nb=True, focus=None):
    added={}
    for P in OUT['parts']:
        if P['id'] not in parts: continue
        for L in P['levels']:
            if P['kind']=='nb' and only_b1_for_nb and L['y']>-1 and focus is None: continue
            FP=[]
            if focus is not None:
                a_=P.get('ang',0); ca,sa=math.cos(a_),math.sin(a_)
                for (fy,fx,fz) in focus:
                    if abs(fy-L['y'])>0.3: continue
                    lx,lz=fx*ca-fz*sa, fx*sa+fz*ca
                    if any(f[0]<=lx<=f[2] and f[1]<=lz<=f[3] for f in L['floor']): FP.append((lx,lz))
                if not FP: continue
                print('  focus',P['id'],L['y'],FP)
            R_=L['floor']+L['walls']+L['glass']
            if not L['floor']: continue
            X0=min(r[0] for r in R_)-1; Z0=min(r[1] for r in R_)-1; X1=max(r[2] for r in R_)+1; Z1=max(r[3] for r in R_)+1
            NX=int((X1-X0)/GL)+1; NZ=int((Z1-Z0)/GL)+1
            # a stair standing on this floor (or rising through it) takes its footprint: what is only reached up or down its
            # flights is a room of its own here, and needs a doorway of its own
            SR=[]
            for st in OUT.get('stairs',[]):
                if st['part']!=P['id'] or st['type']=='flat': continue
                if abs(st['y0']-L['y'])>0.3 and abs(st['y1']-L['y'])>0.3: continue
                SR.append(st['cut'] if st['type']=='ucurve' else st['r'])
            Fm=raster(L['floor'],X0,Z0,NX,NZ); Wm=raster(L['walls']+L['glass']+SR,X0,Z0,NX,NZ)
            k=int(round(0.3/GL)); body=cv2.dilate(Wm,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*k+1,2*k+1)))
            free=((Fm>0)&(body==0)).astype(np.uint8)
            n,lab,st,_=cv2.connectedComponentsWithStats(free,connectivity=4)
            big=np.zeros(n,bool); big[1:]=st[1:,cv2.CC_STAT_AREA]*GL*GL>=(3.0 if focus is None else 0.6)
            lab=np.where(big[lab],lab,0)
            FOC=set()
            for (lx,lz) in FP:
                i_=int((lx-X0)/GL); j_=int((lz-Z0)/GL)
                win=lab[max(0,j_-20):j_+21, max(0,i_-20):i_+21]; v=win[win>0]
                if v.size: FOC.add(int(np.bincount(v).argmax()))
                if focus is not None: print('   focus at',round(lx,1),round(lz,1),'label',(int(np.bincount(v).argmax()) if v.size else None),'area',(round(float(st[int(np.bincount(v).argmax()),cv2.CC_STAT_AREA])*GL*GL,1) if v.size else None))
            par=list(range(n)); JOINED=set()
            def find(a):
                while par[a]!=a: par[a]=par[par[a]]; a=par[a]
                return a
            # crossings: a wall between two different rooms, at most 1.4 m from free floor to free floor (then, for rooms still shut off,
            # through the old houses' thick masonry: up to 3.2 m)
            MIN=int((1.0 if focus is None else 0.6)/GL); newd=[]
            for DM in (1.4,3.2):
                D=int(DM/GL); cands=[]
                for axis in (1,0):   # 1: across x (wall runs along z); 0: across z
                    Lb=lab if axis==1 else lab.T
                    H_,W_=Lb.shape
                    left=np.zeros_like(Lb); ldist=np.full(Lb.shape,10**6); right=np.zeros_like(Lb); rdist=np.full(Lb.shape,10**6)
                    cur=np.zeros(H_,Lb.dtype); cd=np.full(H_,10**6)
                    for i in range(W_):
                        f=Lb[:,i]>0; cur=np.where(f,Lb[:,i],cur); cd=np.where(f,0,cd+1); left[:,i]=cur; ldist[:,i]=cd
                    cur=np.zeros(H_,Lb.dtype); cd=np.full(H_,10**6)
                    for i in range(W_-1,-1,-1):
                        f=Lb[:,i]>0; cur=np.where(f,Lb[:,i],cur); cd=np.where(f,0,cd+1); right[:,i]=cur; rdist[:,i]=cd
                    ok=(Lb==0)&(left>0)&(right>0)&(left!=right)&(ldist+rdist<=D)
                    for i in np.unique(np.nonzero(ok)[1]):
                        col=ok[:,i]; j=0
                        while j<H_:
                            if not col[j]: j+=1; continue
                            a_,b_=left[j,i],right[j,i]; s_=j
                            while j<H_ and col[j] and left[j,i]==a_ and right[j,i]==b_: j+=1
                            if j-s_>=MIN:
                                m=(s_+j)//2; th=(ldist[m,i]+rdist[m,i])
                                cands.append((th, j-s_, axis, i, m, int(a_), int(b_), int(ldist[m,i]), int(rdist[m,i])))
                cands.sort(key=lambda c:(c[0],-c[1]))
                for th,ln,axis,i,m,a_,b_,ld,rd in cands:
                    ra,rb=find(a_),find(b_)
                    if ra==rb: continue
                    if focus is not None:
                        fr={find(f) for f in FOC if f not in JOINED}
                        hit=[f for f in FOC if f not in JOINED and find(f) in (ra,rb)]
                        if not hit: continue
                        JOINED.update(hit)
                    par[ra]=rb
                    lo=(i-ld)*GL; hi=(i+rd)*GL; c0=(m*GL)-0.55; c1=(m*GL)+0.55
                    if axis==1: r=[X0+lo,Z0+c0,X0+hi,Z0+c1]
                    else: r=[X0+c0,Z0+lo,X0+c1,Z0+hi]
                    newd.append([round(v,3) for v in r])
            for r in newd:
                L['walls']=cut(L['walls'],r); L['glass']=cut(L['glass'],r); L['floor'].append(r); L.setdefault('doors',[]).append(r)
            added[(P['id'],L['y'])]=len(newd)
    print('doorways opened between shut-off rooms:' if focus is None else 'doorways opened into rooms nobody could reach:',added)

# ---- the old houses: a narrow strip left unfloored between two floored rooms (a partition the tracing missed, or the floor run
#      not drawn through an opening) is floored, so nobody drops through to the ground ---------------------------------------
def fill_gaps(OUT, parts=('sh','ph'), W_=1.6):
    n={}
    for P in OUT['parts']:
        if P['id'] not in parts: continue
        for L in P['levels']:
            R_=L['floor']+L['walls']+L['glass']
            if not L['floor']: continue
            X0=min(r[0] for r in R_)-1; Z0=min(r[1] for r in R_)-1; X1=max(r[2] for r in R_)+1; Z1=max(r[3] for r in R_)+1
            NX=int((X1-X0)/GL)+1; NZ=int((Z1-Z0)/GL)+1
            Fm=raster(L['floor'],X0,Z0,NX,NZ); Wm=raster(L['walls']+L['glass'],X0,Z0,NX,NZ)
            k=int(W_/GL)|1; S=(Fm|Wm).astype(np.uint8)
            cx=cv2.morphologyEx(S,cv2.MORPH_CLOSE,np.ones((1,k),np.uint8)); cz=cv2.morphologyEx(S,cv2.MORPH_CLOSE,np.ones((k,1),np.uint8))
            add=((cx|cz)>0)&(S==0)
            m=add.astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
            rs=[r[:4] for r in merge_cells(m,X0,Z0)] if m.any() else []
            L['floor']+=rs; n[(P['id'],L['y'])]=round(float(m.sum())*GL*GL,1)
    print('floor gaps filled (m2):',n)

# ---- no slot open to the roof: where a storey of the new build has floor but nothing above it at its ceiling - neither the next
#      storey's floor (in either wing) nor a roof - the storey above is floored there if the gap lies inside it (its floor drawn
#      short of the facade or the wing joint), else the storey is roofed there. Stair wells, lift shafts and the halls stay open --
LIFTS_W=[[18.47,-63.72,20.34,-61.95],[18.35,-115.6,20.0,-113.95],[-36.0,-91.95,-34.0,-90.75]]
def close_ceilings(OUT, parts=('nb0','nb1')):
    PART={p['id']:p for p in OUT['parts']}; rep={}
    def tf_for(src, dst):   # src part-local -> dst part-local
        a=PART[src].get('ang',0); b=PART[dst].get('ang',0); ca,sa=math.cos(a),math.sin(a); cb,sb=math.cos(b),math.sin(b)
        def f(x,z):
            X,Z=x*ca+z*sa, -x*sa+z*ca
            return (X*cb-Z*sb, X*sb+Z*cb)
        return f
    def tfw(dst):
        b=PART[dst].get('ang',0); cb,sb=math.cos(b),math.sin(b)
        return lambda X,Z:(X*cb-Z*sb, X*sb+Z*cb)
    for P in OUT['parts']:
        if P['id'] not in parts: continue
        for li,L in enumerate(P['levels']):
            top=li==len(P['levels'])-1
            NL=P['levels'][li+1] if not top else {'y':L['y']+L['h'],'floor':[],'walls':[],'glass':[],'extent':[]}; y=L['y']; yt=NL['y']
            R_=L['floor']
            if not R_: continue
            X0=min(r[0] for r in R_)-1; Z0=min(r[1] for r in R_)-1; X1=max(r[2] for r in R_)+1; Z1=max(r[3] for r in R_)+1
            NX=int((X1-X0)/GL)+1; NZ=int((Z1-Z0)/GL)+1
            Fm=raster(L['floor'],X0,Z0,NX,NZ)
            cov=np.zeros_like(Fm)
            for Q in OUT['parts']:
                tf=None if Q['id']==P['id'] else tf_for(Q['id'],P['id'])
                for M in Q['levels']:
                    if abs(M['y']-yt)<0.05: cov|=raster(M['floor'],X0,Z0,NX,NZ,tf)
                    if abs(M['y']-y)<0.05: cov|=raster(M.get('roof',[]),X0,Z0,NX,NZ,tf)
            hol=np.zeros_like(Fm)
            for st in OUT.get('stairs',[]):
                if st.get('ext') or st['type']=='flat': continue
                if not (abs(st['y1']-yt)<0.05 or (abs(st['y0']-y)<0.05)): continue
                r=st.get('r') or st.get('cut'); tf=None if st['part']==P['id'] else tf_for(st['part'],P['id'])
                hol|=raster([[r[0]-0.4,r[1]-0.4,r[2]+0.4,r[3]+0.4]],X0,Z0,NX,NZ,tf)
            hol|=raster([[l[0]-0.2,l[1]-0.2,l[2]+0.2,l[3]+0.2] for l in LIFTS_W],X0,Z0,NX,NZ,tfw(P['id']))
            hol|=raster([[t[2],t[3],t[4],t[5]] for t in OUT.get('tall',[]) if t[0]==P['id'] and abs(t[1]-y)<0.05],X0,Z0,NX,NZ)
            if top:   # (the top storey of each teaching wing is under its pitched roof: js/world.js PITCH)
                for pid,r in (('nb0',[7.0,-112.6,27.5,-34.3]),('nb1',[-72.5,-130.5,14.5,-109.5])):
                    cov|=raster([r],X0,Z0,NX,NZ,None if pid==P['id'] else tf_for(pid,P['id']))
            rem=(Fm>0)&(cov==0)&(hol==0)
            rem=rem.astype(np.uint8)   # (slots down to a hand's width: a 0.2 m slot along a facade is a dark line across the ceiling)
            n,lab,st_,_=cv2.connectedComponentsWithStats(rem,connectivity=4)
            keep=np.zeros(n,bool); keep[1:]=st_[1:,cv2.CC_STAT_AREA]*GL*GL>=0.1; rem=keep[lab].astype(np.uint8)
            if not rem.any(): continue
            Em=raster(NL['floor']+NL['walls']+NL['glass']+NL.get('extent',[]),X0,Z0,NX,NZ)
            Em=cv2.dilate(Em,np.ones((7,7),np.uint8))
            up=(rem>0)&(Em>0); rf=(rem>0)&(Em==0)
            NL['floor']+=[r[:4] for r in merge_cells(up.astype(np.uint8),X0,Z0)] if up.any() else []
            L.setdefault('roof',[]); L['roof']+=[r[:4] for r in merge_cells(rf.astype(np.uint8),X0,Z0)] if rf.any() else []
            rep[(P['id'],y)]=(round(float(up.sum())*GL*GL,1),round(float(rf.sum())*GL*GL,1))
    print('ceilings closed (floored above m2, roofed m2):',rep)
