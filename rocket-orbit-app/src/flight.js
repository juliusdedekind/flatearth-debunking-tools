export const R = 6371000, MU = 3.98600435507e14, G = 9.80665
export const DEG = Math.PI / 180, LAT = 28.608 * DEG, LON = -80.604 * DEG, ROT = 7.292115e-5
export const DISK = Math.PI * R, SITE = (Math.PI/2 - LAT)*R
export const defaults = {height:100, thickness:65, strength:100, transparency:70, angle:90, turn:1, fov:43}
export const clamp = (n,a=0,b=1) => Math.min(b,Math.max(a,n))
export const mix = (a,b,f) => a + (b-a)*f
const groundSpin = ROT*Math.cos(LAT)
const fuel1 = 391000, fuel2 = 107000, dry1 = 37500, dry2 = 20100, fairing = 1750
const meco = 152, sep = 155, ses = 163, jettison = 187
const k1 = fuel1/meco, k2 = 280
export function atmosphere(h) {
  const z = Math.max(h,0)
  const temp = z<11000 ? 15.04-.00649*z : z<25000 ? -56.46 : -131.21+.00299*Math.min(z,50000)
  const p = z<11000 ? 101.29*((temp+273.1)/288.08)**5.256 :
    z<25000 ? 22.65*Math.exp(1.73-.000157*z) :
    2.488*((temp+273.1)/216.6)**-11.388*Math.exp(-Math.max(0,z-50000)/7300)
  return {p:p*1000, rho:p/(.2869*(temp+273.1))}
}
export function orbit(h,u,v) {
  const r = R+h, energy = (u*u+v*v)/2-MU/r, momentum = r*v
  const a = -MU/(2*energy), e = Math.hypot(r*v*v/MU-1,r*u*v/MU)
  const perigee = momentum*momentum/(MU*(1+e))-R
  const apogee = energy<0 ? a*(1+e)-R : Infinity
  const period = energy<0 ? Math.PI*2*Math.sqrt(a**3/MU) : Infinity
  return {semiMajor:a,e,perigee,apogee,period,inc:LAT/DEG,required:Math.sqrt(MU/r),
    stable:energy<0 && perigee>=200000 && apogee<=400000}
}
export function ceiling(opts,x) {
  return opts.height*1000 * Math.sqrt(Math.max(0,1 - x*x/(DISK*DISK-SITE*SITE)))
}
function pitchProgram(t) {
  const knots = [[0,90],[15,83],[40,66],[75,47],[110,32],[145,23]]
  for(let i=1;i<knots.length;i++) {
    const [a,p] = knots[i-1], [b,q] = knots[i]
    if(t<b) return mix(p,q,clamp((t-a)/(b-a)))
  }
  return 23
}
// Radial speed u and tangential inertial speed v in the eastbound orbital plane.
// The disk instead has a fixed vertical, a stationary atmosphere and distance x.
function rates(s,env) {
  const {globe,straight,opts,turn,cut} = env, {t,h,u,v} = s
  const stage1 = t < meco, attached = t < sep, firing = (stage1 || t>=ses) && t<cut
  const fuel = Math.max(0,fuel1-k1*t)+Math.max(0,fuel2-k2*Math.max(0,Math.min(t,cut)-ses))
  const mass = fuel+dry2+(attached?dry1:0)+(t<jettison?fairing:0)
  const {p,rho} = atmosphere(h)
  const thrust = firing ? (stage1 ? 8200000-595000*p/101325 : 981000) : 0
  const r = R+h, gravity = globe ? MU/(r*r) : G
  const horizontal = v-(globe ? r*groundSpin : 0)
  const speed = Math.hypot(u,horizontal), q = rho*speed*speed/2
  const drag = q*(t<jettison?6.6:3.3)
  const loss = drag/Math.max(.001,speed)/mass
  const weight = gravity-(globe?v*v/r:0)
  let pitch = 90
  if (!straight && t>=turn) {
    pitch = pitchProgram(t-turn) - (90-opts.angle)*Math.exp(-(t-turn)/42)
    if (!globe) pitch = mix(pitch, 4,clamp((h/1000/opts.height-.38)/.55))
    if(globe && t>=ses) {
      // Initial acceleration of a cubic joining (h,u) to (282 km,0).
      // Replan each step with a 40 s floor to avoid a singularity at cutoff.
      const remain = Math.max(40,520-t)
      const requested = weight+6*(282000-h)/(remain*remain)-4*u/remain
      pitch = Math.asin(clamp(requested*mass/981000,-.65,.99))/DEG
    }
  }
  if(t>=cut) pitch = Math.atan2(u,v)/DEG
  const up = Math.sin(pitch*DEG)*thrust/mass-loss*u
  const east = (straight?0:Math.cos(pitch*DEG)*thrust/mass)-loss*horizontal
  return {p,rho,thrust,fuel,mass,gravity,horizontal,speed,q,drag,pitch,
    gforce:Math.hypot(up,east)/G, accel:Math.hypot(up-gravity,east), ax:east,
    du:up-weight, dv:east-(globe?u*v/r:0), dx:globe?horizontal*R/r:v, da:globe?v/r:0}
}
function advance(s,f,d) {
  return {t:s.t+d,h:s.h+s.u*d,u:s.u+f.du*d,v:s.v+f.dv*d,x:s.x+f.dx*d,a:s.a+f.da*d}
}
function lerpState(a,b,f) {
  const s = {}
  for(const k in a) s[k] = mix(a[k],b[k],f)
  return s
}
function nose(s,opts) {
  const offset = s.t<sep ? 35 : 12
  return ceiling(opts,s.x+offset*Math.cos(s.pitch*DEG))-s.h-offset*Math.sin(s.pitch*DEG)
}
export function mission(kind,options={},dt=.1) {
  const opts = {...defaults,...options}, globe = kind==='globe', straight = kind==='straight'
  const env = {opts,globe,straight,turn:Infinity,cut:ses+fuel2/k2}
  const frames=[], events = [[-10,'Countdown'],[-3,'Engine ignition'],[0,'Liftoff']]
  let s={t:0,h:0,u:0,v:globe?R*groundSpin:0,x:0,a:0}
  let impact, insertion, maxQ={q:0}, peak=0, distance=0, end=0
  for(let i=0;i<Math.ceil(560/dt)+7000;i++) {
    if(s.h>=opts.turn*1000 && !isFinite(env.turn) && !straight) {
      env.turn=s.t
      events.push([s.t,'Gravity turn'])
    }
    if(globe && s.t>=ses && !insertion && (s.v>=Math.sqrt(MU/(R+s.h)) || s.t>=env.cut)) {
      env.cut=Math.min(s.t,env.cut)
      insertion={...s,...orbit(s.h,s.u,s.v)}
      events.push([s.t,insertion.stable?'Orbital insertion':'Insertion missed'])
      end=s.t+(insertion.stable?insertion.period:0)
    }
    const f=rates(s,env), frame={...s,...f}
    const prev=frames.at(-1)
    if(!globe && nose(frame,opts)<=0 && prev) {
      let lo=0,hi=1
      for(let n=0;n<28;n++) {
        const m=(lo+hi)/2
        if(nose(lerpState(prev,frame,m),opts)>0) lo=m
        else hi=m
      }
      impact=lerpState(prev,frame,hi)
      frames.push(impact)
      peak=Math.max(peak,impact.h)
      distance+=Math.hypot(impact.h-prev.h,impact.x-prev.x)
      events.push([impact.t,straight?'Rocket embedded':'Firmament collision'])
      if(straight) events.push([impact.t+8,'Fuel exhausted'])
      end=impact.t+(straight?14:10)
      break
    }
    frames.push(frame)
    if(prev) distance+=Math.hypot(s.h-prev.h,s.x-prev.x)
    if(f.q>maxQ.q) maxQ=frame
    peak=Math.max(peak,s.h)
    if(insertion && s.t>=end-1e-7) break
    if(s.h< -1 || (!globe && s.t>550)) throw Error('Trajectory is outside simulation bounds')
    const step=insertion?Math.min(1,end-s.t):dt
    const mid=advance(s,f,step/2)
    s=advance(s,rates(mid,env),step)
    if(!insertion) s.t=(i+1)*dt
  }
  events.push([maxQ.t,'Max Q'])
  for(const item of [[meco,'First-stage cutoff'],[sep,'Stage separation'],[ses,'Second-stage ignition'],[jettison,'Fairing release']])
    if(item[0]<=(impact?.t??end)) events.push(item)
  events.sort((a,b)=>a[0]-b[0])
  const depth=straight?Math.min(opts.thickness*.94,35*100/opts.strength):0
  function sample(time) {
    const t=clamp(time,-10,end)
    let a=0,b=frames.length-1
    while(b-a>1) {
      const m=(a+b)>>1
      if(frames[m].t<=t) a=m
      else b=m
    }
    const left=frames[a],right=frames[b]
    const r=lerpState(left,right,clamp((t-left.t)/(right.t-left.t)))
    r.t=t
    if(t<0) Object.assign(r,{thrust:r.thrust*clamp((t+3)/3),accel:0,ax:0,gforce:1})
    if(impact && t>=impact.t) {
      const age=t-impact.t, firing=straight && age<8
      Object.assign(r,{speed:0,horizontal:0,v:0,u:0,thrust:firing?impact.thrust:0,
        fuel:straight?Math.max(0,impact.fuel*(1-age/8)):0,drag:0,accel:0,ax:0,gforce:straight?1:0,
        depth:depth*clamp(age/.09),age})
      r.h+=r.depth
    }
    const [eventTime,label]=events.findLast(e=>e[0]<=t)
    r.phase=label
    if(t-eventTime>6 && t>=0 && !(r.age>=0)){
      if(t<env.turn)r.phase='Vertical ascent'
      else if(t<meco)r.phase=t<maxQ.t?'Gravity turn':'Powered ascent'
      else if(t>=ses)r.phase=t>=insertion?.t?'Orbital coast':'Upper-stage burn'
    }
    if(globe) r.orbit=orbit(r.h,r.u,r.v)
    else r.gap=Math.max(0,nose(r,opts))
    return r
  }
  return {kind,opts,globe,straight,frames,events,impact,insertion,depth,peak,distance,maxQ,end,sample,
    resultAt:impact?end:insertion.t}
}
