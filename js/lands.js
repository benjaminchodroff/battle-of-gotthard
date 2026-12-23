'use strict';
/* Lands: Europe (the classic map), Egypt, India, China and Mexico.
   Each land has its own rivers and sea, ground colours, trees, little plants painted into the ground,
   and cultural ruins. Ruins only stop building; units walk past them. Everything here is generated from
   the game's seed, so every phone in a multiplayer game builds the same map. */
const LANDS={europe:'Europe',egypt:'Egypt',india:'India',china:'China',mexico:'Mexico'};
const LAND=()=>(G&&G.land)||'europe';

/* ---- water ---- */
// rivers as [distance across, distance along, ford spacing]; null means the classic layout
function landRivs(i,j){
  const c=(N-1)/2,L=LAND();
  if(L==='egypt'){
    // the Nile, south to north, and the ancient Canal of the Pharaohs joining it to the Red Sea in the north
    const nx=c*.86+3*Math.sin(j*.08)+1.4*Math.sin(j*.21+1),cj=N*.2+1.2*Math.sin(i*.19),cnx=c*.86+3*Math.sin(cj*.08)+1.4*Math.sin(cj*.21+1);
    return[[i-nx,j-c,.3*N],[i>cnx-1?(j-cj)*1.15:99,i-(cnx+N)/2,N]]}
  if(L==='india'){const cx=c+N*.5,cy=c-N*.18,R0=N*.62,a=Math.atan2(j-cy,i-cx);return[[(Math.hypot(i-cx,j-cy)-R0-1.3*Math.sin(a*9))*.62,(a+2.2)*R0,.3*N]]} // the Ganges' wide crescent bend
  if(L==='china'){const u=(i-j)/1.414,v=(i+j-(N-1))/1.414;return[[u-(5*Math.sin(v*.06)+2*Math.sin(v*.17)),v,.28*N]]}           // a winding river
  if(L==='mexico')return[[j-c-(2.6*Math.sin(i*.14)+1.2*Math.sin(i*.33)),i-c,.3*N]];               // a river through the valley and its lake
  return null;
}
// signed distance to the sea in tiles (negative = water), or null for the classic round inland sea
function landSeaD(i,j){
  const L=LAND();
  if(L==='egypt')return(N-1-i)-(N*.1+1.5*Math.sin(j*.13)+.8*Math.sin(j*.31));                    // the Red Sea along the east
  if(L==='india')return Math.hypot(i-(N-1),j-(N-1))-(N*.3+1.6*Math.sin(Math.atan2(j-N,i-N)*6));   // a bay in the south
  if(L==='china')return j-(N*.11+1.5*Math.sin(i*.12)+.7*Math.sin(i*.29));                         // the coast in the north
  if(L==='mexico'){const c=(N-1)/2,a=Math.atan2(j-c,i-c);return Math.hypot(i-c,j-c)-(.12*N+1*Math.sin(a*4+1))} // a lake in the valley
  return null;
}
// lands with a sea along an edge have it on every map size
const edgeSea=l=>l==='egypt'||l==='india'||l==='china';

/* ---- random, spread-out starting spots ---- */
function goodStart(x,y){
  if(x<130||y<130||x>MW-130||y>MW-130)return false;
  const ti=tileOf(x),tj=tileOf(y);
  for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){const q=tile[(tj+j)*N+ti+i];if(q===undefined||q>=1)return false}
  return seaD(ti,tj)>9&&riverD(ti,tj)>6;
}
function pickBases(ids,taken){
  const placed=Object.values(taken||{}),out={};let need=MW*([0,0,.5,.42,.36][ids.length+placed.length]||.34);
  for(const t of ids){
    let best=null;
    for(let k=0;k<6000&&!best;k++){
      if(k&&k%1200===0)need*=.88;
      const x=130+Math.random()*(MW-260),y=130+Math.random()*(MW-260);
      if(!goodStart(x,y))continue;
      if(placed.some(p=>D(x,y,p[0],p[1])<need))continue;
      best=[Math.round(x),Math.round(y)];
    }
    if(!best){const o=150,C=[[MW-o,MW-o],[o,o],[o,MW-o],[MW-o,o]];best=C.find(c=>!placed.some(p=>D(c[0],c[1],p[0],p[1])<200))||C[placed.length%4]}
    out[t]=best;placed.push(best);
  }
  return out;
}

