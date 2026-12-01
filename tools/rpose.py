# replica views from given poses on one page: python3 rpose.py '[["/tmp/x", x,y,z,yaw,pitch,fovV], ...]'
import asyncio, sys, json
from playwright.async_api import async_playwright
SH = json.loads(sys.argv[1])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 960, 'height': 540}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/replica/index.html?fly=1'); await pg.wait_for_function('window.__state', timeout=180000)
        await pg.add_style_tag(content='#hud,#mode,.btn,button,#where,#pad,#stick{display:none!important}')
        for s in SH:
            name, x, y, z, yaw, pitch = s[:6]; fov = s[6] if len(s) > 6 else 1.15
            await pg.evaluate('(a)=>{var m=BC.replica.me; m.fly=true; m.x=a[0]; m.y=a[1]; m.z=a[2]; m.yaw=a[3]; m.pitch=a[4]; m.vy=0; window.__fov=a[5];}', [x, y, z, yaw, pitch, fov])
            await pg.wait_for_timeout(1800)
            await pg.screenshot(path=name + '.png')
        print(errs or 'ok'); await b.close()
asyncio.run(main())
