import test from 'node:test'
import assert from 'node:assert/strict'
import { baseAir, airPresets, atmosphere, ciddor } from '../src/air.js'
import { R, medium, trace, fan, intervals, target, straightAngle, horizon } from '../src/rays.js'
const close = (a, b, e) => assert.ok(Math.abs(a - b) < e, `${a} differs from ${b} by ≥ ${e}`)

test('NIST Table 1 at 633 nm and validation', () => {
  close(ciddor(20, 101325, 0).n, 1.0002718, 5e-10)
  close(ciddor(20, 100000, 100).n, 1.000267394, 5e-10)
  for (const bad of [{ rh: 101 }, { depth: 0 }, { ref: 0 }, { p: 70000 }])
    assert.throws(() => atmosphere({ ...baseAir, ...bad }))
  const a = atmosphere({ ...baseAir, sea: 14, ref: 8, change: 3 })
  close(a.read(8).t, 15, 1e-10)
  assert.ok(a.read(50).p < a.read(0).p && a.read(50).rh < 70)
})
test('Tangent triangle, grazing and infinite radius', () => {
  for (const H of [2, 20]) {
    const d = 20000,
      delta = Math.acos(R / (R + H)),
      hidden = R * (1 / Math.cos(d / R - delta) - 1)
    const f = fan(medium(0, H), d)
    close(intervals(f)[0].low, hidden, 2e-8)
    assert.equal(target(f, hidden - 0.001).length, 0)
    assert.equal(target(f, hidden + 0.001).length, 1)
    close(intervals(fan(medium(0, H), R * delta))[0].low, 0, 1e-7)
    assert.equal(intervals(fan(medium(2, H), d))[0].low, 0)
    close(straightAngle({ H, c: 1e-15 }, d, 20), Math.atan((20 - H) / d), 2e-11)
  }
})
test('Presets bracket the reference and critical bending is local to 2 m', () => {
  // Differentiate n directly on a half-step grid. The five-point stencil
  // amplifies a few ulps in n by roughly R / 0.025, allowing 2e-7 in k.
  const k = (params) => {
    const { n } = atmosphere(params, 0.025)
    const dn = (8 * (n(2.025) - n(1.975)) - (n(2.05) - n(1.95))) / (12 * 0.025)
    return -(R + 2) * dn / n(2)
  }
  const { sub, standard, super: stronger, critical } = airPresets
  assert.deepEqual(standard, baseAir)
  assert.ok(0 < k(sub) && k(sub) < k(standard) && k(standard) < k(stronger) && k(stronger) < 1)
  close(k(critical), 1, 2e-7)
  const air = atmosphere(critical)
  const m = medium(1, 2, air)
  // A level launch at k=1 follows a constant-height circle. At other
  // heights and on the plane the same air need not give that solution.
  close(trace(m, 0, 20000).h, 2, 0.001)
  assert.ok(trace(medium(1, 20, air), 0, 20000).h > 20)
  assert.equal(trace(medium(3, 2, air), 0, 20000).status, 'water')
  assert.equal(horizon(m).angle, null)
  for (const d of [20000, 40000, 60000]) {
    const f = fan(m, d)
    assert.equal(f.limited, false)
    assert.equal(intervals(f)[0].low, 0)
    const [datum] = target(f, 0)
    // Same 1 mm first-contact tolerance as the target test.
    const p = trace(m, datum.angle, d)
    close(p.x, d, 0.001)
    close(p.h, 0, 0.001)
  }
})
test('Constant index, both geometries and exponential-index benchmark', () => {
  for (const c of [0, 1 / R])
    for (const k of [0, -1e-7, 1e-7]) {
      const m = { H: 50, c, air: { g: () => k } },
        x = 18000,
        p = trace(m, 0, x)
      if (!c) {
        close(p.a, k * x, 1e-14)
        close(p.h, k ? 50 - Math.log(Math.cos(k * x)) / k : 50, 2e-9)
      }
      if (!k) close(p.h, c ? (R + 50) / Math.cos(x / R) - R : 50, 2e-9)
      close(Math.exp(k * p.h) * (1 + c * p.h) * Math.cos(p.a), Math.exp(k * 50) * (1 + c * 50), 1e-13)
    }
  assert.throws(() => trace(medium(0, 2), 0, -1))
})

// Independent Cartesian midpoint march, with a numerical derivative of n on
// a finer hydrostatic grid. Stop at the rotated target vertical by interpolation.
function reference(m, a, d) {
  let x = 0,
    y = m.H,
    b = a
  const height = (x, y) => (m.c ? Math.hypot(x, y + R) - R : y)
  function turn(x, y, b) {
    const h = height(x, y),
      phi = m.c ? Math.atan2(x, y + R) : 0
    return (Math.cos(b + phi) * (m.air.n(h + 0.002) - m.air.n(h - 0.002))) / (0.004 * m.air.n(h))
  }
  const S = Math.sin(d * m.c),
    C = Math.cos(d * m.c)
  const residual = (x, y) => (m.c ? x * C - (R + y) * S : x - d)
  for (let i = 0; i < 2 * d; i++) {
    const t = b + turn(x, y, b) / 2
    const delta = turn(x + Math.cos(b) / 2, y + Math.sin(b) / 2, t)
    const u = Math.cos(t),
      v = Math.sin(t),
      r = residual(x, y)
    if (residual(x + u, y + v) >= 0) {
      const f = -r / (u * C - v * S)
      return height(x + u * f, y + v * f)
    }
    x += u
    y += v
    b += delta
  }
  throw Error('Reference did not reach target')
}
test('Turning, parity and refinement against Cartesian solution', () => {
  for (const [i, mods, h] of [
    [1, {}, 13],
    [3, {}, 25],
    [1, { sea: 17 }, 55],
    [1, { change: 4 }, 7],
    [1, { base: 10, depth: 12, change: 3 }, 15]
  ]) {
    const params = { ...baseAir, ...mods },
      m = medium(i, 2, atmosphere(params))
    const fine = medium(i, 2, atmosphere(params, 0.025))
    const f = fan(m, 20000),
      images = target(f, h)
    if (mods.sea || mods.change) assert.ok(images.length >= 2 && images.some((x) => x.inverted))
    assert.ok(images.length)
    for (const { angle } of images) {
      const ref = reference(fine, angle, f.d),
        p = trace(m, angle, f.d)
      const diff = Math.abs(ref - h)
      console.log(i, mods, h, angle, 'height residual m', diff)
      close(ref, p.h, 0.001)
      close(ref, h, 0.015)
      close(
        m.air.n(p.h) * (1 + m.c * p.h) * Math.cos(p.a),
        m.air.n(m.H) * (1 + m.c * m.H) * Math.cos(angle),
        1e-11
      )
      const refined = target(fan(fine, f.d, horizon(fine), 40, 2e-8), h)
      assert.ok(refined.some((img) => Math.abs(img.angle - angle) < 4e-7))
    }
  }
})
test('High camera sees the far end of a close hull without tracing through water', () => {
  assert.throws(() => medium(1, 2))
  const m = medium(1, 300, atmosphere(baseAir))
  const f = fan(m, 250)
  assert.ok(!f.limited)
  const img = target(f, 35, 430)
  assert.equal(img.length, 1)
  // A local ship-frame tangent over 180 m is an approximation. A 2 cm
  // envelope here allows curvature and changing refractivity across that hull.
  close(trace(m, img[0].angle, 430).h, 35, .02)
})
