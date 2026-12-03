# python3 rgrid.py jobs.json  (jobs: [[Y,G,box,outnpy],...]) - one page load for all
import asyncio, sys, json, numpy as np
from playwright.async_api import async_playwright
jobs=json.load(open(sys.argv[1]))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 320, 'height': 180})
        await pg.goto('http://localhost:8765/replica/index.html?tour=1'); await pg.wait_for_function('window.__state', timeout=240000)
        for Y,G,box,out in jobs:
            r = await pg.evaluate('(a)=>(' + open('/tmp/grid.js').read() + ')(a[0],a[1],a[2])', [Y, G, box])
            A=np.array([[c=='1' for c in row] for row in r['rows']],bool); np.save(out,A); print(out,A.shape,A.sum(),flush=True)
        await b.close()
asyncio.run(main())
