"""Exercise all graphics presets, cameras, inputs and repository entry points."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'.test-output'
out.mkdir(exist_ok=True)
with sync_playwright() as engine:
    browser=engine.chromium.launch(args=['--enable-unsafe-swiftshader','--no-sandbox'])
    page=browser.new_page(viewport={'width':1160,'height':690},offline=True,has_touch=True)
    errors=[]
    page.on('pageerror',lambda exc: errors.append(str(exc)))
    page.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' or 'GL_INVALID' in msg.text else None)
    page.goto((root/'index.html').as_uri())
    page.wait_for_selector('#loading',state='hidden')
    page.click('#full')
    page.wait_for_function('!!document.fullscreenElement')
    page.click('#full')
    page.wait_for_function('!document.fullscreenElement')
    page.click('#settings')
    page.click('[data-pref=vectors]')
    page.click('[data-pref=telemetry]')
    page.click('#done')
    assert not page.is_visible('footer')
    page.click('#settings')
    page.click('[data-pref=telemetry]')
    page.click('#done')
    page.locator('.surface').focus()
    page.keyboard.press('ArrowLeft')
    page.keyboard.press('+')
    page.click('[data-action=reset]')
    page.click('#compare')
    for kind in ['curved','straight']:
        page.click('[data-kind='+kind+']')
        page.click('#launch')
        def seek(t):
            page.locator('.timeline').last.evaluate('(el,t)=>{el.value=t;el.dispatchEvent(new Event("input"))}',t)
            page.wait_for_timeout(280)
        seek(3)
        if kind=='curved':
            for cam in page.locator('.camera select').first.locator('option').all_text_contents():
                page.locator('.camera select').first.select_option(cam)
                page.wait_for_timeout(120)
            page.locator('.camera select').first.select_option('Cinematic')
            page.locator('.jump').first.select_option(label='Max Q')
            page.wait_for_function('document.querySelector(".phase").innerText.includes("Max Q")')
        for q in [2,3,1,0]:
            page.click('#settings')
            page.select_option('#quality',str(q))
            page.click('#done')
            for t in [2,176.74 if kind=='curved' else 148,542]:
                seek(t)
                page.screenshot(path=str(out/f'{kind}-{q}-{t}.jpg'),quality=85)
            print(kind,q,'OK',flush=True)
            assert not errors,errors
        page.click('#back')
    for item in ['looking-south-problem/Facing_South.html','four-cities-problem/Four_Cities.html',
            'angular-sun-size/index.html','rainbow-optics/index.html','gravity-lab/gravity-lab.html',
            'airplane-horizon-dip/Horizon_Dip.html','flat-earth-moon-face/index.html']:
        page.goto((root.parent/item).as_uri())
        assert page.title() and page.locator('body').count()==1,item
        print(page.title(),flush=True)
    print('Console errors',errors)
    browser.close()
