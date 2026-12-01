import asyncio, sys, json
from playwright.async_api import async_playwright
JS=r"""((args)=>{ var Rp=BC.replica,W=Rp.W,C=W.cols; var out=[];
 args.forEach(function(a){ var x=a[0],z=a[1],y=a[2],dx=a[3],dz=a[4],n=a[5];
  for (var k=0;k<n;k++){ var nx=x+dx*0.2, nz=z+dz*0.2, p={x:nx,y:y,z:nz}; Rp.pushOut(p);
    if (Math.abs(p.x-nx)>0.05||Math.abs(p.z-nz)>0.05){ var hit=[]; C.list.forEach(function(c){ if (c.y1 <= y + 0.42 || c.y0 >= y + 1.75) return; var l=C.local(c,nx,nz), qx=Math.max(-c.hw,Math.min(c.hw,l[0])), qz=Math.max(-c.hd,Math.min(c.hd,l[1])); if (Math.hypot(l[0]-qx,l[1]-qz)<0.29) hit.push([c.kind,+c.cx.toFixed(2),+c.cz.toFixed(2),+c.hw.toFixed(2),+c.hd.toFixed(2),+c.y0.toFixed(2),+c.y1.toFixed(2)]); });
      out.push([a,'blocked at',+nx.toFixed(2),+nz.toFixed(2),hit]); return; }
    var g=Rp.floorUnder(nx,nz,y,0.28); if (g>y+0.42||g<y-4){ out.push([a,'floor',+nx.toFixed(2),+nz.toFixed(2),g]); return; }
    x=nx; z=nz; y=g; }
  out.push([a,'ok',+x.toFixed(2),+z.toFixed(2),+y.toFixed(2)]); });
 return JSON.stringify(out); })"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width':800,'height':500})
        await pg.goto('http://localhost:8765/replica/index.html'); await pg.wait_for_function('window.__state', timeout=120000)
        for r in json.loads(await pg.evaluate(JS+'('+sys.argv[1]+')')): print(r)
        await b.close()
asyncio.run(main())
