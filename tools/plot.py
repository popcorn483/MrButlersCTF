import json, math, sys, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.patches import Polygon
D=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'layout.json'))
fig,axs=plt.subplots(1,2,figsize=(22,11))
col={'room':'#9ecae1','corr':'#dddddd','stair':'#fdae6b','wc':'#a1d99b','open':'#eeeeee'}
for li,ax in enumerate(axs):
    for p in D['parts'].values():
        a=p['frame'][2]; ca,sa=math.cos(a),math.sin(a)
        L=p['levels'][li] if li<len(p['levels']) else None
        if not L: continue
        for r in L['rects']:
            pts=[(r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3])]
            w=[(p['frame'][0]+x*ca+z*sa, p['frame'][1]-x*sa+z*ca) for x,z in pts]
            ax.add_patch(Polygon(w,fc=col.get(r[4],'#fff'),ec='k',lw=0.3))
        for d in L['doors']:
            x,z=d[0],d[1]; ax.plot(p['frame'][0]+x*ca+z*sa, p['frame'][1]-x*sa+z*ca,'r.',ms=4)
    ax.set_aspect('equal'); ax.invert_yaxis(); ax.set_xlim(-90,75); ax.set_ylim(0,-150); ax.set_title(['L00 (y=-FH)','L01 (y=0)'][li]); ax.grid(alpha=.3)
plt.savefig('layout.png',dpi=55,bbox_inches='tight')
