const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname,'..',name));
const {examples, massAtStep, speedAtStep, measure, initialState, targetState, limits, fluid, exteriorField, projectedRadius, starRays} = require('../physics.js');
const close = (a,b,epsilon=1e-11) => assert.ok(Math.abs(a-b) <= epsilon*Math.abs(b),a+' vs '+b);
const page = read('index.html').toString();
const png = read('cosmos.png');
assert.equal(png.readUInt32BE(0),0x89504e47);
assert.equal(png.readUInt32BE(16)%2,0);
assert.equal(png.readUInt32BE(20)%3,0);
for(const [,file] of page.matchAll(/(?:href|src)="([^"#]+)"/g)){
  const asset = read(file);
  assert.ok(asset.length>0);
  if (file.endsWith('.js')) new vm.Script(asset.toString());
}
const offline=read('gravity-lab.html').toString();
for(const html of [page,offline]){
  for(const [button,on] of Object.entries({overviewBtn:true,probeBtn:false,meshBtn:true,curvatureBtn:false,tidesBtn:false,animatedBtn:true,staticBtn:false})){
    assert.match(html,new RegExp('<button id="'+button+'"[^>]*aria-pressed="'+on+'"'));
  }
}
assert.ok(offline.includes('data:image/png;base64,'+png.toString('base64')));
assert.ok(!/<script[^>]+src=|<link[^>]+stylesheet/i.test(offline));
const scripts = [...offline.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,5);
for(const [,code] of scripts)new vm.Script(code);
assert.ok(offline.includes(read('physics.js').toString()));
assert.ok(offline.includes(read('probe-maps.js').toString()));
assert.ok(offline.includes(read('probe.js').toString()));
assert.ok(offline.includes(read('lab.css').toString()));
assert.ok(offline.includes(read('lab.js').toString().replace("location.protocol==='file:'?",'true?')));
assert.equal(offline.match(/data:image\/jpeg;base64,\/9j\//g).length,2);
assert.equal(examples.length,6);
for(const [i,src] of examples.entries()){
  const start=initialState(i);
  const values=measure(start);
  console.log(src.name,'Newton',values.aN,'Hover',values.aGR);
  for(const mass of [src.min,src.mass,src.max]){
    const {lower,upper}=limits(i,mass);
    for(const r of [lower,Math.sqrt(lower*upper),upper])for(const b of [0,0.15,0.99]){
      const s={...start,mass,b,r}, result=measure(s);
      assert.ok(result.u>=0 && result.u<.5 && result.lag>=0 && result.lag<1);
      assert.ok(result.aGR>=result.aN);
      close(result.aGR,measure({...s,b:0}).aGR);
      close(1-result.lag,result.lapse*result.motion);
      close(result.kretschmann,12*result.rs**2/r**6);
      close(result.radialTide,2*result.aN/r);
      close(result.transverseTide,-result.aN/r);
      const farther=exteriorField(result.gm,2*r);
      close(farther.kretschmann,result.kretschmann/64);
      close(farther.radialTide,result.radialTide/8);
      close(farther.transverseTide,result.transverseTide/8);
      if(i===5){
        assert.equal(result.angularRadius,null);
        assert.equal(result.altitude,null);
      }else{
        assert.ok(result.angularRadius>0&&result.angularRadius<Math.PI);
        assert.ok(result.angularRadius>measure({...s,r:r*2}).angularRadius);
        close(result.angularRadius,measure({...s,b:0,f:0}).angularRadius);
        if(i===0)assert.equal(result.altitude,null);
        else{
          close(result.altitude,r-src.radius);
          if(r===lower)close(result.angularRadius,Math.PI/2);
        }
      }
      if (result.gm) {
        const end=measure(targetState(s));
        assert.ok(end.weak && end.slow);
      }
    }
  }
}
close(measure(initialState(0)).difference,Math.sqrt(1.5)-1);
const blackHole=initialState(0),rs=measure(blackHole).rs;
// At r = 3 rₛ, 1 − 2GM/(rc²) = 2/3. Check the full numerical
// results independently of the approximations drawn in the equations.
const start=measure(blackHole);
close(1-start.lag,Math.sqrt((2/3)*(1-.35**2)));
close(start.aGR/start.aN,Math.sqrt(3/2));
// u = rₛ/(2r), so exactly 500 rₛ still fails the strict weak-field test.
// Bracket the irrational speed cutoff with decimal inputs, before rounding.
for(const [radius,weak] of [[499.99,false],[500,false],[500.01,true]]){
  for(const [b,slow] of [[.03162277,true],[.03162278,false]]){
    const x=measure({...blackHole,r:radius*rs,b});
    assert.deepEqual([x.weak,x.slow],[weak,slow]);
    close(x.lapse*x.motion,Math.sqrt((1-1/radius)*(1-b*b)));
  }
}
assert.equal(measure(initialState(5)).difference,null);
close(measure(blackHole).angularRadius,Math.PI/4);
close(measure({...blackHole,r:1.5*rs}).angularRadius,Math.PI/2,1e-7);
assert.ok(measure({...blackHole,r:1.1*rs}).angularRadius>Math.PI/2);
const earth=initialState(3),earthOrbit=r=>measure({...earth,r});
// The midpoint of the logarithmic mass slider is the geometric mean.
const source=examples[earth.index];
assert.equal(massAtStep(source,0,10000),source.min);
assert.equal(massAtStep(source,10000,10000),source.max);
assert.equal(massAtStep(source,6333,10000),source.mass);
close(massAtStep(source,5000,10000),Math.sqrt(source.min*source.max));
assert.equal(speedAtStep(0,10000),0);
assert.equal(speedAtStep(10000,10000),.99);
// One tick below maximum, rounding speed early changes the displayed clock lag.
const fast=measure({...earth,b:speedAtStep(9999,10000)});
const beta=.98970302969901; // 0.99 × (9999/10000)³
close(fast.lag,1-Math.sqrt((1-2*fast.u)*(1-beta**2)));
assert.equal((fast.lag*1000).toFixed(1),'856.9');
close(earthOrbit(earth.r+400000).altitude,400000);
close(earthOrbit(earth.r+400000).angularRadius*360/Math.PI,140.4,.001);
close(earthOrbit(2*earth.r).angularRadius,Math.PI/6);
close(earthOrbit(384400000).angularRadius*360/Math.PI,1.9,.001);
close(projectedRadius(55*Math.PI/180,400),200);
assert.equal(projectedRadius(Math.PI/2,400),Infinity);
assert.equal(projectedRadius(null,400),0);
const ns=initialState(1);
assert.ok(measure({...ns,r:ns.r*2}).angularRadius>Math.PI/6);
// With zero mass a grazing ray recovers the geometric horizon.
const straight=starRays(ns.r,2*ns.r,0);
close(straight[0],Math.acos(.5),1e-5);
assert.ok(starRays(ns.r,ns.r,measure(ns).rs).every(a=>a===0));
for(const mass of [1,1.4,2.2]){
  const bent=starRays(ns.r,2*ns.r,limits(1,mass).rs);
  assert.ok(bent[0]>straight[0]);
  assert.equal(bent[bent.length-1],0);
  assert.ok(bent.every((angle,j)=>Number.isFinite(angle)&&(!j||angle<bent[j-1])));
}
close(measure(ns).dragHz,8*measure({...ns,r:ns.r*2}).dragHz);
for(const key of ['kretschmann','radialTide','transverseTide']){
  close(measure(ns)[key],measure({...ns,b:0,f:0})[key]);
  close(measure(initialState(5))[key],0);
}
close(measure(initialState(3)).kretschmann,1.412e-44,.001);
close(measure(initialState(3)).radialTide/measure(initialState(2)).radialTide,3.91,.001);
close(measure(ns).radialTide/measure(initialState(0)).radialTide,56.34,.001);
close(measure(initialState(2)).aN,274.2,0.001);
close(measure(initialState(3)).aN,9.82,0.001);
close(measure(initialState(4)).aN,1.624,0.001);
close(measure({...initialState(5),b:0.8}).lag,0.4);
close(fluid(1000,1/3).curvature,2*fluid(1000,0).curvature);
close(fluid(1000,1/900).curvature,fluid(1000,0).curvature*(301/300));
console.log('Verified all six environments, camera geometry, curvature and tides, local assets and portable scripts.');
