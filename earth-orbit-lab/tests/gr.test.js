import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, newton, circular } from '../src/trial.js'
import { rs, circularSpeed, geodesic, lapse } from '../src/relativity.js'
import { X, Y, C, GM, AU, DAY, norm, sub, cross } from '../src/math.js'
const launch = initial({ p: X, v: Y }, true)
test('ISCO, unstable orbit, static limit, impact and capture', () => {
  const mu = (AU * C * C) / 6
  assert.ok(Math.abs(mu / GM / 1e6 - 16.9) < 0.05)
  assert.ok(Math.abs(circularSpeed(AU, mu) - C / 2) < 1e-8)
  const isco = geodesic(launch, C / 2, mu, true)(1e6)
  assert.match(isco.status, /ISCO/)
  assert.ok(Math.abs(isco.tau / 1e6 - Math.SQRT1_2) < 1e-14)
  assert.match(geodesic(launch, circularSpeed(AU, mu * 1.2), mu * 1.2, true)(1).status, /Unstable/)
  assert.match(geodesic(launch, 0, mu, true)(3e4).ended, /Capture/)
  assert.match(geodesic(launch, 0, GM, false)(100 * DAY).ended, /impact/)
  assert.throws(() => geodesic(launch, 100, mu * 4, true))
  assert.throws(() => geodesic(launch, 100, mu, false))
  assert.ok(Number.isNaN(lapse(rs(mu), mu)))
})
test('weak field and timestep convergence, energy and angular momentum', () => {
  const a = geodesic(launch, circular(), GM, false)(DAY)
  const error = norm(sub(a.p, newton(launch, circular())(DAY).p))
  assert.ok(error < 0.05)
  const mu = (AU * C * C) / 12
  const list = [0.04, 0.02, 0.01, 0.005].map((step) => geodesic(launch, 0.35 * C, mu, true, step)(15000))
  const diffs = list.slice(1).map((s, i) => norm(sub(s.p, list[i].p)))
  const fine = list.at(-1)
  const angular = Math.abs(norm(cross(fine.p, fine.v)) / fine.rate / fine.L - 1)
  console.log({ error, diffs, angular, energy: fine.energy - fine.E })
  assert.ok(diffs[0] > 10 * diffs[1] && diffs[1] > 10 * diffs[2])
  assert.ok(angular < 1e-12 && Math.abs(fine.energy - fine.E) < 1e-10)
})
