# Exact school geometry for the replica, from the architects' drawings (outputs of exact_walls.py / exact_ph.py / exact_sh.py in out/).
# Metres; y = height above the new build's Level 00 (+71.20 AOD). Each part has its own frame (the north wing is turned 18 degrees).
import json, math, re, numpy as np, cv2
from scipy import ndimage as ndi
LV={'nb':{-5.4:0.0,0.0:3.76},'ph':{-5.4:0.0,0.0:3.76,5.4:8.53},'sh':{-5.4:0.0,0.0:3.76}}
TOPH={'nb':4.0,'ph':4.6,'sh':7.2}   # storey height of the top floor (to the roof): approximate, from the consultation video
PARTS=[('nb0','nb',(-5.4,0.0)),('nb1','nb',(-5.4,0.0)),('ph','ph',(-5.4,0.0,5.4)),('sh','sh',(-5.4,0.0))]
def merge_rects(cells,X0,Z0,G):
    Hc,Wc=cells.shape; out=[]; active={}
    for j in range(Hc+1):
        runs=set()
        if j<Hc:
            d=np.diff(np.concatenate(([0],cells[j].astype(np.int8),[0])))
            runs=set(zip(np.flatnonzero(d==1).tolist(),np.flatnonzero(d==-1).tolist()))
        for k in list(active):
            if k not in runs: a,b=k; out.append([X0+a*G,Z0+active[k]*G,X0+b*G,Z0+j*G]); del active[k]
        for k in runs:
            if k not in active: active[k]=j
    R=sorted(out,key=lambda r:(r[1],r[3],r[0])); o2=[]
    for r in R:
        if o2 and abs(o2[-1][1]-r[1])<1e-6 and abs(o2[-1][3]-r[3])<1e-6 and abs(o2[-1][2]-r[0])<1e-6: o2[-1][2]=r[2]
        else: o2.append(list(r))
    return [[round(v,3) for v in r] for r in o2]
def cells(m,k=3,th=0.45):
    H,W=m.shape; return m[:H//k*k,:W//k*k].reshape(H//k,k,W//k,k).mean(axis=(1,3))>=th
def fill_small(m,maxa_px):
    lab,n=ndi.label(~m)
    if n==0: return m
    sizes=ndi.sum(np.ones_like(m),lab,range(1,n+1))
    edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])).tolist())
    small=[i+1 for i,s in enumerate(sizes) if s<=maxa_px and (i+1) not in edge]
    return m|np.isin(lab,small)
OUT={'datum':71.2,'parts':[]}
for pid,kind,levels in PARTS:
    P={'id':pid,'kind':kind,'levels':[]}
    for li,lv in enumerate(levels):
        d=np.load('out/%s_%s.npz'%(pid,lv)); wall=d['wall']; glass=d['glass']; colm=d['colm']; X0=float(d['X0']); Z0=float(d['Z0']); RES=float(d['res']); ang=float(d['ang'])
        P['ang']=ang; G=3*RES; px_m2=RES*RES
        if kind=='nb':
            mine=d['mine']; base=(colm|wall|glass)&mine
            u=base.astype(np.uint8); L=int(0.9/RES)|1
            closed=u|cv2.morphologyEx(u,cv2.MORPH_CLOSE,np.ones((1,L),np.uint8))|cv2.morphologyEx(u,cv2.MORPH_CLOSE,np.ones((L,1),np.uint8))
            floor=fill_small(closed>0,300/px_m2)&mine   # (white corridors, stores, stairs enclosed by walls; voids over double-height halls are larger)
            floor=cv2.morphologyEx(floor.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9),np.uint8))>0
            extent=fill_small(floor|wall|glass,1500/px_m2)&mine
        else:
            foot=d['foot']>0; floor=foot.copy(); extent=foot.copy()
        cw=cells(wall); cg=cells(glass)&~cw; cf=cells(floor,th=0.5); ce=cells(extent,th=0.5)
        # outside faces (for brick / render / stone outside and plaster inside)
        outc=~ce
        walls=merge_rects(cw,X0,Z0,G)
        for r in walls:
            vert=(r[3]-r[1])>=(r[2]-r[0]); f=0; best=0.5; dd=0.2
            for k,(xa,za,xb,zb) in enumerate(((r[0]-dd,r[1],r[0],r[3]),(r[2],r[1],r[2]+dd,r[3]),(r[0],r[1]-dd,r[2],r[1]),(r[0],r[3],r[2],r[3]+dd))):
                if (k<2)!=vert: continue
                ia=max(0,int(round((xa-X0)/G))); ib=min(outc.shape[1],int(round((xb-X0)/G))); ja=max(0,int(round((za-Z0)/G))); jb=min(outc.shape[0],int(round((zb-Z0)/G)))
                o=outc[ja:jb,ia:ib].mean() if ib>ia and jb>ja else 1.0
                if o>best: best=o; f=k+1
            r.append(f)
        y=LV[kind][lv]; nxt=LV[kind].get(levels[li+1]) if li+1<len(levels) else None
        lvl={'y':y,'h':round((nxt-y) if nxt is not None else TOPH[kind],2),'walls':walls,'glass':merge_rects(cg,X0,Z0,G),
             'floor':merge_rects(cf,X0,Z0,G),'extent':merge_rects(ce&~cf,X0,Z0,G),'src':lv}
        np.save('out/ext_%s_%s.npy'%(pid,lv),np.packbits(ce)); json.dump({'X0':X0,'Z0':Z0,'G':G,'shape':list(ce.shape)},open('out/ext_%s_%s.json'%(pid,lv),'w'))
        lvl['_ce']=ce; lvl['_g']=(X0,Z0,G)
        P['levels'].append(lvl)
        print(pid,lv,'walls',len(walls),'glass',len(lvl['glass']),'floor',len(lvl['floor']),'voids',len(lvl['extent']))
    # roofs: over each storey's extent where the storey above does not cover it (at the top of that storey)
    for li,L in enumerate(P['levels']):
        ce=L.pop('_ce'); X0,Z0,G=L.pop('_g'); up=None
        if li+1<len(P['levels']):
            U=P['levels'][li+1]; uce=U.get('_ce'); uX0,uZ0,uG=U.get('_g')
            jj,ii=np.mgrid[0:ce.shape[0],0:ce.shape[1]]
            ui=np.clip(((X0+(ii+0.5)*G-uX0)/uG).astype(int),0,uce.shape[1]-1); uj=np.clip(((Z0+(jj+0.5)*G-uZ0)/uG).astype(int),0,uce.shape[0]-1)
            inb=((X0+(ii+0.5)*G-uX0)>=0)&((Z0+(jj+0.5)*G-uZ0)>=0)&((X0+(ii+0.5)*G-uX0)<uce.shape[1]*uG)&((Z0+(jj+0.5)*G-uZ0)<uce.shape[0]*uG)
            up=uce[uj,ui]&inb
        roof=ce&~up if up is not None else ce
        roof=cv2.morphologyEx(roof.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8))>0
        L['roof']=merge_rects(roof,X0,Z0,G)
    OUT['parts'].append(P)
