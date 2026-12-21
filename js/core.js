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
  fish:{hp:60,spd:26,cost:{w:60},t:8,r:6,ship:1,name:'Fishing boat'},
  cog:{hp:80,spd:24,cost:{w:100},t:12,r:7,ship:1,name:'Trade cog'},
  gal:{hp:120,spd:25,atk:6,rng:55,cd:1.6,sight:85,cost:{w:120,g:40},t:14,r:7,ship:1,name:'Fire galley'},
  shoal:{r:6,amt:1e9,res:'f',name:'Fish'},
  tree:{r:4,amt:100,res:'w',name:'Tree'},
  bush:{r:4,amt:150,res:'f',name:'Berry bush'},
  gold:{r:6,amt:400,res:'g',name:'Gold mine'}
};
const TRAIN={tc:['vil'],barracks:['sol'],temple:['pri'],dock:['fish','cog','gal'],school:['age']};
const MAXAGE=10;
const ageCost=a=>({f:Math.round(250*Math.pow(1.35,a-1)/10)*10,g:Math.round(120*Math.pow(1.35,a-1)/10)*10});
const ageTime=a=>20+6*a;
const mult=o=>Math.pow(1.12,(G.age&&G.age[o])||0);
const qTime=(b,k)=>k==='age'?ageTime(((G.age&&G.age[b.o])||0)+1):ST[k].t;
const TEAM={p:['#3a7be0','#2a5db0','#1d4386'],e1:['#d8453a','#ad3027','#7f1f19'],e2:['#9a5ad6','#7a40b2','#56297f'],e3:['#e8862a','#c06a18','#8a4a0e']};
const TNAME={p:'Blue',e1:'Red',e2:'Purple',e3:'Orange'};
const MMC={p:'#6fa8ff',e1:'#ff6a5c',e2:'#c99bff',e3:'#ffb15c'};
const RESC={f:'#d9473b',w:'#8b5a2b',g:'#e8b53a'};
const RN={f:'food',w:'wood',g:'gold'};
const SIZES={small:64,medium:96,large:128};
const DIFF={
  easy:{ageGap:420,maxAge:6,towers:1,fish:2,cogs:1,gals:1,tick:3,vil:12,c0:2,cs:120,first:720,gap:180,minW:4,def:100,busy:.5,gm:.8,pri:1,temple:300,covert:0},
  normal:{ageGap:300,maxAge:8,towers:2,fish:3,cogs:2,gals:2,tick:2,vil:15,c0:3,cs:65,first:540,gap:140,minW:5,def:130,busy:.75,gm:.9,pri:2,temple:220,covert:1},
  hard:{ageGap:210,maxAge:10,towers:3,fish:4,cogs:2,gals:4,tick:1,vil:18,c0:3,cs:45,first:420,gap:110,minW:6,def:150,busy:1,gm:1,pri:3,temple:160,covert:1}};
const DF=()=>DIFF[G.diff]||DIFF.easy;
const OPT={diff:'easy',size:'medium',foes:1};
try{const o=JSON.parse(localStorage.getItem('bog-opt')||'{}');Object.assign(OPT,o)}catch(e){}

const cv=document.getElementById('cv'),mm=document.getElementById('mm'),mctx=mm.getContext('2d');
const $=id=>document.getElementById(id);
let ctx=cv.getContext('2d');
let ME='p',G,M=new Map(),sel=[],placing=null,ghost=null,running=false,cw=1,ch=1,dpr=1,fx=[],arrows=[],pings=[],actx=null,lastChant=-9;
let cam={x:0,y:0,z:1.1},terr=null,mini=null,tile=null,base=null,blk=null,gridDirty=true,TSC=1.5;
let FG=null,gS,came,shut,BK=null,BW=0,mouths=[],SEA=null;const CH=60;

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
const canHit=(a,b)=>b.o!=='n'&&b.o!==a.o&&!G.dead[b.o]&&!b.away&&(atWar(a.o,b.o)||(b.wanted&&b.wanted[a.o]>G.t));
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
  const c=(N-1)/2;
  if(G.foes<2){const t=i-j;return[[(i+j-(N-1)-(3.5*Math.sin(t*.11)+1.5*Math.sin(t*.27)))/1.414,t/1.414,.375*N]]}
  return[[i-c-(2.5*Math.sin(j*.16)+Math.sin(j*.37)),j-c,.27*N],[j-c-(2.5*Math.sin(i*.16+1)+Math.sin(i*.37+2)),i-c,.27*N]];
}
const nearFord=(al,fs,w)=>Math.abs(al)<w||Math.abs(Math.abs(al)-fs)<w;
function seaD(i,j){if(!G.sea)return 99;const c=(N-1)/2,a=Math.atan2(j-c,i-c),r=.16*N+1.2*Math.sin(a*5+1)+.8*Math.sin(a*3);return Math.hypot(i-c,j-c)-r}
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
  mouths=[];const seen=new Set();
  for(let k=0;k<N;k++)for(const [i,j,di,dj] of [[k,0,0,1],[k,N-1,0,-1],[0,k,1,0],[N-1,k,-1,0]]){
    const id=j*N+i;if(tile[id]!==3||seen.has(id))continue;
    let sx=0,sy=0,n=0;for(let q=-4;q<=4;q++){const ii=di?i:i+q,jj=dj?j:j+q;if(ii<0||jj<0||ii>=N||jj>=N)continue;const t=jj*N+ii;if(tile[t]===3){seen.add(t);sx+=ii;sy+=jj;n++}}
    mouths.push({x:(sx/n+.5+di*1.5)*TS,y:(sy/n+.5+dj*1.5)*TS});
  }
  if(G.sea){const c=(N-1)/2;SEA={x:(c+.5)*TS,y:(c+.5)*TS,r:.16*N*TS}}else SEA=null;
}
const tileOf=v=>Math.floor(v/TS);
function free(i,j,nv,o){if(i<0||j<0||i>=N||j>=N)return false;const id=j*N+i;if(nv)return tile[id]>=2;if(blk[id])return false;const f=FG&&FG[id];return !f||(o&&f===TIX[o])}
function freeAt(x,y,nv,o){return free(tileOf(x),tileOf(y),nv,o)}
function rebuildGrid(){
  blk=base.slice();FG=new Uint8Array(N*N);
  for(const e of G.ents)if(isB(e)&&!ST[e.k].walk&&e.hp>0){if(e.k==='fence'){FG[e.ty*N+e.tx]=TIX[e.o];continue}const n=ST[e.k].n;for(let j=0;j<n;j++)for(let i=0;i<n;i++)blk[(e.ty+j)*N+e.tx+i]=1}
  gridDirty=false;
}

