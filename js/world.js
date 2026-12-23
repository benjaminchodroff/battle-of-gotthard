'use strict';
/* ================= a new world: map, starts, resources (split from core.js) ================= */
function frame(o){const b=G.bases[o],c=MW/2,dx=c-b[0],dy=c-b[1],d=Math.hypot(dx,dy)||1,v=[dx/d,dy/d];return{b,v,p:[-v[1],v[0]],dc:d}}
const L=(f,a,bb)=>[f.b[0]+f.v[0]*a+f.p[0]*bb,f.b[1]+f.v[1]*a+f.p[1]*bb];

function newGame(){
  const seed=7+Math.floor(Math.random()*100000);
  setSize(SIZES[OPT.size]||96);
  const humansList=(typeof NET!=='undefined'&&NET.role==='host'&&NET.game)?NET.game.humans:['p'];
  const foes=Math.max(1,Math.min(3,(typeof NET!=='undefined'&&NET.role==='host'&&NET.game)?NET.game.humans.length-1+NET.game.ai:OPT.foes|0));
  POP=[0,360,240,180][foes];
  const ids=['p','e1','e2','e3'].slice(0,foes+1);
  const land=LANDS[OPT.land]?OPT.land:'europe';
  G={t:0,nid:1,seed,N,foes,rf:foes,land,sea:OPT.size!=='small'||edgeSea(land),diff:OPT.diff,ents:[],tribes:ids,bases:{},res:{},war:{},dead:{},ai:{},over:null};
  buildTiles();
  // every tribe starts at a random spot far from the others, with a random colour
  G.bases=pickBases(ids);G.colors=shuffleColors(ids);applyColors();
  ids.forEach(t=>{G.res[t]={f:200,w:200,g:100}});
  G.age={};G.rel={};G.pend=[];G.pid=1;G.sat={};G.tpt={};ids.forEach(t=>G.age[t]=0);
  const df=DF();
  G.humans={};humansList.forEach(t=>G.humans[t]=1);
  ids.filter(t=>!G.humans[t]).forEach(t=>{const w={};ids.forEach(u=>{if(u===t)return;w[u]=G.humans[u]?df.first*(.85+Math.random()*.6):df.first*(1+Math.random()*.9)});G.ai[t]={next:2+Math.random()*2,wave:1e9,warAt:w,grief:{}}});
  const R=rng(seed),nz=noise2(seed);
  const okRes=(x,y)=>x>12&&y>12&&x<MW-12&&y<MW-12&&tile[tileOf(y)*N+tileOf(x)]===0&&!(G.deco&&decoAt(tileOf(x),tileOf(y)))&&!ids.some(t=>D(x,y,G.bases[t][0],G.bases[t][1])<45);
  const put=(k,x,y)=>{if(okRes(x,y))add(k,'n',x,y)};
  const putNear=(k,x,y)=>{const q=resSpot(x,y,okRes,40);if(q)add(k,'n',q[0],q[1])};   // home resources move aside rather than vanish
  const woods=[];
  for(const t of ids){
    const b=G.bases[t];addB('tc',t,Math.round(b[0]/TS-2),Math.round(b[1]/TS-2),1);
    const f=frame(t),dc=f.dc;
    const cl=(k,a,bb,n,sp)=>{const [cx,cy]=L(f,a,bb);for(let i=0;i<n;i++)putNear(k,cx+(i%3)*sp-sp,cy+Math.floor(i/3)*sp)};
    cl('bush',5,97,6,11);cl('bush',dc*.52,63,5,11);cl('bush',120,-110,4,11);
    cl('gold',0,-115,3,14);cl('gold',dc*.44,-148,2,15);cl('gold',dc*.72,22,2,15);
    woods.push(L(f,95,-187),L(f,95,187));
    for(let i=0;i<3;i++){const [x,y]=L(f,36,(i-1)*12);add('vil',t,x,y)}
    const [sx,sy]=L(f,40,60);add('sol',t,sx,sy);
  }
  if(SEA){
    // each tribe gets 5 shoals on the stretch of water nearest it, plus some scattered further out
    const fishable=SEAT.filter(id=>{const sd=seaD(id%N,Math.floor(id/N));return sd<-1.4&&sd>-5}),deep=SEAT.filter(id=>seaD(id%N,Math.floor(id/N))<-2.5);
    for(const t of ids){const b=G.bases[t],near=fishable.map(id=>[id,D((id%N+.5)*TS,(Math.floor(id/N)+.5)*TS,b[0],b[1])]).sort((a,c)=>a[1]-c[1]),got=[];
      for(const [id] of near){if(got.length>=5)break;const x=(id%N+.5)*TS,y=(Math.floor(id/N)+.5)*TS;if(got.some(g=>D(g[0],g[1],x,y)<30))continue;got.push([x,y]);add('shoal','n',x,y)}}
    for(let q=0;q<12&&deep.length;q++){const id=deep[Math.floor(R()*deep.length)];add('shoal','n',(id%N+.5)*TS,(Math.floor(id/N)+.5)*TS)}}
  placeDecos(R);
  const resPts=G.ents.filter(isR).map(e=>[e.x,e.y]);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    if(tile[j*N+i]||decoAt(i,j))continue;
    const x=i*TS+5,y=j*TS+5;
    if(ids.some(q=>D(x,y,G.bases[q][0],G.bases[q][1])<150))continue;
    if(seaD(i,j)<4)continue;
    if(rivs(i,j).some(([d,al,fs])=>Math.abs(d)<4.2||(Math.abs(d)<10&&nearFord(al,fs,4.5))))continue;
    if(resPts.some(p=>Math.abs(p[0]-x)<28&&Math.abs(p[1]-y)<28))continue;
    let fv=nz(i/6,j/6)*2;
    if(G.land==='egypt')fv+=riverD(i,j)<9?.25:-.4;   // palms crowd the Nile; the desert is bare
    for(const w of woods)fv+=Math.max(0,.6-D(x,y,w[0],w[1])/110);
    if(fv>1.25||R()<.012)add('tree','n',x+(R()-.5)*5,y+(R()-.5)*5,{v:R()});
  }
  // extra berry and gold patches spread across the land (bigger maps get more)
  for(let q=0;q<Math.round(N*N/2600);q++){const x=40+R()*(MW-80),y=40+R()*(MW-80);if(ids.some(t=>D(x,y,G.bases[t][0],G.bases[t][1])<230))continue;
    const k=R()<.55?'bush':'gold',n=k==='bush'?5:3,sp=k==='bush'?11:14;for(let i=0;i<n;i++)put(k,x+(i%3)*sp-sp,y+Math.floor(i/3)*sp)}
  evenStarts(ids,okRes,R);
  G.treeCap=Math.round(G.ents.filter(e=>e.k==='tree').length*1.08);G.growT=0;G.spawnT=60+R()*60;
  G.tech={};
  if(typeof placeRelics==='function'){placeRelics();const near=r=>e=>e.k==='tree'&&D(e.x,e.y,r.x,r.y)<14;for(const r of G.relics)G.ents=G.ents.filter(e=>!near(r)(e))}
  rebuildGrid();bucketize();buildTreeGrid();
  G.ents.filter(e=>e.k==='vil').forEach(v=>autoGather(v,'f'));
  sel=[];placing=null;ghost=null;fx=[];arrows=[];pings=[];
  centerHome();
}

