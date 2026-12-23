/* Hidden relics and temple magic.
   Every tribe has an ancient relic hidden near its village. Nobody can see it until a priest
   walks close enough to find it. A finished temple built next to a relic its tribe has found
   awakens temple magic for that tribe while the temple stands:
   - priests convert twice as fast
   - a priest that is attacked calls down lightning that instantly kills the attacker
     (once every 30 seconds per priest, only in self-defence: it never strikes first) */
const RELIC_FIND=45,RELIC_TEMPLE=110,ZAP_CD=30,ZAP_RANGE=260;
function placeRelics(){
  G.relics=[];G.magic={};G.relicHint={};
  for(const t of G.tribes)placeRelicFor(t);
}
function placeRelicFor(t){
  {
    const b=G.bases[t];
    for(let tries=0;tries<200;tries++){
      const a=Math.random()*6.283,r=150+Math.random()*250,x=b[0]+Math.cos(a)*r,y=b[1]+Math.sin(a)*r;   // a random distance and direction
      if(x<40||y<40||x>MW-40||y>MW-40)continue;
      const tx=tileOf(x),ty=tileOf(y);let ok=true;
      for(let j=-2;j<=2&&ok;j++)for(let i=-2;i<=2;i++){const q=tile[(ty+j)*N+tx+i];if(q!==0){ok=false;break}}
      if(!ok)continue;
      if(G.ents.some(e=>(isB(e)||isR(e))&&D(e.x,e.y,x,y)<30))continue;
      if(G.tribes.some(o=>o!==t&&D(x,y,G.bases[o][0],G.bases[o][1])<200))continue;
      if(G.deco&&decoAt(tileOf(x),tileOf(y)))continue;
      G.relics.push({id:G.relics.length,o:t,x:Math.round(x),y:Math.round(y),found:{}});break;
    }
  }
}
const relicMagic=o=>!!(G.magic&&G.magic[o]);
function relicTick(dt){
  if(!G.relics)return;
  G.relicT=(G.relicT||0)-dt;if(G.relicT>0)return;G.relicT=.5;
  const pri=G.ents.filter(e=>e.k==='pri'&&alive(e)&&!e.away&&e.o!=='n');
  for(const t of G.tribes){
    if(G.dead[t]||G.relicHint[t]||!pri.some(p=>p.o===t))continue;
    G.relicHint[t]=1;tell(t,'Legends tell of a relic hidden near your village. Only a priest can find it: send one exploring.');
  }
  // discovery: a priest within reach of a relic finds it for its tribe
  for(const r of G.relics)for(const p of pri){
    if(r.found[p.o]||D(p.x,p.y,r.x,r.y)>RELIC_FIND)continue;
    r.found[p.o]=1;emitFx({x:r.x,y:r.y,l:1.4,k:'relic'});
    tell(p.o,'Your priest found an ancient relic! Build a temple next to it to awaken temple magic.');
    if(p.o===ME)pings.push({x:r.x,y:r.y,l:1.5,c:'#ffe08a'});
  }
  // temple magic: lasts while a finished temple stands next to a found relic
  for(const t of G.tribes){
    if(G.dead[t])continue;
    const on=G.relics.some(r=>r.found[t]&&G.ents.some(e=>e.k==='temple'&&e.o===t&&e.done&&alive(e)&&D(e.x,e.y,r.x,r.y)<=RELIC_TEMPLE));
    if(on&&!G.magic[t]){G.magic[t]=1;tell(t,'Temple magic awakened! Your priests convert twice as fast and call lightning on anyone who attacks them.');
      for(const o of G.tribes)if(o!==t&&!G.dead[o])tell(o,'The '+TNAME[t]+' tribe has awakened temple magic. Beware their priests.');}
    else if(!on&&G.magic[t]){G.magic[t]=0;tell(t,'Your relic temple fell. Temple magic has faded.')}
  }
  relicAI();
}
// called each frame for every priest: strike back at whoever just hit it
function zapCheck(u){
  if(!u.hitBy)return;
  const id=u.hitBy,fresh=G.t-(u.hitT||-99)<.6;u.hitBy=0;
  if(!fresh||!relicMagic(u.o)||G.t-(u.zapT==null?-99:u.zapT)<ZAP_CD)return;
  const T=M.get(id);
  if(!T||!alive(T)||T.away||T.o===u.o||T.o==='n'||isR(T)||isAir(T)||D(u.x,u.y,T.x,T.y)>ZAP_RANGE)return; // lightning never strikes aircraft
  T.hp=0;if(isB(T))gridDirty=true;u.zapT=G.t;
  emitFx({x:T.x,y:T.y,l:.7,k:'bolt',air:isAir(T)?1:0});sfx('crash',T.x,T.y);
  tell(u.o,'Lightning struck down an attacking '+(ST[T.k].name||'enemy').toLowerCase()+'!');
  tell(T.o,'A '+TNAME[u.o]+' priest called down lightning on your '+(ST[T.k].name||'unit').toLowerCase()+'!');
}
const hitMark=(T,by)=>{if(T&&by){T.hitBy=by.id;T.hitT=G.t}};
// Computer tribes search for their relic like a player would: a spare priest walks to unexplored ground
// near the village in widening loops. The computer never reads where the relic is until one of its
// priests has actually found it (then it builds a temple beside it).
function relicAI(){
  const SEARCH={easy:40,normal:24,hard:14};
  for(const t of G.tribes){
    if(G.humans[t]||G.dead[t]||!G.ai[t])continue;
    const A=G.ai[t];if(G.t<(A.relicAt||0))continue;A.relicAt=G.t+(SEARCH[G.diff]||24)*(.8+Math.random()*.4);
    const mine=G.relics.find(q=>q.o===t),known=G.relics.find(q=>q.found[t]);
    if(!known){
      if(typeof aiSpend==='function'&&!aiSpend(t))continue;
      const p=G.ents.find(e=>e.k==='pri'&&e.o===t&&alive(e)&&(!e.cmd||e.cmd.t==='move'));if(!p)continue;
      const b=G.bases[t],ex=EXP&&EXP[t];A.sr=A.sr||150;A.sa=A.sa??Math.random()*6.283;
      let goal=null;
      for(let k=0;k<24&&!goal;k++){
        A.sa+=0.5+Math.random()*.3;if(A.sa>6.283*(1+Math.floor(A.sr/150))){A.sr=Math.min(450,A.sr+70)}
        const x=b[0]+Math.cos(A.sa)*A.sr,y=b[1]+Math.sin(A.sa)*A.sr;
        if(x<20||y<20||x>MW-20||y>MW-20||tile[tileOf(y)*N+tileOf(x)]>=2)continue;
        if(!ex||!ex[tileOf(y)*N+tileOf(x)])goal=[x,y];
      }
      if(!goal){A.sr=Math.min(450,A.sr+70);continue}
      p.cmd={t:'move',x:goal[0],y:goal[1]};continue;
    }
    if(!G.magic[t]&&!G.ents.some(e=>e.k==='temple'&&e.o===t&&D(e.x,e.y,known.x,known.y)<=RELIC_TEMPLE)&&G.res[t].w>=200){
      if(typeof aiSpend==='function'&&!aiSpend(t))continue;
      const b=spiralB('temple',t,known.x+20,known.y+20,5);
      if(b&&D(b.x,b.y,known.x,known.y)<=RELIC_TEMPLE){
        G.ents.filter(v=>v.k==='vil'&&v.o===t&&alive(v)&&(!v.cmd||v.cmd.t==='gather')).sort((a,c)=>D(a.x,a.y,b.x,b.y)-D(c.x,c.y,b.x,b.y)).slice(0,3).forEach(v=>v.cmd={t:'build',id:b.id});
      }else if(b){b.hp=0;gridDirty=true}
    }
  }
}
// ---- drawing ----
function drawRelics(vx0,vx1,vy0,vy1){
  if(!G.relics)return;
  for(const r of G.relics){
    if(!r.found[ME])continue;
    const [sx,sy]=iso(r.x,r.y);if(sx<vx0||sx>vx1||sy<vy0||sy>vy1)continue;
    const glow=.5+.5*Math.sin(G.t*2.4+r.id),mine=relicMagic(ME)&&G.ents.some(e=>e.k==='temple'&&e.o===ME&&e.done&&D(e.x,e.y,r.x,r.y)<=RELIC_TEMPLE);
    ctx.fillStyle=`rgba(255,224,138,${.18+.22*glow})`;ctx.beginPath();ctx.ellipse(sx,sy,15,7,0,0,7);ctx.fill();
    ell(sx,sy+1,6,2.6,'rgba(0,0,0,.35)');
    // stepped plinth with a floating crystal
    ctx.fillStyle='#8c8577';ctx.fillRect(sx-6,sy-3,12,3);ctx.fillStyle='#a9a291';ctx.fillRect(sx-4,sy-6,8,3);
    const fy=sy-14-glow*2.5;
    ctx.fillStyle=mine?'#9fe8ff':'#ffe08a';ctx.beginPath();ctx.moveTo(sx,fy-7);ctx.lineTo(sx+4,fy);ctx.lineTo(sx,fy+6);ctx.lineTo(sx-4,fy);ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.7)';ctx.beginPath();ctx.moveTo(sx,fy-7);ctx.lineTo(sx+1.6,fy-1);ctx.lineTo(sx-1.2,fy);ctx.closePath();ctx.fill();
    for(let i=0;i<3;i++){const a=G.t*1.5+i*2.09;circ(sx+Math.cos(a)*8,fy+Math.sin(a)*3,.9,'#fff6c8')}
  }
}
function drawRelicFx(f,sx,sy){
  if(f.k==='bolt'){
    const top=sy-260,lift=f.air?ALT:8,by=sy-lift;let x=sx,y=top;
    ctx.strokeStyle='rgba(180,220,255,.55)';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x,y);
    const pts=[];for(let i=1;i<=9;i++){const yy=top+(by-top)*i/9,xx=sx+(i<9?(Math.sin(i*7.3+f.l*40)*9):0);pts.push([xx,yy]);ctx.lineTo(xx,yy)}ctx.stroke();
    ctx.strokeStyle='#ffffff';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(x,y);for(const p of pts)ctx.lineTo(p[0],p[1]);ctx.stroke();
    ctx.fillStyle='rgba(200,230,255,.5)';ctx.beginPath();ctx.ellipse(sx,by+lift-8,20*(1-f.l)+6,(20*(1-f.l)+6)*.5,0,0,7);ctx.fill();
    return true}
  if(f.k==='relic'){const r=(1.5-f.l)*26;ctx.strokeStyle='#ffe08a';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(sx,sy,r,r*.5,0,0,7);ctx.stroke();
    ctx.fillStyle='rgba(255,240,180,.35)';ctx.fillRect(sx-2,sy-120*f.l,4,120*f.l);return true}
  return false;
}
