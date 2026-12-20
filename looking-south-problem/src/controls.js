const $=id=>document.getElementById(id),s=state,stage=$('stage'),canvas=$('space'),slider=$('bend'),media=matchMedia('(prefers-reduced-motion: reduce)');
let dirty=true,renderer=null,prev=null,transition=null,frameInfo=null,fastUntil=0,nextMorph=1;
const mark=(fast=false)=>{dirty=true;if(fast)fastUntil=performance.now()+105};
function fmt(a){return (a<0?'−':'')+abs(a).toFixed(1)+'°'}
function changePlay(flag){s.play=flag;$('playText').textContent=flag?'Pause':'Play';$('play').setAttribute('aria-label',flag?'Pause rotation':'Start rotation');$('playIcon').setAttribute('d',flag?'M3 2H6V14H3ZM10 2H13V14H10Z':'M3 1L15 8L3 15Z');prev=null;mark()}
function poseUI(){
 document.querySelectorAll('button[data-pose]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pose===s.pose)));
}
function setPose(mode){
 s.pose=mode;
 if(mode==='pole')s.tilt=s.k<=.5?90*D:-90*D;
 if(mode==='side')s.tilt=s.k===0?5*D:0;
 if(mode==='below')s.tilt=-60*D;
 if(mode==='auto'){s.view=0;s.zoom=1}
 poseUI();mark()
}
function heading(){
 const p=s.k,flat=p===0,round=p===1,v=Math.round(s.k*1000)/10;
 $('percent').textContent=v+'%';
 $('shapeName').textContent=flat?'Gleason disk':round?'Globe':'Morph · '+v+'%';
 slider.value=Math.round(p*1000);slider.style.setProperty('--fill',v+'%');
 slider.setAttribute('aria-valuetext',flat?'Gleason disk':round?'Globe':v+' percent toward globe');
 $('action').textContent=transition?'Stop morph':nextMorph?'Morph to globe':'Morph to disk';
 $('disk').classList.toggle('active',flat);$('sphere').classList.toggle('active',round);
 $('fixed').setAttribute('aria-pressed',String(s.lock));$('local').setAttribute('aria-pressed',String(!s.lock));
 $('starKey').textContent=s.lock||round?'σ Octantis':'Local sightline';
 const str=round?'All three sightlines are parallel. Each observer sees Sigma Octantis above the southern horizon.':
 s.lock?(flat?'With the north axis fixed, Sigma Octantis lies below the disk. True south points outward at each city.':'The star stays fixed in space. Watch its elevation change as the observers’ horizons tilt.'):(flat?'The globe’s viewing angles now send the three rays outward in different directions. They miss a common distant star.':'Each observer keeps the globe’s viewing angles. The yellow rays approach parallel as the surface closes.');
 if($('explain').textContent!==str)$('explain').textContent=str;
}
function setShape(v,quick){
 s.k=clamp(v,0,1);
 if(s.k===1)nextMorph=0;if(s.k===0)nextMorph=1;
 if(s.pose==='side')s.tilt=5*D*max(0,1-4*s.k);
 heading();mark(quick)
}
function morph(target,ms){
 if(s.pose==='pole'||s.pose==='below'||s.focus>=0)home();
 if(media.matches||s.k===target){transition=null;setShape(target,false);return}
 transition={a:s.k,b:target,t:performance.now(),dt:max(480,ms*abs(s.k-target))};heading();mark(true)
}
function focus(i){
 s.focus=i;
 for(const a of cities)$('pick'+cities.indexOf(a)).setAttribute('aria-pressed',String(cities.indexOf(a)===i));
 if(i<0){$('coords').textContent='Select a city to center its observer.';return}
 const a=cities[i];changePlay(false);
 s.view=s.spin+a.lon*D;s.pose='custom';s.tilt=clamp(PI*.5-(90-a.lat)*D*s.k,-57*D,69*D);
 s.zoom=1;poseUI();$('coords').innerHTML='<b>'+a.name+'</b> · '+abs(a.lat).toFixed(3)+'° S, '+abs(a.lon).toFixed(3)+'° '+(a.lon<0?'W':'E');mark()
}
cities.forEach((a,i)=>{
 const b=document.createElement('button');b.type='button';b.className='observer';b.id='pick'+i;b.setAttribute('aria-pressed','false');
 b.innerHTML='<span><strong>'+a.name+'</strong><small>'+a.place+'</small></span><span class="el number" id="e'+i+'"></span><span class="number" id="a'+i+'"></span>';
 b.onclick=()=>{if(s.focus===i){focus(-1);setPose('auto')}else focus(i)};
 $('cities').appendChild(b)
});
function updateTable(){
 const o=orientation(s),sites=cities.map((c,i)=>site(c,o,i));
 let maxAngle=0;
 if(!s.lock){for(let i=0;i<3;i++)for(let j=0;j<i;j++)maxAngle=max(maxAngle,Math.acos(clamp(dot(sites[i].carry,sites[j].carry),-1,1))/D)}
 const summary=s.lock?sites.filter(a=>a.alt>0).length+' of 3 above horizon':'Max separation '+fmt(maxAngle);
 if($('metric').textContent!==summary)$('metric').textContent=summary;
 sites.forEach((a,i)=>{const el=s.lock?a.alt:a.obsAlt,az=s.lock?a.az:a.obsAz;
 const left=$('e'+i),right=$('a'+i),str=fmt(el),azstr=fmt(Math.round(az*10)/10%360);if(left.textContent!==str)left.textContent=str;if(right.textContent!==azstr)right.textContent=azstr})
}
function zoom(q){s.zoom=clamp(q,.62,2.8);mark(true)}
function turn(dx,dy){
 const B=orientation(s).B;
 s.view-=dx*D*.32;s.tilt=clamp(B+dy*D*.32,-89.9*D,89.9*D);
 s.pose='custom';poseUI();mark(abs(dy)>0)
}
function home(){focus(-1);setPose('auto')}
$('play').onclick=()=>changePlay(!s.play);
const speeds=[1,2,4,.25,.5];let speedIndex=0;
$('speed').onclick=()=>{speedIndex=(speedIndex+1)%speeds.length;s.rate=6*speeds[speedIndex];$('speed').textContent=speeds[speedIndex]+'×';if(!s.play)changePlay(true)};
$('disk').onclick=()=>morph(0,1150);$('sphere').onclick=()=>morph(1,1150);
$('sweep').onclick=()=>{if(transition){nextMorph=transition.b;transition=null;heading();mark()}else morph(nextMorph,5400)};
slider.oninput=()=>{if(s.pose==='pole'||s.pose==='below'||s.focus>=0)home();transition=null;nextMorph=+slider.value>=500?0:1;setShape(+slider.value/1000,true)};
slider.onchange=()=>{fastUntil=0;mark()};
$('fixed').onclick=()=>{s.lock=true;heading();mark()};
$('local').onclick=()=>{s.lock=false;heading();mark()};
$('home').onclick=home;$('plus').onclick=()=>zoom(s.zoom*1.19);$('minus').onclick=()=>zoom(s.zoom/1.19);
document.querySelectorAll('button[data-pose]').forEach(b=>b.onclick=()=>{focus(-1);setPose(b.dataset.pose)});
for(const key of ['grid','labels'])$(key).onchange=()=>{s[key]=$(key).checked;mark()};
$('help').onclick=()=>{$('about').showModal()};$('done').onclick=()=>$('about').close();
$('about').addEventListener('close',()=>{prev=null;mark()});
const pointers=new Map();let gap=0,gesture=null;
function separation(){const q=Array.from(pointers.values());return q.length<2?0:hypot(q[0][0]-q[1][0],q[0][1]-q[1][1])}
canvas.addEventListener('pointerdown',e=>{
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);gap=separation();gesture=pointers.size===1?{x:e.clientX,y:e.clientY}:null
});
canvas.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId))return;
 const old=pointers.get(e.pointerId),dx=e.clientX-old[0],dy=e.clientY-old[1];pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(gesture&&hypot(e.clientX-gesture.x,e.clientY-gesture.y)>5)gesture=null;
 if(pointers.size>1){let dist=separation();if(gap>3)zoom(s.zoom*dist/gap);gap=dist}
 else if(!gesture)turn(dx,dy)
});
function release(e){
 if(gesture&&frameInfo&&e.type==='pointerup'){
 const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 const box=frameInfo.rects.find(b=>abs(b.x-x)<b.w/2+4&&abs(b.y-y)<b.h/2+5);
 const person=frameInfo.figures.find(a=>min(hypot(a.P[0]-x,a.P[1]-y),hypot(a.eye[0]-x,a.eye[1]-y))<18);
 const id=box?box.id:person?person.i:-1;if(id>=0)$('pick'+id).click()
 }
 pointers.delete(e.pointerId);gesture=null;gap=separation();mark()
}
for(let ev of ['pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(ev,release);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(s.zoom*Math.exp(-e.deltaY*.0013))},{passive:false});
canvas.addEventListener('keydown',e=>{
 let fn={ArrowRight:()=>turn(25,0),ArrowLeft:()=>turn(-25,0),ArrowDown:()=>turn(0,25),ArrowUp:()=>turn(0,-25),' ':()=>changePlay(!s.play),'+':()=>zoom(s.zoom*1.16),'=':()=>zoom(s.zoom*1.16),'-':()=>zoom(s.zoom/1.16),Home:home}[e.key];
 if(fn){e.preventDefault();fn()}
});
window.addEventListener('resize',()=>mark(true));document.addEventListener('visibilitychange',()=>{prev=null;mark()});
if(window.ResizeObserver)new ResizeObserver(()=>mark(true)).observe(stage);
let wasQuick=false,lastDraw=-100,frameCost=0,limit=1.7;
function step(t){
 if($('about').open||document.hidden){prev=null;requestAnimationFrame(step);return}
 const dt=prev===null?0:min(100,t-prev);prev=t;
 if(s.play&&pointers.size===0){s.spin=(s.spin+dt*s.rate*D/1000)%TAU;dirty=true}
 if(transition){
  const u=clamp((t-transition.t)/transition.dt,0,1),v=u*u*(3-2*u);
  let k=transition.a+(transition.b-transition.a)*v;
  if(u===1){k=transition.b;transition=null}
  setShape(k,u<1)
 }
 const quick=t<fastUntil||!!transition;
 if(quick!==wasQuick)dirty=true;
 if(dirty&&renderer&&(t-lastDraw>=25||!s.play)){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(w>0&&h>0){
   const start=performance.now(),dpr=min(window.devicePixelRatio||1,s.play?limit:2);
   frameInfo=renderer(w,h,dpr,s,quick);
   if(!quick&&s.play){frameCost=frameCost*.9+(performance.now()-start)*.1;if(frameCost>29&&limit>1){limit=max(1,limit-.2);frameCost=0}}
   lastDraw=t;wasQuick=quick;dirty=false
  }
  updateTable()
 }
 requestAnimationFrame(step)
}
function initialize(){
 const img=new Image();
 img.onload=()=>{try{const data=grab(img);renderer=renderScene(canvas,data);$('boot').hidden=true;mark();requestAnimationFrame(step)}catch(err){$('boot').textContent='Please open this file in a current web browser.';console.error(err)}};
 img.onerror=()=>{$('boot').textContent='The embedded relief texture did not load.'};
 img.src='data:image/jpeg;base64,{{TEXTURE}}'
}
changePlay(!media.matches);setShape(0,false);updateTable();initialize()
