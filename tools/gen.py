# plans -> game layout (new build): rooms, rects on the 0.5 m grid, doors
import json, re, numpy as np, cv2, math
from scipy import ndimage as ndi
PX=0.0508; OX=133.99; OZ=167.96; G=0.5; FH=5.4
A1=-math.radians(18)
FRAMES={'nb0':0.0,'nb1':A1}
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
def load(L, shift):
    T=json.load(open(L+'_tags.json')); lab=np.load(L+'_lab.npy'); img=cv2.imread(L.lower()+'h-1.png').mean(2)
    return T,lab,img,shift
LV={'L00':load('L00',(0,0)),'L01':load('L01',(192,103))}
out={'parts':{}}
PRE={}
for L,(T,lab,img,sh) in LV.items():
    y=-FH if L=='L00' else 0.0
    # room frame by orientation
    rinfo={}
    for i,t in enumerate(T):
        if not t.get('ok'): continue
        ys,xs=np.nonzero(lab==i+1)
        if len(xs)<60: continue
        # building-only: skip insets (PH/SH drawn below y 2600 on L00 / 2500 on L01)
        if ys.mean()+sh[1] > 2790 and xs.mean()+sh[0] > 1880: continue
        (cx,cy),(w,h),a=cv2.minAreaRect(np.column_stack([xs,ys]).astype(np.float32)); a=a%90; a=a-90 if a>45 else a
        fr='nb1' if abs(a-18)<7 or abs(a+72)<7 else 'nb0'
        if abs(a)>=7 and abs(a-18)>=7: fr='nb1' if (cy+sh[1])<1500 and (cx+sh[0])>1950 else 'nb0'
        kd=kind_of(t['name']); kd='corr' if kd=='stair' and len(xs)*PX*PX>40 else kd
        rinfo[i+1]=dict(code=t['code'],name=t['name'],area=t['area'],fr=fr,kind=kd,furn=furn_of(t['name'],t['area']))
    # untagged circulation: building-envelope space that no room claims (and that is not white paper) becomes corridor
    lab0=np.where(np.isin(lab,list(rinfo.keys())),lab,0)
    envb=cv2.morphologyEx((lab0>0).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((101,101),np.uint8))>0
    near0=ndi.distance_transform_edt(lab0==0)
    cand=envb&(lab0==0)&(near0>4)
    cand=cv2.morphologyEx(cand.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9),np.uint8))>0
    cc,nc=ndi.label(cand); nid=10000
    _,(jy,jx)=ndi.distance_transform_edt(lab0==0,return_indices=True)
    for c in range(1,nc+1):
        m=cc==c; npx=m.sum()
        if npx<1500: continue
        ys,xs=np.nonzero(m); ny=lab0[jy[ys,xs],jx[ys,xs]]; vals,cnt=np.unique(ny,return_counts=True)
        frs=[rinfo[v]['fr'] for v in vals if v in rinfo]; fr=max(set(frs),key=frs.count) if frs else 'nb0'
        nid+=1; print('  patch',nid-10000,npx,fr,'x',xs.min()+sh[0],xs.max()+sh[0],'y',ys.min()+sh[1],ys.max()+sh[1]); lab=np.where(m,nid,lab); rinfo[nid]=dict(code=L+'_C%02d'%(nid-10000),name='Circulation',area=npx*PX*PX,fr=fr,kind='corr',furn=None)
    print(L,'corridor patches',nid-10000)
    keep=np.isin(lab,list(rinfo.keys()))
    lab2=np.where(keep,lab,0)
    env=cv2.morphologyEx((lab2>0).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((17,17),np.uint8))>0
    dist,(iy,ix)=ndi.distance_transform_edt(lab2==0,return_indices=True)
    full=lab2[iy,ix]; full[~env]=0; full[dist>12]=0
    PRE[L]=(rinfo,full,img,sh,y)
BOUNDS={}
for fid,ang in FRAMES.items():
    ca,sa=math.cos(ang),math.sin(ang); mm=[]
    for L,(rinfo,full,img,sh,y) in PRE.items():
        ids=[k for k,v in rinfo.items() if v['fr']==fid]
        ys,xs=np.nonzero(np.isin(full,ids)); xw=(xs+sh[0])*PX-OX; zw=(ys+sh[1])*PX-OZ
        mm.append((xw*ca-zw*sa).min()); mm.append((xw*ca-zw*sa).max()); mm.append((xw*sa+zw*ca).min()); mm.append((xw*sa+zw*ca).max())
    lxs=mm[0::4]+mm[1::4]; lzs=mm[2::4]+mm[3::4]
    BOUNDS[fid]=(math.floor(min(lxs)/G)*G-1, math.ceil(max(lxs)/G)*G+1, math.floor(min(lzs)/G)*G-1, math.ceil(max(lzs)/G)*G+1)
