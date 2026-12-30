import test from 'node:test'
import assert from 'node:assert/strict'
import { AU, R, SUN, X, Y, Z, mul, add, norm, sub, unit, DEG } from '../src/math.js'
import { locate, optics, zoom, camera, lagrange, track, motionLock } from '../src/camera.js'
import { approach, orbit, travel, translate, positionLimit } from '../src/travel.js'
const a = { p: mul(X, AU), v: Y },
  b = { p: mul(Y, AU), v: mul(X, -1) }
const project = (cam) => optics(cam, a, 900, 620, cam.overview)
function near(actual, expected, tolerance = 1e-6) {
  // Subtracting two AU-scale vectors costs a few times 10⁻⁸ km per component.
  assert.ok(norm(sub(actual, expected)) < tolerance, actual + ' vs ' + expected)
}
test('night-side quarter orbit and Lagrange geometry', () => {
  const offset = mul(X, 30000)
  assert.deepEqual(locate({ lock: 'earth', offset }, b), add(b.p, offset))
  const eye = add(a.p, offset)
  assert.deepEqual(locate({ lock: 'sun', offset: eye }, b), eye)
  assert.deepEqual(locate({ lock: 'rot', offset: eye }, b), add(b.p, mul(Y, 30000)))
  assert.ok(Math.abs(Math.atan2(lagrange(4)[1], 0.5) / DEG - 60) < 1e-12)
  for (const id of [1, 2]) assert.ok(Math.abs(Math.abs(lagrange(id)[0] - 1) * AU - 1500000) < 15000)
  assert.ok(lagrange(3)[0] < 0)
})
test('optical zoom and pinch midpoint preserve direction without motion', () => {
  const c = camera(a),
    o = optics(c, a, 900, 620),
    ray = o.ray(320, 240)
  zoom(c, 2, o, 320, 240, 3, -5)
  const next = optics(c, a, 900, 620)
  assert.ok(norm(sub(ray, next.ray(323, 235))) < 1e-14)
  assert.deepEqual(next.eye, o.eye)
})
test('sideways drag moves in a straight line without yawing, even while tracking', () => {
  for (const overview of [false, true]) {
    const initial = camera(a, overview)
    const o = project(initial)
    const goal = overview ? [0, 0, 0] : a.p
    const distance = norm(sub(o.eye, goal))
    for (const cam of [initial, track(initial, a, o, initial.target)]) {
      let c = cam
      for (const dx of [25, -10, 45]) c = translate(c, a, project(c), dx).cam
      const moved = project(c)
      // Similar triangles: at the original depth, 60 px spans 60 * distance / focal length.
      near(moved.eye, add(o.eye, mul(o.right, (60 * distance) / o.f)))
      near(moved.forward, o.forward, 1e-10)
      near(moved.right, o.right, 1e-10)
      near(moved.screen(goal), [o.cx - 60, o.cy, distance])
      assert.deepEqual(c.pan, cam.pan)
      assert.equal(c.fov, cam.fov)
      assert.equal(c.selection, cam.selection)
      near(project(translate(c, a, moved, -60).cam).eye, o.eye)
      assert.equal(translate(c, a, moved, 0).cam, c)
    }
  }
})
test('scroll after translation follows the offset target, then orbit restores its bearing', () => {
  const initial = camera(a)
  const o = project(initial)
  const shifted = translate(initial, a, o, 130).cam
  const moved = project(shifted)
  const bearing = unit(sub(a.p, moved.eye))
  const d = norm(sub(moved.eye, a.p))
  const closer = approach(shifted, a, moved.eye, 0.75).cam
  const next = project(closer)
  near(next.eye, add(moved.eye, mul(bearing, (d - R) / 4)))
  near(next.forward, o.forward, 1e-10)
  assert.equal(closer.fov, initial.fov)
  const turned = orbit(closer, a, next, 0.4, -0.1).cam
  assert.equal(turned.selection, 'earth')
  near(project(turned).screen(a.p), [o.cx, o.cy, R + (d - R) * 0.75])
  assert.equal(turned.fov, initial.fov)
})
test('sideways travel rejects a path through Earth and preserves free aim', () => {
  const cam = { ...camera(a), target: 'free', aim: X, offset: mul(Y, -2 * R) }
  const o = project(cam)
  const before = structuredClone(cam)
  assert.match(translate(cam, a, o, -2 * o.f).reason, /Earth/)
  assert.deepEqual(cam, before)
  const reverse = project(translate(cam, a, o, o.f).cam)
  near(reverse.eye, add(a.p, mul(Y, -4 * R)))
  near(reverse.forward, X)
})

