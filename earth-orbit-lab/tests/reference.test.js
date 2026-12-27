import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import samples from './spice.json' with { type: 'json' }
import { ephemeris, parseUTC, tdb, MIN, MAX } from '../src/reference.js'
import { sub, norm, DAY } from '../src/math.js'

const state = ephemeris(new Float64Array(Uint8Array.from(readFileSync('assets/de442s.bin')).buffer))
test('CSPICE geometric DE442s, leap epochs and record edges', () => {
  const max = {}
  function record(key, error) {
    max[key] = Math.max(max[key] || 0, error)
  }
  for (const { utc, et, state: s, centered } of samples) {
    const t = utc ? tdb(parseUTC(utc)) : et
    record('seconds', Math.abs(t - et))
    const { p, v, a } = state(t)
    record('km', norm(sub(p, s)))
    record('km/s', norm(sub(v, s.slice(3))))
    for (const [h, c] of Object.entries(centered)) record('km/s² ' + h, norm(sub(a, c)))
  }
  console.log(max)
  assert.ok(max.seconds < 1e-6 && max.km < 0.00004 && max['km/s'] < 1e-11)
  for (const [h, tol] of [
    [3600, 2e-12],
    [600, 1e-13],
    [60, 1e-14],
    [10, 1e-14]
  ])
    assert.ok(max['km/s² ' + h] < tol)
})
test('Horizons DE441 cross-check (different integration)', () => {
  const rows = readFileSync('tests/horizons.txt', 'utf8')
    .split('$$SOE')[1]
    .split('$$EOE')[0]
    .trim()
    .split('\n')
  assert.equal(rows.length, 4)
  for (const line of rows) {
    const [jd, , ...s] = line.split(',').map(Number)
    const { p, v } = state((jd - 2451545) * DAY)
    const dr = norm(sub(p, s)),
      dv = norm(sub(v, s.slice(3)))
    console.log(jd, dr, dv)
    assert.ok(dr < 0.02 && dv < 4e-9)
  }
})
test('invalid dates and extrapolation rejected', () => {
  for (const t of ['1999-12-31T23:59', '2100-02-29T00:00', '2101-01-01T00:00', 'bad'])
    assert.throws(() => parseUTC(t))
  for (const t of [tdb(MIN) - 0.001, tdb(MAX) + 0.001, NaN]) assert.throws(() => state(t))
})
