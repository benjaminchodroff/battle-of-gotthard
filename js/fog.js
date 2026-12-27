'use strict';
/* ================= fog of war =================
   Each tribe sees the tiles near its people, buildings, ships and aircraft. Tiles never seen are black;
   tiles seen before but not watched right now are greyed out (buildings stay as last seen, units are hidden).
   Watchtowers see far, and from the Flight Age their radar sees much further and guides your aircraft.
   A satellite (Interstellar) reveals the whole map to its owner. Every tribe, computer or human, plans routes
   and picks resources only from what it has explored (see astar and knownTo). */
const VIS={},EXP={};
let fogCv=null,fogImg=null,visT=0,fogDirty=true;
function sightOf(e){
  const k=e.k,ag=G.age[e.o]||0;
  if(k==='tower')return(ag>=8?400:230)*(has(e.o,'telegraph')?1.25:1);
  if(k==='tc')return 130;
  if(k==='airport')return 150;
  if(isAir(e))return 150;
  if(ST[k].ship)return 100;
  if(isB(e))return k==='fence'?20:80;
  if(k==='sol')return 80;
  return 65;
}
function fogReset(){for(const k in VIS)delete VIS[k];for(const k in EXP)delete EXP[k];
  for(const t of G.tribes){EXP[t]=new Uint8Array(N*N);const s=G.exp&&G.exp[t];if(s&&s.length===N*N)for(let i=0;i<s.length;i++)EXP[t][i]=s.charCodeAt(i)===49?1:0}
  fogCv=null;fogDirty=true;visT=0;visTick(true)}
function fogSave(){G.exp={};for(const t of G.tribes)if(EXP[t]){let s='';const a=EXP[t];for(let i=0;i<a.length;i+=4096)s+=String.fromCharCode.apply(null,Array.from(a.subarray(i,i+4096),v=>v?49:48));G.exp[t]=s}}
function stamp(v,x,y,r){
  const ci=x/TS,cj=y/TS,rt=r/TS,i0=Math.max(0,Math.floor(ci-rt)),i1=Math.min(N-1,Math.ceil(ci+rt)),j0=Math.max(0,Math.floor(cj-rt)),j1=Math.min(N-1,Math.ceil(cj+rt)),r2=rt*rt;
  for(let j=j0;j<=j1;j++){const dy=j+.5-cj,dy2=dy*dy;if(dy2>r2)continue;const row=j*N;for(let i=i0;i<=i1;i++){const dx=i+.5-ci;if(dx*dx+dy2<=r2)v[row+i]=1}}
}
let fogFor=null;
function visTick(force){
  if(!G||!G.tribes)return;
  if(fogFor!==G){fogFor=G;fogReset();return}
  for(const t of G.tribes){
    if(!EXP[t]||EXP[t].length!==N*N)EXP[t]=new Uint8Array(N*N);
    const v=VIS[t]&&VIS[t].length===N*N?VIS[t].fill(0):(VIS[t]=new Uint8Array(N*N));
    if(G.sat&&G.sat[t]||G.dead[t]&&t===ME){v.fill(1)}
  }
  for(const e of G.ents){if(e.o==='n'||e.away||!VIS[e.o]||G.dead[e.o])continue;if(isB(e)&&!e.done&&e.k!=='fence'){stamp(VIS[e.o],e.x,e.y,40);continue}stamp(VIS[e.o],e.x,e.y,sightOf(e))}
  for(const t of G.tribes){const v=VIS[t],x=EXP[t];for(let i=0;i<v.length;i++)if(v[i])x[i]=1}
  fogDirty=true;
}
const tIdx=(x,y)=>Math.max(0,Math.min(N-1,Math.floor(y/TS)))*N+Math.max(0,Math.min(N-1,Math.floor(x/TS)));
function visTo(o,e){const v=VIS[o];if(!v)return true;if(isB(e)){const h=half(e);return v[tIdx(e.x,e.y)]||v[tIdx(e.x-h,e.y-h)]||v[tIdx(e.x+h,e.y+h)]||v[tIdx(e.x-h,e.y+h)]||v[tIdx(e.x+h,e.y-h)]}return !!v[tIdx(e.x,e.y)]}
function expTo(o,e){const x=EXP[o];if(!x)return true;if(isB(e)){const h=half(e);return x[tIdx(e.x,e.y)]||x[tIdx(e.x-h,e.y-h)]||x[tIdx(e.x+h,e.y+h)]}return !!x[tIdx(e.x,e.y)]}
// what the local player may see on screen
function shown(e){
  if(!VIS[ME]||e.o===ME)return true;
  if(e.o==='n')return expTo(ME,e);
  if(isB(e))return expTo(ME,e);
  return visTo(ME,e);
}
function fogImage(){
  if(!VIS[ME])return null;
  // one extra solid ring of fog beyond the map edge, so smoothing never thins the fog at the border
  const W=N+2;
  if(!fogCv||fogCv.width!==W){fogCv=document.createElement('canvas');fogCv.width=fogCv.height=W;fogImg=fogCv.getContext('2d').createImageData(W,W);fogDirty=true}
  if(fogDirty){const d=fogImg.data,v=VIS[ME],x=EXP[ME];
    for(let j=0;j<W;j++)for(let i=0;i<W;i++){const o=(j*W+i)*4,mi=i-1,mj=j-1,inside=mi>=0&&mj>=0&&mi<N&&mj<N,t=mj*N+mi;
      const a=!inside?255:v[t]?0:x[t]?150:255;d[o]=d[o+1]=d[o+2]=a===255?6:12;d[o+3]=a}
    fogCv.getContext('2d').putImageData(fogImg,0,0);fogDirty=false}
  return fogCv;
}
// draw the fog over the map: tile (i,j) maps to iso space with a simple linear transform
function drawFog(c,base){
  const img=fogImage();if(!img)return;
  c.save();const k=TS*K;c.transform(k,k/2,-k,k/2,0,0);c.imageSmoothingEnabled=true;c.drawImage(img,-1,-1);
  // the map edge is a thin plain grey line, whatever lies under the fog (it used to show blue where there was water)
  const m=c.getTransform(),px=Math.hypot(m.a,m.b);c.strokeStyle='#5d625d';c.lineWidth=Math.min(.9,1.6/px);c.strokeRect(0,0,N,N);
  c.restore();
}
