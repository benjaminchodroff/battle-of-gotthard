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
        H=await (await mk()).new_page();C=await (await mk()).new_page()
        errs=[]
        for n,pg in [('H',H),('C',C)]:pg.on('pageerror',lambda e,n=n:errs.append(n+' '+str(e)))
        await H.goto(U);await H.wait_for_timeout(800);await H.click('#mp');await H.wait_for_timeout(800);await H.click('#ho');await H.wait_for_timeout(1500)
        code=await H.evaluate("NET.room")
        await C.goto(U);await C.wait_for_timeout(800);await C.click('#mp');await C.wait_for_timeout(800);await C.fill('#rc',code);await C.click('#jo');await C.wait_for_timeout(1500)
        await C.click('#rdy');await H.wait_for_timeout(600);await H.click('#go2');await H.wait_for_timeout(9000)
        await H.evaluate("G.res.p.w=777;mpSave()")
        print('saved',await H.evaluate("!!localStorage.getItem('bog-mp-save')"))
        # the host's phone restarts
        await H.reload();await H.wait_for_timeout(2500)
        print('home buttons',await H.evaluate("[...document.querySelectorAll('#card button')].map(b=>b.id)"))
        await H.click('#rmp');await H.wait_for_timeout(4000)
        print('host phase',await H.evaluate("NET.phase"),'wood',await H.evaluate("G.res.p.w"),'peers',await H.evaluate("JSON.stringify(NET.peers.map(p=>[p.name,p.connected,!!p.botTaken]))"))
        print('guest phase',await C.evaluate("NET.phase"),'e1 human',await H.evaluate("G.humans.e1||0"))
        print('chat',await H.evaluate("NET.chat.slice(-3).map(m=>m.text)"))
        print(errs[:4]);await b.close()
asyncio.run(main())
