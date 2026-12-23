'use strict';
/* Studies, housing, hospitals and the Town Center shield.
   - Every age has 3 studies. All 3 must be finished before the School can study the next age.
     Most are studied at the School; the priest studies (Mysticism, Music, Sacred texts, Art,
     Philosophy) are studied at the Temple and count toward the same 3.
   - Houses give room for your population (the Town Center houses 10). Bigger houses come with
     later ages, and older houses can be upgraded in place.
   - Units only heal once the tribe has a finished hospital; near a hospital they heal twice as fast.
   - From the Steam Age, a Town Center can raise a reflective shield: satellite beams bounce off
     and bomb damage is halved. Temples always take half damage from beams and bombs. */
const TECHS=[
  // [age, where, id, name, what it does]
  [0,'school','fire','Discover fire','+15% food from berry bushes'],
  [0,'school','flint','Flint tools','+15% wood and gold gathering'],
  [0,'school','spears','Hunting spears','Soldiers +2 attack'],
  [1,'school','casting','Copper casting','+15% gold gathering'],
  [1,'school','pottery','Pottery','Farms give 20% more food'],
  [1,'temple','mysticism','Mysticism','Priests reach 25% further'],
  [2,'school','armour','Bronze armour','Soldiers +20% health'],
  [2,'school','masonry','Masonry','Buildings +20% health'],
  [2,'temple','music','Music','Priests convert 20% faster'],
  [3,'school','forging','Iron forging','Soldiers +15% attack'],
  [3,'school','plough','Iron plough','Farms give 20% more food'],
  [3,'school','siege','Siege warfare','Soldiers deal 1.5x damage to buildings'],
  [4,'school','alphabet','Alphabet','Studies 15% faster'],
  [4,'school','maths','Mathematics','Watchtowers reach 15% further'],
  [4,'temple','texts','Sacred texts','Priests rest half as long after converting'],
  [5,'school','medicine','Medicine','Units heal twice as fast'],
  [5,'temple','art','Art','Converted units heal fully and fight 10% better'],
  [5,'temple','philosophy','Philosophy','Priests convert 25% faster'],
  [6,'school','gunpowder','Gunpowder','Soldiers and towers +20% attack'],
  [6,'school','factories','Factories','Units train 25% faster'],
  [6,'school','railways','Railways','Land units move 15% faster'],
  [7,'school','steam','Steam engine','Ships move 25% faster'],
  [7,'school','electricity','Electricity','Watchtowers +25% attack'],
  [7,'school','telegraph','Telegraph','Watchtowers see 25% further'],
  [8,'school','aero','Aerodynamics','Aircraft fly 20% faster'],
  [8,'school','radio','Radio','Bombers find targets from further away'],
  [8,'school','chutes','Parachutes','Airlifted villagers land faster'],
  [9,'school','rocketry','Rocketry','Jets fly 20% faster and further'],
  [9,'school','computers','Computers','Studies 20% faster'],
  [9,'school','orbital','Orbital mechanics','Satellite beam recharges 20% faster'],
  [10,'school','fusion','Fusion power','+25% gathering'],
  [10,'school','eshields','Energy shields','Buildings +25% health'],
  [10,'school','warp','Warp theory','Teleport recharges twice as fast']
];
// optional studies: they don't count toward the 3 per age and can be studied any time from their age on
const EXTRAS=[
  [2,'hosp','herbal','Herbal remedies','Hospitals reach 30% further'],
  [3,'hosp','surgery','Surgery','Units heal 25% faster'],
  [4,'hosp','quarantine','Quarantine','Villagers resist conversion 25% longer'],
  [6,'hosp','vaccines','Vaccines','Villagers +20% health'],
  [7,'hosp','antibiotics','Antibiotics','Soldiers +15% health'],
  [9,'hosp','nanomed','Nanomedicine','Units heal anywhere twice as fast'],
  [0,'store','husbandry','Animal husbandry','Farms +10% food'],
  [1,'store','pickling','Pickling','Villagers carry 3 more food'],
  [2,'store','milling','Milling','Farms +15% food'],
  [3,'store','irrigation','Irrigation','Farms +15% food'],
  [4,'store','rotation','Crop rotation','Farms +15% food'],
  [5,'store','breeding','Selective breeding','Farmers work 20% faster'],
  [6,'store','canning','Canning','Villagers carry 5 more food'],
  [7,'store','tractors','Tractors','Farmers work 30% faster'],
  [8,'store','dusting','Crop dusting','Farms +20% food'],
  [9,'store','greenhouse','Greenhouses','Farms +25% food'],
  [10,'store','synthetic','Synthetic food','All food +25%'],
  [1,'temple','burial','Burial rites','Priests can build monuments'],
  [2,'temple','embalming','Embalming','Monuments give 10% more health'],
  [4,'temple','ancestors','Ancestor worship','Monuments reach 40% further'],
  [1,'dock','nets','Fishing nets','Fishing boats catch 20% faster'],
  [4,'dock','fishfarm','Fish farming','Fishing boats carry 5 more fish'],
  [7,'dock','trawlers','Trawlers','Fishing boats catch 30% faster'],
  [9,'dock','sonar','Sonar','Fishing boats catch 25% faster']
];
const techKey=id=>'t_'+id;
for(const [age,at,id,name,desc] of TECHS){
  const a=Math.min(age+1,MAXAGE),c=ageCost(a),r=v=>Math.max(10,Math.round(v/3/10)*10);
  ST[techKey(id)]={name,desc,study:1,age,at,id,cost:{f:r(c.f*(age>=10?1.4:1)),g:r(c.g*(age>=10?1.4:1))},t:Math.round(ageTime(a)/2)};
}
for(const [age,at,id,name,desc] of EXTRAS){
  const c=ageCost(Math.max(1,Math.min(age+1,MAXAGE))),r=v=>Math.max(10,Math.round(v/5/10)*10);
  ST[techKey(id)]={name,desc,study:1,opt:1,age,at,id,cost:at==='store'||at==='dock'?{f:r(c.f*.6),w:r(c.f*.6)}:{f:r(c.f),g:r(c.g)},t:Math.round(ageTime(Math.max(1,Math.min(age+1,MAXAGE)))/2)};
}
TRAIN.hosp=EXTRAS.filter(t=>t[1]==='hosp').map(t=>techKey(t[2]));
TRAIN.store=EXTRAS.filter(t=>t[1]==='store').map(t=>techKey(t[2]));
TRAIN.dock=[...(TRAIN.dock||[]),...EXTRAS.filter(t=>t[1]==='dock').map(t=>techKey(t[2]))];
// optional studies this tribe could start now at this kind of building
const extrasFor=(o,at)=>EXTRAS.filter(t=>t[1]===at&&t[0]<=(G.age[o]||0)&&!has(o,t[2])).map(t=>techKey(t[2]));
const studiesOf=(age,at)=>TECHS.filter(t=>t[0]===age&&(!at||t[1]===at)).map(t=>techKey(t[2]));
TRAIN.school=['age',...TECHS.filter(t=>t[1]==='school').map(t=>techKey(t[2]))];
TRAIN.temple=['pri',...TECHS.filter(t=>t[1]==='temple').map(t=>techKey(t[2]))];
// the temple's optional studies (Burial rites, Embalming, Ancestor worship) — added after the list above is built
TRAIN.temple.push(...EXTRAS.filter(t=>t[1]==='temple').map(t=>techKey(t[2])));
const has=(o,id)=>!!(G&&G.tech&&G.tech[o]&&G.tech[o][id]);
const studied=(o,k)=>has(o,ST[k].id);
const missingStudies=(o,age)=>studiesOf(age).filter(k=>!studied(o,k));
const studying=(o,k)=>G.ents.some(b=>b.o===o&&b.q&&b.q.includes(k));
function learn(o,k,quiet){
  const id=ST[k].id;G.tech=G.tech||{};G.tech[o]=G.tech[o]||{};if(G.tech[o][id])return;G.tech[o][id]=1;
  // one-off effects on what already exists
  const grow=(f,m)=>{for(const e of G.ents)if(e.o===o&&f(e)&&e.mhp){e.mhp=Math.round(e.mhp*m);e.hp=Math.min(e.mhp,e.hp*m)}};
  if(id==='armour')grow(e=>e.k==='sol',1.2);
  if(id==='masonry')grow(isB,1.2);
  if(id==='eshields')grow(isB,1.25);
  if(id==='vaccines')grow(e=>e.k==='vil',1.2);
  if(id==='antibiotics')grow(e=>e.k==='sol',1.15);
  if(!quiet){tell(o,'Study complete: '+ST[k].name+'. '+ST[k].desc+'.');sfx('chime',null,null,o);
    const left=missingStudies(o,G.age[o]||0);if(!left.length&&(G.age[o]||0)<MAXAGE)tell(o,'All studies of the '+AGES[G.age[o]||0]+' Age are done. The School can now study the '+AGES[(G.age[o]||0)+1]+' Age.')}
  if(o===ME)ui(true);
}
// tribes that skip ahead (Easter egg, a newly settled tribe) get the studies of the ages they skipped
function grantUpTo(o,age){for(const t of TECHS)if(t[0]<age)learn(o,techKey(t[2]),1)}

