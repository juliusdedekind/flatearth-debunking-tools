// Ciddor (1996), phase index at 633 nm. SI except temperature in °C and RH in %.
const M = 0.001 * (28.9635 + 12.011e-6 * 50),
  W = 0.018015,
  gas = 8.31451
const s2 = 1 / 0.633 ** 2
const dry = (5792105 / (238.0185 - s2) + 167917 / (57.362 - s2)) * 1e-8
const wet = 1.022e-8 * (295.235 + s2 * (2.6422 + s2 * (-0.03238 + 0.004028 * s2)))
function density(t, p, x) {
  const q = p / (273.15 + t)
  const Z =
    1 -
    q *
      (1.58123e-6 +
        t * (-2.9331e-8 + t * 1.1043e-10) +
        x * (5.707e-6 - 2.051e-8 * t + x * (1.9898e-4 - 2.376e-6 * t))) +
    q * q * (1.83e-11 - 0.765e-8 * x * x)
  return q / (Z * gas)
}
const A = dry / density(15, 101325, 0),
  B = wet / density(20, 1333, 1)
export function ciddor(t, p, rh) {
  if (!(t >= -40 && t <= 100 && p >= 80000 && p <= 120000 && rh >= 0 && rh <= 100))
    throw Error('Outside Ciddor range. Check pressure, temperature and humidity.')
  const K = t + 273.15
  const svp = Math.exp(1.2378847e-5 * K * K - 0.019121316 * K + 33.93711047 - 6343.1645 / K)
  const e = (svp * (1.00062 + 3.14e-8 * p + 5.6e-7 * t * t) * rh) / 100,
    x = e / p
  if (x >= 1) throw Error('Vapour pressure must be below total pressure.')
  const r = density(t, p, x)
  return { t, p, rh, e, n: 1 + r * ((1 - x) * A + x * B), rho: r * ((1 - x) * M + x * W) }
}

export const baseAir = {
  sea: 15,
  temp: 15,
  ref: 2,
  p: 101325,
  rh: 70,
  lapse: 6.5,
  base: 6,
  depth: 10,
  change: 0
}
// Synthetic profiles share the lab reference except for air temperature
// at 2 m. Critical solves -(R+2) d(log n)/dh = 1 there (see README).
export const airPresets = {
  standard: { ...baseAir },
  sub: { ...baseAir, temp: 14.95 },
  super: { ...baseAir, temp: 15.1 },
  critical: { ...baseAir, temp: 15.44346672 }
}
const ramp = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (10 + x * (-15 + 6 * x)))
export const top = 1000
export function atmosphere(a, dz = 0.05) {
  if (!(a.depth >= 2 && a.ref >= 0.5 && a.base >= 0 && a.base + a.depth <= top))
    throw Error('Invalid reference or layer heights.')
  // Water influence decays over two metres. Both temperature anchors are exact.
  const b = (h) => a.change * ramp((h - a.base) / a.depth) - (h * a.lapse) / 1000
  const weight = 1 - Math.exp(-a.ref / 2)
  const T = (h) => a.sea + b(h) + ((a.temp - a.sea - b(a.ref)) * (1 - Math.exp(-h / 2))) / weight
  const sample = (h, p) => ciddor(T(h), p, a.rh * Math.exp(-h / 2000))
  const count = Math.round(top / dz),
    logs = new Float64Array(count + 1),
    P = new Float64Array(count + 1)
  let row = sample(0, a.p)
  for (let i = 0; i <= count; i++) {
    P[i] = row.p
    logs[i] = Math.log(row.n)
    if (i < count) {
      const step = dz * 9.80665
      const mid = sample((i + 0.5) * dz, row.p - step * row.rho * 0.5)
      row = sample((i + 1) * dz, row.p - step * mid.rho)
    }
  }
  // Cubic Hermite interpolation of log n. Its continuous derivative drives rays.
  const slopes = logs.map((v, i) =>
    i === 0
      ? (-3 * v + 4 * logs[1] - logs[2]) / 2
      : i === count
        ? (3 * v - 4 * logs[i - 1] + logs[i - 2]) / 2
        : i > 1 && i < count - 1
          ? (8 * (logs[i + 1] - logs[i - 1]) + logs[i - 2] - logs[i + 2]) / 12
          : (logs[i + 1] - logs[i - 1]) / 2
  )
  function interp(h, derivative) {
    const q = Math.max(0, Math.min(count, h / dz)),
      i = Math.min(count - 1, Math.floor(q)),
      u = q - i
    const m = slopes[i],
      delta = logs[i + 1] - logs[i]
    const c = 3 * delta - 2 * m - slopes[i + 1],
      d = m + slopes[i + 1] - 2 * delta
    return derivative ? (m + u * (2 * c + 3 * d * u)) / dz : logs[i] + u * (m + u * (c + u * d))
  }
  return {
    n: (h) => Math.exp(interp(h, false)),
    g: (h) => interp(h, true),
    a,
    read(h) {
      const q = h / dz,
        i = Math.min(count - 1, Math.floor(q))
      return sample(h, P[i] + (q - i) * (P[i + 1] - P[i]))
    }
  }
}
