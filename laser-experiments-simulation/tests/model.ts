import test from 'node:test'
import assert from 'node:assert/strict'
import { records } from '../src/records'
import { projection } from '../src/map'
import { R, aim, baseline, geometric, horizon, rad } from '../src/geometry'
declare const REFERENCES: Record<string, string>[]
const close = (v: number, w: number, t = 0.0005) =>
  assert.ok(Math.abs(v - w) < t, `${v} differs from ${w} by more than ${t}`)
const m6 = { ...records[5], sphere: true }
test('Station pins register with the geographic layer and the KML route in both directions', () => {
  for (const [i, r] of records.entries()) {
    const { layer, origin, dx, dy, points, pins } = projection(r, 300, 265)
    const row = REFERENCES[i]
    assert.ok(layer.water.startsWith('M'))
    for (const [j, key] of ['source', 'observer'].entries()) {
      // Invert the SVG land-cover transform in units of the original geographic grid.
      const u = (pins[j].x - origin.x) / dx,
        v = (pins[j].y - origin.y) / dy
      assert.ok(u > 0 && u < layer.width && v > 0 && v < layer.height)
      close(layer.west + u / layer.units, +row[key + '_longitude_deg'], 1e-10)
      close(layer.north - v / layer.units, +row[key + '_latitude_deg'], 1e-10)
    }
    assert.deepEqual([points[0], points.at(-1)], pins)
  }
  for (const [i, j] of [
    [0, 1],
    [7, 8]
  ]) {
    const forward = projection(records[i], 640, 250),
      back = projection(records[j], 640, 250)
    assert.deepEqual(forward.points, back.points.reverse())
    assert.deepEqual(forward.origin, back.origin)
  }
})
test('North-up fitting also works when both stations share a meridian or parallel', () => {
  for (const vertical of [true, false]) {
    const source = {
      ...m6.source,
      [vertical ? 'observer_longitude_deg' : 'observer_latitude_deg']: vertical
        ? m6.source.source_longitude_deg
        : m6.source.source_latitude_deg
    }
    const {
      pins: [a, b]
    } = projection({ ...m6, source }, 300, 250)
    if (vertical) {
      assert.equal(a.x, b.x)
      assert.ok(a.y > b.y && a.y <= 125 && b.y >= -125)
    } else {
      assert.equal(a.y, b.y)
      assert.ok(a.x < b.x && a.x >= -150 && b.x <= 150)
    }
  }
})
for (const [i, r] of records.entries())
  test(r.id + ' archive and tangent geometry', () => {
    const t = REFERENCES[i],
      g = baseline(r)
    close(r.D, +t.wgs84_geodesic_m)
    close(r.bearing, +t.wgs84_initial_deg_true, 5e-7)
    close(r.D - r.reported, +t.wgs84_minus_reported_m)
    close(g.sum, +t.combined_horizons_sphere_m)
    close(g.mid, +t.midpoint_obstruction_sphere_m)
    close(g.far, +t.min_far_height_sphere_m)
    close(g.short, +t.far_shortfall_sphere_m)
    close(g.k, +t.minimum_constant_k_approx, 5e-7)
    if (t.alt_k_threshold) {
      const alt = baseline({ ...r, b: +t.observer_height_summary_m })
      close(alt.short, +t.narrative_vs_summary_shortfall_using_alt_height_m)
      close(alt.k, +t.alt_k_threshold, 5e-7)
    }
    assert.equal(geometric({ ...r, sphere: true }, 0).status, 'blocked')
    const flat = geometric({ ...r, sphere: false }, 0)
    close(flat.end.h, r.b)
    close(flat.min.h, Math.min(r.a, r.b))
  })
test('Free aim and common launch', () => {
  const plane = { ...m6, sphere: false }
  close(geometric(m6, 0, 0).end.h, 129.388)
  close(geometric(plane, 0, 0).end.h, 2.92)
  const p = aim(plane, 0)
  close(p, Math.atan((m6.b - m6.a) / m6.D), 1e-12)
  close(geometric(m6, 0, p).end.h - m6.b, 126.468)
  close(geometric(plane, 0, p).end.h, m6.b)
  close(geometric(plane, 0, 0, 0.1 * rad).end.z, m6.D * Math.tan(0.1 * rad))
})
test('Arc clearance against independent circle center and water tangency', () => {
  assert.equal(geometric(m6, 0.9).status, 'blocked')
  const arc = geometric(m6, 0.95)
  const { D, a, b } = m6,
    r = R / 0.95,
    dx = (R + b) * Math.sin(D / R),
    dy = (R + b) * Math.cos(D / R) - R - a
  const length = Math.hypot(dx, dy),
    offset = Math.sqrt(r * r - (length * length) / 4)
  const cx = dx / 2 + (dy * offset) / length,
    cy = R + a + dy / 2 - (dx * offset) / length
  close(arc.min.h, r - Math.hypot(cx, cy) - R, 1e-6)
  close(arc.min.h, 0.549)
  close(arc.min.d, 24579, 0.5)
  close(arc.end.h, b)
  const h = horizon(2)
  for (const delta of [-0.1, 0, 0.1]) {
    const ray = geometric({ D: 2 * h + delta, a: 2, b: 2, sphere: true }, 0)
    assert.equal(ray.status, delta < 0 ? 'connected' : 'blocked')
  }
  assert.throws(() => baseline({ ...m6, D: 0 }))
})

