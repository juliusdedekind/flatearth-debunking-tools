"""Run the complete unassisted experience using a desktop browser."""
from test import root,checks,sync_playwright
import sys
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=sys.argv[1] if len(sys.argv)>1 else 'msedge',args=['--enable-gpu'])
    page=browser.new_page(viewport={'width':1366,'height':768})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
    filename=sys.argv[2] if len(sys.argv)>2 else 'index.html'
    if filename=='Sunlight and Shadow.html':page.context.set_offline(True)
    page.goto((root/filename).as_uri())
    page.evaluate("""() => {
    window.result={motion:[],phases:[],dur:performance.now(),fps:0};
    let last=-1, frameCount=0,start=0;
    function stats(now){
       if (clipIndex!==last) {last=clipIndex; result.phases.push(clipIndex)}
       if (seconds>32 && seconds<50) {
         if(!start)start=now;
         frameCount++;
         result.fps=1000*frameCount/(now-start);
       }
       if(state==='live'){result.dur=now-result.dur;return}
       requestAnimationFrame(stats)
    }
    requestAnimationFrame(stats)
    }""")
    page.locator('#start').click()
    page.wait_for_function("state==='live'",timeout=86000)
    page.wait_for_timeout(500)
    print(page.evaluate("() => [result,view,focus,fallbackFilm,sky.gl.getError(),film.getVideoPlaybackQuality().droppedVideoFrames]"))
    print('errors:',errors)
    assert not errors
    assert page.evaluate("focus==='anti'&&Math.abs(Math.abs(view.yaw)-180)<0.1&&result.phases.length===7")
    page.screenshot(path=str(checks/'playback-end.jpg'),quality=94)
    browser.close()
