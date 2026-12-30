import test from 'node:test'
import assert from 'node:assert/strict'
import { AU, C, X, Y, Z, O, R, SID, TAU, mul, add, sub, norm, DEG } from '../src/math.js'
import { clock, observer, boost, cameraVelocity } from '../src/observer.js'
import { locate } from '../src/camera.js'
import { point, release } from '../src/surface.js'
import { circleState, initial } from '../src/trial.js'
const launch = initial({ p: X, v: Y }, true),
  cam = { lock: 'earth', offset: mul(Z, 10000) }
const state = (t) => ({ ...circleState(launch, 0.8 * C, t), mode: 'fixed', normal: Z })
test('flat moving clocks and aberration', () => {
  const b = mul(X, 0.8)
  assert.ok(Math.abs(Math.acos(boost(Y, b).ray[0]) / DEG - 36.87) < 0.005)
  assert.ok(Math.abs(boost(X, b).ratio - 3) < 1e-14)
  assert.ok(Math.abs(boost(mul(X, -1), b).ratio - 1 / 3) < 1e-14)
  assert.deepEqual(boost(X, O), { ray: X, ratio: 1 })
  const moving = clock(cam, 0, state(0))
  const read = (t) => moving(t * 1000, state(t), (ms) => state(ms / 1000))
  read(12)
  read(36)
  assert.ok(Math.abs(read(60).movingTime - 36) < 1e-12)
  assert.equal(observer({ lock: 'sun', offset: mul(Z, AU) }, state(0)).speed, 0)
  assert.equal(observer({ lock: 'rot', offset: mul(X, 2 * AU) }, state(0)).valid, false)
  assert.equal(observer(cam, { ...state(0), v: mul(Y, C) }).valid, false)
})
function experiment(period) {
  const at = (t) => ({ p: add(mul(X, AU), mul(Y, 30 * t)), v: mul(Y, 30), a: O, angle: (TAU * t) / period })
  const motion = release(point(at(0), 0, 0, period))
  return (t) => ({ ...at(t), point: point(at(t), 0, 0, period), object: motion(t) })
}
test('observer velocity includes the spinning offset only while attached', () => {
  for (const period of [SID, 4500]) {
    const sample = experiment(period)
    for (const selection of ['marker', 'object']) {
      const c = { ...cam, tracking: 'follow', selection, offset: mul(X, 3 * R) }
      for (const t of [600, 10000]) {
        const h = 0.1
        const measured = mul(sub(locate(c, sample(t + h)), locate(c, sample(t - h))), 1 / (2 * h))
        // Differencing AU-scale positions across 0.2 s costs ~10⁻⁷ km/s.
        assert.ok(norm(sub(measured, cameraVelocity(c, sample(t)))) < 1e-6)
      }
      if (selection === 'marker') {
        assert.ok(Math.abs(cameraVelocity(c, sample(0))[1] - (30 + (4 * R * TAU) / period)) < 1e-10)
        assert.equal(observer({ ...c, offset: mul(X, 1e11) }, sample(0)).valid, false)
        assert.equal(observer(c, { ...sample(0), point: { ...sample(0).point, local: true } }).valid, false)
      }
    }
  }
})
test('clock trapezoids converge through fast spin, flight and return', () => {
  const sample = experiment(4500)
  for (const selection of ['marker', 'object']) {
    // A long rotating arm makes the rate variation large enough to measure
    // above floating-point summation noise in a 10,000 s integration.
    const c = { ...cam, selection, tracking: 'follow', offset: mul(X, 5000000) }
    const elapsed = (angle) =>
      clock(c, 0, sample(0), angle)(10000000, sample(10000), (ms) => sample(ms / 1000))
    const times = [0.04, 0.02, 0.01, 0.005].map((angle) => elapsed(angle).movingTime)
    const errors = times.slice(1).map((t, i) => Math.abs(t - times[i]))
    // A second-order rule should shrink successive differences by about four.
    assert.ok(errors[0] > 3 * errors[1] && errors[1] > 3 * errors[2], String(errors))
  }
})
test('a stationary observer detects Earth passing between valid playback endpoints', () => {
  const sample = experiment(SID)
  const c = { lock: 'sun', offset: sample(1800).p }
  assert.ok(observer(c, sample(0)).valid && observer(c, sample(3600)).valid)
  const result = clock(c, 0, sample(0))(3600000, sample(3600), (ms) => sample(ms / 1000))
  assert.match(result.blocked, /Earth/)
})
