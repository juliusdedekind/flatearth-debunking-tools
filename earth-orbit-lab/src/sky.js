import { lens, bend, transformCone, inside } from './lens.js'
import { boost } from './observer.js'
import { direction } from './catalog.js'
import { GM, C, O, dot, sub, mul, unit, norm, R, SUN, clamp, TAU } from './math.js'

export function images(star, sky) {
  const ray = direction(star, sky.years, sky.eye)
  if (!sky.valid) return []
  const rays = sky.table ? bend(ray, sky.axis, sky.table) : [ray]
  return rays.map((d) => (sky.sr ? boost(d, sky.beta) : { ray: d, ratio: 1 }))
}
export function drawSky(view, ctx, s, settings) {
  const { eye, width, height, project, small } = view.o
  const sky = (view.sky = { ...view.observer, sr: settings.sr, eye, years: settings.years })
  const h = s.horizon ?? (2 * GM) / C ** 2,
    r = norm(eye)
  if (settings.lens && sky.valid && h > 0) {
    sky.axis = unit(eye)
    const surface = s.hole ? 0 : SUN
    if (!view.table || view.table.x !== h / r || view.table.surface !== surface)
      view.table = { ...lens(r, h, surface), surface }
    sky.table = view.table
    sky.cone = transformCone(mul(sky.axis, -1), sky.table.cutoff, settings.sr ? sky.beta : O)
  }
  const earth = sub(s.p, eye),
    toSun = mul(eye, -1)
  const visible = (view.visible = [])
  if (!settings.stars || !sky.valid) return
  const hits = (body, r, d) => {
    const t = dot(body, d)
    return t > 0 && norm(sub(body, mul(d, t))) < r
  }
  for (const star of settings.stars.values()) {
    let imageIndex = -1
    for (const { ray, ratio } of images(star, sky)) {
      imageIndex++
      const p = project(ray)
      if (
        !p ||
        p[0] < 0 ||
        p[0] >= width ||
        p[1] < 0 ||
        p[1] >= height ||
        hits(earth, R, ray) ||
        (sky.cone ? inside(ray, sky.cone) : hits(toSun, s.boundary ?? SUN, ray))
      )
        continue
      const [x, y] = p
      const mag = star.mag - 10 * Math.log10(ratio)
      const bv = (star.bv ?? 0.45) - 2.5 * Math.log10(ratio)
      const size = clamp(2.2 - 0.19 * mag, 0.65, 3) * (small ? 0.65 : 1)
      ctx.globalAlpha = clamp(1.3 - mag * 0.117, 0.1, 1)
      if (imageIndex && settings.selected !== star.id) ctx.globalAlpha *= 0.32
      ctx.fillStyle = bv > 0.8 ? '#ffdaa7' : bv < 0.2 ? '#bbd9ff' : '#e1eaff'
      if (size > 1.5) {
        ctx.beginPath()
        ctx.arc(x, y, size * 0.74, 0, TAU)
        ctx.fill()
      } else ctx.fillRect(x - size / 2, y - size / 2, size, size)
      visible.push({ x, y, star, ratio, imageIndex })
    }
  }
  ctx.globalAlpha = 1
}
export function nearest(view, x, y) {
  let found,
    best = 10
  for (const point of view.visible) {
    const delta = Math.hypot(point.x - x, point.y - y) - (view.selected === point.star.id ? 3 : 0)
    if (delta < best) {
      best = delta
      found = point
    }
  }
  return found?.star
}
