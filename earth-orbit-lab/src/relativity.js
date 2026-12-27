import { C, SUN, add, mul, dot, norm, unit, cross, rotate } from './math.js'
import { integrate } from './integrate.js'

export const rs = (mu) => (2 * mu) / C ** 2
export const lapse = (r, mu) => (r > rs(mu) ? Math.sqrt(1 - rs(mu) / r) : NaN)
export const circularSpeed = (r, mu) => (r > 1.5 * rs(mu) ? Math.sqrt(mu / (r - rs(mu))) : NaN)
export function field(launch, mu, hole) {
  if (!Number.isFinite(mu) || mu < 0) throw Error('Enter a finite, nonnegative mass.')
  const horizon = rs(mu),
    boundary = hole ? horizon : SUN
  if (!hole && horizon >= SUN)
    throw Error('The stellar surface is inside the horizon. Choose a black hole or reduce mass.')
  if (norm(launch.p) <= boundary * 1.000001) throw Error('Launch outside the surface or horizon margin.')
  return { mu, hole, horizon, boundary }
}
// r is areal radius, phi is the azimuth in the launch plane. Integrate
// radial proper velocity u, but use Schwarzschild coordinate seconds as
// the independent variable so each observer sees the same time slice.
export function geodesic(launch, speed, mu, hole, step = 0.012) {
  const { horizon: h, boundary } = field(launch, mu, hole)
  const r0 = norm(launch.p),
    radial = unit(launch.p),
    tangent = cross(launch.normal, radial)
  const direction = unit(launch.v),
    gamma = 1 / Math.sqrt(1 - (speed / C) ** 2)
  const E = gamma * lapse(r0, mu),
    L = gamma * r0 * speed * dot(tangent, direction)
  const ur = E * speed * dot(radial, direction)
  const circular = Math.abs(ur) < 1e-8 && Math.abs(speed - circularSpeed(r0, mu)) < 1e-8 && speed > 0
  const radialForce = (r) => -mu / r ** 2 + (L ** 2 / r ** 3) * (1 - (1.5 * h) / r)
  function derivative([r, u]) {
    const q = (1 - h / r) / E
    return [u * q, radialForce(r) * q, (L / r ** 2) * q, q]
  }
  const solve = integrate(
    [r0, ur, 0, 0],
    derivative,
    ([r, u]) => {
      const [dr, , omega, q] = derivative([r, u])
      const time = Math.min(
        1 / Math.abs(omega),
        r / Math.abs(dr),
        Math.sqrt(r / Math.abs(radialForce(r))) / q,
        (r - h) / Math.abs(dr),
        h ? Math.sqrt((r - h) / Math.abs(radialForce(r))) / q : Infinity
      )
      return Math.min(1e8, step * time)
    },
    ([r]) =>
      r <= boundary * (hole ? 1.000001 : 1)
        ? hole
          ? 'Capture · stopped at 1.000001 rₛ'
          : 'Stellar impact'
        : null
  )
  return (t) => {
    const {
      y: [r, u, phi, tau],
      t: elapsed,
      ended
    } = circular ? { y: [r0, 0, t * Math.sqrt(mu / r0 ** 3), (t * (1 - h / r0)) / E], t } : solve(t)
    const [dr, du, omega, q] = derivative([r, u])
    const e = rotate(radial, launch.normal, phi),
      b = cross(launch.normal, e)
    const dq = (h * dr) / (E * r * r),
      ddr = du * q + u * dq,
      alpha = (L / r ** 2) * dq - (2 * omega * dr) / r
    const p = mul(e, r),
      v = add(mul(e, dr), mul(b, r * omega))
    const a = add(mul(e, ddr - r * omega ** 2), mul(b, r * alpha + 2 * dr * omega))
    const energy = Math.sqrt((u / C) ** 2 + (1 - h / r) * (1 + (L / (C * r)) ** 2))
    const status = circular
      ? Math.abs(r - 3 * h) < 1e-6
        ? 'Marginal · ISCO'
        : r > 3 * h
          ? 'Stable circle'
          : 'Unstable circle'
      : ended ||
        (E >= 1 && dr >= -1e-9
          ? 'Escape · outward'
          : dr < -1e-9
            ? 'Infall'
            : E < 1
              ? 'Bound energy'
              : 'Escape energy')
    return {
      p,
      v,
      a,
      elapsed,
      tau,
      ended,
      status,
      rate: q,
      E,
      L,
      energy,
      localSpeed: Math.hypot(u / E, (L * q) / (r * lapse(r, mu)))
    }
  }
}