/* ================= entities ================= */
function add(k,o,x,y,ex){
  const s=ST[k];
  const hp0=s.hp&&o!=='n'?Math.round(s.hp*mult(o)):(s.hp||0);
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
  const o=150,C={bottom:[MW-o,MW-o],top:[o,o],left:[o,MW-o],right:[MW-o,o]};
  const spots=[['top'],['left','right'],['top','left','right']][foes-1];
  G={t:0,nid:1,seed,N,foes,sea:OPT.size!=='small',diff:OPT.diff,ents:[],tribes:ids,bases:{p:C.bottom},res:{},war:{},dead:{},ai:{},over:null};
  ids.forEach((t,i)=>{if(i)G.bases[t]=C[spots[i-1]];G.res[t]={f:200,w:200,g:100}});
  G.age={};G.rel={};G.pend=[];G.pid=1;ids.forEach(t=>G.age[t]=0);
  const df=DF();
  G.humans={};humansList.forEach(t=>G.humans[t]=1);
  ids.filter(t=>!G.humans[t]).forEach(t=>{const w={};ids.forEach(u=>{if(u===t)return;w[u]=G.humans[u]?df.first*(.85+Math.random()*.6):df.first*(1+Math.random()*.9)});G.ai[t]={next:2+Math.random()*2,wave:1e9,warAt:w,grief:{}}});
  buildTiles();
  const R=rng(seed),nz=noise2(seed);
  const okRes=(x,y)=>x>12&&y>12&&x<MW-12&&y<MW-12&&tile[tileOf(y)*N+tileOf(x)]===0&&!ids.some(t=>D(x,y,G.bases[t][0],G.bases[t][1])<45);
  const put=(k,x,y)=>{if(okRes(x,y))add(k,'n',x,y)};
  const woods=[];
  for(const t of ids){
    const b=G.bases[t];addB('tc',t,Math.round(b[0]/TS-2),Math.round(b[1]/TS-2),1);
    const f=frame(t),dc=f.dc;
    const cl=(k,a,bb,n,sp)=>{const [cx,cy]=L(f,a,bb);for(let i=0;i<n;i++)put(k,cx+(i%3)*sp-sp,cy+Math.floor(i/3)*sp)};
    cl('bush',5,97,6,11);cl('bush',dc*.52,63,5,11);cl('bush',120,-110,4,11);
    cl('gold',0,-115,3,14);cl('gold',dc*.44,-148,2,15);cl('gold',dc*.72,22,2,15);
    woods.push(L(f,95,-187),L(f,95,187));
    for(let i=0;i<3;i++){const [x,y]=L(f,36,(i-1)*12);add('vil',t,x,y)}
    const [sx,sy]=L(f,40,60);add('sol',t,sx,sy);
  }
  if(SEA){for(const t of ids){const f=frame(t);for(let q=0;q<5;q++){const a=SEA.r-28-(q%2)*16,bb=(q-2)*32;const x=SEA.x-f.v[0]*a+f.p[0]*bb,y=SEA.y-f.v[1]*a+f.p[1]*bb;if(tile[tileOf(y)*N+tileOf(x)]===3)add('shoal','n',x,y)}}
    for(let q=0;q<12;q++){const a=R()*6.28,r=R()*SEA.r*.75,x=SEA.x+Math.cos(a)*r,y=SEA.y+Math.sin(a)*r;if(tile[tileOf(y)*N+tileOf(x)]===3)add('shoal','n',x,y)}}
  const resPts=G.ents.filter(isR).map(e=>[e.x,e.y]);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    if(tile[j*N+i])continue;
    const x=i*TS+5,y=j*TS+5;
    if(ids.some(q=>D(x,y,G.bases[q][0],G.bases[q][1])<150))continue;
    if(seaD(i,j)<4)continue;
    if(rivs(i,j).some(([d,al,fs])=>Math.abs(d)<4.2||(Math.abs(d)<10&&nearFord(al,fs,4.5))))continue;
    if(resPts.some(p=>Math.abs(p[0]-x)<28&&Math.abs(p[1]-y)<28))continue;
    let fv=nz(i/6,j/6)*2;
    for(const w of woods)fv+=Math.max(0,.6-D(x,y,w[0],w[1])/110);
    if(fv>1.25||R()<.012)add('tree','n',x+(R()-.5)*5,y+(R()-.5)*5,{v:R()});
  }
  rebuildGrid();bucketize();
  G.ents.filter(e=>e.k==='vil').forEach(v=>autoGather(v,'f'));
  sel=[];placing=null;ghost=null;fx=[];arrows=[];pings=[];
  centerHome();
}

