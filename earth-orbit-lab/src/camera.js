import {
  AU,
  R,
  Z,
  X,
  O,
  GM,
  GE,
  DEG,
  rotate,
  add,
  mul,
  sub,
  dot,
  cross,
  unit,
  norm,
  clamp
} from './math.js'
export function frame(s) {
  const u = unit(s.p),
    n = s.normal || unit(cross(s.p, s.v))
  return [u, cross(n, u), n]
}
export function camera(s, overview = false) {
  const [u, w, n] = frame(s)
  const offset = overview
    ? mul(n, 3 * AU)
    : mul(unit(add(mul(u, -0.58), add(mul(n, 0.62), mul(w, 0.52)))), 4.6 * R)
  return {
    pan: [0, 0],
    offset,
    lock: overview ? 'sun' : 'earth',
    target: overview ? 'sun' : 'earth',
    fov: overview ? 46 : 41,
    overview
  }
}
export function locate(cam, s) {
  if (cam.lock === 'rot') {
    const basis = frame(s)
    const r = cam.lagrange ? norm(s.p) : 1
    return basis.reduce((sum, v, i) => add(sum, mul(v, r * cam.offset[i])), O)
  }
  return cam.lock === 'earth' ? add(s.p, cam.offset) : cam.offset
}
export function optics(cam, s, width, height, small = false) {
  const eye = locate(cam, s),
    forward = cam.target === 'free' ? cam.aim : unit(sub(cam.target === 'earth' ? s.p : O, eye))
  const right = unit(cross(forward, Math.abs(forward[2]) > 0.999 ? X : Z)),
    up = cross(right, forward)
  const f = (Math.min(width, height) * 0.5) / Math.tan((cam.fov * DEG) / 2)
  const cx = width * ((small || width < 560 || cam.overview ? 0.5 : 0.408) + cam.pan[0]),
    cy = height * ((small ? 0.56 : 0.5) + cam.pan[1])
  function project(d) {
    const z = dot(d, forward)
    if (z <= 0) return null
    return [cx + (f * dot(d, right)) / z, cy - (f * dot(d, up)) / z, z]
  }
  const screen = (p) => project(sub(p, eye))
  const ray = (x, y) => unit(add(forward, add(mul(right, (x - cx) / f), mul(up, (cy - y) / f))))
  return { eye, forward, right, up, cx, cy, f, width, height, project, screen, ray, small }
}
export function coordinates(lock, eye, s) {
  if (lock === 'rot') return frame(s).map((axis) => dot(axis, eye))
  return lock === 'earth' ? sub(eye, s.p) : eye
}
// Sun-centered rotating x, separation 1. The barycenter is at +mu.
export function lagrange(id) {
  if (id === 4) return [0.5, Math.sqrt(0.75), 0]
  const mu = GE / (GM + GE)
  let [lo, hi] = [
    [0, 1],
    [1, 2],
    [-2, 0]
  ][id - 1]
  for (let i = 0; i < 60; i++) {
    const x = (lo + hi) / 2
    const a = x - mu - ((1 - mu) * x) / Math.abs(x) ** 3 - (mu * (x - 1)) / Math.abs(x - 1) ** 3
    if (a > 0) hi = x
    else lo = x
  }
  return [(lo + hi) / 2, 0, 0]
}
export function zoom(cam, factor, o, x, y, dx = 0, dy = 0) {
  const old = cam.fov
  cam.fov = clamp((2 * Math.atan(Math.tan((cam.fov * DEG) / 2) / factor)) / DEG, 0.0001, 145)
  if (o) {
    const ratio = Math.tan((old * DEG) / 2) / Math.tan((cam.fov * DEG) / 2)
    cam.pan[0] += ((x - o.cx) * (1 - ratio) + dx) / o.width
    cam.pan[1] += ((y - o.cy) * (1 - ratio) + dy) / o.height
  }
}
export function aim(cam, o, dx, dy) {
  cam.aim = rotate(rotate(o.forward, o.right, dy / o.f), o.up, dx / o.f)
  cam.target = 'free'
}
export function navigate(view, update, pick, move) {
  const c = view.canvas,
    pointers = new Map()
  let moved = false
  const pos = (e) => [e.offsetX, e.offsetY]
  const pair = () => {
    const [[x, y], [u, v]] = pointers.values()
    return [(x + u) / 2, (y + v) / 2, Math.max(1, Math.hypot(x - u, y - v))]
  }
  c.oncontextmenu = (e) => e.preventDefault()
  c.onwheel = (e) => {
    e.preventDefault()
    zoom(view.cam, Math.exp(-e.deltaY * (e.deltaMode ? 0.035 : 0.0015)), view.o, ...pos(e))
    update()
  }
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId)
    c.focus({ preventScroll: true })
    if (!pointers.size) moved = false
    pointers.set(e.pointerId, pos(e))
  }
  c.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return
    const prev = pointers.get(e.pointerId),
      [x, y] = pos(e)
    const dx = x - prev[0],
      dy = y - prev[1],
      o = view.o
    if (!moved && Math.hypot(dx, dy) < 3 && pointers.size === 1) return
    moved = true
    const before = pointers.size === 2 ? pair() : null
    pointers.set(e.pointerId, [x, y])
    if (before) {
      const [u, v, d] = pair()
      zoom(view.cam, d / before[2], o, before[0], before[1], u - before[0], v - before[1])
    } else if (e.shiftKey || e.buttons === 2) zoom(view.cam, 1, o, x, y, dx, dy)
    else aim(view.cam, o, dx, dy)
    update()
  }
  c.onpointercancel = (e) => pointers.delete(e.pointerId)
  c.onpointerup = (e) => {
    pointers.delete(e.pointerId)
    if (!moved) pick(view, ...pos(e))
  }
  c.onkeydown = (e) => {
    const key = e.key.toLowerCase(),
      o = view.o
    const step = {
      w: o.forward,
      s: mul(o.forward, -1),
      d: o.right,
      a: mul(o.right, -1),
      q: o.up,
      e: mul(o.up, -1)
    }[key]
    if (step) move(view, step)
    else if (key === '+' || key === '=' || key === '-') zoom(view.cam, key === '-' ? 0.8 : 1.25)
    else if (key.startsWith('arrow'))
      aim(
        view.cam,
        o,
        { arrowleft: 30, arrowright: -30 }[key] || 0,
        { arrowup: 30, arrowdown: -30 }[key] || 0
      )
    else return
    e.preventDefault()
    update()
  }
}
