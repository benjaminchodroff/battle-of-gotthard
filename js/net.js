'use strict';
/* ================= multiplayer =================
   Phones talk directly over WebRTC data channels. Pairing swaps two codes (offer from the host, reply from the guest)
   by QR code, AirDrop/Messages share, or copy-paste. The host phone runs the whole game; guests send their orders to it
   and receive a stream of world updates. Nothing goes through a server, so a shared Wi-Fi or hotspot is enough. */
const NET={role:null,name:'',gid:'',peers:[],ev:[],game:null,phase:null,last:new Map(),hostPeer:null,chat:[],sendT:0,pingT:0,seenT:0,
  settings:{diff:'easy',size:'medium',ai:0},wake:null,cd:0,toldDead:0,pairing:null};
const ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'}]};
NET.logs=[];
function nlog(t){const s=Math.round(performance.now()/100)/10;NET.logs.push(s+'s '+t);if(NET.logs.length>40)NET.logs.shift();const l=$('nlog');if(l)l.textContent=NET.logs.join('\n')}
const logBox=()=>`<details style="margin-top:10px"><summary class="dd" style="cursor:pointer">Connection details</summary><pre id="nlog" class="dd" style="white-space:pre-wrap;font-size:11px;max-height:160px;overflow:auto">${esc(NET.logs.join('\n'))}</pre></details>`;
function candSummary(sdp){const c={host:0,mdns:0,srflx:0,relay:0};for(const l of String(sdp).split('\n')){if(!/^a=candidate/.test(l))continue;const t=(l.match(/typ (\w+)/)||[])[1];if(t==='host'){if(/\.local /.test(l))c.mdns++;else c.host++}else if(c[t]!=null)c[t]++}return 'local '+c.host+', hidden local '+c.mdns+', internet '+c.srflx}
// Safari only shares a phone's real Wi-Fi address with WebRTC after the page has camera access.
// Without it, phones rely on hidden ".local" names, which often fail on hotspots, so ask for the camera once up front.
NET.primed=false;
async function primeNet(){if(NET.primed)return;NET.primed=true;try{const st=await navigator.mediaDevices.getUserMedia({video:true});st.getTracks().forEach(t=>t.stop());nlog('camera allowed, using real Wi-Fi addresses')}catch(e){nlog('camera not allowed, falling back to hidden addresses')}}
function watchPc(peer,pc,who){
  pc.oniceconnectionstatechange=()=>{nlog(who+' link: '+pc.iceConnectionState);if(pc.iceConnectionState==='connected'||pc.iceConnectionState==='completed')linkType(pc,who);updPairStatus(pc.iceConnectionState)};
  pc.onconnectionstatechange=()=>{const s=pc.connectionState;nlog(who+' connection: '+s);if(s==='failed'||s==='closed'){if(peer.connected)lost(peer);else updPairStatus('failed')}};
}
async function linkType(pc,who){try{const st=await pc.getStats();let pair=null;st.forEach(r=>{if(r.type==='candidate-pair'&&(r.selected||r.nominated&&r.state==='succeeded'))pair=r});if(!pair)return;const l=st.get(pair.localCandidateId),r=st.get(pair.remoteCandidateId);nlog(who+' route: '+(l&&l.candidateType)+' to '+(r&&r.candidateType)+((l&&l.candidateType)==='host'&&(r&&r.candidateType)!=='srflx'?' (direct on this network)':''))}catch(e){}}
function updPairStatus(s){const b=$('pst');if(!b)return;b.textContent=s==='failed'?"Couldn't connect. Check both phones are on the same Wi-Fi or hotspot, then tap Reconnect or Add a player again.":s==='connected'||s==='completed'?'Connected. Joining…':s==='checking'?'Finding each other on the network…':s==='disconnected'?'Connection is unsteady, still trying…':''}
const SLOTS=['p','e1','e2','e3'];
const mpSupported=()=>typeof RTCPeerConnection!=='undefined'||(!!relayBase()&&typeof WebSocket!=='undefined');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- pairing codes ---------- */
async function packCode(obj){
  let bytes=new TextEncoder().encode(JSON.stringify(obj)),z=0;
  if(window.CompressionStream){try{const s=new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));bytes=new Uint8Array(await new Response(s).arrayBuffer());z=1}catch(e){}}
  let b='';for(const x of bytes)b+=String.fromCharCode(x);
  return 'GOT'+z+btoa(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
async function unpackCode(code){
  code=String(code||'').replace(/\s+/g,'');const i=code.indexOf('GOT');if(i<0)throw new Error('That is not a Battle of Gotthard code');code=code.slice(i);
  const z=code[3]==='1',b=atob(code.slice(4).replace(/-/g,'+').replace(/_/g,'/'));let bytes=Uint8Array.from(b,c=>c.charCodeAt(0));
  if(z){const s=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));bytes=new Uint8Array(await new Response(s).arrayBuffer())}
  return JSON.parse(new TextDecoder().decode(bytes));
}
function iceDone(pc){return new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,4000);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})})}

/* ---------- connections ---------- */
function wire(peer,dc){
  peer.dc=dc;peer.ck={};
  dc.onopen=()=>{peer.connected=true;peer.seen=performance.now();peer.everOn=true;nlog('data channel open');if(NET.role==='client')rawSend(peer,{t:'hello',name:NET.name,gid:NET.gid,slot:NET.mySlot});};
  dc.onmessage=e=>{peer.seen=performance.now();let d;try{d=JSON.parse(e.data)}catch(x){return}
    if(d.t==='ck'){const c=peer.ck[d.id]=peer.ck[d.id]||[];c[d.i]=d.d;if(c.filter(Boolean).length===d.n){delete peer.ck[d.id];try{d=JSON.parse(c.join(''))}catch(x){return}}else return}
    try{NET.role==='host'?hostRecv(peer,d):clientRecv(d)}catch(err){console.error(err)}};
  dc.onclose=()=>{nlog('data channel closed');lost(peer)};
}
function rawSend(peer,obj){
  const dc=peer&&peer.dc;if(!dc||dc.readyState!=='open')return;
  const s=JSON.stringify(obj);
  try{if(s.length<15000){dc.send(s);return}
    const id=Math.random().toString(36).slice(2,8),n=Math.ceil(s.length/15000);
    for(let i=0;i<n;i++)dc.send(JSON.stringify({t:'ck',id,n,i,d:s.slice(i*15000,(i+1)*15000)}));}catch(e){}
}
NET.sendHost=obj=>rawSend(NET.hostPeer,obj);
const bcast=obj=>NET.peers.forEach(p=>p.connected&&rawSend(p,obj));
function lost(peer){
  if(!peer.connected&&peer.gone)return;
  peer.connected=false;peer.gone=true;peer.ready=false;
  if(NET.role==='host'){
    if(peer.kicked)return;
    sysChat(peer.name+' lost connection');
    if(NET.phase==='game')pauseToLobby(peer.name+' lost connection. Waiting for everyone to rejoin.');else lobbyChanged();
  }else hostLost();
}

/* ---------- online play through the relay (Cloudflare Worker) ----------
   The relay just passes text between phones in a room, so the rest of this file works unchanged: each remote
   phone gets a stand-in "channel" with the same send/onmessage/onclose shape as a WebRTC data channel. */
