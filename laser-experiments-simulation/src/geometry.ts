export const R = 6371000,
  rad = Math.PI / 180
export type Point = { d: number; h: number; z: number; angle: number; up: number; forward: number }
// Height above the board's origin differs from radial water clearance
// when the ray passes laterally away from the route.
export function boardHeight(point: Point, sphere: boolean) {
  const { h, z } = point
  return sphere ? h - (z * z) / (R + h + sqrt((R + h) ** 2 - z * z)) : h
}
export function axes(d: number, x: number, y: number, sphere: boolean) {
  const phi = sphere ? d / R : 0
  return { forward: x * cos(phi) - y * sin(phi), up: x * sin(phi) + y * cos(phi) }
}
export type Path = {
  status: 'connected' | 'board' | 'blocked' | 'unresolved'
  pitch: number
  yaw: number
  points: Point[]
  min: Point
  end: Point
  reason?: string
  reverseError?: number
  angleError?: number
}
export type Scene = { a: number; b: number; D: number; sphere: boolean }
const { cos, sin, atan2, hypot, sqrt } = Math

// Source tangent frame. d is the arc to the radial cross-section plane.
// z is right of the route. h is the radial height, including lateral offset.
export function local(x: number, y: number, z: number, sphere: boolean) {
  if (!sphere) return { d: x, h: y }
  const r = hypot(x, R + y, z)
  return { d: R * atan2(x, R + y), h: (x * x + z * z + y * (2 * R + y)) / (r + R) }
}
export function elevation(
  x: number,
  y: number,
  z: number,
  ux: number,
  uy: number,
  uz: number,
  sphere: boolean
) {
  return Math.asin(sphere ? (x * ux + (y + R) * uy + z * uz) / hypot(x, y + R, z) : uy)
}
export function horizon(h: number) {
  return R * atan2(sqrt(h * (2 * R + h)), R)
}
export function baseline({ a, b, D }: Pick<Scene, 'a' | 'b' | 'D'>) {
  if (![D, a, b].every(Number.isFinite) || D <= 0 || D > 100000 || Math.min(a, b) < 0)
    throw Error('Invalid distance or height')
  const A = horizon(a),
    B = horizon(b),
    angle = Math.max(D - A, 0) / R
  const far = (2 * R * sin(angle / 2) ** 2) / cos(angle)
  const mid = R - ((R + a) * (R + b) * cos(D / (2 * R))) / (R + (a + b) / 2)
  return { sum: A + B, far, short: far - b, mid, k: 1 - (2 * R * (sqrt(a) + sqrt(b)) ** 2) / D ** 2 }
}
export function aim({ a, b, D, sphere }: Scene, k: number) {
  const phi = D / R
  const dx = sphere ? (R + b) * sin(phi) : D
  const dy = b - a - (sphere ? 2 * (R + b) * sin(phi / 2) ** 2 : 0)
  const v = (k * hypot(dx, dy)) / (2 * R)
  if (Math.abs(v) > 1) throw Error('No short arc spans the endpoints')
  return atan2(dy, dx) + Math.asin(v)
}
export function root(f: (x: number) => number, lo: number, hi: number) {
  const neg = f(lo) < 0
  for (let i = 0; i < 56 && hi - lo > 1e-9; i++) {
    const t = (lo + hi) / 2
    if (f(t) < 0 === neg) lo = t
    else hi = t
  }
  return (lo + hi) / 2
}
// Exact short arcs in the source vertical plane. Only sample for display
// after solving for the board, closest approach and first water contact.
export function geometric(scene: Scene, k: number, pitch?: number, yaw = 0, steps = 128, z0 = 0): Path {
  const { D, sphere, a } = scene,
    p = pitch ?? aim(scene, k),
    c = k / R
  const at = (s: number): Point => {
    const t = (s * c) / 2,
      len = t === 0 ? s : (s * sin(t)) / t
    const f = len * cos(p - t),
      x = f * cos(yaw),
      y = a + len * sin(p - t),
      z = z0 + f * sin(yaw)
    const u = p - 2 * t
    const pos = local(x, y, z, sphere)
    return {
      ...pos,
      ...axes(pos.d, cos(u) * cos(yaw), sin(u), sphere),
      z,
      angle: elevation(x, y, z, cos(u) * cos(yaw), sin(u), cos(u) * sin(yaw), sphere)
    }
  }
  const length = root((s) => at(s).d - D, 0, D * 2)
  let near = at(0).h <= at(length).h ? 0 : length
  if (at(0).angle < 0 && at(length).angle > 0) near = root((s) => at(s).angle, 0, length)
  const blocked = at(near).h <= 1e-8
  const stop = blocked ? (at(near).h < 0 ? root((s) => at(s).h, 0, near) : near) : length
  const end = at(stop)
  if (blocked) end.h = 0
  const min = blocked ? end : at(near)
  const points = Array.from({ length: steps }, (_, i) => at((i * stop) / steps))
  points.push(end)
  return {
    status: blocked ? 'blocked' : pitch === undefined ? 'connected' : 'board',
    pitch: p,
    yaw,
    points,
    min,
    end
  }
}
export function atRange(points: Point[], d: number) {
  if (!points.length || d > points.at(-1)!.d + 1e-6) return
  let i = points.findIndex((p) => p.d >= d)
  if (i < 0) return points.at(-1)
  if (i === 0) return points[0]
  const l = points[i - 1],
    r = points[i],
    t = (d - l.d) / (r.d - l.d)
  // Hermite interpolation preserves turning points between display samples.
  const width = r.d - l.d
  const slope = (p: Point) => Math.sin(p.angle) / p.forward
  const delta = r.h - l.h
  const h = l.h + t * t * (3 - 2 * t) * delta + t * (1 - t) * width * ((1 - t) * slope(l) - t * slope(r))
  return {
    d,
    h,
    up: l.up + t * (r.up - l.up),
    forward: l.forward + t * (r.forward - l.forward),
    z: l.z + t * (r.z - l.z),
    angle: l.angle + t * (r.angle - l.angle)
  }
}
