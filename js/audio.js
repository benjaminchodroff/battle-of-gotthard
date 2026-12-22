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
   A pre-produced 34-second synthwave loop (112 BPM, A minor), stored as AAC split into small text chunks
   under music/. It is decoded once and looped by the audio engine, so busy frames can't make it stutter. */
const THEME_PARTS=8,THEME_LOOP=16*4*60/112;
let themeBytes=null;
function fetchTheme(){
  if(themeBytes)return themeBytes;
  themeBytes=Promise.all(Array.from({length:THEME_PARTS},(_,i)=>fetch('music/theme-'+i+'.b64').then(r=>{if(!r.ok)throw 0;return r.text()})))
    .then(parts=>{const s=atob(parts.join('').replace(/\s/g,''));const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer})
    .catch(e=>{themeBytes=null;throw e});
  return themeBytes;
}
setTimeout(()=>{fetchTheme().catch(()=>{})},200);   // download early; decoding waits for the first tap
function decodeTheme(){
  if(AU.themeP)return AU.themeP;
  AU.themeP=fetchTheme().then(ab=>new Promise((ok,no)=>AU.ctx.decodeAudioData(ab.slice(0),ok,no))).then(buf=>{
    // skip the encoder's silent lead-in so the loop joins without a gap
    const d=buf.getChannelData(0);let off=0;for(let i=0;i<Math.min(d.length,16384);i++){if(Math.abs(d[i])>2e-4){off=i;break}}
    AU.loopA=off/buf.sampleRate;AU.loopB=Math.min(buf.duration,AU.loopA+THEME_LOOP);AU.themeBuf=buf;return buf;
  }).catch(e=>{AU.themeP=null;throw e});
  return AU.themeP;
}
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
addEventListener('pointerdown',()=>{if(auInit()&&AU.want)musicStart()},{capture:true});
setInterval(()=>{try{battleTick()}catch(e){}},400);
