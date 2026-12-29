import { GM, GE, C, R, SUN, O, Z, TAU, unit, sub, add, mul, cross, norm, dot } from './math.js'
import { locate, motionLock, frame, targetAt } from './camera.js'
import { positionLimit } from './travel.js'
import { lapse } from './relativity.js'

// Differentiate the rotating orthonormal basis, including a changing
// orbital plane for DE442s and a changing scale for Lagrange positions.
export function cameraVelocity(cam, s, eye = locate(cam, s)) {
  const lock = motionLock(cam)
  if (lock === 'sun') return O
  if (lock === 'earth') return s.v
  if (lock === 'marker' || lock === 'object') {
    if (s.point.local) return null
    const body = lock === 'marker' ? s.point : s.object
    const spin = body.spin ?? TAU / body.period
    const offset = sub(eye, targetAt(lock, s))
    return add(add(s.v, body.v), mul(cross(Z, offset), spin))
  }
  const [u, w, n] = frame(s),
    r = norm(s.p),
    dr = dot(u, s.v)
  const du = mul(sub(s.v, mul(u, dr)), 1 / r),
    dh = cross(s.p, s.a)
  const dn = s.normal ? O : mul(sub(dh, mul(n, dot(dh, n))), 1 / norm(cross(s.p, s.v)))
  const dw = add(cross(dn, u), cross(n, du))
  const velocity = [du, dw, dn].reduce((v, d, i) => add(v, mul(d, cam.offset[i])), O)
  return cam.lagrange ? add(mul(velocity, r), mul(locate(cam, s), dr / r)) : velocity
}
export function observer(cam, s) {
  const eye = locate(cam, s),
    r = norm(eye),
    u = unit(eye),
    v = cameraVelocity(cam, s, eye)
  if (!v) return { eye, valid: false, g: NaN, rate: NaN }
  // Fixed-path light experiment is explicitly flat. JPL is not reintegrated.
  const g = s.mode === 'fixed' ? 1 : lapse(r, s.mu ?? GM)
  const local = add(mul(v, 1 / g), mul(u, dot(u, v) * (1 / g ** 2 - 1 / g)))
  const speed = norm(local),
    beta = mul(local, 1 / C)
  const valid = r > (s.boundary ?? SUN) && norm(sub(eye, s.p)) > R && speed < C * (1 - 1e-14)
  return { eye, speed, beta, valid, g, rate: valid ? g * Math.sqrt(1 - dot(beta, beta)) : NaN }
}
// Ray points toward the source, opposite the incoming photon momentum.
export function boost(ray, beta) {
  const b2 = dot(beta, beta)
  if (b2 === 0) return { ray, ratio: 1 }
  if (b2 >= 1) return null
  const gamma = 1 / Math.sqrt(1 - b2),
    k = dot(ray, beta),
    ratio = gamma * (1 + k)
  return { ray: mul(add(ray, mul(beta, gamma * (1 + (gamma * k) / (gamma + 1)))), 1 / ratio), ratio }
}
// Trapezoids on a grid tied to orbital time, independent of render cadence.
// Only the last partial interval is reevaluated for previews.
export function clock(cam, start, s, resolution = 0.04) {
  const lock = motionLock(cam)
  let time = start,
    plain = 0,
    moving = 0,
    prev = observer(cam, s),
    step = interval(s)
  function interval(state) {
    const orbital = Math.min(
      21600,
      (resolution * norm(state.p)) / Math.max(norm(state.v), Math.sqrt((state.mu ?? GM) / norm(state.p)))
    )
    // Resolve close passes of a stationary observer by the moving Earth.
    if (lock === 'sun' && norm(state.v))
      return Math.min(orbital, (0.25 * Math.max(R, norm(sub(state.p, cam.offset)))) / norm(state.v))
    if (lock === 'marker') return Math.min(orbital, (resolution * state.point.period) / TAU)
    if (lock !== 'object') return orbital
    const { q, v, spin, remaining } = state.object
    if (spin) return Math.min(orbital, resolution / spin)
    // Resolve the faster of flight and local gravity, landing on contact.
    // One microsecond exceeds a Date timestamp's rounding at the far end of 2100.
    return Math.min(
      orbital,
      Math.max(1e-6, remaining),
      (resolution * norm(q)) / Math.max(norm(v), Math.sqrt(GE / norm(q)))
    )
  }
  return (ms, state, sample) => {
    const current = observer(cam, state)
    let count = 0,
      blocked
    while (time + step * 1000 <= ms && ++count < 20000) {
      const nextTime = time + step * 1000,
        z = sample(nextTime)
      if (lock === 'object' && !z.object) {
        blocked = 'an unavailable release'
        break
      }
      const next = observer(cam, z)
      blocked ||= positionLimit(next.eye, z)
      // The observer's offset begins rotating on contact. Integrate up to
      // the landing with the incoming rate, then use the outgoing rate.
      const incoming =
        lock === 'object' && !s.object.spin && z.object.spin
          ? observer(cam, { ...z, object: { ...z.object, spin: 0 } })
          : next
      // Use the interval between sampled timestamps. With fast spin, adding
      // many subsecond intervals to Unix milliseconds can accumulate rounding.
      const half = (nextTime - time) / 2000
      plain += (prev.g + next.g) * half
      moving += (prev.rate + incoming.rate) * half
      s = z
      prev = next
      time = nextTime
      step = interval(z)
    }
    if (count >= 20000) {
      moving = plain = NaN
      time = ms
    }
    const t = (ms - time) / 2000
    return {
      ...current,
      blocked,
      staticTime: plain + (prev.g + current.g) * t,
      movingTime: moving + (prev.rate + current.rate) * t
    }
  }
}
