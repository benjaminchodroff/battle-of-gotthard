# Battle of Gotthard browser test (see tests/README.md). Prints what it checks; read the output.
import os
SITE=os.environ.get('SITE','http://localhost:8765').rstrip('/')
RELAY=os.environ.get('RELAY','ws://127.0.0.1:8787')
OUT=os.environ.get('OUT','/tmp/gotthard-tests');os.makedirs(OUT,exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        pg=await (await b.new_context(viewport={'width':390,'height':760})).new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(SITE+'/');await pg.wait_for_timeout(800);await pg.evaluate("localStorage.clear()")
        await pg.click('#solo');await pg.click('#go');await pg.wait_for_timeout(1000)
        r=await pg.evaluate("""(()=>{running=false;const out=[];
          out.push('straight-ish '+JSON.stringify(lineTiles([10,10],[20,12])));
          out.push('L '+JSON.stringify(lineTiles([10,10],[14,16])));
          const adj=t=>t.every((p,i)=>i===0||Math.abs(p[0]-t[i-1][0])+Math.abs(p[1]-t[i-1][1])===1);
          let ok=true;for(let i=0;i<300;i++){const a=[50+(i%17),50+(i%7)],c=[50+((i*13)%31),50+((i*7)%29)];if(!adj(lineTiles(a,c)))ok=false}out.push('all pieces touch along a side: '+ok);
          // a blocked fence builds nothing
          const tc=G.ents.find(e=>e.k==='tc'&&e.o==='p');const tx=tc.tx-3,ty=tc.ty+1;
          const tiles=lineTiles([tx,ty],[tx+8,ty]);const before=G.ents.filter(e=>e.k==='fence').length;
          applyOp('p',{a:'fence',tiles,vils:[]});out.push('fence through the TC built: '+(G.ents.filter(e=>e.k==='fence').length-before));
          let t2=null;for(let dy=-20;dy<20&&!t2;dy++)for(let dx=-20;dx<20&&!t2;dx++){const c=lineTiles([tc.tx+dx,tc.ty+dy],[tc.tx+dx+4,tc.ty+dy]);if(c.every(([a,b])=>validB('fence',a,b)))t2=c}out.push('valid: '+t2.every(([a,b])=>validB('fence',a,b)));
          applyOp('p',{a:'fence',tiles:t2,vils:[]});out.push('open fence built: '+(G.ents.filter(e=>e.k==='fence').length-before));
          // optional studies
          G.res.p={f:9e4,w:9e4,g:9e4};G.age.p=3;
          const st=spiralB('store','p',tc.x+60,tc.y-60,10);st.done=1;st.hp=st.mhp;
          out.push('store extras '+extrasFor('p','store').join(','));
          out.push('train milling '+train(st,true,'t_milling'));for(let i=0;i<800&&st.q.length;i++)update(.05);
          out.push('has milling '+has('p','milling')+' farm mult '+gatherMul('p','farm').toFixed(3));
          G.tech.p.pickling=1;G.tech.p.canning=1;const v=G.ents.find(e=>e.k==='vil'&&e.o==='p');v.carry={r:'f',n:0};out.push('food carry '+carryCap(v));
          const hs=spiralB('hosp','p',tc.x-60,tc.y-60,10);hs.done=1;hs.hp=hs.mhp;out.push('hosp extras '+extrasFor('p','hosp').join(','));
          return out})()""")
        for x in r:print(x)
        await pg.evaluate("(()=>{const st=G.ents.find(e=>e.k==='store'&&e.o==='p');sel=[st.id];ui(true)})()");await pg.wait_for_timeout(200)
        await pg.screenshot(path=os.path.join(OUT,'store_panel.png'),clip={'x':0,'y':560,'width':390,'height':200})
        print(errs);await b.close()
asyncio.run(main())
