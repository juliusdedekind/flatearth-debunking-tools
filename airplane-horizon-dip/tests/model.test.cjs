'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {geometry, reading, basis, horizonY, R, rad} = require('../src/geometry.js');
const track = require('../assets/flight.json');
function near(a,b,tol=1e-10) {assert.ok(Math.abs(a-b)<tol, a+' differs from '+b)}

test('sea level, example climb and both captures',()=>{
  assert.equal(geometry(0).dip,0);
  assert.equal(geometry(10000).dip.toFixed(2),'1.77');
  assert.equal(geometry(40000).dip.toFixed(2),'3.54');
  near(geometry(39969).h,12.1825512);
  near(geometry(39969).dip,3.54043982,1e-8);
  assert.ok(geometry(40009).dip-geometry(39969).dip < .002);
});
test('the predicted sightline is tangent to a sphere of radius R',()=>{
  let previous=-1;
  for(let ft=0;ft<=65000;ft+=100){
    const {h,dip,span,drop}=geometry(ft);
    assert.ok(dip>previous);
    previous=dip;
    const toSurface=R+h-drop;
    near(Math.hypot(span,toSurface),R);
    near(span**2-toSurface*drop,0,1e-8);
    if(ft)near(Math.atan2(drop,span),dip*rad);
  }
});
test('camera tilt leaves the horizon at world elevation −dip in every column',()=>{
  for(const ft of [0,1,10000,26416,39969,65000]){
    const {dip}=geometry(ft);
    for(const el of [-15,-dip,-.1,0,1.1,15]){
      const p=el*rad;
      for(const x of [-.65,-.36,0,.25,.65]){
        const y=horizonY(x,el,dip);
        near((Math.sin(p)+y*Math.cos(p))/Math.hypot(x,y,1),-Math.sin(dip*rad));
      }
      near(horizonY(0,el,dip),-Math.tan((dip+el)*rad));
    }
  }
});
test('side projection is orthonormal and places the sightline on the left',()=>{
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  for(const t of [0,1,7,10.67,17.333,20.7]){
    const frame=reading(track,t), axes=basis(frame);
    for(const axis of axes)for(const other of axes)near(dot(axis,other),axis===other?1:0);
    const a=frame.lon*rad;
    near(dot(axes[0],[-Math.sin(a),Math.cos(a),0]),-Math.sin(frame.az*rad));
  }
});
test('each HUD update takes effect on its first frame, including reverse seeks',()=>{
  assert.equal(track.duration,20.7);
  assert.equal(track.fixes.length,21);
  assert.equal(track.attitude.length,504);
  for(const rows of [track.fixes,track.attitude]){
    assert.equal(rows[0][0],0);
    for(let i=1;i<rows.length;i++){
      const tick=rows[i][0];
      assert.ok(tick>rows[i-1][0]&&tick<track.duration*track.timebase);
      for(const delta of [0,-1]){
        const data=reading(track,(tick+delta)/track.timebase);
        const actual=rows===track.fixes?[data.ft,data.lat,data.lon]:[data.az,data.el*10];
        assert.deepEqual(actual, rows[i+delta].slice(rows===track.fixes?2:1));
      }
    }
  }
});
test('recording landmarks and endpoint',()=>{
  for(const [t,ft,az,el,dip] of [
    [0,26416,104,1.1,2.88],[20.7,26575,114,-5.6,2.89],
    [17.333,26556,107,2,2.89],[17.33,26556,107,1.9,2.89],
    [10.67,26500,104,-1.9,2.88]
  ]){
    const p=reading(track,t);
    assert.deepEqual([p.ft,p.az,p.el,+geometry(p.ft).dip.toFixed(2)],[ft,az,el,dip]);
  }
});
