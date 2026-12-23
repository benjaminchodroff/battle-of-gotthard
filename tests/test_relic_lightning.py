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
        await pg.goto(SITE+'/');await pg.wait_for_timeout(800)
        await pg.evaluate("localStorage.clear()")
        await pg.click('#solo');await pg.click('#go');await pg.wait_for_timeout(1500)
        print(await pg.evaluate("JSON.stringify(G.relics.map(r=>[r.o,Math.round(D(r.x,r.y,G.bases[r.o][0],G.bases[r.o][1])),tile[tileOf(r.y)*N+tileOf(r.x)]]))"))
        r=await pg.evaluate("""(()=>{const r=G.relics.find(q=>q.o==='p');
          const p=add('pri','p',r.x+80,r.y);p.cmd={t:'move',x:r.x+10,y:r.y};M.set(p.id,p);window.__p=p.id;return [r.x,r.y]})()""")
        await pg.wait_for_timeout(9000)
        print('found',await pg.evaluate("JSON.stringify(G.relics.find(q=>q.o==='p').found)"),'magic',await pg.evaluate("G.magic.p"))
        await pg.evaluate("""(()=>{const r=G.relics.find(q=>q.o==='p');G.res.p.w=999;const b=spiralB('temple','p',r.x+25,r.y+10,5);b.done=1;b.hp=b.mhp;window.__t=b.id;cam.x=iso(r.x,r.y)[0];cam.y=iso(r.x,r.y)[1];cam.z=2.2})()""")
        await pg.wait_for_timeout(1500)
        print('magic now',await pg.evaluate("G.magic.p"),'temple dist',await pg.evaluate("(()=>{const r=G.relics.find(q=>q.o==='p'),t=M.get(__t);return Math.round(D(t.x,t.y,r.x,r.y))})()"))
        # an enemy soldier attacks the priest
        await pg.evaluate("""(()=>{const p=M.get(__p);G.war[wkey('p','e1')]=1;const s=add('sol','e1',p.x+12,p.y);s.cmd={t:'atk',id:p.id};M.set(s.id,s);window.__s=s.id;
          sel=[p.id];ui(true)})()""")
        await pg.wait_for_timeout(1500)
        print('attacker alive',await pg.evaluate("alive(M.get(__s)||{hp:0})"),'priest hp',await pg.evaluate("Math.round(M.get(__p).hp)"),'zapT',await pg.evaluate("M.get(__p).zapT"))
        print('panel',await pg.evaluate("document.getElementById('info')?.innerText||document.getElementById('panel')?.innerText.slice(0,120)"))
        await pg.evaluate("(()=>{const p=M.get(__p);const s=add('sol','e1',p.x+12,p.y);s.cmd={t:'atk',id:p.id};M.set(s.id,s);window.__s2=s.id})()")
        await pg.wait_for_timeout(2500)
        print('second attacker alive (cooldown)',await pg.evaluate("alive(M.get(__s2)||{hp:0})"))
        await pg.evaluate("(()=>{const p=M.get(__p);const s=add('sol','e1',p.x+30,p.y);s.cmd={t:'atk',id:p.id};M.set(s.id,s);const e=G.ents.find(q=>q.k==='bolt')})()")
        await pg.evaluate("(()=>{const p=M.get(__p);fx.push({x:p.x+12,y:p.y,l:.5,k:'bolt'})})()")
        await pg.wait_for_timeout(60);await pg.screenshot(path=os.path.join(OUT,'relic.png'))
        # AI: fast forward
        await pg.evaluate("(()=>{for(const t of ['e1','e2','e3'])if(G.ai[t]){G.res[t].g+=500;G.res[t].w+=500}})()")
        print(errs[:5]);await b.close()
asyncio.run(main())
