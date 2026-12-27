import test from 'node:test'
import assert from 'node:assert/strict'
import { AU, C, X, Y, Z, O, mul, sub, norm, DEG } from '../src/math.js'
import { clock, observer, boost } from '../src/observer.js'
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
