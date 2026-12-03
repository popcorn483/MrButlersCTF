# Exact school geometry for the replica, from the architects' drawings (outputs of exact_walls.py / exact_ph.py / exact_sh.py in out/).
# Metres; y = height above the new build's Level 00 (+72.15 AOD: Proposed Building Sections, ERGS-IEA-G-(00)-SE-1500, with Level B1
# +68.00 and Level 01 +76.30). Each part has its own frame (the north wing is turned 18 degrees).
import json, math, re, os, numpy as np, cv2
from scipy import ndimage as ndi
LV={'nb':{-10.8:-4.15,-5.4:0.0,0.0:4.15},   # Level B1 +68.00, Level 00 +72.15, Level 01 +76.30
       # Level 00 +72.15, Level 01 +76.30 (building sections)
    'ph':{-5.4:0.0,0.0:2.81,5.4:7.58},   # Portora House basement = new Level 00 (L00 sheet note); ground floor +74.96 (L01 drawing)
    'sh':{-5.4:0.0,0.0:4.15}}             # Steele Hall Level 00 = new Level 00 (L00 sheet note); its upper floor meets the new Level 01
TOPH={'nb':4.0,'ph':4.6,'sh':7.2}   # storey height of the top floor (to the roof): approximate, from the consultation video
PARTS=[('nb0','nb',(-10.8,-5.4,0.0)),('nb1','nb',(-10.8,-5.4,0.0)),('ph','ph',(-5.4,0.0,5.4)),('sh','sh',(-5.4,0.0))]
def merge_rects(cells,X0,Z0,G):
    Hc,Wc=cells.shape; out=[]; active={}
    for j in range(Hc+1):
        runs=set()
        if j<Hc:
            d=np.diff(np.concatenate(([0],cells[j].astype(np.int8),[0])))
            runs=set(zip(np.flatnonzero(d==1).tolist(),np.flatnonzero(d==-1).tolist()))
        for k in list(active):
            if k not in runs: a,b=k; out.append([X0+a*G,Z0+active[k]*G,X0+b*G,Z0+j*G]); del active[k]
        for k in runs:
            if k not in active: active[k]=j
    R=sorted(out,key=lambda r:(r[1],r[3],r[0])); o2=[]
    for r in R:
        if o2 and abs(o2[-1][1]-r[1])<1e-6 and abs(o2[-1][3]-r[3])<1e-6 and abs(o2[-1][2]-r[0])<1e-6: o2[-1][2]=r[2]
        else: o2.append(list(r))
    return [[round(v,3) for v in r] for r in o2]
def cells(m,k=3,th=0.45):
    H,W=m.shape; return m[:H//k*k,:W//k*k].reshape(H//k,k,W//k,k).mean(axis=(1,3))>=th
def fill_small(m,maxa_px):
    lab,n=ndi.label(~m)
    if n==0: return m
    sizes=ndi.sum(np.ones_like(m),lab,range(1,n+1))
    edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])).tolist())
    small=[i+1 for i,s in enumerate(sizes) if s<=maxa_px and (i+1) not in edge]
    return m|np.isin(lab,small)
DOORS=json.load(open('/home/claude/doors/doors.json'))   # door_carve.py
# Level B1 from the Stage 4 vector drawing (vec/vb1.py): its doorways are the drawn gaps in its walls
DOORS=[d for d in DOORS if not (d['part'] in ('nb0','nb1') and abs(d['y']+4.15)<0.3)]+json.load(open('vec/b1_doors.json'))
# (and every doorway whose threshold the B1 drawing marks - vec/b1_blue.py: it replaces a gap-doorway found at the same place)
_B1T=json.load(open('vec/b1_doors_blue.json')); _ov=lambda a,b: a[0]<b[2] and a[2]>b[0] and a[1]<b[3] and a[3]>b[1]
DOORS=[d for d in DOORS if not (abs(d['y']+4.15)<0.3 and any(t['part']==d['part'] and _ov(t['box'],d['box']) for t in _B1T))]+_B1T
def cut(rects,b):   # rectangles minus box b (keeps any extra fields)
    out=[]
    for r in rects:
        if b[0]>=r[2] or b[2]<=r[0] or b[1]>=r[3] or b[3]<=r[1]: out.append(r); continue
        ex=r[4:]
        for q in ([r[0],r[1],r[2],b[1]],[r[0],b[3],r[2],r[3]],[r[0],max(r[1],b[1]),b[0],min(r[3],b[3])],[b[2],max(r[1],b[1]),r[2],min(r[3],b[3])]):
            if q[2]-q[0]>0.02 and q[3]-q[1]>0.02: out.append([round(v,3) for v in q]+ex)
    return out
