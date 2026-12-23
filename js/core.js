'use strict';
/* ================= constants ================= */
const TS=10,K=1.6;
let N=80,MW=800,MS=150/(2*MW*K+40),POP=360;
const iso=(x,y)=>[(x-y)*K,(x+y)*K/2];
const unIso=(sx,sy)=>[(sx/K+2*sy/K)/2,(2*sy/K-sx/K)/2];
const ST={
  vil:{hp:25,spd:22,atk:3,rng:4,cd:1.5,sight:0,cost:{f:50},t:6,r:4,name:'Villager'},
  sol:{hp:60,spd:21,atk:7,rng:4,cd:1.2,sight:75,cost:{f:60,g:20},t:8,r:4,name:'Soldier'},
  pri:{hp:25,spd:17,atk:0,rng:45,cd:0,sight:75,cost:{g:90},t:12,r:4,name:'Priest'},
  tc:{hp:600,n:4,b:1,drop:1,name:'Town Center'},
  barracks:{hp:300,n:3,b:1,cost:{w:120},bt:18,name:'Barracks'},
  temple:{hp:250,n:3,b:1,cost:{w:150},bt:22,name:'Temple'},
  store:{hp:200,n:2,b:1,cost:{w:80},bt:12,drop:1,name:'Storehouse'},
  farm:{hp:100,n:3,b:1,cost:{w:60},bt:8,walk:1,res:'f',name:'Farm'},
  dock:{hp:250,n:2,b:1,cost:{w:100},bt:15,wdrop:1,coast:1,name:'Dock'},
  tower:{hp:350,n:2,b:1,cost:{w:100,g:25},bt:20,rng:85,atk:5,cd:1.4,name:'Watchtower'},
  fence:{hp:160,n:1,b:1,cost:{w:5},bt:3,name:'Fence'},
  school:{hp:300,n:3,b:1,cost:{w:160},bt:25,name:'School'},
  airport:{hp:500,n:4,b:1,cost:{w:250,g:100},bt:35,age:8,name:'Airport'},
  tele:{hp:300,n:2,b:1,cost:{w:150,g:150},bt:20,age:10,walk:1,name:'Teleporter'},
  plane:{hp:120,spd:70,cost:{w:150,g:60},t:14,r:6,air:1,cap:8,age:8,name:'Passenger plane'},
  bomber:{hp:160,spd:52,atk:55,cd:3.5,cost:{w:220,g:150},t:20,r:6,air:1,age:8,name:'Bomber'},
  jet:{hp:180,spd:95,atk:12,rng:50,cd:.9,cost:{w:200,g:250},t:20,r:6,air:1,age:9,name:'Fighter jet'},
  fish:{hp:60,spd:26,cost:{w:60},t:8,r:6,ship:1,name:'Fishing boat'},
  cog:{hp:80,spd:24,cost:{w:100},t:12,r:7,ship:1,name:'Trade cog'},
  gal:{hp:120,spd:25,atk:6,rng:55,cd:1.6,sight:85,cost:{w:120,g:40},t:14,r:7,ship:1,name:'Fire galley'},
  shoal:{r:6,amt:1e9,res:'f',name:'Fish'},
  tree:{r:4,amt:100,res:'w',name:'Tree'},
  bush:{r:4,amt:150,res:'f',name:'Berry bush'},
  gold:{r:6,amt:400,res:'g',name:'Gold mine'}
};
const TRAIN={tc:['vil'],barracks:['sol'],temple:['pri'],dock:['fish','cog','gal'],school:['age'],airport:['plane','bomber','jet','sat']};
const MAXAGE=10;
const ageCost=a=>({f:Math.round(250*Math.pow(1.35,a-1)/10)*10,g:Math.round(120*Math.pow(1.35,a-1)/10)*10});
const ageTime=a=>20+6*a;
const mult=o=>Math.pow(1.12,(G.age&&G.age[o])||0);
const qTime=(b,k)=>k==='age'?ageTime(((G.age&&G.age[b.o])||0)+1)*studyMul(b.o):k==='sat'?45:ST[k].study?ST[k].t*studyMul(b.o):ST[k].upg?ST[k].t:ST[k].t*trainMul(b.o);
const TEAM={p:['#3a7be0','#2a5db0','#1d4386'],e1:['#d8453a','#ad3027','#7f1f19'],e2:['#9a5ad6','#7a40b2','#56297f'],e3:['#e8862a','#c06a18','#8a4a0e']};
const TNAME={p:'Blue',e1:'Red',e2:'Purple',e3:'Orange'};
const MMC={p:'#6fa8ff',e1:'#ff6a5c',e2:'#c99bff',e3:'#ffb15c'};
const RESC={f:'#d9473b',w:'#8b5a2b',g:'#e8b53a'};
const RN={f:'food',w:'wood',g:'gold'};
const SIZES={small:128,medium:160,large:192};
const DIFF={
  easy:{ageGap:420,maxAge:6,towers:1,fish:2,cogs:1,gals:1,tick:3,vil:12,c0:2,cs:120,first:720,gap:180,minW:4,def:100,busy:.5,gm:.8,pri:1,temple:300,covert:0,dem:[600,900],ref1:.2,ref2:.5,gang:.05},
  normal:{ageGap:300,maxAge:8,towers:2,fish:3,cogs:2,gals:2,tick:2,vil:15,c0:3,cs:65,first:540,gap:140,minW:5,def:130,busy:.75,gm:.9,pri:2,temple:220,covert:1,dem:[330,480],ref1:.35,ref2:.7,gang:.12},
  hard:{ageGap:210,maxAge:10,towers:3,fish:4,cogs:2,gals:4,tick:1,vil:18,c0:3,cs:45,first:420,gap:110,minW:6,def:150,busy:1,gm:1,pri:3,temple:160,covert:1,dem:[180,240],ref1:.5,ref2:.85,gang:.22}};
const DF=()=>DIFF[G.diff]||DIFF.easy;
const OPT={diff:'easy',size:'medium',foes:1,land:'europe'};
try{const o=JSON.parse(localStorage.getItem('bog-opt')||'{}');Object.assign(OPT,o)}catch(e){}

const cv=document.getElementById('cv'),mm=document.getElementById('mm'),mctx=mm.getContext('2d');
const $=id=>document.getElementById(id);
let ctx=cv.getContext('2d');
let ME='p',G,M=new Map(),sel=[],placing=null,ghost=null,running=false,cw=1,ch=1,dpr=1,fx=[],arrows=[],pings=[],actx=null,lastChant=-9;
let cam={x:0,y:0,z:1.1},terr=null,mini=null,tile=null,base=null,blk=null,gridDirty=true,TSC=1.5;
let FG=null,gS,came,shut,BK=null,BW=0,mouths=[],SEA=null,SEAT=[],COAST=[],WB=null;
// which body of water a point is on (or beside, for a dock on the shore); 0 = none nearby
function bodyAt(x,y){if(!WB)return 0;const ti=tileOf(x),tj=tileOf(y);for(let r=0;r<=4;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const a=ti+i,b=tj+j;if(a<0||b<0||a>=N||b>=N)continue;const w=WB[b*N+a];if(w)return w}return 0}
const sameWater=(a,x,y)=>{const p=bodyAt(a.x,a.y),q=bodyAt(x,y);return !p||!q||p===q};const CH=60;

const isU=e=>!!ST[e.k].spd;
const isShip=e=>!!ST[e.k].ship;
const isMil=e=>e.k==='sol'||e.k==='pri'||e.k==='gal';
const isB=e=>!!ST[e.k].b;
const isR=e=>e.o==='n';
const alive=e=>isR(e)?e.amt>0:e.hp>0;
const D=(ax,ay,bx,by)=>Math.hypot(ax-bx,ay-by);
const TIX={p:1,e1:2,e2:3,e3:4};
const wkey=(a,b)=>a<b?a+'|'+b:b+'|'+a;
const atWar=(a,b)=>!!G.war[wkey(a,b)];
const canHit=(a,b)=>b.o!=='n'&&b.o!==a.o&&!G.dead[b.o]&&!b.away&&(!ST[b.k].air||a.k==='jet'||(a.k==='tower'&&(G.age[a.o]||0)>=8))&&(atWar(a.o,b.o)||(b.wanted&&b.wanted[a.o]>G.t));
const tribes=()=>G.tribes.filter(t=>!G.dead[t]);
const human=t=>!!(G.humans&&G.humans[t]);
function tell(o,text){if(o===ME)msg(text);else if(human(o)&&typeof NET!=='undefined'&&NET.role==='host')NET.ev.push(['msg',o,text])}
function emitFx(f){fx.push(f);if(typeof NET!=='undefined'&&NET.role==='host')NET.ev.push(['fx',f])}
function emitAr(f){arrows.push(f);if(typeof NET!=='undefined'&&NET.role==='host')NET.ev.push(['ar',f])}
function rng(s){return()=>(s=(s*16807)%2147483647,(s-1)/2147483646)}
function noise2(seed){const R=rng(seed),P=new Float32Array(65536);for(let i=0;i<65536;i++)P[i]=R();
  return(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,s=t=>t*t*(3-2*t),g=(i,j)=>P[((j&255)<<8)|(i&255)];
    const a=g(xi,yi),b=g(xi+1,yi),c=g(xi,yi+1),d=g(xi+1,yi+1),u=s(xf),v=s(yf);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}}

