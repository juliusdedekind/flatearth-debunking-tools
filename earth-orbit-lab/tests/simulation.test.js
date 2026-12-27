import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ephemeris, parseUTC, tdb, MAX } from '../src/reference.js'
import { trial } from '../src/trial.js'
import { camera, locate } from '../src/camera.js'
import { clock, cameraVelocity } from '../src/observer.js'
import { norm, sub, mul, AU, C, DAY, TAU } from '../src/math.js'
import { point } from '../src/surface.js'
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
