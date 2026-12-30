"""Exercise just the shipped file. Run from the lab with Python Playwright."""
import argparse
from pathlib import Path
from shutil import copyfile
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

BASE = Path(__file__).resolve().parents[1]
OUT = BASE / '.test-output'
OUT.mkdir(exist_ok=True)


def value(tab, key):
    return tab.locator('#'+key).inner_text()


def canvas(tab, name):
    return tab.locator('#'+name).evaluate('c => c.toDataURL()')


def fits(tab):
    assert tab.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert tab.evaluate("""[...document.querySelectorAll('canvas')].filter(e=>e.offsetWidth)
        .every(e=>e.height>0 && e.width>0 && e.getBoundingClientRect().right<=innerWidth+1)""")


def png(tab, name, portrait=False):
    with tab.expect_download() as dl:
        tab.click('#export')
    path = OUT / (name+'.png')
    dl.value.save_as(path)
    raw = path.read_bytes()
    assert raw[:8] == b'\x89PNG\r\n\x1a\n' and len(raw)>30000
    size = tuple(int.from_bytes(raw[n:n+4], 'big') for n in [16,20])
    assert size == ((900,1600) if portrait else (1600,1120)), size
    assert dl.value.suggested_filename.startswith('Tycho-')


def click_row(tab, i):
    tab.click(f'[data-row="{i}"]')
    assert tab.locator('#detail').is_visible()
    assert tab.locator('#choose').input_value()==str(i)
    fits(tab)


def checks(tab):
    assert '16 Jan 2025' in value(tab,'dateValue')
    assert '0.644 AU' in value(tab,'range')
    assert '47.9%' in value(tab,'phase')
    assert tab.locator('#gravRow').bounding_box()['y'] + tab.locator('#gravRow').bounding_box()['height']<=900
    tab.screenshot(path=OUT/'opening.png')
    fits(tab)
    png(tab,'overview-report')
    for name in ['date','hours','annualOff','spinOff','center','restore']:
        assert tab.locator('#'+name).aria_snapshot().strip()
    def evidence():
        return tab.locator('tbody tr td:last-child').all_inner_texts()
    def readings():
        return [value(tab,k) for k in ['range','phase','prediction1','prediction2','prediction3','prediction4']]
    fixed=evidence()
    base=readings()
    start=canvas(tab,'modern')
    sky=canvas(tab,'tycho')
    tab.click('#center')
    tab.wait_for_timeout(800)
    assert start!=canvas(tab,'modern') and sky==canvas(tab,'tycho')
    assert base==readings()
    overlay=canvas(tab,'mars')
    tab.click('#peel')
    tab.wait_for_timeout(800)
    assert overlay!=canvas(tab,'mars')
    tab.click('#peel')
    tab.wait_for_timeout(800)
    assert overlay==canvas(tab,'mars')
    for btn in ['plus','minus']:
        tab.click('#'+btn)
        assert base==readings()
    for a,d in [(True,False),(True,True),(False,True),(False,False)]:
        tab.locator('#annualOff').set_checked(a)
        tab.locator('#spinOff').set_checked(d)
        current=readings()
        assert base[:3]==current[:3] and fixed==evidence()
        assert (base[3:5]!=current[3:5])==a and (base[5]!=current[5])==d
        if a:
            assert '0.000″' in current[3] and '0.00″ · 0.00 km/s' in current[4]
        if d:
            assert '0.00°/h · 0.0 Hz' in current[5]
    tab.click('#annualOff')
    tab.click('#spinOff')
    tab.click('#restore')
    assert base==readings() and fixed==evidence()
    assert 'Earth-centered' in value(tab,'origin')
    tab.fill('#hours','12')
    assert canvas(tab,'tycho')!=sky and base==readings()
    tab.click('#next')
    assert '17 Jan' in value(tab,'dateValue')
    tab.keyboard.press('ArrowLeft')
    assert base==readings()
    tab.click('#daily')
    tab.wait_for_timeout(250)
    tab.click('#daily')
    assert '12.0 h'!=value(tab,'hourValue')
    tab.click('#play')
    tab.wait_for_timeout(300)
    tab.click('#play')
    assert '16 Jan' not in value(tab,'dateValue')
    tab.click('#reset')
    click_row(tab,1)
    tab.locator('#mars').click(position={'x':70,'y':30})
    assert 'Oct' in value(tab,'dateValue') or 'Nov' in value(tab,'dateValue')
    tab.fill('#date','255')
    assert '4.6%' in value(tab,'phase') and '56.7' in value(tab,'phase')
    assert '7 Dec 2024' in value(tab,'planetText') and '24 Feb 2025' in value(tab,'planetText')
    tab.click('#back')
    click_row(tab,2)
    tab.select_option('#orbit','circle')
    tab.select_option('#star','1')
    assert '742.12' in value(tab,'catalog')
    tab.click('#pole')
    assert '1.0000″' in value(tab,'tangentText')
    old=value(tab,'vectorText')
    tab.fill('#mag','10')
    assert old==value(tab,'vectorText')
    tab.keyboard.press('Escape')
    click_row(tab,3)
    assert tab.input_value('#mag')=='1'
    assert '0.000 km/s' in value(tab,'lineText')
    assert '20.49' in value(tab,'tangentText')
    chart=canvas(tab,'bradley')
    for control in ['annualOff','spinOff','center','restore']:
        tab.click('#'+control)
        assert chart==canvas(tab,'bradley')
    tab.click('#plane')
    tab.fill('#date','91.25')
    assert '+29.78' in value(tab,'lineText')
    tab.fill('#date','274')
    assert '−29.78' in value(tab,'lineText')
    tab.fill('#lat','30')
    assert '30.0°'==value(tab,'latOut')
    tab.fill('#mag','6')
    tab.select_option('#choose','2')
    assert tab.input_value('#mag')=='10'
    tab.click('#back')
    click_row(tab,4)
    report=value(tab,'report')
    for lat,word in [(30,'+7.521'),(-30,'counterclockwise'),(90,'15.041'),(-90,'−15.041'),(0,'undefined')]:
        tab.click(f'[data-site="{lat}"]')
        assert word in value(tab,'dialText')
    assert '0.000 Hz' in value(tab,'laserText')
    tab.fill('#tilt','90')
    assert '+460.943 Hz' in value(tab,'laserText')
    tab.fill('#latitude','-30')
    tab.keyboard.press('Tab')
    assert tab.input_value('#site')=='-30'
    tab.fill('#latitude','120')
    tab.keyboard.press('Tab')
    assert tab.input_value('#latitude')=='90'
    tab.click('#spinOff')
    assert '0.000 Hz' in value(tab,'laserText') and value(tab,'report')==report
    tab.click('#reset')
    click_row(tab,5)
    tab.click('#release')
    tab.wait_for_timeout(350)
    tab.click('#release')
    elapsed=value(tab,'elapsed')
    assert float(elapsed)>0
    tab.click('#center')
    tab.wait_for_timeout(850)
    assert 'Earth-centered' in value(tab,'pairTitle') and elapsed==value(tab,'elapsed')
    png(tab,'gravity-report')
    tab.keyboard.press('Escape')
    tab.keyboard.press('r')
    assert readings()==base
    print('Desktop controls, measured points and exports passed',flush=True)


