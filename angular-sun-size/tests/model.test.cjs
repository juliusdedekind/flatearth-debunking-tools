const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const {cameraOptics,opticsPresets,lensAt,lensPosition,nextLens} = vm.runInNewContext(
  read('src/geometry.js')+'\n'+read('src/optics.js')+
  '\n({cameraOptics,opticsPresets,lensAt,lensPosition,nextLens})');
const {measure,localHour,extrema,RIM,RAD,project,unproject,silhouette,cameraFrame,focalLength,dot,
       beamAt,planeLight,lightingAt,shadePixel,cloudIndex,cloudIllumination,CLOUD_W,CLOUD_H} =
  vm.runInNewContext(read('src/geometry.js')+'\n'+read('src/clouds.js')+'\n'+read('src/sky.js')+
    '\n({measure,localHour,extrema,RIM,RAD,project,unproject,silhouette,cameraFrame,focalLength,dot,beamAt,planeLight,lightingAt,shadePixel,cloudIndex,cloudIllumination,CLOUD_W,CLOUD_H})');

const base={height:3000,diameter:32,orbit:0,lat:40.7128,lon:-74.006};
const near=(a,b,epsilon=1e-9)=>assert.ok(Math.abs(a-b)<epsilon,a+' differs from '+b);

test('north polar AEQD scale, registration and inverse, including the rim',()=>{
  near(RIM,Math.PI*6371/1.609344);
  near(project(0,0).y,RIM/2);
  near(project(0,-90).x,-RIM/2);
  near(project(90,35).x,0);
  for(const lat of [89.99,60,23.44,0,-23.44,-76,-90]){
    for(const lon of [-179,-122,-10,0,70,159,180]){
      const {x,y}=project(lat,lon);
      const g=unproject(x,y);
      near(g.lat,lat);near(g.lon,lon);
      near(Math.hypot(x,y),RIM*(90-lat)/180);
    }
  }
  near(unproject(0,0,-130).lon,-130);
});
test('different time references locate one Sun, moving west every hour',()=>{
  for(const t of [0,1,6.124,12,18,24,29,-7]){
    const greenwich=measure({...base,lon:0},t);
    for(const lon of [-180,-73,0,24,180]){
      const local=localHour(t,lon);
      const {sun}=measure({...base,lon},local);
      assert.ok(local>=0 && local<24);
      near(sun.x,greenwich.sun.x);near(sun.y,greenwich.sun.y);
    }
  }
  near(localHour(23,45),2);
  near(measure({...base,lon:0},6).sun.x,RIM/2);
  near(measure({...base,lon:0},18).sun.x,-RIM/2);
});
test('3D distances, diameter, elevation and exact daily extrema agree with the law of cosines',()=>{
  for(const orbit of [-23.44,0,23.44])for(const lat of [-90,-55,0,37,90])for(const height of [3000,5099.5,10000]){
    const m={...base,orbit,lat,height};
    const angles=[];
    for(let i=0;i<=144;i++){
      const h=i/6, d=measure(m,h);
      const a=(90-lat)*RIM/180, b=(90-orbit)*RIM/180;
      const rho2=a*a+b*b-2*a*b*Math.cos((h-12)*Math.PI/12);
      const length=Math.sqrt(rho2+height*height);
      near(d.distance,length);
      near(d.horizontal,Math.sqrt(Math.max(rho2,0)));
      near(d.angle,360/Math.PI*Math.asin(16/length));
      near(d.elevation,Math.atan2(height,d.horizontal)*180/Math.PI);
      near(d.change,(d.angle/measure(m,12).angle-1)*100);
      assert.ok(d.elevation>0 && d.change<=1e-10);
      assert.equal(m.diameter,32);
      angles.push(d.angle);
    }
    near(extrema(m).max,Math.max(...angles));
    near(extrema(m).min,Math.min(...angles));
    near(angles[0],angles.at(-1));
    near(angles[12],angles.at(-13));
    if(lat===90)near(extrema(m).min,extrema(m).max);
  }
});
test('zenith has no azimuth, north and south bearings depend on the selected annulus',()=>{
  const noon=measure({...base,lat:0},12);
  assert.equal(noon.azimuth,null);
  near(noon.elevation,90);near(noon.distance,3000);
  near(noon.angle,2*Math.asin(32/6000)/RAD);
  near(measure(base,12).azimuth,180);
  near(Math.cos(measure({...base,lat:-20},12).azimuth*RAD),1);
  assert.ok(measure(base,6).azimuth<90 && measure(base,18).azimuth>270);
  near(measure(base,6).azimuth+measure(base,18).azimuth,360);
});
test('centered projection is exactly f tan(θ/2) down to a subpixel disk',()=>{
  const f=focalLength(408);
  near(f,204/Math.tan(32*RAD));
  for(const diameter of [.1,1,32,100,500])for(const h of [0,6,12,16]){
    const m={...base,diameter},data=measure(m,h);
    const frame=cameraFrame({yaw:data.azimuth,pitch:data.elevation,roll:43});
    const image=silhouette(frame,data,m,f,820,408);
    near(image.cx,0);near(image.cy,0);
    near(image.major,f*Math.tan(data.angle*RAD/2));
    near(image.minor,image.major);
    if(diameter===1)assert.ok(image.major<.1);
  }
});
test('off-center projected limb rays are tangent to the physical sphere with camera roll',()=>{
  const f=focalLength(408);
  for(const diameter of [32,500]){
    const m={...base,diameter},data=measure(m,7.9);
    const frame=cameraFrame({yaw:data.azimuth+23,pitch:data.elevation-7,roll:-25});
    const {cx,cy,major,minor,angle}=silhouette(frame,data,m,f,820,408);
    for(let i=0;i<360;i+=12){
      const u=major*Math.cos(i*RAD),v=minor*Math.sin(i*RAD);
      const x=cx+u*Math.cos(angle)-v*Math.sin(angle);
      const y=cy+v*Math.cos(angle)+u*Math.sin(angle);
      const ray=frame.forward.map((k,j)=>k*f+x*frame.right[j]+y*frame.up[j]);
      const s=[data.east,m.height,data.north];
      const closest=dot(s,ray)/dot(ray,ray);
      near(Math.hypot(...ray.map((v,j)=>v*closest-s[j])),diameter/2);
    }
    const behind=cameraFrame({yaw:data.azimuth+180,pitch:0,roll:0});
    assert.equal(silhouette(behind,data,m,f,820,408),null);
  }
});
test('fixed luminosity, inverse square falloff and incidence on the plane',()=>{
  near(beamAt(3000),1);
  near(beamAt(6000),.25);
  near(planeLight(3000,6000),.125);
  for(const lat of [-90,-30,0,40,90])for(const orbit of [-23.44,0,23.44]) {
    for(const height of [3000,10000]) {
      const m={...base,lat,orbit,height};
      const noon=measure(m,12);
      for(const t of [0,6,9,12,13,18,24]) {
        const d=measure(m,t), l=lightingAt(d,m);
        near(l.noonFraction,(noon.distance/d.distance)**2);
        near(l.ground,l.beam*Math.sin(d.elevation*RAD));
        near(Math.hypot(...l.direction),1);
        near(l.direction[1],Math.sin(d.elevation*RAD));
        near(l.beam,lightingAt(measure({...m,diameter:500},t),m).beam);
        assert.ok(l.ground>0 && l.ground<=l.beam);
        if(t===12 || lat===90)near(l.noonFraction,1);
      }
    }
  }
});
test('reflected light follows the Sun from east to west at equal distance',()=>{
  const morning=lightingAt(measure(base,6),base);
  const evening=lightingAt(measure(base,18),base);
  near(morning.beam,evening.beam);
  near(morning.direction[0],-evening.direction[0]);
  const [x,y,z]=morning.direction;
  function red(light,east) {
    const rgb=[50,100,150];
    shadePixel(rgb,0,light,east,-y,z,.32);
    return rgb[0];
  }
  assert.ok(red(morning,x)>red(morning,-x));
  assert.ok(red(evening,-x)>red(evening,x));
  near(red(morning,x),red(evening,-x));
});
test('the lighting calculation leaves spherical projection and measurements untouched',()=>{
  const m=Object.freeze({...base});
  const d=Object.freeze(measure(m,8));
  const frame=cameraFrame({yaw:d.azimuth+12,pitch:d.elevation,roll:-12});
  const before=silhouette(frame,d,m,320,800,400);
  lightingAt(d,m);
  assert.deepEqual(d,measure(m,8));
  assert.deepEqual(before,silhouette(frame,d,m,320,800,400));
});
test('opposite cloud faces trade light at equal elevation, including mirrored sky spans',()=>{
  const atlas=new Uint8Array(CLOUD_W*CLOUD_H*4);
  const i=cloudIndex(.5,.5);
  const am=lightingAt(measure(base,6),base);
  const pm=lightingAt(measure(base,18),base);
  near(am.beam,pm.beam);
  near(am.direction[1],pm.direction[1]);
  function face(nx,light,direction=1) {
    atlas.set([nx,128,90,255],i);
    return cloudIllumination(atlas,i,.5,.5,0,.2,direction*Math.sqrt(.96),light.direction);
  }
  for(const direction of [1,-1]) {
    const right=face(243,am,direction),left=face(12,am,direction);
    assert.ok(right>left);
    near(face(12,pm,direction),right);
    near(face(243,pm,direction),left);
  }
});
test('a neighboring cloud casts a shadow only when it lies toward the light',()=>{
  const atlas=new Uint8Array(CLOUD_W*CLOUD_H*4);
  const i=cloudIndex(.5,.5);
  atlas.set([230,166,70,255],i);
  const face=()=>cloudIllumination(atlas,i,.5,.5,0,0,1,[1,0,0]);
  const clear=face();
  for(let step=1;step<70;step++)atlas.set([128,128,185,255],i-4*step);
  near(clear,face());
  for(let step=1;step<70;step++)atlas.set([128,128,185,255],i+4*step);
  assert.ok(face()<.25*clear);
});
test('original viewer keeps its vertical angle at 1× and magnifies focal length linearly',()=>{
  const original=cameraOptics({profile:'viewer',lens:1},1588,620);
  near(original.vertical,64);
  near(original.f,focalLength(620));
  near(original.horizontal,116,.02);
  for(const lens of opticsPresets.viewer.stops) {
    const optics=cameraOptics({profile:'viewer',lens},1588,620);
    near(optics.f,original.f*lens);
    near(Math.tan(optics.vertical*RAD/2),Math.tan(32*RAD)/lens);
  }
});
test('camera formats preserve their full angle of view and aspect across screen sizes',()=>{
  const diagonal=Math.hypot(36,24);
  for(const [profile,{stops,sensor}] of Object.entries(opticsPresets)){
    if(profile==='viewer')continue;
    const [sw,sh]=sensor||[.8*diagonal,.6*diagonal];
    for(const lens of stops)for(const [width,height] of [[1024,403],[340,715],[800,600],[1620,1080]]) {
      const o=cameraOptics({profile,lens},width,height);
      near(o.w/o.h,sw/sh);near(o.horizontal,2*Math.atan(sw/(2*lens))/RAD);
      near(o.vertical,2*Math.atan(sh/(2*lens))/RAD);
      assert.ok(o.w<=width+1e-9 && o.h<=height+1e-9);
      near(o.f*sw/o.w,lens);
    }
  }
});
test('all presets round-trip, step correctly and preserve the physical angular diameter',()=>{
  const m=Object.freeze({...base}), d=Object.freeze(measure(m,6));
  const frame=cameraFrame({yaw:d.azimuth,pitch:d.elevation,roll:0});
  for(const [profile,{stops}] of Object.entries(opticsPresets)){
    let last=0;
    stops.forEach((lens,i)=>{
      near(lensAt(profile,lensPosition(profile,lens)),lens);
      near(nextLens(profile,lens,-1),stops[Math.max(0,i-1)]);
      near(nextLens(profile,lens,1),stops[Math.min(stops.length-1,i+1)]);
      const {w,h,f}=cameraOptics({profile,lens},920,350);
      const disk=silhouette(frame,d,m,f,w,h);
      assert.ok(disk.major>last);last=disk.major;
      near(2*Math.atan(disk.major/f)/RAD,d.angle);
    });
  }
  assert.deepEqual(measure(m,6),d);
});
test('a 3000 mm equivalent lens crops the zenith disk without scaling it to fit',()=>{
  const m={...base,lat:0}, d=measure(m,12);
  const {f,w,h}=cameraOptics({profile:'p1000',lens:3000},1080,480);
  const frame=cameraFrame({yaw:0,pitch:90,roll:0});
  const disk=silhouette(frame,d,m,f,w,h);
  assert.ok(2*disk.major>h && 2*disk.major<w);
  near(disk.major, f*Math.tan(d.angle*RAD/2));
});
test('offline deliverable includes current sources and assets',()=>{
  const html=read('index.html');
  assert.doesNotMatch(html,/%%\w+%%|<(?:script|img) [^>]*src="https?:/i);
  assert.match(html,/image\/jpeg;base64,/);
  assert.match(html,/image\/png;base64,/);
  assert.match(html,/font\/woff2;base64,/);
  for(const name of ['geometry','optics','clouds','sky','instruments','app'])assert.ok(html.includes(read('src/'+name+'.js')));
});
