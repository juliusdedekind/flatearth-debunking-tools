import { GM, C, R, SUN, O, unit, sub, add, mul, cross, norm, dot } from './math.js'
import { locate, frame } from './camera.js'
import { lapse } from './relativity.js'

// Differentiate the rotating orthonormal basis, including a changing
// orbital plane for DE442s and a changing scale for Lagrange positions.
export function cameraVelocity(cam, s) {
  if (cam.lock === 'sun') return O
  if (cam.lock === 'earth') return s.v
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
    v = cameraVelocity(cam, s)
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
export function clock(cam, start, s) {
  let time = start,
    plain = 0,
    moving = 0,
    prev = observer(cam, s),
    step = interval(s)
  function interval(state) {
    return Math.min(
      21600,
      (0.04 * norm(state.p)) / Math.max(norm(state.v), Math.sqrt((state.mu ?? GM) / norm(state.p)))
    )
  }
  return (ms, state, sample) => {
    const current = observer(cam, state)
    let count = 0
    while (time + step * 1000 <= ms && ++count < 20000) {
      const nextTime = time + step * 1000,
        z = sample(nextTime),
        next = observer(cam, z)
      plain += ((prev.g + next.g) * step) / 2
      moving += ((prev.rate + next.rate) * step) / 2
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
      staticTime: plain + (prev.g + current.g) * t,
      movingTime: moving + (prev.rate + current.rate) * t
    }
  }
}
