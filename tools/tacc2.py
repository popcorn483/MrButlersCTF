import asyncio, json
from playwright.async_api import async_playwright
JS = r"""
(()=>{
 var d=BC.Game.debug(), W=d.W, S=BC.SCHOOL, G=0.25, X0=-190, X1=160, Z0=-270, Z1=45, NX=Math.round((X1-X0)/G), NZ=Math.round((Z1-Z0)/G);
 function sup(x,z,y){   // the game's own player collision: from height y, step to (x,z) (up a step, level, or down); the new height, or null
   for (var dy=0.44; dy>=-6; dy-=0.4){ var o={x:x, y:y+dy, z:z, vy:-1}; W.collide(o,0.42,1.7);
     if (Math.abs(o.x-x)>0.06 || Math.abs(o.z-z)>0.06) return null;
     if (o.onGround) return o.y; }
   return null; }
 var seen=new Map(), q=[];
 function key(i,j,y){ return (i*NZ+j)*64 + Math.round((y+20)*2); }
 function push(i,j,y){ var k=key(i,j,y); if (seen.has(k)) return; seen.set(k,1); q.push([i,j,y]); }
 var starts=[[0,20],[-43,-10],[-10,-160],[-90,-100],[70,-100],[-17,-64]];
 starts.forEach(function(s){ var i=Math.round((s[0]-X0)/G), j=Math.round((s[1]-Z0)/G), y=sup(s[0],s[1],W.groundAt(s[0],s[1])+0.3); if(y!==null) push(i,j,y); });
 var n=0;
 while(q.length && n<9e6){ var c=q.pop(); n++; var i=c[0], j=c[1], y=c[2];
   [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(o){ var a=i+o[0], b=j+o[1]; if(a<0||b<0||a>=NX||b>=NZ) return; var x=X0+a*G, z=Z0+b*G; var y2=sup(x,z,y); if (y2===null || y2 < -40) return; push(a,b,y2); }); }
 // reached heights per cell
 var R=new Map(); seen.forEach(function(v,k){ var cell=Math.floor(k/64), y=(k%64)/2-20; var a=R.get(cell); if(!a) R.set(cell,a=[]); a.push(y); });
 var bad=[], GRP={};
 S.parts.forEach(function(p){ var cx=p.frame[0], cz=p.frame[1], an=p.frame[2], ca=Math.cos(an), sa=Math.sin(an);
   p.levels.forEach(function(L,li){ L.rects.forEach(function(r){ if (r[4]==='void') return;
     var xa=Math.min(r[0],r[2])+0.6, xb=Math.max(r[0],r[2])-0.6, za=Math.min(r[1],r[3])+0.6, zb=Math.max(r[1],r[3])-0.6, ok=false;
     for (var lx=xa; lx<=xb && !ok; lx+=0.25) for (var lz=za; lz<=zb && !ok; lz+=0.25){ var x=cx+lx*ca+lz*sa, z=cz-lx*sa+lz*ca; var i=Math.round((x-X0)/G), j=Math.round((z-Z0)/G); var a=R.get(i*NZ+j); if(a) for (var t=0;t<a.length;t++) if (Math.abs(a[t]-L.y)<0.7 || (r[4]==='stair')) { ok=true; break; } }
     var key=p.id+'|'+L.y+'|'+(r[4]==='room'||r[4]==='wc'?(r[5]||r.join()):r.join()); if(!GRP[key]) GRP[key]={ok:false,big:0,info:[p.id, L.y, r[4], r[5]||'', r.slice(0,4).map(function(v){return +(+v).toFixed(1)})]}; GRP[key].ok=GRP[key].ok||ok; GRP[key].big=Math.max(GRP[key].big,Math.min(xb-xa,zb-za)); }); }); });
 Object.keys(GRP).forEach(function(k){ var g=GRP[k]; if(!g.ok && g.big>0) bad.push(g.info); });
 var probe=[[-28.04,-118.88],[-24.8,-117.83],[-22.35,-112.81],[-25.11,-109.84],[-26.81,-115.07]].map(function(p){var i=Math.round((p[0]-X0)/G), j=Math.round((p[1]-Z0)/G); return [p, R.get(i*NZ+j)||null];});
 return {states:n, bad:bad, probe:probe};
})()
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width':800,'height':500})
        await pg.goto('http://localhost:8765/game/index.html'); await pg.wait_for_selector('[data-new="1"]', timeout=60000)
        await pg.click('[data-new="1"]'); await pg.wait_for_timeout(500); await pg.keyboard.press('Space'); await pg.wait_for_timeout(500)
        await pg.fill('#crName','Neo'); await pg.click('#crDone'); await pg.wait_for_timeout(800)
        r = await pg.evaluate(JS)
        print('states', r['states']); print(len(r['bad']), 'unreachable')
        for x in r['bad']: print(x)
        for x in r['probe']: print('probe', x)
        await b.close()
asyncio.run(main())
