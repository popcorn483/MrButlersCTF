# Floor plan for the new build straight from the architects' drawings (200 dpi): the building outline, the traced interior walls
# (walls.json), and each room = the space those walls enclose, named from its room tag. Output layout.json for emit.py.
import json, math, re, numpy as np, cv2
from scipy import ndimage as ndi
def kind_of(name):
    n=re.sub(r'[^a-z]','',name.lower())
    if 'stair' in n: return 'stair'
    if 'circulation' in n or 'corridor' in n or 'foyer' in n or 'street' in n or 'concourse' in n: return 'corr'
    if 'wc' in n or 'toilet' in n or 'hygiene' in n: return 'wc'
    if 'lift' in n: return 'room'
    return 'room'
def furn_of(name,area):
    n=re.sub(r'[^a-z]','',name.lower())
    for k,v in [('dining','dining'),('kitchen','office'),('multipurposehall','assembly'),('stage','office'),('music','music'),('ens','music'),('keybd','music'),('record','music'),
                ('chemistry','lab'),('biology','lab'),('physics','lab'),('science','lab'),('ict','ict'),('computer','ict'),('business','class'),('english','class'),
                ('library','library'),('fitness','sports'),('sports','sports'),('changing','changing'),('3d','workshop'),('2d','art'),('ceramic','art'),('kiln','art'),('art','art'),
                ('he','class'),('homeec','class'),('classroom','class'),('genclass','class'),('class','class'),('staff','office'),('office','office'),('hod','office'),('resource','office')]:
        if k in n: return v
    return 'office' if (area or 0)>8 else None