function relayBase(){let u='';try{u=new URLSearchParams(location.search).get('relay')||localStorage.getItem('bog-relay')||''}catch(e){}u=(u||RELAY_URL||'').trim();return u?u.replace(/^http/,'ws').replace(/\/+$/,''):''}
const CODE_CH='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode=()=>Array.from({length:4},()=>CODE_CH[Math.random()*CODE_CH.length|0]).join('');
function myDevice(){let t='';try{t=localStorage.getItem('bog-device');if(!t){t=Math.random().toString(36).slice(2,12);localStorage.setItem('bog-device',t)}}catch(e){t=t||Math.random().toString(36).slice(2,12)}return t}
const vchan=send=>({readyState:'open',bufferedAmount:0,send,onopen:null,onmessage:null,onclose:null,close(){}});
const inviteLink=()=>location.origin+location.pathname+'#'+NET.room;
/* ---------- hosted online games are saved on the host's phone ---------- */
// If the host's phone restarts or the app is closed, "Resume online game" on the home screen reopens the same
// room; players rejoin their own tribes from their phones, and computers play their tribes until they do.
const MP_SAVE='bog-mp-save';
function mpSave(){
  if(NET.role!=='host'||!NET.online||!G||G.over||!(NET.phase==='game'||NET.phase==='paused'))return;
  try{fogSave();localStorage.setItem(MP_SAVE,JSON.stringify({G,cam,room:NET.room,gid:NET.gid,gname:NET.gname,settings:NET.settings,at:Date.now(),
    peers:NET.peers.filter(p=>!p.kicked).map(p=>({tribe:p.tribe,name:p.name,device:p.device}))}))}catch(e){logErr&&logErr(e)}
}
setInterval(mpSave,20000);
function mpSaved(){try{const d=JSON.parse(localStorage.getItem(MP_SAVE)||'null');return d&&d.G&&!d.G.over&&Date.now()-d.at<7*86400000?d:null}catch(e){return null}}
function resumeOnline(){
  const d=mpSaved();if(!d||!restoreG(d)){msg('That saved game could not be opened');try{localStorage.removeItem(MP_SAVE)}catch(e){}intro();return}
  buildTerrain();
  keepAwake();NET.role='host';NET.online=true;NET.chat=[];ME='p';NET.room=d.room;NET.gid=d.gid;NET.gname=d.gname||'';NET.region='';
  NET.settings={...(d.settings||{})};NET.lastAct=NET.lastUse=Date.now();NET.last=new Map();NET.ev=[];
  NET.peers=(d.peers||[]).map(p=>({...p,connected:false,ever:true,everOn:true,botTaken:true,ready:false}));
  for(const p of NET.peers)botTakeover(p.tribe,true);
  NET.phase='paused';NET.reason='Game restored';
  sysChat('Game restored. Players can rejoin from their phones; computers play their tribes until they do.');
  relayHostConnect(0);showLobby();ui(true);drawMini();
}
function myGames(){try{const live=new Set((NET.games||[]).map(g=>g.code));return JSON.parse(localStorage.getItem('bog-mygames')||'[]').filter(g=>live.has(g.code)||Date.now()-g.at<3600000)}catch(e){return[]}}
function rememberGame(code,name){try{const l=myGames().filter(g=>g.code!==code);l.unshift({code,name:name||code,at:Date.now()});localStorage.setItem('bog-mygames',JSON.stringify(l.slice(0,6)))}catch(e){}}
function hostOnline(){
  hostStart();NET.online=true;NET.room=newCode();NET.gname='';NET.region='';NET.lastAct=Date.now();
  NET.settings={...NET.settings,wanted:2,pub:'public',locked:false,ai:0};NET.lastUse=Date.now();
  sysChat('Opening your online game…');relayHostConnect(0);showLobby();
}
function relayHostConnect(tries){
  let ws;try{ws=new WebSocket(relayBase()+'/room/'+NET.room+'?role=host&gid='+NET.gid+'&device='+myDevice())}catch(e){nlog('relay: '+e.message);return}
  NET.ws=ws;
  ws.onopen=()=>{NET.wsOk=true;nlog('online room '+NET.room+' open');sendInfo(true);renderRoom()};
  ws.onmessage=e=>{const s=String(e.data);
    if(s[0]==='#'){let d;try{d=JSON.parse(s.slice(1))}catch(x){return}
      if(d.ev==='taken'){ws.onclose=null;NET.room=newCode();relayHostConnect(0);return}
      if(d.ev==='name'){NET.gname=d.name;rememberGame(NET.room,d.name);renderRoom();lobbyChanged();return}
      if(d.ev==='region'){NET.region=d.region;return}
      if(d.ev==='closed'){ws.onclose=null;gameClosed('This game was closed because nobody used it for 60 minutes.');return}
      if(d.ev==='join'){onlineJoin(d);return}
      if(d.ev==='leave'){const p=NET.peers.find(q=>q.rid===d.id);if(p&&p.dc&&p.dc.onclose)p.dc.onclose();return}
      return}
    const i=s.indexOf('|'),p=NET.peers.find(q=>q.rid===s.slice(0,i));if(p&&p.dc&&p.dc.onmessage)p.dc.onmessage({data:s.slice(i+1)})};
  ws.onclose=()=>{if(NET.ws!==ws||NET.role!=='host'||!NET.online)return;NET.wsOk=false;nlog('lost the online server, reconnecting…');renderRoom();
    setTimeout(()=>{if(NET.role==='host'&&NET.online&&NET.ws===ws)relayHostConnect(tries+1)},Math.min(8000,800*(tries+1)))};
  ws.onerror=()=>{};
}
// listing details for the public game list (sent on changes and every 30 s as a heartbeat)
let infoT=0;
function leadAge(){if(!G||!G.age)return'';let a=0;for(const t of G.tribes||[])if(!G.dead[t])a=Math.max(a,G.age[t]||0);return AGES[a]}
function sendInfo(force){
  if(NET.role!=='host'||!NET.online||!NET.ws||NET.ws.readyState!==1)return;
  const now=Date.now();if(!force&&now-infoT<800)return;infoT=now;
  const st=NET.settings,status=NET.phase==='game'?'playing':NET.phase==='paused'?'paused':'waiting';
  try{NET.ws.send('!info|'+JSON.stringify({public:st.pub!=='private',wanted:st.wanted||2,bots:st.ai||0,size:st.size,diff:st.diff,status,
    idle:Math.floor((Date.now()-(NET.lastUse||Date.now()))/1000),minutes:status==='waiting'||!G?0:Math.floor(G.t/60),age:status==='waiting'?'':leadAge(),host:NET.name,locked:!!st.locked,extra:{land:st.land||'europe'}}))}catch(e){}
}
setInterval(()=>{sendInfo(true);if(NET.online&&NET.room&&(NET.role==='host'||NET.role==='client')&&NET.phase&&NET.phase!=='lobby'){const g=myGames().find(x=>x.code===NET.room);rememberGame(NET.room,g&&g.name)}
  // close a waiting room nobody has touched for 30 minutes
  if(NET.role==='host'&&NET.online&&NET.phase==='lobby'&&Date.now()-(NET.lastAct||Date.now())>30*60*1000){closeOnline();msg('Your waiting room closed after 30 quiet minutes')}
},30000);
function closeOnline(){try{NET.ws&&NET.ws.readyState===1&&NET.ws.send('!close')}catch(e){}setTimeout(leaveMp,150)}
function onlineJoin(d){
  let p=NET.peers.find(q=>!q.kicked&&q.device&&q.device===d.device);
  const seats=(NET.settings.wanted||2)-1,taken=NET.peers.filter(q=>!q.kicked).length;
  if(p)p.rejoin=true;
  else{const t=freeSlot();const why=NET.phase!=='lobby'?'That game has already started.':NET.settings.locked?'The host has locked this game.':(!t||taken>=seats)?'That game is full.':'';
    if(why){try{NET.ws.send(d.id+'|'+JSON.stringify({t:'refuse',why}));NET.ws.send('!kick|'+d.id)}catch(e){}return}
    p={tribe:t,name:d.name,connected:false,device:d.device};NET.peers.push(p)}
  p.rid=d.id;p.gone=false;p.online=true;NET.lastAct=Date.now();
  const ch=vchan(s=>{try{if(NET.ws&&NET.ws.readyState===1)NET.ws.send(p.rid+'|'+s)}catch(e){}});
  wire(p,ch);ch.onopen();nlog((d.name||'A player')+' reached the game');lobbyChanged();
}
function joinOnline(code){
  code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(code.length<4)return Promise.reject(new Error('Room codes have 4 letters'));
  NET.role='client';NET.online=true;NET.room=code;keepAwake();
  try{NET.ws&&NET.ws.close()}catch(e){}
  return new Promise((ok,no)=>{let done=false;const fail=m=>{if(!done){done=true;no(new Error(m))}};
    let ws;try{ws=new WebSocket(relayBase()+'/room/'+code+'?role=guest&name='+encodeURIComponent(NET.name||'Player')+'&device='+myDevice())}catch(e){fail("Couldn't reach the online server");return}
    NET.ws=ws;
    ws.onmessage=e=>{const s=String(e.data);
      if(s[0]==='#'){let d;try{d=JSON.parse(s.slice(1))}catch(x){return}
        if(d.ev==='joined'){done=true;NET.hostGone=false;const hp=NET.hostPeer={tribe:'p',name:'the host',connected:false,seen:performance.now()};
          const ch=vchan(x=>{try{if(ws.readyState===1)ws.send(x)}catch(e){}});wire(hp,ch);ch.onopen();nlog('joined game '+code);
          const known=myGames().find(g=>g.code===code);rememberGame(code,known&&known.name);ok();if(d.hostAway)setTimeout(()=>guestAway(Date.now()+600000),50);return}
        if(d.ev==='nohost'){fail('No game is open with the code '+code+'.');return}
        if(d.ev==='full'){fail('That game is full.');return}
        if(d.ev==='locked'){fail('The host has locked that game.');return}
        if(d.ev==='hostgone'){NET.hostGone=true;if(NET.hostPeer)NET.hostPeer.connected=false;guestAway(d.until);return}
        if(d.ev==='hostback'){NET.hostGone=false;const hp=NET.hostPeer;if(hp){hp.connected=true;hp.seen=performance.now();rawSend(hp,{t:'hello',name:NET.name,gid:NET.gid})}clearInterval(NET.awayT);return}
        if(d.ev==='closed'){gameClosed(d.why==='host'?'The host closed the game.':d.why==='idle'?'This game was closed because nobody used it for 60 minutes.':'The host didn\'t come back within 10 minutes, so the game has ended.');return}
        return}
      const hp=NET.hostPeer;if(hp&&hp.dc&&hp.dc.onmessage)hp.dc.onmessage({data:s})};
    ws.onclose=()=>{if(NET.ws!==ws)return;if(!done){fail("Couldn't reach the online server");return}if(NET.closedShown)return;const hp=NET.hostPeer;if(hp&&hp.dc&&hp.dc.onclose)hp.dc.onclose()};
    ws.onerror=()=>{};
    setTimeout(()=>{if(!done){try{ws.close()}catch(e){}fail("Couldn't reach the online server")}},10000);
  });
}
// the host's phone dropped: wait in a chat room with a countdown until it returns (or 10 minutes pass)
function guestAway(until){
  running=false;releaseWake();clearInterval(NET.awayT);
  overlay(`<div id="lobby"><h1 style="font-size:26px">Host disconnected</h1><p id="awc" class="dd"></p>
  <div class="chat"><div id="lc" class="log"></div><form id="cf" class="crow"><input id="ci" class="inp" maxlength="200" placeholder="Message" autocomplete="off"><button class="sm" type="submit">Send</button></form></div>
  <div style="display:grid;gap:8px;margin-top:12px"><button class="big alt" id="lv">Leave game</button></div></div>`,true);
  $('cf').onsubmit=e=>{e.preventDefault();const v=$('ci').value.trim();if(!v)return;$('ci').value='';NET.sendHost({t:'chat',text:v})};
  $('lv').onclick=()=>leaveMp();renderChat();
  const tick=()=>{const c=$('awc');if(!c){clearInterval(NET.awayT);return}const s=Math.max(0,Math.round((until-Date.now())/1000));c.textContent=`Waiting for the host to come back. The game ends in ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')} if they don't.`};
  tick();NET.awayT=setInterval(tick,1000);
}
function gameClosed(text){
  try{if(NET.role==='host')localStorage.removeItem(MP_SAVE)}catch(e){}
  NET.closedShown=true;clearInterval(NET.awayT);running=false;releaseWake();
  const w=NET.ws;NET.ws=null;try{w&&w.close()}catch(e){}
  NET.role=null;NET.online=false;NET.peers=[];NET.hostPeer=null;NET.phase=null;ME='p';
  overlay(`<h1 style="font-size:26px">Game over</h1><p>${esc(text)}</p><div style="display:grid;gap:8px;margin-top:14px"><button class="big" id="bk">Back to multiplayer</button></div>`,true);
  $('bk').onclick=()=>{NET.closedShown=false;mpMenu()};
}
function renderRoom(){
  const box=$('pairbox');if(!box||!NET.online||NET.role!=='host'||NET.pairing)return;
  const link=inviteLink(),st=NET.settings,priv=st.pub==='private';
  box.innerHTML=`<div class="pair"><p class="lbl">Your game</p>
  <div style="display:flex;align-items:center;gap:8px"><p style="flex:1;font-family:Cinzel,serif;font-size:28px;font-weight:900;margin:2px 0;color:var(--gold)">${esc(NET.gname||'…')}</p><button class="sm" id="rr" style="flex:none">Reroll</button></div>
  <p class="dd">${!NET.wsOk?'Connecting to the online server…':priv?'Private: only people with the code or link can join.':'Public: listed for everyone'+(NET.region?' · '+esc(NET.region):'')+'.'} Code <b style="letter-spacing:.15em">${NET.room}</b></p>
  <div class="row3">${navigator.share?'<button class="sm" id="shr">Share invite</button>':''}<button class="sm" id="cpy">Copy link</button><button class="sm" id="lk">${st.locked?'Unlock':'Lock'}</button></div>
  <details style="margin-top:6px"><summary class="dd" style="cursor:pointer">QR code</summary><div class="qr" id="qr"></div></details></div>`;
  const q=$('qr');if(q&&window.qrcode){try{const g=qrcode(0,'M');g.addData(link);g.make();q.innerHTML=g.createSvgTag({cellSize:3,margin:2,scalable:true})}catch(e){}}
  $('cpy').onclick=()=>navigator.clipboard?.writeText(link).then(()=>msg('Invite link copied'),()=>msg(link));
  $('shr')&&($('shr').onclick=()=>navigator.share({title:'Battle of Gotthard',text:'Join my Battle of Gotthard game "'+(NET.gname||NET.room)+'" (code '+NET.room+')',url:link}).catch(()=>{}));
  $('rr').onclick=()=>{try{NET.ws.send('!reroll')}catch(e){}};
  $('lk').onclick=()=>{st.locked=!st.locked;sysChat(st.locked?'The host locked the game: no new players can join.':'The host unlocked the game.');lobbyChanged();renderRoom()};
}

