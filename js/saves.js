'use strict';
/* Saved single-player games: as many as you like, each with a delete button.
   Full games are kept in IndexedDB (plenty of room); a small list of them is kept in localStorage so the
   home screen can show it straight away. The game you are playing also keeps its quick crash-safe copy. */
const SAVES_KEY='bog-saves';
let idbP=null;
function idb(){
  if(idbP)return idbP;
  idbP=new Promise((ok,no)=>{try{const r=indexedDB.open('gotthard',1);r.onupgradeneeded=()=>r.result.createObjectStore('saves');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}});
  return idbP;
}
const idbDo=(mode,fn)=>idb().then(db=>new Promise((ok,no)=>{const tx=db.transaction('saves',mode),st=tx.objectStore('saves'),r=fn(st);tx.oncomplete=()=>ok(r&&r.result);tx.onerror=()=>no(tx.error)}));
const idbPut=(id,v)=>idbDo('readwrite',st=>st.put(v,id));
const idbGet=id=>idbDo('readonly',st=>st.get(id));
const idbDel=id=>idbDo('readwrite',st=>st.delete(id));
function savesList(){try{return JSON.parse(localStorage.getItem(SAVES_KEY)||'[]')}catch(e){return[]}}
function savesWrite(l){try{localStorage.setItem(SAVES_KEY,JSON.stringify(l))}catch(e){}}
// called with every autosave of a single-player game
let lastIdb=0;
function saveToList(force){
  if(!G||G.over||NET.role||!G.t||G.t<5)return;
  if(!G.saveId)G.saveId=Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  const meta={id:G.saveId,land:G.land||'europe',age:G.age&&G.age[ME]||0,min:Math.floor(G.t/60),diff:G.diff||'easy',size:OPT.size,foes:G.foes,at:Date.now()};
  const l=savesList().filter(s=>s.id!==meta.id);l.unshift(meta);savesWrite(l);
  if(!force&&Date.now()-lastIdb<14000)return;lastIdb=Date.now();
  idbPut(G.saveId,{G,sel,cam,v:2,at:Date.now(),size:OPT.size}).catch(e=>logErr&&logErr(e));
}
function savedGamesScreen(){
  const l=savesList(),cur=G&&G.saveId;
  const rows=l.map(s=>`<div class="trow"><div><b>${LANDS[s.land]||'Europe'} · ${AGES[s.age]} Age</b><small>${s.min} min · ${cap(s.diff)} · ${cap(s.size||'')} map · ${s.foes||1} rival${(s.foes||1)>1?'s':''}</small><small>${new Date(s.at).toLocaleString([], {dateStyle:'medium',timeStyle:'short'})}${s.id===cur?' · current':''}</small></div>
    <div style="display:flex;gap:6px"><button class="sm" data-play="${s.id}">Play</button><button class="sm" data-del="${s.id}" aria-label="Delete">✕</button></div></div>`).join('');
  overlay(`<h1 style="font-size:28px">Saved games</h1>
  <div style="text-align:left;max-height:58vh;overflow:auto;margin:6px 0 12px">${rows||'<p class="dd">No saved games yet. Single-player games save themselves as you play.</p>'}</div>
  <button class="big alt" id="sb">Back</button>`,true);
  $('sb').onclick=()=>intro();
  document.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>playSaved(b.dataset.play,b));
  document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{
    if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Delete?';setTimeout(()=>{if(b.isConnected){b.dataset.sure='';b.textContent='✕'}},3000);return}
    const id=b.dataset.del;savesWrite(savesList().filter(s=>s.id!==id));idbDel(id).catch(()=>{});
    if(G&&G.saveId===id){try{localStorage.removeItem(SAVE_KEY)}catch(e){}}
    savedGamesScreen()});
}
function playSaved(id,btn){
  if(G&&G.saveId===id&&hasGame()){startAudio();hideOv();running=true;ui(true);drawMini();return}
  if(btn){btn.disabled=true;btn.textContent='…'}
  saveToList(true);
  idbGet(id).then(d=>{
    if(!d||!restoreG(d)){msg('That saved game could not be opened');if(btn){btn.disabled=false;btn.textContent='Play'}return}
    if(d.size)OPT.size=d.size;G.saveId=id;
    buildTerrain();startAudio();hideOv();running=true;ui(true);drawMini();saveGame();
  }).catch(e=>{logErr&&logErr(e);msg('That saved game could not be opened')});
}