/* ================= map ================= */
function setSize(n){N=n;MW=N*TS;MS=150/(2*MW*K+40);gS=new Float32Array(N*N);came=new Int32Array(N*N);shut=new Uint8Array(N*N)}
function rivs(i,j){
  const lr=typeof landRivs==='function'?landRivs(i,j):null;if(lr)return lr;
  const c=(N-1)/2;
  if((G.rf??G.foes)<2){const t=i-j;return[[(i+j-(N-1)-(3.5*Math.sin(t*.11)+1.5*Math.sin(t*.27)))/1.414,t/1.414,.375*N]]}
  return[[i-c-(2.5*Math.sin(j*.16)+Math.sin(j*.37)),j-c,.27*N],[j-c-(2.5*Math.sin(i*.16+1)+Math.sin(i*.37+2)),i-c,.27*N]];
}
const nearFord=(al,fs,w)=>Math.abs(al)<w||Math.abs(Math.abs(al)-fs)<w;
function seaD(i,j){if(!G.sea)return 99;{const ls=typeof landSeaD==='function'?landSeaD(i,j):null;if(ls!=null)return ls}const c=(N-1)/2,a=Math.atan2(j-c,i-c),r=.16*N+1.2*Math.sin(a*5+1)+.8*Math.sin(a*3);return Math.hypot(i-c,j-c)-r}
function riverD(i,j){const sd=seaD(i,j);return Math.min(sd<0?sd:99,...rivs(i,j).map(r=>Math.abs(r[0])))}
function buildTiles(){
  tile=new Uint8Array(N*N);base=new Uint8Array(N*N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const R=rivs(i,j);let wet=false,deep=false,dmin=99;
    for(const [d,al,fs] of R){const ad=Math.abs(d);dmin=Math.min(dmin,ad);if(ad<1.9){wet=true;if(!nearFord(al,fs,2.3))deep=true}}
    let k=wet?(deep?3:2):dmin<3.05?1:0;
    const sd=seaD(i,j);if(sd<0)k=3;else if(sd<1.4&&k===0)k=1;
    tile[j*N+i]=k;base[j*N+i]=k===3?1:0;
  }
  // separate bodies of water (a sea, a river that doesn't reach it…): boats only go where they can sail
  WB=new Int32Array(N*N);let nb=0;
  for(let s0=0;s0<N*N;s0++){if(tile[s0]<2||WB[s0])continue;nb++;const q=[s0];WB[s0]=nb;while(q.length){const c=q.pop(),ci=c%N,cj=c/N|0;for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=N||nj>=N)continue;const n=nj*N+ni;if(tile[n]>=2&&!WB[n]){WB[n]=nb;q.push(n)}}}}
  mouths=[];const seen=new Set();
  for(let k=0;k<N;k++)for(const [i,j,di,dj] of [[k,0,0,1],[k,N-1,0,-1],[0,k,1,0],[N-1,k,-1,0]]){
    const id=j*N+i;if(tile[id]!==3||seen.has(id))continue;
    let sx=0,sy=0,n=0;for(let q=-4;q<=4;q++){const ii=di?i:i+q,jj=dj?j:j+q;if(ii<0||jj<0||ii>=N||jj>=N)continue;const t=jj*N+ii;if(tile[t]===3){seen.add(t);sx+=ii;sy+=jj;n++}}
    mouths.push({x:(sx/n+.5+di*1.5)*TS,y:(sy/n+.5+dj*1.5)*TS});
  }
  // sea tiles and the land along the shore (shoals and computer docks use them)
  SEAT=[];COAST=[];
  if(G.sea){for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const id=j*N+i;if(base[id]){SEAT.push(id);continue}if(tile[id]<=1&&(base[id+1]||base[id-1]||base[id+N]||base[id-N]))COAST.push(id)}}
  if(G.sea&&SEAT.length){const c=(N-1)/2;SEA={x:(c+.5)*TS,y:(c+.5)*TS,r:.16*N*TS}}else SEA=null;
}
const tileOf=v=>Math.floor(v/TS);
function free(i,j,nv,o){if(i<0||j<0||i>=N||j>=N)return false;const id=j*N+i;if(nv)return tile[id]>=2;if(blk[id])return false;return !(FG&&FG[id])}
function freeAt(x,y,nv,o){return free(tileOf(x),tileOf(y),nv,o)}
function rebuildGrid(){
  blk=base.slice();FG=new Uint8Array(N*N);
  for(const e of G.ents)if(isB(e)&&!ST[e.k].walk&&e.hp>0){if(e.k==='fence'){if(!e.open)FG[e.ty*N+e.tx]=TIX[e.o];continue}const n=ST[e.k].n;for(let j=0;j<n;j++)for(let i=0;i<n;i++)blk[(e.ty+j)*N+e.tx+i]=1}
  gridDirty=false;
}

/* ================= entities ================= */
function add(k,o,x,y,ex){
  const s=ST[k];
  const hp0=s.hp&&o!=='n'?Math.round(s.hp*mult(o)*hpBonus(k,o)):(s.hp||0);
  const e={id:G.nid++,k,o,x,y,hp:hp0,mhp:hp0,cmd:null,cd:0,...ex};
  if(s.amt)e.amt=s.amt;
  if(k==='pri'){e.faith=0;e.conv=0}
  G.ents.push(e);return e;
}
function addB(k,o,tx,ty,done){
  const n=ST[k].n,e=add(k,o,(tx+n/2)*TS,(ty+n/2)*TS,{tx,ty,q:[],qt:0,done:done?1:0,bp:0});
  if(!done)e.hp=Math.round(e.mhp*.1);
  gridDirty=true;return e;
}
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
/* ================= helpers ================= */
const half=e=>ST[e.k].n*TS/2;
function edist(a,e){
  if(isB(e)){const h=half(e),dx=Math.max(Math.abs(a.x-e.x)-h,0),dy=Math.max(Math.abs(a.y-e.y)-h,0);return Math.hypot(dx,dy)}
  return D(a.x,a.y,e.x,e.y)-(ST[e.k].r||0);
}
/* ---------- living land: forests spread, berries and gold slowly reappear; forests slow walking ---------- */
let TG=null;
function buildTreeGrid(){TG=new Uint8Array(N*N);for(const e of G.ents)if(e.k==='tree'&&e.amt>0){const i=tileOf(e.y)*N+tileOf(e.x);if(TG[i]<255)TG[i]++}}
function landFree(x,y,clear){
  if(x<14||y<14||x>MW-14||y>MW-14)return false;const t=tileOf(y)*N+tileOf(x);if(tile[t]!==0||blk[t])return false;
  for(const e of G.ents){if(Math.abs(e.x-x)>90||Math.abs(e.y-y)>90)continue;
    if(isB(e)&&edist({x,y},e)<clear+10)return false;if(isR(e)&&D(x,y,e.x,e.y)<(e.k==='tree'?6:12))return false;if(isU(e)&&D(x,y,e.x,e.y)<8)return false}
  return true}
function growLand(dt){
  if(!G.treeCap)G.treeCap=Math.round(G.ents.filter(e=>e.k==='tree').length*1.08);
  G.growT=(G.growT||0)+dt;
  if(G.growT>=8){G.growT=0;
    const trees=G.ents.filter(e=>e.k==='tree'&&e.amt>0);
    if(trees.length<G.treeCap)for(let q=0;q<Math.min(24,trees.length);q++){const t=trees[Math.random()*trees.length|0];if(Math.random()>.3)continue;
      const a=Math.random()*6.28,r=8+Math.random()*7,x=t.x+Math.cos(a)*r,y=t.y+Math.sin(a)*r;if(landFree(x,y,14))add('tree','n',x,y,{v:Math.random(),amt:60})}
    buildTreeGrid();
  }
  G.spawnT=(G.spawnT??90)-dt;
  if(G.spawnT<=0){G.spawnT=50+Math.random()*70;
    const nb=G.ents.filter(e=>e.k==='bush'&&e.amt>0).length,ng=G.ents.filter(e=>e.k==='gold'&&e.amt>0).length;
    const k=ng<N*N/420&&(nb>N*N/170||Math.random()<.4)?'gold':nb<N*N/170?'bush':null;
    for(let tries=0;k&&tries<30;tries++){const x=60+Math.random()*(MW-120),y=60+Math.random()*(MW-120);
      if(G.tribes.some(t=>G.bases[t]&&D(x,y,G.bases[t][0],G.bases[t][1])<90))continue;
      const n=k==='bush'?4+(Math.random()*3|0):2+(Math.random()*2|0),sp=k==='bush'?11:14,pts=[];
      for(let i=0;i<n;i++)pts.push([x+(i%3)*sp-sp,y+Math.floor(i/3)*sp]);
      if(!pts.every(([px,py])=>landFree(px,py,24)))continue;
      pts.forEach(([px,py])=>add(k,'n',px,py));break}
  }
}
function bucketize(){
  BW=Math.ceil(MW/CH);BK=Array.from({length:BW*BW},()=>[]);
  for(const e of G.ents){const i=Math.min(BW-1,Math.max(0,Math.floor(e.x/CH))),j=Math.min(BW-1,Math.max(0,Math.floor(e.y/CH)));BK[j*BW+i].push(e)}
}
function nearest(a,pred,max=1e9){
  let best=null,bd=max;
  const test=e=>{if(e===a||!alive(e)||!pred(e))return;const d=edist(a,e);if(d<bd){bd=d;best=e}};
  if(max<420&&BK){
    const r=Math.ceil((max+25)/CH),ci=Math.floor(a.x/CH),cj=Math.floor(a.y/CH);
    for(let j=Math.max(0,cj-r);j<=Math.min(BW-1,cj+r);j++)for(let i=Math.max(0,ci-r);i<=Math.min(BW-1,ci+r);i++)for(const e of BK[j*BW+i])test(e);
  }else for(const e of G.ents)test(e);
  return best;
}
const popOf=o=>G.ents.reduce((n,e)=>n+(e.o===o&&isU(e)?1:0)+(e.o===o&&isB(e)?e.q.filter(k=>k!=='age'&&k!=='sat').length:0),0);
const canPay=(o,c)=>Object.keys(c).every(r=>G.res[o][r]>=c[r]);
const pay=(o,c)=>{for(const r in c)G.res[o][r]-=c[r]};
const SHORT={store:'Store',tower:'Tower',fish:'Fisher',cog:'Cog',gal:'Galley',vil:'Villager',sol:'Soldier',pri:'Priest',plane:'Plane',bomber:'Bomber',jet:'Jet',tele:'Teleport',airport:'Airport'};
const costHtml=c=>Object.keys(c).map(r=>`<b style="color:${RESC[r]}">●</b>${c[r]}`).join(' ');
const UIC={sat:'<svg viewBox="0 0 24 24" class="ic"><rect x="9" y="9" width="6" height="6" fill="#d7dbe0"/><rect x="2" y="10" width="6" height="4" fill="#3a7be0"/><rect x="16" y="10" width="6" height="4" fill="#3a7be0"/><path d="M12 15v7" stroke="#ff6a5c" stroke-width="2"/></svg>',
  tp:'<svg viewBox="0 0 24 24" class="ic"><ellipse cx="12" cy="18" rx="8" ry="3" fill="none" stroke="#7fe0ff" stroke-width="2"/><path d="M12 4v11M8 8v6M16 8v6" stroke="#bff0ff" stroke-width="1.6" stroke-linecap="round"/></svg>',
  trash:'<svg viewBox="0 0 24 24" class="ic"><path d="M5 7h14M10 7V4h4v3" stroke="#e9e2cf" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M7 7l1 13h8l1-13" fill="#c9493d"/><path d="M10.5 10v7M13.5 10v7" stroke="#f3c2bb" stroke-width="1.4"/></svg>',
  book:'<svg viewBox="0 0 24 24" class="ic"><path d="M4 5c3-1 6-1 8 1v14c-2-2-5-2-8-1z" fill="#efe6cf"/><path d="M20 5c-3-1-6-1-8 1v14c2-2 5-2 8-1z" fill="#d8cdb0"/><path d="M12 6v14" stroke="#8b2e2e" stroke-width="1.4"/></svg>',
  hand:'<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="12" r="8" fill="#e8b53a"/><circle cx="12" cy="12" r="5" fill="none" stroke="#a8801f" stroke-width="1.5"/><path d="M18 4l3 3M21 4l-3 3" stroke="#ff6a5c" stroke-width="2"/></svg>',
  gift:'<svg viewBox="0 0 24 24" class="ic"><rect x="4" y="10" width="16" height="10" rx="1.5" fill="#3a7be0"/><rect x="3" y="7" width="18" height="4" rx="1" fill="#5a96f0"/><path d="M12 7v13" stroke="#e8b53a" stroke-width="2.4"/><path d="M12 7c-2-4-6-3-4 0M12 7c2-4 6-3 4 0" stroke="#e8b53a" stroke-width="1.6" fill="none"/></svg>',
  x:'<svg viewBox="0 0 24 24" class="ic"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
  swords:'<svg viewBox="0 0 24 24" class="ic"><path d="M4 4l11 11M20 4L9 15" stroke="#d7dbe0" stroke-width="2.4" stroke-linecap="round"/><path d="M13 17l4-4M7 13l4 4M5 19l3-3M19 19l-3-3" stroke="#c9a24f" stroke-width="2.4" stroke-linecap="round"/></svg>',
  hammer:'<svg viewBox="0 0 24 24" class="ic"><path d="M13 9L5 19" stroke="#9a6a3a" stroke-width="3" stroke-linecap="round"/><path d="M10 5l6-2 5 5-2 2-3-1-2 2-3-3 1-2z" fill="#d7dbe0"/></svg>'};
