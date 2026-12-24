'use strict';
// a negative radius makes canvas ellipse() throw and stops the frame; clamp it everywhere
{const el=CanvasRenderingContext2D.prototype.ellipse;CanvasRenderingContext2D.prototype.ellipse=function(x,y,rx,ry,...r){return el.call(this,x,y,rx>0?rx:0,ry>0?ry:0,...r)}}
/* ================= terrain art ================= */
const lerp=(a,b,t)=>a+(b-a)*t;
function hsl(h,s,l){return`hsl(${h},${s}%,${l}%)`}
function tileColor(i,j,nz,nz2){
  const k=tile[j*N+i],n=nz(i/5,j/5),m=nz2(i/2.3,j/2.3);
  if(LAND()!=='europe'){let dirt=0;if(k===0){const x=i*TS+5,y=j*TS+5,dd=Math.min(...G.tribes.map(t=>D(x,y,G.bases[t][0],G.bases[t][1])));dirt=Math.max(0,Math.min(1,1.25-dd/95+(n-.5)*.7))}const lc=landTileColor(i,j,n,m,dirt,k);if(lc)return lc}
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
  TSC=Math.min(1.5,Math.sqrt((IOS?8e6:14e6)/(W*H)));
  // Reuse one terrain canvas: iPhones have a hard cap on total canvas memory, and old canvases from
  // previous games aren't freed quickly, which can turn the whole map black.
  if(!terr)terr=document.createElement('canvas');terr.width=0;terr.height=0;terr.width=Math.round(W*TSC);terr.height=Math.round(H*TSC);
  const c=terr.getContext('2d');c.setTransform(TSC,0,0,TSC,(MW*K+pad)*TSC,pad*TSC);
  const T=(x,y)=>iso(x,y);
  // map edge thickness
  const e0=T(0,0),e1=T(MW,0),e2=T(MW,MW),e3=T(0,MW);
  c.fillStyle='#4a3a26';c.beginPath();c.moveTo(e3[0],e3[1]);c.lineTo(e2[0],e2[1]);c.lineTo(e2[0],e2[1]+18);c.lineTo(e3[0],e3[1]+18);c.fill();
  c.fillStyle='#352a1b';c.beginPath();c.moveTo(e2[0],e2[1]);c.lineTo(e1[0],e1[1]);c.lineTo(e1[0],e1[1]+18);c.lineTo(e2[0],e2[1]+18);c.fill();
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const p=[T(i*TS,j*TS),T((i+1)*TS,j*TS),T((i+1)*TS,(j+1)*TS),T(i*TS,(j+1)*TS)],col=tileColor(i,j,nz,nz2);
    // each tile is filled a little oversize so neighbours overlap with no seams (cheaper than outlining every tile)
    c.fillStyle=col;c.beginPath();c.moveTo(p[0][0],p[0][1]-.5);c.lineTo(p[1][0]+.8,p[1][1]);c.lineTo(p[2][0],p[2][1]+.5);c.lineTo(p[3][0]-.8,p[3][1]);c.closePath();c.fill();
  }
  // details
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const k=tile[j*N+i];
    for(let q=0;q<(k===0?5:k===3?1:2);q++){
      const [sx,sy]=T(i*TS+R()*TS,j*TS+R()*TS),r=R();
      if(landDetail(c,sx,sy,r,R,i,j,k))continue;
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

function drawShoal(e){
  const [sx,sy]=iso(e.x,e.y),t=G.t+e.id;
  ctx.strokeStyle='rgba(220,245,255,.45)';ctx.lineWidth=.8;
  for(let k=0;k<2;k++){const p=((t*.5+k*.5)%1);ctx.globalAlpha=1-p;ctx.beginPath();ctx.ellipse(sx,sy,6+p*10,(6+p*10)*.45,0,0,7);ctx.stroke()}
  ctx.globalAlpha=1;const n=Math.max(1,Math.min(4,Math.ceil(e.amt/60)));
  for(let k=0;k<n;k++){const a=t*1.4+k*2.1,fx2=sx+Math.cos(a)*6,fy=sy+Math.sin(a)*2.5;ctx.save();ctx.translate(fx2,fy);ctx.scale(Math.sin(a)>0?-1:1,1);ell(0,0,2.4,1,'#c9e6f0');poly([[2,0],[4,-1.2],[4,1.2]],'#c9e6f0');ctx.restore()}
}
// Trees, berry bushes and gold are drawn once per look and zoom level, then stamped: drawing hundreds of
// them as shapes every frame was the main cost on iPhones (menus and big maps were sluggish).
const RSC={sc:0,m:new Map()};
function resSprite(key,fn){
  const a=ctx.getTransform().a,sc=Math.min(4,Math.pow(1.25,Math.round(Math.log(Math.max(.05,a))/Math.log(1.25))));
  if(RSC.sc!==sc||RSC.m.size>400){RSC.sc=sc;RSC.m.clear()}
  let sp=RSC.m.get(key);
  if(!sp){const W=60,H=64,OX=26,OY=50,c=document.createElement('canvas');c.width=Math.ceil(W*sc);c.height=Math.ceil(H*sc);
    const g=c.getContext('2d'),old=ctx;g.setTransform(sc,0,0,sc,OX*sc,OY*sc);ctx=g;try{fn()}finally{ctx=old}sp={c,W,H,OX,OY};RSC.m.set(key,sp)}
  return sp}
function drawRes(e){
  if(e.k==='shoal')return drawShoal(e);
  const [sx,sy]=iso(e.x,e.y);
  let key=null,fake=null;
  if(e.k==='tree'){const v=Math.round((e.v||.5)*16)/16;key=LAND()+'t'+v;fake={k:'tree',v,id:0,amt:e.amt}}
  else if(e.k==='bush'){const n=Math.ceil(e.amt/18);key='b'+n;fake={k:'bush',amt:n*18,id:0}}
  else if(e.k==='gold'){const g=2+Math.round(Math.min(1,e.amt/400)*3);key='g'+g;fake={k:'gold',amt:(g-2)/3*400,id:0}}
  if(key){const sp=resSprite(key,()=>drawResRaw(fake,0,0,true));ctx.drawImage(sp.c,sx-sp.OX,sy-sp.OY,sp.W,sp.H);
    if(e.k==='gold'){const tw=(G.t*1.3+e.id*.37)%3;if(tw<.3){ctx.globalAlpha=1-tw/.3;line(sx+2,sy-9,sx+2,sy-3,'#fff',.6);line(sx-1,sy-6,sx+5,sy-6,'#fff',.6);ctx.globalAlpha=1}}
    return}
  drawResRaw(e,sx,sy)}
function drawResRaw(e,sx,sy,still){
  if(e.k==='tree'){
    if(landTree(e,sx,sy))return;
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
    const tw=(G.t*1.3+e.id*.37)%3;if(!still&&tw<.3){ctx.globalAlpha=1-tw/.3;line(sx+2,sy-9,sx+2,sy-3,'#fff',.6);line(sx-1,sy-6,sx+5,sy-6,'#fff',.6);ctx.globalAlpha=1}
  }
}

function hpBar(e){
  if(e.hp>=e.mhp||isB(e)&&!e.done)return;
  const [sx,sy]=iso(e.x,e.y),w=isB(e)?32:12,y=isB(e)?sy-half(e)*K-48:sy-27;
  ctx.fillStyle='#300';ctx.fillRect(sx-w/2,y,w,2.6);ctx.fillStyle=e.hp/e.mhp>.4?'#6ad26a':'#f06a4a';ctx.fillRect(sx-w/2,y,w*e.hp/e.mhp,2.6);
}

/* ---------- button icons: the game's own art, drawn once into small images ---------- */
const ICONS={};
function iconImg(k){const key=k+ME+ageOf(ME);if(!ICONS[key])ICONS[key]=makeIcon(k);return `<img class="ic" src="${ICONS[key]}" alt="">`}
function makeIcon(k){
  const S=72,cnv=document.createElement('canvas');cnv.width=cnv.height=S;const g=cnv.getContext('2d'),old=ctx;
  try{
    ctx=g;const s=ST[k],fake={id:7,k,o:ME,x:0,y:0,hp:1,mhp:1,done:1,bp:0,tx:0,ty:0,q:[],face:1,amt:100};
    if(k==='fence'){g.setTransform(2.6,0,0,2.6,S/2,S*.72);const [ax,ay]=iso(-12,0),[bx,by]=iso(12,0);for(const hh of [4,8])line(ax,ay-hh,bx,by-hh,'#9a6a3a',1.6);for(const t of [0,.5,1]){const px=ax+(bx-ax)*t,py=ay+(by-ay)*t;ctx.fillStyle='#6b4423';ctx.fillRect(px-1.3,py-11,2.6,11);poly([[px-1.6,py-11],[px,py-13.5],[px+1.6,py-11]],'#5a381c')}}
    else if(s.b){const sc=Math.min(2.4,(k==='farm'||k==='dock'?58:k==='tower'?30:50)/(s.n*TS*K));g.setTransform(sc,0,0,sc,S/2,S*(k==='tower'?.86:k==='fence'||k==='farm'?.6:.74));
      if(k==='farm')drawFarm(fake);else drawB(fake)}
    else if(s.ship){g.setTransform(1.7,0,0,1.7,S/2,S*.66);drawShip(fake)}
    else if(s.air){g.setTransform(2.1,0,0,2.1,S/2,S*.5+ALT*2.1);fake._hd=-.5;fake._sx=0;fake._sy=0;fake.nuke=k==='jet'?1:0;drawAir(fake)}
    else{g.setTransform(2.5,0,0,2.5,S/2,S*.86);drawU(fake)}
  }catch(e){}
  ctx=old;const url=cnv.toDataURL();cnv.width=cnv.height=0;return url;
}
/* ================= render ================= */
const RINGS={
  tower:e=>({atk:ST.tower.rng,sight:sightOf(e)}),
  sol:e=>({atk:ST.sol.rng+ST.sol.r+4,sight:sightOf(e)}),
  gal:e=>({atk:ST.gal.rng,sight:sightOf(e)}),
  jet:e=>({atk:ST.jet.rng,sight:sightOf(e),hunt:500}),
  bomber:e=>({atk:24,sight:sightOf(e),hunt:700}),
};
function draw(dt){
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#0b1710';ctx.fillRect(0,0,cv.width,cv.height);
  const z=cam.z;ctx.setTransform(dpr*z,0,0,dpr*z,dpr*(cw/2-cam.x*z),dpr*(ch/2-cam.y*z));
  ctx.imageSmoothingQuality='high';
  if(terr)ctx.drawImage(terr,-(MW*K+60),-60,terr.width/TSC,terr.height/TSC);
  const vx0=cam.x-cw/2/z-60,vx1=cam.x+cw/2/z+60,vy0=cam.y-ch/2/z-30,vy1=cam.y+ch/2/z+90;
  const vis=[];
  for(const e of G.ents){if(e.away||!shown(e))continue;const [sx,sy]=iso(e.x,e.y);if(sx<vx0||sx>vx1||sy<vy0||sy>vy1)continue;vis.push(e)}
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
  if(typeof drawRelics==='function')drawRelics(vx0,vx1,vy0,vy1);
  vis.sort((a,b)=>(a.x+a.y)-(b.x+b.y));
  // ruins are sorted in with everything else so units can walk behind them
  const dv=decoVisible(vx0,vx1,vy0,vy1),dl=dv.length?vis.concat(dv).sort((a,b)=>(a.x+a.y)-(b.x+b.y)):vis;
  for(const e of dl){if(e.deco){drawDeco(e);continue}if(e.k==='farm')continue;if(isR(e))drawRes(e);else if(isB(e))drawB(e);else if(isShip(e))drawShip(e);else if(!isAir(e))drawU(e)}
  for(const e of vis)if(!isR(e)&&!isAir(e))hpBar(e);
  for(const e of vis)if(isAir(e))drawAir(e);
  drawFog(ctx);
  // range rings for selected fighters: gold = how far it hits, dashed blue = how far it sees,
  // dotted orange = how far bombers and jets go hunting on their own
  {const pick=vis.filter(e=>e.o===ME&&ss.has(e.id)&&RINGS[e.k]&&(!isB(e)||e.done));if(pick.length){
    const many=pick.length>6;
    const ring=(sx,sy,r,c,dash,fill)=>{ctx.strokeStyle=c;ctx.lineWidth=many?1:1.4;ctx.setLineDash(dash);ctx.beginPath();ctx.ellipse(sx,sy,r*K*1.414,r*K*.707,0,0,7);ctx.stroke();ctx.setLineDash([]);if(fill){ctx.fillStyle=fill;ctx.fill()}};
    for(const e of pick){const [sx,sy]=iso(e.x,e.y),R=RINGS[e.k](e);
      if(R.hunt)ring(sx,sy,R.hunt,'rgba(255,150,60,.55)',[2,5]);
      if(R.sight&&!many)ring(sx,sy,R.sight,'rgba(120,200,255,.6)',[6,5]);
      if(R.atk)ring(sx,sy,R.atk,'rgba(255,200,80,.9)',[],many?null:'rgba(255,200,80,.08)');}
  }}
  arrows=arrows.filter(a=>(a.l-=dt)>0);
  for(const a of arrows){if(a.fire&&!(a.ag>=5)){const p=1-a.l/a.L,[x0,y0]=iso(a.x,a.y),[x1,y1]=iso(a.tx,a.ty),ax=x0+(x1-x0)*p,ay=y0-14+(y1-8-y0+14)*p-Math.sin(p*Math.PI)*16;circ(ax,ay,2.4,'rgba(255,120,30,.55)');circ(ax,ay,1.2,'#ffe08a');continue}
    if(a.ag>=9){const [x0,y0]=iso(a.x,a.y),[x1,y1]=iso(a.tx,a.ty),lift=a.hi?66:a.sh?14:12;ctx.globalAlpha=Math.min(1,a.l*4);line(x0,y0-lift,x1,y1-8,a.c||'#7fd3ff',1.6);ctx.globalAlpha=Math.min(1,a.l*2)*.4;line(x0,y0-lift,x1,y1-8,'#fff',3);ctx.globalAlpha=1;continue}
    if(a.ag>=5){const p=1-a.l/.35,[x0,y0]=iso(a.x,a.y),[x1,y1]=iso(a.tx,a.ty),lift=a.hi?66:14;circ(x0+(x1-x0)*p,y0-lift+(y1-8-y0+lift)*p,a.ag>=8?1:1.4,a.ag>=8?'#ffe08a':'#222');continue}
    const p=1-a.l/.35,lift=a.hi?66:30,[x0,y0]=iso(a.x,a.y),[x1,y1]=iso(a.tx,a.ty),ax=x0+(x1-x0)*p,ay=y0-lift+(y1-8-y0+lift)*p-Math.sin(p*Math.PI)*12;line(ax,ay,ax-(x1-x0)*.06,ay-(y1-y0)*.06+1,'#2a1d12',1.1)}
  pings=pings.filter(p=>(p.l-=dt)>0);
  for(const p of pings){const [sx,sy]=iso(p.x,p.y),r=Math.max(.5,12-p.l*16);ctx.strokeStyle=p.c;ctx.globalAlpha=p.l*2;ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(sx,sy,r,r*.5,0,0,7);ctx.stroke();ctx.globalAlpha=1}
  fx=fx.filter(f=>(f.l-=dt)>0);
  for(const f of fx){
    const [sx,sy]=iso(f.x,f.y);ctx.globalAlpha=Math.min(1,f.l*1.5);
    if(drawAirFx(f,sx,sy)||drawRelicFx(f,sx,sy)||drawTechFx(f,sx,sy)){}
    else if(f.k==='conv'){for(let i=0;i<10;i++){const a=i*.628+G.t*2,r=(1-f.l)*16;circ(sx+Math.cos(a)*r,sy-10+Math.sin(a)*r*.6,1.3,'#f2c641')}ctx.strokeStyle=f.c;ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(sx,sy-6,(1-f.l)*18,(1-f.l)*9,0,0,7);ctx.stroke()}
    else if(f.k==='boom'){for(let i=0;i<8;i++){circ(sx+Math.cos(i*.8)*(1.2-f.l)*20,sy-10-(1.2-f.l)*18+Math.sin(i*1.7)*6,4*f.l,'rgba(90,80,70,.6)')}}
    else circ(sx,sy-3,3*f.l+1,f.c);
    ctx.globalAlpha=1;
  }
  if(sbox){ctx.strokeStyle='#fff';ctx.lineWidth=1/z;ctx.setLineDash([4/z,3/z]);ctx.strokeRect(sbox.x0,sbox.y0,sbox.x1-sbox.x0,sbox.y1-sbox.y0);ctx.setLineDash([]);ctx.fillStyle='rgba(255,255,255,.08)';ctx.fillRect(sbox.x0,sbox.y0,sbox.x1-sbox.x0,sbox.y1-sbox.y0)}
  const one=sel.length===1&&M.get(sel[0]),q=one&&isB(one)&&one.q.length;
  $('qwrap').style.display=q?'block':'none';
  if(q)$('qbar').style.width=(100*one.qt/qTime(one,one.q[0]))+'%';
}
function drawMini(){
  mctx.setTransform(1,0,0,1,0,0);mctx.clearRect(0,0,mm.width,mm.height);
  if(mini)mctx.drawImage(mini,0,0,mm.width,mm.height);
  const s=mm.width/150;mctx.setTransform(s*MS,0,0,s*MS,75*s,4*s);
  drawFog(mctx);
  for(const e of G.ents){
    if(e.k==='tree'||e.away||!shown(e))continue;const [sx,sy]=iso(e.x,e.y);
    mctx.fillStyle=MMC[e.o]||(e.k==='gold'?'#f2c641':e.k==='shoal'?'#9fe3ff':'#ff9a8a');
    const r=isB(e)?ST[e.k].n*14:isU(e)?12:8;mctx.fillRect(sx-r/2,sy-r/2,r,r);
  }
  mctx.strokeStyle='#fff';mctx.lineWidth=2/(s*MS)*.6;mctx.strokeRect(cam.x-cw/2/cam.z,cam.y-ch/2/cam.z,cw/cam.z,ch/cam.z);
}
/* ================= layout & loop ================= */
// automatic quality: when frames come too slowly the map is drawn at a lower resolution, and sharper again once there's headroom
const QS=[1,.82,.68,.55];let QL=0,frameMs=16,slowT=0,fastT=0;
function fit(){
  const st=$('stage');cw=st.clientWidth;ch=st.clientHeight;dpr=Math.max(1,Math.min(3,window.devicePixelRatio||1)*QS[QL]);
  cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr);
  mm.width=Math.round(150*Math.min(2,dpr));mm.height=Math.round(79*Math.min(2,dpr));
}
new ResizeObserver(fit).observe($('stage'));

