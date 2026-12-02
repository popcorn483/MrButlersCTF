import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'vb1.py')).read().split("def thick_of")[0])
import numpy as np, math
def treads(cx,cz,rad,col='blk'):
    out=[]
    for o in d['line']:
        if not o['stroke']: continue
        c=o['stroking_color']
        ok = blk(c) if col=='blk' else (isinstance(c,tuple) and len(c)==3 and abs(c[0]-c[1])<0.01 and 0.4<c[0]<0.85)
        if not ok or o['linewidth']>0.4: continue
        (x0,z0),(x1,z1)=[W(x+OX,y+OY) for x,y in (o['pts'][0],o['pts'][-1])]
        if math.hypot((x0+x1)/2-cx,(z0+z1)/2-cz)>rad: continue
        L=math.hypot(x1-x0,z1-z0)
        if 0.9<L<2.6: out.append((round(x0,2),round(z0,2),round(x1,2),round(z1,2),round(L,2),round(math.degrees(math.atan2(z1-z0,x1-x0))%180,1)))
    return out
for nm,(cx,cz,rad) in {'S2':(-76.8,-81.0,4),'S6':(22.5,-111.5,5),'LINK':(-36.5,-93,7)}.items():
    for col in ('blk','grey'):
        T=treads(cx,cz,rad,col)
        from collections import Counter
        C=Counter((t[4],t[5]) for t in T)
        print(nm,col,len(T),C.most_common(6))
