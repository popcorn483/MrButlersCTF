# Level 00 / Level 01 exactly as drawn on the Stage 3 colour plans (300 dpi, text stripped, each wing's own frame):
# a wall is a band between drawn lines that parts two different spaces (no room colour inside it, at most 0.75 m across);
# hatched bands are walls, unhatched bands in the wall line are glazing; doorways are the drawn gaps.
import numpy as np, cv2, math, sys, os, json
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
DOORS_FOR={}; DOORWAYS={}; INSIDE={}; THRESH={}; OUT0={}; FACS={}; CL0={}; OWS={}; RESULT={}; DBGM={}

TAGS={}   # (pid,lv) -> [(name, lx, lz)] door tags in the wing's frame (set by extract.py)
TAGDIR={}   # name -> True if the tag's text runs across the sheet (its door's wall runs along x)
try:
    for _k in ('L00','L01'):
        for _t in json.load(open('/home/claude/plans/door_tags.json'))[_k]:
            if abs(_t[3]-_t[4])>0.5: TAGDIR[_t[0]]=_t[3]>_t[4]
except Exception: pass
def tag_doors(pid,lv,wall,glass,X0,Z0,RES,mine):
    """every door the drawing tags (Revit's door tags sit on their door): the opening in the wall line under the tag - the gap
    between the wall pieces there - or, where the tag sits on glazing or wall (a door in a screen), a 1 m opening centred on it"""
    WG=(wall|glass); Hh,Ww=WG.shape; out=[]; cut=[]
    A=int(1.0/RES); Bm=int(2.0/RES)
    for name,lx,lz in TAGS.get((pid,lv),[]):
        if name.startswith('SC'): continue   # (SC.. tags are the drawing's screen tags - glazed and solid screens, not doors: one had put a door across the corridor by the ensemble rooms)
        tx=int((lx-X0)/RES); ty=int((lz-Z0)/RES)
        if not (0<=tx<Ww and 0<=ty<Hh) or not mine[ty,tx]: continue
        best=None; best0=None
        # (which way the wall line under the tag runs: the line within 0.6 m of the tag with most wall and glazing along 4 m each way
        #  - a door's open leaves or the glazing drawn across its swing make short pieces across it, the wall line itself runs on)
        B4=int(4.0/RES); A6=int(0.6/RES); runs={}
        for horiz in (True,False):
            mx=0
            for off in range(-A6,A6+1,2):
                r=ty+off if horiz else tx+off
                if horiz:
                    if not (0<=r<Hh): continue
                    seg=WG[r,max(0,tx-B4):min(Ww,tx+B4)]
                else:
                    if not (0<=r<Ww): continue
                    seg=WG[max(0,ty-B4):min(Hh,ty+B4),r]
                mx=max(mx,int(seg.sum()))
            runs[horiz]=mx
        dirs=[h_ for h_ in (True,False) if runs[h_]>=0.75*max(runs.values())] or [True,False]
        # (better: the tag itself is written along its wall - Revit's tags turn with the door - so its box, long across or long down
        #  the sheet, gives the wall's direction outright; the wings are turned at most 18 degrees, so long across is along x)
        if name in TAGDIR: dirs=[TAGDIR[name]]
        for horiz in dirs:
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
                if os.environ.get('TAGDBG')==name and abs(off)<=3: print('    cand',horiz,off,'line[c]',bool(line[c]),'L',len(idx[idx<c]),'R',len(idx[idx>c]),'a',(idx[idx<c].max()+1-c)*RES if len(idx[idx<c]) else None,'b',(idx[idx>c].min()-c)*RES if len(idx[idx>c]) else None)
                if line[c]:   # the tag is over wall/glass in this line
                    sc=(abs(off),1,0)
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
                if wpx<0.6 or wpx>2.6: continue   # (wider than a pair of doors: not one doorway)
                # (the jambs of a doorway are the ends of a wall line that runs on beyond them: across a wall - from a worktop to an
                #  open door's leaf - nothing runs on, and a tie at the same distance from the tag goes to the real wall line)
                q5=int(0.5/RES); cont=min(line[max(0,a-q5):a].mean() if a>0 else 0.0, line[b:b+q5].mean() if b<len(line) else 0.0)
                sc=(abs(off),0,-round(float(cont),1))
                if best is None or sc<best[0]: best=(sc,horiz,r,c,a,b,line)
                if best0 is None or sc<best0[0]: best0=(sc,horiz,r,c,a,b,line)
        # (a real opening in the wall line within 0.7 m of the tag is the door, before a 1 m cut through glazing at the tag itself)
        if best0 is not None and best0[0][0]*RES<=0.7: best=best0
        if os.environ.get('TAGDBG')==name: print('   TAGDBG',name,lx,lz,'best',None if best is None else (best[0],best[1],best[4],best[5]))
        if best is None: continue
        (_,kind,_c),horiz,r,c,a,b,line=best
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
        # (the door's own wall line only - at most 0.35 m round the line it was found in: a cupboard's sides run on across its whole
        #  depth, and a door as deep as that would cut through the wall behind the cupboard)
        q17=int(0.17/RES); t0=max(t0,r-q17); t1=min(t1,r+q17)
        if t1<t0: t0,t1=r-q17,r+q17
        if horiz: rect=[X0+(base+a)*RES,Z0+t0*RES,X0+(base+b)*RES,Z0+(t1+1)*RES]
        else: rect=[X0+t0*RES,Z0+(base+a)*RES,X0+(t1+1)*RES,Z0+(base+b)*RES]
        out.append([round(v,3) for v in rect]+[name,kind])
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
def other_wing(pid,lv,d,H_,W_):
    """the other teaching wing's walls and glazing (its own classifier's, in its own frame) brought into this wing's frame, outside
    this wing: where the two wings meet, the outdoors stops at the other wing's walls - not at the edge of this one's (an open link
    between the wings, drawn white, is indoors)"""
    oth={'nb0':'nb1','nb1':'nb0'}.get(pid)
    if oth is None: return np.zeros((H_,W_),bool),np.zeros((H_,W_),bool)
    if (oth,lv) in RESULT: e=RESULT[(oth,lv)]   # (the other wing done already in this run: its finished walls and glazing)
    else:
        try: e=np.load('/home/claude/plans/out/%s_%s.npz'%(oth,lv))
        except Exception: return np.zeros((H_,W_),bool),np.zeros((H_,W_),bool)
    RES=float(d['res']); X0=float(d['X0']); Z0=float(d['Z0']); a=float(d['ang'])
    R2=float(e['res']); X2=float(e['X0']); Z2=float(e['Z0']); a2=float(e['ang'])
    m2=((e['wall']|e['glass'])&e['mine']).astype(np.uint8)
    m2=cv2.dilate(m2,np.ones((5,5),np.uint8))|(e['mine'].astype(np.uint8)<<1)   # (bit 0: its walls - dilated so thin glazing lines survive the coarse sampling; bit 1: its ground)
    st=4; jj,ii=np.mgrid[0:H_:st,0:W_:st].astype(np.float32)
    x=X0+ii*RES; z=Z0+jj*RES; ca,sa=math.cos(a),math.sin(a)
    Xw=x*ca+z*sa; Zw=-x*sa+z*ca; c2,s2=math.cos(a2),math.sin(a2)
    x2=Xw*c2-Zw*s2; z2=Xw*s2+Zw*c2
    mx=((x2-X2)/R2).astype(np.float32); my=((z2-Z2)/R2).astype(np.float32)
    o=cv2.remap(m2,mx,my,cv2.INTER_NEAREST,borderValue=0)
    o=cv2.resize(o,(W_,H_),interpolation=cv2.INTER_NEAREST)
    return ((o&1)>0)&~d['mine'], (o&2)>0
