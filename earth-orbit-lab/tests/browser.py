"""Run with Python Playwright and Chromium, from earth-orbit-lab."""
from pathlib import Path
import tempfile, shutil, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]

def launch(pw):
    try:
        return pw.chromium.launch()
    except Exception:
        exe=sorted((Path(os.getenv('LOCALAPPDATA',''))/'ms-playwright').glob('chromium_headless_shell-*/**/chrome-headless-shell.exe'))
        if not exe: raise
        return pw.chromium.launch(executable_path=str(exe[-1]))

def change(sel,value):
    page.locator(sel).evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("change"))}',str(value))
def snapshot():
    return [page.locator(q).text_content() for q in ('.meters','#xyz')]
def open_page(w,h):
    p=browser.new_page(viewport=dict(width=w,height=h),offline=True,reduced_motion='reduce',has_touch=True)
    p.on('pageerror',lambda e: errors.append(e.stack))
    p.on('request',lambda r:errors.append(r.url[:120]) if r.url.startswith(('http:','https:')) else None)
    p.set_default_timeout(6000)
    p.goto(url)
    p.wait_for_function('document.querySelector("#velocity").textContent.length>0')
    return p
with tempfile.TemporaryDirectory() as folder,sync_playwright() as pw:
    (root/'.cache').mkdir(exist_ok=True)
    url=Path(shutil.copy(root/'Earth_Orbit_Lab.html',folder)).as_uri()
    errors=[]
    browser=launch(pw)
    page=open_page(1440,900)
    change('#date','2025-01-04T13:28:00')
    page.screenshot(path='.cache/desktop.png')
    assert '0.98333' in page.inner_text('#distance') and '30.293' in page.inner_text('#velocity')
    assert '0.006151' in page.inner_text('#accel')
    assert 'km/s' in page.text_content('.meters') and 'm/s²' in page.text_content('.meters')
    assert '789269349.184031' in page.text_content('#xyz')
    original=snapshot()
    change('#date','2101-01-01T00:00')
    assert page.is_visible('#notice') and snapshot()==original
    change('#date','2100-12-31T23:59:58')
    page.click('#step')
    assert 'end of 2100' in page.inner_text('#notice')
    page.click('#reset')
    assert snapshot()==original
    page.mouse.move(430,370)
    page.mouse.wheel(0,-220)
    page.wait_for_function('document.querySelector("#fov").textContent!="41.0°"')
    assert snapshot()==original
    page.click('#home')
    page.locator('#probe canvas').click(position=dict(x=430,y=290))
    assert page.is_visible('#surface')
    assert abs(float(page.input_value('#lat')))>0
    page.click('#reset')
    change('#rate',1)
    for _ in range(10):page.click('#step')
    result=snapshot()
    page.click('#swap')
    page.click('#plus')
    page.click('#hide')
    assert result==snapshot()
    page.click('#hide')
    page.click('#swap')
    change('#date','2025-01-04T13:28:00')
    change('#rate',10)
    page.click('#step')
    assert result==snapshot()
    print('Independent views and playback passed')
    page.click('[data-panel=camera]')
    page.click('#points button:nth-child(3)')
    page.screenshot(path='.cache/L3.png')
    assert 'L3' in page.inner_text('#where')
    change('#move',3000000)
    page.click('#side')
    assert 'Custom' in page.inner_text('#where')
    page.click('[data-panel=orbit]')
    change('#mode','fixed')
    change('#geometry','circle')
    assert '29.785' in page.inner_text('#velocity')
    page.click('#two')
    assert '0.02372' in page.inner_text('#trial')
    change('#mode','free')
    assert 'Escape' in page.inner_text('#trial')
    page.click('#isco')
    assert 'Marginal' in page.inner_text('#trial')
    change('#mass',60000000)
    assert page.is_visible('#notice')
    change('#mass',1)
    change('#body','star')
    change('#mode','fixed')
    page.click('#light')
    assert 'Undefined at c' in page.inner_text('#trial')
    page.click('#lightTime')
    assert '1.00000 AU' in page.inner_text('#trial')
    page.click('#restart')
    page.click('#lap')
    assert '3135.34 s' in page.inner_text('#trial')
    change('#mode','reference')
    page.click('[data-panel=surface]')
    page.click('#release')
    assert 'Ground contact' in page.inner_text('#object')
    page.click('#fast')
    page.click('#release')
    change('#rate',600)
    page.click('#step')
    assert 'Airborne' in page.inner_text('#object') and '438.820' in page.inner_text('#object')
    page.click('[data-panel=sky]')
    page.click('#center')
    assert 'Sirius' in page.text_content('#starTitle')
    page.click('#plus')
    assert '8.60' in page.inner_text('#starData')
    page.set_input_files('#import',dict(name='bad.dat',mimeType='text/plain',buffer=b'broken'))
    page.wait_for_selector('text=Using ESA 1997.',state='attached')
    if os.getenv('HIP2_FILE'):
        page.set_input_files('#import',os.environ['HIP2_FILE'])
        page.wait_for_selector('text=61701 updated from I/311.',state='attached',timeout=20000)
        assert 'I/311' in page.inner_text('#starData')
        page.locator('#restore').evaluate('b=>b.click()')
        assert 'ESA 1997' in page.inner_text('#starData')
    before=snapshot()
    page.click('#sr')
    assert before==snapshot()
    page.click('#demo')
    assert '2 visible' in page.inner_text('#starData')
    assert '90.000' in page.inner_text('#clocks')
    page.screenshot(path='.cache/lens.png')
    # At this viewport the two outlined Sirius images lie at (266,311)
    # and (670,321) in canvas coordinates. Select a different entry first.
    for x,y in [(266,311),(670,321)]:
        change('#hip',71683)
        page.click('#find')
        page.locator('#probe canvas').click(position=dict(x=x,y=y))
        assert '32349' in page.text_content('#starTitle')
    orbit=snapshot()
    for sr in (False,True):
        for lens in (False,True):
            page.set_checked('#sr',sr)
            page.set_checked('#lensOn',lens)
            assert snapshot()==orbit
            if lens:assert '2 visible' in page.inner_text('#starData')
    page.click('#minus')
    assert '2 visible' in page.inner_text('#starData')
    page.click('#reset')
    change('#mode','free')
    change('#geometry','circle')
    page.click('#isco')
    change('#speed',0)
    change('#rate',86400)
    page.click('#step')
    assert 'Capture' in page.inner_text('#notice')
    page.click('#swap')
    page.click('#reset')
    assert snapshot()==original
    page.close()
    for w,h in [(820,1024),(390,844),(320,720)]:
        page=open_page(w,h)
        page.screenshot(path=f'.cache/phone{w}.png',full_page=True)
        assert page.get_attribute('#play','aria-label')=='Play'
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
        for panel in ['surface','sky','camera','orbit']:
            page.click('[data-panel='+panel+']')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,panel)
        page.locator('#probe canvas').focus()
        page.keyboard.press('ArrowLeft')
        assert page.locator('#probe canvas').evaluate("c=>c.matches(':focus-visible') && getComputedStyle(c).outlineStyle!='none'")
        page.keyboard.press('w')
        page.click('#home')
        page.tap('#swap')
        page.tap('#hide')
        assert not page.is_visible('#probe')
        page.tap('#hide')
        page.tap('#swap')
        if w==390:
            page.evaluate('window.scrollTo(0,0)')
            touch=page.context.new_cdp_session(page)
            def pinch(event,spread):
                points=[] if not spread else [dict(x=195+k*spread,y=260,id=k+1) for k in [-1,1]]
                touch.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
            pinch('touchStart',45)
            pinch('touchMove',85)
            pinch('touchEnd',0)
            assert float(page.inner_text('#fov')[:-1])<30
        page.close()
    live=browser.new_page(offline=True,reduced_motion='no-preference')
    live.on('pageerror',lambda e:errors.append(e.stack))
    live.goto(url)
    live.wait_for_selector('#play[aria-label=Pause]')
    opening=live.input_value('#date')
    live.wait_for_function('d=>document.querySelector("#date").value!==d',arg=opening)
    live.click('#play')
    live.wait_for_selector('#play[aria-label=Play]')
    live.close()
    for fail in ['graphics','catalog']:
        p=browser.new_page(offline=True,reduced_motion='reduce')
        p.on('pageerror',lambda e:errors.append(e.stack))
        if fail=='graphics':
            p.add_init_script('HTMLCanvasElement.prototype.getContext=()=>null')
        else:
            p.add_init_script("""const RealView=DataView
                window.DataView=class extends RealView{
                  constructor(b,...args){if(b.byteLength===61701*36)throw Error('Catalog failure');super(b,...args)}
                }""")
        p.goto(url)
        if fail=='graphics':
            p.wait_for_selector('#notice')
            assert 'Canvas 2D' in p.inner_text('#notice')
        else:
            p.wait_for_function('document.querySelector("#velocity").textContent.length>0')
            assert 'Orbit still available' in p.text_content('#catalogStatus')
        p.close()
    print('Offline UI and fallback tests passed',browser.version)
    assert not errors,errors
    browser.close()
