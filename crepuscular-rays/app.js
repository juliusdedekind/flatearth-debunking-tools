'use strict';
const $=id=>document.getElementById(id);
const icons={
  play:'<path fill="currentColor" stroke="none" d="M5 3q0-2 2-1l15 9q1.5 1 0 2L7 22q-2 1-2-1z"/>',
  pause:'<path stroke-width="4" d="M7 5v14M17 5v14"/>',
  orbit:'<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="12" ry="6" transform="rotate(-32 12 12)"/><path d="M5 9a8 8 0 0 1 14-2M19 15A8 8 0 0 1 5 17"/>',
  book:'<path d="M12 6c-3-2-6-2.5-10-1v14c4-1.5 7-1 10 1 3-2 6-2.5 10-1V5c-4-1.5-7-1-10 1v14"/>',
  settings:'<circle cx="12" cy="12" r="3.25"/><path d="m10 2-.6 2.1-2.3 1.3-2.2-.5L2.5 9 4 10.6v2.8L2.5 15l2.4 4.1 2.2-.5 2.3 1.3.6 2.1h4l.6-2.1 2.3-1.3 2.2.5 2.4-4.1-1.5-1.6v-2.8L21.5 9l-2.4-4.1-2.2.5-2.3-1.3L14 2Z"/>',
  expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  shrink:'<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  camera:'<rect x="2" y="6" width="20" height="15" rx="3"/><circle cx="12" cy="13" r="4"/><path d="m7 6 1.7-3h6.6L17 6"/>',
  replay:'<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
  target:'<circle cx="12" cy="12" r="7.8"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
  cloud:'<path d="M6 19h12a4.6 4.6 0 0 0 .4-9.2A7 7 0 0 0 5 9a5.1 5.1 0 0 0 1 10Z"/>',
  sun:'<circle cx="12" cy="12" r="4.5"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5m0-15.6-1.5 1.5M5.7 18.3l-1.5 1.5"/>',
  sunset:'<path d="M2 17h20M5 21h14M6 17a6 6 0 1 1 12 0M12 3v4M2 8l3 2m14 0 3-2"/>',
  keys:'<rect x="1" y="5" width="22" height="14" rx="3"/><path d="M5 9h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M5 12h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M8 15.5h8"/>',
  close:'<path d="m6 6 12 12m0-12L6 18"/>',
  forward:'<path d="M5 5v14l10-7zM19 5v14"/>',
  up:'<path d="M12 20V4m-6 6 6-6 6 6"/>',down:'<path d="M12 4v16m-6-6 6 6 6-6"/>'
};
function icon(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>'}
document.querySelectorAll('i[data-icon]').forEach(e=>e.outerHTML=icon(e.dataset.icon));
const film=$('film'),canvas=$('sky'),world=$('world'),modal=$('modal'),config=$('config');
const sections={intro:document.querySelector('.opening'),tour:document.querySelector('.cinema'),live:document.querySelector('.exploration')};
const focusButtons=Array.from(document.querySelectorAll('[data-focus]'));
const captions=[
  [0,'NASA  /  ISS Expedition 29','India from orbit','The setting Sun is to the left. Tall clouds cast long, parallel shadows across the haze.'],
  [4,'3D reconstruction  /  Orbit','Parallel shadows','Sunlight passes through breaks between the cloud towers. The bands of light and shadow run side by side.'],
  [14,'3D reconstruction  /  Descent','Changing perspective','Watch the gaps between the clouds as we descend toward the eastern end of the shadows.'],
  [26,'3D reconstruction  /  Approach','Toward the Sun','In the haze, scattered sunlight makes the illuminated air visible.'],
  [32,'Live 3D  /  Facing the Sun','Crepuscular rays','The same parallel bands now appear to fan out from the Sun.'],
  [37,'Live 3D  /  Turning 180°','Follow the bands','The observer stays in one place as the view turns toward the opposite horizon.'],
  [47,'Live 3D  /  Opposite the Sun','Anticrepuscular rays','Perspective makes the bands appear to meet again on the far side of the sky.']
];
$('marks').innerHTML=[4,14,26,32,37,47].map(t=>'<span style="left:'+t/tourLength*100+'%"></span>').join('');
let state='intro', focus='sun', playing=false, seconds=0, clipIndex=-1, scrubbing=false, resumeSeek=false;
let sky,setup,failed='',ready=false,playToken=0,notificationTimer,hideHint;
let fallbackFilm=!film.canPlayType('video/mp4'), buffering=false;
let quality='auto', scale=1;
const held=new Set();
const resetPoint=()=>groundPoint.slice();
let pos=resetPoint(),target=resetPoint(),arcTurn=0,sideMove=null;
let view={yaw:0,pitch:10.5,fov:45};
let last=performance.now(),lastDraw=0,dirty=true,autoWidth=1280,fpsWindow=[],software=false;
let idleFrames=0;
const clampTime=t=>clamp(t,0,tourLength);
const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function message(s,wait=0){
  clearTimeout(notificationTimer);$('notice').textContent=s;$('notice').hidden=!s;
  if(wait)notificationTimer=setTimeout(()=>message(''),wait);
}
function mode(next){
  if(next==='intro')document.body.classList.remove('clean');
  state=next;document.body.dataset.mode=next;
  for(const [k,v] of Object.entries(sections))v.hidden=next!==k;
  held.clear();arcTurn=0;sideMove=null;
  config.hidden=true;$('settings').setAttribute('aria-expanded','false');
  film.style.opacity=0;
  $('cover').style.opacity='';
  canvas.style.opacity='';
  dirty=true;
  message('');
}
function setupScene(){
  if(!setup)setup=(async()=>{
    try{
      sky=new Sky(canvas);
      const g=sky.gl,ext=g.getExtension('WEBGL_debug_renderer_info');
      software=!!ext&&/swiftshader|llvmpipe|basic render/i.test(g.getParameter(ext.UNMASKED_RENDERER_WEBGL));
      if(software){sky.grid=[184,76,224];autoWidth=608}
      await sky.init(f=>{if(!ready&&state==='live')message('Preparing the clouds · '+Math.round(f*100)+'%')});
      ready=true;dirty=true;
      if(state==='live'||seconds>=movieSeconds)message('');
    }catch(e){
      console.error(e);failed=e.message||'Unable to initialize WebGL 2.';
      if(state!=='intro')message(failed);
    }
  })();
  return setup;
}
function placeLabels(){
  const w=innerWidth,h=innerHeight,iw=Math.max(w,h*1.5),ih=iw/1.5;
  const offset=w/h<.8?.13:.5;
  for(const [el,x,y] of [[$('towers'),.234,.355],[$('shadows'),.568,.49]]){
    const left=(w-iw)*offset+x*iw,top=(h-ih)*.5+y*ih;
    el.style.left=left+'px';el.style.top=top+'px';
    el.hidden=top<135||top>h*.53||left>w-90||left<10;
  }
}
function draw(cam,clock=0,settled=false){
  if(!ready)return;
  const aspect=innerWidth/innerHeight;
  const limit={auto:settled&&!software?1920:autoWidth,high:2100,balanced:1232,low:800}[quality];
  const width=Math.min(Math.round(innerWidth*Math.min(1.5,devicePixelRatio)),limit,Math.round(limit*aspect*.84));
  const height=width/aspect;
  const vfov=2*Math.atan(Math.tan(cam.fov*.5*DEG)*Math.min(1,16/9/aspect))/DEG;
  const step={auto:settled&&!software?.8:(autoWidth<850?1.48:1.05),high:.78,balanced:1.15,low:1.65}[quality];
  sky.draw({...cam,fov:vfov},width,height,step,clock);
}
function tourUI(){
  const t=seconds;
  $('elapsed').textContent=fmt(t);
  if(!scrubbing)$('seek').value=t;
  $('seek').style.setProperty('--pos',(t/tourLength*100)+'%');
  const ci=captions.findLastIndex(c=>t>=c[0]);
  if(ci!==clipIndex){
    clipIndex=ci;
    const [,label,title,caption]=captions[ci];
    $('phase').textContent=label;$('chapter-title').textContent=title;$('caption').textContent=caption;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      document.querySelector('.chapter').animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:540});
  }
}
function playToggle(run){
  playing=run;
  const token=++playToken;
  $('pause').innerHTML=icon(run?'pause':'play');
  $('pause').setAttribute('aria-label',run?'Pause':'Play');
  if(!run||seconds>=movieSeconds||fallbackFilm){film.pause();return}
  film.play().catch(e=>{
    if(token!==playToken||e.name==='AbortError')return;
    if(e.name==='NotSupportedError'){useFallback();return}
    playToggle(false);message('Press play to continue.',2800);
  });
}
function useFallback(){
  fallbackFilm=true;buffering=false;film.style.opacity=0;dirty=true;
  if(state==='tour'){setupScene();message('Playing the flight in live 3D on this browser.',3200)}
}
film.addEventListener('error',useFallback);
film.addEventListener('waiting',()=>buffering=true);
film.addEventListener('playing',()=>{buffering=false;if(!failed)message('')});
film.addEventListener('seeked',()=>{buffering=false;dirty=true});
function seek(time,run=playing){
  seconds=clampTime(time);
  if(!fallbackFilm&&seconds<movieSeconds){
    film.currentTime=seconds;
  }
  if(seconds>=movieSeconds&&!ready)message(failed||'Preparing the live view…');
  else message('');
  dirty=true;playToggle(run);tourUI();
}
function startTour(){
  mode('tour');clipIndex=-1;last=performance.now();
  seek(0,true);
  setupScene();
  if(!fallbackFilm)film.style.opacity=1;
}
function resetPose(which,fromTour=false){
  focus=which;
  target=resetPoint();pos=resetPoint();arcTurn=0;sideMove=null;
  view=fromTour?{yaw:180,pitch:11,fov:50}:{yaw:0,pitch:10.5,fov:45};
  syncFocus();dirty=true;
}
function explore(fromTour=false,side=false){
  playToggle(false);mode('live');
  resetPose(fromTour?'anti':'sun',fromTour);
  if(side)sideView(true);
  if(!ready){$('cover').style.opacity=1;message(failed||'Preparing the clouds…')}
  setupScene().then(()=>{if(state==='live'&&ready){draw(liveCamera(0));$('cover').style.opacity='';message('')}});
  clearTimeout(hideHint);$('hint').style.opacity=1;
  hideHint=setTimeout(()=>$('hint').style.opacity=0,7500);
}
function syncFocus(){
  for(const btn of focusButtons)btn.setAttribute('aria-pressed',String(focus===btn.dataset.focus));
  $('distance-panel').hidden=focus!=='cloud';
  $('focus-title').textContent={cloud:'Cloud towers',sun:'Crepuscular rays',anti:'Anticrepuscular rays'}[focus];
}
function focusOn(which){sideMove=null;focus=which;syncFocus();dirty=true}
const orbitRadius=p=>Math.hypot(p[0]-cloudPoint[0],p[2]-cloudPoint[2]);
function setDistance(km){
  sideMove=null;
  const a=Math.atan2(target[2]-cloudPoint[2],target[0]-cloudPoint[0]);
  const r=clamp(km,1,96);
  target[0]=cloudPoint[0]+Math.cos(a)*r;
  target[2]=cloudPoint[2]+Math.sin(a)*r;
  dirty=true;
}
function sideView(instant=false){
  // Approach the nearer broadside along an arc without crossing the towers.
  const a=Math.atan2(pos[2]-cloudPoint[2],pos[0]-cloudPoint[0]);
  const end=a<0?-Math.PI/2:Math.PI/2;
  arcTurn=0;
  focusOn('cloud');
  if(instant){
    target=[cloudPoint[0],.615,cloudPoint[2]+64];
    pos=target.slice();
    view={yaw:90,pitch:Math.atan2(cloudPoint[1]-pos[1],64)/DEG,fov:47};
  }else{
    sideMove={a,end,r:orbitRadius(pos),h:pos[1],t:0};
  }
}
function rise(dy){sideMove=null;target[1]=clamp(target[1]+dy,.015,58);dirty=true}
function move(dt){
  const f=Number(held.has('w'))-Number(held.has('s'));
  const s=Number(held.has('d'))-Number(held.has('a'));
  const u=Number(held.has('e'))-Number(held.has('q'));
  if(arcTurn||f||s||u)sideMove=null;
  if(sideMove){
    const m=sideMove;
    m.t+=dt/1.65;
    const k=ease(m.t),a=mix(m.a,m.end,k),r=mix(m.r,64,k);
    target=[cloudPoint[0]+r*Math.cos(a),mix(m.h,.615,k),cloudPoint[2]+r*Math.sin(a)];
    if(m.t>=1)sideMove=null;
  }
  const speed=scale*dt*(held.has('shift')?10:2.8)*(1+Math.min(2,target[1]/9));
  if(f||s){
    const a=view.yaw*DEG;
    target[0]+=(-f*Math.cos(a)+s*Math.sin(a))*speed;
    target[2]+=(-f*Math.sin(a)-s*Math.cos(a))*speed;
    if(orbitRadius(target)>96)setDistance(96);
  }
  if(u)rise(u*speed*.65);
  if(arcTurn){
    const angle=arcTurn*(1-Math.exp(-dt*17));
    arcTurn-=angle;
    if(Math.abs(arcTurn)<1e-5)arcTurn=0;
    const x=target[0]-cloudPoint[0],z=target[2]-cloudPoint[2];
    target[0]=cloudPoint[0]+Math.cos(angle)*x-Math.sin(angle)*z;
    target[2]=cloudPoint[2]+Math.sin(angle)*x+Math.cos(angle)*z;
  }
  pos=vMix(pos,target,1-Math.exp(-dt*16));
}
function liveCamera(dt){
  const smoothing=1-Math.exp(-dt*(sideMove?24:5.8));
  let yaw=focus==='sun'?0:180, pitch=focus==='sun'?10.5:11, fov=focus==='sun'?45:50;
  if(focus==='cloud'){
    const [x,y,z]=sub(cloudPoint,pos);
    yaw=Math.atan2(-z,-x)/DEG;
    pitch=clamp(Math.atan2(y,Math.hypot(x,z))/DEG,-89.9,89.9);
    // Keep the lens fixed while pulling back so extra distance reveals more sky.
    fov=clamp(68-Math.hypot(x,y,z)*.61,47,68);
  }
  let delta=(yaw-view.yaw)%360;
  if(delta>180)delta-=360;
  if(delta< -180)delta+=360;
  view.yaw=(view.yaw+delta*smoothing)%360;
  view.pitch=mix(view.pitch,pitch,smoothing);
  view.fov=mix(view.fov,fov,smoothing);
  return fromAngles(pos,view.yaw,view.pitch,view.fov);
}
function readout(){
  if(focus==='cloud'){
    const r=orbitRadius(target);
    $('distance').value=r;
    $('distance-value').textContent=orbitRadius(pos).toFixed(1)+' km';
    $('distance').setAttribute('aria-valuetext',r.toFixed(1)+' kilometers');
  }
  const h=pos[1];
  const bearing=(256+view.yaw+360)%360;
  $('bearing').textContent=Math.round(bearing)%360+'° '+['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(bearing/22.5)%16];
  $('height').textContent=(h<1?Math.round(h*1000)+' m':h.toFixed(2)+' km')+' above ground';
}
function home(){
  playToggle(false);mode('intro');seconds=0;
  if(!fallbackFilm)film.currentTime=0;
}
function renderTour(dt){
  if(!fallbackFilm&&seconds<movieSeconds){
    if(!film.seeking&&!scrubbing)seconds=film.ended?movieSeconds:Math.min(movieSeconds,film.currentTime);
    if(buffering&&film.readyState<2&&!failed)message('Loading the flight…');
    if(ready&&seconds>=30.5&&(dirty||film.style.opacity==='1'))draw(groundCamera());
    film.style.opacity=ready?1-ease((seconds-31.04)/.92):1;
    $('cover').style.opacity=film.readyState<2&&seconds<1?'1':'';
  }else{
    if(!ready)return;
    if(playing)seconds=clampTime(seconds+dt);
    film.style.opacity=0;
    $('cover').style.opacity=fallbackFilm&&seconds<4.1?1-ease((seconds-1.45)/2.65):'';
    if(seconds<movieSeconds)draw(flightCamera(seconds),seconds-31);
    else draw(demoCamera(seconds),seconds-movieSeconds);
  }
  if(playing&&seconds>=tourLength){explore(true);return}
  tourUI();
}
function animate(now){
  requestAnimationFrame(animate);
  const raw=(now-last)/1000;
  last=now;
  if(document.hidden||state==='intro'||modal.open)return;
  if(state==='tour'&&(playing||dirty||scrubbing)){
    renderTour(Math.min(.16,raw));
  }else if(state==='live'&&ready){
    if(!dirty&&now-lastDraw<15)return;
    // One fine still frame after motion settles, then let the GPU sleep.
    const moving=dirty||held.size||arcTurn||sideMove||Math.hypot(...sub(pos,target))>.0001;
    if(!moving&&idleFrames>4)return;
    const dt=clamp(now-lastDraw>300?raw:(now-lastDraw)*.001,.001,.12);
    const prior=[view.yaw,view.pitch,view.fov];
    move(dt);
    const camera=liveCamera(dt);
    const turning=Math.abs(view.yaw-prior[0])+Math.abs(view.pitch-prior[1])+Math.abs(view.fov-prior[2])>.001;
    idleFrames=moving||turning?0:idleFrames+1;
    draw(camera,0,idleFrames===5);
    readout();lastDraw=now;
    if(quality==='auto'&&raw<.4&&raw>0&&idleFrames===0){
      fpsWindow.push(raw);
      if(fpsWindow.length>=28){
        const avg=fpsWindow.reduce((x,y)=>x+y,0)/fpsWindow.length;
        fpsWindow=[];
        if(avg>1/28)autoWidth=Math.max(software?400:768,autoWidth-160);
        if(avg<1/48)autoWidth=Math.min(software?760:1824,autoWidth+96);
      }
    }
  }
  dirty=false;
}
