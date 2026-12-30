import { SUN, R, O, norm, unit, dot, mul, sub, add, TAU, clamp } from './math.js'
import { silhouette, inside } from './lens.js'
import { drawSky } from './sky.js'
import { optics, targetAt } from './camera.js'
import { globe, hit } from './globe.js'
export const fmt = (x, d = 3) =>
  !Number.isFinite(x)
    ? 'undefined'
    : Math.abs(x) >= 1e6 || (x !== 0 && Math.abs(x) < 10 ** -d)
      ? x.toExponential(3)
      : x.toFixed(d)
export function ring(ctx, x, y, r, color, fill = false) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  if (fill) {
    ctx.fillStyle = color
    ctx.fill()
  } else {
    ctx.strokeStyle = color
    ctx.stroke()
  }
}
export function label(ctx, text, x, y, color = '#d8e4f5') {
  ctx.font = '550 12px Inter, sans-serif'
  if (x < -150 || x > ctx.canvas.width + 50 || y < -25 || y > ctx.canvas.height + 30) return
  const w = ctx.measureText(text).width
  x = clamp(x, 8, Math.max(8, ctx.canvas.width - w - 9))
  y = clamp(y, 17, ctx.canvas.height - 8)
  ctx.lineWidth = 3
  ctx.strokeStyle = '#040813'
  ctx.strokeText(text, x, y)
  ctx.lineWidth = 1
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
}
export function line(ctx, pts, color, width = 1) {
  ctx.beginPath()
  let start = true
  for (const p of pts) {
    if (!p) {
      start = true
      continue
    }
    if (start) ctx.moveTo(p[0], p[1])
    else ctx.lineTo(p[0], p[1])
    start = false
  }
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
  ctx.lineWidth = 1
}
function arrow(ctx, view, origin, v, len, text, color, center) {
  const [x, y] = origin,
    d = unit(v),
    dx = dot(d, view.right) * len,
    dy = -dot(d, view.up) * len
  const u = x + dx,
    w = y + dy,
    angle = Math.atan2(dy, dx)
  line(
    ctx,
    [
      [x, y],
      [u, w]
    ],
    color,
    2
  )
  if (Math.hypot(dx, dy) > 8) {
    ctx.save()
    ctx.translate(u, w)
    ctx.rotate(angle)
    ctx.beginPath()
    ctx.moveTo(3, 0)
    ctx.lineTo(-10, -5)
    ctx.lineTo(-7, 0)
    ctx.lineTo(-10, 5)
    ctx.fillStyle = color
    ctx.fill()
    ctx.restore()
  } else ring(ctx, u, w, 4, color)
  const labelX = u - (dx < 0 ? ctx.measureText(text).width + 6 : -6)
  let labelY = w + (dy < 0 ? -9 : 18)
  if (center && Math.abs(labelY - center[1]) < 18 && Math.abs(u - center[0]) < 60)
    labelY = center[1] + (dy < 0 ? -19 : 25)
  label(ctx, text, labelX, labelY, color)
}
// Use the rendered symbols and apparent disk for picking. Travel limits
// are separate and always use physical radii.
export function targets(view, x, y) {
  const near = (p, r) => p && Math.hypot(p[0] - x, p[1] - y) <= r
  const points = ['marker', 'object'].filter((id) => near(view[id], 9))
  if (points.length) return points
  const ray = view.o.ray(x, y)
  const central = inside(ray, view.disk) || near(view.centerRing, 6)
  if (central && view.behind) return ['sun']
  if (near(view.locator, 12) || (view.earthVisible && hit(view.earthRay, ray))) return ['earth']
  return central ? ['sun'] : []
}
function throughEarth(eyeLocal, q) {
  const d = sub(q, eyeLocal)
  const t = clamp(-dot(eyeLocal, d) / dot(d, d), 0, 1)
  return norm(add(eyeLocal, mul(d, t))) < R - 1e-5
}
function surfaceLayer(view, ctx, s, earth, er) {
  const o = view.o,
    eyeLocal = sub(o.eye, s.p)
  const local = (q) => {
    const d = sub(q, eyeLocal)
    if (throughEarth(eyeLocal, q) || (norm(d) > norm(o.eye) && inside(unit(d), view.disk))) return null
    return o.project(d)
  }
  const resolved = er >= 4 || !earth
  const obj = s.object
  if (obj) {
    const p = local(obj.q)
    if (
      resolved ||
      (p && Math.hypot(p[0] - earth[0], p[1] - earth[1]) > 12) ||
      view.cam.selection === 'object'
    ) {
      if (resolved) line(ctx, obj.marker.map(local), '#ff9bc7', 2)
      line(ctx, obj.flight.map(local), 'white', 1.5)
      view.object = p
      if (p) {
        ring(ctx, p[0], p[1], 5, 'white', true)
        label(ctx, 'Object', p[0] + 8, p[1] - 10)
      }
    }
  }
  if (!resolved && view.cam.selection !== 'marker') return
  const m = (view.marker = local(s.point.q))
  if (m) {
    ring(ctx, m[0], m[1], 7, '#ff90be')
    ring(ctx, m[0], m[1], 3, '#ff90be', true)
    if (!o.small && norm(s.point.a) > 0)
      arrow(ctx, o, m, s.point.a, 80, 'Spin ' + fmt(norm(s.point.a) * 1000, 4) + ' m/s²', '#ff9bc7')
  } else if (!o.small && earth && !view.cam.selection && throughEarth(eyeLocal, s.point.q))
    label(ctx, 'Marker on far side', 24, 65, '#ff9bc7')
}
// At orbital scale the probe can be a fraction of a pixel from Earth's
// center. Only displace the label. The dot stays at the projected eye.
function probeLocator(ctx, view, eye) {
  const o = view.o
  const p = o.screen(eye)
  const color = '#78f5cc'
  const visible = p && p[0] >= 0 && p[0] < o.width && p[1] >= 0 && p[1] < o.height
  // Keep the inset's tracking readout clear of a low probe and its label.
  view.box.classList.toggle('probe-low', !!visible && p[1] > o.height * 0.55)
  if (!visible) {
    label(ctx, 'Probe off screen', o.small ? o.width - 110 : 24, o.small ? 24 : 110, color)
    return
  }
  const [x, y] = p
  const side = x > o.width - 75 ? -1 : 1
  const row = y > o.height - 42 ? y - 32 : y + 22
  const end = x + side * 24
  const leader = [p, [x + side * 16, row], [end, row]]
  line(ctx, leader, '#061421', 3)
  line(ctx, leader, color, 1.5)
  ring(ctx, x, y, 5, '#061421', true)
  ring(ctx, x, y, 3.5, color, true)
  label(ctx, 'Probe', end + (side > 0 ? 4 : -39), row + 4, color)
}
export function draw(view, s, settings, probeEye) {
  const { canvas, cam, map } = view,
    ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw Error('Canvas 2D unavailable. Enable graphics in your browser or try another browser.')
  const width = canvas.clientWidth,
    height = canvas.clientHeight,
    small = canvas.parentElement.classList.contains('small')
  if (!width || !height) return
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  const o = (view.o = optics(cam, s, width, height, small))
  const { eye, screen, f } = o,
    earth = screen(s.p),
    sun = screen(O)
  const radius = (dist, r) => (f * r) / Math.sqrt(Math.max(1, dist ** 2 - r * r))
  const er = radius(norm(sub(s.p, eye)), R),
    sr = radius(norm(eye), s.boundary ?? SUN)
  const bg = ctx.createRadialGradient(
    width * 0.45,
    height * 0.47,
    0,
    width * 0.45,
    height * 0.47,
    width * 0.76
  )
  bg.addColorStop(0, '#0b192c')
  bg.addColorStop(1, '#02050b')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)
  view.selected = settings.selected
  drawSky(view, ctx, s, settings)
  if (settings.track) line(ctx, s.path.map(screen), '#608cb7b0', 1.2)
  if (settings.track && s.trail.length) line(ctx, [...s.trail, s.p].map(screen), '#90e5ff', 2)
  if (s.pulse) {
    const pt = screen(s.pulse)
    line(ctx, [screen(s.launch.p), pt], '#f9dd95', 1.5)
    if (pt) {
      ring(ctx, pt[0], pt[1], 4, '#fff5bb', true)
      label(ctx, 'Light', pt[0] + 9, pt[1] + 15)
    }
  }
  view.disk = view.sky.cone || {
    axis: mul(unit(eye), -1),
    cos: Math.sqrt(Math.max(0, 1 - ((s.boundary ?? SUN) / norm(eye)) ** 2))
  }
  view.centerRing = null
  function central() {
    if (view.sky.cone) {
      silhouette(ctx, o, view.sky.cone, s.hole ? '#000' : '#fff0bb')
      const apparent = o.project(view.sky.cone.axis)
      if (s.hole && apparent) label(ctx, 'Shadow', apparent[0] - 22, apparent[1] + 6, '#a3b1ca')
      if (apparent && f * view.sky.table.cutoff < 4) {
        view.centerRing = apparent
        ring(ctx, apparent[0], apparent[1], 4, s.hole ? '#67798b' : '#ffce83')
      }
      return
    }
    const geometric = view.disk
    if (!sun) {
      if (sr >= 4) silhouette(ctx, o, geometric, s.hole ? '#000' : '#fff0bb')
      return
    }
    const [x, y] = sun,
      b = Math.max(21, sr * 3.4)
    if (sr < 4) view.centerRing = sun
    if (s.hole) {
      if (sr >= 4) silhouette(ctx, o, geometric, '#000')
      else ring(ctx, x, y, Math.max(3, sr), '#67798b')
      label(ctx, s.mu ? 'Horizon' : 'Origin', x + sr + 6, y)
      return
    }
    const g = ctx.createRadialGradient(x, y, 0, x, y, b)
    g.addColorStop(0, '#fff8c7')
    g.addColorStop(0.18, '#ffb445b0')
    g.addColorStop(1, '#ff892000')
    ctx.fillStyle = g
    ctx.fillRect(x - b, y - b, b * 2, b * 2)
    if (sr >= 4) silhouette(ctx, o, geometric, '#fff0bb')
    else ring(ctx, x, y, sr, '#fff0bb', true)
    if (sr < 3) ring(ctx, x, y, 3, '#ffce83')
    if (sr < width / 2) label(ctx, s.mode ? 'Star' : 'Sun', x + Math.max(10, sr + 5), y + 4, '#ffe2ad')
  }
  view.earthRay = sub(s.p, eye)
  const behind = (view.behind = norm(view.earthRay) > norm(eye))
  if (!behind) central()
  view.locator = view.marker = view.object = null
  view.scales = null
  view.earthVisible = false
  const blocked = behind && inside(unit(view.earthRay), view.disk)
  if (cam.selection) {
    const goal = targetAt(cam.selection, s)
    const blockedByEarth = cam.selection !== 'earth' && throughEarth(sub(eye, s.p), sub(goal, s.p))
    view.obstruction = blockedByEarth
      ? 'Behind Earth'
      : cam.selection !== 'sun' && norm(sub(goal, eye)) > norm(eye) && inside(unit(sub(goal, eye)), view.disk)
        ? 'Behind center'
        : ''
  }
  if (er >= 4) {
    view.earthVisible = true
    globe(ctx, o, s, map, earth, er)
  }
  if (earth && !blocked) {
    if (er < 4) {
      ring(ctx, ...earth.slice(0, 2), 8, '#7fd7ff')
      ring(ctx, ...earth.slice(0, 2), er, '#86d5fe', true)
      label(ctx, 'Earth', earth[0] + 12, earth[1] - 8, '#9bdbff')
      view.locator = earth
    }
    if (!small) {
      const len = Math.min(width, height) * 0.38
      view.scales = [Math.max(33, norm(s.v)) / len, Math.max(0.0065, norm(s.a) * 1000) / len]
      ctx.font = '550 12px Inter, sans-serif'
      if (settings.showV)
        arrow(ctx, o, earth, s.v, norm(s.v) / view.scales[0], 'v  ' + fmt(norm(s.v)) + ' km/s', '#65e5c5')
      if (settings.showA)
        arrow(
          ctx,
          o,
          earth,
          s.a,
          (norm(s.a) * 1000) / view.scales[1],
          'a  ' + fmt(norm(s.a) * 1000, 5) + ' m/s²',
          '#ffbd70',
          sun
        )
      if (settings.showA || settings.showV) ring(ctx, earth[0], earth[1], 3, 'white', true)
    }
  }
  if (behind) central()
  if (settings.mark) surfaceLayer(view, ctx, s, earth, er)
  if (!view.observer.valid)
    label(
      ctx,
      small ? 'Observer unavailable' : 'External diagram · observer unavailable',
      12,
      small ? 46 : cam.selection ? 126 : 72,
      '#ffca83'
    )
  const chosen = settings.selected ? view.visible.filter((v) => v.star.id === settings.selected) : []
  for (const { x, y, star } of chosen) {
    ring(ctx, x, y, 8, '#d6acff')
    if (chosen.length > 2) continue
    label(ctx, star.name || 'HIP ' + star.id, x + 11, y - 7, '#dfc5ff')
  }
  if (cam.overview) probeLocator(ctx, view, probeEye)
}
