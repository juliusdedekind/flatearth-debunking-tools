const locations = [
  ['New York City, USA',40.7128,-74.006],
  ['London, UK',51.5074,-.1278],
  ['Tokyo, Japan',35.6762,139.6503],
  ['Tromsø, Norway',69.6492,18.9553],
  ['Honolulu, USA',21.3099,-157.8581],
  ['Quito, Ecuador',-.1807,-78.4678],
  ['Nairobi, Kenya',-1.2921,36.8219],
  ['Sydney, Australia',-33.8688,151.2093],
  ['Cape Town, South Africa',-33.9249,18.4241],
  ['Buenos Aires, Argentina',-34.6037,-58.3816],
  ['Ushuaia, Argentina',-54.8019,-68.303],
  ['Equator · Prime meridian',0,0],
  ['North Pole',90,0],
  ['South polar rim',-90,0]
];
const assumptions={height:3000,diameter:32,orbit:0};
const model={...assumptions,lat:locations[0][1],lon:locations[0][2]};
const camera={tracking:true,yaw:60,pitch:20,roll:0,scenic:true,guides:true,inset:true,lighting:false,
              profile:'viewer',lens:1};
const clock={time:6,playing:false,speed:1,direction:1,last:0};
let graphHover=null,renderSky,earth,frameHandle=0;
const all=selector=>Array.from(document.querySelectorAll(selector));
function setText(id,text) {
  if($(id).textContent!==text)$(id).textContent=text;
}
function icon(button,name) {
  button.querySelector('use').setAttribute('href','#i-'+name);
}
function trackFill(input) {
  input.style.setProperty('--pct',100*(Number(input.value)-Number(input.min))/(Number(input.max)-Number(input.min))+'%');
}
function setRange(id,value) {
  const input=$(id);
  input.value=value;
  trackFill(input);
}
function coordinates(lat,lon) {
  return fixed(Math.abs(lat),4)+'° '+(lat<0?'S':'N')+'  ·  '+fixed(Math.abs(lon),4)+'° '+(lon<0?'W':'E');
}
function placeIndex() {
  return locations.findIndex(([,lat,lon])=>model.lat===lat && model.lon===lon);
}
function chooseLocation(lat,lon) {
  const greenwich=clock.time-model.lon/15;
  if(lon!==model.lon) clock.time=localHour(greenwich,lon);
  model.lat=lat;model.lon=lon;
  setText('placeName',locations[placeIndex()]?.[0] || 'Custom location');
  setText('coords',coordinates(lat,lon));
  requestDraw();
}
function writeSettings() {
  const {height,diameter,orbit}=model;
  $('altNum').value=height;
  $('diamNum').value=diameter;
  setRange('alt',height);setRange('diam',diameter);setRange('orbit',-orbit);
  updateAssumptions();
}
function updateAssumptions() {
  const {height,diameter,orbit}=model;
  const parallel=orbit===0?'Equator':fixed(Math.abs(orbit),2)+'° '+(orbit>0?'N':'S');
  const radius=Math.round(radiusAt(orbit)).toLocaleString('en-US')+' mi';
  $('orbit').setAttribute('aria-valuetext',parallel+', radius '+radius);
  setText('radius',parallel+' · '+radius);
  setText('summary','Altitude '+height.toLocaleString('en-US')+' mi  ·  Diameter '+diameter+' mi  ·  Orbit '+parallel);
  for(const btn of all('[data-lat]'))btn.classList.toggle('active',Number(btn.dataset.lat)===orbit);
  requestDraw();
}
function updateReadings(data) {
  const az=data.azimuth,el=data.elevation;
  setText('angle',formatAngle(data.angle));
  setText('minutes',fixed(data.angle*60,data.angle<.01?4:2)+'′');
  setText('elevation',fixed(el,2)+'°');
  setText('azimuth',az===null?'Undefined · zenith':fixed(wrap(Math.round(az*100)/100,360),2)+'° '+compass(az));
  setText('horizontal',miles(data.horizontal));
  setText('distance',miles(data.distance));
  setText('minimum',formatAngle(data.min));setText('maximum',formatAngle(data.max));
  setText('change',(data.change<-.005?'−':'')+fixed(Math.abs(data.change),2)+'%');
  setText('clock',clockText(data.time));
  setRange('time',data.time);
  $('time').setAttribute('aria-valuetext',clockText(data.time));
}
function syncCamera(data) {
  if(camera.tracking) {
    if(data.azimuth!==null)camera.yaw=data.azimuth;
    camera.pitch=data.elevation;
  }
  $('track').setAttribute('aria-checked',String(camera.tracking));
  setRange('roll',camera.roll);
  setText('rollValue',Math.round(camera.roll)+'°');
}
function draw() {
  const data=measure(model,clock.time);
  const light=camera.lighting ? lightingAt(data,model) : null;
  syncCamera(data);
  updateReadings(data);
  if(light)setText('beamValue',fixed(100*light.noonFraction,1)+'%');
  if(renderSky)renderSky(camera,data,model,light);
  if(earth)drawMap(earth,model,data,camera);
  if(camera.inset)drawInset(data);
  drawGraph(model,data,graphHover);
}
function requestDraw() {
  if(!frameHandle)frameHandle=requestAnimationFrame(tick);
}
function tick(now) {
  frameHandle=0;
  if(clock.playing){
    const elapsed=Math.max(0,now-clock.last);
    clock.time=wrap(clock.time+elapsed*.0004*clock.speed*clock.direction,24);
    clock.last=now;
  }
  draw();
  if(clock.playing)requestDraw();
}
function play(value) {
  clock.playing=value;
  const label=value?'Pause':'Play';
  $('play').title=label;
  $('play').setAttribute('aria-label',label);
  icon($('play'),label.toLowerCase());
  clock.last=performance.now();
  requestDraw();
}
function setTime(t) {
  if(clock.playing)play(false);
  clock.time=clamp(t,0,24);
  requestDraw();
}
function setDirection(value) {
  clock.direction=value;
  $('reverse').setAttribute('aria-pressed',String(value<0));
  $('play').dataset.direction=value<0?'reverse':'forward';
}
function setTracking(on) {
  camera.tracking=on;
  requestDraw();
}
function changeView(yaw,pitch,roll=camera.roll) {
  Object.assign(camera,{yaw:wrap(yaw,360),pitch:clamp(pitch,-90,90),roll});
  setTracking(false);
}

