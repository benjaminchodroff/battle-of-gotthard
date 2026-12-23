'use strict';
/* ================= ages and their look =================
   Each of the 11 ages has its own building style (walls, windows, roof, extras) and its own unit gear.
   Health and damage grow 12% per age; the numbers live in core.js, the looks live here. */
const AGES=['Stone','Copper','Bronze','Iron','Writing','Enlightenment','Industrial','Steam','Flight','Space','Interstellar'];
const AST=[
  {wall:['#a3906f','#7f6d52'],pat:'stone',roof:'thatch',win:'none',extra:'torch',trim:'#8a6a3a'},
  {wall:['#b98f6c','#93704f'],pat:'plank',roof:'hip',win:'slit',extra:'banner',trim:'#c8733a'},
  {wall:['#d8bd8c','#b39a6c'],pat:'stone',roof:'gable',win:'slit',extra:'urns',trim:'#b08d57'},
  {wall:['#a9acae','#85898c'],pat:'stone',roof:'hip',win:'arch',extra:'shields',trim:'#5b6066'},
  {wall:['#ece6d6','#cbc3b0'],pat:'plaster',roof:'gable',win:'arch',extra:'columns',trim:'#c9a24f'},
  {wall:['#bf6e52','#9a5640'],pat:'brick',roof:'dome',win:'glass',extra:'clock',trim:'#f2e6c8'},
  {wall:['#8f4b3a','#6f392c'],pat:'brick',roof:'flat',win:'glass',extra:'chimney',trim:'#3b3b3b'},
  {wall:['#6d6158','#544a43'],pat:'panel',roof:'flat',win:'lit',extra:'stack',trim:'#c79a3a'},
  {wall:['#cfd3d6','#a9aeb2'],pat:'panel',roof:'flat',win:'glass',extra:'mast',trim:'#e04a3a'},
  {wall:['#eef2f5','#c7ced5'],pat:'panel',roof:'glassdome',win:'glass',extra:'dish',trim:'#4aa3ff'},
  {wall:['#3d4554','#2b313c'],pat:'panel',roof:'spire',win:'glow',extra:'beacon',trim:'glow'}
];
const ageOf=o=>(G&&G.age&&G.age[o])||0;
const stOf=o=>AST[Math.min(10,ageOf(o))];

