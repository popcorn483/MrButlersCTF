# Interior walls traced from the architects' Level 00 / Level 01 drawings (200 dpi renders): every wall is drawn as two thin black
# lines 0.12-0.4 m apart with a white or hatched fill; doors are breaks in them. Output: per part, per level, wall rects in the
# part's own frame, plus the door gaps between collinear wall pieces.
import json, math, numpy as np, cv2
from scipy import ndimage as ndi
from wallx import wall_masks
RES=0.0254
IMG={-5.4:cv2.imread('L00_200-1.png',cv2.IMREAD_GRAYSCALE), 0.0:cv2.imread('L01_200-1.png',cv2.IMREAD_GRAYSCALE)}
OFF={-5.4:(0,0), 0.0:(384,206)}   # L01 sheet px + OFF = L00 sheet px
P=json.load(open('fp.json')); OUT={}
import pdfplumber, re
EDT={}
for y,f in ((-5.4,'L00.pdf'),(0.0,'L01.pdf')):   # outside-door tags (EDxx-nnnn), sheet px at 200 dpi
    with pdfplumber.open(f) as pdf:
        EDT[y]=[((w['x0']+w['x1'])/2*200/72,(w['top']+w['bottom'])/2*200/72,w['text']) for w in pdf.pages[0].extract_words() if re.match(r'^ED\d{2}-\d{3,4}',w['text'])]
