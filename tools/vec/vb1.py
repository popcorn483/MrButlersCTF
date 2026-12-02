# Level -01 (B1) exactly as drawn: the vector drawing ERGS-IEA-G-(00)-B1-1400 (Stage 4, NMC LA10/2026/0980/NMC).
# Walls = the closed bands between the drawing's wall cut lines (black, 0.51 pt); rooms = the drawing's room colour fills;
# openings = the gaps in the walls (doors where a door leaf/swing is drawn, glazing where the gap is on the outside face).
import os as _os, sys as _sys; _sys.path.insert(0,_os.path.dirname(_os.path.abspath(__file__)))
import pickle, json, math, re, sys, numpy as np, cv2, pdfplumber
PDF='/home/claude/vec/b1.pdf'
d=pickle.load(open('/home/claude/vecr/b1.pkl','rb')); OX,OY=1685.16,-1192.08
# page pt -> world (registered on the sports hall to the Stage 3 B1 sheet, which shares the Level 00 sheet's frame)
SX,SY=-3.854,105.546; K=0.0508*100/72
def W(X,Y): return ((X+SX)*K-133.99,(Y+SY)*K-167.96)
REGION=(650,120,2350,1650)   # page pt: the plan (not the key plan, legend, schedule or the old buildings)
RES=0.0254/1.5   # m/px, as the other storeys
FR={'nb0':0.0,'nb1':-0.3141592653589793}
def toL(ang,wx,wz): ca,sa=math.cos(ang),math.sin(ang); return (wx*ca-wz*sa, wx*sa+wz*ca)
blk=lambda c: isinstance(c,tuple) and len(c)==3 and max(c)<0.01
def inreg(o): return o['x0']+OX>=REGION[0] and o['x1']+OX<=REGION[2] and o['top']+OY>=REGION[1] and o['bottom']+OY<=REGION[3]
THICK=[o for k in ('line','curve','rect') for o in d[k] if o['stroke'] and blk(o['stroking_color']) and o['linewidth']>0.4 and inreg(o)]
FILLS=[o for k in ('curve','rect') for o in d[k] if o['fill'] and not o['stroke'] and inreg(o) and o['non_stroking_color'] not in ((1.0,1.0,1.0),) and isinstance(o['non_stroking_color'],tuple) and len(o['non_stroking_color'])==3]
THIN=[o for k in ('line','curve') for o in d[k] if o['stroke'] and blk(o['stroking_color']) and o['linewidth']<0.4 and inreg(o)]
print('thick',len(THICK),'fills',len(FILLS),'thin',len(THIN))
def wpts(o): return [W(x+OX,y+OY) for x,y in o['pts']]

def thick_of(pts):
    P=np.array(pts); a=0.5*abs(np.dot(P[:,0],np.roll(P[:,1],1))-np.dot(P[:,1],np.roll(P[:,0],1))); per=np.sum(np.hypot(*(P-np.roll(P,1,0)).T))
    return a, (2*a/per if per>0 else 0)
MAT=(0.89412,0.95294,0.8549)   # wall build-up fill (pale green), not a room
ROOMF=[]; DOORF=[]
for o in FILLS:
    a,t=thick_of(wpts(o))
    if t>=0.3 and a>=0.5: ROOMF.append(o)
    elif o['non_stroking_color'] not in (MAT,(0.75294,0.75294,0.75294),(0.50197,0.50197,0.50197),(0.93333,0.90588,0.87451),(0.87843,0.86667,0.84706),(0.96078,0.96078,0.96078)) and a>0.05: DOORF.append(o)
print('room fills',len(ROOMF),'door-opening fills',len(DOORF))
def canvas(ang,ext):
    X0=math.floor((ext[0]-2)/(3*RES))*3*RES; Z0=math.floor((ext[1]-2)/(3*RES))*3*RES
    Wp=int((ext[2]+2-X0)/RES)//3*3+3; Hp=int((ext[3]+2-Z0)/RES)//3*3+3
    return X0,Z0,Wp,Hp
def raster(objs,ang,X0,Z0,Wp,Hp,mode):
    m=np.zeros((Hp,Wp),np.uint8)
    for o in objs:
        pts=np.int32([[ (lx-X0)/RES,(lz-Z0)/RES ] for lx,lz in (toL(ang,*p) for p in wpts(o))])
        if mode=='fill': cv2.fillPoly(m,[pts],1)
        else: cv2.polylines(m,[pts],bool(o.get('fill')) and len(pts)>2,1,1,cv2.LINE_8)
    return m
LMAX=0.75   # m: a wall is a band between two cut lines, no wider than this, with no room in between (doors and windows are wider gaps)
def last_idx(mask,axis):
    n=mask.shape[axis]; idx=np.arange(n).reshape((-1,1) if axis==0 else (1,-1))
    a=np.where(mask,idx,-10**6); return np.maximum.accumulate(a,axis=axis)