import { atmosphere, standard, indexModel, bislin, type Field } from '../src/air'
const standardAir = { left: standard(), right: standard(), two: false, wavelength: 445, co2: 450 }
test('Ciddor phase index, NIST Table 1, A32, Bislin', () => {
  close(1 + indexModel(633)(20, 101325, 0), 1.0002718, 5e-10)
  close(1 + indexModel(633)(20, 100000, 100), 1.000267394, 5e-10)
  close(1 + indexModel(445)(15, 101325, 0), 1.000280721, 5e-10)
  close(bislin(15, 101325, -0.0065), 0.170644, 5e-7)
})
test('Pressure and both derivatives of the blended refractive index', () => {
  const p = standard()
  p.layers[1][1] = 16
  p.at = 2
  const field = atmosphere({ ...standardAir, left: p, two: true }, 20000)
  close(field.read(0, 2).p, p.pressure, 1e-7)
  const L = (d: number, h: number) => Math.log(field.read(d, h).n)
  const v = field.read(4000, 1.5)
  close(v.gh, (L(4000, 1.501) - L(4000, 1.499)) / 0.002, 2e-12)
  close(v.gd, (L(4001, 1.5) - L(3999, 1.5)) / 2, 3e-16)
  assert(v.gd > 0 && v.gh < 0)
  for (const row of [
    [0, 20, 0],
    [1, 12, 101],
    [1, 400, 0]
  ]) {
    const invalid = standard()
    invalid.layers[1] = row as [number, number, number]
    assert.throws(() => atmosphere({ ...standardAir, left: invalid }, 1000))
  }
  assert.throws(() => indexModel(0))
  assert.throws(() => atmosphere({ ...standardAir, left: { ...p, pressure: 55000 } }, 1000))
  assert.throws(() => atmosphere({ ...standardAir, left: { ...p, at: 2100 } }, 1000))
  const thin = standard()
  thin.layers.splice(2, 0, [2.01, 15, 0])
  assert.doesNotThrow(() => atmosphere({ ...standardAir, left: thin }, 1000))
})

import { trace } from '../src/trace'
function artificial(g: number): Field {
  return {
    top: 1000,
    read: (_, h) => ({
      gh: g,
      gd: 0,
      bis: -R * g,
      t: 0,
      g: 0,
      width: 100,
      p: 100000,
      rh: 0,
      n: Math.exp(g * h)
    })
  }
}
test('Cartesian ray integration, analytic limits, interior contact and invariant', () => {
  const plane = { ...m6, sphere: false, a: 100 }
  for (const g of [0, 1e-7, -1e-7]) {
    const path = trace(plane, artificial(g), false, 0)
    close(path.end.h, g ? 100 - Math.log(Math.cos(g * plane.D)) / g : 100, 1e-6)
    close(path.end.angle, g * plane.D, 1e-10)
    const sphere = trace(m6, artificial(g), false, 0)
    close(
      (R + sphere.end.h) * Math.exp(g * sphere.end.h) * Math.cos(sphere.end.angle),
      R * Math.exp(g * m6.a) + m6.a * Math.exp(g * m6.a),
      1e-6
    )
  }
  const p = trace(m6, artificial(0), false, 0)
  close(p.end.h, 129.388)
  const h = horizon(2)
  const tang = trace({ D: 2 * h, a: 2, b: 2, sphere: true }, artificial(0), false, -h / R)
  assert.equal(tang.status, 'blocked')
  close(tang.end.d, h, 0.1)
  const q = trace(plane, artificial(0), false, 0, 0.002)
  close(q.end.z, plane.D * Math.tan(0.002))
})