function lensLabel(value) {
  const {profile}=camera;
  const {base}=opticsPresets[profile];
  if(profile==='viewer')return value+'×';
  if(!base)return value+' mm';
  return +(value/base).toFixed(1)+'× · '+value+' mm eq.';
}
function setLens(value) {
  const {profile}=camera;
  const {stops}=opticsPresets[profile];
  camera.lens=clamp(value,stops[0],stops.at(-1));
  const lens=camera.lens,label=lensLabel(lens),select=$('zoomPreset');
  if(select.options.length>stops.length)select.remove(stops.length);
  if(!stops.includes(lens))select.add(new Option(label,lens));
  select.value=lens;
  if(document.activeElement!==$('lensInput'))$('lensInput').value=lens;
  $('zoomOut').disabled=lens<=stops[0];
  $('zoomIn').disabled=lens>=stops.at(-1);
  setRange('zoomSlider',lensPosition(profile,lens));
  $('zoomSlider').setAttribute('aria-valuetext',label);
  requestDraw();
}
function selectCamera(profile) {
  const {stops,initial,base,sensor}=opticsPresets[profile];
  camera.profile=profile;
  $('sky').classList.toggle('framed',profile!=='viewer');
  $('cameraPreset').value=profile;
  $('zoomPreset').replaceChildren(...stops.map(v=>new Option(lensLabel(v),v)));
  $('lensInput').min=stops[0];$('lensInput').max=stops.at(-1);
  setText('lensUnits',base?'Equivalent lens (mm)':sensor?'Focal length (mm)':'Zoom (×)');
  $('zoomPreset').title=base?'Zoom and 35 mm equivalent focal length':sensor?'Lens focal length':'Magnification relative to the original view';
  setLens(initial);
}
function updateOptics(optics) {
  const {sensor,base}=opticsPresets[camera.profile];
  const angle=a=>Number(a.toFixed(a>=10?1:a>=1?2:3))+'°';
  setText('fovValue',angle(optics.horizontal)+' × '+angle(optics.vertical));
  const format=sensor?sensor.join(' × ')+' mm':base?'4:3 frame':'Full viewer';
  setText('frameInfo',format+' · '+Math.round(optics.f).toLocaleString('en-US')+' px focal length');
}
for(const [value,preset] of Object.entries(opticsPresets)){
  $('cameraPreset').add(new Option(preset.name,value));
}
$('cameraPreset').onchange=e=>selectCamera(e.target.value);
$('zoomPreset').onchange=e=>setLens(Number(e.target.value));
$('zoomSlider').oninput=e=>setLens(lensAt(camera.profile,e.target.valueAsNumber));
$('zoomOut').onclick=()=>setLens(nextLens(camera.profile,camera.lens,-1));
$('zoomIn').onclick=()=>setLens(nextLens(camera.profile,camera.lens,1));
$('lensInput').oninput=e=>{
  const input=e.target;
  if(input.value && input.validity.valid)setLens(input.valueAsNumber);
};
$('lensInput').onblur=e=>{
  if(Number.isFinite(e.target.valueAsNumber))setLens(e.target.valueAsNumber);
  e.target.value=camera.lens;
};
$('lensInput').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('resetOptics').onclick=()=>{selectCamera('viewer');cameraMenu(false)};
selectCamera('viewer');

