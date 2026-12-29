'use strict';
const $=id=>document.getElementById(id);
const icon=name=>'<svg aria-hidden="true" class="icon"><use href="#'+name+'"/></svg>';
const number=(n,digits=3)=>n.toLocaleString('en-US',{maximumSignificantDigits:digits});
function fmt(n,digits=3,hi=1e5,lo=.001) {
 if(n===0)return '0';
 if(Math.abs(n)>=hi||Math.abs(n)<lo){
  const [a,b]=n.toExponential(digits-1).split('e');
  return Number(a)+' × 10<sup>'+String(Number(b)).replace('-','−')+'</sup>';
 }
 return number(n,digits);
}
function plain(html){return html.replaceAll('<sup>','^').replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ')}
const distance=(m,n=4)=>fmt(m/1000,n,1e7)+' km';
const altitudeText=m=>m>0&&m<1000?number(m,4)+' m':distance(m,5);
const apparentSize=x=>number(360*x.angularRadius/Math.PI,4)+'°';
function speed(b){return b===0?'0 c':b<.001?fmt(b*c/1000,4)+' km/s':number(b,4)+' c'}
function duration(t){
 if(!t)return '0 s';
 for(const [threshold,units] of [[1e-3,'ms'],[1e-6,'μs'],[1e-9,'ns'],[1e-12,'ps'],[1e-15,'fs'],[1e-18,'as']]){
  if(t>=threshold)return number(t/threshold,4)+' '+units;
 }
 return fmt(t)+' s';
}
let state=initialState(0),saved=null,animation=null;
const presetList=[];
examples.forEach((src,i)=>{
 const btn=document.createElement('button'),cn=document.createElement('canvas');
 cn.width=cn.height=146;cn.setAttribute('aria-hidden','true');thumbs.push(cn);btn.className='preset';
 const label=document.createElement('span');label.textContent=src.name;btn.append(cn,label);
 btn.addEventListener('click',()=>pick(i));$('presets').append(btn);presetList.push(btn);
});
previews();
function pick(i){
 stop();finishEffects();state=initialState(i);saved=null;
 presetList.forEach((btn,k)=>btn.setAttribute('aria-pressed',k===i?'true':'false'));
 $('pressure').value=0;$('density').value=300;pressureExperiment();update();
}
function slider(id,progress,value,left,right,spoken){
 const input=$(id);
 input.value=progress*input.max;
 input.style.setProperty('--progress',(100*input.value/input.max)+'%');
 input.setAttribute('aria-valuetext',spoken||plain(value));
 $(id+'Now').innerHTML=value;
 if(left!==undefined){$(id+'Ends').firstElementChild.innerHTML=left;$(id+'Ends').lastElementChild.innerHTML=right}
}
function check(pass,topic,expr){
 return '<span class="signal '+(pass?'pass':'')+'" aria-label="'+(pass?'Condition met':'Condition unmet')+'">'+(pass?icon('check'):'!')+'</span>'+topic+' <span class="dim">'+expr+'</span>';
}
const stepsVisible=() => !$('steps').hidden;
let animated=true;
const demoRate=()=>state.index===0?Number($('playbackRate').value):1;
const effects=new Map();
const lastFlip=new WeakMap();
function finishEffects(){
 for(const effect of effects.values())effect.cancel();
 effects.clear();
}
function flourish(el,frames,duration,delay=0,rate=animation?demoRate():1){
 const effect=el.animate(frames,{duration,delay,fill:'backwards',easing:'ease-in-out'});
 if(el.id!=='pressureFactor')effect.playbackRate=rate;
 effects.set(el,effect);
 effect.onfinish=effect.oncancel=()=>{
  if(effects.get(el)===effect)effects.delete(el);
 };
}
// The expression and its accessible name change on the same update as the
// indicators. Only the departing factor lingers briefly for the visual effect.
function showTerm(id,show,playEffect){
 const el=$(id);
 const wasVisible=el.getAttribute('aria-hidden')!=='true';
 if(wasVisible===show)return false;
 effects.get(el)?.cancel();
 const animate=playEffect&&animated&&!reducedMotion.matches&&el.animate;
 const width=animate&&!show?el.offsetWidth:0;
 el.setAttribute('aria-hidden',!show);
 if(!animate)return false;
 if(show){
  flourish(el,[{width:'0px',opacity:0,transform:'rotateX(75deg)'},{width:el.offsetWidth+'px',opacity:1,transform:'none'}],230);
 }else if(width){
  // A quick reversal must not cause a succession of flashes.
  const now=performance.now();
  if(now-(lastFlip.get(el)??-Infinity)<450)return false;
  lastFlip.set(el,now);
  const size=width+'px';
  flourish(el,[
   {visibility:'visible',width:size,opacity:1,transform:'perspective(340px) rotateX(0)'},
   {visibility:'visible',width:size,opacity:1,textShadow:'0 0 9px currentColor',color:'#fff',transform:'perspective(340px) rotateX(-18deg)',offset:.28},
   {visibility:'visible',width:size,opacity:0,transform:'perspective(340px) rotateX(105deg)',offset:.68},
   {visibility:'hidden',width:'0px',opacity:0}
  ],420);
  return true;
 }
 return false;
}
function showStep(before,after,advance,playEffect){
 if($(before).hidden===advance)return;
 effects.get(advance?$(before):$(after))?.cancel();
 $(before).hidden=advance;$(after).hidden=!advance;
 const next=advance?$(after):$(before);
 if(playEffect&&animated&&!reducedMotion.matches&&next.animate){
  flourish(next,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],280);
 }
}
// The probe selects when to illustrate a derivation. The substitutions
// themselves follow from the stated assumptions, independent of the sliders.
function illustrate(id,applicable,playEffect){
 const panel=$(id),ready=!animated||applicable;
 if(panel.classList.contains('ready')===ready)return;
 panel.classList.toggle('ready',ready);
 traceTerms(panel,ready&&animated&&playEffect);
}
const highlight=[
 {color:'#ccd2e4',transform:'none'},
 {color:'#fff',transform:'translateY(-2px) scale(1.07)',textShadow:'0 0 8px currentColor',offset:.48},
 {transform:'none'}
];
function termFrames(term){
 if(term.classList.contains('cancel'))return [
  {backgroundSize:'0% 100%',opacity:1},
  {backgroundSize:'100% 100%',opacity:1,offset:.65},
  {backgroundSize:'100% 100%',opacity:.72}
 ];
 // A substitution overlays both faces in the same grid cell. Only the
 // resulting expression remains in the accessible equation or at rest.
 if(term.hasAttribute('aria-hidden'))return [
  {opacity:1,color:'#ccd2e4',transform:'none'},
  {opacity:1,color:'#fff',transform:'perspective(300px) rotateX(-20deg)',offset:.22},
  {opacity:0,transform:'perspective(300px) rotateX(-90deg)',offset:.45},
  {opacity:0}
 ];
 if(term.classList.contains('substitute'))return [
  {opacity:0,transform:'perspective(300px) rotateX(90deg)'},
  {opacity:0,transform:'perspective(300px) rotateX(90deg)',offset:.43},
  {opacity:1,color:'#fff',textShadow:'0 0 8px currentColor',transform:'perspective(300px) rotateX(-10deg)',offset:.75},
  {opacity:1,transform:'none'}
 ];
 return highlight;
}
function traceTerms(panel,playEffect,rate=animation?demoRate():1){
 for(const term of panel.querySelectorAll('[data-step]')){
  effects.get(term)?.cancel();
  if(!playEffect||reducedMotion.matches||!term.animate)continue;
  flourish(term,termFrames(term),170,(Number(term.dataset.step)-1)*85,rate);
 }
}
for(const panel of document.querySelectorAll('.reduction')){
 panel.querySelector('.replay').onclick=()=>traceTerms(panel,true,state.index===0?demoRate():.25);
}
// Near one, show the small difference supplied by the model instead of
// rounding to 1 or recovering it by subtracting nearly equal numbers.
function rateFactor(value,lag){
 return lag>0&&lag<.00001?'(1 − '+fmt(lag,4)+')':number(value,7);
}
function liveCalculations(x,playEffect){
 const field=animated&&x.weak,motion=animated&&x.slow;
 const dropGravity=field&&x.u>0,dropSpeed=motion&&x.speedLag>0;
 const approximate=dropGravity||dropSpeed;
 const leavingGravity=showTerm('clockGravity',!field,playEffect);
 const leavingMotion=showTerm('clockMotion',!motion,playEffect);
 showTerm('hoverGravity',!field,playEffect);
 const unit=$('clockUnit');
 unit.hidden=!(field&&motion);
 if(unit.hidden)effects.get(unit)?.cancel();
 else if(leavingGravity||leavingMotion){
  flourish(unit,[{opacity:0},{opacity:0,offset:.6},{opacity:1}],420);
 }
 $('clockSign').textContent=approximate?'≈':'=';
 $('hoverSign').textContent=dropGravity?'≈':'=';
 const factors=[];
 if(!field)factors.push('square root of one minus two G M over r c squared');
 if(!motion)factors.push('square root of one minus the squared speed ratio');
 $('clockEquation').setAttribute('aria-label','Probe clock rate '+(approximate?'is approximately ':'equals ')+(factors.join(' times ')||'one'));
 $('hoverEquation').setAttribute('aria-label','Hover acceleration '+(dropGravity?'is approximately ':'equals ')+
  'G M over r squared'+(field?'':' divided by the square root of one minus two G M over r c squared'));
 const lapse=rateFactor(x.lapse,x.gravityLag);
 $('clockFactors').innerHTML=lapse+' × '+rateFactor(x.motion,x.speedLag)+' ≈';
 $('clockRate').innerHTML=rateFactor(x.lapse*x.motion,x.lag)+' s/s';
 $('combinedLag').innerHTML='Lag '+duration(x.lag)+'/s';
 $('fieldLag').innerHTML=duration(x.gravityLag)+'/s';
 $('motionLag').innerHTML=duration(x.speedLag)+'/s';
 $('hoverFactors').innerHTML=fmt(x.aN,6)+' ÷ '+lapse+' ≈';
 $('hoverRate').innerHTML=fmt(x.aGR,6)+' m/s²';
 $('hoverCorrection').innerHTML=x.difference===null?'Difference undefined at zero gravity':
  fmt(100*x.difference,4)+'% above Newton’s prediction';
}
function lesson(s,x,playEffect=false){
 const {weak,slow,u}=x,empty=isVacuumExample(s);
 const stage=!weak?0:!slow?1:2;
 showStep('sourceStep','poissonStep',!animated||weak,playEffect);
 showStep('potentialStep','forceStep',!animated||stage===2,playEffect);
 illustrate('fieldSteps',weak,playEffect);
 illustrate('forceSteps',weak&&slow,playEffect);
 const force=$('forceSteps');
 if(force.classList.contains('slow')!==(!animated||slow)){
  force.classList.toggle('slow',!animated||slow);
  const leading=force.querySelector('[data-speed-term]');
  effects.get(leading)?.cancel();
  if(playEffect&&animated&&slow&&!weak&&!reducedMotion.matches&&leading.animate)flourish(leading,highlight,420);
 }
 liveCalculations(x,playEffect);
 for(let i=0;i<3;i++){
  $('part'+i).className='part '+(i===stage?'current':i<stage?'done':'');
 }
 document.querySelectorAll('.flow').forEach((el,i)=>el.classList.toggle('lit',stage>i));
 $('weakCheck').innerHTML=check(weak,'Weak field','GM/(rc²) = '+fmt(u,4));
 $('slowCheck').innerHTML=check(slow,'Slow motion','(v/c)² = '+fmt(s.b*s.b,4));
 let note;
 if(empty)note=slow?'No source here. Both theories give zero gravity.':'Gravity is zero. Motion alone slows the clock.';
 else if(!weak&&!slow)note='Move farther away and slow the probe to reach Newton’s limit.';
 else if(!weak)note='The probe is slow. Move farther out to weaken the field.';
 else if(!slow)note='The field is weak. Slow the probe for Newtonian motion.';
 else note='Both conditions hold. Newton’s law is a good approximation here.';
 if($('status').textContent!==note)$('status').textContent=note;
 if(stepsVisible()){
  $('weakNote').innerHTML=empty?'Flat space is one vacuum solution. In the vacuum around a black hole, curvature can persist even where ρ = 0.':
   'Here GM/(rc²) = '+fmt(u,4)+'. '+(weak?'The exterior field is weak at the probe.':'The weak-field expansion is unreliable at the precision used here.')+(s.index<2?' A distant probe can see a Newtonian field even when the source itself is highly relativistic.':'');
  $('forceNote').innerHTML='For a 1 kg probe, Newton predicts <b>'+fmt(x.aN,5)+' N</b>. '+(empty?'There is no central mass.':stage===2?'This is the leading approximation at your settings.':'At your settings the slow-motion, weak-field limit is not satisfied.');
 }
}
function actionButton(){
 $('demoSpeed').hidden=state.index!==0||reducedMotion.matches;
 const atEnd=state.r>=measure(state).upper*(1-1e-10)&&state.b===0&&!isVacuumExample(state);
 const fastTrial=(isVacuumExample(state)&&measure(state).slow)||atEnd;
 const info=animation?['pause','Pause transition']:saved?['reset','Restore previous settings']:fastTrial?['play','Try a fast probe']:['play','Approach Newtonian limit'];
 const btn=$('limitBtn');if(btn.lastElementChild.textContent!==info[1])btn.innerHTML=icon(info[0])+'<span>'+info[1]+'</span>';
}
function cameraReadout(s,x){
 const empty=isVacuumExample(s);
 $('sky').classList.toggle('probe',probeView);
 $('overviewBtn').setAttribute('aria-pressed',!probeView);
 $('probeBtn').setAttribute('aria-pressed',probeView);
 $('cameraRead').hidden=empty;
 if(empty)return 'No central body.';
 $('positionLabel').textContent=x.altitude===null?'Radius':'Altitude';
 const value=x.altitude===null?fmt(s.r/x.rs,5)+' rₛ':altitudeText(x.altitude);
 $('positionNow').innerHTML=value;
 const position=plain(value)+(x.altitude===null?' from center':' above surface');
 $('cameraRead').setAttribute('aria-label','Explain camera and probe position, '+position);
 if(!probeView)return 'Overview. Probe marker at '+position+'.';
 $('subTitle').textContent=(s.index===0?'Shadow diameter ':'Apparent diameter ')+apparentSize(x);
 return 'Probe view looking inward, '+position+'. '+$('subTitle').textContent+'.';
}
function fieldReadouts(x,position){
 const {curvature,tides}=overlays;
 $('fieldBar').hidden=!curvature&&!tides;
 $('curvatureRead').hidden=!curvature;
 $('tideControls').hidden=!tides;
 let description=overlays.grid?'Schematic grid depth follows GM/(rc²).':'Grid hidden.';
 if(curvature){
  const value=fmt(x.kretschmann)+' m⁻⁴';
  $('curvatureNow').innerHTML='K = '+value;
  $('legend').hidden=!x.kretschmann;
  if(x.kretschmann)$('heatMarker').style.left=heatPosition(Math.log10(x.kretschmann))+'%';
  description+=x.kretschmann?' Heatmap of spacetime curvature. K at the probe is '+plain(value)+', falling as 1/r⁶.':' Zero curvature everywhere.';
 }
 if(tides){
  const value=fmt(x.radialTide)+' s⁻²';
  $('tideNow').innerHTML=value;
  const button=$('tideMotion'),label=(tidePaused?'Play':'Pause')+' tidal particles';
  button.hidden=!x.radialTide;
  if(button.title!==label){
   button.title=label;button.setAttribute('aria-label',label);
   button.innerHTML=icon(tidePaused?'play':'pause');
  }
  description+=x.radialTide?' Particle rings stretch radially and compress sideways. Radial acceleration per metre of separation is '+plain(value)+'.':' Particle rings stay circular in flat spacetime.';
 }
 scene.setAttribute('aria-label',$('bodyName').textContent+'. '+position+' '+$('fieldBadge').textContent+'. '+description);
}
function update(playEffect=false){
 const s=state,x=measure(s),p=x.src,empty=isVacuumExample(s),ns=s.index===1;
 const narrow=$('results').clientWidth<490;
 const metric=n=>narrow?n.replace(' × ','×'):n;
 $('bodyName').textContent=p.name;
 let sub=p.label;
 if(ns)sub=s.f?'Spin '+s.f+' Hz · 12 km radius':'Nonrotating · 12 km radius';
 if(s.index>=2&&!empty&&s.mass!==1){
  $('bodyName').textContent=['','','Sun-sized star','Earth-sized planet','Moon-sized body'][s.index];
  sub='Fixed radius · '+distance(p.radius,5);
 }
 $('subTitle').innerHTML=sub;
 $('fieldBadge').textContent=empty?'Zero field':x.weak?'Weak field':x.u<.05?'Intermediate field':'Strong field';
 $('fieldBadge').classList.toggle('weak',x.weak);
 fieldReadouts(x,cameraReadout(s,x));
 $('mBox').hidden=$('rBox').hidden=empty;$('voidGuide').hidden=!empty;$('sBox').hidden=!ns;
 if(!empty){
  const unit=' '+p.unit;
  slider('m',Math.log(s.mass/p.min)/Math.log(p.max/p.min),number(s.mass,4)+unit,p.min+unit,p.max+unit,number(s.mass,4)+' '+(s.index===3?'Earth masses':s.index===4?'lunar masses':'solar masses'));
  slider('r',Math.log10(s.r/x.lower)/6,distance(s.r,5),s.index===0?'1.05 rₛ':'Surface',s.index===0?'1.05 million rₛ':'1 million radii');
  $('mNow').title=plain(fmt(x.gm/G,5)+' kg');
  $('rNow').title=plain(s.index===0?fmt(s.r/x.rs,5)+' Schwarzschild radii':fmt(s.r/p.radius,5)+' source radii');
 }
 slider('v',Math.cbrt(s.b/.99),speed(s.b),undefined,undefined,number(s.b*c/1000,5)+' kilometers per second');
 $('vNow').title=plain(fmt(s.b*c/1000,5)+' km/s');
 if(ns){
  slider('s',s.f/500,s.f+' Hz');
  $('dragRate').innerHTML='Frame dragging ≈ '+fmt(x.dragHz)+' Hz';
 }
 $('lag').innerHTML=duration(x.lag)+'/s';
 $('newton').innerHTML=metric(fmt(x.aN,4,1e4))+' <small>m/s²</small>';
 $('relativity').innerHTML=metric(fmt(x.aGR,4,1e4))+' <small>m/s²</small>';
 $('delta').innerHTML=empty?'—':(narrow&&100*x.difference<.001?'':'+')+metric(fmt(100*x.difference,narrow&&100*x.difference<.001?3:4,1e5,.001))+'%';
 $('delta').className='value '+(empty?'zero':x.weak?'good':'');
 $('model').textContent=empty?'Flat spacetime with Λ = 0. The distant stars are illustrative.':ns?'Hover and clock values use a spherical approximation. Spin changes the frame-dragging estimate.':s.index===0?'Schwarzschild exterior. The grid illustrates field strength and is not to scale.':'Spherical exterior at a fixed body radius. Rotation and nearby masses are omitted.';
 lesson(s,x,playEffect);actionButton();draw(s,x);
}
function stop(){
 if(animation){cancelAnimationFrame(animation);finishEffects()}
 animation=null;
}
function play(){
 if(animation){stop();update();return}
 if(saved){finishEffects();state=saved;saved=null;update();return}
 const a={...state},b=targetState(a);
 if(a.r===b.r&&a.b===b.b)b.b=.9;
 if(animated){
  // Reveal the changing expressions without scrolling past Pause.
  const below=document.querySelector('.calculations').getBoundingClientRect().bottom+12-innerHeight;
  const room=$('limitBtn').getBoundingClientRect().top-12;
  if(below>0&&room>0)window.scrollBy({top:Math.min(below,room),behavior:reducedMotion.matches?'instant':'smooth'});
 }
 saved=a;
 // Accumulate playback time so a speed change never moves the probe backwards.
 let last=performance.now(),elapsed=0;
 function frame(now){
  elapsed+=Math.max(0,now-last)*demoRate();
  last=Math.max(now,last);
  const t=reducedMotion.matches?1:Math.min(1,elapsed/2800);
  state=t>=1?b:interpolate(a,b,Math.max(0,t));
  animation=t>=1?null:requestAnimationFrame(frame);update(true);
 }
 animation=requestAnimationFrame(frame);actionButton();
}
function change(id){
 const input=$(id),step=input.valueAsNumber,steps=Number(input.max);
 stop();saved=null;
 if(id==='m'){
  state.mass=massAtStep(examples[state.index],step,steps);
  const {lower,upper}=limits(state.index,state.mass);
  state.r=Math.max(lower,Math.min(upper,state.r));
 }else if(id==='r'){
  state.r=limits(state.index,state.mass).lower*10**(6*(step/steps));
 }else if(id==='v')state.b=speedAtStep(step,steps);
 else if(id==='s')state.f=step;
 update(true);
}
for(const id of ['m','r','v','s'])$(id).addEventListener('input',()=>change(id));
// Refresh the full-resolution texture after a drag.
for(const event of ['pointerup','pointercancel'])$('r').addEventListener(event,()=>draw(state,measure(state)));
function pressureExperiment(playEffect=false){
 const p=$('pressure'),w=Number(p.value)/900,density=$('density'),rho=10**(Number(density.value)/100);
 const data=fluid(rho,w);
 const omit=animated&&w===0;
 showTerm('pressureFactor',!omit,playEffect);
 $('pressureEquation').setAttribute('aria-label','Rest frame time component of the Ricci tensor equals four pi G rho over c squared'+
  (omit?'':' times the quantity one plus three w'));
 $('pressureFactors').innerHTML=fmt(fluid(rho,0).curvature,5)+' × '+number(1+3*w,6);
 $('pressureResult').innerHTML='≈ '+fmt(data.curvature,5)+' m⁻²';
 density.style.setProperty('--progress',(Number(density.value)+900)/27+'%');
 $('rhoNow').innerHTML=fmt(rho,3,1e5)+' kg/m³';density.setAttribute('aria-valuetext',plain($('rhoNow').innerHTML));
 $('fluidData').innerHTML=sample('Energy density ρc²',fmt(data.energy,4)+' J/m³')+sample('Pressure p',fmt(data.pressure,4)+' Pa')+sample('Curvature R<sub>0̂0̂</sub>',fmt(data.curvature,4)+' m⁻²');
 $('pNow').textContent=w===1/3?'⅓':number(w,4);
 p.style.setProperty('--progress',p.value/3+'%');p.setAttribute('aria-valuetext',$('pNow').textContent);
 $('pEffect').textContent=w===0?'At zero pressure, the multiplier is 1. Only the energy density contributes.':'Pressure increases the time component of the Ricci tensor by '+number(300*w,4)+'% at this density.';
}
$('pressure').oninput=()=>pressureExperiment(true);$('density').oninput=()=>pressureExperiment();
function equationMode(on){
 if(animated===on)return;
 finishEffects();
 animated=on;
 $('animatedBtn').setAttribute('aria-pressed',on);
 $('staticBtn').setAttribute('aria-pressed',!on);
 lesson(state,measure(state));pressureExperiment();
}
$('animatedBtn').onclick=()=>equationMode(true);
$('staticBtn').onclick=()=>equationMode(false);
$('resetBtn').onclick=()=>pick(state.index);
$('playbackRate').onchange=()=>{
 if(!animation)return;
 for(const [el,effect] of effects){
  if(el.id!=='pressureFactor')effect.updatePlaybackRate(demoRate());
 }
};
$('limitBtn').onclick=play;
$('overviewBtn').onclick=()=>{probeView=false;update()};
$('probeBtn').onclick=()=>{probeView=true;update()};
for(const [key,id] of Object.entries({grid:'meshBtn',curvature:'curvatureBtn',tides:'tidesBtn'})){
 $(id).onclick=()=>{
  overlays[key]=!overlays[key];
  $(id).setAttribute('aria-pressed',overlays[key]);update();
 };
}
$('tideMotion').onclick=()=>{tidePaused=!tidePaused;update()};
reducedMotion.addEventListener('change',()=>{
 finishEffects();
 tidePaused=reducedMotion.matches;
 if(tidePaused)tidePhase=releaseEnd;
 update();
});
$('stepsBtn').onclick=()=>{
 finishEffects();
 const show=!stepsVisible();$('steps').hidden=!show;$('stepsBtn').setAttribute('aria-expanded',show);
 $('stepsBtn').firstElementChild.textContent=show?'Hide derivation':'Show derivation';
 lesson(state,measure(state));
 if(show)$('eqHead').scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
};
$('fullBtn').hidden=!document.fullscreenEnabled;
$('fullBtn').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{showDialog('Fullscreen unavailable','<p>Your browser blocked fullscreen. Open this page in its own browser tab and try again.</p>')}
};
document.addEventListener('fullscreenchange',()=>{
 const fs=!!document.fullscreenElement;$('fullBtn').innerHTML=icon(fs?'contract':'expand');
 $('fullBtn').setAttribute('aria-label',fs?'Exit fullscreen':'Enter fullscreen');$('fullBtn').title=fs?'Exit fullscreen':'Fullscreen';
});
function showDialog(title,content){
 $('helpTitle').textContent=title;$('helpText').innerHTML=content;$('help').showModal();$('help').scrollTop=0;
}
$('closeBtn').onclick=()=>$('help').close();
$('help').addEventListener('click',e=>{
 if(e.target!==$('help'))return;
 const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('help').close();
});
const sample=(label,value)=>'<div class="sample"><span>'+label+'</span><span>'+value+'</span></div>';
function clock(){
 stop();actionButton();
 const x=measure(state);
 showDialog('The probe’s clock',
  '<p>During one second on a stationary clock far from the source, how much proper time passes on the moving probe? The display reports the shortfall, recomputed at the current radius and speed.</p>'+
  '<div class="formula">dτ/dt = √(1 − 2u) √(1 − β²)</div>'+
  '<p>The field strength is u = GM/(rc²). The speed ratio β = v/c is measured by a local observer hovering at that radius. The first factor comes from gravity and the second from motion.</p>'+
  sample('Local speed',fmt(state.b*c/1000,5)+' km/s')+sample('Gravity alone',duration(x.gravityLag)+'/s')+sample('Motion alone',duration(x.speedLag)+'/s')+
  sample('Combined lag',duration(x.lag)+'/s')+sample('Probe clock rate',number(x.lapse*x.motion,14)+' s/s')+
  '<p class="callout">The rate factors multiply. Changing speed changes this clock reading while the stationary hover comparison stays fixed.</p><p>The clock rate is instantaneous. We do not assume a circular orbit. For a spinning star this uses the spherical background only.</p>');
}
function comparison(){
 stop();actionButton();
 const s=state,x=measure(s);
 showDialog('How hard is it to hover?',
  '<p>Imagine a rocket holding its position above the source. Its accelerometer reads the outward thrust per kilogram needed to stay there. An accelerometer in free fall reads zero.</p>'+
  '<div class="formula">a<sub>N</sub> = GM/r² &nbsp;&nbsp; a<sub>GR</sub> = a<sub>N</sub> / √(1 − 2u)</div>'+
  '<p>Here u = GM/(rc²). These are magnitudes. For small u the ratio a<sub>GR</sub>/a<sub>N</sub> ≈ 1 + u. The percentage shown is 100 × (a<sub>GR</sub> − a<sub>N</sub>)/a<sub>N</sub>.</p>'+
  sample('Source mass',fmt(x.gm/G,6)+' kg')+(x.gm?sample('Radius from center',distance(s.r,7)):'')+
  (s.index===0?sample('Horizon radius rₛ',distance(x.rs,6))+sample('Position',fmt(s.r/x.rs,5)+' rₛ'):'')+
  sample('Newtonian prediction',fmt(x.aN,12)+' m/s²')+sample('Schwarzschild hover',fmt(x.aGR,12)+' m/s²')+
  sample('Extra acceleration',fmt(x.aN*(x.difference||0),5)+' m/s²')+
  '<p class="callout">'+(x.gm?'The difference is specific to hovering. Other observables have different relativistic corrections.':'With zero source mass both accelerations vanish. A percentage difference would divide by zero.')+'</p><p>The formula assumes a nonrotating spherical exterior. For a neutron star it serves as a reference, with the spin effect reported separately.</p>');
}
$('clockRead').onclick=clock;
$('cameraRead').onclick=()=>{
 stop();actionButton();
 const x=measure(state),bh=state.index===0,ns=state.index===1;
 showDialog('Probe position and view',
  '<p><b>Overview</b> places the probe on a compressed distance scale. <b>Probe view</b> looks straight toward the center from the selected radius through a camera with a fixed 110° vertical field of view.</p>'+
  sample('Distance from center',distance(state.r,7))+
  (bh?sample('Horizon radius',distance(x.rs,6))+sample('Position',fmt(state.r/x.rs,6)+' rₛ'):
   sample('Surface radius',distance(x.src.radius,6))+sample('Altitude above surface',altitudeText(x.altitude)))+
  sample(bh?'Shadow diameter':'Apparent diameter',apparentSize(x))+
  (bh?'<p class="callout">A black hole has no material surface. The camera shows its shadow against an illustrative glow. At the photon sphere (1.5 rₛ) the shadow spans 180°. Closer in, it covers more than half the sky.</p>':
   '<p class="callout">Altitude is r − R, the difference between the probe and surface radii. At zero altitude the surface spans 180° and fills the inward view. The close-up detail is illustrative.</p>')+
  (bh||ns?'<p>Light bending sets the apparent edge for a stationary camera. The half-angle α satisfies</p>'+
   '<div class="formula">sin α = (b/r) √(1 − rₛ/r)</div>'+
   (bh?'<p>The critical impact parameter is b = 3√3 rₛ / 2. Inside the photon sphere we take the angle above 90°.</p>':
    '<p>The grazing ray has b = R / √(1 − rₛ/R). The calculation uses the spherical exterior and omits spin corrections.</p>'):
   '<p>The angular diameter of a sphere of radius R follows from the two tangent rays.</p><div class="formula">θ = 2 arcsin(R/r)</div>')+
  '<p>The camera uses the local stationary frame. Changing probe speed affects the clock. The grid, heatmap and tidal rings are diagrams with their own scales. Turn them off for a clear view.</p>');
};
$('curvatureRead').onclick=()=>{
 stop();actionButton();
 const x=measure(state);
 showDialog('Spacetime curvature',
  '<p>The heatmap shows the Kretschmann scalar K. It combines the components of spacetime curvature into a single measurement that all observers at the same event agree on.</p>'+
  '<div class="formula">K = 48(GM)² / (c⁴r⁶)</div>'+
  (x.gm?
   '<p>The solid circle marks the probe distance r. Each dashed circle is ten times farther from the center than the last. The colors use the same logarithmic scale for every source. The white marker on the scale shows K at the probe.</p>'+
   [1,10,100].map(factor=>sample('K at '+(factor===1?'r':factor+'r'),fmt(exteriorField(x.gm,state.r*factor).kretschmann,4)+' m⁻⁴')).join('')+
   '<p class="callout">Double the distance from the center. The potential magnitude halves, the tidal strength falls to ⅛ and K falls to 1/64 of its original value.</p>':
   '<p class="callout">In empty space K is zero everywhere. Zero has no logarithm, so the heatmap and color scale are hidden.</p>')+
  '<p>The calculation uses the spherical Schwarzschild exterior. The map starts at r and fades outward. The illustration inside the circle is schematic. Spin and probe speed do not enter this calculation.</p>');
};
$('tideRead').onclick=()=>{
 stop();actionButton();
 const x=measure(state),earth=measure(initialState(3));
 showDialog('Tidal forces in free fall',
  '<p>Imagine releasing a ring of particles at rest relative to one another. In a frame falling radially with the center of the ring, the particles stretch apart along the radius and move together sideways. This relative acceleration is called geodesic deviation.</p>'+
  '<div class="formula">a<sub>radial</sub> / ℓ = 2GM/r³<br>a<sub>sideways</sub> / ℓ = −GM/r³</div>'+
  '<p>These readings give the initial relative acceleration for two particles one metre apart.</p>'+
  sample('Along the radius',fmt(x.radialTide,4)+' m/s²')+
  sample('Across the radius',fmt(x.transverseTide,4)+' m/s²')+
  sample('Stretch compared with Earth’s surface',fmt(x.radialTide/earth.radialTide,4)+' ×')+
  (x.gm?'<p class="callout">Each ring samples the same distance r. The dotted circle marks its starting shape. The animation repeats a short release with a logarithmically scaled stretch so you can see even weak tides. Use the readings to compare physical strengths.</p>':
   '<p class="callout">In flat spacetime there is no tidal acceleration, so the rings keep their shape.</p>')+
  '<p>The values use a spherical exterior. The animation shows local changes in separation with the field held fixed. Its timing is illustrative and independent of the probe speed and star spin.</p>');
};
document.querySelectorAll('[data-help]').forEach(el=>el.onclick=comparison);
$('guideBtn').onclick=()=>showDialog('Field guide',
 '<h3>Look down from the probe</h3><p>Choose <b>Earth</b> and locate the mint probe marker in <b>Overview</b>. Switch to <b>Probe view</b> and move the distance slider slowly outward from the surface. Watch the globe shrink as altitude increases. Tap the altitude or radius above the scene for the camera geometry.</p>'+
 '<p>At large distances a small reticle marks the center. Switch between views at any time, including during the Newtonian limit transition. Both views share the same probe settings.</p>'+
 '<h3>Take a trip away from a black hole</h3><p>Select <b>Black hole</b> and press <b>Approach Newtonian limit</b>. The default ¼× speed gives you 11.2 seconds to watch the probe move outward and slow down at fixed source mass. The gravity factors disappear from the clock and hover equations first. The motion factor drops out when the probe slows enough.</p>'+
 '<p>Change <b>Demo speed</b> at any time to adjust playback and the equation flips. The probe settings at each step stay the same. With reduced motion enabled, the lab goes straight to the final settings.</p>'+
 '<h3>Separate speed from gravity</h3><p>Select <b>Earth</b> and increase the probe speed. The hover values still agree closely, but the probe clock loses time. Tap the clock or any acceleration reading for the math.</p>'+
 '<h3>Explore stellar rotation</h3><p>Choose <b>Neutron star</b> and adjust its spin. The frame-dragging rate estimates how quickly local inertial frames rotate relative to distant stars. Double the distance to reduce this rate by a factor of eight.</p>'+
 '<h3>Compare curvature and tides</h3><p>Switch on <b>Curvature</b> for a heatmap and <b>Tides</b> for rings of freely falling particles. Each works independently of the <b>Grid</b>. Tap a reading below the scene for the equations. Use the pause button to inspect a ring as it stretches.</p>'+
 '<p>Compare <b>Earth</b> and the <b>Sun</b> at their surfaces. The Sun has stronger surface gravity, yet the relative acceleration across a metre is nearly four times greater on Earth. Try <b>Empty space</b> to see what happens when curvature vanishes.</p>'+
 '<h3>How to read the controls</h3><p>M☉, M⊕ and M☾ are the masses of the Sun, Earth and Moon. Mass and radius use logarithmic scales. We keep the probe outside the surface or at least 1.05 Schwarzschild radii from a black hole’s center. Changing mass can move that boundary.</p>'+
 '<p>Probe speed is local, with extra control near zero. The transition illustrates a sequence of settings. It does not integrate a physical trajectory.</p>'+
 '<h3>Follow the equations</h3><p><b>Animated</b> starts on. Follow arrow 1 to see the source and curvature give Poisson’s equation. Arrow 2 uses the slow probe and spherical field to give Newton’s law. Use <b>Replay</b> to repeat either completed step without moving the probe. <b>Static</b> shows all terms at the same settings.</p>'+
 '<p>Try the reverse order. Reset the black hole and set speed to zero. The motion factor disappears, but the gravity factors remain until you pass 500 Schwarzschild radii. The numbers include the corrections throughout.</p>'+
 '<p>Open <b>Show derivation</b> for the full calculation on a small screen. In the separate fluid sample, set the pressure ratio to zero. The multiplier 1 + 3w becomes 1. Moving the probe leaves that sample unchanged.</p>'+
 (location.protocol==='file:'?'':'<a href="gravity-lab.html" download="gravity-lab.html" class="primary" style="display:flex;text-decoration:none" id="saveBtn">'+icon('download')+'Save offline copy</a>'));
