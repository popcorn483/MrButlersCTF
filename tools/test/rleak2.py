# python3 rleak2.py Y G 'box' out_prefix  -> out_prefix.json (summary) and out_prefix.png (shared regions coloured)
import asyncio, sys, json, base64
from playwright.async_api import async_playwright
Y=float(sys.argv[1]); G=float(sys.argv[2]); box=json.loads(sys.argv[3]); out=sys.argv[4]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 320, 'height': 180})
        await pg.goto('http://localhost:8765/replica/index.html?tour=1'); await pg.wait_for_function('window.__state', timeout=240000)
        r = json.loads(await pg.evaluate('(a)=>(' + open('/tmp/leak2.js').read() + ')(a[0],a[1],a[2])', [Y, G, box]))
        open(out+'.png','wb').write(base64.b64decode(r.pop('png').split(',')[1])); open(out+'.json','w').write(json.dumps(r)); print('ok'); await b.close()
asyncio.run(main())
