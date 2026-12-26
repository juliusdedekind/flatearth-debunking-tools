import './style.css'
import {mission,defaults,clamp} from './flight.js'
import {createView,cameras,controls} from './view.js'
import {soundSystem} from './audio.js'
import {decorate,icon,clock,details,metrics,instrument,nameOf,summary,rows,lesson,guideHTML} from './ui.js'

const $=(s,root=document)=>root.querySelector(s), all=(s,root=document)=>[...root.querySelectorAll(s)]
const stage=$('#stage'), modal=$('#modal'),hud=$('#hud')
const prefs={sound:true,engine:55,fx:65,radio:80,learn:false,vectors:false,path:true,quality:2,telemetry:true}
const audio=soundSystem(prefs)
let opts={...defaults},view,panes=[],setup=true,model='flat',path='straight',split=false,linkTime=true,linkCam=true
let dirty=true,last=0,updateAt=0,modalPause=false
const cached=new Map()
function getMission(kind) {
  if(!cached.has(kind))cached.set(kind,mission(kind,opts))
  return cached.get(kind)
}
function html(el,value) {
  if(el._value!==value){
    el.innerHTML=value;el._value=value
    if(value.includes('data-i='))decorate(el)
  }
}
const pressed=(el,x)=>el.setAttribute('aria-pressed',String(x))
function choose() {
  for(const btn of all('[data-model]')) pressed(btn,split||model===btn.dataset.model)
  const globe=model==='globe'&&!split
  for(const btn of all('[data-kind]')){
    btn.hidden=(btn.dataset.kind==='globe')!==globe
    pressed(btn,btn.dataset.kind===(globe?'globe':path))
  }
  $('#compare').checked=split
  $('#flightLabel').textContent=split?'Flat Earth flight path':'Flight path'
  $('#fiction').textContent=split?'Side by side':globe?'Physics':'Fictional'
  $('#launch span').textContent=split?'Launch both':'Launch rocket'
  if(setup&&panes[0])panes[0].m=getMission(globe?'globe':path)
  updateAt=0
}
const previews=all('[data-model]')
for(const btn of previews) {
  const canvas=$('canvas',btn)
  btn.az=0;btn.el=0
  let drag
  canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,az:btn.az,el:btn.el};canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{
    if(!drag)return
    btn.az=drag.az+(drag.x-e.clientX)*.017;btn.el=clamp(drag.el+(e.clientY-drag.y)*.014,-.4,.94)
    dirty=true
  }
  canvas.onpointerup=canvas.onpointercancel=()=>drag=null
  btn.onclick=()=>{model=btn.dataset.model;split=false;choose()}
}
for(const b of all('[data-kind]'))b.onclick=()=>{if(b.dataset.kind!=='globe')path=b.dataset.kind;choose()}
$('#compare').onchange=e=>{split=e.target.checked;choose()}

