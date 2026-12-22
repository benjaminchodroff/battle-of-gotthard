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
/* ---------- home screen theme: a composed 16-bar march in D minor ---------- */
const D4=293.66,nf=s=>D4*Math.pow(2,s/12);
// melody: [semitones from D4 (null = rest), length in eighth notes]
const THEME_MEL=[
 [0,2],[7,3],[5,1],[3,2], [8,4],[7,2],[5,2], [2,3],[3,1],[5,2],[10,2], [7,8],
 [0,2],[7,3],[5,1],[3,2], [12,4],[10,2],[8,2], [7,3],[5,1],[3,2],[2,2], [0,8],
 [3,2],[7,2],[10,4], [2,2],[5,2],[10,4], [12,3],[10,1],[8,2],[7,2], [5,6],[7,2],
 [8,2],[7,2],[5,2],[3,2], [5,2],[3,2],[2,2],[0,2], [2,4],[7,4], [7,4],[null,4]];
// one chord per bar: [root, third, fifth] in semitones from D4
const CHD={Dm:[0,3,7],Bb:[-4,0,3],C:[-2,2,5],A:[-5,-1,2],F:[-9,-5,-2],Gm:[-7,-4,0]};
const THEME_BARS=['Dm','Bb','C','A','Dm','Bb','A','Dm','F','C','Gm','C','Bb','Gm','A','A'];
/* The theme is rendered once, ahead of time, into an audio buffer (OfflineAudioContext) and then looped.
   Scheduling notes live from a timer stuttered on phones whenever the game was busy drawing. */
