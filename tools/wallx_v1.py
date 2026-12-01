import numpy as np, cv2
def wall_masks(g, dmax=16, dmin=5, white=200, run=24, bridge=23):
    """g: grayscale plan image. Returns (V, H) masks of interior wall bodies: pairs of thin black lines dmin..dmax px apart with light fill."""
    D=(g<140)
    Vc=np.zeros_like(D); Hc=np.zeros_like(D)
    for axis,C in ((1,Vc),(0,Hc)):   # axis 1: scan along rows -> vertical walls
        A=D if axis==1 else D.T; G=g if axis==1 else g.T; T=C if axis==1 else C.T
        for r in range(A.shape[0]):
            xs=np.flatnonzero(A[r])
            if len(xs)<2: continue
            # collapse adjacent dark pixels into line centres
            for i in range(len(xs)):
                a=xs[i]; best=-1
                for j in range(i+1,len(xs)):
                    b=xs[j]; d=b-a
                    if d>dmax: break
                    if d<dmin: continue
                    seg=G[r,a+1:b]
                    if (seg>215).mean()>=0.45 and ((seg>=140)&(seg<=215)).sum()<=max(2,0.35*len(seg)): best=b
                if best>0: T[r,a:best+1]=True
    # bridge breaks shorter than ~0.6 m (window symbols, grid lines, hatching) but not doorways (0.8 m and up), then keep runs of 0.6 m+
    V=cv2.morphologyEx(Vc.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((bridge,1),np.uint8)); H=cv2.morphologyEx(Hc.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((1,bridge),np.uint8))
    V=cv2.morphologyEx(V,cv2.MORPH_OPEN,np.ones((run,1),np.uint8)); H=cv2.morphologyEx(H,cv2.MORPH_OPEN,np.ones((1,run),np.uint8))
    return V,H
if __name__=='__main__':
    im=cv2.imread('/home/claude/wallcrop.png'); g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
    V,H=wall_masks(g); out=im.copy(); out[H>0]=(0,0,255); out[V>0]=(255,0,0); cv2.imwrite('/home/claude/wallx.png',out)
