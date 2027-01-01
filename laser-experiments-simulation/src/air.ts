import { R } from './geometry'
export type Layer = [number, number, number] // height in m, air temperature in °C, RH in %
export type Profile = { layers: Layer[]; pressure: number; at: number }
export type AirOptions = { left: Profile; right: Profile; two: boolean; wavelength: number; co2: number }
export function standard(): Profile {
  return {
    pressure: 101325,
    at: 0,
    layers: [
      [0, 15, 0],
      [2, 14.987, 0],
      [10, 14.935, 0],
      [1000, 8.5, 0]
    ]
  }
}
export function validateProfile({ layers, pressure, at }: Profile, label: string) {
  if (!Array.isArray(layers) || layers.length < 2 || layers.length > 24)
    throw Error(label + ' needs 2–24 air levels.')
  let prev = -1
  for (const [i, row] of layers.entries()) {
    const prefix = label + ' row ' + (i + 1) + ' • '
    if (!Array.isArray(row) || row.length !== 3 || !row.every(Number.isFinite))
      throw Error(prefix + 'enter height, °C and RH %.')
    const [z, t, rh] = row
    if ((i === 0 && z !== 0) || z - prev < 0.01 - 1e-12 || z > 2000)
      throw Error(prefix + 'start at 0 m, increase by ≥0.01 m, maximum 2000 m.')
    if (t < -40 || t > 50) throw Error(prefix + 'temperature must be −40 to 50 °C.')
    if (rh < 0 || rh > 100) throw Error(prefix + 'humidity must be 0–100%.')
    prev = z
  }
  if (!Number.isFinite(at) || at < 0 || at > prev)
    throw Error(label + ' pressure height must lie within the profile.')
  if (!Number.isFinite(pressure) || pressure < 60000 || pressure > 120000)
    throw Error(label + ' station pressure must be 60000–120000 Pa.')
}
// Ciddor phase refractivity (1996), with SI density and saturation correction.
// Keep n-1 for differences, to avoid losing digits when differentiating.
function molar(t: number, p: number, x: number) {
  const q = p / (273.15 + t)
  const Z =
    1 -
    q *
      (1.58123e-6 +
        t * (-2.9331e-8 + t * 1.1043e-10) +
        x * (5.707e-6 - 2.051e-8 * t + x * (1.9898e-4 - 2.376e-6 * t))) +
    q * q * (1.83e-11 - 0.765e-8 * x * x)
  return q / (Z * 8.31451)
}
function vapor(t: number, p: number, rh: number) {
  const K = t + 273.15
  return (
    (Math.exp(1.2378847e-5 * K * K - 0.019121316 * K + 33.93711047 - 6343.1645 / K) *
      (1.00062 + 3.14e-8 * p + 5.6e-7 * t * t) *
      rh) /
    (100 * p)
  )
}
export function indexModel(nm: number, ppm = 450) {
  if (!(nm >= 300 && nm <= 1700 && ppm >= 0 && ppm <= 2000))
    throw Error('Use 300–1700 nm and 0–2000 ppm CO₂.')
  const s = 1e6 / (nm * nm)
  const dry =
    (1e-8 * (5792105 / (238.0185 - s) + 167917 / (57.362 - s)) * (1 + 0.534e-6 * (ppm - 450))) /
    molar(15, 101325, 0)
  const wet = (1.022e-8 * (295.235 + s * (2.6422 + s * (-0.03238 + 0.004028 * s)))) / molar(20, 1333, 1)
  return (t: number, p: number, rh: number) => {
    const x = vapor(t, p, rh)
    return molar(t, p, x) * ((1 - x) * dry + x * wet)
  }
}
export function bislin(t: number, p: number, gradient: number) {
  return ((503 * (p / 100)) / (273.15 + t) ** 2) * (0.0343 + gradient)
}

