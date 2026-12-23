'use strict';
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
  // lean towards what is running short and away from big stockpiles
  for(const r in want)want[r]*=Math.min(3,Math.max(.25,700/((R[r]||0)+200)));
  // every 15 s, move up to 2 villagers from a big stockpile (over 1,500) to the scarcest resource
  if(G.t>(A.reW||0)){A.reW=G.t+15;
    const tot=Object.values(cnt).reduce((x,y)=>x+y,0)||1,ws=Object.values(want).reduce((x,y)=>x+y,0),
      need=Object.keys(want).sort((x,y)=>cnt[x]/tot-want[x]/ws-(cnt[y]/tot-want[y]/ws))[0],
      rich=Object.keys(want).filter(r=>r!==need&&(R[r]||0)>1500).sort((x,y)=>R[y]-R[x])[0];
    if(rich&&cnt[need]/tot<want[need]/ws-.08)vils.filter(v=>v.cmd&&v.cmd.t==='gather'&&v.cmd.r===rich).slice(0,2).forEach(v=>{if(aiSpend(o)&&autoGather(v,need)){cnt[need]++;cnt[rich]--}})}
  for(const v of vils)if(!v.cmd&&Math.random()<df.busy){
    if(!aiSpend(o))break;
    const order=Object.keys(want).sort((a,b)=>cnt[a]/want[a]-cnt[b]/want[b]);
    for(const r of order)if(autoGather(v,r)){cnt[r]++;break}
  }
  const assign=(b,n)=>vils.filter(v=>!v.cmd||v.cmd.t==='gather').sort((a,c)=>D(a.x,a.y,b.x,b.y)-D(c.x,c.y,b.x,b.y)).slice(0,n).forEach(v=>v.cmd={t:'build',id:b.id});
  const f=frame(o),toC=(a,bb=0)=>L(f,a,bb);
  // no school yet: save the wood for it before anything else, or the tribe can never leave the first age
  const saveW=!has('school').length&&!!bar&&G.t>180&&R.w<ST.school.cost.w;
  let b=null;
  if(stores.length<1&&G.t>20&&R.w>=80){const t=nearest(tc,e=>e.k==='tree',400);if(t){b=spiralB('store',o,t.x+(tc.x-t.x)*.2,t.y+(tc.y-t.y)*.2);if(b)assign(b,1)}}
  else if(stores.length<2&&G.t>140&&R.w>=80){const g=nearest(tc,e=>e.k==='gold'&&!drops.some(d=>edist(e,d)<45),400);if(g){b=spiralB('store',o,g.x+(tc.x-g.x)*.25,g.y+(tc.y-g.y)*.25);if(b)assign(b,1)}}
  // villagers walking far to drop off: put a new storehouse beside the resource they work (up to 8)
  if(!b&&stores.length>=2&&stores.length<8&&R.w>=100&&G.t>(A.storeT||0)){A.storeT=G.t+40;
    for(const r of ['g','w','f']){const far=vils.filter(v=>v.cmd&&v.cmd.t==='gather'&&v.cmd.r===r).map(v=>M.get(v.cmd.id)).filter(x=>x&&drops.length&&Math.min(...drops.map(d=>edist(x,d)))>110);
      if(far.length>=3){const x=far[0],nb=spiralB('store',o,x.x+(tc.x-x.x)*.1,x.y+(tc.y-x.y)*.1);if(nb){assign(nb,1);b=nb;break}}}}
  if(!b&&!bar&&R.w>=120&&G.t>50){const p=toC(80,-45);b=spiralB('barracks',o,p[0],p[1]);if(b)assign(b,2)}
  if(!b&&bar&&bar.done&&!tem&&R.w>=150&&G.t>df.temple){const p=toC(80,45);b=spiralB('temple',o,p[0],p[1]);if(b)assign(b,2)}
  const sch=has('school')[0];
  if(!b&&!sch&&bar&&G.t>180&&R.w>=160){const p=toC(30,-90);b=spiralB('school',o,p[0],p[1]);if(b)assign(b,2)}
  const capAge=A.spawned?Math.max(...G.tribes.filter(human).map(t=>G.age[t]||0))-1:99;
  if(!saveW)b=aiTech(o,A,R,df,b,toC,assign,has);
  if(sch&&sch.done&&!sch.q.length&&!missingStudies(o,G.age[o]||0).length&&(G.age[o]||0)<Math.min(df.maxAge,capAge)&&G.t>(A.lastAge||0)+df.ageGap){const cst=ageCost((G.age[o]||0)+1);A.saving=!(R.f>=cst.f&&R.g>=cst.g);if(!A.saving&&train(sch,1,'age')){A.lastAge=G.t;A.saving=false}}else A.saving=false;
  const towers=has('tower').length,warAny=tribes().some(t=>t!==o&&atWar(o,t));
  b=aiAir(o,A,R,df,b,toC,assign,has,warAny);
  if(!b&&!saveW&&bar&&towers<df.towers&&(warAny||G.t>240)&&R.w>=130&&R.g>=25){const p=toC(55,towers%2?-55:55);b=spiralB('tower',o,p[0],p[1]);if(b)assign(b,1)}
  const bushes=G.ents.filter(e=>e.k==='bush'&&drops.some(d=>edist(e,d)<160)).length;
  if(!b&&(!saveW||farms.length<2)&&bushes<3&&farms.length<9&&R.w>=60){const p=toC(-25,10);b=spiralB('farm',o,p[0],p[1]);if(b)assign(b,1)}
  for(const x of mine)if(isB(x)&&!x.done&&!vils.some(v=>v.cmd&&v.cmd.t==='build'&&v.cmd.id===x.id))assign(x,1);
  if(G.sea&&SEA){
    const docks=has('dock'),dock=docks.find(d=>d.done),cnt2=k=>mine.filter(e=>e.k===k).length;
    if(!docks.length&&!b&&!saveW&&G.t>150&&R.w>=100&&COAST.length){let best=COAST[0],bd=1e9;for(const id of COAST){const d=D((id%N+.5)*TS,(Math.floor(id/N)+.5)*TS,tc.x,tc.y);if(d<bd){bd=d;best=id}}b=spiralB('dock',o,(best%N+.5)*TS,(Math.floor(best/N)+.5)*TS,10);if(b)assign(b,1)}
    if(dock&&!dock.q.length&&!saveW){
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
  // at war but not under attack right now: keep saving for the next age instead of training soldiers non-stop
  const underAttack=G.t-(A.threatT??-99)<40||army.length<df.minW;
  if(bar&&bar.done&&!bar.q.length&&army.length<cap&&R.f>=110&&R.g>=20&&(!A.saving||underAttack||army.length<4))train(bar,1);
  if(tem&&tem.done&&!tem.q.length&&army.filter(a=>a.k==='pri').length<df.pri&&(!A.saving||warAny))train(tem,1);
  const threat=G.ents.find(e=>isU(e)&&e.o!==o&&e.o!=='n'&&(atWar(o,e.o)||(e.wanted&&e.wanted[o]>G.t))&&mine.some(m=>isB(m)&&D(e.x,e.y,m.x,m.y)<df.def));
  const foes=tribes().filter(t=>t!==o&&atWar(o,t));
  if(threat)A.threatT=G.t;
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
