"""Run after npm test with Python Playwright and Chromium installed."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import time

root = Path(__file__).resolve().parents[1]
out = root / '.test-output'
out.mkdir(exist_ok=True)
errors = []

def check(page):
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.goto((root / 'index.html').as_uri())
    page.wait_for_selector('#loading', state='hidden')
    page.wait_for_function("!document.querySelector('#launch').disabled")
    def press(css):
        page.locator(css).first.click()
    def snapshot(name):
        page.wait_for_timeout(330)
        page.screenshot(path=str(out/(name+'.jpg')),quality=90)
    def seek(t,idx=0):
        page.locator('.timeline').nth(idx).evaluate("""(el,t)=>{
          el.value=t==='end'?el.max:t;el.dispatchEvent(new Event('input',{bubbles:true}))
        }""",t)
        page.wait_for_timeout(360)
    def await_text(selector,txt):
        page.wait_for_function('(a)=>[...document.querySelectorAll(a[0])].some(el=>el.innerText.includes(a[1]) && el.offsetHeight)',arg=[selector,txt],timeout=14000)
    def profile(label):
        data=page.evaluate("""async()=>{let data=[];
          for(let i=0;i<6;i++)data.push(await new Promise(requestAnimationFrame))
          return [Math.round((data[5]-data[0])/5), Math.round(performance.memory?.usedJSHeapSize/1048576)]
        }""")
        print(label, data, 'ms/frame, MiB JS heap',flush=True)
    snapshot('desktop')
    profile('Desktop high')
    press('#sound')
    # High enables heat shimmer. Trace the left edge of the white booster
    # against blue sky, then the dark nozzle rim against the bright plume.
    press('#launch')
    def edge(t,engine=False):
        seek(t)
        return page.locator('#screen').evaluate("""(screen,engine)=>new Promise(resolve=>{
          requestAnimationFrame(()=>{
            const crop=document.createElement('canvas'),w=screen.width,h=screen.height
            const [left,top,width,height]=engine ? [.78,.46,.12,.05] : [.48,.48,.04,.06]
            crop.width=w*width
            crop.height=h*height
            const ctx=crop.getContext('2d')
            ctx.drawImage(screen,-Math.floor(w*left),-Math.floor(h*top))
            const pixels=ctx.getImageData(0,0,crop.width,crop.height).data
            const rows=[]
            for(let y=0;y<crop.height;y++){
              let x=0
              for(;x<crop.width;x++){
                const red=pixels[4*(y*crop.width+x)]
                if(engine ? red<150 : red>100)break
              }
              rows.push(x>0 && x<crop.width ? x : null)
            }
            resolve(rows)
          })
        })""",engine)
    body=edge(10)
    # Allow two pixels for perspective and antialiasing on the vertical tank.
    assert None not in body and max(body)-min(body)<=2,body
    page.select_option('.camera select','Engine')
    rim1,rim2=edge(9,True),edge(12,True)
    # The mounted camera and bell stay fixed as the plume changes.
    assert None not in rim1+rim2 and max(abs(a-b) for a,b in zip(rim1,rim2))<=1,(rim1,rim2)
    press('#back')
    press('#guide')
    await_text('dialog','Flat Earth')
    page.keyboard.press('Escape')
    press('#tune')
    press('#restore')
    press('#done')
    press('#settings')
    page.select_option('#quality','0')
    press('[data-pref=learn]')
    press('#done')
    press('#launch')
    press('[data-action=play]')
    press('.transport [data-action=restart]')
    page.select_option('.rate','100')
    page.locator('.result').wait_for(state='visible',timeout=35000)
    await_text('.result','Rocket stuck')
    print('Fast playback OK',flush=True)
    press('[data-action=inspect]')
    press('[data-action=impact]')
    assert page.locator('.rate').input_value()=='0.25'
    seek(148)
    snapshot('embedded')
    press('#details')
    await_text('#hud','Penetration')
    press('#hud button')
    press('#back')
    for kind in ['curved','globe']:
        press('[data-kind=curved]' if kind=='curved' else '[data-model=globe]')
        press('#launch')
        if kind=='curved':
            seek(176.7)
            snapshot('flash')
        else:
            page.select_option('.camera select','Side')
            seek(90)
            snapshot('globe-sky-24km')
            # At 24 km the sky above the limb should brighten smoothly without
            # a horizontal seam from the bottom of the launchpad panorama.
            blue=page.locator('#screen').evaluate("""screen=>new Promise(resolve=>{
              requestAnimationFrame(()=>{
                const strip=document.createElement('canvas')
                strip.width=1;strip.height=32
                const ctx=strip.getContext('2d')
                ctx.drawImage(screen,screen.width*.75,screen.height*.10,1,screen.height*.16,0,0,1,32)
                const pixels=ctx.getImageData(0,0,1,32).data
                resolve(Array.from(pixels.filter((_,i)=>i%4===2)))
              })
            })""")
            assert blue[-1]>blue[0]+30 and max(abs(a-b) for a,b in zip(blue,blue[1:]))<35,blue
            # With the Side camera fixed, compare the warm plume just before
            # cutoff with the same region during coast. The path stays orange.
            def exhaust_pixels(t):
                seek(t)
                return page.locator('#screen').evaluate("""screen=>new Promise(resolve=>{
                  requestAnimationFrame(()=>{
                    const crop=document.createElement('canvas')
                    crop.width=160;crop.height=96
                    const ctx=crop.getContext('2d'),w=screen.width,h=screen.height
                    ctx.drawImage(screen,w*.12,h*.56,w*.32,h*.4,0,0,160,96)
                    const pixels=ctx.getImageData(0,0,160,96).data
                    let warm=0
                    for(let i=0;i<pixels.length;i+=4)
                      if(pixels[i]>pixels[i+1]+32 && pixels[i+1]>pixels[i+2]+12)warm++
                    resolve(warm)
                  })
                })""")
            burn,coast,replay=map(exhaust_pixels,[150,152,150])
            assert burn>coast+100 and burn==replay,(burn,coast,replay)
            page.select_option('.camera select','Engine')
            seek(60)
            snapshot('booster-exhaust')
            seek(200)
            snapshot('upper-exhaust')
            page.select_option('.camera select','Cinematic')
            seek(340)
            snapshot('ascent')
        seek('end')
        await_text('.result','Firmament collision' if kind=='curved' else 'Stable orbit')
        snapshot('result-'+kind)
        press('#back')
    for kind in ['curved','straight']:
        if not page.is_checked('#compare'):press('#compare')
        press('[data-kind='+kind+']')
        press('#launch')
        assert page.locator('.pane').count()==2
        seek(15)
        press('#linkTime')
        press('#linkCam')
        seek(79,1)
        assert float(page.locator('.timeline').first.input_value())==15
        page.locator('.camera select').first.select_option('Side')
        assert page.locator('.camera select').last.input_value()=='Cinematic'
        press('#linkTime')
        press('#linkCam')
        assert float(page.locator('.timeline').first.input_value())==79
        assert page.locator('.camera select').last.input_value()=='Side'
        seek(134)
        if kind=='curved':
            snapshot('comparison')
            profile('Split low')
        seek(560,1)
        page.locator('.result').nth(1).wait_for(state='visible')
        assert page.locator('.result:visible').count()==2
        press('[data-action=compare]')
        await_text('#modalBody','Orbital velocity')
        press('#close')
        press('#back')
        print(kind,'comparison OK',flush=True)
    press('[data-model=flat]')
    for w,h in [(810,1080),(390,844)]:
        page.set_viewport_size({'width':w,'height':h})
        snapshot('setup-'+str(w))
        profile('Width '+str(w)+' low')
        assert page.locator('#launch').bounding_box()['y']<h-42
        page.touchscreen.tap(w*.58,140)
        press('#launch')
        seek(125)
        snapshot('flight-'+str(w))
        page.select_option('.camera select','Engine')
        seek(30)
        snapshot('engine-'+str(w))
        press('#back')
    assert not errors,errors
    print('Offline browser checks passed',flush=True)

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(args=['--enable-unsafe-swiftshader','--no-sandbox'])
        page=browser.new_page(viewport={'width':1220,'height':780},offline=True,has_touch=True)
        page.set_default_timeout(15000)
        check(page)
        browser.close()
