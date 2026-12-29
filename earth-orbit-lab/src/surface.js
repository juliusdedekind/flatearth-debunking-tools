import { R, GE, SID, C, TAU, DEG, Z, add, mul, cross, norm, dot, unit, rotate, GM } from './math.js'
import { prime } from './reference.js'

const J2000ms = Date.UTC(2000, 0, 1, 12)
export function spinCorrection(ms, period) {
  return ((TAU * (ms - J2000ms)) / 1000) * (1 / period - 1 / SID)
}
// Render and clock samples use the same instant, without building display trails here.
export function surfaceAt(state, ms, site, period, phase, drop) {
  const angle = (prime(ms) + phase + spinCorrection(ms, period)) % TAU
  const marker = point({ ...state, angle }, ...site, period)
  const object = drop && !marker.reason ? drop.motion((ms - drop.start) / 1000) : null
  return { ...state, angle, point: marker, object }
}
export const threshold = TAU * Math.sqrt(R ** 3 / GE)
export const groundG = GE / R ** 2
export function point(s, lat, lon, period = SID) {
  const az = s.angle + lon * DEG,
    rho = Math.abs(lat) === 90 ? 0 : R * Math.cos(lat * DEG),
    w = TAU / period
  const q = [rho * Math.cos(az), rho * Math.sin(az), R * Math.sin(lat * DEG)]
  const v = mul(cross(Z, q), w),
    a = mul(cross(Z, v), w)
  const tide = (2 * (s.mu ?? GM) * R) / norm(s.p) ** 3
  const local =
    norm(s.v) > 0.01 * C ||
    s.speed > 0.01 * C ||
    norm(v) > 0.01 * C ||
    (s.mu ?? GM) / norm(s.p) / C ** 2 > 1e-4
  const forced = s.mode === 'fixed' && norm(s.extra) > 1e-10
  const reason = local
    ? 'Fast or strong-field case. Spin is a local estimate only.'
    : tide > groundG * 0.01
      ? 'Strong differential gravity. A rigid surface may fail.'
      : forced
        ? 'The imposed force drives the center. Release needs an unforced trial.'
        : ''
  return {
    q,
    v,
    a,
    tide,
    reason,
    local,
    period,
    spinRisk: w * w * R >= groundG,
    forceRisk: s.mode === 'fixed' && norm(s.extra) >= groundG,
    total: local ? null : add(s.a, a),
    velocity: local ? null : add(s.v, v)
  }
}
// A spherical contact constraint supplies support and static friction.
// Above local circular speed the initial radius is periapsis. In a uniform
// external field both particles share the origin's acceleration.
export function release(point) {
  const { q, v, period } = point
  const e = (R * norm(v) ** 2) / GE - 1
  if (point.reason) throw Error(point.reason)
  const ground = (dt, status) => {
    const turn = (dt * TAU) / period
    return { q: rotate(q, Z, turn), v: rotate(v, Z, turn), turn, spin: TAU / period, status }
  }
  if (e <= 1e-13) return (dt) => ground(dt, 'Ground contact')
  const p = R * (1 + e),
    u = unit(q),
    w = unit(v)
  const lap = e < 1 ? TAU * Math.sqrt((R / (1 - e)) ** 3 / GE) : Infinity
  // Universal Kepler equation for radial speed zero. Solve for the
  // universal anomaly divided by sqrt(R) using a monotone bracket.
  function cs(z) {
    if (Math.abs(z) < 0.001)
      return [
        0.5 - z / 24 + (z * z) / 720 - z ** 3 / 40320,
        1 / 6 - z / 120 + (z * z) / 5040 - z ** 3 / 362880
      ]
    const x = Math.sqrt(Math.abs(z))
    if (z > 0) return [(1 - Math.cos(x)) / z, (x - Math.sin(x)) / x ** 3]
    return [(Math.cosh(x) - 1) / -z, (Math.sinh(x) - x) / x ** 3]
  }
  return (dt) => {
    if (dt >= lap) return ground(dt - lap, 'Returned · contact')
    const tau = dt * Math.sqrt(GE / R ** 3)
    const equation = (x) => x + e * x ** 3 * cs((1 - e) * x * x)[1]
    let lo = 0,
      hi = 1
    while (equation(hi) < tau) hi *= 2
    for (let i = 0; i < 60; i++) {
      const x = (lo + hi) * 0.5
      if (equation(x) < tau) lo = x
      else hi = x
    }
    const x = (lo + hi) / 2,
      [c, s] = cs((1 - e) * x * x)
    const pos = add(mul(u, R * (1 - x * x * c)), mul(w, Math.sqrt(p * R) * (tau - x ** 3 * s)))
    // Resolve radial and transverse motion in the fixed periapsis basis.
    const radial = unit(pos)
    const velocity = mul(add(mul(u, -dot(radial, w)), mul(w, e + dot(radial, u))), Math.sqrt(GE / p))
    return {
      q: pos,
      v: velocity,
      turn: 0,
      spin: 0,
      remaining: lap - dt,
      status: e >= 1 ? 'Escape' : 'Airborne'
    }
  }
}
