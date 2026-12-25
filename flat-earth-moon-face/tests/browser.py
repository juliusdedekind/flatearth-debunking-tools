"""Optional integration tests. Run after npm test with Python Playwright and Chromium."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    page.set_default_timeout(4500)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type=="error" or "GL_INVALID" in m.text else None)
    page.on("request", lambda request: errors.append(request.url) if request.url.startswith("http") else None)
    page.context.set_offline(True)
    page.goto((Path(__file__).resolve().parents[1]/"index.html").as_uri())
    page.wait_for_selector("#loading", state="hidden")
    click = page.click
    check = page.wait_for_function
    js = page.evaluate

    def number(selector, value):
        page.fill(selector, str(value))
        page.press(selector, "Enter")

    def move(selector, x, y, dx, dy):
        box = page.locator(selector).bounding_box()
        start = box["x"]+x, box["y"]+y
        page.mouse.move(*start)
        page.mouse.down()
        page.mouse.move(start[0]+dx, start[1]+dy, steps=7)
        page.mouse.up()

    check("solution.views.length===3 && solution.pairs.length===3")
    assert js("document.documentElement.scrollHeight===900")
    check("['portrait0','portrait1','portrait2'].every(id=>{const c=$(id);return c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[3]>240})")
    click("#analysisTab")
    click("[data-pair='1']")
    check("ui.pair===1")
    click("#expandInset")
    check("$('inspection').open && ui.inspect==='inset'")
    before = js("inspector.yaw")
    move("#detail",300,200,65,0)
    assert js("inspector.yaw") != before
    click("#inspectSettings label:nth-child(2)")
    page.keyboard.press("Escape")
    click("#calculations")
    check("$('numbers').textContent.includes('Dallas / Sydney')")
    with page.expect_download() as saved:
        click("#snapshot")
    sample = json.loads(saved.value.path().read_text())
    assert sample['parameters']['time']==12
    assert sample['pairs'][1]['observerIds']==[0,2]
    assert 82.52 < sample['pairs'][1]['separation'] < 82.54
    page.keyboard.press("Escape")
    click("#observerTab")
    page.select_option("#city1",label="Dallas")
    check("solution.pairs[0].separation===0")
    # Read matched interior pixels to rule out observer-specific texture offsets.
    assert js("""()=>{
      const sample = id=>{
        const c=$(id), s=Math.round(c.height*.20);
        return c.getContext('2d').getImageData(Math.floor(c.width/2)-s,Math.floor(c.height/2)-s,2*s,2*s).data;
      };
      const a=sample('portrait0'), b=sample('portrait1'), c=sample('portrait2');
      return a.every((pixel,i)=>pixel===b[i]) && a.some((pixel,i)=>Math.abs(pixel-c[i])>30);
    }""")
    page.select_option("#city1",label="London")
    click("#add")
    check("solution.views.length===4 && new Set(solution.views.map(o=>o.color)).size===4")
    page.select_option("#city3",label="Tokyo")
    check("solution.views[3].name==='Tokyo'")
    number("#lat3",17.5)
    number("#lon3",-100.23)
    check("solution.views[3].lat===17.5 && solution.views[3].lon===-100.23")
    click("#remove1")
    click("#remove2")
    click("#analysisTab")
    check("solution.pairs.length===1")
    click("#observerTab")
    click("#remove0")
    check("solution.views.length===1")
    assert page.locator("#remove3").is_hidden()
    click("#reset")
    click("#play")
    check("p.time>12.005")
    x,y=js("hits[0].p")
    move("#map",x,y,-40,20)
    check("ui.playing && observers[0].name==='Observer 1'")
    click("#play")
    check("!ui.playing")
    click("#zoomIn")
    check("cam.zoom>1")
    move("#map",110,160,60,10)
    check("cam.pitch!==null")
    click("#home")
    click("#expandMap")
    check("$('overview').classList.contains('expanded')")
    page.keyboard.press("Escape")
    click("#layerButton")
    click("#layers label:nth-child(6)")
    check("ui.grid")
    page.keyboard.press("Escape")
    click("#actual")
    click(".viewOptions label")
    check("!ui.full && !ui.normalized && !$('scaleNote').hidden")
    click("#expand0")
    check("ui.inspect===0 && $('inspectNote').textContent.includes('field')")
    page.keyboard.press("Escape")
    for i, count in enumerate([3,3,2,2,4]):
        click("#presets")
        click(f"[data-scenario='{i}']")
        check(f"solution.views.length==={count}")
        if i==2:
            check("Math.abs(solution.views[0].d-7500)<1e-5")
        if i==3:
            check("$('az0').textContent==='Zenith'")
    click("#reset")
    number("#altitudeInput",500)
    check("p.altitude===500 && p.diameter===999")
    number("#altitudeInput",20000)
    number("#diameterInput",56)
    number("#orbitInput",0)
    number("#periodInput",25.4)
    number("#tiltInput",56)
    page.select_option("#mode","custom")
    number("#spinInput",-4.5)
    check("p.mode==='custom' && p.spin===-4.5 && p.period===25.4 && p.altitude===20000 && p.tilt===56 && p.orbit===0 && p.diameter===56")
    click(".time")
    page.fill("#day","2")
    page.fill("#setTime","01:15:00")
    click("#applyTime")
    check("p.time===25.25")
    page.press("#scrub","Home")
    check("p.time===24")
    click(".speed")
    number("#speedInput",3.5)
    check("p.speed===3.5")
    click("#reset")
    click("#present")
    check("document.body.classList.contains('presentation')")
    click("#present")
    check("!document.body.classList.contains('presentation')")
    for w,h in [(1920,1080),(1366,768),(1280,720),(1024,768),(768,1024),(390,844),(360,800)]:
        page.set_viewport_size({"width":w,"height":h})
        page.wait_for_timeout(150)
        assert js("document.documentElement.scrollWidth===innerWidth"), (w,h)
        assert js("all('.observer').every(c=>c.scrollWidth<=c.clientWidth+1)"), (w,h)
    page.set_viewport_size({"width":390,"height":844})
    click("#present")
    check("document.body.classList.contains('presentation') && $('cards').getBoundingClientRect().bottom<=innerHeight")
    click("#presets")
    click("[data-scenario='4']")
    check("solution.views.length===4")
    check("$('cards').getBoundingClientRect().bottom<=innerHeight")
    assert not errors, errors
    browser.close()
    print("Offline browser checks passed")
