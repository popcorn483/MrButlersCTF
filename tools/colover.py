import json,cv2,numpy as np,sys
RES=0.0254; K=0.25
C=json.load(open('/tmp/cols.json'))
for y,img,(ox,oy),out in ((-5.4,'L00_200-1.png',(0,0),'/tmp/ov_L00.png'),(0.0,'L01_200-1.png',(384,206),'/tmp/ov_L01.png')):
    g=cv2.imread(img,cv2.IMREAD_GRAYSCALE); g=cv2.resize(g,None,fx=K,fy=K,interpolation=cv2.INTER_AREA)
    im=cv2.cvtColor(g,cv2.COLOR_GRAY2BGR); ov=im.copy()
    S=lambda x,z:(((x+133.99)/RES-ox)*K,((z+167.96)/RES-oy)*K)
    for c in C:
        b,t=c[7],c[8]
        if not (b<y+1<t) or t-b>7: continue
        if c[0]: _,cx,cz,hw,hd,ca,sa=c[:7]; pts=[S(cx+lx*ca+lz*sa,cz-lx*sa+lz*ca) for lx,lz in ((-hw,-hd),(hw,-hd),(hw,hd),(-hw,hd))]
        else: _,x0,z0,x1,z1=c[:5]; pts=[S(x0,z0),S(x1,z0),S(x1,z1),S(x0,z1)]
        cv2.fillPoly(ov,[np.int32(pts)],(0,0,255))
    im=cv2.addWeighted(ov,0.55,im,0.45,0)
    cv2.imwrite(out,im); print(out,im.shape)