def bands(T,R,axis):
    L_T=last_idx(T>0,axis); L_R=last_idx(R>0,axis)
    Tf=np.flip(T>0,axis); Rf=np.flip(R>0,axis); n=T.shape[axis]
    R_T=n-1-np.flip(last_idx(Tf,axis),axis); R_R=n-1-np.flip(last_idx(Rf,axis),axis)
    ok=(L_T>=L_R)&(R_T<=R_R)&((R_T-L_T)*RES<=LMAX)
    return ok
def walls_for(ang,ext):
    X0,Z0,Wp,Hp=canvas(ang,ext)
    T=raster(THICK,ang,X0,Z0,Wp,Hp,'line'); R=raster(ROOMF,ang,X0,Z0,Wp,Hp,'fill'); D=raster(DOORF,ang,X0,Z0,Wp,Hp,'fill')
    w=(bands(T,R,1)|bands(T,R,0))&(R==0)
    w|=(T>0)&(cv2.dilate(w.astype(np.uint8),np.ones((3,3),np.uint8))>0)&(R==0)
    return dict(X0=X0,Z0=Z0,Wp=Wp,Hp=Hp,T=T,R=R,D=D,wall=w,big=[])
ARCS=[o for o in d['curve'] if o['stroke'] and blk(o['stroking_color']) and o['linewidth']<0.4 and inreg(o) and len(o['pts'])>=4]
def orient(o):   # which wing a room belongs to: its edges run at 0 or -18 degrees
    P=np.array(wpts(o)); e=np.roll(P,-1,0)-P; L=np.hypot(e[:,0],e[:,1]); a=np.degrees(np.arctan2(e[:,1],e[:,0]))%90
    s0=L[(a<3)|(a>87)].sum(); s1=L[(np.abs(a-18)<3)|(np.abs(a-108%90)<3)].sum()
    return 'nb1' if s1>s0 else 'nb0'
def build():
    ext=(-90,-150,35,-40)
    res={}
    for pid,ang in FR.items():
        # extent in this frame
        cs=[toL(ang,x,z) for x in (ext[0],ext[2]) for z in (ext[1],ext[3])]
        e=(min(c[0] for c in cs),min(c[1] for c in cs),max(c[0] for c in cs),max(c[1] for c in cs))
        r=walls_for(ang,e); X0,Z0,Wp,Hp=r['X0'],r['Z0'],r['Wp'],r['Hp']
        own=raster([o for o in ROOMF if orient(o)==pid],ang,X0,Z0,Wp,Hp,'fill'); oth=raster([o for o in ROOMF if orient(o)!=pid],ang,X0,Z0,Wp,Hp,'fill')
        d_own=cv2.distanceTransform(1-own,cv2.DIST_L2,5); d_oth=cv2.distanceTransform(1-oth,cv2.DIST_L2,5)
        mine=(d_own<=1.5/RES)&(d_own<=d_oth)
        A=raster(ARCS,ang,X0,Z0,Wp,Hp,'line')
        R=r['R']; wall=r['wall']
        # openings: inside the building's outline, neither wall nor room
        body=(wall|(R>0)).astype(np.uint8)
        clo=cv2.morphologyEx(body,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_RECT,(int(3.0/RES)|1,1)))|cv2.morphologyEx(body,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_RECT,(1,int(3.0/RES)|1)))
        gap=(clo>0)&~wall&(R==0)
        n,lab,st,_=cv2.connectedComponentsWithStats(gap.astype(np.uint8),connectivity=4)
        # outside = not inside the filled outline
        ff=(clo>0).astype(np.uint8).copy(); hm=np.zeros((Hp+2,Wp+2),np.uint8); cv2.floodFill(ff,hm,(0,0),2); outside=(ff==2)
        outn=cv2.dilate(outside.astype(np.uint8),np.ones((5,5),np.uint8))>0
        touch_out=np.bincount(lab.ravel(),weights=outn.ravel().astype(float),minlength=n)>0
        has_arc=np.bincount(lab.ravel(),weights=cv2.dilate(A,np.ones((7,7),np.uint8)).ravel().astype(float),minlength=n)>0
        thinw=np.minimum(st[:,2],st[:,3])*RES
        isglass=touch_out&~has_arc&(thinw<0.8)&(st[:,4]*RES*RES<40)
        isglass[0]=False
        glass=isglass[lab]&gap
        res[pid]=dict(r,mine=mine,glass=glass,outside=outside,gap=gap,ang=ang)
        print(pid,'wall px',int(wall.sum()),'glass comps',int(isglass.sum()),'ext doors',int((touch_out&has_arc).sum()))
    return res
def page_img():
    import subprocess, os
    p='/home/claude/vecr/b1v300.png'
    if not os.path.exists(p): subprocess.run(['pdftoppm','-r','300','-png','-singlefile',PDF,p[:-4]],check=True)
    return cv2.imread(p)
