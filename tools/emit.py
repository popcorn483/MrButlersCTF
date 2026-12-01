import json, os
D=json.load(open('layout.json'))
MAP={'L00_076':'rm_ict1','L01_055':'rm_ict2','L01_013':'rm_comp','L00_097':'rm_td','L00_081':'rm_store','L00_059':'rm_phys1','L00_065':'rm_phys2',
 'L00_061':'rm_chem','L00_064':'rm_bio','L00_034':'rm_music','L00_SPH':'rm_sports','L00_041':'rm_dining','L00_078':'rm_foyer','L00_001':'rm_admin',
 'LB1_130':'rm_eng1','LB1_116':'rm_mfl','LB1_138':'rm_hist','LB1_134':'rm_geo1','LB1_137':'rm_geo2','LB1_140':'rm_geo3','L01_050':'rm_maths1',
 'LB1_117':'rm_maths2','LB1_118':'rm_maths3','L01_056':'rm_pol','LB1_122':'rm_bus1','LB1_145':'rm_bus2','L01_036':'rm_art'}
FURN={'rm_td':'workshop','rm_store':'workshop','rm_art':'art','rm_chem':'lab','rm_ict1':'ict','rm_ict2':'ict','rm_comp':'ict','rm_phys2':'lab'}
TALL={'rm_sports':2,'L00_011':2,'rm_dining':1.6}
# stair cores from the plans (schedule areas ~14 and ~30 m2), the visitor-court stair down to Level 00, shared doors
# visitor entrance (consultation video): at the head of the court an open porch 4 m deep under a black soffit; at its back the glazed
# visitor doors into the foyer, an open hall right through to the courtyard (as seen through the doors in the video); the top of the stair
# core ('UP FROM LEVEL SH00') opens off it; the staff room is off its west side with its own door
import pdfplumber, re, math
RES=0.0254; IDT={}
for _y,_f,_o in ((-5.4,'L00.pdf',(0,0)),(0.0,'L01.pdf',(384,206))):
    with pdfplumber.open(_f) as _pdf:
        IDT[_y]=[((w['x0']+w['x1'])/2*200/72+_o[0],(w['top']+w['bottom'])/2*200/72+_o[1],(w['x1']-w['x0'])>(w['bottom']-w['top']),w['text'])
                 for w in _pdf.pages[0].extract_words() if re.match(r'^ID\d{2}-\d{3,4}',w['text'])]
XMAN={'nb0':{-5.4:[[-78.4,-87.4,2.0],[-46.0,-74.75,1.5],[-42.22,-74.75,1.5]]}}   # kitchen service doors (west wall); the open arches either side of the WC lobby off the dining hall
EXTRA={'nb0':{-5.4:{'rects':[[20.65,-66.2,24.1,-62.9,'stair','S'],[20.65,-62.9,24.1,-59.7,'corr'],[20.9,-37.0,26.5,-34.1,'stair','W'],[-47.3,-32.3,-42.6,-27.3,'stair','W'],[-49.5,-40,-42.4,-33.2,'corr']],'doors':[[-50,-31,2.4]]},
              0.0:{'rects':[[20.65,-66.2,24.1,-62.9,'void'],[20.65,-62.9,24.1,-59.7,'corr'],[20.9,-37.0,26.5,-34.1,'void'],[-47.3,-32.3,-42.6,-27.3,'void'],[-49.5,-35,-42.4,-33.2,'corr'],[-49.5,-39,-42.4,-35,'corr'],[-42.4,-39,-36.6,-35,'hole'],[-45,-47,-30,-39,'corr'],[-42.5,-58,-30,-47,'corr'],[12,-35.5,22,-34.75,'corr']],
                   'doors':[[-39.5,-39,3.4],[-34,-58,6],[-45,-44,1.8],[17,-34.75,3]]}},
       'nb1':{-5.4:{'rects':[[-71.0,-129.1,-67.3,-124.3,'stair','E']],'doors':[]},0.0:{'rects':[[-71.0,-129.1,-67.3,-124.3,'void'],[-67.3,-129.1,-64.5,-124.3,'corr']],'doors':[]}}}
for fid,p in D['parts'].items():   # the tracer's own stair fragments become plain floor; real stair cores come from EXTRA
    for L in p['levels']:
        L['rects']=[r for r in L['rects'] if r[4]!='void']
        for r in L['rects']:
            if r[4]=='stair': r[4]='corr'; r[5]=''
