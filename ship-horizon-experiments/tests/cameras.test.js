import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, advance, range, stamp, bearings, minimumStart, vessel } from '../src/scenario.js'
import { rad, medium, fan } from '../src/rays.js'
import { atmosphere, baseAir } from '../src/air.js'
import { optics, fit, longest, landmarks, pixel } from '../src/cameras.js'
test('One sample, three bearings, no overlap', () => {
  const s = defaults()
  for (const rate of [1, 10, 60, 300]) assert.equal(advance({ ...s, rate }, 1900 / rate), 1900)
  s.t = 1900
  assert.equal(range(s), 20000)
  assert.equal(stamp(s.t), '00:31:40.000')
  assert.deepEqual(
    bearings({ ...s, bearing: 0 }).map((a) => Math.round(a / rad)),
    [355, 0, 5]
  )
  s.ships = [0, 0, 0].map(vessel)
  assert.ok(minimumStart(s) < 1000)
  s.spacing = rad
  assert.ok(minimumStart(s) > 1000)
  const air = atmosphere(baseAir)
  for (let i = 0; i < 4; i++) {
    const f = fan(medium(i, s.H, air), range(s))
    for (const v of s.ships) assert.deepEqual(landmarks(f, v), landmarks(f, s.ships[0]))
    assert.ok(landmarks(f, vessel(0))[0].range < range(s))
  }
})
test('Both axes, margin, exact stops and fit failure', () => {
  const s = defaults(),
    air = atmosphere(baseAir),
    fans = [0, 1, 2, 3].map((i) => fan(medium(i, 2, air), 1000))
  const c = s.cameras[0],
    a = fit(c, s.ships, s.spacing, fans)
  assert.ok(a.x > 10 * rad && a.f && optics({ ...c, f: a.f }).X >= a.x - 1e-10)
  assert.ok(optics({ ...c, f: a.f + 0.001 }).X < a.x)
  const sony = { ...c, profile: 2, f: 200 }
  assert.equal(fit(sony, s.ships, s.spacing, fans).f, null)
  const o = optics(sony)
  assert.equal(longest(sony, 0, (0.9 * o.h) / 800).f, 400)
  assert.equal(longest(sony, 0, (0.9 * o.h) / 800 + 1e-6).f, 350)
  assert.equal(longest(sony, 0, 0).f, 600)
  assert.ok(Math.abs(optics({ ...c, f: 247 }).eq - 1365) < 1e-10)
  assert.deepEqual(pixel(0, c.pitch, c, 1000, 600), [500, 300])
})
