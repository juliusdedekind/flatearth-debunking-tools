'use strict';
const guides={
  science:['Field guide','One set of rays, two views',`
    <p>Clouds block some of the Sun’s light. Haze scatters light from the gaps toward your eyes, revealing bright shafts between darker bands.</p>
    <figure><svg viewBox="0 0 440 134" role="img" aria-label="Overhead diagram of parallel cloud shadows with an observer looking in two directions">
      <defs><linearGradient id="haze"><stop stop-color="#efb96d"/><stop offset="1" stop-color="#546d84"/></linearGradient></defs>
      <rect width="440" height="134" fill="#203547"/>
      <g fill="url(#haze)" opacity=".72"><path d="M0 28H440v10H0zM0 53H440v8H0zM0 75H440v13H0zM0 102H440v4H0Z"/></g>
      <g fill="#fef5e3"><ellipse cx="83" cy="46" rx="10" ry="8"/><ellipse cx="95" cy="45" rx="13" ry="7"/><ellipse cx="76" cy="67" rx="13" ry="8"/><ellipse cx="83" cy="68" rx="16" ry="5"/><ellipse cx="72" cy="96" rx="11" ry="7"/></g>
      <circle cx="253" cy="69" r="4" fill="#fff"/>
      <path d="M244 69h-74l6-4m-6 4 6 4m86-4h76l-6-4m6 4-6 4" stroke="#fff" fill="none" stroke-width="1.5"/>
      <g fill="#fff" font-size="11" font-family="Segoe UI, sans-serif"><text x="14" y="17">Sunlight →</text><text x="141" y="123">Toward the Sun</text><text x="293" y="123">Away from the Sun</text><text x="230" y="17">Observer</text></g>
    </svg></figure>
    <p><strong>Crepuscular rays</strong> seem to spread from the Sun. Look in the opposite direction and the same bands appear to converge. These are <strong>anticrepuscular rays</strong>.</p>
    <p>It’s the perspective you see looking along parallel railway tracks. When the Sun is above the horizon, the opposite vanishing point lies below it.</p>
    <button class="primary" data-action="photo">About the photograph</button>`],
  photo:['Image and reconstruction','India from the ISS',`
    <figure><img src="assets/ISS029-E-31270.jpg" alt="Uncropped NASA Earth Observatory version of the orbital photograph"></figure>
    <p>The Expedition 29 crew took this photograph on 18 October 2011. The Sun is to the left. The dark bands are cloud shadows cast onto haze over India.</p>
    <p>NASA places the point below the station at 24.0° N, 80.8° E. The Sun there was 7° high at a bearing of 256°. The exact photo center and camera bearing are unrecorded.</p>
    <p>The simulation uses that solar direction and an illustrative inland horizon. The camera route, cloud depths and ground view are reconstructed.</p>
    <p><a href="https://eol.jsc.nasa.gov/SearchPhotos/photo.pl?frame=31270&amp;mission=ISS029&amp;roll=E" target="_blank" rel="noopener">ISS029-E-31270</a> · <a href="https://science.nasa.gov/earth/earth-observatory/crepuscular-rays-india-76261/" target="_blank" rel="noopener">NASA Earth Observatory</a> · <a href="https://earthsky.org/earth/crepuscular-rays-seen-from-space/" target="_blank" rel="noopener">EarthSky</a></p>
    <small>Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center.</small>`],
  towers:['From orbit','Cloud towers',`<p>In the photograph, the setting Sun shines from the left. These tall cumulonimbus clouds intercept the sunlight, leaving long shadows on the hazy air to their right.</p><p>During the flight, follow the two brightest towers as the camera descends around them.</p><button class="primary" data-action="start">Play flight</button>`],
  shadows:['From orbit','Parallel shadows',`<p>Each dark streak is a volume of air where a cloud blocks direct sunlight. Seen from far above, their edges run almost parallel.</p><p>At ground level, perspective makes those same bands appear to spread out or come together.</p><button class="primary" data-action="science">How perspective works</button>`],
  help:['Keyboard and mouse','Explore the sky',`
    <p>Choose a focus target, then move around the same cloud formation. The camera keeps looking toward your selection.</p>
    <p>To trace the parallel bands, choose <strong>Cloud point</strong> and then <strong>Side view</strong>. Drag the orbit radius slider or hold Shift while scrolling to move closer or farther away.</p>
    ${[['Orbit the clouds','Left drag or scroll'],['Change height','Drag vertically'],['Fly horizontally','W A S D'],['Descend / rise','Q / E'],['Move faster','Hold Shift'],['Cloud / Sun / opposite','1 / 2 / 3'],['Return to observer','R'],['Field guide / full screen','G / F'],['Hide or show controls','H'],['Pause flight','Space']].map(([a,b])=>'<div class="item"><span>'+a+'</span><b>'+b+'</b></div>').join('')}
    <p>Try moving a little at a time. Even a small change in position can put the Sun behind a different part of the cloud.</p>`]
};
let resumeModal=false;
function guide(kind){
  const [label,title,html]=guides[kind];
  settings(false);
  $('modal-kind').textContent=label;
  $('content').innerHTML='<h2 id="dialog-title">'+title+'</h2>'+html;
  modal.setAttribute('aria-labelledby','dialog-title');
  if(!modal.open){
    resumeModal=playing&&state==='tour';
    if(resumeModal)playToggle(false);
    held.clear();
    modal.showModal();
  }
  modal.scrollTop=0;
}
function dismiss(resume=true){
  modal.close();
  if(resume&&resumeModal&&state==='tour')playToggle(true);
  resumeModal=false;last=performance.now();
}
modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
modal.addEventListener('click',e=>{
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){dismiss();return}
  const action=e.target.closest('[data-action]')?.dataset.action;
  if(!action)return;
  if(action==='start'){dismiss(false);startTour()}else guide(action);
});
$('close').onclick=()=>dismiss();
for(const [id,kind] of Object.entries({guide:'science','photo-credit':'photo',towers:'towers',shadows:'shadows',help:'help'})){
  $(id).onclick=()=>guide(kind);
}
function settings(open){
  config.hidden=!open;
  $('settings').setAttribute('aria-expanded',String(open));held.clear();
}
$('settings').onclick=()=>settings(config.hidden);
document.querySelector('[data-dismiss]').onclick=()=>settings(false);
document.addEventListener('pointerdown',e=>{
  if(!config.contains(e.target)&&!$('settings').contains(e.target))settings(false);
});
function updateSettings(){
  quality=$('quality').value;scale=Number($('speed').value);
  $('speed-read').textContent=scale+'×';
  document.body.classList.toggle('no-captions',!$('captions').checked);
  document.body.classList.toggle('no-labels',!$('labels').checked);
  dirty=true;
}
config.oninput=updateSettings;
config.onchange=updateSettings;
async function full(){
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{message('Use the browser’s full screen command.',2800)}
}
$('fullscreen').onclick=full;
document.addEventListener('fullscreenchange',()=>{
  $('fullscreen').innerHTML=icon(document.fullscreenElement?'shrink':'expand');
  $('fullscreen').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen');
});
$('start').onpointerenter=$('explore').onpointerenter=setupScene;
$('start').onclick=startTour;$('replay').onclick=startTour;$('home').onclick=home;
$('restart').onclick=()=>seek(0,true);
$('explore').onclick=()=>explore();
$('pause').onclick=()=>playToggle(!playing);
$('skip').onclick=()=>explore(seconds>movieSeconds+lookSeconds+turnSeconds*.5);
for(const btn of focusButtons)btn.onclick=()=>focusOn(btn.dataset.focus);
$('reset').onclick=()=>resetPose('sun');
$('distance').oninput=e=>setDistance(Number(e.target.value));
$('side-view').onclick=()=>sideView();
$('seek').addEventListener('pointerdown',()=>{
  scrubbing=true;resumeSeek=playing;playToggle(false);
});
$('seek').oninput=e=>seek(Number(e.target.value),scrubbing?false:playing);
function endScrub(){
  if(!scrubbing)return;
  scrubbing=false;
  seek(Number($('seek').value),resumeSeek);
}
$('seek').onchange=endScrub;
$('seek').addEventListener('lostpointercapture',endScrub);
window.addEventListener('pointerup',endScrub);
let drag=null;
world.addEventListener('pointerdown',e=>{
  if(state!=='live'||e.button!==0||!e.isPrimary)return;
  e.preventDefault();world.setPointerCapture(e.pointerId);
  drag=[e.clientX,e.clientY,e.pointerId];world.classList.add('grabbing');
  $('hint').style.opacity=0;
});
world.addEventListener('pointermove',e=>{
  if(!drag||drag[2]!==e.pointerId||state!=='live')return;
  const dx=e.clientX-drag[0],dy=e.clientY-drag[1];
  arcTurn=clamp(arcTurn-dx*scale*3.8/innerWidth,-Math.PI,Math.PI);
  rise(-dy*scale*(7+target[1]*.8)/innerHeight);
  drag[0]=e.clientX;drag[1]=e.clientY;
});
world.addEventListener('lostpointercapture',()=>{drag=null;world.classList.remove('grabbing')});
world.addEventListener('wheel',e=>{
  if(state!=='live'||e.ctrlKey||e.metaKey)return;
  e.preventDefault();
  const speed=e.deltaMode===1?16:e.deltaMode===2?500:1;
  if(e.shiftKey&&focus==='cloud'){
    const step=clamp((e.deltaY+e.deltaX)*speed*.00135,-.32,.32);
    setDistance(orbitRadius(target)*Math.exp(step*scale));
    return;
  }
  arcTurn+=clamp((e.deltaY+e.deltaX)*speed*.00087,-.19,.19)*scale;
  arcTurn=clamp(arcTurn,-1.6,1.6);$('hint').style.opacity=0;
},{passive:false});
for(const [id,key] of [['rise','e'],['fall','q']]){
  const el=$(id);
  el.onpointerdown=e=>{
    el.setPointerCapture(e.pointerId);held.add(key);
  };
  el.onlostpointercapture=()=>held.delete(key);
  el.onclick=()=>rise((key==='e'?1:-1)*scale*.15);
}
function hud(visible){
  document.body.classList.toggle('clean',!visible);
  if(!visible)message('Press H to show controls',1800);
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||modal.open)return;
  const k=e.key.toLowerCase();
  if(k==='escape'){
    if(!config.hidden)settings(false);
    else if(document.body.classList.contains('clean'))hud(true);
    else if(state!=='intro')home();
    return;
  }
  if(!config.hidden||e.target.tagName==='SELECT')return;
  if(state==='live'&&['w','a','s','d','e','q','shift'].includes(k)){
    held.add(k);e.preventDefault();$('hint').style.opacity=0;return;
  }
  if(e.repeat)return;
  if(k==='f')full();
  if(k==='g')guide('science');
  if(k==='h'&&state!=='intro')hud(document.body.classList.contains('clean'));
  if(k===' '&&state==='tour'){
    e.preventDefault();playToggle(!playing);
  }
  if(state==='live'){
    if(k==='r')resetPose('sun');
    if(k==='?')guide('help');
    if(['1','2','3'].includes(k))focusOn(['cloud','sun','anti'][Number(k)-1]);
  }
});
window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>held.clear());
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&state==='tour'&&playing)playToggle(false);
  last=performance.now();dirty=true;
});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;message('Restoring the 3D view…')});
canvas.addEventListener('webglcontextrestored',()=>{setup=null;failed='';setupScene()});
window.addEventListener('resize',()=>{placeLabels();dirty=true});
placeLabels();
if(location.hash==='#side')explore(false,true);
window.addEventListener('hashchange',()=>{
  if(location.hash==='#side')explore(false,true);
});
requestAnimationFrame(animate);
