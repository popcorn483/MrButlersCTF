# door openings at every door tag on the plans (Revit tags sit on the door): the wall band at the tag is opened over the door's
# width (the gap left in the traced wall if there is one, else the standard leaf width), in the part's own frame
import json, math, numpy as np, sys
P='/home/claude/plans/'
T=json.load(open(P+'door_tags.json')); REG=json.load(open(P+'ph_reg.json'))
s=open('/home/claude/mrbutlersctf/replica/data/school.js').read(); D=json.loads(s[s.index('BC.SCHOOL = ')+12:s.rindex('; })')])
PART={p['id']:p for p in D['parts']}; R=0.0254/1.5
def loc(pid,wx,wz): a=PART[pid]['ang']; ca,sa=math.cos(a),math.sin(a); return wx*ca-wz*sa, wx*sa+wz*ca
def inside(pid,li,wx,wz,m):
    p=PART[pid]
    if li>=len(p['levels']): return False
    lx,lz=loc(pid,wx,wz); return any(r[0]-m<lx<r[2]+m and r[1]-m<lz<r[3]+m for r in p['levels'][li]['floor']+p['levels'][li]['walls'])
G=0.02; HW=2.0; N=int(2*HW/G)
out=[]; miss=[]
for sheet,tags in T.items():
    for t in tags:
        name,wx,wz,tw,th=t
        if name.startswith('SC'): continue
        li=0 if sheet=='L00' else 1; pid=None
        if sheet=='L01':
            off=(576,309); px=(wx+133.99)/R-off[0]; py=(wz+167.96)/R-off[1]
            for k,lv in (('PH00',1),('PH01',2)):
                r=REG[k]; u=(px-r['x0px']*1.5)*R+r['xw']; v=(py-r['z0px']*1.5)*R+r['zw']
                if -39<u<24 and -38.5<v<-3.5 and inside('ph',lv,u,v,0.6): pid='ph'; li=lv; wx,wz=u,v; break
        if pid is None:
            for cand in ('nb0','nb1','sh','ph'):
                if inside(cand,li,wx,wz,0.6): pid=cand; break
        if pid is None: miss.append(name); continue
        L=PART[pid]['levels'][li]; lx,lz=loc(pid,wx,wz)
        occ=np.zeros((N,N),bool)
        for r in L['walls']+L['glass']:
            if r[2]<lx-HW or r[0]>lx+HW or r[3]<lz-HW or r[1]>lz+HW: continue
            i0=max(0,int((r[0]-lx+HW)/G)); i1=min(N,int(math.ceil((r[2]-lx+HW)/G))); j0=max(0,int((r[1]-lz+HW)/G)); j1=min(N,int(math.ceil((r[3]-lz+HW)/G)))
            occ[j0:j1,i0:i1]=True
        c=N//2; cand=[]
        orients=(0,1) if abs(PART[pid]['ang'])>0.01 else ((0,) if tw>th else (1,))
        for o in orients:
            A=occ if o==0 else occ.T     # rows: across the wall; columns: along it
            side=np.r_[A[:,c-75:c-30],A[:,c+30:c+75]] if False else np.hstack([A[:,c-75:c-30],A[:,c+30:c+75]])
            cov=side.mean(1); rows=cov>0.45
            # bands of rows near the tag
            j=max(0,c-45)
            while j<min(N,c+45):
                if rows[j]:
                    k=j
                    while k<N and rows[k]: k+=1
                    thk=(k-j)*G
                    if 0.05<=thk<=1.1:
                        dist=0 if j<=c<k else min(abs(j-c),abs(k-1-c))*G
                        run=A[j:k].mean(0)   # along-wall occupancy of the band
                        cand.append((dist,-cov[j:k].mean(),o,j,k,run))
                    j=k
                else: j+=1
        if not cand: miss.append(name); continue
        dist,_,o,j,k,run=min(cand,key=lambda q:(round(q[0],1),q[1]))
        # the opening: the gap in the band nearest the tag (traced door frames and leaves count as gap if they are thin)
        free=run<0.55; best=None; i=0
        while i<N:
            if free[i]:
                e=i
                while e<N and free[e]: e+=1
                Lg=(e-i)*G; dc=abs((i+e)/2-c)*G
                if 0.5<=Lg<=2.8 and dc<1.3 and (best is None or dc<best[0]): best=(dc,i,e)
                i=e
            else: i+=1
        wdt=1.8 if name.startswith('ED') else 1.0
        if best and (best[2]-best[1])*G>=0.75: a0,a1=best[1],best[2]
        elif best: m=(best[1]+best[2])//2; a0,a1=int(m-wdt/2/G),int(m+wdt/2/G)
        else: a0,a1=int(c-wdt/2/G),int(c+wdt/2/G)
        mw=int(1.0/G)   # the narrowest opening carved: 1.0 m (a single leaf and its frame)
        if a1-a0<mw: m=(a0+a1)//2; a0,a1=m-mw//2,m+mw//2
        if o==0: box=[lx-HW+a0*G,lz-HW+j*G-0.15,lx-HW+a1*G,lz-HW+k*G+0.15]
        else: box=[lx-HW+j*G-0.15,lz-HW+a0*G,lx-HW+k*G+0.15,lz-HW+a1*G]
        if not best: miss.append(name); continue   # no opening traced near the tag: leave the wall as drawn
        out.append({'tag':name,'part':pid,'level':li,'y':L['y'],'box':[round(v,3) for v in box],'along':'x' if o==0 else 'z','w':round((a1-a0)*G,2),'gap':bool(best)})
json.dump(out,open('/home/claude/doors/doors.json','w'))
import collections
print('doors',len(out),'missed',len(miss),miss[:12]); print(collections.Counter((o['part'],o['level']) for o in out)); print('with traced gap',sum(o['gap'] for o in out))