/* ---- bonuses, used by the rules ---- */
function gatherMul(o,k){let m=1;
  if(k==='bush'&&has(o,'fire'))m*=1.15;
  if((k==='tree'||k==='gold')&&has(o,'flint'))m*=1.15;
  if(k==='gold'&&has(o,'casting'))m*=1.15;
  if(k==='farm'){if(has(o,'pottery'))m*=1.2;if(has(o,'plough'))m*=1.2;for(const [id,f] of [['husbandry',1.1],['milling',1.15],['irrigation',1.15],['rotation',1.15],['breeding',1.2],['tractors',1.3],['dusting',1.2],['greenhouse',1.25]])if(has(o,id))m*=f}
  if(k==='shoal'){if(has(o,'nets'))m*=1.2;if(has(o,'trawlers'))m*=1.3;if(has(o,'sonar'))m*=1.25}
  if((k==='farm'||k==='bush'||k==='shoal')&&has(o,'synthetic'))m*=1.25;
  if(has(o,'fusion'))m*=1.25;return m}
function atkOf(u){const s=ST[u.k];let a=(s.atk||0)+(u.k==='sol'&&has(u.o,'spears')?2:0);
  if(u.k==='sol'){if(has(u.o,'forging'))a*=1.15;if(has(u.o,'gunpowder'))a*=1.2}
  if(u.art)a*=1.1;return a*mult(u.o)}
