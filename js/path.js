'use strict';
/* ================= pathfinding ================= */
function los(x0,y0,x1,y1,nv,o){const dx=x1-x0,dy=y1-y0,d=Math.hypot(dx,dy);if(d<1)return true;const px=-dy/d*3,py=dx/d*3,n=Math.ceil(d/3);for(let k=1;k<=n;k++){const t=k/n,x=x0+dx*t,y=y0+dy*t;if(!freeAt(x,y,nv,o)||!freeAt(x+px,y+py,nv,o)||!freeAt(x-px,y-py,nv,o))return false}return true}
function nearFree(i,j,fi,fj,nv,o){
  if(free(i,j,nv,o))return[i,j];
  let best=null,bd=1e9;
  for(let r=1;r<(nv?14:8)&&!best;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){
    if(Math.max(Math.abs(di),Math.abs(dj))!==r||!free(i+di,j+dj,nv,o))continue;
    const d=Math.hypot(i+di-fi,j+dj-fj)+r*2;if(d<bd){bd=d;best=[i+di,j+dj]}
  }
  return best;
}
function astar(x0,y0,x1,y1,nv,o){
  let si=tileOf(x0),sj=tileOf(y0);
  // a tribe plans only with what it has explored: ground it has never seen is assumed open, so units head
  // straight into the unknown and re-plan as they discover water, fences and buildings
  const K=o&&typeof EXP!=='undefined'&&EXP[o]&&!(G.sat&&G.sat[o])?EXP[o]:null;
  const kfree=(i,j)=>i>=0&&j>=0&&i<N&&j<N&&(K&&!K[j*N+i]?true:free(i,j,nv,o));
  const st=nearFree(si,sj,si,sj,nv,o),gi0=tileOf(x1),gj0=tileOf(y1),gl=K&&gi0>=0&&gj0>=0&&gi0<N&&gj0<N&&!K[gj0*N+gi0]?[gi0,gj0]:nearFree(gi0,gj0,si,sj,nv,o);
  if(!st||!gl)return null;[si,sj]=st;const gi=gl[0],gj=gl[1],goal=gj*N+gi,start=sj*N+si;
  gS.fill(1e9);came.fill(-1);shut.fill(0);
  const hard=(i,j)=>K&&i>=0&&j>=0&&i<N&&j<N&&!K[j*N+i]?false:hardT(i,j,nv);
  const h=i=>{const dx=Math.abs(i%N-gi),dy=Math.abs((i/N|0)-gj);return dx+dy-.59*Math.min(dx,dy)};
  const heap=[[h(start),start]];gS[start]=0;
  const push=n=>{heap.push(n);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};
  const pop=()=>{const top=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<heap.length&&heap[a][0]<heap[m][0])m=a;if(b<heap.length&&heap[b][0]<heap[m][0])m=b;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return top};
  let it=0,found=false;
  while(heap.length&&it++<N*N*1.2){
    const [,c]=pop();if(shut[c])continue;shut[c]=1;if(c===goal){found=true;break}
    const ci=c%N,cj=c/N|0;
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
      if(!di&&!dj)continue;const ni=ci+di,nj=cj+dj;if(!kfree(ni,nj))continue;
      if(di&&dj&&(hard(ci+di,cj)||hard(ci,cj+dj)))continue;   // diagonals may slip past the corners of buildings, never past fence corners or water
      const n=nj*N+ni,g=gS[c]+(di&&dj?1.41:1)*(!nv&&TG&&TG[n]?1.8:1);
      if(g<gS[n]){gS[n]=g;came[n]=c;push([g+h(n),n])}
    }
  }
  if(!found)return null;
  const pts=[];for(let c=goal;c!==start&&c>=0;c=came[c])pts.push({x:(c%N)*TS+5,y:(c/N|0)*TS+5});
  pts.reverse();
  const out=[];let px=x0,py=y0;
  for(let i=0;i<pts.length;i++){if(i===pts.length-1||!los(px,py,pts[i+1].x,pts[i+1].y,nv,o)){out.push(pts[i]);px=pts[i].x;py=pts[i].y}}
  return out;
}
// tiles nothing may slip past corner-to-corner: fences, water (and land, for boats), the map edge
function hardT(i,j,nv){return i<0||j<0||i>=N||j>=N||(nv?tile[j*N+i]<2:!!(base[j*N+i]||(FG&&FG[j*N+i])))}
// a move from (x0,y0) to (x1,y1) that changes tile diagonally across the corner of a fence or water tile
function cutsCorner(x0,y0,x1,y1,nv){const i0=tileOf(x0),j0=tileOf(y0),i1=tileOf(x1),j1=tileOf(y1);return i0!==i1&&j0!==j1&&(hardT(i1,j0,nv)||hardT(i0,j1,nv))}
// does the straight move from (x0,y0) to (x1,y1) pass over blocked ground or cut a fence/water corner? (sampled every 2 px)
function crossesBlocked(x0,y0,x1,y1,nv){const d=Math.hypot(x1-x0,y1-y0),n=Math.max(1,Math.ceil(d/2));let ax=x0,ay=y0;
  for(let k=1;k<=n;k++){const bx=x0+(x1-x0)*k/n,by=y0+(y1-y0)*k/n;if(!freeAt(bx,by,nv)||cutsCorner(ax,ay,bx,by,nv))return true;ax=bx;ay=by}return false}
