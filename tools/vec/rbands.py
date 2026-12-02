# walls the traced storeys miss: bands between two drawn wall lines (thick dark strokes) with no room colour between them, no wider
# than LMAX - the same test as the vector Level B1 (vb1.py), on the Stage 3 colour plans (300 dpi, each wing's own frame)
import numpy as np, cv2, sys, os
LMAX=0.75
def last_idx(mask,axis):
    n=mask.shape[axis]; idx=np.arange(n).reshape((-1,1) if axis==0 else (1,-1))
    a=np.where(mask,idx,-10**6); return np.maximum.accumulate(a,axis=axis)
def bands(T,R,axis,RES,lab=None):
    L_T=last_idx(T,axis); L_R=last_idx(R,axis)
    n=T.shape[axis]; R_T=n-1-np.flip(last_idx(np.flip(T,axis),axis),axis); R_R=n-1-np.flip(last_idx(np.flip(R,axis),axis),axis)
    ok=(L_T>=L_R)&(R_T<=R_R)&((R_T-L_T)*RES<=LMAX)
    if lab is not None:   # (a wall parts two different spaces: a table in a room has the same room both sides of it)
        H,Wd=T.shape; ii=np.clip(L_R,0,n-1); jj=np.clip(R_R,0,n-1)
        if axis==1: rr=np.arange(H)[:,None]; la=lab[rr,ii]; lb=lab[rr,jj]
        else: cc=np.arange(Wd)[None,:]; la=lab[ii,cc]; lb=lab[jj,cc]
        la=np.where(L_R<0,-1,la); lb=np.where(R_R>=n,-1,lb)
        ok&=(la!=lb)
    return ok
def masks(img):
    b,g,r=[img[...,i].astype(np.int16) for i in range(3)]; mx=np.maximum(np.maximum(b,g),r); mn=np.minimum(np.minimum(b,g),r)
    dark=(mx<110)
    T=cv2.morphologyEx(dark.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8))>0   # (strokes 2 px and more: the cut walls; thin lines go)
    col=((mx-mn)>14)&(mn>60)                       # department colours
    grey=(np.abs(b-209)<8)&(np.abs(g-209)<8)&(np.abs(r-209)<8)   # circulation
    R=cv2.morphologyEx((col|grey).astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8))>0   # (solid fills, not coloured lines)
    return T,R
def band_walls(img,RES):
    T,R=masks(img)
    _,lab=cv2.connectedComponents(R.astype(np.uint8),connectivity=4)
    w=(bands(T,R,1,RES,lab)|bands(T,R,0,RES,lab))&~R
    return w,T,R
if __name__=='__main__':
    pid,lv=sys.argv[1],sys.argv[2]; box=list(map(float,sys.argv[3:7])); out=sys.argv[7]
    z=np.load('/home/claude/plans/out/%s_%s.npz'%(pid,lv)); X0=float(z['X0']); Z0=float(z['Z0']); RES=float(z['res'])
    img=cv2.imread('/home/claude/plans/out/%s_%s.jpg'%(pid,lv))
    i0,i1=max(0,int((box[0]-X0)/RES)),int((box[2]-X0)/RES); j0,j1=max(0,int((box[1]-Z0)/RES)),int((box[3]-Z0)/RES)
    c=img[j0:j1,i0:i1]; w,T,R=band_walls(c,RES); old=z['wall'][j0:j1,i0:i1]
    v=c.copy(); v[R]=(v[R]*0.6+np.array([0,80,0])).astype(np.uint8); v[old]=(60,60,60); v[w&~old]=(0,0,255)
    cv2.imwrite(out,cv2.resize(v,None,fx=0.5,fy=0.5,interpolation=cv2.INTER_AREA)); print('new wall px',int((w&~old).sum()))

def add_band_walls(OUT, merge_rects, G3=3):
    # (run last on the traced storeys: their cleanup passes would take the short steps of an angled wall for stray stubs)
    import math
    IMG={0.0:'-5.4',4.15:'0.0'}; tot={}
    for P in OUT['parts']:
        if P['kind']!='nb': continue
        for L in P['levels']:
            k=IMG.get(round(L['y'],2))
            if k is None: continue
            z=np.load('/home/claude/plans/out/%s_%s.npz'%(P['id'],k)); X0=float(z['X0']); Z0=float(z['Z0']); RES=float(z['res']); mine=z['mine']
            img=cv2.imread('/home/claude/plans/out/%s_%s.jpg'%(P['id'],k))
            w,T,R=band_walls(img,RES); w&=mine
            H,Wd=w.shape; have=np.zeros((H,Wd),np.uint8)
            def px(r,m=0.0): return (max(0,int((r[0]-m-X0)/RES)),max(0,int((r[1]-m-Z0)/RES)),min(Wd,int(math.ceil((r[2]+m-X0)/RES))),min(H,int(math.ceil((r[3]+m-Z0)/RES))))
            for r in L['walls']+L['glass']:
                a,b,c,d=px(r,0.03); have[b:d,a:c]=1
            for r in L.get('doors',[]):
                a,b,c,d=px(r,0.05); w[b:d,a:c]=False
            w&=~(have>0)
            # (only real lengths of wall: a band at least 0.4 m long, at least 6 cm thick)
            w=cv2.morphologyEx(w.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
            n,lab,st,_=cv2.connectedComponentsWithStats(w,connectivity=8)
            touch=np.bincount(lab.ravel(),weights=(cv2.dilate(have,np.ones((7,7),np.uint8))>0).ravel().astype(float),minlength=n)>0
            keep=np.zeros(n,bool); keep[1:]=(np.maximum(st[1:,2],st[1:,3])*RES>=0.6)&touch[1:]   # (a wall runs on from a wall)
            w=keep[lab]
            Hc,Wc=H//G3,Wd//G3
            cw=w[:Hc*G3,:Wc*G3].reshape(Hc,G3,Wc,G3).mean(axis=(1,3))>=0.45
            rs=merge_rects(cw,X0,Z0,G3*RES)
            for r in rs: L['walls'].append([round(v,3) for v in r[:4]]+[0,'band'])
            tot[(P['id'],L['y'])]=len(rs)
    print('walls drawn between rooms that the tracing missed (bands):',tot)
