# add corrections: python3 cr.py nb0 -5.4 add x0 z0 x1 z1 [add x0 z0 x1 z1 ...]
import json, sys
C=json.load(open('corrections.json')); pid=sys.argv[1]; y=str(float(sys.argv[2])); a=sys.argv[3:]
while a:
    k=a[0]; r=[float(v) for v in a[1:5]]; a=a[5:]
    C.setdefault(pid,{}).setdefault(y,{}).setdefault(k,[]).append(r)
json.dump(C,open('corrections.json','w'),indent=0)
print({k:len(v) for k,v in C[pid][y].items()})
