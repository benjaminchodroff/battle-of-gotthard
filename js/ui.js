'use strict';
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
    if(e.away||!shown(e))continue;const [ex,ey]=iso(e.x,e.y);if(Math.abs(ex-sx)>80||Math.abs(ey-sy)>90)continue;let t,d;
    if(isU(e)){t=0;d=D(sx,sy,ex,ey-(isAir(e)?ALT:isShip(e)?6:10));if(d>tol+(isShip(e)?8:0))continue}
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
function issue(op){if(typeof NET!=='undefined')NET.lastUse=Date.now();if(typeof NET!=='undefined'&&NET.role==='client')NET.sendHost({t:'op',op});else applyOp(ME,op)}
function ordList(L){if(L.length)issue({a:'ord',list:L})}
const CMDS=new Set(['move','amove','atk','conv','gather','build','repair','trade','flee','patrol','hold','post']);
function applyOp(o,op){
  if(!G||G.over||!op)return;
  if(op.a==='ord'){for(const [id,cmd] of op.list||[]){const u=M.get(id);if(!u||u.o!==o||!isU(u)||u.ride||u.k==='plane')continue;if(cmd&&!CMDS.has(cmd.t))continue;u.cmd=cmd;u.path=null;u.rt=null;u.rtk=null;u.pass=null;if(!ST[u.k].air)u.away=0}}
  else if(op.a==='train'){const b=M.get(op.b);if(b&&b.o===o)train(b,false,op.k)}
  else if(op.a==='beam'||op.a==='tport'||op.a==='airlift')airOp(o,op);
  else if(op.a==='place'){if(ST[op.k]&&ST[op.k].age&&(G.age[o]||0)<ST[op.k].age)return;
    if(op.k==='monument'&&(!has(o,'burial')||monumentsOf(o)>=MONUMENT_MAX)){tell(o,monumentsOf(o)>=MONUMENT_MAX?'You already have '+MONUMENT_MAX+' monuments':'Study Burial rites at the Temple first');return}
    const bk=op.k==='monument'?'pri':'vil',b=placeB(op.k,o,op.tx,op.ty);
    if(b){let vs=(op.vils||[]).map(id=>M.get(id)).filter(v=>v&&v.o===o&&v.k===bk);if(!vs.length){const v=nearest(b,e=>e.o===o&&e.k===bk);if(v)vs=[v]}vs.forEach(v=>v.cmd={t:'build',id:b.id})}
    else tell(o,"Can't build there");}
  else if(op.a==='fence'){let first=null,n=0;const tl=(op.tiles||[]).slice(0,40);
    // all or nothing: if any piece is blocked or the wood won't stretch, build none of it
    if(!tl.length||!tl.every(([tx,ty])=>validB('fence',tx,ty))||G.res[o].w<tl.length*ST.fence.cost.w){tell(o,'That fence can\'t be built as drawn, so nothing was built');return}
    for(const [tx,ty] of tl){const b=placeB('fence',o,tx,ty);if(b){n++;first=first||b}}
    if(first){gridDirty=true;let vs=(op.vils||[]).map(id=>M.get(id)).filter(v=>v&&v.o===o&&v.k==='vil');if(!vs.length){const v=nearest(first,e=>e.o===o&&e.k==='vil');if(v)vs=[v]}vs.forEach(v=>v.cmd={t:'build',id:first.id})}}
  else if(op.a==='rally'){const b=M.get(op.b);if(b&&b.o===o)b.rally=op.r}
  else if(op.a==='declare'){if(G.tribes.includes(op.t))startWar(o,op.t)}
  else if(op.a==='gate'){const e=M.get(op.id);if(e&&e.o===o&&e.k==='fence'&&e.done){e.open=!e.open;gridDirty=true}}
  else if(op.a==='egg'){if(String(op.code)==='2001'&&!G.dead[o]&&!mpGame()){const goal=9;if((G.age[o]||0)<goal){while((G.age[o]||0)<goal)advance(o);for(const t of G.tribes)if(t!==o)tell(t,'The '+TNAME[o]+' tribe leapt straight into the Space Age!')}}}
  else if(op.a==='del'){for(const id of (op.ids||[]).slice(0,400)){const e=M.get(id);if(e&&e.o===o&&e.k!=='tc'&&!isR(e)){e.hp=0;if(isB(e))gridDirty=true}}}
  else if(op.a==='answer')answerPend(o,op.id,op.choice,op.amt);
  else if(op.a==='demand'){if(G.tribes.includes(op.t))demandTribute(o,op.t,TRIB)}
  else if(op.a==='gift'){if(G.tribes.includes(op.t))sendGift(o,op.t)}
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
  let [x,y]=unIso(sx,sy);
  if(aim==='tport'){const pad=G.ents.filter(e=>e.o===ME&&e.k==='tele'&&e.done&&edist({x,y},e)<45).sort((a,b)=>edist({x,y},a)-edist({x,y},b))[0];
    if(!pad){msg('Tap one of your teleporter pads');return}x=pad.x;y=pad.y}
  if(aim){const k=aim;aim=null;if(k==='beam')issue({a:'beam',x,y});else issue({a:k,ids:sel.slice(),x,y});ping(x,y,k==='beam'?'#ff5544':'#7fe0ff');ui(true);return}
  const hit=pick(sx,sy),su=selU(),L=[],O=(u,c)=>{if(c)L.push([u.id,c])};
  if(hit&&hit.o===ME){
    const vs=su.filter(v=>v.k==='vil');
    if(vs.length&&isB(hit)&&!hit.done){vs.forEach(v=>O(v,{t:'build',id:hit.id}));ordList(L);ping(hit.x,hit.y,'#fff');return}
    if(vs.length&&isB(hit)&&hit.done&&hit.hp<hit.mhp&&!(hit.k==='farm'&&farmFree(hit))){vs.forEach(v=>O(v,{t:'repair',id:hit.id}));ordList(L);ping(hit.x,hit.y,'#e8b53a');msg('Repairing the '+ST[hit.k].name.toLowerCase()+' (uses a little wood)');return}
    if(vs.length&&hit.k==='farm'&&hit.done){const v=vs.find(v=>farmFree(hit,v));if(v){O(v,{t:'gather',id:hit.id,r:'f'});ordList(L);ping(hit.x,hit.y,'#fff')}else msg('That farm already has a farmer');return}
    const boats=su.filter(e=>e.k==='fish'&&e.carry),cogs=su.filter(e=>e.k==='cog');
    if(hit.k==='dock'&&hit.done&&(boats.length||cogs.length)){boats.forEach(v=>O(v,{t:'gather',id:null,r:'f'}));cogs.forEach(u=>O(u,tradeCmd(hit)));ordList(L);ping(hit.x,hit.y,'#e8b53a');if(cogs.length)msg('Trade cogs will sail to the far river mouth and back');return}
    if(vs.length&&ST[hit.k].drop&&hit.done&&vs.some(v=>v.carry)){vs.forEach(v=>{if(v.carry)O(v,{t:'gather',id:null,r:v.carry.r})});ordList(L);return}
    if(hit.k==='tc'&&hit.o===ME&&!mpGame()){const now=performance.now();eggTaps=(now-eggT<900?eggTaps:0)+1;eggT=now;if(eggTaps>=5){eggTaps=0;eggPrompt();return}}else eggTaps=0;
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
    const pri=su.filter(u=>u.k==='pri'),fighters=su.filter(u=>isAir(hit)?u.k==='jet':isShip(hit)?(u.k==='gal'||u.k==='bomber'||u.k==='jet'):(u.k==='sol'||u.k==='gal'||u.k==='vil'||u.k==='bomber'||u.k==='jet'));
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
// Fence lines snap to the map grid: a straight row, or one straight run plus a single corner (an L).
// Every piece touches the next along a side, so there are never diagonal gaps.
// buttons for the optional studies a storehouse, dock or hospital can start now (up to 3 at a time on the panel)
function extraBtns(b,btn){return extrasFor(ME,b.k).slice(0,3).map(k=>{const q=studying(ME,k);return btn('train:'+k,ST[k].name,q?'studying…':costHtml(ST[k].cost),'main'+(!q&&!b.q.length&&canPay(ME,ST[k].cost)?'':' no'),UIC.book)}).join('')}
function lineTiles(a,b){
  const [x0,y0]=a,[x1,y1]=b,dx=x1-x0,dy=y1-y0,ax=Math.abs(dx),ay=Math.abs(dy),out=[];
  const run=(fx,fy,tx,ty)=>{const sx=Math.sign(tx-fx),sy=Math.sign(ty-fy);let x=fx,y=fy;for(let k=0;k<60;k++){out.push([x,y]);if(x===tx&&y===ty)break;x+=sx;y+=sy}};
  if(ax>=ay){if(ay<=Math.max(1,ax*.25)){run(x0,y0,x1,y0);return out}run(x0,y0,x1,y0);out.pop();run(x1,y0,x1,y1);return out}
  if(ax<=Math.max(1,ay*.25)){run(x0,y0,x0,y1);return out}run(x0,y0,x0,y1);out.pop();run(x0,y1,x1,y1);return out;
}
// Show the outline right away: the nearest open spot to the selected villagers (if on screen), else the screen centre
function suggestGhost(){
  const vs=selU().filter(e=>e.k==='vil');let cx,cy;
  const [wx,wy]=unIso(cam.x,cam.y);
  if(vs.length){cx=vs.reduce((s,e)=>s+e.x,0)/vs.length;cy=vs.reduce((s,e)=>s+e.y,0)/vs.length;const [sx,sy]=iso(cx,cy);if(Math.abs(sx-cam.x)>cw/2/cam.z*.8||Math.abs(sy-cam.y)>ch/2/cam.z*.8){cx=wx;cy=wy}}else{cx=wx;cy=wy}
  const [t0,u0]=tileFor(placing,cx,cy);
  // prefer open ground in front of (below on screen) the villagers, so tall buildings don't hide the outline
  let best=null,bs=1e9;
  for(let dy=-12;dy<=12;dy++)for(let dx=-12;dx<=12;dx++){const tx=t0+dx,ty=u0+dy;if(!validB(placing,tx,ty))continue;
    const s=Math.hypot(dx,dy)-.7*(dx+dy)+(dx+dy<2?6:0);if(s<bs){bs=s;best=[tx,ty]}}
  if(!best){ghost=null;return}
  const [tx,ty]=best;ghost=placing==='fence'?{start:[tx,ty],tx,ty,tiles:[[tx,ty,true]],ok:true,hint:1}:{tx,ty,ok:canPay(ME,bcost(placing,ME))};
}
// villagers sent to build are busy: drop them from the selection so the next tap starts fresh
function busy(ids){if(ids.length){sel=sel.filter(id=>!ids.includes(id));msg(ids.length===1?'Villager is on the way to build':ids.length+' villagers are on the way to build')}ui(true)}
function placeGhost(){
  if(!placing||!ghost||placing==='fence')return;
  if(ghost.ok){const n=ST[placing].n,vs=selU().filter(e=>e.k===(placing==='monument'?'pri':'vil')).map(e=>e.id);issue({a:'place',k:placing,tx:ghost.tx,ty:ghost.ty,vils:vs});ping((ghost.tx+n/2)*TS,(ghost.ty+n/2)*TS,'#fff');placing=null;ghost=null;busy(vs)}
  else msg(canPay(ME,bcost(placing,ME))?"Can't build there, try open ground":'Not enough resources');
}
function updGhost(cx,cy){const [sx,sy]=toIso(cx,cy),[x,y]=unIso(sx,sy),[tx,ty]=tileFor(placing,x,y);if(placing==='fence'){const st=ghost&&ghost.start||[tx,ty];let w=G.res[ME].w;const tiles=lineTiles(st,[tx,ty]).slice(0,40).map(([a,b])=>{const ok=validB('fence',a,b)&&w>=5;if(ok)w-=5;return[a,b,ok]});ghost={start:st,tx,ty,tiles,ok:tiles.length&&tiles.every(t=>t[2])};return}
  ghost={tx,ty,ok:validB(placing,tx,ty)&&canPay(ME,bcost(placing,ME))}}
cv.addEventListener('pointerdown',ev=>{
  if(!running)return;
  // a new first finger means every earlier finger is gone: drop any that never reported lifting,
  // otherwise one stale point turns the next single touch into a broken "pinch"
  if(ev.isPrimary){ptr.clear();gest=null;sbox=null}
  for(const [id,p] of ptr)if(performance.now()-p.t>4000)ptr.delete(id);
  try{cv.setPointerCapture(ev.pointerId)}catch(e){}
  ptr.set(ev.pointerId,{x:ev.clientX,y:ev.clientY,t:performance.now()});
  clearTimeout(lpT);
  if(ptr.size===2){const [a,b]=[...ptr.values()];gest={k:'pinch',d:D(a.x,a.y,b.x,b.y),mx:(a.x+b.x)/2,my:(a.y+b.y)/2,z:cam.z};sbox=null;return}
  if(ptr.size>2)return;
  gest={k:'tap',x:ev.clientX,y:ev.clientY,cx:cam.x,cy:cam.y};
  if(placing){if(placing==='fence')ghost=null;updGhost(ev.clientX,ev.clientY);gest.k='place';return}
  lpT=setTimeout(()=>{if(gest&&gest.k==='tap'){gest.k='box';const p=toIso(gest.x,gest.y);sbox={x0:p[0],y0:p[1],x1:p[0],y1:p[1]};navigator.vibrate?.(15)}},380);
});
cv.addEventListener('pointermove',ev=>{
  if(!ptr.has(ev.pointerId)||!gest)return;
  ptr.set(ev.pointerId,{x:ev.clientX,y:ev.clientY,t:performance.now()});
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
      if(placing==='fence'){const t=ghost.ok?ghost.tiles.map(t=>[t[0],t[1]]):[];
        if(!ghost.ok&&ghost.tiles.length){msg(G.res[ME].w<ghost.tiles.length*5?'Not enough wood for the whole fence ('+ghost.tiles.length*5+' wood)':'Part of that fence is blocked (red), so nothing was built. Draw it again.');ghost=null;return}
        if(t.length){ghost.drawn=true;ui(true)}else msg("Can't build a fence there")}   // shown in green: Build fence to confirm, or drag again to redraw
      else if(ghost.ok){const n=ST[placing].n,vs=selU().filter(e=>e.k===(placing==='monument'?'pri':'vil')).map(e=>e.id);issue({a:'place',k:placing,tx:ghost.tx,ty:ghost.ty,vils:vs});ping((ghost.tx+n/2)*TS,(ghost.ty+n/2)*TS,'#fff');placing=null;ghost=null;busy(vs)}
      else msg(canPay(ME,bcost(placing,ME))?"Can't build there, try open ground":'Not enough resources');
      ui(true);
    }
  }
  sbox=null;gest=null;
}
cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',endPtr);cv.addEventListener('lostpointercapture',endPtr);
// belt and braces: when the last finger leaves the screen, nothing can still be held down
let fingers=0;cv.addEventListener('touchstart',e=>{fingers=e.touches.length},{passive:true});
cv.addEventListener('touchend',e=>{fingers=e.touches.length;if(!fingers)setTimeout(()=>{if(!fingers&&ptr.size){ptr.clear();if(gest&&gest.k!=='place')gest=null}},60)},{passive:true});cv.addEventListener('touchcancel',()=>{ptr.clear();gest=null;sbox=null},{passive:true});
cv.addEventListener('wheel',ev=>{ev.preventDefault();const before=toIso(ev.clientX,ev.clientY);cam.z*=Math.exp(-ev.deltaY*.0015);clampCam();const after=toIso(ev.clientX,ev.clientY);cam.x+=before[0]-after[0];cam.y+=before[1]-after[1];clampCam()},{passive:false});
cv.addEventListener('contextmenu',e=>e.preventDefault());
function mmMove(ev){const r=mm.getBoundingClientRect();cam.x=(ev.clientX-r.left-75)/MS;cam.y=(ev.clientY-r.top-4)/MS;clampCam()}
mm.addEventListener('pointerdown',ev=>{if(!running)return;mm.setPointerCapture(ev.pointerId);mmMove(ev);mm.onpointermove=mmMove});
mm.addEventListener('pointerup',()=>mm.onpointermove=null);

/* ---------- easter egg: tap your Town Center five times quickly, then enter 2001 ---------- */
// cheat codes only work in single player: they spoil multiplayer games
const mpGame=()=>typeof NET!=='undefined'&&(NET.role==='host'||NET.role==='client');
let eggTaps=0,eggT=0;
function eggPrompt(){
  const el=$('prompt');if(!el)return;el.hidden=false;lastPr='egg';
  el.innerHTML='<div class="pr"><p>The elders whisper: what year is the odyssey?</p><div class="prb"><input id="eggin" class="inp" inputmode="numeric" maxlength="6" style="flex:2 1 0;min-width:0;margin:0" placeholder="Code"><button id="eggok">Enter</button><button id="eggx">Cancel</button></div></div>';
  const close=()=>{el.innerHTML='';el.hidden=true;lastPr=null};
  $('eggin').focus();
  $('eggok').onclick=()=>{const v=$('eggin').value.trim();close();if(v==='2001')issue({a:'egg',code:v});else msg('Nothing happens.')};
  $('eggx').onclick=close;
}
/* ================= panel ================= */
let aim=null,lastHtml='',idleI=0,focusT=null,lastPr=null,delAsk=false;
function ui(force){
  if(!G)return;
  const R=G.res[ME]||{f:0,w:0,g:0};
  const fmt=v=>v>=1e5?Math.floor(v/1e3)+'k':v>=1e4?(Math.floor(v/100)/10).toFixed(1)+'k':Math.floor(v);   // 12.3k keeps the top bar from crowding
  $('rf').textContent=fmt(R.f);$('rw').textContent=fmt(R.w);$('rg').textContent=fmt(R.g);
  {const pp=peopleOf(ME),pc=popCap(ME);$('rp').textContent=pp+'/'+pc;$('rp').style.color=pp>pc?'#ff6b5e':''}   // red when lost houses leave more people than room
  const wars=G.tribes.filter(t=>t!==ME&&!G.dead[t]&&atWar(ME,t)).length;
  $('dip').classList.toggle('war',wars>0);
  const ents=sel.map(id=>M.get(id)).filter(Boolean),one=ents.length===1?ents[0]:null;
  let txt=AGES[G.age&&G.age[ME]||0]+' Age · tap to select, drag to look around, hold and drag to select a group',h='';
  if(focusT&&(G.dead[focusT]||ents.length))focusT=null;
  renderPrompts();
  const btn=(a,label,sub,cls,ic)=>`<button data-a="${a}" class="${cls||''}" aria-label="${label}">${ic||''}<span>${label}</span>${sub?`<small>${sub}</small>`:''}</button>`;
  const bb=k=>btn('build:'+k,SHORT[k]||ST[k].name,costHtml(bcost(k,ME)),'main'+(canPay(ME,bcost(k,ME))?'':' no'),iconImg(k));
  if(placing){
    txt=placing==='fence'?(ghost&&ghost.drawn?'Check the fence line, then tap Build fence. Drag again to redraw it':'Drag along the ground to draw a fence line (5 wood per piece)'):'Drag to position the '+ST[placing].name.toLowerCase()+', lift your finger to place it';
    if(placing!=='fence'&&ghost&&ghost.ok)txt='Drag to move the '+ST[placing].name.toLowerCase()+' or tap Build here';
    h=(placing!=='fence'?btn('placeok','Build here','','main'+(ghost&&ghost.ok?'':' no'),UIC.hammer):btn('fenceok','Build fence',ghost&&ghost.drawn?costHtml({w:ghost.tiles.length*ST.fence.cost.w}):'','main'+(ghost&&ghost.drawn&&ghost.ok?'':' no'),UIC.hammer))+btn('cancel','Cancel','','main',UIC.x);
  }else if(one&&isB(one)){
    txt=ST[one.k].name+(one.done?' · '+Math.ceil(one.hp)+'/'+one.mhp+' HP':' · under construction');
    if(one.done&&one.o===ME&&one.k==='fence')h+=btn('gate',one.open?'Close gate':'Open gate',one.open?'anyone can pass':'',"main",iconImg('fence'));
    if(one.done&&one.o===ME)h+=btn('repair','Repair',one.hp<one.mhp?'':'Full health','main'+(one.hp<one.mhp?'':' no'),UIC.hammer); // greyed out until it is damaged
    if(one.done&&one.o===ME&&(one.k==='school'||one.k==='temple')){const ag0=G.age[ME]||0,a=ag0+1,busy=one.q.length,miss=missingStudies(ME,ag0);
      // this age's studies (done ones show a tick), then the next age once all 3 are done
      for(const k of studiesOf(ag0,one.k)){const dn=studied(ME,k),q=studying(ME,k);h+=btn('train:'+k,ST[k].name,dn?'✓ done':q?'studying…':costHtml(ST[k].cost),'main'+(!dn&&!q&&!busy&&canPay(ME,ST[k].cost)?'':' no'),UIC.book)}
      if(one.k==='school'&&a<=MAXAGE)h+=btn('train:age',AGES[a]+' Age',miss.length?miss.length+' studies left':costHtml(ageCost(a)),'main'+(!busy&&!miss.length&&canPay(ME,ageCost(a))?'':' no'),UIC.book);
      if(one.k==='temple')h+=btn('train:pri',ST.pri.name,costHtml(ST.pri.cost),'main'+(canPay(ME,ST.pri.cost)?'':' no'),iconImg('pri'));
      if(one.k==='temple')h+=extraBtns(one,btn);
      const cur=busy?ST[one.q[0]]:null;
      txt+=cur?' · studying '+(one.q[0]==='age'?'the '+AGES[a]+' Age':cur.name):one.k==='school'?(a>MAXAGE?(miss.length?' · '+miss.length+' studies left':' · final age reached'):miss.length?' · finish this age\'s studies to reach the '+AGES[a]+' Age':' · ready to study the '+AGES[a]+' Age'):' · priests and priest studies';
      const lastSt=busy&&cur&&cur.desc?cur.desc:null;if(lastSt)txt+=' ('+lastSt+')'}
    else if(one.done&&one.o===ME&&ST[one.k].house){const best=bestHouse(ME),up='up_'+best;
      txt+=' · room for '+ST[one.k].room;
      if(best!==one.k&&ST[up])h+=btn('train:'+up,'To '+ST[best].name.toLowerCase(),costHtml(ST[up].cost),'main'+(!one.q.length&&canPay(ME,ST[up].cost)?'':' no'),UIC.hammer);
      if(one.q.length)txt+=' · upgrading'}
    else if(one.done&&one.o===ME&&one.k==='tc'){h+=btn('train:vil',SHORT.vil,costHtml(ST.vil.cost),'main'+(canPay(ME,ST.vil.cost)?'':' no'),iconImg('vil'));
      if((G.age[ME]||0)>=7&&!one.shield)h+=btn('train:shield','Shield',costHtml(ST.shield.cost),'main'+(!one.q.includes('shield')&&canPay(ME,ST.shield.cost)?'':' no'),UIC.sat);
      txt+=(one.shield?' · shielded':'')+(one.q.length?' · training '+one.q.length:'')+' · houses '+TC_ROOM+' · tap the map to set a rally point'}
    else if(one.done&&one.o===ME&&one.k==='hosp'){h+=extraBtns(one,btn);txt+=(one.q.length?' · studying '+ST[one.q[0]].name:' · your units heal anywhere, twice as fast nearby')}
    else if(one.done&&one.o===ME&&one.k==='store'){h+=extraBtns(one,btn);txt+=one.q.length?' · studying '+ST[one.q[0]].name:extrasFor(ME,'store').length?' · farming studies':''}
    else if(one.done&&one.k==='airport'){const ag=G.age[ME]||0;for(const k of ['plane','bomber','jet'])if(ag>=ST[k].age)h+=btn('train:'+k,SHORT[k]||ST[k].name,costHtml(ST[k].cost),'main'+(canPay(ME,ST[k].cost)?'':' no'),iconImg(k));
      if(ag>=10&&!G.sat[ME])h+=btn('train:sat','Satellite',costHtml(SAT_COST),'main'+(canPay(ME,SAT_COST)&&!one.q.includes('sat')?'':' no'),UIC.sat);
      txt+=(one.q.length?' · building '+one.q.length:'')+(ag<9?' · jets come in the Space Age':'')}
    else if(one.done&&TRAIN[one.k]){for(const k of TRAIN[one.k])if(!ST[k].study)h+=btn('train:'+k,SHORT[k]||ST[k].name,costHtml(ST[k].cost),'main'+(canPay(ME,ST[k].cost)?'':' no'),iconImg(k));if(one.o===ME)h+=extraBtns(one,btn);txt+=(one.q.length?' · training '+one.q.length:'')+' · tap the map to set a rally point'}
    if(one.k==='farm')txt+=one.done?(farmFree(one)?' · no farmer':' · being farmed'):'';
  }else if(ents.length){
    const n={vil:0,sol:0,pri:0,fish:0,cog:0,gal:0};ents.forEach(e=>n[e.k]=(n[e.k]||0)+1);
    txt=Object.keys(n).filter(k=>n[k]).map(k=>n[k]+' '+ST[k].name.toLowerCase()+(n[k]>1?'s':'')).join(', ');
    if(one&&one.k==='pri'&&one.faith>0)txt+=' · resting before next conversion';
    if(one&&one.k==='pri'&&G.magic&&G.magic[one.o]){const w=Math.ceil(30-(G.t-(one.zapT==null?-99:one.zapT)));txt+=w>0?' · lightning in '+w+' s':' · lightning ready'}
    if(n.vil)txt+=' · tap a damaged building to repair it';
    const ag=G.age[ME]||0;
    if(n.vil)h+=bb(bestHouse(ME))+bb('farm')+bb('store')+(G.sea?bb('dock'):'')+bb('fence')+'<i class="br"></i>'+bb('barracks')+bb('temple')+bb('tower')+bb('school')+(ag>=2?bb('hosp'):'')+(ag>=8?'<i class="br"></i>'+bb('airport')+(ag>=10?bb('tele'):''):'');
    if(n.pri&&has(ME,'burial')){h+=bb('monument');txt+=' · priests can raise monuments ('+monumentsOf(ME)+'/'+MONUMENT_MAX+')'}
    if(n.cog)txt+=' · tap your dock to start a trade route';
  }
  if(focusT&&!placing&&!ents.length){const t=focusT,g=Math.floor(R.g);
    txt=TNAME[t]+' tribe · '+AGES[G.age[t]||0]+' Age · '+mood(ME,t)+(atWar(ME,t)?' · gifts add up until they agree to peace':'');
    const gd=a=>`<b style="color:${RESC.g}">●</b>${a}`;
    h+=btn('dem:50','Demand',gd(TRIB),'main',UIC.hand)+btn('gift:50','Gift',gd(TRIB),'main'+(g>=TRIB?'':' no'),UIC.gift);
  }
  const own=ents.filter(e=>e.o===ME&&e.k!=='tc');
  if(aim){txt=aim==='beam'?'Tap the target for the satellite beam':aim==='tport'?'Tap one of your teleporter pads to send the selected units there':'Tap where the plane should drop them';h=btn('aimx','Cancel','','main',UIC.x);}
  else
  if(delAsk&&delAsk===sel.join(',')&&own.length&&!placing){
    const n=own.length,what=n===1?ST[own[0].k].name.toLowerCase():n+' '+(new Set(own.map(e=>e.k)).size===1?ST[own[0].k].name.toLowerCase()+'s':'items');
    txt='Delete '+(n===1?'this '+what:'these '+what)+'? This cannot be undone.';
    h=btn('delyes','Delete','','main warn',UIC.trash)+btn('delno','Keep','','main',UIC.x);
  }else if(!placing){delAsk=false;
    const vilSel=ents.some(e=>e.k==='vil');
    h+='<i class="br"></i>';
    if(!vilSel)h+=btn('army','Army','','u',UIC.swords)+btn('pris','Priests','','u',iconImg('pri'));
    h+=btn('idle','Idle','','u',iconImg('vil'));
    if(!sel.length)h+=btn('home','Home','','u',iconImg('tc'));
    if(!sel.length&&G.sat&&G.sat[ME]){const left=Math.ceil(G.sat[ME].next-G.t);h+=btn('beam','Beam',left>0?left+'s':'Ready','u'+(left>0?' no':''),UIC.sat)}
    const land=ents.filter(e=>e.o===ME&&isU(e)&&!isShip(e)&&!isAir(e));
    const troops=ents.filter(e=>e.o===ME&&e.k==='sol');
    if(troops.length)h+=btn('patrol','Patrol','','u',iconImg('tower'))+btn('hold','Hold','','u',iconImg('sol'));
    if(land.length&&G.ents.some(e=>e.o===ME&&e.k==='plane')&&G.ents.some(e=>e.o===ME&&e.k==='airport'&&e.done))h+=btn('airlift','Airlift','','u',iconImg('plane'));
    if(land.length&&(G.age[ME]||0)>=10){const left=Math.ceil((G.tpt&&G.tpt[ME]||0)-G.t),pads=G.ents.some(e=>e.o===ME&&e.k==='tele'&&e.done);h+=btn('tport','Teleport',!pads?'no pads':left>0?left+'s':'','u'+(left>0||!pads?' no':''),UIC.tp)}
    if(sel.length)h+=btn('clear','Clear','','u',UIC.x)+(own.length?btn('del','Delete','','u',UIC.trash):'');
  }
  $('itxt').textContent=txt;
  if(force||h!==lastHtml){lastHtml=h;$('btns').innerHTML=h}
}
function renderPrompts(){
  const el=$('prompt');if(!el||lastPr==='egg')return;
  const list=(G.pend||[]).filter(p=>p.who===ME),g=Math.floor((G.res[ME]||{}).g||0);
  const key=list.map(p=>p.id+':'+Math.ceil(p.until-G.t)+':'+(g>=(p.amt||0))).join('|');
  if(key===lastPr)return;lastPr=key;
  el.hidden=!list.length;
  el.innerHTML=list.map(p=>{const n=TNAME[p.a],m=TNAME[p.b],left=Math.max(0,Math.ceil(p.until-G.t));let t='',b='';
    const B=(ch,label,amt,dis)=>`<button data-pid="${p.id}" data-ch="${ch}" data-amt="${amt||0}" ${dis?'disabled':''}>${label}</button>`;
    if(p.kind==='ask'){t=`The <b style="color:${TEAM[p.a][0]}">${n}</b> tribe demands <b>${p.amt} gold</b> in tribute. Refuse, and they may declare war.`;b=B('pay','Pay '+p.amt,0,g<p.amt)+B('no','Refuse')}
    else if(p.kind==='offer'){t=`The <b style="color:${TEAM[p.b][0]}">${m}</b> tribe offers <b>${p.amt} gold</b> to avoid war.`;b=B('accept','Accept')+B('no','Declare war')}
    else if(p.kind==='plea'){t=`The <b style="color:${TEAM[p.a][0]}">${n}</b> tribe is about to declare war. Offer them tribute?`;b=[TRIB].map(a=>B('offer',a+' gold',a,g<a)).join('')+B('no','No')}
    else if(p.kind==='demand'){t=`The <b style="color:${TEAM[p.a][0]}">${n}</b> tribe demands <b>${p.amt} gold</b>.`;b=B('pay','Pay',0,g<p.amt)+B('no','Refuse')}
    else if(p.kind==='fate'){t=`Your Town Center is falling to the <b style="color:${TEAM[p.b][0]}">${m}</b> tribe. Choose your fate: <b>fight to the death</b> (they seize your ${g} gold, everything else is destroyed) or <b>surrender</b> (your thieves flee with the gold; they take your Town Center, houses and women).`;b=B('fight','Fight to the death')+B('surrender','Surrender')}
    return `<div class="pr"><p>${t} <span class="left">${left}s</span></p><div class="prb">${b}</div></div>`}).join('');
}
document.addEventListener('click',ev=>{const b=ev.target.closest('#prompt button');if(!b||!b.dataset.pid)return;issue({a:'answer',id:+b.dataset.pid,choice:b.dataset.ch,amt:+b.dataset.amt});lastPr=null;b.closest('.pr').remove();if(!$('prompt').children.length)$('prompt').hidden=true;
  if(!NET.role||NET.role==='host')setTimeout(()=>ui(true),0)});
function centerOn(e){const [sx,sy]=iso(e.x,e.y);cam.x=sx;cam.y=sy;clampCam()}
$('btns').addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b||!running)return;
  const [a,arg]=b.dataset.a.split(':');
  if(a==='train'){const e=M.get(sel[0]);if(e)issue({a:'train',b:e.id,k:arg})}
  else if(a==='build'){if(canPay(ME,ST[arg].cost)){placing=arg;ghost=null;suggestGhost()}else msg('Need '+costTxt(ST[arg].cost))}
  else if(a==='placeok'){placeGhost()}
  else if(a==='fenceok'){if(!(ghost&&ghost.drawn&&ghost.ok))return;const t=ghost.tiles.map(t=>[t[0],t[1]]),vs=selU().filter(e=>e.k==='vil').map(e=>e.id);issue({a:'fence',tiles:t,vils:vs});placing=null;ghost=null;busy(vs)}
  else if(a==='gate'){const f=M.get(sel[0]);if(f&&f.k==='fence'){issue({a:'gate',id:f.id});msg(f.open?'Gate closed':'Gate open: anyone can pass until you close it');ping(f.x,f.y,'#fff')}}
  else if(a==='cancel'){placing=null;ghost=null}
  else if(a==='dem'&&focusT){issue({a:'demand',t:focusT,amt:+arg})}
  else if(a==='gift'&&focusT){issue({a:'gift',t:focusT,amt:+arg})}
  else if(a==='repair'){const b2=M.get(sel[0]);if(b2&&b2.hp>=b2.mhp){msg('The '+ST[b2.k].name.toLowerCase()+' is at full health');return}if(b2){const vs=G.ents.filter(v=>v.o===ME&&v.k==='vil').sort((p,q)=>(p.cmd?1:0)-(q.cmd?1:0)||D(p.x,p.y,b2.x,b2.y)-D(q.x,q.y,b2.x,b2.y)).slice(0,2);if(vs.length){ordList(vs.map(v=>[v.id,{t:'repair',id:b2.id}]));msg('Two villagers are on their way to repair it')}else msg('No villagers to repair it')}}
  else if(a==='army'){sel=G.ents.filter(e=>e.o===ME&&e.k==='sol').map(e=>e.id);focusT=null;if(!sel.length)msg('No soldiers yet')}
  else if(a==='pris'){sel=G.ents.filter(e=>e.o===ME&&e.k==='pri').map(e=>e.id);focusT=null;if(!sel.length)msg('No priests yet. Train them at a temple.')}
  else if(a==='del'){delAsk=sel.join(',')}
  else if(a==='beam'){if(G.sat[ME]&&G.t>=G.sat[ME].next){aim='beam';sel=[]}else msg('The satellite is recharging')}
  else if(a==='airlift'){aim='airlift'}
  else if(a==='patrol'){const L=selU().filter(e=>e.k==='sol').map(e=>[e.id,{t:'patrol'}]);if(!patrolRoute(ME)){msg('Build at least one watchtower to patrol');return}ordList(L);msg(L.length+(L.length>1?' soldiers':' soldier')+' on patrol between your watchtowers')}
  else if(a==='hold'){const L=selU().filter(e=>e.k==='sol').map(e=>[e.id,{t:'hold'}]);ordList(L);msg('Holding position: they will only strike enemies within reach')}
  else if(a==='tport'){if(!G.ents.some(e=>e.o===ME&&e.k==='tele'&&e.done))msg('Build a teleporter pad first');else if((G.tpt[ME]||0)<=G.t)aim='tport';else msg('Teleport is recharging')}
  else if(a==='aimx'){aim=null}
  else if(a==='delno'){delAsk=false}
  else if(a==='delyes'){const ids=sel.filter(id=>{const e=M.get(id);return e&&e.o===ME&&e.k!=='tc'});if(ids.length)issue({a:'del',ids});delAsk=false;sel=[]}
  else if(a==='idle'){const idle=G.ents.filter(e=>e.o===ME&&e.k==='vil'&&!e.cmd);focusT=null;if(idle.length){sel=idle.map(v=>v.id);centerOn(idle[idleI++%idle.length]);msg(idle.length+' idle villager'+(idle.length>1?'s':'')+' selected')}else msg('No idle villagers')}
  else if(a==='home'){const t=G.ents.find(e=>e.o===ME&&e.k==='tc');if(t){centerOn(t);sel=[t.id]}}
  else if(a==='clear'){sel=[];focusT=null}
  ui(true);
});

