import { R, SUN, O, TAU, add, sub, mul, norm, dot, cross, unit, rotate, clamp } from './math.js'
import { atEye, targetAt, track, optics } from './camera.js'

const outer = 1e12
// Keep a small numerical clearance from a point where the sightline vanishes.
const pointLimit = 1e-5
function limits(s, selection) {
  const bodies = [
    [s.p, R, 'Earth’s surface'],
    [O, s.boundary ?? SUN, s.hole ? 'the event horizon' : 'the central surface']
  ]
  if (selection === 'marker' || selection === 'object')
    bodies.push([targetAt(selection, s), pointLimit, 'the selected point'])
  return bodies
}
export function positionLimit(eye, s, selection) {
  if (!(norm(eye) <= outer)) return 'the 10¹² km limit'
  for (const [center, radius, reason] of limits(s, selection))
    if (norm(sub(eye, center)) <= radius) return reason
}

// On a line the nearest point is the clamped perpendicular projection.
// The farthest is always an endpoint. Reject the whole step on impact.
export function travel(cam, s, eye, end) {
  const delta = sub(end, eye)
  if (!norm(delta)) return { cam }
  for (const [center, radius, reason] of limits(s, cam.selection)) {
    const t = clamp(dot(sub(center, eye), delta) / dot(delta, delta), 0, 1)
    if (norm(sub(add(eye, mul(delta, t)), center)) <= radius) return { reason }
  }
  const next = atEye(cam, end, s)
  const reason = positionLimit(end, s, cam.selection)
  return reason ? { reason } : { cam: next }
}
export function approach(cam, s, eye, factor) {
  const target = targetAt(cam.target, s)
  const radius = cam.target === 'earth' ? R : cam.target === 'sun' ? (s.boundary ?? SUN) : 0
  const offset = sub(eye, target)
  const distance = radius + (norm(offset) - radius) * factor
  return travel(cam, s, eye, add(target, mul(unit(offset), distance)))
}

// One pixel of drag moves the eye one pixel's width at the target's depth.
// Keep the optical axes fixed, even over a long sequence of pointer events.
export function translate(cam, s, o, dx) {
  if (!dx) return { cam }
  const target = targetAt(cam.target, s)
  const depth = target
    ? dot(sub(target, o.eye), o.forward)
    : Math.min(norm(sub(s.p, o.eye)), norm(o.eye))
  const end = add(o.eye, mul(o.right, (dx * depth) / o.f))
  const result = travel(cam, s, o.eye, end)
  if (target && result.cam && result.cam !== cam) {
    result.cam.aim = o.forward
    result.cam.right = o.right
    result.cam.yaw = Math.atan2(dot(sub(target, end), o.right), depth)
  }
  return result
}

// dx, dy are angles in the camera's own axes. The combined rotation traces
// one great circle, including for diagonal drags from the top-down view.
export function orbit(cam, s, o, dx, dy, id = cam.target) {
  const angle = Math.hypot(dx, dy)
  if (!angle) return { cam }
  // Align the rotation axes with the pivot after free aim or translation.
  // Commit an implicit selection only if the whole arc is safe.
  if (id === 'free') id = cam.overview ? 'sun' : 'earth'
  if (cam.selection !== id || cam.yaw) {
    cam = track(cam, s, o, id)
    cam.yaw = 0
    o = optics(cam, s, o.width, o.height, o.small)
  }
  const axis = unit(add(mul(o.up, -dx), mul(o.right, -dy)))
  const target = targetAt(cam.selection, s)
  const offset = sub(o.eye, target)
  const tangent = cross(axis, offset)
  const at = (t) => add(target, rotate(offset, axis, t))
  const end = at(angle)
  const reason = positionLimit(end, s, cam.selection)
  if (reason) return { reason }
  // Distance extrema occur at the projected bearing of each obstacle
  // and its antipode. Test them even if both endpoints are safe.
  function extremum(center, far = false) {
    const d = sub(center, target)
    const t = Math.atan2(dot(d, tangent), dot(d, offset)) + (far ? Math.PI : 0)
    return t < 0 ? t + TAU : t
  }
  for (const [center, radius, reason] of limits(s, cam.selection)) {
    const t = extremum(center)
    if (t <= angle && norm(sub(at(t), center)) <= radius) return { reason }
  }
  const far = extremum(O, true)
  if (far <= angle && norm(at(far)) > outer) return { reason: 'the 10¹² km limit' }
  const next = atEye(cam, end, s)
  next.aim = unit(sub(target, end))
  next.right = rotate(o.right, axis, angle)
  return { cam: next }
}