let last=performance.now(),uiT=0;
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const ERRS=[];
function logErr(e){console.error(e);const m=String(e&&e.message||e)+' @ '+String(e&&e.stack||'').split('\n')[1]?.trim();if(ERRS[ERRS.length-1]!==m){ERRS.push(m);if(ERRS.length>5)ERRS.shift();sendReport(m)}}
// send each new error once to the relay so it can be fixed (anonymous: the error text, game version, phone type and screen)
const SENT=new Set();
function sendReport(m){
  try{if(SENT.has(m)||SENT.size>=8||typeof relayBase!=='function'||!relayBase())return;SENT.add(m);
    const ua=navigator.userAgent,dev=/iPhone/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/Android/.test(ua)?'Android':/Mac/.test(ua)?'Mac':/Windows/.test(ua)?'Windows':'other',os=(ua.match(/OS (\d+[_.]\d+)/)||ua.match(/Android (\d+)/)||[])[1]||'';
    const go=v=>fetch(relayBase().replace(/^ws/,'http')+'/report',{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({m,v,ua:dev+' '+os.replace('_','.')+(matchMedia('(display-mode: standalone)').matches?' installed':''),w:innerWidth+'x'+innerHeight+' '+(G?(OPT.size||'')+' age '+(G.age&&G.age[ME]||0)+(NET.role?' mp':''):'menu')})}).catch(()=>{});
    // the game version is the offline-cache name, which the deploy stamps with the commit
    (window.caches?caches.keys():Promise.resolve([])).then(ks=>go((ks.find(k=>/^gotthard-[0-9a-f]{6,}/.test(k))||'').replace('gotthard-',''))).catch(()=>go(''))}catch(x){}
}
addEventListener('error',ev=>{try{logErr(ev.error||ev.message)}catch(x){}});
addEventListener('unhandledrejection',ev=>{try{logErr(ev.reason)}catch(x){}});
// If iOS drops the canvas (memory pressure), redraw the terrain when it comes back
cv.addEventListener('contextrestored',()=>{try{if(G){buildTerrain();ui(true)}}catch(e){logErr(e)}});
// Keep the game in portrait: lock where the browser allows it (installed Android app); elsewhere the
// "turn your phone upright" screen covers the game, and a solo game pauses until the phone is upright again
const landscape=()=>matchMedia('(orientation:landscape) and (max-height:520px) and (pointer:coarse)').matches;
let rotPaused=false;
function onRotate(){
  if(landscape()){if(running&&G&&!G.over&&!NET.role){running=false;rotPaused=true}}
  else{if(rotPaused){rotPaused=false;if($('ov').hidden)running=true}
    // iOS home-screen apps can come back from landscape scrolled down or with a stale height: reset both
    for(const ms of [60,250,600])setTimeout(()=>{try{scrollTo(0,0);document.documentElement.scrollTop=0;document.body.scrollTop=0;fit();ui(true)}catch(e){}},ms)}
}
addEventListener('resize',onRotate);addEventListener('orientationchange',onRotate);window.visualViewport&&visualViewport.addEventListener('resize',onRotate);screen.orientation&&screen.orientation.addEventListener&&screen.orientation.addEventListener('change',onRotate);
document.addEventListener('pointerdown',()=>{try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('portrait').catch(()=>{})}catch(e){}},{once:true});
let menuDrawT=0,fogT=0;
function loop(now){
  const raw=now-last,dt=Math.min(.05,raw/1000);last=now;
  if(running&&G&&!G.over&&raw<250&&!document.hidden){frameMs=frameMs*.94+raw*.06;
    if(frameMs>27){slowT+=raw;fastT=0;if(slowT>2500&&QL<QS.length-1){QL++;slowT=0;frameMs=20;fit()}}
    else if(frameMs<18.5){fastT+=raw;slowT=0;if(fastT>12000&&QL>0){QL--;fastT=0;fit()}}
    else{slowT=Math.max(0,slowT-raw);fastT=0}}
  // behind menus the map only needs ~8 frames a second: saves battery and keeps the music smooth
  if(G&&$('app').classList.contains('menu')&&!running){menuDrawT+=dt;if(menuDrawT<.12){requestAnimationFrame(loop);return}menuDrawT=0}
  if(G){
    fogT+=dt;if((fogT>.35&&(!running||NET.role==='client'||G.over))||fogFor!==G){fogT=0;try{visTick()}catch(e){logErr(e)}}   // the simulation updates it while a game runs
    if(running&&!G.over){try{if(NET.role==='client')clientStep(dt);else update(dt)}catch(e){logErr(e)}uiT+=dt;if(uiT>.25){uiT=0;try{ui();drawMini()}catch(e){logErr(e)}}}
    try{netTick(dt)}catch(e){console.error(e)}
    try{draw(running&&!G.over?dt:0)}catch(e){logErr(e)}
  }
  requestAnimationFrame(loop);
}

