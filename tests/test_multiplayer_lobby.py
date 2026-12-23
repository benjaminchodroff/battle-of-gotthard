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
        for n,pg in [('H',H),('C',C),('V',V)]:
            pg.on('pageerror',lambda e,n=n:errs.append(n+' '+str(e)));pg.on('console',lambda m,n=n:errs.append(n+' console '+m.text) if m.type in('error','warning') else None)
        await H.goto(U);await H.wait_for_timeout(800);await H.click('#mp');await H.click('#ho');await H.wait_for_timeout(1500)
        print('host game name',await H.evaluate("NET.gname"),'code',await H.evaluate("NET.room"))
        await H.click('button[data-k="wanted"][data-v="3"]');await H.click('button[data-k="ai"][data-v="1"]');await H.wait_for_timeout(900)
        await H.screenshot(path=os.path.join(OUT,'mp_host.png'))
        await V.goto(U);await V.wait_for_timeout(800);await V.click('#mp');await V.wait_for_timeout(1500)
        print('viewer list',await V.evaluate("JSON.stringify((NET.games||[]).map(g=>[g.name,g.joined+'/'+g.wanted,g.bots,g.size,g.diff,g.status,g.region,g.host]))"))
        await V.fill('#lci','hi all');await V.click('#lcf button');await V.wait_for_timeout(600)
        print('lobby chat',await V.evaluate("(NET.lchat||[]).map(m=>m.from+': '+m.text)"))
        await V.screenshot(path=os.path.join(OUT,'mp_list.png'))
        # guest joins with quick join
        await C.goto(U);await C.wait_for_timeout(800);await C.click('#mp');await C.wait_for_timeout(1500);await C.click('#qj');await C.wait_for_timeout(1500)
        print('host peers',await H.evaluate("JSON.stringify(NET.peers.map(p=>[p.name,p.connected,p.ready]))"),'start disabled',await H.evaluate("document.getElementById('go2').disabled"))
        await V.wait_for_timeout(500);print('viewer sees joined',await V.evaluate("JSON.stringify((NET.games||[]).map(g=>g.joined+'/'+g.wanted))"))
        await C.click('#rdy');await H.wait_for_timeout(700)
        print('after ready start enabled',not await H.evaluate("document.getElementById('go2').disabled"))
        await H.click('#go2');await H.wait_for_timeout(9000)
        print('dbg host',await H.evaluate("JSON.stringify([NET.wsOk,NET.ws&&NET.ws.readyState,NET.peers.map(p=>[p.connected,p.rid,p.needFull])])"),'guest',await C.evaluate("JSON.stringify([NET.ws&&NET.ws.readyState,NET.hostPeer&&NET.hostPeer.connected,NET.room,NET.hostGone])"))
        print('running',await H.evaluate("running"),await C.evaluate("running"),await C.evaluate("NET.phase"),await C.evaluate("JSON.stringify([!!G,G&&G.cl,(window.ERRS||[]).slice(-2),typeof errLog!=='undefined'?errLog.slice(-2):''])"),await C.evaluate("(document.querySelector('#card')||{}).innerText?.slice(0,80)"))
        await H.wait_for_timeout(1000);print('viewer status',await V.evaluate("JSON.stringify((NET.games||[]).map(g=>[g.status,g.minutes,g.age]))"))
        # host drops without closing
        await H.evaluate("(()=>{const w=NET.ws;NET.ws=null;NET.online=false;w.close()})()");await C.wait_for_timeout(1500)
        print('guest away screen',await C.evaluate("document.getElementById('awc')?.textContent"),'|',await C.evaluate("(document.querySelector('#card')||document.body).innerText.slice(0,160)"),await C.evaluate("NET.hostGone"))
        await C.screenshot(path=os.path.join(OUT,'mp_away.png'))
        await C.fill('#ci','are you there?');await C.click('#cf button');await C.wait_for_timeout(600)
        print('guest chat while away',await C.evaluate("(NET.localChat||[]).slice(-1).map(m=>m.text)"))
        # host comes back
        await H.evaluate("(()=>{NET.online=true;relayHostConnect(0)})()");await H.wait_for_timeout(2500)
        print('after host back: host phase',await H.evaluate("NET.phase"),'peers',await H.evaluate("JSON.stringify(NET.peers.map(p=>[p.name,p.connected]))"),'guest phase',await C.evaluate("NET.phase"))
        # host leaves for good
        await H.evaluate("leaveMp()");await C.wait_for_timeout(1500)
        print('guest sees',await C.evaluate("document.querySelector('#card').innerText.slice(0,80)"))
        await V.wait_for_timeout(800);print('viewer list after close',await V.evaluate("(NET.games||[]).length"))
        print(errs[:5]);await b.close()
asyncio.run(main())
