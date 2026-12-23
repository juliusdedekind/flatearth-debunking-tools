// All model lengths are statute miles. Public angles are degrees, times are hours.
const RAD = Math.PI / 180;
const EARTH_RADIUS = 6371 / 1.609344;
const RIM = Math.PI * EARTH_RADIUS;
const VFOV = 64;
const REFERENCE = 0.53;
const TROPIC = 23.44;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const wrap = (x, n) => x - n * Math.floor(x / n);
const localHour = (greenwich, lon) => wrap(greenwich + lon / 15, 24);
const radiusAt = lat => (90 - lat) * RAD * EARTH_RADIUS;

// North polar azimuthal equidistant projection. Greenwich points down the map.
function project(lat, lon) {
  const r = radiusAt(lat);
  return { x: r * Math.sin(lon * RAD), y: r * Math.cos(lon * RAD) };
}
function unproject(x, y, centralLon = 0) {
  const r = Math.hypot(x, y);
  return { lat: 90 - Math.min(r / RIM, 1) * 180,
           lon: r < 1e-9 ? centralLon : Math.atan2(x, y) / RAD };
}
function diameterAngle(diameter, distance) {
  return 2 * Math.asin(diameter / (2 * distance)) / RAD;
}
function extrema({lat, orbit, height, diameter}) {
  const ro = radiusAt(lat), rs = radiusAt(orbit);
  return {
    max: diameterAngle(diameter, Math.hypot(height, ro - rs)),
    min: diameterAngle(diameter, Math.hypot(height, ro + rs))
  };
}
function measure(model, time) {
  const {lat, lon, orbit, height, diameter} = model;
  const observer = project(lat, lon);
  const sun = project(orbit, lon + (12 - time) * 15);
  const dx = sun.x - observer.x, dy = sun.y - observer.y;
  const horizontal = Math.hypot(dx, dy);
  const distance = Math.hypot(dx, dy, height);
  const east = dx * Math.cos(lon * RAD) - dy * Math.sin(lon * RAD);
  const north = -dx * Math.sin(lon * RAD) - dy * Math.cos(lon * RAD);
  const elevation = Math.atan2(height, horizontal) / RAD;
  const azimuth = horizontal < 1e-9 ? null : wrap(Math.atan2(east, north) / RAD, 360);
  const angle = diameterAngle(diameter, distance);
  const range = extrema(model);
  const change = 100 * (angle / range.max - 1);
  return {time, observer, sun, east, north, horizontal, distance, angle, azimuth, elevation,
          change: Math.abs(change) < 1e-10 ? 0 : change, ...range};
}

// Relative irradiance at a fixed luminosity. The scale is one for a receiver
// facing the Sun at 3,000 miles, independent of the selected location and day.
const beamAt = distance => (3000 / distance) ** 2;
const planeLight = (height, distance) => beamAt(distance) * height / distance;
function sunDirection(data, model) {
  return [data.east / data.distance, model.height / data.distance, data.north / data.distance];
}
function lightingAt(data, model) {
  const {distance, elevation} = data;
  const noon = Math.hypot(radiusAt(model.lat)-radiusAt(model.orbit), model.height);
  const beam = beamAt(distance), ground = planeLight(model.height, distance);
  const t = clamp((elevation-9)/33,0,1);
  return {
    direction: sunDirection(data, model),
    beam, ground, noonFraction: (noon/distance)**2,
    // Display-only tint. The physical light terms above are independent of color.
    warmth: 1 - t*t*(3 - 2*t)
  };
}

// Camera basis in the observer's east, up, north frame. Units are orthonormal.
function cameraFrame({yaw, pitch, roll}) {
  const y = yaw * RAD, p = pitch * RAD, r = roll * RAD;
  const sy = Math.sin(y), cy = Math.cos(y), sp = Math.sin(p), cp = Math.cos(p);
  const right = [cy, 0, -sy], up = [-sy * sp, cp, -cy * sp];
  return {
    forward: [sy * cp, sp, cy * cp],
    right: right.map((v,i) => v * Math.cos(r) + up[i] * Math.sin(r)),
    up: up.map((v,i) => v * Math.cos(r) - right[i] * Math.sin(r))
  };
}
const dot = (a,b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const focalLength = h => h / (2 * Math.tan(VFOV * RAD / 2));

// Exact perspective silhouette of a sphere. A ray u=(X/f,Y/f,1) is tangent
// where (u.s)^2 = (u.u)(1 - k^2), s = unit direction, k = sphere radius / d.
// Completing the square gives a radial ellipse and its displaced center.
function silhouette(frame, data, model, f, width, height) {
  const s = sunDirection(data, model);
  const x = dot(s, frame.right), y = dot(s, frame.up), z = dot(s, frame.forward);
  const k = model.diameter / (2 * data.distance);
  if (z <= k) return null;
  const q = z * z - k * k;
  const cx = f * x * z / q, cy = f * y * z / q;
  const major = f * k * Math.sqrt(1 - k*k) / q, minor = f * k / Math.sqrt(q);
  if (Math.abs(cx) > width/2 + major + 1 || Math.abs(cy) > height/2 + major + 1) return null;
  return {cx, cy, major, minor, angle: Math.atan2(y,x)};
}
