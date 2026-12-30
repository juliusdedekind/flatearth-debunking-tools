import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ephemeris, parseUTC, tdb, MAX } from '../src/reference.js'
import { trial } from '../src/trial.js'
import { camera, locate, track, optics } from '../src/camera.js'
import { clock, cameraVelocity } from '../src/observer.js'
import { norm, sub, mul, AU, C, DAY, TAU } from '../src/math.js'
import { point, release, surfaceAt } from '../src/surface.js'
const state = ephemeris(new Float64Array(Uint8Array.from(readFileSync('assets/de442s.bin')).buffer))
const start = parseUTC('2025-01-04T13:28:00')
test('same instant at 24 and 60 fps, with a hidden or moving observer', () => {
  for (const mode of ['free', 'fixed']) {
    const opt = { start, circle: false, speed: 47, mode }
    function atRate(fps) {
      const evolve = trial(state, opt),
        sample = trial(state, opt)
      const cam = camera(evolve(0))
      const elapsed = clock(cam, start, evolve(0))
      let s, observer
      for (let i = 1; i <= fps; i++) {
        const t = (DAY * 80 * i) / fps
        s = evolve(t)
        observer = elapsed(start + t * 1000, s, (ms) => sample((ms - start) / 1000))
      }
      return { p: s.p, v: s.v, a: s.a, tau: s.tau, site: point({ ...s, angle: 0.9 }, 40, -74), observer }
    }
    assert.deepEqual(atRate(24), atRate(60))
    const single = trial(state, opt)(80 * DAY)
    assert.deepEqual(single.p, atRate(24).p)
  }
})
test('common launch direction, fixed speed and end of path', () => {
  const opt = { start, circle: false, speed: 45 }
  const fixed = trial(state, { ...opt, mode: 'fixed' }),
    free = trial(state, { ...opt, mode: 'free' })
  assert.ok(norm(sub(fixed(0).p, free(0).p)) < 1e-7)
  assert.ok(Math.abs(free(0).localSpeed - 45) < 1e-10)
  const t = 500000,
    h = 30
  const left = fixed(t - h),
    mid = fixed(t),
    right = fixed(t + h)
  assert.ok(Math.abs(norm(mid.v) - 45) < 1e-12)
  assert.ok(norm(sub(mul(sub(right.p, left.p), 1 / (2 * h)), mid.v)) < 1e-6)
  assert.ok(norm(sub(mul(sub(right.v, left.v), 1 / (2 * h)), mid.a)) < 1e-12)
  const edge = trial(state, { ...opt, start: MAX - 10000, mode: 'fixed', speed: C })(2)
  assert.match(edge.ended, /End of fixed/)
})
test('rotating probe velocity agrees with finite differences including frame precession', () => {
  const t = tdb(start),
    s = state(t)
  for (const cam of [
    { lock: 'rot', offset: [AU, 1e6, 1e7] },
    { lock: 'rot', lagrange: 4, offset: [0.5, Math.sqrt(0.75), 0] }
  ]) {
    const measured = mul(sub(locate(cam, state(t + 30)), locate(cam, state(t - 30))), 1 / 60)
    assert.ok(norm(sub(measured, cameraVelocity(cam, s))) < 1e-7)
  }
})
test('fixed light example travels equal lengths along different paths', () => {
  const sim = trial(state, { start, mode: 'fixed', circle: true, speed: C })
  const lap = sim((TAU * AU) / C)
  assert.ok(norm(sub(lap.p, lap.launch.p)) < 1e-6)
  assert.ok(Math.abs(norm(sub(lap.pulse, lap.launch.p)) - TAU * AU) < 1e-6)
})
test('one day on the stationary overview clock in the 1 AU ISCO example', () => {
  const sim = trial(state, {
    start,
    mode: 'free',
    circle: true,
    speed: C / 2,
    mu: (AU * C ** 2) / 6,
    hole: true
  })
  const initial = sim(0)
  const read = clock(camera(initial, true), start, initial)
  const result = read(start + DAY * 1000, sim(DAY), (ms) => sim((ms - start) / 1000))
  // At 3 AU the static rate is sqrt(1 - (1 AU / 3) / (3 AU)).
  // Require agreement within half a unit in the last displayed decimal.
  assert.ok(Math.abs(result.staticTime - DAY * Math.sqrt(8 / 9)) < 0.000005)
  assert.equal(result.staticTime, result.movingTime)
})
test('marker and object tracking share the release and clock grid at 24 and 60 fps', () => {
  const at = (ms, drop) => surfaceAt(state(tdb(ms)), ms, [0, -60], 4500, 0, drop)
  const drop = { start, motion: release(at(start).point) }
  const sample = (ms) => at(ms, drop)
  const launch = sample(start),
    initial = camera(launch),
    o = optics(initial, launch, 800, 600)
  for (const selection of ['marker', 'object']) {
    const follow = track(initial, launch, o, selection)
    function run(fps) {
      const read = clock(follow, start, launch)
      let result
      for (let i = 1; i <= fps; i++) {
        const ms = start + (10000000 * i) / fps
        result = read(ms, sample(ms), sample)
      }
      assert.ok(result.valid && result.movingTime > 9999 && !result.blocked)
      return result
    }
    assert.deepEqual(run(24), run(60))
    assert.deepEqual(run(1), run(60))
    const aim = track(initial, launch, o, selection, 'aim')
    const s = sample(start + 600000)
    assert.deepEqual(locate(aim, s), locate(initial, s))
    assert.ok(norm(sub(locate(follow, s), locate(aim, s))) > 100)
    const bearing = optics(aim, s, 800, 600).forward
    assert.ok(norm(sub(bearing, optics(aim, launch, 800, 600).forward)) > 0.01)
  }
})