/* ---- tribe colours, shuffled each game ---- */
const PALETTE=[
  [['#3a7be0','#2a5db0','#1d4386'],'Blue','#6fa8ff'],
  [['#d8453a','#ad3027','#7f1f19'],'Red','#ff6a5c'],
  [['#9a5ad6','#7a40b2','#56297f'],'Purple','#c99bff'],
  [['#e8862a','#c06a18','#8a4a0e'],'Orange','#ffb15c']];   // the four classic, easy-to-tell-apart colours
function shuffleColors(ids){const idx=[0,1,2,3].sort(()=>Math.random()-.5),c={};ids.forEach((t,i)=>c[t]=idx[i]);return c}
function applyColors(){
  const c=G&&G.colors;if(!c)return;
  for(const t of Object.keys(c)){const p=PALETTE[c[t]];if(!p)continue;TEAM[t]=p[0];TNAME[t]=p[1];MMC[t]=p[2]}
  if(typeof ICONS!=='undefined')for(const k in ICONS)delete ICONS[k];
}
function freeColor(){const used=new Set(Object.values(G.colors||{}));const f=[0,1,2,3].filter(i=>!used.has(i));return f[Math.floor(Math.random()*f.length)]??0}

/* ---- ruins and monuments of each land (they block building, not walking) ---- */
const DECOS={
  europe:[['castle',3,3],['chapel',2,3],['stones',3,1],['hay',1,3]],   // the Swiss Alps around the Gotthard
  egypt:[['pyramid',4,3],['sphinx',3,1],['obelisk',2,2]],
  india:[['shikhara',3,2],['chhatri',2,2],['ghat',2,0]],
  china:[['pagoda',3,2],['wall',2,3],['terrace',3,3]],
  mexico:[['steppyr',4,2],['head',2,2],['stela',1,3]]};
let DECOG=null,decoFor=null;
function decoGrid(){
  DECOG=new Uint8Array(N*N);decoFor=G;
  for(const d of G.deco||[])for(let j=0;j<d.n;j++)for(let i=0;i<d.n;i++){const id=(d.ty+j)*N+d.tx+i;if(id>=0&&id<N*N)DECOG[id]=1}
}
const decoAt=(tx,ty)=>{if(decoFor!==G||!DECOG)decoGrid();return DECOG[ty*N+tx]===1};
function placeDecos(R){
  G.deco=[];const list=DECOS[LAND()],want=Math.round(N*N/1500);
  const ok=(tx,ty,n,shore)=>{if(tx<2||ty<2||tx+n>N-2||ty+n>N-2)return false;for(let j=-1;j<=n;j++)for(let i=-1;i<=n;i++)if(tile[(ty+j)*N+tx+i]>(shore&&(i<0||j<0||i>=n||j>=n)?1:0)||(G.deco.some(d=>tx+i>=d.tx-1&&tx+i<=d.tx+d.n&&ty+j>=d.ty-1&&ty+j<=d.ty+d.n)))return false;
    const x=(tx+n/2)*TS,y=(ty+n/2)*TS;return !G.tribes.some(t=>D(x,y,G.bases[t][0],G.bases[t][1])<210)&&!G.ents.some(e=>isR(e)&&Math.abs(e.x-x)<n*TS&&Math.abs(e.y-y)<n*TS)};
  const put=(k,n,tx,ty)=>G.deco.push({deco:1,k,n,tx,ty,x:(tx+n/2)*TS,y:(ty+n/2)*TS,v:Math.floor(R()*1000)});
  // ghats line the river banks in India
  if(LAND()==='india'){let g=0;for(let q=0;q<4000&&g<Math.round(want*.5);q++){const tx=2+Math.floor(R()*(N-4)),ty=2+Math.floor(R()*(N-4)),d=riverD(tx+1,ty+1);if(d>3.2&&d<6&&ok(tx,ty,2,1)){put('ghat',2,tx,ty);g++}}}
  let tries=0;
  while(G.deco.length<want&&tries++<6000){
    const tot=list.reduce((s,d)=>s+d[2],0);let r=R()*tot,pick=list[0];for(const d of list){if((r-=d[2])<0){pick=d;break}}
    if(!pick[2])continue;const [k,n]=pick,tx=2+Math.floor(R()*(N-n-4)),ty=2+Math.floor(R()*(N-n-4));
    if(ok(tx,ty,n)){put(k,n,tx,ty);
      // Giza-style groups: a pyramid often has smaller ones beside it
      if(k==='pyramid')for(const [dx,dy] of [[5,1],[9,3]])if(R()<.6&&ok(tx+dx,ty+dy,3))put('pyramid',3,tx+dx,ty+dy);
      if(k==='wall')for(let s=1;s<4;s++)if(ok(tx+s*2,ty+s,2))put('wall',2,tx+s*2,ty+s);else break}
  }
  decoGrid();
}

