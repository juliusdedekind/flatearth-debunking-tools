'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {model,radial,R,along,add,scale,combine,angle}=require('../src/geometry.js');
const {camera,axes}=require('../src/camera.js');
const {build,output,texture}=require('../scripts/build.cjs');
const fs=require('node:fs');
const home={yaw:0,pitch:0,zoom:1};
test('the four cities and the mirror placement fit at the default camera scale',()=>{
  for(const [w,h] of [[320,316],[380,365],[540,788],[910,500],[1600,550]]){
    for(const mode of ['map','fixed'])for(let i=0;i<=200;i++){
      const m=model(mode,i/200),cam=camera(m,w,h,home);
      const points=m.other?[...m.points,m.other.point]:m.points;
      for(const p of points){
        const [x,y]=cam.project(p);
        assert.ok(Math.min(x,y,w-x,h-y)>20,mode+' at '+i/200+' on '+w+'x'+h);
      }
    }
  }
});
test('both modes use identical globe views and rotation leaves lengths unchanged',()=>{
  for(const view of [home,{yaw:1.6,pitch:-.51,zoom:1.4}]){
    const a=model('fixed',1),b=model('map',1);
    const camA=camera(a,910,650,view),camB=camera(b,910,650,view);
    for(let i=0;i<4;i++){
      assert.ok(Math.hypot(...add(camA.project(a.points[i]),camB.project(b.points[i]),-1))<1e-7);
    }
    const axesA=axes('fixed',1,view).map(v=>combine(a.frame,v));
    axes('map',1,view).forEach((v,i)=>assert.ok(angle(axesA[i],v)<1e-12));
  }
});
test('projection bounds include tilted rims, inverse ray casting recovers visible routes',()=>{
  for(const mode of ['fixed','map'])for(const view of [home,{yaw:.87,pitch:-.8,zoom:1.7},{yaw:2.3,pitch:.47,zoom:.8}]){
    for(const k of [0,.0001,.12,.32,.5,.67,.745,.87,.9999,1]){
      const m=model(mode,k),cam=camera(m,945,610,view);
      for(let i=0;i<128;i++){
        const [x,y]=cam.project(radial(Math.PI*R,i/64*Math.PI,k));
        assert.ok(Math.hypot(x-cam.X,y-cam.Y)<=cam.extent+1e-6);
      }
      for(const r of m.routes) for(let i=0;i<=20;i++){
        const p=along(r,i/20),[x,y,z]=cam.project(p),out=[];
        const ok=cam.hit((x-cam.X)/cam.size,(cam.Y-y)/cam.size,out);
        assert.ok(ok);
        assert.ok(z<=out[3]+1e-6);
        if(Math.abs(z-out[3])<1e-7){
          const recovered=scale(out.slice(0,3),k?1:Math.PI*R);
          assert.ok(Math.hypot(...add(p,recovered,-1))<1e-5);
        }
      }
    }
  }
});
test('offline export is current and contains the exact Facing South relief',()=>{
  const html=build();
  assert.equal(fs.readFileSync(output,'utf8')===html,true,'Run npm run build to refresh the export');
  assert.ok(html.includes('data:image/jpeg;base64,'+fs.readFileSync(texture).toString('base64')));
  assert.ok(!/<(?:script|img|link)\b[^>]*\b(?:src|href)\s*=/.test(html));
  assert.ok(!html.includes('fetch('));
  const ids=Array.from(html.matchAll(/\bid="([\w-]+)"/g),m=>m[1]);
  assert.equal(new Set(ids).size,ids.length,'Duplicate element ID');
});
