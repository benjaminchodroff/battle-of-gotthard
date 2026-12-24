'use strict';
/* ================= sound: everything is synthesized, so it works offline ================= */
const AU={ctx:null,master:null,sfx:null,music:null,battle:null,noise:null,last:{},count:0,countT:0,war:0,musicOn:false,mTimer:null,mNext:0,mStep:0,batNode:null};
function auInit(){
  if(AU.ctx){AU.ctx.resume?.();return true}
  try{
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
    const c=AU.ctx=new C();
    AU.master=c.createGain();AU.master.connect(c.destination);
    AU.sfx=c.createGain();AU.sfx.gain.value=OPT.sound===false?0:.9;AU.sfx.connect(AU.master);
    AU.music=c.createGain();AU.music.gain.value=0;AU.music.connect(AU.master);
    const b=c.createBuffer(1,c.sampleRate,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;AU.noise=b;
    // distant battle bed: filtered noise whose volume follows off-screen fighting
    const src=c.createBufferSource();src.buffer=b;src.loop=true;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=320;
    AU.battle=c.createGain();AU.battle.gain.value=0;src.connect(lp).connect(AU.battle).connect(AU.sfx);src.start();
    actx=c;return true;
  }catch(e){return false}
}
function env(g,t,a,peak,dec){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+dec)}
function nz(t,dur,type,freq,q,peak,out){const c=AU.ctx,s=c.createBufferSource();s.buffer=AU.noise;const f=c.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q||1;const g=c.createGain();env(g,t,.004,peak,dur);s.connect(f).connect(g).connect(out||AU.sfx);s.start(t,Math.random()*.5);s.stop(t+dur+.05);return f}
function tone(t,type,f0,f1,dur,peak,out){const c=AU.ctx,o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+dur);const g=c.createGain();env(g,t,.005,peak,dur);o.connect(g).connect(out||AU.sfx);o.start(t);o.stop(t+dur+.05)}
const SFX={
  chop:(t,v)=>{nz(t,.06,'bandpass',1800,3,.5*v);tone(t,'sine',140,90,.06,.4*v)},
  mine:(t,v)=>{tone(t,'sine',2200+Math.random()*300,0,.09,.18*v);tone(t+.01,'sine',3150,0,.07,.1*v)},
  hammer:(t,v)=>{nz(t,.05,'bandpass',900,4,.5*v);tone(t,'triangle',320,180,.05,.25*v)},
  clash:(t,v)=>{for(const f of [1450,2100,2650])tone(t,'triangle',f*(.95+Math.random()*.1),0,.12,.07*v);nz(t,.07,'highpass',3000,1,.25*v)},
  arrow:(t,v)=>{const f=nz(t,.16,'bandpass',3000,6,.22*v);f.frequency.exponentialRampToValueAtTime(700,t+.16)},
  fire:(t,v)=>{nz(t,.3,'lowpass',1300,1,.35*v);tone(t,'sawtooth',90,60,.25,.06*v)},
  die:(t,v)=>{tone(t,'sine',220,85,.22,.22*v)},
  crash:(t,v)=>{nz(t,.7,'lowpass',420,1,.8*v);nz(t+.05,.4,'bandpass',1200,2,.2*v)},
  splash:(t,v)=>{nz(t,.14,'lowpass',700,1,.3*v)},
  pop:(t,v)=>{tone(t,'sine',520,780,.08,.18*v)},
  horn:(t,v)=>{const c=AU.ctx,f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=900;f.connect(AU.sfx);tone(t,'sawtooth',196,0,.25,.12*v,f);tone(t+.22,'sawtooth',262,0,.35,.12*v,f)},
  chime:(t,v)=>{[523,659,784].forEach((n,i)=>tone(t+i*.09,'triangle',n,0,.35,.14*v))},
  click:(t,v)=>{tone(t,'square',1200,600,.025,.05*v)}
};
const GAP={chop:.09,mine:.1,hammer:.12,clash:.07,arrow:.12,fire:.15,die:.1,crash:.3,splash:.2,pop:.2,horn:.6,chime:.5,click:.04};
const BATTLE=new Set(['clash','arrow','fire','die','crash']);
/* positional: plays only if the spot is on screen; off-screen fighting feeds the distant battle bed */
function sfx(type,x,y,owner){
  if(typeof NET!=='undefined'&&NET.role==='host'&&NET.peers.length)NET.ev.push(['sfx',type,x,y,owner]);
  if(owner&&owner!==ME)return;
  if(!AU.ctx||OPT.sound===false||!SFX[type]||typeof G==='undefined'||!G)return;
  let v=1;
  if(x!=null){
    const [sx,sy]=iso(x,y),dx=Math.abs(sx-cam.x)*cam.z,dy=Math.abs(sy-cam.y)*cam.z;
    if(dx>cw/2+40||dy>ch/2+60){if(BATTLE.has(type))AU.war+=1;return}
    v=Math.max(.25,1-Math.hypot(dx/cw,dy/ch))*Math.min(1.2,.55+cam.z*.4);
  }
  const t=AU.ctx.currentTime;
  if(t-(AU.last[type]||0)<GAP[type])return;
  if(t-AU.countT>1){AU.countT=t;AU.count=0}
  if(++AU.count>14)return;
  AU.last[type]=t;
  try{SFX[type](t+.005,v)}catch(e){}
}
/* called a few times a second: fades the distant battle bed in and out */
function battleTick(){
  if(!AU.ctx)return;
  const war=G&&!G.over&&running&&G.tribes.some(a=>G.tribes.some(b=>a<b&&atWar(a,b)));
  const target=war&&OPT.sound!==false?Math.min(.22,AU.war*.012):0;
  AU.battle.gain.setTargetAtTime(target,AU.ctx.currentTime,.6);
  if(target>.03&&Math.random()<target*2.2){const t=AU.ctx.currentTime;const lp=AU.ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=700;lp.connect(AU.sfx);
    for(const f of [1300,1900])tone(t,'triangle',f,0,.15,target*.25,lp);nz(t,.1,'bandpass',600,1,target*.6,lp)}
  AU.war*=.6;
}
/* ---------- home screen theme ----------
   A modern synthwave loop (112 BPM, A minor, 16 bars, ~34 s): supersaw pads pumping against a four-on-the-floor
   kick, a plucked arpeggio with ping-pong echoes, a sub bass and a soaring lead. It is rendered once with an
   OfflineAudioContext (no tap needed), saved in the browser cache, and then simply looped, so it can't stutter. */