function towerAtk(o){let a=ST.tower.atk*mult(o);if(has(o,'gunpowder'))a*=1.2;if(has(o,'electricity'))a*=1.25;return a}
const towerRng=o=>ST.tower.rng*(has(o,'maths')?1.15:1);
const priRng=o=>ST.pri.rng*(has(o,'mysticism')?1.25:1);
const convMul=o=>(has(o,'music')?1.2:1)*(has(o,'philosophy')?1.25:1);
const restTime=o=>has(o,'texts')?4.5:9;
function spdOf(u){const s=ST[u.k].spd;if(ST[u.k].ship)return s*(has(u.o,'steam')?1.25:1);return s*(has(u.o,'railways')?1.15:1)}
const carryCap=u=>ST[u.k].ship?15+(has(u.o,'fishfarm')?5:0):10+(u.carry&&u.carry.r==='f'?(has(u.o,'pickling')?3:0)+(has(u.o,'canning')?5:0):0);
const studyMul=o=>(has(o,'alphabet')?.85:1)*(has(o,'computers')?.8:1);
const trainMul=o=>has(o,'factories')?.75:1;
function hpBonus(k,o){if(k==='vil')return has(o,'vaccines')?1.2:1;if(k==='sol')return(has(o,'armour')?1.2:1)*(has(o,'antibiotics')?1.15:1);if(ST[k]&&ST[k].b)return(has(o,'masonry')?1.2:1)*(has(o,'eshields')?1.25:1);return 1}

/* ---- housing ---- */
const HOUSES=[
  ['hut',0,'Hut',5,{w:30},150],
  ['cottage',2,'Cottage',8,{w:50},220],
  ['townhouse',4,'Townhouse',12,{w:80,g:10},300],
  ['apartment',6,'Apartment block',20,{w:120,g:40},420],
  ['arcology',9,'Arcology',40,{w:200,g:120},600]];
