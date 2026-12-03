# python3 rcontain.py Y out.png [G] [box]
import asyncio, sys, json, base64
from playwright.async_api import async_playwright
Y = float(sys.argv[1]); out = sys.argv[2]; G = float(sys.argv[3]) if len(sys.argv) > 3 else 0.25
box = json.loads(sys.argv[4]) if len(sys.argv) > 4 else [-100, -150, 72, 5]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 320, 'height': 180})
        await pg.goto('http://localhost:8765/replica/index.html?tour=1'); await pg.wait_for_function('window.__state', timeout=240000)
        r = await pg.evaluate('(a)=>(' + open('/tmp/contain.js').read() + ')(a[0],a[1],a[2])', [Y, G, box])
        open(out, 'wb').write(base64.b64decode(r.pop('png').split(',')[1]))
        print(json.dumps(r)); await b.close()
asyncio.run(main())
