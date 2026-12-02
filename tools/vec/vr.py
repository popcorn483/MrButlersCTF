# Level 00 / Level 01 exactly as drawn on the Stage 3 colour plans (300 dpi, text stripped, each wing's own frame):
# a wall is a band between drawn lines that parts two different spaces (no room colour inside it, at most 0.75 m across);
# hatched bands are walls, unhatched bands in the wall line are glazing; doorways are the drawn gaps.
import numpy as np, cv2, math, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from rbands import bands
LMAX=0.75
def masks(img):
    b,g,r=[img[...,i].astype(np.int16) for i in range(3)]; mx=np.maximum(np.maximum(b,g),r); mn=np.minimum(np.minimum(b,g),r)
    D=(mx<150)
    colr=(mx-mn>12)&(mn>110)                     # department colours
    pale=(mn>175)&(mx<243)                       # greys of corridors and pale fills (not the darker grey of glass in a window)
    R=cv2.morphologyEx((colr|pale).astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8))>0
    return D,R
def between_walls(band,wall,axis,maxlen):
    """unhatched stretches of a wall line with wall at both ends along it (windows, glazed screens): within one unbroken run of
    the band, the nearest wall pixel before and after along the line"""
    n=band.shape[axis]; idx=np.arange(n).reshape((-1,1) if axis==0 else (1,-1))
    brk=~band   # (a run of the band is broken by anything that is not band)
    lw=np.maximum.accumulate(np.where(wall,idx,-10**6),axis=axis); lb=np.maximum.accumulate(np.where(brk,idx,-10**6),axis=axis)
    f=lambda m: np.flip(m,axis)
    rw=n-1-f(np.maximum.accumulate(np.where(f(wall),idx,-10**6),axis=axis)); rb=n-1-f(np.maximum.accumulate(np.where(f(brk),idx,-10**6),axis=axis))
    return band&~wall&(lw>lb)&(rw<rb)&((rw-lw)<=maxlen)
def extract(img,H,RES):
    D,R=masks(img)
    D=D&~(cv2.dilate(H.astype(np.uint8),np.ones((3,3),np.uint8))>0)   # (the drawn lines, not the hatch strokes inside the walls)
    b1=bands(D,R,1,RES)&~R; b0=bands(D,R,0,RES)&~R   # (b1: across a wall running north-south; b0: across one running east-west)
    band=b0|b1
    # a band is wall where the drawing hatches it: each stretch between two drawn lines, across the wall, is wall if hatch lies in it
    # (the hatch of a wall stays between its faces: a worktop drawn against the wall is a stretch of its own, unhatched)
    H1=cv2.dilate(H.astype(np.uint8),np.ones((2,2),np.uint8))>0
    def cells(axis):
        n=D.shape[axis]; idx=np.arange(n).reshape((-1,1) if axis==0 else (1,-1))
        Ld=np.maximum.accumulate(np.where(D,idx,-1),axis=axis)
        Rd=n-np.flip(np.maximum.accumulate(np.where(np.flip(D,axis),idx,-1),axis=axis),axis)   # (first line at or after; n if none)
        cs=np.cumsum(H1.astype(np.int32),axis=axis); cs=np.concatenate([np.zeros_like(cs.take([0],axis=axis)),cs],axis=axis)
        a=np.clip(Ld+1,0,n); b=np.clip(Rd,0,n)
        return (np.take_along_axis(cs,b,axis=axis)-np.take_along_axis(cs,a,axis=axis))>0
    wall=(b1&cells(1))|(b0&cells(0))
    wall|=band&D&(cv2.dilate(wall.astype(np.uint8),np.ones((3,3),np.uint8))>0)   # (the wall's own face lines)
    C=int(0.35/RES)|1   # (closed up along its length between the hatch strokes)
    wall=(b1&(cv2.morphologyEx((wall&b1).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((C,1),np.uint8))>0))|(b0&(cv2.morphologyEx((wall&b0).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((1,C),np.uint8))>0))|wall
    # (wall bodies wider than a band - hatched piers and columns - are walls too)
    # (and hatched walls at any angle - the angled partitions: the hatch closed across its spacing, within the drawn lines)
    Hc=cv2.morphologyEx(H.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))>0
    Hc&=~R
    n_,l_,s_,_=cv2.connectedComponentsWithStats(Hc.astype(np.uint8),connectivity=8)
    okh=np.zeros(n_,bool); okh[1:]=(s_[1:,4]*RES*RES>=0.05)&(np.maximum(s_[1:,2],s_[1:,3])*RES>=0.5)
    wall|=okh[l_]
    ML=int(6.0/RES)
    glass=np.zeros_like(wall)   # (glazing: the colour-plan classifier's, and the outside wall's openings - see combine)
    return wall,glass,R,D,band
