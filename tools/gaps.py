# find openings in the outer walls: floor edges onto the outside with no wall, glass or door (diagnostic + fix)
import json, math, numpy as np, cv2
from postfix import raster, merge_cells, GL, MISSED
def court_boxes():
    s=open('/home/claude/mrbutlersctf/replica/data/court.js').read(); i=s.index('BC.COURT = ')+11; C,_=json.JSONDecoder().raw_decode(s[i:]); return C['boxes']
def find(OUT, fix=False, parts=('nb0','nb1','ph','sh')):
    res=[]; CB=court_boxes(); added={}
    for P in OUT['parts']:
        if P['id'] not in parts: continue
        a=P.get('ang',0); ca,sa=math.cos(a),math.sin(a)
        for li,L in enumerate(P['levels']):
            R_=L['floor']+L['walls']
            if not R_: continue
            X0=min(r[0] for r in R_)-2; Z0=min(r[1] for r in R_)-2; X1=max(r[2] for r in R_)+2; Z1=max(r[3] for r in R_)+2
            NX=int((X1-X0)/GL)+1; NZ=int((Z1-Z0)/GL)+1
            Fm=raster(L['floor'],X0,Z0,NX,NZ)
            Wm=raster(L['walls']+L['glass'],X0,Z0,NX,NZ); Dm=raster(L.get('doors',[]),X0,Z0,NX,NZ)
            Sm=np.zeros_like(Fm); Fo=np.zeros_like(Fm); So=np.zeros_like(Fm)
            PARTS={q['id']:q for q in OUT['parts']}
            for st in OUT.get('stairs',[]):
                if st['part']!=P['id']:   # (another wing's stairs at this level count as inside too)
                    if abs(st['y0']-L['y'])>0.5 and abs(st['y1']-L['y'])>0.5: continue
                    Q=PARTS[st['part']]; b_=Q.get('ang',0); cb,sb=math.cos(b_),math.sin(b_)
                    tf2=lambda x,z,cb=cb,sb=sb: ((x*cb+z*sb)*ca-(-x*sb+z*cb)*sa, (x*cb+z*sb)*sa+(-x*sb+z*cb)*ca)
                    r=st.get('cut') if st['type']=='ucurve' else st['r']; so=cv2.dilate(raster([r],X0,Z0,NX,NZ,tf2),np.ones((7,7),np.uint8)); Sm|=so; So|=so; continue
                if abs(st['y0']-L['y'])>0.5 and abs(st['y1']-L['y'])>0.5: continue
                r=st.get('cut') if st['type']=='ucurve' else st['r']
                Sm|=raster([r],X0,Z0,NX,NZ)
            for Q in OUT['parts']:
                if Q is P: continue
                b=Q.get('ang',0); cb,sb=math.cos(b),math.sin(b)
                tf=lambda x,z,cb=cb,sb=sb: ((x*cb+z*sb)*ca-(-x*sb+z*cb)*sa, (x*cb+z*sb)*sa+(-x*sb+z*cb)*ca)
                for M in Q['levels']:   # (grown 0.15 m: the other wing's floors, turned into this frame, leave hairline seams)
                    if abs(M['y']-L['y'])<0.45: fo=cv2.dilate(raster(M['floor'],X0,Z0,NX,NZ,tf),np.ones((7,7),np.uint8)); Fm|=fo; Fo|=fo; Wm|=raster(M['walls']+M['glass'],X0,Z0,NX,NZ,tf)
            # what else closes the outside: the entrance court's own walls, screens and glass (data/court.js), and the drawings'
            # exterior door tags that have no traced opening (2.4 m left open round each, as the seal pass leaves them)
            wl=lambda X,Z: (X*ca-Z*sa, X*sa+Z*ca)
            for b_ in CB:
                if b_[4] < L['y']+1.0 and b_[5] > L['y']+1.0: Wm|=raster([b_[:4]],X0,Z0,NX,NZ,wl)
            # (the drawings' exterior door tags with no traced opening are not kept open: an opening with no door in it is a hole)
            inside=(Fm|Sm)>0
            nf,lab=cv2.connectedComponents((~inside).astype(np.uint8),connectivity=4)
            border=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]]))
            OT=np.isin(lab,border[border>0])
            # (only real outside counts - open ground at least a metre across; the hairline seams between floors and wings are not)
            k1=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(21,21)); OT=cv2.morphologyEx(OT.astype(np.uint8),cv2.MORPH_OPEN,k1)>0
            edge=inside&(cv2.dilate(OT.astype(np.uint8),np.ones((3,3),np.uint8))>0)
            cov=cv2.dilate(Wm,np.ones((9,9),np.uint8))|cv2.dilate(Dm,np.ones((7,7),np.uint8))|cv2.dilate(Sm,np.ones((13,13),np.uint8))
            gap=edge&(cov==0)
            n,gl,st_,_=cv2.connectedComponentsWithStats(gap.astype(np.uint8),connectivity=8)
            own=raster(L['floor'],X0,Z0,NX,NZ)>0
            for k in range(1,n):
                w_,h_=st_[k,cv2.CC_STAT_WIDTH],st_[k,cv2.CC_STAT_HEIGHT]; ln=max(w_,h_)*GL
                if ln<0.3: continue
                ys,xs=np.where(gl==k); cx=X0+(xs.mean()+0.5)*GL; cz=Z0+(ys.mean()+0.5)*GL
                res.append((P['id'],L['y'],round(float(cx*ca+cz*sa),2),round(float(-cx*sa+cz*ca),2),round(float(ln),2)))
                if not fix: continue
                # close it: a wall 0.2 m thick on the floor's edge (this storey's own floor), its finish facing the outside; an
                # opening 2.5 m or more gets a window in its middle (all but 0.5 m at each end)
                band=(gl==k)
                band=(cv2.dilate(band.astype(np.uint8),np.ones((5,5),np.uint8))>0)&own&~OT
                if not band.any(): continue
                # a doorway-sized opening (0.75-2 m) that leads somewhere - out onto the ground from a ground-level storey, or into
                # another wing - is a doorway with no door: it gets a door (a tag, so the fit-out hangs a leaf) instead of a wall
                ys3,xs3=np.where(gl==k); bx0=X0+xs3.min()*GL; bz0=Z0+ys3.min()*GL; bx1=X0+(xs3.max()+1)*GL; bz1=Z0+(ys3.max()+1)*GL
                if (bx1-bx0)>=(bz1-bz0): m_=(bz0+bz1)/2; bz0,bz1=m_-0.1,m_+0.1   # (the door on the opening's own line, 0.2 m deep)
                else: m_=(bx0+bx1)/2; bx0,bx1=m_-0.1,m_+0.1
                beyond=cv2.dilate((gl==k).astype(np.uint8),np.ones((31,31),np.uint8))>0
                other=(Fo|So)>0
                ground=L['y']<0.1 or (P['id']=='ph' and L['y']<3)
                if 0.75<=ln<=2.0 and (ground or (beyond&other&~own).any()):
                    L.setdefault('doors',[]).append([round(bx0,3),round(bz0,3),round(bx1,3),round(bz1,3)]); added[(P['id'],L['y'],'door')]=added.get((P['id'],L['y'],'door'),0)+1; continue
                horiz=w_>=h_; ys2,xs2=np.where(band)
                if ln>=2.5:
                    lo,hi=((xs2.min(),xs2.max()) if horiz else (ys2.min(),ys2.max())); m=int(0.5/GL)
                    mid=np.zeros_like(band); 
                    if horiz: mid[:,lo+m:hi-m+1]=True
                    else: mid[lo+m:hi-m+1,:]=True
                    glass=band&mid; wall=band&~mid
                else: glass=np.zeros_like(band); wall=band
                def side(r):
                    def ot(x,z):
                        i=int((x-X0)/GL); j=int((z-Z0)/GL); return 0<=i<NX and 0<=j<NZ and OT[j,i]
                    mx,mz=(r[0]+r[2])/2,(r[1]+r[3])/2
                    if ot(mx,r[3]+0.12): return 4
                    if ot(mx,r[1]-0.12): return 3
                    if ot(r[2]+0.12,mz): return 2
                    if ot(r[0]-0.12,mz): return 1
                    return 0
                for r in merge_cells(wall,X0,Z0):
                    L['walls'].append(r[:4]+[side(r),'gapfill']); added[(P['id'],L['y'])]=added.get((P['id'],L['y']),0)+1
                for r in merge_cells(glass,X0,Z0):
                    L['glass'].append(r[:4]+[1,'gapfill']); added[(P['id'],L['y'])]=added.get((P['id'],L['y']),0)+1
    if fix: print('outer-wall openings closed (pieces):',added)
    return res
if __name__=='__main__':
    s=open('/home/claude/mrbutlersctf/replica/data/school.js').read(); i=s.index('BC.SCHOOL = ')+12; OUT,_=json.JSONDecoder().raw_decode(s[i:])
    R=find(OUT)
    for r in sorted(R,key=lambda r:-r[4]): print(r)
    print(len(R))
