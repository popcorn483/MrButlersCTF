# walls exactly as drawn: the hatched wall bodies of the architects' colour plans (300 dpi, text and vector overlays stripped),
# found in each wing's own frame, turned into wall rectangles (5 cm grid) - door openings are simply where the drawing has no wall
import cv2, numpy as np, json, math, sys
RES3=0.0254/1.5; G=3*RES3
src=open('/home/claude/mrbutlersctf/game/js/plan.js').read(); PL=json.loads(src[src.index('BC.PLAN = ')+10:src.rindex('; })')])
PARTS={p['id']:p for p in PL['parts']}
SHEETS={-5.4:('L00i-1.png',(0,0)),0.0:('L01i-1.png',(576,309))}
OUT={}
def local_img(im, ang, X0, Z0, Wp, Hp, off):
    ca,sa=math.cos(ang),math.sin(ang)
    # sheet px of local (X0+u*R, Z0+v*R)
    def S(lx,lz): wx=lx*ca+lz*sa; wz=-lx*sa+lz*ca; return ((wx+133.99)/RES3-off[0],(wz+167.96)/RES3-off[1])
    s00=np.array(S(X0,Z0)); su=np.array(S(X0+RES3,Z0))-s00; sv=np.array(S(X0,Z0+RES3))-s00
    M=np.array([[su[0],sv[0],s00[0]],[su[1],sv[1],s00[1]]])
    return cv2.warpAffine(im,M,(Wp,Hp),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderValue=(255,255,255))
def rect_raster(rects, X0, Z0, Wp, Hp, ang_from=None, ang_to=None):
    m=np.zeros((Hp,Wp),np.uint8)
    for r in rects:
        pts=[(r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3])]
        if ang_from is not None:   # rect in another frame: to world, then into this frame
            ca,sa=math.cos(ang_from),math.sin(ang_from); cb,sb=math.cos(ang_to),math.sin(ang_to)
            pts=[(lx*ca+lz*sa,-lx*sa+lz*ca) for lx,lz in pts]; pts=[(wx*cb-wz*sb, wx*sb+wz*cb) for wx,wz in pts]
        cv2.fillPoly(m,[np.int32([((x-X0)/RES3,(z-Z0)/RES3) for x,z in pts])],1)
    return m
def merge_rects(cells, X0, Z0):
    H,W=cells.shape; out=[]; active={}
    for j in range(H+1):
        runs=set()
        if j<H:
            row=cells[j]; d=np.diff(np.concatenate(([0],row.astype(np.int8),[0])))
            runs=set(zip(np.flatnonzero(d==1).tolist(),np.flatnonzero(d==-1).tolist()))
        for k in list(active):
            if k not in runs: a,b=k; out.append([round(X0+a*G,3),round(Z0+active[k]*G,3),round(X0+b*G,3),round(Z0+j*G,3)]); del active[k]
        for k in runs:
            if k not in active: active[k]=j
    return out
