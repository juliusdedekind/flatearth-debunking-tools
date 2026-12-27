import earthUrl from '../../flat-earth-moon-face/assets/earth.jpg'
import { R, TAU, sub, norm, dot, unit, mul, clamp } from './math.js'

export async function texture() {
  const img = new Image()
  img.src = earthUrl
  await img.decode()
  const c = document.createElement('canvas'),
    w = (c.width = img.width),
    h = (c.height = img.height)
  const ctx = c.getContext('2d')
  if (!ctx) throw Error('Enable Canvas 2D to see Earth.')
  ctx.drawImage(img, 0, 0)
  return { w, h, rgba: ctx.getImageData(0, 0, w, h).data }
}
// Trace pinhole rays in Earth radii. A perpendicular residual avoids cancellation
// when a distant observer uses a very long lens.
export function hit(center, d) {
  const t = dot(center, d)
  const b = sub(center, mul(d, t)),
    q = R * R - dot(b, b)
  return t > 0 && q >= 0 ? unit(sub(mul(d, -Math.sqrt(q)), b)) : null
}
export function globe(ctx, view, s, map, center, pixelRadius) {
  const { eye, cx, cy, right, up, forward, f, width, height } = view
  const a = mul(sub(s.p, eye), 1 / R),
    dist = norm(a)
  if (dist <= 1) return
  const [ex, ey, ez] = [dot(a, right), dot(a, up), dot(a, forward)]
  if (ez <= -1) return
  // Tangent extrema in the horizontal and vertical camera planes.
  function bounds(x, m, l) {
    if (ez <= 1) return [0, l]
    const q = ez * ez - 1,
      k = Math.sqrt(q + x * x)
    return [
      Math.max(0, Math.floor(m + (f * (x * ez - k)) / q) - 1),
      Math.min(l, Math.ceil(m + (f * (x * ez + k)) / q) + 1)
    ]
  }
  const [left, end] = bounds(ex, cx, width),
    [top, bottom] = bounds(-ey, cy, height)
  const w = end - left,
    h = bottom - top
  if (w <= 0 || h <= 0) return
  if (center && pixelRadius > 6 && pixelRadius < width * 2) {
    const [x, y] = center,
      g = ctx.createRadialGradient(x, y, 0.98 * pixelRadius, x, y, pixelRadius * 1.27)
    g.addColorStop(0, '#50baff96')
    g.addColorStop(0.16, '#278afe32')
    g.addColorStop(1, '#176cff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, width, height)
  }
  const img = ctx.getImageData(left, top, w, h),
    pixels = img.data
  const [sx, sy, sz] = mul(unit(s.p), -1),
    { w: tw, h: th, rgba } = map
  const phase = 1.5 - ((s.angle / TAU) % 1)
  for (let j = 0; j < h; j++) {
    const v = (cy - top - j - 0.5) / f
    for (let i = 0; i < w; i++) {
      const u = (left + i + 0.5 - cx) / f,
        inv = 1 / (1 + u * u + v * v),
        t = (ex * u + ey * v + ez) * inv
      if (t <= 0) continue
      let x = t * u - ex,
        y = t * v - ey,
        z = t - ez
      const q = 1 - x * x - y * y - z * z
      if (q < 0) continue
      const k = Math.sqrt(q * inv)
      x -= u * k
      y -= v * k
      z -= k
      const nx = x * right[0] + y * up[0] + z * forward[0],
        ny = x * right[1] + y * up[1] + z * forward[1],
        nz = x * right[2] + y * up[2] + z * forward[2]
      const col = Math.floor(((phase + Math.atan2(ny, nx) / TAU) % 1) * tw)
      const row = clamp(Math.floor((Math.acos(clamp(nz, -1, 1)) / Math.PI) * th), 0, th - 1)
      const index = 4 * (row * tw + col),
        out = 4 * (j * w + i)
      const light = nx * sx + ny * sy + nz * sz,
        day = Math.sqrt(Math.max(0, light + 0.035))
      const brightness = 0.065 + 1.22 * day,
        limb = (1 - Math.sqrt(q)) ** 3
      const air = limb * (0.24 + day) + 0.085 * day
      pixels[out] = rgba[index] * brightness + air * 85 + 1
      pixels[out + 1] = rgba[index + 1] * brightness + air * 168 + 3
      pixels[out + 2] = rgba[index + 2] * brightness + air * 275 + 10
    }
  }
  ctx.putImageData(img, left, top)
}