# room names from the drawings' room tags (L00/L01 sheets; the Portora House insets are registered to their true position)
lab=[]
for sheet,off,y in (('L00',(0,0),0.0),('L01',(192,103),3.76)):
    for t in json.load(open('%s_tags.json'%sheet)):
        if not t.get('name') or not re.match(r'^(L0[01]|LB1)_',t['code']): continue
        x=(t['x']+off[0])*0.0508-133.99; z=(t['y']+off[1])*0.0508-167.96
        lab.append([round(x,2),round(z,2),y,t['code'],t['name'],t.get('area')])
OUT['labels']=lab
# stairs as drawn (part-local metres). switch: [x0,z0,x1,z1] with the side the flights start from; straight: bottom side;
# ucurve: centre, inner/outer radius, legs. y0 -> y1 (heights above Level 00).
OUT['stairs']=[
 {'part':'nb0','type':'switch','r':[20.65,-66.2,24.1,-62.9],'side':'S','y0':0,'y1':3.76},
 {'part':'nb0','type':'switch','r':[-47.3,-32.3,-42.6,-27.3],'side':'W','y0':0,'y1':3.76},
 {'part':'nb0','type':'switch','r':[20.9,-37.0,26.5,-34.1],'side':'W','y0':0,'y1':3.76},
 {'part':'nb0','type':'switch','r':[-76.1,-82.7,-72.0,-79.9],'side':'W','y0':0,'y1':3.76},
 {'part':'nb0','type':'ucurve','c':[20.2,-113.6],'ri':2.3,'ro':3.9,'x0':18.2,'y0':0,'y1':3.76,'cut':[18.2,-117.5,24.2,-109.7]},
 {'part':'nb1','type':'switch','r':[-71.0,-129.1,-67.3,-124.3],'side':'E','y0':0,'y1':3.76},
 {'part':'ph','type':'switch','r':[-17.1,-25.3,-14.2,-20.7],'side':'S','y0':0,'y1':3.76},
 {'part':'ph','type':'switch','r':[-17.1,-25.3,-14.2,-20.7],'side':'S','y0':3.76,'y1':8.53},
 {'part':'ph','type':'switch','r':[-8.1,-20.1,-4.6,-14.8],'side':'S','y0':3.76,'y1':8.53},
 {'part':'ph','type':'switch','r':[13.7,-26.1,18.2,-23.4],'side':'W','y0':3.76,'y1':8.53},
 {'part':'ph','type':'switch','r':[-35.5,-9.5,-31.0,-5.8],'side':'N','y0':3.76,'y1':8.53},
 {'part':'ph','type':'straight','r':[3.2,-21.4,4.4,-17.2],'side':'S','y0':0,'y1':3.76}]
js="/* The school, exactly as drawn: walls, glazing, floors per storey (tools/replica/extract.py from the architects' plans). */\n(function (BC) { BC.SCHOOL = "+json.dumps(OUT,separators=(',',':'))+"; })(window.BC = window.BC || {});\n"
open('/home/claude/mrbutlersctf/replica/data/school.js','w').write(js); print(len(js),'bytes', len(lab),'labels')
