import { target, straightAngle } from './rays.js'
import { types } from './scenario.js'

// Center crop is applied to both sensor axes once, before casting any rays.
export const cropLevels = [1, 2, 4, 8, 16, 32, 64]
export const maxCrop = cropLevels.at(-1)
export const validCrop = (crop) => Number.isFinite(crop) && crop >= 1 && crop <= maxCrop
export const fieldAngle = (angle) => {
  const degrees = (angle * 180) / Math.PI
  return degrees.toFixed(degrees < 0.01 ? 6 : degrees < 1 ? 4 : 2) + '°'
}

export const profiles = [
  { name: 'Canon SX60 HS', lo: 3.8, hi: 247, eq: 1365, res: 4608 },
  { name: 'Nikon P1000', lo: 4.3, hi: 539, eq: 3000, res: 4608 },
  {
    name: 'Sony α7 III · FE 200–600',
    lo: 200,
    hi: 600,
    width: 35.6,
    height: 23.8,
    res: 6000,
    stops: [200, 250, 300, 350, 400, 450, 500, 550, 600]
  },
  { name: 'Custom optics', lo: 4, hi: 1200 }
]
export function optics(cam, aspect) {
  const p = profiles[cam.profile],
    w = p.eq ? (Math.hypot(36, 24) * 0.8 * p.hi) / p.eq : p.width || cam.w
  const h = p.eq ? w * 0.75 : p.height || cam.h
  const sw = Math.min(w, h * (aspect || w / h)) / cam.crop,
    sh = sw / (aspect || w / h)
  return {
    w: sw,
    h: sh,
    aspect: sw / sh,
    X: 2 * Math.atan(sw / (2 * cam.f)),
    Y: 2 * Math.atan(sh / (2 * cam.f)),
    eq: (cam.f * Math.hypot(36, 24)) / Math.hypot(w, h),
    res: Math.round(((p.res || cam.res) * sw * cam.crop) / w)
  }
}
export function project(az, el, cam) {
  const x = Math.sin(az - cam.pan) * Math.cos(el),
    y = Math.sin(el),
    z = Math.cos(az - cam.pan) * Math.cos(el)
  const v = y * Math.cos(cam.pitch) - z * Math.sin(cam.pitch),
    w = y * Math.sin(cam.pitch) + z * Math.cos(cam.pitch)
  const C = Math.cos(cam.roll),
    S = Math.sin(cam.roll)
  return w <= 0 ? [Infinity, Infinity] : [(x * C + v * S) / w, (v * C - x * S) / w]
}
export function pixel(az, el, cam, width, height) {
  const o = optics(cam, width / height),
    [x, y] = project(az, el, cam)
  return [width / 2 + (x * width * cam.f) / o.w, height / 2 - (y * height * cam.f) / o.h]
}
export function landmarks(f, v, heading = 0) {
  const { d } = f
  const offset = types[v.id][8]
  return [
    ['Transom', -0.5, 0],
    ['Aft deck', -0.5, v.deck],
    ['Bow', 0.5, v.deck],
    ['Bridge', v.id === 4 ? -0.12 : offset, v.bridge],
    ['Mast', offset, v.mast]
  ].map(([label, z, h]) => {
    const along = d + v.length * z * Math.cos(heading),
      across = v.length * z * Math.sin(heading)
    const range = Math.hypot(along, across),
      az = Math.atan2(across, along)
    return { label, range, h, az, images: target(f, h, range) }
  })
}
export const margin = 0.05
export function longest(cam, mx, my, aspect) {
  const o = optics(cam, aspect),
    p = profiles[cam.profile],
    k = 1 - 2 * margin
  const max = k * Math.min(o.w / (2 * mx), o.h / (2 * my))
  const f = p.stops ? p.stops.filter((x) => x <= max + 1e-10).at(-1) : Math.min(max, p.hi)
  return {
    f: f >= p.lo - 1e-10 ? Math.max(p.lo, f) : null,
    max,
    x: 2 * Math.atan(mx / k),
    y: 2 * Math.atan(my / k)
  }
}
// Same enclosing prisms for every comparison, including the geometric waterline
// even when obscured. Include turning branches across the entire height span.
export function fit(cam, ships, spacing, fans, heading = 0, aspect) {
  let low = Infinity,
    high = -Infinity,
    left = Infinity,
    right = -Infinity
  const d = fans[0].d
  for (const [i, v] of ships.entries()) {
    const bearing = (i - (ships.length - 1) / 2) * spacing
    for (const l of [-v.length / 2, v.length / 2])
      for (const b of [-v.beam / 2, v.beam / 2]) {
        const x = b * Math.cos(heading) + l * Math.sin(heading),
          z = d + l * Math.cos(heading) - b * Math.sin(heading)
        const az = bearing + Math.atan2(x, z),
          dist = Math.hypot(z, x)
        left = Math.min(left, az)
        right = Math.max(right, az)
        for (const f of fans) {
          low = Math.min(low, straightAngle(f.m, dist, 0))
          high = Math.max(high, straightAngle(f.m, dist, v.mast))
          for (const h of [0, v.mast])
            for (const p of target(f, h, dist)) {
              low = Math.min(low, p.angle)
              high = Math.max(high, p.angle)
            }
          for (const p of f.rows) {
            const y = p.h + Math.tan(p.a) * (dist - d)
            if (p.ok && p.hit >= dist && y >= 0 && y <= v.mast) {
              low = Math.min(low, p.angle)
              high = Math.max(high, p.angle)
            }
          }
        }
      }
  }
  const aim = { ...cam, pan: (left + right) / 2, pitch: (low + high) / 2, roll: 0 }
  let mx = 0,
    my = 0
  for (const az of [left, aim.pan, right])
    for (const el of [low, high]) {
      const [x, y] = project(az, el, aim)
      mx = Math.max(mx, Math.abs(x))
      my = Math.max(my, Math.abs(y))
    }
  return { ...longest(cam, mx, my, aspect), pitch: aim.pitch, pan: aim.pan, roll: 0 }
}
