'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const {clamp,fmt,signed}=Visuals;
  const track=JSON.parse($('data').textContent);
  const media=JSON.parse($('assets').textContent);
  $('assets').remove();
  function file(key,type){
    const bytes=Uint8Array.fromBase64 ? Uint8Array.fromBase64(media[key])
      : Uint8Array.from(atob(media[key]),c=>c.charCodeAt(0));
    delete media[key];
    return URL.createObjectURL(new Blob([bytes],{type}));
  }
  const shots=[
    {ft:40009,az:115,el:1,lat:30.876776,lon:-81.068507,utc:'14:01:55',url:file('still1','image/png'),
      alt:'At 40,009 ft, the apparent horizon lies below the 0° eye-level mark on the right scale. The crosshair points 1.0° above eye level.'},
    {ft:39969,az:114,el:-3.6,lat:30.800859,lon:-81.070199,utc:'14:02:30',url:file('still2','image/png'),
      alt:'At 39,969 ft, the Dioptra theodolite crosshair lines up with the apparent horizon through haze. The right scale reads −3.6°, a dip of 3.6°.'}
  ];
  const test={ft:40000,az:114,lat:30.800859,lon:-81.070199,el:0};
  const video=$('video'),sky=$('skyView'),globe=$('globeView');
  const captures=[...document.querySelectorAll('#captures button')];
  const ocean=new Image(),earth=new Image();
  let shot=1,sim=false,s=shots[1],geo=Dip.geometry(s.ft),paint;
  let videoState=Dip.reading(track,0),progress=0,zoomMax=400,animation=0;
  const set=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value};
  function icon(id,href,name){
    const b=$(id);
    b.querySelector('use').setAttribute('href','#'+href);
    b.title=name;b.setAttribute('aria-label',name);
  }
  function fill(el){el.style.setProperty('--p',el.value*100/el.max+'%')}
  function drawGlobe(quick=false){
    if(!paint)return;
    const g=Visuals.globe(globe,paint,s,geo,progress,quick);
    if(!g)return;
    zoomMax=g.max;
    $('focusPoint').style.left=g.x+'px';
    $('focusPoint').style.top=g.y+'px';
    const far=progress<.99999;
    const title=far?'Focus on aircraft':'Whole Earth';
    if($('focus').title!==title||!$('focus').hasAttribute('aria-label')){
      icon('focus',far?'plane':'globe',title);
      $('focus').querySelector('span').textContent=title;
      $('focusPoint').title=title;
      $('focusPoint').setAttribute('aria-label',title);
      $('focusPoint').style.cursor=globe.style.cursor=far?'zoom-in':'zoom-out';
    }
    $('less').disabled=progress<=0;
    $('more').disabled=!far;
    const z=g.zoom;
    const scale=z<10?+z.toFixed(1):z<10000?Math.round(z):z<1e6?Math.round(z/1000)+'k':+(z/1e6).toFixed(1)+'M';
    set('zoomText',scale+'×');
  }
  function draw(quick=false){
    drawGlobe(quick);
    const gain=Visuals.inset($('inset'),s,geo,sim,shot===2&&!sim);
    set('gain','Vertical scale ×'+gain);
    if(sim)Visuals.sky(sky,ocean,test,geo);
  }
  // Only Still 2 is a confirmed sighting. A downward tilt by itself says
  // nothing about the sea horizon. The simulation also checks alignment.
  function sighting(){
    if(s.ft<=0||s.el>=0)return null;
    if(sim)return Math.abs(s.el+geo.dip)<.005?-s.el:null;
    return shot===1?-s.el:null;
  }
  function radiusReadout(){
    const distance=Dip.radiusFromDip(s.ft,sighting());
    $('inverse').hidden=distance===null;
    $('radiusPrompt').hidden=distance!==null;
    set('radiusTitle',sim?'Simulated radius':distance?'Radius from '+(-s.el).toFixed(1)+'° dip':'Radius from dip');
    set('radiusKm',distance===null?'':fmt(Math.round(distance))+' km');
    set('radiusPrompt',!s.ft?'Raise altitude above 0 ft':sim?'Aim at the horizon':'Enter a measured dip');
  }
  function calculateRadius(dip,source){
    const radius=Dip.radiusFromDip(s.ft,dip);
    set('angleSource',source);
    $('useAngle').hidden=s.ft<=0||s.el>=0;
    set('useAngle',sighting()===null?'Try camera angle':sim?'Use simulated dip':'Use sighting');
    const invalid=s.ft===0?'At sea level, the horizon dip is zero for every radius. Raise the altitude to estimate a radius.':
      'Enter a dip greater than 0° and less than 90°.';
    if(radius===null){
      set('substitution',invalid);set('radiusResult','');set('radiusComparison','');return;
    }
    const d=Number(dip.toPrecision(8))+'°';
    set('substitution','R = ('+Number(geo.h.toFixed(7))+' km × cos '+d+') / (1 − cos '+d+')');
    const delta=(radius/Dip.R-1)*100;
    const result=radius>=1e8||radius<.01?radius.toExponential(3):fmt(radius<100?+radius.toFixed(2):Math.round(radius));
    set('radiusResult','R ≈ '+result+' km');
    set('radiusComparison',Math.abs(delta)<1e-7?'Matches the model radius of 6,371 km.':
      Math.abs(delta)<.05?'Within 0.05% of the model radius of 6,371 km.':
      fmt(+Math.abs(delta).toFixed(1))+'% '+(delta<0?'below':'above')+' the model radius of 6,371 km.');
  }
  function loadAngle(tryTilt=false){
    const measured=sighting();
    const dip=measured??(tryTilt?-s.el:null);
    $('dipInput').value=dip===null?'':Number(dip.toPrecision(8));
    $('dipInput').disabled=s.ft===0;
    const source=measured!==null?(sim?'Simulated sighting · full precision':'Still 2 · right scale '+signed(s.el)):
      tryTilt?'What if this camera angle were a horizon sighting?':'No confirmed sighting at this position.';
    calculateRadius(dip,source);
  }
  function prepareGuide(){
    const meters=Number((geo.h*1000).toFixed(4)).toLocaleString('en-US',{maximumFractionDigits:4});
    const height=Number(geo.h.toFixed(7));
    const radians=(geo.dip*Dip.rad).toFixed(8);
    set('metersWork',fmt(s.ft)+' ft × 0.3048 m/ft = '+meters+' m');
    set('kmWork',meters+' m ÷ (1,000 m/km) = '+height+' km');
    set('angleWork','δ = arccos(6,371 km / (6,371 km + '+height+' km)) ≈ '+radians+' rad');
    set('degreeWork',radians+' rad × (180° / π rad) ≈ '+geo.dip.toFixed(2)+'°');
    set('elevationWork',s.ft===0?'At sea level, the geometric horizon is at eye level (0°).':
      'A dip of '+geo.dip.toFixed(2)+'° places the horizon below eye level. Elevations below eye level are negative, so Predicted horizon shows '+signed(-geo.dip,2)+'.');
    set('knownHeight',fmt(s.ft)+' ft = '+height+' km');
    set('radiusLesson',sim?'Aim at horizon uses the full geometric angle, so reversing that calculation recovers the model’s radius. Try a slightly different dip to see how the estimate changes.':
      shot===1?'At 39,969 ft, a dip of 3.5° gives about 6,519 km. A dip of 3.7° gives about 5,833 km. Each dip differs from the sighting by one step on the phone’s display.':
      'Enter the dip in positive degrees below level. Trying a camera angle assumes that the crosshair is on the horizon.');
    loadAngle();
  }
  $('dipInput').oninput=()=>calculateRadius($('dipInput').valueAsNumber,sim?'Custom dip · camera unchanged':'Custom dip · original capture unchanged');
  $('useAngle').onclick=()=>loadAngle(true);
  function update(){
    s=sim?test:shot===2?videoState:shots[shot];
    geo=Dip.geometry(s.ft);
    set('alt',fmt(s.ft));set('cam',signed(s.el,sim?2:1));set('pred',signed(-geo.dip,2));
    set('km',geo.h.toFixed(geo.h>0&&geo.h<.1?5:3));set('dip',geo.dip.toFixed(2)+'°');
    set('date',sim?'Drag to tilt':shot===2?s.utc+' UTC · '+s.az+'°':'30 Oct 2024');
    if(sim){
      sky.setAttribute('aria-valuenow',s.el.toFixed(2));
      sky.setAttribute('aria-valuetext',signed(s.el,2));
    }
    radiusReadout();
    draw(!video.paused);
  }
  const notes=[
    '<b>Still 1.</b> The apparent horizon stays below eye level (the astronomical horizon). Compare it with the 0° mark on the right scale. The crosshair points 1.0° above eye level.',
    '<b>Still 2.</b> We measure the dip with Dioptra, a digital theodolite. With the crosshair on the apparent horizon through haze, the right scale reads −3.6°, giving a dip of 3.6° below eye level.',
    '<b>Earlier recording.</b> The right scale measures camera elevation. It gives a horizon sighting only when the crosshair is on the horizon.',
    '<b>Try a climb.</b> Aim at the horizon at 10,000 ft, then climb to 40,000 ft. Watch the horizon move below the crosshair while the camera holds its angle.'
  ];
  function select(next,mode){
    video.pause();sim=mode;shot=next;
    $('flight').setAttribute('aria-pressed',String(!sim));
    $('simulation').setAttribute('aria-pressed',String(sim));
    $('still').hidden=sim||shot===2;
    video.hidden=$('transport').hidden=sim||shot!==2;
    sky.hidden=$('simBar').hidden=$('altControls').hidden=!sim;
    $('captures').hidden=sim;
    $('warning').hidden=true;
    set('viewTitle',sim?'Simulated view':shot===2?'Flight recording':'Window view');
    if(!sim&&shot!==2){
      $('still').src=shots[shot].url;
      $('still').alt=shots[shot].alt;
    }
    for(const [i,btn] of captures.entries())btn.setAttribute('aria-pressed',String(i===shot));
    $('note').innerHTML=notes[sim?3:shot];
    update();
    if(!video.hidden&&video.error)showError();
  }
  $('flight').onclick=()=>{if(sim)select(shot,false)};
  $('simulation').onclick=()=>{if(!sim)select(shot,true)};
  captures.forEach((btn,i)=>{
    if(i<2)btn.querySelector('img').src=shots[i].url;
    btn.onclick=()=>select(i,false);
  });

  // The decoded frame time takes precedence over the playback clock.
  const frameAPI='requestVideoFrameCallback' in video;
  function sync(t){
    const curr=Dip.reading(track,t);
    const changed=curr.el!==videoState.el||curr.az!==videoState.az||curr.utc!==videoState.utc;
    videoState=curr;
    if(!video.hidden&&changed)update();
  }
  function videoTime(t){
    set('time',t.toFixed(1));
    $('seek').value=t;fill($('seek'));
  }
  function onFrame(_,info){
    if(!video.seeking&&!video.ended){
      sync(info.mediaTime);
      videoTime(info.mediaTime);
    }
    video.requestVideoFrameCallback(onFrame);
  }
  if(frameAPI)video.requestVideoFrameCallback(onFrame);
  function clock(){
    if(video.paused||video.ended)return;
    videoTime(video.currentTime);sync(video.currentTime);requestAnimationFrame(clock);
  }
  video.onloadeddata=()=>{
    const tile=document.querySelector('.thumbnail canvas');
    const H=video.videoHeight,W=H*tile.width/tile.height;
    tile.getContext('2d').drawImage(video,(video.videoWidth-W)/2,0,W,H,0,0,tile.width,tile.height);
  };
  video.onplay=()=>{
    icon('playToggle','pause','Pause');
    if(!frameAPI)clock();
  };
  video.onpause=()=>{
    icon('playToggle','play','Play');
    if(!video.hidden)drawGlobe();
  };
  video.onseeked=()=>{
    videoTime(video.currentTime);sync(video.currentTime);
    if(video.paused)icon('playToggle','play',video.currentTime>=track.duration?'Replay':'Play');
  };
  video.onended=()=>{sync(track.duration);videoTime(track.duration);icon('playToggle','play','Replay')};
  function showError(){
    if(video.hidden)return;
    $('warning').hidden=false;
    set('warning','This browser could not play the MP4. Try opening this file in Chrome or Edge.');
  }
  video.onerror=showError;
  $('sound').onclick=()=>{
    video.muted=!video.muted;
    icon('sound',video.muted?'muted':'audio',video.muted?'Unmute':'Mute');
  };
  async function play(){
    if(!video.paused){video.pause();return}
    if(video.ended||video.currentTime>=track.duration)seek(0);
    try{await video.play()}catch(e){if(e.name!=='AbortError')showError()}
  }
  $('playToggle').onclick=video.onclick=play;
  function seek(t){
    t=clamp(t,0,track.duration);
    video.currentTime=t;videoTime(t);sync(t);
  }
  $('seek').oninput=()=>seek(+$('seek').value);
  $('seek').onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();seek(video.currentTime+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?.1:1));
    }
  };
  $('height').oninput=()=>{
    test.ft=+$('height').value;$('ft').value=test.ft;fill($('height'));update();
  };
  $('ft').oninput=()=>{
    if(!Number.isFinite($('ft').valueAsNumber))return;
    test.ft=clamp(Math.round($('ft').valueAsNumber),0,65000);
    $('height').value=test.ft;fill($('height'));update();
  };
  $('ft').onchange=()=>{$('ft').value=test.ft};
  $('ft').onkeydown=e=>{if(e.key==='Enter')$('ft').blur()};
  fill($('height'));
  function tilt(el){test.el=clamp(el,-15,15);update()}
  $('flat').onclick=()=>tilt(0);
  $('aimBtn').onclick=()=>tilt(-geo.dip);
  let start;
  sky.onpointerdown=e=>{
    sky.setPointerCapture(e.pointerId);
    start={y:e.clientY,el:test.el,id:e.pointerId};
  };
  sky.onpointermove=e=>{
    if(start&&start.id===e.pointerId)
      tilt(start.el+Math.atan((start.y-e.clientY)/Visuals.focal(sky.clientWidth))/Dip.rad);
  };
  sky.onlostpointercapture=()=>{start=null};
  sky.onkeydown=e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();tilt(test.el+(e.key==='ArrowDown'?-1:1)*(e.shiftKey?.01:.1));
    }
  };

  // Wheel, pinch, keyboard and presets share a continuous logarithmic scale.
  function zoom(to,animate=false){
    cancelAnimationFrame(animation);
    to=clamp(to,0,1);
    if(!animate||matchMedia('(prefers-reduced-motion: reduce)').matches){
      progress=to;drawGlobe();return;
    }
    const from=progress,t0=performance.now();
    function step(t){
      const u=clamp((t-t0)/560,0,1);
      progress=u===1?to:from+(to-from)*u*u*(3-2*u);
      drawGlobe(u!==1);
      if(u<1)animation=requestAnimationFrame(step);
    }
    animation=requestAnimationFrame(step);
  }
  const zoomBy=(factor,animate=false)=>zoom(progress+Math.log(factor)/Math.log(zoomMax),animate);
  const toggleZoom=()=>zoom(progress>=.99999?0:1,true);
  $('focus').onclick=$('focusPoint').onclick=toggleZoom;
  $('zoomText').onclick=()=>zoom(0,true);
  $('more').onclick=()=>zoomBy(2);
  $('less').onclick=()=>zoomBy(.5);
  $('space').addEventListener('wheel',e=>{
    e.preventDefault();
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?200:1);
    zoomBy(Math.exp(clamp(-delta*(e.ctrlKey?.012:.0035),-.8,.8)));
  },{passive:false});
  globe.ondblclick=toggleZoom;
  globe.onkeydown=e=>{
    if(['+','=','-','_','Home','End'].includes(e.key)){
      e.preventDefault();
      if(e.key==='Home'||e.key==='End')zoom(e.key==='Home'?0:1,true);
      else zoomBy('+='.includes(e.key)?1.5:1/1.5);
    }
  };
  const space=$('space'),touches=new Map();
  function dist(){
    const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y);
  }
  space.onpointerdown=e=>{
    if(e.pointerType==='mouse')return;
    e.target.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  };
  space.onpointermove=e=>{
    if(!touches.has(e.pointerId))return;
    const old=touches.size===2?dist():0;
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(old>1)zoomBy(clamp(dist()/old,.6,1.7));
  };
  space.onlostpointercapture=space.onpointercancel=space.onpointerup=e=>touches.delete(e.pointerId);

  function expand(){
    const active=document.body.classList.toggle('expanded');
    icon('enlarge',active?'shrink':'expand',active?'Restore side by side':'Expand window view');
    for(const node of document.querySelectorAll('header,.geometry,.readouts'))node.inert=active;
    $('enlarge').focus();
  }
  $('enlarge').onclick=expand;
  document.addEventListener('keydown',e=>{
    if($('guide').open)return;
    if(e.key==='Escape'&&document.body.classList.contains('expanded'))expand();
    if(!video.hidden&&e.code==='Space'&&!e.target.closest('button,input')){
      e.preventDefault();play();
    }
  });
  if(!document.fullscreenEnabled)$('full').hidden=true;
  $('full').onclick=async()=>{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  };
  document.onfullscreenchange=()=>icon('full',document.fullscreenElement?'shrink':'expand',document.fullscreenElement?'Exit full screen':'Full screen');
  $('explain').onclick=$('formula').onclick=$('radius').onclick=e=>{
    video.pause();
    prepareGuide();
    $('guide').showModal();
    const anchor=e.currentTarget.id;
    $('guide').scrollTop=anchor==='radius'?$('inverseTitle').offsetTop-76:
      anchor==='formula'?document.querySelector('#guide figure').offsetTop-102:0;
  };
  $('closeHelp').onclick=()=>$('guide').close();
  $('guide').onclick=e=>{
    if(e.target===$('guide')&&e.clientX!==0)$('guide').close();
  };
  select(1,false);
  const observer=new ResizeObserver(()=>draw());
  for(const node of [globe,sky,$('inset')])observer.observe(node);
  document.fonts.ready.then(()=>draw());
  earth.onload=()=>{paint=Visuals.makeEarth(earth);draw()};
  ocean.onload=()=>{if(sim)draw()};
  earth.src=file('earth','image/jpeg');
  ocean.src=file('ocean','image/png');
  video.preload='auto';
  video.src=file('clip','video/mp4');
})();
