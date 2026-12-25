// Right-handed Cartesian frame. Miles, hours, degrees at the UI boundary.
const Model = (() => {
  const {PI, sin, cos, asin, acos, atan2, hypot, sqrt} = Math;
  const DEG = PI / 180, R = 6371 / 1.609344, rim = PI * R, Z = [0, 0, 1];
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
  const dot = (a,b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const cross = ([a,b,c],[d,e,f]) => [b*f-c*e, c*d-a*f, a*e-b*d];
  const add = (a,b) => a.map((v,i) => v+b[i]);
  const sub = (a,b) => a.map((v,i) => v-b[i]);
  const mul = (a,k) => a.map(v => v*k);
  const unit = a => mul(a, 1/hypot(...a));
  const angle = (a,b) => atan2(hypot(...cross(a,b)), dot(a,b));
  const transform = (frame,v) => frame.map(axis => dot(axis,v));
  const world = ([x,y,z],[a,b,c]) => add(add(mul(x,a),mul(y,b)),mul(z,c));
  const sun = unit([-0.84,-0.45,0.30]);
  const radial = a => [sin(a), -cos(a), 0];
  const east = a => [cos(a), sin(a), 0];
  function point(lat, lon) {
    return mul(radial(lon*DEG), R * (90-lat)*DEG);
  }
  function geo([x,y]) {
    return {lat: clamp(90-hypot(x,y)/R/DEG,-90,90), lon: atan2(x,-y)/DEG};
  }
  // The image looks down -w. u is image right, v is up, w is toward the camera.
  function camera(yaw,pitch) {
    const u = east(yaw), w = add(mul(radial(yaw),cos(pitch)), mul(Z,sin(pitch)));
    return [u,cross(w,u),w];
  }
  function bodyFrame(spin, tilt) {
    // Columns of Rz(pi/2) Ry(tilt) Rz(spin). The spin axis is fixed in space.
    const zero = [0,cos(tilt),-sin(tilt)], e = [-1,0,0], pole = [0,sin(tilt),cos(tilt)];
    return [add(mul(zero,cos(spin)),mul(e,sin(spin))),
            add(mul(zero,-sin(spin)),mul(e,cos(spin))),pole];
  }
  function selenographic(v) {
    return {lat: atan2(v[2],hypot(v[0],v[1]))/DEG, lon: hypot(v[0],v[1])<1e-12 ? null : atan2(v[1],v[0])/DEG};
  }
  function normal(lat,lon) {
    return [cos(lat*DEG)*cos(lon*DEG),cos(lat*DEG)*sin(lon*DEG),sin(lat*DEG)];
  }
  function observe(o, center, radius, frame) {
    const pos = point(o.lat,o.lon), line = sub(center,pos), d = hypot(...line);
    const dir = mul(line,1/d), w = mul(dir,-1);
    const N = mul(radial(o.lon*DEG),-1), E = east(o.lon*DEG);
    const horizontal = hypot(line[0],line[1]);
    const overhead = horizontal < 1e-8;
    const az = overhead ? null : (atan2(dot(line,E),dot(line,N))/DEG+360)%360;
    // Keep +up along the projected local vertical. At zenith choose local north.
    const u = overhead ? mul(E,-1) : unit(cross(dir,Z)), v = cross(w,u);
    const k = radius/d, face = transform(frame,w);
    const north = frame[2];
    const roll = hypot(dot(north,u),dot(north,v))<1e-10 ? null : atan2(dot(north,u),dot(north,v))/DEG;
    return {...o, pos, line, d, dir, az, el: atan2(line[2],horizontal)/DEG,
      k, diameter: 2*asin(k)/DEG, face, ...{center:selenographic(face)}, roll, camera:[u,v,w]};
  }
  // Solid angle of the intersection of two finite-distance visible caps, in steradians.
  function lens(a,b,t) {
    const r = acos(a), s = acos(b);
    if (t >= r+s) return 0;
    if (t <= Math.abs(r-s)+1e-12) return 2*PI*(1-Math.max(a,b));
    const safeAcos = x => acos(clamp(x,-1,1));
    const A = safeAcos((b-a*cos(t))/(sin(r)*sin(t)));
    const B = safeAcos((a-b*cos(t))/(sin(s)*sin(t)));
    const C = safeAcos((cos(t)-a*b)/(sin(r)*sin(s)));
    return clamp(2*(PI-C-a*A-b*B),0,2*PI*(1-Math.max(a,b)));
  }
  function rate(p) {
    return p.mode === 'custom' ? p.spin : (p.mode === 'sync' ? 360/p.period : 0);
  }
  function solve(p, observers) {
    const phase = 2*PI*(p.time % p.period)/p.period;
    const center = add(mul(radial(phase),p.orbit),mul(Z,p.altitude));
    const frame = bodyFrame((rate(p)*p.time%360)*DEG,p.tilt*DEG);
    const views = observers.map(o => observe(o,center,p.diameter/2,frame));
    const pairs = [];
    views.forEach((a,i) => views.slice(i+1).forEach(b => {
      const t = angle(a.dir,b.dir);
      pairs.push({a,b,separation:t/DEG, percent:100*lens(a.k,b.k,t)/(4*PI)});
    }));
    return {center, frame, views, pairs, phase, radius:p.diameter/2};
  }
  // A perspective ray at fraction q of the projected angular radius. Also handles k=0
  // for the orthographic overview. This is the CPU counterpart of the fragment shader.
  function rayNormal(x,y,k) {
    const q = hypot(x,y);
    if (q > 1) return null;
    const t = 1/sqrt(1-k*k+k*k*q*q);
    const s = q*t, c = sqrt(Math.max(0,1-s*s)), z = sqrt(1-k*k)*t;
    const f = t*(z-k*c);
    return [x*f,y*f,c*z+k*s*s];
  }
  function normalToImage([x,y,z],k) {
    if (z < k) return null;
    const f = sqrt(1-k*k)/(1-k*z);
    return [x*f,y*f];
  }
  function sizeScale(views, normalized) {
    const tangent = v => Math.tan(v.diameter*DEG/2);
    const half = Math.max(Math.tan(15*DEG), ...views.map(v=>tangent(v)/0.88));
    return {fov:2*Math.atan(half)/DEG, fraction:v=>normalized?0.88:tangent(v)/half};
  }
  return {DEG, R, rim, Z, sun, clamp, dot, cross, add, sub, mul, unit, angle, transform, world,
    point, geo, camera, bodyFrame, selenographic, normal, observe, lens, rate, solve, rayNormal,
    normalToImage, sizeScale};
})();
if (typeof module !== 'undefined') module.exports = Model;