def outdoors(cl):
    """the outdoors: everything not closed off by the building, reached from any edge of the picture (the picture's edges are all
    beyond the building - a courtyard open only past the bottom edge is still out of doors)"""
    p=np.pad((cl>0).astype(np.uint8),1); hm=np.zeros((p.shape[0]+2,p.shape[1]+2),np.uint8); cv2.floodFill(p,hm,(0,0),2)
    return p[1:-1,1:-1]==2
PROBE=None
def _p(tag,m,X0,Z0,RES):
    if PROBE is None: return
    x,z=PROBE; i=int((x-X0)/RES); j=int((z-Z0)/RES); print('    probe',tag,bool(m[j,i]))
def combine(pid,lv,d):
    """walls and glazing of one wing's storey: the drawn walls the colour-plan classifier found (less furniture standing inside
    one room) together with every hatched band between two different spaces, and every unhatched band in a wall line (glazing)"""
    RES=float(d['res']); X0=float(d['X0']); Z0=float(d['Z0']); mine=d['mine']; H_,W_=d['wall'].shape; FACX=[]; FDOORS=[]
    img=cv2.imread('/home/claude/plans/out/%s_%s.jpg'%(pid,lv)); H=hatch_for(pid,lv,X0,Z0,W_,H_,float(d['ang']))
    wb,gb,R,D,band=extract(img,H,RES)
    b1n=bands(D,R,1,RES)&~R; b0n=bands(D,R,0,RES)&~R
    ow=d['wall'].copy(); og=d['glass'].copy()
    # outside walls the wing's ground misses (corrections_v2.json 'facade': read off the drawing - a corridor's glazed side further
    # than 1.5 m from the spaces the wing was cut by, the link between the two wings): drawn in, with the drawn doors left open
    mine=mine.copy()
    for c in json.load(open('/home/claude/plans/corrections_v2.json'))['items']:
        if c['op']!='facade' or c['part']!=pid or abs(c['y']-{'-5.4':0.0,'0.0':4.15}.get(lv,99))>0.01: continue
        r=c['r']; i0=max(0,int(round((r[0]-X0)/RES))); i1=min(W_,int(round((r[2]-X0)/RES))); j0=max(0,int(round((r[1]-Z0)/RES))); j1=min(H_,int(round((r[3]-Z0)/RES)))
        m=np.zeros((H_,W_),bool); m[j0:j1,i0:i1]=True; along_x=(r[2]-r[0])>=(r[3]-r[1])
        for g in c.get('gaps',[]):
            if along_x: m[:,max(0,int(round((g[0]-X0)/RES))):int(round((g[1]-X0)/RES))]=False
            else: m[max(0,int(round((g[0]-Z0)/RES))):int(round((g[1]-Z0)/RES)),:]=False
        box=np.zeros((H_,W_),bool); box[j0:j1,i0:i1]=True; gap=box&~m
        if c.get('kind','glass')=='glass': og|=m; ow&=~m
        else: ow|=m; og&=~m
        ow&=~gap; og&=~gap; FACX.append((m,gap))
        for g in c.get('gaps',[]):
            FDOORS.append([g[0],r[1],g[1],r[3]] if along_x else [r[0],g[0],r[2],g[1]])
        E=int(c.get('reach',1.0)/RES); mine[max(0,j0-E):j1+E,max(0,i0-E):i1+E]=True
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
        # (but a length of wall between two doorways - a metre or more long, as thick as a wall - is no symbol)
        wl=(np.maximum(s_[1:,2],s_[1:,3])*RES>=1.0)&(np.minimum(s_[1:,2],s_[1:,3])*RES>=0.1)&(np.minimum(s_[1:,2],s_[1:,3])*RES<=0.35)
        bad[1:]&=~wl
        return bad[c_]
    _p('ow',ow,X0,Z0,RES); _p('wb',wb,X0,Z0,RES)
    OW,OM=other_wing(pid,lv,d,H_,W_)
    for m_,g_ in FACX: wb&=~g_; wb&=~(m_&og)   # (a screen read off the drawing as glass is glass, not the band's wall)
    wall=(ow|wb)&mine
    # the outside wall: an unhatched stretch of its line is a window (the classifier took some windows for wall)
    BAR=OW   # (where the two wings meet, the outdoors stops at the other wing's walls too)
    body0=(R|wall|og|gb|BAR).astype(np.uint8); Kc0=int(2.0/RES)|1
    cl0=cv2.morphologyEx(body0,cv2.MORPH_CLOSE,np.ones((1,Kc0),np.uint8))|cv2.morphologyEx(body0,cv2.MORPH_CLOSE,np.ones((Kc0,1),np.uint8))
    out0=outdoors(cl0); CL0[(pid,lv)]=cl0; OWS[(pid,lv)]=BAR
    nearout=cv2.dilate(out0.astype(np.uint8),np.ones((int(0.7/RES)|1,int(0.7/RES)|1),np.uint8))>0
    OUT0[(pid,lv)]=out0
    INSIDE[(pid,lv)]=(~out0)&mine   # (the building's inside on this storey: for the floors)
    win=band&~wb&nearout&mine
    win=cv2.morphologyEx(win.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))>0
    # (a window stands in a wall line - wall or the classifier's glazing at an end: the bands between the risers of a flight of
    #  steps outside the building end in nothing)
    Wend=(cv2.dilate(((ow|wb|og)&mine).astype(np.uint8),np.ones((3,3),np.uint8))>0)
    n7,l7,s7,_=cv2.connectedComponentsWithStats(win.astype(np.uint8),connectivity=8); ok7=np.ones(n7,bool); ok7[0]=False
    for i in range(1,n7):
        x,y,w,h,_a=s7[i]
        if w>=h: e1=Wend[y:y+h,max(0,x-5):x+1].any(); e2=Wend[y:y+h,x+w-1:x+w+5].any()
        else: e1=Wend[max(0,y-5):y+1,x:x+w].any(); e2=Wend[y+h-1:y+h+5,x:x+w].any()
        ok7[i]=e1 or e2   # (a window beside a doorway or at a corner of glazing has wall at one end only)
    win&=ok7[l7]
    wall&=~win; og=og|win
    _p('after win',wall,X0,Z0,RES)
    wall&=~isolated_short(wall)
    _p('after isolated',wall,X0,Z0,RES); _p('H',H,X0,Z0,RES)
    # furniture: a piece under 2.5 m standing in one room, touching no other wall (chairs round a table, worktops, symbols)
    n4,c4,s4,_=cv2.connectedComponentsWithStats(wall.astype(np.uint8),connectivity=8); fd=np.zeros(n4,bool)
    lg4=np.zeros(n4,bool); lg4[1:]=np.maximum(s4[1:,2],s4[1:,3])*RES>=1.5; LG4=lg4[c4]   # (long walls)
    for i in np.nonzero(np.maximum(s4[:,2],s4[:,3])*RES<2.5)[0]:
        if i==0: continue
        x,y,w,h,a=s4[i]; ya,yb,xa,xb=max(0,y-8),min(H_,y+h+8),max(0,x-8),min(W_,x+w+8)
        sub=c4[ya:yb,xa:xb]; m=sub==i; ring=(cv2.dilate(m.astype(np.uint8),np.ones((13,13),np.uint8))>0)&~m
        if (LG4[ya:yb,xa:xb]&(sub!=i)&ring).any(): continue
        L=lab[ya:yb,xa:xb][ring]; u=np.unique(L[L>0])
        if H[ya:yb,xa:xb][m].mean()>0.05: continue   # (hatched: a wall, whatever stands round it - furniture is never hatched)
        if len(u)<=1 and (L>0).mean()>0.3: fd[i]=True
    wall&=~fd[c4]; dropf=int(fd.sum()); wall=wall.astype(np.uint8)>0
    _p('after furn',wall,X0,Z0,RES); _p('og',og,X0,Z0,RES)
    # (drawn door leaves standing open - the zig-zag strokes of a cupboard's folding doors - before anything is closed up between
    #  them: only wall pixels on a horizontal or vertical run of 0.10 m stay - real walls, even angled ones, are thicker across than a pen stroke)
    wu=wall.astype(np.uint8); k9=max(5,int(0.10/RES))
    wall=wall&((cv2.morphologyEx(wu,cv2.MORPH_OPEN,np.ones((1,k9),np.uint8))|cv2.morphologyEx(wu,cv2.MORPH_OPEN,np.ones((k9,1),np.uint8)))>0)
    _p('after leaves',wall,X0,Z0,RES)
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
        def _why(yy,xx,msg):
            if PROBE is not None and abs(X0+xx*RES-PROBE[0])<1.0 and abs(Z0+yy*RES-PROBE[1])<1.0: print('    add7 end',round(X0+xx*RES,2),round(Z0+yy*RES,2),msg)
        for (yy,xx) in ends:
            # the wall's direction at its end: the skeleton points within 0.6 m behind it
            # (traced back along the skeleton from the end - 0.7 m of path - so that other walls nearby do not bend it)
            seen={(yy,xx):0}; front=[(yy,xx)]; Lp=int(0.7/RES)
            for step in range(1,Lp+1):
                nf=[]
                for (a_,b_) in front:
                    for da in (-1,0,1):
                        for db in (-1,0,1):
                            p_=(a_+da,b_+db)
                            if p_ in seen or not (0<=p_[0]<H_ and 0<=p_[1]<W_) or not sk[p_]: continue
                            seen[p_]=step; nf.append(p_)
                front=nf
                if not front: break
            q=np.array(list(seen.keys()))
            if len(q)<int(0.3/RES): _why(yy,xx,'short'); continue
            # (the direction from the stretch 0.15-0.7 m back: the last few centimetres are the skeleton's spur into the corner of
            #  a wall end cut off at a slant - a piano's edge across it)
            dd_=np.array(list(seen.values())); nr_=q[(dd_>=int(0.15/RES))&(dd_<int(0.35/RES))]; fr_=q[dd_>=int(0.5/RES)]
            if len(nr_)<3 or len(fr_)<3: _why(yy,xx,'short path'); continue
            d_=nr_.mean(0)-fr_.mean(0); nrm=np.hypot(*d_)
            yy,xx=[int(round(v)) for v in nr_.mean(0)]   # (and run on from the wall's centre line there, not from the spur's tip)
            if nrm<int(0.15/RES): _why(yy,xx,'nrm'); continue
            u=d_/nrm; angd=abs(math.degrees(math.atan2(u[0],u[1])))%90
            if angd<4 or angd>86: _why(yy,xx,'straight %.0f'%angd); continue   # (straight walls: their gaps are doorways)
            # (a wall, not a pen stroke: the drawn door leaves of a cupboard's folding doors are zig-zag lines one stroke thick,
            #  and running one of those on would build a wall across the corridor in front of the cupboard)
            if 2*RES*np.median(dt[q[:,0],q[:,1]])<0.08: _why(yy,xx,'thin %.3f'%(2*RES*np.median(dt[q[:,0],q[:,1]]))); continue
            # (and a wall that really runs at that angle - most of the 0.7 m behind the end, on the line - not the short spur the skeleton
            #  of a square wall end throws off at its corners)
            bk=[(int(round(yy-u[0]*t)),int(round(xx-u[1]*t))) for t in range(0,int(0.7/RES))]
            if np.mean([0<=a_<H_ and 0<=b_<W_ and wall[a_,b_] for a_,b_ in bk])<0.75: _why(yy,xx,'back %.2f'%np.mean([0<=a_<H_ and 0<=b_<W_ and wall[a_,b_] for a_,b_ in bk])); continue
            th=max(2,int(round(dt[yy-2:yy+3,xx-2:xx+3].max())))
            hit=None; inR=0; outn=0
            for t in range(2,int(1.85/RES)):
                py,px=int(round(yy+u[0]*t)),int(round(xx+u[1]*t))
                if not (0<=px<W_ and 0<=py<H_): break
                if R[py,px]:
                    inR+=1
                    if inR*RES>0.25: break   # (over a room's floor: not a hidden wall)
                if not wall[py,px]: outn+=1
                elif outn>=2: hit=t; break   # (the next wall, once past this one's own end)
            _why(yy,xx,'hit %s inR %d ang %.0f u %.2f,%.2f outn %d t %d'%(hit,inR,angd,u[0],u[1],outn,t))
            # (never across a doorway the drawing tags)
            if hit and any(min(math.hypot(X0+(xx+u[1]*t)*RES-tx_,Z0+(yy+u[0]*t)*RES-tz_) for t in range(0,hit+1,4))<0.6 for _n,tx_,tz_ in TAGS.get((pid,lv),[])):
                _why(yy,xx,'tagged doorway'); hit=None
            if hit:
                for t in range(0,hit+1): cv2.circle(add7,(int(round(xx+u[1]*t)),int(round(yy+u[0]*t))),th,1,-1)
    except ImportError: pass
    wall|=(add7>0)&mine
    _p('after add7',wall,X0,Z0,RES)
    if PROBE is not None: DBGM['pre']=wall.copy(); DBGM['R']=R.copy(); DBGM['og']=og.copy()
    # (where walls meet - an angled partition against a straight one - the drawn junction is closed: gaps under 0.3 m between wall
    #  pieces, never over a room's fill)
    Kj=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(0.3/RES)|1,int(0.3/RES)|1))
    wall=wall|((cv2.morphologyEx(wall.astype(np.uint8),cv2.MORPH_CLOSE,Kj)>0)&~R&mine)
    _p('after junction',wall,X0,Z0,RES)
    if PROBE is not None: DBGM['junction']=wall.copy()
    # a gap of under 0.6 m along a wall line (a window's frame, a mullion, a missing stroke) is no way through: closed with what
    # stands either side (glazing if glazing is beside it)
    WGc=(wall|og|gb).astype(np.uint8); Ks=int(0.6/RES)|1
    def along(WGc,K,extra):
        # (closed along rows and along columns separately, each kept only where the piece closed is a wall's thickness across - at
        #  most 0.45 m: between the risers of a flight of steps the rows close up a slab as long as the steps are wide)
        out_=np.zeros(WGc.shape,bool)
        for ker,ax in ((np.ones((1,K),np.uint8),1),(np.ones((K,1),np.uint8),0)):
            f_=(cv2.morphologyEx(WGc,cv2.MORPH_CLOSE,ker)>0)&~(WGc>0)&extra
            n_,l_,s_,_=cv2.connectedComponentsWithStats(f_.astype(np.uint8),connectivity=8)
            ok_=np.zeros(n_,bool); ok_[1:]=(s_[1:,3] if ax==1 else s_[1:,2])*RES<=0.45
            out_|=f_&ok_[l_]
        return out_
    fill=along(WGc,Ks,mine)
    gl_near=cv2.dilate((og|gb).astype(np.uint8),np.ones((5,5),np.uint8))>0
    og=og|(fill&gl_near); wall=wall|(fill&~gl_near)
    _p('after fill',wall,X0,Z0,RES)
    # (in the outside wall, up to 1.2 m: the frames between windows - a door there is tagged and cut again below)
    Kf=int(1.2/RES)|1; WGc=(wall|og|gb).astype(np.uint8)
    fill2=along(WGc,Kf,mine&nearout)
    og=og|fill2
    _p('after fill2',wall,X0,Z0,RES)
    glass=(og|gb)&mine&~cv2.dilate(wall.astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)
    # the outside wall's openings that are not doorways are glazing: where the inside (rooms, walls, glazing - the drawing's
    # outline closed across its openings) meets the outdoors, every stretch of the wall line that is neither wall nor a tagged door
    body=(R|wall|glass|BAR).astype(np.uint8); Kc=int(2.0/RES)|1
    cl=cv2.morphologyEx(body,cv2.MORPH_CLOSE,np.ones((1,Kc),np.uint8))|cv2.morphologyEx(body,cv2.MORPH_CLOSE,np.ones((Kc,1),np.uint8))
    outside=outdoors(cl)
    edge=(cl>0)&~R&~wall&~glass&(cv2.dilate(outside.astype(np.uint8),np.ones((5,5),np.uint8))>0)
    _p('outside',outside,X0,Z0,RES); _p('out0',out0,X0,Z0,RES); _p('edge',edge,X0,Z0,RES); _p('R',R,X0,Z0,RES)
    for dr in DOORS_FOR.get((pid,lv),[]):
        a=max(0,int((dr[0]-0.2-X0)/RES)); b_=min(W_,int((dr[2]+0.2-X0)/RES)+1); c_=max(0,int((dr[1]-0.2-Z0)/RES)); e=min(H_,int((dr[3]+0.2-Z0)/RES)+1)
        edge[c_:e,a:b_]=False
    # (a stretch of wall line: thin across, long along)
    n2,l2,st2,_=cv2.connectedComponentsWithStats(edge.astype(np.uint8),connectivity=8)
    ok2=np.zeros(n2,bool); ok2[1:]=(np.maximum(st2[1:,2],st2[1:,3])*RES>=0.4)&(np.minimum(st2[1:,2],st2[1:,3])*RES<=0.6)
    # (and a gap in the wall line: wall or glazing at both its ends - the closing-up of steps or ramps drawn at an angle beside the
    #  building leaves strips that end in nothing)
    WGe=(wall|glass)
    for i in np.nonzero(ok2)[0]:
        x,y,w,h,_a=st2[i]
        if w>=h: e1=WGe[y:y+h,max(0,x-4):x].any(); e2=WGe[y:y+h,x+w:x+w+4].any()
        else: e1=WGe[max(0,y-4):y,x:x+w].any(); e2=WGe[y+h:y+h+4,x:x+w].any()
        if not (e1 and e2): ok2[i]=False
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
    # open thresholds: a stretch of a wall line 0.9-1.8 m long between two hatched pieces of it, drawn white with no line down its
    # middle (only the thin head line along its sides, or nothing) - the doorless entrances into toilets and lobbies
    THR=[]; whiteI=(img.min(axis=2)>=228)
    AUTO_THRESH=False   # (off: the hatch finder misses some hatched walls, which this took for openings - the doorless entrances are read off the drawing by eye: corrections_v2.json)
    for horizl,bb in (((True,b0n),(False,b1n)) if AUTO_THRESH else ()):   # (horizl: the wall runs along x)
        cand=(bb&whiteI&~wb&mine).astype(np.uint8)
        n8,c8,s8,_=cv2.connectedComponentsWithStats(cand,connectivity=4)
        for i in range(1,n8):
            x,y,w,h,a_=s8[i]; L_=(w if horizl else h)*RES; T_=(h if horizl else w)*RES
            if not (0.9<=L_<=1.8 and 0.06<=T_<=0.4) or a_<0.6*w*h: continue
            q=int(0.15/RES)
            if horizl: e1=wb[y:y+h,max(0,x-q):x].any(); e2=wb[y:y+h,x+w:min(W_,x+w+q)].any(); sA=lab[max(0,y-8):max(0,y-3),x:x+w]; sB=lab[min(H_,y+h+3):min(H_,y+h+8),x:x+w]
            else: e1=wb[max(0,y-q):y,x:x+w].any(); e2=wb[y+h:min(H_,y+h+q),x:x+w].any(); sA=lab[y:y+h,max(0,x-8):max(0,x-3)]; sB=lab[y:y+h,min(W_,x+w+3):min(W_,x+w+8)]
            if not (e1 and e2): continue
            LA=set(np.unique(sA[sA>0]).tolist()); LB=set(np.unique(sB[sB>0]).tolist())
            if not LA or not LB or LA==LB: continue
            ya,yb,xa,xb=(y-4,y+h+4,x,x+w) if horizl else (y,y+h,x-4,x+w+4)
            wall[max(0,ya):yb,max(0,xa):xb]=False; glass[max(0,ya):yb,max(0,xa):xb]=False
            THR.append([round(X0+max(0,xa)*RES,3),round(Z0+max(0,ya)*RES,3),round(X0+xb*RES,3),round(Z0+yb*RES,3)])
    THRESH[(pid,lv)]=THR
    TD=tag_doors(pid,lv,wall,glass,X0,Z0,RES,mine)
    # (doors read off the drawing by eye where the tag's reading is wrong - corrections_v2.json 'tagdoor' - and the doors left open
    #  in the outside walls drawn in by 'facade' corrections: they replace whatever the tags gave there)
    yv={'-5.4':0.0,'0.0':4.15}.get(lv,99); ovl=lambda b,q: b[0]<q[2] and b[2]>q[0] and b[1]<q[3] and b[3]>q[1]
    OVR=[c for c in json.load(open('/home/claude/plans/corrections_v2.json'))['items'] if c['op']=='tagdoor' and c['part']==pid and abs(c['y']-yv)<0.01]
    TD=[q for q in TD if not any(c['name']==q[4] for c in OVR)]+[list(c['r'])+[c['name'],0] for c in OVR]
    near_=lambda q,f: math.hypot((q[0]+q[2]-f[0]-f[2])/2,(q[1]+q[3]-f[1]-f[3])/2)<1.3
    TD=[q for q in TD if not any(ovl(q,f) or near_(q,f) for f in FDOORS)]+[list(f)+['facade',0] for f in FDOORS]
    for b in TD:
        a=max(0,int((b[0]-X0)/RES)); b_=min(W_,int(math.ceil((b[2]-X0)/RES))); c_=max(0,int((b[1]-Z0)/RES)); e=min(H_,int(math.ceil((b[3]-Z0)/RES)))
        wall[c_:e,a:b_]=False; glass[c_:e,a:b_]=False
    # (a door the tag could only place as a 1 m cut through glazing takes its true width from the leaves drawn there, if any)
    ov=lambda b,q: b[0]<q[2] and b[2]>q[0] and b[1]<q[3] and b[3]>q[1]
    TD=[q for q in TD if not (len(q)>5 and q[5]==1 and any(ov(b,q) for b in LD))]+[list(b[:4])+['leaf',0] for b in LD if any(ov(b,q) and len(q)>5 and q[5]==1 for q in TD)]
    DOORWAYS[(pid,lv)]=[b[:4] for b in TD]+[b for b in LD if not any(ov(b,q) for q in TD) and not any(near_(b,f) for f in FDOORS)]
    _p('final',wall,X0,Z0,RES)
    RESULT[(pid,lv)]={'wall':wall,'glass':glass,'mine':mine,'res':RES,'X0':X0,'Z0':Z0,'ang':float(d['ang'])}
    print('   open thresholds',len(THR),' tagged doors',pid,lv,len(TD),'of',len(TAGS.get((pid,lv),[])),'tags; drawn leaves besides',len(DOORWAYS[(pid,lv)])-len(TD))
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
