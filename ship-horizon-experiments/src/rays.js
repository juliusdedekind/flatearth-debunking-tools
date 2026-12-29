import { top } from './air.js'
export const R = 6371000,
  rad = Math.PI / 180
const { sin, cos, tan, atan2, acos, abs, min, max } = Math
export const models = ['Sphere · Straight', 'Sphere · Refracted', 'Plane · Straight', 'Plane · Refracted']
export function medium(index, H, air) {
  if (!(H > 0 && H <= 300) || !models[index]) throw Error('Check lens height and model.')
  if (index % 2 && (!air?.n || !air.g)) throw Error('Refracted models require an air profile.')
  return { H, c: index < 2 ? 1 / R : 0, air: index % 2 ? air : null, index }
}
export function straightAngle({ H, c }, d, h) {
  return c ? atan2(h - H - (1 / c + h) * 2 * sin((c * d) / 2) ** 2, (1 / c + h) * sin(c * d)) : atan2(h - H, d)
}
export function direct({ H, c }, a, x) {
  const h =
    (H +
      (c ? (2 * sin((x * c) / 2) ** 2) / c : 0) +
      (sin(a) * x * (c ? sin(x * c) / (x * c || 1) : 1)) / cos(a)) /
    (cos(x * c) - tan(a) * sin(x * c))
  return { h, a: a + x * c }
}

// x is arc length on the datum. alpha is measured relative to the moving horizontal.
// RK4 remains regular at alpha=0. Resolve the closest approach inside each step.
export function trace(m, launch, d, maxStep = 160, path = null, extend = 0) {
  const { H, c, air } = m
  if (!Number.isFinite(launch) || abs(launch) >= 1.55 || !(d >= 0 && d <= 200000 && maxStep > 0))
    throw Error('Invalid ray.')
  let x = 0,
    h = H,
    a = launch,
    low = H,
    hit = Infinity,
    turns = 0
  const g = air ? air.g : () => 0
  const layer = air?.a
  path?.push([x, h])
  for (let i = 0; x < d; i++) {
    if (i >= 30000 || abs(a) > 1.55 || h >= top)
      return { h, a, low, hit, x, turns, status: h >= top ? 'escape' : 'limit' }
    const v = (1 + c * h) * tan(a),
      k = c + (1 + c * h) * g(h)
    let s = min(maxStep, d - x)
    if (layer) {
      // Resolve the marine exponential and the adjustable transition in height.
      const gap = max(0, layer.base - h, h - layer.base - layer.depth)
      const dh = min(0.045 + max(0, h) * 0.1, layer.change ? layer.depth / 110 + gap * 0.4 : Infinity)
      s = min(s, dh / (abs(v) + Math.sqrt(dh * abs(k)) + 0.000001))
    }
    const y2 = h + (s * v) / 2,
      b2 = a + (s * k) / 2
    const v2 = (1 + c * y2) * tan(b2),
      k2 = c + (1 + c * y2) * g(y2)
    const y3 = h + (s * v2) / 2,
      b3 = a + (s * k2) / 2
    const v3 = (1 + c * y3) * tan(b3),
      k3 = c + (1 + c * y3) * g(y3)
    const y4 = h + s * v3,
      b4 = a + s * k3
    const v4 = (1 + c * y4) * tan(b4),
      k4 = c + (1 + c * y4) * g(y4)
    const next = h + (s * (v + 2 * v2 + 2 * v3 + v4)) / 6,
      end = a + (s * (k + 2 * k2 + 2 * k3 + k4)) / 6
    const slope = (1 + c * next) * tan(end)
    const at = (t) =>
      h + t * (s * v + t * (3 * (next - h) - s * (2 * v + slope) + t * (s * (slope + v) - 2 * (next - h))))
    let t = 1
    if (a * end < 0) turns++
    if (a < 0 && end > 0) t = -a / (end - a)
    low = min(low, next, t < 1 ? at(t) : next)
    if (low <= 0 && hit === Infinity) {
      let l = 0,
        r = at(t) <= 0 ? t : 1
      for (let j = 0; j < 30; j++) {
        const mid = (l + r) / 2
        if (at(mid) > 0) l = mid
        else r = mid
      }
      hit = x + s * r
      path?.push([hit, 0])
      // A short continuation only constructs the local tangent for the near side of a ship.
      if (hit < d - extend || !extend)
        return { h: 0, a: a + (end - a) * r, x: hit, low, hit, turns, status: 'water' }
      const continuation = direct({ H: 0, c }, a + (end - a) * r, d - hit)
      return { ...continuation, x: d, low, hit, turns, status: 'water' }
    }
    x += s
    h = next
    a = end
    if (hit === Infinity) path?.push([x, h])
  }
  return { h, a, x, low, turns, hit, status: hit < Infinity ? 'water' : 'range' }
}