const HOUSEK=HOUSES.map(h=>h[0]);
for(const [k,age,name,room,cost,hp] of HOUSES)ST[k]={hp,n:2,b:1,cost,bt:10+age,age:age||undefined,room,house:1,name};
const bestHouse=o=>{let k='hut';for(const h of HOUSES)if((G.age[o]||0)>=h[1])k=h[0];return k};
for(let i=0;i<HOUSES.length;i++){
  TRAIN[HOUSES[i][0]]=HOUSES.slice(i+1).map(h=>'up_'+h[0]);
  for(const h of HOUSES.slice(i+1))ST['up_'+h[0]]={name:'Upgrade to '+h[2],cost:h[4],t:12,age:h[1],upg:h[0]};
}
const TC_ROOM=10;
function popCap(o){if(G.legacy)return POP; // games saved before houses existed keep the old fixed limit
  let r=0;for(const e of G.ents)if(e.o===o&&e.done&&alive(e)){if(e.k==='tc')r+=TC_ROOM;else if(ST[e.k].room)r+=ST[e.k].room}return Math.min(POP,r)}

/* ---- hospital and healing ---- */
ST.hosp={hp:320,n:3,b:1,cost:{w:150,g:50},bt:25,age:2,name:'Hospital'};
SHORT.hosp='Hospital';
const HOSP_RANGE=130;
// heal rate per second as a share of max health, or 0 when this unit can't heal yet
function healRate(u){
  const H=G._hosp||(G._hosp={});
  if(H.t!==Math.floor(G.t)){H.t=Math.floor(G.t);H.by={};for(const e of G.ents)if(e.k==='hosp'&&e.done&&alive(e))(H.by[e.o]=H.by[e.o]||[]).push(e)}
  const hs=H.by[u.o];if(!hs)return 0;
  if(G.t-(u.hnT||-9)>1){u.hnT=G.t;const R=HOSP_RANGE*(has(u.o,'herbal')?1.3:1);u.hn=hs.some(h=>D(h.x,h.y,u.x,u.y)<R)?1:0}
  return(1/60)*(u.hn?2:has(u.o,'nanomed')?2:1)*(has(u.o,'medicine')?2:1)*(has(u.o,'surgery')?1.25:1);
}

/* ---- Town Center shield ---- */
ST.shield={name:'Reflective shield',cost:{w:200,g:300},t:30,age:7,upg:'shield'};
TRAIN.tc=['vil','shield'];
// share of beam/bomb damage a building takes: shielded Town Centers reflect beams and halve bombs, temples halve both
function blastShare(T,beam){if(T.k==='tc'&&T.shield)return beam?0:.5;if(T.k==='temple')return .5;return 1}

/* ---- the School and Temple queue for studies, house upgrades and the shield ---- */
function trainSpecial(b,quiet,k){
  const s=ST[k],o=b.o,say=m=>{if(!quiet)tell(o,m);return false};if(!s)return null;
  if(s.study){
    if(s.at!==b.k)return false;
    if(studied(o,k))return say(s.name+' is already studied');
    if(s.opt?(G.age[o]||0)<s.age:s.age!==(G.age[o]||0))return say(s.name+(s.opt?' needs the '+AGES[s.age]+' Age':' belongs to the '+AGES[s.age]+' Age'));
    if(studying(o,k))return say('Your tribe is already studying '+s.name);
    if(b.q.length)return say('This '+ST[b.k].name.toLowerCase()+' is busy');
    if(!canPay(o,s.cost))return say(s.name+' needs '+costTxt(s.cost));
    if(!aiPays(o))return false;pay(o,s.cost);b.q.push(k);return true}
  if(s.upg){
    if((G.age[o]||0)<(s.age||0))return say(s.name+' needs the '+AGES[s.age]+' Age');
    if(b.q.length)return say('Already upgrading');
    if(k==='shield'&&b.shield)return say('This Town Center already has a shield');
    if(!canPay(o,s.cost))return say(s.name+' needs '+costTxt(s.cost));
    if(!aiPays(o))return false;pay(o,s.cost);b.q.push(k);return true}
  return null;
}
// a finished queue item; true when handled here
function finishSpecial(b,k){
  const s=ST[k];if(!s)return false;
  if(s.study){learn(b.o,k);return true}
  if(k==='shield'){b.shield=1;tell(b.o,'Your Town Center raised a reflective shield: satellite beams bounce off and bombs do half damage.');emitFx({x:b.x,y:b.y,l:1,k:'conv',c:'#8fd8ff'});return true}
  if(s.upg){const was=ST[b.k].name,f=b.hp/b.mhp;b.k=s.upg;b.mhp=Math.round(ST[b.k].hp*mult(b.o)*hpBonus(b.k,b.o));b.hp=Math.round(b.mhp*f);
    tell(b.o,was+' upgraded to '+ST[b.k].name+' (room for '+ST[b.k].room+').');gridDirty=true;if(b.o===ME)ui(true);return true}
  return false;
}