/* ---------- building parts ---------- */
function facePattern(c,hg,st,ag){
  const faces=[[c[3],c[2]],[c[2],c[1]]];
  ctx.lineWidth=.6;
  if(st.pat==='stone'){ctx.strokeStyle='rgba(60,45,30,.35)';for(const [a,q] of faces){for(let v=5;v<hg;v+=5){const p1=fp(a,q,0,v),p2=fp(a,q,1,v);ctx.beginPath();ctx.moveTo(p1[0],p1[1]);ctx.lineTo(p2[0],p2[1]);ctx.stroke()}}}
  else if(st.pat==='plank'){ctx.strokeStyle='rgba(50,30,10,.35)';for(const [a,q] of faces)for(let u=.1;u<1;u+=.12){const p1=fp(a,q,u,0),p2=fp(a,q,u,hg);ctx.beginPath();ctx.moveTo(p1[0],p1[1]);ctx.lineTo(p2[0],p2[1]);ctx.stroke()}}
  else if(st.pat==='brick'){ctx.strokeStyle='rgba(40,20,10,.3)';for(const [a,q] of faces){for(let v=3.5,r=0;v<hg;v+=3.5,r++){const p1=fp(a,q,0,v),p2=fp(a,q,1,v);ctx.beginPath();ctx.moveTo(p1[0],p1[1]);ctx.lineTo(p2[0],p2[1]);ctx.stroke();for(let u=(r%2)*.07;u<1;u+=.14){const s1=fp(a,q,u,v),s2=fp(a,q,u,v-3.5);ctx.beginPath();ctx.moveTo(s1[0],s1[1]);ctx.lineTo(s2[0],s2[1]);ctx.stroke()}}}}
  else if(st.pat==='panel'){ctx.strokeStyle=ag>=10?'rgba(120,200,255,.35)':'rgba(0,0,0,.18)';for(const [a,q] of faces){for(let u=.25;u<1;u+=.25){const p1=fp(a,q,u,0),p2=fp(a,q,u,hg);ctx.beginPath();ctx.moveTo(p1[0],p1[1]);ctx.lineTo(p2[0],p2[1]);ctx.stroke()}const b1=fp(a,q,0,hg*.5),b2=fp(a,q,1,hg*.5);ctx.beginPath();ctx.moveTo(b1[0],b1[1]);ctx.lineTo(b2[0],b2[1]);ctx.stroke()}}
  else if(st.pat==='plaster'){for(const [a,q] of faces)quadOn(a,q,0,1,0,2,'rgba(0,0,0,.1)')}
}
function windows(c,hg,st,tc,us){
  if(st.win==='none')return;
  const col=st.win==='slit'?'#2c2016':st.win==='arch'?'#3b2f24':st.win==='glass'?'#9fd3f2':st.win==='lit'?'#ffd27a':tc[0];
  const y0=hg*.45,y1=hg*(st.win==='slit'?.85:.78);
  for(const [a,q,list] of [[c[3],c[2],us[0]],[c[2],c[1],us[1]]])for(const u of list){
    const w=st.win==='slit'?.05:.11;quadOn(a,q,u,u+w,y0,y1,col);
    if(st.win==='glass'){quadOn(a,q,u,u+w,y0,y0+1,'#5a6a74');quadOn(a,q,u+w/2-.005,u+w/2+.005,y0,y1,'#5a6a74')}
    if(st.win==='glow'){ctx.globalAlpha=.35;quadOn(a,q,u-.02,u+w+.02,y0-1,y1+1,tc[0]);ctx.globalAlpha=1}
  }
}
function door(c,hg,st,u0=.42,u1=.58){
  const dh=Math.min(12,hg*.62),col=st.pat==='panel'?'#2a2f36':st.pat==='brick'?'#3a2418':'#3a2a1a';
  quadOn(c[3],c[2],u0,u1,0,dh,col);quadOn(c[3],c[2],u0+.02,u1-.02,0,dh-1.5,st.win==='glow'?'#151a22':'#241810');
}
function walls(x,y,h,hg,st,ag){
  const c=box(x,y,h,hg,st.wall[0],st.wall[1]);facePattern(c,hg,st,ag);
  if(st.extra==='columns'){for(const [a,q,sh] of [[c[3],c[2],'#d9d1c0'],[c[2],c[1],'#b5ad9b']])for(let u=.05;u<1;u+=.24){quadOn(a,q,u,u+.06,0,hg,'#fbf8f1');quadOn(a,q,u+.06,u+.08,0,hg,sh)}}
  if(st.trim!=='glow'){quadOn(c[3],c[2],0,1,hg-1.5,hg,st.trim);quadOn(c[2],c[1],0,1,hg-1.5,hg,st.trim)}
  return c;
}
function domeRoof(x,y,h,base,tc,glass){
  const [cx,cy]=up(iso(x,y),base),rx=h*K*1.7,ry=h*K*1.05;
  ctx.save();if(glass)ctx.globalAlpha=.75;
  ctx.fillStyle=glass?'#bfe6ff':tc[0];ctx.beginPath();ctx.ellipse(cx,cy,rx,rx*.5,0,0,Math.PI);ctx.ellipse(cx,cy,rx,ry,0,Math.PI,0);ctx.fill();
  ctx.fillStyle=glass?'rgba(255,255,255,.55)':'rgba(255,255,255,.22)';ctx.beginPath();ctx.ellipse(cx-rx*.35,cy-ry*.55,rx*.25,ry*.2,0,0,7);ctx.fill();ctx.restore();
  ctx.strokeStyle=glass?tc[0]:'rgba(0,0,0,.25)';ctx.lineWidth=glass?1.6:.7;ctx.beginPath();ctx.ellipse(cx,cy,rx,rx*.5,0,0,Math.PI);ctx.stroke();
  return[cx,cy-ry];
}
function roofBy(x,y,h,base,rh,st,tc,wallCol,ag){
  const r=st.roof;
  if(r==='thatch'){const straw=['#d9b66a','#c49f55','#a8843f'];hipRoof(x,y,h+1.5,base,rh*.85,straw);
    const c=corners(x,y,h+1.5).map(p=>up(p,base));quadOn(c[3],c[2],0,1,-1.5,0,tc[0]);quadOn(c[2],c[1],0,1,-1.5,0,tc[1]);return up(iso(x,y),base+rh*.85)}
  if(r==='hip'){hipRoof(x,y,h+2.5,base,rh,tc);return up(iso(x,y),base+rh)}
  if(r==='gable'){gableRoof(x,y,h+2.5,base,rh,tc,wallCol);return up(iso(x,y),base+rh)}
  if(r==='dome')return domeRoof(x,y,h,base,tc,false);
  if(r==='glassdome'){const c=corners(x,y,h).map(p=>up(p,base));poly(c,'#9aa3ab');return domeRoof(x,y,h*.9,base,tc,true)}
  if(r==='flat'){const c=corners(x,y,h+.5).map(p=>up(p,base));poly(c,ag>=8?'#8e959b':'#5a5550');const p2=corners(x,y,h+.5).map(p=>up(p,base+2));
    poly([c[3],c[2],p2[2],p2[3]],tc[0]);poly([c[2],c[1],p2[1],p2[2]],tc[1]);return up(iso(x,y),base+2)}
  if(r==='spire'){const c=corners(x,y,h).map(p=>up(p,base)),a=up(iso(x,y),base+rh*1.8);poly(c,'#262b34');
    poly([c[3],c[2],a],tc[1]);poly([c[2],c[1],a],tc[2]);ctx.globalAlpha=.5+.3*Math.sin(G.t*3);circ(a[0],a[1],3,tc[0]);ctx.globalAlpha=1;
    for(const p of [c[3],c[2],c[1]]){line(p[0],p[1],a[0],a[1],'rgba(140,220,255,.5)',.7)}return a}
  return up(iso(x,y),base);
}
function smoke(px,py,id,col){for(let k=0;k<3;k++){const t=((G.t*.6+k/3+id*.13)%1);ctx.globalAlpha=(1-t)*.5;circ(px+t*6+Math.sin(G.t+k)*1.5,py-t*16,2+t*4,col);ctx.globalAlpha=1}}
function extrasBy(x,y,h,hg,top,st,tc,b,c){
  const e=st.extra;
  if(e==='torch'){const p=fp(c[3],c[2],.3,hg*.55);line(p[0],p[1]+4,p[0],p[1],'#5b3a1e',1.1);const f=1+Math.sin(G.t*12+b.id)*.25;circ(p[0],p[1]-1,1.8*f,'rgba(255,140,40,.85)');circ(p[0],p[1]-1.3,.9*f,'#ffe08a')}
  else if(e==='banner'){const p=fp(c[2],c[1],.25,hg);line(p[0],p[1],p[0],p[1]-9,'#3a2a1a',1);poly([[p[0],p[1]-9],[p[0]+5,p[1]-8],[p[0]+5,p[1]-3],[p[0],p[1]-4]],tc[0])}
  else if(e==='urns'){for(const u of [.1,.9]){const p=fp(c[3],c[2],u,0);ell(p[0],p[1]-2.5,1.8,2.6,st.trim);ell(p[0],p[1]-5,1.2,.6,'#6b5233')}}
  else if(e==='shields'){for(const u of [.2,.78]){const p=fp(c[3],c[2],u,hg*.55);circ(p[0],p[1],2.3,tc[0]);circ(p[0],p[1],.9,st.trim)}}
  else if(e==='clock'){const p=fp(c[3],c[2],.5,hg*.82);circ(p[0],p[1],2.6,'#f5efdc');line(p[0],p[1],p[0],p[1]-1.8,'#333',.6);line(p[0],p[1],p[0]+1.2,p[1],'#333',.6)}
  else if(e==='chimney'){const p=fp(c[0],c[1],.4,hg);ctx.fillStyle='#7a3b2c';ctx.fillRect(p[0]-2,p[1]-10,4,10);ctx.fillStyle='#5a2a20';ctx.fillRect(p[0]-2.4,p[1]-11,4.8,1.6);smoke(p[0],p[1]-12,b.id,'#9a9a9a')}
  else if(e==='stack'){const p=fp(c[0],c[1],.35,hg);ctx.fillStyle='#4a4a4a';ctx.fillRect(p[0]-1.8,p[1]-16,3.6,16);ctx.fillStyle=st.trim;ctx.fillRect(p[0]-2.2,p[1]-12,4.4,1.3);smoke(p[0],p[1]-17,b.id,'#e8e8e8');
    const g=fp(c[2],c[1],.7,hg*.5);ctx.strokeStyle=st.trim;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(g[0],g[1],2.4,0,7);ctx.stroke();for(let k=0;k<6;k++){const a=k*1.05+G.t;line(g[0],g[1],g[0]+Math.cos(a)*3.4,g[1]+Math.sin(a)*3.4,st.trim,.8)}}
  else if(e==='mast'){const p=fp(c[0],c[1],.5,hg);line(p[0],p[1],p[0],p[1]-18,'#777',1);line(p[0]-3,p[1]-12,p[0]+3,p[1]-12,'#777',.7);if(Math.sin(G.t*4+b.id)>0)circ(p[0],p[1]-18.5,1.4,'#ff3b30')}
  else if(e==='dish'){const p=fp(c[0],c[1],.45,hg);line(p[0],p[1],p[0],p[1]-6,'#999',1);ctx.save();ctx.translate(p[0],p[1]-8);ctx.rotate(-.5+Math.sin(G.t*.3+b.id)*.3);ctx.fillStyle='#f2f4f6';ctx.beginPath();ctx.ellipse(0,0,5,2.2,0,0,7);ctx.fill();line(0,0,0,-4,'#999',.7);ctx.restore();
    const s=fp(c[2],c[1],.15,hg+.5);poly([[s[0],s[1]],[s[0]+8,s[1]-4],[s[0]+11,s[1]-2],[s[0]+3,s[1]+2]],'#2d4c7a')}
  else if(e==='beacon'){const hv=Math.sin(G.t*2+b.id)*2,p=[top[0],top[1]-9+hv];ctx.globalAlpha=.25;circ(p[0],p[1],7,tc[0]);ctx.globalAlpha=1;poly([[p[0],p[1]-5],[p[0]+2.5,p[1]],[p[0],p[1]+5],[p[0]-2.5,p[1]]],tc[0]);poly([[p[0],p[1]-5],[p[0]+2.5,p[1]],[p[0],p[1]]],'#e8f6ff')}
}