$('sourceBtn').onclick=()=>showDialog('Model & sources',
 '<h3>What the sliders represent</h3><p>Einstein’s field equation relates tensors. The mass sets the exterior geometry, radius chooses a measurement point and probe speed enters the motion and clock equations. The probe is too small to change the geometry. G and c are constants. The density and pressure controls in the derivation act directly on a separate perfect-fluid source.</p>'+
 '<h3>Where Newton’s law works</h3><p>We highlight a weak field at GM/(rc²) &lt; 10⁻³ and slow motion at (v/c)² &lt; 10⁻³. These are teaching thresholds for small expansion parameters. The accuracy you need depends on what you measure. A field with GM/(rc²) ≥ 0.05 is labeled strong.</p>'+
 '<p>We assume a steady, isolated source, neglect Λ and use the leading spherical field. The derivation through matter also assumes small stresses and slow source motion. Far from a compact object the same leading exterior potential follows by expanding the exterior metric, even if the interior is relativistic. Vacuum alone does not imply flat spacetime.</p>'+
 '<h3>What the images mean</h3><p>Overview compresses distances so the probe and source stay visible. Probe view uses a rectilinear camera in the local static frame. It looks inward with a 110° vertical field of view. The camera ignores aberration from probe motion. The horizontal field depends on the screen shape.</p>'+
 '<p>Earth, Moon and Sun use geometric angular diameters. The neutron star uses Schwarzschild light bending from its surface to the camera. The black hole shows the angular extent of the Schwarzschild shadow. Background stars, the glow, plasma and close-up terrain are illustrative. At contact the inward rays meet the surface immediately, so the renderer uses a small sample patch for texture. The grid and other overlays keep their own schematic scales in both views.</p>'+
 '<h3>Curvature and tidal forces</h3><p>The heatmap uses the Kretschmann scalar K = 48(GM)²/(c⁴r⁶) in m⁻⁴. Both color and radial distance use logarithmic scales. Color saturates below 10⁻⁸⁴ m⁻⁴. The solid contour tracks the selected r as the illustration changes size.</p>'+
 '<p>In a radially falling frame the tidal accelerations per unit separation are +2GM/r³ along the radius and −GM/r³ in both transverse directions. The rings show one radial and one transverse direction. Each release starts with zero relative speed and uses the initial acceleration for a short time. We compress the range of amplitudes while preserving the two-to-one stretch and squeeze ratio. Both overlays omit spin corrections.</p>'+
 '<h3>Neutron-star approximation</h3><p>A 12 km star has an illustrative moment of inertia I = 0.35 MR² and spin frequency f. With J = 2πIf, our first-order estimate is ω ≈ 2GJ/(c²r³). The rate shown is ω/(2π). The grid twist is schematic. We omit deformation, higher spin orders and stellar structure. The clock and hover readouts retain the nonrotating Schwarzschild reference.</p>'+
 '<h3>Constants and examples</h3><p>We use c = 299,792,458 m/s, G = 6.67430 × 10⁻¹¹ m³ kg⁻¹ s⁻² and tabulated gravitational parameters GM. The default radii are 6,371 km for Earth, 1,737.4 km for the Moon and 695,700 km for the Sun. Adjusted masses at those radii are thought experiments.</p>'+
 '<h3>Further reading</h3><ul>'+
 [['https://inside.mines.edu/fs_home/aflourno/GR/Lecture18-%20General%20Relativity%20and%20the%20Newtonian%20Limit.pdf','Colorado School of Mines · The Newtonian limit'],
 ['https://www.physics.umd.edu/grt/taj/675a/notes.html','University of Maryland · Pressure and curvature'],
 ['https://www.astro.princeton.edu/~jeremy/ast520/heap.pdf','Princeton · Stationary observers in Schwarzschild spacetime'],
 ['https://ctqm.colorado.edu/~ajsh/courses/bh/schwp.html','University of Colorado · Schwarzschild clocks'],
 ['https://arxiv.org/abs/2105.07101','Perlick and Tsupko · Black hole shadows'],
 ['https://arxiv.org/abs/astro-ph/0201117','Beloborodov · Light bending near compact objects'],
 ['https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/','NASA · Blue Marble Earth map'],
 ['https://svs.gsfc.nasa.gov/4720/','NASA · CGI Moon Kit, Ernie Wright and the LRO science teams'],
 ['https://people.tamu.edu/~c-pope/GravPhys2023/grav-phys2023-part.pdf#page=134','Texas A&M · Kretschmann scalar'],
 ['https://sites.science.oregonstate.edu/physics/coursewikis/GGR/book/ggr/schwcon.html','Oregon State University · Tidal forces'],
 ['https://ssd.jpl.nasa.gov/astro_par.html','NASA JPL · Astrodynamic parameters'],
 ['https://ssd.jpl.nasa.gov/sats/phys_par/sep.html','NASA JPL · Satellite parameters'],
 ['https://heasarc.gsfc.nasa.gov/docs/nicer/science_nuggets/20240905.html','NASA NICER · Neutron-star scales'],
 ['https://iopscience.iop.org/article/10.3847/1538-4357/adba47','Astrophysical Journal · Slow rotation and moment of inertia']].map(([url,label])=>'<li><a target="_blank" rel="noopener noreferrer" href="'+url+'">'+label+'</a></li>').join('')+'</ul>');
window.addEventListener("resize",()=>update());
pick(0);
