import json,re,numpy as np,cv2
meta=json.load(open('/tmp/gridmeta.json')); G=0.1; res=[]
for m in meta:
    A=np.load(m['out']); nz,nx=A.shape; x0,z0=m['box'][0],m['box'][1]
    dt=cv2.distanceTransform(A.astype(np.uint8),cv2.DIST_L2,5)
    labs=[]
    for s in m['names']:
        x,z=map(float,re.search(r'@(-?[\d.]+),(-?[\d.]+)',s).groups()); i=int((x-x0)/G); j=int((z-z0)/G)
        ys,xs=np.nonzero(A[max(0,j-15):j+16,max(0,i-15):i+16]); 
        if len(ys)==0: labs.append(None); continue
        k=np.argmin((ys+max(0,j-15)-j)**2+(xs+max(0,i-15)-i)**2); labs.append((ys[k]+max(0,j-15))*nx+xs[k]+max(0,i-15))
    par=np.arange(nx*nz); 
    def find(a):
        r=a
        while par[r]!=r: r=par[r]
        while par[a]!=r: par[a],a=r,par[a]
        return r
    labset={}
    for li,c in enumerate(labs):
        if c is not None: labset.setdefault(c,set()).add(li)
    comp={}  # root -> set of label idx
    flat=dt.ravel(); order=np.argsort(-flat); done=np.zeros(nx*nz,bool); ev=[]
    for c in order:
        if flat[c]<=0: break
        done[c]=True; comp[c]=set(labset.get(c,()))
        j,i=divmod(c,nx)
        for dj,di in ((1,0),(-1,0),(0,1),(0,-1)):
            jj,ii=j+dj,i+di
            if 0<=jj<nz and 0<=ii<nx and done[jj*nx+ii]:
                ra,rb=find(c),find(jj*nx+ii)
                if ra==rb: continue
                sa,sb=comp.get(ra,set()),comp.get(rb,set())
                if sa and sb: ev.append({'at':[round(x0+(i+0.5)*G,2),round(z0+(j+0.5)*G,2)],'clear':round(float(flat[c])*G,2),
                    'a':[m['names'][q] for q in sorted(sa)],'b':[m['names'][q] for q in sorted(sb)]})
                par[rb]=ra; comp[ra]=sa|sb; comp.pop(rb,None)
    res.append({'Y':m['Y'],'events':ev,'missing':[m['names'][q] for q,c in enumerate(labs) if c is None]})
    print(m['Y'],m['box'])
    for e in ev: print('   ',e['at'],e['clear'],'|',e['a'][:3],'<->',e['b'][:3])
json.dump(res,open('/tmp/bneck.json','w'))