function overlay(html,music){$('card').innerHTML=html;$('ov').hidden=false;$('app').classList.add('menu');AU.want=!!music;if(music)musicStart();else musicStop();try{landMusicStop()}catch(e){}}
function hideOv(){$('ov').hidden=true;$('app').classList.remove('menu');AU.want=false;musicStop();try{landMusicStart()}catch(e){}}
const cap=s=>s[0].toUpperCase()+s.slice(1);
function seg(key,vals,label,fmt){return `<p class="lbl">${label}</p><div class="seg" role="radiogroup" aria-label="${label}">${vals.map(v=>`<button role="radio" data-k="${key}" data-v="${v}" aria-checked="${String(OPT[key])===String(v)}">${fmt?fmt(v):cap(String(v))}</button>`).join('')}</div>`}
function installHint(){
  const standalone=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
  if(standalone)return '';
  const and=/Android/i.test(navigator.userAgent);
  if(window.__bip)return '<button class="big alt" id="inst" style="margin-top:10px">Install the game</button>';
  if(IOS||and)return `<button class="big alt" id="inst" style="margin-top:10px">${IOS?'Install on iPhone':'Install the game'}</button>`;
  return '';
}
function installGuide(){
  const and=/Android/i.test(navigator.userAgent),safari=IOS&&!/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
  const shareIc='<svg viewBox="0 0 24 24" width="20" height="20" style="vertical-align:-4px"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" stroke="#7fb8ff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10H6v10h12V10h-2" stroke="#7fb8ff" stroke-width="2" fill="none" stroke-linejoin="round"/></svg>';
  const steps=IOS?[
    safari?`Tap <b>Share</b> ${shareIc} in Safari's bar. If you don't see it, tap <b>•••</b> first.`:`Tap <b>Share</b> ${shareIc} next to the address bar.`,
    'Scroll down and tap <b>Add to Home Screen</b>.',
    'Keep <b>Open as Web App</b> on, then tap <b>Add</b>.',
    'Open Battle of Gotthard from your Home Screen. It works offline.']
   :['Tap the browser menu <b>⋮</b> (top right).','Tap <b>Install app</b> or <b>Add to Home screen</b>.','Tap <b>Install</b>, then open the game from your Home Screen.'];
  const el=document.createElement('div');el.id='guide';
  el.innerHTML=`<div class="gcard"><h2>Install the game</h2><ol>${steps.map(s=>`<li>${s}</li>`).join('')}</ol><button class="big" id="gok">Got it</button></div>${IOS?'<div class="garrow">⬇</div>':''}`;
  document.body.appendChild(el);
  el.onclick=ev=>{if(ev.target===el||ev.target.id==='gok')el.remove()};
}
function wireInstall(){
  const b=$('inst');if(!b)return;
  b.onclick=async()=>{
    if(window.__bip){const p=window.__bip;window.__bip=null;try{await p.prompt();const r=await p.userChoice;if(r&&r.outcome==='accepted')b.remove()}catch(e){installGuide()}}
    else installGuide();
  };
}
window.addEventListener('appinstalled',()=>{window.__bip=null;const b=$('inst');if(b)b.remove();msg&&msg('Installed! Open it from your Home Screen.')});
function hasGame(){return G&&!G.over&&G.t>3&&!NET.role&&Object.keys(G.humans||{}).length<=1&&G.ents&&G.ents.some(e=>e.o===ME&&e.k==='tc')}
function intro(){
  // an invite link (…/#K7QF) goes straight to joining that room
  if(!window._hashUsed&&/^#[A-Za-z0-9]{4,6}$/.test(location.hash)&&typeof relayBase==='function'&&relayBase()){window._hashUsed=1;mpMenu({code:location.hash.slice(1).toUpperCase()});return}
  const g=hasGame();
  overlay(`<h1>Battle of Gotthard</h1><p>Build a village, raise an army, rise through the ages and outlast every rival tribe.</p>
  ${installHint()}
  <div style="display:grid;gap:10px;margin-top:18px">
  ${g?`<button class="big" id="resume">Resume battle<small style="display:block;font-size:12px;font-weight:600;opacity:.75">${AGES[G.age&&G.age[ME]||0]} Age · ${cap(G.diff||'easy')} · ${Math.floor(G.t/60)} min · saved</small></button>`:''}
  ${(()=>{const m=typeof mpSaved==='function'&&relayBase()&&mpSaved();return m?`<button class="big alt" id="rmp">Resume online game<small style="display:block;font-size:12px;font-weight:600;opacity:.75">${esc(m.gname||m.room)} · ${Math.floor(m.G.t/60)} min · saved</small></button>`:''})()}
  <button class="big${g?' alt':''}" id="solo">${g?'New single player game':'Single player'}</button>${mpSupported()?'<button class="big alt" id="mp">Multiplayer</button>':''}${savesList().length?`<button class="big alt" id="saved">Saved games (${savesList().length})</button>`:''}<button class="big alt" id="howto">How to play</button></div>`,true);
  wireInstall();
  $('resume')&&($('resume').onclick=()=>{startAudio();hideOv();running=true;ui(true);drawMini()});
  $('solo').onclick=()=>{startAudio();soloSetup()};
  $('rmp')&&($('rmp').onclick=()=>{startAudio();resumeOnline()});
  $('mp')&&($('mp').onclick=()=>{startAudio();mpMenu()});
  $('howto').onclick=()=>{startAudio();showHelp(()=>intro())};
  $('saved')&&($('saved').onclick=()=>{startAudio();savedGamesScreen()});
}
function soloSetup(){
  overlay(`<h1 style="font-size:30px">Single player</h1>
  ${seg('land',Object.keys(LANDS),'Land',v=>LANDS[v])}${seg('diff',['easy','normal','hard'],'Difficulty')}${seg('size',['small','medium','large'],'Map size')}${seg('foes',[1,2,3],'Rival tribes')}
  <details style="margin:10px 0"><summary class="lbl" style="cursor:pointer">How to play</summary><ul>
  <li><b>Drag</b> to look around, <b>pinch</b> to zoom, or tap the minimap.</li>
  <li><b>Tap</b> a unit to select it. <b>Hold, then drag</b> to box-select a group.</li>
  <li>Build <b>farms</b> for endless food and <b>storehouses</b> near far-off resources. <b>Fences</b> block everyone, including your own people.</li>
  <li>Build a <b>school</b> to rise through 11 ages. Each age makes everything 12% stronger.</li>
  <li>Most maps have a <b>sea</b> or lake: a <b>dock</b> builds fishing boats, trade cogs and fire galleys.</li>
  <li>Every tribe starts at <b>peace</b>. Use <b>Tribes</b> to declare war, demand tribute or send gifts.</li></ul></details>
  <div style="display:grid;gap:8px;margin-top:8px"><button class="big" id="go">Start battle</button><button class="big alt" id="bk">Back</button></div>`,true);
  const refresh=()=>{document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-checked',String(OPT[b.dataset.k])===b.dataset.v));};
  document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{OPT[b.dataset.k]=b.dataset.k==='foes'?+b.dataset.v:b.dataset.v;try{localStorage.setItem('bog-opt',JSON.stringify(OPT))}catch(e){}refresh()});refresh();
  $('go').onclick=()=>{startAudio();newGame();buildTerrain();M=new Map(G.ents.map(e=>[e.id,e]));hideOv();running=true;ui(true);drawMini()};
  $('bk').onclick=()=>intro(false);
}
function diplomacy(){
  if(!G||G.over)return;
  const was=running;if(!NET.role)running=false;
  const rows=G.tribes.filter(t=>t!==ME).map(t=>{
    if(G.dead[t])return `<div class="trow"><i style="background:${TEAM[t][0]};opacity:.4"></i><div><b>${TNAME[t]} tribe</b><small>Defeated</small></div></div>`;
    const w=atWar(ME,t),others=G.tribes.filter(u=>u!==ME&&u!==t&&!G.dead[u]&&atWar(t,u)).map(u=>TNAME[u]);
    return `<div class="trow"><i style="background:${TEAM[t][0]}"></i><div><b>${TNAME[t]} tribe</b><small>${AGES[G.age[t]||0]} Age · ${mood(ME,t)}${others.length?' · at war with '+others.join(', '):''}</small></div><button data-talk="${t}" class="sm">Talk</button>${w?'':`<button data-war="${t}">War</button>`}</div>`}).join('');
  overlay(`<h1 style="font-size:28px">Tribes</h1><p>You are in the ${AGES[G.age[ME]||0]} Age. Use Talk to demand tribute or send gold gifts. A tribe at war that pays your demand makes peace.</p><div style="margin:14px 0 18px">${rows}</div><button class="big" id="back">Back to battle</button>`);
  document.querySelectorAll('[data-war]').forEach(b=>b.onclick=()=>{issue({a:'declare',t:b.dataset.war});hideOv();running=was});
  document.querySelectorAll('[data-talk]').forEach(b=>b.onclick=()=>{const t=b.dataset.talk;hideOv();running=was;sel=[];focusT=t;const tc=G.ents.find(e=>e.o===t&&e.k==='tc');if(tc)centerOn(tc);ui(true)});
  $('back').onclick=()=>{hideOv();running=was};
}
$('dip').onclick=diplomacy;
function end(r){
  try{if(NET.role==='host')localStorage.removeItem('bog-mp-save')}catch(e){}
  G.over=r;running=false;if(!NET.role)clearSave();
  overlay(`<h1>${r==='win'?'Victory':'Defeat'}</h1><p>${r==='win'?'Every rival Town Center has fallen.':'Your Town Center has fallen.'} ${cap(G.diff||'easy')} · ${cap(OPT.size)} map · Battle time ${Math.floor(G.t/60)}:${String(Math.floor(G.t%60)).padStart(2,'0')}.</p>${r==='win'&&!NET.role?'<button class="big" id="playon">Play on with a new tribe</button>':''}<button class="big${r==='win'&&!NET.role?' alt':''}" id="again">Play again</button>`,true);
  const po=$('playon');if(po)po.onclick=()=>{if(playOn()){hideOv();running=true;ui(true);drawMini()}else msg('There is no room for a new tribe')};
  if(NET.role){$('again').textContent='Back to waiting room';$('again').onclick=()=>{if(NET.role==='host'){NET.phase='lobby';NET.peers.forEach(p=>p.ready=false);lobbyChanged()}showLobby()};return}
  $('again').onclick=()=>intro(false);
}
function startAudio(){auInit()}
// Title screen: phones only allow sound after a tap, so the first tap here starts the music for the menus
function splash(){
  overlay(`<div style="padding:28px 0 8px"><h1 style="font-size:40px;line-height:1.05">Battle of<br>Gotthard</h1>
  <p style="margin:18px 0 4px">Rise from the Stone Age to the stars.</p>
  <p class="tap2" style="margin-top:26px;font-weight:800;color:var(--gold);letter-spacing:.06em">TAP TO START</p></div>`,false);
  const go=ev=>{ev.preventDefault();$('ov').removeEventListener('pointerup',go);AU.want=true;startAudio();
    const until=performance.now()+450,block=e=>{if(performance.now()<until){e.stopPropagation();e.preventDefault()}};document.addEventListener('click',block,true);setTimeout(()=>document.removeEventListener('click',block,true),500);
    intro(false)};
  $('ov').addEventListener('pointerup',go);
}
function pauseMenu(){
  if(!G||G.over)return;
  if(NET.role==='client'){if(NET.phase==='game'){NET.sendHost({t:'pausereq'});msg('Asking the host to pause…')}return}
  if(NET.role==='host'){if(NET.phase==='game')pauseToLobby('The host called everyone back to the waiting room.');return}
  running=false;
  const tg=(id,on,label)=>`<button class="big alt tog" id="${id}" aria-pressed="${on}">${label}: ${on?'On':'Off'}</button>`;
  overlay(`<h1 style="font-size:30px">Settings</h1><p>Game paused · ${cap(OPT.size)} map · ${Math.floor(G.t/60)}:${String(Math.floor(G.t%60)).padStart(2,'0')}</p>
  ${seg('gdiff',['easy','normal','hard'],'Difficulty')}
  <div style="display:grid;gap:8px;margin:16px 0">${tg('snd',OPT.sound!==false,'Sound effects')}${tg('mus',OPT.music!==false,'Menu music')}${tg('gmus',OPT.gmusic!==false,'Game music')}<button class="big alt" id="howto">How to play</button></div>
  ${ERRS.length?`<details><summary class="dd">Error report (${ERRS.length})</summary><pre class="dd" style="white-space:pre-wrap;font-size:11px">${ERRS.map(esc).join('\n')}</pre></details>`:''}
  <div style="display:flex;gap:8px;justify-content:center"><button class="big" id="res">Resume</button><button class="big alt" id="quit">Save &amp; exit</button></div>`,true);
  document.querySelectorAll('.seg button[data-k="gdiff"]').forEach(b=>{b.setAttribute('aria-checked',String(b.dataset.v===(G.diff||'easy')));b.onclick=()=>{G.diff=b.dataset.v;OPT.diff=b.dataset.v;try{localStorage.setItem('bog-opt',JSON.stringify(OPT))}catch(e){}pauseMenu()}});
  $('snd').onclick=()=>{setSound(OPT.sound===false);pauseMenu()};
  $('mus').onclick=()=>{setMusic(OPT.music===false);pauseMenu()};
  $('gmus').onclick=()=>{OPT.gmusic=OPT.gmusic===false;saveOpt();pauseMenu()};
  $('howto').onclick=()=>showHelp(()=>pauseMenu());
  $('res').onclick=()=>{hideOv();running=true};
  $('quit').onclick=()=>{saveGame();intro();msg('Battle saved. Tap Resume battle to carry on.')};
}
$('pause').onclick=pauseMenu;

// put a saved game back in place (single player or a hosted online game)
function restoreG(d){
  if(!(d&&d.G&&!d.G.over&&d.G.seed&&d.G.tribes))return false;
  G=d.G;setTimeout(()=>{try{buildTreeGrid()}catch(e){}},0);G.age=G.age||{};G.rel=G.rel||{};G.sat=G.sat||{};G.tpt=G.tpt||{};G.pend=G.pend||[];G.magic=G.magic||{};if(!G.tech){G.legacy=1;G.tech={};for(const t of G.tribes)grantUpTo(t,G.age[t]||0)}G.relicHint=G.relicHint||{};if(!G.relics){try{placeRelics()}catch(e){G.relics=[]}}G.pid=G.pid||1;G.land=G.land||'europe';setSize(G.N);applyColors();POP=[0,360,240,180][G.foes];sel=d.sel||[];if(d.cam)cam=d.cam;buildTiles();gridDirty=true;rebuildGrid();bucketize();M=new Map(G.ents.map(e=>[e.id,e]));return true;
}
function start(d){
  fit();
  if(restoreG(d))intro(true)
  else{const sz=OPT.size;OPT.size='small';try{newGame()}finally{OPT.size=sz}M=new Map(G.ents.map(e=>[e.id,e]));intro()}   // the map behind the title is only scenery: keep it small so the app opens fast
  buildTerrain();ui(true);drawMini();requestAnimationFrame(loop);
}
window.claude?.hot?.snapshot?.(()=>({G,sel,cam}));
/* ---------- autosave: single-player games are saved on the phone and offered as "Resume battle" ---------- */
const SAVE_KEY='bog-save-v1';
function saveGame(){
  if(!G||G.over||NET.role||!G.t||G.t<5)return;
  if(!G.saveId)G.saveId=Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  try{fogSave();localStorage.setItem(SAVE_KEY,JSON.stringify({G,sel,cam,v:1,at:Date.now()}))}catch(e){logErr&&logErr(e)}
  try{saveToList()}catch(e){}
}
function clearSave(){try{localStorage.removeItem(SAVE_KEY)}catch(e){}}
function loadSave(){try{const d=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');return d&&d.G&&!d.G.over?d:null}catch(e){return null}}
setInterval(()=>{if(running)saveGame()},15000);
// leaving the app: save, pause a solo game behind the Settings screen, and silence all sound until it's back in focus
function appAway(){
  saveGame();try{saveToList(true)}catch(e){}try{mpSave()}catch(e){}
  if(G&&running&&!G.over&&!NET.role){try{pauseMenu()}catch(e){running=false}}
  try{if(AU.ctx&&AU.ctx.state==='running')AU.ctx.suspend()}catch(e){}
}
function appBack(){try{if(AU.ctx&&AU.ctx.state!=='running'&&!document.hidden)AU.ctx.resume()}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)appAway();else appBack()});
addEventListener('blur',()=>{try{if(AU.ctx&&AU.ctx.state==='running')AU.ctx.suspend()}catch(e){}});
addEventListener('focus',appBack);addEventListener('pageshow',appBack);
addEventListener('pagehide',saveGame);
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data&&window.claude.hot.data.G?window.claude.hot.data:(loadSave()||{}));
window.__game={get G(){return G},tap,update,ai,declare,get cam(){return cam},set running(v){running=v},newGame,buildTerrain,OPT,spiralB,train,startTrade,get mouths(){return mouths},get SEA(){return SEA}};
