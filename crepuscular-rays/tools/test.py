"""Small repeatable render checks, using Chrome and the local WebGL driver."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, base64
root=Path(__file__).resolve().parent.parent
checks=root/'checks'
checks.mkdir(exist_ok=True)
def chrome(pw):
    browser=pw.chromium.launch(channel='chrome', args=['--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling'])
    page=browser.new_page(viewport={'width':1280,'height':720})
    page.on('pageerror',lambda e: print('Error:',e))
    page.on('console',lambda m:print(m.text[:240]) if m.type=='error' else None)
    page.goto((root/'tools/test.html').as_uri())
    print('init',page.evaluate("""async()=>{await setup;let g=sky.gl;return [performance.now(),g.getError(),g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)]}"""),flush=True)
    return browser,page
def snap(page,name,camera,w=960,h=540,detail=1.):
    data,ms=page.evaluate("""()=>{const start=performance.now();sky.draw("""+camera+f""",{w},{h},{detail});const a=sky.canvas.toDataURL('image/jpeg',.97);return [a.split(',')[1],performance.now()-start]"""+'}')
    print(name,round(ms),'ms',flush=True)
    (checks/(name+'.jpg')).write_bytes(base64.b64decode(data))
if __name__=='__main__':
    with sync_playwright() as pw:
        b,p=chrome(pw)
        for item in sys.argv[1:] or ['sun:groundCamera()','anti:fromAngles(groundPoint,180,11)','orbit:overhead()','side:lookAt([2,10,22],cloudPoint,51)']:
            name,expr=item.split(':',1)
            snap(p,name,expr)
        b.close()
