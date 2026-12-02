import sys; __file__='/home/claude/plans/vec/stairs_b1.py'
exec(open(__file__).read().split('for nm,')[0])
def lines_in(cx,cz,rad,ang=0.0,minL=0.3,maxL=3.0):
    out=[]
    for o in d['line']:
        if not o['stroke'] or o['linewidth']>0.4: continue
        c=o['stroking_color']; kind='blk' if blk(c) else ('grey' if isinstance(c,tuple) and len(c)==3 and abs(c[0]-c[1])<0.01 else 'col')
        (x0,z0),(x1,z1)=[toL(ang,*W(x+OX,y+OY)) for x,y in (o['pts'][0],o['pts'][-1])]
        cxl,czl=toL(ang,cx,cz)
        if max(abs(x0-cxl),abs(x1-cxl),abs(z0-czl),abs(z1-czl))>rad: continue
        L=math.hypot(x1-x0,z1-z0)
        if minL<L<maxL: out.append((kind,round(min(x0,x1),2),round(min(z0,z1),2),round(max(x0,x1),2),round(max(z0,z1),2)))
    return out
if __name__=='__main__':
    cx,cz,rad,ang=map(float,sys.argv[1:5])
    for l in sorted(set(lines_in(cx,cz,rad,ang))): print(l)
