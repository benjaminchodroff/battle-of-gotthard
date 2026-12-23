'use strict';
/* ================= late ages: airports, aircraft, satellite beam, teleporters =================
   Flight Age (8): Airport, passenger planes (airlift villagers, parachute drop) and bombers.
   Space Age (9): fighter jets with one tactical nuke per sortie; all planes fly 40% faster.
   Interstellar (10): one orbital satellite per tribe (beam recharges every 90 s), teleporter pads
   and an emergency Teleport for selected units (recharges every 60 s). */
const isAir=e=>!!(ST[e.k]&&ST[e.k].air);
const ALT=30;                         // drawn flying height in screen pixels
const SAT_COST={f:500,g:800},BEAM_CD=90,TPORT_CD=60;
const airSpd=u=>ST[u.k].spd*((G.age[u.o]||0)>=9&&u.k!=='jet'?1.4:1)*(has(u.o,'aero')?1.2:1)*(u.k==='jet'&&has(u.o,'rocketry')?1.2:1);
const ownDone=(o,k)=>G.ents.filter(e=>e.o===o&&e.k===k&&e.done&&e.hp>0);
function airHome(u){let h=null,bd=1e9;for(const e of G.ents)if(e.o===u.o&&(e.k==='airport'||e.k==='tc')&&e.done&&e.hp>0){const d=D(u.x,u.y,e.x,e.y)+(e.k==='tc'?400:0);if(d<bd){bd=d;h=e}}return h}
function fly(u,x,y,dt,reach=4){
  const dx=x-u.x,dy=y-u.y,d=Math.hypot(dx,dy);if(d<=reach)return true;
  const s=Math.min(d,airSpd(u)*dt);u.x+=dx/d*s;u.y+=dy/d*s;u.x=Math.max(2,Math.min(MW-2,u.x));u.y=Math.max(2,Math.min(MW-2,u.y));
  u.mv=1;const sx=dx-dy;if(Math.abs(sx)>.4)u.face=sx<0?-1:1;return false}
