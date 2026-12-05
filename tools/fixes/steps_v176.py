# v176: staircases of crumbs - the main block's sheets draw the turned wing's walls too, and where the wing's own reading missed a
#  wall the main block's raster reading stood in for it as a staircase of little squares (the user's "random windows" at Level 00
#  (-33.1, -92.9) was one; v171 fixed it). Found everywhere now: clusters of small pieces in the main block's data that line up
#  straight in the wing's frame. Each is taken out and built straight, in the wing's frame, as the wall or glazing it stood for
#  (the B1 changing rooms' glazed south front, 6 bays; walls by the B1 east stair; two lengths of glazing on Levels B1 and 00).
#  And the other way: the wing's sheets draw the main block's walls where they meet, and the same happened there
import json, math, sys
P='/home/claude/mrbutlersctf/replica/data/school.js'
s=open(P).read(); i=s.index('BC.SCHOOL = ')+12; j=s.rindex('; })'); S=json.loads(s[i:j])
PART={p['id']:p for p in S['parts']}
def run(SRC, DST, ML):
  a1=(PART[DST].get('ang',0) or 0)-(PART[SRC].get('ang',0) or 0); c1,s1=math.cos(a1),math.sin(a1)
  def w2l(X,Z): return (X*c1 - Z*s1, X*s1 + Z*c1)   # (SRC's frame -> DST's frame)
  def touch(a,b,e=0.06): return a[0]<=b[2]+e and b[0]<=a[2]+e and a[1]<=b[3]+e and b[1]<=a[3]+e
  res=[]
  for y in (-4.15,0.0,4.15):
      L=[L for L in PART[SRC]['levels'] if abs(L['y']-y)<0.01][0]; L1=[L for L in PART[DST]['levels'] if abs(L['y']-y)<0.01][0]
      items=[('walls',k,r) for k,r in enumerate(L['walls'])]+[('glass',k,r) for k,r in enumerate(L['glass'])]
      cand=[t for t in items if min(t[2][2]-t[2][0],t[2][3]-t[2][1])<=0.16 and max(t[2][2]-t[2][0],t[2][3]-t[2][1])<=ML]
      seen=set()
      for t in cand:
          if (t[0],t[1]) in seen: continue
          cl=[t]; seen.add((t[0],t[1])); q=[t]
          while q:
              a=q.pop()
              for u in cand:
                  if (u[0],u[1]) not in seen and touch(a[2],u[2]): seen.add((u[0],u[1])); cl.append(u); q.append(u)
          if len(cl)<5: continue
          pts=[]
          for tt in cl:
              r=tt[2]
              for (x,z) in ((r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3])): pts.append(w2l(x,z))
          xs=[p[0] for p in pts]; zs=[p[1] for p in pts]; bw=max(xs)-min(xs); bd=max(zs)-min(zs)
          xs0=[tt[2][0] for tt in cl]+[tt[2][2] for tt in cl]; zs0=[tt[2][1] for tt in cl]+[tt[2][3] for tt in cl]
          b0w=max(xs0)-min(xs0); b0d=max(zs0)-min(zs0)
          L1v=max(bw,bd); T1=min(bw,bd); T0=min(b0w,b0d)
          if not (T1<0.5 and L1v>1.0 and T0>0.4): continue
          # the strip in the wing's frame
          box=[min(xs),min(zs),max(xs),max(zs)]
          cov=0; n=0
          alx = bw>=bd
          for k2 in range(21):
              u=(box[0]+(box[2]-box[0])*k2/20) if alx else (box[1]+(box[3]-box[1])*k2/20); n+=1
              hit=False
              for r in L1['walls']+L1['glass']+L1['doors']:
                  if alx:
                      if r[0]-0.05<=u<=r[2]+0.05 and r[3]>=box[1]-0.35 and r[1]<=box[3]+0.35: hit=True; break
                  else:
                      if r[1]-0.05<=u<=r[3]+0.05 and r[2]>=box[0]-0.35 and r[0]<=box[2]+0.35: hit=True; break
              cov+=hit
          gl=sum(1 for tt in cl if tt[0]=='glass')>len(cl)/2
          res.append({'y':y,'n':len(cl),'ids':[[tt[0],tt[1]] for tt in cl],'box1':[round(v,3) for v in box],'cov':round(cov/n,2),'glass':gl,'len':round(L1v,2),'thick':round(T1,2),
                      'world':[round((min(xs0)+max(xs0))/2,2),round((min(zs0)+max(zs0))/2,2)]})
  drop={}
  for r in res:
      L1=[L for L in PART[DST]['levels'] if abs(L['y']-r['y'])<0.01][0]; b=r['box1']; alx=(b[2]-b[0])>=(b[3]-b[1])
      t=0.1 if r['glass'] else 0.25; c=((b[1]+b[3])/2) if alx else ((b[0]+b[2])/2)
      piece=[round(b[0],3),round(c-t/2,3),round(b[2],3),round(c+t/2,3)] if alx else [round(c-t/2,3),round(b[1],3),round(c+t/2,3),round(b[3],3)]
      if r['cov'] < 0.8: (L1['glass'] if r['glass'] else L1['walls']).append(piece+[1 if r['glass'] else 0])   # (where the other part has it already, the copy just goes)
      for k,ix in r['ids']: drop.setdefault((r['y'],k),set()).add(ix)
      print(SRC, '->', DST, 'straightened' if r['cov'] < 0.8 else 'dropped (a copy)', r['y'], r['world'], 'glass' if r['glass'] else 'wall', r['len'], 'm')
  for (y,k),ixs in drop.items():
      L=[L for L in PART[SRC]['levels'] if abs(L['y']-y)<0.01][0]; L[k]=[w for n2,w in enumerate(L[k]) if n2 not in ixs]

run('nb0', 'nb1', 1.0); run('nb1', 'nb0', 1.0); run('nb1', 'nb0', 2.5)   # (the wing's copies: raster rows up to 2.5 m long)
open(P,'w').write(s[:i]+json.dumps(S,separators=(',',':'))+s[j:])
