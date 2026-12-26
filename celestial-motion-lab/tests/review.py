from pathlib import Path
import os, time
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
url=(root/"Celestial_Motion_Lab.html").as_uri()
temp=Path(os.environ.get('TEMP','.'))
def launch(pw):
    try:
        return pw.chromium.launch()
    except Exception:
        exe=list((Path(os.getenv('LOCALAPPDATA',''))/'ms-playwright').glob('chromium_headless_shell-*/**/chrome-headless-shell.exe'))
        if not exe: raise
        return pw.chromium.launch(executable_path=str(sorted(exe)[-1]))
if __name__=='__main__':
    with sync_playwright() as pw:
        browser=launch(pw)
        p=browser.new_page(offline=True,viewport=dict(width=1440,height=940))
        p.on('console',lambda msg: print(msg.type,msg.text[:180]))
        p.on('pageerror',lambda error: print(error.stack[:500]))
        start=time.time()
        p.goto(url)
        print('load',time.time()-start)
        p.screenshot(path=str(temp/'open.jpg'),quality=90)
        p.select_option('#preset','Cape Town sketch')
        p.check('#layers label:nth-child(3) input')
        p.screenshot(path=str(temp/'sketch.jpg'),quality=88,full_page=True)
        p.set_viewport_size(dict(width=390,height=844))
        p.screenshot(path=str(temp/'mobile.jpg'),quality=88,full_page=True)
        browser.close()