function centerHome(){const b=G.bases[ME]||G.bases.p,c=iso(b[0],b[1]);cam={x:c[0],y:c[1]-30,z:1.1}}
function aiEntry(t){const df=DF(),w={};G.tribes.forEach(u=>{if(u!==t)w[u]=G.t+df.first*(.5+Math.random()*.5)});return{next:G.t+1,wave:1e9,warAt:w,grief:{}}}
/* ================= helpers ================= */
const half=e=>ST[e.k].n*TS/2;
function edist(a,e){
  if(isB(e)){const h=half(e),dx=Math.max(Math.abs(a.x-e.x)-h,0),dy=Math.max(Math.abs(a.y-e.y)-h,0);return Math.hypot(dx,dy)}
  return D(a.x,a.y,e.x,e.y)-(ST[e.k].r||0);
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
const popOf=o=>G.ents.reduce((n,e)=>n+(e.o===o&&isU(e)?1:0)+(e.o===o&&isB(e)?e.q.filter(k=>k!=='age').length:0),0);
const canPay=(o,c)=>Object.keys(c).every(r=>G.res[o][r]>=c[r]);
const pay=(o,c)=>{for(const r in c)G.res[o][r]-=c[r]};
const SHORT={store:'Store',tower:'Tower',fish:'Fisher',cog:'Cog',gal:'Galley',vil:'Villager',sol:'Soldier',pri:'Priest'};
const costHtml=c=>Object.keys(c).map(r=>`<b style="color:${RESC[r]}">●</b>${c[r]}`).join(' ');
const UIC={book:'<svg viewBox="0 0 24 24" class="ic"><path d="M4 5c3-1 6-1 8 1v14c-2-2-5-2-8-1z" fill="#efe6cf"/><path d="M20 5c-3-1-6-1-8 1v14c2-2 5-2 8-1z" fill="#d8cdb0"/><path d="M12 6v14" stroke="#8b2e2e" stroke-width="1.4"/></svg>',
  hand:'<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="12" r="8" fill="#e8b53a"/><circle cx="12" cy="12" r="5" fill="none" stroke="#a8801f" stroke-width="1.5"/><path d="M18 4l3 3M21 4l-3 3" stroke="#ff6a5c" stroke-width="2"/></svg>',
  gift:'<svg viewBox="0 0 24 24" class="ic"><rect x="4" y="10" width="16" height="10" rx="1.5" fill="#3a7be0"/><rect x="3" y="7" width="18" height="4" rx="1" fill="#5a96f0"/><path d="M12 7v13" stroke="#e8b53a" stroke-width="2.4"/><path d="M12 7c-2-4-6-3-4 0M12 7c2-4 6-3 4 0" stroke="#e8b53a" stroke-width="1.6" fill="none"/></svg>',
  x:'<svg viewBox="0 0 24 24" class="ic"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
  swords:'<svg viewBox="0 0 24 24" class="ic"><path d="M4 4l11 11M20 4L9 15" stroke="#d7dbe0" stroke-width="2.4" stroke-linecap="round"/><path d="M13 17l4-4M7 13l4 4M5 19l3-3M19 19l-3-3" stroke="#c9a24f" stroke-width="2.4" stroke-linecap="round"/></svg>',
  hammer:'<svg viewBox="0 0 24 24" class="ic"><path d="M13 9L5 19" stroke="#9a6a3a" stroke-width="3" stroke-linecap="round"/><path d="M10 5l6-2 5 5-2 2-3-1-2 2-3-3 1-2z" fill="#d7dbe0"/></svg>'};
const costTxt=c=>Object.keys(c).map(r=>c[r]+(c[r]>=10&&Object.keys(c).length>1?RN[r][0]:' '+RN[r])).join(' ');
function msg(t){const m=$('msg');m.textContent=t;m.classList.add('on');clearTimeout(msg.h);msg.h=setTimeout(()=>m.classList.remove('on'),3200)}
const farmFree=(f,u)=>!G.ents.some(v=>v!==u&&v.k==='vil'&&v.cmd&&v.cmd.t==='gather'&&v.cmd.id===f.id);
const isSrc=(e,r,u)=>isShip(u)?e.k==='shoal':((e.o==='n'&&e.k!=='shoal'&&ST[e.k].res===r)||(r==='f'&&e.k==='farm'&&e.o===u.o&&e.done&&farmFree(e,u)));
function autoGather(u,r,max){const n=nearest(u,e=>isSrc(e,r,u),max);if(n){u.cmd={t:'gather',id:n.id,r};return true}return false}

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
function aiAsk(a,b){const r=Math.max(.6,Math.min(2.5,strength(a)/strength(b)));return Math.max(30,Math.round((80+50*(G.age[a]||0))*r*(.8+Math.random()*.5)/10)*10)}
const pendFor=(a,b)=>G.pend.find(p=>(p.a===a&&p.b===b)||(p.a===b&&p.b===a));
function transfer(from,to,amt){amt=Math.min(amt,Math.floor(G.res[from].g));if(amt<=0)return 0;G.res[from].g-=amt;G.res[to].g+=amt;return amt}
function calmAI(a,b,s){if(G.ai[a])G.ai[a].warAt[b]=G.t+s*(1+Math.random()*.7)}
function startWar(a,b){
  if(a===b||atWar(a,b)||G.dead[a]||G.dead[b]||pendFor(a,b))return;
  const id=G.pid++;
  if(!human(a)&&human(b)){G.pend.push({id,kind:'ask',a,b,who:b,amt:aiAsk(a,b),until:G.t+12});sfx('horn',null,null,b);return}
  if(!human(b)){
    const gold=Math.floor(G.res[b].g),weak=strength(b)<strength(a)*.9;
    const offer=(weak||Math.random()<.25)&&gold>=40?Math.min(Math.floor(gold*.6/10)*10,Math.round((60+40*(G.age[b]||0))/10)*10+Math.floor(Math.random()*5)*10):0;
    if(offer<=0){declare(a,b);return}
    if(human(a)){G.pend.push({id,kind:'offer',a,b,who:a,amt:offer,until:G.t+12});return}
    if(offer>=aiAsk(a,b)*.6){transfer(b,a,offer);calmAI(a,b,240);relAdd(a,b,5);return}
    declare(a,b);return;
  }
  G.pend.push({id,kind:'plea',a,b,who:b,until:G.t+12});sfx('horn',null,null,b);
}
function resolvePend(p,choice,amt){
  const {a,b}=p;
  if(p.kind==='ask'){
    if(choice==='pay'&&G.res[b].g>=p.amt){transfer(b,a,p.amt);relAdd(a,b,10);calmAI(a,b,240);tell(b,'You paid '+p.amt+' gold. The '+TNAME[a]+' tribe keeps the peace for now.');return}
    if(choice==='pay')tell(b,"You don't have enough gold.");
    relAdd(a,b,-10);
    if(Math.random()<.75)declare(a,b);else{tell(b,'The '+TNAME[a]+' tribe backs down, for now.');calmAI(a,b,120)}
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
  delete G.war[wkey(a,b)];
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
function sendGift(a,b,amt){
  const got=transfer(a,b,amt);if(!got){tell(a,'Not enough gold for that gift');return}
  relAdd(a,b,Math.round(got/5));tell(a,'You sent '+got+' gold to the '+TNAME[b]+' tribe.');tell(b,'The '+TNAME[a]+' tribe sent you a gift of '+got+' gold.');
  const A=G.ai[b];if(A&&!atWar(a,b))A.warAt[a]=(A.warAt[a]??G.t)+got*.8;
}
function defeat(o){
  if(G.dead[o])return;G.dead[o]=1;
  for(const e of G.ents)if(e.o===o){e.hp=0}
  for(const t of G.tribes)if(t!==o)tell(t,'The '+TNAME[o]+' tribe has been defeated!');
}

function train(b,quiet,k){
  k=k||(TRAIN[b.k]||[])[0];
  if(!k||!b.done||!(TRAIN[b.k]||[]).includes(k))return false;
  if(k==='age'){const a=(G.age[b.o]||0)+1;
    if(a>MAXAGE){if(!quiet)tell(b.o,'You have reached the final age');return false}
    if(G.ents.some(s=>s.o===b.o&&s.k==='school'&&s.q.length)){if(!quiet)tell(b.o,'Your tribe is already studying the next age');return false}
    const cst=ageCost(a);if(!canPay(b.o,cst)){if(!quiet)tell(b.o,'The '+AGES[a]+' Age needs '+costTxt(cst));return false}
    pay(b.o,cst);b.q.push('age');return true}
  if(popOf(b.o)>=POP){if(!quiet)tell(b.o,'Population limit reached');return false}
  if(!canPay(b.o,ST[k].cost)){if(!quiet)tell(b.o,'Need '+costTxt(ST[k].cost));return false}
  pay(b.o,ST[k].cost);b.q.push(k);return true;
}
function validB(k,tx,ty){
  const n=ST[k].n;
  if(tx<1||ty<1||tx+n>N-1||ty+n>N-1)return false;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(tile[(ty+j)*N+tx+i]>=2)return false;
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
function placeB(k,o,tx,ty){if(!canPay(o,ST[k].cost)||!validB(k,tx,ty))return null;pay(o,ST[k].cost);return addB(k,o,tx,ty,0)}
function spiralB(k,o,x,y,maxR=14){
  if(!canPay(o,ST[k].cost))return null;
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
      const n=nj*N+ni,g=gS[c]+(di&&dj?1.41:1);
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
  const dx=tx-u.x,dy=ty-u.y,dd=Math.hypot(dx,dy)||1,s=Math.min(lim,ST[u.k].spd*dt),nx=u.x+dx/dd*s,ny=u.y+dy/dd*s;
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
  if(ST[k]&&ST[k].ship){const n=ST[b.k].n;let best=null,bd=1e9;for(let j=-2;j<=n+1;j++)for(let i=-2;i<=n+1;i++){const a=b.tx+i,c=b.ty+j;if(free(a,c,1)){const x=a*TS+5,y=c*TS+5,d=D(x,y,b.x,b.y);if(d<bd){bd=d;best=[x,y]}}}if(best)return best}
  const h=half(b)+7,f=G.bases[b.o]?frame(b.o).v:[.7,.7],a0=Math.atan2(f[1],f[0]);
  for(let k=0;k<24;k++){const a=a0+(k%2?1:-1)*Math.ceil(k/2)*.45,x=b.x+Math.cos(a)*h*1.3,y=b.y+Math.sin(a)*h*1.3;if(freeAt(x,y))return[x+(Math.random()-.5)*8,y+(Math.random()-.5)*8]}
  return[b.x+h,b.y+h];
}

/* ================= simulation ================= */
function update(dt){
  G.t+=dt;
  if(gridDirty)rebuildGrid();
  bucketize();
  M=new Map(G.ents.map(e=>[e.id,e]));
  for(const e of G.ents.slice()){if(!alive(e))continue;if(isB(e))updB(e,dt);else if(isU(e))updU(e,dt)}
  const us=G.ents.filter(e=>isU(e)&&e.hp>0),bs=G.ents.filter(e=>isB(e)&&e.hp>0&&!ST[e.k].walk);
  // unit spacing via buckets
  const cell=new Map();for(const a of us){const k=(a.x>>4)*4096+(a.y>>4);let c=cell.get(k);if(!c)cell.set(k,c=[]);c.push(a)}
  for(const a of us){const ci=a.x>>4,cj=a.y>>4;
    for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){const c=cell.get((ci+di)*4096+cj+dj);if(!c)continue;
      for(const b of c){if(b.id<=a.id||(a.k==='vil'&&b.k==='vil'))continue;const sa=!!ST[a.k].ship;if(sa!==!!ST[b.k].ship||a.away||b.away)continue;const SP=sa?13:8;
        let dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(dx)>SP||Math.abs(dy)>SP)continue;
        if(Math.abs(dx)+Math.abs(dy)<.01){const r=Math.random()*6.28;dx=Math.cos(r)*.01;dy=Math.sin(r)*.01}
        const d=Math.hypot(dx,dy);if(d<SP){const p=(SP-d)/2;a.x-=dx/d*p;a.y-=dy/d*p;b.x+=dx/d*p;b.y+=dy/d*p}}}
  }
  for(const a of us){
    if(ST[a.k].ship){if(tile[tileOf(a.y)*N+tileOf(a.x)]<2&&a.px!=null){a.x=a.px;a.y=a.py}a.px=a.x;a.py=a.y;continue}
    for(const b of bs){if(b.k==='fence'&&b.o===a.o)continue;const h=half(b)+ST[a.k].r,dx=a.x-b.x,dy=a.y-b.y;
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
  for(const t of G.tribes)if(!human(t)&&!G.dead[t]&&G.ai[t]&&G.t>=G.ai[t].next){G.ai[t].next=G.t+DF().tick;ai(t)}
  checkEnd();
}

function advance(o){
  const a=G.age[o]=(G.age[o]||0)+1;
  for(const e of G.ents)if(e.o===o&&e.mhp){e.mhp=Math.round(e.mhp*1.12);e.hp=Math.min(e.mhp,e.hp*1.12);if(isB(e)&&e.done)emitFx({x:e.x,y:e.y,l:1,k:'conv',c:'#f2c641'})}
  for(const t of G.tribes)tell(t,t===o?'Your tribe has entered the '+AGES[a]+' Age! Everything is 12% stronger.':'The '+TNAME[o]+' tribe has entered the '+AGES[a]+' Age.');
  sfx('chime',null,null,o);if(o===ME)ui(true);
}
function playOn(){
  const t=G.tribes.filter(x=>x!==ME&&G.dead[x])[Math.floor(Math.random()*G.tribes.filter(x=>x!==ME&&G.dead[x]).length)];
  if(!t)return false;
  const b=G.bases[t],n=ST.tc.n;let cx=Math.round(b[0]/TS-n/2),cy=Math.round(b[1]/TS-n/2),spot=null;
  for(let r=0;r<=16&&!spot;r++)for(let dy=-r;dy<=r&&!spot;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;if(validB('tc',cx+dx,cy+dy)){spot=[cx+dx,cy+dy];break}}
  if(!spot)return false;
  delete G.dead[t];G.over=null;
  G.age[t]=Math.max(0,(G.age[ME]||0)-1);
  const a=G.age[t];G.res[t]={f:300+100*a,w:300+80*a,g:150+60*a};
  for(const u of G.tribes){delete G.war[wkey(t,u)];delete G.rel[wkey(t,u)]}
  G.pend=G.pend.filter(p=>p.a!==t&&p.b!==t);
  const tc=addB('tc',t,spot[0],spot[1],1);
  const f=frame(t);
  for(let i=0;i<5;i++){const [x,y]=L(f,36,(i-2)*10);add('vil',t,tc.x+(x-b[0])+(Math.random()-.5)*3,tc.y+(y-b[1])+(Math.random()-.5)*3)}
  for(let i=0;i<2+Math.floor(a/2);i++){const [x,y]=L(f,45,40+i*10);add('sol',t,tc.x+(x-b[0]),tc.y+(y-b[1]))}
  G.ai[t]=aiEntry(t);G.ai[t].warAt[ME]=G.t+DF().first*(1+Math.random()*.6);
  rebuildGrid();bucketize();
  G.ents.filter(e=>e.o===t&&e.k==='vil').forEach(v=>autoGather(v,'f'));
  for(const u of G.tribes)tell(u,'A new tribe, the '+TNAME[t]+', has settled the land. They are at peace with everyone for now.');
  return true;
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
      const [x,y]=spawnPos(b,k);const u=add(k,b.o,x,y);sfx(k==='vil'||k==='fish'||k==='cog'?'pop':'horn',null,null,b.o);
      if(k==='cog')startTrade(u,b);
      else if(b.rally&&!(ST[k].ship&&b.rally.t==='gather')){u.cmd={...b.rally};if(u.k!=='vil'&&u.cmd.t==='gather')u.cmd={t:'move',x:b.rally.x,y:b.rally.y}}
      else if(k==='vil'||k==='fish')autoGather(u,'f');
    }
  }
  if(b.k==='tower'){
    const s=ST.tower;b.cd-=dt;
    if(b.cd<=0){const t=nearest(b,e=>isU(e)&&canHit(b,e),s.rng);if(t){t.hp-=s.atk*mult(b.o);emitAr({x:b.x,y:b.y,tx:t.x,ty:t.y,l:.35,hi:1,ag:G.age[b.o]||0,c:TEAM[b.o][0]});b.cd=s.cd;sfx('arrow',t.x,t.y);if(isShip(t)&&t.k!=='gal'){}}}
  }
}

function tradeCmd(dock){
  if(!mouths.length||!dock)return null;
  const m=mouths.reduce((a,b)=>D(a.x,a.y,dock.x,dock.y)>D(b.x,b.y,dock.x,dock.y)?a:b);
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
  const s=ST[u.k];u.mv=0;u.work=0;u.cd=Math.max(0,u.cd-dt);u.swing=Math.max(0,(u.swing||0)-dt);
  if(u.k==='pri')u.faith=Math.max(0,u.faith-dt);
  if(G.t-(u.skt||0)>1.2){
    if(u.cmd&&u.wasMv&&D(u.x,u.y,u.skx,u.sky)<3){u.path=null;u.pg=null;u.lt=0;u.stuck=(u.stuck||0)+1;
      if(u.stuck>2){const a=Math.random()*6.28,nx=u.x+Math.cos(a)*6,ny=u.y+Math.sin(a)*6;if(freeAt(nx,ny)){u.x=nx;u.y=ny}}}
    else u.stuck=0;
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
          const dm=s.atk*mult(u.o);T.hp-=T.k==='fence'?dm*(u.k==='gal'?.5:.25):u.k==='gal'&&isB(T)?dm*1.6:dm;u.cd=s.cd;u.swing=.2;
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
      if(step(u,T.x,T.y,s.rng,dt)){
        u.face=(T.x-T.y)<(u.x-u.y)?-1:1;
        if(u.conv===0)chant(u);
        u.conv+=dt;
        u.spot=(u.spot||0)-dt;if(u.spot<=0){u.spot=.5;spotted(u,T)}
        if(u.conv>=4){
          const was=T.o;T.o=u.o;T.cmd=null;T.carry=null;T.wanted=null;if(T.k==='pri')T.conv=0;
          u.faith=9;u.conv=0;
          emitFx({x:T.x,y:T.y,l:1,k:'conv',c:TEAM[u.o][0]});
          tell(u.o,'Converted a '+TNAME[was]+' '+ST[T.k].name.toLowerCase()+'!');tell(was,'One of your units was converted by the '+TNAME[u.o]+' tribe!');
          done();
        }
      }else u.conv=0;
      break;}
    case 'gather':gather(u,c,T,dt);break;
    case 'repair':{
      if(!T||!alive(T)||T.o!==u.o||!T.done){u.cmd=null;break}
      if(T.hp>=T.mhp){if(!c.told){c.told=1;tell(T.o,ST[T.k].name+' repaired')}afterBuild(u,T);break}
      if(stepTo(u,T,s.r+3,dt)){
        u.work=1;const add=Math.min(T.mhp-T.hp,T.mhp/40*dt);
        u.rw=(u.rw||0)+add/6;
        if(u.rw>=1){if(G.res[u.o].w<1){tell(u.o,'Need wood to keep repairing');u.cmd=null;break}G.res[u.o].w-=1;u.rw-=1}
        T.hp+=add;if(Math.random()<dt*2)sfx('hammer',T.x,T.y);
      }
      break;}
    case 'build':{
      if(!T||!alive(T)||T.o!==u.o){u.cmd=null;break}
      if(T.done){afterBuild(u,T);break}
      if(stepTo(u,T,s.r+3,dt)){
        const bs=ST[T.k];u.work=1;
        T.bp+=dt;T.hp=Math.min(T.mhp,T.hp+T.mhp*.9*dt/bs.bt);if(Math.random()<dt*2)sfx('hammer',T.x,T.y);
        if(T.bp>=bs.bt){T.done=1;tell(T.o,bs.name+' finished');sfx('chime',null,null,T.o);if(T.o===ME)ui(true);afterBuild(u,T)}
      }
      break;}
  }
}
function afterBuild(u,T){
  u.cmd=null;
  const other=G.ents.find(b=>b.o===u.o&&isB(b)&&!b.done&&b!==T&&D(b.x,b.y,u.x,u.y)<60);
  if(other){u.cmd={t:'build',id:other.id};return}
  if(T.k==='farm'&&farmFree(T,u)){u.cmd={t:'gather',id:T.id,r:'f'};return}
  if(T.k==='store'){const n=nearest(u,e=>e.o==='n'&&(e.k==='tree'||e.k==='gold'||e.k==='bush'),80);if(n){u.cmd={t:'gather',id:n.id,r:ST[n.k].res};return}}
  autoGather(u,'w');
}

function gather(u,c,T,dt){
  const s=ST[u.k];
  const valid=T&&alive(T)&&(isR(T)||T.k==='farm'&&T.o===u.o&&T.done);
  if(u.carry&&(u.carry.n>=(ST[u.k].ship?15:10)||!valid)){
    const sh=!!ST[u.k].ship,drop=nearest(u,e=>e.o===u.o&&(sh?ST[e.k].wdrop:ST[e.k].drop)&&e.done);
    if(!drop){u.cmd=null;return}
    if(stepTo(u,drop,sh?14:s.r+2,dt)){G.res[u.o][u.carry.r]+=u.carry.n;u.carry=null}
    return;
  }
  if(!valid){if(!autoGather(u,c.r,140))u.cmd=null;return}
  const r=ST[T.k].res;
  if(u.carry&&u.carry.r!==r)u.carry=null;
  if(stepTo(u,T,s.r+(ST[u.k].ship?4:1),dt)){
    u.work=1;if(!isB(T))u.face=(T.x-T.y)<(u.x-u.y)?-1:1;u.gt=(u.gt||0)+dt;
    const rate=(T.k==='farm'?1.05:T.k==='shoal'?.7:.8)/(!human(u.o)?DF().gm:1);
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
function ai(o){
  const A=G.ai[o],R=G.res[o],df=DF(),mine=G.ents.filter(e=>e.o===o);
  const tc=mine.find(e=>e.k==='tc');if(!tc)return;
  for(const t of tribes())if(t!==o&&!atWar(o,t)&&G.t>=(A.warAt[t]??1e9))startWar(o,t);
  const vils=mine.filter(e=>e.k==='vil'),army=mine.filter(e=>e.k==='sol'||e.k==='pri');
  const has=k=>mine.filter(e=>e.k===k);
  const bar=has('barracks')[0],tem=has('temple')[0],stores=has('store'),farms=has('farm');
  const drops=mine.filter(e=>ST[e.k].drop);
  if(vils.length<df.vil&&!tc.q.length)train(tc,1);
  const cnt={f:0,w:0,g:0};vils.forEach(v=>{if(v.cmd&&v.cmd.t==='gather')cnt[v.cmd.r]++});
  const want={f:7,w:6,g:4+Math.min(4,(G.age[o]||0))};
  for(const v of vils)if(!v.cmd&&Math.random()<df.busy){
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
  if(sch&&sch.done&&!sch.q.length&&(G.age[o]||0)<df.maxAge&&G.t>(A.lastAge||0)+df.ageGap){const cst=ageCost((G.age[o]||0)+1);A.saving=!(R.f>=cst.f&&R.g>=cst.g);if(!A.saving&&train(sch,1,'age')){A.lastAge=G.t;A.saving=false}}else A.saving=false;
  const towers=has('tower').length,warAny=tribes().some(t=>t!==o&&atWar(o,t));
  if(!b&&bar&&towers<df.towers&&(warAny||G.t>240)&&R.w>=130&&R.g>=25){const p=toC(55,towers%2?-55:55);b=spiralB('tower',o,p[0],p[1]);if(b)assign(b,1)}
  const bushes=G.ents.filter(e=>e.k==='bush'&&drops.some(d=>edist(e,d)<160)).length;
  if(!b&&bushes<3&&farms.length<9&&R.w>=60){const p=toC(-25,10);b=spiralB('farm',o,p[0],p[1]);if(b)assign(b,1)}
  for(const x of mine)if(isB(x)&&!x.done&&!vils.some(v=>v.cmd&&v.cmd.t==='build'&&v.cmd.id===x.id))assign(x,1);
  if(G.sea&&SEA){
    const docks=has('dock'),dock=docks.find(d=>d.done),cnt2=k=>mine.filter(e=>e.k===k).length;
    if(!docks.length&&!b&&G.t>150&&R.w>=100){b=spiralB('dock',o,SEA.x-f.v[0]*(SEA.r+15),SEA.y-f.v[1]*(SEA.r+15),18);if(b)assign(b,1)}
    if(dock&&!dock.q.length){
      const warNow=tribes().some(t=>t!==o&&atWar(o,t));
      if(cnt2('fish')<df.fish&&R.w>=60)train(dock,1,'fish');
      else if(warNow&&cnt2('gal')<df.gals&&R.w>=120&&R.g>=40)train(dock,1,'gal');
      else if(G.t>300&&cnt2('cog')<df.cogs&&R.w>=100)train(dock,1,'cog');
    }
    for(const sh of mine){
      if(sh.k==='fish'&&!sh.cmd)autoGather(sh,'f');
      if(sh.k==='cog'&&!sh.cmd)startTrade(sh,dock);
      if(sh.k==='gal'&&!sh.cmd){const t=nearest(sh,e=>(isShip(e)||e.k==='dock')&&canHit(sh,e),600);if(t)sh.cmd={t:'atk',id:t.id}}
    }
  }
  if(R.w>=30)for(const x of mine)if(isB(x)&&x.done&&x.hp<x.mhp*.75&&!vils.some(v=>v.cmd&&v.cmd.t==='repair'&&v.cmd.id===x.id)&&!G.ents.some(e=>isU(e)&&canHit(e,x)&&D(e.x,e.y,x.x,x.y)<90)){const v=vils.filter(v=>!v.cmd||v.cmd.t==='gather').sort((a,b)=>D(a.x,a.y,x.x,x.y)-D(b.x,b.y,x.x,x.y))[0];if(v)v.cmd={t:'repair',id:x.id};break}
  const cap=df.c0+Math.floor(G.t/df.cs);
  if(bar&&bar.done&&!bar.q.length&&army.length<cap&&R.f>=110&&R.g>=20&&(!A.saving||warAny||army.length<4))train(bar,1);
  if(tem&&tem.done&&!tem.q.length&&army.filter(a=>a.k==='pri').length<df.pri&&(!A.saving||warAny))train(tem,1);
  const threat=G.ents.find(e=>isU(e)&&e.o!==o&&e.o!=='n'&&(atWar(o,e.o)||(e.wanted&&e.wanted[o]>G.t))&&mine.some(m=>isB(m)&&D(e.x,e.y,m.x,m.y)<df.def));
  const foes=tribes().filter(t=>t!==o&&atWar(o,t));
  if(threat){army.forEach(a=>{if(!a.cmd||a.cmd.t==='amove'||a.cmd.t==='move')a.cmd={t:'amove',x:threat.x,y:threat.y}})}
  else if(foes.length&&G.t>=A.wave&&army.length>=df.minW){
    A.wave=G.t+df.gap;
    const tgts=G.ents.filter(e=>e.k==='tc'&&foes.includes(e.o)).sort((a,c)=>D(a.x,a.y,tc.x,tc.y)-D(c.x,c.y,tc.x,tc.y));
    const tgt=tgts[0];
    if(tgt){const v=frame(tgt.o).v;army.forEach(a=>a.cmd={t:'amove',x:tgt.x+v[0]*30+(Math.random()-.5)*30,y:tgt.y+v[1]*30+(Math.random()-.5)*30});
      tell(tgt.o,'A '+TNAME[o]+' army is marching on you!')}
  }else army.forEach(a=>{if(!a.cmd&&D(a.x,a.y,tc.x,tc.y)>140){const p=toC(90);a.cmd={t:'move',x:p[0]+(Math.random()-.5)*40,y:p[1]+(Math.random()-.5)*40}}});
}

/* ================= sound ================= */
function chant(u){
  if(!AU.ctx||OPT.sound===false||G.t-lastChant<1.4)return;
  const [sx,sy]=iso(u.x,u.y);if(Math.abs(sx-cam.x)>cw/cam.z||Math.abs(sy-cam.y)>ch/cam.z)return;
  lastChant=G.t;
  try{
    const t0=actx.currentTime,o=actx.createOscillator(),f=actx.createBiquadFilter(),g=actx.createGain();
    o.type='sawtooth';f.type='bandpass';f.Q.value=5;
    [196,262,220,247].forEach((n,i)=>{o.frequency.setValueAtTime(n,t0+i*.22);f.frequency.setValueAtTime([500,900,600,800][i],t0+i*.22)});
    g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.16,t0+.05);g.gain.setValueAtTime(.16,t0+.8);g.gain.linearRampToValueAtTime(0,t0+.95);
    o.connect(f).connect(g).connect(AU.sfx);o.start(t0);o.stop(t0+1);
  }catch(e){}
}

/* ================= input ================= */
function selU(){return sel.map(id=>M.get(id)).filter(e=>e&&isU(e))}
const toIso=(cx,cy)=>{const r=cv.getBoundingClientRect();return[(cx-r.left-cw/2)/cam.z+cam.x,(cy-r.top-ch/2)/cam.z+cam.y]};
function pick(sx,sy){
  const tol=Math.max(10,16/cam.z);let best=null,bd=1e9,tier=9;
  const [wx,wy]=unIso(sx,sy);
  for(const e of G.ents){
    if(e.away)continue;const [ex,ey]=iso(e.x,e.y);if(Math.abs(ex-sx)>80||Math.abs(ey-sy)>90)continue;let t,d;
    if(isU(e)){t=0;d=D(sx,sy,ex,ey-(isShip(e)?6:10));if(d>tol+(isShip(e)?8:0))continue}
    else if(isB(e)){const h=half(e);t=1;const hw=h*2*K,hh=ST[e.k].walk?h*K:h*K+40;
      const inFoot=Math.abs(wx-e.x)<h&&Math.abs(wy-e.y)<h;
      if(!inFoot&&!(Math.abs(sx-ex)<hw*.8&&sy<ey+h*K&&sy>ey-hh))continue;d=D(sx,sy,ex,ey)}
    else{t=2;d=D(sx,sy,ex,ey-(e.k==='tree'?12:4));if(d>tol)continue}
    if(t<tier||t===tier&&d<bd){best=e;bd=d;tier=t}
  }
  return best;
}
function ping(x,y,c){pings.push({x,y,c,l:.5})}

/* actions: applied directly when you are the host (or solo), sent to the host when you are a guest */
function issue(op){if(typeof NET!=='undefined'&&NET.role==='client')NET.sendHost({t:'op',op});else applyOp(ME,op)}
function ordList(L){if(L.length)issue({a:'ord',list:L})}
const CMDS=new Set(['move','amove','atk','conv','gather','build','repair','trade','flee']);
function applyOp(o,op){
  if(!G||G.over||!op)return;
  if(op.a==='ord'){for(const [id,cmd] of op.list||[]){const u=M.get(id);if(!u||u.o!==o||!isU(u))continue;if(cmd&&!CMDS.has(cmd.t))continue;u.cmd=cmd;u.path=null;u.away=0}}
  else if(op.a==='train'){const b=M.get(op.b);if(b&&b.o===o)train(b,false,op.k)}
  else if(op.a==='place'){const b=placeB(op.k,o,op.tx,op.ty);
    if(b){let vs=(op.vils||[]).map(id=>M.get(id)).filter(v=>v&&v.o===o&&v.k==='vil');if(!vs.length){const v=nearest(b,e=>e.o===o&&e.k==='vil');if(v)vs=[v]}vs.forEach(v=>v.cmd={t:'build',id:b.id})}
    else tell(o,"Can't build there");}
  else if(op.a==='fence'){let first=null,n=0;
    for(const [tx,ty] of (op.tiles||[]).slice(0,40)){const b=placeB('fence',o,tx,ty);if(b){n++;first=first||b}else if(!canPay(o,ST.fence.cost)){tell(o,'Ran out of wood after '+n+' fence pieces');break}}
    if(first){gridDirty=true;let vs=(op.vils||[]).map(id=>M.get(id)).filter(v=>v&&v.o===o&&v.k==='vil');if(!vs.length){const v=nearest(first,e=>e.o===o&&e.k==='vil');if(v)vs=[v]}vs.forEach(v=>v.cmd={t:'build',id:first.id})}}
  else if(op.a==='rally'){const b=M.get(op.b);if(b&&b.o===o)b.rally=op.r}
  else if(op.a==='declare'){if(G.tribes.includes(op.t))startWar(o,op.t)}
  else if(op.a==='answer')answerPend(o,op.id,op.choice,op.amt);
  else if(op.a==='demand'){if(G.tribes.includes(op.t))demandTribute(o,op.t,Math.max(10,op.amt|0))}
  else if(op.a==='gift'){if(G.tribes.includes(op.t))sendGift(o,op.t,Math.max(10,op.amt|0))}
}
function confirmWar(t,then){
  const was=running;if(!NET.role)running=false;
  overlay(`<h1 style="font-size:28px">Declare war?</h1><p>You are at peace with the <b style="color:${TEAM[t][0]}">${TNAME[t]}</b> tribe. Attacking them means war, and they will fight back.</p>
  <div style="display:flex;gap:8px;justify-content:center;margin-top:16px"><button class="big" id="yes">Declare war</button><button class="big alt" id="no">Cancel</button></div>`);
  $('yes').onclick=()=>{hideOv();running=was;issue({a:'declare',t});then&&then()};
  $('no').onclick=()=>{hideOv();running=was};
}

function tap(sx,sy){
  if(!G||G.over)return;
  const [x,y]=unIso(sx,sy);
  const hit=pick(sx,sy),su=selU(),L=[],O=(u,c)=>{if(c)L.push([u.id,c])};
  if(hit&&hit.o===ME){
    const vs=su.filter(v=>v.k==='vil');
    if(vs.length&&isB(hit)&&!hit.done){vs.forEach(v=>O(v,{t:'build',id:hit.id}));ordList(L);ping(hit.x,hit.y,'#fff');return}
    if(vs.length&&isB(hit)&&hit.done&&hit.hp<hit.mhp&&!(hit.k==='farm'&&farmFree(hit))){vs.forEach(v=>O(v,{t:'repair',id:hit.id}));ordList(L);ping(hit.x,hit.y,'#e8b53a');msg('Repairing the '+ST[hit.k].name.toLowerCase()+' (uses a little wood)');return}
    if(vs.length&&hit.k==='farm'&&hit.done){const v=vs.find(v=>farmFree(hit,v));if(v){O(v,{t:'gather',id:hit.id,r:'f'});ordList(L);ping(hit.x,hit.y,'#fff')}else msg('That farm already has a farmer');return}
    const boats=su.filter(e=>e.k==='fish'&&e.carry),cogs=su.filter(e=>e.k==='cog');
    if(hit.k==='dock'&&hit.done&&(boats.length||cogs.length)){boats.forEach(v=>O(v,{t:'gather',id:null,r:'f'}));cogs.forEach(u=>O(u,tradeCmd(hit)));ordList(L);ping(hit.x,hit.y,'#e8b53a');if(cogs.length)msg('Trade cogs will sail to the far river mouth and back');return}
    if(vs.length&&ST[hit.k].drop&&hit.done&&vs.some(v=>v.carry)){vs.forEach(v=>{if(v.carry)O(v,{t:'gather',id:null,r:v.carry.r})});ordList(L);return}
    sel=[hit.id];focusT=null;ui(true);return;
  }
  if(!su.length){
    const b=sel.length&&M.get(sel[0]);
    if(b&&isB(b)&&b.done&&TRAIN[b.k]){
      issue({a:'rally',b:b.id,r:hit&&hit.o==='n'?{t:'gather',id:hit.id,r:ST[hit.k].res,x:hit.x,y:hit.y}:{t:'move',x,y}});
      ping(x,y,'#e8b53a');msg('Rally point set');return;
    }
    if(hit&&hit.o!=='n'&&!G.dead[hit.o]){focusT=hit.o;sel=[];ui(true);return}
    sel=[];focusT=null;ui(true);return;
  }
  if(hit&&hit.o!=='n'){
    const pri=su.filter(u=>u.k==='pri'),fighters=su.filter(u=>isShip(hit)?u.k==='gal':(u.k==='sol'||u.k==='gal'||u.k==='vil'));
    pri.forEach(u=>O(u,isU(hit)?{t:'conv',id:hit.id}:{t:'move',x:hit.x+20,y:hit.y+20}));ordList(L);
    const F=[];fighters.forEach(u=>F.push([u.id,{t:'atk',id:hit.id}]));
    const go=()=>{ordList(F);ping(hit.x,hit.y,'#ff5544')};
    if(F.length&&!atWar(ME,hit.o)&&!(hit.wanted&&hit.wanted[ME]>G.t))confirmWar(hit.o,go);else{if(F.length)go();else ping(hit.x,hit.y,'#f2c641')}
    return;
  }
  if(hit&&hit.o==='n'){
    su.forEach(u=>{if(u.k==='vil'&&hit.k!=='shoal')O(u,{t:'gather',id:hit.id,r:ST[hit.k].res});else if(u.k==='fish'&&hit.k==='shoal')O(u,{t:'gather',id:hit.id,r:'f'});else if(u.k!=='cog')O(u,{t:'move',x:hit.x,y:hit.y})});
    ordList(L);ping(hit.x,hit.y,'#fff');return;
  }
  su.forEach((u,i)=>{const a=i*2.4,r=i?5+4*Math.sqrt(i):0;O(u,{t:'move',x:x+Math.cos(a)*r,y:y+Math.sin(a)*r})});
  ordList(L);ping(x,y,'#fff');
}

const ptr=new Map();let gest=null,lpT=null,sbox=null;
function clampCam(){cam.x=Math.max(-MW*K,Math.min(MW*K,cam.x));cam.y=Math.max(0,Math.min(MW*K,cam.y));cam.z=Math.max(.45,Math.min(2.4,cam.z))}
function lineTiles(a,b){const out=[];let [x0,y0]=a;const [x1,y1]=b,dx=Math.abs(x1-x0),dy=Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let er=dx-dy;for(let k=0;k<60;k++){out.push([x0,y0]);if(x0===x1&&y0===y1)break;const e2=2*er;if(e2>-dy){er-=dy;x0+=sx}if(e2<dx){er+=dx;y0+=sy}}return out}
function updGhost(cx,cy){const [sx,sy]=toIso(cx,cy),[x,y]=unIso(sx,sy),[tx,ty]=tileFor(placing,x,y);if(placing==='fence'){const st=ghost&&ghost.start||[tx,ty];let w=G.res[ME].w;const tiles=lineTiles(st,[tx,ty]).slice(0,40).map(([a,b])=>{const ok=validB('fence',a,b)&&w>=5;if(ok)w-=5;return[a,b,ok]});ghost={start:st,tx,ty,tiles,ok:tiles.some(t=>t[2])};return}
  ghost={tx,ty,ok:validB(placing,tx,ty)&&canPay(ME,ST[placing].cost)}}
cv.addEventListener('pointerdown',ev=>{
  if(!running)return;cv.setPointerCapture(ev.pointerId);
  ptr.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
  clearTimeout(lpT);
  if(ptr.size===2){const [a,b]=[...ptr.values()];gest={k:'pinch',d:D(a.x,a.y,b.x,b.y),mx:(a.x+b.x)/2,my:(a.y+b.y)/2,z:cam.z};sbox=null;return}
  if(ptr.size>2)return;
  gest={k:'tap',x:ev.clientX,y:ev.clientY,cx:cam.x,cy:cam.y};
  if(placing){if(placing==='fence')ghost=null;updGhost(ev.clientX,ev.clientY);gest.k='place';return}
  lpT=setTimeout(()=>{if(gest&&gest.k==='tap'){gest.k='box';const p=toIso(gest.x,gest.y);sbox={x0:p[0],y0:p[1],x1:p[0],y1:p[1]};navigator.vibrate?.(15)}},380);
});
cv.addEventListener('pointermove',ev=>{
  if(!ptr.has(ev.pointerId)||!gest)return;
  ptr.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
  if(gest.k==='pinch'&&ptr.size>=2){const [a,b]=[...ptr.values()],d=D(a.x,a.y,b.x,b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
    cam.x-=(mx-gest.mx)/cam.z;cam.y-=(my-gest.my)/cam.z;
    const before=toIso(mx,my);cam.z=gest.z*d/gest.d;clampCam();const after=toIso(mx,my);cam.x+=before[0]-after[0];cam.y+=before[1]-after[1];
    gest.mx=mx;gest.my=my;clampCam();return}
  if(gest.k==='place'){updGhost(ev.clientX,ev.clientY);return}
  if(gest.k==='box'){const p=toIso(ev.clientX,ev.clientY);sbox.x1=p[0];sbox.y1=p[1];return}
  if(gest.k==='tap'&&D(ev.clientX,ev.clientY,gest.x,gest.y)>9){gest.k='pan';clearTimeout(lpT)}
  if(gest.k==='pan'){cam.x=gest.cx-(ev.clientX-gest.x)/cam.z;cam.y=gest.cy-(ev.clientY-gest.y)/cam.z;clampCam()}
});
function endPtr(ev){
  if(!ptr.has(ev.pointerId))return;ptr.delete(ev.pointerId);clearTimeout(lpT);
  if(!gest)return;
  if(gest.k==='pinch'){if(!ptr.size)gest=null;else gest={k:'none'};return}
  if(ev.type==='pointerup'){
    if(gest.k==='tap'){const p=toIso(gest.x,gest.y);tap(p[0],p[1])}
    else if(gest.k==='box'&&sbox){
      const [a,b,c,d]=[Math.min(sbox.x0,sbox.x1),Math.max(sbox.x0,sbox.x1),Math.min(sbox.y0,sbox.y1),Math.max(sbox.y0,sbox.y1)];
      sel=G.ents.filter(e=>{if(e.o!==ME||!isU(e))return false;const [sx,sy]=iso(e.x,e.y);return sx>=a-4&&sx<=b+4&&sy-8>=c-8&&sy-8<=d+8}).map(e=>e.id);ui(true);
    }else if(gest.k==='place'&&ghost){
      if(placing==='fence'){const t=ghost.tiles.filter(t=>t[2]).map(t=>[t[0],t[1]]);if(t.length){issue({a:'fence',tiles:t,vils:selU().filter(e=>e.k==='vil').map(e=>e.id)});placing=null;ghost=null}else msg("Can't build a fence there")}
      else if(ghost.ok){const n=ST[placing].n;issue({a:'place',k:placing,tx:ghost.tx,ty:ghost.ty,vils:selU().filter(e=>e.k==='vil').map(e=>e.id)});ping((ghost.tx+n/2)*TS,(ghost.ty+n/2)*TS,'#fff');placing=null;ghost=null}
      else msg(canPay(ME,ST[placing].cost)?"Can't build there, try open ground":'Not enough resources');
      ui(true);
    }
  }
  sbox=null;gest=null;
}
cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',endPtr);
cv.addEventListener('wheel',ev=>{ev.preventDefault();const before=toIso(ev.clientX,ev.clientY);cam.z*=Math.exp(-ev.deltaY*.0015);clampCam();const after=toIso(ev.clientX,ev.clientY);cam.x+=before[0]-after[0];cam.y+=before[1]-after[1];clampCam()},{passive:false});
cv.addEventListener('contextmenu',e=>e.preventDefault());
function mmMove(ev){const r=mm.getBoundingClientRect();cam.x=(ev.clientX-r.left-75)/MS;cam.y=(ev.clientY-r.top-4)/MS;clampCam()}
mm.addEventListener('pointerdown',ev=>{if(!running)return;mm.setPointerCapture(ev.pointerId);mmMove(ev);mm.onpointermove=mmMove});
mm.addEventListener('pointerup',()=>mm.onpointermove=null);

/* ================= panel ================= */
let lastHtml='',idleI=0,focusT=null,lastPr=null;
function ui(force){
  if(!G)return;
  const R=G.res[ME]||{f:0,w:0,g:0};
  $('rf').textContent=Math.floor(R.f);$('rw').textContent=Math.floor(R.w);$('rg').textContent=Math.floor(R.g);
  $('rp').textContent=popOf(ME)+'/'+POP;
  const wars=G.tribes.filter(t=>t!==ME&&!G.dead[t]&&atWar(ME,t)).length;
  $('dip').classList.toggle('war',wars>0);
  const ents=sel.map(id=>M.get(id)).filter(Boolean),one=ents.length===1?ents[0]:null;
  let txt=AGES[G.age&&G.age[ME]||0]+' Age · tap to select, drag to look around, hold and drag to select a group',h='';
  if(focusT&&(G.dead[focusT]||ents.length))focusT=null;
  renderPrompts();
  const btn=(a,label,sub,cls,ic)=>`<button data-a="${a}" class="${cls||''}" aria-label="${label}">${ic||''}<span>${label}</span>${sub?`<small>${sub}</small>`:''}</button>`;
  const bb=k=>btn('build:'+k,SHORT[k]||ST[k].name,costHtml(ST[k].cost),'main'+(canPay(ME,ST[k].cost)?'':' no'),iconImg(k));
  if(placing){
    txt=placing==='fence'?'Drag along the ground to draw a fence line (5 wood per piece), then lift your finger':'Drag to position the '+ST[placing].name.toLowerCase()+', lift your finger to place it';
    h=btn('cancel','Cancel','','main',UIC.x);
  }else if(one&&isB(one)){
    txt=ST[one.k].name+(one.done?' · '+Math.ceil(one.hp)+'/'+one.mhp+' HP':' · under construction');
    if(one.done&&one.hp<one.mhp)h+=btn('repair','Repair','','main',UIC.hammer);
    if(one.done&&one.k==='school'){const a=(G.age[ME]||0)+1,busy=one.q.length;
      if(a<=MAXAGE)h+=btn('train:age',AGES[a],costHtml(ageCost(a)),'main'+(!busy&&canPay(ME,ageCost(a))?'':' no'),UIC.book);
      txt+=busy?' · studying the '+AGES[a]+' Age':a<=MAXAGE?' · study here to reach the next age':' · final age reached'}
    else if(one.done&&TRAIN[one.k]){for(const k of TRAIN[one.k])h+=btn('train:'+k,SHORT[k]||ST[k].name,costHtml(ST[k].cost),'main'+(canPay(ME,ST[k].cost)?'':' no'),iconImg(k));txt+=(one.q.length?' · training '+one.q.length:'')+' · tap the map to set a rally point'}
    if(one.k==='farm')txt+=one.done?(farmFree(one)?' · no farmer':' · being farmed'):'';
  }else if(ents.length){
    const n={vil:0,sol:0,pri:0,fish:0,cog:0,gal:0};ents.forEach(e=>n[e.k]++);
    txt=Object.keys(n).filter(k=>n[k]).map(k=>n[k]+' '+ST[k].name.toLowerCase()+(n[k]>1?'s':'')).join(', ');
    if(one&&one.k==='pri'&&one.faith>0)txt+=' · resting before next conversion';
    if(n.vil)txt+=' · tap a damaged building to repair it';
    if(n.vil)h+=bb('farm')+bb('store')+(G.sea?bb('dock'):'')+bb('fence')+'<i class="br"></i>'+bb('barracks')+bb('temple')+bb('tower')+bb('school');
    if(n.cog)txt+=' · tap your dock to start a trade route';
  }
  if(focusT&&!placing&&!ents.length){const t=focusT,g=Math.floor(R.g);
    txt=TNAME[t]+' tribe · '+AGES[G.age[t]||0]+' Age · '+mood(ME,t)+(atWar(ME,t)?' · paying your demand ends the war':'');
    const gd=a=>`<b style="color:${RESC.g}">●</b>${a}`;
    h+=btn('dem:100','Demand',gd(100),'main',UIC.hand)+btn('dem:300','Demand',gd(300),'main',UIC.hand)+btn('gift:50','Gift',gd(50),'main'+(g>=50?'':' no'),UIC.gift)+btn('gift:150','Gift',gd(150),'main'+(g>=150?'':' no'),UIC.gift);
  }
  if(!placing&&!(ents.length&&ents.some(e=>e.k==='vil')))h+='<i class="br"></i>'+btn('army','Army','','u',UIC.swords)+btn('idle','Idle','','u',iconImg('vil'))+btn('home','Home','','u',iconImg('tc'))+(sel.length?btn('clear','Clear','','u',UIC.x):'');
  $('itxt').textContent=txt;
  if(force||h!==lastHtml){lastHtml=h;$('btns').innerHTML=h}
}
function renderPrompts(){
  const el=$('prompt');if(!el)return;
  const list=(G.pend||[]).filter(p=>p.who===ME),g=Math.floor((G.res[ME]||{}).g||0);
  const key=list.map(p=>p.id+':'+Math.ceil(p.until-G.t)+':'+(g>=(p.amt||0))).join('|');
  if(key===lastPr)return;lastPr=key;
  el.hidden=!list.length;
  el.innerHTML=list.map(p=>{const n=TNAME[p.a],m=TNAME[p.b],left=Math.max(0,Math.ceil(p.until-G.t));let t='',b='';
    const B=(ch,label,amt,dis)=>`<button data-pid="${p.id}" data-ch="${ch}" data-amt="${amt||0}" ${dis?'disabled':''}>${label}</button>`;
    if(p.kind==='ask'){t=`The <b style="color:${TEAM[p.a][0]}">${n}</b> tribe is about to declare war! Pay <b>${p.amt} gold</b> to keep the peace?`;b=B('pay','Pay '+p.amt,0,g<p.amt)+B('no','Refuse')}
    else if(p.kind==='offer'){t=`The <b style="color:${TEAM[p.b][0]}">${m}</b> tribe offers <b>${p.amt} gold</b> to avoid war.`;b=B('accept','Accept')+B('no','Declare war')}
    else if(p.kind==='plea'){t=`The <b style="color:${TEAM[p.a][0]}">${n}</b> tribe is about to declare war. Offer them tribute?`;b=[100,250,500].map(a=>B('offer',a+' gold',a,g<a)).join('')+B('no','No')}
    else if(p.kind==='demand'){t=`The <b style="color:${TEAM[p.a][0]}">${n}</b> tribe demands <b>${p.amt} gold</b>.`;b=B('pay','Pay',0,g<p.amt)+B('no','Refuse')}
    return `<div class="pr"><p>${t} <span class="left">${left}s</span></p><div class="prb">${b}</div></div>`}).join('');
}
document.addEventListener('click',ev=>{const b=ev.target.closest('#prompt button');if(!b)return;issue({a:'answer',id:+b.dataset.pid,choice:b.dataset.ch,amt:+b.dataset.amt});lastPr=null;b.closest('.pr').remove();if(!$('prompt').children.length)$('prompt').hidden=true;
  if(!NET.role||NET.role==='host')setTimeout(()=>ui(true),0)});
function centerOn(e){const [sx,sy]=iso(e.x,e.y);cam.x=sx;cam.y=sy;clampCam()}
$('btns').addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b||!running)return;
  const [a,arg]=b.dataset.a.split(':');
  if(a==='train'){const e=M.get(sel[0]);if(e)issue({a:'train',b:e.id,k:arg})}
  else if(a==='build'){if(canPay(ME,ST[arg].cost)){placing=arg;ghost=null}else msg('Need '+costTxt(ST[arg].cost))}
  else if(a==='cancel'){placing=null;ghost=null}
  else if(a==='dem'&&focusT){issue({a:'demand',t:focusT,amt:+arg})}
  else if(a==='gift'&&focusT){issue({a:'gift',t:focusT,amt:+arg})}
  else if(a==='repair'){const b2=M.get(sel[0]);if(b2){const vs=G.ents.filter(v=>v.o===ME&&v.k==='vil').sort((p,q)=>(p.cmd?1:0)-(q.cmd?1:0)||D(p.x,p.y,b2.x,b2.y)-D(q.x,q.y,b2.x,b2.y)).slice(0,2);if(vs.length){ordList(vs.map(v=>[v.id,{t:'repair',id:b2.id}]));msg('Two villagers are on their way to repair it')}else msg('No villagers to repair it')}}
  else if(a==='army'){sel=G.ents.filter(e=>e.o===ME&&isMil(e)).map(e=>e.id);if(!sel.length)msg('No soldiers, priests or galleys yet')}
  else if(a==='idle'){const idle=G.ents.filter(e=>e.o===ME&&e.k==='vil'&&!e.cmd);if(idle.length){const v=idle[idleI++%idle.length];sel=[v.id];centerOn(v)}else msg('No idle villagers')}
  else if(a==='home'){const t=G.ents.find(e=>e.o===ME&&e.k==='tc');if(t){centerOn(t);sel=[t.id]}}
  else if(a==='clear'){sel=[];focusT=null}
  ui(true);
});