const THEME_VER='synth-2',THEME_LOOP=16*4*60/112;
const TCH={Am:[57,60,64],F:[53,57,60],C:[48,52,55],G:[55,59,62],Em:[52,55,59],E:[52,56,59]};
const TBARS=['Am','F','C','G','Am','F','C','G','F','G','Em','Am','F','G','E','E'];
const TLEAD=[[5,0,76,3],[5,3,74,1],[5,4,72,2],[5,6,71,2],[5,8,72,4],[5,12,69,4],[6,0,69,2],[6,2,72,2],[6,4,77,4],[6,8,76,3],[6,11,72,1],[6,12,69,4],
 [7,0,67,2],[7,2,72,2],[7,4,76,4],[7,8,79,3],[7,11,76,1],[7,12,74,4],[8,0,74,3],[8,3,71,1],[8,4,67,4],[8,8,71,2],[8,10,74,2],[8,12,76,4],
 [9,0,81,4],[9,4,79,2],[9,6,77,2],[9,8,76,4],[9,12,72,4],[10,0,71,4],[10,4,74,2],[10,6,79,2],[10,8,77,4],[10,12,74,4],
 [11,0,76,6],[11,6,79,2],[11,8,83,4],[11,12,81,2],[11,14,79,2],[12,0,81,8],[12,8,76,4],[12,12,72,4],
 [13,0,69,2],[13,2,72,2],[13,4,77,2],[13,6,81,2],[13,8,79,4],[13,12,77,4],[14,0,79,2],[14,2,77,2],[14,4,74,4],[14,8,71,4],[14,12,74,4],
 [15,0,76,4],[15,4,80,4],[15,8,83,4],[15,12,80,4],[16,0,76,12]];
