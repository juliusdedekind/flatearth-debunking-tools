import test from 'node:test'
import assert from 'node:assert/strict'
import { AU, X, Y, Z, mul, add, norm, sub, DEG } from '../src/math.js'
import { locate, optics, zoom, camera, lagrange } from '../src/camera.js'
const a = { p: mul(X, AU), v: Y },
  b = { p: mul(Y, AU), v: mul(X, -1) }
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
test('wheel and pinch midpoint preserve direction without motion', () => {
  const c = camera(a),
    o = optics(c, a, 900, 620),
    ray = o.ray(320, 240)
  zoom(c, 2, o, 320, 240, 3, -5)
  const next = optics(c, a, 900, 620)
  assert.ok(norm(sub(ray, next.ray(323, 235))) < 1e-14)
  assert.deepEqual(next.eye, o.eye)
})
