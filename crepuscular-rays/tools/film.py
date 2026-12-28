"""Record the orbit from the real scene. Requires Chrome, Playwright and FFmpeg."""
from pathlib import Path
from test import chrome,root,checks
from playwright.sync_api import sync_playwright
from time import monotonic
import argparse, subprocess, base64
ap=argparse.ArgumentParser()
ap.add_argument('--preview',action='store_true',help='Test the approach, handoff and live turn first')
ap.add_argument('--demo',action='store_true',help='Export the complete tour with captions for presentations')
args=ap.parse_args()
if args.preview and args.demo: ap.error('Choose either --preview or --demo')
preview=args.preview
width,height=(960,540) if preview else (1920,1080)
rate=12 if preview else 30
out=checks/'approach.mp4' if preview else root/'assets'/'flight.mp4'
if args.demo: out=root/'Sunlight and Shadow - Guided Flight.mp4'
start=29 if preview else 0
end=52 if preview else (54 if args.demo else 32)
with sync_playwright() as pw:
    b,p=chrome(pw)
    if args.demo:
        p.add_script_tag(path=str(root/'tools'/'titles.js'))
    image=base64.b64encode((root/'assets'/'ISS029-E-31270.jpg').read_bytes()).decode()
    p.evaluate("""async ([src,w,h])=>{
      const photo=Object.assign(new Image(),{src});await photo.decode();
      const screen=document.createElement('canvas');
      screen.width=w;screen.height=h;
      const ctx=screen.getContext('2d',{alpha:false});
      window.frame=(t)=>{
        const live=t>=32;
        const opacity=ease((t-1.45)/2.65);
        const cam=live?demoCamera(t):flightCamera(t);
        if(opacity>0){
          const quality=live?1.05:mix(.63,1.05,ease((t-29.5)/1.5));
          sky.draw(cam,w,h,quality,Math.min(0,t-31)+Math.max(t-32,0),0);
          ctx.drawImage(sky.canvas,0,0);
        }
        if(opacity<1){
          const z=1+.141*ease(t/5);
          const iw=w*z,ih=iw*photo.height/photo.width;
          ctx.globalAlpha=1-opacity;
          ctx.drawImage(photo,(w-iw)*.28,(h-ih)*.5,iw,ih);
          ctx.globalAlpha=1;
        }
        if(window.titles)titles(ctx,t,w,h);
        return screen.toDataURL('image/jpeg',.97).split(',')[1];
      };
    }""",['data:image/jpeg;base64,'+image,width,height])
    cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',str(rate),'-vcodec','mjpeg','-i','pipe:0',
         '-an','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,hqdn3d=1.2:0.9:2.8:2.0','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
         '-vcodec','libx264','-preset','veryfast','-crf','19','-g',str(rate*2),'-movflags','+faststart',str(out)]
    process=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    clock=monotonic()
    try:
        for index in range(start*rate,end*rate):
            t=index/rate
            jpg=p.evaluate('t=>frame(t)',t)
            data=base64.b64decode(jpg)
            process.stdin.write(data)
            if preview and t in (31,32,43,50):
                (checks/f'preview{int(t)}.jpg').write_bytes(data)
            if index%rate==0: print(int(t),'sec',round(monotonic()-clock,1),'elapsed',flush=True)
    finally:
        process.stdin.close()
        rc=process.wait()
        b.close()
    if rc:raise SystemExit(rc)
    print('Finished',out,out.stat().st_size,flush=True)