const mtof=m=>440*Math.pow(2,(m-69)/12);
function renderTheme(sr){
  const BEAT=60/112,BAR=4*BEAT,STEP=BEAT/4,LEN=THEME_LOOP,TAIL=3;
  const oc=new OfflineAudioContext(2,Math.ceil((LEN+TAIL)*sr),sr);
  const G_=v=>{const g=oc.createGain();g.gain.value=v;return g};
  const master=G_(.9);master.connect(oc.destination);
  // reverb
  const ir=oc.createBuffer(2,Math.floor(sr*1.8),sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2.6)*(i<sr*.01?i/(sr*.01):1)}
  const rev=oc.createConvolver();rev.buffer=ir;const revOut=G_(.32);rev.connect(revOut).connect(master);const revIn=G_(1);revIn.connect(rev);
  // sidechain gain (ducks on every kick)
  const scPad=G_(1),scArp=G_(1),scBass=G_(1);
  const pad=G_(1);pad.connect(scPad);scPad.connect(master);scPad.connect(G_(.45)).connect(revIn);
  const arp=G_(1);arp.connect(scArp);scArp.connect(master);
  const mkDelay=(t,fb,mix,pan)=>{const d=oc.createDelay(2);d.delayTime.value=t;const f=G_(fb),m=G_(mix),lp=oc.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3500;
    d.connect(lp).connect(f).connect(d);lp.connect(m);const p=oc.createStereoPanner();p.pan.value=pan;m.connect(p).connect(master);p.connect(G_(.4)).connect(revIn);return d};
  const dL=mkDelay(STEP*3,.38,.42,-.7),dR=mkDelay(STEP*4,.38,.42,.7);scArp.connect(dL);scArp.connect(dR);scArp.connect(G_(.2)).connect(revIn);
  const lead=G_(1);lead.connect(master);const dLead=mkDelay(BEAT*.75,.3,.28,0);lead.connect(dLead);lead.connect(G_(.5)).connect(revIn);
  const bass=G_(1);bass.connect(scBass);scBass.connect(master);
  const drums=G_(1);drums.connect(master);drums.connect(G_(.1)).connect(revIn);
  const hats=oc.createStereoPanner();hats.pan.value=.25;hats.connect(master);
  const nb=oc.createBuffer(1,sr*2,sr),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const noise=(t,dur,type,f,q,peak,dec,out)=>{const s=oc.createBufferSource();s.buffer=nb;const fl=oc.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=oc.createGain();
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+dec);s.connect(fl).connect(g).connect(out);s.start(t,Math.random());s.stop(t+dur)};
  const osc=(type,f,t,end,dest,detune)=>{const o=oc.createOscillator();o.type=type;o.frequency.value=f;if(detune)o.detune.value=detune;o.connect(dest);o.start(t);o.stop(end);return o};
  const env=(g,t,a,v,hold,r)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,t+Math.max(a,hold));g.gain.linearRampToValueAtTime(0,t+Math.max(a,hold)+r)};
  function supersaw(m,t,dur,v){const lp=oc.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2300;lp.Q.value=.3;const g=G_(0);
    const pl=oc.createStereoPanner(),pr=oc.createStereoPanner();pl.pan.value=-.6;pr.pan.value=.6;pl.connect(lp);pr.connect(lp);lp.connect(g).connect(pad);
    [-12,-5,0,5,12].forEach((d,i)=>osc('sawtooth',mtof(m),t,t+dur+.7,i%2?pr:pl,d));env(g,t,.25,v,dur,.5)}
  function pluck(m,t,v,dest){const lp=oc.createBiquadFilter();lp.type='lowpass';lp.Q.value=2;lp.frequency.setValueAtTime(4200,t);lp.frequency.exponentialRampToValueAtTime(900,t+.18);
    const g=G_(0);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+.32);lp.connect(g).connect(dest);
    osc('square',mtof(m),t,t+.34,lp);osc('sawtooth',mtof(m),t,t+.34,lp,3)}
  function leadNote(m,t,dur,v){const lp=oc.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3200;const g=G_(0);lp.connect(g).connect(lead);
    const vib=oc.createOscillator(),vg=G_(0);vib.frequency.value=5.3;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(mtof(m)*.0045,t+.4);vib.connect(vg);
    const sq=G_(.35);sq.connect(lp);[osc('sawtooth',mtof(m),t,t+dur+.3,lp,-5),osc('sawtooth',mtof(m),t,t+dur+.3,lp,5),osc('square',mtof(m),t,t+dur+.3,sq)].forEach(o=>vg.connect(o.frequency));
    vib.start(t);vib.stop(t+dur+.3);env(g,t,.012,v,dur,.18)}
  function bassNote(m,t,dur,v){const g=G_(0);g.connect(bass);osc('sine',mtof(m),t,t+dur+.1,g);const lp=oc.createBiquadFilter();lp.type='lowpass';lp.frequency.value=600;const sg=G_(.4);lp.connect(sg).connect(g);osc('sawtooth',mtof(m),t,t+dur+.1,lp);env(g,t,.004,v,dur,.05)}
  function kick(t,v){const o=oc.createOscillator(),g=G_(0);o.frequency.setValueAtTime(165,t);o.frequency.exponentialRampToValueAtTime(48,t+.09);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+.42);
    o.connect(g).connect(drums);o.start(t);o.stop(t+.45);noise(t,.02,'highpass',2000,.7,v*.25,.012,drums);
    for(const sc of [[scPad,.32],[scArp,.6],[scBass,.55]]){const p=sc[0].gain;p.setValueAtTime(sc[1],t);p.linearRampToValueAtTime(1,t+.26)}}
  function clap(t,v){for(const [o,dec] of [[0,.02],[.011,.02],[.022,.14]])noise(t+o,dec+.05,'bandpass',1800,.9,v,dec,drums)}
  function hat(t,v,open){noise(t,open?.35:.07,'highpass',7500,.6,v,open?.12:.025,hats)}
  function snare(t,v){noise(t,.22,'bandpass',2800,.6,v,.09,drums);const o=oc.createOscillator(),g=G_(0);o.frequency.value=190;g.gain.setValueAtTime(v*.5,t);g.gain.exponentialRampToValueAtTime(.0001,t+.08);o.connect(g).connect(drums);o.start(t);o.stop(t+.1)}
  const arpPat=[0,1,2,3,2,1,2,3,0,1,2,3,4,3,2,1];
  for(let b=0;b<16;b++){
    const tb=b*BAR,ch=TCH[TBARS[b]],full=b>=8;
    ch.forEach((m,i)=>supersaw(m+12,tb,BAR*.96,i?.045:.055));
    const notes=[ch[0]+12,ch[1]+12,ch[2]+12,ch[0]+24,ch[1]+24];
    for(let s=0;s<16;s++)pluck(notes[arpPat[s]],tb+s*STEP,s%4===0?.13:.09,arp);
    let root=ch[0]>=52?ch[0]-12:ch[0];if(root>47)root-=12;
    if(b<4)for(let q=0;q<4;q++)bassNote(root,tb+q*BEAT,BEAT*.85,.42);
    else for(let e=0;e<8;e++)bassNote(root+(e===3||e===7?12:0),tb+e*2*STEP,STEP*1.7,.4);
    for(let q=0;q<4;q++){if(b===15&&q===3)break;kick(tb+q*BEAT,.85);if(b>=4&&(q===1||q===3))clap(tb+q*BEAT,full?.5:.36)}
    for(let s=0;s<16;s++){if(s%4===2)hat(tb+s*STEP,.2);else if(full&&s%2===1)hat(tb+s*STEP,.08)}
    if(full&&b%2===1)hat(tb+14*STEP,.12,true);
    if(b===15){kick(tb+12*STEP,.7);for(let s=12;s<16;s++)snare(tb+s*STEP,.22+.07*(s-12))}
  }
  for(const [bar,st,m,ln] of TLEAD)leadNote(m,(bar-1)*BAR+st*STEP,ln*STEP*.95,.11);
  return oc.startRendering().then(buf=>{
    // wrap the echo and reverb tail around to the start so the loop joins seamlessly
    const L=Math.round(LEN*sr),out=new AudioBuffer({numberOfChannels:2,length:L,sampleRate:sr});
    for(let c=0;c<2;c++){const src=buf.getChannelData(c),d=out.getChannelData(c);d.set(src.subarray(0,L));for(let i=L;i<src.length&&i-L<L;i++)d[i-L]+=src[i];
      let pk=0;for(let i=0;i<L;i++)pk=Math.max(pk,Math.abs(d[i]));if(pk>.95)for(let i=0;i<L;i++)d[i]*=.95/pk}
    return out});
}
// keep the rendered loop in the browser cache (16-bit) so later launches start instantly
const THEME_KEY='/__theme/'+THEME_VER;
async function themeFromCache(){try{const c=await caches.open('gotthard-music');const r=await c.match(THEME_KEY);if(!r)return null;const ab=await r.arrayBuffer();const h=new Uint32Array(ab,0,2),sr=h[0],n=h[1],pcm=new Int16Array(ab,8,n*2);
  const buf=new AudioBuffer({numberOfChannels:2,length:n,sampleRate:sr}),L=buf.getChannelData(0),R=buf.getChannelData(1);for(let i=0;i<n;i++){L[i]=pcm[2*i]/32767;R[i]=pcm[2*i+1]/32767}return buf}catch(e){return null}}