function renderTheme(sr){
  const E=60/100/2,BARS=THEME_BARS.length,LEN=BARS*8*E,TAIL=2.5;
  const oc=new OfflineAudioContext(2,Math.ceil((LEN+TAIL)*sr),sr);
  const master=oc.createGain();master.gain.value=1.3;
  // soft room reverb from a decaying noise impulse
  const ir=oc.createBuffer(2,Math.floor(sr*1.6),sr);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)}
  const rev=oc.createConvolver();rev.buffer=ir;const wet=oc.createGain();wet.gain.value=.28;
  const dry=oc.createGain();dry.gain.value=.9;
  dry.connect(master);dry.connect(rev);rev.connect(wet).connect(master);master.connect(oc.destination);
  const nb=oc.createBuffer(1,sr,sr),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const pan=(p)=>{const n=oc.createStereoPanner?oc.createStereoPanner():null;if(n){n.pan.value=p;n.connect(dry);return n}return dry};
  const pL=pan(-.35),pR=pan(.35),pC=dry;
  function adsr(g,t,a,v,dur,r){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,Math.max(t+a,t+dur-r*.3));g.gain.linearRampToValueAtTime(0,t+dur+r)}
  function lead(t,f,dur){ // warm horn/flute: two soft oscillators, gentle vibrato after the attack
    const g=oc.createGain(),lp=oc.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1500;lp.Q.value=.4;
    const o1=oc.createOscillator(),o2=oc.createOscillator(),vib=oc.createOscillator(),vg=oc.createGain();
    o1.type='triangle';o2.type='sawtooth';o1.frequency.value=f;o2.frequency.value=f;o2.detune.value=4;
    const g2=oc.createGain();g2.gain.value=.18;vib.frequency.value=5;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(f*.004,t+.35);
    vib.connect(vg);vg.connect(o1.frequency);vg.connect(o2.frequency);o1.connect(lp);o2.connect(g2).connect(lp);lp.connect(g).connect(pC);
    adsr(g,t,.06,.16,dur,.12);for(const o of [o1,o2,vib]){o.start(t);o.stop(t+dur+.3)}}
  function pad(t,fs,dur){ // string pad holding the chord for the bar
    for(const f of fs){const g=oc.createGain(),lp=oc.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;
      for(const dt of [-6,6]){const o=oc.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dt;o.connect(lp);o.start(t);o.stop(t+dur+.8)}
      lp.connect(g).connect(f<220?pL:pR);adsr(g,t,.35,.022,dur,.6)}}
  function harp(t,f,v){const o=oc.createOscillator(),g=oc.createGain(),lp=oc.createBiquadFilter();o.type='triangle';o.frequency.value=f;lp.type='lowpass';lp.frequency.setValueAtTime(2600,t);lp.frequency.exponentialRampToValueAtTime(500,t+.5);
    o.connect(lp).connect(g).connect(pR);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+.9);o.start(t);o.stop(t+1)}
  function bass(t,f,dur){const o=oc.createOscillator(),o2=oc.createOscillator(),g=oc.createGain();o.type='sine';o2.type='triangle';o.frequency.value=f;o2.frequency.value=f*2;const g2=oc.createGain();g2.gain.value=.25;
    o.connect(g);o2.connect(g2).connect(g);g.connect(pL);adsr(g,t,.02,.2,dur,.12);o.start(t);o2.start(t);o.stop(t+dur+.2);o2.stop(t+dur+.2)}
  function timp(t,v){const o=oc.createOscillator(),g=oc.createGain();o.type='sine';o.frequency.setValueAtTime(98,t);o.frequency.exponentialRampToValueAtTime(70,t+.5);o.connect(g).connect(pC);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.9);o.start(t);o.stop(t+1)}
  function brush(t,v){const s=oc.createBufferSource();s.buffer=nb;const f=oc.createBiquadFilter();f.type='bandpass';f.frequency.value=5000;f.Q.value=.6;const g=oc.createGain();
    s.connect(f).connect(g).connect(pR);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+.12);s.start(t,Math.random()*.5);s.stop(t+.15)}
  // melody
  let acc=0;for(const [n,l] of THEME_MEL){if(n!=null)lead(acc*E,nf(n),l*E*.95);acc+=l}
  // accompaniment, bar by bar
  for(let bar=0;bar<BARS;bar++){const t0=bar*8*E,ch=CHD[THEME_BARS[bar]];
    pad(t0,ch.map(s=>nf(s-12)),8*E);
    for(let b8=0;b8<8;b8++){const t=t0+b8*E;harp(t,nf(ch[[0,1,2,1,0,1,2,1][b8]]+12),b8%2?.035:.05);if(b8===2||b8===6)brush(t,.05)}
    bass(t0,nf(ch[0]-24),4*E*.9);bass(t0+4*E,nf(ch[2]-24),4*E*.9);
    timp(t0,bar%4===0?.28:.18);if(bar%4===3){brush(t0+6*E,.07);brush(t0+7*E,.08);brush(t0+7.5*E,.1)}
  }
  return oc.startRendering().then(buf=>{
    // fold the reverb tail back onto the start so the loop is seamless
    const L=Math.round(LEN*sr),out=new AudioBuffer({numberOfChannels:2,length:L,sampleRate:sr});
    for(let c=0;c<2;c++){const src=buf.getChannelData(c),d=out.getChannelData(c);d.set(src.subarray(0,L));for(let i=L;i<src.length;i++)d[i-L]+=src[i]}
    return out});
}
function musicStart(){
  if(!AU.ctx||OPT.music===false||AU.musicOn)return;
  AU.musicOn=true;
  const play=()=>{
    if(!AU.musicOn||AU.mSrc)return;
    const c=AU.ctx,t=c.currentTime,s=c.createBufferSource();s.buffer=AU.themeBuf;s.loop=true;s.connect(AU.music);
    AU.music.gain.cancelScheduledValues(t);AU.music.gain.setValueAtTime(0,t);AU.music.gain.linearRampToValueAtTime(.6,t+1.5);
    s.start(t+.05);AU.mSrc=s;
  };
  if(AU.themeBuf)play();
  else{prepTheme();AU.onTheme=play}
}
// render the theme as soon as the page loads (no tap needed for offline rendering), so it's ready when audio starts
function prepTheme(){if(AU.themeBuf||AU.rendering||!window.OfflineAudioContext)return;AU.rendering=true;renderTheme(24000).then(b=>{AU.themeBuf=b;AU.rendering=false;if(AU.onTheme){const f=AU.onTheme;AU.onTheme=null;f()}}).catch(()=>{AU.rendering=false})}
setTimeout(()=>{if(OPT.music!==false)prepTheme()},400);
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