// does a planned stretch cross ground the tribe now knows is blocked?
function knownBlocked(x0,y0,x1,y1,nv,K){const d=Math.hypot(x1-x0,y1-y0),n=Math.max(1,Math.ceil(d/3));for(let k=1;k<=n;k++){const x=x0+(x1-x0)*k/n,y=y0+(y1-y0)*k/n,i=tileOf(x),j=tileOf(y);if(i<0||j<0||i>=N||j>=N)return true;if(K[j*N+i]&&!free(i,j,nv))return true}return false}
function step(u,x,y,reach,dt){
  const d=D(u.x,u.y,x,y),nv=!!ST[u.k].ship;
  if(d<=reach+.6){u.path=null;return true}
  if(!nv&&!u._rh&&d>150){const r=routeHelp(u,x,y,d,dt);if(r!==undefined)return r}
  let tx=x,ty=y,lim=d-reach;
  u.lt=(u.lt||0)-dt;
  if(u.path||u.lt<=0){
    if(u.lt<=0){u.lt=.35;u.clear=los(u.x,u.y,x,y,nv,u.o)}
    if(!u.clear){
      if(!u.path||!u.pg||D(u.pg.x,u.pg.y,x,y)>14){{const pa=astar(u.x,u.y,x,y,nv,u.o);if(!pa&&!nv)u.noPath=u.noPath||G.t;else if(pa)u.noPath=0;u.path=pa||[]}u.pg={x,y}}
      if(u.path&&u.path.length&&G.t>(u.rck||0)&&typeof EXP!=='undefined'&&EXP[u.o]){u.rck=G.t+.6;const K=EXP[u.o];let ax=u.x,ay=u.y;
        for(let k=0;k<Math.min(6,u.path.length);k++){const q=u.path[k];if(knownBlocked(ax,ay,q.x,q.y,nv,K)){const pa=astar(u.x,u.y,x,y,nv,u.o);if(!pa&&!nv)u.noPath=u.noPath||G.t;else if(pa)u.noPath=0;u.path=pa||[];u.pg={x,y};break}ax=q.x;ay=q.y}}
      while(u.path.length&&D(u.path[0].x,u.path[0].y,u.x,u.y)<3)u.path.shift();
      if(u.path.length){tx=u.path[0].x;ty=u.path[0].y;lim=1e9}
    }else u.path=null;
  }
  const inWood=!nv&&TG&&TG[tileOf(u.y)*N+tileOf(u.x)];
  const dx=tx-u.x,dy=ty-u.y,dd=Math.hypot(dx,dy)||1,s=Math.min(lim,spdOf(u)*(inWood?.55:1)*dt),nx=u.x+dx/dd*s,ny=u.y+dy/dd*s;
  const o2=u.o;
  const px=-dy/dd*.8,py=dx/dd*.8;   // a hair to either side: gets through the exact corner between two buildings
  if(!freeAt(u.x,u.y,nv,o2)||(freeAt(nx,ny,nv,o2)&&!cutsCorner(u.x,u.y,nx,ny,nv))){u.x=nx;u.y=ny}
  else if(u.path&&u.path.length&&freeAt(nx+px,ny+py,nv,o2)&&!cutsCorner(u.x,u.y,nx+px,ny+py,nv)){u.x=nx+px;u.y=ny+py}
  else if(u.path&&u.path.length&&freeAt(nx-px,ny-py,nv,o2)&&!cutsCorner(u.x,u.y,nx-px,ny-py,nv)){u.x=nx-px;u.y=ny-py}
  else if(freeAt(nx,u.y,nv,o2)&&Math.abs(dx)>.05)u.x+=Math.sign(dx)*s;
  else if(freeAt(u.x,ny,nv,o2)&&Math.abs(dy)>.05)u.y+=Math.sign(dy)*s;
  else{u.path=null;u.pg=null;u.lt=0}
  u.wasMv=1;
  const sx=dx-dy;if(Math.abs(sx)>.4)u.face=sx<0?-1:1;u.mv=1;
  return false;
}
function stepTo(u,T,range,dt){
  if(isB(T)&&ST[T.k].walk)return step(u,T.x,T.y,Math.max(0,half(T)-5),dt);
  if(isB(T)){const h=half(T),px=Math.max(T.x-h,Math.min(T.x+h,u.x)),py=Math.max(T.y-h,Math.min(T.y+h,u.y));
    if(edist(u,T)<=range+.6){u.path=null;return true}return step(u,px,py,range,dt)}
  return step(u,T.x,T.y,range+ST[T.k].r,dt);
}
function spawnPos(b,k){
  if(ST[k]&&ST[k].ship){const n=ST[b.k].n;let best=null,bd=1e9;for(let j=-2;j<=n+1;j++)for(let i=-2;i<=n+1;i++){const a=b.tx+i,c=b.ty+j;if(free(a,c,1)){const x=a*TS+5,y=c*TS+5,d=D(x,y,b.x,b.y)-.6*((x-b.x)+(y-b.y));if(d<bd){bd=d;best=[x,y]}}}if(best)return best}
  const h=half(b)+7,a0=Math.PI/4;   // world (+x,+y) is straight down the screen: new units appear in front of the building, never hidden behind it
  for(let k=0;k<24;k++){const a=a0+(k%2?1:-1)*Math.ceil(k/2)*.45,x=b.x+Math.cos(a)*h*1.3,y=b.y+Math.sin(a)*h*1.3;if(freeAt(x,y))return[x+(Math.random()-.5)*8,y+(Math.random()-.5)*8]}
  return[b.x+h,b.y+h];
}