# ---- the combination used by extract.py for Level 00 and Level 01 ----
SHEETS={'-5.4':('/home/claude/plans/L00i-1.png',(0,0)),'0.0':('/home/claude/plans/L01i-1.png',(576,309))}
def hatch_for(pid,lv,X0,Z0,W,H,ang):
    # the hatch of the wall bodies, found in the wing's own frame (it is drawn square to each wall: 45 degrees in the wing's frame)
    p='/home/claude/plans/out/htw_%s_%s.npy'%(pid,lv)
    if os.path.exists(p): return np.load(p)
    sys.path.insert(0,'/home/claude/plans'); from wall300c import hatch
    img=cv2.imread('/home/claude/plans/out/%s_%s.jpg'%(pid,lv)); Hh,Ww=img.shape[:2]; HT=np.zeros((Hh,Ww),bool); T_=1500; M_=40
    for yy in range(0,Hh,T_):
        for xx in range(0,Ww,T_):
            ya,yb,xa,xb=max(0,yy-M_),min(Hh,yy+T_+M_),max(0,xx-M_),min(Ww,xx+T_+M_)
            h_=hatch(img[ya:yb,xa:xb])>0
            HT[yy:min(Hh,yy+T_),xx:min(Ww,xx+T_)]=h_[yy-ya:yy-ya+min(T_,Hh-yy),xx-xa:xx-xa+min(T_,Ww-xx)]
    np.save(p,HT); return HT
DOORS_FOR={}; DOORWAYS={}; INSIDE={}

TAGS={}   # (pid,lv) -> [(name, lx, lz)] door tags in the wing's frame (set by extract.py)
def tag_doors(pid,lv,wall,glass,X0,Z0,RES,mine):
    """every door the drawing tags (Revit's door tags sit on their door): the opening in the wall line under the tag - the gap
    between the wall pieces there - or, where the tag sits on glazing or wall (a door in a screen), a 1 m opening centred on it"""
    WG=(wall|glass); Hh,Ww=WG.shape; out=[]; cut=[]
    A=int(1.0/RES); Bm=int(2.0/RES)
    for name,lx,lz in TAGS.get((pid,lv),[]):
        tx=int((lx-X0)/RES); ty=int((lz-Z0)/RES)
        if not (0<=tx<Ww and 0<=ty<Hh) or not mine[ty,tx]: continue
        best=None
        for horiz in (True,False):
            for off in range(-A,A+1,2):
                r=ty+off if horiz else tx+off
                if horiz:
                    if not (0<=r<Hh): continue
                    line=WG[r,max(0,tx-Bm):min(Ww,tx+Bm)]; c=tx-max(0,tx-Bm)
                else:
                    if not (0<=r<Ww): continue
                    line=WG[max(0,ty-Bm):min(Hh,ty+Bm),r]; c=ty-max(0,ty-Bm)
                if not line.any(): continue
                idx=np.nonzero(line)[0]; left=idx[idx<c]; right=idx[idx>c]
                if line[c]:   # the tag is over wall/glass in this line
                    sc=(abs(off),1)
                    if best is None or sc<best[0]: best=(sc,horiz,r,c,None,None,line)
                    continue
                if len(left)==0 or len(right)==0: continue
                a=left.max()+1; b=right.min()
                # (a door frame or a closed leaf drawn in the opening comes through as a short piece of wall: an opening under
                #  0.8 m reaches on past such pieces - under 0.35 m along the line - to the next real wall)
                for _ in range(3):
                    if (b-a)*RES>=0.8: break
                    grew=False
                    rr=b
                    while rr<len(line) and line[rr]: rr+=1
                    if rr<len(line) and (rr-b)*RES<0.35 and line[rr:].any():
                        nb_=rr+np.argmax(line[rr:]) if line[rr:].any() else rr
                        if (nb_-a)*RES<=2.2: b=nb_; grew=True
                    ll=a-1
                    while ll>=0 and line[ll]: ll-=1
                    if ll>=0 and (a-1-ll)*RES<0.35 and line[:ll+1].any():
                        na_=np.nonzero(line[:ll+1])[0].max()+1
                        if (b-na_)*RES<=2.2: a=na_; grew=True
                    if not grew: break
                wpx=(b-a)*RES
                if wpx<0.6 or wpx>3.0: continue
                sc=(abs(off),0)
                if best is None or sc<best[0]: best=(sc,horiz,r,c,a,b,line)
        if best is None: continue
        (_,kind),horiz,r,c,a,b,line=best
        base=(max(0,tx-Bm) if horiz else max(0,ty-Bm))
        if a is None: a=c-int(0.5/RES); b=c+int(0.5/RES)
        # the wall line's thickness at the opening: rows (or columns) across where the line runs on beyond both ends
        span=[]
        for k in range(-int(0.5/RES),int(0.5/RES)+1):
            rr=r+k
            if horiz:
                if not (0<=rr<Hh): continue
                L=WG[rr,max(0,base+a-6):max(0,base+a)]; R_=WG[rr,base+b:base+b+6]
            else:
                if not (0<=rr<Ww): continue
                L=WG[max(0,base+a-6):max(0,base+a),rr]; R_=WG[base+b:base+b+6,rr]
            if (L.any() or R_.any()) or kind: span.append(rr)
        if not span: span=[r-6,r+6]
        # (only the run of rows touching r)
        span=sorted(span); runs=[[span[0],span[0]]]
        for v in span[1:]:
            if v==runs[-1][1]+1: runs[-1][1]=v
            else: runs.append([v,v])
        t0,t1=[q for q in runs if q[0]<=r<=q[1]][0] if any(q[0]<=r<=q[1] for q in runs) else (r-6,r+6)
        t1=min(t1,t0+int(0.6/RES))
        if horiz: rect=[X0+(base+a)*RES,Z0+t0*RES,X0+(base+b)*RES,Z0+(t1+1)*RES]
        else: rect=[X0+t0*RES,Z0+(base+a)*RES,X0+(t1+1)*RES,Z0+(base+b)*RES]
        out.append([round(v,3) for v in rect]+[name])
    return out
