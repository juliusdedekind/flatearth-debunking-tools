import records from '../assets/records.json' with { type: 'json' }
import { sub, add, TAU, SID } from './math.js'

export const MIN = Date.UTC(2000, 0, 1),
  MAX = Date.UTC(2101, 0, 1) - 1,
  J2000 = Date.UTC(2000, 0, 1, 12)
export function checkDate(ms) {
  if (!(ms >= MIN && ms <= MAX)) throw RangeError('Choose a UTC date in 2000–2100.')
  return ms
}
export function parseUTC(str) {
  const ms = Date.parse(str + 'Z')
  if (
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{1,3})?)?$/.test(str) ||
    !Number.isFinite(ms) ||
    !new Date(ms).toISOString().startsWith(str)
  )
    throw RangeError('Invalid UTC date.')
  return checkDate(ms)
}
// NAIF0012 DELTET, UTC input (no 23:59:60 label in JS Date).
const leaps = ['2006-01', '2009-01', '2012-07', '2015-07', '2017-01'].map((x) =>
  Date.parse(x + '-01T00:00Z')
)
export function tdb(ms) {
  const tt = (checkDate(ms) - J2000) / 1000 + 64.184 + leaps.filter((d) => ms >= d).length
  let t = tt
  for (let i = 0; i < 3; i++) {
    const m = 6.239996 + 1.99096871e-7 * t
    t = tt + 0.001657 * Math.sin(m + 0.01671 * Math.sin(m))
  }
  return t
}
const first = tdb(MIN),
  last = tdb(MAX)
// Approximate Greenwich sidereal angle. Hold the pole fixed in J2000.
export const prime = (ms) => (TAU * (0.779057273264 + (ms - J2000) / 1000 / SID)) % TAU

// Type 2. Evaluate T_n, dT_n/dx and d²T_n/dx² in the same recurrence.
function segment(data, id, t) {
  const { start, dt, size, offset } = records[id],
    n = (size - 2) / 3
  const k = offset + size * Math.floor((t - start) / dt),
    half = data[k + 1],
    x = (t - data[k]) / half
  const p = [],
    v = [],
    a = []
  for (let j = 0; j < 3; j++) {
    const m = k + 2 + n * j
    let b = 1,
      d = 0,
      e = 0,
      prev = 0,
      pd = 0,
      pe = 0,
      s = data[m],
      u = 0,
      w = 0
    for (let i = 1; i < n; i++) {
      const f = i === 1 ? 1 : 2,
        h = f * (x * e + 2 * d) - pe,
        g = f * (x * d + b) - pd,
        l = f * x * b - prev
      prev = b
      pd = d
      pe = e
      b = l
      d = g
      e = h
      s += data[m + i] * b
      u += data[m + i] * d
      w += data[m + i] * e
    }
    p.push(s)
    v.push(u / half)
    a.push(w / half ** 2)
  }
  return { p, v, a }
}
export function ephemeris(data) {
  if (data.length !== Object.values(records).reduce((n, r) => n + (r.size * r.count || 0), 0))
    throw Error('Missing DE442s records')
  return (t) => {
    if (!(t >= first && t <= last)) throw RangeError('Outside DE442s lab dates')
    const earth = segment(data, 399, t),
      emb = segment(data, 3, t),
      sun = segment(data, 10, t)
    const relative = (k) => sub(add(earth[k], emb[k]), sun[k])
    return { p: relative('p'), v: relative('v'), a: relative('a') }
  }
}