OUT={'datum':72.15,'parts':[]}
for pid,kind,levels in PARTS:
    P={'id':pid,'kind':kind,'levels':[]}
    for li,lv in enumerate(levels):
        d=np.load('out/%s_%s.npz'%(pid,lv)); wall=d['wall']; glass=d['glass']; colm=d['colm']; X0=float(d['X0']); Z0=float(d['Z0']); RES=float(d['res']); ang=float(d['ang'])
        if kind=='nb' and lv>-10:   # Level 00/01: every wall and window the colour plan draws (vec/vr.py)
            import sys as _s; _s.path.insert(0,'/home/claude/plans/vec'); import vr
            vr.DOORS_FOR[(pid,'%s'%lv)]=[]   # (doors from the drawing's own door tags: vr.tag_doors)
            _T=json.load(open('door_tags.json'))['L00' if lv<-1 else 'L01']; _ca,_sa=math.cos(ang),math.sin(ang)
            vr.TAGS[(pid,'%s'%lv)]=[(t[0],t[1]*_ca-t[2]*_sa,t[1]*_sa+t[2]*_ca) for t in _T if t[0][:2] in ('ID','ED') and t[0][2:4]==('00' if lv<-1 else '01')]
            wall,glass=vr.combine(pid,'%s'%lv,d)
            # glazing is a line: a window in an outside wall reads as a band up to ~0.45 m across (the wall's depth, sill and frame).
            # What the reading took for glass that is thicker than 0.55 m is something else drawn in grey - a run of desks along a
            # wall, the risers of steps, raked seating - and none of it stands as a screen: dropped (the glazing beside it stays)
            gu_=glass.astype(np.uint8); Dk_=int(0.55/RES)|1
            th_=cv2.morphologyEx(gu_,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(Dk_,Dk_)))
            th_=cv2.dilate(th_,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))&gu_
            print(pid,lv,'thick glass dropped m2',round(float(th_.sum())*RES*RES,1))
            glass=glass&~(th_>0)
        P['ang']=ang; G=3*RES; px_m2=RES*RES
        if kind in ('ph','sh'):   # masonry is drawn solid grey; anything white taken as wall must be a straight partition 1 m+ long
            img0=cv2.imread('out/%s_%s.jpg'%(pid,lv)); g0=img0.min(axis=2)
            greyw=wall&(g0<225); ww=(wall&~greyw).astype(np.uint8); L1=int(1.0/RES)
            ww=(cv2.morphologyEx(ww,cv2.MORPH_OPEN,np.ones((1,L1),np.uint8))|cv2.morphologyEx(ww,cv2.MORPH_OPEN,np.ones((L1,1),np.uint8)))>0
            wall=greyw|ww
        # drop drawn door leaves standing open (thin diagonal strokes picked up as wall): keep only wall pixels on a horizontal or
        # vertical run of 0.15 m or more (real walls, even angled ones, are thicker than that across)
        wu=wall.astype(np.uint8); k9=max(5,int(0.15/RES))
        wall=wall&((cv2.morphologyEx(wu,cv2.MORPH_OPEN,np.ones((1,k9),np.uint8))|cv2.morphologyEx(wu,cv2.MORPH_OPEN,np.ones((k9,1),np.uint8)))>0)
        if kind=='nb':
            mine=d['mine']; base=(colm|wall|glass)&mine
            u=base.astype(np.uint8); L=int(0.9/RES)|1
            closed=u|cv2.morphologyEx(u,cv2.MORPH_CLOSE,np.ones((1,L),np.uint8))|cv2.morphologyEx(u,cv2.MORPH_CLOSE,np.ones((L,1),np.uint8))
            floor=fill_small(closed>0,300/px_m2)&mine   # (white corridors, stores, stairs enclosed by walls; voids over double-height halls are larger)
            floor=cv2.morphologyEx(floor.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9),np.uint8))>0
            if lv>-10 and (pid,'%s'%lv) in vr.INSIDE:
                # every space inside the building's outline is floored, except open voids (over double-height halls): wide areas -
                # over 4.5 m across both ways - drawn with no room fill
                ins=vr.INSIDE[(pid,'%s'%lv)]&~wall&~glass
                wht=(ins&~colm).astype(np.uint8); kk=int(2.25/RES)
                wide=cv2.morphologyEx(wht,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*kk+1,2*kk+1)))>0
                floor|=ins&~wide
            extent=fill_small(floor|wall|glass,1500/px_m2)&mine
        else:
            # the building's inside: within its outermost walls along every row and every column (openings in the facade do not let the
            # outside in), and the floor reaches only to the walls' outer faces (no slab standing proud of the facade)
            wg=(wall|glass)
            n_,lb_,st_,_=cv2.connectedComponentsWithStats(wg.astype(np.uint8),8)
            big=st_[:,4]*RES*RES>=0.5; big[0]=False; wg=big[lb_]
            def span(m,axis):
                A=m if axis==1 else m.T
                c1=np.maximum.accumulate(A,axis=1); c2=np.maximum.accumulate(A[:,::-1],axis=1)[:,::-1]
                r=c1&c2; return r if axis==1 else r.T
            hull=span(wg,1)&span(wg,0)
            fo=d['foot']>0
            floor=hull&fo if lv<-1 else hull.copy()   # (below ground only where it is dug out: the unexcavated ground under the house stays solid)
            extent=hull.copy()
            if kind=='sh':   # Steele Hall is the one stone box: nothing of it beyond its outside walls (the sunken areas round it are outdoors)
                jj,ii=np.mgrid[0:floor.shape[0],0:floor.shape[1]]; bx=((X0+ii*RES)>=-60.75)&((X0+ii*RES)<=-49.85)&((Z0+jj*RES)>=-35.7)&((Z0+jj*RES)<=-6.3)
                floor&=bx; extent&=bx
        cw=cells(wall); cg=cells(glass)&~cw; cf=cells(floor,th=0.5); ce=cells(extent,th=0.5)
        # outside faces (for brick / render / stone outside and plaster inside)
        outc=~ce
        walls=merge_rects(cw,X0,Z0,G)
        if os.environ.get('DBG') and pid=='nb0' and lv==-5.4: print('DBG after merge',[w for w in walls if w[0]<-74.6 and w[2]>-75.6 and w[1]<-72.3 and w[3]>-74.2])
        for r in walls:
            vert=(r[3]-r[1])>=(r[2]-r[0]); f=0; best=0.5; dd=0.2; fl=0; bl=0.5
            for k,(xa,za,xb,zb) in enumerate(((r[0]-dd,r[1],r[0],r[3]),(r[2],r[1],r[2]+dd,r[3]),(r[0],r[1]-dd,r[2],r[1]),(r[0],r[3],r[2],r[3]+dd))):
                ia=max(0,int(round((xa-X0)/G))); ib=min(outc.shape[1],int(round((xb-X0)/G))); ja=max(0,int(round((za-Z0)/G))); jb=min(outc.shape[0],int(round((zb-Z0)/G)))
                o=outc[ja:jb,ia:ib].mean() if ib>ia and jb>ja else 1.0
                if (k<2)==vert:
                    if o>bl: bl=o; fl=k+1
                elif o>best: best=o; f=k+1
            if fl: f=fl                      # a long face out of doors wins; otherwise a short one (the piers between windows)
            r.append(f); continue
            for k,(xa,za,xb,zb) in enumerate(()):
                if (k<2)!=vert: continue
                ia=max(0,int(round((xa-X0)/G))); ib=min(outc.shape[1],int(round((xb-X0)/G))); ja=max(0,int(round((za-Z0)/G))); jb=min(outc.shape[0],int(round((zb-Z0)/G)))
                o=outc[ja:jb,ia:ib].mean() if ib>ia and jb>ja else 1.0
                if o>best: best=o; f=k+1
            r.append(f)
        # the thin blockwork partitions the wall masks miss (partitions3.py): walls, plastered both faces, long enough to matter
        if False:   # (the walls are complete as drawn: no partitions guessed in)
            import partitions3
            img_=cv2.imread('out/%s_%s.jpg'%(pid,lv)); yy_=LV[kind][lv]; dpx=np.zeros(wall.shape,bool)
            for dr in DOORS:
                if dr['part']!=pid or abs(dr['y']-yy_)>0.3: continue
                b=dr['box']; i0=int((b[0]-0.1-X0)/RES); i1=int((b[2]+0.1-X0)/RES)+1; j0=int((b[1]-0.1-Z0)/RES); j1=int((b[3]+0.1-Z0)/RES)+1
                dpx[max(0,j0):max(0,j1),max(0,i0):max(0,i1)]=True
            pm=partitions3.find(img_,RES,wall|glass,dpx)
            pr=merge_rects(cells(pm),X0,Z0,G); npr=0
            for r in pr:
                w_,h_=r[2]-r[0],r[3]-r[1]
                if max(w_,h_)<0.6 or min(w_,h_)<0.05: continue
                if w_>=h_: r=[r[0]-0.1,r[1],r[2]+0.1,r[3]]
                else: r=[r[0],r[1]-0.1,r[2],r[3]+0.1]
                walls.append([round(v,3) for v in r]+[0,'part']); npr+=1
            print(pid,lv,'partitions added',npr,'(%.1f m2)'%(pm.sum()*RES*RES))
        # furniture as drawn: white objects inside the coloured rooms (tables, desks, worktops, benches, chairs)
        img=cv2.imread('out/%s_%s.jpg'%(pid,lv)); mnc=img.min(axis=2); mxc=img.max(axis=2)
        wht=((mnc>=236)&(mxc-mnc<14)&floor&~wall&~glass).astype(np.uint8)
        wht=cv2.morphologyEx(wht,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
        nn,lab_,st_,cen_=cv2.connectedComponentsWithStats(wht,4)
        roomc=cv2.dilate(colm.astype(np.uint8),np.ones((9,9),np.uint8))>0
        furn=[]
        for k in range(1,nn):
            a_=st_[k,4]*px_m2
            if a_<0.1 or a_>7.0: continue
            m_=(lab_==k); x_,y_,w_,h_=st_[k,0],st_[k,1],st_[k,2],st_[k,3]
            p_=24; ya,yb,xa,xb=max(0,y_-p_),y_+h_+p_,max(0,x_-p_),x_+w_+p_
            sub=m_[ya:yb,xa:xb]
            ring=(cv2.dilate(sub.astype(np.uint8),np.ones((41,41),np.uint8))>0)&~sub
            if not ring.any() or roomc[ya:yb,xa:xb][ring].mean()<0.3: continue      # not standing in a coloured room
            x_,y_=xa,ya
            cnts,_=cv2.findContours(sub.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
            (cx_,cy_),(rw,rh),ra=cv2.minAreaRect(cnts[0])
            if rw*rh<=0 or a_/(rw*rh*px_m2)<0.68: continue
            mo=cv2.moments(sub.astype(np.uint8)); bx_,by_,bw_,bh_=cv2.boundingRect(cnts[0])
            if mo['m00']>0 and max(abs(mo['m10']/mo['m00']-(bx_+bw_/2))/bw_,abs(mo['m01']/mo['m00']-(by_+bh_/2))/bh_)>0.035: continue   # lopsided: a door swing, not furniture                     # not box-shaped (symbols, text, door swings)
            W_=(rw+3)*RES; D_=(rh+3)*RES                                     # (the outline is part of the object)
            mn_=min(W_,D_); mx_=max(W_,D_)
            if mn_<0.36: continue                                              # (door leaves and thresholds are thinner)
            kind_='chair' if a_<0.3 and mx_<0.75 else ('counter' if mn_<0.75 and mx_>1.5 else 'table')
            if kind_=='table' and abs(rw-rh)/max(rw,rh)<0.15 and a_/(rw*rh*px_m2)<0.86: kind_='round'
            furn.append([round(X0+(x_+cx_)*RES,3),round(Z0+(y_+cy_)*RES,3),round(W_,2),round(D_,2),round(math.radians(ra),4),kind_])
        y=LV[kind][lv]; nxt=LV[kind].get(levels[li+1]) if li+1<len(levels) else None

        glz=merge_rects(cg,X0,Z0,G)
        for r in glz:
            vert=(r[3]-r[1])>=(r[2]-r[0]); dd=0.35; o=0
            sides=((r[0]-dd,r[1],r[0],r[3]),(r[2],r[1],r[2]+dd,r[3])) if vert else ((r[0],r[1]-dd,r[2],r[1]),(r[0],r[3],r[2],r[3]+dd))
            for (xa,za,xb,zb) in sides:
                ia=max(0,int(round((xa-X0)/G))); ib=min(outc.shape[1],int(round((xb-X0)/G))); ja=max(0,int(round((za-Z0)/G))); jb=min(outc.shape[0],int(round((zb-Z0)/G)))
                if ib>ia and jb>ja: o=max(o,outc[ja:jb,ia:ib].mean())
            r.append(1 if o>0.5 else 0)
        lvl={'y':y,'h':round((nxt-y) if nxt is not None else TOPH[kind],2),'walls':walls,'glass':glz,
             'floor':merge_rects(cf,X0,Z0,G),'extent':merge_rects(ce&~cf,X0,Z0,G),'src':lv,'furn':furn}
        # (Level 00/01: every drawn doorway, tagged or not, is a door)
        if kind=='nb' and lv>-10:
            for b in vr.THRESH.get((pid,'%s'%lv),[]):   # (the open thresholds: floored, and listed for their heads and the room tests)
                lvl['floor'].append(list(b)); OUT.setdefault('thresholds',[]).append([pid,LV[kind][lv]]+list(b))
            for b in vr.DOORWAYS.get((pid,'%s'%lv),[]):
                lvl.setdefault('doors',[]).append(b)
                # (the doorway cut clean through the wall's whole thickness, whatever pieces the tracing left in it)
                w_,h_=b[2]-b[0],b[3]-b[1]
                dd=[b[0]+0.04,b[1]-0.35,b[2]-0.04,b[3]+0.35] if w_>=h_ else [b[0]-0.35,b[1]+0.04,b[2]+0.35,b[3]-0.04]
                lvl['walls']=cut(lvl['walls'],dd); lvl['glass']=cut(lvl['glass'],dd); lvl['floor'].append(list(b[:4]))
        # doors at every door tag on the plans (door_carve.py): the wall and glazing across the opening are cut away, and furniture
        # standing in the doorway is moved out of it
        for dr in DOORS:
            if dr['part']!=pid or abs(dr['y']-y)>0.3: continue   # (by height: the level lists start at B1 for the new build)
            if kind=='nb' and lv>-10: continue   # (Level 00/01: vr.tag_doors)
            if dr.get('refill'): q=dr['refill']; lvl['walls'].append([round(v,3) for v in q]+[0])
            b=dr['box']; lvl['walls']=cut(lvl['walls'],b); lvl['glass']=cut(lvl['glass'],b)
            m=1.1; ex=[b[0]-m,b[1]-0.35,b[2]+m,b[3]+0.35] if dr['along']=='z' else [b[0]-0.35,b[1]-m,b[2]+0.35,b[3]+m]
            lvl['furn']=[f for f in lvl['furn'] if not (ex[0]<f[0]<ex[2] and ex[1]<f[1]<ex[3])]
            lvl.setdefault('doors',[]).append(b)
        if os.environ.get('DBG') and pid=='nb0' and lv==-5.4: print('DBG after doors',[w for w in lvl['walls'] if w[0]<-74.6 and w[2]>-75.6 and w[1]<-72.3 and w[3]>-74.2])
        np.save('out/ext_%s_%s.npy'%(pid,lv),np.packbits(ce)); json.dump({'X0':X0,'Z0':Z0,'G':G,'shape':list(ce.shape)},open('out/ext_%s_%s.json'%(pid,lv),'w'))
        lvl['_ce']=ce; lvl['_g']=(X0,Z0,G)
        P['levels'].append(lvl)
        print(pid,lv,'furn',len(furn),'walls',len(walls),'glass',len(lvl['glass']),'floor',len(lvl['floor']),'voids',len(lvl['extent']))
    # roofs: over each storey's extent where the storey above does not cover it (at the top of that storey)
    for li,L in enumerate(P['levels']):
        ce=L.pop('_ce'); X0,Z0,G=L.pop('_g'); up=None
        if li+1<len(P['levels']):
            U=P['levels'][li+1]; uce=U.get('_ce'); uX0,uZ0,uG=U.get('_g')
            jj,ii=np.mgrid[0:ce.shape[0],0:ce.shape[1]]
            ui=np.clip(((X0+(ii+0.5)*G-uX0)/uG).astype(int),0,uce.shape[1]-1); uj=np.clip(((Z0+(jj+0.5)*G-uZ0)/uG).astype(int),0,uce.shape[0]-1)
            inb=((X0+(ii+0.5)*G-uX0)>=0)&((Z0+(jj+0.5)*G-uZ0)>=0)&((X0+(ii+0.5)*G-uX0)<uce.shape[1]*uG)&((Z0+(jj+0.5)*G-uZ0)<uce.shape[0]*uG)
            up=uce[uj,ui]&inb
        roof=ce&~up if up is not None else ce
        roof=cv2.morphologyEx(roof.astype(np.uint8),cv2.MORPH_OPEN,np.ones((19,19),np.uint8))>0   # (no slivers under a metre wide: those are where two storeys' outlines differ by a wall's thickness)
        L['roof']=merge_rects(roof,X0,Z0,G)
        par=roof&~(cv2.erode(roof.astype(np.uint8),np.ones((11,11),np.uint8))>0)   # a parapet round every flat roof (0.25 m)
        if up is not None: par&=~(cv2.dilate(up.astype(np.uint8),np.ones((15,15),np.uint8))>0)   # ...but not where it meets the storey above
        L['parapet']=merge_rects(par,X0,Z0,G)
    OUT['parts'].append(P)
# room names from the drawings' room tags (L00/L01 sheets; the Portora House insets are registered to their true position)
lab=[]
for sheet,off,y in (('L00',(0,0),0.0),('L01',(192,103),4.15)):
    for t in json.load(open('%s_tags.json'%sheet)):
        if not t.get('name') or not re.match(r'^(L0[01]|LB1)_',t['code']): continue
        x=(t['x']+off[0])*0.0508-133.99; z=(t['y']+off[1])*0.0508-167.96
        lab.append([round(x,2),round(z,2),y,t['code'],t['name'],t.get('area')])
lab+=json.load(open('vec/b1_labels.json'))   # Level B1 room tags (vector drawing)
OUT['labels']=lab
import rooms; OUT['rooms']=rooms.build(OUT)
OUT['rooms']=[r for r in OUT['rooms'] if abs(r[2]+4.15)>0.01]+json.load(open('vec/b1_rooms.json'))
def room_boxes(OUT):
    # rooms the schedule names with no extent yet: the drawn fill round the name tag (its colour, flooded up to the drawn lines), as a
    # world box
    from scipy import ndimage as _ndi
    IMGK={0.0:'-5.4',4.15:'0.0'}; n=0
    for r in OUT['rooms']:
        if r[4] or round(r[2],2) not in IMGK: continue
        for pid in ('nb0','nb1'):
            P=[p for p in OUT['parts'] if p['id']==pid][0]; a=P.get('ang',0); ca,sa=math.cos(a),math.sin(a)
            d=np.load('out/%s_%s.npz'%(pid,IMGK[round(r[2],2)])); X0,Z0,R_=float(d['X0']),float(d['Z0']),float(d['res'])
            lx,lz=r[0]*ca-r[1]*sa, r[0]*sa+r[1]*ca; i=int((lx-X0)/R_); j=int((lz-Z0)/R_)
            if not (0<=j<d['mine'].shape[0] and 0<=i<d['mine'].shape[1]) or not d['mine'][j,i]: continue
            im=cv2.imread('out/%s_%s.jpg'%(pid,IMGK[round(r[2],2)])).astype(np.int16); H_,W_=im.shape[:2]
            win=900; ya,yb,xa,xb=max(0,j-win),min(H_,j+win),max(0,i-win),min(W_,i+win); sub=im[ya:yb,xa:xb]
            mn=sub.min(2); fillish=(mn>140)&(mn<246)
            w_=sub[max(0,j-ya-30):j-ya+30,max(0,i-xa-50):i-xa+50].reshape(-1,3); fm=fillish[max(0,j-ya-30):j-ya+30,max(0,i-xa-50):i-xa+50].reshape(-1)
            w_=w_[fm]
            if len(w_)<100: break
            q8=(w_//6).astype(np.int64); v,cnt=np.unique(q8[:,0]*10000+q8[:,1]*100+q8[:,2],return_counts=True); vv=v[cnt.argmax()]
            col=np.array([vv//10000,(vv//100)%100,vv%100])*6+3
            m=(np.abs(sub-col).max(axis=2)<16)
            lab,_=_ndi.label(m)
            ys,xs=np.nonzero(lab[max(0,j-ya-30):j-ya+30,max(0,i-xa-50):i-xa+50])
            if not len(ys): break
            k=np.argmin((ys-30)**2+(xs-50)**2); cid=lab[max(0,j-ya-30)+ys[k],max(0,i-xa-50)+xs[k]]
            reg=_ndi.binary_fill_holes(lab==cid); A=reg.sum()*R_*R_
            if A<1 or A>(r[5] or 50)*2.5+10 or reg[0,:].any() or reg[-1,:].any() or reg[:,0].any() or reg[:,-1].any(): break
            yy,xx=np.nonzero(reg); pts=[(X0+(xa+x_)*R_,Z0+(ya+y_)*R_) for x_,y_ in ((xx.min(),yy.min()),(xx.max(),yy.min()),(xx.max(),yy.max()),(xx.min(),yy.max()))]
            wp=[(x*ca+z*sa,-x*sa+z*ca) for x,z in pts]
            r[4]=[round(min(p[0] for p in wp),2),round(min(p[1] for p in wp),2),round(max(p[0] for p in wp),2),round(max(p[1] for p in wp),2)]; n+=1
            break
    print('room extents from the drawn fills:',n)
room_boxes(OUT)   # (Level B1: the vector drawing's rooms, each with its drawn extent)   # names for the 'you are in' captions (rooms.py)
# level changes written on the plans (L01 drawing, Portora House): rooms lowered from 74.96 m / raised from 74.21 m to 74.70 m.
# [part, storey y, x0, z0, x1, z1 (world = PH frame), floor y above Level 00 (+72.15)]
OUT['zones']=[['ph',2.81,-27.7,-30.9,-18.0,-22.6,2.55,'Floor in room lowered from 74.96 m to 74.7 m'],
              ['ph',2.81,-27.7,-22.6,-18.0,-20.3,2.55,'Floor in room lowered from 74.96 m to 74.7 m'],
              ['ph',2.81,-36.6,-30.9,-28.7,-9.8,2.55,'Floor in room raised from 74.21 m to 74.7 m']]
# double-height halls (approximate heights, from the consultation video): [part, level y, x0,z0,x1,z1 (part frame), height]
# (the sports hall and gymnasium: floor at Level B1, open to the roof - Section D-D, ERGS-IEA-G-(00)-SE-1500, and the Stage 4 B1 plan)
HALL=[-77.9,-113.5,-42.5,-93.2]
OUT['tall']=[['nb0',-4.15]+HALL+[12.15],['nb0',0.0,-63.9,-66.1,-42.2,-46.9,7.5],['nb0',0.0,-62.5,-92.9,-42.2,-76.4,6.0]]
# stairs as drawn (part-local metres). switch: [x0,z0,x1,z1] with the side the flights start from; straight: bottom side;
# ucurve: centre, inner/outer radius, legs. y0 -> y1 (heights above Level 00).
OUT['stairs']=[
 {'part':'nb0','type':'switch','r':[20.65,-66.2,24.1,-62.9],'side':'S','y0':0,'y1':4.15},
 # Staircore 1 as the Level 00/01 sheets draw it (the owner's choice over Stage 4): the lift at its north end (js/world.js LIFTS),
 # the flights east-west south of it - up east from the corridor on the southern flight, the half landing along the windows on the
 # east side, back up west on the middle flight to arrive on Level 01 by the corridor on the west side
 {'part':'nb0','type':'straight','r':[-46.53,-28.74,-44.0,-27.3],'side':'W','y0':0,'y1':2.075},
 {'part':'nb0','type':'flat','r':[-44.0,-30.78,-42.6,-27.3],'y0':1.775,'y1':2.075,'base':0},
 {'part':'nb0','type':'straight','r':[-46.53,-30.78,-44.0,-28.74],'side':'E','y0':2.075,'y1':4.15,'base':0,'rails':[[-46.53,-30.78,-42.6,-30.78],[-46.53,-28.74,-46.53,-27.3]]},
 {'part':'nb0','type':'switch','r':[20.9,-37.0,26.5,-34.1],'side':'W','y0':0,'y1':4.15},
 # (the kitchen block's stair core goes down to Level B1 only: nothing is built over it at Level 01 - its up flight led onto the roof)
 # Level B1 (sports hall, changing rooms, the rooms beside them, the north wing's lower floor): the cores carried down, and the flight
 # from the lower courtyard side (B1 sheet, ERGS-IEA-G-(00)-B1-1400)
 {'part':'nb0','type':'switch','r':[-75.65,-82.05,-71.44,-79.38],'side':'W','y0':-4.15,'y1':0,'fa':[1.56,2.67],'fb':[0,1.2],'land':1.21,'nr':13},   # Staircore 2 as drawn (Stage 4 B1 vector): first flight 1.0 m wide on the south side from x -75.65, 250 mm goings, half landing at the east end, return flight 1.2 m wide
 # the stair down from the lobby east of the Dining Room, as the Level 00 sheet draws it (the owner's choice over the Stage 4
 # basement's diagonal link stair, which stood where the Level 00 sheet puts the lift): three flights south from the lobby, two
 # landings, down to Level B1 at z -80 - the basement opened out under the lobby to meet it (corrections_v2.json)
 {'part':'nb0','type':'straight','r':[-42.1,-89.4,-40.0,-87.6],'side':'S','y0':-1.383,'y1':0,'base':-4.15},
 {'part':'nb0','type':'flat','r':[-42.1,-87.6,-40.0,-86.0],'y0':-1.683,'y1':-1.383,'base':-4.15},
 {'part':'nb0','type':'straight','r':[-42.1,-86.0,-40.0,-84.0],'side':'S','y0':-2.767,'y1':-1.383,'base':-4.15},
 {'part':'nb0','type':'flat','r':[-42.1,-84.0,-40.0,-82.0],'y0':-3.067,'y1':-2.767,'base':-4.15},
 {'part':'nb0','type':'straight','r':[-42.1,-82.0,-40.0,-80.0],'side':'S','y0':-4.15,'y1':-2.767,'base':-4.15},
 {'part':'ph','type':'switch','r':[-17.1,-25.3,-14.2,-21.9],'side':'S','y0':0,'y1':2.81},   # (as drawn: a floor-level landing at the doorway in its west wall on each floor (z -21.9..-20.7), the flights from there - 'UP' is written at their foot - and the half landing at the far end)
 {'part':'ph','type':'switch','r':[-17.1,-25.3,-14.2,-21.9],'side':'S','y0':2.81,'y1':7.58},
 {'part':'ph','type':'switch','r':[-8.1,-20.1,-4.6,-14.8],'side':'S','y0':2.81,'y1':7.58},
 {'part':'ph','type':'switch','r':[13.7,-26.1,18.2,-23.4],'side':'W','y0':2.81,'y1':7.58},
 {'part':'ph','type':'flat','r':[12.15,-26.1,13.7,-23.2],'y0':1.6,'y1':2.81,'ext':1},   # its landings outside the west wall, at the doors
 {'part':'ph','type':'flat','r':[12.15,-26.1,13.7,-23.2],'y0':7.23,'y1':7.58,'ext':1},
 {'part':'ph','type':'switch','r':[-35.9,-9.4,-30.6,-6.9],'side':'E','y0':2.81,'y1':7.58},
 # (Portora House's west entrance, its landing and Stair 1 are part of the visitors' entrance court: court.py)
 # the west porch: steps up from the front (survey ~74.17) to the ground floor (+74.96), and its floor behind the columns
 {'part':'ph','type':'straight','r':[-27.4,-7.0,-21.0,-4.6],'side':'S','y0':1.7,'y1':2.81,'ext':1},   # (from the forecourt as built: even risers)
 {'part':'ph','type':'flat','r':[-27.4,-9.31,-21.0,-7.0],'y0':1.55,'y1':2.81,'ext':1},
 # the east porch: steps up from the front, and its floor behind the columns
 {'part':'ph','type':'straight','r':[4.9,-6.26,10.2,-3.9],'side':'S','y0':1.83,'y1':2.81,'ext':1},
 {'part':'ph','type':'flat','r':[4.82,-9.2,10.26,-6.26],'y0':1.55,'y1':2.81,'ext':1}]
# Stair cores of the Stage 4 basement drawing, carried up through Level 00 and Level 01 (no Stage 4 drawings of those floors were
# published; a core stacks storey over storey - flagged in the notes): the north core's three flights round its well, and the
# north-east core's two flights (its first flight runs at the wing's angle on the drawing; built here square to the core)
def north_core(yb):
    fl=[('straight',[-69.38,-127.25,-67.08,-125.85],'E',0,1.457),('flat',[-70.88,-127.48,-69.38,-125.85],1.457),
        ('straight',[-70.88,-129.48,-69.38,-127.48],'S',1.457,2.724),('flat',[-70.88,-131.03,-68.83,-129.48],2.724),
        ('straight',[-68.83,-131.03,-66.58,-129.53],'W',2.724,4.15)]
    out=[]
    for f in fl:
        # (solid down to the floor only on the lowest storey: above it the flights of the storey below run underneath, and a solid
        #  fill down to Level 00 took their headroom - flights and landings there are slabs under their treads)
        if f[0]=='straight': out.append(dict({'part':'nb1','type':'straight','r':f[1],'side':f[2],'y0':round(yb+f[3],3),'y1':round(yb+f[4],3)},**({'base':yb} if yb<-1 else {})))
        else: out.append(dict({'part':'nb1','type':'flat','r':f[1],'y0':round(yb+f[2]-0.3,3),'y1':round(yb+f[2],3)},**({'base':yb} if yb<-1 else {})))
    return out
for yb in (-4.15,0.0): OUT['stairs']+=north_core(yb)
# Staircore 6 (by the technology rooms): the curved feature stair of the Level 00 and Level 01 sheets - a straight leg, a half turn
# round its core, a straight leg back (wing frame: centre of the turn (-15.45,-114.5), inner radius 1.95 m, outer 3.7 m, legs from
# x -18.9) - stacked storey over storey down to Level B1, where it lands in the Stage 4 sheet's circulation (the owner's choice: the
# Stage 4 basement sheet draws a dog-leg core here instead)
for yb in (-4.15,0.0): OUT['stairs'].append({'part':'nb1','type':'ucurve','c':[-15.45,-114.5],'ri':1.95,'ro':3.7,'x0':-18.9,'y0':yb,'y1':round(yb+4.15,2),'cut':[-18.9,-118.2,-11.75,-110.8]})
CORES=[{'part':'nb1','new':[-71.7,-131.6,-65.1,-125.1],'old':[[-72.4,-129.6,-67.9,-124.25]],'land':[[-67.08,-127.48,-65.3,-125.5],[-66.58,-131.03,-65.3,-127.48]],
        'open':[[-65.5,-128.6,-64.9,-126.6]],'close':[[-67.1,-125.45,-65.25,-125.2]]},   # (upstairs: into the lobby east of it, not through its basement door into a classroom)
      ]
def carry_cores(OUT):
    # Level 00 / 01 over the Stage 4 stair cores: the new flights stand where the drawing of Level B1 puts them; what the 2023 sheet
    # draws inside them (its own flights, treads, a lift) goes, and the old stair's well is floored. The walls round about stay as
    # the 2023 sheet draws them (no enclosure is invented: the Stage 4 drawings of these floors were not published)
    for C in CORES:
        P=[p for p in OUT['parts'] if p['id']==C['part']][0]
        def cin(r,b,m): cx,cz=(r[0]+r[2])/2,(r[1]+r[3])/2; return b[0]-m<cx<b[2]+m and b[1]-m<cz<b[3]+m
        for L in P['levels']:
            if L['y']<-0.1: continue
            SR=[st['r'] for st in OUT['stairs'] if st['part']==C['part'] and st.get('r') and st['y0']-0.05<=L['y']<=st['y1']+0.05]
            n0=len(L['walls'])
            for k in ('walls','glass','extent','doors'):
                if k in L: L[k]=[w for w in L[k] if not (any(cin(w,r,-0.08) for r in SR) or any(cin(w,o,-0.15) for o in C['old']))]
            L['furn']=[f for f in L['furn'] if not any(r[0]<f[0]<r[2] and r[1]<f[1]<r[3] for r in SR+C['old'])]
            fo=[]
            for o in C['old']:
                q=[list(o)]
                for f in L['floor']: q=cut_all(q,f)
                fo+=q
            L['floor']+= [f for f in fo if f[2]-f[0]>0.05 and f[3]-f[1]>0.05]
            L['floor']+= [list(f) for f in (C['land'] or [])]   # (the landing at the head of the flights, as drawn on Level B1)
            print('core: flights placed',C['part'],L['y'],'walls',n0,'->',len(L['walls']))
# (partitions found inside a stair - its treads, its edge lines - or across its foot or head are no walls)
for P in OUT['parts']:
    for L in P['levels']:
        sts=[st for st in OUT['stairs'] if st['part']==P['id'] and st['y0']-0.1<=L['y']<=st['y1']+0.1 and (st.get('r') or st.get('cut'))]
        def nearst(w):
            for st in sts:
                r=st.get('r') or st.get('cut'); m=0.7
                if w[0]<r[2]+m and w[2]>r[0]-m and w[1]<r[3]+m and w[3]>r[1]-m: return True
            return False
        n0=len(L['walls']); L['walls']=[w for w in L['walls'] if not (len(w)>5 and w[5]=='part' and nearst(w))]
        if len(L['walls'])<n0: print(P['id'],L['y'],'partitions by stairs dropped',n0-len(L['walls']))
# (and no partition may shut anyone out: one that would part a room's name tag from the rest of the storey - across a toilet's open
# entrance, a lobby, a wide opening with no door tag - is left out, tried one at a time against the walls already there)
import scipy.ndimage as ndi_
for P in OUT['parts']:
    if P['kind']!='nb': continue
    a_=P.get('ang',0); ca_,sa_=math.cos(a_),math.sin(a_)
    for L in P['levels']:
        parts_=[w for w in L['walls'] if len(w)>5 and w[5]=='part']
        if not parts_: continue
        old_=[w for w in L['walls'] if not (len(w)>5 and w[5]=='part')]+L['glass']
        fl_=L['floor']; gx0=min(f[0] for f in fl_)-1; gz0=min(f[1] for f in fl_)-1; gx1=max(f[2] for f in fl_)+1; gz1=max(f[3] for f in fl_)+1; g_=0.1
        nx_=int((gx1-gx0)/g_)+1; nz_=int((gz1-gz0)/g_)+1
        def rast(rs,m,grow=0.0,val=True):
            for r in rs:
                i0=max(0,int((r[0]-grow-gx0)/g_)); i1=min(nx_,int(math.ceil((r[2]+grow-gx0)/g_))); j0=max(0,int((r[1]-grow-gz0)/g_)); j1=min(nz_,int(math.ceil((r[3]+grow-gz0)/g_)))
                if i1>i0 and j1>j0: m[j0:j1,i0:i1]=val
        free0=np.zeros((nz_,nx_),bool); rast(fl_,free0); rast(old_,free0,0.25,False)
        tags_=[]
        for l in OUT['labels']:
            if abs(l[2]-L['y'])>0.5: continue
            lx_,lz_=l[0]*ca_-l[1]*sa_, l[0]*sa_+l[1]*ca_; i=int((lx_-gx0)/g_); j=int((lz_-gz0)/g_)
            if 0<=i<nx_ and 0<=j<nz_ and any(f[0]<=lx_<=f[2] and f[1]<=lz_<=f[3] for f in fl_): tags_.append((j,i))
        def groups(free):
            lb,n=ndi_.label(free)
            out=[]
            for (j,i) in tags_:   # (the free cell nearest each tag, within 1.2 m)
                w=lb[max(0,j-12):j+13,max(0,i-12):i+13]; v=w[w>0]
                out.append(np.bincount(v).argmax() if len(v) else 0)
            return len(set(o for o in out if o)), out
        base,_=groups(free0); cur=free0.copy(); keep=[]; dropped=0
        for w in parts_:
            t=cur.copy(); rast([w],t,0.25,False)
            n,_=groups(t)
            if n>base: dropped+=1; continue
            cur=t; keep.append(w)
        if dropped:
            L['walls']=old_[:len(old_)-len(L['glass'])]+keep
            print(P['id'],L['y'],'partitions that shut a room off left out:',dropped)

def clear_hall(OUT):
    # Level 00 over the sports hall and gymnasium: nothing - the hall rises from Level B1 to its roof (the Stage 3 Level 00 sheet
    # draws the hall below, courts, doors and all, as if it were on that floor)
    H=HALL; n=0
    for P in OUT['parts']:
        if P['kind']!='nb': continue
        a=P.get('ang',0) or 0; ca,sa=math.cos(a),math.sin(a)
        def inside(r,m):
            cx,cz=(r[0]+r[2])/2,(r[1]+r[3])/2; wx,wz=cx*ca+cz*sa,-cx*sa+cz*ca
            return H[0]+m<wx<H[2]-m and H[1]+m<wz<H[3]-m
        for L in P['levels']:
            if abs(L['y'])>0.01: continue
            if P['id']=='nb0':
                L['floor']=cut_all(L['floor'],[H[0]+0.05,H[1]+0.05,H[2]-0.05,H[3]-0.05])
            else:
                nf=[]
                for f in L['floor']:
                    w_,h_=f[2]-f[0],f[3]-f[1]
                    if w_>=h_:
                        k=max(1,int(math.ceil(w_/0.25))); segs=[[f[0]+w_*i/k,f[1],f[0]+w_*(i+1)/k,f[3]] for i in range(k)]
                    else:
                        k=max(1,int(math.ceil(h_/0.25))); segs=[[f[0],f[1]+h_*i/k,f[2],f[1]+h_*(i+1)/k] for i in range(k)]
                    ks=[q for q in segs if not inside(q,-0.05)]
                    if len(ks)==len(segs): nf.append(f)
                    else: nf+=[[round(v,3) for v in q] for q in ks]
                L['floor']=nf
            for k in ('walls','glass','furn','extent','doors'):
                if k not in L: continue
                if k=='furn': L[k]=[f for f in L[k] if not inside([f[0],f[1],f[0],f[1]],0.0)]
                else:
                    b=len(L[k]); L[k]=[w for w in L[k] if not inside(w,0.3)]; n+=b-len(L[k])
            # (and no doorway out over the hall from Level 00: a doorway on its edge is walled up, the wall drawn round it carried across)
            dk=[]
            for dr in L.get('doors',[]):
                if inside(dr,-0.7): L['walls'].append([round(v,3) for v in dr[:4]]+[0,'hall']); n+=1
                else: dk.append(dr)
            L['doors']=dk
    OUT['labels']=[l for l in OUT['labels'] if not (abs(l[2])<0.01 and H[0]<l[0]<H[2] and H[1]<l[1]<H[3])]
    OUT['rooms']=[r for r in OUT.get('rooms',[]) if not (abs(r[2])<0.01 and H[0]<r[0]<H[2] and H[1]<r[1]<H[3])]
    print('cleared over the hall at Level 00:',n)
def cut_all(rects,b):
    out=[]
    for r in rects:
        if b[0]>=r[2] or b[2]<=r[0] or b[1]>=r[3] or b[3]<=r[1]: out.append(r); continue
        for q in ([r[0],r[1],r[2],b[1]],[r[0],b[3],r[2],r[3]],[r[0],max(r[1],b[1]),b[0],min(r[3],b[3])],[b[2],max(r[1],b[1]),r[2],min(r[3],b[3])]):
            if q[2]-q[0]>0.02 and q[3]-q[1]>0.02: out.append([round(v,3) for v in q]+r[4:])
    return out
clear_hall(OUT)
import postfix
B1={}; NBL={}   # (the clean-up passes were written for the traced storeys: the new build, now taken as drawn, is kept out of them)
for P in OUT['parts']:
    if P['kind']=='nb': NBL[P['id']]=P['levels']; P['levels']=[]
postfix.run(OUT)
postfix.unblock(OUT)
postfix.strays(OUT)
postfix.fill_corridors_nb(OUT)
postfix.fill_floors_nb(OUT)
postfix.fill_gaps(OUT)
def b1_in():
    for P in OUT['parts']:
        if P['id'] in NBL: P['levels']=NBL[P['id']]
def b1_out():
    for P in OUT['parts']:
        if P['id'] in NBL: NBL[P['id']]=P['levels']; P['levels']=[]
b1_in(); postfix.fill_corridors_nb(OUT); postfix.fill_floors_nb(OUT); postfix.add_floors(OUT); postfix.close_ceilings(OUT); b1_out()   # (floors only: the corridors drawn white, and gaps inside a room's walls)
postfix.connect_rooms(OUT)
# rooms the fine walk audit (tools/raudit.py, G=0.15) finds nobody can get into: a doorway each, through the thinnest wall to a neighbour
import gaps; gaps.find(OUT, fix=True)   # (openings in the outer walls with no door or window: walled, a window in the long ones)
import hallfurn; hallfurn.run(OUT, fix=True); hallfurn.scraps(OUT, fix=True); hallfurn.stubs(OUT, fix=True)   # (nothing standing in the corridors: hallfurn.py)
b1_in()
import sealrooms
_B1={P['id']:[L for L in P['levels'] if abs(L['y']+4.15)<0.01] for P in OUT['parts'] if P['kind']=='nb'}
for P in OUT['parts']:
    if P['kind']=='nb': P['levels']=[L for L in P['levels'] if abs(L['y']+4.15)>0.01]
# sealrooms.run(OUT, fix=True)   # (off: it walled open thresholds) (each room's drawn outline closed wherever the drawing draws its edge and no door is tagged)
for P in OUT['parts']:
    if P['kind']=='nb': P['levels']=_B1[P['id']]+P['levels']
carry_cores(OUT)
clear_hall(OUT)
# corrections read off the drawings by eye where the automatic reading is wrong (corrections_v2.json, each with its reason)
for c in json.load(open('corrections_v2.json'))['items']:
    if c['op']=='wdrop':   # (furniture the reading took for wall: every wall piece of the new build centred in this box (world frame), dropped)
        for P in OUT['parts']:
            if P['kind']!='nb': continue
            a_=P.get('ang',0) or 0; ca_,sa_=math.cos(a_),math.sin(a_); b=c['r']
            for L in P['levels']:
                if abs(L['y']-c['y'])>0.01: continue
                def _in(w):
                    x_,z_=(w[0]+w[2])/2,(w[1]+w[3])/2; X_,Z_=x_*ca_+z_*sa_,-x_*sa_+z_*ca_
                    return b[0]<=X_<=b[2] and b[1]<=Z_<=b[3]
                L['walls']=[w for w in L['walls'] if not _in(w)]
        continue
    P=[p for p in OUT['parts'] if p['id']==c['part']][0]; L=[l for l in P['levels'] if abs(l['y']-c['y'])<0.01][0]; r=c['r']
    if c['op']=='open':
        L['walls']=cut_all(L['walls'],r); L['glass']=cut_all(L['glass'],r); L['floor'].append(list(r))
        OUT.setdefault('thresholds',[]).append([c['part'],c['y']]+list(r))   # (an opening read off the drawing: shut for the room-sealing test)
    elif c['op']=='wall': L['walls'].append(list(r)+[0,'corr'])
    elif c['op']=='ddrop':   # (a door the reading put where the drawing has none: every door centred in this box (the part's frame) dropped)
        L['doors']=[d for d in L.get('doors',[]) if not (r[0]<=(d[0]+d[2])/2<=r[2] and r[1]<=(d[1]+d[3])/2<=r[3])]
    elif c['op']=='glass': L['glass'].append(list(r)+([0,'full'] if c.get('full') else [1,'corr']))   # (a pane of the outside wall read off the drawing by eye; 'full': a screen glazed floor to ceiling)
    elif c['op']=='clear':   # (drawn lines the reading took for wall or glazing where there is none: nothing else changes)
        L['walls']=cut_all(L['walls'],r); L['glass']=cut_all(L['glass'],r)
    elif c['op']=='door':
        L.setdefault('doors',[]).append(list(r)); w_,h_=r[2]-r[0],r[3]-r[1]
        dd=[r[0]+0.04,r[1]-0.35,r[2]-0.04,r[3]+0.35] if w_>=h_ else [r[0]-0.35,r[1]+0.04,r[2]+0.35,r[3]-0.04]
        L['walls']=cut_all(L['walls'],dd); L['glass']=cut_all(L['glass'],dd); L['floor'].append(list(r))
    elif c['op']=='hole':   # (a stairwell: the floor taken out, and the roof of the storey below it with it)
        L['floor']=cut_all(L['floor'],r)
        for M in P['levels']:
            if abs(M['y']+M['h']-c['y'])<0.05 and M.get('roof'): M['roof']=cut_all(M['roof'],r)
    elif c['op']=='floor':
        L['floor'].append(list(r))
        for M in P['levels']:   # (no roof of the storey below under a floor)
            if abs(M['y']+M['h']-c['y'])<0.05 and M.get('roof'): M['roof']=cut_all(M['roof'],r)
    elif c['op']=='hatch':   # (a serving hatch in a glazed screen: its glass taken out, the hatch built by world.js)
        L['glass']=cut_all(L['glass'],r); L.setdefault('hatches',[]).append(list(r))
    elif c['op']=='furn':   # (a counter: furniture height, walls taken out of its line)
        L['walls']=cut_all(L['walls'],r); L['glass']=cut_all(L['glass'],r)
        L['furn'].append([round((r[0]+r[2])/2,3),round((r[1]+r[3])/2,3),round(r[2]-r[0],3),round(r[3]-r[1],3),0,'counter','fix'])
# over every doorway of the new build the wall carries on from the door head (2.15 m) to the ceiling: a lintel as thick as the wall
# at its jambs (the doors of Level 00/01, Level B1's drawn doorways, and the open entrances read off the drawings)
def lintels_nb(OUT):
    n=0
    for P in OUT['parts']:
        if P['kind']!='nb': continue
        for L in P['levels']:
            ds=list(L.get('doors',[]))
            for t in OUT.get('thresholds',[]):
                if t[0]==P['id'] and abs(t[1]-L['y'])<0.05: ds.append(t[2:6])
            WG=L['walls']+L['glass']; out=[]
            for d in ds:
                alongx=(d[2]-d[0])>=(d[3]-d[1])
                # the jambs: the wall pieces each end of the opening touches; the lintel spans the wall as thick as they are
                if alongx:
                    J1=[q for q in WG if q[1]<d[3]+0.05 and q[3]>d[1]-0.05 and q[0]<d[0]+0.05 and q[2]>d[0]-0.15]
                    J2=[q for q in WG if q[1]<d[3]+0.05 and q[3]>d[1]-0.05 and q[2]>d[2]-0.05 and q[0]<d[2]+0.15]
                    rng=lambda q:(q[1],q[3])
                else:
                    J1=[q for q in WG if q[0]<d[2]+0.05 and q[2]>d[0]-0.05 and q[1]<d[1]+0.05 and q[3]>d[1]-0.15]
                    J2=[q for q in WG if q[0]<d[2]+0.05 and q[2]>d[0]-0.05 and q[3]>d[3]-0.05 and q[1]<d[3]+0.15]
                    rng=lambda q:(q[0],q[2])
                def span(J):
                    if not J: return None
                    lo=min(rng(q)[0] for q in J); hi=max(rng(q)[1] for q in J); return (lo,hi)
                s1,s2=span(J1),span(J2)
                if s1 and s2: lo,hi=max(s1[0],s2[0]),min(s1[1],s2[1])
                elif s1 or s2: lo,hi=(s1 or s2)
                else: continue   # (no wall either side: nothing for a lintel to sit on)
                if hi-lo<0.05: lo,hi=(s1 or s2)
                if hi-lo>0.7: continue
                out.append([d[0],round(lo,3),d[2],round(hi,3)] if alongx else [round(lo,3),d[1],round(hi,3),d[3]])
            L['lintels']=out; n+=len(out)
    print('lintels over the new build doorways:',n)
def clear_passages(OUT):
    # every doorway's way through is clear: nothing the reading took for glazing or furniture stands within 0.9 m of a door on
    # either side across its width (the swing of a door, its leaves and the arcs drawn round them came through as glass or wall -
    # at the visitor entrance a 0.47 m slab of 'glass' stood behind the doors, built as a window on a brick sill across the way in)
    n=0; LOG=[]
    for P in OUT['parts']:
        if P['kind']!='nb': continue
        a=P.get('ang',0) or 0; ca,sa=math.cos(a),math.sin(a)
        for L in P['levels']:
            for d in L.get('doors',[]):
                alongx=(d[2]-d[0])>=(d[3]-d[1])
                if alongx: zones=[[d[0]+0.08,d[3],d[2]-0.08,d[3]+0.9],[d[0]+0.08,d[1]-0.9,d[2]-0.08,d[1]]]
                else: zones=[[d[2],d[1]+0.08,d[2]+0.9,d[3]-0.08],[d[0]-0.9,d[1]+0.08,d[0],d[3]-0.08]]
                for z in zones:
                    for k in ('glass',):   # (glass only: a wall within 0.9 m of a door is a cupboard's back or an outside wall behind a shallow cupboard)
                        before=L[k]; hit=[r for r in before if not (z[0]>=r[2] or z[2]<=r[0] or z[1]>=r[3] or z[3]<=r[1])]
                        if not hit: continue
                        L[k]=cut_all(before,z); n+=len(hit)
                        cx,cz=(z[0]+z[2])/2,(z[1]+z[3])/2; LOG.append((P['id'],L['y'],k,round(cx*ca+cz*sa,2),round(-cx*sa+cz*ca,2)))
                    fr=[f for f in L.get('furn',[]) if z[0]<f[0]<z[2] and z[1]<f[1]<z[3]]
                    if fr: L['furn']=[f for f in L['furn'] if f not in fr]; n+=len(fr)
    print('doorway passages cleared (pieces):',n); json.dump(LOG,open('/tmp/passages.json','w'))
clear_passages(OUT)
import pickle
if os.environ.get('SAVEPRE'): pickle.dump(OUT,open('/tmp/out_pre_env.pkl','wb'))
import sys; sys.path.insert(0,'/home/claude/plans/vec'); import envelope; envelope.merge_rects=merge_rects
envelope.envelope_nb(OUT)
# the plans' own furniture symbols are not used (js/furnish.js furnishes every room afresh): only the fixed counters read off the
# drawings by eye stay
for P in OUT['parts']:
    for L in P['levels']: L['furn']=[f for f in L.get('furn',[]) if len(f)>6 and f[6]=='fix']
lintels_nb(OUT)
def roofs_xwing(OUT, Gc=0.1):
    # no roof of a storey under a floor of the storey above, whichever wing that floor belongs to (the wings overlap where they meet)
    NB=[p for p in OUT['parts'] if p['kind']=='nb']; n=0
    for P in NB:
        a=P.get('ang',0) or 0; ca,sa=math.cos(a),math.sin(a)
        for L in P['levels']:
            R0=L.get('roof') or []
            if not R0: continue
            top=L['y']+L['h']; X0=min(r[0] for r in R0)-1; Z0=min(r[1] for r in R0)-1; X1=max(r[2] for r in R0)+1; Z1=max(r[3] for r in R0)+1
            nx=int((X1-X0)/Gc)+1; nz=int((Z1-Z0)/Gc)+1; rf=np.zeros((nz,nx),np.uint8); fl=np.zeros((nz,nx),np.uint8)
            for r in R0: cv2.rectangle(rf,(int((r[0]-X0)/Gc),int((r[1]-Z0)/Gc)),(int(math.ceil((r[2]-X0)/Gc))-1,int(math.ceil((r[3]-Z0)/Gc))-1),1,-1)
            for Q in NB:
                b=Q.get('ang',0) or 0; cb,sb=math.cos(b),math.sin(b)
                for M in Q['levels']:
                    if abs(M['y']-top)>0.05: continue
                    for f in M['floor']:
                        pts=[(x*cb+z*sb,-x*sb+z*cb) for x,z in ((f[0],f[1]),(f[2],f[1]),(f[2],f[3]),(f[0],f[3]))]
                        lp=[(X*ca-Z*sa,X*sa+Z*ca) for X,Z in pts]
                        cv2.fillPoly(fl,[np.int32([[(x-X0)/Gc,(z-Z0)/Gc] for x,z in lp])],1)
            keep=(rf>0)&~(fl>0)
            keep=cv2.morphologyEx(keep.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8))>0
            new=[r[:4] for r in merge_rects(keep,X0,Z0,Gc)]
            n+=len(R0)-len(new); L['roof']=new
    print('roofs under the floor above taken out (pieces):',n)
roofs_xwing(OUT)
def thresholds_nb(OUT):
    # every doorway has its threshold: the floor carried 0.6 m out on both sides (a door onto a roof terrace steps out onto the roof)
    n=0
    for P in OUT['parts']:
        if P['kind']!='nb': continue
        for L in P['levels']:
            for d in L.get('doors',[]):
                if (d[2]-d[0])>=(d[3]-d[1]): L['floor'].append([d[0],round(d[1]-0.6,3),d[2],round(d[3]+0.6,3)])
                else: L['floor'].append([round(d[0]-0.6,3),d[1],round(d[2]+0.6,3),d[3]])
                n+=1
    print('door thresholds floored:',n)
thresholds_nb(OUT)
# every stair's well: no floor (nor the roof of the storey under it) over a flight or landing that comes within head height of
# that floor's underside - whichever wing's floor it is (another wing's: cut in 0.5 m slices along the flight, each slice's box in
# that wing's frame). The floors laid late (door thresholds, envelope, corridor fills) had closed some wells over again.
def stairwells(OUT):
    n=0; PA={P['id']:P for P in OUT['parts']}
    def tw(ang,x,z): ca,sa=math.cos(ang),math.sin(ang); return (x*ca+z*sa, -x*sa+z*ca)
    def tl(ang,X,Z): ca,sa=math.cos(ang),math.sin(ang); return (X*ca-Z*sa, X*sa+Z*ca)
    for st in OUT['stairs']:
        r=st.get('r')
        if not r or st['part'] not in PA: continue
        a0=PA[st['part']].get('ang',0) or 0; top=st['y1']
        for P in OUT['parts']:
            a1=P.get('ang',0) or 0
            if P is PA[st['part']]: boxes=[list(r)]
            else:
                along=(r[2]-r[0])>=(r[3]-r[1]); L_=(r[2]-r[0]) if along else (r[3]-r[1]); k=max(1,int(math.ceil(L_/0.5))); boxes=[]
                for i in range(k):
                    q=[r[0]+(r[2]-r[0])*i/k,r[1],r[0]+(r[2]-r[0])*(i+1)/k,r[3]] if along else [r[0],r[1]+(r[3]-r[1])*i/k,r[2],r[1]+(r[3]-r[1])*(i+1)/k]
                    c=[tl(a1,*tw(a0,x,z)) for x,z in ((q[0],q[1]),(q[2],q[1]),(q[2],q[3]),(q[0],q[3]))]
                    boxes.append([min(p[0] for p in c),min(p[1] for p in c),max(p[0] for p in c),max(p[1] for p in c)])
            for L in P['levels']:
                if not (L['y']>st['y0']+0.05 and L['y']-2.45<top): continue
                if st['type']=='flat' and abs(top-L['y'])<0.06: continue   # (a landing at the floor's own level is that floor)
                for b in boxes:
                    m=len(L['floor']); L['floor']=cut_all(L['floor'],b)
                    for M in P['levels']:
                        if abs(M['y']+M['h']-L['y'])<0.05 and M.get('roof'): M['roof']=cut_all(M['roof'],b)
                    n+=len(L['floor'])!=m
    print('stairwells opened (floor cuts):',n)
stairwells(OUT)
OUT['interpretations']=[c['why'] for c in json.load(open('corrections_v2.json'))['items']]
OUT['partitions']=json.load(open('corrections_v2.json')).get('partitions',[])   # (operable partitions: js/partition.js)
js="/* The school, exactly as drawn: walls, glazing, floors per storey (tools/replica/extract.py from the architects' plans). */\n(function (BC) { BC.SCHOOL = "+json.dumps(OUT,separators=(',',':'))+"; })(window.BC = window.BC || {});\n"
open('/home/claude/mrbutlersctf/replica/data/school.js','w').write(js); print(len(js),'bytes', len(lab),'labels')