function setSettings(open) {
  $('model').hidden=!open;
  $('settings').setAttribute('aria-expanded',String(open));
  if(open && window.scrollY>0)$('model').scrollIntoView({block:'nearest'});
}
$('settings').onclick=()=>setSettings($('model').hidden);
$('hideModel').onclick=()=>setSettings(false);
$('defaults').onclick=()=>{
  Object.assign(model,assumptions);
  writeSettings();
};
for(const [id,name] of [['alt','height'],['diam','diameter']]) {
  const input=$(id+'Num'),range=$(id);
  range.oninput=()=>{
    input.value=model[name]=range.valueAsNumber;
    trackFill(range);updateAssumptions();
  };
  input.oninput=()=>{
    if(input.value===''||!input.validity.valid)return;
    model[name]=input.valueAsNumber;
    setRange(id,model[name]);updateAssumptions();
  };
  input.onblur=()=>{
    const value=input.valueAsNumber;
    if(Number.isFinite(value))model[name]=clamp(value,Number(input.min),Number(input.max));
    input.value=model[name];setRange(id,model[name]);updateAssumptions();
  };
  input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
}
$('orbit').oninput=()=>{
  model.orbit=-$('orbit').valueAsNumber;
  trackFill($('orbit'));updateAssumptions();
};
for(const btn of all('[data-lat]'))btn.onclick=()=>{
  model.orbit=Number(btn.dataset.lat);
  setRange('orbit',-model.orbit);updateAssumptions();
};

$('play').onclick=()=>play(!clock.playing);
$('reverse').onclick=()=>{setDirection(-clock.direction);if(!clock.playing)play(true)};
$('reset').onclick=()=>{
  setTime(6);setDirection(1);
  clock.speed=1;$('speed').value='1';
  camera.roll=0;setTracking(true);
};
$('speed').onchange=()=>{clock.speed=Number($('speed').value)};
$('time').oninput=()=>setTime($('time').valueAsNumber);
for(const btn of all('[data-time]'))btn.onclick=()=>setTime(Number(btn.dataset.time));
document.addEventListener('visibilitychange',()=>{clock.last=performance.now()});
$('track').onclick=()=>setTracking(!camera.tracking);
$('lighting').onclick=()=>{
  camera.lighting=!camera.lighting;
  $('lighting').setAttribute('aria-checked',String(camera.lighting));
  $('lightMeter').hidden=!camera.lighting;
  setText('lightingNote',camera.lighting ? 'Inverse-square lighting · Illustrative sky and water' :
    'Straight light paths · No atmospheric effects');
  requestDraw();
};
$('find').onclick=()=>setTracking(true);
function cameraMenu(open) {
  $('cameraMenu').hidden=!open;
  $('cameraBtn').setAttribute('aria-expanded',String(open));
}
$('cameraBtn').onclick=()=>cameraMenu($('cameraMenu').hidden);
$('closeCamera').onclick=()=>cameraMenu(false);
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#cameraMenu,#cameraBtn'))cameraMenu(false);
});
$('level').onclick=()=>{changeView(camera.yaw,0,0);cameraMenu(false)};
$('roll').oninput=()=>{camera.roll=$('roll').valueAsNumber;requestDraw()};
for(const [id,name] of [['showDisk','inset'],['scenic','scenic'],['guides','guides']]){
  $(id).onchange=()=>{camera[name]=$(id).checked;requestDraw()};
}

