import json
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
EXTRA={'nb0':{-5.4:{'rects':[[19,-64,24,-58.5,'stair','W'],[-49.5,-35,-43,-27.5,'stair','N'],[-49.5,-40,-42.4,-35,'corr']],'doors':[[-50,-31,2.4]]},
              0.0:{'rects':[[19,-64,24,-58.5,'void'],[-49.5,-35,-43,-27.5,'void'],[-49.5,-39,-42.4,-35,'corr'],[-42.4,-39,-36.6,-35,'hole'],[-45,-47,-30,-39,'corr'],[-42.5,-58,-30,-47,'corr'],[12,-35.5,22,-34.75,'corr']],
                   'doors':[[-39.5,-39,3.4],[-34,-58,6],[-45,-44,1.8],[17,-34.75,3]]}},
       'nb1':{-5.4:{'rects':[[-68.5,-129,-64,-121.5,'stair','E']],'doors':[]},0.0:{'rects':[[-68.5,-129,-64,-121.5,'void'],[-64,-129,-62.5,-121,'corr']],'doors':[]}}}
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