/* ---------- multiplayer screen: game list, quick join, lobby chat ---------- */
function connectLobby(){
  if(NET.lws&&NET.lws.readyState<2)return;
  let ws;try{ws=new WebSocket(relayBase()+'/lobby?device='+myDevice()+'&name='+encodeURIComponent(myName()))}catch(e){return}
  NET.lws=ws;NET.games=NET.games||[];
  ws.onopen=()=>{try{ws.send(JSON.stringify({t:'name',op:'get',current:myName()}))}catch(e){}};
  ws.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch(x){return}
    if(d.t==='list'){NET.games=d.games||[];renderGames()}
    else if(d.t==='chatlog'){NET.lchat=d.log||[];renderLobbyChat()}
    else if(d.t==='chat'){NET.lchat=(NET.lchat||[]).concat(d.m).slice(-50);renderLobbyChat()}
    else if(d.t==='yourname'){setName(d.name);if(d.wait)msg('You can pick a new name in '+Math.ceil(d.wait/60)+' min')}
    else if(d.t==='slow')msg('Slow down: one message every 3 seconds');
    else if(d.t==='blocked')msg('That message was blocked');};
  ws.onclose=()=>{if(NET.lws===ws){NET.lws=null;if($('gl'))setTimeout(connectLobby,3000)}};
  ws.onerror=()=>{};
}
function closeLobby(){const w=NET.lws;NET.lws=null;try{w&&w.close()}catch(e){}}
function gameRow(g,mine){
  const playing=g.status!=='waiting',free=g.wanted-g.joined,canJoin=!playing&&free>0&&!g.locked;
  const btn=mine?`<button class="sm" data-jn="${g.code}">Rejoin</button>`:canJoin?`<button class="sm" data-jn="${g.code}">Join</button>`:`<button class="sm" disabled>${playing?'Playing':g.locked?'Locked':'Full'}</button>`;
  const bits=[LANDS[g.extra&&g.extra.land]||'',`${g.joined}/${g.wanted} players`,g.bots?`${g.bots} computer${g.bots>1?'s':''}`:'',cap(g.size||''),cap(g.diff||''),playing?`${g.minutes} min · ${g.age||''} Age`:'Waiting'].filter(Boolean).join(' · ');
  return `<div class="trow"><div><b>${esc(g.name)}</b>${g.locked?' 🔒':''}<small>${esc(g.host)}${g.region?' · '+esc(g.region):''}</small><small>${esc(bits)}</small></div>${btn}</div>`;
}
function renderGames(){
  const el=$('gl');if(!el)return;
  const mine=myGames(),list=NET.games||[],mineCodes=new Set(mine.map(g=>g.code));
  const myRows=mine.map(m=>{const g=list.find(x=>x.code===m.code);return g?gameRow(g,true):`<div class="trow"><div><b>${esc(m.name)}</b><small>Your recent game · code ${m.code}</small></div><button class="sm" data-jn="${m.code}">Rejoin</button></div>`}).join('');
  const others=list.filter(g=>!mineCodes.has(g.code));
  el.innerHTML=(myRows?`<p class="lbl" style="max-width:none">Your games</p>${myRows}`:'')+
    `<p class="lbl" style="max-width:none">Open games</p>`+(others.length?others.map(g=>gameRow(g,false)).join(''):`<p class="dd">No public games right now. Host one and friends can find it here.</p>`);
  el.querySelectorAll('[data-jn]').forEach(b=>b.onclick=()=>joinFromList(b.dataset.jn,b));
}
function renderLobbyChat(){
  const l=$('lcl');if(!l)return;l.innerHTML=(NET.lchat||[]).map(m=>`<p><b>${esc(m.from)}:</b> ${esc(m.text)}</p>`).join('')||'<p class="sys">Say hello to other players.</p>';l.scrollTop=1e6;
}
async function joinFromList(code,b){
  saveName();lockName();if(b){b.disabled=true;b.textContent='…'}
  try{await joinOnline(code);closeLobby();try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}NET.phase='lobby';showLobby()}
  catch(e){NET.role=null;NET.online=false;msg(e.message);if(b){b.disabled=false;b.textContent='Join'}}
}
function saveName(){NET.name=myName()||setName(randomLeader())}
// player names are famous leaders; online the relay keeps them unique, offline we pick locally
function setName(v){NET.name=String(v||'').slice(0,20)||randomLeader();try{localStorage.setItem('bog-name',NET.name)}catch(e){}const el=$('nmv');if(el)el.textContent=NET.name;return NET.name}
function nameRow(){return `<p class="lbl">Your name</p><div class="crow"><div id="nmv" class="inp" style="display:flex;align-items:center;font-family:Cinzel,serif;font-weight:800;color:var(--gold)">${esc(myName())}</div><button class="sm" id="rrn" type="button">New name</button></div>`}
function lockName(){try{NET.lws&&NET.lws.readyState===1&&NET.lws.send(JSON.stringify({t:'name',op:'lock'}))}catch(e){}}

