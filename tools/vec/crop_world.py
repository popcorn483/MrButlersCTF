import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'vb1.py')).read().split("def thick_of")[0])
def crop(ang,x0,z0,x1,z1,S,out,objs=None):
    H=int((z1-z0)*S); Wd=int((x1-x0)*S); im=np.full((H,Wd,3),255,np.uint8)
    P=lambda o: np.int32([[(lx-x0)*S,(lz-z0)*S] for lx,lz in (toL(ang,*p) for p in wpts(o))])
    for o in FILLS: cv2.fillPoly(im,[P(o)],tuple(int(255*v) for v in o['non_stroking_color'][::-1]))
    for k in ('line','curve'):
        for o in d[k]:
            if not o['stroke'] or not inreg(o): continue
            c=o['stroking_color']
            col=(0,0,0) if blk(c) else ((150,150,150) if isinstance(c,tuple) and len(c)==3 and abs(c[0]-c[1])<0.01 else (200,120,0))
            cv2.polylines(im,[P(o)],False,col,2 if (blk(c) and o['linewidth']>0.4) else 1,cv2.LINE_AA)
    # 1 m grid with labels
    for gx in range(int(math.ceil(x0)),int(x1)+1):
        X=int((gx-x0)*S); cv2.line(im,(X,0),(X,H),(0,0,255) if gx%5==0 else (0,180,255),1)
        cv2.putText(im,str(gx),(X+2,12),cv2.FONT_HERSHEY_SIMPLEX,0.35,(0,0,255),1)
    for gz in range(int(math.ceil(z0)),int(z1)+1):
        Z=int((gz-z0)*S); cv2.line(im,(0,Z),(Wd,Z),(0,0,255) if gz%5==0 else (0,180,255),1)
        cv2.putText(im,str(gz),(2,Z-2),cv2.FONT_HERSHEY_SIMPLEX,0.35,(0,0,255),1)
    cv2.imwrite(out,im)
if __name__=='__main__':
    a=sys.argv; crop(float(a[1]),*map(float,a[2:6]),float(a[6]),a[7])
