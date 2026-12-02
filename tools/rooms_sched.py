import re, json, sys, collections
def words(f):
    h=open(f).read()
    return [(float(a),float(b),float(c),float(d),t) for a,b,c,d,t in re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>',h)]
def schedule(f):
    W=words(f); out=[]
    for hd in [w for w in W if w[4]=='Department']:
        hy=hd[1]; hrow=[w for w in W if abs(w[1]-hy)<1.0]
        nm=[w for w in hrow if w[4]=='Name' and w[0]<hd[0]]
        if not nm: continue
        nm=max(nm,key=lambda w:w[0]); lo=nm[0]-80; hi=hd[0]+260
        levs=[w for w in W if w[4]=='Level' and lo<w[0]<hi and hy+2<w[1]<hy+1500]
        rows=[]
        for lw in levs:
            row=sorted([w for w in W if abs(w[1]-lw[1])<0.6 and lo<=w[0]<hi],key=lambda w:w[0])
            rows.append((lw,row))
        # the department column starts where most rows have a gap of more than 6 pt before a token
        starts=collections.Counter()
        for lw,row in rows:
            pre=[w for w in row if w[0]<lw[0]]
            for a,b in zip(pre,pre[1:]):
                if b[0]-a[2]>6: starts[round(b[0])]+=1
        if not starts: continue
        xd=starts.most_common(1)[0][0]-1
        for lw,row in rows:
            name=' '.join(w[4] for w in row if w[0]<xd); dept=' '.join(w[4] for w in row if xd<=w[0]<lw[0])
            after=[w for w in row if w[0]>lw[0]]; lev='Level '+(after[0][4] if after else '')
            m=re.search(r'(\d+)\s*m²',' '.join(w[4] for w in after[1:]))
            out.append({'name':name,'dept':dept,'level':lev,'area':int(m.group(1)) if m else None,'y':round(lw[1],1)})
    return out
if __name__=='__main__':
    for f in sys.argv[1:]:
        S=schedule(f); print(f, len(S)); print(S[:4], S[-3:]); json.dump(S,open('/home/claude/rooms/'+f.split('/')[-1].replace('.html','')+'_sched.json','w'))
