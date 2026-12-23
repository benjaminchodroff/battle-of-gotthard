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
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append('c '+m.text) if m.type=='error' else None)
        await pg.goto(SITE+'/');await pg.wait_for_timeout(800);await pg.evaluate("localStorage.clear()")
        await pg.click('#solo');await pg.click('#go');await pg.wait_for_timeout(1000)
        r=await pg.evaluate("""(()=>{running=false;const o='p',out=[];G.res.p={f:5000,w:5000,g:5000};
          out.push('cap '+popOf(o)+'/'+popCap(o));
          const tc=G.ents.find(e=>e.k==='tc'&&e.o===o);
          const sch=spiralB('school',o,tc.x+60,tc.y+60,10);sch.done=1;sch.hp=sch.mhp;
          out.push('age w/o studies: '+train(sch,true,'age'));
          for(const k of studiesOf(0)){out.push(k+' '+train(sch,true,k));for(let i=0;i<800&&sch.q.length;i++)update(.05)}
          out.push('tech '+JSON.stringify(G.tech.p));
          out.push('age now: '+train(sch,true,'age'));for(let i=0;i<1200&&sch.q.length;i++)update(.05);out.push('age '+G.age.p);
          // copper needs a temple study
          const tem=spiralB('temple',o,tc.x-60,tc.y+60,10);tem.done=1;tem.hp=tem.mhp;
          out.push('mysticism at school: '+train(sch,true,'t_mysticism')+' at temple: '+train(tem,true,'t_mysticism'));
          // houses
          const vs=G.ents.filter(e=>e.o===o&&e.k==='vil');
          for(let i=0;i<10;i++)train(tc,true,'vil');for(let i=0;i<4000;i++)update(.05);
          out.push('after training: '+popOf(o)+'/'+popCap(o));
          const h=spiralB('hut',o,tc.x-80,tc.y-40,10);h.done=1;h.hp=h.mhp;out.push('with hut: '+popCap(o));
          G.age.p=4;out.push('best house '+bestHouse(o)+' upgrade: '+train(h,true,'up_townhouse'));for(let i=0;i<400;i++)update(.05);out.push('hut is now '+h.k+' cap '+popCap(o));
          // hospital healing
          const v=vs[0];v.hp=5;v.hurtT=-99;for(let i=0;i<100;i++)update(.05);out.push('heal w/o hospital: '+Math.round(v.hp));
          const hs=spiralB('hosp',o,v.x+20,v.y,10);hs.done=1;hs.hp=hs.mhp;for(let i=0;i<100;i++)update(.05);out.push('heal with hospital 5s: '+Math.round(v.hp));
          return out})()""")
        for x in r:print(x)
        print(errs[:5]);await b.close()
asyncio.run(main())
