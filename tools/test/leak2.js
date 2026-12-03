(function(Y, G, box){ var Rp=BC.replica, W=Rp.W, C=W.cols, S=BC.SCHOOL, RAD=0.25;
 var x0=box[0], z0=box[1], nx=Math.ceil((box[2]-x0)/G), nz=Math.ceil((box[3]-z0)/G), ST=new Uint8Array(nx*nz);
 // door openings (every door tag on the drawings at this storey) closed
 var DR=[]; S.parts.forEach(function(p){ var a=p.ang||0, ca=Math.cos(a), sa=Math.sin(a); p.levels.forEach(function(L){ if (Math.abs(L.y-Y)>0.3) return; (L.doors||[]).forEach(function(d){ DR.push({ca:ca,sa:sa,r:[d[0]-0.15,d[1]-0.15,d[2]+0.15,d[3]+0.15]}); }); }); (S.thresholds||[]).forEach(function(t){ if (t[0]===p.id && Math.abs(t[1]-Y)<0.3) DR.push({ca:ca,sa:sa,r:[t[2]-0.15,t[3]-0.15,t[4]+0.15,t[5]+0.15]}); }); });
 function inDoor(x,z){ for (var i=0;i<DR.length;i++){ var d=DR[i], lx=x*d.ca-z*d.sa, lz=x*d.sa+z*d.ca, r=d.r; if (lx>r[0]&&lx<r[2]&&lz>r[1]&&lz<r[3]) return true; } return false; }
 for (var j=0;j<nz;j++) for (var i=0;i<nx;i++){ var x=x0+(i+0.5)*G, z=z0+(j+0.5)*G, f=Rp.floorUnder(x,z,Y+0.3,0.05);
   if (f<Y-0.3||f>Y+0.3) continue; if (inDoor(x,z)) { ST[j*nx+i]=1; continue; }
   var N=Rp.nearAll(x,z,RAD+0.05), wall=false; for (var k=0;k<N.length;k++){ var c=N[k]; if (c.kind!==1&&c.kind!==2&&c.kind!==8&&c.kind!==5) continue; if (c.y1<=f+0.42||c.y0>=f+1.75) continue;
     var l=C.local(c,x,z), qx=Math.max(-c.hw,Math.min(c.hw,l[0])), qz=Math.max(-c.hd,Math.min(c.hd,l[1])); if (Math.hypot(l[0]-qx,l[1]-qz)<RAD){ wall=true; break; } }
   ST[j*nx+i]=wall?1:3; }
 var LAB=new Int32Array(nx*nz), n=0, sizes=[0];
 for (var k0=0;k0<nx*nz;k0++){ if (ST[k0]!==3||LAB[k0]) continue; n++; var q=[k0]; LAB[k0]=n; var s=0;
   while(q.length){ var k=q.pop(); s++; var i=k%nx, j=(k-i)/nx; [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){ var a=i+d[0], b=j+d[1]; if(a<0||b<0||a>=nx||b>=nz) return; var m=b*nx+a; if (ST[m]===3&&!LAB[m]){ LAB[m]=n; q.push(m);} }); }
   sizes.push(s); }
 var rooms=[]; (S.rooms||[]).forEach(function(r){ if (Math.abs(r[2]-Y)>0.5) return; var i0=Math.floor((r[0]-x0)/G), j0=Math.floor((r[1]-z0)/G), R=Math.ceil(1.0/G), best=0, bd=1e9;
   for (var b=j0-R;b<=j0+R;b++) for (var a=i0-R;a<=i0+R;a++){ if(a<0||b<0||a>=nx||b>=nz) continue; var m=b*nx+a; if(!LAB[m]) continue; var dd=(a-i0)*(a-i0)+(b-j0)*(b-j0); if(dd<bd){bd=dd;best=LAB[m];} }
   rooms.push([r[3], +r[0].toFixed(1), +r[1].toFixed(1), best, best?sizes[best]*G*G:0]); });
 var by={}; rooms.forEach(function(r){ if(!r[3]) return; (by[r[3]]=by[r[3]]||[]).push(r[0]+' @'+r[1]+','+r[2]); });
 var groups=Object.keys(by).filter(function(k){ return by[k].length>1; }).map(function(k){ return [Math.round(sizes[+k]*G*G), by[k]]; });

 // picture: walls dark, open floor light, each shared region its own colour, room tags as dots
 var shared={}; groups.forEach(function(g,gi){ Object.keys(by).forEach(function(k){ if (by[k]===g[1]) shared[k]=gi+1; }); });
 var cv=document.createElement('canvas'); cv.width=nx; cv.height=nz; var cx=cv.getContext('2d'), im=cx.createImageData(nx,nz), PAL=[[230,60,60],[60,120,230],[40,170,60],[200,120,20],[160,60,200],[20,170,170],[200,200,40],[120,80,40],[240,120,180],[90,90,90]];
 for (var kk=0;kk<nx*nz;kk++){ var c=[255,255,255]; if (ST[kk]===1) c=[40,40,40]; else if (ST[kk]===3){ c=[215,215,215]; var g=shared[LAB[kk]]; if (g) c=PAL[(g-1)%PAL.length]; }
   im.data[4*kk]=c[0]; im.data[4*kk+1]=c[1]; im.data[4*kk+2]=c[2]; im.data[4*kk+3]=255; }
 cx.putImageData(im,0,0); cx.fillStyle='#000'; cx.font='9px sans-serif';
 rooms.forEach(function(r){ var px=(r[1]-x0)/G, pz=(r[2]-z0)/G; cx.fillRect(px-1,pz-1,3,3); if (shared[r[3]]) cx.fillText(r[0].slice(0,14),px+2,pz-2); });
 var png=cv.toDataURL('image/png');
 return JSON.stringify({ png:png, regions:n, rooms:rooms.length, shared:groups, nolabel:rooms.filter(function(r){return !r[3];}).map(function(r){return r[0]+' @'+r[1]+','+r[2];}) }); })
