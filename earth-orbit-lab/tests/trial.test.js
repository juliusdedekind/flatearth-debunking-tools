import test from 'node:test'
import assert from 'node:assert/strict'
import { AU, C, GM, TAU, X, Y, mul, norm, DAY, dot, sub } from '../src/math.js'
import { circular, circleState, initial, fixed, newton, validate } from '../src/trial.js'
const launch = initial({ p: X, v: Y }, true)
test('circular 1 AU and straight light benchmark', () => {
  const v = circular(),
    one = circleState(launch, v, 0),
    two = circleState(launch, v * 2, 0)
  assert.ok(Math.abs(v - 29.78) < 0.005)
  assert.ok(Math.abs(norm(one.a) * 1000 - 0.00593) < 0.000005)
  assert.equal(norm(two.a) / norm(one.a), 4)
  assert.ok(Math.abs(AU / C - 499.005) < 0.0005)
  assert.ok(Math.abs((TAU * AU) / C - 3135.34) < 0.005)
  validate(C, 'fixed')
  assert.throws(() => validate(C, 'free'))
  assert.throws(() => validate(-1, 'fixed'))
  const e = newton(launch, 2 * v)(100 * DAY)
  assert.ok(norm(e.p) > 2 * AU && e.status.startsWith('Escape'))
  assert.ok(norm(sub(newton(launch, v)((TAU * AU) / v).p, launch.p)) < 1)
})
test('fixed curve removes tangential acceleration', () => {
  const state = fixed({ v: [3, 4, 0], a: [-1, 7, 0] }, 10)
  assert.ok(Math.abs(dot(state.a, state.v)) < 1e-12)
  assert.ok(Math.abs(norm(state.a) - 20) < 1e-12)
})