/* ---------- host ---------- */
function hostStart(){
  keepAwake();NET.role='host';NET.gid=Math.random().toString(36).slice(2,8);NET.peers=[];NET.chat=[];NET.phase='lobby';ME='p';
  NET.settings={diff:OPT.diff,size:OPT.size,land:OPT.land||'europe',ai:0};
  sysChat('Waiting room open. Tap Add a player to pair a phone.');showLobby();
}
async function hostOffer(peer){
  if(peer.pc)try{peer.pc.close()}catch(e){}
  await primeNet();
  const pc=new RTCPeerConnection(ICE);peer.pc=pc;peer.gone=false;peer.seen=performance.now();
  wire(peer,pc.createDataChannel('g',{ordered:true}));watchPc(peer,pc,'host');
  await pc.setLocalDescription(await pc.createOffer());await iceDone(pc);nlog('my code: '+candSummary(pc.localDescription.sdp));
  return packCode({k:'o',sdp:pc.localDescription.sdp,h:NET.name,slot:peer.tribe,gid:NET.gid});
}
async function hostAccept(peer,code){
  const d=await unpackCode(code);if(d.k!=='a')throw new Error('That looks like a host code, not a reply code');
  if(d.n)peer.name=d.n;nlog('their reply: '+candSummary(d.sdp));await peer.pc.setRemoteDescription({type:'answer',sdp:d.sdp});
}
function freeSlot(){const used=new Set(NET.peers.filter(p=>!p.kicked).map(p=>p.tribe));return SLOTS.slice(1).find(s=>!used.has(s))}
function hostRecv(peer,d){
  if(d.t==='resync'){peer.needFull=true;return}
  if(d.t==='gotfull'){peer.awaitAck=false;return}
  if(d.t!=='ping'&&d.t!=='pong'&&d.t!=='ack')NET.lastUse=Date.now();
  if(d.t==='hello'){peer.name=String(d.name||peer.name||'Player').slice(0,20);peer.connected=true;peer.gone=false;
    sysChat(peer.name+(peer.rejoin?' rejoined':' joined'));
    if(peer.botTaken&&G){peer.botTaken=false;botTakeover(peer.tribe,false);sysChat(peer.name+' takes the '+TNAME[peer.tribe]+' tribe back from the computer.')}
    if(NET.phase==='game'||NET.phase==='paused'){peer.needFull=true;if(NET.phase==='game')pauseToLobby(peer.name+' rejoined. Tap Ready to continue.')}
    lobbyChanged();closePair();return}
  if(d.t==='chat'){addChat(peer.name,String(d.text||'').slice(0,200),peer.tribe);return}
  if(d.t==='op'){if(NET.phase==='game'&&running)applyOp(peer.tribe,d.op);return}
  if(d.t==='ready'){peer.ready=!!d.on;lobbyChanged();return}
  if(d.t==='away'){peer.connected=false;if(NET.phase==='game')pauseToLobby(peer.name+' left the game. Waiting for everyone to rejoin.');else lobbyChanged();return}
  if(d.t==='back'){peer.connected=true;peer.gone=false;lobbyChanged();return}
  if(d.t==='pausereq'){if(NET.phase==='game')pauseToLobby(peer.name+' paused the game.');return}
}
function lobbyState(){
  return{t:'lobby',phase:NET.phase,gid:NET.gid,settings:NET.settings,chat:NET.chat.slice(-40),reason:NET.reason||'',cd:NET.cd,
    players:[{tribe:'p',name:NET.name,connected:true,ready:true,host:true},...NET.peers.filter(p=>!p.kicked).map(p=>({tribe:p.tribe,name:p.name||'New player',connected:!!p.connected,ready:!!p.ready,ever:!!p.everOn,bot:!!p.botTaken}))],bots:G&&NET.phase!=='lobby'?G.tribes.filter(t=>!G.dead[t]&&!G.humans[t]&&!NET.peers.some(p=>p.tribe===t&&!p.kicked)).length:null};
}
function lobbyChanged(){if(NET.role!=='host')return;NET.lastAct=Date.now();sendInfo();const s=lobbyState();NET.peers.forEach(p=>{if(p.connected)rawSend(p,{...s,you:p.tribe})});if(!$('ov').hidden&&$('lobby'))renderLobby(s)}
function sysChat(text){addChat('',text,null,true)}
function addChat(from,text,tribe,sys){
  if(!text)return;const m={from,text,tribe,sys:!!sys};
  if(NET.role==='host'){NET.chat.push(m);if(NET.chat.length>60)NET.chat.shift();bcast({t:'chat',m})}
  NET.localChat=NET.localChat||[];NET.localChat.push(m);if(NET.localChat.length>60)NET.localChat.shift();
  renderChat();
}
function pauseToLobby(reason){
  running=false;NET.phase='paused';NET.reason=reason;NET.peers.forEach(p=>p.ready=false);
  sysChat(reason);releaseWake();lobbyChanged();showLobby();
}
function kick(peer){
  peer.kicked=true;peer.connected=false;try{peer.pc&&peer.pc.close()}catch(e){}try{if(peer.rid&&NET.ws)NET.ws.send('!kick|'+peer.rid)}catch(e){}
  if(G&&(NET.phase==='game'||NET.phase==='paused')&&G.humans&&G.humans[peer.tribe]){G.humans[peer.tribe]=0;G.ai[peer.tribe]=aiEntry(peer.tribe);
    sysChat('The host removed '+peer.name+'. The computer now plays the '+TNAME[peer.tribe]+' tribe at '+(G.diff||'easy')+' difficulty.')}
  else sysChat('The host removed '+peer.name+'.');
  NET.peers=NET.peers.filter(p=>p!==peer);lobbyChanged();
}
function countdown(then){
  NET.cd=3;lobbyChanged();
  const tick=()=>{bcast({t:'cd',n:NET.cd});renderCountdown(NET.cd);
    if(NET.cd<=0){NET.cd=0;then();return}NET.cd--;setTimeout(tick,1000)};
  tick();
}
function hostBegin(){
  if(NET.phase!=='lobby')return; // already starting
  const ps=NET.peers.filter(p=>!p.kicked&&p.connected);
  ps.forEach((p,i)=>p.tribe=SLOTS[i+1]);NET.peers=ps;
  OPT.diff=NET.settings.diff;OPT.size=NET.settings.size;OPT.land=NET.settings.land||'europe';
  NET.game={humans:['p',...ps.map(p=>p.tribe)],ai:Math.min(NET.settings.ai,3-ps.length)};
  if(NET.game.humans.length+NET.game.ai<2)NET.game.ai=1;
  // start handshake: build the world, send it to every guest, wait until each confirms it arrived
  // (resending to anyone missing), and only then count down together
  newGame();buildTerrain();M=new Map(G.ents.map(e=>[e.id,e]));NET.last=new Map();NET.ev=[];NET.toldDead=0;
  ps.forEach(p=>{p.needFull=true;p.ready=true});NET.phase='starting';lobbyChanged();sendFrames(true);
  waitAcks(()=>countdown(()=>{NET.phase='game';lobbyChanged();bcast({t:'resume'});hideOv();running=true;keepAwake();ui(true);drawMini()}));
}
function hostResume(){waitAcks(()=>countdown(()=>{NET.phase='game';NET.reason='';bcast({t:'resume'});hideOv();running=true;keepAwake();ui(true)}))}
function waitAcks(then){
  const t0=performance.now();let last=t0;
  const check=()=>{
    const missing=NET.peers.filter(p=>p.connected&&!p.kicked&&p.awaitAck);
    if(!missing.length||performance.now()-t0>30000){if(missing.length)nlog('starting without confirmation from '+missing.map(p=>p.name).join(', '));then();return}
    if(performance.now()-last>2500){last=performance.now();missing.forEach(p=>p.needFull=true);sendFrames(true);nlog('resending the map to '+missing.map(p=>p.name).join(', '))}
    const r=$('lr');if(r&&NET.role==='host')r.textContent='Sending the map to everyone…';
    setTimeout(check,250);
  };check();
}

