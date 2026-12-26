"""Offline integration and delivery checks in Chromium. No server or test hooks."""
from review import launch, url, root, sync_playwright
import csv, hashlib, io, json, struct, time, zipfile

errors,requests=[],[]
def watch(p):
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    p.on('request',lambda r:requests.append(r.url[:120]) if r.url.startswith(('http:','https:')) else None)
    p.set_default_timeout(6000)
    p.goto(url)
    p.wait_for_selector('#record strong')
def txt(sel): return p.locator(sel).inner_text()
def change(sel,value):
    p.locator(sel).evaluate('(el,x)=>{el.value=x;el.dispatchEvent(new Event("change"))}',str(value))
def scrub(v):
    p.locator('#time').evaluate('(el,x)=>{el.value=x;el.dispatchEvent(new Event("input"))}',v)
def open_panel(sel):
    p.locator(sel).evaluate('(el)=>el.open=true')
    p.wait_for_timeout(60)
def image(sel):
    return hashlib.sha256(p.locator(sel).evaluate('(el)=>el.toDataURL()').encode()).hexdigest()
def sky_image():return image('#disk'),image('#globe')
def download(id):
    p.click('#exports')
    with p.expect_download(timeout=45000) as event:p.click('#'+id)
    blob=event.value.path().read_bytes()
    p.click('#close')
    return blob
def upload(payload,valid=True):
    p.click('#exports')
    p.set_input_files('#load',dict(name='exp.json',mimeType='application/json',buffer=payload))
    if valid:p.wait_for_selector('#io',state='hidden')
    else:
        p.wait_for_selector('text=Invalid or incompatible')
        p.click('#close')
def click_at(sel,x,y):
    node=p.locator(sel)
    node.scroll_into_view_if_needed()
    b=node.bounding_box()
    p.mouse.click(b['x']+b['width']*x/900,b['y']+b['height']*y/500)
def overlays(bits):
    for i in range(4):p.locator('#layers input').nth(i).set_checked(bool(bits&(1<<i)))
def selected_bits():return sum(2**i for i,x in enumerate(p.locator('#layers input').all()) if x.is_checked())
def settings():return json.loads(download('json'))['state']
def compare_csv():
    rows=list(csv.DictReader(io.StringIO(download('csv').decode())))
    for f in [0,.5,1,.3278]:
        scrub(round(f*10000))
        if f==.3278:
            rows=list(csv.DictReader(io.StringIO(download('csv').decode())))
            assert len(rows)==122
        row=next(r for r in rows if float(r['fraction'])==f)
        assert row['pair_HIP_1']=='60718' and row['pair_HIP_2']=='61084'
        assert row['UTC'][:-1].replace('T',' ') in txt('#utc')
        for i,model in enumerate(['Gleason disk','Globe prediction']):
            cells=p.locator('#pairs tbody tr').nth(i).locator('td').all_text_contents()
            for j,val in enumerate([rows[0][model+' separation_deg'],row[model+' separation_deg'],row[model+' change_deg']]):
                assert abs(float(cells[j+1][:-1])-float(val))<=.00000051
        assert p.locator('#plot').evaluate('(c)=>c.width>0')
def scene():
    return (txt('#directions'),txt('#metrics'),download('csv'),settings()['fit'],sky_image())
