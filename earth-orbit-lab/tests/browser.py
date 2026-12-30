"""Run with Python Playwright and Chromium, from earth-orbit-lab."""
from pathlib import Path
from math import hypot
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
def coordinates():
    return [page.input_value('#p'+i) for i in 'xyz']
def clocks():
    return page.locator('#clocks b').all_text_contents()[:2]
def ctrl(canvas,x,y):
    canvas.click(position=dict(x=x,y=y),modifiers=['Control'])
def center_is_white(canvas,dx=0):
    # The main probe's optical center is at 40.8% of the width on desktop.
    return canvas.evaluate("""(c,dx)=>Array.from(c.getContext('2d').getImageData(
        c.width*.408+dx,c.height/2,1,1).data).every(v=>v===255)""",dx)
def probe_dot(x,y):
    return page.locator('#overview canvas').evaluate("""(c,[x,y])=>
        Array.from(c.getContext('2d').getImageData(x,y,1,1).data).join()==='120,245,204,255'""",[x,y])
def drag(x,y,dx,dy,button='left',modifier=None):
    if modifier:page.keyboard.down(modifier)
    page.mouse.move(x,y)
    page.mouse.down(button=button)
    page.mouse.move(x+dx,y+dy,steps=3)
    page.mouse.up(button=button)
    if modifier:page.keyboard.up(modifier)
def quick_camera():
    # Use the views directly while the Orbit panel stays open.
    page.click('#reset')
    assert probe_dot(117,45) # At this scale the probe projects inside Earth's ring.
    assert page.is_visible('#shortcuts')
    page.click('#step')
    elapsed=clocks()
    initial=snapshot()
    start=coordinates()
    lens=page.inner_text('#fov')
    distance=lambda: hypot(*map(float,coordinates()))
    radius=distance()
    drag(430,380,0,45,modifier='Shift')
    assert coordinates()==start and clocks()==elapsed
    drag(430,380,90,30,modifier='Shift')
    assert distance()>radius and not page.input_value('#target')
    assert clocks()==['0.00000 s',elapsed[1]]
    drag(430,380,-90,0,modifier='Shift')
    assert coordinates()==start
    page.mouse.wheel(0,-120)
    page.wait_for_function("x=>document.querySelector('#px').value!==x",arg=start[0])
    assert distance()<radius and page.inner_text('#fov')==lens
    page.mouse.wheel(0,120)
    page.wait_for_function("x=>document.querySelector('#px').value===x",arg=start[0])
    assert coordinates()==start
    drag(155,250,60,18,modifier='Control') # Begin on empty sky, orbit the current aim.
    assert page.input_value('#target')=='earth' and coordinates()!=start
    # Rounded X, Y and Z coordinates each have a half-unit error of 0.00005 km.
    assert abs(distance()-radius)<0.0002
    eye=coordinates()
    drag(970,590,18,15,modifier='Control')
    assert page.inner_text('#orbitTarget b')=='Sun · Follow'
    assert coordinates()==eye and page.inner_text('#fov')==lens
    assert page.is_visible('#orbit') and snapshot()==initial
    page.click('#reset')
    drag(898,479,12,6,modifier='Control') # Start on Earth's locator in Orbit.
    assert page.inner_text('#orbitTarget b')=='Earth · Follow'
    assert not page.input_value('#target') and not page.is_visible('#choice')
    page.click('#reset')
    print('Direct translation, orbit, target-relative scrolling and probe locator passed')