/* ---- ground colours ---- */
function landTileColor(i,j,n,m,dirt,k){
  const L=LAND();if(L==='europe')return null;
  if(k===1){const sand={egypt:[42,48,70],india:[34,38,62],china:[40,30,58],mexico:[38,40,64]}[L];return hsl(sand[0],sand[1],sand[2]+n*5+m*3)}
  if(k!==0)return null;
  const rd=riverD(i,j);
  if(L==='egypt'){const g=Math.max(0,Math.min(1,(8-rd)/5+(n-.5)*.6));return hsl(lerp(40+n*6,88,g),lerp(46,40,g),lerp(63+m*5,36,g))}
  if(L==='india'){const h=lerp(84+(n-.5)*16,20,dirt*.9),s=lerp(42,40,dirt),l=lerp(38+(n-.5)*8+m*4,44,dirt);return hsl(h,s,l)}
  if(L==='china'){const h=lerp(112+(n-.5)*14,40,dirt),s=lerp(36+m*6,30,dirt),l=lerp(33+(n-.5)*8+m*4,46,dirt);return hsl(h,s,l)}
  // Mexico: dry hills with patches of jungle
  const jungle=Math.max(0,Math.min(1,(n-.52)*4+(rd<6?.6:0)));return hsl(lerp(46+m*8,100,jungle),lerp(34,42,jungle),lerp(54+(n-.5)*8,32,jungle)-dirt*2);
}
// small plants painted into the ground once, when the terrain is drawn
function landDetail(c,sx,sy,r,R,i,j,k){
  const L=LAND();
  if(L==='europe'){ // alpine meadow: edelweiss and the odd gentian among the usual grass
    if(k!==0)return false;
    if(r>.985){c.fillStyle='#f4f2ea';for(let q=0;q<5;q++){const a=q/5*6.28;c.beginPath();c.arc(sx+Math.cos(a)*1.1,sy-1+Math.sin(a)*.6,.7,0,7);c.fill()}c.fillStyle='#e8d36a';c.beginPath();c.arc(sx,sy-1,.5,0,7);c.fill();return true}
    if(r>.975){c.fillStyle='#3a5fd0';c.beginPath();c.arc(sx,sy-1,1,0,7);c.fill();return true}
    return false}
  if(k===0){
    if(L==='egypt'){const rd=riverD(i,j);
      if(rd<5&&r<.35){c.strokeStyle='#3f7a2c';c.lineWidth=.8;for(let q=-1;q<=1;q++){c.beginPath();c.moveTo(sx+q,sy);c.lineTo(sx+q*1.8,sy-5);c.stroke()}c.fillStyle='#8fb04a';c.beginPath();c.arc(sx,sy-5.5,1.2,0,7);c.fill();return true}
      if(r<.5){c.strokeStyle='rgba(150,115,60,.35)';c.lineWidth=.7;c.beginPath();c.moveTo(sx-3,sy);c.quadraticCurveTo(sx,sy-1,sx+3,sy);c.stroke();return true}
      if(r<.53){c.fillStyle='#7d6a3a';c.beginPath();c.arc(sx,sy-1,1.4,0,7);c.fill();return true}
      return true}
    if(L==='india'){
      if(r<.06){c.fillStyle=R()<.5?'#f39c1e':'#f2c230';for(let q=0;q<3;q++){c.beginPath();c.arc(sx+q*1.4-1.4,sy-.5*q,.9,0,7);c.fill()}return true}
      if(r<.2){c.fillStyle='#2f6a25';c.beginPath();c.ellipse(sx,sy-1.5,2.2,1.6,0,0,7);c.fill();c.fillStyle='#4f8f3a';c.beginPath();c.arc(sx-.5,sy-2.3,1,0,7);c.fill();return true}
      return false}
    if(L==='china'){
      if(r<.1){c.strokeStyle='#5d9a3a';c.lineWidth=.8;for(let q=0;q<4;q++){const x=sx+q*1.2-1.8;c.beginPath();c.moveTo(x,sy);c.lineTo(x+.3,sy-7-q%2*2);c.stroke()}c.fillStyle='#78b84f';c.beginPath();c.ellipse(sx,sy-7,2.5,1,0,0,7);c.fill();return true}
      if(r<.18){c.fillStyle='#2d5d2a';c.beginPath();c.ellipse(sx,sy-1,3,1.3,0,0,7);c.fill();return true}
      return false}
    // Mexico: cacti, agave, prickly pear
    if(r<.06){c.fillStyle='#4e8a3e';c.fillRect(sx-.9,sy-8,1.8,8);c.fillRect(sx-3.4,sy-5,1.4,3);c.fillRect(sx-3.4,sy-5,2.5,1.2);c.fillRect(sx+2,sy-6.5,1.4,3.5);c.fillRect(sx+.8,sy-4,2.6,1.2);return true}
    if(r<.13){c.fillStyle='#6f9c6a';for(let q=0;q<6;q++){const a=q/6*6.28;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+Math.cos(a)*3.2,sy+Math.sin(a)*1.2-2.2);c.lineTo(sx+Math.cos(a+.3)*1,sy-.5);c.fill()}return true}
    if(r<.17){c.fillStyle='#5f9a4a';c.beginPath();c.ellipse(sx,sy-2,1.6,2.2,0,0,7);c.fill();c.beginPath();c.ellipse(sx+2,sy-3.5,1.3,1.8,.4,0,7);c.fill();c.fillStyle='#e8507a';c.beginPath();c.arc(sx+2.6,sy-5.2,.6,0,7);c.fill();return true}
    return false;
  }
  if(k===3&&L==='india'&&r<.25&&riverD(i,j)>-99){ // lotus pads on the water
    c.fillStyle='#3f8a3a';c.beginPath();c.ellipse(sx,sy,2.2,1,0,0,7);c.fill();if(R()<.4){c.fillStyle='#f5a0c0';c.beginPath();c.arc(sx,sy-.8,.9,0,7);c.fill()}return true}
  return false;
}