function expand(card) {
  const btn=card.querySelector('[data-expand]');
  const open=card.classList.toggle('expanded');
  document.body.classList.toggle('expanded',open);
  icon(btn,open?'shrink':'expand');
  btn.title=(open?'Restore ':'Expand ')+(card.id==='viewCard'?'observer view':'overhead map');
  btn.setAttribute('aria-label',btn.title);
  for(const other of all('header,main>section,.workspace>.card'))if(other!==card)other.inert=open;
  cameraMenu(false);btn.focus({preventScroll:true});requestDraw();
}
for(const btn of all('[data-expand]'))btn.onclick=()=>expand($(btn.dataset.expand));
function openDialog(id) {
  play(false);$(id).showModal();
}
$('help').onclick=()=>{
  const {min,max}=extrema(model);
  const drop=(1-min/max)*100;
  setText('finding',model.lat===90?
    'At the North Pole, the model predicts a constant angular diameter of '+formatAngle(max)+' because the Sun travels around the observer at a constant distance.':
    'At this location the model predicts '+formatAngle(max)+' at noon and '+formatAngle(min)+' at midnight. The midnight disk is '+(drop<.01?'less than 0.01':fixed(drop,2))+'% smaller in diameter.');
  openDialog('info');
};
$('presets').add(new Option('Custom location','-1'));
locations.forEach(([name],i)=>$('presets').add(new Option(name,i)));
$('pickPlace').onclick=()=>{
  $('presets').value=placeIndex();
  $('lat').value=model.lat;$('lon').value=model.lon;
  openDialog('locationDialog');
};
$('presets').onchange=()=>{
  const place=locations[Number($('presets').value)];
  if(place){$('lat').value=place[1];$('lon').value=place[2]}
};
for(const id of ['lat','lon'])$(id).oninput=()=>{$('presets').value='-1'};
$('placeForm').onsubmit=e=>{
  e.preventDefault();chooseLocation($('lat').valueAsNumber,$('lon').valueAsNumber);
  $('locationDialog').close();
};
for(const btn of all('[data-dismiss]'))btn.onclick=()=>btn.closest('dialog').close();
for(const dialog of all('dialog'))dialog.onclick=e=>{
  const b=dialog.getBoundingClientRect();
  if(e.target===dialog&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))dialog.close();
};