const costTxt=c=>Object.keys(c).map(r=>c[r]+(c[r]>=10&&Object.keys(c).length>1?RN[r][0]:' '+RN[r])).join(' ');
function msg(t){const m=$('msg');m.textContent=t;m.classList.add('on');clearTimeout(msg.h);msg.h=setTimeout(()=>m.classList.remove('on'),3200)}
const farmFree=(f,u)=>!G.ents.some(v=>v!==u&&v.k==='vil'&&v.cmd&&v.cmd.t==='gather'&&v.cmd.id===f.id);
const isSrc=(e,r,u)=>isShip(u)?e.k==='shoal':((e.o==='n'&&e.k!=='shoal'&&ST[e.k].res===r)||(r==='f'&&e.k==='farm'&&e.o===u.o&&e.done&&farmFree(e,u)));
function waterLen(u,x,y){const p=astar(u.x,u.y,x,y,1);if(!p)return Infinity;let L=0,px=u.x,py=u.y;for(const q of p){L+=D(px,py,q.x,q.y);px=q.x;py=q.y}return L+D(px,py,x,y)}
function bestByWater(u,cands,pt,pen){let best=null,bl=Infinity;for(const e of cands.sort((a,b)=>edist(u,a)+(pen?pen(a):0)-edist(u,b)-(pen?pen(b):0)).slice(0,5)){const [x,y]=pt(e),l=waterLen(u,x,y)+(pen?pen(e):0);if(l<bl){bl=l;best=e}}return best}
// how many of a tribe's boats are already working a fishing spot (or heading to a dock)
function claims(o,key,id,skip){let n=0;for(const e of G.ents)if(e!==skip&&e.o===o&&e.k==='fish'&&(key==='dk'?e.dk===id&&e.carry:e.cmd&&e.cmd.t==='gather'&&e.cmd.id===id))n++;return n}
const SHOAL_CAP=2;
function autoGather(u,r,max){
  if(isShip(u)){let sh=G.ents.filter(e=>e.k==='shoal'&&alive(e)&&!(u.bad&&u.bad[e.id]>G.t)&&sameWater(u,e.x,e.y));const free=sh.filter(e=>claims(u.o,'g',e.id,u)<SHOAL_CAP);if(free.length)sh=free;const n=bestByWater(u,sh,e=>[e.x,e.y],e=>claims(u.o,'g',e.id,u)*120);if(n){u.cmd={t:'gather',id:n.id,r:'f'};return true}return false}
  const n=nearest(u,e=>isSrc(e,r,u),max);if(n){u.cmd={t:'gather',id:n.id,r};return true}return false}
function dockFor(u){
  let d=u.dk&&M.get(u.dk);if(d&&alive(d)&&d.o===u.o&&d.done)return d;
  const ds=G.ents.filter(e=>e.o===u.o&&ST[e.k].wdrop&&e.done&&alive(e)&&(!isShip(u)||sameWater(u,e.x,e.y)));if(!ds.length)return null;
  d=ds.length===1?ds[0]:bestByWater(u,ds,e=>[e.x,e.y],e=>claims(u.o,'dk',e.id,u)*25);u.dk=d&&d.id;return d}

function declare(a,b){
  if(a===b||atWar(a,b)||G.dead[a]||G.dead[b])return;
  G.war[wkey(a,b)]=1;
  for(const t of [a,b])if(G.ai[t]){G.ai[t].wave=Math.min(G.ai[t].wave,G.t+25);}
  for(const t of G.tribes){if(t===a)tell(t,'You declared war on the '+TNAME[b]+' tribe!');else if(t===b)tell(t,'The '+TNAME[a]+' tribe has declared war on you!');else tell(t,'The '+TNAME[a]+' tribe declared war on the '+TNAME[b]+' tribe.')}
  ui(true);
}
/* ---------- relations, tribute and gifts ---------- */
const relOf=(a,b)=>G.rel[wkey(a,b)]??50;
function relAdd(a,b,v){G.rel[wkey(a,b)]=Math.max(0,Math.min(100,relOf(a,b)+v))}
const mood=(a,b)=>atWar(a,b)?'At war':relOf(a,b)>=70?'Friendly':relOf(a,b)>=40?'Neutral':'Hostile';
function strength(o){let s=1;for(const e of G.ents)if(e.o===o){if(e.k==='sol'||e.k==='gal')s+=1;else if(e.k==='pri')s+=.6;else if(e.k==='tower')s+=2;else if(e.k==='vil')s+=.15}return s*mult(o)}
const TRIB=50;   // every tribute, demand and gift is 50 gold
function aiAsk(a,b){const r=Math.max(.6,Math.min(2.5,strength(a)/strength(b)));return Math.max(30,Math.round((80+50*(G.age[a]||0))*r*(.8+Math.random()*.5)/10)*10)}
const pendFor=(a,b)=>G.pend.find(p=>(p.a===a&&p.b===b)||(p.a===b&&p.b===a));
function transfer(from,to,amt){amt=Math.min(amt,Math.floor(G.res[from].g));if(amt<=0)return 0;G.res[from].g-=amt;G.res[to].g+=amt;return amt}
function calmAI(a,b,s){if(G.ai[a])G.ai[a].warAt[b]=G.t+s*(1+Math.random()*.7)}
// what a computer tribe asks for: more when you sit on gold or a bigger army, with a random twist
function demandAmt(a,b){const gold=G.res[b].g||0,r=strength(b)/Math.max(1,strength(a));
  const v=(50+gold*.08+Math.max(0,r-1)*60+(G.age[b]||0)*8)*(.75+Math.random()*.55);return Math.max(50,Math.min(300,Math.round(v/10)*10))}
