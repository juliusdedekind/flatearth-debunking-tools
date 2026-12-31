import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { parse } from 'csv-parse/sync'
import { XMLParser } from 'fast-xml-parser'
import geo from 'geographiclib-geodesic'
const read = (name) => fs.readFileSync('docs/derived/Laser_' + name, 'utf8')
const csv = read('Observations.csv'),
  kml = read('Stations.kml')
const G = geo.Geodesic.WGS84
export const rows = parse(csv, { columns: true, bom: true })
const marks = new XMLParser().parse(kml).kml.Document.Folder.flatMap((f) => f.Placemark)
const routes = new Map(),
  stations = new Map()
for (const m of marks) {
  const id = m.name.split(' ')[0]
  const pts = (m.Point ?? m.LineString).coordinates
    .trim()
    .split(/\s+/)
    .map((pt) => {
      const [lon, lat, z] = pt.split(',').map(Number)
      assert(z === 0 && Math.abs(lat) <= 90 && Math.abs(lon) <= 180)
      return [lat, lon]
    })
  const target = m.Point ? stations : routes
  assert(!target.has(id))
  target.set(id, pts)
}
const expected = [
  'M1 S B M1',
  'M2 B S M1',
  'M3 E T1 M3',
  'M4 E T2 M4',
  'M5 E T3 M5',
  'M6 E T4 M6',
  'M7 E T4 M6',
  'UT-N N U UT-N',
  'UT-S U N UT-N'
]
assert(rows.length === 9 && stations.size === 13 && routes.size === 6)
const hash = createHash('sha256')
  .update(csv.replaceAll('\r', ''))
  .update(kml.replaceAll('\r', ''))
  .digest('hex')
  .slice(0, 12)
export function checkRoute(id, points, a, b) {
  assert(points.length >= 2, 'Missing route ' + id)
  const { s12: D, azi1 } = G.Inverse(...a, ...b)
  for (const [index, p] of points.entries()) {
    const q = G.Direct(...a, azi1, (D * index) / (points.length - 1))
    assert(G.Inverse(...p, q.lat2, q.lon2).s12 < 0.001, 'Invalid route ' + id)
  }
  return { D, azi1 }
}
const records = rows.map((row, i) => {
  const [id, from, to, line] = expected[i].split(' ')
  assert(
    row.observation === id &&
      Object.keys(row).length === 74 &&
      row.source_id === from &&
      row.observer_id === to
  )
  const points = routes.get(line).slice()
  if (line !== id && id !== 'M7') points.reverse()
  const [a, b] = [from, to].map((key, j) => {
    const p = stations.get(key)[0],
      prefix = j ? 'observer' : 'source'
    assert.deepEqual(p, [+row[prefix + '_latitude_deg'], +row[prefix + '_longitude_deg']])
    return p
  })
  const { D, azi1 } = checkRoute(id, points, a, b)
  assert.equal(row.reported_units, i < 7 ? 'km' : 'mi')
  const reported = Number(row.reported_distance) * (i < 7 ? 1000 : 1609.344)
  assert(Math.abs(reported - Number(row.reported_distance_m)) < 0.000005)
  const heights = [+row.source_height_m, +row.observer_height_narrative_m]
  assert(heights.every((h) => h > 0) && row.measured_divergence_mrad === '')
  const {
    combined_horizons_sphere_m,
    min_far_height_sphere_m,
    far_shortfall_sphere_m,
    minimum_constant_k_approx,
    midpoint_obstruction_sphere_m,
    wgs84_geodesic_m,
    wgs84_initial_deg_true,
    alt_k_threshold,
    narrative_vs_summary_shortfall_using_alt_height_m,
    unit_check_single_interface_only_mm,
    ...source
  } = row
  return {
    id,
    from,
    to,
    D,
    bearing: (azi1 + 360) % 360,
    reported,
    a: heights[0],
    b: heights[1],
    points,
    source
  }
})
export const archive = { version: hash, records }
