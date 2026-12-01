# the new build's footprint from the Stage 4 roof plan (ERGS-IEA-G-(27)-RF-1403, 1:200): every roofed area (flat and pitched roofs,
# rooflights, plant), registered to the replica's frame (rotation -0.25 deg, shift -5.25/-14.75 m from the Level 00 sheet)
import cv2, numpy as np, json, math
im=cv2.imread('/home/claude/drawings/png/rf150-1.png')
mn=im.min(2).astype(np.int16); mx=im.max(2).astype(np.int16)
R=0.0254/0.75; th=math.radians(-0.25); NBc=np.array([-2.6,-93.3]); T=np.array([-5.25,-14.75])
roof=((mx<190)&(mx-mn<20)).astype(np.uint8)          # grey roof fills (and black outlines)
roof=cv2.morphologyEx(roof,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))
# fill enclosed holes (rooflights, plant enclosures drawn white)
n,lab,st,_=cv2.connectedComponentsWithStats(1-roof,4)
small=np.zeros(n,bool); small[1:]=st[1:,cv2.CC_STAT_AREA]<150/(R*R)
roof=roof|small[lab].astype(np.uint8)
roof=cv2.morphologyEx(roof,cv2.MORPH_OPEN,np.ones((9,9),np.uint8))   # drop text and thin lines
# world grid 0.1 m
G=0.1; X0,Z0,X1,Z1=-110,-160,80,10; NX=int((X1-X0)/G); NZ=int((Z1-Z0)/G)
xs,zs=np.meshgrid(X0+np.arange(NX)*G, Z0+np.arange(NZ)*G)
cs,sn=math.cos(th),math.sin(th); qx=xs-NBc[0]; qz=zs-NBc[1]
rx=(qx*cs-qz*sn+NBc[0]+T[0]+133.99)/R; rz=(qx*sn+qz*cs+NBc[1]+T[1]+167.96)/R
fp=cv2.remap(roof.astype(np.float32),rx.astype(np.float32),rz.astype(np.float32),cv2.INTER_NEAREST,borderValue=0)>0.5
# the listed buildings (Portora House, Steele Hall): their roofs are tinted pink on the roof plan
old=((im[...,0]>225)&(im[...,2]>245)&(im[...,1]>205)&(im[...,1]<238)).astype(np.uint8)
old=cv2.morphologyEx(old,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); old=cv2.morphologyEx(old,cv2.MORPH_OPEN,np.ones((7,7),np.uint8))
n2,lab2,st2,_=cv2.connectedComponentsWithStats(1-old,4); sm2=np.zeros(n2,bool); sm2[1:]=st2[1:,cv2.CC_STAT_AREA]<60/(R*R); old=old|sm2[lab2].astype(np.uint8)
fpo=cv2.remap(old.astype(np.float32),rx.astype(np.float32),rz.astype(np.float32),cv2.INTER_NEAREST,borderValue=0)>0.5
np.savez_compressed('out/nb_footprint.npz',fp=fp,old=fpo,X0=X0,Z0=Z0,G=G)
print('listed buildings m2',fpo.sum()*G*G)
print('footprint m2',fp.sum()*G*G)
# overlay check with the replica's Level 00 walls
s=open('/home/claude/mrbutlersctf/replica/data/school.js').read(); D=json.loads(s[s.index('BC.SCHOOL = ')+12:s.rindex('; })')])
img=np.full((NZ,NX,3),255,np.uint8); img[fp]=(200,200,200); img[fpo]=(220,200,255)
for p in D['parts']:
    a=p['ang']; ca,sa=math.cos(a),math.sin(a)
    for r in p['levels'][0]['walls']:
        q=[(r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3])]
        cv2.fillPoly(img,[np.int32([(((x*ca+z*sa)-X0)/G,((-x*sa+z*ca)-Z0)/G) for x,z in q])],(0,0,255) if p['kind']=='nb' else (0,140,0))
cv2.imwrite('/tmp/fp.png',cv2.resize(img,None,fx=0.45,fy=0.45,interpolation=cv2.INTER_AREA))
