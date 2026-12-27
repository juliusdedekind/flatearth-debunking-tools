import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildShip } from '../src/vessels.js'
import { types, vessel, validHull } from '../src/scenario.js'
import { fan, medium, intervals, probe, rad, target } from '../src/rays.js'
import { baseAir, atmosphere } from '../src/air.js'
test('All preset triangles finite, loaded dimensions match acceleration bounds', () => {
  types.forEach((_, i) => {
    const v = vessel(i),
      b = buildShip(v)
    const bounds = b.tree.bvhBounds.image.data
    assert.ok(validHull(v) && b.tree.position.image.data.every(Number.isFinite))
    assert.ok(Math.abs(bounds[5] - v.mast) < 0.001)
    assert.ok(Math.abs(bounds[1] + v.draft) < 0.001)
    assert.ok(Math.abs(bounds[4] - bounds[0] - v.beam) < 0.001)
    // Allow the transom fittings to project by up to 11 cm.
    assert.ok(Math.abs(bounds[6] - bounds[2] - v.length) < 0.11)
    b.dispose()
  })
  assert.ok(!validHull({ ...vessel(0), deck: 100 }))
})
test('Independent branch parity, escape, no plane tangent, water and probe limits', () => {
  const s = medium(1, 2, atmosphere({ ...baseAir, base: 10, depth: 12, change: 3 }))
  const f = fan(s, 20000)
  assert.deepEqual(
    target(f, 15).map((p) => p.inverted),
    [false, true, false]
  )
  assert.equal(intervals(f).length, 3)
  assert.equal(probe(s, -rad).status, 'water')
  assert.equal(probe(s, rad).status, 'profile exit')
  assert.equal(probe(medium(2, 2), 0).status, '200 km limit')
  assert.equal(fan(medium(2, 2), 20000).hz.angle, null)
  assert.throws(() => fan(s, Infinity))
})
test('Standalone package has fonts and licenses, no external runtime or embedded recordings', () => {
  const file = readFileSync('Ship_Horizon_Lab.html', 'utf8')
  assert.match(file, /data:font\/woff2;base64/)
  for (const path of [
    'assets/INTER-LICENSE.txt',
    'node_modules/three/LICENSE',
    'node_modules/three-mesh-bvh/LICENSE'
  ])
    assert.ok(file.includes(readFileSync(path, 'utf8').trim()))
  assert.doesNotMatch(file, /<script[^>]+src=|data:video\//)
  assert.ok(file.length < 1500000)
})
