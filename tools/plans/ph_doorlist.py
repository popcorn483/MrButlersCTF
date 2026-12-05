# builds the Portora House doors/walls/glass edits from the reviewed gaps and swings -> /tmp/wa/ph_edits.json
import json, math, numpy as np
P='/home/claude/mrbutlersctf/replica/data/school.js'
s=open(P).read(); i=s.index('BC.SCHOOL = ')+12; j=s.rindex('; })'); S=json.loads(s[i:j])
PH=[p for p in S['parts'] if p['id']=='ph'][0]
SW=json.load(open('/tmp/wa/ph_swings.json')); GP=json.load(open('/tmp/wa/ph_gaps.json'))
DEC={  # reviewed against the sheets, gap by gap
 '0.0': {'door':[0,4,5,6,7,9,10,11,12,13,15,18,22,23,24,26,27,28], 'wall':[8,17,25], 'glass':[]},
 '2.81':{'door':[1,5,7,8,9,10,11,12,14,26,27,29,32,33,34], 'wall':[4], 'glass':[]},
 '7.58':{'door':[0,2,6,7,8,11,12,13,16,17,18,22,35,36,37,38,39,40,41,42,43,44,45], 'wall':[27], 'glass':[21,26,30]},
}
SWONLY={'0.0':[0,4,6,8,11,12,15,19,20,21,22,23,25], '2.81':[2,3,5,14,15], '7.58':[2,3,11,14,17,22,28]}
KEEP_OLD={  # existing door rects that are right (the rest were slivers read from swing arcs, or doors in solid wall)
 '0.0': [[-14.952,-28.153,-14.002,-27.053],[-8.602,-17.803,-7.602,-16.703],[15.248,-23.703,16.348,-22.003],[-5.777,-21.303,-5.577,-20.503]],
 '2.81':[[-17.05,-20.3,-15.6,-19.2],[-17.274,-29.931,-17.121,-28.458],[11.886,-23.073,13.257,-22.666],[-17.629,-22.311,-17.121,-20.838],[11.124,-11.084,11.632,-10.17],
         [-10.226,-21.652,-9.426,-20.552],[-8.876,-21.652,-8.076,-20.552],[-14.826,-28.202,-13.876,-27.102],[-4.576,-21.202,-3.076,-21.002],[13.5,-25.6,14.05,-24.3],
         [-29.77,-9.966,-28.551,-9.56],[-6.95,-20.1,-6.0,-19.77]],
 '7.58':[[-17.05,-20.4,-15.67,-19.3],[-17.68,-29.423,-17.172,-28.0],[-17.68,-27.238,-17.172,-25.765],[-17.68,-24.749,-17.324,-23.428],[13.613,-24.698,13.816,-23.428],
         [12.444,-23.124,13.562,-22.92],[-17.68,-22.311,-17.172,-21.295],[-33.424,-14.552,-32.324,-13.602],[-7.9,-17.5,-7.2,-17.3]],
}
G=0.02
def raster(L):
    rects=[w[:4] for w in L['walls']]+[g[:4] for g in L['glass']]
    bx0=min(r[0] for r in rects)-2; bz0=min(r[1] for r in rects)-2; bx1=max(r[2] for r in rects)+2; bz1=max(r[3] for r in rects)+2
    NX,NZ=int((bx1-bx0)/G)+1,int((bz1-bz0)/G)+1; B=np.zeros((NZ,NX),np.uint8)
    for r in rects: B[int(round((r[1]-bz0)/G)):int(round((r[3]-bz0)/G))+1,int(round((r[0]-bx0)/G)):int(round((r[2]-bx0)/G))+1]=1
    def wall(x,z):
        u,v=int((x-bx0)/G),int((z-bz0)/G); return 0<=v<NZ and 0<=u<NX and B[v,u]>0
    return wall