/* ---------- buildings ---------- */
function drawB(b){
  if(AIRB[b.k]&&b.done)return AIRB[b.k](b);
  if(typeof TECHB!=='undefined'&&TECHB[b.k]&&b.done){TECHB[b.k](b);return}   // houses and hospitals   // airports and teleporters show the usual scaffolding until finished
  const tc=TEAM[b.o],x=b.x,y=b.y,h=half(b)-1.5,prog=b.done?1:b.bp/ST[b.k].bt,ag=ageOf(b.o),st=AST[Math.min(10,ag)];
  const [sx,sy]=iso(x,y);
  if(b.k!=='fence')poly(corners(x+3,y+5,h+1),'rgba(0,0,0,.2)');
  if(!b.done){
    poly(corners(x,y,h+1),'#a08860');poly(corners(x,y,h),'#b59a6c');
    const hg=({tc:26,barracks:16,temple:18,store:12,dock:6,tower:40,fence:8,school:20,airport:14,tele:4}[b.k]||10)*prog;
    if(hg>1)box(x,y,h,hg,ag>=7?'#b9bec3':'#cdb183',ag>=7?'#979ca1':'#a88e63');
    const c=corners(x,y,h);for(const p of c)line(p[0],p[1],p[0],p[1]-30*Math.max(.4,prog),ag>=7?'#c9cdd1':'#d8c29a',1.2);
    ctx.strokeStyle='#d8c29a';ctx.lineWidth=.8;ctx.beginPath();for(let i=0;i<4;i++){const a=up(c[i],22*Math.max(.4,prog)),q=up(c[(i+1)%4],22*Math.max(.4,prog));ctx.moveTo(a[0],a[1]);ctx.lineTo(q[0],q[1])}ctx.stroke();
    ctx.fillStyle='#0c1b13';ctx.fillRect(sx-14,sy+h*K+4,28,3.5);ctx.fillStyle='#e8b53a';ctx.fillRect(sx-14,sy+h*K+4,28*prog,3.5);
    return;
  }
  const plinth=ag>=8?'#8a9096':ag>=6?'#6e6660':'#8f8169';
  if(b.k==='tc'){
    poly(corners(x,y,h+1.5),plinth);box(x,y,h+1.5,3,shade(plinth,12),shade(plinth,-8));
    const tx=x-h+6,ty=y-h+6;const tcn=walls(tx,ty,5,46,st,ag);windows(tcn,46,st,tc,[[.35],[.4]]);
    const tt=roofBy(tx,ty,5,46,14,st,tc,st.wall[0],ag);flag(tt[0],tt[1],tc,b.id);
    const c=walls(x,y,h,24,st,ag);windows(c,24,st,tc,[[.12,.72],[.15,.45,.75]]);door(c,24,st);
    const top=roofBy(x,y,h,24,22,st,tc,st.wall[0],ag);extrasBy(x,y,h,24,top,st,tc,b,c);
    if(b.shield&&typeof drawShield==='function')drawShield(b);
  }else if(b.k==='barracks'){
    poly(corners(x,y,h+1),plinth);
    const c=walls(x,y,h,16,st,ag);door(c,16,st,.36,.64);windows(c,16,st,tc,[[.12],[.2,.7]]);
    const top=roofBy(x,y,h,16,14,st,tc,st.wall[0],ag);
    const s=fp(c[2],c[1],.55,0);weaponRack(s[0],s[1],ag,tc);
    extrasBy(x,y,h,16,top,st,tc,b,c);
  }else if(b.k==='temple'){
    poly(corners(x,y,h+2.5),'#bdb4a2');box(x,y,h+2.5,2,'#d8d0bf','#b3aa98');box(x,y,h+1.2,4,'#e2dbcb','#c3baa8');
    const st2={...st,extra:'columns'};const c=walls(x,y,h,18,st2,ag);door(c,18,st);
    const top=roofBy(x,y,h,18,11,st,tc,st.wall[0],ag);
    if(ag===0){ctx.fillStyle='#8d8a82';ctx.fillRect(top[0]-2,top[1]-9,4,9)}
    else if(ag>=9){ctx.strokeStyle=tc[0];ctx.lineWidth=1.2;ctx.globalAlpha=.8;ctx.beginPath();ctx.ellipse(top[0],top[1]-6,5,2,G.t,0,7);ctx.stroke();ctx.globalAlpha=1;circ(top[0],top[1]-6,1.6,'#e8f6ff')}
    else{circ(top[0],top[1]-2,2.6,'#f2c641');circ(top[0]-.8,top[1]-2.8,1,'#fff3b0')}
  }else if(b.k==='school'){
    poly(corners(x,y,h+1),plinth);
    const c=walls(x,y,h,20,st,ag);door(c,20,st);windows(c,20,st,tc,[[.12,.72],[.18,.48,.78]]);
    const top=roofBy(x,y,h,20,13,st,tc,st.wall[0],ag);
    if(ag<6){const cp=[top[0],top[1]];ctx.fillStyle=st.wall[0];ctx.fillRect(cp[0]-3,cp[1]-7,6,7);poly([[cp[0]-4,cp[1]-7],[cp[0],cp[1]-12],[cp[0]+4,cp[1]-7]],tc[0]);circ(cp[0],cp[1]-3.5,1.4,'#d4a83a')}
    else if(ag<9){ctx.fillStyle=st.wall[1];ctx.fillRect(top[0]-3,top[1]-14,6,14);circ(top[0],top[1]-10,2.2,'#f5efdc');line(top[0],top[1]-10,top[0],top[1]-11.6,'#333',.6)}
    else{const g=[top[0],top[1]-9];ctx.globalAlpha=.6;circ(g[0],g[1],4.5,tc[0]);ctx.globalAlpha=1;ctx.strokeStyle='#e8f6ff';ctx.lineWidth=.6;ctx.beginPath();ctx.ellipse(g[0],g[1],4.5,1.6,0,0,7);ctx.stroke();ctx.beginPath();ctx.ellipse(g[0],g[1],1.6*Math.abs(Math.cos(G.t)),4.5,0,0,7);ctx.stroke()}
    const bk=fp(c[3],c[2],.78,0);for(let k=0;k<3;k++){ctx.fillStyle=['#8b2e2e','#2e5a8b','#3a7a3a'][k];ctx.fillRect(bk[0]-3,bk[1]-2-k*1.6,6,1.5)}
    extrasBy(x,y,h,20,top,st,tc,b,c);
  }else if(b.k==='tower'){
    poly(corners(x,y,h+1),plinth);
    const c=walls(x,y,h-1.5,40,st,ag);windows(c,40,st,tc,[[.42],[.42]]);
    if(ag<6){
      const cc=corners(x,y,h+1).map(p=>up(p,40));poly([cc[3],cc[2],up(cc[2],5),up(cc[3],5)],shade(st.wall[0],-10));poly([cc[2],cc[1],up(cc[1],5),up(cc[2],5)],shade(st.wall[1],-10));poly(cc.map(p=>up(p,5)),shade(st.wall[0],5));
      const tp=corners(x,y,h+1).map(p=>up(p,45));for(let i=0;i<4;i++){const p=tp[i],q=tp[(i+1)%4];for(let k2=0;k2<3;k2++){const m=fp(p,q,(k2+.5)/3,0);ctx.fillStyle=shade(st.wall[1],-5);ctx.fillRect(m[0]-1.5,m[1]-4,3,4)}}
      hipRoof(x,y,h-1,49,10,ag===0?['#d9b66a','#c49f55','#a8843f']:tc);const ap=up(iso(x,y),59);flag(ap[0],ap[1],tc,b.id);
    }else if(ag<9){
      const cc=corners(x,y,h+2).map(p=>up(p,40));poly(cc,'#5a5550');poly([cc[3],cc[2],up(cc[2],3),up(cc[3],3)],tc[0]);poly([cc[2],cc[1],up(cc[1],3),up(cc[2],3)],tc[1]);
      const lp=up(iso(x,y),46);ctx.fillStyle='#333';ctx.fillRect(lp[0]-2,lp[1]-3,4,3);const a=G.t*.8+b.id;ctx.globalAlpha=.18;poly([[lp[0],lp[1]-2],[lp[0]+Math.cos(a)*40,lp[1]+Math.sin(a)*12-6],[lp[0]+Math.cos(a+.25)*40,lp[1]+Math.sin(a+.25)*12-6]],'#fff7c0');ctx.globalAlpha=1;
    }else{
      const top=roofBy(x,y,h-1.5,40,10,st,tc,st.wall[0],ag);ctx.globalAlpha=.4+.3*Math.sin(G.t*5+b.id);circ(top[0],top[1]-2,4,tc[0]);ctx.globalAlpha=1;
    }
  }else if(b.k==='fence'){
    const n=[[1,0],[0,1],[-1,0],[0,-1]].filter(([dx,dy])=>G.ents.some(e=>e.k==='fence'&&e.o===b.o&&!e.open&&e.tx===b.tx+dx&&e.ty===b.ty+dy&&e!==b));
    if(b.open){const [cx,cy]=iso(x,y);ctx.fillStyle='rgba(0,0,0,.2)';ell(cx+2,cy+1,5,2);const gc=ag>=9?'#2b313c':ag>=7?'#3a3f45':ag>=4?'#9a8f7a':'#6b4423';ctx.fillStyle=gc;ctx.fillRect(cx-4.5,cy-11,2.4,11);ctx.fillRect(cx+2.1,cy-11,2.4,11);line(cx+3.3,cy-9,cx+7,cy-2,ag>=9?tc[0]:'#9a6a3a',1.6);line(cx+3.3,cy-4,cx+7,cy+1,ag>=9?tc[0]:'#9a6a3a',1.6);ctx.fillStyle='#4be07a';ctx.fillRect(cx-1.2,cy-13,2.4,2);return}
    const [cx,cy]=iso(x,y);ctx.fillStyle='rgba(0,0,0,.2)';ell(cx+2,cy+1,5,2);
    if(ag<4){const post=(px,py)=>{ctx.fillStyle='#6b4423';ctx.fillRect(px-1.3,py-11,2.6,11);ctx.fillStyle='#8a5a2b';ctx.fillRect(px-1.3,py-11,1.2,11);poly([[px-1.6,py-11],[px,py-13.5],[px+1.6,py-11]],'#5a381c')};
      for(const [dx,dy] of n){if(dx<0||dy<0)continue;const [ex,ey]=iso(x+dx*TS,y+dy*TS);for(const hh of [4,8])line(cx,cy-hh,ex,ey-hh,'#9a6a3a',1.6);post((cx+ex)/2,(cy+ey)/2)}post(cx,cy)}
    else if(ag<7){const wc=ag===6?'#8f4b3a':'#b9ad94';for(const [dx,dy] of n){if(dx<0||dy<0)continue;const [ex,ey]=iso(x+dx*TS,y+dy*TS);poly([[cx,cy],[ex,ey],[ex,ey-9],[cx,cy-9]],wc);line(cx,cy-9,ex,ey-9,shade(wc,15),1.4)}ctx.fillStyle=shade(wc,-12);ctx.fillRect(cx-2.2,cy-11,4.4,11)}
    else if(ag<9){for(const [dx,dy] of n){if(dx<0||dy<0)continue;const [ex,ey]=iso(x+dx*TS,y+dy*TS);for(const hh of [2,8])line(cx,cy-hh,ex,ey-hh,'#4a4f55',1.2);for(let k=1;k<4;k++){const px=cx+(ex-cx)*k/4,py=cy+(ey-cy)*k/4;line(px,py,px,py-10,'#4a4f55',.8)}}ctx.fillStyle='#3a3f45';ctx.fillRect(cx-1.2,cy-11,2.4,11)}
    else{for(const [dx,dy] of n){if(dx<0||dy<0)continue;const [ex,ey]=iso(x+dx*TS,y+dy*TS);ctx.globalAlpha=.3+.15*Math.sin(G.t*6+b.id);poly([[cx,cy-1],[ex,ey-1],[ex,ey-9],[cx,cy-9]],tc[0]);ctx.globalAlpha=1;line(cx,cy-9,ex,ey-9,'#bfe6ff',.8)}ctx.fillStyle='#2b313c';ctx.fillRect(cx-1.5,cy-11,3,11);circ(cx,cy-11.5,1.3,tc[0])}
    ctx.fillStyle=tc[0];ctx.fillRect(cx-1.3,cy-9,2.6,1.6);
  }else if(b.k==='dock'){
    const deck=ag>=9?['#3d4554','#5a6474']:ag>=6?['#55595e','#7d8288']:ag>=4?['#8f8574','#b3a891']:['#6d4421','#9a6a3a'];
    const c=corners(x,y,h+1.5);poly(c,deck[0]);poly(c.map(p=>up(p,3)),deck[1]);
    ctx.strokeStyle='rgba(30,20,10,.4)';ctx.lineWidth=.6;for(let k=1;k<6;k++){const a=fp(c[0],c[3],k/6,3),q=fp(c[1],c[2],k/6,3);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(q[0],q[1]);ctx.stroke()}
    if(ag>=9){ctx.globalAlpha=.4;poly(c.map(p=>up(p,-2)),tc[0]);ctx.globalAlpha=1}else for(const p of c)line(p[0],p[1]-3,p[0],p[1]+5,ag>=6?'#3a3f45':'#4a2d14',1.6);
    const cr=up(iso(x-h+4,y-h+4),3),cc=ag>=6?'#d4a017':'#5b3a1e';line(cr[0],cr[1],cr[0],cr[1]-20,cc,1.4);line(cr[0],cr[1]-20,cr[0]+10,cr[1]-16,cc,1.2);line(cr[0]+10,cr[1]-16,cr[0]+10,cr[1]-9,'#ccc',.6);
    const fl=up(iso(x+h-3,y-h+3),3);flag(fl[0],fl[1],tc,b.id);
    const bx=up(iso(x+2,y+2),3);ctx.fillStyle=ag>=6?'#3a6ea5':'#7a4f28';ctx.fillRect(bx[0]-3,bx[1]-5,6,5);ctx.fillStyle=ag>=6?'#5a8ec5':'#9a6a3a';ctx.fillRect(bx[0]-3,bx[1]-6,6,1.5);
  }else if(b.k==='store'){
    poly(corners(x,y,h+1),plinth);
    const c=walls(x,y,h,12,st,ag);door(c,12,st,.3,.7);
    roofBy(x,y,h,12,8,st,ag===0?['#d9b66a','#c49f55','#a8843f']:tc,st.wall[0],ag);
    const p=fp(c[2],c[1],.6,0);
    if(ag<6){for(const [ox,oy] of [[4,3],[9,1],[6.5,-2]]){ell(p[0]+ox,p[1]+oy,2.2,1.1,'#5b3a1e');ctx.fillStyle='#7a4f28';ctx.fillRect(p[0]+ox-2.2,p[1]+oy-4,4.4,4);ell(p[0]+ox,p[1]+oy-4,2.2,1.1,'#9a6a3a')}}
    else{const cols=ag>=9?[tc[0],'#e8eef3']:['#3a6ea5','#b8442e'];for(const [ox,oy,k] of [[3,3,0],[9,1,1]]){ctx.fillStyle=cols[k];ctx.fillRect(p[0]+ox-3,p[1]+oy-5,7,5);ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(p[0]+ox+2,p[1]+oy-5,2,5)}}
  }
}
function shade(hex,amt){const n=parseInt(hex.slice(1),16),c=v=>Math.max(0,Math.min(255,v+amt));return'#'+((1<<24)+(c(n>>16)<<16)+(c((n>>8)&255)<<8)+c(n&255)).toString(16).slice(1)}
function weaponRack(px,py,ag,tc){
  if(ag<5){line(px-5,py+6,px+3,py-12,'#6b4a2a',1.2);line(px+2,py+7,px-4,py-11,'#6b4a2a',1.2);const tip=ag===0?'#8d8a82':ag===1?'#c8733a':ag===2?'#b08d57':'#ddd';circ(px+3,py-12.5,1,tip);circ(px-4,py-11.5,1,tip)}
  else if(ag<9){for(const ox of [-3,1,5]){line(px+ox,py+6,px+ox+1,py-9,'#4a3420',1.3);line(px+ox+1,py-9,px+ox+1,py-12,'#888',.8)}}
  else{for(const ox of [-3,2]){ctx.fillStyle='#e8eef3';ctx.fillRect(px+ox-1,py-8,2.4,12);ctx.fillStyle=tc[0];ctx.fillRect(px+ox-1,py-9,2.4,1.5)}}
}

