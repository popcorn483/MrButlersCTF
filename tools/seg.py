import pdfplumber, re, json, sys, numpy as np, cv2
from scipy import ndimage as ndi
LV=sys.argv[1]  # L00 / L01
S=100/72
pdf=pdfplumber.open(LV+'.pdf'); W=pdf.pages[0].extract_words(extra_attrs=['size'])
img=cv2.imread(LV.lower()+'h-1.png')[:,:,::-1].astype(np.int16)   # RGB
H,Wd=img.shape[:2]
codes=[w for w in W if re.fullmatch(r'L0[01]_\d{3}[a-z]?|[A-Z]{2}_?\d+_\d+', w['text']) or re.fullmatch(r'L0[01]_\d{3}', w['text'])]
tags=[]
for c in codes:
    near=[w for w in W if abs(w['top']-c['top'])<12 and w['top']>c['top']+1 and abs((w['x0']+w['x1'])/2-(c['x0']+c['x1'])/2)<45 and w is not c]
    l1=sorted([w for w in near if w['top']<c['top']+6.5],key=lambda w:w['x0']); l2=sorted([w for w in near if w['top']>=c['top']+6.5],key=lambda w:w['x0'])
    name=' '.join(w['text'] for w in l1); area=' '.join(w['text'] for w in l2)
    m=re.match(r'([\d.]+)',area)
    tags.append({'code':c['text'],'name':name,'area':float(m.group(1)) if m else None,'x':(c['x0']+c['x1'])/2*S,'y':(c['top']+c['bottom'])/2*S+4})
MANUAL={'L00':[('L00_SPH','Sports Hall',None,1460,1270)],'L01':[]}
for c,n,ar,x,y in MANUAL.get(LV,[]): tags.append({'code':c,'name':n,'area':ar,'x':x,'y':y})
# colour regions: a pixel is "fill" if not near-white and not dark
r,g,b=img[:,:,0],img[:,:,1],img[:,:,2]
bright=(r+g+b)/3; sat=img.max(2)-img.min(2)
lab=np.zeros((H,Wd),np.int32); out=[]
for i,t in enumerate(tags):
    x,y=int(t['x']),int(t['y'])
    win=img[max(0,y-14):y+14,max(0,x-40):x+40].reshape(-1,3)
    cand=win[(win.mean(1)<245)&(win.mean(1)>120)]
    if len(cand)<20: t['ok']=False; continue
    vals,counts=np.unique(cand//4,axis=0,return_counts=True); col=vals[counts.argmax()]*4+2
    R=760; x0,y0=max(0,x-R),max(0,y-R); x1,y1=min(Wd,x+R),min(H,y+R); sub=img[y0:y1,x0:x1]
    m=(np.abs(sub-col).max(2)<14)
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    cc,n=ndi.label(m)
    lx,ly=x-x0,y-y0
    ys,xs=np.nonzero(m[max(0,ly-30):ly+30,max(0,lx-50):lx+50])
    if len(xs)==0: t['ok']=False; continue
    k=np.argmin((xs-min(50,lx))**2+(ys-min(30,ly))**2); sid=cc[max(0,ly-30)+ys[k],max(0,lx-50)+xs[k]]
    regs=ndi.binary_fill_holes(cc==sid); reg=np.zeros((H,Wd),bool); reg[y0:y1,x0:x1]=regs
    px=int(regs.sum()); area_px=(t['area'] or 0)/(0.0508**2)
    t['px']=px; t['ratio']=round(px/area_px,2) if area_px else None; t['col']=col.tolist(); t['ok']=True
    ys2,xs2=np.nonzero(regs); t['bbox']=[int(xs2.min())+x0,int(ys2.min())+y0,int(xs2.max())+x0,int(ys2.max())+y0]
    lab[reg & (lab==0)]=i+1
json.dump(tags,open(LV+'_tags.json','w'))
np.save(LV+'_lab.npy',lab)
ok=[t for t in tags if t.get('ok')]
print(LV,'tags',len(tags),'segmented',len(ok))
rs=[t['ratio'] for t in ok if t['ratio']]
print('area ratio pct10/50/90',np.percentile(rs,[10,50,90]) if rs else None)
bad=[(t['code'],t['name'],t.get('ratio')) for t in tags if not t.get('ok') or (t.get('ratio') and not 0.75<t['ratio']<1.3)]
print('suspect',len(bad)); print(bad[:40])
rng=np.random.RandomState(1); pal=rng.randint(40,255,(len(tags)+1,3)); pal[0]=255
vis=pal[lab].astype(np.uint8); vis[(img.mean(2)<100)]=0
cv2.imwrite(LV+'_seg.png',cv2.resize(vis[:,:,::-1],(Wd//4,H//4),interpolation=cv2.INTER_NEAREST))