OUT={}
for y in ('0.0','2.81','7.58'):
    L=[M for M in PH['levels'] if abs(M['y']-float(y))<0.01][0]; wall=raster(L)
    doors=[]; walls=[]; glass=[]
    def face_rect(along0, along1, face, sg, horiz, T):   # a door rect flush with the swing-side face, T deep into the wall
        T=max(0.12,min(0.6,T))
        a0,a1=min(along0,along1),max(along0,along1)
        c0,c1=(face-T,face) if sg>0 else (face,face+T)   # sg: +1 the swing is on the + side, so the wall lies on the - side
        return [a0,c0,a1,c1] if horiz else [c0,a0,c1,a1]
    used=set()
    for k in DEC[y]['door']:
        g=GP[y][k]; r=g['r']; horiz=g['horiz']
        # the matching swing (if any) - to hang the door flush with the face it swings from
        best=None
        for si,o in enumerate(SW[y]):
            if (abs(o['shut'][0])>0.5)!=horiz: continue
            hx,hz=o['hinge']; ex,ez=hx+o['shut'][0]*o['R'],hz+o['shut'][1]*o['R']; mx,mz=(hx+ex)/2,(hz+ez)/2
            if r[0]-0.4<mx<r[2]+0.4 and r[1]-0.4<mz<r[3]+0.4: best=(si,o)
        thk=(r[3]-r[1]) if horiz else (r[2]-r[0])
        lo,hi=(r[0],r[2]) if horiz else (r[1],r[3])
        if best is not None:
            si,o=best; hx,hz=o['hinge']; sx,sz=o['shut']
            h=hx if horiz else hz; e=h+(sx if horiz else sz)*o['R']; d0,d1=min(h,e),max(h,e)
            if d0-lo<0.15: d0=lo
            if hi-d1<0.15: d1=hi
            d0,d1=max(lo,d0),min(hi,d1)
            for p0,p1 in ((lo,d0),(d1,hi)):   # (the rest of the gap: the wall the sheet draws beside the door)
                if p1-p0>0.04: walls.append([p0,r[1],p1,r[3]] if horiz else [r[0],p0,r[2],p1])
            lo,hi=d0,d1
            face=(r[3] if o['leaf'][1]>0 else r[1]) if horiz else (r[2] if o['leaf'][0]>0 else r[0])
            rr=face_rect(lo,hi,face,o['leaf'][1] if horiz else o['leaf'][0],horiz,min(thk,0.5))
        elif thk>0.6:   # (no swing found: a 0.5 m door in the middle of the wall's depth)
            if horiz: c=(r[1]+r[3])/2; rr=[r[0],c-0.25,r[2],c+0.25]
            else: c=(r[0]+r[2])/2; rr=[c-0.25,r[1],c+0.25,r[3]]
        else: rr=list(r)
        # (a door in a thin wall: 12 cm deep at least)
        if horiz and rr[3]-rr[1]<0.12: c=(rr[1]+rr[3])/2; rr[1],rr[3]=c-0.06,c+0.06
        if not horiz and rr[2]-rr[0]<0.12: c=(rr[0]+rr[2])/2; rr[0],rr[2]=c-0.06,c+0.06
        doors.append([round(v,3) for v in rr]+[ 'gap%d'%k ])
    for si in SWONLY[y]:
        if si in used: continue
        o=SW[y][si]; hx,hz=o['hinge']; R=o['R']; sx,sz=o['shut']; lx,lz=o['leaf']; horiz=abs(sx)>0.5
        # jambs: walk back from the hinge and on from the far end, just behind the face, to the built wall
        def walk(x,z,dx,dz,lim):
            for t in np.arange(0,lim,0.02):
                if wall(x+dx*t-lx*0.06,z+dz*t-lz*0.06): return t
            return None
        t0=walk(hx,hz,-sx,-sz,0.3); t1=walk(hx+sx*R,hz+sz*R,sx,sz,0.35)
        a=(hx if horiz else hz)-(sx if horiz else sz)*(t0 or 0); b=(hx+sx*R if horiz else hz+sz*R)+(sx if horiz else sz)*(t1 or 0)
        # depth: through the wall behind the jamb
        T=0
        for t in np.arange(0.02,1.0,0.02):
            if wall(hx-sx*0.05*(1 if t0 is None else 1)-lx*t, hz-sz*0.05-lz*t): T=t
            elif t>0.06: break
        face=hz if horiz else hx
        rr=face_rect(a,b,face,lz if horiz else lx,horiz,T+0.02 if T else 0.2)
        doors.append([round(v,3) for v in rr]+['sw%d'%si])
    for k in DEC[y]['wall']: walls.append(GP[y][k]['r'])
    for k in DEC[y]['glass']: glass.append(GP[y][k]['r'])
    # old doors kept, unless a new one covers them
    for d in KEEP_OLD[y]:
        if any(max(0,min(d[2],e[2])-max(d[0],e[0]))*max(0,min(d[3],e[3])-max(d[1],e[1]))>0.05 for e in doors): continue
        doors.append(d+['old'])
    OUT[y]={'doors':doors,'walls':walls,'glass':glass}
    print(y, len(doors),'doors', len(walls),'walls', len(glass),'glass')
# hand-read additions
OUT['7.58']['walls']+=[[-27.85,-22.5,-27.75,-20.2]]   # the new partition (blue) closing the old opening west of the second floor's west rooms
OUT['2.81']['walls']+= [[-14.5,-21.45,-14.4,-21.05],[-17.12,-21.15,-14.4,-21.05]]   # the stair hall's south and east walls (double line on the sheet)
steps=[]; z=-18.6
while z<-17.55:   # the second floor's diagonal wall (from (0.0,-19.3) to (1.2,-17.6) on the sheet): its missing lower half, stepped
    xc=(z+0.075+19.3)*1.2/1.7; steps.append([round(xc-0.12,3),round(z,3),round(xc+0.12,3),round(z+0.15,3)]); z+=0.15
OUT['7.58']['walls']+=steps
json.dump(OUT,open('/tmp/wa/ph_edits.json','w'))
for y in OUT:
    for d in OUT[y]['doors']:
      if d[4][:3]!='old': print(y,d,'len %.2f th %.2f'%(max(d[2]-d[0],d[3]-d[1]),min(d[2]-d[0],d[3]-d[1])))