function bindDrag(id,begin,move,end=()=>{}) {
  const canvas=$(id);
  let pointer;
  canvas.addEventListener('pointerdown',e=>{
    if(pointer!=null||e.button!==0)return;
    if(begin(e)===false)return;
    pointer=e.pointerId;canvas.setPointerCapture(pointer);
  });
  canvas.addEventListener('pointermove',e=>{
    if(pointer===e.pointerId)move(e);
  });
  function release(e) {
    if(e.pointerId!==pointer)return;
    pointer=null;end(e);
  }
  canvas.addEventListener('lostpointercapture',release);
  canvas.addEventListener('pointerup',release);
  canvas.addEventListener('pointercancel',release);
}
let start;
bindDrag('hud',e=>{
  start={x:e.clientX,y:e.clientY,...camera};
},e=>{
  const f=cameraOptics(camera,$('hud').clientWidth,$('hud').clientHeight).f;
  const dx=e.clientX-start.x,dy=e.clientY-start.y;
  const c=Math.cos(start.roll*RAD),s=Math.sin(start.roll*RAD);
  if(e.shiftKey){
    camera.roll=wrap(start.roll+dx/2+180,360)-180;requestDraw();
  }else changeView(start.yaw-(dx*c+dy*s)/f/RAD,start.pitch+(dy*c-dx*s)/f/RAD);
});
function dragLocation(e,first=false) {
  const rect=$('map').getBoundingClientRect();
  const {x,y,r}=mapBounds(rect.width,rect.height);
  let u=e.clientX-rect.left-x,v=e.clientY-rect.top-y;
  const distance=Math.hypot(u,v);
  if(first && distance>r+8)return false;
  if(first){
    const p=project(model.lat,model.lon);
    if(Math.hypot(p.x*r/RIM-u,p.y*r/RIM-v)<10)return;
  }
  if(distance<1.5)u=v=0;
  const point=unproject(u*RIM/r,v*RIM/r,model.lon);
  chooseLocation(+point.lat.toFixed(5),+point.lon.toFixed(5));
}
bindDrag('map',e=>dragLocation(e,true),e=>dragLocation(e));
function graphTime(e) {
  const rect=$('graph').getBoundingClientRect();
  const b=chartBounds(rect.width,rect.height);
  return clamp((e.clientX-rect.left-b.x)*24/b.width,0,24);
}
let scrubbing=false;
bindDrag('graph',e=>{
  scrubbing=true;graphHover=null;setTime(graphTime(e));
},e=>setTime(graphTime(e)),()=>{scrubbing=false});
$('graph').addEventListener('pointermove',e=>{
  if(scrubbing||e.pointerType==='touch')return;
  graphHover=graphTime(e);
  drawGraph(model,measure(model,clock.time),graphHover);
});
$('graph').onpointerleave=()=>{graphHover=null;requestDraw()};
window.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return;
  if(e.key==='Escape'){
    const open=document.querySelector('.card.expanded');
    if(!$('cameraMenu').hidden)cameraMenu(false);
    else if(open)expand(open);
    else setSettings(false);
    return;
  }
  if(e.altKey || e.ctrlKey || e.metaKey || e.target.matches('select,input,button'))return;
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)play(!clock.playing);return}
  if(e.key.toLowerCase()==='t'){setTracking(!camera.tracking);return}
  if(['+','=','-'].includes(e.key)){
    e.preventDefault();setLens(nextLens(camera.profile,camera.lens,e.key==='-'?-1:1));return;
  }
  if(e.target.id==='hud' && ['q','e'].includes(e.key.toLowerCase())) {
    camera.roll=wrap(camera.roll+180+(e.key.toLowerCase()==='q'?-2:2),360)-180;requestDraw();return;
  }
  if(!e.key.startsWith('Arrow'))return;
  const x=(e.key==='ArrowRight')-(e.key==='ArrowLeft');
  const y=(e.key==='ArrowUp')-(e.key==='ArrowDown');
  const k=e.shiftKey?5:1;
  if(e.target.id==='graph')setTime(clock.time+(x+y)*k/12);
  else if(e.target.id==='map')chooseLocation(clamp(model.lat+y*k,-90,90),wrap(model.lon+x*k+180,360)-180);
  else if(e.target.id==='hud'){
    const frame=cameraOptics(camera,$('hud').clientWidth,$('hud').clientHeight);
    const angle=k*frame.vertical/32;
    changeView(camera.yaw+x*angle,camera.pitch+y*angle);
  }
  else return;
  e.preventDefault();
});
const observer=new ResizeObserver(()=>requestDraw());
for(const id of ['map','graph','hud','disk'])observer.observe($(id));
window.addEventListener('resize',requestDraw);
document.fonts.ready.then(()=>{graphKey='';requestDraw()});
chooseLocation(model.lat,model.lon);
writeSettings();
// Initialize independently so a slow graphics context cannot hold back the map.
$('earthTexture').decode().then(()=>{
  earth=globeTexture($('earthTexture'));
  drawMap(earth,model,measure(model,clock.time),camera);
});
$('oceanTexture').decode().then(()=>{
  renderSky=skyRenderer($('scene'),$('oceanTexture'),requestDraw);
  draw();
});
