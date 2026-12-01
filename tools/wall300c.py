import cv2, numpy as np
from wall300b import masks
def diag_open(m, n):
    k1=np.eye(n,dtype=np.uint8); k2=np.fliplr(k1).copy()
    return (cv2.morphologyEx(m,cv2.MORPH_OPEN,k1)>0)|(cv2.morphologyEx(m,cv2.MORPH_OPEN,k2)>0)
def runcount(M,cand,axis):
    A=cand if axis==1 else cand.T; Mm=M if axis==1 else M.T
    out=np.zeros(A.shape,np.int32)
    for r in range(A.shape[0]):
        row=A[r]
        if not row.any(): continue
        d=np.diff(np.concatenate(([0],row.view(np.int8),[0]))); st=np.flatnonzero(d==1); en=np.flatnonzero(d==-1)
        for s_,e_ in zip(st,en): out[r,s_:e_]=Mm[r,s_:e_].sum()
    return out if axis==1 else out.T
def _clean(wall, w0):
    n,lab,st,_=cv2.connectedComponentsWithStats(wall,8)
    straight=(cv2.morphologyEx(w0,cv2.MORPH_OPEN,np.ones((1,47),np.uint8))|cv2.morphologyEx(w0,cv2.MORPH_OPEN,np.ones((47,1),np.uint8)))>0
    hasS=np.bincount(lab[straight],minlength=n)>0
    lo=np.maximum(st[:,2],st[:,3])
    # a wall piece is 0.68 m+ long and, unless it is a long run, has a straight stretch of 0.8 m (chairs round tables do not)
    keep=(lo>=40)&(hasS|(lo>=118)); keep[0]=False
    return keep[lab]
def hatch(c):
    # diagonal hatching (lattice of partitions, hatch of masonry) - found in the sheet's own frame, where it is drawn at 45 degrees
    col,BW,mn=masks(c)
    b,g,r=[c[...,i].astype(np.int16) for i in range(3)]
    mx=np.maximum(np.maximum(r,g),b); neu=(mx-mn<14)
    grey=(neu&(mn>=120)&(mx<=232)&~(col|BW)).astype(np.uint8)
    return diag_open(grey,9).astype(np.uint8)
def classify(c, glass=False, lat=None, white_bands=True):
    col,BW,mn=masks(c)
    b,g,r=[c[...,i].astype(np.int16) for i in range(3)]
    mx=np.maximum(np.maximum(r,g),b); neu=(mx-mn<14)
    cand=~(col|BW)
    if lat is None: lat=hatch(c)
    lat=(lat>0).astype(np.uint8)&cand.astype(np.uint8)
    dens=cv2.boxFilter(lat.astype(np.float32),-1,(15,15))
    seed=lat&(dens>0.04)                                             # walls are where hatch runs all along a band, not a stray diagonal
    w=cv2.dilate(seed,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
    w=cv2.morphologyEx(w,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17)))
    wall=((w>0)&cand).astype(np.uint8); w0=wall.copy()
    # fill the open cells of the lattice along each wall (never as far as a doorway)
    wall=wall|cv2.morphologyEx(wall,cv2.MORPH_CLOSE,np.ones((1,35),np.uint8))|cv2.morphologyEx(wall,cv2.MORPH_CLOSE,np.ones((35,1),np.uint8))
    # walls drawn as a plain white band (blockwork without hatch): a 5..22 px white band with room colour right up to both faces,
    # running straight for 1 m or more (benches and shelves stand against a wall, so never have colour on both sides)
    from wall300 import runs_dir, lightrun
    bnd=np.zeros(cand.shape,np.uint8); bnd[col]=1; bnd[BW]=2; cnd=cand.copy()
    wht=(mn>=240)&cnd; pb=np.zeros(cand.shape,bool)
    for ax,n1 in ((1,0),(0,1)):
        L_,E_=runs_dir(bnd,cnd,ax); lr=lightrun(wht,cnd,ax)
        ok1=((E_==1)&(L_>=5)&(L_<=26)&lr).astype(np.uint8)          # colour both faces
        gr=runcount(((mn>=176)&(mx<=202)&neu)&cnd,cnd,ax)                  # mid-grey glass/frame inside the run: a window, not a wall
        ok2=(((E_==1)&(L_>=5)&(L_<=26)|(E_==2)&(L_>=5)&(L_<=38))&lr&(gr<3)).astype(np.uint8)          # or furniture / outside against one face
        kl=lambda n: np.ones((n,1),np.uint8) if ax==1 else np.ones((1,n),np.uint8)
        ok3=((E_==2)&(L_>=9)&(L_<=38)&lr&(gr<3)).astype(np.uint8)        # outside wall piers (room colour one side, out of doors the other)
        seed=(cv2.morphologyEx(cv2.morphologyEx(ok1,cv2.MORPH_CLOSE,kl(45)),cv2.MORPH_OPEN,kl(35))|cv2.morphologyEx(ok3,cv2.MORPH_OPEN,kl(21)))&ok2
        X=seed.copy(); k3=kl(3)
        for _ in range(200):                                       # carry on along the wall where a bench or desk stands against it
            Y=cv2.dilate(X,k3)&ok2
            if (Y!=X).sum()==0: break
            X=Y
        pb|=X>0
    if not white_bands: pb[:]=False
    wall=(wall|pb).astype(np.uint8)
    solid=_clean(wall,w0|pb.astype(np.uint8))
    if not glass: return solid, col|BW
    # glazing: the mid-grey frame/glass bands of windows and glazed screens (no hatch)
    band=((neu&(mn>=176)&(mx<=202)&cand)).astype(np.uint8)
    band=cv2.morphologyEx(band,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    thick=cv2.morphologyEx(band,cv2.MORPH_OPEN,np.ones((21,21),np.uint8))
    band=((band>0)&~(cv2.dilate(thick,np.ones((5,5),np.uint8))>0)).astype(np.uint8)
    g=cv2.dilate(band,np.ones((3,3),np.uint8))
    g=g|cv2.morphologyEx(g,cv2.MORPH_CLOSE,np.ones((1,35),np.uint8))|cv2.morphologyEx(g,cv2.MORPH_CLOSE,np.ones((35,1),np.uint8))
    g=(g>0)&cand&~(cv2.dilate(solid.astype(np.uint8),np.ones((3,3),np.uint8))>0)
    gl=_clean(g.astype(np.uint8),g.astype(np.uint8))
    return solid, gl, col
if __name__=='__main__':
    import sys
    im=cv2.imread(sys.argv[1]); x0,y0,w,h=[int(v) for v in sys.argv[2:6]]
    c=im[y0:y0+h,x0:x0+w]; wall,bnd=classify(c)
    vis=c.copy(); ov=vis.copy(); ov[wall]=(0,0,255); vis=cv2.addWeighted(ov,0.6,vis,0.4,0)
    cv2.imwrite(sys.argv[6],vis)
