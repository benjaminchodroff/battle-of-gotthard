# Battle of Gotthard browser test (see tests/README.md). Prints what it checks; read the output.
import os
SITE=os.environ.get('SITE','http://localhost:8765').rstrip('/')
RELAY=os.environ.get('RELAY','ws://127.0.0.1:8787')
import asyncio
from playwright.async_api import async_playwright
U=SITE+'/?relay='+RELAY
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        mk=lambda: b.new_context(viewport={'width':390,'height':760})
        H=await (await mk()).new_page();C=await (await mk()).new_page();V=await (await mk()).new_page()
        errs=[]
        for n,pg in [('H',H),('C',C)]:pg.on('pageerror',lambda e,n=n:errs.append(n+' '+str(e)))
        await H.goto(U);await H.wait_for_timeout(800);await H.click('#mp');await H.wait_for_timeout(800);await H.click('#ho');await H.wait_for_timeout(1500)
        await H.click('button[data-k="land"][data-v="egypt"]');await H.click('button[data-k="ai"][data-v="1"]');await H.wait_for_timeout(1200)
        code=await H.evaluate("NET.room")
        await V.goto(U);await V.wait_for_timeout(800);await V.click('#mp');await V.wait_for_timeout(1500)
        print('list shows',await V.evaluate("document.getElementById('gl').innerText.replace(/\\n/g,' | ').slice(0,200)"))
        await C.goto(U);await C.wait_for_timeout(800);await C.click('#mp');await C.wait_for_timeout(800);await C.fill('#rc',code);await C.click('#jo');await C.wait_for_timeout(1500)
        print('guest sees settings',await C.evaluate("document.getElementById('ls').innerText"))
        await C.click('#rdy');await H.wait_for_timeout(600);await H.click('#go2');await H.wait_for_timeout(9000)
        h=await H.evaluate("[G.land,G.deco.length,tile.reduce((a,v,i)=>a+v*(i%97),0),JSON.stringify(G.colors),JSON.stringify(G.bases)]")
        c=await C.evaluate("[G.land,G.deco.length,tile.reduce((a,v,i)=>a+v*(i%97),0),JSON.stringify(G.colors),JSON.stringify(G.bases)]")
        print('host ',h);print('guest',c);print('same map',h==c)
        print('guest colour name',await C.evaluate("TNAME[ME]"),'host thinks guest is',await H.evaluate("TNAME[NET.peers[0].tribe]"))
        print(errs[:4]);await b.close()
asyncio.run(main())
