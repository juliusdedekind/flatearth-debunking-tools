'use strict';
const $=id=>document.getElementById(id);
const canvas=$('space'), slider=$('curvature'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const view={selected:5,zoom:1,yaw:0,pitch:0,labels:true,grid:true,circles:true,debug:false};
let current=Geo.model('fixed',1), scene=renderer(canvas,null), sweep=null, next=0;
let frame=0, settle=0, quickUntil=0;
const routeName=r=>Geo.cities[r.i].name+' – '+Geo.cities[r.j].name;
const km=s=>s+' <small>km</small>';
const diffSpan=text=>'<span class="diff">'+text+'</span>';
const setText=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value};
const rows=current.routes.map(r=>{
  const row=document.createElement('button');
  row.className='cols';row.type='button';
  row.innerHTML='<span>'+routeName(r)+'</span><span></span><span class="diff"></span><span class="debug-only chord"></span>';
  row.onclick=()=>selectRoute(r.id);
  $('routes').appendChild(row);
  return row;
});
function selectRoute(id){
  if(id<0)return;
  view.selected=id;update();mark();
}
function work(r){
  const {coords,k,radius,mode}=current;
  const a=coords[r.i],b=coords[r.j];
  const origin=k?'XYZ from sphere centre':mode==='fixed'?'XYZ from Sydney · London on +X':'XYZ from North Pole · Greenwich on +X';
  const cell=x=>'<td>'+fmt(x,3)+'</td>';
  const wrap=s=>'<div class="math">'+s+'</div>';
  const straight=t=>wrap(t+' = √(ΔX² + ΔY² + ΔZ²)')+
    wrap('√('+Geo.add(b,a,-1).map(x=>fmt(Math.abs(x),3)+'²').join(' + ')+') ≈ '+fmt(r.chord,3)+' km');
  const math=k?
    wrap('θ = atan2(‖A × B‖, A · B)')+
    wrap('θ = atan2('+fmt(Math.hypot(...Geo.cross(a,b)),3)+', '+fmt(Geo.dot(a,b),3)+')')+
    wrap('d = R × θ<br>'+fmt(radius,3)+' × '+r.theta.toFixed(10)+' ≈ '+fmt(r.length,3)+' km'):
    straight('d');
  const debugMath=view.debug?'<div class="chord-formula"><strong class="chord">3D straight line</strong>'+
    (k?straight('c'):wrap('c = d = '+fmt(r.chord,3)+' km'))+'</div>':'';
  $('work').innerHTML='<p>'+origin+' (km)</p>'+
    '<table><thead><tr><th>Axis</th><th>'+Geo.cities[r.i].code+' · A</th><th>'+Geo.cities[r.j].code+' · B</th></tr></thead><tbody>'+
    ['X','Y','Z'].map((axis,i)=>'<tr><th scope="row">'+axis+'</th>'+cell(a[i])+cell(b[i])+'</tr>').join('')+
    '</tbody></table>'+ (k?'<p>Radius in km · Angle in radians</p>':'')+
    math+wrap(diffSpan('Δ')+' = '+fmt(r.length,3)+' − '+fmt(r.target,3)+' ≈ '+diffSpan(signed(r.delta)+' km'))+debugMath;
}
function update(){
  const {routes,k,mode,other}=current, fixed=mode==='fixed',r=routes[view.selected];
  const value=Math.round((1-k)*10000);
  slider.value=value;slider.style.setProperty('--fill',value/100+'%');
  const percent=Number((k*100).toFixed(2))+'%';
  slider.setAttribute('aria-valuetext',percent+' curvature'+(!k?', flat plane':k===1?', globe':''));
  setText('percent',percent);
  setText('shape',k===1?'Globe':k?'Curved surface':fixed?'Flat plane':'Gleason disk');
  $('shapeIcon').setAttribute('href',k?'#globe':'#disk');
  $('from').classList.toggle('active',k===1);$('to').classList.toggle('active',!k);
  setText('legendDefault',fixed?'Fixed distance':'Other routes');
  setText('legendBack',other?'Alternative':k?'Far side':'');
  $('legendBack').parentElement.hidden=!k&&!other;
  $('ringsControl').hidden=!other;
  for(const btn of document.querySelectorAll('[data-mode]'))btn.setAttribute('aria-pressed',String(mode===btn.dataset.mode));
  setText('explain',fixed?'Keep five distances fixed and watch the distance from Buenos Aires to Johannesburg change.':'Keep cities on the map and compare all six distances as the globe opens into a polar disk.');
  for(const pair of routes){
    const btn=rows[pair.id];
    btn.setAttribute('aria-pressed',String(pair.id===view.selected));
    const distance=fmt(pair.length),delta=signed(pair.delta);
    btn.children[1].textContent=distance;
    btn.children[2].textContent=delta;
    const chord=view.debug?fmt(pair.chord):'';
    btn.children[3].textContent=chord;
    btn.setAttribute('aria-label',routeName(pair)+', surface '+distance+' km, change '+delta+' km'+
      (view.debug?', 3D straight line '+chord+' km':''));
  }
  setText('routeName',routeName(r));
  $('target').innerHTML=km(fmt(r.target));$('length').innerHTML=km(fmt(r.length));$('delta').innerHTML=km(signed(r.delta));
  if(view.debug)setText('chord',fmt(r.chord)+' km');
  let info='';
  if(k===1)info='All six routes match their globe distances.';
  else if(fixed&&r.id!==5)info='This distance stays fixed. Select Buenos Aires – Johannesburg to see the shortfall.';
  else if(Math.abs(r.delta)<.5)info='The change is less than half a kilometre.';
  else info=diffSpan(fmt(Math.abs(r.delta))+' km')+' '+(r.delta>0?'longer':'shorter')+' than on the globe ('+diffSpan(fmt(Math.abs(100*r.delta/r.target),1)+'%')+').';
  $('result').innerHTML=info;
  $('mirror').hidden=!other;
  if(other)$('mirror').innerHTML='<strong>Other possible location</strong><br>Buenos Aires to Johannesburg would be '+fmt(other.length)+' km ('+diffSpan(signed(other.delta)+' km')+'). Neither location fits all six distances.';
  if($('calc').open)work(r);
  drawAction();
}
function drawAction(){
  $('animateIcon').setAttribute('href',sweep?'#stop':'#go');
  setText('action',sweep?'Pause':next?'To globe':'Flatten');
}
function setShape(k){
  const value=Geo.clamp(Math.round(k*10000)/10000,0,1);
  if(value===1)next=0;if(!value)next=1;
  current=Geo.model(current.mode,value);update();mark(true);
}
function mark(quick=false){
  if(quick){
    quickUntil=performance.now()+105;clearTimeout(settle);
    settle=setTimeout(()=>{quickUntil=0;mark()},120);
  }
  if(!frame)frame=requestAnimationFrame(draw);
}
function draw(time){
  frame=0;
  if(sweep){
    const t=Geo.clamp((time-sweep.start)/sweep.duration,0,1);
    const k=sweep.from+(sweep.to-sweep.from)*t*t*(3-2*t);
    if(t>=1)sweep=null;
    setShape(k);
  }
  const {width,height}=canvas.getBoundingClientRect();
  if(width>2&&height>2)scene.draw(width,height,Math.min(2,devicePixelRatio||1),current,view,time<quickUntil||!!sweep);
}
function morph(to,duration){
  if(reduced.matches||current.k===to){sweep=null;setShape(to);return}
  next=to;
  sweep={start:performance.now(),from:current.k,to,duration:Math.max(480,duration*Math.abs(current.k-to))};
  drawAction();mark(true);
}
$('animate').onclick=()=>{
  if(sweep){sweep=null;drawAction();mark()}else morph(next,6200);
};
slider.oninput=()=>{
  sweep=null;const k=1-Number(slider.value)/10000;next=k<.5?1:0;setShape(k);
};
slider.onchange=()=>{quickUntil=0;mark()};
$('from').onclick=()=>morph(1,1400);
$('to').onclick=()=>morph(0,1400);
for(const btn of document.querySelectorAll('[data-mode]'))btn.onclick=()=>{
  current=Geo.model(btn.dataset.mode,current.k);update();mark();
};
for(const [id,key] of [['labels','labels'],['grid','grid'],['rings','circles']]){
  $(id).onchange=()=>{view[key]=$(id).checked;mark()};
}
function setDebug(){
  view.debug=$('debug').checked;
  document.querySelector('main').classList.toggle('debug',view.debug);
  setText('distanceTitle',view.debug?'Distances':'Surface distances');
  update();mark();
}
$('debug').onchange=setDebug;
$('calc').ontoggle=()=>{
  if(!$('calc').open){$('measure').scrollTop=0;return}
  work(current.routes[view.selected]);
  const aside=$('measure');
  if(aside.scrollHeight>aside.clientHeight){
    const d=$('calc').getBoundingClientRect().bottom-aside.getBoundingClientRect().bottom;
    if(d>0)aside.scrollTop+=d+16;
  }
};
$('help').onclick=()=>$('about').showModal();
$('done').onclick=()=>$('about').close();
$('about').onclick=e=>{if(e.target===$('about')){
  const b=e.target.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close();
}};
for(const a of $('about').querySelectorAll('a')){a.target='_blank';a.rel='noopener noreferrer'}
function home(){view.zoom=1;view.yaw=0;view.pitch=0;mark(true)}
function zoom(f){view.zoom=Geo.clamp(view.zoom*f,.55,3.4);mark(true)}
function orbit(dx,dy){
  view.yaw+=dx*.006;
  view.pitch=Geo.clamp(view.pitch-dy*.006,-Math.PI*.49,Math.PI*.49);
  if(Math.abs(Math.cos(view.yaw))<.005)view.yaw+=.011;
  mark(true);
}
$('zoomIn').onclick=()=>zoom(1.2);
$('zoomOut').onclick=()=>zoom(1/1.2);
$('reset').onclick=home;
const pointers=new Map();
let gesture=null;
function distance(){
  const [a,b]=pointers.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0;
}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  const p={x:e.clientX,y:e.clientY};
  pointers.set(e.pointerId,p);gesture=pointers.size===1?p:null;
};
canvas.onpointermove=e=>{
  const p=pointers.get(e.pointerId);
  if(!p){
    const b=canvas.getBoundingClientRect();
    canvas.style.cursor=scene.pick(e.clientX-b.left,e.clientY-b.top)>=0?'pointer':'grab';
    return;
  }
  const gap=distance(),x=e.clientX,y=e.clientY;
  pointers.set(e.pointerId,{x,y});
  if(gesture&&Math.hypot(x-gesture.x,y-gesture.y)>4)gesture=null;
  if(gap>2)zoom(distance()/gap);
  else if(!gesture)orbit(x-p.x,y-p.y);
};
canvas.onpointerup=e=>{
  if(gesture&&pointers.size===1){
    const b=canvas.getBoundingClientRect();
    selectRoute(scene.pick(e.clientX-b.left,e.clientY-b.top));
  }
  gesture=null;pointers.delete(e.pointerId);
};
canvas.onlostpointercapture=canvas.onpointercancel=e=>{pointers.delete(e.pointerId);gesture=null};
canvas.addEventListener('wheel',e=>{
  e.preventDefault();zoom(Math.exp(-Geo.clamp(e.deltaY,-135,135)*.0017));
},{passive:false});
canvas.onkeydown=e=>{
  const actions={ArrowLeft:()=>orbit(-22,0),ArrowRight:()=>orbit(22,0),ArrowUp:()=>orbit(0,-22),ArrowDown:()=>orbit(0,22),
    '+':()=>zoom(1.2),'=':()=>zoom(1.2),'-':()=>zoom(1/1.2),Home:home};
  const action=actions[e.key];if(action){e.preventDefault();action()}
};
new ResizeObserver(()=>mark(true)).observe(canvas);
const relief=new Image();
relief.onload=()=>{scene=renderer(canvas,readTexture(relief));mark()};
relief.onerror=()=>{setText('explain','The relief map could not load. Routes and calculations remain available.')};
relief.src='data:image/jpeg;base64,{{TEXTURE}}';
setDebug();