/* world updates: full state for new or returning guests, then only what changed */
function ser(e){
  const o={id:e.id,k:e.k,o:e.o,x:Math.round(e.x*10)/10,y:Math.round(e.y*10)/10,hp:Math.round(e.hp)};
  if(e.mhp)o.mh=e.mhp;if(e.amt!=null)o.a=e.amt;if(e.v!=null)o.v=Math.round(e.v*100)/100;
  if(isB(e)){o.tx=e.tx;o.ty=e.ty;o.d=e.done;if(e.shield)o.sh=1;if(e.open)o.op=1;o.bp=Math.round(e.bp*10)/10;o.q=e.q;o.qt=Math.round(e.qt*10)/10}
  if(isU(e)){if(e.cmd)o.c={t:e.cmd.t,id:e.cmd.id};if(e.carry)o.ca=e.carry;if(e.face)o.f=e.face;if(e.mv)o.mv=1;if(e.work)o.w=1;
    if(e.conv)o.cv=Math.round(e.conv*10)/10;if(e.faith)o.fa=Math.round(e.faith);if(e.away)o.aw=1;if(e.swing)o.sw=1;if(e.wanted)o.wd=e.wanted}
  return o;
}
function meta(){return{seed:G.seed,N:G.N,foes:G.foes,rf:G.rf,land:G.land,deco:G.deco,colors:G.colors,sea:G.sea,diff:G.diff,tribes:G.tribes,bases:G.bases,humans:G.humans,size:OPT.size}}
// World updates to guests, kept small:
// - each guest only gets the units its tribe can see (plus its own, every explored building and the map's resources),
// - only entities that changed since that guest's last update,
// - and only the shared fields (resources, wars, studies…) that changed.
function sendFrames(force){
  const all=new Map(),strs=new Map();for(const e of G.ents){all.set(e.id,e);strs.set(e.id,JSON.stringify(ser(e)))}
  const fields={T:Math.round(G.t*100)/100,res:G.res,war:G.war,dead:G.dead,humans:G.humans,over:G.over||null,age:G.age,rel:G.rel,pend:G.pend,sat:G.sat,tpt:G.tpt,tech:G.tech,colors:G.colors,tribes:G.tribes,bases:G.bases,relics:G.relics,magic:G.magic};
  const fstr={};for(const k in fields)fstr[k]=JSON.stringify(fields[k]===undefined?null:fields[k]);
  const lastF=NET.lastF||{},chF={T:fields.T};for(const k in fstr)if(k!=='T'&&lastF[k]!==fstr[k])chF[k]=fields[k];
  // guests always need these each update (cheap, and older guests expect them)
  chF.res=fields.res;chF.war=fields.war;chF.dead=fields.dead;chF.humans=fields.humans;chF.ev=NET.ev;
  const m=JSON.stringify(meta());
  for(const p of NET.peers){
    if(!p.connected)continue;
    const t=p.tribe,seeAll=G.dead[t]||G.over,sees=e=>seeAll||e.o===t||e.o==='n'||(isB(e)?expTo(t,e):visTo(t,e));
    const cur=new Map();for(const [id,e] of all)if(sees(e))cur.set(id,strs.get(id));
    if(p.needFull){p.needFull=false;p.awaitAck=true;p.last=cur;rawSendStr(p,'{"t":"full","m":'+m+',"s":'+JSON.stringify({...fields,ev:[]})+',"e":['+[...cur.values()].join(',')+']}');continue}
    if(force)continue;
    const last=p.last||new Map(),ch=[],rm=[];
    for(const [id,str] of cur)if(last.get(id)!==str)ch.push(str);
    for(const id of last.keys())if(!cur.has(id))rm.push(id);
    rawSendStr(p,'{"t":"s","s":'+JSON.stringify(chF)+',"e":['+ch.join(',')+'],"rm":'+JSON.stringify(rm)+'}');
    p.last=cur;
  }
  NET.lastF=fstr;NET.last=strs;NET.ev=[];
}
function rawSendStr(peer,s){const dc=peer.dc;if(!dc||dc.readyState!=='open')return;try{if(s.length<15000){dc.send(s);return}
  const id=Math.random().toString(36).slice(2,8),n=Math.ceil(s.length/15000);for(let i=0;i<n;i++)dc.send(JSON.stringify({t:'ck',id,n,i,d:s.slice(i*15000,(i+1)*15000)}))}catch(e){}}
function netTick(dt){
  if(!NET.role)return;
  const now=performance.now();
  if(NET.role==='host'){
    NET.pingT+=dt;if(NET.pingT>1){NET.pingT=0;bcast({t:'ping'});
      for(const p of NET.peers)if(p.connected&&now-p.seen>15000){nlog((p.name||'player')+' silent for 15s');lost(p)}}
    if((NET.phase==='game'||NET.phase==='paused')&&G){NET.sendT+=dt;if(NET.sendT>=.12||NET.peers.some(p=>p.needFull&&p.connected)){NET.sendT=0;sendFrames()}}
  }else{
    NET.pingT+=dt;if(NET.pingT>1){NET.pingT=0;NET.sendHost({t:'ping'})}
    const hp=NET.hostPeer;if(hp&&hp.connected&&now-hp.seen>15000){nlog('host silent for 15s');lost(hp)}
  }
}