/* ---- computer tribes: studies, houses and a hospital ---- */
function aiTech(o,A,R,df,b,toC,assign,has2){
  const ag=G.age[o]||0,sch=has2('school')[0],tem=has2('temple')[0];
  // studies first, cheapest when affordable
  for(const k of missingStudies(o,ag)){
    const at=ST[k].at==='school'?sch:tem;if(!at||!at.done||at.q.length||studying(o,k))continue;
    if(R.f>=ST[k].cost.f+60&&R.g>=ST[k].cost.g)trainSpecial(at,1,k);
  }
  // optional studies at the storehouse, dock and hospital when there is plenty to spare
  if(R.f>900&&R.w>500&&Math.random()<.3)for(const at of ['store','dock','hosp','temple']){const k=extrasFor(o,at)[0],bl=has2(at).find(x=>x.done&&!x.q.length);if(k&&bl&&canPay(o,ST[k].cost)&&!studying(o,k)){trainSpecial(bl,1,k);break}}
  // priests raise monuments once Burial rites is studied
  if(!b&&has(o,'burial')&&monumentsOf(o)<MONUMENT_MAX&&R.w>=monumentCost(o).w+100&&R.g>=monumentCost(o).g+60&&Math.random()<.15){
    const ps=G.ents.filter(e=>e.o===o&&e.k==='pri'&&alive(e)&&!e.cmd);
    if(ps.length){const a=Math.random()*6.28,p=toC(Math.cos(a)*60,Math.sin(a)*60),m=spiralB('monument',o,p[0],p[1]);if(m){ps.slice(0,2).forEach(q=>q.cmd={t:'build',id:m.id});b=m}}}
  // keep a few spare places in the houses
  const pop=popOf(o),cap=popCap(o);
  if(!b&&cap<POP&&pop>=cap-3){
    const hk=bestHouse(o),building=has2(hk).some(x=>!x.done)||HOUSEK.some(k=>has2(k).some(x=>!x.done));
    if(!building&&canPay(o,ST[hk].cost)){const n=HOUSEK.reduce((s,k)=>s+has2(k).length,0),a=(n*0.9)%6.28,p=toC(-40+Math.cos(a)*35,Math.sin(a)*70);b=spiralB(hk,o,p[0],p[1]);if(b)assign(b,1)}
  }
  // upgrade an old house now and then
  if(!b&&R.w>=250&&Math.random()<.2){const best=bestHouse(o);const old=G.ents.find(e=>e.o===o&&ST[e.k].house&&e.done&&e.k!==best&&!e.q.length);if(old)trainSpecial(old,1,'up_'+best)}
  // a hospital from the Bronze Age
  if(!b&&ag>=2&&!has2('hosp').length&&R.w>=150&&R.g>=50&&G.t>300){const p=toC(20,70);b=spiralB('hosp',o,p[0],p[1]);if(b)assign(b,2)}
  // shield the Town Center from the Steam Age
  if(ag>=7){const tc=has2('tc').find(t=>t.done&&!t.shield&&!t.q.length);if(tc&&R.w>=260&&R.g>=360)trainSpecial(tc,1,'shield')}
  return b;
}

