'use strict';
/* ================= terrain art ================= */
const lerp=(a,b,t)=>a+(b-a)*t;
function hsl(h,s,l){return`hsl(${h},${s}%,${l}%)`}
function tileColor(i,j,nz,nz2){
  const k=tile[j*N+i],n=nz(i/5,j/5),m=nz2(i/2.3,j/2.3);
  if(k===3){const d=riverD(i,j);return hsl(205+n*8,50,lerp(36,29,Math.min(1,(1.9-d)/1.4))+m*3)}
  if(k===2)return hsl(188,40,48+n*5);
  if(k===1)return hsl(44,42,60+n*5+m*3);
  const x=i*TS+5,y=j*TS+5,dd=Math.min(...G.tribes.map(t=>D(x,y,G.bases[t][0],G.bases[t][1])));
  let dirt=Math.max(0,Math.min(1,1.25-dd/95+(n-.5)*.7));
  const h=lerp(92+(n-.5)*18,36,dirt),s=lerp(44+m*6,34,dirt),l=lerp(36+(n-.5)*8+m*4,44+m*4,dirt);
  return hsl(h,s,l);
}
function buildTerrain(){
  const R=rng(G.seed+3),nz=noise2(G.seed+11),nz2=noise2(G.seed+29);
  const pad=60,W=2*MW*K+2*pad,H=MW*K+2*pad+30;
  TSC=Math.min(1.5,Math.sqrt(12e6/(W*H)));
  terr=document.createElement('canvas');terr.width=Math.round(W*TSC);terr.height=Math.round(H*TSC);
  const c=terr.getContext('2d');c.setTransform(TSC,0,0,TSC,(MW*K+pad)*TSC,pad*TSC);
  const T=(x,y)=>iso(x,y);
  // map edge thickness
  const e0=T(0,0),e1=T(MW,0),e2=T(MW,MW),e3=T(0,MW);
  c.fillStyle='#4a3a26';c.beginPath();c.moveTo(e3[0],e3[1]);c.lineTo(e2[0],e2[1]);c.lineTo(e2[0],e2[1]+18);c.lineTo(e3[0],e3[1]+18);c.fill();
  c.fillStyle='#352a1b';c.beginPath();c.moveTo(e2[0],e2[1]);c.lineTo(e1[0],e1[1]);c.lineTo(e1[0],e1[1]+18);c.lineTo(e2[0],e2[1]+18);c.fill();
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const p=[T(i*TS,j*TS),T((i+1)*TS,j*TS),T((i+1)*TS,(j+1)*TS),T(i*TS,(j+1)*TS)],col=tileColor(i,j,nz,nz2);
    c.fillStyle=col;c.strokeStyle=col;c.lineWidth=1;c.beginPath();c.moveTo(p[0][0],p[0][1]);for(let k=1;k<4;k++)c.lineTo(p[k][0],p[k][1]);c.closePath();c.fill();c.stroke();
  }
  // details
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const k=tile[j*N+i];
    for(let q=0;q<(k===0?5:k===3?1:2);q++){
      const [sx,sy]=T(i*TS+R()*TS,j*TS+R()*TS),r=R();
      if(k===0){
        if(r<.75){c.strokeStyle=r<.4?'rgba(25,60,15,.45)':'rgba(190,220,120,.35)';c.lineWidth=.8;c.beginPath();c.moveTo(sx-1.5,sy);c.lineTo(sx-.5,sy-3);c.moveTo(sx,sy);c.lineTo(sx+.4,sy-3.6);c.moveTo(sx+1.5,sy);c.lineTo(sx+1,sy-2.6);c.stroke()}
        else if(r<.8){c.fillStyle=R()<.5?'#f4f0d8':'#f2d14b';c.beginPath();c.arc(sx,sy,.9,0,7);c.fill()}
        else if(r<.83){c.fillStyle='#8b8577';c.beginPath();c.ellipse(sx,sy,1.8,1,0,0,7);c.fill();c.fillStyle='#aaa394';c.beginPath();c.ellipse(sx-.4,sy-.4,1,.6,0,0,7);c.fill()}
      }else if(k===3){c.strokeStyle='rgba(200,235,255,.25)';c.lineWidth=.8;c.beginPath();c.moveTo(sx-4,sy);c.quadraticCurveTo(sx,sy-1.5,sx+4,sy);c.stroke()}
      else if(k===2){c.fillStyle='rgba(120,100,70,.45)';c.beginPath();c.ellipse(sx,sy,2,1,0,0,7);c.fill()}
      else{c.fillStyle='rgba(120,95,55,.35)';c.beginPath();c.arc(sx,sy,.7,0,7);c.fill()}
    }
  }
  // shore foam
  c.strokeStyle='rgba(235,245,255,.35)';c.lineWidth=1;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++)if(tile[j*N+i]===3)for(const [di,dj] of [[1,0],[0,1],[-1,0],[0,-1]]){
    const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=N||nj>=N||tile[nj*N+ni]===3)continue;
    const a=di===1?[[i+1,j],[i+1,j+1]]:di===-1?[[i,j],[i,j+1]]:dj===1?[[i,j+1],[i+1,j+1]]:[[i,j],[i+1,j]];
    const p=T(a[0][0]*TS,a[0][1]*TS),q=T(a[1][0]*TS,a[1][1]*TS);c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke();
  }
  // minimap base
  mini=document.createElement('canvas');mini.width=300;mini.height=158;const m=mini.getContext('2d');
  m.setTransform(2*MS,0,0,2*MS,150,8);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const p=[T(i*TS,j*TS),T((i+1)*TS,j*TS),T((i+1)*TS,(j+1)*TS),T(i*TS,(j+1)*TS)];m.fillStyle=tileColor(i,j,nz,nz2);m.beginPath();m.moveTo(p[0][0],p[0][1]);for(let k=1;k<4;k++)m.lineTo(p[k][0],p[k][1]);m.closePath();m.fill()}
}