/* ---------- ships ---------- */
/* ---------- boats: a distinct design for every age (local coords: bow at +x, up is -y) ---------- */
const HULL=[ // [dark, light, trim] per age
  ['#6b4a2a','#8a6a3e','#5b3a1e'],['#b99a5a','#d8bd78','#7d6234'],['#5a3a1e','#7a5230','#c9a24a'],['#4a2a1a','#6e3a22','#b8402e'],
  ['#4f3119','#7a4f2a','#d9c9a8'],['#3a2412','#6b4423','#2f5d9a'],['#1f2226','#33383e','#7a3a2a'],['#40464d','#5e666e','#b23a2e'],
  ['#3a4a5e','#56677c','#e8ecef'],['#e6ecf1','#c4ced8','#3a7be0'],['#1c2029','#2c3342','#7fe0ff']];
function shipHull(ag,h,k){
  const c=HULL[ag];
  if(ag===0){for(let i=-2;i<=2;i++){ctx.fillStyle=i%2?c[0]:c[1];ctx.beginPath();ctx.ellipse(0,-1+i*.9,h,1.3,0,0,7);ctx.fill()}line(-h*.6,-3,-h*.6,1,c[2],1);line(h*.6,-3,h*.6,1,c[2],1);return}
  if(ag===1){poly([[-h-3,-7],[-h+2,-2],[h-2,-2],[h+3,-7],[h+1,0],[-h-1,0]],c[1]);for(let x=-h+1;x<h;x+=3)line(x,-2,x,0,c[2],.8);return}
  if(ag===2){poly([[-h,-6],[-h+3,1],[h,1],[h+3,-4],[h,-3],[-h+2,-3]],c[0]);poly([[-h,-6],[-h+2,-3],[h,-3],[h+3,-4]],c[1]);circ(h-1,-2,1,'#fff');circ(h-1,-2,.5,'#111');line(-h+2,-2.6,h,-2.6,c[2],.8);return}
  if(ag===3){poly([[-h,-5],[-h+1,1],[h,1],[h+5,0],[h,-1],[h,-3.5]],c[0]);poly([[-h,-5],[h,-3.5],[h,-2],[-h+1,-2.5]],c[1]);ctx.fillStyle=c[2];ctx.fillRect(-h+1,-1.6,2*h-1,1.1);return}
  if(ag===4){poly([[-h-1,-7],[-h+2,1],[h-2,1],[h+1,-7],[h-1,-3],[-h+1,-3]],c[0]);for(let i=0;i<3;i++)line(-h+1,-2+i*1.1,h-1,-2+i*1.1,c[1],.6);
    poly([[h+1,-7],[h+3,-10],[h+5,-9],[h+3,-8]],c[2]);poly([[-h-1,-7],[-h-2,-9],[-h,-8.5]],c[2]);return}
  if(ag===5){poly([[-h,-9],[-h+1,1],[h-1,1],[h+3,-4],[h,-4],[-h+5,-5],[-h+5,-9]],c[0]);poly([[-h,-9],[-h+5,-9],[-h+5,-5],[-h,-5]],c[1]);ctx.fillStyle=c[2];ctx.fillRect(-h+1,-2.4,2*h-2,1.1);for(let x=-h+3;x<h-2;x+=3.4){ctx.fillStyle='#1a1208';ctx.fillRect(x,-1.2,1.3,1)}return}
  if(ag===6){poly([[-h,-4],[-h+1,1],[h,1],[h+2,-4]],c[0]);ctx.fillStyle=c[2];ctx.fillRect(-h+1,-.5,2*h-1,1.2);ctx.fillStyle=c[1];ctx.beginPath();ctx.arc(0,-4,4,Math.PI,0);ctx.fill();
    ctx.strokeStyle='#555';ctx.lineWidth=.6;for(let i=0;i<5;i++){const a=G.t*3+i*1.26;line(0,-4,Math.cos(a)*3.6,-4+Math.sin(a)*3.6*.6,'#777',.6)}return}
  if(ag===7){poly([[-h,-5],[-h+1,1],[h-1,1],[h+3,-6]],c[1]);ctx.fillStyle=c[2];ctx.fillRect(-h+1,-.4,2*h-2,1.4);ctx.fillStyle=c[0];ctx.fillRect(-h+1,-5,2*h-1,1);return}
  if(ag===8){poly([[-h,-4],[-h+1,1],[h-2,1],[h+4,-5]],c[0]);ctx.fillStyle='#b23a2e';ctx.fillRect(-h+1,-.2,2*h-3,1.2);ctx.fillStyle=c[1];ctx.fillRect(-h+1,-4,2*h-1,.8);return}
  if(ag===9){poly([[-h,-4],[-h+2,-1],[h,-1],[h+4,-4]],c[0]);line(-h+4,-1,-h+4,3,'#888',1);line(h-3,-1,h-3,3,'#888',1);line(-h+2,3,-h+6,3,'#888',1);line(h-5,3,h-1,3,'#888',1);ctx.fillStyle=c[2];ctx.fillRect(-h+2,-2.5,2*h-2,.9);return}
  // 10: hovering energy hull
  poly([[-h,-3],[-h+3,0],[h-1,0],[h+5,-3],[h-1,-6],[-h+3,-6]],c[0]);ctx.globalAlpha=.55+.3*Math.sin(G.t*6);ctx.fillStyle=c[2];ctx.fillRect(-h+3,-.6,2*h-4,1.2);ctx.globalAlpha=1;
}
function sail(x,top,w,hh,col,stripe){ctx.fillStyle=col;ctx.fillRect(x-w/2,top,w,hh);if(stripe){ctx.fillStyle=stripe;for(let i=0;i<w;i+=3)ctx.fillRect(x-w/2+i,top,1.4,hh)}}
function mast(x,y0,y1,c){line(x,y0,x,y1,c||'#5b3a1e',1.1)}
function funnel(x,y,w,hh,c,band,id,dark){ctx.fillStyle=c;ctx.fillRect(x-w/2,y-hh,w,hh);if(band){ctx.fillStyle=band;ctx.fillRect(x-w/2,y-hh+1,w,1.4)}if(id!=null)smoke(x,y-hh-1,id,dark?'#777':'#ddd')}
function shipTop(u,ag,h,tc){
  const k=u.k,S='#efe6cf';
  if(k==='fish'){
    if(ag===0){circ(1,-4,1.3,'#d9b38c');line(1,-3,1,-1,'#7a5230',1.2);line(2,-3,5,-6,'#7a5230',.7)}
    else if(ag===1){mast(0,-2,-11);sail(0,-11,5,6,'#d8c48a')}
    else if(ag===2){mast(0,-3,-13);sail(0,-13,7,7,S,tc[0])}
    else if(ag===3){mast(-1,-3,-14);poly([[-1,-14],[7,-5],[-1,-5]],S);poly([[-1,-14],[2,-9],[-1,-9]],tc[0])}
    else if(ag===4){mast(0,-3,-14);sail(0,-13,9,7,'#c8402e','#efe6cf')}
    else if(ag===5){mast(-1,-3,-15);poly([[-1,-15],[-1,-5],[-7,-5]],S);poly([[0,-14],[0,-5],[6,-5]],S);ctx.fillStyle=tc[0];ctx.fillRect(-1,-16,3,1.5)}
    else if(ag===6){ctx.fillStyle='#5a4a3a';ctx.fillRect(-4,-8,6,4);funnel(3,-4,1.6,8,'#222',null,u.mv?u.id:null,1)}
    else if(ag===7){ctx.fillStyle='#d8d8d8';ctx.fillRect(-4,-9,7,5);funnel(1,-9,2,4,'#333',tc[0],u.mv?u.id:null);line(-h+2,-4,-h-2,-12,'#666',.8)}
    else if(ag===8){ctx.fillStyle='#eef1f3';ctx.fillRect(-2,-10,8,6);ctx.fillStyle='#6aa9d8';ctx.fillRect(1,-9,4,1.5);line(-h+3,-4,-h-3,-11,'#ddd',.8);line(-h+3,-4,-h+8,-13,'#ddd',.8)}
    else if(ag===9){ctx.fillStyle='#9fd3ff';ctx.beginPath();ctx.ellipse(1,-5,4,3,0,Math.PI,0);ctx.fill();ctx.fillStyle=tc[0];ctx.fillRect(-3,-5,8,.9)}
    else{ctx.globalAlpha=.7;ctx.fillStyle=tc[0];ctx.beginPath();ctx.ellipse(0,-8,5,1.8,0,0,7);ctx.fill();ctx.globalAlpha=1;if(u.work){ctx.strokeStyle='rgba(127,224,255,.7)';ctx.lineWidth=1;line(-h,-3,-h-3,6,'rgba(127,224,255,.7)',1)}}
    if(u.work&&ag<10){ctx.strokeStyle='rgba(230,230,210,.7)';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(-h+2,-3);ctx.quadraticCurveTo(-h-6,4+Math.sin(G.t*3),-h-2,7);ctx.stroke()}
    if(u.carry){circ(-3,-5,1.6,'#c9e6f0');circ(-6,-4.5,1.4,'#c9e6f0')}
    return;
  }
  if(k==='cog'){
    const goods=(x,y)=>{if(u.carry){circ(x,y,1.5,'#f2c641');circ(x+3,y+.4,1.3,'#f2c641')}};
    if(ag===0){for(const x of [-5,0,5])ell(x,-4,2.4,1.8,'#b08a5a');goods(-2,-6)}
    else if(ag===1){mast(0,-2,-18);sail(0,-17,10,10,'#d8c48a');for(const x of [-7,6])ell(x,-3.5,1.6,2.2,'#a0522d');goods(-3,-4)}
    else if(ag===2){mast(0,-3,-21);sail(0,-20,13,11,S,tc[0]);for(const x of [-8,-5,6,9])ell(x,-4,1.2,2.2,'#b0643a');goods(-2,-5)}
    else if(ag===3){mast(-1,-3,-22);sail(-1,-21,14,12,'#e8d8b0');ctx.fillStyle=tc[0];ctx.fillRect(-8,-15,14,2);line(h,-4,h+4,-12,'#5b3a1e',1);poly([[h+4,-12],[h+6,-8],[h+2,-8]],S);goods(-6,-5)}
    else if(ag===4){mast(0,-3,-25);sail(0,-24,15,14,S,tc[0]);ctx.fillStyle=HULL[4][0];ctx.fillRect(-h+1,-8,5,4);ctx.fillRect(h-5,-8,4,4);goods(-3,-5)}
    else if(ag===5){for(const [mx,t] of [[-7,-20],[1,-26],[8,-19]]){mast(mx,-4,t);sail(mx,t+2,7,6,S);sail(mx,t+9,8,5,S)}ctx.fillStyle=tc[0];ctx.fillRect(0,-27,4,2);goods(-4,-6)}
    else if(ag===6){mast(-6,-4,-20);sail(-6,-18,6,7,S);funnel(3,-4,2.4,12,'#222','#b8402e',u.id,1);funnel(7,-4,2.4,11,'#222','#b8402e',null);goods(-9,-6)}
    else if(ag===7){ctx.fillStyle='#e8e2d2';ctx.fillRect(h-10,-12,8,7);funnel(h-6,-12,3,6,'#b23a2e','#111',u.id);ctx.fillStyle='#4a3a2a';ctx.fillRect(-h+3,-7,9,2);line(-h+6,-7,-h+6,-15,'#555',.8);goods(-h+4,-9)}
    else if(ag===8){const cols=['#d9473b','#3a7be0','#e8b53a','#4caf50',tc[0]];for(let i=0;i<5;i++){ctx.fillStyle=cols[i];ctx.fillRect(-h+2+i*3.6,-8,3.3,3);ctx.fillRect(-h+2+i*3.6,-11,3.3,3)}ctx.fillStyle='#eef1f3';ctx.fillRect(h-6,-14,4,10);ctx.fillStyle='#6aa9d8';ctx.fillRect(h-6,-13,4,1.2)}
    else if(ag===9){for(let i=0;i<3;i++){ctx.fillStyle='#d7dde3';ctx.beginPath();ctx.ellipse(-h+6+i*6,-6,2.6,2.2,0,0,7);ctx.fill()}ctx.fillStyle='#9fd3ff';ctx.beginPath();ctx.ellipse(h-4,-6,3.5,2.6,0,Math.PI,0);ctx.fill()}
    else{for(let i=0;i<3;i++){const y=-9-Math.sin(G.t*2+i)*1.5;poly([[-h+6+i*6,y-3],[-h+8+i*6,y],[-h+6+i*6,y+3],[-h+4+i*6,y]],i===1?tc[0]:'#9fe3ff')}}
    return;
  }
  // fire galley / warship
  const fire=(x,y)=>{const fl=1+Math.sin(G.t*14+u.id)*.3;circ(x,y,2.2*fl,'rgba(255,140,40,.8)');circ(x,y-.5,1.2*fl,'#ffe08a')};
  const oars=(n)=>{const ph=G.t*6+u.id;for(let i=0;i<n;i++){const ox=-h+3+i*(2*h-6)/(n-1),sw=Math.sin(ph+i*.4)*2*(u.mv?1:.2);line(ox,0,ox-2+sw,5,'#3a2410',.9)}};
  if(ag===0){oars(4);for(const x of [-6,-2,2])circ(x,-4,1.2,'#d9b38c');line(h-1,-2,h+1,-8,'#5b3a1e',1);fire(h+1,-9)}
  else if(ag===1){oars(5);mast(-2,-2,-16);sail(-2,-15,7,8,'#d8c48a');fire(h,-7)}
  else if(ag===2){oars(6);mast(-2,-3,-20);sail(-2,-19,10,9,S,tc[0]);ctx.fillStyle='#7a5230';ctx.fillRect(h-3,-7,3,3);fire(h-1.5,-8.5)}
  else if(ag===3){oars(8);mast(-1,-3,-22);sail(-1,-21,12,10,'#e8d8b0');ctx.fillStyle=tc[0];ctx.beginPath();ctx.arc(-1,-16,2.5,0,7);ctx.fill();fire(h+2,-6)}
  else if(ag===4){oars(7);for(let x=-h+3;x<h-2;x+=3.4){circ(x,-3.2,1.4,tc[0]);circ(x,-3.2,.6,'#d9c9a8')}mast(0,-3,-21);sail(0,-20,12,10,tc[0],'#efe6cf')}
  else if(ag===5){for(const [mx,t] of [[-8,-22],[0,-28],[8,-21]]){mast(mx,-4,t,'#3a2410');sail(mx,t+2,8,6,S);sail(mx,t+9,8,6,S)}ctx.fillStyle=tc[0];ctx.fillRect(-12,-24,24,1.2);for(let x=-h+3;x<h-2;x+=3){circ(x,-3.6,.7,'#111')}}
  else if(ag===6){ctx.fillStyle='#2a2d31';ctx.beginPath();ctx.arc(-3,-4,5,Math.PI,0);ctx.fill();line(-3,-7,6,-7,'#111',1.6);funnel(4,-4,2.2,9,'#222',null,u.id,1);ctx.fillStyle=tc[0];ctx.fillRect(-7,-5,8,1)}
  else if(ag===7){ctx.fillStyle='#5d6369';ctx.fillRect(-h+5,-10,h+2,5);funnel(-3,-10,2.6,6,'#2a2d31',tc[0],u.id);funnel(2,-10,2.6,5,'#2a2d31',tc[0],null);for(const x of [-h+3,h-6]){ctx.fillStyle='#3c4046';ctx.fillRect(x,-7,4,2.2);line(x+2,-6,x+(x>0?7:-3),-7,'#2a2d31',1)}}
  else if(ag===8){ctx.fillStyle='#8a97a6';ctx.fillRect(-4,-11,9,7);poly([[-1,-11],[2,-18],[3,-11]],'#8a97a6');line(1,-18,1,-22,'#555',.8);line(-1,-21,3,-21,'#555',.8);ctx.fillStyle='#4a5462';ctx.fillRect(h-7,-6.5,5,2);ctx.fillRect(-h+3,-7,4,3);ctx.fillStyle=tc[0];ctx.fillRect(-4,-11,9,1)}
  else if(ag===9){ctx.fillStyle='#d7dde3';ctx.beginPath();ctx.moveTo(-h+4,-4);ctx.lineTo(h-2,-4);ctx.lineTo(h-7,-10);ctx.lineTo(-h+8,-9);ctx.fill();circ(2,-11,2,'#3a4250');line(2,-11,8,-12,tc[0],1.2);ctx.globalAlpha=.6+.3*Math.sin(G.t*9);circ(8,-12,1,tc[0]);ctx.globalAlpha=1}
  else{ctx.fillStyle='#2c3342';ctx.beginPath();ctx.moveTo(-h+3,-6);ctx.lineTo(h+3,-6);ctx.lineTo(h-5,-14);ctx.lineTo(-h+7,-13);ctx.fill();const g=.6+.4*Math.sin(G.t*7+u.id);ctx.globalAlpha=g;circ(0,-10,3,tc[0]);circ(0,-10,1.6,'#fff');ctx.globalAlpha=1;line(4,-10,h+2,-10,tc[0],1)}
}
function drawShip(u){
  const tc=TEAM[u.o],f=u.face||1,[sx,sy]=iso(u.x,u.y),L={fish:16,cog:24,gal:30}[u.k],ag=Math.min(10,ageOf(u.o)),hov=ag>=9,
    bob=ag>=10?Math.sin(G.t*2+u.id)*1.5-6:hov?Math.sin(G.t*2+u.id)*1-2:Math.sin(G.t*2.4+u.id)*.7;
  ell(sx,sy+1,L*.75,4.5,hov?'rgba(80,180,255,.25)':'rgba(10,30,50,.35)');
  if(u.mv){ctx.strokeStyle=ag>=10?'rgba(127,224,255,.5)':'rgba(235,250,255,.5)';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(sx-f*L*.5,sy);ctx.lineTo(sx-f*L*1.1,sy-3);ctx.moveTo(sx-f*L*.5,sy+1);ctx.lineTo(sx-f*L*1.1,sy+4);ctx.stroke()}
  ctx.save();ctx.translate(sx,sy+bob);ctx.scale(f,1);const h=L/2;
  shipHull(ag,h,u.k);
  if(ag>=1&&ag<=8){ctx.fillStyle=tc[1];ctx.fillRect(-h+2,-2.2,2*h-4,.9)}
  shipTop(u,ag,h,tc);
  ctx.restore();
}