/* ---- trees of each land (still wood for gathering) ---- */
function landTree(e,sx,sy){
  const L=LAND();if(L==='europe')return false;
  const v=e.v||.5,s=.8+v*.45;ell(sx+5*s,sy+1,9*s,3.6*s,'rgba(0,0,0,.24)');
  const palm=(h,lean)=>{let x=sx,y=sy;ctx.strokeStyle='#8a6a3e';ctx.lineWidth=2.2*s;ctx.beginPath();ctx.moveTo(x,y);const tx=sx+lean*s,ty=sy-h*s;ctx.quadraticCurveTo(sx+lean*.2*s,sy-h*.6*s,tx,ty);ctx.stroke();
    for(let q=0;q<7;q++){const a=q/7*6.28+v;ctx.strokeStyle=q%2?'#3f7f2e':'#2f6a25';ctx.lineWidth=1.8*s;ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo(tx+Math.cos(a)*6*s,ty-3*s,tx+Math.cos(a)*9*s,ty+Math.sin(a)*3*s+2*s);ctx.stroke()}
    circ(tx,ty+1,1.6*s,'#6b4a22')};
  if(L==='egypt'){
    if(v>=.28){palm(16+v*6,(v-.6)*8);return true}
    ctx.fillStyle='#6b4a2a';ctx.fillRect(sx-1,sy-9*s,2,9*s);ctx.fillStyle='#5f7d36';ctx.beginPath();ctx.ellipse(sx,sy-11*s,9*s,2.6*s,0,0,7);ctx.fill();ctx.fillStyle='#7a9a46';ctx.beginPath();ctx.ellipse(sx-1,sy-12*s,6*s,1.6*s,0,0,7);ctx.fill();return true}
  if(L==='india'){
    if(v<.5){ // banyan: a wide canopy with hanging roots
      ctx.strokeStyle='#6b4a2a';ctx.lineWidth=.8;for(let q=-3;q<=3;q++){ctx.beginPath();ctx.moveTo(sx+q*2.6*s,sy-12*s);ctx.lineTo(sx+q*2.6*s,sy-1);ctx.stroke()}
      ctx.fillStyle='#5b3a1e';ctx.fillRect(sx-2,sy-10*s,4,10*s);
      circ(sx-5*s,sy-14*s,6*s,'#2a5a22');circ(sx+5*s,sy-14*s,6*s,'#2f6526');circ(sx,sy-17*s,7*s,'#376f2c');circ(sx-2*s,sy-19*s,4*s,'#4b8c3a');return true}
    ctx.fillStyle='#5b3a1e';ctx.fillRect(sx-1.4,sy-7*s,2.8,7*s);circ(sx,sy-13*s,8*s,'#1f5a26');circ(sx-2*s,sy-15*s,5*s,'#2b6e30');circ(sx+2.5*s,sy-12*s,1.4*s,'#f0b030');circ(sx-3*s,sy-11*s,1.3*s,'#e9a020');return true}
  if(L==='china'){
    if(v<.45){ // pine with flat layers
      ctx.fillStyle='#5b3a1e';ctx.fillRect(sx-1.2,sy-16*s,2.4,16*s);for(let q=0;q<3;q++){const y=sy-8*s-q*5*s,w=(9-q*2)*s;ctx.fillStyle=['#1f4a2a','#245530','#2a6036'][q];ctx.beginPath();ctx.ellipse(sx+(q%2?2:-2)*s,y,w,2.4*s,0,0,7);ctx.fill()}return true}
    for(let q=0;q<6;q++){const x=sx+(q-2.5)*1.8*s,h=(16+(q*7%5)*2)*s;ctx.strokeStyle=q%2?'#5f9a3a':'#4f8a30';ctx.lineWidth=1.3*s;ctx.beginPath();ctx.moveTo(x,sy);ctx.lineTo(x+(q-2.5)*.6,sy-h);ctx.stroke();
      ctx.fillStyle='#78b84f';ctx.beginPath();ctx.ellipse(x+(q-2.5)*.6+2*s,sy-h+2*s,2.6*s,1*s,.5,0,7);ctx.fill()}return true}
  // Mexico
  if(v<.35){ctx.fillStyle='#8a7a62';ctx.fillRect(sx-2,sy-18*s,4,18*s);ctx.fillStyle='#2f6a25';ctx.beginPath();ctx.ellipse(sx,sy-20*s,10*s,4*s,0,0,7);ctx.fill();ctx.fillStyle='#3f7f2e';ctx.beginPath();ctx.ellipse(sx-2*s,sy-22*s,7*s,2.6*s,0,0,7);ctx.fill();return true}
  if(v<.65){palm(15+v*5,(v-.5)*10);return true}
  ctx.fillStyle='#5b3a1e';ctx.fillRect(sx-1.4,sy-7*s,2.8,7*s);circ(sx,sy-13*s,8*s,'#2e6a24');circ(sx+3*s,sy-15*s,5*s,'#3a7c2c');circ(sx-3*s,sy-11*s,4*s,'#245a1e');return true;
}