/* ================= sprite art ================= */
function poly(pts,col){ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();ctx.fill()}
function circ(x,y,r,col){if(col)ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
function ell(x,y,rx,ry,col){if(col)ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill()}
function line(x1,y1,x2,y2,c,w){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
const up=(p,h)=>[p[0],p[1]-h];
const corners=(x,y,h)=>[iso(x-h,y-h),iso(x+h,y-h),iso(x+h,y+h),iso(x-h,y+h)];
const fp=(a,b,u,v)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-v];
function box(x,y,h,hg,cl,cr,ct){const c=corners(x,y,h);poly([c[3],c[2],up(c[2],hg),up(c[3],hg)],cl);poly([c[2],c[1],up(c[1],hg),up(c[2],hg)],cr);if(ct)poly(c.map(p=>up(p,hg)),ct);return c}
function quadOn(a,b,u0,u1,v0,v1,col){poly([fp(a,b,u0,v0),fp(a,b,u1,v0),fp(a,b,u1,v1),fp(a,b,u0,v1)],col)}
function hipRoof(x,y,h,baseH,rh,tc){const c=corners(x,y,h).map(p=>up(p,baseH)),a=up(iso(x,y),baseH+rh);
  poly([c[0],c[1],a],tc[1]);poly([c[3],c[0],a],tc[0]);poly([c[3],c[2],a],tc[0]);poly([c[2],c[1],a],tc[2]);
  ctx.strokeStyle='rgba(0,0,0,.14)';ctx.lineWidth=.5;ctx.beginPath();for(let k=1;k<6;k++){for(const [p,q] of [[c[3],c[2]],[c[2],c[1]]]){const s0=fp(p,a,k/6,0),s1=fp(q,a,k/6,0);ctx.moveTo(s0[0],s0[1]);ctx.lineTo(s1[0],s1[1])}}ctx.stroke();
  ctx.strokeStyle='rgba(0,0,0,.3)';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(c[2][0],c[2][1]);ctx.lineTo(a[0],a[1]);ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.moveTo(c[3][0],c[3][1]);ctx.lineTo(a[0],a[1]);ctx.stroke()}
function gableRoof(x,y,h,baseH,rh,tc,wall){const c=corners(x,y,h).map(p=>up(p,baseH)),r1=up(iso(x,y-h),baseH+rh),r2=up(iso(x,y+h),baseH+rh);
  poly([c[0],r1,r2,c[3]],tc[0]);poly([c[3],c[2],r2],wall);poly([r1,c[1],c[2],r2],tc[2]);
  ctx.strokeStyle='rgba(255,255,255,.18)';ctx.lineWidth=.7;for(let k=1;k<5;k++){const a=fp(r1,c[1],k/5,0),b=fp(r2,c[2],k/5,0);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}}
function flag(px,py,tc,id){line(px,py,px,py-16,'#3a2a1a',1.2);const w=Math.sin(G.t*4+id)*1.6;poly([[px,py-16],[px+10,py-13+w],[px,py-9]],tc[0])}

function drawFarm(b){
  const h=half(b)-1,c=corners(b.x,b.y,h);
  ctx.save();if(!b.done)ctx.globalAlpha=.55;
  poly(c,'#7d5c34');poly(corners(b.x,b.y,h-1.5),'#8f6b3d');
  const g=b.done?(farmFree(b)?'#8fae45':'#a9c24e'):'#7a6a40';
  for(let k=0;k<7;k++){const yy=b.y-h+2+k*(2*h-4)/6,a=iso(b.x-h+2,yy),bb=iso(b.x+h-2,yy);
    ctx.strokeStyle=g;ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(bb[0],bb[1]);ctx.stroke();
    if(b.done){ctx.fillStyle='#d8c35a';for(let q=1;q<8;q++){const p=fp(a,bb,q/8,1.2);circ(p[0],p[1],.7)}}}
  for(const p of c){line(p[0],p[1],p[0],p[1]-4,'#5b3f22',1.1)}
  ctx.strokeStyle='#5b3f22';ctx.lineWidth=.6;ctx.beginPath();for(let i=0;i<4;i++){const a=up(c[i],3),bb=up(c[(i+1)%4],3);ctx.moveTo(a[0],a[1]);ctx.lineTo(bb[0],bb[1])}ctx.stroke();
  ctx.restore();
}

function drawB(b){
  const tc=TEAM[b.o],x=b.x,y=b.y,h=half(b)-1.5,prog=b.done?1:b.bp/ST[b.k].bt;
  const [sx,sy]=iso(x,y);
  // shadow
  if(b.k!=='fence')poly(corners(x+3,y+5,h+1),'rgba(0,0,0,.2)');
  if(!b.done){
    poly(corners(x,y,h+1),'#a08860');poly(corners(x,y,h),'#b59a6c');
    const hg=({tc:26,barracks:16,temple:18,store:12,dock:6,tower:40,fence:8}[b.k]||10)*prog;
    if(hg>1)box(x,y,h,hg,'#cdb183','#a88e63');
    const c=corners(x,y,h);for(const p of c)line(p[0],p[1],p[0],p[1]-30*Math.max(.4,prog),'#d8c29a',1.2);
    ctx.strokeStyle='#d8c29a';ctx.lineWidth=.8;ctx.beginPath();for(let i=0;i<4;i++){const a=up(c[i],22*Math.max(.4,prog)),q=up(c[(i+1)%4],22*Math.max(.4,prog));ctx.moveTo(a[0],a[1]);ctx.lineTo(q[0],q[1])}ctx.stroke();
    ctx.fillStyle='#0c1b13';ctx.fillRect(sx-14,sy+h*K+4,28,3.5);ctx.fillStyle='#e8b53a';ctx.fillRect(sx-14,sy+h*K+4,28*prog,3.5);
    return;
  }
  if(b.k==='tc'){
    poly(corners(x,y,h+1.5),'#8f8169');box(x,y,h+1.5,3,'#9d8f76','#7f735e');
    // back tower
    const tx=x-h+6,ty=y-h+6;box(tx,ty,5,46,'#c7b99c','#a39579');
    const tc0=corners(tx,ty,5);quadOn(tc0[3],tc0[2],.35,.65,30,38,'#3b2f24');
    hipRoof(tx,ty,6.5,46,14,tc);const ap=up(iso(tx,ty),60);flag(ap[0],ap[1],tc,b.id);
    const c=box(x,y,h,24,'#cbbd9f','#a69878');
    ctx.strokeStyle='rgba(80,65,45,.35)';ctx.lineWidth=.6;
    for(let v=6;v<24;v+=6){for(const [a,q] of [[c[3],c[2]],[c[2],c[1]]]){const p1=fp(a,q,0,v),p2=fp(a,q,1,v);ctx.beginPath();ctx.moveTo(p1[0],p1[1]);ctx.lineTo(p2[0],p2[1]);ctx.stroke()}}
    for(const u0 of [.12,.72])quadOn(c[3],c[2],u0,u0+.14,10,18,'#3b2f24');
    quadOn(c[3],c[2],.4,.6,0,14,'#4a3624');quadOn(c[3],c[2],.43,.57,0,12,'#2c2016');
    for(const u0 of [.15,.45,.75])quadOn(c[2],c[1],u0,u0+.12,10,18,'#3b2f24');
    hipRoof(x,y,h+3,24,22,tc);
    const fl=up(c[2],24);flag(fl[0],fl[1],tc,b.id+3);
  }else if(b.k==='barracks'){
    poly(corners(x,y,h+1),'#7c6a4f');
    const c=box(x,y,h,16,'#a0703e','#7f552c');
    ctx.strokeStyle='rgba(50,30,10,.35)';ctx.lineWidth=.6;
    for(let u0=.1;u0<1;u0+=.12)for(const [a,q] of [[c[3],c[2]],[c[2],c[1]]]){const p1=fp(a,q,u0,0),p2=fp(a,q,u0,16);ctx.beginPath();ctx.moveTo(p1[0],p1[1]);ctx.lineTo(p2[0],p2[1]);ctx.stroke()}
    quadOn(c[3],c[2],.38,.62,0,11,'#3a2412');
    gableRoof(x,y,h+2.5,16,14,tc,'#8f6235');
    const s=fp(c[2],c[1],.55,0);line(s[0]-5,s[1]+6,s[0]+3,s[1]-12,'#6b4a2a',1.2);line(s[0]+2,s[1]+7,s[0]-4,s[1]-11,'#6b4a2a',1.2);circ(s[0]+3,s[1]-12.5,1,'#ddd');circ(s[0]-4,s[1]-11.5,1,'#ddd');
    const sh=fp(c[3],c[2],.8,5);ell(sh[0],sh[1],2.6,3.4,tc[0]);
  }else if(b.k==='temple'){
    poly(corners(x,y,h+2.5),'#bdb4a2');box(x,y,h+2.5,2,'#d8d0bf','#b3aa98');box(x,y,h+1.2,4,'#e2dbcb','#c3baa8');
    const c=box(x,y,h,18,'#efe9dc','#cfc7b5');
    for(const [a,q,sh] of [[c[3],c[2],'#d9d1c0'],[c[2],c[1],'#b5ad9b']])for(let u0=.06;u0<1;u0+=.22){quadOn(a,q,u0,u0+.08,0,18,'#fbf8f1');quadOn(a,q,u0+.08,u0+.11,0,18,sh)}
    quadOn(c[3],c[2],.42,.58,0,12,'#6a5a44');
    hipRoof(x,y,h+2.5,18,11,tc);
    const ap=up(iso(x,y),31);circ(ap[0],ap[1]-1,2.6,'#f2c641');circ(ap[0]-.8,ap[1]-1.8,1,'#fff3b0');
  }else if(b.k==='tower'){
    poly(corners(x,y,h+1),'#7f735e');
    const c=box(x,y,h-1.5,40,'#c3b597','#9d8f74');
    ctx.strokeStyle='rgba(70,55,40,.35)';ctx.lineWidth=.6;for(let v=8;v<40;v+=8){for(const [p,q] of [[c[3],c[2]],[c[2],c[1]]]){const p1=fp(p,q,0,v),p2=fp(p,q,1,v);ctx.beginPath();ctx.moveTo(p1[0],p1[1]);ctx.lineTo(p2[0],p2[1]);ctx.stroke()}}
    quadOn(c[3],c[2],.4,.6,22,30,'#2c2016');quadOn(c[2],c[1],.4,.6,22,30,'#2c2016');
    {const cc=corners(x,y,h+1).map(p=>up(p,40));poly([cc[3],cc[2],up(cc[2],5),up(cc[3],5)],'#a89a7e');poly([cc[2],cc[1],up(cc[1],5),up(cc[2],5)],'#867a62');poly(cc.map(p=>up(p,5)),'#b9ab8e')}
    const top=corners(x,y,h+1).map(p=>up(p,45));for(let i=0;i<4;i++){const p=top[i],q=top[(i+1)%4];for(let k2=0;k2<3;k2++){const m=fp(p,q,(k2+.5)/3,0);ctx.fillStyle='#9d8f74';ctx.fillRect(m[0]-1.5,m[1]-4,3,4)}}
    hipRoof(x,y,h-1,49,10,tc);const ap=up(iso(x,y),59);flag(ap[0],ap[1],tc,b.id);
  }else if(b.k==='fence'){
    const n=[[1,0],[0,1],[-1,0],[0,-1]].filter(([dx,dy])=>G.ents.some(e=>e.k==='fence'&&e.o===b.o&&e.tx===b.tx+dx&&e.ty===b.ty+dy&&e!==b));
    const [cx,cy]=iso(x,y);const post=(px,py)=>{ctx.fillStyle='#6b4423';ctx.fillRect(px-1.3,py-11,2.6,11);ctx.fillStyle='#8a5a2b';ctx.fillRect(px-1.3,py-11,1.2,11);poly([[px-1.6,py-11],[px,py-13.5],[px+1.6,py-11]],'#5a381c')};
    ctx.fillStyle='rgba(0,0,0,.2)';ell(cx+2,cy+1,5,2);
    for(const [dx,dy] of n){if(dx<0||dy<0)continue;const [ex,ey]=iso(x+dx*TS,y+dy*TS);for(const hh of [4,8])line(cx,cy-hh,ex,ey-hh,'#9a6a3a',1.6);post((cx+ex)/2,(cy+ey)/2)}
    post(cx,cy);if(!n.length){line(cx-4,cy-5,cx+4,cy-5,'#9a6a3a',1.4)}
    ctx.fillStyle=tc[0];ctx.fillRect(cx-1.3,cy-9,2.6,1.6);
  }else if(b.k==='dock'){
    const c=corners(x,y,h+1.5);poly(c,'#6d4421');poly(c.map(p=>up(p,3)),'#9a6a3a');
    ctx.strokeStyle='rgba(60,35,15,.5)';ctx.lineWidth=.6;for(let k=1;k<6;k++){const a=fp(c[0],c[3],k/6,3),q=fp(c[1],c[2],k/6,3);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(q[0],q[1]);ctx.stroke()}
    for(const p of c)line(p[0],p[1]-3,p[0],p[1]+5,'#4a2d14',1.6);
    const cr=up(iso(x-h+4,y-h+4),3);line(cr[0],cr[1],cr[0],cr[1]-20,'#5b3a1e',1.4);line(cr[0],cr[1]-20,cr[0]+10,cr[1]-16,'#5b3a1e',1.2);line(cr[0]+10,cr[1]-16,cr[0]+10,cr[1]-9,'#ccc',.6);
    const fl=up(iso(x+h-3,y-h+3),3);flag(fl[0],fl[1],tc,b.id);
    const bx=up(iso(x+2,y+2),3);ctx.fillStyle='#7a4f28';ctx.fillRect(bx[0]-3,bx[1]-5,6,5);ctx.fillStyle='#9a6a3a';ctx.fillRect(bx[0]-3,bx[1]-6,6,1.5);
  }else if(b.k==='store'){
    poly(corners(x,y,h+1),'#7c6a4f');
    const c=box(x,y,h,12,'#a5763f','#83592e');
    quadOn(c[3],c[2],.3,.7,0,9,'#3a2412');
    gableRoof(x,y,h+2,12,8,['#c9a15a','#b08a48','#9a763a'],'#946839');
    const tr=up(iso(x,y-h),20);line(tr[0],tr[1],tr[0],tr[1]-6,'#3a2a1a',1);poly([[tr[0],tr[1]-6],[tr[0]+6,tr[1]-4.5],[tr[0],tr[1]-3]],tc[0]);
    const p=fp(c[2],c[1],.6,0);
    for(const [ox,oy] of [[4,3],[9,1],[6.5,-2]]){ell(p[0]+ox,p[1]+oy,2.2,1.1,'#5b3a1e');ctx.fillStyle='#7a4f28';ctx.fillRect(p[0]+ox-2.2,p[1]+oy-4,4.4,4);ell(p[0]+ox,p[1]+oy-4,2.2,1.1,'#9a6a3a')}
  }
}

function drawShoal(e){
  const [sx,sy]=iso(e.x,e.y),t=G.t+e.id;
  ctx.strokeStyle='rgba(220,245,255,.45)';ctx.lineWidth=.8;
  for(let k=0;k<2;k++){const p=((t*.5+k*.5)%1);ctx.globalAlpha=1-p;ctx.beginPath();ctx.ellipse(sx,sy,6+p*10,(6+p*10)*.45,0,0,7);ctx.stroke()}
  ctx.globalAlpha=1;const n=Math.max(1,Math.min(4,Math.ceil(e.amt/60)));
  for(let k=0;k<n;k++){const a=t*1.4+k*2.1,fx2=sx+Math.cos(a)*6,fy=sy+Math.sin(a)*2.5;ctx.save();ctx.translate(fx2,fy);ctx.scale(Math.sin(a)>0?-1:1,1);ell(0,0,2.4,1,'#c9e6f0');poly([[2,0],[4,-1.2],[4,1.2]],'#c9e6f0');ctx.restore()}
}
function drawShip(u){
  const tc=TEAM[u.o],f=u.face||1,[sx,sy]=iso(u.x,u.y),L={fish:16,cog:24,gal:30}[u.k],bob=Math.sin(G.t*2.4+u.id)*.7;
  ell(sx,sy+1,L*.75,4.5,'rgba(10,30,50,.35)');
  if(u.mv){ctx.strokeStyle='rgba(235,250,255,.5)';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(sx-f*L*.5,sy);ctx.lineTo(sx-f*L*1.1,sy-3);ctx.moveTo(sx-f*L*.5,sy+1);ctx.lineTo(sx-f*L*1.1,sy+4);ctx.stroke()}
  ctx.save();ctx.translate(sx,sy+bob);ctx.scale(f,1);const h=L/2;
  if(u.k==='gal'){const ph=G.t*6+u.id;for(let k=-3;k<=3;k++){const ox=k*h/4,sw=Math.sin(ph+k)*2*(u.mv?1:.2);line(ox,0,ox-2+sw,5,'#3a2410',1)}}
  poly([[-h,-4],[h+4,-6],[h-2,2],[-h+2,2.5]],'#4f3119');poly([[-h,-4],[h+4,-6],[h+1,-4.5],[-h+1,-2.5]],'#8a5a2b');
  ctx.fillStyle=tc[1];ctx.fillRect(-h+2,-1.6,2*h-4,1.2);
  if(u.k==='fish'){line(0,-4,0,-15,'#5b3a1e',1.1);poly([[0,-15],[7,-6],[0,-6]],'#efe6cf');poly([[0,-15],[3,-10],[0,-10]],tc[0]);
    if(u.work){ctx.strokeStyle='rgba(230,230,210,.7)';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(-h+2,-3);ctx.quadraticCurveTo(-h-6,4+Math.sin(G.t*3),-h-2,7);ctx.stroke()}
    if(u.carry){circ(-3,-6,1.6,'#c9e6f0');circ(-6,-5.5,1.4,'#c9e6f0')}}
  else if(u.k==='cog'){line(1,-5,1,-27,'#5b3a1e',1.4);ctx.fillStyle='#efe6cf';ctx.fillRect(-6,-25,14,14);ctx.fillStyle=tc[0];ctx.fillRect(-6,-20,14,3.5);line(-7,-25,9,-25,'#5b3a1e',1);
    ctx.fillStyle='#a06a35';ctx.fillRect(-h+3,-8,4,4);ctx.fillRect(h-7,-9,4,4);if(u.carry){circ(-h+5,-9,1.4,'#f2c641');circ(h-5,-10,1.4,'#f2c641')}}
  else{line(-2,-5,-2,-24,'#5b3a1e',1.3);poly([[-2,-23],[8,-21],[7,-10],[-2,-9]],tc[0]);poly([[-2,-23],[3,-22],[2.5,-9.5],[-2,-9]],tc[1]);
    const fl=1+Math.sin(G.t*14+u.id)*.3;circ(h+1,-9,2.2*fl,'rgba(255,140,40,.8)');circ(h+1,-9.5,1.2*fl,'#ffe08a');line(h+1,-6,h+1,-8,'#3a2410',1.4)}
  ctx.restore();
}
function drawRes(e){
  if(e.k==='shoal')return drawShoal(e);
  const [sx,sy]=iso(e.x,e.y);
  if(e.k==='tree'){
    const s=.8+(e.v||.5)*.45;
    ell(sx+5*s,sy+1,9*s,3.6*s,'rgba(0,0,0,.24)');
    if((e.v||0)<.38){
      ctx.fillStyle='#5b3a1e';ctx.fillRect(sx-1.2,sy-5*s,2.4,5*s);
      for(let k=0;k<3;k++){const yb=sy-4*s-k*6*s,w=(8-k*2)*s,hh=10*s;poly([[sx-w,yb],[sx,yb-hh],[sx+w,yb]],['#1f4a22','#245226','#2a5c2b'][k]);poly([[sx,yb],[sx,yb-hh],[sx+w,yb]],'rgba(0,0,0,.18)')}
    }else{
      ctx.fillStyle='#5b3a1e';ctx.fillRect(sx-1.4,sy-7*s,2.8,7*s);
      circ(sx+1*s,sy-13*s,8*s,'#2b5a22');circ(sx-3*s,sy-15*s,6*s,'#376f2c');circ(sx+3*s,sy-17*s,5.5*s,'#3f7c32');circ(sx-1*s,sy-19*s,4*s,'#4b8c3a');circ(sx-3*s,sy-19.5*s,2*s,'#68a84b');
    }
  }else if(e.k==='bush'){
    ell(sx+2,sy+1,6,2.4,'rgba(0,0,0,.22)');
    circ(sx-2,sy-3,4,'#2f6b28');circ(sx+2.5,sy-3.5,4,'#2a6024');circ(sx,sy-5.5,4,'#3d8033');circ(sx-1,sy-7,2,'#55993f');
    const n=Math.ceil(e.amt/18);for(let i=0;i<n;i++){circ(sx+Math.cos(i*2.3)*4,sy-4+Math.sin(i*2.3)*2.6,1.1,'#d9473b')}
  }else{
    ell(sx+2,sy+1,10,3.6,'rgba(0,0,0,.25)');
    poly([[sx-9,sy+1],[sx-6,sy-6],[sx-1,sy-9],[sx+6,sy-7],[sx+9,sy-1],[sx+5,sy+2],[sx-4,sy+2.5]],'#6e6a62');
    poly([[sx-6,sy-6],[sx-1,sy-9],[sx+1,sy-3],[sx-4,sy-2]],'#8f8a7f');poly([[sx+1,sy-3],[sx+6,sy-7],[sx+9,sy-1],[sx+5,sy+2]],'#5a564f');
    const g=Math.min(1,e.amt/400);
    for(const [ox,oy,r] of [[-4,-3,1.8],[2,-5,2.1],[4,-1,1.4],[-1,0,1.3],[-6,0,1.1]].slice(0,2+Math.round(g*3))){circ(sx+ox,sy+oy,r,'#f2c641');circ(sx+ox-.5,sy+oy-.5,r*.4,'#fff2a8')}
    const tw=(G.t*1.3+e.id*.37)%3;if(tw<.3){ctx.globalAlpha=1-tw/.3;line(sx+2,sy-9,sx+2,sy-3,'#fff',.6);line(sx-1,sy-6,sx+5,sy-6,'#fff',.6);ctx.globalAlpha=1}
  }
}

function drawU(u){
  const tc=TEAM[u.o],f=u.face||1,[sx,sy]=iso(u.x,u.y),w=u.mv?Math.sin(G.t*13+u.id):0,bob=u.mv?Math.abs(w)*.8:0;
  ell(sx+1,sy,5,2,'rgba(0,0,0,.28)');
  ctx.save();ctx.translate(sx,sy-bob);ctx.scale(f*1.15,1.15);
  const legs=c=>{line(-1.3,-5,-1.3+w*1.6,0,c,1.7);line(1.3,-5,1.3-w*1.6,0,c,1.7)};
  const head=(y,col)=>{circ(0,y,2.6,'#e7b88a');circ(1,y+.3,2,'#d9a678');circ(-.3,y-.2,2.2,'#eec29a')};
  if(u.k==='vil'){
    legs('#4a3524');
    if(u.carry){ctx.fillStyle=RESC[u.carry.r];ctx.fillRect(-6.5,-12,3.4,4.6)}
    ctx.fillStyle='#b98a4e';ctx.beginPath();ctx.roundRect(-3.6,-12.5,7.2,8.5,2.5);ctx.fill();
    ctx.fillStyle='#9b7240';ctx.fillRect(.6,-12,3,7.5);
    ctx.fillStyle=tc[0];ctx.fillRect(-3.6,-8,7.2,1.7);
    head(-15);
    ell(0,-16.6,4.4,1.4,'#d8b75d');circ(0,-17.3,2.1,'#e2c46c');
    if(u.work){const a=Math.sin(G.t*13+u.id)*.9-.3;ctx.save();ctx.translate(3,-9);ctx.rotate(a);line(0,0,6,0,'#6b4a2a',1.2);ctx.fillStyle='#bbb';ctx.fillRect(5,-1.8,1.8,3.6);ctx.restore()}
    else circ(3.2,-8,1.2,'#e7b88a');
  }else if(u.k==='sol'){
    legs('#3d3d44');
    const sw=u.swing>0?1:0;
    ctx.save();ctx.translate(-2,-6);ctx.rotate(sw?.7:.12);line(0,4,0,-17,'#6b4a2a',1.3);poly([[-1.3,-17],[0,-21],[1.3,-17]],'#d7dbe0');ctx.restore();
    ctx.fillStyle='#868c96';ctx.beginPath();ctx.roundRect(-3.9,-13,7.8,9,2.5);ctx.fill();
    ctx.fillStyle='#6c717a';ctx.fillRect(.8,-12.5,3,8);ctx.fillStyle=tc[1];ctx.fillRect(-3.9,-6,7.8,2);
    head(-15.4);
    ctx.fillStyle='#a8afb9';ctx.beginPath();ctx.arc(0,-16,3,Math.PI,0);ctx.fill();ctx.fillRect(-.5,-16,1,3);
    poly([[-.8,-19],[.8,-19],[2.5,-22],[1,-22.5]],tc[0]);
    poly([[2,-12],[6.4,-12],[6.4,-7],[4.2,-3],[2,-7]],tc[0]);poly([[4.2,-12],[6.4,-12],[6.4,-7],[4.2,-3]],tc[1]);line(4.2,-11,4.2,-5,'rgba(255,255,255,.7)',.9);
  }else{
    if(u.conv>0){ctx.save();ctx.scale(1/(f*1.15),1/1.15);ctx.globalAlpha=.55;ctx.strokeStyle='#f2c641';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,-2,10+Math.sin(G.t*8)*1.5,4.5,0,0,7);ctx.stroke();ctx.restore()}
    poly([[-2.9,-13],[2.9,-13],[4.8,0],[-4.8,0]],'#f1ece0');poly([[.6,-13],[2.9,-13],[4.8,0],[1.2,0]],'#d8d1c2');
    ctx.fillStyle=tc[0];ctx.fillRect(-.9,-13,1.8,13);ctx.fillRect(-4.8,-1.3,9.6,1.3);
    head(-15.6);ctx.fillStyle='#8a6a4a';ctx.beginPath();ctx.arc(0,-15.4,2.8,Math.PI*.15,Math.PI*.85,true);ctx.fill();head(-15.9);
    const raise=u.conv>0?-2-Math.abs(Math.sin(G.t*6))*2:0;
    line(4.9,0,4.9,-19+raise,'#7a5530',1.2);circ(4.9,-19.8+raise,1.8,'#f2c641');if(u.conv>0)circ(4.9,-19.8+raise,3.5+Math.sin(G.t*10),'rgba(242,198,65,.3)');
    circ(3.8,-9+raise*.5,1.2,'#e7b88a');
  }
  ctx.restore();
  if(u.k==='pri'&&u.conv>0){const T=u.cmd&&M.get(u.cmd.id);if(T){const [tx,ty]=iso(T.x,T.y),p=(G.t*1.6)%1;ctx.strokeStyle=tc[0];ctx.globalAlpha=.75*(1-p);ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(tx,ty-8,5+p*11,(5+p*11)*.6,0,0,7);ctx.stroke();ctx.globalAlpha=.3;line(sx,sy-22,tx,ty-10,tc[0],1);ctx.globalAlpha=1}}
}