const rnd=(lo,hi)=>lo+Math.random()*(hi-lo);
function startWar(a,b){
  if(a===b||atWar(a,b)||G.dead[a]||G.dead[b]||pendFor(a,b))return;
  const id=G.pid++;
  if(!human(a)&&human(b)){G.pend.push({id,kind:'ask',a,b,who:b,amt:demandAmt(a,b),until:G.t+12});sfx('horn',null,null,b);return}
  if(!human(b)){
    const gold=Math.floor(G.res[b].g),weak=strength(b)<strength(a)*.9;
    const offer=(weak||Math.random()<.25)&&gold>=TRIB?TRIB:0;
    if(offer<=0){declare(a,b);return}
    if(human(a)){G.pend.push({id,kind:'offer',a,b,who:a,amt:offer,until:G.t+12});return}
    if(Math.random()<.6){transfer(b,a,offer);calmAI(a,b,240);relAdd(a,b,5);return}
    declare(a,b);return;
  }
  G.pend.push({id,kind:'plea',a,b,who:b,until:G.t+12});sfx('horn',null,null,b);
}
function resolvePend(p,choice,amt){
  const {a,b}=p;
  if(p.kind==='ask'){
    const A=G.ai[a],df=DF();if(A){A.refused=A.refused||{};A.dem=A.dem||{}}
    if(choice==='pay'&&G.res[b].g>=p.amt){transfer(b,a,p.amt);relAdd(a,b,10);calmAI(a,b,240);if(A)A.refused[b]=0;tell(b,'You paid '+p.amt+' gold. The '+TNAME[a]+' tribe keeps the peace for now.');return}
    if(choice==='pay')tell(b,"You don't have enough gold.");
    relAdd(a,b,-10);
    // refusing is a gamble: the first refusal sometimes means war, a second one in a row usually does
    const n=A?++A.refused[b]:1,chance=n>=2?df.ref2:df.ref1;
    if(Math.random()<chance)declare(a,b);
    else{tell(b,n>=2?'The '+TNAME[a]+' tribe is furious, but holds back. You got lucky.':'The '+TNAME[a]+' tribe backs down, for now. They will remember this.');calmAI(a,b,df.dem[0]*.6);if(A)A.dem[b]=G.t+rnd(df.dem[0],df.dem[1])*.5}
  }else if(p.kind==='offer'){
    if(choice==='accept'){const got=transfer(b,a,p.amt);relAdd(a,b,5);calmAI(a,b,240);tell(a,'You accepted '+got+' gold. Peace holds with the '+TNAME[b]+' tribe.');tell(b,'The '+TNAME[a]+' tribe accepted your '+got+' gold. Peace holds.');return}
    declare(a,b);
  }else if(p.kind==='plea'){
    if(choice==='offer'&&amt>0&&G.res[b].g>=amt){G.pend.push({id:G.pid++,kind:'offer',a,b,who:a,amt,until:G.t+12});tell(b,'You offered '+amt+' gold. Waiting for an answer…');return}
    declare(a,b);
  }else if(p.kind==='demand'){
    if(choice==='pay'&&G.res[b].g>=p.amt){transfer(b,a,p.amt);tell(a,'The '+TNAME[b]+' tribe paid your '+p.amt+' gold demand.');tell(b,'You paid '+p.amt+' gold.');if(atWar(a,b))makePeace(a,b);return}
    tell(a,'The '+TNAME[b]+' tribe refused your demand.');relAdd(a,b,-10);
  }
}
function answerPend(o,id,choice,amt){const p=G.pend.find(q=>q.id===id);if(!p||p.who!==o)return;G.pend=G.pend.filter(q=>q!==p);resolvePend(p,choice,amt|0)}
function pendTick(){for(const p of G.pend.slice())if(G.t>=p.until){G.pend=G.pend.filter(q=>q!==p);resolvePend(p,'timeout')}}
function makePeace(a,b){
  delete G.war[wkey(a,b)];if(G.pg){delete G.pg[wkey(a,b)];delete G.pn[wkey(a,b)]}
  for(const e of G.ents)if((e.o===a||e.o===b)&&e.cmd&&e.cmd.t==='atk'){const T=M.get(e.cmd.id);if(T&&(T.o===a||T.o===b))e.cmd=null}
  calmAI(a,b,300);calmAI(b,a,300);
  for(const t of G.tribes)if(t!==a&&t!==b)tell(t,'The '+TNAME[a]+' and '+TNAME[b]+' tribes made peace.');
  if(a===ME||b===ME)ui(true);
}
function demandTribute(a,b,amt){
  if(a===b||G.dead[b]||G.dead[a])return;
  if(human(b)){if(pendFor(a,b))return;G.pend.push({id:G.pid++,kind:'demand',a,b,who:b,amt,until:G.t+12});tell(a,'Demand sent. Waiting for the '+TNAME[b]+' tribe…');return}
  const w=atWar(a,b),pays=strength(b)<strength(a)*(w?.9:.7)&&G.res[b].g>=amt&&amt<=G.res[b].g*.7;
  if(pays){transfer(b,a,amt);relAdd(a,b,-5);tell(a,'The '+TNAME[b]+' tribe paid '+amt+' gold'+(w?' and asked for peace. The war is over.':'.'));if(w)makePeace(a,b)}
  else{tell(a,'The '+TNAME[b]+' tribe refused to pay.');relAdd(a,b,-12);const A=G.ai[b];if(A&&!w)A.warAt[a]=Math.min(A.warAt[a]??1e9,G.t+60+Math.random()*120)}
}
function sendGift(a,b){
  if(G.res[a].g<TRIB){tell(a,'A gift costs '+TRIB+' gold');return}
  const got=transfer(a,b,TRIB),k=wkey(a,b);relAdd(a,b,10);
  if(atWar(a,b)&&!human(b)){
    // during a war, gifts add up: the rival takes each one, and stops fighting once it has received enough
    G.pg=G.pg||{};G.pn=G.pn||{};
    if(!G.pn[k])G.pn[k]=Math.max(TRIB,Math.min(400,Math.round(aiAsk(b,a)/TRIB)*TRIB));
    G.pg[k]=(G.pg[k]||0)+got;
    if(G.pg[k]>=G.pn[k]){tell(a,'The '+TNAME[b]+' tribe accepted your gifts and agreed to peace.');makePeace(a,b)}
    else tell(a,'The '+TNAME[b]+' tribe took your '+got+' gold, but the war goes on. They want more.');
    return;
  }
  tell(a,'You sent '+got+' gold to the '+TNAME[b]+' tribe.');tell(b,'The '+TNAME[a]+' tribe sent you a gift of '+got+' gold.');
  const A=G.ai[b];if(A&&!atWar(a,b))A.warAt[a]=(A.warAt[a]??G.t)+60;
}
function defeat(o){
  if(G.dead[o])return;G.dead[o]=1;
  for(const e of G.ents)if(e.o===o){e.hp=0}
  for(const t of G.tribes)if(t!==o)tell(t,'The '+TNAME[o]+' tribe has been defeated!');
}

// Computer tribes act like a player tapping a phone: one order at a time from a small budget that refills
// every 3 s on Easy, 1.5 s on Normal and 0.7 s on Hard. Orders given while G._ai is set are paid from it.
const ACT={easy:3,normal:1.5,hard:.7};
function aiSpend(o){const A=G.ai[o];if(!A||human(o))return true;const dt=ACT[G.diff]||1.5;
  A.tok=Math.min(4,(A.tok??1)+Math.max(0,G.t-(A.tokT??G.t))/dt);A.tokT=G.t;if(A.tok>=1){A.tok-=1;return true}return false}
const aiPays=o=>G._ai!==o||aiSpend(o);
function train(b,quiet,k){
  k=k||(TRAIN[b.k]||[])[0];
  if(!k||!b.done||!(TRAIN[b.k]||[]).includes(k))return false;
  {const sp=trainSpecial(b,quiet,k);if(sp!==null)return sp} // studies, house upgrades, the shield
  if(k==='sat'){if((G.age[b.o]||0)<10){if(!quiet)tell(b.o,'Satellites need the Interstellar Age');return false}
    if(G.sat[b.o]||G.ents.some(s=>s.o===b.o&&s.q&&s.q.includes('sat'))){if(!quiet)tell(b.o,'You already have a satellite');return false}
    if(!canPay(b.o,SAT_COST)){if(!quiet)tell(b.o,'A satellite needs '+costTxt(SAT_COST));return false}pay(b.o,SAT_COST);b.q.push('sat');return true}
  if(k!=='age'&&ST[k].age&&(G.age[b.o]||0)<ST[k].age){if(!quiet)tell(b.o,ST[k].name+' needs the '+AGES[ST[k].age]+' Age');return false}
  if(k==='age'){const a=(G.age[b.o]||0)+1;
    if(a>MAXAGE){if(!quiet)tell(b.o,'You have reached the final age');return false}
    if(G.ents.some(s=>s.o===b.o&&s.k==='school'&&s.q.length)){if(!quiet)tell(b.o,'Your tribe is already studying');return false}
    {const miss=missingStudies(b.o,a-1);if(miss.length){if(!quiet)tell(b.o,'First finish the '+AGES[a-1]+' Age studies: '+miss.map(k=>ST[k].name).join(', '));return false}}
    const cst=ageCost(a);if(!canPay(b.o,cst)){if(!quiet)tell(b.o,'The '+AGES[a]+' Age needs '+costTxt(cst));return false}
    if(!aiPays(b.o))return false;pay(b.o,cst);b.q.push('age');return true}
  if(popOf(b.o)>=popCap(b.o)){if(!quiet)tell(b.o,popCap(b.o)>=POP?'Population limit reached':'Build more houses to make room');return false}
  if(!canPay(b.o,ST[k].cost)){if(!quiet)tell(b.o,'Need '+costTxt(ST[k].cost));return false}
  if(!aiPays(b.o))return false;
  pay(b.o,ST[k].cost);b.q.push(k);return true;
}
function validB(k,tx,ty){
  const n=ST[k].n;
  const mg=k==='fence'?0:1;if(tx<mg||ty<mg||tx+n>N-mg||ty+n>N-mg)return false;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(tile[(ty+j)*N+tx+i]>=2||decoAt(tx+i,ty+j))return false;
  if(G.relics)for(const r of G.relics){const x=r.x/TS,y=r.y/TS;if(x>tx-.6&&x<tx+n+.6&&y>ty-.6&&y<ty+n+.6)return false} // keep relics clear
  if(ST[k].coast){let w=0;for(let j=-1;j<=n;j++)for(let i=-1;i<=n;i++){if(i>=0&&i<n&&j>=0&&j<n)continue;const a=tx+i,b=ty+j;if(a>=0&&b>=0&&a<N&&b<N&&tile[b*N+a]===3)w++}if(w<2)return false}
  const x0=tx*TS-2,y0=ty*TS-2,x1=(tx+n)*TS+2,y1=(ty+n)*TS+2;
  for(const e of G.ents){
    if(isU(e)||!alive(e))continue;
    if(isB(e)){if(e.tx<tx+n&&e.tx+ST[e.k].n>tx&&e.ty<ty+n&&e.ty+ST[e.k].n>ty)return false}
    else if(e.x>x0&&e.x<x1&&e.y>y0&&e.y<y1)return false;
  }
  return true;
}
const tileFor=(k,x,y)=>{const n=ST[k].n;return[Math.round(x/TS-n/2),Math.round(y/TS-n/2)]};
// what a building costs this tribe (monuments cost more in later ages)
const bcost=(k,o)=>typeof monumentCost==='function'&&k==='monument'?monumentCost(o):ST[k].cost;
function placeB(k,o,tx,ty){if(!canPay(o,bcost(k,o))||!validB(k,tx,ty)||!aiPays(o))return null;pay(o,bcost(k,o));return addB(k,o,tx,ty,0)}
function spiralB(k,o,x,y,maxR=14){
  if(!canPay(o,bcost(k,o)))return null;
  const [cx,cy]=tileFor(k,x,y);
  for(let r=0;r<=maxR;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
    if(validB(k,cx+dx,cy+dy))return placeB(k,o,cx+dx,cy+dy);
  }
  return null;
}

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
  const st=nearFree(si,sj,si,sj,nv,o),gl=nearFree(tileOf(x1),tileOf(y1),si,sj,nv,o);
  if(!st||!gl)return null;[si,sj]=st;const gi=gl[0],gj=gl[1],goal=gj*N+gi,start=sj*N+si;
  gS.fill(1e9);came.fill(-1);shut.fill(0);
  const h=i=>{const dx=Math.abs(i%N-gi),dy=Math.abs((i/N|0)-gj);return dx+dy-.59*Math.min(dx,dy)};
  const heap=[[h(start),start]];gS[start]=0;
  const push=n=>{heap.push(n);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}};
  const pop=()=>{const top=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<heap.length&&heap[a][0]<heap[m][0])m=a;if(b<heap.length&&heap[b][0]<heap[m][0])m=b;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return top};
  let it=0,found=false;
  while(heap.length&&it++<N*N*1.2){
    const [,c]=pop();if(shut[c])continue;shut[c]=1;if(c===goal){found=true;break}
    const ci=c%N,cj=c/N|0;
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
      if(!di&&!dj)continue;const ni=ci+di,nj=cj+dj;if(!free(ni,nj,nv,o))continue;
      if(di&&dj&&(!free(ci+di,cj,nv,o)||!free(ci,cj+dj,nv,o)))continue;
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
function step(u,x,y,reach,dt){
  const d=D(u.x,u.y,x,y),nv=!!ST[u.k].ship;
  if(d<=reach+.6){u.path=null;return true}
  if(!nv&&!u._rh&&d>150){const r=routeHelp(u,x,y,d,dt);if(r!==undefined)return r}
  let tx=x,ty=y,lim=d-reach;
  u.lt=(u.lt||0)-dt;
  if(u.path||u.lt<=0){
    if(u.lt<=0){u.lt=.35;u.clear=los(u.x,u.y,x,y,nv,u.o)}
    if(!u.clear){
      if(!u.path||!u.pg||D(u.pg.x,u.pg.y,x,y)>14){{const pa=astar(u.x,u.y,x,y,nv,u.o);if(!pa&&!nv)u.noPath=G.t;u.path=pa||[]}u.pg={x,y}}
      while(u.path.length&&D(u.path[0].x,u.path[0].y,u.x,u.y)<3)u.path.shift();
      if(u.path.length){tx=u.path[0].x;ty=u.path[0].y;lim=1e9}
    }else u.path=null;
  }
  const inWood=!nv&&TG&&TG[tileOf(u.y)*N+tileOf(u.x)];
  const dx=tx-u.x,dy=ty-u.y,dd=Math.hypot(dx,dy)||1,s=Math.min(lim,spdOf(u)*(inWood?.55:1)*dt),nx=u.x+dx/dd*s,ny=u.y+dy/dd*s;
  const o2=u.o;
  if(!freeAt(u.x,u.y,nv,o2)||freeAt(nx,ny,nv,o2)){u.x=nx;u.y=ny}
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

/* ================= simulation ================= */
function update(dt){
  G.t+=dt;
  if(gridDirty)rebuildGrid();
  growLand(dt);
  if(typeof relicTick==='function')relicTick(dt);
  if(typeof techTick==='function')techTick(dt);
  tcAlarm(dt);
  bucketize();
  M=new Map(G.ents.map(e=>[e.id,e]));
  for(const e of G.ents.slice()){if(!alive(e))continue;if(isB(e))updB(e,dt);else if(isU(e))updU(e,dt)}
  const us=G.ents.filter(e=>isU(e)&&e.hp>0),bs=G.ents.filter(e=>isB(e)&&e.hp>0&&!ST[e.k].walk);
  // unit spacing via buckets
  const cell=new Map();for(const a of us){const k=(a.x>>4)*4096+(a.y>>4);let c=cell.get(k);if(!c)cell.set(k,c=[]);c.push(a)}
  for(const a of us){const ci=a.x>>4,cj=a.y>>4;
    for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){const c=cell.get((ci+di)*4096+cj+dj);if(!c)continue;
      for(const b of c){if(b.id<=a.id||(a.k==='vil'&&b.k==='vil'))continue;const sa=!!ST[a.k].ship;if(sa!==!!ST[b.k].ship||a.away||b.away||ST[a.k].air||ST[b.k].air)continue;const SP=sa?13:8;
        let dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(dx)>SP||Math.abs(dy)>SP)continue;
        if(Math.abs(dx)+Math.abs(dy)<.01){const r=Math.random()*6.28;dx=Math.cos(r)*.01;dy=Math.sin(r)*.01}
        const d=Math.hypot(dx,dy);if(d<SP){const p=(SP-d)/2;a.x-=dx/d*p;a.y-=dy/d*p;b.x+=dx/d*p;b.y+=dy/d*p}}}
  }
  for(const a of us){
    if(ST[a.k].air||a.ride)continue;
    if(ST[a.k].ship){if(tile[tileOf(a.y)*N+tileOf(a.x)]<2&&a.px!=null){a.x=a.px;a.y=a.py}a.px=a.x;a.py=a.y;continue}
    for(const b of bs){if(b.open)continue;const h=half(b)+ST[a.k].r,dx=a.x-b.x,dy=a.y-b.y;
      if(Math.abs(dx)<h&&Math.abs(dy)<h){if(h-Math.abs(dx)<h-Math.abs(dy))a.x=b.x+Math.sign(dx||1)*h;else a.y=b.y+Math.sign(dy||1)*h}}
    a.x=Math.max(3,Math.min(MW-3,a.x));a.y=Math.max(3,Math.min(MW-3,a.y));
    if(base[tileOf(a.y)*N+tileOf(a.x)]&&a.px!=null){a.x=a.px;a.y=a.py}
    a.px=a.x;a.py=a.y;
  }
  for(const e of G.ents)if(!alive(e)){if(!isR(e))sfx(isB(e)?'crash':'die',e.x,e.y);if(isU(e))emitFx({x:e.x,y:e.y,l:.6,k:'die',c:TEAM[e.o][0]});if(isB(e)){gridDirty=true;emitFx({x:e.x,y:e.y,l:1.2,k:'boom'});if(e.k==='tc')defeat(e.o)}}
  G.ents=G.ents.filter(alive);
  M=new Map(G.ents.map(e=>[e.id,e]));
  sel=sel.filter(id=>{const e=M.get(id);return e&&e.o===ME});
  pendTick();
  G._vt=(G._vt||0)+dt;if(G._vt>.35&&typeof visTick==='function'){G._vt=0;visTick()}   // what every tribe can see
  for(const t of G.tribes)if(!human(t)&&!G.dead[t]&&G.ai[t]&&G.t>=G.ai[t].next){G.ai[t].next=G.t+DF().tick;G._ai=t;try{ai(t)}finally{G._ai=null}}
  checkEnd();
}