/* ---------- guest ---------- */
function joinStart(){keepAwake();NET.role='client';NET.peers=[];NET.localChat=[];NET.phase='join';showJoin()}
async function joinAnswer(code){
  const d=await unpackCode(code);if(d.k!=='o')throw new Error('That looks like a reply code. Scan the host\'s code instead.');
  if(NET.hostPeer&&NET.hostPeer.pc)try{NET.hostPeer.pc.close()}catch(e){}
  await primeNet();nlog('host code: '+candSummary(d.sdp));
  const pc=new RTCPeerConnection(ICE);const hp=NET.hostPeer={pc,name:d.h,tribe:'p',connected:false,seen:performance.now()};
  pc.ondatachannel=e=>wire(hp,e.channel);watchPc(hp,pc,'guest');
  await pc.setRemoteDescription({type:'offer',sdp:d.sdp});await pc.setLocalDescription(await pc.createAnswer());await iceDone(pc);
  NET.mySlot=d.slot;NET.gid=d.gid;ME=d.slot;nlog('my reply: '+candSummary(pc.localDescription.sdp));
  return packCode({k:'a',sdp:pc.localDescription.sdp,n:NET.name});
}
function clientRecv(d){
  if(d.t==='ping')return;
  if(d.t==='refuse'){gameClosed(d.why||'You could not join that game.');return}
  if(d.t==='lobby'){NET.lobby=d;if(d.you)ME=d.you;NET.phase=d.phase;NET.localChat=d.chat.slice();
    if(d.phase==='lobby'||d.phase==='paused'){running=false;releaseWake();showLobby()}
    else if(d.phase==='game'&&G&&G.cl&&!running&&!$('awc')){hideOv();running=true;keepAwake();ui(true)} // the full state arrived before the start signal
    else if(!$('ov').hidden&&$('lobby'))renderLobby(d);return}
  if(d.t==='chat'){NET.localChat.push(d.m);renderChat();return}
  if(d.t==='cd'){renderCountdown(d.n);return}
  if(d.t==='full'){loadFull(d);return}
  if(d.t==='s'){if(G&&G.cl)applySnap(d.s,d.e,d.rm);else if(performance.now()-(NET.askFull||0)>2000){NET.askFull=performance.now();NET.sendHost({t:'resync'})}return} // updates but no full world yet: ask for it again
  if(d.t==='resume'){NET.phase='game';hideOv();running=true;keepAwake();ui(true);return}
}
function loadFull(d){
  const m=d.m;setSize(m.N);OPT.size=m.size||OPT.size;
  G={cl:1,t:0,nid:0,seed:m.seed,N:m.N,foes:m.foes,rf:m.rf,land:m.land||'europe',deco:m.deco||[],colors:m.colors,sea:m.sea,diff:m.diff,tribes:m.tribes,bases:m.bases,humans:m.humans,ents:[],res:{},war:{},dead:{},ai:{},over:null};
  POP=[0,360,240,180][m.foes];applyColors();
  buildTiles();blk=base.slice();M=new Map();
  applySnap(d.s,d.e,[]);rebuildGrid();
  buildTerrain();centerHome();sel=[];placing=null;ghost=null;fx=[];arrows=[];pings=[];
  if(NET.phase==='game'||!NET.lobby||NET.lobby.phase==='game'){NET.phase='game';hideOv();running=true;keepAwake()}
  ui(true);drawMini();
  NET.sendHost({t:'gotfull'}); // confirm the world arrived (start handshake)
}
function applySnap(s,list,rm){
  G.t=Math.max(G.t,s.T);if(s.res)G.res=s.res;if(s.war)G.war=s.war;if(s.dead)G.dead=s.dead;if(s.humans)G.humans=s.humans;if(s.age)G.age=s.age;if(s.rel)G.rel=s.rel;if(s.pend)G.pend=s.pend;if(s.sat)G.sat=s.sat;if(s.tpt)G.tpt=s.tpt;if(s.relics)G.relics=s.relics;if(s.tribes)G.tribes=s.tribes;if(s.colors){G.colors=s.colors;applyColors()}if(s.tech)G.tech=s.tech;if(s.bases)G.bases=s.bases;if(s.magic)G.magic=s.magic;
  for(const raw of list){const o=typeof raw==='string'?JSON.parse(raw):raw;let e=M.get(o.id);
    if(!e){e={id:o.id,k:o.k,o:o.o,x:o.x,y:o.y,cmd:null,cd:0};G.ents.push(e);M.set(e.id,e);if(isB(e))gridDirty=true}
    e.o=o.o;e.nx=o.x;e.ny=o.y;e.hp=o.hp;e.mhp=o.mh||0;if(o.a!=null)e.amt=o.a;if(o.v!=null)e.v=o.v;
    if(o.k&&e.k!==o.k){e.k=o.k;gridDirty=true}
    if(isB(e)){e.shield=o.sh||0;if(e.done!==o.d||!!e.open!==!!o.op)gridDirty=true;e.open=!!o.op;e.tx=o.tx;e.ty=o.ty;e.done=o.d;e.bp=o.bp;e.q=o.q;e.qt=o.qt}
    if(isU(e)){e.cmd=o.c||null;e.carry=o.ca||null;e.face=o.f||e.face||1;e.mv=o.mv||0;e.work=o.w||0;e.conv=o.cv||0;e.faith=o.fa||0;e.away=o.aw||0;e.swing=o.sw?.15:0;e.wanted=o.wd||null}
    if(D(e.x,e.y,e.nx,e.ny)>60){e.x=e.nx;e.y=e.ny}
  }
  if(rm.length){const r=new Set(rm);for(const id of r)if(M.get(id)&&isB(M.get(id)))gridDirty=true;G.ents=G.ents.filter(e=>!r.has(e.id));r.forEach(id=>M.delete(id))}
  for(const ev of s.ev||[]){
    if(ev[0]==='sfx')sfx(ev[1],ev[2],ev[3],ev[4]);
    else if(ev[0]==='fx')fx.push(ev[1]);else if(ev[0]==='ar')arrows.push(ev[1]);
    else if(ev[0]==='msg'&&ev[1]===ME)msg(ev[2]);
  }
  sel=sel.filter(id=>{const e=M.get(id);return e&&e.o===ME});
  if(s.over&&!G.over){const al=G.tribes.filter(t=>!G.dead[t]);end(al[0]===ME?'win':'lose')}
  else if(G.dead[ME]&&!NET.toldDead){NET.toldDead=1;msg('Your tribe has fallen. You can keep watching.')}
}
function clientStep(dt){
  G.t+=dt;if(gridDirty)rebuildGrid();
  const k=Math.min(1,dt*10);
  for(const e of G.ents)if(e.nx!=null){e.x+=(e.nx-e.x)*k;e.y+=(e.ny-e.y)*k}
}
function hostLost(){
  if(NET.online&&NET.hostGone&&$('awc'))return; // already waiting for the host in the chat room
  running=false;releaseWake();
  if(NET.online){
    overlay(`<h1 style="font-size:28px">Reconnecting…</h1><p id="rjm">Lost the connection to the game. Trying to get back in.</p>
    <div style="display:grid;gap:8px;margin-top:14px"><button class="big alt" id="lv">Leave</button></div>`,true);
    $('lv').onclick=()=>leaveMp();
    let n=0;const again=()=>{if(NET.role!=='client'||!NET.online||(NET.hostPeer&&NET.hostPeer.connected))return;n++;
      joinOnline(NET.room).then(()=>{}).catch(e=>{const m=$('rjm');if(m)m.textContent=(n>2?e.message+' ':'')+'Trying again…';if(n<60)setTimeout(again,3000)})};
    setTimeout(again,1200);return;
  }
  overlay(`<h1 style="font-size:28px">Lost the host</h1><p>The connection to ${esc(NET.hostPeer&&NET.hostPeer.name||'the host')} dropped. Ask them to tap <b>Reconnect</b> next to your name in the waiting room, then scan their new code.</p>
  <div style="display:grid;gap:8px;margin-top:14px"><button class="big" id="rj">Rejoin</button><button class="big alt" id="lv">Leave</button></div>`,true);
  $('rj').onclick=()=>{NET.phase='join';showJoin(true)};$('lv').onclick=()=>leaveMp();
}
function leaveMp(){
  try{if(NET.role==='host')localStorage.removeItem(MP_SAVE)}catch(e){} // leaving on purpose: nothing to resume
  clearInterval(NET.awayT);if(NET.role==='host'&&NET.online&&NET.ws&&NET.ws.readyState===1){try{NET.ws.send('!close')}catch(e){}}
  const w=NET.ws;NET.ws=null;NET.online=false;NET.wsOk=false;try{w&&w.close()}catch(e){}
  try{NET.hostPeer&&NET.hostPeer.pc&&NET.hostPeer.pc.close()}catch(e){}
  NET.peers.forEach(p=>{try{p.pc&&p.pc.close()}catch(e){}});
  NET.role=null;NET.peers=[];NET.hostPeer=null;NET.phase=null;ME='p';releaseWake();closeScanner();intro(false);
}
document.addEventListener('visibilitychange',()=>{
  if(!NET.role)return;
  if(document.hidden){nlog('app hidden');
    if(NET.role==='client')NET.sendHost({t:'away'});
    else if(NET.phase==='game')pauseToLobby('The host left the game. Waiting for everyone to rejoin.');
  }else{keepAwake();if(NET.role==='client'&&NET.hostPeer&&NET.hostPeer.connected)NET.sendHost({t:'back'});
    if(NET.online&&NET.role==='host'&&(!NET.ws||NET.ws.readyState>1))relayHostConnect(0)}
});
async function keepAwake(){try{if(NET.wake&&!NET.wake.released)return;NET.wake=await navigator.wakeLock?.request('screen');nlog(NET.wake?'screen will stay on':'screen lock not available')}catch(e){nlog('screen lock not available')}}
function releaseWake(){try{NET.wake&&NET.wake.release()}catch(e){}NET.wake=null}