// Critical invariant on the downward path. A local barrier above the eye can
// return rising rays or form a duct. Do not call a finite tracing boundary a horizon.
export function horizon(m) {
  const { H, c, air } = m
  if (!air)
    return c
      ? { angle: -acos(1 / (1 + H * c)), d: acos(1 / (1 + H * c)) / c, kind: 'tangent' }
      : { kind: 'No finite horizon', angle: null, d: null }
  const N = (h) => air.n(h) * (1 + c * h)
  let bottom = N(0),
    peak = 0,
    upper = N(H)
  for (let h = 0.05; h < H; h += 0.05)
    if (N(h) < bottom) {
      bottom = N(h)
      peak = h
    }
  for (let h = H; h <= top; h += 0.1) upper = min(upper, N(h))
  const eye = N(H),
    limit = min(bottom, eye),
    edge = -acos(min(1, limit / eye))
  if (upper < eye - 1e-12 || peak || bottom >= eye)
    return {
      kind: 'Turning / profile dependent',
      angle: null,
      d: null,
      edge,
      ceiling: acos(min(1, upper / eye))
    }
  // Integrate dx/dh from tangency with h=u² to remove the singularity.
  let d = 0
  const du = Math.sqrt(H) / 512
  for (let i = 0; i < 512; i++) {
    const u = (i + 0.5) * du,
      h = u * u
    d += (2 * u * du) / ((1 + c * h) * Math.sqrt(max(1e-18, (N(h) / bottom) ** 2 - 1)))
  }
  return { kind: 'tangent', angle: edge, d, edge }
}