/* ---- drawing: houses, hospital, shield ---- */
const TECHB={};
function houseDraw(b){
  const tc=TEAM[b.o],x=b.x,y=b.y,h=half(b)-1.5,ag=ageOf(b.o),st=AST[Math.min(10,ag)];
  if(b.k==='hut'){
    const [sx,sy]=iso(x,y);ell(sx,sy+1,13,6,'rgba(0,0,0,.2)');
    ctx.fillStyle='#8a6a45';ctx.beginPath();ctx.ellipse(sx,sy-3,10,5,0,0,Math.PI);ctx.fill();ctx.fillRect(sx-10,sy-9,20,6);
    poly([[sx-12,sy-8],[sx,sy-22],[sx+12,sy-8]],'#d9b66a');poly([[sx,sy-22],[sx+12,sy-8],[sx+3,sy-6]],'#c49f55');
    ctx.fillStyle='#3a2a1a';ctx.fillRect(sx-2,sy-7,4,6);line(sx,sy-22,sx,sy-26,'#6b4423',1);ctx.fillStyle=tc[0];ctx.fillRect(sx,sy-26,4,2.4);
    return}
  if(b.k==='cottage'){
    const c=walls(x,y,h,11,st,ag);door(c,11,st,.4,.6);windows(c,11,st,tc,[[.2],[.25,.7]]);
    roofBy(x,y,h,11,10,{...st,roof:'gable'},tc,st.wall[0],ag);return}
  if(b.k==='townhouse'){
    const c=walls(x,y,h-1,22,st,ag);door(c,22,st,.4,.6);windows(c,22,st,tc,[[.2,.7],[.2,.5,.8]]);
    roofBy(x,y,h-1,22,9,st,tc,st.wall[0],ag);return}
  if(b.k==='apartment'){
    const c=walls(x,y,h,36,st,ag);door(c,36,st,.42,.58);windows(c,36,st,tc,[[.15,.45,.75],[.15,.45,.75]]);
    const t=corners(x,y,h).map(p=>up(p,36));poly(t,shade(st.wall[0],-8));const r=up(iso(x,y),36);ctx.fillStyle='#55595e';ctx.fillRect(r[0]-3,r[1]-5,6,5);return}
  // arcology: a glass tower with gardens
  const c=box(x,y,h,52,'#9fc4d8','#7aa3ba');
  ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=.6;for(let k=6;k<52;k+=6){const a=up(c[3],k),q=up(c[2],k),z=up(c[1],k);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(q[0],q[1]);ctx.lineTo(z[0],z[1]);ctx.stroke()}
  for(const k of [18,34]){const a=up(c[3],k),q=up(c[2],k),z=up(c[1],k);line(a[0],a[1],q[0],q[1],'#4c8a3e',2);line(q[0],q[1],z[0],z[1],'#3d7432',2)}
  const top=corners(x,y,h).map(p=>up(p,52));poly(top,'#5aa54a');const tp=up(iso(x,y),52);circ(tp[0],tp[1]-3,3,'#3d7432');line(tp[0],tp[1]-3,tp[0],tp[1]-12,'#c7ced5',.8);
  ctx.globalAlpha=.6+.3*Math.sin(G.t*4+b.id);circ(tp[0],tp[1]-12,1.4,tc[0]);ctx.globalAlpha=1;
}
for(const k of HOUSEK)TECHB[k]=houseDraw;
TECHB.hosp=b=>{
  const tc=TEAM[b.o],x=b.x,y=b.y,h=half(b)-1.5,ag=ageOf(b.o),st=AST[Math.min(10,ag)];
  const plinth=ag>=8?'#8a9096':ag>=6?'#6e6660':'#8f8169';poly(corners(x,y,h+1),plinth);
  const st2={...st,wall:ag>=6?['#f1f3f4','#d3d8db']:['#ede6d4','#cfc6b0']};
  const c=walls(x,y,h,18,st2,ag);door(c,18,st2,.4,.6);windows(c,18,st2,tc,[[.15,.75],[.2,.5,.8]]);
  const top=roofBy(x,y,h,18,10,st,tc,st2.wall[0],ag);
  // green cross sign
  const s=fp(c[3],c[2],.5,13);ctx.fillStyle='#fff';ctx.fillRect(s[0]-4,s[1]-4,8,8);ctx.fillStyle='#2f9e57';ctx.fillRect(s[0]-1.2,s[1]-3.2,2.4,6.4);ctx.fillRect(s[0]-3.2,s[1]-1.2,6.4,2.4);
  flag(top[0],top[1],tc,b.id);
};
function drawShield(b){
  const [sx,sy]=iso(b.x,b.y),r=half(b)*K*1.25,p=.5+.5*Math.sin(G.t*2+b.id);
  ctx.save();ctx.globalAlpha=.14+.06*p;ctx.fillStyle='#8fd8ff';ctx.beginPath();ctx.ellipse(sx,sy,r,r*.5,0,Math.PI,0);ctx.ellipse(sx,sy,r,r*1.15,0,0,Math.PI,true);ctx.fill();
  ctx.globalAlpha=.5;ctx.strokeStyle='#cfefff';ctx.lineWidth=.8;ctx.beginPath();ctx.ellipse(sx,sy,r,r*1.15,0,Math.PI,0);ctx.stroke();
  ctx.globalAlpha=.25;for(let k=1;k<4;k++){ctx.beginPath();ctx.ellipse(sx,sy,r*k/4,r*1.15,0,Math.PI,0);ctx.stroke()}ctx.restore();
}

