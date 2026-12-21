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
function horn(t,f,dur,v){const c=AU.ctx,o=c.createOscillator(),o2=c.createOscillator(),lp=c.createBiquadFilter(),g=c.createGain(),vib=c.createOscillator(),vg=c.createGain();
  o.type='sawtooth';o2.type='triangle';o.frequency.value=f;o2.frequency.value=f/2;vib.frequency.value=5.2;vg.gain.value=f*.006;vib.connect(vg);vg.connect(o.frequency);
  lp.type='lowpass';lp.Q.value=.7;lp.frequency.setValueAtTime(700,t);lp.frequency.linearRampToValueAtTime(1900,t+.08);lp.frequency.setTargetAtTime(1100,t+.1,dur*.5);
  const g2=c.createGain();g2.gain.value=.5;o2.connect(g2).connect(lp);o.connect(lp);lp.connect(g).connect(AU.music);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.05);g.gain.setValueAtTime(v*.85,t+Math.max(.06,dur-.08));g.gain.linearRampToValueAtTime(0,t+dur+.05);
  for(const x of [o,o2,vib]){x.start(t);x.stop(t+dur+.1)}}
function pluck(t,f,v){const c=AU.ctx,o=c.createOscillator(),lp=c.createBiquadFilter(),g=c.createGain();
  o.type='triangle';o.frequency.value=f;lp.type='lowpass';lp.frequency.setValueAtTime(3000,t);lp.frequency.exponentialRampToValueAtTime(600,t+.4);
  o.connect(lp).connect(g).connect(AU.music);env(g,t,.004,v,.7);o.start(t);o.stop(t+.8)}
function bassN(t,f,dur,v){const c=AU.ctx,o=c.createOscillator(),lp=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o.frequency.value=f;lp.type='lowpass';lp.frequency.value=380;
  o.connect(lp).connect(g).connect(AU.music);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.setTargetAtTime(0,t+dur*.7,.06);o.start(t);o.stop(t+dur+.3)}
function timp(t,v){tone(t,'sine',110,62,.45,v,AU.music);nz(t,.06,'lowpass',400,1,v*.5,AU.music)}
function snare(t,v){nz(t,.09,'bandpass',2400,.8,v,AU.music);tone(t,'triangle',220,160,.05,v*.3,AU.music)}
let drone=null;
function musicStart(){
  if(!AU.ctx||OPT.music===false||AU.musicOn)return;
  AU.musicOn=true;const c=AU.ctx,t=c.currentTime;
  AU.music.gain.cancelScheduledValues(t);AU.music.gain.setValueAtTime(AU.music.gain.value,t);AU.music.gain.linearRampToValueAtTime(.55,t+1.5);
  const E=60/100/2;           // one eighth note at 100 beats per minute
  const starts=[];let acc=0;for(const [,l] of THEME_MEL){starts.push(acc);acc+=l}
  const LOOP=THEME_BARS.length*8;
  AU.mNext=t+.15;AU.mStep=0;
  AU.mTimer=setInterval(()=>{
    while(AU.mNext<AU.ctx.currentTime+.4){
      const s=AU.mStep%LOOP,bar=Math.floor(s/8),b8=s%8,ch=CHD[THEME_BARS[bar]],tt=AU.mNext,lap=Math.floor(AU.mStep/LOOP);
      // melody (rests for the first 4 bars of the very first pass, so the theme builds up)
      const mi=starts.indexOf(s);if(mi>=0&&THEME_MEL[mi][0]!=null&&!(lap===0&&AU.introBars&&bar<4))horn(tt,nf(THEME_MEL[mi][0]),THEME_MEL[mi][1]*E,.11);
      // harp arpeggio
      const arp=[0,1,2,1,0,1,2,1][b8];pluck(tt,nf(ch[arp]+12),b8%2?.045:.065);
      // bass on beats 1 and 3, a walk-up on the last eighth of each section
      if(b8===0||b8===4)bassN(tt,nf(ch[b8?2:0]-24),E*3.6,.16);
      // drums: timpani on 1, snare on 2 and 4, a roll into each 4-bar phrase
      if(b8===0)timp(tt,bar%4===0?.32:.22);if(b8===2||b8===6)snare(tt,.06);
      if(bar%4===3&&b8>=6){snare(tt,.08);snare(tt+E/2,.1)}
      AU.mNext+=E;AU.mStep++;
    }
  },100);
}
function musicStop(){
  if(!AU.musicOn)return;AU.musicOn=false;clearInterval(AU.mTimer);
  const t=AU.ctx.currentTime;AU.music.gain.setTargetAtTime(0,t,.5);
}
function setSound(on){OPT.sound=on;saveOpt();if(AU.sfx)AU.sfx.gain.value=on?.9:0}
function setMusic(on){OPT.music=on;saveOpt();if(on){auInit();if(AU.want)musicStart()}else musicStop()}
function saveOpt(){try{localStorage.setItem('bog-opt',JSON.stringify(OPT))}catch(e){}}
// iOS only allows sound after a tap: start audio (and menu music) on the first touch anywhere
addEventListener('pointerdown',()=>{if(auInit()&&AU.want)musicStart()},{capture:true});
setInterval(()=>{try{battleTick()}catch(e){}},400);
