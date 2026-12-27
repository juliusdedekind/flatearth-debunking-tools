import { AU, C, DEG, YEAR, add, sub, mul, norm, unit, TAU } from './math.js'
import names from '../assets/names.json' with { type: 'json' }
const mas = DEG / 3600000
function star(id, ra, dec, pmx, pmy, plx, error, mag, bv, edition = 'ESA 1997') {
  const x = Math.cos(ra),
    y = Math.sin(ra),
    c = Math.cos(dec),
    s = Math.sin(dec)
  const dir = [x * c, y * c, s],
    pm = mul([-pmx * y - pmy * x * s, pmx * x - pmy * y * s, pmy * c], mas)
  return { id, name: names[id], dir, pm, plx, error, mag, bv, edition }
}
export function catalog(bytes, errors) {
  if (bytes.length !== 61701 * 36 || errors.length !== 61701 * 2) throw Error('Catalog length mismatch')
  const b = new DataView(bytes.buffer, bytes.byteOffset),
    e = new DataView(errors.buffer, errors.byteOffset)
  const stars = new Map()
  for (let i = 0; i < bytes.length; i += 36) {
    const id = b.getUint32(i, true),
      bv = b.getInt16(i + 34, true)
    const get = (j) => b.getInt32(i + j, true) / 100
    stars.set(
      id,
      star(
        id,
        b.getFloat64(i + 4, true) * DEG,
        b.getFloat64(i + 12, true) * DEG,
        get(20),
        get(24),
        get(28),
        e.getUint16(i / 18, true) / 100,
        b.getInt16(i + 32, true) / 100,
        bv === -32768 ? null : bv / 1000
      )
    )
  }
  if (stars.size !== 61701) throw Error('Invalid catalog')
  return stars
}
export function distance({ plx, error }) {
  if (!(plx > 0 && Number.isFinite(plx) && error > 0 && error / plx <= 0.2)) return null
  const ly = AU / (mas * plx * C * YEAR)
  return { ly, sigma: (ly * error) / plx }
}
export function direction(s, years, eye) {
  return unit(sub(add(s.dir, mul(s.pm, years)), mul(eye, (Math.max(0, s.plx) * mas) / AU)))
}
// Accept the CDS download directly where browser gzip is available.
export async function readCatalogFile(file) {
  const max = 40e6
  if (file.size > max) throw Error('Choose a catalog up to 40 MB.')
  if (!file.name.toLowerCase().endsWith('.gz')) return file.text()
  if (!globalThis.DecompressionStream) throw Error('Uncompress hip2.dat.gz first in this browser.')
  const stream = file.stream().pipeThrough(new DecompressionStream('gzip'))
  const reader = stream.getReader(), decoder = new TextDecoder()
  const parts = []
  let size = 0
  for (;;) {
    const {done, value} = await reader.read()
    if (done) return parts.join('') + decoder.decode()
    size += value.length
    if (size > max) {
      await reader.cancel()
      throw Error('Expanded catalog exceeds 40 MB.')
    }
    parts.push(decoder.decode(value, {stream: true}))
  }
}
// Corrected CDS I/311 hip2.dat, 1-based byte ranges in its ReadMe.
// Apply updates transactionally and preserve original V and B−V.
export function revised(stars, text) {
  const result = new Map(stars),
    seen = new Set()
  let count = 0
  for (const line of text.trimEnd().split(/\r?\n/)) {
    function field(start, end) {
      const raw = line.slice(start - 1, end).trim()
      if (!/^[+-]?\d+(\.\d+)?$/.test(raw)) throw Error('Invalid I/311 field')
      return Number(raw)
    }
    const id = field(1, 6),
      ra = field(16, 28),
      dec = field(30, 42),
      plx = field(44, 50),
      pmx = field(52, 59),
      pmy = field(61, 68),
      err = field(84, 89)
    if (
      line.length < 89 ||
      line.length > 276 ||
      seen.has(id) ||
      !Number.isInteger(id) ||
      id < 1 ||
      id > 120404 ||
      ra < 0 ||
      ra > TAU ||
      Math.abs(dec) > TAU / 4 ||
      err <= 0
    )
      throw Error('Invalid or duplicate I/311 record')
    seen.add(id)
    const old = stars.get(id)
    if (!old) continue
    const next = star(id, ra, dec, pmx, pmy, plx, err, old.mag, old.bv, 'I/311 · 2007')
    if (norm(sub(old.dir, next.dir)) > 0.001) throw Error('HIP and position mismatch')
    result.set(id, next)
    count++
  }
  if (!count) throw Error('No matching stars')
  return { result, count }
}