def sub(r,c):   # rect r minus rect c -> up to four pieces (same labels)
    x0,z0,x1,z1=r[:4]; a0,b0,a1,b1=c[:4]
    if a0>=x1 or a1<=x0 or b0>=z1 or b1<=z0: return [r]
    out=[]
    if b0>z0: out.append([x0,z0,x1,b0]+r[4:])
    if b1<z1: out.append([x0,b1,x1,z1]+r[4:])
    if a0>x0: out.append([x0,max(z0,b0),a0,min(z1,b1)]+r[4:])
    if a1<x1: out.append([a1,max(z0,b0),x1,min(z1,b1)]+r[4:])
    return [q for q in out if q[2]-q[0]>=0.5 and q[3]-q[1]>=0.5]
for fid,p in D['parts'].items():
    for L in p['levels']:
        ex=EXTRA.get(fid,{}).get(L['y'])
        if ex:
            for c in ex['rects']:
                L['rects']=[q for r in L['rects'] for q in sub(r,c)]
            L['rects']+=[r for r in ex['rects'] if r[4]!='hole']; L['doors']+=ex['doors']
# the visitor court is open ground at Portora House level: nothing of the lower floor may sit under it (it cut a hole in the court)
for L in D['parts']['nb0']['levels']:
    if L['y']<0: L['rects']=[r for r in L['rects'] if r[4]=='stair' or not (r[1]>=-35.01 and r[2]<=-35.5 and r[0]>=-51)]
# ...and nothing of the upper floor either: the court and the open entrance porch at its head are outdoors (a room strip here walled the porch shut)
COURT=[-50,-35.1,-36.6,-5.5,'x']; PORCH=[-42.4,-39,-36.6,-35.1,'x']
for L in D['parts']['nb0']['levels']:
    if L['y']==0:
        for c in (COURT,PORCH): L['rects']=[q for r in L['rects'] for q in (sub(r,c) if r[4] not in ('stair','void') and r not in EXTRA['nb0'][0.0]['rects'] else [r])]
# interior walls traced from the drawings (walls_gen.py): attached per level; nothing traced inside the spaces opened up on purpose
# (EXTRA: the entrance porch, foyer and stair lobby, stair cores), and the drawn doorways
WJ=json.load(open('walls.json')) if os.path.exists('walls.json') else {}
def inside(w,r,m=0.3):
    cx=(w[0]+w[2])/2; cz=(w[1]+w[3])/2; return r[0]+m<cx<r[2]-m and r[1]+m<cz<r[3]-m
for fid,p in D['parts'].items():
    for L in p['levels']:
        key='%.1f'%float(L['y']); T=WJ.get(fid,{}).get(key) or WJ.get(fid,{}).get(str(int(L['y'])) if float(L['y'])==int(L['y']) else key)
        if not T: continue
        keep=[r for r in EXTRA.get(fid,{}).get(L['y'],{}).get('rects',[]) if r[4] in ('corr','void','stair','hole')]
        L['walls']=[w for w in T['walls'] if not any(inside(w,r) for r in keep)]
        if fid=='nb0': L['walls']=[w for w in L['walls'] if not any(inside(w,r,0.0) for r in (COURT,PORCH))]
        # the entrance side of every stair core is open (the flights start and finish there): cut it through the traced walls
        for r in EXTRA.get(fid,{}).get(-5.4,{}).get('rects',[]):
            if r[4]!='stair': continue
            sd=r[5]; cx=(r[0]+r[2])/2; cz=(r[1]+r[3])/2
            d={'N':[cx,r[1],r[2]-r[0]-0.4],'S':[cx,r[3],r[2]-r[0]-0.4],'W':[r[0],cz,r[3]-r[1]-0.4],'E':[r[2],cz,r[3]-r[1]-0.4]}[sd]
            o={'N':[0,-0.9],'S':[0,0.9],'W':[-0.9,0],'E':[0.9,0]}[sd]
            for dd in (d,[d[0]+o[0],d[1]+o[1],d[2]]):
                if dd not in L['doors']: L['doors'].append(dd)
        L['gaps']=T['gaps']
        # internal door tags (IDxx-nnnn) sit in the wall at each door on the drawings: open a door there in the traced wall
        ang=p['frame'][2]; ca,sa=math.cos(ang),math.sin(ang); nid=0
        for (sx,sy,wide,txt) in IDT.get(L['y'],[]):
            wx=sx*RES-133.99; wz=sy*RES-167.96; lx=wx*ca-wz*sa; lz=wx*sa+wz*ca
            best=None
            for w in L['walls']:
                if not (w[0]-0.7<=lx<=w[2]+0.7 and w[1]-0.7<=lz<=w[3]+0.7): continue
                vert=(w[3]-w[1])>(w[2]-w[0])
                if ang==0 and vert==wide: continue      # tag text runs along its wall
                px=(w[0]+w[2])/2 if vert else min(max(lx,w[0]),w[2]); pz=min(max(lz,w[1]),w[3]) if vert else (w[1]+w[3])/2
                d=(px-lx)**2+(pz-lz)**2
                if best is None or d<best[0]: best=(d,px,pz)
            if best and not any(abs(q[0]-best[1])<0.8 and abs(q[1]-best[2])<0.8 for q in L['doors']):
                L['doors'].append([round(best[1],2),round(best[2],2),1.4]); nid+=1
        print(fid,L['y'],'tagged inner doors',nid)
        # untagged outside doors read off the drawing by eye (double doors with leaves shown, no EDxx tag)
        for d in XMAN.get(fid,{}).get(L['y'],[]):
            if d not in L['doors']: L['doors'].append(d)
        for d in T.get('xdoors',[]):   # outside doors found on the drawing
            if d not in L['doors']: L['doors'].append(d)
        # doorways on the drawings are real door widths (about 0.9 m); trim 0.2 m off every free wall end (one that meets no other
        # wall) so a player fits through; corners and T-junctions stay closed
        WS=L['walls']
        def near_other(px,pz,me):
            for q in WS:
                if q is me: continue
                if q[0]-0.25<=px<=q[2]+0.25 and q[1]-0.25<=pz<=q[3]+0.25: return True
            return False
        out=[]
        for w in WS:
            w=list(w); vert=(w[3]-w[1])>(w[2]-w[0]); cx=(w[0]+w[2])/2; cz=(w[1]+w[3])/2
            if vert:
                if not near_other(cx,w[1],w): w[1]+=0.2
                if not near_other(cx,w[3],w): w[3]-=0.2
            else:
                if not near_other(w[0],cz,w): w[0]+=0.2
                if not near_other(w[2],cz,w): w[2]-=0.2
            if max(w[2]-w[0],w[3]-w[1])>=0.3: out.append([round(v,2) for v in w])
        L['walls']=out