def in_line(WG,x,y,w,h,horiz,RES=0.0254/1.5):
    q=int(0.5/RES); t=int(0.3/RES); Hh,Ww=WG.shape
    if horiz:
        L=WG[y:y+h,max(0,x-q):x]; Rr=WG[y:y+h,x+w:min(Ww,x+w+q)]
        La=WG[max(0,y-t):max(0,y-3),max(0,x-q):x]; Ra=WG[max(0,y-t):max(0,y-3),x+w:min(Ww,x+w+q)]
        Lb=WG[min(Hh,y+h+3):min(Hh,y+h+t),max(0,x-q):x]; Rb=WG[min(Hh,y+h+3):min(Hh,y+h+t),x+w:min(Ww,x+w+q)]
    else:
        L=WG[max(0,y-q):y,x:x+w]; Rr=WG[y+h:min(Hh,y+h+q),x:x+w]
        La=WG[max(0,y-q):y,max(0,x-t):max(0,x-3)]; Ra=WG[y+h:min(Hh,y+h+q),max(0,x-t):max(0,x-3)]
        Lb=WG[max(0,y-q):y,min(Ww,x+w+3):min(Ww,x+w+t)]; Rb=WG[y+h:min(Hh,y+h+q),min(Ww,x+w+3):min(Ww,x+w+t)]
    f=lambda a: a.mean() if a.size else 0.0
    return f(L)>0.5 and f(Rr)>0.5 and min(f(La),f(Lb))<0.5 and min(f(Ra),f(Rb))<0.5
def same_colour(img,R,ya,yb,xa,xb,yc,yd,xc,xd):
    A=img[ya:yb,xa:xb][R[ya:yb,xa:xb]]; B=img[yc:yd,xc:xd][R[yc:yd,xc:xd]]
    if len(A)<3 or len(B)<3: return None
    return bool(np.all(np.abs(np.median(A,0).astype(int)-np.median(B,0).astype(int))<14))