with sync_playwright() as pw:
    browser=launch(pw)
    print(browser.version,flush=True)
    p=browser.new_page(viewport=dict(width=1440,height=950),offline=True,accept_downloads=True)
    watch(p)
    assert '04:00:00' in txt('#elapsed') and 'Different site' in txt('#siteFlag')
    assert p.locator('#photo').evaluate('(el)=>el.naturalWidth')==1280
    start=time.monotonic()
    p.click('#play')
    p.wait_for_selector('text=Finished exposure',timeout=28000)
    elapsed=time.monotonic()-start
    print('Opening playback seconds',elapsed,flush=True)
    assert 19<elapsed<27
    p.click('#play');p.wait_for_timeout(400);p.click('#play')
    assert 0<float(p.input_value('#time'))<10000
    p.click('#reset');p.click('#next');assert p.input_value('#time')=='100'
    p.click('#prev');assert p.input_value('#time')=='0'
    assert p.input_value('#site')=='Cape Town'
    assert 'Celina, Texas' not in p.locator('#site option').all_text_contents()
    p.select_option('#site','Tokyo')
    tokyo=download('json')
    legacy=json.loads(tokyo)
    assert legacy['state']['site']==[35.6895,139.69171]
    legacy['state']['site']=json.loads((root/'tests/reference.json').read_text())['sites']['Celina, Texas']
    upload(json.dumps(legacy).encode())
    assert p.input_value('#site')=='Custom site' and settings()['site']==legacy['state']['site']
    upload(tokyo)
    assert p.input_value('#site')=='Tokyo'
    change('#preset','Cape Town sketch')
    assert '12:00:00.000' in txt('#lmst') and '14:00:00.000' in txt('#lmst')
    assert selected_bits()==1
    assert '84.000' in p.locator('#optics').text_content()
    saved=download('json')
    assert [json.loads(saved)['state']['start'],json.loads(saved)['state']['start']+7180341]==json.loads((root/'tests/reference.json').read_text())['gmst06Sketch']
    change('#preset','Opening');upload(saved)
    assert download('json')==saved
    open_panel('#validation')
    before=txt('#metrics')
    for bits in range(16):
        overlays(bits);assert selected_bits()==bits and before==txt('#metrics')
    p.click('#clean');assert selected_bits()==0 and before==txt('#metrics')
    p.click('#restore');assert selected_bits()==15
    p.fill('#query','HIP 11767');p.click('#search button');assert 'Polaris' in txt('#record')
    # Coordinates computed with the lab model on the 900x500 virtual sensor.
    click_at('#disk',475.60,224.79)
    assert 'HIP 60718' in txt('#record'),txt('#record')
    scrub(5000)
    click_at('#orbit',334.37,326.48)
    assert 'HIP 61084' in txt('#record'),txt('#record')
    assert all('Gacrux' in txt(el) for el in ['#orbitName','#diskRead','#globeRead'])
    original=sky_image()
    p.locator('#orbit').press('ArrowRight');assert sky_image()==original
    change('#lens','Equidistant fisheye')
    assert selected_bits()==15
    exp=download('json');change('#preset','Opening');upload(exp)
    assert download('json')==exp and selected_bits()==15
    compare_csv()
    print('Sketch clocks, overlay combinations, synchronized picking and CSV passed',flush=True)
    change('#preset','Southern trails');open_panel('#model');p.click('#lock')
    scrub(5000)
    values=txt('#metrics')
    for lens in ['Rectilinear','Equidistant fisheye']:
        change('#lens',lens);original=sky_image()
        overlays(1);overlays(0)
        assert sky_image()==original and txt('#metrics')==values and settings()['locked']
    for v in [0,180]:
        p.locator('#radiusSite').evaluate('(el,x)=>{el.value=x;el.dispatchEvent(new Event("input"))}',v)
        assert 'undefined' in txt('#directions') and 'reference meridian' in txt('#layerNote')
    change('#preset','Challenge mode')
    p.click('#match');p.click('#lock')
    assert p.locator('.multiSky').count()==6
    assert '0.00000°' in txt('#metrics') and '105.12514°' in txt('#metrics')
    p.check('#daylight');assert 'twilight filter' in txt('#city2')
    p.uncheck('#daylight')
    p.get_by_role('button',name='Astrophotography').click()
    p.click('#photoZoom');assert 'La Silla' in txt('#viewer')
    p.click('#photoClose')
    original=scene()
    assert original[3]['counts']['matched']==31707
    replacement=download('png')
    assert struct.unpack('>I',replacement[16:20])[0]==3840
    p.set_input_files('#photoFile',dict(name='replacement.png',mimeType='image/png',buffer=replacement))
    assert 'replacement.png' in txt('#importNote') and scene()==original
    p.click('#photoRemove');assert p.is_visible('#photoError') and scene()==original
    p.click('#photoReset');assert scene()==original
    p.click('#baseline');assert 'Uncalibrated' in txt('#baseline') or 'Return' in txt('#baseline')
    p.click('#baseline')
    change('#site','La Silla');assert 'Same site' in txt('#siteFlag')
    change('#site','Sydney');scrub(7600);locked=download('json')
    assert json.loads(locked)['state']['fit']==original[3]
    change('#preset','Opening');upload(locked)
    assert download('json')==locked
    p.click('#returnFit');assert scene()==original
    upload(b'{}',False);assert scene()==original
    print('Photo independence, locked transfer and return passed',flush=True)
    p.click('#lock');change('#shape','Plane')
    assert settings()['fit'] is None
    change('#shape','Ellipsoid');change('#tilt',26);change('#height',.8);change('#x',.25)
    change('#group','61084,60718');change('#groupSpeed',.2);p.check('#variable')
    change('#distance',1.8);p.click('#setDistance')
    custom=download('json');upload(custom);assert custom==download('json')
    change('#group','9999999');assert 'HIP' in txt('#warning')
    change('#preset','Meridian crossing')
    assert p.locator('#transits button').count()==4
    p.locator('#transits button').nth(2).click()
    assert 'HIP 122' in txt('#record') and 'outside frame' in txt('#diskRead')
    change('#preset','Opening');open_panel('#cameraPanel')
    initial=txt('#metrics')
    for k in ['refraction','extinction','noise','pollution','twinkle']:p.check('#'+k)
    change('#roll',24);change('#focal',200);change('#iso',400)
    assert txt('#metrics')==initial and download('png')==download('png')
    p.click('#geometry')
    change('#limit',8.5);assert '8.5' in txt('#globeLabel')
    change('#limit',5.6)
    change('#duration',1);change('#duration',86400)
    change('#duration',-1);assert p.input_value('#duration')=='86400'
    p.click('#now');assert abs(settings()['start']-time.time()*1000)<8000
    change('#preset','Opening')
    frames=zipfile.ZipFile(io.BytesIO(download('frames')))
    assert frames.testzip() is None and len(frames.namelist())==24
    assert all(frames.read(n)[:4]==b'\x89PNG' for n in frames.namelist())
    assert frames.read('frame-01.png')!=frames.read('frame-24.png')
    for view in ['Planetarium','External 3D view']:
        p.get_by_role('button',name=view).click()
        img=image('#disk')
        p.locator('#disk').press('ArrowRight');assert image('#disk')!=img
    p.click('#full');p.wait_for_selector('html:fullscreen')
    p.click('#full');p.wait_for_selector('html:fullscreen',state='detached')
    print('Camera independence, experimental settings and all downloads passed',flush=True)
    p=browser.new_page(offline=True,viewport=dict(width=390,height=844),has_touch=True,is_mobile=True,reduced_motion='reduce')
    watch(p)
    assert p.evaluate('matchMedia("(prefers-reduced-motion:reduce)").matches')
    p.locator('#play').tap();p.wait_for_timeout(600);p.locator('#play').tap()
    p.locator('#layers input').nth(0).tap()
    assert p.is_visible('#inset')
    change('#preset','Cape Town sketch');overlays(15)
    for width in [320,390,768,1024]:
        p.set_viewport_size(dict(width=width,height=844))
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
    p.locator('#time').press('Home');assert p.input_value('#time')=='0'
    p.set_viewport_size(dict(width=320,height=844))
    p.select_option('#site','Rio de Janeiro')
    assert 'Rio de Janeiro' in txt('#subtitle')
    p.locator('#quickModel').tap()
    assert p.locator('#model').evaluate('el=>el.open')
    p.locator('#quickCamera').tap()
    assert p.locator('#cameraPanel').evaluate('el=>el.open')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors and not requests,(errors,requests)
    browser.close()
    print('Touch, responsive layout, reduced motion and offline checks passed')
