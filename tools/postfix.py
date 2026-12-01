# clean-up of the traced geometry against the drawings themselves:
#  - every part kept within its own roof on the Stage 4 roof plan (new build: grey roofs; Portora House / Steele Hall: the pink
#    listed-building roofs): lines of the yards, ramps, steps and planters drawn beside the buildings are not walls
#  - the movable partition between the Multi Purpose Hall and the circulation (dashed on the Level 00 plan) left open
#  - no floor over the double-height halls
#  - specks of wall too small to be walls (traced dots and text strokes) dropped
import json, math, numpy as np, cv2
F=np.load('/home/claude/plans/out/nb_footprint.npz'); FPN=F['fp']; FPO=F['old']; FX0,FZ0,FG=float(F['X0']),float(F['Z0']),float(F['G'])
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
            Fm=raster(L['floor'],X0,Z0,NX,NZ); Wm=raster(L['walls']+L['glass'],X0,Z0,NX,NZ)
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
            if li>0:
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
_run0=run
def run(OUT):
    _run0(OUT); tidy(OUT); seal(OUT)
