import json,cv2,numpy as np,math
RES=0.0254; K=0.25
src=open('/home/claude/mrbutlersctf/game/js/plan.js').read(); PL=json.loads(src[src.index('BC.PLAN = ')+10:src.rindex('; })')])
for y,img,(ox,oy),out in ((-5.4,'L00_200-1.png',(0,0),'/tmp/rv0.png'),(0.0,'L01_200-1.png',(384,206),'/tmp/rv1.png')):
    g=cv2.resize(cv2.imread(img,0),None,fx=K,fy=K,interpolation=cv2.INTER_AREA); im=cv2.cvtColor(g,cv2.COLOR_GRAY2BGR); ov=im.copy()
    S=lambda x,z:(((x+133.99)/RES-ox)*K,((z+167.96)/RES-oy)*K)
    for p,col in zip(PL['parts'],((255,0,0),(0,160,0))):
        a=p['frame'][2]; ca,sa=math.cos(a),math.sin(a)
        L=[l for l in p['levels'] if abs(l['y']-y)<.01][0]
        for r in L['rects']:
            pts=[S(lx*ca+lz*sa,-lx*sa+lz*ca) for lx,lz in ((r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3]))]
            cv2.fillPoly(ov,[np.int32(pts)],col)
    cv2.imwrite(out,cv2.resize(cv2.addWeighted(ov,0.35,im,0.65,0),(1400,990)))
