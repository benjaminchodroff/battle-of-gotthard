# Battle of Gotthard browser test (see tests/README.md). Prints what it checks; read the output.
import os
SITE=os.environ.get('SITE','http://localhost:8765').rstrip('/')
RELAY=os.environ.get('RELAY','ws://127.0.0.1:8787')
import asyncio,time
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        pg=await (await b.new_context(viewport={'width':390,'height':760})).new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(SITE+'/');await pg.wait_for_timeout(800);await pg.evaluate("localStorage.clear()")
        for diff in ['easy','hard']:
            t0=time.time()
            r=await pg.evaluate(f"""(()=>{{OPT.land='china';OPT.size='medium';OPT.foes=1;OPT.diff='{diff}';newGame();M=new Map(G.ents.map(e=>[e.id,e]));running=false;
              const out=[];const t='e1';
              for(let i=0;i<36000;i++){{update(.05);
                for(const p of G.pend.slice())if(p.kind==='ask'&&p.b==='p'&&!p.seen){{p.seen=1;out.push('ask '+Math.round(G.t/60)+'m '+p.amt+'g');answerPend('p',p.id,G.res.p.g>=p.amt?'pay':'no')}}
                if(i%6000===5999)out.push([Math.round(G.t/60)+'m','age '+G.age[t],'vil '+G.ents.filter(e=>e.o===t&&e.k==='vil').length,'pop '+popOf(t)+'/'+popCap(t),'relic found '+!!G.relics.find(q=>q.o===t).found[t],'priests '+G.ents.filter(e=>e.o===t&&e.k==='pri').length,'war '+atWar('p',t)].join(' '))}}
              return out}})()""")
            print(diff,round(time.time()-t0),'s');[print(' ',x) for x in r]
        print(errs[:3]);await b.close()
asyncio.run(main())
