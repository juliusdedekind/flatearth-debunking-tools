"""Browser smoke checks for both the video timeline and live WebGL navigation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root=Path(__file__).resolve().parent.parent
checks=root/'checks'
checks.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=sys.argv[1] if len(sys.argv)>1 else 'chrome', args=['--enable-gpu','--ignore-gpu-blocklist'])
    page=browser.new_page(viewport={'width':1440,'height':900})
    page.set_default_timeout(8000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
    page.goto((root/(sys.argv[2] if len(sys.argv)>2 else 'index.html')).as_uri())
    def snapshot(name):
        page.wait_for_timeout(230)
        page.screenshot(path=str(checks/(name+'.jpg')), quality=92)
    def click(id):
        page.locator('#'+id).click()
    def read(expr):
        return page.evaluate(expr)
    try:
        snapshot('home')
        click('towers')
        assert page.locator('dialog').is_visible()
        page.keyboard.press('Escape')
        click('start')
        page.wait_for_function('seconds>0.65')
        click('pause')
        assert not read('playing')
        page.wait_for_function('ready')
        print('ready',read('[fallbackFilm,film.duration,sky.gl.getError(),seconds]'))
        read('seek(16,false)')
        page.wait_for_function('!film.seeking');snapshot('movie')
        read('seek(31.5,false)')
        page.wait_for_function('!film.seeking');snapshot('join')
        read('seek(31.82,true)')
        page.wait_for_function('seconds>32.5');snapshot('ground')
        read('seek(53.7,true)')
        page.wait_for_function("state==='live'")
        snapshot('opposite')
        assert read("focus==='anti'")
        page.locator('[data-focus=sun]').click()
        page.wait_for_timeout(1150);snapshot('interactive')
        start=read('pos.slice()')
        page.mouse.move(740,450)
        page.mouse.wheel(0,90);page.wait_for_timeout(510)
        assert read('pos[2]')!=start[2]
        page.mouse.down();page.mouse.move(928,240,steps=8);page.mouse.up()
        page.wait_for_timeout(450)
        assert read('pos[1]')>start[1]
        page.keyboard.press('1')
        page.keyboard.down('w');page.wait_for_timeout(330);page.keyboard.up('w')
        page.wait_for_timeout(830);snapshot('cloud')
        assert read("focus==='cloud'")
        click('side-view')
        page.wait_for_function("!sideMove && Math.abs(orbitRadius(pos)-64)<0.02")
        page.wait_for_function("idleFrames===5")
        assert abs(read('pos[1]')-.615)<.001
        snapshot('broadside')
        page.set_viewport_size({'width':698,'height':698})
        page.mouse.move(332,350)
        page.keyboard.down('Shift');page.mouse.wheel(0,110);page.keyboard.up('Shift')
        page.wait_for_function('orbitRadius(pos)>68')
        page.locator('#distance').press('End')
        page.wait_for_function('orbitRadius(pos)>95.98')
        assert abs(read('pos[1]')-.615)<.001
        assert abs(read('Math.abs(view.yaw)')-90)<.1
        page.locator('#distance').press('Home')
        page.wait_for_function('orbitRadius(pos)<1.1')
        click('side-view')
        page.wait_for_function("!sideMove && idleFrames===5")
        snapshot('broadside-small')
        page.set_viewport_size({'width':1440,'height':900})
        click('help');snapshot('help');click('close')
        click('settings')
        page.select_option('#quality','balanced')
        assert read("quality==='balanced'")
        page.keyboard.press('Escape')
        click('reset')
        assert read("focus==='sun'")
        click('home')
        page.set_viewport_size({'width':1280,'height':720})
        snapshot('laptop')
        page.set_viewport_size({'width':390,'height':844})
        snapshot('phone')
        click('explore')
        page.wait_for_timeout(600)
        snapshot('mobile3d')
        print('gl error',read('sky.gl.getError()'))
    finally:
        print('errors:',errors)
        browser.close()
    assert not errors
