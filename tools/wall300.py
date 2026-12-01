import cv2, numpy as np, scipy.ndimage as ndi
TINT=22; TEXT=36; TMIN=5
def runs_dir(Bnd, cand, axis):
    """for each candidate pixel, length of the candidate run along the axis containing it, and whether both ends are boundary (not image edge).
    returns (L, endcode) with endcode: 0 invalid, 1 both ends colour, 2 at least one end 'white boundary'"""
    A = cand if axis==1 else cand.T
    Bc = Bnd if axis==1 else Bnd.T
    H,W=A.shape
    L=np.zeros(A.shape,np.int32); E=np.zeros(A.shape,np.uint8)
    for r in range(H):
        row=A[r]
        if not row.any(): continue
        d=np.diff(np.concatenate(([0],row.view(np.int8),[0])))
        st=np.flatnonzero(d==1); en=np.flatnonzero(d==-1)
        for s,e in zip(st,en):
            if s==0 or e>=W: continue
            a=Bc[r,s-1]; b=Bc[r,e]
            if a==0 or b==0: continue
            L[r,s:e]=e-s; E[r,s:e]=2 if (a==2 or b==2) else 1
    return (L,E) if axis==1 else (L.T,E.T)
def lightrun(light,cand,axis):
    # True for candidate pixels whose run contains a light pixel (the white body of a drawn wall, not a bare outline)
    A=cand if axis==1 else cand.T; Lt=light if axis==1 else light.T
    out=np.zeros(A.shape,bool)
    for r in range(A.shape[0]):
        row=A[r]
        if not row.any(): continue
        d=np.diff(np.concatenate(([0],row.view(np.int8),[0]))); st=np.flatnonzero(d==1); en=np.flatnonzero(d==-1)
        for s_,e_ in zip(st,en):
            if Lt[r,s_:e_].any(): out[r,s_:e_]=True
    return out if axis==1 else out.T
def classify(c):
    b,g,r=[c[...,i].astype(np.int16) for i in range(3)]
    mx=np.maximum(np.maximum(r,g),b); mn=np.minimum(np.minimum(r,g),b)
    col=((mx-mn>=18)&(mx>=150)) | ((mx-mn<8)&(mn>=198)&(mx<=222))
    col=cv2.morphologyEx(col.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))>0
    W=((mn>=244)&(mx-mn<12)).astype(np.uint8)
    core=cv2.morphologyEx(W,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(21,21)))   # white too thick for a wall: outside, furniture, unfilled rooms
    X=core.copy(); K=cv2.getStructuringElement(cv2.MORPH_CROSS,(3,3))
    for _ in range(13): X=cv2.dilate(X,K)&W          # ...with its rim, grown only through white (never across a drawn line into a wall band)
    BW=X>0
    Bnd=np.zeros(c.shape[:2],np.uint8); Bnd[col]=1; Bnd[BW]=2
    cand=(Bnd==0); light=(mn>=240)&cand
    wall=np.zeros(cand.shape,bool)
    for ax in (1,0):
        L,E=runs_dir(Bnd,cand,ax)
        ok=((E==1)&(L>=TMIN)&(L<=TINT))|((E==2)&(L>=TMIN)&(L<=TEXT))
        wall|=ok&lightrun(light,cand,ax)
    # drop small blobs that are not wall-shaped (chairs, sinks, monitor stands): keep the network, long pieces and real nibs
    n,lab,st,_=cv2.connectedComponentsWithStats(wall.astype(np.uint8),8)
    keep=np.zeros(n,bool)
    for i in range(1,n):
        x,y,w,h,a=st[i]; lo,sh=max(w,h),max(1,min(w,h))
        keep[i]= a>=1500 or lo>=60 or (lo>=3*sh and a>=120)
    wall=keep[lab]
    return wall, Bnd
if __name__=='__main__':
    import sys
    im=cv2.imread(sys.argv[1]); x0,y0,w,h=[int(v) for v in sys.argv[2:6]]
    c=im[y0:y0+h,x0:x0+w]; wall,Bnd=classify(c)
    vis=c.copy(); vis[Bnd==2]=(255,220,180); vis[wall]=(0,0,255)
    cv2.imwrite(sys.argv[6],vis)