/* ---------- people ---------- */
const VIL=[['#8a6a45','#6f5435',null],['#b98a4e','#9b7240','straw'],['#c49a5a','#a07a42','straw'],['#9c7a52','#7d6040','straw'],['#ece6d6','#cfc6b2','none'],
  ['#6b4a3a','#553a2d','tricorn'],['#3e5a7a','#2f4560','cap'],['#5a4a3a','#463a2d','goggles'],['#c7b27a','#a8945e','hard'],['#e8eef3','#c7ced5','visor'],['#2b313c','#1f242c','glowvisor']];
// villagers are a random mix of women and men (picked from the unit's id, so every phone agrees)
const isFem=u=>((Math.imul(u.id+1,2654435761)>>>0)>>>7)%2===1;
const HAIR=['#3a2416','#6b4423','#1f1a17','#a8743c','#c99a5a','#4a2a1a'];
function drawU(u){
  const tc=TEAM[u.o],f=u.face||1,[sx,sy]=iso(u.x,u.y),w=u.mv?Math.sin(G.t*13+u.id):0,bob=u.mv?Math.abs(w)*.8:0,ag=Math.min(10,ageOf(u.o));
  ell(sx+1,sy,5,2,'rgba(0,0,0,.28)');
  ctx.save();ctx.translate(sx,sy-bob);ctx.scale(f*1.15,1.15);
  const legs=c=>{line(-1.3,-5,-1.3+w*1.6,0,c,1.7);line(1.3,-5,1.3-w*1.6,0,c,1.7)};
  const skin=ag>=9?null:'#e7b88a';
  const head=y=>{if(!skin){circ(0,y,2.8,ag>=10?'#2b313c':'#f2f5f8');ctx.fillStyle=ag>=10?tc[0]:'#5aa9e6';ctx.beginPath();ctx.ellipse(.9,y,1.7,1.2,0,0,7);ctx.fill();return}circ(0,y,2.6,'#e7b88a');circ(1,y+.3,2,'#d9a678');circ(-.3,y-.2,2.2,'#eec29a')};
  if(u.k==='vil'){
    const [c1,c2,hat]=VIL[ag],fem=isFem(u),hair=HAIR[(u.id>>>1)%HAIR.length];
    if(fem&&ag<6){const sw=w*.8;poly([[-3.2,-6],[3.2,-6],[4.4+sw,-.6],[-4.4+sw,-.6]],ag>=4?'#7a5a8a':'#6a4a32');line(-1.2,-1,-1.2+w*1.2,0,'#4a3524',1.4);line(1.2,-1,1.2-w*1.2,0,'#4a3524',1.4)}
    else legs(ag>=6?'#2f3a48':'#4a3524');
    if(u.carry){ctx.fillStyle=RESC[u.carry.r];ctx.fillRect(-6.5,-12,3.4,4.6)}
    ctx.fillStyle=c1;ctx.beginPath();ctx.roundRect(-3.6,-12.5,7.2,8.5,2.5);ctx.fill();ctx.fillStyle=c2;ctx.fillRect(.6,-12,3,7.5);
    ctx.fillStyle=tc[0];ctx.fillRect(-3.6,-8,7.2,1.7);
    if(fem&&skin){ctx.fillStyle=hair;ctx.beginPath();ctx.ellipse(-.9,-13.6,2.9,4,0,0,7);ctx.fill()}   // long hair behind the head
    head(-15);
    if(fem&&skin){ctx.fillStyle=hair;ctx.beginPath();ctx.arc(0,-15.6,2.8,Math.PI*1.05,Math.PI*1.95);ctx.fill()}
    if(hat==='straw'){ell(0,-16.6,4.4,1.4,'#d8b75d');circ(0,-17.3,2.1,'#e2c46c')}
    else if(hat==='tricorn'){poly([[-4,-16.5],[0,-19.5],[4,-16.5],[0,-17.2]],'#222')}
    else if(hat==='cap'){ctx.fillStyle=c2;ctx.beginPath();ctx.arc(0,-16.4,2.7,Math.PI,0);ctx.fill();ctx.fillRect(0,-16.6,3.6,.9)}
    else if(hat==='goggles'){ctx.fillStyle='#5a4a3a';ctx.beginPath();ctx.arc(0,-16.4,2.7,Math.PI,0);ctx.fill();circ(1.4,-15.6,1,'#c79a3a')}
    else if(hat==='hard'){ctx.fillStyle='#f2c230';ctx.beginPath();ctx.arc(0,-16.2,3,Math.PI,0);ctx.fill();ctx.fillRect(-3.6,-16.4,7.2,.9)}
    else if(hat===null&&!fem){ctx.fillStyle='#4a3020';ctx.beginPath();ctx.arc(0,-16,2.7,Math.PI,0);ctx.fill()}
    const toolCol=ag===0?'#8d8a82':ag<=2?'#c8733a':'#bbb';
    if(u.work){const a=Math.sin(G.t*13+u.id)*.9-.3;ctx.save();ctx.translate(3,-9);ctx.rotate(a);line(0,0,6,0,ag>=8?'#e04a3a':'#6b4a2a',1.2);ctx.fillStyle=ag>=9?tc[0]:toolCol;ctx.fillRect(5,-1.8,1.8,3.6);ctx.restore()}
    else if(skin)circ(3.2,-8,1.2,skin);else circ(3.2,-8,1.2,'#c7ced5');
  }else if(u.k==='sol'){
    soldier(u,ag,tc,legs,head);
  }else{
    if(u.conv>0){ctx.save();ctx.scale(1/(f*1.15),1/1.15);ctx.globalAlpha=.55;ctx.strokeStyle=ag>=9?tc[0]:'#f2c641';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,-2,10+Math.sin(G.t*8)*1.5,4.5,0,0,7);ctx.stroke();ctx.restore()}
    const robe=ag===0?['#8a6a45','#6f5435']:ag===5||ag===6?['#2a2a2e','#1e1e22']:ag>=10?['#232833','#1a1e27']:ag>=9?['#f2f5f8','#d2d9e0']:['#f1ece0','#d8d1c2'];
    poly([[-2.9,-13],[2.9,-13],[4.8,0],[-4.8,0]],robe[0]);poly([[.6,-13],[2.9,-13],[4.8,0],[1.2,0]],robe[1]);
    ctx.fillStyle=tc[0];ctx.fillRect(-.9,-13,1.8,13);ctx.fillRect(-4.8,-1.3,9.6,1.3);
    if(ag>=10){ctx.fillStyle=robe[0];ctx.beginPath();ctx.arc(0,-15.6,3.2,Math.PI,0);ctx.fill();ctx.fillStyle=tc[0];ctx.fillRect(-1.6,-15.6,3.2,1)}
    else{head(-15.6);if(skin){ctx.fillStyle='#8a6a4a';ctx.beginPath();ctx.arc(0,-15.4,2.8,Math.PI*.15,Math.PI*.85,true);ctx.fill();head(-15.9)}}
    const raise=u.conv>0?-2-Math.abs(Math.sin(G.t*6))*2:0;
    const staff=ag===0?'#d8d0bf':ag>=9?'#c7ced5':'#7a5530',orb=ag===0?'#efe6cf':ag>=9?tc[0]:'#f2c641';
    line(4.9,0,4.9,-19+raise,staff,1.2);
    if(ag>=9){ctx.globalAlpha=.7;circ(4.9,-20+raise,2.2,orb);ctx.globalAlpha=1;ctx.strokeStyle='#e8f6ff';ctx.lineWidth=.5;ctx.beginPath();ctx.ellipse(4.9,-20+raise,3.2,1.2,G.t*2,0,7);ctx.stroke()}
    else circ(4.9,-19.8+raise,1.8,orb);
    if(u.conv>0)circ(4.9,-19.8+raise,3.5+Math.sin(G.t*10),'rgba(242,198,65,.3)');
    circ(3.8,-9+raise*.5,1.2,skin||'#c7ced5');
  }
  ctx.restore();
  if(u.k==='pri'&&u.conv>0){const T=u.cmd&&M.get(u.cmd.id);if(T){const [tx,ty]=iso(T.x,T.y),p=(G.t*1.6)%1;ctx.strokeStyle=tc[0];ctx.globalAlpha=.75*(1-p);ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(tx,ty-8,5+p*11,(5+p*11)*.6,0,0,7);ctx.stroke();ctx.globalAlpha=.3;line(sx,sy-22,tx,ty-10,tc[0],1);ctx.globalAlpha=1}}
}
function soldier(u,ag,tc,legs,head){
  const sw=u.swing>0?1:0;
  const body=[['#8a6a45','#6f5435'],['#9b6b3f','#7d5532'],['#b08d57','#8f7045'],['#868c96','#6c717a'],[tc[0],tc[1]],[tc[0],tc[1]],['#3b4a5e','#2c3848'],['#5a4a3a','#463a2d'],['#a89a6a','#8a7e55'],['#e8eef3','#c7ced5'],['#2b313c','#1f242c']][ag];
  legs(ag>=6?'#2a2f36':'#3d3d44');
  // weapon behind the body
  if(ag<=4){ctx.save();ctx.translate(-2,-6);ctx.rotate(sw?.7:.12);
    if(ag===0){line(0,4,0,-12,'#6b4423',2.2);circ(0,-12,2,'#5a381c')}
    else if(ag===1){line(0,4,0,-13,'#6b4a2a',1.3);poly([[0,-13],[4,-15],[4,-9],[0,-10]],'#c8733a')}
    else if(ag===2){line(0,0,0,-14,'#b08d57',1.8);line(-2,-1,2,-1,'#6b4a2a',1.2)}
    else if(ag===3){line(0,4,0,-17,'#6b4a2a',1.3);poly([[-1.3,-17],[0,-21],[1.3,-17]],'#d7dbe0')}
    else{line(0,0,0,-11,'#d7dbe0',1.8);line(-2,-1,2,-1,'#c9a24f',1.2)}
    ctx.restore()}
  ctx.fillStyle=body[0];ctx.beginPath();ctx.roundRect(-3.9,-13,7.8,9,2.5);ctx.fill();ctx.fillStyle=body[1];ctx.fillRect(.8,-12.5,3,8);
  ctx.fillStyle=ag===4||ag===5?'#f2e6c8':tc[1];ctx.fillRect(-3.9,-6,7.8,2);
  head(-15.4);
  if(ag===0){ctx.fillStyle='#4a3020';ctx.beginPath();ctx.arc(0,-16,2.7,Math.PI,0);ctx.fill()}
  else if(ag===1){ctx.fillStyle='#7d5532';ctx.beginPath();ctx.arc(0,-16,2.9,Math.PI,0);ctx.fill()}
  else if(ag===2){ctx.fillStyle='#b08d57';ctx.beginPath();ctx.arc(0,-16,3,Math.PI,0);ctx.fill();poly([[-2.5,-18.5],[0,-21.5],[2.5,-18.5]],tc[0])}
  else if(ag===3){ctx.fillStyle='#a8afb9';ctx.beginPath();ctx.arc(0,-16,3,Math.PI,0);ctx.fill();ctx.fillRect(-.5,-16,1,3);poly([[-.8,-19],[.8,-19],[2.5,-22],[1,-22.5]],tc[0])}
  else if(ag===4){ctx.fillStyle='#c9a24f';ctx.beginPath();ctx.arc(0,-16,3,Math.PI,0);ctx.fill();poly([[-3,-18.6],[3,-18.6],[2,-21],[-2,-21]],'#b8442e')}
  else if(ag===5){poly([[-4,-16.5],[0,-19.8],[4,-16.5],[0,-17.2]],'#1c1c1c')}
  else if(ag===6){ctx.fillStyle='#2c3848';ctx.fillRect(-2.6,-19,5.2,3);ctx.fillRect(-.5,-16.6,4,.9)}
  else if(ag===7){ctx.fillStyle='#5a4a3a';ctx.beginPath();ctx.arc(0,-16,2.9,Math.PI,0);ctx.fill();circ(1.2,-15.4,1.1,'#c79a3a');circ(-1,-15.4,1.1,'#c79a3a');ctx.fillStyle='#c79a3a';ctx.fillRect(-6.5,-12,2.6,6);smoke(-5,-13,u.id,'#ddd')}
  else if(ag===8){ctx.fillStyle='#6b5a3a';ctx.beginPath();ctx.arc(0,-16,3,Math.PI*1.05,-Math.PI*.05);ctx.fill();circ(1.4,-15.6,1,'#9fd3f2')}
  // shield / gun in front
  if(ag===2||ag===3){if(ag===2){circ(4.4,-8.5,3.2,tc[0]);circ(4.4,-8.5,1.1,'#b08d57')}else{poly([[2,-12],[6.4,-12],[6.4,-7],[4.2,-3],[2,-7]],tc[0]);poly([[4.2,-12],[6.4,-12],[6.4,-7],[4.2,-3]],tc[1]);line(4.2,-11,4.2,-5,'rgba(255,255,255,.7)',.9)}}
  else if(ag===4){ctx.fillStyle=tc[0];ctx.fillRect(2.2,-12.5,4.2,8.5);ctx.fillStyle='#c9a24f';ctx.fillRect(3.8,-9.5,1.2,2.4)}
  else if(ag>=5&&ag<=8){const len=ag===5?15:ag===8?9:12;ctx.save();ctx.translate(2,-9);ctx.rotate(sw?-.2:-.55);line(0,0,len,0,'#4a3420',1.6);line(len*.4,0,len,0,'#555',1.1);if(ag===5)line(len,0,len+3,0,'#ccc',.7);if(sw){circ(len+1.5,0,1.6,'rgba(255,200,80,.9)')}ctx.restore()}
  else if(ag===9){ctx.save();ctx.translate(2,-9);ctx.rotate(-.4);ctx.fillStyle='#e8eef3';ctx.fillRect(0,-1.2,8,2.4);ctx.fillStyle=tc[0];ctx.fillRect(6,-1.2,2,2.4);ctx.restore()}
  else if(ag===10){ctx.save();ctx.translate(3,-9);ctx.rotate(sw?.9:-.9);ctx.globalAlpha=.85;line(0,0,0,-12,tc[0],2);ctx.globalAlpha=.4;line(0,0,0,-12,'#fff',4);ctx.globalAlpha=1;ctx.restore()}
}
