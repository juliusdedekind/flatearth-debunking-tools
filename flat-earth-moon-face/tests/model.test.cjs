const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../src/model.js');
const root = path.join(__dirname,'..');
const p = {time:12,altitude:6000,orbit:5000,period:24,diameter:2160,tilt:0,mode:'sync',spin:15};
const sites = [{lat:32.7767,lon:-96.7970},{lat:51.5074,lon:-.1278},{lat:-33.8688,lon:151.2093}];
function near(actual,expected,tol=1e-9) {
  assert.ok(Math.abs(actual-expected)<tol,`${actual} differs from ${expected} by >= ${tol}`);
}
const vec = (a,b,e=1e-9)=>a.forEach((x,i)=>near(x,b[i],e));
test('polar equidistant distances, bearings and round trips',()=>{
  vec(M.point(90,0),[0,0,0]);
  vec(M.point(0,90),[M.rim/2,0,0]);
  vec(M.point(-90,0),[0,-M.rim,0]);
  near(M.rim*1.609344,20015.086796,1e-5);
  for(let lat=-90;lat<90;lat+=7)for(let lon=-180;lon<=180;lon+=5) {
    const a=M.geo(M.point(lat,lon));near(a.lat,lat);near(a.lon,lon);
    const o=M.solve({...p,orbit:0},[{lat,lon}]).views[0];
    near(Math.min(Math.abs(o.az),Math.abs(360-o.az)),0);
  }
});
test('symmetric sites have equal apparent sizes but different facing points',()=>{
  const s=M.solve(p,[-4500,4500].map(x=>M.geo([x,5000])));
  const [a,b]=s.views;
  near(a.d,7500);near(a.d,b.d);near(a.el,b.el);
  near(a.diameter,b.diameter);near(a.diameter,2*Math.asin(1080/7500)/M.DEG);
  near(s.pairs[0].separation,2*Math.atan(4500/6000)/M.DEG);
  near(M.angle(a.face,b.face)/M.DEG,s.pairs[0].separation);
});
test('zenith, polar singularity, and a known 6–8–10 triangle',()=>{
  const [a,b]=M.solve(p,[M.geo([0,5000]),M.geo([0,-3000])]).views;
  near(a.d,6000);near(a.el,90);assert.equal(a.az,null);
  near(a.center.lat,-90);assert.equal(a.center.lon,null);assert.equal(a.roll,null);
  near(b.d,10000);near(b.el,36.86989764584402);
  near(b.az,0);near(b.center.lon,0);near(b.center.lat,-b.el);
  near(Math.sin(b.diameter*M.DEG/2),.108);
});
test('all observers use a single rotation and it preserves every angular separation',()=>{
  for(const time of [0,3.7,6,12,18.1,24,39.25]) {
    const ref=M.solve({...p,time},sites);
    for(const mode of ['fixed','sync','custom'])for(const tilt of [0,15.1,90,150,180]) {
      const x={...p,time,mode,tilt,spin:-82.5};
      const s=M.solve(x,sites);
      vec(s.frame[2],M.cross(s.frame[0],s.frame[1]));
      vec(s.frame[2],M.solve({...x,time:60},[]).frame[2]);
      s.pairs.forEach(({a,b,separation},i)=>{
        near(separation,ref.pairs[i].separation);
        near(M.angle(a.face,b.face)/M.DEG,separation);
        near(M.angle(a.face,b.face),M.angle(M.normal(a.center.lat,a.center.lon),M.normal(b.center.lat,b.center.lon)));
      });
      for(const v of s.views){
        vec(M.world(s.frame,v.face),v.camera[2]);
        vec(M.cross(v.camera[0],v.camera[1]),v.camera[2]);
        near(v.camera[0][2],0);assert.ok(v.camera[1][2]>0);
      }
    }
  }
});
test('synchronous spin points inward. Fixed mode preserves the body frame',()=>{
  for(let time=0;time<=55;time+=.125) {
    const s=M.solve({...p,time},[]);
    vec(s.frame[0],[-s.center[0]/p.orbit,-s.center[1]/p.orbit,0]);
    vec(M.solve({...p,time,mode:'fixed'},[]).frame[0],[0,1,0]);
  }
  vec(M.solve({...p,time:1,mode:'custom',spin:-90},[]).frame[0],[1,0,0]);
});
test('finite perspective agrees with direct quadratic ray/sphere intersection',()=>{
  for(const k of [.0001,.05,.22,.65,.85,.999]) {
    const d=1/k;
    near(M.rayNormal(1,0,k)[2],k,1e-7);
    for(let i=0;i<100;i++){
      const x=.6*i/100, y=.8*i/100;
      const f=k/Math.sqrt(1-k*k);
      const ray=M.unit([x*f,y*f,-1]);
      const t=-d*ray[2]-Math.sqrt(d*d*ray[2]**2-d*d+1);
      const n=M.add([0,0,d],M.mul(ray,t));
      const hit=M.rayNormal(x,y,k);
      vec(hit,n,3e-7);
      vec(M.normalToImage(hit,k),[x,y],1e-7);
    }
  }
  assert.equal(M.rayNormal(1.001,0,.5),null);
  assert.equal(M.normalToImage([1,0,0],.1),null);
});
test('finite-cap intersection agrees with independent equal-area integration',()=>{
  near(M.lens(.2,.2,0),1.6*Math.PI);
  near(M.lens(.1,.8,.15),.4*Math.PI);
  near(M.lens(.4,.4,Math.PI),0);
  near(M.lens(0,0,Math.PI/2),Math.PI);
  for(const [a,b,t] of [[.01,.15,1.5],[.7,.5,.74],[.1,.12,2.2],[.05,.06,.14]]){
    let total=0;
    const steps=50000;
    for(let i=0;i<steps;i++){
      const z=a+(1-a)*(i+.5)/steps;
      const x=(b-z*Math.cos(t))/(Math.sin(t)*Math.sqrt(1-z*z));
      total+=2*Math.acos(M.clamp(x,-1,1));
    }
    near(M.lens(a,b,t),total*(1-a)/steps,1e-5);
  }
});
test('true size uses one focal length and normalization preserves geometry',()=>{
  const {views}=M.solve(p,sites);
  const actual=M.sizeScale(views,false),norm=M.sizeScale(views,true);
  near(actual.fov,30);
  for(const v of views) {
    near(actual.fraction(v)*Math.tan(15*M.DEG),Math.tan(v.diameter*M.DEG/2));
    near(norm.fraction(v),.88);
  }
  const extreme=M.solve({...p,altitude:500,diameter:999},[M.geo([0,5000]),sites[0]]).views;
  near(M.sizeScale(extreme,false).fraction(extreme[0]),.88);
});
test('overview projects plane points and unprojects pins in the same geometry',()=>{
  const src=fs.readFileSync(path.join(root,'src/map.js'),'utf8');
  const map=Function('Model',src+'\nreturn MapScene')(M);
  for(const yaw of [0,-1,3,10])for(const pitch of [.09,.4,1,Math.PI/2]) {
    const v=map.viewFor(1000,450,p,{yaw,pitch,zoom:1.7,panX:-.13,panY:.22});
    for(const o of sites){
      const xy=v.project(M.point(o.lat,o.lon));
      const result=v.unproject(...xy);
      near(result.lat,o.lat);near(result.lon,o.lon);
    }
  }
});
test('offline artifact contains the application and both local textures',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.doesNotMatch(html,/%%\w+%%|<script[^>]+src=|<link[^>]+href=/);
  for(const name of ['earth.jpg','moon.jpg','inter.woff2']) {
    assert.ok(html.includes(fs.readFileSync(path.join(root,'assets',name)).toString('base64')));
  }
  const script=html.match(/<script>([\s\S]+?)<\/script>/)[1];
  assert.doesNotThrow(()=>Function(script));
});
