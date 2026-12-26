const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const m=require("./core.cjs"),{build,output}=require("../scripts/build.cjs");
const ref=require("./reference.json"),info=require("../assets/catalog.json");
const {stars,sites,PI,D,SID,unit,add,norm,angle,initialState,createSky,observer,measurements,snapshot,compare}=m;
const byId=new Map(stars.map(s=>[s.id,s]));
const close=(x,y,tol=1e-9)=>assert(Number.isFinite(x)&&Math.abs(x-y)<=tol,x+" vs "+y);
const vector=(x,y,tol=1e-10)=>close(norm(add(x,y,-1)),0,tol);
const chord=(a,b)=>2*Math.asin(Math.min(1,norm(add(a,b,-1))/2))/D;
const tiny=[60718,61084,104382,11767,58484,122].map(id=>byId.get(id));
test("Original CDS rows, exact columns, gaps and whole-sky coverage",()=>{
  const raw=require("./original.json");
  assert.equal(stars.length,61701);
  assert.equal(byId.size,stars.length);
  assert.equal(info.accepted+info.rejected.noV+info.rejected.fainter+info.rejected.noPosition.length,118218);
  assert.equal(info.accepted,stars.length);
  assert.equal(stars.filter(s=>s.bv===null).length,72);
  assert.equal(stars.filter(s=>s.plx<=0).length,868);
  assert(stars.every((s,i)=>Number.isInteger(s.id)&&s.v<=8.5&&(!i||s.v>=stars[i-1].v)&&s.ra>=0&&s.ra<360&&Math.abs(s.dec)<=90));
  assert.equal(stars.filter(s=>s.dec>=0).length,30467);
  for(const row of raw){
    const f=row.split("|"),s=byId.get(+f[1]);
    assert.deepEqual([s.id,s.ra,s.dec,s.pmRA,s.pmDE,s.plx,s.v,s.bv],
      [1,8,9,12,13,11,5,37].map(i=>f[i].trim()?Number(f[i]):null));
  }
  for(const predicate of [s=>s.bv==null,s=>s.plx<0,s=>Math.abs(s.pmRA)>3000,s=>s.v<0,s=>s.dec>89])
    assert(raw.some(row=>predicate(byId.get(Number(row.split("|")[1])))));
  assert.equal(m.names[60718],"Acrux");assert.equal(m.names[61084],"Gacrux");
  for(const id of Object.keys(m.names))assert(byId.has(+id));
  assert.throws(()=>require("../scripts/catalog.cjs")(Buffer.from("partial")) ,/Incomplete/);
});
test("42 unrefracted directions against full ERFA atco13 on two dates",t=>{
  const errors=[];
  for(const name of ["Cape Town","Sydney"]) assert.deepEqual(sites[name],ref.sites[name]);
  for(const a of ref.samples){
    const state={...initialState(),start:Date.parse(a.utc)};
    const sky=createSky([byId.get(a.hip)],state);
    const v=snapshot(sky,ref.sites[a.site],0).dir(a.hip,1);
    const residual=3600*chord(v,m.polar((90-a.az)*D,a.alt*D));
    errors.push(residual);assert(residual<1,JSON.stringify({a,residual}));
  }
  assert.equal(errors.length,42);
  t.diagnostic("arcsec max "+Math.max(...errors)+" RMS "+Math.sqrt(errors.reduce((v,x)=>v+x*x,0)/errors.length));
});
test("Opening darkness, ERFA GMST06 bracket and westward disk phase",()=>{
  const o=initialState();
  assert.equal(o.duration,4*3600);
  for(let j=0;j<=240;j++) assert(m.sunAltitude(o.start+j*60000,o.site)<-18);
  const s=initialState("Cape Town sketch"),sky=createSky(tiny,s);
  assert.deepEqual([s.start,s.start+s.duration*1000],ref.gmst06Sketch);
  close(m.lmst(s.start,s.site[1]),12,2e-7);
  close(m.lmst(s.start+s.duration*1000,s.site[1]),14,2e-7);
  close(2*Math.atan(250/m.camera(s,900,500).k)/D,84);
  const e=sky.data.get(s.selected);
  close(m.wrap(s.site[1]*D-Math.atan2(e.p[1],e.p[0])),m.wrap(m.lmst(s.start,s.site[1])*PI/12-e.ra));
  assert.equal(m.place(s.config,0,-PI/2,0),null);
  vector(m.place(s.config,1,PI/2,0),[0,0,1]);
});
test("Crux angular separation by chord before projection at start, middle and end",t=>{
  for(const b of [[1,0,0],[-1,0,0]])close(angle(b,[1,0,0]),chord(b,[1,0,0]));
  assert.equal(angle(null,[1,0,0]),null);
  const s=initialState("Cape Town sketch"),sky=createSky(tiny,s);
  for(const f of [0,.5,1]){
    const q=measurements(sky,s,f);
    for(const i of [0,1])close(q.angles[i],chord(...s.pair.map(id=>q.snap.dir(id,i))));
    t.diagnostic(q.angles.join(", "));
  }
});
test("Local pole altitude, equatorial horizon, upright senses, zenith, and sidereal repeat",()=>{
  for(const lat of [-90,-38,0,38,90]){
    const o=observer([lat,35],false),sign=lat>=0?1:-1;
    const pole=o.local([0,0,sign]),h=m.horizontal(pole,o.polar);
    close(h.alt,Math.abs(lat));
    if(o.polar)assert.equal(h.az,null);
    else close(h.az,sign===1?0:180);
    const cam=m.camera({...initialState(),az:sign===1?0:180,el:h.alt},900,500);
    const v=o.world(unit(add(pole,cam.X,.08)));
    const p=cam.project(o.local(m.rotate(v,[0,0,0],[0,0,1],-.01)),true);
    assert.equal(Math.sign(250-p[1]),sign);
  }
  assert.equal(m.horizontal([0,0,1]).az,null);
  const s={...initialState(),duration:SID},sky=createSky(tiny,s);
  for(const id of sky.data.keys())for(const i of [0,1])
    close(angle(snapshot(sky,s.site,0).dir(id,i),snapshot(sky,s.site,1).dir(id,i)),0,i?.0003:1e-9);
});
test("AE distance, rigid motion, zero, reversed, group, preset equality",()=>{
  for(const lat of [-90,-45,0,45,90])close(norm(observer([lat,67],true).pos),(90-lat)/180);
  const s=initialState(),sky=createSky(tiny,s),exp=createSky(tiny,{...s,mode:"Experimental"});
  const length=(k,f)=>norm(add(...s.pair.map(id=>k.at(f).world(k.data.get(id))),-1));
  for(const f of [0,.25,.75,1]){
    close(length(sky,f),length(sky,0));
    for(const id of sky.data.keys())vector(sky.at(f).world(sky.data.get(id)),exp.at(f).world(exp.data.get(id)));
  }
  const c={...s.config,tilt:43,node:92,x:.22,y:-.3,z:.1};
  const tilted=createSky(tiny,{...s,config:c});
  close(length(tilted,1),length(tilted,0));
  const reverse=createSky(tiny,{...s,config:{...c,sign:1,group:[61084],groupSpeed:0}});
  vector(reverse.at(1).world(reverse.data.get(60718)),tilted.at(-1).world(tilted.data.get(60718)));
  vector(reverse.at(1).world(reverse.data.get(61084)),reverse.data.get(61084).p);
});
test("Shared quarter turn and off-axis sightlines without observer feedback",()=>{
  const n=[0,0,1],o=[0,0,0],p=[2,0,1],world=()=>m.rotate(p,o,n,PI/2);
  const w=world(),other=m.ray(w,[-1,0,0]);
  vector(w,[0,2,1]);vector(other,unit([1,2,1]));
  vector(m.ray(w,[1,0,0]),unit([-1,2,1]));
  close(m.horizontal(m.ray(w,[1,0,0])).alt,Math.atan(1/Math.sqrt(5))/D);
  vector(m.ray(w,[0,2,0]),[0,0,1]);
  vector(world(),w);vector(m.ray(world(),[-1,0,0]),other);
  assert.deepEqual(n,[0,0,1]);assert.equal(m.ray(w,w),null);
});
test("Nearest positive surface intersections, contact, tangent, finite boundary and miss",()=>{
  const c=m.defaults(),o=[0,0,0];
  for(const shape of ["Hemisphere","Ellipsoid","Paraboloid","Plane"]){
    const a={...c,shape,height:2};
    vector(m.hit(a,o,[0,0,1]).p,[0,0,shape==="Hemisphere"?1:2]);
    assert(!m.hit(a,[2,0,0],[0,0,1]).p);
  }
  vector(m.hit(c,[-2,0,0],[1,0,0]).p,[-1,0,0]);
  vector(m.hit(c,[-2,1,0],[1,0,0]).p,[0,1,0]);
  assert.equal(m.hit(c,[1,0,0],[1,0,0]).reason,"contact");
  assert.equal(m.hit({...c,shape:"Plane"},o,[1,0,0]).reason,"parallel");
  assert(!m.hit(c,[0,0,0],[0,0,-1]).p);
});
test("Every fitted ID, coverage, site transfer and lock invariants",t=>{
  const s=initialState(),sky=createSky(stars,s);
  s.fit=m.calibrate(sky,s.site);s.locked=true;
  const saved=JSON.stringify(s.fit),k=createSky(stars,s),base=snapshot(k,s.site,0);
  let total=0;
  for(const [id,e] of k.data){
    assert.equal(byId.get(id),e.s);
    if(e.p){close(angle(base.dir(id,0),base.dir(id,1)),0,1e-9);total++}
    else {assert(base.dir(id,1)[2]<0);assert.equal(s.fit.missing[id],"below")}
  }
  assert.equal(total,s.fit.counts.matched);assert.equal(total+s.fit.counts.below,stars.length);
  const initial=compare(k,s.site,0,s.limit);
  close(initial.rms,0);assert.equal(initial.missing+initial.extra,0);
  for(const city of ["Sydney","Ushuaia","Cape Town"]){
    const moved=compare(k,sites[city],.5,s.limit);assert(moved.rms>0);
    t.diagnostic(city+" at midpoint · "+JSON.stringify(moved));
  }
  assert.equal(JSON.stringify(s.fit),saved);
  assert.deepEqual(compare(k,s.site,0,s.limit),initial);
  const changed=createSky(stars,{...s,site:sites.Sydney,focal:180,roll:50,refraction:true,noise:true,iso:400});
  assert.deepEqual(compare(changed,s.site,0,s.limit),initial);
});
test("Linked lens inverses, refraction domain, meridian motions",()=>{
  const s=initialState(),sky=createSky(tiny,s);
  for(const lens of ["Rectilinear","Equidistant fisheye"]){
    const cam=m.camera({...s,lens,roll:17},900,500);
    for(const p of [[600,205],[450,250],[460,300]]){
      const u=cam.inverse(...p),q=cam.project(u);
      close(q[0],p[0]);close(q[1],p[1]);
    }
  }
  assert.equal(m.refract([0,0,-1]),null);vector(m.refract([0,0,1]),[0,0,1]);
  close(m.horizontal(m.refract([0,1,0])).alt,34/60);
  for(const i of [0,1]){
    const signs=[58484,122].map(id=>Math.sign(m.motion(sky,s.site,.7,id,i).horizontal));
    assert.deepEqual(signs,i?[1,-1]:[1,1]);
  }
});
test("Reproducible self-contained build and embedded licenses",()=>{
  const html=fs.readFileSync(output,"utf8");
  assert(html===build());
  assert.doesNotMatch(html,/<(?:img|script|link)[^>]+(?:src|href)=["']https?:|star-trail-modes|\{\{\w+\}\}/i);
  assert.match(html,/CC BY-NC 3.0 IGO/);assert.match(html,/NumFOCUS Foundation/);
  assert(html.includes(fs.readFileSync("assets/potw2150a.jpg").toString("base64")));
});
test("Disk direction-rate residual vanishes on axis and at rest, transit roots change sign",()=>{
  const s=initialState(),sky=createSky(tiny,s);
  close(m.rotationResidual(sky,[90,0],.7,8.5).rms,0);
  assert(m.rotationResidual(sky,s.site,.7,8.5).rms>0);
  const fixed=createSky(tiny,{...s,config:{...s.config,speed:0}});
  close(m.rotationResidual(fixed,s.site,.7,8.5).rms,0);
  assert.equal(m.transit(fixed,s.site,122,0),null);
  for(const id of [58484,122])for(const i of [0,1]){
    const q=m.transit(sky,s.site,id,i);
    assert.equal(q.side,id===122&&!i?"N":"S");
    const east=f=>snapshot(sky,s.site,f).dir(id,i)[0];
    close(east(q.f),0);
    assert(east(q.f-1e-6)*east(q.f+1e-6)<0);
  }
});
test("Off-surface counts, V-selected tracks, finite-plane misses and no synthetic IDs",()=>{
  const s=initialState();
  const sky=createSky(stars,{...s,config:{...s.config,shape:"Plane",radius:.3}});
  const fit=m.calibrate(sky,s.site);
  assert(fit.counts.miss>0&&fit.counts.matched>0);
  const ids=Object.keys(fit.points).concat(Object.keys(fit.missing)).map(Number);
  assert.equal(new Set(ids).size,stars.length);assert(ids.every(id=>byId.has(id)));
  const moved=createSky(stars,{...s,config:{...s.config,tilt:90}});
  const counts=compare(moved,s.site,1,5.6);
  assert(counts.off>0&&counts.below>0);
  const empty=compare(moved,s.site,1,-2);
  assert.equal(empty.rms,null);
});
test("Photographic paths and time-stamped CSV resolve to original catalog IDs",()=>{
  // Use the actual sampler and CSV code. Only raster backgrounds need a DOM.
  const src=name=>fs.readFileSync("src/"+name+".js","utf8");
  const functions=["nutation","astronomy","model","photo"].map(src).join("\n")+
    "\n"+src("files").split("function serialize")[0];
  const {exposure,csvText}=new Function(functions+`
    landscape=()=>null;
    const iso=x=>new Date(Math.round(x)).toISOString();
    const modelName=i=>i?"Globe prediction":"Gleason disk";
    const diff=(a,b)=>a==null||b==null?null:a-b;
    return {exposure,csvText};
  `)();
  const s={...initialState("Cape Town sketch"),limit:8.5,duration:60,milky:false};
  const sky=createSky(stars,s);
  for(const lens of ["Rectilinear","Equidistant fisheye"]){
    for(const focal of [14,200]){
      for(const i of [0,1]){
        const q=snapshot(sky,s.site,.5).dir(60718,i),aim=m.horizontal(q);
        const ex=exposure({...s,lens,focal,az:aim.az,el:aim.alt},sky,s.site,i);
        assert(ex.lookup.has(60718));
        for(const tr of ex.tracks){
          assert.equal(tr.e.s,byId.get(tr.e.s.id));
          let last=null;
          for(const p of tr.points){
            assert(p.every((v,j)=>j===4||Number.isFinite(v)));
            if(!p[4]){
              assert(last&&last[3]<p[3]);
              assert(Math.hypot(last[0]-p[0],last[1]-p[1])<=15.001);
            }
            last=p;
          }
        }
      }
    }
  }
  const series=[0,.5,1].map(f=>measurements(sky,s,f));
  const [header,...rows]=csvText(s,sky,series).trim().split("\r\n");
  assert(header.includes("Globe prediction")&&header.includes("Gleason disk"));
  for(const [j,row] of rows.entries()){
    const values=row.split(",");
    for(const k of [5,6,7])assert(byId.has(+values[k]));
    for(const i of [0,1]){
      close(+values[11+i*7],chord(...s.pair.map(id=>series[j].snap.dir(id,i))));
    }
  }
});
