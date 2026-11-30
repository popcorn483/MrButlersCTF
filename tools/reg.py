import cv2, numpy as np, json, math
from scipy import ndimage as ndi
im=cv2.imread('site04.png')
c=im[880:1300,560:1000]; white=(c.min(2)>240); cc,n=ndi.label(white)
sizes=ndi.sum(white,cc,range(1,n+1)); lab=int(np.argmax(sizes*np.array([0 if (i+1) in set(np.unique(np.concatenate([cc[0],cc[-1],cc[:,0],cc[:,-1]]))) else 1 for i in range(n)]))+1)
sm=np.zeros(im.shape[:2],np.float32); sm[880:1300,560:1000]=(cc==lab)
S=0.648; D=json.load(open('layout.json')); res=S; X0,Z0=-120,-200; NX,NZ=int(260/res),int(260/res)
wm=np.zeros((NZ,NX),np.uint8)
for p in D['parts'].values():
    a=p['frame'][2]; ca,sa=math.cos(a),math.sin(a)
    for r in p['levels'][0]['rects']:
        q=[(r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3])]
        cv2.fillPoly(wm,[np.array([((x*ca+z*sa-X0)/res,(-x*sa+z*ca-Z0)/res) for x,z in q],np.int32)],1)
wm=cv2.morphologyEx(wm,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
ys,xs=np.nonzero(sm); oy,ox=ys.min()-60,xs.min()-60; sub=sm[oy:ys.max()+60,ox:xs.max()+60]
ws=cv2.boundingRect(wm); wcrop=wm[ws[1]:ws[1]+ws[3],ws[0]:ws[0]+ws[2]].astype(np.float32)
def tryit(ang,sc):
    M=cv2.getRotationMatrix2D((wcrop.shape[1]/2,wcrop.shape[0]/2),ang,sc)
    c_,s_=abs(M[0,0]),abs(M[0,1]); nw=int(wcrop.shape[0]*s_+wcrop.shape[1]*c_)+2; nh=int(wcrop.shape[0]*c_+wcrop.shape[1]*s_)+2
    M[0,2]+=nw/2-wcrop.shape[1]/2; M[1,2]+=nh/2-wcrop.shape[0]/2
    rt=cv2.warpAffine(wcrop,M,(nw,nh))
    if rt.shape[0]>=sub.shape[0] or rt.shape[1]>=sub.shape[1]: return None
    r=cv2.matchTemplate(sub,rt,cv2.TM_CCORR_NORMED); _,mx,_,loc=cv2.minMaxLoc(r)
    return (mx,ang,sc,loc,M)
best=max((t for t in (tryit(a,1.0) for a in range(-180,180,3)) if t),key=lambda t:t[0]); print('coarse',best[:3])
for a in np.arange(best[1]-3,best[1]+3.01,0.25):
    for sc in (0.95,0.975,1.0,1.025,1.05):
        t=tryit(a,sc)
        if t and t[0]>best[0]: best=t
print('fine',best[:3])
mx,ang,sc,loc,M=best
reg={'X0':X0,'Z0':Z0,'res':res,'ws':list(ws),'M':M.tolist(),'loc':list(loc),'ox':int(ox),'oy':int(oy),'ang':float(ang),'sc':sc}
json.dump(reg,open('site_reg.json','w'))
def w2s(x,z):
    px=(x-X0)/res-ws[0]; pz=(z-Z0)/res-ws[1]
    return M[0,0]*px+M[0,1]*pz+M[0,2]+loc[0]+ox, M[1,0]*px+M[1,1]*pz+M[1,2]+loc[1]+oy
ov=im.copy()
for p in D['parts'].values():
    a=p['frame'][2]; ca,sa=math.cos(a),math.sin(a)
    for r in p['levels'][0]['rects']:
        q=[(r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3])]
        cv2.polylines(ov,[np.array([w2s(x*ca+z*sa,-x*sa+z*ca) for x,z in q],np.int32)],True,(0,0,255),1)
for r in [(-36.5,-34.7,21.5,-5.6),(-60.2,-35.4,-50,-8.6)]:
    q=[(r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3])]; cv2.polylines(ov,[np.array([w2s(x,z) for x,z in q],np.int32)],True,(255,0,0),2)
cv2.imwrite('reg_ov.png',ov[850:1350,520:1050])
