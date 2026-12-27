"""Offline end-to-end checks. With --hope also decode the separately held MP4."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, sys, time

root = Path(__file__).resolve().parents[1]
out = root / '.test-output'
out.mkdir(exist_ok=True)
fixtures = root / 'tests' / 'fixtures'
errors = []

def start(browser, width=1360, height=920, touch=False):
    p = browser.new_page(viewport=dict(width=width,height=height),offline=True,
                         reduced_motion='reduce',has_touch=touch)
    p.set_default_timeout(30000)
    p.on('pageerror', lambda e: errors.append(e.stack))
    p.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    p.goto((root/'Ship_Horizon_Lab.html').as_uri())
    p.wait_for_selector('#marks')
    assert not p.is_visible('#graphics'),p.inner_text('#graphics')
    return p

def check(p):
    def click(selector):
        p.locator(selector).first.click()
    def change(selector,value,event='change'):
        p.locator(selector).evaluate('(e,a)=>{e.value=a[0];e.dispatchEvent(new Event(a[1]))}',[str(value),event])
    def shot(name):
        print(name,flush=True)
        p.screenshot(path=out/(name+'.jpg'),quality=92,full_page=True)
    def wait(text):
        p.wait_for_function('s=>document.body.innerText.includes(s)',arg=text)
    def save():
        with p.expect_download() as result:
            click('#save')
        dest=out/'run.json'
        result.value.save_as(dest)
        return json.loads(dest.read_text(encoding='utf8'))
    def performance(name):
        print(name,p.evaluate("""async()=>{
           const c=document.querySelector('#scene'), t=document.querySelector('#seek')
           const samples=[]
           for(let i=0;i<7;i++){
             const begin=performance.now()
             t.value=1900+i
             t.dispatchEvent(new Event('input'))
             await new Promise(requestAnimationFrame)
             c.getContext('webgl2').readPixels(1,1,1,1,6408,5121,new Uint8Array(4))
             samples.push(performance.now()-begin)
           }
           return [c.width,c.height,samples.slice(2).reduce((a,b)=>a+b,0)/5]
        }"""),flush=True)
    print('GPU',p.evaluate("""()=>{
      let gl=document.querySelector('#scene').getContext('webgl2')
      const info=gl.getExtension('WEBGL_debug_renderer_info')
      return info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
    }"""))
    shot('near')
    click('[data-tab="1"]')
    click('#same')
    click('[data-tab="0"]')
    click('#jump')
    assert p.inner_text('#clock')=='T+00:31:40.000'
    for i in range(3):
        assert '17.545' in p.inner_text('#read'+str(i))
        assert p.inner_text('#stamp'+str(i))==p.inner_text('#clock')
        assert '20.000' in p.inner_text('#dist'+str(i))
    click('#maxZoom')
    click('#aim')
    shot('grazing')
    click('#plane')
    assert '0.000 m' in p.inner_text('#read1')
    click('#bent')
    click('#sphere')
    shot('refracted')
    click('#straight')
    change('#height',20)
    assert '1.279' in p.inner_text('#read1')
    change('#height',2)
    record=save()
    assert record['scenario']['cameras'][0]['f']==247
    assert abs(record['scenario']['cameras'][1]['pitch']+.00079236655)<1e-9
    click('#restart')
    assert p.inner_text('#clock').endswith('00:00:00.000')
    p.set_input_files('#config',out/'run.json')
    wait('17.545')
    click('#next');click('#back')
    assert p.inner_text('#stamp1')=='T+00:31:40.000'
    change('#seek',740.5,'input')
    assert p.inner_text('#stamp0')=='T+00:12:20.500'
    click('#play')
    p.wait_for_timeout(350)
    click('#play')
    assert float(p.input_value('#seek'))>740.5
    click('#jump')
    performance('three')
    click('#reset')
    click('#fit')
    shot('group')
    click('#reset')
    click('[data-mode="solo"]')
    performance('single daylight at 1km')
    click('[data-tab="1"]');click('#broad')
    change('#in-range',20000)
    click('#maxZoom');click('#level')
    click('[data-tab="4"]');click('#clear')
    click('[data-tab="0"]')
    performance('single')
    click('#restart')
    shot('clear')
    # Locate the uppermost vessel pixel against clear sky at the expected
    # bridge/mast station. Read the actual drawing buffer, not a DOM label.
    for surface,model in [('#sphere','#straight'),('#sphere','#bent'),('#plane','#straight'),('#plane','#bent')]:
        click(surface)
        click(model)
        rec=save()
        idx=rec['scenario']['model']
        mark=rec['results'][idx]['landmarks'][0][-1]
        pitch=rec['scenario']['cameras'][4]['pitch']
        angle=mark['images'][0]['angle']
        result=p.evaluate("""([el,az,pitch])=>{
          const c=document.getElementById('scene'),gl=c.getContext('webgl2'),w=c.width,h=c.height
          const focal=w*1365/(Math.hypot(36,24)*.8)
          const x=Math.round(w/2+Math.tan(az)*focal)
          const y=h/2-Math.tan(el-pitch)*focal/Math.cos(az)
          const pixels=new Uint8Array(5*h*4)
          gl.readPixels(x-2,0,5,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
          let actual=-1
          for(let i=0;i<h;i++){
            if(pixels.slice(20*(h-i-1),20*(h-i)).some((v,j)=>j%4===2&&v<202)){actual=i;break}
          }
          return {actual,y,x,w,h}
        }""",[angle,mark['az'],pitch])
        print('pixel',result,flush=True)
        assert abs(result['actual']-result['y'])<2.5, result
    click('#sphere')
    click('[data-tab="3"]')
    click('[data-air="3"]');shot('inversion')
    click('[data-air="2"]');shot('inferior')
    click('[data-air="0"]')
    click('[data-tab="2"]')
    p.select_option('#profile','1')
    click('#maxZoom')
    assert '3000 mm' in p.inner_text('#lens')
    shot('long-lens')
    p.select_option('#ship1','4')
    click('#straight')
    change('#height',20)
    click('#aim')
    shot('sail')
    click('#reset')
    click('[data-mode="media"]')
    p.set_input_files('#picker',fixtures/'frame.png')
    wait('320 × 180')
    change('#align-x',26)
    click('#lock')
    assert p.is_disabled('#align-x') and p.is_disabled('#zoom')
    click('#bent')
    assert p.input_value('#align-x')=='26'
    p.select_option('#view','Split')
    change('#divider',33,'input')
    assert '33%' in p.locator('#sim').evaluate('e=>e.style.clipPath')
    p.select_option('#view','Side by side')
    shot('still')
    p.select_option('#view','Overlay')
    change('#opacity',40,'input')
    assert p.locator('#sim').evaluate('e=>e.style.opacity')=='0.4'
    click('#forget')
    p.set_input_files('#picker',dict(name='bad.png',mimeType='image/png',buffer=b'not an image'))
    wait('Could not decode')
    p.set_input_files('#picker',fixtures/'clock.webm')
    p.wait_for_selector('#scrub')
    change('#align-fps',10)
    change('#scrub',1.2,'input')
    wait('00:00:01.200')
    p.wait_for_timeout(350)
    click('#earlier')
    wait('00:00:01.100')
    p.wait_for_timeout(350)
    print('clip',p.inner_text('#clipTime'),flush=True)
    click('#addShot')
    click('#lock')
    record=save()
    assert abs(record['media']['t']-1.1)<.01 and record['media']['pts']
    click('#reset')
    p.set_input_files('#config',out/'run.json')
    wait('Relink clock.webm')
    p.set_input_files('#picker',fixtures/'clock.webm')
    wait('00:00:01.100')
    click('#hope')
    wait('16:42.001')
    print('Hope',p.inner_text('#comparison'),flush=True)
    if '--hope' in sys.argv:
        video=next((root/'observations').glob('*.mp4'))
        p.set_input_files('#picker',video)
        wait('1280 × 720')
        wait('PTS')
        print('Hope clip',p.inner_text('#clipTime'),flush=True)
        assert '16:42.001' in p.inner_text('#clipTime')
        shot('local-hope')
    click('#reset')
    click('[data-tab="1"]')
    change('#in-spacing',0.5)
    assert p.is_visible('#collision') and p.is_disabled('#play')
    click('#reset')
    p.locator('.finder').first.focus()
    p.keyboard.press('ArrowUp')
    assert p.locator('.finder').first.evaluate("e=>e.matches(':focus-visible')")
    assert not p.is_visible('#graphics')
    assert not errors,errors

with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--enable-unsafe-swiftshader'],channel='chrome' if '--chrome' in sys.argv else None)
    print(browser.version)
    check(start(browser))
    p=start(browser,390,844,True)
    p.tap('#jump')
    assert '17.545' in p.inner_text('#read0')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.screenshot(path=out/'narrow.jpg',full_page=True)
    p.tap('#group')
    p.tap('[data-tab="3"]')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    browser.close()
    assert not errors,errors
    print('Offline checks passed')
