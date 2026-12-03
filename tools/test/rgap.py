# python3 rgap.py Y G 'box' 'pairs' out.json
import asyncio, sys, json
from playwright.async_api import async_playwright
Y=float(sys.argv[1]); G=float(sys.argv[2]); box=json.loads(sys.argv[3]); pairs=json.loads(sys.argv[4]); out=sys.argv[5]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 320, 'height': 180})
        await pg.goto('http://localhost:8765/replica/index.html?tour=1'); await pg.wait_for_function('window.__state', timeout=240000)
        r = await pg.evaluate('(a)=>(' + open('/tmp/gapfind.js').read() + ')(a[0],a[1],a[2],a[3])', [Y, G, box, pairs])
        open(out,'w').write(json.dumps(r)); 
        for q in r: print(q['pair'], q.get('err'), q.get('gap'), q.get('width'), q.get('across'))
        await b.close()
asyncio.run(main())