function hpBar(e){
  if(e.hp>=e.mhp||isB(e)&&!e.done)return;
  const [sx,sy]=iso(e.x,e.y),w=isB(e)?32:12,y=isB(e)?sy-half(e)*K-48:sy-27;
  ctx.fillStyle='#300';ctx.fillRect(sx-w/2,y,w,2.6);ctx.fillStyle=e.hp/e.mhp>.4?'#6ad26a':'#f06a4a';ctx.fillRect(sx-w/2,y,w*e.hp/e.mhp,2.6);
}

/* ---------- button icons: the game's own art, drawn once into small images ---------- */
const ICONS={};
function iconImg(k){const key=k+ME;if(!ICONS[key])ICONS[key]=makeIcon(k);return `<img class="ic" src="${ICONS[key]}" alt="">`}
function makeIcon(k){
  const S=72,cnv=document.createElement('canvas');cnv.width=cnv.height=S;const g=cnv.getContext('2d'),old=ctx;
  try{
    ctx=g;const s=ST[k],fake={id:7,k,o:ME,x:0,y:0,hp:1,mhp:1,done:1,bp:0,tx:0,ty:0,q:[],face:1,amt:100};
    if(k==='fence'){g.setTransform(2.6,0,0,2.6,S/2,S*.72);const [ax,ay]=iso(-12,0),[bx,by]=iso(12,0);for(const hh of [4,8])line(ax,ay-hh,bx,by-hh,'#9a6a3a',1.6);for(const t of [0,.5,1]){const px=ax+(bx-ax)*t,py=ay+(by-ay)*t;ctx.fillStyle='#6b4423';ctx.fillRect(px-1.3,py-11,2.6,11);poly([[px-1.6,py-11],[px,py-13.5],[px+1.6,py-11]],'#5a381c')}}
    else if(s.b){const sc=Math.min(2.4,(k==='farm'||k==='dock'?58:k==='tower'?30:50)/(s.n*TS*K));g.setTransform(sc,0,0,sc,S/2,S*(k==='tower'?.86:k==='fence'||k==='farm'?.6:.74));
      if(k==='farm')drawFarm(fake);else drawB(fake)}
    else if(s.ship){g.setTransform(1.7,0,0,1.7,S/2,S*.66);drawShip(fake)}
    else{g.setTransform(2.5,0,0,2.5,S/2,S*.86);drawU(fake)}
  }catch(e){}
  ctx=old;return cnv.toDataURL();
}
/* ================= render ================= */
function draw(dt){
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#0b1710';ctx.fillRect(0,0,cv.width,cv.height);
  const z=cam.z;ctx.setTransform(dpr*z,0,0,dpr*z,dpr*(cw/2-cam.x*z),dpr*(ch/2-cam.y*z));
  ctx.imageSmoothingQuality='high';
  if(terr)ctx.drawImage(terr,-(MW*K+60),-60,terr.width/TSC,terr.height/TSC);
  const vx0=cam.x-cw/2/z-60,vx1=cam.x+cw/2/z+60,vy0=cam.y-ch/2/z-30,vy1=cam.y+ch/2/z+90;
  const vis=[];
  for(const e of G.ents){if(e.away)continue;const [sx,sy]=iso(e.x,e.y);if(sx<vx0||sx>vx1||sy<vy0||sy>vy1)continue;vis.push(e)}
  for(const m of mouths){const [sx,sy]=iso(m.x,m.y);if(sx<vx0||sx>vx1||sy<vy0||sy>vy1)continue;const b=Math.sin(G.t*2)*1;ell(sx,sy+1,5,2,'rgba(0,0,0,.3)');ctx.fillStyle='#c0392b';ctx.beginPath();ctx.moveTo(sx-3,sy+b);ctx.lineTo(sx+3,sy+b);ctx.lineTo(sx+2,sy-6+b);ctx.lineTo(sx-2,sy-6+b);ctx.fill();line(sx,sy-6+b,sx,sy-16+b,'#3a2410',1);poly([[sx,sy-16+b],[sx+8,sy-13+b],[sx,sy-10+b]],'#e8b53a')}
  for(const e of vis)if(e.k==='farm')drawFarm(e);
  const ss=new Set(sel);
  for(const e of vis)if(ss.has(e.id)){
    ctx.strokeStyle='#fff';ctx.lineWidth=1.3;
    if(isB(e)){const c=corners(e.x,e.y,half(e)+1);ctx.beginPath();ctx.moveTo(c[0][0],c[0][1]);for(let i=1;i<4;i++)ctx.lineTo(c[i][0],c[i][1]);ctx.closePath();ctx.stroke()}
    else{const [sx,sy]=iso(e.x,e.y),r=isShip(e)?ST[e.k].r*2.2:7.5;ctx.beginPath();ctx.ellipse(sx,sy,r,r*.48,0,0,7);ctx.stroke()}
  }
  if(placing==='fence'&&ghost&&ghost.tiles){for(const [tx,ty,ok] of ghost.tiles){poly(corners((tx+.5)*TS,(ty+.5)*TS,TS/2),ok?'rgba(120,255,140,.4)':'rgba(255,80,60,.45)')}}
  else if(placing&&ghost){
    const n=ST[placing].n,cx=(ghost.tx+n/2)*TS,cy=(ghost.ty+n/2)*TS;
    poly(corners(cx,cy,n*TS/2),ghost.ok?'rgba(120,255,140,.35)':'rgba(255,80,60,.4)');
    ctx.strokeStyle=ghost.ok?'#bfffca':'#ffb0a0';ctx.lineWidth=1;const c=corners(cx,cy,n*TS/2);ctx.beginPath();ctx.moveTo(c[0][0],c[0][1]);for(let i=1;i<4;i++)ctx.lineTo(c[i][0],c[i][1]);ctx.closePath();ctx.stroke();
  }
  vis.sort((a,b)=>(a.x+a.y)-(b.x+b.y));
  for(const e of vis){if(e.k==='farm')continue;if(isR(e))drawRes(e);else if(isB(e))drawB(e);else if(isShip(e))drawShip(e);else drawU(e)}
  for(const e of vis)if(!isR(e))hpBar(e);
  arrows=arrows.filter(a=>(a.l-=dt)>0);
  for(const a of arrows){if(a.fire){const p=1-a.l/a.L,[x0,y0]=iso(a.x,a.y),[x1,y1]=iso(a.tx,a.ty),ax=x0+(x1-x0)*p,ay=y0-14+(y1-8-y0+14)*p-Math.sin(p*Math.PI)*16;circ(ax,ay,2.4,'rgba(255,120,30,.55)');circ(ax,ay,1.2,'#ffe08a');continue}
    const p=1-a.l/.35,lift=a.hi?66:30,[x0,y0]=iso(a.x,a.y),[x1,y1]=iso(a.tx,a.ty),ax=x0+(x1-x0)*p,ay=y0-lift+(y1-8-y0+lift)*p-Math.sin(p*Math.PI)*12;line(ax,ay,ax-(x1-x0)*.06,ay-(y1-y0)*.06+1,'#2a1d12',1.1)}
  pings=pings.filter(p=>(p.l-=dt)>0);
  for(const p of pings){const [sx,sy]=iso(p.x,p.y),r=12-p.l*16;ctx.strokeStyle=p.c;ctx.globalAlpha=p.l*2;ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(sx,sy,r,r*.5,0,0,7);ctx.stroke();ctx.globalAlpha=1}
  fx=fx.filter(f=>(f.l-=dt)>0);
  for(const f of fx){
    const [sx,sy]=iso(f.x,f.y);ctx.globalAlpha=Math.min(1,f.l*1.5);
    if(f.k==='conv'){for(let i=0;i<10;i++){const a=i*.628+G.t*2,r=(1-f.l)*16;circ(sx+Math.cos(a)*r,sy-10+Math.sin(a)*r*.6,1.3,'#f2c641')}ctx.strokeStyle=f.c;ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(sx,sy-6,(1-f.l)*18,(1-f.l)*9,0,0,7);ctx.stroke()}
    else if(f.k==='boom'){for(let i=0;i<8;i++){circ(sx+Math.cos(i*.8)*(1.2-f.l)*20,sy-10-(1.2-f.l)*18+Math.sin(i*1.7)*6,4*f.l,'rgba(90,80,70,.6)')}}
    else circ(sx,sy-3,3*f.l+1,f.c);
    ctx.globalAlpha=1;
  }
  if(sbox){ctx.strokeStyle='#fff';ctx.lineWidth=1/z;ctx.setLineDash([4/z,3/z]);ctx.strokeRect(sbox.x0,sbox.y0,sbox.x1-sbox.x0,sbox.y1-sbox.y0);ctx.setLineDash([]);ctx.fillStyle='rgba(255,255,255,.08)';ctx.fillRect(sbox.x0,sbox.y0,sbox.x1-sbox.x0,sbox.y1-sbox.y0)}
  const one=sel.length===1&&M.get(sel[0]),q=one&&isB(one)&&one.q.length;
  $('qwrap').style.display=q?'block':'none';
  if(q)$('qbar').style.width=(100*one.qt/ST[one.q[0]].t)+'%';
}
function drawMini(){
  mctx.setTransform(1,0,0,1,0,0);mctx.clearRect(0,0,mm.width,mm.height);
  if(mini)mctx.drawImage(mini,0,0,mm.width,mm.height);
  const s=mm.width/150;mctx.setTransform(s*MS,0,0,s*MS,75*s,4*s);
  for(const e of G.ents){
    if(e.k==='tree')continue;const [sx,sy]=iso(e.x,e.y);
    mctx.fillStyle=MMC[e.o]||(e.k==='gold'?'#f2c641':e.k==='shoal'?'#9fe3ff':'#ff9a8a');
    const r=isB(e)?ST[e.k].n*14:isU(e)?12:8;mctx.fillRect(sx-r/2,sy-r/2,r,r);
  }
  mctx.strokeStyle='#fff';mctx.lineWidth=2/(s*MS)*.6;mctx.strokeRect(cam.x-cw/2/cam.z,cam.y-ch/2/cam.z,cw/cam.z,ch/cam.z);
}
/* ================= layout & loop ================= */
function fit(){
  const st=$('stage');cw=st.clientWidth;ch=st.clientHeight;dpr=Math.min(3,window.devicePixelRatio||1);
  cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr);
  mm.width=Math.round(150*Math.min(2,dpr));mm.height=Math.round(79*Math.min(2,dpr));
}
new ResizeObserver(fit).observe($('stage'));

