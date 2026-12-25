const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname,'..',name));
const {examples, measure, initialState, targetState, limits, fluid, exteriorField} = require('../physics.js');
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
  for(const [button,on] of Object.entries({meshBtn:true,curvatureBtn:false,tidesBtn:false})){
    assert.match(html,new RegExp('<button id="'+button+'"[^>]*aria-pressed="'+on+'"'));
  }
}
assert.ok(offline.includes('data:image/png;base64,'+png.toString('base64')));
assert.ok(!/<script[^>]+src=|<link[^>]+stylesheet/i.test(offline));
const scripts = [...offline.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,3);
for(const [,code] of scripts)new vm.Script(code);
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
      if (result.gm) {
        const end=measure(targetState(s));
        assert.ok(end.weak && end.slow);
      }
    }
  }
}
close(measure(initialState(0)).difference,Math.sqrt(1.5)-1);
const ns=initialState(1);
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
console.log('Verified all six environments, curvature and tides, local assets and portable scripts.');
