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
        pg=await (await b.new_context(viewport={'width':390,'height':760},device_scale_factor=2)).new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(SITE+'/');await pg.wait_for_timeout(800);await pg.evaluate("localStorage.clear()")
        await pg.click('#solo');await pg.click('#go');await pg.wait_for_timeout(1000)
        r=await pg.evaluate("""(()=>{running=false;const out=[];const tc=G.ents.find(e=>e.k==='tc'&&e.o==='p');
          let w=null,m=null;for(let i=0;i<40&&!(w&&m);i++){const v=add('vil','p',tc.x+60,tc.y+60);if(isFem(v)&&!w)w=v;else G.ents.splice(G.ents.indexOf(v),1)}
          for(let i=0;i<40&&!m;i++){const v=add('vil','e1',tc.x+66,tc.y+62);if(!isFem(v))m=v;else G.ents.splice(G.ents.indexOf(v),1)}
          M=new Map(G.ents.map(e=>[e.id,e]));w.cmd=null;m.cmd=null;
          const n0=G.ents.filter(e=>e.k==='vil'&&e.o==='p').length,cap=popCap('p');
          G.monT=0;update(.05);const n1=G.ents.filter(e=>e.k==='vil'&&e.o==='p').length;
          out.push('pop before '+n0+' cap '+cap+' after kiss '+n1+' hearts '+fx.filter(f=>f.k==='heart').length);
          G.monT=0;update(.05);out.push('cooldown: no second baby -> '+G.ents.filter(e=>e.k==='vil'&&e.o==='p').length);
          [cam.x,cam.y]=iso(w.x,w.y);cam.z=3.2;return out})()""")
        for x in r:print(x)
        await pg.evaluate("(()=>{const f=fx.find(f=>f.k==='heart');if(f)f.l=1.2})()")
        await pg.wait_for_timeout(120);await pg.screenshot(path=os.path.join(OUT,'kiss.png'),clip={'x':95,'y':200,'width':200,'height':200})
        print(errs);await b.close()
asyncio.run(main())