function circleHome(u,dt){const h=airHome(u);if(!h)return;const a=G.t*.5+u.id;fly(u,h.x+Math.cos(a)*34,h.y+Math.sin(a)*34,dt,2)}
function bomb(u,x,y,dmg,r,big){
  for(const e of G.ents){if(isR(e)||e.o===u.o||e.away||isAir(e)||!alive(e)||!canHit(u,e))continue;if(edist({x,y},e)<r){e.hp-=dmg*(isB(e)?blastShare(e,false):1);e.hitBy=u.id;e.hitT=G.t;if(isB(e))gridDirty=true}}
  emitFx({x,y,l:big?1.6:1,k:big?'nuke':'boom'});sfx('crash',x,y);if(big)sfx('crash',x+10,y);
}
function updAir(u,dt){
  u.mv=0;u.cd=Math.max(0,(u.cd||0)-dt);
  const s=ST[u.k],c=u.cmd,T=c&&c.id!=null?M.get(c.id):null;
  if(u.k==='plane'){planeTick(u,dt);return}
  if(c&&c.t==='move'){if(fly(u,c.x,c.y,dt))u.cmd=null;return}
  if(c&&c.t==='atk'&&(!T||!alive(T)||T.away||!canHit(u,T)||(u.k==='bomber'&&isAir(T)))){u.cmd=null;u.pass=null}
  if(u.k==='jet'&&!u.nuke&&!(u.cmd&&isAir(M.get(u.cmd.id)||{k:'vil'}))){const h=airHome(u);if(h&&fly(u,h.x,h.y,dt,10)){if(h.k==='airport')u.nuke=1}if(h&&h.k==='airport'&&!u.cmd)return}
  if(u.cmd&&u.cmd.t==='atk'){
    const T2=M.get(u.cmd.id),m=mult(u.o);
    if(u.k==='bomber'){
      if(u.pass){if(fly(u,u.pass.x,u.pass.y,dt,6))u.pass=null;return}
      const r=isB(T2)?half(T2)+4:6;
      if(fly(u,T2.x,T2.y,dt,r)&&u.cd<=0){bomb(u,T2.x,T2.y,s.atk*m,24);u.cd=s.cd;const a=Math.atan2(T2.y-u.y,T2.x-u.x)||Math.random()*6;u.pass={x:T2.x+Math.cos(a)*70,y:T2.y+Math.sin(a)*70}}
      return;
    }
    // jet
    if(!isAir(T2)&&u.nuke&&isB(T2)){if(fly(u,T2.x,T2.y,dt,half(T2)+3)){bomb(u,T2.x,T2.y,420*m,48,true);u.nuke=0;u.cmd=null}return}
    const d=D(u.x,u.y,T2.x,T2.y);
    const jr=s.rng*(has(u.o,'rocketry')?1.2:1);
    if(d>jr*.8)fly(u,T2.x,T2.y,dt);else{const a=G.t*2+u.id;fly(u,T2.x+Math.cos(a)*s.rng*.6,T2.y+Math.sin(a)*s.rng*.6,dt)}
    if(d<jr&&u.cd<=0){T2.hp-=s.atk*m;T2.hitBy=u.id;T2.hitT=G.t;u.cd=s.cd;emitAr({x:u.x,y:u.y,tx:T2.x,ty:T2.y,l:.3,L:.3,ag:9,c:'#ffe08a',air:1,tair:isAir(T2)?1:0});sfx('arrow',T2.x,T2.y)}
    return;
  }
  // idle: find targets by itself while at war
  u.scan=(u.scan||0)-dt;
  if(u.scan<=0){u.scan=.8;
    let t=null;
    // aircraft only go after what their tribe can see: watchtower radar and satellites extend this
    const sees=e=>visTo(u.o,e);
    if(u.k==='jet')t=nearest(u,e=>isAir(e)&&canHit(u,e)&&sees(e),500)||nearest(u,e=>(isU(e)||isB(e)&&e.k!=='fence')&&canHit(u,e)&&sees(e),400);
    else{const hr=has(u.o,'radio')?1.3:1;t=nearest(u,e=>isB(e)&&e.k!=='fence'&&canHit(u,e)&&sees(e),700*hr)||nearest(u,e=>isU(e)&&!isAir(e)&&canHit(u,e)&&sees(e),400*hr)}
    if(t){u.cmd={t:'atk',id:t.id};return}
  }
  circleHome(u,dt);
}
/* ---------- passenger planes ---------- */
function planeTick(p,dt){
  p.cargo=(p.cargo||[]).filter(id=>{const v=M.get(id);return v&&v.ride===p.id});
  const h=airHome(p);
  if(!p.st)p.st='idle';
  if(p.st==='idle'||p.st==='wait'){
    if(h){const a=(p.id%6)*1.05;fly(p,h.x+Math.cos(a)*12,h.y+Math.sin(a)*12,dt,1.5)}
    if(p.st==='wait'&&(!p.cargo.length)){p.st='idle';p.dest=null}
    else if(p.st==='wait'&&(G.t>=p.wt||p.cargo.length>=ST.plane.cap))p.st='go';
    return;
  }
  if(p.st==='go'){
    if(!p.dest){p.st='home';return}
    if(fly(p,p.dest.x,p.dest.y,dt,5)){
      p.cargo.forEach((id,i)=>{const v=M.get(id);if(!v)return;const a=i*2.4,r=i?6+4*Math.sqrt(i):0;dropAt(v,p.dest.x+Math.cos(a)*r,p.dest.y+Math.sin(a)*r)});
      p.cargo=[];p.dest=null;p.st='home';
    }
    return;
  }
  if(p.st==='home'){if(!h||fly(p,h.x,h.y,dt,12))p.st='idle'}
}
function dropAt(v,x,y){
  const t=nearFree(tileOf(x),tileOf(y),tileOf(x),tileOf(y),0,v.o);
  if(t){x=t[0]*TS+5;y=t[1]*TS+5}
  v.ride=0;v.away=1;v.landT=G.t+(has(v.o,'chutes')?.6:2.5);v.x=x;v.y=y;v.px=x;v.py=y;v.path=null;v.rt=null;
  emitFx({x,y,l:1.4,k:'chute',c:TEAM[v.o][0]});
}
function rideTick(u){const p=M.get(u.ride);if(!p||!alive(p)){u.hp=0;return}u.x=p.x;u.y=p.y}
/* ---------- route help: teleporter pads and airlifts, used by step() for land units ---------- */
function routeHelp(u,x,y,d,dt){
  if(u.ride)return false;
  const key=Math.round(x/25)+','+Math.round(y/25);
  if(u.rt&&u.rt.key!==key&&!u.rt.forced)u.rt=null;
  if(!u.rt&&u.rtk!==key){
    u.rtk=key;
    if(d>160&&(G.age[u.o]||0)>=10){const pads=ownDone(u.o,'tele');
      if(pads.length>=2){let A=null,B=null,da=1e9,db=1e9;for(const p of pads){const a=D(u.x,u.y,p.x,p.y),b=D(x,y,p.x,p.y);if(a<da){da=a;A=p}if(b<db){db=b;B=p}}
        if(A!==B&&da+db+20<d*.7)u.rt={m:'tp',a:A.id,b:B.id,key}}}
    if(!u.rt&&d>260&&(G.age[u.o]||0)>=8&&G.ents.some(e=>e.o===u.o&&e.k==='plane')){
      const ap=nearest(u,e=>e.o===u.o&&e.k==='airport'&&e.done);
      if(ap){const ps=ST.plane.spd*((G.age[u.o]||0)>=9?1.4:1),us=ST[u.k].spd;
        const flyT=edist(u,ap)*1.2/us+5+D(ap.x,ap.y,x,y)/ps,walkT=d*1.3/us;
        if(flyT<walkT*.75)u.rt={m:'fly',ap:ap.id,x,y,key,t0:G.t}}}
  }
  const r=u.rt;if(!r)return undefined;
  if(r.m==='tp'){
    const A=M.get(r.a),B=M.get(r.b);if(!A||!B||!alive(A)||!alive(B)||!A.done||!B.done){u.rt=null;return undefined}
    if(D(u.x,u.y,A.x,A.y)<7){tpFx(u);u.x=B.x+(Math.random()-.5)*6;u.y=B.y+(Math.random()-.5)*6;u.px=u.x;u.py=u.y;u.path=null;u.rt=null;tpFx(u);return false}
    u._rh=1;step(u,A.x,A.y,4,dt);u._rh=0;return false;
  }
  if(r.m==='fly'){
    let ap=M.get(r.ap);if(!ap||!alive(ap)||ap.o!==u.o){ap=nearest(u,e=>e.o===u.o&&e.k==='airport'&&e.done);if(!ap){u.rt=null;return undefined}r.ap=ap.id}
    if(!G.ents.some(e=>e.o===u.o&&e.k==='plane')){u.rt=null;return undefined}
    if(edist(u,ap)<=9){
      const p=G.ents.find(e=>e.o===u.o&&e.k==='plane'&&(e.st==='idle'||e.st==='wait'||!e.st)&&(e.cargo||[]).length<ST.plane.cap&&D(e.x,e.y,ap.x,ap.y)<60&&(!e.dest||D(e.dest.x,e.dest.y,r.x,r.y)<120));
      if(p){p.cargo=p.cargo||[];p.cargo.push(u.id);u.ride=p.id;u.away=1;u.path=null;if(!p.dest)p.dest={x:r.x,y:r.y};if(p.st!=='wait'){p.st='wait';p.wt=G.t+2}return false}
      if(G.t-r.t0>40){u.rt=null;return undefined}   // waited too long for a plane: walk instead
      return false;
    }
    u._rh=1;stepTo(u,ap,8,dt);u._rh=0;return false;
  }
  return undefined;
}
function tpFx(u){emitFx({x:u.x,y:u.y,l:.8,k:'conv',c:'#7fe0ff'})}
/* ---------- orders from players and the AI ---------- */
function airOp(o,op){
  if(op.a==='beam'){
    const S=G.sat[o];if(!S||G.t<S.next){tell(o,'The satellite is still recharging');return}
    let T=null,bd=22;for(const e of G.ents){if(isR(e)||e.o===o||e.away||G.dead[e.o]||!alive(e))continue;const d=edist({x:op.x,y:op.y},e);if(d<bd){bd=d;T=e}}
    if(!T){tell(o,'No target there');return}
    if(!atWar(o,T.o))declare(o,T.o);
    S.next=G.t+BEAM_CD*(has(o,'orbital')?.8:1);emitFx({x:T.x,y:T.y,l:1.5,k:'beam',c:TEAM[o][0]});sfx('fire',T.x,T.y);sfx('crash',T.x,T.y);
    // a shielded Town Center reflects the beam; unshielded ones lose half their health, temples a quarter
    if(T.k==='tc'&&T.shield){emitFx({x:T.x,y:T.y,l:1,k:'conv',c:'#8fd8ff'});tell(o,'The beam bounced off a shielded Town Center!');tell(T.o,'Your Town Center shield reflected a satellite beam.')}
    else if(T.k==='tc')T.hp-=T.mhp*.5;else if(T.k==='temple')T.hp-=T.mhp*.5;else T.hp=0;
    if(isB(T))gridDirty=true;
    if(isB(T))gridDirty=true;
    tell(T.o,'A '+TNAME[o]+' satellite beam struck your '+ST[T.k].name.toLowerCase()+'!');
    return;
  }
  if(op.a==='tport'){
    if((G.age[o]||0)<10)return;if((G.tpt[o]||0)>G.t){tell(o,'Teleport is recharging');return}
    // only onto one of your own finished teleporter pads (the one tapped, or the closest within reach of the tap)
    const pad=G.ents.filter(e=>e.o===o&&e.k==='tele'&&e.done&&alive(e)&&edist({x:op.x,y:op.y},e)<45).sort((a,b)=>edist({x:op.x,y:op.y},a)-edist({x:op.x,y:op.y},b))[0];
    if(!pad){tell(o,'Units can only teleport onto one of your teleporter pads');return}
    op={...op,x:pad.x,y:pad.y+ST.tele.n*TS*.5+6};
    const us=(op.ids||[]).map(id=>M.get(id)).filter(u=>u&&u.o===o&&isU(u)&&!isShip(u)&&!isAir(u)&&!u.ride).slice(0,40);if(!us.length)return;
    us.forEach((u,i)=>{tpFx(u);const a=i*2.4,r=i?5+4*Math.sqrt(i):0;const t=nearFree(tileOf(op.x+Math.cos(a)*r),tileOf(op.y+Math.sin(a)*r),tileOf(op.x),tileOf(op.y),0,o);if(t){u.x=t[0]*TS+5;u.y=t[1]*TS+5;u.px=u.x;u.py=u.y}u.cmd=null;u.path=null;u.rt=null;tpFx(u)});
    G.tpt[o]=G.t+TPORT_CD*(has(o,'warp')?.5:1);sfx('chime',null,null,o);return;
  }
  if(op.a==='airlift'){
    if(!G.ents.some(e=>e.o===o&&e.k==='plane')){tell(o,'Train a passenger plane at your airport first');return}
    const ap=G.ents.find(e=>e.o===o&&e.k==='airport'&&e.done);if(!ap){tell(o,'You need an airport');return}
    const us=(op.ids||[]).map(id=>M.get(id)).filter(u=>u&&u.o===o&&isU(u)&&!isShip(u)&&!isAir(u)&&!u.ride);
    us.forEach(u=>{u.cmd={t:'move',x:op.x,y:op.y};u.path=null;u.rt={m:'fly',ap:nearest(u,e=>e.o===o&&e.k==='airport'&&e.done).id,x:op.x,y:op.y,key:'L'+G.t,forced:1,t0:G.t}});
    tell(o,us.length+' heading to the airport for the flight');
  }
}
/* ---------- computer tribes ---------- */
function aiAir(o,A,R,df,b,toC,assign,has,warAny){
  const age=G.age[o]||0;if(age<8)return b;
  const ap=has('airport')[0];
  if(!ap&&!b&&R.w>=250&&R.g>=100){const p=toC(-40,-95);b=spiralB('airport',o,p[0],p[1],16);if(b)assign(b,3)}
  const n=k=>has(k).length,lim=({easy:1,normal:2,hard:3})[G.diff]||1;
  if(ap&&ap.done&&!ap.q.length){
    if(age>=10&&!G.sat[o]&&R.f>=SAT_COST.f&&R.g>=SAT_COST.g)train(ap,1,'sat');
    else if(age>=9&&n('jet')<lim&&(warAny||G.t>900))train(ap,1,'jet');
    else if(warAny&&n('bomber')<lim)train(ap,1,'bomber');
    else if(n('plane')<1&&age>=8)train(ap,1,'plane');
  }
  if(G.sat[o]&&G.t>=G.sat[o].next&&warAny){
    const foes=tribes().filter(t=>t!==o&&atWar(o,t));
    for(const k of ['airport','barracks','tower','temple','dock']){const T=G.ents.find(e=>foes.includes(e.o)&&e.k===k&&e.done);if(T){airOp(o,{a:'beam',x:T.x,y:T.y});break}}
  }
  return b;
}
/* ================= drawing ================= */
function drawAir(u){
  const [sx,sy]=iso(u.x,u.y),tc=TEAM[u.o],ag=G.age[u.o]||0;
  const lx=u._sx==null?sx:u._sx,ly=u._sy==null?sy:u._sy,mvx=sx-lx,mvy=sy-ly;
  if(Math.hypot(mvx,mvy)>.05)u._hd=Math.atan2(mvy,mvx);u._sx=sx;u._sy=sy;
  const hd=u._hd??(u.face<0?Math.PI:0),bob=Math.sin(G.t*3+u.id)*1.2,y=sy-ALT+bob;
  ctx.fillStyle='rgba(0,0,0,.22)';ell(sx,sy,u.k==='bomber'?9:7,3);
  ctx.save();ctx.translate(sx,y);ctx.rotate(hd);
  const spin=G.t*40;
  if(u.k==='plane'){
    if(ag<=8){ // propeller airliner, silver
      poly([[-1,-1],[3,-12],[6,-12],[4,-1]],'#b9c0c6');poly([[-1,1],[3,12],[6,12],[4,1]],'#cfd5da');
      ctx.fillStyle='#d9dee2';ctx.beginPath();ctx.ellipse(0,0,11,2.4,0,0,7);ctx.fill();ctx.fillStyle=tc[0];ctx.fillRect(-9,-.5,15,1);
      poly([[-11,0],[-13,-5],[-9,-1]],'#b9c0c6');for(const w of [-7,7]){circ(5,w,1.3,'#555');line(6.5,w-2.5*Math.cos(spin),6.5,w+2.5*Math.cos(spin),'rgba(40,40,40,.6)',.8)}
    }else if(ag===9){ // jet airliner, swept wings
      poly([[-3,-1],[-6,-13],[-3,-13],[3,-1]],'#e8ecef');poly([[-3,1],[-6,13],[-3,13],[3,1]],'#f4f6f8');
      ctx.fillStyle='#ffffff';ctx.beginPath();ctx.ellipse(0,0,12,2.4,0,0,7);ctx.fill();ctx.fillStyle=tc[0];ctx.fillRect(-10,-.4,18,.9);
      poly([[-12,0],[-15,-5],[-10,-1]],tc[0]);for(const w of [-6,6])ctx.fillStyle='#9aa4ad',ctx.fillRect(-3,w-1,4,2);ctx.fillStyle='#6aa9d8';ctx.fillRect(9,-1,2,2);
    }else{ // spaceplane
      poly([[12,0],[-2,-3],[-9,-10],[-8,0],[-9,10],[-2,3]],'#2c3342');poly([[12,0],[0,-1.4],[0,1.4]],tc[0]);
      circ(5,0,1.4,'#9fe3ff');ctx.globalAlpha=.7+.3*Math.random();ctx.fillStyle='#7fe0ff';ctx.beginPath();ctx.ellipse(-10,0,3,1.4,0,0,7);ctx.fill();ctx.globalAlpha=1;
    }
  }else if(u.k==='bomber'){
    if(ag<=8){ // four-engine propeller bomber, olive
      poly([[-2,-2],[3,-16],[7,-16],[5,-2]],'#5b6b3a');poly([[-2,2],[3,16],[7,16],[5,2]],'#6b7b48');
      for(const w of [-11,-6,6,11]){circ(5,w,1.4,'#2b2f35');line(6.8,w-2.6*Math.cos(spin+w),6.8,w+2.6*Math.cos(spin+w),'rgba(30,30,30,.6)',.8)}
      ctx.fillStyle='#6b7b48';ctx.beginPath();ctx.ellipse(0,0,12,3,0,0,7);ctx.fill();circ(10,0,1.6,'#9fd3ff');ctx.fillStyle=tc[0];ctx.fillRect(-5,-3,3,6);
      poly([[-12,0],[-15,-6],[-10,-1]],'#5b6b3a');poly([[-12,0],[-15,6],[-10,1]],'#5b6b3a');
    }else if(ag===9){ // stealth flying wing
      poly([[9,0],[-6,-17],[-8,-13],[-5,-8],[-8,-4],[-5,0],[-8,4],[-5,8],[-8,13],[-6,17]],'#23272e');poly([[9,0],[2,-2],[2,2]],'#3a4250');ctx.fillStyle=tc[0];ctx.fillRect(-1,-6,2,12);
    }else{ // orbital gunship
      ctx.fillStyle='#2c3342';ctx.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.lineTo(Math.cos(a)*11,Math.sin(a)*8)}ctx.closePath();ctx.fill();
      ctx.globalAlpha=.6+.4*Math.sin(G.t*6+u.id);circ(0,0,4,tc[0]);circ(0,0,2,'#fff');ctx.globalAlpha=1;for(const w of [-8,8])circ(-6,w*.7,1.5,'#7fe0ff');
    }
  }else{ // fighter jet
    if(ag<=9){poly([[11,0],[-6,-8],[-3,0],[-6,8]],'#7b8794');poly([[11,0],[-4,-2],[-4,2]],tc[0]);poly([[-5,0],[-9,-4],[-7,0],[-9,4]],'#6b7784');circ(4,0,1.4,'#9fe3ff');
      ctx.fillStyle='rgba(255,170,60,.8)';ctx.beginPath();ctx.ellipse(-6.5,0,2+Math.random(),1,0,0,7);ctx.fill();}
    else{poly([[12,0],[2,-2],[-2,-9],[-5,-8],[-3,-2],[-7,0],[-3,2],[-5,8],[-2,9],[2,2]],'#1c2029');poly([[12,0],[3,-1],[3,1]],tc[0]);circ(5,0,1.3,'#9fe3ff');
      ctx.globalAlpha=.6+.4*Math.random();ctx.fillStyle='#7fe0ff';ctx.beginPath();ctx.ellipse(-8.5,0,3,1.2,0,0,7);ctx.fill();ctx.globalAlpha=1;}
    if(u.nuke){ctx.fillStyle='#e8d64a';ctx.fillRect(-1,4,4,1.4)}
  }
  ctx.restore();
  if(u.hp<u.mhp){const w=14,f=Math.max(0,u.hp/u.mhp);ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(sx-w/2,y-12,w,2.2);ctx.fillStyle=f>.5?'#5fd35f':f>.25?'#e8c14a':'#e0533f';ctx.fillRect(sx-w/2,y-12,w*f,2.2)}
}
const AIRB={
  airport(b){
    const tc=TEAM[b.o],x=b.x,y=b.y,h=half(b)-1,ag=G.age[b.o]||0,prog=b.done?1:b.bp/ST[b.k].bt;
    poly(corners(x,y,h+1),'#59605a');poly(corners(x,y,h),'#6f7570');
    const r0=iso(x-h+3,y+h-6),r1=iso(x+h-3,y+h-6),r2=iso(x+h-3,y+h-14),r3=iso(x-h+3,y+h-14);poly([r0,r1,r2,r3],'#3c4146');
    ctx.setLineDash([3,3]);line((r0[0]+r3[0])/2,(r0[1]+r3[1])/2,(r1[0]+r2[0])/2,(r1[1]+r2[1])/2,'#f2f2e6',.8);ctx.setLineDash([]);
    if(prog<1){ctx.globalAlpha=.5}
    const st=stOf(b.o);walls(x-h/2.4,y-h/2.4,h/2.2,10*prog+2,st,ag);
    roofBy(x-h/2.4,y-h/2.4,h/2.2,10*prog+2,4,st,tc,st.wall[0],ag);
    const tw=iso(x+h/2,y-h/2);ctx.fillStyle=ag>=10?'#2b313c':'#c9ced3';ctx.fillRect(tw[0]-2.5,tw[1]-26*prog,5,26*prog);
    ctx.fillStyle='#7fd3ff';ctx.fillRect(tw[0]-4,tw[1]-30*prog,8,5);ctx.fillStyle=tc[0];ctx.fillRect(tw[0]-4,tw[1]-31*prog,8,1.5);
    if(Math.sin(G.t*4)>0)circ(tw[0],tw[1]-32*prog,1.2,'#ff5544');
    ctx.globalAlpha=1;
  },
  tele(b){
    const tc=TEAM[b.o],[sx,sy]=iso(b.x,b.y),prog=b.done?1:b.bp/ST[b.k].bt;
    poly(corners(b.x,b.y,half(b)),'#2b313c');
    ctx.strokeStyle=tc[0];ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(sx,sy,15,7.5,0,0,7);ctx.stroke();
    ctx.globalAlpha=.25+.2*Math.sin(G.t*3);ctx.fillStyle='#7fe0ff';ctx.beginPath();ctx.ellipse(sx,sy,12*prog,6*prog,0,0,7);ctx.fill();ctx.globalAlpha=1;
    if(b.done)for(let i=0;i<6;i++){const a=G.t*2+i*1.05,hh=(G.t*20+i*7)%22;circ(sx+Math.cos(a)*10,sy+Math.sin(a)*5-hh,1,'#bff0ff')}
    for(const a of [0,1.57,3.14,4.71]){const px=sx+Math.cos(a)*15,py=sy+Math.sin(a)*7.5;ctx.fillStyle='#4a5362';ctx.fillRect(px-1.5,py-7,3,7);circ(px,py-7.5,1.3,tc[0])}
  }
};
function drawAirFx(f,sx,sy){
  if(f.k==='beam'){const w=6*f.l;ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(sx-w/2,sy-900,w,900);ctx.fillStyle=f.c;ctx.globalAlpha*=.5;ctx.fillRect(sx-w*1.6,sy-900,w*3.2,900);
    ctx.beginPath();ctx.ellipse(sx,sy,30*(1.6-f.l),14*(1.6-f.l),0,0,7);ctx.fill();return true}
  if(f.k==='nuke'){const r=(1.7-f.l)*60;ctx.fillStyle='rgba(255,220,140,.5)';ctx.beginPath();ctx.ellipse(sx,sy,r,r*.5,0,0,7);ctx.fill();
    ctx.fillStyle='rgba(120,100,90,.6)';circ(sx,sy-20-(1.7-f.l)*40,14*(1.7-f.l)+4);ctx.fillRect(sx-4,sy-20-(1.7-f.l)*40,8,20+(1.7-f.l)*40);return true}
  if(f.k==='chute'){const p=1-f.l/1.4,y=sy-ALT*(1-p);ctx.fillStyle='#f4f1e6';ctx.beginPath();ctx.arc(sx,y-9,5,Math.PI,0);ctx.fill();ctx.strokeStyle='#bbb';ctx.lineWidth=.5;
    line(sx-5,y-9,sx,y-2,'#ccc',.5);line(sx+5,y-9,sx,y-2,'#ccc',.5);circ(sx,y-1.5,1.6,f.c);return true}
  return false;
}
