# real surroundings from OpenStreetMap (osm_key.txt), registered to the architects' north-up site plan, into game-world coords
import json, base64, numpy as np, math, re
T=json.load(open('osm2world.json')); Ai=np.array(T['Ai']); b=np.array(T['b'])
def W(p): s=np.array([p[0]/0.648+1042, p[1]/0.648+1437]); w=Ai@(s-b); return [round(float(w[0]),1), round(float(w[1]),1)]
F={}
for line in open('osm_key.txt'):
    if line.startswith('#') or '|' not in line: continue
    k,name,g=line.strip().split('|'); pts=[tuple(map(float,q.split(','))) for q in g.split()]
    F.setdefault((k,name),[]).append([W(p) for p in pts])
def get(k,name): return F[(k,name)][0]
old=json.load(open('site_data.json'))
# water: the Erne as a channel (half-width 55 m past Portora, 35 m in town), plus Lough Galliagh
river=get('w:river','Erne (centreline)'); town=get('w:river','Erne (centreline, town side)')+[W(p) for p in [(396,37),(466,150),(480,207),(482,262)]]
lakes=[get('w:lake','Lough Galliagh')]
ext,cell,n=720,5,288
xs=-ext+(np.arange(n)+0.5)*cell; X,Z=np.meshgrid(xs,xs)
def segdist(P,A,Bp):
    ax,az=A; bx,bz=Bp; dx,dz=bx-ax,bz-az; L2=dx*dx+dz*dz or 1
    t=np.clip(((P[0]-ax)*dx+(P[1]-az)*dz)/L2,0,1); return np.hypot(P[0]-ax-t*dx,P[1]-az-t*dz)
def extend(pl,d=900):   # carry the river on straight beyond the surveyed ends
    a,b2=np.array(pl[0]),np.array(pl[1]); u=(a-b2)/np.linalg.norm(a-b2); c,d2=np.array(pl[-1]),np.array(pl[-2]); v=(c-d2)/np.linalg.norm(c-d2)
    return [list(a+u*d)]+pl+[list(c+v*d)]
D=np.full(X.shape,1e9)
for pl,hw in [(extend(river),55),(town,35)]:
    for A,Bp in zip(pl,pl[1:]): D=np.minimum(D,segdist((X,Z),A,Bp)-hw)
from matplotlib.path import Path
for poly in lakes:
    pth=Path(poly); inside=pth.contains_points(np.column_stack([X.ravel(),Z.ravel()])).reshape(X.shape)
    dd=np.full(X.shape,1e9)
    for A,Bp in zip(poly,poly[1:]+poly[:1]): dd=np.minimum(dd,segdist((X,Z),A,Bp))
    D=np.minimum(D,np.where(inside,-dd,dd))
# the river's banks from the aerial photographs where they cover (tools/eis/river_build.py): their signed distance replaces the
#  channel model there, blended over 20 m into it at the edge of the photographs' cover
import os
if os.path.exists('/home/claude/sat/mosaic/water_sdf.npy'):   # (the whole map's aerial mosaic, 0.5 m: tools/eis/land_classes.py)
    SD=np.load('/home/claude/sat/mosaic/water_sdf.npy'); M={'x0':-420,'z0':-720,'w':SD.shape[1],'h':SD.shape[0]}
    ii=np.floor((X-M['x0'])*2).astype(int); jj=np.floor((Z-M['z0'])*2).astype(int); ok=(ii>=0)&(jj>=0)&(ii<M['w'])&(jj<M['h'])
    A=np.full(X.shape,np.nan); A[ok]=SD[jj[ok],ii[ok]]
    from scipy import ndimage as ndi
    cov=~np.isnan(A); edge=ndi.distance_transform_edt(cov)*cell; wgt=np.clip(edge/20.0,0,1)
    D=np.where(cov,np.where(np.isnan(A),D,wgt*np.nan_to_num(A)+(1-wgt)*D),D)
q=np.clip(np.round(D/2)+128,0,255).astype(np.uint8)
water=base64.b64encode(q.tobytes()).decode()
feat=dict(old['feat'])
feat['gates']=W((0,0)); feat['boat']=W((60,-200)); feat['castle']=W((-414,-709)); feat['lock']=W((-380,-709))
feat['castleLaneHouse']=W((-327,-287)); feat['willowbridge']=W((-430,-120))
feat['hockey']=W((-190,-430))   # the main field north of the school (proposed astroturf + courts on the site plan)
feat['field']=[W(p) for p in [(-551,-670),(-490,-694),(-395,-437),(-459,-409)]]   # the three north-west rugby pitches
feat['boatclub']=get('w:boatyard','Enniskillen Royal Boat Club'); feat['boathouses']=[get('b:boathouse','Portora Boathouse'),get('b:pavilion','Northridge Boathouse'),get('b:boathouse','ERBC Launch Shed')]
feat['towpath']=get('h:path','Towpath'); feat['boatTrack']=get('h:track','track to boat club'); feat['boatSteps']=get('h:steps','steps to boat club')
feat['mainField']=get('l:pitch','rugby/cricket/athletics field [cricket;soccer;multi;running;rugby_union]'); feat['track']=get('l:track','Galbraith Track')
feat['wood']=get('n:wood','hill woodland (north slope down to river)'); feat['dams']=[get('w:dam','lock/dam')]
out=dict(ext=ext,cell=cell,n=n,water=water,a46=get('h:trunk','Lough Shore Road')+get('h:trunk','Willoughby Place')[1:],castleLane=get('h:unclassified','Castle Lane'),
         gateDrive=get('h:service','school drive (gates->school)'),river=river[::max(1,len(river)//8)][:8],feat=feat,trees=old.get('trees',[]),
         note='Rebuilt 30 Nov 2026 from OpenStreetMap (Overpass) registered to the architects\' north-up Proposed Site Plan (1:1000); world -z is 35 deg west of north.')
open('/home/claude/mrbutlersctf/game/js/site.js','w').write('(function (BC) { BC.SITE = '+json.dumps(out,separators=(',',':'))+'; })(window.BC = window.BC || {});\n')
print('gates',feat['gates'],'boat',feat['boat'],'castle',feat['castle'],'drive end',out['gateDrive'][-1], 'river pts',len(river))
