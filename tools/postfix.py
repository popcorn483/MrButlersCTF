# clean-up of the traced geometry against the drawings themselves:
#  - every part kept within its own roof on the Stage 4 roof plan (new build: grey roofs; Portora House / Steele Hall: the pink
#    listed-building roofs): lines of the yards, ramps, steps and planters drawn beside the buildings are not walls
#  - the movable partition between the Multi Purpose Hall and the circulation (dashed on the Level 00 plan) left open
#  - no floor over the double-height halls
#  - specks of wall too small to be walls (traced dots and text strokes) dropped
import json, math, numpy as np, cv2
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
            L['furn']=[f for f in L.get('furn',[]) if not (CLEAR[0]<f[0]<CLEAR[2] and CLEAR[1]<f[1]<CLEAR[3])]
            n[(P['id'],L['y'])]=k0-sum(len(L.get(k,[])) for k in ('walls','glass','floor','roof','parapet','doors'))
    c=CORE; t=c['t']; nb=[P for P in OUT['parts'] if P['id']=='nb0'][0]
    for li,L in enumerate(nb['levels']):
        L['walls']+=[[c['x0'],c['zn'],c['x0']+t,c['zs'],1],[c['x1']-t,c['zn'],c['x1'],c['zs'],2],[c['x0'],c['zn']-0.3,-43.42,c['zn'],0]]
        if li==0:
            L['walls']+=[[c['x0'],c['zs']-t,c['door'][0],c['zs'],4],[c['door'][1],c['zs']-t,c['x1'],c['zs'],4]]
            L['doors']=L.get('doors',[])+[[c['door'][0],c['zs']-t,c['door'][1],c['zs']]]
        else:
            L['walls']+=[[c['x0'],c['zs']-t,c['x1'],c['zs'],4]]
            L['roof']=L.get('roof',[])+[[c['x0'],c['zn'],c['x1'],c['zs']]]
            L['parapet']=L.get('parapet',[])+[[c['x0'],c['zs']-0.3,c['x1'],c['zs']],[c['x0'],c['zn'],c['x0']+0.3,c['zs']],[c['x1']-0.3,c['zn'],c['x1'],c['zs']]]
        L['floor']+=[[c['x0']+t,c['zn'],c['x1']-t,c['zs']-t]]
        # the core's landing strip runs on north into the main street (Level 00) and the lobby over it (Level 01)
        L['walls']=cut(L['walls'],[-43.42,-35.3,-41.69,-34.45]); L['glass']=cut(L['glass'],[-43.42,-35.3,-41.69,-34.45])
        L['floor']+=[[-43.42,-35.3,-41.69,-34.45]]; L.setdefault('doors',[]).append([-43.42,-35.3,-41.69,-34.45])
    print('court cleared:',n)
# ---- Portora House and Steele Hall: a floor in every room, wall to wall (the traced floors miss rooms whose fill is drawn) --------
def fill_floors(OUT):
    for P in OUT['parts']:
        if P['kind']=='nb': continue
        for li,L in enumerate(P['levels']):
            R_=L['walls']+L['glass']
            if not R_: continue
            X0=min(r[0] for r in R_)-2; Z0=min(r[1] for r in R_)-2; X1=max(r[2] for r in R_)+2; Z1=max(r[3] for r in R_)+2
            NX=int((X1-X0)/GL)+1; NZ=int((Z1-Z0)/GL)+1
            Wm=raster(R_,X0,Z0,NX,NZ); Fm=raster(L['floor'],X0,Z0,NX,NZ)
            k=int(0.7/GL); closed=cv2.morphologyEx(Wm,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*k+1,2*k+1)))
            n,lab=cv2.connectedComponents((1-closed).astype(np.uint8),connectivity=4)
            border=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]]))
            inside=(~np.isin(lab,border)).astype(np.uint8)|closed
            add=inside&(1-Fm)&(1-Wm)
            add=cv2.morphologyEx(add,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
            new=[r[:4] for r in merge_cells(add>0,X0,Z0)]
            L['floor']+=new
            print('floors filled',P['id'],L['y'],len(new),'pieces',round(float(add.sum())*GL*GL,1),'m2')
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
_run0=run
def run(OUT):
    _run0(OUT); court(OUT); tidy(OUT); grey_walls(OUT); annex(OUT); fill_floors(OUT); inner_openings(OUT); seal(OUT)
