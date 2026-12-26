import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {atmosphere,mission,orbit,ceiling,DEG,MU,R} from '../src/flight.js'
const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,a+' should be within '+tol+' of '+b)
const missions=['straight','curved','globe'].map(k=>mission(k))
const [straight,curved,globe]=missions

test('local assets and licenses are embedded in the standalone document',()=>{
  const file=readFileSync('index.html','utf8')
  assert.match(file,/data:image\/jpeg;base64,/)
  assert.match(file,/data:image\/png;base64,/)
  assert.match(file,/SIL OPEN FONT LICENSE/i)
  assert.doesNotMatch(file,/<(?:script|img|link) [^>]*(?:src|href)="https?:/i)
})
test('shared countdown, vertical ascent, stable sampling and restart',()=>{
  for(const m of missions){
    assert.equal(m.sample(-10).phase,'Countdown')
    assert.equal(m.sample(-10).thrust,0)
    assert.ok(m.sample(-1).thrust>0)
    assert.equal(m.sample(0).speed,0)
    close(m.sample(10).h,straight.sample(10).h,1.5)
    const a=m.sample(45.97)
    m.sample(m.end)
    assert.deepEqual(m.sample(45.97),a)
    assert.equal(m.sample(-10).fuel,498000)
  }
})
test('continuous nose contact and replay independent of sampling rate',()=>{
  for(const m of [straight,curved]){
    const s=m.impact, length=s.t<155?35:12
    close(ceiling(m.opts,s.x+length*Math.cos(s.pitch*DEG)),s.h+length*Math.sin(s.pitch*DEG),.00001)
    assert.equal(m.events.filter(([t])=>t===m.impact.t).length,1)
    for(const speed of [.25,1,100]){
      let t=-10
      while(t<s.t)t+=speed/24
      const stop=m.sample(t+.1)
      close(stop.h,s.h+m.depth,.001)
      close(stop.x,s.x,.001)
      assert.equal(stop.speed,0)
      assert.equal(m.sample(s.t-.25).age,undefined)
    }
  }
  assert.equal(straight.depth,35)
  assert.equal(straight.impact.x,0)
  assert.ok(straight.sample(straight.impact.t+7).thrust>0)
  const stuck=straight.sample(straight.end)
  assert.deepEqual([stuck.fuel,stuck.thrust,stuck.u,stuck.v],[0,0,0,0])
  assert.ok(curved.impact.pitch<10 && curved.impact.x>100000)
  assert.equal(curved.sample(curved.end).thrust,0)
})
test('advanced parameters retain the intended default mission types',()=>{
  for(const height of [80,110])for(const angle of [85,90])for(const turn of [.5,2]){
    const opts={height,angle,turn,strength:85,thickness:45}
    for(const kind of ['straight','curved']) {
      const m=mission(kind,opts)
      assert.ok(m.impact && m.depth<opts.thickness)
      assert.ok(m.sample(m.end).age>0)
    }
    assert.ok(mission('globe',opts).insertion.stable)
  }
})
test('atmosphere, mass, stage events and representative reference envelope',()=>{
  assert.ok(atmosphere(0).rho>1.2 && atmosphere(0).rho<1.24)
  assert.ok(atmosphere(100000).rho<.00001)
  for(let i=1;i<globe.frames.length;i++){
    const a=globe.frames[i-1],b=globe.frames[i]
    assert.ok(b.mass<=a.mass && b.fuel>=0 && b.fuel<=a.fuel && b.q<=globe.maxQ.q)
  }
  close(globe.maxQ.t,72,12)
  close(globe.insertion.t,535,20)
  assert.ok(Math.abs(globe.sample(163).pitch-globe.sample(162.9).pitch)<10)
  for(const [t,event] of [[152,'First-stage cutoff'],[155,'Stage separation'],[163,'Second-stage ignition'],[187,'Fairing release']]) {
    assert.equal(globe.sample(t).phase,event)
  }
  // DM-1 measurements are for a different payload. These catch scale errors.
  for(const [t,h,v,acc] of [[30,1828,136.388,15.589],[60,8338,286.529,13.939],[120,41384,1049.722,28.566]]) {
    const s=globe.sample(t)
    close(s.h,h,.25*h);close(s.speed,v,.4*v);close(s.gforce*9.80665,acc,.4*acc)
  }
})
test('a suborbital high point and escape both fail insertion',()=>{
  assert.equal(orbit(300000,0,3500).stable,false)
  assert.equal(orbit(300000,0,12000).stable,false)
  assert.equal(orbit(300000,0,Math.sqrt(MU/(R+300000))).stable,true)
})
test('one integrated unpowered revolution and half-step convergence',()=>{
  const s=globe.insertion
  assert.ok(s.stable && s.v>7700 && s.v<7800)
  const final=globe.sample(globe.end)
  close(final.a-s.a,2*Math.PI,.00005)
  close(final.h,s.h,50)
  for(const f of globe.frames.filter(f=>f.t>=s.t)) {
    assert.equal(f.thrust,0)
    assert.ok(f.h>200000 && f.h<400000)
    assert.equal(f.fuel,final.fuel)
  }
  const fine=mission('globe',{},.05).insertion
  close(fine.t,s.t,.2)
  close(fine.apogee,s.apogee,4000)
  close(fine.perigee,s.perigee,4000)
})