function advance(o){
  const a=G.age[o]=(G.age[o]||0)+1;grantUpTo(o,a);
  for(const e of G.ents)if(e.o===o&&e.mhp){e.mhp=Math.round(e.mhp*1.12);e.hp=Math.min(e.mhp,e.hp*1.12);if(isB(e)&&e.done)emitFx({x:e.x,y:e.y,l:1,k:'conv',c:'#f2c641'})}
  for(const t of G.tribes)tell(t,t===o?'Your tribe has entered the '+AGES[a]+' Age! Everything is 12% stronger.':'The '+TNAME[o]+' tribe has entered the '+AGES[a]+' Age.');
  sfx('chime',null,null,o);if(o===ME)ui(true);
}
// the age a newly settled tribe starts in: one behind the most advanced living tribe
const leadAgeOf=()=>Math.max(0,...G.tribes.filter(x=>!G.dead[x]).map(x=>G.age[x]||0));
function settleTribe(t){
  const b=G.bases[t],n=ST.tc.n;let cx=Math.round(b[0]/TS-n/2),cy=Math.round(b[1]/TS-n/2),spot=null;
  for(let r=0;r<=16&&!spot;r++)for(let dy=-r;dy<=r&&!spot;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;if(validB('tc',cx+dx,cy+dy)){spot=[cx+dx,cy+dy];break}}
  if(!spot)return false;
  const a=Math.max(0,leadAgeOf()-1);
  delete G.dead[t];G.over=null;delete G.humans[t];
  G.age[t]=a;G.res[t]={f:300+100*a,w:300+80*a,g:150+60*a};if(G.tech)delete G.tech[t];grantUpTo(t,a);
  for(const u of G.tribes){delete G.war[wkey(t,u)];delete G.rel[wkey(t,u)]}
  G.pend=G.pend.filter(p=>p.a!==t&&p.b!==t);
  const tc=addB('tc',t,spot[0],spot[1],1);
  const f=frame(t);
  for(let i=0;i<5;i++){const [x,y]=L(f,36,(i-2)*10);add('vil',t,tc.x+(x-b[0])+(Math.random()-.5)*3,tc.y+(y-b[1])+(Math.random()-.5)*3)}
  for(let i=0;i<2+Math.floor(a/2);i++){const [x,y]=L(f,45,40+i*10);add('sol',t,tc.x+(x-b[0]),tc.y+(y-b[1]))}
  G.ai[t]=aiEntry(t);G.ai[t].spawned=1;
  for(const u of G.tribes)if(u!==t&&G.ai[u]&&G.ai[u].warAt)G.ai[u].warAt[t]=G.t+DF().first*(1+Math.random()*.6);
  if(G.relics&&!G.relics.some(r=>r.o===t)&&typeof placeRelicFor==='function')placeRelicFor(t);
  rebuildGrid();bucketize();M=new Map(G.ents.map(e=>[e.id,e]));
  G.ents.filter(e=>e.o===t&&e.k==='vil').forEach(v=>autoGather(v,'f'));
  for(const u of G.tribes)tell(u,'A new tribe, the '+TNAME[t]+', has settled the land. They are at peace with everyone for now.');
  return true;
}
function playOn(){
  const dead=G.tribes.filter(x=>x!==ME&&G.dead[x]);
  const t=dead[Math.floor(Math.random()*dead.length)];
  return t?settleTribe(t):false;
}
// multiplayer: the host adds a computer tribe mid-game (up to 4 living tribes).
// Uses a free colour and a random open spot far from everyone, or resettles a fallen tribe.
function addBotTribe(){
  if(G.tribes.filter(x=>!G.dead[x]).length>=4)return false;
  let t=['e1','e2','e3','p'].find(x=>!G.tribes.includes(x));
  if(t){
    G.bases[t]=pickBases([t],G.bases)[t];G.colors=G.colors||{};G.colors[t]=freeColor();applyColors();
    G.tribes.push(t);G.foes=G.tribes.length-1;
  }else{
    const dead=G.tribes.filter(x=>G.dead[x]&&!(typeof NET!=='undefined'&&NET.peers&&NET.peers.some(p=>p.tribe===x&&!p.kicked)));
    t=dead[0];if(!t)return false;
  }
  return settleTribe(t)?t:false;
}
// multiplayer: a computer takes over (or hands back) a human player's tribe
function botTakeover(t,on){
  if(!G.tribes.includes(t))return;
  if(on){delete G.humans[t];if(!G.ai[t])G.ai[t]=aiEntry(t);G.ai[t].next=G.t+1;
    for(const u of G.tribes)if(u!==t&&G.ai[u]&&G.ai[u].warAt&&G.ai[u].warAt[t]==null)G.ai[u].warAt[t]=G.t+DF().first;}
  else{G.humans[t]=1;for(const e of G.ents)if(e.o===t&&isU(e)&&e.cmd&&e.cmd.t!=='gather'&&e.cmd.t!=='build')e.cmd=null}
}
function checkEnd(){
  if(G.over)return;
  const alive2=G.tribes.filter(t=>!G.dead[t]);
  if(typeof NET!=='undefined'&&NET.role==='host'){
    if(alive2.length<=1)end(alive2[0]===ME?'win':'lose');
    else if(G.dead[ME]&&!NET.toldDead){NET.toldDead=1;msg('Your tribe has fallen. You can keep watching.')}
    return;
  }
  if(G.dead[ME])end('lose');
  else if(alive2.length===1&&alive2[0]===ME)end('win');
}
function updB(b,dt){
  if(!b.done)return;
  if(b.q.length){
    b.qt+=dt;const k=b.q[0];
    if(b.qt>=qTime(b,k)){
      b.qt=0;b.q.shift();
      if(k==='age'){advance(b.o);return}
      if(finishSpecial(b,k))return;
      if(k==='sat'){G.sat[b.o]={next:G.t};tell(b.o,'Satellite in orbit! Tap Beam to strike any target.');for(const t of G.tribes)if(t!==b.o)tell(t,'The '+TNAME[b.o]+' tribe launched a satellite.');return}
      const [x,y]=spawnPos(b,k);const u=add(k,b.o,x,y);sfx(k==='vil'||k==='fish'||k==='cog'?'pop':'horn',null,null,b.o);
      if(k==='cog')startTrade(u,b);
      else if(b.rally&&!(ST[k].ship&&b.rally.t==='gather')){u.cmd={...b.rally};if(u.k!=='vil'&&u.cmd.t==='gather')u.cmd={t:'move',x:b.rally.x,y:b.rally.y}}
      else if(k==='vil'||k==='fish')autoGather(u,'f');
    }
  }
  if(b.k==='tower'){
    const s=ST.tower;b.cd-=dt;
    if(b.cd<=0){const t=nearest(b,e=>isU(e)&&canHit(b,e),towerRng(b.o));if(t){t.hp-=towerAtk(b.o);t.hitBy=b.id;t.hitT=G.t;emitAr({x:b.x,y:b.y,tx:t.x,ty:t.y,l:.35,hi:1,ag:G.age[b.o]||0,c:TEAM[b.o][0]});b.cd=s.cd;sfx('arrow',t.x,t.y);if(isShip(t)&&t.k!=='gal'){}}}
  }
}

