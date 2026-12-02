# room tags on a vector plan: code (e.g. LB1_027) with the name lines above it and the area below, as placed on the drawing
import pdfplumber, re
def tags(pdf, OX, OY, region, codere=r'^L(B1|00|01)_\d{3}[a-z]?$'):
    pg=pdfplumber.open(pdf).pages[0]
    ws=pg.extract_words(keep_blank_chars=False, use_text_flow=False, extra_attrs=['size'])
    ws=[w for w in ws if region[0]<=w['x0']+OX<=region[2] and region[1]<=w['top']+OY<=region[3]]
    out=[]
    for w in ws:
        if not re.match(codere,w['text']): continue
        cx=(w['x0']+w['x1'])/2; cy=w['bottom']
        # lines of text below the code, same size, centred on it, within ~4 lines
        below=[v for v in ws if v is not w and v['top']>=w['bottom']-0.6 and v['top']<w['bottom']+18 and abs((v['x0']+v['x1'])/2-cx)<18 and not re.match(codere,v['text'])]
        rows=[]
        for v in sorted(below,key=lambda v:(v['top'],v['x0'])):
            if rows and abs(rows[-1][0]['top']-v['top'])<1.2: rows[-1].append(v)
            else: rows.append([v])
        name=[]; area=None; last=w['bottom']
        for r in rows:
            if r[0]['top']-last>6: break
            t=' '.join(v['text'] for v in sorted(r,key=lambda v:v['x0']))
            if 'm²' in t or 'm2' in t:
                m=re.search(r'([\d.]+)',t); area=float(m.group(1)) if m else None; break
            name.append(t); last=r[0]['bottom']
        out.append({'code':w['text'],'name':' '.join(name).strip(),'area':area,'X':cx+OX,'Y':(w['top']+w['bottom'])/2+OY})
    return out
if __name__=='__main__':
    T=tags('/home/claude/vec/b1.pdf',1685.16,-1192.08,(650,250,2350,1650))
    for t in T: print(t)
    print(len(T))
