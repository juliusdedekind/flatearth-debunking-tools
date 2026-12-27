import test from 'node:test'
import assert from 'node:assert/strict'
import { lens, shadow, bend, transformCone, inside } from '../src/lens.js'
import { X, Y, Z, DEG, O, sub, norm, mul, dot, unit } from '../src/math.js'
import { boost } from '../src/observer.js'
// Independent first integral, midpoint quadrature in inverse radius.
// Remove the square-root endpoint by u = turn (1-t²).
function quadrature(x, d) {
  const q = (x * x * (1 - x)) / Math.sin(d) ** 2
  function integral(f) {
    const N = 10000
    let sum = 0
    for (let i = 0; i < N; i++) sum += f((i + 0.5) / N)
    return sum / N
  }
  const part = integral((t) => x / Math.sqrt(q - (t * x) ** 2 * (1 - t * x)))
  if (d < Math.PI / 2) return part
  let lo = x,
    hi = 2 / 3
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2
    if (m * m * (1 - m) < q) lo = m
    else hi = m
  }
  return (
    2 *
      integral((t) => {
        const u = lo * (1 - t * t)
        return 2 * Math.sqrt(lo / (lo + u - lo * lo - lo * u - u * u))
      }) -
    part
  )
}
test('escape cone and independently integrated null rays', () => {
  assert.ok(Math.abs((2 * shadow(1 / 3)) / DEG - 90) < 1e-12)
  assert.equal((2 * shadow(2 / 3)) / DEG, 180)
  assert.equal(lens(1, 0), null)
  let max = 0
  for (const x of [0.1, 1 / 3, 0.5, 0.8]) {
    const table = lens(1, x)
    for (const a of [0.5, 1.2, 2.4, 3.1, 4.5, 6]) {
      const d = table.angle(a)
      assert.ok(d < Math.PI - shadow(x))
      max = Math.max(max, Math.abs(quadrature(x, d) - a))
    }
  }
  console.log('max sweep residual / rad', max)
  assert.ok(max < 0.00012)
  const sun = lens(1, 2e-8, 0.00465)
  assert.equal(sun.angle(Math.PI), null)
  assert.ok(bend(mul(X, -1), X, lens(1, 1 / 3)).length > 100)
})
test('stationary and boosted images stay outside the shadow', () => {
  const t = lens(1, 1 / 3)
  for (const b of [O, [0.6, 0.2, 0]]) {
    const cone = transformCone(mul(X, -1), t.cutoff, b)
    for (const ray of [Y, Z, unit([-0.9, 0.2, 0]), unit([0.9, 0, 0.4])]) {
      const rays = bend(ray, X, t)
      assert.equal(rays.length, 2)
      for (const d of rays) assert.ok(!inside(boost(d, b).ray, cone))
    }
  }
})