function tradeCmd(dock){
  if(!mouths.length||!dock)return null;
  const ok=mouths.filter(m=>sameWater(dock,m.x,m.y));if(!ok.length)return null;   // only sail to an edge of the same water
  const m=ok.reduce((a,b)=>D(a.x,a.y,dock.x,dock.y)>D(b.x,b.y,dock.x,dock.y)?a:b);
  return{t:'trade',dock:dock.id,mx:m.x,my:m.y,ph:'out'};
}
function startTrade(u,dock){const c=tradeCmd(dock);if(c)u.cmd=c}
function flee(u,g){
  if(!u.cmd||u.cmd.t!=='flee'){const d=D(u.x,u.y,g.x,g.y)||1;u.cmd={t:'flee',x:u.x+(u.x-g.x)/d*50,y:u.y+(u.y-g.y)/d*50,back:u.cmd&&u.cmd.t!=='atk'?u.cmd:null}}
}
function spotted(u,T){
  const X=T.o;if(X==='n'||atWar(u.o,X))return;
  if(u.wanted&&u.wanted[X]>G.t)return;
  const seen=T.k==='sol'||nearest(u,e=>e.o===X&&(e.k==='sol'||e.k==='tc'),80);
  if(!seen)return;
  u.wanted={...(u.wanted||{}),[X]:G.t+45};
  tell(X,'A '+TNAME[u.o]+' priest was caught converting your people. Your soldiers will drive it off.');
  tell(u.o,'Your priest was spotted by the '+TNAME[X]+' tribe! Their soldiers may attack it.');
  if(G.ai[X]){const a=G.ai[X];a.grief[u.o]=(a.grief[u.o]||0)+1;
    if(a.grief[u.o]>=3)startWar(X,u.o);else a.warAt[u.o]=Math.min(a.warAt[u.o]??1e9,G.t+90+Math.random()*60);}
}

function updU(u,dt){
  if(u.ride){rideTick(u);return}
  if(u.landT){if(G.t<u.landT)return;u.landT=0;u.away=0} // still floating down by parachute
  // villagers, soldiers and priests heal once the tribe has a hospital: after 6 s without taking damage,
  // about a minute to full (twice as fast near a hospital, twice again with Medicine)
  if((u.k==='vil'||u.k==='sol'||u.k==='pri')&&u.mhp){
    if(u.lhp!=null&&u.hp<u.lhp-.01)u.hurtT=G.t;
    if(u.hp<u.mhp&&u.hp>0&&G.t-(u.hurtT||-99)>6){const hr=healRate(u);if(hr)u.hp=Math.min(u.mhp,u.hp+u.mhp*hr*dt)}
    u.lhp=u.hp;
  }
  if(ST[u.k].air){updAir(u,dt);return}
  const s=ST[u.k];u.mv=0;u.work=0;u.cd=Math.max(0,u.cd-dt);u.swing=Math.max(0,(u.swing||0)-dt);
  if(u.k==='pri'){u.faith=Math.max(0,u.faith-dt);if(u.hitBy&&typeof zapCheck==='function')zapCheck(u)}
  if(G.t-(u.skt||0)>1.2){
    if(u.cmd&&u.wasMv&&D(u.x,u.y,u.skx,u.sky)<3){u.path=null;u.pg=null;u.lt=0;u.stuck=(u.stuck||0)+1;
      const nv=!!s.ship;
      if(u.stuck>2){for(let k=0;k<6;k++){const a=Math.random()*6.28,nx=u.x+Math.cos(a)*6,ny=u.y+Math.sin(a)*6;if(freeAt(nx,ny,nv,u.o)){u.x=nx;u.y=ny;break}}}
      if(nv&&u.stuck>4&&u.cmd&&u.cmd.t==='gather'){const T=M.get(u.cmd.id);if(T&&T.k==='shoal'){u.bad={...(u.bad||{}),[T.id]:G.t+60}}u.dk=null;u.stuck=0;if(!u.carry)autoGather(u,'f')}}
    else u.stuck=0;
    if(u.k==='fish'&&!u.cmd&&Math.random()<.5)autoGather(u,'f');   // idle fishing boats go back to fishing by themselves
    u.skt=G.t;u.skx=u.x;u.sky=u.y;u.wasMv=0;
  }
  let c=u.cmd;
  if((!c||c.t==='amove')&&s.sight){
    u.scan=(u.scan||0)-dt;
    if(u.scan<=0){
      u.scan=.3;let t=null;
      if(u.k==='sol'){const g=nearest(u,e=>e.k==='gal'&&canHit(e,u),62);if(g){flee(u,g);c=u.cmd;t=null}else t=nearest(u,e=>(isU(e)&&!isShip(e)||isB(e))&&canHit(u,e),s.sight)}
      else if(u.k==='gal')t=nearest(u,e=>(isU(e)||isB(e))&&canHit(u,e),s.sight);
      else if(u.k==='pri'&&u.faith<=0){
        t=nearest(u,e=>isU(e)&&canHit(u,e),s.sight);
        if(!t&&!human(u.o)&&DF().covert)t=nearest(u,e=>isU(e)&&e.o!==u.o&&e.o!=='n'&&G.ents.some(b=>b.o===u.o&&isB(b)&&D(b.x,b.y,e.x,e.y)<DF().def),s.sight);
      }
      if(t){u.cmd={t:u.k==='pri'?'conv':'atk',id:t.id,back:c&&c.t!=='flee'?c:null};c=u.cmd}
    }
  }
  if(c&&u.k==='sol'&&u.noPath&&G.t-u.noPath<1.5&&(c.t==='atk'||c.t==='amove'||c.t==='move')){
    const fz=nearest(u,e=>e.k==='fence'&&canHit(u,e),90);if(fz&&(!M.get(c.id)||M.get(c.id).k!=='fence')){u.noPath=0;u.cmd={t:'atk',id:fz.id,back:c};c=u.cmd}}
  if(!c)return;
  const T=c.id!=null?M.get(c.id):null;
  const done=()=>{u.cmd=c.back||null;u.conv=0};
  switch(c.t){
    case 'move':if(step(u,c.x,c.y,2,dt))u.cmd=null;break;
    case 'amove':if(step(u,c.x,c.y,10,dt))u.cmd=null;break;
    case 'flee':if(step(u,c.x,c.y,4,dt)||u.stuck>1){u.cmd=c.back||null}break;
    case 'trade':trade(u,c,dt);break;
    case 'atk':{
      if(!T||!alive(T)||!canHit(u,T)||(isShip(T)&&!isShip(u)&&u.k!=='gal')||(isShip(u)&&u.stuck>3)){done();break}
      if(u.k==='sol'&&isB(T)){u.scan=(u.scan||0)-dt;if(u.scan<=0){u.scan=.4;const n=nearest(u,e=>isU(e)&&canHit(u,e),25);if(n){u.cmd={t:'atk',id:n.id,back:c.back};break}}}
      if(stepTo(u,T,s.r+s.rng+1,dt)){
        u.face=(T.x-T.y)<(u.x-u.y)?-1:1;
        if(u.cd<=0){
          const dm=atkOf(u)*(u.k==='sol'&&isB(T)&&has(u.o,'siege')?1.5:1);T.hp-=T.k==='fence'?dm*(u.k==='gal'?.5:.25):u.k==='gal'&&isB(T)?dm*1.6:dm;T.hitBy=u.id;T.hitT=G.t;u.cd=s.cd;u.swing=.2;
          sfx(u.k==='gal'?'fire':'clash',T.x,T.y);
          if(u.k==='gal'){emitAr({x:u.x,y:u.y,tx:T.x,ty:T.y,l:.45,L:.45,fire:1,sh:1,ag:G.age[u.o]||0,c:TEAM[u.o][0]});if(isU(T)&&!isShip(T))flee(T,u)}
          if(isU(T)&&canHit(T,u)){
            if(T.k==='sol'&&(!T.cmd||T.cmd.t==='amove'||T.cmd.t==='move'&&!human(T.o)))T.cmd={t:'atk',id:u.id,back:T.cmd};
            if(T.k==='pri'&&T.faith<=0&&(!T.cmd||T.cmd.t==='amove'))T.cmd={t:'conv',id:u.id,back:T.cmd};
          }
        }
      }
      break;}
    case 'conv':{
      if(!T||!alive(T)||T.away||T.o===u.o||T.o==='n'||!isU(T)||u.faith>0){done();break}
      if(step(u,T.x,T.y,priRng(u.o),dt)){
        u.face=(T.x-T.y)<(u.x-u.y)?-1:1;
        if(u.conv===0)chant(u);
        u.conv+=dt;
        if(!T.cv||T.cv.o!==u.o||G.t-T.cv.t>.6)T.cv={o:u.o,p:0,t:G.t};
        T.cv.p+=dt*(G.magic&&G.magic[u.o]?2:1)*convMul(u.o)/(T.k==='vil'&&has(T.o,'quarantine')?1.25:1);T.cv.t=G.t;   // every priest chanting at the same target adds to one shared total
        u.spot=(u.spot||0)-dt;if(u.spot<=0){u.spot=.5;spotted(u,T)}
        if(T.cv.p>=4){
          const was=T.o;T.o=u.o;T.cmd=null;T.carry=null;T.wanted=null;T.cv=null;if(T.k==='pri')T.conv=0;if(has(u.o,'art')){T.hp=T.mhp;T.art=1}
          for(const q of G.ents)if(q!==u&&q.k==='pri'&&q.o===u.o&&q.cmd&&q.cmd.t==='conv'&&q.cmd.id===T.id){q.faith=restTime(u.o);q.conv=0;q.cmd=q.cmd.back||null}
          u.faith=restTime(u.o);u.conv=0;
          emitFx({x:T.x,y:T.y,l:1,k:'conv',c:TEAM[u.o][0]});
          tell(u.o,'Converted a '+TNAME[was]+' '+ST[T.k].name.toLowerCase()+'!');tell(was,'One of your units was converted by the '+TNAME[u.o]+' tribe!');
          done();
        }
      }else u.conv=0;
      break;}
    case 'gather':gather(u,c,T,dt);break;
    case 'repair':{
      if(!T||!alive(T)||T.o!==u.o||!T.done){u.cmd=null;break}
      if(c.help&&T.hp>=T.mhp*.97&&G.t-(T.hitT||-99)>8){helpBack(u);break}
      if(T.hp>=T.mhp){if(c.help){helpBack(u);break}if(!c.told){c.told=1;tell(T.o,ST[T.k].name+' repaired')}afterBuild(u,T);break}
      if(stepTo(u,T,s.r+3,dt)){
        u.work=1;const add=Math.min(T.mhp-T.hp,T.mhp/40*dt);
        u.rw=(u.rw||0)+add/6;
        if(u.rw>=1){if(G.res[u.o].w<1){tell(u.o,'Need wood to keep repairing');if(c.help)helpBack(u);else u.cmd=null;break}G.res[u.o].w-=1;u.rw-=1}
        T.hp+=add;if(Math.random()<dt*2)sfx('hammer',T.x,T.y);
      }
      break;}
    case 'build':{
      if(!T||!alive(T)||T.o!==u.o||(T.k==='monument')!==(u.k==='pri')){u.cmd=null;break} // only priests build monuments, and only monuments
      if(T.done){afterBuild(u,T);break}
      if(stepTo(u,T,s.r+3,dt)){
        const bs=ST[T.k];u.work=1;
        T.bp+=dt;T.hp=Math.min(T.mhp,T.hp+T.mhp*.9*dt/bs.bt);if(Math.random()<dt*2)sfx('hammer',T.x,T.y);
        if(T.bp>=bs.bt){T.done=1;tell(T.o,bs.name+' finished');sfx('chime',null,null,T.o);if(T.o===ME)ui(true);afterBuild(u,T)}
      }
      break;}
  }
}
/* ---------- Town Center alarm ----------
   When a Town Center is attacked, villagers are called home to repair it, closest first.
   The call grows as its health falls: 5%, 10%, 20%, 50%, 75% and finally 100% of villagers.
   Once it is back above 97% and no longer under attack, everyone returns to what they were doing. */
