import { createRequire } from 'node:module'
import * as m from '../src/model.mjs'
const require = createRequire(import.meta.url)
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { build, output } = require('../scripts/build.cjs')
const records = require('../assets/de442s.json').records
const stars = require('../assets/hip.json')
const obs = require('../assets/observations.json')
const samples = require('./horizons.json')

const at = m.ephemeris(records)
function near(a, b, eps = 1e-10) {
  assert.ok(Math.abs(a - b) < eps, a + ' differs from ' + b + ' by ' + Math.abs(a - b))
}
test('standalone equals the in-memory build and includes data credits', () => {
  const html = build()
  assert.equal(fs.readFileSync(output, 'utf8').replaceAll('\r\n', '\n') === html, true)
  for (const s of [
    'CC BY-NC 3.0 IGO',
    'CC BY 4.0',
    'DE442s',
    'SP-1200',
    obs.bradley.source,
    obs.wettzell.source
  ])
    assert.ok(html.includes(s), s)
  assert.doesNotMatch(html, /<script\s+src|<link\s|@import|<img\s/i)
})
test('DE442s vs independent DE441 Horizons vectors in the J2000 ecliptic at four TDB epochs', () => {
  let dp = 0,
    dv = 0,
    n = 0
  for (const [id, name] of Object.entries({
    1: 'mercury',
    2: 'venus',
    4: 'mars',
    10: 'sun',
    301: 'moon',
    399: 'earth'
  })) {
    assert.equal(samples[id].source, 'DE441')
    for (const [jd, ...vector] of samples[id].rows) {
      const { p, v } = at(jd - m.JD)[name]
      dp = Math.max(dp, m.norm(m.sub(p, vector)))
      dv = Math.max(dv, m.norm(m.sub(v, vector.slice(3))))
      n++
    }
  }
  console.log('Horizons samples:', n, 'max km:', dp, 'max km/s:', dv)
  assert.equal(n, 24)
  assert.ok(dp < 0.18 && dv < 1e-8)
  for (const day of [-0.01, 701, NaN]) assert.throws(() => at(day), RangeError)
})
test('date, opposition, both reversals and illuminated geometry by law of cosines', () => {
  assert.equal(new Date(m.START + m.OPEN * 86400000).toISOString().slice(0, 10), '2025-01-16')
  const { paths, stops } = m.tracks(at)
  assert.deepEqual(
    stops.map((g) => g.day),
    [159, 238]
  )
  // Opposition falls between the opening frame and the first six-hour scrub step.
  // Look for a sign change in the geometric ecliptic longitude difference.
  const offset = (day) => {
    const p = m.frame(at(day), 0)
    return m.longitude(m.sub(p.mars, p.earth)) - m.longitude(p.earth)
  }
  assert.ok(offset(m.OPEN) > 0 && offset(m.OPEN + 0.25) < 0)
  for (const d of [0, 74, 159, 199, 238, 255, 366]) {
    const { earth, venus } = m.frame(at(d), 0)
    const { lit, diameter, venusAU, lon } = paths[0][d]
    const r = venusAU * m.AU,
      a = m.norm(venus)
    near(lit, 0.5 + (a * a + r * r - m.dot(earth, earth)) / (4 * a * r))
    near(diameter, 2 * Math.atan2(6051.8, Math.sqrt(r * r - 6051.8 ** 2)) * m.ARC)
    near(lon, paths[1][d].lon)
  }
  assert.ok(paths[0][0].lit > 0.99 && paths[0][255].lit < 0.06)
  assert.ok(paths[0][255].diameter > 5 * paths[0][0].diameter)
})
test('all inter-body vectors, phase, diameter and longitude survive translation, including intermediate frames', () => {
  for (const d of [0, 0.125, 145.5, 199, 237, 365.25, 366]) {
    const state = at(d),
      base = m.frame(state, 0),
      g = m.geometry(base)
    for (const k of [0.1, 0.5, 0.91, 1]) {
      const p = m.frame(state, k)
      if (k === 1) near(m.norm(p.earth), 0)
      for (const i in p)
        for (const j in p) {
          near(m.norm(m.sub(m.sub(p[i], p[j]), m.sub(base[i], base[j]))), 0, 2e-7)
        }
      for (const prop of ['lit', 'diameter', 'lon', 'lat', 'marsAU', 'venusAU', 'glare', 'mercury'])
        near(m.geometry(p)[prop], g[prop])
    }
  }
})
const circular = (day, dir) => m.signals(m.orbit(day, null, true), dir)
test('parallax is opposite displacement, 1/d, semiaxis vs full span, bounded ellipse', () => {
  const pole = m.target(0, 90)
  for (const distance of [1, 10, 100]) {
    const a = circular(0, { ...pole, distance }),
      b = circular(m.YEAR / 2, { ...pole, distance })
    near(a.parallax[1], 1 / distance)
    near(m.norm(m.sub(a.parallax, b.parallax)), 2 / distance)
    near(m.norm(a.aberration), m.norm(b.aberration))
  }
  near(m.norm(circular(0, m.target(0, 0)).parallax), 0)
  near(m.norm(circular(0, m.target(0, 30)).parallax), 0.5)
  near(m.norm(circular(m.YEAR / 4, m.target(0, 30)).parallax), 1)
  near(m.target(0, 0, stars[0]).distance, 1000 / 379.21)
  near(m.target(0, 0, stars[1]).distance, 1000 / 742.12)
})
test('one velocity partitions into transverse aberration and signed recession', () => {
  for (const t of [0, 100, 182, 365]) {
    const g = circular(t, m.target(0, 90))
    near(g.radial, 0)
    near(m.norm(g.aberration), 20.5, 0.01)
    near(g.line, 500)
    for (const lat of [-90, -50, 0, 37, 90]) {
      const obs = circular(t, m.target(44, lat))
      near(obs.transverse ** 2 + obs.radial ** 2, m.dot(obs.v, obs.v))
      near(m.norm(obs.aberration), (obs.transverse * 180 * 3600) / (Math.PI * 299792.458))
    }
  }
  const n = m.target(90, 0),
    a = circular(0, n),
    b = circular(m.YEAR / 2, n)
  near(a.radial, -29.785, 0.001)
  near(a.radial, -b.radial)
  near(a.transverse, 0)
  assert.ok(a.line < 500 && b.line > 500)
  near(a.line + b.line, 1000)
})
test('independent diagnostic switches, fixed data and catalog', () => {
  const before = JSON.stringify([stars, obs])
  const o = m.orbit(199, at(199).earth, false),
    n = m.target(0, 0, stars[0])
  for (const annual of [false, true])
    for (const spin of [false, true]) {
      const g = m.signals(o, n, annual),
        r = m.rotation(30, 0, spin)
      near(m.norm(g.parallax), annual ? 0 : 0.24482, 0.00001)
      near(m.norm(g.aberration), annual ? 0 : 20.57, 0.001)
      near(g.radial, annual ? 0 : 4.638, 0.001)
      near(r.rate, spin ? 0 : 7.52053, 0.00001)
      near(r.laser, spin ? 0 : 230.471, 0.001)
      if (annual) near(g.line, 500)
      assert.equal(JSON.stringify([stars, obs]), before)
    }
  assert.equal(obs.bradley.points.length, 15)
  assert.deepEqual(obs.bradley.points[6], ['1728-03-07', 39])
  assert.equal(obs.wettzell.mean, 348.516)
})
test('horizontal null, tilted normal, both hemispheres and both poles', () => {
  const eq = m.rotation(0, 0)
  assert.equal(eq.period, null)
  near(eq.rate, 0)
  near(eq.laser, 0)
  near(eq.eastDrift, 0)
  const full = m.rotation(0, 90)
  near(full.laser, (4 * 2 * Math.PI) / (m.SID * 632.8e-9))
  for (const k of [-1, 1]) {
    const mid = m.rotation(k * 30, 0),
      pole = m.rotation(k * 90, 0)
    near(mid.rate, k * 7.52053, 0.00001)
    near(mid.period, (2 * m.SID) / 3600)
    near(mid.laser, (k * full.laser) / 2)
    near(pole.laser, k * full.laser)
    near(pole.rate, k * 15.041, 0.001)
    near(m.rotation(k * 30, -k * 30).laser, 0)
    near(m.rotation(k * 30, 45, true).laser, 0)
    near(mid.eastDrift, k * 0.364606, 0.000001)
  }
})
test('two-body release preserves zero momentum, center of mass, speed and separation', () => {
  near(m.need, 0.0059301, 1e-8)
  near(m.available, 1.7811e-8, 1e-13)
  near(m.need / m.available, 332947, 0.1)
  const period = (m.TAU * m.AU) / m.speed / m.DAY
  near((m.speed ** 2 / m.AU) * 1000, m.available + m.pull)
  for (let i = 0; i <= 100; i++) {
    const { sun, earth } = m.twoBody((period * i) / 100)
    const relative = m.sub(sun.p, earth.p)
    near(m.norm(relative), m.AU, 1e-6)
    near(m.norm(m.sub(sun.v, earth.v)), m.speed)
    near(m.norm(m.add(m.mul(earth.v, m.GE / m.GM), sun.v)), 0, 1e-17)
    near(m.norm(m.add(m.mul(earth.p, m.GE / m.GM), sun.p)), 0, 1e-11)
    near(m.norm(sun.p), 449.3, 0.05)
    // Independent relative acceleration by central differences of the positions.
    const rel = (d) => {
      const p = m.twoBody(d)
      return m.sub(p.sun.p, p.earth.p)
    }
    const dt = 3600,
      t = (period * i) / 100
    const dd = m.sub(m.add(rel(t + dt / m.DAY), rel(t - dt / m.DAY)), m.mul(relative, 2))
    near((m.norm(dd) * 1000) / dt ** 2, m.pull + m.available, 5e-10)
  }
})