def guide(tab,realtime):
    tab.click('#guide')
    tab.click('#pauseTour')
    paused=tab.input_value('#tourSeek')
    tab.wait_for_timeout(250)
    assert paused==tab.input_value('#tourSeek')
    for t,selector in [(5,'#peel'),(15,'#modern'),(24,'#positionInfo'),
                       (30,'#bradley'),(41,'#dial'),(49,'#pair'),(60,'#overview')]:
        tab.fill('#tourSeek',str(t))
        assert tab.locator(selector).is_visible()
        assert tab.is_checked('#annualOff')==(t in [24,30])
        assert tab.is_checked('#spinOff')==(t==41)
        if t==49:
            assert float(value(tab,'elapsed'))>0
        fits(tab)
    if realtime:
        tab.click('#pauseTour')
        tab.wait_for_function("document.querySelector('#pauseTour').textContent==='Replay'", timeout=70000)
    assert value(tab,'caption')=='You can put Earth at the center of the picture. The instruments still measure its motion.'
    assert 'Earth-centered' in value(tab,'origin')
    assert tab.locator('#gravRow').evaluate('el=>el.getBoundingClientRect().bottom<=innerHeight')
    assert '7.52°/h' in value(tab,'prediction4') and '+4.64 km/s' in value(tab,'prediction3')
    tab.screenshot(path=OUT/'closing.png')
    tab.click('#stopTour')
    print('Guided playback passed, real time =',realtime,flush=True)


def mobile(tab):
    assert tab.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
    for width,height in [(820,1000),(390,844),(320,660)]:
        tab.set_viewport_size(dict(width=width,height=height))
        tab.wait_for_timeout(150)
        fits(tab)
        for i in range(1,6):
            tab.tap(f'[data-row="{i}"] button')
            assert tab.locator('#detail').is_visible()
            fits(tab)
            tab.tap('#back')
        tab.tap('#portrait')
        tab.tap('#short3')
        assert tab.locator('#summary').is_visible()
        tab.tap('#pole')
        fits(tab)
        if width==390:
            tab.screenshot(path=OUT/'portrait.png')
            png(tab,'portrait-report',True)
            tab.tap('#short4')
            tab.tap('[data-site="-30"]')
            assert '−7.521' in value(tab,'dialText')
        tab.tap('#portrait')
        tab.tap('#reset')
    print('Touch, reduced motion and narrow layouts passed',flush=True)


def run(engine, realtime):
    errors=[]
    with TemporaryDirectory() as folder, sync_playwright() as p:
        path=Path(copyfile(BASE/'Tycho_System_Lab.html',Path(folder)/'Tycho_System_Lab.html'))
        browser=getattr(p,engine).launch()
        print(engine, browser.version,flush=True)
        for touch in (False,True):
            tab=browser.new_page(viewport={'width':1440,'height':900},offline=True,has_touch=touch,
                                 reduced_motion='reduce' if touch else 'no-preference')
            tab.set_default_timeout(6000)
            tab.on('pageerror',lambda error: errors.append(str(error)))
            tab.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
            tab.on('request',lambda req: errors.append(req.url) if not req.url.startswith(('file:','data:','blob:')) else None)
            tab.goto(path.as_uri())
            if touch:
                mobile(tab)
            else:
                checks(tab)
                guide(tab,realtime)
            tab.close()
        browser.close()
    assert not errors,errors
    print('Passed offline with no external requests or page errors')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--engine',choices=['chromium','firefox','webkit'],default='chromium')
    parser.add_argument('--realtime',action='store_true')
    args=parser.parse_args()
    run(args.engine,args.realtime)