async function themeToCache(buf){try{const n=buf.length,ab=new ArrayBuffer(8+n*4),h=new Uint32Array(ab,0,2),pcm=new Int16Array(ab,8,n*2),L=buf.getChannelData(0),R=buf.getChannelData(1);h[0]=buf.sampleRate;h[1]=n;
  for(let i=0;i<n;i++){pcm[2*i]=Math.max(-1,Math.min(1,L[i]))*32767;pcm[2*i+1]=Math.max(-1,Math.min(1,R[i]))*32767}
  const c=await caches.open('gotthard-music');await c.put(THEME_KEY,new Response(ab))}catch(e){}}
function decodeTheme(){
  if(AU.themeP)return AU.themeP;
  AU.themeP=(async()=>{let buf=await themeFromCache();if(!buf){if(!window.OfflineAudioContext)throw 0;buf=await renderTheme(28000);themeToCache(buf)}AU.loopA=0;AU.loopB=buf.duration;AU.themeBuf=buf;return buf})()
    .catch(e=>{AU.themeP=null;throw e});
  return AU.themeP;
}
setTimeout(()=>{if(OPT.music!==false)decodeTheme().catch(()=>{})},1500);   // prepare during the title screen, once it is showing
function musicStart(){
  if(!AU.ctx||OPT.music===false||AU.musicOn)return;
  AU.musicOn=true;
  decodeTheme().then(buf=>{
    if(!AU.musicOn||AU.mSrc)return;
    const c=AU.ctx,t=c.currentTime,s=c.createBufferSource();s.buffer=buf;s.loop=true;s.loopStart=AU.loopA;s.loopEnd=AU.loopB;s.connect(AU.music);
    AU.music.gain.cancelScheduledValues(t);AU.music.gain.setValueAtTime(0,t);AU.music.gain.linearRampToValueAtTime(.5,t+1.2);
    s.start(t+.03,AU.loopA);AU.mSrc=s;
  }).catch(()=>{AU.musicOn=false});
}
function musicStop(){
  if(!AU.musicOn)return;AU.musicOn=false;
  const c=AU.ctx,t=c.currentTime,s=AU.mSrc;AU.mSrc=null;AU.music.gain.cancelScheduledValues(t);AU.music.gain.setValueAtTime(AU.music.gain.value,t);AU.music.gain.linearRampToValueAtTime(0,t+.8);
  if(s)setTimeout(()=>{try{s.stop()}catch(e){}},900);
}
function setSound(on){OPT.sound=on;saveOpt();if(AU.sfx)AU.sfx.gain.value=on?.9:0}
function setMusic(on){OPT.music=on;saveOpt();if(on){auInit();if(AU.want)musicStart()}else musicStop()}
function saveOpt(){try{localStorage.setItem('bog-opt',JSON.stringify(OPT))}catch(e){}}
// iOS only allows sound after a tap: start audio (and menu music) on the first touch anywhere
// iPhones only unlock sound on the END of a touch (touchend / pointerup), not when the finger first lands,
// so listen to every kind of first interaction and start the menu music on whichever comes first
const unlock=()=>{if(auInit()&&AU.want)musicStart();if(AU.ctx&&AU.ctx.state==='running'&&AU.mSrc)for(const ev of ['pointerdown','pointerup','touchend','click','keydown'])removeEventListener(ev,unlock,true)};
for(const ev of ['pointerdown','pointerup','touchend','click','keydown'])addEventListener(ev,unlock,{capture:true});
setInterval(()=>{try{battleTick()}catch(e){}},400);