import { defaults, validate } from '../src/settings'
import { calculate, sweep, type Task } from '../src/solver'
import { agrees, search, verified } from '../src/search'
function finish<T>(job: Task<T>) {
  let r = job.next()
  while (!r.done) r = job.next()
  return r.value
}
test('A synthetic symmetric duct produces distinct reciprocal paths', () => {
  const duct: Field = {
    top: 200,
    read: (_, h) => ({ ...artificial(0).read(0, h), gh: -3.2e-7 * Math.tanh((h - 50) / 5) })
  }
  const scene = { sphere: false, D: 20000, a: 50, b: 50 }
  const fan = finish(verified(scene, duct, duct, false, { low: -0.3, high: 0.3, count: 32 }))
  assert.equal(fan.paths.length, 3)
  close(fan.paths[1].pitch, 0, 1e-10)
  close(fan.paths[0].pitch, -fan.paths[2].pitch, 1e-9)
  assert.equal(fan.issue, '')
})
test('Physical M6 path search and asymmetric gradient reciprocity', () => {
  const s = defaults(m6)
  s.model = 'physical'
  s.two = true
  s.left.layers[1][1] += 0.03
  const result = finish(calculate({ s, D: m6.D }))
  assert.equal(result.cells[2].paths.length, 0)
  const plane = result.cells[3].paths[0]
  assert.equal(plane.status, 'connected')
  close(plane.end.h, s.b)
  assert(plane.reverseError! < 0.0005)
  const invalid = { ...s, high: -1 }
  assert.throws(() => validate(invalid, m6))
})
test('Aperture, occlusion, unknown inputs and one-parameter sweep', () => {
  const s = { ...defaults(m6), fixed: true, beam: true, pitch: aim({ ...m6, sphere: false }, 0) / rad }
  assert(finish(calculate({ s, D: m6.D })).cells[1].beam!.issue)
  Object.assign(s, { horizontal: 0.2, vertical: 0.2, lens: 60, diameter: 2, fov: 2 })
  const res = finish(calculate({ s, D: m6.D }))
  assert(res.cells[1].beam!.hit)
  assert(!res.cells[0].beam!.hit)
  // The lower edge crosses flat water. On the sphere this aim points well above the horizon.
  assert(res.cells[1].beam!.blocked > 0)
  s.yaw = 0.1
  assert(!finish(calculate({ s, D: m6.D })).cells[1].beam!.hit)
  // Use an elevated, unclipped beam perpendicular to the board for the width check.
  Object.assign(s, { a: 20, yaw: 0, pitch: 0 })
  const rows = finish(sweep({ s, D: m6.D }, { lo: 0.01, hi: 0.3, key: 'vertical', cell: 1 }))
  close(rows.at(-1)!.values[0], 2 * m6.D * Math.tan(0.00015) + 0.002, 0.001)
})

import { inversion } from '../src/air'
test('Illustrative inversion closes both directions within tolerance, separate from the arc', () => {
  const s = defaults(m6)
  s.left = inversion()
  s.model = 'physical'
  const res = finish(calculate({ s, D: m6.D }))
  for (const cell of res.cells.slice(2)) {
    assert.equal(cell.issue, '')
    assert.equal(cell.paths[0]?.status, 'connected')
    close(cell.paths[0].end.h, s.b)
    assert(cell.paths[0].min.h > 0)
  }
})

test('Refine the M6 pressure grid, ray steps and angular sampling independently', () => {
  const s = { ...defaults(m6), left: inversion() }
  const coarse = atmosphere(s, m6.D)
  const fine = atmosphere(s, m6.D, 2)
  const reference = finish(search(m6, coarse, false, s, 160))
  assert.equal(reference.issue, '')
  assert.equal(reference.paths.length, 1)
  for (const result of [
    finish(search(m6, fine, false, s, 160)),
    finish(search(m6, coarse, false, s, 80)),
    finish(search(m6, coarse, false, { ...s, count: 2 * s.count }, 160))
  ]) {
    assert.equal(result.issue, '')
    assert.equal(result.paths.length, 1)
    assert(agrees(reference.paths[0], result.paths[0]))
  }
})

test('A beam edge just inside and just outside a finite aperture', () => {
  const s = {
    ...defaults(m6),
    fixed: true,
    beam: true,
    horizontal: 0.1,
    vertical: 0.1,
    diameter: 2,
    lens: 60
  }
  // On the plane the lowest ray starts 1 mm under the source and launches
  // 0.05 mrad below the axis. Place it 1 mm either side of the upper rim.
  for (const delta of [-0.001, 0.001]) {
    s.pitch = (Math.atan((s.b + 0.03 + delta - (s.a - 0.001)) / m6.D) + 0.00005) / rad
    const beam = finish(calculate({ s, D: m6.D }, 1)).cells[1].beam!
    close(Math.min(...beam.dots.map((dot) => dot.y)), 0.03 + delta, 1e-7)
    assert.equal(beam.hit, delta < 0)
  }
})

import { boardHeight } from '../src/geometry'
test('Off-route rays have separate board height and radial water clearance', () => {
  const angle = 2 * rad,
    phi = m6.D / R
  const atLevel = (R + m6.a) / Math.cos(phi) - R
  const ray = geometric(m6, 0, 0, angle)
  close(boardHeight(ray.end, true), atLevel, 1e-6)
  close(ray.end.z, (R + m6.a) * Math.tan(phi) * Math.tan(angle), 1e-6)
  assert(ray.end.h > atLevel + 0.15)
  const result = trace(m6, artificial(0), false, 0, angle)
  close(boardHeight(result.end, true), atLevel, 1e-6)
  close(result.end.forward, Math.cos(angle) * Math.cos(phi), 1e-10)
})
test('Missing Utah optics and a profile ceiling do not invalidate direct geometry', () => {
  const s = defaults(records[8])
  s.model = 'physical'
  const { cells } = finish(calculate({ s, D: records[8].D }))
  assert(cells[2].issue.includes('wavelength'))
  assert.equal(cells[0].paths[0].status, 'blocked')
  s.left.layers = [
    [0, 15, 40],
    [1, 15, 40]
  ]
  s.wavelength = 445
  const limited = finish(calculate({ s, D: records[8].D }))
  assert.equal(limited.cells[2].paths.length, 0)
  assert(limited.cells[2].issue.includes('outside'))
})