const TC_ALARM=[[.95,.05],[.85,.10],[.70,.20],[.55,.50],[.40,.75],[.25,1]];
function helpBack(u){
  const b=u.cmd&&u.cmd.back;u.cmd=null;
  if(b){const T=b.id!=null?M.get(b.id):null;if(b.id==null||(T&&alive(T)))u.cmd=b;else if(b.t==='gather'&&b.r)autoGather(u,b.r)}
}
function tcAlarm(dt){
  G.alarmT=(G.alarmT||0)-dt;if(G.alarmT>0)return;G.alarmT=.5;
  for(const tc of G.ents){
    if(tc.k!=='tc'||!tc.done||!alive(tc)||tc.o==='n'||G.dead[tc.o])continue;
    const f=tc.hp/tc.mhp,attacked=G.t-(tc.hitT||-99)<8;
    const helpers=G.ents.filter(v=>v.k==='vil'&&v.o===tc.o&&v.cmd&&v.cmd.t==='repair'&&v.cmd.help&&v.cmd.id===tc.id);
    if(f>=.97){const was=tc.alarm;tc.alarm=0;if(!attacked&&helpers.length){helpers.forEach(helpBack);if(was)tell(tc.o,'The Town Center is safe. Villagers are going back to work.')}continue}
    if(!attacked)continue;
    let st=0;TC_ALARM.forEach(([thr],i)=>{if(f<thr)st=i+1});
    if(st<=(tc.alarm||0))continue;
    tc.alarm=st;
    const vils=G.ents.filter(v=>v.k==='vil'&&v.o===tc.o&&alive(v)&&!v.away&&!v.ride);
    const want=Math.max(1,Math.ceil(vils.length*TC_ALARM[st-1][1]))-helpers.length;
    const pool=vils.filter(v=>!(v.cmd&&v.cmd.t==='repair'&&v.cmd.id===tc.id)).sort((a,b)=>D(a.x,a.y,tc.x,tc.y)-D(b.x,b.y,tc.x,tc.y));
    let n=0;for(const v of pool.slice(0,Math.max(0,want))){v.cmd={t:'repair',id:tc.id,help:1,back:v.cmd&&!v.cmd.help?v.cmd:(v.cmd&&v.cmd.back)||null};v.path=null;n++}
    if(n)tell(tc.o,'Your Town Center is under attack! '+Math.round(TC_ALARM[st-1][1]*100)+'% of villagers are rushing back to repair it.');
  }
}
function afterBuild(u,T){
  u.cmd=null;if(u.k==='pri')return;
  const other=G.ents.find(b=>b.o===u.o&&isB(b)&&!b.done&&b!==T&&D(b.x,b.y,u.x,u.y)<60);
  if(other){u.cmd={t:'build',id:other.id};return}
  if(T.k==='farm'&&farmFree(T,u)){u.cmd={t:'gather',id:T.id,r:'f'};return}
  if(T.k==='store'){const n=nearest(u,e=>e.o==='n'&&(e.k==='tree'||e.k==='gold'||e.k==='bush'),80);if(n){u.cmd={t:'gather',id:n.id,r:ST[n.k].res};return}}
  autoGather(u,'w');
}

function gather(u,c,T,dt){
  const s=ST[u.k];
  const valid=T&&alive(T)&&(isR(T)||T.k==='farm'&&T.o===u.o&&T.done);
  if(u.carry&&(u.carry.n>=carryCap(u)||!valid)){
    const sh=!!ST[u.k].ship,drop=sh?dockFor(u):nearest(u,e=>e.o===u.o&&ST[e.k].drop&&e.done);
    if(!drop){u.cmd=null;return}
    // boats unload from anywhere close to the dock, so a crowd at the dock doesn't jam
    if(stepTo(u,drop,sh?22:s.r+2,dt)||(sh&&edist(u,drop)<45&&u.stuck>.6)){G.res[u.o][u.carry.r]+=u.carry.n;u.carry=null;u.dk=null;
      if(sh&&T&&T.k==='shoal'&&claims(u.o,'g',T.id,u)>=SHOAL_CAP)autoGather(u,'f')}   // spot got crowded: pick another
    return;
  }
  if(!valid){if(!autoGather(u,c.r,ST[u.k].ship?1e9:140))u.cmd=null;return}
  const r=ST[T.k].res;
  if(u.carry&&u.carry.r!==r)u.carry=null;
  if(stepTo(u,T,s.r+(ST[u.k].ship?4:1),dt)){
    u.work=1;if(!isB(T))u.face=(T.x-T.y)<(u.x-u.y)?-1:1;u.gt=(u.gt||0)+dt;
    const rate=(T.k==='farm'?1.05:T.k==='shoal'?.7:.8)/gatherMul(u.o,T.k);   // the same for every tribe: no hidden bonus
    if(u.gt>=rate){u.gt=0;sfx(T.k==='tree'?'chop':T.k==='gold'?'mine':T.k==='shoal'?'splash':'click',T.x,T.y);if(isR(T))T.amt--;u.carry=u.carry||{r,n:0};u.carry.n++}
  }
}