/* ---------- screens ---------- */
function myName(){let v='';try{v=localStorage.getItem('bog-name')||''}catch(e){}if(!v||!LEADERS.includes(leaderBase(v))){v=randomLeader();try{localStorage.setItem('bog-name',v)}catch(e){}}return v}
function mpMenu(prefill){
  if(!mpSupported()){msg('This browser cannot do multiplayer');return}
  if(relayBase()&&!prefill?.nearby){
    overlay(`<h1 style="font-size:30px">Multiplayer</h1>
    ${nameRow()}
    <div class="row3" style="margin-top:12px"><button class="big" id="ho" style="flex:1;padding:0 10px">Host a game</button><button class="big alt" id="qj" style="flex:1;padding:0 10px">Quick join</button></div>
    <div class="crow" style="margin-top:8px"><input id="rc" class="inp" maxlength="6" placeholder="CODE" autocapitalize="characters" autocomplete="off" style="text-transform:uppercase;letter-spacing:.2em;font-weight:800" value="${esc(prefill?.code||'')}"><button class="sm" id="jo">Join with code</button></div>
    <div id="gl" style="margin-top:10px;text-align:left"><p class="dd">Loading games…</p></div>
    <div class="chat"><p class="lbl" style="max-width:none">Lobby chat</p><div id="lcl" class="log" style="max-height:110px"></div><form id="lcf" class="crow"><input id="lci" class="inp" maxlength="140" placeholder="Message everyone" autocomplete="off"><button class="sm" type="submit">Send</button></form></div>
    <div style="display:grid;gap:8px;margin-top:12px"><button class="big alt" id="nb">Nearby, no internet</button><button class="big alt" id="bk">Back</button></div>`,true);
    connectLobby();renderGames();renderLobbyChat();
    saveName();$('rrn').onclick=()=>{if(NET.lws&&NET.lws.readyState===1)NET.lws.send(JSON.stringify({t:'name',op:'next',current:NET.name}));else setName(nextLeader(NET.name))};
    $('ho').onclick=()=>{saveName();lockName();setTimeout(()=>{closeLobby();hostOnline()},120)};
    $('qj').onclick=()=>{const open=(NET.games||[]).filter(g=>g.status==='waiting'&&!g.locked&&g.wanted>g.joined).sort((a,b)=>(b.wanted-b.joined)-(a.wanted-a.joined)||b.created-a.created);
      if(!open.length){msg('No open games right now. Host one!');return}joinFromList(open[0].code,$('qj'))};
    $('jo').onclick=()=>joinFromList($('rc').value,$('jo'));
    $('rc').onkeydown=e=>{if(e.key==='Enter')$('jo').click()};
    $('lcf').onsubmit=e=>{e.preventDefault();saveName();const v=$('lci').value.trim();if(!v||!NET.lws||NET.lws.readyState!==1)return;$('lci').value='';NET.lws.send(JSON.stringify({t:'chat',text:v}))};
    $('nb').onclick=()=>{saveName();closeLobby();mpMenu({nearby:1})};$('bk').onclick=()=>{closeLobby();intro(false)};
    return;
  }
  overlay(`<h1 style="font-size:30px">Multiplayer</h1><p>Play with up to 3 friends on the same Wi-Fi or hotspot. No internet needed.</p>
  ${nameRow()}
  <div style="display:grid;gap:8px;margin:16px 0 8px"><button class="big" id="hs">Host a game</button><button class="big alt" id="jn">Join a game</button><button class="big alt" id="bk">Back</button></div>
  <p class="dd">One phone hosts and runs the game. Everyone must be on the same network (a phone's Personal Hotspot works), or use Tailscale and text the codes to each other.</p>`,true);
  const nm=saveName;$('rrn').onclick=()=>setName(nextLeader(NET.name||myName()));
  $('hs').onclick=()=>{nm();hostStart()};$('jn').onclick=()=>{nm();joinStart()};$('bk').onclick=()=>relayBase()?mpMenu():intro(false);
}
function codeBox(code,title){
  return `<div class="pair"><p class="lbl">${title}</p><div class="qr" id="qr"></div>
  <div class="row3"><button class="sm" id="cpy">Copy code</button>${navigator.share?'<button class="sm" id="shr">Share code</button>':''}</div>
  <textarea class="inp code" readonly id="cdt">${esc(code)}</textarea></div>`;
}
function fillCode(code){
  const q=$('qr');if(q){if(window.qrcode){try{const g=qrcode(0,'L');g.addData(code);g.make();q.innerHTML=g.createSvgTag({cellSize:3,margin:2,scalable:true})}catch(e){q.textContent='Code too long for a QR here, use Copy or Share.'}}else q.textContent='QR codes need one online visit to set up. Use Copy or Share for now.'}
  $('cpy')&&($('cpy').onclick=()=>{navigator.clipboard?.writeText(code).then(()=>msg('Code copied'),()=>{$('cdt').select();msg('Select and copy the code')})});
  $('shr')&&($('shr').onclick=()=>navigator.share({text:code}).catch(()=>{}));
}
function inputBox(id,label){
  return `<div class="pair"><p class="lbl">${label}</p><div class="row3"><button class="sm" id="${id}-scan">Scan QR</button><button class="sm" id="${id}-paste">Paste</button></div>
  <div class="scan" id="${id}-cam" hidden><video playsinline muted></video><p class="dd">Point the camera at the code</p></div>
  <textarea class="inp code" id="${id}-txt" placeholder="…or paste the code here"></textarea><button class="big" id="${id}-go" style="width:100%;margin-top:6px">Connect</button></div>`;
}
function wireInput(id,onCode){
  $(id+'-paste').onclick=async()=>{try{$(id+'-txt').value=await navigator.clipboard.readText()}catch(e){$(id+'-txt').focus();msg('Long-press the box and tap Paste')}};
  $(id+'-scan').onclick=()=>startScanner($(id+'-cam'),code=>{$(id+'-txt').value=code;$(id+'-go').click()});
  $(id+'-go').onclick=async()=>{const v=$(id+'-txt').value.trim();if(!v){msg('Scan or paste a code first');return}
    $(id+'-go').disabled=true;$(id+'-go').textContent='Connecting…';try{await onCode(v)}catch(e){msg(e.message||'That code did not work');$(id+'-go').disabled=false;$(id+'-go').textContent='Connect'}};
}
let scan=null;
async function startScanner(box,done){
  closeScanner();
  if(!window.jsQR){msg('The QR scanner needs one online visit to set up. Paste the code instead.');return}
  try{
    const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    box.hidden=false;const v=box.querySelector('video');v.srcObject=st;await v.play();
    const c=document.createElement('canvas'),cx=c.getContext('2d',{willReadFrequently:true});
    scan={st,t:setInterval(()=>{if(!v.videoWidth)return;const w=480,h=Math.round(480*v.videoHeight/v.videoWidth);c.width=w;c.height=h;cx.drawImage(v,0,0,w,h);
      const r=jsQR(cx.getImageData(0,0,w,h).data,w,h);if(r&&r.data&&r.data.includes('GOT')){closeScanner();box.hidden=true;navigator.vibrate?.(30);done(r.data)}},250)};
  }catch(e){msg('Camera not available. Paste the code instead.')}
}
function closeScanner(){if(scan){clearInterval(scan.t);scan.st.getTracks().forEach(t=>t.stop());scan=null}}