/* ---- monuments: built by priests after Burial rites; soldiers and buildings nearby get more health ---- */
ST.monument={hp:500,n:2,b:1,cost:{w:300,g:150},bt:40,age:1,name:'Monument',req:'burial'};
const MONUMENT_MAX=3,MON_RANGE=140;
// 300 wood and 150 gold in the Copper Age, a quarter more for each age after that
const monumentCost=o=>{const f=1+.25*Math.max(0,(G.age[o]||1)-1),r=v=>Math.round(v*f/10)*10;return{w:r(ST.monument.cost.w),g:r(ST.monument.cost.g)}};
const monumentsOf=o=>G.ents.filter(e=>e.o===o&&e.k==='monument'&&alive(e)).length;
const monBoost=o=>1+.15+(has(o,'embalming')?.1:0);
// once a second: soldiers and buildings near one of their tribe's finished monuments get the bonus max health
function techTick(dt){
  G.monT=(G.monT||0)-dt;if(G.monT>0)return;G.monT=1;loveTick();
  const mons={};for(const e of G.ents)if(e.k==='monument'&&e.done&&alive(e))(mons[e.o]=mons[e.o]||[]).push(e);
  for(const e of G.ents){
    if(!(e.k==='sol'||isB(e))||e.o==='n'||!e.mhp||e.k==='monument')continue;
    const ms=mons[e.o],R=MON_RANGE*(has(e.o,'ancestors')?1.4:1);
    const want=ms&&ms.some(m=>D(m.x,m.y,e.x,e.y)<R)?monBoost(e.o):1,had=e.aura||1;
    if(want!==had){e.mhp=Math.round(e.mhp/had*want);e.hp=Math.min(e.mhp,e.hp/had*want);e.aura=want===1?0:want}
  }
}
TECHB.monument=b=>{
  const tc=TEAM[b.o],x=b.x,y=b.y,[sx,sy]=iso(x,y),ag=ageOf(b.o),h=half(b)-2;
  poly(corners(x,y,h+1),ag>=7?'#8a9096':'#9a8f78');
  if(ag<=2){ // standing stones in a ring
    for(let i=0;i<6;i++){const a=i/6*6.283,px=sx+Math.cos(a)*11,py=sy+Math.sin(a)*5.5;ctx.fillStyle=i%2?'#8d8a82':'#a19d94';ctx.fillRect(px-2.2,py-14,4.4,14);ctx.fillStyle='#6d6a63';ctx.fillRect(px+.8,py-14,1.4,14)}
    ctx.fillStyle='#b5b0a5';ctx.fillRect(sx-9,sy-17,18,3);circ(sx,sy-4,2.2,tc[0]);return}
  if(ag<=4){ // stepped ziggurat
    for(let i=0;i<4;i++){ctx.save();ctx.translate(0,-8*i);box(x,y,h*(1-i*.22),8,'#b8935a','#9c7a45','#dcbb80');ctx.restore()}
    const t=up(iso(x,y),34);ctx.fillStyle=tc[0];ctx.fillRect(t[0]-3,t[1]-5,6,5);return}
  if(ag<=6){ // obelisk
    ctx.fillStyle='#b9b2a4';ctx.fillRect(sx-8,sy-5,16,5);
    poly([[sx-4,sy-5],[sx+4,sy-5],[sx+2.5,sy-46],[sx-2.5,sy-46]],'#d8cfbd');poly([[sx,sy-5],[sx+4,sy-5],[sx+2.5,sy-46],[sx,sy-46]],'#b9ae98');
    poly([[sx-2.5,sy-46],[sx+2.5,sy-46],[sx,sy-52]],'#e2c25a');ctx.fillStyle=tc[0];ctx.fillRect(sx-1.5,sy-30,3,3);return}
  if(ag<=8){ // statue on a plinth
    ctx.fillStyle='#8b8f93';ctx.fillRect(sx-8,sy-12,16,12);ctx.fillStyle='#6f7377';ctx.fillRect(sx,sy-12,8,12);
    ctx.fillStyle='#6f9c8a';ctx.fillRect(sx-3,sy-30,6,18);circ(sx,sy-33,3.2,'#6f9c8a');line(sx+3,sy-27,sx+8,sy-40,'#6f9c8a',2.2);
    poly([[sx+7,sy-44],[sx+10,sy-38],[sx+6,sy-38]],'#ffcf5a');ctx.fillStyle=tc[0];ctx.fillRect(sx-6,sy-8,12,2.4);return}
  // memorial spire of light
  poly([[sx-6,sy-2],[sx+6,sy-2],[sx+1.5,sy-60],[sx-1.5,sy-60]],'#c4ccd4');poly([[sx,sy-2],[sx+6,sy-2],[sx+1.5,sy-60],[sx,sy-60]],'#9aa4ae');
  ctx.globalAlpha=.4+.3*Math.sin(G.t*3+b.id);ctx.fillStyle='#9fe8ff';ctx.fillRect(sx-1,sy-80,2,22);ctx.globalAlpha=1;circ(sx,sy-60,2.4,tc[0]);
};
SHORT.monument='Monument';