function trade(u,c,dt){
  const dock=M.get(c.dock);
  if(!dock||!alive(dock)||dock.o!==u.o){const d=nearest(u,e=>e.o===u.o&&e.k==='dock'&&e.done);if(d){c.dock=d.id}else{u.cmd=null;u.away=0;return}}
  if(c.ph==='out'){if(step(u,c.mx,c.my,12,dt)){c.ph='away';c.wait=6;u.away=1;c.gold=Math.round(15+D(c.mx,c.my,dock.x,dock.y)/9)}}
  else if(c.ph==='away'){c.wait-=dt;if(c.wait<=0){u.away=0;c.ph='back';u.carry={r:'g',n:c.gold}}}
  else if(stepTo(u,M.get(c.dock),14,dt)){G.res[u.o].g+=c.gold||0;u.carry=null;tell(u.o,'Trade cog returned with '+(c.gold||0)+' gold');c.ph='out'}
}
/* ================= computer opponents ================= */
// no enemy found yet: send one soldier to look around unexplored land, far from home first
function aiScout(o,A,army,tc){
  let s=army.find(a=>a.id===A.scout&&alive(a));if(!s){s=army.find(a=>a.k==='sol');if(!s)return;A.scout=s.id}
  if(s.cmd&&s.cmd.t==='amove'&&D(s.x,s.y,s.cmd.x,s.cmd.y)>40)return;
  const ex=EXP&&EXP[o];let best=null,bd=-1;
  for(let k=0;k<40;k++){const x=60+Math.random()*(MW-120),y=60+Math.random()*(MW-120);if(tile[tileOf(y)*N+tileOf(x)]>=2||(ex&&ex[tileOf(y)*N+tileOf(x)]))continue;const d=D(x,y,tc.x,tc.y)-Math.random()*300;if(d>bd){bd=d;best=[x,y]}}
  if(best)s.cmd={t:'amove',x:best[0],y:best[1]};
}
function ai(o){
  const A=G.ai[o],R=G.res[o],df=DF(),mine=G.ents.filter(e=>e.o===o);
  const tc=mine.find(e=>e.k==='tc');if(!tc)return;
  // tribute demands on players at peace, at a random time within the difficulty's window
  A.dem=A.dem||{};
  for(const h of tribes()){if(!human(h)||atWar(o,h)||pendFor(o,h))continue;
    if(A.dem[h]==null){A.dem[h]=G.t+df.first*.5+rnd(0,df.dem[1]);continue}
    if(G.t>=A.dem[h]){A.dem[h]=G.t+rnd(df.dem[0],df.dem[1]);G.pend.push({id:G.pid++,kind:'ask',a:o,b:h,who:h,amt:demandAmt(o,h),until:G.t+12});sfx('horn',null,null,h)}
    // a player whose army grows far bigger than ours may find rivals ganging up on them
    if(G.t>(A.gangT||0)){A.gangT=G.t+rnd(30,60);if(strength(h)>strength(o)*1.8&&Math.random()<df.gang&&(A.warAt[h]??1e9)>G.t+90){A.warAt[h]=G.t+rnd(20,80)}}
  }
  for(const t of tribes())if(t!==o&&!atWar(o,t)&&G.t>=(A.warAt[t]??1e9))startWar(o,t);
  const vils=mine.filter(e=>e.k==='vil'),army=mine.filter(e=>e.k==='sol'||e.k==='pri');
  const has=k=>mine.filter(e=>e.k===k);
  const bar=has('barracks')[0],tem=has('temple')[0],stores=has('store'),farms=has('farm');
  const drops=mine.filter(e=>ST[e.k].drop);
  if(vils.length<df.vil&&!tc.q.length)train(tc,1);
  const cnt={f:0,w:0,g:0};vils.forEach(v=>{if(v.cmd&&v.cmd.t==='gather')cnt[v.cmd.r]++});
  const want={f:7,w:6,g:4+Math.min(4,(G.age[o]||0))};
  for(const v of vils)if(!v.cmd&&Math.random()<df.busy){
    if(!aiSpend(o))break;
    const order=Object.keys(want).sort((a,b)=>cnt[a]/want[a]-cnt[b]/want[b]);
    for(const r of order)if(autoGather(v,r)){cnt[r]++;break}
  }
  const assign=(b,n)=>vils.filter(v=>!v.cmd||v.cmd.t==='gather').sort((a,c)=>D(a.x,a.y,b.x,b.y)-D(c.x,c.y,b.x,b.y)).slice(0,n).forEach(v=>v.cmd={t:'build',id:b.id});
  const f=frame(o),toC=(a,bb=0)=>L(f,a,bb);
  let b=null;
  if(stores.length<1&&G.t>20&&R.w>=80){const t=nearest(tc,e=>e.k==='tree',400);if(t){b=spiralB('store',o,t.x+(tc.x-t.x)*.2,t.y+(tc.y-t.y)*.2);if(b)assign(b,1)}}
  else if(stores.length<2&&G.t>140&&R.w>=80){const g=nearest(tc,e=>e.k==='gold'&&!drops.some(d=>edist(e,d)<45),400);if(g){b=spiralB('store',o,g.x+(tc.x-g.x)*.25,g.y+(tc.y-g.y)*.25);if(b)assign(b,1)}}
  if(!b&&!bar&&R.w>=120&&G.t>50){const p=toC(80,-45);b=spiralB('barracks',o,p[0],p[1]);if(b)assign(b,2)}
  if(!b&&bar&&bar.done&&!tem&&R.w>=150&&G.t>df.temple){const p=toC(80,45);b=spiralB('temple',o,p[0],p[1]);if(b)assign(b,2)}
  const sch=has('school')[0];
  if(!b&&!sch&&bar&&G.t>180&&R.w>=160){const p=toC(30,-90);b=spiralB('school',o,p[0],p[1]);if(b)assign(b,2)}
  const capAge=A.spawned?Math.max(...G.tribes.filter(human).map(t=>G.age[t]||0))-1:99;
  b=aiTech(o,A,R,df,b,toC,assign,has);
  if(sch&&sch.done&&!sch.q.length&&!missingStudies(o,G.age[o]||0).length&&(G.age[o]||0)<Math.min(df.maxAge,capAge)&&G.t>(A.lastAge||0)+df.ageGap){const cst=ageCost((G.age[o]||0)+1);A.saving=!(R.f>=cst.f&&R.g>=cst.g);if(!A.saving&&train(sch,1,'age')){A.lastAge=G.t;A.saving=false}}else A.saving=false;
  const towers=has('tower').length,warAny=tribes().some(t=>t!==o&&atWar(o,t));
  b=aiAir(o,A,R,df,b,toC,assign,has,warAny);
  if(!b&&bar&&towers<df.towers&&(warAny||G.t>240)&&R.w>=130&&R.g>=25){const p=toC(55,towers%2?-55:55);b=spiralB('tower',o,p[0],p[1]);if(b)assign(b,1)}
  const bushes=G.ents.filter(e=>e.k==='bush'&&drops.some(d=>edist(e,d)<160)).length;
  if(!b&&bushes<3&&farms.length<9&&R.w>=60){const p=toC(-25,10);b=spiralB('farm',o,p[0],p[1]);if(b)assign(b,1)}
  for(const x of mine)if(isB(x)&&!x.done&&!vils.some(v=>v.cmd&&v.cmd.t==='build'&&v.cmd.id===x.id))assign(x,1);
  if(G.sea&&SEA){
    const docks=has('dock'),dock=docks.find(d=>d.done),cnt2=k=>mine.filter(e=>e.k===k).length;
    if(!docks.length&&!b&&G.t>150&&R.w>=100&&COAST.length){let best=COAST[0],bd=1e9;for(const id of COAST){const d=D((id%N+.5)*TS,(Math.floor(id/N)+.5)*TS,tc.x,tc.y);if(d<bd){bd=d;best=id}}b=spiralB('dock',o,(best%N+.5)*TS,(Math.floor(best/N)+.5)*TS,10);if(b)assign(b,1)}
    if(dock&&!dock.q.length){
      const warNow=tribes().some(t=>t!==o&&atWar(o,t));
      if(cnt2('fish')<df.fish&&R.w>=60)train(dock,1,'fish');
      else if(warNow&&cnt2('gal')<df.gals&&R.w>=120&&R.g>=40)train(dock,1,'gal');
      else if(G.t>300&&cnt2('cog')<df.cogs&&R.w>=100)train(dock,1,'cog');
    }
    for(const sh of mine){
      if(sh.k==='fish'&&!sh.cmd&&aiSpend(o))autoGather(sh,'f');
      if(sh.k==='cog'&&!sh.cmd&&aiSpend(o))startTrade(sh,dock);
      if(sh.k==='gal'&&!sh.cmd&&aiSpend(o)){const t=nearest(sh,e=>(isShip(e)||e.k==='dock')&&canHit(sh,e)&&sameWater(sh,e.x,e.y),600);if(t)sh.cmd={t:'atk',id:t.id}}
    }
  }
  if(R.w>=30&&aiSpend(o))for(const x of mine)if(isB(x)&&x.done&&x.hp<x.mhp*.75&&!vils.some(v=>v.cmd&&v.cmd.t==='repair'&&v.cmd.id===x.id)&&!G.ents.some(e=>isU(e)&&canHit(e,x)&&D(e.x,e.y,x.x,x.y)<90)){const v=vils.filter(v=>!v.cmd||v.cmd.t==='gather').sort((a,b)=>D(a.x,a.y,x.x,x.y)-D(b.x,b.y,x.x,x.y))[0];if(v)v.cmd={t:'repair',id:x.id};break}
  const cap=df.c0+Math.floor(G.t/df.cs);
  if(bar&&bar.done&&!bar.q.length&&army.length<cap&&R.f>=110&&R.g>=20&&(!A.saving||warAny||army.length<4))train(bar,1);
  if(tem&&tem.done&&!tem.q.length&&army.filter(a=>a.k==='pri').length<df.pri&&(!A.saving||warAny))train(tem,1);
  const threat=G.ents.find(e=>isU(e)&&e.o!==o&&e.o!=='n'&&(atWar(o,e.o)||(e.wanted&&e.wanted[o]>G.t))&&mine.some(m=>isB(m)&&D(e.x,e.y,m.x,m.y)<df.def));
  const foes=tribes().filter(t=>t!==o&&atWar(o,t));
  if(threat){if(army.some(a=>!a.cmd||a.cmd.t==='move')&&aiSpend(o))army.forEach(a=>{if(!a.cmd||a.cmd.t==='amove'||a.cmd.t==='move')a.cmd={t:'amove',x:threat.x,y:threat.y}})}
  else if(foes.length&&G.t>=A.wave&&army.length>=df.minW&&aiSpend(o)){
    A.wave=G.t+df.gap;
    // only attack what the tribe has found: explored enemy buildings, Town Centers first
    const seen=G.ents.filter(e=>isB(e)&&foes.includes(e.o)&&e.k!=='fence'&&expTo(o,e)).sort((a,c)=>(a.k==='tc'?0:1)-(c.k==='tc'?0:1)||D(a.x,a.y,tc.x,tc.y)-D(c.x,c.y,tc.x,tc.y));
    const tgt=seen[0];
    if(!tgt){A.wave=G.t+20;aiScout(o,A,army,tc)}
    if(tgt){const v=frame(tgt.o).v;army.forEach(a=>a.cmd={t:'amove',x:tgt.x+v[0]*30+(Math.random()-.5)*30,y:tgt.y+v[1]*30+(Math.random()-.5)*30});
      tell(tgt.o,'A '+TNAME[o]+' army is marching on you!')}
  }else if(army.some(a=>!a.cmd&&D(a.x,a.y,tc.x,tc.y)>140)&&aiSpend(o))army.forEach(a=>{if(!a.cmd&&D(a.x,a.y,tc.x,tc.y)>140){const p=toC(90);a.cmd={t:'move',x:p[0]+(Math.random()-.5)*40,y:p[1]+(Math.random()-.5)*40}}});
}