function related(p,link) {return link?panes:[p]}
function cameraMode(p,mode) {
  for(const q of related(p,linkCam)){
    q.cam={...controls(mode),pos:q.cam.pos,target:q.cam.target}
    q.select.value=mode
  }
}
function syncCamera(p) {
  for(const q of related(p,linkCam))if(q!==p)q.cam={...p.cam,pos:q.cam.pos,target:q.cam.target}
}
function gestures(p){
  const surface=p.surface, touches=new Map()
  let dist=0
  const zoom=f=>{p.cam.zoom=clamp(p.cam.zoom*f,.34,5);syncCamera(p)}
  p.zoom=zoom
  surface.oncontextmenu=e=>e.preventDefault()
  surface.onpointerdown=e=>{
    surface.setPointerCapture(e.pointerId);touches.set(e.pointerId,e);dist=0
  }
  surface.onlostpointercapture=e=>{touches.delete(e.pointerId);dist=0}
  surface.onpointermove=e=>{
    const prev=touches.get(e.pointerId)
    if(!prev)return
    touches.set(e.pointerId,e)
    let x=e.clientX-prev.clientX,y=e.clientY-prev.clientY
    if(touches.size===2){
      const [a,b]=touches.values(),d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
      if(dist)zoom(d/dist)
      dist=d
    }
    if(e.shiftKey||e.buttons===2||touches.size===2) {
      p.cam.panX-=x*.1/p.cam.zoom;p.cam.panY+=y*.1/p.cam.zoom
    } else {p.cam.az-=x*.009;p.cam.el=clamp(p.cam.el+y*.007,-1.5,1.5)}
    syncCamera(p)
  }
  surface.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001))}
  surface.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key))return
    e.preventDefault()
    if(e.key==='ArrowLeft')p.cam.az-=.1
    if(e.key==='ArrowRight')p.cam.az+=.1
    if(e.key==='ArrowDown')p.cam.el-=.1
    if(e.key==='ArrowUp')p.cam.el+=.1
    if(e.key==='+'||e.key==='=')zoom(1.15)
    if(e.key==='-')zoom(1/1.15)
    syncCamera(p)
  }
}
function setTime(p,time,play=p.play){
  p.time=clamp(time,-10,p.m.end);p.play=play&&p.time<p.m.end
  if(p.time<p.m.resultAt){p.dismiss=false;p.result.hidden=true}
  if(p.time<=-10){p.replay=false;p.cam.pos=null}
  p.seeking=true;updateAt=0
}
function changeSpeed(p,v) {p.rate=+v;p.speed.value=v}
function action(p,a) {
  const group=related(p,linkTime)
  if(a==='in'||a==='out')p.zoom(a==='in'?1.18:1/1.18)
  if(a==='reset')cameraMode(p,p.cam.mode)
  if(a==='restart'||a==='play'){
    const restart=a==='restart'||group.every(q=>q.time>=q.m.end)
    const play=restart||!group.some(q=>q.play)
    if(!play||restart)audio.stop()
    for(const q of group){
      if(restart){if(q.replay)changeSpeed(q,1);setTime(q,-10,true)}
      else q.play=play&&q.time<q.m.end
    }
  }
  if(a==='impact'){
    audio.stop()
    for(const q of group){
      q.replay=true
      setTime(q,p.m.impact.t-1.15,true)
      changeSpeed(q,.25)
    }
    cameraMode(p,'Cinematic')
  }
  if(a==='outcome'){p.dismiss=false;p.result.hidden=false}
  if(a==='dismiss'){p.dismiss=true;p.result.hidden=true}
  if(a==='inspect'){p.dismiss=true;p.result.hidden=true;cameraMode(p,'Free')}
  if(a==='compare'){
    if(split)compareResults()
    else {split=true;linkTime=true;linkCam=true;mount(false)}
  }
  if(a==='menu')mount(true)
  updateAt=0
}
function makePane(kind) {
  const el=$('#pane').content.firstElementChild.cloneNode(true)
  $('#panes').append(el)
  const p={el,m:getMission(kind),cam:controls(setup?'Launchpad':'Cinematic'),surface:$('.surface',el),
    time:-10,play:!setup,rate:1,seeking:false,replay:false,select:$('.camera select',el),speed:$('.rate',el),
    slider:$('.timeline',el),result:$('.result',el),phase:$('.phase',el),readings:$('.readings',el),lesson:$('.lesson',el)}
  p.select.innerHTML=cameras.map(c=>'<option>'+c+'</option>').join('')
  p.select.value=p.cam.mode
  p.select.onchange=()=>cameraMode(p,p.select.value)
  p.speed.innerHTML=[.25,.5,1,2,5,10,25,50,100].map(v=>'<option value="'+v+'">'+v+'×</option>').join('')
  p.speed.value=1
  p.speed.onchange=()=>related(p,linkTime).forEach(q=>changeSpeed(q,p.speed.value))
  p.slider.max=p.m.end
  p.slider.value=-10
  const jump=$('.jump',el)
  jump.innerHTML='<option value="">Jump to…</option>'+p.m.events.map(([t,name])=>'<option value="'+t+'">'+name+'</option>').join('')+
    '<option value="'+p.m.end+'">'+(p.m.globe?'Full orbit':'Mission result')+'</option>'
  jump.onchange=()=>{
    if(!jump.value)return
    const t=Number(jump.value)
    const nearImpact=t===p.m.impact?.t
    audio.stop()
    for(const q of related(p,linkTime)){
      q.replay=false
      if(nearImpact)changeSpeed(q,1)
      setTime(q,nearImpact?t-.8:t,nearImpact)
    }
    jump.value=''
  }
  p.slider.oninput=()=>{
    audio.stop()
    const time=+p.slider.value
    for(const q of related(p,linkTime))setTime(q,p.m.end-time<.012?p.m.end:time,false)
  }
  const r=summary(p.m)
  p.result.innerHTML='<div class="heading"><h1>'+r.title+'</h1><button data-action="dismiss" aria-label="Dismiss summary">'+icon('X')+'</button></div>'+
    '<h2 style="color:'+(r.success?'#65e4bc':'#ff906b')+'">Mission '+(r.success?'success':'failed')+'</h2>'+rows(r.data)+
    '<div class="actions"><button data-action="restart">Replay</button><button data-action="inspect">Inspect</button><button data-action="compare">'+(split?'Compare results':'Compare models')+'</button><button data-action="menu">Setup</button></div>'
  decorate(el)
  for(const btn of all('[data-action]',el)){
    btn.onclick=()=>action(p,btn.dataset.action)
    if(btn.title)btn.setAttribute('aria-label',btn.title)
  }
  gestures(p)
  return p
}
function mount(menu){
  const prior=panes[0]?.cam
  audio.stop()
  setup=menu
  stage.className=setup?'setup':split?'running split':'running'
  $('#back').hidden=setup;$('#sync').hidden=setup||!split
  $('#panes').replaceChildren()
  hud.hidden=true;$('#details').setAttribute('aria-expanded','false')
  panes=(setup?[model==='flat'||split?path:'globe']:split?[path,'globe']:[model==='globe'?'globe':path]).map(makePane)
  if(!menu&&prior&&prior.mode!=='Launchpad')cameraMode(panes[0],prior.mode)
  if(!setup)audio.start()
  linkTime=linkCam=true
  pressed($('#linkTime'),true);pressed($('#linkCam'),true)
  if(setup){choose();dirty=true}
  updateAt=0;last=0
}
$('#linkTime').onclick=()=>{
  linkTime=!linkTime;pressed($('#linkTime'),linkTime)
  if(linkTime){
    const p=panes[1]
    setTime(panes[0],p.time,p.play);changeSpeed(panes[0],p.rate)
  }
}
$('#linkCam').onclick=()=>{
  linkCam=!linkCam;pressed($('#linkCam'),linkCam)
  if(linkCam){syncCamera(panes[0]);panes[1].select.value=panes[1].cam.mode}
}
$('#home').onclick=$('#back').onclick=()=>mount(true)
$('#launch').onclick=()=>mount(false)
$('#details').onclick=()=>{
  hud.hidden=!hud.hidden;$('#details').setAttribute('aria-expanded',String(!hud.hidden));updateAt=0
}
function mute() {
  prefs.sound=!prefs.sound
  if(!prefs.sound)audio.stop()
  else if(!setup)audio.start()
  const btn=$('#sound')
  btn.title=prefs.sound?'Mute sound':'Enable sound'
  btn.setAttribute('aria-label',btn.title)
  html(btn,icon(prefs.sound?'Volume2':'VolumeX'))
}
$('#sound').onclick=mute
$('#full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch {show('Fullscreen','<p>This browser does not allow fullscreen here. Open the standalone file in a browser tab.</p>')}
}
function show(title,body) {
  modalPause=true;audio.stop();$('#modalTitle').textContent=title
  $('#modalBody').innerHTML=body;decorate(modal)
  modal.showModal()
}
modal.onclose=()=>{modalPause=false;last=0}
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()}
$('#guide').onclick=()=>show('Model guide',guideHTML)
function compareResults(){
  show('Compare results',panes.map(p=>{
    const r=summary(p.m)
    return '<h3>'+nameOf(p.m)+'</h3>'+(p.time<p.m.resultAt?'<p>Flight in progress · '+clock(p.time)+'</p>':'<p>'+r.title+'</p>'+rows(r.data))
  }).join(''))
}
function settings(advanced=false){
  const ranges=advanced?[
    ['height','Dome height',80,110,1,'km'],['thickness','Dome thickness',45,95,1,'m'],['strength','Dome strength',85,140,1,'%'],
    ['transparency','Transparency',20,90,1,'%'],['angle','Launch angle',85,90,1,'°'],['turn','Turn altitude',.5,2,.1,'km'],['fov','Field of view',32,70,1,'°']
  ]:[['engine','Engines',0,100,1,'%'],['fx','Effects',0,100,1,'%'],['radio','Mission control',0,100,1,'%']]
  const source=advanced?opts:prefs
  let body=advanced?'<p>Altitude is measured above Florida. The launch angle applies at the start of the turn. Straight up stays vertical.</p><h2>Mission parameters</h2>':
    '<h2>Display</h2><label class="setting">Graphics quality<select id="quality">'+['Low','Medium','High','Ultra'].map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')+'</select></label>'+
    [['path','Trajectory lines'],['learn','Educational explanations'],['vectors','Vectors and atmospheric layers'],['telemetry','Telemetry bar'],['sound','Sound']].map(([key,label])=>'<label class="switchRow">'+label+'<input type="checkbox" role="switch" data-pref="'+key+'" '+(prefs[key]?'checked':'')+'></label>').join('')+'<h2>Volume</h2>'
  body+=ranges.map(([key,title,min,max,step,unit])=>'<label class="setting">'+title+'<input type="range" data-key="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+source[key]+'"><output>'+source[key]+' '+unit+'</output></label>').join('')
  if(advanced)body+='<button id="restore" class="toggle">Restore defaults</button>'
  body+='<button id="done" class="primary">Done</button>'
  show(advanced?'Advanced settings':'Simulation settings',body)
  if(!advanced){
    $('#quality').value=prefs.quality
    $('#quality').onchange=e=>{prefs.quality=+e.target.value;dirty=true}
    for(const box of all('[data-pref]'))box.onchange=()=>{
      if(box.dataset.pref==='sound')mute()
      else prefs[box.dataset.pref]=box.checked
      $('footer').hidden=!prefs.telemetry
      if(!prefs.telemetry)hud.hidden=true
      updateAt=0
    }
  }else $('#restore').onclick=()=>{opts={...defaults};cached.clear();choose();settings(true)}
  all('[data-key]').forEach((input,i)=>input.oninput=()=>{
    input.nextElementSibling.textContent=input.value+' '+ranges[i][5]
    source[input.dataset.key]=+input.value
    if(advanced){cached.clear();choose()}
  })
  $('#done').onclick=()=>modal.close()
}
$('#settings').onclick=()=>settings()
$('#tune').onclick=()=>settings(true)
window.addEventListener('keydown',e=>{
  if(modal.open)return
  if(e.code==='Space'&&!setup&&!e.target.closest('button,select,input')){
    e.preventDefault();action(panes.find(p=>p.play)||panes.at(-1),'play')
  }
  if(e.key==='Escape'&&!hud.hidden)$('#details').click()
})
window.addEventListener('resize',()=>dirty=true)
document.addEventListener('visibilitychange',()=>{
  last=0
  if(document.hidden){audio.stop();for(const p of panes)p.play=false}
})
$('#data').innerHTML=metrics.map(([ic,label])=>'<div class="metric">'+icon(ic)+'<small>'+label+'</small><strong></strong></div>').join('')
const instruments=all('.metric strong')
decorate()
function dashboard() {
  const p=panes.find(p=>p.play)||panes.at(-1)
  instrument(p.s,p.m).forEach((v,i)=>html(instruments[i],v))
  if(!hud.hidden){
    const ds=panes.map(q=>details(q.s,q.m))
    const keys=new Set(ds.flatMap(d=>Object.keys(d)))
    const body='<div class="heading"><h1>Flight telemetry</h1><button aria-label="Hide telemetry">'+icon('X')+'</button></div>'+
      (panes.length===2?'<div class="row"><span>Model</span><strong>Flat Earth</strong><strong>Globe</strong></div>':'')+
      [...keys].map(k=>'<div class="row"><span>'+k+'</span>'+ds.map(d=>'<strong>'+(d[k]??'—')+'</strong>').join('')+'</div>').join('')
    html(hud,body);$('button',hud).onclick=()=>$('#details').click()
  }
  if(setup)return
  for(const q of panes){
    const {s,m}=q
    html(q.phase,'<b>'+nameOf(m)+'</b>　'+(q.replay?'Replay · ':'')+s.phase)
    html(q.readings,clock(s.t)+'　'+(s.h/1000).toFixed(1)+' km　'+s.speed.toFixed(0)+' m/s')
    q.lesson.hidden=!prefs.learn&&!prefs.vectors
    if(!q.lesson.hidden)html(q.lesson,lesson(s,m,prefs))
    q.slider.value=s.t
    const play=$('[data-action="play"]',q.el)
    html(play,icon(q.play?'Pause':'Play'))
    $('[data-action="impact"]',q.el).hidden=!m.impact||s.t<m.impact.t
    $('[data-action="outcome"]',q.el).hidden=s.t<m.resultAt
    q.result.hidden=q.dismiss||s.t<m.resultAt
  }
}
function loop(now) {
  const dt=last?Math.min(.3,(now-last)/1000):0;last=now
  view.resize(prefs.quality)
  if(setup&&dirty){
    for(const b of previews)view.preview($('canvas',b),b.dataset.model==='globe',b.az,b.el)
    dirty=false
  }
  // At high playback rates keep one visible contact frame even on a slow GPU.
  // Apply the same delta to both linked clocks.
  const disk=panes[0],impact=disk.m.impact
  let step=dt
  if(disk.play&&impact&&disk.rate>=10){
    const contact=impact.t+.32
    if(disk.time<contact && disk.time+dt*disk.rate>contact)
      step=(contact-disk.time)/disk.rate
  }
  for(const p of panes){
    if(!modalPause&&p.play){
      p.time=Math.min(p.m.end,p.time+(p===disk||linkTime?step:dt)*p.rate)
      if(p.time>=p.m.end)p.play=false
    }
    p.s=p.m.sample(p.time)
    view.render(p.surface.getBoundingClientRect(),p.s,p.m,p.cam,{...prefs,setup,replay:p.replay,seeking:p.seeking},dt,now/1000)
  }
  if(!setup&&!modalPause){
    const audible=panes.find(p=>p.play)||panes[0]
    audio.update(audible,audible.s)
  }
  if(now>updateAt){dashboard();updateAt=now+80}
  for(const p of panes)p.seeking=false
  requestAnimationFrame(loop)
}
async function boot(){
  mount(true)
  try {
    if(!$('#screen').getContext('webgl2',{antialias:true}))throw Error('No WebGL 2')
    view=await createView($('#screen'))
    $('#loading').hidden=true
    $('#launch').disabled=false
    requestAnimationFrame(loop)
  }catch(e){
    console.error(e)
    $('#loading').textContent='The launchpad could not load. Enable WebGL 2 and hardware acceleration, then reopen the file. '+e.message
  }
}
boot()
