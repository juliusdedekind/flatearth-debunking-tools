import test from 'node:test'
import assert from 'node:assert/strict'
import { point, release, threshold } from '../src/surface.js'
import { R, GE, AU, X, Y, Z, O, DAY, SID, mul, norm, sub, TAU } from '../src/math.js'
const s = { p: mul(X, AU), v: mul(Y, 30), a: O, angle: 0 }
test('spin, contact threshold and unforced release', () => {
  const eq = point(s, 0, 0)
  assert.ok(Math.abs(norm(eq.a) * 1000 - 0.0339) < 0.00005)
  assert.equal(norm(point(s, -90, 32).a), 0)
  assert.equal(norm(point(s, 0, 0, SID / 2).a), 4 * norm(eq.a))
  assert.ok(Math.abs(threshold / 60 - 84.49) < 0.005)
  assert.equal(release(eq)(120).status, 'Ground contact')
  assert.equal(release(point(s, 0, 0, threshold))(10).status, 'Ground contact')
  const fast = point(s, 0, 0, 4500),
    object = release(fast)
  assert.ok(norm(object(600).q) > R + 100)
  const a = 1 / (2 / R - norm(fast.v) ** 2 / GE),
    period = TAU * Math.sqrt(a ** 3 / GE)
  assert.ok(Math.abs(norm(object(period / 2).q) - (2 * a - R)) < 1e-8)
  assert.match(object(period + 0.01).status, /Returned/)
  for (const T of [4500, threshold / Math.sqrt(2), 1200]) {
    const p = point(s, 0, 0, T),
      f = release(p)
    assert.ok(norm(sub(mul(sub(f(0.001).q, p.q), 1000), p.v)) < 0.000005)
  }
})