/* ---- drawing the ruins ---- */
function decoVisible(vx0,vx1,vy0,vy1){
  const out=[],ex=EXP&&EXP[ME];
  for(const d of G.deco||[]){const [sx,sy]=iso(d.x,d.y);if(sx<vx0-60||sx>vx1+60||sy<vy0-30||sy>vy1+90)continue;if(ex&&!G.dead[ME]&&!ex[tIdx(d.x,d.y)])continue;out.push(d)}
  return out;
}
function drawDeco(d){
  const x=d.x,y=d.y,h=d.n*TS/2-1,[sx,sy]=iso(x,y),st='#a49a86',stD='#857b68',moss='rgba(70,110,50,.55)';
  const shade=(p,a)=>poly(p,`rgba(0,0,0,${a})`);
  switch(d.k){
    case 'pyramid':{const c=corners(x,y,h),apex=[sx,sy-h*K*1.55];poly([c[3],c[2],apex],'#dcbf86');poly([c[2],c[1],apex],'#b8975e');
      ctx.strokeStyle='rgba(120,90,50,.35)';ctx.lineWidth=.6;for(let q=1;q<7;q++){const t=q/7,a=[c[3][0]+(apex[0]-c[3][0])*t,c[3][1]+(apex[1]-c[3][1])*t],b=[c[2][0]+(apex[0]-c[2][0])*t,c[2][1]+(apex[1]-c[2][1])*t],e=[c[1][0]+(apex[0]-c[1][0])*t,c[1][1]+(apex[1]-c[1][1])*t];ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(e[0],e[1]);ctx.stroke()}break}
    case 'sphinx':{ // a lying lion body with the head raised at the front
      ctx.save();box(x+h*.15,y,h*.5,7,'#cfae72','#a98a52','#dcc08a');ctx.restore();
      const hp=up(iso(x-h*.2,y+h*.3),6);ctx.fillStyle='#c9a86a';ctx.fillRect(hp[0]-4,hp[1]-11,8,11);
      ctx.fillStyle='#3a5a8a';ctx.fillRect(hp[0]-5,hp[1]-10,2,9);ctx.fillRect(hp[0]+3,hp[1]-10,2,9);ctx.fillStyle='#e0c690';ctx.fillRect(hp[0]-3,hp[1]-8,6,6);
      ctx.fillStyle='#8a6a3e';ctx.fillRect(hp[0]-2,hp[1]-6,1.2,1);ctx.fillRect(hp[0]+.8,hp[1]-6,1.2,1);break}
    case 'obelisk':{const a=iso(x-h,y),b=iso(x+h,y-h*.3);ctx.strokeStyle='#cfc2a2';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(a[0],a[1]-2);ctx.lineTo(b[0],b[1]-2);ctx.stroke();ctx.strokeStyle='#a99c7c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(a[0],a[1]+1);ctx.lineTo(b[0],b[1]+1);ctx.stroke();ctx.fillStyle='#e2c25a';ctx.beginPath();ctx.moveTo(b[0],b[1]-5);ctx.lineTo(b[0]+5,b[1]-2);ctx.lineTo(b[0],b[1]+1);ctx.fill();const s=iso(x-h*.6,y+h*.6);ctx.fillStyle='#bdb090';ctx.fillRect(s[0]-3,s[1]-8,6,8);break}
    case 'shikhara':{poly(corners(x,y,h),stD);const top=[sx,sy-34];poly([[sx-10,sy-4],[sx-8,sy-22],[top[0],top[1]],[sx,sy+1]],'#b8805a');poly([[sx,sy+1],[top[0],top[1]],[sx+8,sy-22],[sx+10,sy-4]],'#94633f');
      ctx.strokeStyle='rgba(60,35,20,.35)';ctx.lineWidth=.7;for(let q=1;q<6;q++){ctx.beginPath();ctx.moveTo(sx-10+q*.4,sy-4-q*4);ctx.lineTo(sx,sy+1-q*5);ctx.lineTo(sx+10-q*.4,sy-4-q*4);ctx.stroke()}circ(sx,top[1]-1,2,'#d9b14a');poly([[sx-6,sy-6],[sx-3,sy-6],[sx-4,sy-12]],moss);break}
    case 'chhatri':{poly(corners(x,y,h),'#c2b49a');for(const [ox,oy] of [[-6,-1],[6,-1],[-2,3],[2,-4]]){ctx.fillStyle='#e6d6b8';ctx.fillRect(sx+ox-1,sy+oy-12,2,12)}ctx.fillStyle='#efe2c6';ctx.beginPath();ctx.ellipse(sx,sy-13,9,3.5,0,0,7);ctx.fill();ctx.fillStyle='#e9dcc0';ctx.beginPath();ctx.arc(sx,sy-15,6,Math.PI,0);ctx.fill();circ(sx,sy-21,1.4,'#d9b14a');line(sx,sy-22,sx,sy-28,'#7a5a3a',.8);poly([[sx,sy-28],[sx+5,sy-26.5],[sx,sy-25]],'#f08a20');break}
    case 'ghat':{const c=corners(x,y,h);for(let q=0;q<4;q++){const sh=q*.25;poly([c[3],c[2],[c[2][0],c[2][1]-3-q*2],[c[3][0],c[3][1]-3-q*2]].map(p=>[p[0]+sh*3,p[1]-sh]),q%2?'#c9b48e':'#b39e78')}
      ctx.fillStyle='#e8d8b8';ctx.fillRect(sx+2,sy-14,7,6);ctx.fillStyle='#d8c8a4';ctx.beginPath();ctx.arc(sx+5.5,sy-14,3.5,Math.PI,0);ctx.fill();poly([[sx+5.5,sy-21],[sx+10,sy-19.5],[sx+5.5,sy-18]],'#f08a20');line(sx+5.5,sy-21,sx+5.5,sy-14,'#6b4a2a',.7);break}
    case 'pagoda':{for(let q=0;q<3;q++){const w=h*(1-q*.24),y0=-q*13;ctx.save();ctx.translate(0,y0);box(x,y,w*.6,10,'#8a3a2e','#6f2c22','#9a4a3a');const rc=corners(x,y,w*.82).map(p=>up(p,10));poly(rc,'#45524f');const rt=corners(x,y,w*.5).map(p=>up(p,12));poly(rt,'#56635f');ctx.restore()}
      const t=[sx,sy-48];line(t[0],t[1],t[0],t[1]-7,'#c9a94a',1.2);if(d.v%2)poly([[sx+6,sy-29],[sx+11,sy-25],[sx+8,sy-22]],'rgba(60,70,70,.9)');break}
    case 'wall':{const a=corners(x,y,h);box(x,y,h*.55,10,'#9a8f78','#7d735e','#aaa08a');const t=up(iso(x,y),10);for(let q=-2;q<=2;q++){ctx.fillStyle='#8d8370';ctx.fillRect(t[0]+q*3.4-1.2,t[1]-3+q*1.7,2.4,3)}if(d.v%3===0){ctx.fillStyle='#6f8f4a';ctx.beginPath();ctx.ellipse(sx+4,sy-2,3,1.4,0,0,7);ctx.fill()}break}
    case 'terrace':{const c=corners(x,y,h);for(let q=0;q<3;q++){const k2=1-q*.3;const cc=corners(x,y,h*k2).map(p=>up(p,q*3));poly(cc,q%2?'#5f9a4a':'#6fae55');ctx.fillStyle='rgba(170,220,240,.35)';ctx.beginPath();ctx.ellipse(sx,sy-q*3-1,h*K*k2*.5,h*K*k2*.22,0,0,7);ctx.fill()}
      ctx.strokeStyle='rgba(60,100,40,.6)';ctx.lineWidth=.6;for(let q=-3;q<=3;q++){ctx.beginPath();ctx.moveTo(sx+q*4-3,sy+q*1.2-6);ctx.lineTo(sx+q*4+3,sy+q*1.2-4);ctx.stroke()}break}
    case 'steppyr':{for(let q=0;q<4;q++){ctx.save();ctx.translate(0,-q*8);box(x,y,h*(1-q*.2),8,'#9d968a','#7f786d','#b0a99c');ctx.restore()}
      const t=up(iso(x,y),32);ctx.fillStyle='#8a8378';ctx.fillRect(t[0]-5,t[1]-8,10,8);ctx.fillStyle='#3a332a';ctx.fillRect(t[0]-2,t[1]-6,4,6);ctx.fillStyle='rgba(110,30,30,.8)';ctx.fillRect(t[0]-5,t[1]-9,10,1.5);
      poly([[sx-h*K*.8,sy-4],[sx-h*K*.5,sy-6],[sx-h*K*.6,sy-1]],moss);poly([[sx,sy-2],[sx+4,sy-10],[sx+6,sy-1]],'rgba(70,110,50,.6)');break}
    case 'head':{ell(sx,sy+1,9,3.5,'rgba(0,0,0,.25)');ctx.fillStyle='#8a8578';ctx.beginPath();ctx.ellipse(sx,sy-9,8,10,0,0,7);ctx.fill();ctx.fillStyle='#77726a';ctx.beginPath();ctx.ellipse(sx,sy-15,8.5,4,0,Math.PI,0);ctx.fill();
      ctx.fillStyle='#5f5a52';ctx.fillRect(sx-4,sy-11,2.4,1.3);ctx.fillRect(sx+1.6,sy-11,2.4,1.3);ctx.fillRect(sx-1,sy-9,2,3);ctx.fillRect(sx-3,sy-5,6,1.4);poly([[sx+3,sy-3],[sx+7,sy-6],[sx+6,sy-1]],moss);break}
    case 'stela':{ell(sx,sy+1,5,2,'rgba(0,0,0,.25)');ctx.fillStyle='#958e80';ctx.fillRect(sx-3,sy-16,6,16);ctx.fillStyle='#7a7366';ctx.fillRect(sx+1,sy-16,2,16);ctx.strokeStyle='rgba(60,55,45,.6)';ctx.lineWidth=.6;for(let q=0;q<4;q++){ctx.strokeRect(sx-2,sy-14+q*3.4,3,2.4)}break}
    case 'stones':{for(let q=0;q<7;q++){const a=q/7*6.283,px=sx+Math.cos(a)*h*K*.75,py=sy+Math.sin(a)*h*K*.36;ctx.fillStyle=q%2?'#8d8a82':'#a19d94';ctx.fillRect(px-2,py-11,4,11);ctx.fillStyle='#6d6a63';ctx.fillRect(px+.8,py-11,1.2,11)}ctx.fillStyle='#a8a398';ctx.fillRect(sx-7,sy-14,14,2.6);break}
    case 'castle':{const c=corners(x,y,h);box(x,y,h*.9,12,'#8c857a','#6f685e','#9b948a');for(const p of [c[3],c[2],c[1]]){ctx.fillStyle='#857e73';ctx.fillRect(p[0]-3,p[1]-20,6,20);ctx.fillStyle='#6f685e';ctx.fillRect(p[0]-3,p[1]-22,2,2);ctx.fillRect(p[0]+1,p[1]-22,2,2)}
      ctx.fillStyle='#3a342c';ctx.fillRect(sx-2,sy-7,4,6);poly([[sx+6,sy-14],[sx+11,sy-18],[sx+12,sy-10]],'rgba(80,110,60,.6)');break}
    case 'chapel':{const c=box(x,y,h-1,12,'#efe8dc','#d4cbbb');gableRoof(x,y,h+1.5,12,7,['#7a3a2e','#6a3024','#5a2a20'],'#efe8dc');
      const t=up(c[2],12);ctx.fillStyle='#e6ddce';ctx.fillRect(t[0]-3,t[1]-16,6,16);poly([[t[0]-4,t[1]-16],[t[0],t[1]-26],[t[0]+4,t[1]-16]],'#5a6a74');ctx.fillStyle='#3a342c';ctx.fillRect(t[0]-1,t[1]-12,2,3);line(t[0],t[1]-26,t[0],t[1]-30,'#c9a94a',.8);break}
    case 'hay':{ell(sx,sy+1,6,2.2,'rgba(0,0,0,.2)');ctx.fillStyle='#d9b85a';ctx.beginPath();ctx.ellipse(sx,sy-4,5,5.5,0,Math.PI,0);ctx.fill();ctx.fillRect(sx-5,sy-4,10,4);ctx.strokeStyle='rgba(150,110,40,.6)';ctx.lineWidth=.6;for(let q=-2;q<=2;q++){ctx.beginPath();ctx.moveTo(sx+q*2,sy);ctx.lineTo(sx+q*1.6,sy-8);ctx.stroke()}break}
    case 'column':{for(const [ox,oy,hh] of [[-5,0,18],[2,-3,12],[6,2,7]]){ctx.fillStyle='#d8d2c4';ctx.fillRect(sx+ox-2,sy+oy-hh,4,hh);ctx.fillStyle='#b9b2a2';ctx.fillRect(sx+ox+.8,sy+oy-hh,1.2,hh);ctx.fillStyle='#e6e0d2';ctx.fillRect(sx+ox-3,sy+oy-hh-1.5,6,1.5)}
      ctx.fillStyle='#cfc8b8';ctx.beginPath();ctx.ellipse(sx+1,sy+5,6,1.6,.2,0,7);ctx.fill();break}
  }
}