// a free spot for a resource near (x,y): on open land, not on a ruin, not on top of another resource
function resSpot(x,y,okRes,r0){for(let r=0;r<=r0;r+=4)for(let k=0;k<(r?10:1);k++){const a=k/10*6.283+r*.37,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(!okRes(px,py))continue;let hit=false;for(const e of G.ents)if(isR(e)&&Math.abs(e.x-px)<9&&Math.abs(e.y-py)<9){hit=true;break}if(!hit)return[px,py]}return null}
// fair starts: every tribe gets about the same wood, berries and gold close to home.
// Poorer starts are topped up towards the richest one (within limits), never trimmed.
const FAIR=[['tree',230,130,215,8,7,9000,2500],['bush',200,70,160,5,11,2400,1500],['gold',200,80,170,2,14,2400,1200]];
function homeAmt(t,k,rad){const b=G.bases[t];let s=0;for(const e of G.ents)if(e.k===k&&D(e.x,e.y,b[0],b[1])<rad)s+=e.amt;return s}
function evenStarts(ids,okRes,R){
  for(const [k,rad,r0,r1,n,sp,cap,floor] of FAIR){
    const have=ids.map(t=>homeAmt(t,k,rad)),goal=Math.max(floor,Math.min(cap,Math.max(...have))*.85);
    ids.forEach((t,ix)=>{const b=G.bases[t];let s=have[ix];
      for(let tries=0;s<goal&&tries<120;tries++){
        const a=R()*6.283,r=r0+R()*(r1-r0),cx=b[0]+Math.cos(a)*r,cy=b[1]+Math.sin(a)*r;
        for(let i=0;i<n&&s<goal;i++){const q=resSpot(cx+(i%3)*sp-sp,cy+Math.floor(i/3)*sp,okRes,10);if(!q||D(q[0],q[1],b[0],b[1])>rad-6)continue;
          add(k,'n',q[0],q[1],k==='tree'?{v:R()}:undefined);s+=ST[k].amt}}})}
}
function centerHome(){const b=G.bases[ME]||G.bases.p,c=iso(b[0],b[1]);cam={x:c[0],y:c[1]-30,z:1.1}}
function aiEntry(t){const df=DF(),w={};G.tribes.forEach(u=>{if(u!==t)w[u]=G.t+df.first*(.5+Math.random()*.5)});return{next:G.t+1,wave:1e9,warAt:w,grief:{}}}
