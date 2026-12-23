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
        H=await (await mk()).new_page();cC=await mk();C=await cC.new_page()
        errs=[]
        for n,pg in [('H',H),('C',C)]:pg.on('pageerror',lambda e,n=n:errs.append(n+' '+str(e)))
        await H.goto(U);await H.wait_for_timeout(800);await H.click('#mp');await H.wait_for_timeout(800);await H.click('#ho');await H.wait_for_timeout(1500)
        code=await H.evaluate("NET.room")
        await C.goto(U);await C.wait_for_timeout(800);await C.click('#mp');await C.wait_for_timeout(800);await C.fill('#rc',code);await C.click('#jo');await C.wait_for_timeout(1500)
        await C.click('#rdy');await H.wait_for_timeout(600);await H.click('#go2');await H.wait_for_timeout(5500)
        print('start tribes',await H.evaluate("JSON.stringify(G.tribes)"),'humans',await H.evaluate("JSON.stringify(G.humans)"))
        await H.evaluate("G.age.p=4;G.age.e1=2");await H.evaluate("pauseToLobby('Host paused.')");await H.wait_for_timeout(500)
        await H.click('#addbot');await H.wait_for_timeout(800)
        print('after add',await H.evaluate("JSON.stringify(G.tribes)"),'new age',await H.evaluate("AGES[G.age[G.tribes[2]]]"),'bases',await H.evaluate("JSON.stringify(G.bases)"))
        print('lobby text',await H.evaluate("document.querySelector('#ls').innerText"))
        await C.click('#rdy');await H.wait_for_timeout(600);await H.click('#go2');await H.wait_for_timeout(5000)
        print('guest tribes',await C.evaluate("JSON.stringify(G.tribes)"),'guest sees new TC',await C.evaluate("G.ents.some(e=>e.k==='tc'&&e.o===G.tribes[2])"))
        # guest drops
        await C.close();await H.wait_for_timeout(9000)
        print('rows',await H.evaluate("document.querySelector('#lp').innerText.replace(/\\n/g,' | ')"),await H.evaluate("JSON.stringify(NET.peers.map(p=>[p.tribe,p.connected,p.everOn,p.kicked]))"),await H.evaluate("NET.reason"))
        print('host phase',await H.evaluate("NET.phase"),'takeover btn',await H.evaluate("!!document.querySelector('[data-bt]')"),'resume disabled',await H.evaluate("document.getElementById('go2').disabled"))
        await H.click('[data-bt]');await H.wait_for_timeout(500)
        print('resume enabled',not await H.evaluate("document.getElementById('go2').disabled"),'row',await H.evaluate("document.querySelector('#lp').innerText.replace(/\\n/g,' | ')"))
        await H.click('#go2');await H.wait_for_timeout(4500)
        print('running',await H.evaluate("running"),'e1 human?',await H.evaluate("G.humans.e1||0"),'e1 ai',await H.evaluate("!!G.ai.e1"))
        await H.wait_for_timeout(3000)
        print('e1 villagers busy',await H.evaluate("G.ents.filter(e=>e.o==='e1'&&e.k==='vil'&&e.cmd).length"))
        # guest comes back (rejoin)
        C=await cC.new_page();await C.goto(U);await C.wait_for_timeout(800);await C.click('#mp');await C.wait_for_timeout(1200)
        print('my games',await C.evaluate("document.getElementById('gl').innerText.slice(0,80)"))
        await C.click('[data-jn]');await H.wait_for_timeout(6000)
        print('after rejoin: e1 human',await H.evaluate("G.humans.e1||0"),'host phase',await H.evaluate("NET.phase"),'chat',await H.evaluate("NET.chat.slice(-3).map(m=>m.text)"))
        print(errs[:5]);await b.close()
asyncio.run(main())
