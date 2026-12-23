# Battle of Gotthard browser test (see tests/README.md). Prints what it checks; read the output.
import os
SITE=os.environ.get('SITE','http://localhost:8765').rstrip('/')
RELAY=os.environ.get('RELAY','ws://127.0.0.1:8787')
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        pg=await (await b.new_context(viewport={'width':390,'height':760})).new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(SITE+'/');await pg.wait_for_timeout(800);await pg.evaluate("localStorage.clear()")
        for land in ['europe','egypt','india','china','mexico']:
            for size in ['small','medium','large']:
                r=await pg.evaluate(f"""(()=>{{OPT.land='{land}';OPT.size='{size}';OPT.foes=3;const t0=performance.now();newGame();M=new Map(G.ents.map(e=>[e.id,e]));
                  const ds=[];for(let a=0;a<G.tribes.length;a++)for(let c=a+1;c<G.tribes.length;c++){{const A=G.bases[G.tribes[a]],B=G.bases[G.tribes[c]];ds.push(Math.round(D(A[0],A[1],B[0],B[1])))}}
                  const shoals=G.ents.filter(e=>e.k==='shoal').length,trees=G.ents.filter(e=>e.k==='tree').length;
                  return [Math.round(performance.now()-t0)+'ms','min dist '+Math.min(...ds)+'/'+MW,'deco '+G.deco.length,'sea '+G.sea+' shoals '+shoals,'trees '+trees,'colors '+G.tribes.map(t=>TNAME[t]).join('/')]}})()""")
                print(land,size,r)
        print(errs[:3]);await b.close()
asyncio.run(main())
