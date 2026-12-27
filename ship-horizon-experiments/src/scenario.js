import { baseAir } from './air.js'
import { rad } from './rays.js'
export const TAU = 2 * Math.PI
export const wrap = (a) => ((a % TAU) + TAU) % TAU
export const clamp = (a, b, c) => Math.min(c, Math.max(b, a))
export const bearings = (s) => [-1, 0, 1].map((i) => wrap(s.bearing + s.spacing * i))
export const duration = (s) => Math.min(7200, (60000 - s.start) / s.speed)
export const range = (s) => (s.mode === 'fleet' ? s.start + s.speed * s.t : s.range)
export const advance = (s, seconds) => clamp(s.t + s.rate * seconds, 0, duration(s))
export function stamp(t) {
  const ms = Math.round(t * 1000),
    two = (n) => String(Math.floor(n) % 60).padStart(2, '0')
  return two(ms / 36e5) + ':' + two(ms / 6e4) + ':' + two(ms / 1000) + '.' + String(ms % 1000).padStart(3, '0')
}
export const types = [
  ['Container ship', 'Berlin Express', 399, 61, 16.3, 16.9, 49, 59.7, 0.19],
  ['Cruise ship', 'MSC Virtuosa', 331, 43, 8.7, 14, 55, 67, 0.27],
  ['Oil tanker', 'Aegean 249.9 m', 249.9, 44, 15, 6.5, 33, 44, -0.34],
  ['Destroyer', 'DDG 51 Flight I', 153.92, 18, 9.3, 6, 20, 38, 0.12],
  ['Sailboat', 'Oceanis 46.1', 14.6, 4.5, 1.75, 1.35, 2.1, 21.31, 0.04],
  ['Naval auxiliary', 'Maud hypothesis', 183, 25.9, 8.9, 10, 28, 42, -0.13]
]
export function vessel(id) {
  const [, , length, beam, draft, deck, bridge, mast] = types[id]
  return { id, length, beam, draft, deck, bridge, mast }
}
export function validHull(v) {
  return (
    types[v.id] &&
    v.length >= 8 &&
    v.length <= 420 &&
    v.beam >= 2 &&
    v.beam <= Math.min(75, v.length) &&
    v.draft >= 0.5 &&
    v.draft <= 30 &&
    v.deck >= 0.5 &&
    v.bridge >= v.deck + 0.5 &&
    v.mast >= v.bridge + 2 &&
    v.mast <= 120
  )
}
export const rig = () => ({
  profile: 0,
  f: 47,
  crop: 1,
  pan: 0,
  pitch: 1.49 * rad,
  roll: 0,
  w: 36,
  h: 24,
  res: 6000
})
export function defaults() {
  return {
    mode: 'fleet',
    group: false,
    square: true,
    linked: true,
    model: 0,
    H: 2,
    t: 0,
    rate: 60,
    start: 1000,
    speed: 10,
    bearing: 90 * rad,
    spacing: 5 * rad,
    range: 20000,
    heading: 90 * rad,
    ships: [0, 1, 2].map(vessel),
    cameras: [rig(), rig(), rig(), { ...rig(), f: 21 }, rig(), rig()],
    air: { ...baseAir },
    look: { haze: 1, water: true, clouds: true, wake: true, shadow: true, sun: 145 * rad, wind: 6, quality: 1 }
  }
}
// Separating-axis test on conservative length × beam rectangles. Centers
// travel on radial tracks, so every separating distance is linear in d.
export function minimumStart(s) {
  const axes = [-s.spacing, 0, s.spacing]
  let need = 0
  const half = (i, a) =>
    (s.ships[i].length * Math.abs(Math.cos(axes[i] - a)) + s.ships[i].beam * Math.abs(Math.sin(axes[i] - a))) /
    2
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < i; j++) {
      let pair = Infinity
      for (const a of [axes[i], axes[j]])
        for (const b of [a, a + Math.PI / 2]) {
          const delta = Math.abs(Math.cos(axes[i] - b) - Math.cos(axes[j] - b))
          if (delta > 1e-12) pair = Math.min(pair, (half(i, b) + half(j, b)) / delta)
        }
      need = Math.max(need, pair)
    }
  return Math.ceil(need * 1.0001)
}
