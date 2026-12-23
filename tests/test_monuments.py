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
        pg=await (await b.new_context(viewport={'width':390,'height':760},device_scale_factor=2)).new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(SITE+'/');await pg.wait_for_timeout(800);await pg.evaluate("localStorage.clear()")
        await pg.click('#solo');await pg.click('#go');await pg.wait_for_timeout(1000)
        r=await pg.evaluate("""(()=>{running=false;const out=[];G.res.p={f:9e4,w:9e4,g:9e4};G.age.p=1;
          const tc=G.ents.find(e=>e.k==='tc'&&e.o==='p');
          const pri=add('pri','p',tc.x+40,tc.y+40);M.set(pri.id,pri);
          let spot=null;for(let dy=-12;dy<12&&!spot;dy++)for(let dx=-12;dx<12&&!spot;dx++)if(validB('monument',tc.tx+dx+6,tc.ty+dy))spot=[tc.tx+dx+6,tc.ty+dy];
          applyOp('p',{a:'place',k:'monument',tx:spot[0],ty:spot[1],vils:[pri.id]});out.push('without burial: '+G.ents.filter(e=>e.k==='monument').length);
          G.tech=G.tech||{};G.tech.p=G.tech.p||{};G.tech.p.burial=1;
          const v=G.ents.find(e=>e.k==='vil'&&e.o==='p');
          applyOp('p',{a:'place',k:'monument',tx:spot[0],ty:spot[1],vils:[pri.id,v.id]});const m=G.ents.find(e=>e.k==='monument');
          out.push('placed '+!!m+' priest cmd '+(pri.cmd&&pri.cmd.t)+' villager cmd '+(v.cmd&&v.cmd.t));
          v.cmd={t:'build',id:m.id};update(.05);out.push('villager told to build monument -> '+(v.cmd&&v.cmd.t));
          for(let i=0;i<2000&&!m.done;i++)update(.05);out.push('monument done '+!!m.done+' at '+Math.round(G.t)+'s');
          const s=add('sol','p',m.x+30,m.y);M.set(s.id,s);const hp0=s.mhp;G.monT=0;update(.05);out.push('soldier max hp '+hp0+' -> '+s.mhp+', tc '+Math.round(tc.mhp));
          s.x+=500;G.monT=0;update(.05);out.push('soldier walks away -> '+s.mhp);
          [cam.x,cam.y]=iso(m.x,m.y-10);cam.z=3;sel=[pri.id];ui(true);return out})()""")
        for x in r:print(x)
        for ag in [1,3,5,7,9]:
            await pg.evaluate(f"G.age.p={ag}");await pg.wait_for_timeout(250);await pg.screenshot(path=os.path.join(OUT,f'mon{ag}.png'),clip={'x':95,'y':230,'width':200,'height':170})
        await pg.screenshot(path=os.path.join(OUT,'mon_panel.png'),clip={'x':0,'y':560,'width':390,'height':200})
        print(errs);await b.close()
asyncio.run(main())