test('explicit selection, two-axis orbits, pole crossing and inverse rotations', () => {
  for (const overview of [false, true]) {
    const initial = camera(a, overview)
    assert.equal(initial.selection, null)
    const c = track(initial, a, project(initial), initial.target)
    const o = project(c),
      center = overview ? [0, 0, 0] : a.p
    const r = norm(sub(o.eye, center))
    for (const [dx, dy, axis] of [
      [1, 0, mul(o.right, -1)],
      [0, 1, o.up]
    ]) {
      const turn = (cam, sign) =>
        orbit(cam, a, project(cam), (sign * dx * Math.PI) / 2, (sign * dy * Math.PI) / 2).cam
      const next = turn(c, 1),
        p = project(next)
      near(sub(p.eye, center), mul(axis, r))
      assert.equal(next.fov, c.fov)
      near(p.screen(center), [o.cx, o.cy, r])
      const back = project(turn(next, -1))
      near(back.eye, o.eye)
      near(back.right, o.right, 1e-10)
    }
    let cam = c
    for (let i = 0; i < 72; i++) {
      cam = orbit(cam, a, project(cam), 0, 5 * DEG).cam
      near(project(cam).right, o.right, 1e-9)
    }
    near(project(cam).eye, o.eye, 0.00002)
  }
})
test('wheel scales surface clearance, preserves bearing and lens, and reverses', () => {
  for (const [id, radius] of [
    ['earth', R],
    ['sun', SUN],
    ['object', 0]
  ]) {
    const s = { ...a, object: { q: mul(Z, R + 1000), turn: 0 } }
    const c = { ...camera(s), lock: id, selection: id, target: id, offset: mul(Z, radius + 100) }
    const o = optics(c, s, 600, 450)
    const next = approach(c, s, o.eye, 0.9).cam
    const n = optics(next, s, 600, 450)
    near(next.offset, mul(Z, radius + 90))
    near(n.forward, o.forward)
    assert.equal(c.fov, next.fov)
    near(approach(next, s, n.eye, 1 / 0.9).cam.offset, c.offset)
    zoom(next, 3)
    near(locate(next, s), n.eye)
  }
})
test('travel checks interior extrema, not just endpoints, without mutating the camera', () => {
  const c = { ...camera(a, true), selection: 'sun', offset: mul(Y, AU) }
  const before = structuredClone(c)
  const o = project(c)
  assert.equal(positionLimit(mul(Y, -AU), a), undefined)
  assert.match(orbit(c, a, o, Math.PI, 0).reason, /Earth/)
  assert.ok(orbit(c, a, o, -Math.PI, 0).cam)
  assert.match(travel(c, a, o.eye, mul(Y, -AU)).reason, /central/)
  assert.match(travel(c, { ...a, hole: true, boundary: 1 }, o.eye, mul(Y, -AU)).reason, /horizon/)
  assert.match(approach(c, a, o.eye, 10000).reason, /10¹²/)
  assert.deepEqual(c, before)
  const far = { ...camera(a), selection: 'earth', offset: mul(Y, 1e12 - AU / 2) }
  assert.match(orbit(far, a, project(far), Math.PI, 0).reason, /10¹²/)
  const goal = add(a.p, mul(Z, 2 * R))
  assert.match(
    travel({ selection: 'object' }, { ...a, object: { q: mul(Z, 2 * R) } }, add(goal, X), sub(goal, X))
      .reason,
    /point/
  )
})
test('Aim only restores the prior frame at the current eye, Escape preserves the optical axes', () => {
  const initial = { ...camera(a), lock: 'rot', offset: mul(Z, AU) }
  const follow = track(initial, a, project(initial), 'earth')
  assert.equal(motionLock(follow), 'earth')
  const here = optics(follow, b, 700, 480)
  const aim = track(follow, b, here, 'earth', 'aim')
  assert.equal(motionLock(aim), 'rot')
  near(locate(aim, b), here.eye)
  assert.equal(aim.fov, follow.fov)
  const clear = track(aim, b, here, null)
  const after = optics(clear, b, 700, 480)
  near(after.eye, here.eye)
  near(after.forward, here.forward)
  near(after.right, here.right)
})