let last=performance.now(),uiT=0;
function loop(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(G){
    if(running&&!G.over){if(NET.role==='client')clientStep(dt);else update(dt);uiT+=dt;if(uiT>.25){uiT=0;ui();drawMini()}}
    try{netTick(dt)}catch(e){console.error(e)}
    try{draw(running&&!G.over?dt:0)}catch(e){console.error(e)}
  }
  requestAnimationFrame(loop);
}

function overlay(html,music){$('card').innerHTML=html;$('ov').hidden=false;$('app').classList.add('menu');AU.want=!!music;if(music)musicStart();else musicStop()}
function hideOv(){$('ov').hidden=true;$('app').classList.remove('menu');AU.want=false;musicStop()}
const cap=s=>s[0].toUpperCase()+s.slice(1);
function seg(key,vals,label,fmt){return `<p class="lbl">${label}</p><div class="seg" role="radiogroup" aria-label="${label}">${vals.map(v=>`<button role="radio" data-k="${key}" data-v="${v}" aria-checked="${String(OPT[key])===String(v)}">${fmt?fmt(v):cap(String(v))}</button>`).join('')}</div>`}
function installHint(){
  const standalone=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
  return standalone?'':'<p class="dd" style="color:var(--gold)">For offline play, open this in Safari, tap Share, then Add to Home Screen.</p>';
}
function intro(resume){
  overlay(`<h1>Battle of Gotthard</h1><p>Build a village, raise an army, and outlast every rival tribe.</p>
  <ul><li><b>Drag</b> to look around, <b>pinch</b> to zoom, or tap the minimap.</li>
  <li><b>Tap</b> a unit to select it. <b>Hold, then drag</b> to box-select a group.</li>
  <li>Build <b>farms</b> for endless food and <b>storehouses</b> near far-off resources.</li>
  <li>Medium and large maps have an inland <b>sea</b>. Build a <b>dock</b> on the shore for fishing boats, trade cogs that sail off the map for gold, and fire galleys.</li>
  <li>Every tribe starts at <b>peace</b>. Use <b>Tribes</b> to declare war. A priest can quietly convert anyone, but if a soldier spots it, that tribe may strike it down.</li></ul>
  ${resume?'':installHint()}
  ${resume?'':seg('diff',['easy','normal','hard'],'Difficulty')+'<p class="dd" id="dd"></p>'+seg('size',['small','medium','large'],'Map size')+seg('foes',[1,2,3],'Rival tribes')+'<p class="dd" id="fd"></p>'}
  <button class="big" id="go">${resume?'Resume battle':'Start battle'}</button>${resume||!mpSupported()?'':'<button class="big alt" id="mp" style="margin-left:8px">Multiplayer</button>'}`,true);
  $('mp')&&($('mp').onclick=()=>{startAudio();mpMenu()});
  const DD={easy:'Relaxed rivals. They usually declare war after 10 to 17 minutes.',normal:'Steady rivals. War usually comes after 8 to 13 minutes.',hard:'Ruthless, efficient rivals. War usually comes after 6 to 10 minutes.'};
  const refresh=()=>{document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-checked',String(OPT[b.dataset.k])===b.dataset.v));
    $('dd').textContent=DD[OPT.diff];$('fd').textContent='Population limit '+[0,360,240,180][OPT.foes]+' per tribe. Rivals also fight each other.'};
  if(!resume){document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{OPT[b.dataset.k]=b.dataset.k==='foes'?+b.dataset.v:b.dataset.v;try{localStorage.setItem('bog-opt',JSON.stringify(OPT))}catch(e){}refresh()});refresh()}
  $('go').onclick=()=>{startAudio();if(!resume){newGame();buildTerrain();M=new Map(G.ents.map(e=>[e.id,e]))}hideOv();running=true;$('pause').textContent='Pause';ui(true);drawMini()};
}
function diplomacy(){
  if(!G||G.over)return;
  const was=running;if(!NET.role)running=false;
  const rows=G.tribes.filter(t=>t!==ME).map(t=>{
    if(G.dead[t])return `<div class="trow"><i style="background:${TEAM[t][0]};opacity:.4"></i><div><b>${TNAME[t]} tribe</b><small>Defeated</small></div></div>`;
    const w=atWar(ME,t),others=G.tribes.filter(u=>u!==ME&&u!==t&&!G.dead[u]&&atWar(t,u)).map(u=>TNAME[u]);
    return `<div class="trow"><i style="background:${TEAM[t][0]}"></i><div><b>${TNAME[t]} tribe</b><small>${w?'At war with you':'At peace with you'}${others.length?' · at war with '+others.join(', '):''}</small></div>${w?'':`<button data-war="${t}">Declare war</button>`}</div>`}).join('');
  overlay(`<h1 style="font-size:28px">Tribes</h1><p>War, once declared, lasts until one side falls.</p><div style="margin:14px 0 18px">${rows}</div><button class="big" id="back">Back to battle</button>`);
  document.querySelectorAll('[data-war]').forEach(b=>b.onclick=()=>{issue({a:'declare',t:b.dataset.war});hideOv();running=was});
  $('back').onclick=()=>{hideOv();running=was};
}
$('dip').onclick=diplomacy;
function end(r){
  G.over=r;running=false;
  overlay(`<h1>${r==='win'?'Victory':'Defeat'}</h1><p>${r==='win'?'Every rival Town Center has fallen.':'Your Town Center has fallen.'} ${cap(G.diff||'easy')} · ${cap(OPT.size)} map · Battle time ${Math.floor(G.t/60)}:${String(Math.floor(G.t%60)).padStart(2,'0')}.</p><button class="big" id="again">Play again</button>`,true);
  if(NET.role){$('again').textContent='Back to waiting room';$('again').onclick=()=>{if(NET.role==='host'){NET.phase='lobby';NET.peers.forEach(p=>p.ready=false);lobbyChanged()}showLobby()};return}
  $('again').onclick=()=>intro(false);
}
function startAudio(){auInit()}
function pauseMenu(){
  if(!G||G.over)return;
  if(NET.role==='client'){if(NET.phase==='game'){NET.sendHost({t:'pausereq'});msg('Asking the host to pause…')}return}
  if(NET.role==='host'){if(NET.phase==='game')pauseToLobby('The host called everyone back to the waiting room.');return}
  running=false;
  const tg=(id,on,label)=>`<button class="big alt tog" id="${id}" aria-pressed="${on}">${label}: ${on?'On':'Off'}</button>`;
  overlay(`<h1 style="font-size:30px">Paused</h1><p>${cap(G.diff||'easy')} · ${cap(OPT.size)} map · ${Math.floor(G.t/60)}:${String(Math.floor(G.t%60)).padStart(2,'0')}</p>
  <div style="display:grid;gap:8px;margin:16px 0">${tg('snd',OPT.sound!==false,'Sound effects')}${tg('mus',OPT.music!==false,'Menu music')}</div>
  <div style="display:flex;gap:8px;justify-content:center"><button class="big" id="res">Resume</button><button class="big alt" id="quit">Quit to menu</button></div>`,true);
  $('snd').onclick=()=>{setSound(OPT.sound===false);pauseMenu()};
  $('mus').onclick=()=>{setMusic(OPT.music===false);pauseMenu()};
  $('res').onclick=()=>{hideOv();running=true};
  $('quit').onclick=()=>{$('quit').textContent='Tap again to quit';$('quit').onclick=()=>intro(false)};
}
$('pause').onclick=pauseMenu;

function start(d){
  fit();
  if(d&&d.G&&!d.G.over&&d.G.seed&&d.G.tribes){G=d.G;setSize(G.N);POP=[0,360,240,180][G.foes];sel=d.sel||[];if(d.cam)cam=d.cam;buildTiles();gridDirty=true;rebuildGrid();bucketize();M=new Map(G.ents.map(e=>[e.id,e]));intro(true)}
  else{newGame();M=new Map(G.ents.map(e=>[e.id,e]));intro(false)}
  buildTerrain();ui(true);drawMini();requestAnimationFrame(loop);
}
window.claude?.hot?.snapshot?.(()=>({G,sel,cam}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
window.__game={get G(){return G},tap,update,ai,declare,get cam(){return cam},set running(v){running=v},newGame,buildTerrain,OPT,spiralB,train,startTrade,get mouths(){return mouths},get SEA(){return SEA}};
