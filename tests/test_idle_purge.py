# Battle of Gotthard browser test (see tests/README.md). Prints what it checks; read the output.
import os
SITE=os.environ.get('SITE','http://localhost:8765').rstrip('/')
RELAY=os.environ.get('RELAY','ws://127.0.0.1:8787')
OUT=os.environ.get('OUT','/tmp/gotthard-tests');os.makedirs(OUT,exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
U=SITE+'/?relay='+RELAY
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        mk=lambda: b.new_context(viewport={'width':390,'height':760})
        H=await (await mk()).new_page();C=await (await mk()).new_page();V=await (await mk()).new_page()
        errs=[]
        for n,pg in [('H',H),('C',C),('V',V)]:pg.on('pageerror',lambda e,n=n:errs.append(n+' '+str(e)))
        await H.goto(U);await H.wait_for_timeout(800);await H.click('#mp');await H.wait_for_timeout(800);await H.click('#ho');await H.wait_for_timeout(1500)
        code=await H.evaluate("NET.room")
        await C.goto(U);await C.wait_for_timeout(800);await C.click('#mp');await C.wait_for_timeout(800);await C.fill('#rc',code);await C.click('#jo');await C.wait_for_timeout(1500)
        await C.click('#rdy');await H.wait_for_timeout(600);await H.click('#go2');await H.wait_for_timeout(5000)
        await V.goto(U);await V.wait_for_timeout(800);await V.click('#mp');await V.wait_for_timeout(1500)
        print('listed',await V.evaluate("(NET.games||[]).map(g=>g.code)").__await__() if False else await V.evaluate("(NET.games||[]).map(g=>g.code+':'+g.status)"))
        # an order from the guest counts as use
        await C.evaluate("issue({a:'stop',ids:[]})");await H.wait_for_timeout(500)
        print('host lastUse fresh',await H.evaluate("Date.now()-NET.lastUse<3000"))
        # pretend nobody has touched it for over an hour
        await H.evaluate("NET.lastUse=Date.now()-3601e3;sendInfo(true)");await H.wait_for_timeout(2000)
        print('host sees',await H.evaluate("document.querySelector('#card').innerText.slice(0,90).replace(/\\n/g,' ')"))
        print('guest sees',await C.evaluate("document.querySelector('#card').innerText.slice(0,90).replace(/\\n/g,' ')"))
        await V.wait_for_timeout(1000);print('listed after',await V.evaluate("(NET.games||[]).map(g=>g.code)"))
        print(errs[:4]);await b.close()
asyncio.run(main())