def camera_controls():
    probe=page.locator('#probe canvas')
    orbit=page.locator('#overview canvas')
    def launch_object():
        page.click('#reset')
        page.click('[data-panel=sky]')
        page.click('#find')
        assert not page.input_value('#target')
        page.click('[data-panel=surface]')
        change('#lon',-60)
        page.click('#fast')
        page.click('#release')
        change('#rate',600)
        assert page.input_value('#minutes')=='75'
    def choose(which):
        # At 1440 x 900, the equatorial marker at 60° W is at (437,383).
        ctrl(probe,437,383)
        page.click('#choice button[value='+which+']')
        page.wait_for_function("id=>document.querySelector('#target').value===id",arg=which)
    launch_object()
    start=coordinates()
    release=page.text_content('#object')
    original=snapshot()
    lens=page.inner_text('#fov')
    drag(437,453,35,12,modifier='Control')
    assert not page.is_visible('#choice') and page.input_value('#target')=='earth'
    assert coordinates()!=start and page.text_content('#object')==release
    page.click('#home')
    ctrl(probe,437,383)
    page.keyboard.press('Escape')
    assert page.text_content('#object')==release and not page.input_value('#target')
    choose('marker')
    assert page.inner_text('#probeTarget b')=='Marker · Follow'
    assert coordinates()==start and page.text_content('#object')==release
    probe.press('Escape')
    page.click('#home')
    choose('object')
    ctrl(probe,60,230) # Miss
    page.mouse.move(770,350)
    assert page.inner_text('#probeTarget b')=='Object · Follow'
    assert coordinates()==start and page.text_content('#object')==release
    assert '32349' in page.text_content('#starTitle')
    initial_range=page.text_content('#probeTarget span')
    assert initial_range=='23325.241 km'
    ctrl(orbit,117,46) # Earth locator
    assert page.inner_text('#orbitTarget b')=='Earth · Follow'
    orbit.press('Escape')
    page.click('#swap')
    page.click('#home')
    page.click('#swap')
    ctrl(orbit,140,136) # Small Sun disk
    assert page.inner_text('#orbitTarget b')=='Sun · Follow'
    assert coordinates()==start and snapshot()==original and page.inner_text('#fov')==lens
    page.click('#swap')
    page.click('#hide')
    page.click('#step')
    page.click('#hide')
    page.click('#swap')
    flight=page.text_content('#object')
    result=snapshot()
    assert 'Airborne' in flight and '438.820 km' in flight
    assert center_is_white(probe) and page.text_content('#probeTarget span')==initial_range
    eye=coordinates()
    assert eye!=start and page.input_value('#target')=='object'
    elapsed=clocks()
    assert all(float(t.split()[0])>599 for t in elapsed)
    page.click('[data-panel=camera]')
    page.screenshot(path='.cache/tracking.png')
    page.select_option('#tracking','aim')
    assert coordinates()==eye and page.input_value('#lock')=='earth'
    assert clocks()==['0.00000 s',elapsed[1]]
    page.select_option('#tracking','follow')
    assert coordinates()==eye and page.inner_text('#fov')==lens
    drag(440,385,25,14,modifier='Control')
    turned=coordinates()
    assert turned!=eye and page.text_content('#probeTarget span')==initial_range
    assert center_is_white(probe)
    page.mouse.wheel(0,-100)
    page.wait_for_function("r=>document.querySelector('#probeTarget span').textContent!==r",arg=initial_range)
    moved=coordinates()
    assert moved!=turned and page.inner_text('#fov')==lens
    assert float(page.inner_text('#probeTarget span').split()[0])<float(initial_range.split()[0])
    assert snapshot()==result and page.text_content('#object')==flight
    drag(440,385,20,10,'right')
    drag(440,385,-20,-10,'right')
    assert coordinates()==moved and center_is_white(probe)
    drag(440,385,60,15,modifier='Shift')
    shifted=coordinates()
    assert shifted!=moved and center_is_white(probe,-60)
    assert page.input_value('#target')=='object'
    shifted_range=page.inner_text('#probeTarget span')
    page.mouse.wheel(0,120)
    page.wait_for_function("r=>document.querySelector('#probeTarget span').textContent!==r",arg=shifted_range)
    assert coordinates()!=shifted and center_is_white(probe,-60)
    assert page.inner_text('#fov')==lens and page.text_content('#object')==flight
    farther=page.inner_text('#probeTarget span')
    assert float(farther.split()[0])>float(shifted_range.split()[0])
    drag(440,385,12,10,modifier='Control')
    assert center_is_white(probe) and page.inner_text('#probeTarget span')==farther
    moved=coordinates()
    probe.press('Escape')
    assert not page.input_value('#target') and coordinates()==moved and center_is_white(probe)
    page.mouse.wheel(0,-120)
    page.wait_for_function("f=>document.querySelector('#fov').textContent!==f",arg=lens)
    assert coordinates()==moved
    launch_object()
    page.click('[data-panel=camera]')
    page.select_option('#tracking','aim')
    choose('object')
    page.click('#step')
    assert coordinates()==start and center_is_white(probe)
    assert page.text_content('#probeTarget span')!=initial_range
    assert snapshot()==result and page.text_content('#object')==flight
    elapsed=clocks()
    probe.press('Equal')
    assert coordinates()==start and clocks()==elapsed
    # Move between Earth and the object, 3% short of the object's radius.
    # The object must draw and be pickable with Earth's center behind us.
    page.click('#camera summary')
    for axis,value in zip('xyz',[2506.21,-6119.10,0]):
        page.fill('#p'+axis,str(value))
    page.click('#place')
    assert center_is_white(probe)
    probe.press('Escape')
    ctrl(probe,442,315)
    assert page.input_value('#target')=='object'
    page.select_option('#tracking','follow')
    page.click('[data-panel=surface]')
    page.click('#clear')
    assert not page.input_value('#target') and 'release ended' in page.inner_text('#notice')
    # Both ends of this one-hour step are safe. In between, following
    # the object would put this particular offset inside Earth.
    launch_object()
    page.click('[data-panel=camera]')
    page.select_option('#target','object')
    if not page.is_visible('#px'):page.click('#camera summary')
    for axis,value in zip('xyz',[-9500,-6000,0]):
        page.fill('#p'+axis,str(value))
    page.click('#place')
    change('#rate',3600)
    page.click('#step')
    assert not page.input_value('#target') and 'Earth' in page.inner_text('#notice')
    assert 'Airborne' in page.text_content('#object') and clocks()[0]=='0.00000 s'
    launch_object()
    choose('object')
    for _ in range(5):page.click('#step')
    assert 'Behind Earth' in page.inner_text('#probeTarget') and page.input_value('#target')=='object'
    launch_object()
    # Advance while the button is held. The points move away from the
    # pointer, but confirmation must still offer the pair seen on press.
    page.mouse.move(437,453)
    page.keyboard.down('Control')
    page.mouse.down()
    page.locator('#step').evaluate('button=>button.click()')
    page.mouse.up()
    page.keyboard.up('Control')
    page.click('#choice button[value=object]')
    page.wait_for_selector('#probeTarget')
    assert page.input_value('#target')=='object' and page.text_content('#object')==flight
    page.click('#home')
    probe.click(position=dict(x=440,y=315))
    assert not page.text_content('#object') and page.input_value('#lat')!='0'
    page.click('#reset')
    ctrl(probe,440,315)
    page.click('#step')
    elapsed=clocks()
    page.click('[data-panel=camera]')
    change('#move',60000)
    probe.press('w') # End beyond Earth, but segment crosses it
    assert 'surface' in page.inner_text('#notice') and clocks()==elapsed and coordinates()==start
    probe.press('s')
    assert not page.is_visible('#notice') and clocks()==['0.00000 s',elapsed[1]]
    page.click('#reset')
    assert not page.input_value('#target') and not page.locator('.tracking:visible').count()
    print('Camera selection, independent tracking, orbit, travel limits and release passed')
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
    quick_camera()
    camera_controls()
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
    # The zoomed overview crops L3. Restore only the overview camera.
    assert not probe_dot(163,228)
    page.click('#swap')
    page.click('#home')
    page.click('#swap')
    # L3 is almost exactly opposite Earth about the Sun at (140,136).
    assert probe_dot(163,228) and not probe_dot(117,45)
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
    ctrl(page.locator('#probe canvas'),442,315)
    assert page.inner_text('#probeTarget b')=='Black hole · Follow'
    page.locator('#probe canvas').press('Escape')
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
        page.tap('[data-panel=camera]')
        page.locator('#target').press('ArrowDown')
        page.locator('#tracking').press('ArrowDown')
        assert page.inner_text('#probeTarget b')=='Earth · Aim only'
        before=coordinates()
        probe=page.locator('#probe canvas')
        probe.press('ArrowUp')
        assert before!=coordinates() and page.inner_text('#fov')=='41.0°'
        before=coordinates()
        probe.press('PageUp')
        assert before!=coordinates()
        probe.press('PageDown')
        assert before==coordinates()
        page.tap('#swap')
        page.select_option('#target','sun')
        page.screenshot(path=f'.cache/targets{w}.png',full_page=True)
        assert page.evaluate("""()=>document.documentElement.scrollWidth<=innerWidth &&
            [...document.querySelectorAll('.tracking')].every(el=>{
                const a=el.getBoundingClientRect(),b=el.parentNode.getBoundingClientRect()
                return a.width>0 && a.x>=b.x && a.right<=b.right && a.y>=b.y && a.bottom<=b.bottom &&
                    el.scrollWidth<=el.clientWidth
            })""")
        page.tap('#swap')
        page.tap('#nearer')
        assert coordinates()!=before
        if w==390:
            page.evaluate('window.scrollTo(0,0)')
            touch=page.context.new_cdp_session(page)
            def pinch(event,spread):
                points=[] if not spread else [dict(x=195+k*spread,y=260,id=k+1) for k in [-1,1]]
                touch.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
            eye=coordinates()
            site=page.input_value('#lat')
            pinch('touchStart',35)
            pinch('touchEnd',0)
            assert coordinates()==eye and page.input_value('#lat')==site
            pinch('touchStart',45)
            pinch('touchMove',85)
            pinch('touchEnd',0)
            assert float(page.inner_text('#fov')[:-1])<30
            assert coordinates()==eye and page.input_value('#lat')==site
            def finger(event,x=None):
                points=[] if x is None else [dict(x=x,y=260,id=1)]
                touch.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
            finger('touchStart',195)
            finger('touchCancel')
            assert coordinates()==eye and page.input_value('#lat')==site
            finger('touchStart',195)
            finger('touchMove',225)
            finger('touchEnd')
            assert coordinates()!=eye and page.input_value('#lat')==site
            assert page.input_value('#target')=='earth'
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
