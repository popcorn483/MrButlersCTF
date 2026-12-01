import asyncio, sys, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width':800,'height':500})
        await pg.goto('http://localhost:8765/replica/index.html'); await pg.wait_for_function('window.__state', timeout=120000)
        print(await pg.evaluate(sys.argv[1] if len(sys.argv)>1 else "JSON.stringify({mesh:BC.replica.W.mesh.n,glass:BC.replica.W.glass.n,ground:BC.replica.W.ground.n,far:BC.replica.W.far.n,trees:BC.replica.W.trees.n,cols:BC.replica.W.cols.list.length})"))
        await b.close()
asyncio.run(main())