function showJoin(rejoin){
  overlay(`<h1 style="font-size:28px">${rejoin?'Rejoin':'Join a game'}</h1><p>Step 1: on the host's phone, they tap <b>${rejoin?'Reconnect':'Add a player'}</b>. Scan the code they show you, or paste it if they sent it to you.</p>
  ${inputBox('hc',"Host's code")}<div id="reply"></div><p class="dd" id="pst"></p><button class="big alt" id="bk" style="margin-top:10px">Back</button>${logBox()}`,true);
  wireInput('hc',async v=>{const ans=await joinAnswer(v);closeScanner();
    $('reply').innerHTML=`<p style="margin-top:14px">Step 2: let the host scan this reply code, or send it to them. You'll join as soon as they connect it.</p>`+codeBox(ans,'Your reply code');fillCode(ans);
    document.querySelector('#hc-go').textContent='Code accepted';});
  $('bk').onclick=()=>leaveMp();
}
function showLobby(){
  overlay(`<div id="lobby"><h1 style="font-size:28px" id="lt">Waiting room</h1><p id="lr" class="dd"></p>
  <div id="lp"></div><div id="pairbox"></div><div id="ls"></div>
  <div class="chat"><div id="lc" class="log"></div><form id="cf" class="crow"><input id="ci" class="inp" maxlength="200" placeholder="Message" autocomplete="off"><button class="sm" type="submit">Send</button></form></div>
  <div id="la" style="display:grid;gap:8px;margin-top:12px"></div><p id="cdn" class="cd"></p>${logBox()}</div>`,true);
  $('cf').onsubmit=e=>{e.preventDefault();const v=$('ci').value.trim();if(!v)return;$('ci').value='';NET.lastUse=Date.now();if(NET.role==='host')addChat(NET.name,v,'p');else NET.sendHost({t:'chat',text:v})};
  renderLobby(NET.role==='host'?lobbyState():NET.lobby||{players:[],settings:NET.settings,phase:NET.phase});renderChat();renderRoom();
}
function renderLobby(s){
  if(!$('lobby')||!$('lt'))return;const host=NET.role==='host',paused=s.phase==='paused';
  $('lt').textContent=paused?'Game paused':'Waiting room';
  $('lr').textContent=paused?(s.reason||'')+' Everyone taps Ready, then the host resumes.':host?(NET.online?'Share the room code. Up to 3 friends can join from anywhere.':'Add up to 3 players. Each one scans your code, then you scan theirs.'):'Waiting for the host to start the game.';
  $('lp').innerHTML=(s.players||[]).map(p=>{const me=p.tribe===ME;const st=p.host?'Host':p.bot?'Computer is playing for them':!p.connected?(p.ever?'Disconnected':'Pairing…'):(p.ready?'Ready':'Not ready');
    const peer=host&&NET.peers.find(q=>q.tribe===p.tribe&&!q.kicked);
    return `<div class="trow"><i style="background:${TEAM[p.tribe][0]}"></i><div><b>${esc(p.name)}${me?' (you)':''}</b><small>${TNAME[p.tribe]} · ${st}</small></div>
    ${peer&&!p.connected&&p.ever&&paused&&!p.bot?`<button class="sm" data-bt="${p.tribe}">Computer takes over</button>`:''}${peer&&!p.connected&&p.ever&&!NET.online?`<button class="sm" data-rc="${p.tribe}">Reconnect</button>`:''}${peer?`<button class="sm warn" data-kk="${p.tribe}">Remove</button>`:''}</div>`}).join('');
  const st=s.settings||NET.settings,canAdd=host&&!paused&&NET.peers.filter(p=>!p.kicked).length<3;
  const onl=NET.online&&host&&!paused;
  $('ls').innerHTML=onl?seg2('pub',['public','private'],'Listing',st.pub||'public')+seg2('wanted',[2,3,4],'Players wanted',st.wanted||2)+seg2('ai',[0,1,2,3].filter(n=>n<=4-(st.wanted||2)),'Computer tribes',st.ai)+seg2('land',Object.keys(LANDS),'Land',st.land||'europe')+seg2('diff',['easy','normal','hard'],'Difficulty',st.diff)+seg2('size',['small','medium','large'],'Map size',st.size):host&&paused?seg2('diff',['easy','normal','hard'],'Difficulty',st.diff)+'<p class="dd">'+cap(st.size)+' map'+(s.bots!=null?' · '+s.bots+' computer tribe'+(s.bots===1?'':'s'):'')+'</p>':host&&!paused?seg2('land',Object.keys(LANDS),'Land',st.land||'europe')+seg2('diff',['easy','normal','hard'],'Difficulty',st.diff)+seg2('size',['small','medium','large'],'Map size',st.size)+seg2('ai',[0,1,2,3].filter(n=>n<=3-NET.peers.filter(p=>!p.kicked).length),'Computer tribes',st.ai)
    :`<p class="dd">${st.wanted?st.wanted+' players · ':''}${LANDS[st.land]||'Europe'} · ${cap(st.diff)} · ${cap(st.size)} map · ${s.bots!=null?s.bots:st.ai} computer tribe${(s.bots!=null?s.bots:st.ai)===1?'':'s'}</p>`;
  const me=(s.players||[]).find(p=>p.tribe===ME);
  let acts='';
  if(host){if(canAdd)acts+=`<button class="big alt" id="add">${NET.online?'Pair a nearby phone instead':'Add a player'}</button>`;
    if(paused&&G&&G.tribes.filter(t=>!G.dead[t]).length<4)acts+=`<button class="big alt" id="addbot">Add a computer tribe</button>`;
    if(paused)acts+=`<button class="big" id="go2" ${NET.peers.every(p=>p.kicked||p.botTaken||(p.connected&&p.ready))?'':'disabled'}>Resume game</button>`;
    else if(s.phase==='starting')acts+=`<button class="big" disabled>Starting…</button>`;
    else{const live=NET.peers.filter(p=>!p.kicked&&p.connected),ok=live.length&&live.every(p=>p.ready);acts+=`<button class="big" id="go2" ${ok?'':'disabled'}>${live.length&&!ok?'Waiting for everyone to be ready':'Start game'}</button>`}}
  else acts+=`<button class="big" id="rdy">${me&&me.ready?'Ready ✓':"I'm ready"}</button>`;
  acts+='<button class="big alt" id="lv">Leave</button>';
  $('la').innerHTML=acts;
  document.querySelectorAll('#ls .seg button').forEach(b=>b.onclick=()=>{const k=b.dataset.k;NET.settings[k]=k==='ai'||k==='wanted'?+b.dataset.v:b.dataset.v;if(k==='wanted')NET.settings.ai=Math.min(NET.settings.ai,4-NET.settings.wanted);if(k==='pub')renderRoom();if(k==='land'){OPT.land=b.dataset.v;try{localStorage.setItem('bog-opt',JSON.stringify(OPT))}catch(e){}}if(k==='diff'&&NET.phase!=='lobby'&&G){G.diff=b.dataset.v;sysChat&&sysChat('Difficulty changed to '+cap(b.dataset.v))}lobbyChanged()});
  document.querySelectorAll('[data-kk]').forEach(b=>b.onclick=()=>{if(b.dataset.sure){const p=NET.peers.find(q=>q.tribe===b.dataset.kk);if(p)kick(p)}else{b.dataset.sure=1;b.textContent='Tap to confirm'}});
  document.querySelectorAll('[data-rc]').forEach(b=>b.onclick=()=>{const p=NET.peers.find(q=>q.tribe===b.dataset.rc);if(p){p.rejoin=true;openPair(p)}});
  $('add')&&($('add').onclick=()=>{const t=freeSlot();if(!t)return;const p={tribe:t,name:'',connected:false};NET.peers.push(p);openPair(p)});
  $('addbot')&&($('addbot').onclick=()=>{const t=addBotTribe();if(t){sysChat('The host added a computer tribe: the '+TNAME[t]+', starting in the '+AGES[G.age[t]]+' Age.');NET.needFullAll=true;NET.peers.forEach(p=>p.needFull=true)}else msg('There is no room for another tribe');lobbyChanged()});
  document.querySelectorAll('[data-bt]').forEach(b=>b.onclick=()=>{const p=NET.peers.find(q=>q.tribe===b.dataset.bt&&!q.kicked);if(!p)return;p.botTaken=true;botTakeover(p.tribe,true);sysChat('The computer now plays the '+TNAME[p.tribe]+' tribe for '+p.name+'. They get it back if they rejoin.');lobbyChanged()});
  $('go2')&&($('go2').onclick=()=>{if(paused)hostResume();else hostBegin()});
  $('rdy')&&($('rdy').onclick=()=>{const on=!(me&&me.ready);NET.sendHost({t:'ready',on})});
  $('lv').onclick=()=>{if($('lv').dataset.sure)leaveMp();else{$('lv').dataset.sure=1;$('lv').textContent='Tap again to leave'}};
  if(s.cd)renderCountdown(s.cd);
}
function seg2(key,vals,label,cur){return `<p class="lbl">${label}</p><div class="seg">${vals.map(v=>`<button data-k="${key}" data-v="${v}" aria-checked="${String(cur)===String(v)}">${typeof v==='number'?v:cap(v)}</button>`).join('')}</div>`}
function renderChat(){
  const l=$('lc');if(!l)return;const msgs=NET.role==='host'?NET.chat:(NET.localChat||[]);
  l.innerHTML=msgs.map(m=>m.sys?`<p class="sys">${esc(m.text)}</p>`:`<p><b style="color:${m.tribe?TEAM[m.tribe][0]:'#fff'}">${esc(m.from)}:</b> ${esc(m.text)}</p>`).join('');l.scrollTop=1e6;
}
function renderCountdown(n){const c=$('cdn');if(c)c.textContent=n>0?'Starting in '+n+'…':''}
async function openPair(peer){
  const box=$('pairbox');if(!box)return;NET.pairing=peer;
  box.innerHTML='<p class="dd">Making a code… If asked, allow the camera: it scans codes and helps the phones find each other.</p>';
  try{const code=await hostOffer(peer);if(NET.pairing!==peer)return;
    box.innerHTML=`<p style="margin-top:12px"><b>Pairing ${peer.rejoin?esc(peer.name):'a new player'}</b> as the <span style="color:${TEAM[peer.tribe][0]}">${TNAME[peer.tribe]}</span> tribe.</p>
    <p class="dd">1. On their phone they tap Multiplayer → ${peer.rejoin?'Rejoin':'Join'}, and scan this code (or you share it).</p>`+codeBox(code,'Your code')+
    `<p class="dd" style="margin-top:10px">2. Then scan or paste the reply code from their phone.</p>`+inputBox('rp',"Their reply code")+'<button class="sm" id="pc" style="margin-top:6px">Cancel pairing</button>';
    fillCode(code);wireInput('rp',async v=>{await hostAccept(peer,v);closeScanner();box.innerHTML='<p class="dd" id="pst">Finding each other on the network…</p>'});
    $('pc').onclick=()=>{if(!peer.connected&&!peer.rejoin)NET.peers=NET.peers.filter(p=>p!==peer);closePair();lobbyChanged()};
  }catch(e){box.innerHTML='<p class="dd">Could not make a code: '+esc(e.message)+'</p>'}
}
function closePair(){closeScanner();NET.pairing=null;const b=$('pairbox');if(b)b.innerHTML='';renderRoom()}
