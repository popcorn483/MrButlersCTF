import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width':320,'height':180})
        await pg.goto('http://localhost:8765/replica/index.html?tour=1'); await pg.wait_for_function('window.__state', timeout=240000)
        r = await pg.evaluate(open('/tmp/stairwalk.js').read())
        for q in r: print(json.dumps(q)[:700])
        await b.close()
asyncio.run(main())
