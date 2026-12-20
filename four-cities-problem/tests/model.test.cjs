'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {cities,model,pairs,targets,deg,R,along,angle,add,xyz,scale}=require('../src/geometry.js');
function near(a,b,tolerance=1e-6) {
  assert.ok(Math.abs(a-b)<tolerance, a+' differs from '+b);
}
test('globe lengths from XYZ agree with independent haversines and both views align',()=>{
  const fixed=model('fixed',1), map=model('map',1);
  pairs.forEach(([i,j],id)=>{
    const a=cities[i], b=cities[j];
    const h=Math.sin((a.lat-b.lat)*deg/2)**2+Math.cos(a.lat*deg)*Math.cos(b.lat*deg)*Math.sin((a.lon-b.lon)*deg/2)**2;
    near(targets[id],2*R*Math.asin(Math.sqrt(h)));
    near(fixed.routes[id].delta,0);
    near(map.routes[id].delta,0);
  });
  for (let i=0;i<4;i++){
    near(Math.hypot(...add(fixed.coords[i],map.coords[i],-1)),0);
    near(Math.hypot(...add(fixed.coords[i],scale(xyz[i],R),-1)),0);
  }
});
test('both intersections satisfy five lengths and miss the sixth',()=>{
  const m=model('fixed',0);
  near(m.routes[5].length,2458.74420767);
  near(m.other.length,13065.56127675);
  near(m.routes[5].delta,-5637.29936263);
  near(m.other.delta,4969.51770645);
  for (let i=0;i<2;i++) near(Math.hypot(...add(m.points[i],m.other.point,-1)),targets[3+i]);
});
test('polar disk is equidistant from the pole and matches planar results',()=>{
  const m=model('map',0);
  assert.deepEqual(m.routes.map(a=>Math.round(a.length)),[17669,26744,12175,23508,9379,18367]);
  m.points.forEach((p,i)=>near(Math.hypot(...p),R*(90-cities[i].lat)*deg));
});
test('3D chords follow the current XYZ positions and meet surface lengths on the plane',()=>{
  for(const mode of ['fixed','map'])for(const k of [1,.9999,.75,.5,.25,.01,.0001,0]){
    const m=model(mode,k);
    for(const r of m.routes){
      const [ax,ay,az]=m.coords[r.i], [bx,by,bz]=m.coords[r.j];
      near(r.chord,Math.sqrt((ax-bx)**2+(ay-by)**2+(az-bz)**2));
      if(k===0){
        assert.equal(r.chord,r.length);
      }else{
        near(r.chord,2*m.radius*Math.sin(r.theta/2));
        assert.ok(r.chord<r.length);
      }
    }
  }
  const globe=model('fixed',1),half=model('fixed',.5);
  near(globe.routes[0].length,half.routes[0].length);
  assert.ok(globe.routes[0].chord<half.routes[0].chord);
});
test('constraint accuracy across slider, near both endpoints and on the plane',()=>{
  for(const k of [1e-10,1-1e-10,...Array.from({length:10001},(_,i)=>i/10000)]){
    const m=model('fixed',k);
    for(const r of m.routes.slice(0,5))near(r.delta,0,.001);
  }
  for(const mode of ['fixed','map']){
    for(const k of [0,1]) {
      const end=model(mode,k),close=model(mode,k?1-1e-10:1e-10);
      end.routes.forEach((r,i)=>near(close.routes[i].length,r.length,.001));
    }
  }
});
test('shortest routes remain on the displayed cap, with correct arc lengths',()=>{
  for(const mode of ['map','fixed'])for(let i=1;i<=200;i++){
    const m=model(mode,i/200);
    for(const r of m.routes)for(let j=0;j<=32;j++){
      const p=along(r,j/32);
      near(Math.hypot(...p),1);
      assert.ok(angle(p,[0,0,1])<=Math.PI*m.k+1e-8);
      near(angle(p,r.p)*m.radius,r.length*j/32);
    }
  }
});
