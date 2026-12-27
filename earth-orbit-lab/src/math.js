// ICRF vectors. Distance in km, time in seconds, angles in radians.
export const AU = 149597870.7,
  C = 299792.458,
  GM = 132712440041.27942,
  GE = 398600.435507,
  R = 6378.1366,
  SUN = 695700,
  DAY = 86400,
  YEAR = 365.25 * DAY,
  SID = 86164.09054,
  TAU = 2 * Math.PI,
  DEG = TAU / 360
export const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1],
  O = [0, 0, 0]
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = ([x, y, z], [u, v, w]) => [y * w - z * v, z * u - x * w, x * v - y * u],
  mul = ([x, y, z], k) => [x * k, y * k, z * k],
  add = ([x, y, z], [u, v, w]) => [x + u, y + v, z + w],
  sub = ([x, y, z], [u, v, w]) => [x - u, y - v, z - w],
  norm = (a) => Math.sqrt(dot(a, a)),
  unit = (a) => mul(a, 1 / (norm(a) || 1)),
  clamp = (x, min, max) => Math.max(min, Math.min(max, x)),
  gravity = (p, mu = GM) => mul(p, -mu / norm(p) ** 3)
export function rotate(v, axis, t) {
  const c = Math.cos(t)
  return add(add(mul(v, c), mul(cross(axis, v), Math.sin(t))), mul(axis, (1 - c) * dot(v, axis)))
}
