# walk audit: flood-fill on foot from the grounds (no seeds inside, no drops over 0.6 m), then a plan of every storey drawn from the
# collision data itself: reached floor green, floor you can't get to red, holes dark, walls black, glazing blue, furniture brown,
# stairs yellow, door leaves cyan, room names.  python3 raudit.py OUTDIR
import asyncio, json, sys, base64, os
from playwright.async_api import async_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/audit'
os.makedirs(OUT, exist_ok=True)
JS = r"""
(()=>{ var Rp=BC.replica, W=Rp.W, C=W.cols, G=window.__G||0.3, X0=-180, Z0=-200, NX=Math.round(300/G), NZ=Math.round(300/G);
 var CUR=null;
 function step(x,z,y){   // walk there from the current cell the way the game moves you: small substeps, pushed out of walls, up steps
   var p={x:CUR[0],y:y,z:CUR[1]}, n=6, dx=(x-CUR[0])/n, dz=(z-CUR[1])/n;
   for (var s=0;s<n;s++){ p.x+=dx; p.z+=dz; Rp.pushOut(p); var g=Rp.floorUnder(p.x,p.z,p.y,0.28); if (g>p.y && g<=p.y+0.42) p.y=g; }
   if (Math.abs(p.x-x)>0.06||Math.abs(p.z-z)>0.06) return null;
   var g2=Rp.floorUnder(x,z,p.y,0.28); if (g2<p.y-0.6 || g2>p.y+0.42) return null; return p.y>g2?g2:p.y; }   // (never inside the ground)
 if (window.__seal) { (BC.SCHOOL.parts||[]).forEach(function(P){ if (window.__seal.indexOf(P.id)<0) return; var Wp=W.parts[P.id].W, ang=W.parts[P.id].ang||0;
     (BC.SCHOOL.stairs||[]).forEach(function(st){ if(st.part!==P.id||!st.ext) return; var d=st.r, c=Wp((d[0]+d[2])/2,(d[1]+d[3])/2); C.add(c[0],c[1],(d[2]-d[0])/2+0.3,(d[3]-d[1])/2+0.3,ang,-10,30,1); });
     (window.__sealx||[]).forEach(function(d){ var c=Wp((d[0]+d[2])/2,(d[1]+d[3])/2); C.add(c[0],c[1],(d[2]-d[0])/2,(d[3]-d[1])/2,ang,-10,30,1); });
     P.levels.forEach(function(L){ (L.doors||[]).forEach(function(d){ var c=Wp((d[0]+d[2])/2,(d[1]+d[3])/2); C.add(c[0],c[1],(d[2]-d[0])/2+0.05,(d[3]-d[1])/2+0.05,ang,L.y-0.3,L.y+3.2,1); }); }); }); }
 var ENT=[]; function inP(pid,x,z,y){ var P=BC.SCHOOL.parts.filter(function(q){return q.id===pid})[0]; for(var li=0;li<P.levels.length;li++){ var L=P.levels[li]; if(Math.abs(L.y-y)>0.45) continue; for(var k=0;k<L.floor.length;k++){ var f=L.floor[k]; if(x>=f[0]&&x<=f[2]&&z>=f[1]&&z<=f[3]) return true; } } return false; }
 var seen=new Map(), q=[];
 function key(i,j,y){ return (i*NZ+j)*256+Math.round((y+40)*4); }
 function push(i,j,y){ var k=key(i,j,y); if(seen.has(k)) return; seen.set(k,1); q.push([i,j,y]); }
 [[-7,24],[-60,-160],[-100,-60],[40,-60],[-30,60]].forEach(function(s){ var i=Math.round((s[0]-X0)/G), j=Math.round((s[1]-Z0)/G); push(i,j,W.groundAt(s[0],s[1])); });
 var n=0;
 while(q.length && n<4e7){ var c=q.pop(); n++; var i=c[0],j=c[1],y=c[2];
   CUR=[X0+i*G,Z0+j*G]; for (var d=0; d<4; d++){ var a=i+[1,-1,0,0][d], b=j+[0,0,1,-1][d]; if(a<0||b<0||a>=NX||b>=NZ) continue; var y2=step(X0+a*G,Z0+b*G,y); if(y2===null) continue; if(window.__entry && !seen.has(key(a,b,y2))){ var e=window.__entry, nx=X0+a*G, nz=Z0+b*G; if(inP(e,nx,nz,y2) && !inP(e,CUR[0],CUR[1],y)) ENT.push([+CUR[0].toFixed(1),+CUR[1].toFixed(1),+y.toFixed(2),+nx.toFixed(1),+nz.toFixed(1),+y2.toFixed(2)]); } push(a,b,y2); } }
 var R=new Map(); seen.forEach(function(v,k){ var cell=Math.floor(k/256), y=(k%256)/4-40; (R.get(cell)||R.set(cell,[]).get(cell)).push(y); });
 function reached(x,z,Y){ var i=Math.round((x-X0)/G), j=Math.round((z-Z0)/G), a=R.get(i*NZ+j); if(!a) return false; for(var t=0;t<a.length;t++) if(Math.abs(a[t]-Y)<0.5) return true; return false; }
 var Z=window.__zoom, BX0=Z?Z[1]:-118, BX1=Z?Z[3]:48, BZ0=Z?Z[2]:-162, BZ1=Z?Z[4]:38, S=Z?Z[5]:6;
 var LEVELS=Z?[[Z[0],'zoom']]:[[-4.15,'B1'],[0,'L00'],[2.81,'PH ground'],[4.15,'L01'],[7.58,'PH first']];
 var ODD=[]; if (window.__entry){ var e=window.__entry, P=BC.SCHOOL.parts.filter(function(q){return q.id===e})[0], FP=[];
   P.levels.forEach(function(L){ FP=FP.concat(L.floor, L.walls, L.glass); });
   var STR=(BC.SCHOOL.stairs||[]).filter(function(st){return st.part===e;}).map(function(st){return st.r;});
   function inR(A,x,z,m){ for(var k=0;k<A.length;k++){ var f=A[k]; if(x>=f[0]-m&&x<=f[2]+m&&z>=f[1]-m&&z<=f[3]+m) return true; } return false; }
   seen.forEach(function(v,k){ var cell=Math.floor(k/256), y=(k%256)/4-40, i=Math.floor(cell/NZ), j=cell%NZ, x=X0+i*G, z=Z0+j*G;
     if (!inR(FP,x,z,-0.05)) return; if (inP(e,x,z,y)) return; if (inR(STR,x,z,0.4)) return; ODD.push([+x.toFixed(1),+z.toFixed(1),+y.toFixed(2)]); }); }
 var out={odd:ODD, ent:ENT, n:n, maps:[], unreached:[], stairs:[], probes:[]};
 function hs(x,z){ var o=[]; for(var dx=-0.3;dx<=0.31;dx+=0.3) for(var dz=-0.3;dz<=0.31;dz+=0.3){ var i=Math.round((x+dx-X0)/G), j=Math.round((z+dz-Z0)/G), a=R.get(i*NZ+j); if(a) a.forEach(function(y){ y=+y.toFixed(2); if(o.indexOf(y)<0) o.push(y); }); } return o.sort(function(a,b){return a-b;}); }
 (BC.SCHOOL.stairs||[]).forEach(function(st,i){ if(st.type==='flat') return; var Wp=W.parts[st.part].W, pts=[];
   if(st.type==='ucurve'){ var c=st.c; pts=[['foot',st.x0-0.6,c[1]+(st.ri+st.ro)/2],['leg1',st.x0+0.5,c[1]+(st.ri+st.ro)/2],['arc',c[0]+(st.ri+st.ro)/2,c[1]],['leg2',st.x0+0.5,c[1]-(st.ri+st.ro)/2],['head',st.x0-0.6,c[1]-(st.ri+st.ro)/2]]; }
   else { var r=st.r, xa=r[0], za=r[1], xb=r[2], zb=r[3], d=st.side, along=(d==='W'||d==='E'), Lr=along?xb-xa:zb-za, Wd=along?zb-za:xb-xa;
     var P2=function(u,v){ if(d==='W') return [xa+u,za+v]; if(d==='E') return [xb-u,za+v]; if(d==='N') return [xa+v,za+u]; return [xa+v,zb-u]; };
     var fw=st.type==='switch'?Wd/2:Wd;
     var L2=st.type==='switch'?[['foot',-0.6,fw/2],['tread1',0.4,fw/2],['landing',Lr-0.3,Wd/2],['lasttread',0.4,fw*1.5],['head',-0.6,fw*1.5]]:[['foot',-0.6,Wd/2],['mid',Lr/2,Wd/2],['head',Lr+0.6,Wd/2]];
     pts=L2.map(function(q){ var p=P2(q[1],q[2]); return [q[0],p[0],p[1]]; }); }
   out.stairs.push([i,st.part,st.type,st.y0,st.y1].concat(pts.map(function(q){ var w=Wp(q[1],q[2]); return q[0]+'@'+w[0].toFixed(1)+','+w[1].toFixed(1)+':'+JSON.stringify(hs(w[0],w[1])); })));
 });
 [['PH basement',-16.4,-27],['PH ground W',-14.9,-26.5],['PH ground mid',-10,-12],['porch',-39,-31.5],['path mid',-39,-18],['street end',-39,-4],['lobby',-40,-37.5],['reception',-39.7,-39.9],['ICT classroom L01',14.1,-42.2],['court lawn',-46,-5]].forEach(function(p){ out.probes.push([p[0],JSON.stringify(hs(p[1],p[2]))]); });
 LEVELS.forEach(function(LV){ var Y=LV[0];
   var cv=document.createElement('canvas'); cv.width=(BZ1-BZ0)*S; cv.height=(BX1-BX0)*S; var g=cv.getContext('2d');
   g.fillStyle='#f4f4f4'; g.fillRect(0,0,cv.width,cv.height);
   function P(x,z){ return [(z-BZ0)*S,(BX1-x)*S]; }
   var red=0;
   for (var x=BX0; x<BX1; x+=G) for (var z=BZ0; z<BZ1; z+=G){
     var f=Rp.floorUnder(x,z,Y+0.5,0.01); var col=null;
     if (Math.abs(f-Y)<0.35){ var inb=W.inside ? W.inside(x,z) : true; col = reached(x,z,f) ? '#cfe8c9' : '#f08a8a'; if(col==='#f08a8a') red++; }
     else if (f<Y-0.35 && f>Y-6) col='#9a9aa8';   // a drop: a hole or the storey below
     if(col){ var p=P(x+G/2,z-G/2); g.fillStyle=col; g.fillRect(p[0],p[1],G*S+0.5,G*S+0.5); }
   }
   // colliders cutting through this storey at 1.2 m, and stairs touching it
   C.list.forEach(function(c){ var cut=Y+1.2, k=c.kind, col=null;
     if (k===5 && c.y1>Y-4.3 && c.y0<Y+4.3 && c.y1>Y-0.2) col='rgba(240,200,0,'+(0.35+0.6*Math.max(0,Math.min(1,(c.y1-Y)/4)))+')';
     else if (c.y0<=cut && c.y1>=cut){ col = k===1?'#111':k===2?'#3d7bd9':k===7?'#9b6a3c':k===8?'#777':k===6?null:k===3||k===4?null:'#555'; }
     if(!col) return;
     var pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(function(s){ var lx=s[0]*c.hw, lz=s[1]*c.hd; return P(c.cx+lx*c.ca+lz*c.sa, c.cz-lx*c.sa+lz*c.ca); });
     g.fillStyle=col; g.beginPath(); g.moveTo(pts[0][0],pts[0][1]); for(var i=1;i<4;i++) g.lineTo(pts[i][0],pts[i][1]); g.closePath(); g.fill(); });
   (W.doors.list||[]).forEach(function(d,i){ if(Math.abs(d.y-Y)>0.6) return; var ux=Math.cos(d.a), uz=-Math.sin(d.a), a=P(d.x-ux*d.len/2,d.z-uz*d.len/2), b=P(d.x+ux*d.len/2,d.z+uz*d.len/2);
     g.strokeStyle=d.slide?'#ff00ff':'#00b8d4'; g.lineWidth=Math.max(3,S/5); g.beginPath(); g.moveTo(a[0],a[1]); g.lineTo(b[0],b[1]); g.stroke(); });
   g.font='bold 11px sans-serif'; g.textAlign='center';
   W.labels.forEach(function(l){ if(Math.abs(l[2]-Y)>0.6) return; var p=P(l[0],l[1]), ok=reached(l[0],l[1],l[2]); var nm=(l[4]||'').replace(/\s+/g,' ').slice(0,18);
     if(!ok){ for(var dx=-1.2;dx<=1.2&&!ok;dx+=0.3) for(var dz=-1.2;dz<=1.2&&!ok;dz+=0.3) ok=reached(l[0]+dx,l[1]+dz,l[2]); }
     if(!ok) out.unreached.push([LV[1],l[3],nm,+l[0].toFixed(1),+l[1].toFixed(1)]);
     g.fillStyle=ok?'#1b5e20':'#b71c1c'; g.fillText(nm,p[0],p[1]); });
   (BC.SCHOOL.stairs||[]).forEach(function(st,i){ if(Math.abs(st.y0-Y)>0.5&&Math.abs(st.y1-Y)>0.5) return; var r=st.r||st.cut, c=W.parts[st.part].W((r[0]+r[2])/2,(r[1]+r[3])/2), p=P(c[0],c[1]); g.fillStyle='#000'; g.fillText('S'+i+(st.y0<Y-0.3?' ↓':' ↑'),p[0],p[1]); });
   // grid every 10 m
   g.fillStyle='#000'; g.font='10px sans-serif'; g.textAlign='left';
   for (var gx=Math.ceil(BX0/10)*10; gx<BX1; gx+=10){ var p=P(gx,BZ0); g.fillText('x'+gx,2,p[1]); g.fillStyle='rgba(0,0,0,0.12)'; g.fillRect(0,p[1],cv.width,1); g.fillStyle='#000'; }
   for (var gz=Math.ceil(BZ0/10)*10; gz<BZ1; gz+=10){ var p2=P(BX1,gz); g.fillText('z'+gz,p2[0]+2,10); g.fillStyle='rgba(0,0,0,0.12)'; g.fillRect(p2[0],0,1,cv.height); g.fillStyle='#000'; }
   g.font='bold 16px sans-serif'; g.fillStyle='#000'; g.fillText(LV[1]+'  y '+Y+'   red = floor you cannot walk to   grey = drop/hole   yellow = stairs',8,cv.height-10);
   out.maps.push([LV[1], cv.toDataURL('image/png'), red]);
 });
 return out;
})()
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 800, 'height': 500})
        await pg.goto('http://localhost:8765/replica/index.html?tour=1'); await pg.wait_for_function('window.__state', timeout=240000)
        if os.environ.get('G'): await pg.evaluate('(z)=>{window.__G=z;}', float(os.environ['G']))
        if os.environ.get('ENTRY'): await pg.evaluate('(z)=>{window.__entry=z;}', os.environ['ENTRY'])
        if os.environ.get('SEAL'): await pg.evaluate('(z)=>{window.__seal=z;}', os.environ['SEAL'].split(','))
        if os.environ.get('ZOOM'): await pg.evaluate('(z)=>{window.__zoom=z;}', [float(v) for v in os.environ['ZOOM'].split(',')])
        r = await pg.evaluate(JS)
        print('flood states', r['n'])
        if r.get('odd') is not None: open('/tmp/odd.json','w').write(json.dumps(r['odd'])); print('odd', len(r['odd']))
        if r.get('ent'): open('/tmp/ent.json','w').write(json.dumps(r['ent'])); print('entries', len(r['ent']))
        for name, url, red in r['maps']:
            fn = os.path.join(OUT, (os.environ.get('ZNAME') or name).replace(' ', '_') + '.png'); open(fn, 'wb').write(base64.b64decode(url.split(',')[1])); print(fn, 'unreachable floor cells', red)
        for st in r['stairs']: print('STAIR', st)
        for p in r['probes']: print('PROBE', p)
        print('unreached rooms', len(r['unreached']))
        for u in r['unreached']: print(u)
        json.dump(r['unreached'], open(os.path.join(OUT, 'unreached.json'), 'w'))
        await b.close()
asyncio.run(main())
