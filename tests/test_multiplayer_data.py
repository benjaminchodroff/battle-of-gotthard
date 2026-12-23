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
        await H.click('button[data-k="ai"][data-v="2"]');await H.click('button[data-k="size"][data-v="large"]');await H.wait_for_timeout(300)
        code=await H.evaluate("NET.room")
        await C.goto(U);await C.wait_for_timeout(800);await C.click('#mp');await C.wait_for_timeout(800);await C.fill('#rc',code);await C.click('#jo');await C.wait_for_timeout(1500)
        await C.click('#rdy');await H.wait_for_timeout(600);await H.click('#go2');await H.wait_for_timeout(9000)
        # measure bytes per second sent to the guest
        await H.evaluate("""(()=>{window.__bytes=0;const p=NET.peers[0];const d=p.dc;const o=d.send.bind(d);d.send=s=>{window.__bytes+=s.length;o(s)}})()""")
        await H.wait_for_timeout(10000)
        kb=await H.evaluate("Math.round(__bytes/10/1024)")
        print('guest running',await C.evaluate("running"),'KB/s to guest',kb)
        print('host ents',await H.evaluate("G.ents.length"),'guest ents',await C.evaluate("G.ents.length"),'guest sees enemy units',await C.evaluate("G.ents.filter(e=>isU(e)&&e.o!==ME).length"))
        print('guest res matches',await C.evaluate("JSON.stringify(G.res[ME])"),await H.evaluate("JSON.stringify(G.res[NET.peers[0].tribe])"))
        # guest order still works
        r=await C.evaluate("(()=>{const v=G.ents.find(e=>e.k==='vil'&&e.o===ME);issue({a:'move',ids:[v.id],x:v.x+40,y:v.y});return v.id})()");await H.wait_for_timeout(1500)
        print('order reached host',await H.evaluate(f"(()=>{{const v=M.get({r});return !!(v&&(v.cmd||v.mv))}})()"))
        print(errs[:4]);await b.close()
asyncio.run(main())
