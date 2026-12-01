# replica screenshots: python3 rshot.py '[["/tmp/r1","x,y,z,yaw,pitch",fly], ...]'
import asyncio, sys, json
from playwright.async_api import async_playwright
SH=json.loads(sys.argv[1])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        errs=[]
        for name,at,fly in SH:
            pg = await b.new_page(viewport={'width':1280,'height':720})
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
            await pg.goto('http://localhost:8765/replica/index.html?at=%s%s'%(at,'&fly=1' if fly else ''))
            await pg.wait_for_function('window.__state', timeout=120000); await pg.wait_for_timeout(2500)
            await pg.screenshot(path=name+'.png'); await pg.close()
        print(errs or 'ok'); await b.close()
asyncio.run(main())