// Cubic Hermite through exact measured or assumed levels, with monotone slopes.
function curve(rows: Layer[], col: 1 | 2) {
  const widths = rows.slice(1).map((r, i) => r[0] - rows[i][0])
  const slopes = widths.map((w, i) => (rows[i + 1][col] - rows[i][col]) / w)
  const m = rows.map((_, i) => {
    if (!i) return slopes[0]
    if (i === slopes.length) return slopes[i - 1]
    const l = slopes[i - 1],
      r = slopes[i]
    if (l * r <= 0) return 0
    const a = 2 * widths[i] + widths[i - 1],
      b = 2 * widths[i - 1] + widths[i]
    return (a + b) / (a / l + b / r)
  })
  return (h: number) => {
    let i = 0
    while (i < widths.length - 1 && h > rows[i + 1][0]) i++
    const w = widths[i],
      u = (h - rows[i][0]) / w
    const a = 3 * slopes[i] - 2 * m[i] - m[i + 1],
      b = m[i] + m[i + 1] - 2 * slopes[i]
    return {
      v: rows[i][col] + w * u * (m[i] + u * (a + u * b)),
      g: m[i] + u * (2 * a + 3 * b * u),
      width: w
    }
  }
}
function column(prof: Profile, ppm: number, refine: number, label: string) {
  validateProfile(prof, label)
  const { layers, pressure, at } = prof,
    top = layers.at(-1)![0]
  const temp = curve(layers, 1),
    humid = curve(layers, 2)
  const gravity = (h: number, p: number) => {
    const t = temp(h).v,
      x = vapor(t, p, humid(h).v)
    return (
      -9.80665 * molar(t, p, x) * ((1 - x) * 0.001 * (28.9635 + 12.011e-6 * (ppm - 400)) + x * 0.018015)
    )
  }
  const count = Math.ceil((top * refine) / 0.25),
    dz = top / count
  const P = new Float64Array(count + 1),
    G = new Float64Array(count + 1)
  for (const sign of [1, -1]) {
    let p = pressure,
      h = at
    for (let i = sign > 0 ? Math.ceil(at / dz) : Math.floor(at / dz); i >= 0 && i <= count; i += sign) {
      const step = i * dz - h
      p += step * gravity(h + step / 2, p + (step / 2) * gravity(h, p))
      if (p < 60000 || p > 120000)
        throw Error(label + ' pressure leaves 60000–120000 Pa at ' + (i * dz).toFixed(2) + ' m.')
      h = i * dz
      P[i] = p
      G[i] = gravity(h, p)
    }
  }
  return (h: number) => {
    const i = Math.min(count - 1, Math.floor(h / dz)),
      u = h / dz - i
    const q = (P[i + 1] - P[i]) / dz,
      a = 3 * q - 2 * G[i] - G[i + 1],
      b = G[i] + G[i + 1] - 2 * q
    const t = temp(h),
      r = humid(h)
    return {
      t: t.v,
      r: r.v,
      g: t.g,
      gr: r.g,
      p: P[i] + dz * u * (G[i] + u * (a + u * b)),
      gp: G[i] + u * (2 * a + 3 * b * u),
      width: t.width
    }
  }
}
export type Field = Omit<ReturnType<typeof atmosphere>, 'heights'> & { heights?: number[] }
export function atmosphere(options: AirOptions, D: number, refine = 1) {
  const { wavelength, co2, left, right, two } = options
  const n1 = indexModel(wavelength, co2)
  const shoreA = column(left, co2, refine, 'Source'),
    shoreB = two ? column(right, co2, refine, 'Receiver') : shoreA
  const top = Math.min(left.layers.at(-1)![0], two ? right.layers.at(-1)![0] : Infinity)
  const read = (d: number, height: number) => {
    // Clamp RK trial stages only. A committed trace stops at the first boundary.
    const h = Math.max(0, Math.min(top, height)),
      a = shoreA(h),
      b = two ? shoreB(h) : a,
      f = Math.max(0, Math.min(1, d / D))
    const mix = (x: number, y: number) => x + f * (y - x)
    const t = mix(a.t, b.t),
      p = mix(a.p, b.p),
      rh = mix(a.r, b.r)
    const g = mix(a.g, b.g),
      gp = mix(a.gp, b.gp),
      gr = mix(a.gr, b.gr)
    const n = 1 + n1(t, p, rh)
    // Directional differentials through the state at one point. No subtraction of rounded n.
    function grad(dt: number, dp: number, dr: number) {
      const e = 1e-3 / Math.max(1, Math.abs(dt), Math.abs(dp) / 100, Math.abs(dr))
      return (
        (n1(t + dt * e, p + dp * e, rh + dr * e) - n1(t - dt * e, p - dp * e, rh - dr * e)) / (2 * e * n)
      )
    }
    return {
      t,
      p,
      rh,
      g,
      n,
      width: Math.min(a.width, b.width),
      gh: grad(g, gp, gr),
      gd: two ? grad((b.t - a.t) / D, (b.p - a.p) / D, (b.r - a.r) / D) : 0,
      bis: mix(bislin(a.t, a.p, a.g), bislin(b.t, b.p, b.g))
    }
  }
  const heights = [...new Set([...left.layers, ...(two ? right.layers : [])].map((row) => row[0]))].sort(
    (a, b) => a - b
  )
  return { read, top, heights }
}
// Signed curvature in the vertical plane for a route-aligned ray.
export function curvature(v: ReturnType<Field['read']>, angle: number, ref: boolean) {
  return ref ? (v.bis * Math.cos(angle)) / R : v.gd * Math.sin(angle) - v.gh * Math.cos(angle)
}

export function inversion(): Profile {
  return {
    pressure: 101325,
    at: 0,
    layers: [
      [0, 15, 50],
      [5, 15.7, 50],
      [50, 22, 50],
      [70, 24.8, 50],
      [1000, 18.755, 20]
    ]
  }
}