// Backward launch fan. Concentrate samples at transitions, changes of parity,
// grazing, and where linear interpolation would displace an image.
export function fan(m, d, hz = horizon(m), step = 160, tol = 1.4e-7) {
  const { H, c, air } = m
  if (!(d >= 250 && d <= 65000)) throw Error('Range outside 250 m – 65 km.')
  const rows = []
  let limited = false
  const sample = (angle) => {
    const p = trace(m, angle, d, step, null, 260)
    if (p.status === 'limit') limited = true
    return {
      angle,
      h: p.h,
      a: p.a,
      hit: min(d + 500, p.hit),
      ok: p.x >= d - 1e-6 && p.status !== 'escape' && p.status !== 'limit',
      turns: p.turns
    }
  }
  function sub(l, r, depth) {
    const mid = sample((l.angle + r.angle) / 2)
    const error = abs(mid.h - (l.h + r.h) / 2) + 220 * abs(mid.a - (l.a + r.a) / 2)
    const width = r.angle - l.angle
    const split =
      mid.ok !== l.ok ||
      mid.ok !== r.ok ||
      (mid.ok &&
        (error > tol * max(50, min(d / cos(mid.angle) ** 2, abs(r.h - l.h) / width)) ||
          abs(mid.hit - (l.hit + r.hit) / 2) > 0.12 ||
          l.turns !== r.turns))
    // At a critical level, even a tiny launch interval can span metres at
    // the target. Resolve the transition through the waterline separately.
    const contact = (l.hit < d) !== (r.hit < d) &&
      (l.ok && r.ok ? abs(l.h - r.h) > 0.001 : hz.angle == null)
    if ((contact || (split && width > tol * 0.25)) && depth < 34 && rows.length < 7960) {
      sub(l, mid, depth + 1)
      sub(mid, r, depth + 1)
    } else {
      if (rows.length >= 7960) limited = true
      rows.push(l)
    }
  }
  if (air) {
    const lo = straightAngle(m, d - 220, 0) - 0.012
    // From a high overlook the far edge, not the near edge, sets the
    // largest launch angle to a point below the lens.
    const hi = max(straightAngle(m, d - 220, 160), straightAngle(m, d + 220, 160)) + 0.012
    const seeds = [lo, hi, 0, straightAngle(m, d, 0), straightAngle(m, d, 130), hz.edge]
    for (let i = 1; i < 64; i++) seeds.push(lo + ((hi - lo) * i) / 64)
    // Sample the optical boundary layer densely even in a wide near view.
    for (let i = -64; i <= 64; i++) seeds.push(i * 0.0001)
    const points = [...new Set(seeds.filter((x) => x >= lo && x <= hi))].sort((a, b) => a - b).map(sample)
    for (let i = 1; i < points.length; i++) sub(points[i - 1], points[i], 0)
    rows.push(points.at(-1))
  }
  return { m, d, rows, hz, limited }
}

export function target(f, h, range = f.d) {
  const { m, d, hz, rows } = f
  if (!m.air) {
    const a = straightAngle(m, range, h)
    return range > hz.d && hz.d != null && a < hz.angle - 1e-13 ? [] : [{ angle: a, inverted: false }]
  }
  const images = []
  const dx = range - d
  let last
  for (const p of rows) {
    const y = p.h + (1 + m.c * p.h) * tan(p.a) * dx + 0.5 * (m.c + m.air.g(p.h)) * dx * dx
    if (last && last.p.ok && p.ok && y !== last.y) {
      const t = (h - last.y) / (y - last.y)
      if (t >= 0 && t <= 1 && last.p.hit + t * (p.hit - last.p.hit) >= range - 0.001) {
        const angle = last.p.angle + t * (p.angle - last.p.angle)
        if (abs((images.at(-1)?.angle ?? -4) - angle) > 1e-10) images.push({ angle, inverted: y < last.y })
      }
    }
    last = { p, y }
  }
  return images
}
export function intervals(f) {
  const { m, d, hz } = f
  if (!m.air)
    return [{ low: hz.d !== null && d > hz.d ? direct(m, hz.angle, d).h : 0, high: Infinity, inverted: false }]
  const bands = []
  let last, band
  for (const p of f.rows) {
    if (!p.ok || p.hit < d) {
      last = band = null
      continue
    }
    if (last) {
      const inverted = p.h < last.h
      if (!band || inverted !== band.inverted) {
        band = { low: last.h, high: last.h, inverted }
        bands.push(band)
      }
      band.low = min(band.low, p.h)
      band.high = max(band.high, p.h)
    }
    last = p
  }
  // Include the exact datum if the interpolated first contact reaches it.
  if (bands.length && target(f, 0).length) {
    const b = bands.reduce((l, r) => (l.low < r.low ? l : r))
    if (b.low < 0.01) b.low = 0
  }
  return bands
}

export function probe(m, a, hz = horizon(m)) {
  const p = trace(m, a, 200000)
  let status = p.status
  if (p.turns >= 2 && status === 'range') status = 'trapped'
  if (status === 'range') status = '200 km limit'
  if (status === 'escape') status = 'profile exit'
  if (hz.angle != null && Math.abs(a - hz.angle) < 1e-11 && hz.d <= 200000)
    return { status: 'grazing', x: hz.d, turns: 0 }
  return { ...p, status }
}
