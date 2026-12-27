import { AU, C, GM, SUN, DAY, TAU, gravity, add, sub, mul, norm, dot, cross, unit, rotate } from './math.js'
import { integrate } from './integrate.js'
import { geodesic, field } from './relativity.js'
import { tdb, MAX } from './reference.js'

export const circular = (mu = GM, r = AU) => Math.sqrt(mu / r)
export function initial(ref, circle) {
  const normal = unit(cross(ref.p, ref.v)),
    radial = unit(ref.p)
  return circle
    ? { p: mul(radial, AU), v: mul(cross(normal, radial), circular()), normal }
    : { ...ref, normal }
}
export function validate(speed, mode) {
  if (!Number.isFinite(speed) || speed < 0 || speed > C || (mode === 'free' && speed === C))
    throw RangeError('Use 0 to 299792.458 km/s. Free launches must be below c.')
}
export function fixed(ref, speed) {
  const direction = unit(ref.v),
    k = speed / norm(ref.v)
  // d(unit tangent)/ds = normal component of acceleration / |v|².
  const a = mul(sub(ref.a, mul(direction, dot(direction, ref.a))), k * k)
  return { ...ref, v: mul(direction, speed), a }
}
export function circleState(launch, speed, elapsed) {
  const p = rotate(launch.p, launch.normal, (speed * elapsed) / AU)
  return { p, v: mul(cross(launch.normal, p), speed / AU), a: mul(p, -((speed / AU) ** 2)) }
}
export function newton(launch, speed, mu = GM) {
  const v = mul(unit(launch.v), speed)
  const solve = integrate(
    [...launch.p, ...v],
    (y) => [...y.slice(3), ...gravity(y, mu)],
    (y) => (0.01 * norm(y)) / Math.max(circular(mu, norm(y)), norm(y.slice(3))),
    (y) => (norm(y) <= SUN ? 'Stellar impact' : null)
  )
  return (t) => {
    const { y, t: elapsed, ended } = solve(t),
      p = y.slice(0, 3)
    return {
      p,
      v: y.slice(3),
      a: gravity(p, mu),
      elapsed,
      ended,
      status: speed >= Math.sqrt((2 * mu) / norm(launch.p)) ? 'Escape energy' : 'Bound energy'
    }
  }
}
export function trial(reference, { start, circle, speed, mode, mu = GM, hole = false }) {
  validate(speed, mode)
  const t0 = tdb(start),
    launch = initial(reference(t0), circle)
  const body = field(launch, mu, hole)
  const free = mode === 'free' ? geodesic(launch, speed, mu, hole) : null
  const end = tdb(MAX)
  const arc = integrate(
    [t0],
    ([t]) => [speed / norm(reference(Math.min(t, end)).v)],
    () => (DAY * 15) / Math.max(speed, 1),
    ([t]) => (t >= end ? 'End of fixed DE442s path' : null)
  )
  const path = circle
    ? Array.from({ length: 361 }, (_, i) => rotate(launch.p, launch.normal, (i * TAU) / 360))
    : null
  return (elapsed) => {
    let state
    if (free) state = free(elapsed)
    else if (circle) state = circleState(launch, speed, elapsed)
    else {
      const {
        y: [t],
        t: dt,
        ended
      } = arc(elapsed)
      state = { ...fixed(reference(t), speed), elapsed: dt, ended, pathTime: t }
    }
    const duration = state.elapsed ?? elapsed,
      g = gravity(state.p, mu)
    return {
      elapsed,
      ...state,
      ...body,
      normal: !circle && !free && speed ? undefined : launch.normal,
      path,
      launch,
      mode,
      circle,
      speed,
      extra: free ? [0, 0, 0] : sub(state.a, g),
      pulse: mode === 'fixed' ? add(launch.p, mul(unit(launch.p), duration * C)) : null
    }
  }
}
