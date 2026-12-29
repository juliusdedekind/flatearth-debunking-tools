// Optional data preparation, run from tycho-system-lab with the pinned kernel.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const b = fs.readFileSync('.cache/de442s.bsp')
const hash = createHash('sha256').update(b).digest('hex')
assert.equal(hash, '54d97562a5b094d298b1b8eafa5a2e17e3e010ce85e1a366d07f003ad159323c')
// One DAF summary record in this kernel. Addresses are one-based double words.
const base = (b.readInt32LE(76) - 1) * 1024
assert.equal(b.readDoubleLE(base), 0)
const records = {}
for (let i = 0; i < b.readDoubleLE(base + 16); i++) {
  const offset = base + 24 + i * 40 + 16
  const [id, center, frame, type, first, last] = Array.from({ length: 6 }, (_, j) =>
    b.readInt32LE(offset + j * 4)
  )
  if (![1, 2, 3, 4, 10, 301, 399].includes(id)) continue
  assert.deepEqual([center, frame, type], [id > 300 ? 3 : 0, 1, 2])
  const [t, dt, size, count] = Array.from({ length: 4 }, (_, j) =>
    b.readDoubleLE((last - 4 + j) * 8)
  )
  const start = (Date.UTC(2024, 6, 1) - Date.UTC(2000, 0, 1, 12)) / 1000
  // Include a full Mars revolution to draw the Sun-relative reference orbit.
  const a = Math.floor((start - t) / dt),
    z = Math.floor((start + 700 * 86400 - t) / dt) + 1
  assert(a >= 0 && z <= count)
  const data = Array.from({ length: z - a }, (_, j) =>
    Array.from({ length: size }, (_, n) => b.readDoubleLE(8 * (first - 1 + (a + j) * size + n)))
  )
  records[id] = { start: t + a * dt, dt, data }
}
assert.equal(Object.keys(records).length, 7)
const rows = require('../../celestial-motion-lab/tests/original.json')
const stars = rows.slice(0, 2).map((row) => {
  const f = row.split('|').map(Number)
  return { hip: f[1], ra: f[8], dec: f[9], plx: f[11], pmRA: f[12], pmDec: f[13], sigma: f[16] }
})
assert.deepEqual(
  stars.map((s) => s.hip),
  [32349, 71683]
)
fs.writeFileSync('assets/hip.json', JSON.stringify(stars, null, 2) + '\n')
fs.writeFileSync(
  'assets/de442s.json',
  JSON.stringify({ hash, records }).replaceAll('],[', '],\n[') + '\n'
)
