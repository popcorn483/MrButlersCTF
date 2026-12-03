import json, math, numpy as np, cv2
import sys; sys.path.insert(0,'/home/claude/plans')
def merge_rects(*a):
    import importlib; m=sys.modules.get('__main__'); return m.merge_rects(*a)
def envelope_nb(OUT, g=0.05):
    # the building is closed: round the outside edge of every storey's floors (all parts' floors together, so the joins between the
    # wings are inside) there is wall, glazing or a door everywhere. Where the reading left a gap in an outside wall - a window line
    # lost in pieces, a facade the wing's ground missed - it is glazed (the drawings' rule: an unhatched stretch of outside wall is a
    # window). Not across a doorway (1 m clear each side), a stair or a lift.
    ALL=OUT['parts']; n=0; LOG=[]
    def tf(P):
        a=P.get('ang',0) or 0; return math.cos(a),math.sin(a)
    for P in ALL:
        if P['kind']!='nb': continue
        ca,sa=tf(P)
        for L in P['levels']:
            FL=[f for f in L['floor']]
            if not FL: continue
            X0=min(f[0] for f in FL)-3; Z0=min(f[1] for f in FL)-3; X1=max(f[2] for f in FL)+3; Z1=max(f[3] for f in FL)+3
            nx=int((X1-X0)/g)+1; nz=int((Z1-Z0)/g)+1
            F=np.zeros((nz,nx),np.uint8); Wm=np.zeros((nz,nx),np.uint8); Dm=np.zeros((nz,nx),np.uint8)
            def put(m,r,ang_c,ang_s):   # a rect of another part (its frame) into this part's frame
                pts=[(x*ang_c+z*ang_s,-x*ang_s+z*ang_c) for x,z in ((r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3]))]
                lp=[(X*ca-Z*sa,X*sa+Z*ca) for X,Z in pts]
                cv2.fillPoly(m,[np.int32([[(x-X0)/g,(z-Z0)/g] for x,z in lp])],1)
            for Q in ALL:
                qc,qs=tf(Q)
                for M in Q['levels']:
                    if abs(M['y']-L['y'])>0.3: continue
                    for f in M['floor']: put(F,f,qc,qs)
                    for w in M['walls']+M['glass']+M.get('hatches',[]): put(Wm,w,qc,qs)
                    for d in M.get('doors',[]): put(Dm,d,qc,qs)
            for st in OUT.get('stairs',[]):
                if not st.get('r'): continue
                if L['y']<min(st['y0'],st['y1'])-0.3 or L['y']>max(st['y0'],st['y1'])+0.3: continue
                Q=[p for p in ALL if p['id']==st['part']][0]; qc,qs=tf(Q); r=st['r']; put(Dm,[r[0]-0.5,r[1]-0.5,r[2]+0.5,r[3]+0.5],qc,qs)
            for t in OUT.get('thresholds',[]):
                if abs(t[1]-L['y'])<0.05:
                    Q=[p for p in ALL if p['id']==t[0]][0]; qc,qs=tf(Q); put(Dm,t[2:6],qc,qs)
            # (the floor pieces are slivers down to a few cm: closed up to one surface first, or the outside reaches in between them)
            F=cv2.morphologyEx(F,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(0.4/g)|1,int(0.4/g)|1)))
            O=np.pad((F==0).astype(np.uint8),1,constant_values=1); hm=np.zeros((O.shape[0]+2,O.shape[1]+2),np.uint8); cv2.floodFill(O,hm,(0,0),2); O=O[1:-1,1:-1]==2
            ring=(F>0)&(cv2.dilate(O.astype(np.uint8),np.ones((3,3),np.uint8))>0)
            cov=cv2.dilate(Wm,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(0.6/g)|1,int(0.6/g)|1)))>0
            nod=cv2.dilate(Dm,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(2.0/g)|1,int(2.0/g)|1)))>0
            gap=ring&~cov&~nod
            if not gap.any(): continue
            nl,lb,stt,_=cv2.connectedComponentsWithStats(gap.astype(np.uint8),connectivity=8)
            keep=np.zeros(nl,bool); keep[1:]=np.maximum(stt[1:,2],stt[1:,3])*g>=0.1; gap=keep[lb]
            # (a glazing line 0.15 m thick, laid inside the floor's edge)
            band=(cv2.dilate(gap.astype(np.uint8),np.ones((3,3),np.uint8))>0)&(F>0)
            rs=merge_rects(band,X0,Z0,g)
            for r in rs: L['glass'].append(list(r)+[1,'env']); n+=1
            for i in range(1,nl):
                if keep[i]:
                    cx=X0+(stt[i,0]+stt[i,2]/2)*g; cz=Z0+(stt[i,1]+stt[i,3]/2)*g; LOG.append((P['id'],L['y'],round(cx*ca+cz*sa,1),round(-cx*sa+cz*ca,1),round(max(stt[i,2],stt[i,3])*g,2)))
    print('outside walls closed (glazing pieces):',n,'gaps',len(LOG)); json.dump(LOG,open('/tmp/env.json','w'))