def colour_labels(img,R):
    """each space its own label: the fills split by colour (a corridor's grey meets a classroom's colour at the doorway)"""
    q=(img//24).astype(np.int32); key=(q[...,0]*121+q[...,1]*11+q[...,2])
    key=np.where(R,key,-1); lab=np.zeros(R.shape,np.int32); nxt=1
    ks,cnt=np.unique(key[R],return_counts=True)
    for k,c in zip(ks,cnt):
        if c<200: continue
        n,l=cv2.connectedComponents((key==k).astype(np.uint8),connectivity=4)
        m=l>0; lab[m]=l[m]+nxt-1; nxt+=n-1
    return lab
PROBE=None
def _p(tag,m,X0,Z0,RES):
    if PROBE is None: return
    x,z=PROBE; i=int((x-X0)/RES); j=int((z-Z0)/RES); print('    probe',tag,bool(m[j,i]))
def combine(pid,lv,d):
    """walls and glazing of one wing's storey: the drawn walls the colour-plan classifier found (less furniture standing inside
    one room) together with every hatched band between two different spaces, and every unhatched band in a wall line (glazing)"""
    RES=float(d['res']); X0=float(d['X0']); Z0=float(d['Z0']); mine=d['mine']; H_,W_=d['wall'].shape
    img=cv2.imread('/home/claude/plans/out/%s_%s.jpg'%(pid,lv)); H=hatch_for(pid,lv,X0,Z0,W_,H_,float(d['ang']))
    wb,gb,R,D,band=extract(img,H,RES)
    ow=d['wall'].copy(); og=d['glass'].copy()
    # (a white strip between two rooms' fills with no drawn line along it is an open threshold - the floor drawn white where the
    #  fills stop - not a wall: the classifier's white bands count only between drawn lines)
    # (white strips the classifier took as wall stay wall: open thresholds drawn that way are opened in corrections_v2.json)
    # furniture the classifier took for wall: a piece with the same room all round it (and no hatch in it)
    lab=colour_labels(img,R)
    n,cl,st,_=cv2.connectedComponentsWithStats(ow.astype(np.uint8),connectivity=8)
    drop=np.zeros(n,bool)
    for i in range(1,n):
        x,y,w,h,a=st[i]
        if max(w,h)*RES>3.0: continue
        ya,yb,xa,xb=max(0,y-6),min(H_,y+h+6),max(0,x-6),min(W_,x+w+6)
        m=cl[ya:yb,xa:xb]==i; ring=(cv2.dilate(m.astype(np.uint8),np.ones((9,9),np.uint8))>0)&~m
        L=lab[ya:yb,xa:xb][ring]; Rr=R[ya:yb,xa:xb][ring]
        if Rr.mean()>0.6 and len(np.unique(L[L>0]))==1 and H[ya:yb,xa:xb][m].mean()<0.02: drop[i]=True
    ow&=~drop[cl]
    # (and any short piece standing on its own, clear of every long wall: the hatch-like symbols of chairs and fittings)
    def isolated_short(m):
        n_,c_,s_,_=cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=8)
        longm=np.zeros(n_,bool); longm[1:]=np.maximum(s_[1:,2],s_[1:,3])*RES>=1.5
        near=cv2.dilate((longm[c_]).astype(np.uint8),np.ones((7,7),np.uint8))>0
        tl=np.bincount(c_.ravel(),weights=near.ravel().astype(float),minlength=n_)>0
        bad=np.zeros(n_,bool); bad[1:]=(np.maximum(s_[1:,2],s_[1:,3])*RES<2.0)&~longm[1:]&~tl[1:]
        return bad[c_]
    _p('ow',ow,X0,Z0,RES); _p('wb',wb,X0,Z0,RES)
    wall=(ow|wb)&mine
    # the outside wall: an unhatched stretch of its line is a window (the classifier took some windows for wall)
    body0=(R|wall|og|gb).astype(np.uint8); Kc0=int(2.0/RES)|1
    cl0=cv2.morphologyEx(body0,cv2.MORPH_CLOSE,np.ones((1,Kc0),np.uint8))|cv2.morphologyEx(body0,cv2.MORPH_CLOSE,np.ones((Kc0,1),np.uint8))
    ff0=cl0.copy(); hm0=np.zeros((H_+2,W_+2),np.uint8); cv2.floodFill(ff0,hm0,(0,0),2); out0=(ff0==2)
    nearout=cv2.dilate(out0.astype(np.uint8),np.ones((int(0.7/RES)|1,int(0.7/RES)|1),np.uint8))>0
    INSIDE[(pid,lv)]=(~out0)&mine   # (the building's inside on this storey: for the floors)
    win=band&~wb&nearout&mine
    win=cv2.morphologyEx(win.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))>0
    wall&=~win; og=og|win
    _p('after win',wall,X0,Z0,RES)
    wall&=~isolated_short(wall)
    # furniture: a piece under 2.5 m standing in one room, touching no other wall (chairs round a table, worktops, symbols)
    n4,c4,s4,_=cv2.connectedComponentsWithStats(wall.astype(np.uint8),connectivity=8); fd=np.zeros(n4,bool)
    lg4=np.zeros(n4,bool); lg4[1:]=np.maximum(s4[1:,2],s4[1:,3])*RES>=1.5; LG4=lg4[c4]   # (long walls)
    for i in np.nonzero(np.maximum(s4[:,2],s4[:,3])*RES<2.5)[0]:
        if i==0: continue
        x,y,w,h,a=s4[i]; ya,yb,xa,xb=max(0,y-8),min(H_,y+h+8),max(0,x-8),min(W_,x+w+8)
        sub=c4[ya:yb,xa:xb]; m=sub==i; ring=(cv2.dilate(m.astype(np.uint8),np.ones((13,13),np.uint8))>0)&~m
        if (LG4[ya:yb,xa:xb]&(sub!=i)&ring).any(): continue
        L=lab[ya:yb,xa:xb][ring]; u=np.unique(L[L>0])
        if len(u)<=1 and (L>0).mean()>0.3: fd[i]=True
    wall&=~fd[c4]; dropf=int(fd.sum()); wall=wall.astype(np.uint8)>0
    _p('after furn',wall,X0,Z0,RES); _p('og',og,X0,Z0,RES)
    # (an angled wall drawn partly hidden under a piece of furniture - a piano set across its end - runs on along its own line to the
    #  wall it meets, up to 1.2 m, over anything but a room's fill)
    add7=np.zeros(wall.shape,np.uint8)
    try:
        from skimage.morphology import skeletonize
        sk=skeletonize(wall)
        nb=cv2.filter2D(sk.astype(np.uint8),-1,np.ones((3,3),np.float32))
        ends=np.argwhere(sk&(nb==2))   # (skeleton end points: the free end of a wall)
        dt=cv2.distanceTransform(wall.astype(np.uint8),cv2.DIST_L2,3)
        Lb=int(0.6/RES)
        for (yy,xx) in ends:
            # the wall's direction at its end: the skeleton points within 0.6 m behind it
            ya,yb,xa,xb=max(0,yy-Lb),min(H_,yy+Lb+1),max(0,xx-Lb),min(W_,xx+Lb+1)
            q=np.argwhere(sk[ya:yb,xa:xb])+[ya,xa]
            if len(q)<int(0.3/RES): continue
            d_=np.array([yy,xx])-q.mean(0); nrm=np.hypot(*d_)
            if nrm<int(0.15/RES): continue
            u=d_/nrm; angd=abs(math.degrees(math.atan2(u[0],u[1])))%90
            if angd<6 or angd>84: continue   # (straight walls: their gaps are doorways)
            th=max(2,int(round(dt[yy-2:yy+3,xx-2:xx+3].max())))
            hit=None; inR=0
            for t in range(2,int(1.6/RES)):
                py,px=int(round(yy+u[0]*t)),int(round(xx+u[1]*t))
                if not (0<=px<W_ and 0<=py<H_): break
                if R[py,px]:
                    inR+=1
                    if inR*RES>0.25: break   # (over a room's floor: not a hidden wall)
                if wall[py,px] and t>th+2: hit=t; break
            if hit:
                for t in range(0,hit+1): cv2.circle(add7,(int(round(xx+u[1]*t)),int(round(yy+u[0]*t))),th,1,-1)
    except ImportError: pass
    wall|=(add7>0)&mine
    # (where walls meet - an angled partition against a straight one - the drawn junction is closed: gaps under 0.3 m between wall
    #  pieces, never over a room's fill)
    Kj=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(0.3/RES)|1,int(0.3/RES)|1))
    wall=wall|((cv2.morphologyEx(wall.astype(np.uint8),cv2.MORPH_CLOSE,Kj)>0)&~R&mine)
    # a gap of under 0.6 m along a wall line (a window's frame, a mullion, a missing stroke) is no way through: closed with what
    # stands either side (glazing if glazing is beside it)
    WGc=(wall|og|gb).astype(np.uint8); Ks=int(0.6/RES)|1
    fill=((cv2.morphologyEx(WGc,cv2.MORPH_CLOSE,np.ones((1,Ks),np.uint8))|cv2.morphologyEx(WGc,cv2.MORPH_CLOSE,np.ones((Ks,1),np.uint8)))>0)&~(WGc>0)&mine
    gl_near=cv2.dilate((og|gb).astype(np.uint8),np.ones((5,5),np.uint8))>0
    og=og|(fill&gl_near); wall=wall|(fill&~gl_near)
    _p('after fill',wall,X0,Z0,RES)
    # (in the outside wall, up to 1.2 m: the frames between windows - a door there is tagged and cut again below)
    Kf=int(1.2/RES)|1; WGc=(wall|og|gb).astype(np.uint8)
    fill2=((cv2.morphologyEx(WGc,cv2.MORPH_CLOSE,np.ones((1,Kf),np.uint8))|cv2.morphologyEx(WGc,cv2.MORPH_CLOSE,np.ones((Kf,1),np.uint8)))>0)&~(WGc>0)&mine&nearout
    og=og|fill2
    _p('after fill2',wall,X0,Z0,RES)
    glass=(og|gb)&mine&~cv2.dilate(wall.astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)
    # the outside wall's openings that are not doorways are glazing: where the inside (rooms, walls, glazing - the drawing's
    # outline closed across its openings) meets the outdoors, every stretch of the wall line that is neither wall nor a tagged door
    body=(R|wall|glass).astype(np.uint8); Kc=int(2.0/RES)|1
    cl=cv2.morphologyEx(body,cv2.MORPH_CLOSE,np.ones((1,Kc),np.uint8))|cv2.morphologyEx(body,cv2.MORPH_CLOSE,np.ones((Kc,1),np.uint8))
    ff=cl.copy(); hm=np.zeros((H_+2,W_+2),np.uint8); cv2.floodFill(ff,hm,(0,0),2); outside=(ff==2)
    edge=(cl>0)&~R&~wall&~glass&(cv2.dilate(outside.astype(np.uint8),np.ones((5,5),np.uint8))>0)
    for dr in DOORS_FOR.get((pid,lv),[]):
        a=max(0,int((dr[0]-0.2-X0)/RES)); b_=min(W_,int((dr[2]+0.2-X0)/RES)+1); c_=max(0,int((dr[1]-0.2-Z0)/RES)); e=min(H_,int((dr[3]+0.2-Z0)/RES)+1)
        edge[c_:e,a:b_]=False
    # (a stretch of wall line: thin across, long along)
    n2,l2,st2,_=cv2.connectedComponentsWithStats(edge.astype(np.uint8),connectivity=8)
    ok2=np.zeros(n2,bool); ok2[1:]=(np.maximum(st2[1:,2],st2[1:,3])*RES>=0.4)&(np.minimum(st2[1:,2],st2[1:,3])*RES<=0.6)
    glass|=ok2[l2]&mine
    # doorways: openings in a wall line - the stretch between two pieces of the same wall line (closed across up to 3.6 m along
    # the line), neither wall nor glazing, with a space on each side (a different room, or the outdoors)
    WG=(wall|glass).astype(np.uint8); Kd=int(3.6/RES)|1
    DW=[]; m3=5
    for horiz in (True,False):
        k=np.ones((1,Kd),np.uint8) if horiz else np.ones((Kd,1),np.uint8)
        op=(cv2.morphologyEx(WG,cv2.MORPH_CLOSE,k)>0)&~(WG>0)&mine
        op=cv2.morphologyEx(op.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
        n3,l3,st3,_=cv2.connectedComponentsWithStats(op,connectivity=4)
        for i in range(1,n3):
            x,y,w,h,a_=st3[i]; lw=(w if horiz else h)*RES; tw=(h if horiz else w)*RES
            if lw<0.6 or lw>3.6 or tw>0.7 or tw<0.05: continue
            if horiz:
                sA=lab[max(0,y-m3):y,x:x+w]; sB=lab[y+h:min(H_,y+h+m3),x:x+w]; oA=outside[max(0,y-m3):y,x:x+w].any(); oB=outside[y+h:min(H_,y+h+m3),x:x+w].any()
            else:
                sA=lab[y:y+h,max(0,x-m3):x]; sB=lab[y:y+h,x+w:min(W_,x+w+m3)]; oA=outside[y:y+h,max(0,x-m3):x].any(); oB=outside[y:y+h,x+w:min(W_,x+w+m3)].any()
            LA=set(np.unique(sA[sA>0]).tolist()); LB=set(np.unique(sB[sB>0]).tolist())
            if not ((LA or oA) and (LB or oB)) or (oA and oB): continue
            if LA and LB and LA==LB and not (oA or oB): continue
            DW.append([round(X0+x*RES,3),round(Z0+y*RES,3),round(X0+(x+w)*RES,3),round(Z0+(y+h)*RES,3)])
    # doors hung in a glazed screen or a wall the drawing shows as a leaf and swing: their opening cut through
    LD=[]
    for b in find_doors(img,wall,glass,R,RES,X0,Z0):   # (only where the classifier glazed the opening: a door in a glazed screen)
        a=max(0,int((b[0]-X0)/RES)); b_=min(W_,int((b[2]-X0)/RES)+1); c_=max(0,int((b[1]-Z0)/RES)); e=min(H_,int((b[3]-Z0)/RES)+1)
        if e<=c_ or b_<=a or wall[c_:e,a:b_].mean()>0.3: continue   # (a leaf against solid wall is no door: a symbol)
        if out0[max(0,c_-10):e+10,max(0,a-10):b_+10].any(): continue   # (doors in the outside wall are tagged on the drawing)
        if any(b[0]<q[2] and b[2]>q[0] and b[1]<q[3] and b[3]>q[1] for q in DOORS_FOR.get((pid,lv),[])): continue
        LD.append(b)
    # openings in a wall line (a gap between two pieces of the same line, 0.6-3.6 m) where the drawing draws a door's swing -
    # an arc from a jamb, as wide as the opening, or two from both jambs for a pair - are doorways too (pairs drawn without leaves)
    WG=(wall|glass).astype(np.uint8); Kd=int(3.6/RES)|1
    Dk=(np.max(img,axis=2)<215)&~(WG>0)
    n5,c5,s5,_=cv2.connectedComponentsWithStats(WG,connectivity=8); lg5=np.zeros(n5,bool); lg5[1:]=np.maximum(s5[1:,2],s5[1:,3])*RES>=1.5
    WG=(lg5[c5]).astype(np.uint8)   # (a doorway is a gap between lengths of real wall, not between pieces of furniture)
    def jambs_ok(b):   # wall (or glazing) of real length at both ends of the opening
        a=int((b[0]-X0)/RES); b_=int((b[2]-X0)/RES); c_=int((b[1]-Z0)/RES); e=int((b[3]-Z0)/RES); q=int(0.2/RES)
        if (b_-a)>=(e-c_): return WG[max(0,c_-2):e+2,max(0,a-q):a+2].any() and WG[max(0,c_-2):e+2,max(0,b_-2):b_+q].any()
        return WG[max(0,c_-q):c_+2,max(0,a-2):b_+2].any() and WG[max(0,e-2):e+q,max(0,a-2):b_+2].any()
    def sides_ok(b):
        a=int((b[0]-X0)/RES); b_=int((b[2]-X0)/RES); c_=int((b[1]-Z0)/RES); e=int((b[3]-Z0)/RES); m3=10
        if (b_-a)>=(e-c_): sA=lab[max(0,c_-m3):c_,a:b_]; sB=lab[e:min(H_,e+m3),a:b_]; oA=out0[max(0,c_-m3):c_,a:b_].any(); oB=out0[e:min(H_,e+m3),a:b_].any()
        else: sA=lab[c_:e,max(0,a-m3):a]; sB=lab[c_:e,b_:min(W_,b_+m3)]; oA=out0[c_:e,max(0,a-m3):a].any(); oB=out0[c_:e,b_:min(W_,b_+m3)].any()
        LA=set(np.unique(sA[sA>0]).tolist()); LB=set(np.unique(sB[sB>0]).tolist())
        return (LA or oA) and (LB or oB) and not (LA==LB and not (oA or oB))
    def line_ok(b):
        a=int((b[0]-X0)/RES); b_=int((b[2]-X0)/RES); c_=int((b[1]-Z0)/RES); e=int((b[3]-Z0)/RES)
        return in_line(WG,a,c_,b_-a,e-c_,(b_-a)>=(e-c_))
    LD=[b for b in LD if jambs_ok(b) and sides_ok(b) and line_ok(b)]
    for b in LD:   # (the drawn door's opening cut through the glazed screen it hangs in)
        a=max(0,int((b[0]-X0)/RES)); b_=min(W_,int((b[2]-X0)/RES)+1); c_=max(0,int((b[1]-Z0)/RES)); e=min(H_,int((b[3]-Z0)/RES)+1)
        wall[c_:e,a:b_]=False; glass[c_:e,a:b_]=False
    for horiz in (True,False):
        k=np.ones((1,Kd),np.uint8) if horiz else np.ones((Kd,1),np.uint8)
        op=(cv2.morphologyEx(WG,cv2.MORPH_CLOSE,k)>0)&~(WG>0)&mine
        op=cv2.morphologyEx(op.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
        n3,l3,st3,_=cv2.connectedComponentsWithStats(op,connectivity=4)
        for i in range(1,n3):
            x,y,w,h,a_=st3[i]; lw=(w if horiz else h)*RES; tw=(h if horiz else w)*RES
            if lw<0.6 or lw>3.6 or tw>0.7 or tw<0.05: continue
            if outside[max(0,y-6):y+h+6,max(0,x-6):x+w+6].any(): continue   # (doors in the outside wall are tagged on the drawing)
            m3=8
            if horiz: sA=lab[max(0,y-m3):y,x:x+w]; sB=lab[y+h:min(H_,y+h+m3),x:x+w]
            else: sA=lab[y:y+h,max(0,x-m3):x]; sB=lab[y:y+h,x+w:min(W_,x+w+m3)]
            LA=set(np.unique(sA[sA>0]).tolist()); LB=set(np.unique(sB[sB>0]).tolist())
            if not LA or not LB or LA==LB: continue   # (a doorway parts two spaces)
            if not in_line(WG,x,y,w,h,horiz): continue   # (the opening lies in a wall line: wall runs on from both its ends)
            sc,kind=arc_score(Dk,x,y,x+w,y+h,horiz,RES)
            if sc<0.55: continue
            b=[round(X0+x*RES,3),round(Z0+y*RES,3),round(X0+(x+w)*RES,3),round(Z0+(y+h)*RES,3)]
            if any(b[0]<q[2] and b[2]>q[0] and b[1]<q[3] and b[3]>q[1] for q in DOORS_FOR.get((pid,lv),[])+LD): continue
            LD.append(b)
    _p('before tags',wall,X0,Z0,RES)
    TD=tag_doors(pid,lv,wall,glass,X0,Z0,RES,mine)
    for b in TD:
        a=max(0,int((b[0]-X0)/RES)); b_=min(W_,int(math.ceil((b[2]-X0)/RES))); c_=max(0,int((b[1]-Z0)/RES)); e=min(H_,int(math.ceil((b[3]-Z0)/RES)))
        wall[c_:e,a:b_]=False; glass[c_:e,a:b_]=False
    DOORWAYS[(pid,lv)]=[b[:4] for b in TD]+[b for b in LD if not any(b[0]<q[2] and b[2]>q[0] and b[1]<q[3] and b[3]>q[1] for q in TD)]
    _p('final',wall,X0,Z0,RES)
    print('   tagged doors',pid,lv,len(TD),'of',len(TAGS.get((pid,lv),[])),'tags; drawn leaves besides',len(DOORWAYS[(pid,lv)])-len(TD))
    print('  clean walls',pid,lv,'doorways',len(DOORWAYS.get((pid,lv),[])),'furniture dropped',int(drop.sum())+dropf,'wall px',int(wall.sum()),'(old',int((d['wall']&mine).sum()),') glass px',int(glass.sum()))
    return wall,glass

# ---- doors as drawn: an opening in a wall line (a gap, or a stretch the classifier took for glazing) is a door where the drawing
#      draws the leaf's swing - a quarter circle from a jamb, as wide as the opening (or two, from both jambs, for a pair) ----
def arc_score(Dk, cx0, cy0, cx1, cy1, horiz, RES):
    """best fraction of a door swing's arc found as drawn line pixels, over the hinge at either end, either side, single or pair"""
    L=(cx1-cx0) if horiz else (cy1-cy0)
    if L*RES<0.6 or L*RES>3.6: return 0.0, None
    Hh,Ww=Dk.shape; best=(0.0,None)
    def frac(hx,hy,r,sx,sy):
        n=0; k=0
        for t in np.linspace(0.12,math.pi/2-0.12,14):
            u,v=math.cos(t)*r, math.sin(t)*r   # (u along the wall away from the hinge, v off it)
            x,y=(hx+sx*u, hy+sy*v) if horiz else (hx+sy*v, hy+sx*u)
            xi,yi=int(round(x)),int(round(y)); n+=1
            if 2<=xi<Ww-2 and 2<=yi<Hh-2 and Dk[yi-2:yi+3,xi-2:xi+3].any(): k+=1
        return k/n
    mid=((cy0+cy1)/2) if horiz else ((cx0+cx1)/2)
    for side in (-1,1):
        if horiz:
            a=frac(cx0,mid,L,1,side); b=frac(cx1,mid,L,-1,side); p=min(frac(cx0,mid,L/2,1,side),frac(cx1,mid,L/2,-1,side))
        else:
            a=frac(mid,cy0,L,1,side); b=frac(mid,cy1,L,-1,side); p=min(frac(mid,cy0,L/2,1,side),frac(mid,cy1,L/2,-1,side))
        for sc,kind in ((a,'single'),(b,'single'),(p,'pair')):
            if sc>best[0]: best=(sc,kind)
    return best
def find_doors(img,wall,glass,R,RES,X0,Z0):
    """door leaves as drawn: a thin straight line square off a wall line (the open leaf, 0.6-1.2 m), with the swing's arc from its
    hinge back to the wall line - each gives a doorway from the hinge, as wide as the leaf"""
    b,g,r=[img[...,i].astype(np.int16) for i in range(3)]; mx=np.maximum(np.maximum(b,g),r)
    WL=(wall|glass)
    n0,c0,s0,_=cv2.connectedComponentsWithStats(WL.astype(np.uint8),connectivity=8)
    lg=np.zeros(n0,bool); lg[1:]=np.maximum(s0[1:,2],s0[1:,3])*RES>=1.0
    WLl=lg[c0]   # (long wall lines only: a door hangs in a wall)
    Dk=(mx<205)&~WL
    out=[]; Hh,Ww=Dk.shape
    for vert in (True,False):
        k=int(0.5/RES)
        seg=cv2.morphologyEx(Dk.astype(np.uint8),cv2.MORPH_OPEN,np.ones((k,1),np.uint8) if vert else np.ones((1,k),np.uint8))
        n,lab,st,_=cv2.connectedComponentsWithStats(seg,connectivity=8)
        for i in range(1,n):
            x,y,w,h,a=st[i]
            L=(h if vert else w)*RES; T=(w if vert else h)
            if L<0.6 or L>1.25 or T>6: continue
            cx=x+w//2; cy=y+h//2
            for end in (0,1):   # which end of the leaf meets the wall line
                if vert:
                    ey=y if end==0 else y+h-1; dy=-1 if end==0 else 1
                    probe=WLl[max(0,ey+dy*8):max(0,ey+dy*2)+1,max(0,cx-2):cx+3] if dy<0 else WLl[min(Hh-1,ey+2):min(Hh,ey+9),max(0,cx-2):cx+3]
                    if not probe.any(): continue
                    hx,hy=cx,ey+dy*4; rpx=h
                    for s in (-1,1):   # the arc from the leaf's far end round to the wall line beside the hinge
                        sc=0; nn=0
                        for t in np.linspace(0.15,math.pi/2-0.15,12):
                            px=int(round(hx+s*math.sin(t)*rpx)); py=int(round(hy-dy*math.cos(t)*rpx)); nn+=1
                            if 2<=px<Ww-2 and 2<=py<Hh-2 and Dk[py-2:py+3,px-2:px+3].any(): sc+=1
                        if sc/nn>=0.5:
                            xa,xb=(hx,hx+rpx) if s>0 else (hx-rpx,hx)
                            fj=xb if s>0 else xa; q=int(0.3/RES)
                            if not WLl[max(0,hy-12):hy+13,max(0,fj-q):min(Ww,fj+q)].any(): continue
                            col=WL[max(0,hy-25):min(Hh,hy+25),max(0,(xa+xb)//2)]   # (the wall line's thickness there)
                            ys=np.nonzero(col)[0]
                            y0_=max(0,hy-25)+(ys.min() if len(ys) else 20); y1_=max(0,hy-25)+(ys.max()+1 if len(ys) else 30)
                            out.append([X0+xa*RES,Z0+y0_*RES,X0+xb*RES,Z0+y1_*RES,round(sc/nn,2)])
                else:
                    ex=x if end==0 else x+w-1; dx=-1 if end==0 else 1
                    probe=WLl[max(0,cy-2):cy+3,max(0,ex+dx*8):max(0,ex+dx*2)+1] if dx<0 else WLl[max(0,cy-2):cy+3,min(Ww-1,ex+2):min(Ww,ex+9)]
                    if not probe.any(): continue
                    hx,hy=ex+dx*4,cy; rpx=w
                    for s in (-1,1):
                        sc=0; nn=0
                        for t in np.linspace(0.15,math.pi/2-0.15,12):
                            py=int(round(hy+s*math.sin(t)*rpx)); px=int(round(hx-dx*math.cos(t)*rpx)); nn+=1
                            if 2<=px<Ww-2 and 2<=py<Hh-2 and Dk[py-2:py+3,px-2:px+3].any(): sc+=1
                        if sc/nn>=0.5:
                            ya,yb=(hy,hy+rpx) if s>0 else (hy-rpx,hy)
                            fj=yb if s>0 else ya; q=int(0.3/RES)
                            if not WLl[max(0,fj-q):min(Hh,fj+q),max(0,hx-12):hx+13].any(): continue
                            row=WL[max(0,(ya+yb)//2),max(0,hx-25):min(Ww,hx+25)]
                            xs=np.nonzero(row)[0]
                            x0_=max(0,hx-25)+(xs.min() if len(xs) else 20); x1_=max(0,hx-25)+(xs.max()+1 if len(xs) else 30)
                            out.append([X0+x0_*RES,Z0+ya*RES,X0+x1_*RES,Z0+yb*RES,round(sc/nn,2)])
    # (one doorway per opening: overlapping finds merged)
    out.sort(key=lambda d:-d[4]); keep=[]
    for d in out:
        if any(d[0]<k[2] and d[2]>k[0] and d[1]<k[3] and d[3]>k[1] for k in keep): continue
        keep.append(d)
    return [[round(v,3) for v in d[:4]] for d in keep]
