# replica walk test: flood-fill from the front entrance with the replica's own collision; which drawn rooms (room tags) are reached
import asyncio, json
from playwright.async_api import async_playwright
JS=r"""
(()=>{ var Rp=BC.replica, W=Rp.W, G=0.3, X0=-180, Z0=-200, NX=Math.round(260/G), NZ=Math.round(260/G);
 function step(x,z,y){ var p={x:x,y:y,z:z}; Rp.pushOut(p); if (Math.abs(p.x-x)>0.05||Math.abs(p.z-z)>0.05) return null; var g=Rp.floorUnder(x,z,y,0.28); if (g>y+0.42||g<y-4) return null; return g; }
 var seen=new Map(), q=[], cells=[];
 function key(i,j,y){ return (i*NZ+j)*128+Math.round((y+30)*2); }
 function push(i,j,y){ var k=key(i,j,y); if(seen.has(k)) return; seen.set(k,1); q.push([i,j,y]); }
 [[-7,24],[-60,-160],[-100,-60],[40,-60]].forEach(function(s){ var i=Math.round((s[0]-X0)/G), j=Math.round((s[1]-Z0)/G); push(i,j,W.groundAt(s[0],s[1])); }); push(Math.round((22.3-X0)/G),Math.round((-60.6-Z0)/G),4.15);
 var n=0;
 while(q.length && n<6e6){ var c=q.pop(); n++; var i=c[0],j=c[1],y=c[2];
   for (var d=0; d<4; d++){ var a=i+[1,-1,0,0][d], b=j+[0,0,1,-1][d]; if(a<0||b<0||a>=NX||b>=NZ) continue; var y2=step(X0+a*G,Z0+b*G,y); if(y2===null) continue; push(a,b,y2); } }
 var R=new Map(); seen.forEach(function(v,k){ var cell=Math.floor(k/128), y=(k%128)/2-30; (R.get(cell)||R.set(cell,[]).get(cell)).push(y); });
 var bad=[];
 W.labels.forEach(function(l){ var ok=false; for (var dx=-2.4; dx<=2.4 && !ok; dx+=G) for (var dz=-2.4; dz<=2.4 && !ok; dz+=G){ var i=Math.round((l[0]+dx-X0)/G), j=Math.round((l[1]+dz-Z0)/G), a=R.get(i*NZ+j); if(a) for(var t=0;t<a.length;t++) if(Math.abs(a[t]-l[2])<0.8){ok=true;break;} } if(!ok) bad.push(l); });
 var out=[]; R.forEach(function(a,cell){ var i=Math.floor(cell/NZ), j=cell%NZ; var f=0; a.forEach(function(y){ if(Math.abs(y)<0.8) f|=1; if(Math.abs(y-3.76)<0.8) f|=2; if(Math.abs(y-8.53)<0.8) f|=4; }); if(f) out.push([+(X0+i*G).toFixed(1),+(Z0+j*G).toFixed(1),f]); });
 return {n:n, bad:bad, labels:W.labels.length, cells:out};
})()
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width':800,'height':500})
        await pg.goto('http://localhost:8765/replica/index.html'); await pg.wait_for_function('window.__state', timeout=120000)
        await pg.evaluate('(p)=>{BC.replica.W.labels=p;}', json.load(open('/tmp/b1pts.json')))
        r = await pg.evaluate(JS)
        print('states',r['n'],'labels',r['labels'],'unreached',len(r['bad']))
        for x in r['bad']: print(x)
        open('/tmp/rreach.json','w').write(json.dumps(r['cells']))
        await b.close()
asyncio.run(main())
