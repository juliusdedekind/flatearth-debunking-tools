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
    yaw: 0,
    selection: null,
    tracking: 'follow',
    fov: overview ? 46 : 41,
    overview
  }
}
// Keep the user's position lock available when switching back to Aim only.
export function motionLock(cam) {
  return cam.tracking === 'follow' && cam.selection ? cam.selection : cam.lock
}
export function targetAt(id, s) {
  if (id === 'earth') return s.p
  if (id === 'sun') return O
  const body = id === 'marker' ? s.point : id === 'object' ? s.object : null
  return body ? add(s.p, body.q) : null
}
function turn(lock, s) {
  if (lock === 'marker') return s.angle
  return lock === 'object' ? s.object.turn : 0
}
export function locate(cam, s) {
  const lock = motionLock(cam)
  if (lock === 'rot') {
    const basis = frame(s)
    const r = cam.lagrange ? norm(s.p) : 1
    return basis.reduce((sum, v, i) => add(sum, mul(v, r * cam.offset[i])), O)
  }
  if (lock === 'marker' || lock === 'object')
    return add(targetAt(lock, s), rotate(cam.offset, Z, turn(lock, s)))
  return lock === 'earth' ? add(s.p, cam.offset) : cam.offset
}
export function atEye(cam, eye, s) {
  const lock = motionLock(cam)
  const offset =
    lock === 'object' || lock === 'marker'
      ? rotate(sub(eye, targetAt(lock, s)), Z, -turn(lock, s))
      : coordinates(lock, eye, s)
  return { ...cam, offset, lagrange: null }
}
// Retain roll through the poles. Transport the right vector along the
// shortest arc from the previous sightline instead of choosing a new north.
function rightAxis(cam, forward) {
  if (!cam.right) return unit(cross(forward, Math.abs(forward[2]) > 0.999 ? X : Z))
  const axis = cross(cam.aim, forward)
  const right =
    norm(axis) < 1e-12
      ? cam.right
      : rotate(cam.right, unit(axis), Math.atan2(norm(axis), dot(cam.aim, forward)))
  return unit(sub(right, mul(forward, dot(right, forward))))
}
export function track(cam, s, o, selection, tracking = cam.tracking) {
  const next = {
    ...cam,
    tracking,
    selection,
    target: selection || 'free',
    yaw: selection && selection === cam.selection ? cam.yaw : 0,
    aim: o.forward,
    right: o.right,
    pan: selection && selection !== cam.selection ? [0, 0] : cam.pan
  }
  return motionLock(next) === motionLock(cam) ? next : atEye(next, o.eye, s)
}
export function optics(cam, s, width, height, small = false) {
  const eye = locate(cam, s),
    bearing = cam.target === 'free' ? cam.aim : unit(sub(targetAt(cam.target, s), eye))
  const side = rightAxis(cam, bearing),
    up = cross(side, bearing)
  // A sideways move leaves the target off-axis. Keep that framing as it moves.
  const forward = cam.yaw ? rotate(bearing, up, cam.yaw) : bearing,
    right = cam.yaw ? rotate(side, up, cam.yaw) : side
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
  const next = rotate(rotate(o.forward, o.right, dy / o.f), o.up, dx / o.f)
  cam.right = rightAxis({ aim: o.forward, right: o.right }, next)
  cam.aim = next
  cam.target = 'free'
  cam.yaw = 0
}
export function navigate(view, { update, pick, targets, select, move, turn, dolly, slide }) {
  const c = view.canvas,
    pointers = new Map()
  let press, multi
  const pos = (e) => [e.offsetX, e.offsetY]
  const pair = () => {
    const [[x, y], [u, v]] = pointers.values()
    return [(x + u) / 2, (y + v) / 2, Math.max(1, Math.hypot(x - u, y - v))]
  }
  c.oncontextmenu = (e) => e.preventDefault()
  const drag = (dx, dy, candidates) => {
    const { o, cam } = view
    if (cam.selection || candidates) {
      // An existing selection wins even when the drag starts on another body.
      const pivot = cam.selection || (candidates.length === 1 ? candidates[0] : cam.target)
      const scale = Math.PI / Math.min(o.width, o.height)
      turn(view, dx * scale, dy * scale, pivot)
    } else aim(cam, o, dx, dy)
  }
  c.onwheel = (e) => {
    e.preventDefault()
    if (!e.deltaY) return
    if (view.cam.target !== 'free')
      dolly(view, Math.exp(clamp(e.deltaY * (e.deltaMode ? 0.035 : 0.001), -2, 2)))
    else zoom(view.cam, Math.exp(-e.deltaY * (e.deltaMode ? 0.035 : 0.0015)), view.o, ...pos(e))
    update()
  }
  c.onpointerdown = (e) => {
    if (e.button !== 0 && e.button !== 2) return
    c.setPointerCapture(e.pointerId)
    c.focus({ preventScroll: true })
    const xy = pos(e)
    multi = pointers.size > 0
    if (multi) press = null
    else {
      const mode = e.button === 2 ? 'pan' : e.shiftKey ? 'slide' : null
      press = { xy, mode, candidates: !mode && e.ctrlKey ? targets(view, ...xy) : null }
    }
    pointers.set(e.pointerId, xy)
  }
  c.onpointermove = (e) => {
    if (!pointers.has(e.pointerId) || !e.buttons || (multi && pointers.size !== 2)) return
    const prev = pointers.get(e.pointerId),
      [x, y] = pos(e)
    const dx = x - prev[0],
      dy = y - prev[1],
      o = view.o
    if (press && !press.moved && Math.hypot(dx, dy) < 3) return
    if (press) press.moved = true
    const before = pointers.size === 2 ? pair() : null
    pointers.set(e.pointerId, [x, y])
    if (before) {
      const [u, v, d] = pair()
      zoom(view.cam, d / before[2], o, before[0], before[1], u - before[0], v - before[1])
    } else if (press?.mode === 'pan' || e.buttons === 2) zoom(view.cam, 1, o, x, y, dx, dy)
    else if (press?.mode === 'slide' || e.shiftKey) slide(view, dx)
    else drag(dx, dy, press?.candidates)
    update()
  }
  c.onpointercancel = c.onlostpointercapture = (e) => {
    if (pointers.delete(e.pointerId)) press = null
  }
  c.onpointerup = (e) => {
    if (!pointers.delete(e.pointerId) || !press || press.mode || press.moved || e.button !== 0) return
    const [x, y] = pos(e)
    if (Math.hypot(x - press.xy[0], y - press.xy[1]) >= 3) return
    if (press.candidates) select(view, press.candidates)
    else if (!e.ctrlKey) pick(view, x, y)
  }
  c.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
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
    if (key === 'escape' && view.cam.selection) select(view, [null])
    else if (view.cam.target !== 'free' && (key === 'pageup' || key === 'pagedown'))
      dolly(view, key === 'pageup' ? 0.9 : 1 / 0.9)
    else if (step) move(view, step)
    else if (key === '+' || key === '=' || key === '-') zoom(view.cam, key === '-' ? 0.8 : 1.25)
    else if (key.startsWith('arrow'))
      drag({ arrowleft: 30, arrowright: -30 }[key] || 0, { arrowup: 30, arrowdown: -30 }[key] || 0)
    else return
    e.preventDefault()
    update()
  }
}