# the walls exactly as drawn (exact_walls.py): every wall body and pane of glazing of the colour plans replaces the traced pieces
if os.path.exists('walls_exact.json'):
    WX=json.load(open('walls_exact.json'))
    for fid,p in D['parts'].items():
        for L in p['levels']:
            E=WX.get(fid,{}).get(str(float(L['y'])))
            if not E: continue
            L['xw']=[[round(v,3) for v in r[:4]]+[r[4]] for r in E['rects']]; L['xg']=[[round(v,3) for v in r[:4]] for r in E['glass']]
            L.pop('walls',None); L['gaps']=[]
            # nothing drawn inside a stair core or a stairwell (balustrades, flight edges): the game builds the stair itself
            ST=[r for r in EXTRA.get(fid,{}).get(L['y'],{}).get('rects',[]) if r[4] in ('stair','void')]
            ins=lambda w,r:r[0]+0.12<(w[0]+w[2])/2<r[2]-0.12 and r[1]+0.12<(w[1]+w[3])/2<r[3]-0.12
            L['xw']=[w for w in L['xw'] if not any(ins(w,r) for r in ST)]; L['xg']=[w for w in L['xg'] if not any(ins(w,r) for r in ST)]
parts=[]
for fid,p in D['parts'].items():
    tall=[]
    for L in p['levels']:
        for r in L['rects']:
            if len(r)>5 and r[5] in MAP: r[5]=MAP[r[5]]
            if len(r)>5 and r[5] in FURN:
                if len(r)>6: r[6]=FURN[r[5]]
                else: r.append(FURN[r[5]])
            if len(r)>5 and r[5] in TALL and L['y']<0: tall.append([r[0],r[1],r[2],r[3],round(5.4*TALL[r[5]],2)])
        # tall halls: nothing on the floor above them
    for L in p['levels']:
        if L['y']>=0 and tall:
            L['rects']=[r for r in L['rects'] if not any(r[0]<t[2] and r[2]>t[0] and r[1]<t[3] and r[3]>t[1] for t in tall)]
    parts.append({'id':fid,'frame':p['frame'],'style':'new','levels':p['levels'],'tall':tall})
js="/* Generated from the architects' drawings ERGS-IEA-G-(00)-00-1401 (Level 00) and -01-1402 (Level 01), 1:200 @ A0,\n   by tracing every room's fill and wall line (see tools in the repo notes). Rects are on the 0.5 m grid in each wing's frame. */\n"
js+="(function (BC) { BC.PLAN = "+json.dumps({'parts':parts},separators=(',',':'))+"; })(window.BC = window.BC || {});\n"
open('/home/claude/mrbutlersctf/game/js/plan.js','w').write(js)
print(len(js),'bytes', sum(len(L['rects']) for p in parts for L in p['levels']),'rects')
