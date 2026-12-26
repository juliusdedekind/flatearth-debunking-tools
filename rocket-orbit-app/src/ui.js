import {createElement,Activity,ArrowLeft,BookOpen,Check,ChevronDown,ChevronUp,Clapperboard,Clock3,Columns2,Flag,Fuel,Gauge,Layers,Link2,MapPin,Maximize,Minus,Mountain,Orbit,Pause,Play,Plus,Rocket,RotateCcw,Scan,Settings,SlidersHorizontal,Video,Volume2,VolumeX,X} from 'lucide'
import {DEG,ceiling,clamp} from './flight.js'
const icons={Activity,ArrowLeft,BookOpen,Check,ChevronDown,ChevronUp,Clapperboard,Clock3,Columns2,Flag,Fuel,Gauge,Layers,Link2,MapPin,Maximize,Minus,Mountain,Orbit,Pause,Play,Plus,Rocket,RotateCcw,Scan,Settings,SlidersHorizontal,Video,Volume2,VolumeX,X}
export function decorate(el=document) {
  for(const i of el.querySelectorAll('[data-i]')){
    const icon=createElement(icons[i.dataset.i])
    icon.classList.add('lucide');icon.setAttribute('aria-hidden','true')
    i.replaceWith(icon)
  }
}
export const icon=name=>'<i data-i="'+name+'"></i>'
export const nameOf=m=>m.globe?'Globe Earth':m.straight?'Flat · Straight up':'Flat · Curved ascent'
const fmt=(n,d=1)=>Number.isFinite(n)?n.toFixed(d):'—'
const km=n=>fmt(n/1000)+' km'
const speed=n=>fmt(n/1000,3)+' km/s'
const fuel=s=>Math.ceil(s.fuel/4980)
export const clock=t=>{
  const n=Math.floor(Math.abs(t)+(t<0?.999999:0))
  return 'T'+(t<0?'−':'+')+[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(v=>String(v).padStart(2,'0')).join(':')
}
const stage=(s,m)=>s.t<0?s.t===-10?'Pre-launch':'Countdown':s.age>=0?m.straight?'Embedded':'Destroyed':s.t<155?'Stage 1':s.t>=m.insertion?.t?'Coasting':'Stage 2'
export const metrics=[['Clock3','Mission time'],['Mountain','Altitude'],['Gauge','Velocity'],['Fuel','Fuel remaining'],['Layers','Flight stage']]
export function instrument(s,m) {
  return [clock(s.t),fmt(s.h/1000,2)+' <span>km</span>',fmt(s.speed,0)+' <span>m/s</span>',fuel(s)+'<span>%</span><em style="--fuel:'+fuel(s)+'%"></em>',stage(s,m)]
}
export function details(s,m) {
  const {impact:i,globe,straight}=m
  const hit=s.age>=0
  const values={
    'Mission time':clock(s.t),'Status':s.phase,'Stage':stage(s,m),'Altitude':km(s.h),
    'Ground speed':speed(s.speed),'Horizontal':speed(s.horizontal),'Vertical':speed(s.u),
    'Acceleration':fmt(s.accel)+' m/s²','Horizontal accel.':fmt(s.ax)+' m/s²',
    'G-load':fmt(s.gforce,2)+' g','Fuel remaining':fuel(s)+'%','Thrust':fmt(s.thrust/1000,0)+' kN',
    'Pressure':s.p.toPrecision(3)+' Pa','Air density':s.rho.toPrecision(3)+' kg/m³','Drag':fmt(s.drag/1000,2)+' kN',
    'Pitch':fmt(s.pitch)+'°','Downrange':km(s.x)
  }
  if(globe) {
    const o=s.orbit
    return {...values,'Circular speed':speed(o.required),'Inertial speed':speed(Math.hypot(s.u,s.v)),
      'Predicted path':o.perigee<0?'Suborbital':'Bound ellipse','Apogee':km(o.apogee),
      'Perigee':km(o.perigee),'Inclination':fmt(o.inc)+'°','Period':o.perigee>0?fmt(o.period/60)+' min':'—',
      'Insertion':s.t<m.insertion.t?'Pending':o.stable?'Verified':'Missed'}
  }
  return {...values,'Dome clearance':km(s.gap),'Dome height':km(ceiling(m.opts,s.x)),
    'Predicted impact':hit?'Contact':clock(i.t),'Impact velocity':hit?speed(i.speed):'—',
    'Impact angle':hit?fmt(Math.atan2(i.u,i.horizontal)/DEG)+'°':'—',
    'Dome integrity':hit?'Fractured':'Intact','Vehicle integrity':hit&&!straight?'Destroyed':'Intact',
    'Penetration':fmt(s.depth||0)+' m','Rocket status':hit?straight?'Immobilized':'Destroyed':s.t<0?'On pad':'In flight'}
}
export const rows=data=>Object.entries(data).map(([k,v])=>'<div class="row"><span>'+k+'</span><strong>'+v+'</strong></div>').join('')
export function summary(m) {
  let title,data
  if(m.globe){
    const s=m.insertion
    title=s.stable?'Stable orbit achieved':'Orbital insertion missed'
    data={'Insertion altitude':km(s.h),'Orbital velocity':speed(Math.hypot(s.u,s.v)),'Period':fmt(s.period/60)+' min','Apogee':km(s.apogee),'Perigee':km(s.perigee),'Inclination':fmt(s.inc)+'°'}
    if(!s.stable)data.Reason='Outside target band'
  } else if(m.straight) {
    title='Rocket stuck in firmament'
    data={Rocket:'Immobilized',Engine:'Fuel exhausted',Firmament:'Partially penetrated','Horizontal velocity':'0 m/s','Vertical velocity':'0 m/s',Insertion:'Unsuccessful'}
  } else {
    title='Firmament collision'
    data={Rocket:'Destroyed',Firmament:'Damaged','Impact speed':speed(m.impact.speed),'Maximum altitude':km(m.peak),'Distance traveled':km(m.distance),Insertion:'Unsuccessful'}
  }
  return {title,data,success:!!m.insertion?.stable}
}
export function lesson(s,m,prefs) {
  let title='Vertical ascent',body='The rocket rises vertically to clear the launch tower before turning downrange.'
  if(s.t>=m.insertion?.t){title='Free fall around Earth';body='Gravity is still pulling the spacecraft inward. Its sideways speed keeps the surface curving away beneath it. Everything aboard falls together, creating apparent weightlessness.'}
  else if(s.age>=0){title='A fictional collision';body=m.straight?'The hypothetical dome traps the rocket. Its engines keep burning until the fuel runs out.':'This assumed solid boundary interrupts the flight. No physical evidence supports such a dome.'}
  else if(s.t>280){title='Reaching space is only part of the flight';body='Horizontal speed raises the low point of the orbit. A path that still crosses Earth cannot sustain an orbit.'}
  else if(s.t>=187){title='Accelerating sideways';body='The fairing is gone. With much less atmospheric pressure, exhaust expands farther away from the nozzle.'}
  else if(s.t>=147){title='Staging';body='Discarding the empty booster removes mass. The second engine can accelerate the lighter vehicle more efficiently.'}
  else if(s.h>38000){title='Above the blue sky';body='Thinner air scatters less sunlight, making the sky darker. Exhaust spreads out under lower ambient pressure.'}
  else if(s.t>=m.maxQ.t-4){title='Max Q';body='Dynamic pressure peaks when the increasing speed can no longer offset the thinning air. Q equals half the air density times airspeed squared.'}
  else if(!m.straight&&s.pitch<90){title='Gravity turn';body='A small pitch toward the Atlantic lets gravity bend the rising flight path. Thrust builds the horizontal speed needed for orbit.'}
  else if(m.straight&&s.t>18){title='Straight up';body='This fictional mission skips the pitch maneuver. It gains height without building horizontal speed.'}
  const layer=s.h<11000?'Troposphere':s.h<50000?'Stratosphere':s.h<85000?'Mesosphere':'Thermosphere'
  return (prefs.learn?'<b>'+title+'</b>'+body:'')+(prefs.vectors?'<b>'+layer+'</b>Blue · velocity　Orange · gravity　Green · thrust　White · local axes':'')
}
export const guideHTML=`
<h3>Flat Earth · fictional satire</h3>
<p>The polar disk puts Antarctica at the rim. A hypothetical glass shell blocks the two routes. Straight up leaves the rocket jammed halfway through the shell. A curved ascent destroys the rocket. Neither mission releases water.</p>
<h3>Globe Earth · calculated flight</h3>
<p>A two-stage vehicle launches east from Florida. The model integrates thrust, fuel loss, gravity and drag in a plane inclined 28.61°. Orbital insertion requires a bound path with both ends 200–400 km above Earth. After cutoff, watch one unpowered orbit at 100×.</p>
<h3>Read the displays</h3>
<p>The main speed is relative to the rotating atmosphere in the flight plane. Telemetry also shows inertial speed and orbital elements. In Earth overview, orange marks the flown path, cyan the prediction and white the rocket. The dome height and flat flight path are exaggerated for visibility.</p>
<h3>Explore the scene</h3>
<p>Drag to rotate, Shift-drag to pan and scroll or pinch to zoom. Focus the scene to use arrows and +/−. Space pauses. Use the camera menu for a closer view. In comparisons, relinking time follows the globe clock.</p>
<p>In Engine view, compare the booster at 60 and 130 seconds. The exhaust fans out as ambient pressure falls. Its shape and color are illustrative and have no effect on thrust or trajectory.</p>
<h3>Assumptions and sources</h3>
<p>Earth is a sphere of radius 6,371 km. Gravity is μ/r². Drag is ½ρv²CᴅA with no wind. The air model uses fitted layers and an exponential tail. Guidance, fuel loads, visuals and launch timing are illustrative. The disk uses constant gravity, a simplified elliptical dome and a compressed final burn.</p>
<ul>
<li><a target="_blank" rel="noopener" href="https://ssd.jpl.nasa.gov/astro_par.html">JPL · gravity parameters</a></li>
<li><a target="_blank" rel="noopener" href="https://www.grc.nasa.gov/www/k-12/airplane/atmosmet.html">NASA Glenn · atmosphere</a> and <a target="_blank" rel="noopener" href="https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/">drag</a></li>
<li><a target="_blank" rel="noopener" href="https://spaceflightnow.com/2020/04/22/timeline-for-falcon-9-launch-of-starlink-satellites-4/">Falcon 9 · April 2020 launch timeline</a></li>
<li><a target="_blank" rel="noopener" href="https://github.com/shahar603/Telemetry-Data">Webcast telemetry · Demo-1</a></li>
<li><a target="_blank" rel="noopener" href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/">NASA · Blue Marble imagery</a></li>
</ul>`