LAB={-5.4:np.load('L00_lab.npy'), 0.0:np.load('L01_lab.npy')}   # room regions grown from each room tag (100 dpi, sheet px)
for p in P:
    a=p['frame'][2]; ca,sa=math.cos(a),math.sin(a); OUT[p['id']]={}
    for L in p['levels']:
        y=L['y']; R=[r for r in L['rects']]
        X0=min(r[0] for r in R)-1.5; Z0=min(r[1] for r in R)-1.5; X1=max(r[2] for r in R)+1.5; Z1=max(r[3] for r in R)+1.5
        W=int((X1-X0)/RES); H=int((Z1-Z0)/RES)
        # dst (u,v) -> local (X0+u*RES, Z0+v*RES) -> world -> sheet px
        ox,oy=OFF[y]
        def src(lx,lz):
            wx=lx*ca+lz*sa; wz=-lx*sa+lz*ca
            return ((wx+133.99)/RES-ox, (wz+167.96)/RES-oy)
        s00=np.array(src(X0,Z0)); su=np.array(src(X0+RES,Z0))-s00; sv=np.array(src(X0,Z0+RES))-s00
        M=np.array([[su[0],sv[0],s00[0]],[su[1],sv[1],s00[1]]],np.float64)
        g=cv2.warpAffine(IMG[y],M,(W,H),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderValue=255)
        V,Hm=wall_masks(g)
        F=np.zeros((H,W),np.uint8); ST=np.zeros((H,W),np.uint8)
        for r in R:
            u0,v0,u1,v1=[int(round(q)) for q in ((r[0]-X0)/RES,(r[1]-Z0)/RES,(r[2]-X0)/RES,(r[3]-Z0)/RES)]
            F[v0:v1,u0:u1]=1
            if r[4] in ('stair','void'): ST[v0+12:v1-12,u0+12:u1-12]=1
        inner=cv2.erode(cv2.morphologyEx(F,cv2.MORPH_CLOSE,np.ones((41,41),np.uint8)),np.ones((31,31),np.uint8))   # 0.4 m in from the outside wall
        LB=LAB[y]
        def labAt(lx,lz):
            sx,sy=src(lx,lz); i,j=int(sx/2),int(sy/2)
            v=int(LB[j,i]) if 0<=j<LB.shape[0] and 0<=i<LB.shape[1] else 0; return v if v>0 else -1
        def divides(c,t0,t1,th,vert):   # a wall has different spaces either side of it; a table has the same room both sides
            yes=0; n=0
            for f in (0.2,0.5,0.8):
                t=t0+(t1-t0)*f; o=th/2+0.35
                a_=labAt(c-o,t) if vert else labAt(t,c-o); b_=labAt(c+o,t) if vert else labAt(t,c+o)
                n+=1; yes+= (a_!=b_) or a_<0 or b_<0
            return yes*2>n
        walls=[]
        for mask,vert in ((V,True),(Hm,False)):
            lab,n=ndi.label(mask)
            for sl in ndi.find_objects(lab):
                v0,v1,u0,u1=sl[0].start,sl[0].stop,sl[1].start,sl[1].stop
                cu=(u0+u1)//2; cv_=(v0+v1)//2
                if not inner[min(cv_,H-1),min(cu,W-1)] or ST[min(cv_,H-1),min(cu,W-1)]: continue
                # thickness from the median band width, centred on the band
                if vert:
                    th=min(max((u1-u0)*RES,0.12),0.35); c=X0+(u0+u1)/2*RES
                    if divides(c,Z0+v0*RES,Z0+v1*RES,th,True): walls.append([c-th/2,Z0+v0*RES,c+th/2,Z0+v1*RES])
                else:
                    th=min(max((v1-v0)*RES,0.12),0.35); c=Z0+(v0+v1)/2*RES
                    if divides(c,X0+u0*RES,X0+u1*RES,th,False): walls.append([X0+u0*RES,c-th/2,X0+u1*RES,c+th/2])
        walls=[[round(q*20)/20 for q in w] for w in walls if max(w[2]-w[0],w[3]-w[1])>=0.6]
        # outside doors: gaps 0.8-3.2 m between collinear pieces of the outside wall (the band just inside the outline) that are empty
        # on the drawing (a window has its glazing lines drawn across the gap; a doorway is clear)
        ring=(cv2.dilate(F,np.ones((25,25),np.uint8))>0)&~(inner>0)
        ext=[]
        for mask,vert in ((V,True),(Hm,False)):
            lab2,n2=ndi.label(mask)
            for sl in ndi.find_objects(lab2):
                v0,v1,u0,u1=sl[0].start,sl[0].stop,sl[1].start,sl[1].stop
                if not ring[min((v0+v1)//2,H-1),min((u0+u1)//2,W-1)]: continue
                ext.append((vert,u0,v0,u1,v1))
        xdoors=[]
        for i,(vt,u0,v0,u1,v1) in enumerate(ext):
            for (vt2,a0,b0,a1,b1) in ext:
                if vt2!=vt: continue
                if vt:
                    if abs((u0+u1)/2-(a0+a1)/2)>8: continue
                    gpx=b0-v1
                    if not (32<=gpx<=126): continue
                    cu=int((u0+u1+a0+a1)/4); band=g[v1+3:b0-3,max(0,cu-5):cu+6]
                else:
                    if abs((v0+v1)/2-(b0+b1)/2)>8: continue
                    gpx=a0-u1
                    if not (32<=gpx<=126): continue
                    cv_=int((v0+v1+b0+b1)/4); band=g[max(0,cv_-5):cv_+6,u1+3:a0-3]
                if band.size==0 or (band<140).mean()>0.03: continue   # glazing drawn across: a window
                if vt: xdoors.append([round(X0+(u0+u1)/2*RES,2),round(Z0+(v1+b0)/2*RES,2),round(gpx*RES,2)])
                else:  xdoors.append([round(X0+(u1+a0)/2*RES,2),round(Z0+(v0+v1)/2*RES,2),round(gpx*RES,2)])
        # door gaps: collinear pieces (same orientation, same centre line) with a 0.7-2.6 m break between them
        gaps=[]
        for i,w in enumerate(walls):
            vi=(w[3]-w[1])>(w[2]-w[0])
            for q in walls:
                if q is w or ((q[3]-q[1])>(q[2]-q[0]))!=vi: continue
                if vi:
                    if abs((w[0]+w[2])/2-(q[0]+q[2])/2)>0.25: continue
                    d=q[1]-w[3]
                    if 0.7<=d<=2.6: gaps.append([round((w[0]+w[2])/2,2),round((w[3]+q[1])/2,2),round(d,2),1])
                else:
                    if abs((w[1]+w[3])/2-(q[1]+q[3])/2)>0.25: continue
                    d=q[0]-w[2]
                    if 0.7<=d<=2.6: gaps.append([round((w[2]+q[0])/2,2),round((w[1]+w[3])/2,2),round(d,2),0])
        # outside doors from the drawing's door tags: at the nearest point of this wing's outline (within 2.5 m of the tag)
        Fb=(F>0)&~(cv2.erode(F,np.ones((3,3),np.uint8))>0); bv,bu=np.nonzero(Fb)
        for (sx,sy,txt) in EDT[y]:
            wx=(sx+ox)*RES-133.99; wz=(sy+oy)*RES-167.96; lx=wx*ca-wz*sa; lz=wx*sa+wz*ca
            tu=(lx-X0)/RES; tv=(lz-Z0)/RES
            if len(bu)==0: continue
            d2=(bu-tu)**2+(bv-tv)**2; k=int(np.argmin(d2))
            if d2[k]*RES*RES>2.5**2: continue
            u,v=bu[k],bv[k]; win=Fb[max(0,v-12):v+13,max(0,u-12):u+13]; vv,uu=np.nonzero(win)
            vert=(np.ptp(vv) if len(vv) else 0)>(np.ptp(uu) if len(uu) else 0)
            xdoors.append([round(X0+u*RES,2),round(Z0+v*RES,2),1.6,txt])
        OUT[p['id']][str(y)]={'walls':walls,'gaps':gaps,'xdoors':[d[:3] for d in xdoors]}
        print('   outside doors', [d[3] for d in xdoors if len(d)>3])
        print(p['id'],y,len(walls),'walls',len(gaps),'gaps',len(xdoors),'outside doors', flush=True)
        dbg=cv2.cvtColor(g,cv2.COLOR_GRAY2BGR)
        for w in walls: cv2.rectangle(dbg,(int((w[0]-X0)/RES),int((w[1]-Z0)/RES)),(int((w[2]-X0)/RES),int((w[3]-Z0)/RES)),(0,0,255),-1)
        cv2.imwrite(f'wdbg_{p["id"]}_{y}.png',cv2.resize(dbg,(W//3,H//3),interpolation=cv2.INTER_AREA))
json.dump(OUT,open('walls.json','w'))
