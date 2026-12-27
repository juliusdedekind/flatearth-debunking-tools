import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog, revised, distance, direction } from '../src/catalog.js'
import { norm, sub, AU, DEG } from '../src/math.js'
const stars = catalog(
  readFileSync('../celestial-motion-lab/assets/hip-v1.bin'),
  readFileSync('assets/h16.bin')
)
test('H16 join and quality rule', () => {
  assert.equal([...stars.values()].filter((s) => s.plx <= 0).length, 868)
  assert.equal(stars.get(32349).error, 1.58)
  assert.ok(Math.abs(distance(stars.get(32349)).ly - 8.6) < 0.01)
  for (const plx of [null, NaN, undefined, 0, -1, 4.99]) assert.equal(distance({ plx, error: 1 }), null)
  assert.equal(distance({ plx: 10 }), null)
  assert.throws(() => catalog(new Uint8Array(), new Uint8Array()))
})
test('Sirius and Rigil Kentaurus, independent first-order RA and declination', () => {
  // Original H8,9,12,13,11, from I/239. Observer one AU along X.
  for (const [id, ra, dec, a, d, p] of [
    [32349, 101.28854105, -16.71314306, -546.01, -1223.08, 379.21],
    [71683, 219.92041034, -60.83514707, -3678.19, 481.84, 742.12]
  ]) {
    for (const years of [8.75, 108.75]) {
      const alpha = ra * DEG,
        delta = dec * DEG,
        mas = DEG / 3600000
      const u = (a * years + p * Math.sin(alpha)) * mas,
        v = (d * years + p * Math.cos(alpha) * Math.sin(delta)) * mas
      const [x, y, z] = direction(stars.get(id), years, [AU, 0, 0])
      const tol = 3 * (u * u + v * v)
      assert.ok(Math.abs(Math.atan2(y, x) + (y < 0 ? 2 * Math.PI : 0) - alpha - u / Math.cos(delta)) < tol)
      assert.ok(Math.abs(Math.asin(z) - delta - v) < tol)
    }
  }
})
test('I/311 import checks identity, shape and atomicity', () => {
  const row =
    ' 32349   5 0 1 ' +
    [101.28854105 * DEG, -16.71314306 * DEG].map((x) => x.toFixed(10).padStart(13)).join(' ') +
    '  380.00  -546.00 -1223.00   1.00   1.00   1.25'
  for (const bad of ['', row + '\ninvalid', row.replace('32349', '71683'), row + '\n' + row])
    assert.throws(() => revised(stars, bad))
  assert.equal(revised(stars, row).result.get(32349).error, 1.25)
  assert.equal(stars.get(32349).error, 1.58)
})
