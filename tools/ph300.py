import json, numpy as np, cv2
RES=0.0254/1.5; X0,X1,Z0,Z1=-38.0,23.0,-37.5,-4.5
W=int((X1-X0)/RES); H=int((Z1-Z0)/RES)
REG=json.load(open('ph_reg.json'))
def grab(img,ox,oz): return cv2.warpAffine(img,np.float32([[1,0,ox],[0,1,oz]]),(W,H),flags=cv2.WARP_INVERSE_MAP|cv2.INTER_LINEAR,borderValue=(255,255,255))
def images():
    L00=cv2.imread('L00i-1.png'); L01=cv2.imread('L01i-1.png')
    IM={-5.4:grab(L00,(X0+133.99)/RES,(Z0+167.96)/RES)}
    for y,k in ((0.0,'PH00'),(5.4,'PH01')):
        r=REG[k]; IM[y]=grab(L01,r['x0px']*1.5+(X0-r['xw'])/RES,r['z0px']*1.5+(Z0-r['zw'])/RES)
    return IM
