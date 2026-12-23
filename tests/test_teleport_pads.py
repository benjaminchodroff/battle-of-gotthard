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
        await pg.evaluate("(()=>{G.age.p=10;const s=G.ents.filter(e=>e.o==='p'&&e.k==='vil').slice(0,2);sel=s.map(e=>e.id);window.__s=sel.slice();pings.push({x:s[0].x,y:s[0].y,l:1.5,c:'#fff'});ui(true)})()")
        await pg.wait_for_timeout(300)
        print('no pads:',await pg.evaluate("document.querySelector('[data-a=tport]').className"),await pg.evaluate("document.querySelector('[data-a=tport]').innerText.replace(/\\n/g,' ')"))
        await pg.evaluate("(()=>{G.res.p.w=G.res.p.g=999;const tc=G.ents.find(e=>e.k==='tc'&&e.o==='p');const p=spiralB('tele','p',tc.x+120,tc.y+40,14);p.done=1;p.hp=p.mhp;window.__pad=p.id;rebuildGrid();ui(true)})()")
        print('with pad:',await pg.evaluate("document.querySelector('[data-a=tport]').className"))
        print('before',await pg.evaluate("__s.map(id=>Math.round(edist(M.get(__pad),M.get(id))))"))
        await pg.click('[data-a=tport]');print('aim after button',await pg.evaluate('aim'),await pg.evaluate('running'))
        # tap on open ground near the town centre
        r=await pg.evaluate("(()=>{const tc=G.ents.find(e=>e.k==='tc'&&e.o==='p');tap(...(()=>{const [sx,sy]=iso(tc.x-150,tc.y-60);return [sx,sy]})());return [aim,M.get(__s[0]).x|0]})()")
        print('tap ground -> aim still',r)
        await pg.wait_for_timeout(100);r=await pg.evaluate("(()=>{const p=M.get(__pad);const [sx,sy]=iso(p.x+10,p.y+5);tap(sx,sy);return [aim,__s.map(id=>Math.round(edist(M.get(__pad),M.get(id))))]})()")
        print('tap pad -> aim',r[0],'units distance from pad',r[1])
        print(errs);await b.close()
asyncio.run(main())