STAIRS={}
for L,(rinfo,full,img,sh,y) in PRE.items():
        for fid,ang in FRAMES.items():
            ca,sa=math.cos(ang),math.sin(ang)
            def l2w(lx,lz): return lx*ca+lz*sa, -lx*sa+lz*ca
            def w2l(x,z): return x*ca-z*sa, x*sa+z*ca
            ids=[k for k,v in rinfo.items() if v['fr']==fid]
            if not ids: continue
            ys,xs=np.nonzero(np.isin(full,ids)); xw=(xs+sh[0])*PX-OX; zw=(ys+sh[1])*PX-OZ
            lx,lz=w2l(xw,zw); X0=math.floor(lx.min()/G)*G-1; X1=math.ceil(lx.max()/G)*G+1; Z0=math.floor(lz.min()/G)*G-1; Z1=math.ceil(lz.max()/G)*G+1
            nx=int((X1-X0)/G); nz=int((Z1-Z0)/G)
            gx,gz=np.meshgrid(X0+(np.arange(nx)+0.5)*G, Z0+(np.arange(nz)+0.5)*G)
            wx,wz=l2w(gx,gz); px=np.round((wx+OX)/PX-sh[0]).astype(int); py=np.round((wz+OZ)/PX-sh[1]).astype(int)
            okk=(px>=0)&(py>=0)&(px<full.shape[1])&(py<full.shape[0])
            cell=np.zeros((nz,nx),np.int32); cell[okk]=full[py[okk],px[okk]]
            cell[~np.isin(cell,ids)]=0
            for it in range(2):   # majority smoothing of ragged edges and specks (walls snap to the 0.5 m grid)
                pad=np.pad(cell,1); nb=np.stack([pad[1+dy:1+dy+nz,1+dx:1+dx+nx] for dy in(-1,0,1) for dx in(-1,0,1)])
                best=cell.copy(); bc=np.zeros_like(cell)
                for v in np.unique(nb):
                    c=(nb==v).sum(0); upd=c>bc; best[upd]=v; bc[upd]=c[upd]
                cell=np.where(bc>=5,best,cell)
            # tidy: drop specks
            rects=[]
            if L=='L01':
                for sr in STAIRS.get(fid,[]):
                    i0=int(round((sr[0]-X0)/G)); i1=int(round((sr[2]-X0)/G)); j0=int(round((sr[1]-Z0)/G)); j1=int(round((sr[3]-Z0)/G))
                    cell[j0:j1,i0:i1]=0; rects.append([sr[0],sr[1],sr[2],sr[3],'void'])
            for k in ids:
                m=(cell==k)
                if m.sum()<2: continue
                m=ndi.binary_opening(m,iterations=1) if m.sum()>16 else m
                info=rinfo[k]; rid=info['code']
                while m.sum()>=2:
                    # largest rectangle in mask (histogram method)
                    hgt=np.zeros(nx,int); best=(0,0,0,0,0)
                    for j in range(nz):
                        hgt=np.where(m[j],hgt+1,0); st=[]
                        for i2 in range(nx+1):
                            hh=hgt[i2] if i2<nx else 0; start=i2
                            while st and st[-1][1]>=hh:
                                s0,h0=st.pop(); ar=h0*(i2-s0)
                                if ar>best[0]: best=(ar,s0,i2,j-h0+1,j+1)
                                start=s0
                            st.append((start,hh))
                    ar,i0,i1,j0,j1=best
                    if ar<2: break
                    m[j0:j1,i0:i1]=False
                    kd=info['kind']; r=[round(X0+i0*G,2),round(Z0+j0*G,2),round(X0+i1*G,2),round(Z0+j1*G,2),kd]
                    if kd=='stair': r.append('N' if (j1-j0)>=(i1-i0) else 'E')
                    else: r.append(rid)
                    if kd=='room' and info['furn']: r.append(info['furn'])
                    rects.append(r)
                    if kd=='stair' and L=='L00': STAIRS.setdefault(fid,[]).append(r)
            # doors: boundary between two different rooms (or room/outside) with no wall linework in the drawing
            doors=[]; DJ=[]
            def openAt(x,z,nxv,nzv):
                vals=[]
                for t in np.linspace(-0.32,0.32,9):
                    X,Z=l2w(x+nxv*t,z+nzv*t); pxx=int(round((X+OX)/PX-sh[0])); pyy=int(round((Z+OZ)/PX-sh[1]))
                    if 0<=pyy<img.shape[0] and 0<=pxx<img.shape[1]: vals.append(img[pyy,pxx])
                return len(vals)>0 and min(vals)>165
            for vert in (True,False):
                runs={}
                for j in range(nz):
                    for i in range(1,nx) if vert else range(nx):
                        if vert: a,b=cell[j,i-1],cell[j,i]; xx=X0+i*G; zz=Z0+(j+0.5)*G; key=(i,)
                        else:
                            if j==0: continue
                            a,b=cell[j-1,i],cell[j,i]; xx=X0+(i+0.5)*G; zz=Z0+j*G; key=(j,)
                        if a==b: continue
                        ka=rinfo.get(a,{}).get('kind','out'); kb=rinfo.get(b,{}).get('kind','out')
                        if ka in('corr','stair') and kb in('corr','stair'): continue
                        op=openAt(xx,zz,1 if vert else 0,0 if vert else 1)
                        k2=(key[0],min(a,b),max(a,b))
                        runs.setdefault(k2,[]).append(((j if vert else i),op,xx,zz,a,b))
                for k2,lst in runs.items():
                    lst.sort(); run=[]
                    def flush(run):
                        if len(run)>=2 and len(run)<=5:
                            xs_=[q[2] for q in run]; zs_=[q[3] for q in run]
                            doors.append([round(sum(xs_)/len(xs_),2),round(sum(zs_)/len(zs_),2),round(min(len(run)*G,2.4),2)]); DJ.append((run[0][4],run[0][5]))
                    prev=None
                    for q in lst:
                        if q[1] and (prev is None or q[0]==prev+1) and run: run.append(q)
                        elif q[1]: flush(run); run=[q]
                        else: flush(run); run=[]
                        prev=q[0]
                    flush(run)
            hasd=set()
            for a_,b_ in DJ: hasd.add(a_); hasd.add(b_)
            for k in ids:
                kd=rinfo[k]['kind']
                if kd not in ('room','wc') or k in hasd or (cell==k).sum()<4: continue
                best=None
                for pref in (('corr','stair'),('room','wc')):
                    cand={}
                    for j in range(1,nz-1):
                        for i in range(1,nx-1):
                            if cell[j,i]!=k: continue
                            for dj,di,vert in ((0,1,True),(0,-1,True),(1,0,False),(-1,0,False)):
                                o=cell[j+dj,i+di]
                                if o==0 or o==k or rinfo.get(o,{}).get('kind') not in pref: continue
                                ln=(vert,di if vert else dj,(i+max(di,0)) if vert else (j+max(dj,0)),o)
                                cand.setdefault(ln,[]).append(j if vert else i)
                    for ln,lst in cand.items():
                        lst=sorted(set(lst)); runs_=[]; cur=[lst[0]]
                        for v in lst[1:]:
                            if v==cur[-1]+1: cur.append(v)
                            else: runs_.append(cur); cur=[v]
                        runs_.append(cur)
                        for rr in runs_:
                            if len(rr)>=3 and (best is None or len(rr)>best[0]): best=(len(rr),ln,rr)
                    if best: break
                if best:
                    _,(vert,sg,line,o),rr=best; mid=(rr[0]+rr[-1]+1)/2
                    if vert: doors.append([round(X0+line*G,2),round(Z0+mid*G,2),1.2])
                    else: doors.append([round(X0+mid*G,2),round(Z0+line*G,2),1.2])
                    hasd.add(k)
            print('   ',L,fid,'rooms given an inferred door:',sum(1 for k in ids if rinfo[k]['kind'] in ('room','wc') and k in hasd) )
            part=out['parts'].setdefault(fid,{'id':fid,'frame':[0,0,ang],'style':'new','levels':[]})
            part['levels'].append({'y':y,'h':FH,'rects':rects,'doors':doors})
            print(L,fid,'rooms',len(ids),'rects',len(rects),'doors',len(doors),'grid',nx,nz)
out['rooms']={L:{v['code']:dict(name=v['name'],area=v['area'],furn=v['furn'],kind=v['kind'],fr=v['fr']) for k,v in []} for L in LV}
json.dump(out,open('layout.json','w'))
