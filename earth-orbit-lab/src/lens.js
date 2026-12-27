import { TAU, X, Z, clamp, dot, cross, norm, unit, mul, sub, add } from './math.js'

export function shadow(x) {
  const a = Math.asin(clamp(1.5 * Math.sqrt(3) * x * Math.sqrt(1 - x), 0, 1))
  return x > 2 / 3 ? Math.PI - a : a
}
// Integrate a past-directed null ray in azimuth, starting at the camera.
// u = r_s/r, u'' = -u + 3u²/2. Scale u to keep the slope well conditioned.
// delta is measured from the outward radial direction.
export function sweep(delta, x, h = 0.022) {
  if (!x || !delta) return delta
  let u = Math.sin(delta),
    v = -Math.sqrt(1 - x) * Math.cos(delta)
  const k = (1.5 * x) / u
  const force = (a) => a * (k * a - 1)
  function step(dt) {
    const a = force(u),
      b = force(u + (dt * v) / 2),
      c = force(u + (dt * (v + (dt * a) / 2)) / 2),
      d = force(u + dt * (v + (dt * b) / 2))
    return [u + dt * (v + (dt * (a + b + c)) / 6), v + (dt * (a + 2 * b + 2 * c + d)) / 6]
  }
  const dt = Math.min(h, delta < 0.1 ? delta / 6 : h)
  for (let i = 0, t = 0; t <= TAU + 0.1 && i < 3000; t += dt, i++) {
    const [next, w] = step(dt)
    if (next <= 0) {
      let q = (dt * u) / (u - next)
      for (let i = 0; i < 2; i++) {
        const [f, g] = step(q)
        q -= f / g
      }
      return t + q
    }
    u = next
    v = w
    if (!Number.isFinite(u)) break
  }
  return TAU + 0.2
}
// Sample the inverse relation more densely at the capture boundary.
// A stellar surface above the photon sphere cuts off inward rays sooner.
export function lens(r, horizon, surface = 0, N = 800) {
  if (!horizon) return null
  const x = horizon / r
  if (!(x > 0 && x < 1) || r <= surface) return null
  const cutoff =
    surface > 1.5 * horizon
      ? Math.asin(clamp((surface / r) * Math.sqrt((1 - x) / (1 - horizon / surface)), 0, 1))
      : shadow(x)
  const limit = Math.PI - cutoff,
    phi = [0],
    delta = [0]
  for (let i = 1; i <= N; i++) {
    const d = limit * (1 - (1 - i / N) ** 4)
    const a = sweep(d, x)
    if (a > phi.at(-1)) {
      phi.push(a)
      delta.push(d)
    }
    if (a > TAU + 0.04) break
  }
  function angle(target) {
    if (target > phi.at(-1)) return null
    let lo = 0,
      hi = phi.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (phi[mid] < target) lo = mid
      else hi = mid
    }
    return delta[lo] + ((target - phi[lo]) / (phi[hi] - phi[lo])) * (delta[hi] - delta[lo])
  }
  return { angle, cutoff, x }
}
export function bend(ray, axis, table) {
  const cos = clamp(dot(ray, axis), -1, 1),
    phi = Math.acos(cos)
  const first = table.angle(phi),
    second = table.angle(TAU - phi)
  if (first === null) return []
  const tangent = sub(ray, mul(axis, cos))
  const make = (d, u) => add(mul(axis, Math.cos(d)), mul(u, Math.sin(d)))
  if (norm(tangent) < 1e-8 && cos < 0) {
    const a = unit(cross(axis, Math.abs(axis[2]) > 0.98 ? X : Z)),
      b = cross(axis, a)
    return Array.from({ length: 180 }, (_, i) =>
      make(first, add(mul(a, Math.cos((i * TAU) / 180)), mul(b, Math.sin((i * TAU) / 180))))
    )
  }
  const u = norm(tangent) < 1e-10 ? unit(cross(axis, Math.abs(axis[2]) > 0.98 ? X : Z)) : unit(tangent)
  const list = [make(first, u)]
  if (second !== null) list.push(make(-second, u))
  return list
}
// Aberration maps a small circle to a small circle. Transform its plane
// by substituting the inverse boost into n·ray >= cos(radius).
export function transformCone(n, radius, beta) {
  const g = 1 / Math.sqrt(1 - dot(beta, beta)),
    q = dot(n, beta),
    c = Math.cos(radius)
  const w = add(n, mul(beta, g * (c + (q * g) / (g + 1))))
  return { axis: unit(w), cos: clamp((g * (c + q)) / norm(w), -1, 1) }
}
export function inside(ray, cone) {
  return dot(ray, cone.axis) >= cone.cos
}
// Scan the exact angular silhouette, including off-axis or >90° shadows.
export function silhouette(ctx, o, cone, color) {
  const { cx, cy, f, width, height, right, up, forward } = o
  const a = dot(right, cone.axis),
    b = dot(up, cone.axis),
    d = dot(forward, cone.axis),
    c = cone.cos
  ctx.fillStyle = color
  for (let j = 0; j < height; j++) {
    const y = (cy - j - 0.5) / f,
      z = d + b * y,
      k = 1 + y * y
    let start = -1
    for (let i = 0; i <= width; i++) {
      const x = (i + 0.5 - cx) / f
      const hit = i < width && a * x + z >= c * Math.sqrt(k + x * x)
      if (hit && start < 0) start = i
      if (!hit && start >= 0) {
        ctx.fillRect(start, j, i - start, 1)
        start = -1
      }
    }
  }
}