/* ---- villagers in love: a woman and a man from different tribes who meet share a kiss,
   and the mother's tribe gains a villager for free if its houses have room ---- */
const LOVE_DIST=14,LOVE_CD=120;
function loveTick(){
  const vs=G.ents.filter(e=>e.k==='vil'&&alive(e)&&!e.away&&e.o!=='n'&&G.t>(e.loveT||0));
  for(const a of vs){if(!isFem(a)||G.t<=(a.loveT||0))continue;
    for(const m of vs){if(m.o===a.o||isFem(m)||G.t<=(m.loveT||0)||Math.abs(m.x-a.x)>LOVE_DIST||Math.abs(m.y-a.y)>LOVE_DIST||D(a.x,a.y,m.x,m.y)>LOVE_DIST)continue;
      a.loveT=m.loveT=G.t+LOVE_CD;emitFx({x:(a.x+m.x)/2,y:(a.y+m.y)/2,l:1.6,k:'heart'});
      if(popOf(a.o)<popCap(a.o)){const c=add('vil',a.o,a.x+4,a.y+4);M.set(c.id,c);autoGather(c,'f');tell(a.o,'Two villagers from different tribes fell in love: a baby joins your tribe!');if(a.o===ME)pings.push({x:a.x,y:a.y,l:1.2,c:'#ff7aa8'})}
      break}
  }
}
function drawTechFx(f,sx,sy){
  if(f.k!=='heart')return false;
  const t=1.6-f.l,y=sy-18-t*14,s=4+Math.min(1,t*3)*2;ctx.globalAlpha=Math.min(1,f.l*1.2);ctx.fillStyle='#ff5c8a';
  ctx.beginPath();ctx.moveTo(sx,y+s*.9);ctx.bezierCurveTo(sx-s*1.6,y-s*.2,sx-s*.6,y-s*1.4,sx,y-s*.45);ctx.bezierCurveTo(sx+s*.6,y-s*1.4,sx+s*1.6,y-s*.2,sx,y+s*.9);ctx.fill();ctx.globalAlpha=1;return true}
