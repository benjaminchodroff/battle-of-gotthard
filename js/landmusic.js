'use strict';
/* Soft background music for each land, played quietly during a game (separate from the home-screen theme).
   Each loop is composed and rendered in the browser once (OfflineAudioContext), then kept in the cache.
   Europe: alphorn and accordion in a gentle Alpine waltz-like lilt. Egypt: oud and frame drum in the Hijaz mode.
   India: tanpura drone, sitar and tabla in a morning raga. China: guzheng and bamboo flute on the pentatonic scale.
   Mexico: marimba, guitar strums and shaker. */
const LM_VER='land-1';
const LM={
  europe:{bpm:84,root:53,scale:[0,2,4,5,7,9,11],mel:[0,2,4,7,4,2,4,5, 4,2,0,2,4,4,2,0, 7,9,7,4,5,4,2,0, 2,4,5,4,2,0,-3,0],chords:[[0,4,7],[5,9,12],[7,11,14],[0,4,7]],lead:'alphorn',pad:'accordion',drum:'none'},
  egypt:{bpm:96,root:50,scale:[0,1,4,5,7,8,10],mel:[0,1,4,5,4,1,0,1, 4,5,7,8,7,5,4,1, 7,8,10,8,7,5,4,5, 4,1,0,1,4,1,0,0],chords:[[0,7],[0,7],[5,12],[0,7]],lead:'oud',pad:'drone',drum:'frame'},
  india:{bpm:76,root:49,scale:[0,1,4,5,7,8,11],mel:[0,1,4,1,0,-1,0,4, 5,7,8,7,5,4,1,0, 7,8,11,12,11,8,7,5, 4,5,4,1,0,1,0,0],chords:[[0,7,12],[0,7,12],[0,7,12],[0,7,12]],lead:'sitar',pad:'tanpura',drum:'tabla'},
  china:{bpm:80,root:55,scale:[0,2,4,7,9],mel:[0,2,4,7,9,7,4,2, 4,7,9,12,9,7,4,4, 9,12,14,12,9,7,9,7, 4,2,4,7,4,2,0,0],chords:[[0,7],[-3,4],[-5,2],[0,7]],lead:'zheng',pad:'flute',drum:'gong'},
  mexico:{bpm:104,root:57,scale:[0,2,4,5,7,9,10],mel:[0,4,7,9,7,4,5,4, 2,5,9,10,9,5,4,2, 7,9,10,12,10,9,7,5, 4,5,4,2,0,2,0,0],chords:[[0,4,7],[5,9,12],[7,10,14],[0,4,7]],lead:'marimba',pad:'guitar',drum:'shaker'}
};
function renderLand(land,sr){
  const L=LM[land]||LM.europe,BEAT=60/L.bpm,BAR=BEAT*4,BARS=8,LEN=BARS*BAR,TAIL=2.5;
  const oc=new OfflineAudioContext(2,Math.ceil((LEN+TAIL)*sr),sr);
  const G_=v=>{const g=oc.createGain();g.gain.value=v;return g};
  const master=G_(.8);master.connect(oc.destination);
  const ir=oc.createBuffer(2,Math.floor(sr*2.2),sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2.4)}
  const rev=oc.createConvolver();rev.buffer=ir;rev.connect(G_(.4)).connect(master);const wet=G_(1);wet.connect(rev);
  const bus=(v,r,pan)=>{const g=G_(v),p=oc.createStereoPanner();p.pan.value=pan||0;g.connect(p).connect(master);p.connect(G_(r)).connect(wet);return g};
  const leadB=bus(.9,.5,.1),padB=bus(.5,.6,-.15),drB=bus(.8,.15,.05);
  const mtof=m=>440*Math.pow(2,(m-69)/12),deg=n=>{const s=L.scale,o=Math.floor(n/s.length),i=((n%s.length)+s.length)%s.length;return L.root+12+s[i]+12*o};
  const nb=oc.createBuffer(1,sr,sr),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const noise=(t,type,f,q,v,dec,out)=>{const s=oc.createBufferSource();s.buffer=nb;const fl=oc.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=G_(0);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+dec);s.connect(fl).connect(g).connect(out);s.start(t,Math.random()*.5);s.stop(t+dec+.05)};
  const osc=(type,f,t,end,out,det)=>{const o=oc.createOscillator();o.type=type;o.frequency.value=f;if(det)o.detune.value=det;o.connect(out);o.start(t);o.stop(end);return o};
  // ---- instruments ----
  function pluck(m,t,v,bright,decay,out,bend){const lp=oc.createBiquadFilter();lp.type='lowpass';lp.Q.value=1.5;lp.frequency.setValueAtTime(bright,t);lp.frequency.exponentialRampToValueAtTime(500,t+decay*.6);
    const g=G_(0);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+decay);lp.connect(g).connect(out);
    const a=osc('sawtooth',mtof(m),t,t+decay+.05,lp),b=osc('triangle',mtof(m),t,t+decay+.05,lp,4);if(bend){a.frequency.setValueAtTime(mtof(m-1),t);a.frequency.linearRampToValueAtTime(mtof(m),t+.08)}}
  function wind(m,t,dur,v,out,type,vibr){const lp=oc.createBiquadFilter();lp.type='lowpass';lp.frequency.value=type==='flute'?2600:1400;const g=G_(0);lp.connect(g).connect(out);
    const o=osc(type==='flute'?'sine':'triangle',mtof(m),t,t+dur+.4,lp);
    if(type!=='flute'){const h=G_(.18);h.connect(lp);osc('sine',mtof(m)*2,t,t+dur+.4,h)}
    const vb=oc.createOscillator(),vg=G_(0);vb.frequency.value=vibr||5;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(mtof(m)*.006,t+dur*.5);vb.connect(vg).connect(o.frequency);vb.start(t);vb.stop(t+dur+.4);
    if(type==='flute')noise(t,'bandpass',mtof(m)*2,3,v*.15,.12,out);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(type==='flute'?.06:.18));g.gain.setValueAtTime(v,t+dur);g.gain.linearRampToValueAtTime(0,t+dur+.35)}
  function mallet(m,t,v,out){for(const [mul,dv,dec] of [[1,1,.5],[4,.3,.12],[10,.1,.05]]){const g=G_(0);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*dv,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+dec);g.connect(out);osc('sine',mtof(m)*mul,t,t+dec+.05,g)}}
  function padChord(ch,t,dur,v,kind){const lp=oc.createBiquadFilter();lp.type='lowpass';lp.frequency.value=kind==='accordion'?1800:900;const g=G_(0);lp.connect(g).connect(padB);
    for(const n of ch){const f=mtof(L.root+n);if(kind==='accordion'){osc('square',f,t,t+dur+.4,lp,-6);osc('square',f,t,t+dur+.4,lp,6)}else{osc('sawtooth',f,t,t+dur+.4,lp,-4);osc('sawtooth',f*1.002,t,t+dur+.4,lp,4)}}
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.4);g.gain.setValueAtTime(v,t+dur);g.gain.linearRampToValueAtTime(0,t+dur+.4)}
  function thump(t,f,v,dec){const o=oc.createOscillator(),g=G_(0);o.frequency.setValueAtTime(f*1.6,t);o.frequency.exponentialRampToValueAtTime(f,t+.06);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+dec);o.connect(g).connect(drB);o.start(t);o.stop(t+dec+.05)}
  // ---- the loop ----
  for(let b=0;b<BARS;b++){
    const tb=b*BAR,ch=L.chords[b%4];
    // pads, drones and strums
    if(L.pad==='accordion'||L.pad==='drone')padChord(ch,tb,BAR*.95,L.pad==='drone'?.05:.04,L.pad);
    else if(L.pad==='tanpura')[7,12,12,0].forEach((n,i)=>pluck(L.root+n-12,tb+i*BEAT,.06,1600,1.6,padB));
    else if(L.pad==='flute'){if(b%2===0)wind(deg(4+(b%4?2:0))+12,tb+BEAT*2,BEAT*1.8,.06,padB,'flute',4.5)}
    else if(L.pad==='guitar')for(const q of [0,1.5,3])ch.forEach((n,i)=>pluck(L.root+n,tb+q*BEAT+i*.018,.045,2600,.45,padB));
    // drums
    for(let q=0;q<4;q++){const t=tb+q*BEAT;
      if(L.drum==='frame'){thump(t,q%2?110:70,q===0?.5:.3,.25);if(q===1||q===3)noise(t+BEAT/2,'bandpass',2200,1.5,.08,.06,drB)}
      if(L.drum==='tabla'){thump(t,q===0?60:150,q===0?.45:.25,q===0?.5:.15);noise(t+BEAT*.5,'bandpass',3000,4,.05,.05,drB);if(q===2)thump(t+BEAT*.75,220,.18,.12)}
      if(L.drum==='shaker'){for(let s=0;s<4;s++)noise(t+s*BEAT/4,'highpass',6000,.7,s%2?.04:.07,.05,drB);if(q===0||q===2)thump(t,80,.3,.25)}
      if(L.drum==='gong'&&q===0&&b%4===0){noise(t,'bandpass',300,.8,.12,2.5,drB);thump(t,90,.2,1.8)}}
    // melody: four notes a bar, from the land's phrase
    for(let s=0;s<4;s++){const n=L.mel[(b*4+s)%L.mel.length],m=deg(n),t=tb+s*BEAT;
      if(L.lead==='alphorn'){if(s%2===0)wind(m-12,t,BEAT*1.7,.12,leadB,'horn',4)}
      else if(L.lead==='oud')pluck(m,t,.11,2400,.9,leadB,s===0);
      else if(L.lead==='sitar'){pluck(m,t,.1,4200,1.3,leadB,true);if(s===3)pluck(deg(n+1),t+BEAT/2,.06,4200,.6,leadB)}
      else if(L.lead==='zheng'){pluck(m,t,.1,3400,1.1,leadB,s===2);if(s%2)pluck(m+12,t+BEAT/2,.05,3400,.6,leadB)}
      else if(L.lead==='marimba'){mallet(m,t,.14,leadB);mallet(deg(n+2),t+BEAT/2,.08,leadB)}}
  }
  return oc.startRendering().then(buf=>{
    const n=Math.round(LEN*sr),out=new AudioBuffer({numberOfChannels:2,length:n,sampleRate:sr});
    for(let c=0;c<2;c++){const src=buf.getChannelData(c),d=out.getChannelData(c);d.set(src.subarray(0,n));for(let i=n;i<src.length&&i-n<n;i++)d[i-n]+=src[i];}
    // even out loudness between lands (by average level), without clipping
    let pk=0,ss=0;for(let c=0;c<2;c++){const d=out.getChannelData(c);for(let i=0;i<n;i++){pk=Math.max(pk,Math.abs(d[i]));ss+=d[i]*d[i]}}
    const k=Math.min(.85/Math.max(pk,1e-6),.11/Math.max(Math.sqrt(ss/(2*n)),1e-6));for(let c=0;c<2;c++){const d=out.getChannelData(c);for(let i=0;i<n;i++)d[i]*=k}
    return out});
}
// cache each land's loop like the home theme
async function lmFromCache(land){try{const c=await caches.open('gotthard-music'),r=await c.match('/__theme/'+LM_VER+'-'+land);if(!r)return null;const ab=await r.arrayBuffer(),h=new Uint32Array(ab,0,2),sr=h[0],n=h[1],pcm=new Int16Array(ab,8,n*2),buf=new AudioBuffer({numberOfChannels:2,length:n,sampleRate:sr}),Lc=buf.getChannelData(0),Rc=buf.getChannelData(1);for(let i=0;i<n;i++){Lc[i]=pcm[2*i]/32767;Rc[i]=pcm[2*i+1]/32767}return buf}catch(e){return null}}
async function lmToCache(land,buf){try{const n=buf.length,ab=new ArrayBuffer(8+n*4),h=new Uint32Array(ab,0,2),pcm=new Int16Array(ab,8,n*2),Lc=buf.getChannelData(0),Rc=buf.getChannelData(1);h[0]=buf.sampleRate;h[1]=n;for(let i=0;i<n;i++){pcm[2*i]=Math.max(-1,Math.min(1,Lc[i]))*32767;pcm[2*i+1]=Math.max(-1,Math.min(1,Rc[i]))*32767}const c=await caches.open('gotthard-music');await c.put('/__theme/'+LM_VER+'-'+land,new Response(ab))}catch(e){}}
const LMB={};
function landBuf(land){if(!LMB[land])LMB[land]=(async()=>{let b=await lmFromCache(land);if(!b){if(!window.OfflineAudioContext)throw 0;b=await renderLand(land,24000);lmToCache(land,b)}return b})().catch(e=>{delete LMB[land];throw e});return LMB[land]}
// play softly while a game is on screen; fades out behind menus
function landMusicStart(){
  if(OPT.gmusic===false||!G||!AU.ctx||AU.lmOn)return;
  const land=G.land||'europe';AU.lmOn=land;
  if(!AU.lm){AU.lm=AU.ctx.createGain();AU.lm.gain.value=0;AU.lm.connect(AU.master||AU.ctx.destination)}
  landBuf(land).then(buf=>{
    if(AU.lmOn!==land||AU.lmSrc)return;
    const c=AU.ctx,t=c.currentTime,s=c.createBufferSource();s.buffer=buf;s.loop=true;s.connect(AU.lm);
    AU.lm.gain.cancelScheduledValues(t);AU.lm.gain.setValueAtTime(0,t);AU.lm.gain.linearRampToValueAtTime(.22,t+2.5);s.start(t+.05);AU.lmSrc=s;
  }).catch(()=>{AU.lmOn=false});
}
function landMusicStop(){
  if(!AU.lmOn)return;AU.lmOn=false;const s=AU.lmSrc;AU.lmSrc=null;if(!AU.ctx||!AU.lm)return;
  const t=AU.ctx.currentTime;AU.lm.gain.cancelScheduledValues(t);AU.lm.gain.setValueAtTime(AU.lm.gain.value,t);AU.lm.gain.linearRampToValueAtTime(0,t+.8);if(s)setTimeout(()=>{try{s.stop()}catch(e){}},900);
}
function setGameMusic(on){OPT.gmusic=on;saveOpt();if(on){auInit();if(running&&$('ov').hidden)landMusicStart()}else landMusicStop()}