RES=0.0254; G=0.5
OLD=json.load(open('layout_old.json')); WJ=json.load(open('walls.json'))
IMG={-5.4:cv2.imread('L00_200-1.png',cv2.IMREAD_GRAYSCALE), 0.0:cv2.imread('L01_200-1.png',cv2.IMREAD_GRAYSCALE)}
OFF={-5.4:(0,0), 0.0:(384,206)}
TAGS={-5.4:json.load(open('L00_tags.json')), 0.0:json.load(open('L01_tags.json'))}
TAGS[-5.4].append({'code':'L00_SPH','name':'Sports Hall','area':594,'x':1460,'y':1270,'ok':True})   # the hall's tag is drawn outside it on the sheet
out={'parts':{}}
for fid,p in OLD['parts'].items():
    a=p['frame'][2]; ca,sa=math.cos(a),math.sin(a); NL=[]
    for L in p['levels']:
        y=float(L['y']); R=L['rects']; ox,oy=OFF[y]
        X0=math.floor(min(r[0] for r in R)-3); Z0=math.floor(min(r[1] for r in R)-3); X1=math.ceil(max(r[2] for r in R)+3); Z1=math.ceil(max(r[3] for r in R)+3)
        W=int(round((X1-X0)/RES)); H=int(round((Z1-Z0)/RES))
        def src(lx,lz): wx=lx*ca+lz*sa; wz=-lx*sa+lz*ca; return ((wx+133.99)/RES-ox,(wz+167.96)/RES-oy)
        def loc(sx,sy):   # sheet px (200 dpi, this sheet) -> local
            wx=(sx+ox)*RES-133.99; wz=(sy+oy)*RES-167.96; return (wx*ca-wz*sa, wx*sa+wz*ca)
        s00=np.array(src(X0,Z0)); su=np.array(src(X0+RES,Z0))-s00; sv=np.array(src(X0,Z0+RES))-s00
        M=np.array([[su[0],sv[0],s00[0]],[su[1],sv[1],s00[1]]])
        g=cv2.warpAffine(IMG[y],M,(W,H),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderValue=255)
        U=lambda lx:int(round((lx-X0)/RES)); V=lambda lz:int(round((lz-Z0)/RES))
        # old footprint (approximately right): limits where this part's building can be
        oldm=np.zeros((H,W),np.uint8)
        for r in R: oldm[V(r[1]):V(r[3]),U(r[0]):U(r[2])]=1
        near=cv2.dilate(oldm,np.ones((61,61),np.uint8))>0
        # the building outline from the drawing: inked/filled areas, closed over the wall bands, holes filled
        ink=((g<238)&near).astype(np.uint8)
        fpm=ndi.binary_fill_holes(cv2.morphologyEx(ink,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8)))
        fpm=cv2.morphologyEx(fpm.astype(np.uint8),cv2.MORPH_OPEN,np.ones((41,41),np.uint8))>0   # drop thin landscape lines
        fpm&=near
        # walls: traced interior walls + a band just inside the outline
        WM=np.zeros((H,W),np.uint8)
        for w in WJ.get(fid,{}).get('%g'%y if y else '0',{}).get('walls',[]):
            WM[max(0,V(w[1])-2):V(w[3])+2,max(0,U(w[0])-2):U(w[2])+2]=1
        band=fpm & ~(cv2.erode(fpm.astype(np.uint8),np.ones((15,15),np.uint8))>0)
        free=fpm & ~(WM>0) & ~band
        from skimage.segmentation import watershed
        from skimage.feature import peak_local_max
        dist=ndi.distance_transform_edt(free)
        markers=np.zeros((H,W),np.int32); info={}; k=0
        for t in TAGS[y]:   # room tags (100 dpi, this sheet's px) -> local
            if not t.get('ok'): continue
            lx,lz=loc(t['x']*2,t['y']*2); u,v=U(lx),V(lz)
            if not (0<=u<W and 0<=v<H) or not fpm[v,u] or not oldm[max(0,min(H-1,v)),max(0,min(W-1,u))]: continue
            win=dist[max(0,v-30):v+31,max(0,u-30):u+31]; dy,dx=np.unravel_index(np.argmax(win),win.shape); vv,uu=max(0,v-30)+dy,max(0,u-30)+dx
            if dist[vv,uu]<3: continue
            k+=1; cv2.circle(markers,(int(uu),int(vv)),6,k,-1)
            kd=kind_of(t['name']); kd='corr' if kd=='stair' and (t.get('area') or 0)>40 else kd
            info[k]=dict(code=t['code'],name=t['name'],kind=kd,furn=furn_of(t['name'],t.get('area')))
        # untagged circulation: wide open spots (1.2 m+ from any wall) well away from every tag seed
        tagpts=np.argwhere(markers>0)
        pk=peak_local_max(dist,min_distance=60,threshold_abs=40,labels=free.astype(np.uint8))
        nc=0
        for (vv,uu) in pk:
            if len(tagpts) and np.min(np.hypot(tagpts[:,0]-vv,tagpts[:,1]-uu))<160: continue
            k+=1; nc+=1; cv2.circle(markers,(int(uu),int(vv)),6,k,-1)
            info[k]=dict(code='%s_C%02d'%('L00' if y<0 else 'L01',nc),name='Circulation',kind='corr',furn=None)
        lab=watershed(-dist,markers,mask=free)
        n=k
        # every footprint pixel belongs to its nearest named space (so neighbouring spaces meet under the walls)
        named=np.isin(lab,list(info.keys()))
        _,(iy,ix)=ndi.distance_transform_edt(~named,return_indices=True)
        full=np.where(fpm,lab[iy,ix],0)
        # rectangles on the 0.5 m grid (cell = the label at its centre)
        gx0=math.floor(X0/G)*G; gz0=math.floor(Z0/G)*G; nx=int((X1-gx0)/G); nz=int((Z1-gz0)/G)
        cell=np.zeros((nz,nx),np.int32)
        for j in range(nz):
            for i in range(nx):
                u,v=U(gx0+(i+0.5)*G),V(gz0+(j+0.5)*G)
                if 0<=u<W and 0<=v<H: cell[j,i]=full[v,u]
        used=np.zeros_like(cell,bool); rects=[]
        for j in range(nz):
            for i in range(nx):
                k=cell[j,i]
                if k==0 or used[j,i]: continue
                i1=i
                while i1<nx and cell[j,i1]==k and not used[j,i1]: i1+=1
                j1=j+1
                while j1<nz and all(cell[j1,q]==k and not used[j1,q] for q in range(i,i1)): j1+=1
                used[j:j1,i:i1]=True; inf=info[k]
                rects.append([gx0+i*G,gz0+j*G,gx0+i1*G,gz0+j1*G,inf['kind'],inf['code']]+([inf['furn']] if inf['furn'] else []))
        # exterior doors: keep the old ones that sit on the new outline
        bd=ndi.distance_transform_edt(fpm)
        doors=[d for d in L['doors'] if 0<=V(d[1])<H and 0<=U(d[0])<W and bd[V(d[1]),U(d[0])]*RES<1.2]
        NL.append({'y':L['y'],'h':L['h'],'rects':rects,'doors':doors})
        print(fid,y,'spaces',len(info),'rects',len(rects),'doors',len(doors),flush=True)
        dbg=cv2.cvtColor(g,cv2.COLOR_GRAY2BGR); rng=np.random.RandomState(1); cols=rng.randint(60,255,(n+2,3))
        dbg[full>0]=(dbg[full>0]*0.5+cols[full[full>0]]*0.5).astype(np.uint8); dbg[WM>0]=(0,0,255)
        cv2.imwrite(f'g2_{fid}_{y}.png',cv2.resize(dbg,(W//3,H//3)))
    out['parts'][fid]=dict(id=fid,frame=p['frame'],style=p.get('style','new'),levels=NL)
json.dump(out,open('layout.json','w'))
