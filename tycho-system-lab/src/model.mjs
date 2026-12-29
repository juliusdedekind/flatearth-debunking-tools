// Geometric states use km, seconds, TDB and fixed J2000 ecliptic axes.
// Adapted from Earth Orbit Lab's type-2 recurrence. Preserve the SSB origin
// through evaluation, including the EMB offsets for Earth and the Moon.
export const TAU = 2 * Math.PI,
  DEG = TAU / 360,
  ARC = 3600 / DEG
export const AU = 149597870.7,
  C = 299792.458,
  DAY = 86400,
  SID = 86164.09054
export const YEAR = 365.25636,
  GM = 132712440041.27942,
  GE = 398600.435507
export const START = Date.UTC(2024, 6, 1),
  JD = 2460492.5,
  OPEN = 199,
  END = 366
export const ZERO = [0, 0, 0]
export const mul = (a, k) => a.map((x) => x * k)
export const add = (a, b) => a.map((x, i) => x + b[i])
export const sub = (a, b) => a.map((x, i) => x - b[i])
export const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0)
export const norm = (a) => Math.hypot(...a)
export const unit = (a) => mul(a, 1 / norm(a))
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const longitude = ([x, y]) => Math.atan2(y, x) / DEG
export const polar = (lon, lat = 0) => [
  Math.cos(lon) * Math.cos(lat),
  Math.sin(lon) * Math.cos(lat),
  Math.sin(lat)
]
export function ecliptic([x, y, z]) {
  const e = 84381.448 / ARC
  return [x, y * Math.cos(e) + z * Math.sin(e), z * Math.cos(e) - y * Math.sin(e)]
}

export function ephemeris(records) {
  function segment(id, t) {
    const { start, dt, data } = records[id]
    const row = data[Math.floor((t - start) / dt)]
    if (!row) throw new RangeError('Date outside bundled DE442s records')
    const x = (t - row[0]) / row[1],
      n = (row.length - 2) / 3
    const p = [],
      v = []
    for (let axis = 0; axis < 3; axis++) {
      const k = 2 + axis * n
      let f0 = 1,
        f1 = x,
        d0 = 0,
        d1 = 1,
        a = row[k] + x * row[k + 1],
        b = row[k + 1]
      for (let i = 2; i < n; i++) {
        const f = 2 * x * f1 - f0,
          d = 2 * (f1 + x * d1) - d0
        a += row[k + i] * f
        b += row[k + i] * d
        f0 = f1
        f1 = f
        d0 = d1
        d1 = d
      }
      p.push(a)
      v.push(b / row[1])
    }
    return { p: ecliptic(p), v: ecliptic(v) }
  }
  return (day) => {
    if (!(day >= 0 && day <= 700)) throw new RangeError('Outside orbit atlas')
    const t = (JD - 2451545 + day) * DAY
    const emb = segment(3, t)
    function satellite(id) {
      const body = segment(id, t)
      return { p: add(emb.p, body.p), v: add(emb.v, body.v) }
    }
    return {
      sun: segment(10, t),
      earth: satellite(399),
      moon: satellite(301),
      mercury: segment(1, t),
      venus: segment(2, t),
      mars: segment(4, t)
    }
  }
}

// A time-dependent translation, with NO rotation of the axes.
export function frame(state, blend) {
  const origin = add(mul(state.sun.p, 1 - blend), mul(state.earth.p, blend))
  return Object.fromEntries(Object.entries(state).map(([name, { p }]) => [name, sub(p, origin)]))
}
export function geometry(p) {
  const ray = sub(p.mars, p.earth),
    ve = sub(p.earth, p.venus),
    vs = sub(p.sun, p.venus)
  const range = norm(ve)
  const elongation = (target) =>
    Math.acos(clamp(dot(unit(sub(target, p.earth)), unit(sub(p.sun, p.earth))), -1, 1)) / DEG
  return {
    ray,
    lon: longitude(ray),
    lat: Math.asin(ray[2] / norm(ray)) / DEG,
    marsAU: norm(ray) / AU,
    lit: (1 + dot(unit(ve), unit(vs))) / 2,
    diameter: 2 * Math.asin(6051.8 / range) * ARC,
    venusAU: range / AU,
    glare: elongation(p.venus),
    mercury: elongation(p.mercury)
  }
}
export function tracks(at) {
  const paths = [[], []]
  for (let day = 0; day <= END; day++) {
    const state = at(day)
    for (const [origin, path] of paths.entries()) {
      const g = geometry(frame(state, origin))
      let lon = g.lon
      if (day) lon += 360 * Math.round((path[day - 1].lon - lon) / 360)
      path.push({ ...g, lon, day })
    }
  }
  const stops = paths[0].filter(
    ({ lon, day }, i, p) => day > 0 && day < END && (lon - p[i - 1].lon) * (p[i + 1].lon - lon) < 0
  )
  return { paths, stops }
}

// Hold the fitted stellar direction fixed across the experiment. No mixing of
// secular drift with the annual ellipse. The tangent axes are +longitude,+latitude.
export function target(lon, lat, star) {
  if (star) {
    const n = ecliptic(polar(star.ra * DEG, star.dec * DEG))
    lon = longitude(n)
    lat = Math.asin(n[2]) / DEG
  }
  const a = lon * DEG,
    b = lat * DEG
  return {
    n: polar(a, b),
    east: polar(a + Math.PI / 2),
    north: polar(a, b + Math.PI / 2),
    distance: star ? 1000 / star.plx : 1,
    lon,
    lat
  }
}
export function orbit(day, earth, circular) {
  if (!circular) return { r: mul(earth.p, 1 / AU), v: earth.v }
  const angle = (TAU * day) / YEAR
  return { r: polar(angle), v: mul(polar(angle + Math.PI / 2), (TAU * AU) / (DAY * YEAR)) }
}
export function signals({ r, v }, { n, east, north, distance }, remove = false) {
  if (remove) r = v = ZERO
  const transverse = (a) => sub(a, mul(n, dot(n, a)))
  const plane = (a) => [dot(a, east), dot(a, north)]
  const baseline = plane(mul(transverse(r), -1)),
    perp = transverse(v)
  const radial = -dot(v, n)
  return {
    r,
    v,
    baseline,
    parallax: mul(baseline, 1 / distance),
    aberration: plane(mul(perp, ARC / C)),
    transverse: norm(perp),
    radial,
    line: 500 * (1 + radial / C)
  }
}

export function rotation(lat, tilt, remove = false) {
  const omega = remove ? 0 : TAU / SID
  const up = omega * Math.sin(lat * DEG)
  const rate = (up * 3600) / DEG
  // In north/up coordinates n̂=(sin tilt,cos tilt).
  const laser = (4 * 16 * omega * Math.sin((lat + tilt) * DEG)) / (632.8e-9 * 16)
  return {
    omega,
    rate,
    period: rate ? 360 / Math.abs(rate) : null,
    laser: Math.abs(laser) < 1e-11 ? 0 : laser,
    eastDrift: up * 100 * 10 ** 2
  }
}

export const need = (1000 * TAU ** 2 * AU) / (YEAR * DAY) ** 2,
  available = (1000 * GE) / AU ** 2
export const pull = (1000 * GM) / AU ** 2,
  speed = Math.sqrt((GM + GE) / AU)
export function twoBody(days) {
  const angle = (days * DAY * speed) / AU
  const position = mul(polar(angle), AU),
    velocity = mul(polar(angle + Math.PI / 2), speed)
  const body = (f) => ({ p: mul(position, f), v: mul(velocity, f) })
  return { earth: body(GM / (GM + GE)), sun: body(-GE / (GM + GE)) }
}
