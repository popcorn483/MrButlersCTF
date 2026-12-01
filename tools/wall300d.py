# walls from the colour plans, frame-independent: a wall is the strip between two coloured spaces (or a coloured space and out of
# doors / a furniture top) that is 0.08-0.68 m across and drawn with two outlines (two separate dark lines across it); a strip with
# the grey glass band in it is glazing. Doorways have no outlines across the strip, so they stay open.
import cv2, numpy as np
from wall300b import masks
def scan(c, axis, LMAX=40, GMAX=60):
    col,BW,mn=masks(c)
    b,g,r=[c[...,i].astype(np.int16) for i in range(3)]
    mx=np.maximum(np.maximum(r,g),b); neu=(mx-mn<14)
    dark=(mx<140); grey=neu&(mn>=176)&(mx<=202)
    bnd=np.zeros(col.shape,np.uint8); bnd[col]=1; bnd[BW]=2
    n,lab,st,_=cv2.connectedComponentsWithStats(BW.astype(np.uint8),4)
    small=(st[:,4]<21000)&(np.maximum(st[:,2],st[:,3])<480); small[0]=False
    bnd[small[lab]&BW]=3                              # furniture tops (desks, tables, benches): a strip against one is chairs, not wall
    if axis==0: bnd,dark,grey=bnd.T,dark.T,grey.T
    H,W=bnd.shape; wall=np.zeros((H,W),bool); glass=np.zeros((H,W),bool)
    for rr in range(H):
        row=bnd[rr]; free=(row==0)
        if not free.any(): continue
        d=np.diff(np.concatenate(([0],free.view(np.int8),[0]))); st=np.flatnonzero(d==1); en=np.flatnonzero(d==-1)
        for s,e in zip(st,en):
            L=e-s
            if L<5 or L>GMAX or s==0 or e>=W: continue
            a,bb=row[s-1],row[e]
            if not (a==1 or bb==1): continue          # one face must be a coloured space
            if a==3 or bb==3: continue                # the other face a furniture top: chairs / worktop edge
            dk=dark[rr,s:e]; nseg=int(np.count_nonzero(np.diff(np.concatenate(([0],dk.view(np.int8),[0])))==1))
            if nseg<2: continue                       # no outlines across: a doorway or open floor
            gcount=int(grey[rr,s:e].sum())
            if gcount>=3 and L<=GMAX: glass[rr,s:e]=True
            elif L<=LMAX: wall[rr,s:e]=True
    if axis==0: wall,glass=wall.T,glass.T
    return wall,glass,col
def classify(c, glass=False, lat=None):
    import wall300c
    hs,hg,hcol=wall300c.classify(c,True,lat)
    wv,gv,col=scan(c,1); wh,gh,_=scan(c,0)
    # keep only stretches that run along the wall for 0.35 m+ (vertical scans make vertical walls, etc.)
    k=21; kw=65   # walls run 1.1 m+ (door leaves drawn as thin 0.9 m rectangles do not)
    def along(m,n,vert): return cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((n,1) if vert else (1,n),np.uint8))
    def fill(m,n,vert): return cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((n,1) if vert else (1,n),np.uint8))
    # a wall runs on for 0.9 m+ (chairs and table ends do not); short breaks of up to 0.42 m in it (hatch, ticks) are closed first
    W_=along(fill(wv.astype(np.uint8),25,True),kw,True)|along(fill(wh.astype(np.uint8),25,False),kw,False)
    G_=(cv2.morphologyEx(gv.astype(np.uint8),cv2.MORPH_OPEN,np.ones((k,1),np.uint8))|cv2.morphologyEx(gh.astype(np.uint8),cv2.MORPH_OPEN,np.ones((1,k),np.uint8)))
    # diagonal walls: both scans hit them; keep where both agree
    D_=(wv&wh).astype(np.uint8); D_=cv2.morphologyEx(D_,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(D_,8); ok=np.maximum(st[:,2],st[:,3])>=60; ok[0]=False; D_=ok[lab].astype(np.uint8)
    W_=(W_|D_)>0
    # close pinholes along the walls (hatch dots, door-stop ticks)
    W_=W_&~col
    W_=W_|hs
    G_=((G_>0)|hg)&~W_&~col
    if not glass: return W_, col
    return W_, G_, col