def local_img(im,ang,X0,Z0,Wp,Hp):
    ca,sa=math.cos(ang),math.sin(ang)
    def S(lx,lz):
        wx=lx*ca+lz*sa; wz=-lx*sa+lz*ca
        return (((wx+133.99)/K-SX)/0.24,((wz+167.96)/K-SY)/0.24)
    s00=np.array(S(X0,Z0)); su=np.array(S(X0+RES,Z0))-s00; sv=np.array(S(X0,Z0+RES))-s00
    M=np.array([[su[0],sv[0],s00[0]],[su[1],sv[1],s00[1]]])
    return cv2.warpAffine(im,M,(Wp,Hp),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderValue=(255,255,255))
def write(res):
    im=page_img(); doors=[]
    for pid,r in res.items():
        X0,Z0=r['X0'],r['Z0']; mine=r['mine']; R=r['R']>0
        np.savez_compressed('/home/claude/plans/out/%s_-10.8.npz'%pid,wall=r['wall']&mine,glass=r['glass']&mine,colm=R&mine,mine=mine,X0=X0,Z0=Z0,res=RES,ang=r['ang'])
        c=local_img(im,r['ang'],X0,Z0,r['Wp'],r['Hp'])
        cv2.imwrite('/home/claude/plans/out/%s_-10.8.jpg'%pid,c,[cv2.IMWRITE_JPEG_QUALITY,90])
        # doorways: the gaps through walls between two spaces (or a space and outdoors) that are not glazing
        g=(r['gap']&~r['glass']&mine).astype(np.uint8)
        n,lab,st,_=cv2.connectedComponentsWithStats(g,connectivity=4)
        Rd=cv2.dilate(R.astype(np.uint8),np.ones((5,5),np.uint8))>0
        for i in range(1,n):
            x,y,w,h,a=st[i]; lw=max(w,h)*RES; tw=min(w,h)*RES
            if a*RES*RES<0.15 or lw<0.6 or lw>6.0 or tw>0.8: continue
            sub=(lab[y:y+h,x:x+w]==i)
            box=[round(X0+x*RES,3),round(Z0+y*RES,3),round(X0+(x+w)*RES,3),round(Z0+(y+h)*RES,3)]
            # both long sides must meet a room or the outdoors
            if w>=h: s1=Rd[max(0,y-3),x:x+w].any() or r['outside'][max(0,y-3),x:x+w].any(); s2=Rd[min(r['Hp']-1,y+h+2),x:x+w].any() or r['outside'][min(r['Hp']-1,y+h+2),x:x+w].any()
            else: s1=Rd[y:y+h,max(0,x-3)].any() or r['outside'][y:y+h,max(0,x-3)].any(); s2=Rd[y:y+h,min(r['Wp']-1,x+w+2)].any() or r['outside'][y:y+h,min(r['Wp']-1,x+w+2)].any()
            if not (s1 and s2): continue
            doors.append({'tag':'B1-%s-%d'%(pid,i),'part':pid,'level':-1,'y':-4.15,'box':box,'along':'x' if w>=h else 'z','w':round(lw,2),'gap':True,'src':'vector B1-1400'})
    json.dump(doors,open('/home/claude/plans/vec/b1_doors.json','w'))
    print('B1 doorways',len(doors))
    import vlabels
    T=vlabels.tags(PDF,OX,OY,REGION)
    lab=[]; rooms=[]
    for t in T:
        nm=' '.join(w for w in t['name'].split() if not re.search(r'[\d_]',w) and len(w)>1 and w not in ('Area',)).strip()
        nm=re.sub(r'^(Shower Area)( Shower)?$',r'\1',nm); nm={'Shower':'Shower Area','Area Shower':'Shower Area'}.get(nm,nm); nm=nm.replace('Ref. Room Female','Ref. Room')
        x,z=W(t['X'],t['Y']); lab.append([round(x,2),round(z,2),-4.15,t['code'],nm,t['area']])
        # the room's own colour fill (its outline as drawn): its extent, for the rooms list
        box=None
        from matplotlib.path import Path as _P
        for o in sorted(ROOMF,key=lambda o:thick_of(wpts(o))[0]):
            pts=wpts(o)
            if _P(pts).contains_point((x,z)): P_=np.array(pts); box=[round(v,2) for v in (P_[:,0].min(),P_[:,1].min(),P_[:,0].max(),P_[:,1].max())]; break
        rooms.append([round(x,2),round(z,2),-4.15,nm,box,t['area']])
    json.dump(lab,open('/home/claude/plans/vec/b1_labels.json','w'),indent=0); json.dump(rooms,open('/home/claude/plans/vec/b1_rooms.json','w'))
    print('labels',len(lab))

if __name__=='__main__':
    res=build(); write(res)
    for pid,r in res.items():
        im=np.full((r['Hp'],r['Wp'],3),255,np.uint8); im[r['R']>0]=(240,220,200); im[r['gap']]=(180,255,180); im[r['wall']]=(40,40,40); im[r['glass']]=(255,200,0)
        im[~r['mine']]=(im[~r['mine']]*0.5+128).astype(np.uint8)
        cv2.imwrite('/home/claude/vecr/vb1_%s.png'%pid,cv2.resize(im,None,fx=0.12,fy=0.12,interpolation=cv2.INTER_AREA))
