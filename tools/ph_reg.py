import cv2, numpy as np, json
L00=cv2.imread('L00_200-1.png',cv2.IMREAD_GRAYSCALE); L01=cv2.imread('L01_200-1.png',cv2.IMREAD_GRAYSCALE)
def wallmask(g): return (((g>95)&(g<215))).astype(np.uint8)   # PH walls are solid mid-grey
# Level -01 (true position) on the L00 sheet
A=(3621,5037,6298,6612)
ref=wallmask(L00[A[1]:A[3],A[0]:A[2]])
ref=cv2.morphologyEx(ref,cv2.MORPH_OPEN,np.ones((7,7),np.uint8))
S=4   # match at 50 dpi
refs=cv2.resize(ref.astype(np.float32),(ref.shape[1]//S,ref.shape[0]//S))
out={}
for name,box in (('PH00',(3300,4900,6200,6450)),('PH01',(5800,4900,8400,6450))):
    sub=wallmask(L01[box[1]:box[3],box[0]:box[2]]); sub=cv2.morphologyEx(sub,cv2.MORPH_OPEN,np.ones((7,7),np.uint8))
    subs=cv2.resize(sub.astype(np.float32),(sub.shape[1]//S,sub.shape[0]//S))
    # the PH block only: crop the reference to PH's own extent (x -36.6..21.5 world, z -40..-5)
    f=lambda x,z:(int((x+133.99)/0.0254)-A[0],int((z+167.96)/0.0254)-A[1])
    p0=f(-30,-36); p1=f(22,-5)
    t=refs[p0[1]//S:p1[1]//S, p0[0]//S:p1[0]//S]
    r=cv2.matchTemplate(subs,t,cv2.TM_CCORR_NORMED); _,mx,_,loc=cv2.minMaxLoc(r)
    # sheet px (L01, 200 dpi) of the template's top-left = world (-30,-36)
    sx=box[0]+loc[0]*S; sy=box[1]+loc[1]*S
    out[name]={'score':float(mx),'x0px':sx,'z0px':sy,'xw':-30,'zw':-36}
    print(name,'score',round(mx,3),'sheet px of world(-30,-36):',sx,sy)
json.dump(out,open('ph_reg.json','w'))
