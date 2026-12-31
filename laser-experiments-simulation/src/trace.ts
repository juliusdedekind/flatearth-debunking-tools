import { R, axes, local, elevation, root, type Point, type Path, type Scene } from './geometry'
import type { Field } from './air'

type Vector = [number, number, number, number, number, number]
const { sin, cos, hypot, abs, min, max } = Math
function add(q: Vector, v: Vector, t: number): Vector {
  return [
    q[0] + v[0] * t,
    q[1] + v[1] * t,
    q[2] + v[2] * t,
    q[3] + v[3] * t,
    q[4] + v[4] * t,
    q[5] + v[5] * t
  ]
}
// State in metres and a unit direction, origin on the water under the laser.
// Reverse solves in the original field with the receiver as the ray origin.
export function trace(
  scene: Scene,
  field: Field,
  reference: boolean,
  pitch: number,
  yaw = 0,
  maxStep = 160,
  reverse = false,
  z0 = 0,
  keep = true
): Path {
  const { D, a, b, sphere } = scene,
    sign = reverse ? -1 : 1
  const start = reverse ? D : 0,
    phi = sphere ? start / R : 0,
    H = reverse ? b : a
  const along = sign * cos(pitch) * cos(yaw)
  let q: Vector = [
    sphere ? (R + H) * sin(phi) : start,
    H - 2 * (R + H) * sin(phi / 2) ** 2,
    z0,
    along * cos(phi) + sin(pitch) * sin(phi),
    sin(pitch) * cos(phi) - along * sin(phi),
    cos(pitch) * sin(yaw)
  ]
  const describe = ([x, y, z, u, v, w]: Vector): Point => ({
    ...local(x, y, z, sphere),
    ...axes(sphere ? R * Math.atan2(x, R + y) : x, u, v, sphere),
    z,
    angle: elevation(x, y, z, u, v, w, sphere)
  })
  const points: Point[] = []
  let end = describe(q),
    near = end,
    width = 0
  function done(status: Path['status'], reason?: string): Path {
    if (points.at(-1) !== end) points.push(end)
    return { status, pitch, yaw, points, min: near, end, reason }
  }
  function diff([x, y, z, u, v, w]: Vector): Vector {
    const { h, d } = local(x, y, z, sphere),
      air = field.read(d, h)
    width = air.width
    const gh = reference ? -air.bis / R : air.gh
    const gd = reference ? 0 : air.gd
    let gx = gd,
      gy = gh,
      gz = 0
    if (sphere) {
      const f = gh / (R + h),
        g = (gd * R) / (x * x + (R + y) ** 2)
      gx = x * f + (R + y) * g
      gy = (R + y) * f - x * g
      gz = z * f
    }
    const s = gx * u + gy * v + gz * w
    return [u, v, w, gx - u * s, gy - v * s, gz - w * s]
  }
  function advance(t: number, k: Vector): Vector {
    const l = diff(add(q, k, t / 2)),
      m = diff(add(q, l, t / 2)),
      n = diff(add(q, m, t))
    const next = q.slice() as Vector
    for (let i = 0; i < 6; i++) next[i] += (t / 6) * (k[i] + 2 * l[i] + 2 * m[i] + n[i])
    const norm = hypot(next[3], next[4], next[5])
    next[3] /= norm
    next[4] /= norm
    next[5] /= norm
    return next
  }
  if (H > field.top) return done('unresolved', 'Instrument outside air profile')
  if (H <= 0) return done('blocked')
  let length = maxStep
  for (let count = 0; count < 12000; count++) {
    if (keep || count === 0) points.push(end)
    const k = diff(q)
    const scale = min(1, maxStep / 160)
    length = min(
      maxStep,
      length * 1.7,
      max(0.01, (0.22 * width * scale) / max(1e-9, abs(end.angle))),
      Math.sqrt((width * scale) / (hypot(k[3], k[4], k[5]) + 1e-12))
    )
    if (length < 0.0001) return done('unresolved', 'Step size exhausted')
    let next = advance(length, k),
      p = describe(next)
    // Enter the next layer before allowing a long step through a thin inversion.
    const thin = (from: number, to: number) => {
      const levels = field.heights
      if (!levels) return false
      const lo = min(from, to),
        hi = max(from, to)
      for (let i = 1; i < levels.length; i++) {
        if (hi > levels[i - 1] && lo < levels[i] && hi - lo > (levels[i] - levels[i - 1]) * 0.3 * scale)
          return true
      }
      return false
    }
    // Compare integrated motion with the midpoint rule to resolve rapid changes.
    while (length > 0.05) {
      const mid = diff(add(q, k, length / 2))
      const err = hypot(
        next[3] - q[3] - mid[3] * length,
        next[4] - q[4] - mid[4] * length,
        next[5] - q[5] - mid[5] * length
      )
      if (err < 2e-9 * scale && !thin(end.h, p.h)) break
      length /= 2
      next = advance(length, k)
      p = describe(next)
    }
    const at = (s: number) => describe(advance(s, k))
    const board = (p: Point) => (reverse ? -p.d : p.d - D)
    const reached = board(p) >= -1e-9
    if (reached) {
      length = root((s) => board(at(s)), 0, length)
      p = at(length)
    }
    if ((p.d - end.d) * sign <= 0) return done('unresolved', 'Ray turns away from board')
    // Split at a local extremum even when both integration endpoints are dry.
    const events: [number, Point][] = []
    if (end.angle * p.angle < 0) {
      const t = root((s) => at(s).angle, 0, length)
      events.push([t, at(t)])
    }
    events.push([length, p])
    let last = 0
    for (const [t, pt] of events) {
      if (pt.h <= 1e-8) {
        end = pt.h < 0 ? at(root((r) => at(r).h, last, t)) : pt
        end.h = 0
        near = end
        return done('blocked')
      }
      if (pt.h > field.top) {
        end = at(root((r) => at(r).h - field.top, last, t))
        return done('unresolved', 'Above profile ceiling')
      }
      // Equal endpoint minima may differ by the shooting residual. Keep the first.
      if (pt.h < near.h - 1e-7) near = pt
      if (keep && pt !== p) points.push(pt)
      last = t
    }
    q = next
    end = p
    if (reached) return done('board')
  }
  return done('unresolved', 'Step budget exhausted')
}
